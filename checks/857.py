"""#857 session: SQLiteSessionStore(":memory:").close() leaks temporary storage directory on disk.

Bug signal: after store.close(), a new openminion-session-store-* directory is still on disk.
Fixed: it is removed. Detects the dir by listing tempfile.gettempdir() before/after, so it does not
depend on the private _temp_root attribute.
Source: reporter's snippet adapted.
"""
import pathlib
import sys
import tempfile

from openminion.modules.session.storage.store import SQLiteSessionStore

tmp = pathlib.Path(tempfile.gettempdir())
pattern = "openminion-session-store-*"
before = set(tmp.glob(pattern))
store = SQLiteSessionStore(":memory:")
created = set(tmp.glob(pattern)) - before
store.close()
if not created:
    print("no openminion-session-store-* temp dir created; cannot judge")
    sys.exit(2)
left = [p for p in created if p.exists()]
if left:
    print(f"BUG: temp dir still exists after close: {left[0].name}")
    sys.exit(1)
print("FIXED: temp dir removed on close")
sys.exit(0)
