# Golden checks: hand-verified results

Ran on Windows 11, Python 3.12, one run per cell via `runner.run_once`. Reported version = the latest PyPI release before the issue's createdAt.

| issue | reported version | rc on reported | rc on 0.1.27 | confidence | note |
|---|---|---|---|---|---|
| 474 | 0.1.14 | 1 | 0 | high | positional-only TypeError on 0.1.14, returns 5 on 0.1.27 |
| 612 | 0.1.18 | 1 | 0 | high | coroutine repr on 0.1.18, `{"result": 5}` on 0.1.27; uses keyword params so it does not depend on #474 |
| 821 | 0.1.23 | 1 | 0 | high | all 4 reporter URLs crash or come back SSRF_BLOCKED on 0.1.23, INVALID_URL on 0.1.27; no network reached |
| 823 | 0.1.23 | 1 | 0 | high | covers Success-no-rc, None rc, Failed rc=0 and missing Status; the Failed rc=-1 sentinel case is not checked |
| 824 | 0.1.23 | 1 | 0 | high | 0.1.23 output matches the issue exactly; 0.1.27 purges only past_pos_offset |
| 825 | 0.1.23 | 1 | 0 | high | compares symbol names, not paths, so Windows separators don't matter |
| 826 | 0.1.23 | 1 | 0 | med | checks only defect 1 (diff statuses); the carry-forward field-loss and validation defects are not tested |
| 857 | 0.1.24 | 1 | 0 | high | finds the temp dir by listing the temp folder, not through private `_temp_root` |
| 950 | 0.1.24 | 1 | 0 | high | IntegrityError on 0.1.24, InvalidArgumentError on 0.1.27 |
| 1029 | 0.1.25 | 1 | 0 | high | kind "event" on 0.1.25, "approval" on 0.1.27 |
| 1133 | 0.1.26 | 1 | 1 | high | still present on 0.1.27: `session_id: int = 1` is unchanged in `base/config/providers.py`, so the label is correct |

Dropped: **797** (a turn that times out mid-tool-call breaks the session). Reproducing it needs a model provider that issues a real tool call plus a turn timeout. Faking a provider (a local OpenAI-compatible server) would be version-fragile and against the no-provider rule.
