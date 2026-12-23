/* Solus — System A: AI-assisted media evidence check.
 *
 * Primary evidence: CommunityForensics DeepfakeDet ViT-Small (INT8 ONNX),
 * a third-party research model executed locally in this browser through
 * ONNX Runtime Web (WASM). Nothing is uploaded. The model output is an
 * uncalibrated fake-class probability, not proof and not a trust score.
 *
 * Supporting evidence: four deterministic signal checks. They never combine
 * into the AI probability. When the model is borderline, inconclusive, or
 * conflicts with a signal flag, System A returns "Cannot determine".
 */
import { sha256Hex } from './crypto.js';

export const MEDIA_MODEL_VERSION = 'ai-media/2.0.0-vit-int8';
export const SUPPORTED_IMAGE = ['image/jpeg', 'image/png', 'image/webp'];
export const SUPPORTED_VIDEO = ['video/mp4', 'video/webm', 'video/quicktime'];

export const AI_THRESHOLD_DETECTED = 0.65;
export const AI_THRESHOLD_CLEAR = 0.35;
export const AI_MIN_SIDE = 64;

export const AI_MODEL = {
  id: 'communityforensics-vit-int8',
  name: 'CommunityForensics DeepfakeDet ViT-Small (INT8)',
  family: 'Vision Transformer (ViT-Small), image classification',
  source: 'buildborderless/CommunityForensics-DeepfakeDet-ViT',
  revision: 'ac6ee457bea904a373065754107451793b56db00',
  developers: 'Jeongsoo Park and Andrew Owens (University of Michigan); ONNX export by Han Yoon, Borderless / Ethix R&D',
  license: 'MIT',
  runtime: 'ONNX Runtime Web 1.31.1 (WebAssembly CPU, single-thread)',
  modelPath: '../models/communityforensics-vit-int8.onnx',
  modelSha256: '968f113f1107d58bfc73444b6e87020e2d541780ad43b7a1ac3e3b18b86c2bbd',
  modelBytes: 23028026,
  input: '384x384 RGB; shortest edge resized to 440 then center crop; CLIP normalization',
  output: 'one logit -> sigmoid -> fake-class probability',
  thresholdPolicy: {
    detected: `fake probability >= ${AI_THRESHOLD_DETECTED.toFixed(2)}`,
    clear: `fake probability <= ${AI_THRESHOLD_CLEAR.toFixed(2)}`,
    cannot: `fake probability between ${AI_THRESHOLD_CLEAR.toFixed(2)} and ${AI_THRESHOLD_DETECTED.toFixed(2)}, or conflict with signal checks`,
  },
};

export const VERDICT = {
  detected: { code: 'detected', label: 'Evidence of manipulation detected.', tone: 'bad' },
  clear: { code: 'clear', label: 'No manipulation detected by the available checks.', tone: 'ok' },
  cannot: { code: 'cannot', label: 'Cannot determine.', tone: 'neutral' },
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
const median = (a) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const stdev = (a) => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1));
};

function sourceDimensions(source) {
  const w = source.naturalWidth || source.videoWidth || source.width || 0;
  const h = source.naturalHeight || source.videoHeight || source.height || 0;
  return { w, h };
}

function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function loadImageFromUrl(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('The image could not be decoded.'));
    img.src = url;
  });
}

/** Laplacian residual energy over 32x32 tiles. */
function tileResiduals(gray, w, h, tile = 32) {
  const energies = [];
  for (let ty = 1; ty + tile < h - 1; ty += tile) {
    for (let tx = 1; tx + tile < w - 1; tx += tile) {
      let sum = 0, n = 0;
      for (let y = ty; y < ty + tile; y += 2) {
        for (let x = tx; x < tx + tile; x += 2) {
          const i = y * w + x;
          const lap = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - w] - gray[i + w];
          sum += lap * lap; n++;
        }
      }
      if (n) energies.push(sum / n);
    }
  }
  return energies;
}

function rgbResidualDelta(rgba, w, h, tile = 32) {
  // Per-channel high-frequency energy, compared across channels.
  const chans = [[], [], []];
  for (let ty = 1; ty + tile < h - 1; ty += tile) {
    for (let tx = 1; tx + tile < w - 1; tx += tile) {
      for (let c = 0; c < 3; c++) {
        let sum = 0, n = 0;
        for (let y = ty; y < ty + tile; y += 2) {
          for (let x = tx; x < tx + tile; x += 2) {
            const i = (y * w + x) * 4 + c;
            const lap = 4 * rgba[i] - rgba[i - 4] - rgba[i + 4] - rgba[i - w * 4] - rgba[i + w * 4];
            sum += lap * lap; n++;
          }
        }
        if (n) chans[c].push(sum / n);
      }
    }
  }
  const means = chans.map(mean);
  const mx = Math.max(...means), mn = Math.min(...means);
  return mx > 0 ? (mx - mn) / mx : 0;
}

function bytesToLatin1(bytes) {
  let out = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) out += String.fromCharCode(...bytes.subarray(i, i + chunk));
  return out;
}

const GENERATOR_TAGS = ['midjourney', 'stable diffusion', 'stablediffusion', 'dall-e', 'dalle', 'adobe firefly', 'comfyui', 'invokeai', 'flux.1', 'imagen 3', 'sora'];

async function metadataSignals(file) {
  const head = new Uint8Array(await file.slice(0, 128 * 1024).arrayBuffer());
  const text = bytesToLatin1(head).toLowerCase();
  const tags = GENERATOR_TAGS.filter((t) => text.includes(t));
  const hasC2pa = text.includes('c2pa') || text.includes('content credentials');
  return { tags, hasC2pa };
}

/** Pure scoring for the four supporting signal checks (not the AI model). */
export function scoreFeatures(f) {
  const n1 = clamp01((f.noiseCV - 1.15) / 0.85);
  const n2 = clamp01((f.elaRatio - 4) / 12);
  const n3 = clamp01((f.channelDelta - 0.18) / 0.35);
  const n4 = f.generatorTag ? 1 : 0;
  const score = +(0.35 * n1 + 0.30 * n2 + 0.20 * n3 + 0.15 * n4).toFixed(3);
  const notable = [n1 > 0.5, n2 > 0.5, n3 > 0.5, n4 === 1];
  const notableCount = notable.filter(Boolean).length;

  const signals = [
    {
      id: 'A-EV-1', key: 'noise', name: 'Local noise inconsistency',
      value: `${f.noiseCV.toFixed(2)} coefficient of variation`,
      normalized: +n1.toFixed(2),
      plain: 'Compares high-frequency detail across 32-pixel tiles. A value far above the a-priori reference suggests detail was added or removed unevenly. Supporting signal only.',
    },
    {
      id: 'A-EV-2', key: 'ela', name: 'Recompression residual outlier',
      value: `${f.elaRatio.toFixed(2)}× p99.5 / median`,
      normalized: +n2.toFixed(2),
      plain: 'Re-encodes the image and measures where the change concentrates. Localized outliers can indicate an edited region; they also occur naturally in textured scenes. Supporting signal only.',
    },
    {
      id: 'A-EV-3', key: 'channel', name: 'Colour-channel noise difference',
      value: `${(f.channelDelta * 100).toFixed(1)}% relative difference`,
      normalized: +n3.toFixed(2),
      plain: 'Compares fine-detail energy in red, green, and blue. Uneven channel noise can accompany splices; it also occurs in legitimate processing. Supporting signal only.',
    },
    {
      id: 'A-EV-4', key: 'meta', name: 'Generator signature in metadata',
      value: f.generatorTag ? `tag found: ${f.generatorTag}` : 'none found',
      normalized: n4,
      plain: 'Searches the file header for known generator names. Metadata is easy to strip or forge, so absence proves nothing and presence is not proof of manipulation. Supporting signal only.',
    },
  ];

  let verdict = 'cannot';
  let reason = 'The signal checklist does not agree strongly enough for a decision.';
  if (f.tooSmall) {
    verdict = 'cannot';
    reason = `The image is ${f.width}×${f.height}; below the 256×256 minimum for stable tile statistics.`;
  } else if (score >= 0.60 && notableCount >= 2) {
    verdict = 'detected';
    reason = `${notableCount} signal checks crossed their a-priori cutoffs (checklist score ${score.toFixed(2)}). Supporting evidence only.`;
  } else if (score <= 0.30 && notableCount === 0) {
    verdict = 'clear';
    reason = 'No signal check crossed its a-priori cutoff.';
  }

  return {
    verdict, score, signals, notableCount, reason,
    whatWouldChange: verdict === 'cannot'
      ? 'A confident AI model score on a supported media type, or a higher-resolution source, could move this out of abstention. The signal checklist alone cannot.'
      : 'The AI model score is reported separately and is not averaged with this checklist.',
  };
}

/** Extract the heuristic signal features from a decoded image or a video frame. */
export async function extractImageFeatures(img) {
  const maxSide = 768;
  const { w: sourceWidth, h: sourceHeight } = sourceDimensions(img);
  const scale = Math.min(1, maxSide / Math.max(sourceWidth || 1, sourceHeight || 1));
  const w = Math.max(1, Math.round((sourceWidth || 1) * scale));
  const h = Math.max(1, Math.round((sourceHeight || 1) * scale));
  const canvas = canvasOf(w, h);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const j = i * 4;
    gray[i] = 0.299 * data[j] + 0.587 * data[j + 1] + 0.114 * data[j + 2];
  }
  const energies = tileResiduals(gray, w, h);
  const noiseMean = mean(energies);
  const noiseCV = noiseMean > 0 ? stdev(energies) / noiseMean : 0;
  const channelDelta = rgbResidualDelta(data, w, h);

  // ELA: re-encode at JPEG q=0.9 and compare pixel-level differences.
  const q = await loadImageFromUrl(canvas.toDataURL('image/jpeg', 0.9));
  const c2 = canvasOf(w, h);
  const ctx2 = c2.getContext('2d', { willReadFrequently: true });
  ctx2.drawImage(q, 0, 0, w, h);
  const { data: d2 } = ctx2.getImageData(0, 0, w, h);
  const diffs = [];
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const i = (y * w + x) * 4;
      const d = (Math.abs(data[i] - d2[i]) + Math.abs(data[i + 1] - d2[i + 1]) + Math.abs(data[i + 2] - d2[i + 2])) / 3;
      diffs.push(d);
    }
  }
  const med = Math.max(median(diffs), 0.25);
  const sorted = [...diffs].sort((a, b) => a - b);
  const p995 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.995))] || 0;
  const elaRatio = p995 / med;

  return { width: w, height: h, sourceWidth, sourceHeight, noiseCV, channelDelta, elaRatio };
}

/* ------------------------------ on-device AI model ------------------------------ */

const AI_INPUT_SIZE = 384;
const AI_SHORTEST_EDGE = 440;
const CLIP_MEAN = [0.48145466, 0.4578275, 0.40821073];
const CLIP_STD = [0.26862954, 0.26130258, 0.27577711];

export function sigmoid(z) {
  if (z >= 0) { const e = Math.exp(-z); return 1 / (1 + e); }
  const e = Math.exp(z);
  return e / (1 + e);
}

/** Format a probability as a percent without rounding values just below 1 up to 100%. */
export function formatProbabilityPercent(p) {
  const x = Number(p);
  if (!Number.isFinite(x)) return '—';
  const v = Math.max(0, Math.min(1, x)) * 100;
  if (v > 0 && v < 0.1) return `${v.toFixed(4)}%`;
  let d = 1;
  let s = v.toFixed(d);
  while (x < 1 && Number(s) >= 100 && d < 8) { d += 1; s = v.toFixed(d); }
  return `${s}%`;
}

/** Pure three-outcome mapping for a raw AI fake-class probability. */
export function classifyAI(probability) {
  const p = Number(probability);
  if (!Number.isFinite(p)) return 'cannot';
  if (p >= AI_THRESHOLD_DETECTED) return 'detected';
  if (p <= AI_THRESHOLD_CLEAR) return 'clear';
  return 'cannot';
}

/**
 * Pure decision rule for one image. The AI model is primary evidence; the
 * heuristic checklist is reported separately and can only force abstention
 * when it conflicts with a clear model result.
 */
export function combineImageEvidence({ aiProbability, heuristic = null, width = 0, height = 0 }) {
  const p = Number(aiProbability);
  const h = heuristic || { verdict: 'cannot', reason: 'Signal checklist was not run.' };
  if (!Number.isFinite(p)) {
    return { verdict: 'cannot', aiClass: 'cannot', reason: 'The AI model did not return a usable score. System A cannot determine.' };
  }
  if (width && height && Math.min(width, height) < AI_MIN_SIDE) {
    return { verdict: 'cannot', aiClass: 'cannot', reason: `The image is ${width}×${height}; below the ${AI_MIN_SIDE}×${AI_MIN_SIDE} minimum for reliable AI preprocessing.` };
  }
  const pct = formatProbabilityPercent(p);
  const aiClass = classifyAI(p);
  if (aiClass === 'detected') {
    const support = h.verdict === 'detected'
      ? 'The separate signal checklist also flagged.'
      : h.verdict === 'clear'
        ? 'The separate signal checklist did not flag; the model evidence drives this result.'
        : 'The separate signal checklist abstained.';
    return {
      verdict: 'detected', aiClass,
      reason: `AI model: ${pct} fake-class probability (at or above the ${AI_THRESHOLD_DETECTED.toFixed(2)} review threshold). ${support} This is evidence for review, not proof.`,
    };
  }
  if (aiClass === 'cannot') {
    return {
      verdict: 'cannot', aiClass,
      reason: `AI model: ${pct} fake-class probability, inside the ${AI_THRESHOLD_CLEAR.toFixed(2)}–${AI_THRESHOLD_DETECTED.toFixed(2)} abstention band.${h.verdict === 'detected' ? ' The separate signal checklist did flag.' : ''} System A does not decide from a borderline score.`,
    };
  }
  // AI says clear. A flagged heuristic is treated as conflicting evidence.
  if (h.verdict === 'detected') {
    return {
      verdict: 'cannot', aiClass,
      reason: `Evidence conflicts: the AI model scored ${pct} fake-class probability (below ${AI_THRESHOLD_CLEAR.toFixed(2)}), while the signal checklist flagged. System A abstains rather than forcing a verdict.`,
    };
  }
  const note = h.verdict === 'cannot' ? 'The signal checklist abstained.' : 'No signal check crossed its decision cutoffs.';
  return {
    verdict: 'clear', aiClass,
    reason: `AI model: ${pct} fake-class probability (below ${AI_THRESHOLD_CLEAR.toFixed(2)}). ${note} No available check found manipulation; that is not proof the media is authentic.`,
  };
}

/** Pure decision rule for sampled video frames. */
export function aggregateVideoEvidence(frames = []) {
  const valid = frames.filter((f) => Number.isFinite(Number(f.probability)));
  const n = frames.length;
  if (!n || !valid.length || valid.length !== n) {
    return { verdict: 'cannot', reason: 'No sampled video frame produced a usable AI score.', score: null, detectedCount: 0, clearCount: 0, cannotCount: n, heuristicFlagged: 0 };
  }
  const classes = frames.map((f) => classifyAI(f.probability));
  const detectedCount = classes.filter((c) => c === 'detected').length;
  const clearCount = classes.filter((c) => c === 'clear').length;
  const cannotCount = n - detectedCount - clearCount;
  const heuristicFlagged = frames.filter((f) => f.heuristic?.verdict === 'detected').length;
  const meanP = mean(frames.map((f) => Number(f.probability)));
  const pct = formatProbabilityPercent(meanP);
  const majority = Math.ceil(n / 2);
  const base = { score: meanP, detectedCount, clearCount, cannotCount, heuristicFlagged };
  if (detectedCount >= majority && detectedCount > clearCount) {
    return {
      ...base, verdict: 'detected',
      reason: `AI model flagged ${detectedCount} of ${n} sampled frames (mean fake-class probability ${pct}; threshold ${AI_THRESHOLD_DETECTED.toFixed(2)}). Video frames were sampled only and audio is not analyzed. Evidence for review, not proof.`,
    };
  }
  if (clearCount === n && heuristicFlagged === 0) {
    return {
      ...base, verdict: 'clear',
      reason: `AI model cleared all ${n} sampled frames (mean fake-class probability ${pct}, below ${AI_THRESHOLD_CLEAR.toFixed(2)}) and no signal check flagged. Only sampled frames were checked; this is not proof the video is authentic.`,
    };
  }
  return {
    ...base, verdict: 'cannot',
    reason: `Sampled frames do not agree: ${detectedCount} flagged, ${clearCount} cleared and ${cannotCount} borderline by the AI model; signal checklist flagged ${heuristicFlagged} frame(s). System A abstains on inconsistent video evidence.`,
  };
}

let ortLoading = null;
let sessionPromise = null;
let sessionLoadMs = null;

function configureOrt(ort) {
  ort.env.wasm.wasmPaths = new URL('../vendor/ort/', import.meta.url).href;
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.proxy = false;
  ort.env.logLevel = 'error';
}

function loadOrtScript() {
  if (globalThis.ort) return Promise.resolve(globalThis.ort);
  if (ortLoading) return ortLoading;
  ortLoading = new Promise((resolve, reject) => {
    const src = new URL('../vendor/ort/ort.wasm.min.js', import.meta.url).href;
    const existing = document.querySelector('script[data-solus-ort]');
    if (existing) {
      existing.addEventListener('load', () => resolve(globalThis.ort));
      existing.addEventListener('error', () => reject(new Error('ONNX Runtime Web script failed to load.')));
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.dataset.solusOrt = '1';
    script.onload = () => {
      if (!globalThis.ort) reject(new Error('ONNX Runtime Web loaded but did not expose its API.'));
      else resolve(globalThis.ort);
    };
    script.onerror = () => reject(new Error('ONNX Runtime Web script failed to load.'));
    document.head.appendChild(script);
  }).catch((err) => { ortLoading = null; throw err; });
  return ortLoading;
}

async function getOrt() {
  const ort = await loadOrtScript();
  configureOrt(ort);
  return ort;
}

/** Load the ONNX session once and reuse it for every analysis in this tab. */
export async function loadAIModel() {
  if (sessionPromise) return sessionPromise;
  sessionPromise = (async () => {
    const ort = await getOrt();
    const t0 = performance.now();
    const modelUrl = new URL(AI_MODEL.modelPath, import.meta.url).href;
    const session = await ort.InferenceSession.create(modelUrl, {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
    });
    sessionLoadMs = Math.round(performance.now() - t0);
    return session;
  })().catch((err) => {
    sessionPromise = null;
    throw err;
  });
  return sessionPromise;
}

/** Warm up the runtime and model (used by the benchmark and optional callers). */
export async function warmUpAIModel() {
  const t0 = performance.now();
  const session = await loadAIModel();
  const ort = await getOrt();
  const zeros = new Float32Array(3 * AI_INPUT_SIZE * AI_INPUT_SIZE);
  await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', zeros, [1, 3, AI_INPUT_SIZE, AI_INPUT_SIZE]) });
  return { loadMs: sessionLoadMs, warmupMs: Math.round(performance.now() - t0) };
}

/** Resize shortest edge to 440, center-crop 384, CLIP-normalize to NCHW float32. */
export function preprocessForAI(source) {
  const { w: sw, h: sh } = sourceDimensions(source);
  if (!sw || !sh) throw new Error('The media dimensions could not be read for AI preprocessing.');
  const scale = AI_SHORTEST_EDGE / Math.min(sw, sh);
  const nw = Math.max(AI_INPUT_SIZE, Math.round(sw * scale));
  const nh = Math.max(AI_INPUT_SIZE, Math.round(sh * scale));
  const canvas = canvasOf(nw, nh);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, sw, sh, 0, 0, nw, nh);
  const left = Math.floor((nw - AI_INPUT_SIZE) / 2);
  const top = Math.floor((nh - AI_INPUT_SIZE) / 2);
  const rgba = ctx.getImageData(left, top, AI_INPUT_SIZE, AI_INPUT_SIZE).data;
  const plane = AI_INPUT_SIZE * AI_INPUT_SIZE;
  const out = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) {
    const j = i * 4;
    out[i] = (rgba[j] / 255 - CLIP_MEAN[0]) / CLIP_STD[0];
    out[plane + i] = (rgba[j + 1] / 255 - CLIP_MEAN[1]) / CLIP_STD[1];
    out[2 * plane + i] = (rgba[j + 2] / 255 - CLIP_MEAN[2]) / CLIP_STD[2];
  }
  return { tensor: out, dims: [1, 3, AI_INPUT_SIZE, AI_INPUT_SIZE], resized: [nw, nh], crop: [left, top] };
}

async function runAIOnSource(source, onStage) {
  onStage?.('ai-load');
  const session = await loadAIModel();
  const ort = await getOrt();
  onStage?.('ai-run');
  const prepStart = performance.now();
  const { tensor, dims } = preprocessForAI(source);
  const prepMs = performance.now() - prepStart;
  const runStart = performance.now();
  const feeds = { [session.inputNames[0]]: new ort.Tensor('float32', tensor, dims) };
  const results = await session.run(feeds);
  const inferenceMs = performance.now() - runStart;
  const output = results[session.outputNames[0]];
  const logit = Number(output.data[0]);
  if (!Number.isFinite(logit)) throw new Error('The AI model returned a non-finite output.');
  const probability = sigmoid(logit);
  return {
    status: 'ok',
    modelId: AI_MODEL.id,
    modelName: AI_MODEL.name,
    modelVersion: MEDIA_MODEL_VERSION,
    probability,
    logit,
    classification: classifyAI(probability),
    preprocessMs: +prepMs.toFixed(1),
    inferenceMs: +inferenceMs.toFixed(1),
    modelLoadMs: sessionLoadMs,
    runtime: AI_MODEL.runtime,
    thresholds: { detected: AI_THRESHOLD_DETECTED, clear: AI_THRESHOLD_CLEAR },
  };
}

/* ------------------------------ result packaging ------------------------------ */

export function baseResult(partial) {
  return {
    system: 'A',
    modelVersion: MEDIA_MODEL_VERSION,
    scoreMeaning: 'AI fake-class probability (sigmoid output, 0–1). Uncalibrated; not a trust score and not proof of manipulation.',
    dataSource: 'USER-PROVIDED MEDIA',
    audio: 'Not analyzed for images.',
    ai: null,
    heuristic: null,
    limits: [
      'AI model: CommunityForensics DeepfakeDet ViT-Small (INT8), a third-party research model run locally. See Benchmarks for its measured held-out results and dataset limits; it is not validated for real-world decisions.',
      'Scope: built for synthetic or manipulated face imagery. Audio, documents, screenshots and non-face photos are outside its intended use, and scores on them are not validated.',
      'The AI output is an uncalibrated model probability and the signal checklist is a heuristic. Neither is proof that media is inauthentic, and a clear result never proves authenticity.',
      `System A returns Cannot determine when the AI score is between ${AI_THRESHOLD_CLEAR.toFixed(2)} and ${AI_THRESHOLD_DETECTED.toFixed(2)}, or when the AI model and a signal flag conflict.`,
      'The pipeline does not identify who created or manipulated media, and it does not try.',
    ],
    ...partial,
  };
}

export async function analyzeImageFile(file, options = {}) {
  const onStage = typeof options.onStage === 'function' ? options.onStage : () => {};
  const type = (file.type || '').toLowerCase();
  if (!SUPPORTED_IMAGE.includes(type)) {
    return baseResult({
      verdict: 'cannot', verdictLabel: VERDICT.cannot.label, tone: 'neutral',
      fileName: file.name, fileSize: file.size, fileType: type || 'unknown',
      reason: `Unsupported image type "${type || 'unknown'}". Supported: JPEG, PNG, WebP.`,
      signals: [], score: null, sha256: await sha256Hex(await file.arrayBuffer()),
    });
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImageFromUrl(url);
    const { w: sourceWidth, h: sourceHeight } = sourceDimensions(img);
    const sha256 = await sha256Hex(await file.arrayBuffer());
    const meta = await metadataSignals(file);
    if (Math.min(sourceWidth, sourceHeight) < AI_MIN_SIDE) {
      return baseResult({
        verdict: 'cannot', verdictLabel: VERDICT.cannot.label, tone: 'neutral',
        fileName: file.name, fileSize: file.size, fileType: type, sha256,
        width: sourceWidth, height: sourceHeight, score: null, signals: [],
        reason: `The image is ${sourceWidth}×${sourceHeight}; below the ${AI_MIN_SIDE}×${AI_MIN_SIDE} minimum for reliable AI preprocessing.`,
        ai: { status: 'skipped', reason: `Image below ${AI_MIN_SIDE}px minimum.`, modelId: AI_MODEL.id, modelName: AI_MODEL.name },
        c2paNote: meta.hasC2pa ? 'A C2PA / Content Credentials marker was found. Solus does not verify C2PA manifests, so this is not treated as evidence.' : 'No C2PA marker found in the first 128 KB. Absence is not evidence of manipulation.',
        framesAnalyzed: 1,
      });
    }
    const f = await extractImageFeatures(img);
    f.generatorTag = meta.tags[0] || null;
    f.tooSmall = Math.min(f.sourceWidth, f.sourceHeight) < 256;
    const heuristic = scoreFeatures(f);

    let ai;
    try {
      ai = await runAIOnSource(img, onStage);
    } catch (err) {
      return baseResult({
        verdict: 'cannot', verdictLabel: VERDICT.cannot.label, tone: 'neutral',
        fileName: file.name, fileSize: file.size, fileType: type, sha256,
        width: sourceWidth, height: sourceHeight, score: null, signals: heuristic.signals,
        heuristic: { verdict: heuristic.verdict, score: heuristic.score, notableCount: heuristic.notableCount, reason: heuristic.reason },
        reason: `The on-device AI model could not run (${err?.message || err}). No AI-assisted verdict was produced.`,
        ai: { status: 'unavailable', reason: String(err?.message || err), modelId: AI_MODEL.id, modelName: AI_MODEL.name },
        c2paNote: meta.hasC2pa ? 'A C2PA / Content Credentials marker was found. Solus does not verify C2PA manifests, so this is not treated as evidence.' : 'No C2PA marker found in the first 128 KB. Absence is not evidence of manipulation.',
        framesAnalyzed: 1,
      });
    }
    onStage?.('ai-done');
    const decision = combineImageEvidence({ aiProbability: ai.probability, heuristic, width: sourceWidth, height: sourceHeight });
    const verdictLabel = VERDICT[decision.verdict].label;
    const whatWouldChange = decision.verdict === 'cannot'
      ? 'A clearer model score on a supported media type, a second independent validated method, or the original higher-quality file could help a human reviewer. A borderline or conflicting score is not resolved by averaging.'
      : 'A larger independent evaluation on media like this one, provenance checked separately, and human review are needed before acting. A model score is never proof.';
    return baseResult({
      rawFeatures: { noiseCV: +f.noiseCV.toFixed(6), elaRatio: +f.elaRatio.toFixed(6), channelDelta: +f.channelDelta.toFixed(6), generatorTag: f.generatorTag || null },
      verdict: decision.verdict,
      verdictLabel,
      tone: VERDICT[decision.verdict].tone,
      fileName: file.name, fileSize: file.size, fileType: type,
      sha256,
      width: sourceWidth, height: sourceHeight,
      score: +ai.probability.toFixed(6),
      signals: heuristic.signals,
      notableCount: heuristic.notableCount,
      heuristic: { verdict: heuristic.verdict, score: heuristic.score, notableCount: heuristic.notableCount, reason: heuristic.reason },
      ai: { ...ai, probability: +ai.probability.toFixed(6), classification: decision.aiClass, evidenceId: 'A-AI-1', scoreMeaning: 'Fake-class probability from the on-device model (sigmoid output). Uncalibrated; not proof and not a trust score.' },
      reason: decision.reason,
      whatWouldChange,
      c2paNote: meta.hasC2pa ? 'A C2PA / Content Credentials marker was found. Solus does not verify C2PA manifests, so this is not treated as evidence.' : 'No C2PA marker found in the first 128 KB. Absence is not evidence of manipulation.',
      framesAnalyzed: 1,
    });
  } catch (err) {
    return baseResult({
      verdict: 'cannot', verdictLabel: VERDICT.cannot.label, tone: 'neutral',
      fileName: file.name, fileSize: file.size, fileType: type,
      reason: `The file could not be decoded: ${err.message}`,
      signals: [], score: null,
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

function seek(video, time) {
  return new Promise((resolve, reject) => {
    const onSeeked = () => { cleanup(); resolve(); };
    const onError = () => { cleanup(); reject(new Error('Video seek failed.')); };
    const cleanup = () => { video.removeEventListener('seeked', onSeeked); video.removeEventListener('error', onError); };
    video.addEventListener('seeked', onSeeked);
    video.addEventListener('error', onError);
    video.currentTime = time;
  });
}

export async function analyzeVideoFile(file, options = {}) {
  const onStage = typeof options.onStage === 'function' ? options.onStage : () => {};
  const type = (file.type || '').toLowerCase();
  if (!SUPPORTED_VIDEO.includes(type)) {
    return baseResult({
      verdict: 'cannot', verdictLabel: VERDICT.cannot.label, tone: 'neutral',
      fileName: file.name, fileSize: file.size, fileType: type || 'unknown',
      reason: `Unsupported video type "${type || 'unknown'}". Supported: MP4, WebM, MOV (if the browser can decode it).`,
      signals: [], score: null, sha256: await sha256Hex(await file.arrayBuffer()),
    });
  }
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true; video.playsInline = true; video.preload = 'auto'; video.src = url;
  try {
    await new Promise((resolve, reject) => {
      video.onloadedmetadata = resolve;
      video.onerror = () => reject(new Error('The browser could not decode this video.'));
    });
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    const sourceWidth = video.videoWidth || 0;
    const sourceHeight = video.videoHeight || 0;
    if (duration < 0.5) throw new Error('Video is too short to sample frames.');
    if (Math.min(sourceWidth, sourceHeight) < AI_MIN_SIDE) throw new Error(`Video frame size ${sourceWidth}×${sourceHeight} is below the ${AI_MIN_SIDE}×${AI_MIN_SIDE} minimum.`);
    const sampleCount = Math.min(6, Math.max(3, Math.floor(duration / 2)));
    const times = Array.from({ length: sampleCount }, (_, i) => Math.max(0.05, ((i + 0.5) / sampleCount) * duration));
    const frames = [];
    for (let i = 0; i < times.length; i++) {
      const t = Math.min(times[i], Math.max(0.05, duration - 0.1));
      await seek(video, t);
      onStage?.('frame', { index: i + 1, total: times.length });
      const frame = await extractImageFeatures(video);
      const heuristic = scoreFeatures({ ...frame, generatorTag: null, tooSmall: Math.min(sourceWidth, sourceHeight) < 256 });
      let ai;
      try {
        ai = await runAIOnSource(video, onStage);
      } catch (err) {
        throw new Error(`AI model failed on frame ${i + 1}: ${err?.message || err}`);
      }
      frames.push({
        time: +t.toFixed(2),
        probability: +ai.probability.toFixed(6),
        logit: +ai.logit.toFixed(4),
        classification: ai.classification,
        verdict: heuristic.verdict,
        heuristic: { verdict: heuristic.verdict, score: heuristic.score, notableCount: heuristic.notableCount, reason: heuristic.reason },
        signals: heuristic.signals,
        inferenceMs: ai.inferenceMs,
        noiseCV: +frame.noiseCV.toFixed(2), elaRatio: +frame.elaRatio.toFixed(2), channelDelta: +frame.channelDelta.toFixed(3),
      });
    }
    onStage?.('ai-done');
    const agg = aggregateVideoEvidence(frames);
    const sha256 = await sha256Hex(await file.arrayBuffer());
    const verdict = agg.verdict;
    const firstSignals = frames[0]?.signals || [];
    const inferenceTimes = frames.map((f) => f.inferenceMs);
    const lastAi = frames[frames.length - 1];
    const ai = {
      status: 'ok', modelId: AI_MODEL.id, modelName: AI_MODEL.name, modelVersion: MEDIA_MODEL_VERSION,
      evidenceId: 'A-AI-1', probability: agg.score === null ? null : +agg.score.toFixed(6),
      classification: verdict === 'clear' ? 'clear' : verdict === 'detected' ? 'detected' : 'cannot',
      thresholds: { detected: AI_THRESHOLD_DETECTED, clear: AI_THRESHOLD_CLEAR },
      framesScored: frames.length, detectedFrames: agg.detectedCount, clearedFrames: agg.clearCount, borderlineFrames: agg.cannotCount,
      inferenceMsMean: inferenceTimes.length ? +(mean(inferenceTimes)).toFixed(1) : null,
      runtime: AI_MODEL.runtime,
      scoreMeaning: 'Mean fake-class probability over sampled frames (sigmoid outputs). Uncalibrated; not proof and not a trust score.',
    };
    return baseResult({
      verdict, verdictLabel: VERDICT[verdict].label, tone: VERDICT[verdict].tone,
      fileName: file.name, fileSize: file.size, fileType: type, sha256,
      width: sourceWidth, height: sourceHeight, duration: +duration.toFixed(2),
      score: agg.score === null ? null : +agg.score.toFixed(6),
      frames: frames.map((f) => ({ time: f.time, probability: f.probability, classification: f.classification, verdict: f.verdict, score: f.probability, noiseCV: f.noiseCV, elaRatio: f.elaRatio, channelDelta: f.channelDelta })),
      framesAnalyzed: frames.length,
      signals: firstSignals,
      heuristic: { verdict: agg.heuristicFlagged ? 'detected' : (frames.every((f) => f.heuristic.verdict === 'clear') ? 'clear' : 'cannot'), score: null, notableCount: agg.heuristicFlagged, reason: `${agg.heuristicFlagged} of ${frames.length} sampled frames crossed a signal-checklist cutoff.` },
      ai,
      reason: agg.reason,
      whatWouldChange: 'A video model validated on held-out video frames, audio analysis, and human review would be required before a video result should influence a decision. The current image model on sampled frames is exploratory.',
      audio: 'Audio is not analyzed. Only sampled frames are checked.',
      limits: [...baseResult({}).limits, 'Video is checked by applying an image model to up to 6 sampled frames; video detection has not been benchmarked.'],
    });
  } catch (err) {
    return baseResult({
      verdict: 'cannot', verdictLabel: VERDICT.cannot.label, tone: 'neutral',
      fileName: file.name, fileSize: file.size, fileType: type,
      reason: `The video could not be analyzed: ${err.message}`,
      signals: [], score: null,
      ai: { status: 'unavailable', reason: String(err?.message || err), modelId: AI_MODEL.id, modelName: AI_MODEL.name },
    });
  } finally {
    URL.revokeObjectURL(url);
    video.removeAttribute('src');
    video.load();
  }
}
