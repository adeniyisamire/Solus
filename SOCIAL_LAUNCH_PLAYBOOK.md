# Solus — social launch playbook (implemented, owner-gated)

**As of:** 2026-12-22 US local / 2026-12-23 UTC.
**Sole creator on all public and launch copy:** **Samuel Adeniyi** — “Created by Samuel Adeniyi.” The public site and launch kit name no other creators. Solus is an independent student project; no school, DOE, ORISE, or government endorsement is implied.

**Status: built and tested, but nothing has been posted, scheduled, or connected.** The live public beta is <https://adeniyisamire.github.io/Solus/>. The in-app launch hub (`#/share`), launch-copy source (`assets/launch/launch-kit.json`), generated images (`assets/launch/`), dry-run publisher (`tools/social_publish.mjs`), and owner-gated workflow (`.github/workflows/social-publish.yml`) are in place. **No social-media account, API token, developer app, or scheduler is connected; no post, DM, email campaign, or schedule exists.** Posting requires owner accounts/tokens and explicit publish confirmation; a school or club post also needs an adult/school reviewer.

## 1. Posting order — competition deliverables first

1. **Confirm the deadline** (`SI.Challenge@doe.gov`) and complete the competition submission first. The earliest stated deadline is **December 23, 2026, 5:00 pm ET / 2:00 pm PT (22:00Z)** until confirmed; see `SUBMISSION_CHECKLIST.md` and `OUTSTANDING_INFORMATION_REQUEST.md`.
2. Only after the submission is confirmed, post from the official accounts using the order below.
3. **Lead with strengths in promotional copy.** Channel posts, scripts, cards, and alt text showcase what Solus does — on-device AI, signed Trust Cards, defensive log review, Evidence Console, deterministic explanations, offline PWA, and local-first privacy — without limitation lists or “what it cannot do” language. Detailed limits and caveats stay on the public Limits and Benchmarks pages and in the kit’s internal `caveat` field. Never imply that DOE, ORISE, the Challenge, or Skyline High School endorses Solus, never call it validated or “100% accurate,” and avoid “ahead of other AI companies/models.” System A remains **BUILT, NOT VALIDATED** on the site (n=80 caveat), System C benchmark results use synthetic logs, and the real trial was **not run**.

## 2. What is live and where the copy lives

| Piece | Where | What it does |
|---|---|---|
| Live public beta | <https://adeniyisamire.github.io/Solus/> | Static, allowlisted `dist/` on GitHub Pages; local analysis, on-device AI, offline PWA work. Feedback/Admin show the static-host notice because there is no `/api/` on Pages. |
| In-app launch hub | `#/share` (also linked in the footer and from the home page) | Shows six channel cards with ready copy, alt text, UTM links, asset previews, QR code, native-share button, and copy-to-clipboard buttons. **It never posts anything.** |
| Launch kit (single source of copy) | `assets/launch/launch-kit.json` (`solus.launch_kit/1`) | One record per channel: `id`, `slot`, `text`/`tweets`/`script`, `altText`, `link`, assets, timing, notes. Tests assert benefit-led, sole-creator channel copy with no limitation lists, tracked links, and the internal `caveat`/guardrails. |
| Images and QR | `assets/launch/` | `social-card-1200x630.png` (also the Open Graph/Twitter card), `square-1080.jpg`, `vertical-1080x1920.jpg`, `qr-code.png`, `qr-code.svg`, and six Instagram carousel frames (`instagram-01-home.jpg` … `instagram-06-card.jpg`; frame 5 is the benefit-led `instagram-05-features.jpg` feature card). |
| Asset generator | `tools/build_launch_assets.py` | Rebuilds the QR, cards, feature-led carousel frames, and title card from `docs/screenshots/` and the brand palette (frames 1–4 use screenshots; frame 5 is the generated “Built for the real world” feature card). Run `node tests/verify_site.mjs <url>` first if the UI changed so screenshots are current. |
| Publisher | `tools/social_publish.mjs` | **Dry-run by default.** Programmatic posting for X, LinkedIn, and Instagram only; school, GitHub, and TikTok/Shorts are manual-only. Uses official APIs and owner-provided tokens from environment variables. |
| Workflow | `.github/workflows/social-publish.yml` | Manual `workflow_dispatch` (default `publish=false`) behind the `social` environment; optional daily schedule is off unless repository variables explicitly enable it. |

Refresh after UI/copy edits:

```powershell
python tools/build_launch_assets.py     # after verify_site.mjs refreshes docs/screenshots/
node tests/test_social.mjs              # 10/10 launch-kit + publisher checks (mocked fetch, no network)
node tests/run_tests.mjs                # 177/177 self-tests incl. 12 launch checks
```

## 3. Six channels and slots

UTM links are fixed in the launch kit (`utm_campaign=beta_launch`; `utm_source` = channel). Keep the same links in manual and API posts.

| Channel | Slot | Suggested time (UTC) | Suggested local (PT) | Publishing mode | Images |
|---|---|---|---|---|---|
| School / club announcement | `day0-school` | 2026-12-23 23:45Z (after the earliest deadline) | Dec 23, 3:45 pm | **Manual only**, reviewed by an adult/school staff member | social card |
| GitHub README / Release | `day0-github` | 2026-12-23 23:30Z | Dec 23, 3:30 pm | **Manual only** (owner GitHub login; no `gh` CLI installed) | social card |
| LinkedIn | `day0-linkedin` | 2026-12-24 14:00Z | Dec 24, 6:00 am | API or manual | social card + square |
| X / Twitter | `day0-x` | 2026-12-24 16:00Z | Dec 24, 8:00 am | API thread or manual | social card |
| Instagram | `day1-instagram` | 2026-12-25 16:00Z | Dec 25, 8:00 am | API carousel or manual | six carousel frames |
| TikTok / YouTube Shorts | `day2-shorts` | 2026-12-26 17:00Z | Dec 26, 9:00 am | **Manual only** (record from the script in the hub) | vertical card, QR, social card |

Times are suggestions, not scheduled jobs. Nothing fires automatically.

## 4. Option A — manual posting (recommended; works today)

1. Open <https://adeniyisamire.github.io/Solus/#/share>.
2. Pick a channel card. Copy the text (or thread/script), download/use the listed image(s), and use the UTM link shown.
3. Paste into the official account of **Samuel Adeniyi** (or a school/club account only with an adult/school reviewer’s approval). Do not share passwords, MFA codes, recovery codes, or session cookies with anyone.
4. Attach alt text from the card. Do not show admin/feedback test screens, benchmark images (they are not redistributed), or anything that implies endorsement.
5. For GitHub: update the repository README link/release notes from the `day0-github` card using the owner’s GitHub login.
6. Check the post after publishing; delete or correct anything misleading immediately.

## 5. Option B — official APIs and owner-gated workflow

Only the account owner creates the developer apps, accepts their terms, and stores tokens. Never paste passwords, MFA codes, session cookies, or private keys into chat. Tokens are read from environment variables or GitHub secrets and are never printed. API posting is implemented **only** for X, LinkedIn, and Instagram; manual-only slots are refused by the publisher.

### Publisher CLI

```powershell
node tools/social_publish.mjs --list                         # all slots and providers
node tools/social_publish.mjs --slot day0-x                   # dry-run: prints the plan, makes no request
node tools/social_publish.mjs --slot day1-instagram           # dry-run carousel plan
# Publish only after review and explicit approval:
$env:SOLUS_SOCIAL_PUBLISH = "PUBLISH day0-x"                 # exact confirmation phrase
node tools/social_publish.mjs --slot day0-x
```

- Without `SOLUS_SOCIAL_PUBLISH` exactly equal to `PUBLISH <slot>`, the CLI is a dry-run: **zero network requests**.
- Required owner-provided secrets (environment or GitHub secrets):

| Provider | Required secrets | Optional variables |
|---|---|---|
| X (thread) | `X_API_KEY`, `X_API_SECRET`, `X_ACCESS_TOKEN`, `X_ACCESS_TOKEN_SECRET` (OAuth 1.0a user context, read+write) | — |
| LinkedIn | `LINKEDIN_ACCESS_TOKEN` (post permission), `LINKEDIN_AUTHOR_URN` (e.g. `urn:li:person:…` or organization URN) | `LINKEDIN_VERSION` |
| Instagram | `INSTAGRAM_USER_ID` (Instagram professional account linked to a Meta app), `META_ACCESS_TOKEN` | `META_GRAPH_VERSION` |

- Image URLs in API posts point at the public Pages assets under `assets/launch/`; they must be reachable without login (they are). Instagram publishing creates item containers, a carousel container, then publishes it via the Graph API.

### GitHub Actions workflow (`.github/workflows/social-publish.yml`)

1. In repository Settings → Environments, create **`social`** and add required reviewers so any real publish waits for approval.
2. Add only the secrets for the channels you actually use; set `LINKEDIN_VERSION` / `META_GRAPH_VERSION` as repository variables if the defaults need overriding.
3. Run **Actions → “Publish Solus launch post” → Run workflow** with a slot, keep `publish=false` first (dry-run), and read the output.
4. To publish, run again with `publish=true` and `confirm` exactly `PUBLISH <slot>`. The job runs `node --test tests/test_social.mjs` before planning.
5. **Optional schedule** (off by default): the daily cron (`0 15 * * *`) only publishes when **all** of these are true: repository variable `SOLUS_SOCIAL_SCHEDULER_ENABLED=true`; the slot is non-manual; its `suggestedFor` UTC date is today in UTC; repository variable `SOLUS_SOCIAL_CONFIRM` exactly matches `PUBLISH <slot>`. Otherwise the run exits without network access. Manual slots (school, GitHub, Shorts) are always refused.

### Owner setup checklist (blocked until done by the owner)

- [ ] X developer account/app with OAuth 1.0a user-context keys and read/write permission; confirm the posting account is Samuel Adeniyi’s official account.
- [ ] LinkedIn app with “Share on LinkedIn”/`w_member_social` (or the organization posting permission), token, and author URN; decide personal vs school/organization page.
- [ ] Meta developer app with Instagram Graph API access, an Instagram professional account, `INSTAGRAM_USER_ID`, and a long-lived `META_ACCESS_TOKEN` (check current Meta token/permission requirements).
- [ ] GitHub: owner creates the Release/README edit manually or supplies a scoped token if an API path is later approved.
- [ ] School/club: an adult/school staff reviewer approves the `day0-school` copy and the account used.
- [ ] Add secrets directly in GitHub or local environment; never send them in chat. Rotate any token that is exposed.

## 6. Copy and safety rules (enforced by tests and review)

- **Sole creator:** public site and launch copy say **“Created by Samuel Adeniyi.”** No other names, no “we/team” creator framing, no team roster. Historical evidence files about the frozen competition packet are not launch copy.
- **Benefit-led, honest promotion:** showcase the strengths in every post, card, and script. Do not add limitation lists, “what it cannot do,” “not validated,” “do not upload,” or synthetic-scope lines to promotional copy; those remain in `kit.caveat`, the site’s Limits/Benchmarks pages, and the frozen submission. Never claim “100% accurate,” “validated,” “hacking governments,” “fixing government problems,” “stronger than other AI companies/models,” or “face of the world AI.”
- **No implied endorsement:** the public site, About/Home/footer, metadata, and `kit.caveat` state “Independent student project; no school, DOE, ORISE, or government endorsement is implied.” Channel copy stays benefit-led and avoids any endorsement implication.
- **No sensitive data:** never ask people to upload sensitive files/logs or send personal data through feedback; the Pages site has no feedback API anyway.
- **No unsolicited mass DMs/emails or bought lists.** No auto-follow, auto-reply, or engagement bots.
- **No benchmark images or demo-only test screenshots.** Carousel frames use Home, Dashboard, Console, Verify, the benefit-led “Built for the real world” feature card, and the square card — no Limits page.
- **Accessibility:** use the provided alt text; keep captions readable; the Shorts script is in the launch kit.
- **Platform and school rules:** follow each platform’s terms and any school/parent rules for a student project; if a post would speak for a school or club, get an adult/school reviewer first.
- **Truthful bug/feedback handling:** the live Pages build is static; direct people to the project contact once one exists (no Solus mailbox exists today).

## 7. Verified, unverified, and next steps

| Item | State |
|---|---|
| Live beta URL and `#/share` hub on allowlisted `dist/` | **Deployed and live-verified** (launch commit `639630e`, Pages run `51232130725`; see `evidence/receipts.md` R21/R22; details in `DEPLOY.md`) |
| Launch kit + 11 generated images, QR, carousel | **Built and locally verified** (benefit-led copy and assets); 10/10 `tests/test_social.mjs`; 12 launch self-tests |
| Publisher dry-run, mocked X/LinkedIn/Instagram publish, schedule gating | **Tested with mocked fetch**; no live API call has been made |
| Social accounts, app review, tokens, live posting | **Not done — owner action**; no accounts or tokens exist in this workspace |
| GitHub Release, school/club post | **Not done — owner/adult action**; manual only |
| Optional scheduler | **Off** unless owner sets the repository variables and approves the `social` environment |

Read next: `DEPLOY.md` (deployment state), `evidence/receipts.md` (receipts R21–R22), `SUBMISSION_CHECKLIST.md` (submit before posting).
