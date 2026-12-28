import { tinted, withAlpha } from './color';
import type { PhaseStyle } from './lighting';
import { projectX, projectY, type Camera, WORLD_H, WORLD_W } from './projection';
import type { ShellSpec } from './shells';

const NEAR_Z = 0.8;

export interface Rect {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
}

export function backWallRect(spec: ShellSpec): Rect {
  const cam = spec.camera;
  return {
    x1: projectX(cam, -spec.width / 2, spec.depth),
    x2: projectX(cam, spec.width / 2, spec.depth),
    y1: projectY(cam, spec.height, spec.depth),
    y2: projectY(cam, 0, spec.depth),
  };
}

export function windowRect(spec: ShellSpec): Rect {
  const cam = spec.camera;
  const w = spec.window;
  return {
    x1: projectX(cam, w.x1, spec.depth),
    x2: projectX(cam, w.x2, spec.depth),
    y1: projectY(cam, w.y2, spec.depth),
    y2: projectY(cam, w.y1, spec.depth),
  };
}

export function floorScreenY(cam: Camera, z: number): number {
  return projectY(cam, 0, z);
}

function poly(ctx: CanvasRenderingContext2D, pts: Array<[number, number]>, fill: string | CanvasGradient): void {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [px, py] = pts[i]!;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function vGrad(ctx: CanvasRenderingContext2D, y1: number, y2: number, stops: Array<[number, string]>): CanvasGradient {
  const g = ctx.createLinearGradient(0, y1, 0, y2);
  for (const [t, c] of stops) g.addColorStop(t, c);
  return g;
}

function drawBackWall(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const r = backWallRect(spec);
  const c = style.interior;
  ctx.fillStyle = vGrad(ctx, r.y1, r.y2, [
    [0, c.wallTop],
    [0.55, c.wallTop],
    [1, c.wallBottom],
  ]);
  ctx.fillRect(r.x1, r.y1, r.x2 - r.x1, r.y2 - r.y1);

  const wr = windowRect(spec);
  const wcx = (wr.x1 + wr.x2) / 2;
  const wcy = (wr.y1 + wr.y2) / 2;
  const glow = ctx.createRadialGradient(wcx, wcy, Math.min(wr.x2 - wr.x1, wr.y2 - wr.y1) * 0.35, wcx, wcy, (wr.x2 - wr.x1) * 0.78);
  glow.addColorStop(0, withAlpha('#ffffff', 0.42));
  glow.addColorStop(0.6, withAlpha('#ffffff', 0.12));
  glow.addColorStop(1, withAlpha('#ffffff', 0));
  ctx.fillStyle = glow;
  ctx.fillRect(r.x1, r.y1, r.x2 - r.x1, r.y2 - r.y1);

  const cornerShade = 70;
  const leftShade = ctx.createLinearGradient(r.x1, 0, r.x1 + cornerShade, 0);
  leftShade.addColorStop(0, 'rgba(96,82,68,0.14)');
  leftShade.addColorStop(1, 'rgba(96,82,68,0)');
  ctx.fillStyle = leftShade;
  ctx.fillRect(r.x1, r.y1, cornerShade, r.y2 - r.y1);
  const rightShade = ctx.createLinearGradient(r.x2, 0, r.x2 - cornerShade, 0);
  rightShade.addColorStop(0, 'rgba(96,82,68,0.14)');
  rightShade.addColorStop(1, 'rgba(96,82,68,0)');
  ctx.fillStyle = rightShade;
  ctx.fillRect(r.x2 - cornerShade, r.y1, cornerShade, r.y2 - r.y1);

  const topShade = ctx.createLinearGradient(0, r.y1, 0, r.y1 + 46);
  topShade.addColorStop(0, 'rgba(86,72,58,0.16)');
  topShade.addColorStop(1, 'rgba(86,72,58,0)');
  ctx.fillStyle = topShade;
  ctx.fillRect(r.x1, r.y1, r.x2 - r.x1, 46);
}

function drawCeiling(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const r = backWallRect(spec);
  const pts: Array<[number, number]> = [
    [projectX(cam, -spec.width / 2, NEAR_Z), projectY(cam, spec.height, NEAR_Z)],
    [projectX(cam, spec.width / 2, NEAR_Z), projectY(cam, spec.height, NEAR_Z)],
    [r.x2, r.y1],
    [r.x1, r.y1],
  ];
  poly(ctx, pts, vGrad(ctx, 0, r.y1, [
    [0, style.interior.ceilingNear],
    [0.55, style.interior.ceilingFar],
    [1, style.interior.ceilingFar],
  ]));
  ctx.save();
  tracePoly(ctx, pts);
  ctx.clip();
  ctx.fillStyle = vGrad(ctx, r.y1 - 60, r.y1, [
    [0, 'rgba(86,72,58,0)'],
    [1, 'rgba(86,72,58,0.12)'],
  ]);
  ctx.fillRect(0, r.y1 - 60, WORLD_W, 60);
  ctx.restore();
}

function drawSideWalls(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const r = backWallRect(spec);
  const c = style.interior;
  for (const side of [-1, 1] as const) {
    const xBack = projectX(cam, (side * spec.width) / 2, spec.depth);
    const xNear = projectX(cam, (side * spec.width) / 2, NEAR_Z);
    const yTopNear = projectY(cam, spec.height, NEAR_Z);
    const yBotNear = projectY(cam, 0, NEAR_Z);
    poly(
      ctx,
      [
        [xNear, yTopNear],
        [xBack, r.y1],
        [xBack, r.y2],
        [xNear, yBotNear],
      ],
      (() => {
        const g = ctx.createLinearGradient(xBack, 0, xNear, 0);
        g.addColorStop(0, c.sideFar);
        g.addColorStop(0.5, c.sideNear);
        g.addColorStop(1, c.sideNear);
        return g;
      })(),
    );
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(xNear, yTopNear);
    ctx.lineTo(xBack, r.y1);
    ctx.lineTo(xBack, r.y2);
    ctx.lineTo(xNear, yBotNear);
    ctx.closePath();
    ctx.clip();

    const topBand = ctx.createLinearGradient(0, r.y1, 0, r.y1 + 90);
    topBand.addColorStop(0, 'rgba(84,70,56,0.14)');
    topBand.addColorStop(1, 'rgba(84,70,56,0)');
    ctx.fillStyle = topBand;
    ctx.fillRect(0, 0, WORLD_W, r.y1 + 90);

    const botBand = ctx.createLinearGradient(0, r.y2, 0, r.y2 - 120);
    botBand.addColorStop(0, 'rgba(84,70,56,0.09)');
    botBand.addColorStop(1, 'rgba(84,70,56,0)');
    ctx.fillStyle = botBand;
    ctx.fillRect(0, r.y2 - 120, WORLD_W, 260);

    const cornerW = 90;
    const cg = ctx.createLinearGradient(xBack, 0, xBack - side * cornerW, 0);
    cg.addColorStop(0, 'rgba(90,76,62,0.15)');
    cg.addColorStop(1, 'rgba(90,76,62,0)');
    ctx.fillStyle = cg;
    ctx.fillRect(Math.min(xBack, xBack - side * cornerW), 0, cornerW, WORLD_H);
    ctx.restore();
  }
}

export function floorPolygon(spec: ShellSpec): Array<[number, number]> {
  const cam = spec.camera;
  const r = backWallRect(spec);
  return [
    [projectX(cam, -spec.width / 2, NEAR_Z), projectY(cam, 0, NEAR_Z)],
    [projectX(cam, spec.width / 2, NEAR_Z), projectY(cam, 0, NEAR_Z)],
    [r.x2, r.y2],
    [r.x1, r.y2],
  ];
}

function tracePoly(ctx: CanvasRenderingContext2D, pts: Array<[number, number]>): void {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [px, py] = pts[i]!;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawFloor(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const r = backWallRect(spec);
  const c = style.interior;
  const pts = floorPolygon(spec);
  const yNear = pts[0]![1];
  poly(ctx, pts, vGrad(ctx, r.y2, Math.max(WORLD_H, yNear), [
    [0, c.floorFar],
    [0.42, c.floorMid],
    [1, c.floorNear],
  ]));

  ctx.save();
  tracePoly(ctx, pts);
  ctx.clip();

  const edges = [-3.2, -2.4, -0.8, 0.8, 2.4, 3.2];
  const rows = [spec.depth, 5.3, 3.7, 2.1, NEAR_Z];
  for (let i = 0; i < edges.length - 1; i++) {
    for (let j = 0; j < rows.length - 1; j++) {
      const x0 = edges[i]!;
      const x1 = edges[i + 1]!;
      const z0 = rows[j]!;
      const z1 = rows[j + 1]!;
      poly(
        ctx,
        [
          [projectX(cam, x0, z0), projectY(cam, 0, z0)],
          [projectX(cam, x1, z0), projectY(cam, 0, z0)],
          [projectX(cam, x1, z1), projectY(cam, 0, z1)],
          [projectX(cam, x0, z1), projectY(cam, 0, z1)],
        ],
        (i + j) % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(124,108,90,0.028)',
      );
    }
  }

  ctx.lineWidth = 2.4;
  for (const [offset, color] of [[0, withAlpha(c.outline, 0.17)], [1.5, 'rgba(255,255,255,0.14)']] as const) {
    ctx.strokeStyle = color;
    const xs = [-2.4, -0.8, 0.8, 2.4];
    for (const x of xs) {
      const a = project(cam, x, 0, spec.depth);
      const b = project(cam, x, 0, NEAR_Z);
      ctx.beginPath();
      ctx.moveTo(a.x + offset, a.y);
      ctx.lineTo(b.x + offset, b.y);
      ctx.stroke();
    }
    for (let z = 5.3; z > NEAR_Z; z -= 1.6) {
      const a = project(cam, -spec.width / 2, 0, z);
      const b = project(cam, spec.width / 2, 0, z);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y + offset);
      ctx.lineTo(b.x, b.y + offset);
      ctx.stroke();
    }
  }

  const wallShadow = ctx.createLinearGradient(0, r.y2, 0, r.y2 + 70);
  wallShadow.addColorStop(0, 'rgba(84,70,56,0.12)');
  wallShadow.addColorStop(1, 'rgba(84,70,56,0)');
  ctx.fillStyle = wallShadow;
  ctx.fillRect(0, r.y2, WORLD_W, 70);
  ctx.restore();
}

function project(cam: Camera, x: number, y: number, z: number): { x: number; y: number } {
  return { x: projectX(cam, x, z), y: projectY(cam, y, z) };
}

function strokePts(ctx: CanvasRenderingContext2D, pts: Array<[number, number]>, color: string, width: number, close = false): void {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [px, py] = pts[i]!;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  if (close) ctx.closePath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawRoomLines(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const r = backWallRect(spec);
  const c = style.interior;
  const w = 3.2;
  const col = withAlpha(c.outline, 0.9);

  strokePts(ctx, [[r.x1, r.y2], [r.x1, r.y1], [r.x2, r.y1], [r.x2, r.y2]], col, w);

  for (const side of [-1, 1] as const) {
    const xNear = projectX(cam, (side * spec.width) / 2, NEAR_Z);
    const yNear = projectY(cam, spec.height, NEAR_Z);
    strokePts(ctx, [[xNear, yNear], [side < 0 ? r.x1 : r.x2, r.y1]], col, w);
  }
}

function drawBaseboards(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const r = backWallRect(spec);
  const c = style.interior;
  const bh = spec.baseboard;
  const col = withAlpha(c.outline, 0.9);

  const backTop = projectY(cam, bh, spec.depth);
  const topSoft = ctx.createLinearGradient(0, backTop - 26, 0, backTop);
  topSoft.addColorStop(0, 'rgba(80,66,52,0)');
  topSoft.addColorStop(1, 'rgba(80,66,52,0.16)');
  ctx.fillStyle = topSoft;
  ctx.fillRect(r.x1, backTop - 26, r.x2 - r.x1, 26);

  for (const side of [-1, 1] as const) {
    const xBack = projectX(cam, (side * spec.width) / 2, spec.depth);
    const xNear = projectX(cam, (side * spec.width) / 2, NEAR_Z);
    const bBack = r.y2;
    const tBack = backTop;
    const bNear = projectY(cam, 0, NEAR_Z);
    const tNear = projectY(cam, bh, NEAR_Z);
    poly(
      ctx,
      [
        [xNear, tNear],
        [xBack, tBack],
        [xBack, bBack],
        [xNear, bNear],
      ],
      c.baseboard,
    );
    strokePts(ctx, [[xNear, tNear], [xBack, tBack]], col, 2.8);
    strokePts(ctx, [[xNear, bNear], [xBack, bBack]], withAlpha(c.outline, 0.6), 2.2);
  }

  ctx.fillStyle = c.baseboard;
  ctx.fillRect(r.x1, backTop, r.x2 - r.x1, r.y2 - backTop);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(r.x1, backTop + 2, r.x2 - r.x1, 1.5);
  strokePts(ctx, [[r.x1, backTop], [r.x2, backTop]], col, 2.8);
  strokePts(ctx, [[r.x1, r.y2], [r.x2, r.y2]], withAlpha(c.outline, 0.6), 2.2);
}

function drawCove(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const r = backWallRect(spec);
  const c = style.interior;
  const cove = spec.cove;

  const backBottom = projectY(cam, spec.height - cove, spec.depth);
  const g = ctx.createLinearGradient(0, r.y1, 0, backBottom);
  g.addColorStop(0, withAlpha(c.cove, 0.85));
  g.addColorStop(1, withAlpha(c.cove, 0));
  ctx.fillStyle = g;
  ctx.fillRect(r.x1, r.y1, r.x2 - r.x1, backBottom - r.y1);

  for (const side of [-1, 1] as const) {
    const xBack = projectX(cam, (side * spec.width) / 2, spec.depth);
    const xNear = projectX(cam, (side * spec.width) / 2, NEAR_Z);
    const yTopBack = r.y1;
    const yBotBack = backBottom;
    const yTopNear = projectY(cam, spec.height, NEAR_Z);
    const yBotNear = projectY(cam, spec.height - cove, NEAR_Z);
    poly(
      ctx,
      [
        [xNear, yTopNear],
        [xBack, yTopBack],
        [xBack, yBotBack],
        [xNear, yBotNear],
      ],
      withAlpha(c.cove, 0.72),
    );
  }
}

function out(style: PhaseStyle, alpha = 0.9): string {
  return withAlpha(style.interior.outline, alpha);
}

function fillQuad(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  fill: string,
  stroke?: string,
  lw = 3,
  r = 0,
): void {
  ctx.beginPath();
  if (r > 0) {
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
  } else {
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]!;
      if (i === 0) ctx.moveTo(p[0], p[1]);
      else ctx.lineTo(p[0], p[1]);
    }
    ctx.closePath();
  }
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

function pp(cam: Camera, x: number, y: number, z: number): [number, number] {
  return [projectX(cam, x, z), projectY(cam, y, z)];
}

const TRIM = '#efe8dc';
const DOOR_ENTRY = '#a98663';
const DOOR_ENTRY_HI = '#bd9a75';
const DOOR_ENTRY_LO = '#8d6d4f';
const DOOR_INNER = '#f2ece0';
const DOOR_INNER_LO = '#ddd4c4';
const HANDLE = '#c9b089';
const SHELF_WOOD = '#e6d2b4';
const SHELF_EDGE = '#c9b190';
const BOOK_A = '#c7b299';
const BOOK_B = '#b98f72';
const TRINKET = '#d9a97f';
const POT = '#f6f1e8';
const LEAF = '#8fa78a';
const LEAF2 = '#74906f';

function drawEntryDoor(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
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

function drawInteriorDoor(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const cam = spec.camera;
  const x = spec.width / 2 - 0.02;
  const z1 = 3.1;
  const z2 = 4.0;
  const yTop = 2.02;
  const pad = 0.075;
  const tint = style.tint;
  const seam = out(style);
  const pts = (za: number, zb: number, ya: number, yb: number): Array<[number, number]> => [
    pp(cam, x, yb, za),
    pp(cam, x, yb, zb),
    pp(cam, x, ya, zb),
    pp(cam, x, ya, za),
  ];
  fillQuad(ctx, pts(z1 - pad, z2 + pad, 0, yTop + pad), tinted(TRIM, tint), seam, 3);
  fillQuad(ctx, pts(z1, z2, 0.025, yTop), tinted(DOOR_INNER, tint), seam, 3);
  fillQuad(ctx, pts(z1 + 0.14, z2 - 0.14, 0.94, 1.82), tinted(DOOR_INNER_LO, tint), withAlpha(style.interior.outline, 0.42), 2.4, 5);
  fillQuad(ctx, pts(z1 + 0.14, z2 - 0.14, 0.22, 0.78), tinted(DOOR_INNER_LO, tint), withAlpha(style.interior.outline, 0.42), 2.4, 5);
  const hz = z1 + 0.15;
  const hy = 1.0;
  const rose = pp(cam, x - 0.005, hy, hz);
  ctx.beginPath();
  ctx.arc(rose[0], rose[1], 7, 0, Math.PI * 2);
  ctx.fillStyle = tinted(HANDLE, tint);
  ctx.fill();
  ctx.strokeStyle = seam;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  const leverA = pp(cam, x - 0.01, hy, hz);
  const leverB = pp(cam, x - 0.01, hy, hz + 0.1);
  strokePts(ctx, [leverA, leverB], seam, 9);
  strokePts(ctx, [leverA, leverB], tinted(HANDLE, tint), 5);
}

function miniBox(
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

function miniPot(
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

function miniLeaf(ctx: CanvasRenderingContext2D, style: PhaseStyle, x: number, y: number, len: number, ang: number, hex: string): void {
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

function shelfUnit(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, side: -1 | 1, yTop: number, z1: number, z2: number): void {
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

function shelfPlant(ctx: CanvasRenderingContext2D, cam: Camera, style: PhaseStyle, x: number, z: number, y: number): void {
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

function drawSalaWallLife(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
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

export function drawShell(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  drawCeiling(ctx, spec, style);
  drawSideWalls(ctx, spec, style);
  drawFloor(ctx, spec, style);
  drawBackWall(ctx, spec, style);
  drawCove(ctx, spec, style);
  drawRoomLines(ctx, spec, style);
  drawBaseboards(ctx, spec, style);
  if (spec.id === 'sala') {
    drawEntryDoor(ctx, spec, style);
    drawInteriorDoor(ctx, spec, style);
    drawSalaWallLife(ctx, spec, style);
  }
}
