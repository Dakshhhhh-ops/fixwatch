# Fixwatch film: music and effects

## The track

`audio/music_edit.wav` is 183.0 s, 48 kHz stereo, peak -1.5 dBFS, about -20.5 LUFS before the mix. It is composed in code
by `audio/music.py` (variant `departures`): a muted synth pluck ostinato over a soft sub pulse at **100 bpm**, 4/4
(bar 2.4 s, beat 0.6 s), with a slow detuned pad and a dull tick. Under the story it sits in A minor (Am F C G).
From the drop it moves to warmer sevenths (Fmaj7 Cmaj7 G7 Am7), lifts to C major (C G Am F) under the recap, and
resolves on Cmaj7 under "Fixwatch." It has no piano, cello or glass, as direction.md §5 asks. Layers follow the
energy values in `sound_map.json`: sub and pad, then the pluck from energy 2, ticks from 3, kick on 1 and 3 from 4,
four on the floor plus a lead at 5.

The whole tune is written to the film, so the "edit on bars" is the composition itself. Bar lengths are fixed
and the grid is anchored to the drop.

| marker | film time | bar | what happens |
|---|---|---|---|
| first downbeat | 0.10 s | 0 | 2 s fade in; pad, sub and soft pluck |
| pre-drop dip | 48.10–50.50 s | 20 | second half of the bar thins out (-35.6 dB against -17.5 after); the riser SFX owns it |
| **drop** | **50.50 s** | 21 | first full drop exactly on "All 53 already shipped" (+18 dB step, kick enters) |
| refusal cut | 84.50–85.10 s | (mid bar 35) | digital silence (measured -240 dB), then a 1.2 s fade back in under "So Fixwatch refuses it" |
| recap pickup | 150.70 s | beat 4 of bar 62 | kick and lead note on the recap's first word |
| **lift** | **151.30 s** | 63 | C major, four on the floor, lead line (+2.7 dB on the bar before) |
| swell / resolve | 175.30 s | 73 | Cmaj7 rings out; +2 dB gain swell peaks at "Fixwatch." (176.0 s) |
| end | 179.0–183.0 s | — | 4 s fade to silence |

Bar n starts at `0.10 + 2.4 × n` s. Every bar start is in `beats_music_edit.json`, and the grid is in
`music_edit.grid.json`.

## Candidates (all composed, CPU only, no downloads)

| candidate | bpm | fit at its composed alignment | drop step | recap step | verdict |
|---|---|---|---|---|---|
| **departures** | 100 | **+0.72** | **+5.1 dB** | +3.9 dB | **chosen** |
| nighthall (darker, D-minor feel, sparse) | 92 | +0.69 | +4.0 dB | +2.9 dB | too soft at the drop |
| clockwork (16th plucks, brighter) | 108 | +0.47 | +3.2 dB | +4.6 dB | busy under dense narration; its ticks fight the flap clacks |

`music_fit.py` on its own scored clockwork +0.74 at a 2.76 s offset and departures +0.61 at 3.13 s. Those offsets
would move the drop off "All 53", and these tracks are composed to start at 0. The fit at offset 0 is the score that
counts, and departures wins it. It also has the biggest drop step and matches the 100 bpm that direction.md names.
The rejected renders were deleted; their `beats_*.json` and `*.grid.json` are kept in `audio/cand/`.

**Listen before the mix:** 48–52 s (dip, then drop), 83–87 s (clatter, hard stop, silence, return),
148–156 s (pickup and lift), and 172–183 s (swell and resolve). The work was checked by measurement only.

## Licence

Everything is original. The music and every effect are synthesised in numpy, with no samples, soundfont or
downloaded audio, and `audio/LICENSES.csv` lists them as original work. No attribution is owed and Content ID
has nothing to match. No outside assets are used.

## Effects

- `sfx_synth.py kit audio/sfx` builds the stock kit: whoosh, whoosh_heavy, click, tick, riser, hit, ping, chime,
  shimmer and flash.
- `python audio/flap_sfx.py audio/sfx` builds the motif kit:
  - `flap` is one card hitting its stop: a wooden click plus a latch tick 14 ms later. `flap_soft` is a darker,
    quieter version for per-cell flips.
  - `flap_cascade` is the signature transition: 30 flaps over 0.6 s, panned left to right with the diagonal wave.
    Cue it with `"align": "start"` on the transition's first frame.
  - `flap_spin` lasts 2.3 s and accelerates. Cue it with `"align": "end"` on the hard stop.
  - `flap_hard_stop` is a heavy low clack plus a metal latch, with no tail, so the 0.6 s silence is truly silent.
  - `low_thud` is the sub thud under "refuses it". `slab_thunk` covers the S10 slabs and `gate_knock` the
    blocked packet.
- The cue plan is `audio/sfx_cues.plan.json`: 30 cues at the sound map's estimated times, each with a reason. It
  test-rendered cleanly through `sfx_synth.py track`. It is a plan, not the final track.

**The final track.** After `vo_timeline.py` writes the scene durations, add the flap one-offs to each scene's
`"sfx"` list in `film/film.json`, with times relative to the scene start, as in the plan. Set `riserInto: true`
on S05's "All 53" scene and on S11. Then run:

```
python <skill>/scripts/cues_from_film.py video/film/film.json --captions <captions.json> --write
python <skill>/scripts/sfx_synth.py track sfx_cues.json audio/sfx_track.wav
```

Keep the S06 trio together: `flap_spin` (end) and `flap_hard_stop` on `refusal_stop`, and `low_thud` on
`refusal_thud`. Set effects 6–12 dB under the voice.

## Re-cut once the voice timeline is fixed

1. Update `video/sound_map.json` from `narration/timeline.json`: set `duration`, each beat's `t`, the
   `hits.all_53` time (the word "shipped"/"All 53"), `hits.recap`, `hits.fixwatch`, and the `silences[0].t`
   refusal stop.
2. Re-render. It takes about 2.5 min on CPU and needs no GPU:
   `cd video/audio && python music.py departures ../sound_map.json music_edit.wav`
   The drop lands exactly on `hits.all_53`, because the grid is re-anchored there. The lift snaps to the bar
   nearest `hits.recap`, with a pickup on the beat nearest it. The swell snaps to the bar nearest
   `hits.fixwatch`. The silence is cut wherever `silences` says. The printed JSON gives the new bar times.
3. Re-run `beat_map.py music_edit.wav --out beats_music_edit.json` (set `PYTHONIOENCODING=utf-8` on Windows, or its
   energy print crashes after the JSON is written). Check that the drop is near `hits.all_53` and the lift near
   `hits.recap`.
4. If the lift lands more than about 1 s from the recap line, nudge a scene by up to half a bar (1.2 s) instead of
   changing the music.
5. In the mix, keep the music 8–12 dB under the voice and add +1–4 dB under the end card. Master to -14 LUFS with
   true peak at or below -1.5 dBTP.

## The cold open (S00, rebuilt 18 Dec, 13.0 s)

The film opens with a 13.0 s cold open: one continuous 3D camera take that shows only the problem. The voice comes
in at 1.3 s with the first two narration lines (s01a "Sixty-eight OpenMinion issues are labelled awaiting release",
s01b "Which of those fixes are already in the package you installed?"); their `scene` in `narration.json` is S00.
There is no music in the hook: `mix.json` starts `music_edit.wav` at S01's start (13.0 s), so it can come in softly
on the platform shot. Effects come from S00's `"sfx"` list in `film/film.json`, all quiet (at least 12 dB under the
voice in every voiced 0.25 s window, measured). The flap sounds are built from the same flip plan as the picture
(`film/src/scenes/hook/plan.json`, written by `film/scripts/hook_plan.py`):

```
python film/scripts/hook_plan.py          # from video/: flip plan (only if the board data or timing changes)
VIDEO_TOOLS=<skill>/scripts python audio/hook_sfx.py audio/sfx
```

- `hook_room` (-27 dB): the hall's low air, thinning to open-air night as the camera goes out the arch.
- `hook_macro` (-12 dB): #384's first flicks; on "installed?" (8.32 s) the latch lets go, the leaf knocks once as it
  catches half-way, then a few faint irregular ticks while it hangs. The hook goes quiet here on purpose.
- `hook_clatter` (-21 dB): the rest of the board settling onto AWAITING RELEASE, soft and wide, panned by board x.
- `hook_air` (-26 dB): the one soft air move, as the camera passes the arch (about 12.0 s). No pitch sweep.
- `hook_rail` (-24 dB): a faint rail hum rising on the platform, a train far down the line.

No whooshes, risers, hits, booms or flashes in the hook.

Timing: `film/scripts/hook_shift.py` re-runs vo_timeline and re-times the voice, timeline.json, captions,
karaoke.ass and both .srt files from the `*.before_hook.*` originals (never from already-shifted files), and sets
`mix.json` (duration, music start = S01 start, music end). S01 currently has no voice of its own; when its length
changes, re-run `hook_shift.py` and everything after it moves with it.

If the voice is re-cut: re-run vo_timeline / captions.py, then `hook_shift.py` (restore the `*.before_hook.*`
backups first), then refit.py. Note that refit.py writes `sound_map.json` from the shifted words; if you then
re-render the music from it, set the mix music `start` back to 0, or the music will be late by S00 + S01.

## The line (S01–END): hall stems

S01 to END play on one continuous 3D railway line (`film/src/hall/`). Their sound is two stems, built from the camera
path and the train's schedule, so every cue sits where its source is in the shed:

```
cd film && npx esbuild scripts/hall_cam.ts --bundle --platform=node --outfile=out/hall_cam.cjs && node out/hall_cam.cjs > ../audio/hall_cam.json
cd .. && python audio/hall_sfx.py          # writes audio/hall_sfx.wav, audio/hall_amb.wav, audio/hall_events.json
```

- `hall_sfx.wav`: rail-joint clacks under each bogie (12 m joints, so the rhythm follows the train's real speed),
  one soft horn as the headlamp comes out of the haze, a two-tone chime at four stations only (0.1.10, 0.1.12, 0.1.14,
  dev), each station sign's #384 flap as the train pulls in, the boards' flap cascades (pitch, level and count
  vary), and a synthetic hall reverb on every flap (more send with distance). One low whoosh in the whole line
  (the S03 whip-pan); no risers, hits or chimes as stingers.
- `hall_amb.wav`: warm room tone, the train's rumble (speed × nearness), and sparse distant flap clatter from the
  hanging boards at irregular gaps. It drops out with the music for the 0.6 s stop before "ACCEPTED".
- In `mix.json`, `sfx_track.wav` carries the cold open only (filter `sfx_cues.json` to t < S00's length before
  `sfx_synth.py track`), and the two stems are added as `{"file": "audio/hall_sfx.wav", "at": 0, "gain_db": -2}` and
  `{"file": "audio/hall_amb.wav", "at": 0, "gain_db": -4}`.

## The mix for `final_line.mp4` (18 Dec)

- `mix.json` is the source: voice, the music bed in five overlapping pieces of the same take, and the three effect
  stems. The bed stays on its bar grid; the pieces only change its level.
- The music drops under "Fixwatch." (174.4–176.5 s at -25 dB) and swells straight after it. Measured there: 12.9 dB
  under the voice. Over every line after the cold open the gap is 8.5–14.8 dB, median 12.0 dB.
- s03a was re-recorded ("One check per issue. Three runs on every wheel since the report, plus dev.") in the same voice.
  Only its silences were trimmed, so every later cue keeps its time.
- The hall stems were rebuilt from the final camera path, because their panning and levels follow the camera.
- Master: `mix.py mix.json`, then `aresample=192000,alimiter=limit=0.76:level=disabled,aresample=48000`.
