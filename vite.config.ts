import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';

function publicFiles(root: string): string[] {
  const dir = path.resolve(root, 'public');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { recursive: true })
    .map((entry) => entry.split(path.sep).join('/'))
    .filter(
      (entry) =>
        !entry.split('/').some((part) => part.startsWith('.')) &&
        fs.statSync(path.join(dir, entry)).isFile(),
    )
    .map((entry) => `./${entry}`);
}

function serviceWorker(): Plugin {
  return {
    name: 'any-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const files = Object.keys(bundle).filter((file) => file !== 'sw.js');
      const core = Array.from(
        new Set([
          './',
          ...files.map((file) => `./${file}`),
          ...publicFiles(process.cwd()),
        ]),
      );
      const version = Date.now().toString(36);
      const source = `
const VERSION = '${version}';
const CACHE = 'any-' + VERSION;
const CORE = ${JSON.stringify(core)};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(CORE)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          let clean = response;
          if (response.redirected) {
            clean = new Response(await response.arrayBuffer(), {
              status: response.status,
              statusText: response.statusText,
              headers: response.headers,
            });
          }
          caches.open(CACHE).then((cache) => cache.put('./', clean.clone()));
          return clean;
        })
        .catch(() => caches.match('./')),
    );
    return;
  }
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});
`;
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [serviceWorker()],
});
