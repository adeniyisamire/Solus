#!/usr/bin/env python3
"""Descriptive analysis of anonymized Solus display-comparison trial exports.

What this script does
---------------------
Reads an anonymized trial export (JSON preferred; CSV also accepted) produced
by trial/index.html, validates it, and reports SEPARATE descriptive metrics for
the two displays:

  * baseline  = Single Trust Score display (illustrative mock-up)
  * solus     = Separated Evidence display (constructed Solus-format example)

It deliberately does NOT compute a combined/composite score, does NOT pool the
two displays into one "trust" number, and does NOT run significance tests. With
8-10 volunteers, results are descriptive only. The trial measures how displays
read to people on constructed cases; it does not measure Solus accuracy.

Nothing here creates or invents participant data. If you have not run the
trial with real volunteers, there is nothing to analyze.

Usage (from solus/):
    python tools/analyze_trial.py path/to/solus_trial_export_YYYYMMDD-HHMMSS.json
    python tools/analyze_trial.py export.json --out analysis.md --json summary.json
    python tools/analyze_trial.py export.csv --out analysis.md

The JSON summary written with --json contains aggregate metrics and the
optional anonymous comments verbatim. Keep both raw exports and outputs with
the team; do not commit real participant data to a public repository.
"""
from __future__ import annotations

import argparse
import csv
import json
import math
import statistics
import sys
from collections import Counter, OrderedDict
from datetime import datetime, timezone
from pathlib import Path

SCHEMA_EXPORT = "solus.trial.export/1"
SCHEMA_ANALYSIS = "solus.trial.analysis/1"
VIEWS = ("baseline", "solus")
CASE_IDS = ("C1", "C2", "C3", "C4", "C5", "C6")
ABSTENTION_CASES = ("C2", "C3")
ACTION_CATEGORIES = ("correct", "over_trust", "over_caution", "other")
PREFERENCES = ("display1", "display2", "none")
ROLES = ("student", "teacher", "staff", "other", "prefer_not_to_say")

VIEW_LABELS = {
    "baseline": "Single Trust Score (illustrative mock-up)",
    "solus": "Separated Evidence (constructed Solus-format example)",
}
# Keep titles in sync with trial/cases.js (display labels only; no scoring here).
CASE_TITLES = {
    "C1": "Crowd photo - detected (prototype)",
    "C2": "Visiting speaker portrait - abstained",
    "C3": "Flooded hallway photo - abstained",
    "C4": "Cancellation notice - valid Trust Card",
    "C5": "Club-fair banner - no detection",
    "C6": "Unusual 02:13 login alert - R2",
}

NOTES = [
    "Descriptive only: small classroom pilot (target 8-10 volunteers), no significance tests, no causal claims.",
    "Both displays and all six cases are constructed examples; the Single Trust Score display is an illustrative mock-up, not a real product.",
    "Separate metrics are reported per display; no composite or combined trust score is produced.",
    "This trial measures how the two displays read to people; it does not measure Solus detection accuracy.",
    "Counterbalanced A/B (display order alternates and case order is reshuffled per block), not double-blind or blinded to format: each display is visibly labelled, both are disclosed as constructed examples, and the facilitator knows the setup.",
    "Participants are not told which answer the team expects during the task; the debrief explains the displays after the final preference.",
    "Do not exclude inconvenient responses, fabricate answers, or add people who did not take part.",
]


class ValidationError(ValueError):
    """Raised when an export is malformed or incomplete."""


def _require(cond: bool, msg: str) -> None:
    if not cond:
        raise ValidationError(msg)


def _is_bool(value) -> bool:
    return isinstance(value, bool)


def _is_int(value) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def _is_number(value) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def _parse_iso(value, where: str) -> datetime:
    _require(isinstance(value, str) and value.strip() != "", f"{where}: timestamp must be a non-empty string")
    text = value.strip()
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    try:
        dt = datetime.fromisoformat(text)
    except ValueError as exc:
        raise ValidationError(f"{where}: invalid ISO timestamp {value!r}") from exc
    if dt.tzinfo is None:
        raise ValidationError(f"{where}: timestamp must include a timezone (UTC 'Z' is expected)")
    return dt.astimezone(timezone.utc)


def _rt(x: float | None, ndigits: int = 4) -> float | None:
    if x is None:
        return None
    return round(float(x), ndigits)


def _mean(values: list[float]) -> float | None:
    return (sum(values) / len(values)) if values else None


def _median(values: list[float]) -> float | None:
    return float(statistics.median(values)) if values else None


def _pct(num: int, den: int) -> str:
    if den == 0:
        return "n/a"
    return f"{100.0 * num / den:.1f}%"


def _fmt_num(value, ndigits: int = 2) -> str:
    if value is None:
        return "n/a"
    return f"{value:.{ndigits}f}"


# ---------------------------------------------------------------------------
# Loading + validation
# ---------------------------------------------------------------------------

def load_export(path: Path) -> tuple[dict, dict]:
    """Return (sessions, metadata). Sessions are validated below."""
    _require(path.exists(), f"file not found: {path}")
    suffix = path.suffix.lower()
    if suffix == ".json":
        try:
            raw = json.loads(path.read_text(encoding="utf-8-sig"))
        except json.JSONDecodeError as exc:
            raise ValidationError(f"not valid JSON: {exc}") from exc
        _require(isinstance(raw, dict), "JSON export must be an object")
        meta = {
            "format": "json",
            "exportedAt": raw.get("exportedAt"),
            "dataSource": raw.get("dataSource"),
            "instrument": raw.get("instrument"),
            "storageAvailable": raw.get("storageAvailable"),
        }
        _require(raw.get("schema") == SCHEMA_EXPORT, f"schema must be {SCHEMA_EXPORT!r}; got {raw.get('schema')!r}")
        sessions = raw.get("sessions")
        _require(isinstance(sessions, list), "sessions must be a list")
        if "sessionCount" in raw:
            _require(_is_int(raw["sessionCount"]) and raw["sessionCount"] == len(sessions),
                     "sessionCount does not match the number of sessions")
        return sessions, meta
    if suffix == ".csv":
        with path.open("r", encoding="utf-8-sig", newline="") as fh:
            rows = list(csv.DictReader(fh))
        _require(len(rows) > 0, "CSV export has no response rows")
        sessions = _sessions_from_csv(rows)
        return sessions, {
            "format": "csv",
            "exportedAt": None,
            "dataSource": "anonymous sessions stored on this browser (CSV rows)",
            "instrument": "Solus counterbalanced A/B display trial instrument",
            "storageAvailable": None,
        }
    raise ValidationError("unsupported file type: use the .json or .csv export from the trial instrument")


def _csv_bool(text: str, where: str) -> bool:
    if text == "true":
        return True
    if text == "false":
        return False
    raise ValidationError(f"{where}: expected true/false boolean, got {text!r}")


def _sessions_from_csv(rows: list[dict]) -> list[dict]:
    """Reassemble session/block structure from the flat CSV export."""
    required = ["sessionId", "startedAt", "completedAt", "role", "firstView", "block",
                "displayLabel", "view", "caseId", "diagnosticChoice", "diagnosticCorrect",
                "actionChoice", "actionCategory", "actionCorrect", "confidence", "timeMs",
                "preference", "reason"]
    for i, row in enumerate(rows, start=2):
        missing = [c for c in required if c not in row]
        _require(not missing, f"CSV row {i}: missing columns {missing}")
    by_session: "OrderedDict[str, dict]" = OrderedDict()
    for i, row in enumerate(rows, start=2):
        sid = (row["sessionId"] or "").strip()
        _require(sid != "", f"CSV row {i}: empty sessionId")
        s = by_session.get(sid)
        if s is None:
            s = {
                "sessionId": sid, "startedAt": row["startedAt"], "completedAt": row["completedAt"],
                "role": row["role"], "firstView": row["firstView"],
                "secondView": "solus" if row["firstView"] == "baseline" else "baseline",
                "preference": row["preference"], "reason": row["reason"] or "", "blocks": [],
            }
            by_session[sid] = s
        else:
            for field in ("startedAt", "completedAt", "role", "firstView", "preference", "reason"):
                _require(s[field] == (row[field] or ""),
                         f"CSV row {i}: inconsistent {field} for session {sid}")
        try:
            block_no = int(row["block"])
        except ValueError as exc:
            raise ValidationError(f"CSV row {i}: block must be 1 or 2") from exc
        blocks = {b["block"]: b for b in s["blocks"]}
        if block_no not in (1, 2):
            raise ValidationError(f"CSV row {i}: block must be 1 or 2")
        if block_no not in blocks:
            b = {"block": block_no, "displayLabel": row["displayLabel"], "view": row["view"],
                 "caseOrder": [], "responses": []}
            s["blocks"].append(b)
            blocks[block_no] = b
        else:
            b = blocks[block_no]
            _require(b["view"] == row["view"] and b["displayLabel"] == row["displayLabel"],
                     f"CSV row {i}: block view/displayLabel inconsistent for session {sid}")
        try:
            confidence = int(row["confidence"])
            time_ms = float(row["timeMs"])
        except ValueError as exc:
            raise ValidationError(f"CSV row {i}: confidence/timeMs must be numeric") from exc
        b["responses"].append({
            "caseId": row["caseId"],
            "diagnosticChoice": row["diagnosticChoice"],
            "diagnosticCorrect": _csv_bool(row["diagnosticCorrect"], f"CSV row {i} diagnosticCorrect"),
            "actionChoice": row["actionChoice"],
            "actionCategory": row["actionCategory"],
            "actionCorrect": _csv_bool(row["actionCorrect"], f"CSV row {i} actionCorrect"),
            "confidence": confidence,
            "timeMs": time_ms,
        })
    sessions = []
    for sid, s in by_session.items():
        s["blocks"].sort(key=lambda b: b["block"])
        for b in s["blocks"]:
            b["caseOrder"] = [r["caseId"] for r in b["responses"]]
        sessions.append(s)
    return sessions


def normalize_and_validate(sessions: list) -> tuple[list[dict], list[str]]:
    """Validate the export strictly and return normalized records + warnings."""
    _require(isinstance(sessions, list), "sessions must be a list")
    _require(len(sessions) >= 1, "no completed sessions in this export (run the trial or use the correct file)")
    seen_ids: set[str] = set()
    normalized: list[dict] = []
    warnings: list[str] = []

    for idx, s in enumerate(sessions, start=1):
        where = f"session #{idx}"
        _require(isinstance(s, dict), f"{where}: session must be an object")
        sid = s.get("sessionId")
        _require(isinstance(sid, str) and sid.strip() != "", f"{where}: missing sessionId")
        sid = sid.strip()
        where = f"session {sid}"
        _require(sid not in seen_ids, f"{where}: duplicate sessionId (do not merge duplicate exports into this analysis)")
        seen_ids.add(sid)

        started = _parse_iso(s.get("startedAt"), f"{where} startedAt")
        completed = _parse_iso(s.get("completedAt"), f"{where} completedAt")
        _require(completed >= started, f"{where}: completedAt is earlier than startedAt")

        role = s.get("role", "prefer_not_to_say")
        if role not in ROLES:
            warnings.append(f"{where}: unexpected role {role!r}; treated as prefer_not_to_say")
            role = "prefer_not_to_say"

        first_view, second_view = s.get("firstView"), s.get("secondView")
        _require(first_view in VIEWS and second_view in VIEWS and first_view != second_view,
                 f"{where}: firstView/secondView must be opposite values in {VIEWS}")

        blocks = s.get("blocks")
        _require(isinstance(blocks, list) and len(blocks) == 2, f"{where}: expected exactly 2 blocks (one per display)")
        norm_blocks: list[dict] = []
        block_views: list[str] = []
        block_cases: list[list[str]] = []
        for expected_pos, b in enumerate(blocks, start=1):
            _require(isinstance(b, dict), f"{where}: block #{expected_pos} must be an object")
            view = b.get("view")
            _require(view in VIEWS, f"{where} block {expected_pos}: invalid view {view!r}")
            _require(view == (first_view if expected_pos == 1 else second_view),
                     f"{where} block {expected_pos}: view does not match display order "
                     f"(expected {first_view if expected_pos == 1 else second_view}, got {view})")
            _require(b.get("block") == expected_pos, f"{where} block {expected_pos}: block number mismatch")
            _require(b.get("displayLabel") == f"Display {expected_pos}",
                     f"{where} block {expected_pos}: displayLabel mismatch")
            order = b.get("caseOrder")
            responses = b.get("responses")
            _require(isinstance(order, list) and len(order) == 6 and all(isinstance(x, str) for x in order),
                     f"{where} block {expected_pos}: caseOrder must list six case IDs")
            _require(sorted(order) == list(CASE_IDS), f"{where} block {expected_pos}: caseOrder must be a permutation of C1..C6")
            _require(isinstance(responses, list) and len(responses) == 6,
                     f"{where} block {expected_pos}: expected six responses, got "
                     f"{len(responses) if isinstance(responses, list) else 'none'}")
            norm_responses: list[dict] = []
            for r_i, r in enumerate(responses, start=1):
                rwhere = f"{where} block {expected_pos} response {r_i}"
                _require(isinstance(r, dict), f"{rwhere}: response must be an object")
                case_id = r.get("caseId")
                _require(case_id in CASE_IDS, f"{rwhere}: invalid caseId {case_id!r}")
                diag_ok = r.get("diagnosticCorrect")
                act_ok = r.get("actionCorrect")
                _require(_is_bool(diag_ok), f"{rwhere}: diagnosticCorrect must be true/false")
                _require(_is_bool(act_ok), f"{rwhere}: actionCorrect must be true/false")
                cat = r.get("actionCategory")
                _require(cat in ACTION_CATEGORIES, f"{rwhere}: invalid actionCategory {cat!r}")
                _require((cat == "correct") == act_ok,
                         f"{rwhere}: actionCorrect={act_ok} disagrees with actionCategory={cat!r}")
                conf = r.get("confidence")
                _require(_is_int(conf) and 1 <= conf <= 5, f"{rwhere}: confidence must be an integer from 1 to 5")
                time_ms = r.get("timeMs")
                _require(_is_number(time_ms) and time_ms >= 0, f"{rwhere}: timeMs must be a non-negative number")
                _require(isinstance(r.get("diagnosticChoice"), str) and r["diagnosticChoice"] != "",
                         f"{rwhere}: missing diagnosticChoice")
                _require(isinstance(r.get("actionChoice"), str) and r["actionChoice"] != "",
                         f"{rwhere}: missing actionChoice")
                norm_responses.append({
                    "caseId": case_id,
                    "diagnosticChoice": r["diagnosticChoice"],
                    "diagnosticCorrect": diag_ok,
                    "actionChoice": r["actionChoice"],
                    "actionCategory": cat,
                    "actionCorrect": act_ok,
                    "confidence": conf,
                    "timeMs": float(time_ms),
                })
            resp_ids = [r["caseId"] for r in norm_responses]
            _require(len(set(resp_ids)) == 6, f"{where} block {expected_pos}: duplicate case responses")
            _require(resp_ids == order,
                     f"{where} block {expected_pos}: response order must follow caseOrder")
            block_views.append(view)
            block_cases.append(list(order))
            norm_blocks.append({
                "block": expected_pos,
                "displayLabel": f"Display {expected_pos}",
                "view": view,
                "caseOrder": list(order),
                "responses": norm_responses,
            })
        _require(set(block_views) == set(VIEWS), f"{where}: both displays must be completed")
        _require(block_cases[0] != block_cases[1],
                 f"{where}: second display reused the exact same case order (counterbalancing shuffle failure)")

        pref = s.get("preference")
        _require(pref in PREFERENCES, f"{where}: preference must be display1, display2, or none")
        reason = s.get("reason", "")
        _require(isinstance(reason, str), f"{where}: reason must be text")
        if len(reason) > 280:
            warnings.append(f"{where}: comment longer than 280 characters; kept in full in raw export")
        _require(len(norm_blocks) == 2, f"{where}: incomplete blocks")
        normalized.append({
            "sessionId": sid,
            "startedAt": s["startedAt"],
            "completedAt": s["completedAt"],
            "role": role,
            "firstView": first_view,
            "secondView": second_view,
            "displayLabels": {"1": first_view, "2": second_view},
            "blocks": norm_blocks,
            "preference": pref,
            "reason": reason.strip(),
        })

    return normalized, warnings


# ---------------------------------------------------------------------------
# Metric computation (separate per display, paired only as a within-person difference)
# ---------------------------------------------------------------------------

def _block_for_view(session: dict, view: str) -> dict:
    for b in session["blocks"]:
        if b["view"] == view:
            return b
    raise ValidationError(f"session {session['sessionId']}: missing block for view {view}")


def _view_metrics(sessions: list[dict], view: str) -> dict:
    responses = []
    for s in sessions:
        b = _block_for_view(s, view)
        for r in b["responses"]:
            responses.append((s, r))
    total = len(responses)
    diag_correct = sum(1 for _, r in responses if r["diagnosticCorrect"])
    act_correct = sum(1 for _, r in responses if r["actionCorrect"])
    both_correct = sum(1 for _, r in responses if r["diagnosticCorrect"] and r["actionCorrect"])
    cats = Counter(r["actionCategory"] for _, r in responses)

    conf = [r["confidence"] for _, r in responses]
    conf_correct = [r["confidence"] for _, r in responses if r["diagnosticCorrect"]]
    conf_incorrect = [r["confidence"] for _, r in responses if not r["diagnosticCorrect"]]
    times = [r["timeMs"] for _, r in responses]

    abstention = {}
    for cid in ABSTENTION_CASES:
        items = [r for _, r in responses if r["caseId"] == cid]
        abstention[cid] = {
            "caseId": cid,
            "title": CASE_TITLES[cid],
            "diagnosticCorrect": sum(1 for r in items if r["diagnosticCorrect"]),
            "total": len(items),
        }
    # How many participants recognised BOTH abstention cases as unresolved/abstained
    # under this display (diagnostic question correct on C2 and C3)?
    both_abstention = 0
    for s in sessions:
        b = _block_for_view(s, view)
        by_id = {r["caseId"]: r for r in b["responses"]}
        if all(by_id[cid]["diagnosticCorrect"] for cid in ABSTENTION_CASES):
            both_abstention += 1

    return {
        "view": view,
        "label": VIEW_LABELS[view],
        "sessions": len(sessions),
        "responses": total,
        "diagnostic": {
            "correct": diag_correct,
            "total": total,
            "accuracy": _rt(diag_correct / total if total else None),
        },
        "action": {
            "correct": act_correct,
            "total": total,
            "accuracy": _rt(act_correct / total if total else None),
        },
        "bothCorrect": {"count": both_correct, "total": total, "rate": _rt(both_correct / total if total else None)},
        "actionCategories": {
            "correct": {"count": cats.get("correct", 0), "rate": _rt(cats.get("correct", 0) / total if total else None)},
            "over_trust": {"count": cats.get("over_trust", 0), "rate": _rt(cats.get("over_trust", 0) / total if total else None)},
            "over_caution": {"count": cats.get("over_caution", 0), "rate": _rt(cats.get("over_caution", 0) / total if total else None)},
            "other": {"count": cats.get("other", 0), "rate": _rt(cats.get("other", 0) / total if total else None)},
        },
        "abstentionCases": {
            "C2": abstention["C2"],
            "C3": abstention["C3"],
            "bothRecognizedPerSession": {"count": both_abstention, "total": len(sessions)},
        },
        "confidence": {
            "mean": _rt(_mean(conf)),
            "median": _rt(_median(conf)),
            "meanWhenDiagnosticCorrect": _rt(_mean(conf_correct)),
            "meanWhenDiagnosticIncorrect": _rt(_mean(conf_incorrect)),
            "correctN": len(conf_correct),
            "incorrectN": len(conf_incorrect),
        },
        "timeMs": {"mean": _rt(_mean(times), 1), "median": _rt(_median(times), 1)},
    }


def _per_session_scores(session: dict, view: str) -> dict:
    b = _block_for_view(session, view)
    resp = b["responses"]
    n = len(resp)
    return {
        "diagnosticAccuracy": sum(1 for r in resp if r["diagnosticCorrect"]) / n,
        "actionAccuracy": sum(1 for r in resp if r["actionCorrect"]) / n,
        "bothCorrectRate": sum(1 for r in resp if r["diagnosticCorrect"] and r["actionCorrect"]) / n,
        "confidenceMean": _mean([float(r["confidence"]) for r in resp]),
        "diagnosticCorrectCount": sum(1 for r in resp if r["diagnosticCorrect"]),
        "actionCorrectCount": sum(1 for r in resp if r["actionCorrect"]),
    }


def _paired(sessions: list[dict]) -> dict:
    base = {s["sessionId"]: _per_session_scores(s, "baseline") for s in sessions}
    sol = {s["sessionId"]: _per_session_scores(s, "solus") for s in sessions}
    out = {}
    for key in ("diagnosticAccuracy", "actionAccuracy", "bothCorrectRate", "confidenceMean"):
        diffs = [sol[s["sessionId"]][key] - base[s["sessionId"]][key] for s in sessions]
        out[key] = {
            "solusMinusBaselineMean": _rt(_mean(diffs)),
            "solusMinusBaselineMedian": _rt(_median(diffs)),
            "solusHigher": sum(1 for d in diffs if d > 1e-9),
            "equal": sum(1 for d in diffs if abs(d) <= 1e-9),
            "baselineHigher": sum(1 for d in diffs if d < -1e-9),
            "n": len(diffs),
        }
    return out


def _per_case(sessions: list[dict]) -> dict:
    out = {}
    for cid in CASE_IDS:
        entry = {"caseId": cid, "title": CASE_TITLES[cid]}
        for view in VIEWS:
            items = [r for s in sessions for r in _block_for_view(s, view)["responses"] if r["caseId"] == cid]
            cats = Counter(r["actionCategory"] for r in items)
            entry[view] = {
                "diagnosticCorrect": sum(1 for r in items if r["diagnosticCorrect"]),
                "actionCorrect": sum(1 for r in items if r["actionCorrect"]),
                "bothCorrect": sum(1 for r in items if r["diagnosticCorrect"] and r["actionCorrect"]),
                "total": len(items),
                "actionCategories": {c: cats.get(c, 0) for c in ACTION_CATEGORIES},
                "confidenceMean": _rt(_mean([float(r["confidence"]) for r in items])),
            }
        out[cid] = entry
    return out


def analyze(sessions_in: list, meta: dict, warnings: list[str]) -> dict:
    sessions, _ = normalize_and_validate(sessions_in)
    views = {view: _view_metrics(sessions, view) for view in VIEWS}

    order = Counter("baselineFirst" if s["firstView"] == "baseline" else "solusFirst" for s in sessions)
    paired = _paired(sessions)
    paired["orderBalance"] = {"baselineFirst": order.get("baselineFirst", 0), "solusFirst": order.get("solusFirst", 0)}

    raw_pref = Counter(s["preference"] for s in sessions)

    def mapped(s: dict, pref: str) -> str:
        if pref == "display1":
            return s["firstView"]
        if pref == "display2":
            return s["secondView"]
        return "none"

    mapped_pref = Counter(mapped(s, s["preference"]) for s in sessions)
    pref_by_order = {}
    for group, first in (("baselineFirst", "baseline"), ("solusFirst", "solus")):
        subset = [s for s in sessions if s["firstView"] == first]
        pref_by_order[group] = {
            "n": len(subset),
            "mappedToView": {
                "baseline": sum(1 for s in subset if mapped(s, s["preference"]) == "baseline"),
                "solus": sum(1 for s in subset if mapped(s, s["preference"]) == "solus"),
                "none": sum(1 for s in subset if s["preference"] == "none"),
            },
        }

    pref = {
        "raw": {p: raw_pref.get(p, 0) for p in PREFERENCES},
        "mappedToView": {v: mapped_pref.get(v, 0) for v in ("baseline", "solus", "none")},
        "byStartOrder": pref_by_order,
        "note": "display1/display2 map to a view using each session's alternating start order; 'none' = no preference.",
    }

    roles = Counter(s["role"] for s in sessions)
    comments = [{"sessionId": s["sessionId"], "comment": s["reason"]} for s in sessions if s["reason"]]
    durations = []
    for s in sessions:
        started = _parse_iso(s["startedAt"], "startedAt")
        completed = _parse_iso(s["completedAt"], "completedAt")
        durations.append((completed - started).total_seconds())

    return {
        "schema": SCHEMA_ANALYSIS,
        "analyzedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "input": {
            "format": meta.get("format"),
            "exportedAt": meta.get("exportedAt"),
            "dataSource": meta.get("dataSource"),
            "instrument": meta.get("instrument"),
        },
        "sessions": len(sessions),
        "validation": {
            "ok": True,
            "checks": [
                f"schema {SCHEMA_EXPORT} (JSON) or equivalent CSV columns",
                f"{len(sessions)} completed session(s); each has two displays, six cases per display, 12 responses",
                "display order alternates per session and blocks match firstView/secondView",
                "second display uses a different case order from the first",
                "choices, correctness flags, action categories, confidence (1-5), and timings are valid",
                "no duplicate session IDs",
            ],
            "warnings": list(warnings),
        },
        "roles": {r: roles.get(r, 0) for r in ROLES if roles.get(r, 0)} | (
            {k: v for k, v in roles.items() if k not in ROLES}
        ),
        "sessionDurationSeconds": {
            "mean": _rt(_mean(durations), 1),
            "median": _rt(_median(durations), 1),
        },
        "views": views,
        "paired": paired,
        "preference": pref,
        "perCase": _per_case(sessions),
        "comments": comments,
        "notes": list(NOTES),
    }


# ---------------------------------------------------------------------------
# Markdown report
# ---------------------------------------------------------------------------

def _view_short(view: str) -> str:
    return VIEW_LABELS[view]


def render_markdown(result: dict, source_name: str) -> str:
    L: list[str] = []
    add = L.append
    v = result["views"]
    b, s = v["baseline"], v["solus"]
    p = result["paired"]
    pref = result["preference"]
    n = result["sessions"]

    add("# Solus display-comparison trial - anonymized descriptive report")
    add("")
    add(f"- Source file: `{source_name}` ({result['input']['format']} export)")
    add(f"- Exported at: {result['input']['exportedAt'] or 'n/a (CSV)'}")
    add(f"- Analyzed at: {result['analyzedAt']}")
    add(f"- Completed sessions (volunteers): **{n}** "
        f"(Single Trust Score first: {p['orderBalance']['baselineFirst']}; "
        f"Separated Evidence first: {p['orderBalance']['solusFirst']})")
    add("")
    add("> **Scope.** " + " ".join(result["notes"]))
    add("")
    add("## 1. Data validation")
    add("")
    add(f"Status: **passed** ({n} sessions, {n * 12} responses).")
    add("")
    for c in result["validation"]["checks"]:
        add(f"- {c}")
    if result["validation"]["warnings"]:
        add("")
        add("Warnings:")
        for w in result["validation"]["warnings"]:
            add(f"- {w}")
    add("")
    add("Role mix (optional self-report, stored only as counts): " +
        ", ".join(f"{k} {v}" for k, v in result["roles"].items()) + ".")
    add(f"Session length (first Start to Finish, wall clock): mean {_fmt_num(result['sessionDurationSeconds']['mean'], 1)} s; "
        f"median {_fmt_num(result['sessionDurationSeconds']['median'], 1)} s (includes reading time and any interruptions).")
    add("")

    add("## 2. Separated metrics by display (never combined)")
    add("")
    add("| Metric | Single Trust Score (illustrative mock-up) | Separated Evidence (constructed Solus-format example) |")
    add("|---|---:|---:|")
    add(f"| Completed sessions | {b['sessions']} | {s['sessions']} |")
    add(f"| Diagnostic answers correct | {b['diagnostic']['correct']} / {b['diagnostic']['total']} ({_pct(b['diagnostic']['correct'], b['diagnostic']['total'])}) | "
        f"{s['diagnostic']['correct']} / {s['diagnostic']['total']} ({_pct(s['diagnostic']['correct'], s['diagnostic']['total'])}) |")
    add(f"| Action choices correct | {b['action']['correct']} / {b['action']['total']} ({_pct(b['action']['correct'], b['action']['total'])}) | "
        f"{s['action']['correct']} / {s['action']['total']} ({_pct(s['action']['correct'], s['action']['total'])}) |")
    add(f"| Both diagnostic and action correct | {b['bothCorrect']['count']} / {b['bothCorrect']['total']} ({_pct(b['bothCorrect']['count'], b['bothCorrect']['total'])}) | "
        f"{s['bothCorrect']['count']} / {s['bothCorrect']['total']} ({_pct(s['bothCorrect']['count'], s['bothCorrect']['total'])}) |")
    add(f"| Confidence, mean (1-5) | {_fmt_num(b['confidence']['mean'])} | {_fmt_num(s['confidence']['mean'])} |")
    add(f"| Confidence, median (1-5) | {_fmt_num(b['confidence']['median'])} | {_fmt_num(s['confidence']['median'])} |")
    add(f"| Confidence when diagnostic correct | {_fmt_num(b['confidence']['meanWhenDiagnosticCorrect'])} (n={b['confidence']['correctN']}) | "
        f"{_fmt_num(s['confidence']['meanWhenDiagnosticCorrect'])} (n={s['confidence']['correctN']}) |")
    add(f"| Confidence when diagnostic incorrect | {_fmt_num(b['confidence']['meanWhenDiagnosticIncorrect'])} (n={b['confidence']['incorrectN']}) | "
        f"{_fmt_num(s['confidence']['meanWhenDiagnosticIncorrect'])} (n={s['confidence']['incorrectN']}) |")
    add(f"| Time on case, mean / median (ms) | {_fmt_num(b['timeMs']['mean'], 0)} / {_fmt_num(b['timeMs']['median'], 0)} | "
        f"{_fmt_num(s['timeMs']['mean'], 0)} / {_fmt_num(s['timeMs']['median'], 0)} |")
    add("")
    add("Action categories are counted separately for each display (correct = best-supported next step; "
        "over_trust = acting as if the display proved more than it does; over_caution = treating unresolved as proven bad; other).")
    add("")
    add("| Action category | Single Trust Score | Separated Evidence |")
    add("|---|---:|---:|")
    for cat in ACTION_CATEGORIES:
        add(f"| {cat} | {b['actionCategories'][cat]['count']} / {b['action']['total']} ({_pct(b['actionCategories'][cat]['count'], b['action']['total'])}) | "
            f"{s['actionCategories'][cat]['count']} / {s['action']['total']} ({_pct(s['actionCategories'][cat]['count'], s['action']['total'])}) |")
    add("")

    add("## 3. Abstention cases (C2 and C3)")
    add("")
    add("| Case | Single Trust Score: diagnostic correct | Separated Evidence: diagnostic correct |")
    add("|---|---:|---:|")
    for cid in ABSTENTION_CASES:
        bb, ss = b["abstentionCases"][cid], s["abstentionCases"][cid]
        add(f"| {cid} - {CASE_TITLES[cid]} | {bb['diagnosticCorrect']} / {bb['total']} | {ss['diagnosticCorrect']} / {ss['total']} |")
    add(f"| Recognised both C2 and C3 as unresolved (per session) | {b['abstentionCases']['bothRecognizedPerSession']['count']} / {n} | "
        f"{s['abstentionCases']['bothRecognizedPerSession']['count']} / {n} |")
    add("")

    add("## 4. Per-case counts by display")
    add("")
    add("| Case | Single: diagnostic | Single: action | Single: over-trust / over-caution / other | Separated: diagnostic | Separated: action | Separated: over-trust / over-caution / other |")
    add("|---|---:|---:|---|---:|---:|---|")
    for cid in CASE_IDS:
        pc = result["perCase"][cid]
        bb, ss = pc["baseline"], pc["solus"]
        add(f"| {cid} - {pc['title']} | {bb['diagnosticCorrect']} / {bb['total']} | {bb['actionCorrect']} / {bb['total']} | "
            f"{bb['actionCategories']['over_trust']} / {bb['actionCategories']['over_caution']} / {bb['actionCategories']['other']} | "
            f"{ss['diagnosticCorrect']} / {ss['total']} | {ss['actionCorrect']} / {ss['total']} | "
            f"{ss['actionCategories']['over_trust']} / {ss['actionCategories']['over_caution']} / {ss['actionCategories']['other']} |")
    add("")

    add("## 5. Paired within-person differences (Separated Evidence minus Single Trust Score)")
    add("")
    add("Each volunteer saw all six cases under both displays, so each person has a pair of scores. Positive values mean higher on the Separated Evidence display.")
    add("")
    add("| Metric (per person, 0-1 or 1-5 scale) | Mean difference | Median difference | Separated higher | Equal | Single higher | n |")
    add("|---|---:|---:|---:|---:|---:|---:|")
    rows = [
        ("Diagnostic accuracy (0-1)", "diagnosticAccuracy"),
        ("Action accuracy (0-1)", "actionAccuracy"),
        ("Both correct rate (0-1)", "bothCorrectRate"),
        ("Mean confidence (1-5)", "confidenceMean"),
    ]
    for label, key in rows:
        d = p[key]
        add(f"| {label} | {_fmt_num(d['solusMinusBaselineMean'], 3)} | {_fmt_num(d['solusMinusBaselineMedian'], 3)} | "
            f"{d['solusHigher']} | {d['equal']} | {d['baselineHigher']} | {d['n']} |")
    add("")
    add("Do not read these as significance tests; with a small classroom sample they are descriptive counts only.")
    add("")

    add("## 6. Final preference (after seeing both displays for all six cases)")
    add("")
    add(f"- Raw: Display 1 = {pref['raw']['display1']}, Display 2 = {pref['raw']['display2']}, No preference = {pref['raw']['none']}.")
    add(f"- Mapped to what the labels actually were: Single Trust Score (illustrative mock-up) = {pref['mappedToView']['baseline']}, "
        f"Separated Evidence (constructed example) = {pref['mappedToView']['solus']}, No preference = {pref['mappedToView']['none']}.")
    bo, so = pref["byStartOrder"]["baselineFirst"], pref["byStartOrder"]["solusFirst"]
    add(f"- Started with Single Trust Score (n={bo['n']}): chose Single = {bo['mappedToView']['baseline']}, Separated = {bo['mappedToView']['solus']}, none = {bo['mappedToView']['none']}.")
    add(f"- Started with Separated Evidence (n={so['n']}): chose Single = {so['mappedToView']['baseline']}, Separated = {so['mappedToView']['solus']}, none = {so['mappedToView']['none']}.")
    add("")

    add("## 7. Optional anonymous comments")
    add("")
    if result["comments"]:
        add("Comments are stored verbatim and may contain identifying details despite instructions. Review them before quoting; remove any names or personal details and label quotes as anonymous participant comments.")
        add("")
        for c in result["comments"]:
            text = c["comment"].replace("\r", " ").replace("\n", " ")
            add(f"- **{c['sessionId']}**: {text}")
    else:
        add("No optional comments were left.")
    add("")

    add("## 8. Caveats and what to do next")
    add("")
    add("- Small, self-selected classroom sample: report counts with denominators (for example, 7 of 9) rather than percentages alone.")
    add("- Constructed cases test comprehension and decisions from the displayed evidence, not live product accuracy.")
    add("- The Single Trust Score display is an illustrative mock-up created for the study; do not describe it as a real product.")
    add("- Keep raw exports, backup files, and this report with the team. Do not upload participant data to websites or public repositories.")
    add("- If results are added to the competition paper, state the real n, the date, the setting (Skyline High School), that cases were constructed, and that no combined score was computed. Leave the paper unchanged if the trial is not run.")
    add("")
    return "\n".join(L)


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Validate and describe an anonymized Solus trial export (no composite score).")
    parser.add_argument("export", type=Path, help="JSON (preferred) or CSV export from trial/index.html")
    parser.add_argument("--out", type=Path, default=None, help="write the Markdown report to this path instead of printing it")
    parser.add_argument("--json", dest="json_out", type=Path, default=None, help="also write the aggregate analysis as JSON")
    args = parser.parse_args(argv)

    try:
        sessions, meta = load_export(args.export)
        normalized, warnings = normalize_and_validate(sessions)
        result = analyze(normalized, meta, warnings)
    except ValidationError as exc:
        print(f"VALIDATION ERROR: {exc}", file=sys.stderr)
        return 2
    except OSError as exc:
        print(f"FILE ERROR: {exc}", file=sys.stderr)
        return 2

    report = render_markdown(result, args.export.name)
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(report, encoding="utf-8")
        print(f"Wrote Markdown report: {args.out}")
    else:
        try:
            sys.stdout.reconfigure(encoding="utf-8")
        except Exception:
            pass
        print(report)

    if args.json_out:
        args.json_out.parent.mkdir(parents=True, exist_ok=True)
        args.json_out.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
        print(f"Wrote aggregate JSON: {args.json_out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
