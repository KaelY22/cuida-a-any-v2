import {
  AtrapaGame,
  CATCHER_HALF,
  CATCHER_SPEED,
  CATCHER_Y,
  ITEM_RADIUS,
  ROUND_MS,
  type AtrapaItem,
} from '../core/minigame/atrapa';
import { settleAtrapa, remainingMinigameCoins, type AtrapaSettlement } from '../core/economy';

type AtrapaUiState = 'closed' | 'intro' | 'playing' | 'paused' | 'over';

interface Palette {
  ink: string;
  paper: string;
  accent: string;
  accentStrong: string;
  accentDeep: string;
  plum: string;
  sage: string;
  night: string;
}

interface Pop {
  x: number;
  y: number;
  life: number;
  max: number;
  color: string;
  text?: string;
}

const DEFAULT_PALETTE: Palette = {
  ink: '#3b2433',
  paper: '#fdf3e6',
  accent: '#d47a4d',
  accentStrong: '#b2562f',
  accentDeep: '#96432a',
  plum: '#6b3f60',
  sage: '#7c9471',
  night: '#1c1220',
};

let overlay: HTMLDivElement | null = null;
let canvas: HTMLCanvasElement | null = null;
let ctx2d: CanvasRenderingContext2D | null = null;
let wrap: HTMLDivElement | null = null;
let card: HTMLDivElement | null = null;
let hud: HTMLDivElement | null = null;
let hudScore: HTMLElement | null = null;
let hudTime: HTMLElement | null = null;
let hudLives: HTMLElement | null = null;
let hudCombo: HTMLElement | null = null;
let timeBar: HTMLElement | null = null;

let uiState: AtrapaUiState = 'closed';
let game: AtrapaGame | null = null;
let raf = 0;
let lastTs = 0;
let cssW = 1;
let cssH = 1;
let dpr = 1;
let lastSettlement: AtrapaSettlement | null = null;
let lastScore = 0;
let palette: Palette = DEFAULT_PALETTE;
const held = new Set<string>();
const pops: Pop[] = [];
let shake = 0;
let flash = 0;
let lastHudKey = '';

function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const get = (name: string, fallback: string): string => {
    const value = style.getPropertyValue(name).trim();
    return value || fallback;
  };
  return {
    ink: get('--ink', DEFAULT_PALETTE.ink),
    paper: get('--paper', DEFAULT_PALETTE.paper),
    accent: get('--accent', DEFAULT_PALETTE.accent),
    accentStrong: get('--accent-strong', DEFAULT_PALETTE.accentStrong),
    accentDeep: get('--accent-deep', DEFAULT_PALETTE.accentDeep),
    plum: get('--plum', DEFAULT_PALETTE.plum),
    sage: get('--sage', DEFAULT_PALETTE.sage),
    night: get('--night', DEFAULT_PALETTE.night),
  };
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const HEART_PATH =
  'M12 20.4c-.4 0-.8-.2-1.1-.5C6 15.5 3.2 13 3.2 9.2 3.2 6.4 5.3 4.4 8 4.4c1.6 0 3.1.8 4 2 .9-1.2 2.4-2 4-2 2.7 0 4.8 2 4.8 4.8 0 3.8-2.8 6.3-7.7 10.7-.3.3-.7.5-1.1.5Z';
const HEART_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true" class="is-full"><path d="${HEART_PATH}"/></svg>`;
const HEART_EMPTY = `<svg viewBox="0 0 24 24" aria-hidden="true" class="is-empty"><path d="${HEART_PATH}"/></svg>`;

function build(): void {
  if (overlay) return;
  const app = document.getElementById('app') ?? document.body;
  overlay = el('div', 'atrapa');
  overlay.hidden = true;
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', 'Atrapa');

  wrap = el('div', 'atrapa__frame');
  canvas = el('canvas', 'atrapa__canvas');
  ctx2d = canvas.getContext('2d');
  wrap.append(canvas);

  hud = el('div', 'atrapa__hud');
  const stats = el('div', 'atrapa__stats');
  hudScore = el('span', 'atrapa__score', '0');
  hudCombo = el('span', 'atrapa__combo', '');
  hudLives = el('span', 'atrapa__lives');
  hudTime = el('span', 'atrapa__time', '30');
  stats.append(hudScore, hudCombo, hudTime, hudLives);
  const pause = el('button', 'atrapa__pause');
  pause.type = 'button';
  pause.setAttribute('aria-label', 'Pausa');
  pause.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
  pause.addEventListener('click', () => pauseRound());
  hud.append(stats, pause);
  wrap.append(hud);

  timeBar = el('div', 'atrapa__bar');
  const timeFill = el('span', 'atrapa__bar-fill');
  timeBar.append(timeFill);
  wrap.append(timeBar);

  card = el('div', 'atrapa__card');
  wrap.append(card);

  overlay.append(wrap);
  app.append(overlay);

  canvas.addEventListener('pointerdown', (event) => {
    canvas?.setPointerCapture(event.pointerId);
    aimAt(event.clientX);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.buttons === 0 && event.pointerType === 'mouse') aimAt(event.clientX);
    else if (event.buttons > 0) aimAt(event.clientX);
  });

  window.addEventListener('keydown', (event) => onKey(event, true));
  window.addEventListener('keyup', (event) => onKey(event, false));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && uiState === 'playing') pauseRound();
  });
  const ro = new ResizeObserver(() => resizeCanvas());
  ro.observe(wrap);
}

function resizeCanvas(): void {
  if (!canvas || !wrap || !ctx2d) return;
  const rect = wrap.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  cssW = rect.width;
  cssH = rect.height;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (uiState !== 'playing') draw();
}

function aimAt(clientX: number): void {
  if (!canvas || !game) return;
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0) return;
  game.setCatcher((clientX - rect.left) / rect.width);
}

function isMoveKey(key: string): boolean {
  return key === 'arrowleft' || key === 'arrowright' || key === 'a' || key === 'd';
}

function onKey(event: KeyboardEvent, down: boolean): void {
  if (uiState === 'closed') return;
  const key = event.key.toLowerCase();
  if (down && key === 'escape') {
    event.preventDefault();
    if (uiState === 'playing') pauseRound();
    else if (uiState === 'paused') resumeRound();
    else leaveRound();
    return;
  }
  if (!isMoveKey(key)) return;
  event.preventDefault();
  if (down) held.add(key);
  else held.delete(key);
}

function clearHeld(): void {
  held.clear();
}

function setState(next: AtrapaUiState): void {
  uiState = next;
  if (!wrap) return;
  wrap.dataset.state = next;
  if (hud) hud.hidden = next !== 'playing';
  if (timeBar) timeBar.hidden = next !== 'playing';
  if (card) card.hidden = next === 'playing' || next === 'closed';
}

function showCard(className: string, children: HTMLElement[]): void {
  if (!card) return;
  card.replaceChildren();
  card.className = `atrapa__card ${className}`;
  for (const child of children) card.append(child);
}

function button(label: string, className: string, onClick: () => void): HTMLButtonElement {
  const btn = el('button', `atrapa__btn ${className}`, label);
  btn.type = 'button';
  btn.addEventListener('click', onClick);
  return btn;
}

function showIntro(): void {
  setState('intro');
  const remaining = remainingMinigameCoins();
  const title = el('h2', 'atrapa__title', 'Atrapa');
  const lead = el('p', 'atrapa__lead', 'Atrapa frutas y estrellas antes de que toquen el suelo.');
  const list = el('ul', 'atrapa__rules');
  const rules: Array<[string, string]> = [
    ['good', 'Fruta +1 punto'],
    ['gold', 'Estrella +3 puntos'],
    ['bad', 'Mora oscura −1 vida'],
  ];
  for (const [kind, text] of rules) {
    const li = el('li', 'atrapa__rule');
    const dot = el('span', `atrapa__dot atrapa__dot--${kind}`);
    li.append(dot, document.createTextNode(text));
    list.append(li);
  }
  const combo = el(
    'p',
    'atrapa__hint',
    `30 segundos, 3 vidas. Combo ×2 a los 5 aciertos y ×3 a los 10. Monedas = puntos ÷ 4 (hasta 30 al día).`,
  );
  const note = el('p', 'atrapa__note');
  if (remaining <= 0) note.textContent = 'Ya juntaste las 30 monedas de hoy. Aún puedes practicar.';
  else note.textContent = `Hoy puedes ganar hasta ${remaining} monedas jugando.`;
  const actions = el('div', 'atrapa__actions');
  actions.append(button('Jugar', 'is-primary', () => startRound()), button('Salir', 'is-ghost', () => leaveRound()));
  showCard('is-intro', [title, lead, list, combo, note, actions]);
}

function showPause(): void {
  setState('paused');
  const title = el('h2', 'atrapa__title', 'Pausa');
  const text = el('p', 'atrapa__lead', 'Si sales ahora pierdes el puntaje de esta ronda.');
  const actions = el('div', 'atrapa__actions');
  actions.append(button('Reanudar', 'is-primary', () => resumeRound()), button('Salir', 'is-ghost', () => leaveRound()));
  showCard('is-pause', [title, text, actions]);
}

function showOver(score: number, settlement: AtrapaSettlement): void {
  setState('over');
  const title = el('h2', 'atrapa__title', '¡Se acabó!');
  const grid = el('dl', 'atrapa__result');
  const addRow = (label: string, value: string, className = ''): void => {
    const row = el('div', `atrapa__result-row ${className}`.trim());
    row.append(el('dt', '', label), el('dd', '', value));
    grid.append(row);
  };
  addRow('Puntos', String(score));
  addRow('Monedas', settlement.coins > 0 ? `+${settlement.coins}` : '+0', 'is-coins');
  addRow('Récord', String(settlement.best));
  if (settlement.capped) {
    const note = el('p', 'atrapa__note is-capped', 'Llegaste al tope de monedas de hoy por jugar.');
    showCard('is-over', [title, grid, note, buildOverActions()]);
    return;
  }
  const bestNote = settlement.newBest ? el('p', 'atrapa__note is-record', '¡Nuevo récord!') : null;
  const parts: HTMLElement[] = [title, grid];
  if (bestNote) parts.push(bestNote);
  parts.push(buildOverActions());
  showCard('is-over', parts);
}

function buildOverActions(): HTMLElement {
  const actions = el('div', 'atrapa__actions');
  actions.append(button('Otra vez', 'is-primary', () => startRound()), button('Listo', 'is-ghost', () => leaveRound()));
  return actions;
}

function startRound(): void {
  if (!ctx2d) return;
  game = new AtrapaGame();
  lastSettlement = null;
  lastScore = 0;
  pops.length = 0;
  shake = 0;
  flash = 0;
  lastHudKey = '';
  clearHeld();
  setState('playing');
  resizeCanvas();
  syncHud();
  lastTs = performance.now();
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(loop);
}

function pauseRound(): void {
  if (uiState !== 'playing') return;
  cancelAnimationFrame(raf);
  clearHeld();
  showPause();
}

function resumeRound(): void {
  if (uiState !== 'paused' || !game) return;
  setState('playing');
  lastTs = performance.now();
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(loop);
}

function endRound(forcedScore?: number): void {
  if (!game) return;
  cancelAnimationFrame(raf);
  clearHeld();
  const result = game.finish();
  const score = forcedScore === undefined ? result.score : Math.max(0, Math.floor(forcedScore));
  const settlement = settleAtrapa(score);
  lastSettlement = settlement;
  lastScore = score;
  showOver(score, settlement);
  draw();
}

function leaveRound(): void {
  cancelAnimationFrame(raf);
  clearHeld();
  game = null;
  closeAtrapa();
}

function syncHud(): void {
  if (!game || !hudScore || !hudTime || !hudLives || !hudCombo || !timeBar) return;
  const snapshot = game.state();
  const seconds = Math.ceil(snapshot.timeLeftMs / 1000);
  const key = `${snapshot.score}|${snapshot.combo}|${snapshot.multiplier}|${snapshot.lives}|${seconds}`;
  if (key === lastHudKey) return;
  lastHudKey = key;
  hudScore.textContent = String(snapshot.score);
  hudTime.textContent = `${seconds}s`;
  hudCombo.textContent = snapshot.multiplier > 1 ? `×${snapshot.multiplier}` : '';
  hudCombo.className = `atrapa__combo${snapshot.multiplier > 1 ? ` is-x${snapshot.multiplier}` : ''}`;
  hudLives.innerHTML = Array.from({ length: 3 }, (_, index) =>
    index < snapshot.lives ? HEART_SVG : HEART_EMPTY,
  ).join('');
  hudLives.classList.toggle('is-hurt', snapshot.lives <= 1);
  const fill = timeBar.querySelector<HTMLElement>('.atrapa__bar-fill');
  if (fill) {
    fill.style.transform = `scaleX(${Math.max(0, snapshot.timeLeftMs / ROUND_MS)})`;
    fill.classList.toggle('is-low', snapshot.timeLeftMs < 6000);
  }
}

function loop(ts: number): void {
  if (uiState !== 'playing' || !game) return;
  const dt = Math.min(50, Math.max(0, ts - lastTs));
  lastTs = ts;
  if (held.size > 0) {
    let dx = 0;
    if (held.has('arrowleft') || held.has('a')) dx -= 1;
    if (held.has('arrowright') || held.has('d')) dx += 1;
    if (dx !== 0) game.nudge((dx * CATCHER_SPEED * dt) / 1000);
  }
  const before = game.state();
  game.update(dt);
  const after = game.state();
  if (after.lastCatch && after.lastCatch.id !== before.lastCatch?.id) {
    const item = after.items.find((entry) => entry.id === after.lastCatch?.id);
    const gold = after.lastCatch.kind === 'gold';
    pops.push({
      x: item?.x ?? after.catcherX,
      y: CATCHER_Y - 0.06,
      life: 0,
      max: 520,
      color: gold ? '#f2b23a' : '#e8873f',
      text: gold ? `+${3 * after.multiplier}` : `+${after.multiplier}`,
    });
  }
  if (after.lastHit && after.lastHit.id !== before.lastHit?.id) {
    shake = 1;
    flash = 1;
  }
  syncHud();
  draw();
  if (!game.playing) {
    endRound();
    return;
  }
  raf = requestAnimationFrame(loop);
}

function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, outer: number, inner: number, points = 5): void {
  ctx.beginPath();
  for (let index = 0; index < points * 2; index += 1) {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = (Math.PI * index) / points - Math.PI / 2;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawItem(ctx: CanvasRenderingContext2D, item: AtrapaItem, t: number): void {
  const x = item.x * cssW;
  const y = item.y * cssH + Math.sin((t + item.id) * 0.004) * cssH * 0.006;
  const r = Math.max(7, ITEM_RADIUS * cssW);
  ctx.save();
  ctx.translate(x, y);
  if (item.kind === 'gold') {
    const turn = Math.sin(item.spin * 2.2) * 0.35;
    ctx.rotate(turn);
    ctx.shadowColor = 'rgba(242, 178, 58, 0.55)';
    ctx.shadowBlur = r * 0.7;
    star(ctx, 0, 0, r * 1.2, r * 0.52);
    ctx.fillStyle = '#f2b23a';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(1.5, r * 0.1);
    ctx.strokeStyle = '#b97516';
    ctx.stroke();
    star(ctx, -r * 0.15, -r * 0.15, r * 0.45, r * 0.2);
    ctx.fillStyle = 'rgba(255, 248, 214, 0.85)';
    ctx.fill();
  } else if (item.kind === 'bad') {
    ctx.rotate(Math.sin(item.spin * 3) * 0.18);
    ctx.shadowColor = 'rgba(44, 24, 38, 0.35)';
    ctx.shadowBlur = r * 0.4;
    ctx.beginPath();
    for (let index = 0; index < 14; index += 1) {
      const radius = index % 2 === 0 ? r * 1.08 : r * 0.82;
      const angle = (Math.PI * index) / 7 + item.spin * 0.4;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = palette.plum;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(1.5, r * 0.09);
    ctx.strokeStyle = palette.ink;
    ctx.stroke();
    ctx.strokeStyle = palette.paper;
    ctx.lineWidth = Math.max(1.6, r * 0.11);
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const cx = side * r * 0.3;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.14, -r * 0.14);
      ctx.lineTo(cx + r * 0.14, r * 0.14);
      ctx.moveTo(cx + r * 0.14, -r * 0.14);
      ctx.lineTo(cx - r * 0.14, r * 0.14);
      ctx.stroke();
    }
  } else {
    ctx.rotate(Math.sin(item.spin * 1.8) * 0.16);
    ctx.shadowColor = 'rgba(150, 67, 42, 0.3)';
    ctx.shadowBlur = r * 0.45;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = palette.accent;
    ctx.fill();
    ctx.shadowBlur = 0;
    const gradient = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, -r * 0.2, -r * 0.25, r * 1.05);
    gradient.addColorStop(0, 'rgba(255, 236, 210, 0.65)');
    gradient.addColorStop(0.5, 'rgba(255, 210, 170, 0.12)');
    gradient.addColorStop(1, 'rgba(150, 67, 42, 0.18)');
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.09);
    ctx.strokeStyle = palette.accentDeep;
    ctx.stroke();
    ctx.beginPath();
    const leafX = r * 0.28;
    const leafY = -r * 0.92;
    ctx.moveTo(leafX, leafY);
    ctx.quadraticCurveTo(leafX + r * 0.55, leafY - r * 0.38, leafX + r * 0.7, leafY + r * 0.06);
    ctx.quadraticCurveTo(leafX + r * 0.34, leafY + r * 0.14, leafX, leafY);
    ctx.closePath();
    ctx.fillStyle = palette.sage;
    ctx.fill();
    ctx.strokeStyle = palette.plum;
    ctx.lineWidth = Math.max(1, r * 0.06);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCatcher(ctx: CanvasRenderingContext2D): void {
  const cx = (game?.state().catcherX ?? 0.5) * cssW;
  const cy = CATCHER_Y * cssH;
  const half = Math.max(26, CATCHER_HALF * cssW);
  const height = Math.max(22, half * 0.62);
  ctx.save();
  ctx.translate(cx, cy);
  const body = ctx.createLinearGradient(0, 0, 0, height);
  body.addColorStop(0, palette.accentStrong);
  body.addColorStop(1, palette.accentDeep);
  ctx.beginPath();
  ctx.moveTo(-half, 0);
  ctx.lineTo(half, 0);
  ctx.lineTo(half * 0.72, height);
  ctx.quadraticCurveTo(0, height * 1.16, -half * 0.72, height);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, half * 0.06);
  ctx.strokeStyle = palette.ink;
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-half * 1.06, -height * 0.2, half * 2.12, height * 0.38, height * 0.19);
  ctx.fillStyle = palette.accent;
  ctx.fill();
  ctx.strokeStyle = palette.ink;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-half * 0.52, height * 0.35);
  ctx.lineTo(half * 0.52, height * 0.35);
  ctx.strokeStyle = 'rgba(253, 243, 230, 0.22)';
  ctx.lineWidth = Math.max(1.5, half * 0.07);
  ctx.stroke();
  ctx.restore();
}

function draw(): void {
  if (!ctx2d || !canvas) return;
  const ctx = ctx2d;
  ctx.save();
  ctx.clearRect(0, 0, cssW, cssH);
  if (shake > 0) {
    const s = shake * 5;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    shake = Math.max(0, shake - 0.08);
  }
  const snapshot = game?.state();
  const t = performance.now();
  if (snapshot) {
    for (const item of snapshot.items) drawItem(ctx, item, t);
    if (uiState === 'playing' || uiState === 'paused' || uiState === 'over') drawCatcher(ctx);
  }
  for (let index = pops.length - 1; index >= 0; index -= 1) {
    const pop = pops[index];
    if (!pop) continue;
    pop.life += 16;
    if (pop.life >= pop.max) {
      pops.splice(index, 1);
      continue;
    }
    const progress = pop.life / pop.max;
    const x = pop.x * cssW;
    const y = (pop.y - progress * 0.05) * cssH;
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.font = `700 ${Math.max(13, cssW * 0.045)}px "Space Grotesk", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = pop.color;
    ctx.strokeStyle = 'rgba(253, 243, 230, 0.85)';
    ctx.lineWidth = 3;
    ctx.strokeText(pop.text ?? '', x, y);
    ctx.fillText(pop.text ?? '', x, y);
    ctx.restore();
  }
  if (flash > 0) {
    ctx.fillStyle = `rgba(107, 63, 96, ${flash * 0.28})`;
    ctx.fillRect(-12, -12, cssW + 24, cssH + 24);
    flash = Math.max(0, flash - 0.09);
  }
  ctx.restore();
}

export function isAtrapaOpen(): boolean {
  return uiState !== 'closed';
}

export function openAtrapa(): void {
  build();
  if (!overlay) return;
  if (uiState === 'closed') {
    palette = readPalette();
    overlay.hidden = false;
    window.requestAnimationFrame(() => overlay?.classList.add('is-open'));
    showIntro();
  }
}

export function closeAtrapa(): void {
  cancelAnimationFrame(raf);
  clearHeld();
  game = null;
  setState('closed');
  if (!overlay) return;
  overlay.classList.remove('is-open');
  window.setTimeout(() => {
    if (uiState === 'closed' && overlay) overlay.hidden = true;
  }, 180);
}

export function mountAtrapa(): void {
  build();
}

export function devAtrapaOpen(): void {
  openAtrapa();
}

export function devAtrapaStart(): void {
  build();
  if (!overlay) return;
  if (uiState === 'closed') {
    palette = readPalette();
    overlay.hidden = false;
    overlay.classList.add('is-open');
  }
  startRound();
}

export function devAtrapaFinish(score?: number): void {
  if (uiState === 'closed' || uiState === 'over') return;
  if (uiState === 'intro') startRound();
  endRound(score);
}

export function devAtrapaState(): {
  open: boolean;
  state: AtrapaUiState;
  score: number;
  coins: number | null;
  lives: number;
  timeLeftMs: number;
  combo: number;
  catcherX: number;
  items: number;
} | null {
  if (!isAtrapaOpen()) return null;
  const snapshot = game?.state();
  return {
    open: true,
    state: uiState,
    score: snapshot?.score ?? lastScore,
    coins: lastSettlement ? lastSettlement.coins : null,
    lives: snapshot?.lives ?? 0,
    timeLeftMs: snapshot?.timeLeftMs ?? 0,
    combo: snapshot?.combo ?? 0,
    catcherX: snapshot?.catcherX ?? 0.5,
    items: snapshot?.items.length ?? 0,
  };
}
