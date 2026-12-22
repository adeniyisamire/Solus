#!/usr/bin/env python3
"""Fetch the pinned public image benchmark used to evaluate System A.

Dataset: ts0pwo/20K_real_and_deepfake_images (Hugging Face), revision pinned below.
Images are NOT redistributed: they are downloaded into a sibling cache directory
(../solus-benchmark-cache) that is excluded from the deployable site. This file
only writes benchmark_media/manifest.json with source URLs, labels, dimensions,
and SHA-256 hashes.

Sampling rule (deterministic, no cherry-picking):
  List the dataset's fake/ and real/ folders in their natural (path-sorted)
  order and take the first N files per class whose decoded minimum side is at
  least 256 px. Evaluation runs on every one of them.

Usage: python tools/fetch_bench_media.py [per_class]
"""
from __future__ import annotations

import hashlib
import json
import struct
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT.parent / "solus-benchmark-cache"
DATASET = "ts0pwo/20K_real_and_deepfake_images"
REVISION = "4939e63b0c3ba595eaa11c35ac33a50ac01646e0"
MIN_SIDE = 256
PER_CLASS = int(sys.argv[1]) if len(sys.argv) > 1 else 40
UA = "Mozilla/5.0 (SolusBenchmark/1.0; non-commercial research evaluation)"
TREE = f"https://huggingface.co/api/datasets/{DATASET}/tree/{REVISION}"


def get(url: str, timeout: int = 90) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def image_info(data: bytes):
    """Return (format, width, height) from magic bytes, without external libraries."""
    if data[:8] == b"\x89PNG\r\n\x1a\n" and len(data) >= 24:
        w, h = struct.unpack(">II", data[16:24])
        return "png", w, h
    if data[:2] == b"\xff\xd8":
        i = 2
        while i + 9 < len(data):
            if data[i] != 0xFF:
                i += 1
                continue
            marker = data[i + 1]
            if marker in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                h, w = struct.unpack(">HH", data[i + 5:i + 9])
                return "jpeg", w, h
            if marker in (0xD8, 0xD9) or 0xD0 <= marker <= 0xD7:
                i += 2
                continue
            seg_len = struct.unpack(">H", data[i + 2:i + 4])[0]
            i += 2 + seg_len
        return "jpeg", 0, 0
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        chunk = data[12:16]
        if chunk == b"VP8X" and len(data) >= 30:
            w = 1 + int.from_bytes(data[24:27], "little")
            h = 1 + int.from_bytes(data[27:30], "little")
            return "webp", w, h
        if chunk == b"VP8 " and len(data) >= 30:
            w = struct.unpack("<H", data[26:28])[0] & 0x3FFF
            h = struct.unpack("<H", data[28:30])[0] & 0x3FFF
            return "webp", w, h
        if chunk == b"VP8L" and len(data) >= 25:
            b = int.from_bytes(data[21:25], "little")
            return "webp", (b & 0x3FFF) + 1, ((b >> 14) & 0x3FFF) + 1
    return "unknown", 0, 0


def list_folder(folder: str) -> list[dict]:
    """List every file in a dataset folder, following Link cursor pagination."""
    files: list[dict] = []
    url = f"{TREE}/{folder}?limit=1000"
    while url:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=60) as r:
            data = json.loads(r.read().decode("utf-8"))
            link = r.headers.get("Link", "")
        files.extend(x for x in data if x.get("type") == "file")
        url = None
        for part in link.split(","):
            if 'rel="next"' in part:
                url = part.split(";")[0].strip().strip("<>")
        if url and not url.startswith("http"):
            url = urllib.parse.urljoin("https://huggingface.co", url)
        if not data:
            break
    return files


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    items: list[dict] = []
    skipped_small: list[dict] = []
    for label in ("fake", "real"):
        files = list_folder(label)
        files.sort(key=lambda f: f["path"])
        kept = 0
        index = 0
        for f in files:
            if kept >= PER_CLASS:
                break
            index += 1
            src_path = f["path"]
            name = Path(src_path).name
            local = CACHE / label / name
            local.parent.mkdir(parents=True, exist_ok=True)
            if not local.exists():
                url = f"https://huggingface.co/datasets/{DATASET}/resolve/{REVISION}/{src_path}"
                try:
                    data = get(url)
                except Exception as exc:  # network hiccup: try the next file in order
                    print(f"  download failed {src_path}: {exc}")
                    continue
                local.write_bytes(data)
                time.sleep(0.03)
            else:
                data = local.read_bytes()
            fmt, w, h = image_info(data)
            if w < MIN_SIDE or h < MIN_SIDE:
                skipped_small.append({"label": label, "source_path": src_path, "width": w, "height": h})
                continue
            sha = hashlib.sha256(data).hexdigest()
            kept += 1
            # Use position in dataset folder as the stable id.
            ordinal = src_path.rsplit("/", 1)[0]
            items.append({
                "id": f"{label}_{kept:03d}",
                "label": label,  # 'fake' = positive/manipulated class; 'real' = negative/authentic class
                "class": 1 if label == "fake" else 0,
                "format": fmt,
                "width": w,
                "height": h,
                "sha256": sha,
                "bytes": len(data),
                "cache_path": f"{label}/{name}",
                "source_path": src_path,
                "source_url": f"https://huggingface.co/datasets/{DATASET}/resolve/{REVISION}/{src_path}",
            })
            print(f"{label:4s} {name[:28]:28s} {fmt:4s} {w}x{h} {len(data)//1024} KB")
        print(f"{label}: kept {kept}; folder files listed: {len(files)}")

    counts = {k: sum(1 for i in items if i["label"] == k) for k in ("fake", "real")}
    manifest = {
        "schema": "solus.media_benchmark.manifest/1",
        "createdAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "dataset": {
            "name": DATASET,
            "url": f"https://huggingface.co/datasets/{DATASET}",
            "revision": REVISION,
            "license_note": "No license is declared on the dataset card. Images are not redistributed; they are downloaded only into a local cache excluded from the site. Used for non-commercial research evaluation; verify terms before any redistribution.",
            "description": "Test images released with a deepfake-detection framework evaluation: 17,354 real and deepfake face images (the uploader removed ~2,600 UK Crown-protected files).",
        },
        "sampling_rule": f"List fake/ and real/ in path-sorted order; take the first {PER_CLASS} per label whose decoded width and height are >= {MIN_SIDE}px. No cherry-picking; all kept images are evaluated. Dataset labels: fake = positive class, real = negative class.",
        "min_side": MIN_SIDE,
        "per_class_requested": PER_CLASS,
        "skipped_for_size": len(skipped_small),
        "counts": {**counts, "total": len(items)},
        "item_count": len(items),
        "items": items,
    }
    out = ROOT / "benchmark_media" / "manifest.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Wrote {out}: total={len(items)} fake={counts['fake']} real={counts['real']} skipped_small={len(skipped_small)}")


if __name__ == "__main__":
    main()
