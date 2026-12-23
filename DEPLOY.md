# Deploying Solus (public beta)

**Current beta deployment status: NOT YET DEPLOYED.** This folder contains a locally built and locally verified public beta (`1.1.0-beta.1`). No hosting account, token, domain, DNS record, TLS certificate, Solus email mailbox, or deployment schedule is configured in this environment. No deployment of this beta was scheduled for December 25, 2026 at 03:14, no email address was created, and no messages were sent to anyone.

**Separate live finding — legacy pre-beta site:** <https://adeniyisamire.github.io/Solus/> is already public from repo `adeniyisamire/Solus` at commit `b12c97b`. It is **not** this beta. Its old GitHub Pages workflow uploaded the repository root, so an older 13-page PDF, source, tests, trial packet, evidence, benchmark manifest, and logs are publicly reachable there. Do not treat that URL as this beta, and do not revert to the old workflow. Remediation requires owner approval and account access; see `SECURITY_REVIEW.md` and `PRODUCTION_RUNBOOK.md`.

Add the new live URL here (and in team-owned public materials) only after you deploy and verify the current beta.

## Two ways to host

| Mode | What visitors get | What is disabled | Where it runs |
|---|---|---|---|
| **A. Static-only** (recommended first) | Full local-first app: Systems A–D, on-device AI, Trust Cards, logs, explanations, Benchmarks, PWA offline (core cache + optional AI pack), all 12 pages | Feedback submission and Admin sign-in show a clear “beta API unavailable” notice; no server-side data collection at all | Any HTTPS static host serving `dist/` (Netlify, Vercel, Cloudflare Pages, GitHub Pages) |
| **B. Hosted beta server** | Everything in A **plus** optional text-only feedback and the single-admin triage inbox | Nothing extra is guaranteed: public accounts, email notifications, and file attachments do not exist | A Node 22.5+ host with a persistent disk running `node server.mjs` behind HTTPS |

Both modes serve the same browser app. Analysis files, logs, and results never leave the browser in either mode.

## Step 0 — stage only the public subset

The repository contains private/working material (`trial/`, `submission/`, `tests/`, `tools/`, `docs/`, `benchmark_media/`, `video/`, `server.mjs`, `var/`, databases, env files). **Never publish the repository root.** Stage an explicit allowlist instead:

```powershell
python tools/stage_public.py          # writes ./dist (gitignored)
```

`dist/` contains only: `index.html`, `manifest.webmanifest`, `sw.js`, `robots.txt`, `_headers`; `data/registry.json`, `data/logs_sample.jsonl`; the five public evidence JSONs (`log_benchmark`, `test_receipt`, `adversarial_results`, `media_benchmark`, `media_benchmark_heuristic_v1`); and `assets/**`. The script refuses output paths outside a subdirectory of the project. `tests/test_server.mjs` asserts the allowlist.

## Mode A — static hosting (publish `dist/`)

| Host | Config already in repo | Notes |
|---|---|---|
| Netlify | `netlify.toml`, `_headers` | `command = "python3 tools/stage_public.py"`, `publish = "dist"`. If the build image lacks Python, run the staging command locally and upload `dist/` (Netlify Drop or CLI `--dir=dist`). |
| Vercel | `vercel.json` | `framework: null`, `buildCommand` stages `dist`, `outputDirectory: "dist"`, same headers. If the build image lacks `python3`, stage locally and deploy `dist/`. |
| Cloudflare Pages | `_headers` | Build command `python3 tools/stage_public.py`, output directory `dist` (or upload `dist/` directly). |
| GitHub Pages | `.github/workflows/pages.yml` | Runs `node tests/run_tests.mjs`, stages `dist/`, uploads **only** `dist/`. Pages cannot set custom response headers; CSP is also enforced by the `<meta http-equiv>` tag in `index.html`, but HSTS/COOP/CORP are not applied. The remote repo currently still has the older root-upload workflow at `b12c97b`; this corrected workflow does not run until an authorized push or manual `workflow_dispatch`. After it runs, verify old private URLs (for example `/submission/…pdf`) return 404. |

On static hosts there is no `/api/`. The app handles this gracefully: `GET api/health` is absent, Feedback explains that reporting is disabled while local analysis works, and Admin shows that the API is unavailable. `verify_site.mjs` skips the feedback/admin checks and checks that notice.

HTTPS is required in production for the service worker, offline install, and Home Screen installation (browsers treat `localhost` as secure).

## Mode B — hosted beta server (feedback + admin API)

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

Run against the static URL first, then (if used) against the beta server URL.

- [ ] `GET /` returns 200 with title `Solus — Digital Trust. Cybersecurity. Intelligence.`, zero console errors, and no mixed content.
- [ ] Response headers include the CSP (same-origin, `'wasm-unsafe-eval'`, `script-src-attr 'none'`, `frame-src 'none'`), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `X-Frame-Options: DENY`, COOP/CORP `same-origin` (static hosts with `_headers`; on the beta server check with `curl -I`).
- [ ] `GET /server.mjs`, `/package.json`, `/var/solus-beta.sqlite`, `/evidence/server_test.json`, `/trial/`, `/submission/`, `/tests/`, `/tools/`, `/docs/`, `/.git/config` all return 404 (beta server) or are absent from `dist/` (static host).
- [ ] `manifest.webmanifest` returns 200 as `application/manifest+json`; `sw.js` returns 200 with `Cache-Control: no-cache`; model returns 200, `.wasm` returns `application/wasm`.
- [ ] DevTools → Application: service worker active; Cache Storage shows `solus-offline-v5` with **27 precached requests** (no `.onnx` yet). Open Dashboard → `PUBLIC BETA` disclaimer, exact lockup, three Systems A/B/C + D cards all starting at “No data for this system” (no merged score), and the offline pack card.
- [ ] Press **“Save AI pack for offline use”**: label becomes “AI pack saved offline” and the cache grows by 4 files (31 total). Run Console → both demo buttons: real portrait → AI clear, synthetic face → AI detected; AI panel and checklist stay separate.
- [ ] Console → synthetic sample logs → 2 alerts; “Explain this alert” → “Evidence-bound check passed”; Verify → demo card → “Valid signature and matching file hash”.
- [ ] Stop the server / turn off the network, reload: app opens from cache; offline AI still runs on both demo samples; Benchmarks renders.
- [ ] `#/benchmarks`: System A shows schema-2 AI result (AUROC 1.00, 40/40 fake detected) with small-sample/selection caveats and the archived checklist-only baseline (AUROC 0.73, 0/40 detected); `BUILT NOT VALIDATED`.
- [ ] **Static-only:** `#/feedback` shows the disabled-on-this-host notice when submitted; `#/admin` explains the API is unavailable. **Beta server:** submit a harmless test report (no personal data) → `SOL-…` reference appears and success card is announced; sign in at `#/admin` → report visible, status/note update works, audit toggle lists `admin.login` and `report.update`, delete the test report, sign out. Check the session cookie is `HttpOnly`, `SameSite=Strict`, and `Secure` over HTTPS.
- [ ] iPhone: Safari → Share → Add to Home Screen; Android: Chrome → Install app. Record device/OS; physical install remains `[VERIFY ON DEVICE]`.
- [ ] Run the automated checks against the live URL:
  - Static host: `node tests/verify_site.mjs https://<domain>/` (skips feedback/admin, checks the unavailable notice).
  - Beta server: run against the live URL with a temporary test admin/report, or run locally with a temporary DB (recipe in `README.md`) and use the live run for smoke checks. Do not put real admin credentials into scripts or receipts.
- [ ] Replace any `[LIVE URL — VERIFY]` placeholders in team-owned/public docs once verified, and update `README.md` deployment status. (The frozen competition submission PDF was built earlier and is not regenerated by the beta build.)

## Before any real deployment

Read `SECURITY_REVIEW.md` (live legacy exposure, GitHub account/branch hygiene, and the honest limits of code protection) and `PRODUCTION_RUNBOOK.md` (authorization gate, DNS/TLS checklist, exact headers, Mode A/B bring-up, backup/restore, rollback, and sign-off record). The runbook has not been executed against a production host; production TLS, proxy, WAF/CDN, load, and restore behavior remain unverified until someone actually deploys and tests them.

## What not to publish elsewhere

- The benchmark images are **not** in this folder; they live in `../solus-benchmark-cache/` outside the site and are not redistributed. `benchmark_media/manifest.json` contains only URLs, labels, dimensions, and SHA-256 hashes.
- `var/` (SQLite DB, reports, admin hashes, session hashes, audit log), `server.mjs`, `evidence/server_test.json`, `tests/`, `tools/`, `docs/`, `trial/`, `submission/`, `video/`, and `benchmark_media/` stay off static hosts. Use `tools/stage_public.py` every time.
- Never commit tokens, `.env` files, private keys, or admin passwords. `.gitignore` already excludes `var/`, `dist/`, `*.sqlite*`, `.env*`, and key files.

## Not done (needs separate explicit approval and real infrastructure)

- **Timed deployment** (for example Dec 25, 2026 at 03:14) was **not** scheduled or performed. It needs a chosen host/domain, account access and authorization, and an operator to run and verify the deploy.
- **Solus email** (for example a custom-domain mailbox) was **not** created. It requires owning a domain, a mail provider or server, DNS (SPF/DKIM/DMARC), and an operator; no credentials or domain purchases were made.
- **USA-wide outreach / mass messages** were **not** sent. Unsolicited bulk messaging is not something this build does or enables; any outreach should be opt-in, truthful about the beta’s limits, and sent from infrastructure the team owns.
- **“No one steals the code”** cannot be guaranteed by any technical measure, because the browser app and bundled model are delivered to visitors. See the security section in `README.md` for the practical controls (private material excluded from `dist/`, no secrets in repo/client, least-privilege routes, host/GitHub account MFA and access hygiene).
