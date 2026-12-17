# Fixwatch film: QA (final.mp4, 18 Dec 2026)

Files: `final.mp4` (1920x1080, 30 fps, H.264 + AAC, 170.3 s) and `final_720p.mp4` (24.3 MB).
Measured with `qa_video.py final.mp4 --limit 300 --scenes film/film.json --vo narration/vo_full.wav` and with the
rival benchmark script (`measure.py`, output in `qa/measure/measure.json`).

Changes since the 17 Dec cut (164.1 s):
- s08c re-voiced with the repo's CHECKLIST_MAP totals: "372 items: 35 covered, 126 partial, 200 gaps, 11 on hold."
  Voice, captions, wall cues and picture now agree.
- New line s10c over the model-to-job table: "On a hosted model, the same agent wrote checks for three issues. Plain
  code confirmed each one." The table gained a row `gpt-4.1-mini (OpenAI) · extractor, 5 issues · 3/5 proved by
  plain code`, and the qwen3:8b extractor row reads `extractor · 0 proved · CANNOT_REPRODUCE (#384)`. S10 hold cut
  from 4.6 s to 3.5 s because the table is now on screen under the voice.
- The recap line "A model's unproven script, refused." carries a label: `#766: agent accepted its check · matrix:
  ERROR from 0.1.23 → INCONCLUSIVE` (from `video/capture/openai_matrix_766.run.json`).
- build_data.py: the #384 extractor row reads the local log (`data/*.ollama.json`, the files the hosted run moved it
  to), and the probe count keeps only the Linux CI-run probes (36; the 37th, the 413 probe, ran on Windows only),
  matching the voice's "36 probes". Its date "16 Dec 2026" is pinned, because the file mtimes now say 17–18 Dec.
- Whisper put three cue words up to 0.4 s off; they were snapped to the measured voice onset (All 39.69 s,
  ACCEPTED 67.34 s, Every 138.19 s) before refit, so the drop, the flap stop and the lift land on the word.
- AAC pushed the mix to -1.3 dBTP, so the master went through an alimiter pass (limit 0.76, 4x oversampled) before
  the final mux.

## Scene timestamps

| Scene | Start | What |
|---|---|---|
| S01 | 0:00.0 | live dashboard, 68 awaiting release |
| S02 | 0:08.9 | FIXWATCH wordmark |
| S03 | 0:13.7 | board: row #384 across the wheels |
| S04 | 0:23.9 | #384 dialog; 1,179 / 1,179 sha256 on screen |
| S05 | 0:34.8 | 53 of 68 checkable; All 53 shipped (drop); CI run |
| S06 | 0:47.5 | recorded ask run (qwen3:8b, local Ollama); flap lands on ACCEPTED |
| S07 | 1:09.4 | maintainer digest, 36 of 36 lines match |
| S08 | 1:15.7 | #1217 reply; CHECKLIST_MAP; 372-flap wall (35 / 126 / 200 / 11) |
| S09 | 1:36.7 | 36 probes, 33 pass, 3 never have |
| S10 | 1:53.1 | under the hood; gate stops CANNOT_REPRODUCE (#384); model-to-job table with the gpt-4.1-mini row |
| S11 | 2:17.7 | recap; #766 label under "refused" |
| S12 | 2:28.7 | not done yet; 53 EVIDENCE / 15 TYPED REASON; PR #210 next to the #1217 reply |
| END | 2:45.3 | end card, 5.0 s |

## Against research.md §8

| Metric | Rival median | Target | final.mp4 (18 Dec) | 17 Dec cut | |
|---|---|---|---|---|---|
| Length | 2:46 | 2:45–3:05 | 2:50.3 | 2:44.1 | ok, now inside the band |
| Product on screen | 0:22 | ≤ 0:02 | 0:00 (dashboard is frame 1) | 0:00 | ok |
| First proof number | 0:50 | ≤ 0:45 | 0:29.1 "1,179 / 1,179 sha256 matched"; "All 53" at 0:39.7 | 0:29.1 / 0:39.4 | ok |
| Refusal on screen | 1:40–1:50 | ≤ 1:25 | 2:03.8 (gate stops CANNOT_REPRODUCE), table at 2:07.9, #766 label at 2:22.4 | 2:03.6 | misses, as before |
| wpm in speech span | 125 | 130–145 | 120 (measure.py), 115 overall | 118 | slower than target; voice is fixed |
| Fastest line | — | ≤ 160 wpm | s03b about 233 wpm; new s10c 178 wpm (best of 10 takes) | s03b 190–233 | two fast lines |
| Integrated loudness | -14.6 | -14.0 ± 0.5 | -14.2 LUFS (720p: -14.2) | -14.5 | ok |
| True peak | — | ≤ -1.5 dBTP | -2.3 dBTP (720p: -2.0) | -1.9 | ok |
| Music under voice | -12.1 dB | 10–12 dB under | mix unchanged (bed gain -10 dB, ducked under voice); speech -15.8 dB vs gaps -19.7 dB | gaps 4.0 dB below speech | needs ears |
| Cuts/min by quarter | 3.3/4.3/4.3/6.6 | ≥ 8/8/8/12 | 28.2 / 25.4 / 14.1 / 19.7 (63 shots, median 2.1 s) | 29.2 / 24.9 / 14.6 / 23.4 | ok |
| Cuts on the beat | 5/7 | ≥ 60% | 18/62 (29%) | 14/63 (22%) | misses: cuts follow the voice |
| Longest static hold | 6.5 s | ≤ 2.0 s | 3.4 s (end card at 2:46.8); qa_video also flags 2.5 s+ holds at 0:44.4, 0:50.1, 0:54.6, 1:01.8, 2:05.0 | 3.3 s | misses by about 1 s |
| Model named while it works | #91 only | S06 and S07 | S06 strip and S07 pill as before; S10 table names qwen3:8b and gpt-4.1-mini per job | same | ok |
| End card | 4 of 5 | ≥ 4 s | 5.0 s | 5.0 s | ok |
| Longest shot | — | ≤ 5 s | 14.6 s (S09 probe sweep into S10, one 3D shot with internal flips) | 14.6 s | detector counts it as one shot |

The 0.6 s music cut is at 1:06.75–1:07.35; the flap lands on "ACCEPTED" at 1:07.34 (measured voice onset). The music
drop is at 0:39.69 on "All", the lift at 2:18.09 (recap "Every" at 2:18.19), the swell at 2:42.09 ("Fixwatch." at
2:42.14).

## Voice gaps flagged by qa_video

- 0:45.5–0:48.0, the S05 hold over the histogram into S06. This hold was added for reading.
- 1:34.5–1:37.2, the end of the wall pull-back into S09.
- 2:13.7–2:18.2, the end of the model-to-job table (3.5 s hold), then the recap riser.
- 2:42.8–2:50.3, after "Fixwatch.", then the end card.

## Seconds that need human ears

- 0:39.7: the drop on "All 53".
- 1:05.0–1:08.0: the spin, the 0.6 s music cut, then the slam with the low thud on "ACCEPTED".
- 0:19.9–0:23.3: s03b, the fastest line.
- 2:07.8–2:14.0: s10c, the new line (178 wpm), over the table.
- 2:17.7–2:25.0: the recap lift and the #766 label (on screen 2.7 s; check it reads).
- 2:41.8–2:43.0: "Fixwatch." and the swell.
- The whole mix for music under the voice. It was set by measurement only.

## Claims to verify

- S08 voice and wall now both say 372 / 35 / 126 / 200 / 11 (CHECKLIST_MAP.md, 18 Dec). The G2 capture still shows
  the old totals and is labelled "captured 17 Dec 2026".
- S10 gpt-4.1-mini row: 5 issues from `video/capture/openai_extract_*.run.json`, 3 proved from
  `openai_agree.run.json` ("3/4 verdicts agree"; #474 never produced a check). README "Extractor result so far".
- S11 #766 label: `openai_extract_766.run.json` (READY, exit 1 on 0.1.22) and `openai_matrix_766.run.json` (ERROR from
  0.1.23, INCONCLUSIVE).
- The README now cites CI run 50109072892, and the S10 slab shows it. The S05 CI page capture (G3) shows the earlier
  run 50053945600 on d9ae7d9, so its label now names that run (`readme.g3Run`) instead of the README's newest run.
  The S01 dashboard capture and the thumbnail made from it also show 50053945600; both are dated 17 Dec captures.
- The S06 terminal prints "6 LLM calls, 134.3 s" (agent time, from the run's own output). The strip and the flap
  caption show the command's 152.7 s wall time, labelled "wall time".
