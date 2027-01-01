import { afterEach, describe, expect, it, vi } from 'vitest';
import { setupEnv, saveFile } from './helpers';

const NOW = new Date('2026-06-01T12:00:00Z').getTime();

function setup(save?: unknown) {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.resetModules();
  return setupEnv(save === undefined ? {} : { save });
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('state', () => {
  it('creates a fresh v6 save with defaults', async () => {
    setup();
    const s = await import('../src/core/state');
    const game = s.loadGame();
    expect(game.v).toBe(6);
    expect(game.roomId).toBe('sala');
    expect(game.asleep).toBe(false);
    expect(game.background).toBeNull();
    expect(game.onboarded).toBe(false);
    expect(game.settings).toEqual({ muted: false, volume: 0.8 });
    expect(game.stats).toEqual({ hambre: 40, sed: 40, felicidad: 90, sueno: 80, limpieza: 100, salud: 100 });
    expect(game.fullUntil.limpieza).toBe(NOW + s.FULL_HOLD_MS);
    expect(game.fullUntil.salud).toBe(NOW + s.FULL_HOLD_MS);
    expect(game.fullUntil.hambre).toBeUndefined();
    expect(game.coins).toBe(0);
    expect(game.owned).toEqual([]);
    expect(game.streak).toEqual({ count: 0, lastDay: null });
    expect(game.achievements).toEqual({});
    expect(game.lifetime.feeds).toBe(0);
    expect(game.lifetime.coinsEarned).toBe(0);
    expect(game.daily.day).toBe((await import('../src/core/day')).dayKey());
    expect(game.daily.minigameCoins).toBe(0);
    expect(Object.keys(game.daily.missions).length).toBe(3);
    for (const entry of Object.values(game.daily.missions)) {
      expect(entry).toEqual({ progress: 0, claimed: false });
    }
  });

  it('migrates an old v3 save to v6 and maps vestidor to habitacion', async () => {
    setup({
      v: 3,
      stats: { hambre: 10, sed: 20, felicidad: 30, sueno: 40, limpieza: 50, salud: 60 },
      roomId: 'vestidor',
      asleep: false,
      savedAt: NOW - 1000,
    });
    const s = await import('../src/core/state');
    const game = s.loadGame();
    expect(game.v).toBe(6);
    expect(game.roomId).toBe('habitacion');
    expect(game.background).toBeNull();
    expect(game.settings).toEqual({ muted: false, volume: 0.8 });
    expect(game.onboarded).toBe(false);
    expect(game.stats.hambre).toBe(10);
    expect(game.coins).toBe(0);
    expect(game.owned).toEqual([]);
    expect(game.lifetime.purchases).toBe(0);
    expect(s.isSaveEnabled()).toBe(true);
  });

  it('migrates a v5 save keeping its data and adding economy defaults', async () => {
    setup({
      v: 5,
      stats: { hambre: 70, sed: 60, felicidad: 50, sueno: 40, limpieza: 30, salud: 20 },
      roomId: 'cocina',
      asleep: true,
      savedAt: NOW - 500,
      fullUntil: {},
      background: null,
      settings: { muted: true, volume: 0.4 },
      onboarded: true,
    });
    const s = await import('../src/core/state');
    const game = s.loadGame();
    expect(game.v).toBe(6);
    expect(game.roomId).toBe('cocina');
    expect(game.asleep).toBe(true);
    expect(game.stats.hambre).toBe(70);
    expect(game.settings).toEqual({ muted: true, volume: 0.4 });
    expect(game.onboarded).toBe(true);
    expect(game.coins).toBe(0);
    expect(game.owned).toEqual([]);
    expect(game.daily.day).toBe((await import('../src/core/day')).dayKey());
    expect(game.lifetime).toEqual({
      feeds: 0,
      pets: 0,
      baths: 0,
      sleeps: 0,
      minigames: 0,
      bestScore: 0,
      purchases: 0,
      coinsEarned: 0,
      coinsSpent: 0,
    });
  });

  it('sanitizes economy fields and theme ownership', async () => {
    setup(
      saveFile({
        coins: -5,
        background: 'lavanda',
        owned: ['tema-lavanda', 'tema-lavanda', 'no-existe', 7],
        daily: {
          day: '2026-06-01',
          minigameCoins: 999,
          missions: { 'carino-5': { progress: 99, claimed: true }, 'falsa-1': { progress: 1, claimed: true } },
        },
        streak: { count: -3, lastDay: 'ayer' },
        lifetime: { feeds: 4.9, pets: -2, bestScore: 'x' },
        achievements: { 'primer-bocado': NOW - 1000, desconocido: 5, 'manos-limpias': 'x' },
      }),
    );
    const s = await import('../src/core/state');
    const game = s.loadGame();
    expect(game.coins).toBe(0);
    expect(game.owned).toEqual(['tema-lavanda']);
    expect(game.background).toBe('lavanda');
    expect(game.daily.minigameCoins).toBe(30);
    expect(game.daily.missions['carino-5']).toEqual({ progress: 5, claimed: true });
    expect(game.daily.missions['falsa-1']).toBeUndefined();
    expect(game.streak).toEqual({ count: 0, lastDay: null });
    expect(game.lifetime.feeds).toBe(4);
    expect(game.lifetime.pets).toBe(0);
    expect(game.lifetime.bestScore).toBe(0);
    expect(game.achievements).toEqual({ 'primer-bocado': NOW - 1000 });

    vi.resetModules();
    setupEnv({ save: saveFile({ background: 'lavanda', owned: [] }) });
    const s2 = await import('../src/core/state');
    expect(s2.loadGame().background).toBeNull();

    vi.resetModules();
    setupEnv({ save: saveFile({ background: 'misterio', owned: [] }) });
    const s3 = await import('../src/core/state');
    expect(s3.loadGame().background).toBeNull();

    vi.resetModules();
    setupEnv({ save: saveFile({ coins: 1234.9, background: 'luz-de-tarde' }) });
    const s4 = await import('../src/core/state');
    const fresh = s4.loadGame();
    expect(fresh.coins).toBe(1234);
    expect(fresh.background).toBe('luz-de-tarde');
  });

  it('rejects prototype-chain and unknown room ids', async () => {
    setup(saveFile({ roomId: 'constructor' }));
    const s = await import('../src/core/state');
    expect(s.loadGame().roomId).toBe('sala');
    vi.resetModules();
    setupEnv({ save: saveFile({ roomId: 'toString' }) });
    const s2 = await import('../src/core/state');
    expect(s2.loadGame().roomId).toBe('sala');
    vi.resetModules();
    setupEnv({ save: saveFile({ roomId: 'cocina' }) });
    const s3 = await import('../src/core/state');
    expect(s3.loadGame().roomId).toBe('cocina');
  });

  it('clamps fullUntil and cleans stale entries', async () => {
    setup(
      saveFile({
        stats: { hambre: 100, sed: 100, felicidad: 50, sueno: 50, limpieza: 50, salud: 50 },
        fullUntil: {
          hambre: NOW + 999_999_999,
          sed: NOW + 1000,
          felicidad: NOW + 1000,
        },
      }),
    );
    const s = await import('../src/core/state');
    const game = s.loadGame();
    expect(game.fullUntil.hambre).toBe(NOW + s.FULL_HOLD_MS);
    expect(game.fullUntil.sed).toBe(NOW + 1000);
    expect(game.fullUntil.felicidad).toBeUndefined();
  });

  it('backs up a corrupt JSON save and keeps saving', async () => {
    const env = setup('{bad json');
    const s = await import('../src/core/state');
    const game = s.loadGame();
    expect(game.v).toBe(6);
    expect(env.store.get(s.SAVE_CORRUPT_KEY)).toBe('{bad json');
    expect(env.store.has(s.SAVE_KEY)).toBe(false);
    expect(s.isSaveEnabled()).toBe(true);
    s.setStat('hambre', 12);
    s.flushSave();
    expect(JSON.parse(env.store.get(s.SAVE_KEY) as string).stats.hambre).toBe(12);
  });

  it('backs up non-object JSON saves as corrupt', async () => {
    const env = setup('123');
    const s = await import('../src/core/state');
    s.loadGame();
    expect(env.store.get(s.SAVE_CORRUPT_KEY)).toBe('123');
    expect(s.isSaveEnabled()).toBe(true);
  });

  it('never overwrites a save from a newer version', async () => {
    const env = setup({ v: 99, stats: { hambre: 10 }, coins: 5 });
    const s = await import('../src/core/state');
    s.loadGame();
    expect(s.isSaveEnabled()).toBe(false);
    s.setStat('hambre', 90);
    s.flushSave();
    expect(JSON.parse(env.store.get(s.SAVE_KEY) as string).coins).toBe(5);
    expect(JSON.parse(env.store.get(s.SAVE_KEY) as string).stats.hambre).toBe(10);
    s.resetSave();
    expect(s.isSaveEnabled()).toBe(true);
    expect(env.store.has(s.SAVE_KEY)).toBe(false);
    s.flushSave();
    expect(JSON.parse(env.store.get(s.SAVE_KEY) as string).v).toBe(6);
  });

  it('exports and imports saves with validation', async () => {
    setup();
    const s = await import('../src/core/state');
    s.loadGame();
    s.setStat('hambre', 11);
    s.setRoom('cocina');
    s.setSettings({ muted: true, volume: 0.3 });
    const text = s.exportSave();
    s.resetSave();
    expect(s.getState().stats.hambre).toBe(40);
    const bad = s.importSave('nope');
    expect(bad).toEqual({ ok: false, error: 'El archivo no es un JSON válido.' });
    const notGame = s.importSave('{"a":1}');
    expect(notGame).toEqual({ ok: false, error: 'El archivo no es una partida de Cuida a Any.' });
    const newer = s.importSave(JSON.stringify({ v: 99, stats: {} }));
    expect(newer).toEqual({ ok: false, error: 'La partida es de una versión más nueva del juego.' });
    expect(s.importSave(text)).toEqual({ ok: true });
    expect(s.getState().stats.hambre).toBe(11);
    expect(s.getState().roomId).toBe('cocina');
    expect(s.getState().settings).toEqual({ muted: true, volume: 0.3 });
  });

  it('emits economy events on import', async () => {
    setup();
    const s = await import('../src/core/state');
    const events = await import('../src/core/events');
    s.loadGame();
    const seen: Array<string | number | undefined> = [];
    events.on('coins:changed', (coins) => seen.push(coins));
    events.on('daily:changed', () => seen.push('daily'));
    events.on('shop:changed', () => seen.push('shop'));
    const payload = saveFile({ coins: 260, owned: ['tema-lavanda'], background: 'lavanda' });
    expect(s.importSave(JSON.stringify(payload))).toEqual({ ok: true });
    expect(seen).toEqual([260, 'daily', 'shop']);
    expect(s.getState().coins).toBe(260);
    expect(s.getState().owned).toEqual(['tema-lavanda']);
    expect(s.getState().background).toBe('lavanda');
  });

  it('throttles saves to one trailing write window', async () => {
    const env = setup();
    const s = await import('../src/core/state');
    s.loadGame();
    s.saveGame();
    expect(env.setItemCalls.length).toBe(1);
    s.saveGame();
    s.saveGame();
    s.saveGame();
    expect(env.setItemCalls.length).toBe(1);
    vi.advanceTimersByTime(s.SAVE_THROTTLE_MS + 10);
    expect(env.setItemCalls.length).toBe(2);
    s.flushSave();
    expect(env.setItemCalls.length).toBe(3);
  });

  it('manages fullUntil when stats cross 100', async () => {
    setup();
    const s = await import('../src/core/state');
    const events = await import('../src/core/events');
    s.loadGame();
    s.setStat('hambre', 50);
    expect(s.getState().fullUntil.hambre).toBeUndefined();
    s.setStat('hambre', 100);
    expect(s.getState().fullUntil.hambre).toBe(NOW + s.FULL_HOLD_MS);
    s.setStat('hambre', 99.5);
    expect(s.getState().fullUntil.hambre).toBeUndefined();
    let fired = 0;
    const off = events.on('stats:changed', () => {
      fired += 1;
    });
    s.setStat('hambre', 120);
    expect(s.getState().stats.hambre).toBe(100);
    expect(fired).toBe(1);
    off();
    s.setStats({ felicidad: -5 });
    expect(s.getState().stats.felicidad).toBe(0);
    s.setStat('felicidad', 99);
    s.addStat('felicidad', 50);
    expect(s.getState().stats.felicidad).toBe(100);
  });

  it('emits settings changes and clamps volume', async () => {
    setup();
    const s = await import('../src/core/state');
    const events = await import('../src/core/events');
    s.loadGame();
    const seen: Array<{ muted: boolean; volume: number }> = [];
    events.on('settings:changed', (settings) => seen.push(settings));
    s.setSettings({ muted: true });
    expect(s.getState().settings).toEqual({ muted: true, volume: 0.8 });
    expect(seen.length).toBe(1);
    s.setSettings({ volume: 4 });
    expect(s.getState().settings.volume).toBe(1);
    expect(seen.length).toBe(2);
    s.setSettings({ volume: 1 });
    s.setSettings({ muted: true });
    expect(seen.length).toBe(2);
    s.setSettings({ volume: -1 });
    expect(s.getState().settings.volume).toBe(0);
  });

  it('saves room, sleep, background and onboarding changes', async () => {
    const env = setup();
    const s = await import('../src/core/state');
    const events = await import('../src/core/events');
    s.loadGame();
    const roomEvents: string[] = [];
    events.on('room:go', (id) => roomEvents.push(id));
    s.setRoom('bano');
    expect(s.getState().roomId).toBe('bano');
    const writes = env.setItemCalls.length;
    s.setRoom('bano');
    expect(env.setItemCalls.length).toBe(writes);
    const sleeps: boolean[] = [];
    events.on('any:slept', (asleep) => sleeps.push(asleep));
    s.setAsleep(true);
    s.setAsleep(true);
    expect(sleeps).toEqual([true]);
    const backgrounds: Array<string | null> = [];
    events.on('background:changed', (id) => backgrounds.push(id));
    s.setBackground('x');
    s.setBackground(null);
    expect(backgrounds).toEqual(['x', null]);
    s.setOnboarded();
    expect(s.getState().onboarded).toBe(true);
    expect(JSON.parse(env.store.get(s.SAVE_KEY) as string).onboarded).toBe(true);
  });
});
