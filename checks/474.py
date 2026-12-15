"""#474 @tool handler crashes with TypeError for functions with positional-only parameters.

Bug signal: add.tool_decl.handler({"a": 2, "b": 3}) raises TypeError about positional-only
arguments passed as keywords. Fixed: handler returns 5 (or @tool rejects positional-only params
at decoration time with a clear error).
Source: reporter's snippet adapted.
"""
import sys

from openminion import tool


def add(a: int, b: int, /) -> int:
    return a + b


try:
    decorated = tool(add)
except (TypeError, ValueError) as exc:
    if "positional" in str(exc).lower():
        print(f"FIXED: @tool rejects positional-only params at decoration: {exc}")
        sys.exit(0)
    raise

try:
    out = decorated.tool_decl.handler({"a": 2, "b": 3})
except TypeError as exc:
    if "positional-only" in str(exc):
        print(f"BUG: handler raised TypeError: {exc}")
        sys.exit(1)
    raise

if out == 5 or "5" == str(out).strip() or (isinstance(out, dict) and 5 in out.values()):
    print(f"FIXED: handler returned {out!r}")
    sys.exit(0)
print(f"unexpected handler result {out!r}")
sys.exit(2)
