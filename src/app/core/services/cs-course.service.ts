import { HttpClient } from '@angular/common/http';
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
import { environment } from '../../../environments/environment';
import {
  CourseModuleView,
  CoursePlanFilter,
  CoursePlanStatus,
  CourseQuizQuestionFeedback,
  CourseTopicView,
  CsCourseMetrics,
  CsCoursePayload,
} from '../models/cs-course.models';

const EMPTY_COURSE: CsCoursePayload = {
  dbConnected: false,
  dbError: null,
  dbTarget: 'postgres',
  courseRoot: '',
  book: {
    title: 'Теоретический минимум по Computer Science',
    author: 'Владстон Феррейра Фило',
    language: 'TypeScript + Jest',
  },
  modules: [],
  topics: [],
  lastRunTimestamp: null,
};

@Injectable({ providedIn: 'root' })
export class CsCourseService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/cs-course`;

  private readonly courseSubject = new BehaviorSubject<CsCoursePayload>(EMPTY_COURSE);
  private readonly selectedModuleIdSubject = new BehaviorSubject<string | null>(null);
  private readonly selectedTopicIdSubject = new BehaviorSubject<string | null>(null);
  private readonly planFilterSubject = new BehaviorSubject<CoursePlanFilter>('ALL');
  private readonly searchQuerySubject = new BehaviorSubject<string>('');
  private readonly isRunningTestsSubject = new BehaviorSubject<boolean>(false);
  private readonly isSavingSubject = new BehaviorSubject<boolean>(false);
  private readonly lastRunOutputSubject = new BehaviorSubject<string | null>(null);

  readonly course$: Observable<CsCoursePayload> = this.courseSubject.asObservable();
  readonly selectedModuleId$ = this.selectedModuleIdSubject.asObservable();
  readonly selectedTopicId$ = this.selectedTopicIdSubject.asObservable();
  readonly planFilter$ = this.planFilterSubject.asObservable();
  readonly searchQuery$ = this.searchQuerySubject.asObservable();
  readonly isRunningTests$ = this.isRunningTestsSubject.asObservable();
  readonly isSaving$ = this.isSavingSubject.asObservable();
  readonly lastRunOutput$ = this.lastRunOutputSubject.asObservable();

  readonly modules$: Observable<CourseModuleView[]> = this.course$.pipe(
    map((c) => c.modules),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly topics$: Observable<CourseTopicView[]> = this.course$.pipe(
    map((c) => c.topics),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly filteredTopics$: Observable<CourseTopicView[]> = combineLatest([
    this.topics$,
    this.selectedModuleId$,
    this.planFilter$,
    this.searchQuery$,
  ]).pipe(
    map(([topics, moduleId, planFilter, query]) => {
      const q = query.trim().toLowerCase();
      return topics.filter((t) => {
        if (moduleId && t.moduleId !== moduleId) return false;
        if (planFilter !== 'ALL' && t.progress.planStatus !== planFilter) return false;
        if (q) {
          const hay = `${t.title} ${t.summary} ${t.bookRef} ${t.keyConcepts.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly selectedTopic$: Observable<CourseTopicView | null> = combineLatest([
    this.topics$,
    this.selectedTopicId$,
  ]).pipe(
    map(([topics, id]) => topics.find((t) => t.id === id) ?? topics[0] ?? null),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly metrics$: Observable<CsCourseMetrics> = this.topics$.pipe(
    map((topics) => {
      const topicsTotal = topics.length;
      const plannedCount = topics.filter((t) => t.progress.planStatus !== 'UNASSIGNED').length;
      const theoryDone = topics.filter((t) => t.progress.theoryCompleted).length;
      const quizDone = topics.filter((t) => t.progress.quizPassed).length;
      const codeDone = topics.filter((t) => t.task.status === 'PASSED').length;
      const totalMilestones = topicsTotal * 3;
      const achieved = theoryDone + quizDone + codeDone;
      const completionPercent = totalMilestones > 0 ? Math.round((achieved / totalMilestones) * 100) : 0;
      return { topicsTotal, plannedCount, theoryDone, quizDone, codeDone, completionPercent };
    }),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  constructor() {
    this.refresh().subscribe();
  }

  refresh(): Observable<CsCoursePayload> {
    return this.http.get<CsCoursePayload>(this.base).pipe(
      catchError(() => of(EMPTY_COURSE)),
      tap((payload) => {
        this.courseSubject.next(payload);
        if (!this.selectedTopicIdSubject.value && payload.topics.length > 0) {
          this.selectedTopicIdSubject.next(payload.topics[0].id);
        }
      }),
    );
  }

  selectModule(moduleId: string | null): void {
    const next = this.selectedModuleIdSubject.value === moduleId ? null : moduleId;
    this.selectedModuleIdSubject.next(next);
  }

  selectTopic(topicId: string): void {
    this.selectedTopicIdSubject.next(topicId);
  }

  setPlanFilter(filter: CoursePlanFilter): void {
    this.planFilterSubject.next(filter);
  }

  setSearchQuery(query: string): void {
    this.searchQuerySubject.next(query);
  }

  updatePlan(
    topicId: string,
    dto: { planStatus: CoursePlanStatus; assignedNote?: string; targetDate?: string | null },
  ): void {
    this.isSavingSubject.next(true);
    this.http
      .patch<CsCoursePayload>(`${this.base}/topics/${topicId}/plan`, dto)
      .pipe(finalize(() => this.isSavingSubject.next(false)))
      .subscribe({
        next: (payload) => this.courseSubject.next(payload),
      });
  }

  toggleTheoryCompleted(topicId: string, completed: boolean): void {
    this.isSavingSubject.next(true);
    this.http
      .post<CsCoursePayload>(`${this.base}/topics/${topicId}/theory-complete`, { completed })
      .pipe(finalize(() => this.isSavingSubject.next(false)))
      .subscribe({
        next: (payload) => this.courseSubject.next(payload),
      });
  }

  submitQuiz(
    topicId: string,
    answers: Record<string, number>,
  ): Observable<{
    score: number;
    total: number;
    passed: boolean;
    feedback: CourseQuizQuestionFeedback[];
    course: CsCoursePayload;
  }> {
    this.isSavingSubject.next(true);
    return this.http
      .post<{
        score: number;
        total: number;
        passed: boolean;
        feedback: CourseQuizQuestionFeedback[];
        course: CsCoursePayload;
      }>(`${this.base}/topics/${topicId}/quiz-submit`, { answers })
      .pipe(
        tap((res) => {
          if (res.course) this.courseSubject.next(res.course);
        }),
        finalize(() => this.isSavingSubject.next(false)),
      );
  }

  runTests(opts?: { moduleId?: string; topicId?: string }): void {
    if (this.isRunningTestsSubject.value) return;
    this.isRunningTestsSubject.next(true);
    this.http
      .post<{ ok: boolean; exitCode: number; output: string; course: CsCoursePayload }>(
        `${this.base}/run`,
        opts ?? {},
      )
      .pipe(finalize(() => this.isRunningTestsSubject.next(false)))
      .subscribe({
        next: (res) => {
          this.lastRunOutputSubject.next(res.output);
          if (res.course) {
            this.courseSubject.next(res.course);
          } else {
            this.refresh().subscribe();
          }
        },
        error: () => {
          this.refresh().subscribe();
        },
      });
  }
}
