# Prior art — reading list plus recorded first-pass search

> Status: **first-pass recorded search complete on 2026-12-19** (22:33 PST; `searchedAt` 2026-12-20T06:33:38Z in the JSON). The reading list below is background; the search protocol, query counts, nearest hits, primary-link checks, and what each hit changes are in [`prior_art_search_2026-12-19.md`](prior_art_search_2026-12-19.md) and [`prior_art_search_2026-12-19.json`](prior_art_search_2026-12-19.json). This is not a full systematic review. **Do not claim "first", priority, or exhaustive novelty.** Every citation in the submission is checked against its primary source by the team.

## Core reading list (design foundations, not prior-art claims)

### Media detection and calibration
- Tolosana, Vera-Rodriguez, Fierrez, Morales, "DeepFakes and Beyond: A Survey of Face Manipulation and Fake Detection" (Information Fusion, 2020). https://arxiv.org/abs/2001.00179
- Guo, Pleiss, Sun, Weinberger, "On Calibration of Modern Neural Networks" (ICML 2017). https://proceedings.mlr.press/v70/guo17a.html
- Geifman & El-Yaniv, "Selective Classification for Deep Neural Networks" (NeurIPS 2017). https://arxiv.org/abs/1705.08500
- Solus System A runs an on-device open-source ViT-Small classifier (CommunityForensics DeepfakeDet, INT8 ONNX via ONNX Runtime Web WASM) with a separate deterministic checklist and abstention; it remains **BUILT NOT VALIDATED**. On one small external face-image set (n=80, single source, class-confounded, model/threshold selection caveat) the browser AI pipeline scored AUROC 1.00 with 40/40 fakes detected and 0/40 reals flagged, while the earlier checklist-only benchmark is archived as a negative baseline (AUROC 0.73, recall 0.00, 53.8% abstention). See `evidence/media_benchmark.json`, `evidence/media_benchmark_heuristic_v1.json`, and `tests/bench_media_protocol.md`.

### Provenance and file integrity
- Coalition for Content Provenance and Authenticity (C2PA), "C2PA Technical Specification 2.1." https://spec.c2pa.org/specifications/specifications/2.1/index.html
- NIST SP 800-92, "Guide to Computer Security Log Management" (Kent & Souppaya, 2006). https://csrc.nist.gov/pubs/sp/800/92/final
- Signed audit logs and tamper-evident records are established practice; Solus makes no claim to have invented them. System B applies SHA-256 + Ed25519 locally to prove file integrity since signing and key possession only.

### Defensive security / alert fatigue
- Alahmadi, Axon, Martinovic, "99% False Positives: A Qualitative Study of SOC Analysts' Perspectives on Security Alarms" (USENIX Security 2022). https://www.usenix.org/conference/usenixsecurity22/presentation/alahmadi
- NIST SP 800-92 and SOC triage practice inform System C's human-review and audit-log design. System C results are synthetic-only.

### Explanation
- Barredo Arrieta et al., "Explainable Artificial Intelligence (XAI): Concepts, Taxonomies, Opportunities and Challenges toward Responsible AI" (Information Fusion, 2020). https://arxiv.org/abs/1910.10045
- System D is template-only, cites recorded evidence IDs, has a verifier, and refuses trust-score, identity, truth, and instruction-like requests. No LLM is used.

## Recorded search: nearest hits and effect on the claim

| Nearest hit | What it already does | Effect on Solus's claim |
|---|---|---|
| Explainable Multimodal Deepfake Detection with Blockchain-based Forensic Provenance (IJSEA 2026, doi:10.7753/ijsea1504.1006) | Multimodal video deepfake detection + chain-of-thought explanations + blockchain evidence logging; one detection decision | Cannot claim novelty for explainable detection with provenance logging; delta is separate evidence domains + tested non-aggregation + refusals |
| Silamanthula et al. (2026), "Generative artificial intelligence and synthetic media: A multimodal framework for detection, trust, and authenticity" (doi:10.70593/deepsci.0203012) | Conceptual Monte Carlo framework treating detection, trust, and authenticity as a unit across four simulated modalities | Cannot claim to be first to link detection, trust, and provenance; delta is refusing any composite score and testing separation in code |
| Boato et al. (2025), "Don't Guess, Escalate: Towards Explainable Uncertainty-Calibrated AI Forensic Agents" (arXiv:2512.16614) | Proposes forensic agents that select and combine detectors with uncertainty calibration | Orchestration/combination exists as an active direction; delta is no agent/LLM and no combined verdict |
| Pasupuleti (2026), "Cryptographic Deepfake Provenance Verification System" (doi:10.62311/nesx/rb95-978-81-17475-05-8) | Media-provenance framework separating cryptographic proof from probabilistic inference, with detection and human-auditable decision logic | Cannot claim that separation inside provenance; delta is cross-domain separation (media, file integrity, authorized logs) and a no-composite report contract |
| SealVerity (sealverity.ai, checked 2026-12-19) | Commercial C2PA + in-house detection + signed reports + risk scores + SIEM integration; shows per-modality findings but still has a combined result | Cannot claim novelty for combining provenance, detection, and SIEM distribution; delta is strict non-aggregation across three evidence domains with code-enforced refusals |
| Devpost "deepfake-agentic-ai" (devpost.com/software/deepfake-detection-1wgli6) | Page returned HTTP 403 to automated fetch; earlier index snippet described independent services with a weighted aggregator | Recorded as an unverified example of aggregation; no technical claim relies on it |

## Candidate novelty wedge (tested, narrow)

**Separated Evidence Record (as implemented and tested in Solus):** separate media, provenance, and security records with their own verdict vocabularies and evidence IDs; a report builder with no combined field; a regression test that fails if a composite key appears; and template-only explanations that cite recorded evidence IDs and explicitly refuse trust-score, identity, truth, and instruction-like requests.

**Honest answer to "what can Solus do that a detector + provenance verifier + SIEM cannot?"** It provides a free, offline, non-specialist workflow with **enforced non-aggregation** and **evidence-bound refusals** across those three evidence types, validated by executable separation/explanation tests. That is integration plus validation, not a new scientific mechanism. The first-pass search found no citable system doing exactly this, but the absence of a hit is not proof of absence.

## Rejection condition

If a citable, deployed system already binds separate media, file-integrity, and authorized-log verdicts with tested non-aggregation and evidence-bound refusals, withdraw the novelty claim and present Solus only as independent validation and a free offline implementation for schools.

## Next step

Week 3 (§7 Next Steps): extend the recorded first pass with a librarian-assisted database search (IEEE Xplore, ACM Digital Library, Scopus/Web of Science if available), save new queries and hits to a new evidence file, and update §5 if a closer system appears.

**Research Supporting Novelty is 15 points and tie-break #1 on the official Trailblazer rubric (Guidebook p. 25) — this record is the evidence base for that section, not a priority claim.**
