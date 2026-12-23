import { Lexer, Tokenizer, type Tokens } from 'marked';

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
  /** Offsets of the marker in the source text. */
  start: number;
  end: number;
  raw: string;
  /** Set on an opening marker. */
  id?: string;
}

/** Remembers the link reference definitions, which leave no token behind. */
class DefinitionRecorder extends Tokenizer {
  readonly raws: string[] = [];

  override def(src: string): Tokens.Def | undefined {
    const token = super.def(src);
    if (token) {
      this.raws.push(token.raw);
    }
    return token;
  }
}

/**
 * Where `raw` starts, reading on from `cursor`. Definitions the lexer dropped
 * are stepped over, so a match inside one (in a title, say) is not mistaken
 * for the token.
 */
function placeToken(
  text: string,
  raw: string,
  cursor: number,
  definitions: string[],
): number {
  let at = cursor;
  while (!text.startsWith(raw, at)) {
    const skipped = Math.max(
      0,
      ...definitions
        .filter((definition) => text.startsWith(definition, at))
        .map((definition) => definition.length),
    );
    if (skipped === 0) {
      return text.indexOf(raw, at);
    }
    at += skipped;
  }
  return at;
}

/**
 * Finds widget markers on the lexer's block tokens, then cuts the page's own
 * text at them. The text is never rebuilt from tokens: the lexer drops link
 * reference definitions, so a rebuild would lose them.
 */
export function splitWidgetBlocks(
  markdown: string,
  source: string,
): PageSegment[] {
  // The lexer normalises line endings; cut the same text it read.
  const text = markdown.replace(/\r\n?/g, '\n');
  const tokenizer = new DefinitionRecorder();
  const tokens = new Lexer({ gfm: true, tokenizer }).lex(text);
  const markers: Marker[] = [];
  tokens.reduce((cursor, token) => {
    const start = placeToken(text, token.raw, cursor, tokenizer.raws);
    if (start === -1) {
      throw new WidgetBlockError(
        source,
        'could not place a Markdown block in the page; this is a bug in the widget splitter',
      );
    }
    const body = token.type === 'html' ? token.raw.trim() : '';
    const opened = OPEN.exec(body);
    if (opened || CLOSE.test(body)) {
      markers.push({
        start,
        end: start + token.raw.length,
        raw: token.raw,
        ...(opened ? { id: opened[1] } : {}),
      });
    }
    return start + token.raw.length;
  }, 0);

  if (markers.length === 0) {
    return [{ kind: 'markdown', markdown }];
  }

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

  const between = (from: number, to: number): PageSegment[] =>
    from < to ? [{ kind: 'markdown', markdown: text.slice(from, to) }] : [];
  const pairs = markers.flatMap((open, i) =>
    i % 2 === 0 ? [{ open, close: markers[i + 1] }] : [],
  );
  return [
    ...pairs.flatMap(({ open, close }, i): PageSegment[] => [
      ...between(i === 0 ? 0 : pairs[i - 1].close.end, open.start),
      {
        kind: 'widget',
        id: open.id as string,
        fallback: text.slice(open.end, close.start).trim(),
        openRaw: open.raw,
        closeRaw: close.raw,
      },
    ]),
    ...between(pairs[pairs.length - 1].close.end, text.length),
  ];
}

/** Backslash-escapes what the lexer would otherwise unescape on a second read. */
function escapeWith(value: string, special: RegExp): string {
  return value.replace(special, '\\$&');
}

/**
 * The page's link reference definitions (`[name]: url`), one per line. Each
 * segment renders on its own, so a reference used in one segment and defined
 * in another resolves only if the definitions travel with every segment.
 */
export function referenceDefinitions(markdown: string): string {
  const { links } = new Lexer({ gfm: true }).lex(markdown);
  return Object.entries(links)
    .map(
      ([name, { href, title }]) =>
        `[${name}]: <${escapeWith(href, /\\/g)}>${title ? ` "${escapeWith(title, /[\\"]/g)}"` : ''}`,
    )
    .join('\n');
}

export function widgetIds(segments: PageSegment[]): string[] {
  return segments.flatMap((s) => (s.kind === 'widget' ? [s.id] : []));
}

/**
 * Rewrites every widget block's walkthrough and leaves the rest of the page
 * byte for byte, apart from CRLF line endings, which become LF.
 */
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
