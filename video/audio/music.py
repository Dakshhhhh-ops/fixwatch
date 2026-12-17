#!/usr/bin/env python3
"""Fixwatch score, composed in numpy (no samples, no soundfont, nothing to license).

  python music.py <variant> <sound_map.json> <out.wav>      variant: departures | nighthall | clockwork

The whole tune is written to the sound map: the bar grid is anchored so a downbeat lands exactly on
hits.all_53 (the drop), the recap lift starts on the bar nearest hits.recap, the close swells into hits.fixwatch,
and the music is cut to digital silence over the refusal silence. Re-cut = re-run with the new sound map.
Layers follow each beat's energy (1-5): sub pulse + pad -> muted pluck ostinato -> soft ticks -> kick -> lead.
Harmony: A minor under the story, warmer voicings from the drop, C major lift under the recap, resolve on C.
"""
import json, sys, wave
import numpy as np
from scipy.signal import fftconvolve

SR = 48000
VARIANTS = {
    # bpm, pluck brightness, pad level, hat density (per beat), lead on at energy>=
    "departures": dict(bpm=100, bright=1.0, pad=0.55, hats=2, lead_at=5, kick_at=4, sub=1.0),
    "nighthall":  dict(bpm=92,  bright=0.6, pad=0.8,  hats=1, lead_at=6, kick_at=5, sub=1.2),
    "clockwork":  dict(bpm=108, bright=1.3, pad=0.35, hats=4, lead_at=4, kick_at=3, sub=0.8),
}
# Chords as MIDI note lists; one chord per bar.
STORY = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]        # Am F C G
WARM = [[53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 65], [57, 60, 64, 67]]  # Fmaj7 Cmaj7 G7 Am7
LIFT = [[48, 52, 55, 60], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]]  # C G Am F (major home)
RESOLVE = [48, 52, 55, 59, 64]                                               # Cmaj7 add the 3rd on top


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tone(f, dur, harm=10, decay=3.0, hdecay=1.0, rng=None, detune=0.0):
    """additive saw-ish voice; upper harmonics die faster (a filtered pluck without a filter loop)."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for k in range(1, harm + 1):
        if f * k > 16000:
            break
        x += np.sin(2 * np.pi * f * (1 + detune) * k * t + (rng.uniform(0, 6.28) if rng is not None else 0)) / k * np.exp(-t * (decay + hdecay * k))
    return x


def place(buf, x, t, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i >= len(buf) or i + len(x) <= 0:
        return
    a, b = max(0, i), min(len(buf), i + len(x))
    seg = x[a - i:b - i] * gain
    buf[a:b, 0] += seg * np.sqrt(0.5 - pan / 2)
    buf[a:b, 1] += seg * np.sqrt(0.5 + pan / 2)


def energy_at(m, t):
    e = m["beats"][0]["energy"]
    for b in m["beats"]:
        if b["t"] <= t + 1e-6:
            e = b["energy"]
    return e


def render(variant, m):
    v = VARIANTS[variant]
    rng = np.random.default_rng(11)
    D = float(m["duration"])
    bar = 4 * 60 / v["bpm"]
    beat = bar / 4
    H = m["hits"]
    drop = H["all_53"]
    k0 = int(np.floor(drop / bar))
    t0 = drop - k0 * bar                                   # first downbeat; the drop is exactly downbeat k0
    nb = int(np.ceil((D - t0) / bar)) + 1
    starts = [t0 + i * bar for i in range(nb)]
    recap_bar = int(round((H["recap"] - t0) / bar))
    swell_bar = int(round((H["fixwatch"] - t0) / bar))     # resolve chord lands here
    mus = np.zeros((int((D + 4) * SR), 2))
    pad_bus = np.zeros_like(mus)
    lead_m = [76, 74, 72, 71, 72, 74, 76, 79]              # E D C B C D E G: simple stepwise line, one note per beat pair

    for i, s in enumerate(starts):
        if s >= D:
            break
        e = energy_at(m, s + 0.01)
        if i < k0:
            ch = STORY[i % 4]
        elif i < recap_bar:
            ch = WARM[(i - k0) % 4]
        elif i < swell_bar:
            ch = LIFT[(i - recap_bar) % 4]
            e = max(e, 4)
        else:
            ch = RESOLVE
        pre_drop = (i == k0 - 1)                           # thin the bar before the drop: the riser owns it
        # pad: slow attack, whole bar
        for note in ch:
            for dt in (-0.004, 0.004):
                x = tone(hz(note), bar + 0.6, harm=7, decay=0.25, hdecay=0.35, rng=rng, detune=dt)
                att = np.minimum(1, np.arange(len(x)) / (0.5 * SR))
                place(pad_bus, x * att, s, 0.05 * v["pad"] * (0.6 + 0.12 * e), pan=dt * 60)
        # sub pulse on every beat, pumping (sidechain feel)
        root = min(ch) - 24 if i < swell_bar else 36
        for b in range(4):
            if pre_drop and b >= 2:
                continue
            x = tone(hz(root), beat * 0.95, harm=2, decay=2.2, hdecay=1.5)
            x *= np.minimum(1, np.arange(len(x)) / (0.012 * SR))
            place(mus, x, s + b * beat, 0.32 * v["sub"] * (0.7 + 0.1 * e))
        # muted pluck ostinato, 8ths: root-5th-octave-3rd cell, brighter with energy
        if e >= 2 and i < swell_bar + 1:
            cell = [ch[0], ch[2], ch[0] + 12, ch[1], ch[2], ch[0] + 12, ch[1] + 12, ch[2]]
            for j, note in enumerate(cell):
                if pre_drop and j >= 4:
                    continue
                br = v["bright"] * (0.6 + 0.15 * e)
                x = tone(hz(note + 12), 0.35, harm=12, decay=9 - e, hdecay=3.0 / br)
                place(mus, x, s + j * beat / 2, 0.07 * (1.0 if j % 2 == 0 else 0.75), pan=0.35 * np.sin(j * 0.8))
        # soft ticks (kept dull and low so the flap clacks own the high clicks)
        if e >= 3 and not pre_drop:
            per = v["hats"]
            for j in range(4 * per):
                n = int(0.03 * SR)
                x = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 180)
                x = np.convolve(x, np.ones(6) / 6, "same")       # take the fizz off
                place(mus, x, s + j * beat / per, 0.025 * (1.3 if j % per == 0 else 0.7), pan=-0.3)
        # kick on 1 and 3 (four on the floor in the lift)
        if e >= v["kick_at"] and not pre_drop:
            for b in (range(4) if e >= 5 else (0, 2)):
                n = int(0.35 * SR)
                tt = np.arange(n) / SR
                x = np.sin(2 * np.pi * (45 * tt + 90 / 25 * (1 - np.exp(-25 * tt)))) * np.exp(-tt * 9)
                place(mus, x, s + b * beat, 0.45)
        # lead in the biggest moments
        if e >= v["lead_at"] or (recap_bar <= i < swell_bar and v["lead_at"] <= 5):
            for j in range(4):
                note = lead_m[(2 * (i % 2) + j) % len(lead_m)]
                x = tone(hz(note), beat * 1.6, harm=5, decay=2.5, hdecay=0.9)
                x *= np.minimum(1, np.arange(len(x)) / (0.02 * SR))
                place(mus, x, s + j * beat, 0.06, pan=0.2)
    # pickup: the lift starts on a bar, so mark the recap's first word on its nearest beat (kick + lead note)
    pk = t0 + round((H["recap"] - t0) / beat) * beat
    if pk < starts[recap_bar] - 1e-3:
        n = int(0.35 * SR); tt = np.arange(n) / SR
        place(mus, np.sin(2 * np.pi * (45 * tt + 90 / 25 * (1 - np.exp(-25 * tt)))) * np.exp(-tt * 9), pk, 0.5)
        place(mus, tone(hz(79), beat, harm=5, decay=2.5, hdecay=0.9), pk, 0.07, pan=0.2)
    # the resolve: one long chord ringing out from the swell bar, plus a slow swell into it
    sw = starts[swell_bar] if swell_bar < len(starts) else D - 4
    for note in RESOLVE + [60, 67]:
        x = tone(hz(note), D + 3 - sw, harm=8, decay=0.35, hdecay=0.3, rng=rng)
        place(pad_bus, x, sw, 0.06, pan=(note % 5 - 2) * 0.15)
    # reverb: decaying-noise IR, different per side (cheap stereo room)
    ir_n = int(1.6 * SR)
    for c in range(2):
        ir = rng.standard_normal(ir_n) * np.exp(-np.arange(ir_n) / SR * 3.2)
        ir[0] = 0
        ir /= np.sqrt((ir ** 2).sum())
        wet = fftconvolve(mus[:, c] + pad_bus[:, c], ir)[: len(mus)]
        mus[:, c] = mus[:, c] + pad_bus[:, c] + 0.35 * wet
    mus = mus[: int(D * SR)]
    tt = np.arange(len(mus)) / SR
    g = np.ones(len(mus))
    g *= np.clip(tt / 2.0, 0, 1)                              # 2 s fade in
    g *= np.clip((D - tt) / 4.0, 0, 1)                        # fade over the last 4 s
    g *= 1 + 0.35 * np.clip((tt - (H["fixwatch"] - 3)) / 3, 0, 1) * (tt < H["fixwatch"] + 2)  # swell into "Fixwatch."
    for sil in m.get("silences", []):                         # hard cut, then a quiet 1.2 s return
        a, d = sil["t"], sil["dur"]
        g[(tt >= a) & (tt < a + d)] = 0
        back = (tt >= a + d) & (tt < a + d + 1.2)
        g[back] *= (tt[back] - a - d) / 1.2
    mus *= g[:, None]
    mus /= np.max(np.abs(mus)) + 1e-9
    mus *= 10 ** (-1.5 / 20)
    info = dict(variant=variant, bpm=v["bpm"], bar_s=round(bar, 4), first_downbeat=round(t0, 3),
                drop_bar=k0, drop_t=round(starts[k0], 3), recap_bar=recap_bar, recap_t=round(starts[recap_bar], 3),
                swell_bar=swell_bar, swell_t=round(sw, 3), recap_pickup_t=round(pk, 3), duration=D)
    return mus, info


def write(path, x):
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    if len(sys.argv) != 4 or sys.argv[1] not in VARIANTS:
        sys.exit(__doc__)
    x, info = render(sys.argv[1], json.load(open(sys.argv[2])))
    write(sys.argv[3], x)
    json.dump(info, open(sys.argv[3].rsplit(".", 1)[0] + ".grid.json", "w"), indent=1)
    print(json.dumps(info))
