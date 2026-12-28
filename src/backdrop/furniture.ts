import { tinted, withAlpha } from './color';
import type { PhaseStyle } from './lighting';
import { projectX, projectY, type Camera } from './projection';
import type { ShellSpec } from './shells';

const PAL = {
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

const OUT = 3.2;
const OUT_S = 2.2;

type Pt = [number, number];

function c(hex: string, style: PhaseStyle, alpha = 1): string {
  const base = tinted(hex, style.tint);
  return alpha >= 1 ? base : withAlpha(base, alpha);
}

function ln(style: PhaseStyle, alpha = 0.9): string {
  return withAlpha(style.interior.outline, alpha);
}

function P(cam: Camera, x: number, y: number, z: number): Pt {
  return [projectX(cam, x, z), projectY(cam, y, z)];
}

function polyPath(ctx: CanvasRenderingContext2D, pts: Pt[]): void {
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    if (i === 0) ctx.moveTo(p[0], p[1]);
    else ctx.lineTo(p[0], p[1]);
  }
  ctx.closePath();
}

function roundedPath(ctx: CanvasRenderingContext2D, pts: Pt[], r: number): void {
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

function blobPath(ctx: CanvasRenderingContext2D, pts: Pt[]): void {
  const n = pts.length;
  const last = pts[n - 1]!;
  const first = pts[0]!;
  ctx.moveTo((last[0] + first[0]) / 2, (last[1] + first[1]) / 2);
  for (let i = 0; i < n; i++) {
    const cur = pts[i]!;
    const next = pts[(i + 1) % n]!;
    ctx.quadraticCurveTo(cur[0], cur[1], (cur[0] + next[0]) / 2, (cur[1] + next[1]) / 2);
  }
  ctx.closePath();
}

function paint(ctx: CanvasRenderingContext2D, fill: string | CanvasGradient, stroke?: string, lw = OUT): void {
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

function drawPoly(ctx: CanvasRenderingContext2D, pts: Pt[], fill: string | CanvasGradient, stroke?: string, lw = OUT): void {
  ctx.beginPath();
  polyPath(ctx, pts);
  paint(ctx, fill, stroke, lw);
}

function drawRounded(ctx: CanvasRenderingContext2D, pts: Pt[], fill: string | CanvasGradient, stroke: string | undefined, lw: number, r: number): void {
  ctx.beginPath();
  roundedPath(ctx, pts, r);
  paint(ctx, fill, stroke, lw);
}

function drawBlob(ctx: CanvasRenderingContext2D, pts: Pt[], fill: string, stroke?: string, lw = OUT): void {
  ctx.beginPath();
  blobPath(ctx, pts);
  paint(ctx, fill, stroke, lw);
}

function line(ctx: CanvasRenderingContext2D, a: Pt, b: Pt, stroke: string, lw: number): void {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function curvePath(ctx: CanvasRenderingContext2D, a: Pt, ctrl: Pt, b: Pt): void {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.quadraticCurveTo(ctrl[0], ctrl[1], b[0], b[1]);
}

function stemCurve(ctx: CanvasRenderingContext2D, style: PhaseStyle, a: Pt, ctrl: Pt, b: Pt, lw: number, hex: string): void {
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

function floorShadow(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, x: number, z: number, rx: number, rz: number, alpha = 0.16): void {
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

interface Box3 {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
  z1: number;
  z2: number;
}

interface FaceCols {
  front: string;
  top: string;
  side: string;
}

function visibleSideX(b: Box3): number {
  const cx = (b.x1 + b.x2) / 2;
  return cx < 0 ? b.x2 : b.x1;
}

function boxFaces(cam: Camera, b: Box3): { front: Pt[]; top: Pt[]; side: Pt[] } {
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

function box3(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, b: Box3, cols: FaceCols, r = 0, lw = OUT): void {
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

interface CylSpec {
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

function cyl(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, o: CylSpec): void {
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
  shade.addColorStop(0, c(PAL.shadow, style, 0.22));
  shade.addColorStop(0.32, c(PAL.shadow, style, 0));
  shade.addColorStop(0.66, c(PAL.paper, style, 0.16));
  shade.addColorStop(1, c(PAL.shadow, style, 0.14));
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(tx, ty, rxT, ryT, 0, 0, Math.PI * 2);
  paint(ctx, c(o.top, style), stroke, lw);
}

function leanCushionX(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  style: PhaseStyle,
  z1: number,
  z2: number,
  yBot: number,
  yTop: number,
  xFrontBot: number,
  xFrontTop: number,
  xBack: number,
  cols: FaceCols,
  r = 14,
): void {
  const front: Pt[] = [
    P(cam, xFrontBot, yBot, z1),
    P(cam, xFrontBot, yBot, z2),
    P(cam, xFrontTop, yTop, z2),
    P(cam, xFrontTop, yTop, z1),
  ];
  const top: Pt[] = [
    P(cam, xFrontTop, yTop, z1),
    P(cam, xFrontTop, yTop, z2),
    P(cam, xBack, yTop, z2),
    P(cam, xBack, yTop, z1),
  ];
  const stroke = ln(style);
  drawRounded(ctx, top, c(cols.top, style), stroke, OUT, r);
  drawRounded(ctx, front, c(cols.front, style), stroke, OUT, r);
}

function knob(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, x: number, y: number, z: number, r = 6, hex = PAL.oakDeep): void {
  const p = P(cam, x, y, z);
  ctx.beginPath();
  ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
  paint(ctx, c(hex, style), ln(style), OUT_S);
  ctx.beginPath();
  ctx.arc(p[0] - r * 0.3, p[1] - r * 0.3, r * 0.32, 0, Math.PI * 2);
  ctx.fillStyle = c(PAL.oakLight, style, 0.7);
  ctx.fill();
}

function leaf(ctx: CanvasRenderingContext2D, style: PhaseStyle, sx: number, sy: number, len: number, ang: number, hex: string): void {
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

function floorQuad(cam: Camera, x1: number, x2: number, z1: number, z2: number): Pt[] {
  return [P(cam, x1, 0, z1), P(cam, x2, 0, z1), P(cam, x2, 0, z2), P(cam, x1, 0, z2)];
}

function drawSalaRug(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x1 = -1.85;
  const x2 = 1.85;
  const zF = 1.98;
  const zB = 5.12;
  const stroke = ln(style, 0.85);
  drawPoly(ctx, floorQuad(cam, x1, x2, zF, zB), c(PAL.rug, style), stroke, OUT);
  drawPoly(ctx, floorQuad(cam, x1 + 0.17, x2 - 0.17, zF + 0.17, zB - 0.05), c(PAL.rugFar, style), undefined);
  ctx.beginPath();
  polyPath(ctx, floorQuad(cam, x1 + 0.1, x2 - 0.1, zF + 0.1, zB - 0.1));
  ctx.strokeStyle = c(PAL.rugEdge, style, 0.9);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  polyPath(ctx, floorQuad(cam, x1 + 0.34, x2 - 0.34, zF + 0.34, zB - 0.32));
  ctx.strokeStyle = c(PAL.oakDark, style, 0.35);
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.beginPath();
  polyPath(ctx, floorQuad(cam, x1 + 0.48, x2 - 0.48, zF + 0.48, zB - 0.46));
  ctx.strokeStyle = c(PAL.rugSage, style, 0.55);
  ctx.lineWidth = 4;
  ctx.stroke();
  const fringe = c(PAL.rugEdge, style, 0.9);
  for (let x = x1 + 0.07; x < x2 - 0.02; x += 0.09) {
    line(ctx, P(cam, x, 0, zF), P(cam, x - 0.01, 0, zF - 0.12), fringe, 2.4);
  }
  for (let z = zF + 0.1; z < zB - 0.05; z += 0.11) {
    line(ctx, P(cam, x1, 0, z), P(cam, x1 - 0.12, 0, z + 0.005), fringe, 2.4);
    line(ctx, P(cam, x2, 0, z), P(cam, x2 + 0.12, 0, z + 0.005), fringe, 2.4);
  }
}

function drawSalaSofa(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const xBack = -3.1;
  const xFront = -2.32;
  const z1 = 2.95;
  const z2 = 4.55;
  const armW = 0.24;
  floorShadow(ctx, cam, style, -2.72, 3.75, 0.62, 1.0, 0.17);
  const legPos: Array<[number, number]> = [
    [-2.94, 4.46],
    [-2.44, 4.46],
    [-2.94, 3.04],
    [-2.44, 3.04],
  ];
  for (const [lx, lz] of legPos) {
    box3(ctx, cam, style, { x1: lx - 0.035, x2: lx + 0.035, y1: 0, y2: 0.15, z1: lz - 0.035, z2: lz + 0.035 }, { front: PAL.oakDark, top: PAL.oakDark, side: PAL.oakDeep }, 0, OUT_S);
  }
  box3(ctx, cam, style, { x1: xBack, x2: -2.92, y1: 0.13, y2: 0.92, z1, z2 }, { front: PAL.fabricShade, top: PAL.fabric, side: PAL.fabricShade }, 12);
  box3(ctx, cam, style, { x1: -3.0, x2: -2.36, y1: 0.13, y2: 0.42, z1: z1 + armW, z2: z2 - armW }, { front: PAL.fabricShade, top: PAL.fabricShade, side: PAL.fabricShade }, 8);
  box3(ctx, cam, style, { x1: -3.06, x2: xFront, y1: 0.13, y2: 0.64, z1: z2 - armW, z2 }, { front: PAL.fabric, top: PAL.fabricLight, side: PAL.fabric }, 16);
  line(ctx, P(cam, xFront, 0.57, z2 - armW + 0.05), P(cam, xFront, 0.57, z2 - 0.05), c(PAL.fabricShade, style, 0.75), 2.4);
  const mid = (z1 + z2) / 2;
  for (const [za, zb] of [[z1 + armW + 0.02, mid - 0.02], [mid + 0.02, z2 - armW - 0.02]] as Array<[number, number]>) {
    leanCushionX(ctx, cam, style, za, zb, 0.54, 0.96, -2.88, -2.8, -3.02, { front: PAL.fabric, top: PAL.fabricLight, side: PAL.fabricShade }, 14);
  }
  box3(ctx, cam, style, { x1: -2.9, x2: -2.36, y1: 0.42, y2: 0.56, z1: z1 + armW + 0.02, z2: mid - 0.02 }, { front: PAL.fabric, top: PAL.fabricLight, side: PAL.fabric }, 11);
  box3(ctx, cam, style, { x1: -2.9, x2: -2.36, y1: 0.42, y2: 0.56, z1: mid + 0.02, z2: z2 - armW - 0.02 }, { front: PAL.fabric, top: PAL.fabricLight, side: PAL.fabric }, 11);
  box3(ctx, cam, style, { x1: -2.86, x2: -2.44, y1: 0.56, y2: 0.62, z1: 3.9, z2: 4.24 }, { front: PAL.knit, top: PAL.knitLight, side: PAL.knitShade }, 9, OUT_S);
  box3(ctx, cam, style, { x1: -2.84, x2: -2.48, y1: 0.62, y2: 0.66, z1: 3.94, z2: 4.18 }, { front: PAL.knitShade, top: PAL.knitLight, side: PAL.knitShade }, 9, OUT_S);
  const pNear: Pt[] = [
    P(cam, -2.78, 0.58, 3.27),
    P(cam, -2.78, 0.58, 3.63),
    P(cam, -2.7, 0.93, 3.62),
    P(cam, -2.7, 0.93, 3.28),
  ];
  drawBlob(ctx, pNear, c(PAL.pillow, style), ln(style), OUT);
  const pNearHi = P(cam, -2.74, 0.82, 3.36);
  ctx.beginPath();
  ctx.arc(pNearHi[0], pNearHi[1], 10, Math.PI * 1.05, Math.PI * 1.45);
  ctx.strokeStyle = c(PAL.pillowLight, style, 0.85);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  const pFar: Pt[] = [
    P(cam, -2.78, 0.58, 3.86),
    P(cam, -2.78, 0.58, 4.22),
    P(cam, -2.7, 0.93, 4.21),
    P(cam, -2.7, 0.93, 3.87),
  ];
  drawBlob(ctx, pFar, c(PAL.sage, style), ln(style), OUT);
  const pFarHi = P(cam, -2.74, 0.82, 3.95);
  ctx.beginPath();
  ctx.arc(pFarHi[0], pFarHi[1], 10, Math.PI * 1.05, Math.PI * 1.45);
  ctx.strokeStyle = c(PAL.sageLight, style, 0.85);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  box3(ctx, cam, style, { x1: -3.06, x2: xFront, y1: 0.13, y2: 0.64, z1, z2: z1 + armW }, { front: PAL.fabric, top: PAL.fabricLight, side: PAL.fabric }, 16);
  line(ctx, P(cam, xFront, 0.57, z1 + 0.05), P(cam, xFront, 0.57, z1 + armW - 0.05), c(PAL.fabricShade, style, 0.75), 2.4);
}

function drawSalaCoffeeTable(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const cx = -1.7;
  const cz = 3.72;
  const r = 0.55;
  const topY = 0.37;
  floorShadow(ctx, cam, style, cx, cz, r * 1.25, r * 1.05, 0.14);
  const legs: Array<[number, number]> = [
    [cx, cz + 0.34],
    [cx - 0.3, cz - 0.18],
    [cx + 0.3, cz - 0.18],
  ];
  for (const [lx, lz] of legs) {
    const pts: Pt[] = [
      P(cam, lx - 0.035, topY - 0.07, lz),
      P(cam, lx + 0.035, topY - 0.07, lz),
      P(cam, lx + 0.024, 0.015, lz),
      P(cam, lx - 0.024, 0.015, lz),
    ];
    drawPoly(ctx, pts, c(PAL.oakDark, style), ln(style), OUT_S);
    const hi: Pt[] = [
      P(cam, lx - 0.02, topY - 0.09, lz),
      P(cam, lx - 0.005, topY - 0.09, lz),
      P(cam, lx - 0.005, 0.05, lz),
      P(cam, lx - 0.014, 0.05, lz),
    ];
    drawPoly(ctx, hi, c(PAL.oak, style, 0.8), undefined);
  }
  cyl(ctx, cam, style, { x: cx, z: cz, rTop: r, rBot: r, yTop: topY, yBot: topY - 0.065, top: PAL.oakLight, side: PAL.oak });
  box3(ctx, cam, style, { x1: -1.9, x2: -1.6, y1: topY, y2: topY + 0.04, z1: 3.62, z2: 3.8 }, { front: PAL.sageShade, top: PAL.paper, side: PAL.sage }, 3, OUT_S);
  box3(ctx, cam, style, { x1: -1.87, x2: -1.63, y1: topY + 0.04, y2: topY + 0.072, z1: 3.65, z2: 3.78 }, { front: PAL.pillowShade, top: PAL.paper, side: PAL.pillow }, 3, OUT_S);
  const mugX = -1.35;
  const mugZ = 3.62;
  const mugR = 0.055;
  const mugH = 0.095;
  const mugTx = projectX(cam, mugX, mugZ);
  const mugTy = projectY(cam, topY + mugH, mugZ);
  const mugRx = (cam.focal * mugR) / mugZ;
  const mugRy = Math.max(1, (mugRx * (cam.eyeY - (topY + mugH))) / mugZ);
  const hA: Pt = [mugTx + mugRx - 1, mugTy + mugRy + 2];
  const hB: Pt = [mugTx + mugRx - 1, mugTy + mugRy * 2.5 + 8];
  curvePath(ctx, hA, [hA[0] + 16, (hA[1] + hB[1]) / 2], hB);
  ctx.strokeStyle = ln(style);
  ctx.lineWidth = 9;
  ctx.stroke();
  curvePath(ctx, hA, [hA[0] + 16, (hA[1] + hB[1]) / 2], hB);
  ctx.strokeStyle = c(PAL.pillow, style);
  ctx.lineWidth = 4.5;
  ctx.stroke();
  cyl(ctx, cam, style, { x: mugX, z: mugZ, rTop: mugR, rBot: mugR * 0.92, yTop: topY + mugH, yBot: topY, top: PAL.pillowLight, side: PAL.pillow, lw: OUT_S });
  const coffee = P(cam, mugX, topY + mugH + 0.001, mugZ);
  ctx.beginPath();
  ctx.ellipse(coffee[0], coffee[1], mugRx * 0.68, mugRy * 0.68, 0, 0, Math.PI * 2);
  ctx.fillStyle = c(PAL.oakDeep, style);
  ctx.fill();
  drawSprig(ctx, cam, style, -1.98, 3.55, topY);
}

function drawSprig(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, x: number, z: number, baseY: number, scale = 1): void {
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

function drawSalaPouf(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x = -0.88;
  const z = 2.38;
  const r = 0.27;
  const h = 0.33;
  floorShadow(ctx, cam, style, x, z, r * 1.3, r * 1.2, 0.16);
  const tx = projectX(cam, x, z);
  const ty = projectY(cam, h, z);
  const by = projectY(cam, 0.02, z);
  const rx = (cam.focal * r) / z;
  const ry = Math.max(1, (rx * (cam.eyeY - h)) / z);
  const rxB = rx * 0.93;
  const ryB = Math.max(1, (rxB * cam.eyeY) / z);
  const stroke = ln(style);
  const mid = (ty + by) / 2;
  ctx.beginPath();
  ctx.moveTo(tx - rx, ty);
  ctx.quadraticCurveTo(tx - rx * 1.13, mid, tx - rxB, by);
  ctx.ellipse(tx, by, rxB, ryB, 0, Math.PI, 0, true);
  ctx.quadraticCurveTo(tx + rx * 1.13, mid, tx + rx, ty);
  ctx.ellipse(tx, ty, rx, ry, 0, 0, Math.PI, false);
  ctx.closePath();
  ctx.fillStyle = c(PAL.knit, style);
  ctx.fill();
  const shade = ctx.createLinearGradient(tx - rx, 0, tx + rx, 0);
  shade.addColorStop(0, c(PAL.shadow, style, 0.2));
  shade.addColorStop(0.36, c(PAL.shadow, style, 0));
  shade.addColorStop(0.7, c(PAL.paper, style, 0.2));
  shade.addColorStop(1, c(PAL.shadow, style, 0.14));
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = OUT;
  ctx.lineJoin = 'round';
  ctx.stroke();
  for (const fx of [-0.55, -0.18, 0.2, 0.56]) {
    const x0 = tx + fx * rx * 0.96;
    const x1 = tx + fx * rxB * 0.96;
    const y0 = ty + ry * Math.sqrt(Math.max(0, 1 - fx * fx));
    const y1 = by + ryB * Math.sqrt(Math.max(0, 1 - fx * fx));
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2 + fx * 9, (y0 + y1) / 2, x1, y1);
    ctx.strokeStyle = c(PAL.knitShade, style, 0.5);
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(tx, ty, rx, ry, 0, 0, Math.PI * 2);
  const topGrad = ctx.createRadialGradient(tx - rx * 0.2, ty - ry * 0.25, 2, tx, ty, rx);
  topGrad.addColorStop(0, c(PAL.knitLight, style));
  topGrad.addColorStop(0.7, c(PAL.knit, style));
  topGrad.addColorStop(1, c(PAL.knitShade, style));
  paint(ctx, topGrad, stroke, OUT);
  ctx.beginPath();
  ctx.ellipse(tx, ty, rx * 0.86, ry * 0.84, 0, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.strokeStyle = c(PAL.rugEdge, style, 0.75);
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(tx, ty, rx * 0.5, ry * 0.56, 0, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.strokeStyle = c(PAL.knitShade, style, 0.4);
  ctx.lineWidth = 2.2;
  ctx.stroke();
}

function drawSalaTv(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, wallZ: number): void {
  const x1 = 1.75;
  const x2 = 3.05;
  const zF = 5.84;
  const zB = 6.14;
  const legTop = 0.16;
  const bodyTop = 0.5;
  const topY = 0.55;
  floorShadow(ctx, cam, style, (x1 + x2) / 2, 5.98, 0.78, 0.26, 0.16);
  const legPos: Array<[number, number]> = [
    [x1 + 0.08, zB - 0.05],
    [x2 - 0.08, zB - 0.05],
    [x1 + 0.08, zF + 0.06],
    [x2 - 0.08, zF + 0.06],
  ];
  for (const [lx, lz] of legPos) {
    box3(ctx, cam, style, { x1: lx - 0.04, x2: lx + 0.04, y1: 0, y2: legTop + 0.02, z1: lz - 0.04, z2: lz + 0.04 }, { front: PAL.oakDeep, top: PAL.oakDeep, side: PAL.oakDeep }, 2, OUT_S);
  }
  box3(ctx, cam, style, { x1, x2, y1: legTop, y2: bodyTop, z1: zF, z2: zB }, { front: PAL.oak, top: PAL.oakLight, side: PAL.oakDark }, 12);
  const drawer = (dx1: number, dx2: number): void => {
    const pts: Pt[] = [P(cam, dx1, 0.215, zF - 0.004), P(cam, dx2, 0.215, zF - 0.004), P(cam, dx2, 0.45, zF - 0.004), P(cam, dx1, 0.45, zF - 0.004)];
    drawRounded(ctx, pts, c(PAL.oakLight, style), ln(style, 0.45), 2.4, 7);
  };
  drawer(x1 + 0.07, 2.38);
  drawer(2.44, x2 - 0.07);
  knob(ctx, cam, style, 2.08, 0.33, zF - 0.006, 5.5);
  knob(ctx, cam, style, 2.74, 0.33, zF - 0.006, 5.5);
  box3(ctx, cam, style, { x1: x1 - 0.04, x2: x2 + 0.04, y1: bodyTop, y2: topY, z1: zF - 0.04, z2: zB + 0.03 }, { front: PAL.oakDark, top: PAL.oakLight, side: PAL.oakDark }, 8);
  box3(ctx, cam, style, { x1: 1.92, x2: 2.2, y1: topY, y2: topY + 0.036, z1: 5.92, z2: 6.08 }, { front: PAL.sageShade, top: PAL.paper, side: PAL.sage }, 3, OUT_S);
  box3(ctx, cam, style, { x1: 1.95, x2: 2.17, y1: topY + 0.036, y2: topY + 0.068, z1: 5.95, z2: 6.06 }, { front: PAL.pillowShade, top: PAL.paper, side: PAL.pillow }, 3, OUT_S);
  drawSprig(ctx, cam, style, 2.8, 6.02, topY, 0.72);
  const bowlX = 2.46;
  const bowlZ = 5.99;
  cyl(ctx, cam, style, { x: bowlX, z: bowlZ, rTop: 0.085, rBot: 0.06, yTop: topY + 0.07, yBot: topY, top: PAL.ceramicShade, side: PAL.ceramic, lw: OUT_S });
  const tvX1 = 1.93;
  const tvX2 = 2.87;
  const tvY1 = 0.97;
  const tvY2 = 1.5;
  const z = wallZ - 0.012;
  const rect = (a: number, b: number, c1: number, d: number, zz: number): Pt[] => [P(cam, a, c1, zz), P(cam, b, c1, zz), P(cam, b, d, zz), P(cam, a, d, zz)];
  drawRounded(ctx, rect(tvX1 + 0.03, tvX2 + 0.04, tvY1 - 0.05, tvY2 - 0.02, z + 0.002), c(PAL.shadow, style, 0.16), undefined, 0, 12);
  drawRounded(ctx, rect(tvX1, tvX2, tvY1, tvY2, z), c(PAL.bezel, style), ln(style), OUT, 12);
  const pad = 0.035;
  const screen = rect(tvX1 + pad, tvX2 - pad, tvY1 + pad, tvY2 - pad, z - 0.002);
  ctx.save();
  ctx.beginPath();
  roundedPath(ctx, screen, 7);
  ctx.clip();
  const sg = ctx.createLinearGradient(screen[3]![0], screen[3]![1], screen[1]![0], screen[1]![1]);
  sg.addColorStop(0, c(PAL.screenHi, style));
  sg.addColorStop(0.45, c(PAL.screen, style));
  sg.addColorStop(1, c(PAL.screenHi, style, 0.85));
  ctx.fillStyle = sg;
  ctx.fillRect(screen[3]![0] - 4, screen[3]![1] - 4, screen[1]![0] - screen[3]![0] + 8, screen[0]![1] - screen[3]![1] + 8);
  const sheenA = screen[3]!;
  const sheenB = screen[2]!;
  ctx.beginPath();
  ctx.moveTo(sheenA[0] + 22, sheenA[1]);
  ctx.lineTo(sheenA[0] + 60, sheenA[1]);
  ctx.lineTo(sheenB[0] - 20, sheenB[1]);
  ctx.lineTo(sheenB[0] - 58, sheenB[1]);
  ctx.closePath();
  ctx.fillStyle = withAlpha(c(PAL.paper, style), 0.07);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  roundedPath(ctx, screen, 7);
  ctx.strokeStyle = ln(style, 0.55);
  ctx.lineWidth = 2.2;
  ctx.stroke();
}

function drawSalaPlant(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x = -2.55;
  const z = 2.5;
  floorShadow(ctx, cam, style, x, z, 0.44, 0.34, 0.17);
  const potH = 0.46;
  cyl(ctx, cam, style, { x, z, rTop: 0.23, rBot: 0.18, yTop: potH, yBot: 0, top: PAL.ceramicShade, side: PAL.ceramic });
  const top = P(cam, x, potH + 0.002, z);
  const rxSoil = (cam.focal * 0.18) / z;
  const rySoil = Math.max(1, (rxSoil * (cam.eyeY - potH)) / z);
  ctx.beginPath();
  ctx.ellipse(top[0], top[1], rxSoil, rySoil, 0, 0, Math.PI * 2);
  paint(ctx, c(PAL.soil, style), ln(style, 0.6), OUT_S);
  const rimA: Pt = [top[0] - rxSoil * 1.12, top[1] - 2];
  const rimB: Pt = [top[0] + rxSoil * 1.12, top[1] - 2];
  line(ctx, rimA, rimB, c(PAL.ceramicShade, style, 0.8), 3);
  const base = P(cam, x, potH, z);
  const trunkTop: Pt = [base[0] - 14, base[1] - 128];
  stemCurve(ctx, style, base, [base[0] - 5, base[1] - 66], trunkTop, 8, PAL.stem);
  const branches: Array<{ tip: Pt; ctrl: Pt; leaves: Array<{ t: number; ang: number; len: number; hex: string; back: boolean }> }> = [
    {
      tip: [trunkTop[0] - 72, trunkTop[1] - 50],
      ctrl: [trunkTop[0] - 34, trunkTop[1] - 16],
      leaves: [
        { t: 0.36, ang: -2.5, len: 44, hex: PAL.leafB, back: true },
        { t: 0.64, ang: -0.9, len: 48, hex: PAL.leafC, back: true },
        { t: 0.84, ang: -2.2, len: 50, hex: PAL.leafA, back: false },
        { t: 1, ang: -2.05, len: 52, hex: PAL.leafB, back: false },
      ],
    },
    {
      tip: [trunkTop[0] + 54, trunkTop[1] - 74],
      ctrl: [trunkTop[0] + 24, trunkTop[1] - 36],
      leaves: [
        { t: 0.38, ang: -0.55, len: 46, hex: PAL.leafB, back: true },
        { t: 0.66, ang: -2.5, len: 48, hex: PAL.leafC, back: true },
        { t: 0.86, ang: -0.85, len: 50, hex: PAL.leafA, back: false },
        { t: 1, ang: -1.1, len: 54, hex: PAL.leafB, back: false },
      ],
    },
    {
      tip: [trunkTop[0] - 10, trunkTop[1] - 112],
      ctrl: [trunkTop[0] - 18, trunkTop[1] - 66],
      leaves: [
        { t: 0.4, ang: -2.85, len: 44, hex: PAL.leafC, back: true },
        { t: 0.68, ang: -0.3, len: 48, hex: PAL.leafB, back: true },
        { t: 0.88, ang: -2.6, len: 48, hex: PAL.leafA, back: false },
        { t: 1, ang: -1.5, len: 58, hex: PAL.leafC, back: false },
      ],
    },
  ];
  const quadPoint = (br: { tip: Pt; ctrl: Pt }, t: number): Pt => {
    const a = (1 - t) * (1 - t);
    const b = 2 * (1 - t) * t;
    const d = t * t;
    return [a * trunkTop[0] + b * br.ctrl[0] + d * br.tip[0], a * trunkTop[1] + b * br.ctrl[1] + d * br.tip[1]];
  };
  for (const br of branches) {
    for (const lf of br.leaves) {
      if (!lf.back) continue;
      const p = quadPoint(br, lf.t);
      leaf(ctx, style, p[0], p[1], lf.len, lf.ang, lf.hex);
    }
  }
  leaf(ctx, style, base[0] + 2, base[1] - 74, 44, -0.5, PAL.leafB);
  for (const br of branches) {
    stemCurve(ctx, style, trunkTop, br.ctrl, br.tip, 5.5, PAL.stem);
    for (const lf of br.leaves) {
      if (lf.back) continue;
      const p = quadPoint(br, lf.t);
      leaf(ctx, style, p[0], p[1], lf.len, lf.ang, lf.hex);
    }
  }
}

export function drawFloorFurniture(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  if (spec.id !== 'sala') return;
  drawSalaRug(ctx, spec.camera, style);
}

export function drawFurniture(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  if (spec.id !== 'sala') return;
  const cam = spec.camera;
  drawSalaTv(ctx, cam, style, spec.depth);
  drawSalaSofa(ctx, cam, style);
  drawSalaCoffeeTable(ctx, cam, style);
  drawSalaPouf(ctx, cam, style);
  drawSalaPlant(ctx, cam, style);
}
