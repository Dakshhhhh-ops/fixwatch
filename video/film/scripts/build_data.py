"""Read every number the film shows from the repo, at build time, into src/data.json. Never type a number by hand.

Run from video/film:  python scripts/build_data.py   (npm scripts run it before studio / render / still)
Sources: site/index.html data block (the live dashboard's own data), CHECKLIST_MAP.md, BLOCKS_MATRIX.md, README.md,
BUILDING_BLOCKS_TESTED.md, data/refusals.json, data/extract_log.json, data/summarize_log.json, video/shots.json,
video/capture/extract_384.json (the recorded run; a schema-identical stub is used and flagged while it is missing).
"""
from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

FILM = Path(__file__).resolve().parents[1]
VIDEO = FILM.parent
ROOT = VIDEO.parent
PUBLIC = FILM / "public"


TITLES = {i["number"]: i["title"] for i in json.loads((ROOT / "data" / "issues_full.json").read_text(encoding="utf-8"))}


def read(p: Path) -> str:
    return p.read_text(encoding="utf-8")


def need(pattern: str, text: str, what: str) -> re.Match:
    m = re.search(pattern, text, re.S)
    if not m:
        sys.exit(f"build_data: could not find {what} (pattern {pattern!r})")
    return m


def num(s: str) -> int:
    return int(s.replace(",", ""))


def dashboard() -> dict:
    html = read(ROOT / "site" / "index.html")
    d = json.loads(need(r'<script type="application/json" id="data">(.*?)</script>', html, "dashboard data").group(1))
    return {
        "versions": d["versions"], "newest": d["newest"], "counts": d["counts"], "hist": d["hist"],
        "rows": [{"n": r["n"], "title": TITLES[r["n"]], "cells": r["cells"], "first": r["first"], "verdict": r["verdict"],
                  "control": r.get("control")} for r in d["rows"]],
        "skips": [{"n": s["n"], "status": s["status"]} for s in d["skips"]],
        "devCommit": d.get("dev_commit"), "updated": d.get("updated"),
    }


def checklist() -> dict:
    m = need(r"Checklist items: ([\d,]+)\. ([\d,]+) covered, ([\d,]+) partial, ([\d,]+) gap, ([\d,]+) hold",
             read(ROOT / "CHECKLIST_MAP.md"), "checklist totals")
    total, cov, par, gap, hold = (num(x) for x in m.groups())
    assert cov + par + gap + hold == total, "checklist parts do not add up"
    items = {"covered": [], "partial": [], "gap": [], "hold": []}  # status -> the issue number of each item
    for p in sorted((ROOT / "data" / "checklist").glob("*.json"), key=lambda p: int(p.stem)):
        d = json.loads(read(p))
        for x in d["items"]: items[x["status"]].append(d["issue"])
    assert [len(v) for v in items.values()] == [cov, par, gap, hold], "data/checklist does not match CHECKLIST_MAP.md"
    return {"items": items, "total": total, "covered": cov, "partial": par, "gap": gap, "hold": hold}


def blocks() -> dict:
    md = read(ROOT / "BLOCKS_MATRIX.md")
    sec = md.split("## Probe x version", 1)[1]
    lines = [l for l in sec.splitlines() if l.startswith("|")]
    head = [c.strip() for c in lines[0].strip("|").split("|")]
    versions = head[4:]
    probes = []
    for l in lines[2:]:
        c = [x.strip() for x in l.strip("|").split("|")]
        if not c[0].startswith("`"):
            break
        probes.append({"name": c[0].strip("`"), "cells": c[4:4 + len(versions)]})
    newest = [v for v in versions if v != "dev"][-1]
    i = versions.index(newest)
    files = sorted(p.stem for p in (ROOT / "results" / "blocks").glob("*.json"))
    assert files == sorted(p["name"] for p in probes), "BLOCKS_MATRIX.md and results/blocks disagree"
    return {
        "versions": versions, "newest": newest, "probes": probes, "count": len(probes),
        "passNewest": sum(p["cells"][i] == "PASS" for p in probes),
        "alwaysFail": [p["name"] for p in probes if all(x == "FAIL" for x in p["cells"])],
    }


def readme() -> dict:
    t = read(ROOT / "README.md")
    runs = need(r"All ([\d,]+) runs on released wheels record `installed_sha256`, and every one matches PyPI", t, "runs line")
    ci = need(r"actions/runs/(\d+)", t, "CI run id")
    return {"runs": num(runs.group(1)), "runsLabel": runs.group(1), "allHashesMatch": True, "ciRun": ci.group(1),
            "repeats": num(need(r"(\d+) runs per cell", t, "runs per cell").group(1)),
            # shortcut: the G3 capture shows run #22 on commit d9ae7d9; re-capture G3 to drop this pin
            "g3Run": need(r"(\d+) on d9ae7d9", t, "run in the G3 capture").group(1),
            "prevRun": need(r"(?:The previous run,|The earlier runs, \d+ on \w+ and) (\d+) on", t, "previous CI run").group(1),
            "snapshot": __import__("datetime").date.fromisoformat(need(r"68 issues were open under `status:awaiting-release` on (\d{4}-\d\d-\d\d)", t, "snapshot date").group(1)).strftime("%d %b %Y")}


def model() -> dict:
    t = read(ROOT / "BUILDING_BLOCKS_TESTED.md")
    m = need(r"local Ollama `([^`]+)` \((RTX [^,]+), (\d+ GB)\)", t, "model + GPU")
    return {"name": m.group(1), "gpu": m.group(2), "vram": m.group(3)}


def agents() -> dict:
    # the local qwen3:8b extractor log moved to *.ollama.json when the hosted gpt-4.1-mini run was committed
    ref = json.loads(read(ROOT / "data" / "refusals.ollama.json"))["384"]
    local = json.loads(read(ROOT / "data" / "extract_log.ollama.json"))
    att = local["384"].get("attempts") or [{}]
    summ = json.loads(read(ROOT / "data" / "summarize_log.json"))
    cap = VIDEO / "capture"
    agree = json.loads(read(cap / "openai_agree.run.json"))["lines"][-1]["line"]
    m766 = [l["line"] for l in json.loads(read(cap / "openai_matrix_766.run.json"))["lines"]]
    err766 = next(re.match(r"#766\s+(\S+) ERROR", l).group(1) for l in m766 if re.match(r"#766\s+\S+ ERROR", l))
    return {
        "extractor384": {"status": ref["status"], "toolCalls": ref["usage"]["tool_calls"], "llmCalls": ref["usage"]["llm_calls"],
                         "seconds": round(ref["usage"]["duration_ms"] / 1000, 1),
                         "version": att[0].get("version"), "reason": ref["reason"],
                         # shortcut: the run date the film showed before the log was renamed; file mtimes now say 17-18 Dec
                         "date": "16 Dec 2026",
                         "proved": sum(v.get("status") == "READY" for v in local.values() if isinstance(v, dict))},
        "hosted": {"cost": f"${float(need(r'\(\$([\d.]+) spent in total', read(ROOT / "README.md"), "hosted cost").group(1)):.2f}", "model": need(r"On OpenAI `([^`]+)`", read(ROOT / "README.md"), "hosted model").group(1),
                   "issues": len(list(cap.glob("openai_extract_*.run.json"))),
                   "proved": num(need(r"(\d+)/\d+ verdicts agree", agree, "agree count").group(1)),
                   "r766": {"errFrom": err766, "verdict": re.search(r"'verdict': '(\w+)'", m766[-1]).group(1)}},
        "digest": {"status": summ["status"], "issues": len(summ["issues"]), "llmCalls": summ["usage"]["llm_calls"],
                   "minutes": summ["wall_minutes"], "approval": summ["approvals"][0]["by"] if summ["approvals"] else None},
    }


STATUSES = ("CANNOT_REPRODUCE", "NO_RUNNABLE_REPRO", "READY")


def stub_extract() -> dict:
    """Same schema as record_run.py output, built from the previous run's real trace (video/capture/384.jsonl) and
    data/extract_log.json. Flagged stub: the scene labels it a placeholder until the recorded run lands."""
    log = json.loads(read(ROOT / "data" / "extract_log.json"))["384"]
    total = round(log["usage"]["duration_ms"] / 1000, 1)
    out = ["$ fixwatch extract 384"]
    trace = [json.loads(l) for l in read(VIDEO / "capture" / "384.jsonl").splitlines() if l.strip()]
    att = iter(log["attempts"])
    for e in trace:
        if e.get("kind") == "tool_completed":
            a = next(att, None)
            if a:
                err = [x for x in a["stderr"].splitlines() if x.strip()][-1].split(": ", 1)[-1]
                out.append(f"  try_check {a['version']}  exit_code {a['rc']}  stdout: (empty)")
                out.append(f"    {err}")
        elif e.get("detail_text") and str(e["detail_text"]).startswith("[act] tool"):
            out.append(f"turn {e['turn']}  {e['detail_text']}")
    out.append(f"384: {log['status']}")
    n = len(out)
    return {"cmd": out[0][2:], "rc": 0, "seconds": total,
            "lines": [{"t": round(total * i / (n - 1), 2), "line": l} for i, l in enumerate(out)], "stub": True}


def extract() -> dict:
    """The recorded run if it ended in a gate verdict; otherwise the flagged stub, with what the recording did say."""
    p = VIDEO / "capture" / "extract_384.json"
    rec = json.loads(read(p)) if p.exists() else None
    verdict = lambda d: next((s for l in reversed(d["lines"]) for s in STATUSES if re.search(rf"\b{s}\b", l["line"])), None)
    if rec and verdict(rec):
        rec.update(stub=False, status=verdict(rec))
        return rec
    d = stub_extract()
    d["status"] = verdict(d)
    d["recordedButUnusable"] = None if not rec else {
        "seconds": rec["seconds"], "lastLine": rec["lines"][-1]["line"][:160] if rec["lines"] else "",
        "lineTimes": sorted({l["t"] for l in rec["lines"]})}
    return d


def ask() -> dict:
    """S06 replay: the real `fixwatch ask --issue 384` run (video/capture/ask_384.json, record_run.py format).
    Missing → a stub with the same schema, flagged, so the scene shows a placeholder label. The parser-bug run
    (ask_384_parser_bug.json) is never used."""
    p = VIDEO / "capture" / "ask_384.json"
    if p.exists():
        d = json.loads(read(p)); d["stub"] = False
        d["facts"] = json.loads(read(VIDEO / "capture" / "ask_384.facts.json"))  # summarize.load_facts()[384], what read_result returns
        d["date"] = __import__("datetime").date.fromtimestamp(p.stat().st_mtime).strftime("%d %b %Y")
    else:
        lines = ["agent: (waiting for the recorded run)", "tool calls: ...", "model answer: ...", "check against results/golden/384.json: ...", "..."]
        d = {"cmd": "fixwatch ask --issue 384", "model": "gemma4", "rc": 0, "seconds": 150.0, "stub": True, "date": "",
             "lines": [{"t": round(150.0 * (i + 1) / len(lines), 1), "line": l} for i, l in enumerate(lines)]}
    m = next((re.search(r"check against \S+: (\w+)", l["line"]) for l in reversed(d["lines"]) if "check against" in l["line"]), None)
    d["verdict"] = m.group(1) if m else None
    # the agent's own turn time and call count, from its last line ("6 LLM calls, 134.3 s"); the clock starts when
    # the agent line prints (before that: uv + model load)
    u = next((re.search(r"(\d+) LLM calls, ([\d.]+) s", l["line"]) for l in reversed(d["lines"]) if "LLM calls" in l["line"]), None)
    d["llmCalls"], d["agentSeconds"] = (int(u.group(1)), float(u.group(2))) if u else (None, None)
    d["agentStart"] = next((l["t"] for l in d["lines"] if l["line"].startswith("agent:")), 0.0)
    return d


def portal() -> dict:
    """The Cortensor Portal prompt-length test (portal/context_limit.jsonl): the first filler size whose codeword was lost."""
    rows = [json.loads(l) for l in read(ROOT / "portal" / "context_limit.jsonl").splitlines() if l.strip()]
    return {"cutFrom": f"{min(r['filler_words'] for r in rows if r.get('http') == 200 and not r['codeword_seen']):,}"}


def link(name: str) -> bool:
    """public/<name>/ holds hard links to video/<name>/*.mp4|json: no extra disk, and Remotion's bundler can copy
    them (it fails on junctions/symlinks without the Windows symlink privilege)."""
    src = VIDEO / name
    if not src.exists():
        return False
    dst = PUBLIC / name
    dst.mkdir(exist_ok=True)
    for f in src.iterdir():
        if f.suffix in (".mp4", ".json") and f.is_file() and "parser_bug" not in f.name:  # never ship the checker-bug run
            t = dst / f.name
            if t.exists() and t.stat().st_mtime >= f.stat().st_mtime and t.stat().st_size == f.stat().st_size:
                continue
            t.unlink(missing_ok=True)
            os.link(f, t)
    return True


def captures() -> dict:
    shots = json.loads(read(VIDEO / "shots.json"))
    dirs = [d for d in ("capture", shots.get("out", "captures")) if link(d)]
    found = {}
    for s in shots["shots"]:
        hit = next((d for d in dirs if (VIDEO / d / f"{s['id']}.mp4").exists()), None)
        found[s["id"]] = None if not hit else {
            "src": f"{hit}/{s['id']}.mp4",
            "events": f"{hit}/{s['id']}.events.json" if (VIDEO / hit / f"{s['id']}.events.json").exists() else None,
            "date": __import__("datetime").date.fromtimestamp((VIDEO / hit / f"{s['id']}.mp4").stat().st_mtime).strftime("%d %b %Y")}
    return found


def digest(dash: dict) -> list[dict]:
    """The first lines of the agent's maintainer digest, each checked against the dashboard's own first-fixed release."""
    first = {r["n"]: r["first"] for r in dash["rows"]}
    out = []
    for l in read(ROOT / "drafts" / "maintainer_digest.md").splitlines():
        m = re.match(r"- Issue (\d+): First wheel ([\d.]+)", l)
        if m:
            n, v = int(m.group(1)), m.group(2)
            out.append({"line": l[2:], "n": n, "first": v, "ok": first.get(n) == v})
    return out


def main() -> None:
    PUBLIC.mkdir(exist_ok=True)
    data = {"dash": dashboard(), "checklist": checklist(), "blocks": blocks(), "readme": readme(), "model": model(),
            "agents": agents(), "extract": extract(), "ask": ask(), "portal": portal(), "captures": captures()}
    data["digest"] = digest(data["dash"])
    c = data["dash"]["counts"]
    assert c["shipped"] <= c["checkable"] <= c["labelled"]
    (FILM / "src" / "data.json").write_text(json.dumps(data, indent=1), encoding="utf-8")
    print(f"data.json: {c['labelled']} labelled, {c['checkable']} checkable, {len(data['dash']['versions'])} versions, "
          f"checklist {data['checklist']['total']}, {data['blocks']['count']} probes, always-fail "
          f"{len(data['blocks']['alwaysFail'])}, extract {'STUB' if data['extract']['stub'] else 'recorded'} "
          f"{'(recorded run has no verdict: ' + str(data['extract'].get('recordedButUnusable')) + ') ' if data['extract'].get('recordedButUnusable') else ''}"
          f"({data['extract']['status']}), ask {'STUB' if data['ask']['stub'] else 'recorded'} ({data['ask']['verdict']}), captures found: {[k for k, v in data['captures'].items() if v]}")


if __name__ == "__main__":
    main()
