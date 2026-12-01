import { Lexer } from 'marked';

/**
 * Widget blocks in a Markdown page:
 *
 *     <!-- widget: byte-range-query -->
 *     ...generated plain-Markdown walkthrough...
 *     <!-- /widget -->
 *
 * The portal replaces the whole block with the interactive player. Everywhere
 * else (GitHub, the agent-facing Markdown) the walkthrough between the markers
 * is what the reader sees. Markers are found on the Markdown lexer's block
 * tokens, so a marker shown inside a code fence is text, not a widget.
 */

export type PageSegment =
  | { kind: 'markdown'; markdown: string }
  | {
      kind: 'widget';
      id: string;
      fallback: string;
      /** The marker tokens as written, so a rewrite keeps the page's spacing. */
      openRaw: string;
      closeRaw: string;
    };

const OPEN = /^<!--\s*widget:\s*(\S+)\s*-->$/;
const CLOSE = /^<!--\s*\/widget\s*-->$/;

export class WidgetBlockError extends Error {
  constructor(source: string, message: string) {
    super(`${source}: ${message}`);
    this.name = 'WidgetBlockError';
  }
}

export function openMarker(id: string): string {
  return `<!-- widget: ${id} -->`;
}

export const CLOSE_MARKER = '<!-- /widget -->';

interface Marker {
  /** Index of the marker in the page's block tokens. */
  index: number;
  /** Set on an opening marker. */
  id?: string;
}

export function splitWidgetBlocks(
  markdown: string,
  source: string,
): PageSegment[] {
  const tokens = new Lexer({ gfm: true }).lex(markdown);
  const markers = tokens.flatMap((token, index): Marker[] => {
    const text = token.type === 'html' ? token.raw.trim() : '';
    const opened = OPEN.exec(text);
    if (opened) {
      return [{ index, id: opened[1] }];
    }
    return CLOSE.test(text) ? [{ index }] : [];
  });

  // Markers must alternate open, close, open, close...
  markers.forEach((marker, i) => {
    const expectOpen = i % 2 === 0;
    if (expectOpen && marker.id === undefined) {
      throw new WidgetBlockError(
        source,
        `${CLOSE_MARKER} has no matching <!-- widget: id --> before it`,
      );
    }
    if (!expectOpen && marker.id !== undefined) {
      throw new WidgetBlockError(
        source,
        `widget ${JSON.stringify(marker.id)} opens inside widget ${JSON.stringify(markers[i - 1].id)}; close it with ${CLOSE_MARKER} first`,
      );
    }
  });
  if (markers.length % 2 === 1) {
    throw new WidgetBlockError(
      source,
      `widget ${JSON.stringify(markers[markers.length - 1].id)} is never closed; end it with ${CLOSE_MARKER}`,
    );
  }

  const raw = (from: number, to: number) =>
    tokens
      .slice(from, to)
      .map((t) => t.raw)
      .join('');
  const text = (from: number, to: number): PageSegment[] =>
    from < to ? [{ kind: 'markdown', markdown: raw(from, to) }] : [];

  const pairs = markers.flatMap((open, i) =>
    i % 2 === 0 ? [{ open, close: markers[i + 1] }] : [],
  );
  return [
    ...pairs.flatMap(({ open, close }, i): PageSegment[] => [
      ...text(i === 0 ? 0 : pairs[i - 1].close.index + 1, open.index),
      {
        kind: 'widget',
        id: open.id as string,
        fallback: raw(open.index + 1, close.index).trim(),
        openRaw: tokens[open.index].raw,
        closeRaw: tokens[close.index].raw,
      },
    ]),
    ...text(
      pairs.length === 0 ? 0 : pairs[pairs.length - 1].close.index + 1,
      tokens.length,
    ),
  ];
}

export function widgetIds(segments: PageSegment[]): string[] {
  return segments.flatMap((s) => (s.kind === 'widget' ? [s.id] : []));
}

/** Rewrites every widget block's walkthrough, leaving the rest of the page byte for byte. */
export function rewriteFallbacks(
  markdown: string,
  source: string,
  fallbackFor: (id: string) => string,
): string {
  return splitWidgetBlocks(markdown, source)
    .map((segment) =>
      segment.kind === 'markdown'
        ? segment.markdown
        : `${segment.openRaw.trimEnd()}\n\n${fallbackFor(segment.id)}\n\n${segment.closeRaw}`,
    )
    .join('');
}
