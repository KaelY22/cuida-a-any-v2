import type { PhaseStyle } from './lighting';
import type { ShellSpec } from './shells';
import { ROOM_ART } from './presets';

export function drawFloorFurniture(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  ROOM_ART[spec.id]?.floor(ctx, spec.camera, style);
}

export function drawFurniture(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  ROOM_ART[spec.id]?.furniture(ctx, spec, style);
}

export function drawForeground(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  ROOM_ART[spec.id]?.foreground?.(ctx, spec, style);
}
