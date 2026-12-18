"""S00 cold open: the flip plan for every split-flap unit, shared by the picture and the sound.

  python scripts/hook_plan.py      # from video/film; writes src/scenes/hook/plan.json

The hook shows only the problem. The board has one row per issue labelled awaiting release (68: the 53 checkable
rows + the 15 typed-reason rows, from data.json, sorted by number), each with its issue number and a status unit
reading AWAITING RELEASE, and between them the issue's real GitHub title (data/issues_full.json, upper-cased for the
flaps, cut at a word with an ellipsis), one character per flap. No results here: the hook doesn't answer which release
has which fix. Everything clatters and settles while the voice says
"Sixty-eight ... awaiting release". On "...the package you installed?" one leaf (#384's) starts to fall, catches
half-way and hangs there. The picture (Hook.tsx) and the sound (audio/hook_sfx.py) read the same flip times.
Settle timing is irregular: noise blobs, row jitter, a few late units.
"""
import json, math
from pathlib import Path
import numpy as np

FILM = Path(__file__).resolve().parents[1]
DATA = json.loads((FILM / "src" / "data.json").read_text(encoding="utf-8"))
DASH = DATA["dash"]
V = DASH["versions"]
TITLES = {i["number"]: i["title"] for i in json.loads((FILM.parents[1] / "data" / "issues_full.json").read_text(encoding="utf-8"))}
NUMS = sorted([r["n"] for r in DASH["rows"]] + [s["n"] for s in DASH["skips"]])
assert len(NUMS) == DASH["counts"]["labelled"], "the board must have one row per labelled issue"
rng = np.random.default_rng(384)

# timing anchors (seconds from S00 start), from the voice: s01a at 1.3 s, s01b's "installed?" at ~8.32 s
CATCH = 8.32   # #384's leaf starts to fall ... and catches half-way

# Board.tsx's unit sizes and pitch (world units)
TW, TH, PX, PY, NUMW, STW = 1.0, 0.62, 1.08, 0.74, 1.7, 3.9
cols, rows = len(V), len(NUMS)
x0 = -((cols - 1) * PX) / 2
yTop = ((rows - 1) * PY) / 2
X = lambda c: x0 + c * PX
Y = lambda r: yTop - r * PY
numX = x0 - PX / 2 - 0.12 - NUMW / 2
stX = x0 + (cols - 1) * PX + PX / 2 + 0.16 + STW / 2
headY = yTop + PY * 1.25

# the title column: one flap per character, across the width the version columns take on the results board
NCH = 56
CP = (cols * PX) / NCH; CW = round(CP * 0.94, 4)
CX = lambda c: x0 - PX / 2 + (c + 0.5) * CP
def fit(s: str) -> str:
    s = " ".join(s.replace("`", "").split()).upper()
    if len(s) > NCH:
        cut = s[: NCH - 1]
        if s[NCH - 1] != " " and cut.rfind(" ") > NCH * 0.5: cut = cut[: cut.rfind(" ")]
        s = cut.rstrip(" ,:;(-") + "\u2026"
    return s.ljust(NCH)
HEAD_L, HEAD_R = "FIX FOR", f"LATEST RELEASE {DASH['versions'][-2]}"
assert DASH["versions"][-1] == "dev"
HEAD_C = f"AS OF {DATA['readme']['snapshot'].upper()}"
HEAD = HEAD_L + HEAD_C.center(NCH - len(HEAD_L) - len(HEAD_R)) + HEAD_R
assert len(HEAD) == NCH

labels: list[str] = []
def L(s: str) -> int:
    if s not in labels: labels.append(s)
    return labels.index(s)

AW = "AWAITING RELEASE"
GLYPHS = [chr(c) for c in range(65, 91)] + [str(d) for d in range(10)]
nums = [f"#{n}" for n in NUMS]

def chaff(kind: str) -> int:
    if kind == "char": return L(GLYPHS[rng.integers(len(GLYPHS))])
    if kind == "status": return L(V[rng.integers(len(V))])
    return L(nums[rng.integers(len(nums))])

waves = [(rng.uniform(0.08, 0.35), rng.uniform(0, 2 * math.pi), rng.uniform(0, 2 * math.pi)) for _ in range(5)]
def blob(x, y):
    return sum(math.sin(k * (x * math.cos(a) + y * math.sin(a)) + p) for k, a, p in waves) / len(waves)

units = []
def unit(kind, x, y, w, pre, row):
    units.append(dict(k=kind, x=round(x, 4), y=round(y, 4), w=w, row=row, pre=pre))

unit("num", numX, headY, NUMW, L("ISSUE"), -1)
for c, ch in enumerate(HEAD): unit("char", CX(c), headY, CW, L(ch.strip()), -1)
unit("status", stX, headY, STW, L("STATUS"), -1)
for r, n in enumerate(nums):
    unit("num", numX, Y(r), NUMW, L(n), r)
    for c, ch in enumerate(fit(TITLES[NUMS[r]])): unit("char", CX(c), Y(r), CW, L(ch.strip()), r)
    unit("status", stX, Y(r), STW, L(AW), r)
HERO = next(i for i, u in enumerate(units) if u["k"] == "status" and u["row"] == 0)  # #384's status unit
row_lag = rng.normal(0, 0.12, rows + 1)

out = []
for i, u in enumerate(units):
    f = []  # [t, label, dur, kind]  kind: 0 normal, 2 = falls and catches half-way (hangs)
    if i == HERO:
        # macro: a few unhurried flicks through the release wheels, then it settles on AWAITING RELEASE
        for t, v in zip([0.1, 0.42, 0.68, 0.88], V[:4]): f.append([t, L(v), 0.13, 0])
        f.append([1.06, u["pre"], 0.15, 0])
        f.append([CATCH, L(""), 60.0, 2])
    else:
        # the whole hall clatters and comes to rest while "Sixty-eight ... awaiting release" is spoken
        if u["row"] < 0: ts = 1.5 + 0.9 * rng.random()
        else: ts = 1.55 + 1.7 * min(1, (u["row"] + 1) / 24) + 0.9 * max(0, u["row"] - 23) / rows + 0.4 * blob(u["x"], u["y"]) + row_lag[u["row"] + 1] + rng.uniform(-0.1, 0.2)
        if rng.random() < 0.04: ts += rng.uniform(0.3, 0.8)  # a few stragglers
        ts = min(4.9, max(1.2, ts))
        t = -rng.uniform(0, 0.25) + (0.0 if rng.random() < 0.6 else rng.uniform(0.2, 0.9))
        while t < ts - 0.08:
            f.append([t, chaff(u["k"]), 0.075, 0]); t += rng.uniform(0.09, 0.26)
        f.append([ts, u["pre"], 0.11, 0])
    out.append(dict(k=u["k"], x=u["x"], y=u["y"], w=u["w"], i0=f[0][1], f=[[round(a, 4), b, round(c, 4), d] for a, b, c, d in f]))

settled = max(o["f"][-1][0] + o["f"][-1][2] for j, o in enumerate(out) if j != HERO)
assert settled < CATCH - 2, "the board must be still well before the question"
plan = dict(labels=labels, units=out, hero=HERO, catch=CATCH, settled=round(settled, 3),
            head=dict(TW=TW, TH=TH, PX=PX, PY=PY, NUMW=NUMW, STW=STW, CHW=CW, headY=headY, numX=numX, stX=stX, yTop=yTop, yBot=Y(rows - 1)))
p = FILM / "src" / "scenes" / "hook" / "plan.json"
p.write_text(json.dumps(plan, separators=(",", ":")), encoding="utf-8")
print(f"{len(out)} units ({rows} issues), {sum(len(o['f']) for o in out)} flips, hero={HERO}, settled by {settled:.2f}s, catch at {CATCH}s -> {p} ({p.stat().st_size // 1024} KB)")
