import { drawCoveGlow, drawFloorReflection, drawGrain, drawLamp, drawSunPatch, drawVignette, drawWindowHalo } from './lights';
import { drawFloorFurniture, drawFurniture } from './furniture';
import { STYLES, type BackdropPhase } from './lighting';
import { drawShell } from './shell';
import type { ShellSpec } from './shells';
import { drawWindow } from './window';

export function renderBackdrop(ctx: CanvasRenderingContext2D, spec: ShellSpec, phase: BackdropPhase): void {
  const style = STYLES[phase];
  ctx.save();
  ctx.clearRect(0, 0, 2560, 1440);
  drawShell(ctx, spec, style);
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
  ctx.restore();
}
