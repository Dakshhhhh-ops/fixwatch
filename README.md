# Fixwatch

Fixwatch checks whether OpenMinion's "fixed, awaiting release" bugs are actually fixed in the wheels people install. For each issue it runs a small check script on every released `openminion` wheel from the version the bug was reported against up to 0.1.27, plus the `dev` branch, and gives the issue a verdict backed by recorded exit codes. Maintainers get a list of labels that can be cleared (and the release that fixed each one), and users get a straight answer to "is my bug fixed in the version I have?".

Built with the OpenMinion Python SDK (`openminion==0.1.27`) for Cortensor Hackathon #5.

## The problem

OpenMinion labels a bug `status:awaiting-release` when its fix is merged. The label is never cleared after the release ships, so the list only grows: 68 issues are open under it today.

https://github.com/openminion/openminion/issues?q=label%3Astatus%3Aawaiting-release

Nobody can tell from that list which fixes already shipped, which shipped in which version, which are merged on `dev` but missing from every wheel, and which still reproduce.

## Quickstart

Needs [uv](https://docs.astral.sh/uv/) and, for `fetch`, the GitHub CLI (`gh`). The matrix needs no API key and no model.

```bash
git clone https://github.com/Dakshhhhh-ops/fixwatch && cd fixwatch
uv venv
uv pip install -e .

fixwatch fetch                      # open awaiting-release issues -> data/issues.json
fixwatch matrix --source golden     # run the hand-verified checks on every version, 3 repeats each
fixwatch report --source golden     # -> REPORT_GOLDEN.md
```

The extractor agent (writes checks for issues that have none) runs on a local model:

```bash
ollama pull qwen3:8b
openminion setup --provider ollama --model qwen3:8b --no-chat
fixwatch extract --issue 612        # asks before every new script it wants to run
fixwatch matrix --issue 612         # agent-written checks live in checks/agent/
fixwatch report                     # -> REPORT.md
```

`fixwatch extract` without `--issue` walks every issue and resumes where it stopped. `--auto-approve` skips the prompt; only use it in a throwaway sandbox, because the scripts come from public issue text.

## How it works

Each check script follows one contract: exit 1 = the reported bug is present, exit 0 = the fixed behaviour is observed, anything else (crash, timeout, missing dependency) = could not run. A check never counts as fixed or broken when it could not run.

Every cell of the matrix is 3 runs in a cached uv venv for that exact version, each in a fresh temporary directory with `OPENMINION_HOME` pointing at it, so no state leaks between runs or versions. The reported version is the newest PyPI release uploaded before the issue was opened (`releases.json`). Results are saved per issue after every version, so a killed run resumes and a new release only adds its own column.

Checks come from two places:

- **Golden checks** (`checks/*.py`): written and verified by hand against the issue. `checks/GOLDEN_NOTES.md` lists, for each one, the exit code on the reported version and on 0.1.27, a confidence level, and what part of the issue it does not cover.
- **Agent checks** (`checks/agent/*.py`): written by the extractor agent below. A script is accepted only if a recorded `try_check` run of that exact script exited 1 on the reported version. What the model says about its own script is never used.

### OpenMinion SDK workflow (extractor)

```
 data/issues.json
       |
       v  one issue (trimmed: summary, repro, expected, actual; fix proposals dropped)
 +-------------------------------------------------------------+
 | Agent(instructions, tools=[try_check],                      |
 |       session_id="fixwatch-extract-<issue>")                |
 |                                                             |
 |   model writes script ---> try_check(code, version)         |
 |                              @tool(dangerous=True)          |
 |                                    |                        |
 |                                    v                        |
 |                     approval_callback(tool, args, id)       |
 |                       sha256(code) already approved? -> run |
 |                       else show script, ask y/N             |
 |                                    |                        |
 |                                    v                        |
 |                     runner.run_once(script, version)        |
 |                     clean venv + fresh OPENMINION_HOME      |
 |                                    |                        |
 |             exit code, stdout, stderr appended to log       |
 |                                    |                        |
 |   not exit 1? up to 2 feedback turns on the same thread_id  |
 |   with the real output: "your check exited 0, fix it"       |
 +-------------------------------------------------------------+
       |
       v
 decide(issue, version, log, reply)      pure function, no model
   a logged run exited 1 on the reported version -> READY, script saved
   reply ends "REFUSE NEEDS_SECRET|NEEDS_SERVICE|NO_RUNNABLE_REPRO" -> typed refusal
   ran, never exited 1                           -> CANNOT_REPRODUCE
   never ran a check                             -> NO_RUNNABLE_REPRO
       |
       v
 fixwatch matrix -> results/<source>/<issue>.json -> verdict() -> REPORT.md
```

Approved script hashes are stored in `.fixwatch/approved.json`, so re-running an issue does not ask again for a script you already allowed. A `ProviderError` ends the issue with whatever the log holds; it is not retried blindly.

## Verdicts

Computed by `fixwatch/verdict.py` from the per-version outcomes (all 3 runs exit 0 = FIXED, all exit 1 = BUG, a 0/1 mix = FLAKY, anything else = ERROR):

| Verdict | Meaning |
|---|---|
| `FIXED` | The latest wheel shows the fixed behaviour. `first_fixed_in` is the first version of the final unbroken fixed streak. `<=X` means the bug never reproduced on any tested version. The label can be cleared. |
| `STILL_REPRODUCES` | The bug is present on the latest wheel and not fixed on `dev` either. |
| `FIXED_ON_DEV_NOT_IN_WHEEL` | The bug is present on the latest wheel but fixed on `dev`. The label is correct: the fix has not shipped yet. |
| `REGRESSED_THEN_FIXED` | Fixed, broke again in a later release, fixed again on the latest wheel. Both versions are recorded. |
| `FLAKY` | The 3 runs on the latest wheel disagreed. |
| `INCONCLUSIVE` | The check could not run on the latest wheel, or no released version ran. |

## How this differs from

- **openminion-veritas** (LBCron): verifies patches for its own targets. Fixwatch does not pick targets; it takes OpenMinion's own awaiting-release backlog.
- **minion-qa** (driftwork-dev): regression verification of behaviour it defines. Fixwatch starts from the bug reports and asks whether each one is fixed in a shipped wheel.
- **pinbump** ([community-projects #150](https://github.com/cortensor/community-projects/pull/150)): reads the changelog to suggest a version bump. Fixwatch runs code on each wheel instead of trusting release notes.
- **repro-check** ([community-projects #130](https://github.com/cortensor/community-projects/pull/130)): checks a bug-report draft before it is filed. Fixwatch works after the fix is merged.

None of them runs the upstream awaiting-release backlog across every released wheel.

## Results

<!-- RESULTS -->

## Limitations

- Developed and run on Windows 11. The GitHub Actions workflow (`.github/workflows/matrix.yml`) runs the golden matrix on Linux; a check that touches paths or processes can behave differently between the two.
- The extractor runs on a local 8B model (Ollama `qwen3:8b`). It times out on long tool-using turns and often writes a check that does not exit 1. The accept rule keeps bad checks out, but it also means many issues end with no check. See `BUILDING_BLOCKS_TESTED.md`.
- The Cortensor Portal was not tested: no Portal key.
- A check encodes our reading of one issue. Some cover only part of it (listed in `checks/GOLDEN_NOTES.md`). A FIXED verdict means "the behaviour this check looks for is fixed", not that every symptom in the thread is gone.
- Issues that need a live model provider, a secret or an outside service are not checked; the extractor refuses them with a typed reason.
- The reported version is inferred from the issue date, not from what the reporter had installed.

## License

MIT, see [LICENSE](LICENSE).
