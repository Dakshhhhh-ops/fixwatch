# Release Notes – Fixwatch

## v0.1.0 – 2026-12-15

- Initial release for Cortensor Hackathon #5, pinned to `openminion==0.1.27`.
- `fixwatch fetch`: downloads the open `status:awaiting-release` issues from OpenMinion/openminion with `gh`.
- Runner: one cached uv venv per version (`dev` installs the dev branch HEAD), a fresh temp dir and `OPENMINION_HOME` per run, 3 repeats per version, exit-code contract (1 = bug, 0 = fixed, other = could not run).
- Matrix: every release from the issue's reported version to the newest, plus `dev`; results saved per issue after each version, so a killed run resumes and a check edit resets only that issue.
- Verdicts: FIXED (with `first_fixed_in`), STILL_REPRODUCES, FIXED_ON_DEV_NOT_IN_WHEEL, REGRESSED_THEN_FIXED, FLAKY, INCONCLUSIVE.
- Golden checks written and verified by hand, with notes in `checks/GOLDEN_NOTES.md`.
- Extractor agent: OpenMinion `Agent` with a per-issue `session_id`, a `@tool(dangerous=True)` `try_check` behind `approval_callback` (approved script hashes remembered), up to 2 feedback turns on the same thread, and a model-free `decide()` that accepts a check only from a recorded run that exited 1 on the reported version.
- `fixwatch report`: `REPORT.md` / `REPORT_GOLDEN.md` with verdict counts and the issue x version matrix.
- GitHub Actions workflow running the tests and the golden matrix on Linux.
