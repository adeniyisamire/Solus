# Deploying Solus

**Current deployment status: NOT YET DEPLOYED.** No hosting account, token, or CLI is configured in the build environment, so this folder only contains ready-to-use configuration. Nothing here claims a public URL exists — add the live URL here and in the 10-page submission once it is verified.

The site is a static folder. No build step, no server code, no environment variables. Host the contents of `solus/` (this folder) at the domain root over HTTPS. HTTPS is required for the service worker (offline mode) and Home Screen installation, except on `localhost`.

## Files already configured

| Host | Config | Notes |
|---|---|---|
| Netlify | `netlify.toml`, `_headers` | Publish directory `.`; security headers + CSP; `sw.js` no-cache. |
| Vercel | `vercel.json` | Framework `null`, same headers. Import the repo with Root Directory = `solus` (or push this folder as the repo). |
| Cloudflare Pages | `_headers` | Build command: none. Output directory: `/` (or the folder root). `_headers` sets CSP and cache rules. |
| GitHub Pages | `.github/workflows/pages.yml` | Assumes `solus/` is its own repo with Pages source = GitHub Actions. Pages cannot set custom headers; CSP is also enforced by the `<meta http-equiv>` tag in `index.html`. |
| Local | `python serve.py 8080` | `http://127.0.0.1:8080/`, no browser pop-up with `SOLUS_NO_BROWSER=1`. |

## Fastest paths

1. **Netlify Drop (no account CLI needed):** open <https://app.netlify.com/drop>, drag the `solus/` folder, wait for the HTTPS URL. Then run the post-deploy checks below.
2. **Netlify CLI:** `npx netlify-cli deploy --dir=. --prod` from this folder (needs `netlify login` or `NETLIFY_AUTH_TOKEN`).
3. **Vercel CLI:** `npx vercel --prod` from this folder (needs `vercel login` or `VERCEL_TOKEN`). Set the project root to this folder.
4. **GitHub Pages:** create a repository from the contents of `solus/`, push to `main`, Settings → Pages → Source: GitHub Actions. The workflow runs the 80 self-tests before publishing.
5. **Cloudflare Pages:** connect the repo, leave the build command empty, set the output directory to the folder that contains `index.html`.

Do not commit tokens. None are stored in this folder.

## Post-deploy checklist (run against the live HTTPS URL)

- [ ] `https://<domain>/` loads with the hero “Evidence, not assurances.” and no console errors.
- [ ] `https://<domain>/manifest.webmanifest` returns `200` with `Content-Type: application/manifest+json`.
- [ ] `https://<domain>/sw.js` returns `200` with `Cache-Control: no-cache`.
- [ ] DevTools → Application → Manifest shows name **Solus**, 192 and 512 icons, `standalone`.
- [ ] DevTools → Application → Service Workers shows **activated and running**; Cache Storage shows `solus-offline-v2` with 24 responses.
- [ ] Open `#/benchmarks`: System A shows AUROC 0.73, recall 0.00, abstention 53.8%, state `ACTUAL — EXTERNAL DATASET`.
- [ ] Console → “Load synthetic sample logs” shows 2 alert cards; “Explain this alert” shows “Evidence-bound check passed”.
- [ ] Verify → “Prepare a synthetic demo card” → “Verify latest signed card” returns “Valid signature and matching file hash”.
- [ ] Turn the phone/server to airplane mode (or stop the local server), reload/reopen: the app still opens and the synthetic log sample still runs.
- [ ] iPhone: Safari → Share → Add to Home Screen → open from Home Screen once online → Airplane Mode → reopen and run the three checks. Android: Chrome → Install app → same check. Record device/OS in the receipt.
- [ ] Run `node tests/verify_site.mjs https://<domain>/` and save the output (it writes `evidence/site_verification.json`).
- [ ] Replace `[LIVE URL — VERIFY]` placeholders in `submission/` and add the URL to `README.md`.

## What not to publish elsewhere

The benchmark images are **not** in this folder; they live in `../solus-benchmark-cache/` outside the site and are not redistributed. `benchmark_media/manifest.json` contains only URLs, labels, dimensions and SHA-256 hashes.
