# Solus — Final submission-readiness task tracker

**As of:** 2026-12-22 US local / 2026-12-23 UTC (final receipts 2026-12-23 01:02–01:03 UTC)
**Scope:** Final Presidential SI Challenge submission-readiness pass, plus separate deployment/security/email/social-media planning requested earlier.
**Rule:** Locally resolvable work is done here; nothing is pushed, published, deployed, purchased, emailed, posted, or sent without separate explicit approval and real account access.

## Critical facts found in this pass

1. **A legacy Solus site is already public** at <https://adeniyisamire.github.io/Solus/> (GitHub Pages, repository `adeniyisamire/Solus`, commit `b12c97b`). It is the **pre-beta** build, not the local `1.1.0-beta.1` beta. Its old workflow uploaded the repository root, so URLs such as `/submission/Solus_2027_Trailblazer_Skyline.pdf` (older 13-page build), `/tests/run_tests.mjs`, `/trial/Solus_Trial_Facilitator_Packet.pdf`, `/evidence/...`, logs, and `/benchmark_media/manifest.json` are public. Repository `main` is unprotected and public. See `SECURITY_REVIEW.md` and `evidence/security_audit_live_2026-12-22.json`. The current beta is **not deployed**.
2. **Official deadlines conflict as of 2026-12-22:** `si.gov` says registration open through December 18, 2026; the October 2026 guidebook says registration December 18 and project submission **December 23, 2026, 5:00 pm ET** (2:00 pm PT); live ORISE timeline/FAQ say registration December 23 and project submission **December 28, 2026, 5:00 pm ET**. Treat **December 23, 2026, 5:00 pm ET** as the earliest stated project deadline for planning; contact `SI.Challenge@doe.gov` immediately to confirm which date controls and whether the team-reported 2026-12-19 registration is accepted. The frozen paper accurately cites the guidebook's December 23 date. See `evidence/official_rules_check_2026-12-22.md` and `SUBMISSION_CHECKLIST.md`.
3. **Packet and video — team-confirmed current versions, probably outdated:** on 2026-12-22 the team stated: “You have the current video and the submission packet already. They are outdated probably.” The frozen 11-page PDF (`9e1b19a4…819852`) and the existing master/Sendvid video (`https://sendvid.com/vhax9n3t`) are treated as the current versions. **No rebuild was authorized.** Reviews are complete with warnings: `PACKET_REVIEW_PROVISIONAL.md` (stale pre-beta counts/no-public-URL wording, instruction-like title-page sentence, reference [13] landing page) and `VIDEO_VERIFICATION_PROVISIONAL.md` (artifact checks pass; second-computer/private-window test, authorship/disclosure acceptance, and master backup still open). Registration acceptance, eligibility/consent, and team sign-off on grades/spellings/§6/§10 remain unconfirmed.
4. **No host/domain/TLS/email/social infrastructure or credentials exist in this workspace.** No Solus mailbox, domain, scheduled deploy, social-media account connection, or USA-wide campaign exists. No technical measure can guarantee that browser-delivered code/model cannot be copied. Social-media options and prerequisites are in `SOCIAL_LAUNCH_PLAYBOOK.md`.

## Legend

- `[x]` done and locally verified in this pass (evidence cited)
- `[~]` partially done / confirmed but with an open follow-up
- `[ ]` locally resolvable and still to do, or needs user/auth action (section context)
- `USER` needs information, decision, or confirmation from the team
- `AUTH` needs explicit approval and/or real infrastructure/account access
- `BLOCKED` cannot be completed truthfully before submission

## A. Completed before this pass (retained, locally verified)

- [x] Public-beta P0–P3 build: 12 routes (Home, Dashboard, How it works, Console, Verify, Benchmarks, Privacy, Limits, About, Download, Feedback, Admin); on-device AI plus separate checklist; Trust Card; log rules; evidence-bound explanations; offline PWA with lazy 4-file AI pack.
- [x] Local suites rerun in final gate: 165/165 self-tests; 107/107 server/security/staging; 35/35 offline PWA; 80/80 site checks against `node server.mjs`; archived trial software test 470 `ok` / 0 failed and 66/66 synthetic reference checks.
- [x] Frozen competition PDF: `submission/Solus_2027_Trailblazer_Skyline.pdf`, 11 pages, 435,570 bytes, 25/25 mechanical checks, 0 placeholders, 17 references. **Do not overwrite without explicit approval.** SHA-256 `9e1b19a4b588c434c832f6a2c276b3452f0cdb1e4a38ed1fe8b5fb39f7819852`.
- [x] Master video kept outside repo: 234.63 s, 42,205,476 bytes, 1920×1080; actual SHA-256 `2863f37282ea804916a70b805e1c4cfa2edd36adcd224b1c1be6c383a51fd4ab` (docs typo corrected in final pass; file unchanged).
- [x] Prior local docs for beta security/data boundary/threat model/status/receipts; archived unrun pre-AI trial kit.
- [x] Local allowlist staging (`tools/stage_public.py`) and static/server configs that publish only `dist/`; these are correct for the next deploy but are **not yet on GitHub `main`**.

## B. Completed in this final-readiness pass

- [x] Fixed punctuation corruption (`?` where dashes/arrows were intended) in `evidence/status_table.md` and `evidence/receipts.md` R18.
- [x] Official rules/eligibility/deadline re-check with dated evidence file: `evidence/official_rules_check_2026-12-22.md`.
- [x] Packet review completed: every page read/rendered, team/role/§6/§10/claims/required sections checked against implementation and live site; team confirmation of current packet recorded 2026-12-22; `PACKET_REVIEW_PROVISIONAL.md`.
- [x] Video review completed: master metadata, clean decode, public link, no-login page, fresh incognito profile, stream metadata, 10-frame contact sheet, disclosure checks; team confirmation of current master/link recorded 2026-12-22; `VIDEO_VERIFICATION_PROVISIONAL.md`.
- [x] Security/release review: live legacy Pages exposure, GitHub public repo/branch/action state, local secret scan, headers/config check, code-copy limits, practical mitigations: `SECURITY_REVIEW.md`; sanitized audit data in `evidence/security_audit_*.json`.
- [x] Production runbook: static vs beta-server production config, env vars, DNS/TLS/HTTPS checklist, security-header checklist, verification/monitoring, SQLite backup/restore, rollback: `PRODUCTION_RUNBOOK.md`.
- [x] Email setup plan: domain/mailbox recommendation, DNS (SPF/DKIM/DMARC) plan, MFA/account security, signatures, no-send boundary: `EMAIL_SETUP.md`.
- [x] Social-media launch answer: what can/cannot be connected, prerequisites, channels, copy-paste drafts, safety boundaries: `SOCIAL_LAUNCH_PLAYBOOK.md` (nothing connected or posted).
- [x] Final docs: `FINAL_COMPLETION_REPORT.md`, `SUBMISSION_CHECKLIST.md`, `OUTSTANDING_INFORMATION_REQUEST.md`; updated README/QUICKSTART/DEPLOY/status_table/receipts/claim_evidence_ledger/team_identity/ai_assistance_log/data_boundary/threat_model and submission README/TODO/rubric_trace/reviews.
- [x] Final verification rerun after the last code change (`tools/stage_public.py` read-only folder fix): 165/165, 107/107, 35/35, 80/80, 470 `ok` / 0 failed (trial software), 66/66, 0 failures; registry rebuilt (30 entries, `generatedAt` 2026-12-23T01:03:31Z); `dist/` restaged (37 public files, 38.20 MB, allowlist only, hashes match); no private files/secrets in `dist/`.
- [x] Frozen artifacts reconfirmed unchanged (PDF `9e1b19a4…`, HTML `eb1f6ca7…`; master video actual hash recorded/corrected, size and write time unchanged); no submission file or video rebuilt.
- [x] Final tree archived: `C:\Users\Adeni\Downloads\Solus_Full_Project.zip` and `Solus_Website.zip` rebuilt, `zipfile.testzip()` clean; SHA-256 recorded outside the archives in `C:\Users\Adeni\Downloads\Solus_SHA256SUMS.txt` and in the final response.

## C. Needs user information or confirmation (`USER`)

- [~] **Packet rebuild decision (optional):** current frozen packet confirmed 2026-12-22 (“outdated probably”). No rebuild authorized; default is submit frozen PDF as-is and accept its stale counts/no-public-URL wording. Explicitly authorize a rebuild if you want those fixed (overwrites PDF, changes hash, re-runs 25 checks, updates docs).
- [~] **Video follow-ups:** current master/link confirmed 2026-12-22. Still open: second computer/network private-window test, disclosure/authorship acceptance, backing up the 1080p master outside `AppData\Local\Temp`, and deciding whether a paper rebuild would also need a re-record.
- [ ] **Registration, eligibility, and deadline:** contact `SI.Challenge@doe.gov` immediately and keep the reply; provide registration confirmation/receipt/team ID; confirm team leader meets age/professional/consent-form rules; confirm students' U.S. citizenship/national/LPR status, grade eligibility, no 2026 championship ineligibility, one team per student; confirm consent forms signed/uploaded. Plan to earliest stated deadline Dec 23, 2026 5:00 pm ET / 2:00 pm PT until confirmed.
- [ ] **Team details and sign-off:** confirm spellings (`Samuel Adeniyi`, `Ethan Birchenall`, `Kristie Bennett`), grades (11 and 12), school/leader wording; read/approve §6 roles and §10 acknowledgement; confirm whether the five `[VERIFY]` tags stay; do a human read-through of all 11 pages.
- [ ] **Original-content/AI review:** team reviews AI-assisted code/tests/benchmark harness/evidence/site/copy/video/paper against the 100% original-content rule and p. 8 of the guidebook; accepts disclosures in §10 and `evidence/ai_assistance_log.md`.
- [ ] **Legacy remediation / deployment decision:** authorize taking down or replacing the legacy Pages exposure; approve or decline pushing the new `dist`-only workflow and deploying the current beta; choose host/domain/operator; decide Mode B (`server.mjs` feedback/admin) vs static Mode A; confirm timezone for the earlier “Dec 25, 2026 03:14” deploy request (no schedule exists).
- [ ] **GitHub account actions (never share secrets):** enable MFA, review sessions/keys/tokens, enable branch protection/ruleset for `main`, restrict Actions, decide repo visibility (public source vs Pages availability), rotate weak/reused credentials. No credentials were accessed or changed here.
- [ ] **Email decision:** approve a team-owned non-government-looking domain/mailbox (e.g., `hello@<domain>`), provider/plan/budget, and who monitors it; authorize DNS SPF/DKIM/DMARC after creation. No mailbox exists.
- [ ] **Social launch decision:** read `SOCIAL_LAUNCH_PLAYBOOK.md`; choose official team/school accounts, adult/school-staff reviewer, and manual posting (recommended) vs official API/scheduler with least-privilege tokens; confirm opt-in, no-spam, no-endorsement copy after the live beta is verified. No account is connected or authorized.

## D. Needs external authorization / infrastructure (`AUTH`)

- [ ] Commit/push current local changes to GitHub (all changes remain uncommitted/unpushed; remote HEAD `b12c97b`). A push would trigger the Pages workflow on `main`; only do this with explicit approval after verifying the new `dist`-only workflow.
- [ ] Remediate the legacy GitHub Pages exposure / repository visibility (owner login required); verify old private URLs return 404.
- [ ] Deploy `dist/` to an HTTPS host and verify live headers, routes, PWA/offline, mobile, and old private paths gone. DNS/TLS/domain require owner access.
- [ ] Deploy `server.mjs` only if feedback inbox is wanted: Node 22.5+ host, persistent disk, HTTPS reverse proxy, env secrets, backups, monitoring, operator contact.
- [ ] Create the Solus mailbox, configure DNS records (SPF/DKIM/DMARC), send test messages, enable MFA.
- [ ] Connect any official social account/API or scheduler only through owner-authorized least-privilege access; explicit approval per post; never share passwords/2FA.
- [ ] Run real iPhone/iPad and Android install/offline tests and an assistive-technology accessibility review.
- [ ] Independent security review/penetration test, load/soak test, and backup/restore drill.
- [ ] Revised real-world validation study (System A on larger balanced licensed data; System C on authorized real logs) and any new Skyline trial with a current kit and approvals.

## E. Cannot be completed before submission / honest limitations (`BLOCKED`)

- [ ] Guarantee that no one can copy the client HTML/CSS/JS/model or the already-public repository history; browser code/model is delivered by design, and the repo/Pages history is already public.
- [ ] Claim government approval, endorsement, “official” status, or school endorsement; no such approval exists.
- [ ] Claim real-world accuracy, real-user trial results, or a validated deepfake detector. System A remains BUILT NOT VALIDATED (n=80 caveats); System C is synthetic-only; trial never ran.
- [ ] Native `.ipa` or Android APK; no macOS/Xcode or Android toolchain/device evidence exists.
- [ ] Full `1.1.0-beta.1` deployment by 2026-12-25 03:14 unless the team supplies a host/domain/infrastructure, authorizes the push/deploy, and someone verifies it live. No timed job exists.
- [ ] USA-wide mass email, unsolicited DMs, or a broad campaign from a non-existent mailbox/account; not sent, not scheduled, and would require consent/anti-spam compliance and official accounts.
- [ ] A verified live website URL for social promotion until the legacy site is remediated and the current beta is deployed (do not promote the legacy site).

## F. Final verification gate — completed 2026-12-23 UTC 01:02–01:03

- [x] `node tests/run_tests.mjs` → **165/165** (`ranAt` 2026-12-23T01:02:38.545Z; `evidence/test_receipt.json`)
- [x] `node tests/test_server.mjs` → **107/107** (`ranAt` 2026-12-23T01:02:41.383Z; `evidence/server_test.json`)
- [x] `node tests/test_pwa.mjs` → **35/35** (`ranAt` 2026-12-23T01:02:51.011Z; `evidence/pwa_offline_test.json`)
- [x] `node tests/verify_site.mjs` against local beta server (temp DB/admin on 127.0.0.1:18080, cleaned up; port free) → **80/80** (`ranAt` 2026-12-23T01:03:16.997Z; `evidence/site_verification.json`; `docs/screenshots/` refreshed)
- [x] `node tests/test_trial.mjs` → **470 ok / 0 failed** (synthetic sessions only; exit 0)
- [x] `node trial/case_reference_checks.mjs` → **66/66** (archived baseline; stored JSON `checkedAt` 2026-12-22T22:12:33.113Z)
- [x] `python tools/build_registry.py` → 30 entries, `generatedAt` 2026-12-23T01:03:31Z; `python tools/stage_public.py` → 37 files, 38.20 MB, allowlist only, source/dist hashes match; two consecutive runs clean after Windows/OneDrive read-only fix; no private files/secrets in `dist/`
- [x] ZIPs rebuilt from final tree, `zipfile.testzip()` clean; SHA-256 recorded outside the archives in `C:\Users\Adeni\Downloads\Solus_SHA256SUMS.txt`, and sizes/entry counts in `C:\Users\Adeni\Downloads\Solus_ARCHIVE_INFO.txt` (also in the final handoff)
- [x] Frozen PDF/HTML hashes unchanged (`9e1b19a4…819852`, `eb1f6ca7…c39a1`); master video actual hash `2863f37282ea804916a70b805e1c4cfa2edd36adcd224b1c1be6c383a51fd4ab` reconfirmed (transcription typo corrected in docs; file unchanged)
