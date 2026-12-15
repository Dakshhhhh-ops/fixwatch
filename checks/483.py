"""#483 segments_to_messages emits 'memory' and 'self_awareness' system segments after the user turn_input.

Bug signal: segments_to_messages over static_prefix/self_awareness/memory/turn_input renders the
memory and self_awareness system messages after the user turn_input. Fixed: both come before it.
Source: written from issue text.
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

from openminion.modules.context.schemas import ContextSegment
from openminion.modules.context.segment.messages import segments_to_messages

segments = [
    ContextSegment(id="sp", bucket="static_prefix", role="system", content="static", token_estimate=1),
    ContextSegment(id="sa", bucket="self_awareness", role="system", content="self", token_estimate=1),
    ContextSegment(id="mem", bucket="memory", role="system", content="mem", token_estimate=1),
    ContextSegment(id="ti", bucket="turn_input", role="user", content="hello", token_estimate=1),
]
order = [m.meta.get("block_kind") for m in segments_to_messages(segments)]
if "turn_input" not in order or not {"memory", "self_awareness"} <= set(order):
    print(f"unexpected order: {order}")
    sys.exit(2)
ti = order.index("turn_input")
if order.index("memory") > ti or order.index("self_awareness") > ti:
    print(f"BUG: order={order}")
    sys.exit(1)
print(f"FIXED: order={order}")
sys.exit(0)
