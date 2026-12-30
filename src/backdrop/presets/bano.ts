import { withAlpha } from '../color';
import type { PhaseStyle } from '../lighting';
import type { Camera } from '../projection';
import type { ShellSpec } from '../shells';
import {
  PAL, OUT, OUT_S, P, c, ln, polyPath, roundedPath, drawPoly, drawRounded, line, curvePath, floorShadow, box3, cyl, knob, floorQuad,
  type Pt,
} from '../primitives';

const BAN = {
  tile: '#fbf6ed',
  tileLine: '#d5c4ad',
  panel: '#f2e7d5',
  panelHi: '#fbf5e9',
  panelLo: '#e2d2b8',
  side: '#d6c2a4',
  wood: '#c9a77d',
  woodHi: '#e6cda8',
  woodLo: '#a8855e',
  woodDeep: '#8a6a48',
  porcelain: '#f7f3ea',
  porcelainHi: '#fffdf7',
  porcelainLo: '#e3dcd0',
  porcelainShade: '#c9c0b2',
  mirrorHi: '#f2f6f6',
  mirrorMid: '#dce6e9',
  mirrorLo: '#c2d0d6',
  curtain: '#f3ecdf',
  curtainHi: '#fffaf1',
  curtainLo: '#d8cdbb',
  metal: '#d7d3cb',
  metalHi: '#f4f2ed',
  metalLo: '#a6a099',
  mat: '#efe4d2',
  matHi: '#fbf7ef',
  matEdge: '#d9b395',
  matSage: '#c3cdb5',
  soap: '#d6e0cb',
  towel: '#e6eadc',
  towelHi: '#f8faf3',
  towelLo: '#c9cfbd',
};

function faceZ(cam: Camera, x1: number, x2: number, y1: number, y2: number, z: number): Pt[] {
  return [P(cam, x1, y1, z), P(cam, x2, y1, z), P(cam, x2, y2, z), P(cam, x1, y2, z)];
}

function faceX(cam: Camera, x: number, y1: number, y2: number, z1: number, z2: number): Pt[] {
  return [P(cam, x, y1, z1), P(cam, x, y2, z1), P(cam, x, y2, z2), P(cam, x, y1, z2)];
}

function drawTileZone(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  style: PhaseStyle,
  x1: number,
  x2: number,
  y1: number,
  y2: number,
  z: number,
): void {
  const zone = faceZ(cam, x1, x2, y1, y2, z);
  ctx.save();
  ctx.beginPath();
  polyPath(ctx, zone);
  ctx.fillStyle = c(BAN.tile, style, 0.55);
  ctx.fill();
  ctx.clip();
  const tw = 0.27;
  const th = 0.16;
  for (let x = x1 + tw; x < x2 - 0.001; x += tw) {
    line(ctx, P(cam, x, y1, z), P(cam, x, y2, z), c(BAN.tileLine, style, 0.6), 2.1);
  }
  for (let y = y1 + th; y < y2 - 0.001; y += th) {
    line(ctx, P(cam, x1, y, z), P(cam, x2, y, z), c(BAN.tileLine, style, 0.6), 2.1);
  }
  ctx.restore();
}

export function drawBanoShellDecor(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const z = spec.depth - 0.014;
  drawTileZone(ctx, cam, style, -3.12, -2.08, 0.86, 1.84, z);
  drawTileZone(ctx, cam, style, 1.04, 3.12, 0.16, 1.78, z);
  line(ctx, P(cam, -3.12, 1.84, z - 0.002), P(cam, -2.08, 1.84, z - 0.002), c(BAN.tileLine, style, 0.7), 2.4);
  line(ctx, P(cam, 1.04, 1.78, z - 0.002), P(cam, 3.12, 1.78, z - 0.002), c(BAN.tileLine, style, 0.7), 2.4);
  line(ctx, P(cam, -2.08, 0.86, z - 0.002), P(cam, -2.08, 1.84, z - 0.002), c(BAN.tileLine, style, 0.7), 2.4);
  line(ctx, P(cam, 1.04, 0.16, z - 0.002), P(cam, 1.04, 1.78, z - 0.002), c(BAN.tileLine, style, 0.7), 2.4);
}

function drawBanoMat(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x1 = -0.98;
  const x2 = 0.98;
  const zF = 1.05;
  const zB = 3.34;
  drawRounded(ctx, floorQuad(cam, x1 - 0.045, x2 + 0.045, zF - 0.045, zB + 0.045), c(BAN.matEdge, style), ln(style, 0.85), OUT, 30);
  drawRounded(ctx, floorQuad(cam, x1, x2, zF, zB), c(BAN.mat, style), ln(style, 0.85), OUT, 26);
  drawPoly(ctx, floorQuad(cam, x1 + 0.18, x2 - 0.18, zF + 0.16, zB - 0.15), c(BAN.matHi, style), undefined);
  ctx.beginPath();
  polyPath(ctx, floorQuad(cam, x1 + 0.27, x2 - 0.27, zF + 0.25, zB - 0.24));
  ctx.strokeStyle = c(BAN.matSage, style, 0.75);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  polyPath(ctx, floorQuad(cam, x1 + 0.42, x2 - 0.42, zF + 0.4, zB - 0.38));
  ctx.strokeStyle = c(BAN.matEdge, style, 0.4);
  ctx.lineWidth = 2.6;
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const z = zF + 0.82 + i * 0.44;
    line(ctx, P(cam, x1 + 0.5, 0, z), P(cam, x2 - 0.5, 0, z), c(BAN.matSage, style, 0.35), 2.4);
  }
}

export function drawBanoFloor(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  drawBanoMat(ctx, cam, style);
}

function drawBanoMirror(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x1 = -2.94;
  const x2 = -2.26;
  const y1 = 1.2;
  const y2 = 2.06;
  const z = 6.17;
  drawRounded(ctx, faceZ(cam, x1, x2, y1, y2, z), c(BAN.wood, style), ln(style), OUT, 10);
  const inner = faceZ(cam, x1 + 0.055, x2 - 0.055, y1 + 0.06, y2 - 0.06, z - 0.005);
  const pTL = inner[3]!;
  const pBR = inner[1]!;
  const grad = ctx.createLinearGradient(pTL[0], pTL[1], pBR[0], pBR[1]);
  grad.addColorStop(0, c(BAN.mirrorHi, style));
  grad.addColorStop(0.42, c(BAN.mirrorMid, style));
  grad.addColorStop(0.74, c(BAN.mirrorLo, style));
  grad.addColorStop(1, c(BAN.mirrorMid, style));
  drawRounded(ctx, inner, grad, ln(style, 0.55), 2.2, 6);
  ctx.save();
  ctx.beginPath();
  roundedPath(ctx, inner, 6);
  ctx.clip();
  const xL = inner[3]![0];
  const xR = inner[2]![0];
  const yT = inner[3]![1];
  const yB = inner[0]![1];
  const iw = xR - xL;
  const ih = yB - yT;
  drawPoly(ctx, [
    [xL + iw * 0.08, yT],
    [xL + iw * 0.28, yT],
    [xL + iw * 0.6, yB],
    [xL + iw * 0.4, yB],
  ], c('#ffffff', style, 0.32), undefined);
  drawPoly(ctx, [
    [xL + iw * 0.34, yT],
    [xL + iw * 0.42, yT],
    [xL + iw * 0.74, yB],
    [xL + iw * 0.66, yB],
  ], c('#ffffff', style, 0.2), undefined);
  drawRounded(ctx, [
    [xL + iw * 0.52, yT + ih * 0.58],
    [xL + iw * 0.84, yT + ih * 0.58],
    [xL + iw * 0.84, yB - ih * 0.07],
    [xL + iw * 0.52, yB - ih * 0.07],
  ], c(BAN.tile, style, 0.22), withAlpha(style.interior.line, 0.25), 1.8, 8);
  ctx.restore();
}

function drawBanoVanity(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x1 = -3.08;
  const x2 = -2.12;
  const z1 = 5.62;
  const z2 = 6.14;
  const topY = 0.82;
  floorShadow(ctx, cam, style, -2.6, 5.9, 0.72, 0.42, 0.2);
  floorShadow(ctx, cam, style, -2.6, 5.72, 0.62, 0.24, 0.14);
  box3(
    ctx, cam, style,
    { x1: x1 + 0.05, x2: x2 - 0.05, y1: 0, y2: 0.09, z1: z1 + 0.09, z2 },
    { front: BAN.woodDeep, top: BAN.woodDeep, side: BAN.woodDeep },
    2, OUT_S,
  );
  box3(
    ctx, cam, style,
    { x1, x2, y1: 0.08, y2: topY, z1, z2 },
    { front: BAN.panel, top: BAN.wood, side: BAN.side },
    8, OUT,
  );
  const mid = (x1 + x2) / 2;
  const doors: Array<[number, number, number]> = [
    [x1 + 0.08, mid - 0.025, mid - 0.07],
    [mid + 0.025, x2 - 0.08, mid + 0.07],
  ];
  for (const [dx1, dx2, kx] of doors) {
    drawRounded(ctx, faceZ(cam, dx1, dx2, 0.2, topY - 0.07, z1 - 0.009), c(BAN.panelHi, style, 0.85), ln(style, 0.55), 2.4, 8);
    drawRounded(ctx, faceZ(cam, dx1 + 0.05, dx2 - 0.05, 0.26, topY - 0.12, z1 - 0.011), c(BAN.panelHi, style, 0.3), ln(style, 0.3), 1.8, 6);
    knob(ctx, cam, style, kx, 0.47, z1 - 0.02, 5, PAL.oakDark);
  }
  box3(
    ctx, cam, style,
    { x1: x1 - 0.04, x2: x2 + 0.04, y1: topY, y2: 0.875, z1: z1 - 0.05, z2: z2 + 0.02 },
    { front: BAN.wood, top: BAN.woodHi, side: BAN.woodLo },
    6, OUT,
  );
  line(ctx, P(cam, x1 - 0.02, 0.87, z1 - 0.055), P(cam, x2 + 0.02, 0.87, z1 - 0.055), c(BAN.woodHi, style, 0.65), 2.2);

  const bx = -2.6;
  const bz = 5.88;
  const top = 0.875;
  const bsh = P(cam, bx, top, bz);
  const bshRx = (cam.focal * 0.16) / bz;
  const bg = ctx.createRadialGradient(0, 0, 2, 0, 0, bshRx);
  bg.addColorStop(0, c(PAL.shadow, style, 0.24));
  bg.addColorStop(1, c(PAL.shadow, style, 0));
  ctx.save();
  ctx.translate(bsh[0], bsh[1] + 1);
  ctx.scale(1, 0.34);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, bshRx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const fb = P(cam, bx, top, 6.1);
  ctx.beginPath();
  ctx.ellipse(fb[0], fb[1], 9, 3, 0, 0, Math.PI * 2);
  ctx.fillStyle = c(BAN.metalHi, style);
  ctx.fill();
  ctx.strokeStyle = ln(style);
  ctx.lineWidth = 2.2;
  ctx.stroke();

  cyl(ctx, cam, style, {
    x: bx,
    z: bz,
    rTop: 0.17,
    rBot: 0.095,
    yTop: 1.0,
    yBot: top,
    top: BAN.porcelainHi,
    side: BAN.porcelain,
    lw: OUT,
  });
  const rim = P(cam, bx, 1.0, bz);
  const rx = (cam.focal * 0.17) / bz;
  const ry = Math.max(1.4, (rx * (cam.eyeY - 1.0)) / bz);
  const innerGrad = ctx.createLinearGradient(0, rim[1] - ry, 0, rim[1] + ry);
  innerGrad.addColorStop(0, c(BAN.porcelainShade, style));
  innerGrad.addColorStop(0.55, c(BAN.porcelainLo, style));
  innerGrad.addColorStop(1, c(BAN.porcelain, style));
  ctx.beginPath();
  ctx.ellipse(rim[0], rim[1], rx * 0.8, Math.max(1.2, ry * 0.8), 0, 0, Math.PI * 2);
  ctx.fillStyle = innerGrad;
  ctx.fill();
  ctx.strokeStyle = ln(style, 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(rim[0] - rx * 0.08, rim[1] + 0.3, rx * 0.18, Math.max(0.8, ry * 0.2), 0, 0, Math.PI * 2);
  ctx.fillStyle = c(BAN.metalLo, style, 0.8);
  ctx.fill();

  const ftop = P(cam, bx, 1.14, 6.1);
  const ftip = P(cam, bx, 1.03, 5.96);
  const spout = (): void => {
    ctx.beginPath();
    ctx.moveTo(fb[0], fb[1]);
    ctx.lineTo(ftop[0], ftop[1]);
    ctx.bezierCurveTo(ftop[0], ftop[1] - 5, ftip[0], ftip[1] - 9, ftip[0], ftip[1]);
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  spout();
  ctx.strokeStyle = ln(style);
  ctx.lineWidth = 11;
  ctx.stroke();
  spout();
  ctx.strokeStyle = c(BAN.metal, style);
  ctx.lineWidth = 7;
  ctx.stroke();
  spout();
  ctx.strokeStyle = c(BAN.metalHi, style, 0.65);
  ctx.lineWidth = 2.2;
  ctx.stroke();

  for (const hx of [bx - 0.3, bx + 0.3]) {
    const dir = hx < bx ? -1 : 1;
    cyl(ctx, cam, style, { x: hx, z: 5.9, rTop: 0.026, rBot: 0.032, yTop: 0.925, yBot: top, top: BAN.metalHi, side: BAN.metal, lw: OUT_S });
    const kp = P(cam, hx, 0.93, 5.9);
    const lp = P(cam, hx + dir * 0.06, 0.95, 5.9);
    line(ctx, kp, lp, c(BAN.metal, style), 4.4);
    line(ctx, kp, lp, c(BAN.metalHi, style, 0.7), 1.8);
  }

  const sd = P(cam, -2.95, 0.88, 5.66);
  ctx.beginPath();
  ctx.ellipse(sd[0], sd[1], 15, 4.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = c(BAN.porcelainHi, style);
  ctx.fill();
  ctx.strokeStyle = ln(style, 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(sd[0], sd[1] - 1.5, 10.5, 3.2, -0.06, 0, Math.PI * 2);
  ctx.fillStyle = c(BAN.soap, style);
  ctx.fill();
  ctx.strokeStyle = ln(style, 0.65);
  ctx.lineWidth = 1.8;
  ctx.stroke();
  line(ctx, [sd[0] - 5, sd[1] - 3], [sd[0] + 1, sd[1] - 4], c('#ffffff', style, 0.55), 1.4);
}

function drawToilet(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const cx = -1.55;
  floorShadow(ctx, cam, style, cx, 5.78, 0.4, 0.32, 0.2);
  floorShadow(ctx, cam, style, cx, 5.58, 0.3, 0.22, 0.16);

  const tx1 = cx - 0.22;
  const tx2 = cx + 0.22;
  const ty1 = 0.42;
  const ty2 = 0.82;
  const tz1 = 5.98;
  const tz2 = 6.14;
  drawPoly(ctx, faceX(cam, tx2, ty1, ty2, tz1, tz2), c(BAN.porcelainLo, style), ln(style), OUT_S);
  drawRounded(ctx, faceZ(cam, tx1, tx2, ty1, ty2, tz1), c(BAN.porcelain, style), ln(style), OUT, 12);
  drawRounded(ctx, faceZ(cam, tx1 + 0.045, tx2 - 0.045, ty1 + 0.08, ty2 - 0.07, tz1 - 0.012), c(BAN.porcelainHi, style, 0.4), ln(style, 0.35), 2.2, 8);
  box3(ctx, cam, style, { x1: tx1 - 0.02, x2: tx2 + 0.02, y1: ty2, y2: ty2 + 0.04, z1: tz1 - 0.02, z2: tz2 + 0.015 }, { front: BAN.porcelainHi, top: BAN.porcelainHi, side: BAN.porcelainLo }, 0, OUT);
  const flush = P(cam, cx, ty2 + 0.044, 6.06);
  ctx.beginPath();
  ctx.ellipse(flush[0], flush[1], 12, 3.6, 0, 0, Math.PI * 2);
  ctx.fillStyle = c(BAN.metalHi, style);
  ctx.fill();
  ctx.strokeStyle = ln(style, 0.75);
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(flush[0], flush[1] - 0.5, 6.5, 2, 0, 0, Math.PI * 2);
  ctx.strokeStyle = c(BAN.metalLo, style, 0.8);
  ctx.lineWidth = 1.8;
  ctx.stroke();

  const bz = 5.72;
  const pedA = P(cam, cx - 0.19, 0.4, bz - 0.02);
  const pedB = P(cam, cx + 0.19, 0.4, bz - 0.02);
  const pedC = P(cam, cx + 0.145, 0.02, bz - 0.1);
  const pedD = P(cam, cx - 0.145, 0.02, bz - 0.1);
  const pedH = pedD[1] - pedA[1];
  const pedGrad = ctx.createLinearGradient(0, pedA[1], 0, pedD[1]);
  pedGrad.addColorStop(0, c(BAN.porcelain, style));
  pedGrad.addColorStop(1, c(BAN.porcelainShade, style));
  ctx.beginPath();
  ctx.moveTo(pedA[0], pedA[1]);
  ctx.lineTo(pedB[0], pedB[1]);
  ctx.bezierCurveTo(pedB[0] + 4, pedB[1] + pedH * 0.34, pedC[0] + 4, pedC[1] - pedH * 0.3, pedC[0], pedC[1]);
  ctx.quadraticCurveTo((pedC[0] + pedD[0]) / 2, pedC[1] + 4, pedD[0], pedD[1]);
  ctx.bezierCurveTo(pedD[0] - 4, pedD[1] - pedH * 0.3, pedA[0] - 4, pedA[1] + pedH * 0.34, pedA[0], pedA[1]);
  ctx.closePath();
  ctx.fillStyle = pedGrad;
  ctx.fill();
  ctx.strokeStyle = ln(style);
  ctx.lineWidth = OUT;
  ctx.lineJoin = 'round';
  ctx.stroke();

  const [rimX, rimY] = P(cam, cx, 0.455, bz);
  const rx = (cam.focal * 0.31) / bz;
  const bowlD = 26;
  const bowlGrad = ctx.createLinearGradient(0, rimY, 0, rimY + bowlD);
  bowlGrad.addColorStop(0, c(BAN.porcelain, style));
  bowlGrad.addColorStop(0.5, c(BAN.porcelainHi, style));
  bowlGrad.addColorStop(1, c(BAN.porcelainShade, style));
  ctx.beginPath();
  ctx.moveTo(rimX - rx, rimY);
  ctx.bezierCurveTo(rimX - rx * 0.98, rimY + bowlD * 0.72, rimX - rx * 0.6, rimY + bowlD, rimX, rimY + bowlD);
  ctx.bezierCurveTo(rimX + rx * 0.6, rimY + bowlD, rimX + rx * 0.98, rimY + bowlD * 0.72, rimX + rx, rimY);
  ctx.closePath();
  ctx.fillStyle = bowlGrad;
  ctx.fill();
  ctx.strokeStyle = ln(style);
  ctx.lineWidth = OUT;
  ctx.lineJoin = 'round';
  ctx.stroke();

  cyl(ctx, cam, style, {
    x: cx,
    z: bz,
    rTop: 0.3,
    rBot: 0.31,
    yTop: 0.5,
    yBot: 0.455,
    top: BAN.porcelainHi,
    side: BAN.porcelain,
    lw: OUT,
  });
  const lid = P(cam, cx, 0.5, bz);
  const lidRx = (cam.focal * 0.3) / bz;
  const lidRy = lidRx * ((cam.eyeY - 0.5) / bz);
  ctx.beginPath();
  ctx.ellipse(lid[0], lid[1], lidRx * 0.8, Math.max(1.6, lidRy * 0.8), 0, 0, Math.PI * 2);
  ctx.strokeStyle = ln(style, 0.5);
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(lid[0], lid[1], lidRx * 0.8, Math.max(1.6, lidRy * 0.8), 0, Math.PI * 1.1, Math.PI * 1.75);
  ctx.strokeStyle = c('#ffffff', style, 0.6);
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawBathtub(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x1 = 1.12;
  const x2 = 3.04;
  const zF = 5.14;
  const zB = 6.14;
  const rimY = 0.64;
  const botY = 0.12;
  floorShadow(ctx, cam, style, 2.08, 5.6, 1.08, 0.64, 0.2);
  floorShadow(ctx, cam, style, 2.08, 5.28, 0.98, 0.3, 0.14);
  for (const fx of [x1 + 0.2, x2 - 0.2]) {
    box3(
      ctx, cam, style,
      { x1: fx - 0.09, x2: fx + 0.09, y1: 0, y2: 0.12, z1: zF + 0.08, z2: zF + 0.22 },
      { front: BAN.woodLo, top: BAN.wood, side: BAN.woodDeep },
      3, OUT_S,
    );
  }
  drawPoly(ctx, [
    P(cam, x1, botY, zF),
    P(cam, x1, rimY, zF),
    P(cam, x1, rimY, zB),
    P(cam, x1, botY, zB),
  ], c(BAN.porcelainShade, style), ln(style), OUT);

  const frontGrad = ctx.createLinearGradient(0, P(cam, x1, rimY, zF)[1], 0, P(cam, x1, botY, zF)[1]);
  frontGrad.addColorStop(0, c(BAN.porcelainHi, style));
  frontGrad.addColorStop(0.45, c(BAN.porcelain, style));
  frontGrad.addColorStop(1, c(BAN.porcelainLo, style));
  drawRounded(ctx, faceZ(cam, x1, x2, botY, rimY, zF), frontGrad, ln(style), OUT, 18);
  drawRounded(ctx, faceZ(cam, x1 + 0.12, x2 - 0.12, botY + 0.08, rimY - 0.12, zF - 0.005), c(BAN.porcelainHi, style, 0.4), ln(style, 0.35), 2.2, 14);

  const rimPts: Pt[] = [
    P(cam, x1 - 0.03, rimY, zF - 0.03),
    P(cam, x2 + 0.03, rimY, zF - 0.03),
    P(cam, x2 + 0.03, rimY, zB),
    P(cam, x1 - 0.03, rimY, zB),
  ];
  drawRounded(ctx, rimPts, c(BAN.porcelainHi, style), ln(style), OUT, 20);

  const ix1 = x1 + 0.11;
  const ix2 = x2 - 0.11;
  const izF = zF + 0.12;
  const izB = zB - 0.08;
  const innerPts: Pt[] = [
    P(cam, ix1, rimY + 0.002, izF),
    P(cam, ix2, rimY + 0.002, izF),
    P(cam, ix2, rimY + 0.002, izB),
    P(cam, ix1, rimY + 0.002, izB),
  ];
  const innerGrad = ctx.createLinearGradient(0, P(cam, 0, rimY, izB)[1], 0, P(cam, 0, rimY, izF)[1]);
  innerGrad.addColorStop(0, c(BAN.porcelainShade, style));
  innerGrad.addColorStop(0.35, c(BAN.porcelainLo, style));
  innerGrad.addColorStop(1, c(BAN.porcelain, style));
  drawRounded(ctx, innerPts, innerGrad, ln(style, 0.85), 2.6, 16);
  drawPoly(ctx, [
    P(cam, ix1, rimY + 0.002, izB - 0.02),
    P(cam, ix2, rimY + 0.002, izB - 0.02),
    P(cam, ix2 - 0.1, rimY - 0.16, izB - 0.02),
    P(cam, ix1 + 0.1, rimY - 0.16, izB - 0.02),
  ], c(BAN.porcelainShade, style, 0.3), undefined);
  line(ctx, P(cam, ix1 + 0.08, rimY + 0.004, izF + 0.03), P(cam, ix2 - 0.08, rimY + 0.004, izF + 0.03), c('#ffffff', style, 0.5), 4);

  const drain = P(cam, 1.58, rimY - 0.16, 5.66);
  ctx.beginPath();
  ctx.ellipse(drain[0], drain[1], 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = c(BAN.metal, style);
  ctx.fill();
  ctx.strokeStyle = ln(style, 0.55);
  ctx.lineWidth = 1.8;
  ctx.stroke();

  const fb = P(cam, 1.46, rimY, 6.02);
  const ftop = P(cam, 1.46, 1.06, 6.02);
  const ftip = P(cam, 1.46, 0.9, 5.8);
  const spout = (): void => {
    ctx.beginPath();
    ctx.moveTo(fb[0], fb[1]);
    ctx.lineTo(ftop[0], ftop[1]);
    ctx.bezierCurveTo(ftop[0], ftop[1] - 8, ftip[0], ftip[1] - 10, ftip[0], ftip[1]);
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  spout();
  ctx.strokeStyle = ln(style);
  ctx.lineWidth = 13;
  ctx.stroke();
  spout();
  ctx.strokeStyle = c(BAN.metal, style);
  ctx.lineWidth = 8;
  ctx.stroke();
  spout();
  ctx.strokeStyle = c(BAN.metalHi, style, 0.65);
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(fb[0], fb[1], 14, 4.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = c(BAN.metalHi, style);
  ctx.fill();
  ctx.strokeStyle = ln(style);
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(ftip[0], ftip[1], 6, 2.4, 0, 0, Math.PI * 2);
  ctx.fillStyle = c(BAN.metalHi, style);
  ctx.fill();
  ctx.strokeStyle = ln(style, 0.7);
  ctx.lineWidth = 1.8;
  ctx.stroke();

  for (const hx of [1.28, 1.64]) {
    cyl(ctx, cam, style, { x: hx, z: 6.02, rTop: 0.028, rBot: 0.036, yTop: 0.8, yBot: rimY, top: BAN.metalHi, side: BAN.metal, lw: OUT_S });
    line(ctx, P(cam, hx, 0.8, 6.02), P(cam, hx, 0.82, 5.95), c(BAN.metal, style), 3.6);
    line(ctx, P(cam, hx, 0.8, 6.02), P(cam, hx, 0.82, 5.95), c(BAN.metalHi, style, 0.6), 1.4);
  }

  drawBanoCurtain(ctx, cam, style);
}

function drawBanoCurtain(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const z = 5.07;
  const topY = 2.16;
  const botY = 0.5;
  const topL = P(cam, 2.02, topY, z);
  const topR = P(cam, 3.02, topY, z);
  const botR = P(cam, 3.08, botY, z);
  const botL = P(cam, 1.96, botY, z);
  const panel = (): void => {
    ctx.beginPath();
    ctx.moveTo(topL[0], topL[1]);
    ctx.lineTo(topR[0], topR[1]);
    ctx.quadraticCurveTo(botR[0] + 5, (topR[1] + botR[1]) / 2, botR[0], botR[1]);
    ctx.quadraticCurveTo((botL[0] + botR[0]) / 2, botL[1] + 12, botL[0], botL[1]);
    ctx.quadraticCurveTo(topL[0] - 4, (topL[1] + botL[1]) / 2, topL[0], topL[1]);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(topL[0], 0, topR[0], 0);
  g.addColorStop(0, withAlpha(c(BAN.curtainLo, style), 0.84));
  g.addColorStop(0.16, withAlpha(c(BAN.curtainHi, style), 0.92));
  g.addColorStop(0.32, withAlpha(c(BAN.curtain, style), 0.9));
  g.addColorStop(0.48, withAlpha(c(BAN.curtainLo, style), 0.86));
  g.addColorStop(0.63, withAlpha(c(BAN.curtainHi, style), 0.92));
  g.addColorStop(0.78, withAlpha(c(BAN.curtain, style), 0.9));
  g.addColorStop(0.9, withAlpha(c(BAN.curtainLo, style), 0.86));
  g.addColorStop(1, withAlpha(c(BAN.curtainHi, style), 0.92));
  panel();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  panel();
  ctx.clip();
  const folds = [0.1, 0.24, 0.39, 0.54, 0.7, 0.85];
  for (const f of folds) {
    const tx = topL[0] + (topR[0] - topL[0]) * f;
    const bx = botL[0] + (botR[0] - botL[0]) * f;
    const midX = (tx + bx) / 2 + (f < 0.5 ? 3 : -3);
    const midY = (topL[1] + botL[1]) / 2;
    curvePath(ctx, [tx, topL[1]], [midX, midY], [bx, botL[1]]);
    ctx.strokeStyle = c(BAN.curtainLo, style, 0.65);
    ctx.lineWidth = 2.6;
    ctx.stroke();
    curvePath(ctx, [tx + 5, topL[1]], [midX + 5, midY], [bx + 5, botL[1]]);
    ctx.strokeStyle = c('#ffffff', style, 0.32);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
  panel();
  ctx.strokeStyle = ln(style, 0.7);
  ctx.lineWidth = 2.8;
  ctx.lineJoin = 'round';
  ctx.stroke();

  const rL = P(cam, 1.02, 2.18, 5.04);
  const rR = P(cam, 3.12, 2.18, 5.04);
  line(ctx, rL, rR, ln(style), 11);
  line(ctx, rL, rR, c(BAN.metal, style), 6.5);
  line(ctx, [rL[0], rL[1] - 1.6], [rR[0], rR[1] - 1.6], c(BAN.metalHi, style, 0.65), 2);
  for (const [ex, ey] of [rL, rR]) {
    ctx.beginPath();
    ctx.arc(ex, ey, 9, 0, Math.PI * 2);
    ctx.fillStyle = c(BAN.metal, style);
    ctx.fill();
    ctx.strokeStyle = ln(style);
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  for (const fx of [2.14, 2.36, 2.58, 2.8, 2.98]) {
    const p = P(cam, fx, 2.16, 5.07);
    ctx.beginPath();
    ctx.ellipse(p[0], p[1], 4.5, 6.2, 0, 0, Math.PI * 2);
    ctx.strokeStyle = ln(style, 0.75);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawBanoTowel(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const z1 = 4.05;
  const z2 = 4.5;
  const yBot = 0.7;
  const yTop = 1.3;
  const wx = 3.02;
  ctx.save();
  ctx.filter = 'blur(7px)';
  drawPoly(ctx, [
    P(cam, 3.17, yBot - 0.06, z1 + 0.04),
    P(cam, 3.17, yTop - 0.04, z1 + 0.04),
    P(cam, 3.17, yTop - 0.04, z2 + 0.04),
    P(cam, 3.17, yBot - 0.06, z2 + 0.04),
  ], c(PAL.shadow, style, 0.13), undefined);
  ctx.restore();
  const rodA = P(cam, 3.08, 1.32, 3.94);
  const rodB = P(cam, 3.08, 1.32, 4.62);
  line(ctx, rodA, rodB, ln(style), 10);
  line(ctx, rodA, rodB, c(BAN.metal, style), 5.8);
  line(ctx, [rodA[0], rodA[1] - 1.4], [rodB[0], rodB[1] - 1.4], c(BAN.metalHi, style, 0.65), 1.8);
  for (const ez of [3.94, 4.62]) {
    const p = P(cam, 3.14, 1.32, ez);
    ctx.beginPath();
    ctx.arc(p[0], p[1], 6.5, 0, Math.PI * 2);
    ctx.fillStyle = c(BAN.metal, style);
    ctx.fill();
    ctx.strokeStyle = ln(style);
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  const pts: Pt[] = [
    P(cam, wx, yBot, z1),
    P(cam, wx, yTop, z1),
    P(cam, wx, yTop, z2),
    P(cam, wx, yBot, z2),
  ];
  const g = ctx.createLinearGradient(0, P(cam, wx, yTop, z1)[1], 0, P(cam, wx, yBot, z1)[1]);
  g.addColorStop(0, c(BAN.towelHi, style));
  g.addColorStop(0.55, c(BAN.towel, style));
  g.addColorStop(1, c(BAN.towelLo, style));
  drawRounded(ctx, pts, g, ln(style), OUT, 8);
  const p1 = P(cam, wx, yTop - 0.02, z1 + 0.12);
  const p2 = P(cam, wx, yTop - 0.02, z2 - 0.12);
  line(ctx, p1, p2, c(BAN.towelLo, style, 0.7), 2.4);
  for (const f of [0.3, 0.55, 0.78]) {
    const zz = z1 + (z2 - z1) * f;
    const a = P(cam, wx, yTop - 0.06, zz);
    const b = P(cam, wx, yBot + 0.05, zz);
    curvePath(ctx, a, [a[0] + 2, (a[1] + b[1]) / 2], b);
    ctx.strokeStyle = c(BAN.towelLo, style, 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const band = faceX(cam, wx - 0.002, yBot + 0.04, yBot + 0.09, z1 + 0.05, z2 - 0.05);
  drawPoly(ctx, band, c(BAN.matSage, style, 0.65), undefined);
}

export function drawBanoFurniture(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  drawBanoMirror(ctx, cam, style);
  drawBathtub(ctx, cam, style);
  drawToilet(ctx, cam, style);
  drawBanoVanity(ctx, cam, style);
  drawBanoTowel(ctx, cam, style);
}
