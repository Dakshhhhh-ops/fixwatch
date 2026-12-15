"""#905 brain: fail closed when the closure judge raises.

Bug signal: with a closure judge that raises, ActLoopFinalizationMixin._maybe_close_from_blocked_outcome
returns the blocked action with no closure.verdict marker (the exception is swallowed).
Fixed: the blocked/waiting result is kept and its outputs carry closure.verdict == "unverified".
Source: written from issue text. Covers the blocked-outcome acceptance criterion only; the
success-path (_finalize_success -> act_closure_unverified) needs a full loop outcome and is not checked.
"""
import os
import sys
import traceback

# An unexpected crash must not read as exit 1 (BUG): report it as "could not run".
sys.excepthook = lambda t, v, tb: (traceback.print_exception(t, v, tb), sys.stderr.flush(), os._exit(3))

from types import SimpleNamespace

from openminion.modules.brain.loop.adaptive.finalization import ActLoopFinalizationMixin


def boom(**_):
    raise RuntimeError("judge exploded")


ctx = SimpleNamespace(evaluate_turn_closure=boom, apply_closure_judgment=boom, state=SimpleNamespace())
result, action = ActLoopFinalizationMixin._maybe_close_from_blocked_outcome(
    None, ctx, telemetry_payload={}, message="waiting for user", code="needs_user_input",
    status_detail="blocked", closed_flag="closed", profile_name="default",
)
verdict = (action.outputs or {}).get("closure.verdict")
if result is None and action.status == "blocked" and verdict == "unverified":
    print(f"FIXED: blocked kept, closure.verdict={verdict}")
    sys.exit(0)
if result is None and action.status == "blocked" and verdict is None:
    print("BUG: judge exception swallowed; blocked action has no closure.verdict marker")
    sys.exit(1)
print(f"unexpected result={result!r} status={action.status} verdict={verdict}")
sys.exit(3)
