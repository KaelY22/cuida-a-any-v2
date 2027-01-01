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

    log('ajustes');
    await cdp.eval(`document.querySelector('.settings-fab').click()`);
    await sleep(400);
    check('ajustes abre', await cdp.eval(`[...document.querySelectorAll('.sheet')].some((x) => x.hidden === false && x.querySelector('.sheet__title')?.textContent === 'Configuración')`));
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
