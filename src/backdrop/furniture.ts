import { tinted, withAlpha } from './color';
import type { PhaseStyle } from './lighting';
import { projectX, projectY, type Camera } from './projection';
import type { ShellSpec } from './shells';

const PAL = {
  fabric: '#f0e9df',
  fabricLight: '#faf6ef',
  fabricShade: '#d9cebe',
  fabricDeep: '#bcae9c',
  pillow: '#e2b48d',
  pillowShade: '#c69067',
  oak: '#d4bd9c',
  oakLight: '#ead9c0',
  oakDark: '#b0946f',
  brass: '#c4a474',
  brassHi: '#e9d5ad',
  brassDark: '#93744c',
  rug: '#f1eae0',
  rugFar: '#f7f2ea',
  rugEdge: '#cdbb9f',
  lacquer: '#f5f0e8',
  lacquerShade: '#e2d9cc',
  ceramic: '#f6f1e9',
  ceramicShade: '#d9cebd',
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

type Pt = [number, number];

function c(hex: string, style: PhaseStyle, alpha = 1): string {
  const base = tinted(hex, style.tint);
  return alpha >= 1 ? base : withAlpha(base, alpha);
}

function quad(ctx: CanvasRenderingContext2D, pts: Pt[], fill: string | CanvasGradient): void {
  ctx.beginPath();
  for (const [i, p] of pts.entries()) {
    if (i === 0) ctx.moveTo(p[0], p[1]);
    else ctx.lineTo(p[0], p[1]);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient): void {
  const rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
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
}

function ell(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, fill: string | CanvasGradient): void {
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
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
  const x1 = -2.85;
  const x2 = 0.45;
  const zFar = 5.9;
  const zNear = 3.25;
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
      [0.35, c(PAL.rugFar, style, 0.96)],
      [1, c(PAL.rug, style, 0.97)],
    ]),
  );

  const inset = (d: number): Pt[] => [pt(x1 + d, zFar - d), pt(x2 - d, zFar - d), pt(x2 - d, zNear + d), pt(x1 + d, zNear + d)];
  const border = inset(0.16);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = c(PAL.rugEdge, style, 0.6);
  ctx.beginPath();
  border.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.closePath();
  ctx.stroke();
  const hair = inset(0.26);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = c(PAL.rugEdge, style, 0.32);
  ctx.beginPath();
  hair.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.closePath();
  ctx.stroke();

  const sheen = ctx.createLinearGradient(outer[0]![0], outer[0]![1], outer[1]![0], outer[2]![1]);
  sheen.addColorStop(0, withAlpha('#ffffff', 0.09));
  sheen.addColorStop(0.45, withAlpha('#ffffff', 0));
  sheen.addColorStop(1, withAlpha('#ffffff', 0.05));
  quad(ctx, outer, sheen);
}

function drawSofa(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const xL = -2.62;
  const xR = -0.12;
  const zF = 4.82;
  const zB = 5.78;
  const armW = 0.22;
  const innerL = xL + armW;
  const innerR = xR - armW;
  const zBackFace = 5.52;
  const seatY = 0.48;
  const baseY = 0.3;
  const backY = 0.88;
  const baseBot = 0.08;
  const armY = 0.64;

  const floor = (x: number, z: number): Pt => [px(cam, x, z), py(cam, 0, z)];
  quad(
    ctx,
    [floor(xL - 0.1, zF - 0.16), floor(xR + 0.1, zF - 0.16), floor(xR + 0.1, zB + 0.12), floor(xL - 0.1, zB + 0.12)],
    c(PAL.shadow, style, 0.14),
  );

  for (const lx of [xL + 0.14, xR - 0.14]) {
    for (const lz of [zF + 0.08, zB - 0.12]) {
      const lw = 6;
      ctx.fillStyle = hgrad(ctx, px(cam, lx, lz) - lw, px(cam, lx, lz) + lw, [
        [0, c(PAL.brassHi, style)],
        [0.5, c(PAL.brass, style)],
        [1, c(PAL.brassDark, style)],
      ]);
      ctx.fillRect(px(cam, lx, lz) - lw / 2, py(cam, baseBot, lz), lw, py(cam, 0, lz) - py(cam, baseBot, lz));
    }
  }

  const fx1 = px(cam, xL, zF);
  const fx2 = px(cam, xR, zF);
  rrect(ctx, fx1, py(cam, baseY, zF), fx2 - fx1, py(cam, baseBot, zF) - py(cam, baseY, zF), 4, vgrad(ctx, py(cam, baseY, zF), py(cam, baseBot, zF), [
    [0, c(PAL.fabricShade, style)],
    [1, c(PAL.fabricDeep, style)],
  ]));

  const cushions = 3;
  const seatL = innerL;
  const seatR = innerR;
  const cw = (seatR - seatL) / cushions;
  for (let i = 0; i < cushions; i++) {
    const cx1 = seatL + cw * i + 0.008;
    const cx2 = seatL + cw * (i + 1) - 0.008;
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
    );
    const sxf1 = px(cam, cx1, zF - 0.02);
    const sxf2 = px(cam, cx2, zF - 0.02);
    rrect(
      ctx,
      sxf1,
      py(cam, seatY, zF - 0.02),
      sxf2 - sxf1,
      py(cam, baseY, zF - 0.02) - py(cam, seatY, zF - 0.02),
      9,
      vgrad(ctx, py(cam, seatY, zF - 0.02), py(cam, baseY, zF - 0.02), [
        [0, c(PAL.fabricLight, style)],
        [0.35, c(PAL.fabric, style)],
        [1, c(PAL.fabricShade, style)],
      ]),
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
  );

  for (let i = 0; i < cushions; i++) {
    const cx1 = seatL + cw * i + 0.008;
    const cx2 = seatL + cw * (i + 1) - 0.008;
    const bx1 = px(cam, cx1, zBackFace);
    const bx2 = px(cam, cx2, zBackFace);
    const byTop = py(cam, backY - 0.02, zBackFace);
    const byBot = py(cam, seatY, zBackFace);
    rrect(ctx, bx1, byTop, bx2 - bx1, byBot - byTop, 16, vgrad(ctx, byTop, byBot, [
      [0, c(PAL.fabric, style)],
      [0.55, c(PAL.fabricLight, style)],
      [1, c(PAL.fabricShade, style)],
    ]));
  }

  const pillowX1 = -2.06;
  const pillowX2 = -1.6;
  const pillowZ = 5.44;
  const pillowBot = 0.5;
  const pillowTop = 0.84;
  quad(
    ctx,
    [
      [px(cam, pillowX1, pillowZ + 0.02), py(cam, pillowBot, pillowZ + 0.02)],
      [px(cam, pillowX2, pillowZ + 0.02), py(cam, pillowBot, pillowZ + 0.02)],
      [px(cam, pillowX2 - 0.06, pillowZ + 0.06), py(cam, pillowTop, pillowZ + 0.06)],
      [px(cam, pillowX1 - 0.02, pillowZ + 0.06), py(cam, pillowTop, pillowZ + 0.06)],
    ],
    vgrad(ctx, py(cam, pillowTop, pillowZ), py(cam, pillowBot, pillowZ), [
      [0, c(PAL.pillow, style)],
      [1, c(PAL.pillowShade, style)],
    ]),
  );

  const armFaces: Array<{ outer: number; inner: number; innerSide: number }> = [
    { outer: xL, inner: innerL, innerSide: innerL },
    { outer: xR, inner: innerR, innerSide: innerR },
  ];
  for (const arm of armFaces) {
    const isLeft = arm.outer === xL;
    const x1 = Math.min(arm.outer, arm.inner);
    const x2 = Math.max(arm.outer, arm.inner);
    quad(
      ctx,
      [
        [px(cam, arm.innerSide, zF), py(cam, armY, zF)],
        [px(cam, arm.innerSide, zB - 0.04), py(cam, armY, zB - 0.04)],
        [px(cam, arm.innerSide, zB - 0.04), py(cam, baseBot, zB - 0.04)],
        [px(cam, arm.innerSide, zF), py(cam, baseBot, zF)],
      ],
      vgrad(ctx, py(cam, armY, zF), py(cam, baseBot, zF), [
        [0, c(PAL.fabricShade, style)],
        [1, c(PAL.fabricDeep, style)],
      ]),
    );
    quad(
      ctx,
      [
        [px(cam, x1, zF), py(cam, armY, zF)],
        [px(cam, x2, zF), py(cam, armY, zF)],
        [px(cam, x2, zB - 0.04), py(cam, armY, zB - 0.04)],
        [px(cam, x1, zB - 0.04), py(cam, armY, zB - 0.04)],
      ],
      isLeft
        ? vgrad(ctx, py(cam, armY, zB), py(cam, armY, zF), [
            [0, c(PAL.fabric, style)],
            [1, c(PAL.fabricLight, style)],
          ])
        : vgrad(ctx, py(cam, armY, zB), py(cam, armY, zF), [
            [0, c(PAL.fabric, style)],
            [1, c(PAL.fabricLight, style)],
          ]),
    );
    const afx1 = px(cam, x1, zF);
    const afx2 = px(cam, x2, zF);
    rrect(ctx, afx1, py(cam, armY, zF), afx2 - afx1, py(cam, baseBot, zF) - py(cam, armY, zF), 8, vgrad(ctx, py(cam, armY, zF), py(cam, baseBot, zF), [
      [0, c(PAL.fabricLight, style)],
      [0.4, c(PAL.fabric, style)],
      [1, c(PAL.fabricShade, style)],
    ]));
  }
}

function drawCoffeeTable(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const x = -1.35;
  const z = 4.15;
  const topY = 0.33;
  const cx = px(cam, x, z);
  const cy = py(cam, topY, z);
  const floorY = py(cam, 0, z);
  const rx = (cam.focal * 0.54) / z;
  const ry = rx * 0.155;

  ell(ctx, cx, floorY + 2, rx * 1.02, ry * 1.05, c(PAL.shadow, style, 0.16));

  const colG = hgrad(ctx, cx - 30, cx + 30, [
    [0, c(PAL.brassHi, style)],
    [0.45, c(PAL.brass, style)],
    [1, c(PAL.brassDark, style)],
  ]);
  ctx.fillStyle = colG;
  ctx.beginPath();
  ctx.moveTo(cx - 15, cy + 6);
  ctx.lineTo(cx + 15, cy + 6);
  ctx.lineTo(cx + 25, floorY - 8);
  ctx.lineTo(cx - 25, floorY - 8);
  ctx.closePath();
  ctx.fill();
  ell(ctx, cx, floorY - 6, 36, ry * 0.36, hgrad(ctx, cx - 36, cx + 36, [
    [0, c(PAL.brass, style)],
    [1, c(PAL.brassDark, style)],
  ]));

  ell(ctx, cx, cy + 6, rx, ry, c(PAL.oakDark, style));
  const top = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
  top.addColorStop(0, c(PAL.oakLight, style));
  top.addColorStop(0.55, c(PAL.oak, style));
  top.addColorStop(1, c(PAL.oakDark, style));
  ell(ctx, cx, cy, rx, ry, top);
  ctx.strokeStyle = c(PAL.oakLight, style, 0.55);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - 1.5, ry - 1.5, 0, Math.PI * 0.95, Math.PI * 1.65);
  ctx.stroke();

  const vx = cx + 34;
  const vy = cy - 1;
  ell(ctx, vx + 3, vy + 2, 20, 5, c(PAL.shadow, style, 0.13));
  ctx.strokeStyle = c(PAL.stem, style);
  ctx.lineWidth = 2;
  for (const [dx, bend] of [[-6, -44], [2, -56], [9, -38]] as const) {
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
      ell(ctx, 0, 0, 8, 3.4, c(k === 0.62 ? PAL.leafA : PAL.leafB, style));
      ctx.restore();
    }
  }
  const vaseG = hgrad(ctx, vx - 16, vx + 16, [
    [0, c(PAL.ceramic, style)],
    [0.55, c(PAL.ceramicShade, style)],
    [1, c(PAL.ceramicShade, style)],
  ]);
  ctx.fillStyle = vaseG;
  ctx.beginPath();
  ctx.moveTo(vx - 7, vy - 26);
  ctx.quadraticCurveTo(vx - 17, vy - 10, vx - 9, vy);
  ctx.lineTo(vx + 9, vy);
  ctx.quadraticCurveTo(vx + 17, vy - 10, vx + 7, vy - 26);
  ctx.closePath();
  ctx.fill();
  ell(ctx, vx, vy - 26, 7, 2.4, c(PAL.ceramicShade, style));
}

function drawSideboard(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const x1 = 1.42;
  const x2 = 2.72;
  const zF = 5.88;
  const zB = 6.18;
  const topY = 0.58;
  const legY = 0.08;
  const floor = (x: number, z: number): Pt => [px(cam, x, z), py(cam, 0, z)];

  quad(
    ctx,
    [floor(x1 - 0.06, zF - 0.1), floor(x2 + 0.06, zF - 0.1), floor(x2 + 0.06, 6.24), floor(x1 - 0.06, 6.24)],
    c(PAL.shadow, style, 0.13),
  );

  for (const lx of [x1 + 0.08, x2 - 0.08]) {
    ctx.fillStyle = c(PAL.brassDark, style);
    ctx.fillRect(px(cam, lx, zF + 0.06) - 3, py(cam, legY, zF + 0.06), 6, py(cam, 0, zF + 0.06) - py(cam, legY, zF + 0.06));
  }

  const fx1 = px(cam, x1, zF);
  const fx2 = px(cam, x2, zF);
  const fyTop = py(cam, topY, zF);
  const fyBot = py(cam, legY, zF);
  rrect(ctx, fx1, fyTop, fx2 - fx1, fyBot - fyTop, 4, vgrad(ctx, fyTop, fyBot, [
    [0, c(PAL.lacquer, style)],
    [0.6, c(PAL.lacquer, style)],
    [1, c(PAL.lacquerShade, style)],
  ]));

  const midX = px(cam, (x1 + x2) / 2, zF);
  const drawerY = py(cam, topY - 0.13, zF);
  ctx.strokeStyle = c(PAL.oakDark, style, 0.25);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(fx1 + 3, drawerY);
  ctx.lineTo(fx2 - 3, drawerY);
  ctx.moveTo(midX, drawerY);
  ctx.lineTo(midX, fyBot - 2);
  ctx.stroke();

  for (const hx of [(fx1 + midX) / 2, (midX + fx2) / 2]) {
    const hy = (drawerY + fyBot) / 2 - 1;
    rrect(ctx, hx - 13, hy, 26, 4.5, 2, c(PAL.brassDark, style));
    rrect(ctx, hx - 13, hy - 1.5, 26, 3.5, 1.5, c(PAL.brassHi, style));
  }
  rrect(ctx, midX - 16, (fyTop + drawerY) / 2 - 2, 32, 4.5, 2, c(PAL.brassDark, style));
  rrect(ctx, midX - 16, (fyTop + drawerY) / 2 - 3.5, 32, 3.5, 1.5, c(PAL.brassHi, style));

  quad(
    ctx,
    [
      [px(cam, x1 - 0.02, zF - 0.02), py(cam, topY, zF - 0.02)],
      [px(cam, x2 + 0.02, zF - 0.02), py(cam, topY, zF - 0.02)],
      [px(cam, x2 + 0.02, zB), py(cam, topY, zB)],
      [px(cam, x1 - 0.02, zB), py(cam, topY, zB)],
    ],
    vgrad(ctx, py(cam, topY, zB), py(cam, topY, zF - 0.02), [
      [0, c(PAL.lacquer, style)],
      [1, c(PAL.fabricLight, style)],
    ]),
  );
  ctx.strokeStyle = withAlpha('#ffffff', 0.4);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(px(cam, x1 - 0.02, zF - 0.02), py(cam, topY, zF - 0.02));
  ctx.lineTo(px(cam, x2 + 0.02, zF - 0.02), py(cam, topY, zF - 0.02));
  ctx.stroke();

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
        [px(cam, bx + 0.3 + off, bz + 0.16), py(cam, by, bz + 0.16)],
        [px(cam, bx + off, bz + 0.16), py(cam, by, bz + 0.16)],
      ],
      c(col, style),
    );
    quad(
      ctx,
      [
        [px(cam, bx + off, bz), py(cam, by, bz)],
        [px(cam, bx + 0.3 + off, bz), py(cam, by, bz)],
        [px(cam, bx + 0.3 + off, bz), py(cam, by - 0.022, bz)],
        [px(cam, bx + off, bz), py(cam, by - 0.022, bz)],
      ],
      c(i === 0 ? PAL.lacquer : PAL.fabricShade, style),
    );
  }

  const sx = px(cam, 2.28, bz);
  const sBase = py(cam, topY, bz);
  const sTop = py(cam, topY + 0.3, bz);
  ell(ctx, sx + 2, sBase, 20, 4, c(PAL.shadow, style, 0.14));
  ctx.fillStyle = hgrad(ctx, sx - 16, sx + 16, [
    [0, c(PAL.ceramic, style)],
    [0.5, c(PAL.ceramicShade, style)],
    [1, c(PAL.ceramicShade, style)],
  ]);
  ctx.beginPath();
  ctx.moveTo(sx - 6, sTop);
  ctx.bezierCurveTo(sx - 19, sTop + 22, sx - 13, sBase, sx - 8, sBase);
  ctx.lineTo(sx + 8, sBase);
  ctx.bezierCurveTo(sx + 13, sBase, sx + 19, sTop + 22, sx + 6, sTop);
  ctx.closePath();
  ctx.fill();
  ell(ctx, sx, sTop, 6.5, 2.2, c(PAL.ceramicShade, style));
  ctx.strokeStyle = c(PAL.stem, style);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(sx, sTop);
  ctx.quadraticCurveTo(sx + 8, sTop - 16, sx + 4, sTop - 34);
  ctx.moveTo(sx, sTop);
  ctx.quadraticCurveTo(sx - 10, sTop - 12, sx - 14, sTop - 26);
  ctx.stroke();
  ell(ctx, sx + 4, sTop - 38, 7, 3, c(PAL.leafA, style));
  ell(ctx, sx - 15, sTop - 30, 6, 2.6, c(PAL.leafB, style));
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

  rrect(ctx, x1 + 5, y1 + 7, w, h, 3, c(PAL.shadow, style, 0.14));
  rrect(ctx, x1, y1, w, h, 3, hgrad(ctx, x1, x2, [
    [0, c(PAL.brassHi, style)],
    [0.5, c(PAL.brass, style)],
    [1, c(PAL.brassDark, style)],
  ]));
  const m = 5;
  rrect(ctx, x1 + m, y1 + m, w - m * 2, h - m * 2, 2, c(PAL.lacquer, style));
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
  ell(ctx, ax + aw * 0.36, ay + ah * 0.62, aw * 0.34, aw * 0.34, c(PAL.artA, style));
  ctx.fillStyle = c(PAL.artB, style);
  ctx.beginPath();
  ctx.moveTo(ax + aw * 0.52, ay + ah);
  ctx.quadraticCurveTo(ax + aw * 0.6, ay + ah * 0.28, ax + aw * 0.92, ay + ah * 0.34);
  ctx.lineTo(ax + aw, ay + ah);
  ctx.closePath();
  ctx.fill();
  ell(ctx, ax + aw * 0.74, ay + ah * 0.2, aw * 0.1, aw * 0.1, c(PAL.artC, style));
  ctx.fillStyle = c(PAL.artD, style, 0.85);
  ctx.fillRect(ax + aw * 0.12, ay + ah * 0.72, aw * 0.34, ah * 0.03);
  ctx.fillStyle = c(PAL.shadow, style, 0.07);
  ctx.fillRect(ax, ay, aw, ah * 0.12);
  ctx.restore();

  ctx.strokeStyle = c(PAL.oakDark, style, 0.3);
  ctx.lineWidth = 1;
  ctx.strokeRect(ax + 0.5, ay + 0.5, aw - 1, ah - 1);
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
  ctx.fillStyle = hgrad(ctx, cx - rxTop, cx + rxTop, [
    [0, c(PAL.ceramic, style)],
    [0.45, c(PAL.ceramic, style)],
    [1, c(PAL.ceramicShade, style)],
  ]);
  ctx.beginPath();
  ctx.moveTo(cx - rxTop, potTop);
  ctx.lineTo(cx + rxTop, potTop);
  ctx.lineTo(cx + rxBot, floorY);
  ctx.quadraticCurveTo(cx, floorY + rxBot * 0.34, cx - rxBot, floorY);
  ctx.closePath();
  ctx.fill();
  ell(ctx, cx, potTop, rxTop, rxTop * 0.17, c(PAL.ceramic, style));
  ell(ctx, cx, potTop + 1, rxTop * 0.84, rxTop * 0.13, c(PAL.soil, style));

  const topX = cx - 4;
  const topY = py(cam, 1.55, z);
  ctx.strokeStyle = c(PAL.stem, style);
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, potTop);
  ctx.quadraticCurveTo(cx - 12, (potTop + topY) / 2, topX, topY);
  ctx.stroke();
  const branches: Array<[number, number, number, number]> = [
    [cx + 4, potTop - 40, cx + 52, potTop - 96],
    [cx - 6, potTop - 76, cx - 54, potTop - 132],
    [cx - 2, potTop - 124, cx + 40, potTop - 178],
    [cx - 5, potTop - 168, cx - 34, potTop - 216],
  ];
  ctx.lineWidth = 2.4;
  for (const [bx1, by1, bx2, by2] of branches) {
    ctx.beginPath();
    ctx.moveTo(bx1, by1);
    ctx.quadraticCurveTo((bx1 + bx2) / 2, by1 - 14, bx2, by2);
    ctx.stroke();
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
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, lrx, lry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = withAlpha('#ffffff', 0.2);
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
