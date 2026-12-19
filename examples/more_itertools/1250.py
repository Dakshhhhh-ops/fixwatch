"""more-itertools#1250: value_chain swallows a TypeError raised while an argument is being read."""
import sys

from more_itertools import value_chain

try:
    got = list(value_chain(map(len, ["ab", "cde", 5])))
except TypeError as e:
    print(f"FIXED: TypeError: {e}")
    sys.exit(0)
print(f"BUG: no error, got {len(got)} items, the last one a {type(got[-1]).__name__} object")
sys.exit(1)
