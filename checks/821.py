"""#821 fetch URL policy crashes or misclassifies malformed IPv6 URLs, invalid/zero ports, and embedded whitespace.

Bug signal: core_http.fetch raises (InvalidURL / ValueError) for malformed URLs, or classifies an
out-of-range port as SSRF_BLOCKED. Fixed: every case returns error code INVALID_URL.
None of these cases reach the network on either side (they fail at parse/port validation).
Source: reporter's snippet adapted.
"""
import sys

from openminion.tools.fetch.providers.core_http import provider as core_http

bugs, fixed = [], []
for url, allow in (
    ("http://127.0.0.1:abc/x", True),
    ("http://127.0.0.1:8080/a b", True),
    ("http://[::1/x", False),
    ("https://example.com:99999/x", False),
):
    try:
        res = core_http.fetch({"url": url, "allow_private_hosts": allow})
    except Exception as exc:
        bugs.append(f"{url} crashed {type(exc).__name__}")
        continue
    code = ((res or {}).get("error") or {}).get("code") if isinstance(res, dict) else None
    if code == "INVALID_URL":
        fixed.append(url)
    else:
        bugs.append(f"{url} -> {code}")

if bugs:
    print("BUG: " + "; ".join(bugs))
    sys.exit(1)
print("FIXED: all malformed URLs return INVALID_URL")
sys.exit(0)
