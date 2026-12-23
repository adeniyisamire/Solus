# Solus website — start here

This folder is the complete, runnable Solus **public beta** (`1.1.0-beta.1`). It is a local-first web app: every analysis (System A media check with on-device AI, System B Trust Card, System C log rules, System D explanations) runs inside the browser. A small optional Node server (`server.mjs`) adds a text-only feedback form and a single-admin triage inbox. There are no public accounts, no analytics, no telemetry, and no third-party requests.

## Run it locally (2 steps)

You need **Node.js 22.5+** (tested on Node 26.15.1) — nothing to `npm install`; `node:sqlite` is built in. Python 3 is only for the static preview and build tools.

```powershell
# from this folder
node server.mjs
```

Open `http://127.0.0.1:8080/`. That serves the allowlisted public files with security headers and enables the optional `/api/` feedback + admin endpoints. The SQLite database is created at `var/solus-beta.sqlite` (gitignored).

Want only the static site (no feedback API, no server headers)? Run `python serve.py` instead (`SOLUS_NO_BROWSER=1` skips opening a browser). On a static-only host or preview, Feedback explains that reporting is disabled and all local analysis still works. On a static preview, Admin shows that the API is unavailable.

Do **not** open `index.html` by double-clicking it. The app uses ES modules and a service worker, which browsers only allow over `http://` or `https://`.

### Create an admin for the feedback inbox (optional)

No default credentials exist. Create one locally; the password is read from the environment and stored only as a scrypt salt + hash.

```powershell
$env:SOLUS_ADMIN_PASSWORD = "use-a-long-unique-passphrase-here"
node server.mjs --create-admin admin
node server.mjs
```

Then open Dashboard → Admin (`#/admin`) and sign in. The inbox lets the admin filter by status/type/search, read reports as escaped text, change status, add an internal note, delete a report, view the audit log, and sign out. Reports purge after 90 days by default (`SOLUS_RETENTION_DAYS`).

Other server variables: `PORT` (8080), `HOST` (127.0.0.1), `SOLUS_DB_PATH` (`var/solus-beta.sqlite`), `SOLUS_TRUST_PROXY=1` and `SOLUS_SECURE_COOKIES=1` (only behind a trusted HTTPS proxy). See `README.md` and `DEPLOY.md`.

## Run the checks

```powershell
node tests/run_tests.mjs      # 177 self-tests → evidence/test_receipt.json
node --test tests/test_social.mjs # 10 launch-kit + mocked social-publisher checks (no network)
node tests/test_server.mjs    # 107 beta-server/security/staging checks → evidence/server_test.json
node tests/test_pwa.mjs       # 35 offline PWA checks incl. optional AI pack + offline AI (headless Chrome)
```

`node tests/verify_site.mjs <url>` drives Chrome through all 13 routes (including `#/share`) and the feedback/admin flows (89 checks, screenshots in `docs/screenshots/`, receipt `evidence/site_verification.json`). Run it against `node server.mjs` and set `SOLUS_VERIFY_ADMIN_USER` / `SOLUS_VERIFY_ADMIN_PASSWORD` if you want the admin flow; the exact temporary-DB recipe is in `README.md`.

## What is new in the public beta

- **Dashboard (`#/dashboard`)** — System A, B, C, and D as separate cards. Each starts as “No data for this system.” No merged trust score exists. Includes “Save AI pack for offline use” so the ~23 MB model + runtime can be cached on demand.
- **Feedback (`#/feedback`)** — optional text-only bug / feature / observed-result / general report. Client and server validation, explicit consent checkbox, hidden honeypot, no file inputs, rate limits, and a `SOL-YYYYMMDD-XXXXXX` reference on success. It never attaches files, logs, or analysis results.
- **Admin (`#/admin`)** — single-admin sign-in and triage inbox with status/type/search filters, escaped report view, status + internal note updates, delete, audit log, and sign-out. Sessions use an `HttpOnly`, `SameSite=Strict` cookie (`Secure` under HTTPS), and mutations require a CSRF token.
- **Shared validation (`assets/js/validation.js`)** — file type, magic-byte, and size checks before reading; report draft validation shared by the form and tests.
- **Safer offline cache (`sw.js`, `solus-offline-v7`)** — a 31-entry core precache installs immediately; the 4-file AI pack is cached only on first AI use or via the Dashboard button. `/api/` is never intercepted.
- **Public-beta shell** — exact `SOLUS / Digital Trust. Cybersecurity. Intelligence.` lockup, PUBLIC BETA disclaimer (`BUILT, NOT VALIDATED` and do-not-submit-sensitive-data notice), footer links to Dashboard/Share/Feedback/Admin, route-change focus + screen-reader announcements, and table captions.
- **Share & launch hub (`#/share`)** — benefit-led launch-kit copy, alt text, UTM links, QR code, social cards, carousel previews, copy buttons, and native share; it never posts automatically. The public site and launch kit credit **Samuel Adeniyi** as sole creator.
- **Social publisher (owner-gated)** — `tools/social_publish.mjs` (dry-run by default; X/LinkedIn/Instagram APIs; manual-only school/GitHub/Shorts) and `.github/workflows/social-publish.yml` (default dry-run, `social` environment, optional schedule off unless repository variables enable it). No account or token exists; see `SOCIAL_LAUNCH_PLAYBOOK.md`.
- **Hardened server default** — `python serve.py` is a static-only preview; `node server.mjs` is the beta server. Static hosts publish only the staged `dist/` folder (`python tools/stage_public.py`), never the repository root.

## Deploy it (static beta is live; Mode B still needs explicit approval and host access)

Static hosting (analysis app only; feedback/admin disabled) publishes the staged `dist/` folder:

- **Netlify:** connect the repo; `netlify.toml` runs `python3 tools/stage_public.py` and publishes `dist`.
- **Vercel:** import the repo; `vercel.json` builds `dist` and applies the same headers.
- **Cloudflare Pages:** connect the repo, build command `python3 tools/stage_public.py`, output directory `dist`; `_headers` sets CSP/cache rules.
- **GitHub Pages (live):** `.github/workflows/pages.yml` runs the self-tests, stages `dist`, and uploads only that folder. Pages cannot set custom headers; CSP is also enforced by the `<meta http-equiv>` tag. The beta is live at <https://adeniyisamire.github.io/Solus/> (static-only: feedback/admin show the API-unavailable notice).

To host the **feedback inbox as well**, deploy `server.mjs` on a Node 22.5+ host with a persistent disk behind HTTPS. See `DEPLOY.md` and `PRODUCTION_RUNBOOK.md` for both paths, DNS/TLS, headers, backups, verification, and rollback.

**Current deployment status (2026-12-23 UTC): the public beta (`dist/`, static Mode A) is LIVE at <https://adeniyisamire.github.io/Solus/>.** Commit `4850401` replaced the old root-upload workflow with the allowlisted `dist/`-only workflow (Actions run `51226597352` succeeded 2026-12-23T02:18:21Z; launch commit `639630e` was deployed by run `51232130725`, success 2026-12-23T02:52:23Z, and verified live). Old private paths such as `/submission/...pdf`, `/tests/`, `/trial/`, and `/evidence/receipts.md` return 404. Mode B (`server.mjs` feedback/admin), a custom domain, a Solus email mailbox, social posting, and any user campaign do not exist. `DEPLOY.md` and `SECURITY_REVIEW.md` record this openly.

## Archived unrun pre-AI trial kit (planned Dec 21, 2026; NOT RUN)

The counterbalanced A/B display comparison in `trial/` was prepared for the planned Dec 21, 2026 session but **was not run**; there are no participant data and no results. It was built before the Dec 22 on-device AI integration, so its static displays and 2026-12-20 facilitator packet quote the **archived pre-AI checklist-only baseline** (0/40 fakes detected; 53.8% abstention), not the current schema-2 AI benchmark. It is retained as an unrun historical artifact; do **not** collect new participant data with it without updating the cases, packet, checks, and tests first.

- The instrument at `trial/index.html` opens with an **Archived pre-AI trial kit — NOT RUN** notice. Practice mode is `trial/index.html?practice=1`.
- `trial/Solus_Trial_Facilitator_Packet.pdf` (8 pages, US Letter) and `trial/packet_print.html` predate the archive notice; the Markdown run docs carry it.
- Software checks from 2026-12-20 remain reproducible: `node tests/test_trial.mjs` (470 checks on synthetic software-test sessions only), `node trial/case_reference_checks.mjs` (66/66 synthetic fixtures), and `python tools/build_trial_packet.py` (14/14).

## Where the "AI" lives

Solus is a narrow **SI (Super Intelligence)** system combining an on-device open-source image classifier, deterministic signal checks, cryptographic verification, documented log rules, and template-only explanations. It uses no generative model and makes no cloud inference calls. The logic and bundled model live in `assets/`:

| File | What it does |
|---|---|
| `assets/models/` | CommunityForensics DeepfakeDet ViT-Small, INT8 ONNX (23,028,026 bytes, MIT), plus source/license notes and SHA-256 manifest. Bundled for local inference; not benchmark data. |
| `assets/vendor/ort/` | ONNX Runtime Web 1.31.1 WebAssembly bundle (MIT) served same-origin; CSP allows `'wasm-unsafe-eval'` for WASM only. |
| `media.js` | System A: decodes image/video frames, resizes shortest edge to 440 px, center-crops 384×384, CLIP-normalizes, runs one ViT forward pass, and maps the logit to a fake-class probability (≥0.65 detected, ≤0.35 clear only if checklist does not flag, else cannot determine; video samples 3–6 frames). Separate checklist (noise, JPEG re-encode, colour-channel energy, generator tag) is displayed and exported in its own panel, never averaged with the AI probability. **BUILT NOT VALIDATED**; the 80-image result and its caveats are shown in the app. |
| `crypto.js`, `trustcard.js` | SHA-256 and Ed25519 provenance cards; five statuses; tamper detection. |
| `logs.js` | Authorized-log rules R1a, R1b, R2, R3, R4; risk levels; human review states; audit log. |
| `explain.js` | Six-field template explanations that cite recorded evidence IDs and refuse trust-score, identity, truth, and instruction-like questions. No LLM. |
| `report.js` | Separate AI, checklist, provenance, and security sections in JSON/Markdown exports with no combined score. |
| `validation.js` | Pure limits, file preflight, and feedback draft validation shared by the app and tests. |
| `app.js` | Hash-routed UI (13 views incl. Dashboard, Feedback, Admin), offline pack control, live AI demo buttons, kinetic hero canvas. |

Live demo samples (not benchmark images) are bundled: `assets/samples/demo_real_portrait.jpg` (NASA/Sean Smith, public domain) and `assets/samples/demo_synthetic_face.jpg` (StyleGAN “Woman 1.jpg” by Owlsmcgee, public domain), both from Wikimedia Commons.

The measured numbers the UI displays come from `data/registry.json`, generated from the receipts in `evidence/`. The Benchmarks page reads the staged evidence JSON files, including the schema-2 on-device AI benchmark (`media_benchmark.json`) and the archived checklist-only negative baseline (`media_benchmark_heuristic_v1.json`, also embedded in schema 2).

## What is not included

- No **validated** media detector. System A is labelled **BUILT NOT VALIDATED**: its on-device model separated 40/40 fake faces from 40/40 real faces on one small 80-image set, but the set is single-source and class-confounded, model and thresholds were selected in a Python pass over the same images, the sigmoid is uncalibrated, and video/audio/documents/edited photos are untested. The app preserves the earlier checklist-only baseline (0/40 fakes detected).
- No native iPhone `.ipa` or Android APK. The installable web app is the phone path.
- No Mode B server, custom domain, hosted database, Solus email mailbox, social posting, or mass-messaging campaign. The static beta is live on GitHub Pages at <https://adeniyisamire.github.io/Solus/>; the legacy root-upload exposure is gone (old private paths return 404). A feedback/admin API would need a separately deployed `server.mjs` host with credentials and infrastructure; see `PRODUCTION_RUNBOOK.md`, `EMAIL_SETUP.md`, and `SOCIAL_LAUNCH_PLAYBOOK.md`.
- No public visitor accounts, email notifications, or file attachments. Only the single-admin inbox has sign-in; feedback is text-only.
- No absolute protection against code copying: the client app and bundled model are delivered to every visitor’s browser and are inherently viewable. See `README.md` for what the build does and does not guarantee.
- No benchmark images. The external dataset is cached outside the site and is not redistributed.
- No real trial results. The archived, unrun pre-AI trial kit in `trial/` was verified on synthetic software-test sessions only; real participants never took part.

## Main files

```text
index.html                 app shell and CSP (incl. wasm-unsafe-eval), live region, footer
manifest.webmanifest       installable web app metadata
sw.js                      offline cache (solus-offline-v7: 31 core entries + 4-file optional AI pack)
server.mjs                 public-beta server (allowlisted static files, feedback + admin API, SQLite)
serve.py                   static-only preview server (.wasm / .onnx MIME types)
tools/stage_public.py      allowlist staging of the public site into dist/
assets/css/app.css         dark cybersecurity SaaS theme
assets/js/*.js             app logic, validation, and on-device AI pipeline
assets/models/             ViT-Small INT8 ONNX model + licenses/source
assets/vendor/ort/         ONNX Runtime Web 1.31.1 WASM/JS bundle + license
assets/samples/            two public-domain demo images (not benchmark data)
assets/fonts/, icons/      self-hosted fonts and icons
data/registry.json         measured values used by the UI (30 entries)
data/logs_sample.jsonl     synthetic sample logs
evidence/*.json            receipts shown on Benchmarks; visual receipts in docs/screenshots/
tests/*.mjs                self-tests, server security tests, PWA test, site verification, trial tests
DEPLOY.md                  static-only vs beta-server deployment and post-deploy checklist
PRODUCTION_RUNBOOK.md      production config, DNS/TLS, headers, backups, rollback
SECURITY_REVIEW.md         remediated legacy Pages exposure, GitHub state, secret scan, launch-workflow security, copy limits
SOCIAL_LAUNCH_PLAYBOOK.md  launch hub, six channel slots, dry-run publisher, owner-gated workflow, safety rules
SUBMISSION_CHECKLIST.md    challenge submission steps and deadline conflict
FINAL_COMPLETION_REPORT.md final readiness report
```

Fonts: Geist and IBM Plex Mono, SIL Open Font License.
