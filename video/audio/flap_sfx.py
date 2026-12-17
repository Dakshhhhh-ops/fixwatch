#!/usr/bin/env python3
"""Fixwatch's split-flap sounds, synthesised (nothing licensed). Writes into the same folder as sfx_synth.py's kit
so sfx_synth.py track can cue them by name.

  python flap_sfx.py [audio/sfx]

flap            one card falling onto its stop: wooden click + tiny latch tick 14 ms later
flap_soft       the same, darker and quieter (per-cell flips, repeated many times)
flap_cascade    the signature transition: ~0.6 s diagonal wave, ~30 flaps, panned L->R, decaying burst
flap_spin       S06: 2.2 s clatter that accelerates (cue with align "end" so it finishes on the stop)
flap_hard_stop  S06 refusal: one heavy clack + latch, then dead silence (no tail at all)
low_thud        S06 under "refuses it": soft sub thud
slab_thunk      S10 arch3d slab landing
gate_knock      S10 blocked packet: two dull knocks
"""
import os, sys
import numpy as np

sys.path.insert(0, os.environ.get("VIDEO_TOOLS", "scripts"))  # folder holding sfx_synth.py
from sfx_synth import SR, bandnoise, norm, write  # noqa: E402

rng = np.random.default_rng(23)


def click(body_hz=190, bright=1.0, dur=0.07):
    n = int(dur * SR); t = np.arange(n) / SR
    snap = bandnoise(n, 1400 * bright, 6500 * bright) * np.exp(-t * 420)           # card edge hitting the stop
    body = np.sin(2 * np.pi * body_hz * t) * np.exp(-t * 70)                        # hollow plastic body
    wood = np.sin(2 * np.pi * body_hz * 4.3 * t) * np.exp(-t * 160) * 0.4          # the "wooden" knock partial
    return snap * 0.9 + body * 0.5 + wood


def flap(body_hz=190, bright=1.0):
    x = click(body_hz, bright)
    i = int(0.014 * SR)
    latch = click(body_hz * 1.6, bright * 1.3, 0.03) * 0.35
    out = np.zeros(len(x) + i)
    out[: len(x)] += x
    out[i: i + len(latch)] += latch
    return out


def burst(times, gains, pans, body_jitter=0.12, bright=1.0):
    D = max(times) + 0.12
    out = np.zeros((int(D * SR), 2))
    for t, g, p in zip(times, gains, pans):
        x = flap(190 * (1 + rng.uniform(-body_jitter, body_jitter)), bright * rng.uniform(0.85, 1.15)) * g
        i = int(t * SR)
        out[i:i + len(x), 0] += x * np.sqrt(0.5 - p / 2)
        out[i:i + len(x), 1] += x * np.sqrt(0.5 + p / 2)
    return out


def main():
    d = sys.argv[1] if len(sys.argv) > 1 else "audio/sfx"
    os.makedirs(d, exist_ok=True)
    k = {}
    k["flap"] = norm(flap()) * 0.8
    k["flap_soft"] = norm(flap(150, 0.7)) * 0.45
    # cascade: density rises then falls across 0.6 s, pans left->right with the diagonal wave
    n = 30
    u = np.sort(rng.beta(2.2, 2.6, n)) * 0.6
    k["flap_cascade"] = norm(burst(u, 0.55 + 0.45 * np.sin(np.pi * u / 0.6), -0.8 + 1.6 * u / 0.6)) * 0.85
    # spin: intervals shrink 140 ms -> 28 ms over 2.2 s
    ts, t, gap = [], 0.0, 0.14
    while t < 2.2:
        ts.append(t); t += gap; gap = max(0.028, gap * 0.93)
    ts = np.array(ts)
    k["flap_spin"] = norm(burst(ts, 0.4 + 0.5 * ts / ts[-1], np.zeros(len(ts)), 0.05)) * 0.75
    # hard stop: heavier, lower clack + metal latch, then nothing
    x = flap(115, 0.8) * 1.0
    m = int(0.004 * SR); t = np.arange(int(0.05 * SR)) / SR
    latch = np.sin(2 * np.pi * 3100 * t) * np.exp(-t * 260) * 0.35
    x[m:m + len(latch)] += latch
    x[-int(0.004 * SR):] *= np.linspace(1, 0, int(0.004 * SR))
    k["flap_hard_stop"] = norm(x) * 0.95
    n = int(0.9 * SR); t = np.arange(n) / SR
    k["low_thud"] = norm(np.sin(2 * np.pi * (42 + 40 * np.exp(-18 * t)) * t) * np.exp(-5 * t) * np.minimum(1, t / 0.004))
    n = int(0.5 * SR); t = np.arange(n) / SR
    k["slab_thunk"] = norm(np.sin(2 * np.pi * (70 + 60 * np.exp(-30 * t)) * t) * np.exp(-11 * t) + 0.25 * bandnoise(n, 200, 1800) * np.exp(-t * 60)) * 0.8
    one = norm(click(95, 0.4, 0.12)) * 0.8
    gk = np.zeros(int(0.32 * SR)); gk[:len(one)] += one; gk[int(0.16 * SR):int(0.16 * SR) + len(one)] += one * 0.7
    k["gate_knock"] = gk
    for name, x in k.items():
        write(os.path.join(d, name + ".wav"), x)
    print(f"flap kit -> {d}/ ({', '.join(k)})")


if __name__ == "__main__":
    main()
