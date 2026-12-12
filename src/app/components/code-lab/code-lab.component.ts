import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CodeTaskRecord,
  TaskEventRecord,
  TaskStatusFilter,
  TopicMapViewMode,
  TopicNodeView,
} from '../../core/models/code-lab.models';
import { CodeLabService } from '../../core/services/code-lab.service';
import { CodeLabModalsComponent } from './code-lab-modals.component';
import { CodeTaskCardComponent } from './code-task-card.component';
import { TopicGraphComponent } from './topic-graph.component';
import { TopicRoadmapComponent } from './topic-roadmap.component';

@Component({
  selector: 'app-code-lab',
  standalone: true,
  imports: [
    AsyncPipe,
    FormsModule,
    CodeLabModalsComponent,
    CodeTaskCardComponent,
    TopicRoadmapComponent,
    TopicGraphComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-space-lg">
      <!-- Top Header & Actions -->
      <section
        class="bg-surface-container-lowest rounded-2xl p-space-md shadow-xs border border-outline-variant/25 flex flex-col lg:flex-row lg:items-center justify-between gap-space-md"
      >
        <div class="flex items-start sm:items-center gap-space-md">
          <div
            class="w-12 h-12 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center flex-shrink-0 shadow-xs"
          >
            <span class="material-symbols-rounded text-2xl" style="font-variation-settings: 'FILL' 1">terminal</span>
          </div>
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h1 class="font-headline-sm text-lg font-bold text-on-surface">
                Lemon Code Lab · Карта тем JavaScript
              </h1>
              @if (codeLab.dbStatus$ | async; as db) {
                <span
                  class="inline-flex items-center gap-1 font-label-code-sm text-[11px] px-2.5 py-0.5 rounded-full font-semibold"
                  [class]="db.connected ? 'bg-success-container text-on-success-container' : 'bg-warning-container text-on-warning-container'"
                  [title]="db.error || 'PostgreSQL lemon_code_db'"
                >
                  <span class="w-1.5 h-1.5 rounded-full" [class]="db.connected ? 'bg-success' : 'bg-warning'"></span>
                  {{ db.connected ? 'PostgreSQL: lemon_code_db' : 'Fallback: .lemon/*.json' }}
                </span>
              }
            </div>
            <p class="font-body-sm text-xs text-on-surface-variant mt-1">
              Интерактивная карта знаний по JavaScript, TypeScript и алгоритмам на основе иерархии папок
              <code class="font-label-code-sm">practice/clusters/</code> и отчётов <code class="font-label-code-sm">.lemon/results.json</code>.
            </p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            [disabled]="(codeLab.isRunningTests$ | async) === true"
            (click)="codeLab.runTests()"
            class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-success-container text-on-success-container font-label-ui text-xs font-bold hover:opacity-90 transition-all shadow-xs disabled:opacity-50"
          >
            <span class="material-symbols-rounded text-base">
              {{ (codeLab.isRunningTests$ | async) ? 'progress_activity' : 'play_circle' }}
            </span>
            <span>{{ (codeLab.isRunningTests$ | async) ? 'Выполнение тестов...' : 'Запустить все тесты' }}</span>
          </button>
          <button
            type="button"
            (click)="showAddRepoModal.set(true)"
            class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-on-primary font-label-ui text-xs font-bold hover:opacity-95 transition-all shadow-xs"
          >
            <span class="material-symbols-rounded text-base">create_new_folder</span>
            <span>+ Подключить папку</span>
          </button>
        </div>
      </section>

      <!-- KPI Summary Cards -->
      @if (codeLab.metrics$ | async; as m) {
        <section class="grid grid-cols-2 sm:grid-cols-6 gap-space-sm">
          <div class="bg-surface-container-lowest rounded-xl p-3 shadow-xs border border-outline-variant/20">
            <span class="font-label-ui text-[11px] uppercase tracking-wider text-on-surface-variant font-bold">Тем / задач</span>
            <div class="mt-1 font-display-lg text-2xl font-bold text-on-surface">{{ m.total }}</div>
          </div>
          <div class="bg-surface-container-lowest rounded-xl p-3 shadow-xs border border-outline-variant/20">
            <span class="font-label-ui text-[11px] uppercase tracking-wider text-success font-bold">Освоено</span>
            <div class="mt-1 font-display-lg text-2xl font-bold text-success">{{ m.passed }}</div>
          </div>
          <div class="bg-surface-container-lowest rounded-xl p-3 shadow-xs border border-outline-variant/20">
            <span class="font-label-ui text-[11px] uppercase tracking-wider text-error font-bold">Ждут решения</span>
            <div class="mt-1 font-display-lg text-2xl font-bold text-error">{{ m.failed }}</div>
          </div>
          <div class="bg-surface-container-lowest rounded-xl p-3 shadow-xs border border-outline-variant/20">
            <span class="font-label-ui text-[11px] uppercase tracking-wider text-primary font-bold">В фокусе</span>
            <div class="mt-1 font-display-lg text-2xl font-bold text-primary">{{ m.active }}</div>
          </div>
          <div class="bg-surface-container-lowest rounded-xl p-3 shadow-xs border border-outline-variant/20">
            <span class="font-label-ui text-[11px] uppercase tracking-wider text-on-surface-variant font-bold">Тесты</span>
            <div class="mt-1 font-display-lg text-2xl font-bold text-on-surface">{{ m.testsPassed }}/{{ m.testsTotal }}</div>
          </div>
          <div class="bg-surface-container-lowest rounded-xl p-3 shadow-xs border border-outline-variant/20">
            <span class="font-label-ui text-[11px] uppercase tracking-wider text-primary font-bold">Прогресс</span>
            <div class="mt-1 font-display-lg text-2xl font-bold text-primary">{{ m.completionPercent }}%</div>
          </div>
        </section>
      }

      <!-- Spotlight: Active Task in Focus -->
      @if (codeLab.activeTask$ | async; as activeTask) {
        <section class="bg-surface-container-lowest rounded-2xl p-5 border-2 border-primary-container shadow-md relative overflow-hidden">
          <div class="absolute top-0 right-0 px-3 py-1 bg-primary-container text-on-primary-container font-label-code-sm text-[11px] font-bold rounded-bl-xl flex items-center gap-1.5">
            <span class="w-2 h-2 rounded-full bg-primary animate-ping"></span>
            <span>ТЕМА В ФОКУСЕ</span>
          </div>

          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span class="px-2 py-0.5 rounded font-label-code-sm text-[10px] font-bold bg-primary text-on-primary uppercase">
                  {{ activeTask.difficulty }}
                </span>
                <span class="font-label-code-sm text-xs text-on-surface-variant">
                  {{ activeTask.topicPath }}
                </span>
              </div>
              <h2 class="font-headline-sm text-xl font-bold text-on-surface mt-1">
                {{ activeTask.title }}
              </h2>
              <p class="font-body-sm text-sm text-on-surface-variant mt-1 max-w-3xl">
                {{ activeTask.description }}
              </p>
            </div>

            <div class="flex flex-row md:flex-col items-end gap-2 flex-shrink-0">
              <button
                type="button"
                (click)="codeLab.pauseTask(activeTask.id)"
                class="px-4 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-ui text-xs font-bold transition-all inline-flex items-center gap-1.5"
              >
                <span class="material-symbols-rounded text-base">pause</span>
                <span>Пауза</span>
              </button>
              <button
                type="button"
                (click)="openLogsModal(activeTask)"
                class="px-4 py-2 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface-variant font-label-ui text-xs font-semibold transition-all inline-flex items-center gap-1.5"
              >
                <span class="material-symbols-rounded text-base">terminal</span>
                <span>Логи тестов</span>
              </button>
            </div>
          </div>
        </section>
      }

      <!-- View Switcher, Cluster Filter & Search -->
      <section class="bg-surface-container-lowest rounded-2xl p-3.5 shadow-xs border border-outline-variant/20 flex flex-col gap-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <!-- View Mode Tabs -->
          <div class="inline-flex items-center p-1 rounded-xl bg-surface-container-low border border-outline-variant/25 gap-1">
            @for (mode of viewModes; track mode.id) {
              <button
                type="button"
                (click)="codeLab.setViewMode(mode.id)"
                class="px-3 py-1.5 rounded-lg font-label-ui text-xs font-bold transition-all inline-flex items-center gap-1.5"
                [class]="(codeLab.viewMode$ | async) === mode.id ? 'bg-primary text-on-primary shadow-xs' : 'text-on-surface-variant hover:text-on-surface'"
              >
                <span class="material-symbols-rounded text-base">{{ mode.icon }}</span>
                <span>{{ mode.label }}</span>
              </button>
            }
          </div>

          <!-- Search + Refresh -->
          <div class="flex items-center gap-2 flex-1 max-w-md justify-end">
            <div class="relative flex-1">
              <span class="material-symbols-rounded text-base text-outline absolute left-3 top-1/2 -translate-y-1/2">search</span>
              <input
                type="text"
                [ngModel]="(codeLab.searchQuery$ | async) ?? ''"
                (ngModelChange)="codeLab.setSearchQuery($event)"
                placeholder="Поиск по темам, тегам, концепциям..."
                class="w-full pl-9 pr-3 py-1.5 rounded-xl bg-surface-container-low border border-outline-variant/30 font-body-sm text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <button
              type="button"
              (click)="codeLab.refreshAll().subscribe()"
              title="Обновить из API / БД"
              class="p-2 rounded-xl bg-surface-container-low hover:bg-surface-container-high text-on-surface-variant transition-colors"
            >
              <span class="material-symbols-rounded text-base">refresh</span>
            </button>
          </div>
        </div>

        <!-- Cluster Pills -->
        <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
          <span class="font-label-ui text-[11px] text-on-surface-variant font-bold uppercase tracking-wider flex-shrink-0 mr-1">
            Кластеры:
          </span>
          <button
            type="button"
            (click)="codeLab.selectCluster(null)"
            class="px-2.5 py-1 rounded-lg font-label-ui text-xs font-semibold flex-shrink-0 transition-colors"
            [class]="(codeLab.selectedClusterId$ | async) === null ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'"
          >
            Все кластеры
          </button>
          @for (c of (codeLab.clusters$ | async) ?? []; track c.id) {
            <button
              type="button"
              (click)="codeLab.selectCluster(c.id)"
              class="px-2.5 py-1 rounded-lg font-label-ui text-xs font-semibold flex-shrink-0 transition-colors inline-flex items-center gap-1.5"
              [class]="(codeLab.selectedClusterId$ | async) === c.id ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'"
            >
              <span class="w-2 h-2 rounded-full" [style.background-color]="c.color"></span>
              <span>{{ c.title }}</span>
              <span class="opacity-75 font-label-code-sm text-[10px]">{{ c.passedCount }}/{{ c.topicsCount }}</span>
            </button>
          }
        </div>
      </section>

      <!-- Main Active View: Roadmap / Graph / Tasks -->
      @switch (codeLab.viewMode$ | async) {
        @case ('roadmap') {
          <app-topic-roadmap
            [clusters]="filteredClusters((codeLab.clusters$ | async) ?? [], codeLab.selectedClusterId$ | async)"
            [topics]="filteredTopics((codeLab.topics$ | async) ?? [], (codeLab.filteredTasks$ | async) ?? [])"
            [tasks]="(codeLab.allTasks$ | async) ?? []"
            [selectedTopicId]="codeLab.selectedTopicId$ | async"
            [isRunningTests]="(codeLab.isRunningTests$ | async) === true"
            (topicSelected)="onTopicSelected($event)"
            (logsRequested)="openLogsModal($event)"
            (historyRequested)="openHistoryModal($event)"
            (toggleFocus)="onToggleFocus($event)"
            (runClusterTests)="codeLab.runTests({ clusterId: $event })"
          />
        }

        @case ('graph') {
          <app-topic-graph
            [clusters]="(codeLab.clusters$ | async) ?? []"
            [topics]="(codeLab.topics$ | async) ?? []"
            [tasks]="(codeLab.allTasks$ | async) ?? []"
            [selectedClusterId]="codeLab.selectedClusterId$ | async"
            [selectedTopicId]="codeLab.selectedTopicId$ | async"
            [isRunningTests]="(codeLab.isRunningTests$ | async) === true"
            (topicSelected)="onTopicSelected($event)"
            (clusterFocused)="codeLab.selectCluster($event)"
            (logsRequested)="openLogsModal($event)"
            (historyRequested)="openHistoryModal($event)"
            (runTopicTests)="codeLab.runTests({ filter: $event })"
          />
        }

        @case ('tasks') {
          <!-- Tag Cloud & Status Tabs -->
          @if ((codeLab.tagCloud$ | async)?.length) {
            <section class="flex flex-wrap items-center gap-1.5">
              <span class="font-label-ui text-xs text-on-surface-variant font-bold uppercase tracking-wider mr-1">
                Теги:
              </span>
              @for (tagItem of (codeLab.tagCloud$ | async) ?? []; track tagItem.name) {
                <button
                  type="button"
                  (click)="codeLab.selectTag(tagItem.name)"
                  class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label-code-sm text-xs transition-all border"
                  [class]="
                    (codeLab.selectedTag$ | async) === tagItem.name
                      ? 'bg-primary text-on-primary border-primary font-bold shadow-xs'
                      : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant/30 hover:border-primary/50'
                  "
                >
                  <span>{{ tagItem.name }}</span>
                  <span class="text-[10px] opacity-75">({{ tagItem.count }})</span>
                </button>
              }
            </section>
          }

          <section class="flex items-center justify-between border-b border-outline-variant/30 pb-2">
            <div class="flex items-center gap-1 sm:gap-2">
              @for (tab of statusTabs; track tab.id) {
                <button
                  type="button"
                  (click)="codeLab.setStatusFilter(tab.id)"
                  class="px-3 py-1.5 rounded-lg font-label-ui text-xs font-bold transition-colors"
                  [class]="(codeLab.statusFilter$ | async) === tab.id ? 'bg-primary-container text-on-primary-container shadow-xs' : 'text-on-surface-variant hover:text-on-surface'"
                >
                  {{ tab.label }}
                </button>
              }
            </div>

            <div class="font-label-code-sm text-xs text-on-surface-variant">
              Найдено: {{ ((codeLab.filteredTasks$ | async) ?? []).length }}
            </div>
          </section>

          <section class="grid grid-cols-1 md:grid-cols-2 gap-gutter">
            @for (task of (codeLab.filteredTasks$ | async) ?? []; track task.id) {
              <app-code-task-card [task]="task" (logsRequested)="openLogsModal($event)" (historyRequested)="openHistoryModal($event)" />
            } @empty {
              <div class="col-span-full p-12 text-center bg-surface-container-lowest rounded-2xl border border-dashed border-outline-variant">
                <span class="material-symbols-rounded text-4xl text-outline mb-2">code_off</span>
                <h4 class="font-headline-sm text-base font-bold text-on-surface">Задачи не найдены</h4>
                <p class="font-body-sm text-xs text-on-surface-variant mt-1 max-w-md mx-auto">
                  Попробуйте сбросить фильтры по кластеру, статусу или тегам.
                </p>
              </div>
            }
          </section>
        }
      }
    </div>

    <app-code-lab-modals
      [showAddRepoModal]="showAddRepoModal()"
      [showLogsModal]="showLogsModal()"
      [showHistoryModal]="showHistoryModal()"
      [selectedTask]="selectedTask()"
      [historyEvents]="historyEvents()"
      [loadingHistory]="loadingHistory()"
      (closeAddRepoModal)="showAddRepoModal.set(false)"
      (closeLogsModal)="showLogsModal.set(false)"
      (closeHistoryModal)="showHistoryModal.set(false)"
    />
  `,
})
export class CodeLabComponent {
  readonly codeLab = inject(CodeLabService);

  readonly showAddRepoModal = signal(false);
  readonly showLogsModal = signal(false);
  readonly showHistoryModal = signal(false);

  readonly selectedTask = signal<CodeTaskRecord | null>(null);
  readonly historyEvents = signal<TaskEventRecord[]>([]);
  readonly loadingHistory = signal(false);

  readonly viewModes: { id: TopicMapViewMode; label: string; icon: string }[] = [
    { id: 'roadmap', label: 'Roadmap тем', icon: 'view_agenda' },
    { id: 'graph', label: 'Граф знаний', icon: 'hub' },
    { id: 'tasks', label: 'Список задач', icon: 'checklist' },
  ];

  readonly statusTabs: { id: TaskStatusFilter; label: string }[] = [
    { id: 'ALL', label: 'Все задачи' },
    { id: 'ACTIVE', label: 'В фокусе' },
    { id: 'PASSED', label: 'Выполненные' },
    { id: 'FAILED', label: 'Ошибки тестов' },
    { id: 'STUB', label: 'Заготовки' },
  ];

  filteredClusters(clusters: any[], selectedClusterId: string | null) {
    return selectedClusterId ? clusters.filter((c) => c.id === selectedClusterId) : clusters;
  }

  filteredTopics(topics: TopicNodeView[], filteredTasks: CodeTaskRecord[]): TopicNodeView[] {
    const allowedTaskIds = new Set(filteredTasks.map((t) => t.id));
    return topics.filter((topic) => allowedTaskIds.has(topic.taskId));
  }

  onTopicSelected(topic: TopicNodeView): void {
    this.codeLab.selectTopic(topic.id);
  }

  onToggleFocus(task: CodeTaskRecord): void {
    if (task.focusStatus === 'ACTIVE') {
      this.codeLab.pauseTask(task.id);
    } else {
      this.codeLab.startTask(task.id);
    }
  }

  openLogsModal(task: CodeTaskRecord): void {
    this.selectedTask.set(task);
    this.showLogsModal.set(true);
  }

  openHistoryModal(task: CodeTaskRecord): void {
    this.selectedTask.set(task);
    this.loadingHistory.set(true);
    this.historyEvents.set([]);
    this.showHistoryModal.set(true);

    this.codeLab.getTaskEvents(task.id).subscribe({
      next: (events) => {
        this.historyEvents.set(events);
        this.loadingHistory.set(false);
      },
      error: () => {
        this.loadingHistory.set(false);
      },
    });
  }
}
