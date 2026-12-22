#!/usr/bin/env node
/* Solus — System A held-out media benchmark (on-device AI model + separate checklist).
 *
 * Runs the REAL browser pipeline (assets/js/media.js analyzeImageFile(), which
 * executes the bundled CommunityForensics DeepfakeDet ViT-Small INT8 ONNX model
 * locally through ONNX Runtime Web WASM, plus the separate heuristic checklist)
 * over every image in benchmark_media/manifest.json inside headless Chrome, then
 * computes metrics. No metric is tuned or cherry-picked here.
 *
 * The previous heuristic-only benchmark (modelVersion signal-check/0.1.0-prototype)
 * is archived at evidence/media_benchmark_heuristic_v1.json and is NOT overwritten.
 *
 * Usage: node tests/bench_media.mjs   (from the solus/ directory)
 * Requires: Chrome or Edge installed (set CHROME_PATH to override), Node 22+.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import net from 'node:net';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CACHE = path.resolve(ROOT, '..', 'solus-benchmark-cache');
const EVIDENCE = path.join(ROOT, 'evidence', 'media_benchmark.json');
const BASELINE = path.join(ROOT, 'evidence', 'media_benchmark_heuristic_v1.json');
const MANIFEST = path.join(ROOT, 'benchmark_media', 'manifest.json');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.jsonl': 'application/x-ndjson', '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm', '.onnx': 'application/octet-stream', '.woff2': 'font/woff2',
};

/* ------------------------------ static server ------------------------------ */
function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      try {
        const u = new URL(req.url, 'http://127.0.0.1');
        const rel = decodeURIComponent(u.pathname);
        let base, file;
        if (rel.startsWith('/bench-cache/')) {
          base = CACHE;
          file = path.resolve(CACHE, rel.slice('/bench-cache/'.length));
        } else {
          base = ROOT;
          file = path.resolve(ROOT, '.' + rel);
          if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
        }
        if (!file.startsWith(base + path.sep) && file !== base) { res.writeHead(403); res.end('forbidden'); return; }
        if (!fs.existsSync(file)) { res.writeHead(404); res.end('not found'); return; }
        const stat = fs.statSync(file);
        res.writeHead(200, {
          'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
          'Content-Length': stat.size,
          'Cache-Control': 'no-store',
        });
        fs.createReadStream(file).pipe(res);
      } catch (err) {
        res.writeHead(500); res.end(String(err));
      }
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

/* ------------------------------ chrome / CDP ------------------------------ */
function findBrowser() {
  const env = process.env.CHROME_PATH;
  const candidates = [
    env,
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
  constructor(wsUrl) {
    this.wsUrl = wsUrl; this.id = 0; this.pending = new Map();
  }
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
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() { try { this.ws.close(); } catch { /* ignore */ } }
}

async function waitFor(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url); if (r.ok) return r;
    } catch { /* retry */ }
    await sleep(150);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function runInBrowser(browserPath, port) {
  const dbgPort = await freePort();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'solus-bench-chrome-'));
  const args = [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--hide-scrollbars', '--mute-audio', '--disable-background-networking', '--disable-sync',
    `--remote-debugging-port=${dbgPort}`, `--user-data-dir=${profile}`, '--window-size=1280,900', 'about:blank',
  ];
  const child = spawn(browserPath, args, { stdio: 'ignore' });
  let cdp;
  try {
    const versionRes = await waitFor(`http://127.0.0.1:${dbgPort}/json/version`);
    const versionInfo = await versionRes.json();
    const targetRes = await fetch(`http://127.0.0.1:${dbgPort}/json/new?${encodeURIComponent(`http://127.0.0.1:${port}/tests/bench_media_runner.html`)}`, { method: 'PUT' });
    const target = await targetRes.json();
    cdp = new CDP(target.webSocketDebuggerUrl);
    await cdp.open();
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    const readyStart = Date.now();
    let ready = false;
    while (Date.now() - readyStart < 30000) {
      const r = await cdp.send('Runtime.evaluate', { expression: 'window.__solusBenchReady === true', returnByValue: true });
      if (r.result?.value === true) { ready = true; break; }
      await sleep(150);
    }
    if (!ready) throw new Error('Benchmark runner page did not become ready.');
    const evalRes = await cdp.send('Runtime.evaluate', {
      expression: 'window.runSolusMediaBenchmark()',
      awaitPromise: true, returnByValue: true,
    });
    if (evalRes.exceptionDetails) {
      throw new Error('Runner exception: ' + (evalRes.exceptionDetails.exception?.description || evalRes.exceptionDetails.text));
    }
    return { raw: evalRes.result.value, browser: versionInfo.Browser || versionInfo['User-Agent'] || 'unknown' };
  } finally {
    if (cdp) { try { await cdp.send('Browser.close'); } catch { /* ignore */ } cdp.close(); }
    try { child.kill(); } catch { /* ignore */ }
    if (process.platform === 'win32') {
      try { spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* ignore */ }
    }
    await sleep(300);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
  }
}

/* ------------------------------ metrics ------------------------------ */
const mean = (a) => a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
const median = (a) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const percentile = (a, p) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil(p * s.length) - 1))];
};
const round = (v, d = 4) => (typeof v === 'number' && Number.isFinite(v) ? +v.toFixed(d) : v);
const stats = (arr, d = 2) => {
  const a = arr.filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (!a.length) return { n: 0, median: null, p95: null, min: null, max: null, mean: null };
  return { n: a.length, median: round(median(a), d), p95: round(percentile(a, 0.95), d), min: round(Math.min(...a), d), max: round(Math.max(...a), d), mean: round(mean(a), d) };
};

function computeAUROC(scores, labels) {
  const P = labels.filter((y) => y === 1).length;
  const N = labels.length - P;
  if (!P || !N) return null;
  const pairs = scores.map((s, i) => ({ s, y: labels[i] })).sort((a, b) => a.s - b.s);
  let rankSumPos = 0;
  let i = 0;
  while (i < pairs.length) {
    let j = i;
    while (j < pairs.length && pairs[j].s === pairs[i].s) j++;
    const avgRank = (i + 1 + j) / 2;
    for (let k = i; k < j; k++) if (pairs[k].y === 1) rankSumPos += avgRank;
    i = j;
  }
  return (rankSumPos - (P * (P + 1)) / 2) / (P * N);
}

function computeAUPRC(scores, labels) {
  const P = labels.filter((y) => y === 1).length;
  if (!P) return null;
  const pairs = scores.map((s, i) => ({ s, y: labels[i] })).sort((a, b) => b.s - a.s);
  let tp = 0, fp = 0, ap = 0;
  let i = 0;
  while (i < pairs.length) {
    let j = i, tpG = 0, fpG = 0;
    while (j < pairs.length && pairs[j].s === pairs[i].s) {
      if (pairs[j].y === 1) tpG++; else fpG++;
      j++;
    }
    tp += tpG; fp += fpG;
    if (tpG > 0) ap += (tpG / P) * (tp / (tp + fp));
    i = j;
  }
  return ap;
}

function computeECE(scores, labels, bins = 10) {
  const totals = Array.from({ length: bins }, () => ({ n: 0, conf: 0, pos: 0 }));
  scores.forEach((s, i) => {
    const b = Math.min(bins - 1, Math.max(0, Math.floor(s * bins)));
    totals[b].n++; totals[b].conf += s; totals[b].pos += labels[i];
  });
  const n = scores.length || 1;
  return totals.reduce((acc, b) => acc + (b.n / n) * Math.abs(b.pos / (b.n || 1) - b.conf / (b.n || 1)), 0);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function decisionMetrics(items) {
  const pos = items.filter((x) => x.class === 1), neg = items.filter((x) => x.class === 0);
  const predicted = (x) => x.verdict === 'detected';
  const tp = pos.filter(predicted).length, fn = pos.length - tp;
  const fp = neg.filter(predicted).length, tn = neg.length - fp;
  const precision = tp + fp ? tp / (tp + fp) : null;
  const recall = pos.length ? tp / pos.length : 0;
  const specificity = neg.length ? tn / neg.length : 0;
  return { tp, fn, fp, tn, precision, recall, specificity, fpr: 1 - specificity, fnr: 1 - recall };
}

function bootstrapCI(items, statFn, nBoot = 2000, seed = 2027) {
  const rng = mulberry32(seed);
  const pos = items.filter((x) => x.class === 1), neg = items.filter((x) => x.class === 0);
  const vals = [];
  for (let b = 0; b < nBoot; b++) {
    const sample = [];
    for (let i = 0; i < pos.length; i++) sample.push(pos[Math.floor(rng() * pos.length)]);
    for (let i = 0; i < neg.length; i++) sample.push(neg[Math.floor(rng() * neg.length)]);
    const v = statFn(sample);
    if (typeof v === 'number' && Number.isFinite(v)) vals.push(v);
  }
  if (!vals.length) return null;
  vals.sort((a, b) => a - b);
  const lo = vals[Math.floor(0.025 * vals.length)];
  const hi = vals[Math.floor(0.975 * vals.length)];
  return [round(lo, 4), round(hi, 4)];
}

function summarizeByClass(items, pick) {
  const out = {};
  for (const cls of [1, 0]) {
    const subset = items.filter((x) => x.class === cls && Number.isFinite(pick(x)));
    const vals = subset.map(pick);
    out[cls === 1 ? 'fake' : 'real'] = {
      n: subset.length,
      mean: round(mean(vals), cls === 1 ? 6 : 6),
      median: round(median(vals), cls === 1 ? 6 : 6),
      min: round(vals.length ? Math.min(...vals) : null, 6),
      max: round(vals.length ? Math.max(...vals) : null, 6),
    };
  }
  return out;
}

function summarizeFeatures(items) {
  const out = {};
  for (const cls of [1, 0]) {
    const subset = items.filter((x) => x.class === cls && x.rawFeatures);
    const f = subset.map((x) => x.rawFeatures);
    out[cls === 1 ? 'fake' : 'real'] = {
      n: subset.length,
      noiseCV: { mean: round(mean(f.map((v) => v.noiseCV)), 3), median: round(median(f.map((v) => v.noiseCV)), 3) },
      elaRatio: { mean: round(mean(f.map((v) => v.elaRatio)), 3), median: round(median(f.map((v) => v.elaRatio)), 3) },
      channelDelta: { mean: round(mean(f.map((v) => v.channelDelta)), 4), median: round(median(f.map((v) => v.channelDelta)), 4) },
      generatorTagFound: subset.filter((x) => x.rawFeatures.generatorTag).length,
      heuristicScore: {
        mean: round(mean(subset.map((x) => x.heuristicScore ?? 0)), 3),
        median: round(median(subset.map((x) => x.heuristicScore ?? 0)), 3),
        min: round(Math.min(...subset.map((x) => x.heuristicScore ?? 0)), 3),
        max: round(Math.max(...subset.map((x) => x.heuristicScore ?? 0)), 3),
      },
      heuristicVerdicts: {
        detected: subset.filter((x) => x.heuristicVerdict === 'detected').length,
        clear: subset.filter((x) => x.heuristicVerdict === 'clear').length,
        cannot: subset.filter((x) => x.heuristicVerdict === 'cannot').length,
      },
    };
  }
  return out;
}

function sha256File(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

function outcomeCounts(items, predicate) {
  const fake = items.filter((x) => x.class === 1), real = items.filter((x) => x.class === 0);
  return {
    fake: { detected: fake.filter((x) => predicate(x) === 'detected').length, clear: fake.filter((x) => predicate(x) === 'clear').length, cannot: fake.filter((x) => predicate(x) === 'cannot').length },
    real: { detected: real.filter((x) => predicate(x) === 'detected').length, clear: real.filter((x) => predicate(x) === 'clear').length, cannot: real.filter((x) => predicate(x) === 'cannot').length },
  };
}

/* ------------------------------ main ------------------------------ */
async function main() {
  if (!fs.existsSync(MANIFEST)) throw new Error('benchmark_media/manifest.json missing. Run: python tools/fetch_bench_media.py');
  if (!fs.existsSync(BASELINE)) throw new Error('Archived heuristic baseline evidence/media_benchmark_heuristic_v1.json missing.');
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf-8'));
  const browserPath = findBrowser();
  if (!browserPath) throw new Error('No Chrome/Edge found. Set CHROME_PATH.');
  const { server, port } = await startServer();
  let run;
  try {
    console.log(`Chrome: ${browserPath}\nServer: http://127.0.0.1:${port}\nRunning ${manifest.items.length} images through the real browser AI + checklist pipeline…`);
    run = await runInBrowser(browserPath, port);
  } finally {
    await new Promise((r) => server.close(r));
  }
  const raw = run.raw;
  if (raw.modelVersion !== 'ai-media/2.0.0-vit-int8') throw new Error(`Unexpected model version: ${raw.modelVersion}`);
  const items = raw.items.filter((x) => !x.error && Number.isFinite(x.probability));
  const errored = raw.items.filter((x) => x.error || !Number.isFinite(x.probability));
  if (items.length !== manifest.items.length) {
    throw new Error(`Expected ${manifest.items.length} analyzed images, got ${items.length} (${errored.length} errored). First error: ${JSON.stringify(errored[0] || null)}`);
  }

  const labels = items.map((x) => x.class);
  const scores = items.map((x) => x.probability);
  const dec = decisionMetrics(items);
  const decided = items.filter((x) => x.verdict !== 'cannot');
  const abstention = {
    overall: round(items.filter((x) => x.verdict === 'cannot').length / items.length, 4),
    fake: round(items.filter((x) => x.class === 1 && x.verdict === 'cannot').length / Math.max(1, items.filter((x) => x.class === 1).length), 4),
    real: round(items.filter((x) => x.class === 0 && x.verdict === 'cannot').length / Math.max(1, items.filter((x) => x.class === 0).length), 4),
    coverage: round(decided.length / items.length, 4),
    selectiveRiskAmongDecided: decided.length
      ? round(decided.filter((x) => (x.verdict === 'detected') !== (x.class === 1)).length / decided.length, 4)
      : null,
  };
  const outcomes = outcomeCounts(items, (x) => x.verdict);
  const aiClassCounts = outcomeCounts(items, (x) => x.aiClass);
  const formats = {};
  for (const x of items) {
    const k = x.label; formats[k] = formats[k] || {}; formats[k][x.format] = (formats[k][x.format] || 0) + 1;
  }
  const resolutions = {
    fake: { minSideMin: Math.min(...items.filter((x) => x.class === 1).map((x) => Math.min(x.width, x.height))), minSideMax: Math.max(...items.filter((x) => x.class === 1).map((x) => Math.min(x.width, x.height))) },
    real: { minSideMin: Math.min(...items.filter((x) => x.class === 0).map((x) => Math.min(x.width, x.height))), minSideMax: Math.max(...items.filter((x) => x.class === 0).map((x) => Math.min(x.width, x.height))) },
  };
  const auroc = computeAUROC(scores, labels);
  const auprc = computeAUPRC(scores, labels);
  const ece = computeECE(scores, labels);
  const brier = mean(scores.map((s, i) => (s - labels[i]) ** 2));
  const ci = {
    method: 'stratified bootstrap, 2000 resamples, seed 2027',
    auroc: bootstrapCI(items, (sample) => computeAUROC(sample.map((x) => x.probability), sample.map((x) => x.class))),
    auprc: bootstrapCI(items, (sample) => computeAUPRC(sample.map((x) => x.probability), sample.map((x) => x.class))),
    recall: bootstrapCI(items, (sample) => decisionMetrics(sample).recall),
    precision: bootstrapCI(items, (sample) => decisionMetrics(sample).precision),
    specificity: bootstrapCI(items, (sample) => decisionMetrics(sample).specificity),
  };

  const baselineRaw = JSON.parse(fs.readFileSync(BASELINE, 'utf-8'));
  const warmup = raw.warmup || {};
  const inference = stats(items.map((x) => x.inferenceMs));
  const preprocess = stats(items.map((x) => x.preprocessMs));
  const endToEnd = stats(items.map((x) => x.elapsedMs));
  const modelSha = sha256File(path.join(ROOT, 'assets', 'models', 'communityforensics-vit-int8.onnx'));

  const result = {
    schema: 'solus.media_benchmark/2',
    measuredAt: new Date().toISOString(),
    dataSource: 'EXTERNAL PUBLIC DATASET (face images)',
    tag: 'ACTUAL — measured by the real browser pipeline on an external public dataset; not synthetic generation by this team',
    resultSummary: 'Strong separation on this small held-out face-image set; NOT real-world validation and NOT a claim of 100% accuracy.',
    modelVersion: raw.modelVersion,
    model: {
      id: raw.model.id, name: raw.model.name, family: raw.model.family, source: raw.model.source,
      revision: raw.model.revision, license: raw.model.license, runtime: raw.model.runtime,
      input: raw.model.input, output: raw.model.output, modelSha256: modelSha, modelBytes: raw.model.modelBytes,
      quantized: 'INT8 ONNX Runtime quantized weights (model_int8.onnx)',
    },
    pipeline: 'assets/js/media.js analyzeImageFile() executed unchanged in headless Chrome: image decode, on-device ViT INT8 ONNX inference via ONNX Runtime Web WASM (single-thread), then separate heuristic checklist. Thresholds 0.65 / 0.35 were fixed in code before this browser benchmark and not tuned afterward; they were chosen after a Python model-selection pass over the same 80 manifest images, so this is not a fully untouched test set relative to model selection.',
    codeSha256: {
      'assets/js/media.js': sha256File(path.join(ROOT, 'assets', 'js', 'media.js')),
      'assets/models/communityforensics-vit-int8.onnx': modelSha,
      'assets/vendor/ort/ort.wasm.min.js': sha256File(path.join(ROOT, 'assets', 'vendor', 'ort', 'ort.wasm.min.js')),
      'assets/vendor/ort/ort-wasm-simd-threaded.mjs': sha256File(path.join(ROOT, 'assets', 'vendor', 'ort', 'ort-wasm-simd-threaded.mjs')),
      'assets/vendor/ort/ort-wasm-simd-threaded.wasm': sha256File(path.join(ROOT, 'assets', 'vendor', 'ort', 'ort-wasm-simd-threaded.wasm')),
    },
    runtime: { node: process.version, browser: run.browser, browserUserAgent: raw.userAgent, os: `${os.platform()} ${os.release()}`, arch: os.arch(), host: os.hostname() },
    dataset: {
      name: manifest.dataset.name, url: manifest.dataset.url, revision: manifest.dataset.revision,
      licenseNote: manifest.dataset.license_note, samplingRule: manifest.sampling_rule,
      counts: { total: items.length, fake: items.filter((x) => x.class === 1).length, real: items.filter((x) => x.class === 0).length },
      formatsByLabel: formats, resolutionsByLabel: resolutions,
      errors: errored.length, errorDetails: errored.map((x) => ({ id: x.id, error: x.error || 'non-finite probability' })),
    },
    thresholdPolicy: {
      aiDetected: 'fake-class probability >= 0.65',
      aiClear: 'fake-class probability <= 0.35 and the separate checklist did not flag',
      cannot: 'fake-class probability between 0.35 and 0.65, AI-clear/checklist-flag conflict, or input below 64 px minimum side',
      checklist: 'Separate supporting evidence only: 0.35*n1 + 0.30*n2 + 0.20*n3 + 0.15*n4; detected if score >= 0.60 with >= 2 notable checks; clear if score <= 0.30 with 0 notable; never averaged with the AI probability.',
    },
    warmup: { loadMs: warmup.loadMs ?? null, warmupMs: warmup.warmupMs ?? null, error: warmup.error ?? null },
    metrics: {
      n: items.length, classes: { fake_positive: items.filter((x) => x.class === 1).length, real_negative: items.filter((x) => x.class === 0).length },
      auroc: round(auroc, 4), aurocCI95: ci.auroc,
      auprc: round(auprc, 4), auprcCI95: ci.auprc,
      ...Object.fromEntries(Object.entries(dec).map(([k, v]) => [k, typeof v === 'number' ? round(v, 4) : v])),
      precisionNote: dec.precision === null ? 'Undefined (0/0): the rule made no positive (detected) call on this set.' : null,
      recallCI95: ci.recall, precisionCI95: ci.precision, specificityCI95: ci.specificity,
      abstention, outcomes, aiClassCounts,
      probabilitySummary: summarizeByClass(items, (x) => x.probability),
      logitSummary: summarizeByClass(items, (x) => x.logit),
      calibrationDiagnosticOnly: { ece10: round(ece, 4), brier: round(brier, 4), note: 'The sigmoid output is an uncalibrated model probability, not a calibrated real-world confidence. ECE and Brier are reported for transparency only.' },
      latencyMs: {
        endToEnd: { ...endToEnd, note: 'Per-image analyzeImageFile() wall time after model warm-up in headless desktop Chrome, including AI inference, preprocessing, heuristic checklist, JPEG re-encode residual and SHA-256. Not a phone measurement.' },
        inference: { ...inference, note: 'session.run() only, single-thread WASM on desktop CPU.' },
        preprocess: { ...preprocess, note: 'Resize to 440 shortest edge, center crop 384, CLIP normalization into NCHW float32.' },
        modelLoadMs: warmup.loadMs ?? null,
        warmupInferenceMs: warmup.warmupMs ?? null,
      },
      featureSummary: summarizeFeatures(items),
    },
    ci,
    baseline: {
      file: 'evidence/media_benchmark_heuristic_v1.json',
      schema: baselineRaw.schema,
      modelVersion: baselineRaw.modelVersion,
      measuredAt: baselineRaw.measuredAt,
      note: 'Archived heuristic-only pipeline result (pre-AI). Negative result: ranking signal but the fixed heuristic decision rule detected 0 of 40 fakes. Kept unchanged for honest comparison; this is no longer the live System A pipeline.',
      metrics: {
        auroc: baselineRaw.metrics.auroc, auprc: baselineRaw.metrics.auprc,
        tp: baselineRaw.metrics.tp, fn: baselineRaw.metrics.fn, fp: baselineRaw.metrics.fp, tn: baselineRaw.metrics.tn,
        recall: baselineRaw.metrics.recall, precision: baselineRaw.metrics.precision,
        abstentionOverall: baselineRaw.metrics.abstention.overall,
        latencyMedianMs: baselineRaw.metrics.latencyMs.median, latencyP95Ms: baselineRaw.metrics.latencyMs.p95,
      },
    },
    limitations: [
      'Small single-source external set of face images only (40 fake/deepfake, 40 real). It does not test video, audio, in-the-wild deepfake clips, edited photographs, or document forgery.',
      'Class confound: every fake image is a 1024x1024 JPEG while real images mix 28 JPEG + 12 PNG with a minimum side of 333–1024 px (a property of the source dataset; no image was altered). The model preprocess resizes the shortest edge to 440 px and center-crops 384 px.',
      'Model-selection caution: candidate models and the 0.65 / 0.35 thresholds were chosen using a Python evaluation over the same 80 manifest images. The browser run measures the real shipped pipeline, but the set is not untouched relative to model selection and is small (n=80, wide confidence intervals).',
      'Perfect separation on this set (AUROC 1.00, 40/40 detected, 0 false positives at the fixed rule) is a property of this 80-image benchmark only. It must never be presented as "100% accurate", as general deepfake-detection accuracy, or as validation for real-world decisions.',
      'The dataset card declares no license; images were not redistributed and should be checked before any redistribution.',
      'The sigmoid output is an uncalibrated fake-class probability; ECE/Brier are diagnostics only. INT8 quantization is documented by the model card as potentially diverging from FP32 on out-of-distribution generators; here INT8 and FP32 both separated the classes, though raw probabilities differed.',
      'Video detection is not benchmarked: video applies the image model to up to 6 sampled frames and never analyzes audio.',
      'Latency is from one headless desktop Chrome run on CPU WASM single-thread; no phone latency was measured.',
    ],
    perItem: items.map((x) => ({
      id: x.id, label: x.label, class: x.class, format: x.format, width: x.width, height: x.height,
      verdict: x.verdict, probability: x.probability, logit: x.logit, aiClass: x.aiClass,
      heuristicVerdict: x.heuristicVerdict, heuristicScore: x.heuristicScore, notableCount: x.notableCount,
      inferenceMs: x.inferenceMs, preprocessMs: x.preprocessMs, elapsedMs: x.elapsedMs,
      sha256: x.sha256, analyzedWidth: x.analyzedWidth, analyzedHeight: x.analyzedHeight,
      rawFeatures: x.rawFeatures, signatures: x.signals,
    })),
  };
  fs.writeFileSync(EVIDENCE, JSON.stringify(result, null, 2));
  console.log('\n=== System A held-out media benchmark (on-device AI + separate checklist) ===');
  console.log(`n=${result.metrics.n} (fake=${result.dataset.counts.fake}, real=${result.dataset.counts.real})  browser=${run.browser}  errors=${errored.length}`);
  console.log(`Model load=${warmup.loadMs} ms  warmup=${warmup.warmupMs} ms`);
  console.log(`AUROC=${result.metrics.auroc} CI95=${JSON.stringify(result.metrics.aurocCI95)}  AUPRC=${result.metrics.auprc} CI95=${JSON.stringify(result.metrics.auprcCI95)}`);
  console.log(`Fixed rule: TP=${dec.tp} FP=${dec.fp} FN=${dec.fn} TN=${dec.tn}  precision=${result.metrics.precision} recall=${result.metrics.recall} specificity=${result.metrics.specificity}`);
  console.log(`Outcomes fake: ${JSON.stringify(outcomes.fake)}  real: ${JSON.stringify(outcomes.real)}`);
  console.log(`Abstention: overall=${abstention.overall} fake=${abstention.fake} real=${abstention.real} coverage=${abstention.coverage} selectiveRisk=${abstention.selectiveRiskAmongDecided}`);
  console.log(`AI probabilities fake=${JSON.stringify(result.metrics.probabilitySummary.fake)} real=${JSON.stringify(result.metrics.probabilitySummary.real)}`);
  console.log(`ECE(10)=${result.metrics.calibrationDiagnosticOnly.ece10} Brier=${result.metrics.calibrationDiagnosticOnly.brier}`);
  console.log(`Latency end-to-end median=${endToEnd.median} ms P95=${endToEnd.p95} ms; inference median=${inference.median} ms P95=${inference.p95} ms`);
  console.log(`Wrote ${EVIDENCE}`);
}

main().catch((err) => { console.error(err.stack || String(err)); process.exit(1); });
