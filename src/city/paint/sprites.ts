import { Brush } from './kit';
import type { Paints } from './palette';

const make = (w: number, h: number, p: Paints, draw: (b: Brush) => void) => {
  const b = new Brush(w, h, p, 5);
  draw(b);
  return b.canvas;
};

/** Small moving things, painted once per mood. Keys double as texture names. */
export const SPRITES = {
  pod: (p: Paints) =>
    make(26, 10, p, (b) => {
      const { c } = b;
      if (b.night) {
        b.r(3, 4, 20, 4, '#23233f')
          .r(7, 2, 10, 3, '#34345a')
          .r(9, 2, 6, 2, c.glassLit[2]);
        b.r(0, 5, 3, 2, c.tertiary)
          .r(23, 5, 3, 2, c.glassLit[0])
          .r(5, 8, 16, 1, c.primary, 0.7);
      } else {
        b.soft(2, 2, 22, 6, '#ffffff', 2).soft(8, 1, 11, 4, c.glassLit[2], 1);
        b.r(4, 7, 18, 1, c.metal[2]).r(6, 9, 14, 1, c.primary, 0.5);
      }
    }),
  airship: (p: Paints) =>
    make(96, 38, p, (b) => {
      const { c } = b;
      const [light, base, dark] = b.night
        ? ['#4d4676', '#2e2a50', '#1b1834']
        : ['#ffffff', '#e8f1f5', '#b9cfdb'];
      b.disc(48, 15, 45, 13, dark)
        .disc(48, 14, 45, 12, base)
        .disc(46, 10, 36, 6, light);
      b.r(2, 6, 10, 4, c.tertiary).r(2, 20, 10, 4, c.tertiary);
      b.soft(34, 28, 28, 7, b.night ? '#1b1834' : c.metal[2], 2);
      for (let i = 0; i < 5; i++) b.r(37 + i * 5, 30, 3, 2, c.glassLit[0]);
      b.textMid('READ THE DOCS', 48, 12, b.night ? c.primary : c.primary);
    }),
  train: (p: Paints) =>
    make(236, 20, p, (b) => {
      const { c } = b;
      for (let i = 0; i < 4; i++) {
        const x = i * 59;
        b.soft(x, 2, 57, 15, b.night ? '#2b2b4c' : '#ffffff', 3);
        b.r(x + 2, 13, 53, 2, i % 2 ? c.tertiary : c.success);
        for (let k = 0; k < 6; k++)
          b.r(x + 5 + k * 8, 5, 6, 5, c.glassLit[b.night ? k % 2 : 2]);
        b.r(x + 6, 17, 8, 2, c.ink).r(x + 42, 17, 8, 2, c.ink);
      }
    }),
  puff: (p: Paints) =>
    make(18, 14, p, (b) => {
      b.disc(8, 8, 6, 4, '#8d88ad', 0.5)
        .disc(5, 7, 4, 3, '#b4b0cc', 0.5)
        .disc(11, 6, 5, 4, '#a09bc0', 0.5);
    }),
  rain: (p: Paints) =>
    make(3, 11, p, (b) => {
      for (let i = 0; i < 11; i++)
        b.r(2 - Math.floor(i / 5), i, 1, 1, '#9fc4e8', 0.2 + i * 0.045);
    }),
  petal: (p: Paints) =>
    make(3, 2, p, (b) => {
      b.r(0, 0, 2, 1, '#ffb3c7').r(1, 1, 2, 1, '#ff8fae');
    }),
  mote: (p: Paints) =>
    make(2, 2, p, (b) => {
      b.r(0, 0, 2, 2, b.night ? b.c.warning : '#ffffff', 0.8);
    }),
  glint: (p: Paints) =>
    make(12, 1, p, (b) => {
      b.r(0, 0, 12, 1, b.night ? b.c.ice[1] : '#ffffff', 0.75);
    }),
  urgent: (p: Paints) =>
    make(13, 15, p, (b) => {
      b.shape(0, 7, (t) => [6 - 6 * t, 7 + 6 * t], b.c.ink);
      b.shape(7, 14, (t) => [6 * t, 13 - 6 * t], b.c.ink);
      b.shape(2, 7, (t) => [6 - 4 * t, 7 + 4 * t], b.c.secondary);
      b.shape(7, 12, (t) => [2 + 4 * t, 11 - 4 * t], b.c.secondary);
      b.r(6, 4, 1, 4, b.c.ink).r(6, 9, 1, 1, b.c.ink);
    }),
  fresh: (p: Paints) =>
    make(9, 9, p, (b) => {
      b.shape(0, 4, (t) => [4 - 4 * t, 5 + 4 * t], b.c.ink).shape(
        4,
        9,
        (t) => [4 * t, 9 - 4 * t],
        b.c.ink,
      );
      b.shape(2, 4, (t) => [4 - 2 * t, 5 + 2 * t], b.c.primary).shape(
        4,
        7,
        (t) => [2 + 2 * t, 7 - 2 * t],
        b.c.primary,
      );
    }),
  cursor: (p: Paints) =>
    make(17, 7, p, (b) => {
      b.r(0, 0, 4, 1, b.c.primary)
        .r(0, 0, 1, 3, b.c.primary)
        .r(13, 0, 4, 1, b.c.primary)
        .r(16, 0, 1, 3, b.c.primary);
      b.r(0, 6, 4, 1, b.c.primary)
        .r(0, 4, 1, 3, b.c.primary)
        .r(13, 6, 4, 1, b.c.primary)
        .r(16, 4, 1, 3, b.c.primary);
    }),
  rail: (p: Paints) =>
    make(170, 34, p, (b) => {
      const [light, base, dark] = b.c.metal;
      for (let x = 2; x < 168; x += 27)
        b.r(x, 3, 5, 30, base)
          .r(x, 3, 1, 30, light)
          .r(x + 4, 3, 1, 30, dark);
      for (const y of [5, 17])
        b.r(0, y, 170, 5, b.c.secondary)
          .r(0, y, 170, 1, '#ffffff', 0.6)
          .r(0, y + 4, 170, 1, dark);
    }),
  piston: (p: Paints) =>
    make(60, 12, p, (b) => {
      const [light, base, dark] = b.c.metal;
      b.r(0, 0, 60, 12, base).r(0, 0, 60, 2, light).r(0, 9, 60, 3, dark);
      for (let i = 0; i < 6; i++) b.r(4 + i * 9, 4, 6, 4, b.c.secondary);
    }),
  plate: (p: Paints) =>
    make(16, 5, p, (b) => {
      b.r(0, 0, 16, 5, b.c.secondary)
        .r(2, 1, 5, 1, b.c.ink)
        .r(9, 1, 5, 1, b.c.ink)
        .r(2, 3, 5, 1, b.c.ink)
        .r(9, 3, 5, 1, b.c.ink);
    }),
  beacon: (p: Paints) =>
    make(74, 200, p, (b) => {
      const col = b.night ? b.c.primary : b.c.secondary;
      for (const [half, a] of [
        [36, 0.08],
        [24, 0.12],
        [13, 0.2],
        [5, 0.5],
      ] as const)
        b.r(37 - half, 0, half * 2, 200, col, a);
      for (let y = 8; y < 200; y += 14)
        b.r(22, y, 4, 5, '#ffffff', 0.9).r(48, y, 4, 5, '#ffffff', 0.9);
    }),
  sockets: (p: Paints) =>
    make(18, 38, p, (b) => {
      [
        b.c.primary,
        b.c.success,
        b.c.secondary,
        b.c.tertiary,
        b.c.warning,
        b.c.violet,
      ].forEach((col, i) => {
        b.r((i % 2) * 15 - (i % 2) * 3, Math.floor(i / 2) * 14, 6, 8, col).r(
          (i % 2) * 12 + 1,
          Math.floor(i / 2) * 14 + 1,
          2,
          3,
          '#ffffff',
        );
      });
    }),
} satisfies Record<string, (p: Paints) => HTMLCanvasElement>;

export type SpriteKey = keyof typeof SPRITES;
