import { Marked } from 'marked';
import { headingId } from '@/lib/ingest/parseDocs';
import { splitWidgetBlocks } from '@/lib/widgets/blocks';
import type { WidgetSpec } from '@/lib/widgets/spec';
import { WidgetPlayer } from './widgets/WidgetPlayer';

interface MarkdownContentProps {
  content: string;
  /** Specs for the page's widget blocks; a block without one shows its walkthrough. */
  widgets?: Record<string, WidgetSpec>;
}

/** Stamps each heading with the id the table of contents links to. */
const marked = new Marked(
  { gfm: true, breaks: false, async: false },
  {
    renderer: {
      heading({ tokens, depth, text }) {
        const html = this.parser.parseInline(tokens);
        return `<h${depth} id="${headingId(text)}">${html}</h${depth}>\n`;
      },
    },
  },
);

function renderMarkdown(content: string): string {
  // Pre-process GitHub alerts: > [!NOTE], > [!TIP], > [!IMPORTANT], > [!WARNING], > [!CAUTION]
  const preprocessed = content.replace(
    /^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*([\s\S]*?)(?=(?:\n[^\n>]|\n*$))/gm,
    (_match, alertType, alertBody) => {
      const type = alertType.toLowerCase();
      return `<div class="docs-callout docs-callout-${type} border-l-4 p-4 my-4 bg-[var(--ds-surface-subtle)] border-[var(--ds-border-strong)]">
  <div class="font-mono text-xs font-bold uppercase mb-1 tracking-wider">[ ${alertType} ]</div>
  <div class="text-sm">${alertBody.replace(/^>\s*/gm, '')}</div>
</div>`;
    },
  );
  return marked.parse(preprocessed) as string;
}

export function MarkdownContent({
  content,
  widgets = {},
}: MarkdownContentProps) {
  const segments = splitWidgetBlocks(content, 'page');

  return (
    <div className="prose-ladder space-y-4">
      {segments.map((segment, i) => {
        const spec =
          segment.kind === 'widget' ? widgets[segment.id] : undefined;
        if (spec) {
          return <WidgetPlayer key={`widget-${spec.id}`} spec={spec} />;
        }
        const markdown =
          segment.kind === 'widget' ? segment.fallback : segment.markdown;
        return (
          <div
            key={i}
            className="space-y-4"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(markdown) }}
          />
        );
      })}
    </div>
  );
}
