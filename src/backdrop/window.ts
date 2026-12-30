import { mixHex, tinted, withAlpha } from './color';
import type { PhaseStyle } from './lighting';
import { projectX, projectY } from './projection';
import { windowRect, type Rect } from './shell';
import type { CurtainSpec, ShellSpec } from './shells';

export function glassRect(spec: ShellSpec): Rect {
  const r = windowRect(spec);
  const f = (spec.camera.focal * spec.window.frame) / spec.depth;
  return { x1: r.x1 + f, x2: r.x2 - f, y1: r.y1 + f, y2: r.y2 - f };
}

function ellipseBlob(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  inner: string,
  outer: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, inner);
  g.addColorStop(0.55, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSky(ctx: CanvasRenderingContext2D, style: PhaseStyle, g: Rect, horizon: number): void {
  const sky = ctx.createLinearGradient(0, g.y1, 0, horizon);
  sky.addColorStop(0, style.sky.top);
  sky.addColorStop(0.55, style.sky.mid);
  sky.addColorStop(1, style.sky.bottom);
  ctx.fillStyle = sky;
  ctx.fillRect(g.x1, g.y1, g.x2 - g.x1, horizon - g.y1);

  const skyH = horizon - g.y1;
  const skyW = g.x2 - g.x1;

  if (style.sun) {
    const s = style.sun;
    const sx = g.x1 + s.u * skyW;
    const sy = g.y1 + s.v * skyH;
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, s.radius * 6.5);
    glow.addColorStop(0, withAlpha(s.glow, 0.95));
    glow.addColorStop(0.25, withAlpha(s.glow, 0.55));
    glow.addColorStop(0.6, withAlpha(s.glow, 0.18));
    glow.addColorStop(1, withAlpha(s.glow, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(g.x1, g.y1, skyW, skyH);
    const disc = ctx.createRadialGradient(sx, sy, 0, sx, sy, s.radius);
    disc.addColorStop(0, s.core);
    disc.addColorStop(0.72, s.core);
    disc.addColorStop(1, withAlpha(s.core, 0));
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(sx, sy, s.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  if (style.moon) {
    const m = style.moon;
    const mx = g.x1 + m.u * skyW;
    const my = g.y1 + m.v * skyH;
    const glow = ctx.createRadialGradient(mx, my, 0, mx, my, m.radius * 5.5);
    glow.addColorStop(0, withAlpha(m.glow, 0.5));
    glow.addColorStop(0.35, withAlpha(m.glow, 0.2));
    glow.addColorStop(1, withAlpha(m.glow, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(g.x1, g.y1, skyW, skyH);
    ctx.fillStyle = m.color;
    ctx.beginPath();
    ctx.arc(mx, my, m.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = style.sky.top;
    ctx.beginPath();
    ctx.arc(mx - m.radius * 0.42, my - m.radius * 0.16, m.radius * 0.92, 0, Math.PI * 2);
    ctx.fill();
  }

  if (style.stars > 0) {
    for (let i = 0; i < style.stars; i++) {
      const k = i * 127.1 + 311.7;
      const u = (Math.sin(k) * 0.5 + 0.5) % 1;
      const v = (Math.sin(k * 1.7 + 1.3) * 0.5 + 0.5) % 1;
      const sx = g.x1 + u * skyW;
      const sy = g.y1 + v * skyH * 0.92;
      const r = 0.5 + ((i * 37) % 5) * 0.35;
      ctx.fillStyle = withAlpha('#f2ecd8', 0.35 + ((i * 13) % 7) * 0.07);
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const clouds = [
    { u: 0.22, v: 0.34, w: 0.3, h: 0.09 },
    { u: 0.52, v: 0.18, w: 0.22, h: 0.07 },
    { u: 0.8, v: 0.48, w: 0.26, h: 0.08 },
  ];
  for (const c of clouds) {
    const cx = g.x1 + c.u * skyW;
    const cy = g.y1 + c.v * skyH;
    const rx = c.w * skyW;
    const ry = c.h * skyH;
    ellipseBlob(ctx, cx - rx * 0.35, cy + ry * 0.15, rx * 0.72, ry, withAlpha(style.sky.cloudShade, 0.5), withAlpha(style.sky.cloudShade, 0));
    ellipseBlob(ctx, cx, cy, rx, ry, withAlpha(style.sky.cloud, 0.72), withAlpha(style.sky.cloud, 0));
    ellipseBlob(ctx, cx + rx * 0.45, cy + ry * 0.2, rx * 0.6, ry * 0.8, withAlpha(style.sky.cloudShade, 0.35), withAlpha(style.sky.cloudShade, 0));
  }

  const haze = ctx.createLinearGradient(0, horizon - skyH * 0.35, 0, horizon);
  haze.addColorStop(0, withAlpha(style.sky.bottom, 0));
  haze.addColorStop(1, withAlpha(style.sky.bottom, 0.55));
  ctx.fillStyle = haze;
  ctx.fillRect(g.x1, horizon - skyH * 0.35, skyW, skyH * 0.35);
}

function drawGround(ctx: CanvasRenderingContext2D, style: PhaseStyle, g: Rect, horizon: number): void {
  const groundH = g.y2 - horizon;
  const ground = ctx.createLinearGradient(0, horizon, 0, g.y2);
  ground.addColorStop(0, style.sky.groundTop);
  ground.addColorStop(1, style.sky.groundBottom);
  ctx.fillStyle = ground;
  ctx.fillRect(g.x1, horizon, g.x2 - g.x1, groundH + 4);

  const farm = ctx.createLinearGradient(0, horizon, 0, horizon + groundH * 0.35);
  farm.addColorStop(0, withAlpha(style.sky.hills[0], 0.55));
  farm.addColorStop(1, withAlpha(style.sky.hills[0], 0));
  ctx.fillStyle = farm;
  ctx.fillRect(g.x1, horizon, g.x2 - g.x1, groundH * 0.35);

  ctx.fillStyle = withAlpha('#ffffff', style.id === 'noche' ? 0.04 : 0.16);
  ctx.beginPath();
  ctx.ellipse(g.x1 + (g.x2 - g.x1) * 0.34, horizon + groundH * 0.42, (g.x2 - g.x1) * 0.3, groundH * 0.05, -0.05, 0, Math.PI * 2);
  ctx.fill();
}

function drawHills(ctx: CanvasRenderingContext2D, style: PhaseStyle, g: Rect, horizon: number): void {
  const w = g.x2 - g.x1;

  ctx.fillStyle = style.sky.hills[0];
  ctx.beginPath();
  ctx.moveTo(g.x1, horizon + 6);
  ctx.quadraticCurveTo(g.x1 + w * 0.14, horizon - 42, g.x1 + w * 0.32, horizon - 14);
  ctx.quadraticCurveTo(g.x1 + w * 0.48, horizon + 6, g.x1 + w * 0.62, horizon - 24);
  ctx.quadraticCurveTo(g.x1 + w * 0.78, horizon - 52, g.x1 + w * 0.9, horizon - 16);
  ctx.quadraticCurveTo(g.x1 + w * 0.97, horizon - 4, g.x2 + 4, horizon - 2);
  ctx.lineTo(g.x2 + 4, horizon + 30);
  ctx.lineTo(g.x1, horizon + 30);
  ctx.closePath();
  ctx.fill();

  const treePositions = [0.2, 0.55, 0.72, 0.86];
  for (const [i, u] of treePositions.entries()) {
    const tx = g.x1 + u * w;
    const ty = horizon - 22 - (i % 2) * 12;
    const tr = 20 + (i % 3) * 6;
    ctx.fillStyle = style.sky.hills[1];
    for (const [ax, ay, ar] of [
      [tx, ty - tr * 0.7, tr],
      [tx - tr * 0.7, ty - tr * 0.2, tr * 0.75],
      [tx + tr * 0.7, ty - tr * 0.25, tr * 0.8],
    ] as const) {
      ctx.beginPath();
      ctx.arc(ax, ay, ar, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = withAlpha(style.sky.hills[1], 0.85);
  ctx.beginPath();
  ctx.moveTo(g.x1, horizon + 28);
  ctx.quadraticCurveTo(g.x1 + w * 0.25, horizon - 8, g.x1 + w * 0.5, horizon + 14);
  ctx.quadraticCurveTo(g.x1 + w * 0.75, horizon + 34, g.x2 + 4, horizon + 8);
  ctx.lineTo(g.x2 + 4, horizon + 60);
  ctx.lineTo(g.x1, horizon + 60);
  ctx.closePath();
  ctx.fill();
}

function drawGarden(ctx: CanvasRenderingContext2D, style: PhaseStyle, g: Rect, horizon: number): void {
  const w = g.x2 - g.x1;
  const h = g.y2 - horizon;
  const tint = style.tint;

  ctx.fillStyle = style.sky.hills[0];
  ctx.beginPath();
  ctx.moveTo(g.x1, horizon + 8);
  ctx.quadraticCurveTo(g.x1 + w * 0.28, horizon - 30, g.x1 + w * 0.52, horizon - 8);
  ctx.quadraticCurveTo(g.x1 + w * 0.78, horizon - 34, g.x2 + 4, horizon - 2);
  ctx.lineTo(g.x2 + 4, horizon + 40);
  ctx.lineTo(g.x1, horizon + 40);
  ctx.closePath();
  ctx.fill();

  const treeX = g.x1 + w * 0.72;
  const treeY = horizon - 4;
  ctx.fillStyle = tinted('#8a6a4e', tint);
  ctx.fillRect(treeX - 4, treeY - 34, 8, 36);
  ctx.fillStyle = style.sky.hills[1];
  for (const [ax, ay, ar] of [
    [treeX, treeY - 52, 25],
    [treeX - 19, treeY - 40, 18],
    [treeX + 20, treeY - 42, 19],
  ] as const) {
    ctx.beginPath();
    ctx.arc(ax, ay, ar, 0, Math.PI * 2);
    ctx.fill();
  }

  const bushCol = tinted('#9cb08d', tint);
  for (const [u, r] of [[0.14, 13], [0.34, 10], [0.51, 12], [0.9, 11]] as const) {
    const bx = g.x1 + w * u;
    ctx.fillStyle = bushCol;
    for (const [ax, ay, ar] of [
      [bx, horizon - 5, r],
      [bx + r * 0.7, horizon - 1, r * 0.7],
    ] as const) {
      ctx.beginPath();
      ctx.arc(ax, ay, ar, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const fenceTop = horizon - 12;
  const fenceBot = horizon + 16;
  const wood = tinted('#c99c6d', tint);
  const woodDark = tinted('#a67a52', tint);
  ctx.fillStyle = wood;
  ctx.fillRect(g.x1, fenceTop, w, fenceBot - fenceTop);
  ctx.fillStyle = woodDark;
  ctx.fillRect(g.x1, fenceTop, w, 4);
  ctx.fillRect(g.x1, fenceBot - 4, w, 4);
  ctx.strokeStyle = withAlpha('#6b4a30', 0.45);
  ctx.lineWidth = 2;
  const picketW = 11;
  for (let x = g.x1 + picketW; x < g.x2; x += picketW) {
    ctx.beginPath();
    ctx.moveTo(x, fenceTop + 3);
    ctx.lineTo(x, fenceBot - 3);
    ctx.stroke();
  }

  const grass = ctx.createLinearGradient(0, fenceBot, 0, g.y2);
  grass.addColorStop(0, style.sky.groundTop);
  grass.addColorStop(1, style.sky.groundBottom);
  ctx.fillStyle = grass;
  ctx.fillRect(g.x1, fenceBot, w, g.y2 - fenceBot + 2);

  ctx.strokeStyle = withAlpha(tinted('#7b9a62', tint), 0.5);
  ctx.lineWidth = 2.4;
  for (const u of [0.2, 0.42, 0.66, 0.84]) {
    const rx = g.x1 + w * u;
    const ry = fenceBot + h * 0.35;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + 10, ry - 4, rx + 22, ry);
    ctx.stroke();
  }

  for (const [u, v, col] of [
    [0.18, 0.62, '#e8a0a0'],
    [0.52, 0.5, '#f0cf8d'],
    [0.78, 0.72, '#e8a0a0'],
    [0.36, 0.82, '#f0cf8d'],
  ] as const) {
    ctx.fillStyle = tinted(col, tint);
    ctx.beginPath();
    ctx.arc(g.x1 + w * u, fenceBot + h * v, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTown(ctx: CanvasRenderingContext2D, style: PhaseStyle, g: Rect, horizon: number): void {
  const w = g.x2 - g.x1;
  const h = g.y2 - horizon;
  const tint = style.tint;
  const night = style.id === 'noche';

  ctx.fillStyle = style.sky.hills[0];
  ctx.beginPath();
  ctx.moveTo(g.x1, horizon + 2);
  ctx.quadraticCurveTo(g.x1 + w * 0.22, horizon - 22, g.x1 + w * 0.44, horizon - 8);
  ctx.quadraticCurveTo(g.x1 + w * 0.68, horizon - 24, g.x2 + 4, horizon - 4);
  ctx.lineTo(g.x2 + 4, horizon + 26);
  ctx.lineTo(g.x1, horizon + 26);
  ctx.closePath();
  ctx.fill();

  const grass = ctx.createLinearGradient(0, horizon - 4, 0, g.y2);
  grass.addColorStop(0, style.sky.groundTop);
  grass.addColorStop(1, style.sky.groundBottom);
  ctx.fillStyle = grass;
  ctx.fillRect(g.x1, horizon - 2, w, h + 4);

  ctx.fillStyle = style.sky.hills[1];
  for (const [u, r] of [[0.08, 8], [0.95, 9]] as const) {
    ctx.beginPath();
    ctx.arc(g.x1 + w * u, horizon + 2, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const baseY = horizon + Math.max(7, h * 0.36);
  const houses: Array<{ u: number; hw: number; wallH: number; roofH: number; wall: string; roof: string }> = [
    { u: 0.22, hw: 0.2, wallH: 0.2, roofH: 0.14, wall: '#ecdfcb', roof: '#b8866d' },
    { u: 0.52, hw: 0.24, wallH: 0.25, roofH: 0.16, wall: '#f2e7d6', roof: '#a97861' },
    { u: 0.8, hw: 0.21, wallH: 0.21, roofH: 0.14, wall: '#e5d5bd', roof: '#c29276' },
  ];
  for (const house of houses) {
    const hw = w * house.hw;
    const x = g.x1 + w * house.u - hw / 2;
    const wallH = h * house.wallH + 8;
    const roofH = h * house.roofH + 7;
    const top = baseY - wallH;
    ctx.fillStyle = tinted(house.wall, tint);
    ctx.fillRect(x, top, hw, wallH);
    ctx.strokeStyle = withAlpha('#4a3629', 0.32);
    ctx.lineWidth = 1.4;
    ctx.strokeRect(x, top, hw, wallH);
    ctx.fillStyle = tinted(house.roof, tint);
    ctx.beginPath();
    ctx.moveTo(x - hw * 0.1, top + 1);
    ctx.lineTo(x + hw / 2, top - roofH);
    ctx.lineTo(x + hw * 1.1, top + 1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha('#4a3629', 0.36);
    ctx.stroke();
    const winW = Math.max(3, hw * 0.2);
    const winH = Math.max(3, wallH * 0.3);
    const winY = top + wallH * 0.28;
    ctx.fillStyle = night ? withAlpha('#ffd58a', 0.95) : tinted('#b4d2df', tint);
    ctx.fillRect(x + hw * 0.24, winY, winW, winH);
    ctx.fillRect(x + hw * 0.62, winY, winW, winH);
    if (house.u === 0.52) {
      ctx.fillStyle = tinted(house.roof, tint);
      ctx.fillRect(x + hw * 0.74, top - roofH * 0.78, Math.max(3, hw * 0.12), roofH * 0.6);
    }
  }

  ctx.strokeStyle = withAlpha(tinted('#7b8267', tint), 0.55);
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (const [u, v] of [[0.36, 0.22], [0.4, 0.18]] as const) {
    const bx = g.x1 + w * u;
    const by = horizon - h * v - 8;
    ctx.beginPath();
    ctx.moveTo(bx - 4, by + 2);
    ctx.quadraticCurveTo(bx - 1.5, by - 1.5, bx, by);
    ctx.quadraticCurveTo(bx + 1.5, by - 1.5, bx + 4, by + 2);
    ctx.stroke();
  }
}

function drawFrosted(ctx: CanvasRenderingContext2D, style: PhaseStyle, g: Rect): void {
  const w = g.x2 - g.x1;
  const h = g.y2 - g.y1;
  const night = style.id === 'noche';
  const light = night ? '#cfd9ec' : '#fffaf2';
  const top = mixHex(style.sky.top, light, night ? 0.5 : 0.68);
  const bot = mixHex(style.sky.bottom, night ? '#b2c0dc' : '#fff3e2', night ? 0.42 : 0.58);
  const grad = ctx.createLinearGradient(0, g.y1, 0, g.y2);
  grad.addColorStop(0, top);
  grad.addColorStop(0.55, mixHex(top, bot, 0.55));
  grad.addColorStop(1, bot);
  ctx.fillStyle = grad;
  ctx.fillRect(g.x1, g.y1, w, h);

  const cx = g.x1 + w * 0.5;
  const cy = g.y1 + h * 0.42;
  const glowTint = night ? '#b7c8ec' : style.id === 'tarde' ? '#ffe0b8' : '#ffffff';
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.8);
  glow.addColorStop(0, withAlpha(glowTint, night ? 0.24 : 0.46));
  glow.addColorStop(0.6, withAlpha(glowTint, 0.12));
  glow.addColorStop(1, withAlpha(glowTint, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(g.x1, g.y1, w, h);

  const blobs = [
    { u: 0.22, v: 0.24, rx: 0.34, ry: 0.22, a: 0.18 },
    { u: 0.72, v: 0.36, rx: 0.3, ry: 0.26, a: 0.14 },
    { u: 0.4, v: 0.68, rx: 0.36, ry: 0.24, a: 0.12 },
    { u: 0.8, v: 0.76, rx: 0.28, ry: 0.2, a: 0.16 },
    { u: 0.18, v: 0.82, rx: 0.24, ry: 0.16, a: 0.12 },
  ];
  const blobColor = night ? '#dbe4f5' : style.id === 'tarde' ? '#ffe8ca' : '#ffffff';
  for (const b of blobs) {
    const bx = g.x1 + w * b.u;
    const by = g.y1 + h * b.v;
    const rx = w * b.rx;
    const ry = h * b.ry;
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(1, ry / rx);
    const bg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    bg.addColorStop(0, withAlpha(blobColor, b.a));
    bg.addColorStop(0.6, withAlpha(blobColor, b.a * 0.5));
    bg.addColorStop(1, withAlpha(blobColor, 0));
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const mist = ctx.createLinearGradient(0, g.y1 + h * 0.62, 0, g.y2);
  mist.addColorStop(0, withAlpha(blobColor, 0));
  mist.addColorStop(1, withAlpha(blobColor, night ? 0.14 : 0.22));
  ctx.fillStyle = mist;
  ctx.fillRect(g.x1, g.y1 + h * 0.62, w, h * 0.38);
}

function drawExterior(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const g = glassRect(spec);
  const gh = g.y2 - g.y1;
  const horizon = Math.min(Math.max(spec.camera.cy, g.y1 + gh * 0.58), g.y2 - 2);
  ctx.save();
  ctx.beginPath();
  ctx.rect(g.x1, g.y1, g.x2 - g.x1, g.y2 - g.y1);
  ctx.clip();

  if (spec.window.view === 'frosted') {
    drawFrosted(ctx, style, g);
  } else {
    drawSky(ctx, style, g, horizon);
    if (spec.window.view === 'garden') {
      drawGarden(ctx, style, g, horizon);
    } else if (spec.window.view === 'town') {
      drawTown(ctx, style, g, horizon);
    } else {
      drawHills(ctx, style, g, horizon);
      drawGround(ctx, style, g, horizon);
    }

    if (style.id === 'noche') {
      ctx.fillStyle = withAlpha('#0a1024', style.windowDim);
      ctx.fillRect(g.x1, g.y1, g.x2 - g.x1, g.y2 - g.y1);
    }
  }

  const sheen = ctx.createLinearGradient(g.x1, g.y1, g.x2, g.y2);
  sheen.addColorStop(0, withAlpha(style.skySheen.color, 0));
  sheen.addColorStop(0.3, withAlpha(style.skySheen.color, style.skySheen.alpha));
  sheen.addColorStop(0.48, withAlpha(style.skySheen.color, 0));
  sheen.addColorStop(0.8, withAlpha(style.skySheen.color, style.skySheen.alpha * 0.8));
  sheen.addColorStop(1, withAlpha(style.skySheen.color, 0));
  ctx.fillStyle = sheen;
  ctx.fillRect(g.x1, g.y1, g.x2 - g.x1, g.y2 - g.y1);

  const edge = 26;
  const innerShade = ctx.createLinearGradient(g.x1, 0, g.x1 + edge, 0);
  innerShade.addColorStop(0, 'rgba(40,32,28,0.28)');
  innerShade.addColorStop(1, 'rgba(40,32,28,0)');
  ctx.fillStyle = innerShade;
  ctx.fillRect(g.x1, g.y1, edge, g.y2 - g.y1);
  const innerShadeT = ctx.createLinearGradient(0, g.y1, 0, g.y1 + edge * 0.8);
  innerShadeT.addColorStop(0, 'rgba(40,32,28,0.24)');
  innerShadeT.addColorStop(1, 'rgba(40,32,28,0)');
  ctx.fillStyle = innerShadeT;
  ctx.fillRect(g.x1, g.y1, g.x2 - g.x1, edge * 0.8);
  ctx.restore();
}

function drawWindowFrame(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const r = windowRect(spec);
  const g = glassRect(spec);
  const c = style.interior;
  const line = withAlpha(c.outline, 0.9);
  ctx.lineJoin = 'round';
  for (const m of spec.window.mullions) {
    const mx = projectX(spec.camera, m, spec.depth);
    const fw = (spec.camera.focal * spec.window.frame) / spec.depth;
    const grad = ctx.createLinearGradient(mx - fw / 2, 0, mx + fw / 2, 0);
    grad.addColorStop(0, c.frameShadow);
    grad.addColorStop(0.45, c.frameHi);
    grad.addColorStop(1, c.frame);
    ctx.fillStyle = grad;
    ctx.fillRect(mx - fw / 2, g.y1, fw, g.y2 - g.y1);
    ctx.strokeStyle = line;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(mx - fw / 2, g.y1, fw, g.y2 - g.y1);
  }

  const framePx = g.x1 - r.x1;
  const fg = ctx.createLinearGradient(r.x1, r.y1, r.x2, r.y2);
  fg.addColorStop(0, c.frameHi);
  fg.addColorStop(0.35, c.frame);
  fg.addColorStop(0.7, c.frameShadow);
  fg.addColorStop(1, c.frame);
  ctx.fillStyle = fg;
  ctx.fillRect(r.x1, r.y1, r.x2 - r.x1, framePx);
  ctx.fillRect(r.x1, g.y2, r.x2 - r.x1, framePx);
  ctx.fillRect(r.x1, r.y1, framePx, r.y2 - r.y1);
  ctx.fillRect(g.x2, r.y1, framePx, r.y2 - r.y1);
  ctx.strokeStyle = line;
  ctx.lineWidth = 3.2;
  ctx.strokeRect(r.x1, r.y1, r.x2 - r.x1, r.y2 - r.y1);
  ctx.lineWidth = 2.6;
  ctx.strokeRect(g.x1, g.y1, g.x2 - g.x1, g.y2 - g.y1);

  const sillH = 13;
  const sillGrad = ctx.createLinearGradient(0, r.y2, 0, r.y2 + sillH);
  sillGrad.addColorStop(0, c.baseboard);
  sillGrad.addColorStop(1, mixHex(c.baseboard, c.line, 0.28));
  ctx.fillStyle = sillGrad;
  ctx.fillRect(r.x1 - 14, r.y2, r.x2 - r.x1 + 28, sillH);
  ctx.strokeStyle = line;
  ctx.lineWidth = 2.8;
  ctx.strokeRect(r.x1 - 14, r.y2, r.x2 - r.x1 + 28, sillH);

  const sillShadow = ctx.createLinearGradient(0, r.y2 + sillH, 0, r.y2 + sillH + 34);
  sillShadow.addColorStop(0, 'rgba(74,60,48,0.26)');
  sillShadow.addColorStop(0.45, 'rgba(74,60,48,0.1)');
  sillShadow.addColorStop(1, 'rgba(74,60,48,0)');
  ctx.save();
  ctx.filter = 'blur(8px)';
  ctx.fillStyle = sillShadow;
  ctx.fillRect(r.x1 - 4, r.y2 + sillH, r.x2 - r.x1 + 8, 34);
  ctx.restore();
}

function drawCurtainRod(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  if (spec.curtains.length === 0) return;
  const cam = spec.camera;
  const c = style.interior;
  const z = spec.depth - 0.04;
  const xs = spec.curtains.flatMap((cu) => [cu.from, cu.to]);
  const left = Math.min(...xs) - 0.1;
  const right = Math.max(...xs) + 0.1;
  const top = Math.min(...spec.curtains.map((cu) => cu.top)) + 0.035;
  const x1 = projectX(cam, left, z);
  const x2 = projectX(cam, right, z);
  const y = projectY(cam, top, z);
  const thick = Math.max(4, (cam.focal * 0.024) / z);
  const grad = ctx.createLinearGradient(0, y - thick, 0, y + thick);
  grad.addColorStop(0, c.frameHi);
  grad.addColorStop(0.5, c.frame);
  grad.addColorStop(1, c.frameShadow);
  ctx.lineCap = 'round';
  ctx.strokeStyle = withAlpha(c.outline, 0.85);
  ctx.lineWidth = thick + 5;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.strokeStyle = grad;
  ctx.lineWidth = thick;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  for (const fx of [x1, x2]) {
    const finial = ctx.createRadialGradient(fx - thick * 0.6, y - thick * 0.6, 0, fx, y, thick * 1.7);
    finial.addColorStop(0, c.frameHi);
    finial.addColorStop(1, c.frameShadow);
    ctx.fillStyle = finial;
    ctx.beginPath();
    ctx.arc(fx, y, thick * 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = withAlpha(c.outline, 0.85);
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }
}

function drawCurtain(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle, curtain: CurtainSpec): void {
  const cam = spec.camera;
  const z = spec.depth - 0.1;
  const x1 = projectX(cam, curtain.from, z);
  const x2 = projectX(cam, curtain.to, z);
  const yTop = projectY(cam, curtain.top, z);
  const yBot = projectY(cam, curtain.bottom, z);
  const c = style.interior;
  const width = x2 - x1;
  const height = yBot - yTop;

  const castShadow = ctx.createLinearGradient(x1, 0, x1 + 22, 0);
  castShadow.addColorStop(0, 'rgba(70,58,46,0.18)');
  castShadow.addColorStop(1, 'rgba(70,58,46,0)');
  ctx.fillStyle = castShadow;
  ctx.fillRect(Math.min(x1, x2), yTop, 22, height);

  const base = ctx.createLinearGradient(0, yTop, 0, yBot);
  base.addColorStop(0, c.curtainShade);
  base.addColorStop(0.08, c.curtainBase);
  base.addColorStop(0.82, c.curtainBase);
  base.addColorStop(1, c.curtainShade);

  const panelLeft = Math.min(x1, x2);
  const panelPath = (): void => {
    ctx.beginPath();
    ctx.moveTo(panelLeft + 2, yTop);
    ctx.lineTo(panelLeft + width - 2, yTop);
    if (curtain.hem === 'soft') {
      ctx.quadraticCurveTo(panelLeft + width + 6, yTop + height * 0.5, panelLeft + width - 4, yBot - 7);
      ctx.quadraticCurveTo(panelLeft + width * 0.72, yBot + 3, panelLeft + width * 0.5, yBot + 4);
      ctx.quadraticCurveTo(panelLeft + width * 0.28, yBot + 3, panelLeft + 4, yBot - 7);
      ctx.quadraticCurveTo(panelLeft - 6, yTop + height * 0.5, panelLeft + 2, yTop);
    } else {
      ctx.quadraticCurveTo(panelLeft + width + 6, yTop + height * 0.5, panelLeft + width - 4, yBot);
      ctx.lineTo(panelLeft + 4, yBot);
      ctx.quadraticCurveTo(panelLeft - 6, yTop + height * 0.5, panelLeft, yTop);
    }
    ctx.closePath();
  };

  ctx.save();
  panelPath();
  ctx.clip();

  ctx.fillStyle = base;
  ctx.fillRect(panelLeft - 10, yTop, width + 20, height);

  const folds = curtain.folds;
  const foldW = width / folds;
  for (let i = 0; i < folds; i++) {
    const fx = panelLeft + foldW * (i + 0.5);
    const half = foldW * 0.56;
    const grad = ctx.createLinearGradient(fx - half, 0, fx + half, 0);
    grad.addColorStop(0, withAlpha(c.curtainShade, 0));
    grad.addColorStop(0.42, withAlpha(c.curtainShade, 0.36));
    grad.addColorStop(0.5, withAlpha(c.curtainShade, 0.5));
    grad.addColorStop(0.62, withAlpha(c.curtainShade, 0.2));
    grad.addColorStop(1, withAlpha(c.curtainShade, 0));
    ctx.fillStyle = grad;
    const amp = foldW * 0.16;
    const ph = i * 1.7;
    ctx.beginPath();
    const steps = 26;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const yy = yTop + height * t;
      const wob = Math.sin(t * 3.4 + ph) * amp + Math.sin(t * 7.1 + ph * 1.9) * amp * 0.35;
      const xL = fx - half + wob;
      if (s === 0) ctx.moveTo(xL, yy);
      else ctx.lineTo(xL, yy);
    }
    for (let s = steps; s >= 0; s--) {
      const t = s / steps;
      const yy = yTop + height * t;
      const wob = Math.sin(t * 3.4 + ph) * amp + Math.sin(t * 7.1 + ph * 1.9) * amp * 0.35;
      ctx.lineTo(fx + half + wob, yy);
    }
    ctx.closePath();
    ctx.fill();

    const ridge = ctx.createLinearGradient(fx - foldW * 0.2, 0, fx + foldW * 0.2, 0);
    ridge.addColorStop(0, withAlpha(c.curtainLight, 0));
    ridge.addColorStop(0.5, withAlpha(c.curtainLight, 0.32));
    ridge.addColorStop(1, withAlpha(c.curtainLight, 0));
    ctx.fillStyle = ridge;
    ctx.fillRect(fx - foldW * 0.42, yTop, foldW * 0.3, height);
  }

  const topShade = ctx.createLinearGradient(0, yTop, 0, yTop + 40);
  topShade.addColorStop(0, 'rgba(70,58,46,0.24)');
  topShade.addColorStop(1, 'rgba(70,58,46,0)');
  ctx.fillStyle = topShade;
  ctx.fillRect(panelLeft - 10, yTop, width + 20, 40);

  const bottomShade = ctx.createLinearGradient(0, yBot - 46, 0, yBot);
  bottomShade.addColorStop(0, 'rgba(70,58,46,0)');
  bottomShade.addColorStop(1, 'rgba(70,58,46,0.22)');
  ctx.fillStyle = bottomShade;
  ctx.fillRect(panelLeft - 10, yBot - 46, width + 20, 46);
  if (curtain.hem === 'soft') {
    ctx.beginPath();
    ctx.moveTo(panelLeft + 2, yBot - 12);
    ctx.quadraticCurveTo(panelLeft + width * 0.5, yBot - 3, panelLeft + width - 2, yBot - 12);
    ctx.strokeStyle = withAlpha(c.curtainShade, 0.55);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();

  panelPath();
  ctx.strokeStyle = withAlpha(c.outline, 0.85);
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

export function drawWindow(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  drawExterior(ctx, spec, style);
  drawWindowFrame(ctx, spec, style);
  for (const curtain of spec.curtains) drawCurtain(ctx, spec, style, curtain);
  drawCurtainRod(ctx, spec, style);
}
