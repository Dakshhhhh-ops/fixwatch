# Fixwatch film: browser captures

Recorded 17 Dec 2026 with `video/capture.mjs` from `video/shots.json` (`node capture.mjs shots.json`, re-record one
shot with `--only G1`). Headless Playwright Chromium, logged out, public pages only, nothing clicked that changes state.
Every file is 1920×1080, 30 fps CFR, H.264, BT.709 (a 1536×864 CSS layout at dpr 1.25). Event times are seconds from
the clip start; boxes are in 1920×1080 output pixels.

| File | Length | Events log | Used in | What it shows |
|---|---|---|---|---|
| `D1.mp4` | 31.3 s | `D1.events.json` (zoom 1.8 stats strip 68·53·53·36, zoom 4.8 heatmap, hover 9.3 #384 first-fixed cell, click 13.2 #384, zooms 15.0 Verdict "FIXED, first fixed in 0.1.12", 17.5 First wheel + sha256, 20.3 BUG on (control) 0.1.10 to 0.1.11, 22.5 First FIXED run (0.1.12), 25.0 Last BUG run (0.1.11)) | S01, S04 | Live dashboard: stats strip, version matrix, the #384 detail dialog row by row, Escape closes it |
| `D2.mp4` | 23.6 s | `D2.events.json` (click 3.4 "No verification in thread yet", zoom 5.9 count "Showing 36 of 53", click 9.4 "All", zoom 11.5 / 13.1 first-fixed histogram (0.1.24 = 19, 0.1.25 = 15, 0.1.26 = 7), zoom 16.8 "Not checkable from a wheel (15)" table) | S05 | The 36-row filter, the first-fixed histogram, the 15 typed skips |
| `D3.mp4` | 27.4 s | `D3.events.json` (hover 4.0 #474 first-fixed cell, click 7.7 #474, zooms 9.5 Verdict "FIXED, first fixed in 0.1.25", 12.0 First wheel + sha256, 14.5 BUG on (control) 0.1.14 to 0.1.24, 16.6 Thread "Held: async half tracked by #612", 19.0 First FIXED run (0.1.25), 21.4 Last BUG run (0.1.24)) | spare / S08 | Live dashboard: the #474 detail dialog |
| `G1.mp4` | 30.4 s | `G1.events.json` (zoom 2.0 "Per block" table, 4.2 "Probe x version" table, 6.4 / 9.4 / 12.5 the three all-FAIL rows: delegation__subagent_keeps_parent_profile, diagnostics__capability_report_selected_provider, models__custom_provider_error_code_kept; hover 17.3 + horizontal scroll 17.8 to the right end of the matrix; zooms 20.3 / 21.9 / 23.7 the same three rows, FAIL out to the last column) | S09 | BLOCKS_MATRIX.md on GitHub. The matrix is wider than the page and scrolls inside its own box: the first half shows 0.1.10–0.1.14, the second half the right end (column headers are off screen there) |
| `G2.mp4` | 23.7 s | `G2.events.json` (zoom 2.0 totals "Checklist items: 372. 33 covered, 127 partial, 201 gap, 11 hold", 5.4 #384 row, 8.4 #474 row, 12.4 "#474 @tool handler crashes…" heading, 15.4 the #474 checklist table) | S08 | CHECKLIST_MAP.md on GitHub: totals, the #384 and #474 rows, the #474 section |
| `G3.mp4` | 13.3 s | `G3.events.json` (zoom 2.5 Status "Success", 5.6 golden job node (35m 17s), 8.2 blocks-report node) | S05 | CI run 50053945600 (matrix.yml #22): Success, total 36m 10s, 12 artifacts, job graph. "Sign in to view logs" button visible (logged out) |
| `G4.mp4` | 12.1 s | `G4.events.json` (zoom 2.1 paragraph "Yes, this is useful acceptance evidence, …", 5.4 paragraph containing "no bulk closure follows from FIXED counts") | S08 | openminion#1217, the maintainer's (wireindevice) comment. The second zoom box is the whole paragraph; the phrase sits on its 2nd–3rd line, so draw the highlight in the edit |
| `G5.mp4` | 10.0 s | `G5.events.json` (zoom 1.7 title, scroll 4.7) | S12 | PR cortensor/community-projects#210 "[Hackathon #5] feat(apps): add fixwatch (v0.1.0, MIT, openminion==0.1.27)", then the summary and submission checklist |
| `G6.mp4` | 13.0 s | `G6.events.json` (zoom 1.7 title, 4.6 first paragraph, scroll 7.6 to the repro) | S09 | openminion#1258 "[0.1.27] capability_report() marks the provider serving turns as disabled…" |
| `G7.mp4` | 13.0 s | `G7.events.json` (zoom 1.7 title, 4.6 first paragraph, scroll 7.7 to the repro) | S09 | openminion#1259 "[0.1.27] A provider raising the public openminion.ProviderError(code=...) loses its code and details, and the call is retried 9 times" |

Notes
- GitHub pages carry the logged-out top bar (Sign in / Sign up) until the page scrolls; nothing private is on screen.
- The GitHub blob pages use a 1536 CSS layout with the file tree on the left; zoom on the event boxes rather than
  playing them full frame.
- Every shot's contact sheet was checked; G1 was re-recorded once to add the horizontal scroll to the dev column.
- Other files in this folder (`384*.jsonl`, `extract_*.json`, `refusals.json`, `record_run.py`) belong to the S06
  terminal replay, not to these captures.
