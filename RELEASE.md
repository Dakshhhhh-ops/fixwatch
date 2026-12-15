# Release Notes: Fixwatch

## v0.1.0 (2026-12-15)

- Initial release for Cortensor Hackathon #5, pinned to `openminion==0.1.27`.
- `fixwatch fetch` downloads the open `status:awaiting-release` issues from OpenMinion/openminion with `gh`.
- Runner:
  - one cached uv venv per version (`dev` installs the dev branch HEAD; `--refresh-dev` reinstalls it);
  - a fresh temp dir as `HOME`/`TEMP`/`OPENMINION_HOME` per run, with an allowlisted environment and `python -I`;
  - 3 repeats per version, and the whole process tree is killed on timeout;
  - check contract: exit 1 with a line starting `BUG:` = bug, exit 0 with a line starting `FIXED:` = fixed, anything else = could not run.
- Matrix:
  - every release from the issue's reported version to the newest, plus `dev`;
  - results are saved per issue after each version, so a killed run resumes;
  - a check edit (sha256, LF-normalised) resets only that issue, and a new `dev` commit resets only the `dev` cell;
  - `dev_commit` is recorded.
- Verdicts: FIXED, REGRESSED_THEN_FIXED, FIXED_IN_WHEEL_REGRESSED_ON_DEV, STILL_REPRODUCES, FIXED_ON_DEV_NOT_IN_WHEEL, FLAKY and INCONCLUSIVE. FIXED comes with `first_fixed_in` (exact, `<=X`, or a `>A,<=B` range across cells that could not run), and those cells are listed under `gaps`.
- Golden checks:
  - 50 written by hand against the fix the maintainer accepted, with notes in `checks/GOLDEN_NOTES.md`;
  - 18 issues listed with a typed reason in `data/golden_skips.json`;
  - 4 title-bug checks for docs-only fixes kept in `checks/not_in_wheel/`, outside the matrix.
- Extractor agent: an OpenMinion `Agent` with a per-issue `session_id` and a `@tool(dangerous=True)` `try_check` behind `approval_callback` (approved script hashes are remembered). It gets up to 2 fresh feedback turns that carry the previous script and its real output. A model-free `decide()` accepts a check only from a recorded run that exited 1 with a `BUG:` line on the reported version.
- `fixwatch report` writes `REPORT.md` / `REPORT_GOLDEN.md`, with verdict counts, the issue x version matrix and the typed skips.
- `STILL_REPRODUCES.md` analyses every check that disagreed with the label: the fix PR, the accepted scope, and what happened to the check.
- A GitHub Actions workflow runs the tests and the full golden matrix from scratch on Linux.
