import { emit } from '../core/events';
import { getState, setAsleep } from '../core/state';
import { isAtrapaOpen } from './atrapa';
import { isPantryOpen, togglePantry } from './pantry';
import { neighborRoom } from './roomNav';
import { toggleStatsPanel } from './statsPanel';

function anySheetOpen(): boolean {
  return document.querySelector('.sheet.is-open') !== null;
}

function blockedByOverlay(): boolean {
  if (isAtrapaOpen()) return true;
  if (document.querySelector('.onboarding')) return true;
  const lock = document.querySelector('.tab-lock');
  return lock instanceof HTMLElement && !lock.hidden;
}

export function mountShortcuts(): void {
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (document.documentElement.classList.contains('is-transitioning')) return;
    if (blockedByOverlay()) return;
    const target = event.target as HTMLElement | null;
    if (target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;
    const key = event.key.toLowerCase();
    if (key === 'e') {
      event.preventDefault();
      toggleStatsPanel();
      return;
    }
    if (key === 'r') {
      if (getState().roomId === 'cocina' && (!anySheetOpen() || isPantryOpen())) {
        event.preventDefault();
        togglePantry();
      }
      return;
    }
    if (anySheetOpen()) return;
    if (key === 'arrowleft' || key === 'a') {
      event.preventDefault();
      emit('room:go', neighborRoom(getState().roomId, -1));
    } else if (key === 'arrowright' || key === 'd') {
      event.preventDefault();
      emit('room:go', neighborRoom(getState().roomId, 1));
    } else if (key === 's' && getState().roomId === 'habitacion') {
      event.preventDefault();
      setAsleep(!getState().asleep);
    }
  });
}
