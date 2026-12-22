# System A — held-out media benchmark (executed; negative result)

Status: **measured, and the fixed decision rule failed** `[ACTUAL — EXTERNAL DATASET]`.
Evaluation receipt: `evidence/media_benchmark.json`. Site copy: Benchmarks page and `data/registry.json` entries `A.*`.

## Result in one paragraph

On an external public dataset of 80 face images (40 fake/deepfake, 40 real), the unmodified `analyzeImageFile()` pipeline in `assets/js/media.js` ranked fake images above real images modestly (AUROC 0.73, 95% CI 0.60–0.84; AUPRC 0.69, 95% CI 0.59–0.85). At the fixed a-priori decision rule it detected **none** of the 40 fake images (TP 0, FN 40; recall 0.00). It flagged no real image either (FP 0, TN 40; specificity 1.00, FPR 0.00). Precision is undefined because the rule made no positive call (0/0). It abstained on 53.8% of images (67.5% of fakes, 40.0% of real images); among the 46.2% it decided, 35.1% were wrong (13 fake images returned "No manipulation detected by the available checks"). The score is uncalibrated; ECE (10 bins) 0.278 and Brier 0.295 are transparency diagnostics, not probability claims.

We did **not** change thresholds, features, or weights after seeing these results. The prototype remains labelled **BUILT, NOT VALIDATED** and is not presented as a deepfake detector.

## What was evaluated

- **Code evaluated:** `assets/js/media.js` (`analyzeImageFile`), unchanged in logic; SHA-256 of the file at evaluation time is recorded in `evidence/media_benchmark.json` (`codeSha256`).
- **Where it ran:** headless Chrome 159 on Windows (Node v26.15.1 test harness), real browser image decode, canvas statistics, JPEG re-encode residual, metadata scan, SHA-256.
- **Harness:** `tests/bench_media.mjs` starts a local static server, drives `tests/bench_media_runner.html` over the Chrome DevTools Protocol, and reads the manifest. No npm dependencies.
- **Dataset:** `ts0pwo/20K_real_and_deepfake_images` on Hugging Face, revision `4939e63b0c3ba595eaa11c35ac33a50ac01646e0`. The dataset card describes 17,354 real and deepfake face images (the uploader removed ~2,600 UK Crown-protected files). No license is declared on the dataset card.
- **Sampling rule (fixed before evaluation):** list `fake/` and `real/` in path-sorted order; take the first 40 files per class whose decoded width and height are at least 256 px. No cherry-picking; every kept image was evaluated. 0 decode or analysis errors.
- **Labels:** `fake` = positive class, `real` = negative class, as named by the dataset folders.
- **Decision rule (unchanged, a priori):** Detected when score ≥ 0.60 and ≥ 2 notable signals; No manipulation detected when score ≤ 0.30 and 0 notable signals; otherwise Cannot determine. Inputs under 256 px abstain.

## Measured numbers

| Metric | Value |
|---|---|
| n | 80 (40 fake, 40 real) |
| AUROC (95% CI) | 0.73 (0.60–0.84) |
| AUPRC (95% CI) | 0.69 (0.59–0.85) |
| TP / FP / FN / TN | 0 / 0 / 40 / 40 |
| Precision | undefined (0/0, no positive calls) |
| Recall (sensitivity) | 0.00 |
| Specificity | 1.00 |
| FPR / FNR | 0.00 / 1.00 |
| Outcomes on fake images | detected 0 · no detection 13 · cannot determine 27 |
| Outcomes on real images | detected 0 · no detection 24 · cannot determine 16 |
| Abstention | 53.8% overall (67.5% fake, 40.0% real) |
| Coverage / error among decided | 46.2% / 35.1% |
| ECE (10 bins) / Brier (diagnostic only) | 0.278 / 0.295 |
| Latency per image (desktop headless Chrome) | median 288.4 ms; P95 358.7 ms (min 91.2; max 535.7) |
| Confidence intervals | stratified bootstrap, 2,000 resamples, seed 2027 |

Feature means (fake vs real): noiseCV 1.996 vs 1.297; ELA ratio 5.187 vs 5.728; colour-channel noise delta 0.0216 vs 0.1546; generator metadata tag found 0 vs 0. Score range: fake 0.003–0.45; real 0–0.48. No image reached the 0.60 detected threshold.

## Limitations

1. **Single source, face images only.** It does not test video, audio, in-the-wild deepfake clips, edited photographs, or document forgery.
2. **Class confound in the source data.** Every fake image is a 1024×1024 JPEG; real images mix PNG (12) and JPEG (28) with a minimum side of 333–1024 px. The pipeline resizes to a maximum side of 768 px. Any measured signal may partly reflect format and resolution rather than manipulation.
3. **Small n.** n=80 gives wide confidence intervals and is below the original target of ≥200 per class from two independent sources. Treat this as a first held-out evaluation, not a definitive one.
4. **No license declared** for the dataset. Images were not redistributed; they live in a local cache outside the site folder (`../solus-benchmark-cache`). Verify terms before redistributing anything derived from them.
5. **Uncalibrated score.** ECE and Brier are reported for transparency only. The score is not a probability.
6. **One run, one machine.** Latency is desktop headless Chrome, not a phone. No threshold tuning or repair cycle has been attempted yet.

## Lessons recorded

- The ranking signal (AUROC 0.73) is real but small; the composite score and the 0.60/0.30 cut-offs were set without data, and they are badly mismatched to the score distribution on this set (maximum observed score 0.48).
- The conservative three-outcome design worked as intended in one respect: it mostly abstained or chose "no manipulation detected" rather than crying wolf. It still mislabelled 13 of 40 fakes as "no manipulation detected", which is why a "clear" verdict must never be read as proof of authenticity.
- Reporting the failure is the point. Any repair (recalibrating thresholds on a separate validation split, or replacing heuristics with a trained model) must be validated on data not used for that repair and recorded as a new evaluation.

## Reproduce

```
python tools/fetch_bench_media.py 40     # downloads images to ../solus-benchmark-cache and writes benchmark_media/manifest.json
node tests/bench_media.mjs               # runs the real pipeline in headless Chrome; writes evidence/media_benchmark.json
python tools/build_registry.py           # copies measured values into data/registry.json
```

Requires Python 3, Node 22+ (built-in WebSocket), and Chrome or Edge installed (set `CHROME_PATH` to override).

## Protocol notes carried forward

The original protocol (two independent sources, ≥200 per class, leakage-resistant split by source, validation-only threshold tuning) remains the target for any future claim. It is listed as **PLANNED** for the next evaluation cycle. The present run is reported as-is: a smaller external held-out check, with its negative result shown wherever System A numbers appear.
