import { STATS, type StatId, type Stats } from '../content/stats';
import { on } from '../core/events';
import { getState } from '../core/state';
import { createRoomNav } from './roomNav';
import { openStatsPanel } from './statsPanel';

const RADIUS = 20.5;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function mountTopbar(): void {
  const app = document.getElementById('app');
  if (!app) return;

  const bar = document.createElement('header');
  bar.className = 'topbar';

  const statsButton = document.createElement('button');
  statsButton.type = 'button';
  statsButton.className = 'topbar__stats';
  statsButton.setAttribute('aria-label', 'Cómo está Any');

  const gauges = new Map<StatId, { gauge: HTMLElement; fill: SVGCircleElement }>();
  for (const stat of STATS) {
    const gauge = document.createElement('span');
    gauge.className = 'gauge';
    gauge.style.setProperty('--c', stat.color);
    gauge.title = stat.name;
    gauge.innerHTML = `
      <svg class="gauge__ring" viewBox="0 0 48 48" aria-hidden="true">
        <circle class="gauge__track" cx="24" cy="24" r="${RADIUS}"></circle>
        <circle class="gauge__fill" cx="24" cy="24" r="${RADIUS}" stroke-dasharray="${CIRCUMFERENCE}"></circle>
      </svg>
      <span class="gauge__icon">${stat.icon}</span>`;
    const fill = gauge.querySelector<SVGCircleElement>('.gauge__fill');
    if (fill) gauges.set(stat.id, { gauge, fill });
    statsButton.append(gauge);
  }
  statsButton.addEventListener('click', () => openStatsPanel());

  const paint = (stats: Stats): void => {
    for (const [id, { gauge, fill }] of gauges) {
      const value = stats[id];
      fill.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - value / 100));
      gauge.classList.toggle('is-low', value < 30);
    }
  };
  paint(getState().stats);
  on('stats:changed', paint);

  bar.append(statsButton, createRoomNav());
  app.append(bar);
}
