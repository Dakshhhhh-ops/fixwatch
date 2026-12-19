"""packaging#1500: Requirement() refuses === followed by another specifier that contains a space."""
import sys

from packaging.requirements import InvalidRequirement, Requirement

try:
    got = Requirement("x===0,>= 0")
except InvalidRequirement as e:
    print(f"BUG: InvalidRequirement: {str(e).splitlines()[0]}")
    sys.exit(1)
print(f"FIXED: {got}")
