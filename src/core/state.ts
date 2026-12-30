import { INITIAL_STATS, STAT_IDS, type StatId, type Stats } from '../content/stats';
import { ROOM_ORDER, type RoomId } from '../content/rooms';
import { emit } from './events';

export const SAVE_KEY = 'any2_save';
export const SAVE_CORRUPT_KEY = 'any2_save_corrupt';
export const SAVE_VERSION = 5;
export const AUTOSAVE_MS = 15000;
export const SAVE_THROTTLE_MS = 1200;
export const FULL_HOLD_MS = 5 * 60 * 1000;
export const DEFAULT_VOLUME = 0.8;

export interface GameSettings {
  muted: boolean;
  volume: number;
}

export interface GameState {
  v: number;
  stats: Stats;
  roomId: RoomId;
  asleep: boolean;
  savedAt: number;
  fullUntil: Partial<Record<StatId, number>>;
  background: string | null;
  settings: GameSettings;
  onboarded: boolean;
}

export type ImportResult = { ok: true } | { ok: false; error: string };

const clamp = (value: number): number => Math.min(100, Math.max(0, value));

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function defaultSettings(): GameSettings {
  return { muted: false, volume: DEFAULT_VOLUME };
}

function fresh(): GameState {
  const state: GameState = {
    v: SAVE_VERSION,
    stats: { ...INITIAL_STATS },
    roomId: 'sala',
    asleep: false,
    savedAt: Date.now(),
    fullUntil: {},
    background: null,
    settings: defaultSettings(),
    onboarded: false,
  };
  const until = Date.now() + FULL_HOLD_MS;
  for (const id of STAT_IDS) {
    if (state.stats[id] >= 100) state.fullUntil[id] = until;
  }
  return state;
}

type RawSave = Record<string, unknown>;

const MIGRATIONS: ReadonlyArray<{ to: number; run: (data: RawSave) => void }> = [
  {
    to: 4,
    run: (data) => {
      if (data.roomId === 'vestidor') data.roomId = 'habitacion';
      if (typeof data.background !== 'string') data.background = null;
    },
  },
  {
    to: 5,
    run: (data) => {
      if (!isRecord(data.settings)) data.settings = defaultSettings();
      if (typeof data.onboarded !== 'boolean') data.onboarded = false;
    },
  },
];

function upgrade(raw: RawSave, from: number): RawSave {
  const data: RawSave = { ...raw };
  for (const step of MIGRATIONS) {
    if (step.to > from) step.run(data);
  }
  data.v = SAVE_VERSION;
  return data;
}

function normalizeStats(raw: unknown): Stats {
  const stats: Stats = { ...INITIAL_STATS };
  if (!isRecord(raw)) return stats;
  for (const id of STAT_IDS) {
    const value = raw[id];
    if (typeof value === 'number' && Number.isFinite(value)) stats[id] = clamp(value);
  }
  return stats;
}

function normalizeSettings(raw: unknown): GameSettings {
  const settings = defaultSettings();
  if (!isRecord(raw)) return settings;
  if (typeof raw.muted === 'boolean') settings.muted = raw.muted;
  if (typeof raw.volume === 'number' && Number.isFinite(raw.volume)) {
    settings.volume = Math.min(1, Math.max(0, raw.volume));
  }
  return settings;
}

function sanitize(data: RawSave): GameState {
  const now = Date.now();
  const base = fresh();
  base.stats = normalizeStats(data.stats);
  if (isRecord(data.fullUntil)) {
    for (const id of STAT_IDS) {
      const value = data.fullUntil[id];
      if (typeof value === 'number' && Number.isFinite(value)) {
        base.fullUntil[id] = Math.min(value, now + FULL_HOLD_MS);
      }
    }
  }
  for (const id of STAT_IDS) {
    if (base.stats[id] >= 100) {
      if (typeof base.fullUntil[id] !== 'number') base.fullUntil[id] = now + FULL_HOLD_MS;
    } else {
      delete base.fullUntil[id];
    }
  }
  if (data.roomId === 'vestidor') base.roomId = 'habitacion';
  else if (typeof data.roomId === 'string' && ROOM_ORDER.includes(data.roomId as RoomId)) {
    base.roomId = data.roomId as RoomId;
  }
  if (typeof data.asleep === 'boolean') base.asleep = data.asleep;
  if (typeof data.savedAt === 'number' && Number.isFinite(data.savedAt)) base.savedAt = data.savedAt;
  if (typeof data.background === 'string') base.background = data.background;
  base.settings = normalizeSettings(data.settings);
  if (typeof data.onboarded === 'boolean') base.onboarded = data.onboarded;
  return base;
}

export function migrateSave(raw: unknown): { state: GameState; future: boolean } {
  if (!isRecord(raw)) return { state: fresh(), future: false };
  const version = typeof raw.v === 'number' && Number.isFinite(raw.v) ? Math.floor(raw.v) : 1;
  if (version > SAVE_VERSION) return { state: sanitize(raw), future: true };
  return { state: sanitize(upgrade(raw, version)), future: false };
}

let state: GameState = fresh();
let saveEnabled = true;
let lastWriteAt = 0;
let pendingSave = 0;

export function getState(): GameState {
  return state;
}

export function isSaveEnabled(): boolean {
  return saveEnabled;
}

let saveGate: (() => boolean) | null = null;

export function setSaveGate(gate: (() => boolean) | null): void {
  saveGate = gate;
}

function gateAllowsSave(): boolean {
  return saveGate ? saveGate() : true;
}

export function setSaveEnabled(enabled: boolean): void {
  saveEnabled = enabled;
  if (!enabled) clearPendingSave();
}

export function loadGame(): GameState {
  saveEnabled = true;
  lastWriteAt = 0;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
  } catch {
    saveEnabled = false;
    state = fresh();
    return state;
  }
  if (raw === null) {
    state = fresh();
    return state;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    backupCorrupt(raw);
    state = fresh();
    return state;
  }
  if (!isRecord(parsed)) {
    backupCorrupt(raw);
    state = fresh();
    return state;
  }
  const result = migrateSave(parsed);
  state = result.state;
  if (result.future) saveEnabled = false;
  return state;
}

function backupCorrupt(raw: string): void {
  try {
    localStorage.setItem(SAVE_CORRUPT_KEY, raw);
  } catch {
    return;
  }
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    return;
  }
}

function clearPendingSave(): void {
  if (!pendingSave) return;
  window.clearTimeout(pendingSave);
  pendingSave = 0;
}

function writeSave(): void {
  clearPendingSave();
  if (!saveEnabled) return;
  state.savedAt = Date.now();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    lastWriteAt = Date.now();
  } catch {
    lastWriteAt = 0;
  }
}

export function saveGame(force = false): void {
  if (!saveEnabled) return;
  const now = Date.now();
  const wait = SAVE_THROTTLE_MS - (now - lastWriteAt);
  if (!force && wait > 0) {
    if (!pendingSave) {
      pendingSave = window.setTimeout(() => {
        pendingSave = 0;
        writeSave();
      }, wait);
    }
    return;
  }
  writeSave();
}

export function flushSave(): void {
  saveGame(true);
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
  setStats({ [id]: value });
}

export function addStat(id: StatId, delta: number): void {
  setStats({ [id]: state.stats[id] + delta });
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

export function setSettings(patch: Partial<GameSettings>): void {
  const next: GameSettings = { ...state.settings, ...patch };
  next.volume = Math.min(1, Math.max(0, next.volume));
  if (next.muted === state.settings.muted && next.volume === state.settings.volume) return;
  state.settings = next;
  emit('settings:changed', { ...state.settings });
  saveGame();
}

export function setOnboarded(): void {
  if (state.onboarded) return;
  state.onboarded = true;
  saveGame(true);
}

export function resetSave(): void {
  clearPendingSave();
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    saveEnabled = false;
  }
  state = fresh();
  saveEnabled = gateAllowsSave();
  lastWriteAt = 0;
}

export function exportSave(): string {
  return JSON.stringify(state, null, 2);
}

export function importSave(text: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'El archivo no es un JSON válido.' };
  }
  if (!isRecord(parsed) || !isRecord(parsed.stats)) {
    return { ok: false, error: 'El archivo no es una partida de Cuida a Any.' };
  }
  const result = migrateSave(parsed);
  if (result.future) return { ok: false, error: 'La partida es de una versión más nueva del juego.' };
  state = result.state;
  saveEnabled = gateAllowsSave();
  writeSave();
  emit('stats:changed', { ...state.stats });
  emit('any:slept', state.asleep);
  emit('settings:changed', { ...state.settings });
  emit('background:changed', state.background);
  emit('room:go', state.roomId);
  return { ok: true };
}

export function watchAutosave(): void {
  window.setInterval(() => saveGame(true), AUTOSAVE_MS);
  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushSave();
  });
}
