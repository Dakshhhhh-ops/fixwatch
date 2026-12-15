"""#490 utility.calculate_expression raises raw Python exceptions for negative powers and complex results.

Bug signal: _h_calculate_expression('0 ** -1' / '(-1) ** 0.5') raises a raw ZeroDivisionError/TypeError
instead of ToolRuntimeError('INVALID_ARGUMENT'). Fixed: both raise ToolRuntimeError INVALID_ARGUMENT.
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

from openminion.modules.tool.errors import ToolRuntimeError
from openminion.tools.utility.plugin import _h_calculate_expression

seen = {}
for expr in ("0 ** -1", "(-1) ** 0.5"):
    try:
        out = _h_calculate_expression({"expression": expr}, ctx=None)
        seen[expr] = f"returned {out!r}"
    except ToolRuntimeError as exc:
        seen[expr] = f"ToolRuntimeError({getattr(exc, 'code', '?')})"
    except Exception as exc:
        seen[expr] = f"raw {type(exc).__name__}"

if any(v.startswith("raw") for v in seen.values()):
    print(f"BUG: {seen}")
    sys.exit(1)
if all("INVALID_ARGUMENT" in v for v in seen.values()):
    print(f"FIXED: {seen}")
    sys.exit(0)
print(f"unexpected: {seen}")
sys.exit(2)
