import { STAT_IDS, type Stats } from '../content/stats';
import { getState, setAsleep, setStats } from './state';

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
  const neglected =
    current.hambre < NEGLECT_THRESHOLD || current.sed < NEGLECT_THRESHOLD || current.sueno < NEGLECT_THRESHOLD;
  if (neglected) patch.salud = (patch.salud ?? 0) - NEGLECT_PER_MIN * minutes;
  setStats(patch);
}

export function applyOffline(): void {
  const state = getState();
  const minutes = Math.min(Math.max((Date.now() - state.savedAt) / 60000, 0), MAX_OFFLINE_MINUTES);
  decay(minutes, state.asleep);
  if (state.asleep && state.stats.sueno >= 100) setAsleep(false);
}

export function startClock(): void {
  window.setInterval(() => {
    const state = getState();
    decay(1 / 60, state.asleep);
    if (state.asleep && state.stats.sueno >= 100) setAsleep(false);
  }, 1000);
}
