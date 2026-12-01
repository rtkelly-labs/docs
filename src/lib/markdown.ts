import { Marked } from 'marked';
import { headingId } from './ingest/parseDocs';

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

const ALERT =
  /^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*([\s\S]*?)(?=(?:\n[^\n>]|\n*$))/gm;

/** Renders a page's Markdown, with GitHub alerts (`> [!NOTE]`) as callouts. */
export function renderMarkdown(content: string): string {
  const preprocessed = content.replace(
    ALERT,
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
