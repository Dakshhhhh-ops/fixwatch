"""cachetools#451: a @cachedmethod refuses a keyword argument that is named self."""
import sys

from cachetools import cachedmethod


class Example:
    def __init__(self):
        self.cache = {}

    @cachedmethod(lambda obj: obj.cache)
    def value(obj, *, self):
        return self


try:
    got = Example().value(self=3)
except TypeError as e:
    print(f"BUG: TypeError: {e}")
    sys.exit(1)
if got != 3:
    sys.exit(f"unexpected value: {got!r}")
print("FIXED: the method returned 3")
