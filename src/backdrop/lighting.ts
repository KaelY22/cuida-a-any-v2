import { mixHex, tinted, withAlpha, type RGB } from './color';

export type BackdropPhase = 'dia' | 'tarde' | 'noche';

export const PHASES: BackdropPhase[] = ['dia', 'tarde', 'noche'];

export const NEUTRAL = {
  wallTop: '#f7f4ef',
  wallBottom: '#efeae1',
  sideFar: '#f6f2ec',
  sideNear: '#eee9e1',
  ceilingFar: '#f4f0ea',
  ceilingNear: '#f0ece5',
  floorFar: '#e9e2d6',
  floorMid: '#e1d8c9',
  floorNear: '#d2c7b4',
  baseboard: '#fbf9f5',
  line: '#b3a696',
  outline: '#4a3629',
  cove: '#d9d1c4',
  frame: '#e6ded2',
  frameHi: '#fbf8f2',
  frameShadow: '#b3a898',
  curtainBase: '#fbf9f6',
  curtainLight: '#ffffff',
  curtainShade: '#e3dbd0',
  lampBody: '#f6f3ee',
  lampRim: '#c9c1b4',
};

export interface Shaft {
  dx: number;
  dy: number;
  dz: number;
  color: string;
  alpha: number;
}

export interface PhaseStyle {
  id: BackdropPhase;
  tint: RGB;
  interior: typeof NEUTRAL;
  sky: {
    top: string;
    mid: string;
    bottom: string;
    hills: [string, string];
    groundTop: string;
    groundBottom: string;
    cloud: string;
    cloudShade: string;
  };
  sun?: { u: number; v: number; radius: number; core: string; glow: string };
  moon?: { u: number; v: number; radius: number; color: string; glow: string };
  stars: number;
  bloom: { color: string; alpha: number };
  shaft?: Shaft;
  lampGlow: { color: string; alpha: number };
  coveGlow: { color: string; alpha: number };
  floorPool: { color: string; alpha: number };
  floorReflection: { color: string; alpha: number };
  skySheen: { color: string; alpha: number };
  vignette: number;
  grain: number;
  windowDim: number;
}

export function tintAll(tint: RGB): typeof NEUTRAL {
  const out = {} as Record<string, string>;
  for (const [key, value] of Object.entries(NEUTRAL)) out[key] = tinted(value, tint);
  return out as unknown as typeof NEUTRAL;
}

export const STYLES: Record<BackdropPhase, PhaseStyle> = {
  dia: {
    id: 'dia',
    tint: [0.975, 0.966, 0.95],
    interior: tintAll([0.975, 0.966, 0.95]),
    sky: {
      top: '#9cc4e6',
      mid: '#c6e0f1',
      bottom: '#eef5f5',
      hills: ['#b8ccbe', '#a7bfae'],
      groundTop: '#cfe0c4',
      groundBottom: '#b9d0ac',
      cloud: '#ffffff',
      cloudShade: '#d8e6f0',
    },
    sun: { u: 0.82, v: 0.12, radius: 26, core: '#fffbe9', glow: '#ffe9b8' },
    stars: 0,
    bloom: { color: '#fff3dc', alpha: 0.24 },
    shaft: { dx: -0.42, dy: -1, dz: -0.62, color: '#fff0cf', alpha: 0.26 },
    lampGlow: { color: '#ffe6bd', alpha: 0 },
    coveGlow: { color: '#fff0d4', alpha: 0.08 },
    floorPool: { color: '#ffffff', alpha: 0 },
    floorReflection: { color: '#e4effb', alpha: 0.2 },
    skySheen: { color: '#ffffff', alpha: 0.06 },
    vignette: 0.14,
    grain: 0.035,
    windowDim: 0,
  },
  tarde: {
    id: 'tarde',
    tint: [0.99, 0.875, 0.755],
    interior: tintAll([0.99, 0.875, 0.755]),
    sky: {
      top: '#8496c4',
      mid: '#e3ab8c',
      bottom: '#ffd09a',
      hills: ['#b3957f', '#9c806c'],
      groundTop: '#d2ab7f',
      groundBottom: '#b8936a',
      cloud: '#ffd7b3',
      cloudShade: '#eaa28a',
    },
    sun: { u: 0.64, v: 0.74, radius: 30, core: '#fff2c8', glow: '#ffac5e' },
    stars: 0,
    bloom: { color: '#ffb56a', alpha: 0.4 },
    shaft: { dx: -0.55, dy: -1, dz: -1.25, color: '#ffb463', alpha: 0.38 },
    lampGlow: { color: '#ffd39a', alpha: 0.12 },
    coveGlow: { color: '#ffc68a', alpha: 0.2 },
    floorPool: { color: '#ffb46a', alpha: 0.08 },
    floorReflection: { color: '#ffbe7c', alpha: 0.32 },
    skySheen: { color: '#ffe0b8', alpha: 0.07 },
    vignette: 0.22,
    grain: 0.035,
    windowDim: 0,
  },
  noche: {
    id: 'noche',
    tint: [0.42, 0.455, 0.56],
    interior: tintAll([0.42, 0.455, 0.56]),
    sky: {
      top: '#0e1732',
      mid: '#1c284d',
      bottom: '#3a466f',
      hills: ['#1a2340', '#141c34'],
      groundTop: '#232d4c',
      groundBottom: '#161f38',
      cloud: '#4a5780',
      cloudShade: '#2c3860',
    },
    moon: { u: 0.26, v: 0.3, radius: 20, color: '#f5edd2', glow: '#aab9ea' },
    stars: 46,
    bloom: { color: '#8ea3db', alpha: 0.14 },
    lampGlow: { color: '#ffd9a3', alpha: 0.9 },
    coveGlow: { color: '#ffce94', alpha: 0.62 },
    floorPool: { color: '#f2b97c', alpha: 0.3 },
    floorReflection: { color: '#7f93cc', alpha: 0.2 },
    skySheen: { color: '#a9bdec', alpha: 0.05 },
    vignette: 0.4,
    grain: 0.04,
    windowDim: 0.06,
  },
};

export function shaftColor(style: PhaseStyle, alphaScale = 1): string {
  if (!style.shaft) return withAlpha('#ffffff', 0);
  return withAlpha(style.shaft.color, style.shaft.alpha * alphaScale);
}

export function shade(hex: string, amount: number): string {
  return mixHex(hex, '#2a211c', amount);
}
