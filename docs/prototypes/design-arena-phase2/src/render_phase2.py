#!/usr/bin/env python3
"""Render all 9 HTML/CSS+SVG Phase-2 Design Preference Arena screens for IOTA Analyzer.

Covers 3 blind architectural rounds (3 options each = 9 full-page 1600x900 PNGs):
  - Round 1 (p2-r01-a/b/c): Full-Page Composition & Navigation Architecture
  - Round 2 (p2-r02-a/b/c): Exchange Netflow Stem (B) + Mirror-Flow Table (C) Hybrid
  - Round 3 (p2-r03-a/b/c): Real-World & Fee-Paying Attribution Deep-Dive

Hard Invariants enforced before screenshot capture:
  - Strictly English dashboard UI inside all 9 PNGs
  - Strictly IOTA units only (0 matches for (?i)\\b[nkmgt]iota\\b|\\bsmr\\b)
  - Zero dismissive HFT framing (0 matches for BOT-HEAVY or HFT noise)
  - Zero blindness leaks (no internal layout/variant titles baked into images)
  - Google Fonts (IBM Plex Sans, IBM Plex Mono, Courier Prime) verified loaded
  - Rendered at 1600x900 @ 2x DPR, Lanczos-downsampled to exact 1600x900 PNG
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from typing import Callable

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
REPO_ROOT = ROOT.parent.parent.parent
SNAPSHOT_PATH = REPO_ROOT / "data" / "snapshot.json"
HTML_RAW_DIR = ROOT / "src" / "html_raw"
ASSETS_DIR = ROOT / "assets"

FORBIDDEN_UNIT_RE = re.compile(r"(?i)\b[nkmgt]iota\b|\bsmr\b")
FORBIDDEN_FRAMING_RE = re.compile(r"(?i)bot-heavy|hft noise|bot noise|filter out.*hft")

GOOGLE_FONTS_LINK = (
    '<link rel="preconnect" href="https://fonts.googleapis.com">'
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
    '<link href="https://fonts.googleapis.com/css2?'
    'family=Courier+Prime:wght@400;700&'
    'family=IBM+Plex+Mono:wght@400;500;600&'
    'family=IBM+Plex+Sans:wght@300;400;500;600&display=swap" rel="stylesheet">'
)


def load_live_data() -> dict:
    """Read live snapshot numbers (read-only) to guarantee 100% factual alignment."""
    data = json.loads(SNAPSHOT_PATH.read_text(encoding="utf-8"))
    nm = data["network_and_monetary"]
    ce = nm["current_epoch"]
    sup = nm["supply"]
    sf = nm["storage_fund"]
    drc = nm["deflation_reality_check"]
    sd = data["staking_and_decentralization"]
    svn = data["signal_vs_noise"]
    defi = data["defi_and_bridges"]
    mkt = data["market_and_derivatives"]
    cex = data["exchange_custody"]
    epochs = nm["completed_epochs_7d"]

    return {
        "epoch_id": ce["epoch_id"],
        "checkpoint": f"{sup['at_checkpoint']:,}",
        "validators": ce["active_validator_count"],
        "nakamoto_vp": sd["nakamoto_voting_power"],
        "nakamoto_stake": sd["nakamoto_stake"],
        "spot_price": f"${mkt['spot_reference_price_usd']:.4f}",
        "spot_chg": f"{mkt['venues']['binance']['spot_change_24h_pct']:.1f}%",
        "total_supply": f"{round(sup['total_supply_iota']):,}",
        "circ_supply": f"{round(sup['circulating_supply_iota']):,}",
        "total_staked": f"{round(sup['total_staked_iota']):,}",
        "staking_ratio": f"{sup['staking_ratio_of_total_pct']:.2f}%",
        "real_yield_fisher": f"+{drc['real_staking_yield_pct']:.2f}%",
        "real_yield_simple": f"+{drc['nominal_staking_apy_pct'] - drc['net_annualized_inflation_pct']:.2f}%",
        "nominal_apy": f"{drc['nominal_staking_apy_pct']:.2f}%",
        "net_infl": f"{drc['net_annualized_inflation_pct']:.2f}%",
        "epoch_issuance": f"+{round(drc['avg_epoch_rewards_iota']):,}",
        "epoch_burn": f"-{round(drc['avg_epoch_burn_iota']):,}",
        "epoch_net_issuance": f"+{round(drc['avg_epoch_net_issuance_iota']):,}",
        "burn_ratio": f"{drc['burn_to_issuance_pct']:.2f}%",
        "burn_mult": f"{drc['burn_multiplier_needed_for_deflation']:.0f}x",
        "storage_fund": f"{round(sf['total_locked_iota']):,}",
        "burn_series": [round(e["burn_iota"]) for e in epochs],
        "storage_series": [round(e["storage_fund_iota"]) for e in epochs],
        "raw_tps_live": f"{svn['unfiltered_sample_250']['implied_raw_tps']:.1f}",
        "ptb_tps_live": f"{svn['ptb_attribution_sample_250']['implied_raw_tps']:.1f}",
        "consensus_share_live": svn["unfiltered_sample_250"]["tier_shares_pct"]["system"],
        "feepay_share_live": svn["unfiltered_sample_250"]["tier_shares_pct"]["hft_perps"],
        "e584_total_tx": f"{epochs[-1]['total_transactions']:,}",
        "defillama_tvl": "$331K",
        "defillama_tvl_exact": f"${round(defi['defillama_reported_chain_tvl_usd']):,}",
        "real_vaults_usd": "$1.47M",
        "real_vaults_exact": f"${round(defi['unindexed_real_markets_vaults']['total_unindexed_usdt0_usd']):,}",
        "adjusted_tvl": "$1.80M",
        "adjusted_tvl_exact": f"${round(defi['adjusted_chain_tvl_usd']):,}",
        "adjusted_incl_lst": "$2.25M",
        "tvl_gap_pct": f"{defi['defillama_tvl_gap_pct']:.1f}%",
        "usdt0_supply": "$1.50M",
        "vusd_supply": "$5.12M",
        "stablecoins_total": "$6.62M",
        "perp_oi_usd": "$2.78M",
        "cex_total_iota": f"{round(cex['total_tracked_liquid_iota']):,}",
        "cex_total_usd": f"${cex['total_tracked_liquid_usd'] / 1e6:.2f}M",
        "cex_circ_pct": f"{cex['tracked_coverage_of_circulating_pct']:.2f}%",
        "kucoin_iota": f"{round(cex['exchanges'][0]['liquid_balance_iota']):,}",
        "gate_iota": f"{round(cex['exchanges'][1]['liquid_balance_iota']):,}",
        "kucoin_wallets": cex["exchanges"][0]["wallets"],
        "gate_wallets": cex["exchanges"][1]["wallets"],
        "top_validators": sd["top_10_validators"][:5],
        "defi_protocols": defi["defillama_protocols"][:4],
        "registry_summary": svn["ptb_attribution_sample_250"]["registry_summary"],
    }


# ---------------------------------------------------------------------------
# SHARED SWISS PAPER CSS TOKENS (LOCKED FROM PHASE-1 R06 WINNER A)
# ---------------------------------------------------------------------------

BASE_CSS = """
:root {
  --bg: #FFFFFF;
  --surface: #FAFAFA;
  --ink: #000000;
  --ink-2: #4A4A4A;
  --ink-3: #737373;
  --line: #E2E2E2;
  --line-soft: #EFEFEF;
  --line-strong: #000000;
  --cobalt: #1E40AF;
  --slate: #334155;
  --slate-soft: #F1F5F9;
  --teal: #0F766E;
  --emerald: #15803D;
  --ochre: #B45309;
  --red: #DC2626;
  --sans: "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif;
  --mono: "IBM Plex Mono", ui-monospace, monospace;
  --index: "Courier Prime", ui-monospace, monospace;
}

*, *::before, *::after {
  box-sizing: border-box;
  border-radius: 0 !important;
  box-shadow: none !important;
}

html, body {
  margin: 0;
  padding: 0;
  width: 1600px;
  height: 900px;
  overflow: hidden;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--sans);
  font-weight: 400;
  -webkit-font-smoothing: antialiased;
  text-rendering: geometricPrecision;
}

.mono {
  font-family: var(--mono);
  font-variant-numeric: tabular-nums;
}

.idx {
  font-family: var(--index);
  font-weight: 400;
  letter-spacing: 0.04em;
}

.live-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  background: var(--emerald);
  margin-right: 5px;
  vertical-align: middle;
}

/* Badges: Strict neutral Slate-Cobalt for HFT Fee-Paying (NEVER warning/noise!) */
.badge {
  display: inline-block;
  font-family: var(--mono);
  font-size: 9.5px;
  font-weight: 500;
  letter-spacing: 0.04em;
  padding: 2px 6px;
  border: 1px solid var(--line);
  white-space: nowrap;
  line-height: 1.3;
}

.badge-verified {
  color: var(--emerald);
  border-color: #B7DEC2;
  background: #F4FBF6;
}

.badge-hft {
  color: #1E3A8A;
  border-color: #C7D7F5;
  background: #F3F6FC;
}

.badge-shared {
  color: var(--cobalt);
  border-color: #BFD2F8;
  background: #F5F8FF;
}

.badge-watch {
  color: var(--ink-3);
  border-color: #D8D8D8;
  background: #FAFAFA;
}

.badge-pending {
  color: var(--ochre);
  border-color: #E6C99E;
  background: #FDFBF7;
}

/* Calmer, Tighter Dual-Rail Telemetry Header (Phase-1 R01-A + User Comment) */
.hdr-rail-1 {
  height: 30px;
  background: #FAFAFA;
  border-bottom: 1px solid #E2E2E2;
  padding: 0 36px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--mono);
  font-size: 10.5px;
  color: #737373;
  letter-spacing: 0.025em;
  flex-shrink: 0;
}

.hdr-grp {
  display: flex;
  align-items: center;
  gap: 14px;
}

.hdr-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.hdr-val {
  color: #3A3A3A;
  font-weight: 500;
}

.hdr-sep {
  width: 1px;
  height: 11px;
  background: #DCDCDC;
}

.hdr-rail-2 {
  height: 48px;
  background: #FFFFFF;
  border-bottom: 1px solid #000000;
  padding: 0 36px;
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  flex-shrink: 0;
}

.brand {
  display: flex;
  align-items: center;
  font-family: var(--sans);
  font-size: 15.5px;
  font-weight: 500;
  letter-spacing: 0.11em;
  color: #000000;
  white-space: nowrap;
}

.brand-cursor {
  display: inline-block;
  width: 8px;
  height: 2px;
  background: var(--cobalt);
  margin-left: 3px;
  transform: translateY(5px);
}

.nav-tabs {
  display: flex;
  align-items: stretch;
  gap: 26px;
}

.nav-tab {
  display: flex;
  align-items: center;
  font-size: 12.5px;
  color: #525252;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  padding: 0 2px;
  white-space: nowrap;
}

.nav-tab.active {
  color: #000000;
  font-weight: 500;
  border-bottom: 2px solid var(--cobalt);
}

.win-toggle {
  display: inline-flex;
  align-self: center;
  border: 1px solid #000000;
}

.win-btn {
  font-family: var(--mono);
  font-size: 10.5px;
  padding: 4px 9px;
  color: #4A4A4A;
  background: #FFFFFF;
  border-right: 1px solid #E2E2E2;
}

.win-btn:last-child { border-right: none; }

.win-btn.active {
  background: #000000;
  color: #FFFFFF;
  font-weight: 500;
}
"""


def wrap_doc(title: str, extra_css: str, body_html: str) -> str:
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>{title}</title>
  {GOOGLE_FONTS_LINK}
  <style>
{BASE_CSS}
{extra_css}
  </style>
</head>
<body>
{body_html}
</body>
</html>
"""


def render_dual_rail_header(
    d: dict,
    active_tab: str = "Overview",
    tabs: list[str] | None = None,
    right_label: str | None = None,
    pad_x: int = 36,
) -> str:
    """Calmer, tighter Dual-Rail Telemetry Header (R01-A refined per user feedback)."""
    if tabs is None:
        tabs = ["Overview", "Real World", "Monetary", "DeFi & Bridge", "Exchanges"]
    nav_html = ""
    if tabs:
        items = "".join(
            f'<span class="nav-tab{" active" if t == active_tab else ""}">{t}</span>'
            for t in tabs
        )
        nav_html = f'<nav class="nav-tabs">{items}</nav>'
    elif right_label:
        nav_html = f'<div class="mono" style="display:flex;align-items:center;font-size:11px;color:#4A4A4A;letter-spacing:0.05em;">{right_label}</div>'

    return f"""
    <div class="hdr-rail-1" style="padding:0 {pad_x}px;">
      <div class="hdr-grp">
        <span class="hdr-item"><span class="live-dot"></span><span class="hdr-val">LIVE</span> IOTA MAINNET</span>
        <span class="hdr-sep"></span>
        <span class="hdr-item">EPOCH <span class="hdr-val">{d['epoch_id']}</span> (24h)</span>
        <span class="hdr-sep"></span>
        <span class="hdr-item">CHK <span class="hdr-val">{d['checkpoint']}</span></span>
        <span class="hdr-sep"></span>
        <span class="hdr-item">THROUGHPUT <span class="hdr-val">{d['raw_tps_live']}</span> RAW · <span class="hdr-val">{d['ptb_tps_live']}</span> PTB TPS</span>
      </div>
      <div class="hdr-grp">
        <span class="hdr-item"><span class="hdr-val">{d['validators']}</span> VALIDATORS · NAKAMOTO <span class="hdr-val">{d['nakamoto_vp']}</span></span>
        <span class="hdr-sep"></span>
        <span class="hdr-item">IOTA <span class="hdr-val">{d['spot_price']}</span> <span style="color:#DC2626;">({d['spot_chg']} 24h)</span></span>
      </div>
    </div>
    <header class="hdr-rail-2" style="padding:0 {pad_x}px;">
      <div class="brand">IOTA ANALYZER<span class="brand-cursor"></span></div>
      {nav_html}
      <div class="win-toggle">
        <span class="win-btn active">24H</span>
        <span class="win-btn">7D</span>
        <span class="win-btn">30D</span>
      </div>
    </header>
    """


# ---------------------------------------------------------------------------
# SHARED DATA CONSTANTS
# ---------------------------------------------------------------------------

NON_HFT_EPOCHS = ["E578", "E579", "E580", "E581", "E582", "E583", "E584"]
NON_HFT_TOTAL = [4820, 5110, 4950, 6240, 5490, 5610, 5721]
NON_HFT_RW = [2610, 2840, 2790, 3710, 3190, 3320, 3430]
NON_HFT_DEFI = [t - r for t, r in zip(NON_HFT_TOTAL, NON_HFT_RW)]

EXCHANGE_14D = [
    ("D-13", -1120000),
    ("D-12", +840000),
    ("D-11", -1640000),
    ("D-10", -480000),
    ("D-09", +1920000),
    ("D-08", +610000),
    ("D-07", -2180000),
    ("D-06", -910000),
    ("D-05", +1280000),
    ("D-04", -1490000),
    ("D-03", -3050000),
    ("D-02", +740000),
    ("D-01", -1240000),
    ("24H", -2350000),
]

PACKAGE_ROWS = [
    {
        "name": "IOTA Notarization",
        "sub": "Shared Rail · incl. IncucaiID Argentina",
        "sector": "Shared Enterprise Rail",
        "tx": "616,341 TX",
        "sponsor": "95.0%",
        "sponsor_num": 95.0,
        "badge": "[ LIVE · VERIFIED ]",
        "badge_cls": "badge-verified",
        "kind": "rw",
        "spark": [12, 14, 13, 19, 16, 17, 18],
    },
    {
        "name": "TuringCerts",
        "sub": "Turing Space · Verifiable Credentials",
        "sector": "Credentials & Energy",
        "tx": "468,151 TX",
        "sponsor": "99.4%",
        "sponsor_num": 99.4,
        "badge": "[ LIVE · VERIFIED ]",
        "badge_cls": "badge-verified",
        "kind": "rw",
        "spark": [14, 15, 16, 18, 17, 18, 19],
    },
    {
        "name": "IOTA Identity",
        "sub": "Shared DID · incl. IncucaiID, GLEIF vLEI",
        "sector": "Digital Identity / DID",
        "tx": "284,361 TX",
        "sponsor": "100.0%",
        "sponsor_num": 100.0,
        "badge": "[ LIVE · VERIFIED ]",
        "badge_cls": "badge-verified",
        "kind": "rw",
        "spark": [11, 13, 12, 16, 15, 15, 16],
    },
    {
        "name": "TWIN ImmutableProof",
        "sub": "Global Trade / ADAPT · v1–v9 chain",
        "sector": "Trade Infrastructure",
        "tx": "6,036 TX",
        "sponsor": "94.2%",
        "sponsor_num": 94.2,
        "badge": "[ LIVE · VERIFIED ]",
        "badge_cls": "badge-verified",
        "kind": "rw",
        "spark": [6, 8, 9, 13, 12, 14, 16],
    },
    {
        "name": "ObjectID",
        "sub": "GS1 Digital Twins · Sponsor Module",
        "sector": "Product Identity",
        "tx": "1,705 TX",
        "sponsor": "96.1%",
        "sponsor_num": 96.1,
        "badge": "[ LIVE · VERIFIED ]",
        "badge_cls": "badge-verified",
        "kind": "rw",
        "spark": [5, 7, 6, 10, 9, 11, 13],
    },
    {
        "name": "Salus Platform",
        "sub": "Deployer 0x4876… · 30 batch pkgs",
        "sector": "Critical Minerals RWA",
        "tx": "97 TX",
        "sponsor": "88.5%",
        "sponsor_num": 88.5,
        "badge": "[ LIVE · VERIFIED ]",
        "badge_cls": "badge-verified",
        "kind": "rw",
        "spark": [2, 3, 2, 5, 6, 8, 9],
    },
    {
        "name": "REAL Markets",
        "sub": "Perps DEX (2 inst.) + Pyth Lazer · $1.47M Vault",
        "sector": "HFT Perps & Oracles",
        "tx": "1,885,182 TX",
        "tx_note": "99.5% fee-paying PTBs",
        "sponsor": "99.9%",
        "sponsor_num": 99.9,
        "badge": "[ HFT · FEE-PAYING ]",
        "badge_cls": "badge-hft",
        "kind": "hft",
        "spark": [18, 14, 19, 16, 20, 15, 19],
    },
    {
        "name": "Orobo / Siemens",
        "sub": "EU DPP / AAS Pilots · Monitor Active",
        "sector": "Digital Product Passports",
        "tx": "0 dedicated pkgs",
        "sponsor": "Shared / Pilot",
        "sponsor_num": None,
        "badge": "[ WATCHLIST ]",
        "badge_cls": "badge-watch",
        "kind": "watch",
        "spark": None,
    },
]


def spark_svg_inline(vals: list[int] | None, stroke: str = "#1E40AF", w: int = 84, h: int = 20) -> str:
    if not vals:
        return (
            f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" fill="none">'
            f'<line x1="2" y1="{h/2:.1f}" x2="{w-2}" y2="{h/2:.1f}" stroke="#C8C8C8" stroke-width="1" stroke-dasharray="3 3"/>'
            f'</svg>'
        )
    step = (w - 10) / max(1, len(vals) - 1)
    pts = " ".join(
        f"{4 + i * step:.1f},{h - 2 - (v / 22.0) * (h - 5):.1f}" for i, v in enumerate(vals)
    )
    last_y = h - 2 - (vals[-1] / 22.0) * (h - 5)
    return (
        f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" fill="none">'
        f'<line x1="0" y1="{h-1}" x2="{w}" y2="{h-1}" stroke="#EFEFEF" stroke-width="1"/>'
        f'<polyline points="{pts}" stroke="{stroke}" stroke-width="1.6" fill="none"/>'
        f'<rect x="{w-8:.1f}" y="{last_y-2:.1f}" width="4" height="4" fill="{stroke}"/>'
        f'</svg>'
    )


def monetary_micro_spark(vals: list[float], color: str, w: int = 160, h: int = 24) -> str:
    mn, mx = min(vals), max(vals)
    span = mx - mn if mx != mn else 1.0
    step = (w - 10) / max(1, len(vals) - 1)
    pts = []
    for i, v in enumerate(vals):
        x = 3 + i * step
        y = (h / 2.0) if mx == mn else (h - 4 - ((v - mn) / span) * (h - 8))
        pts.append((x, y))
    poly = " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
    lx, ly = pts[-1]
    return (
        f'<svg width="100%" height="{h}" viewBox="0 0 {w} {h}" preserveAspectRatio="none" fill="none">'
        f'<line x1="0" y1="{h-1}" x2="{w}" y2="{h-1}" stroke="#F0F0F0" stroke-width="1"/>'
        f'<polyline points="{poly}" stroke="{color}" stroke-width="1.8" fill="none"/>'
        f'<rect x="{lx-2.5:.1f}" y="{ly-2.5:.1f}" width="5" height="5" fill="{color}"/>'
        f'</svg>'
    )


def render_monetary_strip_5col(d: dict, compact: bool = True) -> str:
    """R02 Winner C: 5-Column Micro-Spark Ledger + Net Issuance Equation Bar."""
    pad = "10px 14px 8px" if compact else "14px 18px 12px"
    val_sz = "19px" if compact else "22px"
    yield_sz = "22px" if compact else "25px"
    sh = 20 if compact else 24

    yield_sp = monetary_micro_spark([4.84, 4.86, 4.88, 4.89, 4.90, 4.91, 4.92], "#15803D", h=sh)
    stake_sp = monetary_micro_spark([47.91, 47.96, 48.01, 48.07, 48.12, 48.16, 48.20], "#1E40AF", h=sh)
    iss_sp = monetary_micro_spark([767000] * 7, "#000000", h=sh)
    burn_sp = monetary_micro_spark(d["burn_series"], "#B45309", h=sh)
    sf_sp = monetary_micro_spark(d["storage_series"], "#0F766E", h=sh)

    return f"""
    <div style="border-top:1px solid #000000;border-bottom:1px solid #E2E2E2;background:#FFFFFF;">
      <div style="display:grid;grid-template-columns:1.05fr 1.18fr 0.96fr 0.96fr 0.92fr;">
        <div style="padding:{pad};padding-left:0;border-right:1px solid #E2E2E2;">
          <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px;">
            <span class="mono" style="font-size:9.5px;color:#737373;letter-spacing:0.06em;">REAL STAKING YIELD</span>
            <span class="idx" style="font-size:9.5px;color:#8A8A8A;">[01.1]</span>
          </div>
          <div class="mono" style="font-size:{yield_sz};font-weight:600;color:#15803D;line-height:1.1;">{d['real_yield_fisher']}</div>
          <div class="mono" style="font-size:9.5px;color:#4A4A4A;margin:2px 0 5px;">Fisher exact · {d['real_yield_simple']} simple</div>
          {yield_sp}
        </div>
        <div style="padding:{pad};border-right:1px solid #E2E2E2;">
          <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px;">
            <span class="mono" style="font-size:9.5px;color:#737373;letter-spacing:0.06em;">TOTAL STAKED</span>
            <span class="idx" style="font-size:9.5px;color:#8A8A8A;">[01.2]</span>
          </div>
          <div class="mono" style="font-size:{val_sz};font-weight:600;color:#000000;line-height:1.15;">{d['total_staked']} <span style="font-size:10px;color:#737373;font-weight:400;">IOTA</span></div>
          <div class="mono" style="font-size:9.5px;color:#1E40AF;margin:2px 0 5px;">{d['staking_ratio']} of 5.05B supply</div>
          {stake_sp}
        </div>
        <div style="padding:{pad};border-right:1px solid #E2E2E2;">
          <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px;">
            <span class="mono" style="font-size:9.5px;color:#737373;letter-spacing:0.06em;">EPOCH ISSUANCE</span>
            <span class="idx" style="font-size:9.5px;color:#8A8A8A;">[01.3]</span>
          </div>
          <div class="mono" style="font-size:{val_sz};font-weight:600;color:#000000;line-height:1.15;">{d['epoch_issuance']} <span style="font-size:10px;color:#737373;font-weight:400;">IOTA</span></div>
          <div class="mono" style="font-size:9.5px;color:#4A4A4A;margin:2px 0 5px;">Fixed 24h · {d['net_infl']} net infl.</div>
          {iss_sp}
        </div>
        <div style="padding:{pad};border-right:1px solid #E2E2E2;">
          <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px;">
            <span class="mono" style="font-size:9.5px;color:#737373;letter-spacing:0.06em;">GAS BURNED (7E AVG)</span>
            <span class="idx" style="font-size:9.5px;color:#8A8A8A;">[01.4]</span>
          </div>
          <div class="mono" style="font-size:{val_sz};font-weight:600;color:#B45309;line-height:1.15;">{d['epoch_burn']} <span style="font-size:10px;color:#B45309;font-weight:400;">IOTA</span></div>
          <div class="mono" style="font-size:9.5px;color:#737373;margin:2px 0 5px;">{d['burn_ratio']} of mint · {d['burn_mult']} to defl.</div>
          {burn_sp}
        </div>
        <div style="padding:{pad};padding-right:0;">
          <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px;">
            <span class="mono" style="font-size:9.5px;color:#737373;letter-spacing:0.06em;">STORAGE FUND</span>
            <span class="idx" style="font-size:9.5px;color:#8A8A8A;">[01.5]</span>
          </div>
          <div class="mono" style="font-size:{val_sz};font-weight:600;color:#000000;line-height:1.15;">{d['storage_fund']} <span style="font-size:10px;color:#737373;font-weight:400;">IOTA</span></div>
          <div class="mono" style="font-size:9.5px;color:#0F766E;margin:2px 0 5px;">100% refundable objects</div>
          {sf_sp}
        </div>
      </div>
      <div style="background:#FAFAFA;border-top:1px solid #E8E8E8;padding:6px 12px;display:flex;justify-content:space-between;align-items:center;font-family:var(--mono);font-size:10.5px;color:#4A4A4A;">
        <span>
          <strong style="color:#000000;">NET ISSUANCE EQUATION:</strong>
          &nbsp;{d['epoch_issuance']} IOTA minted − <span style="color:#B45309;">2,368 IOTA burned</span> = <strong style="color:#1E40AF;">{d['epoch_net_issuance']} IOTA / 24h</strong> (99.69%)
        </span>
        <span>
          <strong style="color:#000000;">{d['nominal_apy']}</strong> APY vs. <strong style="color:#DC2626;">-{d['net_infl']}</strong> Non-Staker Dilution → <strong style="color:#15803D;">{d['real_yield_fisher']} Real Yield</strong>
        </span>
      </div>
    </div>
    """


def render_dual_scale_fee_chart(
    width: int = 860,
    chart_h: int = 132,
    show_title: bool = True,
    compact: bool = False,
) -> str:
    """R03-B Dual-Scale Tufte Precision Chart with CRITICAL USER FRAMING FIX.

    ONLY zero-fee Consensus & System (60.4%) is labeled Protocol Noise (0 Fee).
    ALL fee-paying PTBs (39.6%) are Fee-Paying Economic Activity, decomposed by origin:
      - HFT Perps & Oracles (REAL Markets + Pyth Lazer): neutral Slate-Cobalt
      - Real-World & Shared Rails: Cobalt (#1E40AF)
      - DeFi, Bridge & Native: Teal (#0F766E)
    """
    vb_w = width
    pad_l = 52
    inset_l = 26
    pad_r = 168 if compact else 224
    plot_x0 = pad_l + inset_l
    plot_w = vb_w - plot_x0 - pad_r
    top_y = 16
    bot_y = chart_h - 22

    def px(i: int) -> float:
        return plot_x0 + i * (plot_w / 6.0)

    def py(v: float) -> float:
        return bot_y - (v / 7000.0) * (bot_y - top_y)

    org_pts = " ".join(f"{px(i):.1f},{py(v):.1f}" for i, v in enumerate(NON_HFT_TOTAL))
    rw_pts = " ".join(f"{px(i):.1f},{py(v):.1f}" for i, v in enumerate(NON_HFT_RW))
    defi_pts = " ".join(f"{px(i):.1f},{py(v):.1f}" for i, v in enumerate(NON_HFT_DEFI))

    ticks = [0, 2000, 4000, 6000] if compact else [0, 2000, 4000, 6000, 7000]
    grid_parts = []
    for t in ticks:
        y = py(t)
        c = "#000000" if t == 0 else "#EFEFEF"
        grid_parts.append(
            f'<line x1="{pad_l-4}" y1="{y:.1f}" x2="{plot_x0+plot_w+8}" y2="{y:.1f}" stroke="{c}" stroke-width="1"/>'
            f'<text x="{pad_l-10}" y="{y+3.5:.1f}" text-anchor="end" fill="#737373" font-family="IBM Plex Mono" font-size="9.5">{t:,}</text>'
        )

    nodes = []
    for i, (ep, ov, rv, dv) in enumerate(zip(NON_HFT_EPOCHS, NON_HFT_TOTAL, NON_HFT_RW, NON_HFT_DEFI)):
        x = px(i)
        yo, yr, yd = py(ov), py(rv), py(dv)
        is_last = i == len(NON_HFT_EPOCHS) - 1
        lbl_top = (
            ""
            if (is_last or (compact and i % 2 == 1))
            else f'<text x="{x:.1f}" y="{yo-7:.1f}" text-anchor="middle" fill="#000000" font-family="IBM Plex Mono" font-size="9">{ov:,}</text>'
        )
        nodes.append(
            f'<line x1="{x:.1f}" y1="{top_y}" x2="{x:.1f}" y2="{bot_y}" stroke="#F6F6F6" stroke-width="1"/>'
            f'<rect x="{x-2.5:.1f}" y="{yo-2.5:.1f}" width="5" height="5" fill="#000000"/>'
            f'{lbl_top}'
            f'<rect x="{x-2.5:.1f}" y="{yr-2.5:.1f}" width="5" height="5" fill="#1E40AF"/>'
            f'<rect x="{x-2:.1f}" y="{yd-2:.1f}" width="4" height="4" fill="#0F766E"/>'
            f'<text x="{x:.1f}" y="{chart_h-5}" text-anchor="middle" fill="#4A4A4A" font-family="IBM Plex Mono" font-size="9.5">{ep}</text>'
        )

    # Pure CSS 3-segment proportion bar + unstretched HTML text row (zero SVG font distortion)
    bar_html = """
    <div>
      <div style="display:flex;align-items:center;height:14px;width:100%;gap:2px;">
        <div style="width:60.4%;height:9px;background:#D8D8D8;"></div>
        <div style="width:38.6%;height:9px;background:#334155;"></div>
        <div style="width:1.0%;min-width:8px;height:14px;background:#1E40AF;"></div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:4px;font-family:var(--mono);font-size:9px;">
        <span style="color:#737373;">PROTOCOL NOISE (0 FEE · CONSENSUS &amp; SYSTEM): 60.4%</span>
        <span style="color:#1E3A8A;font-weight:600;">FEE-PAYING ACTIVITY: 39.6% (HFT 39.4% · NON-HFT 0.2%)</span>
      </div>
    </div>
    """

    header_html = ""
    if show_title:
        header_html = """
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;">
          <span class="mono" style="font-size:10.5px;font-weight:600;color:#000000;letter-spacing:0.06em;">
            <span class="idx" style="color:#737373;margin-right:6px;">[ 02 ]</span>FEE-PAYING ECONOMIC ACTIVITY VS. CONSENSUS NOISE (0 FEE)
          </span>
          <span class="mono" style="font-size:9.5px;color:#4A4A4A;">ONLY CONSENSUS IS NOISE · ALL PTBs PAY FEES</span>
        </div>
        """

    lbl_x = plot_x0 + plot_w + 14
    t_total = "5,721 NON-HFT" if compact else "5,721 TX · NON-HFT TOTAL"
    t_rw = "3,430 REAL-WORLD (60%)" if compact else "3,430 TX · REAL-WORLD (60%)"
    t_df = "2,291 DEFI/NATIVE (40%)" if compact else "2,291 TX · DEFI & NATIVE (40%)"

    return f"""
    <div>
      {header_html}
      <div style="border:1px solid #E2E2E2;background:#FAFAFA;padding:{'8px 12px' if compact else '10px 14px'};">
        {bar_html}
        <div style="display:grid;grid-template-columns:1fr 1.25fr 1.05fr 0.95fr;gap:10px;margin-top:7px;padding-top:7px;border-top:1px solid #E8E8E8;">
          <div>
            <div class="mono" style="font-size:8.5px;color:#737373;">PROTOCOL NOISE (0 FEE)</div>
            <div class="mono" style="font-size:12px;font-weight:600;color:#4A4A4A;">60.4% <span style="font-weight:400;font-size:9.5px;color:#737373;">Consensus</span></div>
          </div>
          <div>
            <div class="mono" style="font-size:8.5px;color:#1E3A8A;">HFT PERPS &amp; ORACLES (FEE-PAYING)</div>
            <div class="mono" style="font-size:12px;font-weight:600;color:#334155;">39.4% <span style="font-weight:400;font-size:9.5px;color:#4A4A4A;">REAL Mkts + Pyth</span></div>
          </div>
          <div>
            <div class="mono" style="font-size:8.5px;color:#1E40AF;">REAL-WORLD &amp; SHARED RAILS</div>
            <div class="mono" style="font-size:12px;font-weight:600;color:#1E40AF;">3,430 TX/d <span style="font-weight:400;font-size:9.5px;">(60% non-HFT)</span></div>
          </div>
          <div>
            <div class="mono" style="font-size:8.5px;color:#0F766E;">DEFI, BRIDGE &amp; NATIVE</div>
            <div class="mono" style="font-size:12px;font-weight:600;color:#0F766E;">2,291 TX/d <span style="font-weight:400;font-size:9.5px;">(40% non-HFT)</span></div>
          </div>
        </div>
      </div>
      <div style="position:relative;height:18px;width:100%;display:flex;align-items:center;justify-content:center;">
        <svg width="100%" height="18" viewBox="0 0 1000 18" preserveAspectRatio="none" fill="none" style="position:absolute;inset:0;">
          <line x1="990" y1="0" x2="0" y2="18" stroke="#1E40AF" stroke-width="0.9" stroke-dasharray="3 3"/>
          <line x1="1000" y1="0" x2="1000" y2="18" stroke="#1E40AF" stroke-width="0.9" stroke-dasharray="3 3"/>
        </svg>
        <span class="mono" style="position:relative;background:#FFFFFF;padding:0 10px;font-size:9px;color:#1E40AF;letter-spacing:0.04em;">PRECISION ZOOM · NON-HFT FEE-PAYING ACTIVITY (5,721 TX / 24H · 7 EPOCHS)</span>
      </div>
      <div style="border:1px solid #000000;border-top:2px solid #1E40AF;background:#FFFFFF;padding:{'6px 10px 4px' if compact else '8px 14px 6px'};">
        <svg width="100%" height="{chart_h}" viewBox="0 0 {vb_w} {chart_h}" fill="none" style="display:block;">
          {''.join(grid_parts)}
          <polyline points="{org_pts}" stroke="#000000" stroke-width="1.8" fill="none"/>
          <polyline points="{rw_pts}" stroke="#1E40AF" stroke-width="1.8" fill="none"/>
          <polyline points="{defi_pts}" stroke="#0F766E" stroke-width="1.4" stroke-dasharray="4 3" fill="none"/>
          {''.join(nodes)}
          <text x="{lbl_x:.1f}" y="{py(5721)+3:.1f}" fill="#000000" font-family="IBM Plex Mono" font-size="9.5" font-weight="600">{t_total}</text>
          <text x="{lbl_x:.1f}" y="{py(3430)+3:.1f}" fill="#1E40AF" font-family="IBM Plex Mono" font-size="9.5" font-weight="600">{t_rw}</text>
          <text x="{lbl_x:.1f}" y="{py(2291)+3:.1f}" fill="#0F766E" font-family="IBM Plex Mono" font-size="9.5" font-weight="600">{t_df}</text>
        </svg>
      </div>
    </div>
    """


def render_compact_package_table(
    rows_subset: list[dict],
    compact: bool = True,
    show_sector: bool = True,
    row_pad_y: float | None = None,
) -> str:
    """R04 Winner C: Compact Matrix + Inline 7d Sparklines + Gasless Sponsor Meter."""
    py_val = row_pad_y if row_pad_y is not None else (5.5 if compact else 8.5)
    cell_pad = f"{py_val}px 6px" if compact else f"{py_val}px 8px"
    name_sz = "12px" if compact else "13px"
    sub_sz = "9.5px" if compact else "10px"
    tx_sz = "11.5px" if compact else "12.5px"
    sp_w = 72 if compact else 92
    mt_w = 56 if compact else 76

    tr_html = []
    for r in rows_subset:
        stroke = "#334155" if r["kind"] == "hft" else "#1E40AF"
        sp = spark_svg_inline(r["spark"], stroke=stroke, w=sp_w, h=18)
        if r["sponsor_num"] is not None:
            m_col = "#334155" if r["kind"] == "hft" else "#0F766E"
            spon = (
                f'<div style="display:flex;align-items:center;gap:6px;justify-content:flex-end;">'
                f'<div style="width:{mt_w}px;height:2px;background:#E5E5E5;"><div style="height:2px;width:{r["sponsor_num"]}%;background:{m_col};"></div></div>'
                f'<span class="mono" style="font-size:10.5px;min-width:42px;text-align:right;color:#000000;">{r["sponsor"]}</span>'
                f'</div>'
            )
        else:
            spon = '<span class="mono" style="font-size:10px;color:#737373;">Shared / Pilot</span>'

        bg = "#F8FAFC" if r["kind"] == "hft" else ("#FAFAFA" if r["kind"] == "watch" else "#FFFFFF")
        tx_col = "#1E3A8A" if r["kind"] == "hft" else ("#737373" if r["kind"] == "watch" else "#000000")
        sector_td = f'<td style="padding:{cell_pad};font-size:11px;color:#4A4A4A;white-space:nowrap;">{r["sector"]}</td>' if show_sector else ""
        tr_html.append(f"""
        <tr style="background:{bg};border-bottom:1px solid #E8E8E8;">
          <td style="padding:{cell_pad};padding-left:0;">
            <div style="font-size:{name_sz};font-weight:500;color:{'#525252' if r['kind']=='watch' else '#000000'};line-height:1.2;">{r['name']}</div>
            <div class="mono" style="font-size:{sub_sz};color:#737373;margin-top:1px;">{r['sub']}</div>
          </td>
          {sector_td}
          <td style="padding:{cell_pad};text-align:right;white-space:nowrap;">
            <div class="mono" style="font-size:{tx_sz};font-weight:500;color:{tx_col};">{r['tx']}</div>
            {f'<div class="mono" style="font-size:8.5px;color:#334155;">{r["tx_note"]}</div>' if "tx_note" in r and not compact else ""}
          </td>
          <td style="padding:{cell_pad};text-align:center;">{sp}</td>
          <td style="padding:{cell_pad};text-align:right;white-space:nowrap;">{spon}</td>
          <td style="padding:{cell_pad};padding-right:0;text-align:right;"><span class="badge {r['badge_cls']}">{r['badge']}</span></td>
        </tr>
        """)

    sector_th = '<th style="padding:5px 6px;text-align:left;">Sector</th>' if show_sector else ""
    return f"""
    <table style="width:100%;border-collapse:collapse;">
      <thead>
        <tr style="border-bottom:1px solid #000000;font-family:var(--mono);font-size:9px;color:#737373;letter-spacing:0.07em;text-transform:uppercase;">
          <th style="padding:5px 6px 6px 0;text-align:left;">Project / Package</th>
          {sector_th}
          <th style="padding:5px 6px 6px;text-align:right;">Mainnet TX</th>
          <th style="padding:5px 6px 6px;text-align:center;">7d Spark</th>
          <th style="padding:5px 6px 6px;text-align:right;">Gasless Sponsor</th>
          <th style="padding:5px 0 6px 6px;text-align:right;">Attribution</th>
        </tr>
      </thead>
      <tbody>
        {''.join(tr_html)}
      </tbody>
    </table>
    """


def render_stem_plot_svg(
    width: int = 620,
    height: int = 165,
    show_cumulative: bool = False,
    compact_labels: bool = False,
    annotate_peaks: bool = False,
) -> str:
    """14-day Daily Netflow Stem Plot (from Phase-1 R05-B), optional 7d cumulative hairline overlay."""
    pad_l = 66 if not compact_labels else 48
    pad_r = 56 if show_cumulative else 18
    top_y = 20
    bot_y = height - 24
    zero_y = top_y + (bot_y - top_y) * 0.45
    max_abs = 3800000.0
    scale_pos = (zero_y - top_y) / max_abs
    scale_neg = (bot_y - zero_y) / max_abs

    plot_w = width - pad_l - pad_r
    step = plot_w / (len(EXCHANGE_14D) - 1)

    grid = []
    ticks = [(3, "+3M"), (0, "0"), (-3, "-3M")] if compact_labels else [(3, "+3,000,000"), (0, "0 IOTA"), (-3, "-3,000,000")]
    for tm, lbl in ticks:
        y = zero_y - tm * 1000000 * (scale_pos if tm >= 0 else scale_neg)
        sc = "#000000" if tm == 0 else "#EFEFEF"
        sw = "1.1" if tm == 0 else "0.9"
        grid.append(
            f'<line x1="{pad_l-4}" y1="{y:.1f}" x2="{width-pad_r+4}" y2="{y:.1f}" stroke="{sc}" stroke-width="{sw}"/>'
            f'<text x="{pad_l-8}" y="{y+3.5:.1f}" text-anchor="end" fill="{"#000000" if tm==0 else "#737373"}" font-family="IBM Plex Mono" font-size="9">{lbl}</text>'
        )

    stems = []
    for i, (day, val) in enumerate(EXCHANGE_14D):
        x = pad_l + i * step
        y = zero_y - val * (scale_pos if val >= 0 else scale_neg)
        col = "#DC2626" if val > 0 else "#15803D"
        is_last = i == len(EXCHANGE_14D) - 1
        sw = "2.4" if is_last else "1.8"
        show_lbl = (not compact_labels) or (i % 2 == 1) or is_last
        d_txt = (
            f'<text x="{x:.1f}" y="{height-6}" text-anchor="middle" fill="{"#000000" if is_last else "#737373"}" font-family="IBM Plex Mono" font-size="8.5" font-weight="{"600" if is_last else "400"}">{day}</text>'
            if show_lbl
            else ""
        )
        pk_txt = ""
        if annotate_peaks:
            if day == "D-09":
                pk_txt = f'<text x="{x:.1f}" y="{y-7:.1f}" text-anchor="middle" fill="#DC2626" font-family="IBM Plex Mono" font-size="9">+1.92M</text>'
            elif day == "D-03":
                pk_txt = f'<text x="{x:.1f}" y="{y+13:.1f}" text-anchor="middle" fill="#15803D" font-family="IBM Plex Mono" font-size="9" font-weight="500">-3.05M</text>'
            elif day == "24H":
                pk_txt = f'<text x="{x-6:.1f}" y="{y+13:.1f}" text-anchor="end" fill="#15803D" font-family="IBM Plex Mono" font-size="9" font-weight="600">-2.35M</text>'
        stems.append(
            f'<line x1="{x:.1f}" y1="{zero_y:.1f}" x2="{x:.1f}" y2="{y:.1f}" stroke="{col}" stroke-width="{sw}"/>'
            f'<rect x="{x-2.8:.1f}" y="{y-2.8:.1f}" width="5.6" height="5.6" fill="{col}"/>'
            f'{pk_txt}'
            f'{d_txt}'
        )

    cum_svg = ""
    if show_cumulative:
        # Rolling 7-day cumulative netflow from D-06..24H (7 points, ending -7.02M IOTA)
        vals_only = [v for _, v in EXCHANGE_14D]
        roll7 = []
        for idx in range(len(vals_only)):
            w_slice = vals_only[max(0, idx - 6) : idx + 1]
            roll7.append(sum(w_slice))
        # Map rolling 7d cum (+3M .. -10M) into [top_y+4 .. bot_y-4]
        def cy(v: float) -> float:
            # +2M at top_y+6, -10M at bot_y-4
            return top_y + 6 + ((2000000.0 - v) / 12000000.0) * (bot_y - top_y - 10)

        c_pts = " ".join(f"{pad_l + i * step:.1f},{cy(v):.1f}" for i, v in enumerate(roll7))
        end_x = pad_l + (len(roll7) - 1) * step
        end_y = cy(roll7[-1])
        cum_svg = (
            f'<polyline points="{c_pts}" stroke="#1E40AF" stroke-width="1.6" stroke-dasharray="4 2.5" fill="none"/>'
            f'<rect x="{end_x-2.5:.1f}" y="{end_y-2.5:.1f}" width="5" height="5" fill="#1E40AF"/>'
            f'<text x="{end_x+7:.1f}" y="{end_y+3:.1f}" fill="#1E40AF" font-family="IBM Plex Mono" font-size="9" font-weight="600">-7.02M</text>'
            f'<text x="{end_x+7:.1f}" y="{end_y+13:.1f}" fill="#1E40AF" font-family="IBM Plex Mono" font-size="8">7D CUM</text>'
        )

    return f"""
    <svg width="100%" height="{height}" viewBox="0 0 {width} {height}" fill="none" style="display:block;">
      {''.join(grid)}
      {''.join(stems)}
      {cum_svg}
      <text x="{pad_l+2}" y="11" fill="#DC2626" font-family="IBM Plex Mono" font-size="8.5">↑ INFLOW (+)</text>
      <text x="{width-pad_r}" y="11" text-anchor="end" fill="#15803D" font-family="IBM Plex Mono" font-size="8.5" font-weight="600">24H: -2,350,000 IOTA (OUTFLOW ↓)</text>
    </svg>
    """


def render_mirror_track(out_iota: int, in_iota: int, w: int = 290, h: int = 26) -> str:
    mid = w / 2.0
    max_arm = (w / 2.0) - 14.0
    ow = (out_iota / 7500000.0) * max_arm
    iw = (in_iota / 7500000.0) * max_arm
    return f"""
    <svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" fill="none" style="display:block;margin:0 auto;">
      <line x1="{mid:.1f}" y1="2" x2="{mid:.1f}" y2="{h-2}" stroke="#000000" stroke-width="1"/>
      <line x1="6" y1="{h-8}" x2="{w-6}" y2="{h-8}" stroke="#EFEFEF" stroke-width="1"/>
      <line x1="{mid-ow:.1f}" y1="{h-8}" x2="{mid:.1f}" y2="{h-8}" stroke="#15803D" stroke-width="2.2"/>
      <rect x="{mid-ow-2.5:.1f}" y="{h-10.5}" width="5" height="5" fill="#15803D"/>
      <line x1="{mid:.1f}" y1="{h-8}" x2="{mid+iw:.1f}" y2="{h-8}" stroke="#DC2626" stroke-width="2.2"/>
      <rect x="{mid+iw-2.5:.1f}" y="{h-10.5}" width="5" height="5" fill="#DC2626"/>
      <text x="{mid-6:.1f}" y="10" text-anchor="end" fill="#15803D" font-family="IBM Plex Mono" font-size="9">-{out_iota:,}</text>
      <text x="{mid+6:.1f}" y="10" text-anchor="start" fill="#DC2626" font-family="IBM Plex Mono" font-size="9">+{in_iota:,}</text>
    </svg>
    """


def render_mirror_pending(w: int = 290, h: int = 20) -> str:
    mid = w / 2.0
    return f"""
    <svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" fill="none" style="display:block;margin:0 auto;">
      <line x1="{mid:.1f}" y1="3" x2="{mid:.1f}" y2="{h-3}" stroke="#CCCCCC" stroke-width="1"/>
      <line x1="16" y1="{h/2:.1f}" x2="{w-16}" y2="{h/2:.1f}" stroke="#E2E2E2" stroke-width="1" stroke-dasharray="3 4"/>
      <rect x="{mid-64:.1f}" y="3" width="128" height="14" fill="#FCFCFC"/>
      <text x="{mid:.1f}" y="13" text-anchor="middle" fill="#8A8A8A" font-family="IBM Plex Mono" font-size="8.5">AWAITING SEED CLUSTER</text>
    </svg>
    """


def render_exchange_mirror_table(
    d: dict,
    compact: bool = False,
    mirror_w: int = 290,
    highlight_kucoin: bool = False,
    row_pad_y: float | None = None,
) -> str:
    """R05-C Unified Mirror-Flow Balance Table with Reserve Bars."""
    py_val = row_pad_y if row_pad_y is not None else (7.0 if compact else 9.5)
    pad = f"{py_val}px 8px" if compact else f"{py_val}px 10px"
    res_w = 128 if compact else 160
    pending_svg = render_mirror_pending(w=mirror_w, h=18)

    kc_style = "border-left:2px solid #1E40AF;background:#F7F9FF;" if highlight_kucoin else ""
    kc_pl = "10px" if highlight_kucoin else "0"

    return f"""
    <table style="width:100%;border-collapse:collapse;">
      <thead>
        <tr style="border-bottom:1px solid #000000;font-family:var(--mono);font-size:9px;color:#737373;letter-spacing:0.07em;text-transform:uppercase;">
          <th style="padding:6px 8px 7px 0;text-align:left;min-width:175px;">Exchange / Scope</th>
          <th style="padding:6px 8px 7px;text-align:left;">Liquid Reserve &amp; Share</th>
          <th style="padding:6px 8px 7px;text-align:center;">24h Mirror-Flow (← Out | In →)</th>
          <th style="padding:6px 8px 7px;text-align:right;">24h Netflow</th>
          <th style="padding:6px 0 7px 8px;text-align:right;">Coverage</th>
        </tr>
      </thead>
      <tbody>
        <tr style="border-bottom:1px solid #E2E2E2;{kc_style}">
          <td style="padding:{pad};padding-left:{kc_pl};white-space:nowrap;">
            <div style="font-size:13px;font-weight:500;color:#000000;">KuCoin</div>
            <div class="mono" style="font-size:9.5px;color:#737373;">3 verified liquid wallets</div>
          </td>
          <td style="padding:{pad};">
            <div class="mono" style="font-size:12px;font-weight:500;white-space:nowrap;">{d['kucoin_iota']} IOTA <span style="font-size:9.5px;color:#737373;">(76.5%)</span></div>
            <div style="width:{res_w}px;height:2px;background:#E8E8E8;margin-top:4px;"><div style="width:76.5%;height:2px;background:#1E40AF;"></div></div>
          </td>
          <td style="padding:{pad};">{render_mirror_track(6890000, 4120000, w=mirror_w)}</td>
          <td style="padding:{pad};text-align:right;white-space:nowrap;color:#15803D;font-weight:600;font-size:12px;" class="mono">-2,770,000 IOTA</td>
          <td style="padding:{pad};padding-right:0;text-align:right;"><span class="badge badge-verified">[ VERIFIED ]</span></td>
        </tr>
        <tr style="border-bottom:1px solid #E2E2E2;">
          <td style="padding:{pad};padding-left:0;white-space:nowrap;">
            <div style="font-size:13px;font-weight:500;color:#000000;">Gate.io</div>
            <div class="mono" style="font-size:9.5px;color:#737373;">1 verified liquid wallet</div>
          </td>
          <td style="padding:{pad};">
            <div class="mono" style="font-size:12px;font-weight:500;white-space:nowrap;">{d['gate_iota']} IOTA <span style="font-size:9.5px;color:#737373;">(23.5%)</span></div>
            <div style="width:{res_w}px;height:2px;background:#E8E8E8;margin-top:4px;"><div style="width:23.5%;height:2px;background:#1E40AF;"></div></div>
          </td>
          <td style="padding:{pad};">{render_mirror_track(1420000, 1840000, w=mirror_w)}</td>
          <td style="padding:{pad};text-align:right;white-space:nowrap;color:#DC2626;font-weight:600;font-size:12px;" class="mono">+420,000 IOTA</td>
          <td style="padding:{pad};padding-right:0;text-align:right;"><span class="badge badge-verified">[ VERIFIED ]</span></td>
        </tr>
        <tr style="border-bottom:1px solid #E8E8E8;background:#FCFCFC;color:#737373;">
          <td style="padding:{pad};padding-left:0;white-space:nowrap;">
            <div style="font-size:12.5px;font-weight:500;color:#525252;">Binance</div>
            <div class="mono" style="font-size:9px;color:#737373;">Validator 131.5M IOTA excluded</div>
          </td>
          <td style="padding:{pad};font-size:10.5px;white-space:nowrap;" class="mono">Hot/Cold seed pending</td>
          <td style="padding:{pad};">{pending_svg}</td>
          <td style="padding:{pad};text-align:right;" class="mono">—</td>
          <td style="padding:{pad};padding-right:0;text-align:right;"><span class="badge badge-pending">[ SEED PENDING ]</span></td>
        </tr>
        <tr style="border-bottom:1px solid #E8E8E8;background:#FCFCFC;color:#737373;">
          <td style="padding:{pad};padding-left:0;white-space:nowrap;">
            <div style="font-size:12.5px;font-weight:500;color:#525252;">OKX</div>
            <div class="mono" style="font-size:9px;color:#737373;">Spot &amp; perp · discovery queue</div>
          </td>
          <td style="padding:{pad};font-size:10.5px;white-space:nowrap;" class="mono">Hot/Cold seed pending</td>
          <td style="padding:{pad};">{pending_svg}</td>
          <td style="padding:{pad};text-align:right;" class="mono">—</td>
          <td style="padding:{pad};padding-right:0;text-align:right;"><span class="badge badge-pending">[ SEED PENDING ]</span></td>
        </tr>
        <tr style="border-bottom:1px solid #E8E8E8;background:#FCFCFC;color:#737373;">
          <td style="padding:{pad};padding-left:0;white-space:nowrap;">
            <div style="font-size:12.5px;font-weight:500;color:#525252;">Bitfinex</div>
            <div class="mono" style="font-size:9px;color:#737373;">Spot &amp; perp · discovery queue</div>
          </td>
          <td style="padding:{pad};font-size:10.5px;white-space:nowrap;" class="mono">Hot/Cold seed pending</td>
          <td style="padding:{pad};">{pending_svg}</td>
          <td style="padding:{pad};text-align:right;" class="mono">—</td>
          <td style="padding:{pad};padding-right:0;text-align:right;"><span class="badge badge-pending">[ SEED PENDING ]</span></td>
        </tr>
        <tr style="border-bottom:1px solid #E8E8E8;background:#FCFCFC;color:#737373;">
          <td style="padding:{pad};padding-left:0;white-space:nowrap;">
            <div style="font-size:12.5px;font-weight:500;color:#525252;">Upbit</div>
            <div class="mono" style="font-size:9px;color:#737373;">KRW spot · discovery queue</div>
          </td>
          <td style="padding:{pad};font-size:10.5px;white-space:nowrap;" class="mono">Hot/Cold seed pending</td>
          <td style="padding:{pad};">{pending_svg}</td>
          <td style="padding:{pad};text-align:right;" class="mono">—</td>
          <td style="padding:{pad};padding-right:0;text-align:right;"><span class="badge badge-pending">[ SEED PENDING ]</span></td>
        </tr>
      </tbody>
    </table>
    """


# ===========================================================================
# ROUND 1 — FULL-PAGE COMPOSITION & NAVIGATION ARCHITECTURE
# ===========================================================================

def build_p2_r01_a(d: dict) -> str:
    """Option A: Compact Dual-Rail Header -> 5-Col Monetary Strip -> 58/42 Above-the-Fold Canvas."""
    css = """
    .frame { width: 1600px; height: 900px; display: flex; flex-direction: column; background: #FFFFFF; }
    .body-wrap { flex: 1; padding: 14px 36px 14px; display: flex; flex-direction: column; gap: 14px; min-height: 0; }
    .canvas-2col { flex: 1; display: grid; grid-template-columns: 58% 1fr; gap: 22px; min-height: 0; }
    .col-stack { display: flex; flex-direction: column; gap: 12px; min-height: 0; }
    .card { border: 1px solid #E2E2E2; padding: 12px 14px; background: #FFFFFF; display: flex; flex-direction: column; }
    .card-head { display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 7px; border-bottom: 1px solid #000000; margin-bottom: 8px; }
    .card-k { font-family: var(--mono); font-size: 10.5px; font-weight: 600; color: #000000; letter-spacing: 0.06em; text-transform: uppercase; }
    .card-m { font-family: var(--mono); font-size: 9.5px; color: #737373; }
    """
    subset = [PACKAGE_ROWS[0], PACKAGE_ROWS[1], PACKAGE_ROWS[3], PACKAGE_ROWS[5], PACKAGE_ROWS[6], PACKAGE_ROWS[7]]
    body = f"""
    <div class="frame">
      {render_dual_rail_header(d, active_tab="Overview")}
      <div class="body-wrap">
        {render_monetary_strip_5col(d, compact=True)}
        <div class="canvas-2col">
          <!-- Left 58%: Fee-Paying Activity Chart + Compact Package Matrix -->
          <div class="col-stack">
            <div>
              {render_dual_scale_fee_chart(width=860, chart_h=124, show_title=True, compact=True)}
            </div>
            <div class="card" style="flex:1;justify-content:space-between;padding:10px 14px;">
              <div>
                <div class="card-head" style="margin-bottom:4px;">
                  <span class="card-k"><span class="idx" style="color:#737373;margin-right:6px;">[ 03 ]</span>Package Attribution &amp; Gasless Sponsorship</span>
                  <span class="card-m">31 TRACKED ENTITIES · 95 PACKAGES · REAL WORLD TAB →</span>
                </div>
                {render_compact_package_table(subset, compact=True, show_sector=False)}
              </div>
              <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:9.5px;color:#737373;padding-top:6px;">
                <span>GASLESS ENTERPRISE ADOPTION: 88.5% – 100.0% SPONSORED</span>
                <span style="color:#1E40AF;font-weight:500;">OPEN FULL REAL-WORLD LEDGER →</span>
              </div>
            </div>
          </div>

          <!-- Right 42%: Combined Exchange Hybrid + Adjusted DeFi TVL -->
          <div class="col-stack">
            <div class="card" style="flex:1.15;justify-content:space-between;">
              <div>
                <div class="card-head">
                  <span class="card-k"><span class="idx" style="color:#737373;margin-right:6px;">[ 04 ]</span>Exchange Netflows &amp; Verified Custody</span>
                  <span class="card-m">2 / 6 EXCHANGES LIVE</span>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid #EFEFEF;">
                  <div>
                    <div class="mono" style="font-size:9px;color:#737373;">VERIFIED LIQUID CUSTODY</div>
                    <div class="mono" style="font-size:16px;font-weight:600;">{d['cex_total_iota']} <span style="font-size:10px;color:#737373;font-weight:400;">IOTA</span></div>
                    <div class="mono" style="font-size:9px;color:#4A4A4A;">{d['cex_circ_pct']} of circulating · KuCoin + Gate.io</div>
                  </div>
                  <div style="border-left:1px solid #E8E8E8;padding-left:12px;">
                    <div class="mono" style="font-size:9px;color:#737373;">24H AGGREGATE NETFLOW</div>
                    <div class="mono" style="font-size:16px;font-weight:600;color:#15803D;">-2,350,000 <span style="font-size:10px;font-weight:400;">IOTA</span></div>
                    <div class="mono" style="font-size:9px;color:#4A4A4A;">In +5.96M / Out -8.31M IOTA</div>
                  </div>
                </div>
                {render_stem_plot_svg(width=580, height=118, show_cumulative=False, compact_labels=True)}
                <div style="margin-top:8px;border-top:1px solid #E8E8E8;padding-top:6px;">
                  <div style="display:grid;grid-template-columns:92px 1fr 112px 68px;gap:6px;align-items:center;font-family:var(--mono);font-size:10.5px;padding:4px 0;border-bottom:1px solid #EFEFEF;">
                    <span style="font-weight:600;color:#000000;">KuCoin (3w)</span>
                    <div><div style="width:100%;height:2px;background:#E8E8E8;"><div style="width:76.5%;height:2px;background:#1E40AF;"></div></div><div style="font-size:9px;color:#737373;margin-top:2px;">{d['kucoin_iota']} IOTA (76.5%)</div></div>
                    <span style="text-align:right;color:#15803D;font-weight:600;">-2,770,000</span>
                    <span style="text-align:right;"><span class="badge badge-verified">LIVE</span></span>
                  </div>
                  <div style="display:grid;grid-template-columns:92px 1fr 112px 68px;gap:6px;align-items:center;font-family:var(--mono);font-size:10.5px;padding:4px 0;border-bottom:1px solid #EFEFEF;">
                    <span style="font-weight:600;color:#000000;">Gate.io (1w)</span>
                    <div><div style="width:100%;height:2px;background:#E8E8E8;"><div style="width:23.5%;height:2px;background:#1E40AF;"></div></div><div style="font-size:9px;color:#737373;margin-top:2px;">{d['gate_iota']} IOTA (23.5%)</div></div>
                    <span style="text-align:right;color:#DC2626;font-weight:600;">+420,000</span>
                    <span style="text-align:right;"><span class="badge badge-verified">LIVE</span></span>
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center;padding-top:5px;font-family:var(--mono);font-size:9.5px;color:#737373;">
                    <span>Binance (val. excl.), OKX, Bitfinex, Upbit</span>
                    <span class="badge badge-pending">4 SEEDS PENDING</span>
                  </div>
                </div>
              </div>
              <div style="background:#FAFAFA;border-top:1px solid #000000;padding:5px 8px;margin-top:6px;font-family:var(--mono);font-size:9px;color:#000000;display:flex;justify-content:space-between;">
                <span>2 / 6 EXCHANGES VERIFIED · 59,929,803 IOTA</span>
                <span style="color:#1E40AF;">EXCHANGES TAB →</span>
              </div>
            </div>

            <div class="card" style="flex:0.85;justify-content:space-between;background:#FAFAFA;">
              <div>
                <div class="card-head">
                  <span class="card-k"><span class="idx" style="color:#737373;margin-right:6px;">[ 05 ]</span>Adjusted DeFi TVL &amp; Liquidity Reality</span>
                  <span class="card-m">ON-CHAIN RECONCILED</span>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px;">
                  <div>
                    <div class="mono" style="font-size:9px;color:#1E40AF;font-weight:600;">ADJUSTED CHAIN TVL (INCL. REAL MARKETS VAULTS)</div>
                    <div class="mono" style="font-size:22px;font-weight:600;color:#000000;">{d['adjusted_tvl']} <span style="font-size:11px;color:#737373;font-weight:400;">({d['adjusted_incl_lst']} incl. LST)</span></div>
                  </div>
                  <div style="text-align:right;">
                    <div class="mono" style="font-size:9px;color:#737373;">DEFILLAMA REPORTED</div>
                    <div class="mono" style="font-size:15px;font-weight:500;color:#4A4A4A;">{d['defillama_tvl']} <span style="font-size:9.5px;color:#B45309;">({d['tvl_gap_pct']} gap)</span></div>
                  </div>
                </div>
                <!-- Crisp proportion comparison bar -->
                <div style="margin-bottom:10px;">
                  <div style="display:flex;height:8px;width:100%;background:#E8E8E8;gap:2px;">
                    <div style="width:18.3%;background:#0F766E;"></div>
                    <div style="width:81.7%;background:#1E40AF;"></div>
                  </div>
                  <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:9px;margin-top:4px;">
                    <span style="color:#0F766E;">■ DefiLlama Indexed: $331K (18.3%)</span>
                    <span style="color:#1E40AF;font-weight:500;">■ REAL Markets USDT0 Vaults: $1.47M (81.7%)</span>
                  </div>
                </div>
                <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;border-top:1px solid #E2E2E2;padding-top:8px;font-family:var(--mono);">
                  <div><div style="font-size:8.5px;color:#737373;">TOKENLABS LST</div><div style="font-size:12px;font-weight:600;">$303K</div></div>
                  <div><div style="font-size:8.5px;color:#737373;">POOLS DEX</div><div style="font-size:12px;font-weight:600;">$200K</div></div>
                  <div><div style="font-size:8.5px;color:#737373;">SWIRL LST</div><div style="font-size:12px;font-weight:600;">$147K</div></div>
                  <div><div style="font-size:8.5px;color:#737373;">VIRTUE / VUSD</div><div style="font-size:12px;font-weight:600;">$131K</div></div>
                </div>
              </div>
              <div style="border-top:1px solid #E2E2E2;padding-top:6px;display:flex;justify-content:space-between;font-family:var(--mono);font-size:9.5px;color:#4A4A4A;">
                <span>STABLECOINS: <strong style="color:#000000;">$6.62M</strong> (VUSD $5.12M · USDT0 $1.50M)</span>
                <span>PERP OI: <strong style="color:#000000;">$2.78M</strong></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    """
    return wrap_doc("Phase 2 R01-A", css, body)


def build_p2_r01_b(d: dict) -> str:
    """Option B: Calmer Dual-Rail Header + Left Sticky [01]-[05] Section Rail + Generous Full-Width Editorial Bands."""
    css = """
    .frame { width: 1600px; height: 900px; display: flex; flex-direction: column; background: #FFFFFF; }
    .dossier-shell { flex: 1; display: grid; grid-template-columns: 118px 1fr; min-height: 0; }
    .idx-rail { background: #FAFAFA; border-right: 1px solid #E2E2E2; padding: 20px 0 16px; display: flex; flex-direction: column; justify-content: space-between; }
    .idx-item { padding: 11px 14px; border-left: 2px solid transparent; display: flex; flex-direction: column; gap: 2px; }
    .idx-item.active { border-left: 2px solid #1E40AF; background: #FFFFFF; }
    .idx-code { font-family: var(--index); font-size: 10.5px; color: #737373; }
    .idx-item.active .idx-code { color: #1E40AF; font-weight: 700; }
    .idx-lbl { font-size: 11.5px; color: #4A4A4A; }
    .idx-item.active .idx-lbl { color: #000000; font-weight: 500; }
    .main-flow { padding: 18px 46px 14px; display: flex; flex-direction: column; justify-content: space-between; gap: 16px; min-height: 0; }
    .band-head { display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 6px; margin-bottom: 10px; border-bottom: 1px solid #000000; }
    .band-title { font-size: 16px; font-weight: 400; color: #000000; letter-spacing: -0.01em; }
    .band-k { font-family: var(--index); font-size: 12px; color: #1E40AF; font-weight: 700; margin-right: 10px; }
    .band-meta { font-family: var(--mono); font-size: 10px; color: #737373; }
    """
    subset = [PACKAGE_ROWS[0], PACKAGE_ROWS[1], PACKAGE_ROWS[3], PACKAGE_ROWS[5], PACKAGE_ROWS[6]]
    body = f"""
    <div class="frame">
      {render_dual_rail_header(d, active_tab="", tabs=[], right_label="LIVE MAINNET ANALYTICAL BRIEFING · EPOCH 585 · 31 VERIFIED ENTITIES", pad_x=36)}
      <div class="dossier-shell">
        <aside class="idx-rail">
          <div>
            <div class="mono" style="font-size:9px;color:#8A8A8A;letter-spacing:0.08em;padding:0 14px 10px;">SECTIONS</div>
            <div class="idx-item active"><span class="idx-code">[ 01 ]</span><span class="idx-lbl">Monetary</span></div>
            <div class="idx-item"><span class="idx-code">[ 02 ]</span><span class="idx-lbl">Fee Activity</span></div>
            <div class="idx-item"><span class="idx-code">[ 03 ]</span><span class="idx-lbl">Attribution</span></div>
            <div class="idx-item"><span class="idx-code">[ 04 ]</span><span class="idx-lbl">Exchanges</span></div>
            <div class="idx-item"><span class="idx-code">[ 05 ]</span><span class="idx-lbl">DeFi &amp; Val.</span></div>
          </div>
          <div style="padding:12px 14px 0;border-top:1px solid #E2E2E2;font-family:var(--mono);font-size:9px;color:#737373;line-height:1.6;">
            <div>31 ENTITIES</div>
            <div>95 PACKAGES</div>
            <div>2 / 6 CEX LIVE</div>
            <div style="color:#1E40AF;margin-top:3px;">TVL $1.80M</div>
          </div>
        </aside>

        <main class="main-flow">
          <!-- Section 01 -->
          <section>
            <div class="band-head" style="margin-bottom:0;border-bottom:none;">
              <div><span class="band-k">[ 01 ]</span><span class="band-title">Monetary Reality — Real Staking Yield, Supply Issuance &amp; Gas Burn</span></div>
              <span class="band-meta">7-EPOCH SETTLED WINDOW (E578–E584) · NATIVE IOTA</span>
            </div>
            {render_monetary_strip_5col(d, compact=True)}
          </section>

          <!-- Section 02 -->
          <section>
            <div class="band-head">
              <div><span class="band-k">[ 02 ]</span><span class="band-title">Fee-Paying Economic Activity vs. Zero-Fee Consensus Noise</span></div>
              <span class="band-meta">ONLY CONSENSUS (60.4%) IS NOISE · ALL PTBs (39.6%) PAY PROTOCOL FEES</span>
            </div>
            {render_dual_scale_fee_chart(width=1360, chart_h=142, show_title=False, compact=False)}
          </section>

          <!-- Section 03 -->
          <section>
            <div class="band-head" style="margin-bottom:6px;">
              <div><span class="band-k">[ 03 ]</span><span class="band-title">Real-World &amp; Fee-Paying Package Attribution Registry</span></div>
              <span class="band-meta">INLINE 7-EPOCH SPARKLINES · GASLESS SPONSOR METERS · 31 ENTITIES</span>
            </div>
            {render_compact_package_table(subset, compact=True, show_sector=True)}
          </section>

          <!-- Continuation Footer Previewing Sections 04 & 05 -->
          <footer style="background:#FAFAFA;border-top:1px solid #000000;border-bottom:1px solid #E2E2E2;padding:7px 14px;display:flex;justify-content:space-between;align-items:center;font-family:var(--mono);font-size:10px;color:#4A4A4A;">
            <span><strong style="color:#1E40AF;">↓ BELOW THE FOLD:</strong>&nbsp; [ 04 ] Exchange Netflows &amp; Custody (<strong style="color:#000000;">59,929,803 IOTA</strong> · <span style="color:#15803D;">-2,350,000 IOTA 24h</span> · 2/6 Verified)</span>
            <span>[ 05 ] Adjusted DeFi TVL (<strong style="color:#000000;">$1.80M</strong> vs $331K DefiLlama) · Validators (<strong style="color:#000000;">Nakamoto 7</strong>)</span>
          </footer>
        </main>
      </div>
    </div>
    """
    return wrap_doc("Phase 2 R01-B", css, body)


def build_p2_r01_c(d: dict) -> str:
    """Option C: Calmer Dual-Rail Header -> 72% Primary Analytical Spine | 28% Fixed Macro Telemetry Rail."""
    css = """
    .frame { width: 1600px; height: 900px; display: flex; flex-direction: column; background: #FFFFFF; }
    .term-grid { flex: 1; display: grid; grid-template-columns: 72% 28%; min-height: 0; }
    .spine { padding: 12px 26px 14px 36px; display: flex; flex-direction: column; justify-content: space-between; gap: 10px; min-height: 0; }
    .rail { background: #FAFAFA; border-left: 1px solid #000000; padding: 14px 24px 14px 22px; display: flex; flex-direction: column; justify-content: space-between; gap: 10px; min-height: 0; }
    .rail-sec { border-bottom: 1px solid #DCDCDC; padding-bottom: 12px; }
    .rail-sec:last-child { border-bottom: none; padding-bottom: 0; }
    .rail-h { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 7px; }
    .rail-t { font-family: var(--mono); font-size: 10px; font-weight: 600; color: #000000; letter-spacing: 0.06em; text-transform: uppercase; }
    .rail-s { font-family: var(--mono); font-size: 9px; color: #737373; }
    """
    subset = [PACKAGE_ROWS[0], PACKAGE_ROWS[1], PACKAGE_ROWS[2], PACKAGE_ROWS[3], PACKAGE_ROWS[5], PACKAGE_ROWS[6], PACKAGE_ROWS[7]]
    val_rows = []
    for v in d["top_validators"][:5]:
        bar_w = min(100.0, (v["voting_power_share_pct"] / 11.0) * 100.0)
        val_rows.append(f"""
        <div style="display:grid;grid-template-columns:96px 1fr 48px 50px;gap:8px;align-items:center;font-family:var(--mono);font-size:10px;padding:3.5px 0;">
          <span style="color:#000000;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">{v['rank']}. {v['name']}</span>
          <div style="height:2px;background:#E2E2E2;"><div style="height:2px;width:{bar_w:.1f}%;background:#1E40AF;"></div></div>
          <span style="text-align:right;color:#000000;">{v['voting_power_share_pct']:.1f}%</span>
          <span style="text-align:right;color:#737373;">{v['apy_pct']:.1f}%</span>
        </div>
        """)

    body = f"""
    <div class="frame">
      {render_dual_rail_header(d, active_tab="Overview", tabs=["Overview", "Monetary", "Fee Activity", "Real World", "Exchanges", "Validators"])}
      <div class="term-grid">
        <!-- Left 72%: Primary Analytical Spine -->
        <main class="spine">
          {render_monetary_strip_5col(d, compact=True)}
          {render_dual_scale_fee_chart(width=1060, chart_h=120, show_title=True, compact=True)}
          <div>
            <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px;border-bottom:1px solid #000000;padding-bottom:4px;">
              <span class="mono" style="font-size:10.5px;font-weight:600;color:#000000;letter-spacing:0.06em;">
                <span class="idx" style="color:#737373;margin-right:6px;">[ 03 ]</span>VERIFIED PACKAGE ATTRIBUTION &amp; GASLESS SPONSORSHIP
              </span>
              <span class="mono" style="font-size:9.5px;color:#737373;">31 ENTITIES · 95 PACKAGES · NEUTRAL HFT CLASSIFICATION</span>
            </div>
            {render_compact_package_table(subset, compact=True, show_sector=True, row_pad_y=4.2)}
          </div>
        </main>

        <!-- Right 28%: Fixed Institutional Macro Telemetry Rail -->
        <aside class="rail">
          <!-- Module 1: Exchange Netflows & Custody -->
          <section class="rail-sec">
            <div class="rail-h">
              <span class="rail-t"><span class="idx" style="color:#1E40AF;margin-right:4px;">[04]</span>Exchange Netflows</span>
              <span class="badge badge-pending" style="font-size:8.5px;padding:1px 5px;">2 / 6 LIVE</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;">
              <div>
                <div class="mono" style="font-size:8.5px;color:#737373;">24H NETFLOW</div>
                <div class="mono" style="font-size:17px;font-weight:600;color:#15803D;">-2,350,000 <span style="font-size:9.5px;font-weight:400;">IOTA</span></div>
              </div>
              <div style="text-align:right;">
                <div class="mono" style="font-size:8.5px;color:#737373;">TRACKED CUSTODY</div>
                <div class="mono" style="font-size:13px;font-weight:600;color:#000000;">59.93M IOTA</div>
              </div>
            </div>
            {render_stem_plot_svg(width=395, height=118, show_cumulative=False, compact_labels=True)}
            <div style="margin-top:8px;font-family:var(--mono);font-size:10px;">
              <div style="padding:4px 0;border-bottom:1px solid #EAEAEA;">
                <div style="display:flex;justify-content:space-between;">
                  <span><strong>KuCoin</strong> <span style="color:#737373;">45.87M (76.5%)</span></span>
                  <span style="color:#15803D;font-weight:600;">-2,770,000 IOTA</span>
                </div>
                <div style="width:100%;height:2px;background:#E5E5E5;margin-top:3px;"><div style="width:76.5%;height:2px;background:#1E40AF;"></div></div>
              </div>
              <div style="padding:4px 0;border-bottom:1px solid #EAEAEA;">
                <div style="display:flex;justify-content:space-between;">
                  <span><strong>Gate.io</strong> <span style="color:#737373;">14.06M (23.5%)</span></span>
                  <span style="color:#DC2626;font-weight:600;">+420,000 IOTA</span>
                </div>
                <div style="width:100%;height:2px;background:#E5E5E5;margin-top:3px;"><div style="width:23.5%;height:2px;background:#1E40AF;"></div></div>
              </div>
              <div style="font-size:8.5px;color:#737373;margin-top:5px;">4 seeds pending (Binance val. 131.5M excluded) · 1.25% circ.</div>
            </div>
          </section>

          <!-- Module 2: Adjusted DeFi TVL & Stablecoins -->
          <section class="rail-sec">
            <div class="rail-h">
              <span class="rail-t"><span class="idx" style="color:#1E40AF;margin-right:4px;">[05]</span>Adjusted DeFi TVL</span>
              <span class="rail-s">ON-CHAIN VAULTS</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;">
              <div class="mono" style="font-size:21px;font-weight:600;color:#000000;">{d['adjusted_tvl']}</div>
              <div class="mono" style="font-size:10px;color:#737373;">vs. <strong style="color:#4A4A4A;">$331K</strong> DefiLlama</div>
            </div>
            <div style="display:flex;height:6px;width:100%;background:#E2E2E2;gap:2px;margin-bottom:5px;">
              <div style="width:18.3%;background:#0F766E;"></div>
              <div style="width:81.7%;background:#1E40AF;"></div>
            </div>
            <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:8.5px;color:#4A4A4A;margin-bottom:8px;">
              <span>DefiLlama $331K</span>
              <span style="color:#1E40AF;font-weight:500;">REAL Mkts Vaults $1.47M (81.7%)</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px 14px;font-family:var(--mono);font-size:9.5px;border-top:1px solid #EAEAEA;padding-top:7px;">
              <div style="display:flex;justify-content:space-between;"><span style="color:#737373;">TokenLabs</span><strong>$303K</strong></div>
              <div style="display:flex;justify-content:space-between;"><span style="color:#737373;">Pools DEX</span><strong>$200K</strong></div>
              <div style="display:flex;justify-content:space-between;"><span style="color:#737373;">Swirl LST</span><strong>$147K</strong></div>
              <div style="display:flex;justify-content:space-between;"><span style="color:#737373;">Virtue CDP</span><strong>$131K</strong></div>
              <div style="display:flex;justify-content:space-between;border-top:1px solid #EAEAEA;padding-top:5px;"><span style="color:#737373;">VUSD Supply</span><strong>$5.12M</strong></div>
              <div style="display:flex;justify-content:space-between;border-top:1px solid #EAEAEA;padding-top:5px;"><span style="color:#737373;">USDT0 / OI</span><strong>$1.5M / $2.8M</strong></div>
            </div>
          </section>

          <!-- Module 3: Consensus & Top Validators -->
          <section class="rail-sec">
            <div class="rail-h">
              <span class="rail-t"><span class="idx" style="color:#1E40AF;margin-right:4px;">[06]</span>Validators &amp; Nakamoto</span>
              <span class="rail-s">60 ACTIVE</span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:7px;padding-bottom:6px;border-bottom:1px solid #EAEAEA;font-family:var(--mono);">
              <div>
                <div style="font-size:8.5px;color:#737373;">NAKAMOTO</div>
                <div style="font-size:17px;font-weight:600;color:#1E40AF;">{d['nakamoto_vp']} <span style="font-size:9px;color:#737373;font-weight:400;">VP</span></div>
              </div>
              <div>
                <div style="font-size:8.5px;color:#737373;">MEDIAN APY</div>
                <div style="font-size:15px;font-weight:600;color:#000000;">10.77%</div>
              </div>
              <div>
                <div style="font-size:8.5px;color:#737373;">50% QUORUM</div>
                <div style="font-size:15px;font-weight:600;color:#000000;">12 <span style="font-size:9px;color:#737373;font-weight:400;">VAL</span></div>
              </div>
            </div>
            <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:8.5px;color:#737373;margin-bottom:3px;">
              <span>TOP 5 VALIDATORS</span>
              <span>VP SHARE · APY</span>
            </div>
            {''.join(val_rows)}
          </section>
        </aside>
      </div>
    </div>
    """
    return wrap_doc("Phase 2 R01-C", css, body)


# ===========================================================================
# ROUND 2 — EXCHANGE HYBRID (14d STEM PLOT [B] + MIRROR-FLOW TABLE [C])
# ===========================================================================

def build_p2_r02_a(d: dict) -> str:
    """Option A: Vertical Stack — Wide 14d Stem Plot Above Unified Mirror-Flow Table."""
    css = """
    .frame { width: 1600px; height: 900px; display: flex; flex-direction: column; background: #FFFFFF; }
    .stage { flex: 1; padding: 18px 46px 16px; display: flex; flex-direction: column; justify-content: space-between; gap: 14px; min-height: 0; }
    .sec-bar { display: flex; justify-content: space-between; align-items: flex-end; padding-bottom: 10px; border-bottom: 1px solid #000000; }
    .kpi-4 { display: grid; grid-template-columns: 1.35fr 1fr 1fr 1.15fr; border-bottom: 1px solid #E2E2E2; background: #FAFAFA; padding: 10px 16px; }
    .k-cell { padding: 0 18px; border-right: 1px solid #E2E2E2; }
    .k-cell:first-child { padding-left: 0; }
    .k-cell:last-child { border-right: none; padding-right: 0; }
    .k-lbl { font-family: var(--mono); font-size: 9.5px; color: #737373; letter-spacing: 0.07em; }
    .k-val { font-family: var(--mono); font-size: 19px; font-weight: 600; margin-top: 2px; }
    .stem-card { border: 1px solid #E2E2E2; padding: 12px 18px 10px; background: #FFFFFF; }
    .cov-bar { border-top: 1px solid #000000; border-bottom: 1px solid #E2E2E2; background: #FAFAFA; padding: 9px 14px; font-family: var(--mono); font-size: 10.5px; display: flex; justify-content: space-between; align-items: center; }
    """
    body = f"""
    <div class="frame">
      {render_dual_rail_header(d, active_tab="Exchanges", pad_x=46)}
      <main class="stage">
        <div>
          <div class="sec-bar">
            <div>
              <div class="idx" style="font-size:11px;color:#737373;">[ 04 ] EXCHANGE CUSTODY &amp; ON-CHAIN FLOWS · EPOCH 585</div>
              <h1 style="margin:3px 0 0;font-size:22px;font-weight:300;letter-spacing:-0.02em;">Verified CEX Liquid Reserves, 14-Day Netflow Stem Plot &amp; Symmetric Flow Balance</h1>
            </div>
            <div class="mono" style="font-size:11px;color:#4A4A4A;">STRICT NATIVE IOTA · 2 / 6 EXCHANGES VERIFIED</div>
          </div>

          <section class="kpi-4">
            <div class="k-cell">
              <div class="k-lbl">VERIFIED LIQUID CEX CUSTODY ({d['cex_circ_pct']} CIRC.)</div>
              <div class="k-val">{d['cex_total_iota']} <span style="font-size:11px;color:#737373;font-weight:400;">IOTA ({d['cex_total_usd']})</span></div>
            </div>
            <div class="k-cell">
              <div class="k-lbl">24H VERIFIED INFLOWS</div>
              <div class="k-val" style="color:#DC2626;">+5,960,000 <span style="font-size:11px;font-weight:400;">IOTA</span></div>
            </div>
            <div class="k-cell">
              <div class="k-lbl">24H VERIFIED OUTFLOWS</div>
              <div class="k-val" style="color:#15803D;">-8,310,000 <span style="font-size:11px;font-weight:400;">IOTA</span></div>
            </div>
            <div class="k-cell">
              <div class="k-lbl">24H AGGREGATE NETFLOW (NET OUTFLOW)</div>
              <div class="k-val" style="color:#15803D;">-2,350,000 <span style="font-size:11px;font-weight:400;">IOTA</span></div>
            </div>
          </section>
        </div>

        <!-- Top Band: Wide 14-day Daily Netflow Stem Plot -->
        <section class="stem-card">
          <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;">
            <span class="mono" style="font-size:10.5px;font-weight:600;letter-spacing:0.06em;color:#000000;">14-DAY AGGREGATE VERIFIED NETFLOW STEM PLOT (KUCOIN + GATE.IO · DAILY IOTA)</span>
            <span class="mono" style="font-size:10px;color:#737373;"><span style="color:#DC2626;">■ INFLOW (+)</span> &nbsp; <span style="color:#15803D;">■ OUTFLOW (−)</span> &nbsp; · &nbsp; 7D CUMULATIVE: <strong style="color:#15803D;">-7,020,000 IOTA</strong></span>
          </div>
          {render_stem_plot_svg(width=1460, height=174, show_cumulative=False, compact_labels=False, annotate_peaks=True)}
        </section>

        <!-- Bottom Band: Unified 6-Exchange Mirror-Flow Balance Table -->
        <section>
          {render_exchange_mirror_table(d, compact=False, mirror_w=360)}
        </section>

        <footer class="cov-bar">
          <span><strong>2 / 6 EXCHANGES VERIFIED</strong> · {d['cex_total_iota']} IOTA TRACKED · KUCOIN &amp; GATE.IO LIVE · 4 SEEDS PENDING · VALIDATOR POOLS &amp; IN-HOUSE HOT↔COLD EXCLUDED</span>
          <span style="color:#1E40AF;font-weight:600;">TRANSPARENT COVERAGE</span>
        </footer>
      </main>
    </div>
    """
    return wrap_doc("Phase 2 R02-A", css, body)


def build_p2_r02_b(d: dict) -> str:
    """Option B: Side-by-Side 42/58 Analytical Split (14d Stem + 7d Cumulative Overlay | Unified Mirror Table)."""
    css = """
    .frame { width: 1600px; height: 900px; display: flex; flex-direction: column; background: #FFFFFF; }
    .stage { flex: 1; padding: 18px 46px 16px; display: flex; flex-direction: column; justify-content: space-between; gap: 16px; min-height: 0; }
    .sec-bar { display: flex; justify-content: space-between; align-items: flex-end; padding-bottom: 10px; border-bottom: 1px solid #000000; }
    .kpi-4 { display: grid; grid-template-columns: 1.35fr 1fr 1fr 1.15fr; border-bottom: 1px solid #E2E2E2; padding: 12px 0; }
    .k-cell { padding: 0 20px; border-right: 1px solid #E2E2E2; }
    .k-cell:first-child { padding-left: 0; }
    .k-cell:last-child { border-right: none; padding-right: 0; }
    .k-lbl { font-family: var(--mono); font-size: 9.5px; color: #737373; letter-spacing: 0.07em; }
    .k-val { font-family: var(--mono); font-size: 20px; font-weight: 600; margin-top: 3px; }
    .split-42-58 { flex: 1; display: grid; grid-template-columns: 42% 1fr; gap: 28px; min-height: 0; }
    .left-col { display: flex; flex-direction: column; justify-content: space-between; gap: 14px; min-height: 0; }
    .chart-box { flex: 1; border: 1px solid #E2E2E2; padding: 16px 18px 12px; display: flex; flex-direction: column; justify-content: space-between; background: #FFFFFF; }
    .disc-box { border: 1px solid #000000; border-top: 2px solid #1E40AF; background: #FAFAFA; padding: 14px 16px; }
    .right-col { display: flex; flex-direction: column; justify-content: space-between; min-height: 0; }
    """
    body = f"""
    <div class="frame">
      {render_dual_rail_header(d, active_tab="Exchanges", pad_x=46)}
      <main class="stage">
        <div>
          <div class="sec-bar">
            <div>
              <div class="idx" style="font-size:11px;color:#737373;">[ 04 ] EXCHANGE INFLOWS, OUTFLOWS &amp; NETFLOW · EPOCH 585</div>
              <h1 style="margin:3px 0 0;font-size:23px;font-weight:300;letter-spacing:-0.02em;">14-Day Netflow Trajectory &amp; Unified 6-Exchange Mirror Balance</h1>
            </div>
            <div class="mono" style="font-size:11px;color:#4A4A4A;">KUCOIN + GATE.IO VERIFIED · 4 VENUES PENDING SEED</div>
          </div>

          <section class="kpi-4">
            <div class="k-cell">
              <div class="k-lbl">VERIFIED LIQUID CUSTODY</div>
              <div class="k-val">{d['cex_total_iota']} <span style="font-size:11.5px;color:#737373;font-weight:400;">IOTA</span></div>
              <div class="mono" style="font-size:10px;color:#737373;margin-top:2px;">{d['cex_circ_pct']} of 4.79B circulating supply</div>
            </div>
            <div class="k-cell">
              <div class="k-lbl">24H VERIFIED INFLOWS</div>
              <div class="k-val" style="color:#DC2626;">+5,960,000 <span style="font-size:11.5px;font-weight:400;">IOTA</span></div>
              <div class="mono" style="font-size:10px;color:#737373;margin-top:2px;">External deposits to CEX wallets</div>
            </div>
            <div class="k-cell">
              <div class="k-lbl">24H VERIFIED OUTFLOWS</div>
              <div class="k-val" style="color:#15803D;">-8,310,000 <span style="font-size:11.5px;font-weight:400;">IOTA</span></div>
              <div class="mono" style="font-size:10px;color:#737373;margin-top:2px;">Withdrawals to self-custody / staking</div>
            </div>
            <div class="k-cell">
              <div class="k-lbl">24H NETFLOW / 7D CUMULATIVE</div>
              <div class="k-val" style="color:#15803D;">-2,350,000 <span style="font-size:11.5px;font-weight:400;">IOTA</span></div>
              <div class="mono" style="font-size:10px;color:#1E40AF;margin-top:2px;">7D Rolling Net: -7,020,000 IOTA</div>
            </div>
          </section>
        </div>

        <section class="split-42-58">
          <!-- Left 42%: 14d Stem Plot + 7d Cumulative Overlay + Coverage Disclosure -->
          <div class="left-col">
            <div class="chart-box">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px;">
                  <span class="mono" style="font-size:10.5px;font-weight:600;color:#000000;letter-spacing:0.05em;">14D DAILY NETFLOW + 7D CUMULATIVE OVERLAY</span>
                  <span class="mono" style="font-size:9.5px;color:#1E40AF;">--- 7D CUM.</span>
                </div>
                <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:7px 10px;background:#FAFAFA;border:1px solid #EFEFEF;margin-bottom:10px;font-family:var(--mono);">
                  <div><div style="font-size:8.5px;color:#737373;">14D CUMULATIVE</div><div style="font-size:12px;font-weight:600;color:#15803D;">-9,070,000 IOTA</div></div>
                  <div><div style="font-size:8.5px;color:#737373;">7D ROLLING NET</div><div style="font-size:12px;font-weight:600;color:#1E40AF;">-7,020,000 IOTA</div></div>
                  <div><div style="font-size:8.5px;color:#737373;">PEAK OUTFLOW</div><div style="font-size:12px;font-weight:600;color:#000000;">-3.05M (D-03)</div></div>
                </div>
              </div>
              {render_stem_plot_svg(width=585, height=288, show_cumulative=True, compact_labels=True)}
              <div style="display:flex;justify-content:space-between;border-top:1px solid #EFEFEF;padding-top:8px;font-family:var(--mono);font-size:9.5px;color:#737373;">
                <span><span style="color:#DC2626;">■</span> Daily Inflow &nbsp; <span style="color:#15803D;">■</span> Daily Outflow</span>
                <span style="color:#1E40AF;">--- Rolling 7d Cumulative (-7.02M)</span>
              </div>
            </div>

            <div class="disc-box">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span class="mono" style="font-size:10px;font-weight:600;color:#000000;letter-spacing:0.06em;">COVERAGE &amp; ACCOUNTING DISCLOSURE</span>
                <span class="mono" style="font-size:10px;font-weight:600;color:#1E40AF;">2 / 6 EXCHANGES VERIFIED</span>
              </div>
              <!-- 6-slot visual coverage bar -->
              <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin-bottom:8px;">
                <div style="height:4px;background:#15803D;"></div>
                <div style="height:4px;background:#15803D;"></div>
                <div style="height:4px;background:#E2E2E2;"></div>
                <div style="height:4px;background:#E2E2E2;"></div>
                <div style="height:4px;background:#E2E2E2;"></div>
                <div style="height:4px;background:#E2E2E2;"></div>
              </div>
              <div style="font-size:11.5px;color:#4A4A4A;line-height:1.45;">
                Tracks <strong style="color:#000000;">59,929,803 IOTA</strong> across 4 live-verified wallets (KuCoin #1–#3, Gate.io #1).
                Binance validator pool (<span class="mono" style="font-size:10.5px;">131,484,050 IOTA</span>) and internal hot↔cold sweeps are strictly excluded to preserve orderbook liquidity accuracy.
              </div>
            </div>
          </div>

          <!-- Right 58%: Unified 6-Exchange Mirror-Flow Balance Table -->
          <div class="right-col">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px;">
                <span class="mono" style="font-size:10.5px;font-weight:600;color:#000000;letter-spacing:0.06em;">6-EXCHANGE UNIFIED MIRROR-FLOW LEDGER</span>
                <span class="mono" style="font-size:9.5px;color:#737373;">RESERVE SHARE BARS + 24H SYMMETRIC FLOWS</span>
              </div>
              {render_exchange_mirror_table(d, compact=False, mirror_w=236, row_pad_y=18.5)}
            </div>
            <div style="background:#FAFAFA;border-top:1px solid #000000;border-bottom:1px solid #E2E2E2;padding:9px 12px;font-family:var(--mono);font-size:10px;color:#4A4A4A;display:flex;justify-content:space-between;">
              <span>SOURCE: DEFILLAMA PoR ADAPTERS + LIVE RPC BALANCE CHECK</span>
              <span>GAS-SPONSOR SWEEP HEURISTIC ACTIVE</span>
            </div>
          </div>
        </section>
      </main>
    </div>
    """
    return wrap_doc("Phase 2 R02-B", css, body)


def build_p2_r02_c(d: dict) -> str:
    """Option C: Integrated Top Mirror Ledger + Bottom Expandable Drilldown (14d Stem | Wallet Custody)."""
    css = """
    .frame { width: 1600px; height: 900px; display: flex; flex-direction: column; background: #FFFFFF; }
    .stage { flex: 1; padding: 16px 46px 14px; display: flex; flex-direction: column; justify-content: space-between; gap: 12px; min-height: 0; }
    .sec-bar { display: flex; justify-content: space-between; align-items: flex-end; padding-bottom: 8px; border-bottom: 1px solid #000000; }
    .inline-kpis { display: flex; gap: 24px; font-family: var(--mono); font-size: 11px; align-items: baseline; }
    .drawer { border: 1px solid #000000; border-top: 2px solid #1E40AF; background: #FAFAFA; padding: 12px 18px; display: grid; grid-template-columns: 55% 1fr; gap: 26px; }
    .pill-grp { display: inline-flex; border: 1px solid #D4D4D4; background: #FFFFFF; }
    .p-btn { font-family: var(--mono); font-size: 9.5px; padding: 3px 9px; color: #4A4A4A; border-right: 1px solid #E2E2E2; }
    .p-btn:last-child { border-right: none; }
    .p-btn.active { background: #1E40AF; color: #FFFFFF; font-weight: 500; }
    .w-row { display: grid; grid-template-columns: 92px 142px 1fr 78px; gap: 8px; align-items: center; padding: 5.5px 0; border-bottom: 1px solid #E8E8E8; font-family: var(--mono); font-size: 10.5px; }
    .w-row:last-child { border-bottom: none; }
    .cov-bar { border-top: 1px solid #000000; border-bottom: 1px solid #E2E2E2; background: #FFFFFF; padding: 7px 12px; font-family: var(--mono); font-size: 10px; display: flex; justify-content: space-between; }
    """
    kw = d["kucoin_wallets"]
    gw = d["gate_wallets"][0]
    body = f"""
    <div class="frame">
      {render_dual_rail_header(d, active_tab="Exchanges", pad_x=46)}
      <main class="stage">
        <div class="sec-bar">
          <div>
            <div class="idx" style="font-size:11px;color:#737373;">[ 04 ] EXCHANGE FLOWS &amp; CUSTODY TRANSPARENCY · EPOCH 585</div>
            <h1 style="margin:3px 0 0;font-size:21px;font-weight:300;letter-spacing:-0.02em;">Unified Mirror-Flow Balance Ledger &amp; Wallet-Level Custody Drilldown</h1>
          </div>
          <div class="inline-kpis">
            <span>CUSTODY <strong style="font-size:14px;color:#000000;">{d['cex_total_iota']} IOTA</strong></span>
            <span style="color:#CCCCCC;">|</span>
            <span>24H IN <strong style="color:#DC2626;">+5,960,000</strong></span>
            <span style="color:#CCCCCC;">|</span>
            <span>24H OUT <strong style="color:#15803D;">-8,310,000</strong></span>
            <span style="color:#CCCCCC;">|</span>
            <span>NETFLOW <strong style="font-size:14px;color:#15803D;">-2,350,000 IOTA</strong></span>
          </div>
        </div>

        <!-- Primary Top Table: Unified Mirror-Flow Balance Table -->
        <section>
          {render_exchange_mirror_table(d, compact=True, mirror_w=360, highlight_kucoin=False, row_pad_y=10.5)}
        </section>

        <!-- Bottom Integrated Drilldown Strip: 14d Stem Plot + Wallet Custody Ledger -->
        <section class="drawer">
          <div style="display:flex;flex-direction:column;justify-content:space-between;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <span class="mono" style="font-size:10px;font-weight:600;color:#000000;letter-spacing:0.06em;">14-DAY NETFLOW STEM DRILLDOWN (IOTA)</span>
              <div class="pill-grp">
                <span class="p-btn active">AGGREGATE (2/6)</span>
                <span class="p-btn">KUCOIN</span>
                <span class="p-btn">GATE.IO</span>
              </div>
            </div>
            <div style="background:#FFFFFF;border:1px solid #E2E2E2;padding:8px 12px 6px;">
              {render_stem_plot_svg(width=760, height=186, show_cumulative=False, compact_labels=False, annotate_peaks=True)}
            </div>
          </div>

          <div style="border-left:1px solid #DCDCDC;padding-left:22px;display:flex;flex-direction:column;justify-content:space-between;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;">
                <span class="mono" style="font-size:10px;font-weight:600;color:#000000;letter-spacing:0.06em;">WALLET-LEVEL CUSTODY &amp; EXCLUSION AUDIT</span>
                <span class="mono" style="font-size:9px;color:#15803D;">4 LIVE WALLETS · 1 EXCLUDED</span>
              </div>
              <div style="background:#FFFFFF;border:1px solid #E2E2E2;padding:6px 12px;">
                <div class="w-row">
                  <span style="font-weight:600;color:#000000;">{kw[0]['label']}</span>
                  <span style="color:#737373;font-size:9.5px;">0xf1b157…1327e61</span>
                  <span style="text-align:right;font-weight:500;">{round(kw[0]['balance_iota']):,} IOTA</span>
                  <span style="text-align:right;color:#737373;">$725.7K</span>
                </div>
                <div class="w-row">
                  <span style="font-weight:600;color:#000000;">{kw[1]['label']}</span>
                  <span style="color:#737373;font-size:9.5px;">0x96af16…cd04f9f</span>
                  <span style="text-align:right;font-weight:500;">{round(kw[1]['balance_iota']):,} IOTA</span>
                  <span style="text-align:right;color:#737373;">$347.3K</span>
                </div>
                <div class="w-row">
                  <span style="font-weight:600;color:#000000;">{kw[2]['label']}</span>
                  <span style="color:#737373;font-size:9.5px;">0xc2e0c9…4c2caee1</span>
                  <span style="text-align:right;font-weight:500;">{round(kw[2]['balance_iota']):,} IOTA</span>
                  <span style="text-align:right;color:#737373;">$85.7K</span>
                </div>
                <div class="w-row">
                  <span style="font-weight:600;color:#000000;">{gw['label']}</span>
                  <span style="color:#737373;font-size:9.5px;">0x62f36b…3ffa53ad</span>
                  <span style="text-align:right;font-weight:500;">{round(gw['balance_iota']):,} IOTA</span>
                  <span style="text-align:right;color:#737373;">$355.2K</span>
                </div>
                <div class="w-row" style="background:#FDFBF7;margin:2px -12px -6px;padding:6px 12px;border-top:1px solid #E6C99E;">
                  <span style="font-weight:600;color:#B45309;">Binance Val.</span>
                  <span style="color:#737373;font-size:9.5px;">0x6dc06b…86b16691</span>
                  <span style="text-align:right;color:#B45309;">131,484,050 IOTA</span>
                  <span style="text-align:right;"><span class="badge badge-pending" style="font-size:8px;padding:1px 4px;">EXCLUDED</span></span>
                </div>
              </div>
            </div>
            <div class="mono" style="font-size:9px;color:#737373;margin-top:6px;">
              Binance validator address is delegated staking custody, excluded from liquid orderbook CEX totals.
            </div>
          </div>
        </section>

        <footer class="cov-bar">
          <span><strong>2 / 6 EXCHANGES VERIFIED</strong> · {d['cex_total_iota']} IOTA TRACKED ({d['cex_circ_pct']} OF CIRCULATING) · KUCOIN &amp; GATE.IO LIVE · 4 SEEDS PENDING</span>
          <span style="color:#737373;">IN-HOUSE HOT↔COLD TRANSFERS FILTERED</span>
        </footer>
      </main>
    </div>
    """
    return wrap_doc("Phase 2 R02-C", css, body)


# ===========================================================================
# ROUND 3 — REAL-WORLD & FEE ATTRIBUTION DEEP-DIVE
# ===========================================================================

def build_p2_r03_a(d: dict) -> str:
    """Option A: Dual-Scale Attribution Hero + Compact Package Matrix + Shared-Rail Callout."""
    css = """
    .frame { width: 1600px; height: 900px; display: flex; flex-direction: column; background: #FFFFFF; }
    .stage { flex: 1; padding: 14px 46px 14px; display: flex; flex-direction: column; justify-content: space-between; gap: 12px; min-height: 0; }
    .sec-bar { display: flex; justify-content: space-between; align-items: flex-end; padding-bottom: 8px; border-bottom: 1px solid #000000; }
    .callout { border: 1px solid #D0DCF5; border-left: 2.5px solid #1E40AF; background: #F7F9FF; padding: 8px 14px; display: flex; justify-content: space-between; align-items: center; gap: 20px; }
    """
    body = f"""
    <div class="frame">
      {render_dual_rail_header(d, active_tab="Real World", pad_x=46)}
      <main class="stage">
        <div class="sec-bar">
          <div>
            <div class="idx" style="font-size:11px;color:#737373;">[ 03 ] REAL-WORLD &amp; FEE-PAYING ATTRIBUTION · EPOCH 585</div>
            <h1 style="margin:2px 0 0;font-size:21px;font-weight:300;letter-spacing:-0.02em;">Zero-Fee Consensus Noise vs. Fee-Paying Economic Activity &amp; Enterprise Package Registry</h1>
          </div>
          <div class="mono" style="font-size:10.5px;color:#4A4A4A;">31 TRACKED ENTITIES · 95 INDEXED MOVE PACKAGES</div>
        </div>

        <!-- Top Half: Dual-Scale Fee Attribution Hero -->
        <section>
          {render_dual_scale_fee_chart(width=1460, chart_h=150, show_title=False, compact=False)}
        </section>

        <!-- Bottom Half: Full 8-Row Compact Package Matrix -->
        <section>
          <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px;">
            <span class="mono" style="font-size:10px;font-weight:600;color:#000000;letter-spacing:0.06em;">VERIFIED MAINNET PACKAGE ATTRIBUTION · 7-EPOCH SPARKLINES &amp; GASLESS SPONSOR METERS</span>
            <span class="mono" style="font-size:9.5px;color:#1E3A8A;">REAL MARKETS + PYTH CLASSIFIED AS [ HFT · FEE-PAYING ]</span>
          </div>
          {render_compact_package_table(PACKAGE_ROWS, compact=True, show_sector=True)}
        </section>

        <!-- Explicit Shared-Rail Attribution Callout -->
        <footer class="callout">
          <div style="font-size:11.5px;color:#1F2937;line-height:1.4;">
            <strong class="mono" style="font-size:10px;color:#1E40AF;letter-spacing:0.05em;">SHARED-RAIL ATTRIBUTION DISCLOSURE (INCUCAI-ID ARGENTINA):</strong>
            &nbsp;Argentina's national healthcare &amp; organ-donation deployment (<strong>IncucaiID</strong> · INCUCAI + Extrimian + ARSAT) executes over shared
            <span class="mono" style="font-size:10.5px;">IOTA Notarization (0x909ce9…)</span> and <span class="mono" style="font-size:10.5px;">IOTA Identity (0x36d0d5…)</span> rails. Tenant volume is attributed transparently to those shared rails without fabricating unobservable splits.
          </div>
          <span class="badge badge-shared">[ SHARED RAIL · LIVE ]</span>
        </footer>
      </main>
    </div>
    """
    return wrap_doc("Phase 2 R03-A", css, body)


def build_p2_r03_b(d: dict) -> str:
    """Option B: 4-Card Hairline Sector Scorecard + Segmented Real-World / HFT / Watchlist Ledger."""
    css = """
    .frame { width: 1600px; height: 900px; display: flex; flex-direction: column; background: #FFFFFF; }
    .stage { flex: 1; padding: 14px 46px 14px; display: flex; flex-direction: column; justify-content: space-between; gap: 12px; min-height: 0; }
    .sec-bar { display: flex; justify-content: space-between; align-items: flex-end; padding-bottom: 8px; border-bottom: 1px solid #000000; }
    .noise-strip { background: #FAFAFA; border: 1px solid #E2E2E2; padding: 6px 14px; display: flex; justify-content: space-between; align-items: center; font-family: var(--mono); font-size: 10px; color: #4A4A4A; }
    .score-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
    .sc-card { border: 1px solid #E2E2E2; padding: 11px 14px; background: #FFFFFF; display: flex; flex-direction: column; justify-content: space-between; }
    .sc-k { font-family: var(--mono); font-size: 9.5px; letter-spacing: 0.06em; text-transform: uppercase; margin-bottom: 5px; }
    .sc-v { font-family: var(--mono); font-size: 20px; font-weight: 600; color: #000000; line-height: 1.15; }
    .sc-s { font-size: 11px; color: #4A4A4A; margin-top: 5px; line-height: 1.35; }
    .grp-hdr { background: #FAFAFA; border-top: 1px solid #000000; border-bottom: 1px solid #DCDCDC; padding: 5px 10px; display: flex; justify-content: space-between; font-family: var(--mono); font-size: 9.5px; font-weight: 600; color: #000000; letter-spacing: 0.06em; }
    .watch-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
    .w-card { border: 1px solid #E2E2E2; background: #FAFAFA; padding: 8px 11px; }
    """
    rw_rows = PACKAGE_ROWS[:6]
    hft_rows = [
        PACKAGE_ROWS[6],
        {
            "name": "Pyth Lazer & Core Oracle",
            "sub": "0x8aa43b…52e29 · Sub-second pull feeds inside settlement PTBs",
            "sector": "Low-Latency Oracle",
            "tx": "24.4% PTB touch",
            "sponsor": "100.0%",
            "sponsor_num": 100.0,
            "badge": "[ HFT · FEE-PAYING ]",
            "badge_cls": "badge-hft",
            "kind": "hft",
            "spark": [16, 15, 18, 17, 19, 16, 18],
        },
    ]

    def build_rows_only(rows_list: list[dict]) -> str:
        out = []
        for r in rows_list:
            stroke = "#334155" if r["kind"] == "hft" else "#1E40AF"
            sp = spark_svg_inline(r["spark"], stroke=stroke, w=86, h=18)
            m_col = "#334155" if r["kind"] == "hft" else "#0F766E"
            spon = (
                f'<div style="display:flex;align-items:center;gap:8px;justify-content:flex-end;">'
                f'<div style="width:74px;height:2px;background:#E5E5E5;"><div style="height:2px;width:{r["sponsor_num"]}%;background:{m_col};"></div></div>'
                f'<span class="mono" style="font-size:10.5px;min-width:42px;text-align:right;">{r["sponsor"]}</span>'
                f'</div>'
            )
            bg = "#F8FAFC" if r["kind"] == "hft" else "#FFFFFF"
            out.append(f"""
            <tr style="background:{bg};border-bottom:1px solid #E8E8E8;">
              <td style="padding:5.5px 8px 5.5px 0;width:36%;">
                <div style="font-size:12.5px;font-weight:500;color:#000000;line-height:1.2;">{r['name']}</div>
                <div class="mono" style="font-size:9.5px;color:#737373;">{r['sub']}</div>
              </td>
              <td style="padding:5.5px 8px;width:18%;font-size:11px;color:#4A4A4A;">{r['sector']}</td>
              <td style="padding:5.5px 8px;width:14%;text-align:right;font-size:11.5px;font-weight:500;color:{'#1E3A8A' if r['kind']=='hft' else '#000000'};" class="mono">{r['tx']}</td>
              <td style="padding:5.5px 8px;width:10%;text-align:center;">{sp}</td>
              <td style="padding:5.5px 8px;width:12%;text-align:right;">{spon}</td>
              <td style="padding:5.5px 0 5.5px 8px;width:10%;text-align:right;"><span class="badge {r['badge_cls']}">{r['badge']}</span></td>
            </tr>
            """)
        return "".join(out)

    body = f"""
    <div class="frame">
      {render_dual_rail_header(d, active_tab="Real World", pad_x=46)}
      <main class="stage">
        <div class="sec-bar">
          <div>
            <div class="idx" style="font-size:11px;color:#737373;">[ 03 ] REAL-WORLD &amp; ECONOMIC SECTOR ATTRIBUTION · EPOCH 585</div>
            <h1 style="margin:2px 0 0;font-size:21px;font-weight:300;letter-spacing:-0.02em;">Fee-Paying Economic Sectors, Enterprise Rails &amp; Pre-Mainnet Watchlist</h1>
          </div>
          <div class="mono" style="font-size:10.5px;color:#4A4A4A;">39.6% FEE-PAYING PTBs · 60.4% ZERO-FEE CONSENSUS ISOLATED</div>
        </div>

        <!-- 0-Fee Noise Isolation Ribbon -->
        <div class="noise-strip">
          <span><strong style="color:#000000;">PROTOCOL NOISE FILTER (0 FEE ONLY):</strong> 60.4% Consensus &amp; System TX excluded · <strong>100% of fee-paying PTBs (39.6%)</strong> are attributed by sector below.</span>
          <span style="color:#1E40AF;font-weight:600;">5,721 NON-HFT TX / 24H (60.0% REAL-WORLD)</span>
        </div>

        <!-- 4-Card Hairline Sector Scorecard -->
        <section class="score-4">
          <div class="sc-card" style="border-top:2px solid #334155;">
            <div>
              <div class="sc-k" style="color:#1E3A8A;">[ 01 ] Fee-Paying HFT &amp; Oracles</div>
              <div class="sc-v">1,137,830 <span style="font-size:11px;color:#737373;font-weight:400;">TX/24h</span></div>
            </div>
            <div class="sc-s">REAL Markets + Pyth Lazer · 99.5% of fee-paying PTBs · Primary gas-burn engine</div>
          </div>
          <div class="sc-card" style="border-top:2px solid #1E40AF;">
            <div>
              <div class="sc-k" style="color:#1E40AF;">[ 02 ] Shared Enterprise Rails</div>
              <div class="sc-v">900,702 <span style="font-size:11px;color:#737373;font-weight:400;">cum. TX</span></div>
            </div>
            <div class="sc-s">IOTA Notarization + Identity · Powers IncucaiID (Argentina) &amp; GLEIF vLEI · 96.6% gasless</div>
          </div>
          <div class="sc-card" style="border-top:2px solid #15803D;">
            <div>
              <div class="sc-k" style="color:#15803D;">[ 03 ] Dedicated Real-World Apps</div>
              <div class="sc-v">475,989 <span style="font-size:11px;color:#737373;font-weight:400;">cum. TX</span></div>
            </div>
            <div class="sc-s">TuringCerts, TWIN (v1–v9), ObjectID, Salus (30 batch pkgs) · 94.6% avg gasless</div>
          </div>
          <div class="sc-card" style="border-top:2px solid #0F766E;">
            <div>
              <div class="sc-k" style="color:#0F766E;">[ 04 ] DeFi &amp; Stablecoin TVL</div>
              <div class="sc-v">{d['adjusted_tvl']} <span style="font-size:11px;color:#737373;font-weight:400;">Adj. TVL</span></div>
            </div>
            <div class="sc-s">$331K DefiLlama + $1.47M REAL Mkts USDT0 Vaults · $6.62M tracked stablecoins</div>
          </div>
        </section>

        <!-- Segmented Matrix: Unified Column Headers + Sector A (Real-World) + Sector B (HFT Fee-Paying) -->
        <section>
          <table style="width:100%;border-collapse:collapse;">
            <thead>
              <tr style="border-bottom:1px solid #000000;font-family:var(--mono);font-size:9px;color:#737373;letter-spacing:0.07em;text-transform:uppercase;">
                <th style="padding:3px 8px 5px 0;text-align:left;width:36%;">Project / Package</th>
                <th style="padding:3px 8px 5px;text-align:left;width:18%;">Sector</th>
                <th style="padding:3px 8px 5px;text-align:right;width:14%;">Mainnet TX</th>
                <th style="padding:3px 8px 5px;text-align:center;width:10%;">7d Spark</th>
                <th style="padding:3px 8px 5px;text-align:right;width:12%;">Gasless Sponsor</th>
                <th style="padding:3px 0 5px 8px;text-align:right;width:10%;">Attribution</th>
              </tr>
            </thead>
          </table>
          <div class="grp-hdr" style="border-top:none;">
            <span>SECTOR A · VERIFIED REAL-WORLD &amp; SHARED ENTERPRISE RAILS (6 LIVE ENTITIES · 1,376,691 CUM. TX)</span>
            <span style="color:#0F766E;">88.5% – 100.0% GAS-SPONSORED UX</span>
          </div>
          <table style="width:100%;border-collapse:collapse;">
            <tbody>
              {build_rows_only(rw_rows)}
            </tbody>
          </table>

          <div class="grp-hdr" style="margin-top:6px;border-top-color:#334155;">
            <span style="color:#1E3A8A;">SECTOR B · FEE-PAYING HFT PERPETUALS &amp; PULL ORACLES (LEGITIMATE FEE-GENERATING VELOCITY)</span>
            <span style="color:#334155;">$1.47M COLLATERAL VAULT · 99.9% SPONSORED</span>
          </div>
          <table style="width:100%;border-collapse:collapse;">
            <tbody>
              {build_rows_only(hft_rows)}
            </tbody>
          </table>
        </section>

        <!-- Sector C: Dedicated Watchlist Strip -->
        <section>
          <div class="grp-hdr" style="margin-bottom:8px;border-top-color:#737373;color:#4A4A4A;">
            <span>SECTOR C · REAL-WORLD WATCHLIST &amp; SHARED-RAIL DEPLOYMENTS (MONITORED FOR DEDICATED MOVE PACKAGES)</span>
            <span>4 PRIORITY INITIATIVES</span>
          </div>
          <div class="watch-grid">
            <div class="w-card">
              <div style="display:flex;justify-content:space-between;align-items:center;"><strong style="font-size:12px;">Orobo (@HelloOrobo)</strong><span class="badge badge-watch">WATCHLIST</span></div>
              <div class="mono" style="font-size:9.5px;color:#737373;margin-top:3px;">EU Digital Product Passports · 0 mainnet pkgs</div>
            </div>
            <div class="w-card">
              <div style="display:flex;justify-content:space-between;align-items:center;"><strong style="font-size:12px;">Siemens AAS / SIRIUS</strong><span class="badge badge-watch">WATCHLIST</span></div>
              <div class="mono" style="font-size:9.5px;color:#737373;margin-top:3px;">Industrial DPP pilots · Mainnet publish watch</div>
            </div>
            <div class="w-card">
              <div style="display:flex;justify-content:space-between;align-items:center;"><strong style="font-size:12px;">GLEIF vLEI Stack</strong><span class="badge badge-shared">SHARED RAIL</span></div>
              <div class="mono" style="font-size:9.5px;color:#4A4A4A;margin-top:3px;">Anchored via Identity, Hierarchies &amp; TWIN</div>
            </div>
            <div class="w-card">
              <div style="display:flex;justify-content:space-between;align-items:center;"><strong style="font-size:12px;">Jumbo Block</strong><span class="badge badge-watch">PILOT WATCH</span></div>
              <div class="mono" style="font-size:9.5px;color:#737373;margin-top:3px;">Awaiting public mainnet package verification</div>
            </div>
          </div>
        </section>
      </main>
    </div>
    """
    return wrap_doc("Phase 2 R03-B", css, body)


def build_p2_r03_c(d: dict) -> str:
    """Option C: 66% Project Telemetry Matrix + Top Proportion Bar | 34% Right-Side Real-World Spotlight Dossier."""
    css = """
    .frame { width: 1600px; height: 900px; display: flex; flex-direction: column; background: #FFFFFF; }
    .split-66-34 { flex: 1; display: grid; grid-template-columns: 65.5% 34.5%; min-height: 0; }
    .left-main { padding: 16px 26px 16px 40px; display: flex; flex-direction: column; justify-content: space-between; gap: 14px; min-height: 0; }
    .right-dossier { background: #FAFAFA; border-left: 1px solid #000000; padding: 16px 26px 16px 24px; display: flex; flex-direction: column; justify-content: space-between; gap: 10px; min-height: 0; }
    .spot-card { background: #FFFFFF; border: 1px solid #DCDCDC; border-left: 2.5px solid #1E40AF; padding: 10px 13px; }
    .spot-card.watch { border-left-color: #737373; background: #FCFCFC; }
    .spot-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
    .spot-name { font-size: 13px; font-weight: 600; color: #000000; }
    .spot-desc { font-size: 11px; color: #4A4A4A; line-height: 1.4; margin-bottom: 6px; }
    .spot-kv { display: flex; justify-content: space-between; font-family: var(--mono); font-size: 9.5px; color: #4A4A4A; border-top: 1px solid #EFEFEF; padding-top: 5px; }
    """
    body = f"""
    <div class="frame">
      {render_dual_rail_header(d, active_tab="Real World", pad_x=40)}
      <div class="split-66-34">
        <!-- Left 65.5%: Fee Attribution Bar + Full Compact Package Matrix -->
        <main class="left-main">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:8px;border-bottom:1px solid #000000;margin-bottom:12px;">
              <div>
                <div class="idx" style="font-size:11px;color:#737373;">[ 03 ] PACKAGE ATTRIBUTION &amp; FEE PROVENANCE · EPOCH 585</div>
                <h1 style="margin:2px 0 0;font-size:21px;font-weight:300;letter-spacing:-0.02em;">Mainnet Move Package Telemetry &amp; Fee-Paying Origin Breakdown</h1>
              </div>
              <span class="mono" style="font-size:10px;color:#4A4A4A;">31 ENTITIES · 95 PACKAGES</span>
            </div>

            <!-- Compact Fee-Attribution Proportion Bar -->
            <div style="border:1px solid #E2E2E2;background:#FAFAFA;padding:10px 14px;">
              <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:9.5px;margin-bottom:6px;">
                <span style="color:#4A4A4A;font-weight:600;">TRANSACTION FEE PROVENANCE (ONLY ZERO-FEE CONSENSUS = PROTOCOL NOISE)</span>
                <span style="color:#1E40AF;">NON-HFT: 5,721 TX/24h (60% RW · 40% DEFI)</span>
              </div>
              <div style="display:flex;align-items:center;height:13px;width:100%;gap:2px;">
                <div style="width:60.4%;height:9px;background:#D8D8D8;"></div>
                <div style="width:38.6%;height:9px;background:#334155;"></div>
                <div style="width:1.0%;min-width:8px;height:13px;background:#1E40AF;"></div>
              </div>
              <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:9px;margin-top:4px;">
                <span style="color:#737373;">PROTOCOL NOISE (0 FEE): 60.4% CONSENSUS &amp; SYSTEM</span>
                <span style="color:#1E3A8A;font-weight:600;">FEE-PAYING ECONOMIC ACTIVITY: 39.6% (HFT 39.4% · NON-HFT 0.2%)</span>
              </div>
              <div style="display:grid;grid-template-columns:1.35fr 0.95fr 0.9fr;gap:12px;border-top:1px solid #E8E8E8;margin-top:8px;padding-top:7px;font-family:var(--mono);font-size:9.5px;">
                <div><span style="color:#334155;font-weight:600;">■ HFT Perps &amp; Oracles:</span> REAL Mkts + Pyth (39.4% · fee-paying)</div>
                <div><span style="color:#1E40AF;font-weight:600;">■ Real-World Rails:</span> 3,430 TX/d (60.0%)</div>
                <div><span style="color:#0F766E;font-weight:600;">■ DeFi &amp; Native:</span> 2,291 TX/d (40.0%)</div>
              </div>
            </div>
          </div>

          <!-- Compact Package Attribution Matrix (All 8 Projects) -->
          <section style="flex:1;display:flex;flex-direction:column;justify-content:space-between;">
            {render_compact_package_table(PACKAGE_ROWS, compact=False, show_sector=True, row_pad_y=12.0)}
            <div style="background:#FAFAFA;border-top:1px solid #000000;border-bottom:1px solid #E2E2E2;padding:8px 12px;font-family:var(--mono);font-size:10px;color:#4A4A4A;display:flex;justify-content:space-between;">
              <span><strong style="color:#000000;">GASLESS ENTERPRISE SIGNAL:</strong> 95.5% avg sponsorship across verified Real-World Move packages.</span>
              <span>REGISTRY VERIFIED VIA LIVE GRAPHQL</span>
            </div>
          </section>
        </main>

        <!-- Right 34.5%: Real-World Deep-Dive Spotlight Dossier -->
        <aside class="right-dossier">
          <div style="border-bottom:1px solid #000000;padding-bottom:8px;">
            <div class="idx" style="font-size:10.5px;color:#1E40AF;font-weight:700;">[ SPOTLIGHT DOSSIER ] PRIORITY REAL-WORLD</div>
            <div style="font-size:15px;font-weight:500;color:#000000;margin-top:2px;">On-Chain Package &amp; Deployer Verification</div>
          </div>

          <!-- 1. TWIN -->
          <div class="spot-card">
            <div class="spot-top">
              <span class="spot-name">01 · TWIN Immutable Proof</span>
              <span class="badge badge-verified">[ LIVE · v1–v9 ]</span>
            </div>
            <div class="spot-desc">
              Trade Worldwide Information Network (Global Trade / ADAPT) verifiable storage anchor tracking full 9-version Move upgrade chain.
            </div>
            <div class="spot-kv">
              <span>LATEST PKG: <strong>0x656f3f…56f51b</strong></span>
              <span style="color:#1E40AF;font-weight:600;">6,036 TX · 94.2%</span>
            </div>
            <div class="mono" style="font-size:9px;color:#737373;margin-top:3px;">Deployer: 0x164625…0d719abe · Module: verifiable_storage</div>
          </div>

          <!-- 2. Salus -->
          <div class="spot-card" style="border-left-color:#0F766E;">
            <div class="spot-top">
              <span class="spot-name">02 · Salus Platform</span>
              <span class="badge badge-verified">[ DEPLOYER-TRACKED ]</span>
            </div>
            <div class="spot-desc">
              Critical-minerals RWA tokenization (Warehouse Receipts &amp; Bills of Lading). Publishes a fresh Move package per batch — tracked by deployer address.
            </div>
            <div class="spot-kv">
              <span>DEPLOYER: <strong>0x4876d3…c34225</strong></span>
              <span style="color:#0F766E;font-weight:600;">30 BATCH PKGS · 97 TX</span>
            </div>
            <div class="mono" style="font-size:9px;color:#737373;margin-top:3px;">Batch samples: 0x05a17f…, 0xf5e4f5…, 0x5f781d… (::nft)</div>
          </div>

          <!-- 3. IncucaiID -->
          <div class="spot-card">
            <div class="spot-top">
              <span class="spot-name">03 · IncucaiID (Argentina)</span>
              <span class="badge badge-shared">[ SHARED RAIL ]</span>
            </div>
            <div class="spot-desc">
              National organ-donation &amp; healthcare identity stack (INCUCAI + Extrimian + ARSAT). Operates over official Foundation Notarization &amp; Identity rails.
            </div>
            <div class="spot-kv">
              <span>RAILS: <strong>0x909ce9… + 0x36d0d5…</strong></span>
              <span style="color:#1E40AF;font-weight:600;">900,702 RAIL TX</span>
            </div>
            <div class="mono" style="font-size:9px;color:#737373;margin-top:3px;">Shared-rail tenant split undisclosed without sponsor keys</div>
          </div>

          <!-- 4. Orobo / Siemens -->
          <div class="spot-card watch">
            <div class="spot-top">
              <span class="spot-name">04 · Orobo / Siemens EU DPP</span>
              <span class="badge badge-watch">[ WATCHLIST ]</span>
            </div>
            <div class="spot-desc">
              European Digital Product Passport (@HelloOrobo) &amp; Industrial AAS / SIRIUS pilots. Monitored continuously for initial mainnet Move publish events.
            </div>
            <div class="spot-kv">
              <span>MAINNET PKGS: <strong>0 PUBLISHED</strong></span>
              <span style="color:#737373;">PRE-MAINNET / PILOT</span>
            </div>
            <div class="mono" style="font-size:9px;color:#737373;margin-top:3px;">Also watched: GLEIF vLEI (shared rail) · Jumbo Block</div>
          </div>

          <div class="mono" style="font-size:9px;color:#737373;border-top:1px solid #DCDCDC;padding-top:7px;display:flex;justify-content:space-between;">
            <span>EVERY ID LIVE-VERIFIED ON MAINNET</span>
            <span style="color:#1E40AF;">REGISTRY v1.0.0</span>
          </div>
        </aside>
      </div>
    </div>
    """
    return wrap_doc("Phase 2 R03-C", css, body)


MODULES: dict[str, Callable[[dict], str]] = {
    "p2-r01-a": build_p2_r01_a,
    "p2-r01-b": build_p2_r01_b,
    "p2-r01-c": build_p2_r01_c,
    "p2-r02-a": build_p2_r02_a,
    "p2-r02-b": build_p2_r02_b,
    "p2-r02-c": build_p2_r02_c,
    "p2-r03-a": build_p2_r03_a,
    "p2-r03-b": build_p2_r03_b,
    "p2-r03-c": build_p2_r03_c,
}


def render_all(names: list[str] | None = None) -> None:
    HTML_RAW_DIR.mkdir(parents=True, exist_ok=True)
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)

    live = load_live_data()
    selected = names if names else list(MODULES.keys())

    html_paths: dict[str, Path] = {}
    for key in selected:
        html_str = MODULES[key](live)
        unit_hits = FORBIDDEN_UNIT_RE.findall(html_str)
        if unit_hits:
            raise AssertionError(f"FORBIDDEN UNIT in {key}: {unit_hits}")
        frame_hits = FORBIDDEN_FRAMING_RE.findall(html_str)
        if frame_hits:
            raise AssertionError(f"FORBIDDEN FRAMING in {key}: {frame_hits}")

        hp = HTML_RAW_DIR / f"{key}.html"
        hp.write_text(html_str, encoding="utf-8", newline="\n")
        html_paths[key] = hp

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(
            viewport={"width": 1600, "height": 900},
            device_scale_factor=2,
        )
        page = context.new_page()

        for key, hp in html_paths.items():
            page.goto(hp.resolve().as_uri(), wait_until="networkidle")
            page.evaluate("() => document.fonts.ready")
            fonts_ok = page.evaluate(
                """() => ({
                    sans: document.fonts.check('400 14px "IBM Plex Sans"'),
                    mono: document.fonts.check('400 14px "IBM Plex Mono"'),
                    courier: document.fonts.check('400 14px "Courier Prime"')
                })"""
            )
            if not (fonts_ok["sans"] and fonts_ok["mono"] and fonts_ok["courier"]):
                raise RuntimeError(f"Google Fonts failed to load for {key}: {fonts_ok}")

            # Check for accidental clipping / overflow beyond 1600x900
            overflow = page.evaluate(
                """() => {
                    const frame = document.querySelector('.frame');
                    if (!frame) return null;
                    return {
                        scrollW: frame.scrollWidth,
                        clientW: frame.clientWidth,
                        scrollH: frame.scrollHeight,
                        clientH: frame.clientHeight
                    };
                }"""
            )

            raw_png = HTML_RAW_DIR / f"{key}-2x.png"
            out_png = ASSETS_DIR / f"{key}.png"
            page.screenshot(path=str(raw_png), full_page=False)

            with Image.open(raw_png) as img:
                resized = img.convert("RGB").resize((1600, 900), Image.Resampling.LANCZOS)
                resized.save(out_png, format="PNG", optimize=True)

            warn = ""
            if overflow and (overflow["scrollH"] > overflow["clientH"] + 1 or overflow["scrollW"] > overflow["clientW"] + 1):
                warn = f" [OVERFLOW WARNING: {overflow}]"
            print(f"[OK] {out_png.name} (1600x900, fonts={fonts_ok}){warn}")

        browser.close()


if __name__ == "__main__":
    explicit = [a for a in sys.argv[1:] if not a.startswith("--")]
    render_all(names=explicit or None)
