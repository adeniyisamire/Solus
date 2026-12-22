# Before submission — what remains for the team

Latest draft build: 2026-12-20T07:24:38Z (`builtAt` in `submission/build_receipt.json`) — 11 pages (1 title + 10 content), 428,377 bytes (0.41 MB), 25/25 mechanical checks passed, **1 `[VERIFY — …]` placeholder left: the public video URL on the title page**. The title-page draft note is gone. The `--final` build flag refuses to pass while any `[VERIFY — …]` placeholder remains.

Completed in the finalization pass (local 2026-12-19):

- **Registration:** team-reported filed — the team member answered "I have already registered." Recorded as team-reported, not independently verified (`evidence/team_identity_and_registration.md`; `readiness.teamReported` in `build_receipt.json`). The submission deadline is December 23, 2026, 5:00 pm ET (2:00 pm PT); confirm eligibility and the official rules at si.gov.
- **Grades:** title page now reads Samuel Adeniyi — Skyline High School · Grade 11; Ethan Birchenall — Skyline High School · Grade 12. Basis: Samuel's Skyline transcript report dated 2026-10-13 (graduation year 2028; Grade 10 completed in 2025-26); Ethan's Skyline 2025-26 athletics listing from April 29, 2026 ("Yr 11"). Team still to confirm the grades and spellings.
- **Draft note:** removed from the title page.
- **Section 6 roles and Section 10 acknowledgement:** filled with grounded wording based only on the master brief's gate ownership (Samuel: Gate 2 media foundation and Gate 3 validation/novelty; Ethan: Gate 5 defensive monitor and Gate 7 Android/website; shared: Gates 1, 4, 6, 8) and the recorded receipts (System A benchmark for Samuel; System C synthetic benchmark and offline web app for Ethan). Kristie Bennett is acknowledged for her recorded team-leader role; no specific support activity was documented, so none was invented. The team chose **"Keep grounded wording"** on 2026-12-19.

## 1. The one remaining placeholder: public video link (title page)

Search `submission/solus_submission.html` for `[VERIFY — insert the public, no-password video URL here before submission]`.

When the video is ready:

1. Record the ≤ 4-minute, ≤ 300 MB video with real footage/voices (no benchmark images or dataset files).
2. Upload it to a host that gives a **public, no-password link** (e.g. YouTube unlisted is not enough if it requires a link sign-in; test exactly what judges will see).
3. Open the link in a private browsing window (not logged in) and on a second computer/network; confirm it plays without login and the file is within the limits. Judges watch only the first 4 minutes.
4. Run one command from `solus/`:

```powershell
python submission/set_video_url.py "https://<public-video-link>"
```

The script replaces the placeholder with a linked URL, runs `python submission/build_submission.py --final`, and prints the result. Expected when ready: exit code 0, `pages=11`, `Checks: 25/25 passed`, `Readiness: draft=False  placeholders=0  draftNote=False`, `FINAL BUILD OK`.

If you prefer to edit by hand: replace the whole placeholder paragraph `<p><span class="verify">[VERIFY — insert the public, no-password video URL here before submission]</span></p>` with `<p><a class="vlink" href="URL">URL</a></p>` (HTML-escape `&` as `&amp;`) and run `python submission/build_submission.py --final`.

## 2. Team confirmations before pressing submit

- **Registration / eligibility:** the team reports it registered. Keep a copy of the registration confirmation; verify the team meets the Challenge eligibility rules (including Originality and Creativity and National Reach as described in the guidebook) and check si.gov for any updated rules, submission portal, file-naming, or consent/presentation requirements. The guidebook states it does not replace the official rules at si.gov.
- **Grades and spellings:** confirm "Samuel Adeniyi — Grade 11" and "Ethan Birchenall — Grade 12" on the title page (sources in `evidence/team_identity_and_registration.md`).
- **Roles and acknowledgement:** have Samuel, Ethan, and Kristie Bennett read the §6 paragraphs and §10 acknowledgement. If the team's own account differs (specific support Kristie gave, a different split of work), edit `submission/solus_submission.html` accordingly and rebuild. Keep the paper consistent with the disclosure that implementation, testing, benchmarking, restyling, offline packaging, evidence generation, and drafting were carried out with an AI coding agent under the team's master brief (`evidence/ai_assistance_log.md`).
- **Original-content review (guidebook p. 8):** review every AI-assisted element — code, tests, benchmark harness, evidence documents, site copy, style pass, prior-art search, and this paper — against the rule that project content be original to the team and created for the Challenge after August 1, 2026. The guidebook does not prescribe an AI-disclosure form; the paper's §10 AI-assistance paragraph and `evidence/ai_assistance_log.md` disclose the assistance.

## 3. Prior-art search — review the recorded first pass

A recorded first-pass prior-art search was completed on 2026-12-19 (22:33 PST; `searchedAt` 2026-12-20T06:33:38Z): 8 OpenAlex queries (top 5 each), 5 arXiv queries, and 4 target pages, with nearest primary pages checked over HTTP. See `evidence/prior_art_search_2026-12-19.md` and `.json`. It is **not** a systematic review and makes **no priority or "first" claim**; §5 and the Novelty Claim Card say so. The Devpost target returned HTTP 403 and is not relied on or cited.

- Read the report and confirm it agrees with the narrowed claim: Solus enforces separate media, file-integrity, and log evidence with evidence-bound explanations and no composite trust score — an integration and validation contribution, not a new detection algorithm.
- The pre-committed rejection condition stands: if a citable, deployed system already meets the claim, withdraw the novelty claim and present Solus only as independent validation and a free offline implementation for schools.
- Optional: extend the first pass with a librarian-assisted database search (IEEE Xplore, ACM Digital Library, Scopus/Web of Science if available), save new queries/hits to a new evidence file, and update §5 if a closer system appears. Do not remove the "not a systematic review / no priority" disclosure.

## 4. Re-check external facts and reference URLs

References [1]–[15] were checked on 2026-12-18/19. Before submission, re-open the key pages and confirm each figure and URL; if anything changed, update the text, the reference list, the "checked on" date in §10, and `evidence/receipts.md`, then rebuild and re-verify the PDF.

- National statistics: FTC (>$10 billion lost to fraud in 2023, 14% increase) [1]; CNN (~$25 million deepfake video-call scam in early 2024) [2]; IBM Newsroom ($4.88 million average 2024 breach cost) [3]; Verizon 2024 DBIR (68% of breaches involved a non-malicious human element) [4].
- Technical sources: C2PA 2.1 [5]; NIST SP 800-92 [6]; Alahmadi et al. 2022 [7]; Tolosana et al. 2020 [8]; Barredo Arrieta et al. 2020 [9]; Guo et al. 2017 [10]; Geifman & El-Yaniv 2017 [11]; Hugging Face dataset revision `4939e63b` [12]; 2027 Guidebook for Participation (October 2026) [13]; Silamanthula et al. 2026 [14]; Boato et al. 2025 [15].

## 5. Optional deployment, device, and build checks (claim only what you actually do)

- **Public URL:** the site is not deployed (`DEPLOY.md`; static-host configs are ready). If you deploy it, add the live HTTPS URL to the title page / §3 / §6 / §7 / §10 where relevant, replace the honest `NOT IMPLEMENTED` labels and `[PLANNED][VERIFY]` notes truthfully, run `node tests/verify_site.mjs https://<domain>/`, and save the receipt. If not deployed, keep those labels.
- **Physical iPhone/iPad and Android install:** untested (headless Chrome only). If you test on devices, record device/OS/date and update the `[VERIFY]` notes; otherwise leave them.
- **Benchmark images:** never upload `../solus-benchmark-cache/` or any dataset image to the site or video; the dataset card declares no license.
- **Funds/price statement:** the third closing line ("Trust should be accessible. Our core detection tools are free to use.") is used because the prototype has no payment mechanism and all core checks are free. Do not claim "free forever".

## 6. Build the final PDF and check the result

From `solus/`:

```powershell
python submission/set_video_url.py "https://<public-video-link>"   # inserts the link and runs --final
# or, if the link is already in solus_submission.html:
python submission/build_submission.py --final
```

Expected when ready: exit code 0, `pages=11`, `Checks: 25/25 passed`, `Readiness: draft=False  placeholders=0  draftNote=False`. Then open the rendered PDF and check every page visually (page 1 title with the video link and grades, page 2 starts `01 · SUMMARY`, Figure 1 and Tables 1–3 intact, reference numbering 1–15, closing box at the very end of page 11, no split rows or clipped text). `submission/build_receipt.json` is overwritten with the final hashes; check `readiness.readyForSubmission: true`.

After the final build, update `README.md`, `evidence/receipts.md` (new receipt), `evidence/status_table.md`, `evidence/claim_evidence_ledger.md`, `submission/README.md`, and `submission/rubric_trace.md` to cite the final build receipt instead of the draft. Re-run `python tools/build_registry.py` only if an evidence JSON changed.

## Quick `[VERIFY]` index in the current draft PDF

The draft contains 6 bracketed `[VERIFY…]` tokens: 1 `[VERIFY — …]` placeholder (the video URL, which `--final` blocks on) and 5 plain `[VERIFY]` honesty tags. Plain `[VERIFY]` tags are allowed to remain when they honestly mark something not yet verified:

| Where | Current text | Action at final |
|---|---|---|
| Title page — Labels block | `[VERIFY]` listed as one of the seven evidence tags | Keep (vocabulary list, not an open item). |
| §3 Table 1 — Public HTTPS deployment | "Configs ready; no public URL yet [VERIFY]" | Keep if not deployed; replace with the live URL + verified status if deployed. |
| §4 Safety — Residual risks | "installation on a physical iPhone or Android phone is untested [VERIFY]" | Keep unless you actually test on devices; then record the receipt and update. |
| §7 Next Steps — Week 2 | "[PLANNED][VERIFY]" for HTTPS deploy and real-device install | Keep if still not done; update both tags if done and verified. |
| §8 User Guide — Install | "it works in airplane mode [VERIFY]" | Keep unless a physical-device test replaces it; headless-Chrome offline mode is already proven (23/23). |

Do not delete an honest limitation tag just to look clean — reword it as a limitation instead.
