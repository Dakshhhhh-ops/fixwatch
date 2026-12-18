"""Re-time every voice-timed file for the S00 cold open, which now carries the first two lines (s01a, s01b).

  python scripts/hook_shift.py        # from video/film; safe to re-run

How (nothing is ever shifted twice; the inputs are the *.before_hook.* originals, which this never overwrites):
1. runs the skill's vo_timeline.py (narration.json + takes + film.json, scene order incl. S00) into a temp folder and
   copies its vo_full.wav and timeline.json into narration/. S00's voice placement comes from film.json S00
   "leadIn"; its length is max(voice, S00 "min"). Scenes without lines (S01 now) keep their film.json duration.
2. moves every word / cue of public/captions/captions.json, film.srt, karaoke.ass and ship/film.srt from its time
   in the pre-hook timeline to the new one, per narration line (each line keeps its own word timing).
3. sets mix.json: music starts at S01 (so its bar grid keeps its place against every later word), duration/end.
Re-run after any change to S00's leadIn/min, to a take, or to a later scene's duration (e.g. S01 shortened).
"""
import json, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path

FILM = Path(__file__).resolve().parents[1]
VIDEO = FILM.parent
SKILL = Path(os.environ["VIDEO_TOOLS"])  # folder holding vo_timeline.py and captions.py
orig = lambda p: p.with_name(p.stem + ".before_hook" + p.suffix)

# 1. voice-first timeline into a temp dir
tmp = Path(tempfile.mkdtemp(prefix="hook_vo_"))
env = dict(os.environ, PYTHONUTF8="1")
subprocess.run([sys.executable, str(SKILL / "vo_timeline.py"), str(VIDEO / "narration.json"), str(VIDEO / "narration" / "takes"),
                "--film", str(FILM / "film.json"), "--out", str(tmp)], check=True, env=env)
NEW = json.loads((tmp / "timeline.json").read_text(encoding="utf-8"))
OLD = json.loads(orig(VIDEO / "narration" / "timeline.json").read_text(encoding="utf-8"))
shutil.copy2(tmp / "vo_full.wav", VIDEO / "narration" / "vo_full.wav")
(VIDEO / "narration" / "timeline.json").write_text(json.dumps(NEW, indent=1, ensure_ascii=False), encoding="utf-8")
shutil.rmtree(tmp, ignore_errors=True)
F = json.loads((FILM / "film.json").read_text(encoding="utf-8"))
s00 = next(s for s in NEW["scenes"] if s["id"] == "S00")
assert abs(s00["duration"] - F["scenes"][0]["duration"]) < 0.02, f"set film.json S00 duration to {s00['duration']}"

# 2. per-line offsets old -> new (words belong to the last line that starts at or before them, with 0.4 s slack)
newstart = {l["id"]: l["start"] for l in NEW["lines"]}
olds = sorted((l["start"], l["id"]) for l in OLD["lines"])
oldstart = {i: s for s, i in olds}
def off(t):
    lid = olds[0][1]
    for s, i in olds:
        if s - 0.4 <= t: lid = i
    return newstart[lid] - oldstart[lid]

p = FILM / "public" / "captions" / "captions.json"
caps = json.loads(orig(p).read_text(encoding="utf-8"))
for c in caps:
    d = round(off(c["startMs"] / 1000) * 1000)
    for k in ("startMs", "endMs", "timestampMs"):
        if k in c: c[k] += d
p.write_text(json.dumps(caps, indent=1, ensure_ascii=False), encoding="utf-8")

ts = lambda h, m, s, x: ((int(h) * 60 + int(m)) * 60 + int(s)) + int(x) / 1000
def fmt(t):
    ms = round(t * 1000)
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
for p in (FILM / "public" / "captions" / "film.srt", VIDEO / "ship" / "film.srt"):
    def cue(m):
        a, b = ts(*m.groups()[:4]), ts(*m.groups()[4:])
        d = off(a)
        return f"{fmt(a + d)} --> {fmt(b + d)}"
    p.write_text(re.sub(r"(\d\d):(\d\d):(\d\d),(\d\d\d) --> (\d\d):(\d\d):(\d\d),(\d\d\d)", cue, orig(p).read_text(encoding="utf-8")), encoding="utf-8")

p = FILM / "public" / "captions" / "karaoke.ass"
def f2(t):
    cs = round(t * 100)
    return f"{cs // 360000}:{cs // 6000 % 60:02d}:{cs // 100 % 60:02d}.{cs % 100:02d}"
def dlg(line):
    m = re.match(r"(Dialogue: [^,]*,)(\d):(\d\d):(\d\d)\.(\d\d),(\d):(\d\d):(\d\d)\.(\d\d),(.*)", line)
    if not m: return line
    g = m.groups()
    a = (int(g[1]) * 60 + int(g[2])) * 60 + int(g[3]) + int(g[4]) / 100
    b = (int(g[5]) * 60 + int(g[6])) * 60 + int(g[7]) + int(g[8]) / 100
    d = off(a)
    return f"{g[0]}{f2(a + d)},{f2(b + d)},{g[9]}"
p.write_text("\n".join(dlg(l) for l in orig(p).read_text(encoding="utf-8").split("\n")), encoding="utf-8")

# 3. mix: the music keeps its grid against the words after the hook (it was composed from S01's start)
s01 = next(s for s in NEW["scenes"] if s["id"] == "S01")["start"]
assert abs((newstart["s02a"] - oldstart["s02a"]) - s01) < 0.02, "the voice after S01 moved by something other than S01's start"
p = VIDEO / "mix.json"
mix = json.loads(p.read_text(encoding="utf-8"))
mix["duration"] = NEW["duration"]
for m in mix["music"]:
    m["start"] = round(s01, 3); m["end"] = NEW["duration"]
p.write_text(json.dumps(mix, indent=1, ensure_ascii=False), encoding="utf-8")
print(f"S00 {s00['duration']} s with voice; S01 starts {s01} s; total {NEW['duration']} s; music start {s01} s")
for l in NEW["lines"][:3]: print(f"  {l['id']} {l['start']}-{l['end']}")
