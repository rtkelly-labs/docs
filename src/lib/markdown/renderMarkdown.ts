import { Marked, type Token, type Tokens } from 'marked';
import { parseFenceInfo, type Verification } from './fenceInfo';
import { slugify } from './slug';

export interface RenderContext {
  /** Portal project id, used for in-portal links. */
  projectId?: string;
  /** `https://github.com/owner/repo` for "excerpt of" links. */
  githubUrl?: string;
  /** Git ref the docs were ingested from. */
  sourceRef?: string;
  /** Slug of the doc whose table rows carry `#pmNNNN` anchors (error codes). */
  errorsDoc?: string;
  /** Highlighted `<pre>` for a block, or undefined to render it plain. */
  highlight?: (code: string, lang: string) => string | undefined;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Link to an error code's row in the errors doc, when the project has one. */
function codeHtml(code: string, ctx: RenderContext): string {
  if (!ctx.projectId || !ctx.errorsDoc) {
    return `<span class="pm-code">${code}</span>`;
  }
  return `<a class="pm-code" href="/${ctx.projectId}/guides/${ctx.errorsDoc}/#${code.toLowerCase()}">${code}</a>`;
}

function badgeHtml(v: Verification, ctx: RenderContext): string {
  switch (v.kind) {
    case 'passes':
      return '<span class="pm-badge pm-badge-pass">verified · passes</span>';
    case 'fails':
      return `<span class="pm-badge pm-badge-fail">verified · fails${
        v.codes.length
          ? ` ${v.codes.map((c) => codeHtml(c, ctx)).join(' ')}`
          : ''
      }</span>`;
    case 'refuses':
      return `<span class="pm-badge pm-badge-refuse">refuses ${v.codes
        .map((c) => codeHtml(c, ctx))
        .join(' ')}</span>`;
    case 'excerpt': {
      const label = `excerpt of ${escapeHtml(v.path)}`;
      if (!ctx.githubUrl) {
        return `<span class="pm-badge pm-badge-excerpt">${label}</span>`;
      }
      const href = `${ctx.githubUrl}/blob/${encodeURIComponent(
        ctx.sourceRef ?? 'main',
      ).replace(
        /%2F/g,
        '/',
      )}/${v.path.split('/').map(encodeURIComponent).join('/')}`;
      return `<a class="pm-badge pm-badge-excerpt" href="${escapeHtml(
        href,
      )}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    }
    case 'unknown':
      return `<span class="pm-badge pm-badge-unknown">${escapeHtml(v.words)}</span>`;
    case 'none':
      return '';
  }
}

/** A code block with the `text` output block that followed it, if any. */
type CodeWithOutput = Tokens.Code & { output?: string };

const isOutput = (token: Token): boolean =>
  token.type === 'code' && parseFenceInfo(token.lang).lang === 'text';

/**
 * Attaches each `text` block that directly follows another code block to it as
 * that block's output, so it renders inside the block rather than as a block
 * of its own. Walks nested token lists (list items, blockquotes).
 */
export function attachOutputs(tokens: Token[]): Token[] {
  const out: Token[] = [];
  for (const token of tokens) {
    const nested = token as { tokens?: Token[]; items?: Token[] };
    if (nested.tokens) nested.tokens = attachOutputs(nested.tokens);
    if (nested.items) nested.items = attachOutputs(nested.items);

    let prev = out.length - 1;
    while (prev >= 0 && out[prev].type === 'space') prev--;
    const target = out[prev] as CodeWithOutput | undefined;
    if (
      isOutput(token) &&
      target?.type === 'code' &&
      !isOutput(target) &&
      target.output === undefined
    ) {
      target.output = (token as Tokens.Code).text;
      out.length = prev + 1;
      continue;
    }
    out.push(token);
  }
  return out;
}

function outputHtml(text: string): string {
  return `<div class="pm-output" aria-label="output"><pre><code>${escapeHtml(
    text,
  )}</code></pre></div>`;
}

function codeBlockHtml(token: CodeWithOutput, ctx: RenderContext): string {
  const { lang, verification } = parseFenceInfo(token.lang);
  if (lang === 'text') {
    // Output with no block above it: muted, on its own.
    return `<figure class="pm-output pm-output-standalone">${outputHtml(token.text)}</figure>`;
  }
  const badge = badgeHtml(verification, ctx);
  const body =
    (lang && ctx.highlight?.(token.text, lang)) ||
    `<pre><code${
      lang ? ` class="language-${escapeHtml(lang)}"` : ''
    }>${escapeHtml(token.text)}</code></pre>`;
  const bar =
    lang || badge
      ? `<div class="docs-codeblock-bar"><span class="docs-codeblock-lang">${escapeHtml(
          lang,
        )}</span>${badge}</div>`
      : '';
  return `<figure class="docs-codeblock pm-block" data-lang="${escapeHtml(lang)}" data-verification="${verification.kind}">${bar}<div class="docs-codeblock-body">${body}</div>${
    token.output === undefined ? '' : outputHtml(token.output)
  }</figure>`;
}

const ERROR_CODE = /^PM\d{4}$/;

export function renderMarkdown(markdown: string, ctx: RenderContext): string {
  const marked = new Marked({ gfm: true, breaks: false, async: false });
  const rowIds = new Set<string>();
  marked.use({
    renderer: {
      code(token) {
        return codeBlockHtml(token, ctx);
      },
      heading({ tokens, depth, text }) {
        const id = slugify(text);
        return `<h${depth} id="${escapeHtml(id)}">${this.parser.parseInline(
          tokens,
        )}</h${depth}>\n`;
      },
      tablerow({ text }) {
        // A row whose first cell is an error code is that code's anchor
        // (`#pm0527`), so refusal badges can link straight to it.
        const first = text.match(/^\s*<td[^>]*>([^<]*)<\/td>/)?.[1]?.trim();
        if (first && ERROR_CODE.test(first)) {
          const id = first.toLowerCase();
          if (!rowIds.has(id)) {
            rowIds.add(id);
            return `<tr id="${id}" class="pm-code-row">\n${text}</tr>\n`;
          }
        }
        return `<tr>\n${text}</tr>\n`;
      },
    },
  });
  return marked.parser(attachOutputs(marked.lexer(markdown)));
}
