# Threat model, data boundaries, and authorisation rules (public beta)

Updated 2026-12-23 UTC (deployment + launch-system pass). Scope: the local-first browser app, the `#/share` launch hub, the optional same-origin beta server (`server.mjs`), and the staged public subset (`dist/`). The static `dist/` beta is live on GitHub Pages; the earlier legacy root-upload exposure was remediated and is recorded below and in `SECURITY_REVIEW.md`.

## Assets to protect

- User media files, logs, and analysis results (must remain on-device)
- User-supplied logs (which may contain usernames, IP addresses, devices)
- Trust Card signing keys
- Integrity of evidence IDs, rules, and reports
- Submitted feedback text and optional contact details
- Admin credentials, session tokens, CSRF tokens, and the local SQLite database
- Private working material excluded from publication (trial kit, submission, tests, tools, docs, server source, DB)

## Adversaries and abuse cases — analysis app

| Adversary / abuse | Defence in this build | Residual risk (disclosed) |
|---|---|---|
| Malicious media file | Preflight checks type/magic bytes/size (image 20 MB, video 100 MB) before reading; decoded by browser, analysed in-memory only; unsupported types return "Cannot determine" | Browser decoder vulnerabilities are out of scope; crafted files within limits are still decoded by the browser |
| Malicious Trust Card JSON | Preflight size/type, strict schema check, canonical JSON, SHA-256 + Ed25519 verification; malformed cards → "Verification unavailable" | A validly signed lie still verifies |
| Replay card with different file | File hash recomputed and compared; mismatch → integrity mismatch | None for byte-level changes; re-encoding is a mismatch by design |
| Tampered signed field | Signature verified over all signed fields before anything is trusted | None if Ed25519 holds |
| Prompt injection in logs, file names, metadata | No language model; templates only; instruction-like text displayed as data | None for verdicts; a human might still be fooled by displayed text |
| Forged evidence IDs in explanations | `verifyExplanation` rejects IDs not present in the evidence set | None in automated path |
| Composite score creep | Report builder has no score fields; `findCompositeKeys` test scans output; dashboard cards are separate and null | Future edits must keep the test |
| Signing key theft | Browser demo key is a non-exported CryptoKey in IndexedDB; no private key in repo | IndexedDB is not hardware-backed; Android Keystore is PLANNED |
| Covert surveillance / offensive use | No scanning, exploitation, credential collection, or outbound analysis calls; logs are supplied by the user | User could still submit logs they are not authorised to inspect — policy + UI notice |
| Re-identification from logs | App stores only result summaries, keeps 7 days, allows deletion | Manual screenshots/exports are outside app control |
| Oversized/hostile pasted logs | Paste cap 1,000,000 characters, log file cap 5 MB, preflight before read | Large logs may still be slow in a low-memory browser tab |

## Adversaries and abuse cases — beta server (`server.mjs`)

| Adversary / abuse | Defence in this build | Residual risk (disclosed) |
|---|---|---|
| Spam / flood reports | Per-IP 5 reports / 10 min + global 300 / hour (in-memory), 16 KB JSON body cap, JSON `Content-Type` required, same-origin `Origin` check, hidden honeypot field, server-side schema/length/enum validation, consent must be `true` | Distributed or botnet abuse can exhaust the global cap (availability) — acceptable for a small invited beta; no CAPTCHA or external anti-abuse service |
| Stored XSS via report text | All admin/report views render through `esc()`; CSP blocks inline scripts and foreign origins; browser check submits `<img onerror>` and `<script>` payloads and confirms literal escaped rendering and zero execution | A future view that bypasses `esc()` would undo this; keep the site-verification check |
| SQL injection | Every query uses prepared statements with bound parameters; `LIKE` wildcards are escaped with `ESCAPE '\'`; table/column names are fixed in source | Standard SQLite/Node risk only; keep queries parameterized |
| CSRF on admin mutations | Session cookie is `SameSite=Strict`; state-changing requests require a matching `X-CSRF-Token` (constant-time compare) and an `Origin` whose host matches `Host`; JSON content type required | A compromised same-origin script would bypass CSRF by design; CSP limits script sources to self |
| Admin password guessing | `scrypt` salt+hash, minimum 12-character password, 8 attempts / 15 min per IP+username, uniform 180 ms delay on failure, generic "Invalid username or password." error, no default credentials | No MFA or account lockout; a weak password remains the operator’s risk. Use a long unique passphrase |
| Session theft / fixation | 256-bit random token, `HttpOnly`, `SameSite=Strict`, `Secure` under HTTPS, 8-hour server-side expiry, only token SHA-256 stored in DB, old sessions cleaned on login, logout deletes session and clears cookie | No device binding/rotation; XSS or a compromised endpoint could still abuse a live session |
| Privilege escalation / extra admins | Single admin created only by local CLI `--create-admin`; no public sign-up, no admin-management API, no role parameters accepted from clients | Anyone with shell/DB access to the host is effectively admin — host access control is out of scope |
| Path traversal / private-file exposure | `publicRelPath` decodes once, rejects NUL/backslash/dot-segments/non-allowlisted paths, resolves under root, and serves only root files (`index.html`, `manifest.webmanifest`, `sw.js`, `robots.txt`), two data files, five public evidence JSONs, and `assets/**`; unknown methods → 405; dotfiles/`trial/`/`submission/`/`tests/`/`tools/`/`docs/`/`server.mjs`/DB → 404 | A misconfigured reverse proxy serving the repo root directly would bypass this — publish only `dist/` or proxy everything to `server.mjs` |
| Oversized or malformed requests | `readJson` caps reports at 16 KB, login/PATCH at 8 KB; rejects non-JSON content types (415), invalid JSON/arrays (400), and oversized bodies (413); 500 responses contain a generic message with details only in server logs | Slow-loris/connection exhaustion depends on the host proxy timeouts; configure proxy limits |
| Cache leakage of API data | API responses use `Cache-Control: no-store`; service worker ignores `/api/` entirely | Shared browser/profile access remains the operator’s responsibility |
| Secret leakage in repo or staged site | No default credentials; `.env*`, `*.pem`, `*.key`, `var/`, `dist/`, `*.sqlite*` gitignored; staging allowlist excludes server/tests/private docs; no tokens in configs; passwords accepted only via env var for CLI creation; pattern scan found only documented placeholder passphrases | Client-side HTML/JS/model is inherently public and copyable; no technical measure guarantees “no code theft”. Full git history was not forensically audited; the public repository/history remains public, and although the legacy Pages root-upload was remediated (old private paths verified 404), previously exposed copies may persist |
| Data retention overrun | Startup + hourly purge: reports older than `SOLUS_RETENTION_DAYS` (default 90), audit entries older than 365 days, expired sessions; admin delete is immediate and audited | Backups may outlive retention unless operators apply the same policy to them |
| IP spoofing against rate limits | `X-Forwarded-For` is trusted only when `SOLUS_TRUST_PROXY=1`; default binds `127.0.0.1` | Misconfigured proxy trust can let clients spoof IPs; enable only behind a proxy that overwrites the header |

## Legacy GitHub Pages exposure — found 2026-12-22, remediated 2026-12-23 UTC

A **legacy pre-beta site** was live at <https://adeniyisamire.github.io/Solus/> from public repo `adeniyisamire/Solus` at commit `b12c97b`. Its old workflow uploaded the repository root, exposing the old 13-page submission PDF, older HTML source and build receipt, tests, trial facilitator packet, evidence receipts/team record/claim ledger, benchmark manifest, synthetic training logs, README, package.json, screenshots, and a test fixture. `/server.mjs` returned 404 there; `/sw.js` was old cache `solus-offline-v3`; the response did not carry the full local header suite. **Remediation (owner-authorized):** commit `4850401` replaced that workflow with `.github/workflows/pages.yml` (run tests → stage `dist/` → upload only `dist/`); Actions run `51226597352` succeeded 2026-12-23T02:18:21Z. The launch/sole-creator commit `639630e` was deployed by run `51232130725` (success 2026-12-23T02:52:23Z). Externally rechecked: `/` serves the beta shell, `/sw.js` is `solus-offline-v7`, launch assets return 200, and old private paths (`/submission/...pdf`, `/tests/run_tests.mjs`, `/tools/stage_public.py`, `/trial/index.html`, `/docs/screenshots/home.png`, `/server.mjs`, `/README.md`, `/evidence/receipts.md`, `/evidence/security_audit_live_2026-12-22.json`, `/evidence/site_verification.json`, `/.github/workflows/pages.yml`) return **404**. The repository itself remains public, and public branch metadata last reported `main` unprotected; owner-side GitHub protections were not changed.

**Assets already disclosed (historical):** private working material and older submission artifacts listed above, plus the fact that the repo was publicly cloneable. **Not exposed by this finding:** benchmark images (only manifest metadata), local `var/` SQLite DB/admin data (never pushed), or current `server.mjs` (not reachable on Pages). **Limits of remediation:** replacing Pages with a `dist/`-only deploy prevents future public access through the Pages origin but cannot recall copies, caches, forks, or indexes already created; old commits remain in public git history unless history is rewritten (not done). Owner actions (MFA, branch protection/ruleset, repo visibility, token review) are in `SECURITY_REVIEW.md`.

## Launch hub and social publisher

| Adversary / abuse | Defence in this build | Residual risk (disclosed) |
|---|---|---|
| Launch hub auto-posting or silent data collection | `#/share` reads only same-origin static files (`assets/launch/launch-kit.json`, QR/card/carousel images); copy buttons, QR display, and Web Share run locally; no analytics and no social-network requests from the hub | Whatever the user copies/posts is outside Solus control; shared/public devices retain clipboard contents |
| Secret leakage through launch kit or assets | `assets/launch/launch-kit.json` contains only public copy, public links, alt text, and asset paths; no token, credential, or account identifier | Copy must stay free of personal/private information; owner reviews before posting |
| Unapproved social publishing | `tools/social_publish.mjs` is dry-run by default and makes no network request unless an exact publish confirmation and owner-supplied tokens are present; manual-only slots (school, GitHub, Shorts) are refused for API publishing; schedule mode additionally requires an enabled flag, a due UTC date, a non-manual slot, and an exact `PUBLISH <slot>` confirmation | A user with owner tokens and shell access can publish; token scope/rotation and platform API changes remain owner responsibilities |
| Workflow supply-chain / accidental post | `.github/workflows/social-publish.yml` has `contents: read` only, defaults `workflow_dispatch` to `publish=false`, uses the `social` environment, passes secrets only via env, and its optional schedule is disabled unless repository variables explicitly enable it | GitHub account/workflow security (MFA, branch protection, environment reviewers, secret scopes) is owner-managed; no tokens/accounts/posts exist here |
| Launch hub client-side injection | Launch copy and asset paths are rendered through the app’s escaping helper (`esc()`) / template text; no raw untrusted HTML is injected; all links are static/known (`https://adeniyisamire.github.io/Solus/`, platform composer URLs built from kit content) | A future edit that injects kit copy as raw HTML would weaken this; keep self-tests and site checks |

## Data boundaries

- **Leaves the device (analysis):** nothing. No analytics, no third-party fonts/scripts, no inference server.
- **Leaves the device (optional feedback):** only the text fields typed into the feedback form + page name + consent, sent to the same-origin `/api/reports` when the visitor presses “Send report”. No files, logs, or analysis results.
- **Stored on device:** result summaries in `localStorage` (7-day retention, deletable); demo signing key in IndexedDB; service-worker caches (31-file core + optional 4-file AI pack).
- **Stored on the beta server:** reports (default 90 days), audit log (365 days), admin user (scrypt hash + salt + username + last login timestamp), active session hashes + CSRF tokens (8 hours).
- **Never stored:** media contents, uploaded log contents, analysis results, private keys in source control, raw session tokens, IP addresses with reports.
- **Network requests:** same-origin static files, plus same-origin `/api/` only when feedback/admin features are used.

## Authorisation rules

- Only analyse logs you own or are explicitly authorised to inspect.
- Evaluation uses synthetic logs generated for this project; labelled SYNTHETIC DATA everywhere.
- Do not submit sensitive files, logs, personal data, or secrets through the feedback form; the form states this and requires a no-sensitive-data confirmation.
- No security testing against third-party systems or accounts.
- No offensive-security capability is included or planned.
- No compliance claims (SOC 2, ISO 27001, NIST, HIPAA, GDPR) are made.
- Hosting, code changes, account creation, email setup, and outreach happen only with the owner’s explicit approval and real authorization.

## Non-negotiable product rules enforced in code

1. No composite trust/authenticity/risk score field exists (`assets/js/report.js`, separation tests, dashboard cards).
2. Missing system data stays `null` and renders “No data for this system.”
3. Security engine never sets "confirmed"; only `setReviewStatus` triggered by a human click can.
4. Templates only; forbidden claims are rejected by `verifyExplanation`.
5. A planned feature is labelled PLANNED and never presented as working.
6. Feedback is text-only, optional, consent-gated, rate-limited, and never auto-attaches analysis data.
7. Admin routes require a valid session; mutations require a valid CSRF token; unauthenticated API calls return 401 while the passive session probe returns 200 `{ authenticated: false }`.

## Verified vs unverified (security posture)

- **Verified locally:** 107/107 server/security/staging checks in `tests/test_server.mjs` (real HTTP server + in-memory SQLite); 89/89 browser checks against `node server.mjs`, including stored-XSS escaping, CSRF/session flags, feedback submission, triage, audit, delete, sign-out, Share hub and sole-creator copy; 177/177 self-tests; 35/35 offline PWA checks (v7, 31-entry core); 10/10 social-publisher checks with mocked fetch (no network); archived trial software 470 ok / 0 failed and 66/66 synthetic reference checks.
- **Externally verified read-only (2026-12-22/23):** initial legacy Pages exposure and public GitHub metadata (public repo, then HEAD `b12c97b`, `protected: false`); after remediation: live Pages routes/assets return 200, `/sw.js` is `solus-offline-v7`, launch kit v1.1.0/cards/QR/carousel (incl. `instagram-05-features.jpg`) return 200, updated OG/Twitter/canonical tags and benefit-led sole-creator copy are present, old `instagram-05-limits.jpg` and old private paths return 404, and a live headless Chrome check of Home/About/Share showed 0 console errors (R21–R22). No social post was sent. Full details and hashes in `SECURITY_REVIEW.md`.
- **Unverified:** Mode B production TLS/reverse-proxy configuration and header behavior at a real host, WAF/CDN/firewall controls, load and soak testing, independent penetration test or code audit, multi-instance/distributed rate limiting, backup and restore drills, operational monitoring/alerting, real-device (iPhone/Android) install, assistive-technology accessibility testing, live social API publishing, actual GitHub MFA/branch-protection/ruleset/Actions/repo-visibility settings, and full git-history secret audit (owner login required). These are P4/owner items requiring separate approval and real infrastructure.
