import { OUTFITS, type Outfit } from '../content/outfits';
import { createSheet, type Sheet } from './sheet';

let wardrobeSheet: Sheet | null = null;
let refresh: () => void = () => {};
let selectedId: string | null = null;

const HEART = `<svg class="closet__heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.8 15.6 3.8 9.4A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.2 2.8c0 6.2-8.2 11.1-8.2 11.1Z" fill="var(--ice)" stroke="var(--ink-hard)" stroke-width="2.2" stroke-linejoin="round"/></svg>`;

const PLUSH = `<svg class="closet__plush" viewBox="0 0 64 56" aria-hidden="true"><g stroke="var(--ink-hard)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M45 50c9 0 12-6 8-12" fill="none" stroke-width="2.8"/><path d="M18 54c-5-10-3-24 14-24s19 14 14 24Z" fill="var(--art-peach)"/><path d="M22 20 17 5l13 7Z" fill="var(--art-peach)"/><path d="M42 20 47 5 34 12Z" fill="var(--art-peach)"/><circle cx="32" cy="24" r="14" fill="var(--art-peach)"/><path d="M22.5 16 20.5 9.2l6.6 3.8ZM41.5 16 43.5 9.2l-6.6 3.8Z" fill="var(--art-blush)" stroke="none"/><path d="M23.5 24.5q3 3 6 0M34.5 24.5q3 3 6 0" fill="none" stroke-width="2.3"/><path d="M30.6 28.2h2.8L32 30.1Z" fill="var(--ink-hard)" stroke="none"/><path d="M32 30v1.6M32 31.6q-1.8 2-3.4.5M32 31.6q1.8 2 3.4.5" fill="none" stroke-width="1.7"/><ellipse cx="22.6" cy="30" rx="2.8" ry="1.9" fill="var(--art-blush)" stroke="none" opacity=".8"/><ellipse cx="41.4" cy="30" rx="2.8" ry="1.9" fill="var(--art-blush)" stroke="none" opacity=".8"/><path d="M18 27.5l-4.6-1M18 31l-4.6 1.4M46 27.5l4.6-1M46 31l4.6 1.4" fill="none" stroke-width="1.5"/><ellipse cx="32" cy="46" rx="8.5" ry="6.5" fill="var(--paper)"/><path d="M32 48.8s-3.6-2.1-3.6-4.2a1.95 1.95 0 0 1 3.6-1.1 1.95 1.95 0 0 1 3.6 1.1c0 2.1-3.6 4.2-3.6 4.2Z" fill="var(--art-berry)" stroke-width="1.7"/></g></svg>`;

const HANGER = `<svg viewBox="0 0 46 46" aria-hidden="true"><path d="M23 16V10.4a4.6 4.6 0 1 1 4.6 4.6" fill="none" stroke="var(--ink-hard)" stroke-width="2.6" stroke-linecap="round"/><path d="M23 15 5 32c-1.8 1.8-.7 4.2 1.8 4.2h32.4c2.5 0 3.6-2.4 1.8-4.2Z" fill="var(--wood-hi)" stroke="var(--ink-hard)" stroke-width="2.6" stroke-linejoin="round"/><path d="M14.5 29.5h17" fill="none" stroke="var(--ink-hard)" stroke-width="2" stroke-linecap="round" opacity=".55"/></svg>`;

const TAG_CAT = `<svg class="closet__empty-cat" viewBox="0 0 72 48" aria-hidden="true"><g stroke="var(--ink-hard)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="M13 24 10.5 6l15 8.5Z" fill="var(--art-peach)"/><path d="M59 24 61.5 6l-15 8.5Z" fill="var(--art-peach)"/><ellipse cx="36" cy="26" rx="23" ry="17" fill="var(--art-peach)"/><path d="M16.4 17.6 15.2 10.4l7.4 4.2ZM55.6 17.6l1.2-7.2-7.4 4.2Z" fill="var(--art-blush)" stroke="none"/><path d="M21.5 25.4q4 4 8 0M42.5 25.4q4 4 8 0" fill="none"/><path d="M34.4 29.6h3.2L36 31.8Z" fill="var(--ink-hard)" stroke="none"/><path d="M36 31.6v1.8M36 33.4q-2 2.2-3.8.6M36 33.4q2 2.2 3.8.6" fill="none" stroke-width="1.7"/><ellipse cx="19.5" cy="31.5" rx="3.4" ry="2.2" fill="var(--art-blush)" stroke="none" opacity=".8"/><ellipse cx="52.5" cy="31.5" rx="3.4" ry="2.2" fill="var(--art-blush)" stroke="none" opacity=".8"/><path d="M9 27l-6-1.6M9 32l-6 1.6M63 27l6-1.6M63 32l6 1.6" fill="none" stroke-width="1.6"/><ellipse cx="21" cy="43.5" rx="8.5" ry="4.6" fill="var(--paper-lo)"/><ellipse cx="51" cy="43.5" rx="8.5" ry="4.6" fill="var(--paper-lo)"/><path d="M18.5 42v3M23.5 42v3M48.5 42v3M53.5 42v3" fill="none" stroke-width="1.5"/></g></svg>`;

function showWardrobe(sheet: Sheet): void {
  refresh();
  sheet.open();
}

export function openWardrobe(): void {
  if (!wardrobeSheet || wardrobeSheet.isOpen()) return;
  showWardrobe(wardrobeSheet);
}

function createOutfitButton(outfit: Outfit, repos: () => void): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'closet__item';
  button.dataset.id = outfit.id;
  button.classList.toggle('is-selected', selectedId === outfit.id);

  const img = document.createElement('img');
  img.src = outfit.image;
  img.alt = '';
  img.draggable = false;

  const name = document.createElement('span');
  name.className = 'closet__item-name';
  name.textContent = outfit.name;

  button.append(img, name);
  button.addEventListener('click', () => {
    selectedId = outfit.id;
    repos();
  });
  return button;
}

export function mountWardrobe(): void {
  const sheet = createSheet({ title: 'Armario', className: 'sheet--closet' });
  sheet.body.classList.add('sheet__body--closet');

  const title = sheet.panel.querySelector<HTMLElement>('.sheet__title');
  title?.insertAdjacentHTML('afterbegin', HEART);

  const closet = document.createElement('div');
  closet.className = 'closet';
  closet.innerHTML = `
    <div class="closet__side closet__side--l" aria-hidden="true"></div>
    <div class="closet__interior">
      <div class="closet__loft" aria-hidden="true">
        <span class="closet__folds"><span class="closet__fold"></span><span class="closet__fold"></span></span>
        <span class="closet__hatbox"></span>
        ${PLUSH}
      </div>
      <div class="closet__hang">
        <div class="closet__rail" aria-hidden="true">
          <span class="closet__hanger closet__hanger--a">${HANGER}</span>
          <span class="closet__hanger closet__hanger--b">${HANGER}</span>
        </div>
        <div class="closet__items"></div>
      </div>
      <div class="closet__floor" aria-hidden="true">
        <span class="closet__shoebox"></span>
        <span class="closet__roundbox"></span>
        <span class="closet__drawer"></span>
      </div>
    </div>
    <div class="closet__side closet__side--r" aria-hidden="true"></div>
  `;

  const items = closet.querySelector<HTMLElement>('.closet__items');
  if (!items) return;
  sheet.body.append(closet);

  refresh = () => {
    items.replaceChildren();
    items.classList.toggle('closet__items--filled', OUTFITS.length > 0);
    if (OUTFITS.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'closet__empty';
      empty.insertAdjacentHTML('afterbegin', TAG_CAT);
      const emptyTitle = document.createElement('p');
      emptyTitle.className = 'closet__empty-title';
      emptyTitle.textContent = 'El armario está vacío';
      const hint = document.createElement('p');
      hint.className = 'closet__empty-hint';
      hint.textContent = 'Pronto podrás escoger prendas para Any.';
      empty.append(emptyTitle, hint);
      items.append(empty);
      return;
    }
    for (const outfit of OUTFITS) items.append(createOutfitButton(outfit, refresh));
  };

  wardrobeSheet = sheet;
}
