# Submission-video verification — existing master and Sendvid link (team-confirmed current, 2026-12-22)

**Status: TEAM-CONFIRMED CURRENT VIDEO/LINK (2026-12-22) — SECOND-ENVIRONMENT TEST STILL OPEN.** On 2026-12-22 the team stated: “You have the current video and the submission packet already. They are outdated probably.” The existing master MP4 and Sendvid link are therefore treated as the team's current submission video; the team acknowledged they are probably outdated. This report verifies the existing master MP4 and the existing public Sendvid page/stream as found on 2026-12-22 (US local) / 2026-12-23 UTC. No video was re-encoded, re-uploaded, or replaced.

## Files and link checked

| Item | Result |
|---|---|
| Master file | `C:\Users\Adeni\AppData\Local\Temp\opencode\solus_video\Solus_Submission_Video.mp4` |
| Master size / SHA-256 | 42,205,476 bytes (40.25 MiB) / `2863f37282ea804916a70b805e1c4cfa2edd36adcd224b1c1be6c383a51fd4ab` |
| Master format (FFmpeg inspection) | MP4 (isom), 3:54.63 (234.63 s), 1920x1080, H.264 High yuv420p 30 fps, AAC LC mono 44.1 kHz, bitrate ~1,439 kb/s; container title `Solus - Evidence, not assurances. (submission video)`; comment discloses live Chrome capture, synthetic TTS, demo-only, no benchmark images |
| Master full decode | `ffmpeg -v error -i <master> -f null -` exit 0, empty stderr (clean decode) |
| Public page | `https://sendvid.com/vhax9n3t` — HTTP 200, `text/html; charset=utf-8`, 34,562 bytes, no login required to load; page title `Solus Submission Video - Sendvid`; `og:title` `Solus Submission Video`; embeds a video/mp4 `<source>` |
| Fresh browser profile / incognito | Headless Chrome 159 with a new empty user-data-dir and `--incognito` loaded the page and the `<source>` element; no stored cookies/session used; page title matched. This is a fresh-profile/incognito-equivalent check, not a manual private-window check on a second computer. |
| Public stream (downloaded via the page's `<source>` URL) | HTTP 200, `video/mp4`, `Content-Length` 12,124,983 bytes, `Accept-Ranges: bytes`; 00:03:54.67, 1280x720, 24 fps, H.264 Constrained Baseline yuv420p + AAC LC stereo 44.1 kHz (Sendvid re-encode) |
| Downloaded stream SHA-256 | `20824b26f0820ad28b9d6188829b14b43a106fb38ae9642c59debb682eb8cc4a` (this download; the signed stream URL changes per page load and provider re-encodes are not promised byte-identical) |
| Stream full decode | `ffmpeg -v error -i <stream> -f null -` exit 0, empty stderr (clean decode) |
| Stream frame spot-check | 10 frames at 2, 15, 35, 60, 90, 120, 150, 180, 210, 230 s extracted and reviewed as a contact sheet: Solus title/claim, the "record, an alert, a score" scene, four-section overview, Console/log/AI demo screens, caveat/negative-result scene, offline scene, closing lines present; no benchmark dataset images, no real people or private screens, no credentials visible |

The page sets a normal host cookie; no payment, password, login, or account was needed to reach the video. Sendvid's generic login form appears elsewhere on the page but does not gate playback. The signed media URL inside the page is short-lived, so the durable public link is the Sendvid page, not the signed stream URL.

## Content and correspondence with the project

- `video/timeline.json`: 11 contiguous scenes, total 234.63 s; 1.0 s pre-roll, 5.0 s end hold. The script narrates the thesis, systems A-D, live local-media/AI/Trust Card/log/explanation demos using bundled demo samples, that nothing leaves the browser, the n=80 benchmark and its caveats, the earlier 0/40 negative result, BUILT NOT VALIDATED, the unrun real Skyline trial, offline reload/on-device AI, and closing lines.
- The stream frames show the Solus local UI, `$10B+` fraud statistic, "A record, an alert, a score — none is a verdict", "Four sections. Three separate verdicts. No composite score.", System C synthetic logs, "Evidence of manipulation detected" on the synthetic demo face, and the closing four-line box.
- The video metadata, timeline, `submission/solus_submission.html` §10, and `evidence/ai_assistance_log.md` all disclose: live local Chrome capture with runtime-injected overlay/captions, synthetic Microsoft Zira TTS narration, bundled demo samples only, no benchmark images, no fabricated footage/participants/results.
- No claim of government endorsement, no claim of real-world accuracy, no claim that the real trial ran, and no forbidden framing ("face of world AI", stronger than other companies, fixing government problems) was found in the narration script.

## Requirement checks

| Requirement | Result |
|---|---|
| One video, <= 4 minutes | Master 3:54.63; public stream 3:54.67; under 4:00 |
| <= 300 MB | Master 42.2 MB; public stream 12.1 MB |
| Public, no-password link | Sendvid page returned 200 without login; fresh-profile/incognito load succeeded; stream downloaded without authentication |
| Video content created by team / no fabricated footage | Cannot be proven from the artifact; timeline/record scripts document live capture + synthetic TTS; team confirmed this as the current video 2026-12-22; explicit authorship/disclosure acceptance still open |
| Disclose TTS/live capture | Yes, in §10, AI log, and master metadata |
| No benchmark images / private info in spot-check | No benchmark images or credentials observed in the 10 sampled frames; full-video visual review by a human is still recommended |
| Test link on several types of computers | **Not yet independently verified** — only this Windows machine/network was tested. Team action required. |

## Limitations of this verification

- This was a headless Chrome/command-line check on one Windows machine and one network; it cannot substitute for opening `https://sendvid.com/vhax9n3t` in a normal private window on a second computer/phone/network.
- The stream was decoded and sampled at 10 timestamps; a human did not listen to the full audio in this review. The narration script and metadata were inspected, and the master/stream both decoded cleanly.
- The team has confirmed the existing master path and Sendvid link as the current versions (2026-12-23 UTC record of the 2026-12-22 message) but did not explicitly confirm that Sendvid is an acceptable host. The master is also kept outside the repository (a `Downloads` copy was checked on 2026-12-22 and is **not** present) and should be backed up by the team to a durable team-controlled location.
- The existing artifact is consistent with the earlier 111-check/27-check paper and beta progress; it does not mention the later 12-route beta, feedback/admin inbox, or 165-check suite. That is acceptable if the video and paper describe the same submitted state, but the team must decide whether a re-record is needed after any paper rebuild.

## Required user confirmation

1. ~~Confirm the master MP4 above and `https://sendvid.com/vhax9n3t` are the current video/link.~~ **Done 2026-12-22** (team message; team notes it is probably outdated).
2. **Still open:** open the link in a private window on a second computer/network, confirm it plays without login, and record the date/device/network result.
3. Confirm the team accepts the TTS/live-capture disclosure and that the content is original/team-created; if any paper rebuild happens, decide whether to keep this video (updating paper text accordingly) or re-record it.
