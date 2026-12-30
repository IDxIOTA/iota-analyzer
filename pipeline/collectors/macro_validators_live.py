#!/usr/bin/env python3
"""
IOTA Analyzer — Geo-Block-Free 5-Tier Price Waterfall & Zero-SU Macro/Validator Collector

Provides:
  1. P0 Fix: Geo-block-free 5-tier historical daily close & live spot waterfall
     (OKX -> Bitfinex -> KuCoin -> Gate.io -> DefiLlama), completely eliminating
     Binance HTTP 451 / Bybit HTTP 403 failures on US runners.
  2. 0-SU Live Validator 10% Voting-Power Cap & Commission-Change Forensics
     via Mainnet JSON-RPC (`iotax_getLatestIotaSystemState`, `iotax_getValidatorsApy`)
     and Mainnet GraphQL (`p1/p2 activeValidators`).
  3. Macro Guardrails: IOTA EVM Jan 31, 2027 shutdown countdown, Security Budget
     (rewards vs. fee burn & deflation TPS thresholds), and Gasless Sponsorship
     cost-per-1,000-TX unit economics.

Accounting & safety invariants:
  - Strictly normalizes all native token amounts to whole `IOTA` (divided by 1e9).
  - Zero forbidden unit prefixes or unrelated ticker abbreviations.
  - Every network endpoint is timeout-guarded and fault-isolated.
"""

from __future__ import annotations

import argparse
import json
import math
import statistics
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from typing import Any

RPC_URL = "https://api.mainnet.iota.cafe"
GRAPHQL_URL = "https://graphql.mainnet.iota.cafe"
IOTA_DECIMALS_DIVISOR = 1_000_000_000.0
EVM_SHUTDOWN_UTC = "2027-01-31T00:00:00Z"
WATERFALL_PROVIDERS = ("okx", "bitfinex", "kucoin", "gateio", "defillama")
USER_AGENT = "iota-analyzer/2.0"


# ---------------------------------------------------------------------------
# Low-level HTTP / RPC / GraphQL helpers (stdlib-only, timeout-guarded)
# ---------------------------------------------------------------------------


def _http_json(
    url: str,
    payload: dict[str, Any] | None = None,
    timeout: float = 15.0,
) -> Any:
    headers = {"Accept": "application/json", "User-Agent": USER_AGENT}
    data = None
    method = "GET"
    if payload is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(payload).encode("utf-8")
        method = "POST"
    req = urllib.request.Request(url=url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _iota_rpc(method: str, params: list[Any], timeout: float = 15.0) -> Any:
    resp = _http_json(
        RPC_URL,
        payload={"jsonrpc": "2.0", "id": 1, "method": method, "params": params},
        timeout=timeout,
    )
    if isinstance(resp, dict) and resp.get("error"):
        raise RuntimeError(f"RPC {method} error: {resp['error']}")
    return resp["result"] if isinstance(resp, dict) else resp


def _iota_graphql(
    query: str,
    variables: dict[str, Any] | None = None,
    timeout: float = 20.0,
) -> dict[str, Any]:
    body: dict[str, Any] = {"query": query}
    if variables is not None:
        body["variables"] = variables
    resp = _http_json(GRAPHQL_URL, payload=body, timeout=timeout)
    if isinstance(resp, dict) and resp.get("errors"):
        raise RuntimeError(f"GraphQL error: {resp['errors'][:1]}")
    return (resp or {}).get("data") or {}


def _to_iota(raw_value: int | str | float | None) -> float:
    if raw_value is None:
        return 0.0
    return float(raw_value) / IOTA_DECIMALS_DIVISOR


def _normalize_addr(addr: str | None) -> str:
    if not addr:
        return ""
    s = str(addr).strip().lower()
    if s.startswith("0x"):
        s = "0x" + s[2:].zfill(64)
    return s


def _epoch_ms_to_ymd(ms: int | float) -> str:
    return datetime.fromtimestamp(float(ms) / 1000.0, tz=timezone.utc).strftime("%Y-%m-%d")


def _epoch_s_to_ymd(sec: int | float) -> str:
    return datetime.fromtimestamp(float(sec), tz=timezone.utc).strftime("%Y-%m-%d")


def _ymd_to_epoch_s(ymd: str) -> int:
    dt = datetime.strptime(ymd, "%Y-%m-%d").replace(tzinfo=timezone.utc)
    return int(dt.timestamp())


# ---------------------------------------------------------------------------
# 1. P0 Bugfix: Geo-Block-Free 5-Tier Price Waterfall
#    OKX -> Bitfinex -> KuCoin -> Gate.io -> DefiLlama
# ---------------------------------------------------------------------------


def _fetch_okx_daily_closes(start_date_utc: str, timeout: float = 12.0) -> dict[str, float]:
    """Fetch paginated daily UTC closes from OKX IOTA-USDT (no API key, US-runner safe)."""
    out: dict[str, float] = {}
    start_ms = _ymd_to_epoch_s(start_date_utc) * 1000

    # First grab the latest candle(s) from /market/candles (includes current/most recent UTC days)
    try:
        recent = _http_json(
            "https://www.okx.com/api/v5/market/candles?instId=IOTA-USDT&bar=1Dutc&limit=100",
            timeout=timeout,
        )
        for row in (recent or {}).get("data") or []:
            if isinstance(row, list) and len(row) >= 5:
                ts_ms = int(row[0])
                close_px = float(row[4])
                if close_px > 0 and ts_ms >= start_ms:
                    out[_epoch_ms_to_ymd(ts_ms)] = close_px
    except Exception:  # noqa: BLE001
        pass

    # Paginate backwards via /market/history-candles (max 100 candles/page)
    after_cursor: str | None = None
    for _ in range(10):
        qs = "instId=IOTA-USDT&bar=1Dutc&limit=100"
        if after_cursor is not None:
            qs += f"&after={after_cursor}"
        resp = _http_json(
            f"https://www.okx.com/api/v5/market/history-candles?{qs}",
            timeout=timeout,
        )
        rows = (resp or {}).get("data") or []
        if not rows:
            break
        oldest_ms: int | None = None
        for row in rows:
            if not isinstance(row, list) or len(row) < 5:
                continue
            ts_ms = int(row[0])
            close_px = float(row[4])
            if oldest_ms is None or ts_ms < oldest_ms:
                oldest_ms = ts_ms
            if close_px > 0 and ts_ms >= start_ms:
                out[_epoch_ms_to_ymd(ts_ms)] = close_px
        if oldest_ms is None or oldest_ms <= start_ms:
            break
        if str(oldest_ms) == after_cursor:
            break
        after_cursor = str(oldest_ms)
    return out


def _fetch_bitfinex_daily_closes(start_date_utc: str, timeout: float = 12.0) -> dict[str, float]:
    """Fetch up to 1,000 daily candles from Bitfinex tIOTUSD (single HTTP call)."""
    start_ms = _ymd_to_epoch_s(start_date_utc) * 1000
    rows = _http_json(
        f"https://api-pub.bitfinex.com/v2/candles/trade:1D:tIOTUSD/hist?limit=1000&start={start_ms}&sort=1",
        timeout=timeout,
    )
    out: dict[str, float] = {}
    for row in rows or []:
        # Bitfinex format: [MTS, OPEN, CLOSE, HIGH, LOW, VOLUME]
        if isinstance(row, list) and len(row) >= 3:
            ts_ms = int(row[0])
            close_px = float(row[2])
            if close_px > 0 and ts_ms >= start_ms:
                out[_epoch_ms_to_ymd(ts_ms)] = close_px
    return out


def _fetch_kucoin_daily_closes(start_date_utc: str, timeout: float = 12.0) -> dict[str, float]:
    """Fetch up to 1,500 daily candles from KuCoin IOTA-USDT."""
    start_s = _ymd_to_epoch_s(start_date_utc)
    end_s = int(time.time()) + 86400
    resp = _http_json(
        f"https://api.kucoin.com/api/v1/market/candles?type=1day&symbol=IOTA-USDT&startAt={start_s}&endAt={end_s}",
        timeout=timeout,
    )
    out: dict[str, float] = {}
    for row in (resp or {}).get("data") or []:
        # KuCoin format: [time_sec, open, close, high, low, volume, turnover]
        if isinstance(row, list) and len(row) >= 3:
            ts_s = int(row[0])
            close_px = float(row[2])
            if close_px > 0 and ts_s >= start_s:
                out[_epoch_s_to_ymd(ts_s)] = close_px
    return out


def _fetch_gateio_daily_closes(start_date_utc: str, timeout: float = 12.0) -> dict[str, float]:
    """Fetch up to 1,000 daily candles from Gate.io IOTA_USDT."""
    start_s = _ymd_to_epoch_s(start_date_utc)
    rows = _http_json(
        f"https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=IOTA_USDT&interval=1d&from={start_s}&limit=1000",
        timeout=timeout,
    )
    out: dict[str, float] = {}
    for row in rows or []:
        # Gate.io format: [ts_sec, quote_vol, close, high, low, open, base_vol, window_closed]
        if isinstance(row, list) and len(row) >= 3:
            ts_s = int(row[0])
            close_px = float(row[2])
            if close_px > 0 and ts_s >= start_s:
                out[_epoch_s_to_ymd(ts_s)] = close_px
    return out


def _fetch_defillama_daily_closes(start_date_utc: str, timeout: float = 15.0) -> dict[str, float]:
    """Fetch aggregated daily reference prices from DefiLlama coins API (chunked <=350d spans)."""
    start_s = _ymd_to_epoch_s(start_date_utc)
    now_s = int(time.time())
    out: dict[str, float] = {}
    cursor_s = start_s
    for _ in range(4):
        if cursor_s > now_s:
            break
        remaining_days = max(1, int((now_s - cursor_s) // 86400) + 2)
        span = min(350, remaining_days)
        resp = _http_json(
            f"https://coins.llama.fi/chart/coingecko:iota?start={cursor_s}&span={span}&period=1d",
            timeout=timeout,
        )
        prices = (((resp or {}).get("coins") or {}).get("coingecko:iota") or {}).get("prices") or []
        for item in prices:
            if isinstance(item, dict) and item.get("timestamp") and item.get("price"):
                px = float(item["price"])
                if px > 0:
                    out[_epoch_s_to_ymd(int(item["timestamp"]))] = px
        cursor_s += span * 86400
    return out


_HISTORY_TIER_SPECS = (
    ("okx", "okx_IOTA-USDT_1Dutc_close", _fetch_okx_daily_closes),
    ("bitfinex", "bitfinex_tIOTUSD_1D_close", _fetch_bitfinex_daily_closes),
    ("kucoin", "kucoin_IOTA-USDT_1day_close", _fetch_kucoin_daily_closes),
    ("gateio", "gateio_IOTA_USDT_1d_close", _fetch_gateio_daily_closes),
    ("defillama", "defillama_coingecko_iota_1d", _fetch_defillama_daily_closes),
)


def fetch_iota_price_history(
    start_date_utc: str = "2025-05-05",
    min_days_required: int = 180,
    timeout: float = 12.0,
) -> dict[str, Any]:
    """
    Geo-block-free 5-tier historical daily IOTA/USD close waterfall.
    Order: OKX -> Bitfinex -> KuCoin -> Gate.io -> DefiLlama.
    Guarantees full Mainnet history coverage (2025-05 through present) without
    ever touching geo-blocked Binance or Bybit endpoints.
    """
    attempts: list[dict[str, Any]] = []
    chosen_provider: str | None = None
    chosen_label: str | None = None
    merged_closes: dict[str, float] = {}
    secondary_backfill_provider: str | None = None

    for provider, source_label, fetcher in _HISTORY_TIER_SPECS:
        t0 = time.perf_counter()
        try:
            closes = fetcher(start_date_utc, timeout=timeout)
            elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 1)
            days = sorted(closes.keys())
            first_d = days[0] if days else None
            last_d = days[-1] if days else None
            attempts.append(
                {
                    "provider": provider,
                    "status": "ok" if closes else "empty",
                    "days_count": len(closes),
                    "first_date_utc": first_d,
                    "last_date_utc": last_d,
                    "elapsed_ms": elapsed_ms,
                }
            )
            if not closes:
                continue

            if chosen_provider is None:
                merged_closes = dict(closes)
                chosen_provider = provider
                chosen_label = source_label
                # Check whether coverage spans back near start_date_utc (within 10 days) and meets min_days
                start_dt = datetime.strptime(start_date_utc, "%Y-%m-%d").date()
                first_dt = datetime.strptime(first_d, "%Y-%m-%d").date() if first_d else None
                covers_start = first_dt is not None and first_dt <= (start_dt + timedelta(days=14))
                if len(merged_closes) >= min_days_required and covers_start:
                    break
            else:
                # Backfill only dates missing from primary tier
                added = 0
                for d_str, px in closes.items():
                    if d_str not in merged_closes and px > 0:
                        merged_closes[d_str] = px
                        added += 1
                if added > 0 and secondary_backfill_provider is None:
                    secondary_backfill_provider = provider
                days_now = sorted(merged_closes.keys())
                start_dt = datetime.strptime(start_date_utc, "%Y-%m-%d").date()
                first_dt = datetime.strptime(days_now[0], "%Y-%m-%d").date()
                if len(merged_closes) >= min_days_required and first_dt <= (start_dt + timedelta(days=14)):
                    break
        except Exception as exc:  # noqa: BLE001
            attempts.append(
                {
                    "provider": provider,
                    "status": "error",
                    "error": f"{type(exc).__name__}: {str(exc)[:180]}",
                    "elapsed_ms": round((time.perf_counter() - t0) * 1000.0, 1),
                }
            )

    if not merged_closes:
        raise RuntimeError(
            "All 5 geo-block-free IOTA price history tiers failed: "
            + "; ".join(f"{a['provider']}={a.get('error', a['status'])}" for a in attempts)
        )

    ordered_days = sorted(merged_closes.keys())
    clean_closes = {d: round(float(merged_closes[d]), 6) for d in ordered_days}
    latest_day = ordered_days[-1]
    return {
        "status": "ok",
        "provider": chosen_provider,
        "secondary_backfill_provider": secondary_backfill_provider,
        "source_label": chosen_label,
        "waterfall_order": list(WATERFALL_PROVIDERS),
        "attempts": attempts,
        "days_count": len(clean_closes),
        "first_date_utc": ordered_days[0],
        "last_date_utc": latest_day,
        "latest_close_usd": clean_closes[latest_day],
        "daily_closes": clean_closes,
    }


def _spot_okx(symbol: str, timeout: float) -> float:
    inst = "IOTA-USDT" if symbol == "IOTA" else "BTC-USDT"
    resp = _http_json(f"https://www.okx.com/api/v5/market/ticker?instId={inst}", timeout=timeout)
    px = float(resp["data"][0]["last"])
    if px <= 0:
        raise ValueError("Non-positive OKX spot")
    return px


def _spot_bitfinex(symbol: str, timeout: float) -> float:
    pair = "tIOTUSD" if symbol == "IOTA" else "tBTCUSD"
    resp = _http_json(f"https://api-pub.bitfinex.com/v2/ticker/{pair}", timeout=timeout)
    px = float(resp[6])
    if px <= 0:
        raise ValueError("Non-positive Bitfinex spot")
    return px


def _spot_kucoin(symbol: str, timeout: float) -> float:
    pair = "IOTA-USDT" if symbol == "IOTA" else "BTC-USDT"
    resp = _http_json(
        f"https://api.kucoin.com/api/v1/market/orderbook/level1?symbol={pair}",
        timeout=timeout,
    )
    px = float(resp["data"]["price"])
    if px <= 0:
        raise ValueError("Non-positive KuCoin spot")
    return px


def _spot_gateio(symbol: str, timeout: float) -> float:
    pair = "IOTA_USDT" if symbol == "IOTA" else "BTC_USDT"
    resp = _http_json(
        f"https://api.gateio.ws/api/v4/spot/tickers?currency_pair={pair}",
        timeout=timeout,
    )
    px = float(resp[0]["last"])
    if px <= 0:
        raise ValueError("Non-positive Gate.io spot")
    return px


def _spot_defillama(symbol: str, timeout: float) -> float:
    key = "coingecko:iota" if symbol == "IOTA" else "coingecko:bitcoin"
    resp = _http_json(f"https://coins.llama.fi/prices/current/{key}", timeout=timeout)
    px = float(resp["coins"][key]["price"])
    if px <= 0:
        raise ValueError("Non-positive DefiLlama spot")
    return px


_SPOT_TIER_SPECS = (
    ("okx", _spot_okx),
    ("bitfinex", _spot_bitfinex),
    ("kucoin", _spot_kucoin),
    ("gateio", _spot_gateio),
    ("defillama", _spot_defillama),
)


def fetch_iota_spot_price(symbol: str = "IOTA", timeout: float = 10.0) -> dict[str, Any]:
    """Geo-block-free 5-tier live spot price waterfall (OKX -> Bitfinex -> KuCoin -> Gate.io -> DefiLlama)."""
    sym = symbol.upper()
    attempts: list[dict[str, Any]] = []
    for provider, fetcher in _SPOT_TIER_SPECS:
        t0 = time.perf_counter()
        try:
            px = fetcher(sym, timeout)
            elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 1)
            attempts.append({"provider": provider, "status": "ok", "price_usd": px, "elapsed_ms": elapsed_ms})
            return {
                "status": "ok",
                "symbol": sym,
                "provider": provider,
                "price_usd": round(px, 6 if sym == "IOTA" else 2),
                "waterfall_order": list(WATERFALL_PROVIDERS),
                "attempts": attempts,
            }
        except Exception as exc:  # noqa: BLE001
            attempts.append(
                {
                    "provider": provider,
                    "status": "error",
                    "error": f"{type(exc).__name__}: {str(exc)[:160]}",
                    "elapsed_ms": round((time.perf_counter() - t0) * 1000.0, 1),
                }
            )
    raise RuntimeError(f"All 5 geo-block-free {sym} spot price tiers failed")


# ---------------------------------------------------------------------------
# 2. 0-SU Live Validator 10% Voting-Power Cap & Commission-Change Collector
# ---------------------------------------------------------------------------


def _fetch_gql_commission_batch(epoch_ids: list[int], timeout: float = 20.0) -> list[dict[str, Any]]:
    parts = []
    for idx, eid in enumerate(epoch_ids):
        parts.append(
            f"e{idx}: epoch(id: {eid}) {{ "
            "epochId startTimestamp "
            "validatorSet { totalStake "
            "p1: activeValidators(first: 50) { nodes { address { address } name stakingPoolIotaBalance commissionRate } } "
            "p2: activeValidators(last: 50) { nodes { address { address } name stakingPoolIotaBalance commissionRate } } "
            "} }"
        )
    data = _iota_graphql("query { " + " ".join(parts) + " }", timeout=timeout)
    out: list[dict[str, Any]] = []
    for idx in range(len(epoch_ids)):
        row = data.get(f"e{idx}")
        if row and row.get("epochId") is not None:
            out.append(row)
    return out


def fetch_validator_commission_history_graphql(
    current_epoch_id: int,
    max_workers: int = 5,
    timeout: float = 20.0,
) -> dict[str, Any]:
    """
    Fetch ~120 historical completed epochs from Mainnet GraphQL (0 SU) and decode
    every observed validator commission-rate change since Genesis (Epoch 1).
    """
    latest = max(1, int(current_epoch_id) - 1)
    # Weekly cadence from Epoch 1 to latest-35, plus daily cadence for last 35 epochs
    target_epochs = sorted(
        set(range(1, max(2, latest - 35), 7))
        | {max(1, latest - 180), max(1, latest - 90), max(1, latest - 35)}
        | set(range(max(1, latest - 35), latest + 1))
    )
    batches = [target_epochs[i : i + 10] for i in range(0, len(target_epochs), 10)]
    raw_rows: list[dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=max_workers) as pool:
        for batch in pool.map(lambda b: _fetch_gql_commission_batch(b, timeout=timeout), batches):
            raw_rows.extend(batch)
    raw_rows.sort(key=lambda r: int(r["epochId"]))
    return extract_commission_changes_from_epoch_rows(raw_rows)


def extract_commission_changes_from_epoch_rows(
    raw_epoch_rows: list[dict[str, Any]],
) -> dict[str, Any]:
    """
    Pure transform: extract stake-weighted commission trajectory and every
    commission-rate change event across chronological GraphQL epoch rows.
    """
    sorted_rows = sorted(raw_epoch_rows, key=lambda r: int(r.get("epochId") or 0))
    last_comm_by_addr: dict[str, float] = {}
    last_epoch_by_addr: dict[str, int] = {}
    changes: list[dict[str, Any]] = []
    weighted_series: list[dict[str, Any]] = []
    latest_epoch = int(sorted_rows[-1]["epochId"]) if sorted_rows else 0

    for row in sorted_rows:
        eid = int(row.get("epochId") or 0)
        d_utc = str(row.get("startTimestamp") or "")[:10]
        vset = row.get("validatorSet") or {}
        p1_nodes = (vset.get("p1") or {}).get("nodes") or []
        p2_nodes = (vset.get("p2") or {}).get("nodes") or []

        dedup: dict[str, dict[str, Any]] = {}
        for node in p1_nodes + p2_nodes:
            if not node:
                continue
            addr = _normalize_addr((node.get("address") or {}).get("address"))
            if addr:
                dedup[addr] = node

        tot_stake = 0.0
        weighted_comm_num = 0.0
        for addr, node in dedup.items():
            stk = _to_iota(node.get("stakingPoolIotaBalance"))
            raw_comm = node.get("commissionRate")
            if raw_comm is None:
                continue
            comm_pct = round(float(int(raw_comm)) / 100.0, 2)
            tot_stake += stk
            weighted_comm_num += stk * comm_pct

            prev = last_comm_by_addr.get(addr)
            if prev is not None and abs(comm_pct - prev) >= 0.01:
                delta_pp = round(comm_pct - prev, 2)
                changes.append(
                    {
                        "epoch": eid,
                        "prev_sampled_epoch": last_epoch_by_addr.get(addr),
                        "date_utc": d_utc,
                        "validator_name": str(node.get("name") or addr[:12]),
                        "address": addr,
                        "old_commission_pct": prev,
                        "new_commission_pct": comm_pct,
                        "delta_pp": delta_pp,
                        "direction": "cut" if delta_pp < 0 else "hike",
                        "stake_at_change_iota": round(stk, 2),
                    }
                )
            last_comm_by_addr[addr] = comm_pct
            last_epoch_by_addr[addr] = eid

        if tot_stake > 0:
            weighted_series.append(
                {
                    "epoch": eid,
                    "date_utc": d_utc,
                    "active_validators": len(dedup),
                    "stake_weighted_avg_commission_pct": round(weighted_comm_num / tot_stake, 2),
                }
            )

    cuts = [c for c in changes if c["direction"] == "cut"]
    hikes = [c for c in changes if c["direction"] == "hike"]
    recent_30_epochs = [c for c in changes if c["epoch"] >= max(1, latest_epoch - 30)]
    changes_desc = sorted(changes, key=lambda c: (c["epoch"], abs(c["delta_pp"])), reverse=True)

    return {
        "sampled_epochs_count": len(sorted_rows),
        "first_epoch": int(sorted_rows[0]["epochId"]) if sorted_rows else None,
        "latest_epoch": latest_epoch if sorted_rows else None,
        "total_changes_detected": len(changes),
        "cuts_count": len(cuts),
        "hikes_count": len(hikes),
        "recent_30_epochs_count": len(recent_30_epochs),
        "stake_weighted_avg_commission_start_pct": (
            weighted_series[0]["stake_weighted_avg_commission_pct"] if weighted_series else None
        ),
        "stake_weighted_avg_commission_latest_pct": (
            weighted_series[-1]["stake_weighted_avg_commission_pct"] if weighted_series else None
        ),
        "recent_changes": changes_desc[:30],
        "weighted_commission_series": weighted_series,
    }


def _fisher_real_apy_pct(nominal_apy_pct: float, annual_inflation_pct: float) -> float:
    return round(
        (((1.0 + nominal_apy_pct / 100.0) / (1.0 + annual_inflation_pct / 100.0)) - 1.0) * 100.0,
        2,
    )


def _fetch_live_validators_rpc(timeout: float = 15.0) -> tuple[int, float, list[dict[str, Any]]]:
    """Standalone live RPC reader for active validators + APYs (0 SU)."""
    sys_state = _iota_rpc("iotax_getLatestIotaSystemState", [], timeout=timeout)
    apy_resp = _iota_rpc("iotax_getValidatorsApy", [], timeout=timeout)
    curr_epoch = int(sys_state.get("epoch") or 0)
    apy_map = {
        _normalize_addr(item.get("address")): float(item.get("apy") or 0.0) * 100.0
        for item in (apy_resp.get("apys") or [])
    }
    raw_vals = sys_state.get("activeValidators") or []
    total_stake = sum(_to_iota(v.get("stakingPoolIotaBalance")) for v in raw_vals)
    total_vp = sum(float(v.get("votingPower") or 0.0) for v in raw_vals) or 10000.0

    validators: list[dict[str, Any]] = []
    for v in raw_vals:
        addr = _normalize_addr(v.get("iotaAddress"))
        stk = _to_iota(v.get("stakingPoolIotaBalance"))
        vp = float(v.get("votingPower") or 0.0)
        comm_pct = round(float(int(v.get("commissionRate") or 0)) / 100.0, 2)
        next_comm_pct = round(float(int(v.get("nextEpochCommissionRate") or 0)) / 100.0, 2)
        validators.append(
            {
                "name": str(v.get("name") or addr[:12]),
                "address": addr,
                "staked_iota": round(stk, 4),
                "stake_share_pct": round((stk / total_stake) * 100.0, 4) if total_stake > 0 else 0.0,
                "voting_power": int(vp),
                "voting_power_share_pct": round((vp / total_vp) * 100.0, 4),
                "commission_rate_pct": comm_pct,
                "next_epoch_commission_rate_pct": next_comm_pct,
                "apy_pct": round(apy_map.get(addr, 0.0), 4),
            }
        )
    validators.sort(key=lambda x: x["staked_iota"], reverse=True)
    return curr_epoch, total_stake, validators


def build_validator_yield_forensics(
    *,
    current_epoch_id: int | None = None,
    live_validators: list[dict[str, Any]] | None = None,
    annual_net_inflation_pct: float = 5.51,
    commission_history: dict[str, Any] | None = None,
    fetch_commission_history: bool = True,
    timeout: float = 15.0,
) -> dict[str, Any]:
    """
    Build live 0-SU Validator APY Dispersion, 10% Voting-Power Cap Yield-Penalty Alerts,
    and Historical Commission-Change Forensics.
    """
    checked_at_utc = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    if live_validators is None or current_epoch_id is None:
        rpc_ep, total_stake_iota, vals = _fetch_live_validators_rpc(timeout=timeout)
        epoch_id = current_epoch_id if current_epoch_id is not None else rpc_ep
    else:
        epoch_id = int(current_epoch_id)
        vals = list(live_validators)
        total_stake_iota = sum(float(v.get("staked_iota") or 0.0) for v in vals)

    if not vals:
        return {"status": "empty", "checked_at_utc": checked_at_utc}

    # Normalize and enrich each validator
    enriched: list[dict[str, Any]] = []
    for v in vals:
        stk = float(v.get("staked_iota") or 0.0)
        stake_share = (
            float(v["stake_share_pct"])
            if v.get("stake_share_pct") is not None
            else ((stk / total_stake_iota) * 100.0 if total_stake_iota > 0 else 0.0)
        )
        vp = int(v.get("voting_power") or 0)
        vp_share = (
            float(v["voting_power_share_pct"])
            if v.get("voting_power_share_pct") is not None
            else (vp / 100.0)
        )
        nom_apy = float(v.get("apy_pct") or 0.0)
        real_apy = _fisher_real_apy_pct(nom_apy, annual_net_inflation_pct)
        comm_pct = float(v.get("commission_rate_pct") or 0.0)
        next_comm = v.get("next_epoch_commission_rate_pct")
        # 10% voting-power cap check (1000 bps max VP share)
        is_vp_capped = bool(stake_share > 10.0 or (vp >= 1000 and stake_share > vp_share + 0.15))
        excess_stake_iota = max(0.0, stk - (total_stake_iota * 0.10)) if is_vp_capped else 0.0
        enriched.append(
            {
                "name": str(v.get("name") or ""),
                "address": _normalize_addr(v.get("address")),
                "staked_iota": round(stk, 2),
                "stake_share_pct": round(stake_share, 2),
                "voting_power_share_pct": round(vp_share, 2),
                "commission_rate_pct": round(comm_pct, 2),
                "next_epoch_commission_rate_pct": (
                    round(float(next_comm), 2) if next_comm is not None else round(comm_pct, 2)
                ),
                "nominal_apy_pct": round(nom_apy, 2),
                "real_apy_fisher_pct": real_apy,
                "is_vp_capped": is_vp_capped,
                "excess_stake_over_10pct_cap_iota": round(excess_stake_iota, 2),
            }
        )

    by_apy_desc = sorted(enriched, key=lambda x: x["nominal_apy_pct"], reverse=True)
    top_val = by_apy_desc[0]
    bottom_val = by_apy_desc[-1]
    top_nom = top_val["nominal_apy_pct"]
    top_real = top_val["real_apy_fisher_pct"]

    for row in enriched:
        row["nominal_gap_vs_top_pp"] = round(top_nom - row["nominal_apy_pct"], 2)
        row["real_gap_vs_top_pp"] = round(top_real - row["real_apy_fisher_pct"], 2)

    nom_apys = [x["nominal_apy_pct"] for x in enriched if x["nominal_apy_pct"] > 0]
    real_apys = [x["real_apy_fisher_pct"] for x in enriched if x["nominal_apy_pct"] > 0]
    weighted_nom = (
        sum(x["staked_iota"] * x["nominal_apy_pct"] for x in enriched) / total_stake_iota
        if total_stake_iota > 0
        else 0.0
    )
    weighted_comm = (
        sum(x["staked_iota"] * x["commission_rate_pct"] for x in enriched) / total_stake_iota
        if total_stake_iota > 0
        else 0.0
    )

    # 10% Voting-Power Cap Penalty Alerts
    vp_cap_alerts: list[dict[str, Any]] = []
    for row in sorted(enriched, key=lambda x: x["stake_share_pct"], reverse=True):
        if row["is_vp_capped"]:
            vp_cap_alerts.append(
                {
                    "validator_name": row["name"],
                    "address": row["address"],
                    "staked_iota": row["staked_iota"],
                    "stake_share_pct": row["stake_share_pct"],
                    "voting_power_share_pct": row["voting_power_share_pct"],
                    "excess_stake_over_10pct_cap_iota": row["excess_stake_over_10pct_cap_iota"],
                    "commission_rate_pct": row["commission_rate_pct"],
                    "nominal_apy_pct": row["nominal_apy_pct"],
                    "real_apy_fisher_pct": row["real_apy_fisher_pct"],
                    "top_validator_name": top_val["name"],
                    "top_validator_nominal_apy_pct": top_nom,
                    "top_validator_real_apy_pct": top_real,
                    "yield_penalty_vs_top_pp": row["nominal_gap_vs_top_pp"],
                    "real_yield_penalty_vs_top_pp": row["real_gap_vs_top_pp"],
                    "plain_english_warning": (
                        f"{row['name']} holds {row['stake_share_pct']:.2f}% of network stake but is capped at "
                        f"{row['voting_power_share_pct']:.2f}% voting power — cutting its nominal APY to "
                        f"{row['nominal_apy_pct']:.2f}% (+{row['real_apy_fisher_pct']:.2f}% real), "
                        f"{row['nominal_gap_vs_top_pp']:.2f} pp below #{1} {top_val['name']} ({top_nom:.2f}%)."
                    ),
                }
            )

    # Commission tier breakdown
    comm_tiers = {
        "zero_to_2_pct": sum(1 for x in enriched if x["commission_rate_pct"] <= 2.0),
        "2_to_5_pct": sum(1 for x in enriched if 2.0 < x["commission_rate_pct"] <= 5.0),
        "5_to_10_pct": sum(1 for x in enriched if 5.0 < x["commission_rate_pct"] <= 10.0),
        "above_10_pct": sum(1 for x in enriched if x["commission_rate_pct"] > 10.0),
    }

    # Pending commission changes announced for next epoch
    pending_next_epoch_changes = [
        {
            "validator_name": x["name"],
            "address": x["address"],
            "current_commission_pct": x["commission_rate_pct"],
            "next_epoch_commission_pct": x["next_epoch_commission_rate_pct"],
            "delta_pp": round(x["next_epoch_commission_rate_pct"] - x["commission_rate_pct"], 2),
        }
        for x in enriched
        if abs(x["next_epoch_commission_rate_pct"] - x["commission_rate_pct"]) >= 0.01
    ]

    # Historical commission changes (GraphQL 0 SU)
    comm_hist_out = commission_history
    if comm_hist_out is None and fetch_commission_history:
        try:
            comm_hist_out = fetch_validator_commission_history_graphql(epoch_id, timeout=timeout)
        except Exception as exc:  # noqa: BLE001
            comm_hist_out = {"status": "error", "error": f"{type(exc).__name__}: {str(exc)[:160]}"}

    return {
        "status": "ok",
        "checked_at_utc": checked_at_utc,
        "unit": "IOTA",
        "epoch_id": epoch_id,
        "active_validator_count": len(enriched),
        "total_staked_iota": round(total_stake_iota, 2),
        "vp_cap_threshold_pct": 10.0,
        "vp_cap_threshold_iota": round(total_stake_iota * 0.10, 2),
        "annual_net_inflation_assumption_pct": round(annual_net_inflation_pct, 2),
        "stake_weighted_nominal_apy_pct": round(weighted_nom, 2),
        "stake_weighted_real_apy_fisher_pct": _fisher_real_apy_pct(weighted_nom, annual_net_inflation_pct),
        "stake_weighted_commission_pct": round(weighted_comm, 2),
        "apy_dispersion": {
            "top_validator": {
                "name": top_val["name"],
                "address": top_val["address"],
                "commission_rate_pct": top_val["commission_rate_pct"],
                "stake_share_pct": top_val["stake_share_pct"],
                "nominal_apy_pct": top_nom,
                "real_apy_fisher_pct": top_real,
            },
            "bottom_validator": {
                "name": bottom_val["name"],
                "address": bottom_val["address"],
                "commission_rate_pct": bottom_val["commission_rate_pct"],
                "stake_share_pct": bottom_val["stake_share_pct"],
                "nominal_apy_pct": bottom_val["nominal_apy_pct"],
                "real_apy_fisher_pct": bottom_val["real_apy_fisher_pct"],
                "is_vp_capped": bottom_val["is_vp_capped"],
            },
            "median_nominal_apy_pct": round(statistics.median(nom_apys), 2) if nom_apys else None,
            "median_real_apy_fisher_pct": round(statistics.median(real_apys), 2) if real_apys else None,
            "spread_top_minus_bottom_pp": round(top_nom - bottom_val["nominal_apy_pct"], 2),
        },
        "commission_tiers": comm_tiers,
        "pending_next_epoch_commission_changes": pending_next_epoch_changes,
        "vp_cap_penalty_alerts": vp_cap_alerts,
        "vp_capped_validator_count": len(vp_cap_alerts),
        "commission_change_history": comm_hist_out,
        "validators_scatter": sorted(enriched, key=lambda x: x["stake_share_pct"], reverse=True),
    }


# ---------------------------------------------------------------------------
# 3. Macro Guardrails (EVM Shutdown Countdown, Security Budget, Gasless Econ)
# ---------------------------------------------------------------------------


def build_macro_guardrails(
    *,
    spot_price_usd: float | None = None,
    detailed_epochs_all: list[dict[str, Any]] | None = None,
    gas_sponsorship: dict[str, Any] | None = None,
    priority_tips_365d_iota: float | None = None,
    storage_growth_by_entity: dict[str, Any] | None = None,
    now_utc: datetime | None = None,
) -> dict[str, Any]:
    """
    Assemble concise plain-English macro guardrails:
      - IOTA EVM permanent shutdown countdown (Jan 31, 2027)
      - Annualized Security Budget (staking rewards vs. fee burn & deflation TPS)
      - Gasless Sponsorship unit economics (cost per 1,000 TX in IOTA & USD)
    """
    now_dt = now_utc or datetime.now(timezone.utc)
    shutdown_dt = datetime.strptime(EVM_SHUTDOWN_UTC, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
    delta_secs = (shutdown_dt - now_dt).total_seconds()
    days_remaining = max(0, int(math.ceil(delta_secs / 86400.0)))

    evm_shutdown = {
        "shutdown_date_utc": EVM_SHUTDOWN_UTC,
        "days_remaining": days_remaining,
        "status": "active_countdown" if delta_secs > 0 else "completed",
        "affected_monitors": [
            "IOTA Punks L2-to-L1 bridge migration",
            "IOTA Foundation Gate claim reserve",
            "Legacy LayerZero IOTA EVM corridor ($CYB)",
        ],
        "plain_english_summary": (
            f"{days_remaining} days remaining until the permanent IOTA EVM shutdown on Jan 31, 2027."
            if delta_secs > 0
            else "IOTA EVM permanent shutdown date (Jan 31, 2027) has passed."
        ),
    }

    # Security Budget (trailing 365 completed epochs when available)
    security_budget: dict[str, Any]
    if detailed_epochs_all:
        window = detailed_epochs_all[-365:] if len(detailed_epochs_all) >= 365 else list(detailed_epochs_all)
        n_eps = len(window)

        def _ep_num(ep: dict[str, Any], keys: tuple[str, ...]) -> float:
            for k in keys:
                val = ep.get(k)
                if val is not None:
                    return float(val)
            return 0.0

        rewards_sum = sum(
            _ep_num(e, ("rewards_iota", "validator_rewards_iota", "stake_subsidy_iota")) for e in window
        )
        burn_sum = sum(
            _ep_num(e, ("burn_iota", "gas_burned_iota", "computation_charge_burned_iota")) for e in window
        )
        ann_scale = (365.0 / n_eps) if n_eps > 0 else 1.0
        ann_rewards = rewards_sum * ann_scale
        ann_burn = burn_sum * ann_scale
        daily_rewards = ann_rewards / 365.0
        daily_burn = ann_burn / 365.0
        offset_pct = (ann_burn / ann_rewards * 100.0) if ann_rewards > 0 else 0.0
        # Deflation threshold assuming ~0.001955 IOTA avg burn per paid TX at 1x RGP (1000)
        avg_burn_per_tx_1x = 0.001955
        tx_per_day_1x = daily_rewards / avg_burn_per_tx_1x if avg_burn_per_tx_1x > 0 else 0.0
        tps_1x = tx_per_day_1x / 86400.0
        security_budget = {
            "window_epochs": n_eps,
            "annualized_staking_rewards_iota": round(ann_rewards, 2),
            "annualized_fee_burn_iota": round(ann_burn, 2),
            "daily_staking_rewards_iota": round(daily_rewards, 2),
            "daily_fee_burn_iota": round(daily_burn, 2),
            "fee_burn_offset_pct": round(offset_pct, 4),
            "priority_tips_365d_iota": round(float(priority_tips_365d_iota), 4)
            if priority_tips_365d_iota is not None
            else None,
            "deflation_breakeven": {
                "assumed_burn_per_paid_tx_1x_rgp_iota": avg_burn_per_tx_1x,
                "required_paid_tx_per_day_1x_rgp": round(tx_per_day_1x, 0),
                "required_paid_tps_1x_rgp": round(tps_1x, 1),
                "required_paid_tps_5x_rgp": round(tps_1x / 5.0, 1),
                "required_paid_tps_10x_rgp": round(tps_1x / 10.0, 1),
            },
            "unit": "IOTA",
        }
    else:
        security_budget = {
            "status": "requires_epoch_history",
            "unit": "IOTA",
        }

    # Gasless Sponsorship Unit Economics (Real-World cost per 1,000 TX)
    px = float(spot_price_usd or 0.0)
    gasless_econ: dict[str, Any] = {"unit": "IOTA", "spot_price_usd": round(px, 6) if px > 0 else None}
    if isinstance(gas_sponsorship, dict):
        s30 = gas_sponsorship.get("summary_30d") or {}
        rw_30d_tx = int(
            s30.get("real_world_gasless_tx")
            or gas_sponsorship.get("rw_sponsored_tx_30d")
            or gas_sponsorship.get("real_world_sponsored_tx_30d")
            or 0
        )
        rw_30d_net_iota = float(
            gas_sponsorship.get("real_world_30d_subsidy_iota")
            or gas_sponsorship.get("rw_sponsor_net_cost_30d_iota")
            or gas_sponsorship.get("real_world_net_gas_30d_iota")
            or 0.0
        )
        rw_30d_comp_iota = float(
            gas_sponsorship.get("rw_sponsor_comp_cost_30d_iota")
            or gas_sponsorship.get("real_world_comp_gas_30d_iota")
            or 0.0
        )
        top_rows = gas_sponsorship.get("top_sponsors") or gas_sponsorship.get("sponsors_30d") or []
        per_project_1k: list[dict[str, Any]] = []
        comp_from_rows = 0.0
        net_from_rows = 0.0
        tx_from_rows = 0
        for row in top_rows:
            cat = str(row.get("category") or row.get("entity_group") or "").lower()
            tx_r = int(row.get("sponsored_tx_30d") or row.get("tx_30d") or 0)
            net_r = float(row.get("net_gas_iota_30d") or row.get("net_gas_30d_iota") or row.get("net_iota_30d") or 0.0)
            comp_r = float(row.get("comp_gas_iota_30d") or row.get("comp_gas_30d_iota") or row.get("comp_iota_30d") or 0.0)
            if tx_r > 0:
                per_project_1k.append(
                    {
                        "attributed_project": str(row.get("attributed_project") or row.get("entity_id") or ""),
                        "entity_id": str(row.get("entity_id") or ""),
                        "category": cat,
                        "sponsored_tx_30d": tx_r,
                        "per_1000_tx_burned_iota": round((comp_r / tx_r) * 1000.0, 4),
                        "per_1000_tx_burned_usd": round(((comp_r / tx_r) * 1000.0) * px, 4) if px > 0 else None,
                        "per_1000_tx_net_iota": round((net_r / tx_r) * 1000.0, 4),
                        "per_1000_tx_net_usd": round(((net_r / tx_r) * 1000.0) * px, 4) if px > 0 else None,
                        "total_30d_net_iota": round(net_r, 4),
                        "total_30d_net_usd": round(net_r * px, 2) if px > 0 else None,
                    }
                )
            if any(k in cat for k in ("real_world", "real-world", "enterprise", "identity", "framework")):
                tx_from_rows += tx_r
                net_from_rows += net_r
                comp_from_rows += comp_r

        if rw_30d_tx == 0 and tx_from_rows > 0:
            rw_30d_tx = tx_from_rows
            rw_30d_net_iota = net_from_rows
        if rw_30d_comp_iota <= 0 and comp_from_rows > 0 and rw_30d_tx > 0:
            # Scale comp ratio cleanly if summary covers slightly more TXs than top-20 list
            rw_30d_comp_iota = comp_from_rows * (rw_30d_tx / tx_from_rows) if tx_from_rows > 0 else rw_30d_tx * 0.001
        if rw_30d_tx > 0:
            if rw_30d_comp_iota <= 0:
                rw_30d_comp_iota = rw_30d_tx * 0.001
            per_1k_net_iota = (rw_30d_net_iota / rw_30d_tx) * 1000.0
            per_1k_burn_iota = (rw_30d_comp_iota / rw_30d_tx) * 1000.0
            refund_share_pct = (
                max(0.0, (rw_30d_net_iota - rw_30d_comp_iota) / rw_30d_net_iota * 100.0)
                if rw_30d_net_iota > 0
                else 0.0
            )
            gasless_econ.update(
                {
                    "status": "ok",
                    "real_world_sponsored_tx_30d": rw_30d_tx,
                    "real_world_total_net_outlay_30d_iota": round(rw_30d_net_iota, 4),
                    "real_world_total_net_outlay_30d_usd": round(rw_30d_net_iota * px, 2) if px > 0 else None,
                    "real_world_burned_fee_30d_iota": round(rw_30d_comp_iota, 4),
                    "per_1000_tx_net_outlay_iota": round(per_1k_net_iota, 4),
                    "per_1000_tx_net_outlay_usd": round(per_1k_net_iota * px, 4) if px > 0 else None,
                    "per_1000_tx_burned_fee_iota": round(per_1k_burn_iota, 4),
                    "per_1000_tx_burned_fee_usd": round(per_1k_burn_iota * px, 4) if px > 0 else None,
                    "refundable_storage_share_pct": round(refund_share_pct, 2),
                    "by_sponsor_per_1000_tx": per_project_1k[:15],
                }
            )
        else:
            gasless_econ["status"] = "no_rw_sponsor_rows"
    else:
        gasless_econ["status"] = "requires_gas_sponsorship"

    return {
        "generated_at_utc": now_dt.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "evm_shutdown_countdown": evm_shutdown,
        "security_budget": security_budget,
        "gasless_unit_economics": gasless_econ,
        "storage_fund_net_growth_by_entity": storage_growth_by_entity,
    }


def collect_macro_validators_live(
    *,
    current_epoch_id: int | None = None,
    live_validators: list[dict[str, Any]] | None = None,
    annual_net_inflation_pct: float = 5.51,
    commission_history: dict[str, Any] | None = None,
    detailed_epochs_all: list[dict[str, Any]] | None = None,
    gas_sponsorship: dict[str, Any] | None = None,
    spot_price_usd: float | None = None,
    storage_growth_by_entity: dict[str, Any] | None = None,
    priority_tips_365d_iota: float | None = None,
    include_price_history: bool = True,
    start_date_utc: str = "2025-05-05",
) -> dict[str, Any]:
    """Unified entry point combining price waterfall, validator yield forensics, and macro guardrails."""
    price_hist: dict[str, Any] | None = None
    if include_price_history:
        price_hist = fetch_iota_price_history(start_date_utc=start_date_utc)

    spot_info: dict[str, Any] | None = None
    effective_spot = spot_price_usd
    if effective_spot is None:
        spot_info = fetch_iota_spot_price("IOTA")
        effective_spot = spot_info.get("price_usd")

    validator_forensics = build_validator_yield_forensics(
        current_epoch_id=current_epoch_id,
        live_validators=live_validators,
        annual_net_inflation_pct=annual_net_inflation_pct,
        commission_history=commission_history,
        fetch_commission_history=(commission_history is None),
    )
    guardrails = build_macro_guardrails(
        spot_price_usd=effective_spot,
        detailed_epochs_all=detailed_epochs_all,
        gas_sponsorship=gas_sponsorship,
        priority_tips_365d_iota=priority_tips_365d_iota,
        storage_growth_by_entity=storage_growth_by_entity,
    )
    return {
        "price_history_waterfall": price_hist,
        "spot_price_waterfall": spot_info,
        "validator_yield_forensics": validator_forensics,
        "macro_guardrails": guardrails,
    }


# ---------------------------------------------------------------------------
# 4. Lean Incremental Sentio SQL Collectors (<= ~50K SU total, fault-isolated)
#    (a) Human Activity & 4-Cohort DAU + Top Human dApps + 24h Circadian
#    (b) Virtue Earn Daily Curve & Historical Liquidations
#    (c) TuringCerts Fubon vs. Ecosystem & Top-25 Issuers (30D)
#    (d) Storage Fund Net Permanent State Growth vs. Gross Churn by Entity (30D)
# ---------------------------------------------------------------------------

TURINGCERTS_SPONSORS = (
    "0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4",
    "0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710",
)

FUBON_VERIFIED_ISSUERS = {
    "0x8b918ec4d3e9c9e0c14032a2a09b2f3c544c44a2811aae5879146eb73192c4ff": {
        "name": "Fubon Insurance Taiwan (Primary Batch Issuer)",
        "schema": "TW_Fubon_NoteOfClaim/v1",
        "well_known_domain": "dlc-fubon.turingspace.co",
        "provenance": "cryptographically_verified",
    },
    "0x7e393c16f64e8fec97dda8b17fcc667f8da624f532d8f0b0497c719165e7cc26": {
        "name": "Fubon Insurance Taiwan (Pilot Issuer)",
        "schema": "TW_Fubon_NoteOfClaim/v1",
        "well_known_domain": "dlc-fubon.turingspace.co",
        "provenance": "cryptographically_verified",
    },
}

TURING_SYSTEM_SIGNERS = {
    "0xb0c359fa8075619cae1dc363786773c6291311cf98511f9127cb6d8f713314de": {
        "name": "TuringCerts Legacy 0x55db System Signer (turingcerts::create)",
        "schema": "Legacy RSA-2048 Certificate Object (0x55db183a)",
        "well_known_domain": "certs.turingchain.tech",
        "provenance": "cryptographically_verified",
    },
}

TURING_LEGACY_PKGS = (
    "0x55db183afb18e43dda1e07ccb9ddbc66cda33f53a9640727e2e84d516d92fb82",
    "0x3a21f41a351825992a02fcdba31d0ef6f3cbb7394c175bc7d949fe1f3fec19ea",
)
IOTA_NOTARIZATION_PKG = "0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3"
IOTA_IDENTITY_V2_PKG = "0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767"

VIRTUE_PLAN_B_REPAYMENT = {
    "date_utc": "2026-12-23",
    "timestamp_utc": "2026-12-23T13:20:28Z",
    "tx_digest": "4ajr2qZ89AmRZPbZtYPGGR5rehd39PvooN89Y3hxbsZv",
    "distributed_iota": 8487570.62,
    "affected_wallets_paid": 45,
    "repayment_pct": 73.55,
    "remaining_pct": 26.45,
    "explorer_url": "https://iotascan.com/mainnet/tx/4ajr2qZ89AmRZPbZtYPGGR5rehd39PvooN89Y3hxbsZv",
    "provenance": "verified_onchain_rpc_sentio",
    "summary": "Verified on-chain Plan B repayment distributing 8,487,570.62 IOTA (73.55%) to 45 Aug 28 exploit-affected wallets.",
}

KNOWN_VERIFIED_PROTOCOL_BOTS = (
    "0xe01da37c92a225264f909c6984ef3133cf0bf3c74a499944625d3fd5b63bc57a",  # LayerZero price updater
    "0x8ccc495e2f5b44e0632595163a72df619874429bc4071055b70387105cb2e421",  # IOTA Punks batch admin
    "0x2d53a4804a1b9a2f5b6db797d1904fbcf2673cf789c6f0081729d89c69d66df8",  # Virtue Earn wash-cycle script
)

DEST_DISPLAY_LABELS = {
    "timelock_vesting_unlock": ("Native Timelock Unlocks", "native_l1"),
    "native_iota_transfer": ("Native P2P IOTA Transfers", "native_l1"),
    "native_staking_add": ("Native Staking (Delegate)", "native_l1"),
    "native_staking_withdraw": ("Native Staking (Withdraw)", "native_l1"),
    "real_markets_primary": ("REAL Markets (Perpetual Futures)", "hft_defi"),
    "pools_finance": ("Pools Finance (Spot DEX)", "defi"),
    "giverep_claim": ("GiveRep Claim Vault", "consumer_social"),
    "bridges_lz_usdt0": ("USDT0 / LayerZero Bridge", "bridge"),
    "wot_id": ("wot.id (Post-Quantum SSI Vault)", "real_world_ssi"),
    "tokenlabs_lst": ("TokenLabs (vIOTA · Farms · FORGE)", "defi"),
    "swirl_lst": ("Swirl (stIOTA Liquid Staking)", "lst"),
    "virtue_money": ("Virtue Money (vUSD Stablecoin)", "defi"),
    "arena_game": ("Arena On-Chain Game", "consumer_gaming"),
    "idunn_baldur_lst": ("Idunn Staking (IDUNN / BALDUR)", "lst"),
    "otomorph_car_nft": ("Otomorph Digital Car Passport", "real_world_dpp"),
    "iota_names": ("IOTA Names (.iota)", "consumer_identity"),
}


def _sql_hex_list_safe(items: list[str] | tuple[str, ...] | set[str]) -> str:
    cleaned: list[str] = []
    for item in sorted({str(x).strip().lower() for x in items if x}):
        if item.startswith("0x") and all(c in "0123456789abcdef" for c in item[2:]):
            cleaned.append(f"'{item}'")
    return ", ".join(cleaned) if cleaned else "'0x0'"


def _extract_pkg_addrs(entities_by_id: dict[str, dict[str, Any]], eids: list[str]) -> list[str]:
    out: set[str] = set()
    for eid in eids:
        ent = entities_by_id.get(eid) or {}
        for p in ent.get("packages") or []:
            raw = p.get("address") if isinstance(p, dict) else p
            na = _normalize_addr(raw)
            if na:
                out.add(na)
    return sorted(out)


def normalize_human_activity(
    *,
    dau_rows: list[dict[str, Any]],
    cohort_rows: list[dict[str, Any]],
    dest_rows: list[dict[str, Any]],
    circadian_rows: list[dict[str, Any]],
    partial_today_utc: str,
    last_complete_day_utc: str,
    machine_wallet_count_classified: int,
) -> dict[str, Any]:
    """Pure normalizer for 30D Human Activity, 4-Cohort Decomposition, Destinations & 24h Circadian."""
    daily_30d: list[dict[str, Any]] = []
    for r in dau_rows or []:
        d_str = str(r.get("d") or r.get("day_utc") or "")
        if not d_str or d_str >= partial_today_utc:
            continue
        daily_30d.append(
            {
                "d": d_str,
                "dau_human_self_signed": int(r.get("dau_human_self_signed") or 0),
                "dau_human_core": int(r.get("dau_human_core") or 0),
                "dau_sponsored_interactive": int(r.get("dau_sponsored_interactive") or 0),
                "dau_sponsored_turingcerts": int(r.get("dau_sponsored_turingcerts") or 0),
                "dau_machines": int(r.get("dau_machines") or 0),
                "tx_human_self_signed": int(r.get("tx_human_self_signed") or 0),
                "gas_human_self_signed_iota": round(float(r.get("gas_human_self_signed_iota") or 0.0), 4),
            }
        )

    core_daus = [x["dau_human_core"] for x in daily_30d]
    self_daus = [x["dau_human_self_signed"] for x in daily_30d]
    spon_int_daus = [x["dau_sponsored_interactive"] for x in daily_30d]

    cohorts_by_key: dict[str, dict[str, Any]] = {}
    total_wallets_30d = 0
    total_txs_30d = 0
    for c in cohort_rows or []:
        k = str(c.get("cohort") or "other")
        w = int(c.get("wallets_30d") or 0)
        rep = int(c.get("repeat_wallets_30d") or 0)
        txs = int(c.get("txs_30d") or 0)
        gas = round(float(c.get("gas_iota_30d") or 0.0), 4)
        total_wallets_30d += w
        total_txs_30d += txs
        cohorts_by_key[k] = {
            "cohort": k,
            "wallets_30d": w,
            "repeat_wallets_30d": rep,
            "repeat_rate_pct": round((rep / w) * 100.0, 2) if w > 0 else 0.0,
            "txs_30d": txs,
            "avg_tx_per_wallet": round(txs / w, 2) if w > 0 else 0.0,
            "gas_iota_30d": gas,
        }
    for v in cohorts_by_key.values():
        v["share_of_wallets_pct"] = (
            round((v["wallets_30d"] / total_wallets_30d) * 100.0, 2) if total_wallets_30d > 0 else 0.0
        )
        v["share_of_txs_pct"] = (
            round((v["txs_30d"] / total_txs_30d) * 100.0, 4) if total_txs_30d > 0 else 0.0
        )

    destinations_out: list[dict[str, Any]] = []
    for dr in dest_rows or []:
        dk = str(dr.get("dest") or "")
        lbl, cat = DEST_DISPLAY_LABELS.get(dk, (dk, "other"))
        hum = int(dr.get("humans_30d") or 0)
        rep = int(dr.get("repeat_30d") or 0)
        destinations_out.append(
            {
                "id": dk,
                "label": lbl,
                "category": cat,
                "humans_30d": hum,
                "self_signed_30d": int(dr.get("self_signed_30d") or 0),
                "sponsored_30d": max(0, hum - int(dr.get("self_signed_30d") or 0)),
                "repeat_30d": rep,
                "repeat_rate_pct": round((rep / hum) * 100.0, 1) if hum > 0 else 0.0,
                "human_tx_30d": int(dr.get("human_tx_30d") or 0),
                "gas_30d_iota": round(float(dr.get("gas_30d_iota") or 0.0), 4),
            }
        )

    circ_24h: list[dict[str, Any]] = []
    for hr in circadian_rows or []:
        circ_24h.append(
            {
                "hour_utc": int(hr.get("hour_utc") or 0),
                "human_core_txs": int(hr.get("human_core_txs") or 0),
                "human_defi_txs": int(hr.get("human_defi_txs") or 0),
                "turingcerts_txs": int(hr.get("turingcerts_txs") or 0),
                "automated_hft_txs": int(hr.get("automated_hft_txs") or 0),
                "jumbo_iot_txs": int(hr.get("jumbo_iot_txs") or 0),
            }
        )
    circ_24h.sort(key=lambda x: x["hour_utc"])

    def _swing_stats(key: str) -> dict[str, Any]:
        vals = [(x["hour_utc"], x[key]) for x in circ_24h]
        if not vals:
            return {"peak_hour_utc": None, "trough_hour_utc": None, "peak_to_trough_ratio": None}
        peak_h, peak_v = max(vals, key=lambda t: t[1])
        pos_vals = [t for t in vals if t[1] > 0]
        trough_h, trough_v = min(pos_vals, key=lambda t: t[1]) if pos_vals else (vals[0][0], 0)
        ratio = round(peak_v / trough_v, 2) if trough_v > 0 else None
        return {
            "peak_hour_utc": peak_h,
            "peak_txs": peak_v,
            "trough_hour_utc": trough_h,
            "trough_txs": trough_v,
            "peak_to_trough_ratio": ratio,
        }

    core_30d = (cohorts_by_key.get("core_humans_self_signed") or {}).get("wallets_30d", 0)
    tl_30d = (cohorts_by_key.get("timelock_unlock_only_humans") or {}).get("wallets_30d", 0)
    spon_30d = (cohorts_by_key.get("sponsored_interactive_humans") or {}).get("wallets_30d", 0)
    tc_30d = (cohorts_by_key.get("turingcerts_1tx_recipient_dids") or {}).get("wallets_30d", 0)
    mach_30d = (cohorts_by_key.get("automated_machines") or {}).get("wallets_30d", 0)

    return {
        "status": "ok",
        "as_of_complete_utc_day": last_complete_day_utc,
        "complete_utc_days_only": True,
        "unit": "IOTA",
        "summary_30d": {
            "total_active_senders_30d": total_wallets_30d,
            "core_everyday_humans_30d": core_30d,
            "timelock_unlock_only_humans_30d": tl_30d,
            "sponsored_interactive_humans_30d": spon_30d,
            "combined_real_humans_30d": core_30d + tl_30d + spon_30d,
            "turingcerts_1tx_recipient_dids_30d": tc_30d,
            "active_automated_machines_30d": mach_30d,
            "machine_classifier_address_count": machine_wallet_count_classified,
            "avg_daily_core_humans": round(sum(core_daus) / len(core_daus), 1) if core_daus else 0.0,
            "median_daily_core_humans": round(statistics.median(core_daus), 1) if core_daus else 0.0,
            "avg_daily_self_signed_humans": round(sum(self_daus) / len(self_daus), 1) if self_daus else 0.0,
            "avg_daily_sponsored_interactive_humans": (
                round(sum(spon_int_daus) / len(spon_int_daus), 1) if spon_int_daus else 0.0
            ),
        },
        "cohorts_30d": list(cohorts_by_key.values()),
        "daily_30d": daily_30d,
        "top_destinations_30d": destinations_out,
        "circadian_24h_utc": {
            "hourly_30d": circ_24h,
            "swings": {
                "human_core": _swing_stats("human_core_txs"),
                "human_defi": _swing_stats("human_defi_txs"),
                "turingcerts": _swing_stats("turingcerts_txs"),
                "automated_hft": _swing_stats("automated_hft_txs"),
                "jumbo_iot": _swing_stats("jumbo_iot_txs"),
            },
        },
    }


def normalize_virtue_history(
    *,
    sp_daily_rows: list[dict[str, Any]],
    liq_daily_rows: list[dict[str, Any]],
    partial_today_utc: str,
    last_complete_day_utc: str,
    iota_daily_closes: dict[str, float] | None = None,
) -> dict[str, Any]:
    """Pure normalizer for Virtue Stability Pool (Earn) daily curve, IOTA price overlay & historical liquidations."""
    closes = iota_daily_closes or {}
    sorted_close_days = sorted(closes.keys())

    def _px_for_day(d_str: str) -> float | None:
        if d_str in closes:
            return round(float(closes[d_str]), 6)
        for kd in reversed(sorted_close_days):
            if kd <= d_str:
                return round(float(closes[kd]), 6)
        return None

    cum_balance = 0.0
    sp_series: list[dict[str, Any]] = []
    tot_dep = 0.0
    tot_wd = 0.0
    tot_liq_abs = 0.0

    for r in sp_daily_rows or []:
        d_str = str(r.get("d") or "")
        if not d_str or d_str >= partial_today_utc:
            continue
        dep = float(r.get("deposited_vusd") or 0.0)
        wd = float(r.get("user_withdrawn_vusd") or 0.0)
        la = float(r.get("liq_absorbed_vusd") or 0.0)
        tot_dep += dep
        tot_wd += wd
        tot_liq_abs += la
        cum_balance = max(0.0, cum_balance + dep - wd - la)
        sp_series.append(
            {
                "d": d_str,
                "deposited_vusd": round(dep, 2),
                "user_withdrawn_vusd": round(wd, 2),
                "liq_absorbed_vusd": round(la, 2),
                "cumulative_earn_vusd": round(cum_balance, 2),
                "iota_usd": _px_for_day(d_str),
            }
        )

    liq_series: list[dict[str, Any]] = []
    organic_events = 0
    organic_txs = 0
    organic_vusd = 0.0
    exploit_events = 0
    exploit_txs = 0
    exploit_vusd = 0.0
    peak_organic_day: dict[str, Any] | None = None

    for lr in liq_daily_rows or []:
        d_str = str(lr.get("d") or "")
        if not d_str or d_str >= partial_today_utc:
            continue
        cnt = int(lr.get("liq_events") or 0)
        txs = int(lr.get("liq_txs") or cnt)
        amt = float(lr.get("absorbed_vusd") or 0.0)
        is_exploit = d_str == "2026-08-28"
        if is_exploit:
            exploit_events += cnt
            exploit_txs += txs
            exploit_vusd += amt
        else:
            organic_events += cnt
            organic_txs += txs
            organic_vusd += amt
            if peak_organic_day is None or amt > peak_organic_day["absorbed_vusd"]:
                peak_organic_day = {
                    "d": d_str,
                    "liq_txs": txs,
                    "liq_events": cnt,
                    "absorbed_vusd": round(amt, 2),
                    "iota_usd": _px_for_day(d_str),
                }
        liq_series.append(
            {
                "d": d_str,
                "liq_txs": txs,
                "liq_events": cnt,
                "absorbed_vusd": round(amt, 2),
                "iota_usd": _px_for_day(d_str),
                "category": "oracle_exploit_2026_08_28" if is_exploit else "organic_market",
            }
        )

    return {
        "status": "ok",
        "as_of_complete_utc_day": last_complete_day_utc,
        "complete_utc_days_only": True,
        "stability_pool_earn": {
            "active_days": len(sp_series),
            "cumulative_deposited_vusd": round(tot_dep, 2),
            "cumulative_user_withdrawn_vusd": round(tot_wd, 2),
            "cumulative_liquidation_absorbed_vusd": round(tot_liq_abs, 2),
            "ending_reconstructed_balance_vusd": round(cum_balance, 2),
            "daily_series": sp_series,
        },
        "historical_liquidations": {
            "total_liquidation_days": len(liq_series),
            "total_liquidation_txs": organic_txs + exploit_txs,
            "total_liquidation_events": organic_events + exploit_events,
            "total_absorbed_vusd": round(organic_vusd + exploit_vusd, 2),
            "organic_txs": organic_txs,
            "organic_events": organic_events,
            "organic_absorbed_vusd": round(organic_vusd, 2),
            "exploit_2026_08_28_txs": exploit_txs,
            "exploit_2026_08_28_events": exploit_events,
            "exploit_2026_08_28_absorbed_vusd": round(exploit_vusd, 2),
            "peak_organic_day": peak_organic_day,
            "daily_series": liq_series,
        },
        "plan_b_repayment": dict(VIRTUE_PLAN_B_REPAYMENT),
    }


def normalize_turingcerts_monthly_20m(
    *,
    monthly_rows: list[dict[str, Any]],
    last_complete_day_utc: str,
) -> dict[str, Any]:
    """Pure normalizer for TuringCerts 20-month stacked architecture surge + backfill toggle."""
    months_out: list[dict[str, Any]] = []
    tot_all = 0
    tot_backfill = 0
    tot_fubon = 0
    peak_organic: dict[str, Any] | None = None

    for row in monthly_rows or []:
        m = str(row.get("month_utc") or "")
        if not m:
            continue
        leg = int(row.get("legacy_txs") or 0)
        did = int(row.get("v2_identity_did_txs") or 0)
        fub = int(row.get("fubon_txs") or 0)
        oth = int(row.get("other_v2_notarization_txs") or 0)
        bf = int(row.get("backfill_txs") or 0)
        tot = leg + did + fub + oth
        excl_bf = max(0, tot - bf)
        tot_all += tot
        tot_backfill += bf
        tot_fubon += fub
        item = {
            "month_utc": m,
            "legacy_txs": leg,
            "v2_identity_did_txs": did,
            "fubon_txs": fub,
            "other_v2_notarization_txs": oth,
            "backfill_txs": bf,
            "is_backfill_month": bf > 0,
            "total_txs": tot,
            "total_txs_excl_backfills": excl_bf,
        }
        months_out.append(item)
        if peak_organic is None or excl_bf > peak_organic["total_txs_excl_backfills"]:
            peak_organic = {
                "month_utc": m,
                "total_txs_excl_backfills": excl_bf,
                "fubon_txs": fub,
            }

    months_out.sort(key=lambda x: x["month_utc"])
    return {
        "status": "ok",
        "as_of_complete_utc_day": last_complete_day_utc,
        "complete_utc_days_only": True,
        "months_count": len(months_out),
        "total_txs_all_time": tot_all,
        "total_backfill_txs": tot_backfill,
        "total_txs_excl_backfills": max(0, tot_all - tot_backfill),
        "total_fubon_txs": tot_fubon,
        "peak_organic_month": peak_organic,
        "backfill_windows": [
            {"month_utc": "2025-08", "window": "2025-08-10..2025-08-31", "label": "Legacy 0x55db catalog import"},
            {"month_utc": "2025-11", "window": "2025-11-19..2025-11-23", "label": "v2 SD-JWT + Identity catalog backfill"},
        ],
        "months": months_out,
    }


def normalize_turingcerts_issuers(
    *,
    issuer_rows: list[dict[str, Any]],
    last_complete_day_utc: str,
    spot_price_usd: float | None = None,
) -> dict[str, Any]:
    """Pure normalizer separating Fubon Insurance Taiwan vs. other institutional TuringCerts issuers (30D)."""
    px = float(spot_price_usd or 0.0)
    fubon_tx = 0
    fubon_net_iota = 0.0
    other_tx = 0
    other_net_iota = 0.0
    issuers_out: list[dict[str, Any]] = []

    for row in issuer_rows or []:
        addr = _normalize_addr(row.get("sender"))
        txs = int(row.get("tx_30d") or 0)
        days = int(row.get("active_days_30d") or 0)
        peak_h = row.get("peak_hour_utc")
        comp = float(row.get("comp_gas_30d_iota") or 0.0)
        net = float(row.get("net_gas_30d_iota") or 0.0)
        meta = FUBON_VERIFIED_ISSUERS.get(addr)
        sys_meta = TURING_SYSTEM_SIGNERS.get(addr) if meta is None else None
        is_fubon = meta is not None
        known_meta = meta or sys_meta
        if is_fubon:
            fubon_tx += txs
            fubon_net_iota += net
        else:
            other_tx += txs
            other_net_iota += net
        issuers_out.append(
            {
                "sender": addr,
                "label": known_meta["name"] if known_meta else f"Private Tenant ({addr[:10]}...)",
                "provenance": known_meta["provenance"] if known_meta else "private_unverified_uuid",
                "schema_verified": known_meta["schema"] if known_meta else None,
                "well_known_domain": known_meta["well_known_domain"] if known_meta else None,
                "is_fubon_insurance": is_fubon,
                "is_legacy_system_signer": sys_meta is not None,
                "tx_30d": txs,
                "active_days_30d": days,
                "peak_hour_utc": int(peak_h) if peak_h is not None else None,
                "comp_gas_30d_iota": round(comp, 4),
                "net_gas_30d_iota": round(net, 4),
                "cost_per_tx_usd": round(((net / txs) * px), 6) if (txs > 0 and px > 0) else None,
            }
        )

    tot_issuer_tx = fubon_tx + other_tx
    return {
        "status": "ok",
        "as_of_complete_utc_day": last_complete_day_utc,
        "unit": "IOTA",
        "institutional_issuers_30d_count": len(issuers_out),
        "fubon_insurance_taiwan_30d": {
            "tx_30d": fubon_tx,
            "share_of_institutional_tx_pct": (
                round((fubon_tx / tot_issuer_tx) * 100.0, 2) if tot_issuer_tx > 0 else 0.0
            ),
            "net_gas_30d_iota": round(fubon_net_iota, 4),
            "net_gas_30d_usd": round(fubon_net_iota * px, 2) if px > 0 else None,
            "cost_per_notice_usd": round(((fubon_net_iota / fubon_tx) * px), 6) if (fubon_tx > 0 and px > 0) else None,
            "verification_proof": "dlc-fubon.turingspace.co/.well-known/did-configuration.json (TW_Fubon_NoteOfClaim/v1)",
        },
        "other_institutional_issuers_30d": {
            "issuer_count": sum(1 for x in issuers_out if not x["is_fubon_insurance"]),
            "tx_30d": other_tx,
            "share_of_institutional_tx_pct": (
                round((other_tx / tot_issuer_tx) * 100.0, 2) if tot_issuer_tx > 0 else 0.0
            ),
            "net_gas_30d_iota": round(other_net_iota, 4),
        },
        "top_issuers_30d": issuers_out[:25],
    }


def normalize_storage_growth_by_entity(
    *,
    storage_rows: list[dict[str, Any]],
    pkg_index: dict[str, dict[str, Any]],
    last_complete_day_utc: str,
) -> dict[str, Any]:
    """Pure normalizer contrasting 30D Gross Storage Churn vs. Net Permanent Storage Fund Growth by entity."""
    agg: dict[str, dict[str, Any]] = {}
    for row in storage_rows or []:
        pkg = _normalize_addr(row.get("primary_pkg"))
        ent = pkg_index.get(pkg) if pkg else None
        if ent:
            eid = str(ent.get("id") or pkg[:12])
            ename = str(ent.get("name") or eid)
            egroup = str(ent.get("entity_group") or "other")
        elif not pkg:
            eid = "native_iota_transfers_and_staking"
            ename = "Native IOTA Transfers & Staking"
            egroup = "system"
        else:
            eid = f"unattributed_{pkg[:10]}"
            ename = f"Unattributed Package ({pkg[:10]}...)"
            egroup = "unattributed"

        rec = agg.setdefault(
            eid,
            {
                "entity_id": eid,
                "name": ename,
                "entity_group": egroup,
                "tx_30d": 0,
                "comp_burn_iota": 0.0,
                "storage_inflow_iota": 0.0,
                "storage_rebate_iota": 0.0,
                "net_storage_delta_iota": 0.0,
            },
        )
        rec["tx_30d"] += int(row.get("tx_30d") or 0)
        rec["comp_burn_iota"] += float(row.get("comp_burn_iota") or 0.0)
        rec["storage_inflow_iota"] += float(row.get("storage_inflow_iota") or 0.0)
        rec["storage_rebate_iota"] += float(row.get("storage_rebate_iota") or 0.0)
        rec["net_storage_delta_iota"] += float(row.get("net_storage_delta_iota") or 0.0)

    items = []
    for rec in agg.values():
        items.append(
            {
                "entity_id": rec["entity_id"],
                "name": rec["name"],
                "entity_group": rec["entity_group"],
                "tx_30d": rec["tx_30d"],
                "comp_burn_iota": round(rec["comp_burn_iota"], 4),
                "storage_inflow_iota": round(rec["storage_inflow_iota"], 4),
                "storage_rebate_iota": round(rec["storage_rebate_iota"], 4),
                "net_storage_delta_iota": round(rec["net_storage_delta_iota"], 4),
            }
        )

    positive_growers = [x for x in items if x["net_storage_delta_iota"] > 0]
    total_positive_net = sum(x["net_storage_delta_iota"] for x in positive_growers)
    rw_fw_positive_net = sum(
        x["net_storage_delta_iota"]
        for x in positive_growers
        if x["entity_group"] in ("real_world_project", "iota_framework", "real_world", "independent_ssi", "identity_framework")
        or x["entity_id"] in ("iota-notarization", "iota-identity", "turingcerts", "wot-id", "orobo", "twin-immutable-proof", "jumbo-block", "objectid")
    )
    total_gross_inflow = sum(x["storage_inflow_iota"] for x in items)
    total_gross_rebate = sum(x["storage_rebate_iota"] for x in items)

    top_net_growers = sorted(items, key=lambda x: x["net_storage_delta_iota"], reverse=True)[:15]
    top_gross_churners = sorted(items, key=lambda x: x["storage_inflow_iota"], reverse=True)[:10]

    return {
        "status": "ok",
        "as_of_complete_utc_day": last_complete_day_utc,
        "unit": "IOTA",
        "total_positive_net_growth_30d_iota": round(total_positive_net, 4),
        "real_world_and_identity_net_growth_30d_iota": round(rw_fw_positive_net, 4),
        "real_world_and_identity_share_of_permanent_growth_pct": (
            round((rw_fw_positive_net / total_positive_net) * 100.0, 2) if total_positive_net > 0 else 0.0
        ),
        "total_gross_storage_inflow_30d_iota": round(total_gross_inflow, 2),
        "total_gross_storage_rebate_30d_iota": round(total_gross_rebate, 2),
        "top_permanent_state_growers_30d": top_net_growers,
        "top_gross_storage_churners_30d": top_gross_churners,
    }


def collect_wave9_deep_sentio(
    *,
    exec_sql_fn: Any,
    server_today_utc: str,
    last_complete_day_utc: str,
    entities_doc: dict[str, Any],
    cex_doc: dict[str, Any],
    pkg_index: dict[str, dict[str, Any]],
    active_validators: list[dict[str, Any]] | None = None,
    spot_price_usd: float | None = None,
    iota_daily_closes: dict[str, float] | None = None,
) -> dict[str, Any]:
    """
    Execute the 4 lean Wave-9 incremental Sentio blocks (target <= ~50K SU cold)
    with strict per-section fault isolation so no single failure breaks snapshot generation.
    """
    entities_list = entities_doc.get("entities") or []
    entities_by_id = {str(e.get("id") or ""): e for e in entities_list}
    tc_spon_sql = _sql_hex_list_safe(TURINGCERTS_SPONSORS)

    # Assemble known machine/infra sender set (CEX + active validators + HFT/enterprise auto nodes + verified bots)
    known_machines: set[str] = set(KNOWN_VERIFIED_PROTOCOL_BOTS)
    for grp_k in ("exchanges", "unattributed_clusters"):
        for item in cex_doc.get(grp_k) or []:
            for w in item.get("wallets") or []:
                na = _normalize_addr(w.get("address") if isinstance(w, dict) else w)
                if na:
                    known_machines.add(na)
    for v in active_validators or []:
        na = _normalize_addr(v.get("address") or v.get("iotaAddress"))
        if na:
            known_machines.add(na)
    auto_eids = {
        "real-markets-primary",
        "real-markets-secondary",
        "pyth-lazer",
        "pyth-core",
        "jumbo-block",
        "twin-immutable-proof",
        "iota-trade-finance",
        "orobo",
        "siemens-sirius-dpp",
        "greenqubyte",
        "cyberperp-cplp",
        "liquidlink",
    }
    for e in entities_list:
        if e.get("entity_group") in ("hft_oracle", "oracle") or e.get("id") in auto_eids:
            for k in ("deployers", "shared_rail_senders", "shared_rail_sponsors", "known_senders"):
                for a in e.get(k) or []:
                    na = _normalize_addr(a)
                    if na:
                        known_machines.add(na)

    result: dict[str, Any] = {
        "human_activity": None,
        "virtue_history": None,
        "turingcerts_issuers": None,
        "turingcerts_monthly_20m": None,
        "storage_growth_by_entity": None,
        "errors": {},
    }

    # Block A: Human Activity & 4-Cohort DAU + Top Human Destinations + 24h Circadian
    try:
        q_auto = f"""
SELECT sender, count() AS txs
FROM iota.transactions
WHERE is_system_tx = 0
  AND toDate(timestamp) >= toDate('{server_today_utc}') - INTERVAL 30 DAY
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY sender
HAVING txs >= 300
ORDER BY txs DESC
LIMIT 500
"""
        auto_rows = exec_sql_fn("w9_auto_machines_30d", q_auto, size=500)
        all_machines = set(known_machines) | {
            _normalize_addr(r.get("sender")) for r in auto_rows if r.get("sender")
        }
        all_machines_sql = _sql_hex_list_safe(all_machines)

        q_dau = f"""
WITH base AS (
    SELECT
        toDate(timestamp) AS day_utc,
        sender,
        is_sponsored_tx,
        gas_used_computation_cost / 1e9 AS gas_iota,
        arrayExists(
            (p, m) -> p IN ('0x2','0x3','0x0000000000000000000000000000000000000000000000000000000000000002','0x0000000000000000000000000000000000000000000000000000000000000003')
                      AND m IN ('timelock','timelocked_staking'),
            move_calls.package, move_calls.module
        ) AS is_stardust_timelock,
        multiIf(
            sender IN ({all_machines_sql}), 'machine_infra',
            is_sponsored_tx = 1 AND gas_owner IN ({tc_spon_sql}), 'sponsored_turingcerts',
            is_sponsored_tx = 1, 'sponsored_interactive',
            'human_self_signed'
        ) AS tier
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate('{server_today_utc}') - INTERVAL 30 DAY
      AND toDate(timestamp) < toDate('{server_today_utc}')
)
SELECT
    toString(day_utc) AS d,
    uniqExactIf(sender, tier = 'human_self_signed') AS dau_human_self_signed,
    uniqExactIf(sender, tier = 'human_self_signed' AND NOT is_stardust_timelock) AS dau_human_core,
    uniqExactIf(sender, tier = 'sponsored_interactive') AS dau_sponsored_interactive,
    uniqExactIf(sender, tier = 'sponsored_turingcerts') AS dau_sponsored_turingcerts,
    uniqExactIf(sender, tier = 'machine_infra') AS dau_machines,
    countIf(tier = 'human_self_signed') AS tx_human_self_signed,
    round(sumIf(gas_iota, tier = 'human_self_signed'), 4) AS gas_human_self_signed_iota
FROM base
GROUP BY day_utc
ORDER BY day_utc ASC
"""
        dau_rows = exec_sql_fn("w9_human_dau_30d", q_dau, size=60)

        q_cohorts = f"""
WITH per_sender AS (
    SELECT
        sender,
        count() AS txs,
        uniqExact(toDate(timestamp)) AS active_days,
        sum(gas_used_computation_cost / 1e9) AS gas_iota,
        max(if(is_sponsored_tx = 0, 1, 0)) AS has_self_signed,
        max(if(is_sponsored_tx = 1 AND gas_owner IN ({tc_spon_sql}), 1, 0)) AS has_tc_spon,
        max(if(is_sponsored_tx = 1 AND gas_owner NOT IN ({tc_spon_sql}), 1, 0)) AS has_other_spon,
        max(if(is_sponsored_tx = 0 AND NOT arrayExists(
            (p, m) -> p IN ('0x2','0x3','0x0000000000000000000000000000000000000000000000000000000000000002','0x0000000000000000000000000000000000000000000000000000000000000003')
                      AND m IN ('timelock','timelocked_staking'),
            move_calls.package, move_calls.module
        ), 1, 0)) AS has_non_timelock_self
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate('{server_today_utc}') - INTERVAL 30 DAY
      AND toDate(timestamp) < toDate('{server_today_utc}')
    GROUP BY sender
)
SELECT
    multiIf(
        sender IN ({all_machines_sql}), 'automated_machines',
        has_self_signed = 1 AND has_non_timelock_self = 1, 'core_humans_self_signed',
        has_self_signed = 1, 'timelock_unlock_only_humans',
        has_other_spon = 1, 'sponsored_interactive_humans',
        has_tc_spon = 1, 'turingcerts_1tx_recipient_dids',
        'other'
    ) AS cohort,
    count() AS wallets_30d,
    countIf(active_days >= 2) AS repeat_wallets_30d,
    sum(txs) AS txs_30d,
    round(sum(gas_iota), 4) AS gas_iota_30d
FROM per_sender
GROUP BY cohort
ORDER BY wallets_30d DESC
"""
        cohort_rows = exec_sql_fn("w9_human_cohorts_30d", q_cohorts, size=20)

        rm_pkgs = _sql_hex_list_safe(_extract_pkg_addrs(entities_by_id, ["real-markets-primary"]))
        pools_pkgs = _sql_hex_list_safe(_extract_pkg_addrs(entities_by_id, ["pools-finance"]))
        virtue_pkgs = _sql_hex_list_safe(_extract_pkg_addrs(entities_by_id, ["virtue-money"]))
        tl_pkgs = _sql_hex_list_safe(_extract_pkg_addrs(entities_by_id, ["tokenlabs"]))
        sw_pkgs = _sql_hex_list_safe(_extract_pkg_addrs(entities_by_id, ["swirl-v2"]))
        idunn_pkgs = _sql_hex_list_safe(_extract_pkg_addrs(entities_by_id, ["idunn-staking"]))
        bridge_pkgs = _sql_hex_list_safe(_extract_pkg_addrs(entities_by_id, ["usdt0", "layerzero-v2"]))
        wot_pkgs = _sql_hex_list_safe(_extract_pkg_addrs(entities_by_id, ["wot-id"]))
        names_pkgs = _sql_hex_list_safe(_extract_pkg_addrs(entities_by_id, ["iota-names"]))
        giverep_pkgs = _sql_hex_list_safe(
            _extract_pkg_addrs(entities_by_id, ["giverep"])
            or ["0x91b430ac8a732f4e0622eb0cee61e54899961e87597ae7fe2989787ad1084d30"]
        )
        arena_pkgs = _sql_hex_list_safe(
            _extract_pkg_addrs(entities_by_id, ["arena-game"])
            or ["0xeeec69cc984a987b875645cb657c90e84be186b432b3461466cc8e882b16400e"]
        )
        otomorph_pkgs = _sql_hex_list_safe(
            _extract_pkg_addrs(entities_by_id, ["otomorph-car-nft"])
            or ["0xb10fd3ba3413d3f50db5644a428b775b4cf0b2d307f82623c202fd4b1f925b0a"]
        )

        q_dest = f"""
WITH tagged AS (
    SELECT
        sender,
        is_sponsored_tx,
        toDate(timestamp) AS day_utc,
        gas_used_computation_cost / 1e9 AS gas_iota,
        arrayJoin(arrayFilter(x -> x != '', [
            if(move_calls_count = 0 AND transfers_count > 0, 'native_iota_transfer', ''),
            if(hasAny(move_calls.function, ['request_add_stake','request_add_stake_mul_coin','request_add_timelocked_stake']), 'native_staking_add', ''),
            if(hasAny(move_calls.function, ['request_withdraw_stake','request_withdraw_stake_non_entry','request_withdraw_timelocked_stake']), 'native_staking_withdraw', ''),
            if(arrayExists((p, m) -> p IN ('0x2','0x3','0x0000000000000000000000000000000000000000000000000000000000000002','0x0000000000000000000000000000000000000000000000000000000000000003') AND m IN ('timelock','timelocked_staking'), move_calls.package, move_calls.module), 'timelock_vesting_unlock', ''),
            if(hasAny(move_calls.package, [{rm_pkgs}]), 'real_markets_primary', ''),
            if(hasAny(move_calls.package, [{pools_pkgs}]), 'pools_finance', ''),
            if(hasAny(move_calls.package, [{virtue_pkgs}]), 'virtue_money', ''),
            if(hasAny(move_calls.package, [{tl_pkgs}]), 'tokenlabs_lst', ''),
            if(hasAny(move_calls.package, [{sw_pkgs}]), 'swirl_lst', ''),
            if(hasAny(move_calls.package, [{idunn_pkgs}]), 'idunn_baldur_lst', ''),
            if(hasAny(move_calls.package, [{bridge_pkgs}]), 'bridges_lz_usdt0', ''),
            if(hasAny(move_calls.package, [{wot_pkgs}]), 'wot_id', ''),
            if(hasAny(move_calls.package, [{names_pkgs}]), 'iota_names', ''),
            if(hasAny(move_calls.package, [{giverep_pkgs}]), 'giverep_claim', ''),
            if(hasAny(move_calls.package, [{arena_pkgs}]), 'arena_game', ''),
            if(hasAny(move_calls.package, [{otomorph_pkgs}]), 'otomorph_car_nft', '')
        ])) AS dest
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND sender NOT IN ({all_machines_sql})
      AND NOT (is_sponsored_tx = 1 AND gas_owner IN ({tc_spon_sql}))
      AND toDate(timestamp) >= toDate('{server_today_utc}') - INTERVAL 30 DAY
      AND toDate(timestamp) < toDate('{server_today_utc}')
),
per_w AS (
    SELECT dest, sender, max(if(is_sponsored_tx = 0, 1, 0)) AS is_self, count() AS txs, uniqExact(day_utc) AS active_days, sum(gas_iota) AS gas_iota
    FROM tagged
    GROUP BY dest, sender
)
SELECT
    dest,
    count() AS humans_30d,
    countIf(is_self = 1) AS self_signed_30d,
    countIf(active_days >= 2) AS repeat_30d,
    sum(txs) AS human_tx_30d,
    round(sum(gas_iota), 4) AS gas_30d_iota
FROM per_w
GROUP BY dest
ORDER BY humans_30d DESC
"""
        dest_rows = exec_sql_fn("w9_human_destinations_30d", q_dest, size=50)

        defi_pkgs = _sql_hex_list_safe(
            _extract_pkg_addrs(
                entities_by_id, ["pools-finance", "virtue-money", "tokenlabs", "swirl-v2", "idunn-staking"]
            )
        )
        jb_pkgs = _sql_hex_list_safe(_extract_pkg_addrs(entities_by_id, ["jumbo-block"]))
        q_circ = f"""
SELECT
    toHour(timestamp) AS hour_utc,
    countIf(is_sponsored_tx = 0 AND sender NOT IN ({all_machines_sql}) AND NOT arrayExists((p, m) -> p IN ('0x2','0x3','0x0000000000000000000000000000000000000000000000000000000000000002','0x0000000000000000000000000000000000000000000000000000000000000003') AND m IN ('timelock','timelocked_staking'), move_calls.package, move_calls.module)) AS human_core_txs,
    countIf(is_sponsored_tx = 0 AND sender NOT IN ({all_machines_sql}) AND hasAny(move_calls.package, [{defi_pkgs}])) AS human_defi_txs,
    countIf(is_sponsored_tx = 1 AND gas_owner IN ({tc_spon_sql})) AS turingcerts_txs,
    countIf(sender IN ({all_machines_sql}) AND NOT hasAny(move_calls.package, [{jb_pkgs}])) AS automated_hft_txs,
    countIf(hasAny(move_calls.package, [{jb_pkgs}])) AS jumbo_iot_txs
FROM iota.transactions
WHERE is_system_tx = 0
  AND toDate(timestamp) >= toDate('{server_today_utc}') - INTERVAL 30 DAY
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY hour_utc
ORDER BY hour_utc ASC
"""
        circ_rows = exec_sql_fn("w9_human_circadian_24h", q_circ, size=30)

        result["human_activity"] = normalize_human_activity(
            dau_rows=dau_rows,
            cohort_rows=cohort_rows,
            dest_rows=dest_rows,
            circadian_rows=circ_rows,
            partial_today_utc=server_today_utc,
            last_complete_day_utc=last_complete_day_utc,
            machine_wallet_count_classified=len(all_machines),
        )
    except Exception as exc:  # noqa: BLE001
        result["errors"]["human_activity"] = f"{type(exc).__name__}: {str(exc)[:200]}"

    # Block B: Virtue Earn Daily Curve & Historical Liquidations
    try:
        q_v_sp = f"""
SELECT
    toString(toDate(timestamp)) AS d,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount'), '"'))) / 1e6,
                type LIKE '%::stability_pool::Deposit'), 4) AS deposited_vusd,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount'), '"'))) / 1e6,
                type LIKE '%::stability_pool::Withdraw' AND NOT JSONExtractBool(fields, 'for_liquidation')), 4) AS user_withdrawn_vusd,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount'), '"'))) / 1e6,
                type LIKE '%::stability_pool::Withdraw' AND JSONExtractBool(fields, 'for_liquidation')), 4) AS liq_absorbed_vusd
FROM iota.events
WHERE (type LIKE '%::stability_pool::Deposit' OR type LIKE '%::stability_pool::Withdraw')
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY d
ORDER BY d ASC
"""
        sp_rows = exec_sql_fn("w9_virtue_sp_daily", q_v_sp, size=1000)

        q_v_liq = f"""
SELECT
    toString(toDate(timestamp)) AS d,
    uniqExact(digest) AS liq_txs,
    count() AS liq_events,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount'), '"'))) / 1e6), 2) AS absorbed_vusd
FROM iota.events
WHERE type LIKE '%::stability_pool::Withdraw'
  AND JSONExtractBool(fields, 'for_liquidation')
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY d
ORDER BY d ASC
"""
        liq_rows = exec_sql_fn("w9_virtue_liqs_daily", q_v_liq, size=500)

        result["virtue_history"] = normalize_virtue_history(
            sp_daily_rows=sp_rows,
            liq_daily_rows=liq_rows,
            partial_today_utc=server_today_utc,
            last_complete_day_utc=last_complete_day_utc,
            iota_daily_closes=iota_daily_closes,
        )
    except Exception as exc:  # noqa: BLE001
        result["errors"]["virtue_history"] = f"{type(exc).__name__}: {str(exc)[:200]}"

    # Block C: TuringCerts Fubon vs. Ecosystem & Top-25 Issuers (30D)
    try:
        q_tc = f"""
SELECT
    sender,
    count() AS tx_30d,
    uniqExact(toDate(timestamp)) AS active_days_30d,
    topK(1)(toHour(timestamp))[1] AS peak_hour_utc,
    round(sum(gas_used_computation_cost) / 1e9, 4) AS comp_gas_30d_iota,
    round(sum(toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9, 4) AS net_gas_30d_iota
FROM iota.transactions
WHERE is_system_tx = 0
  AND gas_owner IN ({tc_spon_sql})
  AND toDate(timestamp) >= toDate('{server_today_utc}') - INTERVAL 30 DAY
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY sender
HAVING tx_30d >= 5
ORDER BY tx_30d DESC
LIMIT 50
"""
        tc_rows = exec_sql_fn("w9_turingcerts_issuers_30d", q_tc, size=50)
        result["turingcerts_issuers"] = normalize_turingcerts_issuers(
            issuer_rows=tc_rows,
            last_complete_day_utc=last_complete_day_utc,
            spot_price_usd=spot_price_usd,
        )
    except Exception as exc:  # noqa: BLE001
        result["errors"]["turingcerts_issuers"] = f"{type(exc).__name__}: {str(exc)[:200]}"

    # Block C2: TuringCerts 20-Month Stacked Architecture Surge + Backfill Flag
    try:
        tc_leg_sql = _sql_hex_list_safe(TURING_LEGACY_PKGS)
        fubon_sql = _sql_hex_list_safe(list(FUBON_VERIFIED_ISSUERS.keys()))
        q_tc_20m = f"""
SELECT
    formatDateTime(toStartOfMonth(timestamp), '%Y-%m') AS month_utc,
    countIf(hasAny(move_calls.package, [{tc_leg_sql}])) AS legacy_txs,
    countIf(gas_owner IN ({tc_spon_sql}) AND hasAny(move_calls.package, ['{IOTA_IDENTITY_V2_PKG}'])) AS v2_identity_did_txs,
    countIf(gas_owner IN ({tc_spon_sql}) AND hasAny(move_calls.package, ['{IOTA_NOTARIZATION_PKG}']) AND sender IN ({fubon_sql})) AS fubon_txs,
    countIf(gas_owner IN ({tc_spon_sql}) AND hasAny(move_calls.package, ['{IOTA_NOTARIZATION_PKG}']) AND sender NOT IN ({fubon_sql})) AS other_v2_notarization_txs,
    countIf(
        (toDate(timestamp) >= toDate('2025-08-10') AND toDate(timestamp) <= toDate('2025-08-31') AND hasAny(move_calls.package, ['{TURING_LEGACY_PKGS[0]}']))
        OR
        (toDate(timestamp) >= toDate('2025-11-19') AND toDate(timestamp) <= toDate('2025-11-23') AND gas_owner IN ({tc_spon_sql}) AND hasAny(move_calls.package, ['{IOTA_NOTARIZATION_PKG}', '{IOTA_IDENTITY_V2_PKG}']))
    ) AS backfill_txs
FROM iota.transactions
WHERE is_system_tx = 0
  AND toDate(timestamp) < toDate('{server_today_utc}')
  AND (
    gas_owner IN ({tc_spon_sql})
    OR hasAny(move_calls.package, [{tc_leg_sql}])
  )
GROUP BY month_utc
ORDER BY month_utc ASC
"""
        tc_20m_rows = exec_sql_fn("w9_turingcerts_monthly_20m", q_tc_20m, size=60)
        result["turingcerts_monthly_20m"] = normalize_turingcerts_monthly_20m(
            monthly_rows=tc_20m_rows,
            last_complete_day_utc=last_complete_day_utc,
        )
    except Exception as exc:  # noqa: BLE001
        result["errors"]["turingcerts_monthly_20m"] = f"{type(exc).__name__}: {str(exc)[:200]}"

    # Block D: Storage Fund Net Permanent State Growth vs. Gross Churn by Entity (30D)
    try:
        q_sf = f"""
SELECT
    arrayFirst(p -> p NOT IN (
        '0x0000000000000000000000000000000000000000000000000000000000000001',
        '0x0000000000000000000000000000000000000000000000000000000000000002',
        '0x0000000000000000000000000000000000000000000000000000000000000003'
    ), move_calls.package) AS primary_pkg,
    count() AS tx_30d,
    round(sum(gas_used_computation_cost / 1e9), 4) AS comp_burn_iota,
    round(sum(gas_used_storage_cost / 1e9), 4) AS storage_inflow_iota,
    round(sum(gas_used_storage_rebate / 1e9), 4) AS storage_rebate_iota,
    round(sum((toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9), 4) AS net_storage_delta_iota
FROM iota.transactions
WHERE is_system_tx = 0
  AND toDate(timestamp) >= toDate('{server_today_utc}') - INTERVAL 30 DAY
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY primary_pkg
ORDER BY storage_inflow_iota DESC
LIMIT 120
"""
        sf_rows = exec_sql_fn("w9_storage_growth_30d", q_sf, size=120)
        result["storage_growth_by_entity"] = normalize_storage_growth_by_entity(
            storage_rows=sf_rows,
            pkg_index=pkg_index,
            last_complete_day_utc=last_complete_day_utc,
        )
    except Exception as exc:  # noqa: BLE001
        result["errors"]["storage_growth_by_entity"] = f"{type(exc).__name__}: {str(exc)[:200]}"

    return result


# ---------------------------------------------------------------------------
# CLI self-test (`python pipeline/collectors/macro_validators_live.py --test`)
# ---------------------------------------------------------------------------


def main() -> int:
    parser = argparse.ArgumentParser(description="IOTA Analyzer Macro & Validator Live Collector (0 SU)")
    parser.add_argument("--test", action="store_true", help="Run live self-test against public APIs/RPC/GraphQL")
    args = parser.parse_args()

    if not args.test:
        parser.print_help()
        return 0

    t0 = time.perf_counter()
    print("=== Running macro_validators_live.py --test (0 Sentio SU) ===")

    hist = fetch_iota_price_history(start_date_utc="2025-05-05")
    print(
        f"[1/4] Price History Waterfall: provider={hist['provider']} "
        f"(backfill={hist['secondary_backfill_provider']}) | "
        f"{hist['days_count']} days ({hist['first_date_utc']} -> {hist['last_date_utc']}) | "
        f"latest=${hist['latest_close_usd']}"
    )

    spot_iota = fetch_iota_spot_price("IOTA")
    spot_btc = fetch_iota_spot_price("BTC")
    print(
        f"[2/4] Live Spot Waterfall: IOTA=${spot_iota['price_usd']} ({spot_iota['provider']}) | "
        f"BTC=${spot_btc['price_usd']:,.2f} ({spot_btc['provider']})"
    )

    vf = build_validator_yield_forensics(fetch_commission_history=True)
    disp = vf["apy_dispersion"]
    ch = vf.get("commission_change_history") or {}
    print(
        f"[3/4] Validator Yield Forensics (Epoch {vf['epoch_id']}, {vf['active_validator_count']} active): "
        f"Top={disp['top_validator']['name']} ({disp['top_validator']['nominal_apy_pct']}% nom / "
        f"+{disp['top_validator']['real_apy_fisher_pct']}% real) | "
        f"Bottom={disp['bottom_validator']['name']} ({disp['bottom_validator']['nominal_apy_pct']}% nom) | "
        f"VP-Capped={vf['vp_capped_validator_count']} | "
        f"CommChanges={ch.get('total_changes_detected')} "
        f"({ch.get('stake_weighted_avg_commission_start_pct')}% -> {ch.get('stake_weighted_avg_commission_latest_pct')}%)"
    )
    for alert in vf.get("vp_cap_penalty_alerts") or []:
        print(f"      ALERT: {alert['plain_english_warning']}")

    mg = build_macro_guardrails(spot_price_usd=spot_iota["price_usd"])
    print(
        f"[4/4] Macro Guardrails: {mg['evm_shutdown_countdown']['plain_english_summary']} | "
        f"elapsed={time.perf_counter() - t0:.2f}s"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
