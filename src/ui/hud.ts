import { on } from '../core/events';
import { getState } from '../core/state';
import { openAtrapa } from './atrapa';
import { openMissions } from './missions';
import { openShop } from './shop';
import { showToast } from './toast';

const COIN_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.4"/><path d="M12 7.6l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z"/></svg>';
const SHOP_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.6 8.4h12.8l1 11.2H4.6z"/><path d="M9 8.4a3 3 0 0 1 6 0"/><path d="M9.4 12.2h5.2"/></svg>';
const PLAY_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.4" y="7.2" width="17.2" height="9.6" rx="4.4"/><path d="M8 12h2.8M9.4 10.6v2.8"/><circle cx="15.2" cy="11.1" r=".9" fill="currentColor" stroke="none"/><circle cx="17" cy="13" r=".9" fill="currentColor" stroke="none"/></svg>';
const TASK_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.4 4.4h11.2v15.2H6.4z"/><path d="m9.2 9.4 1.5 1.5 2.6-2.8M9.2 14.6l1.5 1.5 2.6-2.8M15 9.6h.6M15 14.8h.6"/></svg>';

let root: HTMLDivElement | null = null;
let balance: HTMLSpanElement | null = null;
let open = false;

function setOpen(next: boolean): void {
  if (!root) return;
  open = next;
  root.classList.toggle('is-open', open);
  const toggle = root.querySelector<HTMLButtonElement>('.hud__fab');
  toggle?.setAttribute('aria-expanded', String(open));
}

function paintBalance(): void {
  if (balance) balance.textContent = String(getState().coins);
}

function menuButton(icon: string, label: string, onClick: () => void): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'hud__item';
  button.innerHTML = `<span class="hud__item-icon">${icon}</span><span class="hud__item-label">${label}</span>`;
  button.addEventListener('click', () => {
    setOpen(false);
    onClick();
  });
  return button;
}

export function mountHud(): void {
  if (root) return;
  const app = document.getElementById('app') ?? document.body;
  root = document.createElement('div');
  root.className = 'hud';

  const menu = document.createElement('div');
  menu.className = 'hud__menu';
  menu.append(
    menuButton(SHOP_ICON, 'Tienda', () => openShop()),
    menuButton(PLAY_ICON, 'Jugar', () => openAtrapa()),
    menuButton(TASK_ICON, 'Misiones', () => openMissions()),
  );

  const fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'hud__fab';
  fab.setAttribute('aria-label', 'Monedas y actividades');
  fab.setAttribute('aria-expanded', 'false');
  fab.innerHTML = `<span class="hud__coin">${COIN_ICON}</span><span class="hud__balance">0</span>`;
  fab.addEventListener('click', (event) => {
    event.stopPropagation();
    setOpen(!open);
  });

  root.append(menu, fab);
  app.append(root);

  balance = fab.querySelector<HTMLSpanElement>('.hud__balance');
  paintBalance();

  on('coins:changed', () => {
    paintBalance();
    fab.classList.remove('is-pulse');
    void fab.offsetWidth;
    fab.classList.add('is-pulse');
  });

  on('reward:granted', (payload) => {
    showToast(`+${payload.coins} · ${payload.label}`, 'coin');
  });

  on('achievement:unlocked', (def) => {
    showToast(`Logro: ${def.name} · +${def.reward}`, 'achievement');
  });

  document.addEventListener('pointerdown', (event) => {
    if (!open || !root) return;
    const target = event.target as Node | null;
    if (target && root.contains(target)) return;
    setOpen(false);
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && open) setOpen(false);
  });
}
