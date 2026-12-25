export type Mood = 'night' | 'day';

/** Named paints. Accents match the design system's `midnight` and `sketch`. */
export interface Paints {
  mood: Mood;
  sky: string[];
  far: string[];
  mid: string[];
  ink: string;
  wall: Record<
    'a' | 'b' | 'c' | 'd',
    [light: string, base: string, dark: string]
  >;
  metal: [light: string, base: string, dark: string];
  wood: [light: string, base: string, dark: string];
  leaf: [light: string, base: string, dark: string];
  water: [light: string, base: string, dark: string];
  ice: [light: string, base: string, dark: string];
  ground: [light: string, base: string, dark: string, line: string];
  glassLit: string[];
  glassDark: string;
  board: string;
  primary: string;
  secondary: string;
  tertiary: string;
  success: string;
  warning: string;
  violet: string;
  paper: string;
}

const night: Paints = {
  mood: 'night',
  sky: ['#05050f', '#0a0a1a', '#141031', '#2a1148', '#4c1758', '#7a2360'],
  far: ['#17132f', '#1f183d', '#3a2358'],
  mid: ['#0f0f22', '#15152c', '#262645'],
  ink: '#04040b',
  wall: {
    a: ['#2f2f4d', '#20203a', '#141428'],
    b: ['#3b2a44', '#291d33', '#191222'],
    c: ['#24384a', '#182736', '#0f1a26'],
    d: ['#403436', '#2b2226', '#1a1519'],
  },
  metal: ['#6f7390', '#43465f', '#262839'],
  wood: ['#6b4a3a', '#48302a', '#2c1d1d'],
  leaf: ['#2f7a4e', '#1c4d38', '#102d26'],
  water: ['#2c5a86', '#132d4e', '#0a1830'],
  ice: ['#c6f3ff', '#6db9dc', '#2f6b98'],
  ground: ['#2b2b46', '#1a1a30', '#101022', '#0b0b18'],
  glassLit: ['#ffd98a', '#ffb45e', '#9ff0ff', '#ff9ccc'],
  glassDark: '#0c1224',
  board: '#0a0a18',
  primary: '#22d3ee',
  secondary: '#facc15',
  tertiary: '#f955a4',
  success: '#39ff14',
  warning: '#ff8c00',
  violet: '#a78bfa',
  paper: '#d9d4e8',
};

const day: Paints = {
  mood: 'day',
  sky: ['#5fb4ee', '#86caf5', '#aeddfa', '#d2eefb', '#eef8f6', '#fff3d9'],
  far: ['#a9d2e8', '#c3e2f0', '#def1f8'],
  mid: ['#a8c9dc', '#dcebf3', '#ffffff'],
  ink: '#23364a',
  wall: {
    a: ['#ffffff', '#eef3f5', '#c5d3dc'],
    b: ['#fff8ea', '#f6ead3', '#d5c3a2'],
    c: ['#eaf7f6', '#cfe9e8', '#9cc5c8'],
    d: ['#fdf0ea', '#f3d9cd', '#cfa897'],
  },
  metal: ['#ffffff', '#b9c8d3', '#7f94a4'],
  wood: ['#e2b683', '#c39260', '#95683f'],
  leaf: ['#8fd86a', '#43a857', '#1f7547'],
  water: ['#b9f0f5', '#56c1dc', '#2a8fc0'],
  ice: ['#ffffff', '#d3f1fb', '#8fcbe6'],
  ground: ['#ffffff', '#e6ebe9', '#c9d2d2', '#b1bfc2'],
  glassLit: ['#8fdcf5', '#b5ebfa', '#6cc7ea', '#d8f6ff'],
  glassDark: '#4a9cc8',
  board: '#ffffff',
  primary: '#1450d7',
  secondary: '#d98a00',
  tertiary: '#d11a35',
  success: '#0a8a42',
  warning: '#d9540b',
  violet: '#6a4bd0',
  paper: '#fffdf6',
};

export const PAINTS: Record<Mood, Paints> = { night, day };
