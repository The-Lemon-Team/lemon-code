import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CourseModuleView,
  CoursePlanFilter,
  CoursePlanStatus,
  CourseTopicView,
} from '../../core/models/cs-course.models';
import { CsCourseService } from '../../core/services/cs-course.service';
import { CsTopicWorkspaceComponent } from './cs-topic-workspace.component';

@Component({
  selector: 'app-cs-course',
  standalone: true,
  imports: [AsyncPipe, FormsModule, CsTopicWorkspaceComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-space-lg">
      <!-- Top Header -->
      @if (csCourse.course$ | async; as course) {
        <section
          class="bg-surface-container-lowest rounded-2xl p-space-md shadow-xs border border-outline-variant/25 flex flex-col lg:flex-row lg:items-center justify-between gap-space-md"
        >
          <div class="flex items-start sm:items-center gap-space-md">
            <div
              class="w-12 h-12 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center flex-shrink-0 shadow-xs"
            >
              <span class="material-symbols-rounded text-2xl" style="font-variation-settings: 'FILL' 1">
                auto_stories
              </span>
            </div>
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h1 class="font-headline-sm text-lg font-bold text-on-surface">
                  Курс: {{ course.book.title }}
                </h1>
                <span
                  class="inline-flex items-center gap-1 font-label-code-sm text-[11px] px-2.5 py-0.5 rounded-full font-semibold"
                  [class]="course.dbConnected ? 'bg-success-container text-on-success-container' : 'bg-warning-container text-on-warning-container'"
                  [title]="course.dbError || course.dbTarget"
                >
                  <span class="w-1.5 h-1.5 rounded-full" [class]="course.dbConnected ? 'bg-success' : 'bg-warning'"></span>
                  {{ course.dbConnected ? 'PostgreSQL: ' + course.dbTarget : 'Fallback: .lemon/progress.json' }}
                </span>
              </div>
              <p class="font-body-sm text-xs text-on-surface-variant mt-1">
                {{ course.book.author }} · {{ course.book.language }} · План изучения, теорминимум, проверяющие вопросы и практические задачи с автотестами.
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              [disabled]="(csCourse.isRunningTests$ | async) === true"
              (click)="csCourse.runTests()"
              class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-success-container text-on-success-container font-label-ui text-xs font-bold hover:opacity-90 transition-all shadow-xs disabled:opacity-50"
            >
              <span class="material-symbols-rounded text-base">
                {{ (csCourse.isRunningTests$ | async) ? 'progress_activity' : 'play_circle' }}
              </span>
              <span>{{ (csCourse.isRunningTests$ | async) ? 'Выполнение Jest...' : 'Запустить все тесты курса' }}</span>
            </button>
            <button
              type="button"
              (click)="csCourse.refresh().subscribe()"
              title="Обновить состояние курса"
              class="p-2 rounded-xl bg-surface-container-low hover:bg-surface-container-high text-on-surface-variant transition-colors"
            >
              <span class="material-symbols-rounded text-base">refresh</span>
            </button>
          </div>
        </section>
      }

      <!-- KPI Cards -->
      @if (csCourse.metrics$ | async; as m) {
        <section class="grid grid-cols-2 sm:grid-cols-6 gap-space-sm">
          <div class="bg-surface-container-lowest rounded-xl p-3 shadow-xs border border-outline-variant/20">
            <span class="font-label-ui text-[11px] uppercase tracking-wider text-on-surface-variant font-bold">Тем в курсе</span>
            <div class="mt-1 font-display-lg text-2xl font-bold text-on-surface">{{ m.topicsTotal }}</div>
          </div>
          <div class="bg-surface-container-lowest rounded-xl p-3 shadow-xs border border-outline-variant/20">
            <span class="font-label-ui text-[11px] uppercase tracking-wider text-tertiary font-bold">В плане</span>
            <div class="mt-1 font-display-lg text-2xl font-bold text-tertiary">{{ m.plannedCount }}</div>
          </div>
          <div class="bg-surface-container-lowest rounded-xl p-3 shadow-xs border border-outline-variant/20">
            <span class="font-label-ui text-[11px] uppercase tracking-wider text-primary font-bold">Теория</span>
            <div class="mt-1 font-display-lg text-2xl font-bold text-primary">{{ m.theoryDone }}/{{ m.topicsTotal }}</div>
          </div>
          <div class="bg-surface-container-lowest rounded-xl p-3 shadow-xs border border-outline-variant/20">
            <span class="font-label-ui text-[11px] uppercase tracking-wider text-secondary font-bold">Квизы</span>
            <div class="mt-1 font-display-lg text-2xl font-bold text-secondary">{{ m.quizDone }}/{{ m.topicsTotal }}</div>
          </div>
          <div class="bg-surface-container-lowest rounded-xl p-3 shadow-xs border border-outline-variant/20">
            <span class="font-label-ui text-[11px] uppercase tracking-wider text-success font-bold">Код (Jest)</span>
            <div class="mt-1 font-display-lg text-2xl font-bold text-success">{{ m.codeDone }}/{{ m.topicsTotal }}</div>
          </div>
          <div class="bg-surface-container-lowest rounded-xl p-3 shadow-xs border border-outline-variant/20">
            <span class="font-label-ui text-[11px] uppercase tracking-wider text-primary font-bold">Прогресс</span>
            <div class="mt-1 font-display-lg text-2xl font-bold text-primary">{{ m.completionPercent }}%</div>
          </div>
        </section>
      }

      <!-- Filter Bar: Modules, Plan Status & Search -->
      <section class="bg-surface-container-lowest rounded-2xl p-3.5 shadow-xs border border-outline-variant/20 flex flex-col gap-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-1.5">
            @for (pf of planFilters; track pf.id) {
              <button
                type="button"
                (click)="csCourse.setPlanFilter(pf.id)"
                class="px-2.5 py-1.5 rounded-lg font-label-ui text-xs font-bold transition-colors"
                [class]="(csCourse.planFilter$ | async) === pf.id ? 'bg-primary text-on-primary shadow-xs' : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'"
              >
                {{ pf.label }}
              </button>
            }
          </div>

          <div class="relative flex-1 max-w-sm">
            <span class="material-symbols-rounded text-base text-outline absolute left-3 top-1/2 -translate-y-1/2">search</span>
            <input
              type="text"
              [ngModel]="(csCourse.searchQuery$ | async) ?? ''"
              (ngModelChange)="csCourse.setSearchQuery($event)"
              placeholder="Поиск по темам, главам, концепциям..."
              class="w-full pl-9 pr-3 py-1.5 rounded-xl bg-surface-container-low border border-outline-variant/30 font-body-sm text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
          <span class="font-label-ui text-[11px] text-on-surface-variant font-bold uppercase tracking-wider flex-shrink-0 mr-1">
            Модули:
          </span>
          <button
            type="button"
            (click)="csCourse.selectModule(null)"
            class="px-2.5 py-1 rounded-lg font-label-ui text-xs font-semibold flex-shrink-0 transition-colors"
            [class]="(csCourse.selectedModuleId$ | async) === null ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'"
          >
            Все модули
          </button>
          @for (mod of (csCourse.modules$ | async) ?? []; track mod.id) {
            <button
              type="button"
              (click)="csCourse.selectModule(mod.id)"
              class="px-2.5 py-1 rounded-lg font-label-ui text-xs font-semibold flex-shrink-0 transition-colors inline-flex items-center gap-1.5"
              [class]="(csCourse.selectedModuleId$ | async) === mod.id ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'"
            >
              <span class="w-2 h-2 rounded-full" [style.background-color]="mod.color"></span>
              <span>{{ mod.order }}. {{ mod.title }}</span>
              <span class="opacity-75 font-label-code-sm text-[10px]">{{ mod.completionPercent }}%</span>
            </button>
          }
        </div>
      </section>

      <!-- Master-Detail Workspace -->
      <section class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <!-- Left Column: Modules & Topic Plan List -->
        <div class="lg:col-span-5 flex flex-col gap-4">
          @for (mod of visibleModules((csCourse.modules$ | async) ?? [], csCourse.selectedModuleId$ | async); track mod.id) {
            @let modTopics = getTopicsForModule(mod.id, (csCourse.filteredTopics$ | async) ?? []);
            <article class="bg-surface-container-lowest rounded-2xl border border-outline-variant/30 shadow-xs overflow-hidden">
              <div class="p-4 border-b border-outline-variant/20 flex items-start justify-between gap-3">
                <div class="flex items-start gap-3 min-w-0">
                  <div
                    class="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-white shadow-xs"
                    [style.background-color]="mod.color"
                  >
                    <span class="material-symbols-rounded text-xl">{{ mod.icon }}</span>
                  </div>
                  <div class="min-w-0">
                    <div class="font-label-code-sm text-[10px] font-bold text-primary uppercase">
                      Модуль {{ mod.order }} · {{ mod.bookChapter }}
                    </div>
                    <h2 class="font-headline-sm text-sm font-bold text-on-surface">
                      {{ mod.title }}
                    </h2>
                    <p class="font-body-sm text-xs text-on-surface-variant mt-0.5">
                      {{ mod.subtitle }}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  [disabled]="(csCourse.isRunningTests$ | async) === true"
                  (click)="csCourse.runTests({ moduleId: mod.id })"
                  title="Запустить тесты модуля"
                  class="px-2.5 py-1.5 rounded-lg bg-surface-container-high hover:bg-primary-container hover:text-on-primary-container text-on-surface font-label-ui text-[11px] font-bold flex-shrink-0 inline-flex items-center gap-1 disabled:opacity-50"
                >
                  <span class="material-symbols-rounded text-sm">play_arrow</span>
                  <span>Тесты</span>
                </button>
              </div>

              <div class="p-3 flex flex-col gap-2 bg-surface-container-low/40">
                @for (topic of modTopics; track topic.id) {
                  <div
                    (click)="csCourse.selectTopic(topic.id)"
                    class="p-3 rounded-xl border transition-all cursor-pointer flex flex-col gap-2"
                    [class]="getTopicItemClass(topic.id, (csCourse.selectedTopic$ | async)?.id ?? null)"
                  >
                    <div class="flex items-start justify-between gap-2">
                      <div class="min-w-0">
                        <div class="flex items-center gap-1.5 flex-wrap">
                          <span class="font-label-code-sm text-[10px] font-bold px-1.5 py-0.5 rounded bg-surface-container-high text-on-surface-variant">
                            {{ mod.order }}.{{ topic.order }}
                          </span>
                          <span
                            class="font-label-code-sm text-[10px] font-bold px-2 py-0.5 rounded-full"
                            [class]="getPlanBadgeClass(topic.progress.planStatus)"
                          >
                            {{ getPlanLabel(topic.progress.planStatus) }}
                          </span>
                        </div>
                        <h3 class="font-headline-sm text-sm font-bold text-on-surface mt-1.5">
                          {{ topic.title }}
                        </h3>
                        <p class="font-body-sm text-xs text-on-surface-variant mt-0.5 line-clamp-2">
                          {{ topic.summary }}
                        </p>
                      </div>

                      <button
                        type="button"
                        (click)="$event.stopPropagation(); quickCyclePlan(topic)"
                        title="Быстро переключить статус плана"
                        class="p-1.5 rounded-lg bg-surface-container-low hover:bg-primary-container text-on-surface-variant hover:text-on-primary-container transition-colors flex-shrink-0"
                      >
                        <span class="material-symbols-rounded text-base">
                          {{ topic.progress.planStatus === 'UNASSIGNED' ? 'bookmark_add' : 'bookmark_added' }}
                        </span>
                      </button>
                    </div>

                    <!-- 3-Stage Milestone Pills -->
                    <div class="flex flex-wrap items-center gap-2 pt-1 border-t border-outline-variant/15 font-label-code-sm text-[10px]">
                      <span [class]="topic.progress.theoryCompleted ? 'text-success font-bold' : 'text-on-surface-variant'">
                        {{ topic.progress.theoryCompleted ? '✓ Теория' : '○ Теория' }}
                      </span>
                      <span [class]="topic.progress.quizPassed ? 'text-success font-bold' : topic.progress.quizScore !== null ? 'text-warning font-bold' : 'text-on-surface-variant'">
                        {{
                          topic.progress.quizPassed
                            ? '✓ Квиз (' + topic.progress.quizScore + '/' + topic.progress.quizTotal + ')'
                            : topic.progress.quizScore !== null
                              ? '◐ Квиз (' + topic.progress.quizScore + '/' + topic.progress.quizTotal + ')'
                              : '○ Квиз (' + topic.quizQuestions.length + ')'
                        }}
                      </span>
                      <span [class]="topic.task.status === 'PASSED' ? 'text-success font-bold' : topic.task.status === 'FAILED' ? 'text-error font-bold' : 'text-on-surface-variant'">
                        {{
                          topic.task.status === 'PASSED'
                            ? '✓ Код (' + topic.task.testsPassed + '/' + topic.task.testsTotal + ')'
                            : topic.task.status === 'FAILED'
                              ? '✕ Код (' + topic.task.testsPassed + '/' + topic.task.testsTotal + ')'
                              : '○ Код (TS)'
                        }}
                      </span>
                    </div>
                  </div>
                } @empty {
                  <div class="p-4 text-center font-body-sm text-xs text-on-surface-variant">
                    Нет тем, подходящих под фильтр.
                  </div>
                }
              </div>
            </article>
          }
        </div>

        <!-- Right Column: Active Topic Workspace -->
        <div class="lg:col-span-7">
          <app-cs-topic-workspace
            [topic]="csCourse.selectedTopic$ | async"
            [isRunningTests]="(csCourse.isRunningTests$ | async) === true"
            [isSaving]="(csCourse.isSaving$ | async) === true"
            (planUpdated)="csCourse.updatePlan($event.topicId, { planStatus: $event.planStatus, assignedNote: $event.assignedNote, targetDate: $event.targetDate })"
            (theoryToggled)="csCourse.toggleTheoryCompleted($event.topicId, $event.completed)"
            (quizSubmitted)="onQuizSubmit($event)"
            (runTopicTests)="csCourse.runTests({ topicId: $event })"
          />
        </div>
      </section>
    </div>
  `,
})
export class CsCourseComponent {
  readonly csCourse = inject(CsCourseService);

  readonly planFilters: Array<{ id: CoursePlanFilter; label: string }> = [
    { id: 'ALL', label: 'Все темы' },
    { id: 'PLANNED', label: 'В плане' },
    { id: 'IN_PROGRESS', label: 'В работе' },
    { id: 'COMPLETED', label: 'Освоено' },
    { id: 'UNASSIGNED', label: 'Без плана' },
  ];

  visibleModules(modules: CourseModuleView[], selectedId: string | null): CourseModuleView[] {
    return selectedId ? modules.filter((m) => m.id === selectedId) : modules;
  }

  getTopicsForModule(moduleId: string, topics: CourseTopicView[]): CourseTopicView[] {
    return topics.filter((t) => t.moduleId === moduleId);
  }

  getTopicItemClass(topicId: string, selectedTopicId: string | null): string {
    return topicId === selectedTopicId
      ? 'bg-surface-container-lowest border-primary ring-2 ring-primary/20 shadow-sm'
      : 'bg-surface-container-lowest border-outline-variant/25 hover:border-primary/50';
  }

  getPlanLabel(status: CoursePlanStatus): string {
    if (status === 'PLANNED') return 'В ПЛАНЕ';
    if (status === 'IN_PROGRESS') return 'В РАБОТЕ';
    if (status === 'COMPLETED') return 'ОСВОЕНО';
    return 'НЕ НАЗНАЧЕНО';
  }

  getPlanBadgeClass(status: CoursePlanStatus): string {
    if (status === 'PLANNED') return 'bg-tertiary-container text-on-tertiary-container';
    if (status === 'IN_PROGRESS') return 'bg-primary text-on-primary';
    if (status === 'COMPLETED') return 'bg-success-container text-on-success-container';
    return 'bg-surface-container-high text-on-surface-variant';
  }

  quickCyclePlan(topic: CourseTopicView): void {
    const order: CoursePlanStatus[] = ['UNASSIGNED', 'PLANNED', 'IN_PROGRESS', 'COMPLETED'];
    const idx = order.indexOf(topic.progress.planStatus);
    const next = order[(idx + 1) % order.length];
    this.csCourse.updatePlan(topic.id, { planStatus: next });
  }

  onQuizSubmit(event: { topicId: string; answers: Record<string, number> }): void {
    this.csCourse.submitQuiz(event.topicId, event.answers).subscribe();
  }
}
