# Outstanding information request — Solus final readiness

**As of:** 2026-12-23 UTC (deployment + launch pass; UTC receipts 2026-12-23 02:48–02:54).
**Purpose:** one-page list of what only the team/owner can provide or authorize. Items marked **P0** block final review or submission. Do not send passwords, API keys, private keys, or full identity documents in chat.

## P0 — needed now for submission review

### 1. Presidential AI Challenge submission packet — current version confirmed, rebuild decision open
**Team confirmation (2026-12-22):** “You have the current video and the submission packet already. They are outdated probably.” The workspace packet `submission/Solus_2027_Trailblazer_Skyline.pdf` (11 pages, 435,570 bytes, SHA-256 `9e1b19a4b588c434c832f6a2c276b3452f0cdb1e4a38ed1fe8b5fb39f7819852`) is treated as the **current packet**; no rebuild is authorized. Review: `PACKET_REVIEW_PROVISIONAL.md`.

Decision still open (optional, not required to submit):
- **A. Submit the frozen packet as-is (default, no action needed).** The team knowingly accepts that it is probably outdated: stale counts (`111/111` self-tests, `27/27` offline, 30 cached files), “no backend/cookie” static-only wording, “no public URL yet / NOT IMPLEMENTED” despite the live legacy site, and an instruction-like title-page video sentence. Frozen PDF/hash stay unchanged.
- **B. Explicitly authorize a rebuild** of the paper from `submission/solus_submission.html` (or upload a newer packet). Rebuilding overwrites the frozen PDF, changes its hash, and requires re-running 25 checks and updating receipts/docs; the review lists the issues to fix (title-page reminder wording, stale counts/deployment/backend claims, reference [13] pointing to the landing page).

Also confirm (needed before submission):
- [ ] Are intentional plain `[VERIFY]` limitation tags to remain? (Recommended yes, unless the underlying fact is actually verified.)
- [ ] Have all three team members read the complete packet and approved every claim, §6 role paragraph, and §10 acknowledgement?
- [ ] Did the team review `evidence/ai_assistance_log.md` against the official 100% original-content rule (content created after Aug 1, 2026) and accept the disclosed AI/TTS/live-capture assistance?

### 2. Submission video and link — current version confirmed, second-environment test open
Existing master: 42,205,476 bytes, 3:54.63, SHA-256 `2863f37282ea804916a70b805e1c4cfa2edd36adcd224b1c1be6c383a51fd4ab` (kept outside repo and **not** in `Downloads`). Existing public link: `https://sendvid.com/vhax9n3t`. **Team confirmed (2026-12-22)** the existing master/link are the current video; team noted it is probably outdated. Report: `VIDEO_VERIFICATION_PROVISIONAL.md`.

- [x] Current video/link confirmed by team (2026-12-22).
- [ ] Open `https://sendvid.com/vhax9n3t` in a **private window on a second computer/network** (different from this Windows machine), confirm it plays without login, and report date/device/browser/network/result. Only this machine and a fresh headless incognito profile were tested here. (The paper's title page carries the reminder; this is a rules-required check.)
- [ ] Confirm the team accepts the synthetic-TTS/live-capture disclosure and that content is original/team-created; back up the 1080p master outside `AppData\Local\Temp`.
- [ ] If the paper is rebuilt to describe the current beta, decide whether to keep this video (updating paper wording) or re-record for consistency (existing video matches the earlier frozen snapshot).

### 3. Deadline, registration, and eligibility (team/guardian only)
- [ ] **Contact `SI.Challenge@doe.gov` immediately** about the live deadline conflict: `si.gov` says registration through Dec 18, 2026; October guidebook says registration Dec 18 and submission Dec 23, 2026 5:00 pm ET; live ORISE timeline/FAQ say registration Dec 23 and submission **Dec 28, 2026 5:00 pm ET**. Ask which deadline controls and whether the team’s 2026-12-19 registration is accepted. Forward the written answer (without sensitive data).
- [ ] Provide confirmation that registration was accepted (confirmation email/receipt/team ID/portal screenshot with private info redacted).
- [ ] Confirm each eligibility item (details in `SUBMISSION_CHECKLIST.md`): grades/spellings/school; Team Leader age 21+, qualifying teacher/community-leader/NSF PI role and school/group wording; each student’s U.S. citizen/national/LPR status; no 2026 High School Regional Championship ineligibility; one team per student; adult/student consent forms signed and uploaded; registration details complete.
- [ ] Confirm the Team Leader will submit in the portal, select the High School Trailblazer Track, and save the confirmation.

### 4. Team details and statements
- [ ] Confirm exact spellings and grades: Samuel Adeniyi (Skyline High School, Grade 11), Ethan Birchenall (Skyline High School, Grade 12), Team Leader Kristie Bennett (Skyline High School).
- [ ] Confirm or correct the §6 role summaries and §10 acknowledgement (grounded wording was chosen 2026-12-19; no personal anecdotes were invented).
- [ ] Confirm the external facts/references were reviewed; note the FTC [1] page is valid but blocked automated requests from this machine via its WAF; reference [13] is the landing page.

## P1 — deployment, security, and email decisions

### 5. Deployment and remaining hosting decisions
- [x] **Done (owner-authorized):** the legacy root-upload Pages exposure was replaced by the allowlisted `dist/`-only workflow (commit `4850401`, run `51226597352` succeeded 2026-12-23T02:18:21Z). The current beta is **live** at <https://adeniyisamire.github.io/Solus/>, and old private URLs were externally verified 404. The launch/sole-creator commit `639630e` (Pages run `51232130725`, success 2026-12-23T02:52:23Z) and `#/share` hub were verified live (R21–R22).
- [ ] Remaining: decide whether to deploy Mode B (`server.mjs` feedback/admin) and/or a custom domain; choose host/domain/operator if so. GitHub Pages is static-only (no `/api/`, limited headers). The repository history is still public; decide repo visibility and enable MFA/branch protection/ruleset/Actions limits (do not send secrets).
- [ ] The static beta is already live; if a different host/domain or a timed redeploy is still wanted (earlier request mentioned “December 25, 2026 at 03:14”), confirm timezone and details. No scheduled job exists.
- [ ] GitHub owner actions (do **not** send secrets): enable MFA, review sessions/keys/tokens, enable branch protection/ruleset on `main`, restrict Actions, and decide repo visibility. Report what was done; do not paste recovery codes or tokens.
- [ ] Optional: test install/offline on a real iPhone/iPad and Android phone and share device/OS/date results; an assistive-technology review is also still open.

### 6. Solus email address
- [ ] Choose a team-owned domain (not government-looking/confusable), mail provider/plan (e.g., Google Workspace, Microsoft 365, Zoho, Proton — compare current pricing), and budget; purchase/registration and account creation require owner action and approval.
- [ ] Confirm who monitors `hello@<domain>` and the public operator/contact wording.
- [ ] Authorize DNS setup (SPF/DKIM/DMARC) after the domain/mailbox exist. Full plan, signature, and security baseline: `EMAIL_SETUP.md`.
- [ ] If any public launch announcement is wanted, define **opt-in** recipients and an approved channel/message; no USA-wide mass email, purchased list, or unsolicited campaign exists or will be sent without compliant infrastructure and consent.

### 7. Social-media connection and launch
- [x] **Built and verified:** `#/share` launch hub (six channels, UTM links, QR/cards/carousel, copy/native share, no auto-post), `assets/launch/launch-kit.json` (v1.1.0, benefit-led copy, sole creator **Samuel Adeniyi**, internal caveat), `tools/social_publish.mjs` (dry-run default; X/LinkedIn/Instagram APIs; manual-only slots refused), `.github/workflows/social-publish.yml` (default `publish=false`, `social` environment, optional schedule off unless repo variables enable it). 10/10 social tests pass with mocked fetch; **nothing has been posted or scheduled**, and no account/token/app exists.
- [ ] **Posting order:** complete and confirm the competition submission first; only then post.
- [ ] Read `SOCIAL_LAUNCH_PLAYBOOK.md` (live beta and legacy remediation prerequisites are now satisfied). Choose the official **Samuel Adeniyi** accounts (plus an adult/school-staff reviewer for the school/club note), and either post manually from `#/share` (recommended) or create owner-controlled developer apps/tokens for API posting. Do not send passwords, session cookies, recovery codes, or private keys in chat.
- [ ] For API posting: store `X_*`, `LINKEDIN_ACCESS_TOKEN`/`LINKEDIN_AUTHOR_URN`, `INSTAGRAM_USER_ID`/`META_ACCESS_TOKEN` only in GitHub secrets/env vars, configure the `social` environment, dry-run first, and explicitly confirm each `PUBLISH <slot>`.
- [ ] Confirm opt-in audiences and no-spam / no-endorsement wording (no unsolicited mass DMs/emails; no DOE/ORISE/school endorsement implication; sole creator credit only).

## P2 — optional information / later validation

- [ ] Decide whether to run a revised real-world validation study (larger balanced licensed media set; authorized real logs) or a new Skyline trial with a current post-AI kit and approvals. The planned 2026-12-21 trial was **not run**; its pre-AI kit is archived and must not collect new data unchanged.
- [ ] Decide whether to extend the first-pass prior-art search with a librarian-assisted review (not required for submission; do not remove the “not systematic/no priority” disclosure).
- [ ] Share any institutional/school constraints on public project names, logos, or email (no school logos were used; the frozen competition paper lists the submission team/school, while the public site and launch copy credit only Samuel Adeniyi as sole creator).

## What is already done and does not need user input

- Local beta code/UI/accessibility/error handling/offline/AI/PWA/server/security tests (177/177, 107/107, 35/35, 89/89), social publisher tests 10/10, trial software tests (470 ok, 66/66); staged `dist/` (49 files, 39.91 MB); live static beta on GitHub Pages with old private paths verified 404; sole-creator public site + `#/share` launch hub + launch assets; dry-run publisher and owner-gated workflow; updated documentation; team-confirmed current packet/video reviews (outdated-content warnings remain); security review; production runbook; email plan; social launch playbook; evidence receipts; fresh ZIP archives with external SHA-256 hashes (`Solus_SHA256SUMS.txt`).
- Nothing below requires fabrication or guesswork: where the record lacks proof (registration acceptance, eligibility, physical-device install, real trial, Mode B production deployment, actual social posting), the documents say so plainly.
