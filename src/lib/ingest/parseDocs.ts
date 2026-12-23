import { collectHeadings, type HeadingItem } from '../markdown';
import type { WidgetSpec } from '../widgets/spec';

export interface ParsedDoc {
  slug: string;
  projectId: string;
  title: string;
  category:
    | 'Guides'
    | 'Reference'
    | 'Internals & Engineering Spikes'
    | 'General';
  order: number;
  headings: HeadingItem[];
  rawMarkdown: string;
  readingMinutes: number;
  /** Specs for the page's widget blocks, keyed by id. */
  widgets?: Record<string, WidgetSpec>;
}

export function parseDoc(
  content: string,
  fileName: string,
  projectId: string,
  tierMap?: Record<
    string,
    'Guides' | 'Reference' | 'Internals & Engineering Spikes'
  >,
  widgets: Record<string, WidgetSpec> = {},
): ParsedDoc {
  const baseSlug = fileName.replace(/\.md$/, '');
  const lines = content.split(/\r?\n/);

  let title = baseSlug;

  for (const line of lines) {
    const h1Match = line.match(/^#\s+(.+)$/);
    if (h1Match && title === baseSlug) {
      title = h1Match[1].trim();
    }
  }

  // Rewrite markdown relative links to portal routes
  const normalizedMarkdown = content
    .replace(
      /\[([^\]]+)\]\(\.\/api\/LEDGER\.md\)/g,
      `[$1](/${projectId}/ledger)`,
    )
    .replace(
      /\[([^\]]+)\]\(\.\/callgraph(?:-generated)?\.md\)/g,
      `[$1](/${projectId}/architecture)`,
    )
    .replace(
      /\[([^\]]+)\]\(\.\/([0-9A-Za-z_-]+)\.md\)/g,
      `[$1](/${projectId}/guides/$2)`,
    );

  let category: ParsedDoc['category'] = 'General';
  if (tierMap?.[fileName]) {
    category = tierMap[fileName];
  } else {
    // Default tier heuristics based on doc prefixes in Parquet.SG
    const num = parseInt(baseSlug.split('-')[0], 10);
    if (!Number.isNaN(num)) {
      if ([1, 2, 10, 15, 19].includes(num) || baseSlug === 'BENCHMARKS') {
        category = 'Guides';
      } else if ([7, 13, 14, 16, 17, 18, 20].includes(num)) {
        category = 'Reference';
      } else {
        category = 'Internals & Engineering Spikes';
      }
    }
  }

  const wordCount = content.split(/\s+/).length;
  const readingMinutes = Math.max(1, Math.round(wordCount / 200));

  const orderMatch = baseSlug.match(/^(\d+)/);
  const order = orderMatch ? parseInt(orderMatch[1], 10) : 99;

  return {
    slug: baseSlug,
    projectId,
    title,
    category,
    order,
    headings: collectHeadings(
      normalizedMarkdown,
      new Set(Object.keys(widgets)),
    ),
    rawMarkdown: normalizedMarkdown,
    readingMinutes,
    ...(Object.keys(widgets).length > 0 ? { widgets } : {}),
  };
}
