import { Brush } from './kit';
import { type Mood, PAINTS, type Paints } from './palette';

type Accent =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'success'
  | 'warning'
  | 'violet';
type Head =
  | 'hood'
  | 'cap'
  | 'hardhat'
  | 'bun'
  | 'mohawk'
  | 'short'
  | 'beanie'
  | 'peaked'
  | 'long';

export interface ActorLook {
  kind?: 'person' | 'robot' | 'cabinet';
  head?: Head;
  skin?: number;
  hair?: string;
  accent: Accent;
  /** Coat colour, by mood. */
  coat: [night: string, day: string];
  apron?: boolean;
  goggles?: boolean;
  beard?: boolean;
  wide?: boolean;
  prop?:
    | 'brush'
    | 'lever'
    | 'clipboard'
    | 'lantern'
    | 'wrench'
    | 'mic'
    | 'pole'
    | 'loupe'
    | 'mallet';
}

export const ACTOR_W = 34;
export const ACTOR_H = 54;
export const WALK_FRAMES = 6;

const SKIN: [string, string][] = [
  ['#f0c6a0', '#c98f6c'],
  ['#c98a5e', '#96603f'],
  ['#8a5a3c', '#5f3b28'],
  ['#e3ad86', '#b27a58'],
];

const STRIDE = [
  [0, 0, 0],
  [4, -4, 0],
  [2, -3, 1],
  [0, 0, 0],
  [-4, 4, 0],
  [-3, 2, 1],
] as const;

function outline(b: Brush, color: string) {
  const { width: w, height: h } = b.canvas;
  const { data } = b.ctx.getImageData(0, 0, w, h);
  const solid = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 200;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (solid(x, y)) continue;
      if (
        solid(x - 1, y) ||
        solid(x + 1, y) ||
        solid(x, y - 1) ||
        solid(x, y + 1)
      )
        b.r(x, y, 1, 1, color);
    }
  }
}

function shade(hex: string, k: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const f = (v: number) =>
    Math.max(
      0,
      Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))),
    );
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255]
    .map((v) => f(v).toString(16).padStart(2, '0'))
    .join('')}`;
}

function head(b: Brush, look: ActorLook, x: number, y: number, coat: string) {
  const c = b.c;
  const [skin, skinDark] = SKIN[look.skin ?? 0];
  const hair = look.hair ?? '#2b1d1a';
  const hairLight = shade(hair, 0.25);
  const accent = c[look.accent];
  b.r(x + 4, y + 10, 4, 4, skinDark);
  b.r(x + 1, y + 1, 10, 10, skin).r(x + 2, y + 11, 8, 1, skin);
  b.r(x + 1, y + 2, 2, 9, skinDark);
  b.r(x + 6, y + 5, 1, 2, '#1a1420').r(x + 9, y + 5, 1, 2, '#1a1420');
  b.r(x + 11, y + 6, 1, 2, skin);
  b.r(x + 7, y + 9, 2, 1, skinDark);
  switch (look.head) {
    case 'hood':
      b.r(x - 1, y - 2, 11, 5, coat).r(x - 2, y, 5, 13, coat);
      b.r(x, y - 3, 8, 1, coat).r(x + 2, y + 2, 1, 9, shade(coat, -0.35));
      b.r(x, y - 2, 8, 1, shade(coat, 0.2));
      break;
    case 'cap':
      b.r(x, y - 1, 11, 4, accent).r(x + 9, y + 2, 5, 1, shade(accent, -0.3));
      b.r(x, y + 3, 2, 4, hair);
      break;
    case 'hardhat':
      b.r(x + 1, y - 2, 9, 2, c.secondary).r(x, y, 11, 3, c.secondary);
      b.r(x - 1, y + 3, 14, 1, shade(c.secondary, -0.3));
      b.r(x + 2, y - 1, 5, 1, shade(c.secondary, 0.45));
      break;
    case 'bun':
      b.r(x, y - 1, 11, 4, hair).r(x, y + 2, 3, 6, hair);
      b.r(x - 2, y - 4, 6, 5, hair).r(x - 1, y - 3, 2, 1, hairLight);
      b.r(x + 4, y, 5, 1, hairLight);
      break;
    case 'mohawk':
      b.r(x + 2, y - 5, 7, 6, accent).r(x, y - 3, 3, 6, accent);
      b.r(x + 4, y - 6, 3, 1, shade(accent, 0.3));
      b.r(x, y + 1, 2, 4, shade(skinDark, -0.2));
      break;
    case 'beanie':
      b.r(x + 1, y - 3, 9, 4, accent).r(x, y, 11, 3, shade(accent, -0.25));
      b.r(x + 4, y - 5, 3, 2, shade(accent, 0.3));
      break;
    case 'peaked':
      b.r(x - 1, y - 3, 12, 3, coat).r(x, y, 11, 2, accent);
      b.r(x + 8, y + 2, 6, 1, c.ink).r(x + 7, y - 2, 2, 1, c.secondary);
      break;
    case 'long':
      b.r(x, y - 2, 11, 4, hair).r(x - 1, y, 4, 15, hair);
      b.r(x + 3, y - 1, 5, 1, hairLight).r(x, y + 3, 1, 9, hairLight);
      break;
    default:
      b.r(x, y - 1, 11, 3, hair).r(x, y + 2, 3, 4, hair);
      b.r(x + 3, y - 2, 7, 1, hair).r(x + 4, y, 5, 1, hairLight);
  }
  if (look.goggles) {
    b.r(x + 1, y + 4, 11, 4, c.ink).r(x + 5, y + 5, 3, 2, accent);
    b.r(x + 9, y + 5, 2, 2, accent).r(x + 5, y + 5, 1, 1, '#ffffff');
  }
  if (look.beard) {
    b.r(x + 3, y + 8, 8, 4, hair).r(x + 5, y + 12, 5, 2, hair);
    b.r(x + 7, y + 9, 2, 1, skinDark);
  }
}

function prop(b: Brush, look: ActorLook, x: number, y: number) {
  const c = b.c;
  const accent = c[look.accent];
  switch (look.prop) {
    case 'brush':
      b.r(x, y - 9, 2, 12, c.wood[1]).r(x - 1, y - 14, 4, 5, accent);
      break;
    case 'lever':
      b.r(x + 1, y - 14, 2, 30, c.metal[0]).r(x, y - 17, 4, 4, accent);
      break;
    case 'clipboard':
      b.r(x - 1, y - 5, 7, 9, c.wood[1]).r(x, y - 4, 5, 7, c.paper);
      b.r(x + 1, y - 2, 3, 1, c.ink).r(x + 1, y, 3, 1, c.ink);
      break;
    case 'lantern':
      b.r(x + 1, y, 1, 4, c.metal[0]).r(x - 1, y + 3, 5, 7, c.metal[2]);
      b.r(x, y + 4, 3, 5, c.secondary);
      break;
    case 'wrench':
      b.r(x + 1, y - 7, 2, 11, c.metal[0]).r(x - 1, y - 10, 2, 4, c.metal[0]);
      b.r(x + 3, y - 10, 2, 4, c.metal[0]);
      break;
    case 'mic':
      b.r(x, y - 5, 2, 7, c.metal[1]).r(x - 1, y - 9, 4, 4, c.metal[0]);
      break;
    case 'pole':
      b.r(x + 1, y - 26, 2, 42, c.wood[1]).r(x + 3, y - 26, 4, 2, c.metal[0]);
      break;
    case 'loupe':
      b.r(x, y - 1, 2, 5, c.wood[1]).ring(x + 1, y - 5, 4, c.metal[0]);
      b.r(x, y - 6, 2, 2, c.glassLit[0]);
      break;
    case 'mallet':
      b.r(x + 1, y - 6, 2, 11, c.wood[0]).r(x - 3, y - 11, 10, 6, c.wood[1]);
      break;
  }
}

function person(b: Brush, look: ActorLook, frame: number, idle: number) {
  const c = b.c;
  const coat = look.coat[b.night ? 0 : 1];
  const light = shade(coat, 0.18);
  const dark = shade(coat, -0.32);
  const accent = c[look.accent];
  const [front, back, bob] = STRIDE[frame];
  const wide = look.wide ? 2 : 0;
  const top = 4 + bob;
  const trousers = b.night ? '#1b1b2c' : '#51657a';
  const boot = b.night ? '#0d0d18' : '#33404f';
  const leg = (dx: number, col: string) => {
    b.r(13 + dx / 2, 36, 6, 7, col).r(13 + dx, 43, 5, 6, col);
    b.r(12 + dx, 48, 8, 4, boot).r(12 + dx, 51, 9, 1, shade(boot, 0.3));
  };
  leg(back - 1, shade(trousers, -0.3));
  leg(front + 2, trousers);
  const swing = frame ? Math.round(back / 2) : 0;
  b.r(9 - wide + swing, top + 16 + idle, 4, 13, dark);
  b.r(10 - wide, top + 14 + idle, 14 + wide * 2, 17, coat);
  b.r(9 - wide, top + 27, 16 + wide * 2, 8 - bob, coat);
  b.r(10 - wide, top + 14 + idle, 3, 21 - bob, dark);
  b.r(20 + wide, top + 15 + idle, 2, 18, light);
  b.r(17, top + 15 + idle, 1, 19, dark);
  b.r(12, top + 13 + idle, 11, 3, look.prop ? accent : light);
  b.r(9 - wide, top + 34 - bob, 16 + wide * 2, 1, accent);
  if (look.apron) {
    b.r(14, top + 20 + idle, 9 + wide, 15, c.paper);
    b.r(15, top + 26, 3, 2, accent).r(19, top + 30, 2, 3, c.secondary);
  }
  const armX = 20 + wide + Math.round(front / 2);
  if (look.prop) {
    prop(b, look, 26 + wide, top + 21 + idle);
    b.r(20 + wide, top + 17 + idle, 4, 6, light);
    b.r(22 + wide, top + 21 + idle, 5, 4, light);
    b.r(26 + wide, top + 21 + idle, 3, 4, SKIN[look.skin ?? 0][0]);
  } else {
    b.r(armX, top + 17 + idle, 4, 11, light);
    b.r(armX, top + 28 + idle, 4, 3, SKIN[look.skin ?? 0][0]);
  }
  head(b, look, 11, top + 2 + idle, coat);
}

function robot(b: Brush, look: ActorLook, idle: number) {
  const [light, base, dark] = b.c.metal;
  const accent = b.c[look.accent];
  b.r(12, 44, 4, 6, dark).r(20, 44, 4, 6, dark);
  b.r(9, 48, 18, 4, base).r(9, 51, 18, 1, dark);
  b.r(8, 24 + idle, 20, 20, base).r(8, 24 + idle, 4, 20, dark);
  b.r(25, 25 + idle, 2, 18, light).r(13, 28 + idle, 11, 9, b.c.board);
  b.r(15, 30 + idle, 7, 1, accent).r(15, 33 + idle, 4, 1, accent);
  b.r(16, 21 + idle, 5, 4, dark);
  b.r(9, 8 + idle, 18, 13, base).r(9, 8 + idle, 18, 2, light);
  b.r(9, 10 + idle, 3, 11, dark).r(13, 12 + idle, 13, 5, b.c.ink);
  b.r(16, 13 + idle, 3, 3, accent).r(22, 13 + idle, 3, 3, accent);
  b.r(17, 3 + idle, 1, 5, light).r(16, 1 + idle, 3, 3, accent);
}

function cabinet(b: Brush, look: ActorLook, idle: number) {
  const accent = b.c[look.accent];
  const [light, base, dark] = b.c.wall.b;
  b.r(5, 2, 24, 50, base).r(5, 2, 4, 50, dark).r(26, 2, 3, 50, light);
  b.r(7, 4, 20, 7, accent).textMid('MAZE', 17, 4, b.c.board);
  b.r(9, 14, 16, 14, b.c.ink);
  for (const [x, y, w, h] of [
    [10, 15, 9, 1],
    [18, 15, 1, 5],
    [12, 18, 4, 1],
    [12, 18, 1, 7],
    [15, 21, 6, 1],
    [21, 17, 1, 8],
    [12, 25, 7, 1],
    [23, 15, 1, 11],
  ])
    b.r(x, y, w, h, b.c.success);
  b.r(idle ? 19 : 14, 23, 2, 2, b.c.secondary);
  b.r(6, 30, 23, 4, dark)
    .r(11, 29, 2, 3, b.c.tertiary)
    .r(20, 30, 2, 2, b.c.primary);
  b.r(14, 39, 6, 7, dark).r(16, 41, 2, 3, b.c.secondary);
}

/** Paints one frame: 0 to 5 walk, 6 is the second idle pose. */
export function paintActor(look: ActorLook, frame: number, paints: Paints) {
  const b = new Brush(ACTOR_W, ACTOR_H, paints, 7);
  const idle = frame === WALK_FRAMES ? 1 : 0;
  if (look.kind === 'robot') robot(b, look, idle);
  else if (look.kind === 'cabinet') cabinet(b, look, idle);
  else person(b, look, idle ? 0 : frame, idle);
  outline(b, paints.ink);
  return b.canvas;
}

/** Head-and-shoulders crop for the dialogue panel. */
export function paintPortrait(
  target: HTMLCanvasElement,
  look: ActorLook,
  mood: Mood,
) {
  const size = 32;
  target.width = size;
  target.height = size;
  const ctx = target.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(paintActor(look, 0, PAINTS[mood]), 1, 0, 32, 32, 0, 1, 32, 32);
}
