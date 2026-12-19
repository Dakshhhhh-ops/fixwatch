"""Python-Markdown#1590: an MS Office conditional comment cuts off the rest of a table."""
import sys

import markdown

got = markdown.markdown("\n<table>\n<!--[if mso]>-->\n<td>keep</td>\n<!--<![endif]-->\n<td>also keep</td>\n</table>\n")
if "also keep" not in got:
    print(f"BUG: text lost: {got!r}")
    sys.exit(1)
print("FIXED: the whole table is there")
