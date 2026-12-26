import { FOODS_BY_ID, type Food } from '../../content/foods';
import { emit } from '../events';
import { getState, saveGame, setStats } from '../state';

export function feedAny(food: Food): void {
  const current = getState().stats;
  if (food.kind === 'medicina') {
    setStats({ salud: current.salud + 22 });
  } else {
    setStats({
      hambre: current.hambre + food.hunger,
      sed: current.sed + food.thirst,
      felicidad: current.felicidad + food.happiness,
    });
  }
  emit('any:ate', food);
  saveGame();
}

export function feedById(id: string): Food | null {
  const food = FOODS_BY_ID.get(id);
  if (!food) return null;
  feedAny(food);
  return food;
}
