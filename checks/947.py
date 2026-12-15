"""#947 sessions continue: add --last for the most recent active session.

Feature check. Bug (absent): `sessions continue --last` is rejected by the parser / not in --help.
Fixed: --last is accepted and `--last` together with a source session is a usage error (no traceback).
Source: written from issue text. Does not check which session --last picks.
"""
import os
import sys
import traceback

# An unexpected crash must not read as exit 1 (BUG): report it as "could not run".
sys.excepthook = lambda t, v, tb: (traceback.print_exception(t, v, tb), sys.stderr.flush(), os._exit(3))

import subprocess

om = [sys.executable, "-m", "openminion", "sessions", "continue"]
h = subprocess.run(om + ["--help"], capture_output=True, text=True, timeout=60, stdin=subprocess.DEVNULL)
if h.returncode != 0:
    print(f"could not read help rc={h.returncode} {h.stderr[-200:]}")
    sys.exit(3)
if "--last" not in h.stdout:
    print("BUG: `sessions continue --help` has no --last")
    sys.exit(1)
both = subprocess.run(om + ["src-1", "--last", "--agent", "main", "--dry-run"], capture_output=True, text=True,
                      timeout=90, stdin=subprocess.DEVNULL)
if both.returncode != 0 and "Traceback" not in both.stderr and "--last" in both.stderr:
    print(f"FIXED: --last in help; source+--last rejected rc={both.returncode}: {both.stderr.strip().splitlines()[-1][:120]}")
    sys.exit(0)
print(f"BUG: --last listed but source+--last not a usage error: rc={both.returncode} {both.stderr[-160:]}")
sys.exit(1)
