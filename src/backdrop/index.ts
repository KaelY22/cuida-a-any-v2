import { renderBackdrop } from './render';
import { ROOM_SHELLS } from './shells';
import type { BackdropPhase } from './lighting';
import { ROOM_ORDER, type RoomId } from '../content/rooms';

export { renderBackdrop, ROOM_SHELLS };
export type { BackdropPhase };

export function drawBackdrop(canvas: HTMLCanvasElement, roomId: RoomId, phase: BackdropPhase): void {
  const spec = ROOM_SHELLS[roomId];
  const ctx = canvas.getContext('2d');
  if (!spec || !ctx) return;
  if (canvas.width !== 2560) canvas.width = 2560;
  if (canvas.height !== 1440) canvas.height = 1440;
  renderBackdrop(ctx, spec, phase);
}

export { ROOM_ORDER };
