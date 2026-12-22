/* Solus service worker — caches ONLY this site's own static files so the app
 * opens and runs offline (e.g. in airplane mode). No analytics, no third-party
 * requests, no push, no background sync, no uploads.
 *
 * Bump CACHE when any precached asset changes. tests/test_pwa.mjs verifies that
 * every precached URL exists and that the app reloads with the network disabled.
 */
const CACHE = 'solus-offline-v3';
const BASE = new URL('./', self.location.href).href;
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
  'assets/models/communityforensics-vit-int8.onnx',
  'assets/vendor/ort/ort.wasm.min.js',
  'assets/vendor/ort/ort-wasm-simd-threaded.mjs',
  'assets/vendor/ort/ort-wasm-simd-threaded.wasm',
  'assets/samples/demo_real_portrait.jpg',
  'assets/samples/demo_synthetic_face.jpg',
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

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // never touch third-party requests (there are none)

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
