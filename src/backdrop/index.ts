import { renderBackdrop, renderForeground } from './render';
import { ROOM_SHELLS } from './shells';
import type { BackdropPhase } from './lighting';
import { ROOM_ORDER, type RoomId } from '../content/rooms';
import { ROOM_ART } from './presets';

export { renderBackdrop, renderForeground, ROOM_SHELLS, ROOM_ART };
export type { BackdropPhase };

function ensureSize(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  if (canvas.width !== 2560) canvas.width = 2560;
  if (canvas.height !== 1440) canvas.height = 1440;
  return ctx;
}

export function drawBackdrop(canvas: HTMLCanvasElement, roomId: RoomId, phase: BackdropPhase): void {
  const spec = ROOM_SHELLS[roomId];
  const ctx = ensureSize(canvas);
  if (!spec || !ctx) return;
  renderBackdrop(ctx, spec, phase);
}

export function drawForeground(canvas: HTMLCanvasElement, roomId: RoomId, phase: BackdropPhase): void {
  const spec = ROOM_SHELLS[roomId];
  const ctx = canvas.getContext('2d');
  if (!spec || !ctx || !ROOM_ART[roomId]?.foreground) return;
  renderForeground(ctx, spec, phase);
}

export function hasForeground(roomId: RoomId): boolean {
  return Boolean(ROOM_ART[roomId]?.foreground);
}

export { ROOM_ORDER };
