import { withAlpha } from '../color';
import type { PhaseStyle } from '../lighting';
import type { Camera } from '../projection';
import type { ShellSpec } from '../shells';
import { drawInteriorDoor } from '../shell';
import {
  PAL, OUT, OUT_S, P, c, ln, polyPath, roundedPath, drawPoly, drawRounded, line, curvePath, floorShadow, box3, cyl, knob, floorQuad,
  type Pt,
} from '../primitives';

const HAB = {
  wood: '#c9a77d',
  woodHi: '#e6cda8',
  woodLo: '#a8855e',
  woodDeep: '#8a6a48',
  panel: '#f2e7d5',
  panelHi: '#fbf5e9',
  panelLo: '#e2d2b8',
  side: '#d6c2a4',
  sheet: '#faf3e7',
  sheetLo: '#e7dccb',
  duvet: '#f5eddf',
  duvetHi: '#fdf9f0',
  duvetLo: '#dfd2be',
  pillow: '#fcf6eb',
  pillowLo: '#e7dac7',
  shade: '#f6e3c5',
  shadeLo: '#e4c9a2',
  mirrorHi: '#f2f6f6',
  mirrorMid: '#dce6e9',
  mirrorLo: '#c2d0d6',
  laptop: '#dcd8d0',
  laptopLo: '#b9b4ab',
  laptopDark: '#3f3a35',
  screenTop: '#e9f3f9',
  screenBot: '#c7dbe7',
};

function faceZ(cam: Camera, x1: number, x2: number, y1: number, y2: number, z: number): Pt[] {
  return [P(cam, x1, y1, z), P(cam, x2, y1, z), P(cam, x2, y2, z), P(cam, x1, y2, z)];
}

function faceX(cam: Camera, x: number, y1: number, y2: number, z1: number, z2: number): Pt[] {
  return [P(cam, x, y1, z1), P(cam, x, y1, z2), P(cam, x, y2, z2), P(cam, x, y2, z1)];
}

function drawHabitacionRug(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x1 = -1.72;
  const x2 = 1.72;
  const zF = 1.0;
  const zB = 3.62;
  const stroke = ln(style, 0.85);
  drawPoly(ctx, floorQuad(cam, x1, x2, zF, zB), c(PAL.rug, style), stroke, OUT);
  drawPoly(ctx, floorQuad(cam, x1 + 0.14, x2 - 0.14, zF + 0.14, zB - 0.12), c(PAL.rugFar, style), undefined);
  ctx.beginPath();
  polyPath(ctx, floorQuad(cam, x1 + 0.1, x2 - 0.1, zF + 0.1, zB - 0.1));
  ctx.strokeStyle = c(PAL.rugEdge, style, 0.9);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  polyPath(ctx, floorQuad(cam, x1 + 0.29, x2 - 0.29, zF + 0.27, zB - 0.25));
  ctx.strokeStyle = c(PAL.rugSage, style, 0.75);
  ctx.lineWidth = 5.5;
  ctx.stroke();
  ctx.beginPath();
  polyPath(ctx, floorQuad(cam, x1 + 0.36, x2 - 0.36, zF + 0.34, zB - 0.32));
  ctx.strokeStyle = c(PAL.oakDark, style, 0.35);
  ctx.lineWidth = 2.4;
  ctx.stroke();
  const fringe = c(PAL.rugEdge, style, 0.9);
  for (let z = zF + 0.1; z < zB - 0.04; z += 0.11) {
    line(ctx, P(cam, x1, 0, z), P(cam, x1 - 0.1, 0, z + 0.005), fringe, 2.4);
    line(ctx, P(cam, x2, 0, z), P(cam, x2 + 0.1, 0, z + 0.005), fringe, 2.4);
  }
}

function drawWardrobe(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x1 = -3.02;
  const x2 = -1.56;
  const z1 = 5.18;
  const z2 = 6.14;
  floorShadow(ctx, cam, style, -2.29, 5.68, 0.9, 0.64, 0.17);
  floorShadow(ctx, cam, style, -2.3, 5.32, 0.84, 0.3, 0.15);
  for (const fx of [x1 + 0.11, x2 - 0.11]) {
    box3(
      ctx, cam, style,
      { x1: fx - 0.055, x2: fx + 0.055, y1: 0, y2: 0.12, z1: z1 + 0.05, z2: z1 + 0.16 },
      { front: HAB.woodLo, top: HAB.wood, side: HAB.woodDeep },
      3, OUT_S,
    );
  }
  box3(
    ctx, cam, style,
    { x1, x2, y1: 0.1, y2: 2.16, z1, z2 },
    { front: HAB.panel, top: HAB.wood, side: HAB.side },
    10, OUT,
  );
  box3(
    ctx, cam, style,
    { x1: x1 - 0.03, x2: x2 + 0.03, y1: 0.1, y2: 0.24, z1: z1 - 0.035, z2: z1 + 0.04 },
    { front: HAB.wood, top: HAB.woodHi, side: HAB.woodLo },
    4, OUT_S,
  );
  box3(
    ctx, cam, style,
    { x1: x1 - 0.06, x2: x2 + 0.06, y1: 2.06, y2: 2.24, z1: z1 - 0.06, z2: z2 + 0.02 },
    { front: HAB.wood, top: HAB.woodHi, side: HAB.woodLo },
    6, OUT,
  );
  const doorY1 = 0.32;
  const doorY2 = 1.98;
  const mx = (x1 + x2) / 2;
  const doors: Array<[number, number]> = [
    [x1 + 0.06, mx - 0.025],
    [mx + 0.025, x2 - 0.06],
  ];
  for (const [dx1, dx2] of doors) {
    const zDoor = z1 - 0.01;
    const topY = P(cam, 0, doorY2, zDoor)[1];
    const botY = P(cam, 0, doorY1, zDoor)[1];
    const grad = ctx.createLinearGradient(0, topY, 0, botY);
    grad.addColorStop(0, c(HAB.panelHi, style));
    grad.addColorStop(0.55, c(HAB.panel, style));
    grad.addColorStop(1, c(HAB.panelLo, style));
    drawRounded(ctx, faceZ(cam, dx1, dx2, doorY1, doorY2, zDoor), grad, ln(style, 0.85), 2.8, 14);
    drawRounded(
      ctx,
      faceZ(cam, dx1 + 0.075, dx2 - 0.075, doorY1 + 0.11, doorY2 - 0.12, zDoor - 0.004),
      c(HAB.panelLo, style, 0.3),
      ln(style, 0.45),
      2.2, 10,
    );
    const inner = faceZ(cam, dx1 + 0.105, dx2 - 0.105, doorY1 + 0.17, doorY2 - 0.18, zDoor - 0.005);
    drawRounded(ctx, inner, c(HAB.panelHi, style, 0.35), ln(style, 0.28), 1.8, 8);
  }
  knob(ctx, cam, style, mx - 0.115, 1.12, z1 - 0.03, 6.5, PAL.oakDark);
  knob(ctx, cam, style, mx + 0.115, 1.12, z1 - 0.03, 6.5, PAL.oakDark);
}

function drawMirror(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x1 = -1.38;
  const x2 = -0.72;
  const y1 = 0.96;
  const y2 = 2.02;
  const z = 6.17;
  floorShadow(ctx, cam, style, -1.04, 5.9, 0.4, 0.25, 0.06);
  drawRounded(ctx, faceZ(cam, x1, x2, y1, y2, z), c(HAB.wood, style), ln(style), OUT, 9);
  const inner = faceZ(cam, x1 + 0.055, x2 - 0.055, y1 + 0.06, y2 - 0.06, z - 0.005);
  const pTL = inner[3]!;
  const pBR = inner[1]!;
  const grad = ctx.createLinearGradient(pTL[0], pTL[1], pBR[0], pBR[1]);
  grad.addColorStop(0, c(HAB.mirrorHi, style));
  grad.addColorStop(0.42, c(HAB.mirrorMid, style));
  grad.addColorStop(0.74, c(HAB.mirrorLo, style));
  grad.addColorStop(1, c(HAB.mirrorMid, style));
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
    [xL + iw * 0.06, yT],
    [xL + iw * 0.26, yT],
    [xL + iw * 0.6, yB],
    [xL + iw * 0.4, yB],
  ], c('#ffffff', style, 0.34), undefined);
  drawPoly(ctx, [
    [xL + iw * 0.34, yT],
    [xL + iw * 0.42, yT],
    [xL + iw * 0.76, yB],
    [xL + iw * 0.68, yB],
  ], c('#ffffff', style, 0.22), undefined);
  drawRounded(ctx, [
    [xL + iw * 0.58, yT + ih * 0.1],
    [xL + iw * 0.78, yT + ih * 0.1],
    [xL + iw * 0.78, yB - ih * 0.08],
    [xL + iw * 0.58, yB - ih * 0.08],
  ], c(HAB.sheet, style, 0.28), undefined, 0, 8);
  ctx.restore();
}

function drawDresser(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x1 = -1.48;
  const x2 = -0.58;
  const z1 = 5.74;
  const z2 = 6.14;
  floorShadow(ctx, cam, style, -1.03, 5.92, 0.54, 0.34, 0.15);
  for (const fx of [x1 + 0.1, x2 - 0.1]) {
    box3(
      ctx, cam, style,
      { x1: fx - 0.04, x2: fx + 0.04, y1: 0, y2: 0.12, z1: z1 + 0.04, z2: z1 + 0.12 },
      { front: HAB.woodLo, top: HAB.wood, side: HAB.woodDeep },
      3, OUT_S,
    );
  }
  box3(
    ctx, cam, style,
    { x1, x2, y1: 0.1, y2: 0.74, z1, z2 },
    { front: HAB.panel, top: HAB.wood, side: HAB.side },
    8, OUT,
  );
  box3(
    ctx, cam, style,
    { x1: x1 - 0.04, x2: x2 + 0.04, y1: 0.7, y2: 0.78, z1: z1 - 0.05, z2: z2 + 0.02 },
    { front: HAB.wood, top: HAB.woodHi, side: HAB.woodLo },
    5, OUT,
  );
  const rows: Array<[number, number]> = [[0.18, 0.34], [0.36, 0.52], [0.54, 0.69]];
  for (const [ry1, ry2] of rows) {
    const zf = z1 - 0.01;
    drawRounded(
      ctx,
      faceZ(cam, x1 + 0.07, x2 - 0.07, ry1, ry2, zf),
      c(HAB.panelHi, style, 0.85),
      ln(style, 0.55),
      2.2, 4,
    );
    knob(ctx, cam, style, (x1 + x2) / 2, (ry1 + ry2) / 2, zf - 0.015, 5, PAL.oakDark);
  }
}

function drawBed(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x1 = 1.46;
  const x2 = 3.04;
  const zFoot = 3.78;
  const zHead = 6.0;
  floorShadow(ctx, cam, style, 2.24, 4.85, 1.04, 1.5, 0.18);
  floorShadow(ctx, cam, style, 2.24, 4.2, 0.96, 0.78, 0.12);

  drawRounded(ctx, faceZ(cam, 1.4, 3.1, 0.24, 1.3, 6.04), c(PAL.sage, style), ln(style), OUT, 26);
  drawRounded(
    ctx,
    faceZ(cam, 1.48, 3.02, 0.34, 1.2, 6.035),
    c(PAL.sageLight, style, 0.3),
    c(PAL.sageShade, style, 0.55),
    2.4, 20,
  );
  for (const cx of [1.83, 2.25, 2.67]) {
    line(ctx, P(cam, cx, 0.45, 6.04), P(cam, cx, 1.14, 6.04), c(PAL.sageShade, style, 0.38), 2);
  }

  for (const lx of [1.58, 2.92]) {
    box3(
      ctx, cam, style,
      { x1: lx - 0.055, x2: lx + 0.055, y1: 0, y2: 0.19, z1: zFoot + 0.02, z2: zFoot + 0.13 },
      { front: HAB.woodLo, top: HAB.wood, side: HAB.woodDeep },
      3, OUT_S,
    );
  }

  box3(
    ctx, cam, style,
    { x1, x2, y1: 0.18, y2: 0.44, z1: zFoot, z2: zHead },
    { front: HAB.wood, top: HAB.woodLo, side: HAB.woodLo },
    10, OUT,
  );
  box3(
    ctx, cam, style,
    { x1: x1 + 0.02, x2: x2 - 0.02, y1: 0.44, y2: 0.78, z1: zFoot + 0.04, z2: zHead - 0.02 },
    { front: HAB.sheetLo, top: HAB.sheet, side: HAB.sheetLo },
    12, OUT_S,
  );

  drawPoly(ctx, [
    P(cam, x1 + 0.03, 0.8, 5.42),
    P(cam, x2 - 0.03, 0.8, 5.42),
    P(cam, x2 - 0.03, 0.8, zHead - 0.02),
    P(cam, x1 + 0.03, 0.8, zHead - 0.02),
  ], c(HAB.sheet, style), undefined);

  const dx1 = x1 - 0.03;
  const dx2 = x2 + 0.01;
  const dzFoot = zFoot - 0.04;
  const dzBack = 5.46;
  const yTop = 0.87;
  const yTopBack = 0.885;
  const yBot = 0.51;

  drawRounded(
    ctx,
    [
      P(cam, dx1, yTop, dzFoot),
      P(cam, dx2, yTop, dzFoot),
      P(cam, dx2, yTopBack, dzBack),
      P(cam, dx1, yTopBack, dzBack),
    ],
    c(HAB.duvetHi, style),
    ln(style, 0.75),
    2.6, 14,
  );

  const sideTopY = P(cam, dx1, yTop, dzFoot)[1];
  const sideBotY = P(cam, dx1, yBot, dzFoot)[1];
  const sideGrad = ctx.createLinearGradient(0, sideTopY, 0, sideBotY);
  sideGrad.addColorStop(0, c(HAB.duvetHi, style));
  sideGrad.addColorStop(0.55, c(HAB.duvet, style));
  sideGrad.addColorStop(1, c(HAB.duvetLo, style));
  drawRounded(
    ctx,
    [
      P(cam, dx1, yBot, dzFoot),
      P(cam, dx1, yBot, dzBack),
      P(cam, dx1, yTopBack, dzBack),
      P(cam, dx1, yTop, dzFoot),
    ],
    sideGrad,
    ln(style),
    2.8, 18,
  );
  drawRounded(
    ctx,
    [
      P(cam, dx1, yBot, dzFoot),
      P(cam, dx2, yBot, dzFoot),
      P(cam, dx2, yTop, dzFoot),
      P(cam, dx1, yTop, dzFoot),
    ],
    sideGrad,
    ln(style),
    2.8, 20,
  );

  curvePath(ctx, P(cam, dx1, yTop - 0.02, 4.24), P(cam, dx1, 0.7, 4.3), P(cam, dx1, yBot + 0.06, 4.36));
  ctx.strokeStyle = c(HAB.duvetLo, style, 0.65);
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.stroke();
  curvePath(ctx, P(cam, dx1, yTop - 0.02, 4.92), P(cam, dx1, 0.72, 4.97), P(cam, dx1, yBot + 0.05, 4.99));
  ctx.stroke();
  curvePath(ctx, P(cam, 1.82, yTop - 0.02, dzFoot), P(cam, 1.8, 0.7, dzFoot), P(cam, 1.78, yBot + 0.05, dzFoot));
  ctx.stroke();
  curvePath(ctx, P(cam, 2.62, yTop - 0.02, dzFoot), P(cam, 2.64, 0.71, dzFoot), P(cam, 2.66, yBot + 0.05, dzFoot));
  ctx.stroke();
  line(ctx, P(cam, 1.72, yTop + 0.002, 4.0), P(cam, 2.78, yTop + 0.006, 4.1), c(HAB.duvetLo, style, 0.5), 2.2);

  const drawPillow = (px1: number, px2: number, fill: string, loHex: string): void => {
    const zFront = 5.66;
    const zBack = 5.98;
    const yBotP = 0.83;
    const yTopP = 1.1;
    const topP = P(cam, px1, yTopP, zBack)[1];
    const botP = P(cam, px1, yBotP, zFront)[1];
    const g = ctx.createLinearGradient(0, topP, 0, botP);
    g.addColorStop(0, c(fill, style));
    g.addColorStop(0.7, c(fill, style));
    g.addColorStop(1, c(loHex, style));
    drawRounded(ctx, [
      P(cam, px1, yBotP, zFront),
      P(cam, px2, yBotP, zFront),
      P(cam, px2, yTopP, zBack),
      P(cam, px1, yTopP, zBack),
    ], g, ln(style, 0.85), 2.6, 24);
    const hlA = P(cam, px1 + (px2 - px1) * 0.18, 1.03, zBack - 0.04);
    const hlB = P(cam, px1 + (px2 - px1) * 0.34, 1.05, zBack - 0.04);
    curvePath(ctx, hlA, [hlA[0] - 2, hlA[1] + 8], hlB);
    ctx.strokeStyle = c('#ffffff', style, 0.5);
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.stroke();
  };
  drawPillow(1.6, 2.22, HAB.pillow, HAB.pillowLo);
  drawPillow(2.28, 2.92, HAB.pillow, HAB.pillowLo);
}

function drawNightstand(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x1 = 1.0;
  const x2 = 1.42;
  const z1 = 5.56;
  const z2 = 5.98;
  floorShadow(ctx, cam, style, 1.21, 5.77, 0.34, 0.28, 0.15);
  for (const fx of [x1 + 0.06, x2 - 0.06]) {
    box3(
      ctx, cam, style,
      { x1: fx - 0.032, x2: fx + 0.032, y1: 0, y2: 0.1, z1: z1 + 0.03, z2: z1 + 0.09 },
      { front: HAB.woodLo, top: HAB.wood, side: HAB.woodDeep },
      2.5, OUT_S,
    );
  }
  box3(
    ctx, cam, style,
    { x1, x2, y1: 0.08, y2: 0.52, z1, z2 },
    { front: HAB.panel, top: HAB.wood, side: HAB.side },
    7, OUT,
  );
  box3(
    ctx, cam, style,
    { x1: x1 - 0.03, x2: x2 + 0.03, y1: 0.5, y2: 0.57, z1: z1 - 0.035, z2: z2 + 0.01 },
    { front: HAB.wood, top: HAB.woodHi, side: HAB.woodLo },
    4, OUT,
  );
  const zf = z1 - 0.01;
  drawRounded(
    ctx,
    faceZ(cam, x1 + 0.055, x2 - 0.055, 0.21, 0.46, zf),
    c(HAB.panelHi, style, 0.85),
    ln(style, 0.55),
    2.2, 4,
  );
  knob(ctx, cam, style, 1.21, 0.335, zf - 0.015, 4.5, PAL.oakDark);

  const lx = 1.21;
  const lz = 5.78;
  const topY = 0.57;
  cyl(ctx, cam, style, { x: lx, z: lz, rTop: 0.062, rBot: 0.08, yTop: topY + 0.05, yBot: topY, top: HAB.woodHi, side: HAB.woodLo, lw: OUT_S });
  cyl(ctx, cam, style, { x: lx, z: lz, rTop: 0.026, rBot: 0.034, yTop: 0.9, yBot: topY + 0.045, top: PAL.oakLight, side: HAB.woodDeep, lw: OUT_S });
  cyl(ctx, cam, style, { x: lx, z: lz, rTop: 0.085, rBot: 0.15, yTop: 1.11, yBot: 0.88, top: HAB.shadeLo, side: HAB.shade, lw: OUT_S });
  line(ctx, P(cam, lx - 0.15, 0.885, lz), P(cam, lx + 0.15, 0.885, lz), c(HAB.shadeLo, style, 0.75), 2.4);

  if (style.lampGlow.alpha > 0) {
    const gp = P(cam, lx, 0.99, lz);
    const r = (cam.focal * 0.72) / lz;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const g = ctx.createRadialGradient(gp[0], gp[1], 6, gp[0], gp[1], r);
    const a = Math.min(0.5, style.lampGlow.alpha * 0.46);
    g.addColorStop(0, withAlpha(style.lampGlow.color, a));
    g.addColorStop(0.4, withAlpha(style.lampGlow.color, a * 0.35));
    g.addColorStop(1, withAlpha(style.lampGlow.color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(gp[0], gp[1], r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawDesk(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  const x1 = -3.2;
  const x2 = -2.62;
  const z1 = 3.94;
  const z2 = 4.86;
  const topY = 0.74;
  floorShadow(ctx, cam, style, -2.88, 4.4, 0.5, 0.74, 0.17);
  floorShadow(ctx, cam, style, -2.92, 4.08, 0.44, 0.24, 0.13);
  for (const zl of [3.99, 4.73]) {
    box3(
      ctx, cam, style,
      { x1: -3.18, x2: -2.66, y1: 0, y2: 0.69, z1: zl, z2: zl + 0.08 },
      { front: HAB.woodLo, top: HAB.wood, side: HAB.wood },
      4, OUT,
    );
  }
  box3(
    ctx, cam, style,
    { x1, x2, y1: 0.68, y2: topY, z1, z2 },
    { front: HAB.wood, top: HAB.woodHi, side: HAB.woodLo },
    7, OUT,
  );
  box3(
    ctx, cam, style,
    { x1: -3.16, x2: -2.66, y1: 0.57, y2: 0.68, z1: 4.1, z2: 4.7 },
    { front: HAB.woodLo, top: HAB.wood, side: HAB.wood },
    4, OUT,
  );
  drawRounded(
    ctx,
    faceX(cam, -2.655, 0.585, 0.665, 4.16, 4.64),
    c(HAB.panel, style, 0.9),
    ln(style, 0.5),
    2, 4,
  );
  knob(ctx, cam, style, -2.648, 0.625, 4.4, 4.5, PAL.oakDark);

  const lx = -2.88;
  const lz = 4.4;
  const a = 0.58;
  const ux = Math.cos(a);
  const uz = Math.sin(a);
  const vx = -Math.sin(a);
  const vz = Math.cos(a);
  const hw = 0.2;
  const hd = 0.13;
  const corner = (sx: number, sz: number, y: number): Pt => P(cam, lx + ux * sx * hw + vx * sz * hd, y, lz + uz * sx * hw + vz * sz * hd);
  const baseY = topY + 0.006;
  const fL = corner(-1, -1, baseY);
  const fR = corner(1, -1, baseY);
  const bR = corner(1, 1, baseY);
  const bL = corner(-1, 1, baseY);
  const fLlo = corner(-1, -1, topY - 0.001);
  const fRlo = corner(1, -1, topY - 0.001);
  const bRlo = corner(1, 1, topY - 0.001);

  const sc = P(cam, lx, baseY, lz);
  ctx.beginPath();
  ctx.ellipse(sc[0] - 4, sc[1] + 8, 54, 15, -0.28, 0, Math.PI * 2);
  ctx.fillStyle = c(PAL.shadow, style, 0.16);
  ctx.fill();

  drawPoly(ctx, [fLlo, fRlo, fR, fL], c(HAB.laptopLo, style), ln(style, 0.85), 2.2);
  drawPoly(ctx, [fRlo, bRlo, bR, fR], c(HAB.laptopLo, style), ln(style, 0.85), 2.2);
  drawRounded(ctx, [fL, fR, bR, bL], c(HAB.laptop, style), ln(style, 0.9), 2.6, 5);

  drawPoly(ctx, [
    corner(-0.82, -0.55, baseY + 0.002),
    corner(0.82, -0.55, baseY + 0.002),
    corner(0.82, 0.72, baseY + 0.002),
    corner(-0.82, 0.72, baseY + 0.002),
  ], c(HAB.laptopLo, style), ln(style, 0.45), 1.4);
  for (const dt of [-0.34, -0.08, 0.18, 0.44]) {
    line(ctx, corner(-0.76, dt, baseY + 0.004), corner(0.76, dt, baseY + 0.004), c(HAB.laptopDark, style, 0.32), 1.4);
  }
  drawPoly(ctx, [
    corner(-0.27, -0.82, baseY + 0.003),
    corner(0.27, -0.82, baseY + 0.003),
    corner(0.27, -0.58, baseY + 0.003),
    corner(-0.27, -0.58, baseY + 0.003),
  ], c(HAB.laptop, style, 0.7), ln(style, 0.35), 1.2);
  line(ctx, bL, bR, c(HAB.laptopDark, style, 0.85), 4);

  const sp = (u: number, v: number): Pt => {
    const wx = lx + ux * u * hw * 0.95 + vx * (hd + 0.03 * v);
    const wz = lz + uz * u * hw * 0.95 + vz * (hd + 0.03 * v);
    const wy = topY + 0.015 + 0.255 * v;
    return P(cam, wx, wy, wz);
  };
  const outer = [sp(-1, 0), sp(1, 0), sp(1, 1), sp(-1, 1)];
  const inner = [sp(-0.86, 0.1), sp(0.86, 0.1), sp(0.86, 0.9), sp(-0.86, 0.9)];
  drawRounded(ctx, outer, c(HAB.laptopDark, style), ln(style), 2.8, 5);
  const yTopScr = inner[3]![1];
  const yBotScr = inner[0]![1];
  const scrGrad = ctx.createLinearGradient(0, yBotScr, 0, yTopScr);
  scrGrad.addColorStop(0, c(HAB.screenBot, style));
  scrGrad.addColorStop(0.55, c(HAB.screenTop, style));
  scrGrad.addColorStop(1, c('#f4f9fb', style));
  drawRounded(ctx, inner, scrGrad, ln(style, 0.5), 1.8, 3);
  ctx.save();
  ctx.beginPath();
  roundedPath(ctx, inner, 3);
  ctx.clip();
  const xL = inner[3]![0];
  const xR = inner[2]![0];
  const wScr = xR - xL;
  drawPoly(ctx, [
    [xL + wScr * 0.1, yTopScr],
    [xL + wScr * 0.32, yTopScr],
    [xL + wScr * 0.58, yBotScr],
    [xL + wScr * 0.36, yBotScr],
  ], c('#ffffff', style, 0.38), undefined);
  ctx.restore();
}

export function drawHabitacionShellDecor(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  drawInteriorDoor(ctx, spec, style, { side: 'left', z1: 2.85, z2: 3.75 });
}

export function drawHabitacionFloor(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle): void {
  drawHabitacionRug(ctx, cam, style);
  floorShadow(ctx, cam, style, 0, 2.29, 0.48, 0.2, 0.14);
}

export function drawHabitacionFurniture(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  drawWardrobe(ctx, cam, style);
  drawMirror(ctx, cam, style);
  drawDresser(ctx, cam, style);
  drawBed(ctx, cam, style);
  drawNightstand(ctx, cam, style);
  drawDesk(ctx, cam, style);
}
