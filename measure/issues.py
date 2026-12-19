"""Every agent of `fixwatch issue` together, on eight issues nobody had run an agent on. Every run is kept.

The hand-written checks in examples/ and their scans were committed before the first agent run. They are the right answers.
How the issues were picked: closed, one per package, a wheel without compiled code, and the fix is in a release. marshmallow
#3115 and rich #4211 were dropped because no release has the fix, Markdown #1690 and cachetools #466 because the newest
release still shows the behaviour (#466 was answered in the docs).

    python measure/issues.py run [package ...]     # needs a model profile; appends to measure/issues.jsonl
    python measure/issues.py report
"""
import json
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RUNS = ROOT / "measure" / "issues.jsonl"
SET = {"sqlparse": ("andialbrecht/sqlparse", 826, "0.5.0"), "pyparsing": ("pyparsing/pyparsing", 618, "3.1.0"),
       "cachetools": ("tkem/cachetools", 451, "6.2.0"), "click": ("pallets/click", 2897, "8.1.7"),
       "Markdown": ("Python-Markdown/markdown", 1590, "3.8"), "packaging": ("pypa/packaging", 1500, "24.0"),
       "more-itertools": ("more-itertools/more-itertools", 1250, "10.8.0"), "typeguard": ("agronholm/typeguard", 550, "4.4.0")}


def compare(package: str, issue: int, got: dict) -> list[str]:
    """Releases where the agent's check and the hand-written one disagree."""
    hand = json.loads((ROOT / "examples" / "results" / package / f"{issue}.json").read_text(encoding="utf-8"))["outcome"]
    return [f"{v}: hand {o}, agent {got.get(v)}" for v, o in hand.items() if got.get(v) != o]


def run(only: list[str]) -> None:
    for package in only or SET:
        repo, issue, since = SET[package]
        t0 = time.time()
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as out:
            p = subprocess.run([sys.executable, "-m", "fixwatch.cli", "issue", package, f"https://github.com/{repo}/issues/{issue}",
                                "--since", since, "--out", out, "--auto-approve"], cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace")
            f = Path(out) / package / f"{issue}.json"
            rec = json.loads(f.read_text(encoding="utf-8")) if f.exists() else {"error": p.stderr[-800:]}
            code = f.with_suffix(".py")
            rec["script"] = code.read_text(encoding="utf-8") if code.exists() else None
        rec = {"at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "package": package, "number": issue, "seconds": round(time.time() - t0)} | rec
        rec.pop("runs", None)  # one line per release is in "outcome"
        if rec.get("outcome"):
            rec["differs_from_hand_check"] = compare(package, issue, rec["outcome"])
        with RUNS.open("a", encoding="utf-8", newline="\n") as out:
            out.write(json.dumps(rec, ensure_ascii=False) + "\n")
        print(line(rec), flush=True)


def line(r: dict) -> str:
    agents = ", ".join(f"{a['agent']} {a['verdict']}" for a in r.get("agents") or [])
    diff = r.get("differs_from_hand_check")
    return " | ".join([f"{r['package']} #{r['number']}", agents, f"gate {r.get('gate', 'no run')}",
                       "not scanned" if diff is None else f"same as the hand check on {len(r['outcome']) - len(diff)} of {len(r['outcome'])} releases",
                       f"{r['seconds']} s", (r.get("reason") or r.get("error") or "")[:160]])


if __name__ == "__main__":
    if sys.argv[1] == "run":
        run(sys.argv[2:])
    else:
        print(*(line(json.loads(x)) for x in RUNS.read_text(encoding="utf-8").splitlines()), sep="\n")
