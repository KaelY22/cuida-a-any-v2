import { BACKGROUNDS } from '../content/backgrounds';
import { getState, setBackground } from '../core/state';
import { createSheet, type Sheet } from './sheet';

const GEAR_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6M5.35 5.35l1.85 1.85M16.8 16.8l1.85 1.85M18.65 5.35 16.8 7.2M7.2 16.8l-1.85 1.85"/></svg>';

const BRUSH_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 3.5 20.5 9.5 11 19l-3.2.7L4 16.2 4.7 13z"/><path d="M13 5l6 6"/><path d="M4.7 13 3 21l8-1.7"/><path d="M6.5 17.5c1.8-.6 3 .4 2.4 2.1"/></svg>';

const CHEVRON_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';

let settingsSheet: Sheet | null = null;
let backgroundsSheet: Sheet | null = null;

function openBackgrounds(): void {
  if (!backgroundsSheet || backgroundsSheet.isOpen()) return;
  settingsSheet?.close();
  backgroundsSheet.open();
}

function mountBackgroundsSheet(): Sheet {
  const sheet = createSheet({ title: 'Background', className: 'sheet--backgrounds' });
  const list = document.createElement('div');
  list.className = 'backgrounds';

  if (BACKGROUNDS.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'backgrounds__empty';
    const icon = document.createElement('span');
    icon.className = 'backgrounds__icon';
    icon.innerHTML = BRUSH_ICON;
    const title = document.createElement('p');
    title.className = 'backgrounds__title';
    title.textContent = 'Sin fondos disponibles';
    const hint = document.createElement('p');
    hint.className = 'backgrounds__hint';
    hint.textContent = 'Próximamente podrás elegir el fondo de todas las escenas.';
    empty.append(icon, title, hint);
    list.append(empty);
  } else {
    const items = new Map<string, HTMLButtonElement>();
    const paint = (): void => {
      const active = getState().background;
      for (const [id, button] of items) button.classList.toggle('is-active', id === active);
    };
    for (const option of BACKGROUNDS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'background-item';
      button.textContent = option.name;
      button.addEventListener('click', () => {
        setBackground(option.id);
        paint();
      });
      items.set(option.id, button);
      list.append(button);
    }
    paint();
  }

  sheet.body.append(list);
  return sheet;
}

export function openSettings(): void {
  if (!settingsSheet || settingsSheet.isOpen()) return;
  settingsSheet.open();
}

export function toggleSettings(): void {
  if (!settingsSheet) return;
  if (settingsSheet.isOpen()) settingsSheet.close();
  else settingsSheet.open();
}

export function mountSettings(): void {
  const app = document.getElementById('app');
  if (!app) return;

  const fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'settings-fab';
  fab.setAttribute('aria-label', 'Configuración');
  fab.innerHTML = GEAR_ICON;
  fab.addEventListener('click', () => toggleSettings());
  app.append(fab);

  const sheet = createSheet({ title: 'Configuración', className: 'sheet--settings' });
  const item = document.createElement('button');
  item.type = 'button';
  item.className = 'settings-item';
  item.innerHTML = `
    <span class="settings-item__icon">${BRUSH_ICON}</span>
    <span class="settings-item__text">
      <span class="settings-item__label">Background</span>
      <span class="settings-item__sub">Fondos de todas las escenas</span>
    </span>
    <span class="settings-item__chevron">${CHEVRON_ICON}</span>`;
  item.addEventListener('click', () => openBackgrounds());
  sheet.body.append(item);

  settingsSheet = sheet;
  backgroundsSheet = mountBackgroundsSheet();
}
