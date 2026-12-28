import { FOODS_BY_ID, type Food } from '../../content/foods';
import { emit } from '../events';
import { getState, saveGame, setStats } from '../state';

export type FeedResult = 'ate' | 'refused';

export function feedAny(food: Food): FeedResult {
  const current = getState().stats;
  if (food.kind === 'medicina') {
    setStats({ salud: current.salud + 22 });
    emit('any:ate', food);
    saveGame();
    return 'ate';
  }
  const primaryFull = Math.round(food.kind === 'bebida' ? current.sed : current.hambre) >= 100;
  if (primaryFull) {
    emit('any:refused', undefined);
    return 'refused';
  }
  setStats({
    hambre: current.hambre + food.hunger,
    sed: current.sed + food.thirst,
    felicidad: current.felicidad + food.happiness,
  });
  emit('any:ate', food);
  saveGame();
  return 'ate';
}

export function feedById(id: string): Food | null {
  const food = FOODS_BY_ID.get(id);
  if (!food) return null;
  feedAny(food);
  return food;
}
