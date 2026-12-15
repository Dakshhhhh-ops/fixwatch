# Status: Fixwatch

**Maintainer:** @Dakshhhhh-ops
**Updated:** 2026-12-15
**Current Version:** v0.1.0
**Status:** Active (Cortensor Hackathon #5 submission)

## Current State

- For each OpenMinion `status:awaiting-release` issue, Fixwatch runs a check script on every released wheel from the reported version to 0.1.27, plus `dev`. Each cell gets 3 runs in a cached uv venv, each run in a fresh temp home with an allowlisted environment and `python -I`. Each issue then gets one verdict: FIXED, REGRESSED_THEN_FIXED, FIXED_IN_WHEEL_REGRESSED_ON_DEV, STILL_REPRODUCES, FIXED_ON_DEV_NOT_IN_WHEEL, FLAKY or INCONCLUSIVE. `first_fixed_in` is given as a range when cells that could not run sit next to the fix.
- Check contract: exit 1 with a line starting `BUG:` means bug. Exit 0 with a line starting `FIXED:` means fixed. Anything else means could not run. 38 of the 50 golden checks also exit 3 on an uncaught crash.
- Built on `openminion==0.1.27`, Python 3.12, Windows 11. 68 open awaiting-release issues fetched on 2026-12-15. 50 have a hand-written golden check (`checks/`, notes in `checks/GOLDEN_NOTES.md`). 18 are listed with a typed reason in `data/golden_skips.json`. 4 of those 18 have docs/examples-only fixes, and their title-bug checks are kept in `checks/not_in_wheel/`, outside the matrix. 23 checks in `checks_closed/` act as a regression guard: 21 closed fixes still hold on 0.1.27 and dev (`checks_closed/FINDINGS.md`).
- Results: <!-- NUMBERS --> (`REPORT_GOLDEN.md`).
- The `dev` column records the commit it ran on (`dev_commit`). `--refresh-dev` reinstalls `dev` HEAD and re-runs only the `dev` cells.
- Extractor agent: an OpenMinion `Agent` with two tools. `read_fix` (READ_ONLY) returns the merged fix PRs and the last maintainer comment from `data/fixes.json`. `try_check` is `@tool(dangerous=True)` behind `approval_callback`. Runs on local Ollama `qwen3:8b`. Issues whose fix PRs touch nothing under `src/` are marked `FIX_NOT_IN_WHEEL` before any model call. Retries are fresh turns that carry the previous script and its real output. A script is accepted only from a recorded run that exited 1 with a `BUG:` line on the reported version. `fixwatch agree` compares the agent checks with the golden ones in `AGREEMENT.md`. Extraction needs `gh` or `data/issues_full.json` (gitignored) for the issue bodies. Yield: <!-- EXTRACTOR -->.
- Offline tests: `uv run --extra test pytest -q tests` (no keys, no network). The GitHub Actions workflow runs the tests and the full golden matrix from scratch on Linux. Every run since commit b1992e2 was cancelled by a newer push; the last completed run (49558191654) covered 35 checks in about 38 minutes.

## Next Steps

- Run `fixwatch extract` over all 68 issues, then `fixwatch agree`, and report how many it proves and how many match the golden verdict on every version.
- Rerun #605 and run #606 in `checks_closed/`, and write the 6 closed-issue checks still missing (#262, #329, #482, #604, #658, #666).
- Re-run the matrix on each new OpenMinion release. Only the new column runs.
- Offer the per-issue evidence upstream as published-package acceptance data, in one consolidated report, only where the check matches the accepted fix scope.
- Add a Cortensor Portal provider run if a key is granted.

## Known Issues

- The committed results are from Windows 11. The Linux CI results are kept only as workflow artifacts (90 days).
- 4 issues whose accepted fix is docs/examples-only can't be checked from any wheel (`FIX_NOT_IN_WHEEL`).
- The local 8B model times out on long tool-using turns. The Ollama provider's 60 s default and `brain_turn_timeout_seconds: 300` both have to be raised in the agent config (openminion#898, #770).
- Continuing an agent thread with `thread_id=` returned a canned reply on 0.1.27, so feedback uses fresh turns (#804, #870, #1129).
- The Cortensor Portal was not tested (no key).
