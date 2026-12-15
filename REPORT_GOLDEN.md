# Fixwatch report

Open `status:awaiting-release` issues in OpenMinion/openminion: **68**. Checks that ran: **11**. No check, with a typed reason: **0**.

| Verdict | Issues |
|---|---|
| FIXED | 10 |
| STILL_REPRODUCES | 1 |

**Fixed in a released wheel but still labelled awaiting-release: 10.**

## Matrix

Each cell is 3 runs: ok = fixed behaviour all 3 times, BUG = bug all 3 times, ~ = runs disagreed, err = check could not run, blank = not tested.

| Issue | Verdict | First fixed in | 0.1.14 | 0.1.15 | 0.1.16 | 0.1.17 | 0.1.18 | 0.1.19 | 0.1.20 | 0.1.21 | 0.1.22 | 0.1.23 | 0.1.24 | 0.1.25 | 0.1.26 | 0.1.27 | dev |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [#474](https://github.com/OpenMinion/openminion/issues/474) @tool handler crashes with TypeError for functions with posi | FIXED | 0.1.18 | BUG | BUG | BUG | BUG | ok | ok | ok | ok | ok | ok | ok | ok | ok | ok | ok |
| [#612](https://github.com/OpenMinion/openminion/issues/612) tools: async @tool handlers are never awaited; the tool resu | FIXED | 0.1.19 |  |  |  |  | BUG | ok | ok | ok | ok | ok | ok | ok | ok | ok | ok |
| [#821](https://github.com/OpenMinion/openminion/issues/821) fetch URL policy crashes or misclassifies malformed IPv6 URL | FIXED | 0.1.24 |  |  |  |  |  |  |  |  |  | BUG | ok | ok | ok | ok | ok |
| [#823](https://github.com/OpenMinion/openminion/issues/823) SSM transport can leave dispatched attempts unfinished or ma | FIXED | 0.1.24 |  |  |  |  |  |  |  |  |  | BUG | ok | ok | ok | ok | ok |
| [#824](https://github.com/OpenMinion/openminion/issues/824) memory: purge_soft_deleted compares expires_at as text, dele | FIXED | 0.1.24 |  |  |  |  |  |  |  |  |  | BUG | ok | ok | ok | ok | ok |
| [#825](https://github.com/OpenMinion/openminion/issues/825) context: RepoMapCache.refresh drops all subdirectory symbols | FIXED | 0.1.25 |  |  |  |  |  |  |  |  |  | BUG | BUG | ok | ok | ok | ok |
| [#826](https://github.com/OpenMinion/openminion/issues/826) session: diff_session_branches hashes session_id/timestamps  | FIXED | 0.1.24 |  |  |  |  |  |  |  |  |  | BUG | ok | ok | ok | ok | ok |
| [#857](https://github.com/OpenMinion/openminion/issues/857) session: SQLiteSessionStore(":memory:").close() leaks tempor | FIXED | 0.1.25 |  |  |  |  |  |  |  |  |  |  | BUG | ok | ok | ok | ok |
| [#950](https://github.com/OpenMinion/openminion/issues/950) memory: re-superseding an already-superseded record raises r | FIXED | 0.1.26 |  |  |  |  |  |  |  |  |  |  | BUG | BUG | ok | ok | ok |
| [#1029](https://github.com/OpenMinion/openminion/issues/1029) cli(timeline): build_timeline does not project durable appro | FIXED | 0.1.26 |  |  |  |  |  |  |  |  |  |  |  | BUG | ok | ok | ok |
| [#1133](https://github.com/OpenMinion/openminion/issues/1133) Cortensor provider: default session_id=1 makes the doctor se | STILL_REPRODUCES |  |  |  |  |  |  |  |  |  |  |  |  |  | BUG | BUG | BUG |

## Evidence

Every cell's exit codes, durations, output tails and output hashes are in `results/golden/<issue>.json`, with the check script's hash. Re-run any cell: `fixwatch matrix --issue N --versions X`.

Host: Windows-11-10.0.26300-SP0, checks run on Python 3.12 (uv).
