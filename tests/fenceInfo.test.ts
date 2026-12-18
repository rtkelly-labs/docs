import { describe, expect, it } from 'vitest';
import { parseFenceInfo } from '../src/lib/markdown/fenceInfo';
import { renderMarkdown } from '../src/lib/markdown/renderMarkdown';

describe('parseFenceInfo', () => {
  it('reads a bare verified language as passes', () => {
    expect(parseFenceInfo('claims')).toEqual({
      lang: 'claims',
      verification: { kind: 'passes' },
    });
  });

  it('leaves text output unverified', () => {
    expect(parseFenceInfo('text').verification).toEqual({ kind: 'none' });
  });

  it('reads fails, refuses with several codes, and from', () => {
    expect(parseFenceInfo('claims fails').verification).toEqual({
      kind: 'fails',
      codes: [],
    });
    expect(parseFenceInfo('claims refuses PM0520 PM0533').verification).toEqual(
      { kind: 'refuses', codes: ['PM0520', 'PM0533'] },
    );
    expect(parseFenceInfo('xml from tests/a/b.csproj').verification).toEqual({
      kind: 'excerpt',
      path: 'tests/a/b.csproj',
    });
  });
});

describe('renderMarkdown code blocks', () => {
  const ctx = {
    projectId: 'proofmark',
    githubUrl: 'https://github.com/o/r',
    sourceRef: 'abc123',
  };

  it('shows a badge and never the raw info string', () => {
    const html = renderMarkdown(
      '```claims refuses PM0527\nx --> 1\n```\n',
      ctx,
    );
    expect(html).toContain('pm-badge-refuse');
    expect(html).toContain('PM0527');
    expect(html).not.toContain('claims refuses');
    expect(html).not.toContain('language-claims refuses');
  });

  it('links an excerpt to its file on GitHub', () => {
    const html = renderMarkdown(
      '```xml from tests/a/b.csproj\n<a/>\n```\n',
      ctx,
    );
    expect(html).toContain(
      'href="https://github.com/o/r/blob/abc123/tests/a/b.csproj"',
    );
    expect(html).toContain('excerpt of tests/a/b.csproj');
  });
});

describe('text output blocks', () => {
  it('attach to the code block above them', () => {
    const html = renderMarkdown(
      '```claims refuses PM0527\nx --> 1\n```\n\n```text\nPM0527 never says\n```\n',
      {},
    );
    expect(html.match(/<figure/g)).toHaveLength(1);
    expect(html).toContain('class="pm-output"');
    expect(html).toContain('PM0527 never says');
  });

  it('stand alone after prose', () => {
    const html = renderMarkdown('Some prose.\n\n```text\nhello\n```\n', {});
    expect(html).toContain('pm-output-standalone');
  });

  it('attach inside list items', () => {
    const html = renderMarkdown(
      '- step\n\n  ```claims\n  x --> 1\n  ```\n\n  ```text\n  out\n  ```\n',
      {},
    );
    expect(html.match(/<figure/g)).toHaveLength(1);
    expect(html).toContain('pm-output');
  });
});

describe('anchors', () => {
  const ctx = { projectId: 'proofmark', errorsDoc: '12-errors' };

  it('gives headings ids matching the ingest TOC', () => {
    expect(
      renderMarkdown("## Members a claim can't document\n", ctx),
    ).toContain('<h2 id="members-a-claim-cant-document">');
  });

  it('anchors error-code rows once each', () => {
    const html = renderMarkdown(
      '| Code | Message |\n|---|---|\n| PM0527 | a |\n| PM0527 | b |\n| other | c |\n',
      ctx,
    );
    expect(html.match(/id="pm0527"/g)).toHaveLength(1);
  });

  it('links refusal codes to their rows', () => {
    const html = renderMarkdown(
      '```claims refuses PM0520 PM0533\nx\n```\n',
      ctx,
    );
    expect(html).toContain('href="/proofmark/guides/12-errors/#pm0520"');
    expect(html).toContain('href="/proofmark/guides/12-errors/#pm0533"');
  });
});
