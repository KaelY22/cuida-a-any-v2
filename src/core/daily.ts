import { STREAK_BONUS_CAP } from '../content/economy';
import { MISSION_BY_ID, missionsForDay, type CareAction, type MissionDef } from '../content/missions';
import { checkAchievements } from './achievements';
import { addCoins } from './coins';
import { dayKey, freshDaily, prevDayKey } from './day';
import { emit } from './events';
import { getState, saveGame } from './state';

export interface MissionView extends MissionDef {
  progress: number;
  claimed: boolean;
}

export type ClaimResult =
  | { ok: true; reward: number }
  | { ok: false; reason: 'unknown' | 'locked' | 'incomplete' | 'claimed' };

export function ensureDaily(now: Date = new Date()): boolean {
  const state = getState();
  const today = dayKey(now);
  if (state.daily.day === today) return false;
  state.daily = freshDaily(today);
  emit('daily:changed', undefined);
  saveGame();
  return true;
}

export function streakBonusFor(count: number): number {
  return Math.min(Math.max(0, Math.floor(count)), STREAK_BONUS_CAP);
}

export function activeMissions(now: Date = new Date()): MissionView[] {
  ensureDaily(now);
  const daily = getState().daily;
  return missionsForDay(daily.day).map((def) => {
    const entry = daily.missions[def.id];
    return { ...def, progress: entry?.progress ?? 0, claimed: entry?.claimed ?? false };
  });
}

export function recordCare(action: CareAction): void {
  ensureDaily();
  const state = getState();
  const today = state.daily.day;
  const lifetime = state.lifetime;
  if (action === 'feed') lifetime.feeds += 1;
  else if (action === 'pet') lifetime.pets += 1;
  else if (action === 'bath') lifetime.baths += 1;
  else lifetime.sleeps += 1;
  if (state.streak.lastDay !== today) {
    const consecutive = state.streak.lastDay === prevDayKey(today);
    state.streak.count = consecutive ? state.streak.count + 1 : 1;
    state.streak.lastDay = today;
    const bonus = streakBonusFor(state.streak.count);
    if (bonus > 0) addCoins(bonus, 'streak', `Racha de ${state.streak.count} día${state.streak.count === 1 ? '' : 's'}`);
  }
  for (const def of missionsForDay(today)) {
    if (def.action !== action) continue;
    const entry = state.daily.missions[def.id];
    if (!entry || entry.progress >= def.target) continue;
    entry.progress = Math.min(def.target, entry.progress + 1);
  }
  emit('daily:changed', undefined);
  checkAchievements();
  saveGame();
}

export function claimMission(id: string): ClaimResult {
  ensureDaily();
  if (!MISSION_BY_ID.has(id)) return { ok: false, reason: 'unknown' };
  const state = getState();
  const def = missionsForDay(state.daily.day).find((mission) => mission.id === id);
  if (!def) return { ok: false, reason: 'locked' };
  const entry = state.daily.missions[id];
  if (!entry) return { ok: false, reason: 'locked' };
  if (entry.claimed) return { ok: false, reason: 'claimed' };
  if (entry.progress < def.target) return { ok: false, reason: 'incomplete' };
  entry.claimed = true;
  addCoins(def.reward, 'mission', def.title);
  emit('daily:changed', undefined);
  saveGame();
  return { ok: true, reward: def.reward };
}
