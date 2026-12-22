#!/usr/bin/env python3
"""
IOTA Analyzer — Sentio Live API Discovery, Schema Inspection & 30-Day Rollup Verifier

Security & accounting invariants:
  - Loads SENTIO_API_KEY exclusively from local gitignored `.env` (or process env).
  - Never prints, logs, or writes the API key or raw auth headers anywhere.
  - Scrubs any accidental occurrence of the API key value from all strings/outputs.
  - All native IOTA token amounts are strictly normalized to whole `IOTA` (divided by 1e9).
  - Never emits forbidden sub-unit or scaled-unit names (nIOTA/mIOTA/kIOTA/MIOTA/GIOTA/TIOTA).
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import yaml

REPO_ROOT = Path(__file__).resolve().parent.parent
ENV_PATH = REPO_ROOT / ".env"
REGISTRY_DIR = REPO_ROOT / "registry"
DATA_DIR = REPO_ROOT / "data"
OUTPUT_PATH = DATA_DIR / "sentio_snapshot.json"

DEFAULT_BASE_URL = "https://app.sentio.xyz/api/v1"
FORBIDDEN_UNIT_RE = re.compile(r"(?i)\b[nkmgt]iota\b")


def load_dotenv(env_path: Path) -> dict[str, str]:
    """Minimal stdlib .env loader (never echoes values)."""
    loaded: dict[str, str] = {}
    if not env_path.exists():
        return loaded
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip().strip('"').strip("'")
        loaded[key] = val
        if key not in os.environ:
            os.environ[key] = val
    return loaded


def sql_str_list(items: list[str]) -> str:
    """Format a validated hex/string list for ClickHouse SQL array or IN clause."""
    cleaned: list[str] = []
    for item in items:
        s = item.strip().lower()
        if not re.fullmatch(r"0x[0-9a-f]+", s):
            raise ValueError(f"Unexpected non-hex address/package ID: {item!r}")
        cleaned.append(f"'{s}'")
    return ", ".join(cleaned)


class SentioClient:
    """Thin stdlib HTTP client for Sentio REST API with strict secret redaction."""

    def __init__(self, api_key: str, base_url: str = DEFAULT_BASE_URL, timeout: int = 120) -> None:
        if not api_key:
            raise ValueError("SENTIO_API_KEY is missing. Populate .env first.")
        self._api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    def redact(self, text: str) -> str:
        if self._api_key and self._api_key in text:
            return text.replace(self._api_key, "[REDACTED]")
        return text

    def request_json(
        self,
        method: str,
        url: str,
        payload: dict[str, Any] | None = None,
    ) -> tuple[int, Any]:
        headers = {
            "Accept": "application/json",
            "User-Agent": "iota-analyzer/0.1",
            "api-key": self._api_key,
        }
        data = None
        if payload is not None:
            headers["Content-Type"] = "application/json"
            data = json.dumps(payload).encode("utf-8")

        req = urllib.request.Request(url=url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                raw = self.redact(resp.read().decode("utf-8", errors="replace"))
                try:
                    return resp.status, json.loads(raw)
                except json.JSONDecodeError:
                    return resp.status, {"raw_text": raw[:500]}
        except urllib.error.HTTPError as exc:
            raw = self.redact(exc.read().decode("utf-8", errors="replace"))
            try:
                body = json.loads(raw)
            except json.JSONDecodeError:
                body = {"raw_text": raw[:500]}
            return exc.code, body
        except Exception as exc:
            return 0, {"error": self.redact(str(exc))}

    def get_me(self) -> tuple[int, Any]:
        return self.request_json("GET", f"{self.base_url}/users/me")

    def list_projects(self) -> tuple[int, list[dict[str, Any]]]:
        st, body = self.request_json("GET", f"{self.base_url}/projects")
        projects: list[dict[str, Any]] = []
        if isinstance(body, dict):
            for bucket in ("projects", "sharedProjects", "orgProjects"):
                for item in body.get(bucket) or []:
                    if isinstance(item, dict) and item.get("slug"):
                        projects.append(
                            {
                                "owner": str(item.get("ownerName") or ""),
                                "slug": str(item.get("slug") or ""),
                                "id": str(item.get("id") or ""),
                                "display_name": str(item.get("displayName") or ""),
                                "visibility": str(item.get("visibility") or ""),
                            }
                        )
        return st, projects

    def list_tables(self, owner: str, slug: str) -> tuple[int, Any]:
        """Fetch live table & column catalog (zero SQL compute cost)."""
        url = f"{self.base_url}/analytics/{urllib.parse.quote(owner)}/{urllib.parse.quote(slug)}/sql/tables"
        return self.request_json("GET", url)

    def execute_sql(
        self,
        owner: str,
        slug: str,
        sql: str,
        size: int = 2000,
        engine: str = "DEFAULT",
    ) -> dict[str, Any]:
        """Execute a synchronous SQL query against Sentio's analytics endpoint."""
        url = f"{self.base_url}/analytics/{urllib.parse.quote(owner)}/{urllib.parse.quote(slug)}/sql/execute"
        payload: dict[str, Any] = {
            "sqlQuery": {
                "sql": sql,
                "size": size,
            },
            "version": 0,
        }
        if engine and engine != "DEFAULT":
            payload["sqlQuery"]["engine"] = engine
        status, body = self.request_json("POST", url, payload=payload)
        if not isinstance(body, dict):
            return {"http_status": status, "error": f"Unexpected response: {body}", "rows": [], "runtime_cost_su": 0}
        rows = (body.get("result") or {}).get("rows") or []
        su_raw = body.get("runtimeCost") or "0"
        try:
            su_val = int(su_raw)
        except (ValueError, TypeError):
            su_val = 0
        compute_stats = body.get("computeStats") or {}
        return {
            "http_status": status,
            "error": body.get("error"),
            "runtime_cost_su": su_val,
            "compute_cost_ms": int(compute_stats.get("computeCostMs") or 0),
            "is_cached": bool(compute_stats.get("isCached")),
            "row_count": len(rows),
            "rows": rows,
        }


def load_registries() -> tuple[dict[str, dict[str, Any]], dict[str, Any]]:
    entities_doc = yaml.safe_load((REGISTRY_DIR / "entities.yaml").read_text(encoding="utf-8"))
    cex_doc = yaml.safe_load((REGISTRY_DIR / "cex_wallets.yaml").read_text(encoding="utf-8"))
    entities_by_id = {e["id"]: e for e in entities_doc.get("entities", [])}
    return entities_by_id, cex_doc


def entity_pkgs(entities: dict[str, dict[str, Any]], *entity_ids: str) -> list[str]:
    pkgs: list[str] = []
    seen: set[str] = set()
    for eid in entity_ids:
        ent = entities.get(eid) or {}
        for p in ent.get("packages") or []:
            addr = str(p.get("address", "")).strip().lower()
            if addr and addr not in seen:
                seen.add(addr)
                pkgs.append(addr)
    return pkgs


def build_rollup_queries(entities: dict[str, dict[str, Any]], cex_doc: dict[str, Any], days: int = 30) -> dict[str, str]:
    # Package lists straight from registry/entities.yaml
    real_markets_primary_pkgs = entity_pkgs(entities, "real-markets-primary")
    real_markets_secondary_pkgs = entity_pkgs(entities, "real-markets-secondary")
    real_markets_all_pkgs = entity_pkgs(entities, "real-markets-primary", "real-markets-secondary")
    pyth_lazer_pkgs = entity_pkgs(entities, "pyth-lazer")
    pyth_core_pkgs = entity_pkgs(entities, "pyth-core")
    pyth_all_pkgs = entity_pkgs(entities, "pyth-lazer", "pyth-core")

    iota_notarization_pkgs = entity_pkgs(entities, "iota-notarization")
    iota_identity_pkgs = entity_pkgs(entities, "iota-identity")
    turingcerts_pkgs = entity_pkgs(entities, "turingcerts")
    twin_pkgs = entity_pkgs(entities, "twin-immutable-proof")
    objectid_pkgs = entity_pkgs(entities, "objectid")
    tlip_pkgs = entity_pkgs(entities, "tlip")
    wot_id_pkgs = entity_pkgs(entities, "wot-id")
    other_rw_pkgs = entity_pkgs(entities, "iota-hierarchies", "iota-traceability", "seedlot", "bolt-earth-realfi")

    salus_deployer = str((entities["salus-platform"].get("deployers") or [""])[0]).strip().lower()
    salus_sample_pkgs = entity_pkgs(entities, "salus-platform")

    pools_pkgs = entity_pkgs(entities, "pools-finance")
    virtue_pkgs = entity_pkgs(entities, "virtue-money")
    swirl_pkgs = entity_pkgs(entities, "swirl-v2")
    tokenlabs_pkgs = entity_pkgs(entities, "tokenlabs")
    echo_pkgs = entity_pkgs(entities, "echo-ibtc")
    bridge_pkgs = entity_pkgs(entities, "usdt0", "layerzero-v2", "wormhole-core")
    iota_names_pkgs = entity_pkgs(entities, "iota-names")

    # Query A: Bounded 30-day daily rollup (mutually exclusive primary source classification + 4-tier breakdown)
    daily_signal_sql = f"""
WITH classified AS (
    SELECT
        toDate(timestamp) AS day_utc,
        is_system_tx,
        is_sponsored_tx,
        kind,
        gas_used_computation_cost / 1e9 AS tx_gas_burned_iota,
        (toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9 AS tx_net_gas_iota,
        multiIf(
            is_system_tx = 1 AND startsWith(kind, 'ConsensusCommitPrologue'), 'system_consensus_prologue',
            is_system_tx = 1 AND kind = 'RandomnessStateUpdate', 'system_randomness_update',
            is_system_tx = 1, 'system_other',
            hasAny(move_calls.package, [{sql_str_list(real_markets_primary_pkgs)}]), 'real_markets_primary',
            hasAny(move_calls.package, [{sql_str_list(real_markets_secondary_pkgs)}]), 'real_markets_secondary',
            hasAny(move_calls.package, [{sql_str_list(pyth_all_pkgs)}]), 'pyth_standalone',
            sender = '{salus_deployer}' OR hasAny(move_calls.package, [{sql_str_list(salus_sample_pkgs)}]), 'salus_platform',
            hasAny(move_calls.package, [{sql_str_list(iota_notarization_pkgs)}]), 'iota_notarization',
            hasAny(move_calls.package, [{sql_str_list(iota_identity_pkgs)}]), 'iota_identity',
            hasAny(move_calls.package, [{sql_str_list(turingcerts_pkgs)}]), 'turingcerts',
            hasAny(move_calls.package, [{sql_str_list(twin_pkgs)}]), 'twin_immutable_proof',
            hasAny(move_calls.package, [{sql_str_list(objectid_pkgs)}]), 'objectid',
            hasAny(move_calls.package, [{sql_str_list(tlip_pkgs)}]), 'tlip',
            hasAny(move_calls.package, [{sql_str_list(wot_id_pkgs)}]), 'wot_id',
            hasAny(move_calls.package, [{sql_str_list(other_rw_pkgs)}]), 'other_real_world',
            hasAny(move_calls.package, [{sql_str_list(pools_pkgs)}]), 'pools_finance',
            hasAny(move_calls.package, [{sql_str_list(virtue_pkgs)}]), 'virtue_money',
            hasAny(move_calls.package, [{sql_str_list(swirl_pkgs)}]), 'swirl_v2',
            hasAny(move_calls.package, [{sql_str_list(tokenlabs_pkgs)}]), 'tokenlabs',
            hasAny(move_calls.package, [{sql_str_list(echo_pkgs)}]), 'echo_ibtc',
            hasAny(move_calls.package, [{sql_str_list(bridge_pkgs)}]), 'bridges_usdt0',
            hasAny(move_calls.package, [{sql_str_list(iota_names_pkgs)}]), 'iota_names',
            'other_defi_native'
        ) AS source_bucket
    FROM iota.transactions
    WHERE timestamp >= now() - INTERVAL {days} DAY
)
SELECT
    toString(day_utc) AS day_utc,
    count() AS total_tx,
    countIf(is_system_tx = 1) AS tier1_system_tx,
    countIf(source_bucket = 'system_consensus_prologue') AS system_consensus_prologue_tx,
    countIf(source_bucket = 'system_randomness_update') AS system_randomness_update_tx,
    countIf(source_bucket = 'system_other') AS system_other_tx,
    countIf(is_system_tx = 0) AS fee_paying_ptb_tx,
    countIf(source_bucket IN ('real_markets_primary', 'real_markets_secondary', 'pyth_standalone')) AS tier2_hft_perps_tx,
    countIf(source_bucket IN ('pools_finance', 'virtue_money', 'swirl_v2', 'tokenlabs', 'echo_ibtc', 'bridges_usdt0', 'iota_names', 'other_defi_native')) AS tier3_organic_defi_tx,
    countIf(source_bucket IN ('salus_platform', 'iota_notarization', 'iota_identity', 'turingcerts', 'twin_immutable_proof', 'objectid', 'tlip', 'wot_id', 'other_real_world')) AS tier4_real_world_tx,
    countIf(source_bucket = 'real_markets_primary') AS real_markets_primary_tx,
    countIf(source_bucket = 'real_markets_secondary') AS real_markets_secondary_tx,
    countIf(source_bucket = 'pyth_standalone') AS pyth_standalone_tx,
    countIf(source_bucket = 'iota_notarization') AS iota_notarization_tx,
    countIf(source_bucket = 'iota_identity') AS iota_identity_tx,
    countIf(source_bucket = 'turingcerts') AS turingcerts_tx,
    countIf(source_bucket = 'twin_immutable_proof') AS twin_tx,
    countIf(source_bucket = 'objectid') AS objectid_tx,
    countIf(source_bucket = 'salus_platform') AS salus_tx,
    countIf(source_bucket = 'tlip') AS tlip_tx,
    countIf(source_bucket = 'wot_id') AS wot_id_tx,
    countIf(source_bucket = 'other_real_world') AS other_real_world_tx,
    countIf(source_bucket = 'pools_finance') AS pools_tx,
    countIf(source_bucket = 'virtue_money') AS virtue_tx,
    countIf(source_bucket = 'swirl_v2') AS swirl_tx,
    countIf(source_bucket = 'tokenlabs') AS tokenlabs_tx,
    countIf(source_bucket = 'echo_ibtc') AS echo_ibtc_tx,
    countIf(source_bucket = 'bridges_usdt0') AS bridges_usdt0_tx,
    countIf(source_bucket = 'iota_names') AS iota_names_tx,
    countIf(source_bucket = 'other_defi_native') AS other_defi_native_tx,
    countIf(is_system_tx = 0 AND is_sponsored_tx = 1) AS gas_sponsored_all_ptb_tx,
    countIf(is_system_tx = 0 AND is_sponsored_tx = 1 AND source_bucket NOT IN ('real_markets_primary', 'real_markets_secondary', 'pyth_standalone')) AS gas_sponsored_organic_tx,
    round(sum(tx_gas_burned_iota), 6) AS gas_burned_iota,
    round(sumIf(tx_gas_burned_iota, source_bucket IN ('real_markets_primary', 'real_markets_secondary', 'pyth_standalone')), 6) AS tier2_gas_burned_iota,
    round(sumIf(tx_gas_burned_iota, source_bucket IN ('pools_finance', 'virtue_money', 'swirl_v2', 'tokenlabs', 'echo_ibtc', 'bridges_usdt0', 'iota_names', 'other_defi_native')), 6) AS tier3_gas_burned_iota,
    round(sumIf(tx_gas_burned_iota, source_bucket IN ('salus_platform', 'iota_notarization', 'iota_identity', 'turingcerts', 'twin_immutable_proof', 'objectid', 'tlip', 'wot_id', 'other_real_world')), 6) AS tier4_gas_burned_iota,
    round(sum(tx_net_gas_iota), 6) AS net_gas_iota
FROM classified
GROUP BY day_utc
ORDER BY day_utc DESC
"""

    # Query B: 30-day per-protocol non-exclusive touch summary (handles co-invocations like Pyth Lazer inside REAL Markets)
    # Single scan of iota.transactions over 30 days for fee-paying PTBs only!
    source_specs = [
        ("real_markets_all", "hft_perps", f"hasAny(move_calls.package, [{sql_str_list(real_markets_all_pkgs)}])"),
        ("real_markets_primary", "hft_perps", f"hasAny(move_calls.package, [{sql_str_list(real_markets_primary_pkgs)}])"),
        ("real_markets_secondary", "hft_perps", f"hasAny(move_calls.package, [{sql_str_list(real_markets_secondary_pkgs)}])"),
        ("pyth_lazer", "hft_perps", f"hasAny(move_calls.package, [{sql_str_list(pyth_lazer_pkgs)}])"),
        ("pyth_core", "hft_perps", f"hasAny(move_calls.package, [{sql_str_list(pyth_core_pkgs)}])"),
        ("iota_notarization", "organic_real_world", f"hasAny(move_calls.package, [{sql_str_list(iota_notarization_pkgs)}])"),
        ("iota_identity", "organic_real_world", f"hasAny(move_calls.package, [{sql_str_list(iota_identity_pkgs)}])"),
        ("turingcerts", "organic_real_world", f"hasAny(move_calls.package, [{sql_str_list(turingcerts_pkgs)}])"),
        ("twin_immutable_proof", "organic_real_world", f"hasAny(move_calls.package, [{sql_str_list(twin_pkgs)}])"),
        ("objectid", "organic_real_world", f"hasAny(move_calls.package, [{sql_str_list(objectid_pkgs)}])"),
        ("salus_platform", "organic_real_world", f"(sender = '{salus_deployer}' OR hasAny(move_calls.package, [{sql_str_list(salus_sample_pkgs)}]))"),
        ("tlip", "organic_real_world", f"hasAny(move_calls.package, [{sql_str_list(tlip_pkgs)}])"),
        ("wot_id", "organic_real_world", f"hasAny(move_calls.package, [{sql_str_list(wot_id_pkgs)}])"),
        ("other_real_world", "organic_real_world", f"hasAny(move_calls.package, [{sql_str_list(other_rw_pkgs)}])"),
        ("pools_finance", "organic_defi", f"hasAny(move_calls.package, [{sql_str_list(pools_pkgs)}])"),
        ("virtue_money", "organic_defi", f"hasAny(move_calls.package, [{sql_str_list(virtue_pkgs)}])"),
        ("swirl_v2", "organic_defi", f"hasAny(move_calls.package, [{sql_str_list(swirl_pkgs)}])"),
        ("tokenlabs", "organic_defi", f"hasAny(move_calls.package, [{sql_str_list(tokenlabs_pkgs)}])"),
        ("echo_ibtc", "organic_defi", f"hasAny(move_calls.package, [{sql_str_list(echo_pkgs)}])"),
        ("bridges_usdt0", "organic_defi", f"hasAny(move_calls.package, [{sql_str_list(bridge_pkgs)}])"),
        ("iota_names", "organic_defi", f"hasAny(move_calls.package, [{sql_str_list(iota_names_pkgs)}])"),
    ]

    # Build a single-scan conditional aggregation query (avoids 20x table scans!)
    select_parts: list[str] = []
    for key, _tier, cond in source_specs:
        select_parts.append(f"countIf({cond}) AS {key}__tx")
        select_parts.append(f"uniqExactIf(sender, {cond}) AS {key}__senders")
        select_parts.append(f"countIf(({cond}) AND is_sponsored_tx = 1) AS {key}__sponsored")
        select_parts.append(f"round(sumIf(gas_used_computation_cost / 1e9, {cond}), 6) AS {key}__gas_iota")

    source_summary_sql = f"""
SELECT
    count() AS total_ptb_tx,
    uniqExact(sender) AS total_ptb_unique_senders,
    {", ".join(select_parts)}
FROM iota.transactions
WHERE timestamp >= now() - INTERVAL {days} DAY
  AND is_system_tx = 0
"""

    # Query C: Verified KuCoin & Gate.io CEX Inflows/Outflows/Netflows (30-day daily, strictly whole IOTA)
    cex_rows: list[tuple[str, str]] = []
    excluded_addrs: list[str] = []
    for ex in cex_doc.get("exchanges", []):
        ex_id = str(ex["id"])
        if ex.get("status") == "verified_live":
            for w in ex.get("wallets") or []:
                addr = str(w["address"]).strip().lower()
                cex_rows.append((ex_id, addr))
        for excl in ex.get("excluded_addresses") or []:
            excluded_addrs.append(str(excl["address"]).strip().lower())

    all_cex_addrs = [addr for _, addr in cex_rows]
    cex_union = "\n    UNION ALL ".join(
        f"SELECT '{ex_id}' AS exchange_id, '{addr}' AS addr" for ex_id, addr in cex_rows
    )
    excl_clause = f"AND b.owner_address NOT IN ({sql_str_list(excluded_addrs)})" if excluded_addrs else ""

    cex_flows_sql = f"""
WITH cex_wallets AS (
    {cex_union}
),
cex_bc AS (
    SELECT
        toDate(b.timestamp) AS day_utc,
        b.digest AS digest,
        cw.exchange_id AS exchange_id,
        b.owner_address AS owner_address,
        toFloat64(coalesce(b.amount_number, toInt256OrZero(b.amount))) / 1e9 AS delta_iota
    FROM iota.balance_changes AS b
    INNER JOIN cex_wallets AS cw ON b.owner_address = cw.addr
    WHERE b.timestamp >= now() - INTERVAL {days} DAY
      AND b.coin_type IN ('0x2::iota::IOTA', '0x0000000000000000000000000000000000000000000000000000000000000002::iota::IOTA')
      {excl_clause}
),
cex_tx_meta AS (
    SELECT
        digest,
        sender,
        gas_owner,
        is_sponsored_tx
    FROM iota.transactions
    WHERE timestamp >= now() - INTERVAL {days} DAY
      AND digest IN (SELECT DISTINCT digest FROM cex_bc)
),
tx_exchange_deltas AS (
    SELECT
        b.day_utc AS day_utc,
        b.digest AS digest,
        b.exchange_id AS exchange_id,
        sum(b.delta_iota) AS net_delta_iota,
        (uniqExact(b.owner_address) > 1 AND sumIf(b.delta_iota, b.delta_iota > 0) > 0 AND sumIf(-b.delta_iota, b.delta_iota < 0) > 0) AS has_internal_leg,
        any(t.is_sponsored_tx) AS is_sponsored_tx,
        max(if(gw.addr != '', 1, 0)) AS is_cex_gas_sponsor
    FROM cex_bc AS b
    LEFT JOIN cex_tx_meta AS t ON b.digest = t.digest
    LEFT JOIN cex_wallets AS gw ON t.gas_owner = gw.addr AND b.exchange_id = gw.exchange_id
    GROUP BY b.day_utc, b.digest, b.exchange_id
)
SELECT
    toString(day_utc) AS day_utc,
    exchange_id,
    round(sumIf(net_delta_iota, net_delta_iota > 0 AND NOT has_internal_leg), 6) AS inflow_iota,
    round(sumIf(net_delta_iota, net_delta_iota > 0 AND NOT has_internal_leg AND is_sponsored_tx = 1 AND is_cex_gas_sponsor = 1), 6) AS sweep_inflow_iota,
    round(sumIf(-net_delta_iota, net_delta_iota < 0 AND NOT has_internal_leg), 6) AS outflow_iota,
    round(sumIf(net_delta_iota, NOT has_internal_leg), 6) AS netflow_iota,
    countIf(net_delta_iota > 0 AND NOT has_internal_leg) AS inflow_tx_count,
    countIf(net_delta_iota < 0 AND NOT has_internal_leg) AS outflow_tx_count,
    countIf(has_internal_leg) AS excluded_internal_rebalance_tx_count
FROM tx_exchange_deltas
GROUP BY day_utc, exchange_id
ORDER BY day_utc DESC, exchange_id
"""

    # Query D: Salus batch package publishes over the last 30 days (via iota.transactions + iota.object_changes)
    salus_publishes_sql = f"""
SELECT
    toString(toDate(oc.timestamp)) AS publish_day_utc,
    oc.digest AS digest,
    oc.object_id AS published_package_id,
    oc.modules AS modules
FROM iota.object_changes AS oc
WHERE oc.timestamp >= now() - INTERVAL {days} DAY
  AND oc.type = 'published'
  AND oc.digest IN (
      SELECT digest
      FROM iota.transactions
      WHERE timestamp >= now() - INTERVAL {days} DAY
        AND sender = '{salus_deployer}'
        AND publish_count > 0
  )
ORDER BY oc.timestamp DESC
LIMIT 200
"""

    return {
        "daily_signal_vs_noise_30d": daily_signal_sql,
        "source_summary_30d": source_summary_sql,
        "daily_cex_flows_30d": cex_flows_sql,
        "salus_batch_publishes_30d": salus_publishes_sql,
    }


def reshape_source_summary(raw_row: dict[str, Any]) -> list[dict[str, Any]]:
    meta = {
        "real_markets_all": ("REAL Markets (All Perps)", "hft_perps"),
        "real_markets_primary": ("REAL Markets (Primary Perps)", "hft_perps"),
        "real_markets_secondary": ("REAL Markets (Secondary Perps)", "hft_perps"),
        "pyth_lazer": ("Pyth Lazer (All Touches incl. REAL Markets)", "hft_perps"),
        "pyth_core": ("Pyth Network Core", "hft_perps"),
        "iota_notarization": ("IOTA Notarization", "organic_real_world"),
        "iota_identity": ("IOTA Identity", "organic_real_world"),
        "turingcerts": ("TuringCerts", "organic_real_world"),
        "twin_immutable_proof": ("TWIN Immutable Proof", "organic_real_world"),
        "objectid": ("ObjectID", "organic_real_world"),
        "salus_platform": ("Salus Platform (by deployer)", "organic_real_world"),
        "tlip": ("TLIP", "organic_real_world"),
        "wot_id": ("Web of Trust ID (WoT-ID)", "organic_real_world"),
        "other_real_world": ("Other Real-World (Hierarchies/Traceability/Seedlot/Bolt.Earth)", "organic_real_world"),
        "pools_finance": ("Pools Finance", "organic_defi"),
        "virtue_money": ("Virtue Money (VUSD)", "organic_defi"),
        "swirl_v2": ("Swirl Liquid Staking (stIOTA)", "organic_defi"),
        "tokenlabs": ("TokenLabs (vIOTA / TLN)", "organic_defi"),
        "echo_ibtc": ("Echo Protocol (iBTC)", "organic_defi"),
        "bridges_usdt0": ("Bridges & USDT0 (LayerZero/Wormhole)", "organic_defi"),
        "iota_names": ("IOTA Names (.iota)", "organic_defi"),
    }
    out: list[dict[str, Any]] = []
    for key, (label, tier) in meta.items():
        out.append(
            {
                "id": key,
                "label": label,
                "signal_tier": tier,
                "tx_count_30d": int(raw_row.get(f"{key}__tx") or 0),
                "unique_senders_30d": int(raw_row.get(f"{key}__senders") or 0),
                "sponsored_tx_count_30d": int(raw_row.get(f"{key}__sponsored") or 0),
                "gas_burned_iota_30d": round(float(raw_row.get(f"{key}__gas_iota") or 0.0), 6),
            }
        )
    out.sort(key=lambda r: r["tx_count_30d"], reverse=True)
    return out


def aggregate_cex_window(rows: list[dict[str, Any]], days_window: int) -> dict[str, Any]:
    if not rows:
        return {"days": days_window, "exchanges": {}, "total": {}}
    all_days = sorted({str(r["day_utc"]) for r in rows}, reverse=True)
    cutoff_days = set(all_days[:days_window])
    per_ex: dict[str, dict[str, Any]] = {}
    tot = {
        "inflow_iota": 0.0,
        "sweep_inflow_iota": 0.0,
        "outflow_iota": 0.0,
        "netflow_iota": 0.0,
        "inflow_tx_count": 0,
        "outflow_tx_count": 0,
        "excluded_internal_rebalance_tx_count": 0,
    }
    for r in rows:
        if str(r["day_utc"]) not in cutoff_days:
            continue
        ex = str(r["exchange_id"])
        bucket = per_ex.setdefault(
            ex,
            {
                "inflow_iota": 0.0,
                "sweep_inflow_iota": 0.0,
                "outflow_iota": 0.0,
                "netflow_iota": 0.0,
                "inflow_tx_count": 0,
                "outflow_tx_count": 0,
                "excluded_internal_rebalance_tx_count": 0,
            },
        )
        for fk in ("inflow_iota", "sweep_inflow_iota", "outflow_iota", "netflow_iota"):
            val = float(r.get(fk) or 0.0)
            bucket[fk] = round(bucket[fk] + val, 6)
            tot[fk] = round(tot[fk] + val, 6)
        for ik in ("inflow_tx_count", "outflow_tx_count", "excluded_internal_rebalance_tx_count"):
            ival = int(r.get(ik) or 0)
            bucket[ik] += ival
            tot[ik] += ival
    return {
        "window_days_covered": len(cutoff_days),
        "date_range_utc": [min(cutoff_days), max(cutoff_days)] if cutoff_days else [],
        "exchanges": per_ex,
        "combined_verified_cex": tot,
    }


def run_schema_inspection(client: SentioClient, owner: str, slug: str) -> dict[str, Any]:
    st, cat = client.list_tables(owner, slug)
    tables = (cat.get("tables") or {}) if isinstance(cat, dict) else {}
    iota_schema: dict[str, dict[str, str]] = {}
    for tname in sorted(tables):
        if tname.startswith("iota."):
            cols = tables[tname].get("columns", {})
            iota_schema[tname] = {
                cname: str(cols[cname].get("clickhouseDataType", ""))
                for cname in sorted(cols)
            }
    return {"catalog_status": st, "iota_tables": iota_schema}


def run_rollup(client: SentioClient, owner: str, slug: str, days: int = 30, output_path: Path = OUTPUT_PATH) -> dict[str, Any]:
    entities, cex_doc = load_registries()
    schema_info = run_schema_inspection(client, owner, slug)
    queries = build_rollup_queries(entities, cex_doc, days=days)

    query_stats: dict[str, Any] = {}
    results: dict[str, Any] = {}
    total_su = 0

    for name, sql in queries.items():
        res = client.execute_sql(owner, slug, sql, size=2000)
        total_su += int(res.get("runtime_cost_su") or 0)
        query_stats[name] = {
            "http_status": res["http_status"],
            "runtime_cost_su": res["runtime_cost_su"],
            "compute_cost_ms": res.get("compute_cost_ms", 0),
            "is_cached": res.get("is_cached", False),
            "row_count": res.get("row_count", 0),
            "error": res.get("error"),
        }
        results[name] = res
        if res.get("error") or res["http_status"] != 200:
            raise RuntimeError(f"Sentio SQL query '{name}' failed (HTTP {res['http_status']}): {res.get('error')}")

    daily_rows = results["daily_signal_vs_noise_30d"]["rows"]
    summary_raw = (results["source_summary_30d"]["rows"] or [{}])[0]
    cex_daily_rows = results["daily_cex_flows_30d"]["rows"]
    salus_publishes = results["salus_batch_publishes_30d"]["rows"]

    # Compute 30-day totals from daily rollup
    totals_30d = {
        "days_covered": len(daily_rows),
        "date_range_utc": [daily_rows[-1]["day_utc"], daily_rows[0]["day_utc"]] if daily_rows else [],
        "total_tx": sum(int(r.get("total_tx") or 0) for r in daily_rows),
        "tier1_system_tx": sum(int(r.get("tier1_system_tx") or 0) for r in daily_rows),
        "fee_paying_ptb_tx": sum(int(r.get("fee_paying_ptb_tx") or 0) for r in daily_rows),
        "tier2_hft_perps_tx": sum(int(r.get("tier2_hft_perps_tx") or 0) for r in daily_rows),
        "tier3_organic_defi_tx": sum(int(r.get("tier3_organic_defi_tx") or 0) for r in daily_rows),
        "tier4_real_world_tx": sum(int(r.get("tier4_real_world_tx") or 0) for r in daily_rows),
        "gas_sponsored_all_ptb_tx": sum(int(r.get("gas_sponsored_all_ptb_tx") or 0) for r in daily_rows),
        "gas_sponsored_organic_tx": sum(int(r.get("gas_sponsored_organic_tx") or 0) for r in daily_rows),
        "gas_burned_iota": round(sum(float(r.get("gas_burned_iota") or 0.0) for r in daily_rows), 6),
        "tier2_gas_burned_iota": round(sum(float(r.get("tier2_gas_burned_iota") or 0.0) for r in daily_rows), 6),
        "tier3_gas_burned_iota": round(sum(float(r.get("tier3_gas_burned_iota") or 0.0) for r in daily_rows), 6),
        "tier4_gas_burned_iota": round(sum(float(r.get("tier4_gas_burned_iota") or 0.0) for r in daily_rows), 6),
        "net_gas_iota": round(sum(float(r.get("net_gas_iota") or 0.0) for r in daily_rows), 6),
    }

    snapshot = {
        "schema_version": "1.0.0",
        "generated_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": {
            "provider": "Sentio ClickHouse SQL API",
            "endpoint": f"{client.base_url}/analytics/{owner}/{slug}/sql/execute",
            "project_owner": owner,
            "project_slug": slug,
            "dataset_prefix": "iota",
            "window_days": days,
            "unit": "IOTA",
            "total_runtime_cost_su": total_su,
            "query_stats": query_stats,
        },
        "verified_schema_tables": {
            t: sorted(cols.keys()) for t, cols in schema_info["iota_tables"].items()
        },
        "signal_vs_noise_30d": {
            "totals": totals_30d,
            "daily": daily_rows,
        },
        "protocol_attribution_30d": {
            "note": "Non-exclusive protocol touch counts across fee-paying PTBs (e.g., Pyth Lazer is frequently co-invoked inside REAL Markets settlement PTBs). Gas burned is in whole IOTA.",
            "total_fee_paying_ptb_tx": int(summary_raw.get("total_ptb_tx") or 0),
            "total_ptb_unique_senders": int(summary_raw.get("total_ptb_unique_senders") or 0),
            "protocols": reshape_source_summary(summary_raw),
        },
        "salus_batch_publishes_30d": {
            "deployer": str((entities["salus-platform"].get("deployers") or [""])[0]).lower(),
            "count_30d": len(salus_publishes),
            "packages": salus_publishes,
        },
        "cex_flows": {
            "unit": "IOTA",
            "tracked_venues": ["kucoin", "gate-io"],
            "excluded_addresses": [
                "0x6dc06b49261ceac6420a7132dcc13fb95e33d9e163fb6132187b740886b16691"
            ],
            "accounting_rules": {
                "exclude_internal_hot_cold_transfers": True,
                "exclude_validator_staking_pools": True,
                "tag_gas_sponsored_deposit_sweeps": True,
            },
            "summary_14d": aggregate_cex_window(cex_daily_rows, 14),
            "summary_30d": aggregate_cex_window(cex_daily_rows, 30),
            "daily_30d": cex_daily_rows,
        },
    }

    serialized = json.dumps(snapshot, indent=2)
    serialized = client.redact(serialized)

    # Hard safety checks before writing to disk
    if "[REDACTED]" in serialized:
        raise RuntimeError("SECURITY ABORT: API key appeared in snapshot payload!")
    forbidden_hits = FORBIDDEN_UNIT_RE.findall(serialized)
    if forbidden_hits:
        raise RuntimeError(f"UNIT INVARIANT ABORT: Forbidden units detected: {sorted(set(forbidden_hits))}")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(serialized + "\n", encoding="utf-8")
    return snapshot


def main() -> int:
    load_dotenv(ENV_PATH)
    parser = argparse.ArgumentParser(description="IOTA Analyzer Sentio API verification & 30-day rollup tool")
    parser.add_argument("--discover", action="store_true", help="Discover Sentio account and project owner/slug")
    parser.add_argument("--schema", action="store_true", help="Fetch live iota.* table/column schema catalog")
    parser.add_argument("--rollup", action="store_true", help="Run bounded 30-day live rollups and write data/sentio_snapshot.json")
    parser.add_argument("--days", type=int, default=30, help="Lookback window in days (default: 30)")
    parser.add_argument("--owner", default=os.environ.get("SENTIO_PROJECT_OWNER", ""), help="Sentio project owner")
    parser.add_argument("--slug", default=os.environ.get("SENTIO_PROJECT_SLUG", ""), help="Sentio project slug")
    parser.add_argument("--base-url", default=os.environ.get("SENTIO_BASE_URL", DEFAULT_BASE_URL), help="Sentio API base URL")
    parser.add_argument("--sql", default="", help="Run a single bounded SQL query")
    args = parser.parse_args()

    api_key = os.environ.get("SENTIO_API_KEY", "").strip()
    if not api_key:
        print("ERROR: SENTIO_API_KEY is not set in .env or environment.", file=sys.stderr)
        return 1

    client = SentioClient(api_key=api_key, base_url=args.base_url)

    owner = args.owner
    slug = args.slug

    if args.discover or (not owner or not slug):
        me_st, me = client.get_me()
        proj_st, projects = client.list_projects()
        if args.discover:
            print(
                json.dumps(
                    {
                        "users_me_status": me_st,
                        "username": me.get("username") if isinstance(me, dict) else None,
                        "tier": me.get("tier") if isinstance(me, dict) else None,
                        "projects_status": proj_st,
                        "projects": projects,
                    },
                    indent=2,
                )
            )
            return 0
        if projects and (not owner or not slug):
            owner = owner or projects[0]["owner"]
            slug = slug or projects[0]["slug"]

    if not owner or not slug:
        print("ERROR: Could not discover Sentio project owner/slug. Pass --owner and --slug.", file=sys.stderr)
        return 2

    if args.schema:
        info = run_schema_inspection(client, owner, slug)
        print(json.dumps(info, indent=2))
        return 0

    if args.sql:
        res = client.execute_sql(owner, slug, args.sql)
        print(json.dumps(res, indent=2))
        return 0 if res["http_status"] == 200 and not res.get("error") else 1

    if args.rollup:
        snap = run_rollup(client, owner, slug, days=args.days, output_path=OUTPUT_PATH)
        print(
            json.dumps(
                {
                    "status": "ok",
                    "output_file": str(OUTPUT_PATH),
                    "source": snap["source"],
                    "signal_vs_noise_totals_30d": snap["signal_vs_noise_30d"]["totals"],
                    "top_protocols_30d": snap["protocol_attribution_30d"]["protocols"],
                    "salus_batch_publishes_30d_count": snap["salus_batch_publishes_30d"]["count_30d"],
                    "cex_summary_14d": snap["cex_flows"]["summary_14d"],
                    "cex_summary_30d": snap["cex_flows"]["summary_30d"],
                },
                indent=2,
            )
        )
        return 0

    parser.print_help()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
