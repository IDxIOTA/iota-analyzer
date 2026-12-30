#!/usr/bin/env python3
"""Zero-SU Live DeFi, Stablecoin, Liquid Staking, Oracle & Consumer Risk Collector.

Reads live IOTA Mainnet JSON-RPC and GraphQL state (0 Sentio Units) across:
  1. Virtue Money (vUSD): all live CDP vaults + Stability Pool (Earn) positions,
     exact -5%..-90% liquidation waterfall, Whale #2 cliff, underwater iBTC vaults,
     Full vs. Ex-Whale #1 Earn coverage, and VUSD supply reconciliation.
  2. Liquid Staking Trio: TokenLabs (vIOTA + validators + StakePool + FORGE AMM),
     Swirl (stIOTA + paused safe-exit check + validators), and Idunn Staking
     (IDUNN 10 slots + BALDUR 20 slots / 7 groups + latest ValidatorChanged events).
  3. Echo iBTC (live supply + BridgeInner paused/frozen boolean) and IOTA Foundation
     Gate (live reserve drawdown + Jan 31, 2027 IOTA EVM shutdown countdown).
  4. REAL Markets (13 Primary + 5 Secondary live markets, FeePots, mark prices,
     USDT0 vaults), Pools Finance (14-pool GraphQL MTM TVL), Pyth Lazer (17 live
     cross-rate feeds), USDT0 supply & destination allocation, .iota Names Jan-Feb
     2027 renewal cliff, and IOTA Punks live bridged count.

Strict unit invariant: all native token amounts are strictly in IOTA (1 IOTA = 1e9
raw on-chain base units). Never outputs fractional or multiplied IOTA prefixes.
"""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
import time
import urllib.error
import urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from typing import Any

RPC_URL = "https://api.mainnet.iota.cafe"
GRAPHQL_URL = "https://graphql.mainnet.iota.cafe"
OKX_BTC_TICKER_URL = "https://www.okx.com/api/v5/market/ticker?instId=BTC-USDT"
HTTP_TIMEOUT_SEC = 15
USER_AGENT = "iota-analyzer-live-collector/1.0"

IOTA_DECIMALS_DIVISOR = 1_000_000_000.0
STABLE_6DEC_DIVISOR = 1_000_000.0
IBTC_10DEC_DIVISOR = 10_000_000_000.0
MS_PER_YEAR = 31_536_000_000.0
EVM_SHUTDOWN_DATE_UTC = "2027-01-31"
EVM_SHUTDOWN_EPOCH_SEC = int(datetime(2027, 1, 31, 23, 59, 59, tzinfo=timezone.utc).timestamp())

# ---------------------------------------------------------------------------
# Verified IOTA Mainnet Package, Coin & Object Constants
# ---------------------------------------------------------------------------

VIRTUE_VAULT_SPECS: tuple[tuple[str, str, int], ...] = (
    ("IOTA", "0xaf306be8419cf059642acdba3b4e79a5ae893101ae62c8331cefede779ef48d5", 9),
    ("stIOTA", "0xc9cb494657425f350af0948b8509efdd621626922e9337fd65eb161ec33de259", 9),
    ("iBTC", "0xcc094d9e3b491b0c943bb18daf07a49bd951f34688f9610d90982de06fc0c5c9", 10),
    ("vIOTA", "0x53b6405d2672be1e73f8ddea1766dbda57f1fed677be58fbfedc9fdddaafdd26", 9),
)
VIRTUE_STABILITY_POOL_ID = "0x6101272394511caf38ce5a6d120d3b4d009b6efabae8faac43aa9ac938cec558"
VIRTUE_PSM_USDT0_ID = "0xaf5fe5146d22ae8521e7597d6933a11eff09886d7ed292145ab264b738084465"
VIRTUE_PLAN_B_REPAYMENT_TX = "4ajr2qZ89AmRZPbZtYPGGR5rehd39PvooN89Y3hxbsZv"
VIRTUE_PLAN_B_TARGET_IOTA = 11_539_864.88
VUSD_COIN_TYPE = "0xd3b63e603a78786facf65ff22e79701f3e824881a12fa3268d62a75530fe904f::vusd::VUSD"

SWIRL_NATIVE_POOL_ID = "0x02d641d7b021b1cd7a2c361ac35b415ae8263be0641f9475ec32af4b9d8a8056"
SWIRL_METADATA_ID = "0x8c25ec843c12fbfddc7e25d66869f8639e20021758cac1a3db0f6de3c9fda2ed"
STIOTA_COIN_TYPE = "0x346778989a9f57480ec3fee15f2cd68409c73a62112d40a3efd13987997be68c::cert::CERT"

TOKENLABS_NATIVE_POOL_ID = "0xb435fa61ee8d5473ab36de02c88756f8c74fcc031b4e3a2fe2a6647bb06b2872"
TOKENLABS_METADATA_ID = "0xb45b32d8d58c6499795036faa92b0561c6df089cdd4fc6ae8a0543981a698bf1"
TOKENLABS_VIOTA_STAKEPOOL_ID = "0xa0d728ffdd4eb5347c695a511c248f0cb3274421f9ecee367fb694d8e2f08df9"
TOKENLABS_FORGE_POOL_TYPE = "0xf1b6e1fb384d4d308aa97722066ab93a801b071552ca647c2f4504c2928079cb::pool::Pool"
VIOTA_COIN_TYPE = "0xe4abf8b6183c106282addbfb8483a043e1a60f1fd3dd91fb727fa284306a27fd::cert::CERT"

IDUNN_CORE_PKG = "0xbaa2f96c9426803b50aa7a59038cf1ff1fd7435fdb8250690d57d015e700c9db"
IDUNN_POOL_ID = "0x7af7fc63bbc2e94f9b53027e664bb909a49f3a5f833b6c9d66f38bef7d17c4e5"
IDUNN_MANAGER_ID = "0xccee28fc28d4a86d43c93e5b8bc986bf82528695fba0dcae9d3c603a4f0dfe2d"
BALDUR_POOL_ID = "0xde93e723fc6792b76b1d645860b06147bfa7a08df6fa9ce477313099a30e70a2"
BALDUR_MANAGER_ID = "0xbac6271aff324074cfc36c8adbc06a413acaed2f3c10bf03afa0a44bdd343d05"

IBTC_COIN_TYPE = "0x387c459c5c947aac7404e53ba69541c5d64f3cf96f3bc515e7f8a067fb725b54::ibtc::IBTC"
IBTC_BRIDGE_ID = "0xa7629ffbb292f4b58f72280c23f8c520a8932917d2a9718ca15c2f611a95973a"
IBTC_BRIDGE_INNER_ID = "0xcfc1357662cf7cf588c9fd317f2a26d0c1d10394e2eb784f5141fab08b920661"

IF_GATE_OBJECT_ID = "0x8569e38e05aedb137919fa5258d8d258d5eeaf8fc051efeef39d0d5d0f9e4b90"

RM_PRI_EXCHANGE_PKG = "0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8"
RM_SEC_EXCHANGE_PKG = "0x9119cb8c378c1205dff22a4676365d596099771e0101e15998bf5a543d511c73"
RM_PRI_VAULT_ID = "0xce941d9171b75780315a19af37e6381f76ec902cc6b3e2b3c774431730bb9d6c"
RM_SEC_VAULT_ID = "0x2e4f0f4640ce5862cb32e50a6e77b27cee9320be0a735ee864e4dd8729d821f3"
RM_PRI_ORACLE_ADAPTER_PKG = "0x9c697b1efdea285dcd3704b9b4b066734f7de322c8e8aef1ef7e27c445d4b9b3"
RM_SEC_ORACLE_ADAPTER_PKG = "0x425c02a9f0f4c1031f6b7d119f0bcec078d8bd7b34bf3ad60d13d12512866d82"
RM_PRIMARY_KNOWN_MARKETS: dict[str, str] = {
    "0x03d9f492be9ec3289c0ecbd5b60e9df3c8c74bb5fd51f697a2b85f065f51a9d5": "BTC-USDT",
    "0xc677aafef3f33649973c8d86acb0f929f54fe1a6168b200399b9465d9e0fd00c": "ETH-USDT",
    "0x16e576efa4a6f5e27380390c100196c91f89abc5e07307d0e342ed0e61823cd6": "XAUT-USDT",
    "0x7fa781f5e1d1da7165cf96e5a6898235f55f2d812dd429d3feed69ff776dfa70": "HYPE-USDT",
    "0xca22f2b22f8c16be70d29e5cc8434bedb778c51d6cb224b64c3ee7d152567936": "SOL-USDT",
    "0xc314a4bc10a6937259f74d480ced63f55add6de39b13b983eea74bbb319c6d98": "XRP-USDT",
    "0x0255d21d230632a4963ae67ba6e543f9d2a80b1d5a3069fd84da525124bfcd66": "ZEC-USDT",
    "0x8a7c11d4d1aa1383658eda14cca21be864fe21c911277d4fb2caeb0364f53e68": "BNB-USDT",
    "0x0bcb88ff6a2c7b394e2579bd0ef659d6344143f9d3e0dd8fb64e86300bc2f010": "NEAR-USDT",
    "0xd77974a7c47965d7cdbb7f13b238aecab4fa6d2d9995317fe05136d03c778114": "LIT-USDT",
    "0xe6bcdc29b032c00b3614c6d9236f601fb5a15670f1c9aa7aeab8ddee86fdba38": "ENA-USDT",
    "0x8def23de67380cb320decaa86398baad39e7744d07373a4f88e039fd827f4635": "XMR-USDT",
    "0x329b9ff754b79c03528a744d27ec49b207557835fbb85600779fb6be10814d7b": "NVDA-USDT",
}

PYTH_LAZER_STATE_ID = "0xbfaaf85f467dd5d9af0f064afb61ceb8c5f0f27c480d4a68ccd4d85cf1c634fb"
PYTH_LAZER_FEED_SYMBOLS: dict[int, str] = {
    1: "BTC/USD",
    2: "ETH/USD",
    6: "SOL/USD",
    8: "USDT/USD",
    14: "XRP/USD",
    15: "BNB/USD",
    27: "NEAR/USD",
    66: "ZEC/USD",
    85: "ENA/USD",
    110: "HYPE/USD",
    172: "XAUT/USD",
    200: "XMR/USD",
    2921: "LIT/USD",
}

POOLS_FINANCE_POOL_TYPE = "0xc0d0341970ed92ff0d72f7419b8a812d9a98708dd8078dcc6f9d26c1b9c62332::amm_swap::Pool"
USDT0_COIN_TYPE = "0x25afeacdd3b0e757ae40aa4b9852261003e1dffeeb37d2c4f2904bb809807ac9::usdt0::USDT0"
USDT0_OFT_OBJECT_ID = "0x7fdb961ed464e89deca0b3885b9cbc8f269171b958b3faf3a268afb98bb9addd"
POOLS_MINOR_COIN_META: dict[str, tuple[str, int]] = {
    "0x1ec64aa5356180866521292ebefb778a16e2852380ff6425784ebc62fc98463f::cyb::CYB": ("CYB", 6),
    "0x3ba7f4c86ae98e41b8b8d6f1a83f61b8fbfa1b4b22915cd662d1f8dd6b646d5a::barba::BARBA": ("BRA", 6),
    "0x95690908e995c79033b9d392680cfb43f39fc344e79a6c6845dc23334bb3ebd2::irt::IRT": ("IRT", 9),
    "0xa7429bdb969244eda9819967ddff9476409ddf7929a55cefd0fd125b5d2bb2f0::iotal::IOTAL": ("IOTAL", 9),
    "0xb63c04714082f9edb86b4b8fd07f89f0afebb9e6a96dd1a360a810e17691b674::tln_token::TLN_TOKEN": ("TLN", 9),
}

IOTA_NAMES_REGISTRY_DF_ID = "0xe19aa1823d01ecd7ce133a6553c0874b69ef23b820f87bf6bfe6e358e845992e"
IOTA_NAMES_TABLE_ID = "0xa773cef7d762871354f6ae19ad174dfb1153d2d247c4886ada0b5330b9543b57"
IOTA_NAMES_TREASURY_DF_ID = "0xca2376ddf90ebb835f42292a9aaaba79fbea0f0e11122c37709056321c5364e4"

IOTAPUNKS_COLLECTION_ID = "0x588554523e1350e3f466f206f6b19849e11d79d8a26fd789bac66a744f561643"
IOTAPUNKS_TOTAL_SUPPLY = 15_555


# ---------------------------------------------------------------------------
# Low-Level Resilient RPC / GraphQL / HTTP Helpers
# ---------------------------------------------------------------------------


def _norm_addr(addr: Any) -> str:
    if not addr:
        return ""
    s = str(addr).strip().lower()
    if s.startswith("0x"):
        s = s[2:]
    s = s.lstrip("0") or "0"
    return "0x" + s.zfill(64)


def _short_addr(addr: str) -> str:
    s = _norm_addr(addr)
    if len(s) < 12:
        return s
    return f"{s[:6]}..{s[-4:]}"


def _to_iota(raw: Any) -> float:
    try:
        return int(raw or 0) / IOTA_DECIMALS_DIVISOR
    except (TypeError, ValueError):
        return 0.0


def _http_json(
    url: str,
    payload: dict[str, Any] | None = None,
    timeout: int = HTTP_TIMEOUT_SEC,
    retries: int = 1,
) -> dict[str, Any]:
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    headers = {"User-Agent": USER_AGENT}
    if data is not None:
        headers["Content-Type"] = "application/json"
    last_err: Exception | None = None
    for attempt in range(retries + 1):
        try:
            req = urllib.request.Request(url, data=data, headers=headers)
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError) as exc:
            last_err = exc
            if attempt < retries:
                time.sleep(0.5 * (attempt + 1))
    raise RuntimeError(f"HTTP call to {url} failed: {last_err}")


def iota_rpc(method: str, params: list[Any], timeout: int = HTTP_TIMEOUT_SEC) -> Any:
    res = _http_json(
        RPC_URL,
        {"jsonrpc": "2.0", "id": 1, "method": method, "params": params},
        timeout=timeout,
    )
    if "error" in res and res["error"]:
        raise RuntimeError(f"RPC {method} error: {res['error']}")
    return res.get("result")


def iota_graphql(query: str, timeout: int = HTTP_TIMEOUT_SEC) -> dict[str, Any]:
    res = _http_json(GRAPHQL_URL, {"query": query}, timeout=timeout)
    if res.get("errors"):
        raise RuntimeError(f"GraphQL error: {res['errors'][0]}")
    return res.get("data") or {}


def _walk_dynamic_fields(parent_id: str, max_pages: int = 30) -> list[dict[str, Any]]:
    field_ids: list[str] = []
    cursor: str | None = None
    for _ in range(max_pages):
        page = iota_rpc("iotax_getDynamicFields", [parent_id, cursor, 50]) or {}
        for entry in page.get("data") or []:
            oid = entry.get("objectId")
            if oid:
                field_ids.append(oid)
        if not page.get("hasNextPage") or not page.get("nextCursor"):
            break
        cursor = str(page["nextCursor"])
    if not field_ids:
        return []
    chunks = [field_ids[i : i + 50] for i in range(0, len(field_ids), 50)]
    objs: list[dict[str, Any]] = []
    if len(chunks) <= 2:
        for ch in chunks:
            objs.extend(iota_rpc("iota_multiGetObjects", [ch, {"showContent": True, "showType": True}]) or [])
    else:
        with ThreadPoolExecutor(max_workers=6) as ex:
            futs = [ex.submit(iota_rpc, "iota_multiGetObjects", [ch, {"showContent": True, "showType": True}]) for ch in chunks]
            for fut in as_completed(futs):
                objs.extend(fut.result() or [])
    return objs


def _fetch_btc_price_okx() -> float | None:
    try:
        res = _http_json(OKX_BTC_TICKER_URL, payload=None, timeout=8, retries=0)
        rows = res.get("data") or []
        if rows and rows[0].get("last"):
            px = float(rows[0]["last"])
            if px > 1000.0:
                return px
    except Exception:  # noqa: BLE001
        return None
    return None


def _parse_coin_type_short(type_repr: str) -> tuple[str, int]:
    """Return (symbol, decimals) from a Move Coin type string."""
    t = type_repr.strip()
    if t.endswith("::iota::IOTA"):
        return "IOTA", 9
    if _norm_addr(t.split("::")[0]) == _norm_addr(USDT0_COIN_TYPE.split("::")[0]):
        return "USDT0", 6
    if _norm_addr(t.split("::")[0]) == _norm_addr(VUSD_COIN_TYPE.split("::")[0]):
        return "VUSD", 6
    if _norm_addr(t.split("::")[0]) == _norm_addr(STIOTA_COIN_TYPE.split("::")[0]):
        return "stIOTA", 9
    if _norm_addr(t.split("::")[0]) == _norm_addr(VIOTA_COIN_TYPE.split("::")[0]):
        return "vIOTA", 9
    if _norm_addr(t.split("::")[0]) == _norm_addr(IBTC_COIN_TYPE.split("::")[0]):
        return "iBTC", 10
    for k, meta in POOLS_MINOR_COIN_META.items():
        if _norm_addr(t.split("::")[0]) == _norm_addr(k.split("::")[0]):
            return meta
    sym = t.split("::")[-1] if "::" in t else t[-8:]
    return sym, 9


# ---------------------------------------------------------------------------
# Section 1: Liquid Staking Trio (TokenLabs vIOTA, Swirl stIOTA, Idunn/Baldur)
# ---------------------------------------------------------------------------


def _collect_liquid_staking(iota_price_usd: float) -> dict[str, Any]:
    # Fetch live validator directory + APYs + core LST objects in parallel
    with ThreadPoolExecutor(max_workers=4) as ex:
        f_sys = ex.submit(iota_rpc, "iotax_getLatestIotaSystemState", [])
        f_apy = ex.submit(iota_rpc, "iotax_getValidatorsApy", [])
        f_objs = ex.submit(
            iota_rpc,
            "iota_multiGetObjects",
            [
                [
                    SWIRL_NATIVE_POOL_ID,
                    SWIRL_METADATA_ID,
                    TOKENLABS_NATIVE_POOL_ID,
                    TOKENLABS_METADATA_ID,
                    TOKENLABS_VIOTA_STAKEPOOL_ID,
                    IDUNN_POOL_ID,
                    IDUNN_MANAGER_ID,
                    BALDUR_POOL_ID,
                    BALDUR_MANAGER_ID,
                ],
                {"showContent": True, "showType": True},
            ],
        )
        f_forge = ex.submit(
            iota_graphql,
            f'{{ objects(first: 20, filter: {{type: "{TOKENLABS_FORGE_POOL_TYPE}"}}) {{ nodes {{ address asMoveObject {{ contents {{ type {{ repr }} json }} }} }} }} }}',
        )
        f_idunn_ev = ex.submit(
            iota_rpc,
            "iotax_queryEvents",
            [{"MoveEventType": f"{IDUNN_CORE_PKG}::idunn::ValidatorChanged"}, None, 10, True],
        )

    sys_state = f_sys.result() or {}
    apy_raw = f_apy.result() or {}
    apy_map = {_norm_addr(x["address"]): float(x["apy"]) * 100.0 for x in (apy_raw.get("apys") or [])}
    val_by_addr: dict[str, dict[str, Any]] = {}
    val_by_pool: dict[str, dict[str, Any]] = {}
    for v in sys_state.get("activeValidators") or []:
        addr = _norm_addr(v.get("iotaAddress"))
        pid = _norm_addr(v.get("stakingPoolId"))
        info = {
            "name": v.get("name") or addr[:12],
            "address": addr,
            "staking_pool_id": pid,
            "apy_pct": round(apy_map.get(addr, 0.0), 3),
            "commission_pct": round(int(v.get("commissionRate") or 0) / 100.0, 2),
        }
        val_by_addr[addr] = info
        val_by_pool[pid] = info

    obj_map: dict[str, dict[str, Any]] = {}
    for o in f_objs.result() or []:
        d = o.get("data") or {}
        oid = _norm_addr(d.get("objectId"))
        obj_map[oid] = (d.get("content") or {}).get("fields") or {}

    def _decode_native_pool_validators(pool_fields: dict[str, Any]) -> list[dict[str, Any]]:
        vs = (pool_fields.get("validator_set") or {}).get("fields") or {}
        vaults_tbl_id = (((vs.get("vaults") or {}).get("fields") or {}).get("id") or {}).get("id")
        vals_tbl_id = (((vs.get("validators") or {}).get("fields") or {}).get("id") or {}).get("id")
        out: list[dict[str, Any]] = []
        target_id = vaults_tbl_id or vals_tbl_id
        if not target_id:
            return out
        df_objs = _walk_dynamic_fields(target_id, max_pages=10)
        for o in df_objs:
            f = ((o.get("data") or {}).get("content") or {}).get("fields") or {}
            va = _norm_addr(f.get("name"))
            vf = (f.get("value") or {}).get("fields") or {}
            st = _to_iota(vf.get("total_staked", 0)) + _to_iota(vf.get("pending_stake", 0))
            if st == 0 and isinstance(vf.get("staked_iota"), list):
                st = sum(_to_iota((si.get("fields") or {}).get("principal", 0)) for si in vf["staked_iota"])
            info = val_by_addr.get(va, {"name": va[:14], "apy_pct": None, "commission_pct": None})
            out.append(
                {
                    "validator": info["name"],
                    "address": va,
                    "staked_iota": round(st, 2),
                    "apy_pct": info.get("apy_pct"),
                    "commission_pct": info.get("commission_pct"),
                }
            )
        if vals_tbl_id and vals_tbl_id != target_id and sum(x["staked_iota"] for x in out) <= 0:
            out = []
            for o in _walk_dynamic_fields(vals_tbl_id, max_pages=10):
                f = ((o.get("data") or {}).get("content") or {}).get("fields") or {}
                va = _norm_addr(f.get("name"))
                vf = (f.get("value") or {}).get("fields") or {}
                st = _to_iota(vf.get("total_staked", 0))
                info = val_by_addr.get(va, {"name": va[:14], "apy_pct": None, "commission_pct": None})
                out.append(
                    {
                        "validator": info["name"],
                        "address": va,
                        "staked_iota": round(st, 2),
                        "apy_pct": info.get("apy_pct"),
                        "commission_pct": info.get("commission_pct"),
                    }
                )
        out.sort(key=lambda x: x["staked_iota"], reverse=True)
        tot = sum(x["staked_iota"] for x in out)
        for x in out:
            x["share_pct"] = round((x["staked_iota"] / tot * 100.0) if tot > 0 else 0.0, 2)
        return out

    # Swirl (stIOTA)
    sw_p = obj_map.get(_norm_addr(SWIRL_NATIVE_POOL_ID), {})
    sw_m = obj_map.get(_norm_addr(SWIRL_METADATA_ID), {})
    sw_staked = max(
        0.0,
        _to_iota(sw_p.get("total_staked", 0))
        + _to_iota(sw_p.get("total_rewards", 0))
        - _to_iota(sw_p.get("collected_rewards", 0))
        + _to_iota(sw_p.get("pending", 0)),
    )
    sw_supply_raw = sw_m.get("total_supply")
    if isinstance(sw_supply_raw, dict):
        sw_supply_raw = (sw_supply_raw.get("fields") or {}).get("value", 0)
    sw_supply = _to_iota(sw_supply_raw)
    if sw_supply <= 0:
        sw_supply = _to_iota((iota_rpc("iotax_getTotalSupply", [STIOTA_COIN_TYPE]) or {}).get("value", 0))
    sw_rate = (sw_staked / sw_supply) if sw_supply > 0 else 1.201
    sw_vals = _decode_native_pool_validators(sw_p)
    sw_active_vals = [v for v in sw_vals if v["staked_iota"] > 1.0]
    sw_paused = bool(sw_p.get("paused", False))

    # TokenLabs (vIOTA)
    tl_p = obj_map.get(_norm_addr(TOKENLABS_NATIVE_POOL_ID), {})
    tl_m = obj_map.get(_norm_addr(TOKENLABS_METADATA_ID), {})
    tl_sp = obj_map.get(_norm_addr(TOKENLABS_VIOTA_STAKEPOOL_ID), {})
    tl_staked = max(
        0.0,
        _to_iota(tl_p.get("total_staked", 0))
        + _to_iota(tl_p.get("total_rewards", 0))
        - _to_iota(tl_p.get("collected_rewards", 0))
        + _to_iota(tl_p.get("pending", 0)),
    )
    tl_supply_raw = tl_m.get("total_supply")
    if isinstance(tl_supply_raw, dict):
        tl_supply_raw = (tl_supply_raw.get("fields") or {}).get("value", 0)
    tl_supply = _to_iota(tl_supply_raw)
    if tl_supply <= 0:
        tl_supply = _to_iota((iota_rpc("iotax_getTotalSupply", [VIOTA_COIN_TYPE]) or {}).get("value", 0))
    tl_rate = (tl_staked / tl_supply) if tl_supply > 0 else 1.096
    tl_vals = _decode_native_pool_validators(tl_p)
    tl_active_vals = [v for v in tl_vals if v["staked_iota"] > 1.0]

    forge_pools: list[dict[str, Any]] = []
    forge_usdt0_total = 0.0
    for node in ((f_forge.result() or {}).get("objects") or {}).get("nodes") or []:
        c = ((node.get("asMoveObject") or {}).get("contents") or {})
        trepr = ((c.get("type") or {}).get("repr")) or ""
        js = c.get("json") or {}
        m = re.search(r"<([^,]+),\s*([^>]+)>", trepr)
        sa, da = _parse_coin_type_short(m.group(1)) if m else ("A", 9)
        sb, db = _parse_coin_type_short(m.group(2)) if m else ("B", 9)
        ra = int(((js.get("reserve_a") or {}).get("value")) or 0) / (10**da)
        rb = int(((js.get("reserve_b") or {}).get("value")) or 0) / (10**db)
        if sa == "USDT0":
            forge_usdt0_total += ra
        if sb == "USDT0":
            forge_usdt0_total += rb
        forge_pools.append(
            {
                "pool_id": node.get("address"),
                "pair": f"{sa}/{sb}",
                "is_paused": bool(js.get("is_paused", False)),
                "reserve_a": round(ra, 4),
                "reserve_b": round(rb, 4),
            }
        )

    # Idunn (IDUNN 10 slots) & Baldur (BALDUR 20 slots / 7 groups)
    id_p = obj_map.get(_norm_addr(IDUNN_POOL_ID), {})
    id_slots_out: list[dict[str, Any]] = []
    for idx, s in enumerate(id_p.get("slots") or []):
        sf = s.get("fields") or {}
        pid = _norm_addr(sf.get("pool_id"))
        prin = _to_iota(sf.get("principal", 0))
        info = val_by_pool.get(pid, {"name": pid[:14], "apy_pct": None, "commission_pct": None})
        id_slots_out.append(
            {
                "slot": idx,
                "validator": info["name"],
                "staking_pool_id": pid,
                "principal_iota": round(prin, 2),
                "apy_pct": info.get("apy_pct"),
                "commission_pct": info.get("commission_pct"),
            }
        )
    id_staked = _to_iota(id_p.get("total_iota", 0)) or (sum(x["principal_iota"] for x in id_slots_out) + _to_iota(id_p.get("pending_stake", 0)))
    id_treas = (id_p.get("treasury") or {}).get("fields") or {}
    id_ts = id_treas.get("total_supply")
    if isinstance(id_ts, dict):
        id_ts = (id_ts.get("fields") or {}).get("value", 0)
    id_supply = _to_iota(id_ts)
    id_rate = (id_staked / id_supply) if id_supply > 0 else 1.0

    id_rotations: list[dict[str, Any]] = []
    try:
        ev_res = f_idunn_ev.result() or {}
        for ev in ev_res.get("data") or []:
            pj = ev.get("parsedJson") or {}
            add_pid = _norm_addr(pj.get("added")) if pj.get("added") else None
            rem_pid = _norm_addr(pj.get("removed")) if pj.get("removed") else None
            ts_ms = int(ev.get("timestampMs") or 0)
            id_rotations.append(
                {
                    "timestamp_utc": datetime.fromtimestamp(ts_ms / 1000.0, tz=timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ") if ts_ms else None,
                    "tx_digest": (ev.get("id") or {}).get("txDigest"),
                    "slot": pj.get("slot"),
                    "added_validator": val_by_pool.get(add_pid, {}).get("name", add_pid[:12] if add_pid else None) if add_pid else None,
                    "removed_validator": val_by_pool.get(rem_pid, {}).get("name", rem_pid[:12] if rem_pid else None) if rem_pid else None,
                }
            )
    except Exception:  # noqa: BLE001
        pass

    ba_p = obj_map.get(_norm_addr(BALDUR_POOL_ID), {})
    ba_m = obj_map.get(_norm_addr(BALDUR_MANAGER_ID), {})
    group_shares_bps = [int(x) for x in (ba_m.get("group_shares_bps") or [])]
    val_group_map: dict[str, int] = {}
    for ve in ba_m.get("validators") or []:
        vf = ve.get("fields") or {}
        val_group_map[_norm_addr(vf.get("pool_id"))] = int(vf.get("group", -1))

    ba_slots_out: list[dict[str, Any]] = []
    grp_totals: dict[int, float] = defaultdict(float)
    grp_counts: Counter[int] = Counter()
    for idx, s in enumerate(ba_p.get("slots") or []):
        sf = s.get("fields") or {}
        pid = _norm_addr(sf.get("pool_id"))
        prin = _to_iota(sf.get("principal", 0))
        grp = val_group_map.get(pid, -1)
        info = val_by_pool.get(pid, {"name": pid[:14], "apy_pct": None, "commission_pct": None})
        grp_totals[grp] += prin
        grp_counts[grp] += 1
        ba_slots_out.append(
            {
                "slot": idx,
                "group": grp,
                "validator": info["name"],
                "staking_pool_id": pid,
                "principal_iota": round(prin, 2),
                "apy_pct": info.get("apy_pct"),
                "commission_pct": info.get("commission_pct"),
            }
        )
    ba_staked = _to_iota(ba_p.get("total_iota", 0)) or (sum(x["principal_iota"] for x in ba_slots_out) + _to_iota(ba_p.get("pending_stake", 0)))
    ba_treas = (ba_p.get("treasury") or {}).get("fields") or {}
    ba_ts = ba_treas.get("total_supply")
    if isinstance(ba_ts, dict):
        ba_ts = (ba_ts.get("fields") or {}).get("value", 0)
    ba_supply = _to_iota(ba_ts)
    ba_rate = (ba_staked / ba_supply) if ba_supply > 0 else 1.0
    ba_groups_out = [
        {
            "group_id": g,
            "target_share_pct": round(group_shares_bps[g] / 100.0, 2) if 0 <= g < len(group_shares_bps) else None,
            "actual_share_pct": round((grp_totals[g] / ba_staked * 100.0) if ba_staked > 0 else 0.0, 2),
            "slot_count": grp_counts[g],
            "staked_iota": round(grp_totals[g], 2),
        }
        for g in sorted(grp_totals.keys())
    ]

    idunn_combined_iota = id_staked + ba_staked
    combined_tvl_iota = tl_staked + sw_staked + idunn_combined_iota
    return {
        "combined_tvl_iota": round(combined_tvl_iota, 2),
        "combined_tvl_usd": round(combined_tvl_iota * iota_price_usd, 2),
        "tokenlabs": {
            "pool_id": TOKENLABS_NATIVE_POOL_ID,
            "metadata_id": TOKENLABS_METADATA_ID,
            "total_staked_iota": round(tl_staked, 2),
            "total_viota_supply": round(tl_supply, 2),
            "exchange_rate_iota_per_viota": round(tl_rate, 6),
            "tvl_usd": round(tl_staked * iota_price_usd, 2),
            "market_share_pct": round((tl_staked / combined_tvl_iota * 100.0) if combined_tvl_iota > 0 else 0.0, 2),
            "active_validator_count": len(tl_active_vals),
            "total_validator_entries": len(tl_vals),
            "top1_validator_share_pct": tl_active_vals[0]["share_pct"] if tl_active_vals else 0.0,
            "validators": tl_active_vals,
            "stakepool_viota": {
                "object_id": TOKENLABS_VIOTA_STAKEPOOL_ID,
                "staked_viota": round(_to_iota(tl_sp.get("stake_coins", 0)), 2),
                "reward_pool_tln": round(_to_iota(tl_sp.get("reward_coins", 0)), 2),
                "staker_count": int(((tl_sp.get("stakes") or {}).get("fields") or {}).get("size") or 0),
                "emergency_locked": bool(tl_sp.get("emergency_locked", False)),
            },
            "forge_amm_pools": forge_pools,
            "forge_usdt0_total_usd": round(forge_usdt0_total, 2),
        },
        "swirl": {
            "pool_id": SWIRL_NATIVE_POOL_ID,
            "metadata_id": SWIRL_METADATA_ID,
            "paused": sw_paused,
            "safe_exit_open": not sw_paused,
            "total_staked_iota": round(sw_staked, 2),
            "total_stiota_supply": round(sw_supply, 2),
            "exchange_rate_iota_per_stiota": round(sw_rate, 6),
            "tvl_usd": round(sw_staked * iota_price_usd, 2),
            "market_share_pct": round((sw_staked / combined_tvl_iota * 100.0) if combined_tvl_iota > 0 else 0.0, 2),
            "active_validator_count": len(sw_active_vals),
            "total_validator_entries": len(sw_vals),
            "top1_validator_share_pct": sw_active_vals[0]["share_pct"] if sw_active_vals else 0.0,
            "validators": sw_active_vals,
        },
        "idunn_staking": {
            "combined_tvl_iota": round(idunn_combined_iota, 2),
            "combined_tvl_usd": round(idunn_combined_iota * iota_price_usd, 2),
            "market_share_pct": round((idunn_combined_iota / combined_tvl_iota * 100.0) if combined_tvl_iota > 0 else 0.0, 2),
            "idunn": {
                "pool_id": IDUNN_POOL_ID,
                "total_staked_iota": round(id_staked, 2),
                "supply_idunn": round(id_supply, 2),
                "exchange_rate_iota_per_idunn": round(id_rate, 6),
                "slot_count": len(id_slots_out),
                "unique_validators": len({x["staking_pool_id"] for x in id_slots_out}),
                "slots": id_slots_out,
                "latest_rotations": id_rotations[:5],
            },
            "baldur": {
                "pool_id": BALDUR_POOL_ID,
                "manager_id": BALDUR_MANAGER_ID,
                "total_staked_iota": round(ba_staked, 2),
                "supply_baldur": round(ba_supply, 2),
                "exchange_rate_iota_per_baldur": round(ba_rate, 6),
                "slot_count": len(ba_slots_out),
                "group_count": len(ba_groups_out),
                "groups": ba_groups_out,
                "slots": ba_slots_out,
            },
        },
    }


# ---------------------------------------------------------------------------
# Section 2: Virtue Money (vUSD) Live Risk Book (CDPs + Earn Pool + Waterfall)
# ---------------------------------------------------------------------------


def _collect_virtue_money(
    iota_price_usd: float,
    btc_price_usd: float,
    swirl_rate: float,
    viota_rate: float,
    vusd_spot_usd: float,
) -> dict[str, Any]:
    now_ms = int(datetime.now(timezone.utc).timestamp() * 1000)
    prices = {
        "IOTA": iota_price_usd,
        "stIOTA": iota_price_usd * swirl_rate,
        "vIOTA": iota_price_usd * viota_rate,
        "iBTC": btc_price_usd,
    }
    rates_vs_iota = {"IOTA": 1.0, "stIOTA": swirl_rate, "vIOTA": viota_rate}

    # Fetch 4 vaults + Stability Pool + VirtuePSM + total VUSD supply
    core_ids = [vid for _, vid, _ in VIRTUE_VAULT_SPECS] + [VIRTUE_STABILITY_POOL_ID, VIRTUE_PSM_USDT0_ID]
    core_objs = iota_rpc("iota_multiGetObjects", [core_ids, {"showContent": True, "showType": True}]) or []
    vusd_supply_raw = iota_rpc("iotax_getTotalSupply", [VUSD_COIN_TYPE]) or {}
    vusd_total_supply = int(vusd_supply_raw.get("value") or 0) / STABLE_6DEC_DIVISOR

    by_id: dict[str, dict[str, Any]] = {}
    for o in core_objs:
        d = o.get("data") or {}
        by_id[_norm_addr(d.get("objectId"))] = (d.get("content") or {}).get("fields") or {}

    psm_fields = by_id.get(_norm_addr(VIRTUE_PSM_USDT0_ID), {})
    psm_usdt0_usd = int(psm_fields.get("balance") or 0) / STABLE_6DEC_DIVISOR

    # Walk all 4 vault position tables + Stability Pool position table + SP direct DFs in parallel
    sp_fields = by_id.get(_norm_addr(VIRTUE_STABILITY_POOL_ID), {})
    sp_pt_id = (((sp_fields.get("position_table") or {}).get("fields") or {}).get("id") or {}).get("id")

    walk_targets: dict[str, str] = {}
    for sym, vid, _ in VIRTUE_VAULT_SPECS:
        vf = by_id.get(_norm_addr(vid), {})
        pt_id = (((vf.get("position_table") or {}).get("fields") or {}).get("id") or {}).get("id")
        if pt_id:
            walk_targets[f"vault:{sym}"] = pt_id
    if sp_pt_id:
        walk_targets["sp_positions"] = sp_pt_id
    walk_targets["sp_direct"] = VIRTUE_STABILITY_POOL_ID

    walk_results: dict[str, list[dict[str, Any]]] = {}
    with ThreadPoolExecutor(max_workers=6) as ex:
        futs = {ex.submit(_walk_dynamic_fields, tid, 20): key for key, tid in walk_targets.items()}
        for fut in as_completed(futs):
            walk_results[futs[fut]] = fut.result() or []

    # Parse all CDPs across the 4 vaults
    all_cdps: list[dict[str, Any]] = []
    vault_summaries: list[dict[str, Any]] = []
    for sym, vid, dec in VIRTUE_VAULT_SPECS:
        vf = by_id.get(_norm_addr(vid), {})
        mcr = int(((vf.get("min_collateral_ratio") or {}).get("fields") or {}).get("value") or 1_100_000_000) / 1e9
        ir = int(((vf.get("interest_rate") or {}).get("fields") or {}).get("value") or 0) / 1e18
        cap_raw = vf.get("supply_cap") if vf.get("supply_cap") is not None else vf.get("max_supply")
        supply_cap_vusd = (int(cap_raw) / STABLE_6DEC_DIVISOR) if cap_raw is not None else None
        px = prices[sym]

        v_coll_amt = 0.0
        v_coll_usd = 0.0
        v_stored_debt = 0.0
        v_live_debt = 0.0
        raw_nodes = walk_results.get(f"vault:{sym}", [])

        for o in raw_nodes:
            f = ((o.get("data") or {}).get("content") or {}).get("fields") or {}
            owner = _norm_addr(f.get("name"))
            nv = (((f.get("value") or {}).get("fields") or {}).get("value") or {}).get("fields") or {}
            coll = int(nv.get("coll_amount") or 0) / (10**dec)
            stored_debt = int(nv.get("debt_amount") or 0) / STABLE_6DEC_DIVISOR
            ts_ms = int(nv.get("timestamp") or now_ms)
            elapsed_ms = max(0, now_ms - ts_ms)
            live_debt = stored_debt * (1.0 + ir * (elapsed_ms / MS_PER_YEAR)) if stored_debt > 0 else 0.0
            coll_usd = coll * px
            cr_pct = (coll_usd / live_debt * 100.0) if live_debt > 0 else None
            liq_asset_px = (live_debt * mcr / coll) if (coll > 0 and live_debt > 0) else 0.0
            liq_iota_px = (liq_asset_px / rates_vs_iota[sym]) if (sym in rates_vs_iota and liq_asset_px > 0) else None
            drop_exact = ((1.0 - liq_asset_px / px) * 100.0) if (px > 0 and liq_asset_px > 0) else None
            is_underwater = bool(cr_pct is not None and cr_pct < mcr * 100.0)

            v_coll_amt += coll
            v_coll_usd += coll_usd
            v_stored_debt += stored_debt
            v_live_debt += live_debt

            all_cdps.append(
                {
                    "vault": sym,
                    "owner": owner,
                    "owner_short": _short_addr(owner),
                    "is_iota_correlated": sym in rates_vs_iota,
                    "coll_amount": round(coll, 6 if sym == "iBTC" else 2),
                    "coll_usd": round(coll_usd, 2),
                    "stored_debt_vusd": round(stored_debt, 2),
                    "live_debt_vusd": round(live_debt, 2),
                    "accrued_interest_vusd": round(max(0.0, live_debt - stored_debt), 2),
                    "cr_pct": round(cr_pct, 1) if cr_pct is not None else None,
                    "mcr_pct": round(mcr * 100.0, 1),
                    "liq_asset_usd": round(liq_asset_px, 5 if sym != "iBTC" else 2) if liq_asset_px > 0 else None,
                    "liq_iota_usd": round(liq_iota_px, 6) if liq_iota_px is not None else None,
                    "drop_to_liq_pct": round(drop_exact, 2) if drop_exact is not None else None,
                    "is_underwater": is_underwater,
                }
            )

        v_cr = (v_coll_usd / v_live_debt * 100.0) if v_live_debt > 0 else None
        status = "active"
        if supply_cap_vusd is not None and supply_cap_vusd <= 0:
            status = "paused_wind_down"
        elif v_cr is not None and v_cr < mcr * 100.0:
            status = "underwater"
        vault_summaries.append(
            {
                "vault": sym,
                "vault_id": vid,
                "open_cdps": len(raw_nodes),
                "collateral_amount": round(v_coll_amt, 8 if sym == "iBTC" else 2),
                "collateral_usd": round(v_coll_usd, 2),
                "stored_debt_vusd": round(v_stored_debt, 2),
                "live_debt_vusd": round(v_live_debt, 2),
                "cr_pct": round(v_cr, 1) if v_cr is not None else None,
                "borrow_apr_pct": round(ir * 100.0, 2),
                "mcr_pct": round(mcr * 100.0, 1),
                "supply_cap_vusd": round(supply_cap_vusd, 2) if supply_cap_vusd is not None else None,
                "status": status,
            }
        )

    total_coll_usd = sum(v["collateral_usd"] for v in vault_summaries)
    total_stored_debt = sum(v["stored_debt_vusd"] for v in vault_summaries)
    total_live_debt = sum(v["live_debt_vusd"] for v in vault_summaries)
    agg_cr = (total_coll_usd / total_live_debt * 100.0) if total_live_debt > 0 else None

    for cdp in all_cdps:
        cdp["debt_share_pct"] = round((cdp["live_debt_vusd"] / total_live_debt * 100.0) if total_live_debt > 0 else 0.0, 2)
    all_cdps.sort(key=lambda x: x["live_debt_vusd"], reverse=True)
    underwater_cdps = [c for c in all_cdps if c["is_underwater"]]

    # Parse Stability Pool (Earn) positions + unclaimed collateral DFs
    sp_total_vusd = int(sp_fields.get("vusd_balance") or 0) / STABLE_6DEC_DIVISOR
    sp_depositors: list[dict[str, Any]] = []
    for o in walk_results.get("sp_positions", []):
        f = ((o.get("data") or {}).get("content") or {}).get("fields") or {}
        owner = _norm_addr(f.get("name"))
        vf = (((f.get("value") or {}).get("fields") or {}).get("value") or {}).get("fields") or {}
        vusd_val = int(((vf.get("vusd_balance") or {}).get("fields") or {}).get("value") or 0) / STABLE_6DEC_DIVISOR
        sp_depositors.append({"owner": owner, "vusd_balance": round(vusd_val, 2)})
    sp_depositors.sort(key=lambda x: x["vusd_balance"], reverse=True)
    sp_nonzero = [x for x in sp_depositors if x["vusd_balance"] > 0.005]
    sp_pos_sum = sum(x["vusd_balance"] for x in sp_depositors)
    denom_sp = sp_total_vusd if sp_total_vusd > 0 else sp_pos_sum
    for dep in sp_depositors:
        dep["owner_short"] = _short_addr(dep["owner"])
        dep["share_pct"] = round((dep["vusd_balance"] / denom_sp * 100.0) if denom_sp > 0 else 0.0, 2)

    whale1_vusd = sp_depositors[0]["vusd_balance"] if sp_depositors else 0.0
    whale1_info = (
        {
            "owner": sp_depositors[0]["owner"],
            "owner_short": sp_depositors[0]["owner_short"],
            "vusd_balance": whale1_vusd,
            "share_pct": sp_depositors[0]["share_pct"],
        }
        if sp_depositors
        else None
    )
    ex_whale1_vusd = max(0.0, sp_total_vusd - whale1_vusd)
    top1_share = (whale1_vusd / sp_total_vusd * 100.0) if sp_total_vusd > 0 else 0.0
    top5_vusd = sum(x["vusd_balance"] for x in sp_depositors[:5])
    top5_share = (top5_vusd / sp_total_vusd * 100.0) if sp_total_vusd > 0 else 0.0
    top2_to_5_vusd = max(0.0, top5_vusd - whale1_vusd)
    top2_to_5_share = (top2_to_5_vusd / sp_total_vusd * 100.0) if sp_total_vusd > 0 else 0.0
    retail_vusd = max(0.0, sp_total_vusd - top5_vusd)
    retail_share = (retail_vusd / sp_total_vusd * 100.0) if sp_total_vusd > 0 else 0.0
    retail_wallets = max(0, len(sp_nonzero) - min(5, len(sp_nonzero)))
    cov_full_x = round(sp_total_vusd / total_live_debt, 2) if total_live_debt > 0 else None
    cov_ex_w1_x = round(ex_whale1_vusd / total_live_debt, 2) if total_live_debt > 0 else None

    unclaimed_coll: dict[str, dict[str, float]] = {}
    unclaimed_total_usd = 0.0
    for o in walk_results.get("sp_direct", []):
        f = ((o.get("data") or {}).get("content") or {}).get("fields") or {}
        nm = ((f.get("name") or {}).get("fields") or {}).get("name") or ""
        raw_v = int(f.get("value") or 0)
        if not nm or raw_v <= 0:
            continue
        sym, dec = _parse_coin_type_short(nm)
        if sym in prices:
            amt = raw_v / (10**dec)
            usd = amt * prices[sym]
            unclaimed_total_usd += usd
            unclaimed_coll[sym] = {"amount": round(amt, 8 if sym == "iBTC" else 2), "usd": round(usd, 2)}

    # Compute exact IOTA-correlated liquidation waterfall (-5% .. -90%) + fine-grained 2.5% & exact-trigger slider curve
    iota_corr_cdps = [c for c in all_cdps if c["vault"] in ("IOTA", "stIOTA", "vIOTA") and c["live_debt_vusd"] > 0 and c["liq_iota_usd"] is not None]

    def _eval_shock(drop_abs: float, trigger_cdp: dict[str, Any] | None = None) -> dict[str, Any]:
        sim_px = iota_price_usd * (1.0 - drop_abs / 100.0)
        # Small epsilon ensures exact trigger drop includes its triggering vault cleanly
        liqs = [c for c in iota_corr_cdps if c["liq_iota_usd"] >= sim_px - 1e-9]
        cum_debt = sum(c["live_debt_vusd"] for c in liqs)
        coll_at_shock = sum(c["coll_usd"] for c in liqs) * (1.0 - drop_abs / 100.0)
        used_full = (cum_debt / sp_total_vusd * 100.0) if sp_total_vusd > 0 else 0.0
        used_ex1 = (cum_debt / ex_whale1_vusd * 100.0) if ex_whale1_vusd > 0 else 0.0
        rem_full = max(0.0, sp_total_vusd - cum_debt)
        rem_ex1 = max(0.0, ex_whale1_vusd - cum_debt)
        row = {
            "shock_pct": round(-drop_abs, 2),
            "sim_iota_usd": round(sim_px, 5),
            "vaults_liquidated": len(liqs),
            "cumulative_debt_vusd": round(cum_debt, 2),
            "collateral_at_shock_usd": round(coll_at_shock, 2),
            "earn_used_full_pct": round(used_full, 2),
            "earn_used_ex_whale1_pct": round(used_ex1, 2),
            "earn_remaining_full_vusd": round(rem_full, 2),
            "earn_remaining_full_pct": round(max(0.0, 100.0 - used_full), 2),
            "earn_remaining_ex_whale1_vusd": round(rem_ex1, 2),
            "earn_remaining_ex_whale1_pct": round(max(0.0, 100.0 - used_ex1), 2),
        }
        if trigger_cdp is not None:
            row["is_vault_trigger"] = True
            row["trigger_vault_owner_short"] = trigger_cdp["owner_short"]
            row["trigger_vault_asset"] = trigger_cdp["vault"]
            row["trigger_vault_debt_vusd"] = trigger_cdp["live_debt_vusd"]
        else:
            row["is_vault_trigger"] = False
        return row

    shock_steps = [0, 5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 80, 90]
    waterfall: list[dict[str, Any]] = [_eval_shock(float(drop)) for drop in shock_steps]

    # Build fine-grained 2.5% slider curve (0% .. -60%) merged with exact live vault triggers (debt >= $50)
    trigger_by_drop: dict[float, dict[str, Any]] = {}
    for c in iota_corr_cdps:
        if c["live_debt_vusd"] >= 50.0 and c["drop_to_liq_pct"] is not None:
            # Ceil to 0.01% so sim_iota_usd <= liq_iota_usd mathematically guarantees the trigger vault is included
            d_abs = math.ceil(float(c["drop_to_liq_pct"]) * 100.0) / 100.0
            if 0.0 < d_abs <= 60.0:
                prev = trigger_by_drop.get(d_abs)
                if prev is None or c["live_debt_vusd"] > prev["live_debt_vusd"]:
                    trigger_by_drop[d_abs] = c
    grid_drops = [round(i * 2.5, 2) for i in range(25)]  # 0.0, 2.5, ..., 60.0
    all_slider_drops = sorted(set(grid_drops) | set(trigger_by_drop.keys()))
    slider_curve: list[dict[str, Any]] = [
        _eval_shock(d_abs, trigger_by_drop.get(d_abs)) for d_abs in all_slider_drops
    ]

    # Identify nearest & top major IOTA-correlated liquidation cliffs (debt >= $1,000)
    major_iota_cdps = [c for c in iota_corr_cdps if c["live_debt_vusd"] >= 1000.0 and c["drop_to_liq_pct"] is not None]
    major_iota_cdps.sort(key=lambda x: x["drop_to_liq_pct"])
    nearest_cliff = major_iota_cdps[0] if major_iota_cdps else None
    top_cliffs = [
        {
            "vault": c["vault"],
            "owner": c["owner"],
            "owner_short": c["owner_short"],
            "live_debt_vusd": c["live_debt_vusd"],
            "cr_pct": c["cr_pct"],
            "liq_iota_usd": c["liq_iota_usd"],
            "drop_to_liq_pct": round(-float(c["drop_to_liq_pct"]), 1),
        }
        for c in major_iota_cdps[:4]
    ]

    # Live 0-SU RPC verification of Dec 23 Plan B repayment transaction
    plan_b_live: dict[str, Any] = {
        "tx_digest": VIRTUE_PLAN_B_REPAYMENT_TX,
        "verified_onchain": False,
    }
    try:
        pb_tx = iota_rpc("iota_getTransactionBlock", [VIRTUE_PLAN_B_REPAYMENT_TX, {"showBalanceChanges": True}]) or {}
        bcs = pb_tx.get("balanceChanges") or []
        pos_iota = [_to_iota(b.get("amount")) for b in bcs if b.get("coinType") == "0x2::iota::IOTA" and int(b.get("amount") or 0) > 0]
        if pos_iota:
            repaid_iota = round(sum(pos_iota), 2)
            ts_ms = int(pb_tx.get("timestampMs") or 0)
            plan_b_live = {
                "tx_digest": VIRTUE_PLAN_B_REPAYMENT_TX,
                "verified_onchain": True,
                "timestamp_utc": datetime.fromtimestamp(ts_ms / 1000.0, tz=timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ") if ts_ms else "2026-12-23T13:20:28Z",
                "repaid_iota": repaid_iota,
                "recipient_wallets": len(pos_iota),
                "repaid_pct": round((repaid_iota / VIRTUE_PLAN_B_TARGET_IOTA) * 100.0, 2),
                "remaining_est_iota": round(max(0.0, VIRTUE_PLAN_B_TARGET_IOTA - repaid_iota), 2),
            }
    except Exception:  # noqa: BLE001
        pass

    vaults_by_risk = sorted(
        [c for c in all_cdps if c["live_debt_vusd"] >= 10.0],
        key=lambda x: (0 if x["is_underwater"] else 1, x["drop_to_liq_pct"] if x["drop_to_liq_pct"] is not None else 999.0),
    )

    ibtc_underwater = [c for c in underwater_cdps if c["vault"] == "iBTC"]
    return {
        "summary": {
            "iota_spot_usd": round(iota_price_usd, 6),
            "total_cdps": len(all_cdps),
            "active_debt_cdps": sum(1 for c in all_cdps if c["live_debt_vusd"] > 0.01),
            "total_collateral_usd": round(total_coll_usd, 2),
            "total_stored_debt_vusd": round(total_stored_debt, 2),
            "total_live_debt_vusd": round(total_live_debt, 2),
            "accrued_interest_vusd": round(max(0.0, total_live_debt - total_stored_debt), 2),
            "aggregate_cr_pct": round(agg_cr, 1) if agg_cr is not None else None,
            "total_vusd_supply": round(vusd_total_supply, 2),
            "psm_usdt0_balance_usd": round(psm_usdt0_usd, 2),
            "vusd_spot_usd": round(vusd_spot_usd, 4),
            "earn_pool_vusd": round(sp_total_vusd, 2),
            "earn_pool_mtm_usd": round(sp_total_vusd * vusd_spot_usd, 2),
            "earn_positions_total": len(sp_depositors),
            "earn_positions_nonzero": len(sp_nonzero),
            "earn_coverage_full_x": cov_full_x,
            "earn_coverage_ex_whale1_x": cov_ex_w1_x,
            "earn_top1_share_pct": round(top1_share, 2),
            "earn_top5_share_pct": round(top5_share, 2),
            "earn_unclaimed_collateral_usd": round(unclaimed_total_usd, 2),
            "nearest_major_cliff": top_cliffs[0] if top_cliffs else None,
            "top_cliffs": top_cliffs,
            "underwater_ibtc_count": len(ibtc_underwater),
            "underwater_ibtc_debt_vusd": round(sum(c["live_debt_vusd"] for c in ibtc_underwater), 2),
        },
        "vaults": vault_summaries,
        "liquidation_wall": waterfall,
        "slider_curve": slider_curve,
        "top_vaults": all_cdps[:15],
        "all_cdps": all_cdps,
        "vaults_by_risk": vaults_by_risk,
        "underwater_vaults": underwater_cdps,
        "plan_b_repayment_live": plan_b_live,
        "earn_pool": {
            "pool_id": VIRTUE_STABILITY_POOL_ID,
            "total_vusd": round(sp_total_vusd, 2),
            "total_mtm_usd": round(sp_total_vusd * vusd_spot_usd, 2),
            "positions_total": len(sp_depositors),
            "positions_nonzero": len(sp_nonzero),
            "whale1": whale1_info,
            "ex_whale1_vusd": round(ex_whale1_vusd, 2),
            "coverage_full_x": cov_full_x,
            "coverage_ex_whale1_x": cov_ex_w1_x,
            "top1_share_pct": round(top1_share, 2),
            "top2_to_5_vusd": round(top2_to_5_vusd, 2),
            "top2_to_5_share_pct": round(top2_to_5_share, 2),
            "top5_share_pct": round(top5_share, 2),
            "retail_vusd": round(retail_vusd, 2),
            "retail_share_pct": round(retail_share, 2),
            "retail_wallet_count": retail_wallets,
            "top_depositors": sp_depositors[:10],
            "unclaimed_collateral": unclaimed_coll,
            "unclaimed_collateral_total_usd": round(unclaimed_total_usd, 2),
        },
        "supply_reconciliation": {
            "onchain_total_supply_vusd": round(vusd_total_supply, 2),
            "active_cdp_stored_debt_vusd": round(total_stored_debt, 2),
            "psm_usdt0_usd": round(psm_usdt0_usd, 2),
            "recovery_and_unbacked_vusd": round(max(0.0, vusd_total_supply - total_stored_debt - psm_usdt0_usd), 2),
        },
    }


# ---------------------------------------------------------------------------
# Section 3: Echo iBTC & IOTA Foundation Gate
# ---------------------------------------------------------------------------


def _collect_echo_ibtc(btc_price_usd: float) -> dict[str, Any]:
    sup_raw = iota_rpc("iotax_getTotalSupply", [IBTC_COIN_TYPE]) or {}
    supply_ibtc = int(sup_raw.get("value") or 0) / IBTC_10DEC_DIVISOR

    bridge_paused: bool | None = None
    bridge_version: str | None = None
    dfs = iota_rpc("iotax_getDynamicFields", [IBTC_BRIDGE_INNER_ID, None, 5]) or {}
    for d in dfs.get("data") or []:
        oid = d.get("objectId")
        if not oid:
            continue
        o = iota_rpc("iota_getObject", [oid, {"showContent": True}]) or {}
        vf = (((((o.get("data") or {}).get("content") or {}).get("fields") or {}).get("value") or {}).get("fields") or {})
        if "paused" in vf:
            bridge_paused = bool(vf.get("paused"))
            bridge_version = str(vf.get("bridge_version") or "1")
            break

    return {
        "coin_type": IBTC_COIN_TYPE,
        "bridge_id": IBTC_BRIDGE_ID,
        "bridge_inner_id": IBTC_BRIDGE_INNER_ID,
        "total_supply_ibtc": round(supply_ibtc, 8),
        "total_supply_usd": round(supply_ibtc * btc_price_usd, 2),
        "bridge_paused": bridge_paused,
        "bridge_version": bridge_version,
        "status": "frozen_paused" if bridge_paused else "active",
    }


def _collect_if_gate(iota_price_usd: float) -> dict[str, Any]:
    o = iota_rpc("iota_getObject", [IF_GATE_OBJECT_ID, {"showContent": True}]) or {}
    f = ((o.get("data") or {}).get("content") or {}).get("fields") or {}
    approved_count = int(f.get("approved_count") or 0)
    rejected_count = int(f.get("rejected_count") or 0)
    approved_iota = _to_iota(f.get("approved_amount") or 0)
    # Gate holds remaining reserve in `reserve` (may be raw string or Balance struct)
    reserve_raw = f.get("reserve")
    if isinstance(reserve_raw, dict):
        reserve_raw = (reserve_raw.get("fields") or {}).get("value", 0)
    if reserve_raw is None:
        reserve_raw = f.get("balance") or 0
        if isinstance(reserve_raw, dict):
            reserve_raw = (reserve_raw.get("fields") or {}).get("value", 0)
    reserve_iota = _to_iota(reserve_raw)
    total_pool = approved_iota + reserve_iota
    now_sec = int(datetime.now(timezone.utc).timestamp())
    days_left = max(0, int((EVM_SHUTDOWN_EPOCH_SEC - now_sec) // 86400))

    return {
        "object_id": IF_GATE_OBJECT_ID,
        "approved_count": approved_count,
        "rejected_count": rejected_count,
        "approved_iota": round(approved_iota, 2),
        "approved_usd": round(approved_iota * iota_price_usd, 2),
        "reserve_remaining_iota": round(reserve_iota, 2),
        "reserve_remaining_usd": round(reserve_iota * iota_price_usd, 2),
        "total_pool_iota": round(total_pool, 2),
        "claimed_pct": round((approved_iota / total_pool * 100.0) if total_pool > 0 else 0.0, 2),
        "evm_shutdown_date_utc": EVM_SHUTDOWN_DATE_UTC,
        "days_to_evm_shutdown": days_left,
    }


# ---------------------------------------------------------------------------
# Section 4: REAL Markets, Pools Finance, Pyth Lazer, USDT0, .iota Names, Punks
# ---------------------------------------------------------------------------


def _collect_pyth_lazer() -> dict[str, Any]:
    now_ms = int(datetime.now(timezone.utc).timestamp() * 1000)
    with ThreadPoolExecutor(max_workers=3) as ex:
        f_state = ex.submit(iota_rpc, "iota_getObject", [PYTH_LAZER_STATE_ID, {"showContent": True}])
        f_pri = ex.submit(
            iota_graphql,
            f'{{ objects(first: 30, filter: {{type: "{RM_PRI_ORACLE_ADAPTER_PKG}::cross_rate::CrossRateSource"}}) {{ nodes {{ address asMoveObject {{ contents {{ json }} }} }} }} }}',
        )
        f_sec = ex.submit(
            iota_graphql,
            f'{{ objects(first: 30, filter: {{type: "{RM_SEC_ORACLE_ADAPTER_PKG}::cross_rate::CrossRateSource"}}) {{ nodes {{ address asMoveObject {{ contents {{ json }} }} }} }} }}',
        )

    st_fields = (((f_state.result() or {}).get("data") or {}).get("content") or {}).get("fields") or {}
    trusted_signers = len(st_fields.get("trusted_signers") or [])

    feeds: list[dict[str, Any]] = []
    btc_px_from_lazer: float | None = None
    for inst, res in [("real_primary", f_pri.result()), ("real_secondary", f_sec.result())]:
        nodes = ((res or {}).get("objects") or {}).get("nodes") or []
        for n in nodes:
            js = (((n.get("asMoveObject") or {}).get("contents") or {}).get("json")) or {}
            num_id = int(js.get("numerator_feed_id") or 0)
            den_id = int(js.get("denominator_feed_id") or 0)
            num_sym = PYTH_LAZER_FEED_SYMBOLS.get(num_id, f"FEED#{num_id}")
            den_sym = PYTH_LAZER_FEED_SYMBOLS.get(den_id, f"FEED#{den_id}")
            px = int(((js.get("value") or {}).get("value")) or 0) / 1e18
            ts_ms = int(js.get("timestamp") or 0)
            age_sec = round((now_ms - ts_ms) / 1000.0, 1) if ts_ms > 0 else None
            if num_id == 1 and den_id == 8 and px > 1000.0 and inst == "real_primary":
                btc_px_from_lazer = px
            feeds.append(
                {
                    "object_id": n.get("address"),
                    "consumer_instance": inst,
                    "pair": f"{num_sym} / {den_sym}",
                    "ticker": num_sym.split("/")[0],
                    "numerator_feed_id": num_id,
                    "denominator_feed_id": den_id,
                    "price_usd": round(px, 6 if px < 10 else 2),
                    "timestamp_ms": ts_ms,
                    "age_sec": age_sec,
                }
            )
    feeds.sort(key=lambda x: (x["consumer_instance"], x["ticker"]))
    return {
        "state_id": PYTH_LAZER_STATE_ID,
        "trusted_signer_count": trusted_signers,
        "primary_feed_count": sum(1 for x in feeds if x["consumer_instance"] == "real_primary"),
        "secondary_feed_count": sum(1 for x in feeds if x["consumer_instance"] == "real_secondary"),
        "total_live_feeds": len(feeds),
        "btc_usdt_oracle_usd": round(btc_px_from_lazer, 2) if btc_px_from_lazer else None,
        "feeds": feeds,
    }


def _collect_real_markets() -> dict[str, Any]:
    with ThreadPoolExecutor(max_workers=3) as ex:
        f_vaults = ex.submit(iota_rpc, "iota_multiGetObjects", [[RM_PRI_VAULT_ID, RM_SEC_VAULT_ID], {"showContent": True}])
        f_pri_mkts = ex.submit(
            iota_graphql,
            f'{{ objects(first: 30, filter: {{type: "{RM_PRI_EXCHANGE_PKG}::market_v2::Market"}}) {{ nodes {{ address asMoveObject {{ contents {{ json }} }} }} }} }}',
        )
        f_sec_mkts = ex.submit(
            iota_graphql,
            f'{{ objects(first: 20, filter: {{type: "{RM_SEC_EXCHANGE_PKG}::market_v2::Market"}}) {{ nodes {{ address asMoveObject {{ contents {{ json }} }} }} }} }}',
        )

    pri_vault_usd = 0.0
    sec_vault_usd = 0.0
    for o in f_vaults.result() or []:
        d = o.get("data") or {}
        oid = _norm_addr(d.get("objectId"))
        bal = int((((d.get("content") or {}).get("fields") or {}).get("balance") or 0)) / STABLE_6DEC_DIVISOR
        if oid == _norm_addr(RM_PRI_VAULT_ID):
            pri_vault_usd = bal
        elif oid == _norm_addr(RM_SEC_VAULT_ID):
            sec_vault_usd = bal

    raw_pri = ((f_pri_mkts.result() or {}).get("objects") or {}).get("nodes") or []
    raw_sec = ((f_sec_mkts.result() or {}).get("objects") or {}).get("nodes") or []

    def _enrich_market(node: dict[str, Any], instance: str) -> dict[str, Any]:
        js = (((node.get("asMoveObject") or {}).get("contents") or {}).get("json")) or {}
        mid = _norm_addr(js.get("market_id"))
        fallback_sym = RM_PRIMARY_KNOWN_MARKETS.get(mid, f"{mid[:10]}...")
        imr = int(((js.get("imr") or {}).get("value")) or 0) / 1e18
        mmr = int(((js.get("mmr") or {}).get("value")) or 0) / 1e18
        px_obj = js.get("price") or {}
        mark_px = int(((px_obj.get("value") or {}).get("value")) or 0) / 1e18
        cf_obj = js.get("cumulative_funding") or {}
        cf_val = int(((cf_obj.get("value") or {}).get("value")) or 0) / 1e18
        if cf_obj.get("is_negative"):
            cf_val = -cf_val
        status_code = int(js.get("sequencer_status") or 0)
        out: dict[str, Any] = {
            "object_id": node.get("address"),
            "market_id": mid,
            "instance": instance,
            "symbol": fallback_sym,
            "version": int(js.get("version") or 0),
            "sequencer_status": status_code,
            "is_live": status_code == 0,
            "mark_price_usd": round(mark_px, 4 if mark_px < 100 else 2),
            "price_timestamp_ms": int(px_obj.get("timestamp") or 0),
            "max_leverage": round(1.0 / imr, 1) if imr > 0 else None,
            "imr_pct": round(imr * 100.0, 2),
            "mmr_pct": round(mmr * 100.0, 2),
            "cumulative_funding": round(cf_val, 6),
            "live_feepot_usd": None,
            "pot_balance_usd": None,
        }
        try:
            df = iota_rpc("iotax_getDynamicFields", [mid, None, 10]) or {}
            df_ids = [x["objectId"] for x in (df.get("data") or []) if x.get("objectId")]
            if df_ids:
                objs = iota_rpc("iota_multiGetObjects", [df_ids, {"showContent": True}]) or []
                for o in objs:
                    f = ((o.get("data") or {}).get("content") or {}).get("fields") or {}
                    nm = f.get("name")
                    vf = (f.get("value") or {}).get("fields") or {}
                    if nm == "product_metadata" and isinstance(vf, dict):
                        inner = (vf.get("value") or {}).get("fields") or {}
                        und = str(inner.get("underlying") or "").strip()
                        quo = str(inner.get("quote_unit") or "USDT").strip()
                        if und:
                            out["symbol"] = f"{und}-{quo}"
                    elif nm == "collected_fees" and isinstance(vf, dict):
                        raw_lf = vf.get("lifetime_fees")
                        if raw_lf is not None:
                            out["live_feepot_usd"] = round((int(raw_lf) - (1 << 127)) / STABLE_6DEC_DIVISOR, 2)
                        pf = (vf.get("pot") or {}).get("fields") or {}
                        if pf.get("value") is not None:
                            pv = int(pf["value"]) / STABLE_6DEC_DIVISOR
                            if pf.get("is_neg"):
                                pv = -pv
                            out["pot_balance_usd"] = round(pv, 2)
        except Exception:  # noqa: BLE001
            pass
        return out

    pri_markets: list[dict[str, Any]] = []
    sec_markets: list[dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=6) as ex:
        pri_futs = [ex.submit(_enrich_market, n, "primary") for n in raw_pri]
        sec_futs = [ex.submit(_enrich_market, n, "secondary") for n in raw_sec]
        for fut in as_completed(pri_futs):
            pri_markets.append(fut.result())
        for fut in as_completed(sec_futs):
            sec_markets.append(fut.result())

    pri_markets.sort(key=lambda x: x.get("live_feepot_usd") or 0.0, reverse=True)
    sec_markets.sort(key=lambda x: x.get("symbol") or "")

    return {
        "primary_vault_id": RM_PRI_VAULT_ID,
        "primary_vault_usdt0": round(pri_vault_usd, 2),
        "secondary_vault_id": RM_SEC_VAULT_ID,
        "secondary_vault_usdt0": round(sec_vault_usd, 2),
        "combined_vault_usdt0": round(pri_vault_usd + sec_vault_usd, 2),
        "primary_market_count": len(pri_markets),
        "primary_live_market_count": sum(1 for m in pri_markets if m["is_live"]),
        "secondary_market_count": len(sec_markets),
        "secondary_paused_count": sum(1 for m in sec_markets if not m["is_live"]),
        "primary_total_lifetime_fees_usd": round(sum(m.get("live_feepot_usd") or 0.0 for m in pri_markets), 2),
        "primary_total_pot_balance_usd": round(sum(m.get("pot_balance_usd") or 0.0 for m in pri_markets), 2),
        "oi_provenance": "live_rpc_market_metadata_and_feepots_0su_exact_oi_requires_sentio_fill_deltas",
        "primary_markets": pri_markets,
        "secondary_markets": sec_markets,
    }


def _collect_pools_finance(
    iota_price_usd: float,
    btc_price_usd: float,
    swirl_rate: float,
    viota_rate: float,
) -> dict[str, Any]:
    q = f'{{ objects(first: 50, filter: {{type: "{POOLS_FINANCE_POOL_TYPE}"}}) {{ nodes {{ address asMoveObject {{ contents {{ type {{ repr }} json }} }} }} }} }}'
    data = iota_graphql(q)
    nodes = ((data.get("objects") or {}).get("nodes")) or []

    # First pass: extract reserves and spot VUSD / IOTA-USDT0 prices directly from live reserves
    parsed: list[dict[str, Any]] = []
    vusd_spot_usd = 0.583
    iota_usdt0_spot_usd = iota_price_usd
    for n in nodes:
        c = (n.get("asMoveObject") or {}).get("contents") or {}
        trepr = ((c.get("type") or {}).get("repr")) or ""
        js = c.get("json") or {}
        m = re.search(r"<([^,]+),\s*([^>]+)>", trepr)
        if not m:
            continue
        sa, da = _parse_coin_type_short(m.group(1))
        sb, db = _parse_coin_type_short(m.group(2))
        ra_raw = (js.get("coin_a") or {}).get("value") if isinstance(js.get("coin_a"), dict) else js.get("coin_a")
        rb_raw = (js.get("coin_b") or {}).get("value") if isinstance(js.get("coin_b"), dict) else js.get("coin_b")
        ra = int(ra_raw or 0) / (10**da)
        rb = int(rb_raw or 0) / (10**db)
        if {sa, sb} == {"IOTA", "VUSD"} and ra > 100 and rb > 100:
            iota_r = ra if sa == "IOTA" else rb
            vusd_r = rb if sa == "IOTA" else ra
            vusd_spot_usd = (iota_r * iota_price_usd) / vusd_r
        if {sa, sb} == {"IOTA", "USDT0"} and ra > 100 and rb > 100:
            iota_r = ra if sa == "IOTA" else rb
            usdt_r = rb if sa == "IOTA" else ra
            iota_usdt0_spot_usd = usdt_r / iota_r
        parsed.append(
            {
                "pool_id": n.get("address"),
                "coin_a": sa,
                "coin_b": sb,
                "pair": f"{sa}/{sb}",
                "reserve_a": ra,
                "reserve_b": rb,
                "is_stable": bool(js.get("isStable", js.get("is_stable", False))),
            }
        )

    px_mtm = {
        "IOTA": iota_price_usd,
        "USDT0": 1.0,
        "VUSD": vusd_spot_usd,
        "stIOTA": iota_price_usd * swirl_rate,
        "vIOTA": iota_price_usd * viota_rate,
        "iBTC": btc_price_usd,
    }
    px_par = dict(px_mtm, VUSD=1.0)

    pools_out: list[dict[str, Any]] = []
    tot_mtm = 0.0
    tot_par = 0.0
    pools_usdt0_total = 0.0
    for p in parsed:
        sa, sb, ra, rb = p["coin_a"], p["coin_b"], p["reserve_a"], p["reserve_b"]
        if sa == "USDT0":
            pools_usdt0_total += ra
        if sb == "USDT0":
            pools_usdt0_total += rb
        va_m = ra * px_mtm[sa] if sa in px_mtm else None
        vb_m = rb * px_mtm[sb] if sb in px_mtm else None
        if va_m is not None and vb_m is not None:
            mtm = va_m + vb_m
        elif va_m is not None:
            mtm = va_m * 2.0
        elif vb_m is not None:
            mtm = vb_m * 2.0
        else:
            mtm = 0.0

        va_p = ra * px_par[sa] if sa in px_par else None
        vb_p = rb * px_par[sb] if sb in px_par else None
        if va_p is not None and vb_p is not None:
            par = va_p + vb_p
        elif va_p is not None:
            par = va_p * 2.0
        elif vb_p is not None:
            par = vb_p * 2.0
        else:
            par = 0.0

        tot_mtm += mtm
        tot_par += par
        pools_out.append(
            {
                "pool_id": p["pool_id"],
                "pair": p["pair"],
                "reserve_a": round(ra, 6 if sa == "iBTC" else 2),
                "reserve_b": round(rb, 6 if sb == "iBTC" else 2),
                "mtm_tvl_usd": round(mtm, 2),
                "par_tvl_usd": round(par, 2),
                "is_stable": p["is_stable"],
            }
        )
    pools_out.sort(key=lambda x: x["mtm_tvl_usd"], reverse=True)
    for p in pools_out:
        p["tvl_share_pct"] = round((p["mtm_tvl_usd"] / tot_mtm * 100.0) if tot_mtm > 0 else 0.0, 2)

    return {
        "pool_count": len(pools_out),
        "total_mtm_tvl_usd": round(tot_mtm, 2),
        "total_par_tvl_usd": round(tot_par, 2),
        "vusd_spot_usd": round(vusd_spot_usd, 4),
        "iota_usdt0_spot_usd": round(iota_usdt0_spot_usd, 6),
        "usdt0_in_pools_usd": round(pools_usdt0_total, 2),
        "pools": pools_out,
    }


def _collect_usdt0_allocation(
    rm_pri_usd: float,
    rm_sec_usd: float,
    pools_usdt0_usd: float,
    forge_usdt0_usd: float,
    virtue_psm_usd: float,
) -> dict[str, Any]:
    oft_obj = iota_rpc("iota_getObject", [USDT0_OFT_OBJECT_ID, {"showContent": True}]) or {}
    raw_sup = (
        ((((((oft_obj.get("data") or {}).get("content") or {}).get("fields") or {}).get("treasury") or {}).get("fields") or {}).get("treasury_cap") or {}).get("fields") or {}
    ).get("total_supply")
    if isinstance(raw_sup, dict):
        raw_sup = (raw_sup.get("fields") or {}).get("value", 0)
    total_supply = int(raw_sup or 0) / STABLE_6DEC_DIVISOR
    tracked_contracts = rm_pri_usd + rm_sec_usd + pools_usdt0_usd + forge_usdt0_usd + virtue_psm_usd
    wallets_other = max(0.0, total_supply - tracked_contracts)

    def _pct(val: float) -> float:
        return round((val / total_supply * 100.0) if total_supply > 0 else 0.0, 2)

    return {
        "coin_type": USDT0_COIN_TYPE,
        "oft_object_id": USDT0_OFT_OBJECT_ID,
        "total_supply_usd": round(total_supply, 2),
        "destination_allocation": {
            "real_markets_primary_usd": round(rm_pri_usd, 2),
            "real_markets_primary_pct": _pct(rm_pri_usd),
            "real_markets_secondary_usd": round(rm_sec_usd, 2),
            "real_markets_secondary_pct": _pct(rm_sec_usd),
            "pools_finance_usd": round(pools_usdt0_usd, 2),
            "pools_finance_pct": _pct(pools_usdt0_usd),
            "tokenlabs_forge_usd": round(forge_usdt0_usd, 2),
            "tokenlabs_forge_pct": _pct(forge_usdt0_usd),
            "virtue_psm_usd": round(virtue_psm_usd, 2),
            "virtue_psm_pct": _pct(virtue_psm_usd),
            "wallets_and_other_usd": round(wallets_other, 2),
            "wallets_and_other_pct": _pct(wallets_other),
        },
    }


def _collect_iota_names_cliff() -> dict[str, Any]:
    top_objs = iota_rpc(
        "iota_multiGetObjects",
        [[IOTA_NAMES_REGISTRY_DF_ID, IOTA_NAMES_TREASURY_DF_ID], {"showContent": True}],
    ) or []
    reg_size = 0
    rev_size = 0
    treasury_iota = 0.0
    for item in top_objs:
        d = item.get("data") or {}
        oid = _norm_addr(d.get("objectId"))
        f = (d.get("content") or {}).get("fields") or {}
        if oid == _norm_addr(IOTA_NAMES_REGISTRY_DF_ID):
            vf = (f.get("value") or {}).get("fields") or {}
            reg_size = int(((vf.get("registry") or {}).get("fields") or {}).get("size") or 0)
            rev_size = int(((vf.get("reverse_registry") or {}).get("fields") or {}).get("size") or 0)
        elif oid == _norm_addr(IOTA_NAMES_TREASURY_DF_ID):
            treasury_iota = _to_iota(f.get("value", 0))

    df_objs = _walk_dynamic_fields(IOTA_NAMES_TABLE_ID, max_pages=150)
    by_month: Counter[str] = Counter()
    top_level_count = 0
    subname_count = 0
    expiring_jan_2027 = 0
    expiring_feb_2027 = 0

    for o in df_objs:
        f = ((o.get("data") or {}).get("content") or {}).get("fields") or {}
        labels = ((f.get("name") or {}).get("fields") or {}).get("labels") or []
        if len(labels) <= 2:
            top_level_count += 1
        else:
            subname_count += 1
        vf = (f.get("value") or {}).get("fields") or {}
        exp_ms = int(vf.get("expiration_timestamp_ms") or 0)
        if exp_ms > 0:
            ym = datetime.fromtimestamp(exp_ms / 1000.0, tz=timezone.utc).strftime("%Y-%m")
            by_month[ym] += 1
            if ym == "2027-01":
                expiring_jan_2027 += 1
            elif ym == "2027-02":
                expiring_feb_2027 += 1

    scanned = len(df_objs)
    q1_cliff = expiring_jan_2027 + expiring_feb_2027
    return {
        "registry_size": reg_size,
        "reverse_registry_size": rev_size,
        "reverse_adoption_of_records_pct": round((rev_size / reg_size * 100.0) if reg_size > 0 else 0.0, 2),
        "treasury_iota": round(treasury_iota, 2),
        "records_scanned": scanned,
        "top_level_count": top_level_count,
        "subname_count": subname_count,
        "expiring_jan_2027": expiring_jan_2027,
        "expiring_feb_2027": expiring_feb_2027,
        "expiring_jan_feb_2027_total": q1_cliff,
        "expiring_jan_feb_2027_pct": round((q1_cliff / scanned * 100.0) if scanned > 0 else 0.0, 2),
        "expiry_by_month": dict(sorted(by_month.items())[:18]),
    }


def _collect_iotapunks() -> dict[str, Any]:
    o = iota_rpc("iota_getObject", [IOTAPUNKS_COLLECTION_ID, {"showContent": True}]) or {}
    f = ((o.get("data") or {}).get("content") or {}).get("fields") or {}
    bridged = int(f.get("total_minted") or (((f.get("minted") or {}).get("fields") or {}).get("size")) or 0)
    unbridged = max(0, IOTAPUNKS_TOTAL_SUPPLY - bridged)
    now_sec = int(datetime.now(timezone.utc).timestamp())
    days_left = max(0, int((EVM_SHUTDOWN_EPOCH_SEC - now_sec) // 86400))
    return {
        "collection_id": IOTAPUNKS_COLLECTION_ID,
        "total_collection_size": IOTAPUNKS_TOTAL_SUPPLY,
        "bridged_on_l1": bridged,
        "unbridged_remaining": unbridged,
        "bridged_pct": round(bridged / IOTAPUNKS_TOTAL_SUPPLY * 100.0, 2),
        "swap_open": bool(f.get("swap_open", False)),
        "frozen": bool(f.get("frozen", False)),
        "evm_shutdown_date_utc": EVM_SHUTDOWN_DATE_UTC,
        "days_to_evm_shutdown": days_left,
    }


# ---------------------------------------------------------------------------
# Public Entrypoint
# ---------------------------------------------------------------------------


def _run_safe(fn, *args) -> tuple[dict[str, Any] | None, dict[str, Any]]:
    t0 = time.perf_counter()
    try:
        res = fn(*args)
        return res, {"status": "ok", "elapsed_ms": round((time.perf_counter() - t0) * 1000.0, 1)}
    except Exception as exc:  # noqa: BLE001
        return None, {
            "status": "error",
            "elapsed_ms": round((time.perf_counter() - t0) * 1000.0, 1),
            "error": str(exc)[:240],
        }


def collect_defi_risk_live(
    iota_price_usd: float,
    btc_price_usd: float | None = None,
) -> dict[str, Any]:
    """Collect live 0-SU DeFi, stablecoin, LST, oracle, bridge & consumer risk telemetry."""
    t_start = time.perf_counter()
    collected_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    source_status: dict[str, dict[str, Any]] = {}

    # Wave A: independent fetches that also supply LST rates & Pyth BTC price for Wave B
    with ThreadPoolExecutor(max_workers=6) as ex:
        f_lst = ex.submit(_run_safe, _collect_liquid_staking, iota_price_usd)
        f_pyth = ex.submit(_run_safe, _collect_pyth_lazer)
        f_rm = ex.submit(_run_safe, _collect_real_markets)
        f_gate = ex.submit(_run_safe, _collect_if_gate, iota_price_usd)
        f_punks = ex.submit(_run_safe, _collect_iotapunks)
        f_names = ex.submit(_run_safe, _collect_iota_names_cliff)
        f_btc_okx = ex.submit(_fetch_btc_price_okx) if btc_price_usd is None else None

        lst_data, source_status["liquid_staking"] = f_lst.result()
        pyth_data, source_status["pyth_lazer"] = f_pyth.result()
        rm_data, source_status["real_markets"] = f_rm.result()
        gate_data, source_status["iota_foundation_gate"] = f_gate.result()
        punks_data, source_status["iotapunks"] = f_punks.result()
        names_data, source_status["iota_names"] = f_names.result()
        btc_okx = f_btc_okx.result() if f_btc_okx is not None else None

    # Resolve BTC reference price without Binance dependency (caller -> OKX -> Pyth Lazer -> fallback)
    btc_source = "caller_supplied"
    if btc_price_usd is not None and btc_price_usd > 1000.0:
        btc_px = float(btc_price_usd)
    elif btc_okx is not None:
        btc_px = btc_okx
        btc_source = "okx_spot"
    elif pyth_data and pyth_data.get("btc_usdt_oracle_usd"):
        btc_px = float(pyth_data["btc_usdt_oracle_usd"])
        btc_source = "pyth_lazer_onchain"
    else:
        btc_px = 49_000.0
        btc_source = "fallback_estimate"

    swirl_rate = float(((lst_data or {}).get("swirl") or {}).get("exchange_rate_iota_per_stiota") or 1.201)
    viota_rate = float(((lst_data or {}).get("tokenlabs") or {}).get("exchange_rate_iota_per_viota") or 1.096)

    # Wave B: Pools Finance (also gives live VUSD spot price) + Echo iBTC in parallel
    with ThreadPoolExecutor(max_workers=2) as ex:
        f_pools = ex.submit(_run_safe, _collect_pools_finance, iota_price_usd, btc_px, swirl_rate, viota_rate)
        f_ibtc = ex.submit(_run_safe, _collect_echo_ibtc, btc_px)
        pools_data, source_status["pools_finance"] = f_pools.result()
        ibtc_data, source_status["echo_ibtc"] = f_ibtc.result()

    vusd_spot = float((pools_data or {}).get("vusd_spot_usd") or 0.583)

    # Wave C: Virtue Money full risk book + USDT0 supply destination reconciliation
    virtue_data, source_status["virtue_money"] = _run_safe(
        _collect_virtue_money,
        iota_price_usd,
        btc_px,
        swirl_rate,
        viota_rate,
        vusd_spot,
    )
    usdt0_data, source_status["usdt0"] = _run_safe(
        _collect_usdt0_allocation,
        float((rm_data or {}).get("primary_vault_usdt0") or 0.0),
        float((rm_data or {}).get("secondary_vault_usdt0") or 0.0),
        float((pools_data or {}).get("usdt0_in_pools_usd") or 0.0),
        float((((lst_data or {}).get("tokenlabs") or {}).get("forge_usdt0_total_usd")) or 0.0),
        float((((virtue_data or {}).get("summary") or {}).get("psm_usdt0_balance_usd")) or 0.0),
    )

    ok_count = sum(1 for v in source_status.values() if v.get("status") == "ok")
    err_count = len(source_status) - ok_count

    return {
        "schema_version": "1.0",
        "collected_at_utc": collected_at,
        "cost_sentio_su": 0,
        "total_elapsed_ms": round((time.perf_counter() - t_start) * 1000.0, 1),
        "reference_prices": {
            "iota_usd": round(iota_price_usd, 6),
            "btc_usd": round(btc_px, 2),
            "btc_source": btc_source,
            "stiota_rate_iota": round(swirl_rate, 6),
            "viota_rate_iota": round(viota_rate, 6),
            "vusd_spot_usd": round(vusd_spot, 4),
        },
        "health": {
            "sections_ok": ok_count,
            "sections_error": err_count,
            "sections_total": len(source_status),
        },
        "source_status": source_status,
        "virtue_money": virtue_data,
        "liquid_staking": lst_data,
        "echo_ibtc": ibtc_data,
        "iota_foundation_gate": gate_data,
        "real_markets": rm_data,
        "pools_finance": pools_data,
        "pyth_lazer": pyth_data,
        "usdt0": usdt0_data,
        "iota_names": names_data,
        "iotapunks": punks_data,
    }


def _cli_main() -> int:
    parser = argparse.ArgumentParser(description="IOTA Mainnet 0-SU Live DeFi & Risk Collector")
    parser.add_argument("--test", action="store_true", help="Run live self-test against IOTA Mainnet RPC/GraphQL")
    parser.add_argument("--iota-price", type=float, default=0.023064, help="Spot IOTA price in USD")
    parser.add_argument("--json", action="store_true", help="Print full JSON payload")
    args = parser.parse_args()

    out = collect_defi_risk_live(iota_price_usd=args.iota_price)
    if args.json:
        print(json.dumps(out, indent=2))
        return 0 if out["health"]["sections_error"] == 0 else 1

    # Print crisp self-test summary + enforce 0-error and unit invariant check
    h = out["health"]
    print(f"=== defi_risk_live.py --test ({out['collected_at_utc']}, 0 SU, {out['total_elapsed_ms']} ms) ===")
    print(f"Health: {h['sections_ok']}/{h['sections_total']} OK, {h['sections_error']} errors")
    for k, st in out["source_status"].items():
        err_s = f" ERR={st.get('error')}" if st["status"] != "ok" else ""
        print(f"  [{st['status'].upper():5}] {k:22} ({st['elapsed_ms']:>6.1f} ms){err_s}")

    vm = (out.get("virtue_money") or {}).get("summary") or {}
    print(
        f"\nVirtue (vUSD): {vm.get('total_cdps')} CDPs | Live Debt=${vm.get('total_live_debt_vusd'):,.2f} "
        f"| Coll=${vm.get('total_collateral_usd'):,.2f} (CR={vm.get('aggregate_cr_pct')}%) "
        f"| Earn=${vm.get('earn_pool_vusd'):,.2f} ({vm.get('earn_coverage_full_x')}x full / {vm.get('earn_coverage_ex_whale1_x')}x ex-W1) "
        f"| Top1 Earn={vm.get('earn_top1_share_pct')}% | Underwater iBTC={vm.get('underwater_ibtc_count')}"
    )
    nc = vm.get("nearest_major_cliff") or {}
    if nc:
        print(
            f"  Nearest Major Cliff: {nc['vault']} {nc['owner'][:12]}.. | Debt=${nc['live_debt_vusd']:,.2f} "
            f"| CR={nc['cr_pct']}% | Liq@IOTA=${nc['liq_iota_usd']} ({nc['drop_to_liq_pct']:+.1f}%)"
        )

    lst = out.get("liquid_staking") or {}
    tl = lst.get("tokenlabs") or {}
    sw = lst.get("swirl") or {}
    idn = lst.get("idunn_staking") or {}
    print(
        f"LST Trio: {lst.get('combined_tvl_iota', 0):,.2f} IOTA (${lst.get('combined_tvl_usd', 0):,.2f}) | "
        f"TokenLabs={tl.get('total_staked_iota', 0):,.0f} IOTA ({tl.get('active_validator_count')} vals, StakePool={tl.get('stakepool_viota', {}).get('staked_viota', 0):,.0f} vIOTA) | "
        f"Swirl={sw.get('total_staked_iota', 0):,.0f} IOTA (paused={sw.get('paused')}, {sw.get('active_validator_count')} vals) | "
        f"Idunn+Baldur={idn.get('combined_tvl_iota', 0):,.0f} IOTA (IDUNN {idn.get('idunn', {}).get('slot_count')}s / BALDUR {idn.get('baldur', {}).get('slot_count')}s)"
    )

    ibtc = out.get("echo_ibtc") or {}
    gate = out.get("iota_foundation_gate") or {}
    print(
        f"Echo iBTC: {ibtc.get('total_supply_ibtc')} iBTC (${ibtc.get('total_supply_usd', 0):,.2f}), paused={ibtc.get('bridge_paused')} | "
        f"IF Gate: {gate.get('approved_count')} approved ({gate.get('approved_iota', 0):,.0f} IOTA), "
        f"reserve={gate.get('reserve_remaining_iota', 0):,.0f} IOTA ({gate.get('claimed_pct')}% claimed), {gate.get('days_to_evm_shutdown')}d to EVM shutdown"
    )

    rm = out.get("real_markets") or {}
    pf = out.get("pools_finance") or {}
    pl = out.get("pyth_lazer") or {}
    u0 = out.get("usdt0") or {}
    nm = out.get("iota_names") or {}
    pk = out.get("iotapunks") or {}
    print(
        f"REAL Markets: Pri Vault=${rm.get('primary_vault_usdt0', 0):,.2f} ({rm.get('primary_live_market_count')}/{rm.get('primary_market_count')} live, FeePots=${rm.get('primary_total_lifetime_fees_usd', 0):,.2f}) | "
        f"Sec Vault=${rm.get('secondary_vault_usdt0', 0):,.2f} ({rm.get('secondary_paused_count')}/{rm.get('secondary_market_count')} paused)"
    )
    print(
        f"Pools Finance: {pf.get('pool_count')} pools | MTM TVL=${pf.get('total_mtm_tvl_usd', 0):,.2f} | Par=${pf.get('total_par_tvl_usd', 0):,.2f} | VUSD=${pf.get('vusd_spot_usd')}"
    )
    print(
        f"Pyth Lazer: {pl.get('total_live_feeds')} live feeds ({pl.get('primary_feed_count')} Pri + {pl.get('secondary_feed_count')} Sec), BTC=${pl.get('btc_usdt_oracle_usd')} | "
        f"USDT0: ${u0.get('total_supply_usd', 0):,.2f} ({u0.get('destination_allocation', {}).get('real_markets_primary_pct')}% in REAL Pri)"
    )
    print(
        f".iota Names: {nm.get('registry_size')} reg / {nm.get('records_scanned')} scanned | "
        f"Jan-Feb 2027 Cliff={nm.get('expiring_jan_feb_2027_total')} ({nm.get('expiring_jan_feb_2027_pct')}%) | "
        f"IOTA Punks: {pk.get('bridged_on_l1')}/{pk.get('total_collection_size')} ({pk.get('bridged_pct')}%, {pk.get('days_to_evm_shutdown')}d left)"
    )

    # Check strict IOTA unit invariant on serialized output
    blob = json.dumps(out)
    bad = re.findall(r"(?i)\b[nkmgt]iota\b|\bsmr\b", blob)
    print(f"\nForbidden IOTA unit matches in JSON output: {len(bad)}")
    if bad or h["sections_error"] > 0:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(_cli_main())
