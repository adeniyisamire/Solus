# Rubric trace (internal working document — NOT part of the submitted PDF)

This file maps each requirement and rubric area to where it is answered in `Solus_2027_Trailblazer_Skyline.pdf`, which receipt backs each claim, and what remains open. It is deliberately excluded from the 10-page PDF. The machine-readable companion is `build_receipt.json`; the editable source is `solus_submission.html`.

Last draft build: 2026-12-20T07:24:38Z (`builtAt` in `build_receipt.json`) — 11 pages (1 title + 10 content), 428,377 bytes (0.41 MB), 25/25 checks passed, **draft: 1 `[VERIFY — …]` placeholder remains (public video URL); title-page draft note removed**. PDF SHA-256: `cd7149893e5fea68e9211c9bcfe982d85a20c535fe9539d416466ef6c86ff1bf`; HTML SHA-256: `a8e3798aae27e269a7447066a2b8eb83dfd3b277dff7d5af534a1b795ee2a765`.

Official-guidebook inputs (read 2026-12-19; *2027 Guidebook for Participation: Team-Based Competition*, October 2026, 27 pp.; see `evidence/receipts.md` R11): "SI" means **Super Intelligence** (p. 3); registration deadline December 18, 2026, 5:00 pm ET; submission deadline December 23, 2026, 5:00 pm ET (2:00 pm PT); single PDF, 10 content pages + 1 title page, minimum 12-pt font, maximum 30 MB; video single, ≤ 4 minutes, ≤ 300 MB, public no-password link, judges watch only the first 4 minutes; required Trailblazer sections 1–9; official rubric 100 points (p. 25); expert systems and decision trees listed among SI technologies (p. 6); 100% original content created for the Challenge after August 1, 2026 (p. 8); guidebook does not prescribe an AI-disclosure form and does not replace the official rules at si.gov.

## 0. Official Trailblazer rubric mapping (100 points)

| Criterion (guidebook p. 25) | Points | Where answered in the draft PDF | Evidence / receipt | Remaining gap |
|---|---:|---|---|---|
| Research Supporting Novelty (**tie-break #1**) | 15 | §5 Research Supporting the Novel Approach; Table 3; Novelty Claim Card; references [5]–[11], [14], [15]; recorded search 2026-12-19 | `evidence/prior_art_search_2026-12-19.md/.json`; `evidence/prior_art.md`; `evidence/receipts.md` R12 | Team reviews the first-pass search; it is not a systematic review and makes no priority claim; Week 3 librarian-assisted extension optional |
| Challenge Definition and National Relevance | 10 | §1 Summary and §2 Objective: four sourced national statistics [1]–[4], the capability gap, who is affected (students, teachers, librarians, small newsrooms) | `evidence/claim_evidence_ledger.md` rows 21–24; `evidence/receipts.md` R11 (URL checks) | Re-check four source URLs/figures before submission |
| SI Solution (**tie-break #2**) | 20 | §3 Solution: Figure 1, Table 1, §3.1–3.5; narrow rule-based SI (Super Intelligence) framing; System A prototype, Systems B–D and separation built and verified; offline web app; §8 User Guide; §9 Marketing Plan | `data/registry.json`; `evidence/test_receipt.json` 80/80; `evidence/pwa_offline_test.json` 23/23; `evidence/media_benchmark.json`; `evidence/log_benchmark.json`; `evidence/site_verification.json` 45/45 | 1 placeholder left (public video URL); public URL not deployed (honest `NOT IMPLEMENTED`/`[VERIFY]` labels); team reviews AI-assisted content against guidebook p. 8 |
| Process and Learning | 15 | §6 Learning Achievements: five failed first-run tests fixed; System A negative result forced rewrites; per-system validation process; AI-agent role disclosed; grounded roles for Samuel (Gates 2–3), Ethan (Gates 5 and 7), Kristie Bennett (team leader); what the project learned about SI | `evidence/receipts.md` R2, R5, R6, R13, R14; `evidence/test_receipt.json`; `evidence/media_benchmark.json`; `evidence/ai_assistance_log.md`; `evidence/team_identity_and_registration.md` | Team chose "Keep grounded wording" on 2026-12-19; the team should read the paragraphs and substitute its own account if it differs |
| Use and Validation of SI Concepts | 20 | §3.1–3.5 and §5: rule-based expert-system approach, explicit signal formulas and thresholds, cryptographic verification, deterministic rules, template explanations with verifier/refusals, held-out external and synthetic benchmarks, calibration/abstention/selective-risk disclosures | `tests/run_tests.mjs`; `tests/bench_logs.mjs`; `tests/bench_media.mjs`; `tests/bench_media_protocol.md`; `evidence/*.json`; receipts R2, R3, R5 | System A is BUILT NOT VALIDATED (negative result); System C is synthetic only; real-device/real-log validation is future work |
| Safety | 10 | §4 Safety (defensive-only scope, privacy/data minimisation, cryptography and key handling, emotional safety and misuse, surveillance/no generation, explanation safety, consent/licensing/compliance honesty, residual risks); §7 Week 2 guardrails | `evidence/threat_model.md`; `evidence/data_boundary.md`; code CSP and local-only design | Residual risks disclosed; physical-device install untested `[VERIFY]` |
| Video Quality | 10 | Video not yet uploaded (team reported "No video uploaded yet" on 2026-12-19); title-page public video link is the one remaining placeholder `[VERIFY — insert the public, no-password video URL here before submission]`; the paper's closing lines and demo instructions are set | `submission/build_receipt.json` readiness placeholder list (1 item) | Team must record ≤ 4-minute / ≤ 300 MB video with real voices, upload to a public no-password link, test on several computers, run `python submission/set_video_url.py "https://..."` |
| **Eligibility (guidebook): Originality and Creativity; National Reach** | — | Original code, tests, evidence pack, site and paper; national problem framing in §1–§2; regional pathway in §7 and §9 | `evidence/ai_assistance_log.md`; `evidence/prior_art_search_2026-12-19.md`; `evidence/team_identity_and_registration.md`; paper §1, §2, §7, §9 | Registration is team-reported filed 2026-12-19 (not independently verified); confirm acceptance/eligibility and official rules at si.gov; review AI-assisted elements against the p. 8 original-content rule |

Note: the master prompt's 10-section order adds **08 User Guide** and **09 Marketing Plan** on top of the guidebook's nine required Trailblazer items (title page, summary, objective, solution, safety, research, learning, next steps, references and acknowledgements). Both extra sections are kept inside the 10-content-page limit and reinforce the SI Solution and Use/Validation criteria. The title page and section order match the prompt.

## 1. Submission identity and hard limits

| Requirement (guidebook + master prompt) | How the draft meets it | Receipt / check |
|---|---|---|
| Single PDF | `submission/Solus_2027_Trailblazer_Skyline.pdf` | `pdf.path` |
| 10 content pages + 1 title page | 11 pages total; page 1 is the title page; page 2 starts `01 · SUMMARY` | `page-count-11`, `content-starts-page-2`, `title-page-fits-page-1` |
| ≥ 12-pt font | CSS declares only ≥ 12 pt; observed PDF fonts ≥ 12.00 pt | `css-font-sizes-min-12pt`, `pdf-observed-min-font-12pt` |
| ≤ 30 MB | 0.41 MB (428,377 bytes) | `pdf-under-30mb` |
| Suggested title / filename | `Solus_2027_Trailblazer_Skyline.pdf`; title "SOLUS — Evidence, Not Assurances: Separated Evidence for Media Authenticity and Defensive Security" | `title-page-fields` |
| Title page fields | Project title, subtitle, both members (Skyline High School; Samuel Adeniyi Grade 11, Ethan Birchenall Grade 12), team leader (Kristie Bennett, Skyline High School), public no-password video link (1 placeholder left), project status card, evidence-label block; draft note removed | `title-page-fields` |
| Thesis (16 words, identical everywhere) | "Solus separates media-manipulation, file-integrity, and authorized security evidence — and never collapses them into one trust score." Placed on title page, Summary, site, README | manual check; ledger row 1 |
| Required section order | Prompt order in the PDF: Title page → 01 Summary → 02 The Objective → 03 The Solution → 04 Safety → 05 Research Supporting the Novel Approach → 06 Learning Achievements → 07 Next Steps → 08 User Guide → 09 Marketing Plan → 10 References and Acknowledgements. This covers all nine guidebook Trailblazer items plus the prompt's User Guide and Marketing Plan. | `section-order-html`, `section-order-pdf` |
| Closing lines at the end, verbatim, in order | Last lines of page 11: "Turn on airplane mode. Watch it still work." / "It will be wrong sometimes, and it will say so." / "Trust should be accessible. Our core detection tools are free to use." followed by "Solus does not tell you what to trust. It shows you what the evidence supports." | `closing-lines-verbatim-in-order-at-end`, `closing-third-line-followed-by-principle` |
| Third closing line used only if core tools are free | No payment mechanism exists; all core checks are free; "free forever" is not claimed | ledger row 26 |
| Video: single, ≤ 4 min, ≤ 300 MB, public no-password link, test on several computers | **OPEN** — the one remaining placeholder on the title page; video not uploaded yet | `readiness.placeholders` |
| Deadlines: registration Dec 18, 2026 5:00 pm ET; submission Dec 23, 2026 5:00 pm ET | Title page and §10 record the submission deadline; registration is team-reported filed 2026-12-19 (not independently verified) | team action — keep registration confirmation; confirm rules at si.gov — `TODO_BEFORE_SUBMISSION.md` §2 |

## 2. Auto-lose and compliance checklist

| Rule | Placement / handling | Check |
|---|---|---|
| Every figure and table labelled, sourced, consistent with registry | Figure 1 (architecture; source: media.js, trustcard.js, logs.js, explain.js, report.js; 9/9 separation checks); Table 1 (built items + status labels + receipts), Table 2 (System A benchmark; source: `evidence/media_benchmark.json`, registry `A.*`), Table 3 (prior-art comparison; bracketed references, registry) | `figures-labelled-sourced`, `tables-labelled-sourced`, `numbers-match-registry-and-evidence` |
| Original writing; sources cited; AI assistance disclosed | 15 numbered references with URLs; §10 "AI assistance" paragraph; full log in `evidence/ai_assistance_log.md`; role summaries grounded only in the master brief's gate plan and receipts, with no invented personal experiences. The guidebook does not prescribe an AI-disclosure form; the team must review AI-assisted content against the p. 8 original-content rule. | §10; `evidence/ai_assistance_log.md`; `evidence/team_identity_and_registration.md` |
| Banned words absent | 17 writing-rule terms checked in PDF text; 0 hits | `banned-words-absent` |
| No "100% accurate" or other forbidden claims | 7 phrases checked in PDF text; 0 hits | `forbidden-claims-absent` |
| No invented numbers | All display numbers traced to `data/registry.json` + evidence JSONs | `numbers-match-registry-and-evidence`, `source-receipts-match-document-strings` (32 expected values, 23 source assertions) |
| Video link opens in private window, no login, several computers | **OPEN** — the one remaining placeholder on the title page | `readiness.placeholders` |
| Media, provenance, security presented separately; no combined score | §3 introduces four separate modules; Figure 1 says "never summed or merged; a missing result stays null"; §3.5 separation; Table 1 separation row; D refuses composite scores; registry has 0 composite keys | `evidence/test_receipt.json` separation 9/9; ledger rows 7–9 |
| Security monitor described as authorized-log analysis, not live network protection | §3.3 first sentence ("never connects to a network…"), §4 defensive-only, Figure 1 input "authorized logs", §8 User Guide item 5 | ledger System C rows |
| Third closing line only if core detection tools are genuinely free | see above | ledger row 26 |
| Status label on every Solution item | Only the six allowed labels used in status spans (15 spans: 9 BUILT AND VERIFIED, 3 BUILT NOT VALIDATED, 1 PLANNED, 2 NOT IMPLEMENTED); Table 1 9/9 rows labelled; §3.1–3.5 headings labelled; Figure 1 4/4 systems labelled | `status-labels-only-allowed-six`, `table-1-every-built-item-labelled`, `solution-subsystems-each-labelled`, `figure-1-systems-labelled` |
| Evidence tags limited to the allowed set | `[ACTUAL]` 27, `[FACT]` 1, `[ESTIMATE]` 3, `[PLANNED]` 6, `[SYNTHETIC]` 6, `[UNVALIDATED]` 5, `[VERIFY]` 5; all other brackets are numeric citations `[1]`–`[15]` (29 numeric citations) | `evidence-tags-only-allowed` |
| Each section opens with a one-sentence takeaway | 10/10 takeaways are one sentence | `takeaway-one-sentence-each-section` |
| Paragraphs ≤ 4 sentences | 95 paragraphs/list items checked (reference entries exempt); max 4 sentences | `paragraphs-max-4-sentences` |

## 3. Section-by-section trace

### 01 · Summary (432 words; one-page limit met — shares page 2 with the start of §2)

- **Takeaway:** Solus is a free, working, offline web platform that keeps media-manipulation checks, file-integrity records, and authorized log analysis separate and never merges them into one trust score.
- **Thesis** quoted first.
- **Two national problems:** FTC >$10B fraud losses 2023, +14% over 2022 [1, FACT]; CNN ~$25M deepfake video-call scam 2024 [2, FACT]; IBM $4.88M average 2024 breach cost [3, FACT]; Verizon 68% of breaches involve non-malicious human element [4, FACT]. URLs verified HTTP 200 on 2026-12-18.
- **Systems A–D** described in one sentence each; no composite score; Solus described as "a narrow, rule-based SI system — automated signal checks, cryptographic verification, documented log rules, and template explanations, with no generative model."
- **Measured status:** 23/23 offline checks with server stopped + network disabled [ACTUAL]; System B 22/22; System D 10/10 + 4/4 adversarial refusals; System C synthetic precision/recall 1.00 [ACTUAL][SYNTHETIC]; System A negative result with AUROC 0.73, 95% CI 0.60–0.84, 0 of 40 fakes detected, 53.8% abstention, 35.1% error among 37 decided [ACTUAL]. Registry: `PWA.offline`, `B.selftest`, `D.*`, `C.test.*`, `A.heldout`, `A.threshold`, `A.abstention`.
- **Framing:** "Cannot determine" is a normal outcome; never identifies a person; never proves content is true; alerts are reasons for human review.
- **Evidence:** `data/registry.json`; `evidence/media_benchmark.json`; `evidence/log_benchmark.json`; `evidence/pwa_offline_test.json`.

### 02 · The Objective (343 words)

- **Takeaway:** one sentence — make separated, evidence-bound analysis usable by non-specialists at no cost, and show with measurements exactly when it works and when it does not.
- **≥ 3 well-sourced national statistics** across media manipulation and cybersecurity (4 used: FTC, CNN, IBM, Verizon; all [FACT], primary sources, numbered [1]–[4], URLs in §10).
- **Gap statement:** detectors return labels without integrity/log context; C2PA verifies only assets with a manifest; SIEM needs trained analysts; ordinary users are left with an unexplained number. Each maps to a reference ([5], [6], [8], [10]).
  - *Scope caveat:* "no file-integrity or log context" is a statement about the tools' scope, not a statistical claim; detector limitations are attributed to [8].
- **Closing:** "Solus tests whether three separated evidence systems plus a template-only explanation layer produce a more honest and useful result than one trust score." The phrase "than one trust score" names the comparison, not a composite metric; `build_submission.py` verifies no composite output exists.
- **Evidence:** references [1]–[4] (receipts.md; ledger rows 21–24).

### 03 · The Solution (1,964 words; pages 2–6)

- **Takeaway:** one sentence — a working static web platform with three independent evidence engines, a template-only explanation layer, and code-level rules that forbid merging their verdicts.
- **Architecture:** four modules DETECT (A), VERIFY (B), MONITOR (C), EXPLAIN (D); static site, no backend, no external fonts, service worker caches 24 files; offline test 23/23 [ACTUAL]. Narrow SI methods: deterministic signal measurement, a rule-based expert system, Web Crypto verification, and template generation with refusals; no generative model. **Figure 1** (plain-English diagram: three separate systems + explanation layer; inputs, outputs, "never summed or merged; a missing result stays null"). **Table 1** (9 built items, every row with a status label and receipt).
- **3.1 System A — DETECT [BUILT NOT VALIDATED]:** deterministic features A-EV-1..4 (noise CV over 32-px tiles, JPEG re-encode q=0.9 ELA ratio, RGB channel high-frequency delta, generator-name tag scan over first 128 KB); score 0.35·n1 + 0.30·n2 + 0.20·n3 + 0.15·n4; three outcomes with fixed thresholds (≥0.60 and ≥2 notable → detected; ≤0.30 and 0 notable → no detection; else Cannot determine; <256 px abstains; video 3–6 frames); no trained classifier; audio [PLANNED]; C2PA marker noted only [PLANNED]. **Table 2** reports the negative external result (n=80, 40 fake / 40 real, dataset revision 4939e63b, 0 errors, AUROC 0.73, AUPRC 0.69, TP 0 / FP 0 / FN 40 / TN 40, precision undefined 0/0, recall 0.00, specificity 1.00, abstention 53.8%, coverage 46.2%, error among 37 decided 35.1%, ECE 0.278, Brier 0.295 diagnostic only, latency median 242.1 ms / P95 326.2 ms), plus confound (fakes 1024×1024 JPEG; reals mix PNG/JPEG 333–1024 px) and "not recommended for consequential decisions". All numbers checked against registry `A.*` and `evidence/media_benchmark.json`.
- **3.2 System B — VERIFY [BUILT AND VERIFIED]:** SHA-256 + Ed25519 via Web Crypto, canonical JSON (sorted keys), schema `solus.trustcard/1`, five provenance statuses; valid card proves integrity only; 22/22 checks; browser demo stores non-exported CryptoKey in IndexedDB (`solus-keys`); Android Keystore / iOS Keychain, rotation, revocation [PLANNED]; IndexedDB not hardware-backed disclosed.
- **3.3 System C — MONITOR [BUILT AND VERIFIED] [SYNTHETIC]:** supplied logs only, USER-PROVIDED LOGS or SYNTHETIC DATA labels; rules R1a, R1b, R2, R3, R4 in version 1.0.0 with thresholds; review status starts "unreviewed" and only a human click sets confirmed_by_human/dismissed; audit entry fields; parser validation; synthetic held-out evaluation (seed 2027; 1,029 events = 767 tuning (17 scenarios) + 262 test over 7 days (13 scenarios); 13 alerts matching 13 scenarios, precision/recall 1.00, zero false alerts, 6/6 unseen `config_change`, latency 3.52 ms median / 12.31 ms P95). Generator encodes thresholds — disclosed.
- **3.4 System D — EXPLAIN [BUILT AND VERIFIED]:** template-only, no language model; six fields (what happened; evidence IDs with facts; why flagged/not; confidence or "Not quantified"; what it does not establish; next step); verifier rejects missing field/unknown ID/empty fact/forbidden claim; 10/10 checks, 0 unsupported claims; 4/4 adversarial prompts refused (prompt injection, identity, composite score, truth); fixed refusals; all untrusted text rendered as escaped data.
- **3.5 Separation, reports, and why there is no combined score [BUILT AND VERIFIED]:** `assets/js/report.js`, `findCompositeKeys`, separate sections, missing systems stay null and render "No data for this system"; 9/9 checks; full suite 80/80; "a missing provenance record does not make a video manipulated, and a login alert does not identify who did anything."
- **Evidence:** `evidence/test_receipt.json` (80/80; B 22/22, C 32/32, A 7/7, D 10/10, separation 9/9), `evidence/media_benchmark.json`, `evidence/log_benchmark.json`, `tests/bench_media_protocol.md`, `tests/run_tests.mjs`.

### 04 · Safety (580 words; pages 6–7)

- **Takeaway:** one sentence — safety is built in through a defensive-only scope, local data handling, standard cryptography, template-only explanations, and human review before any consequential step.
- Covers safety areas as bold inline leads: defensive-only security and authorized testing; privacy and data minimization; cryptography, key management, and access control; emotional safety and detector misuse; surveillance prevention and no generation; explanation safety; consent, licensing, and compliance honesty; residual risks.
- Concrete mechanisms cited: local-only processing, no backend/account/cookie/analytics/telemetry/third-party scripts; 7-day local history, user-deletable; exported reports hold hashes/evidence text, not raw files; automatic log redaction [PLANNED]; SHA-256/Ed25519 via Web Crypto, no custom crypto; non-exported key in IndexedDB, not hardware-backed; Keystore/Keychain [PLANNED]; CSP same-origin; no accounts/default credentials; no biometric/facial database, no generation model; evidence-ID binding and verifier; synthetic logs/test image; no SOC 2 / ISO 27001 / NIST / HIPAA / GDPR compliance claimed; residual risks (browser decode flaws, validly signed false statement, unauthorized logs, physical install untested [VERIFY]).
- **Evidence:** `evidence/threat_model.md`, `evidence/data_boundary.md`, code in `assets/js/*`, UI copy; registry `PWA.*`.

### 05 · Research Supporting the Novel Approach (820 words; pages 7–8) + **Table 3** + **Novelty Claim Card**

- **Takeaway:** one sentence — the honest novelty claim is a tested integration and policy contribution, not a new detection algorithm.
- **Research base (≥ 5 primary sources across media / provenance / security / explanation):** Tolosana et al. survey [8], Guo et al. calibration [10], Geifman & El-Yaniv selective classification [11], Alahmadi et al. SOC false positives [7], C2PA spec [5], NIST SP 800-92 [6], Barredo Arrieta et al. XAI [9], plus dataset [12]. Primary URLs checked 2026-12-18/19.
- **Table 3** compares C2PA content credentials [5], deepfake detectors [8, 10, 11], log management and SOC practice [6, 7], explainable AI and assistants [9], and Solus (this work): what each establishes, what it does not, Solus's position; all rows cited and labelled; Solus row: "Three separate verdicts, evidence IDs, evidence-bound explanations, no composite." / "No detector or real-log validation; the delta is integration and enforcement." / "BUILT AND VERIFIED: 80/80; 23/23 offline checks; search recorded 2026-12-19."
- **Recorded search:** "A recorded search on 2026-12-19 (OpenAlex, arXiv, and targeted primary pages; queries and nearest hits in `evidence/prior_art_search_2026-12-19.md`) found no citable system that binds separate media, file-integrity, and authorized-log verdicts with a tested no-composite rule. The closest works fuse detector scores into one authenticity decision or cover a single layer [14, 15]. We therefore claim integration and validation, not priority."
- **Novelty Claim Card:** 16-word claim ("Solus enforces separate media, file-integrity, and log evidence with evidence-bound explanations and no composite trust score."), mechanism, nearest prior art (C2PA [5]; deepfake surveys with calibration and selective classification [8, 10, 11]; NIST log management and SOC alarm-fatigue research [6, 7]; explainable-AI surveys [9]; multimodal score fusion [14]; forensic-agent orchestration [15]), technical delta vs each, who would dispute it, evidence (80/80 self-tests, 9/9 separation checks, 10/10 explanation checks, 4/4 adversarial refusals, 23/23 offline checks) and rejection condition.
- **References added:** [14] Silamanthula et al. 2026 (doi:10.70593/deepsci.0203012); [15] Boato et al. 2025 (arXiv:2512.16614). The Devpost hit returned HTTP 403 and is not cited.
- **Evidence:** `evidence/prior_art_search_2026-12-19.md/.json`; `evidence/prior_art.md`; `evidence/receipts.md` R12; `evidence/test_receipt.json`; `evidence/pwa_offline_test.json`; `evidence/media_benchmark.json`.

### 06 · Learning Achievements (492 words; pages 8–9)

- **Takeaway:** one sentence — evidence changes claims: a failed benchmark and five failed tests forced rewrites, and each role is stated only as far as the project record supports it.
- **Team-level, documented facts only:** "write only what a receipt proves"; first self-test run failed five checks (an over-broad forbidden-claim pattern that rejected a truthful denial, a mis-written abstention fixture, the failures stayed in the receipt and were fixed, re-ran to 80/80 [ACTUAL]); System A benchmark negative result (AUROC 0.73 yet 0 of 40 fakes detected) forced rewrites of home, Benchmarks, and the paper [ACTUAL].
- **How accuracy was tested, system by system:** B tampered fields/modified file/corrupted signature/missing card/unsupported schema; C chronological split with `config_change` held out of tuning; D unknown IDs + forbidden claims; A 80 external images chosen by a fixed rule before results were seen; offline test with server stopped + offline (23/23) [ACTUAL].
- **Team roles (grounded, team approved "Keep grounded wording" 2026-12-19):** Samuel Adeniyi — under the master brief, owned the media-foundation and validation-and-novelty gates and shared the uncertainty, explanation, and submission gates; record is the System A benchmark (AUROC 0.73, 0 of 40 fake images detected at 53.8% abstention [ACTUAL]); lesson: a ranking score does not prove usable detection, so SI work must report abstention and limits beside it. Ethan Birchenall — owned the defensive-monitor and Android/website gates and shared the uncertainty, explanation, and submission gates; record is System C (13/13 alerts across 262 synthetic events over 7 days, 0 false alerts [SYNTHETIC]) and the offline web app (23/23 checks offline [ACTUAL]); lesson: alerts are reasons to look, not accusations, and become auditable when each cites evidence. Kristie Bennett — recorded team leader from Skyline High School for the 2027 Trailblazer Track. The following paragraph states the AI coding agent's documented role (implementation, testing, benchmarking, restyling, offline packaging, evidence generation, and drafting; the agent did not invent measurements or personal experiences). Basis: `evidence/team_identity_and_registration.md`.
- **What the project learned about SI:** calibrated uncertainty and abstention are part of useful intelligence; evidence-bound explanations prevent invented facts; human review remains the final authority; no claim that Solus is superintelligent or an AGI system. The team may substitute its own wording before submission.
- **Evidence:** `evidence/test_receipt.json`, `evidence/media_benchmark.json`, `evidence/log_benchmark.json`, `evidence/pwa_offline_test.json`, `evidence/ai_assistance_log.md`, `evidence/team_identity_and_registration.md`, `evidence/receipts.md` R2/R5/R6/R13/R14.

### 07 · Next Steps (293 words; page 9)

- **Takeaway:** one sentence — with three additional weeks the team would validate media detection on balanced licensed data, verify the deployed app on real phones, and test the monitor only with authorized logs.
- **Week 1 (highest priority): System A** — ≥200 images/class from ≥2 independent sources, balanced formats/resolutions, recorded licenses/checksums, pre-registered thresholds, second independent method, re-measure AUROC/AUPRC/precision/recall/abstention/selective risk/ECE/phone latency [PLANNED]; if recall stays near zero at useful coverage, retire the word "detection" from System A and keep it as a signal-inspection teaching task.
- **Week 2: deployment + device + authorized log lab** — HTTPS deploy, real iPhone/Android airplane-mode install tests [PLANNED][VERIFY]; school/library with written authorization for synthetic or approved logs only; measure false positives and triage time; Android Keystore feasible next step; iOS `.ipa` needs a partner with macOS + Xcode.
- **Week 3: prior-art search + external review + classroom workshop + registry update** — extend the recorded prior-art search (first pass run 2026-12-19) with a librarian-assisted database search, seek an external safety and privacy review, run a classroom workshop, update the registry with every new receipt.
- **Regional pathway:** Skyline High School clubs → district librarians → local public libraries and small newsrooms → state STEM and cybersecurity competitions.
- **Deployment requirements:** static HTTPS host only; configs for Netlify, Vercel, Cloudflare Pages, GitHub Pages written; `DEPLOY.md` lists post-deploy verification commands.
- **Evidence:** `DEPLOY.md`, `netlify.toml`, `vercel.json`, `_headers`, `.github/workflows/pages.yml`, `tests/bench_media_protocol.md` (next-benchmark design).

### 08 · User Guide (425 words; pages 9–10)

- **Takeaway:** one sentence — anyone can use Solus in a browser for free, and every result states its own limits.
- Only existing features: run `python serve.py` → `http://127.0.0.1:8080/` [ACTUAL]; optional install via Safari Share → Add to Home Screen or Chrome Install app [VERIFY]; open once online so 24 files cache, then works in airplane mode [VERIFY]; no account/no upload; Media check (JPEG/PNG/WebP or supported video) → three outcomes + uncalibrated 0–1 score, BUILT NOT VALIDATED, System A missed all 40 fake images in its held-out test; Trust Card prepare/verify and five provenance statuses (valid card ≠ truth); Security Alerts on synthetic sample or authorized logs, data-source labels, rule IDs, risk levels, event IDs; alert explanation six fields and Ask-chip refusals; only a human click changes review status; Export separate JSON/Markdown reports containing no combined score; data stays local unless download pressed.
- **Evidence:** `assets/js/app.js`, `assets/js/media.js`, `assets/js/trustcard.js`, `assets/js/logs.js`, `assets/js/explain.js`, `assets/js/report.js`; `evidence/site_verification.json` (45/45); `evidence/pwa_offline_test.json` (23/23).

### 09 · Marketing Plan (221 words; page 10)

- **Takeaway:** one sentence — launch as a free, static, offline-first tool for students, educators, librarians, and small newsrooms, with one measurable 30-day objective and no paid advertising.
- **Target users:** high-school/college students, teachers, librarians, small newsroom/community staff; secondary: school cybersecurity clubs and entry-level defenders; explicitly not an enterprise SIEM or forensics replacement.
- **Distribution:** public HTTPS website (NOT IMPLEMENTED yet) + add-to-home-screen (iPhone/iPad/Android); school announcements, library/classroom workshops, regional STEM/cybersecurity events, four-minute demo video; no backend costs; host cost [ESTIMATE] (qualitative only — no dollar figure invented).
- **Pricing statement:** core detection tools free to use; no payment mechanism, account, or advertising; "We make no pricing-forever or revenue projection."
- **Adoption:** classroom and library sessions rather than mass downloads [ESTIMATE][UNVALIDATED].
- **One measurable launch objective:** 50 successful page loads on the public HTTPS site and three completed classroom or library demonstrations within 30 days, counted from host access statistics and sign-in sheets without user-level tracking [PLANNED].
- **Evidence:** `evidence/data_boundary.md` (no tracking), `DEPLOY.md`, `assets/js/app.js` (no account/payment code).

### 10 · References and Acknowledgements (590 words; pages 10–11)

- **Takeaway:** one sentence — external sources were checked against primary pages on 2026-12-18 and the official guidebook and prior-art hits on 2026-12-19, and AI assistance is disclosed in full.
- 15 numbered references, each with an accessible URL: FTC [1]; CNN [2]; IBM Newsroom [3]; Verizon DBIR [4]; C2PA [5]; NIST SP 800-92 [6]; Alahmadi et al. 2022 [7]; Tolosana et al. 2020 [8]; Barredo Arrieta et al. 2020 [9]; Guo et al. 2017 [10]; Geifman & El-Yaniv 2017 [11]; Hugging Face dataset (revision hash) [12]; 2027 Guidebook for Participation: Team-Based Competition, October 2026 [13]; Silamanthula et al. 2026 [14]; Boato et al. 2025 [15].
- **Acknowledgements:** thanks team leader Kristie Bennett for serving in that role and Skyline High School for the school setting; acknowledges the Hugging Face dataset creators for the System A benchmark (images cached locally only and not redistributed). No specific support activity beyond the recorded team-leader role was documented, so none was claimed.
- **AI assistance disclosure:** Solus platform, tests, benchmark harness, offline packaging, evidence documents, prior-art search, and this paper were drafted with an AI coding agent in OpenCode (DeepSeek V4.1 Flash) under the team's master brief; full log in `evidence/ai_assistance_log.md`; the agent did not fabricate measurements or experiences, or record the video; every measurement traces to commands recorded in `evidence/receipts.md`; cited URLs returned HTTP 200 on 2026-12-18 or 2026-12-19; the team remains responsible for every claim.
- **Tools and rules:** Node.js 26.15.1, Python 3.13 with Pillow and pypdf, headless Google Chrome 159, OpenAlex and arXiv search APIs, self-hosted Geist and IBM Plex Mono (SIL OFL); checked the October 2026 Guidebook for Participation on 2026-12-19 (single PDF, 11 pages, 12-pt minimum, 30 MB maximum, video ≤ 4 minutes and 300 MB public no-password, submission deadline December 23, 2026, 5:00 pm ET [13]); the guidebook prescribes no AI-disclosure form; the evidence log records the tools used.
- **Closing box:** three closing lines (verbatim) + principle sentence.

## 4. Status and evidence-tag register (PDF)

| Item | Status label | Evidence tag / receipt |
|---|---|---|
| System A media signal check (Table 1, Fig 1, §3.1) | BUILT NOT VALIDATED | pure scoring 7/7; external held-out benchmark negative (Table 2) [ACTUAL] |
| System A held-out benchmark | measurement verified; result negative | `evidence/media_benchmark.json` [ACTUAL] |
| System B Trust Card (Table 1, Fig 1, §3.2) | BUILT AND VERIFIED | 22/22 checks [ACTUAL] |
| System C log analysis (Table 1, Fig 1, §3.3) | BUILT AND VERIFIED | 32/32 checks; 1.00/1.00 synthetic logs only [ACTUAL][SYNTHETIC] |
| System D explanation layer (Table 1, Fig 1, §3.4) | BUILT AND VERIFIED | 10/10 checks; 4/4 adversarial refusals [ACTUAL] |
| Separation and report export (Table 1, §3.5) | BUILT AND VERIFIED | 9/9 checks; 0 composite keys; full suite 80/80 [ACTUAL] |
| Offline installable web app (Table 1) | BUILT AND VERIFIED | 23/23 checks; 24 files cached; offline reload [ACTUAL] |
| Native iOS app (`.ipa`) (Table 1) | NOT IMPLEMENTED | needs macOS + Xcode |
| Android APK (Table 1) | PLANNED | needs Android SDK + test device |
| Public HTTPS deployment (Table 1) | NOT IMPLEMENTED | configs ready; no public URL yet [VERIFY] |
| Audio analysis, C2PA verification, automatic log redaction, key rotation/revocation, native secure keystores, federated/cross-border deployment | PLANNED | stated in §3/§4 |

Bracket tag counts in the latest PDF: `[ACTUAL]` 27, `[FACT]` 1, `[ESTIMATE]` 3, `[PLANNED]` 6, `[SYNTHETIC]` 6, `[UNVALIDATED]` 5, `[VERIFY]` 5; numeric citations [1]–[15] (29 numeric citations).

## 5. Deliberately limited / disclosed claims (do not strengthen)

- System A is **not a validated detector**; ranking AUROC 0.73 with 0/40 recall under the fixed rule is reported as a negative result wherever the system is shown.
- System C numbers are **synthetic only**; the generator encodes the thresholds, so high scores are expected and do not show real-world effectiveness.
- Trust Card proves **integrity since signing** (hash match + signature), not capture authenticity, truth, or real-world identity.
- Alerts are **reasons for review**, never confirmed attacks; review state changes only on a human click.
- **No compliance claims** (SOC 2, ISO 27001, NIST, HIPAA, GDPR); NIST SP 800-92 is cited as a guide, not a certification.
- Novelty rests on a **recorded first-pass search, not a systematic review**, and makes no priority claim; the contribution is integration plus validation, not a new detection mechanism.
- Deployment and physical-device install are **not done/verified**.
- Grades come from school records/athletics listings and need team confirmation; role summaries and the team-leader acknowledgement are grounded only in the master brief's gate ownership, recorded receipts, and the recorded team-leader role — no personal experiences or support activities were invented. The team chose "Keep grounded wording" on 2026-12-19 and may substitute its own account.

## 6. Open items (owner: team) — see `TODO_BEFORE_SUBMISSION.md`

1. **Video (only placeholder):** record the ≤ 4-minute / ≤ 300 MB video, upload it to a public no-password host, test the link on several computers and in a private window, then run `python submission/set_video_url.py "https://..."` (it inserts the link and runs the `--final` build).
2. **Registration and eligibility:** registration is team-reported filed on 2026-12-19 (not independently verified). Keep the confirmation; confirm team eligibility and the current official rules at si.gov, and review AI-assisted content against guidebook p. 8 (100% original, created for the Challenge after August 1, 2026).
3. **Team confirmations:** confirm the title-page grades and spellings (sources in `evidence/team_identity_and_registration.md`) and have Samuel, Ethan, and Kristie Bennett read the §6 role summaries and §10 acknowledgement; substitute their own wording if it differs.
4. **Re-check sources:** re-check the 15 reference URLs and the four national figures; re-check the 5 remaining plain `[VERIFY]` honesty tags and keep them if still true.
5. **Optional:** public deployment + live URL + re-run `verify_site.mjs`; physical-device PWA test; librarian-assisted prior-art extension.
6. **Final build:** run `python submission/build_submission.py --final` (or `set_video_url.py`, which runs it), visually inspect all 11 pages, then update `README.md`, `evidence/receipts.md`, `evidence/status_table.md`, `evidence/claim_evidence_ledger.md`, `submission/README.md`, and this file to cite the final receipt. Re-run `python tools/build_registry.py` only if an evidence JSON changed.

## 7. Where each receipt lives

| Receipt | File | What it proves |
|---|---|---|
| Submission build | `submission/build_receipt.json` (`builtAt` 2026-12-20T07:24:38Z) | 11 pages, 0.41 MB (428,377 bytes), 25/25 checks, hashes, 1 remaining placeholder (video URL), team-reported registration flag, grades with sources |
| Self-tests | `evidence/test_receipt.json` (`ranAt` 2026-12-20T06:48:50Z) | 80/80: B 22/22, C 32/32, A 7/7, D 10/10, separation 9/9 |
| System C benchmark | `evidence/log_benchmark.json` (`measuredAt` 2026-12-19T01:44:43Z) | synthetic held-out 13 alerts / 13 scenarios, precision/recall 1.00, 0 false alerts, latency |
| System A benchmark | `evidence/media_benchmark.json` (`measuredAt` 2026-12-19T02:04:43Z) | external held-out n=80 negative result, CIs, latency, codeSha256 |
| Offline PWA test | `evidence/pwa_offline_test.json` (`ranAt` 2026-12-20T06:48:55Z) | 23/23, cache `solus-offline-v2`, 24 cached responses, server stopped + offline reload |
| Site verification | `evidence/site_verification.json` (`ranAt` 2026-12-20T06:47:59Z) | 45/45: routes/flows/fonts/console/overflow + hero canvas, pause/resume, SI/AI copy, mobile canvas fit; screenshots |
| Prior-art search | `evidence/prior_art_search_2026-12-19.json` (`searchedAt` 2026-12-20T06:33:38Z) + `.md` | 8 OpenAlex + 5 arXiv queries, 4 targets, nearest hits, claims, limits |
| Adversarial cases | `evidence/adversarial_results.json` (`ranAt` 2026-12-20T06:48:50Z) | 4/4 refused cases |
| Numbers registry | `data/registry.json` (`generatedAt` 2026-12-20T06:49:01Z) | 27 entries, single source of truth for display values |
| Team identity & registration | `evidence/team_identity_and_registration.md` | Grade sources, team-reported registration (not independently verified), grounded role basis |
| Command log | `evidence/receipts.md` | R1–R14 (what was actually run; R9 what was not) |
| AI log | `evidence/ai_assistance_log.md` | tools, actions, limits, and human review of AI output |
