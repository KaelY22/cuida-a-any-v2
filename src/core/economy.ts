import { MINIGAME_DAILY_CAP } from '../content/economy';
import { checkAchievements } from './achievements';
import { addCoins } from './coins';
import { ensureDaily, recordCare } from './daily';
import { scorePayout } from './minigame/atrapa';
import { emit, on } from './events';
import { getState, saveGame } from './state';

export interface AtrapaSettlement {
  score: number;
  rawCoins: number;
  coins: number;
  capped: boolean;
  best: number;
  newBest: boolean;
}

export function coinsForScore(score: number): number {
  return scorePayout(score);
}

export function remainingMinigameCoins(now: Date = new Date()): number {
  ensureDaily(now);
  return Math.max(0, MINIGAME_DAILY_CAP - getState().daily.minigameCoins);
}

export function settleAtrapa(score: number, now: Date = new Date()): AtrapaSettlement {
  ensureDaily(now);
  const state = getState();
  const clean = Number.isFinite(score) ? Math.max(0, Math.floor(score)) : 0;
  const rawCoins = coinsForScore(clean);
  const remaining = Math.max(0, MINIGAME_DAILY_CAP - state.daily.minigameCoins);
  const payout = Math.min(rawCoins, remaining);
  const previousBest = state.lifetime.bestScore;
  const newBest = clean > previousBest;
  state.lifetime.minigames += 1;
  if (newBest) state.lifetime.bestScore = clean;
  state.daily.minigameCoins += payout;
  const coins = addCoins(payout, 'minigame', 'Atrapa');
  checkAchievements();
  emit('daily:changed', undefined);
  saveGame();
  return {
    score: clean,
    rawCoins,
    coins,
    capped: rawCoins > payout,
    best: state.lifetime.bestScore,
    newBest,
  };
}

let started = false;

export function startEconomy(): void {
  if (started) return;
  started = true;
  ensureDaily();
  on('any:ate', () => recordCare('feed'));
  on('any:petted', () => recordCare('pet'));
  on('any:bathed', () => recordCare('bath'));
  on('any:slept', (asleep) => {
    if (asleep) recordCare('sleep');
  });
  window.setInterval(() => ensureDaily(), 60_000);
}
