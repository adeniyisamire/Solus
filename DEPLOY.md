# Deploying Solus (public beta)

**Current deployment status (2026-12-23 UTC): the public beta is LIVE** at <https://adeniyisamire.github.io/Solus/>.

- **Host:** GitHub Pages, project site for public repo `adeniyisamire/Solus`, deployed from `main` by `.github/workflows/pages.yml`.
- **What was fixed:** the earlier legacy workflow uploaded the repository root and exposed older working files. Commit `4850401` replaced it with the allowlisted `dist/`-only workflow (it runs `node tests/run_tests.mjs`, stages `dist/`, and uploads only `dist/`). Pages run `51226597352` on `4850401` completed successfully at 2026-12-23T02:18:21Z. The launch/social commit `639630e` was deployed by Pages run `51232130725` (success 2026-12-23T02:52:23Z) and verified live (see `evidence/receipts.md` R21–R22).
- **Externally verified after the first fixed deploy:** `/`, `/index.html`, `/sw.js`, `/manifest.webmanifest`, `/assets/js/app.js`, `/data/registry.json`, `/evidence/log_benchmark.json` returned 200; old private paths (`/submission/Solus_2027_Trailblazer_Skyline.pdf`, `/tests/run_tests.mjs`, `/tools/stage_public.py`, `/trial/index.html`, `/docs/screenshots/home.png`, `/server.mjs`, `/README.md`, `/evidence/receipts.md`, `/evidence/security_audit_live_2026-12-22.json`, `/evidence/site_verification.json`, `/.github/workflows/pages.yml`) returned **404**.
- **Mode:** static-only (Mode A). GitHub Pages has **no `/api/`**: feedback submission and Admin sign-in show the clear “beta API unavailable” notice, while all local analysis, on-device AI, Trust Cards, logs, Benchmarks, and offline PWA features work. GitHub Pages cannot set custom response headers; CSP is enforced by the `<meta http-equiv>` tag in `index.html`; HSTS/COOP/CORP are not applied on Pages.
- **Not deployed:** Mode B (`server.mjs` feedback + admin inbox) still needs a Node 22.5+ host with persistent disk and HTTPS. No custom domain, Solus mailbox, or scheduled deployment exists.
- **Public creator credit:** the site and launch hub name **Samuel Adeniyi** as sole creator (“Created by Samuel Adeniyi. Independent student project; no school, DOE, ORISE, or government endorsement is implied.”).

## Two ways to host

| Mode | What visitors get | What is disabled | Where it runs |
|---|---|---|---|
| **A. Static-only** (live now on GitHub Pages) | Full local-first app: Systems A–D, on-device AI, Trust Cards, logs, explanations, Benchmarks, PWA offline (core cache + optional AI pack), all 13 pages incl. `#/share` | Feedback submission and Admin sign-in show a clear “beta API unavailable” notice; no server-side data collection at all | Any HTTPS static host serving `dist/` (GitHub Pages, Netlify, Vercel, Cloudflare Pages) |
| **B. Hosted beta server** (not deployed) | Everything in A **plus** optional text-only feedback and the single-admin triage inbox | Nothing extra is guaranteed: public accounts, email notifications, and file attachments do not exist | A Node 22.5+ host with a persistent disk running `node server.mjs` behind HTTPS |

Both modes serve the same browser app. Analysis files, logs, and results never leave the browser in either mode.

## Step 0 — stage only the public subset

The repository contains private/working material (`trial/`, `submission/`, `tests/`, `tools/`, `docs/`, `benchmark_media/`, `video/`, `server.mjs`, `var/`, databases, env files). **Never publish the repository root.** Stage an explicit allowlist instead:

```powershell
python tools/stage_public.py          # writes ./dist (gitignored)
```

`dist/` contains only: `index.html`, `manifest.webmanifest`, `sw.js`, `robots.txt`, `_headers`; `data/registry.json`, `data/logs_sample.jsonl`; the five public evidence JSONs (`log_benchmark`, `test_receipt`, `adversarial_results`, `media_benchmark`, `media_benchmark_heuristic_v1`); and `assets/**` (including `assets/launch/**`). At the last staging: **49 files, 39.91 MB** (`41,844,431` bytes). The script refuses output paths outside a subdirectory of the project. `tests/test_server.mjs` asserts the allowlist.

## Mode A — static hosting (publish `dist/`)

| Host | Config already in repo | Notes |
|---|---|---|
| GitHub Pages (**live**) | `.github/workflows/pages.yml` | Runs `node tests/run_tests.mjs`, stages `dist/`, uploads **only** `dist/`. Pages cannot set custom response headers; CSP is also enforced by `<meta http-equiv>` in `index.html`, but HSTS/COOP/CORP are not applied. Any push to `main` re-deploys; check old private URLs still return 404. |
| Netlify | `netlify.toml`, `_headers` | `command = "python3 tools/stage_public.py"`, `publish = "dist"`. If the build image lacks Python, run staging locally and upload `dist/` (Netlify Drop or CLI `--dir=dist`). |
| Vercel | `vercel.json` | `framework: null`, `buildCommand` stages `dist`, `outputDirectory: "dist"`, same headers. If the build image lacks `python3`, stage locally and deploy `dist/`. |
| Cloudflare Pages | `_headers` | Build command `python3 tools/stage_public.py`, output directory `dist` (or upload `dist/` directly). |

On static hosts there is no `/api/`. The app handles this gracefully: `GET api/health` is absent, Feedback explains that reporting is disabled while local analysis works, and Admin shows that the API is unavailable. `verify_site.mjs` skips the feedback/admin checks and checks that notice.

HTTPS is required in production for the service worker, offline install, and Home Screen installation (browsers treat `localhost` as secure).

## Mode B — hosted beta server (feedback + admin API; not deployed)

`server.mjs` has **zero npm dependencies** (Node built-ins + `node:sqlite`). It serves the allowlisted static files **and** the `/api/` endpoints from one origin.

**Requirements**

- Node.js **22.5+** (tested on 26.15.1).
- A **persistent disk** for the SQLite database (default `var/solus-beta.sqlite`; WAL mode).
- An HTTPS reverse proxy or platform TLS in front of it (required for `Secure` cookies and for the service worker). Only enable `SOLUS_TRUST_PROXY=1` when a trusted proxy overwrites `X-Forwarded-For` / `X-Forwarded-Proto`; otherwise clients could spoof their IP for rate limiting.
- **Exactly one instance.** Rate-limit buckets and sessions live in-process and storage is a local SQLite file; do not run multiple replicas or a serverless/ephemeral filesystem.

**Environment**

| Variable | Recommended hosted value | Why |
|---|---|---|
| `HOST` | `0.0.0.0` (or the platform’s private interface) | Default `127.0.0.1` only accepts local connections. Never expose the Node port directly to the public internet without TLS/proxy. |
| `PORT` | Platform-provided or `8080` | HTTP port. |
| `SOLUS_DB_PATH` | Absolute path on the persistent disk, e.g. `/data/solus-beta.sqlite` | Keeps reports/audit across restarts. Parent directory is created. |
| `SOLUS_RETENTION_DAYS` | `90` (allowed 1–3650) | Reports older than this are purged at startup and hourly. Audit entries are kept 365 days. |
| `SOLUS_TRUST_PROXY` | `1` only behind a trusted proxy | Uses the first `X-Forwarded-For` hop for per-IP rate limiting and `X-Forwarded-Proto` for `Secure` cookies. |
| `SOLUS_SECURE_COOKIES` | `1` | Forces `Secure` on the admin session cookie even if the proxy header is missing. |
| `SOLUS_ADMIN_PASSWORD` | set only for the create command; then unset | Read by `node server.mjs --create-admin <name>`; never stored or printed in plain text. Minimum 12 characters. |

**Bring-up**

```bash
# on the host, once (or locally against the persistent DB path)
SOLUS_DB_PATH=/data/solus-beta.sqlite SOLUS_ADMIN_PASSWORD='<long-unique-passphrase>' node server.mjs --create-admin admin

# run under a process supervisor with env: HOST=0.0.0.0, SOLUS_TRUST_PROXY=1, SOLUS_SECURE_COOKIES=1, SOLUS_DB_PATH=...
node server.mjs
```

- Terminate TLS at the proxy for the domain, forward to the Node port, and set `X-Forwarded-Proto: https`. The server adds CSP, HSTS, nosniff, no-referrer, Permissions-Policy, `X-Frame-Options: DENY`, COOP/CORP on every response; `/api/` responses are `Cache-Control: no-store`.
- Update the Privacy page copy if the operator’s identity/contact changes: the deployed form says reports are stored on the beta server in local SQLite for up to the retention period and that IPs are used in memory for rate limiting only.
- Back up the SQLite file (plus `-wal`/`-shm` when running) on a schedule you choose; test a restore.
- Monitor process health, disk space, and `GET /api/health` (returns `{ ok: true, service: "solus-public-beta", storage: "sqlite", version: "beta-1" }`). Do not log request bodies or credentials.
- Keep the sign-in throttle realistic for your expected traffic; the defaults are 5 reports / 10 min / IP + 300 / hour global and 8 login attempts / 15 min / IP+username.

**API surface (for operators):** `GET /api/health`, `POST /api/reports`; `GET /api/admin/session`, `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/reports` (`status`, `type`, `q`, `limit<=100`, `offset`), `GET|PATCH|DELETE /api/admin/reports/:id` (`X-CSRF-Token` required for mutations), `GET /api/admin/audit` (latest 100). There is no file-upload endpoint.

## Post-deploy checklist

Run against the live static URL and, if Mode B is ever deployed, against the beta server URL too.

- [ ] `GET /` returns 200 with title `Solus — Digital Trust. Cybersecurity. Intelligence.`, zero console errors, and no mixed content.
- [ ] Response headers include the CSP (same-origin, `'wasm-unsafe-eval'`, `script-src-attr 'none'`, `frame-src 'none'`). On GitHub Pages verify the meta CSP; HSTS/COOP/CORP require `_headers` hosts (Netlify/Vercel/Cloudflare) or the beta server.
- [ ] Private paths return 404: `/server.mjs`, `/package.json`, `/var/solus-beta.sqlite`, `/evidence/server_test.json`, `/trial/`, `/submission/`, `/tests/`, `/tools/`, `/docs/`, `/.git/config`, `/README.md`, `/evidence/receipts.md`.
- [ ] `manifest.webmanifest` returns 200 as `application/manifest+json`; `sw.js` returns 200 with `Cache-Control: no-cache`; model returns 200, `.wasm` returns `application/wasm`.
- [ ] DevTools → Application: service worker active; Cache Storage shows `solus-offline-v7` with **31 precached requests** (no `.onnx` yet). Open Dashboard → `PUBLIC BETA` disclaimer, exact lockup, three Systems A/B/C + D cards all starting at “No data for this system” (no merged score), and the offline pack card.
- [ ] Press **“Save AI pack for offline use”**: label becomes “AI pack saved offline” and the cache grows by 4 files (35 total). Run Console → both demo buttons: real portrait → AI clear, synthetic face → AI detected; AI panel and checklist stay separate.
- [ ] Console → synthetic sample logs → 2 alerts; “Explain this alert” → “Evidence-bound check passed”; Verify → demo card → “Valid signature and matching file hash”.
- [ ] Stop the server / turn off the network, reload: app opens from cache; offline AI still runs on both demo samples; Benchmarks renders.
- [ ] `#/share`: six channel cards, six carousel frames, QR/social-card assets load, copy buttons work, UTM links present, and nothing posts automatically.
- [ ] `#/benchmarks`: System A shows schema-2 AI result (AUROC 1.00, 40/40 fake detected) with small-sample/selection caveats and the archived checklist-only baseline (AUROC 0.73, 0/40 detected); `BUILT NOT VALIDATED`.
- [ ] **Static-only:** `#/feedback` shows the disabled-on-this-host notice when submitted; `#/admin` explains the API is unavailable. **Beta server:** submit a harmless test report (no personal data) → `SOL-…` reference appears and success card is announced; sign in at `#/admin` → report visible, status/note update works, audit toggle lists `admin.login` and `report.update`, delete the test report, sign out. Check the session cookie is `HttpOnly`, `SameSite=Strict`, and `Secure` over HTTPS.
- [ ] iPhone: Safari → Share → Add to Home Screen; Android: Chrome → Install app. Record device/OS; physical install remains `[VERIFY ON DEVICE]`.
- [ ] Run the automated checks against the live URL:
  - Static host: `node tests/verify_site.mjs https://adeniyisamire.github.io/Solus/` (skips feedback/admin, checks the unavailable notice; use `SOLUS_SHOT_DIR` to keep local screenshots).
  - Beta server: run against the live URL with a temporary test admin/report, or run locally with a temporary DB (recipe in `README.md`) and use the live run for smoke checks. Do not put real admin credentials into scripts or receipts.
- [ ] Social posting stays owner-gated: see `SOCIAL_LAUNCH_PLAYBOOK.md`; no post is sent by any workflow run unless explicitly confirmed.

## Before any Mode B deployment

Read `SECURITY_REVIEW.md` (post-remediation state, remaining GitHub protections, and the honest limits of code protection) and `PRODUCTION_RUNBOOK.md` (authorization gate, DNS/TLS checklist, exact headers, Mode A/B bring-up, backup/restore, rollback, and sign-off record). The runbook has not been executed against a production host; production TLS, proxy, WAF/CDN, load, and restore behavior remain unverified until someone deploys and tests them.

## What not to publish elsewhere

- The benchmark images are **not** in this folder; they live in `../solus-benchmark-cache/` outside the site and are not redistributed. `benchmark_media/manifest.json` contains only URLs, labels, dimensions, and SHA-256 hashes.
- `var/` (SQLite DB, reports, admin hashes, session hashes, audit log), `server.mjs`, `evidence/server_test.json`, `tests/`, `tools/`, `docs/`, `trial/`, `submission/`, `video/`, and `benchmark_media/` stay off static hosts. Use `tools/stage_public.py` every time.
- Never commit tokens, `.env` files, private keys, or admin passwords. `.gitignore` already excludes `var/`, `dist/`, `*.sqlite*`, `.env*`, and key files.

## Not done (needs separate explicit approval and real infrastructure)

- **Mode B beta server** (feedback + admin API) was not deployed; it needs a Node host, persistent disk, HTTPS proxy, admin passphrase, backups, and operator time. No host account or token for it exists.
- **Custom domain / timed deployment:** no custom domain or timed job exists. The site is on the default `github.io` project URL.
- **Solus email** (for example a custom-domain mailbox) was **not** created. It requires owning a domain, a mail provider or server, DNS (SPF/DKIM/DMARC), and an operator; no credentials or domain purchases were made.
- **USA-wide outreach / mass messages** were **not** sent. Unsolicited bulk messaging is not something this build does or enables; any outreach should be opt-in, truthful about the beta’s limits, and sent from infrastructure the owner controls.
- **“No one steals the code”** cannot be guaranteed by any technical measure, because the browser app and bundled model are delivered to visitors. See the security section in `README.md` for the practical controls (private material excluded from `dist/`, no secrets in repo/client, least-privilege routes, host/GitHub account MFA and access hygiene).
