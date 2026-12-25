'use client';

import { useTheme } from '@rtkelly13/design-system';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CityHandle } from '@/city/engine';
import type { Mood } from '@/city/paint/palette';
import {
  applyEffect,
  type Choice,
  type CityState,
  ITEMS,
  loadGame,
  meet,
  NEW_GAME,
  objective,
  saveGame,
  TALKS,
  TENETS,
} from '@/city/story';
import { findHotspot, type Hotspot, LAYOUT, whereIs } from '@/city/world';
import { DISTRICTS, ESTATE, getEstateProject } from '@/config/estate';
import { type Conversation, Dialogue } from './Dialogue';
import { Principles } from './Principles';
import { Sheet } from './Sheet';
import { TransitMap } from './TransitMap';
import { BUTTON, PANEL, PRIMARY } from './ui';

type Phase = 'loading' | 'ready' | 'failed';

export function CityGame() {
  const { polarity } = useTheme();
  const mood: Mood = polarity === 'dark' ? 'night' : 'day';
  const stage = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const city = useRef<CityHandle | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [entered, setEntered] = useState(false);
  const [state, setState] = useState<CityState>(NEW_GAME);
  const [talk, setTalk] = useState<Conversation>();
  const [sheet, setSheet] = useState<'map' | 'principles'>();
  const [focus, setFocus] = useState<Hotspot>();
  const live = useRef({ state, mood, talk, entered });
  live.current = { state, mood, talk, entered };

  const commit = useCallback((next: CityState, near?: string) => {
    live.current.state = next;
    setState(next);
    saveGame(next);
    city.current?.setState(next, near);
  }, []);

  const startTalk = useCallback(
    (hotspot: string) => {
      const { state: now } = live.current;
      setTalk({ hotspot, node: TALKS[hotspot].entry(now) });
      commit(meet(now, hotspot));
    },
    [commit],
  );

  const endTalk = useCallback(() => {
    setTalk(undefined);
    city.current?.setTalking(undefined);
    stage.current?.focus({ preventScroll: true });
  }, []);

  const layout = useCallback(
    (clear: number) => city.current?.setTalking(clear),
    [],
  );

  useEffect(() => {
    const parent = stage.current;
    if (!parent) return;
    let gone = false;
    const saved = loadGame();
    live.current.state = saved;
    setState(saved);
    import('@/city/engine')
      .then(({ startCity }) => {
        if (gone) return;
        city.current = startCity({
          parent,
          state: live.current.state,
          mood: live.current.mood,
          still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          events: {
            onReady: () => {
              city.current?.setMood(live.current.mood);
              setPhase('ready');
            },
            onArrive: (hotspot) => startTalk(hotspot.id),
            onFocus: setFocus,
            onCaptionMove: (x, y) => {
              const tag = caption.current;
              if (!tag) return;
              const half = tag.offsetWidth / 2 + 6;
              const left = Math.min(
                Math.max(x, half),
                parent.clientWidth - half,
              );
              tag.style.transform = `translate(${Math.round(left)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
            },
          },
        });
      })
      .catch(() => {
        if (!gone) setPhase('failed');
      });
    const seen = new IntersectionObserver(([entry]) =>
      city.current?.setRunning(entry.isIntersecting),
    );
    seen.observe(parent);
    return () => {
      gone = true;
      seen.disconnect();
      city.current?.destroy();
      city.current = null;
    };
  }, [startTalk]);

  useEffect(() => {
    city.current?.setMood(mood);
  }, [mood]);

  const choose = (choice: Choice) => {
    const next = applyEffect(state, choice.effect);
    const lit = next.lit && !state.lit;
    if (next !== state) commit(next);
    if (choice.to && talk) {
      setTalk({
        hotspot: talk.hotspot,
        node: choice.to,
        earned: choice.effect?.tenet ?? talk.earned,
      });
      return;
    }
    const finale = talk?.hotspot === 'spire' && next.lit && !lit;
    endTalk();
    if (finale) setSheet('principles');
  };

  const travel = (project: string) => {
    const place = whereIs(project);
    setSheet(undefined);
    setEntered(true);
    if (!place) return;
    if (place.district === state.district) city.current?.goTo(place.hotspot.id);
    else commit({ ...state, district: place.district }, place.hotspot.id);
    stage.current?.focus({ preventScroll: true });
  };

  const enter = () => {
    setEntered(true);
    stage.current?.focus({ preventScroll: true });
  };

  const onKey = (event: React.KeyboardEvent, down: boolean) => {
    if (!entered || talk || event.target !== stage.current) return;
    const key = event.key.toLowerCase();
    const direction = { arrowleft: -1, a: -1, arrowright: 1, d: 1 }[key];
    if (direction && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      city.current?.walk(down ? (direction as -1 | 1) : 0);
    } else if (down && (key === 'enter' || key === ' ' || key === 'e')) {
      event.preventDefault();
      city.current?.interact();
    }
  };

  const district = DISTRICTS.find((d) => d.id === state.district);
  const talking = talk && findHotspot(state.district, talk.hotspot);
  const started = state.met.length > 0;
  const captioned = entered && !talk && focus;

  return (
    <section
      aria-label="The city"
      className="relative isolate h-[calc(100svh-var(--docs-header-height))] min-h-[30rem] overflow-hidden border-b-2 border-edge-strong bg-surface-sunken"
    >
      {entered && <h1 className="sr-only">A city of Ryan Kelly's projects</h1>}
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset is for form controls */}
      <div
        ref={stage}
        role="group"
        tabIndex={entered ? 0 : -1}
        aria-label="Street view. Arrow keys walk, Enter talks to whoever is nearest."
        onClick={(event) => {
          if (entered && !talk) city.current?.tap(event.clientX, event.clientY);
        }}
        onPointerMove={(event) => {
          if (!entered || talk || event.pointerType === 'touch') return;
          const hot = city.current?.hover(event.clientX, event.clientY);
          event.currentTarget.style.cursor = hot ? 'pointer' : 'crosshair';
        }}
        onPointerLeave={() => city.current?.unhover()}
        onKeyDown={(event) => onKey(event, true)}
        onKeyUp={(event) => onKey(event, false)}
        onBlur={() => city.current?.walk(0)}
        className="absolute inset-0 touch-manipulation overflow-hidden outline-none [&_canvas]:[image-rendering:pixelated] focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:inset-1 focus-visible:after:border-2 focus-visible:after:border-accent-primary focus-visible:after:content-['']"
      />

      <div
        ref={caption}
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 left-0 z-10 border-2 border-edge-strong bg-surface-raised px-2.5 py-1 text-center whitespace-nowrap ${captioned ? '' : 'invisible'}`}
      >
        <span className="block text-sm font-bold text-content-primary">
          {focus?.label}
        </span>
        {focus?.project && (
          <span className="block text-sm text-content-secondary">
            {getEstateProject(focus.project)?.name}
          </span>
        )}
      </div>

      {entered && (
        <div
          className={`pointer-events-none absolute inset-x-2 top-2 z-10 flex ${talk ? 'max-sm:hidden' : ''} flex-wrap items-start justify-between gap-2 sm:inset-x-4 sm:top-4`}
        >
          <div className={`${PANEL} max-w-sm px-3 py-2`}>
            <p className="font-display text-base font-black">
              {district?.name}
            </p>
            <p
              aria-live="polite"
              className="text-sm leading-snug text-content-secondary"
            >
              {objective(state)}
            </p>
            {state.items.length > 0 && (
              <p className="mt-1 text-sm text-content-primary">
                Carrying:{' '}
                <strong>
                  {state.items.map((item) => ITEMS[item].name).join(', ')}
                </strong>
              </p>
            )}
          </div>
          <div className="pointer-events-auto flex gap-2">
            <button
              type="button"
              className={BUTTON}
              onClick={() => setSheet('map')}
            >
              Map
            </button>
            <button
              type="button"
              className={BUTTON}
              onClick={() => setSheet('principles')}
            >
              Principles {state.tenets.length}/{TENETS.length}
            </button>
          </div>
          <ul className="pointer-events-auto sr-only focus-within:not-sr-only focus-within:flex focus-within:w-full focus-within:flex-wrap focus-within:gap-2">
            {LAYOUT[state.district].hotspots.map((spot) => (
              <li key={spot.id}>
                <button
                  type="button"
                  className={BUTTON}
                  onClick={() => {
                    city.current?.goTo(spot.id);
                    stage.current?.focus({ preventScroll: true });
                  }}
                >
                  Walk to {spot.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!entered && (
        <div className="absolute inset-0 z-20 grid place-items-end p-3 sm:place-items-center sm:p-6 lg:justify-items-start lg:pl-[7vw]">
          <div className={`${PANEL} w-full max-w-xl p-5 sm:p-8`}>
            <h1 className="font-display text-3xl font-black text-balance sm:text-5xl">
              The Spire has gone dark
            </h1>
            <p className="mt-4 text-base leading-relaxed text-content-secondary">
              This city is made of {ESTATE.length} open source projects by Ryan
              Kelly. Walk the streets, talk to the people who keep them, and
              find the six principles they build by.
            </p>
            {phase === 'failed' && (
              <p role="alert" className="mt-3 text-sm text-intent-danger">
                The city could not start in this browser. Every project is
                listed below.
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              {phase !== 'failed' && (
                <button
                  type="button"
                  onClick={enter}
                  disabled={phase === 'loading'}
                  className={`${PRIMARY} disabled:cursor-wait disabled:opacity-60`}
                >
                  {phase === 'loading'
                    ? 'Building the city'
                    : started
                      ? 'Carry on'
                      : 'Enter the city'}
                </button>
              )}
              <a href="#projects" className={BUTTON}>
                Just show me the projects
              </a>
            </div>
          </div>
        </div>
      )}

      {talk && talking && (
        <Dialogue
          talk={talk}
          look={talking.actor}
          project={talking.project}
          mood={mood}
          state={state}
          onChoose={choose}
          onLayout={layout}
          onClose={endTalk}
        />
      )}

      {sheet === 'map' && (
        <Sheet title="Transit map" onClose={() => setSheet(undefined)}>
          <TransitMap
            here={state.district}
            visited={state.met}
            onTravel={travel}
          />
        </Sheet>
      )}
      {sheet === 'principles' && (
        <Sheet
          title={state.lit ? 'The Spire is lit' : 'The six principles'}
          onClose={() => setSheet(undefined)}
        >
          <Principles found={state.tenets} />
          {started && (
            <button
              type="button"
              className={`${BUTTON} mt-6`}
              onClick={() => {
                commit(NEW_GAME);
                setSheet(undefined);
              }}
            >
              Start over
            </button>
          )}
        </Sheet>
      )}
    </section>
  );
}
