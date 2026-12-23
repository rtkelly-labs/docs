import { Lexer, Marked, type Token } from 'marked';
import { referenceDefinitions, splitWidgetBlocks } from './widgets/blocks';

export interface HeadingItem {
  id: string;
  text: string;
  level: number;
}

/** Heading source without its Markdown marks, for the anchor id. */
function headingText(raw: string): string {
  return raw
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#*_`[\]]/g, '')
    .trim();
}

/** Heading text as the reader sees it, from its parsed tokens: a link keeps only its label. */
function plainText(tokens: Token[]): string {
  return tokens
    .map((token) => {
      if (token.type === 'html') {
        return '';
      }
      if (token.type === 'br') {
        return ' ';
      }
      return 'tokens' in token && token.tokens
        ? plainText(token.tokens)
        : 'text' in token
          ? token.text
          : token.raw;
    })
    .join('');
}

/**
 * Gives each heading on one page its anchor id. A repeated heading gets `-1`,
 * `-2` and so on, so use one instance per page and feed it every heading in
 * page order.
 */
export class HeadingIds {
  private readonly used = new Set<string>();

  next(raw: string): string {
    const base = headingText(raw)
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-');
    let id = base;
    for (let n = 1; this.used.has(id); n++) {
      id = `${base}-${n}`;
    }
    this.used.add(id);
    return id;
  }
}

const OPTIONS = { gfm: true, breaks: false, async: false } as const;

const ALERT =
  /^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*([\s\S]*?)(?=(?:\n[^\n>]|\n*$))/gm;

/** GitHub alerts (`> [!NOTE]`) as callouts. */
function withCallouts(content: string): string {
  return content.replace(ALERT, (_match, alertType, alertBody) => {
    const type = alertType.toLowerCase();
    return `<div class="docs-callout docs-callout-${type} border-l-4 p-4 my-4 bg-[var(--ds-surface-subtle)] border-[var(--ds-border-strong)]">
  <div class="font-mono text-xs font-bold uppercase mb-1 tracking-wider">[ ${alertType} ]</div>
  <div class="text-sm">${alertBody.replace(/^>\s*/gm, '')}</div>
</div>`;
  });
}

/**
 * The page's level 2 and 3 headings, for the table of contents. It reads the
 * same parts in the same order as `MarkdownContent`, so the ids match. A widget
 * in `players` renders as a player, so the headings in its walkthrough aren't on
 * the page.
 */
export function collectHeadings(
  content: string,
  players: ReadonlySet<string> = new Set(),
): HeadingItem[] {
  const ids = new HeadingIds();
  const definitions = referenceDefinitions(content);
  return splitWidgetBlocks(content, 'page').flatMap((segment) => {
    if (segment.kind === 'widget' && players.has(segment.id)) {
      return [];
    }
    const markdown =
      segment.kind === 'widget' ? segment.fallback : segment.markdown;
    return headingsIn(`${definitions}\n\n${markdown}`, ids);
  });
}

function headingsIn(markdown: string, ids: HeadingIds): HeadingItem[] {
  const tokens = new Lexer(OPTIONS).lex(withCallouts(markdown));
  const topLevel = new Set(tokens);
  const headings: HeadingItem[] = [];
  new Marked().walkTokens(tokens, (token) => {
    if (token.type !== 'heading') {
      return;
    }
    const id = ids.next(token.text);
    if (topLevel.has(token) && (token.depth === 2 || token.depth === 3)) {
      headings.push({
        id,
        text: plainText(token.tokens ?? []).trim(),
        level: token.depth,
      });
    }
  });
  return headings;
}

/**
 * Renders a page's Markdown. A page rendered in parts passes the same `ids` to
 * each part, so heading ids stay unique across them.
 */
export function renderMarkdown(
  content: string,
  ids: HeadingIds = new HeadingIds(),
): string {
  const marked = new Marked(OPTIONS, {
    renderer: {
      heading({ tokens, depth, text }) {
        const html = this.parser.parseInline(tokens);
        return `<h${depth} id="${ids.next(text)}">${html}</h${depth}>\n`;
      },
    },
  });
  return marked.parse(withCallouts(content)) as string;
}
