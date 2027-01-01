import { CATEGORY_DEFS, catalogForCategory, type CatalogItem, type ShopCategory } from '../content/catalog';
import { DEFAULT_THEME_ID, THEMES } from '../content/themes';
import { on } from '../core/events';
import { buyItem, equipTheme, equippedTheme, isOwned } from '../core/shop';
import { getState } from '../core/state';
import { createSheet, type Sheet } from './sheet';
import { showToast } from './toast';

const COIN_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.4"/><path d="M12 7.6l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z"/></svg>';

let sheet: Sheet | null = null;
let wallet: HTMLElement | null = null;
let tabs: HTMLElement | null = null;
let list: HTMLElement | null = null;
let activeCategory: ShopCategory = 'temas';

function swatch(themeId: string): HTMLElement {
  const theme = THEMES[themeId];
  const node = document.createElement('span');
  node.className = 'shop-item__swatch';
  const colors = theme?.swatch ?? ['#fdf3e6', '#d47a4d', '#6b3f60'];
  for (const color of colors) {
    const dot = document.createElement('span');
    dot.style.background = color;
    node.append(dot);
  }
  return node;
}

function itemRow(
  name: string,
  description: string,
  themeId: string,
  actionLabel: string,
  options: { price?: number; owned?: boolean; equipped?: boolean; action?: () => void; afford?: boolean },
): HTMLElement {
  const row = document.createElement('article');
  row.className = `shop-item${options.equipped ? ' is-equipped' : ''}${options.owned ? ' is-owned' : ''}`;
  const info = document.createElement('div');
  info.className = 'shop-item__info';
  const title = document.createElement('div');
  title.className = 'shop-item__name';
  title.textContent = name;
  const desc = document.createElement('p');
  desc.className = 'shop-item__desc';
  desc.textContent = description;
  info.append(title, desc);
  if (options.price !== undefined) {
    const price = document.createElement('span');
    price.className = `shop-item__price${options.afford === false ? ' is-short' : ''}`;
    price.innerHTML = `<span class="shop-item__coin">${COIN_ICON}</span>${options.price}`;
    info.append(price);
  }
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `shop-item__btn${options.equipped ? ' is-equipped' : ''}`;
  button.textContent = actionLabel;
  if (options.equipped) button.disabled = true;
  if (options.action) button.addEventListener('click', options.action);
  else button.disabled = true;
  row.append(swatch(themeId), info, button);
  return row;
}

function render(): void {
  if (!sheet || !wallet || !tabs || !list) return;
  const coins = getState().coins;
  wallet.innerHTML = `<span class="shop__coin">${COIN_ICON}</span><strong>${coins}</strong>`;
  for (const button of Array.from(tabs.querySelectorAll<HTMLButtonElement>('.shop-tab'))) {
    const active = button.dataset.category === activeCategory;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
  }
  list.replaceChildren();

  if (activeCategory === 'temas') {
    const equipped = equippedTheme();
    list.append(
      itemRow(
        THEMES[DEFAULT_THEME_ID]?.name ?? 'Luz de tarde',
        'La casa cálida de siempre.',
        DEFAULT_THEME_ID,
        equipped === DEFAULT_THEME_ID ? 'Equipado' : 'Equipar',
        {
          owned: true,
          equipped: equipped === DEFAULT_THEME_ID,
          action: () => {
            equipTheme(DEFAULT_THEME_ID);
            showToast('Tema aplicado: Luz de tarde');
            render();
          },
        },
      ),
    );
    for (const item of catalogForCategory('temas')) {
      const owned = isOwned(item.id);
      const themeId = item.ref ?? '';
      const isEquipped = owned && equipped === themeId && themeId !== DEFAULT_THEME_ID;
      const row = itemRow(item.name, item.description, themeId, 'Comprar', {
        price: item.price,
        owned,
        equipped: isEquipped,
        afford: coins >= item.price,
      });
      const button = row.querySelector<HTMLButtonElement>('.shop-item__btn');
      if (button) {
        if (isEquipped) {
          button.textContent = 'Equipado';
          button.disabled = true;
        } else if (owned) {
          button.textContent = 'Equipar';
          button.disabled = false;
          button.addEventListener('click', () => {
            equipTheme(themeId);
            showToast(`Tema aplicado: ${item.name}`);
            render();
          });
        } else {
          button.textContent = `Comprar · ${item.price}`;
          button.addEventListener('click', () => {
            const result = buyItem(item.id);
            if (result.ok) {
              showToast(`Compraste: ${item.name}`);
            } else if (result.reason === 'insufficient') {
              showToast(`Te faltan ${Math.max(0, item.price - getState().coins)} monedas`);
            }
            render();
          });
        }
      }
      list.append(row);
    }
    return;
  }

  const items: CatalogItem[] = catalogForCategory(activeCategory);
  const def = CATEGORY_DEFS.find((category) => category.id === activeCategory);
  if (items.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'shop__empty';
    const icon = document.createElement('span');
    icon.className = 'shop__empty-icon';
    icon.innerHTML = def?.icon ?? '';
    const text = document.createElement('p');
    text.className = 'shop__empty-text';
    text.textContent = def?.empty ?? 'Próximamente.';
    empty.append(icon, text);
    list.append(empty);
  }
}

function buildTabs(host: HTMLElement): void {
  for (const category of CATEGORY_DEFS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'shop-tab';
    button.dataset.category = category.id;
    button.setAttribute('role', 'tab');
    button.innerHTML = `<span class="shop-tab__icon">${category.icon}</span><span class="shop-tab__label">${category.name}</span>`;
    button.addEventListener('click', () => {
      activeCategory = category.id;
      render();
    });
    host.append(button);
  }
}

export function openShop(): void {
  if (!sheet) {
    sheet = createSheet({ title: 'Tienda', className: 'sheet--shop' });
    wallet = document.createElement('div');
    wallet.className = 'shop__wallet';
    const header = document.createElement('div');
    header.className = 'shop__header';
    header.append(wallet);
    tabs = document.createElement('div');
    tabs.className = 'shop__tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Categorías');
    buildTabs(tabs);
    list = document.createElement('div');
    list.className = 'shop__list';
    sheet.body.append(header, tabs, list);
    const refresh = (): void => {
      if (sheet?.isOpen()) render();
    };
    on('coins:changed', refresh);
    on('shop:changed', refresh);
    on('background:changed', refresh);
  }
  render();
  if (!sheet.isOpen()) sheet.open();
}
