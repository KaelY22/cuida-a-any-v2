import { tinted, withAlpha } from './color';
import type { PhaseStyle } from './lighting';
import { projectX, projectY, type Camera } from './projection';
import type { ShellSpec } from './shells';

const PAL = {
  fabric: '#f3ebdd',
  fabricLight: '#fff9ef',
  fabricShade: '#dfd1bc',
  fabricDeep: '#c6b49b',
  pillow: '#eec09a',
  pillowLight: '#f8d8b8',
  pillowShade: '#cd9a72',
  sage: '#c9d3bb',
  sageLight: '#dfe6d3',
  sageShade: '#9fae90',
  throw: '#dcb596',
  throwLight: '#ecd0b6',
  throwShade: '#b98d6d',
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
  artBg: '#faf4e8',
  artA: '#dda684',
  artB: '#c98f66',
  artC: '#e9cfae',
  artD: '#a8b79c',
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

function paint(ctx: CanvasRenderingContext2D, fill: string, stroke?: string, lw = OUT): void {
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

function drawPoly(ctx: CanvasRenderingContext2D, pts: Pt[], fill: string, stroke?: string, lw = OUT): void {
  ctx.beginPath();
  polyPath(ctx, pts);
  paint(ctx, fill, stroke, lw);
}

function drawRounded(ctx: CanvasRenderingContext2D, pts: Pt[], fill: string, stroke: string | undefined, lw: number, r: number): void {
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

function leanCushion(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  style: PhaseStyle,
  x1: number,
  x2: number,
  yBot: number,
  yTop: number,
  zFrontBot: number,
  zFrontTop: number,
  zBack: number,
  cols: FaceCols,
  r = 12,
): void {
  const front: Pt[] = [
    P(cam, x1, yBot, zFrontBot),
    P(cam, x2, yBot, zFrontBot),
    P(cam, x2, yTop, zFrontTop),
    P(cam, x1, yTop, zFrontTop),
  ];
  const top: Pt[] = [
    P(cam, x1, yTop, zFrontTop),
    P(cam, x2, yTop, zFrontTop),
    P(cam, x2, yTop, zBack),
    P(cam, x1, yTop, zBack),
  ];
  const sx = visibleSideX({ x1, x2, y1: yBot, y2: yTop, z1: zFrontBot, z2: zBack });
  const side: Pt[] = [
    P(cam, sx, yBot, zFrontBot),
    P(cam, sx, yTop, zFrontTop),
    P(cam, sx, yTop, zBack),
    P(cam, sx, yBot, zBack),
  ];
  const stroke = ln(style);
  drawRounded(ctx, side, c(cols.side, style), stroke, OUT, r);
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
  const x1 = -3.08;
  const x2 = -0.36;
  const zF = 3.05;
  const zB = 5.85;
  const stroke = ln(style, 0.85);
  drawPoly(ctx, floorQuad(cam, x1, x2, zF, zB), c(PAL.rug, style), stroke, OUT);
  drawPoly(ctx, floorQuad(cam, x1 + 0.15, x2 - 0.15, zF + 0.15, zB - 0.02), c(PAL.rugFar, style), ln(style, 0.3), 2.2);
  ctx.beginPath();
  const band = floorQuad(cam, x1 + 0.3, x2 - 0.3, zF + 0.3, zB - 0.18);
  polyPath(ctx, band);
  ctx.strokeStyle = c(PAL.rugEdge, style, 0.85);
  ctx.lineWidth = 4;
  ctx.stroke();
  const fringe = c(PAL.rugEdge, style, 0.9);
  for (let x = x1 + 0.06; x < x2 - 0.02; x += 0.085) {
    line(ctx, P(cam, x, 0, zF), P(cam, x - 0.01, 0, zF - 0.12), fringe, 2.4);
  }
  for (let z = zF + 0.08; z < zB - 0.05; z += 0.1) {
    line(ctx, P(cam, x1, 0, z), P(cam, x1 - 0.12, 0, z + 0.005), fringe, 2.4);
    line(ctx, P(cam, x2, 0, z), P(cam, x2 + 0.12, 0, z + 0.005), fringe, 2.4);
  }
}

function drawSalaSofa(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const xL = -3.0;
  const xR = -0.98;
  const armW = 0.24;
  const inL = xL + armW;
  const inR = xR - armW;
  const zF = 5.16;
  const zB = 6.0;
  floorShadow(ctx, cam, style, (xL + xR) / 2, 5.5, 1.15, 0.62, 0.17);
  for (const lx of [xL + 0.12, xR - 0.12]) {
    box3(ctx, cam, style, { x1: lx - 0.035, x2: lx + 0.035, y1: 0, y2: 0.14, z1: zF + 0.12, z2: zF + 0.18 }, { front: PAL.oakDark, top: PAL.oakDark, side: PAL.oakDeep }, 0, OUT_S);
  }
  box3(ctx, cam, style, { x1: xL, x2: xR, y1: 0.12, y2: 0.98, z1: 5.86, z2: 6.02 }, { front: PAL.fabricShade, top: PAL.fabric, side: PAL.fabricShade }, 10);
  box3(ctx, cam, style, { x1: xL, x2: xR, y1: 0.14, y2: 0.46, z1: 5.18, z2: 5.86 }, { front: PAL.fabric, top: PAL.fabricShade, side: PAL.fabricShade }, 6);
  const mx = (inL + inR) / 2;
  const seats: Array<[number, number]> = [
    [inL, mx],
    [mx, inR],
  ];
  for (const [a, b] of seats) {
    box3(ctx, cam, style, { x1: a + 0.005, x2: b - 0.005, y1: 0.46, y2: 0.6, z1: 5.2, z2: 5.84 }, { front: PAL.fabric, top: PAL.fabricLight, side: PAL.fabricShade }, 8);
  }
  for (const [a, b] of seats) {
    leanCushion(ctx, cam, style, a + 0.02, b - 0.02, 0.54, 1.0, 5.66, 5.84, 6.0, { front: PAL.fabric, top: PAL.fabricLight, side: PAL.fabricShade }, 14);
  }
  for (const [a, b] of seats) {
    const p = P(cam, a + 0.1, 0.9, 5.83);
    const q = P(cam, b - 0.1, 0.9, 5.83);
    line(ctx, p, q, c(PAL.fabricLight, style, 0.75), 3);
  }
  box3(ctx, cam, style, { x1: xL, x2: inL, y1: 0.12, y2: 0.63, z1: zF, z2: zB }, { front: PAL.fabric, top: PAL.fabricLight, side: PAL.fabricShade }, 18);
  box3(ctx, cam, style, { x1: inR, x2: xR, y1: 0.12, y2: 0.63, z1: zF, z2: zB }, { front: PAL.fabric, top: PAL.fabricLight, side: PAL.fabricShade }, 18);
  const [seamLa, seamLb] = [P(cam, xL + 0.06, 0.56, zF), P(cam, inL - 0.06, 0.56, zF)] as const;
  const [seamRa, seamRb] = [P(cam, inR + 0.06, 0.56, zF), P(cam, xR - 0.06, 0.56, zF)] as const;
  line(ctx, seamLa, seamLb, c(PAL.fabricShade, style, 0.8), 2.4);
  line(ctx, seamRa, seamRb, c(PAL.fabricShade, style, 0.8), 2.4);
  const pL: Pt[] = [
    P(cam, -2.64, 0.62, 5.52),
    P(cam, -2.16, 0.62, 5.52),
    P(cam, -2.2, 0.96, 5.72),
    P(cam, -2.6, 0.96, 5.72),
  ];
  drawBlob(ctx, pL, c(PAL.pillow, style), ln(style), OUT);
  const pLh = P(cam, -2.5, 0.86, 5.62);
  ctx.beginPath();
  ctx.arc(pLh[0], pLh[1], 12, Math.PI * 1.05, Math.PI * 1.45);
  ctx.strokeStyle = c(PAL.pillowLight, style, 0.85);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  const pR: Pt[] = [
    P(cam, -1.76, 0.62, 5.52),
    P(cam, -1.3, 0.62, 5.52),
    P(cam, -1.34, 0.96, 5.72),
    P(cam, -1.72, 0.96, 5.72),
  ];
  drawBlob(ctx, pR, c(PAL.sage, style), ln(style), OUT);
  const pRh = P(cam, -1.62, 0.86, 5.62);
  ctx.beginPath();
  ctx.arc(pRh[0], pRh[1], 12, Math.PI * 1.05, Math.PI * 1.45);
  ctx.strokeStyle = c(PAL.sageLight, style, 0.85);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  box3(ctx, cam, style, { x1: -1.72, x2: -1.26, y1: 0.6, y2: 0.65, z1: 5.22, z2: 5.5 }, { front: PAL.throw, top: PAL.throwLight, side: PAL.throwShade }, 10, OUT_S);
  box3(ctx, cam, style, { x1: -1.7, x2: -1.3, y1: 0.65, y2: 0.69, z1: 5.25, z2: 5.46 }, { front: PAL.knit, top: PAL.knitLight, side: PAL.knitShade }, 10, OUT_S);
  line(ctx, P(cam, -1.68, 0.675, 5.25), P(cam, -1.32, 0.675, 5.25), c(PAL.knitShade, style, 0.8), 2.4);
  const fringeY: number[] = [0.6, 0.56, 0.6, 0.55, 0.6, 0.57];
  for (let i = 0; i < fringeY.length; i++) {
    const fx = -1.72 + ((0.46 * i) / (fringeY.length - 1));
    line(ctx, P(cam, fx, 0.615, 5.22), P(cam, fx, fringeY[i]!, 5.19), c(PAL.throwShade, style, 0.85), 2.4);
  }
}

function drawSalaCoffeeTable(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const cx = -2.12;
  const cz = 3.95;
  const r = 0.6;
  const topY = 0.37;
  floorShadow(ctx, cam, style, cx, cz, r * 1.25, r * 1.05, 0.15);
  const legs: Array<[number, number]> = [
    [cx - 0.38, cz + 0.3],
    [cx + 0.38, cz + 0.3],
    [cx - 0.36, cz - 0.32],
    [cx + 0.36, cz - 0.32],
  ];
  for (const [lx, lz] of legs) {
    const pts: Pt[] = [
      P(cam, lx - 0.035, topY - 0.06, lz),
      P(cam, lx + 0.035, topY - 0.06, lz),
      P(cam, lx + 0.022, 0.015, lz),
      P(cam, lx - 0.022, 0.015, lz),
    ];
    drawPoly(ctx, pts, c(PAL.oakDark, style), ln(style), OUT_S);
    const hi: Pt[] = [
      P(cam, lx - 0.02, topY - 0.08, lz),
      P(cam, lx - 0.006, topY - 0.08, lz),
      P(cam, lx - 0.004, 0.05, lz),
      P(cam, lx - 0.012, 0.05, lz),
    ];
    drawPoly(ctx, hi, c(PAL.oak, style, 0.8), undefined);
  }
  cyl(ctx, cam, style, { x: cx, z: cz, rTop: r, rBot: r, yTop: topY, yBot: topY - 0.06, top: PAL.oakLight, side: PAL.oak });
  const paperTop = 0.415;
  box3(ctx, cam, style, { x1: -2.4, x2: -2.1, y1: topY, y2: topY + 0.04, z1: 3.9, z2: 4.08 }, { front: PAL.sageShade, top: PAL.paper, side: PAL.sage }, 3, OUT_S);
  box3(ctx, cam, style, { x1: -2.37, x2: -2.12, y1: paperTop, y2: paperTop + 0.032, z1: 3.93, z2: 4.06 }, { front: PAL.pillowShade, top: PAL.paper, side: PAL.pillow }, 3, OUT_S);
  line(ctx, P(cam, -2.4, topY + 0.02, 3.9), P(cam, -2.1, topY + 0.02, 3.9), ln(style, 0.5), 2);
  const mugX = -1.78;
  const mugZ = 3.74;
  const mugR = 0.055;
  const mugH = 0.095;
  const mugBase = topY;
  const mugTx = projectX(cam, mugX, mugZ);
  const mugTy = projectY(cam, mugBase + mugH, mugZ);
  const mugRx = (cam.focal * mugR) / mugZ;
  const mugRy = Math.max(1, (mugRx * (cam.eyeY - (mugBase + mugH))) / mugZ);
  const handleA: Pt = [mugTx + mugRx - 1, mugTy + mugRy + 2];
  const handleB: Pt = [mugTx + mugRx - 1, mugTy + mugRy + mugRy * 1.5 + 8];
  curvePath(ctx, handleA, [handleA[0] + 16, (handleA[1] + handleB[1]) / 2], handleB);
  ctx.strokeStyle = ln(style);
  ctx.lineWidth = 9;
  ctx.stroke();
  curvePath(ctx, handleA, [handleA[0] + 16, (handleA[1] + handleB[1]) / 2], handleB);
  ctx.strokeStyle = c(PAL.pillow, style);
  ctx.lineWidth = 4.5;
  ctx.stroke();
  cyl(ctx, cam, style, { x: mugX, z: mugZ, rTop: mugR, rBot: mugR * 0.92, yTop: mugBase + mugH, yBot: mugBase, top: PAL.pillowLight, side: PAL.pillow, lw: OUT_S });
  const coffee: Pt = P(cam, mugX, mugBase + mugH + 0.001, mugZ);
  ctx.beginPath();
  ctx.ellipse(coffee[0], coffee[1], mugRx * 0.7, mugRy * 0.7, 0, 0, Math.PI * 2);
  ctx.fillStyle = c(PAL.oakDeep, style);
  ctx.fill();
  drawTableSprig(ctx, cam, style, -2.28, 4.02);
}

function drawTableSprig(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, x: number, z: number): void {
  const yB = 0.37;
  const vh = 0.13;
  cyl(ctx, cam, style, { x, z, rTop: 0.038, rBot: 0.055, yTop: yB + vh, yBot: yB, top: PAL.ceramic, side: PAL.ceramicShade, lw: OUT_S });
  const base = P(cam, x, yB + vh, z);
  const tips: Array<[number, number, number]> = [
    [-0.16, 96, 36],
    [0.02, 120, 42],
    [0.17, 78, 34],
  ];
  for (const [dx, dy, len] of tips) {
    const tip: Pt = [base[0] + dx, base[1] - dy];
    stemCurve(ctx, style, base, [base[0] + dx * 0.35, base[1] - dy * 0.55], tip, 2.2, PAL.stem);
    const ang = Math.atan2(tip[1] - (base[1] - dy * 0.55), tip[0] - (base[0] + dx * 0.35));
    const spread = 0.8;
    leaf(ctx, style, tip[0], tip[1], len, ang - spread, PAL.leafA);
    leaf(ctx, style, tip[0], tip[1], len * 0.92, ang + spread, PAL.leafC);
  }
}

function drawSalaPouf(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x = -1.05;
  const z = 3.42;
  const r = 0.27;
  const h = 0.34;
  floorShadow(ctx, cam, style, x, z, r * 1.25, r * 1.15, 0.16);
  const tx = projectX(cam, x, z);
  const ty = projectY(cam, h, z);
  const by = projectY(cam, 0.015, z);
  const rx = (cam.focal * r) / z;
  const ry = Math.max(1, (rx * (cam.eyeY - h)) / z);
  const rxB = rx * 0.94;
  const ryB = Math.max(1, (rxB * cam.eyeY) / z);
  const stroke = ln(style);
  ctx.beginPath();
  ctx.moveTo(tx - rx, ty);
  ctx.lineTo(tx - rxB, by);
  ctx.ellipse(tx, by, rxB, ryB, 0, Math.PI, 0, true);
  ctx.lineTo(tx + rx, ty);
  ctx.ellipse(tx, ty, rx, ry, 0, 0, Math.PI, false);
  ctx.closePath();
  ctx.fillStyle = c(PAL.knit, style);
  ctx.fill();
  const shade = ctx.createLinearGradient(tx - rx, 0, tx + rx, 0);
  shade.addColorStop(0, c(PAL.shadow, style, 0.2));
  shade.addColorStop(0.34, c(PAL.shadow, style, 0));
  shade.addColorStop(0.68, c(PAL.paper, style, 0.18));
  shade.addColorStop(1, c(PAL.shadow, style, 0.14));
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = OUT;
  ctx.lineJoin = 'round';
  ctx.stroke();
  for (let i = -3; i <= 3; i++) {
    const fx = i / 4;
    const x0 = tx + fx * rx * 0.92;
    const x1 = tx + fx * rxB * 0.92;
    const y0 = ty + ry * Math.sqrt(Math.max(0, 1 - fx * fx));
    const y1 = by + ryB * Math.sqrt(Math.max(0, 1 - fx * fx));
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2 + fx * 6, (y0 + y1) / 2, x1, y1);
    ctx.strokeStyle = i % 2 === 0 ? c(PAL.knitShade, style, 0.75) : c(PAL.knitLight, style, 0.8);
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(tx, ty, rx, ry, 0, 0, Math.PI * 2);
  paint(ctx, c(PAL.knitLight, style), stroke, OUT);
  ctx.beginPath();
  ctx.ellipse(tx, ty, rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2);
  ctx.strokeStyle = c(PAL.knitShade, style, 0.7);
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(tx, ty, rx * 0.12, ry * 0.24, 0, 0, Math.PI * 2);
  paint(ctx, c(PAL.knitShade, style), stroke, OUT_S);
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * 0.15 + (i / 4) * Math.PI * 0.7;
    const px0 = tx + Math.cos(a) * rx * 0.72;
    const py0 = ty + Math.sin(a) * ry * 0.72;
    ctx.beginPath();
    ctx.moveTo(px0, py0);
    ctx.lineTo(tx + Math.cos(a) * rx * 0.94, ty + Math.sin(a) * ry * 0.94);
    ctx.strokeStyle = c(PAL.knitShade, style, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawSalaSideboard(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x1 = 1.35;
  const x2 = 2.65;
  const zF = 5.8;
  const zB = 6.15;
  const bodyTop = 0.62;
  floorShadow(ctx, cam, style, (x1 + x2) / 2, 5.96, 0.82, 0.28, 0.16);
  const legPos: Array<[number, number]> = [
    [x1 + 0.08, zB - 0.06],
    [x2 - 0.08, zB - 0.06],
    [x1 + 0.08, zF + 0.07],
    [x2 - 0.08, zF + 0.07],
  ];
  for (const [lx, lz] of legPos) {
    drawPoly(
      ctx,
      [P(cam, lx - 0.04, 0.16, lz), P(cam, lx + 0.04, 0.16, lz), P(cam, lx + 0.028, 0, lz), P(cam, lx - 0.028, 0, lz)],
      c(PAL.oakDeep, style),
      ln(style),
      OUT_S,
    );
  }
  box3(ctx, cam, style, { x1, x2, y1: 0.16, y2: bodyTop, z1: zF, z2: zB }, { front: PAL.oak, top: PAL.oakLight, side: PAL.oakDark }, 8);
  const drawFrontRect = (fx1: number, fx2: number, fy1: number, fy2: number, fill?: string): Pt[] => {
    const pts = [P(cam, fx1, fy1, zF), P(cam, fx2, fy1, zF), P(cam, fx2, fy2, zF), P(cam, fx1, fy2, zF)];
    if (fill) drawRounded(ctx, pts, c(fill, style), ln(style, 0.4), 2, 6);
    return pts;
  };
  drawFrontRect(x1 + 0.06, x2 - 0.06, 0.21, 0.46);
  drawFrontRect(x1 + 0.06, x2 - 0.06, 0.49, bodyTop - 0.05);
  const midX = (x1 + x2) / 2;
  line(ctx, P(cam, x1 + 0.05, 0.475, zF), P(cam, x2 - 0.05, 0.475, zF), ln(style, 0.5), OUT_S);
  line(ctx, P(cam, midX, 0.21, zF), P(cam, midX, 0.46, zF), ln(style, 0.55), OUT_S);
  for (let i = 1; i < 12; i++) {
    const sx = x1 + 0.06 + ((x2 - x1 - 0.12) * i) / 12;
    if (Math.abs(sx - midX) < 0.03) continue;
    line(ctx, P(cam, sx, 0.215, zF), P(cam, sx, 0.455, zF), c(PAL.oakDark, style, 0.45), 2);
  }
  knob(ctx, cam, style, midX - 0.14, 0.335, zF, 6);
  knob(ctx, cam, style, midX + 0.14, 0.335, zF, 6);
  knob(ctx, cam, style, midX - 0.14, 0.54, zF, 5.5);
  knob(ctx, cam, style, midX + 0.14, 0.54, zF, 5.5);
  box3(ctx, cam, style, { x1: x1 - 0.04, x2: x2 + 0.04, y1: bodyTop, y2: bodyTop + 0.05, z1: zF - 0.03, z2: zB + 0.03 }, { front: PAL.oakDark, top: PAL.oakLight, side: PAL.oakDark }, 8);
  const topY = bodyTop + 0.05;
  box3(ctx, cam, style, { x1: 1.48, x2: 1.78, y1: topY, y2: topY + 0.04, z1: 5.86, z2: 6.06 }, { front: PAL.sageShade, top: PAL.paper, side: PAL.sage }, 3, OUT_S);
  box3(ctx, cam, style, { x1: 1.52, x2: 1.75, y1: topY + 0.04, y2: topY + 0.072, z1: 5.89, z2: 6.04 }, { front: PAL.pillowShade, top: PAL.paper, side: PAL.pillow }, 3, OUT_S);
  const frame: Pt[] = [
    P(cam, 2.02, topY, 5.97),
    P(cam, 2.24, topY, 5.97),
    P(cam, 2.24, topY + 0.22, 6.06),
    P(cam, 2.02, topY + 0.22, 6.06),
  ];
  drawRounded(ctx, frame, c(PAL.oakDark, style), ln(style), OUT, 4);
  const inner: Pt[] = [
    P(cam, 2.05, topY + 0.03, 5.975),
    P(cam, 2.21, topY + 0.03, 5.975),
    P(cam, 2.21, topY + 0.19, 6.05),
    P(cam, 2.05, topY + 0.19, 6.05),
  ];
  drawRounded(ctx, inner, c(PAL.paper, style), ln(style, 0.35), 2, 3);
  const hp = P(cam, 2.13, topY + 0.115, 6.0);
  ctx.beginPath();
  ctx.arc(hp[0] - 5, hp[1] - 2, 5, 0, Math.PI * 2);
  ctx.arc(hp[0] + 5, hp[1] - 2, 5, 0, Math.PI * 2);
  ctx.moveTo(hp[0] - 9.5, hp[1] + 1);
  ctx.lineTo(hp[0], hp[1] + 10);
  ctx.lineTo(hp[0] + 9.5, hp[1] + 1);
  ctx.closePath();
  ctx.fillStyle = c(PAL.pillowShade, style, 0.9);
  ctx.fill();
  drawSideboardVase(ctx, cam, style, 2.44, 5.98, topY);
}

function drawSideboardVase(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, x: number, z: number, y: number): void {
  const vh = 0.19;
  cyl(ctx, cam, style, { x, z, rTop: 0.045, rBot: 0.065, yTop: y + vh, yBot: y, top: PAL.ceramic, side: PAL.ceramicShade, lw: OUT_S });
  const base = P(cam, x, y + vh, z);
  const stems: Array<[number, number, number]> = [
    [-26, 44, 0],
    [2, 58, 1],
    [28, 40, 2],
  ];
  for (const [dx, dy, seed] of stems) {
    const tip: Pt = [base[0] + dx, base[1] - dy];
    const ctrl: Pt = [base[0] + dx * 0.3 + (seed - 1) * 6, base[1] - dy * 0.55];
    stemCurve(ctx, style, base, ctrl, tip, 2.2, PAL.stem);
    const ang = Math.atan2(tip[1] - ctrl[1], tip[0] - ctrl[0]);
    const len = 22 + seed * 2;
    leaf(ctx, style, tip[0], tip[1], len, ang, seed % 2 === 0 ? PAL.leafA : PAL.leafC);
    leaf(ctx, style, tip[0] + 2, tip[1] + 2, len * 0.85, ang + 1.4, PAL.leafB);
    leaf(ctx, style, ctrl[0], ctrl[1], len * 0.9, ang - 1.3, seed === 1 ? PAL.leafA : PAL.leafC);
  }
}

function drawSalaArt(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, wallZ: number): void {
  const z = wallZ - 0.01;
  const fx1 = 1.5;
  const fx2 = 2.52;
  const fy1 = 1.24;
  const fy2 = 2.26;
  const rect = (x1: number, x2: number, y1: number, y2: number): Pt[] => [
    P(cam, x1, y1, z),
    P(cam, x2, y1, z),
    P(cam, x2, y2, z),
    P(cam, x1, y2, z),
  ];
  const shadow = rect(fx1 + 0.02, fx2 + 0.035, fy1 - 0.045, fy2 - 0.015);
  drawPoly(ctx, shadow, c(PAL.shadow, style, 0.16), undefined);
  drawPoly(ctx, rect(fx1, fx2, fy1, fy2), c(PAL.oakDark, style), ln(style), OUT);
  drawPoly(ctx, rect(fx1 + 0.04, fx2 - 0.04, fy1 + 0.04, fy2 - 0.04), c(PAL.oak, style), ln(style, 0.55), OUT_S);
  const matPad = 0.13;
  const ax1 = fx1 + matPad;
  const ax2 = fx2 - matPad;
  const ay1 = fy1 + matPad;
  const ay2 = fy2 - matPad;
  const artBg = rect(ax1, ax2, ay1, ay2);
  drawPoly(ctx, artBg, c(PAL.artBg, style), undefined);
  ctx.save();
  ctx.beginPath();
  polyPath(ctx, artBg);
  ctx.clip();
  const zr = (x: number, y: number): Pt => P(cam, x, y, z);
  const archX1 = ax1 + 0.09;
  const archX2 = ax1 + 0.42;
  const archTop = ay2 - 0.14;
  const aBL = zr(archX1, ay1 - 0.02);
  const aTR = zr(archX2, archTop);
  const archW = aTR[0] - aBL[0];
  const archH = aBL[1] - aTR[1];
  const archTopR = archTop + 0.34;
  const aTL = zr(archX1, archTopR);
  ctx.beginPath();
  ctx.moveTo(aBL[0], aBL[1]);
  ctx.lineTo(aTL[0], aTL[1]);
  ctx.quadraticCurveTo(aTL[0], aTR[1] - archH * 0.08, aTL[0] + archW / 2, aTR[1]);
  ctx.quadraticCurveTo(aTR[0], aTR[1] - archH * 0.08, aTR[0], aTR[1] + (aTL[1] - aTR[1]));
  ctx.lineTo(aTR[0], aBL[1]);
  ctx.closePath();
  paint(ctx, c(PAL.artA, style), ln(style, 0.55), OUT_S);
  const hillC = zr((ax1 + ax2) / 2 + 0.08, ay1 - 0.04);
  const hillR = (cam.focal * 0.26) / z;
  ctx.beginPath();
  ctx.arc(hillC[0], hillC[1], hillR, 0, Math.PI * 2);
  paint(ctx, c(PAL.artD, style), ln(style, 0.55), OUT_S);
  const sunC = zr(ax2 - 0.22, ay2 - 0.26);
  const sunR = (cam.focal * 0.105) / z;
  ctx.beginPath();
  ctx.arc(sunC[0], sunC[1], sunR, 0, Math.PI * 2);
  paint(ctx, c(PAL.artB, style), ln(style, 0.55), OUT_S);
  const lineY = zr(ax1 + 0.02, ay1 + 0.2);
  const lineY2 = zr(ax2 - 0.02, ay1 + 0.2);
  ctx.beginPath();
  ctx.moveTo(lineY[0], lineY[1]);
  ctx.lineTo(lineY2[0], lineY2[1]);
  ctx.strokeStyle = c(PAL.artB, style, 0.85);
  ctx.lineWidth = 4;
  ctx.stroke();
  const dotC = zr(ax2 - 0.14, ay2 - 0.5);
  ctx.beginPath();
  ctx.arc(dotC[0], dotC[1], 6, 0, Math.PI * 2);
  ctx.fillStyle = c(PAL.artC, style);
  ctx.fill();
  ctx.restore();
}

function drawSalaPlant(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x = 2.92;
  const z = 5.5;
  floorShadow(ctx, cam, style, x, z, 0.4, 0.32, 0.17);
  const potH = 0.44;
  cyl(ctx, cam, style, { x, z, rTop: 0.21, rBot: 0.165, yTop: potH, yBot: 0, top: PAL.ceramicShade, side: PAL.ceramic });
  const top = P(cam, x, potH + 0.002, z);
  const rxSoil = (cam.focal * 0.165) / z;
  const rySoil = Math.max(1, (rxSoil * (cam.eyeY - potH)) / z);
  ctx.beginPath();
  ctx.ellipse(top[0], top[1], rxSoil, rySoil, 0, 0, Math.PI * 2);
  paint(ctx, c(PAL.soil, style), ln(style, 0.6), OUT_S);
  const rimA: Pt = [top[0] - rxSoil * 1.12, top[1] - 2];
  const rimB: Pt = [top[0] + rxSoil * 1.12, top[1] - 2];
  line(ctx, rimA, rimB, c(PAL.ceramicShade, style, 0.8), 3);
  const base = P(cam, x, potH, z);
  const trunkTop: Pt = [base[0] - 16, base[1] - 105];
  stemCurve(ctx, style, base, [base[0] - 6, base[1] - 55], trunkTop, 7, PAL.stem);
  const branches: Array<{ tip: Pt; ctrl: Pt; leaves: Array<{ t: number; side: number; ang: number; len: number; hex: string; back: boolean }> }> = [
    {
      tip: [trunkTop[0] - 62, trunkTop[1] - 44],
      ctrl: [trunkTop[0] - 30, trunkTop[1] - 14],
      leaves: [
        { t: 0.35, side: -1, ang: -2.5, len: 40, hex: PAL.leafB, back: true },
        { t: 0.62, side: 1, ang: -0.9, len: 44, hex: PAL.leafC, back: true },
        { t: 0.82, side: -1, ang: -2.2, len: 46, hex: PAL.leafA, back: false },
        { t: 1, side: 0, ang: -2.05, len: 48, hex: PAL.leafB, back: false },
      ],
    },
    {
      tip: [trunkTop[0] + 46, trunkTop[1] - 64],
      ctrl: [trunkTop[0] + 20, trunkTop[1] - 32],
      leaves: [
        { t: 0.38, side: 1, ang: -0.55, len: 42, hex: PAL.leafB, back: true },
        { t: 0.64, side: -1, ang: -2.5, len: 44, hex: PAL.leafC, back: true },
        { t: 0.84, side: 1, ang: -0.85, len: 46, hex: PAL.leafA, back: false },
        { t: 1, side: 0, ang: -1.1, len: 50, hex: PAL.leafB, back: false },
      ],
    },
    {
      tip: [trunkTop[0] - 10, trunkTop[1] - 98],
      ctrl: [trunkTop[0] - 16, trunkTop[1] - 58],
      leaves: [
        { t: 0.4, side: -1, ang: -2.85, len: 40, hex: PAL.leafC, back: true },
        { t: 0.66, side: 1, ang: -0.3, len: 44, hex: PAL.leafB, back: true },
        { t: 0.86, side: -1, ang: -2.6, len: 44, hex: PAL.leafA, back: false },
        { t: 1, side: 0, ang: -1.5, len: 54, hex: PAL.leafC, back: false },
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
  for (const br of branches) {
    stemCurve(ctx, style, trunkTop, br.ctrl, br.tip, 5, PAL.stem);
    for (const lf of br.leaves) {
      if (lf.back) continue;
      const p = quadPoint(br, lf.t);
      leaf(ctx, style, p[0], p[1], lf.len, lf.ang, lf.hex);
    }
  }
}

export function drawFloorFurniture(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  if (spec.id !== 'sala') return;
  const cam = spec.camera;
  drawSalaRug(ctx, cam, style);
}

export function drawFurniture(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  if (spec.id !== 'sala') return;
  const cam = spec.camera;
  drawSalaArt(ctx, cam, style, spec.depth);
  drawSalaSideboard(ctx, cam, style);
  drawSalaPlant(ctx, cam, style);
  drawSalaSofa(ctx, cam, style);
  drawSalaCoffeeTable(ctx, cam, style);
  drawSalaPouf(ctx, cam, style);
}
