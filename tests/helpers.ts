import { vi } from 'vitest';

export interface TestEnv {
  store: Map<string, string>;
  setItemCalls: Array<{ key: string; value: string }>;
  reload: ReturnType<typeof vi.fn>;
  setVisibility(state: 'visible' | 'hidden'): void;
  emitWindow(type: string, event?: unknown): void;
  emitDocument(type: string, event?: unknown): void;
}

declare global {
  interface Window {
    dev: unknown;
  }
}

type Listener = (event: unknown) => void;

export function setupEnv(options: { save?: unknown } = {}): TestEnv {
  const store = new Map<string, string>();
  if (options.save !== undefined) {
    store.set('any2_save', typeof options.save === 'string' ? options.save : JSON.stringify(options.save));
  }
  const setItemCalls: Array<{ key: string; value: string }> = [];
  const storeWithLog = {
    getItem: (key: string): string | null => (store.has(key) ? (store.get(key) as string) : null),
    setItem: (key: string, value: string): void => {
      store.set(key, String(value));
      setItemCalls.push({ key, value: String(value) });
    },
    removeItem: (key: string): void => {
      store.delete(key);
    },
    clear: (): void => {
      store.clear();
    },
  };

  const windowListeners = new Map<string, Set<Listener>>();
  const documentListeners = new Map<string, Set<Listener>>();
  const add = (map: Map<string, Set<Listener>>, type: string, listener: Listener): void => {
    const set = map.get(type) ?? new Set<Listener>();
    set.add(listener);
    map.set(type, set);
  };
  const remove = (map: Map<string, Set<Listener>>, type: string, listener: Listener): void => {
    map.get(type)?.delete(listener);
  };
  const fire = (map: Map<string, Set<Listener>>, type: string, event?: unknown): void => {
    for (const listener of [...(map.get(type) ?? [])]) listener(event);
  };

  const reload = vi.fn();

  const win = {
    localStorage: storeWithLog,
    setTimeout: (fn: (...args: unknown[]) => void, ms?: number, ...args: unknown[]) =>
      globalThis.setTimeout(fn, ms, ...args),
    clearTimeout: (id: unknown) => {
      globalThis.clearTimeout(id as ReturnType<typeof globalThis.setTimeout>);
    },
    setInterval: (fn: (...args: unknown[]) => void, ms?: number, ...args: unknown[]) =>
      globalThis.setInterval(fn, ms, ...args),
    clearInterval: (id: unknown) => {
      globalThis.clearInterval(id as ReturnType<typeof globalThis.setInterval>);
    },
    addEventListener: (type: string, listener: Listener) => add(windowListeners, type, listener),
    removeEventListener: (type: string, listener: Listener) => remove(windowListeners, type, listener),
    location: { reload },
  };

  const doc = {
    visibilityState: 'visible' as 'visible' | 'hidden',
    addEventListener: (type: string, listener: Listener) => add(documentListeners, type, listener),
    removeEventListener: (type: string, listener: Listener) => remove(documentListeners, type, listener),
    documentElement: {
      classList: {
        add: vi.fn(),
        remove: vi.fn(),
        toggle: vi.fn(),
        contains: vi.fn(() => false),
      },
    },
    getElementById: vi.fn(() => null),
  };

  vi.stubGlobal('window', win);
  vi.stubGlobal('document', doc);
  vi.stubGlobal('localStorage', storeWithLog);

  return {
    store,
    setItemCalls,
    reload,
    setVisibility(state) {
      doc.visibilityState = state;
    },
    emitWindow(type, event) {
      fire(windowListeners, type, event);
    },
    emitDocument(type, event) {
      fire(documentListeners, type, event);
    },
  };
}

export function saveFile(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    v: 6,
    stats: { hambre: 50, sed: 50, felicidad: 50, sueno: 50, limpieza: 50, salud: 50 },
    roomId: 'sala',
    asleep: false,
    savedAt: Date.now(),
    fullUntil: {},
    background: null,
    settings: { muted: false, volume: 0.8 },
    onboarded: true,
    coins: 0,
    daily: { day: '2026-06-01', minigameCoins: 0, missions: {} },
    streak: { count: 0, lastDay: null },
    owned: [],
    lifetime: {
      feeds: 0,
      pets: 0,
      baths: 0,
      sleeps: 0,
      minigames: 0,
      bestScore: 0,
      purchases: 0,
      coinsEarned: 0,
      coinsSpent: 0,
    },
    achievements: {},
    ...overrides,
  };
}
