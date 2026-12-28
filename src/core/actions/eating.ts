import { FOODS_BY_ID, type Food } from '../../content/foods';
import { emit } from '../events';
import { getState, saveGame, setStats } from '../state';

export type FeedResult = 'ate' | 'mouth-only' | 'refused';

export function feedAny(food: Food): FeedResult {
  const current = getState().stats;
  if (food.kind === 'medicina') {
    setStats({ salud: current.salud + 22 });
    emit('any:ate', food);
    saveGame();
    return 'ate';
  }
  const hungerFull = current.hambre >= 100;
  const thirstFull = current.sed >= 100;
  if (hungerFull && thirstFull) {
    emit('any:refused', undefined);
    return 'refused';
  }
  const primaryFull = food.kind === 'bebida' ? thirstFull : hungerFull;
  if (primaryFull) {
    emit('any:full', undefined);
    return 'mouth-only';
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
