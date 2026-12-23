# System A — external face-image benchmark (schema 2, on-device AI + separate checklist)

Status: **measured on a small external face-image set; System A remains BUILT NOT VALIDATED**. `[ACTUAL — EXTERNAL DATASET]`
Current receipt: `evidence/media_benchmark.json` (schema `solus.media_benchmark/2`, measured 2026-12-22T19:46:52.359Z).
Archived prior receipt: `evidence/media_benchmark_heuristic_v1.json` (schema `solus.media_benchmark/1`, pre-AI checklist-only negative baseline, preserved unchanged and embedded in schema 2 as `baseline`).

## Result in one paragraph

On the same external set of 80 face images (40 fake / 40 real), the shipped browser pipeline — on-device CommunityForensics DeepfakeDet ViT-Small INT8 ONNX through ONNX Runtime Web 1.31.1 WASM, followed by the separate signal checklist — ranked every fake image above every real image (AUROC 1.00, 95% CI 1.00–1.00; AUPRC 1.00, 95% CI 1.00–1.00) and under the fixed AI policy returned TP 40 · FP 0 · FN 0 · TN 40 (precision 1.00, recall 1.00, specificity 1.00, FPR 0.00, FNR 0.00; 0.0% abstention; 0.0% error among 80 decided). Fake-class probabilities averaged 0.9989 (min 0.9588, max 1.0000); real-class probabilities averaged 0.0038 (median 0.000006, max 0.1388). ECE (10 bins) 0.0025 and Brier 0.0003 are diagnostics only because the sigmoid output is uncalibrated. End-to-end latency in desktop headless Chrome was median 2563.2 ms / P95 2766.0 ms (AI inference median 2270.4 ms / P95 2460.1 ms; model load 1378 ms + warm-up 3886 ms).

**This is not an accuracy guarantee and not an untouched test set relative to model selection.** The model and the 0.65/0.35 thresholds were chosen using a separate Python pass over these same 80 manifest images. The browser run measures the real shipped pipeline, but the set is small (n=80), comes from one source, and is class-confounded. System A stays **BUILT NOT VALIDATED** and is not recommended for consequential decisions.

## What was evaluated

- **Code evaluated:** `assets/js/media.js` `analyzeImageFile()` unchanged during the run; SHA-256 of `media.js` and all model/runtime files are recorded in `evidence/media_benchmark.json` (`codeSha256`).
- **Model:** CommunityForensics DeepfakeDet ViT-Small, INT8 ONNX (`model_int8.onnx`), 23,028,026 bytes, SHA-256 `968f113f1107d58bfc73444b6e87020e2d541780ad43b7a1ac3e3b18b86c2bbd`, MIT license, from `buildborderless/CommunityForensics-DeepfakeDet-ViT` at revision `ac6ee457bea904a373065754107451793b56db00` (Park & Owens, CVPR 2025, arXiv:2411.04125).
- **Runtime:** ONNX Runtime Web 1.31.1, local WebAssembly, single-thread; no cloud inference. Preprocessing resizes the shortest edge to 440 px, center-crops to 384×384 RGB, applies CLIP normalization, and maps the single logit through a sigmoid to a fake-class probability.
- **Where it ran:** headless Chrome 159 (`Chrome/159.0.8154.108`) on Windows (Node v26.15.1 harness), via `tests/bench_media.mjs` and `tests/bench_media_runner.html` over the Chrome DevTools Protocol. No npm dependencies.
- **Dataset:** `ts0pwo/20K_real_and_deepfake_images` on Hugging Face, revision `4939e63b0c3ba595eaa11c35ac33a50ac01646e0`. The dataset card declares no license; images were cached outside the site (`../solus-benchmark-cache`) and not redistributed.
- **Sampling rule (fixed before the original benchmark):** list `fake/` and `real/` in path-sorted order; take the first 40 files per class whose decoded width and height are at least 256 px. No cherry-picking; every kept image was evaluated. 0 decode or analysis errors.
- **Labels:** `fake` = positive class, `real` = negative class, as named by the dataset folders.
- **Fixed AI policy (primary evidence):** fake-class probability ≥ 0.65 → “Evidence of manipulation detected”; ≤ 0.35 → clear only if the separate checklist did not flag; 0.35–0.65, a clear/flag conflict, or input under 64 px minimum side → “Cannot determine”. Video samples 3–6 frames and has not been benchmarked.
- **Separate checklist (supporting evidence only, never averaged with the AI probability):** four features with fixed cutoffs; score = 0.35·n1 + 0.30·n2 + 0.20·n3 + 0.15·n4; detected if ≥ 0.60 with ≥ 2 notable signals; clear if ≤ 0.30 with 0 notable signals; images under 256 px abstain. It runs on a copy downscaled to a 768-px maximum side.

## Measured numbers (schema 2 browser run)

| Metric | Value |
|---|---|
| n | 80 (40 fake, 40 real) |
| AUROC (95% CI) | 1.00 (1.00–1.00) |
| AUPRC (95% CI) | 1.00 (1.00–1.00) |
| TP / FP / FN / TN | 40 / 0 / 0 / 40 |
| Precision / recall / specificity | 1.00 / 1.00 / 1.00 |
| FPR / FNR | 0.00 / 0.00 |
| Outcomes on fake images | detected 40 · no detection 0 · cannot determine 0 |
| Outcomes on real images | detected 0 · no detection 40 · cannot determine 0 |
| Abstention | 0.0% overall (0.0% fake, 0.0% real) |
| Coverage / error among decided | 100.0% / 0.0% |
| Fake-class probability | mean 0.9989, median 0.999977, min 0.9588, max 1.0000 |
| Real-class probability | mean 0.0038, median 0.000006, min 0, max 0.1388 |
| Fake logit / real logit means | 10.3694 / −11.1415 |
| ECE (10 bins) / Brier (diagnostic only) | 0.0025 / 0.0003 |
| End-to-end latency (desktop headless Chrome) | median 2563.2 ms; P95 2766.0 ms |
| AI inference only | median 2270.4 ms; P95 2460.1 ms |
| Preprocess only | median 13.65 ms; P95 58.7 ms |
| Model load / warm-up inference | 1378 ms / 3886 ms |
| Confidence intervals | stratified bootstrap, 2,000 resamples, seed 2027 |

Separate checklist results in the same schema-2 run (not used for the primary AI outcome unless it conflicts): fake images 0 detected · 13 clear · 27 cannot determine (max score 0.45); real images 0 detected · 24 clear · 16 cannot determine (max score 0.48). Feature means (fake vs real): noiseCV 1.996 vs 1.297; ELA ratio 5.187 vs 5.728; colour-channel delta 0.0216 vs 0.1546; generator tag found 0 vs 0.

## Archived pre-AI baseline (schema 1, negative result)

`evidence/media_benchmark_heuristic_v1.json` is the earlier checklist-only benchmark on the same 80 images (measured 2026-12-19, before model integration), preserved unchanged and embedded as `baseline`. The heuristic-only pipeline reached AUROC 0.7275 (95% CI 0.6019–0.8406) and AUPRC 0.6945 (95% CI 0.5879–0.8454) but at its fixed rule detected **0 of 40** fake images (TP 0, FP 0, FN 40, TN 40; recall 0.00; precision undefined 0/0; specificity 1.00). It abstained on 53.8% overall (67.5% fake, 40.0% real); among the 46.2% decided, 35.1% were wrong (13 fakes called “No manipulation detected”). ECE 0.2781 and Brier 0.2953; latency median 242.05 ms, P95 326.2 ms. This baseline is no longer the live System A pipeline; it is retained as the honest negative result that motivated integrating the on-device classifier.

## Model selection and candidate note

- Candidate models and the 0.65/0.35 thresholds were chosen in a Python pass over the same 80 manifest images. Those Python selection metrics are context for engineering choices, **not** the published benchmark; the browser run above is the final System A evidence.
- One candidate (`deepfakev2_int8`) was rejected during selection because its score distributions overlapped (fake images scored on average lower than real images), so it would not have supported the fixed decision policy. The shipped CommunityForensics ViT-Small INT8 was selected after that review.
- Thresholds 0.65 and 0.35 were fixed in `assets/js/media.js` before the schema-2 browser benchmark and were not tuned afterward.

## Limitations

1. **Small n and wide uncertainty.** n=80, 40 per class, far below the target of ≥200 per class from two independent sources.
2. **Single source, face images only.** It does not test video, audio, in-the-wild deepfake clips, edited photographs, or document forgery.
3. **Class/format confound in the source data.** Every fake image is a 1024×1024 JPEG; real images mix PNG (12) and JPEG (28) at 333–1024 px. No image was altered, but any measured signal may partly reflect format and resolution rather than manipulation.
4. **Selection caveat.** Model and thresholds were chosen with a Python pass over the same 80 manifest images, so the benchmark is not untouched relative to model selection. It is final evidence for the shipped browser pipeline, not an independent generalization test.
5. **Perfect separation is a property of this set only.** AUROC 1.00 and 40/40 recall must never be presented as general accuracy, as “100% accurate,” or as validation for real-world decisions.
6. **No license declared** for the dataset; images were not redistributed. Verify terms before redistributing anything derived from them.
7. **Uncalibrated probabilities.** The sigmoid output is a model probability, not a calibrated real-world confidence; ECE/Brier are diagnostics only. INT8 quantization may diverge from full precision out of distribution.
8. **One desktop run.** Latency is desktop headless Chrome single-thread WASM, not a phone. Video is unbenchmarked; audio is not analyzed.

## Reproduce

```powershell
python tools/fetch_bench_media.py 40   # downloads images to ../solus-benchmark-cache and writes benchmark_media/manifest.json
node tests/bench_media.mjs             # runs the real AI + checklist pipeline in headless Chrome; writes schema 2; archives v1 if absent
python tools/build_registry.py         # copies measured values into data/registry.json (30 entries)
node tests/run_tests.mjs               # self-tests (111 checks) incl. media pipeline/AI policy tests
node tests/test_pwa.mjs                # offline reload incl. on-device AI (27 checks, 30 cached files)
```

Requires Python 3, Node 22+ (built-in WebSocket), and Chrome or Edge installed (set `CHROME_PATH` to override).

## Protocol notes carried forward

The original target protocol (two independent sources, ≥200 per class, leakage-resistant split by source, model/threshold selection on a disjoint validation split only, pre-registered analysis) is **PLANNED** for the next evaluation cycle. The present run is reported as-is: a small single-source external check, with the schema-2 AI result paired everywhere with this selection caveat, and the earlier failed checklist-only baseline kept visible.
