"""pyparsing#618: a Word with a results name after another one fails to parse."""
import string
import sys

from pyparsing import Group, ParseException, Suppress, Word

name = Word(string.ascii_letters + "_", string.ascii_letters + string.digits + "_").setResultsName("identifier")
unit = Word(string.ascii_letters + string.digits + "*/.- ").setResultsName("unit")
try:
    got = Group(name + Suppress(":") + unit).parseString("speed : meter/second")[0].asDict()
except (ParseException, AttributeError) as e:
    print(f"BUG: {type(e).__name__}: {e}")
    sys.exit(1)
if got != {"identifier": "speed", "unit": "meter/second"}:
    print(f"BUG: {got}")
    sys.exit(1)
print(f"FIXED: {got}")
