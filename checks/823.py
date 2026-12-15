"""#823 SSM transport can leave dispatched attempts unfinished or mark failed/missing-code invocations succeeded.

Bug signal: SsmTransport.run raises uncaught TypeError/KeyError on malformed invocations, or reports
rc=0 for Success-without-ResponseCode / Failed-with-ResponseCode-0, or turns None stdout into "None".
Fixed: none of those (raising ValueError/RuntimeError/OSError, which OpsService catches, counts as fixed).
Source: reporter's snippet adapted, fake boto client, no network.
"""
import sys

from openminion.modules.runtime.credentials import resolve_credential_ref
from openminion.tools.ops.contracts import OpsConfig
from openminion.tools.ops.transports import SsmTransport

cred = resolve_credential_ref(
    "ops-test", scope_kind="tool_family", scope_id="ops", env_name="OPENMINION_OPS_TEST"
)
target = OpsConfig.model_validate(
    {"targets": [{
        "target_id": "node", "kind": "ssm", "credential_ref": cred,
        "account_id": "123456789012", "region": "us-west-2",
        "managed_node_id": "mi-123", "document_name": "AWS-RunShellScript",
    }]}
).targets[0]

bugs = []
for label, invocation in [
    ("success_no_rc", {"Status": "Success", "StandardOutputContent": None, "StandardErrorContent": None}),
    ("cancelled_none_rc", {"Status": "Cancelled", "ResponseCode": None}),
    ("failed_rc0", {"Status": "Failed", "StatusDetails": "Failed", "ResponseCode": 0, "StandardOutputContent": "step output"}),
    ("missing_status", {}),
]:
    class Client:
        def send_command(self, **kwargs):
            return {"Command": {"CommandId": "cmd-1"}}

        def get_command_invocation(self, **kwargs):
            return invocation

        def cancel_command(self, **kwargs):
            pass

    try:
        res = SsmTransport(lambda _r: "prof", client_factory=lambda _t, _p: Client(),
                           sleep=lambda _s: None).run(target, ("true",), timeout_seconds=1)
    except (TypeError, KeyError) as exc:
        bugs.append(f"{label} raised {type(exc).__name__}")
        continue
    except (ValueError, RuntimeError, OSError):
        continue  # bounded failure OpsService handles
    if res.stdout == "None":
        bugs.append(f"{label} stdout='None'")
    if label in ("success_no_rc", "failed_rc0") and res.return_code == 0 and not res.cancelled and not res.timed_out:
        bugs.append(f"{label} rc=0")

if bugs:
    print("BUG: " + "; ".join(bugs))
    sys.exit(1)
print("FIXED: malformed/contradictory SSM invocations handled without crash or invented rc=0")
sys.exit(0)
