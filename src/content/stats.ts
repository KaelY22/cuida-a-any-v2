export type StatId = 'hambre' | 'sed' | 'felicidad' | 'sueno' | 'limpieza' | 'salud';

export type Stats = Record<StatId, number>;

export const STAT_IDS: StatId[] = ['hambre', 'sed', 'felicidad', 'sueno', 'limpieza', 'salud'];

export const INITIAL_STATS: Stats = {
  hambre: 40,
  sed: 40,
  felicidad: 90,
  sueno: 80,
  limpieza: 100,
  salud: 100,
};

const icon = (body: string): string =>
  `<svg viewBox="0 0 32 32" aria-hidden="true"><g stroke="var(--ink-hard)" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;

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
    color: '#f0862f',
    hint: 'Dale de comer del plato en la cocina.',
    icon: icon(
      '<path d="M16 10.9c1.9-1.7 5-2.3 7.7-1 3.3 1.6 4.3 6.3 3 10.5-1.1 3.4-3.7 7-6.6 7-1.5 0-2.5-.7-4.1-.7s-2.6.7-4.1.7c-2.9 0-5.5-3.6-6.6-7-1.3-4.2-.3-8.9 3-10.5 2.7-1.3 5.8-.7 7.7 1Z" fill="#f0862f"/>' +
        '<path d="M16 10.6c0-2.3 1-4 3-5" fill="none" stroke-width="2"/>' +
        '<path d="M19.2 6.4c1.8-1.2 4-.9 5 .1-1.2 1.8-3.5 2.1-5-.1Z" fill="#2bbf74" stroke-width="1.4"/>' +
        '<path d="M10 13.9c.5-1.6 1.8-2.7 3.4-2.9" fill="none" stroke="var(--ink-inverse)" stroke-width="1.9"/>' +
        '<path d="M20.6 25.4c2.5-1.2 4.2-4 4.5-7.3" fill="none" stroke="#c2641c" stroke-width="1.8"/>',
    ),
  },
  {
    id: 'sed',
    name: 'Sed',
    color: '#2f9fe6',
    hint: 'Agua y bebidas frías la refrescan.',
    icon: icon(
      '<path d="M16 3.8c4.3 5 8.4 9.2 8.4 14.3a8.4 8.4 0 0 1-16.8 0c0-5.1 4.1-9.3 8.4-14.3Z" fill="#2f9fe6"/>' +
        '<path d="M11.5 16.4c.4-1.8 1.3-3.4 2.6-4.8" fill="none" stroke="var(--ink-inverse)" stroke-width="2"/>' +
        '<circle cx="20.4" cy="15.6" r="1.1" fill="var(--ink-inverse)" stroke="none"/>' +
        '<path d="M21.6 22.1a6 6 0 0 1-9.7 2.5c2.6.1 5.4-.7 8-3.6Z" fill="#1f7fbf" stroke="none"/>' +
        '<path d="M24.6 10.2c1.6.9 2.3 2.4 2 4" fill="none" stroke="#2f9fe6" stroke-width="1.8"/>' +
        '<circle cx="26.8" cy="16" r="1.5" fill="#2f9fe6" stroke-width="1.1"/>',
    ),
  },
  {
    id: 'felicidad',
    name: 'Felicidad',
    color: '#e85f9a',
    hint: 'Acaríciala en la sala y dale gustos.',
    icon: icon(
      '<circle cx="16" cy="16.6" r="11.2" fill="#e85f9a"/>' +
        '<path d="M8.1 12.6a9 9 0 0 1 4.8-4.5" fill="none" stroke="var(--ink-inverse)" stroke-width="1.9"/>' +
        '<path d="M9.6 14.6c1.1-2 3.1-2 4.2 0" fill="none" stroke-width="1.9"/>' +
        '<path d="M18.2 14.6c1.1-2 3.1-2 4.2 0" fill="none" stroke-width="1.9"/>' +
        '<ellipse cx="9.2" cy="18.8" rx="1.9" ry="1.2" fill="#f7a3c4" stroke="none"/>' +
        '<ellipse cx="22.8" cy="18.8" rx="1.9" ry="1.2" fill="#f7a3c4" stroke="none"/>' +
        '<path d="M12.2 19.4c.8 2.5 2.1 3.7 3.8 3.7s3-1.2 3.8-3.7Z" fill="#561f3d" stroke-width="1.5"/>' +
        '<ellipse cx="16" cy="21.8" rx="1.7" ry=".85" fill="#f78fbb" stroke="none"/>' +
        '<path d="M26.4 4.6l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9Z" fill="var(--ice)" stroke-width="1.1"/>',
    ),
  },
  {
    id: 'sueno',
    name: 'Sueño',
    color: '#7d66e0',
    hint: 'Déjala dormir en la cama de su cuarto.',
    icon: icon(
      '<path d="M15.4 4.2a8 8 0 0 0 12.4 12.4A12 12 0 1 1 15.4 4.2Z" fill="#7d66e0"/>' +
        '<path d="M7.4 14.6a10.4 10.4 0 0 0 1.6 11.9 12.6 12.6 0 0 1-1.6-11.9Z" fill="#5b45b8" stroke="none"/>' +
        '<path d="M9.4 11.2a10 10 0 0 1 4.4-4.6" fill="none" stroke="var(--ink-inverse)" stroke-width="1.9"/>' +
        '<path d="M10 16.4c.8-1 1.9-1 2.7 0" fill="none" stroke-width="1.5"/>' +
        '<path d="M12 22c1 .9 2.2.9 3.2 0" fill="none" stroke-width="1.5" stroke="var(--ink-inverse)"/>' +
        '<path d="M25.6 4.2l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9Z" fill="var(--ice)" stroke-width="1.1"/>' +
        '<path d="M28.6 12.4l.5 1.1 1.1.5-1.1.5-.5 1.1-.5-1.1-1.1-.5 1.1-.5Z" fill="var(--ice)" stroke-width=".9"/>',
    ),
  },
  {
    id: 'limpieza',
    name: 'Limpieza',
    color: '#1fb3a3',
    hint: 'Enjabónala y enjuágala en el baño.',
    icon: icon(
      '<rect x="5.2" y="16.4" width="21.6" height="10.4" rx="4.4" fill="#1fb3a3"/>' +
        '<path d="M5.2 20.6c3.4-1.9 7-2.5 10.8-2s7.4 1.8 10.8 2" fill="none" stroke="#128a80" stroke-width="1.8"/>' +
        '<path d="M8.4 18.8c2.7-1.2 5.4-1.5 8-1.2" fill="none" stroke="var(--ink-inverse)" stroke-width="1.8"/>' +
        '<circle cx="10.2" cy="10.2" r="4.2" fill="var(--frost-hi)"/>' +
        '<path d="M7.2 8.6a2.6 2.6 0 0 1 2.3-1.4" fill="none" stroke="var(--ink-inverse)" stroke-width="1.5"/>' +
        '<circle cx="19.4" cy="8.4" r="3" fill="var(--frost-mid)"/>' +
        '<circle cx="25.2" cy="11.8" r="2" fill="var(--frost-mid)"/>' +
        '<circle cx="16.6" cy="24" r="1.2" fill="#128a80" stroke="none"/>',
    ),
  },
  {
    id: 'salud',
    name: 'Salud',
    color: '#2bbf74',
    hint: 'Se cuida comiendo, bebiendo y con medicina.',
    detached: true,
    icon: icon(
      '<path d="M16 27S5 19.3 5 11.9A5.9 5.9 0 0 1 16 8a5.9 5.9 0 0 1 11 3.9C27 19.3 16 27 16 27Z" fill="#2bbf74"/>' +
        '<path d="M8.2 16.2h3.9l1.9-3.8 3.3 7.6 1.9-3.8h4.6" fill="none" stroke="var(--ink-inverse)" stroke-width="2.2"/>' +
        '<path d="M9.6 10.9a4 4 0 0 1 2.4-2.1" fill="none" stroke="var(--ink-inverse)" stroke-width="1.8"/>',
    ),
  },
];

