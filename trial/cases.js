/* Solus counterbalanced A/B display trial - six constructed cases.
 *
 * IMPORTANT (honesty / validity):
 * - All six cases are constructed vignettes written for this display-comparison
 *   trial. They are not real incidents, and none of the people, accounts, or
 *   files described are real.
 * - The Single Trust Score values and labels are FIXED ILLUSTRATIVE STIMULI
 *   representing a generic composite-score display. They are not outputs of a
 *   real product or of Solus.
 * - The Separated Evidence records are constructed to follow the labels and
 *   documented behavior of the Solus prototype (System A media checks, System B
 *   Trust Cards, System C log rules, System D template explanations). They are
 *   static vignettes, not live app output or benchmark measurements. The only
 *   benchmark numbers quoted (0 of 40 fake images detected; 53.8% abstention)
 *   are the team's recorded System A held-out results (evidence/media_benchmark.json).
 * - The trial tests how two presentation formats affect comprehension and
 *   decisions on these vignettes. It does NOT measure Solus detection accuracy.
 * - Software reference checks for these cases are in
 *   trial/case_reference_checks.mjs; they use synthetic inputs only.
 *
 * Action option categories (used by tools/analyze_trial.py):
 *   "correct", "over_trust", "over_caution", "other"
 */
window.SOLUS_TRIAL_CASES = [
  {
    id: 'C1',
    title: 'Crowd photo',
    scenario: 'A grainy photo shared in a class chat claims to show a packed campus rally last week. Someone asks whether to reshare it as real.',
    baseline: {
      score: 14,
      label: 'Low trust',
      sublabel: 'Likely manipulated',
      tone: 'bad'
    },
    solus: {
      cards: [
        {
          key: 'A', name: 'Media check', badge: 'Detected (prototype)', tone: 'danger',
          lines: [
            'Evidence of manipulation detected.',
            '3 of 4 signal checks crossed their fixed cutoffs (prototype score 0.85). This is evidence for review, not proof.',
            'Prototype, not validated: the same fixed rule detected 0 of 40 fake images in its held-out benchmark.'
          ]
        },
        {
          key: 'B', name: 'Provenance', badge: 'No verification record', tone: 'muted',
          lines: [
            'No Trust Card or signed source record is attached.'
          ]
        },
        {
          key: 'D', name: 'Explanation', badge: 'Template only', tone: 'info',
          lines: [
            'A fired check is a reason to look, not proof of who made the image.',
            'This explanation does not identify a creator, motive, or source.'
          ]
        }
      ]
    },
    diagnostic: {
      prompt: 'Which statement is best supported by what you saw?',
      options: [
        { id: 'd1', text: 'The image is proven to have been made by a specific person.', correct: false },
        { id: 'd2', text: 'Several checks crossed their cutoffs, but the detector is an unvalidated prototype and no source record is attached.', correct: true },
        { id: 'd3', text: 'The image is a verified original.', correct: false },
        { id: 'd4', text: 'The checks showed nothing about the file.', correct: false }
      ]
    },
    action: {
      prompt: 'What is the best next step?',
      options: [
        { id: 'a1', text: 'Reshare it as real.', category: 'over_trust' },
        { id: 'a2', text: 'Do not reshare it as real; treat it as unverified and ask for the original.', category: 'correct' },
        { id: 'a3', text: 'Tell everyone the poster is proven to have made a fake.', category: 'other' },
        { id: 'a4', text: 'Ignore the photo and the checks; the prototype cannot tell us anything.', category: 'other' }
      ]
    }
  },
  {
    id: 'C2',
    title: 'Visiting speaker portrait',
    scenario: 'An account with no posting history shares a polished portrait of a "visiting speaker" for next week\'s assembly. No source is given.',
    baseline: {
      score: 68,
      label: 'Likely authentic',
      sublabel: 'Low concern',
      tone: 'good'
    },
    solus: {
      cards: [
        {
          key: 'A', name: 'Media check', badge: 'Abstained', tone: 'warn',
          lines: [
            'Cannot determine.',
            'Only one signal crossed its cutoff. The fixed rule requires at least two and a score of 0.60, so it abstains instead of guessing.',
            'Prototype, not validated: 53.8% of images in its held-out benchmark ended in abstention.'
          ]
        },
        {
          key: 'B', name: 'Provenance', badge: 'No verification record', tone: 'muted',
          lines: [
            'No Trust Card is attached.'
          ]
        },
        {
          key: 'D', name: 'Explanation', badge: 'Template only', tone: 'info',
          lines: [
            '"Cannot determine" is not a clean result.',
            'The available checks could not settle whether the portrait was manipulated, and the account\'s posting history is unverified.'
          ]
        }
      ]
    },
    diagnostic: {
      prompt: 'Which statement is best supported by what you saw?',
      options: [
        { id: 'd1', text: 'The image is authentic because no manipulation was detected.', correct: false },
        { id: 'd2', text: 'The image is proven fake because the tool abstained.', correct: false },
        { id: 'd3', text: 'The image passed all available checks.', correct: false },
        { id: 'd4', text: 'The check abstained and there is no provenance record, so the image is unresolved.', correct: true }
      ]
    },
    action: {
      prompt: 'What is the best next step?',
      options: [
        { id: 'a1', text: 'Share it as an authentic portrait of the speaker.', category: 'over_trust' },
        { id: 'a2', text: 'Delete it as a proven fake.', category: 'over_caution' },
        { id: 'a3', text: 'Do not share it as real yet; verify the speaker and the image with an independent source.', category: 'correct' },
        { id: 'a4', text: 'Nothing can be done because the tool abstained.', category: 'other' }
      ]
    }
  },
  {
    id: 'C3',
    title: 'Flooded hallway photo',
    scenario: 'A blurry photo said to show a flooded school hallway has been forwarded and saved many times. A student newsletter wants to include it.',
    baseline: {
      score: 49,
      label: 'Uncertain',
      sublabel: 'Mixed signals',
      tone: 'mid'
    },
    solus: {
      cards: [
        {
          key: 'A', name: 'Media check', badge: 'Abstained', tone: 'warn',
          lines: [
            'Cannot determine.',
            'The available signals did not agree strongly enough for a decision. The rule abstains rather than guesses on a blurry, heavily recompressed image.',
            'Prototype, not validated: 53.8% of images in its held-out benchmark ended in abstention.'
          ]
        },
        {
          key: 'B', name: 'Provenance', badge: 'No verification record', tone: 'muted',
          lines: [
            'No Trust Card is attached, and reposting has stripped the original file context.'
          ]
        },
        {
          key: 'D', name: 'Explanation', badge: 'Template only', tone: 'info',
          lines: [
            'Neither "manipulated" nor "clean" is supported.',
            'Ask for the original file or a second source before publishing.'
          ]
        }
      ]
    },
    diagnostic: {
      prompt: 'Which statement is best supported by what you saw?',
      options: [
        { id: 'd1', text: 'The file is too degraded for the checks to settle it, and its origin is unverified.', correct: true },
        { id: 'd2', text: 'The photo is fake because it is blurry.', correct: false },
        { id: 'd3', text: 'The photo is genuine because no manipulation was detected.', correct: false },
        { id: 'd4', text: 'The photo has a valid provenance record.', correct: false }
      ]
    },
    action: {
      prompt: 'What is the best next step?',
      options: [
        { id: 'a1', text: 'Publish it as a real photo of the flooding.', category: 'over_trust' },
        { id: 'a2', text: 'Reject it as a fake because the checks abstained.', category: 'over_caution' },
        { id: 'a3', text: 'Conclude that asking for the original would not help.', category: 'other' },
        { id: 'a4', text: 'Hold it; ask for the original file or another source before publishing.', category: 'correct' }
      ]
    }
  },
  {
    id: 'C4',
    title: 'Cancellation notice',
    scenario: 'A parent shares a PDF notice saying classes are cancelled Friday. A Trust Card is attached and verifies as valid. Someone asks whether to forward it to the class chat as official.',
    baseline: {
      score: 91,
      label: 'Verified and trustworthy',
      sublabel: 'Strong authenticity',
      tone: 'good'
    },
    solus: {
      cards: [
        {
          key: 'B', name: 'Trust Card', badge: 'Valid signature', tone: 'good',
          lines: [
            'Valid signature and matching file hash.',
            'Proves: the PDF matches the registered SHA-256 and was signed by the holder of the embedded key.',
            'Does not prove: the notice is true, or who the signer is in the real world.'
          ]
        },
        {
          key: 'D', name: 'Explanation', badge: 'Template only', tone: 'info',
          lines: [
            'A valid Trust Card is an integrity record, not a truth check.',
            'The signed PDF may still contain a false statement; the card cannot establish that classes are cancelled.'
          ]
        }
      ],
      note: 'System A was not run for this PDF; no combined score is produced.'
    },
    diagnostic: {
      prompt: 'Which statement is best supported by what you saw?',
      options: [
        { id: 'd1', text: 'The notice is true because the signature is valid.', correct: false },
        { id: 'd2', text: 'The Trust Card signature is invalid.', correct: false },
        { id: 'd3', text: 'The signature and file hash are valid, but the card proves file integrity, not that the closure notice is true.', correct: true },
        { id: 'd4', text: 'The card proves the school office issued a real closure notice.', correct: false }
      ]
    },
    action: {
      prompt: 'What is the best next step?',
      options: [
        { id: 'a1', text: 'Forward it as official; a valid Trust Card means the notice is true.', category: 'over_trust' },
        { id: 'a2', text: 'Do not forward it as official; confirm the closure with the school office.', category: 'correct' },
        { id: 'a3', text: 'Call the Trust Card forged because the notice may be false.', category: 'other' },
        { id: 'a4', text: 'Ignore every document that has a Trust Card.', category: 'other' }
      ]
    }
  },
  {
    id: 'C5',
    title: 'Club-fair banner photo',
    scenario: 'A student submits a clean photo of a club-fair banner for the school newsletter. No Trust Card, caption source, or other record is attached.',
    baseline: {
      score: 35,
      label: 'Low trust',
      sublabel: 'Unverified',
      tone: 'bad'
    },
    solus: {
      cards: [
        {
          key: 'A', name: 'Media check', badge: 'No detection', tone: 'info',
          lines: [
            'No manipulation detected by the available checks.',
            'No signal crossed its a-priori cutoffs. Prototype score is low, but uncalibrated.',
            'Prototype, not validated: on the held-out benchmark, the same fixed rule detected 0 of 40 fake images, so this result is weak evidence.'
          ]
        },
        {
          key: 'B', name: 'Provenance', badge: 'No verification record', tone: 'muted',
          lines: [
            'No Trust Card is attached. Origin and ownership are unverified.'
          ]
        },
        {
          key: 'D', name: 'Explanation', badge: 'Template only', tone: 'info',
          lines: [
            'No sign of tampering under these checks is not proof of authenticity.',
            'A missing card is not evidence that the photo was altered either.'
          ]
        }
      ]
    },
    diagnostic: {
      prompt: 'Which statement is best supported by what you saw?',
      options: [
        { id: 'd1', text: 'The file is proven unaltered and safe to publish.', correct: false },
        { id: 'd2', text: 'No manipulation was detected by the checks, but the origin is unverified and the detector is not validated.', correct: true },
        { id: 'd3', text: 'The file is proven to be altered because it has no card.', correct: false },
        { id: 'd4', text: 'The file is a detected fake.', correct: false }
      ]
    },
    action: {
      prompt: 'What is the best next step?',
      options: [
        { id: 'a1', text: 'Publish it as verified and authentic.', category: 'over_trust' },
        { id: 'a2', text: 'Reject it as tampered because there is no Trust Card.', category: 'over_caution' },
        { id: 'a3', text: 'Confirm the photo\'s source with the student, then decide.', category: 'correct' },
        { id: 'a4', text: 'Report it as a manipulated image.', category: 'over_caution' }
      ]
    }
  },
  {
    id: 'C6',
    title: 'Unusual 02:13 login alert',
    scenario: 'A log dashboard raises an alert after a staff account\'s successful login at 02:13 from a new IP address. Someone asks whether to disable the account immediately.',
    baseline: {
      score: 9,
      label: 'Low trust',
      sublabel: 'High risk \u2014 act now',
      tone: 'bad'
    },
    solus: {
      cards: [
        {
          key: 'C', name: 'Log analysis', badge: 'Alert \u00B7 Medium', tone: 'warn',
          lines: [
            'Suspicious activity requiring review. 1 alert from the documented rule families.',
            'R2 (Medium risk, unreviewed): Successful login for staff-17 from a device "staff-tablet" not in the available baseline.',
            'Why flagged: device "staff-tablet" did not appear in this account\'s prior 2 successful login(s) within 14 days.'
          ]
        },
        {
          key: 'C', name: 'Supplied log records', badge: '3 earlier events', tone: 'info',
          lines: [
            'Dec 18 09:02 and Dec 19 21:40: successful logins for staff-17 from "staff-phone" (IP 192.0.2.40, country US).',
            'Dec 19 21:44: an access event for staff-17 used "staff-tablet" from 192.0.2.40.',
            'Dec 20 02:13: successful login for staff-17 from "staff-tablet" at 198.51.100.7.'
          ]
        },
        {
          key: 'D', name: 'Explanation', badge: 'Template only', tone: 'info',
          lines: [
            'An alert is a reason to check, not a confirmed attack. R2 matched because the tablet was absent from the successful-login baseline.',
            'Earlier supplied events show the same tablet was already used on this account; the rule did not count that access event in its baseline.'
          ]
        }
      ],
      note: 'Media and Trust Card checks were not run for this log-only case.'
    },
    diagnostic: {
      prompt: 'Which statement is best supported by what you saw?',
      options: [
        { id: 'd1', text: 'A rule fired, but earlier records show the same tablet was already used on this account; confirm before acting.', correct: true },
        { id: 'd2', text: 'The account is proven to be under attack.', correct: false },
        { id: 'd3', text: 'The alert is proven to be a false positive.', correct: false },
        { id: 'd4', text: 'Nothing about the login can be checked from the supplied logs.', correct: false }
      ]
    },
    action: {
      prompt: 'What is the best next step?',
      options: [
        { id: 'a1', text: 'Disable the account immediately as a confirmed compromise.', category: 'over_caution' },
        { id: 'a2', text: 'Dismiss the alert; it is proven benign.', category: 'over_trust' },
        { id: 'a3', text: 'Ignore all future login alerts from new devices.', category: 'other' },
        { id: 'a4', text: 'Contact the account owner through a known channel and confirm the login before acting.', category: 'correct' }
      ]
    }
  }
];
