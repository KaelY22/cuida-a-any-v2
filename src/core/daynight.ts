import type { RoomId } from '../content/rooms';

export type DayPhase = 'dia' | 'noche';

export function dayPhase(date: Date = new Date()): DayPhase {
  const hour = date.getHours();
  return hour >= 7 && hour < 19 ? 'dia' : 'noche';
}

export function backdropClassName(roomId: RoomId, phase: DayPhase): string {
  return `room-bg room-bg--${roomId} room-bg--${phase}`;
}

export function watchDayPhase(onChange: (phase: DayPhase) => void): () => void {
  let current = dayPhase();
  onChange(current);
  const timer = window.setInterval(() => {
    const next = dayPhase();
    if (next === current) return;
    current = next;
    onChange(current);
  }, 15000);
  return () => window.clearInterval(timer);
}
