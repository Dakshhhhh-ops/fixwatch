"""Agent checks vs hand-written golden checks: AGREEMENT.md."""
from __future__ import annotations

from collections import Counter

from .verdict import vkey


def status(n: int, results: dict[int, dict], skips: dict[int, dict], ran: str) -> str | None:
    """What one source did with issue n: its check ran (`ran`), a typed skip/refusal status, or None."""
    if n in results:
        return ran
    return skips[n]["status"] if n in skips else None


def compare(agent: dict[int, dict], golden: dict[int, dict], refusals: dict[int, dict],
            skips: dict[int, dict], usage: list[dict]) -> dict:
    both = sorted(set(agent) & set(golden))
    v = lambda r: r["verdict"]["verdict"]
    f = lambda r: r["verdict"].get("first_fixed_in")
    tried = sorted((set(agent) | set(refusals)) & (set(golden) | set(skips)))
    confusion = Counter((status(n, agent, refusals, "CHECK_RAN"), status(n, golden, skips, "CHECK_RAN")) for n in tried)
    total: dict = {}
    for u in usage:
        for k, x in u.items():
            total[k] = total.get(k, 0) + x
    return {
        "compared": len(both),
        "agree": sum(v(agent[n]) == v(golden[n]) for n in both),
        "fixed_in_agree": sum(f(agent[n]) == f(golden[n]) for n in both),
        "disagree": [(n, agent[n], golden[n]) for n in both if (v(agent[n]), f(agent[n])) != (v(golden[n]), f(golden[n]))],
        "confusion": confusion,
        "usage": total,
        "extractions": len(usage),
    }


def _row(rec: dict, versions: list[str]) -> str:
    return " | ".join(rec["outcome"].get(x, "") for x in versions)


def render(s: dict) -> str:
    pct = lambda k: f"{s[k]}/{s['compared']}" + (f" ({100 * s[k] / s['compared']:.0f}%)" if s["compared"] else "")
    lines = ["# Agent vs golden agreement", "",
             f"Issues with both an agent and a golden matrix result: **{s['compared']}**.", "",
             f"- Exact verdict agreement: **{pct('agree')}**",
             f"- `first_fixed_in` agreement: **{pct('fixed_in_agree')}**", ""]
    lines += ["## Disagreements", ""]
    if not s["disagree"]:
        lines += ["None.", ""]
    for n, a, g in s["disagree"]:
        versions = sorted(set(a["outcome"]) | set(g["outcome"]), key=vkey)
        lines += [f"### #{n}: agent {a['verdict']['verdict']} ({a['verdict'].get('first_fixed_in')}) vs "
                  f"golden {g['verdict']['verdict']} ({g['verdict'].get('first_fixed_in')})", "",
                  "| source | " + " | ".join(versions) + " |", "|---" * (len(versions) + 1) + "|",
                  f"| agent | {_row(a, versions)} |", f"| golden | {_row(g, versions)} |", ""]
    agent_states = sorted({a for a, _ in s["confusion"]}, key=str)
    golden_states = sorted({g for _, g in s["confusion"]}, key=str)
    lines += ["## What each side did (agent rows, golden columns)", "",
              "`CHECK_RAN` = a check exists and ran in the matrix; other values are typed refusals or skips.", "",
              "| agent \\ golden | " + " | ".join(map(str, golden_states)) + " |",
              "|---" * (len(golden_states) + 1) + "|"]
    lines += [f"| {a} | " + " | ".join(str(s["confusion"].get((a, g), "")) for g in golden_states) + " |"
              for a in agent_states]
    u = s["usage"]
    lines += ["", "## Extractor usage (local model)", "",
              f"{s['extractions']} extractions: {u.get('llm_calls', 0)} LLM calls, {u.get('input_tokens', 0)} input + "
              f"{u.get('output_tokens', 0)} output tokens, {u.get('tool_calls', 0)} tool calls "
              f"({u.get('tool_errors', 0)} errors), {u.get('read_fix_calls', 0)} read_fix calls, "
              f"{u.get('duration_ms', 0) / 60000:.1f} model-minutes.", ""]
    return "\n".join(lines)
