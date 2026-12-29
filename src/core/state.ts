import { INITIAL_STATS, STAT_IDS, type StatId, type Stats } from '../content/stats';
import { ROOMS, type RoomId } from '../content/rooms';
import { emit } from './events';

export const SAVE_KEY = 'any2_save';
export const SAVE_VERSION = 4;
export const AUTOSAVE_MS = 15000;
export const FULL_HOLD_MS = 5 * 60 * 1000;

export interface GameState {
  v: number;
  stats: Stats;
  roomId: RoomId;
  asleep: boolean;
  savedAt: number;
  fullUntil: Partial<Record<StatId, number>>;
  background: string | null;
}

const clamp = (value: number): number => Math.min(100, Math.max(0, value));

function fresh(): GameState {
  const state: GameState = {
    v: SAVE_VERSION,
    stats: { ...INITIAL_STATS },
    roomId: 'sala',
    asleep: false,
    savedAt: Date.now(),
    fullUntil: {},
    background: null,
  };
  const until = Date.now() + FULL_HOLD_MS;
  for (const id of STAT_IDS) {
    if (state.stats[id] >= 100) state.fullUntil[id] = until;
  }
  return state;
}

let state: GameState = fresh();
let memoryOnly = false;

export function getState(): GameState {
  return state;
}

function migrate(raw: unknown): GameState {
  const base = fresh();
  if (!raw || typeof raw !== 'object') return base;
  const data = raw as {
    stats?: Partial<Record<StatId, unknown>>;
    roomId?: unknown;
    asleep?: unknown;
    savedAt?: unknown;
    fullUntil?: Partial<Record<StatId, unknown>>;
    background?: unknown;
  };
  if (data.stats && typeof data.stats === 'object') {
    for (const id of STAT_IDS) {
      const value = data.stats[id];
      if (typeof value === 'number' && Number.isFinite(value)) base.stats[id] = clamp(value);
    }
  }
  if (data.fullUntil && typeof data.fullUntil === 'object') {
    for (const id of STAT_IDS) {
      const value = data.fullUntil[id];
      if (typeof value === 'number' && Number.isFinite(value)) base.fullUntil[id] = value;
    }
  }
  const until = Date.now() + FULL_HOLD_MS;
  for (const id of STAT_IDS) {
    if (base.stats[id] >= 100 && typeof base.fullUntil[id] !== 'number') base.fullUntil[id] = until;
    if (base.stats[id] < 100) delete base.fullUntil[id];
  }
  if (data.roomId === 'vestidor') base.roomId = 'habitacion';
  else if (typeof data.roomId === 'string' && data.roomId in ROOMS) base.roomId = data.roomId as RoomId;
  if (typeof data.asleep === 'boolean') base.asleep = data.asleep;
  if (typeof data.savedAt === 'number' && Number.isFinite(data.savedAt)) base.savedAt = data.savedAt;
  if (typeof data.background === 'string') base.background = data.background;
  return base;
}

export function loadGame(): GameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    state = raw ? migrate(JSON.parse(raw) as unknown) : fresh();
  } catch {
    memoryOnly = true;
    state = fresh();
  }
  return state;
}

export function saveGame(): void {
  state.savedAt = Date.now();
  if (memoryOnly) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    memoryOnly = true;
  }
}

export function setStats(patch: Partial<Stats>): void {
  const now = Date.now();
  for (const id of STAT_IDS) {
    const value = patch[id];
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    const prev = state.stats[id];
    const next = clamp(value);
    state.stats[id] = next;
    if (next >= 100 && prev < 100) state.fullUntil[id] = now + FULL_HOLD_MS;
    if (next < 100) delete state.fullUntil[id];
  }
  emit('stats:changed', { ...state.stats });
}

export function setStat(id: StatId, value: number): void {
  const patch: Partial<Stats> = {};
  patch[id] = value;
  setStats(patch);
}

export function addStat(id: StatId, delta: number): void {
  const patch: Partial<Stats> = {};
  patch[id] = state.stats[id] + delta;
  setStats(patch);
}

export function setRoom(id: RoomId): void {
  if (state.roomId === id) return;
  state.roomId = id;
  saveGame();
}

export function setAsleep(asleep: boolean): void {
  if (state.asleep === asleep) return;
  state.asleep = asleep;
  emit('any:slept', asleep);
  saveGame();
}

export function setBackground(id: string | null): void {
  if (state.background === id) return;
  state.background = id;
  emit('background:changed', id);
  saveGame();
}

export function resetSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    memoryOnly = true;
  }
  state = fresh();
}

export function watchAutosave(): void {
  window.setInterval(saveGame, AUTOSAVE_MS);
  window.addEventListener('pagehide', saveGame);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveGame();
  });
}
