import { on } from '../core/events';
import { exportSave, getState, importSave, setSettings, type GameSettings } from '../core/state';
import { createSheet, type Sheet } from './sheet';

const GEAR_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6M5.35 5.35l1.85 1.85M16.8 16.8l1.85 1.85M18.65 5.35 16.8 7.2M7.2 16.8l-1.85 1.85"/></svg>';

let settingsSheet: Sheet | null = null;

function toggleSettings(): void {
  if (!settingsSheet) return;
  settingsSheet.toggle();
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

  settingsSheet = sheet;
}
