import { describe, expect, it } from 'vitest';
import { parseColor } from '../src/backdrop/color';
import { PHASES, STYLES, type PhaseStyle } from '../src/backdrop/lighting';
import { themeStyle } from '../src/backdrop/themes';
import { ACHIEVEMENT_DEFS, LIFETIME_KEYS } from '../src/content/achievements';
import { CATALOG, CATALOG_BY_ID, CATEGORY_DEFS, themeItemId } from '../src/content/catalog';
import { MISSION_BY_ID, MISSION_POOL, missionsForDay } from '../src/content/missions';
import { DEFAULT_THEME_ID, THEMES, isThemeId } from '../src/content/themes';

function colorStrings(style: PhaseStyle): string[] {
  const out: string[] = [];
  const add = (value: unknown): void => {
    if (typeof value === 'string') out.push(value);
  };
  for (const value of Object.values(style.interior)) add(value);
  for (const value of Object.values(style.sky)) {
    if (Array.isArray(value)) value.forEach(add);
    else add(value);
  }
  if (style.sun) {
    add(style.sun.core);
    add(style.sun.glow);
  }
  if (style.moon) {
    add(style.moon.color);
    add(style.moon.glow);
  }
  add(style.bloom.color);
  add(style.lampGlow.color);
  add(style.coveGlow.color);
  add(style.floorPool.color);
  add(style.floorReflection.color);
  add(style.skySheen.color);
  if (style.shaft) add(style.shaft.color);
  return out;
}

describe('theme styles', () => {
  it('returns the base style for default, null and unknown themes', () => {
    for (const phase of PHASES) {
      expect(themeStyle(null, phase)).toBe(STYLES[phase]);
      expect(themeStyle(undefined, phase)).toBe(STYLES[phase]);
      expect(themeStyle(DEFAULT_THEME_ID, phase)).toBe(STYLES[phase]);
      expect(themeStyle('misterio', phase)).toBe(STYLES[phase]);
    }
  });

  it('builds a valid cached lavanda style for every phase', () => {
    for (const phase of PHASES) {
      const base = STYLES[phase];
      const style = themeStyle('lavanda', phase);
      expect(style).toBe(themeStyle('lavanda', phase));
      expect(style.id).toBe(base.id);
      expect(style.stars).toBe(base.stars);
      expect(style.vignette).toBe(base.vignette);
      expect(style.grain).toBe(base.grain);
      expect(style.windowDim).toBe(base.windowDim);
      expect(style.bloom.alpha).toBe(base.bloom.alpha);
      expect(style.coveGlow.alpha).toBe(base.coveGlow.alpha);
      expect(style.floorPool.alpha).toBe(base.floorPool.alpha);
      expect(style.floorReflection.alpha).toBe(base.floorReflection.alpha);
      expect(style.skySheen.alpha).toBe(base.skySheen.alpha);
      expect(style.lampGlow).toEqual(base.lampGlow);
      expect(style.sky.top).not.toBe(base.sky.top);
      expect(style.tint).not.toEqual(base.tint);
      if (base.sun) expect(style.sun?.radius).toBe(base.sun.radius);
      if (base.moon) expect(style.moon?.radius).toBe(base.moon.radius);
      if (base.shaft) {
        expect(style.shaft?.dx).toBe(base.shaft.dx);
        expect(style.shaft?.alpha).toBe(base.shaft.alpha);
      }
      for (const color of colorStrings(style)) {
        expect(color).toMatch(/^(#[0-9a-f]{3,6}|rgba?\()/i);
        const rgb = parseColor(color);
        for (const channel of rgb) {
          expect(Number.isFinite(channel)).toBe(true);
          expect(channel).toBeGreaterThanOrEqual(0);
          expect(channel).toBeLessThanOrEqual(255);
        }
      }
    }
  });
});

describe('economy content', () => {
  it('rotates three distinct missions per day deterministically', () => {
    const start = Date.UTC(2026, 0, 1);
    for (let offset = 0; offset < 400; offset += 1) {
      const date = new Date(start + offset * 86_400_000);
      const day = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
      const missions = missionsForDay(day);
      expect(missions).toHaveLength(3);
      expect(new Set(missions.map((mission) => mission.id)).size).toBe(3);
      expect(missionsForDay(day).map((mission) => mission.id)).toEqual(missions.map((mission) => mission.id));
      for (const mission of missions) {
        expect(MISSION_BY_ID.get(mission.id)).toBe(mission);
        expect(mission.target).toBeGreaterThan(0);
        expect(mission.reward).toBeGreaterThan(0);
        expect(mission.title.length).toBeGreaterThan(0);
      }
    }
    expect(new Set(MISSION_POOL.map((mission) => mission.id)).size).toBe(MISSION_POOL.length);
  });

  it('has coherent achievements, catalog categories and themes', () => {
    expect(ACHIEVEMENT_DEFS.length).toBeGreaterThan(0);
    expect(new Set(ACHIEVEMENT_DEFS.map((item) => item.id)).size).toBe(ACHIEVEMENT_DEFS.length);
    for (const achievement of ACHIEVEMENT_DEFS) {
      expect(achievement.goal).toBeGreaterThan(0);
      expect(achievement.reward).toBeGreaterThan(0);
      expect(LIFETIME_KEYS).toContain(achievement.metric);
    }
    expect(new Set(CATEGORY_DEFS.map((item) => item.id)).size).toBe(CATEGORY_DEFS.length);
    for (const category of CATEGORY_DEFS) {
      expect(category.name.length).toBeGreaterThan(0);
      expect(category.icon).toContain('<svg');
    }
    expect(CATEGORY_DEFS.some((category) => category.id === 'temas')).toBe(true);
    expect(new Set(CATALOG.map((item) => item.id)).size).toBe(CATALOG.length);
    for (const item of CATALOG) {
      expect(item.price).toBeGreaterThan(0);
      expect(CATALOG_BY_ID.get(item.id)).toBe(item);
      expect(CATEGORY_DEFS.some((category) => category.id === item.category)).toBe(true);
      if (item.kind === 'theme') {
        expect(isThemeId(item.ref)).toBe(true);
        expect(themeItemId(item.ref ?? '')).toBe(item.id);
      }
    }
    expect(CATALOG.some((item) => item.kind === 'theme' && item.ref === 'lavanda')).toBe(true);
    expect(isThemeId(DEFAULT_THEME_ID)).toBe(true);
    expect(THEMES[DEFAULT_THEME_ID]?.swatch).toHaveLength(3);
  });
});
