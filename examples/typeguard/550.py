"""typeguard#550: a method without positional parameters crashes the protocol check with IndexError."""
import sys
from typing import Protocol

from typeguard import TypeCheckError, check_type


class Greeter(Protocol):
    def greet(self, name: str) -> str: ...


class Wrong:
    def greet() -> str:
        return "hi"


try:
    check_type(Wrong(), Greeter)
except IndexError as e:
    print(f"BUG: IndexError: {e}")
    sys.exit(1)
except TypeCheckError as e:
    print("FIXED: TypeCheckError")
    sys.exit(0)
print("the check passed without an error")
sys.exit(3)
