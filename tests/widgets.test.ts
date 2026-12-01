import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseDoc } from '../src/lib/ingest/parseDocs.js';
import { renderMarkdown } from '../src/lib/markdown.js';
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

  it('refuses a widget with no spec file', () => {
    expect(() =>
      loadPageWidgets(
        '<!-- widget: missing -->\n\nx\n\n<!-- /widget -->\n',
        'page.md',
        dir,
      ),
    ).toThrow(/no spec for widget "missing"/);
  });
});
