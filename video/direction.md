# Fixwatch film: creative direction

**The idea in one line:** a label says "awaiting release"; Fixwatch turns every one of those labels into a board of
evidence, wheel by wheel, and it refuses to post anything it can't prove, even when a model wrote it.

## Style

**Chosen: 5, 3D world explainer, narrator only.** The departures board is built as a full 3D hall that the camera
flies through. The real product (dashboard, GitHub pages, the CI run, the recorded local-model run) still appears by
10 s and in every proof beat; the hall carries the transitions, the #384 refusal, the 372-item wall, the probe rows
and the under-the-hood section. No founder line (the user chose narrator only).

## 0. The hall (3D world spec)

**Layout.** One long departures hall. The main board hangs on the far wall: rows are the 53 checked OpenMinion
issues (top row #384), columns are the releases 0.1.10 → 0.1.27 → `dev`, in the dashboard's order, every cell a
split-flap tile showing the dashboard's own value for that cell (`BUG`, `ok`, `n/a`, `err`). A header strip of
flaps above it carries the version numbers; a gutter on the left carries the issue numbers. Two smaller boards
stand on pillars down the side walls (the 372-item checklist wall and the 36-probe board), so the later beats are
places in the same hall, not new worlds. All values are read from `site/index.html`'s data block,
`CHECKLIST_MAP.md` and `BLOCKS_MATRIX.md` when the film is built.

**Camera path** (one continuous path, cut only where the real product takes over):
1. S02 open: low and wide at the hall entrance, the wordmark board in front; slow dolly forward (2 m in 6 s).
2. S03: after the flap cascade, a crane up and push to the #384 row at eye level, the camera tracking left to
   right along the row as its cells flip (BUG, BUG, ok ... dev ok), then a square-on stop that match-cuts to the
   real dashboard row.
3. S05: pull back to the whole board (all 53 rows + the 15 typed-reason rows on a side panel); a slow 8° yaw while
   the 53 rows flip to `FIXED` in one wave.
4. S06: a hard cut to a single giant flap in the dark (the hall lights down to one key light): the refusal.
5. S08: the camera turns 70° to the side wall and dollies along the 372-flap wall, then pulls back so the thin
   green band reads against the rest.
6. S09: crab right to the probe board; push in on the three red rows.
7. S10: rise above the board; its rows lift off as slabs into the under-the-hood stack (slow ~17° orbit).
8. S12: back to the entrance board, square on: `AWAITING RELEASE` flips to the result.
Camera moves ease in and out (INOUT), 0.4–0.6 s for cuts-in, slow drifts underneath; never still for over 2 s.

**Materials.**
- Flap tiles: matte near-black `#1c1e21` body (roughness 0.8, no metal), off-white `#fafaf8` mono type, a 2 px
  hairline split across the middle, rounded 4 mm corners; result faces in the dashboard's cell colours
  (BUG `#7d1c0e` on `#f7dcd5`, ok `#14532d` on `#d9eedd`, n/a / err `#383a3d` on `#e6e6e3`).
- Board frames: near-black with a thin off-white rule; the hall floor and walls in off-white `#fafaf8` plaster
  (roughness 0.95) with faint grain, so the hall reads as the dashboard's page turned into a room.
- Under-the-hood slabs: the same near-black flap panels, with off-white labels; the gate slab gets the BUG red when
  it blocks the packet.

**Lighting.** Soft, even "page" light: a large off-white hemisphere light (sky `#fafaf8`, ground `#dcdcd5`), one
warm-neutral key from upper left and a weak fill, so the board reads like the dashboard in daylight. No neon, no
coloured gels. The only coloured light in the film is red (`#7d1c0e`) spill when a BUG cell or the refused flap
lands, and green (`#14532d`) spill under the `FIXED` wave. The refusal (S06) drops the hall to one key light on the
giant flap and a near-black surround (the inversion beat). Accent blue `#1f55a6` is used only for the model pill
and the cursor.

## 1. The world: a split-flap departures board

"Awaiting release" reads like a departures board: everything is listed, nothing has left. The film's world is that
board, made physical.
- Rows are issues (#384, #474, ...), columns are releases 0.1.10 → 0.1.27 → dev, exactly the dashboard's matrix.
- Each cell is a hinged flap: matte near-black (`#1c1e21`) with off-white mono type (`#fafaf8`). Flaps land on
  `BUG` (red `#7d1c0e` on `#f7dcd5`), `ok` (green `#14532d` on `#d9eedd`), `n/a` or `err` (grey) — the dashboard's
  own palette.
- Status words that only this project has are made for flaps: `AWAITING RELEASE`, `FIXED`, `CANNOT_REPRODUCE`,
  `COVERED / PARTIAL / GAP / HOLD`, `PASS / FAIL`.
- The board and the real dashboard heatmap share rows, columns and colours, so the board can match-cut into the real
  UI and back. Stylised flaps are visuals; every value on them is read from repo files at render time.

## 2. The signature transition: "the flap cascade"

A diagonal wave of flaps flips across the whole frame, top-left to bottom-right, about 0.6 s. Each flap's back face
carries a slice of the next scene, so the new scene assembles itself from tiles as the wave passes. Frame-driven
(per-tile rotateX with a staggered delay by row + column; slight overshoot and settle, motion blur on the fastest
tiles). Used at the four big section changes:
1. S02 → S03 (the question becomes the method)
2. S05 → S06 (the result becomes "why not a model?")
3. S07 → S08 (the accepted digest becomes the maintainer's reply)
4. S11 → S12 (the recap resolves into the close)
Other transitions, each with a cause: match cut board ↔ dashboard (S03, S05); push-in into a cell that opens the
detail dialog (S04); a terminal window sliding up from below the board (S06); a hard cut on the refusal (S06);
the matrix rows lifting off into 3D slabs (S10).

New against the user's last films: no line drawing (Holdfast's pen stroke), no light sweep (Bag Autopsy's lamp pass),
no liquid (Round Check's fill). This is mechanical, tiled and percussive.

## 3. The moment people remember: the flap that won't say BUG

In S06, a single large flap for "#384 · agent script · 0.1.10" starts spinning as the model's script runs (real
replay of the recorded extractor run beside it). It slows through letters toward `BUG` ... the replay shows
`exit_code 1` with a setup traceback and no `BUG:` line ... and the flap **slams past BUG** and stops on
`CANNOT_REPRODUCE`. One beat of silence, then the narrator: "So Fixwatch refuses it." The system refusing a model's
unproven claim, shown as the board physically declining to print it.

Second physical-number moment (S08): a wall of exactly 372 small flaps flips into four colours in the counts read
from CHECKLIST_MAP.md (33 covered, 127 partial, 201 gap, 11 hold), then the camera pulls back so the thin green strip
reads against the rest.

## 4. Look

- Ground: the dashboard's off-white `#fafaf8`; inversions to near-black `#1c1e21` on the turns (Comacard rhythm).
- Accent: the dashboard blue `#1f55a6` for links, the model pill and the cursor highlight only.
- Type: flaps and numbers in **IBM Plex Mono** (OFL); kinetic lines and captions in **Inter** (OFL), semibold, sentence case. The dashboard itself renders in system-ui / Cascadia Mono, kept as captured.
- Texture: fine matte grain on flap faces, the hairline split across every flap, a soft contact shadow under the board.
- Product beats: the real dashboard and GitHub pages in a floating window on the off-white ground with a soft shadow, the capture cursor, zooms to the one cell or line the voice names. Never full-frame dense UI.
- Model pill (top-left, while a model works): `qwen3:8b · local Ollama · 6 GB GPU` and a provenance chip `recorded run · compressed Nx` (N computed from the file).
- 3D in at least three places: the board itself (hinged flaps in perspective, slow dolly), the arch3d stack in S10
  (board panels as slabs), and the 372-flap wall in S08.
- Nothing static over ~2 s: the board idles with occasional single flaps settling, the window drifts, numbers count up.

## 5. Sound identity

- Music: composed in code (`music.py`), so nothing to license. A muted synth pluck ostinato over a soft analogue sub
  pulse, about 100 bpm, minor-to-major lift. No piano, no cello, no glass (all used in recent films).
- The motif: the **split-flap clatter**, synthesized (`sfx_synth.py`): short wooden clicks in a decaying burst. It is
  the sound of the signature transition and of every number landing.
- The refusal (S06): the clatter runs, then a hard mechanical stop, then 0.6 s of silence with the music cut, then a
  single low thud under "So Fixwatch refuses it."
- Riser into "All 53 already shipped" (S05) with the music's first full drop on that line; lift under the recap (S11);
  swell and resolve on "Fixwatch." (S12). Music 8–12 dB under the voice throughout; master -14 LUFS.
