# Threat model, data boundaries, and authorisation rules

## Assets to protect

- User media files and their content
- User-supplied logs (which may contain usernames, IP addresses, devices)
- Trust Card signing keys
- Integrity of evidence IDs, rules, and reports

## Adversaries and abuse cases

| Adversary / abuse | Defence in this build | Residual risk (disclosed) |
|---|---|---|
| Malicious media file | Decoded by browser, analysed in-memory only; unsupported types return "Cannot determine" | Browser decoder vulnerabilities are out of scope |
| Malicious Trust Card JSON | Strict schema check, canonical JSON, SHA-256 + Ed25519 verification; malformed cards → "Verification unavailable" | A validly signed lie still verifies |
| Replay card with different file | File hash recomputed and compared; mismatch → integrity mismatch | None for byte-level changes; re-encoding is a mismatch by design |
| Tampered signed field | Signature verified over all signed fields before anything is trusted | None if Ed25519 holds |
| Prompt injection in logs, file names, metadata | No language model; templates only; instruction-like text displayed as data | None for verdicts; a human might still be fooled by displayed text |
| Forged evidence IDs in explanations | `verifyExplanation` rejects IDs not present in the evidence set | None in automated path |
| Composite score creep | Report builder has no score fields; `findCompositeKeys` test scans output | Future edits must keep the test |
| Signing key theft | Browser demo key is a non-exported CryptoKey in IndexedDB; no private key in repo | IndexedDB is not hardware-backed; Android Keystore is PLANNED |
| Covert surveillance / offensive use | No network calls, no scanning, no exploitation, no credential collection; logs are supplied by user | User could still upload logs they are not authorised to inspect — policy + UI notice |
| Re-identification from logs | App stores only result summaries, keeps 7 days, allows deletion | Manual screenshots/exports are outside app control |

## Data boundaries

- **Leaves the device:** nothing. No analytics, no third-party fonts/scripts, no backend.
- **Stored on device:** result summaries in `localStorage` (7-day retention, deletable); demo signing key in IndexedDB.
- **Never stored:** media contents, uploaded log contents, private keys in source control.
- **Network requests:** only static files from the same origin (HTML/CSS/JS and JSON evidence files).

## Authorisation rules

- Only analyse logs you own or are explicitly authorised to inspect.
- Evaluation uses synthetic logs generated for this project; labelled SYNTHETIC DATA everywhere.
- No security testing against third-party systems or accounts.
- No compliance claims (SOC 2, ISO 27001, NIST, HIPAA, GDPR) are made.

## Non-negotiable product rules enforced in code

1. No composite trust/authenticity/risk score field exists (`assets/js/report.js`, separation tests).
2. Missing system data stays `null` and renders "No data for this system."
3. Security engine never sets "confirmed"; only `setReviewStatus` triggered by a human click can.
4. Templates only; forbidden claims are rejected by `verifyExplanation`.
5. A planned feature is labelled PLANNED and never presented as working.
