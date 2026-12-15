# Golden checks: hand-verified notes

Each check was written by hand from the issue, the fix PR and the maintainer's scope comments, and run once per cell through `runner.run_once` on Windows 11, Python 3.12, while it was being written. The matrix itself uses 3 runs per cell. The reported version is the latest PyPI release before the issue's `createdAt`.

Contract: exit 1 with a line starting `BUG:` means bug. Exit 0 with a line starting `FIXED:` means fixed. Anything else means could not run. Most checks set `sys.excepthook` to exit 3, so a crash or an import error on an old version reads as "could not run", not BUG. Fixwatch checks run without a model provider.

The Status column says whether a check is final. "being revised" marks the 23 checks a round-1 review flagged: they tested the wrong fix, or they had an exception path that decided the verdict. Those rows describe the check as it was, and they will be updated when the rewrite lands.

## In the matrix (50)

| issue | reported | rc on reported | rc on 0.1.27 | confidence | status | note |
|---|---|---|---|---|---|---|
| 384 | 0.1.10 | 1 | 0 | high | being revised | Agent.run with a @tool that returns a non-JSON object. The echo provider is patched in-process to emit the tool call. 0.1.12 and 0.1.14 already give 0 (run_state="failed"). |
| 474 | 0.1.14 | 1 | 0 | high | being revised | Positional-only TypeError on 0.1.14. Returns 5 on 0.1.27. |
| 478 | 0.1.14 | 1 | 1 | high | final | Still BUG on 0.1.27 and dev: `_has_freshness_domain_evidence` is unchanged. The label tracks #796, a different defect (see STILL_REPRODUCES.md). |
| 483 | 0.1.14 | 1 | 0 | high | being revised | segments_to_messages order. |
| 484 | 0.1.14 | 1 | 0 | high | being revised | 0.1.27 makes the second put idempotent. Distinct blobs are also accepted if stat(hash) stays tied to the first write. |
| 490 | 0.1.14 | 1 | 0 | high | being revised | `0 ** -1`, `(-1) ** 0.5`. |
| 492 | 0.1.14 | 1 | 0 | high | final | Covers both find and search. |
| 556 | 0.1.16 | 1 | 0 | high | final | Echo provider through the CLI. The second `run --session s1` echoes the first turn on 0.1.16 and the new message on 0.1.27. |
| 564 | 0.1.17 | 1 | 0 | med | final | Static check. The local SQLite is newer than 3.33, so it scans the `DEFAULT_MIGRATIONS` SQL for a top-level `UPDATE ... FROM` instead of running on an old SQLite. |
| 602 | 0.1.17 | 1 | 0 | med | being revised | Echo provider patched to report finish_reason length / content_filter. Checks only that metadata.finish_reason is not "stop". |
| 612 | 0.1.18 | 1 | 0 | high | being revised | Coroutine repr on 0.1.18, `{"result": 5}` on 0.1.27. Uses keyword params, so it doesn't depend on #474. |
| 663 | 0.1.18 | 1 | 0 | med | being revised | Preparation path only (`_build_prepared_transaction`). Fake Web3-shaped client. web3 and eth_abi are stubbed because they aren't installed. |
| 677 | 0.1.18 | 1 | 0 | high | final | Real SQLiteMemoryStore with an expired record and a live control record. |
| 678 | 0.1.18 | 1 | 0 | high | being revised | Corrected in 1ef4a71 to test the accepted fixes (#690, #723): the package docstring says it has no in-tree production caller, and `default_criteria_registry()` loads all 4 git criteria. 0.1.20 is BUG (criteria file missing). The gate staying unwired with a hardcoded vendor model id is intended. |
| 679 | 0.1.18 | 1 | 0 | med | final | The real unforced loop and its counter/recovery code run. The executor, finish_iteration and the terminal builders are faked. Control: two consecutive failures must still end the turn. |
| 707 | 0.1.19 | 1 | 0 | high | being revised | Real `_prompt_setup_selection` with fake presets and an overlay that records prompts. |
| 717 | 0.1.20 | 1 | 0 | high | final | A fake OpenAI server on 127.0.0.1 sends 429 + Retry-After: 2. The gap before the retry is 0.30 s on 0.1.20 and 2.03 s on 0.1.27. Uses `config init`, because `setup` took 55 s. About 45 s per run. |
| 745 | 0.1.21 | 1 | 0 | high | final | Reads the decorator on `lookup_order` in the README inside the wheel METADATA (cause 1 only). |
| 751 | 0.1.21 | 1 | 0 | high | final | In-process `APIRuntime.tool_schema_report("time.now")`: None on 0.1.21, resolves on 0.1.27. No daemon or port. |
| 752 | 0.1.21 | 1 | 0 | high | final | AttributeError traceback on 0.1.21. rc=2 usage on 0.1.27. |
| 766 | 0.1.22 | 1 | 0 | high | final | `resolve_database_path("")` against `resolve_database_path(None)`. Whitespace-only paths are not checked. |
| 767 | 0.1.22 | 1 | 0 | high | final | `config diff` is an invalid choice on 0.1.22. On 0.1.27 it reports `log_level`, exits 1 and leaves agents.json byte-identical. |
| 769 | 0.1.22 | 1 | 0 | high | being revised | Looks for the cause rather than WinError 206: `<cwd>/.openminion/browser-playwright/artifacts/*` created at bootstrap when cwd differs from OPENMINION_HOME. |
| 783 | 0.1.22 | 1 | 0 | high | final | Real LoopCache, the issue's three stale cases plus a positive control. Handles both `invalidate_for_write` and `invalidate_for_tool`. |
| 784 | 0.1.22 | 1 | 0 | high | being revised | Private matcher `_direct_tool_request_name`: "run time estimates..." gives "time" on 0.1.22 and None on 0.1.27. `tool time now` control kept. |
| 790 | 0.1.23 | 1 | 0 | high | final | Corrected in 1ef4a71 to test the accepted fix (#802): a 359,999-char stdout gives `truncation.fields` with `kept` 1200 and `total` equal to the length, and a small output gives no `truncation` key. BUG on 0.1.23, FIXED from 0.1.24. The fixed 1200 cap and the unwired knob are intended. |
| 803 | 0.1.23 | 1 | 0 | high | final | Calls `Agent._coerce_output` directly: json_invalid on 0.1.23, missing summary on 0.1.27. |
| 805 | 0.1.23 | 1 | 0 | high | final | `memctl search test` in a fresh home: FileNotFoundError memory.yaml on 0.1.23, rc=0 on 0.1.27. |
| 813 | 0.1.23 | 1 | 0 | high | final | file.mkdir/file.copy are not registered on 0.1.23. On 0.1.27 they are registered, create a dir and copy matching bytes. |
| 821 | 0.1.23 | 1 | 0 | high | being revised | All 4 reporter URLs crash or come back SSRF_BLOCKED on 0.1.23, and INVALID_URL on 0.1.27. No network reached. |
| 823 | 0.1.23 | 1 | 0 | high | being revised | Success-no-rc, None rc, Failed rc=0 and missing Status. The Failed rc=-1 sentinel case is not checked. |
| 824 | 0.1.23 | 1 | 0 | high | final | 0.1.23 output matches the issue exactly. 0.1.27 purges only past_pos_offset. |
| 825 | 0.1.23 | 1 | 0 | high | final | Compares symbol names, not paths, so Windows separators don't matter. |
| 826 | 0.1.23 | 1 | 0 | med | final | Defect 1 only (diff statuses). The carry-forward field-loss and validation defects are not tested. |
| 827 | 0.1.23 | 1 | 0 | high | being revised | 4 of 5 sub-bugs (keyword column, mixed rows, `../` path, fatal verification). Pragmas are not checked. |
| 857 | 0.1.24 | 1 | 0 | high | being revised | Finds the temp dir by listing the temp folder, not through private `_temp_root`. |
| 868 | 0.1.24 | 3 | 0 | med | being revised | The scope function arrived with #860, so rc=3 on 0.1.24 is correct. 0.1.25 gives rc=1 (peer field erased), 0.1.26 and 0.1.27 give rc=0. Only the entry case is checked. |
| 874 | 0.1.24 | 1 | 0 | high | being revised | Echo config with `default_channel` removed: `Agent.run` raises "inbound authenticity denied" on 0.1.24 and completes on 0.1.27. |
| 891 | 0.1.24 | 1 | 0 | high | final | `sessions timeline` parse, `session` alias, --limit/--json and the unknown-session message. `/timeline` slash not checked. |
| 905 | 0.1.24 | 1 | 0 | med | being revised | Blocked-outcome path only (`_maybe_close_from_blocked_outcome` with a raising judge gives `closure.verdict=unverified`). |
| 907 | 0.1.24 | 1 | 0 | high | final | The factory rejects "pyodide", neither package exports it, and untrusted/none/False markers are set. |
| 910 | 0.1.24 | 1 | 0 | high | being revised | No `list_pending_approvals` on 0.1.24. From 0.1.25 a stored approval.requested is listed, and after approval.resolved it is not. |
| 913 | 0.1.24 | 1 | 0 | med | being revised | No `durable_audit_log` on 0.1.24. On 0.1.27 an intervention_issued event is read back from a second APIRuntime. |
| 915 | 0.1.24 | 1 | 0 | high | final | `memctl consolidate --help` lists all 5 required/optional flags on 0.1.27. No cycle is run. |
| 941 | 0.1.24 | 1 | 0 | high | being revised | `Agent.run` has no `resume` on 0.1.24. On 0.1.27, a second Agent with `resume=True` gets the same thread_id (echo provider). |
| 947 | 0.1.24 | 1 | 0 | high | being revised | --last in help, and a source plus --last is a usage error (rc=2). Which session --last picks is not checked. |
| 950 | 0.1.24 | 1 | 0 | high | final | IntegrityError on 0.1.24, InvalidArgumentError on 0.1.27. |
| 968 | 0.1.25 | 1 | 0 | high | final | Corrected in 1ef4a71 to test the accepted fix (#983): `--help` describes the bare launch only, and `--demo --no-interactive run` with no config exits 2 with "config file not found". BUG on 0.1.25, FIXED from 0.1.26. Keeping the configured provider on `--demo run` is intended. |
| 973 | 0.1.25 | 1 | 0 | med | final | Calls the private `Agent._register_tools_for_run` for parent then child on one APIRuntime. Also checks that a distinct tool with the same name still raises. |
| 1029 | 0.1.25 | 1 | 0 | high | final | Kind "event" on 0.1.25, "approval" on 0.1.27. |

## Not in the matrix (18)

Each issue is listed with its typed reason in `data/golden_skips.json`.

| issue | reason | why |
|---|---|---|
| 446 | NEEDS_SERVICE | needs a live PostgreSQL database (Alembic ledgers, DuplicateTable) |
| 526 | FIX_NOT_IN_WHEEL | accepted fixes #656/#728 are in `examples/` only. The title-bug check is kept in `checks/not_in_wheel/526.py` |
| 527 | FLAKY_UPSTREAM | race that persists `completed` in about half of `submit_turn` + cancel runs. The simpler `Agent.run` path gave 4/4 `failed` on 0.1.15 |
| 557 | NOT_IN_WHEEL | hosted Python 3.11 CI failure in the repo's own tests |
| 639 | NO_PASS_FAIL | design / feature request with no pass or fail behaviour |
| 654 | NEEDS_SERVICE | needs the Kubernetes client and an exec stream |
| 709 | NOT_IN_WHEEL | the validator script and its TSV baseline are repo-only |
| 779 | FIX_NOT_IN_WHEEL | accepted fix #781 is docs-only. The title-bug check is kept in `checks/not_in_wheel/779.py` |
| 797 | NEEDS_MODEL | needs a provider that makes a real tool call plus a turn timeout |
| 1005 | FIX_NOT_IN_WHEEL | accepted fix #1085 is docs and tests only. The title-bug check is kept in `checks/not_in_wheel/1005.py` |
| 1051, 1052, 1107 | NOT_IN_WHEEL | about the repo checkout and its test setup |
| 1054 | NEEDS_SERVICE | needs a real auto-started daemon on fixed port 18789, and the issue asks for a lifecycle decision |
| 1109, 1111, 1113 | NOT_IN_WHEEL | the doc file is not in the wheel, and the issue says the CLI behaviour is intended |
| 1133 | FIX_NOT_IN_WHEEL | accepted fix #1156 is docs-only, and the default `session_id=1` is kept on purpose. The title-bug check is kept in `checks/not_in_wheel/1133.py` |

The checks in `checks/not_in_wheel/` test behaviour the maintainer ruled out of scope. They report BUG on every version, so they stay out of the matrix. See STILL_REPRODUCES.md.
