import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { DatabaseService } from '../database/database.service';
import {
  CourseModuleView,
  CoursePlanStatus,
  CourseQuizQuestionFeedback,
  CourseTaskStatus,
  CourseTestLog,
  CourseTopicProgress,
  CourseTopicView,
  CsCoursePayload,
} from './cs-course.types';

interface RawCourseSpec {
  book?: { title: string; author: string; language: string };
  modules?: Array<{
    id: string;
    folderPath: string;
    order: number;
    title: string;
    subtitle?: string;
    bookChapter?: string;
    description?: string;
    icon?: string;
    color?: string;
    prerequisites?: string[];
  }>;
  topics?: Array<{
    id: string;
    moduleId: string;
    order: number;
    globalOrder: number;
    folderPath: string;
    title: string;
    bookRef?: string;
    summary?: string;
    description?: string;
    keyConcepts?: string[];
    prerequisites?: string[];
    difficulty?: 'easy' | 'medium' | 'hard';
    estimatedMinutes?: number;
    theoryFile?: string;
    quizFile?: string;
    task: {
      id: string;
      title: string;
      description?: string;
      entryFile: string;
      testSuite: string;
    };
  }>;
}

interface RawQuizFile {
  topicId: string;
  questions: Array<{
    id: string;
    prompt: string;
    codeSnippet?: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

interface RawResultsFile {
  timestamp?: string;
  results?: Array<{
    topicId: string;
    taskId: string;
    status?: CourseTaskStatus;
    tests?: { total?: number; passed?: number; failed?: number };
    durationMs?: number | null;
    logs?: CourseTestLog[];
  }>;
}

interface StoredProgressRecord {
  planStatus: CoursePlanStatus;
  assignedNote: string;
  targetDate: string | null;
  theoryCompleted: boolean;
  quizScore: number | null;
  quizTotal: number;
  quizPassed: boolean;
  quizAnswers: Record<string, number>;
  taskStatus?: CourseTaskStatus;
  testsTotal?: number;
  testsPassed?: number;
  testsFailed?: number;
  durationMs?: number | null;
  lastLogs?: CourseTestLog[];
  lastRunAt?: string | null;
  updatedAt: string | null;
}

@Injectable()
export class CsCourseService implements OnModuleInit {
  private readonly logger = new Logger(CsCourseService.name);
  private courseRoot = '';
  private readonly progressMap = new Map<string, StoredProgressRecord>();

  constructor(private readonly db: DatabaseService) {}

  async onModuleInit(): Promise<void> {
    this.courseRoot = this.resolveCourseRoot();
    await this.loadProgressStore();
  }

  private resolveCourseRoot(): string {
    const envPath = process.env.CS_COURSE_DIR;
    const candidates = [
      envPath ? path.resolve(process.cwd(), envPath) : null,
      path.resolve(process.cwd(), '..', 'cs-course'),
      path.resolve(process.cwd(), 'cs-course'),
      path.resolve(__dirname, '..', '..', '..', 'cs-course'),
    ].filter((p): p is string => Boolean(p));

    for (const c of candidates) {
      if (fs.existsSync(path.join(c, '.lemon', 'course.json'))) {
        return c;
      }
    }
    return candidates[0] || '';
  }

  private get progressJsonPath(): string {
    return path.join(this.courseRoot, '.lemon', 'progress.json');
  }

  private async loadProgressStore(): Promise<void> {
    if (this.db.isAvailable) {
      try {
        const res = await this.db.query<any>('SELECT * FROM cs_course_progress');
        for (const row of res.rows) {
          this.progressMap.set(row.topic_id, {
            planStatus: (row.plan_status as CoursePlanStatus) || 'UNASSIGNED',
            assignedNote: row.assigned_note || '',
            targetDate: row.target_date || null,
            theoryCompleted: Boolean(row.theory_completed),
            quizScore: row.quiz_score ?? null,
            quizTotal: row.quiz_total ?? 0,
            quizPassed: Boolean(row.quiz_passed),
            quizAnswers: (row.quiz_answers as Record<string, number>) || {},
            taskStatus: (row.task_status as CourseTaskStatus) || 'STUB',
            testsTotal: row.tests_total ?? 0,
            testsPassed: row.tests_passed ?? 0,
            testsFailed: row.tests_failed ?? 0,
            durationMs: row.duration_ms ?? null,
            lastLogs: Array.isArray(row.last_logs) ? row.last_logs : [],
            lastRunAt: row.last_run_at ? new Date(row.last_run_at).toISOString() : null,
            updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null,
          });
        }
        return;
      } catch (err) {
        this.logger.warn(`Failed loading cs_course_progress from DB: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    if (this.courseRoot && fs.existsSync(this.progressJsonPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(this.progressJsonPath, 'utf-8')) as Record<string, StoredProgressRecord>;
        for (const [topicId, rec] of Object.entries(parsed)) {
          this.progressMap.set(topicId, rec);
        }
      } catch (err) {
        this.logger.warn(`Failed parsing progress.json: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  private async saveTopicProgress(topicId: string, record: StoredProgressRecord): Promise<void> {
    this.progressMap.set(topicId, record);

    if (this.db.isAvailable) {
      await this.db.query(
        `INSERT INTO cs_course_progress (
           topic_id, plan_status, assigned_note, target_date, theory_completed,
           quiz_score, quiz_total, quiz_answers, quiz_passed,
           task_status, tests_total, tests_passed, tests_failed, duration_ms, last_logs, last_run_at, updated_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11, $12, $13, $14, $15::jsonb, $16, NOW())
         ON CONFLICT (topic_id) DO UPDATE SET
           plan_status = EXCLUDED.plan_status,
           assigned_note = EXCLUDED.assigned_note,
           target_date = EXCLUDED.target_date,
           theory_completed = EXCLUDED.theory_completed,
           quiz_score = EXCLUDED.quiz_score,
           quiz_total = EXCLUDED.quiz_total,
           quiz_answers = EXCLUDED.quiz_answers,
           quiz_passed = EXCLUDED.quiz_passed,
           task_status = EXCLUDED.task_status,
           tests_total = EXCLUDED.tests_total,
           tests_passed = EXCLUDED.tests_passed,
           tests_failed = EXCLUDED.tests_failed,
           duration_ms = EXCLUDED.duration_ms,
           last_logs = EXCLUDED.last_logs,
           last_run_at = EXCLUDED.last_run_at,
           updated_at = NOW()`,
        [
          topicId,
          record.planStatus,
          record.assignedNote,
          record.targetDate,
          record.theoryCompleted,
          record.quizScore,
          record.quizTotal,
          JSON.stringify(record.quizAnswers || {}),
          record.quizPassed,
          record.taskStatus || 'STUB',
          record.testsTotal ?? 0,
          record.testsPassed ?? 0,
          record.testsFailed ?? 0,
          record.durationMs ?? null,
          JSON.stringify(record.lastLogs || []),
          record.lastRunAt || null,
        ],
      );
      return;
    }

    if (this.courseRoot) {
      fs.mkdirSync(path.dirname(this.progressJsonPath), { recursive: true });
      const serializable: Record<string, StoredProgressRecord> = {};
      for (const [k, v] of this.progressMap.entries()) {
        serializable[k] = v;
      }
      fs.writeFileSync(this.progressJsonPath, JSON.stringify(serializable, null, 2), 'utf-8');
    }
  }

  private readCourseSpec(): RawCourseSpec {
    if (!this.courseRoot) this.courseRoot = this.resolveCourseRoot();
    const specFile = path.join(this.courseRoot, '.lemon', 'course.json');
    if (!fs.existsSync(specFile)) {
      throw new NotFoundException(`Course spec not found at ${specFile}`);
    }
    return JSON.parse(fs.readFileSync(specFile, 'utf-8')) as RawCourseSpec;
  }

  private readResultsFile(): RawResultsFile {
    const resultsFile = path.join(this.courseRoot, '.lemon', 'results.json');
    if (!fs.existsSync(resultsFile)) return {};
    try {
      return JSON.parse(fs.readFileSync(resultsFile, 'utf-8')) as RawResultsFile;
    } catch {
      return {};
    }
  }

  private readQuizFile(relQuizFile?: string): RawQuizFile | null {
    if (!relQuizFile) return null;
    const fullPath = path.join(this.courseRoot, relQuizFile);
    if (!fs.existsSync(fullPath)) return null;
    try {
      return JSON.parse(fs.readFileSync(fullPath, 'utf-8')) as RawQuizFile;
    } catch {
      return null;
    }
  }

  private buildQuizFeedback(
    rawQuiz: RawQuizFile | null,
    answers: Record<string, number>,
  ): CourseQuizQuestionFeedback[] {
    if (!rawQuiz || Object.keys(answers).length === 0) return [];
    return rawQuiz.questions.map((q) => {
      const selected = answers[q.id] ?? null;
      return {
        questionId: q.id,
        selectedIndex: selected,
        correctIndex: q.correctIndex,
        isCorrect: selected === q.correctIndex,
        explanation: q.explanation,
      };
    });
  }

  getCourse(): CsCoursePayload {
    const spec = this.readCourseSpec();
    const rawResults = this.readResultsFile();
    const resultByTopic = new Map(
      (rawResults.results || []).map((r) => [r.topicId, r]),
    );

    const topics: CourseTopicView[] = (spec.topics || []).map((t) => {
      const theoryFullPath = t.theoryFile ? path.join(this.courseRoot, t.theoryFile) : '';
      const theoryMarkdown =
        theoryFullPath && fs.existsSync(theoryFullPath)
          ? fs.readFileSync(theoryFullPath, 'utf-8')
          : '';

      const rawQuiz = this.readQuizFile(t.quizFile);
      const quizQuestions = (rawQuiz?.questions || []).map((q) => ({
        id: q.id,
        prompt: q.prompt,
        codeSnippet: q.codeSnippet,
        options: q.options,
      }));

      const stored = this.progressMap.get(t.id);
      const fileResult = resultByTopic.get(t.id);

      const taskStatus: CourseTaskStatus =
        fileResult?.status || stored?.taskStatus || 'STUB';
      const testsTotal = fileResult?.tests?.total ?? stored?.testsTotal ?? 0;
      const testsPassed = fileResult?.tests?.passed ?? stored?.testsPassed ?? 0;
      const testsFailed = fileResult?.tests?.failed ?? stored?.testsFailed ?? 0;
      const durationMs = fileResult?.durationMs ?? stored?.durationMs ?? null;
      const lastLogs = fileResult?.logs ?? stored?.lastLogs ?? [];
      const lastRunAt = rawResults.timestamp || stored?.lastRunAt || null;

      const quizAnswers = stored?.quizAnswers || {};
      const quizFeedback = stored?.quizScore !== null && stored?.quizScore !== undefined
        ? this.buildQuizFeedback(rawQuiz, quizAnswers)
        : [];

      const progress: CourseTopicProgress = {
        planStatus: stored?.planStatus || 'UNASSIGNED',
        assignedNote: stored?.assignedNote || '',
        targetDate: stored?.targetDate || null,
        theoryCompleted: stored?.theoryCompleted ?? false,
        quizScore: stored?.quizScore ?? null,
        quizTotal: quizQuestions.length,
        quizPassed: stored?.quizPassed ?? false,
        quizAnswers,
        quizFeedback,
        updatedAt: stored?.updatedAt || null,
      };

      return {
        id: t.id,
        moduleId: t.moduleId,
        order: t.order,
        globalOrder: t.globalOrder,
        folderPath: t.folderPath,
        title: t.title,
        bookRef: t.bookRef || '',
        summary: t.summary || '',
        description: t.description || '',
        keyConcepts: t.keyConcepts || [],
        prerequisites: t.prerequisites || [],
        difficulty: t.difficulty || 'medium',
        estimatedMinutes: t.estimatedMinutes ?? 30,
        theoryMarkdown,
        quizQuestions,
        task: {
          id: t.task.id,
          title: t.task.title,
          description: t.task.description || '',
          entryFile: t.task.entryFile,
          testSuite: t.task.testSuite,
          status: taskStatus,
          testsTotal,
          testsPassed,
          testsFailed,
          durationMs,
          lastLogs,
          lastRunAt,
        },
        progress,
      };
    });

    const modules: CourseModuleView[] = (spec.modules || []).map((m) => {
      const childTopics = topics.filter((t) => t.moduleId === m.id);
      const count = childTopics.length;
      const theoryDoneCount = childTopics.filter((t) => t.progress.theoryCompleted).length;
      const quizDoneCount = childTopics.filter((t) => t.progress.quizPassed).length;
      const codeDoneCount = childTopics.filter((t) => t.task.status === 'PASSED').length;
      const plannedCount = childTopics.filter((t) => t.progress.planStatus !== 'UNASSIGNED').length;

      // Каждая тема имеет 3 вехи: теория, квиз, код-задача
      const totalMilestones = count * 3;
      const achievedMilestones = theoryDoneCount + quizDoneCount + codeDoneCount;
      const completionPercent = totalMilestones > 0 ? Math.round((achievedMilestones / totalMilestones) * 100) : 0;

      return {
        id: m.id,
        folderPath: m.folderPath,
        order: m.order,
        title: m.title,
        subtitle: m.subtitle || '',
        bookChapter: m.bookChapter || '',
        description: m.description || '',
        icon: m.icon || 'menu_book',
        color: m.color || '#986801',
        prerequisites: m.prerequisites || [],
        topicsCount: count,
        plannedCount,
        theoryDoneCount,
        quizDoneCount,
        codeDoneCount,
        completionPercent,
      };
    });

    return {
      dbConnected: this.db.isAvailable,
      dbError: this.db.errorReason,
      dbTarget: this.db.dbTarget,
      courseRoot: this.courseRoot,
      book: spec.book || {
        title: 'Теоретический минимум по Computer Science',
        author: 'Владстон Феррейра Фило',
        language: 'TypeScript + Jest',
      },
      modules,
      topics,
      lastRunTimestamp: rawResults.timestamp || null,
    };
  }

  private getOrInitStored(topicId: string, quizTotal: number): StoredProgressRecord {
    const existing = this.progressMap.get(topicId);
    if (existing) return { ...existing };
    return {
      planStatus: 'UNASSIGNED',
      assignedNote: '',
      targetDate: null,
      theoryCompleted: false,
      quizScore: null,
      quizTotal,
      quizPassed: false,
      quizAnswers: {},
      updatedAt: null,
    };
  }

  private findRawTopicOrThrow(topicId: string) {
    const spec = this.readCourseSpec();
    const raw = (spec.topics || []).find((t) => t.id === topicId);
    if (!raw) throw new NotFoundException(`Course topic not found: ${topicId}`);
    return raw;
  }

  async updateTopicPlan(
    topicId: string,
    dto: { planStatus: CoursePlanStatus; assignedNote?: string; targetDate?: string | null },
  ): Promise<CsCoursePayload> {
    const rawTopic = this.findRawTopicOrThrow(topicId);
    const rawQuiz = this.readQuizFile(rawTopic.quizFile);
    const current = this.getOrInitStored(topicId, rawQuiz?.questions.length ?? 0);

    current.planStatus = dto.planStatus;
    if (dto.assignedNote !== undefined) current.assignedNote = dto.assignedNote;
    if (dto.targetDate !== undefined) current.targetDate = dto.targetDate || null;
    current.updatedAt = new Date().toISOString();

    await this.saveTopicProgress(topicId, current);
    return this.getCourse();
  }

  async setTheoryCompleted(topicId: string, completed: boolean): Promise<CsCoursePayload> {
    const rawTopic = this.findRawTopicOrThrow(topicId);
    const rawQuiz = this.readQuizFile(rawTopic.quizFile);
    const current = this.getOrInitStored(topicId, rawQuiz?.questions.length ?? 0);

    current.theoryCompleted = completed;
    if (completed && current.planStatus === 'UNASSIGNED') {
      current.planStatus = 'IN_PROGRESS';
    }
    current.updatedAt = new Date().toISOString();

    await this.saveTopicProgress(topicId, current);
    return this.getCourse();
  }

  async submitQuiz(
    topicId: string,
    answers: Record<string, number>,
  ): Promise<{
    score: number;
    total: number;
    passed: boolean;
    feedback: CourseQuizQuestionFeedback[];
    course: CsCoursePayload;
  }> {
    const rawTopic = this.findRawTopicOrThrow(topicId);
    const rawQuiz = this.readQuizFile(rawTopic.quizFile);
    if (!rawQuiz) {
      throw new BadRequestException(`Quiz not configured for topic: ${topicId}`);
    }

    const feedback = this.buildQuizFeedback(rawQuiz, answers || {});
    const score = feedback.filter((f) => f.isCorrect).length;
    const total = rawQuiz.questions.length;
    const passed = total > 0 && score === total;

    const current = this.getOrInitStored(topicId, total);
    current.quizScore = score;
    current.quizTotal = total;
    current.quizPassed = passed;
    current.quizAnswers = answers || {};
    if (current.planStatus === 'UNASSIGNED') {
      current.planStatus = 'IN_PROGRESS';
    }
    current.updatedAt = new Date().toISOString();

    await this.saveTopicProgress(topicId, current);

    return {
      score,
      total,
      passed,
      feedback,
      course: this.getCourse(),
    };
  }

  async runTests(opts?: {
    moduleId?: string;
    topicId?: string;
  }): Promise<{ ok: boolean; exitCode: number; output: string; course: CsCoursePayload }> {
    if (!this.courseRoot) this.courseRoot = this.resolveCourseRoot();
    const runnerScript = path.join(this.courseRoot, 'scripts', 'run-tests.js');
    if (!fs.existsSync(runnerScript)) {
      throw new BadRequestException(`Course test runner not found at ${runnerScript}`);
    }

    const args = [runnerScript];
    if (opts?.moduleId) args.push(`--module=${opts.moduleId}`);
    if (opts?.topicId) args.push(`--topic=${opts.topicId}`);

    const execResult = await new Promise<{ exitCode: number; output: string }>((resolve) => {
      const child = spawn(process.execPath, args, {
        cwd: this.courseRoot,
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

    const rawResults = this.readResultsFile();
    for (const r of rawResults.results || []) {
      const stored = this.getOrInitStored(r.topicId, 0);
      stored.taskStatus = r.status || 'STUB';
      stored.testsTotal = r.tests?.total ?? 0;
      stored.testsPassed = r.tests?.passed ?? 0;
      stored.testsFailed = r.tests?.failed ?? 0;
      stored.durationMs = r.durationMs ?? null;
      stored.lastLogs = r.logs ?? [];
      stored.lastRunAt = rawResults.timestamp || new Date().toISOString();
      stored.updatedAt = new Date().toISOString();
      await this.saveTopicProgress(r.topicId, stored);
    }

    return {
      ok: execResult.exitCode === 0,
      exitCode: execResult.exitCode,
      output: execResult.output.slice(-4000),
      course: this.getCourse(),
    };
  }
}
