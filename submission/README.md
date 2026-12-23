# Submission folder — 2027 Presidential SI Challenge (High School Trailblazer Track)

**File to submit:**
`Solus_2027_Trailblazer_Skyline.pdf` — 11 pages (1 title page + 10 content pages), US Letter, 12-pt minimum body text, 435,570 bytes = 0.42 MB (limit: 30 MB, single PDF).

**Current state: FROZEN final build (`draft: false`, 0 placeholders, `readyForSubmission: true`); team-confirmed current packet on 2026-12-22, with the team noting it is “outdated probably.” No rebuild is authorized.**
The PDF passes all 25 mechanical checks in `build_receipt.json` (`builtAt` 2026-12-22T22:10:29Z, `--final` build). The public video link on the title page is `https://sendvid.com/vhax9n3t` (3:54.67 stream, no login; Sendvid re-encodes playback to 720p from the 1080p master); the team confirmed this link and the master as the current video on 2026-12-22. Every page was reviewed in `../PACKET_REVIEW_PROVISIONAL.md`: the paper predates the current beta (`111/111` self-tests, `27/27` offline checks / 30 cached files, no backend/no public URL), and a legacy pre-beta public site is live. If the team later wants those statements fixed, that requires explicit rebuild authorization.

Filled items and disclosures:

- **Video:** 234.63 s master MP4, 42,205,476 bytes (40.25 MiB; limits: 4 minutes, 300 MB), 1920×1080 H.264 yuv420p 30 fps + AAC mono. Visuals are a live local Chrome capture of Solus with a runtime-injected caption/cursor/spotlight overlay; narration is synthetic text-to-speech (Microsoft Zira Desktop); demo samples only and no benchmark images. Disclosed in §10 and `evidence/ai_assistance_log.md`.
- **Grades:** Samuel Adeniyi — Skyline High School, Grade 11; Ethan Birchenall — Skyline High School, Grade 12. Sources are recorded in `evidence/team_identity_and_registration.md`; the team should confirm the grades and spellings.
- **Draft note:** removed from the title page.
- **Section 6 roles and Section 10 acknowledgement:** Samuel and Ethan are described only through the master brief's gate ownership and recorded receipts (System A benchmark for Samuel; System C and the offline web app for Ethan); Kristie Bennett is acknowledged for her recorded team-leader role. No personal experiences or support activities were invented. The team chose **"Keep grounded wording"** on 2026-12-19.
- **Registration:** team-reported filed on 2026-12-19 ("I have already registered"); not independently verified. Official eligibility and the current rules at si.gov remain the team's responsibility.

To update the video link (if ever needed), run:

```powershell
# from solus/
python submission/set_video_url.py "https://<public-video-link>"
```

That script replaces the title-page link, then runs `python submission/build_submission.py --final`, which exits 0 only when all 25 checks pass and no placeholder or draft note remains.

Official-guidebook status (checked 2026-12-19; live re-check 2026-12-22 in `../evidence/official_rules_check_2026-12-22.md`): the October 2026 *2027 Guidebook for Participation* defines "SI" as Super Intelligence, lists registration (December 18, 2026, 5:00 pm ET) and submission (December 23, 2026, 5:00 pm ET / 2:00 pm PT) deadlines, the page/font/size/video limits, and the rubric; it does not prescribe an AI-disclosure form and states that it does not replace the official rules at si.gov. **Live official deadlines conflict:** on 2026-12-22 ORISE timeline/FAQ pages listed registration December 23 and submission **December 28, 2026, 5:00 pm ET**, while `si.gov` still said registration through December 18. The paper's December 23 citation is accurate to the guidebook. Contact `SI.Challenge@doe.gov` immediately and plan to the earliest stated deadline (Dec 23, 2026 5:00 pm ET / 2:00 pm PT) until confirmed. The team must still confirm eligibility/consent, review AI-assisted content against the p. 8 original-content rule, and check si.gov before submitting. See [`TODO_BEFORE_SUBMISSION.md`](TODO_BEFORE_SUBMISSION.md), [`../SUBMISSION_CHECKLIST.md`](../SUBMISSION_CHECKLIST.md), and [`../OUTSTANDING_INFORMATION_REQUEST.md`](../OUTSTANDING_INFORMATION_REQUEST.md).

## Files

| File | What it is |
|---|---|
| `Solus_2027_Trailblazer_Skyline.pdf` | Final rendered paper (generated; do not hand-edit). |
| `solus_submission.html` | Editable source for the PDF. Self-contained: fonts are loaded from `submission/fonts/`, no network access. |
| `build_submission.py` | One-command renderer + verifier. Renders with headless Chrome, reads the PDF back with pypdf, writes `build_receipt.json`. |
| `set_video_url.py` | Inserts the public video URL on the title page and runs the `--final` build; prints the remaining checklist if anything is still open. |
| `build_receipt.json` | Machine-readable receipt from the last build: page count, size, SHA-256 hashes, word counts, font sizes, all 25 check results, readiness, placeholder list, remaining to-do. |
| `rubric_trace.md` | Internal trace (not in the PDF): maps sections to the official Trailblazer rubric, checks, and receipts. |
| `TODO_BEFORE_SUBMISSION.md` | Checklist of remaining team actions, deadlines, and `[VERIFY]` items, with the commands to finish. |
| `fonts/` | Self-hosted Geist (variable) and IBM Plex Mono 400/500 woff2 (SIL Open Font License), copied from `assets/fonts/`. |

## Rebuild and verify

Requirements: Python 3.13 with `pypdf`; Google Chrome or Microsoft Edge (set `SOLUS_CHROME` to override the path). No network access is needed.

```powershell
# from solus/
python submission/build_submission.py              # render + verify (draft mode: exit 0 if the 25 checks pass)
python submission/build_submission.py --final      # same, but exits 1 if any placeholder remains
python submission/build_submission.py --skip-render  # re-verify the existing PDF without re-rendering
```

The PDF is **generated** — edit `solus_submission.html`, never the PDF. Then update the claim ledger/README if a number or status changes, and re-run `python tools/build_registry.py` if any evidence JSON changed, because `build_submission.py` cross-checks the document's numbers against `data/registry.json`, the guidebook facts, and the evidence files.

## What `build_submission.py` checks (25 checks)

Layout and source mechanics:

1. Exactly 11 pages (1 title page + 10 content pages).
2. PDF ≤ 30 MB.
3. All pages US Letter (612 × 792 pt).
4. Title-page fields present: project title, subtitle, both team members with school and grade, team leader, public video link field, project-status card, evidence-label block, filename stem.
5. Title page fits on page 1 (no section 01 content on page 1).
6. Page 2 starts with `01 · SUMMARY`.

Required content and language rules:

7. Closing lines verbatim, each once, in order, and at the very end of the last page.
8. The third closing line is followed by the principle sentence ("Solus does not tell you what to trust. It shows you what the evidence supports.").
9. None of the 17 banned terms from the writing rules appear in the PDF text.
10. None of the forbidden claims (`100% accurate`, `detects all deepfakes`, `proves a person is lying`, `prevents all attacks`, `government-approved`, `confirmed attack`, `AI detects it`) appear.
11. All 10 sections appear in the required order in the HTML.
12. All 10 section headings appear in the PDF in the required order.
13. Every section opens with exactly one takeaway sentence.
14. Every paragraph and list item is ≤ 4 sentences (reference entries are exempt from the paragraph rule; 94 paragraphs/list items checked, maximum 4).
15. Exactly one figure (Figure 1), labelled and citing its source.
16. Exactly three tables (Table 1–3), labelled and citing their sources.
17. Only the six allowed status labels are used in status spans.
18. Table 1 in the Solution lists 9 built items, each with a status label.
19. All five Solution sub-systems (3.1–3.5) carry a status label.
20. Figure 1 labels all four systems with a status label.
21. Only the seven allowed evidence tags appear in brackets (numeric citations like `[1]` are allowed; `[VERIFY]` tags are counted separately from the `[VERIFY — …]` placeholders tracked under readiness).

Numbers and typography:

22. 44 expected numbers/strings are present in the PDF text (System A benchmark, System B/C/D results, separation, suite, PWA, dataset revision, guidebook facts: SI = Super Intelligence, single PDF 11 pages, 12-pt minimum, 30 MB maximum, video limits, submission deadline December 23, 2026, 5:00 pm Eastern Time).
23. 25 source assertions confirm those display strings match `data/registry.json` and the evidence JSON files.
24. Every declared CSS font size is ≥ 12 pt (12, 12.5, 13, 14, 16.5, 19, 64 pt).
25. The smallest font size actually observed in the PDF is 12.00 pt (Chrome reports it as 16.0 units at the 96/72 scale).

The receipt also records:

- SHA-256 of the PDF (`9e1b19a4b588c434c832f6a2c276b3452f0cdb1e4a38ed1fe8b5fb39f7819852`) and HTML (`eb1f6ca7392ab4ad8f41537aa62aa8be8ec701b67b386265a3d13e7091fc39a1`) at the latest final build; read `build_receipt.json` for current values after any later rebuild; bytes; page count; producer; first line of page 2; last line of the last page.
- Word counts per section (latest final build: title page 215; Summary 437; Objective 293; Solution 2,131; Safety 626; Research 861; Learning 560; Next Steps 286; User Guide 448; Marketing 208; References 676; content total 6,526; whole document 6,741). The final fits the 10-page content limit at ≥ 12 pt with the video link inserted.
- Readiness: `draft: false`, `readyForSubmission: true`, `placeholderCount: 0`, `draftNotePresent: false`; `teamReported.registrationCompleted: true` (team-reported 2026-12-19, `independentlyVerified: false`); `teamIdentity` records both grades with their sources; `remainingBeforeSubmission` lists the human follow-ups below.
- Evidence-tag counts in the latest PDF: `[ACTUAL]` 29, `[FACT]` 1, `[ESTIMATE]` 3, `[PLANNED]` 6, `[SYNTHETIC]` 6, `[UNVALIDATED]` 7, `[VERIFY]` 5; 34 numeric citations; 17 numbered references.

## What the script does **not** check (human work still required)

- That the grades, spellings, role summaries, and team-leader acknowledgement are truthful; grades come from school records/athletics listings and the team must confirm them, and the role wording is grounded in the master brief's gate plan and receipts rather than personal testimony.
- That the public video link `https://sendvid.com/vhax9n3t` opens in a private browsing window without login on several computers; this machine verified the public page (HTTP 200, no login), a fresh incognito profile, the assembled master at 3:54.63 / 40.25 MiB, and the Sendvid stream at 3:54.67 / 12,124,983 bytes, but a second computer/network test by the team is still required.
- Registration acceptance (team-reported filed 2026-12-19; not independently verified), eligibility/consent compliance, or the current official rules/deadline conflict at si.gov (`../evidence/official_rules_check_2026-12-22.md`).
- That the paper's build-time claims (`111/111`, `27/27`, 30 cached files, no backend/no public URL) match the current beta or live legacy site; the review in `../PACKET_REVIEW_PROVISIONAL.md` documents the mismatch, and no rebuild is authorized.
- Whether the team judges every AI-assisted element to satisfy the guidebook p. 8 original-content rule (100% original, created for the Challenge after August 1, 2026).
- Currency and accuracy of external facts and reference URLs (checked 2026-12-18/19; re-check before submission).
- Whether the recorded first-pass prior-art search changes the novelty claim if extended; the paper correctly discloses it is not a systematic review and makes no priority claim.
- Physical-device installation of the web app (marked `[VERIFY]`; tested only in headless Chrome).

## Build provenance

- Rendered by `python submission/build_submission.py` with headless Chrome 159 on Windows (`Skia/PDF m159`), no PDF header/footer.
- Latest build receipt: `submission/build_receipt.json` (`builtAt` 2026-12-22T22:10:29Z; 25/25 checks passed; 11 pages; 435,570 bytes; PDF SHA-256 `9e1b19a4b588c434c832f6a2c276b3452f0cdb1e4a38ed1fe8b5fb39f7819852`; HTML SHA-256 `eb1f6ca7392ab4ad8f41537aa62aa8be8ec701b67b386265a3d13e7091fc39a1`; read the receipt for current values after any rebuild).
- The final flow was run on 2026-12-22 with the public video URL `https://sendvid.com/vhax9n3t`: `build_submission.py --final` produced a 25/25 final build at 11 pages with 0 placeholders and `draft: false`. The PDF is readable and was inspected for page count and mechanical checks; the earlier layout was visually inspected at 110 dpi (title page with grades, page 9 roles and takeaways, page 11 references and closing box).
