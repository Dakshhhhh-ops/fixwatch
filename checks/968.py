"""#968 cli: global --demo flag is ignored by `openminion run`.

Bug signal: with an ollama config whose base_url is a closed local port (127.0.0.1:9),
`openminion --demo --no-interactive run "Reply with OK"` still calls ollama and fails with PROVIDER_ERROR.
Fixed: the turn runs on the demo provider and exits 0 without an ollama error.
Source: written from issue text (the issue's repro; base_url set in config, since the provider
ignores OLLAMA_BASE_URL and would otherwise reach a real local Ollama).
"""
import os
import sys
import traceback

# An unexpected crash must not read as exit 1 (BUG): report it as "could not run".
sys.excepthook = lambda t, v, tb: (traceback.print_exception(t, v, tb), sys.stderr.flush(), os._exit(3))

import json
import subprocess
from pathlib import Path

om = [sys.executable, "-m", "openminion"]
subprocess.run(om + ["config", "init", "--provider", "ollama"], capture_output=True, text=True, timeout=120)
cfg = Path(".openminion/agents.json")
if not cfg.exists():
    print("config init failed")
    sys.exit(3)
data = json.loads(cfg.read_text(encoding="utf-8"))
data["providers"]["ollama"]["base_url"] = "http://127.0.0.1:9"
data["providers"]["ollama"]["timeout_seconds"] = 5
cfg.write_text(json.dumps(data, indent=2), encoding="utf-8")

env = {**os.environ, "OLLAMA_BASE_URL": "http://127.0.0.1:9"}
p = subprocess.run(om + ["--config", str(cfg), "--demo", "--no-interactive", "run", "Reply with OK"],
                   capture_output=True, text=True, timeout=110, stdin=subprocess.DEVNULL, env=env)
err = p.stderr
if "PROVIDER_ERROR" in err and "ollama" in err.lower():
    print(f"BUG: --demo ignored, ollama called: rc={p.returncode}")
    sys.exit(1)
if p.returncode == 0:
    print(f"FIXED: rc=0 out={p.stdout.strip()[-100:]!r}")
    sys.exit(0)
print(f"unexpected rc={p.returncode} {err[-300:]}")
sys.exit(3)
