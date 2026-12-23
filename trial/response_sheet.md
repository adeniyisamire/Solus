# Paper response sheet and run log

> **ARCHIVED PRE-AI KIT — NOT RUN (2026-12-22).** The planned 2026-12-21 trial was not run; no participant data exist. This sheet is retained only as part of the unrun historical kit.

**Print one copy for Monday.** Keep it with the facilitator, not with the participant. Write only session codes and issue notes — never participants' names, emails, or other identifiers.

## Session header

| Field | Entry |
|---|---|
| Date | ____________________ |
| Location / room | ____________________ |
| Start time / end time | __________ / __________ |
| Facilitator 1 | ____________________ |
| Facilitator 2 | ____________________ |
| Laptop / browser / profile | ____________________ |
| Backup folder (outside `solus/`) | ____________________ |
| Saved-session count at start (facilitator bar) | ______ (expected 0) |
| Printed packet / script version checked | Yes / No |

## Completed-session log (target 8–10)

Record **Display 1 was** from the participant's debrief screen or from the export: write **Single** for the Single Trust Score mock-up or **Separated** for the Separated Evidence display. Do not assume it from the session ID: an abandoned attempt still advances alternation.

| # | Saved count after | Session ID (from screen) | Slot start–end | Display 1 was | JSON + CSV backed up (time) | Issues / comments |
|---:|---:|---|---|---|---|---|
| 1 | 1 | P___ | ____–____ | Single / Separated | ____:____ | |
| 2 | 2 | P___ | ____–____ | Single / Separated | ____:____ | |
| 3 | 3 | P___ | ____–____ | Single / Separated | ____:____ | |
| 4 | 4 | P___ | ____–____ | Single / Separated | ____:____ | |
| 5 | 5 | P___ | ____–____ | Single / Separated | ____:____ | |
| 6 | 6 | P___ | ____–____ | Single / Separated | ____:____ | |
| 7 | 7 | P___ | ____–____ | Single / Separated | ____:____ | |
| 8 | 8 | P___ | ____–____ | Single / Separated | ____:____ | |
| 9 | 9 | P___ | ____–____ | Single / Separated | ____:____ | |
| 10 | 10 | P___ | ____–____ | Single / Separated | ____:____ | |

Back up after every 1–2 completed sessions. Remember that each export contains **all** sessions saved so far. Never click **Clear saved** during the day.

## Interrupted, withdrawn, or excluded attempts (do not count)

| Attempt | Session ID showing (if any) | What happened | Action taken | Facilitator initials |
|---|---|---|---|---|
| | | | | |
| | | | | |
| | | | | |
| | | | | |

Examples: participant stopped or closed the tab before **Finish session** (not saved — mark incomplete); browser crash; participant asked to withdraw after finishing (mark **WITHDRAW — EXCLUDE**, tell both facilitators, exclude from count and comments); software test or practice run (never part of the trial).

## Protocol deviations and incidents

Write down anything that differs from the script: interruptions during a session, browser/storage warning (`in memory only`), cleared saved data, more than 10 or fewer than 8 completions, device/zoom change, a participant who had seen the cases before, a facilitator who gave an unintended hint, or anything else that could affect interpretation.

| Time | Session ID | What happened | Who was present | How it was handled |
|---|---|---|---|---|
| | | | | |
| | | | | |
| | | | | |
| | | | | |

## Backup reconciliation (complete at end of day)

| Check | Result |
|---|---|
| Completed sessions on log (n) | ______ |
| Final JSON `sessionCount` | ______ |
| Final JSON has n × 12 responses | Yes / No |
| Final JSON first-view counts (baseline-first / separated-first) | ______ / ______ |
| Final CSV has 1 header + n × 12 rows | Yes / No |
| Final JSON and CSV copied to backup folder outside `solus/` | Yes / No |
| Raw exports unedited (not saved over by a spreadsheet) | Yes / No |
| Paper run log and sheets stored with raw exports | Yes / No |
| Practice, automated test, incomplete, and excluded attempts kept out of n | Yes / No |
| Comment field reviewed for names or identifying details before quoting | Yes / No |
| Role mix (optional): student ___ · teacher ___ · staff ___ · other ___ · prefer not to say ___ | Total = n |
| Facilitator 1 initials / time | ____________ / ______ |
| Facilitator 2 initials / time | ____________ / ______ |

**Local storage check.** In Windows Explorer or Finder, confirm the backup folder holds the final `.json` and `.csv` files and (if backed up more than once) the earlier timestamped copies. Do not upload these files to the Solus website, a public repository, group chat, or the competition video. Keep them only in the team's approved local storage.

**Note for the analyzer.** Use the final JSON export (preferred) or CSV. Run `python tools/analyze_trial.py "<export>" --out "<folder>\analysis.md" --json "<folder>\analysis.json"` from `solus/`, writing outputs outside `solus/`. The report validates the export and shows separate metrics for each display; it does not compute a combined score. See `trial/README.md` for details.
