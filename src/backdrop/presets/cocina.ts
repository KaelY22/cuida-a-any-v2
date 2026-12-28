import { withAlpha } from '../color';
import type { PhaseStyle } from '../lighting';
import type { Camera } from '../projection';
import type { ShellSpec } from '../shells';
import { drawInteriorDoor, strokePts } from '../shell';
import {
  PAL,
  OUT,
  OUT_S,
  P,
  c,
  ln,
  polyPath,
  roundedPath,
  drawPoly,
  drawRounded,
  line,
  curvePath,
  floorShadow,
  box3,
  cyl,
  knob,
  floorQuad,
  type Pt,
} from '../primitives';

const KIT = {
  cabinet: '#f0e4d1',
  cabinetHi: '#fbf4e8',
  cabinetLo: '#d6c2a6',
  cabinetDeep: '#b99f80',
  counter: '#efe6d6',
  counterHi: '#fbf6ec',
  counterEdge: '#cbb89d',
  counterSide: '#d6c6ae',
  wall: '#f8f2e7',
  tileLine: '#d8c7b0',
  steel: '#d7d3cb',
  steelHi: '#f2efea',
  steelLo: '#a6a099',
  steelDeep: '#716c65',
  fridge: '#dfe7d6',
  fridgeHi: '#f4f7ee',
  fridgeLo: '#b9c4b0',
  fridgeSide: '#cbd5c1',
  fridgeDeep: '#93a089',
  handle: '#8a7b68',
  handleHi: '#bcab95',
  oven: '#423d37',
  glass: '#2e2a26',
  knob: '#d9cdbb',
  wood: '#cba980',
  woodLo: '#a9845b',
  towel: '#e8b49c',
  towelHi: '#f8d6c4',
  rug: '#f0e4d3',
  rugFar: '#fbf7ee',
  rugEdge: '#db9f80',
  rugSage: '#c4ceb6',
  note: '#fbf3dc',
};

function faceZ(cam: Camera, x1: number, x2: number, y1: number, y2: number, z: number): Pt[] {
  return [P(cam, x1, y1, z), P(cam, x2, y1, z), P(cam, x2, y2, z), P(cam, x1, y2, z)];
}

function faceX(cam: Camera, x: number, y1: number, y2: number, z1: number, z2: number): Pt[] {
  return [P(cam, x, y1, z1), P(cam, x, y1, z2), P(cam, x, y2, z2), P(cam, x, y2, z1)];
}

function drawCocinaRug(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x1 = -1.25;
  const x2 = 1.25;
  const zF = 1.2;
  const zB = 3.3;
  const pts = floorQuad(cam, x1, x2, zF, zB);
  const stroke = ln(style, 0.85);
  const outer = floorQuad(cam, x1 - 0.04, x2 + 0.04, zF - 0.04, zB + 0.04);
  drawRounded(ctx, outer, c(KIT.rugEdge, style), stroke, OUT, 26);
  drawRounded(ctx, pts, c(KIT.rug, style), stroke, OUT, 24);
  drawPoly(ctx, floorQuad(cam, x1 + 0.14, x2 - 0.14, zF + 0.14, zB - 0.14), c(KIT.rugFar, style), undefined);
  ctx.beginPath();
  polyPath(ctx, floorQuad(cam, x1 + 0.24, x2 - 0.24, zF + 0.24, zB - 0.22));
  ctx.strokeStyle = c(KIT.rugEdge, style, 0.75);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  polyPath(ctx, floorQuad(cam, x1 + 0.42, x2 - 0.42, zF + 0.42, zB - 0.4));
  ctx.strokeStyle = c(KIT.rugSage, style, 0.7);
  ctx.lineWidth = 4;
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const z = zF + 0.62 + i * 0.42;
    line(ctx, P(cam, x1 + 0.5, 0, z), P(cam, x2 - 0.5, 0, z), c(KIT.rugSage, style, 0.35), 2.4);
  }
}

function drawBacksplash(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, spec: ShellSpec): void {
  const z = spec.depth - 0.015;
  const tileH = 0.18;
  const tileW = 0.32;
  const bands: Array<[number, number, number, number]> = [
    [-3.1, -2.3, 0.93, 1.62],
    [-2.3, -1.46, 0.93, 1.5],
    [-1.46, -1.35, 0.93, 1.5],
    [-1.35, 0.1, 0.93, 1.4],
    [0.1, 1.86, 0.93, 1.62],
  ];
  for (const [bx1, bx2, by1, by2] of bands) {
    const base = faceZ(cam, bx1, bx2, by1, by2, z);
    ctx.beginPath();
    polyPath(ctx, base);
    ctx.fillStyle = c(KIT.wall, style, 0.92);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = c(KIT.tileLine, style, 0.65);
    ctx.lineWidth = 2;
    for (let x = bx1; x <= bx2 + 0.001; x += tileW) {
      const a = P(cam, x, by1, z);
      const b = P(cam, x, by2, z);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    for (let y = by1 + tileH; y < by2; y += tileH) {
      const a = P(cam, bx1, y, z);
      const b = P(cam, bx2, y, z);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    ctx.restore();
    const cope = faceZ(cam, bx1, bx2, by2 - 0.025, by2, z - 0.004);
    drawPoly(ctx, cope, withAlpha(c(KIT.cabinetLo, style), 0.7), undefined);
  }
}

function drawUpperCabinet(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  style: PhaseStyle,
  x1: number,
  x2: number,
  y1: number,
  y2: number,
  z1: number,
  z2: number,
  doors: number,
): void {
  const sideX = (x1 + x2) / 2 < 0 ? x2 : x1;
  const side = faceX(cam, sideX, y1, y2, z1, z2);
  drawPoly(ctx, side, c(KIT.cabinetLo, style), ln(style), OUT);
  const front = faceZ(cam, x1, x2, y1, y2, z1);
  drawRounded(ctx, front, c(KIT.cabinet, style), ln(style), OUT, 8);
  const inset = 0.07;
  const doorW = (x2 - x1) / doors;
  for (let i = 0; i < doors; i++) {
    const dx1 = x1 + i * doorW + inset * 0.55;
    const dx2 = x1 + (i + 1) * doorW - inset * 0.55;
    const door = faceZ(cam, dx1, dx2, y1 + inset, y2 - inset, z1 - 0.006);
    drawRounded(ctx, door, c(KIT.cabinetHi, style), ln(style, 0.55), 2.6, 7);
    const hx = i % 2 === 0 ? dx2 - 0.06 : dx1 + 0.06;
    knob(ctx, cam, style, hx, y1 + 0.13, z1 - 0.012, 5.5, KIT.handle);
  }
  const topShade = faceZ(cam, x1, x2, y2 - 0.06, y2, z1 - 0.004);
  drawPoly(ctx, topShade, withAlpha(c(KIT.cabinetLo, style), 0.55), undefined);
}

function drawLeftUpperCabinet(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, z1: number, z2: number): void {
  const xFront = -2.93;
  const xBack = -3.2;
  const y1 = 1.46;
  const y2 = 2.36;
  const shadow = faceX(cam, xBack + 0.008, y1 - 0.26, y1, z1 - 0.06, z2);
  const sTop = P(cam, xBack + 0.008, y1, z2);
  const sBot = P(cam, xBack + 0.008, y1 - 0.26, z2);
  const sg = ctx.createLinearGradient(0, sTop[1], 0, sBot[1]);
  sg.addColorStop(0, withAlpha(c(PAL.shadow, style), 0.14));
  sg.addColorStop(1, withAlpha(c(PAL.shadow, style), 0));
  ctx.beginPath();
  polyPath(ctx, shadow);
  ctx.fillStyle = sg;
  ctx.fill();
  const face = faceX(cam, xFront, y1, y2, z1, z2);
  drawRounded(ctx, face, c(KIT.cabinet, style), ln(style), OUT, 8);
  const near = faceZ(cam, xBack, xFront, y1, y2, z1);
  drawPoly(ctx, near, c(KIT.cabinetLo, style), ln(style), OUT);
  const doors = 3;
  const doorZ = (z2 - z1) / doors;
  for (let i = 0; i < doors; i++) {
    const dz1 = z1 + i * doorZ + 0.045;
    const dz2 = z1 + (i + 1) * doorZ - 0.045;
    const door = faceX(cam, xFront - 0.005, y1 + 0.075, y2 - 0.075, dz1, dz2);
    drawRounded(ctx, door, c(KIT.cabinetHi, style), ln(style, 0.5), 2.4, 7);
    const hz = i % 2 === 0 ? dz2 - 0.05 : dz1 + 0.05;
    knob(ctx, cam, style, xFront - 0.012, y1 + 0.14, hz, 5.5, KIT.handle);
  }
}

function drawBaseRun(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, x1: number, x2: number, z1: number, z2: number, topY: number): void {
  floorShadow(ctx, cam, style, (x1 + x2) / 2, z1 + 0.1, (x2 - x1) * 0.5, 0.22, 0.12);
  box3(ctx, cam, style, { x1: x1 + 0.02, x2: x2 - 0.02, y1: 0, y2: 0.09, z1: z1 + 0.07, z2 }, { front: KIT.cabinetDeep, top: KIT.cabinetDeep, side: KIT.cabinetDeep }, 2, OUT_S);
  box3(ctx, cam, style, { x1, x2, y1: 0.08, y2: topY, z1, z2 }, { front: KIT.cabinet, top: KIT.cabinetLo, side: KIT.cabinetLo }, 7);
  const doors = Math.max(2, Math.round((x2 - x1) / 0.68));
  const doorW = (x2 - x1) / doors;
  for (let i = 0; i < doors; i++) {
    const dx1 = x1 + i * doorW + 0.035;
    const dx2 = x1 + (i + 1) * doorW - 0.035;
    const door = faceZ(cam, dx1, dx2, 0.12, topY - 0.06, z1 - 0.006);
    drawRounded(ctx, door, c(KIT.cabinetHi, style), ln(style, 0.5), 2.4, 6);
    const hx = i % 2 === 0 ? dx2 - 0.055 : dx1 + 0.055;
    knob(ctx, cam, style, hx, topY - 0.18, z1 - 0.012, 5, KIT.handle);
  }
}

function drawTilesCounter(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, x1: number, x2: number, z1: number, z2: number, y1: number, y2: number): void {
  box3(ctx, cam, style, { x1: x1 - 0.03, x2: x2 + 0.03, y1, y2, z1: z1 - 0.05, z2: z2 + 0.03 }, { front: KIT.counterSide, top: KIT.counter, side: KIT.counterSide }, 6);
  const strip = faceZ(cam, x1 - 0.03, x2 + 0.03, y2 - 0.018, y2, z1 - 0.052);
  drawPoly(ctx, strip, c(KIT.counterHi, style, 0.75), undefined);
}

function drawLeftRun(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, spec: ShellSpec): void {
  const x1 = -3.2;
  const x2 = -2.58;
  const z1 = 3.45;
  const z2 = spec.depth - 0.05;
  const topY = 0.89;
  floorShadow(ctx, cam, style, -2.75, 4.7, 0.55, 1.35, 0.12);
  box3(ctx, cam, style, { x1, x2: x2 - 0.06, y1: 0, y2: 0.09, z1, z2 }, { front: KIT.cabinetDeep, top: KIT.cabinetDeep, side: KIT.cabinetDeep }, 2, OUT_S);
  box3(ctx, cam, style, { x1, x2, y1: 0.08, y2: topY, z1, z2 }, { front: KIT.cabinet, top: KIT.cabinetLo, side: KIT.cabinetLo }, 7);
  const face = faceX(cam, x2 + 0.006, 0.12, topY - 0.06, z1 + 0.55, z2 - 0.12);
  drawPoly(ctx, face, c(KIT.cabinet, style), undefined);
  const doors: Array<[number, number]> = [
    [z1 + 0.08, z1 + 0.62],
    [z1 + 0.68, z1 + 1.36],
    [z1 + 1.42, z2 - 0.06],
  ];
  for (const [dz1, dz2] of doors) {
    const door = faceX(cam, x2 + 0.008, 0.13, topY - 0.07, dz1, dz2);
    drawRounded(ctx, door, c(KIT.cabinetHi, style), ln(style, 0.5), 2.4, 6);
    knob(ctx, cam, style, x2 + 0.016, topY - 0.18, dz2 - 0.07, 5, KIT.handle);
  }
  box3(ctx, cam, style, { x1: x1 - 0.02, x2: x2 + 0.06, y1: topY, y2: 0.94, z1: z1 - 0.05, z2: spec.depth + 0.02 }, { front: KIT.counterSide, top: KIT.counter, side: KIT.counterSide }, 6);
  const strip = faceX(cam, x2 + 0.058, 0.922, 0.94, z1 - 0.05, spec.depth + 0.02);
  drawPoly(ctx, strip, c(KIT.counterHi, style, 0.75), undefined);
}

function drawStove(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x1 = -2.28;
  const x2 = -1.46;
  const z1 = 5.55;
  const z2 = 6.14;
  const topY = 0.93;
  floorShadow(ctx, cam, style, (x1 + x2) / 2, z1 + 0.1, 0.42, 0.22, 0.14);
  box3(ctx, cam, style, { x1, x2, y1: 0.07, y2: topY, z1, z2 }, { front: KIT.steel, top: KIT.steelHi, side: KIT.steelLo }, 7);
  box3(ctx, cam, style, { x1: x1 + 0.03, x2: x2 - 0.03, y1: 0, y2: 0.08, z1: z1 + 0.06, z2 }, { front: KIT.steelDeep, top: KIT.steelDeep, side: KIT.steelDeep }, 2, OUT_S);
  const oven = faceZ(cam, x1 + 0.1, x2 - 0.1, 0.16, 0.66, z1 - 0.006);
  drawRounded(ctx, oven, c(KIT.oven, style), ln(style), 3, 10);
  const glass = faceZ(cam, x1 + 0.16, x2 - 0.16, 0.23, 0.58, z1 - 0.012);
  drawRounded(ctx, glass, c(KIT.glass, style), withAlpha(c(PAL.paper, style), 0.14), 2.2, 8);
  const sheenA = P(cam, x1 + 0.2, 0.3, z1 - 0.014);
  const sheenB = P(cam, x1 + 0.34, 0.5, z1 - 0.014);
  line(ctx, sheenA, sheenB, c(PAL.paper, style, 0.16), 4);
  const barA = P(cam, x1 + 0.14, 0.74, z1 - 0.02);
  const barB = P(cam, x2 - 0.14, 0.74, z1 - 0.02);
  strokePts(ctx, [barA, barB], ln(style), 12);
  strokePts(ctx, [barA, barB], c(KIT.steelHi, style), 7);
  const knobs: Array<[number, string]> = [[-2.12, 'l'], [-1.94, 'r'], [-1.76, 'l'], [-1.6, 'r']];
  for (const [kx] of knobs) {
    knob(ctx, cam, style, kx, 0.84, z1 - 0.01, 6.5, KIT.knob);
  }
  const top = [
    P(cam, x1 + 0.04, topY, z1 - 0.01),
    P(cam, x2 - 0.04, topY, z1 - 0.01),
    P(cam, x2 - 0.04, topY, z2 - 0.02),
    P(cam, x1 + 0.04, topY, z2 - 0.02),
  ];
  drawRounded(ctx, top, c(KIT.steelHi, style), ln(style), OUT, 10);
  for (const [bx, bz, br] of [[-2.02, 5.76, 0.115], [-1.7, 5.76, 0.1], [-2.02, 6.0, 0.1], [-1.7, 6.0, 0.115]] as const) {
    const p = P(cam, bx, topY, bz);
    const rx = (cam.focal * br) / bz;
    const ry = Math.max(2, (rx * (cam.eyeY - topY)) / bz);
    ctx.beginPath();
    ctx.ellipse(p[0], p[1], rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = c(KIT.steelLo, style);
    ctx.fill();
    ctx.strokeStyle = ln(style, 0.55);
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(p[0], p[1], rx * 0.52, ry * 0.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = c(KIT.steelDeep, style, 0.55);
    ctx.fill();
  }
}

function drawHood(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, spec: ShellSpec): void {
  const x1 = -2.26;
  const x2 = -1.48;
  const z1 = 5.8;
  const z2 = 6.16;
  const yBot = 1.55;
  const yTop = 1.84;
  const ductX1 = -1.97;
  const ductX2 = -1.77;
  const ductZ1 = 5.96;
  const ceilY = spec.height;
  const wall = spec.depth;
  const ductSide = faceX(cam, ductX2, yTop - 0.05, ceilY, ductZ1, wall);
  drawPoly(ctx, ductSide, c(KIT.cabinetLo, style), ln(style), OUT);
  const ductFront = faceZ(cam, ductX1, ductX2, yTop - 0.05, ceilY, ductZ1);
  drawRounded(ctx, ductFront, c(KIT.cabinet, style), ln(style), OUT, 5);
  const ductHi = faceZ(cam, ductX1 + 0.035, ductX1 + 0.07, yTop + 0.08, ceilY - 0.08, ductZ1 - 0.003);
  drawPoly(ctx, ductHi, c(KIT.cabinetHi, style, 0.55), undefined);
  const collarSide = faceX(cam, ductX2 + 0.03, ceilY - 0.075, ceilY, ductZ1 - 0.015, wall);
  drawPoly(ctx, collarSide, c(KIT.cabinetLo, style), ln(style), 2.4);
  const collar = faceZ(cam, ductX1 - 0.03, ductX2 + 0.03, ceilY - 0.075, ceilY, ductZ1 - 0.015);
  drawRounded(ctx, collar, c(KIT.cabinetLo, style), ln(style), 4, 4);
  const canopyFront = faceZ(cam, x1, x2, yBot, yTop, z1);
  const canopySide = faceX(cam, x2, yBot, yTop, z1, z2);
  const under = faceZ(cam, x1 + 0.03, x2 - 0.03, yBot - 0.075, yBot, z1 + 0.03);
  drawPoly(ctx, under, c(KIT.steelLo, style), ln(style), OUT);
  drawPoly(ctx, canopySide, c(KIT.cabinetLo, style), ln(style), OUT);
  drawRounded(ctx, canopyFront, c(KIT.cabinet, style), ln(style), OUT, 8);
  const band = faceZ(cam, x1 + 0.05, x2 - 0.05, yBot + 0.03, yBot + 0.07, z1 - 0.005);
  drawPoly(ctx, band, c(KIT.steelHi, style, 0.85), undefined);
  const flangeSide = faceX(cam, ductX2 + 0.025, yTop - 0.01, yTop + 0.055, ductZ1 - 0.02, ductZ1 + 0.05);
  drawPoly(ctx, flangeSide, c(KIT.cabinetDeep, style), ln(style, 0.8), 2.4);
  const flange = faceZ(cam, ductX1 - 0.025, ductX2 + 0.025, yTop - 0.01, yTop + 0.055, ductZ1 - 0.02);
  drawRounded(ctx, flange, c(KIT.steel, style), ln(style, 0.8), 2.8, 4);
}

function drawSink(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const cx1 = -1.22;
  const cx2 = -0.2;
  const cz1 = 5.68;
  const y = 0.932;
  const rim = faceZ(cam, cx1, cx2, y, y + 0.012, cz1);
  const basin = faceZ(cam, cx1 + 0.06, cx2 - 0.06, y + 0.004, y + 0.01, cz1 + 0.06);
  drawPoly(ctx, rim, c(KIT.steelHi, style), ln(style), OUT_S);
  drawPoly(ctx, basin, c(KIT.steelLo, style, 0.7), ln(style, 0.55), OUT_S);
  const drain = P(cam, -0.71, y + 0.011, 5.86);
  ctx.beginPath();
  ctx.ellipse(drain[0], drain[1], 9, 4, 0, 0, Math.PI * 2);
  ctx.fillStyle = c(KIT.steelDeep, style, 0.8);
  ctx.fill();
  const fx = -0.76;
  const fBase = P(cam, fx, 0.94, 6.12);
  const fCtrl = P(cam, fx, 1.22, 6.12);
  const fMid = P(cam, fx, 1.16, 6.1);
  const fTip = P(cam, fx, 1.1, 5.98);
  curvePath(ctx, fBase, fCtrl, fMid);
  ctx.strokeStyle = ln(style);
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.stroke();
  curvePath(ctx, fBase, fCtrl, fMid);
  ctx.strokeStyle = c(KIT.steelHi, style);
  ctx.lineWidth = 7.5;
  ctx.stroke();
  curvePath(ctx, fMid, P(cam, fx, 1.2, 6.03), fTip);
  ctx.strokeStyle = ln(style);
  ctx.lineWidth = 13;
  ctx.stroke();
  curvePath(ctx, fMid, P(cam, fx, 1.2, 6.03), fTip);
  ctx.strokeStyle = c(KIT.steelHi, style);
  ctx.lineWidth = 7.5;
  ctx.stroke();
  const base = P(cam, fx, 0.94, 6.12);
  ctx.beginPath();
  ctx.ellipse(base[0], base[1], 16, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = c(KIT.steel, style);
  ctx.fill();
  ctx.strokeStyle = ln(style, 0.8);
  ctx.lineWidth = 2.2;
  ctx.stroke();
}

function drawMicrowave(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x1 = 0.84;
  const x2 = 1.64;
  const y1 = 0.94;
  const y2 = 1.24;
  const z1 = 5.7;
  const z2 = 6.06;
  box3(ctx, cam, style, { x1, x2, y1, y2, z1, z2 }, { front: KIT.cabinet, top: KIT.cabinetHi, side: KIT.cabinetLo }, 8);
  const glass = faceZ(cam, x1 + 0.07, x2 - 0.2, y1 + 0.06, y2 - 0.06, z1 - 0.006);
  drawRounded(ctx, glass, c(KIT.glass, style), ln(style), 3, 8);
  ctx.save();
  ctx.beginPath();
  polyPath(ctx, glass);
  ctx.clip();
  const gx1 = Math.min(glass[0]![0], glass[3]![0]);
  const gy1 = Math.min(glass[0]![1], glass[1]![1]);
  const gw = Math.max(glass[1]![0], glass[2]![0]) - gx1;
  const gh = Math.max(glass[3]![1], glass[2]![1]) - gy1;
  const sheen = ctx.createLinearGradient(gx1, gy1, gx1 + gw * 0.85, gy1 + gh);
  sheen.addColorStop(0, c(PAL.paper, style, 0.28));
  sheen.addColorStop(0.36, c(PAL.paper, style, 0.08));
  sheen.addColorStop(0.56, c(PAL.paper, style, 0.02));
  sheen.addColorStop(0.76, c(PAL.paper, style, 0.16));
  sheen.addColorStop(0.86, c(PAL.paper, style, 0.04));
  sheen.addColorStop(1, c(PAL.paper, style, 0));
  ctx.fillStyle = sheen;
  ctx.fillRect(gx1, gy1, gw, gh);
  ctx.restore();
  const handle = faceZ(cam, x2 - 0.16, x2 - 0.11, y1 + 0.06, y2 - 0.06, z1 - 0.008);
  drawRounded(ctx, handle, c(KIT.handle, style), ln(style, 0.8), 2, 4);
  const btn = faceZ(cam, x2 - 0.1, x2 - 0.04, y1 + 0.08, y1 + 0.2, z1 - 0.007);
  drawRounded(ctx, btn, c(KIT.steel, style), ln(style, 0.7), 2, 3);
  knob(ctx, cam, style, x2 - 0.07, y1 + 0.15, z1 - 0.012, 4.5, KIT.handle);
}

function drawCounterDetails(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const top = 0.935;
  const plateX = 0.34;
  const plateZ = 5.82;
  for (let i = 0; i < 3; i++) {
    cyl(ctx, cam, style, {
      x: plateX,
      z: plateZ,
      rTop: 0.14 - i * 0.004,
      rBot: 0.13 - i * 0.004,
      yTop: top + 0.022 + i * 0.022,
      yBot: top + i * 0.022,
      top: PAL.ceramic,
      side: PAL.ceramicShade,
      lw: OUT_S,
    });
  }
  cyl(ctx, cam, style, { x: 0.62, z: 5.72, rTop: 0.055, rBot: 0.048, yTop: top + 0.095, yBot: top, top: PAL.paper, side: PAL.pillow, lw: OUT_S });
  const mug = P(cam, 0.62, top + 0.095, 5.72);
  const mugRx = (cam.focal * 0.055) / 5.72;
  curvePath(ctx, [mug[0] + mugRx - 1, mug[1] + 2], [mug[0] + mugRx + 14, mug[1] + 7], [mug[0] + mugRx - 1, mug[1] + 15]);
  ctx.strokeStyle = ln(style);
  ctx.lineWidth = 8;
  ctx.stroke();
  curvePath(ctx, [mug[0] + mugRx - 1, mug[1] + 2], [mug[0] + mugRx + 14, mug[1] + 7], [mug[0] + mugRx - 1, mug[1] + 15]);
  ctx.strokeStyle = c(PAL.pillow, style);
  ctx.lineWidth = 4;
  ctx.stroke();
  cyl(ctx, cam, style, { x: -0.85, z: 5.7, rTop: 0.032, rBot: 0.038, yTop: top + 0.14, yBot: top, top: PAL.paper, side: PAL.sage, lw: OUT_S });
  box3(ctx, cam, style, { x1: -0.885, x2: -0.815, y1: top + 0.14, y2: top + 0.17, z1: 5.745, z2: 5.765 }, { front: KIT.handle, top: KIT.handleHi, side: KIT.handle }, 2, OUT_S);
  for (const [jx, jz, jr, jh, col] of [[-2.92, 4.32, 0.075, 0.19, PAL.sage], [-2.92, 4.6, 0.065, 0.15, PAL.pillow]] as const) {
    cyl(ctx, cam, style, { x: jx, z: jz, rTop: jr, rBot: jr * 0.94, yTop: 0.94 + jh, yBot: 0.94, top: PAL.paper, side: col, lw: 2 });
    cyl(ctx, cam, style, { x: jx, z: jz, rTop: jr * 0.8, rBot: jr * 0.8, yTop: 0.94 + jh + 0.035, yBot: 0.94 + jh, top: KIT.handleHi, side: KIT.handle, lw: 2 });
  }
  drawToaster(ctx, cam, style);
}

function drawToaster(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x1 = -3.06;
  const x2 = -2.74;
  const y1 = 0.94;
  const y2 = 1.1;
  const z1 = 4.82;
  const z2 = 5.02;
  const bulge = 9;
  const flb = P(cam, x1, y1, z1);
  const frb = P(cam, x2, y1, z1);
  const brb = P(cam, x2, y1, z2);
  const flt = P(cam, x1, y2, z1);
  const frt = P(cam, x2, y2, z1);
  const brtBase = P(cam, x2, y2, z2);
  const bltBase = P(cam, x1, y2, z2);
  const brt: Pt = [brtBase[0], brtBase[1] - bulge];
  const blt: Pt = [bltBase[0], bltBase[1] - bulge];
  const silhouette: Pt[] = [flb, frb, brb, brt, blt, flt];
  ctx.beginPath();
  roundedPath(ctx, silhouette, 10);
  ctx.fillStyle = c(PAL.ceramic, style);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  roundedPath(ctx, silhouette, 10);
  ctx.clip();
  drawPoly(ctx, [frb, brb, brt, frt], c(PAL.ceramicShade, style));
  drawPoly(ctx, [flb, frb, frt, flt], c(PAL.paper, style));
  const slotPt = (x: number, z: number): Pt => {
    const p = P(cam, x, y2, z);
    const t = (z - z1) / (z2 - z1);
    return [p[0], p[1] - bulge * Math.pow(t, 1.1)];
  };
  for (const cx of [-2.995, -2.805]) {
    const sz1 = z1 + 0.065;
    const sz2 = z2 - 0.03;
    const slot: Pt[] = [
      slotPt(cx - 0.023, sz1),
      slotPt(cx + 0.023, sz1),
      slotPt(cx + 0.023, sz2),
      slotPt(cx - 0.023, sz2),
    ];
    drawRounded(ctx, slot, c(KIT.glass, style), ln(style, 0.6), 1.4, 4);
    const lipA = slotPt(cx - 0.014, sz1 + 0.014);
    const lipB = slotPt(cx + 0.014, sz1 + 0.014);
    line(ctx, lipA, lipB, c(PAL.paper, style, 0.22), 1.3);
  }
  line(ctx, frt, frb, ln(style, 0.5), 1.8);
  line(ctx, frt, brt, ln(style, 0.5), 1.8);
  line(ctx, flt, frt, ln(style, 0.4), 1.5);
  ctx.restore();
  ctx.beginPath();
  roundedPath(ctx, silhouette, 10);
  ctx.strokeStyle = ln(style);
  ctx.lineWidth = OUT_S;
  ctx.lineJoin = 'round';
  ctx.stroke();
  const track = faceX(cam, x2 + 0.004, 0.985, 1.06, 4.93, 4.96);
  drawRounded(ctx, track, c(PAL.ceramic, style), ln(style, 0.55), 1.4, 3);
  const leverBase = P(cam, x2 + 0.012, 1.035, 4.945);
  const leverTip = P(cam, x2 + 0.05, 1.045, 4.945);
  strokePts(ctx, [leverBase, leverTip], ln(style), 4.8);
  strokePts(ctx, [leverBase, leverTip], c(KIT.handle, style), 2.5);
}

function drawFridge(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x1 = 1.98;
  const x2 = 2.92;
  const z1 = 5.1;
  const z2 = 5.95;
  const y1 = 0.1;
  const y2 = 1.98;
  floorShadow(ctx, cam, style, (x1 + x2) / 2, z1 + 0.22, 0.62, 0.38, 0.2);
  floorShadow(ctx, cam, style, (x1 + x2) / 2, z1 + 0.18, 0.5, 0.28, 0.22);
  for (const fx of [x1 + 0.14, x2 - 0.2]) {
    box3(ctx, cam, style, { x1: fx, x2: fx + 0.07, y1: 0, y2: y1 + 0.01, z1: z1 + 0.05, z2: z1 + 0.12 }, { front: KIT.steelDeep, top: KIT.steelDeep, side: KIT.steelDeep }, 2, OUT_S);
  }
  const side = faceX(cam, x1, y1, y2, z1, z2);
  drawRounded(ctx, side, c(KIT.fridgeSide, style), ln(style), OUT, 14);
  const sideShade = faceX(cam, x1, y1 + 0.6, y2, z1 + 0.03, z2 - 0.03);
  drawPoly(ctx, sideShade, c(KIT.fridgeLo, style, 0.22), undefined);
  const front = faceZ(cam, x1, x2, y1, y2, z1);
  drawRounded(ctx, front, c(KIT.fridge, style), ln(style), OUT, 26);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(front[0]![0], front[0]![1]);
  ctx.lineTo(front[1]![0], front[1]![1]);
  ctx.lineTo(front[2]![0], front[2]![1]);
  ctx.lineTo(front[3]![0], front[3]![1]);
  ctx.closePath();
  ctx.clip();
  const sheen = ctx.createLinearGradient(front[0]![0], 0, front[1]![0], 0);
  sheen.addColorStop(0, c(KIT.fridgeHi, style, 0.85));
  sheen.addColorStop(0.45, c(KIT.fridgeHi, style, 0));
  sheen.addColorStop(1, c(KIT.fridgeLo, style, 0.3));
  ctx.fillStyle = sheen;
  ctx.fillRect(Math.min(front[0]![0], front[3]![0]), Math.min(front[3]![1], front[2]![1]), front[1]![0] - front[0]![0], front[0]![1] - front[3]![1]);
  ctx.restore();
  const splitY = 1.4;
  const split = faceZ(cam, x1 + 0.05, x2 - 0.05, splitY - 0.018, splitY + 0.018, z1 - 0.006);
  drawRounded(ctx, split, c(KIT.fridgeLo, style, 0.9), ln(style, 0.55), 2, 4);
  const doorInset = (dy1: number, dy2: number): void => {
    const door = faceZ(cam, x1 + 0.07, x2 - 0.07, dy1, dy2, z1 - 0.004);
    drawRounded(ctx, door, c(KIT.fridgeHi, style, 0.38), ln(style, 0.35), 2.2, 12);
  };
  doorInset(y1 + 0.08, splitY - 0.07);
  doorInset(splitY + 0.08, y2 - 0.1);
  const handleX = x1 + 0.14;
  const hTopA = P(cam, handleX, splitY + 0.12, z1 - 0.03);
  const hTopB = P(cam, handleX, splitY + 0.46, z1 - 0.03);
  strokePts(ctx, [hTopA, hTopB], ln(style), 9);
  strokePts(ctx, [hTopA, hTopB], c(KIT.handle, style), 4.8);
  const hBotA = P(cam, handleX, y1 + 0.66, z1 - 0.03);
  const hBotB = P(cam, handleX, y1 + 1.06, z1 - 0.03);
  strokePts(ctx, [hBotA, hBotB], ln(style), 9);
  strokePts(ctx, [hBotA, hBotB], c(KIT.handle, style), 4.8);
  const note = faceZ(cam, x1 + 0.48, x1 + 0.74, 0.68, 0.94, z1 - 0.008);
  drawRounded(ctx, note, c(KIT.note, style), ln(style, 0.5), 1.8, 4);
  line(ctx, P(cam, x1 + 0.53, 0.845, z1 - 0.012), P(cam, x1 + 0.69, 0.845, z1 - 0.012), c(KIT.tileLine, style, 0.85), 1.9);
  line(ctx, P(cam, x1 + 0.53, 0.765, z1 - 0.012), P(cam, x1 + 0.66, 0.765, z1 - 0.012), c(KIT.tileLine, style, 0.85), 1.9);
}

export function drawCocinaShellDecor(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  drawInteriorDoor(ctx, spec, style);
}

export function drawCocinaFloor(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  drawCocinaRug(ctx, cam, style);
  floorShadow(ctx, cam, style, 0, 2.29, 0.44, 0.16, 0.18);
}

export function drawCocinaFurniture(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  drawBacksplash(ctx, cam, style, spec);
  drawLeftUpperCabinet(ctx, cam, style, 3.96, spec.depth);
  drawUpperCabinet(ctx, cam, style, 0.36, 1.84, 1.46, 2.36, 5.96, spec.depth, 2);
  drawHood(ctx, cam, style, spec);
  drawStove(ctx, cam, style);
  drawBaseRun(ctx, cam, style, -1.46, 1.82, 5.55, spec.depth - 0.02, 0.89);
  drawTilesCounter(ctx, cam, style, -1.46, 1.82, 5.55, spec.depth - 0.02, 0.89, 0.93);
  drawLeftRun(ctx, cam, style, spec);
  drawSink(ctx, cam, style);
  drawMicrowave(ctx, cam, style);
  drawCounterDetails(ctx, cam, style);
  drawFridge(ctx, cam, style);
}

export function drawCocinaForeground(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const x1 = -0.54;
  const x2 = 0.54;
  const zFront = 1.84;
  const zBack = 2.2;
  const topY = 0.46;
  const slab = 0.065;
  const legH = topY - slab;
  const legs: Array<[number, number, number, number, string, string]> = [
    [0.425, 0.5, 2.09, 2.17, KIT.cabinetLo, KIT.cabinetDeep],
    [-0.5, -0.425, 2.09, 2.17, KIT.cabinetLo, KIT.cabinetDeep],
    [0.42, 0.5, 1.9, 1.985, KIT.cabinet, KIT.cabinetLo],
    [-0.5, -0.42, 1.9, 1.985, KIT.cabinet, KIT.cabinetLo],
  ];
  for (const [lx1, lx2, lz1, lz2] of legs) {
    const front = lz1 < 2;
    floorShadow(ctx, cam, style, (lx1 + lx2) / 2, lz1 + (lz2 - lz1) / 2, front ? 0.13 : 0.11, front ? 0.06 : 0.045, front ? 0.2 : 0.14);
  }
  for (const [lx1, lx2, lz1, lz2, front, side] of legs) {
    box3(ctx, cam, style, { x1: lx1, x2: lx2, y1: 0, y2: legH, z1: lz1, z2: lz2 }, { front, top: side, side }, 2.6, OUT);
  }
  const slabFront = faceZ(cam, x1, x2, legH, topY, zFront);
  drawRounded(ctx, slabFront, c(KIT.counterSide, style), ln(style), OUT, 9);
  const topPts = [
    P(cam, x1, topY, zFront),
    P(cam, x2, topY, zFront),
    P(cam, x2, topY, zBack),
    P(cam, x1, topY, zBack),
  ];
  drawRounded(ctx, topPts, c(KIT.counter, style), ln(style), OUT, 18);
  const topSheen = [
    P(cam, x1 + 0.07, topY - 0.002, zFront + 0.05),
    P(cam, x2 - 0.07, topY - 0.002, zFront + 0.05),
    P(cam, x2 - 0.1, topY - 0.002, zBack - 0.05),
    P(cam, x1 + 0.1, topY - 0.002, zBack - 0.05),
  ];
  drawPoly(ctx, topSheen, c(KIT.counterHi, style, 0.55), undefined);
  const towelX1 = -0.44;
  const towelX2 = -0.27;
  const tL = P(cam, towelX1, topY + 0.001, zFront - 0.008);
  const tR = P(cam, towelX2, topY + 0.001, zFront - 0.008);
  const hang = 0.13;
  const bR = P(cam, towelX2 + 0.018, legH - hang + 0.025, zFront - 0.012);
  const bL = P(cam, towelX1 - 0.012, legH - hang, zFront - 0.012);
  ctx.beginPath();
  ctx.moveTo(tL[0], tL[1]);
  ctx.quadraticCurveTo((tL[0] + tR[0]) / 2, tL[1] - 3, tR[0], tR[1]);
  ctx.quadraticCurveTo((tR[0] + bR[0]) / 2 + 7, (tR[1] + bR[1]) / 2, bR[0], bR[1]);
  ctx.quadraticCurveTo((bL[0] + bR[0]) / 2 + 4, (bL[1] + bR[1]) / 2 + 9, bL[0], bL[1]);
  ctx.quadraticCurveTo((tL[0] + bL[0]) / 2 - 6, (tL[1] + bL[1]) / 2, tL[0], tL[1]);
  ctx.closePath();
  ctx.fillStyle = c(KIT.towel, style);
  ctx.fill();
  ctx.strokeStyle = ln(style);
  ctx.lineWidth = 2.8;
  ctx.lineJoin = 'round';
  ctx.stroke();
  const foldA = P(cam, (towelX1 + towelX2) / 2 + 0.04, topY - slab * 0.3, zFront - 0.008);
  const foldB = P(cam, (towelX1 + towelX2) / 2 + 0.055, legH - hang + 0.055, zFront - 0.014);
  line(ctx, foldA, foldB, withAlpha(c(KIT.rugEdge, style), 0.5), 2);
  const stL = P(cam, towelX1 + 0.025, legH - hang + 0.05, zFront - 0.013);
  const stR = P(cam, towelX2 - 0.005, legH - hang + 0.052, zFront - 0.013);
  const stC = P(cam, (towelX1 + towelX2) / 2 + 0.02, legH - hang + 0.037, zFront - 0.013);
  ctx.beginPath();
  ctx.moveTo(stL[0], stL[1]);
  ctx.quadraticCurveTo(stC[0], stC[1], stR[0], stR[1]);
  ctx.strokeStyle = withAlpha(c(KIT.towelHi, style), 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
}
