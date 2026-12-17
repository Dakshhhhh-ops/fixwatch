"""Run a real fixwatch command and log every output line with its time offset (for an honest replay in the film)."""
import json, subprocess, sys, time
cmd, out = sys.argv[2:], sys.argv[1]
t0 = time.time(); lines = []
p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace", bufsize=1)
for line in p.stdout:
    lines.append({"t": round(time.time() - t0, 2), "line": line.rstrip("\n")}); print(line, end="", flush=True)
rc = p.wait()
json.dump({"cmd": " ".join(cmd), "rc": rc, "seconds": round(time.time() - t0, 1), "lines": lines}, open(out, "w", encoding="utf-8"), indent=1)
