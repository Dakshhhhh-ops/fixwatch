# Golden checks, batch B1

| issue | reported version | rc on reported | rc on 0.1.27 | confidence | note |
|---|---|---|---|---|---|
| 526 | 0.1.15 | 1 | 1 | med | Policy check on `transfer_to_researcher` is still REQUIRE_CONFIRM/UNKNOWN_REVERSIBILITY on 0.1.27 and on dev (installed 15 Dec). `Handoff` has no risk fields. The fix was probably option 1 from the issue (example/README only), which is not in the wheel, so this check cannot see it. |
| 556 | 0.1.16 | 1 | 0 | high | Uses the echo provider through the CLI. The second `run --session s1` echoes the first turn on 0.1.16 and the new message on 0.1.27. |
| 564 | 0.1.17 | 1 | 0 | med | Static check: local SQLite is newer than 3.33, so it scans the `DEFAULT_MIGRATIONS` SQL for a top-level `UPDATE ... FROM`. It does not run anything on an old SQLite. |
| 678 | 0.1.18 | 1 | 1 | low | On 0.1.27 and dev the gate is still unwired and `model_name` still defaults to "claude-haiku-3.5". The issue only gives a direction, so whatever fix was merged may not show in the package. |
| 717 | 0.1.20 | 1 | 0 | high | Fake OpenAI server on 127.0.0.1 sends 429 + Retry-After: 2. Gap before the retry: 0.30s on 0.1.20, 2.03s on 0.1.27. Uses `config init`, because `setup` took 55s here. A run takes about 45s. |
| 745 | 0.1.21 | 1 | 0 | high | Reads the decorator on `lookup_order` in the README inside the wheel METADATA (cause 1 only). It does not check the docs part (cause 2). |
| 766 | 0.1.22 | 1 | 0 | high | `resolve_database_path("")` against `resolve_database_path(None)`. Whitespace-only paths are not checked, and 0.1.27 only special-cases `""`. |
| 767 | 0.1.22 | 1 | 0 | high | `config diff` is an invalid choice on 0.1.22. On 0.1.27 it reports `log_level`, exits 1 and leaves agents.json byte-identical. |
| 769 | 0.1.22 | 1 | 0 | high | Windows long paths are enabled on this machine, so WinError 206 is not forced. The check looks for the cause instead: `<cwd>/.openminion/browser-playwright/artifacts/*` created at bootstrap when cwd differs from OPENMINION_HOME. |
| 827 | 0.1.23 | 1 | 0 | high | Covers 4 of the 5 sub-bugs (keyword column, mixed rows, `../` path, fatal verification). Pragmas (point 5) are not checked. On 0.1.23 all 4 show the bug, on 0.1.27 all 4 are fixed. |
| 874 | 0.1.24 | 1 | 0 | high | echo config with `default_channel` removed: `Agent.run` raises "inbound authenticity denied" on 0.1.24 and completes on 0.1.27. |
| 941 | 0.1.24 | 1 | 0 | high | On 0.1.24 `Agent.run` has no `resume`. On 0.1.27, a second Agent with `resume=True` gets the same thread_id (echo provider). |
| 973 | 0.1.25 | 1 | 0 | med | Calls the private `Agent._register_tools_for_run` directly for parent then child on one APIRuntime. It also checks that a distinct tool with the same name still raises. If that private API changes on a later version, the check exits 2. |

## Dropped

None. Every issue in B1 got a check.
