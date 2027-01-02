import { afterEach, describe, expect, it, vi } from 'vitest';
import { saveFile, setupEnv } from './helpers';

const NOW = new Date('2026-06-01T12:00:00Z').getTime();

async function boot(save?: unknown) {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.resetModules();
  const env = setupEnv(save === undefined ? {} : { save });
  const state = await import('../src/core/state');
  state.loadGame();
  const coins = await import('../src/core/coins');
  const daily = await import('../src/core/daily');
  const economy = await import('../src/core/economy');
  const events = await import('../src/core/events');
  const day = await import('../src/core/day');
  return { env, state, coins, daily, economy, events, day };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('day helpers', () => {
  it('formats local days and steps across month and year boundaries', async () => {
    vi.resetModules();
    const day = await import('../src/core/day');
    expect(day.dayKey(new Date(2026, 5, 1, 23, 59))).toBe('2026-06-01');
    expect(day.dayKey(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05');
    expect(day.prevDayKey('2026-06-01')).toBe('2026-05-31');
    expect(day.prevDayKey('2026-01-01')).toBe('2025-12-31');
    expect(day.prevDayKey('2024-03-01')).toBe('2024-02-29');
    expect(day.isDayKey('2026-06-01')).toBe(true);
    expect(day.isDayKey('ayer')).toBe(false);
    expect(day.isDayKey(20260601)).toBe(false);
  });
});

describe('coins', () => {
  it('adds and spends coins with events and lifetime accounting', async () => {
    const { state, coins, events } = await boot();
    const seenCoins: number[] = [];
    const rewards: Array<{ source: string; coins: number; label: string }> = [];
    events.on('coins:changed', (value) => seenCoins.push(value));
    events.on('reward:granted', (payload) => rewards.push(payload));
    expect(coins.addCoins(0, 'dev')).toBe(0);
    expect(coins.addCoins(-10, 'dev')).toBe(0);
    expect(coins.addCoins(10.9, 'dev')).toBe(10);
    expect(rewards).toHaveLength(0);
    expect(state.getState().coins).toBe(10);
    expect(state.getState().lifetime.coinsEarned).toBe(10);
    expect(coins.addCoins(5, 'mission', 'Misión')).toBe(5);
    expect(coins.addCoins(3, 'streak', 'Racha')).toBe(3);
    expect(rewards).toEqual([
      { source: 'mission', coins: 5, label: 'Misión' },
      { source: 'streak', coins: 3, label: 'Racha' },
    ]);
    expect(coins.addCoins(5, 'achievement', 'Logro')).toBe(5);
    expect(rewards).toHaveLength(2);
    expect(state.getState().coins).toBe(23);
    expect(coins.spendCoins(100)).toBe(false);
    expect(coins.spendCoins(0)).toBe(false);
    expect(coins.spendCoins(8)).toBe(true);
    expect(state.getState().coins).toBe(15);
    expect(state.getState().lifetime.coinsSpent).toBe(8);
    expect(seenCoins).toEqual([10, 15, 18, 23, 15]);
  });
});

describe('daily missions, streak and care', () => {
  it('resets daily state when the local day changes', async () => {
    const { state, daily, events } = await boot();
    const today = daily.activeMissions()[0];
    expect(today).toBeTruthy();
    daily.recordCare('feed');
    expect(state.getState().daily.day).toBe((await import('../src/core/day')).dayKey());
    const before = state.getState().daily.minigameCoins;
    state.getState().daily.minigameCoins = 12;
    let fired = 0;
    events.on('daily:changed', () => {
      fired += 1;
    });
    vi.setSystemTime(NOW + 24 * 60 * 60 * 1000);
    expect(daily.ensureDaily()).toBe(true);
    expect(daily.ensureDaily()).toBe(false);
    expect(state.getState().daily.minigameCoins).toBe(0);
    expect(fired).toBe(1);
    expect(before).toBe(0);
    for (const entry of Object.values(state.getState().daily.missions)) {
      expect(entry).toEqual({ progress: 0, claimed: false });
    }
  });

  it('advances missions, lifetime counters and streak bonuses', async () => {
    const { state, daily, events } = await boot();
    const missions = daily.activeMissions();
    expect(missions).toHaveLength(3);
    expect(new Set(missions.map((mission) => mission.id)).size).toBe(3);
    const feedMission = missions.find((mission) => mission.action === 'feed');
    let rewards = 0;
    events.on('coins:changed', () => {
      rewards += 1;
    });
    daily.recordCare('feed');
    expect(state.getState().streak).toEqual({ count: 1, lastDay: state.getState().daily.day });
    expect(state.getState().coins).toBe(6);
    expect(state.getState().lifetime.feeds).toBe(1);
    expect(rewards).toBe(2);
    daily.recordCare('feed');
    expect(state.getState().streak.count).toBe(1);
    expect(state.getState().coins).toBe(6);
    expect(state.getState().lifetime.feeds).toBe(2);
    if (feedMission) {
      expect(state.getState().daily.missions[feedMission.id]?.progress).toBe(2);
    }
    daily.recordCare('pet');
    daily.recordCare('bath');
    daily.recordCare('sleep');
    expect(state.getState().lifetime.pets).toBe(1);
    expect(state.getState().lifetime.baths).toBe(1);
    expect(state.getState().lifetime.sleeps).toBe(1);
    vi.setSystemTime(NOW + 24 * 60 * 60 * 1000);
    daily.ensureDaily();
    daily.recordCare('feed');
    expect(state.getState().streak.count).toBe(2);
    expect(state.getState().coins).toBe(8);
    vi.setSystemTime(NOW + 3 * 24 * 60 * 60 * 1000);
    daily.ensureDaily();
    daily.recordCare('feed');
    expect(state.getState().streak.count).toBe(1);
    expect(state.getState().coins).toBe(9);
  });

  it('caps the streak bonus and clamps mission progress', async () => {
    const { state, daily } = await boot();
    for (let index = 0; index < 9; index += 1) {
      vi.setSystemTime(NOW + index * 24 * 60 * 60 * 1000);
      daily.ensureDaily();
      daily.recordCare('feed');
    }
    expect(state.getState().streak.count).toBe(9);
    expect(daily.streakBonusFor(9)).toBe(7);
    expect(daily.streakBonusFor(0)).toBe(0);
    const feedMissions = daily.activeMissions().filter((mission) => mission.action === 'feed');
    for (const mission of feedMissions) {
      daily.recordCare('feed');
      daily.recordCare('feed');
      daily.recordCare('feed');
      expect(state.getState().daily.missions[mission.id]?.progress).toBeLessThanOrEqual(mission.target);
    }
  });

  it('claims completed missions once', async () => {
    const { state, daily, events } = await boot();
    const missions = daily.activeMissions();
    const target = [...missions].sort((a, b) => a.target - b.target)[0];
    if (!target) throw new Error('no missions');
    expect(daily.claimMission('inventada')).toEqual({ ok: false, reason: 'unknown' });
    const lockedId = ['comida-3', 'carino-5', 'bano-1', 'sueno-1', 'comida-5', 'carino-10'].find(
      (id) => !missions.some((mission) => mission.id === id),
    );
    if (lockedId) expect(daily.claimMission(lockedId)).toEqual({ ok: false, reason: 'locked' });
    expect(daily.claimMission(target.id)).toEqual({ ok: false, reason: 'incomplete' });
    for (let index = 0; index < target.target; index += 1) daily.recordCare(target.action);
    const before = state.getState().coins;
    const claimed: number[] = [];
    events.on('reward:granted', (payload) => claimed.push(payload.coins));
    expect(daily.claimMission(target.id)).toEqual({ ok: true, reward: target.reward });
    expect(daily.claimMission(target.id)).toEqual({ ok: false, reason: 'claimed' });
    expect(claimed).toEqual([target.reward]);
    expect(state.getState().coins).toBeGreaterThanOrEqual(before + target.reward);
  });

  it('unlocks achievements once and pays them once', async () => {
    const { state, daily, events } = await boot();
    const unlocked: string[] = [];
    events.on('achievement:unlocked', (def) => unlocked.push(def.id));
    daily.recordCare('feed');
    daily.recordCare('feed');
    expect(unlocked).toEqual(['primer-bocado']);
    expect(state.getState().achievements['primer-bocado']).toBeTypeOf('number');
    expect(state.getState().coins).toBe(6);
    expect(Object.hasOwn(state.getState().achievements, 'primer-bocado')).toBe(true);
  });
});

describe('atrapa settlement', () => {
  it('pays score / 4 with a daily cap and tracks best score', async () => {
    const { state, economy } = await boot();
    expect(economy.coinsForScore(0)).toBe(0);
    expect(economy.coinsForScore(3)).toBe(0);
    expect(economy.coinsForScore(7)).toBe(1);
    expect(economy.coinsForScore(120)).toBe(30);
    expect(economy.remainingMinigameCoins()).toBe(30);
    const first = economy.settleAtrapa(40);
    expect(first).toEqual({ score: 40, rawCoins: 10, coins: 10, capped: false, best: 40, newBest: true });
    expect(state.getState().coins).toBe(30);
    expect(state.getState().daily.minigameCoins).toBe(10);
    expect(Object.hasOwn(state.getState().achievements, 'punteria')).toBe(true);
    expect(state.getState().lifetime.minigames).toBe(1);
    expect(state.getState().lifetime.bestScore).toBe(40);
    const second = economy.settleAtrapa(30);
    expect(second.coins).toBe(7);
    expect(second.newBest).toBe(false);
    expect(second.best).toBe(40);
    expect(economy.remainingMinigameCoins()).toBe(13);
    const capped = economy.settleAtrapa(120);
    expect(capped.rawCoins).toBe(30);
    expect(capped.coins).toBe(13);
    expect(capped.capped).toBe(true);
    expect(capped.newBest).toBe(true);
    expect(state.getState().daily.minigameCoins).toBe(30);
    const empty = economy.settleAtrapa(200);
    expect(empty.coins).toBe(0);
    expect(empty.capped).toBe(true);
    expect(economy.remainingMinigameCoins()).toBe(0);
    expect(state.getState().lifetime.minigames).toBe(4);
    expect(state.getState().lifetime.bestScore).toBe(200);
  });

  it('treats non-finite scores as zero', async () => {
    const { state, economy } = await boot();
    const result = economy.settleAtrapa(Number.NaN);
    expect(result.score).toBe(0);
    expect(result.coins).toBe(0);
    expect(result.capped).toBe(false);
    expect(state.getState().daily.minigameCoins).toBe(0);
    expect(Number.isFinite(state.getState().daily.minigameCoins)).toBe(true);
  });

  it('resets the cap on a new day and unlocks minigame achievements', async () => {
    const { state, economy } = await boot();
    economy.settleAtrapa(100);
    expect(state.getState().daily.minigameCoins).toBe(25);
    expect(Object.hasOwn(state.getState().achievements, 'punteria')).toBe(true);
    vi.setSystemTime(NOW + 24 * 60 * 60 * 1000);
    const next = economy.settleAtrapa(8);
    expect(next.coins).toBe(2);
    expect(state.getState().daily.minigameCoins).toBe(2);
    for (let index = 0; index < 4; index += 1) economy.settleAtrapa(0);
    expect(state.getState().lifetime.minigames).toBe(6);
    expect(Object.hasOwn(state.getState().achievements, 'jugadora')).toBe(true);
  });
});

describe('shop', () => {
  it('buys catalog items with validation and unlocks compradora', async () => {
    const { state, coins, events } = await boot();
    const shop = await import('../src/core/shop');
    let shopChanged = 0;
    events.on('shop:changed', () => {
      shopChanged += 1;
    });
    expect(shop.buyItem('no-existe')).toEqual({ ok: false, reason: 'unknown' });
    expect(shop.buyItem('tema-lavanda')).toEqual({ ok: false, reason: 'insufficient' });
    coins.addCoins(200, 'dev');
    const bought = shop.buyItem('tema-lavanda');
    expect(bought.ok).toBe(true);
    expect(state.getState().coins).toBe(90);
    expect(state.getState().owned).toEqual(['tema-lavanda']);
    expect(state.getState().lifetime.purchases).toBe(1);
    expect(state.getState().lifetime.coinsSpent).toBe(120);
    expect(shop.buyItem('tema-lavanda')).toEqual({ ok: false, reason: 'owned' });
    expect(shopChanged).toBe(1);
    expect(Object.hasOwn(state.getState().achievements, 'compradora')).toBe(true);
    expect(shop.isOwned('tema-lavanda')).toBe(true);
    expect(shop.isOwned('otro')).toBe(false);
  });

  it('equips themes only when owned and defaults to luz de tarde', async () => {
    const { state, coins, events } = await boot();
    const shop = await import('../src/core/shop');
    expect(shop.equippedTheme()).toBe('luz-de-tarde');
    expect(shop.equipTheme('lavanda')).toBe(false);
    expect(shop.equipTheme('misterio')).toBe(false);
    expect(shop.equipTheme(null)).toBe(true);
    coins.addCoins(120, 'dev');
    shop.buyItem('tema-lavanda');
    const backgrounds: Array<string | null> = [];
    events.on('background:changed', (id) => backgrounds.push(id));
    expect(shop.equipTheme('lavanda')).toBe(true);
    expect(shop.equippedTheme()).toBe('lavanda');
    expect(state.getState().background).toBe('lavanda');
    expect(backgrounds).toEqual(['lavanda']);
    expect(shop.equipTheme('luz-de-tarde')).toBe(true);
    expect(state.getState().background).toBeNull();
    expect(shop.equippedTheme()).toBe('luz-de-tarde');
    expect(backgrounds).toEqual(['lavanda', null]);
  });
});

describe('care wiring', () => {
  it('does not count restoring an asleep save as care', async () => {
    const { state, economy } = await boot();
    economy.startEconomy();
    expect(state.importSave(JSON.stringify(saveFile({ asleep: true })))).toEqual({ ok: true });
    expect(state.getState().asleep).toBe(true);
    expect(state.getState().lifetime.sleeps).toBe(0);
    expect(state.getState().streak.count).toBe(0);
    expect(state.getState().coins).toBe(0);
  });

  it('routes game events to care actions', async () => {
    const { state, economy, events } = await boot();
    economy.startEconomy();
    events.emit('any:ate', { id: 'x' } as never);
    events.emit('any:petted', undefined);
    events.emit('any:bathed', undefined);
    expect(state.getState().lifetime.feeds).toBe(1);
    expect(state.getState().lifetime.pets).toBe(1);
    expect(state.getState().lifetime.baths).toBe(1);
    events.emit('any:slept', false);
    expect(state.getState().lifetime.sleeps).toBe(0);
    events.emit('any:slept', true);
    expect(state.getState().lifetime.sleeps).toBe(1);
    expect(state.getState().streak.count).toBe(1);
  });
});
