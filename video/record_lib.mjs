/* Recording infrastructure for the Solus submission video (CDP screencast + Node-side scheduler). */
import fs from 'node:fs';
import path from 'node:path';
import { launchChrome, newTarget, sleep, poll } from './cdp.mjs';

export const js = (v) => JSON.stringify(v);
export const q = (sel) => `document.querySelector(${js(sel)})`;

/* ------------------------------ page helpers ------------------------------ */
export function scrollExpr(y, dur) {
  return `(async () => {
    const root = document.documentElement;
    const prev = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    try {
      const target = Math.max(0, Math.min(${Number(y) || 0}, root.scrollHeight - innerHeight));
      const startY = window.scrollY;
      const delta = target - startY;
      const dur = ${Math.max(0, Number(dur) || 0)};
      if (dur <= 0 || Math.abs(delta) < 2) { window.scrollTo(0, target); return Math.round(window.scrollY); }
      await new Promise((resolve) => {
        const t0 = performance.now();
        const step = (now) => {
          const t = Math.min(1, (now - t0) / dur);
          const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          window.scrollTo(0, startY + delta * e);
          if (t < 1) requestAnimationFrame(step); else resolve(true);
        };
        requestAnimationFrame(step);
      });
      return Math.round(window.scrollY);
    } finally {
      root.style.scrollBehavior = prev;
    }
  })()`;
}

export async function scrollTo(cdp, y, dur = 650) {
  return cdp.eval(scrollExpr(y, dur), true);
}

export async function docTopExpr(cdp, elExpr) {
  return cdp.eval(`(() => { const el = (${elExpr}); if (!el) return null; const r = el.getBoundingClientRect(); return Math.round(r.top + window.scrollY); })()`);
}

export async function scrollToEl(cdp, elExpr, offset = 90, dur = 650) {
  const top = await docTopExpr(cdp, elExpr);
  if (top === null) throw new Error('scroll target not found: ' + elExpr.slice(0, 90));
  await scrollTo(cdp, top - offset, dur);
  return top;
}

export async function evalClick(cdp, sel) {
  return cdp.eval(`(() => {
    const el = document.querySelector(${js(sel)});
    if (!el) throw new Error('click target missing: ' + ${js(sel)});
    if (el.disabled) throw new Error('click target disabled: ' + ${js(sel)});
    el.click();
    return true;
  })()`);
}

export async function setOffline(cdp, offline) {
  await cdp.send('Network.emulateNetworkConditions', {
    offline: !!offline,
    latency: offline ? 0 : 1,
    downloadThroughput: offline ? 0 : -1,
    uploadThroughput: offline ? 0 : -1,
  });
}

/* ------------------------------ narration cues ------------------------------ */
export function splitSentences(text) {
  const guarded = text.replace(/\bU\.S\./g, 'U\u00a7S\u00a7').replace(/\bU\.K\./g, 'U\u00a7K\u00a7');
  const parts = guarded.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) || [guarded];
  return parts.map((s) => s.replace(/U\u00a7S\u00a7/g, 'U.S.').replace(/U\u00a7K\u00a7/g, 'U.K.').trim()).filter(Boolean);
}

export function buildCues(timeline) {
  const cues = [];
  for (const b of timeline.beats) {
    const sents = splitSentences(b.text);
    const weights = sents.map((s) => s.length + 4);
    const sum = weights.reduce((a, c) => a + c, 0) || 1;
    let t = b.start;
    sents.forEach((s, i) => {
      const d = (b.duration * weights[i]) / sum;
      cues.push({ scene: b.scene, beatId: b.id, text: s, t0: +t.toFixed(3), t1: +(t + d).toFixed(3) });
      t += d;
    });
  }
  return cues;
}

/* ------------------------------ scheduler ------------------------------ */
export class Scheduler {
  constructor(t0, label, log) {
    this.t0 = t0; this.label = label; this.log = log || (() => {});
    this.timers = []; this.intervals = []; this.errors = []; this.stopped = false;
  }
  elapsed() { return (Date.now() - this.t0) / 1000; }
  at(ms, name, fn) {
    if (this.stopped) return;
    const delay = Math.max(0, this.t0 + ms - Date.now());
    const timer = setTimeout(async () => {
      if (this.stopped) return;
      try { await fn(); }
      catch (e) {
        const msg = `[${this.label} +${this.elapsed().toFixed(2)}s] ${name}: ${e.message || e}`;
        this.errors.push(msg); console.error(msg);
      }
    }, delay);
    this.timers.push(timer);
  }
  every(ms, fn) {
    const id = setInterval(() => {
      if (this.stopped) return;
      Promise.resolve().then(fn).catch((e) => { /* transient eval errors are ignored for ticks */ });
    }, ms);
    this.intervals.push(id);
  }
  stop() {
    this.stopped = true;
    this.timers.forEach(clearTimeout); this.intervals.forEach(clearInterval);
    this.timers = []; this.intervals = [];
  }
}

/* ------------------------------ overlay controller ------------------------------ */
export function makeOverlay(cdp, scene, overlaySrc, log) {
  const st = { text: '', tag: scene.tag, step: scene.step, bannerHtml: null, bannerTone: '', cursor: null, cursorOn: false };
  const apply = async (frac) => {
    const a = js({ text: st.text, tag: st.tag, step: st.step, bannerHtml: st.bannerHtml, bannerTone: st.bannerTone, cursor: st.cursor, cursorOn: st.cursorOn, progress: Number(frac) });
    await cdp.eval(`(() => {
      const o = window.__solusOverlay; if (!o) return false;
      const a = ${a};
      o.caption(a.text, { tag: a.tag, step: a.step, progress: a.progress });
      if (a.bannerHtml) o.banner(a.bannerHtml, { tone: a.bannerTone });
      if (a.cursor && a.cursorOn) { o.move(a.cursor.x, a.cursor.y, 0); o.cursorShow(); }
      return true;
    })()`);
  };
  const posOf = async (elExpr) => {
    const r = await cdp.eval(`(() => { const el = (${elExpr}); if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height }; })()`);
    if (!r) throw new Error('element not found for overlay: ' + elExpr.slice(0, 100));
    return r;
  };
  return {
    st,
    async inject() { await cdp.eval(overlaySrc + '\n; true'); },
    async protocol(frac) { await apply(frac); },
    async caption(text, frac) {
      st.text = text;
      await cdp.eval(`(() => { const o = window.__solusOverlay; if (!o) return false; o.caption(${js(text)}, { tag: ${js(st.tag)}, step: ${js(st.step)}, progress: ${Number(frac)} }); return true; })()`);
    },
    async progress(frac) {
      const f = Math.max(0, Math.min(1, Number(frac) || 0));
      await cdp.eval(`(() => { const o = window.__solusOverlay; if (o) o.progress(${f}); return true; })()`).catch(() => {});
    },
    async moveToElExpr(elExpr, dx = 0, dy = 0, dur = 500) {
      const r = await posOf(elExpr);
      const x = Math.round(r.x + dx), y = Math.round(r.y + dy);
      st.cursor = { x, y }; st.cursorOn = true;
      await cdp.eval(`window.__solusOverlay.move(${x}, ${y}, ${dur}); true`);
      return { x, y };
    },
    async clickExpr(elExpr, dx = 0, dy = 0, dur = 420) {
      const r = await posOf(elExpr);
      const x = Math.round(r.x + dx), y = Math.round(r.y + dy);
      st.cursor = { x, y }; st.cursorOn = true;
      await cdp.eval(`window.__solusOverlay.click(${x}, ${y}, ${dur}); true`);
      return { x, y };
    },
    async spotExpr(elExpr, pad = 10) {
      const ok = await cdp.eval(`(() => { const el = (${elExpr}); if (!el) return false; return window.__solusOverlay.spot(el, { pad: ${Number(pad) || 0} }); })()`);
      if (!ok) throw new Error('spot element not found: ' + elExpr.slice(0, 100));
      return ok;
    },
    async unspot() { await cdp.eval('(() => { const o = window.__solusOverlay; if (o) o.unspot(); return true; })()').catch(() => {}); },
    async hideCursor() { st.cursorOn = false; await cdp.eval('(() => { const o = window.__solusOverlay; if (o) o.cursorHide(); return true; })()').catch(() => {}); },
    async banner(html, tone = '') {
      st.bannerHtml = html; st.bannerTone = tone;
      await cdp.eval(`(() => { const o = window.__solusOverlay; if (o) o.banner(${js(html)}, { tone: ${js(tone)} }); return true; })()`);
    },
    async restore(frac) { await this.inject(); await apply(frac); },
  };
}

/* ------------------------------ scene recorder ------------------------------ */
export async function recordScene(scene, env) {
  const { base, tmp, overlaySrc, timeline, total, onlyLog } = env;
  const framesDir = path.join(tmp, 'frames', scene.id);
  const metaDir = path.join(tmp, 'meta');
  const checkDir = path.join(tmp, 'check');
  const profileDir = path.join(tmp, 'profiles', scene.id);
  fs.rmSync(framesDir, { recursive: true, force: true }); fs.mkdirSync(framesDir, { recursive: true });
  fs.mkdirSync(metaDir, { recursive: true }); fs.mkdirSync(checkDir, { recursive: true });
  fs.rmSync(profileDir, { recursive: true, force: true }); fs.mkdirSync(profileDir, { recursive: true });

  const durMs = Math.round(scene.dur * 1000);
  const { child, dbgPort } = await launchChrome({ width: 1920, height: 1080, profileDir });
  let cdp;
  const frames = [];
  let recording = false, t0 = 0, sched = null;
  const errors = [];
  const log = (...a) => onlyLog(`[${scene.id}]`, ...a);
  try {
    const tgt = await newTarget(dbgPort);
    cdp = tgt.cdp;
    await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Network.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    cdp.on('Runtime.exceptionThrown', (p) => {
      const d = p.exceptionDetails;
      const msg = (d?.exception?.description || d?.text || 'page exception').split('\n')[0];
      if (!/ResizeObserver|Script error/.test(msg)) log('page exception:', msg.slice(0, 200));
    });
    cdp.on('Page.screencastFrame', (p) => {
      if (!recording) { cdp.send('Page.screencastFrameAck', { sessionId: p.sessionId }).catch(() => {}); return; }
      const t = Date.now() - t0;
      const idx = frames.length;
      const name = `f_${String(idx).padStart(5, '0')}.jpg`;
      try { fs.writeFileSync(path.join(framesDir, name), Buffer.from(p.data, 'base64')); } catch (e) { errors.push('frame write: ' + e.message); }
      frames.push({ f: name, t });
      cdp.send('Page.screencastFrameAck', { sessionId: p.sessionId }).catch(() => {});
    });

    const url = scene.kind === 'stage' ? `${base}/video/stage/${scene.file}` : `${base}/#${scene.route}`;
    await cdp.send('Page.navigate', { url });
    await poll(() => cdp.eval(`document.readyState === 'complete' && (${scene.ready})`), 30000, `${scene.id} ready`, 120);
    await cdp.eval('document.fonts && document.fonts.ready ? document.fonts.ready.then(() => true) : true', true).catch(() => {});
    await sleep(350);

    const ov = makeOverlay(cdp, scene, overlaySrc, log);
    await ov.inject();
    await ov.protocol(scene.start / total);

    const ctx = {
      scene, cdp, ov, base, total,
      log,
      shot: async (name) => {
        try { await cdp.shot(path.join(checkDir, `${scene.id}_${name}.png`)); }
        catch (e) { log('shot failed', name, e.message); }
      },
    };
    if (scene.prep) await scene.prep(ctx);
    await sleep(150);

    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 2 });
    t0 = Date.now();
    recording = true;
    sched = new Scheduler(t0, scene.id, log);
    ctx.sched = sched;
    ctx.t0 = t0;
    ctx.T = (sec, name, fn) => sched.at(sec * 1000, name, fn);
    const fracNow = () => Math.min(1, (scene.start + (Date.now() - t0) / 1000) / total);

    // Progress bar ticks.
    sched.every(450, async () => { ov.st.progress = fracNow(); await ov.progress(ov.st.progress); });

    // Sentence-level captions timed to the narration.
    const cues = env.cues.filter((c) => c.scene === scene.id);
    cues.forEach((c, idx) => {
      const rel = c.t0 - scene.start;
      const at = idx === 0 ? Math.max(0.10, rel - 0.30) : Math.max(0.25, rel - 0.06);
      sched.at(at * 1000, `caption ${idx + 1}`, async () => { await ov.caption(c.text, fracNow()); });
    });
    ctx.fracNow = fracNow;
    ctx.until = (sec) => sleep(Math.max(0, t0 + sec * 1000 - Date.now()));
    ctx.elapsed = () => (Date.now() - t0) / 1000;

    // Scene-specific choreography (async; failures are logged, never fatal to capture).
    if (scene.run) {
      Promise.resolve()
        .then(() => scene.run(ctx))
        .catch((e) => {
          const msg = `[${scene.id} +${ctx.elapsed().toFixed(2)}s] run: ${e.message || e}`;
          sched.errors.push(msg); console.error(msg);
        });
    }

    log(`recording ${scene.dur.toFixed(2)}s (start ${scene.start.toFixed(2)}s in timeline)`);
    const wait = t0 + durMs - Date.now();
    if (wait > 0) await sleep(wait);
    recording = false;
    sched.stop();
    await sleep(80);
    await cdp.send('Page.stopScreencast').catch(() => {});

    // Keep frames inside [0, durMs]; sort (they are already ordered).
    const kept = frames.filter((f) => f.t <= durMs + 20).sort((a, b) => a.t - b.t);
    const clean = [];
    for (const f of kept) {
      const last = clean[clean.length - 1];
      if (last && f.t <= last.t) { try { fs.unlinkSync(path.join(framesDir, f.f)); } catch {} continue; }
      clean.push(f);
    }
    const allErrors = [...errors, ...sched.errors];
    const meta = {
      scene: scene.id, start: scene.start, dur: scene.dur, durMs,
      recordedAt: new Date().toISOString(), width: 1920, height: 1080, fpsSource: 30,
      frames: clean, frameCount: clean.length, errors: allErrors,
      lastFrameT: clean.length ? clean[clean.length - 1].t : null,
    };
    fs.writeFileSync(path.join(metaDir, `${scene.id}.json`), JSON.stringify(meta, null, 1));
    const gaps = clean.slice(1).map((f, i) => f.t - clean[i].t).sort((a, b) => a - b);
    const medGap = gaps.length ? gaps[Math.floor(gaps.length / 2)] : null;
    log(`done: ${clean.length} frames, median gap ${medGap}ms, errors ${allErrors.length}`);
    if (allErrors.length) for (const e of allErrors) console.error('  !!', e);
    return meta;
  } catch (e) {
    recording = false;
    if (sched) sched.stop();
    console.error(`[${scene.id}] FATAL`, e.stack || e.message);
    return { scene: scene.id, fatal: String(e.message || e), errors: [...errors, String(e.message || e)] };
  } finally {
    try { if (cdp) cdp.close(); } catch {}
    try { child.kill(); } catch {}
    await sleep(350);
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }
}
