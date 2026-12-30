import { afterEach, describe, expect, it, vi } from 'vitest';
import { setupEnv } from './helpers';

const NOW = new Date('2026-06-01T12:00:00Z').getTime();

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('tab lock', () => {
  it('claims a free lock and rejects a fresh foreign lock', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    vi.resetModules();
    const env = setupEnv();
    const lock = await import('../src/core/tabLock');
    const state = await import('../src/core/state');
    const blocked = vi.fn();
    expect(lock.startTabLock(blocked)).toBe(true);
    expect(env.store.has('any2_tab')).toBe(true);
    expect(state.isSaveEnabled()).toBe(true);
    expect(blocked).not.toHaveBeenCalled();
  });

  it('blocks when another tab owns a fresh lock and allows stale locks', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    vi.resetModules();
    setupEnv();
    const env = setupEnv();
    env.store.set('any2_tab', JSON.stringify({ id: 'other-tab', at: NOW - 1000 }));
    vi.resetModules();
    const lock = await import('../src/core/tabLock');
    const state = await import('../src/core/state');
    const blocked = vi.fn();
    expect(lock.startTabLock(blocked)).toBe(false);
    expect(state.isSaveEnabled()).toBe(false);
    expect(blocked).not.toHaveBeenCalled();

    env.store.set('any2_tab', JSON.stringify({ id: 'other-tab', at: NOW - 10_000 }));
    vi.resetModules();
    const lock2 = await import('../src/core/tabLock');
    expect(lock2.claimTab()).toBe(true);
  });

  it('loses ownership on a foreign storage event and takeOver reloads', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    vi.resetModules();
    const env = setupEnv();
    const lock = await import('../src/core/tabLock');
    const state = await import('../src/core/state');
    state.loadGame();
    const blocked = vi.fn();
    expect(lock.startTabLock(blocked)).toBe(true);
    env.store.set('any2_tab', JSON.stringify({ id: 'other-tab', at: NOW }));
    env.emitWindow('storage', { key: 'any2_tab' });
    expect(blocked).toHaveBeenCalledTimes(1);
    expect(state.isSaveEnabled()).toBe(false);
    lock.takeOver();
    expect(env.reload).toHaveBeenCalledTimes(1);
    expect(env.store.has('any2_tab')).toBe(false);
  });
});

describe('rooms and expressions', () => {
  it('wraps room navigation', async () => {
    vi.resetModules();
    const { neighborRoom } = await import('../src/ui/roomNav');
    expect(neighborRoom('sala', 1)).toBe('cocina');
    expect(neighborRoom('sala', -1)).toBe('bano');
    expect(neighborRoom('bano', 1)).toBe('sala');
    expect(neighborRoom('habitacion', -1)).toBe('cocina');
  });

  it('picks expressions by priority', async () => {
    const { expressionFor } = await import('../src/core/expression');
    const base = { hambre: 50, sed: 50, felicidad: 50, sueno: 50, limpieza: 50, salud: 50 };
    expect(expressionFor(base)).toBe('normal');
    expect(expressionFor({ ...base, salud: 29, sueno: 10 })).toBe('enferma');
    expect(expressionFor({ ...base, sueno: 19, hambre: 10 })).toBe('somnolienta');
    expect(expressionFor({ ...base, hambre: 29 })).toBe('enojada');
    expect(expressionFor({ ...base, sed: 29 })).toBe('enojada');
    expect(expressionFor({ ...base, felicidad: 19 })).toBe('triste');
    expect(expressionFor({ ...base, felicidad: 39 })).toBe('aburrida');
    expect(expressionFor({ ...base, felicidad: 40 })).toBe('normal');
  });
});

describe('day cycle', () => {
  it('maps hours to phases and notifies watchers', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    vi.resetModules();
    setupEnv();
    const day = await import('../src/core/daynight');
    day.setTimeOverride(6);
    expect(day.dayPhase()).toBe('noche');
    day.setTimeOverride(7);
    expect(day.dayPhase()).toBe('dia');
    day.setTimeOverride(15);
    expect(day.dayPhase()).toBe('dia');
    day.setTimeOverride(16);
    expect(day.dayPhase()).toBe('tarde');
    day.setTimeOverride(19);
    expect(day.dayPhase()).toBe('tarde');
    day.setTimeOverride(20);
    expect(day.dayPhase()).toBe('noche');
    const seen: string[] = [];
    const stop = day.watchDayPhase((phase) => seen.push(phase));
    expect(seen).toEqual(['noche']);
    day.setTimeOverride(12);
    expect(seen).toEqual(['noche', 'dia']);
    day.setTimeOverride(13);
    expect(seen).toEqual(['noche', 'dia']);
    stop();
    day.setTimeOverride(null);
    expect(seen).toEqual(['noche', 'dia']);
  });
});
