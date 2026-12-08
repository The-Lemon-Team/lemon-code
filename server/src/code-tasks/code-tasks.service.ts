import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { spawn } from 'child_process';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { DatabaseService } from '../database/database.service';
import {
  CodeRepoView,
  CodeTaskRecord,
  CodeTaskTestLog,
  FocusStatus,
  TaskEventRecord,
  TaskRunStatus,
  TestRunRecord,
  TopicClusterView,
  TopicMapPayload,
  TopicNodeView,
} from './code-tasks.types';

interface RepoRecord {
  id: string;
  name: string;
  localPath: string;
  defaultTags: string[];
  lastSyncAt: string | null;
  isWatching: boolean;
}

interface RawTasksSpec {
  repository?: string;
  clusters?: Array<{
    id: string;
    folderPath?: string;
    order?: number;
    title: string;
    subtitle?: string;
    description?: string;
    icon?: string;
    color?: string;
    prerequisites?: string[];
  }>;
  topics?: Array<{
    id: string;
    clusterId: string;
    topicPath?: string;
    folderPath?: string;
    order?: number;
    title: string;
    summary?: string;
    description?: string;
    keyConcepts?: string[];
    prerequisites?: string[];
    difficulty?: 'easy' | 'medium' | 'hard';
    tags?: string[];
    source?: string;
    taskId?: string;
  }>;
  tasks?: Array<{
    id: string;
    order?: number;
    clusterId?: string;
    topicId?: string;
    topicPath?: string;
    folderPath?: string;
    slug: string;
    title: string;
    description?: string;
    difficulty?: 'easy' | 'medium' | 'hard';
    tags?: string[];
    testSuite?: string;
    testSuites?: string[];
  }>;
}

interface RawResultsFile {
  timestamp?: string;
  runner?: string;
  totalDurationMs?: number;
  summary?: {
    totalTasks?: number;
    completedTasks?: number;
    failedTasks?: number;
    stubTasks?: number;
    totalTests?: number;
    passedTests?: number;
    failedTests?: number;
  };
  results?: Array<{
    taskId: string;
    status?: TaskRunStatus;
    tests?: { total?: number; passed?: number; failed?: number; skipped?: number };
    durationMs?: number;
    logs?: CodeTaskTestLog[];
  }>;
}

@Injectable()
export class CodeTasksService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CodeTasksService.name);
  private readonly repos = new Map<string, RepoRecord>();
  private readonly clusters = new Map<string, TopicClusterView>();
  private readonly topics = new Map<string, TopicNodeView>();
  private readonly tasks = new Map<string, CodeTaskRecord>();
  private readonly events = new Map<string, TaskEventRecord[]>();
  private readonly recentRuns: TestRunRecord[] = [];
  private readonly watchers = new Map<string, fs.FSWatcher>();
  private readonly debounceTimers = new Map<string, NodeJS.Timeout>();

  constructor(private readonly db: DatabaseService) {}

  async onModuleInit(): Promise<void> {
    await this.loadFromDatabase();

    const practicePath = this.resolvePracticePath();
    if (practicePath && fs.existsSync(path.join(practicePath, '.lemon', 'tasks.json'))) {
      await this.registerRepo({
        id: 'repo-lemon-code-js',
        localPath: practicePath,
        name: 'Lemon Code · JS Topic Map',
        defaultTags: ['#js', '#ts', '#algorithms', '#data-structures'],
      });
    }
  }

  onModuleDestroy(): void {
    for (const watcher of this.watchers.values()) {
      try {
        watcher.close();
      } catch {
        /* ignore */
      }
    }
    this.watchers.clear();
    for (const timer of this.debounceTimers.values()) {
      clearTimeout(timer);
    }
    this.debounceTimers.clear();
  }

  private resolvePracticePath(): string {
    const envPath = process.env.PRACTICE_DIR;
    const candidates = [
      envPath ? path.resolve(process.cwd(), envPath) : null,
      path.resolve(process.cwd(), '..', 'practice'),
      path.resolve(process.cwd(), 'practice'),
      path.resolve(__dirname, '..', '..', '..', 'practice'),
    ].filter((p): p is string => Boolean(p));

    for (const candidate of candidates) {
      if (fs.existsSync(path.join(candidate, '.lemon', 'tasks.json'))) {
        return candidate;
      }
    }
    return candidates[0] || '';
  }

  private async loadFromDatabase(): Promise<void> {
    if (!this.db.isAvailable) return;
    try {
      const repoRows = await this.db.query<any>('SELECT * FROM code_repositories ORDER BY created_at ASC');
      for (const r of repoRows.rows) {
        this.repos.set(r.id, {
          id: r.id,
          name: r.name,
          localPath: r.local_path,
          defaultTags: Array.isArray(r.default_tags) ? r.default_tags : [],
          lastSyncAt: r.last_sync_at ? new Date(r.last_sync_at).toISOString() : null,
          isWatching: Boolean(r.is_watching),
        });
      }

      const taskRows = await this.db.query<any>('SELECT id, focus_status FROM code_tasks');
      const focusMap = new Map<string, FocusStatus>();
      for (const t of taskRows.rows) {
        focusMap.set(t.id, (t.focus_status as FocusStatus) || 'INACTIVE');
      }

      const runRows = await this.db.query<any>(
        'SELECT * FROM test_runs ORDER BY created_at DESC LIMIT 20',
      );
      this.recentRuns.splice(
        0,
        this.recentRuns.length,
        ...runRows.rows.map((row) => ({
          id: row.id,
          repoId: row.repo_id,
          runner: row.runner,
          totalTasks: row.total_tasks,
          completedTasks: row.completed_tasks,
          failedTasks: row.failed_tasks,
          stubTasks: row.stub_tasks,
          totalTests: row.total_tests,
          passedTests: row.passed_tests,
          failedTests: row.failed_tests,
          durationMs: row.duration_ms,
          createdAt: new Date(row.created_at).toISOString(),
        })),
      );

      for (const repo of this.repos.values()) {
        if (fs.existsSync(path.join(repo.localPath, '.lemon', 'tasks.json'))) {
          this.startWatchingRepo(repo);
        }
      }
      void focusMap;
    } catch (err) {
      this.logger.warn(`Failed initial load from PostgreSQL: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async registerRepo(dto: {
    id?: string;
    localPath: string;
    name?: string;
    defaultTags?: string[];
  }): Promise<CodeRepoView> {
    const resolved = path.resolve(dto.localPath);
    if (!fs.existsSync(resolved)) {
      throw new BadRequestException(`Directory does not exist: ${resolved}`);
    }

    const existing = Array.from(this.repos.values()).find(
      (r) => path.resolve(r.localPath).toLowerCase() === resolved.toLowerCase(),
    );

    const repoId = existing?.id || dto.id || `repo-${path.basename(resolved).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    const record: RepoRecord = {
      id: repoId,
      name: dto.name?.trim() || existing?.name || path.basename(resolved),
      localPath: resolved,
      defaultTags: dto.defaultTags?.length ? dto.defaultTags : existing?.defaultTags || [],
      lastSyncAt: existing?.lastSyncAt || null,
      isWatching: true,
    };

    this.repos.set(repoId, record);

    if (this.db.isAvailable) {
      await this.db.query(
        `INSERT INTO code_repositories (id, name, local_path, default_tags, is_watching, updated_at)
         VALUES ($1, $2, $3, $4::jsonb, $5, NOW())
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, local_path = EXCLUDED.local_path, default_tags = EXCLUDED.default_tags, is_watching = true, updated_at = NOW()`,
        [record.id, record.name, record.localPath, JSON.stringify(record.defaultTags), true],
      );
    }

    await this.syncRepo(repoId);
    this.startWatchingRepo(record);
    return this.buildRepoView(record);
  }

  async unregisterRepo(repoId: string): Promise<void> {
    const repo = this.repos.get(repoId);
    if (!repo) throw new NotFoundException(`Repository not found: ${repoId}`);

    const watcher = this.watchers.get(repoId);
    if (watcher) {
      watcher.close();
      this.watchers.delete(repoId);
    }

    this.repos.delete(repoId);
    for (const [id, c] of this.clusters.entries()) {
      if (c.repoId === repoId) this.clusters.delete(id);
    }
    for (const [id, t] of this.topics.entries()) {
      if (t.repoId === repoId) this.topics.delete(id);
    }
    for (const [id, task] of this.tasks.entries()) {
      if (task.repoId === repoId) this.tasks.delete(id);
    }

    if (this.db.isAvailable) {
      await this.db.query('DELETE FROM code_repositories WHERE id = $1', [repoId]);
    }
  }

  listRepos(): CodeRepoView[] {
    return Array.from(this.repos.values()).map((r) => this.buildRepoView(r));
  }

  getTopicMap(repoId?: string): TopicMapPayload {
    const repos = this.listRepos();
    const filterRepo = (item: { repoId: string }) => !repoId || item.repoId === repoId;

    const tasks = Array.from(this.tasks.values())
      .filter(filterRepo)
      .sort((a, b) => a.order - b.order);

    const topics = Array.from(this.topics.values())
      .filter(filterRepo)
      .sort((a, b) => a.order - b.order);

    const clusters = Array.from(this.clusters.values())
      .filter(filterRepo)
      .map((cluster) => this.recomputeClusterStats(cluster, topics))
      .sort((a, b) => a.order - b.order);

    return {
      dbConnected: this.db.isAvailable,
      dbError: this.db.errorReason,
      repos,
      clusters,
      topics,
      tasks,
      recentRuns: this.recentRuns.filter((r) => !repoId || r.repoId === repoId).slice(0, 12),
    };
  }

  async syncRepo(repoId: string): Promise<{ syncedTasks: number; updatedResults: number }> {
    const repo = this.repos.get(repoId);
    if (!repo) throw new NotFoundException(`Repository not found: ${repoId}`);

    const lemonDir = path.join(repo.localPath, '.lemon');
    const tasksFile = path.join(lemonDir, 'tasks.json');
    const resultsFile = path.join(lemonDir, 'results.json');

    let syncedTasks = 0;
    let updatedResults = 0;

    let rawResults: RawResultsFile = {};
    if (fs.existsSync(resultsFile)) {
      try {
        rawResults = JSON.parse(fs.readFileSync(resultsFile, 'utf-8'));
      } catch (err) {
        this.logger.warn(`Could not parse results.json: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    const resultMap = new Map<string, NonNullable<RawResultsFile['results']>[number]>();
    for (const r of rawResults.results || []) {
      resultMap.set(r.taskId, r);
      updatedResults++;
    }

    if (fs.existsSync(tasksFile)) {
      const spec = JSON.parse(fs.readFileSync(tasksFile, 'utf-8')) as RawTasksSpec;

      for (const c of spec.clusters || []) {
        const clusterView: TopicClusterView = {
          id: c.id,
          repoId,
          folderPath: c.folderPath || c.id,
          order: c.order ?? 0,
          title: c.title,
          subtitle: c.subtitle || '',
          description: c.description || '',
          icon: c.icon || 'folder',
          color: c.color || '#ca8a04',
          prerequisites: c.prerequisites || [],
          topicsCount: 0,
          passedCount: 0,
          failedCount: 0,
          stubCount: 0,
          completionPercent: 0,
        };
        this.clusters.set(c.id, clusterView);
      }

      for (const rawTask of spec.tasks || []) {
        const existingTask = this.tasks.get(rawTask.id);
        const res = resultMap.get(rawTask.id);
        const status: TaskRunStatus = res?.status || 'STUB';
        const testsTotal = res?.tests?.total ?? 0;
        const testsPassed = res?.tests?.passed ?? 0;
        const testsFailed = res?.tests?.failed ?? 0;
        const testsSkipped = res?.tests?.skipped ?? 0;
        const durationMs = res?.durationMs ?? null;
        const lastLogs = res?.logs ?? [];
        const lastRunAt = rawResults.timestamp || null;
        const mergedTags = Array.from(new Set([...(rawTask.tags || []), ...repo.defaultTags]));

        const taskRecord: CodeTaskRecord = {
          id: rawTask.id,
          repoId,
          repoName: repo.name,
          clusterId: rawTask.clusterId || 'general',
          topicId: rawTask.topicId || rawTask.id,
          topicPath: rawTask.topicPath || rawTask.slug,
          folderPath: rawTask.folderPath || '',
          slug: rawTask.slug,
          title: rawTask.title,
          description: rawTask.description || '',
          difficulty: rawTask.difficulty || 'medium',
          tags: mergedTags,
          testSuite: rawTask.testSuite || '',
          testSuites: rawTask.testSuites || (rawTask.testSuite ? [rawTask.testSuite] : []),
          status,
          focusStatus: existingTask?.focusStatus || 'INACTIVE',
          testsTotal,
          testsPassed,
          testsFailed,
          testsSkipped,
          durationMs,
          lastLogs,
          lastRunAt,
          order: rawTask.order ?? syncedTasks + 1,
        };
        this.tasks.set(taskRecord.id, taskRecord);
        syncedTasks++;
      }

      for (const rawTopic of spec.topics || []) {
        const taskId = rawTopic.taskId || rawTopic.id;
        const linkedTask = this.tasks.get(taskId);
        const topicView: TopicNodeView = {
          id: rawTopic.id,
          repoId,
          clusterId: rawTopic.clusterId,
          topicPath: rawTopic.topicPath || `${rawTopic.clusterId}.${rawTopic.id}`,
          folderPath: rawTopic.folderPath || '',
          order: rawTopic.order ?? 0,
          title: rawTopic.title,
          summary: rawTopic.summary || '',
          description: rawTopic.description || '',
          keyConcepts: rawTopic.keyConcepts || [],
          prerequisites: rawTopic.prerequisites || [],
          difficulty: rawTopic.difficulty || 'medium',
          tags: rawTopic.tags || [],
          source: rawTopic.source || 'local',
          taskId,
          status: linkedTask?.status || 'STUB',
          focusStatus: linkedTask?.focusStatus || 'INACTIVE',
          testsTotal: linkedTask?.testsTotal ?? 0,
          testsPassed: linkedTask?.testsPassed ?? 0,
          testsFailed: linkedTask?.testsFailed ?? 0,
          testsSkipped: linkedTask?.testsSkipped ?? 0,
          durationMs: linkedTask?.durationMs ?? null,
          lastRunAt: linkedTask?.lastRunAt ?? null,
        };
        this.topics.set(topicView.id, topicView);
      }
    }

    repo.lastSyncAt = new Date().toISOString();

    if (this.db.isAvailable) {
      await this.persistSyncedRepoToDb(repo, rawResults);
    }

    return { syncedTasks, updatedResults };
  }

  async pushResults(repoId: string, payload: RawResultsFile): Promise<{ processed: number }> {
    const repo = this.repos.get(repoId);
    if (!repo) throw new NotFoundException(`Repository not found: ${repoId}`);

    let processed = 0;
    const now = new Date().toISOString();
    for (const r of payload.results || []) {
      const task = this.tasks.get(r.taskId);
      if (!task) continue;

      const prevStatus = task.status;
      task.status = r.status || task.status;
      task.testsTotal = r.tests?.total ?? task.testsTotal;
      task.testsPassed = r.tests?.passed ?? task.testsPassed;
      task.testsFailed = r.tests?.failed ?? task.testsFailed;
      task.testsSkipped = r.tests?.skipped ?? task.testsSkipped;
      task.durationMs = r.durationMs ?? task.durationMs;
      task.lastLogs = r.logs ?? [];
      task.lastRunAt = payload.timestamp || now;

      const topic = this.topics.get(task.topicId);
      if (topic) {
        topic.status = task.status;
        topic.testsTotal = task.testsTotal;
        topic.testsPassed = task.testsPassed;
        topic.testsFailed = task.testsFailed;
        topic.testsSkipped = task.testsSkipped;
        topic.durationMs = task.durationMs;
        topic.lastRunAt = task.lastRunAt;
      }

      if (prevStatus !== task.status || task.status === 'FAILED' || task.status === 'PASSED') {
        await this.appendTaskEvent(task.id, {
          source: payload.runner || 'lemon-code-jest',
          eventType: task.status === 'PASSED' ? 'TESTS_PASSED' : task.status === 'FAILED' ? 'TESTS_FAILED' : 'TESTS_SYNCED',
          payload: {
            passed: task.testsPassed,
            total: task.testsTotal,
            failed: task.testsFailed,
            durationMs: task.durationMs,
          },
        });
      }
      processed++;
    }

    const summary = payload.summary || {};
    const runRecord: TestRunRecord = {
      id: randomUUID(),
      repoId,
      runner: payload.runner || 'lemon-code-jest',
      totalTasks: summary.totalTasks ?? processed,
      completedTasks: summary.completedTasks ?? 0,
      failedTasks: summary.failedTasks ?? 0,
      stubTasks: summary.stubTasks ?? 0,
      totalTests: summary.totalTests ?? 0,
      passedTests: summary.passedTests ?? 0,
      failedTests: summary.failedTests ?? 0,
      durationMs: payload.totalDurationMs ?? null,
      createdAt: now,
    };
    this.recentRuns.unshift(runRecord);
    if (this.recentRuns.length > 30) this.recentRuns.pop();

    if (this.db.isAvailable) {
      await this.persistRunAndTasksToDb(repo, runRecord);
    }

    return { processed };
  }

  async runTests(
    repoId: string,
    opts?: { clusterId?: string; filter?: string },
  ): Promise<{ ok: boolean; exitCode: number; output: string; topicMap: TopicMapPayload }> {
    const repo = this.repos.get(repoId);
    if (!repo) throw new NotFoundException(`Repository not found: ${repoId}`);

    const runnerScript = path.join(repo.localPath, 'scripts', 'run-tests.js');
    if (!fs.existsSync(runnerScript)) {
      throw new BadRequestException(`Test runner script not found at ${runnerScript}`);
    }

    const args = [runnerScript, '--no-webhook'];
    if (opts?.clusterId) args.push(`--cluster=${opts.clusterId}`);
    if (opts?.filter) args.push(opts.filter);

    const execResult = await new Promise<{ exitCode: number; output: string }>((resolve) => {
      const child = spawn(process.execPath, args, {
        cwd: repo.localPath,
        env: { ...process.env, NODE_ENV: 'test' },
      });
      let combined = '';
      child.stdout.on('data', (chunk) => {
        combined += chunk.toString();
      });
      child.stderr.on('data', (chunk) => {
        combined += chunk.toString();
      });
      child.on('close', (code) => resolve({ exitCode: code ?? 1, output: combined }));
      child.on('error', (err) => resolve({ exitCode: 1, output: err.message }));
    });

    const resultsFile = path.join(repo.localPath, '.lemon', 'results.json');
    if (fs.existsSync(resultsFile)) {
      const rawResults = JSON.parse(fs.readFileSync(resultsFile, 'utf-8')) as RawResultsFile;
      await this.syncRepo(repoId);
      await this.pushResults(repoId, rawResults);
    }

    return {
      ok: execResult.exitCode === 0,
      exitCode: execResult.exitCode,
      output: execResult.output.slice(-4000),
      topicMap: this.getTopicMap(repoId),
    };
  }

  async setTaskFocus(taskId: string, focusStatus: FocusStatus): Promise<CodeTaskRecord> {
    const task = this.tasks.get(taskId);
    if (!task) throw new NotFoundException(`Task not found: ${taskId}`);

    if (focusStatus === 'ACTIVE') {
      for (const other of this.tasks.values()) {
        if (other.id !== taskId && other.focusStatus === 'ACTIVE') {
          other.focusStatus = 'INACTIVE';
          const otherTopic = this.topics.get(other.topicId);
          if (otherTopic) otherTopic.focusStatus = 'INACTIVE';
          if (this.db.isAvailable) {
            await this.db.query('UPDATE code_tasks SET focus_status = $1, updated_at = NOW() WHERE id = $2', [
              'INACTIVE',
              other.id,
            ]);
          }
        }
      }
    }

    task.focusStatus = focusStatus;
    const topic = this.topics.get(task.topicId);
    if (topic) topic.focusStatus = focusStatus;

    if (this.db.isAvailable) {
      await this.db.query('UPDATE code_tasks SET focus_status = $1, updated_at = NOW() WHERE id = $2', [
        focusStatus,
        taskId,
      ]);
    }

    await this.appendTaskEvent(taskId, {
      source: 'lemon-code-lab',
      eventType: focusStatus === 'ACTIVE' ? 'SESSION_STARTED' : 'SESSION_PAUSED',
      payload: {
        action: focusStatus === 'ACTIVE' ? 'focus_started' : 'focus_paused',
        note:
          focusStatus === 'ACTIVE'
            ? 'Разработчик взял тему в фокусную проработку'
            : 'Фокусная сессия по теме поставлена на паузу',
      },
    });

    return task;
  }

  async getTaskEvents(taskId: string): Promise<TaskEventRecord[]> {
    if (this.db.isAvailable) {
      const res = await this.db.query<any>(
        'SELECT * FROM task_events WHERE task_id = $1 ORDER BY created_at DESC LIMIT 50',
        [taskId],
      );
      return res.rows.map((r) => ({
        id: r.id,
        taskId: r.task_id,
        source: r.source,
        eventType: r.event_type,
        payload: r.payload || {},
        createdAt: new Date(r.created_at).toISOString(),
      }));
    }
    return this.events.get(taskId) || [];
  }

  async appendTaskEvent(
    taskId: string,
    dto: { source?: string; eventType: string; payload?: Record<string, unknown> },
  ): Promise<TaskEventRecord> {
    const record: TaskEventRecord = {
      id: randomUUID(),
      taskId,
      source: dto.source || 'lemon-code-lab',
      eventType: dto.eventType,
      payload: dto.payload || {},
      createdAt: new Date().toISOString(),
    };

    const existing = this.events.get(taskId) || [];
    existing.unshift(record);
    this.events.set(taskId, existing.slice(0, 50));

    if (this.db.isAvailable) {
      await this.db.query(
        `INSERT INTO task_events (id, task_id, source, event_type, payload, created_at)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6)`,
        [record.id, record.taskId, record.source, record.eventType, JSON.stringify(record.payload), record.createdAt],
      );
    }

    return record;
  }

  private buildRepoView(repo: RepoRecord): CodeRepoView {
    const repoTasks = Array.from(this.tasks.values()).filter((t) => t.repoId === repo.id);
    return {
      id: repo.id,
      name: repo.name,
      localPath: repo.localPath,
      defaultTags: repo.defaultTags,
      tasksCount: repoTasks.length,
      passedCount: repoTasks.filter((t) => t.status === 'PASSED').length,
      failedCount: repoTasks.filter((t) => t.status === 'FAILED').length,
      stubCount: repoTasks.filter((t) => t.status === 'STUB' || t.status === 'NEW').length,
      lastSyncAt: repo.lastSyncAt,
      isWatching: repo.isWatching,
    };
  }

  private recomputeClusterStats(cluster: TopicClusterView, allTopics: TopicNodeView[]): TopicClusterView {
    const childTopics = allTopics.filter((t) => t.clusterId === cluster.id && t.repoId === cluster.repoId);
    const total = childTopics.length;
    const passed = childTopics.filter((t) => t.status === 'PASSED').length;
    const failed = childTopics.filter((t) => t.status === 'FAILED').length;
    const stub = childTopics.filter((t) => t.status !== 'PASSED' && t.status !== 'FAILED').length;
    return {
      ...cluster,
      topicsCount: total,
      passedCount: passed,
      failedCount: failed,
      stubCount: stub,
      completionPercent: total > 0 ? Math.round((passed / total) * 100) : 0,
    };
  }

  private startWatchingRepo(repo: RepoRecord): void {
    if (this.watchers.has(repo.id)) return;
    const lemonDir = path.join(repo.localPath, '.lemon');
    if (!fs.existsSync(lemonDir)) return;

    try {
      const watcher = fs.watch(lemonDir, (_eventType, filename) => {
        if (!filename || (!filename.endsWith('tasks.json') && !filename.endsWith('results.json'))) {
          return;
        }
        const existingTimer = this.debounceTimers.get(repo.id);
        if (existingTimer) clearTimeout(existingTimer);
        const timer = setTimeout(() => {
          void this.syncRepo(repo.id).catch((err) =>
            this.logger.warn(`Watcher sync failed for ${repo.id}: ${err instanceof Error ? err.message : String(err)}`),
          );
        }, 400);
        this.debounceTimers.set(repo.id, timer);
      });
      this.watchers.set(repo.id, watcher);
    } catch (err) {
      this.logger.warn(`Could not watch ${lemonDir}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  private async persistSyncedRepoToDb(repo: RepoRecord, rawResults: RawResultsFile): Promise<void> {
    try {
      await this.db.withTransaction(async (client) => {
        await client.query('UPDATE code_repositories SET last_sync_at = NOW(), updated_at = NOW() WHERE id = $1', [
          repo.id,
        ]);

        for (const c of this.clusters.values()) {
          if (c.repoId !== repo.id) continue;
          await client.query(
            `INSERT INTO topic_clusters (id, repo_id, folder_path, sort_order, title, subtitle, description, icon, color, prerequisites, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, NOW())
             ON CONFLICT (id) DO UPDATE SET
               folder_path = EXCLUDED.folder_path,
               sort_order = EXCLUDED.sort_order,
               title = EXCLUDED.title,
               subtitle = EXCLUDED.subtitle,
               description = EXCLUDED.description,
               icon = EXCLUDED.icon,
               color = EXCLUDED.color,
               prerequisites = EXCLUDED.prerequisites,
               updated_at = NOW()`,
            [
              c.id,
              c.repoId,
              c.folderPath,
              c.order,
              c.title,
              c.subtitle,
              c.description,
              c.icon,
              c.color,
              JSON.stringify(c.prerequisites),
            ],
          );
        }

        for (const t of this.topics.values()) {
          if (t.repoId !== repo.id) continue;
          await client.query(
            `INSERT INTO topics (id, repo_id, cluster_id, topic_path, folder_path, sort_order, title, summary, description, key_concepts, prerequisites, difficulty, tags, source, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::jsonb, $12, $13::jsonb, $14, NOW())
             ON CONFLICT (id) DO UPDATE SET
               cluster_id = EXCLUDED.cluster_id,
               topic_path = EXCLUDED.topic_path,
               folder_path = EXCLUDED.folder_path,
               sort_order = EXCLUDED.sort_order,
               title = EXCLUDED.title,
               summary = EXCLUDED.summary,
               description = EXCLUDED.description,
               key_concepts = EXCLUDED.key_concepts,
               prerequisites = EXCLUDED.prerequisites,
               difficulty = EXCLUDED.difficulty,
               tags = EXCLUDED.tags,
               source = EXCLUDED.source,
               updated_at = NOW()`,
            [
              t.id,
              t.repoId,
              t.clusterId,
              t.topicPath,
              t.folderPath,
              t.order,
              t.title,
              t.summary,
              t.description,
              JSON.stringify(t.keyConcepts),
              JSON.stringify(t.prerequisites),
              t.difficulty,
              JSON.stringify(t.tags),
              t.source,
            ],
          );
        }

        for (const task of this.tasks.values()) {
          if (task.repoId !== repo.id) continue;
          await client.query(
            `INSERT INTO code_tasks (
               id, repo_id, cluster_id, topic_id, topic_path, folder_path, slug, title, description,
               difficulty, tags, test_suite, test_suites, status, focus_status, tests_total, tests_passed,
               tests_failed, tests_skipped, duration_ms, last_logs, last_run_at, sort_order, updated_at
             )
             VALUES (
               $1, $2, $3, $4, $5, $6, $7, $8, $9,
               $10, $11::jsonb, $12, $13::jsonb, $14, $15, $16, $17,
               $18, $19, $20, $21::jsonb, $22, $23, NOW()
             )
             ON CONFLICT (id) DO UPDATE SET
               cluster_id = EXCLUDED.cluster_id,
               topic_id = EXCLUDED.topic_id,
               topic_path = EXCLUDED.topic_path,
               folder_path = EXCLUDED.folder_path,
               title = EXCLUDED.title,
               description = EXCLUDED.description,
               difficulty = EXCLUDED.difficulty,
               tags = EXCLUDED.tags,
               test_suite = EXCLUDED.test_suite,
               test_suites = EXCLUDED.test_suites,
               status = EXCLUDED.status,
               tests_total = EXCLUDED.tests_total,
               tests_passed = EXCLUDED.tests_passed,
               tests_failed = EXCLUDED.tests_failed,
               tests_skipped = EXCLUDED.tests_skipped,
               duration_ms = EXCLUDED.duration_ms,
               last_logs = EXCLUDED.last_logs,
               last_run_at = EXCLUDED.last_run_at,
               sort_order = EXCLUDED.sort_order,
               updated_at = NOW()`,
            [
              task.id,
              task.repoId,
              task.clusterId,
              task.topicId,
              task.topicPath,
              task.folderPath,
              task.slug,
              task.title,
              task.description,
              task.difficulty,
              JSON.stringify(task.tags),
              task.testSuite,
              JSON.stringify(task.testSuites),
              task.status,
              task.focusStatus,
              task.testsTotal,
              task.testsPassed,
              task.testsFailed,
              task.testsSkipped,
              task.durationMs,
              JSON.stringify(task.lastLogs),
              task.lastRunAt,
              task.order,
            ],
          );
        }

        if (rawResults.summary && this.recentRuns.length === 0) {
          const runId = randomUUID();
          await client.query(
            `INSERT INTO test_runs (id, repo_id, runner, total_tasks, completed_tasks, failed_tasks, stub_tasks, total_tests, passed_tests, failed_tests, duration_ms, summary)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb)`,
            [
              runId,
              repo.id,
              rawResults.runner || 'lemon-code-jest',
              rawResults.summary.totalTasks ?? 0,
              rawResults.summary.completedTasks ?? 0,
              rawResults.summary.failedTasks ?? 0,
              rawResults.summary.stubTasks ?? 0,
              rawResults.summary.totalTests ?? 0,
              rawResults.summary.passedTests ?? 0,
              rawResults.summary.failedTests ?? 0,
              rawResults.totalDurationMs ?? null,
              JSON.stringify(rawResults.summary),
            ],
          );
        }
      });
    } catch (err) {
      this.logger.warn(`Failed persisting sync to PostgreSQL: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  private async persistRunAndTasksToDb(repo: RepoRecord, run: TestRunRecord): Promise<void> {
    try {
      await this.db.withTransaction(async (client) => {
        await client.query(
          `INSERT INTO test_runs (id, repo_id, runner, total_tasks, completed_tasks, failed_tasks, stub_tasks, total_tests, passed_tests, failed_tests, duration_ms, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
          [
            run.id,
            run.repoId,
            run.runner,
            run.totalTasks,
            run.completedTasks,
            run.failedTasks,
            run.stubTasks,
            run.totalTests,
            run.passedTests,
            run.failedTests,
            run.durationMs,
            run.createdAt,
          ],
        );

        for (const task of this.tasks.values()) {
          if (task.repoId !== repo.id) continue;
          await client.query(
            `UPDATE code_tasks
             SET status = $1, tests_total = $2, tests_passed = $3, tests_failed = $4, tests_skipped = $5,
                 duration_ms = $6, last_logs = $7::jsonb, last_run_at = $8, updated_at = NOW()
             WHERE id = $9`,
            [
              task.status,
              task.testsTotal,
              task.testsPassed,
              task.testsFailed,
              task.testsSkipped,
              task.durationMs,
              JSON.stringify(task.lastLogs),
              task.lastRunAt,
              task.id,
            ],
          );
        }
      });
    } catch (err) {
      this.logger.warn(`Failed persisting test run to PostgreSQL: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}
