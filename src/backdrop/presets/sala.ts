import { tinted, withAlpha } from '../color';
import type { PhaseStyle } from '../lighting';
import { projectX, projectY, type Camera } from '../projection';
import type { ShellSpec } from '../shells';
import { fillQuad, out, drawInteriorDoor } from '../shell';
import {
  PAL, OUT, OUT_S, P, c, ln, pp, strokePts, polyPath, roundedPath, paint, drawPoly, drawRounded, line, curvePath, stemCurve, floorShadow, box3, cyl, knob, leaf, floorQuad, drawSprig,
  type Pt,
} from '../primitives';

export const TRIM = '#efe8dc';
const DOOR_ENTRY = '#a98663';
const DOOR_ENTRY_HI = '#bd9a75';
const DOOR_ENTRY_LO = '#8d6d4f';
const HANDLE = '#c9b089';
const SHELF_WOOD = '#e6d2b4';
const SHELF_EDGE = '#c9b190';
const BOOK_A = '#c7b299';
const BOOK_B = '#b98f72';
const TRINKET = '#d9a97f';
const POT = '#f6f1e8';
const LEAF = '#8fa78a';
const LEAF2 = '#74906f';

export function drawEntryDoor(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const z = spec.depth - 0.02;
  const x1 = -3.06;
  const x2 = -2.22;
  const yTop = 2.06;
  const pad = 0.085;
  const tint = style.tint;
  const seam = out(style);
  const pts = (a: number, b: number, c: number, d: number): Array<[number, number]> => [
    pp(cam, a, d, z),
    pp(cam, b, d, z),
    pp(cam, b, c, z),
    pp(cam, a, c, z),
  ];
  fillQuad(ctx, pts(x1 - pad, x2 + pad, 0, yTop + pad), tinted(TRIM, tint), seam, 3);
  fillQuad(ctx, pts(x1, x2, 0.025, yTop), tinted(DOOR_ENTRY, tint), seam, 3);
  fillQuad(ctx, pts(x1 + 0.13, x2 - 0.13, 0.98, 1.84), tinted(DOOR_ENTRY_HI, tint), withAlpha(style.interior.outline, 0.5), 2.4, 6);
  fillQuad(ctx, pts(x1 + 0.13, x2 - 0.13, 0.24, 0.82), tinted(DOOR_ENTRY_LO, tint), withAlpha(style.interior.outline, 0.55), 2.4, 6);
  const hx = x2 - 0.14;
  const hy = 1.02;
  const plate = [pp(cam, hx - 0.035, hy + 0.08, z - 0.005), pp(cam, hx + 0.035, hy + 0.08, z - 0.005), pp(cam, hx + 0.035, hy - 0.08, z - 0.005), pp(cam, hx - 0.035, hy - 0.08, z - 0.005)] as Array<[number, number]>;
  fillQuad(ctx, plate, tinted(HANDLE, tint), seam, 2.4, 5);
  const leverA = pp(cam, hx, hy, z - 0.01);
  const leverB = pp(cam, hx - 0.11, hy, z - 0.01);
  strokePts(ctx, [leverA, leverB], seam, 9);
  strokePts(ctx, [leverA, leverB], tinted(HANDLE, tint), 5);
  const floorShadow = pts(x1, x2, 0, 0.02);
  fillQuad(ctx, floorShadow, withAlpha('#4a3629', 0.14));
}

export function miniBox(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  style: PhaseStyle,
  b: { x1: number; x2: number; y1: number; y2: number; z1: number; z2: number },
  frontHex: string,
  topHex: string,
  sideHex: string,
  r = 3,
): void {
  const seam = out(style, 0.85);
  const sx = (b.x1 + b.x2) / 2 < 0 ? b.x2 : b.x1;
  const front: Array<[number, number]> = [pp(cam, b.x1, b.y1, b.z1), pp(cam, b.x2, b.y1, b.z1), pp(cam, b.x2, b.y2, b.z1), pp(cam, b.x1, b.y2, b.z1)];
  const top: Array<[number, number]> = [pp(cam, b.x1, b.y2, b.z1), pp(cam, b.x2, b.y2, b.z1), pp(cam, b.x2, b.y2, b.z2), pp(cam, b.x1, b.y2, b.z2)];
  const side: Array<[number, number]> = [pp(cam, sx, b.y1, b.z1), pp(cam, sx, b.y2, b.z1), pp(cam, sx, b.y2, b.z2), pp(cam, sx, b.y1, b.z2)];
  fillQuad(ctx, side, tinted(sideHex, style.tint), seam, 2.2, r);
  fillQuad(ctx, top, tinted(topHex, style.tint), seam, 2.2, r);
  fillQuad(ctx, front, tinted(frontHex, style.tint), seam, 2.2, r);
}

export function miniPot(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  style: PhaseStyle,
  x: number,
  z: number,
  rTop: number,
  rBot: number,
  yTop: number,
  yBot: number,
  topHex: string,
  sideHex: string,
): void {
  const seam = out(style, 0.85);
  const tx = projectX(cam, x, z);
  const ty = projectY(cam, yTop, z);
  const by = projectY(cam, yBot, z);
  const rxT = (cam.focal * rTop) / z;
  const ryT = Math.max(1, (rxT * (cam.eyeY - yTop)) / z);
  const rxB = (cam.focal * rBot) / z;
  const ryB = Math.max(1, (rxB * (cam.eyeY - yBot)) / z);
  ctx.beginPath();
  ctx.moveTo(tx - rxT, ty);
  ctx.lineTo(tx - rxB, by);
  ctx.ellipse(tx, by, rxB, ryB, 0, Math.PI, 0, true);
  ctx.lineTo(tx + rxT, ty);
  ctx.ellipse(tx, ty, rxT, ryT, 0, 0, Math.PI, false);
  ctx.closePath();
  ctx.fillStyle = tinted(sideHex, style.tint);
  ctx.fill();
  ctx.strokeStyle = seam;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(tx, ty, rxT, ryT, 0, 0, Math.PI * 2);
  ctx.fillStyle = tinted(topHex, style.tint);
  ctx.fill();
  ctx.stroke();
}

export function miniLeaf(ctx: CanvasRenderingContext2D, style: PhaseStyle, x: number, y: number, len: number, ang: number, hex: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -len * 0.42, len, 0);
  ctx.quadraticCurveTo(len * 0.45, len * 0.42, 0, 0);
  ctx.closePath();
  ctx.fillStyle = tinted(hex, style.tint);
  ctx.fill();
  ctx.strokeStyle = out(style, 0.8);
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

export function shelfUnit(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, side: -1 | 1, yTop: number, z1: number, z2: number): void {
  const xInner = side * 3.2;
  const xFront = side * 2.94;
  const thick = 0.06;
  const tint = style.tint;
  const seam = out(style);
  const top: Array<[number, number]> = [pp(cam, xInner, yTop, z1), pp(cam, xFront, yTop, z1), pp(cam, xFront, yTop, z2), pp(cam, xInner, yTop, z2)];
  const edge: Array<[number, number]> = [pp(cam, xFront, yTop - thick, z1), pp(cam, xFront, yTop, z1), pp(cam, xFront, yTop, z2), pp(cam, xFront, yTop - thick, z2)];
  const cap: Array<[number, number]> = [pp(cam, xInner, yTop - thick, z1), pp(cam, xFront, yTop - thick, z1), pp(cam, xFront, yTop, z1), pp(cam, xInner, yTop, z1)];
  const shadow: Array<[number, number]> = [pp(cam, xInner, yTop - thick - 0.16, z1), pp(cam, xInner, yTop - thick - 0.16, z2), pp(cam, xInner, yTop - thick, z2), pp(cam, xInner, yTop - thick, z1)];
  fillQuad(ctx, shadow, withAlpha('#4a3629', 0.12));
  fillQuad(ctx, top, tinted(SHELF_WOOD, tint), seam, 2.8);
  fillQuad(ctx, edge, tinted(SHELF_EDGE, tint), seam, 2.8);
  fillQuad(ctx, cap, tinted(SHELF_WOOD, tint), seam, 2.8);
}

export function shelfPlant(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, x: number, z: number, y: number): void {
  miniPot(ctx, cam, style, x, z, 0.06, 0.05, y + 0.11, y, POT, BOOK_A);
  const base = pp(cam, x, y + 0.11, z);
  const tips: Array<[number, number, number]> = [
    [-0.02, 0.17, -2.3],
    [0.015, 0.21, -1.55],
    [0.04, 0.16, -0.7],
  ];
  for (const [dx, dy, ang] of tips) {
    const tip: [number, number] = [base[0] + dx * 260, base[1] - dy * 160];
    ctx.beginPath();
    ctx.moveTo(base[0], base[1]);
    ctx.quadraticCurveTo(base[0] + dx * 80, base[1] - dy * 110, tip[0], tip[1]);
    ctx.strokeStyle = tinted('#8d7458', style.tint);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.stroke();
    miniLeaf(ctx, style, tip[0], tip[1], 20, ang, Math.abs(dx) > 0.03 ? LEAF2 : LEAF);
  }
}

export function drawSalaWallLife(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  shelfUnit(ctx, cam, style, -1, 1.36, 3.45, 4.35);
  miniBox(ctx, cam, style, { x1: -3.1, x2: -2.99, y1: 1.36, y2: 1.395, z1: 3.58, z2: 3.78 }, BOOK_A, '#efe6d6', BOOK_A);
  miniBox(ctx, cam, style, { x1: -3.09, x2: -2.995, y1: 1.395, y2: 1.425, z1: 3.6, z2: 3.76 }, BOOK_B, '#efe6d6', BOOK_B);
  shelfPlant(ctx, cam, style, -3.05, 4.04, 1.36);
  miniPot(ctx, cam, style, -3.05, 4.22, 0.055, 0.045, 1.425, 1.36, TRINKET, TRINKET);
  shelfUnit(ctx, cam, style, 1, 1.34, 4.62, 5.5);
  shelfPlant(ctx, cam, style, 3.05, 4.74, 1.34);
  miniBox(ctx, cam, style, { x1: 2.99, x2: 3.11, y1: 1.34, y2: 1.42, z1: 4.9, z2: 5.04 }, BOOK_B, BOOK_A, BOOK_B);
  miniBox(ctx, cam, style, { x1: 3.0, x2: 3.1, y1: 1.42, y2: 1.455, z1: 4.92, z2: 5.02 }, BOOK_A, '#efe6d6', BOOK_A);
  miniBox(ctx, cam, style, { x1: 2.99, x2: 3.11, y1: 1.34, y2: 1.44, z1: 5.16, z2: 5.36 }, TRINKET, '#e8cdb0', TRINKET);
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
  const armW = 0.21;
  const deckY = 0.44;
  floorShadow(ctx, cam, style, -2.72, 3.75, 0.62, 1.0, 0.15);
  floorShadow(ctx, cam, style, -2.72, 3.75, 0.42, 0.88, 0.22);
  for (const lz of [3.12, 4.38]) {
    box3(ctx, cam, style, { x1: -2.47, x2: -2.4, y1: 0, y2: 0.16, z1: lz - 0.035, z2: lz + 0.035 }, { front: PAL.oakDark, top: PAL.oakDark, side: PAL.oakDeep }, 4, OUT_S);
  }
  box3(ctx, cam, style, { x1: -3.06, x2: xFront, y1: deckY, y2: 0.62, z1: z2 - armW, z2 }, { front: PAL.fabric, top: PAL.fabricLight, side: PAL.fabric }, 12);
  box3(ctx, cam, style, { x1: xBack, x2: xFront, y1: 0.13, y2: deckY, z1, z2 }, { front: PAL.fabric, top: PAL.fabricShade, side: PAL.fabric }, 10);
  box3(ctx, cam, style, { x1: xBack, x2: -2.86, y1: deckY, y2: 0.98, z1, z2 }, { front: PAL.fabricShade, top: PAL.fabricLight, side: PAL.fabric }, 12);
  const mid = (z1 + z2) / 2;
  box3(ctx, cam, style, { x1: -2.86, x2: -2.35, y1: deckY, y2: 0.57, z1: z1 + armW + 0.02, z2: z2 - armW - 0.02 }, { front: PAL.fabric, top: PAL.fabricLight, side: PAL.fabric }, 8);
  line(ctx, P(cam, -2.86, 0.575, mid), P(cam, -2.35, 0.575, mid), c(PAL.fabricShade, style, 0.55), 2.2);
  line(ctx, P(cam, -2.35, 0.565, mid), P(cam, -2.35, 0.45, mid), c(PAL.fabricShade, style, 0.55), 2.2);
  const backCushion = (za: number, zb: number, hex: string, hiHex: string): void => {
    const pts: Pt[] = [
      P(cam, -2.85, 0.56, za),
      P(cam, -2.85, 0.56, zb),
      P(cam, -2.85, 0.93, zb - 0.02),
      P(cam, -2.85, 0.93, za + 0.02),
    ];
    drawRounded(ctx, pts, c(hex, style, 0.92), ln(style, 0.5), 2.4, 16);
    const hi = P(cam, -2.85, 0.85, za + 0.14);
    ctx.beginPath();
    ctx.arc(hi[0], hi[1], 9, Math.PI * 1.05, Math.PI * 1.45);
    ctx.strokeStyle = c(hiHex, style, 0.85);
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.stroke();
  };
  backCushion(3.3, 3.7, PAL.pillow, PAL.pillowLight);
  backCushion(3.8, 4.2, PAL.sage, PAL.sageLight);
  box3(ctx, cam, style, { x1: -3.06, x2: xFront, y1: deckY, y2: 0.62, z1, z2: z1 + armW }, { front: PAL.fabric, top: PAL.fabricLight, side: PAL.fabric }, 12);
}

function drawSalaCoffeeTable(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const cx = -1.2;
  const cz = 3.36;
  const r = 0.55;
  const topY = 0.37;
  floorShadow(ctx, cam, style, cx, cz, r * 1.3, r * 1.1, 0.15);
  floorShadow(ctx, cam, style, cx, cz, r * 0.94, r * 0.84, 0.27);
  const legs = [40, 140, 220, 320]
    .map((deg) => {
      const a = (deg * Math.PI) / 180;
      const back = Math.sin(a) > 0;
      const rad = r * (back ? 0.85 : 0.7);
      return [cx + rad * Math.cos(a), cz + rad * Math.sin(a)] as [number, number];
    })
    .sort((a, b) => b[1] - a[1]);
  for (const [lx, lz] of legs) {
    const pts: Pt[] = [
      P(cam, lx - 0.032, topY - 0.055, lz),
      P(cam, lx + 0.032, topY - 0.055, lz),
      P(cam, lx + 0.022, 0.015, lz),
      P(cam, lx - 0.022, 0.015, lz),
    ];
    drawPoly(ctx, pts, c(PAL.oakDark, style), ln(style), OUT_S);
    const hi: Pt[] = [
      P(cam, lx - 0.018, topY - 0.075, lz),
      P(cam, lx - 0.005, topY - 0.075, lz),
      P(cam, lx - 0.005, 0.05, lz),
      P(cam, lx - 0.012, 0.05, lz),
    ];
    drawPoly(ctx, hi, c(PAL.oak, style, 0.8), undefined);
  }
  cyl(ctx, cam, style, { x: cx, z: cz, rTop: r, rBot: r, yTop: topY, yBot: topY - 0.065, top: PAL.oakLight, side: PAL.oak });
  box3(ctx, cam, style, { x1: cx - 0.2, x2: cx + 0.1, y1: topY, y2: topY + 0.04, z1: cz - 0.1, z2: cz + 0.08 }, { front: PAL.sageShade, top: PAL.paper, side: PAL.sage }, 3, OUT_S);
  box3(ctx, cam, style, { x1: cx - 0.17, x2: cx + 0.07, y1: topY + 0.04, y2: topY + 0.072, z1: cz - 0.07, z2: cz + 0.06 }, { front: PAL.pillowShade, top: PAL.paper, side: PAL.pillow }, 3, OUT_S);
  const mugX = cx + 0.35;
  const mugZ = cz - 0.1;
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
  drawSprig(ctx, cam, style, cx - 0.28, cz - 0.17, topY);
}

function drawSalaPouf(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x = -1.1;
  const z = 2.34;
  const r = 0.27;
  const h = 0.33;
  floorShadow(ctx, cam, style, x, z, r * 1.35, r * 1.25, 0.15);
  floorShadow(ctx, cam, style, x, z, r * 0.92, r * 0.8, 0.24);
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
  shade.addColorStop(0, c(PAL.shadow, style, 0.3));
  shade.addColorStop(0.3, c(PAL.shadow, style, 0));
  shade.addColorStop(0.58, c(PAL.paper, style, 0.26));
  shade.addColorStop(0.76, c(PAL.shadow, style, 0));
  shade.addColorStop(1, c(PAL.shadow, style, 0.22));
  ctx.fillStyle = shade;
  ctx.fill();
  const depth = ctx.createLinearGradient(0, ty, 0, by + ryB);
  depth.addColorStop(0, c(PAL.shadow, style, 0));
  depth.addColorStop(0.6, c(PAL.shadow, style, 0.04));
  depth.addColorStop(1, c(PAL.shadow, style, 0.2));
  ctx.fillStyle = depth;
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
    ctx.strokeStyle = c(PAL.knitShade, style, 0.34);
    ctx.lineWidth = 2.2;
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
  box3(ctx, cam, style, { x1: 1.98, x2: 2.26, y1: topY, y2: topY + 0.036, z1: 5.92, z2: 6.08 }, { front: PAL.sageShade, top: PAL.paper, side: PAL.sage }, 3, OUT_S);
  box3(ctx, cam, style, { x1: 2.01, x2: 2.23, y1: topY + 0.036, y2: topY + 0.068, z1: 5.95, z2: 6.06 }, { front: PAL.pillowShade, top: PAL.paper, side: PAL.pillow }, 3, OUT_S);
  drawSprig(ctx, cam, style, 3.02, 5.9, topY, 0.62);
  const bowlX = 2.76;
  const bowlZ = 5.95;
  cyl(ctx, cam, style, { x: bowlX, z: bowlZ, rTop: 0.085, rBot: 0.06, yTop: topY + 0.07, yBot: topY, top: PAL.ceramicShade, side: PAL.ceramic, lw: OUT_S });
  box3(ctx, cam, style, { x1: 2.28, x2: 2.52, y1: topY, y2: topY + 0.045, z1: 5.88, z2: 6.12 }, { front: PAL.oakDark, top: PAL.oakLight, side: PAL.oakDark }, 7);
  box3(ctx, cam, style, { x1: 2.36, x2: 2.44, y1: topY + 0.045, y2: 0.82, z1: 6.03, z2: 6.1 }, { front: PAL.oakDeep, top: PAL.oakDeep, side: PAL.oakDeep }, 2, OUT_S);
  const tvX1 = 1.81;
  const tvX2 = 2.99;
  const tvY1 = 0.8;
  const tvY2 = 1.46;
  const z = wallZ - 0.012;
  const rect = (a: number, b: number, c1: number, d: number, zz: number): Pt[] => [P(cam, a, c1, zz), P(cam, b, c1, zz), P(cam, b, d, zz), P(cam, a, d, zz)];
  drawRounded(ctx, rect(tvX1 + 0.04, tvX2 + 0.05, tvY1 - 0.06, tvY2 - 0.02, z + 0.002), c(PAL.shadow, style, 0.16), undefined, 0, 14);
  drawRounded(ctx, rect(tvX1, tvX2, tvY1, tvY2, z), c(PAL.bezel, style), ln(style), OUT, 14);
  const pad = 0.04;
  const screen = rect(tvX1 + pad, tvX2 - pad, tvY1 + pad, tvY2 - pad, z - 0.002);
  ctx.save();
  ctx.beginPath();
  roundedPath(ctx, screen, 8);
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
  ctx.moveTo(sheenA[0] + 26, sheenA[1]);
  ctx.lineTo(sheenA[0] + 72, sheenA[1]);
  ctx.lineTo(sheenB[0] - 24, sheenB[1]);
  ctx.lineTo(sheenB[0] - 68, sheenB[1]);
  ctx.closePath();
  ctx.fillStyle = withAlpha(c(PAL.paper, style), 0.07);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  roundedPath(ctx, screen, 8);
  ctx.strokeStyle = ln(style, 0.55);
  ctx.lineWidth = 2.2;
  ctx.stroke();
  const led = P(cam, 2.4, tvY1 + 0.02, z - 0.004);
  ctx.beginPath();
  ctx.arc(led[0], led[1], 2.6, 0, Math.PI * 2);
  ctx.fillStyle = c(PAL.paper, style, 0.55);
  ctx.fill();
}

function drawSalaPlant(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x = -2.55;
  const z = 2.5;
  const rTop = 0.24;
  const rBot = 0.18;
  const potH = 0.46;
  floorShadow(ctx, cam, style, x, z, 0.46, 0.36, 0.16);
  floorShadow(ctx, cam, style, x, z, 0.3, 0.24, 0.24);
  const tx = projectX(cam, x, z);
  const ty = projectY(cam, potH, z);
  const by = projectY(cam, 0, z);
  const rxT = (cam.focal * rTop) / z;
  const ryT = Math.max(1, (rxT * (cam.eyeY - potH)) / z);
  const rxB = (cam.focal * rBot) / z;
  const ryB = Math.max(1, (rxB * cam.eyeY) / z);
  const stroke = ln(style);
  ctx.beginPath();
  ctx.moveTo(tx - rxT, ty);
  ctx.lineTo(tx - rxB, by);
  ctx.ellipse(tx, by, rxB, ryB, 0, Math.PI, 0, true);
  ctx.lineTo(tx + rxT, ty);
  ctx.ellipse(tx, ty, rxT, ryT, 0, 0, Math.PI, false);
  ctx.closePath();
  ctx.fillStyle = c(PAL.ceramic, style);
  ctx.fill();
  const shade = ctx.createLinearGradient(tx - rxT, 0, tx + rxT, 0);
  shade.addColorStop(0, c(PAL.shadow, style, 0.34));
  shade.addColorStop(0.28, c(PAL.shadow, style, 0));
  shade.addColorStop(0.58, c(PAL.paper, style, 0.28));
  shade.addColorStop(0.76, c(PAL.shadow, style, 0));
  shade.addColorStop(1, c(PAL.shadow, style, 0.24));
  ctx.fillStyle = shade;
  ctx.fill();
  const depth = ctx.createLinearGradient(0, ty, 0, by + ryB);
  depth.addColorStop(0, c(PAL.shadow, style, 0));
  depth.addColorStop(0.55, c(PAL.shadow, style, 0.05));
  depth.addColorStop(1, c(PAL.shadow, style, 0.22));
  ctx.fillStyle = depth;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = OUT;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(tx, ty, rxT, ryT, 0, 0, Math.PI * 2);
  const rimGrad = ctx.createLinearGradient(tx - rxT, 0, tx + rxT, 0);
  rimGrad.addColorStop(0, c(PAL.ceramicShade, style));
  rimGrad.addColorStop(0.55, c(PAL.paper, style));
  rimGrad.addColorStop(1, c(PAL.ceramicShade, style));
  paint(ctx, rimGrad, stroke, OUT);
  const soilTop = P(cam, x, potH - 0.02, z);
  const rxSoil = rxT * 0.78;
  const rySoil = ryT * 0.76;
  ctx.beginPath();
  ctx.ellipse(soilTop[0], soilTop[1], rxSoil, rySoil, 0, 0, Math.PI * 2);
  paint(ctx, c(PAL.soil, style), ln(style, 0.6), OUT_S);
  ctx.beginPath();
  ctx.ellipse(soilTop[0], soilTop[1] + 1, rxSoil * 0.92, rySoil * 0.86, 0, Math.PI, Math.PI * 2);
  ctx.strokeStyle = c(PAL.shadow, style, 0.35);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(tx, ty, rxT * 0.9, ryT * 0.88, 0, Math.PI * 0.12, Math.PI * 0.5);
  ctx.strokeStyle = c(PAL.paper, style, 0.9);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  const base = P(cam, x, potH, z);
  const trunkTop: Pt = [base[0] - 14, base[1] - 128];
  stemCurve(ctx, style, base, [base[0] - 5, base[1] - 66], trunkTop, 8, PAL.stem);
  const branches: Array<{ tip: Pt; ctrl: Pt; leaves: Array<{ t: number; ang: number; len: number; hex: string; back: boolean }> }> = [
    {
      tip: [trunkTop[0] - 76, trunkTop[1] - 46],
      ctrl: [trunkTop[0] - 36, trunkTop[1] - 14],
      leaves: [
        { t: 0.3, ang: -2.5, len: 42, hex: PAL.leafB, back: true },
        { t: 0.55, ang: 0.5, len: 46, hex: PAL.leafB, back: true },
        { t: 0.44, ang: 0.15, len: 40, hex: PAL.leafC, back: true },
        { t: 0.66, ang: -2.4, len: 44, hex: PAL.leafA, back: true },
        { t: 0.74, ang: -2.2, len: 48, hex: PAL.leafC, back: false },
        { t: 0.82, ang: 0.5, len: 40, hex: PAL.leafB, back: false },
        { t: 0.88, ang: 0.35, len: 44, hex: PAL.leafA, back: false },
        { t: 1, ang: -2.1, len: 52, hex: PAL.leafB, back: false },
      ],
    },
    {
      tip: [trunkTop[0] + 58, trunkTop[1] - 78],
      ctrl: [trunkTop[0] + 26, trunkTop[1] - 38],
      leaves: [
        { t: 0.34, ang: -0.6, len: 44, hex: PAL.leafB, back: true },
        { t: 0.58, ang: -2.55, len: 46, hex: PAL.leafC, back: true },
        { t: 0.46, ang: -0.4, len: 40, hex: PAL.leafA, back: true },
        { t: 0.7, ang: -2.75, len: 42, hex: PAL.leafB, back: true },
        { t: 0.76, ang: 0.25, len: 46, hex: PAL.leafA, back: false },
        { t: 0.84, ang: -0.7, len: 42, hex: PAL.leafC, back: false },
        { t: 0.9, ang: -0.9, len: 48, hex: PAL.leafB, back: false },
        { t: 1, ang: -1.1, len: 54, hex: PAL.leafC, back: false },
      ],
    },
    {
      tip: [trunkTop[0] - 10, trunkTop[1] - 116],
      ctrl: [trunkTop[0] - 20, trunkTop[1] - 68],
      leaves: [
        { t: 0.38, ang: -2.85, len: 46, hex: PAL.leafC, back: true },
        { t: 0.62, ang: -0.25, len: 48, hex: PAL.leafB, back: true },
        { t: 0.5, ang: -0.5, len: 40, hex: PAL.leafA, back: true },
        { t: 0.72, ang: -2.5, len: 44, hex: PAL.leafB, back: true },
        { t: 0.82, ang: -2.65, len: 48, hex: PAL.leafA, back: false },
        { t: 0.9, ang: -1.3, len: 44, hex: PAL.leafB, back: false },
        { t: 1, ang: -1.5, len: 58, hex: PAL.leafC, back: false },
      ],
    },
    {
      tip: [trunkTop[0] + 86, trunkTop[1] + 44],
      ctrl: [trunkTop[0] + 46, trunkTop[1] + 2],
      leaves: [
        { t: 0.45, ang: 0.45, len: 44, hex: PAL.leafB, back: true },
        { t: 0.58, ang: 1.35, len: 40, hex: PAL.leafC, back: true },
        { t: 0.72, ang: 1.15, len: 46, hex: PAL.leafA, back: false },
        { t: 0.86, ang: 0.6, len: 42, hex: PAL.leafB, back: false },
        { t: 1, ang: 0.85, len: 48, hex: PAL.leafC, back: false },
      ],
    },
    {
      tip: [trunkTop[0] - 102, trunkTop[1] + 22],
      ctrl: [trunkTop[0] - 52, trunkTop[1] - 16],
      leaves: [
        { t: 0.48, ang: 2.6, len: 42, hex: PAL.leafC, back: true },
        { t: 0.64, ang: 2.95, len: 40, hex: PAL.leafA, back: true },
        { t: 0.78, ang: 2.15, len: 44, hex: PAL.leafB, back: false },
        { t: 0.9, ang: 2.7, len: 42, hex: PAL.leafC, back: false },
        { t: 1, ang: 2.45, len: 46, hex: PAL.leafA, back: false },
      ],
    },
    {
      tip: [trunkTop[0] + 30, trunkTop[1] - 6],
      ctrl: [trunkTop[0] + 16, trunkTop[1] - 20],
      leaves: [
        { t: 0.5, ang: -0.2, len: 38, hex: PAL.leafC, back: true },
        { t: 0.82, ang: 0.35, len: 42, hex: PAL.leafA, back: false },
        { t: 1, ang: 0.1, len: 44, hex: PAL.leafB, back: false },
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
  leaf(ctx, style, base[0] + 4, base[1] - 72, 46, -0.5, PAL.leafB);
  leaf(ctx, style, base[0] - 6, base[1] - 96, 42, -2.6, PAL.leafC);
  leaf(ctx, style, base[0] + 16, base[1] - 84, 40, 0.2, PAL.leafA);
  leaf(ctx, style, base[0] - 18, base[1] - 68, 38, 2.75, PAL.leafC);
  for (const br of branches) {
    stemCurve(ctx, style, trunkTop, br.ctrl, br.tip, 5.5, PAL.stem);
    for (const lf of br.leaves) {
      if (lf.back) continue;
      const p = quadPoint(br, lf.t);
      leaf(ctx, style, p[0], p[1], lf.len, lf.ang, lf.hex);
    }
  }
  leaf(ctx, style, base[0] + 26, base[1] - 112, 50, 0.15, PAL.leafA);
  leaf(ctx, style, base[0] - 44, base[1] - 104, 46, -2.35, PAL.leafB);
}

export function drawSalaShellDecor(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  drawEntryDoor(ctx, spec, style);
  drawInteriorDoor(ctx, spec, style);
  drawSalaWallLife(ctx, spec, style);
}

export function drawSalaFloor(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  drawSalaRug(ctx, cam, style);
}

export function drawSalaFurniture(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  drawSalaTv(ctx, cam, style, spec.depth);
  drawSalaSofa(ctx, cam, style);
  drawSalaCoffeeTable(ctx, cam, style);
  drawSalaPouf(ctx, cam, style);
  drawSalaPlant(ctx, cam, style);
}
