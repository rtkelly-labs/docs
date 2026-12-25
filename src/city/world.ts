import type { DistrictId } from '@/config/estate';
import type { ActorLook } from './paint/actor';

/** World units are art pixels. The view is always `VIEW_H` tall. */
export const WORLD_W = 960;
/** Deeper than the view, so the camera can rise clear of a tall dialogue. */
export const WORLD_H = 560;
export const VIEW_H = 360;
export const VIEW_MIN_W = 200;
/** Where buildings meet the pavement. */
export const GROUND = 282;
export const WALK_TOP = 306;
export const WALK_BOTTOM = 340;
/** Shopkeepers stand here, just in front of their doors. */
export const COUNTER_Y = 298;

type Accent = ActorLook['accent'];

export interface Hotspot {
  id: string;
  /** Project the hotspot introduces. Missing for doors, trams and PORTER-7. */
  project?: string;
  label: string;
  x: number;
  /** Clickable box, in world units. */
  box: [x: number, y: number, w: number, h: number];
  actor?: ActorLook;
  actorDx?: number;
}

export interface Sign {
  x: number;
  y: number;
  text: string;
  color: Accent;
  scale?: number;
  vertical?: boolean;
  flicker?: boolean;
  /** Colour worn until the paint shop's principle is learned. */
  off?: [night: string, day: string];
}

export interface DistrictLayout {
  spawn: number;
  hotspots: Hotspot[];
  signs: Sign[];
  /** Points that puff steam after dark. */
  vents: [x: number, y: number][];
}

export const LAYOUT: Record<DistrictId, DistrictLayout> = {
  square: {
    spawn: 180,
    vents: [
      [300, 280],
      [772, 280],
    ],
    signs: [
      {
        x: 232,
        y: 178,
        text: 'HUE + CO',
        color: 'primary',
        scale: 2,
        off: ['#3a7bff', '#5a86ff'],
      },
      {
        x: 372,
        y: 184,
        text: 'ON AIR',
        color: 'primary',
        scale: 2,
        off: ['#2be5b0', '#0d8f95'],
      },
      {
        x: 708,
        y: 178,
        text: 'SIGNS',
        color: 'primary',
        scale: 2,
        flicker: true,
        off: ['#8ab6c9', '#7f93b8'],
      },
      {
        x: 834,
        y: 172,
        text: 'ARCADE',
        color: 'primary',
        scale: 2,
        off: ['#6b5cff', '#3f2fc4'],
      },
      {
        x: 442,
        y: 76,
        text: 'BLOG',
        color: 'tertiary',
        scale: 2,
        vertical: true,
      },
      {
        x: 766,
        y: 80,
        text: 'ASCII',
        color: 'secondary',
        vertical: true,
        scale: 2,
        flicker: true,
      },
      { x: 40, y: 190, text: 'WEST', color: 'success' },
      { x: 926, y: 190, text: 'EAST', color: 'success' },
      { x: 612, y: 232, text: 'DOWN', color: 'warning' },
    ],
    hotspots: [
      {
        id: 'to-lakefront',
        label: 'Tram to the Lakefront',
        x: 40,
        box: [4, 184, 72, 114],
      },
      {
        id: 'porter',
        label: 'PORTER-7',
        x: 122,
        box: [100, 240, 44, 66],
        actor: {
          kind: 'robot',
          accent: 'primary',
          coat: ['#000000', '#000000'],
        },
      },
      {
        id: 'design-system',
        project: 'design-system',
        label: 'Paint shop',
        x: 232,
        box: [164, 170, 132, 134],
        actor: {
          head: 'bun',
          accent: 'tertiary',
          coat: ['#3b3f63', '#5a78b8'],
          hair: '#d1497f',
          apron: true,
          prop: 'brush',
        },
      },
      {
        id: 'blog',
        project: 'blog',
        label: 'Radio station',
        x: 372,
        box: [310, 150, 122, 154],
        actor: {
          head: 'beanie',
          accent: 'tertiary',
          coat: ['#4a2f52', '#a85a7c'],
          skin: 2,
          prop: 'mic',
          goggles: true,
        },
      },
      { id: 'spire', label: 'The Spire', x: 510, box: [462, 120, 96, 182] },
      {
        id: 'to-undercity',
        label: 'Stairs to the Undercity',
        x: 612,
        box: [582, 226, 60, 76],
      },
      {
        id: 'mermaid-toolkit',
        project: 'mermaid-toolkit',
        label: 'Signwriter',
        x: 708,
        box: [652, 170, 112, 134],
        actor: {
          head: 'cap',
          accent: 'secondary',
          coat: ['#38483f', '#4e8a68'],
          skin: 1,
          beard: true,
          prop: 'clipboard',
        },
      },
      {
        id: 'mazes',
        project: 'mazes',
        label: 'Maze arcade',
        x: 834,
        box: [780, 166, 108, 138],
        actor: {
          kind: 'cabinet',
          accent: 'tertiary',
          coat: ['#000000', '#000000'],
        },
      },
      {
        id: 'to-railyard',
        label: 'Tram to the Railyard',
        x: 926,
        box: [892, 184, 66, 114],
      },
    ],
  },

  lakefront: {
    spawn: 880,
    vents: [
      [720, 150],
      [560, 280],
    ],
    signs: [
      { x: 92, y: 206, text: 'ICEBERG', color: 'primary', scale: 1 },
      { x: 240, y: 214, text: 'FERRY', color: 'tertiary', scale: 1 },
      { x: 505, y: 188, text: 'PUMP HOUSE', color: 'primary', scale: 1 },
      {
        x: 645,
        y: 186,
        text: 'OPTICIAN',
        color: 'violet',
        scale: 2,
        flicker: true,
      },
      { x: 796, y: 176, text: 'THE PRESS', color: 'secondary', scale: 2 },
      { x: 926, y: 190, text: 'SQUARE', color: 'success' },
    ],
    hotspots: [
      {
        id: 'lake-net',
        project: 'lake-net',
        label: 'Iceberg observatory',
        x: 104,
        box: [14, 110, 166, 194],
        actorDx: 34,
        actor: {
          head: 'hood',
          accent: 'primary',
          coat: ['#3d5a78', '#e8f1f7'],
          skin: 3,
          goggles: true,
          prop: 'clipboard',
        },
      },
      {
        id: 'parquet-js',
        project: 'parquet-js',
        label: 'Browser ferry',
        x: 240,
        box: [186, 200, 108, 104],
        actor: {
          head: 'peaked',
          accent: 'tertiary',
          coat: ['#283b5e', '#2d5fa8'],
          skin: 1,
          prop: 'lantern',
        },
      },
      {
        id: 'arrow-sourcegenerator',
        project: 'arrow-sourcegenerator',
        label: 'Arrow crane',
        x: 365,
        box: [304, 90, 122, 214],
        actor: {
          head: 'hardhat',
          accent: 'warning',
          coat: ['#5a3a26', '#e58a35'],
          prop: 'lever',
        },
      },
      {
        id: 'lake-parquet',
        project: 'lake-parquet',
        label: 'Pump house',
        x: 505,
        box: [444, 170, 124, 134],
        actor: {
          head: 'cap',
          accent: 'primary',
          coat: ['#28506a', '#3b8fae'],
          beard: true,
          hair: '#b8b8c4',
          wide: true,
          prop: 'wrench',
        },
      },
      {
        id: 'parquet-typeprovider',
        project: 'parquet-typeprovider',
        label: 'Optician',
        x: 645,
        box: [588, 170, 114, 134],
        actor: {
          head: 'long',
          accent: 'violet',
          coat: ['#d6d0e6', '#ffffff'],
          skin: 2,
          prop: 'loupe',
        },
      },
      {
        id: 'parquet-sourcegenerator',
        project: 'parquet-sourcegenerator',
        label: 'The press',
        x: 796,
        box: [716, 160, 160, 144],
        actorDx: -36,
        actor: {
          head: 'mohawk',
          accent: 'secondary',
          coat: ['#54402a', '#8a6a3c'],
          skin: 1,
          apron: true,
          goggles: true,
          prop: 'wrench',
        },
      },
      {
        id: 'to-square',
        label: 'Tram to Spire Square',
        x: 926,
        box: [892, 184, 66, 114],
      },
    ],
  },

  railyard: {
    spawn: 90,
    vents: [
      [246, 280],
      [404, 280],
      [596, 280],
    ],
    signs: [
      { x: 40, y: 190, text: 'SQUARE', color: 'success' },
      { x: 165, y: 158, text: 'SIGNALS', color: 'success', scale: 1 },
      { x: 325, y: 180, text: 'TICKETS', color: 'secondary', scale: 2 },
      {
        x: 505,
        y: 176,
        text: 'MATCHMARK',
        color: 'warning',
        scale: 2,
        flicker: true,
      },
      { x: 744, y: 176, text: 'LOCK 6', color: 'primary', scale: 1 },
    ],
    hotspots: [
      {
        id: 'to-square',
        label: 'Tram to Spire Square',
        x: 40,
        box: [4, 184, 72, 114],
      },
      {
        id: 'resultful',
        project: 'resultful',
        label: 'Signal box',
        x: 165,
        box: [98, 140, 134, 164],
        actor: {
          head: 'peaked',
          accent: 'success',
          coat: ['#2b4038', '#2f6d52'],
          beard: true,
          hair: '#8d5a34',
          prop: 'lever',
        },
      },
      {
        id: 'union-assertions',
        project: 'union-assertions',
        label: 'Ticket office',
        x: 325,
        box: [252, 170, 146, 134],
        actor: {
          head: 'peaked',
          accent: 'secondary',
          coat: ['#33305c', '#3f4fa0'],
          skin: 2,
          prop: 'clipboard',
        },
      },
      {
        id: 'matchmark',
        project: 'matchmark',
        label: 'Joinery',
        x: 505,
        box: [420, 166, 170, 138],
        actor: {
          head: 'short',
          accent: 'warning',
          coat: ['#4c3527', '#a96a38'],
          hair: '#c96f2f',
          apron: true,
          prop: 'mallet',
        },
      },
      {
        id: 'anabranch',
        project: 'anabranch',
        label: 'Lock house',
        x: 744,
        box: [640, 160, 210, 144],
        actor: {
          head: 'hood',
          accent: 'primary',
          coat: ['#2c4a5c', '#3a88a0'],
          skin: 3,
          prop: 'pole',
        },
      },
    ],
  },

  undercity: {
    spawn: 100,
    vents: [
      [250, 280],
      [590, 280],
      [755, 280],
    ],
    signs: [
      { x: 45, y: 176, text: 'UP', color: 'success', scale: 2 },
      { x: 165, y: 164, text: 'FOUNDATIONS', color: 'secondary', scale: 1 },
      {
        x: 335,
        y: 176,
        text: 'CROSSING',
        color: 'tertiary',
        scale: 1,
        flicker: true,
      },
      { x: 505, y: 164, text: 'WEIGHBRIDGE', color: 'warning', scale: 1 },
      { x: 670, y: 162, text: 'DIFFRA', color: 'primary', scale: 2 },
      { x: 845, y: 164, text: 'RIG', color: 'violet', scale: 2 },
    ],
    hotspots: [
      {
        id: 'to-square',
        label: 'Stairs to Spire Square',
        x: 45,
        box: [4, 168, 78, 134],
      },
      {
        id: 'foundations',
        project: 'foundations',
        label: 'Foundation works',
        x: 165,
        box: [92, 156, 148, 148],
        actor: {
          head: 'hardhat',
          accent: 'secondary',
          coat: ['#5b4a2a', '#d99a2b'],
          skin: 2,
          beard: true,
          wide: true,
          prop: 'mallet',
        },
      },
      {
        id: 'diffra-guardrails',
        project: 'diffra-guardrails',
        label: 'Guarded crossing',
        x: 335,
        box: [258, 168, 158, 136],
        actor: {
          head: 'cap',
          accent: 'tertiary',
          coat: ['#54304a', '#d6455f'],
          prop: 'lantern',
        },
      },
      {
        id: 'github-actions',
        project: 'github-actions',
        label: 'Weighbridge',
        x: 505,
        box: [432, 156, 148, 148],
        actor: {
          head: 'short',
          accent: 'warning',
          coat: ['#3f3f58', '#6d7f92'],
          hair: '#d8d8e2',
          prop: 'clipboard',
        },
      },
      {
        id: 'diffra',
        project: 'diffra',
        label: 'Evidence lab',
        x: 670,
        box: [598, 154, 146, 150],
        actor: {
          head: 'long',
          accent: 'primary',
          coat: ['#d5dcec', '#ffffff'],
          hair: '#1d1a2e',
          goggles: true,
          prop: 'loupe',
        },
      },
      {
        id: 'rig',
        project: 'rig',
        label: 'Workshop',
        x: 845,
        box: [762, 156, 170, 148],
        actor: {
          head: 'mohawk',
          accent: 'violet',
          coat: ['#3a3560', '#6f5fb8'],
          skin: 3,
          goggles: true,
          prop: 'wrench',
        },
      },
    ],
  },
};

export const PLAYER: ActorLook = {
  head: 'hood',
  accent: 'primary',
  coat: ['#23233f', '#f4f7fa'],
  goggles: true,
};

export function findHotspot(district: DistrictId, id: string) {
  return LAYOUT[district].hotspots.find((h) => h.id === id);
}

/** Topmost hotspot under a world point, preferring the nearest centre. */
export function hotspotAt(district: DistrictId, x: number, y: number) {
  return LAYOUT[district].hotspots
    .filter(
      ({ box: [bx, by, w, h] }) =>
        x >= bx && x < bx + w && y >= by && y < by + h,
    )
    .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
}

/** Which district a project lives in, and the hotspot that introduces it. */
export function whereIs(project: string) {
  for (const [district, { hotspots }] of Object.entries(LAYOUT)) {
    const hotspot = hotspots.find((h) => h.project === project);
    if (hotspot) return { district: district as DistrictId, hotspot };
  }
  return undefined;
}
