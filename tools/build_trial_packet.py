#!/usr/bin/env python3
"""Render and verify the printable Solus trial facilitator packet.

Source:  trial/packet_print.html
Output:  trial/Solus_Trial_Facilitator_Packet.pdf
Receipt: trial/packet_build_receipt.json

The packet is a facilitator document for the Monday, 2026-12-21 display
comparison trial. It contains no participant data and reports no trial results.
It is rendered locally with headless Chrome or Edge; no network access is used.

Usage (from solus/):
    python tools/build_trial_packet.py
    python tools/build_trial_packet.py --skip-render
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import html as html_mod
import json
import os
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "trial" / "packet_print.html"
OUT = ROOT / "trial" / "Solus_Trial_Facilitator_Packet.pdf"
RECEIPT = ROOT / "trial" / "packet_build_receipt.json"
EXPECTED_PAGES = 8
EXPECTED_SIZE_IN = (8.5, 11.0)

REQUIRED = [
    "Two displays. Six cases. Real volunteers.",
    "counterbalanced A/B display comparison, not a blinded trial",
    "All six cases and both displays are constructed examples",
    "does not measure Solus detection accuracy",
    "Anonymous · offline",
    "0 anonymous sessions saved on this browser",
    "First, Display 1",
    "Now, Display 2",
    "Which display would you rather have when a real decision matters?",
    "0 of 40 fake images",
    "53.8%",
    "Crowd photo",
    "Visiting speaker portrait",
    "Flooded hallway photo",
    "Cancellation notice",
    "Club-fair banner photo",
    "Unusual 02:13 login alert",
    "in memory only (browser storage unavailable)",
    "tools/analyze_trial.py",
    "no combined/composite score",
    "Never upload them to the website, public repos, group chat, or video",
]

PLACEHOLDER_PATTERNS = [
    r"\bTODO\b",
    r"\bTBD\b",
    r"\[INSERT",
    r"lorem ipsum",
    r"\[VERIFY\s*[—-]",
]


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 16), b""):
            h.update(chunk)
    return h.hexdigest()


def ws(text: str) -> str:
    text = unicodedata.normalize("NFKC", text or "")
    text = text.replace("\u00ad", "")
    return re.sub(r"\s+", " ", text).strip()


def html_text(fragment: str) -> str:
    fragment = re.sub(r"<style.*?</style>", " ", fragment, flags=re.S)
    fragment = re.sub(r"<[^>]+>", " ", fragment)
    return ws(html_mod.unescape(fragment))


def find_browser() -> str | None:
    env = os.environ.get("SOLUS_CHROME")
    candidates: list[str] = []
    if env:
        candidates.append(env)
    if os.name == "nt":
        for base in (os.environ.get("PROGRAMFILES", r"C:\Program Files"),
                     os.environ.get("PROGRAMFILES(X86)", r"C:\Program Files (x86)")):
            candidates += [
                os.path.join(base, "Google", "Chrome", "Application", "chrome.exe"),
                os.path.join(base, "Microsoft", "Edge", "Application", "msedge.exe"),
            ]
    candidates += [
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
    ]
    for c in candidates:
        if c and Path(c).exists():
            return c
    import shutil
    for name in ("google-chrome", "chromium", "chromium-browser", "chrome", "msedge"):
        found = shutil.which(name)
        if found:
            return found
    return None


def render_pdf(browser: str) -> tuple[list[str], str, str]:
    if OUT.exists():
        OUT.unlink()
    args = [
        browser,
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--no-pdf-header-footer",
        "--run-all-compositor-stages-before-draw",
        "--virtual-time-budget=10000",
        f"--print-to-pdf={OUT}",
        SRC.resolve().as_uri(),
    ]
    proc = subprocess.run(args, capture_output=True, text=True, timeout=180)
    if not OUT.exists() or OUT.stat().st_size == 0:
        raise RuntimeError(
            "Headless browser did not write the PDF.\n"
            f"exit={proc.returncode}\nstdout={proc.stdout[-800:]}\nstderr={proc.stderr[-800:]}"
        )
    return args, (proc.stdout or "")[-300:], (proc.stderr or "")[-300:]


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--skip-render", action="store_true", help="verify the existing PDF without re-rendering")
    args = ap.parse_args()

    try:
        from pypdf import PdfReader
    except Exception as exc:  # pragma: no cover
        print(f"pypdf is required: {exc}")
        return 1

    if not SRC.exists():
        print(f"Missing source: {SRC}")
        return 1

    checks: list[dict] = []

    def check(cid: str, ok: bool, detail: str = "") -> bool:
        checks.append({"id": cid, "ok": bool(ok), "detail": detail})
        return bool(ok)

    source_html = SRC.read_text(encoding="utf-8")
    source_body = source_html.split("<body>", 1)[1] if "<body>" in source_html else source_html
    source_text = html_text(source_body)

    render_info: dict = {}
    if not args.skip_render:
        browser = find_browser()
        if not browser:
            print("No Chrome/Edge/Chromium executable found. Set SOLUS_CHROME to its path.")
            return 1
        try:
            render_args, stdout_tail, stderr_tail = render_pdf(browser)
        except Exception as exc:
            print(f"Render failed: {exc}")
            return 1
        render_info = {
            "executable": browser,
            "args": render_args[:-1] + ["<file-uri-of-trial/packet_print.html>"],
            "stdoutTail": stdout_tail,
            "stderrTail": stderr_tail,
        }

    if not OUT.exists():
        print(f"Missing PDF: {OUT}")
        return 1

    reader = PdfReader(str(OUT))
    pages = list(reader.pages)
    page_texts = [ws(p.extract_text() or "") for p in pages]
    pdf_ws = ws("\n".join(page_texts))
    pdf_bytes = OUT.stat().st_size
    sizes = []
    for p in pages:
        mb = p.mediabox
        sizes.append((round(float(mb.width) / 72.0, 2), round(float(mb.height) / 72.0, 2)))

    check("source-exists", True, SRC.name)
    check("pdf-exists", pdf_bytes > 0, f"{pdf_bytes} bytes")
    check("page-count-8", len(pages) == EXPECTED_PAGES,
          f"{len(pages)} page(s); expected {EXPECTED_PAGES}")
    check("pdf-under-10mb", pdf_bytes < 10 * 1024 * 1024, f"{pdf_bytes} bytes")
    check("all-pages-letter", all(s == EXPECTED_SIZE_IN for s in sizes),
          ", ".join(f"{w}x{h} in" for w, h in sizes))
    check("all-pages-have-text", all(len(t) > 80 for t in page_texts),
          "; ".join(f"p{i + 1}={len(t)} chars" for i, t in enumerate(page_texts)))
    check("page-numbers-2-to-8",
          all(f"{i + 1} / 8" in page_texts[i] for i in range(1, EXPECTED_PAGES)),
          "page footers present on pages 2-8")
    check("source-has-no-external-urls",
          not re.search(r"https?://", source_html, flags=re.I),
          "no http(s) URLs in printable source")

    missing_pdf = [frag for frag in REQUIRED if ws(frag) not in pdf_ws]
    check("required-fragments-in-pdf", not missing_pdf,
          f"{len(REQUIRED) - len(missing_pdf)}/{len(REQUIRED)} present" +
          (f"; missing: {missing_pdf}" if missing_pdf else ""))

    missing_src = [frag for frag in REQUIRED if ws(frag) not in source_text]
    check("required-fragments-in-source", not missing_src,
          f"{len(REQUIRED) - len(missing_src)}/{len(REQUIRED)} present" +
          (f"; missing: {missing_src}" if missing_src else ""))

    placeholders = []
    for pat in PLACEHOLDER_PATTERNS:
        if re.search(pat, source_html, flags=re.I) or re.search(pat, pdf_ws, flags=re.I):
            placeholders.append(pat)
    check("no-placeholders", not placeholders,
          "none" if not placeholders else f"matched: {placeholders}")

    check("honesty-statements-present",
          all(s in pdf_ws for s in [
              "fixed illustrative stimuli",
              "not a blinded trial",
              "Never upload them to the website",
          ]),
          "constructed cases, mock-up baseline, non-blinded, no upload")

    geometry_note = "skipped: PyMuPDF not installed"
    try:
        import pymupdf  # optional layout guard; pypdf remains the core dependency
        doc = pymupdf.open(str(OUT))
        overlaps: list[str] = []
        too_low: list[str] = []
        for pi, page in enumerate(doc, 1):
            blocks = [b for b in page.get_text("blocks") if len(b) >= 7 and b[6] == 0]
            for i in range(len(blocks)):
                r1 = pymupdf.Rect(blocks[i][:4])
                if r1.y1 > 790:
                    too_low.append(f"p{pi} block bottom {r1.y1:.1f}pt")
                for j in range(i + 1, len(blocks)):
                    r2 = pymupdf.Rect(blocks[j][:4])
                    inter = r1 & r2
                    if not inter.is_empty and inter.get_area() > 2:
                        overlaps.append(
                            f"p{pi} area {inter.get_area():.0f}pt2: "
                            f"{blocks[i][4][:30]!r} / {blocks[j][4][:30]!r}")
        check("no-overlapping-text-blocks", not overlaps,
              "none" if not overlaps else "; ".join(overlaps[:4]))
        check("text-inside-page-bounds", not too_low,
              "all text above 790 pt" if not too_low else "; ".join(too_low[:4]))
        geometry_note = "checked with PyMuPDF text block boxes"
    except ImportError:
        geometry_note = "skipped: PyMuPDF not installed"

    passed = sum(1 for c in checks if c["ok"])
    total = len(checks)
    receipt = {
        "schema": "solus.trial.packet_build/1",
        "what": "Printable facilitator packet for the Solus counterbalanced A/B display-comparison trial",
        "notTrialData": True,
        "builtAt": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": {
            "path": "trial/packet_print.html",
            "sha256": sha256_file(SRC),
            "bytes": SRC.stat().st_size,
        },
        "pdf": {
            "path": "trial/Solus_Trial_Facilitator_Packet.pdf",
            "sha256": sha256_file(OUT),
            "bytes": pdf_bytes,
            "pages": len(pages),
            "pageSizesInches": [f"{w} x {h}" for w, h in sizes],
            "producer": str((reader.metadata or {}).get("/Producer", "")),
        },
        "render": render_info,
        "geometryCheck": geometry_note,
        "checks": checks,
        "passed": passed,
        "total": total,
        "pass": passed == total,
    }
    RECEIPT.write_text(json.dumps(receipt, indent=2) + "\n", encoding="utf-8")

    for c in checks:
        print(f"  {'ok  ' if c['ok'] else 'FAIL'} {c['id']}: {c['detail']}")
    print(f"Checks: {passed}/{total} passed")
    print(f"PDF: {OUT.relative_to(ROOT)} — {len(pages)} pages, {pdf_bytes} bytes, SHA-256 {receipt['pdf']['sha256']}")
    print(f"Receipt: {RECEIPT.relative_to(ROOT)}")
    return 0 if passed == total else 1


if __name__ == "__main__":
    raise SystemExit(main())
