import type { AchievementDef } from '../content/achievements';
import type { RewardPayload } from '../content/economy';
import type { Food } from '../content/foods';
import type { RoomId } from '../content/rooms';
import type { Stats } from '../content/stats';
import type { GameSettings } from './state';

export interface EventMap {
  'stats:changed': Stats;
  'any:petted': undefined;
  'any:ate': Food;
  'any:refused': undefined;
  'any:mouth': boolean;
  'any:bathed': undefined;
  'room:go': RoomId;
  'any:slept': boolean;
  'background:changed': string | null;
  'settings:changed': GameSettings;
  'coins:changed': number;
  'daily:changed': undefined;
  'shop:changed': undefined;
  'achievement:unlocked': AchievementDef;
  'reward:granted': RewardPayload;
}

type Handler<K extends keyof EventMap> = (payload: EventMap[K]) => void;
type AnyHandler = (payload: never) => void;

const handlers = new Map<keyof EventMap, Set<AnyHandler>>();

export function on<K extends keyof EventMap>(event: K, fn: Handler<K>): () => void {
  let set = handlers.get(event);
  if (!set) {
    set = new Set();
    handlers.set(event, set);
  }
  set.add(fn as AnyHandler);
  const registered = set;
  return () => {
    registered.delete(fn as AnyHandler);
  };
}

export function emit<K extends keyof EventMap>(event: K, payload: EventMap[K]): void {
  const set = handlers.get(event);
  if (!set) return;
  for (const fn of [...set]) (fn as Handler<K>)(payload);
}
