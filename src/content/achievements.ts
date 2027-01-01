export interface LifetimeStats {
  feeds: number;
  pets: number;
  baths: number;
  sleeps: number;
  minigames: number;
  bestScore: number;
  purchases: number;
  coinsEarned: number;
  coinsSpent: number;
}

export const LIFETIME_KEYS: Array<keyof LifetimeStats> = [
  'feeds',
  'pets',
  'baths',
  'sleeps',
  'minigames',
  'bestScore',
  'purchases',
  'coinsEarned',
  'coinsSpent',
];

export function freshLifetime(): LifetimeStats {
  return {
    feeds: 0,
    pets: 0,
    baths: 0,
    sleeps: 0,
    minigames: 0,
    bestScore: 0,
    purchases: 0,
    coinsEarned: 0,
    coinsSpent: 0,
  };
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  reward: number;
  metric: keyof LifetimeStats;
  goal: number;
}

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  { id: 'primer-bocado', name: 'Primer bocado', description: 'Alimenta a Any por primera vez', reward: 5, metric: 'feeds', goal: 1 },
  { id: 'buen-apetito', name: 'Buen apetito', description: 'Aliméntala 20 veces', reward: 15, metric: 'feeds', goal: 20 },
  { id: 'manos-limpias', name: 'Manos limpias', description: 'Báñala 5 veces', reward: 15, metric: 'baths', goal: 5 },
  { id: 'apapacho', name: 'Apapacho', description: 'Acaríciala 30 veces', reward: 10, metric: 'pets', goal: 30 },
  { id: 'dormilona', name: 'Dormilona', description: 'Ponla a dormir 10 veces', reward: 10, metric: 'sleeps', goal: 10 },
  { id: 'jugadora', name: 'Jugadora', description: 'Juega 5 partidas de Atrapa', reward: 10, metric: 'minigames', goal: 5 },
  { id: 'punteria', name: 'Puntería', description: 'Haz 25 puntos en una partida', reward: 20, metric: 'bestScore', goal: 25 },
  { id: 'compradora', name: 'Compradora', description: 'Compra tu primer artículo', reward: 10, metric: 'purchases', goal: 1 },
];

export const ACHIEVEMENT_BY_ID: Map<string, AchievementDef> = new Map(ACHIEVEMENT_DEFS.map((item) => [item.id, item]));
