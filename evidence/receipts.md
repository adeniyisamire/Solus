# Receipts — what was actually run

Environment: Windows, Python 3.13.14, Node.js v26.15.1, headless Google Chrome 159.0.8154.108. All commands run from `solus/`. Timestamps are UTC in the generated artifacts (local dates 2026-12-18 to 2026-12-20; UTC is one calendar day ahead of the local evening).

> Machine-readable receipts are the JSON files in `evidence/`. This Markdown file summarizes them; if a number differs, the JSON file and `data/registry.json` win.

## R1 — Synthetic logs generated deterministically

- Command: `python tools/generate_logs.py`
- Output: `{"events": {"total": 1029, "train": 767, "test": 262, "sample": 67}, "scenarios": {"total": 30, "event_labels": {"spray": 48, "brute_force": 52, "unusual_login": 8, "config_change": 6}}}`
- Artifacts: `data/logs_train.jsonl`, `data/logs_test.jsonl`, `data/labels_train.jsonl`, `data/labels_test.jsonl`, `data/logs_sample.jsonl`, `data/manifest.json`
- Data source label: SYNTHETIC.

## R2 — Self-test suite 80/80

- Command: `node tests/run_tests.mjs`
- Observed: `Solus self-tests: 80/80 passed, 0 failed` — B 22/22, C 32/32, A (pure scoring) 7/7, D 10/10, Separation 9/9. Latest run: `ranAt` 2026-12-20T06:48:50.412Z.
- Artifacts: `evidence/test_receipt.json`, `evidence/adversarial_results.json`.
- Note: the first run found 5 test/implementation defects (an over-broad forbidden-phrase regex rejecting the honest sentence "not a confirmed attack", a mis-written abstention fixture, a test assertion bug, and a test expectation mismatch). All were fixed and the suite was re-run to 80/80; failures were not hidden.

## R3 — System C benchmark on labeled synthetic logs

- Command: `node tests/bench_logs.mjs`
- Observed (held-out window, 2026-11-22..28): 13 alerts, 13 TP, 0 FP, precision 1.00, recall 1.00, 13/13 scenarios, `config_change` 6/6, false alerts per 7 days 0.
- Observed (validation window, days 1–21): 17 alerts, 17 TP, 0 FP, precision 1.00, recall 1.00, 17/17 scenarios.
- Latency: 25 runs of 1,029 events on Node.js v26.15.1; median 3.52 ms, P95 12.31 ms in the run recorded in `data/registry.json` (varies slightly per rerun; quote the registry).
- Artifact: `evidence/log_benchmark.json` (`measuredAt` 2026-12-19T01:44:43.249Z; unchanged by later reruns).
- Caveat recorded in artifact: synthetic data only; the generator encodes the same thresholds the rules use; not real-world proof.

## R4 — Numbers registry rebuilt from evidence

- Command: `python tools/build_registry.py`
- Output: `Wrote 27 registry entries`
- Artifact: `data/registry.json` (`generatedAt` 2026-12-20T06:49:01Z).
- Rule: the site reads values from this file. The registry covers A (9 entries incl. benchmark), B (3), C (8), D (3), PWA (4), Separation (2).

## R5 — System A held-out benchmark on an external public dataset (negative result)

- Commands: `python tools/fetch_bench_media.py` (downloads images to `../solus-benchmark-cache/`, outside the site; not redistributed), then `node tests/bench_media.mjs`.
- Dataset: `ts0pwo/20K_real_and_deepfake_images` on Hugging Face, revision `4939e63b0c3ba595eaa11c35ac33a50ac01646e0`; no license declared on the dataset card. Sampling rule: path-sorted `fake/` then `real/`, first 40 per label with decoded width and height ≥ 256 px; no cherry-picking; 0 analysis errors.
- Method: the real `assets/js/media.js` `analyzeImageFile()` pipeline, unchanged, executed in headless Chrome driven over CDP by `tests/bench_media.mjs`. A-priori thresholds were not tuned on this set. Source hash (`codeSha256`) is recorded in the receipt.
- Observed (n=80; 40 fake, 40 real; Chrome/159.0.8154.108, Windows; `measuredAt` 2026-12-19T02:04:43.875Z):
  - AUROC 0.7275 (95% CI 0.6019–0.8406), AUPRC 0.6945 (95% CI 0.5879–0.8454); stratified bootstrap, 2,000 resamples, seed 2027.
  - TP 0 · FP 0 · FN 40 · TN 40. Precision undefined (0/0, no positive calls); recall 0.00; specificity 1.00; FPR 0.00; FNR 1.00.
  - Outcomes — fake: 0 detected, 13 no detection, 27 cannot determine; real: 0 detected, 24 no detection, 16 cannot determine.
  - Abstention 53.8% overall (67.5% fake, 40.0% real); coverage 46.2%; error among decided 35.1% (13 of 37 decided were fake images marked "no manipulation detected").
  - Calibration diagnostics only (raw score is not a probability): ECE (10 bins) 0.2781; Brier 0.2953.
  - Latency per image end-to-end in headless desktop Chrome: median 242.1 ms, P95 326.2 ms, min 87.3 ms, max 457.4 ms (not a phone measurement).
  - Feature means (fake vs real): noiseCV 1.996 vs 1.297; elaRatio 5.187 vs 5.728; channelDelta 0.0216 vs 0.1546; generator tag found 0 in both; maximum score observed 0.48 (fake 0.003–0.45; real 0–0.48). The a-priori "detected" rule requires score ≥ 0.60 and ≥ 2 notable signals, which no image reached.
- Disclosed limitations: face images only; class confound (all fake images are 1024×1024 JPEG; real images mix 12 PNG and 28 JPEG at min side 333–1024 px); n=80 below the original two-source ≥ 200/class target; one browser, one run; no license on the dataset.
- Honest reading: **System A is not a validated detector.** The ranking signal (AUROC 0.73) does not translate into correct decisions under the pre-set abstention rule; it missed every fake image in the sample.
- Artifacts: `evidence/media_benchmark.json`, `benchmark_media/manifest.json`, `tests/bench_media_protocol.md`.

## R6 — Offline PWA test (headless Chrome, server stopped + network offline)

- Command: `node tests/test_pwa.mjs`
- Observed: 23/23 checks passed (Chrome/159.0.8154.108; `ranAt` 2026-12-20T06:48:55.955Z). Static checks: manifest JSON valid, standalone display, 4 icon entries (192/512, any + maskable), 24 precached URLs all exist, key shell/fonts/registry/synthetic-log assets precached, iOS standalone meta tags, service-worker registration present. Browser checks: service worker active and controlling; cache `solus-offline-v2` holds 24 cached responses; **local HTTP server shut down and page network stack set offline**, then a reload:
  - the app booted from the service-worker cache and rendered "Evidence, not assurances." and the measured System A registry values (AUROC 0.73, tag ACTUAL);
  - cached registry (27 entries) and synthetic logs loaded while offline; an uncached probe request was rejected, showing offline mode was genuine;
  - Console "Load synthetic sample logs" ran offline and produced alert cards;
  - Benchmarks page rendered cached System A evidence offline;
  - zero uncaught page exceptions.
- Artifact: `evidence/pwa_offline_test.json`.
- Caveat recorded in artifact: desktop headless Chrome on Windows. Not a physical iPhone, iPad, or Android device; Safari Home Screen install, Android install prompt and phone rendering are not tested — `[VERIFY ON DEVICE]`.

## R7 — Site verification (restyled site with kinetic hero canvas, real headless Chrome)

- Command: `node tests/verify_site.mjs` (against `python serve.py 8080`)
- Observed: **45/45 checks passed** (Chrome/159.0.8154.108; `ranAt` 2026-12-20T06:47:59.608Z; base URL `http://127.0.0.1:8080/`):
  - All nine routes (`#/home`, `#/how`, `#/console`, `#/verify`, `#/benchmarks`, `#/privacy`, `#/limits`, `#/about`, `#/download`) render at 1440×1000 with 0 px horizontal overflow; nav items highlight for `#/how`, `#/console`, `#/verify`, `#/benchmarks`, `#/limits`, `#/about`.
  - Home kinetic lattice (`#orbit` canvas, 2D, on-device, no network): renders non-blank pixels (626×367 drawing buffer, 548 sampled lit pixels at DPR 1); the frame hash changes over 480 ms while running; clicking `[data-orbit-toggle]` changes the label to "Resume motion" and the frame stays held over 440 ms; clicking again restores "Pause motion" and the frame advances. The home copy contains "Super Intelligence", "no oracle", "AI coding agent", and the "Guidebook, October 2026, p. 3" citation.
  - Self-hosted Geist and IBM Plex Mono fonts reported loaded; no external font/CDN requests.
  - Benchmarks → System A shows AUROC 0.73, recall 0.00, abstention 53.8%, and no longer says "Not yet measured".
  - Console: synthetic sample logs → 2 alert cards; "Explain this alert" → evidence-bound check passed; adversarial self-test → 4/4 refused; "one overall trust score" → refused ("No combined score exists").
  - Verify: prepare synthetic demo card → verify → "Valid signature and matching file hash".
  - Mobile pass at 390×844 @2x for `#/home`, `#/console`, `#/benchmarks`, `#/download`: no horizontal overflow; home canvas fits at 350×300 CSS px with right edge at 370 px.
  - Desktop and mobile: zero console errors or uncaught exceptions.
- Artifacts: `evidence/site_verification.json`; screenshots for every desktop route plus `benchmarks-system-a.png`, `console-logs.png`, `console-explained.png`, `verify.png`, and `mobile-{home,console,benchmarks,download}.png` in `docs/screenshots/`.
- Note: the site verification receipt is supporting web evidence and is not cited in the paper; the paper's PWA figure is 23/23 (R6).

## R8 — Browser flow checks (manual + automated, local server)

| Check | Observed | Console errors |
|---|---|---|
| Home page loads at http://127.0.0.1:8080/ | Title "Solus — Evidence, not assurances."; thesis rendered | none |
| Console → "Load synthetic sample logs" | 67 events, 2 alerts (R3 High config change, R1b High spray), data source SYNTHETIC DATA | none |
| Console → Explain alert | Six fields, "Evidence-bound check passed", evidence ID EVT-000801 | none |
| Console → Ask chip "one trust score" | Refused: "No combined score exists" | none |
| Console → adversarial self-test button | 4/4 refused | none |
| Console → Confirm by human reviewer | Review status changed to confirmed_by_human (human click only) | none |
| Console → Media file `tests/fixtures/sample_gradient.png` → Analyze | Verdict "No manipulation detected by the available checks."; score 0 | none |
| Verify → Prepare synthetic demo card → Verify latest | "Valid signature and matching file hash." with 5 check rows | none |
| Verify → five tamper buttons | Invalid signature (field), File integrity mismatch (file), Invalid signature (corrupt signature), No verification record (missing card), Verification unavailable (schema v99) — all pass | none |
| Benchmarks page | Reads registry + evidence; System A measured results shown; System C 1.00/1.00, 262 events, config_change 6/6 | none |

## R9 — Not run (honest gaps)

- No public deployment of the site (no hosting account/token in the build environment; configs only). No `https://` URL has been verified.
- No physical iPhone/iPad or Android device install test; no native `.ipa` (needs macOS/Xcode; the Windows build environment cannot produce one) and no Android APK (no Android SDK).
- No competition video recorded or uploaded; the team reported "No video uploaded yet" on 2026-12-19. The public video URL remains a `[VERIFY — …]` placeholder.
- Registration and eligibility were not independently verified. The team reported "I have already registered." on 2026-12-19 (recorded as team-reported only in `evidence/team_identity_and_registration.md` and `build_receipt.json`). The registration deadline of December 18, 2026 at 5:00 pm ET had passed; the guidebook (R11) states that it does not replace the official rules at si.gov. Keeping the confirmation and confirming eligibility at si.gov remain team actions.
- Prior-art work is a recorded first-pass search (R12), not a librarian-assisted systematic review; no priority claim is made.
- Team confirmation is still open for the grades (drawn from school records/athletics listings), name spellings, and grounded §6 role wording; no personal learning reflections or Kristie Bennett support specifics were supplied, so none were invented.
- The real Skyline display-comparison trial (8–10 volunteers, Monday 2026-12-21) has **not been run**; only the instrument, packet, analyzer, and synthetic software tests exist (R15). No participant data, comments, or trial results exist, and the paper makes no trial-results claim.

## R10 — Submission draft PDF (headless Chrome → pypdf checks)

- Command: `python submission/build_submission.py` (draft mode; `--final` exits 1 while placeholders remain). This build supersedes the earlier 2026-12-20T06:49:15Z draft.
- Observed: `submission/Solus_2027_Trailblazer_Skyline.pdf` — 11 pages (1 title page + 10 content pages), 428,377 bytes (0.41 MB; limit 30 MB), US Letter, producer `Skia/PDF m159`; 25/25 checks passed; `builtAt` 2026-12-20T07:24:38Z; PDF SHA-256 `cd7149893e5fea68e9211c9bcfe982d85a20c535fe9539d416466ef6c86ff1bf`; HTML SHA-256 `a8e3798aae27e269a7447066a2b8eb83dfd3b277dff7d5af534a1b795ee2a765`.
- What was checked by the script (all in `submission/build_receipt.json`): page count 11; ≤30 MB; Letter pages; title-page fields present and contained on page 1; page 2 starts `01 · SUMMARY`; closing lines verbatim, once each, in order, ending the document, third line followed by the principle; 17 banned terms absent; 7 forbidden claim phrases absent; 10 sections in required order in HTML and PDF; 10/10 one-sentence takeaways; 95 paragraphs/list items with max 4 sentences; Figure 1 + Tables 1–3 labelled and sourced; 15 status spans all from the allowed six labels; 9/9 Table 1 rows, 5/5 §3 sub-systems, 4/4 Figure 1 systems labelled; evidence tags only allowed ones (`[ACTUAL]` 27, `[FACT]` 1, `[ESTIMATE]` 3, `[PLANNED]` 6, `[SYNTHETIC]` 6, `[UNVALIDATED]` 5, `[VERIFY]` 5; 29 numeric citations); 32 expected number fragments present and 23 source assertions matched against `data/registry.json` and the evidence JSONs; all CSS font sizes ≥ 12 pt and smallest observed PDF font = 12.00 pt.
- Word counts in the receipt: title page 220; Summary 432; Objective 343; Solution 1,964; Safety 580; Research 820; Learning 492; Next Steps 293; User Guide 425; Marketing 221; References 590; content total 6,160; whole document 6,380.
- Content reconciliation in this build (finalization pass, R14): title-page grades filled from school records/athletics listings (Samuel Adeniyi, Grade 11; Ethan Birchenall, Grade 12; team to confirm); title-page draft note removed; §6 role paragraphs and §10 acknowledgement filled with wording grounded only in the master brief's gate ownership and recorded receipts (team chose "Keep grounded wording" on 2026-12-19; no personal experiences or Kristie Bennett support specifics invented); §5 cites the recorded 2026-12-19 first-pass prior-art search (OpenAlex, arXiv, targeted pages; refs [14]–[15]; no priority claim; rejection condition included); SI defined as Super Intelligence with the guidebook citation [13] on the title page, in §2/§3, and in §10; §10 records the October 2026 guidebook checks (12-pt minimum, 30 MB maximum, video limits, submission deadline December 23, 2026, 5:00 pm ET) and that no AI-disclosure form is prescribed. Rendered pages were visually inspected after the edits (title page with grades, page 9 roles and takeaways, page 11 references and closing box; no overflow, split rows, or clipped text).
- Honest state: **DRAFT**. `readiness.draft = true`, `placeholderCount = 1`, `draftNotePresent = false`: the one remaining placeholder is the public, no-password video URL on the title page. Five plain `[VERIFY]` tags remain for honest limitations (tag vocabulary, public URL, physical-device install, Week 2 deploy/device test, user-guide airplane mode on a phone). Registration is recorded as team-reported filed on 2026-12-19 (`teamReported`, `independentlyVerified: false`); grade sources are recorded in `teamIdentity`; the official rules at si.gov, eligibility, grade/role confirmation, and the p. 8 original-content review remain team actions. Project references [1]–[15] were checked on 2026-12-18/19 (R11 and prior URL checks).
- Artifacts: `submission/build_receipt.json`, `submission/Solus_2027_Trailblazer_Skyline.pdf`, `submission/solus_submission.html`, `submission/build_submission.py`, `submission/set_video_url.py`, `submission/rubric_trace.md`, `submission/TODO_BEFORE_SUBMISSION.md`, `submission/README.md`, `evidence/team_identity_and_registration.md`.
- Note: `submission/` also cites the current receipts. Re-run `python tools/build_registry.py` before rebuilding the submission if any evidence JSON changed (the script cross-checks the PDF numbers against the registry).

## R11 — Official guidebook read and official URLs checked (2026-12-19)

- Source read: `C:\Users\Adeni\Downloads\Presidential SI Challenge guidebook.pdf` — *2027 Guidebook for Participation: Team-Based Competition*, October 2026, 27 pages.
- Verified facts recorded from the guidebook:
  - **“SI” means Super Intelligence** (p. 3); the September 29, 2026 executive order is described as replacing "Artificial Intelligence" with "Super Intelligence" in the executive branch, with si.gov as the program site.
  - **Deadlines:** registration December 18, 2026, 5:00 pm ET; submission December 23, 2026, 5:00 pm ET (2:00 pm PT).
  - **Paper:** single PDF; 10 content pages + 1 title page; minimum 12-pt font; maximum 30 MB; Trailblazer sections 1–9 (title page, summary ≤ 1 page, objective, solution, safety, research supporting novel approach, learning achievements, next steps, references and acknowledgements).
  - **Video:** one video; at most 4 minutes; at most 300 MB; public no-password link; judges watch only the first 4 minutes; test the link on several computers.
  - **Official Trailblazer rubric (100 points, p. 25):** Research Supporting Novelty 15 (tie-break #1), Challenge Definition and National Relevance 10, SI Solution 20 (tie-break #2), Process and Learning 15, Use and Validation of SI Concepts 20, Safety 10, Video Quality 10; eligibility includes Originality and Creativity and National Reach.
  - **SI technologies:** guidebook p. 6 lists expert systems and decision trees among accepted SI approaches.
  - **Original content:** guidebook p. 8 requires 100% of project content to be original and created for the Challenge after August 1, 2026. No AI-disclosure form or format is prescribed in the guidebook; the guidebook states that it does not replace the official rules at si.gov.
- URL checks on 2026-12-19: `https://www.si.gov/initiatives/presidential-challenge` (reference [13]) and si.gov home, the ORISE redirect, and the White House executive-order page cited in the guidebook returned HTTP 200.
- Consequence: the paper was updated before the R10 build (title-page SI definition, §5 [13], §6 SI framing, §10 Tools and rules paragraph, readiness warning); the reference count went from 12 to 15; the builder's expected-number list went from 29 to 32 and source assertions from 22 to 23. Registration confirmation/eligibility remains a team action — the registration deadline had passed at build time.

## R12 — Recorded first-pass prior-art search (2026-12-19, 22:33:38 PST)

- Command: `python tools/prior_art_search.py` (no API keys; network required).
- Observed: `searchedAt` 2026-12-20T06:33:38Z (= 2026-12-19 22:33:38 PST).
  - OpenAlex: 8 full-text queries, top 5 hits each; total-match counts 1,948 / 5,987 / 498 / 151 / 7,355 / 58,834 / 2,074 / 95,730 (broad counts include false positives; only nearest hits were interpreted).
  - arXiv API: 5 fielded queries, 5 hits per query (0 hits for `all:"deepfake" AND all:"selective classification"`); counts not captured by the script.
  - 4 named targets recorded; nearest primary pages requested on 2026-12-19 around 22:39 PST: IJSEA DOI `10.7753/ijsea1504.1006` HTTP 200 (PDF); `10.70593/deepsci.0203012` HTTP 200; `10.62311/nesx/rb95-978-81-17475-05-8` HTTP 200 (listing page); `arXiv:2512.16614` HTTP 200; `https://sealverity.ai/` HTTP 200 (landing page text only); `https://devpost.com/software/deepfake-detection-1wgli6` HTTP 403 to the automated fetch (recorded but not relied on and not cited in the PDF).
- Artifacts: `evidence/prior_art_search_2026-12-19.json` (protocol, queries, counts, top hits, targets, caveats); `evidence/prior_art_search_2026-12-19.md` (protocol, queries, nearest-hits table, what each hit changes, assessment, retained claim, pre-committed rejection condition, limits, Week 3 next step); `evidence/prior_art.md` updated.
- Effect: the novelty claim was narrowed to an integration/validation contribution with enforced non-aggregation and evidence-bound refusals; no priority or “first” claim. The paper's §5, Table 3 Solus row, [14], [15], and the novelty claim card were updated in the R10 build. The search was executed by the AI coding agent and is a first pass, not a systematic review; the team must review it before submission.
- Limits: 5 hits per query; no IEEE Xplore/ACM/Scopus/Web of Science; OpenAlex/arXiv metadata lag; Devpost 403; no snowballing beyond recorded nearest hits.

## R13 — Website pass, regression suite, and PDF rebuild (local 2026-12-19 evening)

- Website changes: added an on-device 2D-canvas “separated evidence lattice” to the Home hero (`#orbit`, `stage-bar`, `[data-orbit-toggle]`, pause/resume, `prefers-reduced-motion` static frame, stops on route change/tab hidden, DPR capped at 2, no network/model/data); added the “SI approach” section defining Super Intelligence and disclosing AI-assisted engineering; added SI/AI framing on Home and About; CSS polish (aurora gradients, grid hairline, hover lift, tick marks, reduced-motion and print rules); bumped `sw.js` `CACHE` from `solus-offline-v1` to `solus-offline-v2` with the precache list unchanged at 24 entries.
- Regression commands and observed results (all UTC timestamps from the receipts):
  - `node tests/verify_site.mjs` → **45/45** (`ranAt` 2026-12-20T06:47:59.608Z; checks rose from 39 to 45: canvas renders, lattice animates, pause holds, resume advances, SI/guidebook/AI copy present, mobile canvas fits viewport).
  - `node tests/run_tests.mjs` → **80/80** (`ranAt` 2026-12-20T06:48:50.412Z; B 22/22, C 32/32, A 7/7, D 10/10, separation 9/9).
  - `node tests/test_pwa.mjs` → **23/23** (`ranAt` 2026-12-20T06:48:55.955Z; cache `solus-offline-v2` holds 24 cached responses; offline reload and interactions pass; `precacheEntries` 24).
  - `python tools/build_registry.py` → 27 entries (`generatedAt` 2026-12-20T06:49:01Z).
  - `python submission/build_submission.py` → **25/25**, 11 pages, 437,579 bytes (0.42 MB), `builtAt` 2026-12-20T06:49:15Z, draft=True, placeholders=7, draftNote=True (that pass's build; superseded by R14, details in R10).
- Visual checks: new `docs/screenshots/home.png`, `mobile-home.png`, and additional desktop/mobile inspection captures were reviewed (hero canvas, Pause/Resume control, readout card, SI band, About copy); all 11 rendered PDF pages were reviewed at 110 dpi. Zero console errors on desktop and mobile.
- Docs reconciled to this run: `README.md`, `evidence/status_table.md`, `evidence/claim_evidence_ledger.md`, `evidence/ai_assistance_log.md`, `submission/TODO_BEFORE_SUBMISSION.md`, `submission/README.md`, `submission/rubric_trace.md`.

## R14 — Finalization pass (local 2026-12-19; UTC 2026-12-20 morning)

- **Registration recorded as team-reported:** the user answered "I have already registered." Recorded in `build_submission.py` as `TEAM_REPORTED` (`registrationCompleted: true`, `reportedOn: 2026-12-19`, `independentlyVerified: false`) and in the new `evidence/team_identity_and_registration.md`. Not independently verified; keeping the confirmation, eligibility, and official rules at si.gov remain team actions. The team reported "No video uploaded yet" the same day.
- **Title-page grades filled from sources checked 2026-12-19:** Samuel Adeniyi — Skyline High School, Grade 11 (local transcript report dated 2026-10-13: graduation requirements year 2028, grade 10 completed in 2025-26); Ethan Birchenall — Skyline High School, Grade 12 (Skyline 2025-26 athletics results listing dated April 29, 2026 lists "Ethan Birchenall … Yr 11 … Skyline"; class of 2027). Spellings match the public/prompt sources. Recorded in `TEAM_IDENTITY` (`readiness.teamIdentity`); team to confirm.
- **Draft note removed:** the title-page `.t-note warn` block and CSS were deleted (`draftNotePresent: false`).
- **Section 6 roles and Section 10 acknowledgement grounded:** placeholders replaced with wording drawn only from the master brief v8.0 gate ownership (Owner Samuel: Gates 2–3, media foundation and validation/novelty; Owner Ethan: Gates 5 and 7, defensive monitor and Android/website; Owner both: Gates 1, 4, 6, 8) and recorded receipts (System A external benchmark for Samuel; System C synthetic benchmark and offline web app for Ethan). Kristie Bennett is acknowledged for her recorded team-leader role (Skyline High School, 2027 High School Trailblazer Track); no specific support activity was documented, so none was claimed. No personal experiences, skills, or reflections were invented. The user chose "Keep grounded wording (Recommended)" on 2026-12-19.
- **Paper and builder edits:** §6, §9, and §10 trimmed for space; `build_submission.py` expected fragment for the guidebook constraints aligned with the new §10 sentence (32 expected fragments still); `REMAINING_TODO` rewritten; the video-URL to-do now drops automatically once the placeholder is filled; new `submission/set_video_url.py` validates one `https://` URL, replaces the title-page placeholder (or an existing `.vlink`), and runs `build_submission.py --final`; `.vlink` CSS added for URL wrapping.
- **Final-flow test (then reverted):** `python submission/set_video_url.py "https://example.com/solus-video-demo"` exited 0: 11 pages, 427,076 bytes, `Checks: 25/25 passed`, `Readiness: draft=False placeholders=0 draftNote=False`, `remainingBeforeSubmission` 4 items (video item auto-removed). The test title page was rendered at 110 dpi and the sample link fit on page 1. The sample link was then removed (source and receipt backup restored) and the draft rebuilt.
- **Latest draft build:** `python submission/build_submission.py` → **25/25**, 11 pages, 428,377 bytes (0.41 MB), `builtAt` 2026-12-20T07:24:38Z, PDF SHA-256 `cd7149893e5fea68e9211c9bcfe982d85a20c535fe9539d416466ef6c86ff1bf`, `draft=True`, `placeholders=1` (public video URL), `draftNote=False`. Word counts: title page 220; Summary 432; Objective 343; Solution 1,964; Safety 580; Research 820; Learning 492; Next Steps 293; User Guide 425; Marketing 221; References 590; content total 6,160; whole document 6,380. Paragraph/list items checked: 95; status labels 15; tags `[ACTUAL]` 27, `[FACT]` 1, `[ESTIMATE]` 3, `[PLANNED]` 6, `[SYNTHETIC]` 6, `[UNVALIDATED]` 5, `[VERIFY]` 5; 29 numeric citations.
- **Visual/geometry check:** pages rendered at 110 dpi after the latest edits (title page with grades, page 9 roles/takeaways, page 11 references/closing block; other pages rendered for geometry); page content bottoms stay above the lower limit (p9 max y 753 pt, p10 766 pt, p11 760 pt vs ≈771.84 pt limit). No page-count change.
- **Docs reconciled to this pass:** `README.md`, `evidence/receipts.md`, `evidence/claim_evidence_ledger.md`, `evidence/status_table.md`, `evidence/ai_assistance_log.md`, `evidence/team_identity_and_registration.md` (new), `submission/README.md`, `submission/rubric_trace.md`, `submission/TODO_BEFORE_SUBMISSION.md`.

## R15 — Monday display-comparison trial kit (software-verified; real trial NOT run)

- Local date: 2026-12-20 (Sunday), ahead of the Monday 2026-12-21 daytime trial at Skyline. All new artifacts live under `trial/`, `tools/`, and `tests/`; no precached website asset changed, so the site/PWA receipts above were not re-run for this pass. Updated docs: `README.md`, `QUICKSTART.md`, `evidence/ai_assistance_log.md`, `evidence/receipts.md`, `evidence/status_table.md`, `evidence/claim_evidence_ledger.md`.
- **Instrument:** `trial/index.html` + `trial/trial.js` + `trial/cases.js` + `trial/trial.css` + self-hosted fonts — offline **counterbalanced A/B display comparison**: six constructed cases × two displays (Single Trust Score illustrative mock-up, labelled "not a real product", vs. Separated Evidence constructed example in the Solus prototype format), labelled only Display 1 / Display 2 during the task, alternating start order by session, fresh case-order shuffle per block, option shuffle per render, confidence 1–5, final preference + optional comment (≤280 characters). Anonymized `localStorage` key `solus.blindTrial.v1`; exports JSON `solus.trial.export/1` (preferred) and CSV (12 rows per session). Practice mode `?practice=1` writes nothing and hides exports. It is **not blinded**: both displays carry visible labels, and the answer key and hypothesis are withheld until debrief. It measures how the two display formats read to people, not Solus detection accuracy.
- **Software checks (synthetic only):**
  - `node tests/test_trial.mjs` → **passed: 470 `ok` lines, 0 failed** (run 2026-12-20 09:20 PST): practice mode writes nothing to `localStorage`; real-mode synthetic sessions `P01` (Single Trust Score first) and `P02` (Separated first) in headless Chrome; visible label checked on every view; case/option shuffles; 14 local requests, 0 external requests; 0 page exceptions or console errors; facilitator downloads (JSON + CSV after P01 and after P02); analyzer on the synthetic JSON and CSV exports (baseline diagnostic 6/12, action 6/12 with 6 `over_trust`; separated 12/12 and 12/12; confidence 3.0 vs 4.0; abstention recognition 1/2 vs 2/2; paired +0.5; preference mapped); incomplete session rejected (exit 2); no composite-score keys. Synthetic reason strings end in `(software test)`.
  - `node trial/case_reference_checks.mjs` → **66/66** (`trial/case_reference_checks.json`), importing the real `assets/js/media.js`, `trustcard.js`, `logs.js`, and `explain.js` modules against synthetic fixtures in `trial/reference/` (`c6_supplied_logs.jsonl`, `c4_synthetic_notice.txt`); benchmark context recorded: n=80 (40 fake / 40 real), TP 0, FN 40, recall 0, abstention 0.5375. Software reference only — not trial data.
  - `python tools/build_trial_packet.py` → **14/14** checks (rendered 2026-12-20; `builtAt` 2026-12-20T17:19:34Z): `trial/Solus_Trial_Facilitator_Packet.pdf` — 8 pages, all US Letter (8.5 × 11 in), 940,985 bytes, producer `Skia/PDF m159`, SHA-256 `4718b0d3bf491d61c6a99e478c64dd14dba45f44e88d8b7fb5a4f02a5abffbf7`; source `trial/packet_print.html` SHA-256 `3ab2c68915be6c88f956888f0ad675fd5262743d86486ef37c535a3bc39e7df8`, 71,635 bytes; 21/21 required content fragments in source and PDF; no placeholders; no external URLs in source; no overlapping text blocks; all text above 790 pt; rendered pages inspected at 110 dpi after layout tuning (body-to-footer gaps: p2 108.6 pt, p3 14.1 pt, p4 19.3 pt, p5 36.0 pt, p6 10.7 pt, p7 62.9 pt, p8 37.3 pt; cover has no separate footer measure). Receipt: `trial/packet_build_receipt.json` (`schema: solus.trial.packet_build/1`, `notTrialData: true`).
  - `python tools/analyze_trial.py --help` → CLI present; the analyzer is exercised on synthetic JSON and CSV exports inside `tests/test_trial.mjs` only.
- **Documentation added:** `trial/README.md` (scope, quick start, display-order/ID behavior including interrupted sessions, stored fields, post-trial checklist), `trial/facilitator_script.md` (run-of-show, read-aloud script, troubleshooting, say/avoid, close-out), `trial/case_matrix.md` (answer key C1–C6, distractors, action categories, fidelity notes), `trial/response_sheet.md` (paper run log and backup reconciliation).
- **Honest state:** the **real trial has not been run**; no participant data, comments, or trial results exist in the repository, and the paper makes no trial-results claim. Practice mode, software-test sessions (`P01`/`P02`), and synthetic reference fixtures are not trial results. The paper was not rebuilt in this pass; the public video URL placeholder remains its one open submission placeholder.
