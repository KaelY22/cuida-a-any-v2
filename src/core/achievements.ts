import { ACHIEVEMENT_DEFS, type AchievementDef } from '../content/achievements';
import { addCoins } from './coins';
import { emit } from './events';
import { getState, saveGame } from './state';

export function checkAchievements(): AchievementDef[] {
  const state = getState();
  const unlocked: AchievementDef[] = [];
  for (const def of ACHIEVEMENT_DEFS) {
    if (Object.hasOwn(state.achievements, def.id)) continue;
    if (state.lifetime[def.metric] < def.goal) continue;
    state.achievements[def.id] = Date.now();
    unlocked.push(def);
  }
  for (const def of unlocked) {
    emit('achievement:unlocked', def);
    addCoins(def.reward, 'achievement', def.name);
  }
  if (unlocked.length > 0) saveGame();
  return unlocked;
}

export function isUnlocked(id: string): boolean {
  return Object.hasOwn(getState().achievements, id);
}
