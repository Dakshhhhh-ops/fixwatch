"""#891 cli: add a compact session timeline and /timeline slash.

Feature check. Bug (absent): `openminion sessions timeline <id>` is not a command.
Fixed: it parses (with --limit/--json and the `session` alias), and on an echo config an unknown
session gives a clear "unknown session" message instead of a crash. The /timeline slash is not checked.
Source: written from issue text.
"""
import os
import sys
import traceback

# An unexpected crash must not read as exit 1 (BUG): report it as "could not run".
sys.excepthook = lambda t, v, tb: (traceback.print_exception(t, v, tb), sys.stderr.flush(), os._exit(3))

import subprocess

om = [sys.executable, "-m", "openminion"]
help_ = subprocess.run(om + ["sessions", "timeline", "--help"], capture_output=True, text=True, encoding="utf-8", errors="replace",
                       timeout=60, stdin=subprocess.DEVNULL)
if help_.returncode != 0:
    print(f"BUG: `sessions timeline` not a command: {help_.stderr.strip().splitlines()[-1][:140]}")
    sys.exit(1)
alias = subprocess.run(om + ["session", "timeline", "--help"], capture_output=True, text=True, encoding="utf-8", errors="replace",
                       timeout=60, stdin=subprocess.DEVNULL)
flags = all(f in help_.stdout for f in ("--limit", "--json"))

subprocess.run(om + ["config", "init", "--provider", "echo"], capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=120)
run = subprocess.run(om + ["sessions", "timeline", "no-such-session", "--json"], capture_output=True,
                     text=True, encoding="utf-8", errors="replace", timeout=90, stdin=subprocess.DEVNULL)
unknown_ok = "unknown session" in (run.stdout + run.stderr).lower() and "Traceback" not in run.stderr
if alias.returncode == 0 and flags and unknown_ok:
    print(f"FIXED: sessions/session timeline parse, --limit/--json present, unknown session rc={run.returncode}")
    sys.exit(0)
print(f"BUG: partial: alias rc={alias.returncode} flags={flags} unknown_ok={unknown_ok} {run.stderr[-120:]}")
sys.exit(1)
