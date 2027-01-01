export type CareAction = 'feed' | 'pet' | 'bath' | 'sleep';

export interface MissionDef {
  id: string;
  action: CareAction;
  target: number;
  reward: number;
  title: string;
}

export const MISSION_POOL: MissionDef[] = [
  { id: 'comida-3', action: 'feed', target: 3, reward: 8, title: 'Dale de comer a Any 3 veces' },
  { id: 'carino-5', action: 'pet', target: 5, reward: 8, title: 'Acaríciala 5 veces' },
  { id: 'bano-1', action: 'bath', target: 1, reward: 8, title: 'Báñala una vez' },
  { id: 'sueno-1', action: 'sleep', target: 1, reward: 6, title: 'Ponla a dormir' },
  { id: 'comida-5', action: 'feed', target: 5, reward: 10, title: 'Dale de comer 5 veces' },
  { id: 'carino-10', action: 'pet', target: 10, reward: 12, title: 'Acaríciala 10 veces' },
];

export const DAILY_MISSION_COUNT = 3;

export const MISSION_BY_ID: Map<string, MissionDef> = new Map(MISSION_POOL.map((mission) => [mission.id, mission]));

function epochDay(day: string): number {
  const [year, month, date] = day.split('-').map(Number);
  return Math.floor(Date.UTC(year ?? 1970, (month ?? 1) - 1, date ?? 1) / 86_400_000);
}

export function missionsForDay(day: string): MissionDef[] {
  const size = MISSION_POOL.length;
  const start = ((epochDay(day) % size) + size) % size;
  const missions: MissionDef[] = [];
  for (let index = 0; index < DAILY_MISSION_COUNT; index += 1) {
    const mission = MISSION_POOL[(start + index) % size];
    if (mission) missions.push(mission);
  }
  return missions;
}
