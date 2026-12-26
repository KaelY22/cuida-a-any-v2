import { emit } from '../events';
import { getState, saveGame, setStats } from '../state';

export const PET_HAPPINESS = 2;

export function petAny(): void {
  const state = getState();
  if (state.asleep) return;
  setStats({ felicidad: state.stats.felicidad + PET_HAPPINESS });
  emit('any:petted', undefined);
  saveGame();
}
