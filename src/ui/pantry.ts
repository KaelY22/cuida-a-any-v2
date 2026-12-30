import { foodImageUrl } from '../content/assets';
import { FOODS, FOOD_KINDS, KIND_LABELS, type FoodKind } from '../content/foods';
import { setPlateFoodById } from '../game/systems/plate';
import { createSheet, type Sheet } from './sheet';

let pantrySheet: Sheet | null = null;
let refresh: () => void = () => {};

const SNOW = `<svg class="fridge__snow" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2 3.8 16.8"/><path d="m12 6-2.3-2.3M12 6l2.3-2.3M12 18l-2.3 2.3M12 18l2.3 2.3M6.4 9.6 3.3 9M6.4 9.6 5.8 6.4M17.6 14.4l3.1.6M17.6 14.4l.6 3.2M17.6 9.6l3.1-.6M17.6 9.6l.6-3.2M6.4 14.4l-3.1.6M6.4 14.4l-.6 3.2"/></g></svg>`;

const KIND_ICONS: Record<FoodKind, string> = {
  comida:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7.4C10 5.6 5.6 6 5.6 11c0 4.7 3.1 9.4 6.4 9.4s6.4-4.7 6.4-9.4c0-5-4.4-5.4-6.4-3.6Z" fill="currentColor"/><path d="M12 7.2c.2-2.4 1.4-4 3.6-4.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  bebida:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 8.6h10.8l-1.2 10.7a2 2 0 0 1-2 1.8h-4.4a2 2 0 0 1-2-1.8Z" fill="currentColor"/><rect x="5.2" y="5" width="13.6" height="2.8" rx="1.4" fill="currentColor"/><path d="M13.4 5 16 1.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  dulce:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.8 12.6h10.4l-1.3 6.8a1.7 1.7 0 0 1-1.7 1.4h-4.4a1.7 1.7 0 0 1-1.7-1.4Z" fill="currentColor"/><path d="M6.6 12.8c-.8-2 .5-3.7 2.3-3.4.1-2.2 2.2-3.2 3.7-2 1.2-1.5 3.7-1 3.9 1.1 2-.2 3.3 1.8 1.9 4.3Z" fill="currentColor"/><circle cx="12" cy="4.3" r="1.9" fill="currentColor"/></svg>',
  medicina:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.2v13.6M5.2 12h13.6" fill="none" stroke="currentColor" stroke-width="4.4" stroke-linecap="round"/></svg>',
};

const BIN_ART: Record<'left' | 'right', string[]> = {
  left: [
    `<svg viewBox="0 0 44 62" aria-hidden="true"><g stroke="var(--ink-hard)" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"><path d="M11 14h5v9c0 3.5 7 4.5 7 11.5V55a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V34.5C4 27.5 11 26.5 11 23Z" fill="var(--paper-hi)"/><rect x="8.5" y="4" width="10" height="10" rx="3.5" fill="var(--frost)"/><rect x="6" y="38" width="15" height="12" rx="2.5" fill="var(--frost-mid)"/><path d="M10 44h7" fill="none"/><rect x="26" y="31" width="15" height="29" rx="5" fill="var(--art-rose-hi)"/><rect x="24.5" y="23" width="18" height="9" rx="3" fill="var(--art-blush)"/><circle cx="31" cy="44" r="2.6" fill="var(--art-berry)" stroke="none"/><circle cx="36" cy="50" r="2.2" fill="var(--art-berry)" stroke="none"/></g></svg>`,
    `<svg viewBox="0 0 44 62" aria-hidden="true"><g stroke="var(--ink-hard)" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"><path d="M10 16h6v9c0 3 5 4 5 10v22a4.5 4.5 0 0 1-4.5 4.5h-7A4.5 4.5 0 0 1 5 57V35c0-6 5-7 5-10Z" fill="var(--art-green)"/><rect x="8.5" y="6" width="9" height="10" rx="3" fill="var(--kind-comida)"/><rect x="6.5" y="38" width="14" height="12" rx="2.5" fill="var(--paper-hi)"/><rect x="25" y="34" width="16" height="26" rx="5" fill="var(--accent-glow)"/><rect x="23.5" y="26" width="19" height="9" rx="3" fill="var(--paper-hi)"/><circle cx="33" cy="47" r="4.5" fill="var(--paper-hi)"/><path d="M33 42.5v9M28.5 47h9" fill="none" stroke-width="1.6"/></g></svg>`,
    `<svg viewBox="0 0 44 62" aria-hidden="true"><g stroke="var(--ink-hard)" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"><rect x="4" y="33" width="16" height="27" rx="5" fill="var(--frost-mid)"/><path d="M4 40h16M4 53h16" fill="none"/><path d="M10 46h4" fill="none"/><rect x="24" y="28" width="16" height="32" rx="5" fill="var(--art-butter)"/><path d="M24 37h16" fill="none"/><rect x="27" y="42" width="10" height="9" rx="2" fill="var(--kind-comida)" stroke="none"/><circle cx="32" cy="23" r="5" fill="var(--art-butter)"/></g></svg>`,
  ],
  right: [
    `<svg viewBox="0 0 44 62" aria-hidden="true"><g stroke="var(--ink-hard)" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"><path d="M11 18h6v8c0 3 6 4.5 6 10v21a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5V36c0-5.5 6-7 6-10Z" fill="var(--art-tomato)"/><rect x="9" y="7" width="10" height="11" rx="3.5" fill="var(--paper-hi)"/><rect x="6" y="40" width="16" height="11" rx="2.5" fill="var(--paper-hi)"/><path d="M10 45.5h8" fill="none"/><rect x="25" y="40" width="16" height="20" rx="3" fill="var(--art-butter)"/><path d="M25 45h16M31 45v15" fill="none" stroke-width="1.8"/><rect x="27" y="31" width="12" height="9" rx="2.5" fill="var(--frost-mid)"/></g></svg>`,
    `<svg viewBox="0 0 44 62" aria-hidden="true"><g stroke="var(--ink-hard)" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"><rect x="24" y="28" width="16" height="32" rx="5" fill="var(--art-green-hi)"/><rect x="22.5" y="20" width="19" height="9" rx="3" fill="var(--kind-comida)"/><circle cx="30" cy="42" r="3" fill="var(--art-green-deep)" stroke="none"/><circle cx="35" cy="50" r="2.8" fill="var(--art-green-deep)" stroke="none"/><path d="M11 20h5v8c0 3 5 4 5 9.5V55a4.5 4.5 0 0 1-4.5 4.5H9A4.5 4.5 0 0 1 4.5 55V37.5c0-5.5 6.5-6.5 6.5-9.5Z" fill="var(--frost-mid)"/><rect x="8" y="8" width="11" height="12" rx="3.5" fill="var(--frost)"/><rect x="6.5" y="40" width="14" height="11" rx="2.5" fill="var(--paper-hi)"/></g></svg>`,
    `<svg viewBox="0 0 44 62" aria-hidden="true"><g stroke="var(--ink-hard)" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"><rect x="4" y="34" width="16" height="26" rx="5" fill="var(--art-blush)"/><path d="M4 41h16M4 53h16" fill="none"/><path d="M10 47h4" fill="none"/><rect x="24" y="24" width="16" height="36" rx="5" fill="var(--paper-hi)"/><rect x="22.5" y="16" width="19" height="9" rx="3" fill="var(--art-green)"/><path d="M27 40h10v11H27Z" fill="var(--art-green)" stroke="none"/></g></svg>`,
  ],
};

const LEAF = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19C4 11 9 5 19 5c0 10-5 15-13 14Z" fill="currentColor"/><path d="M5 19C8.5 14.5 11.5 11.5 15.5 9" fill="none" stroke="var(--paper-hi)" stroke-width="1.8" stroke-linecap="round"/></svg>`;

function createBin(side: 'left' | 'right'): HTMLElement {
  const bins = document.createElement('div');
  bins.className = `fridge__bins fridge__bins--${side === 'left' ? 'l' : 'r'}`;
  bins.setAttribute('aria-hidden', 'true');
  for (const art of BIN_ART[side]) {
    const bin = document.createElement('div');
    bin.className = 'fridge__bin';
    bin.innerHTML = art;
    bins.append(bin);
  }
  return bins;
}

function showPantry(sheet: Sheet): void {
  refresh();
  sheet.open();
}

export function openPantry(): void {
  if (!pantrySheet || pantrySheet.isOpen()) return;
  showPantry(pantrySheet);
}

export function isPantryOpen(): boolean {
  return !!pantrySheet && pantrySheet.isOpen();
}

export function togglePantry(): void {
  if (!pantrySheet) return;
  if (pantrySheet.isOpen()) pantrySheet.close();
  else showPantry(pantrySheet);
}

export function mountPantry(): void {
  const sheet = createSheet({ title: 'Refri', className: 'sheet--pantry' });
  sheet.body.classList.add('sheet__body--pantry');

  const title = sheet.panel.querySelector<HTMLElement>('.sheet__title');
  title?.insertAdjacentHTML('afterbegin', SNOW);

  const close = sheet.panel.querySelector<HTMLElement>('.sheet__close');
  if (close) {
    const chill = document.createElement('span');
    chill.className = 'fridge__chill';
    chill.setAttribute('aria-hidden', 'true');
    chill.textContent = '4°';
    close.before(chill);
  }

  const fridge = document.createElement('div');
  fridge.className = 'fridge';

  const lamp = document.createElement('div');
  lamp.className = 'fridge__lamp';
  lamp.setAttribute('aria-hidden', 'true');

  const tabs = document.createElement('div');
  tabs.className = 'pantry__tabs fridge__tabs';
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', 'Categorías');

  const main = document.createElement('div');
  main.className = 'fridge__main';

  const grid = document.createElement('div');
  grid.className = 'food-grid';

  const crisper = document.createElement('div');
  crisper.className = 'fridge__crisper';
  crisper.setAttribute('aria-hidden', 'true');
  crisper.innerHTML = `<span class="fridge__crisper-handle"></span><span class="fridge__crisper-leaf">${LEAF}</span>`;

  main.append(createBin('left'), grid, createBin('right'));
  fridge.append(lamp, tabs, main, crisper);
  sheet.body.append(fridge);

  let current: FoodKind = 'comida';

  const paintTabs = (): void => {
    for (const tab of tabs.querySelectorAll<HTMLButtonElement>('.tab')) {
      const active = tab.dataset.kind === current;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-pressed', String(active));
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
        img.src = foodImageUrl(food.id);
        img.alt = '';
        img.loading = 'lazy';
        img.draggable = false;
        img.addEventListener('error', () => {
          button.classList.add('is-missing');
          img.hidden = true;
          console.warn(`[food] falta el sprite de "${food.id}" (assets/comida/${food.id}.webp)`);
        });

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
    tab.className = 'tab fridge__tab';
    tab.dataset.kind = kind;
    tab.innerHTML = `<span class="fridge__tab-icon" aria-hidden="true">${KIND_ICONS[kind]}</span><span class="fridge__tab-label">${KIND_LABELS[kind]}</span>`;
    tab.addEventListener('click', () => {
      current = kind;
      paintTabs();
      paintGrid();
    });
    tabs.append(tab);
  }

  pantrySheet = sheet;
  refresh = () => {
    paintTabs();
    paintGrid();
  };
}
