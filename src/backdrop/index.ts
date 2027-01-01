import { renderBackdrop, renderForeground } from './render';
import { ROOM_SHELLS } from './shells';
import type { BackdropPhase } from './lighting';
import type { RoomId } from '../content/rooms';
import { WORLD } from '../content/theme';
import { ROOM_ART } from './presets';

export type { BackdropPhase };

function ensureSize(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  if (canvas.width !== WORLD.width) canvas.width = WORLD.width;
  if (canvas.height !== WORLD.height) canvas.height = WORLD.height;
  return ctx;
}

export function drawBackdrop(
  canvas: HTMLCanvasElement,
  roomId: RoomId,
  phase: BackdropPhase,
  themeId?: string | null,
): void {
  const spec = ROOM_SHELLS[roomId];
  const ctx = ensureSize(canvas);
  if (!spec || !ctx) return;
  renderBackdrop(ctx, spec, phase, themeId);
}

export function drawForeground(
  canvas: HTMLCanvasElement,
  roomId: RoomId,
  phase: BackdropPhase,
  themeId?: string | null,
): void {
  const spec = ROOM_SHELLS[roomId];
  const ctx = canvas.getContext('2d');
  if (!spec || !ctx || !ROOM_ART[roomId]?.foreground) return;
  renderForeground(ctx, spec, phase, themeId);
}

export function hasForeground(roomId: RoomId): boolean {
  return Boolean(ROOM_ART[roomId]?.foreground);
}
