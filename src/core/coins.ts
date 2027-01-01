import { MAX_COINS, type CoinSource } from '../content/economy';
import { emit } from './events';
import { getState, saveGame } from './state';

export function addCoins(amount: number, source: CoinSource, label = ''): number {
  const value = Math.floor(amount);
  if (!Number.isFinite(value) || value <= 0) return 0;
  const state = getState();
  const next = Math.min(MAX_COINS, state.coins + value);
  const added = next - state.coins;
  if (added <= 0) return 0;
  state.coins = next;
  state.lifetime.coinsEarned += added;
  emit('coins:changed', state.coins);
  if (source === 'mission' || source === 'streak') {
    emit('reward:granted', { source, coins: added, label });
  }
  saveGame();
  return added;
}

export function spendCoins(amount: number): boolean {
  const value = Math.floor(amount);
  if (!Number.isFinite(value) || value <= 0) return false;
  const state = getState();
  if (state.coins < value) return false;
  state.coins -= value;
  state.lifetime.coinsSpent += value;
  emit('coins:changed', state.coins);
  saveGame();
  return true;
}
