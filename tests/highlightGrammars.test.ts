import fs from 'node:fs';
import path from 'node:path';
import { Lexer, type Token, type Tokens } from 'marked';
import { describe, expect, it } from 'vitest';
import { parseFenceInfo } from '../src/lib/markdown/fenceInfo';
import { getHighlighter } from '../src/lib/markdown/highlight';

/**
 * Every claims/gherkin block in the ingested Proofmark docs highlights with
 * Proofmark's own TextMate grammars, and no non-blank text is left with only
 * the grammar's root scope (text the grammar does not recognise).
 */
const PROJECT = 'proofmark';
const ROOT_SCOPES: Record<string, string> = {
  claims: 'source.claims',
  gherkin: 'source.gherkin.proofmark',
};

interface Block {
  doc: string;
  lang: string;
  code: string;
}

function codeTokens(tokens: Token[], out: Tokens.Code[] = []): Tokens.Code[] {
  for (const token of tokens) {
    if (token.type === 'code') out.push(token as Tokens.Code);
    const nested =
      (token as { tokens?: Token[]; items?: Token[] }).tokens ??
      (token as { items?: Token[] }).items;
    if (nested) codeTokens(nested, out);
  }
  return out;
}

function ingestedBlocks(): Block[] {
  const dir = path.join(process.cwd(), 'src/data', PROJECT, 'docs');
  const blocks: Block[] = [];
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const doc = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));
    for (const token of codeTokens(Lexer.lex(doc.rawMarkdown, { gfm: true }))) {
      const { lang } = parseFenceInfo(token.lang);
      if (lang in ROOT_SCOPES)
        blocks.push({ doc: doc.slug, lang, code: token.text });
    }
  }
  return blocks;
}

async function unscopedText(lang: string, code: string): Promise<string[]> {
  const highlighter = await getHighlighter(PROJECT);
  const lines = highlighter.codeToTokensBase(code, {
    lang,
    theme: 'portal',
    includeExplanation: true,
  });
  const unscoped: string[] = [];
  lines.forEach((line, i) => {
    for (const token of line) {
      for (const part of token.explanation ?? []) {
        if (!part.content.trim()) continue;
        const scopes = part.scopes.map((s) => s.scopeName);
        if (scopes.every((s) => s === ROOT_SCOPES[lang])) {
          unscoped.push(`line ${i + 1}: ${JSON.stringify(part.content)}`);
        }
      }
    }
  });
  return unscoped;
}

describe('Proofmark grammars', () => {
  const blocks = ingestedBlocks();

  it('registers claims and gherkin from the ingested grammars', async () => {
    const highlighter = await getHighlighter(PROJECT);
    expect(highlighter.getLoadedLanguages()).toEqual(
      expect.arrayContaining(['claims', 'gherkin']),
    );
    for (const [lang, root] of Object.entries(ROOT_SCOPES)) {
      const [[token]] = highlighter.codeToTokensBase('x', {
        lang,
        theme: 'portal',
        includeExplanation: true,
      });
      expect(token.explanation?.[0].scopes[0].scopeName).toBe(root);
    }
  });

  it('finds claims blocks to check', () => {
    expect(blocks.filter((b) => b.lang === 'claims').length).toBeGreaterThan(0);
  });

  it('flags text the grammar does not recognise', async () => {
    expect(await unscopedText('claims', '@@@ x')).toEqual(['line 1: "@@@ "']);
  });

  it('tokenises a gherkin scenario with embedded claim steps', async () => {
    const feature = [
      'Feature: Money',
      '  Scenario: doubling',
      '    When Money(2) -- Twice() --> Money(4)',
    ].join('\n');
    expect(await unscopedText('gherkin', feature)).toEqual([]);
  });

  it.each(blocks.map((b, i) => [`${b.doc} #${i} (${b.lang})`, b] as const))(
    '%s has no unscoped tokens',
    async (_name, block) => {
      expect(await unscopedText(block.lang, block.code)).toEqual([]);
    },
  );
});
