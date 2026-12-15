"""Extractor agent: issue prose -> a check script that follows the exit-code contract.

The agent writes a script and must run it with the `try_check` tool on the version
the bug was reported against. `try_check` runs untrusted code taken from a public
issue, so it is a dangerous tool behind approval. Fixwatch records every call and
accepts a script only if a recorded run of that exact script exited 1 on the
reported version: the model's own claim of success is never used.
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
import tempfile
from pathlib import Path
from typing import Literal, Optional

from openminion import Agent, ProviderError, tool
from pydantic import BaseModel

from . import runner

ROOT = Path(__file__).resolve().parent.parent
APPROVED = ROOT / ".fixwatch" / "approved.json"
RELEASES = json.loads((ROOT / "releases.json").read_text())
STATUSES = ("NO_RUNNABLE_REPRO", "NEEDS_SECRET", "NEEDS_SERVICE")
FEEDBACK_ROUNDS = 2


class CheckScript(BaseModel):
    issue: int
    status: Literal["READY", "NO_RUNNABLE_REPRO", "NEEDS_SECRET", "NEEDS_SERVICE", "CANNOT_REPRODUCE"]
    reason: str
    code: Optional[str] = None
    attempts: list[dict] = []
    replies: list[str] = []


INSTRUCTIONS = """You turn an OpenMinion GitHub bug report into a standalone Python check script, and you test it.

Contract for the script:
- exit code 1 when the reported bug is present (print "BUG: <what you saw>")
- exit code 0 when the fixed behaviour is observed (print "FIXED: <what you saw>")
- no network, no API keys, no model provider; only the openminion package and the Python stdlib
- it runs in an empty temporary directory, with OPENMINION_HOME pointing there
- short; reuse the reporter's own repro code when they gave one
- end it with exactly this shape:

import sys
# ... setup taken from the reporter's repro ...
bug_present = <True when the Actual behaviour from the issue is observed>
if bug_present:
    print("BUG: <what you saw>")
    sys.exit(1)
print("FIXED: <what you saw>")
sys.exit(0)

You MUST call the try_check tool with your script and the reported version. On that version the bug
is present, so a correct script exits 1. If it exits 0 or crashes, fix the script and call try_check
again (at most 3 calls).

Last line of your reply: DONE when a try_check run exited 1, or one of
REFUSE NO_RUNNABLE_REPRO: <why> / REFUSE NEEDS_SECRET: <why> / REFUSE NEEDS_SERVICE: <why>
when the bug cannot be checked offline. Never invent behaviour the issue does not describe."""


def vkey(v: str) -> tuple:
    return tuple(int(x) for x in v.split("."))


def reported_version(created_at: str) -> str:
    """Latest PyPI release uploaded before the issue was opened."""
    return max((v for v, t in RELEASES.items() if t < created_at[:19]), key=vkey)


def _approved() -> set[str]:
    return set(json.loads(APPROVED.read_text())) if APPROVED.exists() else set()


def make_approval(auto: bool):
    def approve(tool_name: str, args: dict, approval_id: str) -> bool:
        code = str(args.get("code", ""))
        digest = hashlib.sha256(code.encode()).hexdigest()
        if digest in _approved():
            return True
        if not auto:
            print(f"\n--- {tool_name} wants to run this script on openminion=={args.get('version')} ---\n{code}\n---")
            if input("allow once? [y/N] ").strip().lower() != "y":
                return False
        APPROVED.parent.mkdir(exist_ok=True)
        APPROVED.write_text(json.dumps(sorted(_approved() | {digest})))
        return True
    return approve


def make_try_check(log: list[dict]):
    @tool(dangerous=True, description="Run a check script once on an exact openminion version "
                                      "(for example '0.1.18'). Returns exit_code, stdout and stderr.")
    def try_check(code: str, version: str) -> dict:
        if "\n" not in code and "\\n" in code:
            # shortcut: small models sometimes send the script JSON-escaped twice; undo that one case only
            code = code.encode().decode("unicode_escape")
        with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False, encoding="utf-8") as f:
            f.write(code)
        try:
            r = runner.run_once(Path(f.name), version, timeout=90)
        finally:
            Path(f.name).unlink(missing_ok=True)
        log.append({"by": "agent", "version": version, "rc": r.rc, "code": code, "stdout": r.stdout_tail[-300:],
                    "stderr": r.stderr_tail[-300:]})
        return {"exit_code": r.rc, "stdout": r.stdout_tail[-800:], "stderr": r.stderr_tail[-800:]}
    return try_check


def decide(number: int, version: str, log: list[dict], reply: str, replies: list[str] = ()) -> CheckScript:
    """Status comes from recorded tool runs, not from what the model says."""
    proven = [c for c in log if c["version"] == version and c["rc"] == 1 and "BUG:" in c["stdout"]]
    trail = [{k: c.get(k) for k in ("by", "version", "rc", "stdout", "stderr")} for c in log]
    kw = {"attempts": trail, "replies": [r[-400:] for r in replies]}
    if proven:
        return CheckScript(issue=number, status="READY", reason=f"exit 1 on {version}", code=proven[-1]["code"], **kw)
    m = re.search(r"REFUSE (" + "|".join(STATUSES) + r"):\s*(.*)", reply)
    if m:
        return CheckScript(issue=number, status=m.group(1), reason=m.group(2).strip()[:300], **kw)
    if log:
        return CheckScript(issue=number, status="CANNOT_REPRODUCE",
                           reason=f"{len(log)} try_check runs, none exited 1 on {version}", **kw)
    return CheckScript(issue=number, status="NO_RUNNABLE_REPRO",
                       reason=f"agent never ran a check; reply: {reply[-200:]!r}", **kw)


DROP = re.compile(r"cause|fix|patch|proposal|workaround|root|notes?$|related", re.I)


def trim_body(body: str, limit: int = 4000) -> str:
    """Keep what a check needs (summary, repro, expected, actual); drop fix proposals,
    which pull a small model into writing a patch instead of a test."""
    parts = re.split(r"(?m)^(#{1,4} .*)$", body)
    out = [parts[0]]
    for head, text in zip(parts[1::2], parts[2::2]):
        if not DROP.search(head.lstrip("# ")):
            out.append(head + text)
    return "".join(out).strip()[:limit]


CODE_BLOCK = re.compile(r"```(?:python|py)?\s*\n(.*?)```", re.S)


def run_reply_code(reply: str, version: str, log: list[dict], approve, try_check) -> None:
    """The model sometimes writes the fixed script into its reply instead of calling try_check.
    Run the last such script through the same approval gate and recorded tool path, marked by=fixwatch."""
    blocks = [b for b in CODE_BLOCK.findall(reply) if "sys.exit" in b]
    if not blocks or any(c["code"] == blocks[-1] for c in log):
        return
    code = blocks[-1]
    if approve("try_check", {"code": code, "version": version}, "fixwatch-reply"):
        n = len(log)
        try_check(code=code, version=version)
        log[n]["by"] = "fixwatch"


def feedback(last: dict, version: str) -> str:
    if last["rc"] == 1 and "BUG:" not in last["stdout"]:
        return (f"Your check exited 1 on {version} but printed no 'BUG:' line, so it crashed or did not decide. "
                "End the script with the bug_present / BUG: / FIXED: block from your instructions.")
    if last["rc"] == 0:
        return (f"Your check exited 0 (FIXED) on {version}, but the bug is present on {version}. "
                "Compare its output with the issue's Actual section: bug_present tests the wrong thing.")
    return f"Your check crashed with exit code {last['rc']} on {version}."


def extract(issue: dict, auto_approve: bool = False, agent_id: str | None = None) -> CheckScript:
    version = reported_version(issue["createdAt"])
    log: list[dict] = []
    message = (f"Issue #{issue['number']}: {issue['title']}\nReported version: {version}\n\n"
               f"{trim_body(issue['body'])}\n\nDo not propose a fix. Write the check script, then call "
               f"try_check(code=<script>, version='{version}').")
    approve = make_approval(auto_approve)
    reply = ""
    replies: list[str] = []
    try:
        try_check = make_try_check(log)
        with Agent(instructions=INSTRUCTIONS, tools=[try_check], agent_id=agent_id,
                   session_id=f"fixwatch-extract-{issue['number']}") as agent:
            result = agent.run(message, approval_callback=approve, timeout_seconds=1200)
            reply = result.text
            replies.append(reply)
            run_reply_code(reply, version, log, approve, try_check)
            for _ in range(FEEDBACK_ROUNDS):
                if not log or decide(issue["number"], version, log, reply).status == "READY" or "REFUSE" in reply:
                    break
                last = log[-1]
                # A fresh turn, not thread_id=: continuing the thread returns the canned
                # "could not safely update the task conditions" reply on 0.1.27 (see BUILDING_BLOCKS_TESTED.md).
                result = agent.run(
                    message + "\n\nYour previous check was:\n```python\n" + last["code"] + "\n```\n"
                    + feedback(last, version) + f"\nstdout:\n{last['stdout']}\nstderr:\n{last['stderr']}\n"
                    f"Fix the check and call try_check again with version='{version}'.",
                    approval_callback=approve, timeout_seconds=1200)
                reply = result.text
                replies.append(reply)
                run_reply_code(reply, version, log, approve, try_check)
    except ProviderError as e:
        reply = f"provider error: {e.code}"
    return decide(issue["number"], version, log, reply, replies)


if __name__ == "__main__":
    issues = {i["number"]: i for i in json.loads((ROOT / "data" / "issues.json").read_text(encoding="utf-8"))}
    out = extract(issues[int(sys.argv[1])], auto_approve="--auto-approve" in sys.argv)
    print(out.model_dump_json(indent=2))
