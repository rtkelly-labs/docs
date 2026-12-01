'use client';

import { Button, cn } from '@rtkelly13/design-system';
import { type KeyboardEvent, useEffect, useMemo, useState } from 'react';
import { type Frame, resolveFrames } from '@/lib/widgets/frames';
import type { WidgetSpec } from '@/lib/widgets/spec';
import { DIAGRAMS } from './registry';

/** The step in the URL is 1-based: `?byte-range-query=2` is the second step. */
function stepFromUrl(id: string, total: number): number {
  const value = Number(new URLSearchParams(window.location.search).get(id));
  return Number.isInteger(value) && value >= 1 && value <= total
    ? value - 1
    : 0;
}

function writeStepToUrl(id: string, index: number) {
  const url = new URL(window.location.href);
  if (index === 0) {
    url.searchParams.delete(id);
  } else {
    url.searchParams.set(id, String(index + 1));
  }
  window.history.replaceState(window.history.state, '', url);
}

function CodeFrame({ frame, language }: { frame: Frame; language: string }) {
  return (
    <div className="docs-codeblock !my-0">
      <div className="docs-codeblock-bar">
        <span className="docs-codeblock-lang">{language}</span>
      </div>
      <div className="docs-codeblock-body">
        <pre>
          <code>
            {frame.lines.map((line) => (
              <span
                key={line.id}
                className={cn(
                  'block motion-safe:transition-opacity motion-safe:duration-300',
                  !line.focused && 'opacity-40',
                  line.appeared &&
                    'bg-[var(--ds-surface-subtle)] outline outline-1 outline-[var(--ds-accent-primary)]',
                )}
              >
                {line.segments.map((segment, i) => (
                  <span
                    key={i}
                    className={cn(
                      'motion-safe:transition-colors motion-safe:duration-300',
                      segment.changed &&
                        'bg-[var(--ds-surface-subtle)] text-[var(--ds-accent-primary)] outline outline-1 outline-[var(--ds-accent-primary)]',
                    )}
                  >
                    {segment.text}
                  </span>
                ))}
                {line.segments.length === 0 && '\n'}
              </span>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
}

/**
 * Steps through a widget spec. The first step renders on the server, so the
 * static page shows real content before any script runs; the URL keeps the
 * step, so a link can point at one.
 */
export function WidgetPlayer({ spec }: { spec: WidgetSpec }) {
  const frames = useMemo(() => resolveFrames(spec), [spec]);
  const [index, setIndex] = useState(0);
  const total = frames.length;
  const frame = frames[index];
  const Diagram = spec.diagram ? DIAGRAMS[spec.diagram.component] : undefined;

  useEffect(() => {
    setIndex(stepFromUrl(spec.id, total));
  }, [spec.id, total]);

  const go = (next: number) => {
    const clamped = Math.min(Math.max(next, 0), total - 1);
    setIndex(clamped);
    writeStepToUrl(spec.id, clamped);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      go(index + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      go(index - 1);
    }
  };

  return (
    <section
      id={`widget-${spec.id}`}
      aria-roledescription="walkthrough"
      aria-label={spec.title}
      // A focusable region so the arrow keys work once a reader is inside it.
      // biome-ignore lint/a11y/noNoninteractiveTabindex: see above
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="not-prose my-6 border-2 border-[var(--ds-border-strong)] bg-[var(--ds-surface-base)] p-4 space-y-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ds-accent-primary)]"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="m-0 text-base font-bold">{spec.title}</h4>
        <span className="font-mono text-xs text-[var(--ds-text-muted)]">
          STEP {index + 1} OF {total}
        </span>
      </header>

      <div aria-live="polite">
        <p className="m-0 font-bold">{frame.label}</p>
        {frame.caption && (
          <p className="m-0 mt-1 text-sm text-[var(--ds-text-secondary)]">
            {frame.caption}
          </p>
        )}
      </div>

      <CodeFrame frame={frame} language={spec.language} />

      {Diagram && <Diagram nodes={frame.nodes} />}

      <nav className="flex items-center gap-2" aria-label="Walkthrough steps">
        <Button
          size="sm"
          variant="default"
          onClick={() => go(index - 1)}
          disabled={index === 0}
        >
          ← PREV
        </Button>
        <Button
          size="sm"
          variant="default"
          onClick={() => go(index + 1)}
          disabled={index === total - 1}
        >
          NEXT →
        </Button>
        <span className="ml-auto text-xs text-[var(--ds-text-muted)]">
          ← → keys step through
        </span>
      </nav>
    </section>
  );
}
