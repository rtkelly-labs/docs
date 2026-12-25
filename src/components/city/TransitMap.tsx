'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import {
  CONNECTIONS,
  connectionsOf,
  DISTRICTS,
  type DistrictId,
  ESTATE,
  getEstateProject,
} from '@/config/estate';
import { ProjectLinks } from './ProjectLinks';
import { PRIMARY } from './ui';

const LINE: Record<DistrictId, { fill: string; text: string }> = {
  square: { fill: 'bg-accent-tertiary', text: 'text-accent-tertiary' },
  lakefront: { fill: 'bg-accent-primary', text: 'text-accent-primary' },
  railyard: { fill: 'bg-intent-success', text: 'text-intent-success' },
  undercity: { fill: 'bg-intent-warning', text: 'text-intent-warning' },
};

/** Station spacing. Wires cross the map in the gaps between rows. */
const ROW = 48;

interface Wire {
  key: string;
  from: string;
  to: string;
  d: string;
}

/** Lets dotted names wrap after a dot, never in the middle of a word. */
function breakable(name: string) {
  return name.split(/(?<=\.)/).map((part) => (
    <Fragment key={part}>
      {part}
      <wbr />
    </Fragment>
  ));
}

interface TransitMapProps {
  here: DistrictId;
  visited: readonly string[];
  onTravel: (project: string) => void;
}

/** Every project as a station, with the real relationships drawn between them. */
export function TransitMap({ here, visited, onTravel }: TransitMapProps) {
  const [selected, setSelected] = useState(
    () => ESTATE.find((p) => p.district === here)?.id ?? ESTATE[0].id,
  );
  const plan = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  const [wires, setWires] = useState<Wire[]>([]);
  const project = getEstateProject(selected) ?? ESTATE[0];
  const links = connectionsOf(project.id);
  const near = new Set(links.flatMap((c) => [c.from, c.to]));

  useEffect(() => {
    const box = plan.current;
    if (!box) return;
    const measure = () => {
      const origin = box.getBoundingClientRect();
      const at = (id: string) => {
        const dot = box.querySelector(`[data-stop="${id}"]`);
        if (!dot) return undefined;
        const r = dot.getBoundingClientRect();
        return [
          r.left - origin.left + r.width / 2,
          r.top - origin.top + r.height / 2,
        ];
      };
      setWires(
        CONNECTIONS.flatMap(({ from, to }) => {
          const a = at(from);
          const b = at(to);
          if (!a || !b) return [];
          const [start, end] = a[0] <= b[0] ? [a, b] : [b, a];
          const side = end[0] - 14;
          const d =
            Math.abs(a[0] - b[0]) < 2
              ? `M${a[0]} ${a[1]}H${side}V${b[1]}H${b[0]}`
              : `M${start[0] + 5} ${start[1]}V${start[1] + ROW / 2}H${side}V${end[1]}H${end[0]}`;
          return [{ key: `${from}-${to}`, from, to, d }];
        }),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="flex flex-col-reverse gap-6 lg:grid lg:grid-cols-[1fr_19rem]">
      <div ref={plan} className="relative">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full overflow-visible"
        >
          {wires.map(({ key, from, to, d }) => {
            const on = from === selected || to === selected;
            return (
              <path
                key={key}
                d={d}
                fill="none"
                strokeWidth={on ? 3 : 1}
                className={on ? 'stroke-content-primary' : 'stroke-edge-subtle'}
              />
            );
          })}
        </svg>
        <div className="relative grid grid-cols-1 gap-x-4 gap-y-8 min-[480px]:grid-cols-2 md:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
          {DISTRICTS.map((district) => (
            <section key={district.id} className="min-w-0 pl-4">
              <h3 className="font-display text-base font-black text-content-primary">
                {district.name}
              </h3>
              <p className={`text-sm font-bold ${LINE[district.id].text}`}>
                {district.theme}
              </p>
              <ul className="relative mt-3">
                <span
                  aria-hidden="true"
                  className={`absolute top-5 bottom-5 left-[7px] w-1 ${LINE[district.id].fill}`}
                />
                {ESTATE.filter((p) => p.district === district.id).map((p) => {
                  const on = p.id === selected;
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => {
                          setSelected(p.id);
                          detail.current?.scrollIntoView({ block: 'nearest' });
                        }}
                        className="group relative flex h-12 w-full items-center gap-2.5 text-left text-sm leading-tight focus-visible:outline-2 focus-visible:outline-accent-primary"
                      >
                        <span
                          data-stop={p.id}
                          className={`size-[18px] shrink-0 border-2 border-edge-strong ${
                            on
                              ? 'bg-content-primary'
                              : visited.includes(p.id)
                                ? LINE[district.id].fill
                                : 'bg-surface-base'
                          }`}
                        />
                        <span
                          className={`min-w-0 bg-surface-base px-0.5 group-hover:underline ${
                            on || near.has(p.id)
                              ? 'font-bold text-content-primary'
                              : 'text-content-secondary'
                          }`}
                        >
                          {breakable(p.name)}
                          {visited.includes(p.id) && (
                            <span className="sr-only">, visited</span>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>

      <div
        ref={detail}
        aria-live="polite"
        className="scroll-mt-24 scroll-mb-4 self-stretch lg:sticky lg:self-start border-2 border-edge-strong bg-surface-raised p-4 shadow-hard-md lg:top-20"
      >
        <h3 className="font-display text-xl font-black">{project.name}</h3>
        <p className="mt-0.5 text-sm text-content-muted">
          {project.status}. {project.stack}.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-content-secondary">
          {project.line}
        </p>
        {links.length > 0 && (
          <ul className="mt-3 space-y-1 border-t border-edge-subtle pt-3 text-sm text-content-secondary">
            {links.map((c) => (
              <li key={`${c.from}-${c.to}`}>
                <strong className="text-content-primary">
                  {getEstateProject(c.from)?.name}
                </strong>{' '}
                {c.label}{' '}
                <strong className="text-content-primary">
                  {getEstateProject(c.to)?.name}
                </strong>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4 flex flex-col items-start gap-4">
          <button
            type="button"
            onClick={() => onTravel(project.id)}
            className={PRIMARY}
          >
            Go there
          </button>
          <ProjectLinks project={project} />
        </div>
      </div>
    </div>
  );
}
