import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CodeTaskRecord } from '../../core/models/code-lab.models';
import { CodeLabService } from '../../core/services/code-lab.service';

@Component({
  selector: 'app-code-task-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="bg-surface-container-lowest rounded-2xl p-space-md shadow-xs border transition-all flex flex-col justify-between"
      [class]="
        task.focusStatus === 'ACTIVE'
          ? 'border-primary ring-2 ring-primary/20 shadow-sm'
          : task.status === 'PASSED'
            ? 'border-success/30 hover:border-success/60'
            : task.status === 'FAILED'
              ? 'border-error/30 hover:border-error/60'
              : 'border-outline-variant/30 hover:border-outline'
      "
    >
      <div>
        <div class="flex items-start justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <span
              class="px-2 py-0.5 rounded font-label-code-sm text-[10px] font-bold uppercase tracking-wider"
              [class]="
                task.difficulty === 'easy'
                  ? 'bg-success-container text-on-success-container'
                  : task.difficulty === 'hard'
                    ? 'bg-error-container text-on-error-container'
                    : 'bg-primary-container text-on-primary-container'
              "
            >
              {{ task.difficulty }}
            </span>
            <span class="font-label-code-sm text-[11px] text-on-surface-variant truncate max-w-[200px]">
              {{ task.topicPath }}
            </span>
          </div>

          <div class="flex items-center gap-1">
            @if (task.focusStatus === 'ACTIVE') {
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary text-on-primary font-label-code-sm text-[10px] font-bold">
                ACTIVE
              </span>
            } @else if (task.status === 'PASSED') {
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label-code-sm text-[10px] font-bold">
                PASSED
              </span>
            } @else if (task.status === 'FAILED') {
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-label-code-sm text-[10px] font-bold">
                FAILED
              </span>
            } @else {
              <span class="font-label-code-sm text-[10px] px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-medium">
                STUB
              </span>
            }
          </div>
        </div>

        <h3 class="font-headline-sm text-base font-bold text-on-surface mt-2.5">
          {{ task.title }}
        </h3>
        <p class="font-body-sm text-xs text-on-surface-variant mt-1.5 line-clamp-3">
          {{ task.description }}
        </p>

        <div class="flex flex-wrap items-center gap-1 mt-3">
          @for (tag of task.tags; track tag) {
            <span
              (click)="codeLab.selectTag(tag)"
              class="font-label-code-sm text-[11px] px-2 py-0.5 rounded-md bg-surface-container-low text-on-surface-variant hover:bg-surface-container cursor-pointer transition-colors"
            >
              {{ tag }}
            </span>
          }
        </div>
      </div>

      <div class="mt-4 pt-3 border-t border-outline-variant/20 flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 font-label-code-sm text-[11px] text-on-surface-variant">
          @if (task.testsTotal > 0) {
            <span [class]="task.status === 'PASSED' ? 'text-success font-semibold' : task.status === 'FAILED' ? 'text-error font-semibold' : ''">
              {{ task.testsPassed }}/{{ task.testsTotal }} тестов
            </span>
          } @else {
            <span>Тесты не запущены</span>
          }
        </div>

        <div class="flex items-center gap-1.5">
          <button
            type="button"
            (click)="logsRequested.emit(task)"
            title="Посмотреть логи тестов"
            class="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
          >
            <span class="material-symbols-rounded text-base">terminal</span>
          </button>
          <button
            type="button"
            (click)="historyRequested.emit(task)"
            title="История событий и сессий"
            class="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
          >
            <span class="material-symbols-rounded text-base">history</span>
          </button>

          @if (task.focusStatus === 'ACTIVE') {
            <button
              type="button"
              (click)="codeLab.pauseTask(task.id)"
              class="px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface font-label-ui text-xs font-bold hover:bg-surface-container-highest transition-colors inline-flex items-center gap-1"
            >
              <span class="material-symbols-rounded text-xs">pause</span>
              <span>Пауза</span>
            </button>
          } @else {
            <button
              type="button"
              (click)="codeLab.startTask(task.id)"
              class="px-3 py-1.5 rounded-lg bg-primary text-on-primary font-label-ui text-xs font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-1 shadow-xs"
            >
              <span class="material-symbols-rounded text-xs">play_arrow</span>
              <span>В работу</span>
            </button>
          }
        </div>
      </div>
    </div>
  `,
})
export class CodeTaskCardComponent {
  protected readonly codeLab = inject(CodeLabService);

  @Input({ required: true }) task!: CodeTaskRecord;
  @Output() readonly logsRequested = new EventEmitter<CodeTaskRecord>();
  @Output() readonly historyRequested = new EventEmitter<CodeTaskRecord>();
}
