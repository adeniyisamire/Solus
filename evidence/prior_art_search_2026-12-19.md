# Recorded prior-art search — 2026-12-19

> Status: **first-pass recorded search complete.** This is a documented, reproducible search, not a librarian-assisted systematic review. It supports a narrow novelty claim (integration and enforced non-aggregation across three evidence domains) and makes **no priority or "first" claim**.

- **Run:** 2026-12-19, 22:33:38 Pacific Standard Time (`searchedAt` 2026-12-20T06:33:38Z in the JSON).
- **Machine-readable record:** `evidence/prior_art_search_2026-12-19.json` (schema `solus.prior_art_search/1`).
- **Reproduce:** `python tools/prior_art_search.py` (OpenAlex + arXiv APIs; no API keys).
- **Executed by:** the AI coding agent in OpenCode (DeepSeek V4.1 Flash) under the team's master brief; the team must review before submission. Recorded in `evidence/ai_assistance_log.md`.
- **Companion reading list:** `evidence/prior_art.md`.

## 1. Protocol (as recorded in the JSON)

| Field | Recorded value |
|---|---|
| Databases | OpenAlex, arXiv, targeted primary web pages |
| Date window | All years; recency noted where relevant |
| Inclusion | Any work that combines two or more of: media-manipulation detection, content provenance, security-log analysis, evidence-bound explanation, or a trust/risk score |
| Exclusion | Works with no accessible title/abstract and no primary page |
| Limits | 5 hits per query per database; not a full systematic review; no snowballing beyond the recorded nearest hits |
| Queries | 8 OpenAlex full-text searches + 5 arXiv fielded searches |

## 2. Queries and result counts

### OpenAlex (`per-page=5`, broad full-text search)

| Query | Total matches | Hits recorded |
|---|---:|---:|
| `deepfake detection provenance explanation` | 1,948 | 5 |
| `media authenticity provenance trust score` | 5,987 | 5 |
| `content credentials C2PA deepfake` | 498 | 5 |
| `selective classification abstention deepfake` | 151 | 5 |
| `security log analysis alert triage false positive` | 7,355 | 5 |
| `evidence grounded explanation forensic` | 58,834 | 5 |
| `on-device deepfake detection browser` | 2,074 | 5 |
| `composite score digital trust evidence` | 95,730 | 5 |

OpenAlex full-text counts are very broad and include false positives; only the nearest hits were interpreted.

### arXiv API (`max_results=5`)

| Query | Hits returned | Note |
|---|---:|---|
| `all:"deepfake" AND all:"provenance"` | 5 | FakeTagger (2020), SEED (2026), watermark/forensics work |
| `all:"deepfake" AND all:"selective classification"` | 0 | No hits in this first pass |
| `all:"forensic" AND all:"evidence" AND all:"explanation"` | 5 | EviForensics, GRIDEX, REVEAL, evidence-grounded reasoning (2025–2026) |
| `all:"security alerts" AND all:"false positives"` | 5 | Alert screening/noise work (2025–2026), including STRAL and AlertBERT |
| `all:"content credentials"` | 5 | Includes partial C2PA provenance work (2026) |

The JSON stores `count: null` for arXiv because the script did not capture OpenSearch totals; hit lists are recorded in full.

## 3. Nearest hits and what each changes

Primary pages/DOIs were requested on 2026-12-19 (local) with a desktop browser user agent to check reachability:

| Hit | Identifier / URL | Status observed | Relation to Solus | What it changes |
|---|---|---|---|---|
| **Explainable Multimodal Deepfake Detection with Blockchain-based Forensic Provenance** (2026), *International Journal of Science and Engineering Applications* | `https://doi.org/10.7753/ijsea1504.1006` | HTTP 200 → PDF | Combines visual artifacts, audio-visual synchronization, and temporal consistency with chain-of-thought explanations and blockchain evidence logging; reports 82.1% on GenVidBench, 76.3% cross-domain, 3.7 s per 30-frame video on CPU; produces one detection decision | Explainable multimodal deepfake detection with provenance-style logging already exists. Solus cannot claim novelty for combining detection with explanations or evidence logs; its delta is three separate verdict domains, a tested no-composite rule, and template-only refusals. |
| **Generative artificial intelligence and synthetic media: A multimodal framework for detection, trust, and authenticity** (2026), Silamanthula et al., *International Journal of Applied Resilience and Sustainability* 2(3):306–323 | `https://doi.org/10.70593/deepsci.0203012` | HTTP 200 | OpenAlex abstract: a conceptual simulation framework treating detection, trust, and authenticity "as a unit" using synthetically simulated scores across four modalities (visual, audio, text, provenance metadata) | Treating detection, trust, and provenance together is already proposed. Solus must not claim to be first to link detection with provenance; its delta is refusing to collapse the results into any combined score or field. |
| **Don't Guess, Escalate: Towards Explainable Uncertainty-Calibrated AI Forensic Agents** (2025), Boato et al., arXiv:2512.16614 | `https://arxiv.org/abs/2512.16614` | HTTP 200 | Proposal for forensic agents that select, orchestrate, and combine detectors with uncertainty calibration | Orchestrating heterogeneous forensic tools is an active research direction. Solus differs by using no agent/LLM and no combined verdict; every output stays in its own evidence domain. |
| **Cryptographic Deepfake Provenance Verification System** (2026), Pasupuleti (book/reference entry) | `https://doi.org/10.62311/nesx/rb95-978-81-17475-05-8` | HTTP 200 → journal listing page | OpenAlex abstract: media-provenance framework joining signed provenance assertions, tamper-evident event records, deepfake detection, calibrated uncertainty, and human-auditable decision logic; explicitly separates cryptographic proof from probabilistic inference | Solus cannot claim novelty for separating cryptographic proof from probabilistic inference inside media provenance. This work stays in the media-ecosystem layer and does not analyze authorized security logs or bind three domains under a no-composite report contract. |
| **SealVerity** (commercial product landing page) | `https://sealverity.ai/` | HTTP 200 | Page describes C2PA content credentials, in-house detection, per-modality findings, signed forensic reports, risk scores, SIEM integration, and a "combined result" / final verdict | Commercial tools already join provenance, detection, and SIEM distribution, and some display per-modality findings. Solus cannot claim novelty for that combination; its delta is strict non-aggregation across media, file-integrity, and authorized-log evidence with explicit refusals enforced in code. The landing page was not independently benchmarked. |
| **deepfake-agentic-ai** (Devpost project) | `https://devpost.com/software/deepfake-detection-1wgli6` | HTTP 403 to automated fetch | Earlier index snippet described independent services with reliability ratings and a weighted aggregator | Recorded as an example of the aggregation pattern Solus refuses, but **the page could not be opened by the automated check**, so no technical claim relies on it. |

Additional hits scanned at title/metadata level and grouped by area:

- **Media provenance:** FakeTagger (2020), SEED benchmark (2026), SAiW watermarking (2026), partial C2PA provenance extraction (2026), C2PA + eIDAS 2.0 framework (2026), content-authenticity/watermarking reviews.
- **Detection and calibration:** selective classification/fair abstention papers, deepfake detection tool reviews, lightweight on-device detection (LiDD 2025) and browser-plugin edge audio deepfake detection (2025).
- **Defensive security / alert triage:** NoDoze provenance triage (NDSS 2019), CORTEX LLM alert triage (2025), LLM security-operations review (2026), STRAL and AlertBERT (2026), S3 alert-noise work (2025).
- **Evidence-grounded forensics and explanation:** EviForensics (2026), GRIDEX (2026), FORGE (2026), REVEAL (2025), evidence-guided image forensics (2026), forensic knowledge graphs (2026).

## 4. Assessment and the narrowed claim

**What the search found.** None of the recorded results was a citable system that:

1. binds **three separate verdict domains** — media-manipulation signal checks, file-integrity/provenance verification, and authorized security-log analysis;
2. enforces **non-aggregation in the output schema and report builder** (no combined trust, authenticity, or risk field; regression-tested);
3. ties explanations only to **recorded evidence IDs** with **explicit refusals** of trust-score, identity, truth, and instruction-like requests; and
4. is validated on a **three-domain separation contract**.

**What remains true.** Every nearest neighbor either (a) combines detector outputs into one decision or final verdict, (b) separates sub-findings inside a single media-forensics pipeline, (c) covers only provenance, only log analysis, or only explanation, or (d) is a conceptual/simulation or agent-orchestration proposal.

**Claim retained in the submission.** "Solus enforces separate media, file-integrity, and log evidence with evidence-bound explanations and no composite trust score" — presented as an integration and validation contribution, not a new detection algorithm. The paper states that the contribution is integration plus validation, not a new scientific mechanism, and makes no priority or "first" claim.

**Rejection condition (pre-committed).** If a citable, deployed system is shown to bind separate media, file-integrity, and authorized-log verdicts with tested non-aggregation and evidence-bound refusals, the team withdraws the novelty claim and presents Solus only as independent validation and a free offline implementation for schools.

## 5. Limits and next step

- Five hits per query and eight queries cannot rule out closer work using different vocabulary (for example "security operations evidence graph", "multi-domain forensic record", or "non-aggregated risk register").
- No IEEE Xplore, ACM Digital Library, Scopus, or Web of Science subscription search was available in this environment.
- OpenAlex and arXiv metadata can lag or omit abstracts; the 2026 book entry has an abstract in OpenAlex but only a listing page at the DOI target.
- One targeted page (Devpost) returned HTTP 403 to the automated request and was not relied on.
- **Next step (Week 3 of §7):** extend this recorded first pass with a librarian-assisted database search, log the new queries in a new JSON file, and update §5 if a closer system appears.
