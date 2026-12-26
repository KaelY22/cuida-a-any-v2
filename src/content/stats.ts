export type StatId = 'hambre' | 'sed' | 'felicidad' | 'sueno' | 'salud';

export type Stats = Record<StatId, number>;

export const STAT_IDS: StatId[] = ['hambre', 'sed', 'felicidad', 'sueno', 'salud'];

export const INITIAL_STATS: Stats = {
  hambre: 40,
  sed: 40,
  felicidad: 90,
  sueno: 80,
  salud: 100,
};

const icon = (body: string): string =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export interface StatDef {
  id: StatId;
  name: string;
  color: string;
  icon: string;
  hint: string;
  detached?: boolean;
}

export const STATS: StatDef[] = [
  {
    id: 'hambre',
    name: 'Hambre',
    color: '#c98a3f',
    hint: 'Dale de comer del plato en la cocina.',
    icon: icon(
      '<path d="M12 7.2c-1.5-1.6-5-1.2-5.9 1.8-1 3 .7 8.6 3.4 10.2.9.5 1.6.4 2.5.4s1.6.1 2.5-.4c2.7-1.6 4.4-7.2 3.4-10.2C17 6 13.5 5.6 12 7.2Z"/><path d="M12 7.2c0-2 .8-3.3 2.6-4.2"/>',
    ),
  },
  {
    id: 'sed',
    name: 'Sed',
    color: '#7199b0',
    hint: 'Agua y bebidas frías la refrescan.',
    icon: icon('<path d="M12 3.4c3 3.6 5.6 6.7 5.6 10a5.6 5.6 0 0 1-11.2 0c0-3.3 2.6-6.4 5.6-10Z"/>'),
  },
  {
    id: 'felicidad',
    name: 'Felicidad',
    color: '#cf8796',
    hint: 'Acaríciala en la sala y dale gustos.',
    icon: icon(
      '<circle cx="12" cy="12" r="8.6"/><path d="M8.4 14.2c1 1.3 2.2 1.9 3.6 1.9s2.6-.6 3.6-1.9"/><path d="M9 9.8h.01"/><path d="M15 9.8h.01"/>',
    ),
  },
  {
    id: 'sueno',
    name: 'Sueño',
    color: '#8a7cc0',
    hint: 'Déjala dormir en la cama de su cuarto.',
    icon: icon('<path d="M20 14.3A8.6 8.6 0 0 1 9.7 4a8.6 8.6 0 1 0 10.3 10.3Z"/>'),
  },
  {
    id: 'salud',
    name: 'Salud',
    color: '#7d8254',
    hint: 'Se cuida comiendo, bebiendo y con medicina.',
    detached: true,
    icon: icon(
      '<path d="M12 20.3 5 13.2a4.6 4.6 0 0 1 0-6.6 4.6 4.6 0 0 1 6.6 0l.4.4.4-.4a4.6 4.6 0 0 1 6.6 0 4.6 4.6 0 0 1 0 6.6Z"/>',
    ),
  },
];

export const STATS_BY_ID: Record<StatId, StatDef> = Object.fromEntries(
  STATS.map((stat) => [stat.id, stat]),
) as Record<StatId, StatDef>;
