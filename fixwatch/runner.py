"""Run one check script against one OpenMinion version, N times, in clean isolation.

Check contract (every script in checks/ follows it):
  exit 0  -> the fixed behaviour is observed
  exit 1  -> the reported bug reproduces
  other   -> setup error / crash / timeout (never counted as fixed or broken)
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
    if py.exists():
        return py
    venv.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["uv", "venv", "-q", "-p", "3.12", str(venv)], check=True)
    spec = DEV_SPEC if version == "dev" else f"openminion=={version}"
    subprocess.run(["uv", "pip", "install", "-q", "--python", str(py), spec], check=True)
    return py


def installed_version(py: Path) -> str:
    out = subprocess.run([str(py), "-c", "import openminion;print(openminion.__version__)"],
                         capture_output=True, text=True)
    return out.stdout.strip() or "unknown"


def run_once(script: Path, version: str, timeout: int = 120) -> Run:
    py = ensure_env(version)
    with tempfile.TemporaryDirectory(prefix="fixwatch-") as tmp:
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


def outcome(runs: list[Run]) -> str:
    """Collapse repeats: all-0 FIXED, all-1 BUG, 0/1 mix FLAKY, anything else ERROR."""
    rcs = {r.rc for r in runs}
    if rcs == {0}:
        return "FIXED"
    if rcs == {1}:
        return "BUG"
    if rcs <= {0, 1}:
        return "FLAKY"
    return "ERROR"


def host() -> dict:
    return {"os": platform.platform(), "python": "3.12 (uv)", "runner_python": sys.version.split()[0]}


def as_dict(r: Run) -> dict:
    return asdict(r)
