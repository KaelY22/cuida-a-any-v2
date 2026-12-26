import { ROOM_ORDER, ROOMS, type RoomId } from '../content/rooms';
import { emit, on } from '../core/events';
import { getState } from '../core/state';

function step(from: RoomId, delta: number): RoomId {
  const index = ROOM_ORDER.indexOf(from);
  const next = ROOM_ORDER[(index + delta + ROOM_ORDER.length) % ROOM_ORDER.length];
  return next ?? from;
}

export function createRoomNav(): HTMLElement {
  const nav = document.createElement('div');
  nav.className = 'room-nav';

  const prev = document.createElement('button');
  prev.type = 'button';
  prev.className = 'room-nav__btn';
  prev.setAttribute('aria-label', 'Cuarto anterior');
  prev.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.8 5.4 7.2 12l6.6 6.6"/></svg>';

  const label = document.createElement('span');
  label.className = 'room-nav__label';

  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'room-nav__btn';
  next.setAttribute('aria-label', 'Cuarto siguiente');
  next.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.2 5.4 16.8 12l-6.6 6.6"/></svg>';

  const paint = (id: RoomId): void => {
    label.textContent = ROOMS[id].name;
    nav.dataset.room = id;
  };

  paint(getState().roomId);
  prev.addEventListener('click', () => emit('room:go', step(getState().roomId, -1)));
  next.addEventListener('click', () => emit('room:go', step(getState().roomId, 1)));
  on('room:go', paint);

  nav.append(prev, label, next);
  return nav;
}
