"""Unified site-wide on-chain Notification Center & €0/mo Atom/JSON alert feeds.

Deterministically derives ~14-16 high-signal, bilingual (EN + DE) notifications
from `snapshot.json` across 5 clear categories:
  1. `salus_trade`  — Live non-test Salus v2 DWR NFT trade milestones (FHC, mints, secondary transfers)
  2. `real_world`   — Real-world IoT / trade / shared-rail milestones (JUMBO BLOCK, WoT-ID, TWIN)
  3. `defi_lst`     — DeFi, Stablecoin & LST signals (Swirl rotation / Idunn+BALDUR, REAL Markets, VUSD, USDT0/iBTC)
  4. `exchanges`    — CEX reserve flows, cold-wallet rotations & whale distribution signals
  5. `network`      — Attribution drift guard, organic DAU peaks, monetary burn, gasless UX & .iota renewal cliff

All IDs are strictly deterministic and tied to underlying on-chain facts/dates/TXs
so `localStorage` read-state and GitHub Actions semantic diffcheck remain rock-solid.
Strict unit invariant: `IOTA` only (zero forbidden unit prefixes/legacy tickers).
"""

from __future__ import annotations

import json
import re
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

DASHBOARD_BASE_URL = "https://iota-analyzer.idxiota.workers.dev"
ATOM_NS = "http://www.w3.org/2005/Atom"
FORBIDDEN_UNIT_RE = re.compile(r"(?i)\b(?:[nkmgt]i" + r"ota|s" + r"mr)\b")

CATEGORIES: tuple[str, ...] = (
    "salus_trade",
    "real_world",
    "defi_lst",
    "exchanges",
    "network",
)

WEEKDAYS_EN: tuple[str, ...] = ("MO", "TU", "WE", "TH", "FR", "SA", "SU")


def _fmt_date_label_utc(iso_or_date: str | None) -> str:
    """Format `YYYY-MM-DD` or ISO timestamp as `YYYY-MM-DD (WD)`."""
    if not iso_or_date:
        return ""
    ymd = str(iso_or_date).strip()[:10]
    try:
        dt = datetime.strptime(ymd, "%Y-%m-%d").replace(tzinfo=timezone.utc)
        return f"{ymd} ({WEEKDAYS_EN[dt.weekday()]})"
    except ValueError:
        return ymd


def _day_to_ts_utc(ymd: str | None) -> str:
    if not ymd:
        return datetime.now(timezone.utc).strftime("%Y-%m-%dT00:00:00Z")
    s = str(ymd).strip()
    if "T" in s:
        return s if s.endswith("Z") else s[:19] + "Z"
    return f"{s[:10]}T23:59:59Z"


def _fmt_compact_iota(val: float, signed: bool = False, de: bool = False) -> str:
    """Format an IOTA amount compactly (strict `IOTA` unit only — never prefixed)."""
    v = float(val or 0.0)
    sign = "+" if (signed and v > 0) else ("-" if v < 0 else "")
    av = abs(v)
    if av >= 1_000_000_000:
        num = f"{av / 1e9:.2f}"
        unit_w = "Mrd." if de else "B"
    elif av >= 1_000_000:
        num = f"{av / 1e6:.2f}"
        unit_w = "Mio." if de else "M"
    elif av >= 10_000:
        num = f"{av / 1e3:.1f}"
        unit_w = "Tsd." if de else "K"
    elif av >= 1:
        num = f"{av:,.0f}"
        unit_w = ""
    else:
        num = f"{av:.4f}"
        unit_w = ""
    if de:
        num = num.replace(",", "_").replace(".", ",").replace("_", ".")
    if unit_w:
        return f"{sign}{num} {unit_w} IOTA" if de else f"{sign}{num}{unit_w} IOTA"
    return f"{sign}{num} IOTA"


def _fmt_compact_usd(val: float, signed: bool = False, de: bool = False) -> str:
    v = float(val or 0.0)
    sign = "+" if (signed and v > 0) else ("-" if v < 0 else "")
    av = abs(v)
    if av >= 1_000_000_000:
        num = f"{av / 1e9:.2f}B"
    elif av >= 1_000_000:
        num = f"{av / 1e6:.2f}M"
    elif av >= 10_000:
        num = f"{av / 1e3:.1f}K"
    else:
        num = f"{av:,.2f}"
    if de:
        num = num.replace(",", "_").replace(".", ",").replace("_", ".")
    return f"{sign}${num}"


def _fmt_int(val: Any, de: bool = False) -> str:
    n = int(round(float(val or 0)))
    s = f"{n:,}"
    return s.replace(",", ".") if de else s


def _fmt_pct(val: Any, digits: int = 1, signed: bool = False, de: bool = False) -> str:
    v = float(val or 0.0)
    fmt = f"{v:+.{digits}f}" if signed else f"{v:.{digits}f}"
    if de:
        fmt = fmt.replace(".", ",")
    return f"{fmt}%"


def _extract_custody_fhc_from_ev(ev: dict[str, Any], trade: dict[str, Any]) -> tuple[list[str], str | None]:
    fhc_nums = [str(x) for x in (ev.get("fhc_numbers") or []) if x]
    if not fhc_nums:
        fhc_nums = [
            str(c.get("number"))
            for c in (trade.get("funder_holding_certificates") or [])
            if isinstance(c, dict) and c.get("number")
        ]
    custody = ev.get("custody_stage") or trade.get("custody_stage")
    return fhc_nums, custody


def build_site_alerts(
    snapshot: dict[str, Any],
    generated_at_utc: str | None = None,
) -> dict[str, Any]:
    """Deterministically build unified site-wide notifications across all 5 categories."""
    meta = snapshot.get("meta") or {}
    gen_utc = (
        generated_at_utc
        or meta.get("generated_at_utc")
        or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    )
    sh = snapshot.get("sentio_historical") or {}
    cs = sh.get("coverage_summary") or {}
    cutoff_day = (
        str(meta.get("complete_utc_day_cutoff") or cs.get("as_of_complete_utc_day") or "")[:10]
        or gen_utc[:10]
    )

    items: list[dict[str, Any]] = []
    seen_ids: set[str] = set()

    def _add_item(item: dict[str, Any], sort_weight: int) -> None:
        aid = str(item["id"])
        if aid in seen_ids:
            return
        seen_ids.add(aid)
        item["_sort_weight"] = sort_weight
        items.append(item)

    # =========================================================================
    # 0. PRIORITY GUARD: Attribution Drift Alert (only when drift_alert is True)
    # =========================================================================
    if cs.get("drift_alert") is True:
        _add_item(
            {
                "id": f"net:drift:{cutoff_day}",
                "category": "network",
                "severity": "high",
                "timestamp_utc": _day_to_ts_utc(cutoff_day),
                "date_label_utc": _fmt_date_label_utc(cutoff_day),
                "badge_en": "DRIFT ALERT",
                "badge_de": "DRIFT-WARNUNG",
                "title_en": "Attribution Drift Alert (>5% Unattributed PTBs)",
                "title_de": "Zuordnungs-Drift-Warnung (>5% unzugeordnete PTBs)",
                "summary_en": (
                    "An unregistered Move package or protocol upgrade exceeded 5% of trailing 7D "
                    "non-HFT PTBs. Inspect Real World -> Radar [D] immediately."
                ),
                "summary_de": (
                    "Ein unerfasster Vertrag oder ein Protokoll-Upgrade überstieg 5% der 7T-PTBs "
                    "(ohne HFT). Bitte sofort im Bereich Real World -> Radar [D] prüfen."
                ),
                "metric_text": ">5% 7D Drift",
                "route_hash": "#realworld",
                "external_url": None,
                "external_label_en": None,
                "external_label_de": None,
            },
            sort_weight=100,
        )

    # =========================================================================
    # 1. CATEGORY: `salus_trade` — Live Non-Test Salus v2 Trade Milestones
    # =========================================================================
    salus = snapshot.get("salus_trades") or {}
    v2_trades = salus.get("v2_trades") or []
    v2_by_oid = {str(t.get("object_id")): t for t in v2_trades if isinstance(t, dict) and t.get("object_id")}
    salus_events = salus.get("events") or []

    salus_added = 0
    for ev in salus_events:
        if salus_added >= 5:
            break
        if not isinstance(ev, dict) or ev.get("is_likely_test") or ev.get("trade_status") != "live":
            continue
        action = str(ev.get("action") or "")
        oid = str(ev.get("object_id") or "")
        tx_dig = str(ev.get("tx_digest") or "")
        tr = v2_by_oid.get(oid) or {}
        issuer = str(tr.get("issuer") or "")
        sender = str(ev.get("sender") or "")
        # Skip initial issuer->holder delivery transfer (occurs ~2s after mint) to avoid duplicate alerts;
        # always emit mints, custody/FHC update_metadata, and any secondary holder->new-holder transfers!
        if action == "transfer" and issuer and sender == issuer:
            continue

        mat = str(ev.get("material") or tr.get("material") or "Metal")
        form_t = str(ev.get("form_type") or tr.get("form_type") or "Concentrate")
        mat_form = f"{mat} {form_t}"
        uuid_short = str(ev.get("dwr_uuid") or oid)[:8]
        ts_utc = str(ev.get("timestamp_utc") or _day_to_ts_utc(cutoff_day))
        comp_gas = float(ev.get("comp_gas_iota") or 0.0)
        dp = tr.get("dwr_page") or {}
        op_steps = len(dp.get("operational_timeline") or [])
        fhc_nums, custody = _extract_custody_fhc_from_ev(ev, tr)
        dwr_url = ev.get("dwr_url") or tr.get("dwr_url")

        if action == "update_metadata" and fhc_nums:
            fhc_str = ", ".join(fhc_nums)
            sev = "high"
            weight = 96
            b_en, b_de = "SALUS FHC", "SALUS FHC"
            t_en = f"Salus v2 Financed Trade: {fhc_str} Issued ({mat_form})"
            t_de = f"Salus v2 Finanzierter Trade: {fhc_str} ausgestellt ({mat_form})"
            s_en = (
                f"Parcel {uuid_short} updated on-chain with Custody '{custody or 'Storage'}' and "
                f"Funder Holding Certificate {fhc_str} ({op_steps} Salus App milestones; "
                f"{comp_gas:.4f} IOTA gas burned, 100% sponsored)."
            )
            s_de = (
                f"Charge {uuid_short} on-chain aktualisiert: Verwahrung '{custody or 'Storage'}' & "
                f"Finanzierungszertifikat {fhc_str} ({op_steps} Salus-App-Meilensteine; "
                f"{comp_gas:.4f} IOTA Gas verbrannt, 100% gesponsert)."
            )
            m_txt = f"{fhc_str} · {custody or 'Storage'}"
        elif action == "update_metadata":
            sev = "medium"
            weight = 87
            b_en, b_de = "SALUS CUSTODY", "SALUS VERWAHRUNG"
            t_en = f"Salus v2 Custody Updated ({custody or 'Updated'}) — {mat_form} ({uuid_short})"
            t_de = f"Salus v2 Verwahrung aktualisiert ({custody or 'Aktualisiert'}) — {mat_form} ({uuid_short})"
            s_en = (
                f"On-chain metadata updated for live Salus v2 DWR {uuid_short} "
                f"({comp_gas:.4f} IOTA gas burned, 100% gas-sponsored)."
            )
            s_de = (
                f"On-Chain-Metadaten für Live-Salus-v2-DWR {uuid_short} aktualisiert "
                f"({comp_gas:.4f} IOTA Gas verbrannt, 100% gas-gesponsert)."
            )
            m_txt = f"Custody: {custody or 'Updated'}"
        elif action in ("transfer", "transfer_with_metadata"):
            sev = "medium"
            weight = 88
            b_en, b_de = "SALUS TRANSFER", "SALUS TRANSFER"
            t_en = f"Salus v2 Secondary DWR Transfer — {mat_form} ({uuid_short})"
            t_de = f"Salus v2 DWR-Eigentümerwechsel — {mat_form} ({uuid_short})"
            s_en = (
                f"Live Salus v2 DWR parcel {uuid_short} changed holder on IOTA Mainnet "
                f"({comp_gas:.4f} IOTA gas burned, 100% sponsored)."
            )
            s_de = (
                f"Live-Salus-v2-DWR-Charge {uuid_short} hat auf dem IOTA-Mainnet den Halter gewechselt "
                f"({comp_gas:.4f} IOTA Gas verbrannt, 100% gesponsert)."
            )
            m_txt = f"DWR {uuid_short}"
        else:
            # mint
            sev = "medium"
            weight = 86 - salus_added
            b_en, b_de = "SALUS DWR MINT", "SALUS DWR MINT"
            t_en = f"Salus v2 DWR Minted: {mat_form} ({uuid_short})"
            t_de = f"Salus v2 DWR geprägt: {mat_form} ({uuid_short})"
            fin_note_en = (
                "Financed & Marketplace Listed on Salus App"
                if dp.get("financing_accepted")
                else "Verified Live on Salus App"
            )
            fin_note_de = (
                "Finanziert & auf dem Salus-Marktplatz gelistet"
                if dp.get("financing_accepted")
                else "Verifiziert live in der Salus App"
            )
            s_en = (
                f"{fin_note_en} ({op_steps} operational timeline milestones; "
                f"{comp_gas:.4f} IOTA gas burned, 100% sponsored on single-package v2)."
            )
            s_de = (
                f"{fin_note_de} ({op_steps} operative Meilensteine; "
                f"{comp_gas:.4f} IOTA Gas verbrannt, 100% gesponsert auf Einzelpaket v2)."
            )
            m_txt = f"{'Financed · ' if dp.get('financing_accepted') else ''}{op_steps} stages"

        _add_item(
            {
                "id": f"salus:v2:{oid}:{tx_dig}",
                "category": "salus_trade",
                "severity": sev,
                "timestamp_utc": ts_utc,
                "date_label_utc": _fmt_date_label_utc(ts_utc),
                "badge_en": b_en,
                "badge_de": b_de,
                "title_en": t_en,
                "title_de": t_de,
                "summary_en": s_en,
                "summary_de": s_de,
                "metric_text": m_txt,
                "route_hash": f"#project/salus-platform?trade={oid}",
                "external_url": dwr_url,
                "external_label_en": "Salus App" if dwr_url else None,
                "external_label_de": "Salus App" if dwr_url else None,
            },
            sort_weight=weight,
        )
        salus_added += 1

    # =========================================================================
    # 2. CATEGORY: `real_world` — Physical Infrastructure & Shared-Rail Signals
    # =========================================================================
    rw_list = (sh.get("entity_attribution") or {}).get("real_world_projects") or []
    rw_by_id = {str(e.get("id")): e for e in rw_list if isinstance(e, dict)}
    jb_ent = rw_by_id.get("jumbo-block") or {}
    jb_dir = (snapshot.get("entity_directory") or {}).get("jumbo-block") or {}
    jb_tel = jb_dir.get("anchor_telemetry") or jb_ent.get("anchor_telemetry") or {}
    if jb_tel and int(jb_tel.get("prod_anchors_complete") or 0) > 0:
        up_pct = float(jb_tel.get("uptime_pct") or 0.0)
        days_ok = int(jb_tel.get("complete_days_meeting_cadence") or 0)
        days_tot = int(jb_tel.get("complete_days_total") or 0)
        prod_anc = int(jb_tel.get("prod_anchors_complete") or 0)
        prod_rec = int(jb_tel.get("anchored_records_prod") or 0)
        plants = int(jb_tel.get("active_verified_plants") or 0)
        _add_item(
            {
                "id": f"rw:jumboblock:uptime:{cutoff_day}",
                "category": "real_world",
                "severity": "medium",
                "timestamp_utc": _day_to_ts_utc(cutoff_day),
                "date_label_utc": _fmt_date_label_utc(cutoff_day),
                "badge_en": "REAL WORLD IOT",
                "badge_de": "REAL WORLD IOT",
                "title_en": f"JUMBO BLOCK Live Plant: {_fmt_pct(up_pct, 1)} Uptime ({days_ok}/{days_tot}d)",
                "title_de": f"JUMBO BLOCK Anlage: {_fmt_pct(up_pct, 1, de=True)} Verfügbarkeit ({days_ok}/{days_tot}T)",
                "summary_en": (
                    f"{plants} verified German stormwater plant anchored {_fmt_int(prod_anc)} production "
                    f"batches ({_fmt_int(prod_rec)} IoT sensor records) on complete UTC days with 0 spoofed contracts."
                ),
                "summary_de": (
                    f"{plants} verifizierte deutsche Regenwasser-Anlage verankerte {_fmt_int(prod_anc, True)} "
                    f"Produktions-Anker ({_fmt_int(prod_rec, True)} IoT-Messwerte) an vollständigen UTC-Tagen (0 Spoofing)."
                ),
                "metric_text": f"{_fmt_pct(up_pct, 1)} · {_fmt_int(prod_rec)} IoT",
                "route_hash": "#project/jumbo-block",
                "external_url": None,
                "external_label_en": None,
                "external_label_de": None,
            },
            sort_weight=78,
        )

    fw_stacked = sh.get("framework_daily_stacked") or {}
    fw_peaks = fw_stacked.get("peak_drivers") or []
    if fw_peaks:
        top_pk = fw_peaks[0]
        pk_d = str(top_pk.get("d") or cutoff_day)
        pk_tx = int(top_pk.get("total_tx") or 0)
        pk_gas = float(top_pk.get("gas_iota") or 0.0)
        drvs = top_pk.get("drivers") or []
        d0 = drvs[0] if drvs else {}
        d0_name = str(d0.get("name") or "WoT-ID")
        d0_sh = float(d0.get("share_pct") or 0.0)
        _add_item(
            {
                "id": f"rw:frameworks:peak:{pk_d}",
                "category": "real_world",
                "severity": "medium",
                "timestamp_utc": _day_to_ts_utc(pk_d),
                "date_label_utc": _fmt_date_label_utc(pk_d),
                "badge_en": "SHARED RAILS",
                "badge_de": "SHARED RAILS",
                "title_en": f"IOTA Frameworks Residual Peak: {_fmt_int(pk_tx)} TX ({_fmt_pct(d0_sh, 1)} WoT-ID)",
                "title_de": f"IOTA-Frameworks-Spitze: {_fmt_int(pk_tx, True)} TX ({_fmt_pct(d0_sh, 1, de=True)} WoT-ID)",
                "summary_en": (
                    f"Top unattributed shared-rail day in trailing 60D ({_fmt_date_label_utc(pk_d)}): "
                    f"{d0_name} drove {_fmt_pct(d0_sh, 1)} of {_fmt_int(pk_tx)} TXs ({pk_gas:.2f} IOTA gas burned)."
                ),
                "summary_de": (
                    f"Stärkster Shared-Rail-Tag der letzten 60T ({_fmt_date_label_utc(pk_d)}): "
                    f"{d0_name} stellte {_fmt_pct(d0_sh, 1, de=True)} von {_fmt_int(pk_tx, True)} TXs ({pk_gas:.2f} IOTA Gas)."
                ),
                "metric_text": f"{_fmt_int(pk_tx)} TX · {pk_gas:.2f} IOTA",
                "route_hash": "#realworld",
                "external_url": None,
                "external_label_en": None,
                "external_label_de": None,
            },
            sort_weight=75,
        )

    twin_ent = rw_by_id.get("twin-immutable-proof") or {}
    tc_ent = rw_by_id.get("turingcerts") or {}
    tf_ent = rw_by_id.get("iota-trade-finance") or {}
    if int(twin_ent.get("tx_all") or 0) > 0:
        twin_all = int(twin_ent.get("tx_all") or 0)
        twin_30 = int(twin_ent.get("tx_30d") or 0)
        tc_30 = int(tc_ent.get("tx_30d") or 0)
        tf_all = int(tf_ent.get("tx_all") or 0)
        twin_last = str(twin_ent.get("last_active_utc") or _day_to_ts_utc(cutoff_day))
        _add_item(
            {
                "id": f"rw:twin:cadence:{cutoff_day}",
                "category": "real_world",
                "severity": "info",
                "timestamp_utc": twin_last if "T" in twin_last else _day_to_ts_utc(cutoff_day),
                "date_label_utc": _fmt_date_label_utc(twin_last),
                "badge_en": "TRADE & ID",
                "badge_de": "HANDEL & ID",
                "title_en": f"TWIN Live Cadence: {_fmt_int(twin_all)} Total TXs ({_fmt_int(twin_30)} in 30D)",
                "title_de": f"TWIN Live-Aktivität: {_fmt_int(twin_all, True)} TXs gesamt ({_fmt_int(twin_30, True)} in 30T)",
                "summary_en": (
                    f"Zero double-counting across dedicated + shared rails. Active peers: "
                    f"TuringCerts ({_fmt_int(tc_30)} 30D TXs) and IOTA Trade Finance pilot ({_fmt_int(tf_all)} TXs)."
                ),
                "summary_de": (
                    f"Ohne Doppelzählung über dedizierte + Shared-Rails. Aktive Projekte: "
                    f"TuringCerts ({_fmt_int(tc_30, True)} 30T-TXs) und IOTA Trade Finance Pilot ({_fmt_int(tf_all, True)} TXs)."
                ),
                "metric_text": f"{_fmt_int(twin_30)} 30D TX",
                "route_hash": "#project/twin-immutable-proof",
                "external_url": None,
                "external_label_en": None,
                "external_label_de": None,
            },
            sort_weight=62,
        )

    # =========================================================================
    # 3. CATEGORY: `defi_lst` — DeFi, Stablecoins & Liquid Staking
    # =========================================================================
    db = snapshot.get("defi_and_bridges") or {}
    dd = snapshot.get("defi_deep_dive") or {}
    lst_a = dd.get("lst_staking_analytics") or {}
    swirl_sun = lst_a.get("swirl_sunset") or {}
    idunn_blk = lst_a.get("idunn_staking") or {}

    if swirl_sun and float(swirl_sun.get("nov_dec_net_outflow_iota") or 0.0) < -10_000_000:
        sw_out = float(swirl_sun.get("nov_dec_net_outflow_iota") or 0.0)
        sw_rem = float(swirl_sun.get("remaining_underlying_iota") or 0.0)
        tl_in = float(swirl_sun.get("tokenlabs_nov_dec_net_inflow_iota") or 0.0)
        id_tot = float(idunn_blk.get("combined_tvl_iota") or 0.0)
        id_pct_sw = float(idunn_blk.get("pct_of_swirl_tvl") or 0.0)
        _add_item(
            {
                "id": f"defi:lst:swirl-rotation:{cutoff_day}",
                "category": "defi_lst",
                "severity": "high",
                "timestamp_utc": _day_to_ts_utc(cutoff_day),
                "date_label_utc": _fmt_date_label_utc(cutoff_day),
                "badge_en": "LST ROTATION",
                "badge_de": "LST-ROTATION",
                "title_en": (
                    f"Swirl Outflow ({_fmt_compact_iota(sw_out, True)}) vs. "
                    f"Idunn/BALDUR ({_fmt_compact_iota(id_tot)})"
                ),
                "title_de": (
                    f"Swirl-Abfluss ({_fmt_compact_iota(sw_out, True, de=True)}) vs. "
                    f"Idunn/BALDUR ({_fmt_compact_iota(id_tot, de=True)})"
                ),
                "summary_en": (
                    f"Only {_fmt_compact_iota(sw_rem)} remains in Swirl (contract still paused=false), "
                    f"while TokenLabs captured {_fmt_compact_iota(tl_in, True)} and Idunn + BALDUR "
                    f"reached {_fmt_pct(id_pct_sw, 1)} of Swirl TVL."
                ),
                "summary_de": (
                    f"Nur {_fmt_compact_iota(sw_rem, de=True)} verbleiben in Swirl (paused=false), "
                    f"während TokenLabs {_fmt_compact_iota(tl_in, True, de=True)} anzog und Idunn + BALDUR "
                    f"bereits {_fmt_pct(id_pct_sw, 1, de=True)} der Swirl-TVL erreichen."
                ),
                "metric_text": f"Idunn {_fmt_compact_iota(id_tot)}",
                "route_hash": "#defi/lst-staking",
                "external_url": None,
                "external_label_en": None,
                "external_label_de": None,
            },
            sort_weight=93,
        )

    rmf = sh.get("real_markets_forensics") or {}
    v7 = rmf.get("v7_anomaly_summary") or {}
    unidx_rm = (db.get("unindexed_real_markets_vaults") or {}).get("total_unindexed_usdt0_usd")
    if unidx_rm is not None and float(unidx_rm) > 0:
        rm_usd = float(unidx_rm)
        gap_pct = float(db.get("defillama_tvl_gap_pct") or 0.0)
        tot_incl_lst = float(db.get("adjusted_total_defi_incl_lst_usd") or 0.0)
        fee_mult = float(v7.get("fee_yield_multiplier") or 0.0)
        cutover_d = str(v7.get("cutover_utc") or cutoff_day)[:10]
        nvda_vol = float(v7.get("nvda_day1_vol_usd") or 0.0)
        _add_item(
            {
                "id": f"defi:real-markets:v7-gap:{cutover_d}",
                "category": "defi_lst",
                "severity": "high",
                "timestamp_utc": _day_to_ts_utc(cutoff_day),
                "date_label_utc": _fmt_date_label_utc(cutoff_day),
                "badge_en": "DEFI & PERPS",
                "badge_de": "DEFI & PERPS",
                "title_en": (
                    f"REAL Markets: {_fmt_compact_usd(rm_usd)} Unindexed Vaults & "
                    f"{fee_mult:.1f}x v7 Fee Yield"
                ),
                "title_de": (
                    f"REAL Markets: {_fmt_compact_usd(rm_usd, de=True)} unindexierte Vaults & "
                    f"{str(round(fee_mult, 1)).replace('.', ',')}x v7-Gebührenertrag"
                ),
                "summary_en": (
                    f"{_fmt_pct(gap_pct, 1)} DefiLlama TVL blind spot (Gross DeFi incl. all 4 LSTs: "
                    f"{_fmt_compact_usd(tot_incl_lst)}). Post-v7 fees jumped {fee_mult:.1f}x and "
                    f"NVDA-USDT launched at {_fmt_compact_usd(nvda_vol)} Day-1 volume."
                ),
                "summary_de": (
                    f"{_fmt_pct(gap_pct, 1, de=True)} DefiLlama-TVL-Lücke (Gesamt-DeFi inkl. aller 4 LSTs: "
                    f"{_fmt_compact_usd(tot_incl_lst, de=True)}). Nach v7 stiegen Gebühren {str(round(fee_mult, 1)).replace('.', ',')}x; "
                    f"NVDA-USDT startete mit {_fmt_compact_usd(nvda_vol, de=True)} Tag-1-Volumen."
                ),
                "metric_text": f"{_fmt_compact_usd(tot_incl_lst)} DeFi+LST",
                "route_hash": "#real-markets",
                "external_url": None,
                "external_label_en": None,
                "external_label_de": None,
            },
            sort_weight=91,
        )

    vusd_hist = dd.get("vusd_peg_history") or {}
    if vusd_hist and float(vusd_hist.get("latest_usd") or 1.0) < 0.85:
        v_now = float(vusd_hist.get("latest_usd") or 0.0)
        v_pre = float(vusd_hist.get("pre_depeg_avg_usd") or 1.0)
        v_low = float(vusd_hist.get("trough_usd") or 0.0)
        v_day = str(vusd_hist.get("latest_date_utc") or cutoff_day)[:10]
        depeg_pct = (v_now - 1.0) * 100.0
        _add_item(
            {
                "id": f"defi:vusd:peg:{v_day}",
                "category": "defi_lst",
                "severity": "high",
                "timestamp_utc": _day_to_ts_utc(v_day),
                "date_label_utc": _fmt_date_label_utc(v_day),
                "badge_en": "STABLECOIN PEG",
                "badge_de": "STABLECOIN-PEG",
                "title_en": f"VUSD Peg Watch: ${v_now:.4f} on Pools Finance ({_fmt_pct(depeg_pct, 1, True)})",
                "title_de": f"VUSD Peg-Fokus: ${str(round(v_now, 4)).replace('.', ',')} auf Pools Finance ({_fmt_pct(depeg_pct, 1, True, de=True)})",
                "summary_en": (
                    f"Secondary AMM price stands at ${v_now:.4f} (pre-incident avg ${v_pre:.4f}, "
                    f"Aug 29 trough ${v_low:.4f}) following the Aug 28 Switchboard oracle key compromise."
                ),
                "summary_de": (
                    f"Sekundärmarkt-AMM-Kurs bei ${str(round(v_now, 4)).replace('.', ',')} (Vorfall-Schnitt "
                    f"${str(round(v_pre, 4)).replace('.', ',')}, Tief ${str(round(v_low, 4)).replace('.', ',')}) "
                    f"nach dem Switchboard-Oracle-Vorfall vom 28. Aug."
                ),
                "metric_text": f"${v_now:.4f} VUSD",
                "route_hash": "#defi/vusd-peg",
                "external_url": None,
                "external_label_en": None,
                "external_label_de": None,
            },
            sort_weight=89,
        )

    usdt0 = dd.get("usdt0_bridge") or {}
    ibtc = dd.get("echo_ibtc") or {}
    if usdt0 and float(usdt0.get("live_supply_usd") or 0.0) > 0:
        u_sup = float(usdt0.get("live_supply_usd") or 0.0)
        u_net30 = float(((usdt0.get("windows") or {}).get("30d") or {}).get("net_usd") or 0.0)
        u_rm_sh = float(usdt0.get("real_markets_vault_share_pct") or 0.0)
        u_users = int(usdt0.get("unique_users_all") or 0)
        ibtc_note_en = (
            " Echo iBTC bridge remains frozen since 2026-05-21."
            if ibtc.get("bridge_frozen")
            else ""
        )
        ibtc_note_de = (
            " Die Echo-iBTC-Bridge bleibt seit 21.05.2026 eingefroren."
            if ibtc.get("bridge_frozen")
            else ""
        )
        _add_item(
            {
                "id": f"defi:bridge:usdt0:{cutoff_day}",
                "category": "defi_lst",
                "severity": "info",
                "timestamp_utc": _day_to_ts_utc(cutoff_day),
                "date_label_utc": _fmt_date_label_utc(cutoff_day),
                "badge_en": "BRIDGES",
                "badge_de": "BRIDGES",
                "title_en": f"USDT0 Bridge Supply: {_fmt_compact_usd(u_sup)} ({_fmt_compact_usd(u_net30, True)} 30D Net)",
                "title_de": f"USDT0-Bridge-Angebot: {_fmt_compact_usd(u_sup, de=True)} ({_fmt_compact_usd(u_net30, True, de=True)} 30T Netto)",
                "summary_en": (
                    f"{_fmt_pct(u_rm_sh, 1)} of mainnet USDT0 sits in REAL Markets vaults across "
                    f"{_fmt_int(u_users)} unique LayerZero bridgers.{ibtc_note_en}"
                ),
                "summary_de": (
                    f"{_fmt_pct(u_rm_sh, 1, de=True)} des Mainnet-USDT0 liegen in REAL-Markets-Vaults "
                    f"über {_fmt_int(u_users, True)} LayerZero-Nutzer.{ibtc_note_de}"
                ),
                "metric_text": f"{_fmt_compact_usd(u_sup)} USDT0",
                "route_hash": "#bridge/usdt0",
                "external_url": None,
                "external_label_en": None,
                "external_label_de": None,
            },
            sort_weight=64,
        )

    # =========================================================================
    # 4. CATEGORY: `exchanges` — CEX Reserve Netflows & Whale Movements
    # =========================================================================
    cf = sh.get("cex_flows") or {}
    s14 = cf.get("summary_14d") or {}
    exch_cust = snapshot.get("exchange_custody") or {}
    if s14:
        n14 = float((s14.get("named_total") or {}).get("netflow_iota") or 0.0)
        c14 = float((s14.get("clusters_total") or {}).get("netflow_iota") or 0.0)
        tot14 = float((s14.get("all_tracked_total") or {}).get("netflow_iota") or (n14 + c14))
        comb_iota = float(exch_cust.get("combined_all_tracked_iota") or 0.0)
        comb_pct = float(exch_cust.get("combined_pct_of_circulating") or 0.0)
        flow_dir_en = "Net Inflow" if tot14 >= 0 else "Net Outflow"
        flow_dir_de = "Netto-Zufluss" if tot14 >= 0 else "Netto-Abfluss"
        _add_item(
            {
                "id": f"exchanges:cex:netflow-14d:{cutoff_day}",
                "category": "exchanges",
                "severity": "medium",
                "timestamp_utc": _day_to_ts_utc(cutoff_day),
                "date_label_utc": _fmt_date_label_utc(cutoff_day),
                "badge_en": "EXCHANGE FLOWS",
                "badge_de": "BÖRSEN-FLÜSSE",
                "title_en": f"14D Exchange Flows: {_fmt_compact_iota(tot14, True)} Tracked {flow_dir_en}",
                "title_de": f"14T Börsen-Flüsse: {_fmt_compact_iota(tot14, True, de=True)} {flow_dir_de}",
                "summary_en": (
                    f"Named exchanges: {_fmt_compact_iota(n14, True)} vs. Unattributed Clusters U1–U5: "
                    f"{_fmt_compact_iota(c14, True)}. Total tracked exchange custody: "
                    f"{_fmt_compact_iota(comb_iota)} ({_fmt_pct(comb_pct, 1)} of circulating supply)."
                ),
                "summary_de": (
                    f"Verifizierte Börsen: {_fmt_compact_iota(n14, True, de=True)} vs. Cluster U1–U5: "
                    f"{_fmt_compact_iota(c14, True, de=True)}. Gesamter Börsenbestand: "
                    f"{_fmt_compact_iota(comb_iota, de=True)} ({_fmt_pct(comb_pct, 1, de=True)} des Umlaufs)."
                ),
                "metric_text": _fmt_compact_iota(tot14, True),
                "route_hash": "#exchanges",
                "external_url": None,
                "external_label_en": None,
                "external_label_de": None,
            },
            sort_weight=76,
        )

    ww = sh.get("whale_watcher") or {}
    cr = cf.get("cold_rotations") or {}
    gw_sum = (snapshot.get("genesis_whales") or {}).get("summary") or {}
    if ww:
        v30 = str(ww.get("verdict_30d") or "MIXED_BALANCED")
        n30 = float(ww.get("whale_to_cex_net_30d_iota") or 0.0)
        n90 = float(ww.get("whale_to_cex_net_90d_iota") or 0.0)
        rot_legs = int(cr.get("total_legs") or 0)
        rot_int = float(cr.get("internal_share_pct") or 0.0)
        gw_tot = float(gw_sum.get("total_combined_iota") or 0.0)
        gw_pct = float(gw_sum.get("pct_of_total_supply") or 0.0)
        verdict_de_map = {
            "MIXED_BALANCED": "Ausgeglichen",
            "NET_DISTRIBUTING_TO_CEX": "Netto-Abgabe an Börsen",
            "NET_ACCUMULATING": "Netto-Akkumulation",
            "NET_WITHDRAWING_FROM_CEX": "Netto-Abzug von Börsen",
        }
        v30_en = v30.replace("_", " ").title()
        v30_de = verdict_de_map.get(v30.upper(), v30_en)
        _add_item(
            {
                "id": f"exchanges:whales:verdict:{cutoff_day}",
                "category": "exchanges",
                "severity": "medium",
                "timestamp_utc": _day_to_ts_utc(cutoff_day),
                "date_label_utc": _fmt_date_label_utc(cutoff_day),
                "badge_en": "WHALE WATCH",
                "badge_de": "WAL-MONITOR",
                "title_en": f"Whale Flows: {_fmt_compact_iota(n30, True)} (30D) vs. {_fmt_compact_iota(n90, True)} (90D)",
                "title_de": f"Wal-Flüsse: {_fmt_compact_iota(n30, True, de=True)} (30T) vs. {_fmt_compact_iota(n90, True, de=True)} (90T)",
                "summary_en": (
                    f"30D stance is {v30_en}; {_fmt_pct(rot_int, 1)} of {rot_legs} "
                    f"large CEX transfers are verified internal cold rotations. 11 Genesis whales hold "
                    f"{_fmt_compact_iota(gw_tot)} ({_fmt_pct(gw_pct, 1)} of supply)."
                ),
                "summary_de": (
                    f"30T-Signal: {v30_de}; {_fmt_pct(rot_int, 1, de=True)} von {rot_legs} "
                    f"großen Börsen-Transfers sind interne Cold-Wallet-Rotationen. 11 Genesis-Wale halten "
                    f"{_fmt_compact_iota(gw_tot, de=True)} ({_fmt_pct(gw_pct, 1, de=True)} des Angebots)."
                ),
                "metric_text": f"90D {_fmt_compact_iota(n90, True)}",
                "route_hash": "#whales",
                "external_url": None,
                "external_label_en": None,
                "external_label_de": None,
            },
            sort_weight=72,
        )

    # =========================================================================
    # 5. CATEGORY: `network` — Monetary, Organic DAU, Gasless UX & .iota Names
    # =========================================================================
    eco_names = snapshot.get("ecosystem_iota_names") or {}
    if int(eco_names.get("q1_2027_cliff_count") or 0) > 1000:
        cliff_n = int(eco_names.get("q1_2027_cliff_count") or 0)
        cliff_pct = float(eco_names.get("q1_2027_cliff_share_pct") or 0.0)
        act_tot = int(eco_names.get("active_total") or 0)
        rev_iota = float(eco_names.get("primary_revenue_iota") or 0.0)
        _add_item(
            {
                "id": "net:names:cliff-2027q1",
                "category": "network",
                "severity": "high",
                "timestamp_utc": _day_to_ts_utc(cutoff_day),
                "date_label_utc": _fmt_date_label_utc(cutoff_day),
                "badge_en": ".IOTA NAMES",
                "badge_de": ".IOTA NAMEN",
                "title_en": f".iota Renewal Cliff: {_fmt_int(cliff_n)} Names ({_fmt_pct(cliff_pct, 1)}) Expire Q1 2027",
                "title_de": f".iota Verlängerungsklippe: {_fmt_int(cliff_n, True)} Namen ({_fmt_pct(cliff_pct, 1, de=True)}) laufen Q1 2027 ab",
                "summary_en": (
                    f"{_fmt_int(act_tot)} active .iota records ({_fmt_compact_iota(rev_iota)} primary revenue) "
                    f"face their first annual renewal wave in Q1 2027."
                ),
                "summary_de": (
                    f"{_fmt_int(act_tot, True)} aktive .iota-Einträge ({_fmt_compact_iota(rev_iota, de=True)} Primärerlös) "
                    f"stehen in Q1 2027 vor der ersten großen Jahres-Verlängerungswelle."
                ),
                "metric_text": f"{_fmt_pct(cliff_pct, 1)} Q1 2027",
                "route_hash": "#ecosystem/iota-names",
                "external_url": None,
                "external_label_en": None,
                "external_label_de": None,
            },
            sort_weight=84,
        )

    na_as = (snapshot.get("network_adoption") or {}).get("active_senders") or {}
    org_sum = na_as.get("summary_organic") or {}
    org_pk = na_as.get("organic_peak_event") or {}
    if org_pk and org_pk.get("d"):
        pk_d = str(org_pk["d"])
        pk_dau = int(org_pk.get("dau_organic") or 0)
        pk_sh = float(org_pk.get("share_of_day_pct") or 0.0)
        d7 = float(org_sum.get("dau_7d_avg") or 0.0)
        ret30 = float(org_sum.get("returning_share_30d_pct") or 0.0)
        mau30 = int(org_sum.get("mau_organic_30d") or 0)
        _add_item(
            {
                "id": f"net:dau:peak:{pk_d}",
                "category": "network",
                "severity": "medium",
                "timestamp_utc": _day_to_ts_utc(pk_d),
                "date_label_utc": _fmt_date_label_utc(pk_d),
                "badge_en": "ORGANIC DAU",
                "badge_de": "ORGANISCHE DAU",
                "title_en": f"Organic DAU Peak ({_fmt_int(pk_dau)} Wallets): {_fmt_pct(pk_sh, 1)} Timelock Unlocks",
                "title_de": f"Organisches DAU-Hoch ({_fmt_int(pk_dau, True)} Wallets): {_fmt_pct(pk_sh, 1, de=True)} Timelock-Unlocks",
                "summary_en": (
                    f"One-off Stardust vesting unlock wave on {_fmt_date_label_utc(pk_d)} (0x2::timelock::unlock). "
                    f"Steady 7D organic baseline: {d7:.0f}/day ({_fmt_pct(ret30, 1)} returning, {_fmt_int(mau30)} 30D MAU)."
                ),
                "summary_de": (
                    f"Einmalige Stardust-Vesting-Freischaltung am {_fmt_date_label_utc(pk_d)} (0x2::timelock::unlock). "
                    f"7T-Basislinie ohne Einmaleffekt: {d7:.0f}/Tag ({_fmt_pct(ret30, 1, de=True)} wiederkehrend, {_fmt_int(mau30, True)} 30T-MAU)."
                ),
                "metric_text": f"{d7:.0f}/d Base · {_fmt_int(pk_dau)} Peak",
                "route_hash": "#network/wallets-builders",
                "external_url": None,
                "external_label_en": None,
                "external_label_de": None,
            },
            sort_weight=70,
        )

    drc = (snapshot.get("network_and_monetary") or {}).get("deflation_reality_check") or {}
    sd = snapshot.get("staking_and_decentralization") or {}
    if drc and drc.get("total_burn_iota") is not None:
        burn_7ep = float(drc.get("total_burn_iota") or 0.0)
        burn_ratio = float(drc.get("burn_to_issuance_pct") or 0.0)
        net_inf = float(drc.get("net_annualized_inflation_pct") or 0.0)
        real_y = float(drc.get("real_staking_yield_pct") or 0.0)
        ep_rng = drc.get("epoch_range") or []
        ep_end = ep_rng[-1] if ep_rng else ""
        d_rng = drc.get("date_range_utc") or [cutoff_day]
        end_d = str(d_rng[-1])
        nak_st = sd.get("nakamoto_stake") or ""
        nak_vp = sd.get("nakamoto_voting_power") or ""
        _add_item(
            {
                "id": f"net:monetary:burn:{end_d}",
                "category": "network",
                "severity": "info",
                "timestamp_utc": _day_to_ts_utc(end_d),
                "date_label_utc": _fmt_date_label_utc(end_d),
                "badge_en": "MONETARY & BURN",
                "badge_de": "GELDMODELL & BURN",
                "title_en": f"7-Epoch Gas Burn: {_fmt_compact_iota(burn_7ep)} ({_fmt_pct(burn_ratio, 2)} of Issuance)",
                "title_de": f"7-Epochen Gas-Burn: {_fmt_compact_iota(burn_7ep, de=True)} ({_fmt_pct(burn_ratio, 2, de=True)} der Emission)",
                "summary_en": (
                    f"Through Epoch {ep_end}: net inflation {_fmt_pct(net_inf, 2)}, Fisher real staking yield "
                    f"{_fmt_pct(real_y, 2)} across {sd.get('active_validator_count', 60)} validators "
                    f"(Nakamoto Stake {nak_st} / VP {nak_vp})."
                ),
                "summary_de": (
                    f"Bis Epoche {ep_end}: Netto-Inflation {_fmt_pct(net_inf, 2, de=True)}, reale Staking-Rendite "
                    f"{_fmt_pct(real_y, 2, de=True)} über {sd.get('active_validator_count', 60)} Validatoren "
                    f"(Nakamoto Stake {nak_st} / VP {nak_vp})."
                ),
                "metric_text": f"{_fmt_pct(burn_ratio, 2)} Burn · {_fmt_pct(real_y, 2)} Real APY",
                "route_hash": "#monetary",
                "external_url": None,
                "external_label_en": None,
                "external_label_de": None,
            },
            sort_weight=60,
        )

    gs = snapshot.get("gas_sponsorship") or {}
    gs30 = gs.get("summary_30d") or {}
    if gs30 and gs30.get("gasless_ptb_pct") is not None:
        gl_pct = float(gs30.get("gasless_ptb_pct") or 0.0)
        rw_gl_pct = float(gs30.get("real_world_gasless_pct") or 0.0)
        rw_sub_usd = float(gs.get("real_world_30d_subsidy_usd") or 0.0)
        rw_sub_iota = float(gs.get("real_world_30d_subsidy_iota") or 0.0)
        _add_item(
            {
                "id": f"net:gasless:subsidy:{cutoff_day}",
                "category": "network",
                "severity": "info",
                "timestamp_utc": _day_to_ts_utc(cutoff_day),
                "date_label_utc": _fmt_date_label_utc(cutoff_day),
                "badge_en": "GASLESS UX",
                "badge_de": "GASLESS UX",
                "title_en": f"Gasless Mainnet UX: {_fmt_pct(rw_gl_pct, 1)} of Real-World TXs Sponsored (${rw_sub_usd:.2f}/mo)",
                "title_de": f"Gasless-UX: {_fmt_pct(rw_gl_pct, 1, de=True)} der Real-World-TXs gesponsert (${str(round(rw_sub_usd, 2)).replace('.', ',')}/Mon.)",
                "summary_en": (
                    f"{_fmt_pct(gl_pct, 2)} of all 30D PTBs ran gas-sponsored. All real-world operators "
                    f"combined spent just {_fmt_compact_iota(rw_sub_iota)} (${rw_sub_usd:.2f}) in 30D gas subsidies."
                ),
                "summary_de": (
                    f"{_fmt_pct(gl_pct, 2, de=True)} aller 30T-PTBs liefen gas-gesponsert. Alle Real-World-Betreiber "
                    f"zahlten zusammen nur {_fmt_compact_iota(rw_sub_iota, de=True)} (${str(round(rw_sub_usd, 2)).replace('.', ',')}) in 30 Tagen."
                ),
                "metric_text": f"${rw_sub_usd:.2f}/mo RW Gas",
                "route_hash": "#network/gasless-ux",
                "external_url": None,
                "external_label_en": None,
                "external_label_de": None,
            },
            sort_weight=58,
        )

    # Sort deterministically by relevance/severity weight desc, then timestamp desc, then ID
    items.sort(
        key=lambda x: (int(x.get("_sort_weight") or 0), str(x.get("timestamp_utc") or ""), str(x["id"])),
        reverse=True,
    )
    for it in items:
        it.pop("_sort_weight", None)

    by_cat = {cat: 0 for cat in CATEGORIES}
    for it in items:
        c = it["category"]
        if c in by_cat:
            by_cat[c] += 1

    return {
        "schema_version": "1.0.0",
        "generated_at_utc": gen_utc,
        "unit_invariant": "IOTA",
        "feed_urls": {
            "atom_xml": "/feeds/alerts.xml",
            "json": "/feeds/alerts.json",
            "absolute_atom_xml": f"{DASHBOARD_BASE_URL}/feeds/alerts.xml",
            "absolute_json": f"{DASHBOARD_BASE_URL}/feeds/alerts.json",
            "salus_atom_xml": "/feeds/salus-trades.xml",
            "salus_json": "/feeds/salus-trades.json",
        },
        "counts": {
            "total": len(items),
            "by_category": by_cat,
        },
        "items": items,
    }


def write_site_alert_feeds(
    site_alerts: dict[str, Any],
    feeds_dir: Path,
    generated_at_utc: str | None = None,
) -> list[Path]:
    """Write €0/mo site-wide Atom 1.0 (`web/feeds/alerts.xml`) & JSON (`web/feeds/alerts.json`) feeds."""
    feeds_dir.mkdir(parents=True, exist_ok=True)
    xml_path = feeds_dir / "alerts.xml"
    json_path = feeds_dir / "alerts.json"

    gen_utc = (
        generated_at_utc
        or site_alerts.get("generated_at_utc")
        or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    )
    feed_title = "IOTA Analyzer — Live On-Chain Notifications"
    self_xml_url = f"{DASHBOARD_BASE_URL}/feeds/alerts.xml"
    alt_html_url = f"{DASHBOARD_BASE_URL}/"

    # 1. Atom 1.0 XML (feed header <updated> MUST be first so CI diffcheck strips only it)
    ET.register_namespace("", ATOM_NS)
    feed_el = ET.Element(f"{{{ATOM_NS}}}feed")
    ET.SubElement(feed_el, f"{{{ATOM_NS}}}id").text = "urn:iota-analyzer:feeds:alerts"
    ET.SubElement(feed_el, f"{{{ATOM_NS}}}title").text = feed_title
    ET.SubElement(feed_el, f"{{{ATOM_NS}}}subtitle").text = (
        "Unified site-wide IOTA Mainnet notifications: Salus critical-minerals trades, "
        "real-world IoT & shared-rail shifts, DeFi/LST rotations, exchange & whale flows, and network milestones."
    )
    ET.SubElement(feed_el, f"{{{ATOM_NS}}}updated").text = gen_utc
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
    ET.SubElement(author_el, f"{{{ATOM_NS}}}uri").text = alt_html_url

    for it in site_alerts.get("items") or []:
        entry_el = ET.SubElement(feed_el, f"{{{ATOM_NS}}}entry")
        ET.SubElement(entry_el, f"{{{ATOM_NS}}}id").text = f"urn:iota-analyzer:alert:{it['id']}"
        ET.SubElement(entry_el, f"{{{ATOM_NS}}}title").text = f"[{it['badge_en']}] {it['title_en']}"
        ET.SubElement(entry_el, f"{{{ATOM_NS}}}updated").text = str(
            it.get("timestamp_utc") or gen_utc
        )
        route_hash = str(it.get("route_hash") or "#overview")
        dash_link = f"{DASHBOARD_BASE_URL}/{route_hash}"
        ET.SubElement(
            entry_el,
            f"{{{ATOM_NS}}}link",
            {"rel": "alternate", "type": "text/html", "href": dash_link},
        )
        if it.get("external_url"):
            ET.SubElement(
                entry_el,
                f"{{{ATOM_NS}}}link",
                {"rel": "related", "type": "text/html", "href": str(it["external_url"])},
            )
        ET.SubElement(entry_el, f"{{{ATOM_NS}}}category", {"term": str(it["category"])})
        sum_parts = [
            str(it.get("summary_en") or ""),
            f"Key Metric: {it['metric_text']}" if it.get("metric_text") else "",
            f"Date: {it['date_label_utc']}" if it.get("date_label_utc") else "",
            f"Inspect on IOTA Analyzer: {dash_link}",
        ]
        if it.get("external_url"):
            sum_parts.append(f"{it.get('external_label_en') or 'External'}: {it['external_url']}")
        ET.SubElement(entry_el, f"{{{ATOM_NS}}}summary", {"type": "text"}).text = " | ".join(
            p for p in sum_parts if p
        )

    ET.indent(feed_el, space="  ")
    xml_text = '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(
        feed_el, encoding="unicode"
    ) + "\n"
    ET.fromstring(xml_text)
    xml_hits = FORBIDDEN_UNIT_RE.findall(xml_text)
    if xml_hits:
        raise RuntimeError(f"UNIT INVARIANT ABORT in alerts.xml: {sorted(set(xml_hits))}")

    # 2. JSON feed (volatile top-level `generated_at_utc` stripped by CI diffcheck)
    json_payload = {
        "schema_version": "1.0.0",
        "feed_title": feed_title,
        "generated_at_utc": gen_utc,
        "dashboard_url": alt_html_url,
        "atom_feed_url": self_xml_url,
        "unit_invariant": "IOTA",
        "counts": site_alerts.get("counts") or {},
        "items": site_alerts.get("items") or [],
    }
    json_text = json.dumps(json_payload, indent=2, ensure_ascii=False, allow_nan=False) + "\n"
    json_hits = FORBIDDEN_UNIT_RE.findall(json_text)
    if json_hits:
        raise RuntimeError(f"UNIT INVARIANT ABORT in alerts.json: {sorted(set(json_hits))}")

    xml_path.write_text(xml_text, encoding="utf-8")
    json_path.write_text(json_text, encoding="utf-8")
    return [xml_path, json_path]
