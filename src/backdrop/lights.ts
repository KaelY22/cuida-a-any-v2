import { mixHex, withAlpha } from './color';
import type { PhaseStyle } from './lighting';
import { WORLD_H, WORLD_W } from './projection';
import { projectX, projectY } from './projection';
import { backWallRect, floorPolygon, windowRect } from './shell';
import type { ShellSpec } from './shells';

let noiseTile: HTMLCanvasElement | null = null;

function floorPath(ctx: CanvasRenderingContext2D, spec: ShellSpec): void {
  const pts = floorPolygon(spec);
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [px, py] = pts[i]!;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawFloorReflection(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const wr = windowRect(spec);
  const mirror: [number, number, number, number] = [wr.x1, wr.y2, wr.x2, 2 * wr.y2 - wr.y1];
  const r = style.floorReflection;
  if (r.alpha <= 0) return;
  ctx.save();
  floorPath(ctx, spec);
  ctx.clip();
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createLinearGradient(0, wr.y2, 0, mirror[3]);
  g.addColorStop(0, withAlpha(r.color, r.alpha));
  g.addColorStop(0.22, withAlpha(r.color, r.alpha * 0.62));
  g.addColorStop(0.6, withAlpha(r.color, r.alpha * 0.22));
  g.addColorStop(1, withAlpha(r.color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(mirror[0], wr.y2, mirror[2] - mirror[0], mirror[3] - wr.y2);
  ctx.restore();

  ctx.save();
  floorPath(ctx, spec);
  ctx.clip();
  ctx.globalCompositeOperation = 'screen';
  const narrow = ctx.createLinearGradient(0, wr.y2, 0, mirror[3]);
  narrow.addColorStop(0, withAlpha('#ffffff', r.alpha * 0.5));
  narrow.addColorStop(0.4, withAlpha('#ffffff', r.alpha * 0.15));
  narrow.addColorStop(1, withAlpha('#ffffff', 0));
  ctx.fillStyle = narrow;
  const inset = (wr.x2 - wr.x1) * 0.2;
  ctx.fillRect(wr.x1 + inset, wr.y2, wr.x2 - wr.x1 - inset * 2, mirror[3] - wr.y2);
  ctx.restore();
}

export function drawSunPatch(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const s = style.shaft;
  if (!s || s.alpha <= 0) return;
  const w = spec.window;
  const D = spec.depth;
  const hit = (Xw: number, Yw: number): [number, number] => {
    const t = Yw / -s.dy;
    const X = Xw + s.dx * t;
    const Z = Math.max(D + s.dz * t, 0.9);
    return [projectX(spec.camera, X, Z), projectY(spec.camera, 0, Z)];
  };
  const pts: Array<[number, number]> = [hit(w.x1, w.y1), hit(w.x2, w.y1), hit(w.x2, w.y2), hit(w.x1, w.y2)];
  const cx = pts.reduce((a, p) => a + p[0], 0) / 4;
  const cy = pts.reduce((a, p) => a + p[1], 0) / 4;
  const farY = (pts[0]![1] + pts[1]![1]) / 2;
  const nearY = (pts[2]![1] + pts[3]![1]) / 2;
  const layer = (scale: number, blur: number, stops: Array<[number, number]>): void => {
    ctx.save();
    floorPath(ctx, spec);
    ctx.clip();
    ctx.globalCompositeOperation = 'screen';
    ctx.filter = `blur(${blur}px)`;
    const g = ctx.createLinearGradient(0, farY, 0, nearY);
    for (const [t, a] of stops) g.addColorStop(t, withAlpha(s.color, s.alpha * a));
    ctx.fillStyle = g;
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      const x = cx + (px - cx) * scale;
      const y = cy + (py - cy) * scale;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.filter = 'none';
    ctx.restore();
  };
  layer(1.22, 26, [
    [0, 0.36],
    [0.45, 0.28],
    [0.8, 0.1],
    [1, 0],
  ]);
  layer(0.78, 11, [
    [0, 0.52],
    [0.5, 0.26],
    [1, 0],
  ]);
}

export function drawWindowHalo(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const b = style.bloom;
  if (b.alpha <= 0) return;
  const wr = windowRect(spec);
  const cx = (wr.x1 + wr.x2) / 2;
  const cy = (wr.y1 + wr.y2) / 2;
  const rx = (wr.x2 - wr.x1) * 1.15;
  const ry = (wr.y2 - wr.y1) * 1.35;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.3, 0, 0, rx);
  g.addColorStop(0, withAlpha(b.color, b.alpha));
  g.addColorStop(0.55, withAlpha(b.color, b.alpha * 0.38));
  g.addColorStop(1, withAlpha(b.color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function lampGeometry(spec: ShellSpec): { x: number; y: number; rx: number; ry: number } {
  const cam = spec.camera;
  const z = spec.lamp.z;
  const x = projectX(cam, spec.lamp.x, z);
  const yFar = projectY(cam, spec.height, z + spec.lamp.radius);
  const yNear = projectY(cam, spec.height, z - spec.lamp.radius);
  return { x, y: (yFar + yNear) / 2, rx: (cam.focal * spec.lamp.radius) / z, ry: Math.abs(yNear - yFar) / 2 };
}

export function drawLamp(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const c = style.interior;
  const geom = lampGeometry(spec);
  const glow = style.lampGlow;

  if (glow.alpha > 0) {
    const cam = spec.camera;
    const floorY = projectY(cam, 0, spec.lamp.z);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.translate(geom.x, geom.y);
    ctx.scale(1, 0.55);
    const halo = ctx.createRadialGradient(0, 0, geom.rx * 0.4, 0, 0, geom.rx * 5.4);
    halo.addColorStop(0, withAlpha(glow.color, glow.alpha * 0.6));
    halo.addColorStop(0.35, withAlpha(glow.color, glow.alpha * 0.26));
    halo.addColorStop(1, withAlpha(glow.color, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, geom.rx * 5.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const fp = style.floorPool;
    if (fp.alpha > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.translate(geom.x, floorY);
      ctx.scale(1, 0.44);
      const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, geom.rx * 5.6);
      pool.addColorStop(0, withAlpha(fp.color, fp.alpha));
      pool.addColorStop(0.45, withAlpha(fp.color, fp.alpha * 0.45));
      pool.addColorStop(1, withAlpha(fp.color, 0));
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.arc(0, 0, geom.rx * 5.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.save();
  ctx.fillStyle = c.lampRim;
  ctx.beginPath();
  ctx.ellipse(geom.x, geom.y, geom.rx * 1.04, geom.ry * 1.12, 0, 0, Math.PI * 2);
  ctx.fill();
  const disc = ctx.createLinearGradient(geom.x - geom.rx, 0, geom.x + geom.rx, 0);
  disc.addColorStop(0, c.lampBody);
  disc.addColorStop(0.5, c.lampBody);
  disc.addColorStop(1, mixHex(c.lampBody, c.lampRim, 0.7));
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.ellipse(geom.x, geom.y, geom.rx, geom.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = withAlpha(c.lampRim, 0.6);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(geom.x, geom.y, geom.rx * 0.72, geom.ry * 0.72, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (style.lampGlow.alpha > 0.35) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = withAlpha(style.lampGlow.color, Math.min(1, style.lampGlow.alpha * 0.95));
    ctx.beginPath();
    ctx.ellipse(geom.x, geom.y, geom.rx * 0.66, geom.ry * 0.66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawCoveGlow(ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle): void {
  const glow = style.coveGlow;
  if (glow.alpha <= 0) return;
  const cam = spec.camera;
  const r = backWallRect(spec);
  const zNear = 0.9;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  try {
    ctx.filter = 'blur(9px)';
  } catch {
    void 0;
  }
  ctx.strokeStyle = withAlpha(glow.color, glow.alpha);
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(projectX(cam, -spec.width / 2, zNear), projectY(cam, spec.height, zNear));
  ctx.lineTo(r.x1, r.y1);
  ctx.lineTo(r.x2, r.y1);
  ctx.lineTo(projectX(cam, spec.width / 2, zNear), projectY(cam, spec.height, zNear));
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.strokeStyle = withAlpha(glow.color, Math.min(1, glow.alpha * 1.15));
  ctx.stroke();
  ctx.filter = 'none';
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const wash = ctx.createLinearGradient(0, r.y1, 0, r.y1 + 150);
  wash.addColorStop(0, withAlpha(glow.color, glow.alpha * 0.5));
  wash.addColorStop(1, withAlpha(glow.color, 0));
  ctx.fillStyle = wash;
  ctx.fillRect(r.x1, r.y1, r.x2 - r.x1, 150);
  ctx.restore();
}

export function drawVignette(ctx: CanvasRenderingContext2D, style: PhaseStyle): void {
  if (style.vignette <= 0) return;
  ctx.save();
  const g = ctx.createRadialGradient(1280, 680, 520, 1280, 680, 1620);
  g.addColorStop(0, `rgba(26,19,16,0)`);
  g.addColorStop(0.62, `rgba(26,19,16,${style.vignette * 0.35})`);
  g.addColorStop(1, `rgba(26,19,16,${style.vignette})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.restore();
}

function getNoiseTile(): HTMLCanvasElement {
  if (noiseTile) return noiseTile;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const nctx = c.getContext('2d');
  if (nctx) {
    const img = nctx.createImageData(256, 256);
    let seed = 1337;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 110 + Math.floor(rnd() * 60);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    nctx.putImageData(img, 0, 0);
  }
  noiseTile = c;
  return c;
}

export function drawGrain(ctx: CanvasRenderingContext2D, style: PhaseStyle): void {
  if (style.grain <= 0) return;
  const tile = getNoiseTile();
  const pattern = ctx.createPattern(tile, 'repeat');
  if (!pattern) return;
  ctx.save();
  ctx.globalAlpha = style.grain;
  ctx.globalCompositeOperation = 'overlay';
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.restore();
}
