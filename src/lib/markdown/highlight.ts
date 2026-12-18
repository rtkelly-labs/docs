import fs from 'node:fs';
import path from 'node:path';
import {
  createHighlighterCore,
  type HighlighterCore,
  type LanguageRegistration,
  type ThemeRegistrationRaw,
} from 'shiki/core';
import { createOnigurumaEngine } from 'shiki/engine/oniguruma';

/**
 * Code highlighting for docs pages, server-side at render time.
 *
 * Only the languages listed here are loaded: no bundle, so a project's own
 * grammar (Proofmark's `gherkin`, which embeds `source.claims`) can never be
 * shadowed by a stock grammar of the same name. A project's grammars come from
 * its checkout via the ingest (`src/data/<id>/grammars/<lang>.tmLanguage.json`).
 */
const STOCK_LANGS = {
  csharp: () => import('shiki/langs/csharp.mjs'),
  xml: () => import('shiki/langs/xml.mjs'),
  json: () => import('shiki/langs/json.mjs'),
  bash: () => import('shiki/langs/bash.mjs'),
  yaml: () => import('shiki/langs/yaml.mjs'),
} as const;

/**
 * Colours are CSS variables (set in globals.css from the design system's
 * tokens) so highlighting follows the theme ladder instead of fixing a palette.
 */
const v = (name: string) => `var(--hl-${name})`;
export const PORTAL_THEME: ThemeRegistrationRaw = {
  name: 'portal',
  type: 'dark',
  settings: [
    { settings: { foreground: v('fg'), background: 'transparent' } },
    { scope: ['comment'], settings: { foreground: v('comment') } },
    {
      scope: ['comment.line.number-sign.mark', 'constant.numeric.code'],
      settings: { foreground: v('mark') },
    },
    {
      scope: ['string', 'storage.type.string'],
      settings: { foreground: v('string') },
    },
    {
      scope: ['constant', 'constant.character.escape'],
      settings: { foreground: v('constant') },
    },
    {
      scope: ['keyword', 'storage.type.function', 'storage'],
      settings: { foreground: v('keyword') },
    },
    {
      scope: [
        'keyword.operator.arrow',
        'keyword.control.throws',
        'keyword.control.runs',
      ],
      settings: { foreground: v('arrow') },
    },
    {
      scope: ['entity.name.function', 'support.function'],
      settings: { foreground: v('function') },
    },
    {
      scope: [
        'entity.name.type',
        'entity.name.namespace',
        'entity.name.tag',
        'entity.name.section',
      ],
      settings: { foreground: v('type') },
    },
    {
      scope: ['variable.parameter', 'variable.other.definition'],
      settings: { foreground: v('param') },
    },
    { scope: ['invalid'], settings: { foreground: v('invalid') } },
    { scope: ['punctuation'], settings: { foreground: v('punct') } },
  ],
};

export function grammarsDir(projectId: string): string {
  return path.join(process.cwd(), 'src/data', projectId, 'grammars');
}

/** The project's own grammars, each renamed to the fence language it serves. */
export function loadProjectGrammars(projectId: string): LanguageRegistration[] {
  const dir = grammarsDir(projectId);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.tmLanguage.json'))
    .map((f) => {
      const grammar = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf-8'));
      return { ...grammar, name: f.replace(/\.tmLanguage\.json$/, '') };
    });
}

const cache = new Map<string, Promise<HighlighterCore>>();

export function getHighlighter(projectId = ''): Promise<HighlighterCore> {
  let highlighter = cache.get(projectId);
  if (!highlighter) {
    highlighter = (async () => {
      const stock = await Promise.all(
        Object.values(STOCK_LANGS).map(async (load) => (await load()).default),
      );
      return createHighlighterCore({
        engine: createOnigurumaEngine(import('shiki/wasm')),
        themes: [PORTAL_THEME],
        langs: [...stock, ...(projectId ? loadProjectGrammars(projectId) : [])],
      });
    })();
    cache.set(projectId, highlighter);
  }
  return highlighter;
}

/** Highlighted `<pre>` for `lang`, or undefined when no grammar serves it. */
export function highlightToHtml(
  highlighter: HighlighterCore,
  code: string,
  lang: string,
): string | undefined {
  if (!highlighter.getLoadedLanguages().includes(lang)) return undefined;
  return highlighter.codeToHtml(code, { lang, theme: 'portal' });
}
