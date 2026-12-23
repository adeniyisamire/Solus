#!/usr/bin/env python3
"""Stage ONLY the public Solus site into ./dist for static hosting.

Why: the repository also contains private/working material (trial/, submission/,
tests/, tools/, docs/, benchmark_media/, video/, server.mjs, var/ databases and
environment files). Publishing the repository root would expose all of it.
This script copies an explicit allowlist so a static host can publish ./dist.

Usage: python tools/stage_public.py [out_dir]
"""
from __future__ import annotations

import os
import shutil
import stat
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUT = ROOT / "dist"

ROOT_FILES = ["index.html", "manifest.webmanifest", "sw.js", "robots.txt", "_headers"]
DATA_FILES = ["data/registry.json", "data/logs_sample.jsonl"]
EVIDENCE_FILES = [
    "evidence/log_benchmark.json",
    "evidence/test_receipt.json",
    "evidence/adversarial_results.json",
    "evidence/media_benchmark.json",
    "evidence/media_benchmark_heuristic_v1.json",
]
ASSET_DIRS = ["assets"]


def collect() -> list[tuple[Path, str]]:
    """Return (absolute source, relative POSIX destination) pairs."""
    out: list[tuple[Path, str]] = []
    for rel in ROOT_FILES + DATA_FILES + EVIDENCE_FILES:
        src = ROOT / rel
        if not src.is_file():
            raise SystemExit(f"Missing required public file: {rel}")
        out.append((src, rel))
    for top in ASSET_DIRS:
        base = ROOT / top
        if not base.is_dir():
            raise SystemExit(f"Missing asset directory: {top}")
        for dirpath, dirnames, filenames in os.walk(base, followlinks=False):
            dirnames[:] = sorted(d for d in dirnames if not d.startswith(".") and not (Path(dirpath) / d).is_symlink())
            for name in sorted(filenames):
                src = Path(dirpath) / name
                if name.startswith(".") or src.is_symlink():
                    continue
                try:
                    src.resolve().relative_to(base.resolve())
                except ValueError:
                    continue
                out.append((src, src.relative_to(ROOT).as_posix()))
    return out


def _clear_readonly_and_retry(func, path, exc_info) -> None:
    """Windows/OneDrive folders can carry the read-only bit; clear it and retry."""
    os.chmod(path, stat.S_IWRITE | stat.S_IREAD | stat.S_IEXEC)
    func(path)


def _remove_tree(path: Path) -> None:
    try:
        shutil.rmtree(path, onexc=_clear_readonly_and_retry)
    except TypeError:  # Python < 3.12 uses onerror instead of onexc
        shutil.rmtree(path, onerror=_clear_readonly_and_retry)


def stage(out_dir: Path) -> tuple[int, int]:
    out_dir = out_dir.resolve()
    if out_dir == ROOT or ROOT not in out_dir.parents:
        raise SystemExit("Refusing to stage outside a subdirectory of the project root.")
    if out_dir.exists():
        marker_ok = (out_dir / "index.html").exists() or not any(out_dir.iterdir())
        if not marker_ok:
            raise SystemExit(f"Refusing to clear non-site directory: {out_dir}")
        _remove_tree(out_dir)
    files = collect()
    total = 0
    for src, rel in files:
        dest = out_dir / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dest)
        total += src.stat().st_size
    return len(files), total


def main() -> None:
    out_dir = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else DEFAULT_OUT
    count, total = stage(out_dir)
    print(f"Staged {count} public files ({total / 1048576:.2f} MB) into {out_dir}")
    print("Excluded: trial/, submission/, tests/, tools/, docs/, benchmark_media/, video/, .git/, server.mjs, var/, env files.")


if __name__ == "__main__":
    main()
