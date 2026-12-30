import { BACKGROUNDS } from '../content/backgrounds';
import { on } from '../core/events';
import { exportSave, getState, importSave, setBackground, setSettings, type GameSettings } from '../core/state';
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

function toggleSettings(): void {
  if (!settingsSheet) return;
  settingsSheet.toggle();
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

function mountSoundSection(body: HTMLElement): void {
  const section = document.createElement('section');
  section.className = 'settings-section';
  section.innerHTML = '<h3 class="settings-section__title">Sonido</h3>';

  const toggle = document.createElement('label');
  toggle.className = 'settings-toggle';
  const toggleLabel = document.createElement('span');
  toggleLabel.className = 'settings-toggle__label';
  toggleLabel.textContent = 'Silenciar';
  const toggleInput = document.createElement('input');
  toggleInput.type = 'checkbox';
  toggleInput.className = 'settings-toggle__input';
  const toggleSwitch = document.createElement('span');
  toggleSwitch.className = 'settings-toggle__switch';
  toggleInput.addEventListener('change', () => {
    setSettings({ muted: toggleInput.checked });
  });
  toggle.append(toggleLabel, toggleInput, toggleSwitch);

  const range = document.createElement('label');
  range.className = 'settings-range';
  const rangeLabel = document.createElement('span');
  rangeLabel.className = 'settings-range__label';
  rangeLabel.textContent = 'Volumen';
  const rangeInput = document.createElement('input');
  rangeInput.type = 'range';
  rangeInput.min = '0';
  rangeInput.max = '100';
  rangeInput.step = '1';
  rangeInput.className = 'settings-range__slider';
  const rangeValue = document.createElement('span');
  rangeValue.className = 'settings-range__value';
  rangeInput.addEventListener('input', () => {
    setSettings({ volume: Number(rangeInput.value) / 100 });
  });
  range.append(rangeLabel, rangeInput, rangeValue);

  const paint = (settings: GameSettings): void => {
    toggleInput.checked = settings.muted;
    if (document.activeElement !== rangeInput) rangeInput.value = String(Math.round(settings.volume * 100));
    rangeValue.textContent = `${Math.round(settings.volume * 100)}%`;
    range.classList.toggle('is-disabled', settings.muted);
  };
  const initial = getState().settings;
  rangeInput.value = String(Math.round(initial.volume * 100));
  paint(initial);
  on('settings:changed', paint);

  section.append(toggle, range);
  body.append(section);
}

function mountDataSection(body: HTMLElement): void {
  const section = document.createElement('section');
  section.className = 'settings-section';
  section.innerHTML = '<h3 class="settings-section__title">Datos</h3>';

  const actions = document.createElement('div');
  actions.className = 'settings-actions';

  const exportButton = document.createElement('button');
  exportButton.type = 'button';
  exportButton.className = 'settings-button';
  exportButton.textContent = 'Exportar partida';

  const importButton = document.createElement('button');
  importButton.type = 'button';
  importButton.className = 'settings-button';
  importButton.textContent = 'Importar partida';

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'application/json,.json';
  fileInput.className = 'settings-file';
  fileInput.hidden = true;

  const status = document.createElement('p');
  status.className = 'settings-status';
  status.setAttribute('role', 'status');

  const setStatus = (message: string, error = false): void => {
    status.textContent = message;
    status.classList.toggle('is-error', error);
  };

  exportButton.addEventListener('click', () => {
    const blob = new Blob([exportSave()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cuida-a-any-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('Partida exportada.');
  });

  importButton.addEventListener('click', () => {
    fileInput.value = '';
    fileInput.click();
  });

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    const result = importSave(await file.text());
    if (!result.ok) {
      setStatus(result.error, true);
      return;
    }
    setStatus('Partida importada. Recargando…');
    window.location.reload();
  });

  actions.append(exportButton, importButton, fileInput);
  section.append(actions, status);
  body.append(section);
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

  mountSoundSection(sheet.body);
  mountDataSection(sheet.body);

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
