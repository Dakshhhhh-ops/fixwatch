#!/usr/bin/env python3
"""S00 cold open sound, built from the SAME flip plan the picture uses (film/src/scenes/hook/plan.json), so every
click is a leaf that really moves on screen. Quiet on purpose: the voice carries the hook. Writes into the sfx kit:

  VIDEO_TOOLS=<skill>/scripts python audio/hook_sfx.py [audio/sfx]

hook_room     13 s of room: a big hall's low air, which thins into open-air night as the camera goes out the arch
hook_macro    #384 up close: its first flicks through the release wheels, then on "installed?" the leaf lets go,
              knocks once as it catches half-way, and a few faint, irregular mechanical ticks while it hangs
hook_clatter  the rest of the board settling onto AWAITING RELEASE behind it (soft, wide, panned by board x)
hook_air      the one soft air move: the hall's air giving way to outside as the camera passes through the arch
hook_rail     a faint rail hum rising as the camera reaches the platform: the line singing, a train far off
All are cued with align "start" at S00 + 0.0 s (they carry their own timing). No risers, hits, whooshes or booms.
"""
import json, os, sys
from pathlib import Path
import numpy as np

sys.path.insert(0, os.environ.get("VIDEO_TOOLS", "scripts"))
from sfx_synth import SR, bandnoise, norm, write  # noqa: E402
sys.path.insert(0, str(Path(__file__).resolve().parent))
from flap_sfx import click as knock, flap  # noqa: E402

PLAN = json.loads((Path(__file__).resolve().parents[1] / "film" / "src" / "scenes" / "hook" / "plan.json").read_text(encoding="utf-8"))
U, HERO, CATCH = PLAN["units"], PLAN["hero"], PLAN["catch"]
LEN = 13.0
ARCH = (11.0, 12.4)  # the camera crosses the arch around 11.75 s (camera.ts)
rng = np.random.default_rng(11)
xs = np.array([u["x"] for u in U]); ys = np.array([u["y"] for u in U])
xn = (xs - xs.min()) / (xs.max() - xs.min()); yn = (ys - ys.min()) / (ys.max() - ys.min())
T = np.arange(int(LEN * SR)) / SR
smooth = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))


def place(out, x, t, g, pan):
    i = int(t * SR)
    if i < 0 or i >= len(out): return
    x = x[: len(out) - i] * g
    out[i:i + len(x), 0] += x * np.sqrt(0.5 - pan / 2)
    out[i:i + len(x), 1] += x * np.sqrt(0.5 + pan / 2)


cache = {}
def click(hz, bright):
    k = (round(hz / 6), round(bright * 10))  # a small bank of variants, picked at random per click
    if k not in cache: cache[k] = [flap(k[0] * 6, k[1] / 10) for _ in range(3)]
    return cache[k][rng.integers(3)]


def stereo(a, b):
    return np.stack([a, b], 1)


def main():
    d = sys.argv[1] if len(sys.argv) > 1 else "audio/sfx"
    n = len(T)
    out_k = smooth(*ARCH, T)  # 0 inside the hall, 1 outside

    # room: hall = low rumble + a soft mid air with slow movement; outside = thinner, wider, a touch of high air
    hall = [bandnoise(n, 35, 220) * 0.9 + bandnoise(n, 220, 900) * 0.18 for _ in range(2)]
    night = [bandnoise(n, 120, 600) * 0.25 + bandnoise(n, 1800, 6000) * 0.05 for _ in range(2)]
    drift = 1 + 0.18 * np.sin(2 * np.pi * 0.11 * T + 1.3)
    fade = smooth(0, 0.35, T)
    room = stereo(*[(h * (1 - out_k) + nt * out_k) * drift * fade for h, nt in zip(hall, night)])

    # macro: the hero's flicks; then the let-go on CATCH (a light release tick), the knock where it catches
    # (tau 0.2 in plan.ts hang()), and a few irregular ticks while it hangs, each one fainter
    macro = np.zeros((n, 2))
    lands = [f[0] + f[2] for f in U[HERO]["f"] if f[3] != 2]
    for k, t in enumerate(lands):
        p = k / max(1, len(lands) - 1)
        place(macro, click(150 + 90 * p + rng.uniform(-8, 8), 0.9 + 0.3 * p), t, 0.5 + 0.4 * p, rng.uniform(-0.06, 0.06))
    place(macro, knock(260, 1.3, 0.03) * 0.25, CATCH + 0.01, 1.0, 0.0)  # the latch letting go
    place(macro, knock(120, 0.8), CATCH + 0.2, 0.7, 0.0)                # caught half-way
    t, g = CATCH + 0.55, 0.16
    while t < 10.6:
        place(macro, knock(rng.uniform(380, 520), 1.5, 0.025), t, g, rng.uniform(-0.1, 0.1))
        t += rng.uniform(0.45, 1.1); g *= 0.8

    # clatter: every other unit's landings, density-normalised, panned by x, held well down under the voice
    clat = np.zeros((n, 2))
    ev = sorted((f[0] + f[2], i) for i, u in enumerate(U) if i != HERO for f in u["f"])
    times = np.array([e[0] for e in ev])
    hist, _ = np.histogram(times, bins=np.arange(0, LEN + 0.05, 0.05))
    for t, i in ev:
        if not 0 <= t < LEN: continue
        dens = hist[min(len(hist) - 1, int(t / 0.05))]
        reveal = min(1.0, 0.25 + t * 0.4)  # it opens up as the pull-back reveals the board
        place(clat, click(170 + 110 * yn[i] + rng.uniform(-25, 25), rng.uniform(0.6, 1.1)), t,
              reveal * rng.uniform(0.5, 1.0) / np.sqrt(1 + dens), 0.9 * (2 * xn[i] - 1))

    # air: one slow, low-passed swell as the camera passes the arch (1.6 s, no pitch sweep, no transient)
    env = np.exp(-((T - 11.75) / 0.6) ** 2)
    air = stereo(bandnoise(n, 90, 1200) * env, bandnoise(n, 90, 1200) * env)
    pan = np.interp(T, [11.4, 12.6], [-0.4, 0.4])
    air[:, 0] *= np.sqrt(0.5 - pan / 2); air[:, 1] *= np.sqrt(0.5 + pan / 2)

    # rail: the line singing as a train approaches far off: a faint high whine with slow beating, a low rumble
    up = smooth(11.6, 13.0, T)
    whine = sum(np.sin(2 * np.pi * f * T + ph) * a for f, ph, a in [(2210, 0.0, 1.0), (2217, 1.1, 0.8), (3340, 2.0, 0.3)])
    rail = stereo(*[(whine * 0.012 + bandnoise(n, 25, 110) * 0.5 + bandnoise(n, 1500, 4000) * 0.03) * up for _ in range(2)])

    os.makedirs(d, exist_ok=True)
    for name, x, pk in [("hook_room", room, 0.5), ("hook_macro", macro, 0.9), ("hook_clatter", clat, 0.7),
                        ("hook_air", air, 0.5), ("hook_rail", rail, 0.5)]:
        write(os.path.join(d, f"{name}.wav"), norm(x) * pk)
    print(f"hook sfx -> {d}: {len(lands)} flicks, catch at {CATCH}s, clatter {len(ev)} landings")


if __name__ == "__main__":
    main()
