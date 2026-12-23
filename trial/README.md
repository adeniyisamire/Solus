# Solus display-comparison trial — archived pre-AI kit (not run)

> **ARCHIVED / NOT RUN (recorded 2026-12-22).** The planned Monday, December 21, 2026 trial was not run, and no participant data or trial results exist. This kit was built before the December 22 on-device AI model was integrated into System A. Its six constructed displays therefore quote the **archived pre-AI checklist-only baseline** (0 of 40 fakes detected; 53.8% abstention), not the current System A result. Keep it as an unrun historical artifact; do **not** collect new participant data with these displays or the unmodified packet without updating the cases, packet, reference checks, and software tests first.
>
> The instrument, analyzer, packet, and synthetic software checks remain reproducible for archival/audit purposes. The instructions below describe the original (unexecuted) run plan.

**What this was.** A small, anonymous, counterbalanced A/B display comparison designed for **8–10 real volunteers at Skyline High School on Monday, December 21, 2026 (daytime)**. Each volunteer would have seen six constructed cases twice: once with a **Single Trust Score** illustrative mock-up, and once with a **Separated Evidence** display built in the Solus prototype format. The session takes about **10 minutes** at the laptop; allow **15-minute slots** including hand-off and backup.

## Read this first: what the trial is and is not

- **It is not a blinded trial.** Every screen labels the Single Trust Score as an *illustrative mock-up / not a real product* and the Separated Evidence display as a *constructed example*. Participants can read what each display is. What is withheld until the debrief is the team's hypothesis and answer key, and display order alternates by session. Call it a **counterbalanced A/B display comparison** — not double-blind.
- **It measures how two display formats read to people:** what they judge the display supports, what next step they choose, how confident they feel, and which display they prefer at the end. It does **not** measure Solus detection accuracy, and it is not a test of participants' technical knowledge.
- **All six cases are constructed vignettes.** The Single Trust Score values and labels are fixed illustrative stimuli, not a real product or a measurement. The Separated Evidence records are static constructed examples that follow the documented Solus prototype layout; they are not live app output or trial results.
- **The only measured benchmark numbers quoted are archived System A results (pre-AI):** on the held-out external benchmark (n=80; 40 fake / 40 real), the earlier checklist-only rule detected **0 of 40 fake images** and abstained on **53.8%** of images overall. The current on-device AI pipeline and its separate schema-2 browser benchmark (2026-12-22) postdate this kit and are not what these displays quote. Neither set of numbers is a trial result.
- **With 8–10 volunteers, results are descriptive only.** Report counts with denominators (for example, 7 of 9). No significance tests, no causal claims, no combined/composite trust score, and no "confirmed attack" claims.
- **Never fabricate or borrow data.** Only completed sessions from real eligible volunteers may be counted. Practice runs, automated software tests, synthetic fixtures, partial sessions, and team members do not count. Team members and anyone who knows the answer key or helped build the cases must not be participants.

## What you need on Monday

| Item | Notes |
|---|---|
| Laptop with Chrome or Edge | Plugged in; notifications silenced; browser zoom 100%; a second browser tab is not needed. |
| `trial/index.html` and its files | Open the file from this folder in Chrome or Edge; it runs offline. Keep `cases.js`, `trial.js`, `trial.css` and `assets/` next to it. |
| Printed run packet | `trial/Solus_Trial_Facilitator_Packet.pdf` (8 pages, generated from `trial/packet_print.html`). Print all 8 pages; if paper is short, pages 2–8 are the working set (run sheet, script, glossary, answer key pp. 5–6 facilitator only, run log, close-out). |
| Backup folder | A local folder outside `solus/`, e.g. `Solus_Trial_Backups_2026-12-21`. Do not put raw exports in the website folder or upload them to the website, a public repository, or group chat. |
| 10 confirmed volunteers | Recruit 10 so 8–10 complete; waitlist extras. Aim for a mix of teachers, a librarian, staff, and classmates. Do not pressure anyone or offer academic credit. |
| School approval | Follow Skyline/school rules for anonymous student projects and for any participant under 18 (including whether parent/guardian consent or teacher approval is needed). The on-screen checkbox is agreement to take part, not a substitute for school policy. |
| A 2-minute practice run | Each facilitator completes one practice session before Monday using `?practice=1` (writes nothing). |

## Quick start

1. **Before Monday:** read `trial/facilitator_script.md` and `trial/case_matrix.md`; print the packet PDF; write your backup folder path and slot plan on the run log; confirm 10 volunteers across 15-minute slots.
2. **Practice once:** open `trial/index.html?practice=1` in Chrome/Edge. The pill at the top right reads `Practice · nothing saved`; no export buttons appear; nothing is written to browser storage. Close practice by reopening `trial/index.html` (no query string).
3. **15 minutes before the first slot:** open `trial/index.html` (normal mode). Check the top-right pill reads `Anonymous · offline`. The facilitator bar at the bottom of the welcome screen must read **0 anonymous sessions saved on this browser**. If it does not, back up and archive any old data first, then have both facilitators watch the clear action before any real participant starts.
4. **Each participant:** read the opening from the script. The participant checks the consent box (role is optional), clicks **Start session**, works through Display 1 (six cases), clicks **Begin Display 2**, works through the same six cases in a new order under Display 2, answers the final preference question with an optional one-sentence comment, and clicks **Finish session**. The debrief screen reveals what Display 1 and Display 2 were.
5. **After the participant:** let them read the debrief, thank them, click **Start next participant**, and hand the laptop to the next person only when the welcome screen with an unchecked consent box is showing.
6. **Back up after every 1–2 participants:** click **Download JSON** and **Download CSV** in the facilitator bar (available on the welcome and debrief screens). If Chrome asks to allow multiple downloads, click **Allow**. Move both files to the backup folder and tick the run log. Never click **Clear saved** until the final backups are verified by both facilitators.
7. **After the last participant:** download the final JSON and CSV, confirm the count matches the run log, keep the raw files plus paper sheets in the local backup folder, and run the analyzer (below).

## Session flow

| Step | What the participant sees | What is recorded |
|---|---|---|
| Welcome | Purpose, consent points, optional role, required consent checkbox, **Start session** | Session ID (`P01`, `P02`, …), start time, role (optional) |
| Display 1 intro | `First, Display 1` — no format name is revealed in the block heading | Display 1 assignment; display order is fixed by the instrument |
| Six cases | Scenario + display on the left/top; diagnostic question (4 options), action question (4 options), confidence 1–5 on the right/bottom | Choices, correctness flags, action category, confidence, time on case, case order |
| Display 2 intro | `Now, Display 2` — same six scenarios, new shuffled order, other display format | Display 2 assignment, case order |
| Six cases | Same response layout; answer from the display currently shown | Same fields as Display 1 |
| Final preference | `Which display would you rather have when a real decision matters?` — Display 1 / Display 2 / No preference + optional one-sentence reason | Preference, optional comment (≤ 280 characters), completion time |
| Debrief | `That is the end of the study.` — maps Display 1 and Display 2 to the two formats and explains the limits | Nothing more; participant sees the disclosure |

The instrument shuffles case order separately for each block (the second block is forced to differ from the first) and shuffles the order of diagnostic and action options every time a case is rendered. Correctness is stored by option ID and category, not by on-screen position.

## Display order and IDs

- `Display 1` and `Display 2` are only labels for first and second. The instrument sets `firstView` automatically: the first session **started** after a clean store begins with the Single Trust Score mock-up, the next starts with Separated Evidence, and so on.
- **An interrupted session advances the alternation even though it is not saved.** So do not assume session ID `P01` is always Single-Trust-first. Record “Display 1 was …” for each completed session from the debrief screen or from the export.
- Session ID is `P` plus the number of saved sessions + 1. If a session is abandoned before **Finish session**, it is not saved and its ID may be reused by the next completed session.
- Do not clear saved data mid-day unless you are abandoning the day. Clearing resets both IDs and alternation; if that happens, record it as a protocol deviation.

## What is stored, and where

The browser saves one `localStorage` record (`solus.blindTrial.v1`) on that laptop only. Nothing is sent over the network; the instrument makes zero external requests. Each completed session contains:

- `sessionId`, `startedAt`, `completedAt`, optional `role` (`student` / `teacher` / `staff` / `other` / `prefer_not_to_say`);
- `firstView`, `secondView` (`baseline` or `solus`) and `displayLabels` (Display 1 / Display 2 → view);
- two `blocks`, each with `displayLabel`, `view`, `caseOrder`, and six responses: `caseId`, `diagnosticChoice`, `diagnosticCorrect`, `actionChoice`, `actionCategory` (`correct` / `over_trust` / `over_caution` / `other`), `actionCorrect`, `confidence` (1–5), `timeMs`;
- final `preference` (`display1` / `display2` / `none`) and optional `reason` (free text, ≤ 280 characters).

No name, email, account, IP address, or audio/video is collected. The optional comment is the only free-text field; participants are told not to type names or personal details. Comments may be quoted anonymously in the team's report, so review them for identifying details first.

JSON export schema: `solus.trial.export/1` (`sessionCount`, `sessions`, `exportedAt`, `instrument`). CSV export has one row per response (12 rows per completed session) plus session-level fields on every row. JSON is preferred for analysis; CSV is the backup.

## Files in this folder

| File | Purpose |
|---|---|
| `index.html`, `trial.js`, `cases.js`, `trial.css`, `assets/fonts/` | Offline participant instrument and the six constructed cases. |
| `README.md` | This overview. |
| `facilitator_script.md` | Read-aloud script, run-of-show, troubleshooting, and rules for Monday. |
| `case_matrix.md` | Facilitator answer key: correct diagnostic/action for each case, rationale, distractors, and fidelity notes. **Do not show participants.** |
| `response_sheet.md` | Printable paper run log and backup reconciliation checklist. |
| `packet_print.html` → `Solus_Trial_Facilitator_Packet.pdf` | Printable 8-page run packet generated from the same material. `packet_build_receipt.json` records the build and its checks. |
| `tools/analyze_trial.py` | (In `solus/tools/`) Validates an export and writes descriptive per-display metrics with no composite score. |
| `case_reference_checks.mjs` → `case_reference_checks.json` | 66/66 software reference checks of the six cases and their Solus-format labels against synthetic inputs. **Software check only — not participant data and not a trial result.** |
| `reference/` | Two synthetic fixtures used only by the reference checks: `c6_supplied_logs.jsonl` and `c4_synthetic_notice.txt`. |
| `tests/test_trial.mjs` | Headless-Chrome end-to-end test of the instrument and analyzer using synthetic software-test sessions (`P01`/`P02`). **Not trial data.** |

## Software checks already completed (not trial results)

- `node tests/test_trial.mjs` — passed (470 checks, 0 failed). It drives the instrument in headless Chrome, checks practice mode (zero storage writes, no export buttons), checks that session 1 starts with the baseline mock-up and session 2 with Separated Evidence, checks visible labels on every view, checks both downloads, exercises JSON and CSV analysis, and confirms zero external network requests and zero console errors. Its synthetic reason strings end in `(software test)`.
- `node trial/case_reference_checks.mjs` — **66/66** checks pass (`trial/case_reference_checks.json`). It imports the real `assets/js/media.js`, `trustcard.js`, `logs.js` and `explain.js` modules and checks synthetic inputs against the cases; it does not touch participant data and does not measure real-world accuracy.
- `python tools/build_trial_packet.py --skip-render` — verifies the generated 8-page packet PDF and receipt (14/14 checks; 940,985 bytes at the 2026-12-20 build).

The **real trial has not been run yet**. There are no participant data in this folder, and no trial results are claimed anywhere.

## After the real trial: analyze and store

Keep raw exports and paper sheets together in the local backup folder outside `solus/`. Run the analyzer from `solus/`; point `--out` and `--json` outside the project folder:

```powershell
python tools/analyze_trial.py "C:\path\to\Solus_Trial_Backups_2026-12-21\solus_trial_export_YYYYMMDD-HHMMSS.json" --out "C:\path\to\Solus_Trial_Backups_2026-12-21\analysis.md" --json "C:\path\to\Solus_Trial_Backups_2026-12-21\analysis.json"
```

The analyzer accepts JSON (preferred) or CSV. It validates schema, completion, two opposite-ordered blocks, six unique cases per block, a different case order in the second block, and alternation. It then reports **separate** metrics for the two displays:

- diagnostic accuracy, action correctness, both-correct rate, and action categories (`correct`, `over_trust`, `over_caution`, `other`);
- recognition of the two abstention cases (C2 and C3) and how many participants recognized both;
- mean/median confidence overall and split by whether the diagnostic answer was correct;
- time per case; per-case counts; paired within-person differences (Separated Evidence minus Single Trust Score);
- final preference mapped to the actual view using each session's alternating start order;
- optional anonymous comments, verbatim.

It does **not** compute a combined score, does **not** pool the displays into one "trust" number, and does **not** run significance tests. With n=8–10, describe counts and denominators, not "proof" or "accuracy of Solus".

## Post-trial checklist

- [ ] Final JSON `sessionCount` equals the number of completed real sessions (8–10 target) and matches the paper run log.
- [ ] Every session has 12 responses; order starts alternate; second-block case order differs.
- [ ] JSON and CSV backups are stored locally outside `solus/`; raw files are unedited; paper sheets are kept with them.
- [ ] Practice, automated test, and incomplete sessions are excluded and documented as excluded.
- [ ] Analyzer report has no validation errors; note any warnings and deviations (interruptions, cleared storage, extra/fewer participants, role mix).
- [ ] Comments reviewed for names or identifying details before any quotation.
- [ ] Team agrees on a short factual summary (date, setting, n, constructed cases, no composite score). Only then decide whether to add real results to the competition paper; if the paper changes, rebuild and re-verify it (25/25 checks, 11 pages) and keep the raw data out of the PDF.
- [ ] Do not upload raw exports or participant comments to the Solus website, public repositories, or the competition video/content. No photos or audio of participants.

## Rebuild the printable packet

From `solus/`:

```powershell
python tools/build_trial_packet.py                # render packet_print.html → PDF and verify
python tools/build_trial_packet.py --skip-render  # re-verify the existing PDF only
```

The builder uses headless Chrome or Edge (set `SOLUS_CHROME` to override), reads the PDF back with `pypdf`, and writes `trial/packet_build_receipt.json`. Edit `trial/packet_print.html` and the matching Markdown docs, then rebuild.

## Non-negotiables

- No hints, no reading answers over a shoulder, no revealing the answer key before the final preference is submitted.
- No naming participants in the comment box; no photos, audio, or video of participants.
- No editing raw exports; no making up missing answers; no counting practice, test, or incomplete sessions.
- No claim that the trial measures Solus accuracy, proves the approach, or represents all students/teachers.
- No publication of participant data anywhere.
