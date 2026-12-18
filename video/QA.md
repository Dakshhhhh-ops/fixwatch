# Fixwatch film: QA (final_line.mp4, 19 Dec 2026)

Files: `final_line.mp4` (1920x1080, 30 fps, H.264 + AAC, 183.27 s, 5,497 frames, 216 MB) and `final_line_720p.mp4`
(1280x720, 29.6 MB). The agent scene, the model table, the first open-work card and the end card
were rendered again on 19 Dec with the Cortensor Portal run; the other frames are unchanged.

Measured with `qa_video.py final_line.mp4 --limit 300 --scenes film/film.json --vo narration/vo_full.wav`. Where each
claim comes from is in `qa/claims.md`.

## Scenes

| Scene | Start | What |
|---|---|---|
| S00 | 0:00.0 | cold open: the departures board, every row AWAITING RELEASE, then out to the platform |
| S01 | 0:13.0 | the train comes in; the live dashboard on 0.1.10's platform (no voice) |
| S02 | 0:21.9 | FIXWATCH over the line |
| S03 | 0:26.7 | the timetable: row #384 across the wheels, then the control |
| S04 | 0:36.9 | #384's detail card; 1,179 / 1,179 released-wheel runs, sha256 matched |
| S05 | 0:47.8 | 53 of 68 checkable; 53/53 shipped; the CI run |
| S06 | 1:00.5 | the recorded ask run on the Cortensor Portal (oss-20b), ACCEPTED |
| S07 | 1:22.4 | the maintainer digest, 36 of 36 lines match |
| S08 | 1:28.7 | the #1217 reply; the checklist map; 372 items (35 / 126 / 200 / 11) |
| S09 | 1:49.7 | 37 probes, 33 pass today, three never have |
| S10 | 2:06.1 | under the hood; which model did which job |
| S11 | 2:30.7 | recap |
| S12 | 2:41.7 | run on Cortensor, and what is open; 53 evidence / 15 typed reasons; PR #210 and #1217 |
| END | 2:58.3 | end card, 5.0 s |

## Measured

| Check | Target | 1080p | 720p |
|---|---|---|---|
| Integrated loudness | -14 ± 0.5 LUFS | -14.2 | -14.2 |
| True peak | ≤ -1.5 dBTP | -2.0 | -1.9 |
| Frames / duration | 5,497 / 183.27 s | match | match |
| Voice in the file against the voice track | no drift | 5 ms at five points, 0:01 to 2:48 | same |
| Music under the voice, per line | 8 dB or more | 8.5–14.8 dB, median 12.0 | same mix |
| Music under "Fixwatch." | 8 dB or more | 12.9 dB | same mix |
| Captions | equal to the script | `ship/film.srt`, 74 cues, word for word | |
| Black or frozen stretches | none | none flagged | not run |

A geometry check of the whole camera path finds no pillar, lamp or mast within 1 m of the lens in view.

## Stretches with no voice

0:08.9–0:22.5 (the end of the cold open and the train arriving), 0:58.5–1:01.0, 1:47.5–1:50.2, 2:26.7–2:31.2 and
2:55.8 to the end. All are planned.

## Known flaws

- 0:48.5: the camera passes close to the timetable's corner for about 3 frames.
- 0:59.7–1:00.0: the footbridge deck fills the lower part of the frame for a few frames as the camera climbs over it.
- 0:13.2–0:13.6: the join from the cold open is a dissolve behind the headlamp flare, with a faint double image.
- 1:28.7 is the one hard cut, on "Upstream". It is planned.
- Captures keep the date they were taken: the dashboard, CI and #1217 pages say 17 Dec 2026, the checklist map and
  probe pages 18 Dec 2026.

## Not checked

- Nobody has listened to the mix yet; the sound was set by measurement. Listen first to 0:27–0:37 (the re-recorded
  line), 1:17–1:22 (the stop before ACCEPTED) and 2:54–2:59 ("Fixwatch." and the swell).
- The picture was reviewed from sheets and frame strips (`qa/final_sheet_1..3.jpg`, `qa/final_cuts_1..2.jpg`), not in
  real-time playback.
