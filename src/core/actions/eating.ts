import { FOODS_BY_ID, type Food } from '../../content/foods';
import { emit } from '../events';
import { getState, saveGame, setStats } from '../state';

const NEAR_FULL_THRESHOLD = 90;
const NEAR_FULL_REFUSE_CHANCE = 0.15;

export type FeedResult = 'ate' | 'refused';

export function feedAny(food: Food): FeedResult {
  const current = getState().stats;
  if (food.kind === 'medicina') {
    if (Math.round(current.salud) >= 100) {
      emit('any:refused', undefined);
      return 'refused';
    }
    setStats({ salud: current.salud + 22 });
    emit('any:ate', food);
    saveGame();
    return 'ate';
  }
  const primaryValue = food.kind === 'bebida' ? current.sed : current.hambre;
  const primaryFull = Math.round(primaryValue) >= 100;
  const nearFullRefuse = primaryValue >= NEAR_FULL_THRESHOLD && Math.random() < NEAR_FULL_REFUSE_CHANCE;
  if (primaryFull || nearFullRefuse) {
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
