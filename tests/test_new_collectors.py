"""Unit tests for Wave-4 / Wave-9 live collectors, geo-block-free price waterfall, and schema invariants."""

from __future__ import annotations

import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from unittest import mock

import pytest

REPO_ROOT = Path(__file__).resolve().parent.parent
PIPELINE_DIR = REPO_ROOT / "pipeline"
if str(PIPELINE_DIR) not in sys.path:
    sys.path.insert(0, str(PIPELINE_DIR))

from collectors import macro_validators_live as mvl  # noqa: E402

FORBIDDEN_UNIT_RE = re.compile(r"(?i)\b[nkmgt]iota\b|\bsmr\b")


def _assert_no_forbidden_units(payload: object) -> None:
    serialized = json.dumps(payload, allow_nan=False)
    hits = FORBIDDEN_UNIT_RE.findall(serialized)
    assert not hits, f"Forbidden unit tokens detected in payload: {sorted(set(hits))}"


# ---------------------------------------------------------------------------
# 1. P0 Geo-Block-Free 5-Tier Price Waterfall Tests (Zero Binance 451 Regression)
# ---------------------------------------------------------------------------


def test_waterfall_order_excludes_geoblocked_binance_and_bybit() -> None:
    assert mvl.WATERFALL_PROVIDERS == ("okx", "bitfinex", "kucoin", "gateio", "defillama")
    for p in mvl.WATERFALL_PROVIDERS:
        assert "binance" not in p.lower()
        assert "bybit" not in p.lower()


def test_price_history_waterfall_falls_back_cleanly_when_primary_fails() -> None:
    sample_closes = {
        f"2025-05-{d:02d}": 0.21 + d * 0.001 for d in range(5, 31)
    } | {
        f"2026-12-{d:02d}": 0.023 for d in range(1, 29)
    }

    def fail_okx(start_date_utc: str, timeout: float = 12.0):
        raise RuntimeError("Simulated OKX outage")

    def ok_bitfinex(start_date_utc: str, timeout: float = 12.0):
        return dict(sample_closes)

    fake_specs = (
        ("okx", "okx_IOTA-USDT_1Dutc_close", fail_okx),
        ("bitfinex", "bitfinex_tIOTUSD_1D_close", ok_bitfinex),
    )
    with mock.patch.object(mvl, "_HISTORY_TIER_SPECS", fake_specs):
        res = mvl.fetch_iota_price_history(start_date_utc="2025-05-05", min_days_required=30)

    assert res["status"] == "ok"
    assert res["provider"] == "bitfinex"
    assert res["source_label"] == "bitfinex_tIOTUSD_1D_close"
    assert res["days_count"] == len(sample_closes)
    assert res["first_date_utc"] == "2025-05-05"
    assert res["last_date_utc"] == "2026-12-28"
    assert len(res["attempts"]) == 2
    assert res["attempts"][0]["status"] == "error"
    assert res["attempts"][1]["status"] == "ok"
    _assert_no_forbidden_units(res)


def test_price_history_waterfall_merges_secondary_backfill_when_primary_short() -> None:
    recent_only = {f"2026-12-{d:02d}": 0.023 for d in range(1, 29)}
    full_hist = {
        "2025-05-05": 0.22,
        "2025-07-08": 0.19,
        "2026-08-27": 0.09,
        **recent_only,
    }
    fake_specs = (
        ("okx", "okx_IOTA-USDT_1Dutc_close", lambda s, timeout=12.0: dict(recent_only)),
        ("bitfinex", "bitfinex_tIOTUSD_1D_close", lambda s, timeout=12.0: dict(full_hist)),
    )
    with mock.patch.object(mvl, "_HISTORY_TIER_SPECS", fake_specs):
        res = mvl.fetch_iota_price_history(start_date_utc="2025-05-05", min_days_required=20)

    assert res["provider"] == "okx"
    assert res["secondary_backfill_provider"] == "bitfinex"
    assert res["first_date_utc"] == "2025-05-05"
    assert "2025-07-08" in res["daily_closes"]
    assert res["daily_closes"]["2025-07-08"] == 0.19


def test_spot_price_waterfall_cascades_across_all_tiers() -> None:
    calls: list[str] = []

    def mk_fail(name: str):
        def _fn(sym: str, timeout: float) -> float:
            calls.append(name)
            raise RuntimeError(f"{name} down")
        return _fn

    def ok_defillama(sym: str, timeout: float) -> float:
        calls.append("defillama")
        return 0.023064 if sym == "IOTA" else 65000.0

    fake_spot = (
        ("okx", mk_fail("okx")),
        ("bitfinex", mk_fail("bitfinex")),
        ("kucoin", mk_fail("kucoin")),
        ("gateio", mk_fail("gateio")),
        ("defillama", ok_defillama),
    )
    with mock.patch.object(mvl, "_SPOT_TIER_SPECS", fake_spot):
        res = mvl.fetch_iota_spot_price("IOTA")

    assert calls == ["okx", "bitfinex", "kucoin", "gateio", "defillama"]
    assert res["provider"] == "defillama"
    assert res["price_usd"] == 0.023064
    _assert_no_forbidden_units(res)


# ---------------------------------------------------------------------------
# 2. Validator 10% Voting-Power Cap & Commission Change Decoder Tests
# ---------------------------------------------------------------------------


def test_validator_vp_cap_penalty_alert_and_fisher_real_yield() -> None:
    mock_validators = [
        {
            "name": "Blockscope.net",
            "address": "0x" + "1" * 64,
            "staked_iota": 120_000_000.0,
            "stake_share_pct": 4.90,
            "voting_power": 490,
            "voting_power_share_pct": 4.90,
            "commission_rate_pct": 0.90,
            "next_epoch_commission_rate_pct": 0.90,
            "apy_pct": 12.11,
        },
        {
            "name": "Luganodes",
            "address": "0x" + "2" * 64,
            "staked_iota": 331_150_000.0,
            "stake_share_pct": 13.52,
            "voting_power": 1000,
            "voting_power_share_pct": 10.00,
            "commission_rate_pct": 5.00,
            "next_epoch_commission_rate_pct": 5.00,
            "apy_pct": 7.61,
        },
        {
            "name": "MedianVal",
            "address": "0x" + "3" * 64,
            "staked_iota": 2_000_000_000.0,
            "stake_share_pct": 81.58,
            "voting_power": 8510,
            "voting_power_share_pct": 85.10,
            "commission_rate_pct": 4.00,
            "next_epoch_commission_rate_pct": 3.00,
            "apy_pct": 11.40,
        },
    ]
    out = mvl.build_validator_yield_forensics(
        current_epoch_id=603,
        live_validators=mock_validators,
        annual_net_inflation_pct=5.51,
        commission_history={"total_changes_detected": 52, "recent_changes": []},
        fetch_commission_history=False,
    )
    assert out["status"] == "ok"
    assert out["unit"] == "IOTA"
    assert out["apy_dispersion"]["top_validator"]["name"] == "Blockscope.net"
    assert out["apy_dispersion"]["top_validator"]["real_apy_fisher_pct"] == 6.26
    assert out["apy_dispersion"]["bottom_validator"]["name"] == "Luganodes"
    assert out["vp_capped_validator_count"] == 2  # Luganodes + synthetic 81.58% validator
    luga_alert = next(a for a in out["vp_cap_penalty_alerts"] if a["validator_name"] == "Luganodes")
    assert luga_alert["yield_penalty_vs_top_pp"] == 4.50
    assert luga_alert["real_apy_fisher_pct"] == 1.99
    assert len(out["pending_next_epoch_commission_changes"]) == 1
    assert out["pending_next_epoch_commission_changes"][0]["delta_pp"] == -1.0
    _assert_no_forbidden_units(out)


def test_commission_change_history_extractor_detects_cuts_and_hikes() -> None:
    addr_a = "0x" + "a" * 64
    addr_b = "0x" + "b" * 64
    raw_epochs = [
        {
            "epochId": 1,
            "startTimestamp": "2025-05-05T00:00:00Z",
            "validatorSet": {
                "p1": {
                    "nodes": [
                        {"address": {"address": addr_a}, "name": "Blockscope.net", "stakingPoolIotaBalance": str(100_000_000 * 10**9), "commissionRate": 1000},
                        {"address": {"address": addr_b}, "name": "AlphaVal", "stakingPoolIotaBalance": str(100_000_000 * 10**9), "commissionRate": 500},
                    ]
                },
                "p2": {"nodes": []},
            },
        },
        {
            "epochId": 600,
            "startTimestamp": "2026-12-26T00:00:00Z",
            "validatorSet": {
                "p1": {
                    "nodes": [
                        {"address": {"address": addr_a}, "name": "Blockscope.net", "stakingPoolIotaBalance": str(120_000_000 * 10**9), "commissionRate": 90},
                        {"address": {"address": addr_b}, "name": "AlphaVal", "stakingPoolIotaBalance": str(80_000_000 * 10**9), "commissionRate": 800},
                    ]
                },
                "p2": {"nodes": []},
            },
        },
    ]
    res = mvl.extract_commission_changes_from_epoch_rows(raw_epochs)
    assert res["total_changes_detected"] == 2
    assert res["cuts_count"] == 1
    assert res["hikes_count"] == 1
    assert res["stake_weighted_avg_commission_start_pct"] == 7.5
    assert res["stake_weighted_avg_commission_latest_pct"] == 3.74
    _assert_no_forbidden_units(res)


# ---------------------------------------------------------------------------
# 3. Macro Guardrails & Pure Sentio Normalizer Tests
# ---------------------------------------------------------------------------


def test_macro_guardrails_countdown_security_budget_and_gasless_unit_econ() -> None:
    now = datetime(2026, 12, 29, 12, 0, 0, tzinfo=timezone.utc)
    # Use exact `_detailed_epochs_all` schema keys (`rewards_iota`, `burn_iota`)
    epochs_detailed = [
        {"epoch_id": 238 + i, "rewards_iota": 767_000.0, "burn_iota": 386.03}
        for i in range(365)
    ]
    gas_spon = {
        "rw_sponsored_tx_30d": 150_127,
        "rw_sponsor_net_cost_30d_iota": 1574.07,
        "rw_sponsor_comp_cost_30d_iota": 150.127,
    }
    mg = mvl.build_macro_guardrails(
        spot_price_usd=0.023064,
        detailed_epochs_all=epochs_detailed,
        gas_sponsorship=gas_spon,
        priority_tips_365d_iota=5.67,
        now_utc=now,
    )
    assert mg["evm_shutdown_countdown"]["days_remaining"] == 33
    assert mg["evm_shutdown_countdown"]["status"] == "active_countdown"
    sb = mg["security_budget"]
    assert sb["annualized_staking_rewards_iota"] == pytest.approx(279_955_000.0, rel=1e-4)
    assert sb["annualized_fee_burn_iota"] == pytest.approx(140_900.95, rel=1e-3)
    assert sb["fee_burn_offset_pct"] == pytest.approx(0.0503, abs=0.001)
    assert sb["deflation_breakeven"]["required_paid_tps_1x_rgp"] > 4000
    assert sb["deflation_breakeven"]["required_paid_tps_10x_rgp"] == pytest.approx(
        sb["deflation_breakeven"]["required_paid_tps_1x_rgp"] / 10.0, abs=0.2
    )
    # Also verify `epoch_history_all` schema keys (`rewards_iota`, `gas_burned_iota`)
    epochs_hist = [
        {"epoch": 238 + i, "rewards_iota": 767_000.0, "gas_burned_iota": 386.03}
        for i in range(365)
    ]
    mg_hist = mvl.build_macro_guardrails(detailed_epochs_all=epochs_hist, now_utc=now)
    assert mg_hist["security_budget"]["annualized_staking_rewards_iota"] == sb["annualized_staking_rewards_iota"]
    assert mg_hist["security_budget"]["annualized_fee_burn_iota"] == sb["annualized_fee_burn_iota"]

    ge = mg["gasless_unit_economics"]
    assert ge["per_1000_tx_net_outlay_iota"] == pytest.approx(10.4849, abs=0.01)
    assert ge["per_1000_tx_net_outlay_usd"] == pytest.approx(0.2418, abs=0.01)
    assert ge["refundable_storage_share_pct"] == pytest.approx(90.46, abs=0.2)
    _assert_no_forbidden_units(mg)


def test_sentio_normalizers_enforce_complete_utc_day_cutoff_and_units() -> None:
    ha = mvl.normalize_human_activity(
        dau_rows=[
            {"d": "2026-12-28", "dau_human_self_signed": 298, "dau_human_core": 291, "dau_sponsored_interactive": 30, "dau_sponsored_turingcerts": 296, "dau_machines": 53, "tx_human_self_signed": 602, "gas_human_self_signed_iota": 4.05},
            {"d": "2026-12-29", "dau_human_self_signed": 99, "dau_human_core": 99, "dau_sponsored_interactive": 5, "dau_sponsored_turingcerts": 10, "dau_machines": 12, "tx_human_self_signed": 120, "gas_human_self_signed_iota": 0.5},
        ],
        cohort_rows=[
            {"cohort": "core_humans_self_signed", "wallets_30d": 3668, "repeat_wallets_30d": 718, "txs_30d": 15019, "gas_iota_30d": 47.94},
            {"cohort": "turingcerts_1tx_recipient_dids", "wallets_30d": 42694, "repeat_wallets_30d": 154, "txs_30d": 44394, "gas_iota_30d": 44.39},
        ],
        dest_rows=[
            {"dest": "pools_finance", "humans_30d": 239, "self_signed_30d": 239, "repeat_30d": 129, "human_tx_30d": 1654, "gas_30d_iota": 3.5},
        ],
        circadian_rows=[
            {"hour_utc": 4, "human_core_txs": 200, "human_defi_txs": 20, "turingcerts_txs": 10, "automated_hft_txs": 100000, "jumbo_iot_txs": 60},
            {"hour_utc": 14, "human_core_txs": 1200, "human_defi_txs": 140, "turingcerts_txs": 50, "automated_hft_txs": 109000, "jumbo_iot_txs": 65},
            {"hour_utc": 18, "human_core_txs": 600, "human_defi_txs": 80, "turingcerts_txs": 40000, "automated_hft_txs": 105000, "jumbo_iot_txs": 62},
        ],
        partial_today_utc="2026-12-29",
        last_complete_day_utc="2026-12-28",
        machine_wallet_count_classified=160,
    )
    assert len(ha["daily_30d"]) == 1
    assert ha["daily_30d"][0]["d"] == "2026-12-28"
    assert ha["circadian_24h_utc"]["swings"]["human_core"]["peak_to_trough_ratio"] == 6.0
    assert ha["circadian_24h_utc"]["swings"]["turingcerts"]["peak_hour_utc"] == 18

    vh = mvl.normalize_virtue_history(
        sp_daily_rows=[
            {"d": "2026-08-27", "deposited_vusd": 500000.0, "user_withdrawn_vusd": 0.0, "liq_absorbed_vusd": 0.0},
            {"d": "2026-08-28", "deposited_vusd": 0.0, "user_withdrawn_vusd": 0.0, "liq_absorbed_vusd": 455100.0},
            {"d": "2026-12-29", "deposited_vusd": 999.0, "user_withdrawn_vusd": 0.0, "liq_absorbed_vusd": 0.0},
        ],
        liq_daily_rows=[
            {"d": "2026-06-05", "liq_txs": 110, "liq_events": 1950, "absorbed_vusd": 397800.0},
            {"d": "2026-08-28", "liq_txs": 48, "liq_events": 2399, "absorbed_vusd": 455100.0},
            {"d": "2026-12-29", "liq_txs": 1, "liq_events": 2, "absorbed_vusd": 100.0},
        ],
        partial_today_utc="2026-12-29",
        last_complete_day_utc="2026-12-28",
        iota_daily_closes={"2026-06-05": 0.068, "2026-08-27": 0.052, "2026-08-28": 0.049},
    )
    assert len(vh["stability_pool_earn"]["daily_series"]) == 2
    assert vh["stability_pool_earn"]["daily_series"][0]["iota_usd"] == 0.052
    assert vh["stability_pool_earn"]["ending_reconstructed_balance_vusd"] == 44900.0
    assert vh["historical_liquidations"]["exploit_2026_08_28_txs"] == 48
    assert vh["historical_liquidations"]["organic_txs"] == 110
    assert vh["historical_liquidations"]["peak_organic_day"]["d"] == "2026-06-05"
    assert vh["historical_liquidations"]["peak_organic_day"]["iota_usd"] == 0.068
    assert vh["plan_b_repayment"]["repayment_pct"] == 73.55
    assert vh["plan_b_repayment"]["distributed_iota"] == pytest.approx(8487570.62, abs=0.01)

    tc20 = mvl.normalize_turingcerts_monthly_20m(
        monthly_rows=[
            {"month_utc": "2025-08", "legacy_txs": 225582, "v2_identity_did_txs": 0, "fubon_txs": 0, "other_v2_notarization_txs": 0, "backfill_txs": 210000},
            {"month_utc": "2026-10", "legacy_txs": 22875, "v2_identity_did_txs": 79631, "fubon_txs": 96175, "other_v2_notarization_txs": 10983, "backfill_txs": 0},
        ],
        last_complete_day_utc="2026-12-28",
    )
    assert tc20["months_count"] == 2
    assert tc20["months"][0]["is_backfill_month"] is True
    assert tc20["months"][0]["total_txs_excl_backfills"] == 15582
    assert tc20["peak_organic_month"]["month_utc"] == "2026-10"
    _assert_no_forbidden_units(tc20)

    tc = mvl.normalize_turingcerts_issuers(
        issuer_rows=[
            {"sender": "0x8b918ec4d3e9c9e0c14032a2a09b2f3c544c44a2811aae5879146eb73192c4ff", "tx_30d": 88298, "active_days_30d": 22, "peak_hour_utc": 18, "comp_gas_30d_iota": 88.298, "net_gas_30d_iota": 1048.59},
            {"sender": "0x" + "f" * 64, "tx_30d": 14000, "active_days_30d": 30, "peak_hour_utc": 15, "comp_gas_30d_iota": 14.0, "net_gas_30d_iota": 70.0},
        ],
        last_complete_day_utc="2026-12-28",
        spot_price_usd=0.023064,
    )
    assert tc["fubon_insurance_taiwan_30d"]["tx_30d"] == 88298
    assert tc["fubon_insurance_taiwan_30d"]["cost_per_notice_usd"] == pytest.approx(0.000274, abs=1e-5)

    sf = mvl.normalize_storage_growth_by_entity(
        storage_rows=[
            {"primary_pkg": "0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3", "tx_30d": 94145, "comp_burn_iota": 94.145, "storage_inflow_iota": 1102.59, "storage_rebate_iota": 92.36, "net_storage_delta_iota": 1010.23},
            {"primary_pkg": "0x" + "e" * 64, "tx_30d": 34000000, "comp_burn_iota": 68000.0, "storage_inflow_iota": 695000.0, "storage_rebate_iota": 695423.0, "net_storage_delta_iota": -423.0},
        ],
        pkg_index={
            "0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3": {"id": "iota-notarization", "name": "IOTA Notarization", "entity_group": "iota_framework"},
            "0x" + "e" * 64: {"id": "real-markets-primary", "name": "REAL Markets", "entity_group": "hft_oracle"},
        },
        last_complete_day_utc="2026-12-28",
    )
    assert sf["real_world_and_identity_share_of_permanent_growth_pct"] == 100.0
    assert sf["top_gross_storage_churners_30d"][0]["entity_id"] == "real-markets-primary"
    _assert_no_forbidden_units({"ha": ha, "vh": vh, "tc": tc, "sf": sf})


# ---------------------------------------------------------------------------
# 4. Pipeline Integration & Companion Zero-SU Collector Contract Tests
# ---------------------------------------------------------------------------


def test_fetch_snapshot_routes_price_lookups_through_geoblock_free_waterfall() -> None:
    import fetch_snapshot as fs

    fake_hist = {
        "status": "ok",
        "provider": "okx",
        "source_label": "okx_IOTA-USDT_1Dutc_close",
        "days_count": 2,
        "daily_closes": {"2025-07-08": 0.19, "2026-12-28": 0.023},
    }
    fake_btc = {"status": "ok", "provider": "okx", "price_usd": 88500.0}

    with (
        mock.patch.object(mvl, "fetch_iota_price_history", return_value=fake_hist) as m_hist,
        mock.patch.object(mvl, "fetch_iota_spot_price", return_value=fake_btc) as m_spot,
    ):
        wf = fs.fetch_iota_daily_price_waterfall()
        klines = fs.fetch_binance_iota_daily_klines()
        btc_px = fs.fetch_btc_reference_price_usd()

    assert m_hist.call_count == 2
    assert m_spot.call_count == 1
    assert wf["provider"] == "okx"
    assert klines == {"2025-07-08": 0.19, "2026-12-28": 0.023}
    assert btc_px == 88500.0


def test_gasless_unit_econ_parses_live_snapshot_gas_sponsorship_schema() -> None:
    live_shaped_gs = {
        "summary_30d": {"real_world_gasless_tx": 150127},
        "real_world_30d_subsidy_iota": 1574.07,
        "top_sponsors": [
            {
                "attributed_project": "TuringCerts Sponsor #1",
                "entity_id": "turingcerts",
                "category": "real_world_project",
                "sponsored_tx_30d": 132105,
                "comp_gas_iota_30d": 132.105,
                "net_gas_iota_30d": 1470.55,
            }
        ],
    }
    mg = mvl.build_macro_guardrails(spot_price_usd=0.023064, gas_sponsorship=live_shaped_gs)
    ge = mg["gasless_unit_economics"]
    assert ge["status"] == "ok"
    assert ge["real_world_sponsored_tx_30d"] == 150127
    assert ge["real_world_total_net_outlay_30d_usd"] == pytest.approx(36.30, abs=0.05)
    assert ge["per_1000_tx_net_outlay_usd"] == pytest.approx(0.2418, abs=0.005)
    assert ge["per_1000_tx_burned_fee_usd"] == pytest.approx(0.0231, abs=0.002)
    assert len(ge["by_sponsor_per_1000_tx"]) == 1
    _assert_no_forbidden_units(mg)


def test_defi_risk_live_module_contract_and_hex_constants() -> None:
    from collectors import defi_risk_live as drl

    assert callable(drl.collect_defi_risk_live)
    assert len(drl.VIRTUE_VAULT_SPECS) == 4
    hex64 = re.compile(r"^0x[0-9a-f]{64}$")
    for sym, vid, dec in drl.VIRTUE_VAULT_SPECS:
        assert hex64.match(vid), f"Invalid 64-hex vault id for {sym}: {vid}"
        assert dec in (9, 10)
    assert hex64.match(drl.VIRTUE_STABILITY_POOL_ID)
    assert hex64.match(drl.IF_GATE_OBJECT_ID)


def test_realworld_live_module_contract_and_hex_constants() -> None:
    from collectors import realworld_live as rwl

    assert callable(rwl.collect_realworld_live)
    hex64 = re.compile(r"^0x[0-9a-f]{64}$")
    assert hex64.match(rwl.FUBON_PROD_DID_ID)
    assert hex64.match(rwl.FUBON_PILOT_DID_ID)
    assert "TW_Fubon_NoteOfClaim" in rwl.TURING_2027_RADAR_SCHEMAS
    assert "TaxFreePurchaseRecord" in rwl.TURING_2027_RADAR_SCHEMAS


def test_upgraded_registries_schema_and_64hex_invariants() -> None:
    import yaml

    entities_doc = yaml.safe_load((REPO_ROOT / "registry" / "entities.yaml").read_text(encoding="utf-8"))
    whales_doc = yaml.safe_load((REPO_ROOT / "registry" / "genesis_whales.yaml").read_text(encoding="utf-8"))
    hex64 = re.compile(r"^0x[0-9a-f]{64}$")

    by_id = {e["id"]: e for e in entities_doc["entities"]}
    assert len(by_id) >= 48
    assert entities_doc.get("schema_version") == "1.7.0"
    # Mandatory 4 attribution & taxonomy fixes
    assert by_id["tlip"]["status"] == "prototype_dormant"
    assert by_id["bolt-earth-realfi"]["status"] == "watchlist_2027"
    assert by_id["chargefrog-bolt"]["status"] == "dormant_publish"
    assert by_id["wot-id"]["entity_group"] == "real_world_project"
    # Wave-7 attribution & noise-exclusion upgrades
    assert len(by_id["tokenlabs"]["packages"]) == 18
    assert by_id["tokenlabs"]["tracking_mode"] == "by_package_lineage"
    assert len(by_id["objectid"]["packages"]) == 31
    assert "0x43169fdd437542e9c914f76733edfd481eb3148acb0fafcfc33f23a1564c8d18" in (
        by_id["objectid"].get("shared_rail_excluded_senders") or []
    )
    assert len(by_id["otomorph-car-nft"]["packages"]) == 6
    assert len(by_id["impierce-nl-ssi"]["shared_rail_sponsors"]) >= 11
    assert by_id["unverified-notarizer-27tx"]["status"] == "automated_heartbeat"
    assert "0x64d3389ccefa02adc8455d4d8b9e2416d0d091a51280495c2fff87202337cc60" in (
        by_id["twin-immutable-proof"].get("shared_rail_senders") or []
    )
    # Contractor flash-loan bank must NEVER be registered under TokenLabs
    all_pkg_addrs = {
        (p["address"] if isinstance(p, dict) else p).lower()
        for e in entities_doc["entities"]
        for p in (e.get("packages") or [])
    }
    assert "0xf603fd31367b5093d7ea9a62044311d7ebfd63af5df98c0e0c4f11c4afb497d2" not in all_pkg_addrs
    # Newly registered live entities
    for required_id in ("giverep", "otomorph-car-nft", "impierce-nl-ssi", "arena-game"):
        assert required_id in by_id, f"Missing newly discovered entity: {required_id}"

    # Verify all non-system package addresses are normalized 64-hex
    for e in entities_doc["entities"]:
        if e.get("entity_group") == "system":
            continue
        for p in e.get("packages") or []:
            addr = p["address"] if isinstance(p, dict) else p
            assert hex64.match(str(addr).lower()), f"Non-64-hex package on {e['id']}: {addr}"

    assert len(whales_doc.get("wallets") or []) >= 12
    _assert_no_forbidden_units(entities_doc)
    _assert_no_forbidden_units(whales_doc)


def test_known_gas_sponsor_map_matches_entities_yaml_byte_for_byte() -> None:
    """Wave-7 regression guard preventing corrupted 64-hex suffixes in KNOWN_GAS_SPONSOR_MAP."""
    import yaml
    import fetch_snapshot as fs

    entities_doc = yaml.safe_load((REPO_ROOT / "registry" / "entities.yaml").read_text(encoding="utf-8"))
    by_id = {e["id"]: e for e in entities_doc["entities"]}
    hex64 = re.compile(r"^0x[0-9a-f]{64}$")

    matched_checks = 0
    for sponsor_addr, (label, eid, _cat) in fs.KNOWN_GAS_SPONSOR_MAP.items():
        norm_s = sponsor_addr.lower()
        assert hex64.match(norm_s), f"Non-64-hex address in KNOWN_GAS_SPONSOR_MAP ({label}): {sponsor_addr}"
        ent = by_id.get(eid)
        if not ent:
            continue
        ent_addrs: set[str] = set()
        for field in ("gas_sponsors", "shared_rail_sponsors", "shared_rail_senders", "deployers"):
            for a in ent.get(field) or []:
                ent_addrs.add(fs.normalize_addr(a))
        prefix10 = norm_s[:10]
        prefix_matches = [a for a in ent_addrs if a.startswith(prefix10)]
        if prefix_matches:
            assert norm_s in prefix_matches, (
                f"Corrupted sponsor suffix for {eid} ({label}): "
                f"KNOWN_GAS_SPONSOR_MAP has {norm_s}, entities.yaml has {prefix_matches}"
            )
            matched_checks += 1

    # Must validate at least the 5 previously corrupted + major known sponsors
    assert matched_checks >= 10, f"Expected >= 10 cross-validated sponsors, got {matched_checks}"


def test_shared_rail_excluded_senders_blocks_objectid_dec24_drain() -> None:
    """Ensure ObjectID's Dec 24 AA sponsor drain (0x43169fdd...) is excluded in both Python & SQL."""
    import yaml
    import fetch_snapshot as fs

    entities_doc = yaml.safe_load((REPO_ROOT / "registry" / "entities.yaml").read_text(encoding="utf-8"))
    by_id = {e["id"]: e for e in entities_doc["entities"]}
    oid_ent = by_id["objectid"]
    drain_sender = "0x43169fdd437542e9c914f76733edfd481eb3148acb0fafcfc33f23a1564c8d18"
    aa_sponsor = "0x9dec0aa69cd66bd3194572c112ce93efc0fa0f8d38a782958025922ceae2f904"
    id_v2_pkg = "0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767"

    pred = fs._shared_rail_predicate_sql(oid_ent)
    assert pred is not None
    assert f"sender NOT IN ('{drain_sender}')" in pred

    rules = fs.build_shared_rail_rules(entities_doc)
    oid_rule = next(r for r in rules if r["entity"]["id"] == "objectid")
    assert drain_sender in oid_rule["excluded_senders"]

    # Drain TX using AA sponsor + Identity v2 must NOT attribute to objectid
    drain_tx = {
        "sender": {"address": drain_sender},
        "gasInput": {"gasSponsor": {"address": aa_sponsor}},
        "kind": {
            "__typename": "ProgrammableTransactionBlock",
            "transactions": {
                "nodes": [{"__typename": "MoveCallTransaction", "package": id_v2_pkg}],
            },
        },
        "effects": {"gasEffects": {"gasSummary": {"computationCost": "1000000"}}},
    }
    res_drain = fs.classify_tx(drain_tx, {}, {}, shared_rail_rules=rules)
    assert "objectid" not in {e["id"] for e in res_drain["matched_entities"]}
    assert res_drain["primary_entity_id"] != "objectid"

    # Legitimate enterprise TX (DLT.GREEN) using exact same AA sponsor + Identity v2 MUST attribute to objectid
    legit_tx = json.loads(json.dumps(drain_tx))
    legit_tx["sender"]["address"] = "0x3b0aae8600000000000000000000000000000000000000000000000000000001"
    res_legit = fs.classify_tx(legit_tx, {}, {}, shared_rail_rules=rules)
    assert "objectid" in {e["id"] for e in res_legit["matched_entities"]}
    assert res_legit["primary_entity_id"] == "objectid"


def test_tokenlabs_live_anti_double_counting_and_rollup_merge() -> None:
    from collectors import tokenlabs_live as tll

    hex64 = re.compile(r"^0x[0-9a-f]{64}$")
    assert len(tll.ALL_TOKENLABS_PACKAGES) == 18
    for pkg in tll.ALL_TOKENLABS_PACKAGES:
        assert hex64.match(pkg)
    assert "0xf603fd31367b5093d7ea9a62044311d7ebfd63af5df98c0e0c4f11c4afb497d2" not in tll.ALL_TOKENLABS_PACKAGES

    tvl = tll.compute_net_unduplicated_tvl(
        viota_lst_usd=282490.46,
        forge_amm_ex_viota_usd=2219.17,
        forge_curves_usd=347.61,
        pure_tln_staking_usd=9052.48,
        iota_price_usd=0.02302,
    )
    assert tvl["net_unduplicated_tvl_usd"] == pytest.approx(294109.72, abs=0.01)
    assert tvl["net_unduplicated_tvl_iota"] == pytest.approx(12776269.33, rel=1e-4)

    # Verify Sentio rollup merge cleanly updates summary + daily series
    base = {
        "summary": {"tx_all_time": 100},
        "swaps_and_amm": {"daily_activity_series": [{"d": "2026-12-28", "amm_swaps": 12, "amm_vol_iota": 1234.5}]},
    }
    rollup = {
        "unified": {
            "tx_all_time": 89331,
            "tx_ok_all": 83517,
            "tx_30d": 3638,
            "tx_7d": 795,
            "wallets_all_time": 1326,
            "wallets_30d": 212,
            "wallets_7d": 101,
            "comp_gas_all_iota": 688.46,
            "comp_gas_30d_iota": 24.73,
            "net_gas_all_iota": 1660.46,
            "net_gas_30d_iota": 78.93,
        },
        "subsystems": [{"sub": "tln_farming_hub", "tx_all": 70264, "tx_30d": 1977, "wallets_all": 981, "wallets_30d": 170}],
        "human_vs_bot_30d": [
            {"seg": "operator", "wallets": 1, "txs": 122},
            {"seg": "high_freq_bot", "wallets": 5, "txs": 1720},
            {"seg": "repeat_human", "wallets": 102, "txs": 954},
        ],
        "daily_series": [{"d": "2026-12-28", "amm_tx": 10, "curve_tx": 0, "farm_tx": 70, "lst_tx": 40, "total_tx": 120, "dau": 30}],
    }
    merged = tll.merge_sentio_tokenlabs_rollup(base, rollup)
    assert merged["summary"]["tx_all_time"] == 89331
    assert merged["summary"]["unique_wallets_30d"] == 212
    assert merged["swaps_and_amm"]["daily_activity_series"][0]["amm_swaps"] == 12
    assert merged["swaps_and_amm"]["daily_activity_series"][0]["amm_vol_iota"] == 1234.5
    _assert_no_forbidden_units(merged)


def test_refreshed_snapshot_p0_bugfix_and_wave9_sections() -> None:
    snap_path = REPO_ROOT / "data" / "snapshot.json"
    if not snap_path.is_file():
        pytest.skip("data/snapshot.json not present")
    snap = json.loads(snap_path.read_text(encoding="utf-8"))
    _assert_no_forbidden_units(snap)

    # P0 Binance 451 Bugfix verification
    dd = snap.get("defi_deep_dive") or {}
    vp = dd.get("vusd_peg_history") or {}
    pf = dd.get("pools_finance") or {}
    assert vp.get("pre_depeg_avg_usd") is not None
    assert 0.90 <= float(vp["pre_depeg_avg_usd"]) <= 1.05, (
        f"Expected restored VUSD pre-depeg avg ~$0.99, got {vp.get('pre_depeg_avg_usd')}"
    )
    assert "binance" not in str(vp.get("price_source") or "").lower()
    assert float(pf.get("total_volume_all_time_usd") or 0.0) >= 25_000_000.0, (
        f"Expected restored Pools all-time volume ~$35M, got {pf.get('total_volume_all_time_usd')}"
    )
    assert "binance" not in str(pf.get("all_time_price_source") or "").lower()

    # Meta price waterfall status
    ss = (snap.get("meta") or {}).get("source_status") or {}
    assert (ss.get("iota_daily_price_waterfall") or {}).get("status") == "ok"

    # All new live Wave-9 + Wave-7 top-level sections populated cleanly
    for key in (
        "human_activity",
        "virtue_risk_live",
        "defi_live_telemetry",
        "tokenlabs_live",
        "realworld_live_telemetry",
        "validator_yield_forensics",
        "macro_guardrails",
    ):
        assert isinstance(snap.get(key), dict) and snap[key], f"Missing or empty section: {key}"

    assert (snap["human_activity"].get("summary_30d") or {}).get("core_everyday_humans_30d", 0) > 1000
    assert len(snap["human_activity"].get("top_destinations_30d") or []) >= 12
    assert len(((snap["human_activity"].get("circadian_24h_utc") or {}).get("hourly_30d") or [])) == 24
    assert (snap["validator_yield_forensics"].get("active_validator_count") or 0) >= 50
    assert (snap["defi_live_telemetry"].get("health") or {}).get("sections_ok", 0) == 10
    assert (snap["realworld_live_telemetry"].get("meta") or {}).get("collectors_ok", 0) == 14

    # Wave-7 TokenLabs Multi-Product DeFi Explorer live contract checks
    tl_live = snap["tokenlabs_live"]
    tl_sum = tl_live.get("summary") or {}
    assert float(tl_sum.get("net_unduplicated_tvl_usd") or 0.0) > 200_000.0
    tl_comp = tl_sum.get("tvl_components_net_usd") or {}
    assert abs(
        (
            float(tl_comp.get("viota_lst_usd") or 0.0)
            + float(tl_comp.get("pure_tln_staking_usd") or 0.0)
            + float(tl_comp.get("forge_amm_ex_viota_usd") or 0.0)
            + float(tl_comp.get("forge_curves_usd") or 0.0)
        )
        - float(tl_sum.get("net_unduplicated_tvl_usd") or 0.0)
    ) <= 0.1
    assert int((tl_live.get("swaps_and_amm") or {}).get("pool_count") or 0) >= 2
    assert int((tl_live.get("forge_launchpad") or {}).get("total_launched_tokens") or 0) >= 86
    assert int((tl_live.get("forge_launchpad") or {}).get("graduated_count") or 0) >= 1
    tl_farm = ((tl_live.get("staking_and_farming") or {}).get("farming_hub") or {})
    assert int(tl_farm.get("active_pools_count") or 0) >= 8
    tl_tok = tl_live.get("tln_tokenomics_and_utilities") or {}
    assert float(tl_tok.get("live_supply_tln") or 0.0) > 5_000_000.0
    assert float(tl_tok.get("staked_in_farms_pct") or 0.0) > 50.0
    assert (tl_tok.get("nft_marketplace_prelaunch") or {}).get("public_enabled") is False
    assert len(tl_tok.get("not_found_on_mainnet") or []) == 4

    # Wave 5 live Virtue R03-B + R03-C regression checks
    vr_live = (snap["virtue_risk_live"].get("live_book") or {})
    assert len(vr_live.get("slider_curve") or []) >= 25
    assert len(vr_live.get("all_cdps") or []) >= 50
    assert len(vr_live.get("vaults_by_risk") or []) >= 10
    assert ((vr_live.get("earn_pool") or {}).get("whale1") or {}).get("share_pct", 0) > 50.0
    vr_hist = (snap["virtue_risk_live"].get("history") or {})
    sp_days = ((vr_hist.get("stability_pool_earn") or {}).get("daily_series") or [])
    assert len(sp_days) >= 400
    assert sp_days[-1].get("iota_usd") is not None and float(sp_days[-1]["iota_usd"]) > 0
    hl = (vr_hist.get("historical_liquidations") or {})
    assert int(hl.get("total_liquidation_txs") or 0) >= 300
    assert float(hl.get("total_absorbed_vusd") or 0.0) > 1_000_000.0
    assert float(((vr_hist.get("plan_b_repayment") or {}).get("repayment_pct")) or 0.0) == pytest.approx(73.55, abs=0.1)

    # Wave 5 + Wave 7 TuringCerts 3-tier verified company directory + 20M surge regression checks
    rw_live = snap["realworld_live_telemetry"]
    tc_dir_wrap = rw_live.get("turingcerts_companies_directory") or {}
    tc_dir = tc_dir_wrap.get("data") if isinstance(tc_dir_wrap.get("data"), dict) else tc_dir_wrap
    tc_companies = tc_dir.get("turingcerts_companies") or []
    assert len(tc_companies) >= 35
    fubon_matches = [c for c in tc_companies if "fubon" in str(c.get("name") or "").lower()]
    assert fubon_matches and fubon_matches[0].get("provenance_tier") == "verified_onchain_did"
    assert len(tc_dir.get("other_iota_companies") or []) >= 10
    assert int((tc_dir.get("tier_counts") or {}).get("external_partners_verified_onchain") or 0) == 2
    assert int((tc_dir.get("shared_pool_summary") or {}).get("pre_onboarded_shared_pool_dids") or 0) >= 900

    # Wave-7 Real-World Deep Attribution sub-blocks
    twin_cf = ((rw_live.get("twin_corridor_forensics") or {}).get("data") or {})
    assert float((twin_cf.get("tier1_onchain") or {}).get("gas_station_balance_iota") or 0.0) > 500.0
    assert len((twin_cf.get("tier2_correlated_signature") or {}).get("holiday_matrix") or []) == 8
    assert (twin_cf.get("privacy_boundary") or {}).get("zero_onchain_pii_verified") is True

    orobo_en18 = (((rw_live.get("orobo_dpp_store") or {}).get("data") or {}).get("en18223_verified_partners") or {})
    assert int(orobo_en18.get("matched_dpps_count") or 0) == 93
    assert int(orobo_en18.get("durapower_total_packs") or 0) == 89
    assert float(orobo_en18.get("durapower_mwh_dec_packs") or 0.0) == pytest.approx(22.75, abs=0.05)
    orobo_fp = orobo_en18.get("featured_passports") or []
    assert len(orobo_fp) >= 6
    assert any("VDL" in str(p.get("company") or "") and str(p.get("verify_url") or "").startswith("https://orobo.io/dpp/") and len(str(p.get("sha256_prefix") or "")) >= 12 for p in orobo_fp)
    assert any("Spierings" in str(p.get("company") or "") and str(p.get("sha256_prefix") or "").startswith("5ac2b644") for p in orobo_fp)
    assert any("Alba" in str(p.get("company") or "") and p.get("is_demo") is True for p in orobo_fp)

    oid_live = ((rw_live.get("objectid_partners_live") or {}).get("data") or {})
    assert int(oid_live.get("packages_tracked") or 0) == 31
    assert int((oid_live.get("dec24_aa_sponsor_drain_excluded") or {}).get("excluded_txs") or 0) == 106
    assert len(oid_live.get("verified_partners") or []) >= 5
    assert len(oid_live.get("featured_proof_cards") or []) >= 4

    oto_sec = ((rw_live.get("otomorph_and_secondary_live") or {}).get("data") or {})
    oto_data = oto_sec.get("otomorph") or {}
    assert int(oto_data.get("packages_count") or 0) == 6
    car_passports = oto_data.get("car_passports") or []
    assert len(car_passports) >= 82
    siv_cars = [c for c in car_passports if c.get("is_siv_real")]
    assert 16 <= len(siv_cars) <= 24
    assert all(str(c.get("explorer_url") or "").startswith("https://iotascan.com/mainnet/object/0x") for c in car_passports)
    assert any("SPRINTER" in str(c.get("model") or "").upper() for c in siv_cars)
    # Regression guard: zero dead/CORP-blocked ipfs.io or w3s.link image URLs (all active IPFS rewritten to gateway.pinata.cloud)
    car_imgs = [str(c.get("image_url") or "") for c in car_passports if c.get("image_url")]
    assert len(car_imgs) >= 40
    assert not any("ipfs.io" in u or "w3s.link" in u for u in car_imgs)
    assert any(u.startswith("https://gateway.pinata.cloud/ipfs/") for u in car_imgs)
    assert (oto_sec.get("excluded_non_organic_heartbeat") or {}).get("status") == "automated_heartbeat"

    # Wave-8 clickable featured_proof_cards coverage across other real-world rails
    assert len(((rw_live.get("twin_corridor_forensics") or {}).get("data") or {}).get("featured_proof_cards") or []) >= 3
    assert len(((rw_live.get("incucai_argentina") or {}).get("data") or {}).get("featured_proof_cards") or []) >= 3
    assert len(((rw_live.get("siemens_sirius_trails") or {}).get("data") or {}).get("featured_proof_cards") or []) >= 2
    assert len(((rw_live.get("jumbo_block_dual") or {}).get("data") or {}).get("featured_proof_cards") or []) >= 2
    assert len(((rw_live.get("wot_id_registry") or {}).get("data") or {}).get("featured_proof_cards") or []) >= 2

    tc_20m = rw_live.get("turingcerts_monthly_20m") or {}
    assert len(tc_20m.get("months") or []) >= 19
    assert int(tc_20m.get("total_backfill_txs") or 0) > 300_000
    assert any(m.get("month_utc") == "2025-11" and m.get("is_backfill_month") for m in tc_20m.get("months") or [])

    # Wave 5 Salus 33-parcel live ledger regression check
    sal_data = ((rw_live.get("salus_v2_live") or {}).get("data") or {})
    all_salus = sal_data.get("all_parcels") or []
    assert len(all_salus) >= 33
    genesis_matches = [p for p in all_salus if str(p.get("ref_code") or "") == "TA-250530-PRI.001"]
    assert genesis_matches and float(genesis_matches[0].get("weight_kg") or 0.0) == pytest.approx(474.5, abs=0.1)

    # Regression guard: security_budget must never silently serialize as 0.0
    sb = (snap["macro_guardrails"].get("security_budget") or {})
    assert float(sb.get("annualized_staking_rewards_iota") or 0.0) > 200_000_000.0
    assert float(sb.get("annualized_fee_burn_iota") or 0.0) > 100_000.0
    assert float(sb.get("fee_burn_offset_pct") or 0.0) > 0.01
    assert float((sb.get("deflation_breakeven") or {}).get("required_paid_tps_1x_rgp") or 0.0) > 4000.0


