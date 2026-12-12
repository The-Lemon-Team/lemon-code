import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  signal,
} from '@angular/core';
import { CodeTaskRecord, TopicClusterView, TopicNodeView } from '../../core/models/code-lab.models';

interface PositionedNode {
  id: string;
  kind: 'cluster' | 'topic';
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  subtitle: string;
  status: string;
  color: string;
  badge: string;
  prerequisites: string[];
  cluster?: TopicClusterView;
  topic?: TopicNodeView;
}

interface GraphEdge {
  fromId: string;
  toId: string;
  path: string;
  highlighted: 'incoming' | 'outgoing' | 'none';
}

@Component({
  selector: 'app-topic-graph',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid grid-cols-1 xl:grid-cols-12 gap-4">
      <!-- Interactive SVG Canvas -->
      <div
        class="xl:col-span-8 bg-surface-container-lowest rounded-2xl border border-outline-variant/30 shadow-xs flex flex-col overflow-hidden"
      >
        <div class="px-4 py-3 border-b border-outline-variant/20 flex flex-wrap items-center justify-between gap-2 bg-surface-container-low/50">
          <div class="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              (click)="setGraphLevel('topics')"
              class="px-2.5 py-1 rounded-lg font-label-ui text-xs font-bold transition-colors"
              [class]="graphLevel() === 'topics' ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface-variant'"
            >
              Карта тем ({{ topics.length }})
            </button>
            <button
              type="button"
              (click)="setGraphLevel('clusters')"
              class="px-2.5 py-1 rounded-lg font-label-ui text-xs font-bold transition-colors"
              [class]="graphLevel() === 'clusters' ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface-variant'"
            >
              Кластеры ({{ clusters.length }})
            </button>
          </div>

          <div class="flex items-center gap-1.5">
            <button
              type="button"
              (click)="adjustZoom(-0.15)"
              class="w-7 h-7 rounded-lg bg-surface-container-high hover:bg-surface-container-highest flex items-center justify-center text-on-surface"
              title="Отдалить"
            >
              <span class="material-symbols-rounded text-base">remove</span>
            </button>
            <span class="font-label-code-sm text-[11px] text-on-surface-variant w-11 text-center">
              {{ Math.round(zoom() * 100) }}%
            </span>
            <button
              type="button"
              (click)="adjustZoom(0.15)"
              class="w-7 h-7 rounded-lg bg-surface-container-high hover:bg-surface-container-highest flex items-center justify-center text-on-surface"
              title="Приблизить"
            >
              <span class="material-symbols-rounded text-base">add</span>
            </button>
            <button
              type="button"
              (click)="resetZoom()"
              class="px-2 py-1 rounded-lg bg-surface-container-high hover:bg-surface-container-highest font-label-code-sm text-[11px] text-on-surface-variant"
            >
              Сброс
            </button>
          </div>
        </div>

        <div class="relative h-[560px] overflow-auto bg-surface-container-low/30 p-3">
          <svg
            [attr.width]="svgWidth() * zoom()"
            [attr.height]="svgHeight() * zoom()"
            [attr.viewBox]="'0 0 ' + svgWidth() + ' ' + svgHeight()"
            class="select-none"
          >
            <defs>
              <marker id="arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="rgb(var(--c-outline))" opacity="0.55" />
              </marker>
              <marker id="arrow-in" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#3b82f6" />
              </marker>
              <marker id="arrow-out" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
              </marker>
            </defs>

            <!-- Edges -->
            @for (edge of edges(); track edge.fromId + '->' + edge.toId) {
              <path
                [attr.d]="edge.path"
                fill="none"
                [attr.stroke]="edge.highlighted === 'incoming' ? '#3b82f6' : edge.highlighted === 'outgoing' ? '#10b981' : 'rgb(var(--c-outline))'"
                [attr.stroke-width]="edge.highlighted === 'none' ? 1.4 : 2.5"
                [attr.stroke-opacity]="edge.highlighted === 'none' ? 0.35 : 0.95"
                [attr.marker-end]="edge.highlighted === 'incoming' ? 'url(#arrow-in)' : edge.highlighted === 'outgoing' ? 'url(#arrow-out)' : 'url(#arrow-muted)'"
              />
            }

            <!-- Nodes -->
            @for (node of nodes(); track node.id) {
              <g
                class="cursor-pointer"
                [attr.transform]="'translate(' + node.x + ',' + node.y + ')'"
                (click)="onNodeClick(node)"
              >
                <rect
                  [attr.width]="node.width"
                  [attr.height]="node.height"
                  rx="14"
                  [attr.fill]="isNodeSelected(node) ? 'rgb(var(--c-primary-container))' : 'rgb(var(--c-surface-container-lowest))'"
                  [attr.stroke]="getNodeStroke(node)"
                  [attr.stroke-width]="isNodeSelected(node) ? 2.5 : 1.5"
                />
                <!-- Left accent bar -->
                <rect
                  x="0"
                  y="0"
                  width="6"
                  [attr.height]="node.height"
                  rx="3"
                  [attr.fill]="node.color"
                />
                <!-- Status indicator dot -->
                <circle
                  [attr.cx]="node.width - 16"
                  cy="18"
                  r="5"
                  [attr.fill]="node.status === 'PASSED' ? '#10b981' : node.status === 'FAILED' ? '#ef4444' : '#9ca3af'"
                />
                <text
                  x="16"
                  y="21"
                  font-size="10"
                  font-family="DM Mono, monospace"
                  font-weight="600"
                  fill="rgb(var(--c-on-surface-variant))"
                >
                  {{ truncate(node.subtitle, 28) }}
                </text>
                <text
                  x="16"
                  y="41"
                  font-size="12.5"
                  font-family="Nunito, sans-serif"
                  font-weight="700"
                  fill="rgb(var(--c-on-surface))"
                >
                  {{ truncate(node.title, 26) }}
                </text>
                <text
                  x="16"
                  y="60"
                  font-size="10.5"
                  font-family="DM Mono, monospace"
                  fill="rgb(var(--c-on-surface-variant))"
                >
                  {{ node.badge }}
                </text>
              </g>
            }
          </svg>
        </div>

        <div class="px-4 py-2 border-t border-outline-variant/20 flex flex-wrap items-center gap-4 text-[11px] font-label-code-sm text-on-surface-variant">
          <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-success"></span> Пройдено</span>
          <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-error"></span> Ошибки / ждёт решения</span>
          <span class="inline-flex items-center gap-1.5"><span class="w-3 h-0.5 bg-blue-500"></span> База (нужно до темы)</span>
          <span class="inline-flex items-center gap-1.5"><span class="w-3 h-0.5 bg-emerald-500"></span> Открывает далее</span>
        </div>
      </div>

      <!-- Inspector Panel: Cluster & Topic Description -->
      <aside class="xl:col-span-4 bg-surface-container-lowest rounded-2xl border border-outline-variant/30 shadow-xs p-5 flex flex-col justify-between gap-4">
        @if (activeInspectorTopic(); as topic) {
          @let cluster = getCluster(topic.clusterId);
          @let task = getTask(topic.taskId);
          <div class="flex flex-col gap-3">
            @if (cluster) {
              <div class="p-3 rounded-xl bg-surface-container-low border border-outline-variant/25">
                <div class="flex items-center gap-2">
                  <span class="w-2.5 h-2.5 rounded-full" [style.background-color]="cluster.color"></span>
                  <span class="font-label-code-sm text-[11px] font-bold text-on-surface-variant uppercase">
                    Кластер: {{ cluster.title }} ({{ cluster.passedCount }}/{{ cluster.topicsCount }})
                  </span>
                </div>
                <p class="font-body-sm text-xs text-on-surface-variant mt-1.5 leading-relaxed">
                  {{ cluster.description }}
                </p>
              </div>
            }

            <div>
              <div class="flex items-center justify-between gap-2">
                <span class="font-label-code-sm text-[11px] text-primary font-bold">{{ topic.topicPath }}</span>
                <span
                  class="font-label-code-sm text-[10px] font-bold px-2 py-0.5 rounded-full"
                  [class]="topic.status === 'PASSED' ? 'bg-success-container text-on-success-container' : topic.status === 'FAILED' ? 'bg-error-container text-on-error-container' : 'bg-surface-container-high text-on-surface-variant'"
                >
                  {{ topic.status }} · {{ topic.testsPassed }}/{{ topic.testsTotal }} тестов
                </span>
              </div>
              <h3 class="font-headline-sm text-lg font-bold text-on-surface mt-1">
                {{ topic.title }}
              </h3>
              <p class="font-body-sm text-xs text-on-surface-variant mt-2 leading-relaxed">
                {{ topic.description }}
              </p>
            </div>

            @if (topic.keyConcepts.length > 0) {
              <div>
                <div class="font-label-ui text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1.5">
                  Ключевые концепции
                </div>
                <div class="flex flex-wrap gap-1.5">
                  @for (concept of topic.keyConcepts; track concept) {
                    <span class="font-label-code-sm text-[11px] px-2 py-0.5 rounded-md bg-surface-container-low border border-outline-variant/30 text-on-surface">
                      {{ concept }}
                    </span>
                  }
                </div>
              </div>
            }

            @if (topic.prerequisites.length > 0) {
              <div>
                <div class="font-label-ui text-[11px] font-bold uppercase tracking-wider text-blue-500 mb-1.5">
                  Предварительные темы
                </div>
                <div class="flex flex-wrap gap-1.5">
                  @for (preId of topic.prerequisites; track preId) {
                    <button
                      type="button"
                      (click)="focusTopicById(preId)"
                      class="font-label-code-sm text-[11px] px-2 py-1 rounded-lg bg-surface-container-low hover:bg-primary-container text-on-surface transition-colors"
                    >
                      ← {{ getTopicTitle(preId) }}
                    </button>
                  }
                </div>
              </div>
            }

            @if (getUnlockingTopics(topic.id).length > 0) {
              <div>
                <div class="font-label-ui text-[11px] font-bold uppercase tracking-wider text-emerald-600 mb-1.5">
                  Открывает темы далее
                </div>
                <div class="flex flex-wrap gap-1.5">
                  @for (nextTopic of getUnlockingTopics(topic.id); track nextTopic.id) {
                    <button
                      type="button"
                      (click)="focusTopicById(nextTopic.id)"
                      class="font-label-code-sm text-[11px] px-2 py-1 rounded-lg bg-surface-container-low hover:bg-primary-container text-on-surface transition-colors"
                    >
                      {{ nextTopic.title }} →
                    </button>
                  }
                </div>
              </div>
            }

            <div class="p-2.5 rounded-xl bg-surface-container-low font-label-code-sm text-[11px] text-on-surface-variant break-all">
              Папка: practice/{{ topic.folderPath }}
            </div>
          </div>

          @if (task) {
            <div class="pt-3 border-t border-outline-variant/20 flex flex-wrap items-center gap-2">
              <button
                type="button"
                [disabled]="isRunningTests"
                (click)="runTopicTests.emit(task.id)"
                class="flex-1 px-3 py-2 rounded-xl bg-primary text-on-primary font-label-ui text-xs font-bold hover:opacity-95 transition-opacity disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
              >
                <span class="material-symbols-rounded text-base">play_arrow</span>
                <span>Запустить тесты</span>
              </button>
              <button
                type="button"
                (click)="logsRequested.emit(task)"
                class="px-3 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-ui text-xs font-bold inline-flex items-center gap-1"
              >
                <span class="material-symbols-rounded text-base">terminal</span>
                <span>Логи</span>
              </button>
              <button
                type="button"
                (click)="historyRequested.emit(task)"
                class="px-3 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-ui text-xs font-bold inline-flex items-center gap-1"
              >
                <span class="material-symbols-rounded text-base">history</span>
              </button>
            </div>
          }
        } @else {
          @if (activeInspectorCluster(); as cluster) {
            <div class="flex flex-col gap-3">
              <div class="flex items-center gap-2.5">
                <div
                  class="w-10 h-10 rounded-xl flex items-center justify-center text-white"
                  [style.background-color]="cluster.color"
                >
                  <span class="material-symbols-rounded">{{ cluster.icon }}</span>
                </div>
                <div>
                  <h3 class="font-headline-sm text-base font-bold text-on-surface">{{ cluster.title }}</h3>
                  <div class="font-label-code-sm text-xs text-primary font-bold">
                    {{ cluster.passedCount }}/{{ cluster.topicsCount }} тем ({{ cluster.completionPercent }}%)
                  </div>
                </div>
              </div>
              <p class="font-body-sm text-xs text-on-surface-variant leading-relaxed">
                {{ cluster.description }}
              </p>
              <button
                type="button"
                (click)="setGraphLevel('topics'); clusterFocused.emit(cluster.id)"
                class="px-3.5 py-2 rounded-xl bg-primary text-on-primary font-label-ui text-xs font-bold"
              >
                Показать темы кластера на графе
              </button>
            </div>
          } @else {
            <div class="p-8 text-center text-on-surface-variant font-body-sm text-xs">
              Кликните по любому узлу графа, чтобы увидеть описание кластера, изучаемой темы и её зависимости.
            </div>
          }
        }
      </aside>
    </div>
  `,
})
export class TopicGraphComponent implements OnChanges {
  readonly Math = Math;

  @Input({ required: true }) clusters: TopicClusterView[] = [];
  @Input({ required: true }) topics: TopicNodeView[] = [];
  @Input({ required: true }) tasks: CodeTaskRecord[] = [];
  @Input() selectedClusterId: string | null = null;
  @Input() selectedTopicId: string | null = null;
  @Input() isRunningTests = false;

  @Output() readonly topicSelected = new EventEmitter<TopicNodeView>();
  @Output() readonly clusterFocused = new EventEmitter<string>();
  @Output() readonly logsRequested = new EventEmitter<CodeTaskRecord>();
  @Output() readonly historyRequested = new EventEmitter<CodeTaskRecord>();
  @Output() readonly runTopicTests = new EventEmitter<string>();

  readonly graphLevel = signal<'topics' | 'clusters'>('topics');
  readonly zoom = signal<number>(1);
  readonly nodes = signal<PositionedNode[]>([]);
  readonly edges = signal<GraphEdge[]>([]);
  readonly svgWidth = signal<number>(1100);
  readonly svgHeight = signal<number>(600);
  readonly selectedClusterNodeId = signal<string | null>(null);

  ngOnChanges(): void {
    this.rebuildLayout();
  }

  setGraphLevel(level: 'topics' | 'clusters'): void {
    this.graphLevel.set(level);
    this.rebuildLayout();
  }

  adjustZoom(delta: number): void {
    const next = Math.min(1.8, Math.max(0.55, Number((this.zoom() + delta).toFixed(2))));
    this.zoom.set(next);
  }

  resetZoom(): void {
    this.zoom.set(1);
  }

  onNodeClick(node: PositionedNode): void {
    if (node.kind === 'topic' && node.topic) {
      this.selectedClusterNodeId.set(null);
      this.topicSelected.emit(node.topic);
      this.rebuildLayout();
    } else if (node.kind === 'cluster' && node.cluster) {
      this.selectedClusterNodeId.set(node.cluster.id);
      this.rebuildLayout();
    }
  }

  focusTopicById(topicId: string): void {
    const topic = this.topics.find((t) => t.id === topicId);
    if (topic) {
      this.topicSelected.emit(topic);
      this.rebuildLayout();
    }
  }

  activeInspectorTopic(): TopicNodeView | null {
    if (this.graphLevel() === 'clusters' && this.selectedClusterNodeId()) {
      return null;
    }
    return this.topics.find((t) => t.id === this.selectedTopicId) ?? this.topics[0] ?? null;
  }

  activeInspectorCluster(): TopicClusterView | null {
    const id = this.selectedClusterNodeId() ?? this.selectedClusterId;
    return this.clusters.find((c) => c.id === id) ?? this.clusters[0] ?? null;
  }

  getCluster(clusterId: string): TopicClusterView | undefined {
    return this.clusters.find((c) => c.id === clusterId);
  }

  getTask(taskId: string): CodeTaskRecord | undefined {
    return this.tasks.find((t) => t.id === taskId);
  }

  getTopicTitle(topicId: string): string {
    return this.topics.find((t) => t.id === topicId)?.title ?? topicId;
  }

  getUnlockingTopics(topicId: string): TopicNodeView[] {
    return this.topics.filter((t) => t.prerequisites.includes(topicId));
  }

  isNodeSelected(node: PositionedNode): boolean {
    if (node.kind === 'topic') return node.id === (this.selectedTopicId ?? this.topics[0]?.id);
    return node.id === this.selectedClusterNodeId();
  }

  getNodeStroke(node: PositionedNode): string {
    if (this.isNodeSelected(node)) return 'rgb(var(--c-primary))';
    if (node.status === 'PASSED') return 'rgba(16, 185, 129, 0.55)';
    if (node.status === 'FAILED') return 'rgba(239, 68, 68, 0.55)';
    return 'rgb(var(--c-outline-variant))';
  }

  truncate(text: string, maxLen: number): string {
    return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
  }

  private rebuildLayout(): void {
    const padX = 28;
    const padY = 28;

    if (this.graphLevel() === 'clusters') {
      const nodeW = 240;
      const nodeH = 78;
      const gapX = 70;
      const gapY = 34;

      const layers = new Map<number, TopicClusterView[]>();
      const depthMap = new Map<string, number>();

      const getDepth = (c: TopicClusterView, visited = new Set<string>()): number => {
        if (depthMap.has(c.id)) return depthMap.get(c.id)!;
        if (visited.has(c.id)) return 0;
        visited.add(c.id);
        let d = 0;
        for (const pre of c.prerequisites) {
          const preCluster = this.clusters.find((x) => x.id === pre);
          if (preCluster) d = Math.max(d, getDepth(preCluster, visited) + 1);
        }
        depthMap.set(c.id, d);
        return d;
      };

      for (const c of this.clusters) {
        const d = getDepth(c);
        const list = layers.get(d) || [];
        list.push(c);
        layers.set(d, list);
      }

      const positioned: PositionedNode[] = [];
      let maxRows = 1;
      for (const [col, list] of Array.from(layers.entries()).sort((a, b) => a[0] - b[0])) {
        maxRows = Math.max(maxRows, list.length);
        list.forEach((c, row) => {
          positioned.push({
            id: c.id,
            kind: 'cluster',
            x: padX + col * (nodeW + gapX),
            y: padY + row * (nodeH + gapY),
            width: nodeW,
            height: nodeH,
            title: c.title,
            subtitle: `${c.folderPath}`,
            status: c.completionPercent === 100 ? 'PASSED' : c.failedCount > 0 ? 'FAILED' : 'STUB',
            color: c.color,
            badge: `${c.passedCount}/${c.topicsCount} тем · ${c.completionPercent}%`,
            prerequisites: c.prerequisites,
            cluster: c,
          });
        });
      }

      this.svgWidth.set(Math.max(820, padX * 2 + Math.max(1, layers.size) * (nodeW + gapX)));
      this.svgHeight.set(Math.max(440, padY * 2 + maxRows * (nodeH + gapY)));
      this.nodes.set(positioned);
      this.edges.set(this.buildEdges(positioned, this.selectedClusterNodeId()));
      return;
    }

    // Topic-level layout: columns by cluster (or filtered cluster)
    const visibleClusters = this.selectedClusterId
      ? this.clusters.filter((c) => c.id === this.selectedClusterId)
      : this.clusters;

    const nodeW = 225;
    const nodeH = 74;
    const colGap = 54;
    const rowGap = 20;

    const positioned: PositionedNode[] = [];
    let maxRows = 1;

    visibleClusters.forEach((cluster, colIdx) => {
      const colTopics = this.topics
        .filter((t) => t.clusterId === cluster.id)
        .sort((a, b) => a.order - b.order);
      maxRows = Math.max(maxRows, colTopics.length);

      colTopics.forEach((topic, rowIdx) => {
        positioned.push({
          id: topic.id,
          kind: 'topic',
          x: padX + colIdx * (nodeW + colGap),
          y: padY + rowIdx * (nodeH + rowGap),
          width: nodeW,
          height: nodeH,
          title: topic.title,
          subtitle: cluster.title,
          status: topic.status,
          color: cluster.color,
          badge:
            topic.testsTotal > 0
              ? `${topic.testsPassed}/${topic.testsTotal} тестов · ${topic.difficulty}`
              : `${topic.difficulty} · stub`,
          prerequisites: topic.prerequisites,
          topic,
        });
      });
    });

    const activeId = this.selectedTopicId ?? this.topics[0]?.id ?? null;
    this.svgWidth.set(Math.max(820, padX * 2 + Math.max(1, visibleClusters.length) * (nodeW + colGap)));
    this.svgHeight.set(Math.max(500, padY * 2 + maxRows * (nodeH + rowGap)));
    this.nodes.set(positioned);
    this.edges.set(this.buildEdges(positioned, activeId));
  }

  private buildEdges(nodes: PositionedNode[], activeId: string | null): GraphEdge[] {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const edges: GraphEdge[] = [];

    for (const target of nodes) {
      for (const preId of target.prerequisites) {
        const source = byId.get(preId);
        if (!source) continue;

        const sameColumn = Math.abs(source.x - target.x) < 10;
        const x1 = sameColumn ? source.x + source.width : source.x + source.width;
        const y1 = source.y + source.height / 2;
        const x2 = sameColumn ? target.x + target.width : target.x;
        const y2 = target.y + target.height / 2;

        const path = sameColumn
          ? `M ${x1} ${y1} C ${x1 + 36} ${y1}, ${x2 + 36} ${y2}, ${x2} ${y2}`
          : `M ${x1} ${y1} C ${x1 + (x2 - x1) * 0.45} ${y1}, ${x2 - (x2 - x1) * 0.45} ${y2}, ${x2} ${y2}`;

        let highlighted: GraphEdge['highlighted'] = 'none';
        if (activeId && target.id === activeId) highlighted = 'incoming';
        else if (activeId && source.id === activeId) highlighted = 'outgoing';

        edges.push({ fromId: source.id, toId: target.id, path, highlighted });
      }
    }

    return edges;
  }
}
