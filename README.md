# Solus — Evidence, not assurances.

**Thesis (16 words, used everywhere):**
> Solus separates media-manipulation, file-integrity, and authorized security evidence — and never collapses them into one trust score.

Solus is a local-first web platform (an installable offline web app) in **public beta** (`1.1.0-beta.1`), with three separate evidence systems, one evidence-bound explanation layer, and an optional text-only feedback/admin backend. It is a narrow **SI (Super Intelligence)** system in the expert-system, decision-rule, and applied-ML tradition — an on-device open-source vision-transformer classifier, explicit signal checks, Web Crypto verification, deterministic log rules, and template-only explanations, with no generative model and no cloud inference. “SI” means Super Intelligence (October 2026 Challenge guidebook, p. 3; see the guidebook facts below). An AI coding agent (OpenCode · DeepSeek V4.1 Flash) helped build the platform, tests, benchmark harness, model integration, evidence documents, visual restyle, paper, and public-beta server under the creator’s (Samuel Adeniyi’s) direction; the assistance is disclosed on the site, in the paper (§10), and in `evidence/ai_assistance_log.md`.

| System | What it answers | What it never does | Status |
|---|---|---|---|
| **A · Media check** | Does an on-device classifier plus separate signal checklist find evidence of manipulation? | Claim the media is authentic, or identify a creator | BUILT, NOT VALIDATED (80-image face benchmark: AUROC 1.00 and 40/40 fakes detected; tiny single-source set with a model-selection caveat — see below) |
| **B · Trust Card** | Does this file match a signed SHA-256 record, and does the Ed25519 signature verify? | Prove the recording is true, unmanipulated, or who the signer is | BUILT AND VERIFIED |
| **C · Defensive log analysis** | Do authorized logs contain a documented pattern that warrants review? | Scan networks, monitor live systems, or confirm an attack | BUILT AND VERIFIED (synthetic benchmark only) |
| **D · Explanation layer** | What happened, on what evidence, and what are the limits? | Invent facts, name a culprit, or produce a trust score | BUILT AND VERIFIED |
| **PWA · Offline web app** | Does the site reopen and still work with the network off, including on-device AI inference? | Install as a native `.ipa` / APK | BUILT AND VERIFIED in headless Chrome; phone install still VERIFY ON DEVICE |

All analysis runs locally in the browser, including the quantized image classifier and the ONNX Runtime WebAssembly runtime. Media files, logs, and analysis results are never sent to the server; the optional feedback form sends only the text a visitor explicitly types and consents to submit. There are no public accounts, no analytics, no telemetry, and no third-party requests. The beta server (`server.mjs`, zero npm dependencies, Node built-in `node:sqlite`) exists only for optional text feedback, a single-admin triage inbox, and serving the allowlisted public site files with security headers.

**Deployment status: LIVE public beta at <https://adeniyisamire.github.io/Solus/>.** The allowlisted `dist/` site is deployed by `.github/workflows/pages.yml` from `main`: commit `4850401` replaced the legacy root-upload workflow, and Actions run `51226597352` completed successfully at 2026-12-23T02:18:21Z. The launch/sole-creator commit `639630e` was deployed by Actions run `51232130725` (success 2026-12-23T02:52:23Z) and verified live (old private paths such as `/submission/…pdf`, `/tests/`, `/trial/`, `/evidence/receipts.md`, and `/server.mjs` now return 404). GitHub Pages is static-only, so feedback/admin show the API-unavailable notice and the full custom header suite is not applied (CSP is also enforced by the `<meta http-equiv>` tag). No Mode B server, custom domain, Solus email address, timed deployment, social account/token, or post exists. The public site and launch hub credit **Samuel Adeniyi** as sole creator (“Created by Samuel Adeniyi. Independent student project; no school, DOE, ORISE, or government endorsement is implied.”). Social launch copy, the `#/share` hub, the dry-run publisher, and the owner-gated workflow are described in [`SOCIAL_LAUNCH_PLAYBOOK.md`](SOCIAL_LAUNCH_PLAYBOOK.md). See also [`DEPLOY.md`](DEPLOY.md), [`PRODUCTION_RUNBOOK.md`](PRODUCTION_RUNBOOK.md), and [`SECURITY_REVIEW.md`](SECURITY_REVIEW.md).

## Run it

Requirements: any modern browser; **Node.js 22.5+** (tested on Node 26.15.1) for the public-beta server, tests, and benchmarks (`node:sqlite` is built in; there are no npm dependencies to install); Python 3 for the static preview and build tools. Headless Chrome or Edge is required for the browser-driven receipts.

```powershell
cd solus
node server.mjs            # http://127.0.0.1:8080/ — public-beta server: static allowlist, optional feedback form, admin API
python serve.py            # static-only preview (no feedback API, no server security headers); SOLUS_NO_BROWSER=1 skips opening a browser
```

The beta server binds `127.0.0.1` by default and writes its SQLite database to `var/solus-beta.sqlite` (gitignored). Create a single local admin before using the inbox — there are no default credentials:

```powershell
$env:SOLUS_ADMIN_PASSWORD = "use-a-long-unique-passphrase-here"
node server.mjs --create-admin admin
```

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `8080` | HTTP port. |
| `HOST` | `127.0.0.1` | Bind address. Set `0.0.0.0` only behind a reverse proxy / on a host that requires it. |
| `SOLUS_DB_PATH` | `var/solus-beta.sqlite` | SQLite file (`:memory:` is used by the tests). Parent directory is created. |
| `SOLUS_RETENTION_DAYS` | `90` | Reports older than this are purged at startup and hourly (allowed range 1–3650). Audit entries are kept 365 days; expired 8-hour admin sessions are deleted. |
| `SOLUS_TRUST_PROXY=1` | off | Trust the first `X-Forwarded-For` / `X-Forwarded-Proto` hop for rate limiting and `Secure` cookies. Enable only behind a trusted proxy. |
| `SOLUS_SECURE_COOKIES=1` | off | Force the `Secure` cookie flag (otherwise set automatically for HTTPS requests or trusted `X-Forwarded-Proto: https`). |
| `SOLUS_ADMIN_PASSWORD` | — | Read only by `--create-admin`; never stored or printed in plain text. |

Run the checks (from `solus/`):

```powershell
node tests/run_tests.mjs          # 177 self-tests incl. validation, public-beta, launch/sole-creator checks → evidence/test_receipt.json
node --test tests/test_social.mjs # 10 launch-kit + mocked social-publisher checks (no network)
node tests/test_server.mjs        # 107 beta-server/security/staging checks, in-memory SQLite → evidence/server_test.json
node tests/test_pwa.mjs           # 35 offline PWA checks: small core + optional AI pack warmed, then real offline AI (headless Chrome) → evidence/pwa_offline_test.json
node tests/bench_logs.mjs         # System C synthetic benchmark → evidence/log_benchmark.json
node tests/bench_media.mjs        # System A browser AI benchmark → evidence/media_benchmark.json (schema 2; archives prior heuristic evidence once)
python tools/generate_logs.py     # regenerate deterministic synthetic logs (seed 2027)
python tools/build_registry.py    # rebuild data/registry.json from evidence files
node tests/test_trial.mjs         # archived trial instrument + analyzer E2E (synthetic software-test sessions only)
node trial/case_reference_checks.mjs # 66/66 synthetic case-reference checks against the real modules
python tools/build_trial_packet.py   # rebuild + verify the 8-page facilitator packet PDF
python tools/stage_public.py      # stage the allowlisted public site into dist/ (never publish the repo root)
```

Site verification runs against the real beta server (it needs the API for feedback/admin checks; on a static-only host it skips those and checks the unavailable notice):

```powershell
$env:SOLUS_DB_PATH = "$PWD\var\verify-site.sqlite"
$env:SOLUS_ADMIN_PASSWORD = "temp-verify-only-passphrase"
$env:PORT = "18080"
node server.mjs --create-admin verifyadmin
$server = Start-Process node "server.mjs" -PassThru -WindowStyle Hidden
try {
  $env:SOLUS_VERIFY_ADMIN_USER = "verifyadmin"; $env:SOLUS_VERIFY_ADMIN_PASSWORD = "temp-verify-only-passphrase"
  node tests/verify_site.mjs http://127.0.0.1:18080/     # 89 checks → evidence/site_verification.json + docs/screenshots/
} finally { Stop-Process -Id $server.Id -Force; Remove-Item -Force var\verify-site.sqlite* }
```

The System A browser benchmark needs the 80 manifest images in `../solus-benchmark-cache` (outside the site, not redistributed). Rebuild the registry after any receipt changes. Final rerun order: `run_tests.mjs` → `test_server.mjs` → `test_pwa.mjs` → `verify_site.mjs` (against `node server.mjs` with a temporary DB/admin) → `test_trial.mjs` → `trial/case_reference_checks.mjs` → `build_registry.py` → `stage_public.py`. `bench_media.mjs` was last run on 2026-12-22 when the external image cache was present; rerun it only if benchmark inputs change. The frozen `submission/` paper and video were built from the earlier 111-check receipts, predate the beta, and are not regenerated by the beta build; their team-confirmed current reviews (outdated-content warnings remain) are [`PACKET_REVIEW_PROVISIONAL.md`](PACKET_REVIEW_PROVISIONAL.md) and [`VIDEO_VERIFICATION_PROVISIONAL.md`](VIDEO_VERIFICATION_PROVISIONAL.md).

## Measured results (see `data/registry.json` for the current values)

- **System A — on-device AI + checklist browser benchmark (ACTUAL — EXTERNAL DATASET, schema `solus.media_benchmark/2`, measured 2026-12-22).** n=80 face images (40 fake / 40 real) from `ts0pwo/20K_real_and_deepfake_images` (revision `4939e63b`), run through the real `assets/js/media.js` pipeline in headless Chrome 159 on Windows with 0 errors. The classifier is CommunityForensics DeepfakeDet ViT-Small (INT8 ONNX, 23,028,026 bytes, SHA-256 `968f113f1107d58b…`, MIT) run locally through ONNX Runtime Web 1.31.1 WASM single-thread. Ranking: AUROC 1.00 (95% CI 1.00–1.00); AUPRC 1.00 (95% CI 1.00–1.00). Fixed AI policy (fake-class probability ≥ 0.65 detected, ≤ 0.35 clear only if the checklist does not flag, in-between/conflict/<64 px side cannot determine): TP 40 · FP 0 · FN 0 · TN 40; precision 1.00, recall 1.00, specificity 1.00, FPR 0.00, FNR 0.00; fake 40 detected / 0 clear / 0 cannot determine; real 0 / 40 / 0; abstention 0.0%; error among 80 decided 0.0%. AI probabilities: fake mean 0.9989, min 0.9588, max 1.0000; real mean 0.0038, median 0.000006, max 0.1388. ECE (10 bins) 0.0025; Brier 0.0003 (diagnostic only). Latency: end-to-end median 2563.2 ms / P95 2766.0 ms; AI inference median 2270.4 ms / P95 2460.1 ms; model load 1378 ms + warm-up 3886 ms (desktop Chrome, not a phone). **Caveats:** n=80 is small; one dataset; all fakes are 1024×1024 JPEG while reals mix 12 PNG and 28 JPEG at 333–1024 px; the model and 0.65/0.35 thresholds were selected using a separate Python pass over these same 80 images, so this is not an untouched test set relative to model selection; the sigmoid is uncalibrated; INT8 may diverge out of distribution; video, audio, documents, and edited photos are untested. The checklist remains a separate supporting panel, never averaged with the AI probability. Conclusion: System A is **BUILT NOT VALIDATED**, not a general accuracy claim, and not recommended for consequential decisions.
- **Archived System A checklist-only baseline (pre-AI, negative result).** Preserved unchanged in `evidence/media_benchmark_heuristic_v1.json` and embedded in schema 2 as `baseline`: same 80 images, rule-based checklist alone: AUROC 0.73; AUPRC 0.69; TP 0/40 detected; FP 0; FN 40; TN 40; recall 0.00; precision undefined (0/0); abstained 53.8% overall; error among 37 decided 35.1%.
- **System B:** 22/22 checks in `evidence/test_receipt.json`. Valid cards verify; modified files → integrity mismatch; tampered signed fields and corrupted signatures → invalid signature; missing card → no record; missing signature or unsupported schema → unavailable.
- **System C (SYNTHETIC DATA ONLY):** 13/13 held-out alerts matched labeled scenarios; precision 1.00, recall 1.00; 13/13 scenarios in a 7-day chronological test window (262 events), including 6/6 `config_change` scenarios that never appear in the tuning window; 0 false alerts; latency 3.52 ms median / 12.31 ms P95 for 1,029 events on Node.js. The generator encodes the same thresholds the rules use, so these numbers are expected and do **not** prove real-world effectiveness.
- **System D:** all explanations contain the six fields; the verifier rejects unknown evidence IDs and forbidden claims; 4/4 adversarial prompts refused (prompt injection, identity request, composite score, truth question); no language model is used.
- **Separation:** report and results contain zero composite-score keys; missing systems stay `null` and render as “No data for this system.” The self-test suite is now **177/177** (Validation 25/25, Public beta 29/29, and Sole creator/launch/publisher 12/12 groups; 12/12 separation checks remain). A separate `node --test tests/test_social.mjs` suite passes **10/10** (launch-kit validation, benefit-led/sole-creator copy, internal caveat, dry-run no-fetch, publish confirmation gates, OAuth1 header, mocked LinkedIn/X/Instagram publishing, schedule gating; no live network).
- **Offline PWA (headless Chrome):** **35/35 checks** (`evidence/pwa_offline_test.json`, ran 2026-12-23T02:49:19Z); cache `solus-offline-v7` precaches a 31-entry core (shell, fonts, registry, synthetic logs, evidence, validation, demo samples). The 4-file AI pack (23 MB model + ONNX Runtime JS/MJS/WASM) is **not** fetched at install; after pressing “Save AI pack for offline use” on the Dashboard (or one online AI run) it is cached and the server is shut down **and** the network stack set offline. The page then reloaded from the service-worker cache, rendered the hero, ran the real AI model on both bundled demo images (real portrait → clear, prob ≈0.000042; synthetic face → detected, prob ≈0.999998), ran System C on bundled synthetic logs (2 alerts), and rendered the Benchmarks evidence page. Physical iPhone/Android install is **VERIFY ON DEVICE**.
- **Site verification (headless Chrome, 1440×1000 and 390×844, against `node server.mjs`):** **89/89 checks** (`evidence/site_verification.json`, ran 2026-12-23T02:50:05Z): all 13 routes (including Dashboard, Feedback, Admin, and Share) render with zero horizontal overflow and zero console errors, exact brand lockup and PUBLIC BETA disclaimer, separated null dashboard cards, captioned tables (12 rendered, 0 missing captions), route-change focus + live announcements, self-hosted fonts, Console/Verify/refusal/AI-demo flows, feedback validation + submit with a SOL reference, admin sign-in, stored-XSS-escaped report view, triage update, audit log, delete, and sign-out all passed. The Share hub shows six channels, six carousel frames, 18 copy buttons, 6 alt-text buttons, 6 UTM rows, loading QR/card assets, and no auto-post; About and Home name Samuel Adeniyi as sole creator with no removed creator names. Nine mobile routes (390 px) pass with zero overflow and zero console errors.
- **Public-beta server and security (Node 26.15.1, in-memory SQLite):** **107/107 checks** (`evidence/server_test.json`, ran 2026-12-23T02:49:01Z): scrypt admin hashing, session/cookie flags, CSRF, origin checks, report validation, consent/honeypot, rate limits, JSON/content-type/body-size limits, SQL LIKE escaping, allowlisted static serving, traversal/encoded-path/backslash/NUL/hidden-file denial, security headers (CSP/HSTS/COOP/CORP/nosniff/no-referrer/DENY), 404/405 handling, audit redaction, retention purge, and the `stage_public.py` allowlist. This is a real local HTTP test, not a production penetration test or load test.
- **Public-beta feedback + admin flows (browser):** covered inside the 89-check site receipt: empty feedback submit is rejected client-side (focus + `aria-invalid`), a text report containing HTML/script payloads is stored and returned as a `SOL-YYYYMMDD-XXXXXX` reference, the success card takes focus and announces the reference in `#live`, the signed-out admin route shows only the sign-in form, valid credentials open the inbox, stored HTML/script renders as literal escaped text and never executes, status/note update shows `Saved <ref> as Triaged`, the audit toggle shows a captioned table with `admin.login` and `report.update`, delete removes the report, and sign-out restores the login form.
- **Demo samples (not benchmark images):** `assets/samples/demo_real_portrait.jpg` is the public-domain 2008 NASA/Sean Smith portrait of Katherine Johnson (Wikimedia Commons); `assets/samples/demo_synthetic_face.jpg` is the public-domain StyleGAN face “Woman 1.jpg” by Owlsmcgee (Wikimedia Commons). Live demo observation: real portrait AI clear (probability ≈0.000042, checklist cannot determine); synthetic face AI detected (probability ≈0.999998). Full-precision live values vary slightly by run; receipts record the offline demo results.

## Pages

- **Home** — exact `SOLUS / Digital Trust. Cybersecurity. Intelligence.` lockup, PUBLIC BETA disclaimer (BUILT, NOT VALIDATED + do-not-submit-sensitive-data notice), thesis, kinetic offline canvas lattice (three separated dot bands orbiting one core, with Pause/Resume motion), the “SI approach” band (on-device classifier + deterministic checks, evidence-bound explanations, AI-assisted engineering disclosure), two sourced national problems, three systems, proof strip, sources.
- **Dashboard** (`#/dashboard`) — separate System A / B / C / D cards that start as `null` (“No data for this system”), never merged; optional offline AI pack card with “Save AI pack for offline use”; local-session controls.
- **How it works** — DETECT → VERIFY → MONITOR → EXPLAIN; what each system can and cannot establish, including System A’s on-device AI + separate checklist.
- **Console** — four sections (Media Security, Digital Verification, Cybersecurity Monitoring, Security Reports). Runs AI + checklist media checks with two demo buttons (video samples 3–6 frames), Trust Card summary, log rules, explanations, review states, separated JSON/Markdown export, local history with 7-day retention. AI probability and checklist verdict are displayed in separate panels and exported as separate lines. All file inputs run shared preflight checks (type, magic bytes, size limits in `assets/js/validation.js`).
- **Verify** — create a Trust Card from any file, verify a card + file, run five tamper tests, key fingerprint.
- **Benchmarks** — per-system numbers read from the registry; System A schema-2 AI benchmark with outcomes, probabilities, calibration/latency cards, the archived failed checklist baseline, and a dataset-limits/selection-caveat note; System C synthetic metrics; adversarial results; base-rate math.
- **Feedback** (`#/feedback`) — optional text-only bug / feature / observed-result / general report form with explicit consent, honeypot, no file inputs, client + server validation, `SOL-…` reference on success. On a static-only host the form explains that reporting is disabled while local analysis still works.
- **Admin** (`#/admin`) — single-admin sign-in and triage inbox: status/type/search filters, report details rendered escaped, status + internal note update, delete, audit log toggle, sign-out. No default credentials.
- **Share & launch** (`#/share`) — launch hub backed by `assets/launch/launch-kit.json`: six channel cards (school/club, LinkedIn, X thread, Instagram carousel, TikTok/Shorts script, GitHub), copy buttons, native share, UTM links, QR code, social cards, six-frame carousel preview (with a benefit-led feature card), alt text, and a clear no-auto-post notice. Copy is benefit-led (showcasing strengths without limitation lists) and credits “Created by Samuel Adeniyi” as sole creator; detailed caveats remain on the Limits and Benchmarks pages.
- **Privacy**, **Limits**, **About** (sole creator: Samuel Adeniyi; “Built by Samuel Adeniyi — evidence over promises.”), **Download** (installable web app instructions, offline pack steps, honest native-build statuses, local run commands).

A local **synthetic demo card** can be prepared on the Verify page without uploading anything.

## Archived unrun trial kit — display comparison (2026-12-21; pre-AI)

`trial/` holds a self-contained, offline **counterbalanced A/B display comparison** that was prepared for 8–10 volunteers at Skyline High School on Monday, December 21, 2026. **The planned trial was not run, and no participant data or trial results exist.** The kit was built before the December 22 on-device AI integration: its static displays and facilitator packet quote the **archived pre-AI checklist-only baseline** (0 of 40 fakes detected; 53.8% abstention), not the current schema-2 AI benchmark. It is retained as an unrun historical artifact and should **not** be used for new data collection without updating the cases, packet, reference checks, and tests.

- **Inspect it:** `trial/index.html` in Chrome or Edge now shows an archived/not-run notice. Practice mode is `trial/index.html?practice=1` — it writes nothing to browser storage and hides export buttons.
- **Packet:** `trial/Solus_Trial_Facilitator_Packet.pdf` — 8 pages, US Letter, built from `trial/packet_print.html` by `tools/build_trial_packet.py` (pages 5–6 are the facilitator answer key). The packet predates the archive notice; the Markdown run docs carry the notice. Editable companions: `trial/README.md`, `trial/facilitator_script.md`, `trial/case_matrix.md`, `trial/response_sheet.md`.
- **Software status:** the instrument, practice mode, reference checks (66/66, synthetic fixtures), end-to-end test (470 checks, synthetic software-test sessions `P01`/`P02` only, 0 external requests), and analyzer were built and verified on 2026-12-20. These are software checks, not trial results.
- **Archive handling:** keep any future raw exports outside `solus/`; do not upload participant data. `tools/analyze_trial.py` remains available if a revised, approved study produces new exports. See `trial/README.md`.

## Install / offline

- `manifest.webmanifest` (standalone, `#/home` start URL, 192/512 px icons) + `sw.js` (cache `solus-offline-v7`): `PRECACHE` holds **31 core entries** (shell, CSS, 8 JS modules incl. `validation.js`, fonts, icons, registry, synthetic log sample, 4 public evidence JSONs, both demo samples, 3 launch assets). The heavy **4-file `OPTIONAL_PACK`** (model + 3 ONNX Runtime files) is never fetched at install; it is runtime-cached on first AI analysis or explicitly via the `SOLUS_CACHE_AI_PACK` message sent by the Dashboard’s “Save AI pack for offline use” button. Navigations are network-first with a cached `index.html` fallback; same-origin assets are cache-first; `/api/` requests are never intercepted or cached. Bump `CACHE` whenever any precached asset changes. `tests/test_pwa.mjs` enforces the 31-entry core and 4-entry optional pack.
- CSP in `index.html`, `_headers`, `netlify.toml`, `vercel.json`, and `server.mjs` allows `'wasm-unsafe-eval'` only for the same-origin ONNX Runtime WASM; no external origins are allowed, `script-src-attr 'none'`, `frame-src 'none'`, `frame-ancestors 'none'` (in header configs). `serve.py` serves `.wasm` as `application/wasm` and `.onnx` as `application/octet-stream`.
- **Publishing:** only the staged `dist/` folder (`python tools/stage_public.py`) is meant for a static host — root files `index.html`, `manifest.webmanifest`, `sw.js`, `robots.txt`, `_headers`; `data/registry.json`, `data/logs_sample.jsonl`; the 5 public evidence JSONs; and `assets/**`. `trial/`, `submission/`, `tests/`, `tools/`, `docs/`, `benchmark_media/`, `video/`, `server.mjs`, `var/`, dotfiles, and databases are excluded.
- iPhone/iPad: Safari → Share → Add to Home Screen. Android: Chrome → Install app / Add to Home screen. Both need HTTPS in production.
- **Native iOS `.ipa`: NOT IMPLEMENTED** (needs macOS + Xcode). **Android APK: PLANNED** (no Android SDK/Gradle toolchain or device). No store build is offered.

## Repository layout

```
solus/
  index.html                 app shell (hash routing, CSP meta incl. wasm-unsafe-eval, PWA meta, live region, footer)
  manifest.webmanifest       web app manifest
  robots.txt                 allows site pages, disallows /api/
  sw.js                      service worker (solus-offline-v7; 31-entry core PRECACHE + 4-file OPTIONAL_PACK warm message)
  server.mjs                 public-beta server (zero npm deps): allowlisted static files, security headers, feedback API,
                             single-admin session/triage/audit API, SQLite via node:sqlite, retention purge, --create-admin CLI
  serve.py                   local STATIC-ONLY preview server (.wasm/.onnx MIME support; no API, no server security headers)
  netlify.toml, vercel.json, _headers, .github/workflows/pages.yml   static-host configs (publish dist/; GitHub Pages live at https://adeniyisamire.github.io/Solus/)
  DEPLOY.md                  static-only vs beta-server deployment options + post-deploy checklist
  PRODUCTION_RUNBOOK.md      production config, DNS/TLS, headers, verification, backup/restore, rollback
  SECURITY_REVIEW.md         legacy Pages exposure (remediated), GitHub state, secret scan, launch-workflow security, code-copy limits, owner actions
  EMAIL_SETUP.md             mailbox/domain/SPF-DKIM-DMARC/security/signature plan (not created)
  SUBMISSION_CHECKLIST.md    challenge submission steps, confirmations, deadline conflict, portal checklist
  OUTSTANDING_INFORMATION_REQUEST.md  what the team/owner still must provide or authorize
  PACKET_REVIEW_PROVISIONAL.md / VIDEO_VERIFICATION_PROVISIONAL.md  team-confirmed packet/video reviews (outdated-content warnings; second-computer test open)
  FINAL_COMPLETION_REPORT.md final readiness report; TASK_TRACKER.md  final-phase tracker
  SOCIAL_LAUNCH_PLAYBOOK.md  implemented launch hub, six channel slots, dry-run publisher, owner-gated workflow, safety rules (nothing connected or posted)
  package.json               scripts + Node >=22.5 floor (no dependencies)
  assets/
    launch/                  launch-kit.json, QR PNG/SVG, social cards (1200x630, 1080, 1080x1920), 6 Instagram carousel frames
    css/app.css              dark cybersecurity theme, self-hosted fonts only, beta/dashboard/feedback/admin styles
    fonts/                   Geist Variable + IBM Plex Mono woff2 (self-hosted, no CDN)
    icons/                   icon.svg, icon-192.png, icon-512.png, apple-touch-icon.png
    models/                  communityforensics-vit-int8.onnx (23,028,026 bytes; CommunityForensics DeepfakeDet ViT-Small INT8),
                             LICENSE-CommunityForensics.txt, MODEL_SOURCE_README.md, SHA-256 manifest
    vendor/ort/              ONNX Runtime Web 1.31.1: ort.wasm.min.js, ort-wasm-simd-threaded.mjs/.wasm, LICENSE
    samples/                 demo_real_portrait.jpg (NASA/Sean Smith, public domain),
                             demo_synthetic_face.jpg (StyleGAN “Woman 1” by Owlsmcgee, public domain)
    js/crypto.js             SHA-256, Ed25519 (Web Crypto), canonical JSON, demo key store
    js/trustcard.js          System B: create + verify + five statuses
    js/media.js              System A: on-device ViT-Small ONNX classifier + separate checklist + video frame sampling (ai-media/2.0.0-vit-int8)
    js/logs.js               System C: parsers, rules R1a/R1b/R2/R3/R4, audit, evaluation
    js/explain.js            System D: six-field templates, verifier, refusals, adversarial cases
    js/report.js             separated report builder + Markdown export + composite-key guard (separate AI vs checklist fields)
    js/validation.js         pure shared limits, file preflight (type/magic/size), report draft validation (used by app + tests)
    js/app.js                views (home, dashboard, how, console, verify, benchmarks, privacy, limits, about, share, download,
                             feedback, admin), state, history, export, share actions, offline pack warm-up, kinetic hero canvas, SW registration
  data/
    registry.json            numbers registry — single source of truth (30 entries)
    logs_train.jsonl, logs_test.jsonl, logs_sample.jsonl
    labels_train.jsonl, labels_test.jsonl
    manifest.json            dataset manifest (synthetic logs)
  benchmark_media/
    manifest.json            System A benchmark manifest (URLs, labels, dimensions, SHA-256; no images)
  evidence/
    test_receipt.json        177/177 checks (generated; B 22, C 32, A media 7, A AI 28, D 10, separation 12, validation 25, public beta 29, launch 12)
    server_test.json         107/107 beta-server/security/staging checks (generated; repo only, not published)
    log_benchmark.json       System C synthetic metrics (generated)
    media_benchmark.json     System A on-device AI benchmark, schema 2, with archived baseline embedded (generated)
    media_benchmark_heuristic_v1.json   archived pre-AI checklist-only benchmark, schema 1 (negative baseline)
    pwa_offline_test.json    offline PWA receipt, 35/35, 31 core precached + 4-file AI pack warmed on demand (generated)
    site_verification.json   route/action/console/AI-demo/font/feedback/admin/Share receipt, 89/89 (generated)
    adversarial_results.json System D cases (generated)
    prior_art_search_2026-12-19.json/.md   recorded first-pass prior-art search (OpenAlex, arXiv, target checks)
    claim_evidence_ledger.md, threat_model.md, status_table.md,
    data_boundary.md, receipts.md, prior_art.md, ai_assistance_log.md,
    team_identity_and_registration.md   grade sources, team-reported registration, role basis
  tests/
    run_tests.mjs            self-test suite (177 checks)
    test_social.mjs          launch-kit + social publisher tests (10 node:test checks, mocked fetch, no network)
    test_server.mjs          beta-server/security/staging suite (107 checks, in-memory SQLite, no network)
    bench_logs.mjs           System C benchmark
    bench_media.mjs          System A browser benchmark harness (schema 2; headless Chrome via CDP, no npm deps; archives v1 before overwrite)
    bench_media_runner.html  runs the real media.js pipeline inside Chrome
    bench_media_protocol.md  executed System A protocol + report + limitations (AI result + archived baseline)
    test_pwa.mjs             offline PWA test (35 checks: core precache, lazy AI pack, warm, offline AI on both demo samples)
    test_trial.mjs           archived trial instrument + analyzer E2E test (synthetic sessions only; 470 checks)
    verify_site.mjs          site verification + screenshots (89 checks; run against node server.mjs for feedback/admin flows)
    fixtures/sample_gradient.png
  docs/screenshots/          desktop + mobile screenshots written by verify_site.mjs (incl. dashboard/feedback/admin)
  submission/
    Solus_2027_Trailblazer_Skyline.pdf   frozen submission PDF (11 pages: title + 10 content; 25/25 checks)
    solus_submission.html      editable source for the PDF (schema-2 AI evidence)
    build_submission.py        headless-Chrome renderer + pypdf verifier (25 checks)
    set_video_url.py           inserts the public video URL, then runs the --final build
    build_receipt.json         page/size/font/word-count/check receipt + placeholder list
    rubric_trace.md, TODO_BEFORE_SUBMISSION.md, README.md   internal trace, checklist, folder guide
    fonts/                     self-hosted Geist + IBM Plex Mono woff2 for print CSS
  trial/                     ARCHIVED, UNRUN pre-AI display-comparison kit (quotes old checklist-only baseline)
    index.html, trial.js, cases.js, trial.css   offline counterbalanced A/B display-comparison instrument (six constructed cases)
    assets/fonts/            self-hosted fonts for the trial UI
    case_reference_checks.mjs/.json   66/66 synthetic reference checks against real modules (not trial data)
    reference/               synthetic fixtures for the reference checks only
    packet_print.html → Solus_Trial_Facilitator_Packet.pdf   8-page facilitator packet (built 2026-12-20, pre-AI)
    packet_build_receipt.json  14/14 packet build/layout checks; not trial data
    README.md, facilitator_script.md, case_matrix.md, response_sheet.md   archived run docs, script, answer key, paper log
  tools/
    stage_public.py          allowlist staging of the public site into dist/ (refuses paths outside the project)
    generate_logs.py         deterministic labeled synthetic logs
    fetch_bench_media.py     downloads benchmark images to ../solus-benchmark-cache (outside the site)
    build_registry.py        builds data/registry.json from evidence (30 entries)
    prior_art_search.py      OpenAlex + arXiv first-pass prior-art search (writes dated JSON)
    analyze_trial.py         descriptive analyzer for anonymized trial exports (no composite score)
    build_trial_packet.py    headless-Chrome renderer + verifier for the facilitator packet PDF
    icon_render.html         icon rendering helper
  dist/                      staged public subset for static hosting (generated by stage_public.py; gitignored)
  var/                       local runtime data (SQLite DB, WAL/SHM files; gitignored, never published)
```

## Public beta: security, privacy, and data boundary

- **Analysis stays in the browser.** Media, Trust Card files, logs, and analysis results are never sent to the server; feedback, logs, and analysis results are not auto-attached to a report. Optional feedback sends only the text fields the visitor typed plus the page name, and only after explicit consent (`consent: true`) on “Send report”.
- **No public accounts.** Visitors never sign in. The only account is a single administrator created locally with `node server.mjs --create-admin <name>` (password read from `SOLUS_ADMIN_PASSWORD`, minimum 12 characters, stored as `scrypt` salt + hash, verified in constant time, no default credentials).
- **Admin sessions.** 8-hour server-side session; the cookie is `HttpOnly`, `SameSite=Strict`, `Path=/`, and `Secure` under HTTPS (or `SOLUS_SECURE_COOKIES=1`); the DB stores only a SHA-256 hash of the random session token. `PATCH`/`DELETE`/logout require a matching `X-CSRF-Token` and same-origin `Origin`. Expired sessions are deleted. Signing out deletes the session row and clears the cookie.
- **Input and abuse controls.** JSON `Content-Type` required; bodies capped (16 KB reports, 8 KB login/admin mutations); `Origin` must match `Host` for every API POST/PATCH/DELETE; reports limited to 5 per 10 minutes per IP plus 300 per hour globally; sign-in limited to 8 attempts per 15 minutes per IP+username with a uniform 180 ms failure delay; honeypot field silently accepts without storing; server-side type/length/enum validation mirrors `assets/js/validation.js`; parameterized SQL and escaped `LIKE` wildcards; no file-upload endpoint exists.
- **Output handling.** All admin/report text is rendered through the app’s escaping helper; stored HTML/script payloads render as literal text (verified in the browser check). API responses use `Cache-Control: no-store`; safe error messages never leak stack traces or credentials.
- **Static serving.** `server.mjs` serves only an explicit allowlist (public root files, two data files, five public evidence JSONs, `assets/**`) with path traversal/NUL/backslash/hidden-file/dotfile rejection; private folders (`trial/`, `submission/`, `tests/`, `tools/`, `docs/`, `benchmark_media/`, `video/`), `server.mjs`, `package.json`, `var/`, databases, and dotfiles return 404. Static hosts publish only staged `dist/` from `tools/stage_public.py`.
- **Headers.** CSP (`default-src 'self'`, `script-src 'self' 'wasm-unsafe-eval'`, `script-src-attr 'none'`, `frame-src 'none'`, `frame-ancestors 'none'` in header configs, same-origin only), HSTS (1 year, includeSubDomains), `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` (camera/mic/geolocation/payment off), `X-Frame-Options: DENY`, COOP/CORP `same-origin`; `sw.js` is `no-cache`; `/api/` is never intercepted by the service worker.
- **Retention.** Reports default to 90 days (`SOLUS_RETENTION_DAYS`, 1–3650), purged at startup and hourly; audit entries (login/logout, report update/delete with no report content) are kept 365 days; expired sessions are deleted. Admins can permanently delete any report immediately (writes an audit entry). The reporter’s IP is used in memory for rate limiting only and is not stored with the report.
- **What is verified vs unverified.** Verified locally: 107/107 server checks (in-memory SQLite, real local HTTP), 89/89 browser checks against the local beta server (including stored-XSS escaping, CSRF/session flows, feedback submit + admin triage, Share hub), 35/35 offline PWA checks, 177/177 self-tests, 10/10 social-publisher tests. The static `dist/` beta is live on GitHub Pages and was externally rechecked (public routes/assets 200; old private paths 404); Mode B (`server.mjs`) is not deployed. **Unverified:** production TLS/reverse-proxy configuration, host-level firewalls/WAF/CDN, load/soak testing, independent penetration testing, multi-instance deployment, backup/restore drills, accessibility audit with assistive technology, real phone install (Safari/Android), and real-user usability. Rate limits and sessions are in-process (single instance only). No compliance certification is claimed.
- **No absolute protection against code theft.** The site’s HTML, CSS, JavaScript, and bundled third-party model are delivered to every visitor’s browser by design and can be viewed or copied; no client-side or hosting measure can guarantee “no one steals the code.” What this build does: keeps private working material out of the published subset, keeps credentials/secrets out of the repo and client, uses least-privilege server routes, and avoids third-party runtime dependencies. Repository/host account security (strong unique passwords, MFA on the host and GitHub, no tokens in files) remains the operator’s responsibility.

## Public beta roadmap (P0–P4) and deployment recommendation

| Phase | Scope | Status |
|---|---|---|
| **P0** | Audit of existing build, approval-gated plan, data-boundary and submission-freeze rules | Done |
| **P1** | Public-beta pages (Dashboard, Feedback, Admin), shared validation/preflight, optional text-only reporting, single-admin triage, audit, retention | **Built and verified locally** |
| **P2** | Security/privacy hardening: `server.mjs` allowlist + headers, scrypt auth, session/CSRF/origin checks, rate limits, safe errors, staging allowlist, service-worker `/api/` exclusion | **Built and verified locally** |
| **P3** | Accessibility (route focus, live region, captions, labelled forms), offline pack control, 177 + 107 + 35 + 89 + 10 automated checks, sole-creator site credit, `#/share` launch hub, dry-run social publisher, docs, deployment | **Built, verified, and static `dist/` live on GitHub Pages** |
| **P4** | Mode B beta-server deployment, custom domain, real-device checks, external review/pen test, validation studies, email/notification integration, actual social posting | **Not started — requires separate explicit approval, owner accounts/credentials, and real infrastructure** |

**Deployment status and recommendation.** The legacy root-upload Pages exposure was remediated and the static beta (`dist/`) is live on GitHub Pages at <https://adeniyisamire.github.io/Solus/> (allowlisted workflow; old private URLs verified 404). That ships the complete local-first analysis, on-device AI, PWA, and `#/share` hub with feedback/admin visibly disabled because Pages has no `/api/`. Optional next step: if a hosted feedback inbox and full custom headers are wanted, deploy `server.mjs` behind a managed HTTPS reverse proxy on a Node 22.5+ host with a persistent disk, `SOLUS_TRUST_PROXY=1`, `SOLUS_SECURE_COOKIES=1`, a strong unique admin passphrase, backups, and a privacy notice naming the operator. Never publish the repository root. Social posting stays owner-gated; see `SOCIAL_LAUNCH_PLAYBOOK.md`. The step-by-step operator path for Mode B is `PRODUCTION_RUNBOOK.md`.

## Final submission-readiness phase (2026-12-22 local / 2026-12-23 UTC)

The final phase audited the workspace, live official rules, legacy public site, frozen packet/video, security posture, and deployment/email readiness. Full status and verification are in [`FINAL_COMPLETION_REPORT.md`](FINAL_COMPLETION_REPORT.md) and [`TASK_TRACKER.md`](TASK_TRACKER.md).

| Deliverable | Purpose |
|---|---|
| [`FINAL_COMPLETION_REPORT.md`](FINAL_COMPLETION_REPORT.md) | Final report: done/partial/blocked, tests, security, deployment/email status, required user actions |
| [`SUBMISSION_CHECKLIST.md`](SUBMISSION_CHECKLIST.md) | Deadline conflict, eligibility, paper/video confirmations, portal steps |
| [`OUTSTANDING_INFORMATION_REQUEST.md`](OUTSTANDING_INFORMATION_REQUEST.md) | Everything the team/owner must still confirm or authorize |
| [`PACKET_REVIEW_PROVISIONAL.md`](PACKET_REVIEW_PROVISIONAL.md) | Page-by-page review of the frozen 11-page PDF; team-confirmed current packet (2026-12-22), outdated-content warnings remain |
| [`VIDEO_VERIFICATION_PROVISIONAL.md`](VIDEO_VERIFICATION_PROVISIONAL.md) | Master/Sendvid decode, public page check, frames, disclosures; team-confirmed current video/link (2026-12-22); second-computer check open |
| [`SECURITY_REVIEW.md`](SECURITY_REVIEW.md) | Legacy Pages exposure, public repo/branch state, secret scan, copy-protection limits, owner actions |
| [`PRODUCTION_RUNBOOK.md`](PRODUCTION_RUNBOOK.md) | Static vs server production steps, DNS/TLS, headers, verification, monitoring, backup/restore, rollback |
| [`EMAIL_SETUP.md`](EMAIL_SETUP.md) | Recommended Solus mailbox/domain, SPF/DKIM/DMARC, MFA, signatures, opt-in outreach boundary (not created/sent) |
| [`SOCIAL_LAUNCH_PLAYBOOK.md`](SOCIAL_LAUNCH_PLAYBOOK.md) | Implemented `#/share` hub, six channel slots/UTM links, launch assets, dry-run publisher, owner-gated workflow (default dry-run; schedule off), setup checklist, safety boundaries |
| [`evidence/official_rules_check_2026-12-22.md`](evidence/official_rules_check_2026-12-22.md) | Dated official sources and deadline/eligibility/rules findings |

Key findings (updated 2026-12-23 UTC): the legacy root-upload Pages exposure was remediated by the allowlisted `dist/`-only workflow, the current beta is live at <https://adeniyisamire.github.io/Solus/>, and old private paths return 404; official deadlines still conflict (guidebook Dec 23, 2026 5:00 pm ET vs live ORISE Dec 28, 2026 5:00 pm ET); the existing frozen packet and video remain the team-confirmed current versions (2026-12-22; probably outdated; no rebuild authorized), while registration acceptance, eligibility, and a second-environment video test remain unconfirmed; no Mode B server, custom domain, Solus email, social account/token, or post exists. The public site and launch copy name **Samuel Adeniyi** as sole creator. Launch system details: [`SOCIAL_LAUNCH_PLAYBOOK.md`](SOCIAL_LAUNCH_PLAYBOOK.md).

## What is not built

- **Validated real-world deepfake/media detection:** System A is BUILT NOT VALIDATED. Its on-device model separated 40/40 fake faces from 40/40 real faces on one small 80-image face set, but the set is single-source and class-confounded, model and thresholds were selected using a Python pass over the same images, and video/audio/documents/edited photos are untested.
- **Native iPhone/iPad `.ipa`:** NOT IMPLEMENTED (Windows build environment, no macOS/Xcode). **Android APK:** PLANNED.
- **Mode B hosted API, custom domain, Solus email address, actual social posting, or user campaign:** not performed or scheduled. The static beta (`dist/`) is live on GitHub Pages at <https://adeniyisamire.github.io/Solus/>; the old root-upload exposure is gone (old private paths return 404). Feedback/admin need a separately deployed `server.mjs` host, which does not exist; there is no custom domain, mailbox, sending infrastructure, social token, or post. Any Mode B deployment, email mailbox, or outreach would need explicit owner approval, real infrastructure/credentials, and non-spam messaging. See [`SOCIAL_LAUNCH_PLAYBOOK.md`](SOCIAL_LAUNCH_PLAYBOOK.md) and [`DEPLOY.md`](DEPLOY.md).
- **Public visitor accounts, password resets, multi-admin roles, email notifications, and file attachments on feedback:** not implemented (deliberately out of scope for the beta). The admin inbox is single-admin and text-only.
- **Guaranteed code-theft prevention:** cannot be provided; see the security section above.
- **On-device phone install test:** not performed; must be verified on a real iPhone and Android device.
- **C2PA verification, audio analysis, live monitoring, federated learning:** PLANNED / NOT IMPLEMENTED. Nothing in the UI implies otherwise.
- **Real Skyline trial (8–10 volunteers):** **NOT RUN; kit archived.** The planned 2026-12-21 trial did not take place, and the pre-AI instrument, packet, and analyzer were tested only on synthetic software-test sessions and fixtures. No participant data, comments, or trial results exist. The archived kit quotes the old checklist-only baseline, not the current AI result, and must not be reused for new data collection without revision.
- **Competition submission (frozen, team-confirmed current packet):** the 11-page paper (title + 10 content pages) is built and mechanically checked — 25/25 checks in `submission/build_receipt.json`, final build (`draft: false`, 0 placeholders, public video link on the title page). The title-page grades are filled from school records as recorded for the frozen packet (confirmation remains open), and the §6 roles and §10 acknowledgement are grounded in the master brief's gate ownership and receipts plus the recorded video disclosure, and five plain `[VERIFY]` tags remain for honest limitations. It predates the beta: its `111/111`/`27/27`/no-backend/no-public-URL statements describe the earlier snapshot and conflict with the current local beta and live legacy site. Every page was reviewed in `PACKET_REVIEW_PROVISIONAL.md`; the team confirmed this frozen PDF as the current packet on 2026-12-22 and noted it is probably outdated. **No rebuild is authorized; do not overwrite without explicit team authorization.** See `submission/README.md`, `submission/TODO_BEFORE_SUBMISSION.md`, `submission/rubric_trace.md`.
- **Competition submission video (team-confirmed current video; verification complete except second computer):** recorded, assembled, and public — `https://sendvid.com/vhax9n3t` (3:54.67 stream, no login; Sendvid re-encodes the 1080p master). The 234.63 s master MP4 is 42,205,476 bytes (40.25 MiB; limit 300 MB), 1920×1080 H.264 yuv420p 30 fps + AAC mono; narration is synthetic TTS and footage is a live local Chrome capture with demo samples only, as disclosed in §10 and `evidence/ai_assistance_log.md`. Master and stream decode cleanly; public page loads without login. The team confirmed the existing master/link as current on 2026-12-22 (noting it is probably outdated); a second-computer/private-window check and disclosure acceptance are still required. See `VIDEO_VERIFICATION_PROVISIONAL.md`.
- **Registration and deadline conflict:** **team-reported filed** on 2026-12-19 ("I have already registered"); not independently verified. Live official sources conflict on 2026-12-22: `si.gov` says registration through December 18, 2026; the October guidebook says registration Dec 18 and submission Dec 23, 2026 5:00 pm ET; live ORISE timeline/FAQ say registration Dec 23 and submission **December 28, 2026 5:00 pm ET**. Contact `SI.Challenge@doe.gov` immediately and plan to the earliest stated deadline (Dec 23, 5:00 pm ET / 2:00 pm PT) until confirmed. Eligibility and the current official rules remain the team's responsibility. Records: `evidence/team_identity_and_registration.md`, `evidence/official_rules_check_2026-12-22.md`.

## 2027 Presidential SI Challenge — guidebook facts (checked 2026-12-19; live conflict found 2026-12-22)

Source: *2027 Guidebook for Participation: Team-Based Competition* (October 2026, 27 pp.), saved locally as `Presidential SI Challenge guidebook.pdf`; official page `https://www.si.gov/initiatives/presidential-challenge` (reference [13], HTTP 200 on 2026-12-19; live official pages re-checked 2026-12-22 in `evidence/official_rules_check_2026-12-22.md`).

- **“SI” means Super Intelligence** (guidebook p. 3). Solus uses the term as defined there and states its narrow approach: on-device ML classifier, deterministic signal checks, cryptographic verification, documented log rules, and template explanations; example SI technologies listed in the guidebook (p. 6) include expert systems, decision trees, machine learning, deep learning, and computer vision.
- **Deadlines (source conflict):** the October guidebook says registration December 18, 2026, 5:00 pm ET and submission December 23, 2026, 5:00 pm ET (2:00 pm PT). On 2026-12-22, `si.gov` still said registration open through December 18, while live ORISE timeline/FAQ pages said registration December 23 and submission **December 28, 2026, 5:00 pm ET**. The frozen paper accurately cites the guidebook's December 23 date; the team must confirm which controls with `SI.Challenge@doe.gov` and plan to the earliest stated deadline.
- **Paper:** single PDF, 10 content pages plus 1 title page, minimum 12-pt font, maximum 30 MB, Trailblazer sections 1–9 (title page, summary ≤ 1 page, objective, solution, safety, research supporting novel approach, learning achievements, next steps, references and acknowledgements).
- **Video:** one video, at most 4 minutes, at most 300 MB, public no-password link; judges watch only the first 4 minutes; test the link on several computers.
- **Official Trailblazer rubric (100 points):** Research Supporting Novelty 15 (tie-break #1), Challenge Definition and National Relevance 10, SI Solution 20 (tie-break #2), Process and Learning 15, Use and Validation of SI Concepts 20, Safety 10, Video Quality 10; eligibility includes Originality and Creativity and National Reach (guidebook p. 25 and eligibility section).
- **Original content:** guidebook p. 8 requires 100% of project content to be original and created for the Challenge after August 1, 2026. The guidebook does not prescribe an AI-disclosure form; AI assistance is disclosed in the paper (§10) and in `evidence/ai_assistance_log.md`, and the team must review every AI-assisted element against that rule before submitting.
- **Limits:** this was a reading of the published guidebook, not legal advice; the guidebook states that it does not replace the official rules at si.gov.

## Honest limits

- No system identifies a person or proves whether content is true.
- A valid Trust Card proves file integrity since signing and possession of a key, not capture authenticity.
- A security alert is a reason for review, not a confirmed attack. Only a human reviewer can confirm or dismiss it.
- The System A AI benchmark is small (n=80), single-source, class-confounded, and has a model/threshold-selection caveat; it does not establish real-world accuracy or generalize to video, audio, documents, edited photos, or unseen generators. The archived checklist-only baseline remains at 0/40 fakes detected.
- Novelty rests on a narrow integration-and-validation claim backed by a recorded first-pass prior-art search (2026-12-19, OpenAlex/arXiv/targeted pages); it is not a systematic review, and no priority or “first” claim is made.
- The browser demo stores its signing key in IndexedDB (non-exported Web Crypto key). Android Keystore / iOS Keychain are planned for native builds; that difference is disclosed in the UI.
- System C results are on synthetic logs only.
- The public-beta feedback backend is a single-process Node server with in-memory rate limits and session buckets, SQLite storage, and no independent security audit; it is suitable for a small invited beta, not for high-traffic or sensitive-data collection. Never submit logs, personal data, or secrets through the feedback form.
- Deploying the beta server (`server.mjs`) or a custom domain, creating a Solus email address, posting to social media, or sending messages across the USA has **not** been done, scheduled, or claimed. The static beta is live on GitHub Pages; the remaining steps require real host/domain/email/social accounts, credentials, and explicit authorization. Unsolicited mass messaging would not be sent.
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

Created by Samuel Adeniyi · Sole creator · Independent student project; no school, DOE, ORISE, or government endorsement is implied. · 2027 Presidential SI Challenge, High School Trailblazer Track.
