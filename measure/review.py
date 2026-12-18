"""Measure the reviewer on measure/review_set.json, whose labels were fixed before the first run. Every run is kept.

    python measure/review.py run <name> [repeats] [script id ...]     # appends to measure/reviews.jsonl
    python measure/review.py report
"""
import json
import sys
import time
from pathlib import Path

from openminion import Agent

from fixwatch.extract import issue_text
from fixwatch.lease import hold_turns_longer
from fixwatch.project import fetch_issue
from fixwatch.review import read_spec, review_script

HERE = Path(__file__).parent
RUNS = HERE / "reviews.jsonl"
SET = json.loads((HERE / "review_set.json").read_text(encoding="utf-8"))


def run(name: str, repeats: int, only: list[str]) -> None:
    issues = {u: issue_text(fetch_issue(u)) for u in {s["issue"] for s in SET}}
    done = [json.loads(line) for line in RUNS.read_text(encoding="utf-8").splitlines()] if RUNS.exists() else []
    hold_turns_longer()
    specs = {}  # one per issue and set, as in `fixwatch issue`
    for d in done:
        if d["set"] == name and d.get("agent") == "bug_reader":
            specs[d["issue"]] = d["spec"]

    def keep(rec: dict) -> None:
        rec = {"at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "set": name} | rec
        with RUNS.open("a", encoding="utf-8", newline="\n") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
        print(*(rec.get(k, "") for k in ("run", "id", "issue", "verdict", "usage", "seconds", "problem")), flush=True)

    with Agent(instructions="You write check scripts.", tools=[]) as writer:
        for i in range(1, repeats + 1):
            for s in [s for s in SET if not only or s["id"] in only]:
                if any((d["set"], d.get("id"), d.get("run")) == (name, s["id"], i) for d in done):
                    continue
                if s["issue"] not in specs:
                    specs[s["issue"]], rec = read_spec(issues[s["issue"]])
                    keep({"issue": s["issue"]} | rec)
                rec = review_script(writer, issues[s["issue"]], s["script"], s["output"], specs[s["issue"]])
                rec.pop("script")
                keep({"id": s["id"], "run": i, "label": s["tests_reported_bug"]} | rec)


def report() -> None:
    runs = [json.loads(line) for line in RUNS.read_text(encoding="utf-8").splitlines()]
    for name in dict.fromkeys(r["set"] for r in runs):
        for label, text in ((False, "wrong scripts"), (True, "good scripts")):
            got = [r["verdict"] for r in runs if r["set"] == name and r.get("label") is label]
            print(f"{name}: {text}: " + ", ".join(f"{got.count(v)} {v}" for v in ("APPROVED", "VETOED", "UNREVIEWED")) + f" of {len(got)}")


if __name__ == "__main__":
    report() if sys.argv[1] == "report" else run(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 3, sys.argv[4:])
