# What We Learned

These notes come from building Fixwatch on OpenMinion 0.1.27 (Windows 11, Python 3.12, local Ollama `qwen3:8b`) on 2026-12-15. Each item names its evidence. Items that are already on OpenMinion's tracker say so, and none of them are claimed as new.

## About the backlog

1. **"Awaiting release" usually means "awaiting published-package acceptance".** The label goes on when a fix merges to `dev`, and the issue stays open until someone accepts the fix from a published package. <!-- NUMBERS --> Evidence: `REPORT_GOLDEN.md`, `results/golden/`.
2. **The accepted fix is often narrower than the issue title.** For 8 of the 68 issues (#478, #526, #678, #779, #790, #968, #1005, #1133), a first-draft check tested the title bug. Those checks would have reported BUG forever, because the maintainer ruled that behaviour out of scope:
   - #678: the gate stays unwired on purpose, and the accepted fixes are #690 and #723.
   - #790: the 1200-character cap stays, and the accepted fix is the truncation facts from #802.
   - #968: `--demo run` keeps the configured provider, and the accepted fix is the help text from #983.
   - #478: the label tracks #796, a different defect found in the same thread.

   Lesson: write each check against the fix PR and the maintainer's last scope comment, not the title. Evidence: `STILL_REPRODUCES.md`.
3. **`docs/` and `examples/` are in neither the wheel nor the sdist.** 4 issues (#526, #779, #1005, #1133) have fixes that live only there, so no installed package can show them. Their docs text is in the release tag (for example `docs/getting-started.md` L315-321 at `v0.1.27` for #1133). Fixwatch lists them as `FIX_NOT_IN_WHEEL` and keeps their old runtime checks in `checks/not_in_wheel/`. Evidence: `STILL_REPRODUCES.md`, `data/golden_skips.json`.
4. **An exit code alone is not evidence.** A Python crash exits 1, exactly like a check that found the bug. Fixwatch counts BUG only for exit 1 with a line that starts with `BUG:`, and FIXED only for exit 0 with a line that starts with `FIXED:`. Golden checks also set `sys.excepthook` to exit 3. Matching only at the start of a line matters too: a substring match would read `DEBUG:` as `BUG:` and `UNFIXED:` as `FIXED:`. A blanket `except Exception` that prints a marker defeats the whole rule, so a check should catch only the exception the issue names. A review of our own golden checks found several that didn't, and they were rewritten. Evidence: `fixwatch/runner.py` (`has_marker`, `classify`), `tests/`.
5. **Hand-written checks did the work. The local extractor did not.** <!-- EXTRACTOR --> All 50 matrix checks are hand-written. Evidence: `data/refusals.json`, `checks/agent/`.

## Actionable feedback for OpenMinion

1. **Provider and turn timeouts are too short for local tool use, and they are separate.** The Ollama provider defaults to 60 s (#898). `brain_turn_timeout_seconds: 300` is not extended by `Agent.run(timeout_seconds=...)` (#770). We measured a run ending with `TIMEOUT` at 4 min 39 s, even with the provider timeout at 600 s. Suggestion: let `run(timeout_seconds=)` raise the turn budget, or name the turn limit in the error.
2. **Structured output.** The schema is not sent to the model (#853), and an `openminion: ` reply prefix breaks parsing (#1022). Once the JSON shape was spelled out in the instructions, a probe succeeded in 3 calls, 5,966 input tokens and 17.2 s.
3. **Tools plus `output_type` on a long prompt.** The tool was never called, and `forced_tools` had no effect (#909, #724). Dropping `output_type` fixed it.
4. **Thread follow-ups.** `thread_id=` follow-ups returned the canned "could not safely update the task conditions" text as a normal reply (#804, #870, #1129). It should raise, or carry a status the caller can test.
5. **No public memory write path** (#1166). Verdict history therefore lives in JSON files.
6. **Windows.** SQLite `-shm` files keep temp dirs locked after a run, so the runner uses `ignore_cleanup_errors`. `openminion setup` took 55 s, so the #717 check uses `config init` instead.
7. **Label hygiene.** When the accepted scope differs from the title (item 2 above), a retitle or a one-line scope note on the issue would let anyone check the label from a wheel. For docs-only fixes, say that the acceptance point is the release tag, not the package.

## What we would do next

- Re-run on each release. Only the new column runs.
- Run the extractor on all 68 issues and measure how often it agrees with the golden checks on every version.
- Add a Portal provider run if a key is granted.
- Offer the per-issue evidence upstream as one consolidated report, only where the check matches the accepted scope.
