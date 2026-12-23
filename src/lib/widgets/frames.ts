import {
  cumulative,
  HIDDEN,
  type LaneStatus,
  SHOWN,
  type WidgetSpec,
} from './spec';

export interface FrameSegment {
  text: string;
  /** Set when this text came from a slot whose variant changed on this step. */
  changed: boolean;
}

export interface FrameLine {
  id: string;
  segments: FrameSegment[];
  /** The whole line appeared on this step. */
  appeared: boolean;
  /** No focus on the step means every line is in focus. */
  focused: boolean;
}

export interface FrameNode {
  id: string;
  label: string;
  status: LaneStatus;
  changed: boolean;
}

export interface Frame {
  /** 0-based. */
  index: number;
  label: string;
  caption?: string;
  lines: FrameLine[];
  nodes: FrameNode[];
}

/** Resolves every step to the concrete code and diagram it shows. */
export function resolveFrames(spec: WidgetSpec): Frame[] {
  const slots = cumulative(
    spec.base,
    spec.steps.map((s) => s.set),
  );
  const statuses = cumulative<Record<string, LaneStatus>>(
    spec.diagram?.base ?? {},
    spec.steps.map((s) => s.diagram),
  );
  const states = slots.map((slotState, i) => ({
    slots: slotState,
    nodes: statuses[i],
  }));

  return spec.steps.map((step, index) => {
    const before = states[index];
    const now = states[index + 1];
    const slotChanged = (name: string) =>
      index > 0 && before.slots[name] !== now.slots[name];

    const lines = spec.code
      .filter((line) => !line.optional || now.slots[line.id] === SHOWN)
      .map((line) => ({
        id: line.id,
        appeared: line.optional === true && slotChanged(line.id),
        focused: step.focus === undefined || step.focus.includes(line.id),
        segments: line.parts.flatMap((part): FrameSegment[] => {
          if (typeof part === 'string') {
            return [{ text: part, changed: false }];
          }
          const variant = now.slots[part.slot];
          const text =
            'variants' in part
              ? part.variants[variant]
              : variant === HIDDEN
                ? ''
                : part.optional;
          return text === '' ? [] : [{ text, changed: slotChanged(part.slot) }];
        }),
      }));

    const nodes = (spec.diagram?.nodes ?? []).map((node) => ({
      id: node.id,
      label: node.label,
      status: now.nodes[node.id],
      changed: index > 0 && before.nodes[node.id] !== now.nodes[node.id],
    }));

    return {
      index,
      label: step.label,
      ...(step.caption === undefined ? {} : { caption: step.caption }),
      lines,
      nodes,
    };
  });
}

export function frameCode(frame: Frame): string {
  return frame.lines
    .map((line) => line.segments.map((s) => s.text).join(''))
    .join('\n');
}

function longestBacktickRun(text: string): number {
  return Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length));
}

/**
 * The plain-Markdown walkthrough of a spec: every step, its code, and the
 * diagram as words. It is what GitHub and agents read in place of the widget,
 * and the portal's ingest refuses a page whose fallback block differs from it.
 * Line endings are LF, as in the page the splitter reads back.
 */
export function framesToMarkdown(spec: WidgetSpec): string {
  const frames = resolveFrames(spec);
  const total = frames.length;
  const body = frames.map((frame) => {
    const code = frameCode(frame);
    const fence = '`'.repeat(Math.max(3, longestBacktickRun(code) + 1));
    const caption = frame.caption ? ` ${frame.caption}` : '';
    const diagram =
      frame.nodes.length === 0
        ? []
        : ['', frame.nodes.map((n) => `${n.label}: ${n.status}`).join(' · ')];
    return [
      `**Step ${frame.index + 1} of ${total}: ${frame.label}.**${caption}`,
      '',
      `${fence}${spec.language}`,
      code,
      fence,
      ...diagram,
    ].join('\n');
  });
  return [`**${spec.title}**`, ...body].join('\n\n').replace(/\r\n?/g, '\n');
}
