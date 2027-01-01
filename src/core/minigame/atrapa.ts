export const ROUND_MS = 30_000;
export const START_LIVES = 3;
export const CATCHER_Y = 0.87;
export const CATCHER_HALF = 0.105;
export const CATCHER_SPEED = 1.35;
export const ITEM_RADIUS = 0.042;
export const COMBO_STEP_2 = 5;
export const COMBO_STEP_3 = 10;
export const SCORE_DIVISOR = 4;

export type AtrapaStatus = 'playing' | 'over';
export type AtrapaEndReason = 'time' | 'lives';
export type AtrapaItemKind = 'good' | 'gold' | 'bad';

export interface AtrapaItem {
  id: number;
  kind: AtrapaItemKind;
  x: number;
  y: number;
  vy: number;
  r: number;
  spin: number;
}

export interface AtrapaSnapshot {
  status: AtrapaStatus;
  timeLeftMs: number;
  elapsedMs: number;
  score: number;
  combo: number;
  multiplier: number;
  lives: number;
  catcherX: number;
  items: AtrapaItem[];
  lastCatch: { kind: AtrapaItemKind; id: number; at: number } | null;
  lastHit: { id: number; at: number } | null;
}

export interface AtrapaResult {
  score: number;
  coins: number;
  reason: AtrapaEndReason;
  caught: number;
  missed: number;
  hits: number;
  bestCombo: number;
  elapsedMs: number;
}

export type Rng = () => number;

export function scorePayout(score: number): number {
  return Math.floor(Math.max(0, score) / SCORE_DIVISOR);
}

export function multiplierFor(combo: number): number {
  if (combo >= COMBO_STEP_3) return 3;
  if (combo >= COMBO_STEP_2) return 2;
  return 1;
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function spawnInterval(elapsedMs: number): number {
  const t = Math.min(1, Math.max(0, elapsedMs / ROUND_MS));
  return 560 - 220 * t;
}

function fallSpeed(elapsedMs: number, rng: Rng): number {
  const t = Math.min(1, Math.max(0, elapsedMs / ROUND_MS));
  const base = 0.4 + 0.42 * t;
  return base * (0.9 + rng() * 0.25);
}

function pickKind(elapsedMs: number, rng: Rng): AtrapaItemKind {
  const t = Math.min(1, Math.max(0, elapsedMs / ROUND_MS));
  const badChance = 0.12 + 0.16 * t;
  const goldChance = 0.1;
  const roll = rng();
  if (roll < badChance) return 'bad';
  if (roll < badChance + goldChance) return 'gold';
  return 'good';
}

export class AtrapaGame {
  private readonly rng: Rng;
  private status: AtrapaStatus = 'playing';
  private elapsedMs = 0;
  private score = 0;
  private combo = 0;
  private bestCombo = 0;
  private lives = START_LIVES;
  private catcherX = 0.5;
  private items: AtrapaItem[] = [];
  private nextId = 1;
  private spawnAccum = 0;
  private caught = 0;
  private missed = 0;
  private hits = 0;
  private lastCatch: AtrapaSnapshot['lastCatch'] = null;
  private lastHit: AtrapaSnapshot['lastHit'] = null;
  private result: AtrapaResult | null = null;

  constructor(rng: Rng = Math.random) {
    this.rng = rng;
  }

  get playing(): boolean {
    return this.status === 'playing';
  }

  setCatcher(x: number): void {
    this.catcherX = clamp01(x);
  }

  nudge(dx: number): void {
    this.catcherX = clamp01(this.catcherX + dx);
  }

  update(dtMs: number): void {
    if (this.status !== 'playing') return;
    const dt = Math.min(50, Math.max(0, dtMs));
    if (dt === 0) return;
    this.elapsedMs += dt;
    if (this.elapsedMs >= ROUND_MS) {
      this.elapsedMs = ROUND_MS;
      this.finish('time');
      return;
    }
    this.spawnAccum += dt;
    const interval = spawnInterval(this.elapsedMs);
    while (this.spawnAccum >= interval) {
      this.spawnAccum -= interval;
      this.spawn();
    }
    const dtSec = dt / 1000;
    const next: AtrapaItem[] = [];
    for (const item of this.items) {
      const prevY = item.y;
      item.y += item.vy * dtSec;
      item.spin += dtSec;
      if (prevY < CATCHER_Y && item.y >= CATCHER_Y && Math.abs(item.x - this.catcherX) <= CATCHER_HALF + item.r) {
        this.catchItem(item);
        if (this.status !== 'playing') {
          this.items = [];
          return;
        }
        continue;
      }
      if (item.y - item.r > 1) {
        if (item.kind !== 'bad') {
          this.missed += 1;
          this.combo = 0;
        }
        continue;
      }
      next.push(item);
    }
    this.items = next;
  }

  private spawn(): void {
    const kind = pickKind(this.elapsedMs, this.rng);
    const x = 0.1 + this.rng() * 0.8;
    const vy = fallSpeed(this.elapsedMs, this.rng) / (kind === 'gold' ? 1.12 : kind === 'bad' ? 1.06 : 1);
    this.items.push({ id: this.nextId, kind, x, y: -ITEM_RADIUS, vy, r: ITEM_RADIUS, spin: this.rng() * Math.PI });
    this.nextId += 1;
  }

  private catchItem(item: AtrapaItem): void {
    if (item.kind === 'bad') {
      this.lives = Math.max(0, this.lives - 1);
      this.combo = 0;
      this.hits += 1;
      this.lastHit = { id: item.id, at: this.elapsedMs };
      if (this.lives === 0) this.finish('lives');
      return;
    }
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const base = item.kind === 'gold' ? 3 : 1;
    this.score += base * multiplierFor(this.combo);
    this.caught += 1;
    this.lastCatch = { kind: item.kind, id: item.id, at: this.elapsedMs };
  }

  finish(reason: AtrapaEndReason = 'time'): AtrapaResult {
    if (this.result) return this.result;
    this.status = 'over';
    this.items = [];
    this.result = {
      score: this.score,
      coins: scorePayout(this.score),
      reason,
      caught: this.caught,
      missed: this.missed,
      hits: this.hits,
      bestCombo: this.bestCombo,
      elapsedMs: this.elapsedMs,
    };
    return this.result;
  }

  state(): AtrapaSnapshot {
    return {
      status: this.status,
      timeLeftMs: Math.max(0, ROUND_MS - this.elapsedMs),
      elapsedMs: this.elapsedMs,
      score: this.score,
      combo: this.combo,
      multiplier: multiplierFor(this.combo),
      lives: this.lives,
      catcherX: this.catcherX,
      items: this.items.map((item) => ({ ...item })),
      lastCatch: this.lastCatch,
      lastHit: this.lastHit,
    };
  }
}
