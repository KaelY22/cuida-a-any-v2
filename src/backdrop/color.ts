export type RGB = [number, number, number];

export function hexToRgb(hex: string): RGB {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, '$1$1') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToCss([r, g, b]: RGB, alpha = 1): string {
  const rr = Math.round(r);
  const gg = Math.round(g);
  const bb = Math.round(b);
  if (alpha >= 1) return `rgb(${rr},${gg},${bb})`;
  return `rgba(${rr},${gg},${bb},${alpha})`;
}

export function tinted(hex: string, tint: RGB): string {
  const [r, g, b] = hexToRgb(hex);
  return rgbToCss([r * tint[0], g * tint[1], b * tint[2]]);
}

export function parseColor(color: string): RGB {
  if (color.startsWith('#')) return hexToRgb(color);
  const m = color.match(/[\d.]+/g);
  if (!m || m.length < 3) return [0, 0, 0];
  return [Number(m[0]), Number(m[1]), Number(m[2])];
}

export function mixHex(a: string, b: string, t: number): string {
  const ca = parseColor(a);
  const cb = parseColor(b);
  return rgbToCss([ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t]);
}

export function withAlpha(color: string, alpha: number): string {
  return rgbToCss(parseColor(color), alpha);
}
