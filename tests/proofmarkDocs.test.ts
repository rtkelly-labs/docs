import fs from 'node:fs';
import path from 'node:path';
import { Lexer, type Token, type Tokens } from 'marked';
import { describe, expect, it } from 'vitest';
import { getProject } from '../src/config/projects';
import { parseFenceInfo } from '../src/lib/markdown/fenceInfo';
import { renderMarkdown } from '../src/lib/markdown/renderMarkdown';

/** Checks over the ingested Proofmark docs that the renderer relies on. */
const project = getProject('proofmark')!;
const dir = path.join(process.cwd(), 'src/data/proofmark/docs');
const docs: {
  slug: string;
  rawMarkdown: string;
  headings: { id: string }[];
}[] = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf-8')));

function fences(tokens: Token[], out: Tokens.Code[] = []): Tokens.Code[] {
  for (const token of tokens) {
    if (token.type === 'code') out.push(token as Tokens.Code);
    const nested =
      (token as { tokens?: Token[] }).tokens ??
      (token as { items?: Token[] }).items;
    if (nested) fences(nested, out);
  }
  return out;
}

const ctx = {
  projectId: project.id,
  errorsDoc: project.errorsDoc,
  githubUrl: project.githubUrl,
};

describe('ingested Proofmark docs', () => {
  it('have docs to check', () => {
    expect(docs.length).toBeGreaterThan(0);
  });

  it('use only info strings the badges understand', () => {
    const unknown = docs.flatMap((d) =>
      fences(Lexer.lex(d.rawMarkdown, { gfm: true }))
        .filter((t) => parseFenceInfo(t.lang).verification.kind === 'unknown')
        .map((t) => `${d.slug}: ${t.lang}`),
    );
    expect(unknown).toEqual([]);
  });

  it('link every refused or failing code to a row of the errors doc', () => {
    const errors = docs.find((d) => d.slug === project.errorsDoc)!;
    const rows = renderMarkdown(errors.rawMarkdown, ctx);
    const missing = docs.flatMap((d) =>
      fences(Lexer.lex(d.rawMarkdown, { gfm: true })).flatMap((t) => {
        const v = parseFenceInfo(t.lang).verification;
        const codes = v.kind === 'refuses' || v.kind === 'fails' ? v.codes : [];
        return codes
          .filter((c) => !rows.includes(`<tr id="${c.toLowerCase()}"`))
          .map((c) => `${d.slug}: ${c}`);
      }),
    );
    expect(missing).toEqual([]);
  });

  it.each(docs.map((d) => [d.slug, d] as const))(
    '%s renders a heading id for every table-of-contents entry',
    (_slug, doc) => {
      const html = renderMarkdown(doc.rawMarkdown, ctx);
      const ids = new Set(
        [...html.matchAll(/<h[1-6] id="([^"]*)"/g)].map((m) => m[1]),
      );
      expect(
        doc.headings.map((h) => h.id).filter((id) => !ids.has(id)),
      ).toEqual([]);
    },
  );
});
