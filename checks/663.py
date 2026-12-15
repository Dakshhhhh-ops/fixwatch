"""#663 Reject malformed RPC nonce values during blockchain preparation and send checks.

Bug signal: _build_prepared_transaction accepts a pending nonce of JSON true / 1.75 from the RPC
client and prepares nonce "1". Fixed: the malformed nonce is rejected (_RpcFailure / error).
Source: written from issue text. Uses a fake in-process Web3-shaped client (no network); if the
optional web3/eth_abi packages are absent, minimal import stubs is registered so the real
openminion preparation code runs.
"""
import sys
import traceback


def _crash(t, v, tb):  # crash = could not run (exit 3), never a false BUG
    traceback.print_exception(t, v, tb)
    sys.stdout.flush()
    sys.stderr.flush()
    import os as _os
    _os._exit(3)


sys.excepthook = _crash

import types

try:
    import web3.exceptions  # noqa: F401
except ImportError:
    w3 = types.ModuleType("web3")
    exc_mod = types.ModuleType("web3.exceptions")
    exc_mod.Web3Exception = type("Web3Exception", (Exception,), {})
    exc_mod.ContractLogicError = type("ContractLogicError", (exc_mod.Web3Exception,), {})
    w3.exceptions = exc_mod
    w3.Web3 = type("Web3", (), {})
    w3.HTTPProvider = type("HTTPProvider", (), {})
    sys.modules["web3"] = w3
    sys.modules["web3.exceptions"] = exc_mod
try:
    import eth_abi.exceptions  # noqa: F401
except ImportError:
    ea = types.ModuleType("eth_abi")
    ea_exc = types.ModuleType("eth_abi.exceptions")
    ea_exc.DecodingError = type("DecodingError", (Exception,), {})
    ea.exceptions = ea_exc
    sys.modules["eth_abi"] = ea
    sys.modules["eth_abi.exceptions"] = ea_exc

from openminion.tools.blockchain import runtime as bc

SENDER = "0x" + "11" * 20
RECIPIENT = "0x" + "22" * 20


class FakeEth:
    chain_id = 1
    gas_price = 1
    max_priority_fee = 1

    def __init__(self, nonce):
        self._nonce = nonce

    def get_transaction_count(self, sender, block):
        return self._nonce

    def estimate_gas(self, tx):
        return 21000

    def get_block(self, which):
        return {"baseFeePerGas": None}


class FakeClient:
    def __init__(self, nonce):
        self.eth = FakeEth(nonce)

    @staticmethod
    def to_checksum_address(addr):
        return addr


request = types.SimpleNamespace(kind="native_transfer", to_address=RECIPIENT, value_wei=0)
account = types.SimpleNamespace(address=SENDER)


def prepare(nonce):
    try:
        normalized = bc._build_prepared_transaction(request, FakeClient(nonce), account, 1)[0]
        return f"prepared nonce={normalized['nonce']}"
    except Exception as exc:
        return f"rejected {type(exc).__name__}"


control = prepare(9)
if control != "prepared nonce=9":
    print(f"unexpected control: {control}")
    sys.exit(2)
seen = {"true": prepare(True), "1.75": prepare(1.75)}
if any(v.startswith("prepared") for v in seen.values()):
    print(f"BUG: {seen}")
    sys.exit(1)
print(f"FIXED: {seen} (control 0x9 -> {control})")
sys.exit(0)
