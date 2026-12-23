# Solus security and release review

**Reviewed:** 2026-12-22 US local / 2026-12-23 UTC (read-only checks; no account sign-in, no remote changes, no deployment).
**Scope:** current local public beta (`1.1.0-beta.1`), local repository and working tree, public GitHub repository metadata, and the already-live legacy GitHub Pages site. This is a release-readiness review, not a penetration test, legal opinion, or guarantee.

## Bottom line

1. **A legacy pre-beta site is already public and is exposing working files.** <https://adeniyisamire.github.io/Solus/> is live from public repo `adeniyisamire/Solus` at commit `b12c97b`. Its old workflow publishes the repository root, so the old 13-page paper, submission source, tests, trial packet, evidence files, benchmark manifest, training logs, screenshots, and team record are publicly reachable. This is **not** the local `1.1.0-beta.1` build.
2. **The GitHub repository is public, `main` is not protected, and the remote workflow still uploads the repo root.** The corrected `dist/`-only workflow and staging script exist only locally and are uncommitted/unpushed.
3. **The current local beta's own publication path is allowlisted and locally verified**, but it has not been deployed. No secret, API key, private key, database, or `.env` file was found in the tracked HEAD files or current working tree (placeholder passphrases in docs only). Full git history was not forensically audited.
4. **“No one can steal the code” cannot be guaranteed.** Browser apps deliver HTML, CSS, JavaScript, and the ONNX model to every visitor, and this repository plus the legacy Pages site are already public. The practical controls below reduce accidental exposure and account compromise; they cannot make delivered client code uncopyable.

## 1. Live legacy GitHub Pages exposure (high priority)

Read-only HTTP checks on 2026-12-23T00:52:55Z confirmed the site is reachable without authentication. Selected results:

| URL on `https://adeniyisamire.github.io/Solus` | Status | Size | SHA-256 / note |
|---|---|---:|---|
| `/` | 200 | 4,569 B | `2d7fdbe4…`; title “Solus — Evidence, not assurances.”; old shell |
| `/submission/Solus_2027_Trailblazer_Skyline.pdf` | 200 | 448,142 B | `3c6876ff684e7e9cc4127975fdc808dffe2597ebcef57aad42b5bc663d97e6a5`; older 13-page build, **not** local frozen 11-page PDF `9e1b19a4…` |
| `/submission/solus_submission.html` | 200 | 68,390 B | `8a5b5288…`; older editable source (local frozen source is 66,131 B, `eb1f6ca7…`) |
| `/submission/build_receipt.json` | 200 | 10,227 B | old build receipt |
| `/tests/run_tests.mjs` | 200 | 26,232 B | test source |
| `/tools/analyze_trial.py` | 200 | 39,262 B | trial analyzer |
| `/trial/Solus_Trial_Facilitator_Packet.pdf` | 200 | 940,985 B | archived trial packet |
| `/evidence/receipts.md` | 200 | 31,952 B | older receipts |
| `/evidence/team_identity_and_registration.md` | 200 | 4,407 B | team/grade/registration record |
| `/evidence/claim_evidence_ledger.md` | 200 | 15,978 B | older ledger |
| `/benchmark_media/manifest.json` | 200 | 47,177 B | benchmark URLs/labels/hashes |
| `/data/logs_train.jsonl` | 200 | 124,230 B | synthetic training logs |
| `/README.md` | 200 | 23,662 B | older README |
| `/package.json` | 200 | 288 B | older package metadata |
| `/docs/screenshots/benchmarks.png` | 200 | 417,599 B | screenshot |
| `/tests/fixtures/sample_gradient.png` | 200 | 755,877 B | test fixture |
| `/sw.js` | 200 | 3,167 B | old cache `solus-offline-v3` |
| `/manifest.webmanifest` | 200 | 1,408 B | web manifest |
| `/server.mjs`, `/robots.txt` | 404 | — | not present at that commit |

The legacy home response carried HSTS and a meta CSP, but not the full header suite now configured locally. No `/api/` feedback/admin service exists on GitHub Pages; feedback/admin are unavailable there.

**Why this happened:** the remote `.github/workflows/pages.yml` at `b12c97b` uploads `path: .` (repository root). The corrected local workflow (run tests, stage allowlist, upload `dist` only) is not on `main` yet. The live legacy PDF (13 pages) is not the frozen local 11-page submission PDF.

**Risk:** exposure of working material, older submission artifacts, tests/tools, and team-record details; confusion about which PDF/site is current; public copying of code and content. Benchmark images are not in the repo (`benchmark_media/manifest.json` holds metadata only), and `/server.mjs` is not reachable on Pages. Removing or replacing the Pages deployment does not recall copies already downloaded, cached, or indexed, and the repository itself remains public unless its visibility changes.

## 2. GitHub repository and Actions state (public metadata only, no login)

Checked via unauthenticated GitHub REST API at 2026-12-23T00:52Z:

- Repository: `adeniyisamire/Solus`; `private: false`, `visibility: public`, default branch `main`; `pushed_at` `2026-12-22T19:26:36Z`.
- `main` HEAD: `b12c97baaf50aee8683658e4e8b575754d99cb43` (`b12c97b`); public branch metadata reports **`protected: false`**.
- Actions runs: one run listed, `Deploy Solus to GitHub Pages` id `51148864508`, event `push`, completed `success` at `2026-12-22T19:33:41Z` on `b12c97b`.
- Branch-protection and Actions-permissions endpoints returned **401 Requires authentication**; those settings and MFA were not inspected. No GitHub account, token, or setting was accessed or changed.
- Local git: branch `main`, tracking `origin/main`, 85 changed/untracked entries at the time of this review; no commits, pushes, or workflow dispatches were made.

**Interpretation:** anyone can currently read and clone the entire repository history that has been pushed, including the older paper, tests, tools, and evidence. Because `main` is unprotected, any collaborator with write access could push directly to production Pages. Because Actions permissions were not readable, workflow scope should be reviewed by the owner.

## 3. Local secret and staging review

- **Working tree scan (2026-12-23T00:52:56Z):** 111 text files scanned across source, docs, tests, scripts, configs, and data; no private-key blocks, GitHub/OpenAI/AWS/Google/Slack token patterns, or real credential assignments were found. The only assignment-pattern hits were four documented placeholder passphrases in `DEPLOY.md`, `QUICKSTART.md`, and `README.md` (`<long-unique-passphrase>`, `use-a-long-unique-passphrase-here`, `temp-verify-only-passphrase`). They are examples, not live credentials.
- **Tracked files at HEAD:** 125 tracked files; no suspicious tracked names matching `.env`, `var/`, `dist/`, `*.sqlite*`, secret/credential/private material, or `*.pem`/`*.key`.
- **Limits of this scan:** it was pattern-based over current working-tree text files and tracked HEAD files, not a full forensic scan of every git object/history or of binary blobs. Rotate any real credential that was ever committed or shared; do not rely on a pattern scan as proof of a clean history.
- **Current beta publication path:** `tools/stage_public.py` stages an explicit allowlist (37 files, 38.20 MB at the last staging): root public files incl. `_headers`/`robots.txt`, two data files, five public evidence JSONs, and `assets/**`. `tests/test_server.mjs` asserts that private directories, `server.mjs`, tests, `server_test.json`, databases, and dotfiles are absent. `server.mjs` serves the same allowlist and returns 404 for private/traversal paths (107/107 server checks; 80/80 browser checks).
- **Secrets hygiene on a future host:** keep `SOLUS_ADMIN_PASSWORD` only in the one-time admin-create command, store no `.env` in git, use host secret storage, and do not put admin credentials in receipts or test scripts. The tests use an in-memory DB and temporary verification credentials only.

## 4. Current local security controls already verified

These are local results, not production verification:

- **107/107** `tests/test_server.mjs` checks: scrypt admin hash, no default credentials, session cookie flags, token hashing, CSRF/Origin checks, validation, honeypot, rate limits, body caps, safe errors, audit redaction, retention purge, static allowlist, traversal/dotfile/private-path denial, security headers, and staging allowlist.
- **80/80** `tests/verify_site.mjs` browser checks against `node server.mjs`: stored-XSS payload rendered as literal text and never executed, feedback submission + reference, admin sign-in, triage update, audit table, delete, and sign-out.
- **165/165** self-tests, **35/35** offline PWA checks (27-entry core cache + 4-file optional AI pack; `/api/` never intercepted), including CSP/config alignment.
- **Headers in local beta and future static configs:** CSP (`default-src 'self'`, `script-src 'self' 'wasm-unsafe-eval'`, `script-src-attr 'none'`, `frame-src 'none'`, `frame-ancestors 'none'` in headers), HSTS one year with `includeSubDomains`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` camera/microphone/geolocation/payment off, `X-Frame-Options: DENY`, COOP/CORP `same-origin`. GitHub Pages cannot set the full custom header set; Netlify/Vercel/Cloudflare configs or `server.mjs` can.

Subtle limits retained: rate limits and sessions are in-process (single instance only); admin auth has no MFA at the application layer; no independent penetration test, load test, production TLS test, or backup/restore drill has been performed; the admin inbox is suitable for a small invited beta, not sensitive data.

## 5. Practical code-protection controls (no guarantee)

Ordered by risk reduction, all requiring **owner approval and account access**:

1. **Enable MFA and review account security** on GitHub and any hosting/DNS/registrar account: authenticator/passkey or hardware key, strong unique passwords in a password manager, review active sessions, SSH/GPG keys, PATs, and OAuth apps, and remove anything unrecognized.
2. **Decide repository visibility.** If the source must not be public, change the repository to private and accept the consequences for GitHub Pages (availability depends on plan/configuration) and collaborators. This stops future public cloning but does not erase existing clones, caches, or forks.
3. **Replace the legacy Pages deployment with a `dist/`-only deployment** after review: merge/authorize the corrected workflow or deploy `dist/` through Netlify/Vercel/Cloudflare Pages (preferred for the full header suite). After it goes live, verify that every old private URL now returns 404/410 and that `/` serves `1.1.0-beta.1` (not the old v3 service worker or old 13-page PDF).
4. **Protect `main`:** enable a ruleset/branch protection requiring pull requests/reviews and passing status checks; limit who can push to `main`; restrict Actions to the minimum required workflows/permissions; review Dependabot/secret-scanning alerts if available.
5. **Keep secrets out of the repo/client:** `.env*`, keys, `var/`, databases are gitignored; no admin credential belongs in docs, tickets, screenshots, or source. If any credential was ever pushed, rotate it now and purge it from history only with owner approval.
6. **Use least-privilege hosting credentials and backups:** scoped deploy tokens, separate operator accounts, no shared passwords, persistent-disk backups for Mode B, and a rollback path.
7. **Accept the technical limit:** any visitor can download the HTML/CSS/JS/model that their browser executes. Minification, obfuscation, CSP, and server-side checks raise casual effort only; they do not prevent copying. Only withholding the code/model (for example, a server-side API) would prevent client-side copying, which would change Solus's local-first privacy design and was not requested.

Do not make any GitHub, hosting, account, DNS, or email change without explicit authorization. Step-by-step operator procedures are in `PRODUCTION_RUNBOOK.md`.

## 6. Verified, not verified, and next owner actions

| Item | State |
|---|---|
| Legacy Pages live and serving private working files | **Externally verified** 2026-12-22/23 (read-only HTTP) |
| Public GitHub repo, HEAD, unprotected `main`, one successful legacy workflow run | **Externally verified** via unauthenticated API |
| MFA, tokens, branch-protection settings, Actions permissions, audit log | **Not verified** — requires owner login; do not assume secure |
| Local beta allowlist, server security tests, browser XSS/session flows, staging | **Verified locally** (107/107, 80/80, 165/165, 35/35) |
| Production TLS/proxy, WAF/CDN, load test, independent pen test, backup drill | **Not verified** — no production host exists |
| No secrets in current tracked HEAD/working tree | **Verified by pattern scan** with the history-scan caveat above |
| No one can copy the code/model | **Cannot be guaranteed** |

Owner actions, in order: (1) confirm this finding and authorize remediation; (2) secure GitHub account/MFA and decide repo visibility; (3) replace the legacy Pages site with the staged `dist/` beta or take the legacy site offline; (4) verify old URLs/paths are gone; (5) deploy only with chosen host/domain/TLS and run the `PRODUCTION_RUNBOOK.md` checklist; (6) treat any previously exposed information as already disclosed when assessing risk.
