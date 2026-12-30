import type Phaser from 'phaser';
import { FOODS, FOOD_KINDS, KIND_LABELS } from '../content/foods';
import { ROOM_ORDER, ROOMS, type RoomId } from '../content/rooms';
import { STATS, type StatId, type Stats } from '../content/stats';
import { currentHour, dayPhase, getHourOverride, setTimeOverride } from '../core/daynight';
import { on } from '../core/events';
import { getState } from '../core/state';
import { setupDev } from '../dev/console';
import type { AnyExpression } from '../game/entities/Any';

const FACE_OPTIONS: Array<{ value: AnyExpression | null; label: string }> = [
  { value: null, label: 'Auto' },
  { value: 'normal', label: 'Normal' },
  { value: 'aburrida', label: 'Aburrida' },
  { value: 'enojada', label: 'Enojada' },
  { value: 'triste', label: 'Triste' },
  { value: 'enferma', label: 'Enferma' },
  { value: 'somnolienta', label: 'Somnolienta' },
];

function make<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function mountDebugMenu(game: Phaser.Game): void {
  const app = document.getElementById('app');
  if (!app) return;

  const root = make('section', 'debug');
  root.hidden = true;

  const header = make('header', 'debug__header');
  const title = make('span', 'debug__title', 'Debug');
  const closeButton = make('button', 'debug__close', '×');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Cerrar debug');
  header.append(title, closeButton);

  const body = make('div', 'debug__body');

  const statInputs = new Map<StatId, { slider: HTMLInputElement; value: HTMLElement }>();
  const statsSection = make('section', 'debug__section');
  statsSection.append(make('h3', 'debug__heading', 'Estados'));
  const statGrid = make('div', 'debug__stats');
  for (const stat of STATS) {
    const row = make('label', 'debug__stat');
    const name = make('span', 'debug__name', stat.name);
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.step = '1';
    slider.className = 'debug__slider';
    const value = make('span', 'debug__value', String(Math.round(getState().stats[stat.id])));
    slider.value = String(getState().stats[stat.id]);
    slider.addEventListener('input', () => window.dev.set(stat.id, Number(slider.value)));
    row.append(name, slider, value);
    statGrid.append(row);
    statInputs.set(stat.id, { slider, value });
  }
  statsSection.append(statGrid);

  const timeRow = make('div', 'debug__row');
  for (const [label, seconds] of [['+1 min', 60], ['+10 min', 600], ['+1 h', 3600]] as const) {
    const button = make('button', 'debug__btn', label);
    button.type = 'button';
    button.addEventListener('click', () => window.dev.advance(seconds));
    timeRow.append(button);
  }
  statsSection.append(timeRow);

  const stateRow = make('div', 'debug__row');
  const fillButton = make('button', 'debug__btn', 'Llenar todo');
  fillButton.type = 'button';
  fillButton.addEventListener('click', () => window.dev.fill());
  const drainButton = make('button', 'debug__btn', 'Vaciar todo');
  drainButton.type = 'button';
  drainButton.addEventListener('click', () => window.dev.drain());
  const petButton = make('button', 'debug__btn', 'Acariciar');
  petButton.type = 'button';
  petButton.addEventListener('click', () => window.dev.pet());
  const sleepButton = make('button', 'debug__btn', 'Dormir');
  sleepButton.type = 'button';
  const paintSleep = (asleep: boolean): void => {
    sleepButton.textContent = asleep ? 'Despertar' : 'Dormir';
  };
  paintSleep(getState().asleep);
  sleepButton.addEventListener('click', () => window.dev.sleep(!getState().asleep));
  stateRow.append(fillButton, drainButton, petButton, sleepButton);
  statsSection.append(stateRow);

  const hourSection = make('section', 'debug__section');
  hourSection.append(make('h3', 'debug__heading', 'Hora del día'));
  const hourRow = make('div', 'debug__row');
  const hourSlider = document.createElement('input');
  hourSlider.type = 'range';
  hourSlider.min = '0';
  hourSlider.max = '23';
  hourSlider.step = '1';
  hourSlider.className = 'debug__slider debug__slider--hour';
  const hourValue = make('span', 'debug__value debug__value--hour', '');
  const realButton = make('button', 'debug__btn', 'Reloj real');
  realButton.type = 'button';
  realButton.addEventListener('click', () => {
    setTimeOverride(null);
    paintHour();
  });
  hourSlider.addEventListener('input', () => {
    setTimeOverride(Number(hourSlider.value));
    paintHour();
  });
  function paintHour(): void {
    const hour = currentHour();
    hourSlider.value = String(hour);
    const phaseLabel = dayPhase() === 'dia' ? 'día' : dayPhase();
    hourValue.textContent = `${String(hour).padStart(2, '0')}:00 · ${phaseLabel}`;
    realButton.classList.toggle('is-active', getHourOverride() === null);
  }
  hourRow.append(hourSlider, hourValue, realButton);
  hourSection.append(hourRow);

  const faceRow = make('div', 'debug__row debug__row--wrap');
  const faceButtons = new Map<AnyExpression | null, HTMLButtonElement>();
  const paintFace = (active: AnyExpression | null): void => {
    for (const [value, button] of faceButtons) button.classList.toggle('is-active', value === active);
  };
  for (const option of FACE_OPTIONS) {
    const button = make('button', 'debug__btn', option.label);
    button.type = 'button';
    button.addEventListener('click', () => {
      window.dev.face(option.value);
      paintFace(option.value);
    });
    faceButtons.set(option.value, button);
    faceRow.append(button);
  }
  paintFace(null);
  statsSection.append(make('h3', 'debug__heading', 'Cara'), faceRow);

  const roomRow = make('div', 'debug__row');
  const roomButtons = new Map<RoomId, HTMLButtonElement>();
  const paintRoom = (id: RoomId): void => {
    for (const [value, button] of roomButtons) button.classList.toggle('is-active', value === id);
  };
  for (const id of ROOM_ORDER) {
    const button = make('button', 'debug__btn', ROOMS[id].name);
    button.type = 'button';
    button.addEventListener('click', () => window.dev.room(id));
    roomButtons.set(id, button);
    roomRow.append(button);
  }
  paintRoom(getState().roomId);
  statsSection.append(make('h3', 'debug__heading', 'Cuarto'), roomRow);

  const eatRow = make('div', 'debug__row');
  const foodSelect = document.createElement('select');
  foodSelect.className = 'debug__select';
  for (const kind of FOOD_KINDS) {
    const group = document.createElement('optgroup');
    group.label = KIND_LABELS[kind];
    for (const food of FOODS) {
      if (food.kind !== kind) continue;
      const option = document.createElement('option');
      option.value = food.id;
      option.textContent = food.name;
      group.append(option);
    }
    foodSelect.append(group);
  }
  const eatButton = make('button', 'debug__btn debug__btn--primary', 'Dar');
  eatButton.type = 'button';
  eatButton.addEventListener('click', () => window.dev.eat(foodSelect.value));
  eatRow.append(foodSelect, eatButton);
  statsSection.append(make('h3', 'debug__heading', 'Comida'), eatRow);

  const footer = make('footer', 'debug__footer');
  const saveButton = make('button', 'debug__btn', 'Guardar');
  saveButton.type = 'button';
  saveButton.addEventListener('click', () => {
    window.dev.save();
    saveButton.textContent = 'Guardado';
    window.setTimeout(() => {
      saveButton.textContent = 'Guardar';
    }, 900);
  });
  const resetButton = make('button', 'debug__btn debug__btn--danger', 'Reiniciar partida');
  resetButton.type = 'button';
  resetButton.addEventListener('click', () => {
    if (window.confirm('¿Borrar la partida y empezar de cero?')) window.dev.reset();
  });
  footer.append(saveButton, resetButton);

  body.append(statsSection, hourSection, footer);
  root.append(header, body);
  app.append(root);

  let unlocked = false;
  const unlock = (): void => {
    if (unlocked) return;
    unlocked = true;
    setupDev(game);
  };
  const hide = (): void => {
    root.hidden = true;
  };
  const show = (): void => {
    unlock();
    root.hidden = false;
    const stats = getState().stats;
    for (const [id, entry] of statInputs) {
      entry.slider.value = String(stats[id]);
      entry.value.textContent = String(Math.round(stats[id]));
    }
    paintSleep(getState().asleep);
    paintHour();
  };
  const toggle = (): void => {
    if (root.hidden) show();
    else hide();
  };
  closeButton.addEventListener('click', hide);

  const paintStats = (stats: Stats): void => {
    if (root.hidden) return;
    for (const [id, entry] of statInputs) {
      entry.value.textContent = String(Math.round(stats[id]));
      if (document.activeElement !== entry.slider) entry.slider.value = String(stats[id]);
    }
  };
  on('stats:changed', paintStats);
  on('any:slept', (asleep) => {
    if (!root.hidden) paintSleep(asleep);
  });
  on('room:go', (id) => {
    if (!root.hidden) paintRoom(id);
  });

  window.addEventListener('keydown', (event) => {
    const combo = event.ctrlKey && event.altKey && event.shiftKey && (event.code === 'Backquote' || event.key === '`');
    if (combo) {
      event.preventDefault();
      if (root.hidden) show();
      else hide();
      return;
    }
    if (import.meta.env.DEV && event.ctrlKey === false && event.altKey === false && event.shiftKey === false && (event.key === '`' || event.key === 'F9')) {
      event.preventDefault();
      toggle();
    }
  });

  if (import.meta.env.DEV) unlock();
}
