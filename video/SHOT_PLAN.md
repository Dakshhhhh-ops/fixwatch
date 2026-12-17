# Fixwatch film: shot plan

Everything on screen is either a scripted browser capture (`shots.json`, run with `capture.mjs`), a replay rendered
from recorded run files, or built in Remotion. **Nothing has to be recorded by hand.** Two optional human shots
would make the film stronger; both are listed below with exact instructions.

## A. Automated browser capture (no human needed)

`shots.json` (base https://dakshhhhh-ops.github.io/fixwatch/, 1920×1080 at dpr 1.25, light scheme):

| Shot | Page | Used in | Zoom targets |
|---|---|---|---|
| D1 | live dashboard | S01, S04 | stats strip; heatmap; #384 first-fixed cell; click #384 → dialog: Verdict, First wheel + sha256, BUG on (control), First FIXED run, Last BUG run |
| D2 | live dashboard | S05 | "No verification in thread yet" filter + count; first-fixed histogram; the 15 typed skips |
| G1 | BLOCKS_MATRIX.md on GitHub | S09 | both tables, then the 3 all-FAIL probe rows |
| G2 | CHECKLIST_MAP.md on GitHub | S08 | the "Checklist items: 372 …" totals; the #384 row |
| G3 | CI run 50053945600 | S05 | "Success", the golden job, blocks-report |
| G4 | openminion#1217 | S08 | "Yes, this is useful acceptance evidence"; "no bulk closure follows from FIXED counts" |
| G5 | PR #210 | S12 | the PR title |

Run: copy the skill's `scripts/capture.mjs` into `video/`, `npm i -D playwright`, then `node capture.mjs shots.json`.
Check each shot's contact sheet: GitHub pages logged out may show a sign-in banner or reorder the layout, and the
`text=` targets on G3/G4 should be checked once with `--headed`. Re-record any shot that zoomed on the wrong element
with `--only <id>`. Nothing private is on these pages; the dashboard and GitHub pages are public.

## B. Terminal replay of the real extractor run (built, not screen-recorded)

Source files:
- `video/capture/extract_384.json` (being recorded now by `record_run.py`: `{cmd, rc, seconds, lines:[{t, line}]}`).
- `data/traces/384.jsonl` from the same run (the SDK's `run_stream` events: `tool_started` / `tool_completed` for each `try_check`, with `exit_code` and the stderr tail). Copy it to `video/capture/384.run.jsonl` as soon as the run finishes, because the next extractor run overwrites it. The current `video/capture/384.jsonl` is the **previous** run's trace and is the fallback.
- `data/extract_log.json` "384" and `data/refusals.json` "384" for the usage numbers and the verdict reason.

Plan (a bespoke Remotion `Terminal` scene, S06):
1. Window: dark terminal on the off-white ground, Cascadia Mono / IBM Plex Mono 28 px minimum, prompt line
   `> uv run fixwatch extract --issue 384` (the real `cmd` from the JSON, with any user path shortened to `~`).
2. Lines from `extract_384.json` appear at their recorded `t`, merged with the trace's `tool_started` /
   `tool_completed` events (rendered as `try_check(version=0.1.10) … exit_code 1` plus the last stderr line, e.g.
   `ConfigManagerError: config file not found`), then the final verdict line.
3. Time remap: the whole recorded run (`seconds`, about 17 min last time) is compressed into ~18 s of screen time with
   anchors so each `exit_code 1` lands on the word "crash" and the verdict lands on "cannot reproduce". The chip
   `recorded run · compressed Nx` shows N = recorded seconds / screen seconds, computed from the file.
4. Model pill: `qwen3:8b · local Ollama · 6 GB GPU`; usage strip under the window from the log (LLM calls, input
   tokens, minutes), read at render time, never typed.
5. Privacy: replace any `C:\Users\<name>` or home path with `~` before rendering; no tokens appear in these files,
   but grep the JSON for `ghp_`, `github_pat_`, `sk-`, `gsk_` before use.
6. If the new run's outcome differs from CANNOT_REPRODUCE, stop and rewrite S06 (storyboard.md, "The S06 recording").

## C. Optional human shots (only if Daksh has 10 minutes)

### F1 — one line to camera (S12, about 6 s)
The rules say builders "should be able to explain and demonstrate what they built". One line in Daksh's own voice
covers that and replaces the lower third.
- Setup: laptop webcam or phone in landscape at eye level, light in front (a window or lamp behind the camera), quiet
  room, plain background. The laptop with the dashboard open may be in frame.
- Line (two takes, 2 s silence before and after each): "I'm Daksh, a student in India. I built Fixwatch on a laptop
  with a six-gigabyte GPU and free local models."
- Look at the lens. Save as `video/human/F1.mp4`. The narrator's s12b starts ~0.5 s after the last word.

### T1 — 15 s of the real run starting, on his screen (S06, optional)
A real screen recording of `uv run fixwatch extract --issue 384` starting in Windows Terminal (font size 20+, window
1920×1080, nothing else open): the command typed, the `preflight: … num_ctx 12288` line, and Ollama's GPU in Task
Manager rising. It proves the replay is a real local run. Hold 1 s before typing and 2 s at the end. Save as
`video/human/T1.mp4`. Only if a fresh run is started anyway; don't start a 17-minute run just for this.

## Edit order
D1 (S01) → S02 kinetic → board + D1 (S03–S04) → board + D2 + G3 (S05) → terminal replay (+T1) (S06) → digest card (S07)
→ G4 + G2 + flap wall (S08) → G1 (S09) → arch3d (S10) → recap (S11) → board + G5 (+F1) (S12) → end card.
