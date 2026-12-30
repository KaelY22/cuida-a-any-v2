import { afterEach, describe, expect, it, vi } from 'vitest';
import { setupEnv, saveFile } from './helpers';

const NOW = new Date('2026-06-01T12:00:00Z').getTime();

function setup(save?: unknown) {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.resetModules();
  return setupEnv(save === undefined ? {} : { save });
}

const all = (value: number) => ({
  hambre: value,
  sed: value,
  felicidad: value,
  sueno: value,
  limpieza: value,
  salud: value,
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('simulate', () => {
  it('applies awake decay rates over minutes', async () => {
    setup();
    const s = await import('../src/core/state');
    const sim = await import('../src/core/simulate');
    s.loadGame();
    s.setStats(all(50));
    sim.decay(10, false);
    const stats = s.getState().stats;
    expect(stats.hambre).toBeCloseTo(40);
    expect(stats.sed).toBeCloseTo(38);
    expect(stats.felicidad).toBeCloseTo(44);
    expect(stats.sueno).toBeCloseTo(10);
    expect(stats.salud).toBeCloseTo(47.5);
    expect(stats.limpieza).toBeCloseTo(46);
  });

  it('applies asleep decay rates and refills sueno', async () => {
    setup();
    const s = await import('../src/core/state');
    const sim = await import('../src/core/simulate');
    s.loadGame();
    s.setStats(all(50));
    sim.decay(10, true);
    const stats = s.getState().stats;
    expect(stats.hambre).toBeCloseTo(46);
    expect(stats.sed).toBeCloseTo(45);
    expect(stats.felicidad).toBeCloseTo(53);
    expect(stats.sueno).toBe(100);
    expect(stats.salud).toBeCloseTo(51);
    expect(stats.limpieza).toBeCloseTo(49);
  });

  it('charges neglect only for minutes spent below the threshold', async () => {
    setup();
    const s = await import('../src/core/state');
    const sim = await import('../src/core/simulate');
    s.loadGame();

    s.setStats({ ...all(50), hambre: 0 });
    sim.decay(10, false);
    expect(s.getState().stats.salud).toBeCloseTo(50 - 2.5 - 5.5);

    s.setStats({ ...all(50), hambre: 12 });
    sim.decay(10, false);
    expect(s.getState().stats.salud).toBeCloseTo(50 - 2.5 - 0.55 * 7);
  });

  it('holds a full stat until fullUntil and then decays it', async () => {
    setup();
    const s = await import('../src/core/state');
    const sim = await import('../src/core/simulate');
    s.loadGame();
    s.setStats(all(50));
    s.setStat('hambre', 100);
    sim.decay(2, false);
    expect(s.getState().stats.hambre).toBe(100);
    vi.setSystemTime(NOW + 6 * 60_000);
    sim.decay(1, false);
    expect(s.getState().stats.hambre).toBeCloseTo(99);
  });

  it('applies offline decay clamped to 24 hours and wakes at full sueno', async () => {
    setup(
      saveFile({
        stats: all(50),
        asleep: false,
        savedAt: NOW - 10 * 60_000,
      }),
    );
    const s = await import('../src/core/state');
    const sim = await import('../src/core/simulate');
    s.loadGame();
    sim.applyOffline();
    expect(s.getState().stats.hambre).toBeCloseTo(40);
    expect(s.getState().stats.sed).toBeCloseTo(38);

    vi.resetModules();
    setupEnv({
      save: saveFile({ stats: all(50), asleep: false, savedAt: NOW - 5000 * 60_000 }),
    });
    const s2 = await import('../src/core/state');
    const sim2 = await import('../src/core/simulate');
    s2.loadGame();
    sim2.applyOffline();
    expect(s2.getState().stats.hambre).toBe(0);
    expect(s2.getState().stats.limpieza).toBe(0);

    vi.resetModules();
    setupEnv({
      save: saveFile({
        stats: { ...all(50), sueno: 95 },
        asleep: true,
        savedAt: NOW - 10 * 60_000,
      }),
    });
    const s3 = await import('../src/core/state');
    const sim3 = await import('../src/core/simulate');
    s3.loadGame();
    sim3.applyOffline();
    expect(s3.getState().asleep).toBe(false);
  });

  it('ticks using real elapsed time', async () => {
    setup();
    const s = await import('../src/core/state');
    const sim = await import('../src/core/simulate');
    s.loadGame();
    s.setStats(all(50));
    sim.tick(NOW + 60_000);
    expect(s.getState().stats.hambre).toBeCloseTo(49);
    sim.tick(NOW + 120_000);
    expect(s.getState().stats.hambre).toBeCloseTo(48);
  });

  it('catches up when the tab becomes visible again', async () => {
    const env = setup();
    const s = await import('../src/core/state');
    const sim = await import('../src/core/simulate');
    s.loadGame();
    s.setStats(all(50));
    sim.startClock();
    vi.setSystemTime(NOW + 60_000);
    env.setVisibility('visible');
    env.emitDocument('visibilitychange');
    expect(s.getState().stats.hambre).toBeCloseTo(49);
  });
});
