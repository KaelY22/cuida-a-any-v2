import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FOODS, FOODS_BY_ID, KIND_DEFS, type Food } from '../src/content/foods';
import { setupEnv, type TestEnv } from './helpers';

let env: TestEnv;

const firstOfKind = (kind: Food['kind']): Food => {
  const food = FOODS.find((item) => item.kind === kind);
  if (!food) throw new Error(`missing ${kind}`);
  return food;
};

beforeEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.resetModules();
  env = setupEnv();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  void env;
});

describe('eating', () => {
  it('feeds a comida and boosts hunger, thirst and happiness', async () => {
    const s = await import('../src/core/state');
    const events = await import('../src/core/events');
    const { feedAny } = await import('../src/core/actions/eating');
    s.loadGame();
    s.setStats({ hambre: 20, sed: 20, felicidad: 20, sueno: 50, limpieza: 50, salud: 50 });
    const food = firstOfKind('comida');
    const eaten: Food[] = [];
    events.on('any:ate', (item) => eaten.push(item));
    expect(feedAny(food)).toBe('ate');
    expect(s.getState().stats.hambre).toBeCloseTo(Math.min(100, 20 + food.hunger));
    expect(s.getState().stats.sed).toBeCloseTo(Math.min(100, 20 + food.thirst));
    expect(s.getState().stats.felicidad).toBeCloseTo(Math.min(100, 20 + food.happiness));
    expect(eaten).toEqual([food]);
  });

  it('refuses food when the primary stat is full', async () => {
    const s = await import('../src/core/state');
    const events = await import('../src/core/events');
    const { feedAny } = await import('../src/core/actions/eating');
    s.loadGame();
    s.setStats({ hambre: 100, sed: 20, felicidad: 20, sueno: 50, limpieza: 50, salud: 50 });
    let refused = 0;
    events.on('any:refused', () => {
      refused += 1;
    });
    expect(feedAny(firstOfKind('comida'))).toBe('refused');
    expect(refused).toBe(1);
    expect(s.getState().stats.hambre).toBe(100);
  });

  it('has a small refusal chance between 90 and 100', async () => {
    const s = await import('../src/core/state');
    const { feedAny } = await import('../src/core/actions/eating');
    s.loadGame();
    const food = firstOfKind('dulce');
    s.setStats({ hambre: 95, sed: 20, felicidad: 20, sueno: 50, limpieza: 50, salud: 50 });
    vi.spyOn(Math, 'random').mockReturnValue(0.05);
    expect(feedAny(food)).toBe('refused');
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    expect(feedAny(food)).toBe('ate');
    expect(s.getState().stats.hambre).toBeGreaterThanOrEqual(95);
  });

  it('uses sed for bebidas', async () => {
    const s = await import('../src/core/state');
    const { feedAny } = await import('../src/core/actions/eating');
    s.loadGame();
    const drink = firstOfKind('bebida');
    s.setStats({ hambre: 20, sed: 100, felicidad: 50, sueno: 50, limpieza: 50, salud: 50 });
    expect(feedAny(drink)).toBe('refused');
    s.setStats({ hambre: 100, sed: 20, felicidad: 50, sueno: 50, limpieza: 50, salud: 50 });
    expect(feedAny(drink)).toBe('ate');
    expect(s.getState().stats.sed).toBeCloseTo(Math.min(100, 20 + drink.thirst));
  });

  it('heals with medicina and refuses when salud is full', async () => {
    const s = await import('../src/core/state');
    const { feedAny } = await import('../src/core/actions/eating');
    s.loadGame();
    const medicine = firstOfKind('medicina');
    s.setStats({ hambre: 20, sed: 20, felicidad: 50, sueno: 50, limpieza: 50, salud: 100 });
    expect(feedAny(medicine)).toBe('refused');
    s.setStats({ hambre: 20, sed: 20, felicidad: 50, sueno: 50, limpieza: 50, salud: 50 });
    expect(feedAny(medicine)).toBe('ate');
    expect(s.getState().stats.salud).toBe(50 + (KIND_DEFS.medicina.heal ?? 0));
  });

  it('feedById resolves foods and rejects unknown ids', async () => {
    const s = await import('../src/core/state');
    const { feedById } = await import('../src/core/actions/eating');
    s.loadGame();
    const food = FOODS[0];
    expect(feedById('not-a-food')).toBeNull();
    expect(feedById(food.id)).toEqual(food);
    expect(FOODS_BY_ID.get(food.id)).toEqual(food);
  });
});

describe('petting', () => {
  it('adds happiness and emits an event unless asleep', async () => {
    const s = await import('../src/core/state');
    const events = await import('../src/core/events');
    const { petAny } = await import('../src/core/actions/petting');
    s.loadGame();
    s.setStats({ hambre: 50, sed: 50, felicidad: 50, sueno: 50, limpieza: 50, salud: 50 });
    let petted = 0;
    events.on('any:petted', () => {
      petted += 1;
    });
    petAny();
    expect(s.getState().stats.felicidad).toBe(52);
    expect(petted).toBe(1);
    s.setAsleep(true);
    petAny();
    expect(s.getState().stats.felicidad).toBe(52);
    expect(petted).toBe(1);
    s.setAsleep(false);
    s.setStat('felicidad', 99);
    petAny();
    expect(s.getState().stats.felicidad).toBe(100);
  });
});
