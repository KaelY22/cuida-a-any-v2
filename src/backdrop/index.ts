import { renderBackdrop } from './render';
import { SALA_SHELL, type ShellSpec } from './shells';
import type { BackdropPhase } from './lighting';

export { renderBackdrop };
export type { BackdropPhase };

export const SHELLS: Record<string, ShellSpec> = {
  sala: SALA_SHELL,
};

export function drawBackdrop(canvas: HTMLCanvasElement, roomId: string, phase: BackdropPhase): void {
  const spec = SHELLS[roomId];
  const ctx = canvas.getContext('2d');
  if (!spec || !ctx) return;
  if (canvas.width !== 2560) canvas.width = 2560;
  if (canvas.height !== 1440) canvas.height = 1440;
  renderBackdrop(ctx, spec, phase);
}
