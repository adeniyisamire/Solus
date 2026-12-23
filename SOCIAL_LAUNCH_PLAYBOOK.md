# Solus — social-media and launch playbook

**As of:** 2026-12-22 US local / 2026-12-23 UTC
**Status:** Planning only. **No social-media account, API token, connector, or browser session is connected; no post, direct message, email campaign, or schedule exists.** The only Solus website URL currently public is the **legacy pre-beta GitHub Pages site**, which exposes working files and must not be promoted (see `SECURITY_REVIEW.md`); the existing Sendvid link is only the pitch video, not the app.

## 1. Short answer — what can be connected, and what is needed

This environment has **no built-in social-media connectors**. I cannot create accounts, accept platform terms on your behalf, bypass logins/2FA, or use a personal account silently. Do **not** paste passwords, recovery codes, session cookies, or long-lived tokens into chat.

Safe ways to get Solus in front of people, in order of preference:

| Option | How it works | What is needed from you | Risk / notes |
|---|---|---|---|
| **A. You post manually (recommended)** | I prepare a copy-paste kit: posts, captions, alt text, images, short-video scripts, UTM links, and a posting checklist. You or the team leader post from official team/school accounts. | Approve accounts/copy; an adult/school staff member reviews posts (team members are high-school students). | No credentials shared; simplest and safest; best for platform and school rules. |
| **B. Official platform APIs / approved scheduler** | You create/authorize a developer app or scheduler (e.g., Buffer, Hootsuite, Later, platform-native scheduler) with only the posting permission needed. We wire or test an integration, or prepare a schedule for you to load. | Account owner creates the app, stores tokens in environment variables or a secrets manager, and explicitly approves each post/schedule. Share only what the integration needs — never passwords. | More setup; tokens must be kept secret and revocable; platform review/rate limits may apply. |
| **C. In-app browser, signed in by you** | Only if you explicitly ask and sign in yourself on this machine. I still recommend A or B for persistence. | Explicit go-ahead and your own sign-in; no password sharing. | Session may expire; not needed for manual posting. |

### Hard prerequisites before promoting anything

1. **Fix the legacy public exposure first.** `https://adeniyisamire.github.io/Solus/` is live from an old root-upload workflow and exposes `/submission/`, `/tests/`, `/trial/`, `/evidence/`, logs, and an older 13-page PDF. Decide whether to take it offline, replace it with a `dist/`-only deploy, and/or make the repository private. See `SECURITY_REVIEW.md`.
2. **Deploy the current `1.1.0-beta.1` beta to HTTPS** using the staged `dist/` subset (static host recommended) or Mode B `server.mjs` with a reverse proxy. Then verify live routes, security headers, PWA/offline, phone layout, and that old private paths return 404. See `PRODUCTION_RUNBOOK.md`.
3. **Choose an official contact** (e.g., a team-owned `hello@` mailbox; see `EMAIL_SETUP.md`) and the operator name to show on the Privacy page. No mailbox exists yet.
4. **Approve honest launch copy.** No claim of DOE/ORISE/government/school endorsement, no “validated accuracy,” no real-trial results (the trial was not run), no “100% accurate,” and no claim that Solus beats other tools. The paper’s Marketing Plan already says no official endorsement is implied.
5. **Use the real, current beta URL** — not the legacy site, not the Sendvid video link as a substitute for the app.
6. **No spam.** Launch to opt-in audiences and public feeds; no purchased lists, unsolicited mass DMs, cold email blasts, or automated follow/unfollow. Follow each platform’s rules and any school/parent/guardian rules for minors.

## 2. Recommended channels

| Priority | Channel | Audience / why | Format | Notes |
|---|---|---|---|---|
| 1 | School club / teacher-approved announcement or newsletter | Local students, teachers, families | Short factual note + link | Get school approval; don’t use school logos without permission. |
| 2 | LinkedIn (team leader/team page) | Educators, judges, local STEM/cyber community | 150–250-word post + 1 screenshot | Strongest professional reach for a school project. |
| 3 | X/Twitter | STEM, AI, cybersecurity, challenge community | 3–4 post thread + pinned post | Don’t mass-tag officials or use trending tags deceptively. |
| 4 | Instagram | Students, local community | Carousel (home, dashboard, console, verify) + Reel | Use alt text; avoid admin screenshots/test reports. |
| 5 | YouTube Shorts / TikTok | Broader students | 30–60 s screen-recorded demo | No benchmark images, no fabricated people/results; label synthetic TTS if used. Parent/teacher review for minors. |
| 6 | GitHub (README / Releases) | Developers, judges | Live-site link + release notes | Repository is currently public; don’t add private files; get owner approval before changing visibility. |

Skip: unsolicited mass DMs, bought email lists, automated engagement, posting in official government/ORISE channels, and any wording that implies endorsement.

## 3. Launch copy (drafts — insert `<LIVE_URL>` only after deployment and verification)

### Master one-liner

> Solus is a free, local-first public beta that separates media checks, file-integrity records, and defensive log review — and never merges them into one trust score. Try it at `<LIVE_URL>`. Prototype: System A is built, not validated; core analysis runs in your browser with no account.

### Common caveat (append to posts or keep visible in the thread/alt text)

> Solus is a public-beta prototype for evaluation, not a validated product. System A (media check) is BUILT, NOT VALIDATED: its 80-image face benchmark is small and single-source, and it does not prove real-world accuracy. System C results shown use synthetic logs. Do not upload sensitive media or logs. No U.S. government, DOE, ORISE, or school endorsement is implied.

### LinkedIn post (draft)

> We built Solus — a local-first public beta that keeps three kinds of digital evidence separate:
>
> 1. A media check that combines an on-device image classifier with a separate, transparent signal checklist — and clearly says when it cannot tell.
> 2. A Trust Card that uses SHA-256 and Ed25519 signatures so you can verify whether a file matches a signed record.
> 3. A defensive log analyzer that looks for documented patterns in logs you are authorized to review, with a template-only explanation of what it found and what it cannot conclude.
>
> Solus never collapses these into one “trust score.” Most analysis runs in your browser on your device, with no account required. It also installs as an offline web app.
>
> We are high-school students from Skyline High School, and Solus is our Presidential SI Challenge project. It is a public beta and a prototype: System A is built, not validated, and we describe its limits plainly.
>
> Try it at `<LIVE_URL>` and tell us what is useful or broken. No government or school endorsement is implied.

*(Have the team confirm names/roles before adding any names; keep wording about grades/school consistent with the packet.)*

### X/Twitter thread (draft)

> 1/ We built Solus: a free, local-first public beta that separates media checks, file-integrity records, and defensive log review — and never merges them into one “trust score.” Try it: `<LIVE_URL>`
>
> 2/ Solus runs core analysis in your browser with no account, including an on-device image classifier with a separate checklist. It also installs as an offline web app. Media, logs, and results stay on your device.
>
> 3/ Verification matters more than vibes. A Trust Card checks a file’s SHA-256 and Ed25519 signature. The log analyzer explains the rule that fired and what it can’t prove. No invented facts, no composite score.
>
> 4/ This is a public-beta prototype from a Skyline High School student team. System A is BUILT, NOT VALIDATED (small n=80 face benchmark, single-source), and System C is tested on synthetic logs only. Do not upload sensitive data. No government or school endorsement is implied. Feedback welcome at `<LIVE_URL>`.

### Instagram carousel caption (draft)

> Evidence, not assurances. Solus is a free, local-first public beta that keeps media checks, signed file records, and defensive log review separate — never one made-up trust score. Core analysis runs in your browser, no account needed, and it works offline as an installable web app. Link in bio: `<LIVE_URL>`.
>
> Public-beta prototype. System A is BUILT, NOT VALIDATED (small face-only benchmark); do not upload sensitive media/logs. No government or school endorsement is implied.

Suggested carousel (use fresh screenshots of the deployed beta, not admin/test screens): 1) Home with exact tagline; 2) Dashboard showing separate A/B/C/D cards and “No data for this system”; 3) Console with synthetic log alerts; 4) Verify with a tamper test; 5) Limits page with the BUILT, NOT VALIDATED notice; 6) simple “Try it at `<LIVE_URL>`” end card. Add alt text from §5.

### Short-video script (30–45 s, no synthetic narration needed; if narrated with TTS, disclose it)

1. **0–4 s:** “One trust score can’t tell you what actually happened. So we didn’t build one.” (Show Home.)
2. **4–15 s:** Screen-record Dashboard and Console using the bundled **synthetic** log sample: “Media check, signed file record, log review — separate evidence, separate results.”
3. **15–28 s:** Show Verify tamper test: “When it can’t tell, it says so. No invented facts, no merged score.”
4. **28–38 s:** Show Limits/PUBLIC BETA notice: “Solus is a public-beta prototype. System A is built, not validated. Core checks run on your device.”
5. **38–45 s:** End card: “Try it: `<LIVE_URL>` — Evidence, not assurances.”

Do not show benchmark dataset images, private reports, real user data, or admin screens. Keep the video within platform limits and add captions.

### UTM links (use once live URL exists)

- LinkedIn: `<LIVE_URL>/?utm_source=linkedin&utm_medium=social&utm_campaign=beta_launch`
- X: `<LIVE_URL>/?utm_source=x&utm_medium=social&utm_campaign=beta_launch`
- Instagram: `<LIVE_URL>/?utm_source=instagram&utm_medium=social&utm_campaign=beta_launch`
- Short video: `<LIVE_URL>/?utm_source=shorts&utm_medium=social&utm_campaign=beta_launch`
- Always test one full UTM URL on desktop and mobile after deployment; hash routes are unaffected.

## 4. Assets to prepare (from local files)

- **Link card (1200×630):** clean Solus wordmark/tagline on dark background, using the existing brand lockup; no official government or school logos.
- **Square (1080×1080) and vertical (1080×1920) cards:** exact tagline, “Public beta · Built, not validated,” and `<LIVE_URL>` once live.
- **Screenshots:** reuse fresh `docs/screenshots/home.png`, `dashboard.png`, `console.png`, `verify.png`, `limits.png` from the deployed beta; avoid `admin*.png`, `feedback-success.png` if it contains a test reference, and benchmark images.
- **Short demo clip:** record the deployed site with bundled demo samples/synthetic logs only; no benchmark dataset images; disclose synthetic TTS if used; captions burned in or uploaded.
- **Alt text:** “Solus home page with the tagline Evidence, not assurances and a Public beta notice”; “Solus dashboard with separate cards for Media check, Trust Card, Log analyzer, and Explanation, each showing no data or its own status”; “Solus console showing a synthetic log alert with its rule and evidence”; “Solus Verify page showing a file record tamper test”; “Solus Limits page listing what each system cannot do.”

## 5. Rollout sequence (only after the site is live and verified)

1. **Day 0 — soft launch:** teacher-approved school/club note + LinkedIn post. Pin post; test link in a logged-out private window and on a phone.
2. **Day 1–2:** X thread and Instagram carousel (with alt text).
3. **Day 3–5:** short demo video + invitation to send feedback. If only static Mode A is deployed, the Feedback page will show its unavailable notice; direct feedback to the Solus email or GitHub issues once those exist.
4. **Week 2:** share a short “what we learned / limits” update. Never post fabricated users, testimonials, results, or “validated” claims.
5. **Ongoing:** respond politely, correct mistakes, keep a log of posts/links, and stop posting to any channel that draws spam or harassment.

## 6. What I can do when you say go

- Finalize the copy-paste kit (each post, caption, alt text, image filename, UTM link, and a pre-post checklist).
- After `<LIVE_URL>` is verified live, insert it, test every link, and generate QR codes if useful.
- Create brand-consistent social card images and short demo clips from the deployed local beta (with your approval; no benchmark images or private data).
- If you choose Option B, help design/test the official API or scheduler integration — tokens stay in environment/secrets, least privilege, revocable, explicit approval per post.
- If you choose Option A, package a ready-to-post calendar you can run manually.

## 7. What I cannot do, and what must not be done

- I cannot create social accounts, accept platform terms for you, bypass logins or 2FA, or connect using your passwords; never send passwords, session cookies, recovery codes, or private keys in chat.
- Do not promote the legacy pre-beta GitHub Pages site or any unverified URL; it exposes working files and an older PDF.
- Do not imply DOE, ORISE, U.S. government, or school endorsement; do not claim validated accuracy, real-user results, or trial results (none exist); do not claim Solus is “100% accurate” or better than named tools.
- Do not use bought lists, mass unsolicited DMs/email, automated engagement, or anything that breaks platform or school rules.
- Nothing in this file has been connected, scheduled, or posted.
