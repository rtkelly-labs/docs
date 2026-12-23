/**
 * Widget specs: a step-through code explainer declared as data.
 *
 * A spec is one code template with named slots, a base state, and an ordered
 * list of steps. Each step patches the state, and the state carries forward,
 * so step N is base + patches 1..N. The same spec drives the interactive
 * player on the portal and the plain-Markdown fallback that GitHub and agents
 * read, so the two cannot drift.
 *
 * Specs live beside the Markdown that uses them, at `<docsDir>/widgets/<id>.json`.
 * Parsing is strict: unknown keys, unknown slots, unknown variants and focus on
 * a hidden line are all errors, each naming the JSON path and what was expected.
 */

export const LANE_STATUSES = [
  'idle',
  'active',
  'done',
  'skipped',
  'failed',
] as const;
export type LaneStatus = (typeof LANE_STATUSES)[number];

/** Picks one of several texts. */
export interface VariantSlot {
  slot: string;
  variants: Record<string, string>;
}

/** Text that is either shown or hidden. */
export interface OptionalSlot {
  slot: string;
  optional: string;
}

export type Part = string | VariantSlot | OptionalSlot;

/** A line of code. An optional line is a slot named by its id: shown or hidden. */
export interface CodeLine {
  id: string;
  optional?: boolean;
  parts: Part[];
}

export interface LaneNode {
  id: string;
  label: string;
}

export interface LanesDiagram {
  component: 'lanes';
  nodes: LaneNode[];
  base: Record<string, LaneStatus>;
}

export interface WidgetStep {
  label: string;
  caption?: string;
  set?: Record<string, string>;
  focus?: string[];
  diagram?: Record<string, LaneStatus>;
}

export interface WidgetSpec {
  id: string;
  title: string;
  language: string;
  code: CodeLine[];
  base: Record<string, string>;
  diagram?: LanesDiagram;
  steps: WidgetStep[];
}

/**
 * Applies each patch on top of the one before: entry 0 is `base`, entry N is
 * base + patches 1..N. Steps never reset state, they only change it.
 */
export function cumulative<T extends object>(
  base: T,
  patches: (Partial<T> | undefined)[],
): T[] {
  const states: T[] = [base];
  patches.forEach((patch) => {
    states.push({ ...states[states.length - 1], ...patch });
  });
  return states;
}

export const SHOWN = 'shown';
export const HIDDEN = 'hidden';

export interface WidgetIssue {
  path: string;
  message: string;
}

export class WidgetSpecError extends Error {
  constructor(
    readonly source: string,
    readonly issues: WidgetIssue[],
  ) {
    super(
      [
        `Invalid widget spec ${source}:`,
        ...issues.map((i) => `  ${i.path}: ${i.message}`),
      ].join('\n'),
    );
    this.name = 'WidgetSpecError';
  }
}

export const WIDGET_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type Json = unknown;

function describe(value: Json): string {
  if (value === null) {
    return 'null';
  }
  if (Array.isArray(value)) {
    return 'an array';
  }
  if (typeof value === 'string') {
    return JSON.stringify(value);
  }
  return typeof value;
}

function isRecord(value: Json): value is Record<string, Json> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Every slot in the template, mapped to the variants it accepts. */
export function slotVariants(code: CodeLine[]): Map<string, string[]> {
  return new Map(
    code.flatMap((line) => [
      ...(line.optional
        ? [[line.id, [SHOWN, HIDDEN]] as [string, string[]]]
        : []),
      ...line.parts
        .filter((p): p is VariantSlot | OptionalSlot => typeof p !== 'string')
        .map(
          (p) =>
            [
              p.slot,
              'variants' in p ? Object.keys(p.variants) : [SHOWN, HIDDEN],
            ] as [string, string[]],
        ),
    ]),
  );
}

class Reader {
  readonly issues: WidgetIssue[] = [];

  fail(path: string, message: string): undefined {
    this.issues.push({ path, message });
    return undefined;
  }

  object(
    value: Json,
    path: string,
    required: string[],
    optional: string[] = [],
  ): Record<string, Json> | undefined {
    if (!isRecord(value)) {
      return this.fail(path, `expected an object, found ${describe(value)}`);
    }
    const allowed = new Set([...required, ...optional]);
    const unknown = Object.keys(value).filter((k) => !allowed.has(k));
    const missing = required.filter((k) => !(k in value));
    unknown.forEach((k) => {
      this.fail(
        `${path}.${k}`,
        `unknown key; expected one of ${[...allowed].join(', ')}`,
      );
    });
    missing.forEach((k) => {
      this.fail(`${path}.${k}`, 'required key is missing');
    });
    return unknown.length + missing.length === 0 ? value : undefined;
  }

  string(value: Json, path: string): string | undefined {
    return typeof value === 'string'
      ? value
      : this.fail(path, `expected a string, found ${describe(value)}`);
  }

  /** A string used as a name: an empty one could not be referred to or shown. */
  name(value: Json, path: string): string | undefined {
    const text = this.string(value, path);
    return text === ''
      ? this.fail(path, 'expected a name, found an empty string')
      : text;
  }

  nonEmptyArray(value: Json, path: string): Json[] | undefined {
    if (!Array.isArray(value)) {
      return this.fail(path, `expected an array, found ${describe(value)}`);
    }
    return value.length > 0
      ? value
      : this.fail(path, 'expected at least one entry, found none');
  }

  stringMap(value: Json, path: string): Record<string, string> | undefined {
    if (!isRecord(value)) {
      return this.fail(path, `expected an object, found ${describe(value)}`);
    }
    const bad = Object.entries(value).filter(([, v]) => typeof v !== 'string');
    bad.forEach(([k, v]) => {
      this.fail(`${path}.${k}`, `expected a string, found ${describe(v)}`);
    });
    return bad.length === 0 ? (value as Record<string, string>) : undefined;
  }

  oneOf(
    value: string,
    allowed: readonly string[],
    path: string,
  ): string | undefined {
    return allowed.includes(value)
      ? value
      : this.fail(
          path,
          `expected one of ${allowed.join(' | ')}, found ${JSON.stringify(value)}`,
        );
  }
}

function readPart(r: Reader, value: Json, path: string): Part | undefined {
  if (typeof value === 'string') {
    return value;
  }
  if (isRecord(value) && 'variants' in value) {
    const o = r.object(value, path, ['slot', 'variants']);
    const slot = o && r.name(o.slot, `${path}.slot`);
    const variants = o && r.stringMap(o.variants, `${path}.variants`);
    if (variants && Object.keys(variants).length < 2) {
      r.fail(`${path}.variants`, 'expected at least two variants');
    }
    return slot && variants ? { slot, variants } : undefined;
  }
  const o = r.object(value, path, ['slot', 'optional']);
  const slot = o && r.name(o.slot, `${path}.slot`);
  const optional = o && r.string(o.optional, `${path}.optional`);
  return slot && optional !== undefined ? { slot, optional } : undefined;
}

function readLine(r: Reader, value: Json, path: string): CodeLine | undefined {
  const o = r.object(value, path, ['id', 'parts'], ['optional']);
  if (!o) {
    return undefined;
  }
  const id = r.name(o.id, `${path}.id`);
  if (o.optional !== undefined && typeof o.optional !== 'boolean') {
    r.fail(
      `${path}.optional`,
      `expected a boolean, found ${describe(o.optional)}`,
    );
  }
  const rawParts = Array.isArray(o.parts)
    ? o.parts
    : r.fail(`${path}.parts`, `expected an array, found ${describe(o.parts)}`);
  const parts = (rawParts ?? []).map((p, i) =>
    readPart(r, p, `${path}.parts[${i}]`),
  );
  return id && rawParts && parts.every((p) => p !== undefined)
    ? { id, optional: o.optional === true, parts: parts as Part[] }
    : undefined;
}

function readDiagram(
  r: Reader,
  value: Json,
  path: string,
): LanesDiagram | undefined {
  const o = r.object(value, path, ['component', 'nodes', 'base']);
  if (!o) {
    return undefined;
  }
  const component = r.string(o.component, `${path}.component`);
  if (component !== undefined) {
    r.oneOf(component, ['lanes'], `${path}.component`);
  }
  const nodes = (r.nonEmptyArray(o.nodes, `${path}.nodes`) ?? []).map(
    (n, i) => {
      const no = r.object(n, `${path}.nodes[${i}]`, ['id', 'label']);
      const id = no && r.name(no.id, `${path}.nodes[${i}].id`);
      const label = no && r.name(no.label, `${path}.nodes[${i}].label`);
      return id && label ? { id, label } : undefined;
    },
  );
  const base = r.stringMap(o.base, `${path}.base`);
  return component === 'lanes' &&
    nodes.length > 0 &&
    nodes.every((n) => n !== undefined) &&
    base
    ? {
        component: 'lanes',
        nodes: nodes as LaneNode[],
        base: base as Record<string, LaneStatus>,
      }
    : undefined;
}

function readStep(
  r: Reader,
  value: Json,
  path: string,
): WidgetStep | undefined {
  const o = r.object(
    value,
    path,
    ['label'],
    ['caption', 'set', 'focus', 'diagram'],
  );
  if (!o) {
    return undefined;
  }
  const label = r.string(o.label, `${path}.label`);
  const caption =
    o.caption === undefined
      ? undefined
      : r.string(o.caption, `${path}.caption`);
  const set =
    o.set === undefined ? undefined : r.stringMap(o.set, `${path}.set`);
  const focus =
    o.focus === undefined
      ? undefined
      : r
          .nonEmptyArray(o.focus, `${path}.focus`)
          ?.map((f, i) => r.string(f, `${path}.focus[${i}]`));
  const diagram =
    o.diagram === undefined
      ? undefined
      : r.stringMap(o.diagram, `${path}.diagram`);
  return label === undefined
    ? undefined
    : {
        label,
        ...(caption === undefined ? {} : { caption }),
        ...(set === undefined ? {} : { set }),
        ...(focus === undefined
          ? {}
          : { focus: focus.filter((f): f is string => f !== undefined) }),
        ...(diagram === undefined
          ? {}
          : { diagram: diagram as Record<string, LaneStatus> }),
      };
}

/** Cross-reference checks that need the whole spec: slots, variants, nodes, focus. */
function checkReferences(r: Reader, spec: WidgetSpec): void {
  const lineIds = spec.code.map((l) => l.id);
  const optionalLines = new Set(
    spec.code.filter((l) => l.optional).map((l) => l.id),
  );
  lineIds
    .filter((id, i) => lineIds.indexOf(id) !== i)
    .forEach((id) => {
      r.fail('$.code', `duplicate line id ${JSON.stringify(id)}`);
    });

  const slotNames = spec.code.flatMap((line) => [
    ...(line.optional ? [line.id] : []),
    ...line.parts
      .filter((p): p is VariantSlot | OptionalSlot => typeof p !== 'string')
      .map((p) => p.slot),
  ]);
  slotNames
    .filter((name, i) => slotNames.indexOf(name) !== i)
    .forEach((name) => {
      r.fail(
        '$.code',
        `slot name ${JSON.stringify(name)} is used twice (optional lines use their id as a slot name)`,
      );
    });

  const slots = slotVariants(spec.code);
  const checkAssignments = (map: Record<string, string>, path: string) => {
    Object.entries(map).forEach(([name, variant]) => {
      const variants = slots.get(name);
      if (!variants) {
        r.fail(
          `${path}.${name}`,
          `unknown slot; expected one of ${[...slots.keys()].join(', ') || '(no slots)'}`,
        );
      } else {
        r.oneOf(variant, variants, `${path}.${name}`);
      }
    });
  };
  checkAssignments(spec.base, '$.base');
  [...slots.keys()]
    .filter((name) => !Object.hasOwn(spec.base, name))
    .forEach((name) => {
      r.fail(`$.base.${name}`, 'every slot needs a starting variant in base');
    });

  const nodeIds = spec.diagram?.nodes.map((n) => n.id) ?? [];
  const checkStatuses = (map: Record<string, string>, path: string) => {
    Object.entries(map).forEach(([node, status]) => {
      if (!nodeIds.includes(node)) {
        r.fail(
          `${path}.${node}`,
          `unknown diagram node; expected one of ${nodeIds.join(', ') || '(no diagram)'}`,
        );
      } else {
        r.oneOf(status, LANE_STATUSES, `${path}.${node}`);
      }
    });
  };
  if (spec.diagram) {
    checkStatuses(spec.diagram.base, '$.diagram.base');
    nodeIds
      .filter((id) => !Object.hasOwn(spec.diagram!.base, id))
      .forEach((id) => {
        r.fail(`$.diagram.base.${id}`, 'every node needs a starting status');
      });
  }

  const slotStates = cumulative(
    spec.base,
    spec.steps.map((s) => s.set),
  );
  spec.steps.forEach((step, i) => {
    const path = `$.steps[${i}]`;
    if (step.set) {
      checkAssignments(step.set, `${path}.set`);
    }
    if (step.diagram) {
      checkStatuses(step.diagram, `${path}.diagram`);
    }
    (step.focus ?? []).forEach((id, j) => {
      if (!lineIds.includes(id)) {
        r.fail(
          `${path}.focus[${j}]`,
          `unknown line; expected one of ${lineIds.join(', ')}`,
        );
      } else if (optionalLines.has(id) && slotStates[i + 1][id] === HIDDEN) {
        r.fail(
          `${path}.focus[${j}]`,
          `line ${JSON.stringify(id)} is hidden at this step`,
        );
      }
    });
  });
}

/**
 * Parses and validates a spec. `source` names the file in error messages, and
 * `expectedId`, when given, must match the spec's id (the file name and the
 * Markdown marker both carry it).
 */
export function parseWidgetSpec(
  value: Json,
  source: string,
  expectedId?: string,
): WidgetSpec {
  const r = new Reader();
  const o = r.object(
    value,
    '$',
    ['id', 'title', 'language', 'code', 'base', 'steps'],
    ['$schema', 'diagram'],
  );
  if (!o) {
    throw new WidgetSpecError(source, r.issues);
  }
  const id = r.string(o.id, '$.id');
  if (id !== undefined && !WIDGET_ID.test(id)) {
    r.fail(
      '$.id',
      `expected kebab-case (a-z, 0-9, -), found ${JSON.stringify(id)}`,
    );
  }
  if (id !== undefined && expectedId !== undefined && id !== expectedId) {
    r.fail(
      '$.id',
      `expected ${JSON.stringify(expectedId)}, found ${JSON.stringify(id)}`,
    );
  }
  const title = r.string(o.title, '$.title');
  const language = r.string(o.language, '$.language');
  const code = (r.nonEmptyArray(o.code, '$.code') ?? []).map((l, i) =>
    readLine(r, l, `$.code[${i}]`),
  );
  const base = r.stringMap(o.base, '$.base');
  const diagram =
    o.diagram === undefined
      ? undefined
      : readDiagram(r, o.diagram, '$.diagram');
  const steps = (r.nonEmptyArray(o.steps, '$.steps') ?? []).map((s, i) =>
    readStep(r, s, `$.steps[${i}]`),
  );

  if (r.issues.length > 0) {
    throw new WidgetSpecError(source, r.issues);
  }
  const spec: WidgetSpec = {
    id: id!,
    title: title!,
    language: language!,
    code: code as CodeLine[],
    base: base!,
    ...(diagram ? { diagram } : {}),
    steps: steps as WidgetStep[],
  };
  checkReferences(r, spec);
  if (r.issues.length > 0) {
    throw new WidgetSpecError(source, r.issues);
  }
  return spec;
}
