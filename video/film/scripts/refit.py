"""Refit every in-scene cue of film.json to the voice: shot edges, flips, zooms, overlays and the scene "sfx" lists
land on the word that names them (word times from public/captions/captions.json, scene starts from
narration/timeline.json). Also updates sound_map.json's beats/hits/silence from the same words.

  python scripts/refit.py                 # from video/film; rewrites film.json and ../sound_map.json
  python scripts/refit.py --post ../sfx_cues.json   # after cues_from_film: cascade transitions get flap_cascade
"""
import json, re, sys
from pathlib import Path

FILM = Path(__file__).resolve().parents[1]
VIDEO = FILM.parent
F = json.loads((FILM / "film.json").read_text(encoding="utf-8"))
TL = json.loads((VIDEO / "narration" / "timeline.json").read_text(encoding="utf-8"))
CAP = json.loads((FILM / "public" / "captions" / "captions.json").read_text(encoding="utf-8"))
START = {s["id"]: s["start"] for s in TL["scenes"]}
DUR = {s["id"]: s["duration"] for s in TL["scenes"]}
norm = lambda w: re.sub(r"[^\w#:.,-]", "", w.strip().lower()).strip(".,:?")


def W(sid, word, n=1):
    """Seconds from the scene start to the n-th time `word` is spoken in that scene."""
    hits = [c["startMs"] / 1000 - START[sid] for c in CAP
            if START[sid] <= c["startMs"] / 1000 < START[sid] + DUR[sid] and norm(c["text"]) == norm(word)]
    assert len(hits) >= n, f"{sid}: '{word}' not spoken"
    return round(hits[n - 1], 2)


def scene(sid):
    return next(s for s in F["scenes"] if s["id"] == sid)


def edges(s, *e):
    """Shot i runs from e[i] to e[i+1] (last to the scene end); shares are those lengths in seconds."""
    d = DUR[s["id"]]
    assert len(e) == len(s["shots"]) and list(e) == sorted(e) and e[0] == 0 and e[-1] < d, (s["id"], e)
    for sh, a, b in zip(s["shots"], e, list(e[1:]) + [d]):
        sh["share"] = round(b - a, 2)


def post(path):
    """cues_from_film gives every non-cut transition a whoosh; the cascade is the flap clatter instead."""
    cues = json.loads(Path(path).read_text(encoding="utf-8"))
    t0, swap = 0.0, []
    for s in F["scenes"]:
        tr = s.get("transition") or {}
        if tr.get("type") == "cascade":
            swap.append((round(t0 + s["duration"] + tr.get("dur", 0.5) / 2, 3), round(t0 + s["duration"], 3)))
        t0 += s["duration"]
    out = []
    for c in cues["cues"]:
        m = next((st for mid, st in swap if c["sfx"] == "whoosh" and abs(c["t"] - mid) < 0.01), None)
        out.append({"t": m, "sfx": "flap_cascade", "db": -13, "align": "start"} if m is not None else c)
    cues["cues"] = sorted(out, key=lambda c: c["t"])
    Path(path).write_text(json.dumps(cues, indent=1), encoding="utf-8")
    print(f"{len(swap)} cascade transitions -> flap_cascade in {path}")


if "--post" in sys.argv:
    post(sys.argv[sys.argv.index("--post") + 1])
    sys.exit()

fx = lambda at, sfx, db=-14, align="peak": {"at": round(at, 2), "sfx": sfx, "db": db, "align": align}

# S01: 68 card zoom on "Sixty-eight", the AWAITING RELEASE row clatters in on "awaiting"
s = scene("S01")
edges(s, 0, W("S01", "Which"))
for sh in s["shots"]:
    sh["zooms"][0]["at"] = 0.3
    sh["flaprow"]["lines"][0]["states"][0]["at"] = W("S01", "awaiting")
s["sfx"] = [fx(W("S01", "awaiting"), "flap_cascade", -18, "start")]

# S02: the wordmark; punch on "wheels"
s = scene("S02")
edges(s, 0, W("S02", "wheels"))
s["sfx"] = [fx(0.2, "flap_cascade", -15, "start")]

# S03: row #384 flips along "Three runs on every released wheel"; the control note on "BUG"
s = scene("S03")
flip, stag = W("S03", "Three"), 0.13
edges(s, 0, W("S03", "dev"), W("S03", "FIXED"))
for sh in s["shots"]:
    sh.update(focus=384, rowFlipAt=flip, rowStagger=stag)
    sh["notes"][0].update(at=W("S03", "runs"), dur=2.6)
    sh["notes"][1].update(at=W("S03", "BUG"), dur=round(DUR["S03"] - W("S03", "BUG") - 0.1, 2))
s["sfx"] = [fx(flip, "flap", -16), fx(flip + stag, "flap", -17)] + [fx(flip + stag * k, "flap_soft", -23) for k in range(2, 19)]

# S04: the #384 dialog opens on "Issue 384" (capture click at 13.2 s); sha256 row on "1,179"; overlays on their words
s = scene("S04")
CLICK = 13.2  # D1.events.json: click #384 (CAPTURES.md)
trim = round(CLICK - W("S04", "Issue"), 2)
edges(s, 0, W("S04", "1,179"), W("S04", "Every"))
for sh in s["shots"]:
    sh["trimBefore"] = trim
s["shots"][1].update(punch=1.1, pfocus=[0.5, 0.45])
s["overlays"][0].update(at=W("S04", "1,179"), dur=round(DUR["S04"] - W("S04", "1,179") - 0.1, 2))
s["overlays"][1].update(at=W("S04", "Every"), dur=round(DUR["S04"] - W("S04", "Every") - 0.1, 2))
s["sfx"] = [fx(W("S04", "Issue"), "click", -16), fx(W("S04", "1,179"), "hit", -16)]

# S05: skips on "checked", 53 rows flip to FIXED on "All" (the drop), histogram on "shipped", CI on "They're"
s = scene("S05")
s.pop("riserInto", None)
if len(s["shots"]) == 3:
    s["shots"].append(dict(s["shots"][2]))
s["shots"][2]["group"] = s["shots"][3]["group"] = "g3"
s["shots"][3].update(punch=1.1, pfocus=[0.5, 0.4])
edges(s, 0, W("S05", "All"), W("S05", "They're"), W("S05", "not"))
for sh in s["shots"][:2]:
    sh.update(skipsAt=W("S05", "checked"), statusAt=W("S05", "All"), histAt=W("S05", "shipped"))
s["sfx"] = [fx(W("S05", "All"), "riser", -12, "end"), fx(W("S05", "All"), "flap_cascade", -11, "start")]

# S06: replay clock from "An", answer on "Its", check on "Plain", the flap lands on "ACCEPTED"
s = scene("S06")
rep, ans, chk, slam = round(W("S06", "An") - 0.3, 2), W("S06", "Its"), W("S06", "Plain"), W("S06", "ACCEPTED")
edges(s, 0, W("S06", "An"), W("S06", "gets"), W("S06", "384."), W("S06", "0.1.12"), chk)
for i, sh in enumerate(s["shots"]):
    sh.pop("punch", None); sh.pop("pfocus", None)
    if i in (1, 3):
        sh.update(punch=1.06, pfocus=[0.5, 0.0])
    if i == 5:
        sh.update(punch=1.08, pfocus=[0.7, 0.3])
    sh["answerFlips"] = [W("S06", "0.1.12"), W("S06", "#405"), W("S06", "BUG")]
for sh in s["shots"]:
    sh.update(replayAt=rep, replayDur=round(ans - rep, 2), answerAt=ans, checkAt=chk, spinAt=round(slam - 2.3, 2), slamAt=slam)
s["sfx"] = [fx(W("S06", w), "flap", -15) for w in ("0.1.12", "#405", "BUG")] + [fx(slam, "flap_spin", -14, "end"), fx(slam, "flap_hard_stop", -8), fx(slam, "low_thud", -13)]

# S07: digest
s = scene("S07")
edges(s, 0, W("S07", "every"))

# S08: reply (callout on "narrower"), checklist map on "So", wall on "372", counts on their numbers
s = scene("S08")
w0 = W("S08", "372")
if len(s["shots"]) == 5:
    s["shots"].insert(3, dict(s["shots"][2]))
s["shots"][2]["group"] = s["shots"][3]["group"] = "g2"
s["shots"][3].update(punch=1.12, pfocus=[0.5, 0.35])
edges(s, 0, W("S08", "acceptance"), W("S08", "So"), W("S08", "checklist"), w0, W("S08", "126"))
for sh in s["shots"][:2]:
    sh["callouts"][0].update(at=W("S08", "narrower"), dur=2.2)
s["shots"][1].update(punch=1.1, pfocus=[0.4, 0.46])
for sh in s["shots"][4:]:
    sh["cues"] = {k: round(W("S08", w) - w0, 2) for k, w in (("covered", "35"), ("partial", "126"), ("gap", "200"), ("hold", "11"))}
    sh["pullAt"] = round(W("S08", "hold") + 0.6 - w0, 2)
s["sfx"] = [fx(w0, "flap_cascade", -12, "start"), fx(W("S08", "11"), "hit", -15)]

# S09: matrix page, then the probe sweep on "36"; each always-FAIL row on its own words
s = scene("S09")
p0 = W("S09", "36")
rows = [W("S09", "subagent"), W("S09", "capability"), W("S09", "ProviderError")]
edges(s, 0, p0, *[round(r - 0.2, 2) for r in rows])
s["shots"][0]["overlays"][0].update(at=0.3, dur=round(p0 - 0.5, 2))
for sh in s["shots"][1:]:
    sh.update(sweepAt=0.2, cues=[round(r - p0, 2) for r in rows])
s["sfx"] = [fx(r, "hit", -16) for r in rows]

# S10: slabs on their words, the gate stops the extractor's script on "decides", then the model/job table
s = scene("S10")
cue = {"gh": W("S10", "issues"), "venv": W("S10", "hash-checked"), "checks": W("S10", "strict"),
       "agents": W("S10", "Agents"), "gate": W("S10", "gate"), "ci": W("S10", "CI")}
tab = round(W("S10", "hosted") - 0.4, 2)  # the table lands on the hosted-model line
edges(s, 0, cue["checks"], cue["agents"], tab, round(tab + (DUR["S10"] - tab) / 2, 2))
for sh in s["shots"][:3]:
    sh.update(cues=cue, blockAt=round(W("S10", "decides") + 0.2, 2))
    sh["traces"][0]["at"] = W("S10", "propose")
for sh in s["shots"][3:]:
    sh.update(at=0.3, stagger=0.25)
    sh["rows"][0]["note"] = ("earlier extractor run, {agents.extractor384.date}: {agents.extractor384.reason}, "
                             "so plain code refused its script")
s["sfx"] = [fx(t, "slab_thunk", -15) for t in cue.values()] + [fx(W("S10", "decides") + 0.2, "gate_knock", -14)]

# S11: recap lines on their first words
s = scene("S11")
la = [W("S11", "Every"), W("S11", "A"), W("S11", "53")]
edges(s, 0, round(la[1] - 0.1, 2), round(la[2] - 0.1, 2))
for sh in s["shots"]:
    sh["lineAt"] = la
# what backs "refused": the hosted agent's accepted #766 check, rejected by the plain-code matrix; overlay times run on the group clock
sh = s["shots"][1]
sh["overlays"] = [{"kind": "label", "at": round(s["shots"][0]["share"] + 0.4, 2), "dur": round(sh["share"] - 0.6, 2), "x": 0.5, "y": 0.8, "tone": "bad",
                   "text": "#766: agent accepted its check · matrix: ERROR from {agents.hosted.r766.errFrom} → {agents.hosted.r766.verdict}"}]
s["riserInto"] = True
s["sfx"] = [fx(t, "flap", -14) for t in la]

# S12: "Not done yet" list, then AWAITING RELEASE -> EVIDENCE / TYPED REASON on their words, then PR #210 + reply
s = scene("S12")
if s["shots"][0]["type"] != "kinetic":
    s["shots"].insert(0, {"type": "kinetic", "kicker": "Not done yet", "lines": ["A Cortensor Portal run", "A model that writes checks that hold"]})
s["shots"][0].update(lineAt=[W("S12", "Portal"), W("S12", "model")], emphasis=[], share=1)
f0 = round(W("S12", "Sixty-eight") - 0.3, 2)
pair = round(W("S12", "Fixwatch") - 0.3, 2)
edges(s, 0, f0, W("S12", "Now"), pair)
for sh in s["shots"][1:3]:
    sh["lines"][0]["states"][1]["at"] = round(W("S12", "evidence") - f0, 2)
    sh["lines"][1]["states"][1]["at"] = round(W("S12", "reason") - f0, 2)
s["shots"][3]["overlays"][0].update(at=0.3, dur=round(DUR["S12"] - pair - 0.4, 2))
s["sfx"] = [fx(W("S12", "evidence"), "flap", -14), fx(W("S12", "reason"), "flap", -14)]

(FILM / "film.json").write_text(json.dumps(F, indent=1, ensure_ascii=False), encoding="utf-8")

# sound map: beats at scene starts and spoken hits, the silence right before the flap lands on "ACCEPTED"
sm_p = VIDEO / "sound_map.json"
sm = json.loads(sm_p.read_text(encoding="utf-8"))
A = lambda sid, w: round(START[sid] + W(sid, w), 2)
acc = A("S06", "ACCEPTED")
at = {"cold_open_dashboard": 0, "turn_wordmark": START["S02"], "method_board": START["S03"], "hero_384_dialog": START["S04"],
      "result_build": START["S05"], "all_53_drop": A("S05", "All"), "why_not_a_model": START["S06"], "flap_spin": round(acc - 2.3, 2),
      "refusal_silence": round(acc - 0.6, 2), "refused_return": acc, "digest_accepted": START["S07"], "maintainer_reply": START["S08"],
      "checklist_wall": round(START["S08"] + W("S08", "So"), 2), "blocks_probes": START["S09"], "under_the_hood": START["S10"],
      "recap_lift": START["S11"], "close": START["S12"], "wordmark_swell": round(A("S12", "Fixwatch") - 0.66, 2), "end_card": START["END"]}
for b in sm["beats"]:
    b["t"] = round(at[b["name"]], 2)
sm["duration"] = TL["duration"]
sm["hits"].update(turn=START["S02"], all_53=A("S05", "All"), refusal_stop=round(acc - 0.6, 2), refusal_thud=acc,
                  checklist_wall=A("S08", "372"), recap=A("S11", "Every"), fixwatch=A("S12", "Fixwatch"))
sm["silences"][0]["t"] = round(acc - 0.6, 2)
sm["silences"][0]["why"] = "music cut while the S06 flap spins its last 0.6 s; the flap lands on the narrator's 'ACCEPTED'"
sm_p.write_text(json.dumps(sm, indent=2, ensure_ascii=False), encoding="utf-8")
print("refit done:", {k: v for k, v in sm["hits"].items()})
