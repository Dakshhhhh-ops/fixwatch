"""#790 tools: the prompt truncates every tool output string at a fixed 1200 chars, and agent_loop_tool_result_max_chars does not govern it.

Bug signal: action_result_to_tool_message takes no limit and nothing under modules/brain reads
runtime.agent_loop_tool_result_max_chars, so a 360k stdout is cut at the fixed constant whatever
the knob says. Fixed: the converter accepts a limit or the brain loop reads the knob.
The line also reports whether the original length now reaches the message (the issue's second
point), but that alone does not count as fixed.
Source: written from issue text. The knob check is a static scan (the real call path needs a
running loop), so confidence is medium.
"""
import os
import sys
import traceback

# An unexpected crash must not read as exit 1 (BUG): report it as "could not run".
sys.excepthook = lambda t, v, tb: (traceback.print_exception(t, v, tb), sys.stderr.flush(), os._exit(3))

import inspect
import json
from pathlib import Path

import openminion
from openminion.modules.brain.loop.tools import messages
from openminion.modules.brain.constants import TOOL_MESSAGE_STRING_LIMIT

ActionResult = messages.ActionResult

stdout = "\n".join(f"line {i:05d} " + "x" * 48 for i in range(6000))
result = ActionResult(command_id="cmd-1", status="success", summary="ok", outputs={"stdout": stdout})
msg = messages.action_result_to_tool_message("call-1", "exec.run", result)
kept = len(json.loads(msg.content)["outputs"]["stdout"])
total_reported = str(len(stdout)) in msg.content

params = set(inspect.signature(messages.action_result_to_tool_message).parameters)
takes_limit = bool(params & {"limit", "max_chars", "string_limit", "tool_result_max_chars"})
brain = Path(openminion.__file__).parent / "modules" / "brain"
reads_knob = any("agent_loop_tool_result_max_chars" in p.read_text(encoding="utf-8", errors="replace")
                 for p in brain.rglob("*.py"))

facts = f"limit={TOOL_MESSAGE_STRING_LIMIT} kept={kept}/{len(stdout)} original_len_in_message={total_reported}"
if not takes_limit and not reads_knob:
    print(f"BUG: knob not wired to the prompt converter; {facts}")
    sys.exit(1)
print(f"FIXED: takes_limit={takes_limit} brain_reads_knob={reads_knob}; {facts}")
sys.exit(0)
