"""REPORT.md / REPORT_GOLDEN.md from results/."""
from __future__ import annotations

import hashlib
import json
from collections import Counter
from pathlib import Path

from .matrix import check_sha
from .verdict import vkey

ROOT = Path(__file__).resolve().parent.parent
SYMBOL = {"FIXED": "ok", "BUG": "BUG", "FLAKY": "~", "ERROR": "err"}


def build(issues: dict[int, dict], refusals: dict[int, dict], source: str) -> str:
    recs = [json.loads(p.read_text(encoding="utf-8")) for p in sorted((ROOT / "results" / source).glob("*.json"))]
    recs.sort(key=lambda r: r["issue"])
    folder = ROOT / "checks" / ("agent" if source == "agent" else "")

    def current(r: dict) -> bool:  # a result whose check was deleted or rewritten no longer stands for the issue
        s = folder / f"{r['issue']}.py"
        return s.exists() and r.get("check_sha") in (check_sha(s), hashlib.sha256(s.read_bytes()).hexdigest()[:16])
    recs = [r for r in recs if current(r)]
    newest = max(json.loads((ROOT / "releases.json").read_text()), key=vkey)
    for r in recs:
        missing = [x for x in (newest, "dev") if x not in r["outcome"]]
        if missing:  # a killed or --versions subset run: its verdict is not final
            r["verdict"] = {**r["verdict"], "verdict": f"INCOMPLETE (missing: {', '.join(missing)})"}
    done = [r for r in recs if not r["verdict"]["verdict"].startswith("INCOMPLETE")]
    ran = {r["issue"] for r in recs}
    refusals = {n: f for n, f in refusals.items() if n not in ran}  # a stored result beats a later failed re-extract
    counts = Counter(r["verdict"]["verdict"] for r in done)
    counts.update(f["status"] for f in refusals.values())
    versions = sorted({v for r in recs for v in r["outcome"]}, key=vkey)

    lines = ["# Fixwatch report", "",
             f"Open `status:awaiting-release` issues in OpenMinion/openminion: **{len(issues)}**. "
             f"Checks that ran: **{len(recs)}**. Not in the matrix, with a typed reason: **{len(refusals)}**.", "",
             "| Verdict | Issues |", "|---|---|"]
    lines += [f"| {k} | {n} |" for k, n in counts.most_common()]
    stale = [r for r in done if r["verdict"]["verdict"] in ("FIXED", "REGRESSED_THEN_FIXED")]  # not ..._REGRESSED_ON_DEV
    if stale:
        lines += ["", f"**Fixed in a released wheel but still labelled awaiting-release: {len(stale)}.**"]

    reps = sorted({len(x) for r in recs for x in r["runs"].values() if x}) or [0]
    n = str(reps[0]) if len(reps) == 1 else f"{reps[0]}-{reps[-1]}"
    lines += ["", "## Matrix", "", f"Each cell is {n} runs: ok = fixed behaviour every time, BUG = bug every time, "
              "~ = runs disagreed, err = check could not run, inst = install failed, blank = not tested.", "",
              "| Issue | Verdict | First fixed in | " + " | ".join(versions) + " |",
              "|---|---|---|" + "---|" * len(versions)]
    for r in recs:
        v = r["verdict"]
        title = issues.get(r["issue"], {}).get("title", "")[:60].replace("|", "/")
        cells = " | ".join("inst" if x in r.get("install_error", {}) else SYMBOL.get(r["outcome"].get(x, ""), "")
                           for x in versions)
        lines.append(f"| [#{r['issue']}](https://github.com/OpenMinion/openminion/issues/{r['issue']}) {title} "
                     f"| {v['verdict']} | {v.get('first_fixed_in', '')} | {cells} |")

    if refusals:
        lines += ["", "## Not in the matrix, with a typed reason", "", "| Issue | Reason type | Why |", "|---|---|---|"]
        lines += [f"| #{n} | {f['status']} | {f['reason'][:120].replace('|', '/')} |" for n, f in sorted(refusals.items())]

    lines += ["", "## Evidence", "", "Every cell's exit codes, durations, output tails and output hashes are in "
              f"`results/{source}/<issue>.json`, with the check script's hash. Stored cells are reused, so to re-run one, delete "
              f"`results/{source}/<issue>.json` and run `uv run fixwatch matrix --source {source} --issue N --versions X`."]
    hosts = sorted({r["host"].get("os", "?") for r in recs if r.get("host")}) or ["?"]
    py = recs[0]["host"].get("python", "?") if recs and recs[0].get("host") else "?"
    lines += ["", f"Host{'s (mixed)' if len(hosts) > 1 else ''}: {', '.join(hosts)}, checks run on Python {py}."]
    return "\n".join(lines) + "\n"
