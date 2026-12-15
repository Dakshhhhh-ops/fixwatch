"""#484 BlobStoreFS loses content-addressability when identical content is stored under two extensions.

Bug signal: put_bytes(same, ext='txt') then put_bytes(same, ext='json') leaves both <hash>.txt and
<hash>.json and stat(hash) no longer describes the first blob (path/media_type of the .json write).
Fixed: stat(hash) is consistent with a single well-defined blob (second put idempotent, or both kept
distinct with stat(hash) still matching the first write).
Source: written from issue text.
"""
import os
import sys
import traceback


def _crash(t, v, tb):  # crash = could not run (exit 3), never a false BUG
    traceback.print_exception(t, v, tb)
    sys.stdout.flush()
    sys.stderr.flush()
    import os as _os
    _os._exit(3)


sys.excepthook = _crash
from pathlib import Path

from openminion.modules.storage.backends.blob_store import BlobStoreFS

store = BlobStoreFS(Path(os.getcwd()) / "blobs")
data = b"identical content\n"
ref_txt = store.put_bytes(data, media_type="text/plain", ext="txt")
ref_json = store.put_bytes(data, media_type="application/json", ext="json")
st = store.stat(ref_txt.hash)
files = sorted(p.name.split(".", 1)[-1] for p in Path(ref_txt.path).parent.iterdir()
               if p.is_file() and not p.name.endswith(".meta.json") and not p.name.startswith("."))
with store.open(ref_txt.hash) as fh:
    opened_ok = fh.read() == data
obs = (f"files={files} ref_json.path_ext={Path(ref_json.path).suffix} "
       f"stat.path_ext={Path(st['path']).suffix} stat.media_type={st['media_type']}")

if Path(st["path"]) != Path(ref_txt.path) or st["media_type"] != "text/plain":
    print(f"BUG: {obs}")
    sys.exit(1)
if opened_ok:
    print(f"FIXED: {obs}")
    sys.exit(0)
print(f"unexpected: {obs}")
sys.exit(2)
