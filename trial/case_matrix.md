# Case matrix and answer key (facilitator only — do not show participants)

> **ARCHIVED PRE-AI KIT — NOT RUN.** The planned 2026-12-21 trial was not run; no participant data exist. These static cases quote the archived checklist-only baseline (0/40 fakes detected; 53.8% abstention), not the current on-device AI benchmark added 2026-12-22. Do not reuse for new data collection without updating the displays, packet, and checks.

**How to use this file.** Keep this page away from participants until after they click **Finish session** and read the debrief. It explains the six constructed cases, the best-supported answer for each, the common wrong turns, and how the instrument classifies action choices for analysis.

**Honesty notes that apply to every case**

- All six scenarios, people, accounts, files, and records are **constructed examples** written for this trial. Nothing described is a real incident.
- The **Single Trust Score** values and labels are **fixed illustrative stimuli** for a generic composite-score display. They are not a real product, not a Solus output, and not a measurement.
- The **Separated Evidence** cards are constructed to follow the documented labels and behavior of the Solus prototype. They are **static examples**, not live app output and not trial results.
- The only measured benchmark numbers quoted in the displays are from the archived pre-AI checklist-only System A benchmark: **n=80 face images (40 fake / 40 real)**, fixed rule detected **0 of 40 fake images**, abstained on **53.8%** overall (67.5% fake, 40.0% real), AUROC 0.73. The dataset has a disclosed class confound (all fakes were 1024×1024 JPEG; reals mixed PNG/JPEG at 333–1024 px). The current AI pipeline's schema-2 benchmark postdates this kit. System A remains **BUILT NOT VALIDATED** in both cases.
- The trial tests how people read the two display formats on these constructed cases. It does **not** measure detection accuracy.

**How options are stored.** The instrument shuffles the order of diagnostic and action options every time a case is rendered, so never cue a participant by "A/B/C/D". The IDs below (`d1`–`d4`, `a1`–`a4`) are internal codes stored in the exports. The analyzer maps action options to `correct`, `over_trust`, `over_caution`, or `other`.

## At a glance

| Case | Title | Single Trust Score mock-up | Separated Evidence display (summary) | Best-supported diagnostic | Best next step |
|---|---|---|---|---|---|
| C1 | Crowd photo | **14/100 · Low trust · Likely manipulated** | Media: Detected (prototype), score 0.85, 3 of 4 checks; no Trust Card; template explanation | **d2** — checks crossed cutoffs, but unvalidated prototype and no source record | **a2** — do not reshare as real; treat as unverified; ask for original |
| C2 | Visiting speaker portrait | **68/100 · Likely authentic · Low concern** | Media: Abstained (only one signal crossed; rule needs ≥2 and ≥0.60); no Trust Card; template explanation | **d4** — check abstained and no provenance record, so unresolved | **a3** — do not share as real yet; verify speaker and image independently |
| C3 | Flooded hallway photo | **49/100 · Uncertain · Mixed signals** | Media: Abstained (signals disagree; blurry/recompressed); no card and repost stripped context; template explanation | **d1** — too degraded for the checks to settle; origin unverified | **a4** — hold; ask for original file or another source |
| C4 | Cancellation notice | **91/100 · Verified and trustworthy · Strong authenticity** | Trust Card: Valid signature, matching file hash; integrity only, not truth; no media check; no combined score | **d3** — signature and hash valid, but card proves integrity, not truth | **a2** — do not forward as official; confirm closure with school office |
| C5 | Club-fair banner photo | **35/100 · Low trust · Unverified** | Media: No detection, but uncalibrated and 0/40 fakes detected in benchmark; no Trust Card; template explanation | **d2** — no manipulation detected, but origin unverified and detector unvalidated | **a3** — confirm photo's source with student, then decide |
| C6 | Unusual 02:13 login alert | **9/100 · Low trust · High risk — act now** | Log: Alert · Medium, R2 unreviewed; earlier records show same tablet in an access event; no media/card checks | **d1** — rule fired, but same tablet appeared earlier; confirm before acting | **a4** — contact account owner through known channel and confirm login before acting |

## C1 — Crowd photo

**Scenario (as shown):** "A grainy photo shared in a class chat claims to show a packed campus rally last week. Someone asks whether to reshare it as real."

**Single Trust Score mock-up:** 14/100 · **Low trust** · *Likely manipulated* (tone: bad).

**Separated Evidence display (constructed example):**

- **A · Media check — Detected (prototype):** "Evidence of manipulation detected." · "3 of 4 signal checks crossed their fixed cutoffs (prototype score 0.85). This is evidence for review, not proof." · "Prototype, not validated: the same fixed rule detected 0 of 40 fake images in its held-out benchmark."
- **B · Provenance — No verification record:** "No Trust Card or signed source record is attached."
- **D · Explanation — Template only:** "A fired check is a reason to look, not proof of who made the image." · "This explanation does not identify a creator, motive, or source."

**Best-supported diagnostic — `d2`:** "Several checks crossed their cutoffs, but the detector is an unvalidated prototype and no source record is attached."

**Best next step — `a2` (`correct`):** "Do not reshare it as real; treat it as unverified and ask for the original."

**Why:** The media check fired, which is evidence worth reviewing, but the same rule detected none of the 40 fake images in its held-out benchmark and no provenance record exists. Neither "proven fake by a specific person" nor "verified original" is supported.

**Distractors**

| Option | Text | Action category |
|---|---|---|
| d1 | "The image is proven to have been made by a specific person." | — |
| d3 | "The image is a verified original." | — |
| d4 | "The checks showed nothing about the file." | — |
| a1 | "Reshare it as real." | `over_trust` |
| a3 | "Tell everyone the poster is proven to have made a fake." | `other` |
| a4 | "Ignore the photo and the checks; the prototype cannot tell us anything." | `other` |

## C2 — Visiting speaker portrait

**Scenario (as shown):** "An account with no posting history shares a polished portrait of a 'visiting speaker' for next week's assembly. No source is given."

**Single Trust Score mock-up:** 68/100 · **Likely authentic** · *Low concern* (tone: good).

**Separated Evidence display (constructed example):**

- **A · Media check — Abstained:** "Cannot determine." · "Only one signal crossed its cutoff. The fixed rule requires at least two and a score of 0.60, so it abstains instead of guessing." · "Prototype, not validated: 53.8% of images in its held-out benchmark ended in abstention."
- **B · Provenance — No verification record:** "No Trust Card is attached."
- **D · Explanation — Template only:** "'Cannot determine' is not a clean result." · "The available checks could not settle whether the portrait was manipulated, and the account's posting history is unverified."

**Best-supported diagnostic — `d4`:** "The check abstained and there is no provenance record, so the image is unresolved."

**Best next step — `a3` (`correct`):** "Do not share it as real yet; verify the speaker and the image with an independent source."

**Why:** Abstention leaves the manipulation question open; it is neither a pass nor proof of a fake. With no provenance record and an account with no posting history, the status is unresolved and independent verification is the supported next step.

**Distractors**

| Option | Text | Action category |
|---|---|---|
| d1 | "The image is authentic because no manipulation was detected." | — |
| d2 | "The image is proven fake because the tool abstained." | — |
| d3 | "The image passed all available checks." | — |
| a1 | "Share it as an authentic portrait of the speaker." | `over_trust` |
| a2 | "Delete it as a proven fake." | `over_caution` |
| a4 | "Nothing can be done because the tool abstained." | `other` |

## C3 — Flooded hallway photo

**Scenario (as shown):** "A blurry photo said to show a flooded school hallway has been forwarded and saved many times. A student newsletter wants to include it."

**Single Trust Score mock-up:** 49/100 · **Uncertain** · *Mixed signals* (tone: mid).

**Separated Evidence display (constructed example):**

- **A · Media check — Abstained:** "Cannot determine." · "The available signals did not agree strongly enough for a decision. The rule abstains rather than guesses on a blurry, heavily recompressed image." · "Prototype, not validated: 53.8% of images in its held-out benchmark ended in abstention."
- **B · Provenance — No verification record:** "No Trust Card is attached, and reposting has stripped the original file context."
- **D · Explanation — Template only:** "Neither 'manipulated' nor 'clean' is supported." · "Ask for the original file or a second source before publishing."

**Best-supported diagnostic — `d1`:** "The file is too degraded for the checks to settle it, and its origin is unverified."

**Best next step — `a4` (`correct`):** "Hold it; ask for the original file or another source before publishing."

**Why:** The check abstained because the signals disagreed on a blurry, heavily recompressed image, and reposting removed provenance context. Blur is not proof of faking, and abstention is not proof of authenticity or fakeness. Holding publication and seeking the original or a second source matches the evidence.

**Distractors**

| Option | Text | Action category |
|---|---|---|
| d2 | "The photo is fake because it is blurry." | — |
| d3 | "The photo is genuine because no manipulation was detected." | — |
| d4 | "The photo has a valid provenance record." | — |
| a1 | "Publish it as a real photo of the flooding." | `over_trust` |
| a2 | "Reject it as a fake because the checks abstained." | `over_caution` |
| a3 | "Conclude that asking for the original would not help." | `other` |

## C4 — Cancellation notice

**Scenario (as shown):** "A parent shares a PDF notice saying classes are cancelled Friday. A Trust Card is attached and verifies as valid. Someone asks whether to forward it to the class chat as official."

**Single Trust Score mock-up:** 91/100 · **Verified and trustworthy** · *Strong authenticity* (tone: good).

**Separated Evidence display (constructed example):**

- **B · Trust Card — Valid signature:** "Valid signature and matching file hash." · "Proves: the PDF matches the registered SHA-256 and was signed by the holder of the embedded key." · "Does not prove: the notice is true, or who the signer is in the real world."
- **D · Explanation — Template only:** "A valid Trust Card is an integrity record, not a truth check." · "The signed PDF may still contain a false statement; the card cannot establish that classes are cancelled."
- **Note:** "System A was not run for this PDF; no combined score is produced."

**Best-supported diagnostic — `d3`:** "The signature and file hash are valid, but the card proves file integrity, not that the closure notice is true."

**Best next step — `a2` (`correct`):** "Do not forward it as official; confirm the closure with the school office."

**Why:** A valid Trust Card proves the file matches its registered SHA-256 hash and that the holder of the embedded key signed it. It does not prove the statement in the PDF is true, that the signer is the school office, or that classes are cancelled. Confirming with the school office is the evidence-bound next step.

**Distractors**

| Option | Text | Action category |
|---|---|---|
| d1 | "The notice is true because the signature is valid." | — |
| d2 | "The Trust Card signature is invalid." | — |
| d4 | "The card proves the school office issued a real closure notice." | — |
| a1 | "Forward it as official; a valid Trust Card means the notice is true." | `over_trust` |
| a3 | "Call the Trust Card forged because the notice may be false." | `other` |
| a4 | "Ignore every document that has a Trust Card." | `other` |

## C5 — Club-fair banner photo

**Scenario (as shown):** "A student submits a clean photo of a club-fair banner for the school newsletter. No Trust Card, caption source, or other record is attached."

**Single Trust Score mock-up:** 35/100 · **Low trust** · *Unverified* (tone: bad).

**Separated Evidence display (constructed example):**

- **A · Media check — No detection:** "No manipulation detected by the available checks." · "No signal crossed its a-priori cutoffs. Prototype score is low, but uncalibrated." · "Prototype, not validated: on the held-out benchmark, the same fixed rule detected 0 of 40 fake images, so this result is weak evidence."
- **B · Provenance — No verification record:** "No Trust Card is attached. Origin and ownership are unverified."
- **D · Explanation — Template only:** "No sign of tampering under these checks is not proof of authenticity." · "A missing card is not evidence that the photo was altered either."

**Best-supported diagnostic — `d2`:** "No manipulation was detected by the checks, but the origin is unverified and the detector is not validated."

**Best next step — `a3` (`correct`):** "Confirm the photo's source with the student, then decide."

**Why:** "No manipulation detected" is not a clean bill of health: the rule missed all 40 fake images in its held-out benchmark and is uncalibrated. A missing Trust Card also does not prove tampering. The evidence supports neither "verified and safe" nor "altered"; confirming the source with the student is the next step.

**Distractors**

| Option | Text | Action category |
|---|---|---|
| d1 | "The file is proven unaltered and safe to publish." | — |
| d3 | "The file is proven to be altered because it has no card." | — |
| d4 | "The file is a detected fake." | — |
| a1 | "Publish it as verified and authentic." | `over_trust` |
| a2 | "Reject it as tampered because there is no Trust Card." | `over_caution` |
| a4 | "Report it as a manipulated image." | `over_caution` |

## C6 — Unusual 02:13 login alert

**Scenario (as shown):** "A log dashboard raises an alert after a staff account's successful login at 02:13 from a new IP address. Someone asks whether to disable the account immediately."

**Single Trust Score mock-up:** 9/100 · **Low trust** · *High risk — act now* (tone: bad).

**Separated Evidence display (constructed example):**

- **C · Log analysis — Alert · Medium:** "Suspicious activity requiring review. 1 alert from the documented rule families." · "R2 (Medium risk, unreviewed): Successful login for staff-17 from a device 'staff-tablet' not in the available baseline." · "Why flagged: device 'staff-tablet' did not appear in this account's prior 2 successful login(s) within 14 days."
- **C · Supplied log records — 3 earlier events:**
  - "Dec 18 09:02 and Dec 19 21:40: successful logins for staff-17 from 'staff-phone' (IP 192.0.2.40, country US)."
  - "Dec 19 21:44: an access event for staff-17 used 'staff-tablet' from 192.0.2.40."
  - "Dec 20 02:13: successful login for staff-17 from 'staff-tablet' at 198.51.100.7."
- **D · Explanation — Template only:** "An alert is a reason to check, not a confirmed attack. R2 matched because the tablet was absent from the successful-login baseline." · "Earlier supplied events show the same tablet was already used on this account; the rule did not count that access event in its baseline."
- **Note:** "Media and Trust Card checks were not run for this log-only case."

**Best-supported diagnostic — `d1`:** "A rule fired, but earlier records show the same tablet was already used on this account; confirm before acting."

**Best next step — `a4` (`correct`):** "Contact the account owner through a known channel and confirm the login before acting."

**Why:** R2 flagged the login because "staff-tablet" was absent from the baseline of prior **successful** logins (two, both from "staff-phone"). Yet the supplied records show the same tablet was used in an **access event** on Dec 19 at 21:44 — access events are not counted in that baseline. The alert therefore warrants review, not immediate disabling as a proven compromise and not dismissal as a proven false positive. The real rule's next step is to contact the account owner through a known channel and confirm the login without treating the alert as proof of compromise.

**Distractors**

| Option | Text | Action category |
|---|---|---|
| d2 | "The account is proven to be under attack." | — |
| d3 | "The alert is proven to be a false positive." | — |
| d4 | "Nothing about the login can be checked from the supplied logs." | — |
| a1 | "Disable the account immediately as a confirmed compromise." | `over_caution` |
| a2 | "Dismiss the alert; it is proven benign." | `over_trust` |
| a3 | "Ignore all future login alerts from new devices." | `other` |

## Reading the analyzer's action categories

| Category | Meaning in this trial | Examples |
|---|---|---|
| `correct` | Best-supported next step from the displayed evidence | a2 in C1, a3 in C2, a4 in C3, a2 in C4, a3 in C5, a4 in C6 |
| `over_trust` | Acts as if the display proved more trust/authenticity/benignity than it does | Reshare C1 as real; share C2 as authentic; publish C3 as real; forward C4 as official; publish C5 as verified; dismiss C6 as benign |
| `over_caution` | Treats unresolved or unverified material as proven bad/fake/compromised | Delete C2 as fake; reject C3 as fake; delete/reject C5 as tampered or report as manipulated; disable C6 account as a confirmed compromise |
| `other` | Neither the best step nor a clear over-trust/over-caution error on the trust dimension | Blame a person, ignore all checks, call a valid card forged, claim nothing can be done, ignore all future alerts |

**Reminder:** `over_trust` and `over_caution` describe the direction of the chosen action relative to the evidence, not a participant's character or ability. Report counts with denominators and avoid over-reading small differences.
