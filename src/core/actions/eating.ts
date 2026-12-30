import { FOODS_BY_ID, KIND_DEFS, type Food } from '../../content/foods';
import { emit } from '../events';
import { getState, saveGame, setStats } from '../state';

const NEAR_FULL_THRESHOLD = 90;
const NEAR_FULL_REFUSE_CHANCE = 0.15;

export type FeedResult = 'ate' | 'refused';

export function feedAny(food: Food): FeedResult {
  const current = getState().stats;
  const kind = KIND_DEFS[food.kind];
  if (kind.heal) {
    const healthFull = Math.round(current.salud) >= 100;
    if (healthFull) {
      emit('any:refused', undefined);
      return 'refused';
    }
    setStats({ salud: current.salud + kind.heal });
    emit('any:ate', food);
    saveGame();
    return 'ate';
  }
  const primaryValue = kind.fillStat ? current[kind.fillStat] : current.hambre;
  const primaryFull = Math.round(primaryValue) >= 100;
  const nearFullRefuse =
    kind.nearFullRefuse === true && primaryValue >= NEAR_FULL_THRESHOLD && Math.random() < NEAR_FULL_REFUSE_CHANCE;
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
