# Solus production runbook (static site and optional beta server)

**Status of this runbook:** written 2026-12-22 US local / 2026-12-23 UTC; updated 2026-12-23 UTC after the owner-authorized **Mode A static deployment on GitHub Pages** (section 11 has the sign-off record). The **Mode B server and custom-domain paths in this runbook have not been executed**; no custom domain, DNS record of our own, TLS certificate, mode-B hosting account, mailbox, or timed job exists. Nothing in this file authorizes a purchase, account creation, or unapproved change; those require the owner's explicit approval and real account access.

**Related documents:** `DEPLOY.md` (current deployment state and CLI recipes), `SECURITY_REVIEW.md` (remediated legacy exposure, GitHub state, launch-workflow security, code-copy limits), `EMAIL_SETUP.md` (separate mailbox/DNS plan), `SOCIAL_LAUNCH_PLAYBOOK.md` (owner-gated social publisher), `SUBMISSION_CHECKLIST.md` (challenge-specific team actions).

## 1. Current state and two deployment modes

| | Live public beta (Mode A) | Optional Mode B server |
|---|---|---|
| Version | `1.1.0-beta.1` | Same app build |
| Location | GitHub Pages, allowlisted `dist/` — <https://adeniyisamire.github.io/Solus/> | Not deployed (needs Node 22.5+ host, persistent disk, HTTPS proxy) |
| Feedback/Admin | Unavailable (static GitHub Pages; clear notice shown) | Text-only feedback + single-admin triage inbox |
| Private-file exposure | **Removed** — old root-upload workflow replaced by `dist/`-only workflow (commit `4850401`, run `51226597352`; launch commit `639630e`, run `51232130725`, success 2026-12-23T02:52:23Z); old private URLs verified 404. Public repository history/old clones remain public. | Allowlist server + `dist/`-only proxy required |
| SP / cache | `solus-offline-v7`; 31 core + 4 optional AI-pack files | Same |
| Status | **Live and externally rechecked** (2026-12-23 UTC; R21–R22) | Not deployed; requires separate owner approval and infrastructure |

Choose one target mode:

- **Mode A — static HTTPS site serving `dist/` (live on GitHub Pages).** Complete local-first app, Systems A–D, on-device AI, offline PWA, the `#/share` launch hub, all 13 pages. Feedback and Admin show a clear “API unavailable” notice. No server-side collection. GitHub Pages applies only a subset of headers (the `<meta>` CSP still applies); Netlify/Vercel/Cloudflare can apply the full security-header suite if the site is moved or mirrored later.
- **Mode B — hosted `server.mjs`.** Everything in Mode A plus the optional text-only feedback form and single-admin triage inbox. Needs Node 22.5+, one persistent instance, a persistent disk, and TLS termination at a trusted reverse proxy.

Do not mix modes by publishing the repository root. The root contains private working material.

## 2. Pre-flight (both modes)

1. Confirm the owner has approved the deploy target, domain/subdomain, operator contact, and the exact commit/artifact to publish.
2. Run local checks from `solus/` and require all to pass:
   ```powershell
   node tests/run_tests.mjs
   node tests/test_server.mjs
   node tests/test_pwa.mjs
   node tests/test_trial.mjs
   node trial/case_reference_checks.mjs
   ```
   For browser verification against the local beta server, use the temporary-DB recipe in `README.md`; never point tests at production data.
3. Stage the public subset and inspect it:
   ```powershell
   python tools/stage_public.py
   ```
   Expected: 49 files, 39.91 MB (41,844,431 bytes), only root public files (`index.html`, `manifest.webmanifest`, `sw.js`, `robots.txt`, `_headers`), `data/registry.json`, `data/logs_sample.jsonl`, five public evidence JSONs, and `assets/**` (including `assets/launch/**`). Confirm none of `submission/`, `trial/`, `tests/`, `tools/`, `docs/`, `benchmark_media/`, `video/`, `server.mjs`, `package.json`, `var/`, databases, or dotfiles are present.
4. Build/verify the intended release archive (`Solus_Full_Project.zip` for the private working record, `Solus_Website.zip` for the site repository subset) and record SHA-256 values before upload. Never upload benchmark images (`../solus-benchmark-cache/`).
5. **Legacy Pages exposure is remediated** by the `dist/`-only workflow (see `SECURITY_REVIEW.md`). Never restore the old root-upload workflow. For social launch steps, use `SOCIAL_LAUNCH_PLAYBOOK.md` (dry-run default; owner confirmation required).

## 3. DNS, domain, and TLS checklist

- [ ] Choose the hostname (for example `solus.example.org` or an apex domain) and identify who controls the registrar and DNS.
- [ ] Secure registrar and DNS accounts with strong unique passwords and MFA; enable registrar lock and DNSSEC if supported.
- [ ] Create only the records the chosen host requires (typically `CNAME` for `www`/subdomain or provider-specific `A`/`ALIAS`/`CNAME` flattening for apex). Remove conflicting old records and keep TTL low until verified.
- [ ] Start TLS through the host's managed certificate (Netlify/Vercel/Cloudflare/GitHub Pages) or an ACME client such as Caddy/certbot on a server. Use a valid public certificate, full chain, and automatic renewal.
- [ ] Redirect `http://` to `https://` (301) for the canonical hostname; redirect or disable the alternate `www`/apex variant consistently. Never serve the app over plain HTTP except local `127.0.0.1`.
- [ ] Confirm no mixed content: all app assets are same-origin relative paths; no external fonts, scripts, analytics, or images.
- [ ] Only send HSTS with `includeSubDomains` if **all** subdomains of the domain are HTTPS-only. The local configs use `max-age=31536000; includeSubDomains`; adjust before first deploy if the parent domain has HTTP-only subdomains.
- [ ] For Mode B, expose only ports 80/443 at the proxy. Keep Node bound to `127.0.0.1` behind a local proxy (or the platform's private interface); never expose the Node port directly to the internet.
- [ ] Verify after propagation with `curl -I https://<host>/`, browser padlock/certificate details, and an SSL Labs-style check if desired.

## 4. Mode A — publish `dist/` to a static host

### Option A1: Netlify, Vercel, or Cloudflare Pages (full headers)

The repo already contains `netlify.toml`, `vercel.json`, `_headers`, and `tools/stage_public.py`. All set the same CSP/HSTS/nosniff/referrer/Permissions-Policy/DENY/COOP/CORP headers, plus no-cache for `sw.js` and cache rules for `/assets/*`.

- **Repository integration (after approval):** connect the repository, set build command `python3 tools/stage_public.py`, and publish/output directory `dist`. On Netlify/Vercel the configs already declare this. On Cloudflare Pages set the same build command and `dist` output. If the build image lacks Python, run staging locally and use direct upload/CLI instead.
- **Direct upload (lowest exposure):** run `python tools/stage_public.py` locally and upload only the contents of `dist/` via the provider's CLI or drag-and-drop. This keeps the private repository out of the build pipeline.
- **Verify platform/TLS settings:** automatic HTTPS on, HTTP→HTTPS redirect on, no password protection on the public site, no directory listing, no server-side forms/functions attached.

### Option A2: GitHub Pages (live since 2026-12-23 UTC)

- The corrected `.github/workflows/pages.yml` runs self-tests, stages `dist/`, and uploads **only** `dist/`. It is an artifact-based Pages workflow (configure Pages source as GitHub Actions where applicable) and supports `workflow_dispatch`.
- GitHub Pages cannot set the full custom header suite; CSP is also enforced by the `<meta http-equiv>` tag. HSTS/COOP/CORP headers are not guaranteed there. If the full header checklist is required, use A1 or Mode B instead.
- Pushing the corrected workflow to `main` replaced the legacy root-upload deployment (commit `4850401`; run `51226597352` succeeded 2026-12-23T02:18:21Z). The launch/social commit `639630e` was deployed by run `51232130725` (success 2026-12-23T02:52:23Z). The repository itself remains public unless changed to private; see `SECURITY_REVIEW.md`.
- Verified after deployment: old private URLs return 404, `/` serves the beta shell with sole-creator credit, and `/sw.js` reports `solus-offline-v7`. Any future push to `main` re-deploys `dist/`; recheck old private paths after changes.

### Static-only behavior

There is no `/api/` on a static host. Feedback and Admin must show the “beta API unavailable” notice rather than hang or claim success. `node tests/verify_site.mjs https://<domain>/` exercises the static branch (skips feedback/admin flows and checks that notice).

## 5. Mode B — hosted `server.mjs` (feedback inbox enabled)

### Requirements

- Node.js **22.5+** (tested on 26.15.1); no `npm install` and no dependencies. Built-in `node:sqlite` needs `--experimental-sqlite` only on older Node 22.5–22.12 versions that require the flag; use a current Node 22 LTS/24/26 build.
- One process only: sessions and rate limits are in-process; the SQLite file is local.
- Persistent disk with restrictive permissions, e.g. `/var/lib/solus` owned by a dedicated `solus` user.
- A trusted TLS reverse proxy (Caddy, nginx, or the platform's managed proxy) that sets/overwrites `X-Forwarded-For` and `X-Forwarded-Proto`. Enable `SOLUS_TRUST_PROXY=1` only when that is true.

### Environment variables

| Variable | Production value | Notes |
|---|---|---|
| `HOST` | `127.0.0.1` behind a local proxy (or platform private bind address) | Avoid `0.0.0.0` unless the platform requires it; never expose directly without TLS. |
| `PORT` | `8080` or platform value | HTTP port. |
| `SOLUS_DB_PATH` | `/var/lib/solus/solus-beta.sqlite` | Outside any web root; parent directory created; WAL mode. |
| `SOLUS_RETENTION_DAYS` | `90` (range 1–3650) | Reports purged at startup and hourly; audit entries kept 365 days; expired sessions removed. Backups need the same retention policy. |
| `SOLUS_TRUST_PROXY` | `1` behind a trusted proxy that overwrites headers | First `X-Forwarded-For` hop is used for per-IP limits; `X-Forwarded-Proto: https` marks the session cookie `Secure`. |
| `SOLUS_SECURE_COOKIES` | `1` under HTTPS | Forces `Secure` even if proxy headers are missing. |
| `SOLUS_ADMIN_PASSWORD` | Only for the one-time `--create-admin` command | Minimum 12 characters; never saved to files/git; unset afterwards. |

### Bring-up outline

1. Install/copy code to `/opt/solus` (read-only to the service user except the data directory). Run the tests as a non-production check.
2. Create the data directory with owner-only permissions and initialize the admin:
   ```bash
   sudo -u solus env SOLUS_DB_PATH=/var/lib/solus/solus-beta.sqlite \
     SOLUS_ADMIN_PASSWORD='<long-unique-passphrase-from-password-manager>' \
     node /opt/solus/server.mjs --create-admin admin
   ```
   Do not paste the passphrase into shell history on a shared machine; use a secure prompt/secret store. The CLI prints no password.
3. Run `node server.mjs` under a service manager as the unprivileged user, with environment values above. Example systemd unit template (`/etc/systemd/system/solus.service`):
   ```ini
   [Unit]
   Description=Solus public beta server
   After=network.target

   [Service]
   User=solus
   Group=solus
   WorkingDirectory=/opt/solus
   Environment=HOST=127.0.0.1
   Environment=PORT=8080
   Environment=SOLUS_DB_PATH=/var/lib/solus/solus-beta.sqlite
   Environment=SOLUS_RETENTION_DAYS=90
   Environment=SOLUS_TRUST_PROXY=1
   Environment=SOLUS_SECURE_COOKIES=1
   ExecStart=/usr/bin/node /opt/solus/server.mjs
   Restart=on-failure
   NoNewPrivileges=true
   PrivateTmp=true
   ProtectSystem=strict
   ProtectHome=true
   ReadWritePaths=/var/lib/solus

   [Install]
   WantedBy=multi-user.target
   ```
   Adjust the Node path/version and sandboxing to the host; test on a staging host first. The unit intentionally contains no admin password.
4. Put Caddy or nginx in front for TLS. Example Caddy site block (automatic HTTPS and forwarded headers):
   ```caddyfile
   solus.example.org {
       encode zstd gzip
       reverse_proxy 127.0.0.1:8080
   }
   ```
   Example nginx location template (certificate config omitted; use certbot or managed certs):
   ```nginx
   server {
       listen 443 ssl http2;
       server_name solus.example.org;
       client_max_body_size 32k;
       location / {
           proxy_pass http://127.0.0.1:8080;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_set_header X-Forwarded-For $remote_addr;
       }
   }
   server {
       listen 80;
       server_name solus.example.org;
       return 301 https://$host$request_uri;
   }
   ```
   Keep proxy timeouts/body limits reasonable; do not cache `/api/`; do not log request bodies or the admin cookie. `server.mjs` allows 16 KB report bodies and 8 KB login/update bodies.
5. Update the Privacy page/operator details if the deployed operator or contact differs. This is a site-content change: stage, test, and redeploy; do not leave an unexplained placeholder contact.
6. Smoke-test: `GET /api/health` returns `{ ok: true, service: "solus-public-beta", storage: "sqlite", version: "beta-1" }`; admin sign-in works; session cookie shows `HttpOnly`, `SameSite=Strict`, `Secure`.

### API and operations summary

`GET /api/health`, `POST /api/reports`; `GET /api/admin/session`, `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/reports`, `GET|PATCH|DELETE /api/admin/reports/:id`, `GET /api/admin/audit` (latest 100). Mutations require the session cookie, matching `X-CSRF-Token`, same-origin `Origin`, and JSON content type. There is no file-upload endpoint and no public account system.

## 6. Post-deploy verification checklist

Record date, operator, URL, mode, commit/archive hash, and pass/fail for each item. Use only harmless test data.

### Both modes

- [ ] `GET /` returns 200, title “Solus — Evidence, not assurances.”, no console errors, no horizontal overflow at desktop and mobile widths.
- [ ] HTTPS certificate valid, HTTP redirects to HTTPS, no mixed content; HSTS present over HTTPS.
- [ ] Security headers (use `curl -I` or browser DevTools): CSP matches config (`default-src 'self'`, `script-src 'self' 'wasm-unsafe-eval'`, `script-src-attr 'none'`, `frame-src 'none'`, `frame-ancestors 'none'`); `Strict-Transport-Security`; `X-Content-Type-Options: nosniff`; `Referrer-Policy: no-referrer`; `Permissions-Policy` camera/microphone/geolocation/payment off; `X-Frame-Options: DENY`; `Cross-Origin-Opener-Policy: same-origin`; `Cross-Origin-Resource-Policy: same-origin`. On GitHub Pages note which headers are unavailable.
- [ ] `/sw.js` returns 200 with `Cache-Control: no-cache` (and `Service-Worker-Allowed: /` where supported); `manifest.webmanifest` returns 200 as `application/manifest+json`; model is `200` (`application/octet-stream` acceptable) and `.wasm` is `application/wasm`.
- [ ] Private paths return 404 or are absent: `/server.mjs`, `/package.json`, `/var/solus-beta.sqlite`, `/evidence/server_test.json`, `/evidence/receipts.md`, `/trial/`, `/submission/`, `/tests/`, `/tools/`, `/docs/`, `/benchmark_media/`, `/video/`, `/README.md`, `/.git/config`; `/robots.txt` exists (public) and disallows `/api/`.
- [ ] Old legacy paths (`/submission/...pdf`, `/tests/run_tests.mjs`, `/tools/stage_public.py`, `/trial/index.html`, `/docs/screenshots/home.png`, `/server.mjs`, `/README.md`, `/evidence/receipts.md`, `/evidence/security_audit_live_2026-12-22.json`, `/evidence/site_verification.json`, `/.github/workflows/pages.yml`) return 404; `/sw.js` is `solus-offline-v7`.
- [ ] Load app: 13 hash routes render (including `#/share`); Dashboard cards stay separate and show “No data for this system”; console has zero errors; 12 tables have captions; fonts load same-origin; live AI demo works if model is available; `#/share` loads the launch kit, QR/card assets, six channels, six carousel frames, and has no auto-post.
- [ ] Console demo: real portrait → AI clear; synthetic face → AI detected; checklist separate; synthetic logs → 2 alerts; “Explain this alert” → evidence-bound check passed; Verify demo card → valid signature/matching hash.
- [ ] Offline: DevTools → Application shows `solus-offline-v7`, 31 core cached requests; press “Save AI pack for offline use” → +4 files; stop server/toggle offline and reload → app, offline AI, logs, Benchmarks work. Physical iPhone/Android install remains `[VERIFY ON DEVICE]`.
- [ ] `node tests/verify_site.mjs https://<domain>/` passes on the static branch (or run against a staging beta server with temporary test admin, never with production credentials in receipts). Save the receipt outside `dist/`.
- [ ] Accessibility spot checks: keyboard focus visible, route-change focus moves to main, live region announces feedback success, labels present. Full assistive-technology audit remains P4.

### Mode B only

- [ ] Submit a harmless feedback report with no personal data → `SOL-…` reference and success announcement. Confirm form rejects missing consent and no file input exists.
- [ ] Sign in at `#/admin`; check cookie flags and 8-hour expiry; verify report appears escaped, update status/note, open audit log (`admin.login`, `report.update`), delete the test report, sign out. Confirm session invalidated and cookie cleared.
- [ ] Check `Cache-Control: no-store` on `/api/` responses; confirm `/api/` is not in the service-worker cache.
- [ ] Confirm sign-in throttling behavior on a staging instance only; do not lock out production admin. Confirm health endpoint, disk writes, and process restart persistence.
- [ ] Confirm no request bodies/credentials appear in proxy/service logs.

## 7. Monitoring, backups, and retention

- **Health:** poll `GET /api/health` from outside or the host monitor (Mode B); alert on non-200, process restarts, TLS expiry, and low disk. Static mode: rely on host uptime/analytics at the host level (no app telemetry).
- **Logs:** keep access/error logs minimal; never log request bodies, cookies, authorization headers, or admin passphrases. Review error logs for `/api/` exceptions.
- **Admin review:** periodically review reports and audit entries; delete sensitive content immediately if accidentally submitted; respect retention.
- **Backup (Mode B):**
  - Stop the service and copy the SQLite file, or use `sqlite3 /var/lib/solus/solus-beta.sqlite ".backup '/secure/backups/solus-YYYYMMDD.sqlite'"` while running (WAL-safe). If copying files manually while running, include `-wal` and `-shm`.
  - Restrict backup permissions (owner-only), encrypt at rest/offsite, set a retention period no longer than policy allows, and never commit backups to git or place them in `dist/`.
- **Restore drill (test on staging first):** stop service; save current DB aside; copy the chosen backup to `SOLUS_DB_PATH`; with the service stopped remove stale `-wal`/`-shm` beside the restored DB; fix ownership/permissions; start service; check `/api/health`, admin login, report count, and audit log. Record the date and result.
- **Admin credential rotation:** the current CLI has no password-change command. If rotation is needed, back up the DB, stop the service, remove the old admin/session rows using the SQLite CLI, recreate the admin via `--create-admin`, and restart. Rehearse on a copy first; never share the passphrase.

## 8. Rollback

- **Static Mode A:** keep the last verified `dist/` archive and its SHA-256. On a bad deploy, redeploy that artifact through the host's rollback/deploy previous feature, purge CDN caches, and verify `/`, `/sw.js`, and key assets. Do **not** roll back to the legacy root-upload workflow. If service-worker cache names changed, expect users to pick up the new worker on next load; bump `CACHE` for any precached asset change.
- **Mode B:** keep the previous code directory/release and a DB backup taken immediately before deploy. Stop the service, restore prior code (same Node/env), restore the pre-deploy DB only if the schema/data changed incompatibly (the schema is created idempotently, but backup first), start, and re-run the smoke checks. If the issue is abuse, you may temporarily disable Mode B by serving a static `dist/` host and clearly showing Feedback/Admin as API unavailable rather than exposing a broken API.
- **Incident contact:** record an owner/operator contact in the team's private docs, not in this public repo. Preserve logs/evidence if a compromise is suspected; rotate hosting/GitHub/admin credentials from a clean device.

## 9. GitHub and account security (owner actions, not performed)

See `SECURITY_REVIEW.md` for the current findings. Before or alongside deployment:

- Enable MFA on GitHub and every hosting/registrar/email account; review active sessions, SSH/GPG keys, PATs, OAuth apps, deploy keys, and collaborators.
- Protect `main` (PR/review/status checks, no direct pushes), restrict who can run/deploy Actions, and keep workflow permissions minimal (`contents: read`, `pages: write`, `id-token: write` only in the Pages deploy job).
- Decide whether the repository remains public. If made private, confirm Pages behavior and collaborator access; old clones/forks/caches remain.
- Use scoped deploy tokens and separate automation identities; store secrets in the host's secret manager, never in git or `dist/`.
- After any authorized push to GitHub, verify the Actions run stages only `dist/` and the live Pages site no longer exposes private paths.

## 10. Deployment timing note

The earlier request mentioned December 25, 2026 at 03:14 for deployment. **No timezone, host, domain, account, or scheduler is configured, and no timed job exists.** If the owner wants a timed release, pre-stage and verify the artifact beforehand, choose and record the timezone (for example 03:14 ET / 07:14 UTC or 03:14 PT / 10:14 UTC), have an authorized operator trigger the host deploy, and run the checklist immediately. Do not claim it is live until an independent request confirms the URL.

## 11. Deployment sign-off record (fill only after real deployment)

| Field | Value |
|---|---|
| Live URL | <https://adeniyisamire.github.io/Solus/> |
| Mode / host | Mode A static / GitHub Pages project site (`main` → `.github/workflows/pages.yml`, `dist/` only) |
| Commit / artifact SHA-256 | Workflow remediation `4850401` (run `51226597352`, success 2026-12-23T02:18:21Z) + launch/sole-creator commit `639630e` (run `51232130725`, success 2026-12-23T02:52:23Z; R21–R22); archive/artifact hashes are in `C:\Users\Adeni\Downloads\Solus_SHA256SUMS.txt` (outside archives) |
| Deploy date/time + timezone + operator | 2026-12-23 UTC; owner-authorized deployment verified by the agent |
| Local tests passed | 177/177, 107/107, 35/35 (PWA v7), 89/89, 10/10 social publisher, trial software 470/0, reference 66/66 |
| Live checks passed | public routes/assets 200, old private paths 404, OG/Twitter/canonical + sole-creator copy, `sw.js` v7, launch kit/assets 200 (R21–R22) |
| Rollback artifact saved | External archive hashes in `C:\Users\Adeni\Downloads\Solus_SHA256SUMS.txt`; repo history retains prior commits |
| Known exceptions/limits | Mode B not deployed; GitHub Pages lacks `/api/` and HSTS/COOP/CORP headers (meta CSP applies); no custom domain; social posting not connected; repository history remains public |
