# Solus website — start here

This folder is the complete, runnable Solus web app. It is a static site: no build step, no server code, no accounts, no analytics, and no network calls at runtime. All checks run inside the browser.

## Run it locally (2 steps)

You need Python 3 (already installed on this machine).

```powershell
# from this folder
python serve.py
```

That starts a local server and opens `http://127.0.0.1:8080/`. To suppress the browser launch:

```powershell
$env:SOLUS_NO_BROWSER="1"; python serve.py
```

Alternative: `python -m http.server 8080`, then open `http://127.0.0.1:8080/` yourself.

Do **not** open `index.html` by double-clicking it. The app uses ES modules and a service worker, which browsers only allow over `http://` or `https://`.

## Deploy it

The site is plain static files, so any static host works. HTTPS is required for the service worker and offline install.

- **Netlify:** drag this folder onto Netlify Drop, or connect the repo; `netlify.toml` is included.
- **Cloudflare Pages:** upload the folder; `_headers` is included.
- **Vercel:** `vercel` or import the folder; `vercel.json` is included.
- **GitHub Pages:** `.github/workflows/pages.yml` is included for the full repo layout.

See `DEPLOY.md` for the checklist and the exact verification command. After deploying, open the HTTPS URL on a phone and use the browser's "Add to Home Screen" / "Install app" action.

## Monday trial kit (Dec 21, 2026)

The counterbalanced A/B display comparison for 8–10 real Skyline volunteers lives in `trial/` and runs offline straight from the file — no server, no install, no network.

1. **Print** `trial/Solus_Trial_Facilitator_Packet.pdf` (8 pages, US Letter). Pages 1–4 and 7–8 are the run sheet, script, and log; pages 5–6 are the facilitator answer key — keep them away from participants until after the debrief.
2. **Practice once each:** open `trial/index.html?practice=1` in Chrome or Edge. The top-right pill reads `Practice · nothing saved`; nothing is written to browser storage.
3. **On Monday:** open `trial/index.html` (no query string). Confirm the pill reads `Anonymous · offline` and the facilitator bar reads `0 anonymous sessions saved on this browser`, then follow the read-aloud script on packet page 3. Do not use team members or anyone who knows the answer key as participants.
4. **Back up after every 1–2 participants:** click **Download JSON** and **Download CSV** and move both files to a local backup folder **outside `solus/`** (for example `Documents\Solus_Trial_Backups_2026-12-21`). Never upload raw exports or put them in the website folder or a public repository. Each export contains all sessions saved so far.
5. **After the last participant:** verify the final `sessionCount` matches the paper run log, then from `solus/` run the analyzer with outputs written to the backup folder:

```powershell
python tools/analyze_trial.py "C:\path\to\Solus_Trial_Backups_2026-12-21\solus_trial_export_YYYYMMDD-HHMMSS.json" --out "C:\path\to\Solus_Trial_Backups_2026-12-21\analysis.md" --json "C:\path\to\Solus_Trial_Backups_2026-12-21\analysis.json"
```

The analyzer reports **separate** metrics for each display (no composite score, no significance tests). With 8–10 volunteers, report counts with denominators.

The **real trial has not been run yet**: there are no participant data and no results. What is verified is the software: `node tests/test_trial.mjs` (470 checks on synthetic software-test sessions `P01`/`P02` only; 0 external requests), `node trial/case_reference_checks.mjs` (66/66 synthetic fixtures), and `python tools/build_trial_packet.py` (14/14). Full details: `trial/README.md`.

## Where the "AI" lives

Solus is a narrow, rule-based expert system, not a trained model or a language model. The logic is readable JavaScript in `assets/js/`:

| File | What it does |
|---|---|
| `media.js` | Image and sampled-video signal checks (noise, JPEG recompression, colour-channel energy, generator tag) with three outcomes and abstention. **Unvalidated prototype**; its negative benchmark result is shown in the app. |
| `crypto.js`, `trustcard.js` | SHA-256 and Ed25519 provenance cards; five statuses; tamper detection. |
| `logs.js` | Authorized-log rules R1a, R1b, R2, R3, R4; risk levels; human review states; audit log. |
| `explain.js` | Six-field template explanations that cite recorded evidence IDs and refuse trust-score, identity, truth, and instruction-like questions. No LLM. |
| `report.js` | Separate JSON/Markdown exports with no combined score. |
| `app.js` | Hash-routed UI, the offline hero canvas, and page rendering. |

The measured numbers the UI displays come from `data/registry.json`, which is generated from the receipts in `evidence/`. The Benchmarks page reads the four evidence JSON files in `evidence/`.

## What is not included

- No trained detector weights and no validated media detector. System A is labelled **BUILT NOT VALIDATED** and the app shows its measured failure.
- No native iPhone `.ipa` or Android APK. The installable web app is the phone path.
- No public deployment in this folder; deployment configs are ready but no URL is claimed.
- No benchmark images. The external dataset is cached outside the site and is not redistributed.
- No real trial results. The Monday trial kit in `trial/` runs offline and is verified on synthetic software-test sessions only; real participants have not yet taken part, so no participant data or trial outcomes exist.

## Main files

```text
index.html                 app shell and CSP
manifest.webmanifest       installable web app metadata
sw.js                      offline cache (24 files)
serve.py                   local static server
assets/css/app.css         styles
assets/js/*.js             app logic ("the AI")
assets/fonts/, icons/      self-hosted fonts and icons
data/registry.json         measured values used by the UI
data/logs_sample.jsonl     synthetic sample logs
evidence/*.json            receipts shown on Benchmarks
```

Fonts: Geist and IBM Plex Mono, SIL Open Font License.
