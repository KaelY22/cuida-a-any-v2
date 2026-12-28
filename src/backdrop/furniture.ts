import { tinted, withAlpha } from './color';
import type { PhaseStyle } from './lighting';
import { projectX, projectY, type Camera } from './projection';
import type { ShellSpec } from './shells';

const PAL = {
  fabric: '#f1e8db',
  fabricLight: '#fcf6ed',
  fabricShade: '#dccfba',
  fabricDeep: '#beab92',
  pillow: '#e6b88f',
  pillowShade: '#c89268',
  sage: '#c2ccb4',
  sageShade: '#96a688',
  throw: '#d4ad90',
  throwShade: '#b0896d',
  oak: '#d8bd97',
  oakLight: '#f0e0c6',
  oakDark: '#b2936c',
  oakDeep: '#8a6f50',
  rug: '#f2ebe1',
  rugFar: '#faf5ed',
  rugEdge: '#c6b08f',
  paper: '#fbf7ee',
  ceramic: '#f6f1e9',
  ceramicShade: '#d6cab8',
  artBg: '#f7f1e6',
  artA: '#d9a57e',
  artB: '#c2875c',
  artC: '#e7cba8',
  artD: '#b58f78',
  soil: '#6b5646',
  stem: '#8a7156',
  leafA: '#8fa68a',
  leafB: '#728d72',
  leafC: '#aec1a4',
  shadow: '#3a2c20',
};

const OUT = 3.2;
const OUT_S = 2.2;

type Pt = [number, number];
type Paint = string | CanvasGradient;

function c(hex: string, style: PhaseStyle, alpha = 1): string {
  const base = tinted(hex, style.tint);
  return alpha >= 1 ? base : withAlpha(base, alpha);
}

function ln(style: PhaseStyle, alpha = 0.9): string {
  return withAlpha(style.interior.outline, alpha);
}

function strokeNow(ctx: CanvasRenderingContext2D, stroke: string, lw: number): void {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

function quad(ctx: CanvasRenderingContext2D, pts: Pt[], fill: Paint, stroke?: string, lw = OUT): void {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    if (i === 0) ctx.moveTo(p[0], p[1]);
    else ctx.lineTo(p[0], p[1]);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) strokeNow(ctx, stroke, lw);
}

function strokePoly(ctx: CanvasRenderingContext2D, pts: Pt[], stroke: string, lw: number): void {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    if (i === 0) ctx.moveTo(p[0], p[1]);
    else ctx.lineTo(p[0], p[1]);
  }
  ctx.closePath();
  strokeNow(ctx, stroke, lw);
}

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: Paint, stroke?: string, lw = OUT): void {
  const rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) strokeNow(ctx, stroke, lw);
}

function ell(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, fill: Paint, stroke?: string, lw = OUT): void {
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) strokeNow(ctx, stroke, lw);
}

function px(cam: Camera, x: number, z: number): number {
  return projectX(cam, x, z);
}

function py(cam: Camera, y: number, z: number): number {
  return projectY(cam, y, z);
}

function vgrad(ctx: CanvasRenderingContext2D, y1: number, y2: number, stops: Array<[number, string]>): CanvasGradient {
  const g = ctx.createLinearGradient(0, y1, 0, y2);
  for (const [t, col] of stops) g.addColorStop(t, col);
  return g;
}

function hgrad(ctx: CanvasRenderingContext2D, x1: number, x2: number, stops: Array<[number, string]>): CanvasGradient {
  const g = ctx.createLinearGradient(x1, 0, x2, 0);
  for (const [t, col] of stops) g.addColorStop(t, col);
  return g;
}

function drawSalaRug(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const x1 = -3.0;
  const x2 = -0.55;
  const zFar = 5.9;
  const zNear = 3.15;
  const pt = (x: number, z: number): Pt => [px(cam, x, z), py(cam, 0, z)];
  const outer: Pt[] = [pt(x1, zFar), pt(x2, zFar), pt(x2, zNear), pt(x1, zNear)];

  ctx.save();
  ctx.translate(0, 5);
  quad(ctx, outer, c(PAL.shadow, style, 0.1));
  ctx.restore();

  quad(
    ctx,
    outer,
    vgrad(ctx, outer[0]![1], outer[3]![1], [
      [0, c(PAL.rug, style, 0.97)],
      [0.4, c(PAL.rugFar, style, 0.96)],
      [1, c(PAL.rug, style, 0.97)],
    ]),
  );

  const inset = (d: number): Pt[] => [pt(x1 + d, zFar - d), pt(x2 - d, zFar - d), pt(x2 - d, zNear + d), pt(x1 + d, zNear + d)];
  strokePoly(ctx, outer, ln(style, 0.8), 2.8);
  strokePoly(ctx, inset(0.16), c(PAL.rugEdge, style, 0.55), 2.4);
  strokePoly(ctx, inset(0.27), c(PAL.rugEdge, style, 0.3), 1.5);

  const sheen = ctx.createLinearGradient(outer[0]![0], outer[0]![1], outer[2]![0], outer[2]![1]);
  sheen.addColorStop(0, withAlpha('#ffffff', 0.08));
  sheen.addColorStop(0.5, withAlpha('#ffffff', 0));
  sheen.addColorStop(1, withAlpha('#ffffff', 0.05));
  quad(ctx, outer, sheen);
}

function leg(ctx: CanvasRenderingContext2D, style: PhaseStyle, x: number, yTop: number, yBot: number, topW: number, botW: number, dark = false, lw = OUT_S): void {
  ctx.beginPath();
  ctx.moveTo(x - topW, yTop);
  ctx.lineTo(x + topW, yTop);
  ctx.lineTo(x + botW, yBot);
  ctx.lineTo(x - botW, yBot);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, x - botW, x + botW, [
    [0, c(dark ? PAL.oakDark : PAL.oak, style)],
    [0.5, c(dark ? PAL.oakDark : PAL.oakLight, style)],
    [1, c(PAL.oakDeep, style)],
  ]);
  ctx.fill();
  strokeNow(ctx, ln(style, 0.85), lw);
}

function drawSofa(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const xL = -3.05;
  const xR = -0.82;
  const zF = 4.85;
  const zB = 5.8;
  const armW = 0.24;
  const innerL = xL + armW;
  const innerR = xR - armW;
  const zBackFace = 5.54;
  const seatY = 0.5;
  const baseY = 0.32;
  const backY = 0.92;
  const baseBot = 0.09;
  const armY = 0.68;

  const floor = (x: number, z: number): Pt => [px(cam, x, z), py(cam, 0, z)];
  quad(
    ctx,
    [floor(xL - 0.1, zF - 0.16), floor(xR + 0.1, zF - 0.16), floor(xR + 0.1, zB + 0.12), floor(xL - 0.1, zB + 0.12)],
    c(PAL.shadow, style, 0.14),
  );

  for (const lx of [xL + 0.17, xR - 0.17]) {
    for (const lz of [zF + 0.08, zB - 0.14]) {
      leg(ctx, style, px(cam, lx, lz), py(cam, baseBot, lz), py(cam, 0, lz), 5, 7, lz > 5.5, 2.4);
    }
  }

  const fx1 = px(cam, xL, zF);
  const fx2 = px(cam, xR, zF);
  rrect(
    ctx,
    fx1,
    py(cam, baseY, zF),
    fx2 - fx1,
    py(cam, baseBot, zF) - py(cam, baseY, zF),
    6,
    vgrad(ctx, py(cam, baseY, zF), py(cam, baseBot, zF), [
      [0, c(PAL.fabricShade, style)],
      [1, c(PAL.fabricDeep, style)],
    ]),
    ln(style, 0.85),
  );

  const cushions = 2;
  const seatL = innerL;
  const seatR = innerR;
  const cw = (seatR - seatL) / cushions;
  for (let i = 0; i < cushions; i++) {
    const cx1 = seatL + cw * i + 0.01;
    const cx2 = seatL + cw * (i + 1) - 0.01;
    quad(
      ctx,
      [
        [px(cam, cx1, zF - 0.02), py(cam, seatY, zF - 0.02)],
        [px(cam, cx2, zF - 0.02), py(cam, seatY, zF - 0.02)],
        [px(cam, cx2, zBackFace), py(cam, seatY, zBackFace)],
        [px(cam, cx1, zBackFace), py(cam, seatY, zBackFace)],
      ],
      vgrad(ctx, py(cam, seatY, zBackFace), py(cam, seatY, zF - 0.02), [
        [0, c(PAL.fabric, style)],
        [1, c(PAL.fabricLight, style)],
      ]),
      ln(style, 0.7),
      2.4,
    );
    const sxf1 = px(cam, cx1, zF - 0.02);
    const sxf2 = px(cam, cx2, zF - 0.02);
    rrect(
      ctx,
      sxf1,
      py(cam, seatY, zF - 0.02),
      sxf2 - sxf1,
      py(cam, baseY, zF - 0.02) - py(cam, seatY, zF - 0.02),
      12,
      vgrad(ctx, py(cam, seatY, zF - 0.02), py(cam, baseY, zF - 0.02), [
        [0, c(PAL.fabricLight, style)],
        [0.35, c(PAL.fabric, style)],
        [1, c(PAL.fabricShade, style)],
      ]),
      ln(style, 0.85),
    );
  }

  quad(
    ctx,
    [
      [px(cam, innerL, zBackFace), py(cam, backY, zBackFace)],
      [px(cam, innerR, zBackFace), py(cam, backY, zBackFace)],
      [px(cam, innerR, zB), py(cam, backY, zB)],
      [px(cam, innerL, zB), py(cam, backY, zB)],
    ],
    vgrad(ctx, py(cam, backY, zB), py(cam, backY, zBackFace), [
      [0, c(PAL.fabricLight, style)],
      [1, c(PAL.fabricShade, style)],
    ]),
    ln(style, 0.8),
    2.6,
  );

  for (let i = 0; i < cushions; i++) {
    const cx1 = seatL + cw * i + 0.01;
    const cx2 = seatL + cw * (i + 1) - 0.01;
    const bx1 = px(cam, cx1, zBackFace);
    const bx2 = px(cam, cx2, zBackFace);
    const byTop = py(cam, backY - 0.02, zBackFace);
    const byBot = py(cam, seatY, zBackFace);
    rrect(
      ctx,
      bx1,
      byTop,
      bx2 - bx1,
      byBot - byTop,
      20,
      vgrad(ctx, byTop, byBot, [
        [0, c(PAL.fabric, style)],
        [0.5, c(PAL.fabricLight, style)],
        [1, c(PAL.fabricShade, style)],
      ]),
      ln(style, 0.85),
    );
  }

  const pillow = (x1p: number, x2p: number, z: number, bot: number, top: number, tilt: number, col: string, shadeCol: string): void => {
    quad(
      ctx,
      [
        [px(cam, x1p, z + 0.02), py(cam, bot, z + 0.02)],
        [px(cam, x2p, z + 0.02), py(cam, bot, z + 0.02)],
        [px(cam, x2p + tilt, z + 0.06), py(cam, top, z + 0.06)],
        [px(cam, x1p + tilt, z + 0.06), py(cam, top, z + 0.06)],
      ],
      vgrad(ctx, py(cam, top, z), py(cam, bot, z), [
        [0, c(col, style)],
        [1, c(shadeCol, style)],
      ]),
      ln(style, 0.85),
    );
  };
  pillow(-2.72, -2.28, 5.4, 0.53, 0.88, 0.04, PAL.pillow, PAL.pillowShade);
  pillow(-1.55, -1.13, 5.4, 0.53, 0.86, -0.04, PAL.sage, PAL.sageShade);

  const armFaces: Array<{ outer: number; inner: number }> = [
    { outer: xL, inner: innerL },
    { outer: xR, inner: innerR },
  ];
  for (const arm of armFaces) {
    const x1 = Math.min(arm.outer, arm.inner);
    const x2 = Math.max(arm.outer, arm.inner);
    quad(
      ctx,
      [
        [px(cam, arm.inner, zF), py(cam, armY, zF)],
        [px(cam, arm.inner, zB - 0.04), py(cam, armY, zB - 0.04)],
        [px(cam, arm.inner, zB - 0.04), py(cam, baseBot, zB - 0.04)],
        [px(cam, arm.inner, zF), py(cam, baseBot, zF)],
      ],
      vgrad(ctx, py(cam, armY, zF), py(cam, baseBot, zF), [
        [0, c(PAL.fabricShade, style)],
        [1, c(PAL.fabricDeep, style)],
      ]),
      ln(style, 0.7),
      2.4,
    );
    quad(
      ctx,
      [
        [px(cam, x1, zF), py(cam, armY, zF)],
        [px(cam, x2, zF), py(cam, armY, zF)],
        [px(cam, x2, zB - 0.04), py(cam, armY, zB - 0.04)],
        [px(cam, x1, zB - 0.04), py(cam, armY, zB - 0.04)],
      ],
      vgrad(ctx, py(cam, armY, zB), py(cam, armY, zF), [
        [0, c(PAL.fabric, style)],
        [1, c(PAL.fabricLight, style)],
      ]),
      ln(style, 0.75),
      2.6,
    );
    const afx1 = px(cam, x1, zF);
    const afx2 = px(cam, x2, zF);
    rrect(
      ctx,
      afx1,
      py(cam, armY, zF),
      afx2 - afx1,
      py(cam, baseBot, zF) - py(cam, armY, zF),
      10,
      vgrad(ctx, py(cam, armY, zF), py(cam, baseBot, zF), [
        [0, c(PAL.fabricLight, style)],
        [0.4, c(PAL.fabric, style)],
        [1, c(PAL.fabricShade, style)],
      ]),
      ln(style, 0.85),
    );
  }

  const blX1 = innerR + 0.02;
  const blX2 = xR - 0.04;
  quad(
    ctx,
    [
      [px(cam, blX1, zF - 0.03), py(cam, armY + 0.015, zF - 0.03)],
      [px(cam, blX2, zF - 0.03), py(cam, armY + 0.015, zF - 0.03)],
      [px(cam, blX2, zB - 0.06), py(cam, armY + 0.015, zB - 0.06)],
      [px(cam, blX1, zB - 0.06), py(cam, armY + 0.015, zB - 0.06)],
    ],
    vgrad(ctx, py(cam, armY + 0.015, zB), py(cam, armY + 0.015, zF), [
      [0, c(PAL.throwShade, style)],
      [1, c(PAL.throw, style)],
    ]),
    ln(style, 0.85),
  );
  const blfx1 = px(cam, blX1, zF - 0.03);
  const blfx2 = px(cam, blX2, zF - 0.03);
  rrect(
    ctx,
    blfx1,
    py(cam, armY + 0.015, zF - 0.03),
    blfx2 - blfx1,
    py(cam, 0.16, zF - 0.03) - py(cam, armY + 0.015, zF - 0.03),
    9,
    vgrad(ctx, py(cam, armY + 0.015, zF - 0.03), py(cam, 0.16, zF - 0.03), [
      [0, c(PAL.throw, style)],
      [1, c(PAL.throwShade, style)],
    ]),
    ln(style, 0.85),
  );
  ctx.strokeStyle = c(PAL.throwShade, style, 0.75);
  ctx.lineWidth = 2;
  const blW = blfx2 - blfx1;
  for (const k of [0.36, 0.68]) {
    ctx.beginPath();
    ctx.moveTo(blfx1 + blW * k, py(cam, armY - 0.02, zF - 0.03));
    ctx.lineTo(blfx1 + blW * k, py(cam, 0.18, zF - 0.03));
    ctx.stroke();
  }
}

function drawCoffeeTable(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const x = -1.85;
  const z = 4.05;
  const topY = 0.34;
  const cx = px(cam, x, z);
  const cy = py(cam, topY, z);
  const floorY = py(cam, 0, z);
  const rx = (cam.focal * 0.52) / z;
  const ry = rx * 0.155;
  const thick = 11;

  ell(ctx, cx, floorY + 2, rx * 1.04, ry * 1.05, c(PAL.shadow, style, 0.16));

  const legTop = cy + thick * 0.6;
  for (const [ox, depth, dark] of [[-0.32, 12, true], [0.32, 12, true], [-0.6, 0, false], [0.6, 0, false]] as const) {
    leg(ctx, style, cx + rx * ox, legTop, floorY - depth, 6, 8, dark, 2.6);
  }

  ctx.beginPath();
  ctx.moveTo(cx - rx, cy);
  ctx.lineTo(cx - rx, cy + thick);
  ctx.ellipse(cx, cy + thick, rx, ry, 0, Math.PI, 0, false);
  ctx.lineTo(cx + rx, cy);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, cx - rx, cx + rx, [
    [0, c(PAL.oak, style)],
    [0.5, c(PAL.oakDark, style)],
    [1, c(PAL.oakDeep, style)],
  ]);
  ctx.fill();
  strokeNow(ctx, ln(style, 0.9), OUT);

  const top = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
  top.addColorStop(0, c(PAL.oakLight, style));
  top.addColorStop(0.55, c(PAL.oak, style));
  top.addColorStop(1, c(PAL.oakDark, style));
  ell(ctx, cx, cy, rx, ry, top, ln(style, 0.9), OUT);
  ctx.strokeStyle = withAlpha('#ffffff', 0.45);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - 7, ry - 4, 0, Math.PI * 1.05, Math.PI * 1.55);
  ctx.stroke();

  const vx = cx - 22;
  const vy = cy - 2;
  ell(ctx, vx + 3, vy + 2, 20, 5, c(PAL.shadow, style, 0.13));
  ctx.lineCap = 'round';
  for (const [dx, bend] of [[-6, -44], [2, -56], [9, -38]] as const) {
    ctx.strokeStyle = c(PAL.stem, style);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(vx, vy - 24);
    ctx.quadraticCurveTo(vx + dx * 0.4, vy - 24 + bend * 0.6, vx + dx, vy - 24 + bend);
    ctx.stroke();
    for (const [k, off] of [[0.62, 5], [0.86, -5]] as const) {
      const lx = vx + dx * k + off;
      const ly = vy - 24 + bend * k - 4;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(dx * 0.06 - 0.5);
      ell(ctx, 0, 0, 8.5, 3.8, c(k === 0.62 ? PAL.leafA : PAL.leafB, style), ln(style, 0.8), 2);
      ctx.restore();
    }
  }
  ctx.beginPath();
  ctx.moveTo(vx - 7, vy - 26);
  ctx.quadraticCurveTo(vx - 17, vy - 10, vx - 9, vy);
  ctx.lineTo(vx + 9, vy);
  ctx.quadraticCurveTo(vx + 17, vy - 10, vx + 7, vy - 26);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, vx - 16, vx + 16, [
    [0, c(PAL.ceramic, style)],
    [0.55, c(PAL.ceramicShade, style)],
    [1, c(PAL.ceramicShade, style)],
  ]);
  ctx.fill();
  strokeNow(ctx, ln(style, 0.9), OUT_S);
  ell(ctx, vx, vy - 26, 7, 2.4, c(PAL.ceramic, style), ln(style, 0.9), 2);
}

function drawSideboard(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const x1 = 1.42;
  const x2 = 2.72;
  const zF = 5.88;
  const zB = 6.18;
  const topY = 0.58;
  const legY = 0.1;
  const floor = (x: number, z: number): Pt => [px(cam, x, z), py(cam, 0, z)];

  quad(
    ctx,
    [floor(x1 - 0.06, zF - 0.1), floor(x2 + 0.06, zF - 0.1), floor(x2 + 0.06, 6.24), floor(x1 - 0.06, 6.24)],
    c(PAL.shadow, style, 0.13),
  );

  for (const lx of [x1 + 0.12, x2 - 0.12]) {
    leg(ctx, style, px(cam, lx, zF + 0.06), py(cam, legY, zF + 0.06), py(cam, 0, zF + 0.06), 6, 8, false, 2.6);
  }

  const fx1 = px(cam, x1, zF);
  const fx2 = px(cam, x2, zF);
  const fyTop = py(cam, topY, zF);
  const fyBot = py(cam, legY, zF);
  rrect(
    ctx,
    fx1,
    fyTop,
    fx2 - fx1,
    fyBot - fyTop,
    8,
    vgrad(ctx, fyTop, fyBot, [
      [0, c(PAL.oakLight, style)],
      [0.4, c(PAL.oak, style)],
      [1, c(PAL.oakDark, style)],
    ]),
    ln(style, 0.9),
  );

  const midX = px(cam, (x1 + x2) / 2, zF);
  const drawerY = py(cam, topY - 0.14, zF);
  ctx.strokeStyle = ln(style, 0.65);
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fx1 + 4, drawerY);
  ctx.lineTo(fx2 - 4, drawerY);
  ctx.moveTo(midX, drawerY);
  ctx.lineTo(midX, fyBot - 4);
  ctx.stroke();

  for (const kx of [(fx1 + midX) / 2, (midX + fx2) / 2]) {
    const ky = (drawerY + fyBot) / 2 + 2;
    ell(ctx, kx, ky, 6, 6, c(PAL.oakDeep, style), ln(style, 0.9), 2.2);
    ell(ctx, kx - 2, ky - 2, 1.6, 1.6, withAlpha('#ffffff', 0.35));
  }
  ell(ctx, midX, (fyTop + drawerY) / 2, 5, 5, c(PAL.oakDeep, style), ln(style, 0.9), 2.2);
  ell(ctx, midX - 1.6, (fyTop + drawerY) / 2 - 1.6, 1.4, 1.4, withAlpha('#ffffff', 0.35));

  quad(
    ctx,
    [
      [px(cam, x1 - 0.04, zF - 0.02), py(cam, topY, zF - 0.02)],
      [px(cam, x2 + 0.04, zF - 0.02), py(cam, topY, zF - 0.02)],
      [px(cam, x2 + 0.04, zB), py(cam, topY, zB)],
      [px(cam, x1 - 0.04, zB), py(cam, topY, zB)],
    ],
    vgrad(ctx, py(cam, topY, zB), py(cam, topY, zF - 0.02), [
      [0, c(PAL.oak, style)],
      [1, c(PAL.oakLight, style)],
    ]),
    ln(style, 0.9),
  );

  const bz = 6.02;
  const bx = 1.62;
  for (const [i, col] of [[0, PAL.artB], [1, PAL.artC], [2, PAL.artA]] as const) {
    const by = topY + 0.022 * (i + 1);
    const off = 0.02 * (2 - i);
    quad(
      ctx,
      [
        [px(cam, bx + off, bz), py(cam, by, bz)],
        [px(cam, bx + 0.3 + off, bz), py(cam, by, bz)],
        [px(cam, bx + 0.3 + off, bz), py(cam, by - 0.024, bz)],
        [px(cam, bx + off, bz), py(cam, by - 0.024, bz)],
      ],
      c(i === 0 ? PAL.paper : PAL.fabricShade, style),
      ln(style, 0.75),
      1.8,
    );
    quad(
      ctx,
      [
        [px(cam, bx + off, bz), py(cam, by, bz)],
        [px(cam, bx + 0.3 + off, bz), py(cam, by, bz)],
        [px(cam, bx + 0.3 + off, bz + 0.16), py(cam, by, bz + 0.16)],
        [px(cam, bx + off, bz + 0.16), py(cam, by, bz + 0.16)],
      ],
      c(col, style),
      ln(style, 0.8),
      2,
    );
  }

  const sx = px(cam, 2.3, bz);
  const sBase = py(cam, topY, bz);
  const sTop = py(cam, topY + 0.3, bz);
  ell(ctx, sx + 2, sBase, 20, 4, c(PAL.shadow, style, 0.14));
  ctx.beginPath();
  ctx.moveTo(sx - 7, sTop);
  ctx.bezierCurveTo(sx - 20, sTop + 22, sx - 14, sBase, sx - 9, sBase);
  ctx.lineTo(sx + 9, sBase);
  ctx.bezierCurveTo(sx + 14, sBase, sx + 20, sTop + 22, sx + 7, sTop);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, sx - 16, sx + 16, [
    [0, c(PAL.ceramic, style)],
    [0.5, c(PAL.ceramicShade, style)],
    [1, c(PAL.ceramicShade, style)],
  ]);
  ctx.fill();
  strokeNow(ctx, ln(style, 0.9), OUT_S);
  ell(ctx, sx, sTop, 7, 2.4, c(PAL.ceramic, style), ln(style, 0.9), 2);
  ctx.strokeStyle = c(PAL.stem, style);
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx, sTop);
  ctx.quadraticCurveTo(sx + 8, sTop - 16, sx + 4, sTop - 34);
  ctx.moveTo(sx, sTop);
  ctx.quadraticCurveTo(sx - 10, sTop - 12, sx - 14, sTop - 26);
  ctx.stroke();
  ell(ctx, sx + 4, sTop - 38, 7.5, 3.4, c(PAL.leafA, style), ln(style, 0.8), 2);
  ell(ctx, sx - 15, sTop - 30, 6.5, 3, c(PAL.leafB, style), ln(style, 0.8), 2);
}

function drawArt(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const z = spec.depth;
  const wx1 = 1.55;
  const wx2 = 2.6;
  const wy1 = 1.22;
  const wy2 = 2.27;
  const x1 = px(cam, wx1, z);
  const x2 = px(cam, wx2, z);
  const y1 = py(cam, wy2, z);
  const y2 = py(cam, wy1, z);
  const w = x2 - x1;
  const h = y2 - y1;

  rrect(ctx, x1 + 5, y1 + 7, w, h, 4, c(PAL.shadow, style, 0.14));
  rrect(
    ctx,
    x1,
    y1,
    w,
    h,
    4,
    hgrad(ctx, x1, x2, [
      [0, c(PAL.oakLight, style)],
      [0.5, c(PAL.oak, style)],
      [1, c(PAL.oakDark, style)],
    ]),
    ln(style, 0.9),
  );
  const m = 6;
  rrect(ctx, x1 + m, y1 + m, w - m * 2, h - m * 2, 2, c(PAL.paper, style), ln(style, 0.55), 2);
  const mat = 15;
  const ax = x1 + m + mat;
  const ay = y1 + m + mat;
  const aw = w - (m + mat) * 2;
  const ah = h - (m + mat) * 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(ax, ay, aw, ah);
  ctx.clip();
  ctx.fillStyle = c(PAL.artBg, style);
  ctx.fillRect(ax, ay, aw, ah);
  ell(ctx, ax + aw * 0.36, ay + ah * 0.62, aw * 0.34, aw * 0.34, c(PAL.artA, style), ln(style, 0.7), 1.8);
  ctx.beginPath();
  ctx.moveTo(ax + aw * 0.52, ay + ah);
  ctx.quadraticCurveTo(ax + aw * 0.6, ay + ah * 0.28, ax + aw * 0.92, ay + ah * 0.34);
  ctx.lineTo(ax + aw, ay + ah);
  ctx.closePath();
  ctx.fillStyle = c(PAL.artB, style);
  ctx.fill();
  strokeNow(ctx, ln(style, 0.7), 1.8);
  ell(ctx, ax + aw * 0.74, ay + ah * 0.2, aw * 0.1, aw * 0.1, c(PAL.artC, style), ln(style, 0.7), 1.8);
  ctx.fillStyle = c(PAL.artD, style, 0.85);
  ctx.fillRect(ax + aw * 0.12, ay + ah * 0.72, aw * 0.34, ah * 0.03);
  ctx.fillStyle = c(PAL.shadow, style, 0.07);
  ctx.fillRect(ax, ay, aw, ah * 0.12);
  ctx.restore();

  ctx.strokeStyle = ln(style, 0.6);
  ctx.lineWidth = 1.8;
  ctx.strokeRect(ax, ay, aw, ah);
}

function drawPlant(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const x = 2.92;
  const z = 5.5;
  const cx = px(cam, x, z);
  const floorY = py(cam, 0, z);
  const potH = 0.42;
  const potTop = py(cam, potH, z);
  const rxTop = (cam.focal * 0.2) / z;
  const rxBot = rxTop * 0.8;

  ell(ctx, cx, floorY + 2, rxTop * 1.5, rxTop * 0.28, c(PAL.shadow, style, 0.16));
  ctx.beginPath();
  ctx.moveTo(cx - rxTop, potTop);
  ctx.lineTo(cx + rxTop, potTop);
  ctx.lineTo(cx + rxBot, floorY);
  ctx.quadraticCurveTo(cx, floorY + rxBot * 0.34, cx - rxBot, floorY);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, cx - rxTop, cx + rxTop, [
    [0, c(PAL.ceramic, style)],
    [0.45, c(PAL.ceramic, style)],
    [1, c(PAL.ceramicShade, style)],
  ]);
  ctx.fill();
  strokeNow(ctx, ln(style, 0.9), OUT);
  ell(ctx, cx, potTop, rxTop, rxTop * 0.17, c(PAL.ceramic, style), ln(style, 0.9), 2.6);
  ell(ctx, cx, potTop + 1, rxTop * 0.84, rxTop * 0.13, c(PAL.soil, style), ln(style, 0.6), 1.8);

  const topX = cx - 4;
  const topY = py(cam, 1.55, z);
  const branches: Array<[number, number, number, number]> = [
    [cx + 4, potTop - 40, cx + 52, potTop - 96],
    [cx - 6, potTop - 76, cx - 54, potTop - 132],
    [cx - 2, potTop - 124, cx + 40, potTop - 178],
    [cx - 5, potTop - 168, cx - 34, potTop - 216],
  ];
  ctx.lineCap = 'round';
  const strokeStem = (draw: () => void, width: number): void => {
    ctx.strokeStyle = ln(style, 0.85);
    ctx.lineWidth = width + 4;
    draw();
    ctx.strokeStyle = c(PAL.stem, style);
    ctx.lineWidth = width;
    draw();
    ctx.stroke();
  };
  strokeStem(() => {
    ctx.beginPath();
    ctx.moveTo(cx, potTop);
    ctx.quadraticCurveTo(cx - 12, (potTop + topY) / 2, topX, topY);
  }, 3.8);
  for (const [bx1, by1, bx2, by2] of branches) {
    strokeStem(() => {
      ctx.beginPath();
      ctx.moveTo(bx1, by1);
      ctx.quadraticCurveTo((bx1 + bx2) / 2, by1 - 14, bx2, by2);
    }, 2.2);
  }

  const leaves: Array<[number, number, number, number, number, string]> = [
    [-56, -138, 22, 10, -0.5, PAL.leafB],
    [46, -184, 24, 11, 0.45, PAL.leafB],
    [-34, -222, 22, 10, -0.35, PAL.leafB],
    [18, -238, 22, 10, -0.15, PAL.leafA],
    [-70, -118, 20, 9, -0.75, PAL.leafA],
    [58, -104, 21, 10, 0.7, PAL.leafA],
    [-20, -180, 25, 11, 0.25, PAL.leafA],
    [44, -150, 23, 10, 0.35, PAL.leafC],
    [-8, -214, 23, 10, -0.4, PAL.leafC],
    [24, -200, 20, 9, 0.55, PAL.leafC],
    [-46, -168, 21, 9, -0.15, PAL.leafC],
    [60, -140, 17, 8, 0.9, PAL.leafB],
    [0, -166, 22, 10, 0.1, PAL.leafA],
    [-30, -128, 22, 10, -0.25, PAL.leafA],
    [36, -226, 18, 8, 0.2, PAL.leafA],
  ];
  for (const [dx, dy, lrx, lry, rot, col] of leaves) {
    ctx.save();
    ctx.translate(cx + dx, potTop + dy);
    ctx.rotate(rot);
    const g = hgrad(ctx, -lrx, lrx, [
      [0, c(col, style)],
      [1, c(PAL.leafB, style)],
    ]);
    ctx.beginPath();
    ctx.ellipse(0, 0, lrx, lry, 0, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    strokeNow(ctx, ln(style, 0.8), 2.2);
    ctx.strokeStyle = withAlpha('#ffffff', 0.22);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-lrx * 0.8, 0);
    ctx.lineTo(lrx * 0.8, 0);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawFloorFurniture(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  if (spec.id === 'sala') drawSalaRug(ctx, spec, style);
}

export function drawFurniture(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  if (spec.id !== 'sala') return;
  drawArt(ctx, spec, style);
  drawSideboard(ctx, spec, style);
  drawPlant(ctx, spec, style);
  drawSofa(ctx, spec, style);
  drawCoffeeTable(ctx, spec, style);
}
