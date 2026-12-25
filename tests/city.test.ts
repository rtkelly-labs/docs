import { describe, expect, it } from 'vitest';
import { hasGlyph } from '../src/city/paint/font';
import {
  applyEffect,
  type CityState,
  isUrgent,
  meet,
  NEW_GAME,
  objective,
  TALKS,
  TENETS,
  visibleChoices,
} from '../src/city/story';
import { hotspotAt, LAYOUT, WORLD_W, whereIs } from '../src/city/world';
import {
  CONNECTIONS,
  DISTRICTS,
  type DistrictId,
  ESTATE,
} from '../src/config/estate';
import { PROJECTS } from '../src/config/projects';

const PRIVATE = ['hearth', 'handoffs', 'experiments', 'obsidian', 'sentric'];
const everyHotspot = Object.values(LAYOUT).flatMap((l) => l.hotspots);

/** Plays every choice from every reachable state, breadth first. */
function explore() {
  const key = (s: CityState) =>
    JSON.stringify([
      s.district,
      [...s.items].sort(),
      [...s.tenets].sort(),
      s.lit,
    ]);
  const seen = new Map<string, CityState>([[key(NEW_GAME), NEW_GAME]]);
  const nodes = new Set<string>();
  const cameFrom = new Map<string, Set<string>>();
  const queue = [NEW_GAME];
  for (let state = queue.pop(); state; state = queue.pop()) {
    for (const { id } of LAYOUT[state.district].hotspots) {
      const talk = TALKS[id];
      const lines: [string, CityState][] = [[talk.entry(state), state]];
      const heard = new Set<string>();
      for (let line = lines.pop(); line; line = lines.pop()) {
        const [node, now] = line;
        if (heard.has(node + key(now))) continue;
        heard.add(node + key(now));
        nodes.add(`${id}/${node}`);
        for (const choice of visibleChoices(talk.nodes[node], now)) {
          const next = applyEffect(now, choice.effect);
          const back = cameFrom.get(key(next)) ?? new Set();
          cameFrom.set(key(next), back.add(key(now)));
          if (!seen.has(key(next))) {
            seen.set(key(next), next);
            queue.push(next);
          }
          if (choice.to) lines.push([choice.to, next]);
        }
      }
    }
  }
  const finishable = new Set(
    [...seen].filter(([, s]) => s.lit).map(([k]) => k),
  );
  for (const k of finishable) {
    for (const before of cameFrom.get(k) ?? []) finishable.add(before);
  }
  return {
    states: [...seen.values()],
    nodes,
    stuck: [...seen.keys()].filter((k) => !finishable.has(k)),
  };
}

describe('the estate', () => {
  it('gives every project one place in the city', () => {
    expect(everyHotspot.flatMap((h) => h.project ?? []).sort()).toEqual(
      ESTATE.map((p) => p.id).sort(),
    );
    for (const project of ESTATE) {
      expect(whereIs(project.id)?.district).toBe(project.district);
    }
  });

  it('links every project documented on this site', () => {
    expect(ESTATE.flatMap((p) => p.docs ?? []).sort()).toEqual(
      PROJECTS.map((p) => `/${p.id}`).sort(),
    );
  });

  it('only connects projects that exist', () => {
    const ids = ESTATE.map((p) => p.id);
    for (const { from, to } of CONNECTIONS) {
      expect(ids).toContain(from);
      expect(ids).toContain(to);
    }
  });

  it('never names a private repository', () => {
    const text = JSON.stringify([ESTATE, CONNECTIONS, TALKS]).toLowerCase();
    for (const name of PRIVATE) expect(text).not.toContain(name);
  });
});

describe('the story', () => {
  const { states, nodes, stuck } = explore();

  it('has a script for every hotspot, and a hotspot for every script', () => {
    expect(new Set(everyHotspot.map((h) => h.id))).toEqual(
      new Set(Object.keys(TALKS)),
    );
  });

  it('leads every choice to a real line, and always offers one', () => {
    for (const talk of Object.values(TALKS)) {
      for (const node of Object.values(talk.nodes)) {
        for (const { to } of node.choices) {
          if (to) expect(talk.nodes).toHaveProperty(to);
        }
        for (const state of states) {
          expect(visibleChoices(node, state).length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('has no line that can never be reached', () => {
    const written = Object.entries(TALKS).flatMap(([id, talk]) =>
      Object.keys(talk.nodes).map((node) => `${id}/${node}`),
    );
    const met = ['porter/again'];
    expect(written.filter((n) => !nodes.has(n) && !met.includes(n))).toEqual(
      [],
    );
  });

  it('can be finished from every state it can get into', () => {
    const won = states.filter((s) => s.lit);
    expect(won.length).toBeGreaterThan(0);
    for (const state of states) {
      for (const tenet of TENETS) {
        const done = state.tenets.includes(tenet.id);
        expect(isUrgent(state, tenet.at)).toBe(!done);
      }
      expect(objective(state)).not.toBe('');
    }
    expect(stuck).toEqual([]);
  });

  it('only lights the Spire once all six principles are found', () => {
    for (const s of states.filter((s) => s.lit)) {
      expect(s.tenets).toHaveLength(TENETS.length);
    }
  });

  it('greets a returning player differently', () => {
    expect(TALKS.porter.entry(meet(NEW_GAME, 'porter'))).toBe('again');
  });
});

describe('the streets', () => {
  it('keeps every hotspot inside the world and clickable', () => {
    for (const { id } of DISTRICTS) {
      for (const spot of LAYOUT[id as DistrictId].hotspots) {
        const [x, y, w, h] = spot.box;
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x + w).toBeLessThanOrEqual(WORLD_W);
        expect(hotspotAt(id, spot.x, y + h / 2)?.id).toBe(spot.id);
      }
    }
  });

  it('only writes signs the bitmap font can draw', () => {
    for (const { signs } of Object.values(LAYOUT)) {
      for (const { text } of signs) {
        expect([...text].filter((c) => !hasGlyph(c))).toEqual([]);
      }
    }
  });
});
