"""#827 import_omx allows out-of-bundle table paths, drops heterogeneous SQLite columns, fails on keyword columns, and ignores fatal verification.

Bug signal (any of): 1) re-importing a table with an "order" column fails with a syntax error;
2) heterogeneous JSONL rows import with success=True and body silently NULL; 3) a manifest path
"../outside.jsonl" is read from outside omx_dir; 4) a fatal run_verification still gives success=True.
Fixed: 1 succeeds, 2/3/4 are rejected (success=False or raise). Points 5 (pragmas) not checked.
Source: reporter's snippet adapted.
"""
import json
import os
import sqlite3
import sys
from pathlib import Path
from unittest.mock import patch

from openminion.modules.storage.migrations import export_omx, import_omx
from openminion.modules.storage.migrations.models import Finding, VerificationReport

root = Path(os.getcwd())
bugs, fixed = [], []


def rows(db):
    with sqlite3.connect(str(db)) as conn:
        return conn.execute("SELECT id, body FROM notes ORDER BY id").fetchall()


def attempt(fn):
    try:
        return fn(), None
    except Exception as exc:  # a fixed version may raise instead of returning success=False
        return None, exc


# 1. keyword column
src1 = root / "kw.db"
with sqlite3.connect(str(src1)) as conn:
    conn.execute('CREATE TABLE items ("id" INTEGER PRIMARY KEY, "order" INTEGER NOT NULL)')
    conn.execute('INSERT INTO items ("order") VALUES (10)')
    conn.commit()
export_omx(db_path=src1, module_id="task", module_application_id=123, export_dir=root / "omx1")
rep1, exc1 = attempt(lambda: import_omx(omx_dir=root / "omx1", target_db_path=root / "kw_out.db"))
(fixed if rep1 is not None and rep1.success else bugs).append(
    f"1:keyword success={getattr(rep1, 'success', None)} err={getattr(rep1, 'error', None) or exc1}")

# 2. heterogeneous rows
src2 = root / "het.db"
with sqlite3.connect(str(src2)) as conn:
    conn.execute('CREATE TABLE notes ("id" INTEGER PRIMARY KEY, "body" TEXT)')
    conn.commit()
omx2 = root / "omx2"
export_omx(db_path=src2, module_id="task", module_application_id=123, export_dir=omx2)
tfile = omx2 / "tables" / "notes.jsonl"
tfile.write_text('{"id": 1}\n{"id": 2, "body": "kept?"}\n', encoding="utf-8")
rep2, exc2 = attempt(lambda: import_omx(omx_dir=omx2, target_db_path=root / "het_out.db", verify_checksums=False))
r2 = rows(root / "het_out.db") if rep2 is not None and rep2.success else None
(bugs if r2 is not None and (2, "kept?") not in r2 else fixed).append(f"2:heterogeneous rows={r2} exc={exc2}")

# 3. path outside omx_dir
(root / "outside.jsonl").write_text('{"id": 99, "body": "outside"}\n', encoding="utf-8")
manifest = json.loads((omx2 / "manifest.json").read_text(encoding="utf-8"))
manifest["tables"][0]["path"] = "../outside.jsonl"
(omx2 / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
rep3, exc3 = attempt(lambda: import_omx(omx_dir=omx2, target_db_path=root / "trav_out.db", verify_checksums=False))
r3 = rows(root / "trav_out.db") if rep3 is not None and rep3.success else None
(bugs if r3 and (99, "outside") in r3 else fixed).append(f"3:outside-path rows={r3} exc={exc3}")

# 4. fatal verification
manifest["tables"][0]["path"] = "tables/notes.jsonl"
tfile.write_text('{"id": 1, "body": "ok"}\n', encoding="utf-8")
(omx2 / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
bad = VerificationReport(module_id="task", db_path=str(root / "ver_out.db"), level="quick",
                         quick_check="corrupt", integrity_check=None,
                         findings=[Finding(severity="fatal", code="quick_check_failed", message="corrupt")], ok=False)
with patch("openminion.modules.storage.migrations.transfer.run_verification", return_value=bad):
    rep4, exc4 = attempt(lambda: import_omx(omx_dir=omx2, target_db_path=root / "ver_out.db", verify_checksums=False))
(bugs if rep4 is not None and rep4.success else fixed).append(
    f"4:fatal-verification success={getattr(rep4, 'success', None)} exc={exc4}")

if bugs:
    print(f"BUG: {'; '.join(bugs)} | ok: {'; '.join(f.split(' ')[0] for f in fixed)}")
    sys.exit(1)
print(f"FIXED: {'; '.join(fixed)}"[:400])
sys.exit(0)
