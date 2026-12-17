# Research: what winning films do, for an agent / dev-tool QA film

**Method and limits.** The first pass skipped measurements. A second pass on 17 Dec measured five rival films
with ffmpeg + librosa + faster-whisper, all on the CPU. Results are in §6–§8 below. Browser measurements of
YouTube films (film_analyzer.js) were not run. Sources used: the Meta Global AI Hackathon 2026 winner library notes held in the
hackathon-video skill (14 films measured shot by shot), the user's 10 reference films already broken down in the
skill's inspiration.md, and the rival research for this event (`research/rivals.md`, read from PR bodies on
cortensor/community-projects, 17 Dec 2026; rival video lengths are as the PR bodies state them, not measured).
The Meta library artifact itself could not be opened from this session (not found), so only the skill's summary of it
is used.

## 1. This event's past winners

| Event | Winners' films | Source |
|---|---|---|
| Cortensor #1 | One placement confirmed (Cortensor-EurekaAI, 9th). No film found | docs.cortensor.network/.../hackathon-1 ; dorahacks.io/build/30972 |
| Cortensor #2, #3 | Winner lists not found (DoraHacks blocks fetches) | docs.cortensor.network/.../hackathon-2, -3 |
| Cortensor #4 | **No winners**: "none of the submissions met the required level of completeness or closely followed the guidelines" | dorahacks.io/hackathon/1905/winner (search snippet) |

No past Cortensor winner film could be measured. The #4 verdict says what matters most here: completeness against the
checklist. The film's job is to tick the video items plainly (agent running, real model run, result).

## 2. Rival films in this round (as stated in their PRs; not measured)

| PR | Entry | Video length | What it shows (from PR body) |
|---|---|---|---|
| #138 | MinionProbe | 2:10 | 18 probes over 10 blocks, real Groq/Gemini/Gemma, release before/after table |
| #153 | Smokejack | 3:01 | MCP tool risk gate, doctor across SDK versions |
| #177 | Quorum | 2:43 | 3 models vote; split goes to an approval gate; live hosted demo |
| #121 | FlakeScope | 73 s | repeated runs grouped into symptoms |
| #91 | claim-consensus verifier | 4:06 | subagents + publish gate, live grok run |
| #229 | bounty triage | 2:04 | 3 live decisions on real openminion issues |
| #237 | release-pin checker | 2:46 | checksum gap found in another repo |

133 of 149 PRs link a video. Most strong ones sit at 2:00–3:00. None that we read pairs a measured result with the
maintainer's own reply on screen.

## 3. Meta Global AI Hackathon 2026 winners (14 films; the skill's measured notes)

- 10 of 14 ran **2:47–3:00**; the product works on screen **within 10 s**.
- **One artefact carried through the whole film**; one deep loop shown slowly, then a fast breadth montage (8–10 s per extra case).
- **The demo moment is a refusal**: the system catches a planted lie or its own mistake on screen (a false "fixed" claim caught, the agent's first "Finished" rejected, a refit after a failed check).
- Every number sits **beside its baseline in the same frame**; "why not just ask the model?" as its own scene; **provenance labels** (sped up, replay, planted, N of M attempts); misses shown in the same layout as wins.
- The active model **named on screen while it works** (pill or strip), plus a model-to-job table near the end.
- Pace **125–180 wpm**; 125–140 reads credible for technical films. Most winners narrated in their own voice.
- Sound is the open gap: only 3 of 14 near -14 LUFS, most never ducked the music. A riser into a drop on the verdict line, a swell on the close, music 8–12 dB under the voice.
- Weak spots: dense UI full frame with no zoom, static holds over ~15 s, ending without a name card.

## 4. The user's reference films (inspiration.md), the parts that matter here

| Film | Length | Product on screen | Borrow |
|---|---|---|---|
| Comacard | 3:59 | 0:38 | one line per beat, a deliberate silent beat before the reveal, stat cards |
| Meld | 4:34 | 2:17 (too late) | the guard's refusal staged as a moment ("REFUSED" panel) |
| ChronicleAI | 3:29 | 0:00 | the product in a floating window with a big smooth cursor |
| TokenIQ | 3:19 | 1:04 | honest proof label ("in simulations"); a music entrance as a section marker |
| Crossbeam | 3:00 | 1:08 | real documents with lines highlighted; fast finale montage, music lift |

## 5. Five shared patterns, and what this film borrows (one line each)

1. **Product in the first 10 s** → the live dashboard heatmap is the first frame, not a title card.
2. **One artefact carried through** → issue #384 appears in the heatmap, the detail dialog, the checklist map and the extractor's refusal.
3. **The refusal is the demo** → the extractor's model-written script for #384 is refused (CANNOT_REPRODUCE) on screen, from the real recorded run.
4. **Number beside its baseline, with provenance** → "53/53 FIXED" always shown with its BUG control and the "FIXED is not closure" 372-item map; every terminal take labelled "recorded run, compressed Nx".
5. **Real outside proof** → the maintainer's reply on openminion#1217, the green CI run page, PR #210.

Extra, where the field is weak: mastered sound (-14 LUFS, ducked bed, riser on the verdict), zoom on every spoken
number, a name card at the end.

## 6. Measured pass (17 Dec 2026, CPU only)

**What could and could not be measured.**
- **Meta winner films: not measured.** `~/Downloads/meta-winner-films/` does not exist on this machine. I also
  searched Downloads, Desktop, OneDrive, Videos, Documents and D:\ for a folder with "meta" or "winner" in its
  name and found none. The library artifact (YFwnWDVhZfyQU7RmpEhN9Z) returns "not found" through the artifacts
  tool, and its frame URL returns HTTP 403. The only Meta numbers available are the skill's published summary
  in §3. To measure them, put the films back in that folder and run the same script.
- **Rivals measured from direct files:** 5 films, linked in their PR bodies (`gh pr view N -R
  cortensor/community-projects`). They were downloaded, measured, then deleted.
- **YouTube-only rivals: not downloaded.** The lengths below are as their PRs state them:

| PR | Entry | Stated length | Link |
|---|---|---|---|
| #138 | MinionProbe | 2:10 | youtu.be/5aBN0y6YQeA |
| #223 | Gauntlet | not stated | youtube.com/watch?v=Vm4Oh5kgk3Y |
| #153 | Smokejack | 3:01 (1080p60) | youtu.be/ok8g9PHhsXQ |
| #177 | Quorum | 2:43 | youtu.be/RZGtozOtnEk |
| #229 | bounty triage | 2:04 (captions) | youtu.be/QD_oBjQeXTE |
| #194 | MinionTriage | "1–5 min" | youtu.be/J4duOZeUgxs |

**How the measurements were taken.** The script is
a local measurement script (ffmpeg + librosa + faster-whisper).
- Contact sheets: one frame every 2.5 s with the timestamp burned in. I looked at every sheet.
- Cuts: frame-difference spikes at 10 fps. Crossfade pairs less than 0.7 s apart are merged. For #91, which uses
  dissolves the detector misses, the counts come from the sheets.
- Longest static hold: the longest run with a mean frame change under 0.5/255.
- Loudness: EBU R128 integrated LUFS, plus the median short-term loudness for each 10 s window.
- Speech vs gaps: RMS level inside word spans (±0.15 s) against gaps of 0.4 s or longer, with word timings from
  faster-whisper small (int8, CPU).
- Tempo and cuts on the beat: librosa `beat_track`, counting a cut as on the beat if it is within 0.1 s of one.
- Product-first and proof-lands seconds: read off the contact sheets.

## 7. Measured films

| Film (PR) | Length | Product first | Proof lands | wpm (overall / in speech) | Integrated LUFS | Voice vs gaps (dB) | Cuts/min by quarter | Longest static hold |
|---|---|---|---|---|---|---|---|---|
| FlakeScope (#121) | 1:13 | 0:05 terminal replay | 0:32 "Verdict: flaky, 7 of 8" + symptom table | silent, text only | no audio | — | 3.3 / 3.3 / 3.3 / 6.6 | 13.9 s |
| ReleaseGuard (#109) | 1:18 | 0:05 live showcase page | ~0:15 DANGEROUS tool "Blocked by default" in the ledger | silent, text only | no audio | — | 9.2 / 12.3 / 9.2 / 9.2 | 5.9 s |
| Release-pin checker (#237) | 2:46 | 0:22 terminal run | 0:50 `Verdict: FAIL`, 4 downloads without a checksum; 1:27 "model missed Makefile:297, the checker added it" | silent, captions | no audio | — | 2.9 / 4.3 / 4.3 / 4.3 | 14.9 s |
| CorDoctor (#144) | 3:01 | 0:50 CLI output (real workbench UI only at 2:12) | 1:40 "DENY → 0 bytes changed" vs "ALLOW_ONCE → healed" | 130 / 132 | **-14.0** | -15.5 (only 6.6 s of gaps) | 7.9 / 9.3 / 9.3 / 6.6 | 5.0 s |
| Claim verifier (#91) | 4:06 | 1:20 live run terminal (title card 0:30) | 1:50 SSRF guard refuses on screen; 2:15 SUPPORTED 0.975; 2:45 BLOCKED panel | 120 / 123 | **-15.2** | -8.7 (continuous bed) | ~2.9 / 2.0 / 2.9 / 2.9 | 6.5 s by the detector, but slide holds of 10–15 s with only small builds |
| **Median** | **2:46** | **0:22** | **0:50** | **125** (n=2) | **-14.6** (n=2) | **-12.1** (n=2) | **3.3 / 4.3 / 4.3 / 6.6** | **6.5 s** |

Other numbers:
- Short-term loudness is flat in both narrated films. #144 stays between -14.2 and -14.8 in every 10 s window
  and drops to -17.9 on the close. #91 stays between -13.8 and -16.8 and drops to -19.4 on the end card. Neither
  film lifts for a reveal or for the finale.
- Tempo: #144 has no clear bed (librosa reports 125 bpm from the voice), with 16 of 37 raw cuts on the beat. #91
  has a bed at about 144 bpm, with 5 of 7 detected cuts on the beat.

What the sheets show:
- **#91** is the most produced: a dark slide world, an architecture graph built node by node, and a "LIVE MODEL
  RUN · grok-4.6 · recorded live" strip with a real-elapsed clock (00:00 → 07:22) and a "timelapse ×18" label. It
  says "Over seven minutes of real model time, compressed here." It also has a PAUSE / BLOCKED / ONCE triptych, a
  0/10 → 10/10 probe grid that fills in, "We documented what broke", and a three-command reproduce card. But the
  first 80 s pass without the product.
- **#144** is an editorial deck with serif type and alternating dark and light slides. A stat-card row shows
  0 / 502 / 0.00. It has bar charts with a named threshold (0.75), a DENY vs ALLOW_ONCE pair, a before/after JSON,
  and a "Shipped in official PyPI release openminion 0.1.23" card for its merged upstream PR. It is mastered at
  exactly -14 LUFS. The real UI appears only once (2:12), as an unreadable full-frame workbench.
- **#237, #121, #109** are silent. #237 and #121 are terminal replays rendered from real output, with a caption
  bar ("Rendered from the real run output … No voice"). #109 is dense, full-frame UI at 720p with small text.
  All three hold one screen for 6–15 s.
- None shows a person, a maintainer's own words, or a number against a baseline in the same frame. #144's
  threshold bars come closest.

## 8. Targets for our film (final.mp4 must match or beat these at QA)

Measure final.mp4 with the same script so the numbers compare directly.

| Metric | Rival median (measured) | Meta summary (§3) | **Target for final.mp4** |
|---|---|---|---|
| Length | 2:46 | 2:47–3:00 | **2:45–3:05** (hard limit 5:00) |
| Product on screen | 0:22 | ≤ 0:10 | **≤ 0:02** (live dashboard as frame 1) |
| First proof number lands | 0:50 | — | **≤ 0:45** ("1,179 / 1,179 sha256 match"); "All 53 already shipped" **≤ 0:55** |
| Refusal on screen | 1:40–1:50 (#144, #91) | in every winner | **≤ 1:25** (CANNOT_REPRODUCE flap) |
| wpm (in speech span) | 125 | 125–140 credible | **130–145**, and no line over 160 |
| Integrated LUFS | -14.6 | 3 of 14 near -14 | **-14.0 ± 0.5**, true peak ≤ -1.5 dBTP |
| Music under voice | -12.1 dB (gap vs speech) | 8–12 dB under | **bed 10–12 dB under the voice**; in gaps over 0.4 s it rises to 4–8 dB under. The 0.6 s cut in S06 is the only true silence |
| Loudness shape (short-term per 10 s) | flat (±1.5 dB) | riser into the verdict, swell at the close | **+2 to +3 dB** short-term at the S05 drop and at S11–S12, against the film's median; a dip at S06 |
| Cuts/min by quarter | 3.3 / 4.3 / 4.3 / 6.6 | — | **≥ 8 / ≥ 8 / ≥ 8 / ≥ 12** (cuts or hard camera moves) |
| Cuts on the beat (where music plays) | 5/7 (#91) | — | **≥ 60%** within 0.1 s of a beat |
| Longest static hold (detector) | 6.5 s (max 14.9 s) | holds over 15 s are weak | **≤ 2.0 s** |
| Model named on screen while it works | #91 only | all | **yes**: S06 and S07, with recorded date, elapsed clock and compression factor |
| Name card at the end | 4 of 5 | missing ones were weak | **yes**, ≥ 4 s |

## 9. What the storyboard should borrow or change (edits to storyboard.md; not applied)

1. **S06: a live-run strip with a clock, as in #91.** Replace the single chip with a persistent top strip:
   `RECORDED MODEL RUN · qwen3:8b · local Ollama · <run date>`. Put a real-elapsed counter in the top right that
   ticks from 00:00 to the run's wall time (from `extract_384.json`, or 999.7 s from the old log) and a
   `compressed ×N` label under it. Add one spoken clause to s06b or s06d: "sixteen minutes of model time,
   compressed".
2. **S04: tighten so the proof lands by 0:45 and the refusal by 1:25.** Make "Each released wheel is
   hash-checked against PyPI before install." an on-screen line under the sha256 zoom instead of narration
   (about -4 s). That moves S05's "All 53 already shipped" to about 0:45 and S06's refusal to about 1:20, which
   beats every rival (#144 at 1:40, #91 at 1:50).
3. **Shot plan: split the long beats into ≤ 5 s shots.** Rivals average 3–7 cuts a minute, and their 10–15 s
   holds are their weakest moments. Re-cut these beats:
   - S06 (27 s) as 6 shots: strip and terminal in; zoom on `exit_code 1`; dashed "no BUG: line" box; tries
     counter 1/3 → 3/3; flap spin; CANNOT_REPRODUCE slam.
   - S08 (21 s) as 5 shots: the quote highlight; the "no bulk closure" highlight; the CHECKLIST_MAP totals; the
     wall flip; the pull-back.
   - S09 (17 s) as 4 shots: the pan, then one per broken block.
   - S11 at ~1 s per flash.
   Add a column "shots" to the beat sheet so QA can check ≥ 8 cuts/min per quarter and ≥ 12 in Q4.
4. **Sound map: write the loudness shape down, because no rival has one.** In `sound_map.json` give each beat a
   target bed level relative to the voice: -11 dB under narration, -6 dB in gaps, the 0.6 s silence in S06, and
   +3 dB short-term at the S05 drop and the S11–S12 lift. QA checks this with the per-10 s short-term numbers. Keep
   cuts on the beat; target ≥ 60%.
5. **Readable proof, never dense full-frame UI.** #109's and #144's full-frame dashboards can't be read at 720p.
   Every GitHub or dashboard capture in S04, S05 (CI page), S08 and S09 should zoom to ≥ 1.6× on the spoken line,
   so text is ≥ 28 px at 1080p.
   - Borrow #144's one clean move: a "shipped in release" card. In S12, show PR #210 next to the maintainer's
     #1217 reply.
   - Borrow #237's honest line, "the checker added it": in S07, show one digest number being ticked "checked
     against results" with its source file named.
