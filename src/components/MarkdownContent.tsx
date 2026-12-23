import { HeadingIds, renderMarkdown } from '@/lib/markdown';
import { referenceDefinitions, splitWidgetBlocks } from '@/lib/widgets/blocks';
import type { WidgetSpec } from '@/lib/widgets/spec';
import { WidgetPlayer } from './widgets/WidgetPlayer';

interface MarkdownContentProps {
  content: string;
  /** Specs for the page's widget blocks; a block without one shows its walkthrough. */
  widgets?: Record<string, WidgetSpec>;
}

export function MarkdownContent({
  content,
  widgets = {},
}: MarkdownContentProps) {
  const segments = splitWidgetBlocks(content, 'page');
  if (segments.length === 1 && segments[0].kind === 'markdown') {
    return (
      <div
        className="prose-ladder space-y-4"
        dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
      />
    );
  }

  // Each segment renders alone; give each the page's link definitions, first
  // because the first definition of a name wins.
  const definitions = referenceDefinitions(content);
  const ids = new HeadingIds();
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
            dangerouslySetInnerHTML={{
              __html: renderMarkdown(`${definitions}\n\n${markdown}`, ids),
            }}
          />
        );
      })}
    </div>
  );
}
