# Official rules, eligibility, and deadline check — 2026-12-22

**Checked:** 2026-12-22 US local / 2026-12-23T00:44Z (read-only HTTP GETs from this machine; no portal login, no registration, no submission).
**Scope:** Confirm current official requirements against the frozen paper, team record, and website. This is a good-faith reading of public government/challenge pages, not legal advice or an eligibility determination.

## Sources checked (all returned HTTP 200)

| Source | URL | What it establishes |
|---|---|---|
| SI.gov initiative page | <https://www.si.gov/initiatives/presidential-challenge> | Official program page; currently states: "Registration for the 2027 Presidential SI Challenge is open through December 18, 2026." Links to the ORISE challenge site. |
| ORISE challenge home | <https://orise.orau.gov/si-challenge/> | Official challenge sub-site (si.gov link `/ai-challenge` redirects here). "Watch now" banner is present. |
| Eligibility | <https://orise.orau.gov/si-challenge/about/eligibility.html> | Team Leader, High School, form, citizenship, and grade rules. |
| Important Dates | <https://orise.orau.gov/si-challenge/about/timeline.html> | Live timeline: registration December 23, 2026, 5:00 pm ET; project submission **December 28, 2026**, 5:00 pm ET. |
| Registration | <https://orise.orau.gov/si-challenge/complete-the-challenge/registration.html> | Register before submitting; consent forms uploaded as part of registration. |
| Requirements & Deliverables | <https://orise.orau.gov/si-challenge/complete-the-challenge/requirements.html> | Trailblazer paper sections, 11-page/12-pt/30-MB limits, video rules, originality rule. |
| Official Rules | <https://orise.orau.gov/si-challenge/complete-the-challenge/rules.html> | Rules sections IV–IX (eligibility, consent, requirements, registration, deliverables); original-content rule. |
| FAQ | <https://orise.orau.gov/si-challenge/resources/faq.html> | Team composition, deadline Q&A, IP, submissions, SI-tool disclosure, disqualifiers. |
| Scoring Guides | <https://orise.orau.gov/si-challenge/resources/scoring-guides.html> | Trailblazer scoring: Research Supporting Novelty 15 (tie-break 1), Challenge Definition/National Relevance 10, SI Solution 20 (tie-break 2), Process and Learning 15, Use and Validation of SI Concepts 20, Safety 10, Video Quality 10. |
| Guidebook PDF | <https://orise.orau.gov/si-challenge/documents/guidebook.pdf> | 27 pages, 1,113,193 bytes, SHA-256 `34da8f974c3bd2f89fa7e3971603735a29e8c94d7d8a365ea79dce0ba491e9c2` (identical to local 2026-12-18 download). October 2026 edition. |
| Registration portal | <https://wdts.orau.gov/sichallenge/Account/Login> | Login page returned 200. **Not logged into; registration status not checked.** |

## Critical finding 1 — official deadlines conflict

| Source | Registration deadline | Project submission deadline |
|---|---|---|
| SI.gov initiative page (live 2026-12-22) | "open through **December 18, 2026**" | Not stated on the page. |
| October 2026 Guidebook, pp. 7–8, 12, 15 (the citation used by the paper) | December 18, 2026, 5:00 pm ET | **December 23, 2026, 5:00 pm ET** (2:00 pm PT) |
| ORISE Important Dates page (live 2026-12-22) | December 23, 2026, 5:00 pm ET | **December 28, 2026, 5:00 pm ET** |
| ORISE FAQ (live 2026-12-22) | December 23, 2026, 5:00 pm ET; late registrations "will NOT allow a team to submit a project" | "the submission deadline is December 28, 2026"; FAQ asks about edits "until December 28 at 5:00 p.m. Eastern/2:00 p.m. Pacific time" |

**Reading:** the later ORISE pages appear to extend both deadlines, while `si.gov` and the October guidebook still show the earlier dates. The paper's §10 statement ("a December 23, 2026, 5:00 pm Eastern Time submission deadline [13]") is an accurate citation of the guidebook. It is not a statement that later dates are impossible.

**Required action:** contact `SI.Challenge@doe.gov` now and ask which submission deadline controls for the team's registered entry. Because the team reports it already registered on 2026-12-19 (after December 18 but before December 23), ask the portal/team leader to confirm registration acceptance. Until confirmed otherwise, **plan to submit by December 23, 2026, 5:00 pm ET / 2:00 pm PT** — the earliest stated deadline — and keep the registration confirmation.

Other date inconsistency noted: the Rules page says online registration "will open on September 15, 2026," while the timeline says October 13, 2026. Neither changes the current deadline conflict.

## Critical finding 2 — eligibility items the team must confirm

High School Student Category (live eligibility page and Official Rules §IV):

- Students in **grades 9–12**, with parental consent.
- Eligible team: **1–4 high school students and one Team Leader**. (A single-student team must have a teacher from the same school as Team Leader.)
- Each participating student must be a **U.S. citizen, U.S. national (American Samoa), or lawful permanent resident (LPR)**; proof is required at state, regional, and national levels.
- High school students who were on a **2026 High School Regional Championship team** are not eligible in the High School Student Category (they are invited to the Ambassadors Program).
- Each Student may only be on **one team** (FAQ); teams cannot mix middle and high school students.
- Each team must have a **Team Leader age 21+** who is a full-time public/private/homeschool teacher; an approved community-group/club leader (with formal school relationship and, for community groups, at least two members not in the same household); or an NSF grant PI. School-based team wording implies a Skyline High School teacher; that credential is not verified in this workspace.
- A Team Leader must submit the **Adult Consent and Media Release for Educators, Team Leaders, and Volunteers** form; for each student, the Team Leader must collect and upload the signed **Parental and Legal Guardian Consent and Media Release for Youth Participants** form as part of registration. Forms are linked from the eligibility page. The parent/guardian must sign the student consent form; the Team Leader cannot sign for them (FAQ).
- Teams must register before submitting a project. Registration requires student name, school name, grade level, school city/state and the Team Leader's details (Rules §VII).

**Team record on file (not independently verified here):** Samuel Adeniyi (Skyline High School, Grade 11), Ethan Birchenall (Skyline High School, Grade 12), Kristie Bennett (Skyline High School, Team Leader). Both students attend the same school; grade basis is recorded in `evidence/team_identity_and_registration.md`. Citizenship/LPR status, Team Leader age/employment status, consent-form submission, 2026-championship history, single-team status, and registration acceptance are **not** documented in this workspace. The team reported "I have already registered" on 2026-12-19; no receipt/team ID was reviewed.

## Confirmed paper and video requirements (live requirements page + guidebook)

- **Track:** Trailblazer Track (High School) requires nationwide impact **and** novelty; all other projects go to Standard Track (requirements page; rubric).
- **Paper:** one PDF, **≤ 30 MB**, **≤ 10 content pages plus a title page (11 pages total)**, **≥ 12-point font**. Title page must include project title, team members, school and grade level for each student, school/community group for the Team Leader, and a **public no-password video link**.
- **Required Trailblazer sections:** Summary (≤ 1 page), Objective, Solution, Safety, Research Supporting the Novel Approach, Learning Achievements (roles and responsibilities of each member; what each learned; challenges; Team Leader support; verification of accuracy; research), Next Steps, References and Acknowledgements. Sections must cite tools and primary sources used for the project and submission.
- **Video:** one video, **≤ 4 minutes**, **≤ 300 MB**, public **no-password** link; judges view only the first 4 minutes; credits count in the 4 minutes; test the link on **several different types of computers**; upload before completing the submission. Team members must create the video content/subjects; outside help with shooting/editing is allowed per the page.
- **Original content:** "100% of the project's content must be original content and created specifically for the Challenge after August 1, 2026" (requirements and rules; guidebook p. 8). FAQ lists undisclosed use of an SI tool and non-original content among possible disqualifiers.
- **Submission mechanics (FAQ):** Team Leader submits through the registration system and selects the track at submission; edits allowed until the deadline; video link can be changed if the PDF is replaced; IP stays with participants, with a non-exclusive U.S. Government license to publish/share submitted projects.

## Cross-check against the frozen paper and website (2026-12-22; packet team-confirmed current)

- **Mechanically compliant on paper:** `submission/build_receipt.json` (25/25) shows 11 pages, US Letter, min 12-pt observed, 435,570 bytes, no placeholders, title page fields, sections in order, Trailblazer-specific §5 "Research supporting the novel approach", 17 references, links out through §10.
- **Verified live for this check:** the Sendvid video page returned 200 without login (details in `VIDEO_VERIFICATION_PROVISIONAL.md`).
- **Stale relative to the current workspace/live host:** the paper reports `111/111` self-tests, `27/27` offline checks with 30 cached files, "static site with no build step, backend, third-party scripts", and public HTTPS deployment as not implemented `[VERIFY]`. The local beta now reports 165 self-tests, a 27+4 offline cache (35 checks), and an optional Node server; the legacy GitHub Pages site is live at <https://adeniyisamire.github.io/Solus/> but is not the local beta. These are version-skew issues, not proof the paper's build-time claims were false. Do not edit the frozen PDF without explicit approval.
- **Team confirmations still required:** registration acceptance/eligibility, grades/spellings, §6 roles and §10 acknowledgement, original-content review, human read-through, and a second-computer/private-window check of the video link. The team confirmed the existing packet/video as current on 2026-12-22 and noted they are probably outdated; no rebuild was authorized.

## Status vocabulary

- **Confirmed from live official pages (2026-12-22):** URLs above returned HTTP 200; paper/video/eligibility/original-content rules quoted above; deadline conflict.
- **Team-reported only:** registration filed 2026-12-19.
- **Source-based, awaiting team confirmation:** grades/name spellings and role basis.
- **Not verified / cannot be verified here:** registration acceptance, eligibility facts, consent forms submitted, portal submission, second-computer video playback, physical-device install.
