"""Every OpenMinion check on this machine, compared with the stored Linux result: the last release with the bug, and the newest.

    PYTHONPATH=. python measure/windows.py measure/windows.json
"""
import json, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from fixwatch import runner
from fixwatch.verdict import vkey
jobs=[]
for src,d in (("golden","checks"),("agent","checks/agent")):
    for f in sorted(Path("results",src).glob("*.json")):
        o=json.loads(f.read_text(encoding="utf-8"))["outcome"]
        s=Path(d,f.name).with_suffix(".py")
        bug=[v for v in o if v!="dev" and o[v]=="BUG"]; rel=[v for v in o if v!="dev"]
        for v in ([max(bug,key=vkey)] if bug else [])+[max(rel,key=vkey)]: jobs.append((src,s,v,o[v]))
for v in {j[2] for j in jobs}: runner.ensure_env(v)
def go(j):
    src,s,v,want=j; r=runner.run_once(s,v); got=runner.classify(r)
    return {"source":src,"issue":s.stem,"version":v,"linux":want,"here":got,"same":got==want,"seconds":r.seconds}|({} if got==want else {"stdout":r.stdout_tail[-400:],"stderr":r.stderr_tail[-400:]})
with ThreadPoolExecutor(4) as ex: rows=list(ex.map(go,jobs))
Path(sys.argv[1]).write_text(json.dumps({"host":runner.host(),"runs":rows},indent=1),encoding="utf-8")
bad=[r for r in rows if not r["same"]]; print(len(rows),"runs,",len(rows)-len(bad),"same as Linux")
for r in bad: print(r)
