"""#913 runtime: persist audit events and record kill-switch interventions.

Bug signal: the production APIRuntime has no durable_audit_log (none, or InMemoryAuditLog),
so an intervention_issued AuditEvent is gone after a restart.
Fixed: an event appended to runtime #1's audit log is read back by trace from a fresh runtime #2.
Source: written from issue text. Checks persistence only; the kill switch writing the event is not checked.
"""
import os
import sys
import traceback

# An unexpected crash must not read as exit 1 (BUG): report it as "could not run".
sys.excepthook = lambda t, v, tb: (traceback.print_exception(t, v, tb), sys.stderr.flush(), os._exit(3))

import subprocess
from datetime import datetime, timezone
from pathlib import Path

from openminion.modules.runtime.audit import AuditEvent, InMemoryAuditLog

subprocess.run([sys.executable, "-m", "openminion", "config", "init", "--provider", "echo"],
               capture_output=True, text=True, timeout=120)
cfg = Path(".openminion/agents.json")
if not cfg.exists():
    print("config init failed")
    sys.exit(3)

from openminion.api.runtime import APIRuntime


def open_log():
    rt = APIRuntime.from_config_path(str(cfg.resolve()))
    return rt, getattr(rt, "durable_audit_log", None)


rt1, log1 = open_log()
try:
    if log1 is None or isinstance(log1, InMemoryAuditLog):
        print(f"BUG: runtime audit log is {type(log1).__name__} (not durable)")
        sys.exit(1)
    log1.append(AuditEvent(kind="intervention_issued", actor_ref="operator", target_ref="session:s-913",
                           timestamp=datetime.now(timezone.utc), trace_id="trace-913", session_id="s-913",
                           policy_ref="kill_switch", artifact_refs=(), redaction_mode="none", immutable=True))
finally:
    rt1.close()

rt2, log2 = open_log()
try:
    found = [e for _, e in log2.iter_records() if e.trace_id == "trace-913"]
finally:
    rt2.close()
if found and found[0].kind == "intervention_issued":
    print(f"FIXED: {type(log2).__name__} read back intervention_issued for trace-913 after restart")
    sys.exit(0)
print(f"BUG: event not read back after restart via {type(log2).__name__}")
sys.exit(1)
