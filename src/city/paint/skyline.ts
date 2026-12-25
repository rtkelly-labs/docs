import type { DistrictId } from '@/config/estate';
import { WORLD_H, WORLD_W } from '../world';
import { Brush } from './kit';
import type { Paints } from './palette';

const HORIZON = 300;

function nightTower(
  b: Brush,
  x: number,
  w: number,
  top: number,
  tone: string[],
  lit: number,
) {
  const [body, edge, hi] = tone;
  const base = HORIZON + 40;
  b.r(x, top, w, base - top, body).r(x, top, 1, base - top, hi);
  b.r(x + w - 3, top, 3, base - top, edge).r(x, top, w, 2, hi);
  if (b.chance(0.5)) {
    const inset = b.int(3, Math.max(4, w / 4));
    const up = b.int(8, 26);
    b.r(x + inset, top - up, w - inset * 2, up, body).r(
      x + inset,
      top - up,
      1,
      up,
      hi,
    );
  }
  if (b.chance(0.6)) {
    const ax = x + b.int(4, w - 5);
    b.r(ax, top - b.int(14, 40), 1, 40, edge);
  }
  for (let y = top + 6; y < base - 6; y += 6) {
    const dark = b.chance(0.25);
    for (let wx = x + 4; wx < x + w - 5; wx += 5) {
      if (!dark && b.chance(lit)) {
        b.r(wx, y, 2, 3, b.pick(b.c.glassLit), b.pick([0.35, 0.6, 0.9]));
      } else b.r(wx, y, 2, 3, b.c.glassDark, 0.6);
    }
  }
}

function dayTower(
  b: Brush,
  x: number,
  w: number,
  top: number,
  tone: string[],
  green: number,
) {
  const [shade, body, light] = tone;
  const base = HORIZON + 40;
  const lean = b.pick([-1, 1]) * b.int(0, 5);
  const crown = w * (0.6 + b.rnd() * 0.6);
  const edge = (t: number, y: number): [number, number] => {
    const k = Math.min(1, (y - top) / crown);
    const half = (w / 2) * Math.sqrt(1 - (1 - k) ** 2);
    const cx = x + w / 2 + lean * (1 - t) ** 2 * 3;
    return [cx - half, cx + half];
  };
  b.shape(top, base, edge, body);
  b.shape(
    top,
    base,
    (t, y) => {
      const [l, r] = edge(t, y);
      return [r - (r - l) * 0.28, r];
    },
    shade,
  );
  b.shape(
    top,
    base,
    (t, y) => {
      const [l, r] = edge(t, y);
      return [l + (r - l) * 0.1, l + (r - l) * 0.24];
    },
    light,
  );
  const step = b.int(7, 11);
  for (let y = top + 14; y < base; y += step) {
    const [l, r] = edge((y - top) / (base - top), y);
    b.r(l + 2, y, r - l - 4, 3, b.c.glassLit[2], 0.55);
    b.r(l + 2, y, (r - l) * 0.35, 1, '#ffffff', 0.8);
    if (b.chance(green)) {
      const [leafLight, leaf] = b.c.leaf;
      const gx = l + b.rnd() * (r - l) * 0.5;
      const gw = 6 + b.rnd() * (r - l) * 0.4;
      b.r(gx, y + 3, gw, 2, leaf, 0.8).r(
        gx + 1,
        y + 2,
        gw * 0.6,
        1,
        leafLight,
        0.9,
      );
    }
  }
}

/** A ring of light floating around a tower, seen from slightly above. */
function halo(b: Brush, cx: number, cy: number, r: number) {
  for (let i = 0; i < r * 7; i++) {
    const a = (i / (r * 7)) * Math.PI * 2;
    const front = Math.sin(a) > -0.15;
    b.r(
      cx + Math.cos(a) * r,
      cy + Math.sin(a) * r * 0.22,
      2,
      2,
      front ? b.c.primary : b.c.glassLit[2],
      front ? 0.85 : 0.35,
    );
    if (front)
      b.r(
        cx + Math.cos(a) * r,
        cy + Math.sin(a) * r * 0.22 - 1,
        2,
        1,
        '#ffffff',
        0.9,
      );
  }
}

export function paintSky(district: DistrictId, paints: Paints) {
  const b = new Brush(WORLD_W, WORLD_H, paints, 11);
  const { c } = b;
  if (district === 'undercity') return paintCavern(b);
  b.gradient(0, 0, WORLD_W, HORIZON + 10, c.sky);
  b.r(0, HORIZON + 10, WORLD_W, WORLD_H, c.sky[5]);
  if (b.night) {
    for (let i = 0; i < 130; i++) {
      b.r(
        b.int(0, WORLD_W),
        b.int(0, 130),
        1,
        1,
        '#c3c3d4',
        b.pick([0.25, 0.5, 0.9]),
      );
    }
    b.disc(700, 74, 44, 44, c.sky[4], 0.35).disc(
      700,
      74,
      34,
      34,
      '#e7b7d6',
      0.95,
    );
    b.disc(692, 68, 24, 22, '#f6d7e6', 0.6);
    for (const [x, y, r] of [
      [712, 84, 7],
      [690, 60, 5],
      [718, 62, 4],
      [696, 92, 4],
    ]) {
      b.disc(x, y, r, r, '#c48bb4', 0.55);
    }
    for (let i = 0; i < 7; i++) {
      const y = 96 + i * 22;
      b.dither(
        0,
        y,
        WORLD_W,
        9,
        c.sky[5],
        (tx, ty) =>
          0.32 * Math.sin(tx * 9 + i * 2) * (1 - Math.abs(ty - 0.5) * 2),
        0.55,
      );
    }
  } else {
    b.disc(730, 78, 60, 60, '#fff6d6', 0.22).disc(
      730,
      78,
      42,
      42,
      '#fff6d6',
      0.4,
    );
    b.disc(730, 78, 27, 27, '#fffbe9');
    for (let i = 0; i < 11; i++) {
      const cx = b.int(0, WORLD_W);
      const cy = b.int(24, 190);
      const s = b.int(12, 30) * (0.6 + cy / 200);
      for (let k = 0; k < 5; k++) {
        b.disc(
          cx + (k - 2) * s * 0.55,
          cy - (k % 2) * s * 0.18,
          s * 0.5,
          s * 0.24,
          '#ffffff',
          0.8,
        );
      }
      b.r(cx - s * 1.4, cy + s * 0.12, s * 2.8, 2, '#ffffff', 0.9);
      b.r(cx - s * 1.1, cy + s * 0.12 + 2, s * 2.2, 1, c.sky[1], 0.5);
    }
  }
  return b.canvas;
}

function paintCavern(b: Brush) {
  if (b.night) {
    b.gradient(0, 0, WORLD_W, WORLD_H, [
      '#04040a',
      '#0b0b1a',
      '#151230',
      '#1d1430',
    ]);
    for (let i = 0; i < 90; i++) {
      const x = b.int(0, WORLD_W);
      const y = b.int(20, 270);
      b.r(
        x,
        y,
        b.int(20, 70),
        b.int(8, 16),
        b.pick(['#12122a', '#0d0d1e', '#191634']),
      );
    }
  } else {
    b.gradient(0, 0, WORLD_W, WORLD_H, [
      '#f7fdff',
      '#e3f4f6',
      '#d2ebe8',
      '#c2e0d8',
    ]);
    for (let x = 20; x < WORLD_W; x += 118) {
      b.soft(x, 34, 84, 236, '#f8fdfd', 6).soft(
        x + 8,
        42,
        68,
        226,
        '#a8def0',
        5,
      );
      b.gradient(x + 12, 46, 60, 220, ['#7fcdf0', '#b9e8f7', '#e7f8f4']);
      b.r(x + 40, 42, 3, 226, '#f8fdfd')
        .r(x + 8, 120, 68, 3, '#f8fdfd')
        .r(x + 8, 196, 68, 3, '#f8fdfd');
      for (let i = 0; i < 4; i++) b.bush(x + 14 + i * 18, 264, b.int(7, 13));
    }
  }
  return b.canvas;
}

export function paintFar(district: DistrictId, paints: Paints) {
  const b = new Brush(WORLD_W, WORLD_H, paints, 23);
  const { c } = b;
  if (district === 'undercity') {
    for (let x = -10; x < WORLD_W; x += 150) {
      if (b.night) {
        b.r(x, 0, 30, HORIZON, '#1c1936')
          .r(x, 0, 2, HORIZON, '#35295a')
          .r(x + 22, 0, 8, HORIZON, '#131126');
        for (let y = 20; y < HORIZON; y += 46)
          b.r(x - 3, y, 36, 5, '#262145').r(x - 3, y + 4, 36, 1, '#0d0c1c');
      } else {
        b.shape(
          0,
          HORIZON,
          (t) => {
            const flare = 34 * Math.max(0, 1 - t * 2.4) ** 2;
            return [x - flare, x + 24 + flare];
          },
          '#ffffff',
        );
        b.shape(
          0,
          HORIZON,
          (t) => {
            const flare = 34 * Math.max(0, 1 - t * 2.4) ** 2;
            return [x + 17, x + 24 + flare];
          },
          '#cfdfe3',
        );
        b.vine(x + 4, 60, 70).vine(x + 14, 40, 110);
      }
    }
    if (b.night) {
      for (const [y, col] of [
        [92, '#3a2f5c'],
        [112, '#2b2748'],
        [148, '#33284e'],
      ] as const) {
        b.r(0, y, WORLD_W, 8, col)
          .r(0, y, WORLD_W, 1, '#5b4a86')
          .r(0, y + 6, WORLD_W, 2, '#141228');
        for (let x = 30; x < WORLD_W; x += 84) b.r(x, y - 2, 6, 12, '#463a6c');
      }
    }
    return b.canvas;
  }
  let x = -12;
  while (x < WORLD_W) {
    const w = b.int(24, 58);
    const top = b.int(84, 196) + Math.round(Math.abs(x - WORLD_W / 2) * 0.06);
    if (b.night) nightTower(b, x, w, top, c.far, 0.2);
    else dayTower(b, x, w, top, c.far, 0.1);
    x += w + b.int(-6, 12);
  }
  if (b.night) {
    b.dither(0, 190, WORLD_W, 130, c.sky[5], (_, t) => t * 0.75, 0.5);
  } else {
    b.dither(0, 170, WORLD_W, 150, '#ffffff', (_, t) => t * 0.8, 0.7);
  }
  return b.canvas;
}

function lakeMid(b: Brush) {
  const { c } = b;
  const level = 226;
  for (let i = 0; i < 9; i++) {
    const cx = i * 130 + b.int(-20, 20);
    const h = b.int(40, 92);
    const tone = b.night ? '#1c1a3a' : '#b9d6e6';
    b.shape(level - h, level + 2, (t) => [cx - 94 * t, cx + 86 * t], tone);
    b.shape(
      level - h,
      level - h * 0.55,
      (t) => [cx - 42 * t, cx + 12 * t],
      b.night ? '#4a3a6e' : '#ffffff',
    );
  }
  b.gradient(0, level, WORLD_W, WORLD_H - level, [
    c.water[0],
    c.water[1],
    c.water[2],
  ]);
  for (let i = 0; i < 420; i++) {
    const y = level + 2 + b.rnd() ** 1.6 * 120;
    const w = 3 + (y - level) * 0.16 * b.rnd();
    b.r(
      b.rnd() * WORLD_W,
      y,
      w,
      1,
      b.pick([c.water[0], c.ice[1], b.night ? c.tertiary : '#ffffff']),
      0.45,
    );
  }
  for (const [x, y, s] of [
    [330, 246, 20],
    [560, 238, 12],
    [760, 250, 26],
    [900, 240, 14],
  ])
    berg(b, x, y, s);
}

/** An iceberg, with its larger half just visible under the water. */
export function berg(b: Brush, x: number, y: number, s: number) {
  const [light, base, dark] = b.c.ice;
  b.shape(
    y,
    y + s * 0.7,
    (t) => [x - s * 1.15 * (1 - t), x + s * 1.2 * (1 - t * 0.9)],
    dark,
  );
  b.dither(x - s * 1.2, y, s * 2.5, s * 0.7, b.c.water[1], 0.55);
  b.shape(y - s * 1.3, y, (t) => [x - s * 0.95 * t ** 0.7, x + s * t], base);
  b.shape(
    y - s * 1.3,
    y,
    (t) => [x - s * 0.95 * t ** 0.7, x - s * 0.2 * t],
    light,
  );
  b.shape(
    y - s * 0.7,
    y,
    (t) => [x + s * 0.3 + s * 0.3 * t, x + s * (0.46 + 0.54 * t)],
    dark,
  );
  b.r(x - s * 1.1, y, s * 2.3, 1, '#ffffff', 0.8);
}

function yardMid(b: Brush) {
  const { c } = b;
  const top = 176;
  const [light, base, dark] = b.night
    ? ['#4a3a6c', '#231d3f', '#151229']
    : ['#ffffff', '#e2edf1', '#b4cbd6'];
  b.r(0, top, WORLD_W, 16, base)
    .r(0, top, WORLD_W, 2, light)
    .r(0, top + 13, WORLD_W, 3, dark);
  for (let x = -20; x < WORLD_W; x += 96) {
    b.shape(
      top + 16,
      HORIZON + 20,
      (t) => {
        const curve = 36 * (1 - Math.min(1, t * 2.4)) ** 2;
        return [x - curve, x + 14 + curve];
      },
      base,
    );
    b.r(x + 10, top + 16, 4, 140, dark);
    b.r(x + 44, top - 44, 2, 44, dark).r(x + 24, top - 44, 42, 1, dark);
    if (!b.night) b.vine(x + 2, top + 14, b.int(20, 60));
  }
  b.cable(0, top - 42, WORLD_W, top - 42, 3, b.night ? c.metal[1] : c.metal[2]);
}

export function paintMid(district: DistrictId, paints: Paints) {
  const b = new Brush(WORLD_W, WORLD_H, paints, 37);
  const { c } = b;
  if (district === 'undercity') {
    const [light, base, dark] = c.metal;
    for (const [y, t] of [
      [58, 12],
      [78, 7],
      [126, 16],
    ]) {
      b.r(0, y, WORLD_W, t, base)
        .r(0, y + 1, WORLD_W, 2, light)
        .r(0, y + t - 3, WORLD_W, 3, dark);
      for (let x = b.int(10, 60); x < WORLD_W; x += b.int(80, 130)) {
        b.r(x, y - 2, 8, t + 4, base)
          .r(x, y - 2, 2, t + 4, light)
          .r(x + 6, y - 2, 2, t + 4, dark);
        if (b.night) b.r(x + 2, y + t + 2, 1, b.int(4, 20), c.success, 0.35);
        else b.vine(x + 3, y + t, b.int(16, 46));
      }
    }
    return b.canvas;
  }
  if (district === 'lakefront') {
    lakeMid(b);
    return b.canvas;
  }
  let x = -20;
  while (x < WORLD_W) {
    const w = b.int(40, 84);
    const top = b.night ? b.int(74, 200) : b.int(46, 190);
    if (b.night) {
      nightTower(b, x, w, top, c.mid, 0.34);
      if (b.chance(0.55)) {
        const col = b.pick([c.primary, c.tertiary, c.secondary, c.violet]);
        const nx = x + b.pick([2, w - 4]);
        const len = b.int(24, 60);
        b.r(nx - 2, top + 12, 6, len + 4, col, 0.12).r(
          nx,
          top + 14,
          2,
          len,
          col,
        );
      }
      if (b.chance(0.4) && w > 50) {
        const col = b.pick([c.primary, c.tertiary, c.warning]);
        const bx = x + 8;
        const by = top + 18;
        b.r(bx - 2, by - 2, w - 12, 26, c.ink).r(bx, by, w - 16, 22, col, 0.28);
        for (let i = 0; i < 4; i++)
          b.r(bx + 3, by + 3 + i * 5, b.int(8, w - 24), 2, col, 0.9);
      }
    } else {
      dayTower(b, x, w, top, c.mid, 0.75);
      if (b.chance(0.4)) halo(b, x + w / 2, top + b.int(26, 60), w * 0.72);
      if (b.chance(0.45)) {
        b.r(x + w / 2, top - 22, 1, 24, c.metal[2]).r(
          x + w / 2 - 2,
          top - 24,
          5,
          3,
          c.primary,
        );
      }
    }
    x += w + b.int(4, 34);
  }
  if (district === 'railyard') yardMid(b);
  if (district === 'square' && !b.night) {
    b.soft(-6, 196, WORLD_W + 12, 7, '#ffffff', 2).r(
      0,
      202,
      WORLD_W,
      2,
      c.metal[2],
    );
    for (let px = 40; px < WORLD_W; px += 120)
      b.shape(
        203,
        HORIZON + 20,
        (t) => [px - 3 - 5 * (1 - t), px + 5 + 5 * (1 - t)],
        '#e3eef3',
      );
  }
  b.dither(
    0,
    210,
    WORLD_W,
    110,
    b.night ? c.sky[3] : '#ffffff',
    (_, t) => t * 0.6,
    0.6,
  );
  return b.canvas;
}

/** Out-of-focus shapes that slide past in front of the street. */
export function paintFront(
  district: DistrictId,
  paints: Paints,
  width: number,
) {
  const b = new Brush(width, WORLD_H, paints, 53);
  const { c } = b;
  if (b.night) {
    b.cable(0, 8, 420, 0, 30, c.ink)
      .cable(300, 0, 820, 16, 38, c.ink)
      .cable(700, 4, width, 0, 34, c.ink);
    if (district !== 'undercity') {
      for (let x = 160; x < width; x += 330) {
        for (let i = 0; i < 5; i++) {
          const lx = x + i * 15;
          b.r(
            lx,
            14 + Math.round(Math.sin((i / 4) * Math.PI) * 10),
            1,
            5,
            c.ink,
          );
          b.r(
            lx - 2,
            18 + Math.round(Math.sin((i / 4) * Math.PI) * 10),
            5,
            6,
            b.pick([c.tertiary, c.warning, c.secondary]),
            0.85,
          );
        }
      }
    }
  } else {
    const [light, base, dark] = c.leaf;
    for (let x = 0; x < width; x += 5) {
      const reach = Math.min(1, (Math.sin(x * 0.0085 + 1) - 0.1) * 1.8);
      const len =
        reach *
        (10 + Math.abs(Math.sin(x * 0.017) * 20) * (0.5 + b.rnd() * 0.5));
      if (len > 1) {
        b.r(x, 0, 5, len, dark).r(x, 0, 4, len - 4, base);
        b.r(x + 1, len - 6, 2, 3, light);
        if (b.chance(0.12))
          b.r(x, len - 3, 3, 3, b.pick([c.tertiary, c.secondary, '#ffffff']));
      }
    }
  }
  return b.canvas;
}
