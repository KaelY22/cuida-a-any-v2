import { STAT_IDS, type Stats } from '../content/stats';
import { getState, saveGame, setAsleep, setStats } from './state';

export const PER_MIN: Stats = {
  hambre: 1,
  sed: 1.2,
  felicidad: 0.6,
  sueno: 4,
  salud: 0.25,
  limpieza: 0.4,
};

export const ASLEEP_PER_MIN: Stats = {
  hambre: 0.4,
  sed: 0.5,
  felicidad: -0.3,
  sueno: -12,
  salud: -0.1,
  limpieza: 0.1,
};

export const NEGLECT_PER_MIN = 0.55;
export const NEGLECT_THRESHOLD = 10;
export const MAX_OFFLINE_MINUTES = 24 * 60;

function neglectMinutes(minutes: number, asleep: boolean, current: Stats): number {
  if (minutes <= 0) return 0;
  const rate = asleep ? ASLEEP_PER_MIN : PER_MIN;
  let hambre = current.hambre;
  let sed = current.sed;
  let sueno = current.sueno;
  let neglected = 0;
  let left = minutes;
  while (left > 0) {
    const step = Math.min(1, left);
    if (hambre < NEGLECT_THRESHOLD || sed < NEGLECT_THRESHOLD || sueno < NEGLECT_THRESHOLD) neglected += step;
    hambre -= rate.hambre * step;
    sed -= rate.sed * step;
    sueno -= rate.sueno * step;
    left -= step;
  }
  return neglected;
}

export function decay(minutes: number, asleep: boolean): void {
  if (minutes <= 0) return;
  const state = getState();
  const current = state.stats;
  const rate = asleep ? ASLEEP_PER_MIN : PER_MIN;
  const now = Date.now();
  const start = now - minutes * 60000;
  const patch: Partial<Stats> = {};
  for (const id of STAT_IDS) {
    const until = state.fullUntil[id];
    let effective = minutes;
    if (typeof until === 'number' && until > start) {
      effective = until >= now ? 0 : (now - until) / 60000;
    }
    patch[id] = current[id] - rate[id] * effective;
  }
  const neglected = neglectMinutes(minutes, asleep, current);
  if (neglected > 0) patch.salud = (patch.salud ?? current.salud) - NEGLECT_PER_MIN * neglected;
  setStats(patch);
}

export function applyOffline(): void {
  const state = getState();
  const minutes = Math.min(Math.max((Date.now() - state.savedAt) / 60000, 0), MAX_OFFLINE_MINUTES);
  if (minutes > 0) {
    decay(minutes, state.asleep);
    if (state.asleep && state.stats.sueno >= 100) setAsleep(false);
    saveGame(true);
  }
}

let lastTick = Date.now();

export function tick(now = Date.now()): void {
  const minutes = Math.min(Math.max((now - lastTick) / 60000, 0), MAX_OFFLINE_MINUTES);
  lastTick = now;
  const state = getState();
  if (minutes > 0) decay(minutes, state.asleep);
  if (state.asleep && state.stats.sueno >= 100) setAsleep(false);
}

export function startClock(): void {
  lastTick = Date.now();
  window.setInterval(() => tick(), 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') tick();
  });
}
