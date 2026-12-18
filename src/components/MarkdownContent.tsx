import { Prose } from '@/components/ClientDesignSystem';
import { getHighlighter, highlightToHtml } from '@/lib/markdown/highlight';
import {
  type RenderContext,
  renderMarkdown,
} from '@/lib/markdown/renderMarkdown';

interface MarkdownContentProps {
  content: string;
  context?: RenderContext;
}

export async function MarkdownContent({
  content,
  context = {},
}: MarkdownContentProps) {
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

  const highlighter = await getHighlighter(context.projectId);
  const html = renderMarkdown(preprocessed, {
    highlight: (code, lang) => highlightToHtml(highlighter, code, lang),
    ...context,
  });

  return (
    <Prose>
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </Prose>
  );
}
