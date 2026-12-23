# Presidential SI Challenge — submission checklist

**Prepared:** 2026-12-22 US local / 2026-12-23 UTC.
**Status:** **NOT SUBMITTED.** The assistant has not logged into the registration portal, uploaded anything, or contacted Challenge staff. The registration portal is `https://wdts.orau.gov/sichallenge/Account/Login` (Team Leader submits). The Challenge contact published on official pages is `SI.Challenge@doe.gov`.

This checklist is a practical reading of public official pages and the October 2026 guidebook, not legal advice or an eligibility determination. Sources and exact quotes are in `evidence/official_rules_check_2026-12-22.md`.

## 1. Urgent first action — confirm the deadline and registration

The live official sources conflict:

| Source | Registration | Submission |
|---|---|---|
| `si.gov` initiative page | “open through December 18, 2026” | not stated |
| October 2026 guidebook (paper’s citation) | December 18, 2026, 5:00 pm ET | **December 23, 2026, 5:00 pm ET / 2:00 pm PT** |
| ORISE Important Dates + FAQ (live 2026-12-22) | December 23, 2026, 5:00 pm ET | **December 28, 2026, 5:00 pm ET / 2:00 pm PT** |

- [ ] **Email/call `SI.Challenge@doe.gov` now** from the Team Leader/owner account. Ask: (a) which submission deadline applies to our registered team; (b) is the team’s registration (filed 2026-12-19 per team report) accepted even though it was after December 18; (c) confirm High School Trailblazer Track and any consent-form items still needed.
- [ ] Save the written reply in the team’s private records.
- [ ] Until confirmed otherwise, **work to the earliest stated deadline: December 23, 2026, 5:00 pm ET / 2:00 pm PT**.
- [ ] Confirm registration acceptance, team ID/confirmation email, and that the portal shows the team and track. (Team-reported only in this workspace; no receipt/team ID was reviewed.)

## 2. Eligibility and consent (team/guardian action — not verified here)

- [ ] Both students are in grades 9–12 at Skyline High School (title page: Samuel Adeniyi, Grade 11; Ethan Birchenall, Grade 12); confirm grades and spelling with the team.
- [ ] Team has 1–4 high school students and one Team Leader (Kristie Bennett, Skyline High School); Team Leader is age 21+ and meets the qualifying teacher/approved community leader/NSF PI role; school/group wording confirmed.
- [ ] Each student is a U.S. citizen, U.S. national, or lawful permanent resident and can provide proof if requested at state/regional/national levels.
- [ ] No student was on a 2026 High School Regional Championship team (ineligible in High School Student Category).
- [ ] Each student is on only this one team.
- [ ] Adult consent/media release for the Team Leader and signed parent/guardian consent/media release for each student were collected and uploaded during registration (Team Leader collects student forms; parents/guardians sign them).
- [ ] Registration includes names, school, grade, city/state, and Team Leader details required by the rules.

Unverified in this workspace: citizenship/LPR status, Team Leader age/employment/qualification, consent-form upload, 2026-championship history, single-team status, registration acceptance. The assistant cannot verify these without private documents; do not send sensitive identity documents in chat.

## 3. Paper (frozen PDF vs authorize rebuild)

**Existing frozen packet:** `submission/Solus_2027_Trailblazer_Skyline.pdf`
- 11 pages (1 title + 10 content), US Letter, 12-pt minimum observed, 435,570 bytes (0.415 MiB; limit 30 MB).
- 25/25 mechanical checks, `draft:false`, 0 placeholders, 17 references, 9 Table 1 rows, four closing lines verbatim and last.
- SHA-256: `9e1b19a4b588c434c832f6a2c276b3452f0cdb1e4a38ed1fe8b5fb39f7819852`.
- HTML source SHA-256: `eb1f6ca7392ab4ad8f41537aa62aa8be8ec701b67b386265a3d13e7091fc39a1`.
- Public video link on title page: `https://sendvid.com/vhax9n3t`.
- **Team confirmation (2026-12-22):** the team stated that this existing packet is the current submission packet and is “outdated probably.” **No rebuild is authorized; the frozen PDF stands as the current packet.**
- **Review completed:** `PACKET_REVIEW_PROVISIONAL.md` (every page read; issues listed below). **Do not overwrite or rebuild without explicit team authorization.**

- [x] **Confirmed current packet (2026-12-22):** submit the frozen PDF as-is unless the team later explicitly authorizes a rebuild from `submission/solus_submission.html` (which replaces the frozen PDF and changes its SHA-256; re-run 25 checks and update `build_receipt.json`/docs). If submitting as-is, knowingly accept the stale counts/no-public-URL wording below.
- [ ] If rebuilding, resolve the review findings consistently:
  - title-page line “Four-minute team video; confirm the link opens in a private browsing window without login.” reads like an internal task reminder; replace with a neutral public-video statement;
  - stale pre-beta counts (`111/111` self-tests, `27/27` offline, `30 cached files`) and static-only/no-backend wording versus current local beta (177/177, 35/35, 31 core + 4 optional AI-pack, optional feedback server) — decide which state the submission describes;
  - “no public URL yet / NOT IMPLEMENTED” versus the now-live public beta at <https://adeniyisamire.github.io/Solus/> (static `dist/`-only Pages deploy; old root-upload files removed; see `SECURITY_REVIEW.md`) — state the verified truth at submission time; do not claim no public site exists;
  - reference [13] currently points to the SI Challenge landing page rather than the guidebook PDF directly (optional improvement).
- [ ] Title page fields (frozen competition paper): project title, both students + school + grade, Team Leader + school/group, public no-password video link. The public site and launch copy credit only Samuel Adeniyi as sole creator.
- [ ] Required Trailblazer sections present, including “Research Supporting the Novel Approach”; Summary ≤ 1 page; paragraphs ≤ 4 sentences; allowed status labels/evidence tags; no “100% accurate” or forbidden claims.
- [ ] Five plain `[VERIFY]` limitation tags remain intentionally; do not delete an honest limitation just to look clean.
- [ ] **Human read-through:** all three team members read every page against `data/registry.json`, evidence files, official rules, and their own knowledge; confirm no fabricated results/trial data.
- [ ] Open the final PDF in Chrome/Edge and a second viewer; confirm 11 pages, figures/tables/roles/references/closing box render cleanly and no private info/embeddings exist.

## 4. Submission video

**Existing master:** 42,205,476 bytes (40.25 MiB, limit 300 MB), 3:54.63 (under 4:00), 1920×1080 H.264 + AAC mono, clean full decode, SHA-256 `2863f37282ea804916a70b805e1c4cfa2edd36adcd224b1c1be6c383a51fd4ab` (outside repo; **not** in `Downloads`).
**Existing public link:** `https://sendvid.com/vhax9n3t` — page HTTP 200 without login; downloaded stream 12,124,983 bytes, 3:54.67, 1280×720 24 fps H.264 + AAC stereo, clean decode; 10-frame contact sheet matches Solus and discloses no benchmark images. **Team confirmation (2026-12-22):** the existing master and link are the current video; the team noted it is probably outdated. **Verification report:** `VIDEO_VERIFICATION_PROVISIONAL.md`.

- [x] **Confirmed current video/link (2026-12-22):** the existing master and Sendvid link are the current versions; no replacement supplied.
- [ ] **Team test on a second computer/network in a private browsing window:** confirm it plays without login/password. Record date, device/OS, browser, network. Only this Windows machine/network/headless incognito profile was tested here.
- [ ] Confirm duration shown by the host is ≤ 4:00 and page/stream load reliably on phone too (optional but useful).
- [ ] Confirm content ownership, synthetic TTS/live-capture disclosure, demo-samples-only, no real trial results/benchmark images. Judges watch only the first 4 minutes; credits count toward the 4 minutes.
- [ ] If the video is replaced, update the link in the paper (would require authorized rebuild) and re-verify; never leave a dead link.

## 5. Team confirmations, roles, acknowledgement, original-content review

- [ ] Confirm spelling/grade/school: Samuel Adeniyi — Grade 11; Ethan Birchenall — Grade 12; Skyline High School; Team Leader Kristie Bennett.
- [ ] Read and approve §6 role summaries and §10 acknowledgement; if the team’s account differs, say so before submission (any change requires an authorized rebuild).
- [ ] Read `evidence/ai_assistance_log.md` and the paper’s §10 AI-assistance/TTS/live-capture disclosures.
- [ ] **Original-content review (guidebook p. 8 / official rules):** team reviews every AI-assisted element — code, tests, benchmark harness, evidence documents, site copy/style, prior-art search, video capture/TTS/assembly, and paper — against the rule that 100% of project content is original and created for the Challenge after August 1, 2026. AI use is disclosed; the guidebook does not prescribe a separate form. This is a team/eligibility judgment.
- [ ] Review the recorded first-pass prior-art search; the paper makes no priority/“first” claim. Optional: extend with a librarian-assisted search before submission (that would require a rebuild if cited).
- [ ] Confirm no one claims government approval/endorsement, “official” status, real-world validation, trial results, or “100% accurate.”

## 6. Deadline-day submission steps (Team Leader)

1. Contact `SI.Challenge@doe.gov` if not already answered; keep the reply.
2. Log in at `https://wdts.orau.gov/sichallenge/Account/Login` from a secure device with MFA; confirm the team, track, and registration status.
3. Select the High School **Trailblazer Track** at submission.
4. Upload the confirmed final PDF (verify the file name/size; compare SHA-256 locally if desired).
5. Paste the confirmed public video URL exactly (`https://sendvid.com/vhax9n3t` for the existing frozen packet).
6. Complete every required portal field honestly; upload any remaining required consent/eligibility items only if the portal asks.
7. Review before submitting; save a screenshot/PDF of the confirmation page and confirmation email with UTC/local timestamp.
8. Do not edit or rebuild files after upload. If the portal allows edits before the confirmed deadline, re-verify anything changed.

## 7. Quick requirement table

| Requirement | Existing artifact | Status |
|---|---|---|
| One PDF, ≤ 30 MB, ≤ 10 content pages + title page, ≥ 12-pt | Frozen PDF: 11 pages, 435,570 B, min 12 pt observed | Mechanical pass; team confirmed existing packet as current (2026-12-22; notes probably outdated); field sign-off pending |
| Title page: title, members, school/grade, Team Leader, public no-password video link | Present on page 1 | Present; packet confirmed current 2026-12-22; confirm spellings/grades/§6/§10 |
| Required Trailblazer sections incl. research supporting novel approach | 10 sections in order | Pass (mechanical) |
| Original content after Aug 1, 2026; AI use disclosed | §10 + AI log | Disclosed; team must review/accept |
| One video ≤ 4 min, ≤ 300 MB, public no-password, test several computers | Master/Sendvid link under limits, public page 200 | Host/decode verified; second-environment team test pending |
| Registration before submission; eligibility & consent forms | Team-reported filed 2026-12-19 | **Not independently verified; team action** |
| Team Leader submits in portal, selects track | Not done by assistant | **Team action** |
| Deadline | Guidebook Dec 23 5 pm ET vs live ORISE Dec 28 5 pm ET | **Conflict — contact staff; plan to Dec 23 5 pm ET** |

## 8. Deliverables to keep after submission

- Confirmation screenshot/email, timestamp, uploaded PDF copy (with SHA-256), video link and master file, final `evidence/` receipts, and any written deadline/eligibility clarification from Challenge staff.
- Do not publish the final confirmation receipt or private consent/identity documents in the public repo or static site.
