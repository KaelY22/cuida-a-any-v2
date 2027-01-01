import type { BackdropPhase, PhaseStyle } from './lighting';
import { drawShell } from './shell';
import { drawFloorFurniture, drawFurniture, drawForeground } from './furniture';
import { drawFloorReflection, drawSunPatch, drawWindowHalo, drawLamp, drawCoveGlow, drawVignette, drawGrain } from './lights';
import { drawWindow } from './window';
import { ROOM_ART } from './presets';
import { WORLD_H, WORLD_W } from './projection';
import type { ShellSpec } from './shells';
import { themeStyle } from './themes';

function paintBackdrop(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  ctx.clearRect(0, 0, WORLD_W, WORLD_H);
  drawShell(ctx, spec, style);
  ROOM_ART[spec.id]?.shellDecor(ctx, spec, style);
  drawFloorFurniture(ctx, spec, style);
  drawFloorReflection(ctx, spec, style);
  drawSunPatch(ctx, spec, style);
  drawWindowHalo(ctx, spec, style);
  drawWindow(ctx, spec, style);
  drawFurniture(ctx, spec, style);
  drawLamp(ctx, spec, style);
  drawCoveGlow(ctx, spec, style);
  drawVignette(ctx, style);
  drawGrain(ctx, style);
}

export function renderBackdrop(
  ctx: CanvasRenderingContext2D,
  spec: ShellSpec,
  phase: BackdropPhase,
  themeId?: string | null,
): void {
  paintBackdrop(ctx, spec, themeStyle(themeId, phase));
}

export function renderForeground(
  ctx: CanvasRenderingContext2D,
  spec: ShellSpec,
  phase: BackdropPhase,
  themeId?: string | null,
): void {
  drawForeground(ctx, spec, themeStyle(themeId, phase));
}
