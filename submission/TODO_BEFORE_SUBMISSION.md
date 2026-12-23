# Before submission — what remains for the team

Latest final build: 2026-12-22T22:10:29Z (`builtAt` in `submission/build_receipt.json`) — 11 pages (1 title + 10 content), 435,570 bytes (0.42 MB), **25/25 mechanical checks passed**, `draft: false`, `readyForSubmission: true`, **0 `[VERIFY — …]` placeholders**. The public video link is on the title page: `https://sendvid.com/vhax9n3t`.

**Team status (2026-12-22):** the team confirmed the existing frozen packet and video/link are the current versions and noted they are “outdated probably.” **No rebuild is authorized, so this frozen PDF stands as the packet to submit unless the team later explicitly authorizes a rebuild.** The page-by-page review in `../PACKET_REVIEW_PROVISIONAL.md` documents stale pre-beta counts (`111/111`, `27/27`, 30 cached files), static-only/no-backend wording, “no public URL yet” despite the live legacy pre-beta Pages site, and a title-page reminder-style video sentence. Current deadline sources conflict (see below and `../evidence/official_rules_check_2026-12-22.md`); use `../SUBMISSION_CHECKLIST.md` as the master pre-submission checklist and `../OUTSTANDING_INFORMATION_REQUEST.md` for the open items.

Already done:

- **Video recorded, assembled, uploaded, and linked.** 234.63 s master, 42,205,476 bytes (40.25 MiB; limits: 4 min, 300 MB), 1920×1080 H.264 yuv420p 30 fps + AAC. Visuals: live local Chrome capture of Solus with a runtime-injected caption/cursor/spotlight overlay. Narration: synthetic text-to-speech (Microsoft Zira Desktop). Demo samples only; no benchmark images. Public link `https://sendvid.com/vhax9n3t` returns HTTP 200 without login; Sendvid re-encodes playback to 720p (3:54.67, 12,124,983 bytes). Disclosed in §10 and `evidence/ai_assistance_log.md`.
- **Registration:** team-reported filed — the team member answered "I have already registered." Recorded as team-reported, not independently verified (`evidence/team_identity_and_registration.md`).
- **Grades:** title page reads Samuel Adeniyi — Skyline High School · Grade 11; Ethan Birchenall — Skyline High School · Grade 12. Basis: Samuel's Skyline transcript report dated 2026-10-13; Ethan's Skyline 2025-26 athletics listing from April 29, 2026. Team still to confirm grades and spellings.
- **Draft note:** removed from the title page.
- **Section 6 roles and Section 10 acknowledgement:** grounded wording based only on the master brief's gate ownership and recorded receipts. Kristie Bennett is acknowledged for her recorded team-leader role. The team chose **"Keep grounded wording"** on 2026-12-19.

## 1. Team confirmations before pressing submit

- **Registration / eligibility / deadline conflict:** the team reports it registered on 2026-12-19. Keep a copy of the registration confirmation; verify eligibility, consent-form upload, and current rules at si.gov. **Contact `SI.Challenge@doe.gov` immediately:** on 2026-12-22 `si.gov` said registration through December 18, the October guidebook says registration Dec 18 and submission December 23, 2026, 5:00 pm ET (2:00 pm PT), and live ORISE timeline/FAQ pages say registration December 23 and submission December 28, 2026, 5:00 pm ET. Plan to the earliest stated deadline (Dec 23, 5:00 pm ET / 2:00 pm PT) until confirmed. See `../evidence/official_rules_check_2026-12-22.md` and `../SUBMISSION_CHECKLIST.md`.
- **Video link check:** the team confirmed the existing master/link as current on 2026-12-22. Still open: open `https://sendvid.com/vhax9n3t` in a private browsing window and on a second computer/network; confirm it plays without login, accept the TTS/live-capture disclosure, and ensure the 1080p master is backed up outside `AppData\Local\Temp`. Judges watch only the first 4 minutes. See `../VIDEO_VERIFICATION_PROVISIONAL.md`.
- **Grades and spellings:** confirm "Samuel Adeniyi — Grade 11" and "Ethan Birchenall — Grade 12" (sources in `evidence/team_identity_and_registration.md`).
- **Roles and acknowledgement:** have Samuel, Ethan, and Kristie Bennett read the §6 paragraphs, §10 acknowledgement, and the video/AI-assistance disclosure. If the team's own account differs, edit `submission/solus_submission.html` and rebuild. Keep the paper consistent with `evidence/ai_assistance_log.md`.
- **Original-content review (guidebook p. 8):** review every AI-assisted element — code, tests, benchmark harness, evidence documents, site copy, style pass, prior-art search, video capture/TTS, and the paper — against the rule that project content be original to the team and created for the Challenge after August 1, 2026. The guidebook does not prescribe an AI-disclosure form; §10 and `evidence/ai_assistance_log.md` disclose the assistance.
- **Human read-through:** read every sentence of the final PDF against `data/registry.json`, the evidence files, and the team's own knowledge.

## 2. Prior-art search — review the recorded first pass

A recorded first-pass prior-art search was completed on 2026-12-19 (22:33 PST; `searchedAt` 2026-12-20T06:33:38Z): 8 OpenAlex queries (top 5 each), 5 arXiv queries, and 4 target pages. See `evidence/prior_art_search_2026-12-19.md` and `.json`. It is **not** a systematic review and makes **no priority or "first" claim**; §5 says so. The Devpost target returned HTTP 403 and is not relied on or cited.

- Confirm the narrowed claim: Solus enforces separate media, file-integrity, and log evidence with evidence-bound explanations and no composite trust score — an integration and validation contribution, not a new detection algorithm.
- Pre-committed rejection condition: if a citable, deployed system already meets the claim, withdraw the novelty claim and present Solus only as independent validation and a free offline implementation for schools.
- Optional: extend with a librarian-assisted database search and update §5 if a closer system appears. Do not remove the "not a systematic review / no priority" disclosure.

## 3. Re-check external facts and reference URLs

The paper has 17 numbered references. External sources were checked on 2026-12-18/19; before submission, re-open the key pages and confirm each figure and URL. If anything changed, update the text, reference list, "checked on" date in §10, and `evidence/receipts.md`, then rebuild and re-verify the PDF.

- National statistics: FTC (>$10 billion lost to fraud in 2023, 14% increase) [1]; CNN (~$25 million deepfake video-call scam in early 2024) [2]; IBM Newsroom ($4.88 million average 2024 breach cost) [3]; Verizon 2024 DBIR (68% of breaches involved a non-malicious human element) [4].
- Technical sources: C2PA 2.1 [5]; NIST SP 800-92 [6]; Alahmadi et al. 2022 [7]; Tolosana et al. 2020 [8]; Barredo Arrieta et al. 2020 [9]; Guo et al. 2017 [10]; Geifman & El-Yaniv 2017 [11]; Hugging Face dataset revision `4939e63b` [12]; 2027 Guidebook for Participation (October 2026) [13]; Silamanthula et al. 2026 [14]; Boato et al. 2025 [15]; Park & Owens 2025 and ONNX Runtime 1.31.1 [16][17].

## 4. Optional deployment, device, and build checks (claim only what you actually do)

- **Public URL:** the current `1.1.0-beta.1` site is **not** deployed (`DEPLOY.md`; static-host configs are ready). However, a **legacy pre-beta GitHub Pages site IS live** at <https://adeniyisamire.github.io/Solus/> (commit `b12c97b`, old root-upload workflow) and exposes older working files, including an older 13-page PDF. It is not the current beta. So the paper's “no public URL yet / NOT IMPLEMENTED” wording is inaccurate at submission time unless the legacy site is removed. Remediating/replacing it requires owner approval and account access (`../SECURITY_REVIEW.md`, `../PRODUCTION_RUNBOOK.md`). If a new site is deployed, add the live HTTPS URL and verified status only after verifying live headers, routes, old private paths gone, and `node tests/verify_site.mjs https://<domain>/`.
- **Physical iPhone/iPad and Android install:** untested (headless Chrome only). If you test on devices, record device/OS/date and update the `[VERIFY]` notes; otherwise leave them.
- **Benchmark images:** never upload `../solus-benchmark-cache/` or any dataset image to the site or video; the dataset card declares no license.
- **Funds/price statement:** the third closing line ("Trust should be accessible. Our core detection tools are free to use.") is used because the prototype has no payment mechanism and all core checks are free. Do not claim "free forever".

## 5. Rebuild the final PDF if anything changes (ONLY with explicit team authorization)

**The frozen PDF is the team-confirmed current packet. Rebuilding overwrites it, changes its SHA-256, and must be explicitly authorized.** If authorized, resolve the review findings in `../PACKET_REVIEW_PROVISIONAL.md` and update receipts/docs. From `solus/`:

```powershell
python submission/set_video_url.py "https://sendvid.com/vhax9n3t"   # updates the title-page link and runs --final
# or, if the link in solus_submission.html is already correct:
python submission/build_submission.py --final
```

Expected: exit code 0, `pages=11`, `Checks: 25/25 passed`, `Readiness: draft=False  placeholders=0  draftNote=False`. Then open the rendered PDF and check pages visually (title page with the live video link and grades, page 2 starts `01 · SUMMARY`, Figure 1 and Tables 1–3 intact, references 1–17, closing box at the end of page 11, no split rows or clipped text). `submission/build_receipt.json` is overwritten with the final hashes; check `readiness.readyForSubmission: true`.

If the PDF is rebuilt, update `submission/README.md` and any cited hash/builtAt values. Re-run `python tools/build_registry.py` only if an evidence JSON changed.

## Quick `[VERIFY]` index in the final PDF

The paper contains 5 plain `[VERIFY]` honesty tags and 0 `[VERIFY — …]` placeholders. Plain `[VERIFY]` tags mark something not yet verified and should remain unless the underlying fact changes:

| Where | Current text | Action at final |
|---|---|---|
| Title page — Labels block | `[VERIFY]` listed as one of the seven evidence tags | Keep (vocabulary list, not an open item). |
| §3 Table 1 — Public HTTPS deployment | "Configs ready; no public URL yet [VERIFY]" | Inaccurate while the legacy pre-beta Pages site is live; replace with verified truth only if a rebuild is authorized or the legacy site is taken offline. Current beta is still not deployed. |
| §4 Safety — Residual risks | "installation on a physical iPhone or Android phone is untested [VERIFY]" | Keep unless you actually test on devices; then record the receipt and update. |
| §7 Next Steps — Week 2 | "[PLANNED][VERIFY]" for HTTPS deploy and real-device install | Keep if still not done; update both tags if done and verified. |
| §8 User Guide — Install | "it works in airplane mode [VERIFY]" | Keep unless a physical-device test replaces it; headless-Chrome offline mode is already proven (27/27). |

Do not delete an honest limitation tag just to look clean — reword it as a limitation instead.
