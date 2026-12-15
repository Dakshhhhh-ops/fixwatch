"""#910 approvals: persist pending approval requests and add a restart-safe pending list.

Feature check. Bug (absent): the API has no GET /v1/approvals/pending reader (list_pending_approvals).
Fixed: with an approval.requested session event stored (no live handle, as after a restart),
list_pending_approvals lists it, and after a matching approval.resolved it does not.
Source: written from issue text (event payloads from the issue's contract). Does not check that
the live TurnHandle writes those events.
"""
import os
import sys
import traceback

# An unexpected crash must not read as exit 1 (BUG): report it as "could not run".
sys.excepthook = lambda t, v, tb: (traceback.print_exception(t, v, tb), sys.stderr.flush(), os._exit(3))

import subprocess
from datetime import datetime, timedelta, timezone
from pathlib import Path

try:
    from openminion.api.queries.sessions import list_pending_approvals
except ImportError as exc:
    print(f"BUG: no pending-approval reader ({exc})")
    sys.exit(1)

subprocess.run([sys.executable, "-m", "openminion", "config", "init", "--provider", "echo"],
               capture_output=True, text=True, timeout=120)
cfg = Path(".openminion/agents.json")
if not cfg.exists():
    print("config init failed")
    sys.exit(3)

from openminion.api.runtime import APIRuntime

runtime = APIRuntime.from_config_path(str(cfg.resolve()))
try:
    session = runtime.sessions.resolve_session(agent_id="main", channel="console", target="cli-user")
    sid = session.id
    now = datetime.now(timezone.utc)
    base = {"approval_id": "apr-910", "session_id": sid, "trace_id": "trace-910", "agent_id": "main",
            "tool_name": "file.write", "consent_preview": "Write notes.txt"}
    runtime.sessions.append_event(
        session_id=sid, event_type="approval.requested", canonical_event_id="approval:apr-910:requested",
        payload={**base, "phase": "requested", "requested_at": now.isoformat(),
                 "expires_at": (now + timedelta(hours=1)).isoformat()})
    before = list_pending_approvals(None, session_id=sid, runtime=runtime)
    runtime.sessions.append_event(
        session_id=sid, event_type="approval.resolved", canonical_event_id="approval:apr-910:resolved",
        payload={**base, "phase": "resolved", "decision": "deny", "outcome": "denied",
                 "resolved_at": now.isoformat(), "live": False})
    after = list_pending_approvals(None, session_id=sid, runtime=runtime)
finally:
    runtime.close()


def ids(payload):
    return [str(a.get("approval_id")) for a in payload.get("approvals", [])]


if ids(before) == ["apr-910"] and ids(after) == []:
    print(f"FIXED: pending before resolve={ids(before)}, after={ids(after)}")
    sys.exit(0)
print(f"BUG: pending list wrong: before={ids(before)} after={ids(after)}")
sys.exit(1)
