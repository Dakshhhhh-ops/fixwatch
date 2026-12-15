"""#784 freshness: a verb-plus-tool-noun message skips classification and proceeds with the neutral contract.

Bug signal: the direct-tool matcher returns a tool name for ordinary prose like
"run time estimates for the crawl" / "call time on this project" (classifier skipped).
Fixed: both return None while the explicit "tool time now" form still returns "time".
Source: written from issue text (the issue's measured table, real matcher).
"""
import os
import sys
import traceback

# An unexpected crash must not read as exit 1 (BUG): report it as "could not run".
sys.excepthook = lambda t, v, tb: (traceback.print_exception(t, v, tb), sys.stderr.flush(), os._exit(3))


from openminion.modules.brain.bootstrap.freshness_classify import _direct_tool_request_name as match

if match("tool time now") != "time":
    print(f"control failed: 'tool time now' -> {match('tool time now')!r}")
    sys.exit(3)
false_pos = {m: match(m) for m in ("run time estimates for the crawl", "call time on this project")}
if any(v is not None for v in false_pos.values()):
    print(f"BUG: prose skips classification: {false_pos}")
    sys.exit(1)
print(f"FIXED: {false_pos}")
sys.exit(0)
