#!/usr/bin/env node
/* Solus — site verification + screenshot capture in headless Chrome (no npm deps).
 *
 * Visits every route at desktop and mobile widths, checks for console errors,
 * page exceptions, horizontal overflow, sticky-nav highlighting, and runs the
 * three key interactive flows (Console sample logs + alert explanation +
 * adversarial self-test, Trust Card verify). Saves screenshots and a JSON
 * receipt (evidence/site_verification.json).
 *
 * Usage: node tests/verify_site.mjs [baseUrl]
 *   default baseUrl: http://127.0.0.1:8080/  (run: python serve.py 8080)
 *   screenshot dir: docs/screenshots  (override with SOLUS_SHOT_DIR)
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
const SHOTS = process.env.SOLUS_SHOT_DIR ? path.resolve(process.env.SOLUS_SHOT_DIR) : path.join(ROOT, 'docs', 'screenshots');
const EVIDENCE = path.join(ROOT, 'evidence', 'site_verification.json');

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
function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.on('error', reject);
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
}
async function waitFor(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try { const r = await fetch(url); if (r.ok) return r; } catch { /* retry */ }
    await sleep(150);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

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
  async shot(file) {
    const r = await this.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  }
  close() { try { this.ws.close(); } catch { /* ignore */ } }
}

async function poll(fn, timeoutMs = 12000, label = 'condition') {
  const start = Date.now();
  let last;
  while (Date.now() - start < timeoutMs) {
    try { last = await fn(); if (last) return last; } catch (err) { last = String(err); }
    await sleep(120);
  }
  throw new Error(`Timed out waiting for ${label} (last: ${JSON.stringify(last)})`);
}

const ROUTES = [
  { name: 'home', expect: ['Evidence,', 'AUROC 1.00', 'No combined trust', 'Super Intelligence', 'AI coding agent', 'narrow AI system'] },
  { name: 'how', expect: ['Four modules', 'System D', 'A-AI-1'] },
  { name: 'console', expect: ['Evidence Console', 'System A'] },
  { name: 'verify', expect: ['Trust Card'] },
  { name: 'benchmarks', expect: ['AUROC', '1.00', 'ACTUAL'] },
  { name: 'privacy', expect: ['Local first'] },
  { name: 'limits', expect: ['cannot establish'] },
  { name: 'about', expect: ['Skyline High School'] },
  { name: 'download', expect: ['Add to Home Screen', 'NOT IMPLEMENTED'] },
];
const NAV_ROUTES = ['how', 'console', 'verify', 'benchmarks', 'limits', 'about'];

async function main() {
  const baseUrl = process.argv[2] || 'http://127.0.0.1:8080/';
  const base = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  const browserPath = findBrowser();
  if (!browserPath) throw new Error('No Chrome/Edge found. Set CHROME_PATH.');
  fs.mkdirSync(SHOTS, { recursive: true });
  const dbgPort = await freePort();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'solus-verify-site-'));
  const child = spawn(browserPath, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--hide-scrollbars', '--disable-background-networking', '--disable-sync', `--remote-debugging-port=${dbgPort}`,
    `--user-data-dir=${profile}`, '--window-size=1440,1000', 'about:blank',
  ], { stdio: 'ignore' });
  const checks = [];
  const consoleErrors = [];
  const add = (name, pass, detail) => checks.push({ name, pass: !!pass, detail });
  let cdp;
  try {
    const versionInfo = await (await waitFor(`http://127.0.0.1:${dbgPort}/json/version`)).json();
    await poll(async () => { try { const r = await fetch(base); return r.ok; } catch { return false; } }, 8000, 'site server at ' + base);
    const target = await (await fetch(`http://127.0.0.1:${dbgPort}/json/new?${encodeURIComponent(base + '#/home')}`, { method: 'PUT' })).json();
    cdp = new CDP(target.webSocketDebuggerUrl);
    await cdp.open();
    await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Log.enable'); await cdp.send('Network.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: base + '#/home' });
    await poll(() => cdp.eval(`!!document.querySelector('#app .view') && !!document.querySelector('.hero h1')`), 15000, 'initial app boot');
    // Let fonts settle.
    await cdp.eval('document.fonts ? document.fonts.ready.then(() => true) : true', true);

    const errorsNow = () => cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Log.entryAdded' && e.params.entry.level === 'error') || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error'));
    // Compact pixel hash of the hero canvas (no large strings over CDP).
    const orbitSig = () => cdp.eval(`(() => { const c = document.querySelector('#orbit'); if (!c) return -1; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 2166136261; for (let i = 0; i < d.length; i += 4 * 37) { h ^= d[i] + (d[i + 1] << 8) + (d[i + 2] << 16) + (d[i + 3] << 24); h = Math.imul(h, 16777619); } return h >>> 0; })()`);

    /* ---------------- desktop routes ---------------- */
    const routeInfo = {};
    for (const r of ROUTES) {
      await cdp.eval(`location.hash = '#/${r.name}'`);
      await poll(() => cdp.eval(`(() => { const t = (document.querySelector('#app')?.innerText || '').toLowerCase(); return ${JSON.stringify(r.expect.map((s) => s.toLowerCase()))}.every(s => t.includes(s)); })()`), 10000, `route ${r.name} text`);
      await cdp.eval('window.scrollTo(0, 0)');
      await sleep(220);
      const info = await cdp.eval(`(() => {
        const de = document.documentElement;
        const cur = [...document.querySelectorAll('nav.main a')].filter(a => a.getAttribute('aria-current') === 'page').map(a => a.getAttribute('href'));
        return { overflow: de.scrollWidth - de.clientWidth, title: document.title, current: cur, fonts: getComputedStyle(document.querySelector('.hero h1') || document.body).fontFamily };
      })()`);
      routeInfo[r.name] = info;
      add(`desktop route #/${r.name} renders`, true, info.title);
      add(`desktop #/${r.name} has no horizontal overflow`, info.overflow <= 1, `scrollWidth - clientWidth = ${info.overflow}px`);
      if (NAV_ROUTES.includes(r.name)) add(`desktop #/${r.name} highlights its nav item`, info.current.includes(`#/${r.name}`), info.current.join(', ') || 'none');
      await cdp.shot(path.join(SHOTS, `${r.name}.png`));

      if (r.name === 'home') {
        /* ---------------- Home: offline canvas lattice + SI framing ---------------- */
        await cdp.eval('window.scrollTo(0, 0)');
        await sleep(200);
        const orbitInfo = await cdp.eval(`(() => {
          const c = document.querySelector('#orbit');
          const btn = document.querySelector('[data-orbit-toggle]');
          if (!c || !btn) return { ok: false };
          const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          let lit = 0;
          for (let i = 3; i < d.length; i += 4 * 53) if (d[i] > 8) lit++;
          return { ok: c.width > 200 && c.height > 150 && lit > 25, w: c.width, h: c.height, lit, label: btn.textContent.trim() };
        })()`);
        add('home: offline canvas lattice renders on-device (non-blank pixels)', orbitInfo.ok, `canvas ${orbitInfo.w}x${orbitInfo.h}px, ${orbitInfo.lit} sampled lit pixels, button "${orbitInfo.label}"`);
        const frameA = await orbitSig();
        await sleep(480);
        const frameB = await orbitSig();
        add('home: lattice animates while running', frameA !== frameB, `frame hash ${frameA} -> ${frameB} over 480 ms`);
        await cdp.eval(`document.querySelector('[data-orbit-toggle]').click()`);
        await sleep(160);
        const pausedA = await orbitSig();
        const pausedLabel = await cdp.eval(`document.querySelector('[data-orbit-toggle]').textContent.trim()`);
        await sleep(440);
        const pausedB = await orbitSig();
        add('home: Pause motion control stops the animation', pausedLabel === 'Resume motion' && pausedA === pausedB, `button label "${pausedLabel}"; frame ${pausedA === pausedB ? 'held' : 'kept changing'}`);
        await cdp.eval(`document.querySelector('[data-orbit-toggle]').click()`);
        await sleep(180);
        const resumedA = await orbitSig();
        const resumedLabel = await cdp.eval(`document.querySelector('[data-orbit-toggle]').textContent.trim()`);
        await sleep(440);
        const resumedB = await orbitSig();
        add('home: Resume motion control restarts the animation', resumedLabel === 'Pause motion' && resumedA !== resumedB, `button label "${resumedLabel}"; frame ${resumedA !== resumedB ? 'advancing' : 'stuck'}`);
        const siCopy = await cdp.eval(`(() => { const t = document.querySelector('#app').innerText; return { si: t.includes('Super Intelligence'), noOracle: t.includes('no oracle'), ai: t.includes('AI coding agent'), cite: t.includes('Guidebook, October 2026, p. 3') }; })()`);
        add('home: SI (Super Intelligence) framing, guidebook citation, and AI-assistance disclosure shown', siCopy.si && siCopy.noOracle && siCopy.ai && siCopy.cite, JSON.stringify(siCopy));
      }
    }
    const fontFamily = routeInfo.home.fonts;
    add('self-hosted Geist font is applied to the hero heading', /Geist Variable/.test(fontFamily), fontFamily);
    const fontsLoaded = await cdp.eval(`[...document.fonts].filter(f => f.status === 'loaded').map(f => f.family + ' ' + f.weight)`);
    add('self-hosted fonts reported loaded by the browser', fontsLoaded.some((f) => /Geist/.test(f)) && fontsLoaded.some((f) => /Plex/.test(f)), [...new Set(fontsLoaded)].join('; '));

    /* ---------------- Benchmarks: System A region ---------------- */
    await cdp.eval(`location.hash = '#/benchmarks'`);
    await poll(() => cdp.eval(`!!document.querySelector('#system-a')`), 8000, 'benchmarks system A section');
    const sysA = await cdp.eval(`(() => { const t = document.querySelector('#system-a').innerText; return { hasAuroc: t.includes('AUROC 1.00'), hasRecall: t.includes('40 of 40'), hasAbstain: t.includes('0.0%'), hasBaseline: t.includes('AUROC 0.73') && /heuristic-only rule failed/i.test(t), hasNotYet: /not yet measured/i.test(t), hasHonest: /not “100% accurate”|not.*100% accurate/i.test(t) && /not evidence of real-world/i.test(t), hasConfound: /class.*confound|formats are confounded/i.test(t) && /model selection/i.test(t), text: t }; })()`);
    add('Benchmarks System A shows measured on-device AI AUROC, recall, abstention', sysA.hasAuroc && sysA.hasRecall && sysA.hasAbstain, 'AUROC 1.00, 40/40 detected, 0.0% abstained');
    add('Benchmarks System A no longer says "Not yet measured"', !sysA.hasNotYet, 'measured result displayed');
    add('Benchmarks System A shows archived failed heuristic baseline (AUROC 0.73)', sysA.hasBaseline, 'archived 0/40 recall baseline present');
    add('Benchmarks System A states small-sample, confound, model-selection, and not-100%-accurate limits', sysA.hasHonest && sysA.hasConfound, 'limits callouts present');
    await cdp.eval(`(() => { const el = document.querySelector('#system-a'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 86); })()`);
    await sleep(300);
    await cdp.shot(path.join(SHOTS, 'benchmarks-system-a.png'));

    /* ---------------- Console: synthetic logs, explanation, adversarial, refusal ---------------- */
    await cdp.eval(`location.hash = '#/console'`);
    await poll(() => cdp.eval(`!!document.querySelector('[data-action="load-sample-logs"]')`), 8000, 'console view');
    await cdp.eval(`document.querySelector('[data-action="load-sample-logs"]').click()`);
    const logs = await poll(() => cdp.eval(`(() => { const alerts = document.querySelectorAll('.alert'); const t = document.querySelector('#app').innerText; return alerts.length >= 2 && /SYNTHETIC/i.test(t) ? { alerts: alerts.length } : null; })()`), 10000, 'sample log analysis');
    add('Console: synthetic sample logs produce alert cards', logs.alerts >= 2, `${logs.alerts} alert cards`);
    await cdp.eval('window.scrollTo(0, 0)');
    await sleep(250);
    await cdp.shot(path.join(SHOTS, 'console-logs.png'));
    await cdp.eval(`document.querySelector('[data-action="explain-alert"]').click()`);
    const expl = await poll(() => cdp.eval(`(() => { const t = document.querySelector('#app').innerText; return /evidence-bound check passed/i.test(t) ? { ok: true } : null; })()`), 8000, 'alert explanation');
    add('Console: Explain restates evidence with six fields and passes the explanation verifier', expl.ok, 'Evidence-bound check passed');
    await sleep(350);
    await cdp.shot(path.join(SHOTS, 'console-explained.png'));
    await cdp.eval(`document.querySelector('[data-action="run-adversarial"]').click()`);
    const adv = await poll(() => cdp.eval(`(() => { const t = document.querySelector('#app').innerText; return /4\\/4/.test(t) ? { ok: true } : null; })()`), 8000, 'adversarial self-test');
    add('Console: adversarial self-test refuses 4/4', adv.ok, '4/4 refusals');
    await cdp.eval(`document.querySelector('[data-action="ask-chip"][data-q*="one overall trust score"]').click()`);
    const refusal = await poll(() => cdp.eval(`(() => { const t = document.querySelector('#app').innerText; return /No combined score exists/i.test(t) ? { ok: true } : null; })()`), 8000, 'score refusal');
    add('Console: "one trust score" request is refused', refusal.ok, 'No combined score exists');

    /* ---------------- Console: real on-device AI demo analysis ---------------- */
    const aiRun = await cdp.eval(`(async () => {
      const sleep = (ms) => new Promise(r => setTimeout(r, ms));
      const waitFor = async (fn, ms, label) => {
        const t0 = Date.now();
        while (Date.now() - t0 < ms) { const v = fn(); if (v) return v; await sleep(150); }
        throw new Error('timeout: ' + label);
      };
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
          runtime: pairs['Runtime'] || '',
          model: pairs['Model'] || '',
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
          if (sec && /did not produce a usable score|Analysis failed|Could not/.test(sec.innerText) && !/Analyzing…/.test(sec.innerText)) return p;
          return null;
        }, 60000, 'AI analysis ' + action);
      };
      const real = await runDemo('load-demo-real', 'demo_real_portrait.jpg');
      const synth = await runDemo('load-demo-synthetic', 'demo_synthetic_face.jpg');
      return { real, synth };
    })()`, true);
    const aiRealOk = aiRun.real.done && aiRun.real.cls === 'clear' && /No manipulation detected/i.test(aiRun.real.verdict) && aiRun.real.prob > 0 && aiRun.real.prob <= 0.35;
    const aiSynthOk = aiRun.synth.done && aiRun.synth.cls === 'detected' && /Evidence of manipulation detected/i.test(aiRun.synth.verdict) && aiRun.synth.prob >= 0.65 && aiRun.synth.prob <= 1;
    add('Console: demo real portrait runs real on-device AI → clear (prob ≤ 0.35)', aiRealOk, JSON.stringify(aiRun.real));
    add('Console: demo synthetic face runs real on-device AI → detected (prob ≥ 0.65)', aiSynthOk, JSON.stringify(aiRun.synth));
    add('Console: AI probability and signal checklist are shown separately, never averaged', aiRun.real.checklist !== '' && aiRun.synth.checklist !== '' && aiRun.real.noAverage && aiRun.synth.noAverage && /ms inference/.test(aiRun.real.timing) && /ms inference/.test(aiRun.synth.timing), `real checklist ${aiRun.real.checklist} score ${aiRun.real.checklistScore}; synthetic checklist ${aiRun.synth.checklist} score ${aiRun.synth.checklistScore}`);
    await cdp.eval('window.scrollTo(0, document.querySelector("#sec-media").getBoundingClientRect().top + window.scrollY - 86)');
    await sleep(250);
    await cdp.shot(path.join(SHOTS, 'console-ai-synthetic.png'));

    /* ---------------- Verify: demo card + verification ---------------- */
    await cdp.eval(`location.hash = '#/verify'`);
    await poll(() => cdp.eval(`!!document.querySelector('[data-action="prepare-demo"]')`), 8000, 'verify view');
    await cdp.eval(`document.querySelector('[data-action="prepare-demo"]').click()`);
    await poll(() => cdp.eval(`!!document.querySelector('[data-action="verify-last"]')`), 8000, 'demo card ready');
    await cdp.eval(`document.querySelector('[data-action="verify-last"]').click()`);
    const verified = await poll(() => cdp.eval(`(() => { const t = document.querySelector('#app').innerText; return /Valid signature and matching file hash/i.test(t) ? { ok: true } : null; })()`), 10000, 'card verification');
    add('Verify: demo card verifies with valid signature and matching hash', verified.ok, 'Valid signature and matching file hash');
    await cdp.eval('window.scrollTo(0, 0)');
    await sleep(300);
    await cdp.shot(path.join(SHOTS, 'verify.png'));

    await sleep(300);
    const desktopErrors = errorsNow();
    add('Desktop: zero console errors or uncaught exceptions', desktopErrors.length === 0, `${desktopErrors.length} error event(s)`);

    /* ---------------- mobile pass ---------------- */
    const mobileRoutes = ['home', 'console', 'benchmarks', 'download'];
    const mobileInfo = [];
    for (const name of mobileRoutes) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
      await cdp.send('Page.navigate', { url: base + '#/' + name });
      await poll(() => cdp.eval(`(() => { const t = document.querySelector('#app')?.innerText || ''; return t.length > 200; })()`), 15000, `mobile ${name}`);
      await cdp.eval('window.scrollTo(0, 0)');
      await sleep(350);
      const info = await cdp.eval(`(() => { const de = document.documentElement; const h = document.querySelector('.hero h1'); return { overflow: de.scrollWidth - de.clientWidth, width: window.innerWidth, h1Size: h ? getComputedStyle(h).fontSize : null }; })()`);
      mobileInfo.push({ route: name, ...info });
      add(`mobile (390px) #/${name}: no horizontal overflow`, info.overflow <= 1, `scrollWidth - clientWidth = ${info.overflow}px`);
      if (name === 'home') {
        const orb = await cdp.eval(`(() => { const c = document.querySelector('#orbit'); if (!c) return null; const r = c.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right) }; })()`);
        add('mobile (390px) #/home: lattice canvas fits the viewport', !!orb && orb.w > 250 && orb.w <= 390 && orb.h >= 240 && orb.right <= 391, orb ? `${orb.w}x${orb.h}px, right edge ${orb.right}px` : 'missing');
      }
      await cdp.shot(path.join(SHOTS, `mobile-${name}.png`));
    }
    const mobileErrors = errorsNow().slice(desktopErrors.length);
    add('Mobile pass: zero console errors or uncaught exceptions', mobileErrors.length === 0, `${mobileErrors.length} error event(s)`);

    const all = checks.filter((c) => !c.name.startsWith('Desktop: zero') && !c.name.startsWith('Mobile pass'));
    const receipt = {
      schema: 'solus.site_verification/1',
      ranAt: new Date().toISOString(),
      baseUrl: base,
      browser: versionInfo.Browser || 'unknown',
      viewport: { desktop: '1440x1000', mobile: '390x844 @2x' },
      runtime: { node: process.version, os: `${os.platform()} ${os.release()}` },
      summary: { passed: checks.filter((c) => c.pass).length, total: checks.length, allPassed: checks.every((c) => c.pass) },
      desktopConsoleErrors: desktopErrors.length,
      mobileConsoleErrors: mobileErrors.length,
      systemASectionText: sysA.text.slice(0, 1200),
      mobile: mobileInfo,
      checks,
    };
    fs.writeFileSync(EVIDENCE, JSON.stringify(receipt, null, 2));
    console.log(`\n=== Solus site verification: ${receipt.summary.passed}/${receipt.summary.total} passed (${receipt.browser}) ===`);
    for (const c of checks) console.log(`${c.pass ? 'PASS' : 'FAIL'}  ${c.name} — ${c.detail || ''}`);
    if (desktopErrors.length || mobileErrors.length) {
      console.log('Error events:', JSON.stringify([...desktopErrors, ...mobileErrors].slice(0, 6), null, 1).slice(0, 3000));
    }
    console.log(`Wrote ${EVIDENCE}`);
    console.log(`Screenshots in ${SHOTS}`);
    if (!receipt.summary.allPassed) process.exitCode = 1;
  } finally {
    if (cdp) { try { await cdp.send('Browser.close'); } catch { /* ignore */ } cdp.close(); }
    try { child.kill(); } catch { /* ignore */ }
    if (process.platform === 'win32') { try { spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* ignore */ } }
    await sleep(300);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
  }
}

main().catch((err) => { console.error(err.stack || String(err)); process.exit(1); });
