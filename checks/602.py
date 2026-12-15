"""#602 brain: truncated or safety-filtered provider responses are reported as a normal stop.

Bug signal: a provider answer with finish_reason "length" / "content_filter" comes back from
Agent.run with turn metadata finish_reason="stop" (indistinguishable from a finished answer).
Fixed: the turn metadata carries a non-"stop" finish reason (or termination reason) for both.
Source: written from issue text. No provider/network: the built-in echo provider is patched
in-process to report the truncated finish reason (the reporter used a local OpenAI-compatible stub).
"""
import sys
import traceback


def _crash(t, v, tb):  # crash = could not run (exit 3), never a false BUG
    traceback.print_exception(t, v, tb)
    sys.stdout.flush()
    sys.stderr.flush()
    import os as _os
    _os._exit(3)


sys.excepthook = _crash

import subprocess

init = subprocess.run([sys.executable, "-m", "openminion", "config", "init", "--provider", "echo"],
                      capture_output=True, text=True)
if init.returncode != 0:
    print(f"config init failed: {init.stderr[-300:]}")
    sys.exit(3)

from openminion import Agent
from openminion.modules.llm.providers.echo import adapter as echo

_orig = echo.EchoProvider.complete
provider_reason = {"value": "length"}


def scripted_complete(self, request, config):
    resp = _orig(self, request, config)
    return resp.model_copy(update={"finish_reason": provider_reason["value"],
                                   "output_text": "partial answer that got cut off"})


echo.EchoProvider.complete = scripted_complete

seen = {}
for reason in ("length", "content_filter"):
    provider_reason["value"] = reason
    with Agent(session_id=f"s-{reason}") as agent:
        res = agent.run("hello", timeout_seconds=60)
    md = dict(res.metadata or {})
    seen[reason] = (res.run_state, md.get("finish_reason"), md.get("tool_loop_termination_reason"))

if any(fr is None for _, fr, _ in seen.values()):
    print(f"unexpected: no finish_reason in metadata {seen}")
    sys.exit(2)
if any(fr == "stop" and term in (None, "model_final") for _, fr, term in seen.values()):
    print(f"BUG: (run_state, finish_reason, termination) = {seen}")
    sys.exit(1)
print(f"FIXED: (run_state, finish_reason, termination) = {seen}")
sys.exit(0)
