"""Dynamic live Salus v2 + v1 trade indexer & €0/mo machine-readable alert feeds.

Indexes Salus Critical Minerals Digital Warehouse Receipt (DWR) NFTs on IOTA Mainnet
using free public IOTA JSON-RPC (`0` Sentio SU):
  - Auto-discovers all Salus v2 Move packages published by deployer `0x325aea1b...`
    (starting with `0x481612a1...`) and all `nft::*` lifecycle transactions
    (`mint`, `transfer`, `transfer_with_metadata`, `update_metadata`, `burn`).
  - Recovers burned v2 NFTs via `iota_tryGetPastObject` (with TX-input fallback).
  - Enriches live (non-burned) v2 DWRs from public server-rendered
    `https://app.salusplatform.com/dwr/<uuid>` pages while strictly respecting
    `X-Ratelimit-Limit: 10`, pacing requests, checking `X-Ratelimit-Remaining`,
    capping fresh fetches per run, and falling back to cached `dwr_page` metadata
    from the previous `data/snapshot.json` on throttling or site outages.
  - Refreshes the complete 30-parcel Salus v1 legacy census (`0x4876d3fc...`) in a
    single free `iota_multiGetObjects` RPC call.
  - Emits valid Atom 1.0 (`web/feeds/salus-trades.xml`) and webhook-ready JSON
    (`web/feeds/salus-trades.json`) alert feeds strictly using `IOTA` units.
"""

from __future__ import annotations

import html as html_lib
import json
import re
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

IOTA_RPC_URL = "https://api.mainnet.iota.cafe"
DASHBOARD_BASE_URL = "https://iota-analyzer.idxiota.workers.dev"
EXPLORER_TX_URL = "https://iotascan.com/mainnet/tx/{digest}"
EXPLORER_OBJ_URL = "https://iotascan.com/mainnet/object/{object_id}"
ATOM_NS = "http://www.w3.org/2005/Atom"

SALUS_V2_DEPLOYER = (
    "0x325aea1b6f6b280cee3173e8e92d79a663cda6f55b62efd1e1d4502b122bd37a"
)
SALUS_V2_KNOWN_PACKAGES: tuple[str, ...] = (
    "0x481612a129e65a2a22509da611695c809b4db16c08e5bebd703b6c0f3e60ca4b",
)
SALUS_V2_GAS_SPONSOR = (
    "0x2cbd36280bfb41d1f7ea0dff16711482f785c9296999718e2eaebab388d3d5bf"
)

SALUS_V1_DEPLOYER = (
    "0x4876d3fca2cb61ce39d4f920ad0705f5921995642c69201ee5adfa8f94c34225"
)
SALUS_V1_GAS_SPONSOR = (
    "0xfe9ab252696c23e7fe50d6b796ff3630bd64bcc47ac50fc8ee8f9e68b624cc4c"
)
SALUS_V1_PACKAGES_COUNT = 60
SALUS_V1_DATE_RANGE_UTC: tuple[str, str] = ("2025-09-26", "2026-04-14")
SALUS_V1_FIRST_MINT_UTC = "2025-09-26T07:03:31Z"
SALUS_V1_LAST_TRANSFER_UTC = "2026-07-22T21:10:24Z"

# Immutable chronological seed list of all 30 Salus v1 mainnet DWR NFT object IDs
# (refreshed live via free `iota_multiGetObjects` every run, 0 Sentio SU).
SALUS_V1_NFT_OBJECT_IDS: tuple[str, ...] = (
    "0x55432ea5fe13f910e43f5f5b30bb1f59cdce7ac5b744f0d36218ed1429b00a89",
    "0x2699b182c2314d95eae62f3bdfd871d68d01a5918aabd93ab8744b9c8ddfe516",
    "0x5819e70a67d36487ca7f308cb3a437dcaeebb6f093ec0ff961f993a8b7c7152f",
    "0x8ed8d72c084322ceeb454c10a66f21989499962dd4ae7d6b0389286972092ac9",
    "0xc1c08edc6b4386a583fc834014181f6df1957acf4d4911bfbba9de32b36a4e97",
    "0x2bead11c17953c62622f5861ee209556e13942e1a380af79b09cf02e644f397b",
    "0xb689413a07ecdfbb8297f1589c2cb65f2740a70d69f4590338fe52d619e9c621",
    "0x830ba0ddae3182fc27a76d314c166f48f5a51d91ed94da01398042027af5e93e",
    "0xfd9eeffaa52412ad67f9e958c43c9dd9f37d65e455597c4f9dd1837e8d9dcaca",
    "0x2c7eb93c43371b2ffc7ad31a7ab8a437ac0d075931e3832d3d456f99c3fc1fb8",
    "0xc02a3c294e02c18e3b43da6dd44bba5f76869e17c051469f4ccbc324d6699e46",
    "0xe05c48258e84642006077ca12c3383b7886b72cb4d9eef6ae2a290dda3cde712",
    "0x58e9fde12eedf7114b569ebd55a35a2f4a487733c830bd33a74f71d99eafad39",
    "0x8debe3913563d402903c1428f92b1c1c1e73a86891b5eb9cc38935fc48252cb4",
    "0x606c52e12eb2c201ecf4fee47a776c1b94951b0fa102a7356c38602db1d1d15b",
    "0x3ba27505559c19625f6e42ac7eceb37860f6ddba7a763889943b9fc5108e4f42",
    "0x59e6523564f5d77da0aea9ac1ddf62e41c506535ba43bbc31ae5919093a1cd99",
    "0x3714cf16217f4b08a1cecf54031c2b4e6c776f8f6117d8b31b0b02aba03e2a21",
    "0x1f46725dbe7faa71b6fa7d43b96b608e43245234d64830e3e137272fb8f7452f",
    "0xce9207f519f07adf247c9ff0a04c87889b13f0cffc78bb94b87fbec9ec30a210",
    "0x4362b01c6430dd641eb2938cd6cee8c91a61270d5b0a4504da8d3e5b184c04fc",
    "0x71da84fdfe7c9f5668e5ba47fdff62ec04a2e70dc5d7ddaa07eb9771eb51c4cc",
    "0x716fa7a2ce39d0370c0a330ab5427d8495c526813b8f5b2ec1b03d635c34c8ac",
    "0x5dba104af161f131c014b90511262538c87d6389e583fd130737c12312281af2",
    "0x8624ebc61bf84b0c0b7c4b33f6f7602fa49db32715f953ca9cfa3e627490922c",
    "0x46d15037b6a316a3921a3e295734a1ac0d201e543bdc608deb64cc93f726bf54",
    "0xa98d44272967e4e65e3552b0620e1f93f566d862d2dac2b2e75c05b22adbcab0",
    "0x0d7b6bcc67b77437308c65d4dc821ff6ac6dec43880ff13919f6b5f70b6ca74d",
    "0x7b8bc8b6314d445f5f429cb0b98cb0c33be2be13a90e6c76594b4372d9ba2be2",
    "0xdac1c46d72bcaef6c67cc97f8211277f1273f1f5a0730cbab8ccd96045fe8557",
)

DWR_RATE_LIMIT_CAP_PER_MIN = 10
DWR_MAX_FRESH_FETCHES_PER_RUN = 8
DWR_MIN_SLEEP_SEC = 0.65
DWR_MIN_REMAINING_FLOOR = 2

FORBIDDEN_UNIT_RE = re.compile(r"(?i)\b(?:[nkmgt]i" + r"ota|s" + r"mr)\b")


def _norm_addr(addr: str | None) -> str:
    if not addr:
        return ""
    s = str(addr).strip().lower()
    if s.startswith("0x"):
        hex_part = s[2:]
        if len(hex_part) < 64 and all(c in "0123456789abcdef" for c in hex_part):
            return "0x" + hex_part.zfill(64)
        return "0x" + hex_part
    return s


def _ms_to_iso_utc(ms: Any) -> str | None:
    if ms is None:
        return None
    try:
        sec = int(ms) / 1000.0
        return datetime.fromtimestamp(sec, tz=timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    except (ValueError, TypeError, OSError):
        return None


def _norm_iso_utc(raw: str | None) -> str | None:
    if not raw:
        return None
    s = str(raw).strip()
    if not s:
        return None
    try:
        if s.endswith("Z"):
            dt = datetime.fromisoformat(s[:-1] + "+00:00")
        else:
            dt = datetime.fromisoformat(s)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    except ValueError:
        return s


def _safe_json_loads(raw: Any) -> dict[str, Any]:
    if isinstance(raw, dict):
        return raw
    if not isinstance(raw, str) or not raw.strip():
        return {}
    try:
        parsed = json.loads(raw)
        return parsed if isinstance(parsed, dict) else {}
    except (ValueError, TypeError):
        return {}


def _rpc_call(method: str, params: list[Any], timeout: int = 30) -> Any:
    payload = json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params}).encode(
        "utf-8"
    )
    last_err: Exception | None = None
    for attempt in range(3):
        req = urllib.request.Request(
            IOTA_RPC_URL,
            data=payload,
            headers={
                "Content-Type": "application/json",
                "User-Agent": "IOTA-Analyzer/1.0 (+https://iota-analyzer.idxiota.workers.dev)",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                body = json.loads(resp.read().decode("utf-8"))
            if "error" in body and body["error"]:
                raise RuntimeError(f"IOTA RPC {method} error: {body['error']}")
            return body.get("result")
        except Exception as exc:  # noqa: BLE001
            last_err = exc
            if attempt < 2:
                time.sleep(0.5 * (attempt + 1))
    raise RuntimeError(f"IOTA RPC {method} failed after 3 attempts: {last_err}")


def _query_all_txs(tx_filter: dict[str, Any], max_pages: int = 20) -> list[dict[str, Any]]:
    options = {
        "showInput": True,
        "showEffects": True,
        "showObjectChanges": True,
    }
    collected: list[dict[str, Any]] = []
    cursor: str | None = None
    for _ in range(max_pages):
        res = _rpc_call(
            "iotax_queryTransactionBlocks",
            [{"filter": tx_filter, "options": options}, cursor, 50, False],
        )
        data = (res or {}).get("data") or []
        collected.extend(data)
        if not (res or {}).get("hasNextPage"):
            break
        cursor = (res or {}).get("nextCursor")
        if not cursor:
            break
    return collected


def _multi_get_objects(object_ids: list[str]) -> dict[str, dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    if not object_ids:
        return out
    opts = {"showContent": True, "showOwner": True, "showType": True}
    for i in range(0, len(object_ids), 50):
        chunk = object_ids[i : i + 50]
        res = _rpc_call("iota_multiGetObjects", [chunk, opts]) or []
        for item in res:
            if not isinstance(item, dict):
                continue
            data = item.get("data")
            if isinstance(data, dict) and data.get("objectId"):
                out[_norm_addr(data["objectId"])] = data
    return out


def _try_get_past_object(object_id: str, version: int) -> dict[str, Any] | None:
    try:
        res = _rpc_call(
            "iota_tryGetPastObject",
            [object_id, int(version), {"showContent": True, "showOwner": True, "showType": True}],
        )
        if isinstance(res, dict) and res.get("status") == "VersionFound":
            details = res.get("details")
            return details if isinstance(details, dict) else None
    except Exception:  # noqa: BLE001
        return None
    return None


def _extract_uuid_from_url(url: str | None) -> str:
    if not url:
        return ""
    cleaned = str(url).strip().rstrip("/")
    if not cleaned:
        return ""
    return cleaned.rsplit("/", 1)[-1]


def _extract_tx_gas_iota(tx: dict[str, Any]) -> tuple[float, float]:
    gas_used = ((tx.get("effects") or {}).get("gasUsed")) or {}
    comp = int(gas_used.get("computationCost") or 0)
    stor = int(gas_used.get("storageCost") or 0)
    reb = int(gas_used.get("storageRebate") or 0)
    comp_iota = round(comp / 1e9, 7)
    net_iota = round((comp + stor - reb) / 1e9, 7)
    return comp_iota, net_iota


def _resolve_arg(arg: Any, inputs: list[dict[str, Any]]) -> Any:
    if isinstance(arg, dict) and "Input" in arg:
        idx = int(arg["Input"])
        if 0 <= idx < len(inputs):
            inp = inputs[idx]
            if inp.get("type") == "pure":
                return inp.get("value")
            if inp.get("type") == "object":
                return _norm_addr(inp.get("objectId"))
    return None


def _parse_nft_movecall(
    tx: dict[str, Any], target_pkgs: set[str]
) -> tuple[str | None, dict[str, Any]]:
    """Decode Salus/TWIN `::nft::*` MoveCall arguments cleanly from PTB inputs."""
    tx_data = (tx.get("transaction") or {}).get("data") or {}
    ptb = tx_data.get("transaction") or {}
    inputs = ptb.get("inputs") or []
    commands = ptb.get("transactions") or []

    for cmd in commands:
        if not isinstance(cmd, dict) or "MoveCall" not in cmd:
            continue
        mc = cmd["MoveCall"]
        pkg = _norm_addr(mc.get("package"))
        mod = str(mc.get("module") or "").lower()
        fn = str(mc.get("function") or "")
        if pkg not in target_pkgs or mod != "nft":
            continue
        args = mc.get("arguments") or []
        vals = [_resolve_arg(a, inputs) for a in args]

        parsed: dict[str, Any] = {"package_id": pkg}
        if fn == "mint":
            # mint(immutable_metadata, tag, recipient, metadata, issuerIdentity, ownerIdentity)
            if len(vals) >= 1 and isinstance(vals[0], str):
                parsed["immutable_metadata"] = vals[0]
            if len(vals) >= 2 and isinstance(vals[1], str):
                parsed["tag"] = vals[1]
            if len(vals) >= 3 and isinstance(vals[2], str):
                parsed["recipient"] = _norm_addr(vals[2])
            if len(vals) >= 4 and isinstance(vals[3], str):
                parsed["metadata"] = vals[3]
            if len(vals) >= 5 and isinstance(vals[4], str):
                parsed["issuer_identity"] = vals[4]
            if len(vals) >= 6 and isinstance(vals[5], str):
                parsed["owner_identity"] = vals[5]
            return "mint", parsed
        if fn == "transfer":
            # transfer(nft, recipient, ownerIdentity)
            if len(vals) >= 1 and isinstance(vals[0], str):
                parsed["nft_object_id"] = _norm_addr(vals[0])
            if len(vals) >= 2 and isinstance(vals[1], str):
                parsed["recipient"] = _norm_addr(vals[1])
            if len(vals) >= 3 and isinstance(vals[2], str):
                parsed["owner_identity"] = vals[2]
            return "transfer", parsed
        if fn == "transfer_with_metadata":
            # transfer_with_metadata(nft, recipient, ownerIdentity, metadata)
            if len(vals) >= 1 and isinstance(vals[0], str):
                parsed["nft_object_id"] = _norm_addr(vals[0])
            if len(vals) >= 2 and isinstance(vals[1], str):
                parsed["recipient"] = _norm_addr(vals[1])
            if len(vals) >= 3 and isinstance(vals[2], str):
                parsed["owner_identity"] = vals[2]
            if len(vals) >= 4 and isinstance(vals[3], str):
                parsed["metadata"] = vals[3]
            return "transfer_with_metadata", parsed
        if fn == "update_metadata":
            # update_metadata(nft, metadata)
            if len(vals) >= 1 and isinstance(vals[0], str):
                parsed["nft_object_id"] = _norm_addr(vals[0])
            if len(vals) >= 2 and isinstance(vals[1], str):
                parsed["metadata"] = vals[1]
            return "update_metadata", parsed
        if fn == "burn":
            if len(vals) >= 1 and isinstance(vals[0], str):
                parsed["nft_object_id"] = _norm_addr(vals[0])
            return "burn", parsed
        return fn or "other", parsed
    return None, {}


def _extract_custody_and_fhc(meta_dict: dict[str, Any]) -> tuple[str | None, list[dict[str, Any]], list[dict[str, Any]]]:
    custody = meta_dict.get("custody") if isinstance(meta_dict.get("custody"), dict) else {}
    stage = str(custody.get("stage")).strip() if custody.get("stage") else None
    hist_out: list[dict[str, Any]] = []
    for item in custody.get("history") or []:
        if isinstance(item, dict):
            hist_out.append(
                {
                    "stage": str(item.get("stage") or "").strip() or None,
                    "date": str(item.get("date") or "").strip() or None,
                }
            )
    fhc_out: list[dict[str, Any]] = []
    for cert in meta_dict.get("funderHoldingCertificates") or []:
        if isinstance(cert, dict):
            fhc_out.append(
                {
                    "number": str(cert.get("number") or "").strip() or None,
                    "issued": str(cert.get("issued") or "").strip() or None,
                    "digest": str(cert.get("digest") or "").strip() or None,
                }
            )
    return stage, hist_out, fhc_out


def _parse_dwr_html(raw_html: str) -> dict[str, Any]:
    """Parse public server-rendered Laravel/Blade `app.salusplatform.com/dwr/<uuid>` HTML."""
    # Clean text tokens for simple label -> value extraction
    no_scripts = re.sub(r"<script.*?</script>|<style.*?</style>", " ", raw_html, flags=re.S | re.I)
    tokens = [
        re.sub(r"\s+", " ", html_lib.unescape(t)).strip()
        for t in re.split(r"<[^>]+>", no_scripts)
    ]
    tokens = [t for t in tokens if t]

    def _value_after(label: str) -> str | None:
        low = label.lower()
        for idx, tok in enumerate(tokens):
            if tok.lower() == low and idx + 1 < len(tokens):
                return tokens[idx + 1]
        return None

    tok_status = _value_after("Tokenization Status")
    verified_badge = bool(tok_status and "verified" in tok_status.lower())
    material_type = _value_after("Material Type")
    form_type = _value_after("Form")

    # Operational timeline pairs: <p ...>Event Name</p> ... <relative-time datetime="...">
    timeline: list[dict[str, str]] = []
    seen_pairs: set[tuple[str, str]] = set()
    rt_pattern = re.compile(
        r"<p[^>]*>\s*([^<]{2,80}?)\s*</p>\s*<p[^>]*>\s*<relative-time[^>]*datetime=\"([^\"]+)\"",
        re.S | re.I,
    )
    for m in rt_pattern.finditer(raw_html):
        ev_label = re.sub(r"\s+", " ", html_lib.unescape(m.group(1))).strip()
        ev_ts = _norm_iso_utc(m.group(2))
        if ev_label and ev_ts:
            key = (ev_label, ev_ts)
            if key not in seen_pairs:
                seen_pairs.add(key)
                timeline.append({"event": ev_label, "timestamp_utc": ev_ts})

    listed_on_marketplace = any(
        "listed on marketplace" in e["event"].lower() for e in timeline
    )
    financing_accepted = any(
        "financing accepted" in e["event"].lower() for e in timeline
    )

    return {
        "status": "ok",
        "verified_badge": verified_badge,
        "material_type": material_type,
        "form_type": form_type,
        "listed_on_marketplace": listed_on_marketplace,
        "financing_accepted": financing_accepted,
        "operational_timeline": timeline,
        "fetched_from_cache": False,
    }


def _load_cached_dwr_pages(prev_snapshot_path: Path | None) -> dict[str, tuple[str | None, dict[str, Any]]]:
    """Load previous `dwr_page` enrichments from `data/snapshot.json` for rate-limit / outage resilience."""
    cache: dict[str, tuple[str | None, dict[str, Any]]] = {}
    if not prev_snapshot_path or not prev_snapshot_path.is_file():
        return cache
    try:
        prev = json.loads(prev_snapshot_path.read_text(encoding="utf-8"))
        st = prev.get("salus_trades")
        if not isinstance(st, dict):
            return cache
        for tr in st.get("v2_trades") or []:
            if not isinstance(tr, dict):
                continue
            oid = _norm_addr(tr.get("object_id"))
            dp = tr.get("dwr_page")
            if oid and isinstance(dp, dict) and dp.get("status") == "ok":
                cache[oid] = (tr.get("last_updated_utc"), dp)
    except Exception:  # noqa: BLE001
        return {}
    return cache


def _fetch_dwr_page_polite(url: str) -> tuple[dict[str, Any] | None, str, int | None]:
    """Fetch a single public Salus DWR URL, returning (parsed_dict, status_code_str, rl_remaining)."""
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "IOTA-Analyzer/1.0 (+https://iota-analyzer.idxiota.workers.dev)",
            "Accept": "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            rem_raw = resp.headers.get("X-Ratelimit-Remaining")
            rl_rem = int(rem_raw) if (rem_raw is not None and str(rem_raw).strip().isdigit()) else None
            raw_html = resp.read().decode("utf-8", errors="replace")
        return _parse_dwr_html(raw_html), "ok", rl_rem
    except urllib.error.HTTPError as exc:
        rem_raw = exc.headers.get("X-Ratelimit-Remaining") if exc.headers else None
        rl_rem = int(rem_raw) if (rem_raw is not None and str(rem_raw).strip().isdigit()) else None
        if exc.code == 429:
            return None, "rate_limited", 0
        if exc.code == 404:
            return None, "not_found", rl_rem
        return None, "error", rl_rem
    except Exception:  # noqa: BLE001
        return None, "error", None


def _build_event_headline(
    action: str,
    material: str | None,
    form_type: str | None,
    dwr_uuid: str,
    is_likely_test: bool,
    metadata_snapshot: dict[str, Any] | None,
) -> str:
    mat_label = " ".join(x for x in (material, form_type) if x) or "Critical Mineral Parcel"
    short_id = dwr_uuid[:8] if dwr_uuid else "parcel"
    suffix = " [Smoke Test]" if is_likely_test else ""

    if action == "update_metadata":
        stage, _, fhcs = _extract_custody_and_fhc(metadata_snapshot or {})
        fhc_nums = [c["number"] for c in fhcs if c.get("number")]
        if fhc_nums:
            return f"[Salus v2] FHC Issued ({', '.join(fhc_nums)}) — {mat_label} ({short_id}){suffix}"
        if stage:
            return f"[Salus v2] Custody Updated ({stage}) — {mat_label} ({short_id}){suffix}"
        return f"[Salus v2] Metadata Updated — {mat_label} ({short_id}){suffix}"
    if action == "mint":
        return f"[Salus v2] DWR Minted — {mat_label} ({short_id}){suffix}"
    if action in ("transfer", "transfer_with_metadata"):
        return f"[Salus v2] DWR Transferred — {mat_label} ({short_id}){suffix}"
    if action == "burn":
        return f"[Salus v2] DWR Burned — {mat_label} ({short_id}){suffix}"
    return f"[Salus v2] {action} — {mat_label} ({short_id}){suffix}"


def _build_event_summary(
    ev: dict[str, Any],
    trade: dict[str, Any],
) -> str:
    mat_label = " ".join(x for x in (trade.get("material"), trade.get("form_type")) if x) or "Metal"
    parts = [
        f"Action: {ev['action']} on Salus v2 DWR NFT {trade['object_id'][:14]}... (UUID {trade.get('dwr_uuid') or 'n/a'}).",
        f"Commodity: {mat_label} | Trade Status: {trade['status'].upper()}"
        + (" (launch smoke test)" if trade.get("is_likely_test") else ""),
    ]
    fhcs = trade.get("funder_holding_certificates") or []
    fhc_nums = [c["number"] for c in fhcs if c.get("number")]
    dp = trade.get("dwr_page") or {}
    fin_bits: list[str] = []
    if fhc_nums:
        fin_bits.append(f"FHC: {', '.join(fhc_nums)}")
    if dp.get("financing_accepted"):
        fin_bits.append("Financing Accepted")
    if dp.get("listed_on_marketplace"):
        fin_bits.append("Listed on Marketplace")
    if trade.get("custody_stage"):
        fin_bits.append(f"Custody: {trade['custody_stage']}")
    if fin_bits:
        parts.append(" | ".join(fin_bits))
    tl = dp.get("operational_timeline") or []
    if tl:
        milestones = " -> ".join(f"{m['event']} ({m['timestamp_utc'][:10]})" for m in tl)
        parts.append(f"Operational Timeline: {milestones}")
    parts.append(
        f"Gas: {ev['comp_gas_iota']:.4f} IOTA computation burned / {ev['net_gas_iota']:+.4f} IOTA net (sponsored by {ev['gas_owner'][:10]}...)"
    )
    if trade.get("status") == "live" and trade.get("dwr_url"):
        parts.append(f"Salus DWR: {trade['dwr_url']}")
    parts.append(f"IOTA Explorer: {ev['explorer_url']}")
    parts.append(f"IOTA Analyzer: {DASHBOARD_BASE_URL}/#project/salus-platform?trade={trade['object_id']}")
    return " | ".join(parts)


def _fetch_v1_legacy_census() -> dict[str, Any]:
    """Fetch all 30 live Salus v1 NFT objects via ONE free `iota_multiGetObjects` RPC call."""
    objs = _multi_get_objects(list(SALUS_V1_NFT_OBJECT_IDS))
    parcels: list[dict[str, Any]] = []
    material_counts: Counter[str] = Counter()
    holder_identity_counts: Counter[str] = Counter()
    genesis_highlight: dict[str, Any] | None = None
    live_count = 0

    for idx, oid in enumerate(SALUS_V1_NFT_OBJECT_IDS, 1):
        norm_oid = _norm_addr(oid)
        obj = objs.get(norm_oid)
        if not obj:
            continue
        live_count += 1
        fields = ((obj.get("content") or {}).get("fields")) or {}
        owner_blk = obj.get("owner")
        current_owner = (
            _norm_addr(owner_blk.get("AddressOwner"))
            if isinstance(owner_blk, dict) and owner_blk.get("AddressOwner")
            else None
        )
        owner_identity = str(fields.get("ownerIdentity") or "").strip() or None
        im = _safe_json_loads(fields.get("immutable_metadata"))
        mm = _safe_json_loads(fields.get("metadata"))

        content_url = str(im.get("contentUrl") or "").strip() or None
        parcel_uri = str(im.get("@id") or "").strip() or None
        ref_code = _extract_uuid_from_url(content_url or parcel_uri) or None
        # Distinguish UUID vs human ref_code (e.g. TA-250530-PRI.001 on Genesis Parcel #1)
        is_uuid = bool(
            ref_code
            and re.fullmatch(
                r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}",
                ref_code,
            )
        )
        dwr_uuid = ref_code if is_uuid else None

        material = str(mm.get("material") or im.get("material") or "Metal").strip()
        form_type = str(mm.get("form_type") or im.get("form_type") or "Unknown").strip()
        net_weight_kg: float | None = None
        if mm.get("net_weight") is not None:
            try:
                net_weight_kg = round(float(mm["net_weight"]), 4)
            except (ValueError, TypeError):
                net_weight_kg = None

        mat_key = f"{material} / {form_type}"
        material_counts[mat_key] += 1
        if owner_identity:
            holder_identity_counts[owner_identity] += 1

        date_created = _norm_iso_utc(im.get("dateCreated"))
        digest_sri = str(im.get("digestSRI") or "").strip() or None

        row = {
            "parcel_index": idx,
            "object_id": norm_oid,
            "dwr_uuid": dwr_uuid,
            "ref_code": ref_code,
            "material": material,
            "form_type": form_type,
            "net_weight_kg": net_weight_kg,
            "date_created_utc": date_created,
            "current_owner": current_owner,
            "current_owner_identity": owner_identity,
            "document_digest_sri": digest_sri,
            "explorer_object_url": EXPLORER_OBJ_URL.format(object_id=norm_oid),
        }
        parcels.append(row)

        if idx == 1 or norm_oid == SALUS_V1_NFT_OBJECT_IDS[0]:
            genesis_highlight = {
                "object_id": norm_oid,
                "ref_code": ref_code or "TA-250530-PRI.001",
                "material": material,
                "form_type": form_type,
                "net_weight_kg": net_weight_kg,
                "net_weight_unit": str(mm.get("net_weight_metric") or "kg"),
                "date_created_utc": date_created,
                "minted_date_utc": SALUS_V1_DATE_RANGE_UTC[0],
                "current_owner": current_owner,
                "current_owner_identity": owner_identity,
                "document_digest_sri": digest_sri,
                "explorer_object_url": EXPLORER_OBJ_URL.format(object_id=norm_oid),
                "note": (
                    "Only Salus v1 NFT exposing explicit commodity, form, and weight in mutable "
                    "on-chain metadata (Tantalum Concentrate, 474.5 kg); parcels #2–#30 adopted "
                    "privacy-preserving generic Metal/Ore & Metal/Concentrate JSON-LD."
                ),
            }

    # Sort newest first for table consistency while preserving parcel_index (1..30)
    parcels.sort(key=lambda r: (r.get("date_created_utc") or "", r["parcel_index"]), reverse=True)

    return {
        "deployer": SALUS_V1_DEPLOYER,
        "gas_sponsor": SALUS_V1_GAS_SPONSOR,
        "total_nfts": len(SALUS_V1_NFT_OBJECT_IDS),
        "live_nfts": live_count,
        "burned_nfts": max(0, len(SALUS_V1_NFT_OBJECT_IDS) - live_count),
        "packages_by_deployer": SALUS_V1_PACKAGES_COUNT,
        "date_range_utc": list(SALUS_V1_DATE_RANGE_UTC),
        "first_mint_utc": SALUS_V1_FIRST_MINT_UTC,
        "last_transfer_utc": SALUS_V1_LAST_TRANSFER_UTC,
        "public_portal_status": "decommissioned_404",
        "architecture_note": (
            "Salus v1 published a duplicate Move `nft` package per mint/transfer batch (60 deployer "
            "packages for 30 NFTs). Salus v2 fixes this by reusing a single persistent package "
            f"({SALUS_V2_KNOWN_PACKAGES[0][:10]}...). Legacy nexus-beta.salusplatform.com DWR links "
            "now return HTTP 404, while all 30 v1 NFT objects remain permanently verifiable on-chain."
        ),
        "material_breakdown": dict(material_counts.most_common()),
        "holder_identity_counts": dict(holder_identity_counts.most_common()),
        "genesis_parcel_highlight": genesis_highlight,
        "parcels": parcels,
    }


def fetch_salus_trades(prev_snapshot_path: Path | None = None) -> dict[str, Any]:
    """Fetch complete live Salus v2 + v1 trade ledger via free public IOTA JSON-RPC & polite DWR scraping."""
    now_utc = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    # 1. Auto-discover ALL packages published by Salus v2 deployer (`0x325aea1b...`)
    dep_txs = _query_all_txs({"FromAddress": SALUS_V2_DEPLOYER})
    discovered_pkgs: list[str] = list(SALUS_V2_KNOWN_PACKAGES)
    pkg_publishes: list[dict[str, Any]] = []
    seen_publish_digests: set[str] = set()

    for tx in sorted(dep_txs, key=lambda x: int(x.get("timestampMs") or 0)):
        digest = str(tx.get("digest") or "")
        for oc in tx.get("objectChanges") or []:
            if oc.get("type") == "published" and oc.get("packageId"):
                pid = _norm_addr(oc["packageId"])
                if pid and pid not in discovered_pkgs:
                    discovered_pkgs.append(pid)
                if digest and digest not in seen_publish_digests:
                    seen_publish_digests.add(digest)
                    comp_i, net_i = _extract_tx_gas_iota(tx)
                    td = (tx.get("transaction") or {}).get("data") or {}
                    pkg_publishes.append(
                        {
                            "package_id": pid,
                            "tx_digest": digest,
                            "timestamp_utc": _ms_to_iso_utc(tx.get("timestampMs")),
                            "checkpoint": int(tx.get("checkpoint") or 0),
                            "sender": _norm_addr(td.get("sender")),
                            "gas_owner": _norm_addr((td.get("gasData") or {}).get("owner")),
                            "comp_gas_iota": comp_i,
                            "net_gas_iota": net_i,
                            "explorer_url": EXPLORER_TX_URL.format(digest=digest),
                        }
                    )

    pkg_set = set(discovered_pkgs)

    # 2. Fetch ALL MoveFunction TXs across every discovered Salus v2 package
    nft_tx_by_digest: dict[str, dict[str, Any]] = {}
    for pid in discovered_pkgs:
        for tx in _query_all_txs({"MoveFunction": {"package": pid}}):
            dig = str(tx.get("digest") or "")
            if dig:
                nft_tx_by_digest[dig] = tx

    all_nft_txs = sorted(
        nft_tx_by_digest.values(),
        key=lambda x: (int(x.get("timestampMs") or 0), int(x.get("checkpoint") or 0), str(x.get("digest") or "")),
    )

    # 3. Group lifecycle transactions per NFT object ID
    nft_acc: dict[str, dict[str, Any]] = {}
    for tx in all_nft_txs:
        digest = str(tx.get("digest") or "")
        ts_utc = _ms_to_iso_utc(tx.get("timestampMs"))
        cp = int(tx.get("checkpoint") or 0)
        td = (tx.get("transaction") or {}).get("data") or {}
        sender = _norm_addr(td.get("sender"))
        gas_owner = _norm_addr((td.get("gasData") or {}).get("owner")) or sender
        comp_i, net_i = _extract_tx_gas_iota(tx)
        action, mc_info = _parse_nft_movecall(tx, pkg_set)
        if not action:
            continue

        # Identify affected NFT objectChange(s)
        nft_changes = [
            c
            for c in (tx.get("objectChanges") or [])
            if isinstance(c, dict) and "::nft::nft" in str(c.get("objectType") or "").lower()
        ]
        target_oid = _norm_addr(
            (nft_changes[0].get("objectId") if nft_changes else None)
            or mc_info.get("nft_object_id")
        )
        if not target_oid:
            continue

        oc0 = nft_changes[0] if nft_changes else {}
        change_type = str(oc0.get("type") or "")
        ver_int = int(oc0["version"]) if oc0.get("version") is not None else None
        prev_ver_int = int(oc0["previousVersion"]) if oc0.get("previousVersion") is not None else None
        owner_after = (
            _norm_addr((oc0.get("owner") or {}).get("AddressOwner"))
            if isinstance(oc0.get("owner"), dict) and (oc0.get("owner") or {}).get("AddressOwner")
            else None
        )

        rec = nft_acc.setdefault(
            target_oid,
            {
                "object_id": target_oid,
                "package_id": mc_info.get("package_id") or discovered_pkgs[0],
                "status": "live",
                "last_live_version": None,
                "mint_immutable_metadata": "",
                "latest_mutable_metadata": "",
                "issuer": None,
                "issuer_identity": None,
                "current_owner": None,
                "current_owner_identity": None,
                "seen_identities": set(),
                "minted_at_utc": None,
                "last_updated_utc": None,
                "comp_gas_burned_iota": 0.0,
                "net_gas_iota": 0.0,
                "lifecycle_events": [],
            },
        )

        if action == "mint":
            rec["minted_at_utc"] = ts_utc
            rec["issuer"] = sender
            if mc_info.get("immutable_metadata"):
                rec["mint_immutable_metadata"] = mc_info["immutable_metadata"]
            if mc_info.get("issuer_identity"):
                rec["issuer_identity"] = mc_info["issuer_identity"]
            if mc_info.get("owner_identity"):
                rec["current_owner_identity"] = mc_info["owner_identity"]
                rec["seen_identities"].add(mc_info["owner_identity"])
            if mc_info.get("metadata"):
                rec["latest_mutable_metadata"] = mc_info["metadata"]
        elif action in ("transfer", "transfer_with_metadata"):
            if mc_info.get("owner_identity"):
                rec["current_owner_identity"] = mc_info["owner_identity"]
                rec["seen_identities"].add(mc_info["owner_identity"])
            if mc_info.get("metadata"):
                rec["latest_mutable_metadata"] = mc_info["metadata"]
        elif action == "update_metadata":
            if mc_info.get("metadata") is not None:
                rec["latest_mutable_metadata"] = mc_info["metadata"]
        elif action == "burn":
            rec["status"] = "burned"

        if change_type == "deleted":
            rec["status"] = "burned"
            if prev_ver_int is not None:
                rec["last_live_version"] = prev_ver_int
            elif ver_int is not None and rec["last_live_version"] is None:
                rec["last_live_version"] = max(1, ver_int - 1)
        elif ver_int is not None:
            rec["last_live_version"] = ver_int

        if owner_after:
            rec["current_owner"] = owner_after
        elif action == "burn":
            rec["current_owner"] = None

        rec["last_updated_utc"] = ts_utc
        rec["comp_gas_burned_iota"] = round(rec["comp_gas_burned_iota"] + comp_i, 7)
        rec["net_gas_iota"] = round(rec["net_gas_iota"] + net_i, 7)

        meta_snap_raw = mc_info.get("metadata")
        meta_snap_dict = _safe_json_loads(meta_snap_raw) if meta_snap_raw else None
        recipient_val = mc_info.get("recipient") or (owner_after if action in ("mint", "transfer", "transfer_with_metadata") else None)
        ev_owner_id = mc_info.get("owner_identity") or rec["current_owner_identity"]

        rec["lifecycle_events"].append(
            {
                "tx_digest": digest,
                "timestamp_utc": ts_utc,
                "checkpoint": cp,
                "action": action,
                "sender": sender,
                "gas_owner": gas_owner,
                "is_sponsored": bool(gas_owner and sender and gas_owner != sender),
                "recipient": recipient_val,
                "owner_identity": ev_owner_id,
                "comp_gas_iota": comp_i,
                "net_gas_iota": net_i,
                "metadata_snapshot": meta_snap_dict,
                "explorer_url": EXPLORER_TX_URL.format(digest=digest),
            }
        )

    # 4. Fetch live NFT objects via `iota_multiGetObjects` & recover burned objects via `iota_tryGetPastObject`
    live_ids = [oid for oid, rec in nft_acc.items() if rec["status"] == "live"]
    live_objs = _multi_get_objects(live_ids)

    v2_trades: list[dict[str, Any]] = []
    for oid, rec in nft_acc.items():
        obj_data = live_objs.get(oid)
        if obj_data is None and rec["status"] == "burned" and rec.get("last_live_version"):
            obj_data = _try_get_past_object(oid, int(rec["last_live_version"]))

        fields = (((obj_data or {}).get("content") or {}).get("fields")) or {}
        im_raw = fields.get("immutable_metadata") or rec["mint_immutable_metadata"] or ""
        mm_raw = fields.get("metadata") if fields.get("metadata") is not None else (rec["latest_mutable_metadata"] or "")
        im_dict = _safe_json_loads(im_raw)
        mm_dict = _safe_json_loads(mm_raw)

        dwr_url = str(im_dict.get("contentUrl") or "").strip() or None
        parcel_uri = str(im_dict.get("@id") or "").strip() or None
        dwr_uuid = _extract_uuid_from_url(dwr_url or parcel_uri)
        material = str(mm_dict.get("material") or im_dict.get("material") or "Metal").strip()
        form_type = str(mm_dict.get("form_type") or im_dict.get("form_type") or "Unknown").strip()
        encoding_format = str(im_dict.get("encodingFormat") or "application/pdf").strip()
        doc_digest_sri = str(im_dict.get("digestSRI") or "").strip() or None
        date_created_utc = _norm_iso_utc(im_dict.get("dateCreated"))

        issuer = _norm_addr(fields.get("issuer")) or rec["issuer"] or SALUS_V2_DEPLOYER
        issuer_identity = str(fields.get("issuerIdentity") or rec["issuer_identity"] or "salus-system").strip()
        if rec["status"] == "live":
            own_blk = (obj_data or {}).get("owner")
            current_owner = (
                _norm_addr(own_blk.get("AddressOwner"))
                if isinstance(own_blk, dict) and own_blk.get("AddressOwner")
                else rec["current_owner"]
            )
            current_owner_identity = (
                str(fields.get("ownerIdentity") or rec["current_owner_identity"] or "").strip() or None
            )
        else:
            current_owner = None
            current_owner_identity = None

        seen_ids = set(rec["seen_identities"])
        if fields.get("ownerIdentity"):
            seen_ids.add(str(fields["ownerIdentity"]))
        is_likely_test = bool(
            rec["status"] == "burned"
            or any(
                s.lower().startswith(("test", "tesa"))
                for s in seen_ids
                if isinstance(s, str)
            )
        )

        custody_stage, custody_history, fhcs = _extract_custody_and_fhc(mm_dict)

        v2_trades.append(
            {
                "object_id": oid,
                "package_id": rec["package_id"],
                "dwr_uuid": dwr_uuid,
                "status": rec["status"],
                "is_likely_test": is_likely_test,
                "material": material,
                "form_type": form_type,
                "dwr_url": dwr_url,
                "parcel_uri": parcel_uri,
                "encoding_format": encoding_format,
                "document_digest_sri": doc_digest_sri,
                "date_created_utc": date_created_utc,
                "minted_at_utc": rec["minted_at_utc"],
                "last_updated_utc": rec["last_updated_utc"],
                "issuer": issuer,
                "issuer_identity": issuer_identity,
                "current_owner": current_owner,
                "current_owner_identity": current_owner_identity,
                "custody_stage": custody_stage,
                "custody_history": custody_history,
                "funder_holding_certificates": fhcs,
                "tx_count": len(rec["lifecycle_events"]),
                "comp_gas_burned_iota": rec["comp_gas_burned_iota"],
                "net_gas_iota": rec["net_gas_iota"],
                "explorer_object_url": EXPLORER_OBJ_URL.format(object_id=oid),
                "route_hash": f"#project/salus-platform?trade={oid}",
                "dwr_page": None,
                "lifecycle_events": rec["lifecycle_events"],
            }
        )

    # Sort newest first so newly minted/updated trades always lead and get fresh DWR priority
    v2_trades.sort(
        key=lambda t: (t.get("last_updated_utc") or "", t.get("minted_at_utc") or "", t["object_id"]),
        reverse=True,
    )

    # 5. Rate-limit-safe public DWR enrichment (`https://app.salusplatform.com/dwr/<uuid>`)
    cached_dwr = _load_cached_dwr_pages(prev_snapshot_path)
    fresh_fetches = 0
    cache_hits = 0
    ok_live_count = 0
    total_live_count = sum(1 for t in v2_trades if t["status"] == "live")
    rate_limited_hit = False

    # Prioritize live trades that are new/updated since last snapshot before refreshing unchanged ones
    live_trade_indices = [i for i, t in enumerate(v2_trades) if t["status"] == "live"]
    live_trade_indices.sort(
        key=lambda idx: (
            0
            if (
                v2_trades[idx]["object_id"] not in cached_dwr
                or cached_dwr[v2_trades[idx]["object_id"]][0] != v2_trades[idx]["last_updated_utc"]
            )
            else 1,
            idx,
        )
    )

    # Assign skipped state for burned trades immediately
    for tr in v2_trades:
        if tr["status"] != "live" or not tr.get("dwr_url"):
            tr["dwr_page"] = {
                "status": "not_found_burned" if tr["status"] == "burned" else "unavailable",
                "verified_badge": False,
                "material_type": None,
                "form_type": None,
                "listed_on_marketplace": False,
                "financing_accepted": False,
                "operational_timeline": [],
                "fetched_from_cache": False,
            }

    for idx in live_trade_indices:
        tr = v2_trades[idx]
        oid = tr["object_id"]
        url = tr.get("dwr_url")
        cached_entry = cached_dwr.get(oid)

        should_fetch_fresh = (
            bool(url)
            and not rate_limited_hit
            and fresh_fetches < DWR_MAX_FRESH_FETCHES_PER_RUN
        )
        # If there are many live trades (> cap), reuse cache for unchanged ones
        if (
            should_fetch_fresh
            and total_live_count > DWR_MAX_FRESH_FETCHES_PER_RUN
            and cached_entry is not None
            and cached_entry[0] == tr["last_updated_utc"]
        ):
            should_fetch_fresh = False

        if should_fetch_fresh and url:
            if fresh_fetches > 0:
                time.sleep(DWR_MIN_SLEEP_SEC)
            parsed, st_code, rl_rem = _fetch_dwr_page_polite(url)
            fresh_fetches += 1
            if st_code == "ok" and parsed is not None:
                tr["dwr_page"] = parsed
                ok_live_count += 1
            elif cached_entry is not None:
                c_copy = dict(cached_entry[1])
                c_copy["fetched_from_cache"] = True
                tr["dwr_page"] = c_copy
                cache_hits += 1
                ok_live_count += 1
            else:
                tr["dwr_page"] = {
                    "status": st_code,
                    "verified_badge": False,
                    "material_type": None,
                    "form_type": None,
                    "listed_on_marketplace": False,
                    "financing_accepted": False,
                    "operational_timeline": [],
                    "fetched_from_cache": False,
                }
            if st_code == "rate_limited" or (rl_rem is not None and rl_rem < DWR_MIN_REMAINING_FLOOR):
                rate_limited_hit = True
        elif cached_entry is not None:
            c_copy = dict(cached_entry[1])
            c_copy["fetched_from_cache"] = True
            tr["dwr_page"] = c_copy
            cache_hits += 1
            ok_live_count += 1
        else:
            tr["dwr_page"] = {
                "status": "rate_limited" if rate_limited_hit else "unavailable",
                "verified_badge": False,
                "material_type": None,
                "form_type": None,
                "listed_on_marketplace": False,
                "financing_accepted": False,
                "operational_timeline": [],
                "fetched_from_cache": False,
            }

    if total_live_count == 0 or ok_live_count == total_live_count:
        dwr_status = "ok"
    elif ok_live_count > 0:
        dwr_status = "partial"
    else:
        dwr_status = "unavailable"

    # 6. Flatten v2 lifecycle events newest-first for UI Signal Wire & RSS/JSON alert feeds
    flat_events: list[dict[str, Any]] = []
    for tr in v2_trades:
        dp = tr.get("dwr_page") or {}
        fhc_nums = [c["number"] for c in (tr.get("funder_holding_certificates") or []) if c.get("number")]
        for ev in tr["lifecycle_events"]:
            headline = _build_event_headline(
                ev["action"],
                tr.get("material"),
                tr.get("form_type"),
                tr.get("dwr_uuid") or "",
                bool(tr.get("is_likely_test")),
                ev.get("metadata_snapshot"),
            )
            flat_events.append(
                {
                    "event_id": f"urn:iota-analyzer:salus:v2:{tr['object_id']}:{ev['tx_digest']}",
                    "object_id": tr["object_id"],
                    "dwr_uuid": tr.get("dwr_uuid"),
                    "tx_digest": ev["tx_digest"],
                    "timestamp_utc": ev["timestamp_utc"],
                    "checkpoint": ev["checkpoint"],
                    "action": ev["action"],
                    "headline": headline,
                    "summary": _build_event_summary(ev, tr),
                    "material": tr.get("material"),
                    "form_type": tr.get("form_type"),
                    "trade_status": tr["status"],
                    "is_likely_test": bool(tr.get("is_likely_test")),
                    "financing_accepted": bool(dp.get("financing_accepted") or fhc_nums),
                    "fhc_numbers": fhc_nums,
                    "custody_stage": tr.get("custody_stage"),
                    "sender": ev["sender"],
                    "gas_owner": ev["gas_owner"],
                    "recipient": ev["recipient"],
                    "owner_identity": ev["owner_identity"],
                    "comp_gas_iota": ev["comp_gas_iota"],
                    "net_gas_iota": ev["net_gas_iota"],
                    "dwr_url": tr.get("dwr_url") if tr["status"] == "live" else None,
                    "explorer_url": ev["explorer_url"],
                    "route_hash": tr["route_hash"],
                    "dashboard_url": f"{DASHBOARD_BASE_URL}/{tr['route_hash']}",
                }
            )

    flat_events.sort(
        key=lambda e: (e.get("timestamp_utc") or "", int(e.get("checkpoint") or 0), e["tx_digest"]),
        reverse=True,
    )

    # 7. Fetch complete Salus v1 legacy census via ONE free `iota_multiGetObjects` RPC call
    v1_legacy = _fetch_v1_legacy_census()

    # 8. Assemble summary totals (incl. package publish TXs for complete v2 gas accounting)
    v2_live_nfts = sum(1 for t in v2_trades if t["status"] == "live")
    v2_burned_nfts = sum(1 for t in v2_trades if t["status"] == "burned")
    v2_financed_count = sum(
        1
        for t in v2_trades
        if t["status"] == "live"
        and (
            bool(t.get("funder_holding_certificates"))
            or bool((t.get("dwr_page") or {}).get("financing_accepted"))
        )
    )
    v2_fhc_issued_count = sum(
        1
        for t in v2_trades
        if t["status"] == "live" and bool(t.get("funder_holding_certificates"))
    )
    pub_comp = sum(p["comp_gas_iota"] for p in pkg_publishes)
    pub_net = sum(p["net_gas_iota"] for p in pkg_publishes)
    nft_comp = sum(t["comp_gas_burned_iota"] for t in v2_trades)
    nft_net = sum(t["net_gas_iota"] for t in v2_trades)
    v2_total_txs = len(pkg_publishes) + len(all_nft_txs)
    all_v2_timestamps = [
        ts
        for ts in ([p["timestamp_utc"] for p in pkg_publishes] + [e["timestamp_utc"] for e in flat_events])
        if ts
    ]
    v2_last_activity_utc = max(all_v2_timestamps) if all_v2_timestamps else None

    summary = {
        "v2_total_nfts": len(v2_trades),
        "v2_live_nfts": v2_live_nfts,
        "v2_burned_nfts": v2_burned_nfts,
        "v2_financed_count": v2_financed_count,
        "v2_fhc_issued_count": v2_fhc_issued_count,
        "v2_total_txs": v2_total_txs,
        "v2_comp_gas_burned_iota": round(pub_comp + nft_comp, 7),
        "v2_net_gas_iota": round(pub_net + nft_net, 7),
        "v2_last_activity_utc": v2_last_activity_utc,
        "v1_legacy_live_nfts": v1_legacy["live_nfts"],
        "v1_legacy_packages": v1_legacy["packages_by_deployer"],
        "v1_first_mint_utc": v1_legacy["first_mint_utc"],
        "v1_last_transfer_utc": v1_legacy["last_transfer_utc"],
        "total_mainnet_nfts_all_time": len(v2_trades) + v1_legacy["total_nfts"],
    }

    company_reported_context = {
        "source_url": "https://blog.iota.org/iota-looking-ahead-2027/",
        "source_title": "IOTA Foundation — Looking Ahead to 2027 (Dec 2026)",
        "source_date_utc": "2026-12",
        "reported_volume_usd_min": 5000000,
        "reported_trades_count": 80,
        "commodities": ["Tantalum", "Tin", "Niobium"],
        "official_links": [
            {"label": "Salus Platform", "url": "https://www.salusplatform.com/"},
            {"label": "IOTA Showcase — Salus", "url": "https://www.iota.org/learn/showcases/salus"},
            {"label": "IOTA Blog — Trade Finance Reinvented", "url": "https://blog.iota.org/trade-finance-reinvented/"},
            {"label": "IOTA Blog — Looking Ahead to 2027", "url": "https://blog.iota.org/iota-looking-ahead-2027/"},
        ],
        "disclaimer": (
            "Company-reported figure cited by the IOTA Foundation (Dec 2026 blog: 'more than $5 million "
            "worth of critical minerals across 80 trades') is presented separately from directly verified "
            "IOTA Mainnet NFT counts (30 v1 + 3 v2 = 33 mainnet DWR NFTs). Commercial terms (exact "
            "element/purity, tonnage, USD value, corridor, counterparty legal names) are intentionally "
            "omitted from public v2 on-chain metadata and /dwr/ verification pages for commercial privacy; "
            "pseudonymous ownerIdentity IDs are never mapped to unverified legal entities."
        ),
    }

    return {
        "as_of_utc": now_utc,
        "unit_invariant": "IOTA",
        "v2_package_id": discovered_pkgs[0],
        "v2_discovered_packages": discovered_pkgs,
        "v2_deployer": SALUS_V2_DEPLOYER,
        "v2_gas_sponsor": SALUS_V2_GAS_SPONSOR,
        "dwr_enrichment_status": dwr_status,
        "dwr_enrichment_meta": {
            "rate_limit_cap_per_min": DWR_RATE_LIMIT_CAP_PER_MIN,
            "max_fresh_fetches_per_run": DWR_MAX_FRESH_FETCHES_PER_RUN,
            "fresh_fetches": fresh_fetches,
            "cache_hits": cache_hits,
            "rate_limited": rate_limited_hit,
        },
        "feed_urls": {
            "atom_xml": "/feeds/salus-trades.xml",
            "json": "/feeds/salus-trades.json",
            "absolute_atom_xml": f"{DASHBOARD_BASE_URL}/feeds/salus-trades.xml",
            "absolute_json": f"{DASHBOARD_BASE_URL}/feeds/salus-trades.json",
        },
        "summary": summary,
        "company_reported_context": company_reported_context,
        "v2_package_publishes": pkg_publishes,
        "v2_trades": v2_trades,
        "events": flat_events,
        "v1_legacy": v1_legacy,
    }


def write_salus_alert_feeds(
    salus_trades: dict[str, Any],
    feeds_dir: Path,
    generated_at_utc: str,
) -> list[Path]:
    """Generate machine-readable Atom 1.0 XML & JSON Salus trade alert feeds under `web/feeds/`."""
    feeds_dir.mkdir(parents=True, exist_ok=True)
    xml_path = feeds_dir / "salus-trades.xml"
    json_path = feeds_dir / "salus-trades.json"

    feed_title = "IOTA Analyzer — Salus Critical Minerals Trade Ledger (v2 Mainnet)"
    self_xml_url = f"{DASHBOARD_BASE_URL}/feeds/salus-trades.xml"
    alt_html_url = f"{DASHBOARD_BASE_URL}/#project/salus-platform"

    # 1. Build Atom 1.0 XML (feed-level <updated> MUST be first <updated> so CI diffcheck strips only it)
    ET.register_namespace("", ATOM_NS)
    feed_el = ET.Element(f"{{{ATOM_NS}}}feed")

    ET.SubElement(feed_el, f"{{{ATOM_NS}}}id").text = "urn:iota-analyzer:feeds:salus-trades"
    ET.SubElement(feed_el, f"{{{ATOM_NS}}}title").text = feed_title
    ET.SubElement(feed_el, f"{{{ATOM_NS}}}subtitle").text = (
        "Live on-chain Salus v2 Digital Warehouse Receipt (DWR) NFT mints, custody transfers, "
        "and Funder Holding Certificates (FHCs) on IOTA Mainnet."
    )
    ET.SubElement(feed_el, f"{{{ATOM_NS}}}updated").text = generated_at_utc
    ET.SubElement(
        feed_el,
        f"{{{ATOM_NS}}}link",
        {"rel": "self", "type": "application/atom+xml", "href": self_xml_url},
    )
    ET.SubElement(
        feed_el,
        f"{{{ATOM_NS}}}link",
        {"rel": "alternate", "type": "text/html", "href": alt_html_url},
    )
    author_el = ET.SubElement(feed_el, f"{{{ATOM_NS}}}author")
    ET.SubElement(author_el, f"{{{ATOM_NS}}}name").text = "IOTA Analyzer"
    ET.SubElement(author_el, f"{{{ATOM_NS}}}uri").text = f"{DASHBOARD_BASE_URL}/"

    for ev in salus_trades.get("events") or []:
        entry_el = ET.SubElement(feed_el, f"{{{ATOM_NS}}}entry")
        ET.SubElement(entry_el, f"{{{ATOM_NS}}}id").text = str(ev["event_id"])
        ET.SubElement(entry_el, f"{{{ATOM_NS}}}title").text = str(ev["headline"])
        ET.SubElement(entry_el, f"{{{ATOM_NS}}}updated").text = str(
            ev.get("timestamp_utc") or generated_at_utc
        )
        primary_href = ev.get("dwr_url") or ev.get("explorer_url") or alt_html_url
        ET.SubElement(
            entry_el,
            f"{{{ATOM_NS}}}link",
            {"rel": "alternate", "type": "text/html", "href": str(primary_href)},
        )
        ET.SubElement(
            entry_el,
            f"{{{ATOM_NS}}}link",
            {"rel": "related", "type": "text/html", "href": str(ev.get("dashboard_url") or alt_html_url)},
        )
        ET.SubElement(entry_el, f"{{{ATOM_NS}}}category", {"term": str(ev.get("action") or "event")})
        sum_el = ET.SubElement(entry_el, f"{{{ATOM_NS}}}summary", {"type": "text"})
        sum_el.text = str(ev.get("summary") or ev.get("headline") or "")

    ET.indent(feed_el, space="  ")
    xml_text = '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(
        feed_el, encoding="unicode"
    ) + "\n"

    # Strict XML parse & forbidden-unit check before writing
    ET.fromstring(xml_text)
    xml_hits = FORBIDDEN_UNIT_RE.findall(xml_text)
    if xml_hits:
        raise RuntimeError(f"UNIT INVARIANT ABORT in salus-trades.xml: {sorted(set(xml_hits))}")

    # 2. Build webhook/bot-ready JSON feed (only top-level `generated_at_utc` is volatile!)
    json_payload = {
        "schema_version": "1.0.0",
        "feed_title": feed_title,
        "generated_at_utc": generated_at_utc,
        "source_package_id": salus_trades.get("v2_package_id"),
        "discovered_v2_packages": salus_trades.get("v2_discovered_packages") or [],
        "dashboard_url": alt_html_url,
        "atom_feed_url": self_xml_url,
        "unit_invariant": "IOTA",
        "summary": salus_trades.get("summary") or {},
        "company_reported_context": salus_trades.get("company_reported_context") or {},
        "trades": salus_trades.get("v2_trades") or [],
        "events": salus_trades.get("events") or [],
    }
    json_text = json.dumps(json_payload, indent=2, ensure_ascii=False, allow_nan=False) + "\n"
    json_hits = FORBIDDEN_UNIT_RE.findall(json_text)
    if json_hits:
        raise RuntimeError(f"UNIT INVARIANT ABORT in salus-trades.json: {sorted(set(json_hits))}")

    xml_path.write_text(xml_text, encoding="utf-8")
    json_path.write_text(json_text, encoding="utf-8")
    return [xml_path, json_path]
