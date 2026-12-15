"""#745 README Agent + @tool snippet stops at a policy confirmation: its bare lookup_order is the #464 pattern.

Bug signal: the README shipped in the wheel's METADATA declares `@tool` with no options right
above `def lookup_order`. Fixed: the snippet declares the tool's risk (e.g.
`@tool(min_scope="READ_ONLY", idempotent=True)`).
Source: written from issue text (cause 1; the README is the package long_description).
"""
import re
import sys
from importlib.metadata import metadata

readme = metadata("openminion").get_payload() or ""
m = re.search(r"^(@tool[^\n]*)\n\s*def lookup_order\b", readme, re.M)
if not m:
    print("README has no lookup_order snippet on this version")
    sys.exit(2)
deco = m.group(1).strip()
if deco == "@tool" or deco == "@tool()":
    print(f"BUG: README lookup_order is declared with bare {deco!r}")
    sys.exit(1)
if "min_scope" in deco:
    print(f"FIXED: README lookup_order declared {deco!r}")
    sys.exit(0)
print(f"unexpected decorator {deco!r}")
sys.exit(2)
