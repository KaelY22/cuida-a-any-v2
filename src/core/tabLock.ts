import { setSaveEnabled, setSaveGate } from './state';

const LOCK_KEY = 'any2_tab';
export const LOCK_TTL_MS = 6000;
const HEARTBEAT_MS = 2000;
const tabId = Math.random().toString(36).slice(2, 10);

interface Lock {
  id: string;
  at: number;
}

function readLock(): Lock | null {
  try {
    const raw = localStorage.getItem(LOCK_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<Lock>;
    if (typeof data.id !== 'string' || typeof data.at !== 'number') return null;
    return { id: data.id, at: data.at };
  } catch {
    return null;
  }
}

function writeLock(): void {
  try {
    localStorage.setItem(LOCK_KEY, JSON.stringify({ id: tabId, at: Date.now() }));
  } catch {
    return;
  }
}

function removeLock(force = false): void {
  if (!force) {
    const lock = readLock();
    if (!lock || lock.id !== tabId) return;
  }
  try {
    localStorage.removeItem(LOCK_KEY);
  } catch {
    return;
  }
}

function heldByOther(): boolean {
  const lock = readLock();
  if (!lock || lock.id === tabId) return false;
  return Date.now() - lock.at < LOCK_TTL_MS;
}

let owned = false;
let blocked: (() => void) | null = null;

function loseOwnership(): void {
  if (!owned) return;
  owned = false;
  setSaveEnabled(false);
  blocked?.();
}

function heartbeat(): void {
  if (!owned) return;
  if (heldByOther()) {
    loseOwnership();
    return;
  }
  writeLock();
}

export function claimTab(): boolean {
  if (heldByOther()) return false;
  owned = true;
  writeLock();
  setSaveEnabled(true);
  return true;
}

export function takeOver(): void {
  owned = false;
  setSaveEnabled(false);
  removeLock(true);
  window.location.reload();
}

export function startTabLock(onBlocked: () => void): boolean {
  blocked = onBlocked;
  setSaveGate(() => owned);
  const got = claimTab();
  if (!got) {
    owned = false;
    setSaveEnabled(false);
  }
  window.addEventListener('storage', (event) => {
    if (event.key !== LOCK_KEY) return;
    if (!owned) return;
    const lock = readLock();
    if (!lock || lock.id !== tabId) loseOwnership();
  });
  window.setInterval(heartbeat, HEARTBEAT_MS);
  window.addEventListener('pagehide', () => {
    if (owned) removeLock();
  });
  return got;
}
