"""Offline tests: no network, no model, no openminion venvs."""
from fixwatch.runner import Run, outcome
from fixwatch.verdict import verdict


def runs(*rcs):
    return [Run("0.1.27", rc, 0.1, "", "", "x") for rc in rcs]


def test_outcome_needs_all_repeats_to_agree():
    assert outcome(runs(0, 0, 0)) == "FIXED"
    assert outcome(runs(1, 1, 1)) == "BUG"
    assert outcome(runs(0, 1, 0)) == "FLAKY"
    assert outcome(runs(0, 0, 2)) == "ERROR"
    assert outcome(runs(124, 124, 124)) == "ERROR"


def test_first_fixed_in_is_start_of_final_fixed_streak():
    row = {"0.1.20": "BUG", "0.1.21": "BUG", "0.1.22": "FIXED", "0.1.23": "FIXED"}
    assert verdict(row) == {"verdict": "FIXED", "first_fixed_in": "0.1.22", "regressed": None}


def test_errors_on_old_versions_are_skipped_not_counted():
    row = {"0.1.20": "ERROR", "0.1.21": "BUG", "0.1.22": "FIXED"}
    assert verdict(row)["first_fixed_in"] == "0.1.22"


def test_dev_only_fix_and_still_reproduces():
    assert verdict({"0.1.27": "BUG", "dev": "FIXED"})["verdict"] == "FIXED_ON_DEV_NOT_IN_WHEEL"
    assert verdict({"0.1.27": "BUG", "dev": "BUG"})["verdict"] == "STILL_REPRODUCES"
    assert verdict({"0.1.27": "BUG", "dev": "ERROR"})["verdict"] == "STILL_REPRODUCES"


def test_regression_is_reported():
    row = {"0.1.20": "BUG", "0.1.21": "FIXED", "0.1.22": "BUG", "0.1.23": "FIXED"}
    v = verdict(row)
    assert v["verdict"] == "REGRESSED_THEN_FIXED"
    assert v["regressed"] == {"fixed_in": "0.1.21", "broken_again_in": "0.1.22"}
    assert v["first_fixed_in"] == "0.1.23"


def test_never_reproduced_is_marked_upper_bound():
    v = verdict({"0.1.25": "FIXED", "0.1.26": "FIXED"})
    assert v["first_fixed_in"] == "<=0.1.25"
    assert "note" in v


def test_flaky_and_error_on_latest():
    assert verdict({"0.1.26": "BUG", "0.1.27": "FLAKY"})["verdict"] == "FLAKY"
    assert verdict({"0.1.26": "BUG", "0.1.27": "ERROR"})["verdict"] == "INCONCLUSIVE"
