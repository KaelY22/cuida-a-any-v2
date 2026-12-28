import { tinted, withAlpha } from './color';
import type { PhaseStyle } from './lighting';
import { projectX, projectY, type Camera } from './projection';

export const PAL = {
  fabric: '#f3ebdd',
  fabricLight: '#fff9ef',
  fabricShade: '#dfd1bc',
  pillow: '#eec09a',
  pillowLight: '#f8d8b8',
  pillowShade: '#cd9a72',
  sage: '#c9d3bb',
  sageLight: '#dfe6d3',
  sageShade: '#9fae90',
  knit: '#ece1cf',
  knitLight: '#f8f1e4',
  knitShade: '#cbb9a1',
  oak: '#d9be97',
  oakLight: '#f3e4cb',
  oakDark: '#b4946c',
  oakDeep: '#8c7052',
  rug: '#f1e9dd',
  rugFar: '#faf5ec',
  rugEdge: '#ddb69f',
  rugSage: '#c2ccb5',
  paper: '#fbf6ec',
  ceramic: '#f7f2e9',
  ceramicShade: '#d9cdba',
  screen: '#363d44',
  screenHi: '#4c555d',
  bezel: '#3a3632',
  soil: '#6b5646',
  stem: '#8d7458',
  leafA: '#93ab8d',
  leafB: '#74906f',
  leafC: '#b0c4a6',
  shadow: '#3a2c20',
};

export const OUT = 3.2;
export const OUT_S = 2.2;

export type Pt = [number, number];

export function c(hex: string, style: PhaseStyle, alpha = 1): string {
  const base = tinted(hex, style.tint);
  return alpha >= 1 ? base : withAlpha(base, alpha);
}

export function ln(style: PhaseStyle, alpha = 0.9): string {
  return withAlpha(style.interior.outline, alpha);
}

export function P(cam: Camera, x: number, y: number, z: number): Pt {
  return [projectX(cam, x, z), projectY(cam, y, z)];
}

export function polyPath(ctx: CanvasRenderingContext2D, pts: Pt[]): void {
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    if (i === 0) ctx.moveTo(p[0], p[1]);
    else ctx.lineTo(p[0], p[1]);
  }
  ctx.closePath();
}

export function roundedPath(ctx: CanvasRenderingContext2D, pts: Pt[], r: number): void {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n]!;
    const cur = pts[i]!;
    const next = pts[(i + 1) % n]!;
    const d1 = Math.hypot(prev[0] - cur[0], prev[1] - cur[1]) || 1;
    const d2 = Math.hypot(next[0] - cur[0], next[1] - cur[1]) || 1;
    const r1 = Math.min(r, d1 / 2);
    const r2 = Math.min(r, d2 / 2);
    const ax = cur[0] + ((prev[0] - cur[0]) * r1) / d1;
    const ay = cur[1] + ((prev[1] - cur[1]) * r1) / d1;
    const bx = cur[0] + ((next[0] - cur[0]) * r2) / d2;
    const by = cur[1] + ((next[1] - cur[1]) * r2) / d2;
    if (i === 0) ctx.moveTo(ax, ay);
    else ctx.lineTo(ax, ay);
    ctx.quadraticCurveTo(cur[0], cur[1], bx, by);
  }
  ctx.closePath();
}


export function paint(ctx: CanvasRenderingContext2D, fill: string | CanvasGradient, stroke?: string, lw = OUT): void {
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

export function drawPoly(ctx: CanvasRenderingContext2D, pts: Pt[], fill: string | CanvasGradient, stroke?: string, lw = OUT): void {
  ctx.beginPath();
  polyPath(ctx, pts);
  paint(ctx, fill, stroke, lw);
}

export function drawRounded(ctx: CanvasRenderingContext2D, pts: Pt[], fill: string | CanvasGradient, stroke: string | undefined, lw: number, r: number): void {
  ctx.beginPath();
  roundedPath(ctx, pts, r);
  paint(ctx, fill, stroke, lw);
}


export function line(ctx: CanvasRenderingContext2D, a: Pt, b: Pt, stroke: string, lw: number): void {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.stroke();
}

export function curvePath(ctx: CanvasRenderingContext2D, a: Pt, ctrl: Pt, b: Pt): void {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.quadraticCurveTo(ctrl[0], ctrl[1], b[0], b[1]);
}

export function stemCurve(ctx: CanvasRenderingContext2D, style: PhaseStyle, a: Pt, ctrl: Pt, b: Pt, lw: number, hex: string): void {
  curvePath(ctx, a, ctrl, b);
  ctx.strokeStyle = ln(style, 0.85);
  ctx.lineWidth = lw + 3.2;
  ctx.lineCap = 'round';
  ctx.stroke();
  curvePath(ctx, a, ctrl, b);
  ctx.strokeStyle = c(hex, style);
  ctx.lineWidth = lw;
  ctx.stroke();
}

export function floorShadow(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, x: number, z: number, rx: number, rz: number, alpha = 0.16): void {
  const sx = projectX(cam, x, z);
  const sy = projectY(cam, 0, z);
  const rxPx = (cam.focal * rx) / z;
  const ryPx = (cam.focal * rz * cam.eyeY) / (z * z);
  if (rxPx <= 0 || ryPx <= 0) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(1, ryPx / rxPx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rxPx);
  g.addColorStop(0, c(PAL.shadow, style, alpha));
  g.addColorStop(0.55, c(PAL.shadow, style, alpha * 0.72));
  g.addColorStop(1, c(PAL.shadow, style, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rxPx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}


export interface Box3 {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
  z1: number;
  z2: number;
}

export interface FaceCols {
  front: string;
  top: string;
  side: string;
}

export function visibleSideX(b: Box3): number {
  const cx = (b.x1 + b.x2) / 2;
  return cx < 0 ? b.x2 : b.x1;
}

export function boxFaces(cam: Camera, b: Box3): { front: Pt[]; top: Pt[]; side: Pt[] } {
  const front: Pt[] = [
    P(cam, b.x1, b.y1, b.z1),
    P(cam, b.x2, b.y1, b.z1),
    P(cam, b.x2, b.y2, b.z1),
    P(cam, b.x1, b.y2, b.z1),
  ];
  const top: Pt[] = [
    P(cam, b.x1, b.y2, b.z1),
    P(cam, b.x2, b.y2, b.z1),
    P(cam, b.x2, b.y2, b.z2),
    P(cam, b.x1, b.y2, b.z2),
  ];
  const sx = visibleSideX(b);
  const side: Pt[] = [
    P(cam, sx, b.y1, b.z1),
    P(cam, sx, b.y2, b.z1),
    P(cam, sx, b.y2, b.z2),
    P(cam, sx, b.y1, b.z2),
  ];
  return { front, top, side };
}

export function box3(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, b: Box3, cols: FaceCols, r = 0, lw = OUT): void {
  const f = boxFaces(cam, b);
  const stroke = ln(style);
  const faces: Array<[Pt[], string]> = [
    [f.side, cols.side],
    [f.top, cols.top],
    [f.front, cols.front],
  ];
  for (const [pts, hex] of faces) {
    if (r > 0) drawRounded(ctx, pts, c(hex, style), stroke, lw, r);
    else drawPoly(ctx, pts, c(hex, style), stroke, lw);
  }
}

export interface CylSpec {
  x: number;
  z: number;
  rTop: number;
  rBot: number;
  yTop: number;
  yBot: number;
  top: string;
  side: string;
  lw?: number;
}

export function cyl(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, o: CylSpec): void {
  const lw = o.lw ?? OUT;
  const tx = projectX(cam, o.x, o.z);
  const ty = projectY(cam, o.yTop, o.z);
  const by = projectY(cam, o.yBot, o.z);
  const rxT = (cam.focal * o.rTop) / o.z;
  const ryT = Math.max(1, (rxT * (cam.eyeY - o.yTop)) / o.z);
  const rxB = (cam.focal * o.rBot) / o.z;
  const ryB = Math.max(1, (rxB * (cam.eyeY - o.yBot)) / o.z);
  const stroke = ln(style);
  ctx.beginPath();
  ctx.moveTo(tx - rxT, ty);
  ctx.lineTo(tx - rxB, by);
  ctx.ellipse(tx, by, rxB, ryB, 0, Math.PI, 0, true);
  ctx.lineTo(tx + rxT, ty);
  ctx.ellipse(tx, ty, rxT, ryT, 0, 0, Math.PI, false);
  ctx.closePath();
  ctx.fillStyle = c(o.side, style);
  ctx.fill();
  const shade = ctx.createLinearGradient(tx - rxT, 0, tx + rxT, 0);
  shade.addColorStop(0, c(PAL.shadow, style, 0.3));
  shade.addColorStop(0.32, c(PAL.shadow, style, 0));
  shade.addColorStop(0.62, c(PAL.paper, style, 0.22));
  shade.addColorStop(0.8, c(PAL.shadow, style, 0));
  shade.addColorStop(1, c(PAL.shadow, style, 0.2));
  ctx.fillStyle = shade;
  ctx.fill();
  const depth = ctx.createLinearGradient(0, ty, 0, by + ryB);
  depth.addColorStop(0, c(PAL.shadow, style, 0));
  depth.addColorStop(1, c(PAL.shadow, style, 0.14));
  ctx.fillStyle = depth;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(tx, ty, rxT, ryT, 0, 0, Math.PI * 2);
  paint(ctx, c(o.top, style), stroke, lw);
}

export function knob(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, x: number, y: number, z: number, r = 6, hex = PAL.oakDeep): void {
  const p = P(cam, x, y, z);
  ctx.beginPath();
  ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
  paint(ctx, c(hex, style), ln(style), OUT_S);
  ctx.beginPath();
  ctx.arc(p[0] - r * 0.3, p[1] - r * 0.3, r * 0.32, 0, Math.PI * 2);
  ctx.fillStyle = c(PAL.oakLight, style, 0.7);
  ctx.fill();
}

export function leaf(ctx: CanvasRenderingContext2D, style: PhaseStyle, sx: number, sy: number, len: number, ang: number, hex: string): void {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -len * 0.42, len, 0);
  ctx.quadraticCurveTo(len * 0.45, len * 0.42, 0, 0);
  ctx.closePath();
  paint(ctx, c(hex, style), ln(style, 0.85), OUT_S);
  ctx.beginPath();
  ctx.moveTo(len * 0.1, 0);
  ctx.lineTo(len * 0.86, 0);
  ctx.strokeStyle = c(PAL.sageShade, style, 0.55);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

export function floorQuad(cam: Camera, x1: number, x2: number, z1: number, z2: number): Pt[] {
  return [P(cam, x1, 0, z1), P(cam, x2, 0, z1), P(cam, x2, 0, z2), P(cam, x1, 0, z2)];
}
export function drawSprig(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, x: number, z: number, baseY: number, scale = 1): void {
  const vh = 0.12 * scale;
  cyl(ctx, cam, style, { x, z, rTop: 0.036 * scale, rBot: 0.052 * scale, yTop: baseY + vh, yBot: baseY, top: PAL.ceramic, side: PAL.ceramicShade, lw: OUT_S });
  const base = P(cam, x, baseY + vh, z);
  const tips: Array<[number, number, number]> = [
    [-15, 88, 34],
    [2, 112, 40],
    [16, 72, 32],
  ];
  for (const [dx, dy, len] of tips) {
    const tip: Pt = [base[0] + dx * scale, base[1] - dy * scale];
    const ctrl: Pt = [base[0] + dx * 0.35 * scale, base[1] - dy * 0.55 * scale];
    stemCurve(ctx, style, base, ctrl, tip, 2.2, PAL.stem);
    const ang = Math.atan2(tip[1] - ctrl[1], tip[0] - ctrl[0]);
    leaf(ctx, style, tip[0], tip[1], len * scale, ang - 0.8, PAL.leafA);
    leaf(ctx, style, tip[0], tip[1], len * 0.92 * scale, ang + 0.8, PAL.leafC);
  }
}

export function pp(cam: Camera, x: number, y: number, z: number): Pt {
  return [projectX(cam, x, z), projectY(cam, y, z)];
}

export function strokePts(ctx: CanvasRenderingContext2D, pts: Pt[], color: string, width: number, close = false): void {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    if (i === 0) ctx.moveTo(p[0], p[1]);
    else ctx.lineTo(p[0], p[1]);
  }
  if (close) ctx.closePath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}
