import type { DistrictId } from '@/config/estate';
import { GROUND as G, WORLD_H, WORLD_W } from '../world';
import { Brush } from './kit';
import type { Paints } from './palette';
import { berg } from './skyline';

type Wall = keyof Paints['wall'];

/** A building shell from `x` to `x + w`, `h` tall, standing on the pavement. */
function block(b: Brush, x: number, w: number, h: number, wall: Wall) {
  const { c } = b;
  const [light, base, dark] = c.wall[wall];
  const top = G - h;
  if (b.night) {
    b.r(x, top, w, h, base);
    for (let y = top + 6; y < G; y += 6) {
      b.r(x, y, w, 1, dark, 0.55);
      for (let bx = x + ((y / 6) % 2) * 6; bx < x + w; bx += 12)
        b.r(bx, y + 1, 1, 5, dark, 0.4);
    }
    b.speckle(x + 2, top + 4, w - 4, h - 8, light, w * 0.5);
    b.r(x, top, 2, h, light).r(x + w - 6, top, 6, h, dark, 0.75);
    b.r(x - 3, top - 5, w + 6, 6, light).r(x - 3, top, w + 6, 2, c.ink);
    b.dither(x, G - 46, w, 46, c.ink, (_, t) => t * 0.6, 0.6);
    for (let i = 0; i < w / 26; i++) {
      const sx = x + b.int(6, w - 8);
      b.dither(
        sx,
        top + 2,
        b.int(3, 7),
        b.int(20, 60),
        c.ink,
        (_, t) => 0.55 * (1 - t),
        0.6,
      );
    }
  } else {
    b.soft(x, top, w, h + 4, base, 5);
    b.r(x, top + 5, 3, h - 5, light).r(
      x + w - 10,
      top + 5,
      10,
      h - 5,
      dark,
      0.45,
    );
    for (let y = top + 30; y < G - 70; y += 26) b.r(x, y, w, 1, dark, 0.5);
    b.soft(x - 5, top - 6, w + 10, 9, light, 2).r(
      x - 3,
      top + 2,
      w + 6,
      1,
      dark,
    );
    for (let y = top + 4; y < G; y++) {
      const wide = 9 + Math.round(3 * Math.sin((y - top) * 0.035));
      b.r(x + w - wide, y, wide + 2, 1, c.glassLit[2]).r(
        x + w - wide + 2,
        y,
        2,
        1,
        '#ffffff',
        0.8,
      );
      if ((y - top) % 13 === 0)
        b.r(x + w - wide - 1, y, wide + 3, 2, '#ffffff');
    }
    for (let i = 0; i < 4; i++) {
      const fx = x + w * 0.18 + i * 13;
      b.shape(
        top - 24,
        top - 8,
        (t) => [fx + 9 - 9 * t, fx + 20 - 9 * t],
        c.glassDark,
      );
      b.line(fx + 9, top - 24, fx, top - 9, '#ffffff').line(
        fx + 14,
        top - 24,
        fx + 6,
        top - 9,
        c.glassLit[0],
      );
    }
    for (let i = 0; i < w / 13; i++)
      b.bush(x + 6 + i * 13 + b.int(-3, 3), top - 8, b.int(4, 8));
    for (let i = 0; i < 4; i++)
      b.vine(
        x + b.pick([b.int(2, 14), w - b.int(4, 16)]),
        top + 2,
        b.int(18, 60),
      );
  }
  return top;
}

/** Paste-ups and drips on a wall nobody has cleaned for a while. */
function posters(b: Brush, x: number, y: number, n: number) {
  if (!b.night) return;
  const { c } = b;
  for (let i = 0; i < n; i++) {
    const px = x + i * 11;
    const py = y + b.int(-2, 3);
    const col = b.pick([
      c.tertiary,
      c.primary,
      c.secondary,
      c.violet,
      c.warning,
    ]);
    b.r(px, py, 9, 13, '#8d879f')
      .r(px + 1, py + 1, 7, 6, col, 0.55)
      .r(px + 1, py + 8, 6, 1, c.ink)
      .r(px + 1, py + 10, 4, 1, c.ink);
    if (b.chance(0.5)) b.r(px + 5, py + 9, 4, 4, c.wall.a[1]);
  }
}

function windows(
  b: Brush,
  x: number,
  y: number,
  cols: number,
  rows: number,
  sx = 22,
  sy = 26,
) {
  const { c } = b;
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < cols; i++) {
      const wx = x + i * sx;
      const wy = y + r * sy;
      if (b.night) {
        const lit = b.chance(0.55);
        b.r(wx - 1, wy - 1, 14, 18, c.ink).r(
          wx,
          wy,
          12,
          16,
          lit ? b.pick(c.glassLit) : c.glassDark,
        );
        if (lit) {
          b.r(wx, wy + 9, 12, 7, '#7a3b2c', 0.35);
          if (b.chance(0.4)) b.r(wx + 4, wy + 6, 4, 10, c.ink, 0.7);
          else
            for (let k = 0; k < 3; k++)
              b.r(wx, wy + 1 + k * 2, 12, 1, c.ink, 0.35);
        }
        b.r(wx + 5, wy, 1, 16, c.ink).r(wx - 2, wy + 17, 16, 2, c.metal[2]);
        if (b.chance(0.25)) {
          b.r(wx - 1, wy + 19, 14, 9, c.metal[1])
            .r(wx + 1, wy + 21, 7, 5, c.metal[2])
            .r(wx - 1, wy + 19, 14, 1, c.metal[0]);
        }
      } else {
        b.soft(wx - 2, wy - 2, 16, 20, c.metal[0], 2).soft(
          wx,
          wy,
          12,
          16,
          c.glassLit[0],
          1,
        );
        b.r(wx + 1, wy + 1, 4, 14, '#ffffff', 0.45).r(
          wx,
          wy + 11,
          12,
          5,
          c.glassLit[2],
          0.7,
        );
        b.r(wx - 3, wy + 18, 18, 3, c.metal[1]);
        if (b.chance(0.6)) {
          for (let k = 0; k < 4; k++) b.bush(wx + k * 4, wy + 17, 3);
          b.r(
            wx + b.int(0, 10),
            wy + 14,
            2,
            2,
            b.pick([c.tertiary, c.secondary]),
          );
        }
      }
    }
  }
}

function door(b: Brush, x: number, w: number, h: number, accent: string) {
  const { c } = b;
  const top = G - h;
  if (b.night) {
    b.r(x - 3, top - 3, w + 6, h + 3, c.metal[2]).r(x, top, w, h, c.ink);
    b.r(x + 2, top + 2, w - 4, h - 2, '#2a1c2c').r(
      x + 4,
      top + 5,
      w - 8,
      h * 0.4,
      c.glassLit[1],
      0.8,
    );
    b.r(x - 3, top - 3, w + 6, 1, accent).r(
      x + w - 6,
      top + h * 0.6,
      2,
      3,
      c.secondary,
    );
  } else {
    b.soft(x - 4, top - 5, w + 8, h + 5, c.metal[0], 4).soft(
      x,
      top,
      w,
      h,
      accent,
      3,
    );
    b.soft(x + 3, top + 4, w - 6, h - 4, c.glassLit[1], 2).r(
      x + 5,
      top + 6,
      3,
      h - 10,
      '#ffffff',
      0.7,
    );
    b.r(x + w / 2, top + 4, 1, h - 4, accent);
  }
}

function shopfront(b: Brush, x: number, w: number, h: number, accent: string) {
  const { c } = b;
  const y = G - 16 - h;
  if (b.night) {
    b.r(x - 3, y - 3, w + 6, h + 6, c.ink).r(x, y, w, h, c.glassLit[1]);
    b.dither(x, y, w, h, c.glassLit[0], (_, t) => 0.9 - t, 0.8);
    b.r(x, y + h - 9, w, 9, '#5a2f33').r(x, y + h - 9, w, 1, accent);
    b.r(x - 3, y + h + 3, w + 6, 3, c.metal[1]);
  } else {
    b.soft(x - 4, y - 4, w + 8, h + 8, c.metal[0], 3).soft(
      x,
      y,
      w,
      h,
      c.glassLit[1],
      2,
    );
    b.r(x, y + h - 9, w, 9, c.wood[0]).r(x, y + h - 9, w, 1, '#ffffff');
    b.shape(
      y + 1,
      y + h - 9,
      (t) => [x + 6 + (1 - t) * 14, x + 14 + (1 - t) * 14],
      '#ffffff',
    );
    b.r(x - 4, y + h + 4, w + 8, 2, c.metal[1]);
  }
  return y;
}

function awning(b: Brush, x: number, y: number, w: number, accent: string) {
  const { c } = b;
  const other = b.night ? '#2b2438' : '#ffffff';
  for (let i = 0; i < w; i += 8) {
    const col = (i / 8) % 2 ? other : accent;
    for (let j = 0; j < 9; j++)
      b.r(
        x + i - Math.floor(j / 3),
        y + j,
        Math.min(8, w - i) + (i + 8 >= w ? Math.floor(j / 3) * 2 : 0),
        1,
        col,
        1,
      );
    b.r(x + i, y + 9, Math.min(8, w - i), b.night ? 2 : 3, col);
  }
  b.r(x - 3, y + 8, w + 6, 1, c.ink, 0.3);
}

/** The backing board a sign hangs on. The lettering is a separate, live layer. */
function board(
  b: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string,
) {
  const { c } = b;
  if (b.night) {
    b.r(x, y, w, h, c.board)
      .frame(x, y, w, h, c.metal[2])
      .frame(x + 2, y + 2, w - 4, h - 4, accent, 1);
    b.r(x + 2, y + 2, w - 4, h - 4, accent, 0.08);
    b.r(x + 8, y - 6, 2, 6, c.metal[2]).r(x + w - 10, y - 6, 2, 6, c.metal[2]);
  } else {
    b.soft(x + 2, y + 3, w, h, c.wall.a[2], 3).soft(x, y, w, h, c.board, 3);
    b.r(x + 3, y + h - 3, w - 6, 2, accent);
  }
}

function lamp(b: Brush, x: number) {
  const { c } = b;
  if (b.night) {
    b.beam(x + 12, G - 78, 6, 58, 82, c.glassLit[0], 0.11);
    b.r(x, G - 86, 2, 92, c.metal[1])
      .r(x + 2, G - 86, 1, 92, c.ink)
      .r(x, G - 86, 16, 2, c.metal[1]);
    b.r(x + 8, G - 84, 9, 3, c.metal[2]).r(x + 9, G - 81, 7, 2, c.glassLit[0]);
    b.r(x - 2, G + 2, 6, 5, c.metal[2]);
  } else {
    b.shape(
      G - 84,
      G + 6,
      (t) => [x + 6 * (1 - t) ** 3, x + 3 + 6 * (1 - t) ** 3],
      c.metal[1],
    );
    b.disc(x + 11, G - 86, 9, 4, c.metal[0]).disc(
      x + 11,
      G - 84,
      7,
      2,
      c.glassLit[0],
    );
    b.soft(x - 6, G, 15, 8, c.metal[0], 2);
    for (let i = 0; i < 3; i++) b.bush(x - 3 + i * 5, G - 1, 5);
  }
}

function clutter(b: Brush, x: number) {
  const { c } = b;
  if (b.night) {
    const kind = b.int(0, 2);
    if (kind === 0) {
      b.r(x, G - 18, 14, 22, c.metal[2])
        .r(x, G - 18, 14, 3, c.metal[1])
        .r(x + 2, G - 12, 10, 1, c.ink)
        .r(x + 2, G - 6, 10, 1, c.ink);
      b.r(x + 3, G - 22, 7, 4, '#d9d4e8', 0.6);
    } else if (kind === 1) {
      for (const [dx, dy] of [
        [0, 0],
        [12, 1],
        [5, -10],
      ]) {
        b.r(x + dx, G - 8 + dy, 12, 11, c.wood[1])
          .frame(x + dx, G - 8 + dy, 12, 11, c.wood[2])
          .r(x + dx + 1, G - 7 + dy, 10, 1, c.wood[0]);
      }
    } else {
      b.disc(x + 7, G - 1, 9, 7, '#15131f')
        .disc(x + 16, G + 1, 7, 5, '#1c1929')
        .r(x + 4, G - 6, 3, 1, '#4a4660');
    }
  } else {
    b.soft(x - 2, G - 7, 24, 12, c.metal[0], 2).r(x, G + 2, 20, 2, c.metal[1]);
    for (let i = 0; i < 4; i++) b.bush(x + 2 + i * 6, G - 9, b.int(5, 7));
    for (let i = 0; i < 4; i++)
      b.r(
        x + b.int(0, 18),
        G - 13 + b.int(-2, 3),
        2,
        2,
        b.pick([c.tertiary, c.secondary, '#ffffff', c.violet]),
      );
  }
}

function tram(b: Brush, x: number, w: number) {
  const { c } = b;
  const top = 184;
  if (b.night) {
    b.r(x, top, w, 20, c.board)
      .frame(x, top, w, 20, c.success, 1)
      .r(x + 2, top + 20, w - 4, 3, c.metal[1]);
    b.r(x + 4, top + 22, 3, G - top - 20, c.metal[1]).r(
      x + w - 8,
      top + 22,
      3,
      G - top - 20,
      c.metal[1],
    );
    b.r(x + 8, top + 26, w - 17, G - top - 26, '#0c1628').r(
      x + 8,
      top + 26,
      w - 17,
      44,
      c.success,
      0.07,
    );
    b.beam(x + w / 2, top + 23, w - 24, w - 6, 78, c.success, 0.1);
  } else {
    b.soft(x - 2, top, w + 4, 20, '#ffffff', 5).r(
      x + 3,
      top + 18,
      w - 6,
      2,
      c.success,
    );
    b.r(x + 4, top + 20, 4, G - top - 18, c.metal[1]).r(
      x + w - 8,
      top + 20,
      4,
      G - top - 18,
      c.metal[1],
    );
    b.r(x + 9, top + 24, w - 18, G - top - 26, c.glassLit[1], 0.55).r(
      x + 14,
      top + 26,
      8,
      60,
      '#ffffff',
      0.5,
    );
  }
  const [light, base, dark] = b.night
    ? ['#4fa06d', '#235a43', '#123327']
    : ['#ffffff', '#dff0e4', '#8fc7a4'];
  b.soft(x + 10, G - 52, w - 20, 48, base, 4).r(
    x + 12,
    G - 50,
    w - 24,
    2,
    light,
  );
  b.r(x + 14, G - 44, w - 28, 18, b.night ? c.glassLit[0] : c.glassLit[2]);
  b.r(x + w / 2, G - 44, 2, 40, dark).r(x + 10, G - 16, w - 20, 3, c.success);
  b.r(x + 12, G - 4, w - 24, 4, c.ink).r(x, G, w, 2, c.metal[1]);
}

function pavement(b: Brush, district: DistrictId) {
  const { c } = b;
  const [light, base, dark, line] = c.ground;
  b.gradient(
    0,
    G,
    WORLD_W,
    WORLD_H - G,
    b.night ? [light, base, dark, line] : [light, base, base, dark],
  );
  b.r(0, G, WORLD_W, 2, b.night ? c.metal[1] : c.metal[0]).r(
    0,
    G + 2,
    WORLD_W,
    1,
    b.night ? c.ink : dark,
  );
  const rows = [G + 14, G + 30, G + 50, G + 76, G + 112];
  rows.forEach((y, i) => {
    b.r(0, y, WORLD_W, 1, line, 0.8);
    const next = rows[i + 1] ?? WORLD_H;
    const gap = 34 + i * 12;
    for (let x = -200 + (i % 2) * gap * 0.5; x < WORLD_W + 200; x += gap) {
      const spread = (x - WORLD_W / 2) * 0.05;
      b.line(x, y, x + spread, next, line);
    }
  });
  if (district === 'lakefront') {
    for (let y = G + 3; y < WORLD_H; y += 9)
      b.r(0, y, WORLD_W, 8, b.pick(c.wood), b.night ? 0.28 : 0.4);
  }
  b.speckle(
    0,
    G + 4,
    WORLD_W,
    WORLD_H - G - 4,
    b.night ? light : '#ffffff',
    260,
  );
}

function square(b: Brush) {
  const { c } = b;
  tram(b, 4, 72);
  tram(b, 890, 72);
  lamp(b, 84);

  block(b, 160, 140, 176, 'a');
  windows(b, 174, 118, 5, 2);
  board(b, 176, 170, 112, 30, c.tertiary);
  shopfront(b, 170, 74, 42, c.tertiary);
  [c.primary, c.secondary, c.tertiary, c.success, c.warning, c.violet].forEach(
    (col, i) => {
      const px = 174 + i * 11;
      b.r(px, 256, 9, 10, c.metal[0])
        .r(px, 256, 9, 3, col)
        .r(px + 2, 259, 2, 4 + (i % 3) * 2, col);
      b.r(px, 236, 9, 13, col, 0.9).r(px, 236, 9, 1, '#ffffff', 0.6);
    },
  );
  awning(b, 168, 214, 78, c.tertiary);
  door(b, 260, 24, 52, c.tertiary);

  block(b, 306, 128, 214, 'b');
  windows(b, 318, 84, 4, 3, 24, 28);
  b.r(436, 70, 14, 78, b.night ? c.board : '#ffffff').frame(
    436,
    70,
    14,
    78,
    c.metal[1],
  );
  board(b, 322, 176, 98, 30, c.primary);
  shopfront(b, 316, 62, 46, c.primary);
  b.r(326, 244, 40, 14, c.metal[2]);
  for (let i = 0; i < 9; i++)
    b.r(
      329 + i * 4,
      256 - ((i * 5) % 9) - 2,
      2,
      ((i * 5) % 9) + 2,
      i > 6 ? c.warning : c.success,
    );
  b.ring(376, 236, 6, c.metal[0]).r(375, 242, 2, 24, c.metal[1]);
  door(b, 398, 24, 54, c.tertiary);
  const mast = 368;
  for (let y = 0; y < 62; y += 10) {
    const half = 2 + y * 0.18;
    b.line(mast - half, y + 6, mast + half + 1, y + 16, c.metal[1]).line(
      mast + half,
      y + 6,
      mast - half - 1,
      y + 16,
      c.metal[1],
    );
  }
  b.line(mast, 0, mast - 12, 66, c.metal[0]).line(
    mast,
    0,
    mast + 12,
    66,
    c.metal[0],
  );
  b.disc(350, 50, 10, 10, c.metal[1])
    .disc(352, 48, 7, 7, c.metal[2])
    .r(354, 46, 7, 1, c.tertiary);

  posters(b, 432, 250, 1);
  spireBase(b);
  posters(b, 464, 256, 1);

  if (b.night) {
    b.r(580, 120, 66, 162, '#0c0c1a');
    for (let i = 0; i < 7; i++)
      b.cable(580, 126 + i * 12, 646, 130 + i * 10, 8, c.metal[2]);
    for (let i = 0; i < 4; i++)
      b.r(
        588 + i * 13,
        128 + (i % 2) * 14,
        9,
        13,
        b.pick(['#5a4a78', '#7a3b5c', '#3d5a78']),
      );
  } else {
    b.tree(596, G, 92).tree(634, G, 70);
  }
  b.r(584, 226, 56, 18, c.board).frame(584, 226, 56, 18, c.warning);
  b.r(586, 246, 52, 40, c.ink);
  for (let i = 0; i < 6; i++)
    b.r(
      590 + i * 2,
      252 + i * 5,
      44 - i * 4,
      3,
      b.night ? c.warning : c.metal[1],
      b.night ? 0.75 - i * 0.12 : 1 - i * 0.14,
    );
  b.r(582, 244, 3, 44, c.metal[0])
    .r(639, 244, 3, 44, c.metal[0])
    .r(582, 264, 60, 2, c.metal[1]);

  block(b, 650, 116, 170, 'c');
  windows(b, 664, 124, 4, 1, 25);
  board(b, 662, 170, 92, 30, c.primary);
  b.r(757, 74, 18, 88, b.night ? c.board : '#ffffff').frame(
    757,
    74,
    18,
    88,
    c.metal[1],
  );
  shopfront(b, 660, 62, 44, c.secondary);
  b.frame(667, 228, 13, 9, c.primary)
    .frame(694, 228, 13, 9, c.tertiary)
    .frame(681, 246, 13, 9, c.secondary);
  b.line(680, 232, 693, 232, c.ink)
    .line(673, 237, 684, 246, c.ink)
    .line(700, 237, 692, 246, c.ink);
  door(b, 734, 22, 52, c.secondary);

  block(b, 776, 112, 158, 'd');
  board(b, 786, 164, 94, 30, c.tertiary);
  b.r(790, 206, 86, 76, b.night ? '#170c24' : '#33284e');
  for (let i = 0; i < 5; i++) {
    const col = [c.primary, c.tertiary, c.secondary, c.success, c.violet][i];
    b.r(792 + i * 17, 222, 14, 50, b.night ? '#241838' : '#4a3d70')
      .r(794 + i * 17, 228, 10, 10, col, 0.85)
      .r(794 + i * 17, 224, 10, 2, col);
  }
  b.frame(788, 204, 90, 80, c.metal[1], 2);
  for (let i = 0; i < 11; i++)
    b.r(792 + i * 8, 200, 3, 3, i % 2 ? c.secondary : c.tertiary);
  lamp(b, 646);
  clutter(b, 146);
  clutter(b, 440);
  clutter(b, 570);
}

function spireBase(b: Brush) {
  const { c } = b;
  const cx = 510;
  if (b.night) {
    const [light, base, dark] = ['#3a3760', '#232142', '#121126'];
    b.shape(
      0,
      G,
      (t) => [cx - 24 - 30 * t ** 2.2, cx + 24 + 30 * t ** 2.2],
      base,
    );
    b.shape(
      0,
      G,
      (t) => [cx + 12 + 16 * t ** 2.2, cx + 24 + 30 * t ** 2.2],
      dark,
    );
    b.shape(
      0,
      G,
      (t) => [cx - 24 - 30 * t ** 2.2, cx - 21 - 30 * t ** 2.2],
      light,
    );
    for (let y = 4; y < 200; y += 14)
      b.r(cx - 30, y, 60, 1, dark)
        .r(cx - 15, y + 4, 4, 5, c.ink)
        .r(cx + 11, y + 4, 4, 5, c.ink);
    for (const dx of [-18, -6, 6, 18]) b.r(cx + dx, 0, 1, 190, light, 0.6);
  } else {
    b.shape(
      0,
      G,
      (t) => [cx - 20 - 38 * t ** 3, cx + 20 + 38 * t ** 3],
      '#ffffff',
    );
    b.shape(
      0,
      G,
      (t) => [cx + 8 + 18 * t ** 3, cx + 20 + 38 * t ** 3],
      '#d2e2ea',
    );
    b.shape(0, 200, (t) => [cx - 9 - 4 * t, cx + 5 + 4 * t], c.glassLit[2]);
    b.shape(0, 200, (t) => [cx - 7 - 4 * t, cx - 3 - 3 * t], '#ffffff');
    for (let y = 22; y < 200; y += 34)
      b.soft(cx - 32, y, 64, 5, '#ffffff', 2)
        .r(cx - 30, y + 5, 60, 1, '#a9c3d0')
        .bush(cx - 24, y - 2, 6)
        .bush(cx + 25, y - 2, 6);
  }
  const [stone, stoneBase, stoneDark] = b.night
    ? ['#54507e', '#2f2c52', '#171530']
    : ['#ffffff', '#e6eef2', '#b3c6d2'];
  b.shape(196, G, (t) => [cx - 40 - 12 * t, cx + 40 + 12 * t], stoneBase);
  b.shape(196, G, (t) => [cx + 28 + 8 * t, cx + 40 + 12 * t], stoneDark);
  b.r(cx - 44, 192, 88, 5, stone).r(cx - 44, 197, 88, 1, stoneDark);
  b.shape(
    212,
    G,
    (t) => {
      const half = 21 * Math.min(1, Math.sqrt(t * 5));
      return [cx - half, cx + half];
    },
    c.ink,
  );
  b.shape(
    216,
    G,
    (t) => {
      const half = 17 * Math.min(1, Math.sqrt(t * 5));
      return [cx - half, cx + half];
    },
    b.night ? '#14122a' : '#33506a',
  );
  b.r(cx, 216, 1, G - 216, c.ink);
  for (let i = 0; i < 6; i++) {
    const y = 232 + Math.floor(i / 2) * 14;
    const x = cx + (i % 2 ? 5 : -10);
    b.r(x, y, 6, 8, c.ink).frame(x - 1, y - 1, 8, 10, stoneDark);
  }
  b.r(cx - 34, G - 6, 68, 4, stone)
    .r(cx - 40, G - 2, 80, 5, stoneBase)
    .r(cx - 40, G - 2, 80, 1, stone);
}

function lakefront(b: Brush) {
  const { c } = b;
  tram(b, 890, 72);

  b.ctx.save();
  b.ctx.beginPath();
  b.ctx.rect(0, 0, WORLD_W, G);
  b.ctx.clip();
  berg(b, 78, 262, 84);
  b.ctx.restore();
  const [iceLight, , iceDark] = c.ice;
  b.line(60, 188, 78, 226, iceDark)
    .line(78, 226, 70, 258, iceDark)
    .line(96, 196, 112, 240, iceDark);
  b.line(50, 214, 60, 250, iceLight);
  b.r(56, 136, 48, 24, c.metal[1])
    .r(56, 136, 48, 2, c.metal[0])
    .r(94, 138, 10, 22, c.metal[2]);
  b.shape(
    112,
    137,
    (t) => [80 - 22 * Math.sqrt(t), 80 + 22 * Math.sqrt(t)],
    c.metal[0],
  );
  b.shape(112, 137, (t) => [84 + 4 * t, 80 + 22 * Math.sqrt(t)], c.metal[1]);
  b.r(82, 112, 6, 25, c.ink)
    .line(85, 122, 108, 104, c.metal[1], 3)
    .r(106, 102, 5, 5, c.primary);
  for (let i = 0; i < 4; i++)
    b.r(60 + i * 10, 145, 6, 8, b.night ? c.glassLit[i % 2] : c.glassLit[2]);
  b.r(48, 158, 64, 3, c.metal[2]);
  board(b, 62, 200, 60, 18, c.primary);
  b.line(120, 160, 160, 280, c.metal[1], 2);
  for (let i = 0; i < 14; i++)
    b.r(121 + i * 2.9, 166 + i * 8.2, 7, 2, c.metal[0]);

  const deck = 262;
  b.shape(
    deck,
    G + 4,
    (t) => [190 + 12 * t, 292 - 9 * t],
    b.night ? '#3a2446' : '#ffffff',
  );
  b.r(190, deck, 102, 3, c.tertiary).r(196, deck + 9, 90, 2, c.metal[1]);
  b.soft(206, 230, 70, 32, b.night ? '#291d33' : '#f8fdff', 3).r(
    208,
    230,
    66,
    3,
    c.metal[0],
  );
  for (let i = 0; i < 4; i++)
    b.soft(
      211 + i * 16,
      238,
      12,
      13,
      b.night ? c.glassLit[i % 3] : c.glassLit[2],
      1,
    );
  board(b, 214, 208, 52, 18, c.tertiary);
  b.r(278, 206, 2, 56, c.metal[1])
    .r(280, 208, 14, 8, c.tertiary)
    .r(280, 211, 9, 2, c.paper);
  b.r(198, 254, 12, 9, c.wood[1]).frame(198, 254, 12, 9, c.wood[2]);

  const cx = 344;
  const steel = b.night
    ? [c.warning, '#a35310', '#5c3010']
    : [c.warning, '#e9772f', '#a8440a'];
  b.r(cx - 16, G - 16, 60, 18, c.metal[2]).r(
    cx - 16,
    G - 16,
    60,
    2,
    c.metal[0],
  );
  for (let y = 86; y < G - 16; y += 14)
    b.line(cx, y, cx + 16, y + 14, steel[1]).line(
      cx + 16,
      y,
      cx,
      y + 14,
      steel[2],
    );
  b.r(cx, 86, 3, G - 102, steel[0]).r(cx + 15, 86, 3, G - 102, steel[1]);
  b.r(cx - 34, 84, 116, 4, steel[0]).r(cx - 34, 94, 116, 2, steel[1]);
  for (let x = cx - 32; x < cx + 80; x += 10)
    b.line(x, 88, x + 5, 94, steel[1]).line(x + 5, 94, x + 10, 88, steel[2]);
  b.line(cx + 9, 64, cx - 32, 84, steel[1])
    .line(cx + 9, 64, cx + 80, 84, steel[1])
    .r(cx + 7, 62, 4, 24, steel[0]);
  b.r(cx - 6, 100, 30, 22, steel[1])
    .r(cx - 3, 103, 18, 11, b.night ? c.glassLit[0] : c.glassLit[2])
    .r(cx - 34, 88, 14, 14, c.metal[2]);
  for (const [ax, ay, col] of [
    [392, 266, c.primary],
    [400, 256, c.tertiary],
    [394, 246, c.secondary],
  ] as const) {
    b.r(ax, ay, 26, 8, col).r(ax, ay + 6, 26, 2, c.ink, 0.4);
    b.line(ax + 6, ay + 3, ax + 18, ay + 3, c.paper)
      .r(ax + 16, ay + 1, 1, 5, c.paper)
      .r(ax + 17, ay + 2, 1, 3, c.paper);
  }

  block(b, 444, 124, 116, 'c');
  board(b, 464, 182, 82, 18, c.primary);
  for (const px of [452, 538]) {
    b.r(px, 206, 14, 78, c.metal[1])
      .r(px, 206, 3, 78, c.metal[0])
      .r(px + 11, 206, 3, 78, c.metal[2]);
    b.r(px - 3, 222, 20, 6, c.metal[1])
      .r(px - 3, 258, 20, 6, c.metal[1])
      .r(px - 3, 222, 20, 1, c.metal[0]);
  }
  b.soft(472, 208, 26, 74, c.glassDark, 2)
    .r(474, 236, 22, 44, c.water[1])
    .r(474, 236, 22, 2, c.water[0]);
  for (let i = 0; i < 9; i++)
    b.r(476 + b.int(0, 17), 242 + b.int(0, 34), 2, 2, c.ice[0], 0.8);
  door(b, 508, 24, 52, c.primary);
  b.ring(485, 222, 8, c.metal[0], 2).r(484, 216, 2, 7, c.tertiary);

  block(b, 588, 114, 150, 'a');
  windows(b, 602, 146, 4, 1, 25);
  board(b, 592, 178, 108, 28, c.violet);
  shopfront(b, 598, 60, 44, c.violet);
  for (const [ex, ey] of [
    [614, 240],
    [640, 240],
  ])
    b.disc(ex, ey, 9, 9, c.paper)
      .ring(ex, ey, 10, c.ink, 2)
      .disc(ex, ey, 4, 4, c.violet)
      .r(ex - 2, ey - 3, 2, 2, '#ffffff');
  b.r(624, 239, 6, 2, c.ink);
  door(b, 668, 22, 52, c.violet);

  const top = block(b, 716, 160, 134, 'd');
  for (let i = 0; i < 3; i++) {
    const rx = 720 + i * 52;
    b.shape(
      top - 26,
      top - 4,
      (t) => [rx, rx + 8 + 42 * t],
      b.night ? c.wall.d[1] : '#ffffff',
    );
    b.shape(
      top - 20,
      top - 6,
      (t) => [rx + 3, rx + 6 + 26 * t],
      b.night ? c.glassLit[1] : c.glassLit[2],
    );
  }
  b.r(712, 96, 14, 60, c.metal[2])
    .r(712, 96, 3, 60, c.metal[1])
    .r(710, 94, 18, 4, c.metal[1]);
  board(b, 738, 168, 116, 30, c.secondary);
  b.r(728, 208, 138, 74, b.night ? '#1a1115' : '#5d4a45');
  b.r(772, 210, 60, 14, c.metal[1])
    .r(772, 210, 60, 2, c.metal[0])
    .r(780, 224, 8, 30, c.metal[0])
    .r(816, 224, 8, 30, c.metal[0]);
  b.r(776, 262, 52, 20, c.metal[2])
    .r(776, 262, 52, 2, c.metal[1])
    .r(728, 258, 138, 5, c.metal[2]);
  for (let i = 0; i < 9; i++)
    b.r(732 + i * 15, 260, 6, 6, c.metal[1]).r(734 + i * 15, 262, 2, 2, c.ink);
  b.frame(726, 206, 142, 78, c.metal[1], 2);
  lamp(b, 576);
  clutter(b, 428);
  clutter(b, 704);
}

function railyard(b: Brush) {
  const { c } = b;
  const [mLight, mBase, mDark] = c.metal;
  const track = (y: number, x0: number, x1: number) => {
    for (let x = x0; x < x1; x += 10) b.r(x, y + 2, 6, 3, c.wood[2]);
    b.r(x0, y, x1 - x0, 2, mLight).r(x0, y + 5, x1 - x0, 2, mBase);
  };
  track(G - 12, 0, 640);
  tram(b, 4, 72);

  for (const px of [108, 214])
    b.r(px, 206, 6, 78, mBase).r(px, 206, 2, 78, mLight);
  for (let i = 0; i < 4; i++)
    b.line(114, 210 + i * 18, 214, 228 + i * 18, mDark).line(
      214,
      210 + i * 18,
      114,
      228 + i * 18,
      mDark,
    );
  b.r(98, 200, 134, 7, mBase).r(98, 200, 134, 1, mLight);
  const [wl, wb, wd] = c.wall.c;
  b.r(106, 152, 118, 48, wb).r(106, 152, 2, 48, wl).r(216, 152, 8, 48, wd);
  b.shape(
    136,
    153,
    (t) => [118 - 22 * t, 212 + 22 * t],
    b.night ? c.wall.b[1] : c.success,
  );
  b.shape(
    136,
    140,
    (t) => [118 - 5 * t, 212 + 5 * t],
    b.night ? c.wall.b[0] : '#ffffff',
  );
  if (!b.night) for (let i = 0; i < 9; i++) b.bush(116 + i * 12, 138, 6);
  for (let i = 0; i < 6; i++)
    b.r(112 + i * 17, 172, 14, 20, c.ink).r(
      113 + i * 17,
      173,
      12,
      18,
      b.night ? c.glassLit[i % 2] : c.glassLit[0],
    );
  for (let i = 0; i < 5; i++)
    b.r(
      121 + i * 17,
      182,
      2,
      10,
      [c.success, c.tertiary, c.success, c.success, c.tertiary][i],
    );
  board(b, 140, 153, 52, 16, c.success);
  for (let i = 0; i < 9; i++) b.r(196 + i * 4, 207 + i * 8, 14, 2, mLight);

  b.r(236, 128, 4, 156, mBase)
    .r(236, 128, 1, 156, mLight)
    .r(230, 126, 16, 40, c.ink)
    .frame(230, 126, 16, 40, mDark);
  b.disc(238, 136, 5, 5, c.tertiary, 0.3).disc(238, 156, 5, 5, c.success);

  block(b, 254, 144, 142, 'b');
  b.disc(326, 158, 14, 14, mLight)
    .disc(326, 158, 11, 11, c.paper)
    .line(326, 158, 326, 150, c.ink)
    .line(326, 158, 332, 161, c.ink);
  board(b, 268, 174, 114, 28, c.secondary);
  for (const wx of [262, 316]) {
    shopfront(b, wx, 40, 40, c.secondary);
    for (let i = 0; i < 5; i++) b.r(wx + 4 + i * 8, 226, 1, 32, mBase);
  }
  b.r(270, 214, 24, 7, c.board)
    .text('A', 274, 214, c.success)
    .r(324, 214, 24, 7, c.board)
    .text('B', 328, 214, c.tertiary);
  door(b, 366, 24, 54, c.secondary);

  b.r(420, 206, 170, 78, b.night ? '#21161a' : '#7b5638');
  b.shape(
    146,
    206,
    (t) => [500 - 88 * t, 510 + 88 * t],
    b.night ? c.wall.d[1] : '#ffffff',
  );
  b.shape(
    150,
    200,
    (t) => [502 - 72 * t, 508 + 72 * t],
    b.night ? c.wall.d[2] : c.wall.b[1],
  );
  board(b, 440, 170, 130, 28, c.warning);
  for (const px of [420, 582])
    b.r(px, 200, 8, 84, c.wood[1])
      .r(px, 200, 2, 84, c.wood[0])
      .r(px + 6, 200, 2, 84, c.wood[2]);
  b.r(414, 202, 182, 6, c.wood[1]).r(414, 202, 182, 2, c.wood[0]);
  for (let i = 0; i < 6; i++)
    b.r(434 + i * 9, 212 + (i % 3) * 3, 5, 58, c.wood[i % 3]);
  b.r(500, 252, 74, 6, c.wood[0])
    .r(506, 258, 5, 24, c.wood[2])
    .r(562, 258, 5, 24, c.wood[2]);
  b.r(504, 240, 30, 12, c.wood[1])
    .r(540, 240, 30, 12, c.wood[1])
    .r(504, 240, 30, 2, c.wood[0])
    .r(540, 240, 30, 2, c.wood[0]);
  b.line(528, 240, 534, 252, c.warning)
    .line(540, 240, 546, 252, c.warning)
    .line(522, 240, 528, 252, c.warning)
    .line(546, 240, 552, 252, c.warning);
  b.r(520, 214, 42, 18, c.paper).frame(520, 214, 42, 18, c.ink);
  for (let i = 0; i < 3; i++)
    b.r(524, 218 + i * 4, [30, 22, 26][i], 1, c.primary);

  const river = b.canvas.width;
  b.gradient(620, 232, river - 620, G - 232, [
    c.water[0],
    c.water[1],
    c.water[2],
  ]);
  for (let i = 0; i < 120; i++)
    b.r(
      b.int(620, river),
      b.int(234, G - 2),
      b.int(4, 16),
      1,
      b.pick([c.water[0], c.ice[1]]),
      0.5,
    );
  b.shape(
    222,
    238,
    (t) => [620, 720 - 60 * t],
    b.night ? '#1d2b33' : c.leaf[1],
  );
  b.shape(
    216,
    236,
    (t) => [830 + 40 * t, river],
    b.night ? '#1a2630' : c.leaf[1],
  );
  if (!b.night)
    for (let i = 0; i < 7; i++) b.tree(870 + i * 16, 226, b.int(30, 48));
  const [sl, sb, sd] = b.night
    ? ['#5a5a7a', '#36364f', '#1d1d2e']
    : ['#ffffff', '#dfe7e8', '#a9b9bf'];
  for (const gx of [636, 836]) {
    b.r(gx, 220, 26, G - 218, sb)
      .r(gx, 220, 26, 4, sl)
      .r(gx + 20, 224, 6, G - 222, sd);
    for (let y = 234; y < G; y += 12) b.r(gx, y, 26, 1, sd);
  }
  for (const [gx, dir] of [
    [662, 1],
    [800, 1],
  ]) {
    b.r(gx, 232, 36, 46, c.wood[1])
      .frame(gx, 232, 36, 46, c.wood[2], 2)
      .line(gx, 232, gx + 36 * dir, 278, c.wood[0], 2);
    b.r(gx - 14, 226, 64, 5, c.wood[0]).r(gx - 14, 230, 64, 1, c.wood[2]);
  }
  const [lx, ly] = [704, 186];
  b.r(lx, ly, 80, G - ly, c.wall.a[1])
    .r(lx, ly, 2, G - ly, c.wall.a[0])
    .r(lx + 72, ly, 8, G - ly, c.wall.a[2]);
  b.shape(
    158,
    188,
    (t) => [lx + 34 - 42 * t, lx + 46 + 42 * t],
    b.night ? c.wall.b[1] : c.primary,
  );
  b.r(lx - 8, 186, 96, 3, c.metal[0]);
  board(b, lx + 16, 172, 48, 16, c.primary);
  b.soft(lx + 8, 210, 20, 22, b.night ? c.glassLit[0] : c.glassLit[2], 1)
    .frame(lx + 7, 209, 22, 24, c.ink)
    .r(lx + 17, 210, 1, 22, c.ink);
  door(b, lx + 40, 24, 50, c.primary);
  b.r(790, 150, 3, 134, mBase)
    .r(786, 150, 11, 4, mLight)
    .r(784, 160, 15, 12, c.board)
    .frame(784, 160, 15, 12, mDark)
    .r(787, 163, 9, 6, c.success);
  lamp(b, 606);
  clutter(b, 238);
  clutter(b, 400);
}

function undercity(b: Brush) {
  const { c } = b;
  const [mLight, mBase, mDark] = c.metal;
  const [light, base, dark] = b.night
    ? ['#33304e', '#201e36', '#121122']
    : ['#ffffff', '#e4eeee', '#b7cbcc'];
  const bay = (x: number, w: number) => {
    b.shape(
      140,
      G,
      (t) => {
        const inset = 26 * Math.max(0, 1 - t * 4) ** 2;
        return [x + inset, x + w - inset];
      },
      b.night ? '#0e0d1c' : '#f4fafa',
    );
    if (b.night) {
      b.beam(x + w / 2, 150, 30, w - 10, G - 150, c.glassLit[1], 0.08);
      for (let y = 160; y < G; y += 10)
        for (let i = 0; i < w; i += 20)
          b.r(x + i + ((y / 10) % 2) * 10, y, 1, 10, '#1b1930').r(
            x + i,
            y,
            20,
            1,
            '#1b1930',
          );
    } else {
      for (let y = 160; y < G; y += 16) b.r(x, y, w, 1, '#d5e6e6');
    }
  };
  const bays: [number, number][] = [
    [92, 148],
    [258, 158],
    [432, 148],
    [598, 146],
    [762, 170],
  ];
  b.r(0, 132, WORLD_W, G - 132, base);
  b.speckle(0, 136, WORLD_W, G - 136, light, 200);
  for (const [x, w] of bays) bay(x, w);
  b.r(0, 126, WORLD_W, 8, light).r(0, 133, WORLD_W, 3, dark);
  let last = 80;
  for (const [x, w] of bays) {
    const px = (last + x) / 2 - 5;
    b.r(px, 134, 12, G - 134, base)
      .r(px, 134, 2, G - 134, light)
      .r(px + 9, 134, 3, G - 134, dark);
    b.r(px - 3, 134, 18, 5, light).r(px - 3, G - 8, 18, 9, light);
    if (!b.night) b.vine(px + 3, 138, 80).vine(px + 8, 138, 50);
    last = x + w;
  }

  b.r(6, 168, 76, G - 168, b.night ? '#0b1a18' : '#eafaf0').frame(
    6,
    168,
    76,
    G - 166,
    mBase,
    2,
  );
  for (let i = 0; i < 10; i++)
    b.r(10 + i * 4, 272 - i * 7, 70 - i * 4, 7, i % 2 ? mBase : mLight).r(
      10 + i * 4,
      278 - i * 7,
      70 - i * 4,
      1,
      mDark,
    );
  b.r(8, 170, 72, 22, c.board).frame(8, 170, 72, 22, c.success);

  board(b, 126, 158, 80, 18, c.secondary);
  for (let r = 0; r < 5; r++) {
    for (let i = 0; i < 6; i++) {
      const bx = 98 + i * 23 + (r % 2) * 8;
      const by = 264 - r * 16;
      if (bx > 216 || (r > 2 && i > 3 - (r - 3))) continue;
      b.r(bx, by, 22, 15, b.night ? '#4a4560' : '#dfe3de')
        .r(bx, by, 22, 2, b.night ? '#6d6788' : '#ffffff')
        .r(bx + 19, by + 2, 3, 13, b.night ? '#2c2940' : '#b4bfb9');
    }
  }
  for (let i = 0; i < 5; i++)
    b.r(196 + i * 8, 196 + i * 4, 2, 70 - i * 4, c.warning);
  b.r(192, 214, 42, 2, c.warning).r(192, 236, 42, 2, c.warning);
  b.r(104, 190, 38, 7, c.secondary).text('SHA', 108, 190, c.ink);

  board(b, 302, 170, 66, 18, c.tertiary);
  b.r(262, 254, 150, 28, c.water[2]).r(262, 254, 150, 2, c.water[0]);
  for (let i = 0; i < 26; i++)
    b.r(
      b.int(262, 400),
      b.int(257, 279),
      b.int(4, 12),
      1,
      b.night ? c.success : c.ice[1],
      0.5,
    );
  b.r(300, 252, 70, 32, base).r(300, 252, 70, 2, light);
  for (let i = 0; i < 4; i++) b.r(302 + i * 17, 254, 9, 28, light, 0.5);
  const barrier = (x: number) => {
    b.r(x, 226, 5, 56, mBase).r(x - 2, 278, 9, 5, mDark);
    b.r(x + 1, 220, 3, 6, c.tertiary);
  };
  barrier(292);
  barrier(376);
  for (let i = 0; i < 4; i++) {
    b.r(264 + (i % 2) * 106 + i * 3, 196 + i * 11, 30, 9, c.secondary)
      .r(266 + (i % 2) * 106 + i * 3, 199 + i * 11, 24, 1, c.ink)
      .r(266 + (i % 2) * 106 + i * 3, 201 + i * 11, 16, 1, c.ink);
  }

  board(b, 464, 158, 82, 18, c.warning);
  b.disc(478, 212, 24, 24, mBase).disc(478, 212, 21, 21, c.paper);
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * (0.85 + (i / 8) * 1.3);
    b.line(
      478 + Math.cos(a) * 15,
      212 + Math.sin(a) * 15,
      478 + Math.cos(a) * 19,
      212 + Math.sin(a) * 19,
      i > 5 ? c.tertiary : c.ink,
    );
  }
  b.r(476, 236, 5, 36, mBase)
    .r(440, 270, 96, 5, mLight)
    .r(440, 275, 96, 8, mDark);
  for (let i = 0; i < 6; i++) b.r(444 + i * 16, 276, 8, 6, c.secondary);
  for (const [bx, by, w, h, col] of [
    [486, 248, 26, 22, c.primary],
    [514, 256, 18, 14, c.tertiary],
    [492, 234, 16, 14, c.success],
  ] as const) {
    b.r(bx, by, w, h, col)
      .r(bx, by, w, 2, '#ffffff', 0.5)
      .r(bx + w - 3, by, 3, h, c.ink, 0.3)
      .r(bx + 4, by + h / 2, w - 9, 1, c.ink);
  }
  b.r(544, 206, 34, 26, c.board)
    .frame(544, 206, 34, 26, mBase)
    .textMid('4.2', 561, 212, c.warning)
    .r(549, 223, 22, 3, c.success);

  board(b, 618, 156, 104, 28, c.primary);
  const screen = (x: number, y: number, w: number, h: number, col: string) => {
    b.r(x - 2, y - 2, w + 4, h + 4, mDark)
      .r(x, y, w, h, b.night ? '#07131f' : '#eefaff')
      .r(x, y, w, h, col, 0.08);
  };
  screen(606, 194, 58, 40, c.primary);
  screen(672, 194, 62, 40, c.tertiary);
  for (let i = 0; i < 8; i++) {
    const v = [10, 12, 11, 14, 13, 15, 14, 27][i];
    b.r(610 + i * 6, 230 - v, 4, v, i === 7 ? c.warning : c.primary);
  }
  for (let i = 0; i < 6; i++)
    b.r(
      676,
      199 + i * 6,
      [40, 30, 44, 24, 36, 28][i],
      2,
      i === 3 ? c.success : i === 4 ? c.tertiary : c.metal[1],
    );
  b.r(602, 256, 138, 5, mLight)
    .r(602, 261, 138, 3, mDark)
    .r(608, 264, 5, 18, mBase)
    .r(728, 264, 5, 18, mBase);
  for (const [vx, col] of [
    [616, c.success],
    [628, c.violet],
    [640, c.warning],
    [712, c.primary],
  ] as const) {
    b.r(vx, 242, 7, 14, c.ice[0], 0.5)
      .r(vx, 248, 7, 8, col)
      .r(vx + 1, 240, 5, 2, mLight);
  }

  board(b, 820, 158, 50, 28, c.violet);
  b.r(770, 192, 154, 44, b.night ? '#241f3c' : '#d8c7a6').frame(
    770,
    192,
    154,
    44,
    c.wood[1],
    2,
  );
  for (let i = 0; i < 12; i++) {
    const tx = 778 + i * 12;
    const len = 12 + ((i * 7) % 16);
    b.r(tx, 198, 3, len, i % 3 ? mLight : c.wood[0]).r(
      tx - 2,
      198 + (i % 2 ? 0 : len - 3),
      7,
      4,
      [mBase, c.violet, c.tertiary, c.primary][i % 4],
    );
  }
  b.r(766, 252, 162, 7, c.wood[0])
    .r(766, 259, 162, 3, c.wood[2])
    .r(774, 262, 6, 20, c.wood[1])
    .r(914, 262, 6, 20, c.wood[1]);
  b.r(780, 240, 18, 12, mBase)
    .r(784, 236, 10, 4, mLight)
    .r(876, 238, 30, 14, c.board)
    .frame(876, 238, 30, 14, mBase)
    .r(880, 242, 14, 1, c.success)
    .r(880, 245, 20, 1, c.success);
  b.r(790, 262, 34, 20, c.wood[1])
    .frame(790, 262, 34, 20, c.wood[2])
    .r(878, 264, 28, 18, c.metal[1])
    .r(878, 264, 28, 2, mLight);
  clutter(b, 414);
  clutter(b, 748);
}

/** Mirrors the street into the pavement, broken up by the slabs. */
function reflect(b: Brush) {
  const { ctx } = b;
  const strength = b.night ? 0.34 : 0.13;
  const depth = b.night ? 150 : 70;
  for (let y = 4; y < depth; y++) {
    const src = G - 1 - Math.round(y * 1.15);
    if (src < 0) break;
    const wobble = b.night
      ? Math.round(Math.sin(y * 0.8) * (0.6 + y * 0.018))
      : 0;
    const gap = b.night && y % 7 === 0 ? 0.4 : 1;
    ctx.globalAlpha = strength * (1 - y / depth) * gap;
    ctx.drawImage(b.canvas, 0, src, WORLD_W, 1, wobble, G + y, WORLD_W, 1);
  }
  ctx.globalAlpha = 1;
}

const PAINTERS: Record<DistrictId, (b: Brush) => void> = {
  square,
  lakefront,
  railyard,
  undercity,
};

export function paintStreet(district: DistrictId, paints: Paints) {
  const b = new Brush(WORLD_W, WORLD_H, paints, 71);
  pavement(b, district);
  PAINTERS[district](b);
  if (district !== 'lakefront') reflect(b);
  return b.canvas;
}
