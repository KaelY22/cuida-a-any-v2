import { STYLES, tintAll, type BackdropPhase, type PhaseStyle } from './lighting';
import type { RGB } from './color';

interface SkyPatch {
  top: string;
  mid: string;
  bottom: string;
  hills: [string, string];
  groundTop: string;
  groundBottom: string;
  cloud: string;
  cloudShade: string;
}

interface LavandaPalette {
  tint: RGB;
  sky: SkyPatch;
  core: { sun?: { core: string; glow: string }; moon?: { color: string; glow: string } };
  bloom: string;
  shaft?: string;
  coveGlow: string;
  floorPool: string;
  floorReflection: string;
  skySheen: string;
}

const LAVANDA: Record<BackdropPhase, LavandaPalette> = {
  dia: {
    tint: [0.955, 0.94, 1],
    sky: {
      top: '#b3a5e6',
      mid: '#d7c8f4',
      bottom: '#f4edff',
      hills: ['#bdb0dc', '#a89cc9'],
      groundTop: '#d8cfe8',
      groundBottom: '#c3b8d8',
      cloud: '#ffffff',
      cloudShade: '#ddd2f2',
    },
    core: { sun: { core: '#fff6fb', glow: '#ffc4de' } },
    bloom: '#f5e6ff',
    shaft: '#f4e9ff',
    coveGlow: '#e9d8ff',
    floorPool: '#e9d8ff',
    floorReflection: '#e2d8ff',
    skySheen: '#ffffff',
  },
  tarde: {
    tint: [0.975, 0.87, 1],
    sky: {
      top: '#8c7cc8',
      mid: '#cfa0d8',
      bottom: '#f6c8e4',
      hills: ['#b997c2', '#a182ae'],
      groundTop: '#dcb4d4',
      groundBottom: '#c39bbd',
      cloud: '#fbd7ee',
      cloudShade: '#e6a5cf',
    },
    core: { sun: { core: '#fff0f5', glow: '#ff9ec4' } },
    bloom: '#f0a4e0',
    shaft: '#f2a3d8',
    coveGlow: '#e8a6e8',
    floorPool: '#e9a6d8',
    floorReflection: '#e9b4ec',
    skySheen: '#fbe0f6',
  },
  noche: {
    tint: [0.43, 0.41, 0.63],
    sky: {
      top: '#181040',
      mid: '#2b2065',
      bottom: '#4b3a86',
      hills: ['#2a2160', '#1e1848'],
      groundTop: '#352c6a',
      groundBottom: '#221c4a',
      cloud: '#5b4c96',
      cloudShade: '#3a2f70',
    },
    core: { moon: { color: '#f7eefc', glow: '#b9a8f0' } },
    bloom: '#9f8ce0',
    coveGlow: '#d6b6f5',
    floorPool: '#d2aef2',
    floorReflection: '#9a8ce0',
    skySheen: '#c3b4ff',
  },
};

const cache = new Map<string, PhaseStyle>();

function buildLavanda(phase: BackdropPhase): PhaseStyle {
  const base = STYLES[phase];
  const palette = LAVANDA[phase];
  const style: PhaseStyle = {
    ...base,
    tint: palette.tint,
    interior: tintAll(palette.tint),
    sky: { ...base.sky, ...palette.sky },
    bloom: { ...base.bloom, color: palette.bloom },
    coveGlow: { ...base.coveGlow, color: palette.coveGlow },
    floorPool: { ...base.floorPool, color: palette.floorPool },
    floorReflection: { ...base.floorReflection, color: palette.floorReflection },
    skySheen: { ...base.skySheen, color: palette.skySheen },
  };
  if (base.sun && palette.core.sun) style.sun = { ...base.sun, ...palette.core.sun };
  if (base.moon && palette.core.moon) style.moon = { ...base.moon, ...palette.core.moon };
  if (base.shaft && palette.shaft) style.shaft = { ...base.shaft, color: palette.shaft };
  return style;
}

export function themeStyle(themeId: string | null | undefined, phase: BackdropPhase): PhaseStyle {
  if (themeId !== 'lavanda') return STYLES[phase];
  const key = `${themeId}:${phase}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const style = buildLavanda(phase);
  cache.set(key, style);
  return style;
}
