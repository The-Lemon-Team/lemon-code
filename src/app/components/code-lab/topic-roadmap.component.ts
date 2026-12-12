import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { CodeTaskRecord, TopicClusterView, TopicNodeView } from '../../core/models/code-lab.models';

@Component({
  selector: 'app-topic-roadmap',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-5">
      @for (cluster of clusters; track cluster.id) {
        @let clusterTopics = getTopicsForCluster(cluster.id);
        @if (clusterTopics.length > 0) {
          <article
            class="bg-surface-container-lowest rounded-2xl border border-outline-variant/30 shadow-xs overflow-hidden transition-all"
          >
            <!-- Cluster Header with Description & Progress -->
            <div
              class="p-4 sm:p-5 border-b border-outline-variant/20 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div class="flex items-start gap-3.5 min-w-0">
                <div
                  class="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 text-white shadow-xs"
                  [style.background-color]="cluster.color"
                >
                  <span class="material-symbols-rounded text-2xl">{{ cluster.icon }}</span>
                </div>
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="font-label-code-sm text-[11px] font-bold px-2 py-0.5 rounded bg-surface-container-high text-on-surface-variant">
                      0{{ cluster.order }} · {{ cluster.folderPath }}
                    </span>
                    <h2 class="font-headline-sm text-base sm:text-lg font-bold text-on-surface">
                      {{ cluster.title }}
                    </h2>
                    <span class="font-label-code-sm text-xs font-bold text-primary">
                      {{ cluster.passedCount }}/{{ cluster.topicsCount }} тем ({{ cluster.completionPercent }}%)
                    </span>
                  </div>
                  @if (cluster.subtitle) {
                    <div class="font-label-ui text-xs font-semibold text-on-surface-variant mt-0.5">
                      {{ cluster.subtitle }}
                    </div>
                  }
                  <p class="font-body-sm text-xs text-on-surface-variant mt-1.5 max-w-4xl leading-relaxed">
                    {{ cluster.description }}
                  </p>
                  @if (cluster.prerequisites.length > 0) {
                    <div class="flex flex-wrap items-center gap-1.5 mt-2">
                      <span class="font-label-code-sm text-[10px] uppercase tracking-wider text-outline font-bold">
                        База (prerequisites):
                      </span>
                      @for (pre of cluster.prerequisites; track pre) {
                        <span class="font-label-code-sm text-[11px] px-2 py-0.5 rounded-full bg-surface-container-low border border-outline-variant/30 text-on-surface-variant">
                          {{ getClusterTitle(pre) }}
                        </span>
                      }
                    </div>
                  }
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-2 flex-shrink-0">
                <div class="w-36 hidden sm:block">
                  <div class="h-2 rounded-full bg-surface-container-high overflow-hidden">
                    <div
                      class="h-full rounded-full transition-all duration-300"
                      [style.width.%]="cluster.completionPercent"
                      [style.background-color]="cluster.color"
                    ></div>
                  </div>
                </div>
                <button
                  type="button"
                  [disabled]="isRunningTests"
                  (click)="runClusterTests.emit(cluster.id)"
                  class="px-3 py-1.5 rounded-xl bg-surface-container-high hover:bg-primary-container hover:text-on-primary-container text-on-surface font-label-ui text-xs font-bold transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <span class="material-symbols-rounded text-sm">play_circle</span>
                  <span>Прогнать кластер</span>
                </button>
                <button
                  type="button"
                  (click)="toggleCluster(cluster.id)"
                  class="p-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container-high text-on-surface-variant transition-colors"
                  [attr.aria-label]="isCollapsed(cluster.id) ? 'Развернуть кластер' : 'Свернуть кластер'"
                >
                  <span class="material-symbols-rounded text-lg">
                    {{ isCollapsed(cluster.id) ? 'expand_more' : 'expand_less' }}
                  </span>
                </button>
              </div>
            </div>

            <!-- Topics Grid inside Cluster -->
            @if (!isCollapsed(cluster.id)) {
              <div class="p-4 sm:p-5 bg-surface-container-low/40 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                @for (topic of clusterTopics; track topic.id) {
                  @let linkedTask = getTask(topic.taskId);
                  <div
                    class="bg-surface-container-lowest rounded-xl p-3.5 border transition-all flex flex-col justify-between gap-3 cursor-pointer"
                    [class]="getTopicCardClass(topic)"
                    (click)="topicSelected.emit(topic)"
                  >
                    <div>
                      <div class="flex items-start justify-between gap-2">
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span class="font-label-code-sm text-[10px] font-bold px-1.5 py-0.5 rounded bg-surface-container-high text-on-surface-variant">
                            #{{ topic.order }}
                          </span>
                          <span
                            class="font-label-code-sm text-[10px] font-bold px-2 py-0.5 rounded uppercase"
                            [class]="getDifficultyBadgeClass(topic.difficulty)"
                          >
                            {{ topic.difficulty }}
                          </span>
                        </div>
                        <span
                          class="font-label-code-sm text-[10px] font-bold px-2 py-0.5 rounded-full"
                          [class]="getStatusBadgeClass(topic)"
                        >
                          {{ topic.focusStatus === 'ACTIVE' ? 'ACTIVE' : topic.status }}
                        </span>
                      </div>

                      <h3 class="font-headline-sm text-sm font-bold text-on-surface mt-2">
                        {{ topic.title }}
                      </h3>
                      <p class="font-body-sm text-xs text-on-surface-variant mt-1 leading-relaxed">
                        {{ expandedTopicId() === topic.id ? topic.description : topic.summary }}
                      </p>

                      @if (topic.description && topic.description !== topic.summary) {
                        <button
                          type="button"
                          (click)="$event.stopPropagation(); toggleTopicDescription(topic.id)"
                          class="mt-1 font-label-code-sm text-[11px] text-primary hover:underline font-semibold"
                        >
                          {{ expandedTopicId() === topic.id ? 'Свернуть описание' : 'Подробнее о теме' }}
                        </button>
                      }

                      @if (topic.keyConcepts.length > 0) {
                        <div class="flex flex-wrap gap-1 mt-2.5">
                          @for (concept of topic.keyConcepts; track concept) {
                            <span class="font-label-code-sm text-[10px] px-1.5 py-0.5 rounded bg-surface-container-low text-on-surface-variant border border-outline-variant/25">
                              {{ concept }}
                            </span>
                          }
                        </div>
                      }

                      @if (topic.prerequisites.length > 0) {
                        <div class="flex flex-wrap items-center gap-1 mt-2 text-[10px] font-label-code-sm text-outline">
                          <span>Требует:</span>
                          @for (preId of topic.prerequisites; track preId) {
                            <span class="px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant">
                              {{ getTopicTitle(preId) }}
                            </span>
                          }
                        </div>
                      }
                    </div>

                    <div class="pt-2.5 border-t border-outline-variant/20 flex items-center justify-between gap-2">
                      <div class="font-label-code-sm text-[11px] text-on-surface-variant">
                        @if (topic.testsTotal > 0) {
                          <span [class]="topic.status === 'PASSED' ? 'text-success font-bold' : topic.status === 'FAILED' ? 'text-error font-bold' : ''">
                            {{ topic.testsPassed }}/{{ topic.testsTotal }} тестов
                          </span>
                          @if (topic.durationMs) {
                            <span class="opacity-70 ml-1">· {{ topic.durationMs }}ms</span>
                          }
                        } @else {
                          <span>Ожидает запуска</span>
                        }
                      </div>

                      <div class="flex items-center gap-1" (click)="$event.stopPropagation()">
                        @if (linkedTask) {
                          <button
                            type="button"
                            (click)="logsRequested.emit(linkedTask)"
                            title="Логи тестов"
                            class="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
                          >
                            <span class="material-symbols-rounded text-base">terminal</span>
                          </button>
                          <button
                            type="button"
                            (click)="historyRequested.emit(linkedTask)"
                            title="Хроника"
                            class="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
                          >
                            <span class="material-symbols-rounded text-base">history</span>
                          </button>
                          <button
                            type="button"
                            (click)="toggleFocus.emit(linkedTask)"
                            class="px-2.5 py-1 rounded-lg font-label-ui text-[11px] font-bold transition-colors"
                            [class]="linkedTask.focusStatus === 'ACTIVE' ? 'bg-surface-container-high text-on-surface' : 'bg-primary text-on-primary'"
                          >
                            {{ linkedTask.focusStatus === 'ACTIVE' ? 'Пауза' : 'В фокус' }}
                          </button>
                        }
                      </div>
                    </div>
                  </div>
                }
              </div>
            }
          </article>
        }
      } @empty {
        <div class="p-12 text-center bg-surface-container-lowest rounded-2xl border border-dashed border-outline-variant">
          <span class="material-symbols-rounded text-4xl text-outline mb-2">map</span>
          <h4 class="font-headline-sm text-base font-bold text-on-surface">Темы не найдены</h4>
          <p class="font-body-sm text-xs text-on-surface-variant mt-1">
            Сбросьте фильтры или синхронизируйте локальный репозиторий practice/.
          </p>
        </div>
      }
    </div>
  `,
})
export class TopicRoadmapComponent {
  @Input({ required: true }) clusters: TopicClusterView[] = [];
  @Input({ required: true }) topics: TopicNodeView[] = [];
  @Input({ required: true }) tasks: CodeTaskRecord[] = [];
  @Input() selectedTopicId: string | null = null;
  @Input() isRunningTests = false;

  @Output() readonly topicSelected = new EventEmitter<TopicNodeView>();
  @Output() readonly logsRequested = new EventEmitter<CodeTaskRecord>();
  @Output() readonly historyRequested = new EventEmitter<CodeTaskRecord>();
  @Output() readonly toggleFocus = new EventEmitter<CodeTaskRecord>();
  @Output() readonly runClusterTests = new EventEmitter<string>();

  private readonly collapsedClusters = signal<Set<string>>(new Set());
  readonly expandedTopicId = signal<string | null>(null);

  getTopicsForCluster(clusterId: string): TopicNodeView[] {
    return this.topics.filter((t) => t.clusterId === clusterId);
  }

  getTask(taskId: string): CodeTaskRecord | undefined {
    return this.tasks.find((t) => t.id === taskId);
  }

  getClusterTitle(clusterId: string): string {
    return this.clusters.find((c) => c.id === clusterId)?.title ?? clusterId;
  }

  getTopicTitle(topicId: string): string {
    return this.topics.find((t) => t.id === topicId)?.title ?? topicId;
  }

  isCollapsed(clusterId: string): boolean {
    return this.collapsedClusters().has(clusterId);
  }

  toggleCluster(clusterId: string): void {
    const next = new Set(this.collapsedClusters());
    if (next.has(clusterId)) next.delete(clusterId);
    else next.add(clusterId);
    this.collapsedClusters.set(next);
  }

  toggleTopicDescription(topicId: string): void {
    this.expandedTopicId.set(this.expandedTopicId() === topicId ? null : topicId);
  }

  getTopicCardClass(topic: TopicNodeView): string {
    if (this.selectedTopicId === topic.id) {
      return 'border-primary ring-2 ring-primary/25 shadow-sm';
    }
    if (topic.status === 'PASSED') {
      return 'border-success/35 hover:border-success/70';
    }
    if (topic.status === 'FAILED') {
      return 'border-error/35 hover:border-error/70';
    }
    return 'border-outline-variant/30 hover:border-primary/50';
  }

  getDifficultyBadgeClass(difficulty: string): string {
    if (difficulty === 'easy') return 'bg-success-container text-on-success-container';
    if (difficulty === 'hard') return 'bg-error-container text-on-error-container';
    return 'bg-primary-container text-on-primary-container';
  }

  getStatusBadgeClass(topic: TopicNodeView): string {
    if (topic.focusStatus === 'ACTIVE') return 'bg-primary text-on-primary';
    if (topic.status === 'PASSED') return 'bg-success-container text-on-success-container';
    if (topic.status === 'FAILED') return 'bg-error-container text-on-error-container';
    return 'bg-surface-container-high text-on-surface-variant';
  }
}
