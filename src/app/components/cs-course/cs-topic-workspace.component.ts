import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CoursePlanStatus,
  CourseQuizQuestionFeedback,
  CourseTopicView,
  TopicWorkspaceTab,
} from '../../core/models/cs-course.models';
import { TheoryMarkdownComponent } from './theory-markdown.component';

@Component({
  selector: 'app-cs-topic-workspace',
  standalone: true,
  imports: [FormsModule, TheoryMarkdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (topic; as t) {
      <div class="bg-surface-container-lowest rounded-2xl border border-outline-variant/30 shadow-xs overflow-hidden flex flex-col">
        <!-- Topic Header -->
        <div class="p-4 sm:p-5 border-b border-outline-variant/20 bg-surface-container-low/40 flex flex-col gap-3">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-label-code-sm text-[11px] font-bold px-2 py-0.5 rounded bg-primary-container text-on-primary-container">
                  {{ t.bookRef }}
                </span>
                <span
                  class="font-label-code-sm text-[10px] font-bold px-2 py-0.5 rounded uppercase"
                  [class]="getDifficultyClass(t.difficulty)"
                >
                  {{ t.difficulty }}
                </span>
                <span class="font-label-code-sm text-[11px] text-on-surface-variant">
                  ~{{ t.estimatedMinutes }} мин
                </span>
              </div>
              <h2 class="font-headline-sm text-lg sm:text-xl font-bold text-on-surface mt-2">
                {{ t.title }}
              </h2>
              <p class="font-body-sm text-xs text-on-surface-variant mt-1 leading-relaxed">
                {{ t.description }}
              </p>
            </div>
          </div>

          @if (t.keyConcepts.length > 0) {
            <div class="flex flex-wrap gap-1.5">
              @for (concept of t.keyConcepts; track concept) {
                <span class="font-label-code-sm text-[11px] px-2 py-0.5 rounded-md bg-surface-container-lowest border border-outline-variant/30 text-on-surface-variant">
                  {{ concept }}
                </span>
              }
            </div>
          }

          <!-- Study Plan Assignment Bar -->
          <div class="p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/25 flex flex-col gap-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="font-label-ui text-xs font-bold text-on-surface inline-flex items-center gap-1.5">
                <span class="material-symbols-rounded text-base text-primary">event_note</span>
                <span>План и назначение задачи по теме</span>
              </span>
              <div class="flex flex-wrap items-center gap-1">
                @for (opt of planStatuses; track opt.id) {
                  <button
                    type="button"
                    (click)="draftPlanStatus.set(opt.id)"
                    class="px-2.5 py-1 rounded-lg font-label-ui text-[11px] font-bold transition-colors"
                    [class]="draftPlanStatus() === opt.id ? opt.activeClass : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'"
                  >
                    {{ opt.label }}
                  </button>
                }
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <input
                type="text"
                [ngModel]="draftNote()"
                (ngModelChange)="draftNote.set($event)"
                placeholder="Заметка к плану (например: разобрать формулы и решить 2 задачи до пятницы)"
                class="sm:col-span-7 px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/30 font-body-sm text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <input
                type="date"
                [ngModel]="draftDate() ?? ''"
                (ngModelChange)="draftDate.set($event || null)"
                class="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/30 font-label-code-sm text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                type="button"
                [disabled]="isSaving"
                (click)="emitSavePlan(t.id)"
                class="sm:col-span-2 px-3 py-1.5 rounded-lg bg-primary text-on-primary font-label-ui text-xs font-bold hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                Сохранить
              </button>
            </div>
          </div>
        </div>

        <!-- 3-Stage Tabs: Theory / Quiz / Code -->
        <div class="px-4 sm:px-5 pt-3 border-b border-outline-variant/20 flex flex-wrap items-center gap-2 bg-surface-container-lowest">
          <button
            type="button"
            (click)="activeTab.set('theory')"
            class="px-3.5 py-2 rounded-t-xl font-label-ui text-xs font-bold border-b-2 transition-colors inline-flex items-center gap-1.5"
            [class]="activeTab() === 'theory' ? 'border-primary text-primary bg-primary-container/20' : 'border-transparent text-on-surface-variant hover:text-on-surface'"
          >
            <span class="material-symbols-rounded text-base">menu_book</span>
            <span>1. Теорминимум</span>
            @if (t.progress.theoryCompleted) {
              <span class="material-symbols-rounded text-sm text-success">check_circle</span>
            }
          </button>

          <button
            type="button"
            (click)="activeTab.set('quiz')"
            class="px-3.5 py-2 rounded-t-xl font-label-ui text-xs font-bold border-b-2 transition-colors inline-flex items-center gap-1.5"
            [class]="activeTab() === 'quiz' ? 'border-primary text-primary bg-primary-container/20' : 'border-transparent text-on-surface-variant hover:text-on-surface'"
          >
            <span class="material-symbols-rounded text-base">quiz</span>
            <span>2. Вопросы ({{ t.quizQuestions.length }})</span>
            @if (t.progress.quizPassed) {
              <span class="material-symbols-rounded text-sm text-success">check_circle</span>
            } @else if (t.progress.quizScore !== null) {
              <span class="font-label-code-sm text-[10px] px-1.5 py-0.5 rounded bg-warning-container text-on-warning-container">
                {{ t.progress.quizScore }}/{{ t.progress.quizTotal }}
              </span>
            }
          </button>

          <button
            type="button"
            (click)="activeTab.set('code')"
            class="px-3.5 py-2 rounded-t-xl font-label-ui text-xs font-bold border-b-2 transition-colors inline-flex items-center gap-1.5"
            [class]="activeTab() === 'code' ? 'border-primary text-primary bg-primary-container/20' : 'border-transparent text-on-surface-variant hover:text-on-surface'"
          >
            <span class="material-symbols-rounded text-base">code</span>
            <span>3. Код и Jest-тесты</span>
            @if (t.task.status === 'PASSED') {
              <span class="material-symbols-rounded text-sm text-success">check_circle</span>
            } @else if (t.task.status === 'FAILED') {
              <span class="font-label-code-sm text-[10px] px-1.5 py-0.5 rounded bg-error-container text-on-error-container">
                {{ t.task.testsPassed }}/{{ t.task.testsTotal }}
              </span>
            }
          </button>
        </div>

        <!-- Tab Body -->
        <div class="p-4 sm:p-5">
          @switch (activeTab()) {
            @case ('theory') {
              <div class="flex flex-col gap-4">
                <app-theory-markdown [markdown]="t.theoryMarkdown" />

                <div class="pt-4 border-t border-outline-variant/20 flex flex-wrap items-center justify-between gap-3">
                  <span class="font-body-sm text-xs text-on-surface-variant">
                    Изучив материал, отметьте теорию выполненной и переходите к проверочным вопросам.
                  </span>
                  <div class="flex items-center gap-2">
                    <button
                      type="button"
                      [disabled]="isSaving"
                      (click)="theoryToggled.emit({ topicId: t.id, completed: !t.progress.theoryCompleted })"
                      class="px-3.5 py-2 rounded-xl font-label-ui text-xs font-bold transition-colors inline-flex items-center gap-1.5"
                      [class]="t.progress.theoryCompleted ? 'bg-success-container text-on-success-container' : 'bg-primary text-on-primary'"
                    >
                      <span class="material-symbols-rounded text-base">
                        {{ t.progress.theoryCompleted ? 'task_alt' : 'check' }}
                      </span>
                      <span>{{ t.progress.theoryCompleted ? 'Теория изучена (снять отметку)' : 'Отметить теорию изученной' }}</span>
                    </button>
                    <button
                      type="button"
                      (click)="activeTab.set('quiz')"
                      class="px-3.5 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-ui text-xs font-bold inline-flex items-center gap-1"
                    >
                      <span>К вопросам</span>
                      <span class="material-symbols-rounded text-base">arrow_forward</span>
                    </button>
                  </div>
                </div>
              </div>
            }

            @case ('quiz') {
              <div class="flex flex-col gap-4">
                @if (t.progress.quizScore !== null) {
                  <div
                    class="p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2"
                    [class]="t.progress.quizPassed ? 'bg-success-container/50 border-success/40 text-on-success-container' : 'bg-warning-container/60 border-warning/40 text-on-warning-container'"
                  >
                    <div class="font-label-ui text-xs font-bold">
                      Результат проверки: {{ t.progress.quizScore }} из {{ t.progress.quizTotal }}
                      {{ t.progress.quizPassed ? '— Тест сдан полностью!' : '— Есть ошибки, изучите пояснения ниже и попробуйте снова.' }}
                    </div>
                  </div>
                }

                @for (q of t.quizQuestions; track q.id; let qi = $index) {
                  @let fb = getFeedbackForQuestion(q.id, t.progress.quizFeedback);
                  <div class="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/25 flex flex-col gap-2.5">
                    <div class="font-headline-sm text-sm font-bold text-on-surface">
                      {{ qi + 1 }}. {{ q.prompt }}
                    </div>

                    @if (q.codeSnippet) {
                      <pre class="rounded-lg bg-surface-container-lowest border border-outline-variant/25 p-2.5 font-label-code-sm text-xs overflow-x-auto">{{ q.codeSnippet }}</pre>
                    }

                    <div class="flex flex-col gap-1.5">
                      @for (opt of q.options; track $index; let oi = $index) {
                        <label
                          class="flex items-center gap-2.5 px-3 py-2 rounded-lg border cursor-pointer transition-colors text-xs font-body-sm"
                          [class]="getQuizOptionClass(q.id, oi, fb)"
                        >
                          <input
                            type="radio"
                            [name]="'quiz-' + t.id + '-' + q.id"
                            [checked]="getSelectedOption(q.id) === oi"
                            (change)="selectQuizOption(q.id, oi)"
                            class="accent-primary"
                          />
                          <span class="flex-1 text-on-surface">{{ opt }}</span>
                        </label>
                      }
                    </div>

                    @if (fb) {
                      <div
                        class="p-2.5 rounded-lg text-xs font-body-sm"
                        [class]="fb.isCorrect ? 'bg-success-container/60 text-on-success-container' : 'bg-error-container/60 text-on-error-container'"
                      >
                        <strong>{{ fb.isCorrect ? 'Верно:' : 'Пояснение:' }}</strong> {{ fb.explanation }}
                      </div>
                    }
                  </div>
                }

                <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    [disabled]="isSaving || !hasAllQuizAnswers(t)"
                    (click)="emitSubmitQuiz(t.id)"
                    class="px-4 py-2 rounded-xl bg-primary text-on-primary font-label-ui text-xs font-bold hover:opacity-90 disabled:opacity-50 inline-flex items-center gap-1.5"
                  >
                    <span class="material-symbols-rounded text-base">fact_check</span>
                    <span>Проверить ответы</span>
                  </button>
                  <button
                    type="button"
                    (click)="activeTab.set('code')"
                    class="px-3.5 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-ui text-xs font-bold inline-flex items-center gap-1"
                  >
                    <span>К задаче в коде</span>
                    <span class="material-symbols-rounded text-base">arrow_forward</span>
                  </button>
                </div>
              </div>
            }

            @case ('code') {
              <div class="flex flex-col gap-4">
                <div class="p-4 rounded-xl bg-surface-container-low/70 border border-outline-variant/25 flex flex-col gap-3">
                  <div class="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 class="font-headline-sm text-base font-bold text-on-surface">{{ t.task.title }}</h3>
                      <p class="font-body-sm text-xs text-on-surface-variant mt-1">{{ t.task.description }}</p>
                    </div>
                    <span
                      class="font-label-code-sm text-[11px] font-bold px-2.5 py-1 rounded-full"
                      [class]="getTaskStatusBadge(t.task.status)"
                    >
                      {{ t.task.status }}
                    </span>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 font-label-code-sm text-xs">
                    <div class="p-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/25">
                      <div class="text-[10px] uppercase text-on-surface-variant font-bold mb-0.5">Файл для решения</div>
                      <code class="text-primary break-all">cs-course/{{ t.task.entryFile }}</code>
                    </div>
                    <div class="p-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/25">
                      <div class="text-[10px] uppercase text-on-surface-variant font-bold mb-0.5">Jest-тесты</div>
                      <code class="text-on-surface break-all">cs-course/{{ t.task.testSuite }}</code>
                    </div>
                  </div>

                  <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div class="font-label-code-sm text-xs text-on-surface-variant">
                      @if (t.task.testsTotal > 0) {
                        <span>Тесты: <strong class="text-on-surface">{{ t.task.testsPassed }}/{{ t.task.testsTotal }}</strong> пройдено</span>
                        @if (t.task.durationMs !== null) {
                          <span class="ml-2">({{ t.task.durationMs }} мс)</span>
                        }
                      } @else {
                        <span>Тесты ещё не запускались (или ожидают решения заглушки TODO).</span>
                      }
                    </div>

                    <button
                      type="button"
                      [disabled]="isRunningTests"
                      (click)="runTopicTests.emit(t.id)"
                      class="px-4 py-2 rounded-xl bg-success-container text-on-success-container font-label-ui text-xs font-bold hover:opacity-90 disabled:opacity-50 inline-flex items-center gap-1.5"
                    >
                      <span class="material-symbols-rounded text-base">
                        {{ isRunningTests ? 'progress_activity' : 'play_arrow' }}
                      </span>
                      <span>{{ isRunningTests ? 'Запуск Jest...' : 'Запустить тесты темы' }}</span>
                    </button>
                  </div>
                </div>

                @if (t.task.lastLogs.length > 0) {
                  <div class="flex flex-col gap-2">
                    <div class="font-label-ui text-xs font-bold text-error uppercase tracking-wider">
                      Логи неудачных тестов
                    </div>
                    @for (log of t.task.lastLogs; track $index) {
                      <div class="p-3 rounded-xl bg-error-container/40 border border-error/30 font-label-code-sm text-xs">
                        <div class="font-bold text-on-error-container">{{ log.test }}</div>
                        @if (log.error) {
                          <pre class="mt-1 text-[11px] text-on-surface whitespace-pre-wrap break-words">{{ log.error }}</pre>
                        }
                      </div>
                    }
                  </div>
                }
              </div>
            }
          }
        </div>
      </div>
    } @else {
      <div class="p-12 text-center bg-surface-container-lowest rounded-2xl border border-dashed border-outline-variant">
        <span class="material-symbols-rounded text-4xl text-outline mb-2">menu_book</span>
        <p class="font-body-sm text-sm text-on-surface-variant">Выберите тему курса слева, чтобы открыть теорию, вопросы и практику.</p>
      </div>
    }
  `,
})
export class CsTopicWorkspaceComponent implements OnChanges {
  @Input() topic: CourseTopicView | null = null;
  @Input() isRunningTests = false;
  @Input() isSaving = false;

  @Output() readonly planUpdated = new EventEmitter<{
    topicId: string;
    planStatus: CoursePlanStatus;
    assignedNote: string;
    targetDate: string | null;
  }>();
  @Output() readonly theoryToggled = new EventEmitter<{ topicId: string; completed: boolean }>();
  @Output() readonly quizSubmitted = new EventEmitter<{ topicId: string; answers: Record<string, number> }>();
  @Output() readonly runTopicTests = new EventEmitter<string>();

  readonly activeTab = signal<TopicWorkspaceTab>('theory');
  readonly draftPlanStatus = signal<CoursePlanStatus>('UNASSIGNED');
  readonly draftNote = signal<string>('');
  readonly draftDate = signal<string | null>(null);
  readonly draftQuizAnswers = signal<Record<string, number>>({});

  readonly planStatuses: Array<{ id: CoursePlanStatus; label: string; activeClass: string }> = [
    { id: 'UNASSIGNED', label: 'Не в плане', activeClass: 'bg-surface-container-high text-on-surface' },
    { id: 'PLANNED', label: 'Запланировано', activeClass: 'bg-tertiary-container text-on-tertiary-container' },
    { id: 'IN_PROGRESS', label: 'В работе', activeClass: 'bg-primary text-on-primary' },
    { id: 'COMPLETED', label: 'Освоено', activeClass: 'bg-success-container text-on-success-container' },
  ];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['topic'] && this.topic) {
      this.draftPlanStatus.set(this.topic.progress.planStatus);
      this.draftNote.set(this.topic.progress.assignedNote || '');
      this.draftDate.set(this.topic.progress.targetDate || null);
      this.draftQuizAnswers.set({ ...(this.topic.progress.quizAnswers || {}) });
    }
  }

  emitSavePlan(topicId: string): void {
    this.planUpdated.emit({
      topicId,
      planStatus: this.draftPlanStatus(),
      assignedNote: this.draftNote(),
      targetDate: this.draftDate(),
    });
  }

  selectQuizOption(questionId: string, optionIdx: number): void {
    this.draftQuizAnswers.update((curr) => ({ ...curr, [questionId]: optionIdx }));
  }

  getSelectedOption(questionId: string): number | null {
    const val = this.draftQuizAnswers()[questionId];
    return val === undefined ? null : val;
  }

  hasAllQuizAnswers(t: CourseTopicView): boolean {
    const answers = this.draftQuizAnswers();
    return t.quizQuestions.length > 0 && t.quizQuestions.every((q) => answers[q.id] !== undefined);
  }

  emitSubmitQuiz(topicId: string): void {
    this.quizSubmitted.emit({
      topicId,
      answers: { ...this.draftQuizAnswers() },
    });
  }

  getFeedbackForQuestion(
    questionId: string,
    feedbackList: CourseQuizQuestionFeedback[],
  ): CourseQuizQuestionFeedback | null {
    return feedbackList.find((f) => f.questionId === questionId) ?? null;
  }

  getQuizOptionClass(
    questionId: string,
    optionIdx: number,
    fb: CourseQuizQuestionFeedback | null,
  ): string {
    const isSelected = this.getSelectedOption(questionId) === optionIdx;
    if (fb) {
      if (optionIdx === fb.correctIndex) {
        return 'bg-success-container/50 border-success/60 font-semibold';
      }
      if (isSelected && !fb.isCorrect) {
        return 'bg-error-container/50 border-error/60';
      }
    }
    return isSelected
      ? 'bg-primary-container/30 border-primary/60'
      : 'bg-surface-container-lowest border-outline-variant/30 hover:border-primary/40';
  }

  getDifficultyClass(diff: string): string {
    if (diff === 'easy') return 'bg-success-container text-on-success-container';
    if (diff === 'hard') return 'bg-error-container text-on-error-container';
    return 'bg-primary-container text-on-primary-container';
  }

  getTaskStatusBadge(status: string): string {
    if (status === 'PASSED') return 'bg-success-container text-on-success-container';
    if (status === 'FAILED') return 'bg-error-container text-on-error-container';
    return 'bg-surface-container-high text-on-surface-variant';
  }
}
