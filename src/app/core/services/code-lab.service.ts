import { Injectable, inject } from '@angular/core';
import {
  BehaviorSubject,
  Observable,
  catchError,
  combineLatest,
  finalize,
  map,
  of,
  shareReplay,
  tap,
} from 'rxjs';
import {
  CodeLabMetrics,
  CodeRepoView,
  CodeTaskRecord,
  TaskEventRecord,
  TaskStatusFilter,
  TestRunRecord,
  TopicClusterView,
  TopicMapPayload,
  TopicMapViewMode,
  TopicNodeView,
} from '../models/code-lab.models';
import { ApiService } from './api.service';

const EMPTY_MAP: TopicMapPayload = {
  dbConnected: false,
  dbError: null,
  repos: [],
  clusters: [],
  topics: [],
  tasks: [],
  recentRuns: [],
};

@Injectable({ providedIn: 'root' })
export class CodeLabService {
  private readonly api = inject(ApiService);

  private readonly topicMapSubject = new BehaviorSubject<TopicMapPayload>(EMPTY_MAP);
  private readonly selectedRepoIdSubject = new BehaviorSubject<string | null>(null);
  private readonly selectedClusterIdSubject = new BehaviorSubject<string | null>(null);
  private readonly selectedTopicIdSubject = new BehaviorSubject<string | null>(null);
  private readonly selectedTagSubject = new BehaviorSubject<string | null>(null);
  private readonly statusFilterSubject = new BehaviorSubject<TaskStatusFilter>('ALL');
  private readonly searchQuerySubject = new BehaviorSubject<string>('');
  private readonly viewModeSubject = new BehaviorSubject<TopicMapViewMode>('roadmap');
  private readonly isRunningTestsSubject = new BehaviorSubject<boolean>(false);
  private readonly lastRunnerOutputSubject = new BehaviorSubject<string | null>(null);

  readonly topicMap$: Observable<TopicMapPayload> = this.topicMapSubject.asObservable();
  readonly selectedRepoId$: Observable<string | null> = this.selectedRepoIdSubject.asObservable();
  readonly selectedClusterId$: Observable<string | null> = this.selectedClusterIdSubject.asObservable();
  readonly selectedTopicId$: Observable<string | null> = this.selectedTopicIdSubject.asObservable();
  readonly selectedTag$: Observable<string | null> = this.selectedTagSubject.asObservable();
  readonly statusFilter$: Observable<TaskStatusFilter> = this.statusFilterSubject.asObservable();
  readonly searchQuery$: Observable<string> = this.searchQuerySubject.asObservable();
  readonly viewMode$: Observable<TopicMapViewMode> = this.viewModeSubject.asObservable();
  readonly isRunningTests$: Observable<boolean> = this.isRunningTestsSubject.asObservable();
  readonly lastRunnerOutput$: Observable<string | null> = this.lastRunnerOutputSubject.asObservable();

  readonly dbStatus$ = this.topicMap$.pipe(
    map((m) => ({ connected: m.dbConnected, error: m.dbError })),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly repos$: Observable<CodeRepoView[]> = this.topicMap$.pipe(
    map((m) => m.repos),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly clusters$: Observable<TopicClusterView[]> = this.topicMap$.pipe(
    map((m) => m.clusters),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly topics$: Observable<TopicNodeView[]> = this.topicMap$.pipe(
    map((m) => m.topics),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly allTasks$: Observable<CodeTaskRecord[]> = this.topicMap$.pipe(
    map((m) => m.tasks),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly recentRuns$: Observable<TestRunRecord[]> = this.topicMap$.pipe(
    map((m) => m.recentRuns),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly selectedTopic$: Observable<TopicNodeView | null> = combineLatest([
    this.topics$,
    this.selectedTopicId$,
  ]).pipe(
    map(([topics, selectedId]) => topics.find((t) => t.id === selectedId) ?? topics[0] ?? null),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly filteredTasks$: Observable<CodeTaskRecord[]> = combineLatest([
    this.allTasks$,
    this.selectedClusterId$,
    this.selectedTopicId$,
    this.selectedTag$,
    this.statusFilter$,
    this.searchQuery$,
  ]).pipe(
    map(([tasks, clusterId, topicId, tag, statusFilter, query]) => {
      const q = query.trim().toLowerCase();
      return tasks.filter((task) => {
        if (clusterId && task.clusterId !== clusterId) return false;
        if (topicId && task.topicId !== topicId) return false;
        if (tag && !task.tags.includes(tag)) return false;

        if (statusFilter === 'ACTIVE' && task.focusStatus !== 'ACTIVE') return false;
        if (statusFilter === 'PASSED' && task.status !== 'PASSED') return false;
        if (statusFilter === 'FAILED' && task.status !== 'FAILED') return false;
        if (statusFilter === 'STUB' && task.status !== 'STUB' && task.status !== 'NEW') return false;

        if (q) {
          const hay = `${task.title} ${task.description} ${task.topicPath} ${task.tags.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly activeTask$: Observable<CodeTaskRecord | null> = this.allTasks$.pipe(
    map((tasks) => tasks.find((t) => t.focusStatus === 'ACTIVE') ?? null),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly tagCloud$: Observable<Array<{ name: string; count: number }>> = this.allTasks$.pipe(
    map((tasks) => {
      const counts = new Map<string, number>();
      for (const t of tasks) {
        for (const tag of t.tags) {
          counts.set(tag, (counts.get(tag) || 0) + 1);
        }
      }
      return Array.from(counts.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count);
    }),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly metrics$: Observable<CodeLabMetrics> = this.allTasks$.pipe(
    map((tasks) => {
      const total = tasks.length;
      const active = tasks.filter((t) => t.focusStatus === 'ACTIVE').length;
      const passed = tasks.filter((t) => t.status === 'PASSED').length;
      const failed = tasks.filter((t) => t.status === 'FAILED').length;
      const stub = tasks.filter((t) => t.status === 'STUB' || t.status === 'NEW').length;
      const testsTotal = tasks.reduce((acc, t) => acc + (t.testsTotal || 0), 0);
      const testsPassed = tasks.reduce((acc, t) => acc + (t.testsPassed || 0), 0);
      const completionPercent = total > 0 ? Math.round((passed / total) * 100) : 0;
      return { total, active, passed, failed, stub, testsTotal, testsPassed, completionPercent };
    }),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  constructor() {
    this.refreshAll().subscribe();
  }

  refreshAll(repoId?: string | null): Observable<TopicMapPayload> {
    const targetRepo = repoId === undefined ? this.selectedRepoIdSubject.value : repoId;
    return this.api.getTopicMap(targetRepo).pipe(
      catchError(() => of(EMPTY_MAP)),
      tap((payload) => {
        this.topicMapSubject.next(payload);
      }),
    );
  }

  setViewMode(mode: TopicMapViewMode): void {
    this.viewModeSubject.next(mode);
  }

  selectRepo(repoId: string | null): void {
    const next = this.selectedRepoIdSubject.value === repoId ? null : repoId;
    this.selectedRepoIdSubject.next(next);
    this.refreshAll(next).subscribe();
  }

  selectCluster(clusterId: string | null): void {
    const next = this.selectedClusterIdSubject.value === clusterId ? null : clusterId;
    this.selectedClusterIdSubject.next(next);
    if (next && this.selectedTopicIdSubject.value) {
      const currentTopic = this.topicMapSubject.value.topics.find((t) => t.id === this.selectedTopicIdSubject.value);
      if (currentTopic && currentTopic.clusterId !== next) {
        this.selectedTopicIdSubject.next(null);
      }
    }
  }

  selectTopic(topicId: string | null): void {
    this.selectedTopicIdSubject.next(topicId);
  }

  selectTag(tag: string | null): void {
    const current = this.selectedTagSubject.value;
    this.selectedTagSubject.next(current === tag ? null : tag);
  }

  setStatusFilter(filter: TaskStatusFilter): void {
    this.statusFilterSubject.next(filter);
  }

  setSearchQuery(query: string): void {
    this.searchQuerySubject.next(query);
  }

  startTask(taskId: string): void {
    this.api.setTaskFocus(taskId, 'ACTIVE').subscribe({
      next: () => this.refreshAll().subscribe(),
    });
  }

  pauseTask(taskId: string): void {
    this.api.setTaskFocus(taskId, 'INACTIVE').subscribe({
      next: () => this.refreshAll().subscribe(),
    });
  }

  syncRepo(repoId: string): void {
    this.api.syncCodeRepo(repoId).subscribe({
      next: () => this.refreshAll().subscribe(),
      error: () => this.refreshAll().subscribe(),
    });
  }

  runTests(opts?: { clusterId?: string; filter?: string }): void {
    const repos = this.topicMapSubject.value.repos;
    const repoId = this.selectedRepoIdSubject.value || repos[0]?.id || 'repo-lemon-code-js';
    if (this.isRunningTestsSubject.value) return;

    this.isRunningTestsSubject.next(true);
    this.api
      .runCodeTests(repoId, opts)
      .pipe(finalize(() => this.isRunningTestsSubject.next(false)))
      .subscribe({
        next: (res) => {
          this.lastRunnerOutputSubject.next(res.output);
          if (res.topicMap) {
            this.topicMapSubject.next(res.topicMap);
          } else {
            this.refreshAll().subscribe();
          }
        },
        error: () => {
          this.refreshAll().subscribe();
        },
      });
  }

  registerRepo(dto: {
    localPath: string;
    name?: string;
    defaultTags?: string[];
  }): Observable<CodeRepoView> {
    return this.api.registerCodeRepo(dto).pipe(tap(() => this.refreshAll().subscribe()));
  }

  unregisterRepo(repoId: string): void {
    this.api.unregisterCodeRepo(repoId).subscribe({
      next: () => this.refreshAll().subscribe(),
    });
  }

  getTaskEvents(taskId: string): Observable<TaskEventRecord[]> {
    return this.api.getTaskEvents(taskId);
  }
}
