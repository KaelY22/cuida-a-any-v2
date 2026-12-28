import { tinted, withAlpha } from './color';
import type { PhaseStyle } from './lighting';
import { projectX, projectY, type Camera } from './projection';
import type { ShellSpec } from './shells';

const PAL = {
  fabric: '#f5eee2',
  fabricLight: '#fffaF1',
  fabricShade: '#e2d4bf',
  fabricDeep: '#c7b69d',
  pillow: '#efc39c',
  pillowShade: '#cc966c',
  sage: '#cbd5bd',
  sageShade: '#9fae90',
  throw: '#dfb99c',
  throwShade: '#bc9375',
  knit: '#efe4d2',
  knitShade: '#cfbea6',
  oak: '#dcc19b',
  oakLight: '#f4e6cd',
  oakDark: '#b8986e',
  oakDeep: '#8f7352',
  rug: '#f4ede3',
  rugFar: '#fcf8f1',
  rugEdge: '#dfb79f',
  rugSage: '#c3cdb6',
  paper: '#fbf7ee',
  ceramic: '#f8f3ea',
  ceramicShade: '#d9cdba',
  artBg: '#faf4e8',
  artA: '#dda684',
  artB: '#c98f66',
  artC: '#e9cfae',
  artD: '#aab99d',
  pampas: '#ecdac2',
  soil: '#6b5646',
  stem: '#93795b',
  leafA: '#93ab8d',
  leafB: '#759276',
  leafC: '#b3c6a9',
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

function tracePts(ctx: CanvasRenderingContext2D, pts: Pt[]): void {
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    if (i === 0) ctx.moveTo(p[0], p[1]);
    else ctx.lineTo(p[0], p[1]);
  }
  ctx.closePath();
}

function quad(ctx: CanvasRenderingContext2D, pts: Pt[], fill: Paint, stroke?: string, lw = OUT): void {
  ctx.beginPath();
  tracePts(ctx, pts);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) strokeNow(ctx, stroke, lw);
}

function smooth(ctx: CanvasRenderingContext2D, pts: Pt[], fill: Paint, stroke?: string, lw = OUT): void {
  const n = pts.length;
  const last = pts[n - 1]!;
  const first = pts[0]!;
  ctx.beginPath();
  ctx.moveTo((last[0] + first[0]) / 2, (last[1] + first[1]) / 2);
  for (let i = 0; i < n; i++) {
    const cur = pts[i]!;
    const next = pts[(i + 1) % n]!;
    ctx.quadraticCurveTo(cur[0], cur[1], (cur[0] + next[0]) / 2, (cur[1] + next[1]) / 2);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) strokeNow(ctx, stroke, lw);
}

function strokePoly(ctx: CanvasRenderingContext2D, pts: Pt[], stroke: string, lw: number): void {
  ctx.beginPath();
  tracePts(ctx, pts);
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

function softShadow(ctx: CanvasRenderingContext2D, style: PhaseStyle, alpha: number, blur: number, path: () => void): void {
  ctx.save();
  ctx.filter = `blur(${blur}px)`;
  ctx.beginPath();
  path();
  ctx.fillStyle = c(PAL.shadow, style, alpha);
  ctx.fill();
  ctx.restore();
}

function highlight(ctx: CanvasRenderingContext2D, draw: () => void, alpha = 0.35, width = 2.4): void {
  ctx.save();
  ctx.strokeStyle = withAlpha('#ffffff', alpha);
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  draw();
  ctx.stroke();
  ctx.restore();
}

function leg(ctx: CanvasRenderingContext2D, style: PhaseStyle, x: number, yTop: number, yBot: number, topW: number, botW: number, splay = 0, lw = OUT_S): void {
  ctx.beginPath();
  ctx.moveTo(x - topW, yTop);
  ctx.lineTo(x + topW, yTop);
  ctx.lineTo(x + splay + botW, yBot);
  ctx.lineTo(x + splay - botW, yBot);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, x - botW, x + botW, [
    [0, c(PAL.oak, style)],
    [0.45, c(PAL.oakLight, style)],
    [1, c(PAL.oakDeep, style)],
  ]);
  ctx.fill();
  strokeNow(ctx, ln(style, 0.85), lw);
}

function wavyHang(ctx: CanvasRenderingContext2D, x1: number, x2: number, yTop: number, yBot: number, bumps: number): void {
  ctx.beginPath();
  ctx.moveTo(x1, yTop);
  ctx.lineTo(x1, yBot - 8);
  const w = (x2 - x1) / bumps;
  for (let i = 0; i < bumps; i++) {
    ctx.quadraticCurveTo(x1 + w * (i + 0.5), yBot + 10, x1 + w * (i + 1), yBot - 6);
  }
  ctx.lineTo(x2, yTop);
  ctx.closePath();
}

function drawSalaRug(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const x1 = -3.26;
  const x2 = -0.62;
  const zFar = 5.95;
  const zNear = 3.0;
  const pt = (x: number, z: number): Pt => [px(cam, x, z), py(cam, 0, z)];
  const outer: Pt[] = [pt(x1, zFar), pt(x2, zFar), pt(x2, zNear), pt(x1, zNear)];

  softShadow(ctx, style, 0.16, 10, () => {
    const s: Pt[] = [pt(x1 - 0.04, zFar + 0.05), pt(x2 + 0.04, zFar + 0.05), pt(x2 + 0.04, zNear + 0.06), pt(x1 - 0.04, zNear + 0.06)];
    tracePts(ctx, s);
  });

  const fringeN = 22;
  for (let i = 0; i < fringeN; i++) {
    const fx = x1 + ((x2 - x1) * (i + 0.5)) / fringeN;
    const a = pt(fx, zNear);
    const b = pt(fx, zNear - 0.075);
    ctx.strokeStyle = c(PAL.rugEdge, style, 0.7);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }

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
  strokePoly(ctx, inset(0.17), c(PAL.rugEdge, style, 0.6), 2.8);
  strokePoly(ctx, inset(0.28), c(PAL.rugSage, style, 0.45), 2);

  const sheen = ctx.createLinearGradient(outer[0]![0], outer[0]![1], outer[2]![0], outer[2]![1]);
  sheen.addColorStop(0, withAlpha('#ffffff', 0.08));
  sheen.addColorStop(0.5, withAlpha('#ffffff', 0));
  sheen.addColorStop(1, withAlpha('#ffffff', 0.05));
  quad(ctx, outer, sheen);
}

function drawSofa(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const xL = -3.12;
  const xR = -0.9;
  const zF = 4.62;
  const zB = 5.66;
  const armW = 0.28;
  const innerL = xL + armW;
  const innerR = xR - armW;
  const zBackFace = 5.38;
  const seatY = 0.5;
  const baseY = 0.33;
  const backY = 1.0;
  const baseBot = 0.12;
  const armY = 0.74;

  const floor = (x: number, z: number): Pt => [px(cam, x, z), py(cam, 0, z)];
  softShadow(ctx, style, 0.22, 16, () => {
    tracePts(ctx, [floor(xL - 0.06, zF - 0.18), floor(xR + 0.06, zF - 0.18), floor(xR + 0.08, zB + 0.1), floor(xL - 0.08, zB + 0.1)]);
  });

  for (const [lx, lz, dark, splay] of [
    [xL + 0.22, zB - 0.16, true, -0.03],
    [xR - 0.22, zB - 0.16, true, 0.03],
    [xL + 0.22, zF + 0.12, false, -0.04],
    [xR - 0.22, zF + 0.12, false, 0.04],
  ] as const) {
    if (dark) continue;
    leg(ctx, style, px(cam, lx, lz), py(cam, baseBot, lz), py(cam, 0, lz), 5, 6.5, splay, 2.6);
  }

  const fx1 = px(cam, xL, zF);
  const fx2 = px(cam, xR, zF);
  rrect(
    ctx,
    fx1 + 2,
    py(cam, baseY, zF),
    fx2 - fx1 - 4,
    py(cam, baseBot, zF) - py(cam, baseY, zF),
    14,
    vgrad(ctx, py(cam, baseY, zF), py(cam, baseBot, zF), [
      [0, c(PAL.fabricShade, style)],
      [1, c(PAL.fabricDeep, style)],
    ]),
    ln(style, 0.85),
  );

  const cushions = 2;
  const cw = (innerR - innerL) / cushions;
  for (let i = 0; i < cushions; i++) {
    const cx1 = innerL + cw * i + 0.015;
    const cx2 = innerL + cw * (i + 1) - 0.015;
    smooth(
      ctx,
      [
        [px(cam, cx1, zF - 0.04), py(cam, seatY, zF - 0.04)],
        [px(cam, cx2, zF - 0.04), py(cam, seatY, zF - 0.04)],
        [px(cam, cx2, zBackFace), py(cam, seatY, zBackFace)],
        [px(cam, cx1, zBackFace), py(cam, seatY, zBackFace)],
      ],
      vgrad(ctx, py(cam, seatY, zBackFace), py(cam, seatY, zF - 0.04), [
        [0, c(PAL.fabric, style)],
        [1, c(PAL.fabricLight, style)],
      ]),
      ln(style, 0.65),
      2.4,
    );
    const sxf1 = px(cam, cx1, zF - 0.04);
    const sxf2 = px(cam, cx2, zF - 0.04);
    const syT = py(cam, seatY, zF - 0.04);
    const syB = py(cam, baseY, zF - 0.04);
    rrect(
      ctx,
      sxf1,
      syT,
      sxf2 - sxf1,
      syB - syT,
      20,
      vgrad(ctx, syT, syB, [
        [0, c(PAL.fabricLight, style)],
        [0.45, c(PAL.fabric, style)],
        [1, c(PAL.fabricShade, style)],
      ]),
      ln(style, 0.85),
    );
    highlight(ctx, () => {
      ctx.moveTo(sxf1 + 14, syT + 7);
      ctx.lineTo(sxf2 - 14, syT + 7);
    }, 0.45, 2.6);
  }

  for (let i = 0; i < cushions; i++) {
    const cx1 = innerL + cw * i + 0.02;
    const cx2 = innerL + cw * (i + 1) - 0.02;
    const bx1 = px(cam, cx1, zBackFace);
    const bx2 = px(cam, cx2, zBackFace);
    const byTop = py(cam, backY, zBackFace);
    const byBot = py(cam, seatY, zBackFace);
    rrect(
      ctx,
      bx1,
      byTop,
      bx2 - bx1,
      byBot - byTop + 4,
      28,
      vgrad(ctx, byTop, byBot, [
        [0, c(PAL.fabricLight, style)],
        [0.5, c(PAL.fabric, style)],
        [1, c(PAL.fabricShade, style)],
      ]),
      ln(style, 0.85),
    );
    highlight(ctx, () => {
      ctx.ellipse((bx1 + bx2) / 2, byTop + (byBot - byTop) * 0.3, (bx2 - bx1) * 0.3, (byBot - byTop) * 0.16, 0, Math.PI * 1.1, Math.PI * 1.9);
    }, 0.4, 2.6);
  }

  const pillow = (x1p: number, x2p: number, z: number, bot: number, top: number, tilt: number, col: string, shadeCol: string): void => {
    const tl: Pt = [px(cam, x1p + tilt, z), py(cam, top, z)];
    const tr: Pt = [px(cam, x2p + tilt, z), py(cam, top, z)];
    const br: Pt = [px(cam, x2p, z), py(cam, bot, z)];
    const bl: Pt = [px(cam, x1p, z), py(cam, bot, z)];
    smooth(
      ctx,
      [bl, br, tr, tl],
      vgrad(ctx, top > bot ? py(cam, top, z) : tl[1], br[1], [
        [0, c(col, style)],
        [1, c(shadeCol, style)],
      ]),
      ln(style, 0.85),
    );
    highlight(ctx, () => {
      ctx.ellipse((bl[0] + tr[0]) / 2, (bl[1] + tr[1]) / 2 - 4, (br[0] - bl[0]) * 0.22, (bl[1] - tl[1]) * 0.2, -0.3, Math.PI * 1.05, Math.PI * 1.6);
    }, 0.45, 2.2);
  };
  pillow(-2.78, -2.32, 5.24, 0.55, 0.94, 0.05, PAL.pillow, PAL.pillowShade);
  pillow(-1.72, -1.28, 5.24, 0.55, 0.92, -0.05, PAL.sage, PAL.sageShade);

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
    const ayT = py(cam, armY, zF);
    const ayB = py(cam, baseBot, zF);
    rrect(
      ctx,
      afx1,
      ayT,
      afx2 - afx1,
      ayB - ayT,
      22,
      vgrad(ctx, ayT, ayB, [
        [0, c(PAL.fabricLight, style)],
        [0.4, c(PAL.fabric, style)],
        [1, c(PAL.fabricShade, style)],
      ]),
      ln(style, 0.85),
    );
    highlight(ctx, () => {
      ctx.moveTo(afx1 + 12, ayT + 9);
      ctx.lineTo(afx2 - 12, ayT + 9);
    }, 0.45, 2.4);
  }

  const blX1 = innerR + 0.03;
  const blX2 = xR - 0.03;
  quad(
    ctx,
    [
      [px(cam, blX1, zF - 0.04), py(cam, armY + 0.02, zF - 0.04)],
      [px(cam, blX2, zF - 0.04), py(cam, armY + 0.02, zF - 0.04)],
      [px(cam, blX2, zB - 0.08), py(cam, armY + 0.02, zB - 0.08)],
      [px(cam, blX1, zB - 0.08), py(cam, armY + 0.02, zB - 0.08)],
    ],
    vgrad(ctx, py(cam, armY + 0.02, zB), py(cam, armY + 0.02, zF), [
      [0, c(PAL.throwShade, style)],
      [1, c(PAL.throw, style)],
    ]),
    ln(style, 0.85),
  );
  const blfx1 = px(cam, blX1, zF - 0.04);
  const blfx2 = px(cam, blX2, zF - 0.04);
  const blT = py(cam, armY + 0.02, zF - 0.04);
  const blB = py(cam, 0.2, zF - 0.04);
  wavyHang(ctx, blfx1, blfx2, blT, blB, 2);
  ctx.fillStyle = vgrad(ctx, blT, blB, [
    [0, c(PAL.throw, style)],
    [1, c(PAL.throwShade, style)],
  ]);
  ctx.fill();
  strokeNow(ctx, ln(style, 0.85), OUT);
  ctx.save();
  ctx.strokeStyle = c(PAL.throwShade, style, 0.8);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  const blW = blfx2 - blfx1;
  for (const k of [0.34, 0.67]) {
    ctx.beginPath();
    ctx.moveTo(blfx1 + blW * k, blT + 10);
    ctx.quadraticCurveTo(blfx1 + blW * k + 3, (blT + blB) / 2, blfx1 + blW * k - 2, blB - 12);
    ctx.stroke();
  }
  for (const k of [0.16, 0.5, 0.82]) {
    const fx = blfx1 + blW * k;
    ctx.beginPath();
    ctx.moveTo(fx, blB - 2);
    ctx.lineTo(fx, blB + 9);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPouf(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const x = -0.95;
  const z = 3.4;
  const r = 0.3;
  const h = 0.34;
  const cx = px(cam, x, z);
  const floorY = py(cam, 0, z);
  const topY = py(cam, h, z);
  const rx = (cam.focal * r) / z;
  const ry = rx * 0.17;

  softShadow(ctx, style, 0.22, 8, () => {
    ctx.ellipse(cx + 6, floorY + 2, rx * 1.12, ry * 1.1, 0, 0, Math.PI * 2);
  });

  ctx.beginPath();
  ctx.moveTo(cx - rx * 0.94, topY);
  ctx.lineTo(cx - rx, floorY);
  ctx.quadraticCurveTo(cx, floorY + ry * 0.85, cx + rx, floorY);
  ctx.lineTo(cx + rx * 0.94, topY);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, cx - rx, cx + rx, [
    [0, c(PAL.knit, style)],
    [0.45, c(PAL.knit, style)],
    [1, c(PAL.knitShade, style)],
  ]);
  ctx.fill();
  strokeNow(ctx, ln(style, 0.88), OUT);

  ctx.strokeStyle = c(PAL.knitShade, style, 0.85);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const k of [-0.45, 0.45]) {
    ctx.beginPath();
    ctx.moveTo(cx + rx * k * 0.7, topY + ry * 0.6);
    ctx.quadraticCurveTo(cx + rx * k * 1.05, (topY + floorY) / 2, cx + rx * k * 0.86, floorY - 6);
    ctx.stroke();
  }

  ell(
    ctx,
    cx,
    topY,
    rx * 0.96,
    ry,
    hgrad(ctx, cx - rx, cx + rx, [
      [0, c(PAL.knit, style)],
      [0.6, c(PAL.fabricLight, style)],
      [1, c(PAL.knitShade, style)],
    ]),
    ln(style, 0.9),
    OUT,
  );
  ell(ctx, cx, topY, rx * 0.6, ry * 0.55, hgrad(ctx, cx - rx, cx + rx, [
    [0, c(PAL.knitShade, style, 0.35)],
    [1, c(PAL.knit, style, 0)],
  ]));
  ell(ctx, cx, topY + 1, rx * 0.14, ry * 0.2, c(PAL.knitShade, style), ln(style, 0.75), 2);
  highlight(ctx, () => {
    ctx.ellipse(cx, topY, rx * 0.72, ry * 0.7, 0, Math.PI * 1.1, Math.PI * 1.6);
  }, 0.5, 2.2);
}

function drawCoffeeTable(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const x = -2.05;
  const z = 3.95;
  const topY = 0.36;
  const cx = px(cam, x, z);
  const cy = py(cam, topY, z);
  const floorY = py(cam, 0, z);
  const rx = (cam.focal * 0.6) / z;
  const ry = rx * 0.16;
  const thick = 13;

  softShadow(ctx, style, 0.22, 10, () => {
    ctx.ellipse(cx + 4, floorY + 3, rx * 0.98, ry * 1.05, 0, 0, Math.PI * 2);
  });

  const legTop = cy + thick * 0.7;
  for (const [ox, zOff, splay, back] of [[-0.62, 0, -12, true], [0.62, 0, 12, true], [-0.74, 14, -16, false], [0.74, 14, 16, false]] as const) {
    leg(ctx, style, cx + rx * ox, legTop, floorY - zOff, 6, 8, splay, 2.6);
    if (back) continue;
  }

  const shelfY = (cy + floorY) / 2 + 6;
  ell(
    ctx,
    cx,
    shelfY,
    rx * 0.62,
    ry * 0.62,
    vgrad(ctx, shelfY - ry * 0.6, shelfY + ry * 0.6, [
      [0, c(PAL.oak, style)],
      [1, c(PAL.oakDark, style)],
    ]),
    ln(style, 0.85),
    OUT_S,
  );

  for (const [ox, zOff, splay] of [[-0.74, 14, -16], [0.74, 14, 16]] as const) {
    leg(ctx, style, cx + rx * ox, cy + thick * 0.4, floorY - zOff + 6, 6, 8, splay, 2.6);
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
  highlight(ctx, () => {
    ctx.ellipse(cx, cy, rx - 9, ry - 5, 0, Math.PI * 1.05, Math.PI * 1.55);
  }, 0.5, 2.6);

  const bx = cx + 52;
  for (const [i, col] of [[0, PAL.artB], [1, PAL.artD]] as const) {
    const by = cy + 2 - i * 11;
    const bw = 62;
    const bh = 9;
    const bx1 = bx - i * 5;
    quad(
      ctx,
      [
        [bx1 - bw / 2, by],
        [bx1 + bw / 2, by],
        [bx1 + bw / 2 + 6, by - bh],
        [bx1 - bw / 2 + 6, by - bh],
      ],
      c(i === 0 ? PAL.paper : PAL.fabricShade, style),
      ln(style, 0.8),
      2,
    );
    quad(
      ctx,
      [
        [bx1 - bw / 2, by],
        [bx1 + bw / 2, by],
        [bx1 + bw / 2, by + 6],
        [bx1 - bw / 2, by + 6],
      ],
      c(col, style),
      ln(style, 0.8),
      2,
    );
  }

  const mx = cx + 92;
  const my = cy - 4;
  ctx.beginPath();
  ctx.moveTo(mx - 12, my - 26);
  ctx.lineTo(mx + 12, my - 26);
  ctx.quadraticCurveTo(mx + 12, my + 2, mx, my + 2);
  ctx.quadraticCurveTo(mx - 12, my + 2, mx - 12, my - 26);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, mx - 12, mx + 12, [
    [0, c(PAL.sage, style)],
    [1, c(PAL.sageShade, style)],
  ]);
  ctx.fill();
  strokeNow(ctx, ln(style, 0.88), OUT_S);
  ctx.beginPath();
  ctx.ellipse(mx + 15, my - 14, 7, 8, 0.3, Math.PI * 0.5, Math.PI * 1.5);
  strokeNow(ctx, ln(style, 0.88), 4.6);
  highlight(ctx, () => {
    ctx.moveTo(mx - 7, my - 22);
    ctx.lineTo(mx - 7, my - 10);
  }, 0.4, 2);

  const vx = cx - 26;
  const vy = cy - 2;
  ctx.lineCap = 'round';
  for (const [dx, bend] of [[-7, -48], [2, -60], [10, -42]] as const) {
    ctx.strokeStyle = c(PAL.stem, style);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(vx, vy - 26);
    ctx.quadraticCurveTo(vx + dx * 0.4, vy - 26 + bend * 0.6, vx + dx, vy - 26 + bend);
    ctx.stroke();
    for (const [k, off] of [[0.62, 6], [0.86, -6]] as const) {
      ctx.save();
      ctx.translate(vx + dx * k + off, vy - 26 + bend * k - 4);
      ctx.rotate(dx * 0.06 - 0.5);
      ell(ctx, 0, 0, 9, 4.2, c(k === 0.62 ? PAL.leafA : PAL.leafC, style), ln(style, 0.8), 2);
      ctx.restore();
    }
  }
  ctx.beginPath();
  ctx.moveTo(vx - 7, vy - 28);
  ctx.quadraticCurveTo(vx - 18, vy - 10, vx - 9, vy);
  ctx.lineTo(vx + 9, vy);
  ctx.quadraticCurveTo(vx + 18, vy - 10, vx + 7, vy - 28);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, vx - 16, vx + 16, [
    [0, c(PAL.ceramic, style)],
    [0.55, c(PAL.ceramicShade, style)],
    [1, c(PAL.ceramicShade, style)],
  ]);
  ctx.fill();
  strokeNow(ctx, ln(style, 0.9), OUT_S);
  ell(ctx, vx, vy - 28, 7, 2.4, c(PAL.ceramic, style), ln(style, 0.9), 2);
}

function drawSideboard(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const x1 = 1.5;
  const x2 = 2.62;
  const zF = 5.84;
  const zB = 6.14;
  const topY = 0.62;
  const legY = 0.13;
  const floor = (x: number, z: number): Pt => [px(cam, x, z), py(cam, 0, z)];

  softShadow(ctx, style, 0.2, 12, () => {
    tracePts(ctx, [floor(x1 - 0.04, zF - 0.08), floor(x2 + 0.04, zF - 0.08), floor(x2 + 0.05, 6.22), floor(x1 - 0.05, 6.22)]);
  });

  for (const [lx, splay] of [[x1 + 0.14, -0.04], [x2 - 0.14, 0.04]] as const) {
    leg(ctx, style, px(cam, lx, zF + 0.06), py(cam, legY, zF + 0.06), py(cam, 0, zF + 0.06), 5.5, 6.5, splay, 2.6);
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
    16,
    vgrad(ctx, fyTop, fyBot, [
      [0, c(PAL.oakLight, style)],
      [0.4, c(PAL.oak, style)],
      [1, c(PAL.oakDark, style)],
    ]),
    ln(style, 0.9),
  );

  const midX = px(cam, (x1 + x2) / 2, zF);
  ctx.strokeStyle = ln(style, 0.6);
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(midX, fyTop + 8);
  ctx.lineTo(midX, fyBot - 8);
  ctx.stroke();

  ctx.save();
  ctx.strokeStyle = c(PAL.oakDark, style, 0.4);
  ctx.lineWidth = 2;
  for (const doorX of [fx1 + 10, midX + 8]) {
    const dw = (midX - fx1 - 16);
    for (let s = 1; s <= 5; s++) {
      const sx = doorX + (dw * s) / 6;
      ctx.beginPath();
      ctx.moveTo(sx, fyTop + 16);
      ctx.lineTo(sx, fyBot - 16);
      ctx.stroke();
    }
  }
  ctx.restore();

  for (const kx of [fx1 + 26, midX - 14, midX + 14, fx2 - 26]) {
    if (Math.abs(kx - midX) < 20) continue;
    const ky = (fyTop + fyBot) / 2 + 2;
    ell(ctx, kx, ky, 6.5, 6.5, c(PAL.oakDeep, style), ln(style, 0.9), 2.2);
    ell(ctx, kx - 2, ky - 2, 1.8, 1.8, withAlpha('#ffffff', 0.4));
  }
  for (const kx of [midX - 13, midX + 13]) {
    const ky = (fyTop + fyBot) / 2 + 2;
    ell(ctx, kx, ky, 6.5, 6.5, c(PAL.oakDeep, style), ln(style, 0.9), 2.2);
    ell(ctx, kx - 2, ky - 2, 1.8, 1.8, withAlpha('#ffffff', 0.4));
  }

  quad(
    ctx,
    [
      [px(cam, x1 - 0.04, zF - 0.03), py(cam, topY, zF - 0.03)],
      [px(cam, x2 + 0.04, zF - 0.03), py(cam, topY, zF - 0.03)],
      [px(cam, x2 + 0.04, zB), py(cam, topY, zB)],
      [px(cam, x1 - 0.04, zB), py(cam, topY, zB)],
    ],
    vgrad(ctx, py(cam, topY, zB), py(cam, topY, zF - 0.03), [
      [0, c(PAL.oak, style)],
      [1, c(PAL.oakLight, style)],
    ]),
    ln(style, 0.9),
  );
  rrect(
    ctx,
    px(cam, x1 - 0.04, zF - 0.03),
    py(cam, topY, zF - 0.03),
    px(cam, x2 + 0.04, zF - 0.03) - px(cam, x1 - 0.04, zF - 0.03),
    6,
    7,
    c(PAL.oak, style),
    ln(style, 0.9),
    OUT_S,
  );

  const bz = 6.0;
  const bx = 1.68;
  for (const [i, col] of [[0, PAL.artB], [1, PAL.artC], [2, PAL.artA]] as const) {
    const by = topY + 0.02 * (i + 1);
    const off = 0.02 * (2 - i);
    quad(
      ctx,
      [
        [px(cam, bx + off, bz), py(cam, by, bz)],
        [px(cam, bx + 0.32 + off, bz), py(cam, by, bz)],
        [px(cam, bx + 0.32 + off, bz), py(cam, by - 0.026, bz)],
        [px(cam, bx + off, bz), py(cam, by - 0.026, bz)],
      ],
      c(i === 0 ? PAL.paper : PAL.fabricShade, style),
      ln(style, 0.75),
      1.8,
    );
    quad(
      ctx,
      [
        [px(cam, bx + off, bz), py(cam, by, bz)],
        [px(cam, bx + 0.32 + off, bz), py(cam, by, bz)],
        [px(cam, bx + 0.32 + off, bz + 0.16), py(cam, by, bz + 0.16)],
        [px(cam, bx + off, bz + 0.16), py(cam, by, bz + 0.16)],
      ],
      c(col, style),
      ln(style, 0.8),
      2,
    );
  }

  const pfx = px(cam, 2.13, bz);
  const pfBase = py(cam, topY, bz);
  const pfTop = py(cam, topY + 0.2, bz);
  quad(
    ctx,
    [
      [pfx - 13, pfTop + 6],
      [pfx + 12, pfTop],
      [pfx + 16, pfBase],
      [pfx - 9, pfBase - 5],
    ],
    c(PAL.paper, style),
    ln(style, 0.85),
    2.4,
  );
  ctx.save();
  ctx.translate(pfx + 1, (pfTop + pfBase) / 2);
  ctx.rotate(0.08);
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-8, -4, -6, -9, -1, -5);
  ctx.bezierCurveTo(4, -9, 7, -4, 0, 3);
  ctx.fillStyle = c(PAL.pillow, style);
  ctx.fill();
  ctx.restore();

  const sx = px(cam, 2.42, bz);
  const sBase = py(cam, topY, bz);
  const sTop = py(cam, topY + 0.34, bz);
  ctx.beginPath();
  ctx.moveTo(sx - 8, sTop);
  ctx.bezierCurveTo(sx - 22, sTop + 24, sx - 15, sBase, sx - 10, sBase);
  ctx.lineTo(sx + 10, sBase);
  ctx.bezierCurveTo(sx + 15, sBase, sx + 22, sTop + 24, sx + 8, sTop);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, sx - 16, sx + 16, [
    [0, c(PAL.ceramic, style)],
    [0.5, c(PAL.ceramicShade, style)],
    [1, c(PAL.ceramicShade, style)],
  ]);
  ctx.fill();
  strokeNow(ctx, ln(style, 0.9), OUT_S);
  ell(ctx, sx, sTop, 8, 2.6, c(PAL.ceramic, style), ln(style, 0.9), 2);
  for (const [dx, tip, bend] of [[-16, -46, -8], [4, -64, 6], [20, -40, 12]] as const) {
    ctx.strokeStyle = ln(style, 0.7);
    ctx.lineWidth = 4.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sTop);
    ctx.quadraticCurveTo(sx + bend, sTop - 20, sx + dx, sTop + tip + 8);
    ctx.stroke();
    ctx.strokeStyle = c(PAL.stem, style);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.translate(sx + dx, sTop + tip);
    ctx.rotate(dx * 0.025);
    for (const [k, col] of [[0, PAL.pampas], [1, PAL.pillow], [2, PAL.fabricShade]] as const) {
      ctx.save();
      ctx.translate((k - 1) * 8, k * 4);
      ctx.rotate((k - 1) * 0.3);
      smooth(ctx, [[0, -20], [8, 0], [0, 16], [-8, 0]], c(col, style), ln(style, 0.65), 1.6);
      ctx.restore();
    }
    ctx.restore();
  }
}

function drawArt(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const z = spec.depth;
  const wx1 = 1.64;
  const wx2 = 2.64;
  const wy1 = 1.3;
  const wy2 = 2.34;
  const x1 = px(cam, wx1, z);
  const x2 = px(cam, wx2, z);
  const y1 = py(cam, wy2, z);
  const y2 = py(cam, wy1, z);
  const w = x2 - x1;
  const h = y2 - y1;

  softShadow(ctx, style, 0.18, 8, () => {
    ctx.rect(x1 + 6, y1 + 8, w, h);
  });
  rrect(
    ctx,
    x1,
    y1,
    w,
    h,
    5,
    hgrad(ctx, x1, x2, [
      [0, c(PAL.oakLight, style)],
      [0.5, c(PAL.oak, style)],
      [1, c(PAL.oakDark, style)],
    ]),
    ln(style, 0.9),
  );
  const m = 6;
  rrect(ctx, x1 + m, y1 + m, w - m * 2, h - m * 2, 3, c(PAL.paper, style), ln(style, 0.55), 2);
  const mat = 16;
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

  ctx.beginPath();
  ctx.moveTo(ax + aw * 0.18, ay + ah);
  ctx.lineTo(ax + aw * 0.18, ay + ah * 0.46);
  ctx.arc(ax + aw * 0.42, ay + ah * 0.46, aw * 0.24, Math.PI, 0);
  ctx.lineTo(ax + aw * 0.66, ay + ah);
  ctx.closePath();
  ctx.fillStyle = c(PAL.artA, style);
  ctx.fill();
  strokeNow(ctx, ln(style, 0.75), 2);

  ell(ctx, ax + aw * 0.7, ay + ah * 0.25, aw * 0.13, aw * 0.13, c(PAL.artC, style), ln(style, 0.75), 2);

  ctx.beginPath();
  ctx.moveTo(ax + aw * 0.4, ay + ah);
  ctx.quadraticCurveTo(ax + aw * 0.68, ay + ah * 0.54, ax + aw, ay + ah * 0.6);
  ctx.lineTo(ax + aw, ay + ah);
  ctx.closePath();
  ctx.fillStyle = c(PAL.artD, style);
  ctx.fill();
  strokeNow(ctx, ln(style, 0.75), 2);

  ctx.fillStyle = c(PAL.artB, style, 0.8);
  ctx.fillRect(ax + aw * 0.1, ay + ah * 0.86, aw * 0.24, ah * 0.025);
  ctx.fillStyle = c(PAL.shadow, style, 0.06);
  ctx.fillRect(ax, ay, aw, ah * 0.1);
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
  const potH = 0.44;
  const potTop = py(cam, potH, z);
  const rxTop = (cam.focal * 0.2) / z;
  const rxBot = rxTop * 0.78;

  softShadow(ctx, style, 0.22, 8, () => {
    ctx.ellipse(cx + 4, floorY + 2, rxTop * 1.5, rxTop * 0.3, 0, 0, Math.PI * 2);
  });
  ctx.beginPath();
  ctx.moveTo(cx - rxTop, potTop);
  ctx.bezierCurveTo(cx - rxTop * 1.12, (potTop + floorY) / 2, cx - rxBot * 1.1, floorY - 6, cx - rxBot, floorY);
  ctx.quadraticCurveTo(cx, floorY + rxBot * 0.4, cx + rxBot, floorY);
  ctx.bezierCurveTo(cx + rxBot * 1.1, floorY - 6, cx + rxTop * 1.12, (potTop + floorY) / 2, cx + rxTop, potTop);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, cx - rxTop, cx + rxTop, [
    [0, c(PAL.ceramic, style)],
    [0.45, c(PAL.ceramic, style)],
    [1, c(PAL.ceramicShade, style)],
  ]);
  ctx.fill();
  strokeNow(ctx, ln(style, 0.9), OUT);
  ell(ctx, cx, potTop, rxTop, rxTop * 0.18, c(PAL.ceramic, style), ln(style, 0.9), 2.6);
  ell(ctx, cx, potTop + 1, rxTop * 0.84, rxTop * 0.14, c(PAL.soil, style), ln(style, 0.6), 1.8);

  const topX = cx - 4;
  const topY = py(cam, 1.55, z);
  const branches: Array<[number, number, number, number]> = [
    [cx + 4, potTop - 42, cx + 54, potTop - 98],
    [cx - 6, potTop - 78, cx - 56, potTop - 134],
    [cx - 2, potTop - 126, cx + 42, potTop - 178],
    [cx - 5, potTop - 170, cx - 36, potTop - 214],
  ];
  ctx.lineCap = 'round';
  const strokeStem = (draw: () => void, width: number): void => {
    ctx.strokeStyle = ln(style, 0.85);
    ctx.lineWidth = width + 4;
    draw();
    ctx.stroke();
    ctx.strokeStyle = c(PAL.stem, style);
    ctx.lineWidth = width;
    draw();
    ctx.stroke();
  };
  strokeStem(() => {
    ctx.beginPath();
    ctx.moveTo(cx, potTop);
    ctx.quadraticCurveTo(cx - 14, (potTop + topY) / 2, topX, topY);
  }, 4);
  for (const [bx1, by1, bx2, by2] of branches) {
    strokeStem(() => {
      ctx.beginPath();
      ctx.moveTo(bx1, by1);
      ctx.quadraticCurveTo((bx1 + bx2) / 2, by1 - 14, bx2, by2);
    }, 2.4);
  }

  const leaves: Array<[number, number, number, number, number, string]> = [
    [-58, -140, 25, 12, -0.5, PAL.leafB],
    [48, -186, 27, 13, 0.45, PAL.leafB],
    [-34, -224, 25, 12, -0.35, PAL.leafB],
    [20, -240, 25, 12, -0.15, PAL.leafA],
    [-74, -118, 23, 11, -0.75, PAL.leafA],
    [60, -104, 24, 12, 0.7, PAL.leafA],
    [-20, -182, 28, 13, 0.25, PAL.leafA],
    [46, -152, 26, 12, 0.35, PAL.leafC],
    [-6, -216, 26, 12, -0.4, PAL.leafC],
    [26, -202, 23, 11, 0.55, PAL.leafC],
    [-48, -168, 24, 11, -0.15, PAL.leafC],
    [62, -140, 20, 10, 0.9, PAL.leafB],
    [2, -166, 25, 12, 0.1, PAL.leafA],
    [-32, -128, 25, 12, -0.25, PAL.leafA],
    [38, -228, 21, 10, 0.2, PAL.leafA],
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
    ctx.strokeStyle = withAlpha('#ffffff', 0.25);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-lrx * 0.78, 0);
    ctx.lineTo(lrx * 0.78, 0);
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
  drawPouf(ctx, spec, style);
  drawCoffeeTable(ctx, spec, style);
}
