#!/usr/bin/env python3
"""Generate labeled synthetic authentication / configuration logs for Solus.

This is SYNTHETIC data. Results measured on it do not prove real-world
effectiveness. The generator is deterministic (seed 2027) so the benchmark can
be reproduced byte-for-byte.

Outputs (in ../data):
  logs_train.jsonl   days 1-21  (tuning / validation)
  logs_test.jsonl    days 22-28 (held-out test, includes an unseen scenario)
  labels_train.jsonl
  labels_test.jsonl
  logs_sample.jsonl  two-day slice used by the in-app demo
  manifest.json
"""
from __future__ import annotations

import json
import random
from datetime import datetime, timedelta, timezone
from pathlib import Path

SEED = 2027
ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
START = datetime(2026, 11, 1, 0, 0, tzinfo=timezone.utc)
DAYS = 28
TEST_START_DAY = 22

USERS = [f"user{i:02d}" for i in range(1, 41)]
DEVICES = ["iPhone-15", "Pixel-8", "ThinkPad-X1", "MacBook-Air", "Galaxy-S23"]
COUNTRIES = ["US", "US", "US", "GB", "AE", "CA"]

rng = random.Random(SEED)
counter = 0


def event_id() -> str:
    global counter
    counter += 1
    return f"EVT-{counter:06d}"


def iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


# Stable per-user baseline so "normal" logins never look unusual.
baseline = {
    u: {"device": rng.choice(DEVICES), "country": rng.choice(COUNTRIES), "ip": f"198.51.100.{rng.randint(2, 240)}"}
    for u in USERS
}

events: list[dict] = []
labels: list[dict] = []


def add(dt: datetime, **fields) -> dict:
    e = {"event_id": event_id(), "timestamp": iso(dt), **fields}
    events.append(e)
    return e


def label(e: dict, scenario: str, kind: str) -> None:
    labels.append({"event_id": e["event_id"], "scenario_id": scenario, "type": kind})


def normal_day(day: int) -> None:
    base = START + timedelta(days=day)
    # Routine successful logins.
    for u in rng.sample(USERS, k=rng.randint(18, 28)):
        b = baseline[u]
        t = base + timedelta(hours=rng.randint(6, 22), minutes=rng.randint(0, 59))
        add(t, event_type="auth_success", user=u, ip=b["ip"], device=b["device"], country=b["country"])
    # Isolated failures (below the 5-in-10-min threshold).
    for _ in range(rng.randint(2, 6)):
        u = rng.choice(USERS)
        t = base + timedelta(hours=rng.randint(0, 23), minutes=rng.randint(0, 59))
        add(t, event_type="auth_failure", user=u, ip=f"203.0.113.{rng.randint(2, 250)}", device=rng.choice(DEVICES), country=rng.choice(COUNTRIES))
    # Benign configuration changes (must not fire R3).
    if rng.random() < 0.5:
        u = rng.choice(USERS)
        t = base + timedelta(hours=rng.randint(8, 18))
        add(t, event_type="config_change", user=u, setting=rng.choice(["ui_theme", "timezone", "dashboard_layout"]), new_value=rng.choice(["dark", "UTC+1", "compact"]))
    # Ordinary access activity (below the 30-in-10-min threshold).
    for _ in range(rng.randint(3, 8)):
        u = rng.choice(USERS)
        t = base + timedelta(hours=rng.randint(8, 18), minutes=rng.randint(0, 59))
        add(t, event_type="access", user=u, ip=baseline[u]["ip"], device=baseline[u]["device"], country=baseline[u]["country"])


def scenario_brute_force(day: int, sid: str) -> None:
    base = START + timedelta(days=day)
    u = rng.choice(USERS)
    t0 = base + timedelta(hours=rng.randint(1, 22), minutes=rng.randint(0, 50))
    for i in range(rng.randint(6, 8)):
        e = add(t0 + timedelta(seconds=40 * i), event_type="auth_failure", user=u,
                ip=f"192.0.2.{rng.randint(2, 250)}", device="Unknown-Device", country="ZZ")
        label(e, sid, "brute_force")


def scenario_spray(day: int, sid: str) -> None:
    base = START + timedelta(days=day)
    ip = f"192.0.2.{rng.randint(2, 250)}"
    t0 = base + timedelta(hours=rng.randint(1, 22), minutes=rng.randint(0, 50))
    for i, u in enumerate(rng.sample(USERS, k=6)):
        e = add(t0 + timedelta(seconds=30 * i), event_type="auth_failure", user=u,
                ip=ip, device="Unknown-Device", country="ZZ")
        label(e, sid, "spray")


def scenario_unusual_login(day: int, sid: str) -> None:
    base = START + timedelta(days=day)
    u = rng.choice(USERS)
    t0 = base + timedelta(hours=rng.randint(7, 21), minutes=rng.randint(0, 59))
    e = add(t0, event_type="auth_success", user=u, ip="203.0.113.77",
            device=rng.choice(["Unknown-Laptop", "New-Phone"]), country="ZZ")
    label(e, sid, "unusual_login")


def scenario_config_change(day: int, sid: str) -> None:
    base = START + timedelta(days=day)
    u = rng.choice(USERS)
    t0 = base + timedelta(hours=rng.randint(7, 21), minutes=rng.randint(0, 59))
    setting, value = rng.choice([("security_logging", "disabled"), ("admin_role", "granted"), ("mfa_policy", "disabled")])
    e = add(t0, event_type="config_change", user=u, setting=setting, new_value=value)
    label(e, sid, "config_change")


for day in range(DAYS):
    normal_day(day)
    is_test = (day + 1) >= TEST_START_DAY
    kinds = ["brute_force", "spray", "unusual_login"]
    if is_test:
        kinds.append("config_change")  # unseen during tuning
        # Guarantee coverage: config_change every other test day, others rotate.
        offset = day - (TEST_START_DAY - 1)
        if offset % 2 == 0:
            kind = "config_change"
        else:
            kind = ["brute_force", "spray", "unusual_login"][offset % 3]
        sid = f"SC-{day + 1:02d}-{kind}-forced"
        {"brute_force": scenario_brute_force, "spray": scenario_spray,
         "unusual_login": scenario_unusual_login, "config_change": scenario_config_change}[kind](day, sid)
    for _ in range(rng.randint(0, 2)):
        kind = rng.choice(kinds)
        sid = f"SC-{day + 1:02d}-{kind}-{rng.randint(100, 999)}"
        {"brute_force": scenario_brute_force, "spray": scenario_spray,
         "unusual_login": scenario_unusual_login, "config_change": scenario_config_change}[kind](day, sid)

# Stable ordering for reproducible files.
events.sort(key=lambda e: (e["timestamp"], e["event_id"]))
label_by_event = {l["event_id"]: l for l in labels}

cutoff = START + timedelta(days=TEST_START_DAY - 1)
train = [e for e in events if datetime.strptime(e["timestamp"], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc) < cutoff]
test = [e for e in events if datetime.strptime(e["timestamp"], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc) >= cutoff]
test_ids = {e["event_id"] for e in test}

DATA.mkdir(exist_ok=True)


def write_jsonl(path: Path, rows: list[dict]) -> None:
    with path.open("w", encoding="utf-8", newline="\n") as f:
        for r in rows:
            f.write(json.dumps(r, separators=(",", ":"), ensure_ascii=True) + "\n")


write_jsonl(DATA / "logs_train.jsonl", train)
write_jsonl(DATA / "logs_test.jsonl", test)
write_jsonl(DATA / "labels_train.jsonl", [l for l in labels if l["event_id"] not in test_ids])
write_jsonl(DATA / "labels_test.jsonl", [l for l in labels if l["event_id"] in test_ids])

# Two-day demo slice from the test window, kept small for the browser.
demo_start = START + timedelta(days=TEST_START_DAY - 1)
demo = [e for e in test if datetime.strptime(e["timestamp"], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc) < demo_start + timedelta(days=2)]
write_jsonl(DATA / "logs_sample.jsonl", demo)

scenario_counts: dict[str, int] = {}
for l in labels:
    scenario_counts[l["type"]] = scenario_counts.get(l["type"], 0) + 1

manifest = {
    "name": "Solus synthetic authentication/configuration log set",
    "generator": "tools/generate_logs.py",
    "seed": SEED,
    "data_source": "SYNTHETIC",
    "time_range": [iso(START), iso(START + timedelta(days=DAYS))],
    "split": {"train_validation_days": [1, 21], "held_out_test_days": [22, 28], "method": "chronological"},
    "events": {"total": len(events), "train": len(train), "test": len(test), "sample": len(demo)},
    "scenarios": {"total": len({l['scenario_id'] for l in labels}), "event_labels": scenario_counts},
    "unseen_scenario_in_test": "config_change",
    "labels_file": ["labels_train.jsonl", "labels_test.jsonl"],
    "known_limitations": [
        "Synthetic events do not reproduce real attacker behaviour or real log noise.",
        "Metrics measure rule correctness on this generator, not real-world effectiveness.",
        "One scenario type (config_change) is absent from tuning and appears only in the held-out test window.",
    ],
}
(DATA / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
print(json.dumps({k: manifest[k] for k in ["events", "scenarios"]}, indent=2))
