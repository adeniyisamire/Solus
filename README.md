# Solus — Evidence, not assurances.

**Thesis (16 words, used everywhere):**
> Solus separates media-manipulation, file-integrity, and authorized security evidence — and never collapses them into one trust score.

Solus is a static, local-first web platform (an installable offline web app) with three separate evidence systems and one evidence-bound explanation layer. It is a narrow rule-based **SI (Super Intelligence)** system in the expert-system and decision-rule tradition — explicit rules, Web Crypto verification, and template-only explanations, with no trained model weights and no language model at runtime. “SI” means Super Intelligence (October 2026 Challenge guidebook, p. 3; see the guidebook facts below). An AI coding agent (OpenCode · DeepSeek V4.1 Flash) helped build the platform, tests, benchmark harness, evidence documents, visual restyle, and paper under the team’s direction; the assistance is disclosed on the site, in the paper (§10), and in `evidence/ai_assistance_log.md`.

| System | What it answers | What it never does | Status |
|---|---|---|---|
| **A · Media signal check** | Do deterministic signal checks find evidence of manipulation? | Claim the media is authentic, or identify a creator | BUILT, NOT VALIDATED · PROTOTYPE (held-out result measured: AUROC 0.73, but recall 0.00 — see below) |
| **B · Trust Card** | Does this file match a signed SHA-256 record, and does the Ed25519 signature verify? | Prove the recording is true, unmanipulated, or who the signer is | BUILT AND VERIFIED |
| **C · Defensive log analysis** | Do authorized logs contain a documented pattern that warrants review? | Scan networks, monitor live systems, or confirm an attack | BUILT AND VERIFIED (synthetic benchmark only) |
| **D · Explanation layer** | What happened, on what evidence, and what are the limits? | Invent facts, name a culprit, or produce a trust score | BUILT AND VERIFIED |
| **PWA · Offline web app** | Does the site reopen and still work with the network off? | Install as a native `.ipa` / APK | BUILT AND VERIFIED in headless Chrome; phone install still VERIFY ON DEVICE |

Everything runs locally in the browser. There is no backend, no account, no analytics, no telemetry, and no upload.

**Deployment status: NOT YET DEPLOYED.** Configuration for Netlify, Vercel, Cloudflare Pages, and GitHub Pages is included — see [`DEPLOY.md`](DEPLOY.md). No public URL is claimed.

## Run it

Requirements: any modern browser; Python 3 for the local server; Node.js 20+ only for the tests and benchmarks. Headless Chrome or Edge is required for the browser-driven receipts.

```powershell
cd solus
python serve.py            # http://127.0.0.1:8080/  (set SOLUS_NO_BROWSER=1 to skip opening a browser)
```

Run the checks (from `solus/`):

```powershell
node tests/run_tests.mjs          # 80 self-tests → evidence/test_receipt.json
node tests/bench_logs.mjs         # System C synthetic benchmark → evidence/log_benchmark.json
python tools/fetch_bench_media.py # download external benchmark images to ../solus-benchmark-cache (one-time; not redistributed)
node tests/bench_media.mjs        # System A held-out benchmark → evidence/media_benchmark.json
node tests/test_pwa.mjs           # offline PWA test (headless Chrome) → evidence/pwa_offline_test.json
node tests/verify_site.mjs        # route/action/screenshot verification → evidence/site_verification.json + docs/screenshots/
python tools/generate_logs.py     # regenerate deterministic synthetic logs (seed 2027)
python tools/build_registry.py    # rebuild data/registry.json from evidence files
python tools/prior_art_search.py  # optional: requires network; repeats the recorded first-pass OpenAlex + arXiv search
node tests/test_trial.mjs         # trial instrument + analyzer E2E (synthetic software-test sessions only)
node trial/case_reference_checks.mjs # 66/66 synthetic case-reference checks against the real modules
python tools/build_trial_packet.py   # rebuild + verify the 8-page facilitator packet PDF
```

Run order used for the latest receipts: `run_tests.mjs` → `verify_site.mjs` (with `serve.py` running) → `test_pwa.mjs` → `build_registry.py` → `submission/build_submission.py`.

## Measured results (see `data/registry.json` for the current values)

- **System A — held-out external benchmark (ACTUAL — EXTERNAL DATASET; negative result).** n=80 face images (40 fake / 40 real) from `ts0pwo/20K_real_and_deepfake_images` (revision `4939e63b`), run through the real `assets/js/media.js` pipeline in headless Chrome. AUROC 0.73 (95% CI 0.60–0.84); AUPRC 0.69 (95% CI 0.59–0.85); TP 0 · FP 0 · FN 40 · TN 40. The fixed a-priori decision rule detected **0 of 40** fake images (recall 0.00, precision undefined 0/0), abstained on 53.8% overall (67.5% fake, 40.0% real), and was wrong on 35.1% of the 37 images it decided. Latency median 242.1 ms, P95 326.2 ms (desktop Chrome; not a phone). Disclosed confound: all fake images are 1024×1024 JPEG while real images mix PNG and JPEG at 333–1024 px. Conclusion: this pipeline is **not a validated detector**; the ranking signal does not survive the abstention thresholds. Full protocol and limitations: `tests/bench_media_protocol.md`, `evidence/media_benchmark.json`.
- **System B:** 22/22 checks in `evidence/test_receipt.json`. Valid cards verify; modified files → integrity mismatch; tampered signed fields and corrupted signatures → invalid signature; missing card → no record; missing signature or unsupported schema → unavailable.
- **System C (SYNTHETIC DATA ONLY):** 13/13 held-out alerts matched labeled scenarios; precision 1.00, recall 1.00; 13/13 scenarios in a 7-day chronological test window (262 events), including 6/6 `config_change` scenarios that never appear in the tuning window; 0 false alerts; latency 3.52 ms median / 12.31 ms P95 for 1,029 events on Node.js (latest run; read the current value from the registry). The generator encodes the same thresholds the rules use, so these numbers are expected and do **not** prove real-world effectiveness.
- **System D:** all explanations contain the six fields; the verifier rejects unknown evidence IDs and forbidden claims; 4/4 adversarial prompts refused (prompt injection, identity request, composite score, truth question); no language model is used.
- **Separation:** report and results contain zero composite-score keys; missing systems stay `null` and render as “No data for this system.”
- **Offline PWA (headless Chrome):** 23/23 checks; 24 static files precached; the local server was shut down **and** the network stack set offline, then the page reloaded from the service worker cache, rendered the hero and measured System A numbers, ran System C on bundled synthetic logs, and rendered the Benchmarks evidence page. Physical iPhone/Android install is **VERIFY ON DEVICE**.
- **Site verification (headless Chrome, 1440×1000 and 390×844):** **45/45 checks** (`evidence/site_verification.json`, ran 2026-12-20T06:47:59Z): all nine routes render with zero horizontal overflow and zero console errors, self-hosted fonts load, and the Console/Verify/refusal flows pass. Home-specific checks: the offline kinetic dot-matrix lattice canvas renders non-blank pixels (626×367 device-px drawing area at DPR 1; 350×300 CSS px and inside the 390 px mobile viewport), advances between frames, pauses on “Pause motion” (frame held while paused) and resumes; the **Super Intelligence** definition, guidebook citation, and AI-assistance disclosure are present in the home copy.

## Pages

- **Home** — thesis, kinetic offline canvas lattice (three separated dot bands orbiting one core, with Pause/Resume motion), the “SI approach” band (rule-based core, evidence-bound inference, AI-assisted engineering disclosure), two sourced national problems, three systems, proof strip, sources.
- **How it works** — DETECT → VERIFY → MONITOR → EXPLAIN; what each system can and cannot establish.
- **Console** — four sections (Media Security, Digital Verification, Cybersecurity Monitoring, Security Reports). Runs Media checks, Trust Card summary, log rules, explanations, review states, separated JSON/Markdown export, local history with 7-day retention.
- **Verify** — create a Trust Card from any file, verify a card + file, run five tamper tests, key fingerprint.
- **Benchmarks** — per-system numbers read from the registry; System A measured negative result with outcomes table, calibration/latency cards and a dataset-limits note; System C synthetic metrics; adversarial results; base-rate math.
- **Privacy**, **Limits**, **About**, **Download** (installable web app instructions + honest native-build statuses).

A local **synthetic demo card** can be prepared on the Verify page without uploading anything.

## Monday trial kit — display comparison (2026-12-21)

`trial/` holds a self-contained, offline **counterbalanced A/B display comparison** for 8–10 real volunteers at Skyline High School on Monday, December 21, 2026 (daytime). Each participant sees six constructed cases twice: once with a clearly labelled **Single Trust Score illustrative mock-up** (not a real product) and once with a **Separated Evidence** display in the Solus prototype format. The trial measures how the two display formats read to people; it does **not** measure Solus detection accuracy.

- **Open it:** `trial/index.html` in Chrome or Edge (normal mode). Practice mode is `trial/index.html?practice=1` — it writes nothing to browser storage and hides export buttons.
- **Print it:** `trial/Solus_Trial_Facilitator_Packet.pdf` — 8 pages, US Letter, 940,985 bytes, 14/14 checks in `trial/packet_build_receipt.json` (built 2026-12-20 from `trial/packet_print.html` by `tools/build_trial_packet.py`; pages 5–6 are the facilitator answer key — keep them from participants until the debrief). Editable companions: `trial/README.md`, `trial/facilitator_script.md`, `trial/case_matrix.md`, `trial/response_sheet.md`.
- **Software status:** the instrument, practice mode, reference checks (66/66, synthetic fixtures), end-to-end test (470 checks, synthetic software-test sessions `P01`/`P02` only, 0 external requests), and analyzer are built and verified. **The real trial has not been run:** there are no participant data and no trial results in this repository.
- **After the real trial:** keep raw JSON/CSV exports and paper sheets in a local backup folder **outside `solus/`**, then run `python tools/analyze_trial.py "<export.json>" --out "<folder>\analysis.md" --json "<folder>\analysis.json"` for descriptive, separate per-display metrics (no composite score, no significance tests). Do not upload raw exports. See `trial/README.md` for the full checklist.

## Install / offline

- `manifest.webmanifest` (standalone, `#/home` start URL, 192/512 px icons) + `sw.js` (cache `solus-offline-v2`, 24 precached files; network-first navigations with cached `index.html` fallback; cache-first same-origin static assets). Bump `CACHE` whenever any precached asset changes; keep the precache list at 24 entries so the PWA receipt and paper stay aligned.
- iPhone/iPad: Safari → Share → Add to Home Screen. Android: Chrome → Install app / Add to Home screen. Both need HTTPS in production.
- **Native iOS `.ipa`: NOT IMPLEMENTED** (needs macOS + Xcode). **Android APK: PLANNED** (no Android SDK/Gradle toolchain or device). No store build is offered.

## Repository layout

```
solus/
  index.html                 app shell (hash routing, CSP meta, PWA meta)
  manifest.webmanifest       web app manifest
  sw.js                      service worker (offline cache)
  serve.py                   local static server
  netlify.toml, vercel.json, _headers, .github/workflows/pages.yml   deploy configs (not yet deployed)
  DEPLOY.md                  deployment options + post-deploy checklist
  assets/
    css/app.css              birchenall.dev-style theme, self-hosted fonts only
    fonts/                   Geist Variable + IBM Plex Mono woff2 (self-hosted, no CDN)
    icons/                   icon.svg, icon-192.png, icon-512.png, apple-touch-icon.png
    js/crypto.js             SHA-256, Ed25519 (Web Crypto), canonical JSON, demo key store
    js/trustcard.js          System B: create + verify + five statuses
    js/media.js              System A: DOM feature extraction + pure scoring
    js/logs.js               System C: parsers, rules R1a/R1b/R2/R3/R4, audit, evaluation
    js/explain.js            System D: six-field templates, verifier, refusals, adversarial cases
    js/report.js             separated report builder + Markdown export + composite-key guard
    js/app.js                views, state, history, export, kinetic hero lattice canvas, service-worker registration
  data/
    registry.json            numbers registry — single source of truth (27 entries)
    logs_train.jsonl, logs_test.jsonl, logs_sample.jsonl
    labels_train.jsonl, labels_test.jsonl
    manifest.json            dataset manifest (synthetic logs)
  benchmark_media/
    manifest.json            System A benchmark manifest (URLs, labels, dimensions, SHA-256; no images)
  evidence/
    test_receipt.json        80/80 checks (generated)
    log_benchmark.json       System C synthetic metrics (generated)
    media_benchmark.json     System A held-out external benchmark (generated)
    pwa_offline_test.json    offline PWA receipt, 23/23 (generated)
    site_verification.json   route/action/font/console/canvas receipt, 45/45 (generated)
    adversarial_results.json System D cases (generated)
    prior_art_search_2026-12-19.json/.md   recorded first-pass prior-art search (OpenAlex, arXiv, target checks)
    claim_evidence_ledger.md, threat_model.md, status_table.md,
    data_boundary.md, receipts.md, prior_art.md, ai_assistance_log.md,
    team_identity_and_registration.md   grade sources, team-reported registration, role basis
  tests/
    run_tests.mjs            self-test suite (80 checks)
    bench_logs.mjs           System C benchmark
    bench_media.mjs          System A benchmark harness (headless Chrome via CDP, no npm deps)
    bench_media_runner.html  runs the real media.js pipeline inside Chrome
    bench_media_protocol.md  executed System A protocol + report + limitations
    test_pwa.mjs             offline PWA test
    test_trial.mjs           trial instrument + analyzer E2E test (synthetic sessions only; 470 checks)
    verify_site.mjs          site verification + screenshots
    fixtures/sample_gradient.png
  submission/
    Solus_2027_Trailblazer_Skyline.pdf   draft submission PDF (11 pages: title + 10 content; generated)
    solus_submission.html      editable source for the PDF
    build_submission.py        headless-Chrome renderer + pypdf verifier (25 checks)
    set_video_url.py           inserts the public video URL, then runs the --final build
    build_receipt.json         page/size/font/word-count/check receipt + placeholder list
    rubric_trace.md, TODO_BEFORE_SUBMISSION.md, README.md   internal trace, checklist, folder guide
    fonts/                     self-hosted Geist + IBM Plex Mono woff2 for print CSS
  trial/
    index.html, trial.js, cases.js, trial.css   offline counterbalanced A/B display-comparison instrument (six constructed cases)
    assets/fonts/            self-hosted fonts for the trial UI
    case_reference_checks.mjs/.json   66/66 synthetic reference checks against real modules (not trial data)
    reference/               synthetic fixtures for the reference checks only
    packet_print.html → Solus_Trial_Facilitator_Packet.pdf   8-page facilitator packet (generated)
    packet_build_receipt.json  14/14 packet build/layout checks; not trial data
    README.md, facilitator_script.md, case_matrix.md, response_sheet.md   run docs, script, answer key, paper log
  tools/
    generate_logs.py         deterministic labeled synthetic logs
    fetch_bench_media.py     downloads benchmark images to ../solus-benchmark-cache (outside the site)
    build_registry.py        builds data/registry.json from evidence
    prior_art_search.py      OpenAlex + arXiv first-pass prior-art search (writes dated JSON)
    analyze_trial.py         descriptive analyzer for anonymized trial exports (no composite score)
    build_trial_packet.py    headless-Chrome renderer + verifier for the facilitator packet PDF
    icon_render.html         icon rendering helper
```

## What is not built

- **Validated deepfake/media detection:** System A is BUILT, NOT VALIDATED. Its measured held-out recall under the fixed rule is 0.00 with 53.8% abstention.
- **Native iPhone/iPad `.ipa`:** NOT IMPLEMENTED (Windows build environment, no macOS/Xcode). **Android APK:** PLANNED.
- **Public deployment:** not performed; configs are ready. HTTPS is required for the service worker in production.
- **On-device phone install test:** not performed; must be verified on a real iPhone and Android device.
- **C2PA verification, audio analysis, live monitoring, federated learning:** PLANNED / NOT IMPLEMENTED. Nothing in the UI implies otherwise.
- **Real Skyline trial (8–10 volunteers, 2026-12-21):** **not yet run.** The offline instrument, facilitator packet, and analyzer are built and tested only on synthetic software-test sessions and fixtures. No participant data, comments, or trial results exist. Only completed sessions from real eligible volunteers count — never practice runs (`?practice=1`), automated software tests, incomplete sessions, team members, or anyone who knows the answer key.
- **Competition submission:** the 10-page paper is built and mechanically checked — `submission/Solus_2027_Trailblazer_Skyline.pdf` (11 pages: title + 10 content pages, 428,377 bytes = 0.41 MB, 25/25 checks in `submission/build_receipt.json`, `builtAt` 2026-12-20T07:24:38Z). It is **not yet final**: 1 `[VERIFY — …]` placeholder remains — the public video URL on the title page. The title-page grades are filled from school records (Samuel Adeniyi, Grade 11; Ethan Birchenall, Grade 12), the draft note is removed, and the §6 roles and §10 acknowledgement are grounded in the master brief's gate ownership and receipts (team approved keeping that wording on 2026-12-19). Five plain `[VERIFY]` tags remain for honest limitations. Run `python submission/set_video_url.py "https://..."` to insert the link and build with `--final`. See `submission/README.md`, `submission/TODO_BEFORE_SUBMISSION.md`, `submission/rubric_trace.md`.
- **Competition submission video:** not yet uploaded (team reported "No video uploaded yet" on 2026-12-19). The public video link is the one remaining `[VERIFY — …]` placeholder on the submission title page.
- **Registration:** **team-reported filed** on 2026-12-19 ("I have already registered"); not independently verified. The official guidebook listed the registration deadline as December 18, 2026 at 5:00 pm ET; the submission deadline is December 23, 2026 at 5:00 pm ET (2:00 pm PT). Eligibility and the current official rules at si.gov remain the team's responsibility. Record: `evidence/team_identity_and_registration.md`.

## 2027 Presidential SI Challenge — guidebook facts (checked 2026-12-19)

Source: *2027 Guidebook for Participation: Team-Based Competition* (October 2026, 27 pp.), saved locally as `Presidential SI Challenge guidebook.pdf`; official page `https://www.si.gov/initiatives/presidential-challenge` (reference [13], HTTP 200 on 2026-12-19).

- **“SI” means Super Intelligence** (guidebook p. 3). Solus uses the term as defined there and states its narrow, rule-based approach; example SI technologies listed in the guidebook (p. 6) include expert systems and decision trees.
- **Deadlines:** registration December 18, 2026, 5:00 pm ET; submission December 23, 2026, 5:00 pm ET (2:00 pm PT).
- **Paper:** single PDF, 10 content pages plus 1 title page, minimum 12-pt font, maximum 30 MB, Trailblazer sections 1–9 (title page, summary ≤ 1 page, objective, solution, safety, research supporting novel approach, learning achievements, next steps, references and acknowledgements).
- **Video:** one video, at most 4 minutes, at most 300 MB, public no-password link; judges watch only the first 4 minutes; test the link on several computers.
- **Official Trailblazer rubric (100 points):** Research Supporting Novelty 15 (tie-break #1), Challenge Definition and National Relevance 10, SI Solution 20 (tie-break #2), Process and Learning 15, Use and Validation of SI Concepts 20, Safety 10, Video Quality 10; eligibility includes Originality and Creativity and National Reach (guidebook p. 25 and eligibility section).
- **Original content:** guidebook p. 8 requires 100% of project content to be original and created for the Challenge after August 1, 2026. The guidebook does not prescribe an AI-disclosure form; AI assistance is disclosed in the paper (§10) and in `evidence/ai_assistance_log.md`, and the team must review every AI-assisted element against that rule before submitting.
- **Limits:** this was a reading of the published guidebook, not legal advice; the guidebook states that it does not replace the official rules at si.gov.

## Honest limits

- No system identifies a person or proves whether content is true.
- A valid Trust Card proves file integrity since signing and possession of a key, not capture authenticity.
- A security alert is a reason for review, not a confirmed attack. Only a human reviewer can confirm or dismiss it.
- Novelty rests on a narrow integration-and-validation claim backed by a recorded first-pass prior-art search (2026-12-19, OpenAlex/arXiv/targeted pages); it is not a systematic review, and no priority or “first” claim is made.
- The browser demo stores its signing key in IndexedDB (non-exported Web Crypto key). Android Keystore / iOS Keychain are planned for native builds; that difference is disclosed in the UI.
- System C results are on synthetic logs only; System A has a small (n=80) external benchmark with a class confound.
- No compliance claims (SOC 2, ISO 27001, NIST, HIPAA, GDPR) are made.

## Closing lines

> Turn on airplane mode. Watch it still work.
> It will be wrong sometimes, and it will say so.
> Trust should be accessible. Our core detection tools are free to use.
>
> Solus does not tell you what to trust. It shows you what the evidence supports.

The third line is used because this prototype has no payment mechanism and all core checks are available without payment. “Free forever” is not claimed.

## National figures cited on the Home page

1. FTC, “As Nationwide Fraud Losses Top $10 Billion in 2023, FTC Steps Up Efforts to Protect the Public” (Feb 9, 2024). https://www.ftc.gov/news-events/news/press-releases/2024/02/nationwide-fraud-losses-top-10-billion-2023-ftc-steps-efforts-protect-public
2. CNN, “Finance worker pays out $25 million after video call with deepfake ‘chief financial officer’” (Feb 4, 2024). https://www.cnn.com/2024/02/04/asia/deepfake-cfo-scam-hong-kong-intl-hnk/index.html
3. IBM Newsroom, “IBM Report: Escalating Data Breach Disruption Pushes Costs to New Highs” — Cost of a Data Breach Report 2024 (Jul 30, 2024). https://newsroom.ibm.com/2024-07-30-ibm-report-escalating-data-breach-disruption-pushes-costs-to-new-highs
4. Verizon, “2024 Data Breach Investigations Report” (May 1, 2024). https://www.verizon.com/business/resources/reports/2024/dbir/2024-dbir-data-breach-investigations-report.pdf

Team: Samuel Adeniyi & Ethan Birchenall · Skyline High School · Team Leader: Kristie Bennett · 2027 Presidential SI Challenge, High School Trailblazer Track.
