"""#678 destructive-action approval gate is unwired dead code and hardcodes a vendor model.

Bug signal: modules.brain.runtime.approval exists, ActionApprovalConfig().model_name defaults to
the vendor id "claude-haiku-3.5", and no openminion module outside the approval package
references gate_destructive_action / LLMActionApprovalVerifier.
Fixed: the gate is removed, or it is wired into production code with no hardcoded vendor model.
Source: written from issue text (static probe of the installed package, as the reporter did).
"""
import importlib
import sys
from pathlib import Path

import openminion

try:
    approval = importlib.import_module("openminion.modules.brain.runtime.approval")
except ImportError as exc:
    print(f"FIXED: approval gate package removed ({exc})")
    sys.exit(0)

cfg_cls = getattr(approval, "ActionApprovalConfig", None)
model = getattr(cfg_cls(), "model_name", None) if cfg_cls else None
hardcoded = isinstance(model, str) and "claude" in model.lower()

root = Path(openminion.__file__).parent
pkg = Path(approval.__file__).parent
callers = []
for f in root.rglob("*.py"):
    if pkg in f.parents:
        continue
    text = f.read_text(encoding="utf-8", errors="ignore")
    if "gate_destructive_action" in text or "LLMActionApprovalVerifier" in text:
        callers.append(str(f.relative_to(root)))

desc = f"default model_name={model!r} production_callers={callers[:5]}"
if hardcoded or not callers:
    print(f"BUG: {desc}")
    sys.exit(1)
print(f"FIXED: {desc}")
sys.exit(0)
