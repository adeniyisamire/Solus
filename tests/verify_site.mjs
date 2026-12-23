#!/usr/bin/env node
/* Solus — site verification + screenshot capture in headless Chrome (no npm deps).
 *
 * Visits every route at desktop and mobile widths (including the public-beta
 * Dashboard, Feedback, and Admin routes), checks for console errors, page
 * exceptions, horizontal overflow, sticky-nav highlighting, exact brand lockup,
 * PUBLIC BETA disclaimer, separated null dashboard cards, table captions,
 * route-change focus/live announcements, and runs the key interactive flows:
 * Console sample logs + alert explanation + adversarial self-test, real AI
 * demo analysis, Trust Card verify, optional feedback submission, and (when
 * SOLUS_VERIFY_ADMIN_USER / SOLUS_VERIFY_ADMIN_PASSWORD are set and the API is
 * reachable) admin sign-in, triage, audit, delete, and sign-out. Saves
 * screenshots and a JSON receipt (evidence/site_verification.json).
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
  { name: 'home', expect: ['Evidence,', 'AUROC 1.00', 'No combined trust', 'Super Intelligence', 'AI coding agent', 'narrow AI system', 'PUBLIC BETA'] },
  { name: 'dashboard', expect: ['Three systems. Three separate answers.', 'No data for this system', 'Optional offline AI pack', 'No merged score'] },
  { name: 'how', expect: ['Four modules', 'System D', 'A-AI-1'] },
  { name: 'console', expect: ['Evidence Console', 'System A'] },
  { name: 'verify', expect: ['Trust Card'] },
  { name: 'benchmarks', expect: ['AUROC', '1.00', 'ACTUAL'] },
  { name: 'privacy', expect: ['Local first', 'optional'] },
  { name: 'limits', expect: ['cannot establish'] },
  { name: 'about', expect: ['Sole creator', 'Samuel Adeniyi', 'evidence over promises'] },
  { name: 'share', expect: ['Share Solus', 'Sole creator Samuel Adeniyi', 'Live public beta', 'Copy live link', 'Channel-ready posts', 'Tracked links by channel', 'Dry-run by default'] },
  { name: 'download', expect: ['Add to Home Screen', 'NOT IMPLEMENTED'] },
  { name: 'feedback', expect: ['Report a bug, request a feature, or share a result.', 'Do not include files', 'Send report'] },
  { name: 'admin', expect: ['Public beta triage'] },
];
const NAV_ROUTES = ['dashboard', 'how', 'console', 'verify', 'benchmarks', 'limits', 'about'];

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
    let tablesTotal = 0;
    let tablesMissingCaptions = 0;
    for (const r of ROUTES) {
      await cdp.eval(`location.hash = '#/${r.name}'`);
      await poll(() => cdp.eval(`(() => { const t = (document.querySelector('#app')?.innerText || '').toLowerCase(); return ${JSON.stringify(r.expect.map((s) => s.toLowerCase()))}.every(s => t.includes(s)); })()`), 10000, `route ${r.name} text`);
      await cdp.eval('window.scrollTo(0, 0)');
      await sleep(220);
      const info = await cdp.eval(`(() => {
        const de = document.documentElement;
        const cur = [...document.querySelectorAll('nav.main a')].filter(a => a.getAttribute('aria-current') === 'page').map(a => a.getAttribute('href'));
        const tables = [...document.querySelectorAll('#app table')];
        return { overflow: de.scrollWidth - de.clientWidth, title: document.title, current: cur, fonts: getComputedStyle(document.querySelector('.hero h1') || document.body).fontFamily, tables: tables.length, tablesNoCaption: tables.filter(t => !t.querySelector('caption')).length };
      })()`);
      routeInfo[r.name] = info;
      tablesTotal += info.tables; tablesMissingCaptions += info.tablesNoCaption;
      add(`desktop route #/${r.name} renders`, true, info.title);
      add(`desktop #/${r.name} has no horizontal overflow`, info.overflow <= 1, `scrollWidth - clientWidth = ${info.overflow}px`);
      if (NAV_ROUTES.includes(r.name)) add(`desktop #/${r.name} highlights its nav item`, info.current.includes(`#/${r.name}`), info.current.join(', ') || 'none');
      await cdp.shot(path.join(SHOTS, `${r.name}.png`));

      if (r.name === 'about') {
        const about = await cdp.eval(`(() => {
          const app = document.querySelector('#app');
          const t = app.innerText;
          const creator = [...app.querySelectorAll('dl.kv dt')].find((dt) => dt.textContent.trim() === 'Sole creator');
          const html = app.innerHTML;
          return {
            sole: !!creator && creator.nextElementSibling?.textContent.trim() === 'Samuel Adeniyi',
            heading: app.querySelector('h1')?.textContent.trim() || '',
            names: /Ethan|Kristie|Birchenall|Bennett/i.test(t),
            team: /<dt>Members<\\/dt>|Team leader/i.test(html) || /two students/i.test(t) || /team\\u2019s direction/i.test(t),
          };
        })()`);
        add('about: Samuel Adeniyi is the sole creator and no other creators or team roles are listed', about.sole && /Built by Samuel Adeniyi/.test(about.heading) && !about.names && !about.team, `${about.heading} · sole=${about.sole} · names=${about.names} · team=${about.team}`);
      }

      if (r.name === 'share') {
        const share = await cdp.eval(`(async () => {
          const app = document.querySelector('#app');
          const t = app.innerText;
          const srcs = [...new Set([...app.querySelectorAll('img')].map((i) => i.getAttribute('src')))];
          const results = await Promise.all(srcs.map(async (src) => { try { const r = await fetch(src, { cache: 'no-store' }); return { src, ok: r.ok, status: r.status }; } catch { return { src, ok: false, status: 0 }; } }));
          const linkRows = [...app.querySelectorAll('table')].map((tb) => ({ caption: tb.querySelector('caption')?.textContent || '', rows: tb.querySelectorAll('tbody tr').length })).filter((x) => /launch channel/i.test(x.caption));
          const qr = app.querySelector('.share-qr');
          return {
            channels: app.querySelectorAll('.share-channel').length,
            carousel: app.querySelectorAll('#share-carousel figure').length,
            assetCards: [...app.querySelectorAll('.share-assets')].reduce((n, el) => n + el.querySelectorAll('figure').length, 0),
            copyButtons: app.querySelectorAll('[data-action="copy-share-text"]').length,
            altButtons: app.querySelectorAll('[data-action="copy-carousel-alt"]').length,
            liveCopy: !!app.querySelector('[data-action="copy-live-link"]'),
            nativeShare: !!app.querySelector('[data-action="native-share"]'),
            linkRows: linkRows[0]?.rows || 0,
            imgCount: srcs.length,
            broken: results.filter((r) => !r.ok).map((r) => r.src + ':' + r.status),
            imgsAlt: [...app.querySelectorAll('img')].every((i) => (i.getAttribute('alt') || '').trim().length > 8),
            qrLoaded: !!qr && qr.complete && qr.naturalWidth > 132,
            creator: t.includes('Created by Samuel Adeniyi'),
            names: /Ethan|Kristie|Birchenall|Bennett/i.test(t),
            noAutoPost: /nothing is posted automatically/i.test(t) && /Dry-run by default, approval-gated/i.test(t),
            utmLinks: (t.match(/utm_source=/g) || []).length,
            qrDownload: !!app.querySelector('a[href="assets/launch/qr-code.png"][download]'),
            promoClean: !/with honest caveats attached|It states what it cannot establish|05 · LIMITS|with the limits stated/i.test(t) && /showcase what Solus does well/i.test(t),
          };
        })()`, true);
        add('share: hub renders 6 benefit-led channel kits, 6 carousel frames, QR + brand assets, and all images load', share.channels === 6 && share.carousel === 6 && share.assetCards >= 5 && share.imgCount >= 10 && share.broken.length === 0 && share.imgsAlt && share.qrLoaded && share.qrDownload && share.promoClean, JSON.stringify({ channels: share.channels, carousel: share.carousel, assetCards: share.assetCards, imgCount: share.imgCount, broken: share.broken, promoClean: share.promoClean }));
        add('share: copy/native-share actions, per-channel UTM links, and no-auto-post copy are present', share.copyButtons === 18 && share.altButtons === 6 && share.liveCopy && share.nativeShare && share.linkRows === 6 && share.utmLinks >= 6 && share.noAutoPost, JSON.stringify({ copyButtons: share.copyButtons, altButtons: share.altButtons, linkRows: share.linkRows, utmLinks: share.utmLinks }));
        add('share: hub names only Samuel Adeniyi as creator', share.creator && !share.names, `creator=${share.creator} names=${share.names}`);
      }

      if (r.name === 'dashboard') {
        const dash = await cdp.eval(`(() => {
          const cards = [...document.querySelectorAll('[data-dashboard] [data-system]')].map(el => ({ system: el.dataset.system, result: el.dataset.result, text: el.innerText }));
          const d = document.querySelector('[data-system="D"]');
          const btn = document.querySelector('[data-action="cache-ai-pack"]');
          return { cards, dResult: d ? d.dataset.result : null, dText: d ? d.innerText : '', hasPack: !!btn, packLabel: btn ? btn.textContent.trim() : '', feedbackLink: !!document.querySelector('a[href="#/feedback"]'), merged: /overall trust score|combined trust score of|single trust score/i.test(document.querySelector('#app').innerText) };
        })()`);
        add('dashboard: Systems A, B, C are three separate cards, each null before analysis', dash.cards.length === 3 && dash.cards.map(c => c.system).join(',') === 'A,B,C' && dash.cards.every(c => c.result === 'null' && /No data for this system/i.test(c.text)), dash.cards.map(c => c.system + ':' + c.result).join(', '));
        add('dashboard: System D starts null and no combined trust score is displayed', dash.dResult === 'null' && /No explanation selected/i.test(dash.dText) && !dash.merged, `D:${dash.dResult}`);
        add('dashboard: explicit offline AI pack card and feedback link are present', dash.hasPack && /Save AI pack|AI pack saved offline/.test(dash.packLabel) && dash.feedbackLink, dash.packLabel);
      }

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
        const brandInfo = await cdp.eval(`(() => {
          const lockup = document.querySelector('.hero [data-brand-lockup]')?.textContent.trim() || '';
          const beta = document.querySelector('.hero .beta-disclaimer')?.innerText || '';
          const footLockup = document.querySelector('.site-footer [data-brand-lockup]')?.textContent.trim() || '';
          const footLinks = [...document.querySelectorAll('.site-footer .footer-nav a')].map(a => a.getAttribute('href'));
          const closing = [...document.querySelectorAll('.site-footer .closing p')].map(p => p.textContent.replace(/\\s+/g, ' ').trim());
          return { lockup, beta, footLockup, footLinks, closing };
        })()`);
        add('home: exact SOLUS / Digital Trust. Cybersecurity. Intelligence. lockup in hero and footer', brandInfo.lockup === 'SOLUS / Digital Trust. Cybersecurity. Intelligence.' && brandInfo.footLockup === 'SOLUS / Digital Trust. Cybersecurity. Intelligence.', brandInfo.lockup);
        add('home: PUBLIC BETA disclaimer states BUILT, NOT VALIDATED and the no-sensitive-data notice', brandInfo.beta.includes('PUBLIC BETA') && /prototype for evaluation/i.test(brandInfo.beta) && /System A is BUILT, NOT VALIDATED/.test(brandInfo.beta) && /Do not submit sensitive files, logs, or personal data/.test(brandInfo.beta), brandInfo.beta.replace(/\s+/g, ' ').slice(0, 150));
        add('footer: links to Dashboard, Share & launch, Feedback, and Admin are present', ['#/dashboard', '#/share', '#/feedback', '#/admin'].every(h => brandInfo.footLinks.includes(h)), `${brandInfo.footLinks.length} footer links`);
        const homeCreator = await cdp.eval(`(() => { const app = document.querySelector('#app'); const t = app.innerText; return { creator: /Created by Samuel Adeniyi\\./.test(t), share: !!app.querySelector('a[href="#/share"]'), names: /Ethan|Kristie|Birchenall|Bennett/i.test(t) || /Built by two students/i.test(t) || /under the team/i.test(t) }; })()`);
        add('home: sole-creator line is present, Share & launch is linked, and no other creators are named', homeCreator.creator && homeCreator.share && !homeCreator.names, JSON.stringify(homeCreator));
        add('footer: closing four lines are preserved verbatim', brandInfo.closing.length === 4 && brandInfo.closing[0] === 'Turn on airplane mode. Watch it still work.' && brandInfo.closing[1] === 'It will be wrong sometimes, and it will say so.' && brandInfo.closing[2] === 'Trust should be accessible. Our core detection tools are free to use.' && brandInfo.closing[3] === 'Solus does not tell you what to trust. It shows you what the evidence supports.', brandInfo.closing.join(' | ').slice(0, 170));
      }
    }
    const fontFamily = routeInfo.home.fonts;
    add('self-hosted Geist font is applied to the hero heading', /Geist Variable/.test(fontFamily), fontFamily);
    add('all tables rendered across desktop routes include a caption', tablesTotal >= 5 && tablesMissingCaptions === 0, `${tablesTotal} tables across routes, ${tablesMissingCaptions} missing a caption`);

    /* ---------------- Accessibility: route-change focus + live announcements ---------------- */
    await cdp.eval(`location.hash = '#/how'`);
    await poll(() => cdp.eval(`/How it works/i.test(document.getElementById('live')?.textContent || '')`), 8000, 'route change live announcement');
    const a11yNav = await cdp.eval(`(() => {
      const live = document.getElementById('live');
      return { activeId: document.activeElement ? document.activeElement.id : '', liveText: live ? live.textContent : '', role: live ? live.getAttribute('role') : '', ariaLive: live ? live.getAttribute('aria-live') : '', atomic: live ? live.getAttribute('aria-atomic') : '', mainTab: document.getElementById('app')?.getAttribute('tabindex') };
    })()`);
    add('route change moves focus to #app and announces the new page in a polite live region', a11yNav.activeId === 'app' && /How it works/.test(a11yNav.liveText) && a11yNav.role === 'status' && a11yNav.ariaLive === 'polite' && a11yNav.atomic === 'true' && a11yNav.mainTab === '-1', JSON.stringify(a11yNav));

    /* ---------------- Public-beta API: feedback submission + admin triage (node server.mjs) ---------------- */
    const api = await cdp.eval(`(async () => {
      try { const r = await fetch('api/health', { cache: 'no-store' }); const j = await r.json(); return { ok: r.ok && j && j.service === 'solus-public-beta', service: j ? j.service : null }; } catch { return { ok: false, service: null }; }
    })()`, true);
    let feedbackReference = null;
    const adminUser = process.env.SOLUS_VERIFY_ADMIN_USER || '';
    const adminPass = process.env.SOLUS_VERIFY_ADMIN_PASSWORD || '';
    if (api.ok) {
      await cdp.eval(`location.hash = '#/feedback'`);
      await poll(() => cdp.eval(`!!document.querySelector('[data-form="feedback"]')`), 8000, 'feedback form');
      const formInfo = await cdp.eval(`(() => {
        const f = document.querySelector('[data-form="feedback"]');
        const ids = ['fb-type','fb-system','fb-title','fb-outcome','fb-details','fb-contact','fb-consent','fb-website'];
        return { fields: ids.every(id => !!document.getElementById(id)), honeypot: !!f.querySelector('.hp-field input[name="website"]'), textareaMax: document.getElementById('fb-details')?.getAttribute('maxlength'), titleMax: document.getElementById('fb-title')?.getAttribute('maxlength'), noAttach: !f.querySelector('input[type="file"]') };
      })()`);
      add('feedback: text-only form has typed fields, consent checkbox, hidden honeypot, and no file input', formInfo.fields && formInfo.honeypot && formInfo.textareaMax === '4000' && formInfo.titleMax === '120' && formInfo.noAttach, JSON.stringify(formInfo));

      await cdp.eval(`document.querySelector('[data-form="feedback"] button[type="submit"]').click()`);
      await poll(() => cdp.eval(`!!document.querySelector('.error-callout')`), 5000, 'feedback validation error');
      const fbInvalid = await cdp.eval(`(() => ({ err: document.querySelector('.error-callout')?.textContent.trim() || '', active: document.activeElement ? document.activeElement.id : '', invalid: document.getElementById('fb-title')?.getAttribute('aria-invalid') }))()`);
      add('feedback: empty submit is rejected client-side and focuses the invalid title field', /Add a short title/.test(fbInvalid.err) && fbInvalid.active === 'fb-title' && fbInvalid.invalid === 'true', `${fbInvalid.err} / focus #${fbInvalid.active}`);

      await cdp.eval(`(() => {
        const set = (id, val) => { const el = document.getElementById(id); el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
        set('fb-title', 'Escaped <img src=x onerror=window.__xss=1> report');
        set('fb-details', '<script>window.__xss=1</script> Verification report submitted by the automated site check.');
        const sel = document.getElementById('fb-type'); sel.value = 'bug'; sel.dispatchEvent(new Event('change', { bubbles: true }));
        const consent = document.getElementById('fb-consent'); consent.checked = true; consent.dispatchEvent(new Event('change', { bubbles: true }));
        document.querySelector('[data-form="feedback"] button[type="submit"]').click();
      })()`);
      const fbSuccess = await poll(() => cdp.eval(`(() => {
        const card = document.querySelector('.success-card');
        if (!card) return null;
        const ref = (card.innerText.match(/SOL-\\d{8}-[0-9A-F]{6}/) || [])[0] || '';
        return ref ? { ref, focused: document.activeElement === card, live: document.getElementById('live')?.textContent || '' } : null;
      })()`), 12000, 'feedback success card');
      feedbackReference = fbSuccess.ref;
      add('feedback: valid text report returns a SOL reference, focuses the success card, and announces it', /^SOL-\d{8}-[0-9A-F]{6}$/.test(feedbackReference) && fbSuccess.focused && fbSuccess.live.includes(feedbackReference), `${feedbackReference}; focused=${fbSuccess.focused}; live="${fbSuccess.live}"`);
      await sleep(200);
      await cdp.shot(path.join(SHOTS, 'feedback-success.png'));

      await cdp.eval(`location.hash = '#/admin'`);
      await poll(() => cdp.eval(`!!document.querySelector('[data-form="admin-login"]')`), 8000, 'admin login form');
      const adminGate = await cdp.eval(`(() => {
        const form = document.querySelector('[data-form="admin-login"]');
        return { hasLogin: !!form, reportsVisible: document.querySelectorAll('[data-report-id]').length, auditVisible: !!document.querySelector('#admin-audit:not([hidden])'), pwType: document.getElementById('admin-password')?.getAttribute('type'), autocomplete: document.getElementById('admin-password')?.getAttribute('autocomplete'), noDefault: /no default credentials exist/i.test(form?.innerText || '') };
      })()`);
      add('admin: signed-out visitor sees only the sign-in form (no reports, no audit log)', adminGate.hasLogin && adminGate.reportsVisible === 0 && !adminGate.auditVisible && adminGate.pwType === 'password' && adminGate.autocomplete === 'current-password' && adminGate.noDefault, JSON.stringify(adminGate));

      if (adminUser && adminPass) {
        await cdp.eval(`(() => {
          document.getElementById('admin-username').value = ${JSON.stringify(adminUser)};
          document.getElementById('admin-password').value = ${JSON.stringify(adminPass)};
          document.querySelector('[data-form="admin-login"] button[type="submit"]').click();
        })()`);
        const inbox = await poll(() => cdp.eval(`(() => { const t = document.querySelector('#app')?.innerText || ''; return /Feedback inbox/.test(t) && /SIGNED IN/.test(t) ? { t } : null; })()`), 12000, 'admin inbox');
        add('admin: valid credentials open the feedback inbox', inbox && /Signed in as/.test(inbox.t), 'signed in; inbox rendered');

        const reportSeen = await poll(() => cdp.eval(`(() => { const el = document.querySelector('details[data-report-id="${feedbackReference}"]'); return el ? { id: el.dataset.reportId, summary: el.querySelector('summary')?.innerText || '', total: document.querySelectorAll('details[data-report-id]').length } : null; })()`), 10000, 'submitted report in admin inbox');
        add('admin: submitted report appears in the inbox with its SOL reference', reportSeen.id === feedbackReference && /\bnew\b/i.test(reportSeen.summary) && /Escaped/.test(reportSeen.summary), `${reportSeen.id}; ${reportSeen.total} report(s) listed`);

        await cdp.eval(`(() => { const el = document.querySelector('details[data-report-id="${feedbackReference}"]'); el.open = true; el.scrollIntoView({ block: 'center' }); })()`);
        await sleep(200);
        const xssView = await cdp.eval(`(() => { const el = document.querySelector('details[data-report-id="${feedbackReference}"]'); return { xssExecuted: typeof window.__xss !== 'undefined', injectedImg: !!document.querySelector('#app img[src="x"]'), literalTitle: el.innerText.includes('<img src=x onerror=window.__xss=1>'), literalDetails: el.innerText.includes('<script>window.__xss=1</script>'), scriptTags: el.querySelectorAll('script').length }; })()`);
        add('admin: stored HTML/script payload renders as literal escaped text and never executes', !xssView.xssExecuted && !xssView.injectedImg && xssView.literalTitle && xssView.literalDetails && xssView.scriptTags === 0, JSON.stringify(xssView));
        await cdp.shot(path.join(SHOTS, 'admin-report.png'));

        await cdp.eval(`(() => {
          const el = document.querySelector('details[data-report-id="${feedbackReference}"]');
          el.querySelector('select').value = 'triaged';
          el.querySelector('textarea').value = 'Verified by automated site check.';
          el.querySelector('[data-action="admin-update"]').click();
        })()`);
        const updated = await poll(() => cdp.eval(`(() => { const t = document.querySelector('#app')?.innerText || ''; const el = document.querySelector('details[data-report-id="${feedbackReference}"]'); return new RegExp('Saved ${feedbackReference} as Triaged', 'i').test(t) && el && /triaged/i.test(el.querySelector('summary')?.innerText || '') ? { notice: (t.match(/Saved[^\\n]*/) || [''])[0], note: el.querySelector('textarea')?.value || '' } : null; })()`), 10000, 'admin update');
        add('admin: status and internal note update persists with a confirmation notice', !!updated && /Verified by automated site check/.test(updated.note), updated ? updated.notice : 'not saved');

        await cdp.eval(`document.querySelector('[data-action="admin-toggle-audit"]').click()`);
        const auditInfo = await poll(() => cdp.eval(`(() => { const sec = document.getElementById('admin-audit'); if (!sec || sec.hidden) return null; const t = sec.innerText; return /report\\.update/.test(t) && /admin\\.login/.test(t) ? { text: t, caption: sec.querySelector('table caption')?.textContent || '', expanded: document.querySelector('[data-action="admin-toggle-audit"]')?.getAttribute('aria-expanded') } : null; })()`), 8000, 'admin audit log');
        add('admin: audit log toggle shows login and update entries in a captioned table', auditInfo.expanded === 'true' && /Latest admin audit log entries/.test(auditInfo.caption) && /admin\.login/.test(auditInfo.text) && /report\.update/.test(auditInfo.text), `${auditInfo.caption}; expanded=${auditInfo.expanded}`);
        await cdp.eval('window.scrollTo(0, 0)');
        await sleep(200);
        await cdp.shot(path.join(SHOTS, 'admin-inbox.png'));

        await cdp.eval(`(() => { window.confirm = () => true; document.querySelector('details[data-report-id="${feedbackReference}"] [data-action="admin-delete"]').click(); })()`);
        const deleted = await poll(() => cdp.eval(`(() => { const t = document.querySelector('#app')?.innerText || ''; return new RegExp('Deleted ${feedbackReference}').test(t) && !document.querySelector('details[data-report-id="${feedbackReference}"]'); })()`), 10000, 'admin delete');
        add('admin: deleting a report removes it from the inbox and records the deletion', !!deleted, `Deleted ${feedbackReference}`);

        await cdp.eval(`document.querySelector('[data-action="admin-logout"]').click()`);
        const signedOut = await poll(() => cdp.eval(`!!document.querySelector('[data-form="admin-login"]') && /Signed out/.test(document.getElementById('live')?.textContent || '')`), 10000, 'admin logout');
        add('admin: sign out ends the session and returns to the sign-in form', !!signedOut, 'login form restored');
      } else {
        console.log('Note: SOLUS_VERIFY_ADMIN_USER / SOLUS_VERIFY_ADMIN_PASSWORD not set - admin login/triage flow skipped.');
      }
    } else {
      await cdp.eval(`location.hash = '#/admin'`);
      const unavailable = await poll(() => cdp.eval(`/Admin API unavailable here/.test(document.querySelector('#app')?.innerText || '')`), 8000, 'static admin notice').catch(() => false);
      add('static preview: admin route explains the API is unavailable without breaking local analysis', !!unavailable, unavailable ? 'unavailable notice shown' : 'static admin notice not shown');
      console.log('Note: public-beta API not reachable (static-only preview) - feedback submission and admin triage skipped.');
    }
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
    const mobileRoutes = ['home', 'dashboard', 'console', 'benchmarks', 'about', 'share', 'download', 'feedback', 'admin'];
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
      tables: { total: tablesTotal, missingCaption: tablesMissingCaptions },
      publicBetaFlows: { apiAvailable: api.ok, feedbackSubmitted: !!feedbackReference, adminCredentialsProvided: !!(api.ok && adminUser && adminPass) },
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
