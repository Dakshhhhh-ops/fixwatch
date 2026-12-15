# Golden checks, batch B2

All checks were written from the issue text. Each one installs a `sys.excepthook` so that an uncaught crash exits 3 ("could not run"). Without it, a crash would exit 1 and be read as BUG.

| issue | reported version | rc on reported | rc on 0.1.27 | confidence | note |
|---|---|---|---|---|---|
| 384 | 0.1.10 | 1 | 0 | high | Agent.run with a @tool that returns a non-JSON object. Echo provider patched in-process to emit the tool call. 0.1.12 and 0.1.14 already give 0 (run_state="failed"). |
| 478 | 0.1.14 | 1 | 1 | high | Still BUG on 0.1.27. `_has_freshness_domain_evidence` is unchanged in 0.1.27 and in the dev venv, so the fix is unreleased. |
| 483 | 0.1.14 | 1 | 0 | high | segments_to_messages order |
| 484 | 0.1.14 | 1 | 0 | high | 0.1.27 makes the second put idempotent. The check also accepts distinct blobs if stat(hash) stays tied to the first write. |
| 490 | 0.1.14 | 1 | 0 | high | `0 ** -1`, `(-1) ** 0.5` |
| 492 | 0.1.14 | 1 | 0 | high | Covers both find and search |
| 602 | 0.1.17 | 1 | 0 | med | Echo provider patched to report finish_reason length / content_filter. Checks only that metadata.finish_reason is not "stop". It does not check the "partial" labelling or the empty-content error message. |
| 663 | 0.1.18 | 1 | 0 | med | Tests the preparation path only (`_build_prepared_transaction`), not the pre-sign send check. Uses a fake Web3-shaped client. web3 and eth_abi are not installed in the venvs, so minimal import stubs are registered. |
| 677 | 0.1.18 | 1 | 0 | high | Real SQLiteMemoryStore, with an expired record and a live control record |
| 679 | 0.1.18 | 1 | 0 | med | The real unforced loop and its counter/recovery code run. The executor, finish_iteration and the terminal builders are faked. Control: two consecutive failures must still end the turn. |
| 707 | 0.1.19 | 1 | 0 | high | Real `_prompt_setup_selection` with fake presets and an overlay that records prompts. Also checks the re-prompt. |

## Dropped

- **446**: needs a live PostgreSQL database (Alembic ledgers and the DuplicateTable error).
- **527**: a nondeterministic race (about 50% of runs persist `completed`) through `APIRuntime.submit_turn`, streaming approval events and `handle.cancel()`. The simpler Agent.run with approval_callback and cancel_event path did not reproduce it: 4/4 runs persisted `failed` on 0.1.15. A deterministic check was not feasible in the time budget.
- **557**: hosted Python 3.11 CI failure, no local reproduction.
- **639**: design and feature request (replay execution, layer attribution). There is no concrete pass/fail behaviour to test.
- **654**: needs the Kubernetes client WSClient and an exec stream (the `kubernetes` package and its frames).
- **709**: `scripts/validate/services_layout.py` and its TSV baseline are repo-only and not shipped in the wheel.
