#!/usr/bin/env python3
"""Build and verify the Solus 2027 Presidential SI Challenge submission PDF.

What this script does
---------------------
1. Renders ``submission/solus_submission.html`` to
   ``submission/Solus_2027_Trailblazer_Skyline.pdf`` with headless Chrome
   (Edge is used as a fallback). No network access is needed.
2. Reads the PDF back with pypdf and runs the mechanical auto-lose checks from
   the master prompt: 1 title page + 10 content pages, <= 30 MB, required
   sections in order, takeaway per section, paragraphs <= 4 sentences, labelled
   and sourced Figure/Table, status labels on every Solution item, only the
   allowed evidence tags, banned words absent, forbidden claims absent,
   closing lines verbatim and in order at the end, body text >= 12 pt, and the
   reported numbers consistent with ``data/registry.json`` and the evidence
   JSON files.
3. Writes ``submission/build_receipt.json`` with the observed results and a
   list of every remaining ``[VERIFY — ...]`` placeholder.

Usage
-----
    python submission/build_submission.py            # draft build
    python submission/build_submission.py --final    # fails if placeholders remain

Exit codes: 0 = all hard checks passed (draft mode); 1 = a hard check failed,
or --final was given while placeholders remain.
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import html
import json
import os
import re
import shutil
import subprocess
import sys
import unicodedata
from pathlib import Path

SUB = Path(__file__).resolve().parent
ROOT = SUB.parent
SRC = SUB / "solus_submission.html"
OUT = SUB / "Solus_2027_Trailblazer_Skyline.pdf"
RECEIPT = SUB / "build_receipt.json"
REGISTRY = ROOT / "data" / "registry.json"
MEDIA_EVIDENCE = ROOT / "evidence" / "media_benchmark.json"
LOG_EVIDENCE = ROOT / "evidence" / "log_benchmark.json"

ALLOWED_STATUS = [
    "BUILT AND VERIFIED",
    "BUILT NOT VALIDATED",
    "PARTIALLY IMPLEMENTED",
    "PROTOTYPE",
    "PLANNED",
    "NOT IMPLEMENTED",
]
ALLOWED_TAGS = ["ACTUAL", "FACT", "ESTIMATE", "PLANNED", "SYNTHETIC", "UNVALIDATED", "VERIFY"]
SECTIONS = [
    ("summary", "01 · Summary", "Summary"),
    ("objective", "02 · The objective", "The Objective"),
    ("solution", "03 · The solution", "The Solution"),
    ("safety", "04 · Safety", "Safety"),
    ("research", "05 · Research supporting the novel approach", "Research Supporting the Novel Approach"),
    ("learning", "06 · Learning achievements", "Learning Achievements"),
    ("next", "07 · Next steps", "Next Steps"),
    ("guide", "08 · User guide", "User Guide"),
    ("marketing", "09 · Marketing plan", "Marketing Plan"),
    ("references", "10 · References and acknowledgements", "References and Acknowledgements"),
]
BANNED_WORDS = [
    "revolutionary", "cutting-edge", "game-changing", "game changer", "seamless",
    "disruptive", "leverage", "synergy", "next-generation", "world-class",
    "unprecedented", "empowering", "groundbreaking", "state-of-the-art", "unlock",
    "holistic", "paradigm shift",
]
FORBIDDEN_CLAIMS = [
    "100% accurate", "detects all deepfakes", "proves a person is lying",
    "prevents all attacks", "government-approved", "confirmed attack", "AI detects it",
]
CLOSING_LINES = [
    "Turn on airplane mode. Watch it still work.",
    "It will be wrong sometimes, and it will say so.",
    "Trust should be accessible. Our core detection tools are free to use.",
    "Solus does not tell you what to trust. It shows you what the evidence supports.",
]
REMAINING_TODO = [
    "Confirm the title-page grades and name spellings (Samuel Adeniyi: Grade 11; Ethan Birchenall: Grade 12); grade sources are recorded in submission/README.md.",
    "Paste the public, no-password video URL on the title page and confirm it opens in a private window.",
    "Have Samuel Adeniyi, Ethan Birchenall, and Kristie Bennett read the Section 6 role summaries and Section 10 acknowledgement; they are drawn only from the master brief's gate ownership and recorded receipts, with no invented personal experiences, and should be corrected if the team's own account differs.",
    "Add the live HTTPS URL if the site is deployed, or keep the NOT IMPLEMENTED label and [VERIFY] tag.",
    "Review every AI-assisted element against the guidebook rule that project content be original to the team, and check the official rules at si.gov (the October 2026 guidebook states that it does not replace them).",
]

TEAM_REPORTED = {
    "registrationCompleted": True,
    "reportedOn": "2026-12-19",
    "source": "team message in working session (\"I have already registered\")",
    "independentlyVerified": False,
    "note": "Team-reported only; team eligibility and the official rules at si.gov remain the team's responsibility.",
}

TEAM_IDENTITY = [
    {
        "name": "Samuel Adeniyi",
        "school": "Skyline High School",
        "grade": "11",
        "gradeBasis": "Skyline High School transcript report dated 2026-10-13: graduation requirements year 2028; grade 10 completed in 2025-26.",
    },
    {
        "name": "Ethan Birchenall",
        "school": "Skyline High School",
        "grade": "12",
        "gradeBasis": "Skyline High School 2025-26 athletics listings (April 2026) list grade 11; 2026-27 is grade 12.",
    },
]


# --------------------------------------------------------------------------- #
# helpers
# --------------------------------------------------------------------------- #
def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 16), b""):
            h.update(chunk)
    return h.hexdigest()


def ws(text: str) -> str:
    """Normalize unicode and collapse whitespace (for prose comparisons)."""
    text = unicodedata.normalize("NFKC", text)
    text = text.replace("\u00ad", "").replace("\ufb01", "fi").replace("\ufb02", "fl")
    return re.sub(r"\s+", " ", text).strip()


def squash(text: str) -> str:
    return re.sub(r"\s+", "", ws(text))


def compact(text: str) -> str:
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", text)).lower()


def html_text(fragment: str) -> str:
    fragment = re.sub(r"<style.*?</style>", " ", fragment, flags=re.S)
    fragment = re.sub(r"<[^>]+>", " ", fragment)
    return ws(html.unescape(fragment))


ABBREV = ["e.g.", "i.e.", "vs.", "pp.", "p.", "No.", "Fig.", "v1.0.0", "U.S.", "Dr.", "Mr."]


def sentence_count(text: str) -> int:
    dot = "\u2024"
    x = re.sub(
        r"\[(?:\d[\d,\s]*|VERIFY[^\]]*|ACTUAL|FACT|ESTIMATE|PLANNED|SYNTHETIC|UNVALIDATED)\]",
        " ",
        text,
    )
    for a in ABBREV:
        x = x.replace(a, a.replace(".", dot))
    x = re.sub(r"\b([A-Z])\.", lambda m: m.group(1) + dot, x)
    parts = re.split(r"[.!?][\u201d\"\u2019)]*\s+(?=[\u201c\"A-Z0-9(])", x.strip())
    return len([p for p in parts if re.search(r"[A-Za-z0-9]", p)])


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
        f"--print-to-pdf={OUT}",
        "--virtual-time-budget=10000",
        SRC.resolve().as_uri(),
    ]
    proc = subprocess.run(args, capture_output=True, text=True, timeout=180)
    if not OUT.exists() or OUT.stat().st_size == 0:
        raise RuntimeError(
            "Headless browser did not write the PDF.\n"
            f"exit={proc.returncode}\nstdout={proc.stdout[-800:]}\nstderr={proc.stderr[-800:]}"
        )
    return args, (proc.stdout or "")[-400:], (proc.stderr or "")[-400:]


# --------------------------------------------------------------------------- #
# main
# --------------------------------------------------------------------------- #
def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--final", action="store_true", help="fail if any placeholder or draft note remains")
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
    body = source_html.split("<body>", 1)[1]
    style = source_html.split("<style>", 1)[1].split("</style>", 1)[0]

    # ------------------------------------------------------------------ render
    render_info: dict = {}
    if not args.skip_render:
        browser = find_browser()
        if not browser:
            print("No Chrome/Edge/Chromium executable found. Set SOLUS_CHROME to its path.")
            return 1
        render_args, stdout_tail, stderr_tail = render_pdf(browser)
        render_info = {
            "executable": browser,
            "args": render_args[:-1] + ["<file-uri-of-submission/solus_submission.html>"],
            "stdoutTail": stdout_tail,
            "stderrTail": stderr_tail,
        }

    if not OUT.exists():
        print(f"Missing PDF: {OUT}")
        return 1

    reader = PdfReader(str(OUT))
    pages = list(reader.pages)
    page_texts = [(p.extract_text() or "") for p in pages]
    pdf_ws = ws("\n".join(page_texts))
    pdf_squash = squash(pdf_ws)
    pdf_compact_lower = compact(pdf_ws)
    pdf_bytes = OUT.stat().st_size
    producer = ""
    try:
        producer = str((reader.metadata or {}).get("/Producer", ""))
    except Exception:
        pass

    # -------------------------------------------------------- layout checks
    check(
        "page-count-11",
        len(pages) == 11,
        f"{len(pages)} page(s) = 1 title page + {max(0, len(pages) - 1)} content page(s); expected 11",
    )
    check(
        "pdf-under-30mb",
        pdf_bytes <= 30 * 1024 * 1024,
        f"{pdf_bytes:,} bytes ({pdf_bytes / 1024 / 1024:.2f} MB); limit 30 MB",
    )
    letter = all(
        abs(float(p.mediabox.width) - 612) <= 1.5 and abs(float(p.mediabox.height) - 792) <= 1.5
        for p in pages
    )
    check("page-size-letter", letter, "all pages 612 x 792 pt (US Letter)")

    page1 = ws(page_texts[0]) if page_texts else ""
    page2_lines = [ln.strip() for ln in (page_texts[1] if len(page_texts) > 1 else "").splitlines() if ln.strip()]
    page2_first = page2_lines[0].upper() if page2_lines else ""
    page_last_lines = [ln.strip() for ln in (page_texts[-1] if page_texts else "").splitlines() if ln.strip()]
    page_last = page_last_lines[-1] if page_last_lines else ""

    title_expected = [
        "SOLUS", "Evidence, Not Assurances", "Separated Evidence for Media Authenticity and Defensive Security",
        "Samuel Adeniyi", "Ethan Birchenall", "Skyline High School", "Kristie Bennett",
        "Public video link", "Team members", "Team leader", "Solus_2027_Trailblazer_Skyline",
    ]
    p1_lower = page1.lower()
    missing_title = [t for t in title_expected if t.lower() not in p1_lower]
    check("title-page-fields", not missing_title, "missing: " + ", ".join(missing_title) if missing_title else "all required title-page fields present on page 1")

    check(
        "title-page-fits-page-1",
        "01 · SUMMARY" not in page1.upper() and "SUMMARY" not in page1.upper().replace("EXECUTIVE SUMMARY", ""),
        "title page contains the project title, members, leader, video link, labels and footer; no section 01 content on page 1",
    )
    check(
        "content-starts-page-2",
        page2_first.startswith("01 · SUMMARY"),
        f"first line of page 2: {page2_first!r}",
    )

    # ---------------------------------------------------------- closing lines
    closing_expected_ws = " ".join(CLOSING_LINES)
    tail_ok = pdf_ws.endswith(closing_expected_ws)
    positions = [pdf_ws.find(line) for line in CLOSING_LINES]
    order_ok = all(p >= 0 for p in positions) and positions == sorted(positions)
    single_ok = all(pdf_ws.count(line) == 1 for line in CLOSING_LINES)
    check(
        "closing-lines-verbatim-in-order-at-end",
        tail_ok and order_ok and single_ok,
        f"endsWithClosing={tail_ok}; inOrder={order_ok}; eachOnce={single_ok}; last line of page {len(pages)}: {page_last!r}",
    )
    check(
        "closing-third-line-followed-by-principle",
        CLOSING_LINES[3] in pdf_ws and pdf_ws.rfind(CLOSING_LINES[3]) > pdf_ws.rfind(CLOSING_LINES[2]),
        "third closing line is followed by the Solus principle sentence",
    )

    # ------------------------------------------------------------ banned words
    squashed_lower = compact(pdf_ws)
    banned_hits = []
    for term in BANNED_WORDS:
        pattern = r"(?<![a-z])" + re.escape(term.lower()) + r"(?![a-z])"
        if re.search(pattern, pdf_ws.lower()) or compact(term) in squashed_lower:
            banned_hits.append(term)
    check("banned-words-absent", not banned_hits, f"{len(BANNED_WORDS)} terms checked; hits: {banned_hits or 'none'}")

    # --------------------------------------------------------- forbidden claims
    claim_hits = []
    for phrase in FORBIDDEN_CLAIMS:
        if compact(phrase) in squashed_lower:
            claim_hits.append(phrase)
    check("forbidden-claims-absent", not claim_hits, f"{len(FORBIDDEN_CLAIMS)} phrases checked; hits: {claim_hits or 'none'}")

    # ------------------------------------------------------ sections in order
    html_sections = re.findall(r'<section class="sec" id="([^"]+)">(.*?)</section>', body, flags=re.S)
    ids = [s[0] for s in html_sections]
    expected_ids = [s[0] for s in SECTIONS]
    check("section-order-html", ids == expected_ids, f"HTML section ids: {ids}")

    eyebrow_positions = []
    for _, eyebrow, _ in SECTIONS:
        pos = pdf_ws.lower().find(eyebrow.lower())
        eyebrow_positions.append((eyebrow, pos))
    found_all = all(p >= 0 for _, p in eyebrow_positions)
    increasing = found_all and all(eyebrow_positions[i][1] < eyebrow_positions[i + 1][1] for i in range(len(eyebrow_positions) - 1))
    check(
        "section-order-pdf",
        found_all and increasing,
        "; ".join(f"{e}={p}" for e, p in eyebrow_positions),
    )

    # --------------------------------------------- takeaways, paragraph limits
    takeaway_results = []
    for sid, _, _ in SECTIONS:
        sec_match = next((m for m in html_sections if m[0] == sid), None)
        if not sec_match:
            takeaway_results.append((sid, False, "section missing"))
            continue
        tm = re.search(r'<div class="takeaway">(.*?)</div>', sec_match[1], flags=re.S)
        if not tm:
            takeaway_results.append((sid, False, "no takeaway"))
            continue
        t = html_text(tm.group(1))
        t = re.sub(r"^Takeaway\s*", "", t)
        n = sentence_count(t)
        takeaway_results.append((sid, n == 1, f"{n} sentence(s): {t[:70]}..."))
    check(
        "takeaway-one-sentence-each-section",
        all(ok for _, ok, _ in takeaway_results),
        "; ".join(f"{sid}:{'OK' if ok else 'FAIL(' + d + ')'}" for sid, ok, d in takeaway_results),
    )

    para_violations = []
    para_count = 0
    max_sent = 0
    for m in re.finditer(r"<(p|li)[^>]*>(.*?)</\1>", body, flags=re.S):
        if m.group(1) == "li":
            before = body[max(0, m.start() - 600):m.start()]
            if 'class="refs"' in before or "ol class=\"refs\"" in before:
                continue
        t = html_text(m.group(2))
        if not t:
            continue
        para_count += 1
        n = sentence_count(t)
        max_sent = max(max_sent, n)
        if n > 4:
            para_violations.append({"sentences": n, "text": t[:140]})
    check(
        "paragraphs-max-4-sentences",
        not para_violations,
        f"{para_count} paragraphs/list items checked; max {max_sent} sentences; violations: {para_violations or 'none'}",
    )

    # ------------------------------------------ figures and tables labelled/sourced
    fig_caps = re.findall(r"<figcaption>(.*?)</figcaption>", body, flags=re.S)
    tbl_caps = re.findall(r'<table class="tbl">\s*<caption>(.*?)</caption>', body, flags=re.S)
    figure_labels = [re.match(r"\s*(Figure\s+\d+\.)", html_text(c)) for c in fig_caps]
    table_labels = [re.match(r"\s*(Table\s+\d+\.)", html_text(c)) for c in tbl_caps]
    figures_ok = (
        len(fig_caps) == 1
        and bool(figure_labels[0])
        and [m.group(1) for m in figure_labels if m] == ["Figure 1."]
        and "source" in html_text(fig_caps[0]).lower()
    )
    table_nums = [m.group(1) for m in table_labels if m]
    tables_ok = (
        len(tbl_caps) == 3
        and table_nums == ["Table 1.", "Table 2.", "Table 3."]
        and all(bool(m) for m in table_labels)
        and all("source" in html_text(c).lower() for c in tbl_caps)
    )
    check("figures-labelled-sourced", figures_ok, f"figcaptions={len(fig_caps)}; labels={[m.group(1) if m else None for m in figure_labels]}; each cites Source")
    check("tables-labelled-sourced", tables_ok, f"tables={len(tbl_caps)}; labels={table_nums}; each cites Source")

    # --------------------------------------------------------- status labels
    st_spans = [html_text(x) for x in re.findall(r'<span class="st [^"]*">(.*?)</span>', body, flags=re.S)]
    bad_st = sorted({x for x in st_spans if x not in ALLOWED_STATUS})
    check(
        "status-labels-only-allowed-six",
        not bad_st and len(st_spans) > 0,
        f"{len(st_spans)} status labels; counts: "
        + ", ".join(f"{lbl}={st_spans.count(lbl)}" for lbl in ALLOWED_STATUS if st_spans.count(lbl))
        + (f"; disallowed: {bad_st}" if bad_st else ""),
    )

    solution_html = next((h for sid, h in html_sections if sid == "solution"), "")
    first_table = solution_html.split("</table>", 1)[0] if "<table" in solution_html else ""
    table1_rows = re.findall(r"<tr>(.*?)</tr>", first_table, flags=re.S)
    data_rows = [r for r in table1_rows if "<td" in r]
    rows_with_label = []
    for r in data_rows:
        labels = [html_text(x) for x in re.findall(r'<span class="st [^"]*">(.*?)</span>', r, flags=re.S)]
        rows_with_label.append((html_text(r.split("</td>", 1)[0])[:46], labels))
    rows_ok = len(data_rows) == 9 and all(len(labels) == 1 and labels[0] in ALLOWED_STATUS for _, labels in rows_with_label)
    check(
        "table-1-every-built-item-labelled",
        rows_ok,
        "; ".join(f"{name} -> {'/'.join(labels) or 'MISSING'}" for name, labels in rows_with_label),
    )

    sol_h3 = re.findall(r"<h3>(.*?)</h3>", solution_html, flags=re.S)
    h3_labels = []
    for h in sol_h3:
        labels = [html_text(x) for x in re.findall(r'<span class="st [^"]*">(.*?)</span>', h, flags=re.S)]
        h3_labels.append((html_text(re.sub(r'<span class="st[^>]*>.*?</span>', "", h, flags=re.S))[:50], labels))
    check(
        "solution-subsystems-each-labelled",
        len(sol_h3) == 5 and all(len(labels) == 1 and labels[0] in ALLOWED_STATUS for _, labels in h3_labels),
        "; ".join(f"{name} -> {'/'.join(labels) or 'MISSING'}" for name, labels in h3_labels),
    )

    dst_labels = [html_text(x) for x in re.findall(r'<span class="dst">(.*?)</span>', body, flags=re.S)]
    check(
        "figure-1-systems-labelled",
        len(dst_labels) == 4 and all(lbl.replace("·", "").strip() in ALLOWED_STATUS for lbl in dst_labels),
        f"{dst_labels}",
    )

    # ---------------------------------------------------------- evidence tags
    bracket_tokens = re.findall(r"\[[^\[\]]{1,90}\]", html_text(body))
    bad_tokens = []
    for tok in bracket_tokens:
        inner = tok[1:-1].strip()
        if re.fullmatch(r"\d[\d,\s]*", inner):
            continue
        if inner in ALLOWED_TAGS or any(inner == t for t in ALLOWED_TAGS):
            continue
        if inner.startswith("VERIFY — "):
            continue  # tracked placeholder, reported under readiness
        bad_tokens.append(tok)
    tag_counts = {t: sum(1 for tok in bracket_tokens if tok[1:-1].strip() == t) for t in ALLOWED_TAGS}
    numeric_tokens = [tok for tok in bracket_tokens if re.fullmatch(r"\[\d[\d,\s]*\]", tok)]
    check(
        "evidence-tags-only-allowed",
        not bad_tokens,
        f"allowed tag counts: {tag_counts}; numeric citations: {len(numeric_tokens)}; disallowed: {sorted(set(bad_tokens)) or 'none'}",
    )

    # ------------------------------------------- numbers vs registry + evidence
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    reg = {e["key"]: e["value"] for e in registry["entries"]}
    media = json.loads(MEDIA_EVIDENCE.read_text(encoding="utf-8"))
    logs = json.loads(LOG_EVIDENCE.read_text(encoding="utf-8"))
    mm = media["metrics"]

    expected_numbers: list[tuple[str, str]] = [
        ("System A AUROC/AUPRC with CIs (registry A.heldout)", "AUROC 1.00 (95% CI 1.00–1.00); AUPRC 1.00 (95% CI 1.00–1.00)"),
        ("System A fixed-rule counts (registry A.threshold)", "TP 40 · FP 0 · FN 0 · TN 40; precision 1.00; recall 1.00; specificity 1.00; FPR 0.00; FNR 0.00"),
        ("System A three outcomes (registry A.outcomes)", "Fake: 40 detected / 0 no detection / 0 cannot determine. Real: 0 / 40 / 0."),
        ("System A abstention/selective risk (registry A.abstention)", "0.0% overall (0.0% fake, 0.0% real); coverage 100.0%; error among 80 decided: 0.0%"),
        ("System A AI probability ranges (registry A.probabilities)", "Fake mean 0.9989, min 0.9588, max 1.0000. Real mean 0.0038, median 0.000006, max 0.1388"),
        ("System A calibration (registry A.calibration)", "ECE 0.0025; Brier 0.0003"),
        ("System A latency (registry A.latency)", "end-to-end median 2563.2 ms, P95 2766.0 ms; AI inference median 2270.4 ms, P95 2460.1 ms; model load 1378 ms + warm-up 3886 ms"),
        ("System A AI detected threshold", "at least 0.65"),
        ("System A AI clear threshold", "at most 0.35"),
        ("System A AI abstention minimum", "under 64 pixels a side"),
        ("System A AI input crop", "center-crops to 384×384"),
        ("System A AI resize", "shortest edge to 440 pixels"),
        ("System A model size", "23,028,026 bytes"),
        ("System A runtime", "ONNX Runtime Web 1.31.1"),
        ("Archived heuristic baseline (registry A.baseline)", "AUROC 0.73; AUPRC 0.69; TP 0/40 detected; FP 0; FN 40; TN 40; recall 0.00; precision undefined (0/0); abstained 53.8%; error among 37 decided: 35.1%"),
        ("System A score formula", "0.35·n1 + 0.30·n2 + 0.20·n3 + 0.15·n4"),
        ("System A checklist minimum size", "256 pixels a side"),
        ("System A checklist resize bound", "768-pixel maximum side"),
        ("System A tag scan window/names", "128 KB for 11 known generator names"),
        ("System A noise tile size", "32-pixel tiles"),
        ("Media benchmark sample", "40 fake / 40 real; 0 errors"),
        ("Media benchmark n, date and setup", "n = 80 face images (40 fake / 40 real), on-device ViT-Small INT8 ONNX + decision rule in headless Chrome 159 on Windows, measured 2026-12-22 UTC"),
        ("Model-selection caveat", "chosen using a separate Python pass over these same 80 images"),
        ("Model name", "CommunityForensics DeepfakeDet ViT-Small"),
        ("System B self-test (registry B.selftest)", "22/22"),
        ("System C test precision/recall (registry C.test.*)", "precision 1.00, recall 1.00"),
        ("System C held-out alerts/scenarios", "13 alerts matching 13 labeled scenarios"),
        ("System C synthetic logs", "1,029 events split chronologically into 767 tuning events (17 scenarios) and 262 test events over seven days (13 scenarios)"),
        ("System C unseen scenario type", "six of six config_change scenarios"),
        ("System C latency (registry C.latency)", "3.52 ms median and 12.31 ms P95"),
        ("System C false alerts (registry C.false)", "zero false alerts"),
        ("System D self-test (registry D.citation)", "all 10 checks pass with zero unsupported claims"),
        ("System D adversarial refusals (registry D.adversarial)", "4/4 adversarial prompts were refused"),
        ("Separation checks (registry suite.separation)", "Twelve of twelve separation checks pass"),
        ("Full suite (registry suite.total)", "111 of 111 checks"),
        ("Offline web app checks (registry PWA.offline)", "passed 27/27 checks"),
        ("Offline precache count", "30 files"),
        ("External dataset identifier", "ts0pwo/20K_real_and_deepfake_images"),
        ("External dataset revision", "4939e63b"),
        ("SI term (Guidebook Oct 2026 p.3)", "SI means Super Intelligence"),
        ("Guidebook verified constraints", "We checked the October 2026 Guidebook for Participation on 2026-12-19: single PDF, 11 pages, 12-point minimum font, 30 MB maximum, a public no-password video of at most four minutes and 300 MB, and a December 23, 2026, 5:00 pm Eastern Time submission deadline [13]"),
        ("References entry [13]", "2027 Guidebook for Participation: Team-Based Competition. October 2026."),
        ("References entry [16]", "Community Forensics: Using Thousands of Generators to Train Fake Image Detectors."),
        ("References entry [17]", "ONNX Runtime 1.31.1"),
    ]
    num_failures = []
    for label, needle in expected_numbers:
        if squash(needle) not in pdf_squash:
            num_failures.append({"label": label, "expected": needle})
    check(
        "numbers-match-registry-and-evidence",
        not num_failures,
        f"{len(expected_numbers)} expected values/fragments checked against the PDF text; missing: {num_failures or 'none'}",
    )

    # cross-check that the display numbers really come from the receipts
    consistency = []
    def expect(cond: bool, msg: str):
        consistency.append({"ok": bool(cond), "detail": msg})

    expect(reg.get("A.heldout") == "AUROC 1.00 (95% CI 1.00–1.00); AUPRC 1.00 (95% CI 1.00–1.00)", "registry A.heldout equals the PDF string")
    expect(reg.get("A.abstention") == "abstained 0.0% overall (0.0% fake, 0.0% real); coverage 100.0%; error among decided 0.0%", "registry A.abstention carries 0.0%, 100.0%, 0.0%")
    expect(reg.get("A.calibration") == "ECE (10 bins) 0.0025; Brier 0.0003", "registry A.calibration carries ECE 0.0025 and Brier 0.0003")
    expect(reg.get("A.latency") == "end-to-end median 2563.2 ms; P95 2766.0 ms · AI inference median 2270.4 ms; P95 2460.1 ms · model load 1378 ms + warm-up 3886 ms", "registry A.latency carries 2563.2 / 2766.0, 2270.4 / 2460.1, 1378 + 3886 ms")
    expect(reg.get("A.baseline") == "AUROC 0.73; AUPRC 0.69; TP 0/40 detected; FP 0; recall 0.00; precision undefined (0/0); abstained 53.8%", "registry A.baseline carries the archived negative result")
    expect(mm["n"] == 80 and mm["classes"] == {"fake_positive": 40, "real_negative": 40}, "evidence n=80, 40 fake / 40 real")
    expect(abs(mm["auroc"] - 1.0) < 1e-9 and abs(mm["auprc"] - 1.0) < 1e-9 and mm["aurocCI95"] == [1, 1] and mm["auprcCI95"] == [1, 1], "evidence AUROC 1.0 / AUPRC 1.0 with CI [1, 1]")
    expect(mm["tp"] == 40 and mm["fp"] == 0 and mm["fn"] == 0 and mm["tn"] == 40 and mm["precision"] == 1 and mm["recall"] == 1 and mm["specificity"] == 1, "evidence TP 40 / FP 0 / FN 0 / TN 40, precision/recall/specificity 1.00")
    expect(mm["outcomes"]["fake"] == {"detected": 40, "clear": 0, "cannot": 0} and mm["outcomes"]["real"] == {"detected": 0, "clear": 40, "cannot": 0}, "evidence outcomes 40/0/0 fake and 0/40/0 real")
    expect(mm["abstention"] == {"overall": 0, "fake": 0, "real": 0, "coverage": 1, "selectiveRiskAmongDecided": 0}, "evidence abstention 0 overall, coverage 1, selective risk 0")
    ps = mm["probabilitySummary"]
    expect(round(ps["fake"]["mean"], 4) == 0.9989 and round(ps["fake"]["min"], 4) == 0.9588 and round(ps["fake"]["max"], 4) == 1.0 and round(ps["real"]["mean"], 4) == 0.0038 and abs(ps["real"]["median"] - 6e-06) < 1e-9 and round(ps["real"]["max"], 4) == 0.1388, "evidence probability ranges 0.9989 / 0.9588 / 1.0 fake and 0.0038 / 0.000006 / 0.1388 real")
    expect(abs(mm["calibrationDiagnosticOnly"]["ece10"] - 0.0025) < 1e-9 and abs(mm["calibrationDiagnosticOnly"]["brier"] - 0.0003) < 1e-9, "evidence ECE 0.0025; Brier 0.0003")
    lat = mm["latencyMs"]
    expect(round(lat["endToEnd"]["median"], 1) == 2563.2 and lat["endToEnd"]["p95"] == 2766 and round(lat["inference"]["median"], 1) == 2270.4 and lat["inference"]["p95"] == 2460.1 and lat["modelLoadMs"] == 1378 and lat["warmupInferenceMs"] == 3886, "evidence latency 2563.2/2766.0 end-to-end, 2270.4/2460.1 inference, load 1378 + warm-up 3886")
    expect(media["thresholdPolicy"]["aiDetected"].startswith("fake-class probability >= 0.65") and media["thresholdPolicy"]["aiClear"].startswith("fake-class probability <= 0.35") and "below 64 px" in media["thresholdPolicy"]["cannot"], "evidence AI thresholds 0.65 / 0.35 and 64 px minimum")
    expect(media["pipeline"].find("Python model-selection pass over the same 80 manifest images") >= 0, "evidence pipeline discloses the Python selection pass over the same 80 images")
    expect(media["measuredAt"].startswith("2026-12-22") and media["dataset"]["revision"] == "4939e63b0c3ba595eaa11c35ac33a50ac01646e0", "evidence measuredAt 2026-12-22 and dataset revision 4939e63b...")
    expect(media["model"]["modelSha256"] == "968f113f1107d58bfc73444b6e87020e2d541780ad43b7a1ac3e3b18b86c2bbd" and media["model"]["modelBytes"] == 23028026, "evidence model sha256 968f113f... and 23,028,026 bytes")
    base = media["baseline"]["metrics"]
    expect(abs(base["auroc"] - 0.7275) < 1e-9 and abs(base["auprc"] - 0.6945) < 1e-9 and base["tp"] == 0 and base["fn"] == 40 and base["fp"] == 0 and base["tn"] == 40 and base["recall"] == 0 and base["precision"] is None and abs(base["abstentionOverall"] - 0.5375) < 1e-9, "archived baseline AUROC 0.7275, AUPRC 0.6945, TP 0 / FN 40, precision null, abstention 0.5375")
    expect(reg.get("B.selftest") == "22/22" and reg.get("D.adversarial") == "4/4" and reg.get("C.unseen") == "6/6", "registry B 22/22, D 4/4, C unseen 6/6")
    expect(reg.get("C.latency") == "median 3.52 ms; P95 12.31 ms" and logs["performance"]["medianLatencyMs"] == 3.52 and logs["performance"]["p95LatencyMs"] == 12.31, "registry and evidence C latency 3.52 / 12.31 ms")
    expect(reg.get("PWA.offline") == "27/27 checks passed; 30 files precached", "registry PWA 27/27 and 30 files")
    expect(reg.get("suite.total") == "111/111 checks passed" and reg.get("suite.separation") == "0", "registry suite 111/111; separation composite keys 0")
    ld = logs["dataset"]
    expect(ld["seed"] == 2027 and ld["totalEvents"] == 1029 and ld["trainEvents"] == 767 and ld["testEvents"] == 262 and ld["scenariosTrain"] == 17 and ld["scenariosTest"] == 13, "log evidence seed 2027, 1,029 / 767 / 262 events, 17 / 13 scenarios")
    expect(logs["test"]["alerts"] == 13 and logs["test"]["precision"] == 1 and logs["test"]["recall"] == 1 and logs["test"]["falseAlertsPerPeriod"] == 0 and logs["test"]["periodDays"] == 7, "log evidence test 13 alerts, precision/recall 1.00, 0 false alerts over 7 days")
    expect(logs["test"]["byType"]["config_change"] == {"total": 6, "detected": 6}, "log evidence config_change 6/6 detected although unseen in tuning")
    failed_consistency = [c["detail"] for c in consistency if not c["ok"]]
    check("source-receipts-match-document-strings", not failed_consistency, f"{len(consistency)} source assertions; failed: {failed_consistency or 'none'}")

    # ------------------------------------------------------------- font sizes
    css_sizes = [float(x) for x in re.findall(r"font-size:\s*([0-9.]+)pt", style)]
    css_px = [float(x) for x in re.findall(r"font-size:\s*([0-9.]+)px", style)]
    effective_min = min(css_sizes + [px * 0.75 for px in css_px]) if (css_sizes or css_px) else 0
    check(
        "css-font-sizes-min-12pt",
        effective_min >= 12.0 - 1e-9 and bool(css_sizes),
        f"declared pt sizes: {sorted(set(css_sizes))}; px sizes: {css_px}; minimum {effective_min} pt",
    )
    observed_sizes: dict[float, int] = {}
    def _visitor(text, cm, tm, fd, fs):
        if text and text.strip():
            k = round(float(fs), 2)
            observed_sizes[k] = observed_sizes.get(k, 0) + len(text.strip())
    for pg in pages:
        try:
            pg.extract_text(visitor_text=_visitor)
        except Exception:
            pass
    min_observed = min(observed_sizes) if observed_sizes else 0.0
    # Chrome's PDF backend reports CSS pt at 96/72 scale: 12 pt -> 16.0 units.
    check(
        "pdf-observed-min-font-12pt",
        min_observed >= 12.0 * 96 / 72 - 0.1,
        f"smallest observed PDF font units: {min_observed} (= {min_observed * 72 / 96:.2f} pt); distribution: {dict(sorted(observed_sizes.items())[:6])}",
    )

    # -------------------------------------------------- placeholders / readiness
    placeholder_re = re.compile(r"\[VERIFY\s*\u2014[^\]]+\]")
    placeholders = []
    for m in placeholder_re.finditer(source_html):
        before = source_html[:m.start()]
        sec = "title-page"
        sec_matches = list(re.finditer(r'<section class="sec" id="([^"]+)">', before))
        if sec_matches:
            sec = sec_matches[-1].group(1)
        placeholders.append({"section": sec, "text": m.group(0)})
    draft_note_present = "Draft note" in html_text(body)
    ready = (not placeholders) and (not draft_note_present)
    has_video_placeholder = any("video URL" in ph["text"] for ph in placeholders)
    remaining_before = [
        item for item in REMAINING_TODO
        if not (item.startswith("Paste the public, no-password video URL") and not has_video_placeholder)
    ]

    # --------------------------------------------------------------- word counts
    def words(fragment: str) -> int:
        return len(html_text(fragment).split())

    title_html = body.split('<section class="sec"', 1)[0]
    word_counts = {"titlePage": words(title_html)}
    for sid, _, title in SECTIONS:
        sec_match = next((m for m in html_sections if m[0] == sid), None)
        word_counts[sid] = words(sec_match[1]) if sec_match else 0
    word_counts["contentTotal"] = sum(v for k, v in word_counts.items() if k != "titlePage")
    word_counts["wholeDocument"] = word_counts["titlePage"] + word_counts["contentTotal"]

    # ------------------------------------------------------------------ receipt
    hard_failures = [c["id"] for c in checks if not c["ok"]]
    passed = len(checks) - len(hard_failures)
    built_at = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    receipt = {
        "schema": "solus.submission_build/1",
        "builtAt": built_at,
        "builder": "python submission/build_submission.py" + (" --final" if args.final else ""),
        "source": {
            "html": "submission/solus_submission.html",
            "htmlSha256": sha256_file(SRC),
            "htmlBytes": SRC.stat().st_size,
        },
        "pdf": {
            "path": "submission/Solus_2027_Trailblazer_Skyline.pdf",
            "sha256": sha256_file(OUT),
            "bytes": pdf_bytes,
            "megabytes": round(pdf_bytes / 1024 / 1024, 3),
            "pages": len(pages),
            "titlePages": 1,
            "contentPages": max(0, len(pages) - 1),
            "pageSizePt": [float(pages[0].mediabox.width), float(pages[0].mediabox.height)] if pages else None,
            "producer": producer,
            "firstLinePage2": page2_first,
            "lastLineLastPage": page_last,
        },
        "renderer": render_info or {"note": "verification only; existing PDF was not re-rendered"},
        "wordCounts": word_counts,
        "fontSizes": {
            "cssPtDeclared": sorted(set(css_sizes)),
            "cssPxDeclared": css_px,
            "minCssPt": effective_min,
            "minPdfFontUnits": min_observed,
            "minPdfEquivPt": round(min_observed * 72 / 96, 2),
        },
        "checks": checks,
        "checksPassed": passed,
        "checksTotal": len(checks),
        "hardChecksPassed": not hard_failures,
        "hardFailures": hard_failures,
        "readiness": {
            "draft": not ready,
            "readyForSubmission": ready,
            "placeholderCount": len(placeholders),
            "placeholders": placeholders,
            "draftNotePresent": draft_note_present,
            "teamReported": TEAM_REPORTED,
            "teamIdentity": TEAM_IDENTITY,
            "remainingBeforeSubmission": remaining_before,
        },
        "notes": [
            (
                "Built as a DRAFT: the PDF still contains "
                + " and ".join(
                    ([f"{len(placeholders)} [VERIFY - ...] placeholder(s)"] if placeholders else [])
                    + (["the title-page draft note"] if draft_note_present else [])
                )
                + "."
            )
            if not ready else "No placeholders or draft note remain.",
            "Numbers were checked against data/registry.json (the single source of truth) and the evidence JSON files.",
            "Prior-art search: recorded first pass on 2026-12-19 (OpenAlex, arXiv, targeted primary pages; evidence/prior_art_search_2026-12-19.md). It is not a systematic review, makes no priority claim, and that limitation is disclosed in Section 5.",
            "Team reported registration complete on 2026-12-19 (team-reported; not independently verified). Grade entries are sourced from school records/athletics listings and require team confirmation. Student role summaries are drafted from the master brief's gate ownership (Samuel: Gates 2-3; Ethan: Gates 5 and 7; shared: Gates 1, 4, 6, 8) and recorded receipts only; they state no invented personal experiences and await the team's review.",
        ],
    }
    RECEIPT.write_text(json.dumps(receipt, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # ------------------------------------------------------------------ console
    print(f"PDF: {OUT.name}  pages={len(pages)}  bytes={pdf_bytes:,} ({pdf_bytes / 1024 / 1024:.2f} MB)  producer={producer}")
    print(f"Word counts: {json.dumps(word_counts)}")
    print(f"Checks: {passed}/{len(checks)} passed")
    for c in checks:
        mark = "PASS" if c["ok"] else "FAIL"
        print(f"  [{mark}] {c['id']}: {c['detail'][:260]}")
    print(f"Readiness: draft={not ready}  placeholders={len(placeholders)}  draftNote={draft_note_present}")
    for ph in placeholders:
        print(f"  - [{ph['section']}] {ph['text']}")
    print(f"Receipt: {RECEIPT.relative_to(ROOT)}")

    if hard_failures:
        print("HARD CHECK FAILURES:", ", ".join(hard_failures))
        return 1
    if args.final and not ready:
        print("--final requested but placeholders or the draft note remain.")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
