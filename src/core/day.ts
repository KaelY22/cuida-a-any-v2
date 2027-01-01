import { missionsForDay } from '../content/missions';

export interface DailyMissionState {
  progress: number;
  claimed: boolean;
}

export interface DailyState {
  day: string;
  minigameCoins: number;
  missions: Record<string, DailyMissionState>;
}

export interface StreakState {
  count: number;
  lastDay: string | null;
}

export function dayKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isDayKey(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function prevDayKey(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  return dayKey(new Date(year ?? 1970, (month ?? 1) - 1, (date ?? 1) - 1));
}

export function freshDaily(day: string = dayKey()): DailyState {
  const missions: Record<string, DailyMissionState> = {};
  for (const mission of missionsForDay(day)) missions[mission.id] = { progress: 0, claimed: false };
  return { day, minigameCoins: 0, missions };
}

export function freshStreak(): StreakState {
  return { count: 0, lastDay: null };
}
