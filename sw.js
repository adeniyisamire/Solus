/* Solus service worker — caches ONLY this site's own static files so the app
 * opens and runs offline (e.g. in airplane mode). No analytics, no third-party
 * requests, no push, no background sync, no uploads.
 *
 * The core PRECACHE is intentionally small (shell, fonts, data, evidence,
 * demo samples). The large on-device AI pack (model + ONNX Runtime) is NOT
 * downloaded during install: it is runtime-cached on first AI analysis, or
 * saved explicitly when the user presses "Save AI pack for offline use" on the
 * local dashboard (message SOLUS_CACHE_AI_PACK). /api/ requests are never
 * intercepted or cached.
 *
 * Bump CACHE when any precached asset changes. tests/test_pwa.mjs verifies that
 * every precached URL exists and that the app reloads and runs AI with the
 * network disabled after the optional pack is saved.
 */
const CACHE = 'solus-offline-v7';
const BASE = new URL('./', self.location.href).href;
const API_ROOT = new URL('api/', BASE).pathname;
const PRECACHE = [
  '',
  'index.html',
  'manifest.webmanifest',
  'assets/css/app.css',
  'assets/js/app.js',
  'assets/js/crypto.js',
  'assets/js/trustcard.js',
  'assets/js/logs.js',
  'assets/js/media.js',
  'assets/js/explain.js',
  'assets/js/report.js',
  'assets/js/validation.js',
  'assets/fonts/geist-latin-var.woff2',
  'assets/fonts/plex-mono-400.woff2',
  'assets/fonts/plex-mono-500.woff2',
  'assets/icons/icon.svg',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/apple-touch-icon.png',
  'data/registry.json',
  'data/logs_sample.jsonl',
  'evidence/log_benchmark.json',
  'evidence/test_receipt.json',
  'evidence/adversarial_results.json',
  'evidence/media_benchmark.json',
  'assets/samples/demo_real_portrait.jpg',
  'assets/samples/demo_synthetic_face.jpg',
  'assets/launch/launch-kit.json',
  'assets/launch/qr-code.png',
  'assets/launch/qr-code.svg',
  'assets/launch/social-card-1200x630.png',
];
const OPTIONAL_PACK = [
  'assets/models/communityforensics-vit-int8.onnx',
  'assets/vendor/ort/ort.wasm.min.js',
  'assets/vendor/ort/ort-wasm-simd-threaded.mjs',
  'assets/vendor/ort/ort-wasm-simd-threaded.wasm',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((path) => new Request(new URL(path, BASE).href, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type !== 'SOLUS_CACHE_AI_PACK') return;
  const port = event.ports && event.ports[0];
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE);
      const missing = [];
      for (const path of OPTIONAL_PACK) {
        const url = new URL(path, BASE).href;
        const hit = await cache.match(url);
        if (!hit) missing.push(url);
      }
      if (missing.length) {
        await cache.addAll(missing.map((url) => new Request(url, { cache: 'reload' })));
      }
      if (port) port.postMessage({ ok: true, count: OPTIONAL_PACK.length, downloaded: missing.length });
    } catch (err) {
      if (port) port.postMessage({ ok: false, error: err && err.message ? err.message : 'The AI pack could not be downloaded.' });
    }
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // never touch third-party requests (there are none)
  if (url.pathname.startsWith(API_ROOT)) return; // feedback/admin API is always live, never cached

  if (req.mode === 'navigate') {
    // Network first so a deployed update is picked up; fall back to the cached shell offline.
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(new URL('index.html', BASE).href, copy));
          }
          return res;
        })
        .catch(() => caches.match(new URL('index.html', BASE).href).then((hit) => hit || caches.match(BASE)))
    );
    return;
  }

  // Same-origin static assets: serve from cache when present, otherwise fetch and remember.
  // This is what runtime-caches the optional AI pack on first use.
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
