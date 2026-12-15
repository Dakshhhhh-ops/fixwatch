# Golden checks, batch B3: hand-verified results

Ran on Windows 11, Python 3.12, one run per cell via `runner.run_once`. Reported version = the latest PyPI release before the issue's createdAt.

Each B3 script sets `sys.excepthook` to exit 3, so an import error or crash on an old version counts as "could not run", not as a BUG.

| issue | reported version | rc on reported | rc on 0.1.27 | confidence | note |
|---|---|---|---|---|---|
| 751 | 0.1.21 | 1 | 0 | high | in-process `APIRuntime.tool_schema_report("time.now")` (what the daemon's `/v1/tools/<name>/run` resolves): None on 0.1.21, resolves on 0.1.27. No daemon or port used |
| 752 | 0.1.21 | 1 | 0 | high | AttributeError traceback on 0.1.21; rc=2 usage on 0.1.27 |
| 779 | 0.1.22 | 1 | 1 | med | still present on 0.1.27 and dev: both fields are declared and parsed, but nothing outside base/config reads them. Static scan |
| 783 | 0.1.22 | 1 | 0 | high | real LoopCache, the issue's three stale cases plus a positive control; the API changed (`invalidate_for_write` became `invalidate_for_tool`) and both are handled |
| 784 | 0.1.22 | 1 | 0 | high | real matcher `_direct_tool_request_name` (private); "run time estimates..." -> "time" on 0.1.22, None on 0.1.27; `tool time now` control kept |
| 790 | 0.1.23 | 1 | 1 | med | partly fixed in 0.1.27: the tool message now carries the original length (truncation payload), but the cut is still a fixed 1200 and `agent_loop_tool_result_max_chars` is still not wired to the converter. Knob part is a static scan |
| 803 | 0.1.23 | 1 | 0 | high | calls `Agent._coerce_output` directly: json_invalid on 0.1.23, missing summary on 0.1.27 |
| 805 | 0.1.23 | 1 | 0 | high | `memctl search test` in a fresh home: FileNotFoundError memory.yaml on 0.1.23, rc=0 on 0.1.27 |
| 813 | 0.1.23 | 1 | 0 | high | file.mkdir/file.copy not registered on 0.1.23; on 0.1.27 they are registered, create a dir and copy matching bytes |
| 868 | 0.1.24 | 3 | 0 | med | the scope function does not exist in 0.1.24 (it came with #860), so rc=3 there is correct. 0.1.25 gives rc=1 (peer field erased), 0.1.26 and 0.1.27 give rc=0. The peer commit is injected at `get_latest_checkpoint`; the checkpoint model is stubbed. Only the entry case is checked |
| 891 | 0.1.24 | 1 | 0 | high | `sessions timeline` parse, `session` alias, --limit/--json, and the unknown-session message. `/timeline` slash not checked |
| 905 | 0.1.24 | 1 | 0 | med | blocked-outcome path only (`_maybe_close_from_blocked_outcome` with a raising judge -> `closure.verdict=unverified`); the success path is not checked |
| 907 | 0.1.24 | 1 | 0 | high | factory rejects "pyodide", neither package exports it, and untrusted/none/False markers are set |
| 910 | 0.1.24 | 1 | 0 | high | no `list_pending_approvals` on 0.1.24; from 0.1.25 a stored approval.requested is listed, and after approval.resolved it is not. Live TurnHandle writing the events is not checked |
| 913 | 0.1.24 | 1 | 0 | med | no `durable_audit_log` on 0.1.24; on 0.1.27 an intervention_issued event is read back from a second APIRuntime. Does not check that the kill switch writes the event |
| 915 | 0.1.24 | 1 | 0 | high | `memctl consolidate --help` lists all 5 required/optional flags on 0.1.27; no cycle is run |
| 947 | 0.1.24 | 1 | 0 | high | --last in help, and a source plus --last is a usage error (rc=2). Which session --last picks is not checked |
| 968 | 0.1.25 | 1 | 1 | high | still present on 0.1.27 and dev: `run.py` never reads `args.demo`. The ollama base_url is set to 127.0.0.1:9 in config, because `OLLAMA_BASE_URL` alone is ignored and the run would reach a real local Ollama |
| 1005 | 0.1.25 | 1 | 1 | high | still present on 0.1.27: 181 tools published with an empty include list vs 9 for `time.*`, the same numbers as the issue |

## Dropped

- **1051, 1052, 1107**: repo/test-infra issues. They are about the git checkout, not the wheel.
- **1054** (daemon outlives a deleted home): needs the SDK to auto-start a real daemon on the fixed port 18789, a provider stub, and deleting the home under a running daemon. It would clash with parallel runs, and the issue asks for a lifecycle decision rather than reporting one defined bug.
- **1109, 1111, 1113** (docs): `docs/system-operations.md` and `examples/skills/.../SKILL.md` are not in the wheel's RECORD. The CLI behaviour each issue describes is the intended one ("no CLI change"), so there is nothing in the wheel to check.
