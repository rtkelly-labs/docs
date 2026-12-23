import { spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MarkdownContent } from '../src/components/MarkdownContent.js';
import { parseDoc } from '../src/lib/ingest/parseDocs.js';
import { HeadingIds, renderMarkdown } from '../src/lib/markdown.js';
import {
  referenceDefinitions,
  rewriteFallbacks,
  splitWidgetBlocks,
  WidgetBlockError,
  widgetIds,
} from '../src/lib/widgets/blocks.js';
import {
  frameCode,
  framesToMarkdown,
  resolveFrames,
} from '../src/lib/widgets/frames.js';
import {
  loadPageWidgets,
  StaleFallbackError,
} from '../src/lib/widgets/load.js';
import {
  parseWidgetSpec,
  type WidgetSpec,
  WidgetSpecError,
} from '../src/lib/widgets/spec.js';

const fixturePath = path.join(
  __dirname,
  'fixtures/widgets/railway-vs-validation.json',
);
const fixtureJson = () => JSON.parse(readFileSync(fixturePath, 'utf8'));
const fixture = (): WidgetSpec =>
  parseWidgetSpec(fixtureJson(), fixturePath, 'railway-vs-validation');

function issuesOf(value: unknown, expectedId?: string) {
  try {
    parseWidgetSpec(value, 'spec.json', expectedId);
  } catch (error) {
    if (error instanceof WidgetSpecError) {
      return error.issues;
    }
    throw error;
  }
  throw new Error('expected the spec to be rejected');
}

describe('resolveFrames', () => {
  it('carries state forward and marks what changed on each step', () => {
    const frames = resolveFrames(fixture());

    expect(frames.map(frameCode)).toEqual([
      'var order = Validate(request);\nvar result = order.Bind(FindOrder)\n    .Map(Save);',
      'var order = Validate(request);\nvar result = order.Bind(FindOrder)\n    .Bind(ChargeCard)\n    .Map(Save);',
      'var order = Validate(request);\nvar result = order.Bind(FindOrder)\n    .Bind(ChargeCard)\n    .Map(Save);',
      'var order = Validate(request);\nvar result = order.Apply(FindOrder)\n    .Bind(ChargeCard)\n    .Map(Save);',
    ]);
    expect(frames[1].lines.find((l) => l.id === 'charge')?.appeared).toBe(true);
    expect(frames[2].lines.find((l) => l.id === 'charge')?.appeared).toBe(
      false,
    );
    expect(
      frames[3].lines
        .find((l) => l.id === 'chain')
        ?.segments.filter((s) => s.changed)
        .map((s) => s.text),
    ).toEqual(['Apply']);
  });

  it('never marks the first step as changed', () => {
    const [first] = resolveFrames(fixture());

    expect(first.lines.flatMap((l) => l.segments).some((s) => s.changed)).toBe(
      false,
    );
    expect(first.nodes.some((n) => n.changed)).toBe(false);
  });

  it('dims lines outside the focus and keeps all lines in focus without one', () => {
    const frames = resolveFrames(fixture());

    expect(frames[0].lines.filter((l) => l.focused).map((l) => l.id)).toEqual([
      'validate',
    ]);
    expect(frames[2].lines.every((l) => l.focused)).toBe(true);
  });

  it('accumulates diagram statuses and flags only the nodes that moved', () => {
    const frames = resolveFrames(fixture());

    expect(frames[2].nodes.map((n) => [n.id, n.status, n.changed])).toEqual([
      ['validate', 'done', false],
      ['find', 'done', false],
      ['charge', 'failed', false],
      ['save', 'skipped', true],
    ]);
  });
});

describe('parseWidgetSpec', () => {
  it('accepts the fixture', () => {
    expect(fixture().steps).toHaveLength(4);
  });

  it('names the path and the expected values for an unknown variant', () => {
    const spec = fixtureJson();
    spec.steps[3].set = { combinator: 'map' };

    expect(issuesOf(spec)).toEqual([
      {
        path: '$.steps[3].set.combinator',
        message: 'expected one of bind | apply, found "map"',
      },
    ]);
  });

  it('rejects an unknown slot', () => {
    const spec = fixtureJson();
    spec.steps[0].set = { combinatr: 'bind' };

    expect(issuesOf(spec)).toEqual([
      {
        path: '$.steps[0].set.combinatr',
        message: 'unknown slot; expected one of combinator, charge',
      },
    ]);
  });

  it('rejects focus on an unknown line and on a hidden line', () => {
    const spec = fixtureJson();
    spec.steps[0].focus = ['charge', 'nope'];

    expect(issuesOf(spec)).toEqual([
      {
        path: '$.steps[0].focus[0]',
        message: 'line "charge" is hidden at this step',
      },
      {
        path: '$.steps[0].focus[1]',
        message: 'unknown line; expected one of validate, chain, charge, save',
      },
    ]);
  });

  it('rejects unknown diagram nodes and statuses', () => {
    const spec = fixtureJson();
    spec.steps[0].diagram = { ship: 'done', save: 'running' };

    expect(issuesOf(spec)).toEqual([
      {
        path: '$.steps[0].diagram.ship',
        message:
          'unknown diagram node; expected one of validate, find, charge, save',
      },
      {
        path: '$.steps[0].diagram.save',
        message:
          'expected one of idle | active | done | skipped | failed, found "running"',
      },
    ]);
  });

  it('rejects unknown keys, missing keys and a slot with no starting variant', () => {
    const noTitle = fixtureJson();
    delete noTitle.title;
    expect(issuesOf(noTitle)).toEqual([
      { path: '$.title', message: 'required key is missing' },
    ]);

    const extraKey = fixtureJson();
    extraKey.steps[0].colour = 'red';
    expect(issuesOf(extraKey)).toEqual([
      {
        path: '$.steps[0].colour',
        message:
          'unknown key; expected one of label, caption, set, focus, diagram',
      },
    ]);

    const noBase = fixtureJson();
    delete noBase.base.charge;
    expect(issuesOf(noBase)).toEqual([
      {
        path: '$.base.charge',
        message: 'every slot needs a starting variant in base',
      },
    ]);
  });

  it('names the empty line id, slot or node label instead of dropping it', () => {
    const spec = fixtureJson();
    spec.code[0].id = '';
    spec.code[1].parts[1].slot = '';
    spec.diagram.nodes[0].label = '';

    expect(issuesOf(spec).map((i) => i.path)).toEqual([
      '$.code[0].id',
      '$.code[1].parts[1].slot',
      '$.diagram.nodes[0].label',
    ]);
  });

  it('does not take an inherited property for a starting value', () => {
    const spec = fixtureJson();
    spec.code[0].parts = [
      { slot: 'toString', variants: { a: 'one', b: 'two' } },
    ];
    spec.diagram.nodes[0].id = 'valueOf';
    delete spec.diagram.base.validate;
    delete spec.steps[0].diagram;
    delete spec.steps[1].diagram.validate;

    expect(issuesOf(spec).map((i) => i.path)).toEqual([
      '$.base.toString',
      '$.diagram.base.valueOf',
    ]);

    spec.base.toString = 'a';
    spec.diagram.base.valueOf = 'idle';
    expect(frameCode(resolveFrames(parseWidgetSpec(spec, 's'))[0])).toMatch(
      /^one\n/,
    );
  });

  it('lets a step focus a shown line that shares its name with a hidden slot', () => {
    const spec = fixtureJson();
    spec.code[0].parts = [
      'var order = x;',
      { slot: 'validate', optional: ' // checked' },
    ];
    spec.base.validate = 'hidden';

    const [first] = resolveFrames(parseWidgetSpec(spec, 'spec.json'));

    expect(first.lines.find((l) => l.id === 'validate')?.focused).toBe(true);
  });

  it('requires the id to match the file name', () => {
    expect(issuesOf(fixtureJson(), 'other-id')).toEqual([
      {
        path: '$.id',
        message: 'expected "other-id", found "railway-vs-validation"',
      },
    ]);
  });
});

describe('framesToMarkdown', () => {
  it('writes every step as a captioned code block with the diagram in words', () => {
    const markdown = framesToMarkdown(fixture());

    expect(markdown.split('\n\n').slice(0, 5)).toEqual([
      '**Stop at the first failure, or collect them all**',
      '**Step 1 of 4: Validate the request.** Every pipeline starts from a Result.',
      '```csharp\nvar order = Validate(request);\nvar result = order.Bind(FindOrder)\n    .Map(Save);\n```',
      'Validate: active · FindOrder: idle · ChargeCard: idle · Save: idle',
      '**Step 2 of 4: Charge the card.**',
    ]);
  });

  it('lengthens the fence past any backtick run in the code', () => {
    const spec: WidgetSpec = {
      ...fixture(),
      diagram: undefined,
      code: [{ id: 'md', parts: ['```inner```'] }],
      base: {},
      steps: [{ label: 'One' }],
    };

    expect(framesToMarkdown(spec)).toContain('````csharp\n```inner```\n````');
  });
});

describe('splitWidgetBlocks', () => {
  const page = [
    '# Title',
    '',
    'Intro.',
    '',
    '<!-- widget: railway-vs-validation -->',
    '',
    'old walkthrough',
    '',
    '<!-- /widget -->',
    '',
    'After.',
    '',
    '```md',
    '<!-- widget: shown-as-text -->',
    '```',
    '',
  ].join('\n');

  it('finds blocks and ignores markers inside code fences', () => {
    const segments = splitWidgetBlocks(page, 'page.md');

    expect(widgetIds(segments)).toEqual(['railway-vs-validation']);
    expect(segments.map((s) => s.kind)).toEqual([
      'markdown',
      'widget',
      'markdown',
    ]);
    expect(segments[1]).toMatchObject({ fallback: 'old walkthrough' });
  });

  it('rewrites only the walkthrough and leaves the rest byte for byte', () => {
    const rewritten = rewriteFallbacks(
      page,
      'page.md',
      () => 'new walkthrough',
    );

    expect(rewritten).toBe(page.replace('old walkthrough', 'new walkthrough'));
    expect(
      rewriteFallbacks(rewritten, 'page.md', () => 'new walkthrough'),
    ).toBe(rewritten);
  });

  it('keeps link reference definitions, which the lexer drops from its tokens', () => {
    const withRefs = `See [the spec][spec].\n\n[spec]: https://example.com/spec\n\n${page}`;

    expect(
      splitWidgetBlocks(withRefs, 'page.md')
        .map((s) => (s.kind === 'markdown' ? s.markdown : ''))
        .join(''),
    ).toContain('[spec]: https://example.com/spec');
    expect(rewriteFallbacks(withRefs, 'page.md', () => 'old walkthrough')).toBe(
      withRefs,
    );
    expect(referenceDefinitions(withRefs)).toBe(
      '[spec]: <https://example.com/spec>',
    );
  });

  it('steps over a definition whose title looks like a marker', () => {
    const text = [
      '[r]: /url "title',
      '<!-- widget: w -->',
      'end"',
      '',
      '<!-- widget: w -->',
      'old',
      '',
      '<!-- /widget -->',
      '',
    ].join('\n');

    expect(rewriteFallbacks(text, 'page.md', () => 'new')).toBe(
      text.replace('<!-- widget: w -->\nold', '<!-- widget: w -->\n\nnew'),
    );
  });

  it('writes definitions that read back unchanged', () => {
    const page = '[x]: /a\\\\* "say \\"hi\\""\n';
    const link = (markdown: string) => renderMarkdown(`[x]\n\n${markdown}`);

    expect(link(referenceDefinitions(page))).toBe(link(page));
  });

  it('returns a page with no widgets untouched, line endings included', () => {
    const crlf = '# Title\r\n\r\nBody.\r\n';

    expect(splitWidgetBlocks(crlf, 'page.md')).toEqual([
      { kind: 'markdown', markdown: crlf },
    ]);
  });

  it('rejects nested, stray and unclosed markers', () => {
    expect(() =>
      splitWidgetBlocks('<!-- widget: a -->\n\n<!-- widget: b -->\n', 'p.md'),
    ).toThrow(WidgetBlockError);
    expect(() => splitWidgetBlocks('<!-- /widget -->\n', 'p.md')).toThrow(
      /has no matching/,
    );
    expect(() =>
      splitWidgetBlocks('<!-- widget: a -->\n\ntext\n', 'p.md'),
    ).toThrow(/"a" is never closed/);
  });
});

describe('in-repo content', () => {
  const contentRoot = path.join(__dirname, '../content');
  const docsDirs = readdirSync(contentRoot).map((project) =>
    path.join(contentRoot, project, 'docs'),
  );
  const pages = docsDirs.flatMap((dir) =>
    readdirSync(dir)
      .filter((f) => f.endsWith('.md'))
      .map((f) => ({ dir, file: path.join(dir, f) })),
  );

  it.each(pages)(
    '$file has valid widget specs and current fallbacks',
    ({ dir, file }) => {
      expect(() =>
        loadPageWidgets(readFileSync(file, 'utf8'), file, dir),
      ).not.toThrow();
    },
  );
});

describe('rendered headings', () => {
  it('carry the ids the table of contents links to', () => {
    const doc = parseDoc(
      '# Page\n\n## 🚀 The `HTTP` Byte-Range Architecture\n\n### Step *one*\n',
      'page.md',
      'p',
    );
    const html = renderMarkdown(doc.rawMarkdown);

    expect(doc.headings.map((h) => h.id)).toEqual([
      '-the-http-byte-range-architecture',
      'step-one',
    ]);
    doc.headings.forEach((h) => {
      expect(html).toContain(`id="${h.id}"`);
    });
  });
});

describe('repeated and linked headings', () => {
  const page = [
    '# Setup',
    '',
    '## Setup',
    '',
    '```bash',
    '## not a heading',
    '```',
    '',
    '## [API](./api/LEDGER.md) changes',
    '',
    '> ## Setup',
    '',
    '### Setup',
    '',
  ].join('\n');

  it('get one id each, the same in the page and its table of contents', () => {
    const doc = parseDoc(page, 'page.md', 'p');
    const ids = [
      ...renderMarkdown(doc.rawMarkdown).matchAll(/<h\d id="([^"]*)"/g),
    ].map((m) => m[1]);

    expect(ids).toEqual([
      'setup',
      'setup-1',
      'api-changes',
      'setup-2',
      'setup-3',
    ]);
    expect(doc.headings).toEqual([
      { id: 'setup-1', text: 'Setup', level: 2 },
      { id: 'api-changes', text: 'API changes', level: 2 },
      { id: 'setup-3', text: 'Setup', level: 3 },
    ]);
  });

  it('stay unique when a page is rendered in parts', () => {
    const ids = new HeadingIds();

    expect(renderMarkdown('## Setup', ids)).toContain('id="setup"');
    expect(renderMarkdown('## Setup', ids)).toContain('id="setup-1"');
  });
});

describe('pnpm widgets', () => {
  it.each([
    ['sync', '--project'],
    ['sync', '--project', 'nope'],
  ])('stops at a missing or unknown project: %s %s %s', (...args) => {
    const run = spawnSync(
      process.execPath,
      ['--import', 'tsx', 'scripts/widgets.ts', ...args],
      { cwd: path.join(__dirname, '..'), encoding: 'utf8' },
    );

    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(/project/);
    expect(run.stdout).toBe('');
  });
});

describe('loadPageWidgets', () => {
  const dir = path.join(__dirname, 'fixtures');
  const page = (fallback: string) =>
    `Intro.\n\n<!-- widget: railway-vs-validation -->\n\n${fallback}\n\n<!-- /widget -->\n`;

  it('returns the specs for a page whose walkthrough is current', () => {
    const widgets = loadPageWidgets(
      page(framesToMarkdown(fixture())),
      'page.md',
      dir,
    );

    expect(Object.keys(widgets)).toEqual(['railway-vs-validation']);
  });

  it('refuses a stale walkthrough and says how to fix it', () => {
    expect(() =>
      loadPageWidgets(page('edited by hand'), 'page.md', dir),
    ).toThrow(StaleFallbackError);
  });

  it('refuses the same widget twice on a page', () => {
    const once = page(framesToMarkdown(fixture()));

    expect(() => loadPageWidgets(`${once}\n${once}`, 'page.md', dir)).toThrow(
      /"railway-vs-validation" is used twice/,
    );
  });

  it('refuses a widget with no spec file', () => {
    expect(() =>
      loadPageWidgets(
        '<!-- widget: missing -->\n\nx\n\n<!-- /widget -->\n',
        'page.md',
        dir,
      ),
    ).toThrow(/no spec for widget "missing"/);
  });

  it('names the file when a spec is not valid JSON', () => {
    const docs = mkdtempSync(path.join(tmpdir(), 'widgets-'));
    try {
      mkdirSync(path.join(docs, 'widgets'));
      writeFileSync(path.join(docs, 'widgets', 'broken.json'), '{"id": }');

      expect(() =>
        loadPageWidgets(
          '<!-- widget: broken -->\n\nx\n\n<!-- /widget -->\n',
          'page.md',
          docs,
        ),
      ).toThrow(/broken\.json: /);
    } finally {
      rmSync(docs, { recursive: true });
    }
  });

  it('accepts the walkthrough it generates from CRLF code', () => {
    const spec = fixture();
    const crlf: WidgetSpec = {
      ...spec,
      code: spec.code.map((line, i) =>
        i === 0 ? { ...line, parts: ['a\r\nb', ...line.parts] } : line,
      ),
    };
    const generated = framesToMarkdown(crlf);
    const [, widget] = splitWidgetBlocks(page(generated), 'page.md');

    expect(generated).toContain('a\nb');
    expect(widget).toMatchObject({ kind: 'widget', fallback: generated });
  });
});

describe('a page with a player', () => {
  const open = '<!-- widget: railway-vs-validation -->';
  const close = '<!-- /widget -->';
  const render = (content: string, widgets?: Record<string, WidgetSpec>) =>
    renderToStaticMarkup(createElement(MarkdownContent, { content, widgets }));

  it("leaves the hidden walkthrough's headings out of the table of contents", () => {
    const page = `Intro.\n\n${open}\n\n## Setup\n\n${close}\n\n## Setup\n`;
    const widgets = { 'railway-vs-validation': fixture() };
    const played = parseDoc(page, 'page.md', 'p', undefined, widgets);
    const written = parseDoc(page, 'page.md', 'p');

    expect(played.headings.map((h) => h.id)).toEqual(['setup']);
    expect(render(page, widgets)).toContain('<h2 id="setup">');
    expect(written.headings.map((h) => h.id)).toEqual(['setup', 'setup-1']);
    expect(render(page)).toContain('<h2 id="setup-1">');
  });

  it('resolves a link defined twice to the first definition, as one page would', () => {
    const html = render(
      `[x]: /first\n\n${open}\n\nsteps\n\n${close}\n\n[x]: /second\n\nSee [x].\n`,
    );

    expect(html).toContain('href="/first"');
    expect(html).not.toContain('/second');
  });

  it('labels a heading in the table of contents as the reader sees it', () => {
    const doc = parseDoc(
      `## See [the *guide*][g] and \`a_b\` [x]\n\n${open}\n\nsteps\n\n${close}\n\n[g]: /guide\n`,
      'page.md',
      'p',
    );

    expect(doc.headings.map((h) => h.text)).toEqual([
      'See the guide and a_b [x]',
    ]);
    expect(render(doc.rawMarkdown)).toContain(
      `<h2 id="${doc.headings[0].id}">`,
    );
  });
});
