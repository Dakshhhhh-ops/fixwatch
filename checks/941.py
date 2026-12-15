"""#941 api: Agent.run() has no resume option, so a new Agent on an existing session_id always starts a new thread.

Bug signal: Agent.run() has no `resume` parameter (a new Agent on session "demo" cannot continue
the latest thread without tracking thread_id). Fixed: Agent.run(..., resume=True) from a second
Agent instance (echo provider) lands on the same thread_id as the first run.
Source: reporter's snippet adapted (echo provider instead of a live model).
"""
import inspect
import subprocess
import sys
from pathlib import Path

from openminion import Agent

if "resume" not in inspect.signature(Agent.run).parameters:
    print("BUG: Agent.run() has no resume parameter")
    sys.exit(1)

p = subprocess.run([sys.executable, "-m", "openminion", "config", "init", "--provider", "echo"],
                   capture_output=True, text=True, timeout=120)
cfg = (Path(".openminion") / "agents.json").resolve()
if not cfg.exists():
    print(f"config init failed rc={p.returncode}: {(p.stdout + p.stderr)[-200:]}")
    sys.exit(2)

with Agent(config_path=str(cfg)) as a:
    r1 = a.run("Remember: the staging database is orchid_staging.", session_id="demo")
with Agent(config_path=str(cfg)) as b:
    r2 = b.run("What is the staging database named?", session_id="demo", resume=True)
if r1.thread_id and r1.thread_id == r2.thread_id:
    print(f"FIXED: resume=True continued thread {r2.thread_id}")
    sys.exit(0)
print(f"BUG: resume=True started thread {r2.thread_id} (first run thread {r1.thread_id})")
sys.exit(1)
