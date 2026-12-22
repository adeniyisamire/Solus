/* Solus System A benchmark runner — loaded only by tests/bench_media.mjs.
 * Executes the real assets/js/media.js analyzeImageFile() pipeline, including
 * the bundled on-device ONNX model, on every image in benchmark_media/manifest.json.
 */
import {
  analyzeImageFile, warmUpAIModel, AI_MODEL, MEDIA_MODEL_VERSION,
  AI_THRESHOLD_DETECTED, AI_THRESHOLD_CLEAR, AI_MIN_SIDE,
} from '../assets/js/media.js';

window.runSolusMediaBenchmark = async () => {
  const status = document.getElementById('status');
  const manifestRes = await fetch('/benchmark_media/manifest.json', { cache: 'no-store' });
  if (!manifestRes.ok) throw new Error(`manifest fetch failed: ${manifestRes.status}`);
  const manifest = await manifestRes.json();

  status.textContent = 'Loading and warming the on-device AI model once…';
  let warmup = null;
  try {
    warmup = await warmUpAIModel();
  } catch (err) {
    warmup = { error: String(err && err.message ? err.message : err) };
  }

  const results = [];
  let i = 0;
  for (const item of manifest.items) {
    i++;
    status.textContent = `Analyzing ${i}/${manifest.items.length}: ${item.id}`;
    const rec = {
      id: item.id, label: item.label, class: item.class, format: item.format,
      width: item.width, height: item.height, cachePath: item.cache_path,
    };
    let t0 = 0;
    try {
      const res = await fetch(`/bench-cache/${item.cache_path}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`image fetch failed: ${res.status}`);
      const blob = await res.blob();
      const ext = item.format === 'png' ? 'png' : item.format === 'webp' ? 'webp' : 'jpg';
      const type = item.format === 'png' ? 'image/png' : item.format === 'webp' ? 'image/webp' : 'image/jpeg';
      const file = new File([blob], `${item.id}.${ext}`, { type });
      t0 = performance.now();
      const out = await analyzeImageFile(file);
      const elapsedMs = +(performance.now() - t0).toFixed(2);
      const ai = out.ai || {};
      rec.verdict = out.verdict;
      rec.verdictLabel = out.verdictLabel;
      rec.score = out.score;
      rec.aiStatus = ai.status || 'missing';
      rec.probability = Number.isFinite(Number(ai.probability)) ? Number(ai.probability) : null;
      rec.logit = Number.isFinite(Number(ai.logit)) ? Number(ai.logit) : null;
      rec.aiClass = ai.classification || null;
      rec.inferenceMs = Number.isFinite(Number(ai.inferenceMs)) ? Number(ai.inferenceMs) : null;
      rec.preprocessMs = Number.isFinite(Number(ai.preprocessMs)) ? Number(ai.preprocessMs) : null;
      rec.modelLoadMs = ai.modelLoadMs ?? null;
      rec.heuristicVerdict = out.heuristic?.verdict ?? null;
      rec.heuristicScore = out.heuristic?.score ?? null;
      rec.notableCount = out.notableCount ?? null;
      rec.reason = out.reason;
      rec.elapsedMs = elapsedMs;
      rec.rawFeatures = out.rawFeatures || null;
      rec.analyzedWidth = out.width ?? null;
      rec.analyzedHeight = out.height ?? null;
      rec.sha256 = out.sha256 || null;
      rec.signals = (out.signals || []).map((s) => ({ id: s.id, key: s.key, value: s.value, normalized: s.normalized }));
    } catch (err) {
      rec.error = String(err && err.message ? err.message : err);
      rec.elapsedMs = t0 ? +(performance.now() - t0).toFixed(2) : null;
    }
    results.push(rec);
  }
  status.textContent = `Done: ${results.length} images analyzed.`;
  return {
    schema: 'solus.media_benchmark.raw/2',
    modelVersion: MEDIA_MODEL_VERSION,
    model: AI_MODEL,
    thresholds: { detected: AI_THRESHOLD_DETECTED, clear: AI_THRESHOLD_CLEAR, minSide: AI_MIN_SIDE },
    warmup,
    userAgent: navigator.userAgent,
    ranAt: new Date().toISOString(),
    items: results,
  };
};
window.__solusBenchReady = true;
