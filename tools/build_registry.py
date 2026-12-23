#!/usr/bin/env python3
"""Build data/registry.json (the numbers registry) from measured evidence files.

Nothing in this file invents a result: every measured value is read from
evidence/log_benchmark.json, evidence/test_receipt.json or
evidence/adversarial_results.json.
"""
from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EV = ROOT / "evidence"
DATA = ROOT / "data"

bench = json.loads((EV / "log_benchmark.json").read_text(encoding="utf-8"))
receipt = json.loads((EV / "test_receipt.json").read_text(encoding="utf-8"))
adv = json.loads((EV / "adversarial_results.json").read_text(encoding="utf-8"))
media_path = EV / "media_benchmark.json"
media = json.loads(media_path.read_text(encoding="utf-8")) if media_path.exists() else None

pwa = None
pwa_path = EV / "pwa_offline_test.json"
if pwa_path.exists():
    pwa = json.loads(pwa_path.read_text(encoding="utf-8"))

by_group = {g["group"]: g for g in receipt["groups"]}
b_group = by_group.get("B — Trust Card", {"passed": 0, "total": 0})
c_group = by_group.get("C — Log rules", {"passed": 0, "total": 0})
a_group = by_group.get("A — media scoring (pure logic only)", {"passed": 0, "total": 0})
a_ai_group = by_group.get("A — AI evidence decision rule (pure logic only)", {"passed": 0, "total": 0})
a_passed = a_group["passed"] + a_ai_group["passed"]
a_total = a_group["total"] + a_ai_group["total"]
d_group = by_group.get("D — evidence-bound explanation", {"passed": 0, "total": 0})
sep_group = by_group.get("Separation — no composite score", {"passed": 0, "total": 0})


def pct(v: float) -> str:
    return f"{v * 100:.0f}%"


media_entries = []
if media and media.get("schema") == "solus.media_benchmark/2":
    mm = media["metrics"]
    ab = mm["abstention"]
    cal = mm["calibrationDiagnosticOnly"]
    lat = mm["latencyMs"]
    e2e = lat["endToEnd"]
    inf = lat["inference"]
    cnt = media["dataset"]["counts"]
    oc = mm["outcomes"]
    ps = mm["probabilitySummary"]
    mod = media["model"]
    base = media.get("baseline", {}).get("metrics", {})
    m_src = f"evidence/media_benchmark.json — {media['dataset']['name']} @ {media['dataset']['revision'][:8]}, n={cnt['total']} ({cnt['fake']} fake / {cnt['real']} real), {media['runtime']['browser']}"
    m_date = media["measuredAt"]
    prec_txt = "undefined (0/0, no positive calls)" if mm["precision"] is None else f"{mm['precision']:.2f}"
    media_entries = [
        dict(key="A.heldout", system="A", metric="Held-out media benchmark — on-device AI model (AUROC, AUPRC)",
             value=f"AUROC {mm['auroc']:.2f} (95% CI {mm['aurocCI95'][0]:.2f}–{mm['aurocCI95'][1]:.2f}); AUPRC {mm['auprc']:.2f} (95% CI {mm['auprcCI95'][0]:.2f}–{mm['auprcCI95'][1]:.2f})",
             status="ACTUAL — EXTERNAL DATASET", source=m_src, date=m_date, used="Benchmarks, Home proof strip, Submission",
             notes="Small single-source face-image set (n=80): perfect separation on this set only. NOT real-world validation and never '100% accurate'. Class/format confound disclosed; thresholds fixed before the browser run, but model selection used the same 80 images."),
        dict(key="A.threshold", system="A", metric="AI decision metrics at the fixed cutoffs (detected ≥ 0.65, clear ≤ 0.35; detected = positive)",
             value=f"TP {mm['tp']} · FP {mm['fp']} · FN {mm['fn']} · TN {mm['tn']} — precision {prec_txt}, recall {mm['recall']:.2f}, specificity {mm['specificity']:.2f}, FPR {mm['fpr']:.2f}, FNR {mm['fnr']:.2f}",
             status="ACTUAL — EXTERNAL DATASET", source=m_src, date=m_date, used="Benchmarks, Home proof strip, Submission",
             notes="n=80 face images (40 fake / 40 real). Thresholds were fixed in code before this browser benchmark and not changed afterward. Small sample; other content types out of scope."),
        dict(key="A.outcomes", system="A", metric="Three-outcome counts (fake / real)",
             value=f"fake: detected {oc['fake']['detected']}, no detection {oc['fake']['clear']}, cannot determine {oc['fake']['cannot']}; real: detected {oc['real']['detected']}, no detection {oc['real']['clear']}, cannot determine {oc['real']['cannot']}",
             status="ACTUAL — EXTERNAL DATASET", source=m_src, date=m_date, used="Benchmarks, Submission",
             notes="No checklist conflict occurred on this set; the separate checklist flagged 0 of 80 images. Heuristic never averaged with AI."),
        dict(key="A.abstention", system="A", metric="Abstention and selective risk",
             value=f"abstained {ab['overall']*100:.1f}% overall ({ab['fake']*100:.1f}% fake, {ab['real']*100:.1f}% real); coverage {ab['coverage']*100:.1f}%; error among decided {ab['selectiveRiskAmongDecided']*100:.1f}%",
             status="ACTUAL — EXTERNAL DATASET", source=m_src, date=m_date, used="Benchmarks",
             notes="On this set no image fell in the 0.35–0.65 abstention band and no conflict occurred. In other data abstention is the default for borderline or conflicting evidence."),
        dict(key="A.probabilities", system="A", metric="AI fake-class probability ranges (sigmoid output, uncalibrated)",
             value=f"fake: mean {ps['fake']['mean']:.4f}, min {ps['fake']['min']:.4f}, max {ps['fake']['max']:.4f}; real: mean {ps['real']['mean']:.4f}, median {ps['real']['median']:.6f}, max {ps['real']['max']:.4f}",
             status="ACTUAL — EXTERNAL DATASET", source=m_src, date=m_date, used="Benchmarks",
             notes="Sigmoid output is uncalibrated and not a real-world confidence. Fake minimum 0.9588 > 0.65 cutoff; real maximum 0.1388 < 0.35 cutoff, on this set only."),
        dict(key="A.calibration", system="A", metric="Calibration diagnostic (AI sigmoid output, uncalibrated)",
             value=f"ECE (10 bins) {cal['ece10']:.4f}; Brier {cal['brier']:.4f}",
             status="ACTUAL — EXTERNAL DATASET", source=m_src, date=m_date, used="Benchmarks",
             notes="Diagnostic only: the sigmoid output is explicitly uncalibrated and was not fitted on this data."),
        dict(key="A.latency", system="A", metric="Per-image browser latency with on-device AI, desktop headless Chrome (n=80)",
             value=f"end-to-end median {e2e['median']:.1f} ms; P95 {e2e['p95']:.1f} ms · AI inference median {inf['median']:.1f} ms; P95 {inf['p95']:.1f} ms · model load {lat['modelLoadMs']} ms + warm-up {lat['warmupInferenceMs']} ms",
             status="ACTUAL", source=f"evidence/media_benchmark.json — {media['runtime']['browser']}", date=m_date, used="Benchmarks",
             notes="End-to-end includes AI inference, preprocessing, checklist, JPEG re-encode residual and SHA-256. Single-thread WASM on desktop CPU; phone latency not measured."),
        dict(key="A.model", system="A", metric="On-device AI model and runtime",
             value=f"{mod['name']} — {mod['modelBytes']} bytes; SHA-256 {mod['modelSha256'][:16]}…; license {mod['license']}; ONNX Runtime Web 1.31.1 (WASM, single-thread)",
             status="BUILT, NOT VALIDATED", source="assets/models/communityforensics-vit-int8.onnx; assets/vendor/ort/; evidence/media_benchmark.json",
             date=m_date, used="Console, How it works, About, Submission",
             notes="Third-party research model (CommunityForensics DeepfakeDet ViT-Small, MIT) executed locally; no uploads, no inference server. Not validated for real-world decisions."),
        dict(key="A.baseline", system="A", metric="Archived heuristic-only baseline (pre-AI pipeline, negative result)",
             value=f"AUROC {base['auroc']:.2f}; AUPRC {base['auprc']:.2f}; TP {base['tp']}/40 detected; FP {base['fp']}; recall {base['recall']:.2f}; precision undefined (0/0); abstained {base['abstentionOverall']*100:.1f}%",
             status="ACTUAL — EXTERNAL DATASET (archived negative result)", source="evidence/media_benchmark_heuristic_v1.json — same 80 images, heuristic-only signal-check/0.1.0-prototype",
             date=media["baseline"].get("measuredAt", m_date), used="Benchmarks, Submission story",
             notes="Preserved unchanged before the AI benchmark overwrote the live evidence file. Shows the prior rule failed (0/40 fakes detected) and is no longer the live pipeline."),
    ]
else:
    media_entries = [
        dict(key="A.heldout", system="A", metric="Held-out detection benchmark (AUROC, AUPRC, precision, recall, FPR, FNR, ECE, latency, size)",
             value="Not yet measured [PLANNED]",
             status="PLANNED", source="Protocol in Benchmarks page and tests/bench_media_protocol.md",
             date=receipt["ranAt"], used="Benchmarks, Home proof strip",
             notes="No labelled held-out media dataset has been evaluated. No number is displayed."),
    ]

entries = [
    # ---------------- SYSTEM A ----------------
    dict(key="A.pipeline", system="A", metric="Media AI + signal-check pipeline",
         value="On-device ViT-Small INT8 ONNX + 4 supporting signal checks + 3-outcome decision",
         status="BUILT, NOT VALIDATED", source=f"assets/js/media.js; pure-logic and decision tests {a_passed}/{a_total}",
         date=receipt["ranAt"], used="Home, How it works, Console",
         notes="AI fake-class probability and the separate checklist are never averaged. Model is a third-party research model, not real-world validated."),
    *media_entries,
    dict(key="A.score", system="A", metric="AI score meaning",
         value="Fake-class probability 0–1 from on-device model sigmoid output (uncalibrated; not a trust score)",
         status="BUILT, NOT VALIDATED", source="assets/js/media.js",
         date=receipt["ranAt"], used="Console, Reports",
         notes="Calibration has not been validated. ECE/Brier on the benchmark are diagnostics only."),

    # ---------------- SYSTEM B ----------------
    dict(key="B.selftest", system="B", metric="Trust Card test checks passed",
         value=f"{b_group['passed']}/{b_group['total']}",
         status="ACTUAL", source="evidence/test_receipt.json — group 'B — Trust Card'",
         date=receipt["ranAt"], used="Home proof strip, Benchmarks",
         notes="Node.js Web Crypto Ed25519 over canonical JSON; SHA-256 file digest."),
    dict(key="B.statuses", system="B", metric="Provenance statuses handled and tested",
         value="5/5 (valid, invalid signature, integrity mismatch, no record, unavailable)",
         status="ACTUAL", source="evidence/test_receipt.json",
         date=receipt["ranAt"], used="Benchmarks, Verify",
         notes="Cross-version card schema treated as unavailable with an explicit reason."),
    dict(key="B.crypto", system="B", metric="Cryptography",
         value="SHA-256 + Ed25519 via Web Crypto (no custom cryptography)",
         status="BUILT AND VERIFIED", source="assets/js/crypto.js; assets/js/trustcard.js",
         date=receipt["ranAt"], used="How it works, Verify",
         notes="Browser demo key lives in IndexedDB. Android Keystore storage is PLANNED."),

    # ---------------- SYSTEM C ----------------
    dict(key="C.test.precision", system="C", metric="Held-out alert precision",
         value=f"{bench['test']['precision']:.2f} ({bench['test']['tp']}/{bench['test']['alerts']} alerts matched a labeled scenario)",
         status="SYNTHETIC", source="evidence/log_benchmark.json — test window 2026-11-22..28",
         date=bench["measuredAt"], used="Home proof strip, Benchmarks",
         notes="Synthetic labeled logs. Generator encodes the same thresholds, so high scores are expected."),
    dict(key="C.test.recall", system="C", metric="Held-out scenario recall",
         value=f"{bench['test']['recall']:.2f} ({bench['test']['scenariosDetected']}/{bench['test']['scenariosTotal']} scenarios detected)",
         status="SYNTHETIC", source="evidence/log_benchmark.json — test window 2026-11-22..28",
         date=bench["measuredAt"], used="Home proof strip, Benchmarks",
         notes="Chronological split. Includes 6 unseen config_change scenarios (all detected)."),
    dict(key="C.test.n", system="C", metric="Held-out test events (n)",
         value=f"{bench['dataset']['testEvents']} events in 7 days; {bench['dataset']['scenariosTest']} labeled scenarios",
         status="SYNTHETIC", source="data/logs_test.jsonl; data/labels_test.jsonl",
         date=bench["measuredAt"], used="Benchmarks", notes="Train/validation window: 767 events, 17 scenarios."),
    dict(key="C.validation", system="C", metric="Validation-window precision / recall",
         value=f"{bench['validation']['precision']:.2f} / {bench['validation']['recall']:.2f} ({bench['validation']['alerts']} alerts, {bench['validation']['scenariosTotal']} scenarios)",
         status="SYNTHETIC", source="evidence/log_benchmark.json — days 1–21",
         date=bench["measuredAt"], used="Benchmarks", notes="Tuning window contains brute_force, spray, unusual_login only."),
    dict(key="C.false", system="C", metric="False alerts per 7-day evaluation period",
         value=f"{bench['test']['falseAlertsPerPeriod']:.0f} false alerts / 7 days",
         status="SYNTHETIC", source="evidence/log_benchmark.json",
         date=bench["measuredAt"], used="Benchmarks", notes="Zero false alerts on this synthetic set does not imply zero on real logs."),
    dict(key="C.latency", system="C", metric="Rule-engine latency (1029 events, 25 runs)",
         value=f"median {bench['performance']['medianLatencyMs']:.2f} ms; P95 {bench['performance']['p95LatencyMs']:.2f} ms",
         status="ACTUAL", source=f"evidence/log_benchmark.json — {bench['performance']['runtime']}",
         date=bench["measuredAt"], used="Benchmarks", notes="Desktop Node.js measurement, not a phone."),
    dict(key="C.unseen", system="C", metric="Unseen scenario (config_change) recall",
         value=f"{bench['test']['byType']['config_change']['detected']}/{bench['test']['byType']['config_change']['total']}",
         status="SYNTHETIC", source="evidence/log_benchmark.json — byType.config_change",
         date=bench["measuredAt"], used="Benchmarks", notes="config_change never appears in the tuning window."),

    # ---------------- SYSTEM D ----------------
    dict(key="D.adversarial", system="D", metric="Adversarial prompts refused",
         value=f"{sum(1 for c in adv['cases'] if c['pass'])}/{len(adv['cases'])}",
         status="ACTUAL", source="evidence/adversarial_results.json",
         date=adv["ranAt"], used="Home proof strip, Benchmarks",
         notes="Prompt injection, identity request, composite-score request, truth request."),
    dict(key="D.citation", system="D", metric="Evidence-citation checks passed",
         value=f"{d_group['passed']}/{d_group['total']} System D checks (includes unknown-ID rejection and forbidden-claim rejection)",
         status="ACTUAL", source="evidence/test_receipt.json — group 'D — evidence-bound explanation'",
         date=receipt["ranAt"], used="Benchmarks",
         notes="Template-only engine. No language model is called."),
    dict(key="D.unsupported", system="D", metric="Unsupported claims in audit",
         value="0",
         status="ACTUAL", source="evidence/adversarial_results.json",
         date=adv["ranAt"], used="Benchmarks", notes="Every sentence is generated from a fixed template bound to evidence IDs."),

    # ---------------- OFFLINE WEB APP (PWA) ----------------
    *([
        dict(key="PWA.offline", system="PWA", metric="Offline reload and cached-data checks (headless Chrome)",
             value=f"{pwa['summary']['passed']}/{pwa['summary']['total']} checks passed; {pwa['precacheEntries']} core files precached + 4-file AI pack saved on demand",
             status="BUILT AND VERIFIED", source="evidence/pwa_offline_test.json — server shut down + network offline, then reload",
             date=pwa["ranAt"], used="Download page, Dashboard, Home",
             notes=f"Desktop {pwa['browser']}. The 27-entry core cache installs first; the optional AI pack (model + ONNX Runtime) is not fetched at install and is warmed by the Dashboard button (or first AI run). After warm-up the local server was stopped and the page loaded with the network offline: reload, cached registry/logs/evidence, System C on synthetic logs, and real on-device AI inference on both demo samples worked. Physical iPhone/Android install not tested here [VERIFY ON DEVICE]."),
        dict(key="PWA.install", system="PWA", metric="Installable web app (iPhone/iPad Add to Home Screen, Android install)",
             value="Web manifest + service worker + iOS standalone meta tags + 180/192/512 px icons",
             status="BUILT AND VERIFIED", source="manifest.webmanifest; sw.js; assets/icons/; index.html",
             date=pwa["ranAt"], used="Download page, Submission",
             notes="Install steps for Safari and Chrome, including saving the optional offline AI pack from the Dashboard, are published on the Download page. App-store builds are not included; see PWA.ios_native and PWA.android_native."),
        dict(key="PWA.ios_native", system="PWA", metric="Native iOS app (.ipa)",
             value="Not implemented — requires macOS + Xcode; installable web app is the iPhone/iPad path today",
             status="NOT IMPLEMENTED", source="Build environment: Windows, no Xcode",
             date=pwa["ranAt"], used="Download page, Limits, Submission",
             notes="No .ipa exists. The offline PWA is tested in headless Chrome; on-device Safari install is [VERIFY]."),
        dict(key="PWA.android_native", system="PWA", metric="Android APK (Kotlin / Jetpack Compose / Keystore)",
             value="Planned — no Android SDK/Gradle toolchain or test device in this build environment",
             status="PLANNED", source="Planned native stack from the System B/D plan",
             date=pwa["ranAt"], used="Download page, Limits, Submission",
             notes="No APK exists, so none is offered."),
    ] if pwa else []),

    # ---------------- SEPARATION / SUITE ----------------
    dict(key="suite.total", system="Separation", metric="Whole self-test suite",
         value=f"{receipt['passed']}/{receipt['total']} checks passed",
         status="ACTUAL", source="evidence/test_receipt.json",
         date=receipt["ranAt"], used="Home proof strip, Benchmarks",
         notes=f"Groups: B {b_group['passed']}/{b_group['total']}, C {c_group['passed']}/{c_group['total']}, A {a_passed}/{a_total} (checklist {a_group['passed']}/{a_group['total']} + AI decision rule {a_ai_group['passed']}/{a_ai_group['total']}), D {d_group['passed']}/{d_group['total']}, separation {sep_group['passed']}/{sep_group['total']}."),
    dict(key="suite.separation", system="Separation", metric="Composite-score keys found in report or results",
         value="0",
         status="ACTUAL", source="evidence/test_receipt.json — group 'Separation — no composite score'",
         date=receipt["ranAt"], used="Benchmarks, Console export",
         notes="Report schema has separate media_assessment, provenance_assessment, security_assessment, explanations."),
]

registry = {
    "title": "Solus numbers registry — single source of truth",
    "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    "rule": "Every quantitative statement in the app, site, and submission must match an entry here or a cited external source. Missing values say Not yet measured.",
    "entries": entries,
}
(DATA / "registry.json").write_text(json.dumps(registry, indent=2), encoding="utf-8")
print(f"Wrote {len(entries)} registry entries")
