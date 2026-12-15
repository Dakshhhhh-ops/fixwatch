"""#874 gateway: omitting default_channel in agents.json raises RuntimeError even when channel_authenticity mode=warn.

Bug signal: with the echo provider and "default_channel" removed from the agent, Agent.run("hi")
raises RuntimeError "inbound authenticity denied (reason=invalid_channel, mode=warn)".
Fixed: the turn completes (default channel falls back, or warn mode only warns).
Source: written from issue text (reporter's snippet used a hand-written agents.json).
"""
import json
import subprocess
import sys
from pathlib import Path

p = subprocess.run([sys.executable, "-m", "openminion", "config", "init", "--provider", "echo"],
                   capture_output=True, text=True, timeout=120)
cfg_path = Path(".openminion") / "agents.json"
if not cfg_path.exists():
    print(f"config init failed rc={p.returncode}: {(p.stdout + p.stderr)[-200:]}")
    sys.exit(2)
cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
agent_id = next(iter(cfg["agents"]))
cfg["agents"][agent_id].pop("default_channel", None)
mode = (cfg.get("channel_authenticity") or {}).get("mode")
cfg_path.write_text(json.dumps(cfg, indent=2), encoding="utf-8")

from openminion import Agent  # noqa: E402

try:
    with Agent(config_path=str(cfg_path.resolve()), agent_id=agent_id) as ag:
        text = ag.run("hi").text
except Exception as exc:
    msg = str(exc)
    if "authenticity denied" in msg or "invalid_channel" in msg:
        print(f"BUG: {type(exc).__name__}: {msg[:120]} (mode={mode})")
        sys.exit(1)
    print(f"other error: {type(exc).__name__}: {msg[:160]}")
    sys.exit(2)
print(f"FIXED: run completed without default_channel (mode={mode}): {text[:60]!r}")
sys.exit(0)
