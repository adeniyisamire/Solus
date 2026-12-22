#!/usr/bin/env python3
"""Recorded prior-art search for Solus (2026-12-19).

Queries OpenAlex and arXiv without API keys, records the exact queries, dates,
result counts, and top hits in a JSON file. The companion Markdown report
interprets the nearest hits and states what each changes about the novelty
claim. No result is used unless the primary page was checked.

Usage: python tools/prior_art_search.py
"""
from __future__ import annotations

import datetime as dt
import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "evidence" / "prior_art_search_2026-12-19.json"
UA = {"User-Agent": "solus-prior-art/1.0 (student project; contact via repository)"}

OPENALEX_QUERIES = [
    "deepfake detection provenance explanation",
    "media authenticity provenance trust score",
    "content credentials C2PA deepfake",
    "selective classification abstention deepfake",
    "security log analysis alert triage false positive",
    "evidence grounded explanation forensic",
    "on-device deepfake detection browser",
    "composite score digital trust evidence",
]

ARXIV_QUERIES = [
    'all:"deepfake" AND all:"provenance"',
    'all:"deepfake" AND all:"selective classification"',
    'all:"forensic" AND all:"evidence" AND all:"explanation"',
    'all:"security alerts" AND all:"false positives"',
    'all:"content credentials"',
]

TARGETS = [
    {
        "id": "arxiv-2512.16614",
        "title": "Don't Guess, Escalate: Towards Explainable Uncertainty-Calibrated AI Forensic Agents",
        "url": "https://arxiv.org/abs/2512.16614",
        "why": "Position paper proposing forensic agents that select and combine detectors with uncertainty; closest conceptual neighbour for combining heterogeneous forensic evidence.",
    },
    {
        "id": "sealverity",
        "title": "SealVerity: deepfake and forgery detection with C2PA provenance and SIEM integration",
        "url": "https://sealverity.ai/",
        "why": "Commercial product that combines provenance, in-house detection, and SIEM integration; check whether it exposes separate verdicts or one decision.",
    },
    {
        "id": "devpost-deepfake-agentic",
        "title": "deepfake-agentic-ai (Devpost project)",
        "url": "https://devpost.com/software/deepfake-detection-1wgli6",
        "why": "Student project with independent services, reliability ratings, and a weighted aggregator; an example of the aggregation pattern Solus refuses.",
    },
    {
        "id": "ijsea-1504-1006",
        "title": "Explainable Multimodal Deepfake Detection with Blockchain-based Forensic Provenance",
        "url": "https://doi.org/10.7753/ijsea1504.1006",
        "why": "Peer-reviewed 2026 paper combining multimodal detection, explainable reasoning, and blockchain evidence logging; nearest technical overlap with provenance plus explanation.",
    },
]


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=45) as r:
        return json.load(r)


def openalex(query: str) -> dict:
    params = {
        "search": query,
        "per-page": 5,
        "select": "id,doi,title,publication_year,cited_by_count,type,open_access,primary_location,abstract_inverted_index",
    }
    url = "https://api.openalex.org/works?" + urllib.parse.urlencode(params)
    d = fetch_json(url)
    hits = []
    for w in d.get("results", []):
        src = ((w.get("primary_location") or {}).get("source") or {}).get("display_name")
        hits.append({
            "title": w.get("title"),
            "year": w.get("publication_year"),
            "doi": w.get("doi"),
            "type": w.get("type"),
            "citedBy": w.get("cited_by_count"),
            "venue": src,
            "openAccess": (w.get("open_access") or {}).get("oa_status"),
            "openAlexId": w.get("id"),
            "abstractChars": len(w.get("abstract_inverted_index") or {}),
        })
    return {
        "database": "OpenAlex",
        "query": query,
        "url": url,
        "count": d.get("meta", {}).get("count"),
        "hits": hits,
    }


def arxiv(query: str) -> dict:
    params = {"search_query": query, "start": 0, "max_results": 5}
    url = "http://export.arxiv.org/api/query?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=45) as r:
        xml = r.read().decode("utf-8", "replace")
    entries = re.findall(r"<entry>(.*?)</entry>", xml, flags=re.S)
    hits = []
    for e in entries:
        def tag(name: str) -> str:
            m = re.search(rf"<{name}[^>]*>(.*?)</{name}>", e, flags=re.S)
            return re.sub(r"\s+", " ", m.group(1)).strip() if m else ""
        hits.append({
            "title": tag("title"),
            "id": tag("id"),
            "published": tag("published"),
            "updated": tag("updated"),
            "summary": tag("summary")[:500],
        })
    total = re.search(r"<opensearch:totalResults[^>]*>(\d+)</opensearch:totalResults>", xml)
    return {
        "database": "arXiv",
        "query": query,
        "url": url,
        "count": int(total.group(1)) if total else None,
        "hits": hits,
    }


def main() -> int:
    now = dt.datetime.now(dt.timezone.utc)
    record = {
        "schema": "solus.prior_art_search/1",
        "searchedAt": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "searchedBy": "Solus team (AI coding agent executed the queries; team must review)",
        "protocol": {
            "databases": ["OpenAlex", "arXiv", "targeted web pages"],
            "dateWindow": "all years; recency noted in the report",
            "inclusion": "Any work that combines two or more of: media-manipulation detection, content provenance, security-log analysis, evidence-bound explanation, or a trust/risk score.",
            "exclusion": "Works with no accessible title/abstract and no primary page.",
            "limits": "5 hits per query per database; not a full systematic review; no snowballing beyond the recorded nearest hits.",
        },
        "openalex": [],
        "arxiv": [],
        "targets": TARGETS,
        "caveats": [
            "OpenAlex full-text search is broad and can return false positives; only the nearest hits are interpreted.",
            "The search records what was found on 2026-12-19; a later search could find a closer system.",
            "No claim of priority or exhaustive coverage is made.",
        ],
    }
    for q in OPENALEX_QUERIES:
        try:
            record["openalex"].append(openalex(q))
        except Exception as e:
            record["openalex"].append({"database": "OpenAlex", "query": q, "error": repr(e), "hits": []})
        time.sleep(1.2)
    for q in ARXIV_QUERIES:
        try:
            record["arxiv"].append(arxiv(q))
        except Exception as e:
            record["arxiv"].append({"database": "arXiv", "query": q, "error": repr(e), "hits": []})
        time.sleep(3.0)
    OUT.write_text(json.dumps(record, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {OUT}")
    for db in ("openalex", "arxiv"):
        print(f"\n{db}:")
        for block in record[db]:
            print(f"  {block['query']!r} -> count={block.get('count')} error={block.get('error', '')}")
            for h in block.get("hits", [])[:3]:
                print(f"    - {h.get('year') or h.get('published','')[:4]} | {h.get('title','')[:100]}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
