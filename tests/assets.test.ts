import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ANY_FRAME_KEYS, ANY_POSES, FOOD_LAYOUT, SHOWER_ASSET, SHOWER_HEAD, SOAP_ASSET } from '../src/content/assets';
import { FOODS, FOOD_KINDS, KIND_DEFS, KIND_LABELS } from '../src/content/foods';
import { ROOM_ORDER, ROOMS } from '../src/content/rooms';
import { STAT_IDS, STATS } from '../src/content/stats';

const root = resolve(import.meta.dirname, '..');
const asset = (path: string): string => resolve(root, 'public', path);

describe('content integrity', () => {
  it('has a sprite for every food', () => {
    expect(FOODS.length).toBeGreaterThan(0);
    const ids = new Set<string>();
    for (const food of FOODS) {
      expect(ids.has(food.id), `duplicate food ${food.id}`).toBe(false);
      ids.add(food.id);
      expect(existsSync(asset(`assets/comida/${food.id}.webp`)), `missing sprite ${food.id}`).toBe(true);
    }
    const counts = new Map<string, number>();
    for (const food of FOODS) counts.set(food.kind, (counts.get(food.kind) ?? 0) + 1);
    for (const kind of FOOD_KINDS) {
      expect(KIND_DEFS[kind].label.length).toBeGreaterThan(0);
      expect(KIND_LABELS[kind]).toBe(KIND_DEFS[kind].label);
    }
    expect(counts.size).toBeGreaterThan(0);
  });

  it('has every any frame, bath asset and audio file', () => {
    for (const key of ANY_FRAME_KEYS) {
      expect(existsSync(asset(`assets/any/${key}.webp`)), `missing ${key}`).toBe(true);
    }
    expect(existsSync(asset('assets/bath/jabon.webp'))).toBe(true);
    expect(existsSync(asset('assets/bath/regadera.webp'))).toBe(true);
    expect(SOAP_ASSET.url).toContain('assets/bath/jabon.webp');
    expect(SHOWER_ASSET.url).toContain('assets/bath/regadera.webp');
    expect(SOAP_ASSET.width).toBeGreaterThan(0);
    expect(SHOWER_ASSET.width).toBeGreaterThan(0);
    expect(SHOWER_HEAD.y).toBeLessThan(0);
    for (const file of ['click.ogg', 'naa22.mp3', 'eat_3.ogg', 'a7a7e7e7e7e.ogg', 'a7e7e7e.mp3', 'a7777.ogg', 'no.ogg']) {
      expect(existsSync(asset(`assets/audio/${file}`)), `missing ${file}`).toBe(true);
    }
  });

  it('has coherent layout constants', () => {
    expect(FOOD_LAYOUT.size).toBeGreaterThan(0);
    expect(FOOD_LAYOUT.hitTop).toBeLessThan(FOOD_LAYOUT.hitBottom);
    expect(FOOD_LAYOUT.hitHalfW).toBeGreaterThan(0);
    expect(ANY_POSES.awake.contentW).toBeGreaterThan(0);
    expect(ANY_POSES.sleep.contentH).toBeGreaterThan(0);
  });

  it('has rooms, stats and the pwa manifest/icons', () => {
    expect(ROOM_ORDER.length).toBeGreaterThan(0);
    for (const id of ROOM_ORDER) {
      expect(ROOMS[id].id).toBe(id);
      expect(ROOMS[id].floorY).toBeGreaterThan(0);
      expect(ROOMS[id].any.x).toBeGreaterThan(0);
    }
    expect(STATS.length).toBe(STAT_IDS.length);
    const manifest = JSON.parse(readFileSync(asset('manifest.webmanifest'), 'utf8')) as {
      start_url: string;
      icons: Array<{ src: string }>;
    };
    expect(manifest.start_url).toBeTruthy();
    for (const icon of manifest.icons) {
      expect(existsSync(asset(icon.src)), `missing ${icon.src}`).toBe(true);
    }
    expect(existsSync(asset('icons/apple-touch-icon.png'))).toBe(true);
  });
});
