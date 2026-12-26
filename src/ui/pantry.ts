import { FOODS, FOOD_KINDS, KIND_LABELS, type FoodKind } from '../content/foods';
import { setPlateFoodById } from '../game/systems/plate';
import { createSheet, type Sheet } from './sheet';

let pantrySheet: Sheet | null = null;
let refresh: () => void = () => {};

function showPantry(sheet: Sheet): void {
  refresh();
  sheet.open();
}

export function openPantry(): void {
  if (!pantrySheet || pantrySheet.isOpen()) return;
  showPantry(pantrySheet);
}

export function togglePantry(): void {
  if (!pantrySheet) return;
  if (pantrySheet.isOpen()) pantrySheet.close();
  else showPantry(pantrySheet);
}

export function mountPantry(): void {
  const sheet = createSheet({ title: 'Refri', className: 'sheet--pantry' });
  sheet.body.classList.add('sheet__body--pantry');

  const tabs = document.createElement('div');
  tabs.className = 'pantry__tabs';

  const grid = document.createElement('div');
  grid.className = 'food-grid';

  let current: FoodKind = 'comida';

  const paintTabs = (): void => {
    for (const tab of tabs.querySelectorAll<HTMLButtonElement>('.tab')) {
      tab.classList.toggle('is-active', tab.dataset.kind === current);
    }
  };

  const paintGrid = (): void => {
    grid.replaceChildren(
      ...FOODS.filter((food) => food.kind === current).map((food) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'food';
        button.dataset.id = food.id;

        const img = document.createElement('img');
        img.src = `${import.meta.env.BASE_URL}assets/comida/${food.id}.webp`;
        img.alt = '';
        img.loading = 'lazy';
        img.draggable = false;

        const name = document.createElement('span');
        name.textContent = food.name;

        button.append(img, name);
        button.addEventListener('click', () => {
          setPlateFoodById(food.id);
          sheet.close();
        });
        return button;
      }),
    );
    grid.scrollTop = 0;
  };

  for (const kind of FOOD_KINDS) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'tab';
    tab.dataset.kind = kind;
    tab.textContent = KIND_LABELS[kind];
    tab.addEventListener('click', () => {
      current = kind;
      paintTabs();
      paintGrid();
    });
    tabs.append(tab);
  }

  sheet.body.append(tabs, grid);

  pantrySheet = sheet;
  refresh = () => {
    paintTabs();
    paintGrid();
  };
}
