"""#769 Runtime bootstrap creates browser-playwright artifact dirs under the CWD even when no browser tool is used (WinError 206 on deep CWDs).

Bug signal: running an echo-provider Agent from a CWD other than OPENMINION_HOME creates
<cwd>/.openminion/browser-playwright/artifacts/... during bootstrap. (This machine has Windows long
paths enabled, so the WinError 206 itself is not forced; the CWD-side directory creation is the cause.)
Fixed: no browser-playwright directory is created under the CWD, and the turn completes.
Source: written from issue text.
"""
import os
import subprocess
import sys
from pathlib import Path

home = Path(os.environ.get("OPENMINION_HOME") or os.getcwd()).resolve()
p = subprocess.run([sys.executable, "-m", "openminion", "config", "init", "--provider", "echo"],
                   capture_output=True, text=True, timeout=120)
cfg = home / ".openminion" / "agents.json"
if not cfg.exists():
    print(f"config init failed rc={p.returncode}: {(p.stdout + p.stderr)[-200:]}")
    sys.exit(2)

work = home / "project" / "deep"
work.mkdir(parents=True)
code = (
    "from openminion import Agent\n"
    f"with Agent(config_path={str(cfg)!r}) as a:\n"
    "    print('TEXT:' + a.run('hi').text)\n"
)
r = subprocess.run([sys.executable, "-c", code], cwd=work, capture_output=True, text=True, timeout=120)
stray = work / ".openminion" / "browser-playwright"
if stray.exists():
    made = sorted(str(x.relative_to(work)) for x in stray.rglob("*") if x.is_dir())[:3]
    print(f"BUG: bootstrap created browser artifact dirs under CWD: {made}")
    sys.exit(1)
if r.returncode == 0 and "TEXT:" in r.stdout:
    print("FIXED: no browser-playwright dir under CWD; turn completed")
    sys.exit(0)
print(f"run failed rc={r.returncode}: {(r.stdout + r.stderr)[-200:]}")
sys.exit(2)
