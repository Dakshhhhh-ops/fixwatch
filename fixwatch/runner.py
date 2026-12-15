"""Run one check script against one OpenMinion version, N times, in clean isolation.

Check contract (every script in checks/ follows it):
  exit 0 and a "FIXED:" line -> the fixed behaviour is observed
  exit 1 and a "BUG:" line   -> the reported bug reproduces
  anything else              -> setup error / crash / timeout (a crash also exits 1, hence the marker)
"""
from __future__ import annotations

import hashlib
import os
import platform
import subprocess
import sys
import tempfile
import time
from dataclasses import asdict, dataclass
from pathlib import Path

CACHE = Path(os.environ.get("FIXWATCH_CACHE", Path.home() / ".cache" / "fixwatch"))
DEV_SPEC = "openminion @ git+https://github.com/OpenMinion/openminion@dev"
TAIL = 1500


@dataclass
class Run:
    version: str
    rc: int
    seconds: float
    stdout_tail: str
    stderr_tail: str
    output_sha256: str


def _python(venv: Path) -> Path:
    return venv / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def ensure_env(version: str) -> Path:
    """One cached venv per version. `dev` installs the dev branch HEAD."""
    venv = CACHE / "venvs" / version
    py = _python(venv)
    done = venv / ".fixwatch-ready"
    if done.exists():
        return py
    venv.parent.mkdir(parents=True, exist_ok=True)
    lock = venv.parent / f"{version}.lock"
    while True:  # several fixwatch processes may share the cache
        try:
            fd = os.open(lock, os.O_CREAT | os.O_EXCL)
            break
        except FileExistsError:
            if time.time() - lock.stat().st_mtime > 600:
                lock.unlink(missing_ok=True)  # stale lock from a killed process
            time.sleep(2)
    try:
        if not done.exists():
            if not py.exists():
                subprocess.run(["uv", "venv", "-q", "-p", "3.12", str(venv)], check=True)
            spec = DEV_SPEC if version == "dev" else f"openminion=={version}"
            subprocess.run(["uv", "pip", "install", "-q", "--python", str(py), spec], check=True)
            done.touch()
    finally:
        os.close(fd)
        lock.unlink(missing_ok=True)
    return py


def installed_version(py: Path) -> str:
    out = subprocess.run([str(py), "-c", "import openminion;print(openminion.__version__)"],
                         capture_output=True, text=True)
    return out.stdout.strip() or "unknown"


def run_once(script: Path, version: str, timeout: int = 120) -> Run:
    py = ensure_env(version)
    with tempfile.TemporaryDirectory(prefix="fixwatch-", ignore_cleanup_errors=True) as tmp:  # Windows: sqlite -shm may still be locked
        # Fresh home per run so no state leaks between versions or repeats.
        env = {**os.environ, "OPENMINION_HOME": tmp, "PYTHONUTF8": "1", "PYTHONDONTWRITEBYTECODE": "1"}
        t = time.monotonic()
        try:
            p = subprocess.run([str(py), str(script.resolve())], cwd=tmp, env=env,
                               capture_output=True, text=True, timeout=timeout, encoding="utf-8", errors="replace")
            rc, out, err = p.returncode, p.stdout, p.stderr
        except subprocess.TimeoutExpired as e:
            rc, out, err = 124, (e.stdout or b"").decode(errors="replace") if isinstance(e.stdout, bytes) else (e.stdout or ""), "TIMEOUT"
    return Run(version, rc, round(time.monotonic() - t, 2), out[-TAIL:], err[-TAIL:],
               hashlib.sha256((out + err).encode()).hexdigest()[:16])


def run_check(script: Path, version: str, repeats: int = 3, timeout: int = 120) -> list[Run]:
    return [run_once(script, version, timeout) for _ in range(repeats)]


def classify(r: Run) -> str:
    if r.rc == 0 and "FIXED:" in r.stdout_tail:
        return "FIXED"
    if r.rc == 1 and "BUG:" in r.stdout_tail:
        return "BUG"
    return "ERROR"


def outcome(runs: list[Run]) -> str:
    """Collapse repeats: all FIXED, all BUG, FIXED/BUG mix is FLAKY, any ERROR is ERROR."""
    kinds = {classify(r) for r in runs}
    if "ERROR" in kinds:
        return "ERROR"
    return kinds.pop() if len(kinds) == 1 else "FLAKY"


def host() -> dict:
    return {"os": platform.platform(), "python": "3.12 (uv)", "runner_python": sys.version.split()[0]}


def as_dict(r: Run) -> dict:
    return asdict(r)
