'use client';

import { useEffect, useRef } from 'react';
import { type ActorLook, paintPortrait } from '@/city/paint/actor';
import type { Mood } from '@/city/paint/palette';
import {
  type Choice,
  type CityState,
  TALKS,
  TENETS,
  type TenetId,
  visibleChoices,
} from '@/city/story';
import { getEstateProject } from '@/config/estate';
import { ProjectLinks } from './ProjectLinks';
import { LINK, PANEL } from './ui';

export interface Conversation {
  hotspot: string;
  node: string;
  /** Principle earned during this conversation, shown until it ends. */
  earned?: TenetId;
}

interface DialogueProps {
  talk: Conversation;
  look?: ActorLook;
  project?: string;
  mood: Mood;
  state: CityState;
  onChoose: (choice: Choice) => void;
  /** Reports how much of the stage stays visible above the panel, 0 to 1. */
  onLayout: (clear: number) => void;
  onClose: () => void;
}

export function Dialogue({
  talk,
  look,
  project: projectId,
  mood,
  state,
  onChoose,
  onLayout,
  onClose,
}: DialogueProps) {
  const panel = useRef<HTMLDivElement>(null);
  const portrait = useRef<HTMLCanvasElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const script = TALKS[talk.hotspot];
  const node = script.nodes[talk.node];
  const choices = visibleChoices(node, state);
  const project = projectId ? getEstateProject(projectId) : undefined;
  const tenet = TENETS.find((t) => t.id === talk.earned);

  useEffect(() => {
    if (portrait.current && look) paintPortrait(portrait.current, look, mood);
  }, [look, mood]);

  useEffect(() => {
    const box = panel.current;
    const stage = box?.offsetParent;
    if (!box || !stage) return;
    const report = () => onLayout(box.offsetTop / stage.clientHeight);
    report();
    const observer = new ResizeObserver(report);
    observer.observe(box);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [onLayout]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: focus moves on every new line
  useEffect(() => {
    list.current?.querySelector('button')?.focus({ preventScroll: true });
  }, [talk.hotspot, talk.node]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }
    const pick = choices[Number(event.key) - 1];
    if (pick) {
      event.preventDefault();
      onChoose(pick);
    }
  };

  return (
    <div
      ref={panel}
      role="dialog"
      aria-label={`Talking to ${script.speaker}`}
      onKeyDown={onKeyDown}
      className="absolute inset-x-2 bottom-3 z-20 mx-auto max-w-3xl sm:inset-x-4 sm:bottom-5"
    >
      {tenet && (
        <div className="mb-3 border-2 border-accent-secondary bg-surface-raised p-4 shadow-hard-accent-secondary">
          <p className="font-display text-xl font-black text-content-primary">
            {tenet.title}
          </p>
          <p className="mt-1 text-sm text-content-secondary">{tenet.gist}</p>
          <p className="mt-2 text-sm text-content-muted">
            Principle {state.tenets.length} of {TENETS.length}, from{' '}
            <a href={tenet.quoteHref} className={LINK}>
              {tenet.quoteFrom}
            </a>
          </p>
        </div>
      )}
      <div className={`${PANEL} max-h-[62svh] overflow-y-auto`}>
        <div className="flex gap-4 p-4 sm:p-5">
          {look && (
            <canvas
              ref={portrait}
              className="hidden size-24 shrink-0 border-2 border-edge-strong bg-surface-sunken [image-rendering:pixelated] sm:block"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-display text-base font-black text-accent-primary">
              {script.speaker}
            </p>
            <p
              aria-live="polite"
              className="mt-1 text-base leading-relaxed text-content-primary"
            >
              {node.text}
            </p>
            <ul ref={list} className="mt-3 flex flex-col gap-1.5">
              {choices.map((choice, i) => (
                <li key={choice.label}>
                  <button
                    type="button"
                    onClick={() => onChoose(choice)}
                    className="flex min-h-10 w-full items-center gap-3 border border-edge-default bg-surface-sunken px-3 py-2 text-left text-sm font-bold text-content-primary hover:border-accent-primary hover:text-accent-primary focus-visible:border-accent-primary focus-visible:outline-2 focus-visible:outline-accent-primary"
                  >
                    <span aria-hidden="true" className="text-content-muted">
                      {i + 1}
                    </span>
                    {choice.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {project && (
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t-2 border-edge-strong bg-surface-sunken px-4 py-3 sm:px-5">
            <p className="text-sm text-content-secondary">
              <strong className="text-content-primary">{project.name}</strong>
              <span className="ml-2 text-content-muted">
                {project.status}. {project.stack}.
              </span>
            </p>
            <ProjectLinks project={project} />
          </div>
        )}
      </div>
    </div>
  );
}
