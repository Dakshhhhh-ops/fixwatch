"""#612 tools: async @tool handlers are never awaited; the tool result is a coroutine object.

Bug signal: executing an async @tool via execute_tool_spec_call returns a result whose
content/data holds a "<coroutine object ...>" instead of 5. Fixed: result carries 5, or @tool
rejects async handlers at decoration/registration time.
Source: reporter's snippet adapted (keyword params instead of positional-only, so the check
does not depend on #474).
"""
import sys
import warnings

warnings.simplefilter("ignore", RuntimeWarning)

from openminion.modules.tool.base import ToolExecutionContext
from openminion.modules.tool.framework import ToolFamilySpec, derive_tool_specs
from openminion.modules.tool.registry import ToolRegistry
from openminion.modules.tool.runtime.registry_toolspec import execute_tool_spec_call
from openminion.tools import tool


async def add(a: int, b: int) -> int:
    return a + b


try:
    add = tool(name="verify.add_async", idempotent=True)(add)
    registry = ToolRegistry()
    for spec in derive_tool_specs(ToolFamilySpec(module_id="verify", tools=(add.tool_decl,))):
        registry.add(spec)
except (TypeError, ValueError) as exc:
    msg = str(exc).lower()
    if "async" in msg or "coroutine" in msg:
        print(f"FIXED: async handler rejected at registration: {exc}")
        sys.exit(0)
    raise

result = execute_tool_spec_call(
    tool=registry.get("verify.add_async"),
    arguments={"a": 2, "b": 3},
    context=ToolExecutionContext(channel="console", target="cli-user", metadata={}),
)
blob = f"{result.content} {result.data}"
if "coroutine" in blob:
    print(f"BUG: ok={result.ok} content={str(result.content)[:80]}")
    sys.exit(1)
if result.ok and "5" in blob:
    print(f"FIXED: ok={result.ok} content={str(result.content)[:80]}")
    sys.exit(0)
if not result.ok and ("async" in blob.lower() or "coroutine" in blob.lower()):
    print(f"FIXED: async handler rejected at execution: {blob[:80]}")
    sys.exit(0)
print(f"unexpected result ok={result.ok} {blob[:120]}")
sys.exit(2)
