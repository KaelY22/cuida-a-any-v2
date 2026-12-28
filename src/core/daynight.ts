import type { RoomId } from '../content/rooms';

export type DayPhase = 'dia' | 'noche';

let hourOverride: number | null = null;
const watchers = new Set<() => void>();

export function currentHour(date: Date = new Date()): number {
  return hourOverride ?? date.getHours();
}

export function dayPhase(date: Date = new Date()): DayPhase {
  const hour = currentHour(date);
  return hour >= 7 && hour < 19 ? 'dia' : 'noche';
}

export function getHourOverride(): number | null {
  return hourOverride;
}

export function setTimeOverride(hour: number | null): void {
  hourOverride = hour === null ? null : Math.min(23, Math.max(0, Math.floor(hour)));
  for (const update of [...watchers]) update();
}

export function backdropClassName(roomId: RoomId, phase: DayPhase): string {
  return `room-bg room-bg--${roomId} room-bg--${phase}`;
}

export function watchDayPhase(onChange: (phase: DayPhase) => void): () => void {
  let last = dayPhase();
  onChange(last);
  const update = (): void => {
    const next = dayPhase();
    if (next === last) return;
    last = next;
    onChange(next);
  };
  watchers.add(update);
  const timer = window.setInterval(update, 15000);
  return () => {
    watchers.delete(update);
    window.clearInterval(timer);
  };
}
