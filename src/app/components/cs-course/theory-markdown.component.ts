import { ChangeDetectionStrategy, Component, Input, computed, signal } from '@angular/core';

interface InlineSegment {
  text: string;
  kind: 'text' | 'bold' | 'code';
}

type MarkdownBlock =
  | { kind: 'h1' | 'h2' | 'h3'; segments: InlineSegment[] }
  | { kind: 'paragraph'; segments: InlineSegment[] }
  | { kind: 'quote'; segments: InlineSegment[] }
  | { kind: 'ul' | 'ol'; items: InlineSegment[][] }
  | { kind: 'code'; lang: string; content: string }
  | { kind: 'table'; headers: InlineSegment[][]; rows: InlineSegment[][][] };

@Component({
  selector: 'app-theory-markdown',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-3 text-on-surface leading-relaxed">
      @for (block of blocks(); track $index) {
        @switch (block.kind) {
          @case ('h1') {
            <h2 class="font-headline-sm text-lg font-bold text-on-surface border-b border-outline-variant/25 pb-2">
              @for (seg of block.segments; track $index) {
                @if (seg.kind === 'code') {
                  <code class="font-label-code-sm text-sm px-1.5 py-0.5 rounded bg-surface-container-high text-primary">{{ seg.text }}</code>
                } @else if (seg.kind === 'bold') {
                  <strong class="font-bold">{{ seg.text }}</strong>
                } @else {
                  <span>{{ seg.text }}</span>
                }
              }
            </h2>
          }
          @case ('h2') {
            <h3 class="font-headline-sm text-base font-bold text-on-surface mt-2">
              @for (seg of block.segments; track $index) {
                @if (seg.kind === 'code') {
                  <code class="font-label-code-sm text-xs px-1.5 py-0.5 rounded bg-surface-container-high text-primary">{{ seg.text }}</code>
                } @else if (seg.kind === 'bold') {
                  <strong class="font-bold">{{ seg.text }}</strong>
                } @else {
                  <span>{{ seg.text }}</span>
                }
              }
            </h3>
          }
          @case ('h3') {
            <h4 class="font-label-ui text-xs font-bold uppercase tracking-wider text-primary mt-1">
              @for (seg of block.segments; track $index) {
                <span>{{ seg.text }}</span>
              }
            </h4>
          }
          @case ('quote') {
            <blockquote class="border-l-4 border-primary bg-primary-container/20 rounded-r-xl px-3.5 py-2.5 font-body-sm text-xs text-on-surface">
              @for (seg of block.segments; track $index) {
                @if (seg.kind === 'code') {
                  <code class="font-label-code-sm px-1 py-0.5 rounded bg-surface-container-high text-primary">{{ seg.text }}</code>
                } @else if (seg.kind === 'bold') {
                  <strong class="font-bold">{{ seg.text }}</strong>
                } @else {
                  <span>{{ seg.text }}</span>
                }
              }
            </blockquote>
          }
          @case ('paragraph') {
            <p class="font-body-sm text-sm text-on-surface">
              @for (seg of block.segments; track $index) {
                @if (seg.kind === 'code') {
                  <code class="font-label-code-sm text-xs px-1.5 py-0.5 rounded bg-surface-container-high text-primary">{{ seg.text }}</code>
                } @else if (seg.kind === 'bold') {
                  <strong class="font-bold text-on-surface">{{ seg.text }}</strong>
                } @else {
                  <span>{{ seg.text }}</span>
                }
              }
            </p>
          }
          @case ('ul') {
            <ul class="list-disc pl-5 flex flex-col gap-1.5 font-body-sm text-sm text-on-surface">
              @for (item of block.items; track $index) {
                <li>
                  @for (seg of item; track $index) {
                    @if (seg.kind === 'code') {
                      <code class="font-label-code-sm text-xs px-1.5 py-0.5 rounded bg-surface-container-high text-primary">{{ seg.text }}</code>
                    } @else if (seg.kind === 'bold') {
                      <strong class="font-bold">{{ seg.text }}</strong>
                    } @else {
                      <span>{{ seg.text }}</span>
                    }
                  }
                </li>
              }
            </ul>
          }
          @case ('ol') {
            <ol class="list-decimal pl-5 flex flex-col gap-1.5 font-body-sm text-sm text-on-surface">
              @for (item of block.items; track $index) {
                <li>
                  @for (seg of item; track $index) {
                    @if (seg.kind === 'code') {
                      <code class="font-label-code-sm text-xs px-1.5 py-0.5 rounded bg-surface-container-high text-primary">{{ seg.text }}</code>
                    } @else if (seg.kind === 'bold') {
                      <strong class="font-bold">{{ seg.text }}</strong>
                    } @else {
                      <span>{{ seg.text }}</span>
                    }
                  }
                </li>
              }
            </ol>
          }
          @case ('code') {
            <pre class="rounded-xl bg-surface-container-low border border-outline-variant/30 p-3.5 overflow-x-auto font-label-code-sm text-xs text-on-surface whitespace-pre">{{ block.content }}</pre>
          }
          @case ('table') {
            <div class="overflow-x-auto rounded-xl border border-outline-variant/30">
              <table class="w-full text-left border-collapse font-body-sm text-xs">
                <thead class="bg-surface-container-low">
                  <tr>
                    @for (cell of block.headers; track $index) {
                      <th class="px-3 py-2 font-label-ui font-bold text-on-surface border-b border-outline-variant/30">
                        @for (seg of cell; track $index) {
                          @if (seg.kind === 'code') {
                            <code class="font-label-code-sm text-primary">{{ seg.text }}</code>
                          } @else {
                            <span>{{ seg.text }}</span>
                          }
                        }
                      </th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (row of block.rows; track $index) {
                    <tr class="border-b border-outline-variant/15 last:border-b-0">
                      @for (cell of row; track $index) {
                        <td class="px-3 py-2 text-on-surface-variant">
                          @for (seg of cell; track $index) {
                            @if (seg.kind === 'code') {
                              <code class="font-label-code-sm text-primary bg-surface-container-high px-1 rounded">{{ seg.text }}</code>
                            } @else if (seg.kind === 'bold') {
                              <strong class="font-bold text-on-surface">{{ seg.text }}</strong>
                            } @else {
                              <span>{{ seg.text }}</span>
                            }
                          }
                        </td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        }
      }
    </div>
  `,
})
export class TheoryMarkdownComponent {
  private readonly rawText = signal('');

  @Input({ required: true })
  set markdown(value: string) {
    this.rawText.set(value || '');
  }

  readonly blocks = computed<MarkdownBlock[]>(() => this.parseMarkdown(this.rawText()));

  private parseInline(text: string): InlineSegment[] {
    const segments: InlineSegment[] = [];
    const regex = /(`[^`]+`|\*\*[^*]+\*\*)/g;
    let lastIdx = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIdx) {
        segments.push({ text: text.slice(lastIdx, match.index), kind: 'text' });
      }
      const token = match[0];
      if (token.startsWith('`')) {
        segments.push({ text: token.slice(1, -1), kind: 'code' });
      } else if (token.startsWith('**')) {
        segments.push({ text: token.slice(2, -2), kind: 'bold' });
      }
      lastIdx = regex.lastIndex;
    }
    if (lastIdx < text.length) {
      segments.push({ text: text.slice(lastIdx), kind: 'text' });
    }
    return segments.length ? segments : [{ text, kind: 'text' }];
  }

  private parseMarkdown(md: string): MarkdownBlock[] {
    const lines = md.split(/\r?\n/);
    const blocks: MarkdownBlock[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      if (trimmed.startsWith('```')) {
        const lang = trimmed.slice(3).trim();
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        i++;
        blocks.push({ kind: 'code', lang, content: codeLines.join('\n') });
        continue;
      }

      if (trimmed.startsWith('### ')) {
        blocks.push({ kind: 'h3', segments: this.parseInline(trimmed.slice(4)) });
        i++;
        continue;
      }
      if (trimmed.startsWith('## ')) {
        blocks.push({ kind: 'h2', segments: this.parseInline(trimmed.slice(3)) });
        i++;
        continue;
      }
      if (trimmed.startsWith('# ')) {
        blocks.push({ kind: 'h1', segments: this.parseInline(trimmed.slice(2)) });
        i++;
        continue;
      }

      if (trimmed.startsWith('> ')) {
        const quoteLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith('> ')) {
          quoteLines.push(lines[i].trim().slice(2));
          i++;
        }
        blocks.push({ kind: 'quote', segments: this.parseInline(quoteLines.join(' ')) });
        continue;
      }

      if (trimmed.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|---')) {
        const parseRow = (r: string) =>
          r
            .trim()
            .replace(/^\|/, '')
            .replace(/\|$/, '')
            .split('|')
            .map((cell) => this.parseInline(cell.trim()));
        const headers = parseRow(trimmed);
        i += 2;
        const rows: InlineSegment[][][] = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          rows.push(parseRow(lines[i]));
          i++;
        }
        blocks.push({ kind: 'table', headers, rows });
        continue;
      }

      if (/^[-*]\s+/.test(trimmed)) {
        const items: InlineSegment[][] = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          items.push(this.parseInline(lines[i].trim().replace(/^[-*]\s+/, '')));
          i++;
        }
        blocks.push({ kind: 'ul', items });
        continue;
      }

      if (/^\d+\.\s+/.test(trimmed)) {
        const items: InlineSegment[][] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(this.parseInline(lines[i].trim().replace(/^\d+\.\s+/, '')));
          i++;
        }
        blocks.push({ kind: 'ol', items });
        continue;
      }

      const paraLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !lines[i].trim().startsWith('#') &&
        !lines[i].trim().startsWith('```') &&
        !lines[i].trim().startsWith('> ') &&
        !/^[-*]\s+/.test(lines[i].trim()) &&
        !/^\d+\.\s+/.test(lines[i].trim())
      ) {
        paraLines.push(lines[i].trim());
        i++;
      }
      blocks.push({ kind: 'paragraph', segments: this.parseInline(paraLines.join(' ')) });
    }

    return blocks;
  }
}
