# Team identity and registration record

Recorded 2026-12-19 (local). This file records the evidence basis for the title-page team data; it does not copy identity documents.

## Registration (team-reported)

- **Status:** team-reported filed on 2026-12-19 (local).
- **Source:** team member message in the working session: "I have already registered."
- **Not independently verified:** no confirmation email, registration receipt, or team ID was reviewed by the AI agent. Eligibility, official rules, and any registration details remain the team's responsibility; check si.gov.
- **Official deadlines (guidebook, October 2026; `evidence/receipts.md` R11):** registration December 18, 2026, 5:00 pm ET; submission December 23, 2026, 5:00 pm ET (2:00 pm PT).

## Team members and grades

| Title-page field | Value entered | Source examined on 2026-12-19 | Still for the team |
|---|---|---|---|
| Samuel Adeniyi | Skyline High School · Grade 11 | Skyline High School transcript report dated 2026-10-13 for Samuel Adeniyi: graduation requirements year 2028; grade levels completed through Grade 10 in 2025-26. Grade 11 in 2026-27. | Confirm the grade and spelling of "Samuel Adeniyi". |
| Ethan Birchenall | Skyline High School · Grade 12 | Skyline High School 2025-26 athletics results listing (Eastlake @ Skyline, April 29, 2026): "Ethan Birchenall … Yr 11 … Skyline". Grade 12 in 2026-27. Public pages use the spelling "Ethan Birchenall". | Confirm the grade and spelling of "Ethan Birchenall". |
| Kristie Bennett | Skyline High School · Team Leader | Team master brief v8.0 header: "Team Leader: Kristie Bennett". | Confirm spelling and school/group wording; specific support beyond the team-leader role is not documented and was not claimed. |

Sources seen for name/grade basis (public web results, searched 2026-12-19):

- `https://wa.milesplit.com/meets/740306-eastlake-skyline-2026/results/1292985/raw` — April 29, 2026 results list "Ethan Birchenall … Yr 11 Skyline".
- `https://skyline.isd411.org/student-life/activities` — Skyline High School activities/ASB listing.
- Local file `C:\Users\Adeni\Downloads\Samuel Adeniyi Transcript (1).pdf` — high-school transcript report dated 2026-10-13 (not copied into the project).

Both grades were entered on the title page on 2026-12-19 and are recorded in `submission/build_receipt.json` under `readiness.teamIdentity`. They remain subject to team confirmation.

## Roles and acknowledgement (grounded drafting)

- On 2026-12-19 the team was asked whether to keep grounded role wording and answered **"Keep grounded wording"**.
- **Basis for Samuel's paragraph:** master brief v8.0 gate plan assigns Gate 2 (media foundation) and Gate 3 (validation and novelty) to Samuel, and Gates 1, 4, 6, and 8 to both students; the measured record is the System A external benchmark (AUROC 0.73; 0 of 40 fake images detected at 53.8% abstention; `evidence/media_benchmark.json`).
- **Basis for Ethan's paragraph:** master brief v8.0 gate plan assigns Gate 5 (defensive monitor) and Gate 7 (Android and website) to Ethan, and Gates 1, 4, 6, and 8 to both students; the measured record is System C on synthetic logs (13/13 alerts across 262 events over 7 days; 0 false alerts; `evidence/log_benchmark.json`) and the offline web app (23/23 checks; `evidence/pwa_offline_test.json`).
- **Basis for Kristie Bennett's paragraph and acknowledgement:** the master brief's team-leader line and the team's title-page information. No specific support activity was supplied; the text states the recorded team-leader role only and claims no more.
- **What was not done:** no personal anecdotes, self-reported skills, reflections, or support activities were invented. The paper also states that implementation, testing, benchmarking, restyling, offline packaging, evidence generation, and drafting were carried out with an AI coding agent under the team's master brief (`evidence/ai_assistance_log.md`).

## Open team confirmations

1. Confirm registration was accepted and the team meets the eligibility rules at si.gov.
2. Confirm both grades and name spellings on the title page.
3. Read the §6 role summaries and §10 acknowledgement; if the team's own account differs, replace them in `submission/solus_submission.html`.
4. Upload the ≤4-minute, ≤300 MB video and supply the public no-password URL via `python submission/set_video_url.py "https://..."`.
