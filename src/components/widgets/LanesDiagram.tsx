import { cn } from '@rtkelly13/design-system';
import type { LaneStatus } from '@/lib/widgets/spec';
import type { DiagramProps } from './registry';

const STATUS_CLASS: Record<LaneStatus, string> = {
  idle: 'border-[var(--ds-border-subtle)] text-[var(--ds-text-muted)]',
  active:
    'border-[var(--ds-accent-primary)] text-[var(--ds-accent-primary)] bg-[var(--ds-surface-subtle)]',
  done: 'border-[var(--ds-intent-success)] text-[var(--ds-intent-success)]',
  skipped:
    'border-dashed border-[var(--ds-border-subtle)] text-[var(--ds-text-muted)] line-through',
  failed:
    'border-[var(--ds-intent-danger)] text-[var(--ds-intent-danger)] bg-[var(--ds-surface-subtle)]',
};

/** Stages in a row, each showing its status in words as well as colour. */
export function LanesDiagram({ nodes }: DiagramProps) {
  return (
    <ol className="flex flex-wrap items-center gap-2 list-none p-0 m-0">
      {nodes.map((node, i) => (
        <li key={node.id} className="flex items-center gap-2">
          {i > 0 && (
            <span aria-hidden className="text-[var(--ds-text-muted)]">
              →
            </span>
          )}
          <span
            className={cn(
              'flex flex-col border-2 px-3 py-1.5 motion-safe:transition-colors motion-safe:duration-300',
              STATUS_CLASS[node.status],
              node.changed &&
                'ring-2 ring-[var(--ds-accent-primary)] ring-offset-1',
            )}
          >
            <span className="text-sm font-bold">{node.label}</span>
            <span className="font-mono text-xs uppercase">{node.status}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
