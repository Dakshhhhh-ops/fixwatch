"""Extractor agent: issue prose -> a check script that follows the exit-code contract.

The agent writes the script, then must prove it with the `try_check` tool on the
version the bug was reported against (exit 1 there). `try_check` runs untrusted
code taken from a public issue, so it is a dangerous tool behind approval.
"""
from __future__ import annotations

import hashlib
import json
import sys
import tempfile
from pathlib import Path
from typing import Literal, Optional

from openminion import Agent, AgentOutputValidationError, ProviderError, tool
from pydantic import BaseModel

from . import runner

ROOT = Path(__file__).resolve().parent.parent
APPROVED = ROOT / ".fixwatch" / "approved.json"
RELEASES = json.loads((ROOT / "releases.json").read_text())


class CheckScript(BaseModel):
    issue: int
    status: Literal["READY", "NO_RUNNABLE_REPRO", "NEEDS_SECRET", "NEEDS_SERVICE", "CANNOT_REPRODUCE"]
    reason: str
    code: Optional[str] = None


INSTRUCTIONS = """You turn an OpenMinion GitHub bug report into a standalone Python check script.

Contract for the script:
- exit code 1 when the reported bug is present (print "BUG: <what you saw>")
- exit code 0 when the fixed behaviour is observed (print "FIXED: <what you saw>")
- it must not need network, API keys or a model provider; use only the openminion package and the stdlib
- it runs in an empty temporary directory, with OPENMINION_HOME pointing there
- keep it short; reuse the reporter's own repro code when they gave one

Steps:
1. Write the script.
2. Call try_check with the script and the reported version given in the message. It must exit 1 there.
3. If it crashed (exit code other than 0 or 1) or exited 0, fix the script and try again, at most 3 times.
4. Reply with ONLY a JSON object: {"issue": N, "status": "READY", "reason": "...", "code": "<final script>"}.
   If the bug cannot be checked offline, reply with status NO_RUNNABLE_REPRO, NEEDS_SECRET or NEEDS_SERVICE and no code.
   If your script never exits 1 on the reported version, use CANNOT_REPRODUCE.
Never invent behaviour the issue does not describe."""


def reported_version(created_at: str) -> str:
    """Latest PyPI release uploaded before the issue was opened."""
    before = [v for v, t in RELEASES.items() if t < created_at[:19]]
    return max(before, key=runner_key)


def runner_key(v: str) -> tuple:
    return tuple(int(x) for x in v.split("."))


def _approved() -> set[str]:
    return set(json.loads(APPROVED.read_text())) if APPROVED.exists() else set()


def make_approval(auto: bool):
    def approve(tool_name: str, args: dict, approval_id: str) -> bool:
        code = str(args.get("code", ""))
        digest = hashlib.sha256(code.encode()).hexdigest()
        if digest in _approved():
            return True
        if auto:
            ok = True
        else:
            print(f"\n--- {tool_name} wants to run this script on openminion=={args.get('version')} ---\n{code}\n---")
            ok = input("allow once? [y/N] ").strip().lower() == "y"
        if ok:
            APPROVED.parent.mkdir(exist_ok=True)
            APPROVED.write_text(json.dumps(sorted(_approved() | {digest})))
        return ok
    return approve


@tool(dangerous=True, description="Run a check script once on an exact openminion version. Returns exit code and output tails.")
def try_check(code: str, version: str) -> dict:
    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False, encoding="utf-8") as f:
        f.write(code)
    r = runner.run_once(Path(f.name), version, timeout=90)
    Path(f.name).unlink(missing_ok=True)
    return {"exit_code": r.rc, "stdout": r.stdout_tail[-800:], "stderr": r.stderr_tail[-800:]}


def extract(issue: dict, auto_approve: bool = False, agent_id: str | None = None) -> CheckScript:
    version = reported_version(issue["createdAt"])
    message = (f"Issue #{issue['number']}: {issue['title']}\n"
               f"Reported version: {version}\n\n{issue['body'][:6000]}")
    with Agent(instructions=INSTRUCTIONS, tools=[try_check], output_type=CheckScript,
               agent_id=agent_id, session_id=f"fixwatch-extract-{issue['number']}") as agent:
        try:
            result = agent.run(message, approval_callback=make_approval(auto_approve), timeout_seconds=900)
        except AgentOutputValidationError as e:
            return CheckScript(issue=issue["number"], status="NO_RUNNABLE_REPRO",
                               reason=f"agent output did not validate: {e.raw_text[:200]!r}")
        except ProviderError as e:
            return CheckScript(issue=issue["number"], status="NO_RUNNABLE_REPRO", reason=f"provider error: {e.code}")
    return result.output


if __name__ == "__main__":
    issues = {i["number"]: i for i in json.loads((ROOT / "data" / "issues.json").read_text(encoding="utf-8"))}
    out = extract(issues[int(sys.argv[1])], auto_approve="--auto-approve" in sys.argv)
    print(out.model_dump_json(indent=2))
