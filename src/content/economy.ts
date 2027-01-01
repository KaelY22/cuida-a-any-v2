export const MAX_COINS = 9_999_999;
export const MINIGAME_DAILY_CAP = 30;
export const STREAK_BONUS_CAP = 7;

export type CoinSource = 'minigame' | 'mission' | 'streak' | 'achievement' | 'dev';

export interface RewardPayload {
  source: CoinSource;
  coins: number;
  label: string;
}
