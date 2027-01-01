import type Phaser from 'phaser';
import { feedAny } from '../core/actions/eating';
import { petAny } from '../core/actions/petting';
import { emit } from '../core/events';
import { setTimeOverride } from '../core/daynight';
import { decay } from '../core/simulate';
import { addStat, getState, resetSave, saveGame, setAsleep, setStat, setStats } from '../core/state';
import { addCoins } from '../core/coins';
import { activeMissions, claimMission, ensureDaily, type ClaimResult } from '../core/daily';
import { buyItem, equipTheme, equippedTheme, type BuyResult } from '../core/shop';
import { CATALOG } from '../content/catalog';
import { ACHIEVEMENT_DEFS } from '../content/achievements';
import { FOODS, FOODS_BY_ID } from '../content/foods';
import { ROOM_ORDER, type RoomId } from '../content/rooms';
import { STAT_IDS, type StatId, type Stats } from '../content/stats';
import type { AnyExpression } from '../game/entities/Any';
import type { RoomScene } from '../game/scenes/RoomScene';
import {
  closeAtrapa,
  devAtrapaFinish,
  devAtrapaOpen,
  devAtrapaStart,
  devAtrapaState,
  isAtrapaOpen,
} from '../ui/atrapa';

export interface DevAtrapaState {
  open: boolean;
  state: string;
  score: number;
  coins: number | null;
  lives: number;
  timeLeftMs: number;
  combo: number;
  catcherX: number;
  items: number;
}

export interface DevApi {
  stats(): Stats;
  set(stat: StatId, value: number): void;
  add(stat: StatId, delta: number): void;
  fill(): void;
  drain(): void;
  advance(seconds: number): void;
  pet(n?: number): void;
  mood(mood: 'idle' | 'sleep'): void;
  face(expression: AnyExpression | null): void;
  eat(id: string): void;
  foods(): string[];
  room(id: RoomId): void;
  sleep(asleep: boolean): void;
  hour(hour: number | null): void;
  save(): void;
  reset(): void;
  bubbles(): number;
  plate(): string | null;
  camera(): { scrollX: number; scrollY: number; zoom: number; width: number; height: number } | null;
  screen(wx: number, wy: number): { x: number; y: number } | null;
  coins(): number;
  grant(amount: number): number;
  daily(): {
    day: string;
    minigameCoins: number;
    streak: { count: number; lastDay: string | null };
    missions: Array<{ id: string; title: string; action: string; target: number; reward: number; progress: number; claimed: boolean }>;
  };
  claimMission(id: string): ClaimResult;
  buy(id: string): BuyResult;
  equip(themeId: string | null): boolean;
  theme(): string;
  catalog(): string[];
  achievements(): { unlocked: string[]; all: string[] };
  atrapa: {
    open(): void;
    close(): void;
    isOpen(): boolean;
    start(): void;
    state(): DevAtrapaState | null;
    finish(score?: number): void;
  };
}

declare global {
  interface Window {
    dev: DevApi;
  }
}

function all(value: number): Partial<Stats> {
  const patch: Partial<Stats> = {};
  for (const id of STAT_IDS) patch[id] = value;
  return patch;
}

export function setupDev(game: Phaser.Game): void {
  const roomScene = (): RoomScene | null => {
    const scene = game.scene.getScene('Room');
    if (!scene) return null;
    return scene.scene.isActive() ? (scene as RoomScene) : null;
  };

  const api: DevApi = {
    stats: () => ({ ...getState().stats }),
    set: (stat, value) => setStat(stat, value),
    add: (stat, delta) => addStat(stat, delta),
    fill: () => setStats(all(100)),
    drain: () => setStats(all(0)),
    advance: (seconds) => decay(seconds / 60, getState().asleep),
    pet: (n = 1) => {
      for (let i = 0; i < n; i += 1) petAny();
    },
    mood: (mood) => setAsleep(mood === 'sleep'),
    face: (expression) => roomScene()?.forceFace(expression),
    eat: (id) => {
      const food = FOODS_BY_ID.get(id);
      if (!food) throw new Error(`Unknown food: ${id}`);
      feedAny(food);
    },
    foods: () => FOODS.map((food) => food.id),
    room: (id) => {
      if (!ROOM_ORDER.includes(id)) throw new Error(`Unknown room: ${id}`);
      emit('room:go', id);
    },
    sleep: (asleep) => setAsleep(asleep),
    hour: (hour) => setTimeOverride(hour),
    save: () => saveGame(),
    reset: () => {
      resetSave();
      window.location.reload();
    },
    bubbles: () => roomScene()?.bubbleCount() ?? 0,
    plate: () => roomScene()?.plateFood() ?? null,
    camera: () => roomScene()?.cameraState() ?? null,
    screen: (wx, wy) => {
      const cam = roomScene()?.cameraState();
      if (!cam) return null;
      return {
        x: (wx - cam.scrollX - cam.width / 2) * cam.zoom + cam.width / 2,
        y: (wy - cam.scrollY - cam.height / 2) * cam.zoom + cam.height / 2,
      };
    },
    coins: () => getState().coins,
    grant: (amount) => addCoins(amount, 'dev', 'Dev'),
    daily: () => {
      ensureDaily();
      const state = getState();
      return {
        day: state.daily.day,
        minigameCoins: state.daily.minigameCoins,
        streak: { ...state.streak },
        missions: activeMissions().map((mission) => ({
          id: mission.id,
          title: mission.title,
          action: mission.action,
          target: mission.target,
          reward: mission.reward,
          progress: mission.progress,
          claimed: mission.claimed,
        })),
      };
    },
    claimMission: (id) => claimMission(id),
    buy: (id) => buyItem(id),
    equip: (themeId) => equipTheme(themeId),
    theme: () => equippedTheme(),
    catalog: () => CATALOG.map((item) => item.id),
    achievements: () => ({
      unlocked: Object.keys(getState().achievements),
      all: ACHIEVEMENT_DEFS.map((def) => def.id),
    }),
    atrapa: {
      open: () => devAtrapaOpen(),
      close: () => closeAtrapa(),
      isOpen: () => isAtrapaOpen(),
      start: () => devAtrapaStart(),
      state: () => devAtrapaState(),
      finish: (score) => devAtrapaFinish(score),
    },
  };

  window.dev = api;
}
