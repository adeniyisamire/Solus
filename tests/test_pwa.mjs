#!/usr/bin/env node
/* Solus — offline PWA verification (headless Chrome, no npm dependencies).
 *
 * 1. Static checks: manifest JSON is valid, every icon exists, every URL in the
 *    service-worker PRECACHE list exists on disk, index.html wires the manifest
 *    and iOS meta tags.
 * 2. Browser checks: load the site in headless Chrome (fresh profile), wait for
 *    the service worker to cache the app shell, disable the network in the
 *    browser, reload, and verify the app still boots and serves its cached data.
 * 3. Writes evidence/pwa_offline_test.json.
 *
 * Usage: node tests/test_pwa.mjs   (from solus/; Chrome/Edge required)
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import net from 'node:net';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const EVIDENCE = path.join(ROOT, 'evidence', 'pwa_offline_test.json');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.jsonl': 'application/x-ndjson', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2', '.webp': 'image/webp', '.wasm': 'application/wasm', '.onnx': 'application/octet-stream',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      try {
        const u = new URL(req.url, 'http://127.0.0.1');
        let rel = decodeURIComponent(u.pathname);
        if (rel === '/') rel = '/index.html';
        const file = path.resolve(ROOT, '.' + rel);
        if (!file.startsWith(ROOT + path.sep) && file !== ROOT) { res.writeHead(403); res.end('forbidden'); return; }
        if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        fs.createReadStream(file).pipe(res);
      } catch (err) { res.writeHead(500); res.end(String(err)); }
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.on('error', reject);
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
}

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge',
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p)) || null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor(wsUrl) { this.wsUrl = wsUrl; this.id = 0; this.pending = new Map(); this.events = []; }
  async open() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', () => reject(new Error('CDP WebSocket failed')), { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      let msg; try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id); this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error))); else resolve(msg.result);
      } else if (msg.method) this.events.push(msg);
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => { this.pending.set(id, { resolve, reject }); this.ws.send(JSON.stringify({ id, method, params })); });
  }
  async eval(expression, awaitPromise = false) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true });
    if (r.exceptionDetails) throw new Error('Page exception: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result?.value;
  }
  close() { try { this.ws.close(); } catch { /* ignore */ } }
}

async function waitFor(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try { const r = await fetch(url); if (r.ok) return r; } catch { /* retry */ }
    await sleep(120);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function poll(fn, timeoutMs = 15000, label = 'condition') {
  const start = Date.now();
  let last;
  while (Date.now() - start < timeoutMs) {
    try { last = await fn(); if (last) return last; } catch (err) { last = String(err); }
    await sleep(150);
  }
  throw new Error(`Timed out waiting for ${label} (last: ${JSON.stringify(last)})`);
}

async function stopServer(server) {
  if (!server.listening) return;
  await new Promise((resolve) => {
    try { server.closeAllConnections?.(); } catch { /* ignore */ }
    server.close(() => resolve());
  });
}

function staticChecks() {
  const checks = [];
  const add = (name, pass, detail) => checks.push({ name, pass: !!pass, detail });
  const manifestPath = path.join(ROOT, 'manifest.webmanifest');
  let manifest = null;
  try { manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')); add('manifest parses as JSON', true, manifest.name); }
  catch (err) { add('manifest parses as JSON', false, String(err)); }
  if (manifest) {
    add('manifest display is standalone', manifest.display === 'standalone', manifest.display);
    add('manifest start_url and scope are set', !!manifest.start_url && !!manifest.scope, `${manifest.start_url} / ${manifest.scope}`);
    const icons = manifest.icons || [];
    const bad = icons.filter((i) => !fs.existsSync(path.join(ROOT, i.src)));
    add('all manifest icons exist', icons.length >= 4 && bad.length === 0, bad.length ? `missing: ${bad.map((i) => i.src).join(', ')}` : `${icons.length} icon entries, 192 and 512 px, any + maskable`);
    const sizes = new Set(icons.map((i) => i.sizes));
    add('manifest declares 192 and 512 px icons', sizes.has('192x192') && sizes.has('512x512'), [...sizes].join(', '));
  }
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf-8');
  const m = sw.match(/const PRECACHE = \[([\s\S]*?)\];/);
  const urls = m ? [...m[1].matchAll(/'([^']*)'/g)].map((x) => x[1]) : [];
  const missing = urls.filter((u) => u !== '' && !fs.existsSync(path.join(ROOT, u)));
  add('service worker PRECACHE list found', urls.length > 10, `${urls.length} entries`);
  add('every precached URL exists on disk', missing.length === 0 && urls.length > 10, missing.length ? `missing: ${missing.join(', ')}` : 'all present');
  const required = [
    'index.html', 'assets/css/app.css', 'assets/js/app.js', 'assets/js/media.js', 'data/registry.json',
    'data/logs_sample.jsonl', 'assets/fonts/geist-latin-var.woff2',
    'assets/models/communityforensics-vit-int8.onnx',
    'assets/vendor/ort/ort.wasm.min.js', 'assets/vendor/ort/ort-wasm-simd-threaded.mjs', 'assets/vendor/ort/ort-wasm-simd-threaded.wasm',
    'assets/samples/demo_real_portrait.jpg', 'assets/samples/demo_synthetic_face.jpg',
  ];
  add('key offline assets (incl. on-device AI model, ORT WASM runtime, demo samples) are precached', required.every((r) => urls.includes(r)), required.filter((r) => !urls.includes(r)).join(', ') || 'shell, fonts, registry, logs, model, runtime, samples');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');
  add('Content-Security-Policy allows WebAssembly for the local ONNX runtime and no remote scripts', html.includes("script-src 'self' 'wasm-unsafe-eval'") && !/script-src[^;]*https?:/.test(html), "script-src 'self' 'wasm-unsafe-eval'");
  add('index.html links the web manifest', /rel="manifest" href="manifest.webmanifest"/.test(html), 'manifest.webmanifest');
  add('iOS standalone meta tags present', html.includes('apple-mobile-web-app-capable') && html.includes('apple-touch-icon') && html.includes('apple-mobile-web-app-status-bar-style'), 'capable, status bar style, touch icon');
  add('theme-color and viewport-fit present', html.includes('name="theme-color"') && html.includes('viewport-fit=cover'), '#06070a');
  add('service worker registration present in app.js', fs.readFileSync(path.join(ROOT, 'assets', 'js', 'app.js'), 'utf-8').includes("serviceWorker.register('sw.js')"), "navigator.serviceWorker.register('sw.js')");
  return { checks, precacheCount: urls.length };
}

async function browserChecks(port, server) {
  const checks = [];
  const add = (name, pass, detail) => checks.push({ name, pass: !!pass, detail });
  const browserPath = findBrowser();
  if (!browserPath) throw new Error('No Chrome/Edge found. Set CHROME_PATH.');
  const dbgPort = await freePort();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'solus-pwa-test-'));
  const child = spawn(browserPath, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--disable-background-networking', '--disable-sync', `--remote-debugging-port=${dbgPort}`, `--user-data-dir=${profile}`,
    '--window-size=1280,900', 'about:blank',
  ], { stdio: 'ignore' });
  const conn = { requests: [], errors: [] };
  server.on('request', (req) => conn.requests.push({ at: Date.now(), url: req.url }));
  let cdp;
  try {
    const versionInfo = await (await waitFor(`http://127.0.0.1:${dbgPort}/json/version`)).json();
    const base = `http://127.0.0.1:${port}/`;
    const targetRes = await fetch(`http://127.0.0.1:${dbgPort}/json/new?${encodeURIComponent(base)}`, { method: 'PUT' });
    const target = await targetRes.json();
    cdp = new CDP(target.webSocketDebuggerUrl);
    await cdp.open();
    await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Network.enable');
    // Wait for app boot + service worker ready + controller.
    await poll(() => cdp.eval(`document.querySelector('#app .view') ? true : false`), 15000, 'app boot');
    const swState = await cdp.eval(`(async () => {
      const reg = await navigator.serviceWorker.ready;
      const start = Date.now();
      while (!navigator.serviceWorker.controller && Date.now() - start < 12000) await new Promise(r => setTimeout(r, 100));
      let keys = [];
      let cached = 0;
      while (Date.now() - start < 20000) {
        keys = await caches.keys();
        cached = 0;
        for (const k of keys) { const c = await caches.open(k); cached += (await c.keys()).length; }
        if (navigator.serviceWorker.controller && cached >= 28) break;
        await new Promise(r => setTimeout(r, 150));
      }
      return { active: !!reg.active, controller: !!navigator.serviceWorker.controller, scope: reg.scope, cacheNames: keys, cachedRequests: cached };
    })()`, true);
    add('service worker is active with a controller', swState.active && swState.controller, `scope ${swState.scope}`);
    add('app shell, AI model, and ORT runtime are cached for offline use', swState.cachedRequests >= 28, `${swState.cacheNames.join(', ')} holds ${swState.cachedRequests} cached responses`);

    // True offline test: shut the local server down completely AND disable the page's network stack.
    // After this point no request can succeed from the server; only the service worker cache can answer.
    await stopServer(server);
    add('local test server was shut down before the offline reload', server.listening === false, 'no HTTP server is reachable');
    await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    const offlineFlag = await cdp.eval('navigator.onLine');
    add('page network stack is also in offline mode (navigator.onLine === false)', offlineFlag === false, `navigator.onLine = ${offlineFlag}`);
    await cdp.send('Page.reload', { ignoreCache: true });
    // After an offline reload the document must still render the app from cache.
    const offlineHome = await poll(async () => {
      const v = await cdp.eval(`(() => { const h = document.querySelector('.hero h1'); const c = document.querySelector('#app .view'); return h && c ? { h1: h.textContent.replace(/\\s+/g, ' ').trim(), text: c.innerText } : null; })()`);
      return v && v.text.includes('AUROC 1.00') ? v : null;
    }, 15000, 'offline home render');
    add('offline reload boots the app from the service worker cache', /Evidence,\s*not\s*assurances\./.test(offlineHome.h1), `hero heading: "${offlineHome.h1}"`);
    add('offline home shows measured System A numbers from cached registry/evidence', offlineHome.text.includes('AUROC 1.00') && offlineHome.text.includes('ACTUAL'), 'registry value AUROC 1.00 rendered offline');

    // Cached network resources are served by the SW; an uncached resource fails, proving offline mode is real.
    const offlineFetch = await cdp.eval(`(async () => {
      const reg = await fetch('data/registry.json', { cache: 'no-store' });
      const regJson = reg.ok ? await reg.json() : null;
      const logs = await fetch('data/logs_sample.jsonl', { cache: 'no-store' });
      const logsText = logs.ok ? await logs.text() : '';
      let probe = 'resolved';
      try { await fetch('offline-probe-not-cached-' + Date.now() + '.json'); } catch { probe = 'rejected'; }
      return { regOk: reg.ok, entries: regJson ? regJson.entries.length : 0, logsOk: logs.ok, logsLines: logsText.trim().split('\\n').length, probe };
    })()`, true);
    add('cached registry + synthetic logs load while offline', offlineFetch.regOk && offlineFetch.entries >= 30 && offlineFetch.logsOk && offlineFetch.logsLines > 10, `registry ${offlineFetch.entries} entries; sample logs ${offlineFetch.logsLines} lines`);
    add('uncached request fails while offline (offline mode is genuine)', offlineFetch.probe === 'rejected', `probe fetch: ${offlineFetch.probe}`);

    // Real on-device AI inference while completely offline: load both demo samples and run the actual ONNX model via cached WASM.
    const offlineAi = await cdp.eval(`(async () => {
      const sleep = (ms) => new Promise(r => setTimeout(r, ms));
      const waitFor = async (fn, ms, label) => {
        const t0 = Date.now();
        while (Date.now() - t0 < ms) { const v = fn(); if (v) return v; await sleep(150); }
        throw new Error('timeout: ' + label);
      };
      location.hash = '#/console';
      await waitFor(() => document.querySelector('#sec-media'), 10000, 'console');
      const parseMedia = () => {
        const sec = document.querySelector('#sec-media');
        if (!sec) return null;
        const pairs = {};
        for (const dt of sec.querySelectorAll('.panel dl.kv dt')) {
          const dd = dt.nextElementSibling;
          if (dd && dd.tagName === 'DD') pairs[dt.textContent.trim()] = dd.textContent.trim();
        }
        const t = sec.innerText;
        return {
          verdict: sec.querySelector('.verdict h3')?.textContent.trim() || '',
          cls: pairs['AI classification'] || '',
          probText: pairs['Fake-class probability'] || '',
          prob: Number((pairs['Fake-class probability'] || '').split(/\\s/)[0]),
          timing: pairs['Timing'] || '',
          checklist: (t.match(/Checklist verdict:\\s*([^\\n·]+)/) || [])[1]?.trim() || '',
          checklistScore: (t.match(/Checklist score\\s+([^\\n·]+)/) || [])[1]?.trim() || '',
          noAverage: /never averaged/i.test(t),
          done: t.toLowerCase().includes('inference completed locally'),
        };
      };
      const runDemo = async (action, filename) => {
        const btn = await waitFor(() => document.querySelector('[data-action="' + action + '"]'), 6000, action);
        btn.click();
        await waitFor(() => {
          const sec = document.querySelector('#sec-media');
          const b = document.querySelector('[data-action="analyze-media"]');
          return sec && b && !b.disabled && sec.innerText.includes('Selected: ' + filename);
        }, 10000, 'demo loaded ' + action);
        document.querySelector('[data-action="analyze-media"]').click();
        return await waitFor(() => {
          const p = parseMedia();
          const sec = document.querySelector('#sec-media');
          if (!p) return null;
          if (p.done) return p;
          if (sec && /did not produce a usable score|Analysis failed/i.test(sec.innerText) && !/Analyzing…/.test(sec.innerText)) return p;
          return null;
        }, 45000, 'offline AI analysis ' + action);
      };
      const real = await runDemo('load-demo-real', 'demo_real_portrait.jpg');
      const synth = await runDemo('load-demo-synthetic', 'demo_synthetic_face.jpg');
      return { real, synth };
    })()`, true);
    const aiRealOk = offlineAi.real.done && offlineAi.real.cls === 'clear' && /No manipulation detected/i.test(offlineAi.real.verdict) && Number(offlineAi.real.prob) > 0 && Number(offlineAi.real.prob) <= 0.35;
    const aiSynthOk = offlineAi.synth.done && offlineAi.synth.cls === 'detected' && /Evidence of manipulation detected/i.test(offlineAi.synth.verdict) && Number(offlineAi.synth.prob) >= 0.65 && Number(offlineAi.synth.prob) <= 1;
    add('offline on-device AI model runs on bundled real portrait → clear', aiRealOk, JSON.stringify(offlineAi.real));
    add('offline on-device AI model runs on bundled synthetic face → detected', aiSynthOk, JSON.stringify(offlineAi.synth));
    add('offline AI outputs stay uncalibrated probabilities, separate from checklist, never merged', offlineAi.real.checklist !== '' && offlineAi.synth.checklist !== '' && offlineAi.real.noAverage && offlineAi.synth.noAverage, `real checklist=${offlineAi.real.checklist} (${offlineAi.real.checklistScore}); synthetic checklist=${offlineAi.synth.checklist} (${offlineAi.synth.checklistScore})`);

    // Exercise a real offline action: load the synthetic sample logs and run System C.
    const offlineLogs = await cdp.eval(`(async () => {
      location.hash = '#/console';
      await new Promise(r => setTimeout(r, 400));
      const btn = document.querySelector('[data-action="load-sample-logs"]');
      if (!btn) return { clicked: false };
      btn.click();
      const start = Date.now();
      while (Date.now() - start < 8000) {
        const alerts = document.querySelectorAll('.alert').length;
        const text = document.querySelector('#app').innerText;
        if (alerts > 0 && /synthetic/i.test(text)) return { clicked: true, alerts, status: /Suspicious activity|High-risk pattern|No suspicious/i.test(text) };
        await new Promise(r => setTimeout(r, 150));
      }
      return { clicked: true, alerts: 0 };
    })()`, true);
    add('offline System C run on bundled synthetic logs produces alerts', offlineLogs.clicked && offlineLogs.alerts >= 1, `${offlineLogs.alerts} alert card(s) rendered offline`);

    // Navigate offline to Benchmarks and confirm cached evidence renders.
    const offlineBench = await cdp.eval(`(async () => {
      location.hash = '#/benchmarks';
      await new Promise(r => setTimeout(r, 500));
      const t = document.querySelector('#app').innerText;
      return { hasA: t.includes('AUROC'), hasVal: t.includes('1.00'), hasConf: t.includes('0.65'), hasBaseline: t.includes('0.73'), hasHonest: /not.*100% accurate/i.test(t) && /not real-world validation/i.test(t), len: t.length };
    })()`, true);
    add('offline Benchmarks page renders cached System A AI evidence, archived baseline, and limits', offlineBench.hasA && offlineBench.hasVal && offlineBench.hasConf && offlineBench.hasBaseline && offlineBench.hasHonest, `rendered ${offlineBench.len} chars: ${JSON.stringify(offlineBench)}`);

    // Turn the network back on; the app should still work (sanity).
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    add('no uncaught page exceptions during the test', cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown').length === 0, `${cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown').length} exceptions`);

    return { checks, browser: versionInfo.Browser || 'unknown', cache: swState };
  } finally {
    if (cdp) { try { await cdp.send('Browser.close'); } catch { /* ignore */ } cdp.close(); }
    try { child.kill(); } catch { /* ignore */ }
    if (process.platform === 'win32') { try { spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* ignore */ } }
    await sleep(300);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
  }
}

async function main() {
  const { checks: sChecks, precacheCount } = staticChecks();
  const { server, port } = await startServer();
  let bResult = null;
  try {
    bResult = await browserChecks(port, server);
  } finally {
    if (server.listening) await stopServer(server);
  }
  if (!bResult) throw new Error('Browser checks did not complete.');
  const all = [...sChecks, ...bResult.checks];
  const passed = all.filter((c) => c.pass).length;
  const failed = all.filter((c) => !c.pass);
  const receipt = {
    schema: 'solus.pwa_offline_test/1',
    ranAt: new Date().toISOString(),
    what: 'Installable offline web app (PWA): static manifest/service-worker checks, then a headless-Chrome load with a fresh profile, a wait for the service worker to cache the app shell, the local HTTP server shut down AND the page network stack set offline, followed by a reload and offline interactions.',
    caveat: 'Desktop headless Chrome on Windows. Not a physical iPhone, iPad, or Android device; Safari Home Screen install, Android install prompt and phone rendering are not tested here.',
    browser: bResult.browser,
    runtime: { node: process.version, os: `${os.platform()} ${os.release()}`, arch: os.arch() },
    precacheEntries: precacheCount,
    offlineHomeReloaded: true,
    summary: { passed: passed, total: all.length, allPassed: failed.length === 0 },
    checks: all,
  };
  fs.writeFileSync(EVIDENCE, JSON.stringify(receipt, null, 2));
  console.log(`\n=== Solus offline PWA test: ${passed}/${all.length} passed (${bResult.browser}) ===`);
  for (const c of all) console.log(`${c.pass ? 'PASS' : 'FAIL'}  ${c.name} — ${c.detail || ''}`);
  console.log(`Wrote ${EVIDENCE}`);
  if (failed.length) process.exitCode = 1;
}

main().catch((err) => { console.error(err.stack || String(err)); process.exit(1); });
