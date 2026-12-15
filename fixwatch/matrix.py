"""Issue x version matrix. Results are stored per issue, so a killed run resumes
and a new release only adds its own column."""
from __future__ import annotations

import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

from . import runner
from .verdict import verdict, vkey

ROOT = Path(__file__).resolve().parent.parent
RESULTS = ROOT / "results"
RELEASES = json.loads((ROOT / "releases.json").read_text())


def released_from(start: str) -> list[str]:
    """Every 0.1.x release from `start` up to the newest, oldest first."""
    vs = sorted((v for v in RELEASES if v.startswith("0.1.")), key=vkey)
    return [v for v in vs if vkey(v) >= vkey(start)]


def check_sha(script: Path) -> str:
    return hashlib.sha256(script.read_bytes()).hexdigest()[:16]


def load(issue: int, source: str) -> dict:
    p = RESULTS / source / f"{issue}.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}


def save(issue: int, rec: dict, source: str) -> None:
    (RESULTS / source).mkdir(parents=True, exist_ok=True)
    (RESULTS / source / f"{issue}.json").write_text(json.dumps(rec, indent=2), encoding="utf-8")


def run_issue(issue: int, script: Path, versions: list[str], source: str, repeats: int = 3, log=print) -> dict:
    sha = check_sha(script)
    rec = load(issue, source)
    if rec.get("check_sha") != sha:  # check changed: old results no longer apply
        rec = {"issue": issue, "check": str(script.relative_to(ROOT)), "check_sha": sha, "runs": {}, "outcome": {}}
    rec["host"] = runner.host()
    for v, saved in rec["runs"].items():  # re-judge stored runs if the outcome rules changed
        rec["outcome"][v] = runner.outcome([runner.Run(**r) for r in saved])
    for v in versions:
        if v in rec["outcome"]:
            continue
        runs = runner.run_check(script, v, repeats=repeats)
        rec["runs"][v] = [runner.as_dict(r) for r in runs]
        rec["outcome"][v] = runner.outcome(runs)
        if v == "dev":
            rec["dev_version"] = runner.installed_version(runner.ensure_env("dev"))
        log(f"#{issue} {v:>7} {rec['outcome'][v]:<6} rc={[r.rc for r in runs]}")
        rec["verdict"] = verdict(rec["outcome"])
        rec["updated"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
        save(issue, rec, source)  # after every version, so a kill loses at most one cell
    rec["verdict"] = verdict(rec["outcome"])
    save(issue, rec, source)
    return rec
