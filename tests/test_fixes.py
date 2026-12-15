"""Offline tests for the r1 review fixes."""
import json
import os
import subprocess
import sys

from fixwatch import report, runner
from fixwatch.runner import Run, classify, has_marker, outcome
from fixwatch.verdict import verdict, vkey


def test_marker_only_counts_at_line_start():
    assert classify(Run("x", 1, 0, "DEBUG: loading config", "Traceback", "s")) == "ERROR"
    assert classify(Run("x", 0, 0, "UNFIXED: still broken", "", "s")) == "ERROR"
    assert classify(Run("x", 1, 0, "setup ok\nBUG: seen", "", "s")) == "BUG"
    assert has_marker("a\nFIXED: ok", "FIXED") and not has_marker("xFIXED: ok", "FIXED")


def test_zero_runs_is_error_not_keyerror():
    assert outcome([]) == "ERROR"


def test_error_gap_before_first_fixed_gives_a_range():
    v = verdict({"0.1.20": "BUG", "0.1.21": "ERROR", "0.1.22": "ERROR", "0.1.23": "FIXED"})
    assert v["first_fixed_in"] == ">0.1.20,<=0.1.23"
    assert v["gaps"] == {"0.1.21": "ERROR", "0.1.22": "ERROR"}


def test_flaky_between_fixed_cells_is_kept():
    v = verdict({"0.1.20": "BUG", "0.1.21": "FIXED", "0.1.22": "FLAKY", "0.1.23": "FIXED"})
    assert v["verdict"] == "FIXED" and v["first_fixed_in"] == "0.1.21"
    assert v["gaps"] == {"0.1.22": "FLAKY"}


def test_dev_regression_after_wheel_fix_is_its_own_verdict():
    v = verdict({"0.1.26": "FIXED", "0.1.27": "FIXED", "dev": "BUG"})
    assert v["verdict"] == "FIXED_IN_WHEEL_REGRESSED_ON_DEV"


def test_vkey_accepts_newer_minor_and_prerelease():
    assert vkey("0.2.0") > vkey("0.1.27") and vkey("0.1.28rc1") > vkey("0.1.27")


def test_report_stale_count_and_no_double_count(tmp_path, monkeypatch):
    d = tmp_path / "results" / "t"
    d.mkdir(parents=True)
    host = {"os": "X", "python": "3.12"}
    for n, row in {1: {"0.1.27": "FIXED"}, 2: {"0.1.27": "FIXED", "dev": "BUG"}, 3: {"0.1.27": "BUG"}}.items():
        rec = {"issue": n, "outcome": row, "verdict": verdict(row), "runs": {"0.1.27": [{}] * 3}, "host": host}
        (d / f"{n}.json").write_text(json.dumps(rec), encoding="utf-8")
    monkeypatch.setattr(report, "ROOT", tmp_path)
    text = report.build({}, {3: {"status": "NO_RUNNABLE_REPRO", "reason": "x"}}, "t")
    assert "still labelled awaiting-release: 1." in text
    assert "NO_RUNNABLE_REPRO" not in text  # issue 3 has a result, so its refusal is not counted again
    assert "Each cell is 3 runs" in text


def test_check_env_drops_secrets_and_overrides(monkeypatch):
    monkeypatch.setenv("FIXWATCH_FAKE_API_KEY", "sekrit")
    monkeypatch.setenv("OPENMINION_CONFIG_PATH", "/real/config")
    monkeypatch.setenv("PYTHONPATH", "/elsewhere")
    env = runner.check_env("T")
    assert "FIXWATCH_FAKE_API_KEY" not in env and "OPENMINION_CONFIG_PATH" not in env and "PYTHONPATH" not in env
    assert env["OPENMINION_HOME"] == env["HOME"] == env["USERPROFILE"] == "T"
    # The child really cannot see it.
    out = subprocess.run([sys.executable, "-I", "-c", "import os;print(os.environ.get('FIXWATCH_FAKE_API_KEY'))"],
                         env=runner.check_env(os.getcwd()), capture_output=True, text=True).stdout
    assert out.strip() == "None"


def test_check_sha_ignores_crlf(tmp_path):
    from fixwatch.matrix import check_sha
    lf, crlf = tmp_path / "a.py", tmp_path / "b.py"
    lf.write_bytes(b"print(1)\nprint(2)\n")
    crlf.write_bytes(b"print(1)\r\nprint(2)\r\n")
    assert check_sha(lf) == check_sha(crlf)


def test_tail_drops_the_cut_first_line():
    assert runner.tail("DEBUG: x\nok", 9) == "ok"  # the cut landed in "DEBUG:" -> "EBUG: x" must not survive
    assert not has_marker(runner.tail("DEBUG: abc\nFIXED: y", 15), "BUG")
    assert runner.tail("short") == "short"


def test_install_failure_raises_called_process_error(tmp_path):
    lock = tmp_path / "x.lock"
    lock.touch()
    try:
        runner._run_holding([sys.executable, "-c", "import sys;sys.stderr.write('nope');sys.exit(3)"], lock)
    except subprocess.CalledProcessError as e:
        assert e.returncode == 3 and e.stderr == "nope"
    else:
        raise AssertionError("no error")
