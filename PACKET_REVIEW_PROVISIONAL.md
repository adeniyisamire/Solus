# Packet review — existing frozen PDF (team-confirmed current, 2026-12-22)

**Status: TEAM-CONFIRMED CURRENT PACKET (2026-12-22) — OUTDATED-CONTENT WARNINGS REMAIN.** On 2026-12-22 the team stated: “You have the current video and the submission packet already. They are outdated probably.” The frozen 11-page PDF and its HTML source are therefore treated as the team's current submission packet; the team acknowledged they are probably outdated. **No submission file was changed, rebuilt, or replaced, and no rebuild is authorized.** The findings below are the completed review of this packet; the stale-content issues are knowingly accepted unless the team later authorizes a rebuild (which would overwrite the frozen PDF and change its SHA-256). This remains a document/consistency review, not an eligibility determination or submission confirmation.

## Artifact reviewed

| Item | Value |
|---|---|
| PDF | `submission/Solus_2027_Trailblazer_Skyline.pdf` |
| PDF size / SHA-256 | 435,570 bytes (0.415 MB) / `9e1b19a4b588c434c832f6a2c276b3452f0cdb1e4a38ed1fe8b5fb39f7819852` |
| Built | `submission/build_receipt.json`: `builtAt` 2026-12-22T22:10:29Z; builder `python submission/build_submission.py --final`; 25/25 mechanical checks; `draft:false`; 0 placeholders |
| Pages | 11 (1 title page + 10 content pages), US Letter (612 x 792 pt), rendered with Chrome/Skia PDF; smallest observed font 12.00 pt |
| HTML source | `submission/solus_submission.html`, 66,131 bytes, SHA-256 `eb1f6ca7392ab4ad8f41537aa62aa8be8ec701b67b386265a3d13e7091fc39a1` |
| Copy in Downloads | `C:\Users\Adeni\Downloads\Solus_2027_Trailblazer_Skyline.pdf` — 435,570 bytes; re-hashed 2026-12-22 and identical (`9e1b19a4…819852`) |

Method: read back every page as text with PyMuPDF/pypdf, rendered pages 1-11 to images and inspected them, checked the PDF's internal hyperlink (Sendvid URL on page 1), compared claims with `data/registry.json`, `evidence/test_receipt.json`, `evidence/pwa_offline_test.json`, `evidence/media_benchmark.json`, the live website, and the live official rules pages. This is a document/consistency review, not a legal or eligibility determination.

## Page-by-page findings

| Page | Content | Review |
|---|---|---|
| 1 | Title page: project title, team, team leader, public no-password video link, status, labels, footer | **Required fields present:** project title, Samuel Adeniyi (Skyline High School, Grade 11), Ethan Birchenall (Skyline High School, Grade 12), Kristie Bennett (Skyline High School, Team Leader), public video link `https://sendvid.com/vhax9n3t`. **Issue:** the line "Four-minute team video; confirm the link opens in a private browsing window without login." reads like an unresolved task reminder printed on the title page. **Issue:** "111/111 self-tests" is the earlier build total, not the current 165/165. Team spellings/grades still need confirmation. |
| 2 | 01 Summary | Thesis, national statistics, four systems, 80-image System A results and caveats are stated with limits. Counts `27/27` and `111/111` reflect the earlier snapshot, not the current beta. No factual contradiction inside the page itself. |
| 3 | 02 Objective; 03 Solution start; Figure 1; Table 1 | Four systems and separation are clearly described. Table 1 has 9 labelled rows and matches the required labels. **Issue:** "static site with no build step, backend..." and "Public HTTPS deployment NOT IMPLEMENTED — Configs ready; no public URL yet [VERIFY]" conflict with the live pre-beta GitHub Pages site (`https://adeniyisamire.github.io/Solus/`, live since 2026-12-22T19:33Z) and with the current local beta's optional Node server. The paper's 30-file cache/27-check statement is the earlier PWA version. |
| 4 | 3.1 System A; Table 2 | Matches the current `assets/js/media.js`, benchmark evidence, and caveats: n=80, single source, class confound, model/threshold selection pass, uncalibrated sigmoid, video/audio untested, BUILT NOT VALIDATED. No unsupported accuracy claim found. |
| 5 | System A caveats; 3.2 System B; 3.3 System C; 3.4 System D | System B (22/22), System C synthetic-only (32/32, 13/13 alerts), System D template-only (10/10, 4/4 refusals) match the evidence structure. Limits are explicit. No issue found. |
| 6 | 3.5 Separation; 04 Safety | Separation 12/12 and no-composite rule are consistent with the code/receipts. **Issue:** Safety says "With no backend, account, cookie..." and "no third-party script"; the frozen static core has no backend, but the current beta adds an optional feedback/admin server and admin cookie. Physical-device install remains `[VERIFY]`, which is honest. |
| 7 | 05 Research supporting the novel approach; Table 3 | Novelty claim is appropriately narrow (integration and validation, not priority), the search limitation is disclosed, and prior art is compared. **Issue:** "BUILT AND VERIFIED: 111/111; 27/27 offline checks" is stale relative to 165/165 and 35/35. |
| 8 | Novelty claim card; 06 Learning achievements start | Claim, mechanism, prior art, dispute, and rejection condition are honest and consistent with the record. **Issue:** evidence line cites 111/111 and 27/27 offline checks (earlier snapshot). The five-failed-tests narrative is consistent with the recorded history; no invention was detected. |
| 9 | 06 Learning achievements (roles, leader, lesson); 07 Next steps | Roles are grounded in the master brief's gates and receipts and do not invent anecdotes. **Issue:** Ethan's paragraph cites 27/27 checks and 30 cached files, now 35/35 and 27 core + 4 optional AI pack files. **Confirm with team:** Samuel/Ethan/Kristie spellings, role ownership, and the minimal Kristie Bennett paragraph; the 12/19 answer "Keep grounded wording" is recorded, but `build_receipt.json` still lists team review as outstanding. |
| 10 | 08 User guide; 09 Marketing plan; 10 References 1-7 | User guide accurately describes the core workflow. **Issue:** "Open the published site..." is ambiguous while no current beta is deployed; "30 files cache" is the earlier PWA. **Issue:** Marketing says public HTTPS website "NOT IMPLEMENTED yet" despite the live pre-beta Pages site. References 1-7: [1] FTC page exists and contains the $10B/14% facts (verified via the `webfetch` backend; direct requests from this machine are challenged by FTC's WAF, see below); [2]-[7] resolved. |
| 11 | 10 References 8-17; acknowledgements; AI disclosure; tools/rules; closing lines | All 17 references present; [8]-[17] resolved in the 2026-12-22 check. AI-assistance and synthetic-TTS/live-capture disclosures are explicit and match `evidence/ai_assistance_log.md`. The four closing lines appear verbatim, in order, at the end. **Issue:** the paper cites the guidebook's December 23, 2026 5:00 pm ET deadline; live ORISE pages now say December 28, 2026 5:00 pm ET — see the deadline conflict below. |

## Official requirements check (document only)

| Requirement (live official pages / October 2026 guidebook) | Existing PDF | Status |
|---|---|---|
| One PDF, <= 30 MB | 0.415 MB | Pass |
| <= 10 content pages plus title page | 11 pages total | Pass |
| Font >= 12 pt | Min observed 12.00 pt; CSS min 12 pt | Pass (mechanical) |
| Title page: project title, team members, school/grade for students, school/group for Team Leader, public no-password video link | All present | Pass mechanically; team confirmed packet current 2026-12-22; confirm spellings/grades and §6/§10 wording |
| Required Trailblazer sections incl. "Research Supporting the Novel Approach" | 10 sections in required order | Pass |
| Video <= 4 min, <= 300 MB, public no-password, test on several computers | Public Sendvid link present; master 3:54.63 / 42.2 MB; stream 3:54.67 / 12.1 MB | Artifact checks pass; team confirmed existing packet/video current 2026-12-22 (notes probably outdated); second-computer/private-window test pending |
| 100% original content created for Challenge after Aug 1, 2026; AI use disclosed; no disqualifying tools | AI assistance, TTS, live capture, and third-party model/runtime are disclosed in §10 and `evidence/ai_assistance_log.md` | Disclosure present; team must review authorship/originality and accept the disclosure |
| Registration filed and accepted; eligibility (grades 9-12, citizenship/LPR, one team, 2026-championship rule, Team Leader 21+/qualifying role, consent forms) | Not established by the PDF | **Unverified; team action** |
| Team Leader submits in the portal and selects the trail | Not done/reviewed here | **Team action** |
| Deadline | PDF cites guidebook date (Dec 23, 2026 5:00 pm ET) | **Conflict in live official sources; contact Challenge staff immediately** |

## Priority issues to resolve before submission

1. **Current packet confirmed, rebuild not authorized.** The team identified this frozen PDF as the current packet on 2026-12-22 and expects it is probably outdated. This PDF and its hash above are the artifact to submit if no rebuild is ordered. If a rebuild is wanted, explicit authorization is required because rebuilding overwrites the frozen PDF, changes its SHA-256, and requires re-running the 25 checks and updating `build_receipt.json`/docs.
2. **Title-page action reminder.** The sentence "confirm the link opens in a private browsing window without login" is a task instruction, not a project statement. Recommended fix if a rebuild is authorized: replace it with a neutral statement such as "Four-minute team video (public, no password)." This does not imply the link is broken (it is provisionally verified in `VIDEO_VERIFICATION_PROVISIONAL.md`).
3. **"No public URL yet" / "NOT IMPLEMENTED" vs live legacy site.** A public pre-beta site has been live at `https://adeniyisamire.github.io/Solus/` since 2026-12-22T19:33Z (before the PDF build time) and serves an older 13-page PDF. The current beta is not deployed. The paper must not say no public URL exists unless the legacy site is removed; if a rebuild is authorized, replace the deployment row and marketing/status wording with the verified truth at submission time. Do not publish the current beta or change the site during this review.
4. **Version skew: paper vs current workspace/live site.** The paper describes the earlier build: `111/111` self-tests, PWA `27/27` with 30 cached files, no backend/accounts/cookies, and no feedback/admin routes. The current local beta has 165/165 tests, PWA 35/35 with 27 core + 4 optional AI-pack files, 12 routes, an optional `server.mjs` feedback/admin backend, and a live legacy site that still serves the earlier build. These statements are not fabricated, but they no longer match the current tree. Decide the submitted state; if the paper is meant to describe the current beta, authorize a rebuild and update claims consistently.
5. **Deadline conflict.** `si.gov` says registration open through December 18, 2026; the October guidebook says registration Dec 18 and submission Dec 23, 2026 5:00 pm ET; live ORISE timeline/FAQ say registration Dec 23 and submission December 28, 2026 5:00 pm ET. The paper accurately cites the guidebook, but the team must contact `SI.Challenge@doe.gov` now, confirm registration acceptance (filed 2026-12-19 per team report), and keep the written answer. Plan to the earliest stated deadline: **December 23, 2026, 5:00 pm ET / 2:00 pm PT** until confirmed otherwise. Full record: `evidence/official_rules_check_2026-12-22.md`.
6. **Team confirmations still open.** Confirm grades/spellings (Samuel Adeniyi Grade 11, Ethan Birchenall Grade 12, Skyline High School), Kristie Bennett's spelling/role and eligible Team Leader status, §6 role wording and §10 acknowledgement, registration acceptance, citizenship/LPR/consent-form compliance, 2026-championship/single-team eligibility, and original-content review (guidebook p. 8).
7. **Reference checks.** 16 of 17 reference URLs resolved directly on 2026-12-22; the FTC page [1] contains the cited facts but FTC's WAF returned an apology/404-like challenge to direct automated requests from this machine and loaded through the web-fetch backend instead. Treat [1] as live, not broken; do not change the citation without verifying in a normal browser. Reference [13] links to the SI Challenge landing page, not the direct guidebook PDF; optional improvement if a rebuild is authorized. The paper's statement that URLs returned 200 on 2026-12-18/19 is a build-time claim; current re-check details are in `evidence/official_rules_check_2026-12-22.md`.

## Internal-consistency checks passed (existing PDF; do not rebuild to preserve them)

- 25/25 mechanical checks in `submission/build_receipt.json`; 0 placeholders; `draft:false`; `readyForSubmission:true` at build time.
- 11 pages = 1 title + 10 content; US Letter; minimum observed 12-pt; 17 references; 94 paragraphs/list items with max 4 sentences; Figure 1 and Tables 1-3 labelled/sourced; allowed status/evidence tags only; 4 closing lines verbatim and in order; closing principle sentence last.
- No credentials, private keys, email addresses, phone numbers, or raw benchmark images were found in the PDF text; only the public Sendvid hyperlink is embedded as a link annotation.
- No fabricated trial results: the real Skyline trial is reported as not run in the video, and no trial results are claimed in the paper.

## What was not done in this review

- Did not modify, overwrite, or rebuild any file in `submission/`.
- Did not rebuild the packet despite the team's acknowledgment that it is probably outdated; no rebuild authorization was given.
- Did not log into the registration portal, submit the packet, or verify eligibility/registration acceptance.
- Did not re-verify every external numeric claim from scratch (URLs and key FTC figures were checked); a human read-through against the cited primary sources is still required.
