/**
 * A fenced block's info string: the first word is its language, the rest says
 * how the block is verified (Proofmark's docs convention):
 *
 *   ```claims                      verified · passes
 *   ```claims fails                verified · fails
 *   ```claims refuses PM0527       refuses PM0527 (one link per code)
 *   ```xml from tests/a/b.csproj   excerpt of tests/a/b.csproj
 */
export type Verification =
  | { kind: 'passes' }
  | { kind: 'fails'; codes: string[] }
  | { kind: 'refuses'; codes: string[] }
  | { kind: 'excerpt'; path: string }
  | { kind: 'none' }
  | { kind: 'unknown'; words: string };

export interface FenceInfo {
  lang: string;
  verification: Verification;
}

/** Languages whose bare fences are verified by the docs build. */
const VERIFIED_LANGS = new Set([
  'claims',
  'gherkin',
  'csharp',
  'xml',
  'json',
  'bash',
  'yaml',
]);

const CODE = /^PM\d{4}$/;

export function parseFenceInfo(
  info: string | undefined,
  verifiedLangs: ReadonlySet<string> = VERIFIED_LANGS,
): FenceInfo {
  const [lang = '', ...rest] = (info ?? '').trim().split(/\s+/);
  const [verb, ...args] = rest;

  if (!verb) {
    return {
      lang,
      verification: verifiedLangs.has(lang)
        ? { kind: 'passes' }
        : { kind: 'none' },
    };
  }
  if (verb === 'fails' && args.every((a) => CODE.test(a))) {
    return { lang, verification: { kind: 'fails', codes: args } };
  }
  if (
    verb === 'refuses' &&
    args.length > 0 &&
    args.every((a) => CODE.test(a))
  ) {
    return { lang, verification: { kind: 'refuses', codes: args } };
  }
  if (verb === 'from' && args.length === 1) {
    return { lang, verification: { kind: 'excerpt', path: args[0] } };
  }
  return { lang, verification: { kind: 'unknown', words: rest.join(' ') } };
}
