"""fixwatch fetch | extract | matrix | report"""
from __future__ import annotations

import argparse
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ISSUES = ROOT / "data" / "issues.json"
REFUSALS = ROOT / "data" / "refusals.json"
GOLDEN_SKIPS = ROOT / "data" / "golden_skips.json"
SOURCES = {"agent": ROOT / "checks" / "agent", "golden": ROOT / "checks"}


def load_issues() -> dict[int, dict]:
    return {i["number"]: i for i in json.loads(ISSUES.read_text(encoding="utf-8"))}


def load_refusals(path: Path = REFUSALS) -> dict[int, dict]:
    return {int(k): v for k, v in json.loads(path.read_text()).items()} if path.exists() else {}


def cmd_fetch(a) -> None:
    out = subprocess.run(["gh", "issue", "list", "-R", "OpenMinion/openminion", "-l", "status:awaiting-release",
                          "-L", "500", "--json", "number,title,body,labels,createdAt,updatedAt,author"],
                         capture_output=True, text=True, encoding="utf-8", check=True).stdout
    ISSUES.parent.mkdir(exist_ok=True)
    ISSUES.write_text(out, encoding="utf-8")
    print(f"{len(json.loads(out))} awaiting-release issues -> {ISSUES.relative_to(ROOT)}")


def cmd_extract(a) -> None:
    from .extract import extract  # imports openminion; keep other commands light
    issues = load_issues()
    refusals = load_refusals()
    todo = [a.issue] if a.issue else sorted(issues)
    SOURCES["agent"].mkdir(parents=True, exist_ok=True)
    for n in todo:
        target = SOURCES["agent"] / f"{n}.py"
        if not a.issue and (target.exists() or n in refusals):
            continue  # resume: already decided
        if n not in issues:
            print(f"#{n}: not in {ISSUES.name} (closed or relabelled?), run `fixwatch fetch`")
            continue
        res = extract(issues[n], auto_approve=a.auto_approve, agent_id=a.agent)
        if res.status == "READY" and res.code:
            target.write_text(res.code, encoding="utf-8")
            refusals.pop(n, None)
        else:
            refusals[n] = {"status": res.status, "reason": res.reason}
        REFUSALS.write_text(json.dumps({str(k): v for k, v in sorted(refusals.items())}, indent=2))
        print(f"#{n}: {res.status} - {res.reason[:100]}")


def cmd_matrix(a) -> None:
    from .extract import reported_version
    from . import runner
    from .matrix import released_from, run_issue
    if a.repeats < 1:
        raise SystemExit("--repeats must be >= 1")
    if a.refresh_dev:
        runner.ensure_env("dev", refresh=True)  # run_issue sees the new commit and reruns each dev cell
    issues = load_issues()
    folder = SOURCES[a.source]
    scripts = sorted(folder.glob("*.py"), key=lambda p: int(p.stem)) if not a.issue else [folder / f"{a.issue}.py"]
    for s in scripts:
        n = int(s.stem)
        if n not in issues and not a.versions:
            print(f"#{n}: skipped, not in {ISSUES.name} (closed or relabelled?); pass --versions to run anyway")
            continue
        versions = a.versions.split(",") if a.versions else released_from(reported_version(issues[n]["createdAt"])) + ["dev"]
        rec = run_issue(n, s, versions, a.source, repeats=a.repeats)
        print(f"#{n}: {rec['verdict']}")


def cmd_report(a) -> None:
    from .report import build
    skips = load_refusals(REFUSALS if a.source == "agent" else GOLDEN_SKIPS)
    text = build(load_issues(), skips, a.source)
    out = ROOT / ("REPORT.md" if a.source == "agent" else "REPORT_GOLDEN.md")
    if not any((ROOT / "results" / a.source).glob("*.json")):
        print(f"warning: no results in results/{a.source}/, run `fixwatch matrix --source {a.source}` first")
    out.write_text(text, encoding="utf-8")
    print(f"wrote {out.name}")


def main() -> None:
    p = argparse.ArgumentParser(prog="fixwatch", description=__doc__)
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("fetch", help="download open awaiting-release issues").set_defaults(fn=cmd_fetch)
    e = sub.add_parser("extract", help="agent writes a check script per issue")
    e.add_argument("--issue", type=int)
    e.add_argument("--auto-approve", action="store_true", help="approve every try_check run (use in a sandbox)")
    e.add_argument("--agent", help="OpenMinion agent id (default profile if omitted)")
    e.set_defaults(fn=cmd_extract)
    m = sub.add_parser("matrix", help="run checks on every version")
    m.add_argument("--issue", type=int)
    m.add_argument("--versions", help="comma list, e.g. 0.1.26,0.1.27,dev")
    m.add_argument("--repeats", type=int, default=3)
    m.add_argument("--source", choices=SOURCES, default="agent")
    m.add_argument("--refresh-dev", action="store_true", help="reinstall dev from the branch HEAD and rerun dev cells")
    m.set_defaults(fn=cmd_matrix)
    r = sub.add_parser("report", help="write REPORT.md")
    r.add_argument("--source", choices=SOURCES, default="agent")
    r.set_defaults(fn=cmd_report)
    a = p.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()
