#!/usr/bin/env python3
"""The departures hall's sound, placed in the room the camera walks through (all synthesised, no samples).

  python audio/hall_sfx.py            # from video/: needs audio/hall_cam.json and the kit in audio/sfx

hall_cam.json comes from film/scripts/hall_cam.ts (the camera path every 0.05 s, piece starts and props).
Writes two stems on the film timeline (hall time + the cold open):
  audio/hall_sfx.wav  every designed cue S01..END. Each has a source in the hall; its pan, level and darkness follow
                      the camera, and flap sounds feed a synthetic hall reverb (send grows with distance).
  audio/hall_amb.wav  the room: HVAC-ish room tone, plus a sparse distant flap clatter from the hanging boards,
                      also spatialised from the camera. It drops out with the music on the refusal stop.
Per-flap pitch, level and timing are jittered and no cue repeats on a grid.
"""
import json, os, wave
import numpy as np
from scipy.signal import fftconvolve, lfilter, butter

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, "hall_cam.json")))
FROM, DUR, TALL, P = D["from"], D["dur"], D["tAll"], D["pc"]
TOTAL = FROM + DUR
CAM = np.array(D["cam"])  # t, pos xyz, look xyz, dark
S = D["src"]
rng = np.random.default_rng(53)


def load(name):
    w = wave.open(os.path.join(HERE, "sfx", name + ".wav"))
    x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    return x.reshape(-1, w.getnchannels()).mean(1)


KIT = {}


def kit(name, rate=1.0):
    if name not in KIT:
        KIT[name] = load(name)
    x = KIT[name]
    if rate == 1.0:
        return x
    n = int(len(x) / rate)
    return np.interp(np.arange(n) * rate, np.arange(len(x)), x).astype(np.float32)


def cam_at(t):
    i = min(len(CAM) - 1, max(0, int(round(t / 0.05))))
    return CAM[i, 1:4], CAM[i, 4:7], CAM[i, 7]


def place(src, t):
    """pan (-1..1), gain, lowpass Hz, reverb send for a source at world position src heard from the camera at hall time t."""
    if src is None:
        return 0.0, 1.0, 18000, 0.12
    pos, look, _ = cam_at(t)
    v = np.array(src, float) - pos
    d = max(1.0, float(np.linalg.norm(v)))
    f = look - pos
    fx, fz = f[0], f[2]
    right = np.array([-fz, fx]) / (np.hypot(fx, fz) + 1e-9)  # camera's right in the floor plane (x, z)
    side = (v[0] * right[0] + v[2] * right[1]) / d
    pan = float(np.clip(side, -0.85, 0.85))  # forward × up = (−fz, 0, fx) is the camera's right
    gain = 1.0 / (1.0 + d / 9.0) * 2.0
    lp = 16000 / (1 + d / 14)
    send = 0.12 + 0.55 * min(1.0, d / 45)
    return pan, min(gain, 1.4), max(900, lp), send


def lowpass(x, hz):
    if hz >= 15000:
        return x
    b, a = butter(2, hz / (SR / 2))
    return lfilter(b, a, x)


DRY = np.zeros((int(TOTAL * SR) + SR, 2), np.float32)
WET = np.zeros_like(DRY)


def cue(t, name, db, src=None, rate=1.0, align="peak", flap=True, bus=None):
    """t is hall time. src: world position or a key into S (None = non-diegetic, centred)."""
    bus = DRY if bus is None else bus
    if isinstance(src, str):
        src = S[src]
    pan, g, lp, send = place(src, t)
    x = lowpass(kit(name, rate), lp) * g * 10 ** (db / 20)
    off = int(np.argmax(np.abs(x))) if align == "peak" else (len(x) if align == "end" else 0)
    i = int((FROM + t) * SR) - off
    if i < 0:
        x, i = x[-i:], 0
    x = x[: len(bus) - i]
    L, R = np.sqrt(0.5 - pan / 2), np.sqrt(0.5 + pan / 2)
    bus[i:i + len(x), 0] += x * L
    bus[i:i + len(x), 1] += x * R
    if flap:
        WET[i:i + len(x), 0] += x * send * R  # a touch of cross-feed so the room is wide
        WET[i:i + len(x), 1] += x * send * L


def flaps(t0, n, span, src, db, rate=1.0, soft_after=1, jit=0.012, rate_j=0.1, db_j=2.5):
    """n single flaps over span seconds with uneven gaps, pitch and level."""
    gaps = rng.uniform(0.6, 1.4, n)
    ts = t0 + np.concatenate([[0], np.cumsum(gaps[:-1])]) / max(1e-9, gaps[:-1].sum() or 1) * span
    for j, t in enumerate(ts):
        cue(t + rng.uniform(-jit, jit), "flap" if j < soft_after else "flap_soft", db + rng.uniform(-db_j, db_j) + (0 if j < soft_after else 4),
            src, rate * rng.uniform(1 - rate_j, 1 + rate_j))


def T(k, s=0.0):
    return P[k] + s


# ---------------------------------------------------------------- designed cues (hall seconds)
board, entr = "board", "entr"
EVENTS = []  # (t, what, device) for the report
def ev(t, what):
    EVENTS.append((round(FROM + t, 2), what))

# ---------------------------------------------------------------- the train (it carries the film's sound)
TZ = CAM[:, 8]
STN = D["stations"]
CAR, GAPC = 11.0, 0.5  # film/src/hall/plan.ts CAR, CAR_GAP
BOGIES = [i * (CAR + GAPC) + o for i in range(3) for o in (2.3, CAR - 2.1)]   # metres behind the front


def tone_bell(freqs, dur=1.6, decay=2.6):
    n_ = int(dur * SR); t_ = np.arange(n_) / SR
    x = sum(np.sin(2 * np.pi * fq * t_ + 0.3 * np.sin(2 * np.pi * fq * 2.01 * t_)) * np.exp(-t_ * decay) * g for fq, g in freqs)
    return (x * np.minimum(1, t_ / 0.004)).astype(np.float32)


KIT["clack"] = (lowpass(np.random.default_rng(5).standard_normal(int(0.05 * SR)) * np.exp(-np.arange(int(0.05 * SR)) / SR * 90), 2400) * 0.9
                + tone_bell([(820, 0.25), (1310, 0.12)], 0.08, 60)[: int(0.05 * SR)]).astype(np.float32)
c1, c2 = tone_bell([(659.3, 0.6), (1318.5, 0.08)], 1.4), tone_bell([(523.3, 0.6), (1046.5, 0.08)], 1.8)
ch = np.zeros(len(c2) + int(0.42 * SR), np.float32); ch[: len(c1)] += c1; ch[int(0.42 * SR):] += c2
KIT["chime"] = ch
hn = int(1.5 * SR); th = np.arange(hn) / SR
horn = sum(np.sign(np.sin(2 * np.pi * fq * th)) * 0.3 + np.sin(2 * np.pi * fq * th) for fq in (311.1, 392.0))
KIT["horn"] = (lowpass(horn, 1500) * np.minimum(1, th / 0.12) * np.minimum(1, (1.5 - th) / 0.5)).astype(np.float32)

def train_pos(t, back=0.0):
    i = min(len(CAM) - 1, max(0, int(round(t / 0.05))))
    return [0.0, 0.6, float(TZ[i]) + back]

# rail joints every 12 m under every bogie: the cadence follows the train's real speed (never a fixed grid)
for j in np.arange(10, -380, -12.0):
    for bi, b in enumerate(BOGIES):
        hit = np.nonzero((TZ[:-1] + b > j) != (TZ[1:] + b > j))[0]
        for h in hit:
            tt_ = CAM[h, 0] + rng.uniform(0, 0.05)
            spd = abs(TZ[min(h + 4, len(TZ) - 1)] - TZ[h]) / 0.2
            if spd < 0.6 or (spd > 12 and bi % 2):  # at line speed only every other bogie reads, or it buzzes
                continue
            cue(tt_, "clack", -22 + 6 * min(1, spd / 5) + rng.uniform(-2, 1.5), train_pos(tt_, b), rng.uniform(0.9, 1.1), flap=False)
# the horn, once: as the headlamp comes out of the haze in S01
cue(T("d1", 0.35), "horn", -21, train_pos(T("d1", 0.35)), 1.0, align="start"); ev(T("d1", 0.35), "the train's horn (the only time)")
# a station chime where the story stops: the first station, #384 boarding at 0.1.12, the agent's station, and dev
for i in (0, 2, 4, 18):
    tt_ = STN[i]["arrive"] + 0.4
    cue(tt_, "chime", -24 if i else -21, [-6.0, 7.0, STN[i]["z"]], 1.0, align="start")
    ev(tt_, f"station chime at {STN[i]['name']}")
# each station's sign flips #384's state as the train pulls in (quiet, from over the line)
for i, s_ in enumerate(STN):
    if i in (2, 18):
        cue(s_["arrive"] + 0.12, "flap", -14 if i == 18 else -16, [0.0, 6.75, s_["z"]], 0.85 if i == 18 else 0.95)
    else:
        cue(s_["arrive"] + 0.12, "flap", -22, [0.0, 6.75, s_["z"]], rng.uniform(0.95, 1.15))
ev(STN[2]["arrive"], "0.1.12 sign: #384 lands FIXED as the train pulls in")
ev(STN[18]["arrive"], "dev sign: the flap that hung in the hook lands")

# S02: crane up; the FIXWATCH letters drop in, big and slow
cue(T("t", 0.2), "flap_cascade", -15, "fixw", 0.78); ev(T("t", 0.2), "FIXWATCH wordmark flips (low, heavy cascade)")
# S03: whip-pan onto the board, rows wake, #384 flips column by column (uneven)
cue(T("b", 0.3), "whoosh", -23, None, 1.05); ev(T("b", 0.3), "whip-pan (the one whoosh in the hall, low)")
cue(T("b", 0.05), "flap_cascade", -13, board, 1.0)
flaps(T("b", 2.25), 19, 0.13 * 18, board, -16, 1.04, soft_after=2)
# S04: past the pillar (low air), the click, the hash badge
ev(T("d", 0.45), "dolly over the line, a catenary mast wipes the frame (no whoosh; rails and room carry it)")
cue(T("d", 0.87), "click", -16, "dash2")
ev(T("d", 8.87), "hash badge (silent; the camera finds it)")
# S05: wide board; skips flip, then the drop on "All": the status column, the head sign, and every hanging board in turn
cue(T("w", 0.3), "flap_cascade", -21, board, 1.22)
flaps(T("w", 2.37), 5, 0.5, board, -20, 0.95, soft_after=0)
cue(TALL, "flap_cascade", -9, board, 0.95); cue(TALL + 0.21, "flap_cascade", -13, board, 1.08); cue(TALL + 0.12, "flap_cascade", -16, board, 1.27)
ev(TALL, "on 'All': the board, its head sign, then each hanging board in turn clatter to FIXED (mechanics only, no hit)")
pos0, _, _ = cam_at(TALL)
for idx, a in enumerate(S["ambient"]):
    dl = (abs(a[2] - pos0[2]) * 0.35 + idx * 2) / 30
    cue(TALL + dl + 0.15, "flap_cascade", -14 + rng.uniform(-2, 1), a, rng.uniform(0.85, 1.15))
# S06: walk into the dark; the breaker, the terminal's flap answers, then spin → hard stop → thud
rig = S["rig"]
for s, db, rt in ((10.91, -14, 0.74), (12.99, -16, 0.82), (14.19, -13, 0.7)):
    cue(T("r", s), "flap", db, rig, rt)
slam = T("r", D["props"]["r"]["slamAt"])
cue(slam, "flap_spin", -14, rig, 1.0, align="end")
cue(slam, "flap_hard_stop", -8, None, 1.0, flap=False); cue(slam, "low_thud", -13, None, 1.0, flap=False); ev(slam, "terminal flap: spin, hard stop, thud, 0.6 s of silence before ACCEPTED")
# S07: the digest screen wakes behind the flap
cue(T("l", 0.25), "click", -25, None, 0.7, flap=False)  # the screen switching on
# S08: hard cut (no sound); the marker lands; crab to the map (barely-there air)
cue(T("q", 5.61), "tick", -23, None, 1.3, flap=False); ev(T("q", 5.61), "marker on 'no bulk closure' (tick)")
# wall: each count flips its own cells: small, bigger, biggest, a handful
wall = S["wall"]
w = D["props"]["wl"]["cues"]
cue(T("wl", w["covered"]), "flap_cascade", -17, wall, 1.12)
cue(T("wl", w["partial"]), "flap_cascade", -14, wall, 1.0); cue(T("wl", w["partial"] + 0.3), "flap_cascade", -18, wall, 1.06)
cue(T("wl", w["gap"]), "flap_cascade", -13, wall, 0.9); cue(T("wl", w["gap"] + 0.25), "flap_cascade", -15, wall, 0.95); cue(T("wl", w["gap"] + 0.55), "flap_cascade", -19, wall, 0.86)
flaps(T("wl", w["hold"]), 3, 0.4, wall, -17, 0.8, soft_after=3)
ev(T("wl", w["covered"]), "wall counts flip in: 35 / 126 / 200 / 11 (sizes follow the count)")
# S09: probe board sweep, then three different sounds for the three broken rows
probe = S["probe"]
cue(T("p", 0.2), "flap_cascade", -15, probe, 1.0); cue(T("p", 0.95), "flap_cascade", -20, probe, 1.14)
pc = D["props"]["p"]["cues"]
cue(T("p", pc[0]), "gate_knock", -17, probe, 1.0, flap=False)
cue(T("p", pc[1]), "flap", -15, probe, 0.8); cue(T("p", pc[1] + 0.09), "flap", -18, probe, 0.92)
cue(T("p", pc[2]), "flap_hard_stop", -19, probe, 1.15)
ev(T("p", pc[0]), "fail rows: knock / double flap / hard stop")
# S10: crane up over the board; slabs land, each a little lower; the blocked packet knocks
arch = S["arch"]
ev(T("a", 0.55), "crane over (silent)")
ac = D["props"]["a"]["cues"]
for i, k in enumerate(["gh", "venv", "checks", "agents", "gate", "ci"]):
    cue(T("a", ac[k]), "slab_thunk", -15 + rng.uniform(-1.5, 1.0), arch, 1.12 - i * 0.065, flap=False)
cue(T("a", D["props"]["a"]["blockAt"]), "gate_knock", -14, arch, 1.0, flap=False)
# S11: the music lift carries the recap (no riser); one hanging board answers the middle line
cue(T("k", 4.39), "flap_cascade", -20, S["ambient"][3], 0.9)
# S12: dev's departures board flips to the evidence counts
cue(T("f", 3.94), "flap_cascade", -13, entr, 1.0); cue(T("f", 5.18), "flap_cascade", -16, entr, 1.1)
ev(T("f", 3.94), "dev departures board flips to 53 EVIDENCE / 15 TYPED REASON")
# END: the card lands
cue(T("end", 0.4), "flap", -19, entr, 0.85)
ev(T("end", 0.4), "end card (one last distant flap)")

# ---------------------------------------------------------------- the room
AMB = np.zeros_like(DRY)
n = len(AMB)
quiet = [(slam - 0.05, slam + 0.6)]  # the refusal silence is total
busy = sorted(t for t, _ in EVENTS)


def near_designed(t):
    return any(abs((FROM + t) - b) < 1.6 for b in busy)


# distant clatter: irregular gaps, small irregular bursts, from whichever board, heard from where the camera is
t = 1.3
while t < DUR - 4:
    t += rng.gamma(2.2, 3.1)
    if near_designed(t) or (T("r", 1.0) < t < T("l", 0.5)) or t > DUR - 4:
        continue
    srcs = S["ambient"] + [S["board"], S["entr"], S["fixw"]]
    src = srcs[rng.integers(len(srcs))]
    m = int(rng.integers(2, 9))
    ts = t + np.sort(rng.uniform(0, rng.uniform(0.12, 0.7), m))
    base = rng.uniform(-27, -21)
    for x in ts:
        cue(x, "flap_soft", base + rng.uniform(-3, 2), src, rng.uniform(0.82, 1.12), bus=AMB)

# room tone: pink-ish noise, dark, slowly breathing, decorrelated L/R; dims with the lights
def pink(m):
    w = rng.standard_normal(m)
    b = [0.049922035, -0.095993537, 0.050612699, -0.004408786]
    a = [1, -2.494956002, 2.017265875, -0.522189400]
    return lfilter(b, a, w)

tt = np.arange(n) / SR
tone = np.stack([pink(n), pink(n)], 1)
tone = np.stack([lowpass(tone[:, c], 520) for c in (0, 1)], 1)
air = np.stack([lfilter(*butter(2, [900 / (SR / 2), 2600 / (SR / 2)], "band"), rng.standard_normal(n)) for _ in (0, 1)], 1)
tone = tone / np.sqrt(np.mean(tone ** 2)) * 10 ** (-41 / 20) + air / np.sqrt(np.mean(air ** 2)) * 10 ** (-58 / 20)
breath = 1 + 0.18 * np.sin(2 * np.pi * tt / 11.3) + 0.08 * np.sin(2 * np.pi * tt / 4.7 + 1)
hall_t = tt - FROM
dark = np.interp(hall_t, CAM[:, 0], CAM[:, 7], left=0, right=0)
lvl = breath * (1 - 0.45 * dark)
lvl *= np.clip(hall_t / 1.5, 0, 1)                       # fades up as the hall takes over from the cold open
lvl *= np.clip((TOTAL - 0.5 - tt) / 3.5, 0, 1)            # and out under the end card's tail
for a_, b_ in quiet:
    g = np.ones(n)
    g[(hall_t >= a_) & (hall_t < b_)] = 0
    back = (hall_t >= b_) & (hall_t < b_ + 1.2)
    g[back] = (hall_t[back] - b_) / 1.2
    lvl *= g
    AMB *= g[:, None]
AMB += tone * lvl[:, None]
# the train's rumble: brown noise, louder with speed and nearer the camera
cz = np.interp(hall_t, CAM[:, 0], CAM[:, 3]); cx = np.interp(hall_t, CAM[:, 0], CAM[:, 1])
tz = np.interp(hall_t, CAM[:, 0], CAM[:, 8])
spd = np.abs(np.gradient(tz)) * SR
dist = np.hypot(cx, np.maximum(0, np.maximum(tz - cz, cz - (tz + 34)))) + 2  # to the nearest point of the train
rum = np.cumsum(rng.standard_normal(n)); rum -= lfilter([1], [1, -0.9995], rum) * 0.0005
rum = lowpass(rum - np.convolve(rum, np.ones(4801) / 4801, 'same'), 160)
rum = rum / (np.sqrt(np.mean(rum ** 2)) + 1e-9) * 10 ** (-30 / 20)
rg = np.clip(spd / 4, 0, 1) * np.clip(8 / dist, 0, 1) * (hall_t > 0) * g  # g: the refusal silence
AMB += np.stack([rum * rg, np.roll(rum, 240) * rg], 1)

# ---------------------------------------------------------------- hall reverb on the flap send
ir_n = int(2.3 * SR)
ti = np.arange(ir_n) / SR
ir = np.stack([lowpass(rng.standard_normal(ir_n), 5200) * np.exp(-ti * 6.9 / 2.1) for _ in (0, 1)], 1)
ir[: int(0.028 * SR)] = 0
ir /= np.sqrt(np.sum(ir ** 2))
wet = np.stack([fftconvolve(WET[:, c], ir[:, c])[: n] for c in (0, 1)], 1) * 0.55
amb_wet = np.stack([fftconvolve(AMB[:, c], ir[:, c])[: n] for c in (0, 1)], 1) * 0.35
for a_, b_ in quiet:  # the refusal stop cuts the room's tail too
    m_ = (hall_t >= a_) & (hall_t < b_)
    wet[m_] = 0; amb_wet[m_] = 0

def save(x, path):
    x = x[: int(TOTAL * SR)]
    pk = np.max(np.abs(x))
    if pk > 0.98:
        x = x * 0.98 / pk
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())
    return pk

p1 = save(DRY + wet, os.path.join(HERE, "hall_sfx.wav"))
p2 = save(AMB + amb_wet, os.path.join(HERE, "hall_amb.wav"))
json.dump({"events": EVENTS}, open(os.path.join(HERE, "hall_events.json"), "w"), indent=1)
print(f"hall_sfx.wav peak {p1:.2f}, hall_amb.wav peak {p2:.2f}, {len(EVENTS)} marked events, {TOTAL:.2f} s")
