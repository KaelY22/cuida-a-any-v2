import { STATS, type StatId, type Stats } from '../content/stats';
import { on } from '../core/events';
import { getState } from '../core/state';
import { createSheet, type Sheet } from './sheet';

let statsSheet: Sheet | null = null;

function showStats(sheet: Sheet): void {
  paintStats();
  sheet.open();
}

let paintStats: () => void = () => {};

export function openStatsPanel(): void {
  if (!statsSheet || statsSheet.isOpen()) return;
  showStats(statsSheet);
}

export function toggleStatsPanel(): void {
  if (!statsSheet) return;
  if (statsSheet.isOpen()) statsSheet.close();
  else showStats(statsSheet);
}

export function mountStatsPanel(): void {
  const sheet = createSheet({ title: 'Cómo está Any', className: 'sheet--stats' });
  const rows = new Map<StatId, { row: HTMLElement; fill: HTMLElement; value: HTMLElement }>();

  for (const stat of STATS) {
    const row = document.createElement('div');
    row.className = `stat-row${stat.detached ? ' stat-row--detached' : ''}`;
    row.style.setProperty('--c', stat.color);
    row.innerHTML = `
      <span class="stat-row__icon">${stat.icon}</span>
      <div class="stat-row__main">
        <div class="stat-row__top">
          <span class="stat-row__name">${stat.name}</span>
          <span class="stat-row__value">0</span>
        </div>
        <div class="stat-row__bar"><div class="stat-row__fill"></div></div>
        <div class="stat-row__hint">${stat.hint}</div>
      </div>`;
    const fill = row.querySelector<HTMLElement>('.stat-row__fill');
    const value = row.querySelector<HTMLElement>('.stat-row__value');
    if (fill && value) rows.set(stat.id, { row, fill, value });
    sheet.body.append(row);
  }

  const paint = (stats: Stats): void => {
    for (const [id, row] of rows) {
      const value = stats[id];
      row.fill.style.width = `${value}%`;
      row.value.textContent = String(Math.round(value));
      row.row.classList.toggle('is-low', value < 30);
    }
  };

  paint(getState().stats);
  on('stats:changed', (stats) => {
    if (sheet.isOpen()) paint(stats);
  });

  statsSheet = sheet;
  paintStats = () => paint(getState().stats);
}
