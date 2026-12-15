"""Turn a row of per-version outcomes into one verdict per issue. Pure, no I/O."""
from __future__ import annotations


def vkey(v: str) -> tuple:
    return (1, ()) if v == "dev" else (0, tuple(int(x) for x in v.split(".")))


def verdict(row: dict[str, str]) -> dict:
    """row: {version: FIXED|BUG|FLAKY|ERROR}. Released versions are ordered; 'dev' is separate."""
    released = sorted((v for v in row if v != "dev"), key=vkey)
    dev = row.get("dev")
    if not released:
        return {"verdict": "INCONCLUSIVE", "reason": "no released version ran"}
    latest = released[-1]
    last = row[latest]
    seq = [(v, row[v]) for v in released if row[v] in ("FIXED", "BUG")]

    regressed = None
    seen_fixed = None
    for v, o in seq:
        if o == "FIXED":
            seen_fixed = seen_fixed or v
        elif seen_fixed:
            regressed = {"fixed_in": seen_fixed, "broken_again_in": v}
            seen_fixed = None

    if last == "FLAKY":
        return {"verdict": "FLAKY", "reason": f"repeats disagreed on {latest}"}
    if last == "ERROR":
        return {"verdict": "INCONCLUSIVE", "reason": f"check could not run on {latest}"}
    if last == "BUG":
        if dev == "FIXED":
            return {"verdict": "FIXED_ON_DEV_NOT_IN_WHEEL", "latest": latest}
        return {"verdict": "STILL_REPRODUCES", "latest": latest, "regressed": regressed}

    # last == FIXED: first version of the final unbroken FIXED streak.
    first = latest
    for v, o in reversed(seq):
        if o != "FIXED":
            break
        first = v
    bug_seen = any(o == "BUG" for _, o in seq)
    out = {"verdict": "REGRESSED_THEN_FIXED" if regressed else "FIXED",
           "first_fixed_in": first, "regressed": regressed}
    if not bug_seen:
        # Never reproduced inside the tested range: fixed at or before the oldest version tested.
        out["first_fixed_in"] = f"<={first}"
        out["note"] = "bug not reproduced on any tested version"
    return out

