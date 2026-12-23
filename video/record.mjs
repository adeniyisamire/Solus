/* Record the Solus submission video scene-by-scene (real Chrome screencast, 1920x1080, local build).
 * Usage: node video/record.mjs [--only=s0,s1] [--force] [--list]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sleep, poll } from './cdp.mjs';
import { recordScene, buildCues, scrollTo } from './record_lib.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.SOLUS_BASE || 'http://127.0.0.1:8080';
const TMP = process.env.SOLUS_VIDEO_TMP || 'C:/Users/Adeni/AppData/Local/Temp/opencode/solus_video';
const OVERLAY_SRC = fs.readFileSync(path.join(ROOT, 'overlay.js'), 'utf8');
const TIMELINE = JSON.parse(fs.readFileSync(path.join(ROOT, 'timeline.json'), 'utf8'));
const CUES = buildCues(TIMELINE);
const TOTAL = TIMELINE.total;

const args = process.argv.slice(2);
const only = (args.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').map((s) => s.trim()).filter(Boolean);
const force = args.includes('--force');
if (args.includes('--list')) { console.log('s0 s1 s2 s2b s3a s3b s4a s4b s5 s6 s7'); process.exit(0); }

/* ------------------------------ selector helpers ------------------------------ */
const sk = (s) => `document.querySelector(${JSON.stringify(s)})`;
const skIdx = (s, i) => `document.querySelectorAll(${JSON.stringify(s)})[${i}]`;
const byText = (sel, text) => `[...document.querySelectorAll(${JSON.stringify(sel)})].find(e => e.textContent.includes(${JSON.stringify(text)}))`;
const byHeading = (sel, tag, text) => `[...document.querySelectorAll(${JSON.stringify(sel)})].find(e => e.querySelector(${JSON.stringify(tag)}) && e.querySelector(${JSON.stringify(tag)}).textContent.includes(${JSON.stringify(text)}))`;

const AI_PANEL = byHeading('#sec-media .panel', 'h3', 'On-device AI evidence');
const CHECKLIST_PANEL = byHeading('#sec-media .panel', 'h3', 'Supporting signal checks');
const ASK_BOX = byHeading('#sec-reports .panel', 'h3', 'Ask about');
const ASK_ANSWER = `[...document.querySelectorAll('#sec-reports .panel .panel')].find(p => p.textContent.includes('No combined score exists'))`;
const EXPORT_CARD = byHeading('main .card', 'h3', 'Separated report export');
const TAMPER_CARD = byHeading('main .card', 'h3', 'Tamper tests');
const ALERTS_PANEL = byHeading('#sec-security .panel', 'h3', 'Alerts');
const SYSTEM_A_CARDS = 'document.querySelectorAll("main .grid.three .card")';
const SYS_D_PANEL = byHeading('main .panel', 'h3', 'Evidence-bound explanation');
const CANNOT_SECTION = byHeading('main section.section', 'h2', 'cannot establish');

/* ------------------------------ chrome helpers ------------------------------ */
async function docTop(ctx, elExpr) {
  const top = await ctx.cdp.eval(`(() => { const el = (${elExpr}); if (!el) return null; const r = el.getBoundingClientRect(); return Math.round(r.top + window.scrollY); })()`);
  if (top === null) throw new Error('scroll target not found: ' + elExpr.slice(0, 110));
  return top;
}

async function scrollEl(ctx, elExpr, offset = 100, dur = 650) {
  const top = await docTop(ctx, elExpr);
  return scrollTo(ctx.cdp, Math.max(0, top - offset), dur);
}

async function tap(ctx, sec, elExpr, { dx = 0, dy = 0, dur = 380, settle = 90 } = {}) {
  await ctx.until(sec);
  await ctx.ov.clickExpr(elExpr, dx, dy, dur);
  await sleep(dur + 40);
  await ctx.cdp.eval(`(() => {
    const el = (${elExpr});
    if (!el) throw new Error('tap target missing: ' + ${JSON.stringify(elExpr.slice(0, 100))});
    if (el.disabled) throw new Error('tap target disabled: ' + ${JSON.stringify(elExpr.slice(0, 100))});
    el.click();
    return true;
  })()`);
  await sleep(settle);
}

async function waitFor(ctx, expr, label, timeout = 20000, interval = 100) {
  return poll(() => ctx.cdp.eval(expr), timeout, label, interval);
}

async function setOffline(cdp, offline) {
  await cdp.send('Network.emulateNetworkConditions', {
    offline: !!offline, latency: offline ? 0 : 1,
    downloadThroughput: offline ? 0 : -1, uploadThroughput: offline ? 0 : -1,
  });
}

async function goHash(ctx, hash, readyExpr) {
  await ctx.ov.hideCursor();
  await ctx.cdp.eval(`location.hash = ${JSON.stringify(hash)}; true`);
  await poll(() => ctx.cdp.eval(`document.readyState === 'complete' && (${readyExpr})`), 15000, `route ${hash}`, 80);
  await ctx.cdp.eval('document.fonts && document.fonts.ready ? document.fonts.ready.then(() => true) : true', true).catch(() => {});
  await ctx.ov.restore(ctx.fracNow());
  await sleep(140);
}

async function waitScrollSettle(ctx, timeout = 4500) {
  const t0 = Date.now();
  let last = null, stable = 0;
  while (Date.now() - t0 < timeout) {
    const y = await ctx.cdp.eval('Math.round(window.scrollY)').catch(() => null);
    if (y !== null && y === last) { stable += 1; if (stable >= 3) return y; }
    else stable = 0;
    last = y;
    await sleep(100);
  }
  return last;
}

const playStage = async (ctx) => {
  await ctx.until(0.02);
  await ctx.cdp.eval('window.play(); true');
};

const warmAIModel = async (ctx) => {
  const t0 = Date.now();
  await ctx.cdp.eval(`import('/assets/js/media.js').then((m) => m.warmUpAIModel()).then(() => true)`, true);
  ctx.log(`AI model warmed up in ${((Date.now() - t0) / 1000).toFixed(2)}s (pre-recording)`);
};

/* ------------------------------ scenes ------------------------------ */
const SCENES = [
  {
    id: 's0', start: 0.00, end: 21.55, kind: 'stage', file: 'cold.html',
    tag: '01 · WHY THIS MATTERS', step: '01 / 11',
    ready: `typeof window.play === 'function'`,
    run: playStage,
  },
  {
    id: 's1', start: 21.55, end: 38.25, kind: 'stage', file: 'problem.html',
    tag: '02 · THREE DIFFERENT PROBLEMS', step: '02 / 11',
    ready: `typeof window.play === 'function'`,
    run: playStage,
  },
  {
    id: 's2', start: 38.25, end: 69.25, kind: 'live', route: '/how',
    tag: '03 · HOW IT WORKS', step: '03 / 11',
    ready: `!!document.querySelector('main .grid.three .card') && document.fonts.status === 'loaded'`,
    run: async (ctx) => {
      // s2a: four modules, three evidence systems (top of page)
      await ctx.until(5.50);
      // s2b: System A card (real vision transformer + separate checklist)
      await scrollEl(ctx, `${SYSTEM_A_CARDS}[0]`, 120, 720);
      await ctx.until(6.30);
      await ctx.ov.spotExpr(`${SYSTEM_A_CARDS}[0]`, 8);
      // s2c: System B card
      await ctx.until(12.10);
      await ctx.ov.spotExpr(`${SYSTEM_A_CARDS}[1]`, 8);
      // s2d: System C card
      await ctx.until(17.70);
      await ctx.ov.spotExpr(`${SYSTEM_A_CARDS}[2]`, 8);
      // s2e: System D explanation layer, then what each system cannot establish
      await ctx.until(21.15);
      await ctx.ov.unspot();
      await scrollEl(ctx, SYS_D_PANEL, 120, 760);
      await ctx.until(22.45);
      await ctx.ov.spotExpr(SYS_D_PANEL, 8);
      await ctx.until(27.65);
      await ctx.ov.unspot();
      await scrollEl(ctx, CANNOT_SECTION, 110, 760);
      await ctx.until(28.55);
      await ctx.ov.spotExpr(CANNOT_SECTION, 8);
      await ctx.until(30.75);
    },
  },
  {
    id: 's2b', start: 69.25, end: 89.25, kind: 'stage', file: 'separation.html',
    tag: '03 · THE CONTRIBUTION', step: '04 / 11',
    ready: `typeof window.play === 'function'`,
    run: playStage,
  },
  {
    id: 's3a', start: 89.25, end: 107.10, kind: 'live', route: '/console',
    tag: '04 · LIVE · REAL PORTRAIT · SYSTEM A', step: '05 / 11',
    ready: `!!document.querySelector('[data-action="load-demo-real"]') && document.fonts.status === 'loaded'`,
    prep: warmAIModel,
    run: async (ctx) => {
      const realBtn = sk('[data-action="load-demo-real"]');
      const analyzeBtn = sk('[data-action="analyze-media"]');
      // Load the real public-domain NASA portrait (click lands ~2.0s)
      await tap(ctx, 1.55, realBtn, { dur: 360, settle: 100 });
      await waitFor(ctx, `!!document.querySelector('[data-action="analyze-media"]') && !document.querySelector('[data-action="analyze-media"]').disabled`, 'real demo loaded', 8000, 70);
      // Analyze it on-device (click lands ~3.3s)
      await tap(ctx, 2.95, analyzeBtn, { dur: 360, settle: 80 });
      // Hide the cursor once the ripple has faded; wait for the real on-device result.
      await ctx.until(4.55);
      await ctx.ov.hideCursor();
      await waitFor(ctx, `!!document.querySelector('#sec-media .verdict h3') && !!(${AI_PANEL})`, 'real on-device verdict', 30000, 100);
      const resultAt = ctx.elapsed();
      ctx.log(`real result at +${resultAt.toFixed(2)}s: ${await ctx.cdp.eval(`document.querySelector('#sec-media .verdict h3').textContent + ' | ' + (${AI_PANEL}).textContent.replace(/\\s+/g,' ').slice(0,190)`)}`);
      await sleep(260);
      await scrollEl(ctx, sk('#sec-media .verdict'), 100, 650);
      // s3a2: the AI evidence panel says clear, probability near zero
      await ctx.until(Math.max(8.55, ctx.elapsed() + 0.15));
      await ctx.ov.spotExpr(sk('#sec-media .verdict'), 10);
      await ctx.until(Math.max(9.35, ctx.elapsed() + 0.75));
      await ctx.ov.spotExpr(AI_PANEL, 10);
      // s3a3: separate checklist panel abstains ("cannot determine")
      await ctx.until(12.65);
      await ctx.ov.unspot();
      await scrollEl(ctx, CHECKLIST_PANEL, 105, 650);
      await ctx.until(13.35);
      await ctx.ov.spotExpr(CHECKLIST_PANEL, 10);
      await ctx.until(17.55);
    },
  },
  {
    id: 's3b', start: 107.10, end: 122.15, kind: 'live', route: '/console',
    tag: '04 · LIVE · SYNTHETIC FACE · SYSTEM A', step: '06 / 11',
    ready: `!!document.querySelector('[data-action="load-demo-synthetic"]') && document.fonts.status === 'loaded'`,
    prep: warmAIModel,
    run: async (ctx) => {
      const synthBtn = sk('[data-action="load-demo-synthetic"]');
      const analyzeBtn = sk('[data-action="analyze-media"]');
      // Hover first, then load the clearly-labelled synthetic demo face (~2.0s)
      await ctx.until(0.85);
      await ctx.ov.moveToElExpr(synthBtn, 0, 0, 520);
      await tap(ctx, 1.55, synthBtn, { dur: 360, settle: 100 });
      await waitFor(ctx, `!!document.querySelector('[data-action="analyze-media"]') && !document.querySelector('[data-action="analyze-media"]').disabled`, 'synthetic demo loaded', 8000, 70);
      // Analyze (~3.3s)
      await tap(ctx, 2.95, analyzeBtn, { dur: 360, settle: 80 });
      await ctx.until(4.55);
      await ctx.ov.hideCursor();
      await waitFor(ctx, `!!document.querySelector('#sec-media .verdict h3') && !!(${AI_PANEL}) && (${AI_PANEL}).textContent.includes('0.999')`, 'synthetic on-device verdict', 30000, 100);
      const resultAt = ctx.elapsed();
      ctx.log(`synthetic result at +${resultAt.toFixed(2)}s: ${await ctx.cdp.eval(`document.querySelector('#sec-media .verdict h3').textContent + ' | ' + (${AI_PANEL}).textContent.replace(/\\s+/g,' ').slice(0,190)`)}`);
      await sleep(260);
      await scrollEl(ctx, sk('#sec-media .verdict'), 100, 650);
      // s3b2: detected, probability near one
      await ctx.until(Math.max(8.35, ctx.elapsed() + 0.15));
      await ctx.ov.spotExpr(sk('#sec-media .verdict'), 10);
      await ctx.until(Math.max(9.45, ctx.elapsed() + 0.80));
      await ctx.ov.spotExpr(AI_PANEL, 10);
      // Two separate panels, never averaged: checklist panel
      await ctx.until(11.85);
      await ctx.ov.unspot();
      await scrollEl(ctx, CHECKLIST_PANEL, 105, 650);
      await ctx.until(12.55);
      await ctx.ov.spotExpr(CHECKLIST_PANEL, 10);
      await ctx.until(14.75);
    },
  },
  {
    id: 's4a', start: 122.15, end: 135.35, kind: 'live', route: '/verify',
    tag: '05 · LIVE · TRUST CARD · SYSTEM B', step: '07 / 11',
    ready: `!!document.querySelector('[data-action="prepare-demo"]') && document.body.textContent.includes('Public key fingerprint') && document.fonts.status === 'loaded'`,
    run: async (ctx) => {
      const prepareBtn = sk('[data-action="prepare-demo"]');
      const verifyBtn = sk('[data-action="verify-last"]');
      const tamperBtn = sk('[data-action="tamper-field"]');
      // s4a1: prepare synthetic card, verify, valid signature + hash
      await ctx.until(1.25);
      await scrollEl(ctx, sk('#verify-panel'), 100, 700);
      await tap(ctx, 2.25, prepareBtn, { dur: 360, settle: 120 });
      await waitFor(ctx, `!!document.querySelector('[data-action="verify-last"]') && !document.querySelector('[data-action="verify-last"]').disabled`, 'demo card prepared', 12000, 80);
      await sleep(180);
      await ctx.ov.hideCursor();
      await scrollEl(ctx, sk('#verify-panel'), 95, 550);
      // Click "Verify latest signed card against its file" (~5.6s)
      await ctx.until(5.05);
      await tap(ctx, 5.05, sk('[data-action="verify-last"]'), { dur: 380, settle: 90 });
      await waitFor(ctx, `!!document.querySelector('#verify-panel .verdict h3') && document.querySelector('#verify-panel .verdict h3').textContent.includes('Valid signature')`, 'valid verdict', 10000, 80);
      const validAt = ctx.elapsed();
      ctx.log(`valid verdict at +${validAt.toFixed(2)}s: ${await ctx.cdp.eval(`document.querySelector('#verify-panel .verdict h3').textContent`)}`);
      await ctx.until(6.35);
      await ctx.ov.hideCursor();
      await scrollEl(ctx, sk('#verify-panel .verdict'), 100, 500);
      await ctx.until(6.98);
      await ctx.ov.spotExpr(sk('#verify-panel .verdict'), 10);
      // s4a2: one tampered field -> invalid signature
      await ctx.until(8.30);
      await ctx.ov.unspot();
      await ctx.ov.hideCursor();
      await scrollEl(ctx, TAMPER_CARD, 115, 650);
      await ctx.until(9.25);
      await tap(ctx, 9.25, sk('[data-action="tamper-field"]'), { dur: 360, settle: 100 });
      await waitFor(ctx, `[...document.querySelectorAll('#verify-panel ~ .card, #verify-panel ~ * .card, main .card')].some(c => c.textContent.includes('Tampered signed field')) && !!document.querySelector('[data-action="tamper-field"]')`, 'tamper field result', 8000, 80).catch(() => {});
      await sleep(220);
      await ctx.ov.hideCursor();
      const tamperAt = ctx.elapsed();
      ctx.log(`tamper test at +${tamperAt.toFixed(2)}s: ${await ctx.cdp.eval(`(() => { const r = [...document.querySelectorAll('main table tbody tr')].find(x => x.textContent.includes('Tampered signed field')); return r ? r.textContent.replace(/\\s+/g,' ').trim() : 'ROW NOT FOUND'; })()`)}`);
      await ctx.until(Math.max(10.35, ctx.elapsed() + 0.15));
      await scrollEl(ctx, TAMPER_CARD, 115, 450);
      await ctx.until(10.75);
      await ctx.ov.spotExpr(TAMPER_CARD, 10);
      await ctx.until(12.95);
    },
  },
  {
    id: 's4b', start: 135.35, end: 158.00, kind: 'live', route: '/console',
    tag: '06 · LIVE · AUTHORIZED LOGS · SYSTEM C + D', step: '08 / 11',
    ready: `!!document.querySelector('[data-action="load-sample-logs"]') && document.fonts.status === 'loaded'`,
    run: async (ctx) => {
      // s4b1: load labelled synthetic sample logs; two alerts + six-field explanation
      await ctx.until(0.35);
      await scrollEl(ctx, sk('#sec-security'), 95, 650);
      await tap(ctx, 1.45, sk('[data-action="load-sample-logs"]'), { dur: 360, settle: 100 });
      await waitFor(ctx, `document.querySelectorAll('#sec-security .alert').length >= 2`, 'sample logs analyzed', 12000, 80);
      const logsAt = ctx.elapsed();
      ctx.log(`sample logs at +${logsAt.toFixed(2)}s: alerts=${await ctx.cdp.eval(`document.querySelectorAll('#sec-security .alert').length`)}`);
      await sleep(240);
      await scrollEl(ctx, sk('#sec-security .verdict'), 105, 650);
      await ctx.until(3.25);
      await ctx.ov.spotExpr(sk('#sec-security .verdict'), 8);
      await ctx.until(4.55);
      await scrollEl(ctx, ALERTS_PANEL, 95, 300);
      await ctx.until(4.95);
      await ctx.ov.spotExpr(ALERTS_PANEL, 8);
      // Explain alert ALT-0001 -> System D six-field explanation (auto-scroll)
      await ctx.until(5.30);
      await tap(ctx, 5.30, sk('#sec-security .alert [data-action="explain-alert"]'), { dur: 380, settle: 80 });
      await waitFor(ctx, `[...document.querySelectorAll('#sec-reports .panel')].some(p => p.textContent.includes('Evidence-bound check passed')) && document.querySelector('#sec-reports').textContent.includes('ALT-0001')`, 'explanation ALT-0001', 8000, 80);
      await ctx.until(6.05);
      await waitScrollSettle(ctx);
      ctx.log(`explain-alert scroll settled at +${ctx.elapsed().toFixed(2)}s, y=${await ctx.cdp.eval('Math.round(scrollY)')}`);
      await ctx.until(6.35);
      await ctx.ov.unspot();
      await scrollEl(ctx, sk('#sec-reports .panel'), 105, 480);
      await ctx.until(7.0);
      await ctx.ov.spotExpr(sk('#sec-reports .panel'), 10);
      // s4b2: ask for one overall trust score -> refused; separated report export shows 0 composite keys
      await ctx.until(8.80);
      await ctx.ov.unspot();
      await scrollEl(ctx, ASK_BOX, 112, 560);
      await ctx.until(9.55);
      await tap(ctx, 9.55, sk('#sec-reports [data-action="ask-chip"][data-q*="overall trust score"]'), { dur: 380, settle: 100 });
      await waitFor(ctx, `!!(${ASK_ANSWER})`, 'refused answer', 5000, 70);
      const askAt = ctx.elapsed();
      ctx.log(`ask refusal at +${askAt.toFixed(2)}s: ${await ctx.cdp.eval(`(${ASK_ANSWER}).textContent.replace(/\\s+/g,' ').slice(0,150)`)}`);
      await sleep(200);
      await ctx.until(10.35);
      await ctx.ov.spotExpr(ASK_ANSWER, 10);
      await ctx.until(11.15);
      await ctx.ov.hideCursor();
      await ctx.until(12.80);
      await ctx.ov.unspot();
      await scrollEl(ctx, EXPORT_CARD, 300, 650);
      await ctx.until(13.58);
      await ctx.ov.spotExpr(EXPORT_CARD, 10);
      // s4b3: nothing leaves browser; only a human reviewer can confirm an alert
      await ctx.until(15.25);
      await ctx.ov.unspot();
      await ctx.ov.hideCursor();
      await scrollEl(ctx, sk('#sec-security .alert'), 130, 700);
      await ctx.until(16.25);
      await ctx.ov.spotExpr(sk('#sec-security .alert'), 10);
      await ctx.until(17.90);
      await tap(ctx, 18.15, sk('#sec-security [data-action="review-alert"][data-status="confirmed_by_human"]'), { dur: 420, settle: 100 });
      await waitFor(ctx, `!!document.querySelector('#sec-security .alert .badge.ok') && document.querySelector('#sec-security .alert .badge.ok').textContent.includes('confirmed by human')`, 'human review recorded', 5000, 80);
      ctx.log(`human review confirmed at +${ctx.elapsed().toFixed(2)}s`);
      await sleep(250);
      await ctx.until(19.85);
      await ctx.ov.hideCursor();
      await ctx.until(22.55);
    },
  },
  {
    id: 's5', start: 158.00, end: 196.45, kind: 'live', route: '/benchmarks',
    tag: '07 · EVIDENCE · HELD-OUT BENCHMARK', step: '09 / 11',
    ready: `!!document.querySelector('#system-a .grid.four .stat') && !!document.querySelector('#system-a .callout') && document.fonts.status === 'loaded'`,
    run: async (ctx) => {
      const READ = `[...document.querySelectorAll('#system-a .callout')].find(e => e.textContent.includes('Read this result honestly'))`;
      const ARCH = `[...document.querySelectorAll('#system-a .callout')].find(e => e.textContent.includes('Archived baseline'))`;
      const DATA = `[...document.querySelectorAll('#system-a .callout')].find(e => e.textContent.includes('Dataset and method limits'))`;
      const STATS = sk('#system-a .grid.four');
      const TABLE_GRID = `[...document.querySelectorAll('#system-a .grid.two')].find(g => g.querySelector('table'))`;
      const RECEIPT = byHeading('main section.section', 'h2', 'Whole-suite receipt');
      // s5a: n=80 face benchmark, 40 fakes vs 40 reals
      await ctx.until(0.85);
      await scrollEl(ctx, sk('#system-a h2'), 125, 850);
      await ctx.until(2.05);
      await ctx.ov.spotExpr(STATS, 8);
      await ctx.until(4.65);
      await ctx.ov.unspot();
      await scrollEl(ctx, TABLE_GRID, 140, 650);
      await ctx.until(5.55);
      await ctx.ov.spotExpr(TABLE_GRID, 8);
      // s5b: caveats (small, single-source, class-confounded, model/threshold selection)
      await ctx.until(7.10);
      await ctx.ov.unspot();
      const readTop = await docTop(ctx, READ);
      await scrollTo(ctx.cdp, Math.max(0, readTop - 270), 800);
      await ctx.until(8.55);
      await ctx.ov.spotExpr(READ, 8);
      await ctx.until(12.05);
      await ctx.ov.spotExpr(DATA, 8);
      // s5c: archived negative baseline + receipts
      await ctx.until(19.45);
      await ctx.ov.spotExpr(ARCH, 8);
      await ctx.until(24.55);
      await ctx.ov.unspot();
      await scrollEl(ctx, RECEIPT, 130, 900);
      await ctx.until(25.80);
      await ctx.ov.spotExpr(RECEIPT, 8);
      await ctx.until(28.10);
      await ctx.ov.unspot();
      const readTop2 = await docTop(ctx, READ);
      await scrollTo(ctx.cdp, Math.max(0, readTop2 - 270), 900);
      await ctx.until(29.55);
      await ctx.ov.spotExpr(ARCH, 8);
      // s5d: System A built, not validated; real Skyline trial not yet run
      await ctx.until(32.15);
      await ctx.ov.spotExpr(READ, 8);
      await ctx.until(34.90);
      await ctx.ov.unspot();
      await scrollEl(ctx, sk('#system-a h2'), 125, 1000);
      await ctx.until(36.05);
      await ctx.ov.spotExpr(STATS, 8);
      await ctx.until(38.20);
    },
  },
  {
    id: 's6', start: 196.45, end: 223.40, kind: 'live', route: '/console',
    tag: '08 · LIVE · OFFLINE RELOAD · AIRPLANE MODE', step: '10 / 11',
    ready: `!!document.querySelector('[data-action="load-demo-synthetic"]') && document.fonts.status === 'loaded' && !!navigator.serviceWorker.controller`,
    prep: async (ctx) => {
      // Wait until the service worker has precached every static file (including model + runtime).
      let last = null;
      for (let i = 0; i < 75; i++) {
        last = await ctx.cdp.eval(`navigator.serviceWorker.ready.then(async () => {
          const keys = await caches.keys();
          const name = keys.find((k) => k.startsWith('solus-offline-'));
          const c = name ? await caches.open(name) : null;
          const reqs = c ? await c.keys() : [];
          return { cache: name || null, count: reqs.length, controller: !!navigator.serviceWorker.controller };
        })`, true);
        if (last.count >= 30 && last.controller) break;
        await sleep(200);
      }
      if (!last || last.count < 30 || !last.controller) throw new Error('service worker not ready: ' + JSON.stringify(last));
      ctx.log(`SW cache ready pre-recording: ${last.cache}, ${last.count} files, controller=${last.controller}`);
      await ctx.ov.banner('<b>LIVE LOCAL BUILD</b> · network online · offline cache ready (' + last.count + ' files)', '');
      await ctx.cdp.eval('window.scrollTo(0, 0); true');
    },
    run: async (ctx) => {
      // s6a1: turn the network off and reload from the offline cache
      await ctx.until(0.85);
      await setOffline(ctx.cdp, true);
      await ctx.ov.banner('<b>NETWORK: OFFLINE</b> · offline emulation enabled · reloading…', 'off');
      ctx.log(`offline set at +${ctx.elapsed().toFixed(2)}s, navigator.onLine=${await ctx.cdp.eval('navigator.onLine')}`);
      await sleep(300);
      await ctx.until(1.45);
      await ctx.cdp.send('Page.reload', { ignoreCache: false }).catch((e) => ctx.log('reload send note:', e.message));
      await poll(() => ctx.cdp.eval(`document.readyState === 'complete' && !!document.querySelector('[data-action="load-demo-synthetic"]') && document.fonts.status === 'loaded'`), 20000, 'offline reload', 70);
      const reloadMs = Math.round((ctx.elapsed() - 1.45) * 1000);
      await ctx.ov.restore(ctx.fracNow());
      await ctx.ov.banner('<b>NETWORK: OFFLINE</b> · reloaded from service-worker cache · navigator.onLine=false', 'off');
      ctx.log(`offline reload ready ~+${ctx.elapsed().toFixed(2)}s (${reloadMs}ms), navigator.onLine=${await ctx.cdp.eval('navigator.onLine')}`);

      // s6a2: the same on-device model runs with no network: synthetic face -> detected
      const chooseAt = Math.max(ctx.elapsed() + 0.15, 3.50);
      await tap(ctx, chooseAt, sk('[data-action="load-demo-synthetic"]'), { dur: 340, settle: 80 });
      await waitFor(ctx, `!!document.querySelector('[data-action="analyze-media"]') && !document.querySelector('[data-action="analyze-media"]').disabled`, 'offline synthetic loaded', 5000, 60);
      const analyzeAt = Math.max(ctx.elapsed() + 0.25, 4.80);
      await tap(ctx, analyzeAt, sk('[data-action="analyze-media"]'), { dur: 340, settle: 80 });
      await waitFor(ctx, `!!document.querySelector('#sec-media .verdict h3') && !!(${AI_PANEL}) && (${AI_PANEL}).textContent.includes('0.999')`, 'offline on-device verdict', 30000, 100);
      const resultAt = ctx.elapsed();
      ctx.log(`OFFLINE result at +${resultAt.toFixed(2)}s: ${await ctx.cdp.eval(`document.querySelector('#sec-media .verdict h3').textContent + ' | ' + (${AI_PANEL}).textContent.replace(/\\s+/g,' ').slice(0, 200) + ' | online=' + navigator.onLine`)}`);
      await sleep(240);
      await ctx.ov.hideCursor();
      await scrollEl(ctx, sk('#sec-media .verdict'), 175, 600);
      await ctx.until(Math.max(8.55, ctx.elapsed() + 0.15));
      await ctx.ov.spotExpr(sk('#sec-media .verdict'), 10);
      await ctx.until(Math.max(10.25, ctx.elapsed() + 0.75));
      await ctx.ov.spotExpr(AI_PANEL, 10);

      // s6b: modern browsers, install to home screen, no account or server
      await ctx.until(12.30);
      await ctx.ov.unspot();
      await ctx.until(12.35);
      await goHash(ctx, '#/download', `!!document.querySelector('h1') && document.querySelector('h1').textContent.includes('Install Solus')`);
      ctx.log(`download page at +${ctx.elapsed().toFixed(2)}s`);
      await ctx.until(14.15);
      await scrollEl(ctx, skIdx('main .grid.two', 0), 172, 650);
      await ctx.until(14.88);
      await ctx.ov.spotExpr(skIdx('main .grid.two', 0), 10);
      await ctx.until(16.90);
      await ctx.ov.spotExpr(skIdx('main .grid.two', 1), 10);
      await ctx.until(19.05);
      // s6c: free, private by design, honest about uncertainty
      await ctx.until(19.20);
      await ctx.ov.unspot();
      await ctx.ov.hideCursor();
      await goHash(ctx, '#/privacy', `!!document.querySelector('h1') && document.querySelector('h1').textContent.includes('Local first')`);
      ctx.log(`privacy page at +${ctx.elapsed().toFixed(2)}s`);
      await ctx.until(20.05);
      await ctx.ov.spotExpr(skIdx('main .grid.two .card', 0), 10);
      await ctx.until(21.70);
      await ctx.ov.unspot();
      await scrollEl(ctx, skIdx('main .grid.two .card', 3), 172, 650);
      await ctx.until(22.50);
      await ctx.ov.spotExpr(skIdx('main .grid.two .card', 3), 10);
      await ctx.until(26.65);
    },
  },
  {
    id: 's7', start: 223.40, end: 234.63, kind: 'stage', file: 'close.html',
    tag: '09 · CLOSING · EVIDENCE, NOT ASSURANCES', step: '11 / 11',
    ready: `typeof window.play === 'function'`,
    run: playStage,
  },
].map((s) => ({ ...s, dur: +(s.end - s.start).toFixed(3) }));

/* ------------------------------ runner ------------------------------ */
const wanted = only.length ? SCENES.filter((s) => only.includes(s.id)) : SCENES;
const unknown = only.filter((id) => !SCENES.some((s) => s.id === id));
if (unknown.length) { console.error('Unknown scene(s):', unknown.join(', ')); process.exit(2); }

fs.mkdirSync(path.join(TMP, 'meta'), { recursive: true });
const env = {
  base: BASE, tmp: TMP, overlaySrc: OVERLAY_SRC, timeline: TIMELINE, total: TOTAL, cues: CUES,
  onlyLog: (...a) => console.log(...a),
};
const report = [];
for (const scene of wanted) {
  const metaPath = path.join(TMP, 'meta', `${scene.id}.json`);
  if (!force && fs.existsSync(metaPath)) {
    try {
      const old = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
      if (old.frameCount > 0 && Array.isArray(old.frames) && old.frames.every((f) => fs.existsSync(path.join(TMP, 'frames', scene.id, f.f))) && old.frames.length) {
        console.log(`[${scene.id}] skip (recorded ${old.frameCount} frames; use --force to redo)`);
        report.push({ scene: scene.id, skipped: true, frames: old.frameCount, errors: (old.errors || []).length });
        continue;
      }
    } catch { /* re-record */ }
  }
  const meta = await recordScene(scene, env);
  report.push({ scene: scene.id, frames: meta.frameCount, errors: (meta.errors || []).length, fatal: meta.fatal || null, dur: scene.dur });
}
console.log('\n=== record summary ===');
for (const r of report) console.log(JSON.stringify(r));
const bad = report.filter((r) => r.fatal || (r.errors || 0) > 0);
if (bad.length) process.exitCode = 3;
