import { emit } from '../core/events';
import { getState, setAsleep } from '../core/state';
import { togglePantry } from './pantry';
import { neighborRoom } from './roomNav';
import { toggleStatsPanel } from './statsPanel';

function anySheetOpen(): boolean {
  return document.querySelector('.sheet.is-open') !== null;
}

export function mountShortcuts(): void {
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (document.documentElement.classList.contains('is-transitioning')) return;
    const target = event.target as HTMLElement | null;
    if (target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;
    const key = event.key.toLowerCase();
    if (key === 'e') {
      event.preventDefault();
      toggleStatsPanel();
      return;
    }
    if (key === 'r') {
      if (getState().roomId === 'cocina') {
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
