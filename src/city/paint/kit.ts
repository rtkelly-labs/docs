import { eachCell, GLYPH_H, textWidth } from './font';
import type { Paints } from './palette';

/** Seeded generator, so a street looks the same on every visit. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bayer = (x: number, y: number) =>
  (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

function rgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Pixel-art drawing on a 2D canvas: whole pixels, flat colours, no smoothing. */
export class Brush {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly c: Paints;
  readonly night: boolean;
  rnd: () => number;

  constructor(w: number, h: number, paints: Paints, seed = 1) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = w;
    this.canvas.height = h;
    const ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('2D canvas is not available');
    ctx.imageSmoothingEnabled = false;
    this.ctx = ctx;
    this.c = paints;
    this.night = paints.mood === 'night';
    this.rnd = seeded(seed);
  }

  int(min: number, max: number) {
    return Math.floor(min + this.rnd() * (max - min + 1));
  }
  pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.rnd() * list.length)];
  }
  chance(p: number) {
    return this.rnd() < p;
  }

  r(x: number, y: number, w: number, h: number, color: string, alpha = 1) {
    if (w <= 0 || h <= 0) return this;
    this.ctx.globalAlpha = alpha;
    this.ctx.fillStyle = color;
    this.ctx.fillRect(
      Math.round(x),
      Math.round(y),
      Math.round(w),
      Math.round(h),
    );
    this.ctx.globalAlpha = 1;
    return this;
  }

  /** Rectangle with its corners stepped off, the pixel version of a radius. */
  soft(x: number, y: number, w: number, h: number, color: string, cut = 2) {
    for (let i = 0; i < cut; i++) {
      const inset = cut - i;
      this.r(x + inset, y + i, w - inset * 2, 1, color);
      this.r(x + inset, y + h - 1 - i, w - inset * 2, 1, color);
    }
    return this.r(x, y + cut, w, h - cut * 2, color);
  }

  frame(x: number, y: number, w: number, h: number, color: string, t = 1) {
    return this.r(x, y, w, t, color)
      .r(x, y + h - t, w, t, color)
      .r(x, y, t, h, color)
      .r(x + w - t, y, t, h, color);
  }

  line(x0: number, y0: number, x1: number, y1: number, color: string, t = 1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      this.r(
        x0 + ((x1 - x0) * i) / steps,
        y0 + ((y1 - y0) * i) / steps,
        t,
        t,
        color,
      );
    }
    return this;
  }

  /** A hanging cable between two points. */
  cable(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    sag: number,
    c: string,
  ) {
    const steps = Math.max(Math.abs(x1 - x0), 1);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      this.r(
        x0 + (x1 - x0) * t,
        y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag,
        1,
        1,
        c,
      );
    }
    return this;
  }

  disc(cx: number, cy: number, rx: number, ry: number, color: string, a = 1) {
    for (let y = -Math.floor(ry); y <= ry; y++) {
      const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)));
      this.r(cx - half, cy + y, half * 2 + 1, 1, color, a);
    }
    return this;
  }

  ring(cx: number, cy: number, r: number, color: string, t = 1) {
    const steps = Math.ceil(r * 7);
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      this.r(cx + Math.cos(a) * r, cy + Math.sin(a) * r, t, t, color);
    }
    return this;
  }

  /** Filled column shape: `edge(y)` gives [left, right] for each row. */
  shape(
    y0: number,
    y1: number,
    edge: (t: number, y: number) => [number, number],
    color: string | ((t: number) => string),
  ) {
    for (let y = Math.round(y0); y < y1; y++) {
      const t = (y - y0) / Math.max(1, y1 - y0);
      const [a, b] = edge(t, y);
      this.r(a, y, b - a, 1, typeof color === 'string' ? color : color(t));
    }
    return this;
  }

  /** Vertical gradient through `stops`, dithered between neighbours. */
  gradient(x: number, y: number, w: number, h: number, stops: string[]) {
    const image = this.ctx.getImageData(x, y, w, h);
    const colors = stops.map(rgb);
    for (let row = 0; row < h; row++) {
      const pos = (row / h) * (colors.length - 1);
      const base = Math.floor(pos);
      for (let col = 0; col < w; col++) {
        const at = pos - base > bayer(x + col, y + row) ? base + 1 : base;
        const [r, g, b] = colors[Math.min(at, colors.length - 1)];
        image.data.set([r, g, b, 255], (row * w + col) * 4);
      }
    }
    this.ctx.putImageData(image, x, y);
    return this;
  }

  /** Sprinkles `color` over an area at the given density, on the dither grid. */
  dither(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    density: number | ((tx: number, ty: number) => number),
    alpha = 1,
  ) {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const d = typeof density === 'number' ? density : density(i / w, j / h);
        if (d > bayer(x + i, y + j)) this.r(x + i, y + j, 1, 1, color, alpha);
      }
    }
    return this;
  }

  speckle(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    n: number,
  ) {
    for (let i = 0; i < n; i++) {
      this.r(x + this.rnd() * w, y + this.rnd() * h, this.int(1, 3), 1, color);
    }
    return this;
  }

  text(text: string, x: number, y: number, color: string, scale = 1) {
    eachCell(text, (cx, cy) =>
      this.r(x + cx * scale, y + cy * scale, scale, scale, color),
    );
    return this;
  }
  textMid(text: string, cx: number, y: number, color: string, scale = 1) {
    return this.text(text, cx - textWidth(text, scale) / 2, y, color, scale);
  }

  /** A round pool of light in flat steps. */
  pool(cx: number, cy: number, rx: number, ry: number, color: string, a = 0.1) {
    for (const k of [1, 0.72, 0.44])
      this.disc(cx, cy, rx * k, ry * k, color, a);
    return this;
  }

  /** A cone of light falling from a lamp. */
  beam(
    x: number,
    y: number,
    w0: number,
    w1: number,
    h: number,
    c: string,
    a: number,
  ) {
    this.ctx.globalAlpha = 1;
    for (let j = 0; j < h; j += 2) {
      const half = (w0 + ((w1 - w0) * j) / h) / 2;
      this.r(x - half, y + j, half * 2, 2, c, a * (1 - (j / h) * 0.7));
    }
    return this;
  }

  bush(cx: number, cy: number, size: number) {
    const [light, base, dark] = this.c.leaf;
    this.disc(cx, cy, size, size * 0.7, dark);
    this.disc(cx - 1, cy - 1, size - 1, size * 0.6, base);
    for (let i = 0; i < size * 2; i++) {
      const a = this.rnd() * Math.PI * 2;
      const d = this.rnd() * size * 0.8;
      this.r(
        cx + Math.cos(a) * d - 1,
        cy + Math.sin(a) * d * 0.6 - 1,
        this.int(1, 2),
        1,
        this.chance(0.6) ? light : dark,
      );
    }
    return this;
  }

  vine(x: number, y: number, len: number) {
    const [light, base, dark] = this.c.leaf;
    for (let i = 0; i < len; i++) {
      const wob = Math.round(Math.sin(i * 0.5 + x) * 1.2);
      this.r(x + wob, y + i, 1, 1, dark);
      if (i % 2 === 0) {
        this.r(x + wob + (i % 4 ? 1 : -2), y + i, 2, 1, i % 3 ? base : light);
      }
    }
    return this;
  }

  tree(x: number, ground: number, h: number) {
    const [, trunk, shade] = this.c.wood;
    this.r(x - 1, ground - h * 0.5, 3, h * 0.5, trunk);
    this.r(x + 1, ground - h * 0.5, 1, h * 0.5, shade);
    const s = h * 0.3;
    this.bush(x - s * 0.7, ground - h * 0.52, s * 0.8);
    this.bush(x + s * 0.8, ground - h * 0.56, s * 0.8);
    this.bush(x, ground - h * 0.74, s);
    return this;
  }
}

/** Light text sign on its own canvas, with a halo in flat steps after dark. */
export function paintSign(
  text: string,
  color: string,
  paints: Paints,
  opts: { scale?: number; vertical?: boolean } = {},
): HTMLCanvasElement {
  const { scale = 1, vertical = false } = opts;
  const pad = 7;
  const step = GLYPH_H * scale + 2;
  const w = (vertical ? 5 * scale : textWidth(text, scale)) + pad * 2;
  const h = (vertical ? text.length * step - 2 : GLYPH_H * scale) + pad * 2;
  const b = new Brush(w, h, paints);
  const draw = (dx: number, dy: number, c: string, alpha: number) => {
    b.ctx.globalAlpha = alpha;
    const put = (word: string, ox: number, oy: number) =>
      eachCell(word, (cx, cy) =>
        b.r(ox + cx * scale + dx, oy + cy * scale + dy, scale, scale, c, alpha),
      );
    if (vertical) {
      [...text].forEach((ch, i) => {
        put(ch, pad, pad + i * step);
      });
    } else put(text, pad, pad);
  };
  if (b.night) {
    for (const [d, a] of [
      [4, 0.035],
      [2, 0.07],
      [1, 0.12],
    ]) {
      for (const [ox, oy] of [
        [-d, 0],
        [d, 0],
        [0, -d],
        [0, d],
        [-d, -d],
        [d, d],
        [-d, d],
        [d, -d],
      ]) {
        draw(ox, oy, color, a);
      }
    }
  }
  draw(0, 0, color, 1);
  return b.canvas;
}
