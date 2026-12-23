# Solus security and release review

**Initially reviewed:** 2026-12-22 US local / 2026-12-23 UTC (read-only checks; no account sign-in).
**Updated:** 2026-12-23 UTC after the owner-authorized remediation deploy and launch-system addition.
**Scope:** public beta (`1.1.0-beta.1`), local repository and working tree, public GitHub repository/Pages state, and the new launch hub/publisher. This is a release-readiness review, not a penetration test, legal opinion, or guarantee.

## Bottom line (updated)

1. **The legacy root-upload Pages exposure was remediated.** The old workflow at `b12c97b` published the repository root and exposed older working files (older 13-page PDF, submission source/receipt, tests, trial packet, evidence, benchmark manifest, logs, README, screenshots). Commit **`4850401`** replaced it with the allowlisted `dist/`-only workflow (`.github/workflows/pages.yml`: run `node tests/run_tests.mjs`, stage `dist/`, upload only `dist/`). Pages run **`51226597352`** on `4850401` completed **success** at `2026-12-23T02:18:21Z`. Externally rechecked private paths now return **404** (list in §1); public beta paths return 200. The launch/social commit `639630e` was deployed by Pages run `51232130725` (success 2026-12-23T02:52:23Z) and re-verified (R22 in `evidence/receipts.md`).
2. **Repository history is still public, and owner-side GitHub protections were not changed.** The repo `adeniyisamire/Solus` is public; `main` was unprotected at the last public check. No MFA, branch-protection, ruleset, Actions-permission, or repo-visibility change was made (these need owner login). Anyone can still read/clone older commits that were already published; remediation removes them from the live Pages site, not from git history, caches, forks, or indexes.
3. **The deployed beta's publication path is allowlisted and verified.** GitHub Pages serves only the staged `dist/` (49 files, 39.91 MB at last staging): root public files, two data files, five public evidence JSONs, and `assets/**`. No secret, API key, private key, database, or `.env` file was found in tracked files, the working tree, or staged `dist/` (pattern scan; placeholder passphrases in docs only). Full git history was not forensically audited.
4. **The launch system is dry-run and owner-gated.** `#/share` only displays/copies copy; `tools/social_publish.mjs` makes no network request without an exact publish confirmation and owner tokens; `.github/workflows/social-publish.yml` defaults to `publish=false`, uses the `social` environment, and its optional schedule is disabled unless repository variables explicitly enable it. No tokens, social accounts, or developer apps exist in this workspace; no post has been sent.
5. **“No one can steal the code” cannot be guaranteed.** Browser apps deliver HTML, CSS, JavaScript, and the ONNX model to every visitor, and the repository is public. The practical controls below reduce accidental exposure and account compromise; they cannot make delivered client code uncopyable.

## 1. Legacy Pages exposure — initial finding and remediation

**Initial read-only check (2026-12-23T00:52:55Z, saved in `evidence/security_audit_live_2026-12-22.json`):** on the old root-upload deployment, these returned 200: `/` (old shell), `/submission/Solus_2027_Trailblazer_Skyline.pdf` (448,142 B, older 13-page build, SHA-256 `3c6876ff…`), `/submission/solus_submission.html` (68,390 B), `/submission/build_receipt.json`, `/tests/run_tests.mjs`, `/tools/analyze_trial.py`, `/trial/Solus_Trial_Facilitator_Packet.pdf` (940,985 B), `/evidence/receipts.md`, `/evidence/team_identity_and_registration.md`, `/evidence/claim_evidence_ledger.md`, `/benchmark_media/manifest.json`, `/data/logs_train.jsonl`, `/README.md`, `/package.json`, `/docs/screenshots/benchmarks.png`, `/tests/fixtures/sample_gradient.png`, `/sw.js` (old cache `solus-offline-v3`), `/manifest.webmanifest`. Benchmark images were never in the repo (manifest metadata only); `/server.mjs` and `/robots.txt` returned 404.

**Remediation (owner-authorized):** the corrected workflow was committed and pushed as `4850401` ("Deploy public beta via allowlisted dist-only GitHub Pages workflow"). GitHub Actions run `51226597352` completed success at 2026-12-23T02:18:21Z. The launch/social update (benefit-led sole-creator site edits, `#/share`, launch assets, publisher/workflow) was committed as `639630e`, deployed by Pages run `51232130725` (success 2026-12-23T02:52:23Z), and verified live.

**External verification after the fixed deploy (read-only HTTP):**

- Public paths returned **200**: `/`, `/index.html`, `/sw.js` (new cache `solus-offline-v7`), `/manifest.webmanifest`, `/assets/js/app.js`, `/data/registry.json`, `/evidence/log_benchmark.json`, plus launch assets `/assets/launch/launch-kit.json` (v1.1.0), `/assets/launch/social-card-1200x630.png`, `/assets/launch/qr-code.png`, carousel frames incl. `/assets/launch/instagram-05-features.jpg` (old `instagram-05-limits.jpg` returns 404), and updated OG/Twitter/canonical tags with benefit-led image alt text in the served HTML. A live headless Chrome check of Home/About/Share showed 0 console errors, 6 channels, 6 carousel frames, 11 loaded images, and sole-creator credit.
- Old private paths returned **404**: `/submission/Solus_2027_Trailblazer_Skyline.pdf`, `/tests/run_tests.mjs`, `/tools/stage_public.py`, `/trial/index.html`, `/docs/screenshots/home.png`, `/server.mjs`, `/README.md`, `/evidence/receipts.md`, `/evidence/security_audit_live_2026-12-22.json`, `/evidence/site_verification.json`, `/.github/workflows/pages.yml`.
- Pages serves the static site only: no `/api/` feedback/admin service; Feedback and Admin show the unavailable notice. The Pages response does not carry the full header suite; CSP is also enforced by the `<meta http-equiv>` tag in `index.html`, but HSTS/COOP/CORP require a host that supports custom headers (`_headers`) or the beta server.

**Residual risk:** copies, caches, forks, search-index entries, and clones of the previously public files may persist. Removing them from Pages does not recall them. Replacing the old live PDF with the allowlisted `dist/` means the live site no longer serves any submission PDF. The repository itself remains public unless the owner changes visibility.

## 2. GitHub repository and Actions state

- Repository: `adeniyisamire/Solus`; public; default branch `main`.
- At the initial check, `main` HEAD was `b12c97b` and public branch metadata reported `protected: false`; one legacy workflow run (`51148864508`) had succeeded. No branch-protection or Actions-permissions endpoint was readable without auth; MFA and account settings were not inspected.
- Now: `main` includes `4850401` and the launch/social commit `639630e` (plus docs/receipts follow-up); the Pages workflow deploys `dist/` only. Owner-side protections (MFA, branch protection/ruleset, Actions restrictions, repo visibility, key/token review) remain **owner actions**. No credentials were accessed or changed here.

## 3. Secret and staging review

- **Working-tree pattern scan (2026-12-23T00:52:56Z):** 111 text files scanned; no private-key blocks, GitHub/OpenAI/AWS/Google/Slack token patterns, or real credential assignments found. Only four documented placeholder passphrases appeared in `DEPLOY.md`, `QUICKSTART.md`, and `README.md` (`<long-unique-passphrase>`, `use-a-long-unique-passphrase-here`, `temp-verify-only-passphrase`).
- **Tracked files at the initial HEAD:** 125 tracked files; no suspicious `.env`, `var/`, `dist/`, `*.sqlite*`, keys, or credentials. New launch files add no secrets (publisher reads env vars; workflow references GitHub secrets; launch kit contains only public copy/links).
- **Staged `dist/` (current):** `tools/stage_public.py` stages an explicit allowlist. `tests/test_server.mjs` asserts private directories, `server.mjs`, tests, `server_test.json`, databases, and dotfiles are absent. A text scan of staged/public files for removed creator names or team framing found none in site/launch copy; the two public benchmark JSONs now say “not synthetic generation by Solus” instead of “by this team”, and the launch kit’s “club members” is an audience description, not a creator listing.
- **Secrets hygiene:** keep `SOLUS_ADMIN_PASSWORD` only in the one-time admin-create command, store no `.env` in git, use host secret storage, and never put admin credentials or social tokens in receipts, test scripts, or chat. Tests use an in-memory DB, temporary verification credentials, and mocked fetch only.

## 4. Security controls verified (local unless noted)

- **107/107** `tests/test_server.mjs`: scrypt admin hash, no default credentials, session cookie flags, token hashing, CSRF/Origin checks, validation, honeypot, rate limits, body caps, safe errors, audit redaction, retention purge, static allowlist, traversal/dotfile/private-path denial, security headers, staging allowlist.
- **89/89** `tests/verify_site.mjs` browser checks against `node server.mjs`: 13 desktop routes, 9 mobile routes, stored-XSS payload rendered literal and never executed, feedback → admin triage → audit → delete → sign-out, Share hub checks, sole-creator About/Home checks, screenshots refreshed.
- **177/177** self-tests (incl. 12 launch/sole-creator checks), **35/35** offline PWA checks (`solus-offline-v7`: 31-entry core cache + 4-file optional AI pack; `/api/` never intercepted; 35 cached responses after warm), and **10/10** `tests/test_social.mjs` node:test checks (kit validation, dry-run no-fetch, publish confirmation gates, OAuth1 header, LinkedIn/X/Instagram mocked publish, schedule gating, malformed-kit rejection).
- **Launch publisher/workflow:** workflow permissions are `contents: read` only; real publish requires `publish=true` + exact `confirm` + `social` environment approval + owner secrets. Manual slots (school, GitHub, Shorts) are refused for API publishing. Schedule runs exit without network access unless enabled, due today in UTC, non-manual, and exactly confirmed. Tokens are passed via env/secrets and not printed.
- **Headers in local beta and static configs:** CSP (`default-src 'self'`, `script-src 'self' 'wasm-unsafe-eval'`, `script-src-attr 'none'`, `frame-src 'none'`, `frame-ancestors 'none'` in headers), HSTS one year with `includeSubDomains`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` camera/microphone/geolocation/payment off, `X-Frame-Options: DENY`, COOP/CORP `same-origin` (beta server or `_headers` hosts; GitHub Pages only gets CSP via meta).

**Retained limits:** rate limits and sessions are in-process (single instance only); admin auth has no MFA at the application layer; no independent penetration test, load test, production-TLS test, or backup/restore drill exists; the admin inbox is suitable for a small invited beta, not sensitive data. GitHub Pages does not run the feedback/admin API.

## 5. Remaining practical controls (owner action, no guarantee)

1. **Enable MFA and review account security** on GitHub and any hosting/DNS/registrar/social accounts: authenticator/passkey or hardware key, strong unique passwords in a password manager, review active sessions, SSH/GPG keys, PATs, OAuth apps, and remove anything unrecognized.
2. **Decide repository visibility.** If the source must not be public, make the repository private and accept consequences for Pages/collaborators. This stops future cloning but does not erase existing clones, caches, or forks; old commits remain in history.
3. **Protect `main`:** enable a ruleset/branch protection requiring pull requests/reviews and passing checks; limit who can push; restrict Actions to the minimum required workflows/permissions; review Dependabot/secret-scanning alerts if available.
4. **Use least-privilege credentials and backups:** scoped tokens, separate operator accounts, no shared passwords, persistent-disk backups for Mode B, and a rollback path. Social API tokens should be least-privilege, stored only in GitHub secrets/env vars, and rotated if exposed; do not create them until the owner is ready to post.
5. **Accept the technical limit:** any visitor can download the HTML/CSS/JS/model their browser executes. Minification, obfuscation, CSP, and server-side checks raise casual effort only. Only withholding the code/model (for example a server-side API) would prevent client-side copying, which would change Solus's local-first privacy design and was not requested.

## 6. Verified, not verified, and next owner actions

| Item | State |
|---|---|
| Legacy root-upload Pages site served private working files | **Externally verified** 2026-12-22/23 (initial finding; snapshot in `evidence/security_audit_live_2026-12-22.json`) |
| Fixed `dist/`-only Pages workflow run success on `4850401` | **Externally verified** (run `51226597352`, 2026-12-23T02:18:21Z) |
| Old private URLs removed from Pages; beta + launch assets live | **Externally verified** 2026-12-23 (R21/R22) |
| Public repo history, MFA, branch-protection, Actions permissions, audit log | **Not verified / not changed** — requires owner login; do not assume secure |
| Local beta allowlist, server security tests, browser XSS/session flows, offline PWA, launch publisher tests | **Verified locally** (107/107, 89/89, 177/177, 35/35, 10/10, 470 trial `ok`, 66/66 reference checks) |
| Production Mode B TLS/proxy, WAF/CDN, load test, independent pen test, backup drill | **Not verified** — Mode B has no production host |
| Social tokens/accounts/posts | **None exist; not connected** — dry-run/mocked tests only |
| No secrets in tracked HEAD/working tree/staged site | **Verified by pattern scan** with the history-scan caveat |
| No one can copy the code/model | **Cannot be guaranteed** |

Next owner actions: (1) enable GitHub MFA, branch protection/ruleset, and review tokens/Actions; decide repo visibility; (2) treat previously exposed working files as already disclosed when assessing risk; (3) if the feedback inbox or full header suite is wanted, deploy Mode B with HTTPS, secrets, backups, and the `PRODUCTION_RUNBOOK.md` checklist; (4) when ready to post, set up official accounts/developer apps and tokens per `SOCIAL_LAUNCH_PLAYBOOK.md`, approve each post, and never share passwords/MFA codes/session cookies.
