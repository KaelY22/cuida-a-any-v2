import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';

const URL = process.argv[2] ?? 'http://localhost:4173/';
const OUT = process.env.SMOKE_OUT ?? '/tmp/opencode/cuida-smoke';
const CHROME =
  process.env.CHROME_BIN ??
  ['ungoogled-chromium', 'chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable']
    .map((bin) => {
      try {
        return execSync(`command -v ${bin}`, { shell: '/bin/sh', encoding: 'utf8' }).trim();
      } catch {
        return '';
      }
    })
    .find(Boolean);

if (!CHROME) {
  console.error('No se encontró un navegador Chromium. Define CHROME_BIN.');
  process.exit(1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const log = (message) => console.log(`• ${message}`);
const failures = [];
const check = (label, condition, detail = '') => {
  if (condition) {
    console.log(`  ok  ${label}`);
  } else {
    console.log(`FAIL  ${label}${detail ? ` — ${detail}` : ''}`);
    failures.push(label);
  }
};

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function getPageTarget(port) {
  for (let i = 0; i < 150; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await res.json();
      const page = list.find((target) => target.type === 'page');
      if (page) return page;
    } catch {}
    await sleep(100);
  }
  throw new Error('No se encontró la pestaña de Chromium');
}

class Cdp {
  constructor(ws, proc) {
    this.ws = ws;
    this.proc = proc;
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
    this.errors = [];
    this.logs = [];
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method && this.handlers.has(msg.method)) {
        for (const fn of this.handlers.get(msg.method)) fn(msg.params);
      }
    });
  }

  on(method, fn) {
    if (!this.handlers.has(method)) this.handlers.set(method, []);
    this.handlers.get(method).push(fn);
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`eval failed: ${res.exceptionDetails.exception?.description || res.exceptionDetails.text}`);
    }
    return res.result.value;
  }

  async waitFor(expression, timeout = 30000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      try {
        if (await this.eval(expression)) return true;
      } catch {}
      await sleep(120);
    }
    return false;
  }

  async frames(count = 20) {
    await this.eval(
      `new Promise((r) => { let i = ${count}; const tick = () => (--i <= 0 ? r(true) : requestAnimationFrame(tick)); requestAnimationFrame(tick); })`,
    );
  }

  async shot(name) {
    const res = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, name), Buffer.from(res.data, 'base64'));
  }

  async move(x, y) {
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await sleep(80);
  }

  async click(x, y) {
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await sleep(40);
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    await sleep(120);
  }

  async press(x, y) {
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await sleep(40);
  }

  async moveTo(x, y, steps = 10) {
    for (let i = 1; i <= steps; i++) {
      await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'left', buttons: 1 });
      await sleep(20);
    }
  }

  async dragPath(from, to, steps = 12) {
    await this.press(from.x, from.y);
    const stepsX = [];
    for (let i = 1; i <= steps; i++) {
      stepsX.push({ x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps });
    }
    for (const point of stepsX) {
      await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x, y: point.y, button: 'left', buttons: 1 });
      await sleep(20);
    }
  }

  async release(x, y) {
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    await sleep(120);
  }

  async touchDrag(from, to, steps = 10) {
    await this.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from.x, y: from.y }] });
    for (let i = 1; i <= steps; i++) {
      const x = from.x + ((to.x - from.x) * i) / steps;
      const y = from.y + ((to.y - from.y) * i) / steps;
      await this.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
      await sleep(25);
    }
    await this.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(120);
  }

  async setViewport(width, height, mobile = false) {
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    await this.send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 });
    await sleep(500);
    await this.frames(15);
  }

  close() {
    try {
      this.ws.close();
    } catch {}
    try {
      process.kill(-this.proc.pid, 'SIGKILL');
    } catch {
      try {
        this.proc.kill('SIGKILL');
      } catch {}
    }
  }
}

async function launch({ width = 1366, height = 625 } = {}) {
  const port = await freePort();
  const profile = `/tmp/opencode/smoke-profile-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const proc = spawn(
    CHROME,
    [
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`,
      '--headless=new',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu-sandbox',
      '--disable-extensions',
      '--hide-scrollbars',
      '--mute-audio',
      '--enable-unsafe-swiftshader',
      '--use-angle=swiftshader',
      '--autoplay-policy=user-gesture-required',
      `--window-size=${width},${height}`,
      'about:blank',
    ],
    { stdio: 'ignore', detached: true },
  );
  const target = await getPageTarget(port);
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve);
    ws.addEventListener('error', reject);
  });
  const cdp = new Cdp(ws, proc);
  cdp.port = port;
  cdp.on('Runtime.consoleAPICalled', (p) => {
    const text = p.args.map((a) => a.value ?? a.description ?? '').join(' ');
    if (p.type === 'error') cdp.errors.push(text);
    cdp.logs.push(`[${p.type}] ${text}`);
  });
  cdp.on('Runtime.exceptionThrown', (p) => {
    cdp.errors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'exception');
  });
  cdp.on('Log.entryAdded', (p) => {
    if (p.entry.level === 'error') cdp.errors.push(`[log] ${p.entry.text}`);
  });
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: URL });
  return cdp;
}

function expectedScroll(viewportWidth, viewportHeight, floorY) {
  const zoom = Math.max(viewportWidth / 2560, viewportHeight / 1440);
  const halfH = viewportHeight / (2 * zoom);
  const center = Math.min(Math.max(floorY + 28 - halfH, halfH), 1440 - halfH);
  return center - viewportHeight / 2;
}

async function keyDispatch(cdp, key) {
  await cdp.eval(`window.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(key)}, bubbles: true }))`);
}

async function waitRoom(cdp, room, floorY, viewport) {
  const target = expectedScroll(viewport.width, viewport.height, floorY);
  await cdp.waitFor(
    `(() => {
      const cam = window.dev?.camera?.();
      return !!cam && Math.abs(cam.scrollY - ${target}) < 1.5 && !document.documentElement.classList.contains('is-transitioning');
    })()`,
    20000,
  );
  await cdp.frames(25);
}

async function openHudItem(cdp, label) {
  await cdp.eval(`document.querySelector('.hud__fab').click()`);
  await sleep(260);
  const clicked = await cdp.eval(`(() => {
    const button = [...document.querySelectorAll('.hud__item')].find((b) => b.textContent.trim() === ${JSON.stringify(label)});
    if (!button) return false;
    button.click();
    return true;
  })()`);
  await sleep(450);
  return clicked;
}

const main = async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const cdp = await launch();
  try {
    log(`abriendo ${URL}`);
    const booted = await cdp.waitFor(
      `!!document.querySelector('canvas') && !document.getElementById('loader')`,
      120000,
    );
    check('el juego carga y el loader desaparece', booted);
    await cdp.frames(15);

    const onboardingVisible = await cdp.eval(`!!document.querySelector('.onboarding')`);
    check('onboarding visible en partida nueva', onboardingVisible);
    if (onboardingVisible) await cdp.shot('01-onboarding.png');
    for (let i = 0; i < 3; i++) {
      await cdp.eval(`document.querySelector('.onboarding__next')?.click()`);
      await sleep(140);
    }
    await sleep(500);
    check('onboarding se cierra al terminar', await cdp.eval(`!document.querySelector('.onboarding')`));
    const saveRaw = await cdp.eval(`localStorage.getItem('any2_save')`);
    const save = saveRaw ? JSON.parse(saveRaw) : null;
    check('save v6 con onboarded=true', !!save && save.v === 6 && save.onboarded === true && save.coins === 0, saveRaw?.slice(0, 80));

    const isProd = (await cdp.eval(`typeof window.dev`)) === 'undefined';
    log(`modo ${isProd ? 'producción' : 'desarrollo'}`);
    if (isProd) {
      check('window.dev oculto en producción', await cdp.eval(`typeof window.dev === 'undefined'`));
      check('panel de debug oculto', await cdp.eval(`(() => { const d = document.querySelector('.debug'); return !d || d.hidden; })()`));
      await keyDispatch(cdp, '`');
      await sleep(200);
      check('backquote solo no abre debug en producción', await cdp.eval(`typeof window.dev === 'undefined'`));
      await cdp.eval(
        `window.dispatchEvent(new KeyboardEvent('keydown', { key: '\`', code: 'Backquote', ctrlKey: true, altKey: true, shiftKey: true, bubbles: true }))`,
      );
      await sleep(250);
      check('combo Ctrl+Alt+Shift+Backquote desbloquea debug', await cdp.eval(`typeof window.dev === 'object'`));
    }
    check('API de dev disponible', await cdp.eval(`typeof window.dev === 'object'`));
    await cdp.eval(`(() => { const d = document.querySelector('.debug'); if (d) d.hidden = true; })()`);

    const viewport = { width: 1366, height: 625 };
    await cdp.frames(20);
    await cdp.shot('02-sala.png');

    if (isProd) {
      const manifest = await cdp.eval(`(async () => {
        const link = document.querySelector('link[rel=manifest]');
        if (!link) return { ok: false };
        const res = await fetch(link.href);
        const json = await res.json();
        return { ok: res.ok, name: json.name, icons: json.icons.length };
      })()`);
      check('manifest PWA enlazado y válido', manifest.ok && manifest.name === 'Cuida a Any' && manifest.icons >= 3, JSON.stringify(manifest));
      const sw = await cdp.eval(`(async () => {
        if (!('serviceWorker' in navigator)) return { supported: false };
        const reg = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((resolve) => setTimeout(() => resolve(null), 12000)),
        ]);
        return { supported: true, active: !!reg?.active, scope: reg?.scope ?? '' };
      })()`);
      check('service worker registrado y activo', sw.supported && sw.active, JSON.stringify(sw));
    }

    const anyPoint = await cdp.eval(`window.dev.screen(1280, 1120)`);
    await cdp.move(anyPoint.x, anyPoint.y);
    check('cursor pointer sobre Any en sala', (await cdp.eval(`document.querySelector('canvas').style.cursor`)) === 'pointer');

    const beforePan = await cdp.eval(`window.dev.camera()`);
    const panFrom = await cdp.eval(`window.dev.screen(420, 430)`);
    await cdp.dragPath(panFrom, { x: panFrom.x + 60, y: panFrom.y + 130 }, 10);
    await cdp.release(panFrom.x + 60, panFrom.y + 130);
    await sleep(600);
    const afterPan = await cdp.eval(`window.dev.camera()`);
    check(
      'arrastrar el fondo en desktop no mueve la cámara en Y',
      Math.abs(afterPan.scrollY - beforePan.scrollY) < 1 && Math.abs(afterPan.scrollX - beforePan.scrollX) < 1,
      `${JSON.stringify(beforePan)} → ${JSON.stringify(afterPan)}`,
    );

    log('cocina');
    await cdp.eval(`window.dev.room('cocina')`);
    await waitRoom(cdp, 'cocina', 1298, viewport);
    const fridge = await cdp.eval(`window.dev.screen(1760, 710)`);
    await cdp.move(fridge.x, fridge.y);
    check('cursor pointer sobre la nevera', (await cdp.eval(`document.querySelector('canvas').style.cursor`)) === 'pointer');
    const platePoint = await cdp.eval(`window.dev.screen(1280, 1135)`);
    await cdp.move(platePoint.x, platePoint.y);
    check('cursor pointer sobre la comida', (await cdp.eval(`document.querySelector('canvas').style.cursor`)) === 'pointer');
    const emptyPoint = await cdp.eval(`window.dev.screen(400, 250)`);
    await cdp.move(emptyPoint.x, emptyPoint.y);
    check('cursor normal sobre zona vacía', (await cdp.eval(`document.querySelector('canvas').style.cursor`)) === '');
    await cdp.shot('03-cocina.png');

    await keyDispatch(cdp, 'r');
    await cdp.waitFor(`(() => { const s = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false); return s?.querySelector('.sheet__title')?.textContent === 'Refri'; })()`, 5000);
    const pantryInfo = await cdp.eval(`(() => {
      const s = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false);
      const buttons = [...s.querySelectorAll('.food')];
      return { open: !!s, count: buttons.length, first: buttons[0]?.dataset.id ?? buttons[0]?.textContent ?? '' };
    })()`);
    check('la nevera abre con alimentos', pantryInfo.open && pantryInfo.count > 0, JSON.stringify(pantryInfo));
    const picked = await cdp.eval(`(() => {
      const s = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false);
      const button = s.querySelector('.food');
      button.click();
      return button.dataset.id ?? null;
    })()`);
    await sleep(400);
    check('elegir comida la pone en el plato', (await cdp.eval(`window.dev.plate()`)) !== null);

    await keyDispatch(cdp, 'r');
    await sleep(350);
    await cdp.eval(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
    await sleep(350);
    check('Escape cierra la nevera', await cdp.eval(`![...document.querySelectorAll('.sheet')].some((x) => x.hidden === false)`));

    await cdp.eval(`window.dev.set('hambre', 40)`);
    await cdp.frames(5);
    const foodPoint = await cdp.eval(`window.dev.screen(1280, 1135)`);
    const mouthPoint = await cdp.eval(`window.dev.screen(1280, ${1298 - 640 * 0.62})`);
    await cdp.dragPath(foodPoint, mouthPoint, 14);
    await cdp.release(mouthPoint.x, mouthPoint.y);
    await sleep(700);
    const fed = await cdp.eval(`window.dev.stats().hambre`);
    check('arrastrar comida a la boca alimenta a Any', fed > 40, `hambre=${fed}`);
    await sleep(2200);

    log('habitación');
    await cdp.eval(`window.dev.room('habitacion')`);
    await waitRoom(cdp, 'habitacion', 1290, viewport);
    const wardrobe = await cdp.eval(`window.dev.screen(830, 680)`);
    await cdp.move(wardrobe.x, wardrobe.y);
    check('cursor pointer sobre el armario', (await cdp.eval(`document.querySelector('canvas').style.cursor`)) === 'pointer');
    await cdp.click(wardrobe.x, wardrobe.y);
    await sleep(400);
    check('el armario abre su hoja', await cdp.eval(`[...document.querySelectorAll('.sheet')].some((x) => x.hidden === false && x.querySelector('.sheet__title')?.textContent === 'Armario')`));
    await cdp.eval(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
    await sleep(350);
    const bed = await cdp.eval(`window.dev.screen(1900, 875)`);
    await cdp.move(bed.x, bed.y);
    check('cursor pointer sobre la cama', (await cdp.eval(`document.querySelector('canvas').style.cursor`)) === 'pointer');
    await cdp.shot('04-habitacion.png');

    log('baño');
    await cdp.eval(`window.dev.room('bano')`);
    await waitRoom(cdp, 'bano', 1290, viewport);
    const soap = await cdp.eval(`window.dev.screen(1035, 1222)`);
    const shower = await cdp.eval(`window.dev.screen(1530, 1178)`);
    await cdp.move(soap.x, soap.y);
    check('cursor pointer sobre el jabón', (await cdp.eval(`document.querySelector('canvas').style.cursor`)) === 'pointer');
    await cdp.move(shower.x, shower.y);
    check('cursor pointer sobre la regadera', (await cdp.eval(`document.querySelector('canvas').style.cursor`)) === 'pointer');
    await cdp.eval(`window.dev.set('limpieza', 40)`);
    await cdp.click(soap.x, soap.y);
    await sleep(450);
    const afterTap = await cdp.eval(`({ bubbles: window.dev.bubbles(), limpieza: window.dev.stats().limpieza })`);
    check('tocar el jabón no llena de burbujas', afterTap.bubbles === 0 && Math.abs(afterTap.limpieza - 40) < 0.5, JSON.stringify(afterTap));

    const anyBath = await cdp.eval(`window.dev.screen(1280, 1080)`);
    await cdp.dragPath(soap, anyBath, 10);
    await sleep(800);
    const duringSoap = await cdp.eval(`window.dev.bubbles()`);
    await cdp.release(anyBath.x, anyBath.y);
    check('arrastrar el jabón sobre Any crea burbujas', duringSoap >= 3, `bubbles=${duringSoap}`);
    await cdp.shot('05-bano-jabon.png');
    await cdp.dragPath(shower, anyBath, 10);
    await sleep(1400);
    const duringShower = await cdp.eval(`({ bubbles: window.dev.bubbles(), limpieza: window.dev.stats().limpieza })`);
    await cdp.release(anyBath.x, anyBath.y);
    check('la regadera sobre Any baja burbujas y sube limpieza', duringShower.bubbles < duringSoap && duringShower.limpieza > 40, JSON.stringify(duringShower));
    await cdp.shot('06-bano-regadera.png');

    log('economía');
    const hudVisible = await cdp.eval(`(() => {
      const fab = document.querySelector('.hud__fab');
      if (!fab) return null;
      const rect = fab.getBoundingClientRect();
      return { text: fab.textContent.trim(), left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
    })()`);
    check(
      'HUD de monedas abajo a la izquierda',
      !!hudVisible && hudVisible.left >= 0 && hudVisible.right < 300 && hudVisible.bottom <= 625 && hudVisible.top > 480,
      JSON.stringify(hudVisible),
    );
    await cdp.eval(`document.querySelector('.hud__fab').click()`);
    await sleep(320);
    const hudMenu = await cdp.eval(`(() => {
      const root = document.querySelector('.hud');
      const items = [...root.querySelectorAll('.hud__item')].map((b) => b.textContent.trim());
      const rect = root.querySelector('.hud__menu').getBoundingClientRect();
      return { open: root.classList.contains('is-open'), items, rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom } };
    })()`);
    check(
      'el HUD se expande con Tienda, Jugar y Misiones',
      hudMenu.open && hudMenu.items.join('|') === 'Tienda|Jugar|Misiones' && hudMenu.rect.left >= 0 && hudMenu.rect.top >= 0,
      JSON.stringify(hudMenu),
    );
    await cdp.shot('econ-hud-menu.png');
    await cdp.eval(`document.querySelector('.hud__fab').click()`);
    await sleep(280);

    await openHudItem(cdp, 'Jugar');
    const atrapaIntro = await cdp.eval(`(() => {
      const root = document.querySelector('.atrapa');
      const frame = root?.querySelector('.atrapa__frame');
      if (!frame) return null;
      const rect = frame.getBoundingClientRect();
      return { open: root.classList.contains('is-open') && !root.hidden, state: frame.dataset.state, title: root.querySelector('.atrapa__title')?.textContent ?? '', rect: { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom } };
    })()`);
    check(
      'Jugar abre Atrapa en su pantalla de inicio',
      !!atrapaIntro && atrapaIntro.open && atrapaIntro.state === 'intro' && atrapaIntro.title === 'Atrapa',
      JSON.stringify(atrapaIntro),
    );
    check(
      'el marco de Atrapa cabe en 1366×625',
      !!atrapaIntro && atrapaIntro.rect.left >= 0 && atrapaIntro.rect.right <= 1366 && atrapaIntro.rect.top >= 0 && atrapaIntro.rect.bottom <= 625,
      JSON.stringify(atrapaIntro?.rect),
    );
    await cdp.shot('econ-atrapa-intro.png');

    await cdp.eval(`document.querySelector('.atrapa__btn.is-primary').click()`);
    await sleep(700);
    const playing = await cdp.eval(`(() => {
      const st = window.dev.atrapa.state();
      const card = document.querySelector('.atrapa__card');
      const hud = document.querySelector('.atrapa__hud');
      const canvas = document.querySelector('.atrapa__canvas').getBoundingClientRect();
      return { state: st?.state, timeLeft: st?.timeLeftMs, cardHidden: card.hidden, hudHidden: hud.hidden, canvas: { w: canvas.width, h: canvas.height } };
    })()`);
    check(
      'Jugar inicia la ronda de 30 s',
      playing.state === 'playing' && playing.timeLeft < 30000 && playing.timeLeft > 28000 && playing.cardHidden && !playing.hudHidden && playing.canvas.w > 100 && playing.canvas.h > 100,
      JSON.stringify(playing),
    );
    const canvasRect = await cdp.eval(`(() => { const r = document.querySelector('.atrapa__canvas').getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; })()`);
    await cdp.eval(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))`);
    let afterKey = 0.5;
    for (let attempt = 0; attempt < 12; attempt += 1) {
      await sleep(150);
      afterKey = await cdp.eval(`window.dev.atrapa.state().catcherX`);
      if (afterKey > 0.52) break;
    }
    await cdp.eval(`window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowRight', bubbles: true }))`);
    check('el teclado mueve la canasta', afterKey > 0.52, `catcherX=${afterKey}`);
    await cdp.move(Math.round(canvasRect.left + canvasRect.width * 0.22), Math.round(canvasRect.top + canvasRect.height * 0.5));
    await sleep(220);
    const afterPointer = await cdp.eval(`window.dev.atrapa.state().catcherX`);
    check('el puntero mueve la canasta', Math.abs(afterPointer - 0.22) < 0.07, `catcherX=${afterPointer}`);

    await keyDispatch(cdp, 'Escape');
    await sleep(380);
    const paused = await cdp.eval(`(() => ({ state: window.dev.atrapa.state().state, title: document.querySelector('.atrapa__title')?.textContent ?? '', cardHidden: document.querySelector('.atrapa__card').hidden, timeLeft: window.dev.atrapa.state().timeLeftMs }))()`);
    check('Escape pausa la ronda', paused.state === 'paused' && paused.title === 'Pausa' && !paused.cardHidden, JSON.stringify(paused));
    await sleep(350);
    check('el tiempo no corre en pausa', (await cdp.eval(`window.dev.atrapa.state().timeLeftMs`)) === paused.timeLeft);
    await keyDispatch(cdp, 'Escape');
    await sleep(380);
    check('Escape reanuda la ronda', await cdp.eval(`window.dev.atrapa.state().state === 'playing'`));

    const coinsBeforeRound = await cdp.eval(`window.dev.coins()`);
    await cdp.eval(`window.dev.atrapa.finish(20)`);
    await sleep(500);
    const firstOver = await cdp.eval(`(() => {
      const st = window.dev.atrapa.state();
      const rows = [...document.querySelectorAll('.atrapa__result-row')].map((r) => r.textContent.replace(/\\s+/g, ' ').trim());
      return { state: st.state, coins: st.coins, rows, balance: document.querySelector('.hud__balance').textContent, title: document.querySelector('.atrapa__title')?.textContent ?? '', total: window.dev.coins() };
    })()`);
    check(
      'fin de ronda paga puntos ÷ 4 y actualiza el HUD',
      firstOver.state === 'over' && firstOver.coins === 5 && firstOver.total === coinsBeforeRound + 5 && firstOver.balance === String(firstOver.total) && firstOver.title === '¡Se acabó!' && firstOver.rows.some((r) => r.includes('Puntos') && r.includes('20')) && firstOver.rows.some((r) => r.includes('Monedas') && r.includes('+5')),
      JSON.stringify({ ...firstOver, coinsBeforeRound }),
    );
    await cdp.shot('econ-atrapa-over.png');
    await sleep(600);
    check('las monedas quedan en el save', (await cdp.eval(`JSON.parse(localStorage.getItem('any2_save')).coins`)) === firstOver.total);
    await cdp.eval(`[...document.querySelectorAll('.atrapa__btn')].find((b) => b.textContent === 'Listo').click()`);
    await sleep(500);
    check('Listo cierra Atrapa', await cdp.eval(`!window.dev.atrapa.isOpen() && !document.querySelector('.atrapa').classList.contains('is-open')`));

    log('tienda');
    await openHudItem(cdp, 'Tienda');
    const shopInfo = await cdp.eval(`(() => {
      const sheet = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false);
      if (!sheet) return null;
      const tabs = [...sheet.querySelectorAll('.shop-tab')].map((t) => t.textContent.trim());
      const items = [...sheet.querySelectorAll('.shop-item')].map((i) => ({ name: i.querySelector('.shop-item__name').textContent, btn: i.querySelector('.shop-item__btn').textContent, price: i.querySelector('.shop-item__price')?.textContent.trim() ?? '' }));
      return { title: sheet.querySelector('.sheet__title')?.textContent, tabs, items, wallet: sheet.querySelector('.shop__wallet')?.textContent.trim() ?? '' };
    })()`);
    check(
      'Tienda lista 6 categorías con los temas',
      !!shopInfo && shopInfo.title === 'Tienda' && shopInfo.tabs.length === 6 && shopInfo.items.length === 2 && shopInfo.items[1].name === 'Rincón lavanda' && shopInfo.items[1].btn.startsWith('Comprar'),
      JSON.stringify(shopInfo),
    );
    await cdp.shot('econ-tienda.png');

    const shortBuy = await cdp.eval(`(() => {
      const sheet = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false);
      const row = [...sheet.querySelectorAll('.shop-item')].find((i) => i.querySelector('.shop-item__name').textContent === 'Rincón lavanda');
      const before = window.dev.coins();
      row.querySelector('.shop-item__btn').click();
      return { before, owned: JSON.parse(localStorage.getItem('any2_save')).owned };
    })()`);
    await sleep(320);
    const shortToast = await cdp.eval(`document.querySelector('.toast')?.textContent ?? ''`);
    check('sin monedas suficientes no se puede comprar', shortBuy.before < 120 && shortBuy.owned.length === 0 && shortToast.includes('Te faltan'), `${JSON.stringify(shortBuy)} toast=${shortToast}`);

    await cdp.eval(`window.dev.grant(200)`);
    await sleep(400);
    const buyResult = await cdp.eval(`(() => {
      const sheet = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false);
      const row = [...sheet.querySelectorAll('.shop-item')].find((i) => i.querySelector('.shop-item__name').textContent === 'Rincón lavanda');
      const before = window.dev.coins();
      row.querySelector('.shop-item__btn').click();
      return { before, after: window.dev.coins() };
    })()`);
    await sleep(1400);
    const afterBuy = await cdp.eval(`(() => {
      const sheet = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false);
      const row = [...sheet.querySelectorAll('.shop-item')].find((i) => i.querySelector('.shop-item__name').textContent === 'Rincón lavanda');
      return { owned: JSON.parse(localStorage.getItem('any2_save')).owned, btn: row.querySelector('.shop-item__btn').textContent, achievements: window.dev.achievements().unlocked };
    })()`);
    check(
      'comprar el tema cobra 120 (Compradora devuelve 10) y lo registra',
      buyResult.before - buyResult.after === 110 && afterBuy.owned.includes('tema-lavanda') && afterBuy.btn === 'Equipar' && afterBuy.achievements.includes('compradora'),
      `${JSON.stringify(buyResult)} ${JSON.stringify(afterBuy)}`,
    );

    await cdp.eval(`(() => {
      const sheet = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false);
      const row = [...sheet.querySelectorAll('.shop-item')].find((i) => i.querySelector('.shop-item__name').textContent === 'Rincón lavanda');
      row.querySelector('.shop-item__btn').click();
    })()`);
    await sleep(550);
    const equipped = await cdp.eval(`(() => {
      const sheet = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false);
      const row = [...sheet.querySelectorAll('.shop-item')].find((i) => i.querySelector('.shop-item__name').textContent === 'Rincón lavanda');
      const base = [...sheet.querySelectorAll('.shop-item')].find((i) => i.querySelector('.shop-item__name').textContent === 'Luz de tarde');
      return { theme: window.dev.theme(), btn: row.querySelector('.shop-item__btn').textContent, disabled: row.querySelector('.shop-item__btn').disabled, baseBtn: base.querySelector('.shop-item__btn').textContent, background: JSON.parse(localStorage.getItem('any2_save')).background };
    })()`);
    check(
      'equipar lavanda lo aplica, lo guarda y habilita el tema base',
      equipped.theme === 'lavanda' && equipped.btn === 'Equipado' && equipped.disabled && equipped.baseBtn === 'Equipar' && equipped.background === 'lavanda',
      JSON.stringify(equipped),
    );
    await keyDispatch(cdp, 'Escape');
    await sleep(800);
    await cdp.frames(12);
    await cdp.shot('econ-lavanda-sala.png');

    log('tope diario de Atrapa');
    await cdp.eval(`window.dev.atrapa.open()`);
    await sleep(350);
    await cdp.eval(`window.dev.atrapa.start()`);
    await sleep(450);
    await cdp.eval(`window.dev.atrapa.finish(140)`);
    await sleep(500);
    const cappedOver = await cdp.eval(`(() => {
      const st = window.dev.atrapa.state();
      const note = document.querySelector('.atrapa__note.is-capped');
      return { state: st.state, coins: st.coins, daily: window.dev.daily().minigameCoins, note: note?.textContent ?? '', achievements: window.dev.achievements().unlocked };
    })()`);
    check(
      'Atrapa respeta el tope de 30 monedas al día',
      cappedOver.state === 'over' && cappedOver.coins === 25 && cappedOver.daily === 30 && cappedOver.note.includes('tope'),
      JSON.stringify(cappedOver),
    );
    check('Puntería se desbloquea con 140 puntos', cappedOver.achievements.includes('punteria'));
    await cdp.shot('econ-atrapa-capped.png');
    await cdp.eval(`window.dev.atrapa.start()`);
    await sleep(450);
    await cdp.eval(`window.dev.atrapa.finish(40)`);
    await sleep(480);
    const emptyOver = await cdp.eval(`({ ...window.dev.atrapa.state(), daily: window.dev.daily().minigameCoins })`);
    check('con el tope lleno ya no paga más monedas', emptyOver.state === 'over' && emptyOver.coins === 0 && emptyOver.daily === 30, JSON.stringify(emptyOver));
    await cdp.eval(`window.dev.atrapa.close()`);
    await sleep(380);

    log('misiones y logros');
    await openHudItem(cdp, 'Misiones');
    const missionsView = await cdp.eval(`(() => {
      const sheet = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false);
      if (!sheet) return null;
      return {
        title: sheet.querySelector('.sheet__title')?.textContent,
        missions: [...sheet.querySelectorAll('.mission')].map((m) => ({ title: m.querySelector('.mission__title').textContent, count: m.querySelector('.mission__count').textContent, btn: m.querySelector('.mission__claim').textContent })),
        achievements: [...sheet.querySelectorAll('.achievement')].map((a) => ({ name: a.querySelector('.achievement__name').textContent, unlocked: a.classList.contains('is-unlocked') })),
        streak: sheet.querySelector('.streak__title')?.textContent ?? '',
      };
    })()`);
    check(
      'Misiones muestra racha, 3 misiones y 8 logros',
      !!missionsView && missionsView.title === 'Misiones y logros' && missionsView.missions.length === 3 && missionsView.achievements.length === 8 && missionsView.streak.includes('Racha de'),
      JSON.stringify(missionsView),
    );
    check(
      'Puntería y Compradora aparecen desbloqueados',
      missionsView.achievements.filter((a) => ['Puntería', 'Compradora'].includes(a.name)).every((a) => a.unlocked),
      JSON.stringify(missionsView.achievements),
    );

    const missionPlan = await cdp.eval(`(() => {
      const daily = window.dev.daily();
      const mission = daily.missions.filter((m) => !m.claimed && m.action !== 'bath').sort((a, b) => a.target - b.target)[0];
      if (!mission) return { ok: false };
      const progress = () => {
        const fresh = window.dev.daily();
        return fresh.missions.find((m) => m.id === mission.id)?.progress ?? 0;
      };
      if (mission.action === 'feed') {
        const foods = window.dev.foods();
        let guard = 0;
        while (progress() < mission.target && guard < 200) {
          window.dev.set('hambre', 20);
          window.dev.set('sed', 20);
          window.dev.set('salud', 50);
          window.dev.eat(foods[guard % foods.length]);
          guard += 1;
        }
      } else if (mission.action === 'pet') {
        window.dev.pet(mission.target);
      } else {
        let guard = 0;
        while (progress() < mission.target && guard < 20) {
          window.dev.sleep(false);
          window.dev.sleep(true);
          guard += 1;
        }
      }
      return { ok: true, id: mission.id, action: mission.action, progress: progress(), target: mission.target };
    })()`);
    await sleep(500);
    const ready = await cdp.eval(`(() => {
      const sheet = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false);
      const button = sheet?.querySelector('.mission.is-ready .mission__claim');
      if (!button) return null;
      const row = button.closest('.mission');
      const before = window.dev.coins();
      button.click();
      return { id: row.dataset.missionId ?? '', before };
    })()`);
    await sleep(550);
    const claimed = await cdp.eval(`(() => {
      const sheet = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false);
      const rows = [...sheet.querySelectorAll('.mission')].map((m) => ({ id: m.dataset.missionId, claimed: m.classList.contains('is-claimed'), btn: m.querySelector('.mission__claim').textContent }));
      return { rows, coins: window.dev.coins(), toasts: [...document.querySelectorAll('.toast')].map((t) => t.textContent) };
    })()`);
    check(
      'completar la misión la deja lista para reclamar',
      missionPlan.ok && missionPlan.progress >= missionPlan.target,
      JSON.stringify(missionPlan),
    );
    check(
      'reclamar una misión paga, la marca reclamada y muestra toast',
      !!ready && claimed.rows.some((r) => r.claimed && r.btn === 'Reclamada') && claimed.coins > ready.before && claimed.toasts.some((t) => t.includes('+')),
      `${JSON.stringify(ready)} → ${JSON.stringify(claimed)}`,
    );
    await sleep(1400);
    check(
      'la misión reclamada persiste en el save',
      await cdp.eval(`(() => { const save = JSON.parse(localStorage.getItem('any2_save')); return !!save.daily.missions[${JSON.stringify(ready?.id ?? '')}]?.claimed; })()`),
    );
    await cdp.shot('econ-misiones.png');
    await keyDispatch(cdp, 'Escape');
    await sleep(350);

    log('ajustes');
    await cdp.eval(`document.querySelector('.settings-fab').click()`);
    await sleep(400);
    check('ajustes abre', await cdp.eval(`[...document.querySelectorAll('.sheet')].some((x) => x.hidden === false && x.querySelector('.sheet__title')?.textContent === 'Configuración')`));
    check(
      'ajustes ya no muestra la sección Background',
      await cdp.eval(`(() => { const s = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false); return s.querySelectorAll('.settings-item').length === 0 && s.querySelectorAll('.backgrounds').length === 0 && [...s.querySelectorAll('.settings-section__title')].map((h) => h.textContent).join('|') === 'Sonido|Datos'; })()`),
    );
    await cdp.eval(`(() => {
      const s = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false);
      s.querySelector('.settings-toggle__input').click();
      const r = s.querySelector('.settings-range__slider');
      r.focus();
      r.value = '30';
      r.dispatchEvent(new Event('input', { bubbles: true }));
      s.querySelector('.settings-button').click();
    })()`);
    await sleep(300);
    const exportStatus = await cdp.eval(`(() => {
      const s = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false);
      return s.querySelector('.settings-status')?.textContent ?? '';
    })()`);
    check('exportar partida muestra confirmación', exportStatus.includes('exportada'), exportStatus);
    await cdp.eval(`(() => {
      const s = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false);
      const input = s.querySelector('.settings-file');
      const dt = new DataTransfer();
      dt.items.add(new File(['no es json'], 'bad.json', { type: 'application/json' }));
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await sleep(500);
    const importStatus = await cdp.eval(`(() => {
      const s = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false);
      const el = s.querySelector('.settings-status');
      return { text: el?.textContent ?? '', error: el?.classList.contains('is-error') ?? false };
    })()`);
    check('importar archivo inválido muestra error', importStatus.error && importStatus.text.length > 0, JSON.stringify(importStatus));
    await cdp.shot('07-ajustes.png');
    await sleep(1400);
    const settingsSaved = await cdp.eval(`JSON.parse(localStorage.getItem('any2_save')).settings`);
    check('sonido se guarda en el save', settingsSaved.muted === true && Math.abs(settingsSaved.volume - 0.3) < 0.001, JSON.stringify(settingsSaved));
    await cdp.eval(`(() => {
      const s = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false);
      if (!s) return;
      s.querySelector('.settings-toggle__input')?.click();
      const r = s.querySelector('.settings-range__slider');
      if (r) { r.focus(); r.value = '80'; r.dispatchEvent(new Event('input', { bubbles: true })); }
    })()`);
    await sleep(1400);
    await cdp.eval(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
    await sleep(300);

    log('laptop ancha 1920×800');
    await cdp.eval(`window.dev.room('cocina')`);
    await cdp.setViewport(1920, 800);
    await cdp.waitFor(`Math.abs(window.dev.camera().scrollY - ${expectedScroll(1920, 800, 1298)}) < 2`, 15000);
    const floorPoint = await cdp.eval(`window.dev.screen(1280, 1298)`);
    const padPoint = await cdp.eval(`window.dev.screen(1280, 1326)`);
    check('piso visible en 1920×800 con margen', floorPoint.y <= 800 && floorPoint.y >= 700, `floor=${floorPoint.y}`);
    check('margen inferior bajo el piso visible', padPoint.y <= 800.5 && padPoint.y > floorPoint.y, `pad=${padPoint.y}`);
    await cdp.frames(20);
    await cdp.shot('08-ancho-1920x800.png');

    log('móvil 390×844');
    await cdp.eval(`window.dev.room('sala')`);
    await cdp.eval(`window.dev.save()`);
    await cdp.setViewport(390, 844, true);
    await cdp.send('Page.reload');
    const mobileBooted = await cdp.waitFor(
      `!!document.querySelector('canvas') && !document.getElementById('loader')`,
      120000,
    );
    check('el juego recarga en móvil', mobileBooted);
    if (isProd) {
      await cdp.eval(
        `window.dispatchEvent(new KeyboardEvent('keydown', { key: '\`', code: 'Backquote', ctrlKey: true, altKey: true, shiftKey: true, bubbles: true }))`,
      );
      await sleep(250);
      await cdp.eval(`(() => { const d = document.querySelector('.debug'); if (d) d.hidden = true; })()`);
    }
    await cdp.waitFor(`window.dev?.camera()?.width === 390`, 20000);
    await cdp.frames(20);
    const mobileFit = await cdp.eval(`(() => {
      const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
      const topbar = document.querySelector('.topbar');
      const rect = topbar?.getBoundingClientRect();
      const gear = document.querySelector('.settings-fab')?.getBoundingClientRect();
      return { overflow, rect: rect ? { left: rect.left, right: rect.right, top: rect.top } : null, gearRight: gear?.right ?? 0 };
    })()`);
    check('sin desbordamiento horizontal en móvil', !mobileFit.overflow, JSON.stringify(mobileFit));
    check('barra de stats cabe en 390 px', !!mobileFit.rect && mobileFit.rect.left >= 0 && mobileFit.rect.right <= 390, JSON.stringify(mobileFit.rect));
    const camBefore = await cdp.eval(`window.dev.camera().scrollX`);
    await cdp.touchDrag({ x: 60, y: 520 }, { x: 200, y: 520 }, 12);
    await sleep(700);
    const camAfter = await cdp.eval(`window.dev.camera().scrollX`);
    check('pan táctil mueve la cámara en móvil', Math.abs(camAfter - camBefore) > 5, `${camBefore} → ${camAfter}`);
    await cdp.frames(20);
    await cdp.shot('09-movil-390x844.png');

    log('economía en móvil 390×844');
    const mobileHud = await cdp.eval(`(() => {
      const fab = document.querySelector('.hud__fab');
      const rect = fab?.getBoundingClientRect();
      return rect ? { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width } : null;
    })()`);
    check('HUD de monedas cabe en 390×844', !!mobileHud && mobileHud.left >= 0 && mobileHud.right <= 390 && mobileHud.bottom <= 844 && mobileHud.top > 600 && mobileHud.width < 200, JSON.stringify(mobileHud));
    await cdp.eval(`document.querySelector('.hud__fab').click()`);
    await sleep(320);
    const mobileMenu = await cdp.eval(`(() => {
      const root = document.querySelector('.hud');
      const rect = root.querySelector('.hud__menu').getBoundingClientRect();
      return { open: root.classList.contains('is-open'), left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
    })()`);
    check('el menú del HUD cabe en 390×844', mobileMenu.open && mobileMenu.left >= 0 && mobileMenu.right <= 390 && mobileMenu.top >= 0 && mobileMenu.bottom <= 844, JSON.stringify(mobileMenu));
    await cdp.eval(`[...document.querySelectorAll('.hud__item')].find((b) => b.textContent.trim() === 'Jugar').click()`);
    await sleep(450);
    const mobileAtrapa = await cdp.eval(`(() => {
      const root = document.querySelector('.atrapa');
      const frame = root.querySelector('.atrapa__frame');
      const rect = frame.getBoundingClientRect();
      return { open: root.classList.contains('is-open'), state: frame.dataset.state, rect: { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom }, overflow: document.documentElement.scrollWidth > window.innerWidth + 1 };
    })()`);
    check(
      'Atrapa cabe en 390×844',
      mobileAtrapa.open && mobileAtrapa.state === 'intro' && mobileAtrapa.rect.left >= 0 && mobileAtrapa.rect.right <= 390 && mobileAtrapa.rect.top >= 0 && mobileAtrapa.rect.bottom <= 844 && !mobileAtrapa.overflow,
      JSON.stringify(mobileAtrapa),
    );
    await cdp.shot('econ-movil-atrapa-intro.png');
    const mobileCoinsBefore = await cdp.eval(`window.dev.coins()`);
    await cdp.eval(`document.querySelector('.atrapa__btn.is-primary').click()`);
    await sleep(750);
    await cdp.eval(`document.querySelector('.atrapa__pause').click()`);
    await sleep(380);
    check('el botón de pausa pausa la ronda en móvil', await cdp.eval(`window.dev.atrapa.state().state === 'paused'`));
    await cdp.shot('econ-movil-atrapa-pause.png');
    await cdp.eval(`[...document.querySelectorAll('.atrapa__btn')].find((b) => b.textContent === 'Salir').click()`);
    await sleep(500);
    const mobileAfterLeave = await cdp.eval(`({ open: window.dev.atrapa.isOpen(), coins: window.dev.coins() })`);
    check('salir en pausa descarta la ronda sin monedas', !mobileAfterLeave.open && mobileAfterLeave.coins === mobileCoinsBefore, JSON.stringify(mobileAfterLeave));
    await openHudItem(cdp, 'Tienda');
    const mobileShop = await cdp.eval(`(() => {
      const sheet = [...document.querySelectorAll('.sheet')].find((x) => x.hidden === false);
      if (!sheet) return null;
      const panel = sheet.querySelector('.sheet__panel').getBoundingClientRect();
      const tabs = sheet.querySelector('.shop__tabs');
      const item = sheet.querySelector('.shop-item')?.getBoundingClientRect();
      return { panel: { left: panel.left, right: panel.right }, tabs: { left: tabs.getBoundingClientRect().left, right: tabs.getBoundingClientRect().right, scroll: tabs.scrollWidth > tabs.clientWidth }, item: item ? { left: item.left, right: item.right } : null, overflow: document.documentElement.scrollWidth > window.innerWidth + 1 };
    })()`);
    check(
      'Tienda usable en 390×844',
      !!mobileShop && mobileShop.panel.left >= 0 && mobileShop.panel.right <= 390 && !!mobileShop.item && mobileShop.item.left >= 0 && mobileShop.item.right <= 390 && !mobileShop.overflow,
      JSON.stringify(mobileShop),
    );
    await cdp.shot('econ-movil-tienda.png');
    await keyDispatch(cdp, 'Escape');
    await sleep(350);
    await openHudItem(cdp, 'Misiones');
    await cdp.shot('econ-movil-misiones.png');
    await keyDispatch(cdp, 'Escape');
    await sleep(350);

    log('320×640');
    await cdp.setViewport(320, 640, true);
    await cdp.waitFor(`window.dev.camera()?.width === 320`, 15000);
    await cdp.frames(20);
    const smallFit = await cdp.eval(`(() => {
      const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
      const pill = document.querySelector('.topbar')?.getBoundingClientRect();
      const gear = document.querySelector('.settings-fab')?.getBoundingClientRect();
      const overlap = pill && gear ? pill.right > gear.left : false;
      return { overflow, pill: pill ? { left: pill.left, right: pill.right } : null, gearLeft: gear?.left ?? 0, overlap };
    })()`);
    check('sin desbordamiento horizontal en 320×640', !smallFit.overflow, JSON.stringify(smallFit));
    check('stats y engrane no se encimen en 320 px', !smallFit.overlap, JSON.stringify(smallFit));
    await cdp.shot('10-movil-320x640.png');

    log('economía en 320×640');
    const smallHud = await cdp.eval(`(() => {
      const fab = document.querySelector('.hud__fab');
      const rect = fab?.getBoundingClientRect();
      return rect ? { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom } : null;
    })()`);
    check('HUD de monedas cabe en 320×640', !!smallHud && smallHud.left >= 0 && smallHud.right <= 320 && smallHud.bottom <= 640 && smallHud.top > 480, JSON.stringify(smallHud));
    await cdp.eval(`document.querySelector('.hud__fab').click()`);
    await sleep(320);
    const smallMenu = await cdp.eval(`(() => {
      const root = document.querySelector('.hud');
      const rect = root.querySelector('.hud__menu').getBoundingClientRect();
      return { open: root.classList.contains('is-open'), left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
    })()`);
    check('el menú del HUD cabe en 320×640', smallMenu.open && smallMenu.left >= 0 && smallMenu.right <= 320 && smallMenu.top >= 0 && smallMenu.bottom <= 640, JSON.stringify(smallMenu));
    await cdp.eval(`[...document.querySelectorAll('.hud__item')].find((b) => b.textContent.trim() === 'Jugar').click()`);
    await sleep(450);
    const smallAtrapa = await cdp.eval(`(() => {
      const frame = document.querySelector('.atrapa__frame');
      const rect = frame?.getBoundingClientRect();
      if (!rect) return null;
      return { state: frame.dataset.state, left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, overflow: document.documentElement.scrollWidth > window.innerWidth + 1 };
    })()`);
    check(
      'Atrapa cabe en 320×640',
      !!smallAtrapa && smallAtrapa.state === 'intro' && smallAtrapa.left >= 0 && smallAtrapa.right <= 320 && smallAtrapa.top >= 0 && smallAtrapa.bottom <= 640 && !smallAtrapa.overflow,
      JSON.stringify(smallAtrapa),
    );
    await cdp.shot('econ-320-atrapa.png');
    await cdp.eval(`document.querySelector('.atrapa__btn.is-primary').click()`);
    await sleep(650);
    await cdp.shot('econ-320-atrapa-play.png');
    await cdp.eval(`window.dev.atrapa.close()`);
    await sleep(400);

    check('sin errores de consola', cdp.errors.length === 0, cdp.errors.slice(0, 3).join(' | '));
  } finally {
    cdp.close();
  }
  if (failures.length > 0) {
    console.error(`\n${failures.length} fallo(s): ${failures.join(', ')}`);
    process.exit(1);
  }
  console.log('\nSmoke completo sin fallos.');
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
