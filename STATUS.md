# Project Status – Fixwatch

**Maintainer:** @Dakshhhhh-ops
**Current Version:** v0.1.0 (updated 2026-12-15)
**Status:** Active (Cortensor Hackathon #5 submission)

## Current State

- Runs a check script per OpenMinion `status:awaiting-release` issue on every released wheel from the reported version to 0.1.27 plus `dev`, 3 repeats per version in a clean uv venv with a fresh `OPENMINION_HOME`, and gives each issue one verdict (FIXED, STILL_REPRODUCES, FIXED_ON_DEV_NOT_IN_WHEEL, REGRESSED_THEN_FIXED, FLAKY, INCONCLUSIVE).
- Built on `openminion==0.1.27`, Python 3.12, Windows 11. 68 open awaiting-release issues fetched on 2026-12-15.
- Hand-verified golden checks in `checks/`, each with its result on the reported version and on 0.1.27 in `checks/GOLDEN_NOTES.md`.
- Extractor agent (OpenMinion `Agent` + `@tool(dangerous=True)` `try_check` + `approval_callback`) writes checks for the rest on local Ollama `qwen3:8b`; a check is accepted only from a recorded run that exited 1 on the reported version.
- Offline tests: `python -m pytest -q tests`, no keys needed. GitHub Actions runs the tests and the golden matrix on Linux.

## Next Steps

- Run the extractor over every issue without a golden check and report how many it could prove.
- Re-run the matrix on each new OpenMinion release (only the new column runs; earlier cells are kept).
- Post the FIXED list upstream so the stale labels can be cleared.
- Add a Cortensor Portal provider run if a key is granted.

## Known Issues

- The local 8B model times out on long tool-using turns: the Ollama provider's 60 s default and `brain_turn_timeout_seconds: 300` both have to be raised in the agent config (openminion#898, #770).
- Structured output needs the JSON shape spelled out in the instructions (openminion#853, #1022).
- The Cortensor Portal was not tested (no key).
- Issue #797 has no check: reproducing it needs a provider that makes a real tool call plus a turn timeout.
