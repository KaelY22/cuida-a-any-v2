import { withAlpha } from './color';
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

export function drawShell(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  drawCeiling(ctx, spec, style);
  drawSideWalls(ctx, spec, style);
  drawFloor(ctx, spec, style);
  drawBackWall(ctx, spec, style);
  drawCove(ctx, spec, style);
  drawRoomLines(ctx, spec, style);
  drawBaseboards(ctx, spec, style);
}
