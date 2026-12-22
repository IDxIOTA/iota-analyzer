#!/usr/bin/env python3
"""Render the 12 HTML/CSS+SVG Phase-1 Design Preference Arena modules for IOTA Analyzer.

Each module is rendered at 1600x900 with device_scale_factor=2 via Playwright Chromium,
verified for Google Fonts loading and zero forbidden IOTA unit prefixes, then downsampled
with Pillow Lanczos to exact 1600x900 PNGs inside ../assets/.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path
from typing import Callable

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
HTML_RAW_DIR = ROOT / "src" / "html_raw"
ASSETS_DIR = ROOT / "assets"

FORBIDDEN_UNIT_RE = re.compile(r"(?i)\b[nkmgt]iota\b|\bsmr\b")

GOOGLE_FONTS_LINK = (
    '<link rel="preconnect" href="https://fonts.googleapis.com">'
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
    '<link href="https://fonts.googleapis.com/css2?'
    'family=Courier+Prime:wght@400;700&'
    'family=IBM+Plex+Mono:wght@400;500;600&'
    'family=IBM+Plex+Sans:wght@300;400;500;600&display=swap" rel="stylesheet">'
)

BASE_CSS = """
:root {
  --bg: #FFFFFF;
  --surface: #FAFAFA;
  --ink: #000000;
  --ink-2: #4A4A4A;
  --ink-3: #737373;
  --line: #E2E2E2;
  --line-strong: #000000;
  --cobalt: #1E40AF;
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

.num, .mono {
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
  width: 7px;
  height: 7px;
  background: var(--emerald);
  margin-right: 6px;
  vertical-align: middle;
}

.tag-badge {
  display: inline-block;
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.05em;
  padding: 3px 8px;
  border: 1px solid var(--line);
  white-space: nowrap;
}

.tag-verified {
  color: var(--emerald);
  border-color: #B7DEC2;
  background: #F4FBF6;
}

.tag-bot {
  color: var(--ochre);
  border-color: #EBD1A7;
  background: #FEF9F0;
}

.tag-watch {
  color: var(--ink-3);
  border-color: #D8D8D8;
  background: #FAFAFA;
}

.tag-pending {
  color: var(--ochre);
  border-color: #E6C99E;
  background: #FDFBF7;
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


# ---------------------------------------------------------------------------
# ROUND 01 — Header, Navigation & Live Telemetry Bar
# ---------------------------------------------------------------------------

def build_r01_a() -> str:
    """R01-A: Dual-Rail Telemetry + Hairline Nav."""
    css = """
    .frame {
      width: 1600px;
      height: 900px;
      display: flex;
      flex-direction: column;
      background: #FFFFFF;
    }
    /* Rail 1: Telemetry utility rail */
    .rail-telemetry {
      height: 44px;
      background: #FAFAFA;
      border-bottom: 1px solid #E2E2E2;
      padding: 0 56px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-family: var(--mono);
      font-size: 12px;
      color: var(--ink-2);
      letter-spacing: 0.03em;
    }
    .rail-group {
      display: flex;
      align-items: center;
      gap: 20px;
    }
    .rail-item {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .rail-sep {
      width: 1px;
      height: 14px;
      background: #D8D8D8;
    }
    .rail-strong { color: #000000; font-weight: 500; }
    .rail-neg { color: var(--red); }

    /* Rail 2: Brand + Hairline Navigation */
    .rail-nav {
      height: 76px;
      background: #FFFFFF;
      border-bottom: 1px solid #000000;
      padding: 0 56px;
      display: flex;
      align-items: stretch;
      justify-content: space-between;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      font-family: var(--sans);
      font-size: 20px;
      font-weight: 500;
      letter-spacing: 0.1em;
      color: #000000;
    }
    .brand-cursor {
      display: inline-block;
      width: 10px;
      height: 2px;
      background: var(--cobalt);
      margin-left: 2px;
      transform: translateY(6px);
    }
    .nav-links {
      display: flex;
      align-items: stretch;
      gap: 34px;
    }
    .nav-link {
      display: flex;
      align-items: center;
      font-size: 14px;
      font-weight: 400;
      color: var(--ink-2);
      letter-spacing: 0.01em;
      border-bottom: 2px solid transparent;
      margin-bottom: -1px;
      padding: 0 2px;
    }
    .nav-link.active {
      color: #000000;
      font-weight: 500;
      border-bottom: 2px solid var(--cobalt);
    }
    .window-toggle {
      display: flex;
      align-items: center;
      gap: 0;
      align-self: center;
      border: 1px solid #000000;
    }
    .win-btn {
      font-family: var(--mono);
      font-size: 12px;
      padding: 6px 12px;
      color: var(--ink-2);
      background: #FFFFFF;
      border-right: 1px solid #E2E2E2;
    }
    .win-btn:last-child { border-right: none; }
    .win-btn.active {
      background: #000000;
      color: #FFFFFF;
      font-weight: 500;
    }

    /* Editorial page body context */
    .stage {
      flex: 1;
      padding: 46px 56px 48px;
      display: flex;
      flex-direction: column;
      gap: 36px;
    }
    .page-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      padding-bottom: 20px;
      border-bottom: 1px solid #E2E2E2;
    }
    .kicker {
      font-family: var(--index);
      font-size: 13px;
      color: var(--ink-3);
      margin-bottom: 8px;
    }
    .h1 {
      margin: 0;
      font-size: 34px;
      font-weight: 300;
      letter-spacing: -0.02em;
      color: #000000;
    }
    .meta-right {
      text-align: right;
      font-family: var(--mono);
      font-size: 12px;
      color: var(--ink-3);
      line-height: 1.7;
    }

    .throughput-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      border-top: 1px solid #000000;
      border-bottom: 1px solid #E2E2E2;
    }
    .tp-cell {
      padding: 26px 28px 26px 0;
      border-right: 1px solid #E2E2E2;
      padding-left: 28px;
    }
    .tp-cell:first-child { padding-left: 0; }
    .tp-cell:last-child { border-right: none; }
    .tp-cell.accent { border-top: 2px solid var(--cobalt); margin-top: -1px; }
    .tp-label {
      font-family: var(--mono);
      font-size: 11px;
      color: var(--ink-3);
      letter-spacing: 0.08em;
      text-transform: uppercase;
      margin-bottom: 12px;
    }
    .tp-val {
      font-family: var(--mono);
      font-size: 32px;
      font-weight: 500;
      color: #000000;
      letter-spacing: -0.02em;
      margin-bottom: 8px;
    }
    .tp-sub {
      font-size: 13px;
      color: var(--ink-2);
    }

    /* Quiet architectural continuation wireframe */
    .context-skeleton {
      flex: 1;
      display: grid;
      grid-template-columns: 1.35fr 1fr;
      gap: 44px;
      padding-top: 8px;
    }
    .skel-col {
      border-top: 1px solid #E2E2E2;
      padding-top: 18px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .skel-head {
      display: flex;
      justify-content: space-between;
      font-family: var(--index);
      font-size: 12px;
      color: #8A8A8A;
      letter-spacing: 0.05em;
    }
    .skel-rule {
      height: 1px;
      background: #EFEFEF;
    }
    .skel-bars {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 24px;
      margin-top: 6px;
    }
    .skel-line {
      height: 10px;
      background: #F4F4F4;
      margin-bottom: 10px;
    }
    .skel-line.tall { height: 26px; width: 62%; background: #EFEFEF; }
    .skel-line.short { width: 42%; }
    """
    body = """
    <div class="frame">
      <div class="rail-telemetry">
        <div class="rail-group">
          <span class="rail-item"><span class="live-dot"></span><span class="rail-strong">LIVE</span></span>
          <span class="rail-sep"></span>
          <span class="rail-item">NETWORK <span class="rail-strong">IOTA MAINNET</span></span>
          <span class="rail-sep"></span>
          <span class="rail-item"><span class="rail-strong">[ EPOCH 585 ]</span> 24h cycle</span>
          <span class="rail-sep"></span>
          <span class="rail-item">CHK <span class="rail-strong">228,642,412</span></span>
        </div>
        <div class="rail-group">
          <span class="rail-item"><span class="rail-strong">60</span> ACTIVE VALIDATORS</span>
          <span class="rail-sep"></span>
          <span class="rail-item">NAKAMOTO <span class="rail-strong">7</span></span>
          <span class="rail-sep"></span>
          <span class="rail-item">IOTA <span class="rail-strong">$0.0252</span> <span class="rail-neg">(-2.7% 24h)</span></span>
        </div>
      </div>

      <header class="rail-nav">
        <div class="brand">IOTA ANALYZER<span class="brand-cursor"></span></div>
        <nav class="nav-links">
          <span class="nav-link active">Overview</span>
          <span class="nav-link">Monetary</span>
          <span class="nav-link">Signal vs Noise</span>
          <span class="nav-link">Real World</span>
          <span class="nav-link">DeFi &amp; Bridge</span>
          <span class="nav-link">Exchanges</span>
        </nav>
        <div class="window-toggle">
          <span class="win-btn active">24H</span>
          <span class="win-btn">7D</span>
          <span class="win-btn">30D</span>
        </div>
      </header>

      <main class="stage">
        <div class="page-head">
          <div>
            <div class="kicker">[ 00 ] EXECUTIVE NETWORK TELEMETRY</div>
            <h1 class="h1">IOTA Mainnet — Live Throughput &amp; Consensus Integrity</h1>
          </div>
          <div class="meta-right">
            <div>WINDOW: ROLLING 24H · EPOCH 585</div>
            <div>CHECKPOINT: 228,642,412 · FINALITY &lt; 1.0S</div>
          </div>
        </div>

        <section class="throughput-grid">
          <div class="tp-cell">
            <div class="tp-label">Raw Network TPS</div>
            <div class="tp-val">35.1 <span style="font-size:15px;color:#737373;font-weight:400;">RAW TPS</span></div>
            <div class="tp-sub">System consensus + user PTBs</div>
          </div>
          <div class="tp-cell">
            <div class="tp-label">Programmable TX Rate</div>
            <div class="tp-val">12.6 <span style="font-size:15px;color:#737373;font-weight:400;">PTB TPS</span></div>
            <div class="tp-sub">Move PTB execution cadence</div>
          </div>
          <div class="tp-cell accent">
            <div class="tp-label" style="color:#1E40AF;">Non-HFT Organic Share</div>
            <div class="tp-val">0.5% <span style="font-size:15px;color:#737373;font-weight:400;">ORGANIC SHARE</span></div>
            <div class="tp-sub">Excludes system &amp; perps cranks</div>
          </div>
          <div class="tp-cell">
            <div class="tp-label">Validator Consensus</div>
            <div class="tp-val">60 <span style="font-size:15px;color:#737373;font-weight:400;">VALIDATORS</span></div>
            <div class="tp-sub">Nakamoto Coefficient 7 · Active</div>
          </div>
        </section>

        <section class="context-skeleton">
          <div class="skel-col">
            <div class="skel-head"><span>[ 01 ] MONETARY REALITY</span><span>EPOCH 584 / 585</span></div>
            <div class="skel-bars">
              <div><div class="skel-line short"></div><div class="skel-line tall"></div><div class="skel-line"></div></div>
              <div><div class="skel-line short"></div><div class="skel-line tall"></div><div class="skel-line"></div></div>
              <div><div class="skel-line short"></div><div class="skel-line tall"></div><div class="skel-line"></div></div>
            </div>
            <div class="skel-rule"></div>
            <div class="skel-head" style="margin-top:8px;"><span>[ 02 ] SIGNAL VS. NOISE DECOMPOSITION</span><span>7-EPOCH WINDOW</span></div>
            <svg width="100%" height="120" viewBox="0 0 760 120" fill="none">
              <line x1="0" y1="24" x2="760" y2="24" stroke="#F0F0F0" stroke-width="1"/>
              <line x1="0" y1="60" x2="760" y2="60" stroke="#F0F0F0" stroke-width="1"/>
              <line x1="0" y1="96" x2="760" y2="96" stroke="#E5E5E5" stroke-width="1"/>
              <polyline points="20,76 140,68 260,72 380,44 500,59 620,54 740,51" stroke="#D4D4D4" stroke-width="1.5" fill="none"/>
              <polyline points="20,90 140,84 260,86 380,68 500,77 620,74 740,71" stroke="#C6D2EE" stroke-width="1.5" fill="none"/>
            </svg>
          </div>
          <div class="skel-col">
            <div class="skel-head"><span>[ 03 ] VERIFIED PACKAGE ATTRIBUTION</span><span>MAINNET REGISTRY</span></div>
            <div class="skel-line"></div>
            <div class="skel-rule"></div>
            <div class="skel-line" style="width:86%;"></div>
            <div class="skel-rule"></div>
            <div class="skel-line" style="width:92%;"></div>
            <div class="skel-rule"></div>
            <div class="skel-line" style="width:78%;"></div>
            <div class="skel-rule"></div>
            <div class="skel-line" style="width:84%;"></div>
            <div class="skel-rule"></div>
            <div class="skel-line" style="width:68%;"></div>
          </div>
        </section>
      </main>
    </div>
    """
    return wrap_doc("R01-A Dual-Rail Telemetry Header", css, body)


def build_r01_c() -> str:
    """R01-C: Indexed Editorial Header ([ 00 ]–[ 05 ]) + Epoch Cadence Bar."""
    css = """
    .frame {
      width: 1600px;
      height: 900px;
      display: flex;
      flex-direction: column;
      background: #FFFFFF;
    }
    .masthead {
      padding: 24px 56px 20px;
      border-bottom: 1px solid #000000;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .brand-block {
      display: flex;
      align-items: baseline;
      gap: 20px;
    }
    .brand-title {
      font-size: 26px;
      font-weight: 300;
      letter-spacing: 0.12em;
      color: #000000;
    }
    .brand-title strong { font-weight: 600; }
    .brand-meta {
      font-family: var(--mono);
      font-size: 12px;
      color: var(--ink-2);
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }
    .header-metrics {
      display: flex;
      align-items: center;
      gap: 26px;
    }
    .hm-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
      border-left: 1px solid #E2E2E2;
      padding-left: 18px;
    }
    .hm-label {
      font-family: var(--mono);
      font-size: 10px;
      color: var(--ink-3);
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .hm-val {
      font-family: var(--mono);
      font-size: 13px;
      font-weight: 500;
      color: #000000;
    }
    .win-box {
      display: inline-flex;
      border: 1px solid #000000;
      margin-left: 8px;
    }
    .win-opt {
      font-family: var(--mono);
      font-size: 11px;
      padding: 7px 11px;
      color: var(--ink-2);
      border-right: 1px solid #E2E2E2;
    }
    .win-opt:last-child { border-right: none; }
    .win-opt.active { background: #000000; color: #FFFFFF; font-weight: 500; }

    /* Indexed Chapter Nav Bar */
    .chapter-nav {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      padding: 0 56px;
      border-bottom: 1px solid #E2E2E2;
      background: #FFFFFF;
    }
    .ch-tab {
      padding: 15px 14px 14px 0;
      border-right: 1px solid #E2E2E2;
      padding-left: 16px;
      display: flex;
      align-items: baseline;
      gap: 10px;
      border-bottom: 2px solid transparent;
      margin-bottom: -1px;
    }
    .ch-tab:first-child { padding-left: 0; }
    .ch-tab:last-child { border-right: none; }
    .ch-tab.active {
      border-bottom: 2px solid var(--cobalt);
    }
    .ch-num {
      font-family: var(--index);
      font-size: 12px;
      color: var(--ink-3);
    }
    .ch-tab.active .ch-num { color: var(--cobalt); font-weight: 700; }
    .ch-name {
      font-size: 14px;
      color: var(--ink-2);
    }
    .ch-tab.active .ch-name { color: #000000; font-weight: 500; }

    /* Epoch Cadence Bar */
    .cadence-bar {
      background: #FAFAFA;
      border-bottom: 1px solid #E2E2E2;
      padding: 14px 56px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 32px;
    }
    .cadence-left {
      display: flex;
      align-items: center;
      gap: 16px;
      font-family: var(--mono);
      font-size: 12px;
      white-space: nowrap;
    }
    .cadence-svg-wrap {
      flex: 1;
      display: flex;
      align-items: center;
    }
    .cadence-right {
      display: flex;
      align-items: center;
      gap: 20px;
      font-family: var(--mono);
      font-size: 12px;
      color: var(--ink-2);
      white-space: nowrap;
    }
    .cadence-right strong { color: #000000; font-weight: 500; }

    /* Editorial body context */
    .stage {
      flex: 1;
      padding: 40px 56px 46px;
      display: flex;
      flex-direction: column;
      gap: 32px;
    }
    .lead-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      padding-bottom: 18px;
      border-bottom: 1px solid #E2E2E2;
    }
    .lead-title {
      margin: 6px 0 0;
      font-size: 32px;
      font-weight: 300;
      letter-spacing: -0.02em;
    }
    .summary-strip {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      border-bottom: 1px solid #E2E2E2;
      padding-bottom: 24px;
    }
    .s-col {
      padding: 0 24px;
      border-right: 1px solid #E2E2E2;
    }
    .s-col:first-child { padding-left: 0; }
    .s-col:last-child { border-right: none; }
    .s-k {
      font-family: var(--mono);
      font-size: 11px;
      color: var(--ink-3);
      letter-spacing: 0.08em;
      margin-bottom: 8px;
    }
    .s-v {
      font-family: var(--mono);
      font-size: 28px;
      font-weight: 500;
      color: #000000;
    }
    .s-d { font-size: 12.5px; color: var(--ink-2); margin-top: 6px; }

    .ghost-grid {
      flex: 1;
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 32px;
      padding-top: 4px;
    }
    .ghost-box {
      border-top: 1px solid #EAEAEA;
      padding-top: 16px;
    }
    .ghost-lbl {
      font-family: var(--index);
      font-size: 12px;
      color: #949494;
      margin-bottom: 16px;
    }
    .g-bar { height: 10px; background: #F4F4F4; margin-bottom: 12px; }
    .g-bar.big { height: 28px; width: 58%; background: #EFEFEF; }
    """
    body = """
    <div class="frame">
      <header class="masthead">
        <div class="brand-block">
          <div class="brand-title"><strong>IOTA</strong> ANALYZER<span style="color:#1E40AF;font-weight:600;">_</span></div>
          <div class="brand-meta">
            <span><span class="live-dot"></span>LIVE</span>
            <span style="color:#D0D0D0;">/</span>
            <span>IOTA MAINNET</span>
          </div>
        </div>
        <div class="header-metrics">
          <div class="hm-item">
            <span class="hm-label">Active Epoch</span>
            <span class="hm-val">EPOCH 585 (24h)</span>
          </div>
          <div class="hm-item">
            <span class="hm-label">Checkpoint</span>
            <span class="hm-val">CHK 228,642,412</span>
          </div>
          <div class="hm-item">
            <span class="hm-label">Validators / Nakamoto</span>
            <span class="hm-val">60 ACTIVE · NAKAMOTO 7</span>
          </div>
          <div class="hm-item">
            <span class="hm-label">Spot Price</span>
            <span class="hm-val">$0.0252 <span style="color:#DC2626;">(-2.7% 24h)</span></span>
          </div>
          <div class="win-box">
            <span class="win-opt active">24H</span>
            <span class="win-opt">7D</span>
            <span class="win-opt">30D</span>
          </div>
        </div>
      </header>

      <nav class="chapter-nav">
        <div class="ch-tab active"><span class="ch-num">[ 00 ]</span><span class="ch-name">Overview</span></div>
        <div class="ch-tab"><span class="ch-num">[ 01 ]</span><span class="ch-name">Monetary</span></div>
        <div class="ch-tab"><span class="ch-num">[ 02 ]</span><span class="ch-name">Signal vs Noise</span></div>
        <div class="ch-tab"><span class="ch-num">[ 03 ]</span><span class="ch-name">Real World</span></div>
        <div class="ch-tab"><span class="ch-num">[ 04 ]</span><span class="ch-name">DeFi &amp; Bridge</span></div>
        <div class="ch-tab"><span class="ch-num">[ 05 ]</span><span class="ch-name">Exchanges</span></div>
      </nav>

      <div class="cadence-bar">
        <div class="cadence-left">
          <span class="idx" style="color:#000000;font-weight:700;">[ EPOCH 585 ]</span>
          <span style="color:#737373;">24H CADENCE</span>
          <span style="color:#1E40AF;font-weight:500;">68% ELAPSED</span>
        </div>
        <div class="cadence-svg-wrap">
          <svg width="100%" height="26" viewBox="0 0 680 26" preserveAspectRatio="none">
            <line x1="0" y1="13" x2="680" y2="13" stroke="#DCDCDC" stroke-width="1"/>
            <line x1="0" y1="13" x2="462" y2="13" stroke="#1E40AF" stroke-width="2"/>
            <line x1="0" y1="7" x2="0" y2="19" stroke="#000000" stroke-width="1"/>
            <line x1="170" y1="9" x2="170" y2="17" stroke="#BDBDBD" stroke-width="1"/>
            <line x1="340" y1="9" x2="340" y2="17" stroke="#BDBDBD" stroke-width="1"/>
            <line x1="510" y1="9" x2="510" y2="17" stroke="#BDBDBD" stroke-width="1"/>
            <line x1="680" y1="7" x2="680" y2="19" stroke="#000000" stroke-width="1"/>
            <rect x="459" y="8" width="6" height="10" fill="#1E40AF"/>
          </svg>
        </div>
        <div class="cadence-right">
          <span><strong>35.1</strong> RAW TPS</span>
          <span style="color:#D0D0D0;">|</span>
          <span><strong>12.6</strong> PTB TPS</span>
          <span style="color:#D0D0D0;">|</span>
          <span style="color:#1E40AF;"><strong>0.5%</strong> ORGANIC SHARE</span>
        </div>
      </div>

      <main class="stage">
        <div class="lead-row">
          <div>
            <div class="idx" style="font-size:13px;color:#737373;">[ 00 ] OVERVIEW · LIVE PROCESS INDEX</div>
            <h1 class="lead-title">Network Cadence &amp; Fundamental Telemetry</h1>
          </div>
          <div class="mono" style="font-size:12px;color:#737373;">EPOCH 585 · CHK 228,642,412 · 24H WINDOW</div>
        </div>

        <section class="summary-strip">
          <div class="s-col">
            <div class="s-k">RAW THROUGHPUT</div>
            <div class="s-v">35.1 <span style="font-size:14px;color:#737373;font-weight:400;">TPS</span></div>
            <div class="s-d">Consensus + programmable calls</div>
          </div>
          <div class="s-col">
            <div class="s-k">PTB EXECUTION</div>
            <div class="s-v">12.6 <span style="font-size:14px;color:#737373;font-weight:400;">PTB TPS</span></div>
            <div class="s-d">User &amp; automated Move PTBs</div>
          </div>
          <div class="s-col">
            <div class="s-k" style="color:#1E40AF;">ORGANIC RATIO</div>
            <div class="s-v">0.5%</div>
            <div class="s-d">Non-HFT organic share of raw TX</div>
          </div>
          <div class="s-col">
            <div class="s-k">COMMITTEE HEALTH</div>
            <div class="s-v">60 <span style="font-size:14px;color:#737373;font-weight:400;">/ N=7</span></div>
            <div class="s-d">Active validators · Nakamoto 7</div>
          </div>
        </section>

        <section class="ghost-grid">
          <div class="ghost-box">
            <div class="ghost-lbl">[ 01 ] MONETARY REALITY</div>
            <div class="g-bar big"></div>
            <div class="g-bar" style="width:85%;"></div>
            <div class="g-bar" style="width:65%;"></div>
          </div>
          <div class="ghost-box">
            <div class="ghost-lbl">[ 02 ] SIGNAL VS. NOISE</div>
            <svg width="100%" height="90" viewBox="0 0 420 90" fill="none">
              <line x1="0" y1="75" x2="420" y2="75" stroke="#EAEAEA" stroke-width="1"/>
              <polyline points="10,60 80,52 150,55 220,28 290,42 355,39 410,36" stroke="#D5D5D5" stroke-width="1.5"/>
            </svg>
          </div>
          <div class="ghost-box">
            <div class="ghost-lbl">[ 03 ] REAL-WORLD RAILS</div>
            <div class="g-bar" style="width:94%;"></div>
            <div class="g-bar" style="width:82%;"></div>
            <div class="g-bar" style="width:74%;"></div>
            <div class="g-bar" style="width:60%;"></div>
          </div>
        </section>
      </main>
    </div>
    """
    return wrap_doc("R01-C Indexed Editorial Header", css, body)


# ---------------------------------------------------------------------------
# ROUND 02 — Monetary Reality KPI Strip
# ---------------------------------------------------------------------------

def build_r02_b() -> str:
    """R02-B: Balanced 4-Col Swiss Hairline Strip."""
    css = """
    .page {
      width: 1600px;
      height: 900px;
      padding: 64px 72px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: #FFFFFF;
    }
    .sec-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      padding-bottom: 22px;
      border-bottom: 1px solid #000000;
    }
    .sec-title {
      margin: 8px 0 0;
      font-size: 32px;
      font-weight: 300;
      letter-spacing: -0.02em;
    }
    .sec-meta {
      font-family: var(--mono);
      font-size: 12px;
      color: var(--ink-2);
      display: flex;
      align-items: center;
      gap: 16px;
    }

    /* 4-column equal Swiss hairline strip */
    .kpi-strip {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      border-bottom: 1px solid #E2E2E2;
      padding: 40px 0 44px;
    }
    .kpi-col {
      padding: 0 32px;
      border-right: 1px solid #E2E2E2;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-height: 290px;
    }
    .kpi-col:first-child { padding-left: 0; }
    .kpi-col:last-child { border-right: none; padding-right: 0; }
    .accent-rule {
      width: 44px;
      height: 2px;
      margin-bottom: 22px;
    }
    .kpi-kicker {
      font-family: var(--mono);
      font-size: 11.5px;
      color: var(--ink-3);
      letter-spacing: 0.09em;
      text-transform: uppercase;
      margin-bottom: 16px;
    }
    .kpi-figure {
      font-family: var(--mono);
      font-size: 40px;
      font-weight: 500;
      letter-spacing: -0.03em;
      line-height: 1.08;
      color: #000000;
    }
    .kpi-figure.compact {
      font-size: 27px;
      letter-spacing: -0.025em;
    }
    .kpi-unit {
      display: block;
      font-family: var(--mono);
      font-size: 13px;
      font-weight: 400;
      color: var(--ink-3);
      margin-top: 6px;
      letter-spacing: 0.04em;
    }
    .kpi-details {
      margin-top: 28px;
      padding-top: 18px;
      border-top: 1px solid #EFEFEF;
      display: flex;
      flex-direction: column;
      gap: 8px;
      font-size: 13px;
      color: var(--ink-2);
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      gap: 8px;
    }
    .detail-row .mono { color: #000000; font-weight: 500; font-size: 12.5px; }

    .hairline-meter {
      margin-top: 14px;
      width: 100%;
      height: 2px;
      background: #E8E8E8;
      position: relative;
    }
    .hairline-meter-fill {
      height: 2px;
      background: var(--cobalt);
    }

    /* Bottom Supply & Yield Accounting Band */
    .accounting-band {
      background: #FAFAFA;
      border-top: 1px solid #000000;
      border-bottom: 1px solid #E2E2E2;
      padding: 26px 32px;
      display: grid;
      grid-template-columns: 1.15fr 1fr;
      gap: 48px;
    }
    .acc-title {
      font-family: var(--mono);
      font-size: 11px;
      letter-spacing: 0.09em;
      color: var(--ink-3);
      text-transform: uppercase;
      margin-bottom: 14px;
    }
    .eq-line {
      display: flex;
      align-items: baseline;
      gap: 14px;
      font-family: var(--mono);
      font-size: 15px;
      flex-wrap: wrap;
    }
    .eq-part { color: var(--ink-2); }
    .eq-val { color: #000000; font-weight: 500; }
    .eq-op { color: var(--ink-3); }
    .supply-rows {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px 28px;
      font-size: 12.5px;
    }
    .sr-item {
      display: flex;
      justify-content: space-between;
      border-bottom: 1px solid #EAEAEA;
      padding-bottom: 6px;
    }
    .sr-k { color: var(--ink-3); }
    .sr-v { font-family: var(--mono); color: #000000; font-weight: 500; }
    """
    body = """
    <div class="page">
      <header class="sec-head">
        <div>
          <div class="idx" style="font-size:13px;color:#737373;">[ 01 ] MONETARY REALITY · EPOCH 584 / 585</div>
          <h1 class="sec-title">Real Staking Yield, Supply Issuance &amp; Gas Burn</h1>
        </div>
        <div class="sec-meta">
          <span><span class="live-dot"></span>IOTA MAINNET</span>
          <span style="color:#CCCCCC;">|</span>
          <span>EPOCH 584 SETTLED · EPOCH 585 ACTIVE</span>
        </div>
      </header>

      <section class="kpi-strip">
        <div class="kpi-col">
          <div>
            <div class="accent-rule" style="background:#15803D;"></div>
            <div class="kpi-kicker">Real Staking Yield</div>
            <div class="kpi-figure" style="color:#15803D;">+5.19%</div>
            <span class="kpi-unit">NET REAL APY (POST-INFLATION)</span>
          </div>
          <div class="kpi-details">
            <div class="detail-row"><span>Nominal Staking APY</span><span class="mono">10.72%</span></div>
            <div class="detail-row"><span>Net Annualized Inflation</span><span class="mono">-5.53%</span></div>
            <div class="detail-row"><span>Non-Staker Dilution</span><span class="mono" style="color:#DC2626;">-5.53%</span></div>
          </div>
        </div>

        <div class="kpi-col">
          <div>
            <div class="accent-rule" style="background:#1E40AF;"></div>
            <div class="kpi-kicker">Total Staked</div>
            <div class="kpi-figure compact">2,433,335,711</div>
            <span class="kpi-unit">IOTA STAKED (48.20% OF SUPPLY)</span>
            <div class="hairline-meter"><div class="hairline-meter-fill" style="width:48.2%;"></div></div>
          </div>
          <div class="kpi-details">
            <div class="detail-row"><span>Total Supply</span><span class="mono">5,048,527,851 IOTA</span></div>
            <div class="detail-row"><span>Circulating Supply</span><span class="mono">4,788,749,220 IOTA</span></div>
            <div class="detail-row"><span>Staking Ratio</span><span class="mono" style="color:#1E40AF;">48.20%</span></div>
          </div>
        </div>

        <div class="kpi-col">
          <div>
            <div class="accent-rule" style="background:#000000;"></div>
            <div class="kpi-kicker">Epoch 584 Issuance</div>
            <div class="kpi-figure compact">+767,001</div>
            <span class="kpi-unit">IOTA MINTED (24H EPOCH)</span>
          </div>
          <div class="kpi-details">
            <div class="detail-row"><span>Annualized Net Inflation</span><span class="mono">5.53%</span></div>
            <div class="detail-row"><span>Net Issuance / 24h</span><span class="mono">+764,733 IOTA</span></div>
            <div class="detail-row"><span>Settlement Cycle</span><span class="mono">24h Fixed Epoch</span></div>
          </div>
        </div>

        <div class="kpi-col">
          <div>
            <div class="accent-rule" style="background:#B45309;"></div>
            <div class="kpi-kicker">Gas Burned &amp; Storage</div>
            <div class="kpi-figure compact" style="color:#B45309;">-2,268</div>
            <span class="kpi-unit">IOTA BURNED (0.30% OF ISSUANCE)</span>
          </div>
          <div class="kpi-details">
            <div class="detail-row"><span>Burn-to-Issuance Ratio</span><span class="mono" style="color:#B45309;">0.30%</span></div>
            <div class="detail-row"><span>Storage Fund</span><span class="mono">42,540 IOTA</span></div>
            <div class="detail-row"><span>Object Deposits</span><span class="mono">100% Refundable</span></div>
          </div>
        </div>
      </section>

      <footer class="accounting-band">
        <div>
          <div class="acc-title">Epoch 584 Net Issuance &amp; Yield Identity</div>
          <div class="eq-line" style="margin-bottom:12px;">
            <span class="eq-val">+767,001 IOTA</span>
            <span class="eq-op">−</span>
            <span class="eq-val" style="color:#B45309;">2,268 IOTA</span>
            <span class="eq-op">=</span>
            <span class="eq-val">+764,733 IOTA / 24h</span>
            <span class="eq-part" style="font-size:12px;">(Net Issuance)</span>
          </div>
          <div class="eq-line">
            <span class="eq-val">10.72% Nominal APY</span>
            <span class="eq-op">−</span>
            <span class="eq-val">5.53% Inflation</span>
            <span class="eq-op">=</span>
            <span class="eq-val" style="color:#15803D;">+5.19% Real Yield</span>
          </div>
        </div>
        <div>
          <div class="acc-title">Protocol Supply Ledger (Native IOTA Units)</div>
          <div class="supply-rows">
            <div class="sr-item"><span class="sr-k">Total Supply</span><span class="sr-v">5,048,527,851 IOTA</span></div>
            <div class="sr-item"><span class="sr-k">Circulating</span><span class="sr-v">4,788,749,220 IOTA</span></div>
            <div class="sr-item"><span class="sr-k">Total Staked</span><span class="sr-v">2,433,335,711 IOTA</span></div>
            <div class="sr-item"><span class="sr-k">Storage Fund</span><span class="sr-v">42,540 IOTA</span></div>
          </div>
        </div>
      </footer>
    </div>
    """
    return wrap_doc("R02-B Balanced 4-Col Monetary Strip", css, body)


def build_r02_c() -> str:
    """R02-C: 5-Col Micro-Spark Ledger + Net Issuance Equation."""
    css = """
    .page {
      width: 1600px;
      height: 900px;
      padding: 56px 64px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: #FFFFFF;
    }
    .sec-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      padding-bottom: 18px;
      border-bottom: 1px solid #000000;
    }
    .sec-title {
      margin: 6px 0 0;
      font-size: 30px;
      font-weight: 300;
      letter-spacing: -0.02em;
    }

    /* 5-Column Micro-Spark Ledger */
    .ledger-5 {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      border-bottom: 1px solid #E2E2E2;
    }
    .l-col {
      padding: 28px 22px 26px;
      border-right: 1px solid #E2E2E2;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-height: 320px;
    }
    .l-col:first-child { padding-left: 0; }
    .l-col:last-child { border-right: none; padding-right: 0; }
    .l-idx {
      font-family: var(--index);
      font-size: 11px;
      color: var(--ink-3);
      margin-bottom: 8px;
    }
    .l-label {
      font-family: var(--mono);
      font-size: 11px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--ink-2);
      margin-bottom: 14px;
    }
    .l-val {
      font-family: var(--mono);
      font-size: 26px;
      font-weight: 500;
      letter-spacing: -0.025em;
      color: #000000;
      line-height: 1.15;
    }
    .l-unit {
      font-family: var(--mono);
      font-size: 11.5px;
      color: var(--ink-3);
      margin-top: 4px;
    }
    .l-spark-wrap {
      margin: 22px 0 14px;
    }
    .l-spark-cap {
      display: flex;
      justify-content: space-between;
      font-family: var(--mono);
      font-size: 10px;
      color: var(--ink-3);
      margin-top: 4px;
    }
    .l-foot {
      border-top: 1px solid #F0F0F0;
      padding-top: 12px;
      font-size: 12px;
      color: var(--ink-2);
      line-height: 1.5;
    }

    /* Bottom Net Issuance & Yield Equation Panel */
    .eq-grid {
      display: grid;
      grid-template-columns: 1.25fr 1fr;
      gap: 44px;
      border-top: 1px solid #000000;
      padding-top: 26px;
    }
    .panel-k {
      font-family: var(--mono);
      font-size: 11px;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      color: var(--ink-3);
      margin-bottom: 16px;
    }
    .eq-box {
      background: #FAFAFA;
      border: 1px solid #E2E2E2;
      padding: 22px 26px;
    }
    """
    body = """
    <div class="page">
      <header class="sec-head">
        <div>
          <div class="idx" style="font-size:13px;color:#737373;">[ 01 ] MONETARY REALITY · 5-COLUMN MICRO-SPARK LEDGER</div>
          <h1 class="sec-title">Epoch 584 / 585 Issuance, Burn &amp; Real Yield Parity</h1>
        </div>
        <div class="mono" style="font-size:12px;color:#4A4A4A;">
          <span class="live-dot"></span>IOTA MAINNET · 7-EPOCH SPARK WINDOW (E578–E584)
        </div>
      </header>

      <section class="ledger-5">
        <!-- Col 1 -->
        <div class="l-col">
          <div>
            <div class="l-idx">[ 01.1 ]</div>
            <div class="l-label">Real Staking Yield</div>
            <div class="l-val" style="font-size:34px;color:#15803D;">+5.19%</div>
            <div class="l-unit">10.72% APY − 5.53% INFL.</div>
          </div>
          <div class="l-spark-wrap">
            <svg width="100%" height="44" viewBox="0 0 240 44" fill="none">
              <line x1="0" y1="40" x2="240" y2="40" stroke="#EFEFEF" stroke-width="1"/>
              <polyline points="4,24 42,22 80,23 118,20 156,21 194,19 234,18" stroke="#15803D" stroke-width="2"/>
              <rect x="231" y="15" width="6" height="6" fill="#15803D"/>
            </svg>
            <div class="l-spark-cap"><span>E578: +5.11%</span><span>E584: +5.19%</span></div>
          </div>
          <div class="l-foot">Non-staker real dilution:<br><span class="mono" style="color:#DC2626;font-weight:500;">-5.53% annualized</span></div>
        </div>

        <!-- Col 2 -->
        <div class="l-col">
          <div>
            <div class="l-idx">[ 01.2 ]</div>
            <div class="l-label">Total Staked</div>
            <div class="l-val">2,433,335,711</div>
            <div class="l-unit">IOTA · 48.20% OF SUPPLY</div>
          </div>
          <div class="l-spark-wrap">
            <svg width="100%" height="44" viewBox="0 0 240 44" fill="none">
              <line x1="0" y1="40" x2="240" y2="40" stroke="#EFEFEF" stroke-width="1"/>
              <polyline points="4,27 42,25 80,24 118,22 156,21 194,19 234,17" stroke="#1E40AF" stroke-width="2"/>
              <rect x="231" y="14" width="6" height="6" fill="#1E40AF"/>
            </svg>
            <div class="l-spark-cap"><span>47.91%</span><span>48.20%</span></div>
          </div>
          <div class="l-foot">Total: <span class="mono">5,048,527,851 IOTA</span><br>Circ.: <span class="mono">4,788,749,220 IOTA</span></div>
        </div>

        <!-- Col 3 -->
        <div class="l-col">
          <div>
            <div class="l-idx">[ 01.3 ]</div>
            <div class="l-label">Epoch 584 Issuance</div>
            <div class="l-val">+767,001</div>
            <div class="l-unit">IOTA MINTED / 24H</div>
          </div>
          <div class="l-spark-wrap">
            <svg width="100%" height="44" viewBox="0 0 240 44" fill="none">
              <line x1="0" y1="40" x2="240" y2="40" stroke="#EFEFEF" stroke-width="1"/>
              <polyline points="4,20 42,20 80,20 118,20 156,20 194,20 234,20" stroke="#000000" stroke-width="2"/>
              <rect x="231" y="17" width="6" height="6" fill="#000000"/>
            </svg>
            <div class="l-spark-cap"><span>FIXED SCHEDULE</span><span>+767,001 IOTA</span></div>
          </div>
          <div class="l-foot">Annualized net inflation:<br><span class="mono" style="color:#000000;font-weight:500;">5.53% / year</span></div>
        </div>

        <!-- Col 4 -->
        <div class="l-col">
          <div>
            <div class="l-idx">[ 01.4 ]</div>
            <div class="l-label">Epoch 584 Gas Burned</div>
            <div class="l-val" style="color:#B45309;">-2,268</div>
            <div class="l-unit">IOTA BURNED · 0.30% RATIO</div>
          </div>
          <div class="l-spark-wrap">
            <svg width="100%" height="44" viewBox="0 0 240 44" fill="none">
              <line x1="0" y1="40" x2="240" y2="40" stroke="#EFEFEF" stroke-width="1"/>
              <polyline points="4,29 42,26 80,31 118,16 156,25 194,24 234,22" stroke="#B45309" stroke-width="2"/>
              <rect x="231" y="19" width="6" height="6" fill="#B45309"/>
            </svg>
            <div class="l-spark-cap"><span>0.26%</span><span>0.30% OF MINT</span></div>
          </div>
          <div class="l-foot">Net 24h Issuance:<br><span class="mono" style="color:#000000;font-weight:500;">+764,733 IOTA / 24h</span></div>
        </div>

        <!-- Col 5 -->
        <div class="l-col">
          <div>
            <div class="l-idx">[ 01.5 ]</div>
            <div class="l-label">Storage Fund</div>
            <div class="l-val">42,540</div>
            <div class="l-unit">IOTA LOCKED DEPOSITS</div>
          </div>
          <div class="l-spark-wrap">
            <svg width="100%" height="44" viewBox="0 0 240 44" fill="none">
              <line x1="0" y1="40" x2="240" y2="40" stroke="#EFEFEF" stroke-width="1"/>
              <polyline points="4,30 42,28 80,26 118,23 156,21 194,18 234,15" stroke="#0F766E" stroke-width="2"/>
              <rect x="231" y="12" width="6" height="6" fill="#0F766E"/>
            </svg>
            <div class="l-spark-cap"><span>E578</span><span>+42,540 IOTA</span></div>
          </div>
          <div class="l-foot">Protocol deposit rule:<br><span class="mono" style="color:#0F766E;font-weight:500;">100% refundable objects</span></div>
        </div>
      </section>

      <section class="eq-grid">
        <div class="eq-box">
          <div class="panel-k">Epoch 584 Net Issuance Equation (24h Settlement)</div>
          <svg width="100%" height="148" viewBox="0 0 740 148" fill="none">
            <!-- Gross Issuance Bar -->
            <text x="0" y="18" fill="#4A4A4A" font-family="IBM Plex Mono" font-size="11">GROSS EPOCH ISSUANCE</text>
            <text x="740" y="18" text-anchor="end" fill="#000000" font-family="IBM Plex Mono" font-size="13" font-weight="600">+767,001 IOTA (100.00%)</text>
            <line x1="0" y1="30" x2="740" y2="30" stroke="#000000" stroke-width="2"/>

            <!-- Gas Burn Offset -->
            <text x="0" y="68" fill="#B45309" font-family="IBM Plex Mono" font-size="11">LESS: PROTOCOL GAS BURNED (0.30%)</text>
            <text x="740" y="68" text-anchor="end" fill="#B45309" font-family="IBM Plex Mono" font-size="13" font-weight="600">-2,268 IOTA (0.30%)</text>
            <line x1="0" y1="80" x2="740" y2="80" stroke="#E8E8E8" stroke-width="1"/>
            <line x1="732" y1="80" x2="740" y2="80" stroke="#B45309" stroke-width="3"/>

            <!-- Net Issuance -->
            <text x="0" y="120" fill="#1E40AF" font-family="IBM Plex Mono" font-size="11" font-weight="600">= NET EPOCH 584 ISSUANCE</text>
            <text x="740" y="120" text-anchor="end" fill="#1E40AF" font-family="IBM Plex Mono" font-size="14" font-weight="600">+764,733 IOTA / 24h (99.70%)</text>
            <line x1="0" y1="134" x2="732" y2="134" stroke="#1E40AF" stroke-width="2"/>
            <line x1="732" y1="128" x2="732" y2="140" stroke="#1E40AF" stroke-width="1"/>
          </svg>
        </div>

        <div class="eq-box">
          <div class="panel-k">Staker vs. Non-Staker Real Return Ruler</div>
          <svg width="100%" height="148" viewBox="0 0 560 148" fill="none">
            <!-- Zero line at x=210 (scale: -6% -> x=30, 0% -> x=210, +12% -> x=550; ~28.3px per 1%) -->
            <line x1="210" y1="8" x2="210" y2="122" stroke="#000000" stroke-width="1" stroke-dasharray="3 3"/>
            <text x="210" y="140" text-anchor="middle" fill="#737373" font-family="IBM Plex Mono" font-size="10">0.00%</text>
            <text x="53" y="140" text-anchor="middle" fill="#737373" font-family="IBM Plex Mono" font-size="10">-5.53%</text>
            <text x="357" y="140" text-anchor="middle" fill="#737373" font-family="IBM Plex Mono" font-size="10">+5.19%</text>
            <text x="514" y="140" text-anchor="middle" fill="#737373" font-family="IBM Plex Mono" font-size="10">+10.72%</text>

            <!-- Row 1: Nominal APY -->
            <text x="0" y="26" fill="#4A4A4A" font-family="IBM Plex Sans" font-size="12">Nominal Staking APY</text>
            <line x1="210" y1="36" x2="514" y2="36" stroke="#4A4A4A" stroke-width="2"/>
            <rect x="511" y="33" width="6" height="6" fill="#4A4A4A"/>

            <!-- Row 2: Real Staking Yield -->
            <text x="0" y="68" fill="#15803D" font-family="IBM Plex Sans" font-size="12" font-weight="500">Real Staking Yield (+5.19%)</text>
            <line x1="210" y1="78" x2="357" y2="78" stroke="#15803D" stroke-width="2.5"/>
            <rect x="354" y="75" width="6" height="6" fill="#15803D"/>

            <!-- Row 3: Non-Staker Dilution -->
            <text x="0" y="108" fill="#DC2626" font-family="IBM Plex Sans" font-size="12">Non-Staker Dilution (-5.53%)</text>
            <line x1="53" y1="118" x2="210" y2="118" stroke="#DC2626" stroke-width="2"/>
            <rect x="50" y="115" width="6" height="6" fill="#DC2626"/>
          </svg>
        </div>
      </section>
    </div>
    """
    return wrap_doc("R02-C 5-Col Micro-Spark Ledger", css, body)


# ---------------------------------------------------------------------------
# ROUND 03 — Signal vs. Noise (Epoch 584 Decomposition)
# ---------------------------------------------------------------------------

def build_r03_a() -> str:
    """R03-A: 3-Stage Signal Funnel + Organic 7-Epoch Hairline Trend."""
    css = """
    .page {
      width: 1600px;
      height: 900px;
      padding: 48px 60px 44px;
      display: flex;
      flex-direction: column;
      background: #FFFFFF;
    }
    .sec-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      padding-bottom: 18px;
      border-bottom: 1px solid #000000;
      margin-bottom: 30px;
    }
    .sec-title {
      margin: 6px 0 0;
      font-size: 30px;
      font-weight: 300;
      letter-spacing: -0.02em;
    }
    .split {
      flex: 1;
      display: grid;
      grid-template-columns: 0.92fr 1.18fr;
      gap: 48px;
      min-height: 0;
    }
    .pane {
      display: flex;
      flex-direction: column;
    }
    .pane-title {
      font-family: var(--mono);
      font-size: 11.5px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--ink-3);
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
    }
    .funnel-stage {
      border: 1px solid #E2E2E2;
      padding: 16px 20px;
      background: #FFFFFF;
    }
    .funnel-stage.highlight {
      border-color: #000000;
      border-top: 2px solid var(--cobalt);
      background: #FAFAFA;
    }
    .fs-top {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-bottom: 6px;
    }
    .fs-name {
      font-family: var(--mono);
      font-size: 11.5px;
      letter-spacing: 0.06em;
      color: var(--ink-2);
      text-transform: uppercase;
    }
    .fs-val {
      font-family: var(--mono);
      font-size: 22px;
      font-weight: 600;
      color: #000000;
    }
    .fs-desc {
      font-size: 12.5px;
      color: var(--ink-3);
    }
    .filter-step {
      margin-left: 26px;
      border-left: 1px solid #000000;
      padding: 12px 0 12px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    .filter-tag {
      font-family: var(--mono);
      font-size: 11px;
      color: var(--ink-3);
    }
    .filter-num {
      font-family: var(--mono);
      font-size: 14px;
      font-weight: 500;
    }
    .organic-split {
      margin-top: 14px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      padding-top: 14px;
      border-top: 1px solid #E2E2E2;
    }
    .os-box {
      padding-left: 12px;
    }
    .chart-box {
      flex: 1;
      border: 1px solid #E2E2E2;
      padding: 24px 26px 18px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .footnote {
      margin-top: 20px;
      padding-top: 14px;
      border-top: 1px solid #E2E2E2;
      display: flex;
      justify-content: space-between;
      font-family: var(--mono);
      font-size: 11.5px;
      color: var(--ink-3);
    }
    """
    # Chart data: E578..E584
    # Organic total: 4820, 5110, 4950, 6240, 5490, 5610, 5721
    # Real-World:    2610, 2840, 2790, 3710, 3190, 3320, 3430
    epochs = ["E578", "E579", "E580", "E581", "E582", "E583", "E584"]
    org_vals = [4820, 5110, 4950, 6240, 5490, 5610, 5721]
    rw_vals = [2610, 2840, 2790, 3710, 3190, 3320, 3430]

    # SVG plot area: x in [72, 650], y in [34, 384] for value 0..7000
    def px(i: int) -> float:
        return 72 + i * (578 / 6)

    def py(v: float) -> float:
        return 384 - (v / 7000.0) * 350.0

    org_pts = " ".join(f"{px(i):.1f},{py(v):.1f}" for i, v in enumerate(org_vals))
    rw_pts = " ".join(f"{px(i):.1f},{py(v):.1f}" for i, v in enumerate(rw_vals))

    grid_svg = []
    for tick in [0, 1000, 2000, 3000, 4000, 5000, 6000, 7000]:
        y = py(tick)
        stroke = "#000000" if tick == 0 else "#EFEFEF"
        grid_svg.append(
            f'<line x1="64" y1="{y:.1f}" x2="660" y2="{y:.1f}" stroke="{stroke}" stroke-width="1"/>'
            f'<text x="54" y="{y+4:.1f}" text-anchor="end" fill="#737373" font-family="IBM Plex Mono" font-size="11">{tick:,}</text>'
        )

    dots_svg = []
    for i, (ep, ov, rv) in enumerate(zip(epochs, org_vals, rw_vals)):
        x = px(i)
        yo = py(ov)
        yr = py(rv)
        is_last = i == len(epochs) - 1
        ov_lbl = "" if is_last else f'<text x="{x:.1f}" y="{yo-11:.1f}" text-anchor="middle" fill="#000000" font-family="IBM Plex Mono" font-size="11" font-weight="500">{ov:,}</text>'
        rv_lbl = "" if is_last else f'<text x="{x:.1f}" y="{yr+17:.1f}" text-anchor="middle" fill="#1E40AF" font-family="IBM Plex Mono" font-size="11">{rv:,}</text>'
        dots_svg.append(
            f'<line x1="{x:.1f}" y1="{yo:.1f}" x2="{x:.1f}" y2="{yr:.1f}" stroke="#E6ECF8" stroke-width="1" stroke-dasharray="2 2"/>'
            f'<rect x="{x-3:.1f}" y="{yo-3:.1f}" width="6" height="6" fill="#000000"/>'
            f'{ov_lbl}'
            f'<rect x="{x-3:.1f}" y="{yr-3:.1f}" width="6" height="6" fill="#1E40AF"/>'
            f'{rv_lbl}'
            f'<text x="{x:.1f}" y="408" text-anchor="middle" fill="#4A4A4A" font-family="IBM Plex Mono" font-size="11.5">{ep}</text>'
        )

    body = f"""
    <div class="page">
      <header class="sec-head">
        <div>
          <div class="idx" style="font-size:13px;color:#737373;">[ 02 ] SIGNAL VS. NOISE · 3-STAGE ISOLATION FUNNEL</div>
          <h1 class="sec-title">Separating Organic &amp; Real-World Adoption from System &amp; HFT Noise</h1>
        </div>
        <div class="mono" style="font-size:12px;color:#4A4A4A;">EPOCH 584 (24H) · 3,035,416 RAW TX</div>
      </header>

      <section class="split">
        <div class="pane">
          <div class="pane-title"><span>Epoch 584 Signal Isolation Funnel</span><span>100.0% → 0.19%</span></div>

          <div class="funnel-stage">
            <div class="fs-top">
              <span class="fs-name">Stage 01 · Total Raw Mainnet TX</span>
              <span class="fs-val">3,035,416 TX</span>
            </div>
            <div class="fs-desc">100.0% of Epoch 584 executed transactions (24h window)</div>
          </div>

          <div class="filter-step">
            <div>
              <div class="filter-tag">FILTER OUT · SYSTEM &amp; CONSENSUS TX</div>
              <div style="font-size:12px;color:#737373;margin-top:2px;">Checkpoint consensus &amp; internal state updates</div>
            </div>
            <div style="text-align:right;">
              <div class="filter-num" style="color:#4A4A4A;">−1,891,865 TX</div>
              <div class="mono" style="font-size:11px;color:#737373;">62.3% of raw</div>
            </div>
          </div>

          <div class="funnel-stage">
            <div class="fs-top">
              <span class="fs-name">Stage 02 · User &amp; App PTBs</span>
              <span class="fs-val">1,143,551 TX</span>
            </div>
            <div class="fs-desc">37.7% of raw TX — dominated by automated perps/oracle cranks</div>
          </div>

          <div class="filter-step">
            <div>
              <div class="filter-tag" style="color:#B45309;">FILTER OUT · AUTOMATED PERPS / HFT CRANKS</div>
              <div style="font-size:12px;color:#737373;margin-top:2px;">REAL Markets + Pyth Lazer (99.9% gas-sponsored)</div>
            </div>
            <div style="text-align:right;">
              <div class="filter-num" style="color:#B45309;">−1,137,830 TX</div>
              <div class="mono" style="font-size:11px;color:#B45309;">37.5% of raw</div>
            </div>
          </div>

          <div class="funnel-stage highlight">
            <div class="fs-top">
              <span class="fs-name" style="color:#1E40AF;font-weight:600;">Stage 03 · Isolated Non-HFT Organic Signal</span>
              <span class="fs-val">5,721 TX</span>
            </div>
            <div class="fs-desc">0.19% of raw volume — high-signal economic &amp; enterprise activity</div>
            <div class="organic-split">
              <div class="os-box" style="border-left:2px solid #1E40AF;">
                <div class="mono" style="font-size:11px;color:#1E40AF;">REAL-WORLD &amp; ENTERPRISE</div>
                <div class="mono" style="font-size:19px;font-weight:600;margin:4px 0;">3,430 TX</div>
                <div style="font-size:11.5px;color:#4A4A4A;">60.0% organic · 0.11% raw<br>Notarization, Identity, TuringCerts, TWIN, ObjectID, Salus</div>
              </div>
              <div class="os-box" style="border-left:2px solid #0F766E;">
                <div class="mono" style="font-size:11px;color:#0F766E;">DEFI, STAKING &amp; TRANSFERS</div>
                <div class="mono" style="font-size:19px;font-weight:600;margin:4px 0;">2,291 TX</div>
                <div style="font-size:11.5px;color:#4A4A4A;">40.0% organic · 0.08% raw<br>Native transfers, staking ops &amp; spot DeFi</div>
              </div>
            </div>
          </div>
        </div>

        <div class="pane">
          <div class="pane-title">
            <span>Dedicated 7-Epoch Organic Signal Trend (E578–E584)</span>
            <span>LINEAR ORGANIC AXIS (0 – 7,000 TX)</span>
          </div>
          <div class="chart-box">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <div style="display:flex;gap:24px;font-family:IBM Plex Mono;font-size:12px;">
                <span><span style="display:inline-block;width:16px;height:2px;background:#000000;vertical-align:middle;margin-right:8px;"></span>Total Non-HFT Organic (5,721 TX)</span>
                <span style="color:#1E40AF;"><span style="display:inline-block;width:16px;height:2px;background:#1E40AF;vertical-align:middle;margin-right:8px;"></span>Real-World Enterprise Rails (3,430 TX)</span>
              </div>
              <span class="mono" style="font-size:11.5px;color:#15803D;">+18.7% E578→E584</span>
            </div>

            <svg width="100%" height="430" viewBox="0 0 770 430" fill="none">
              {''.join(grid_svg)}
              <polyline points="{org_pts}" stroke="#000000" stroke-width="2" fill="none"/>
              <polyline points="{rw_pts}" stroke="#1E40AF" stroke-width="2" fill="none"/>
              {''.join(dots_svg)}
              <!-- Direct end callouts -->
              <text x="666" y="{py(5721)+4:.1f}" fill="#000000" font-family="IBM Plex Mono" font-size="11.5" font-weight="600">5,721 TX</text>
              <text x="666" y="{py(5721)+19:.1f}" fill="#737373" font-family="IBM Plex Mono" font-size="10">ALL ORGANIC</text>
              <text x="666" y="{py(3430)+4:.1f}" fill="#1E40AF" font-family="IBM Plex Mono" font-size="11.5" font-weight="600">3,430 TX</text>
              <text x="666" y="{py(3430)+19:.1f}" fill="#1E40AF" font-family="IBM Plex Mono" font-size="10">60.0% SHARE</text>
            </svg>

            <div style="display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid #E2E2E2;padding-top:14px;gap:16px;">
              <div>
                <div class="mono" style="font-size:10.5px;color:#737373;">7-EPOCH PEAK (E581)</div>
                <div class="mono" style="font-size:15px;font-weight:500;margin-top:3px;">6,240 TX <span style="color:#1E40AF;font-size:12px;">(3,710 RW)</span></div>
              </div>
              <div>
                <div class="mono" style="font-size:10.5px;color:#737373;">REAL-WORLD SHARE (E584)</div>
                <div class="mono" style="font-size:15px;font-weight:500;margin-top:3px;color:#1E40AF;">60.0% of Organic</div>
              </div>
              <div>
                <div class="mono" style="font-size:10.5px;color:#737373;">DEFI / TRANSFERS (E584)</div>
                <div class="mono" style="font-size:15px;font-weight:500;margin-top:3px;color:#0F766E;">2,291 TX (40.0%)</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer class="footnote">
        <span>ISOLATION RULE: Separating System (62.3%) and Automated HFT Perps Bots (37.5%) prevents linear-axis collapse of the 5,721 TX/day organic signal.</span>
        <span>IOTA MAINNET · EPOCHS 578–584</span>
      </footer>
    </div>
    """
    return wrap_doc("R03-A 3-Stage Signal Funnel + Organic Trend", css, body)


def build_r03_b() -> str:
    """R03-B: Dual-Scale Tufte Precision Chart (Raw Composition Track + Dedicated Non-HFT Line)."""
    css = """
    .page {
      width: 1600px;
      height: 900px;
      padding: 46px 60px 40px;
      display: flex;
      flex-direction: column;
      background: #FFFFFF;
    }
    .sec-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      padding-bottom: 16px;
      border-bottom: 1px solid #000000;
      margin-bottom: 24px;
    }
    .sec-title {
      margin: 6px 0 0;
      font-size: 30px;
      font-weight: 300;
      letter-spacing: -0.02em;
    }
    .tier-label {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      font-family: var(--mono);
      font-size: 11.5px;
      letter-spacing: 0.08em;
      color: var(--ink-3);
      text-transform: uppercase;
      margin-bottom: 12px;
    }
    .raw-strip {
      border: 1px solid #E2E2E2;
      padding: 18px 24px 16px;
      background: #FAFAFA;
    }
    .raw-legend {
      display: grid;
      grid-template-columns: 1.1fr 1.25fr 1fr 0.85fr;
      gap: 20px;
      margin-top: 14px;
      padding-top: 14px;
      border-top: 1px solid #E8E8E8;
    }
    .rl-k { font-family: var(--mono); font-size: 10.5px; color: var(--ink-3); margin-bottom: 4px; }
    .rl-v { font-family: var(--mono); font-size: 16px; font-weight: 600; color: #000000; }
    .rl-s { font-size: 11.5px; color: var(--ink-2); margin-top: 2px; }

    .zoom-bridge {
      height: 36px;
      width: 100%;
    }
    .organic-tier {
      flex: 1;
      border: 1px solid #000000;
      border-top: 2px solid var(--cobalt);
      padding: 20px 26px 16px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: #FFFFFF;
    }
    .footnote {
      margin-top: 16px;
      display: flex;
      justify-content: space-between;
      font-family: var(--mono);
      font-size: 11px;
      color: var(--ink-3);
    }
    """
    epochs = ["E578", "E579", "E580", "E581", "E582", "E583", "E584"]
    org_vals = [4820, 5110, 4950, 6240, 5490, 5610, 5721]
    rw_vals = [2610, 2840, 2790, 3710, 3190, 3320, 3430]
    defi_vals = [o - r for o, r in zip(org_vals, rw_vals)]  # 2210, 2270, 2160, 2530, 2300, 2290, 2291

    # Full-width SVG chart: viewBox 0 0 1420 310; x in [88, 1138], y in [26, 272] for 0..7000
    def px(i: int) -> float:
        return 88 + i * (1050 / 6)

    def py(v: float) -> float:
        return 272 - (v / 7000.0) * 246.0

    org_pts = " ".join(f"{px(i):.1f},{py(v):.1f}" for i, v in enumerate(org_vals))
    rw_pts = " ".join(f"{px(i):.1f},{py(v):.1f}" for i, v in enumerate(rw_vals))
    defi_pts = " ".join(f"{px(i):.1f},{py(v):.1f}" for i, v in enumerate(defi_vals))

    grid = []
    for tick in [0, 1000, 2000, 3000, 4000, 5000, 6000, 7000]:
        y = py(tick)
        c = "#000000" if tick == 0 else "#F0F0F0"
        grid.append(
            f'<line x1="78" y1="{y:.1f}" x2="1152" y2="{y:.1f}" stroke="{c}" stroke-width="1"/>'
            f'<text x="68" y="{y+4:.1f}" text-anchor="end" fill="#737373" font-family="IBM Plex Mono" font-size="11">{tick:,}</text>'
        )

    nodes = []
    for i, (ep, ov, rv, dv) in enumerate(zip(epochs, org_vals, rw_vals, defi_vals)):
        x = px(i)
        yo, yr, yd = py(ov), py(rv), py(dv)
        is_last = i == len(epochs) - 1
        ov_t = "" if is_last else f'<text x="{x:.1f}" y="{yo-11:.1f}" text-anchor="middle" fill="#000000" font-family="IBM Plex Mono" font-size="11.5" font-weight="600">{ov:,}</text>'
        rv_t = "" if is_last else f'<text x="{x:.1f}" y="{yr-10:.1f}" text-anchor="middle" fill="#1E40AF" font-family="IBM Plex Mono" font-size="11">{rv:,}</text>'
        dv_t = "" if is_last else f'<text x="{x:.1f}" y="{yd+17:.1f}" text-anchor="middle" fill="#0F766E" font-family="IBM Plex Mono" font-size="10.5">{dv:,}</text>'
        nodes.append(
            f'<line x1="{x:.1f}" y1="26" x2="{x:.1f}" y2="272" stroke="#F6F6F6" stroke-width="1"/>'
            f'<rect x="{x-3.5:.1f}" y="{yo-3.5:.1f}" width="7" height="7" fill="#000000"/>'
            f'{ov_t}'
            f'<rect x="{x-3:.1f}" y="{yr-3:.1f}" width="6" height="6" fill="#1E40AF"/>'
            f'{rv_t}'
            f'<rect x="{x-2.5:.1f}" y="{yd-2.5:.1f}" width="5" height="5" fill="#0F766E"/>'
            f'{dv_t}'
            f'<text x="{x:.1f}" y="298" text-anchor="middle" fill="#4A4A4A" font-family="IBM Plex Mono" font-size="12" font-weight="500">{ep}</text>'
        )

    body = f"""
    <div class="page">
      <header class="sec-head">
        <div>
          <div class="idx" style="font-size:13px;color:#737373;">[ 02 ] SIGNAL VS. NOISE · DUAL-SCALE TUFTE PRECISION CHART</div>
          <h1 class="sec-title">Macro Raw Volume Track vs. Magnified Non-HFT Organic Trajectory</h1>
        </div>
        <div class="mono" style="font-size:12px;color:#4A4A4A;">EPOCH 584 · 3,035,416 RAW TX (24H)</div>
      </header>

      <div class="tier-label">
        <span>Tier 01 · Raw Composition Track (Linear Macro Scale: 0 — 3,035,416 TX)</span>
        <span>0.19% ORGANIC SLIVER MAGNIFIED BELOW ↓</span>
      </div>

      <section class="raw-strip">
        <svg width="100%" height="36" viewBox="0 0 1420 36" fill="none">
          <!-- 62.3% = 884.7px, 37.5% = 532.5px, 0.19% = 2.8px (rendered as crisp 6px marker for legibility) -->
          <rect x="0" y="10" width="883" height="10" fill="#D4D4D4"/>
          <rect x="885" y="10" width="525" height="10" fill="#B45309"/>
          <rect x="1412" y="6" width="8" height="18" fill="#1E40AF"/>
          <text x="0" y="34" fill="#4A4A4A" font-family="IBM Plex Mono" font-size="10.5">0%</text>
          <text x="441" y="34" text-anchor="middle" fill="#4A4A4A" font-family="IBM Plex Mono" font-size="10.5">SYSTEM &amp; CONSENSUS: 62.3%</text>
          <text x="1148" y="34" text-anchor="middle" fill="#B45309" font-family="IBM Plex Mono" font-size="10.5">PERPS / HFT CRANKS: 37.5% (99.9% SPONSORED)</text>
          <text x="1420" y="34" text-anchor="end" fill="#1E40AF" font-family="IBM Plex Mono" font-size="10.5" font-weight="600">0.19%</text>
        </svg>

        <div class="raw-legend">
          <div>
            <div class="rl-k">1. SYSTEM &amp; CONSENSUS TX</div>
            <div class="rl-v">1,891,865 TX <span style="font-size:12px;color:#737373;font-weight:400;">(62.3%)</span></div>
            <div class="rl-s">Protocol checkpoints &amp; consensus</div>
          </div>
          <div>
            <div class="rl-k" style="color:#B45309;">2. AUTOMATED PERPS / HFT CRANKS</div>
            <div class="rl-v" style="color:#B45309;">1,137,830 TX <span style="font-size:12px;font-weight:400;">(37.5%)</span></div>
            <div class="rl-s">REAL Markets + Pyth Lazer · 99.9% sponsored</div>
          </div>
          <div>
            <div class="rl-k" style="color:#1E40AF;">3. REAL-WORLD &amp; ENTERPRISE RAILS</div>
            <div class="rl-v" style="color:#1E40AF;">3,430 TX <span style="font-size:12px;font-weight:400;">(0.11% raw · 60.0% org.)</span></div>
            <div class="rl-s">Notarization, Identity, TuringCerts, TWIN, ObjectID, Salus</div>
          </div>
          <div>
            <div class="rl-k" style="color:#0F766E;">4. DEFI, STAKING &amp; TRANSFERS</div>
            <div class="rl-v" style="color:#0F766E;">2,291 TX <span style="font-size:12px;font-weight:400;">(0.08% raw · 40.0% org.)</span></div>
            <div class="rl-s">Spot DeFi, delegation &amp; native transfers</div>
          </div>
        </div>
      </section>

      <!-- Visual magnification connector -->
      <svg class="zoom-bridge" viewBox="0 0 1480 36" preserveAspectRatio="none" fill="none">
        <line x1="1450" y1="0" x2="1480" y2="36" stroke="#1E40AF" stroke-width="1" stroke-dasharray="3 3"/>
        <line x1="1442" y1="0" x2="0" y2="36" stroke="#1E40AF" stroke-width="1" stroke-dasharray="3 3"/>
        <rect x="460" y="7" width="560" height="22" fill="#FFFFFF"/>
        <text x="740" y="22" text-anchor="middle" fill="#1E40AF" font-family="IBM Plex Mono" font-size="11" letter-spacing="0.06em">526× VERTICAL SCALE EXPANSION · NON-HFT ORGANIC SIGNAL (5,721 TX / 24H)</text>
      </svg>

      <section class="organic-tier">
        <div class="tier-label" style="margin-bottom:4px;">
          <span style="color:#000000;font-weight:600;">Tier 02 · Dedicated Non-HFT Organic Trajectory (E578 → E584 · Scale: 0 — 7,000 TX)</span>
          <span style="color:#1E40AF;">NON-HFT ORGANIC = 5,721 TX (60.0% REAL-WORLD)</span>
        </div>

        <svg width="100%" height="316" viewBox="0 0 1420 316" fill="none">
          {''.join(grid)}
          <polyline points="{org_pts}" stroke="#000000" stroke-width="2" fill="none"/>
          <polyline points="{rw_pts}" stroke="#1E40AF" stroke-width="2" fill="none"/>
          <polyline points="{defi_pts}" stroke="#0F766E" stroke-width="1.6" stroke-dasharray="5 3" fill="none"/>
          {''.join(nodes)}

          <!-- Right-margin Tufte direct labels -->
          <text x="1168" y="{py(5721)+4:.1f}" fill="#000000" font-family="IBM Plex Mono" font-size="11.5" font-weight="600">5,721 TX · TOTAL ORGANIC</text>
          <text x="1168" y="{py(3430)+4:.1f}" fill="#1E40AF" font-family="IBM Plex Mono" font-size="11.5" font-weight="600">3,430 TX · REAL-WORLD (60%)</text>
          <text x="1168" y="{py(2291)+4:.1f}" fill="#0F766E" font-family="IBM Plex Mono" font-size="11.5" font-weight="600">2,291 TX · DEFI / NATIVE (40%)</text>
        </svg>
      </section>

      <footer class="footnote">
        <span>DUAL-SCALE DESIGN: Macro track retains raw volume truth (3,035,416 TX) while Tier 02 preserves high-resolution organic trends without crushing signal to 0px.</span>
        <span>EPOCHS 578–584 · IOTA MAINNET</span>
      </footer>
    </div>
    """
    return wrap_doc("R03-B Dual-Scale Tufte Precision Chart", css, body)


# ---------------------------------------------------------------------------
# ROUND 04 — Real-World Adoption & Package Attribution
# ---------------------------------------------------------------------------

ADOPTION_ROWS = [
    {
        "name": "IOTA Notarization",
        "sub": "Shared Rail · incl. IncucaiID Argentina",
        "sector": "Shared Enterprise Rail",
        "tx": "616,341 TX",
        "tx_num": 616341,
        "sponsor": "95.0%",
        "sponsor_num": 95.0,
        "status": "[ LIVE · VERIFIED ]",
        "cls": "tag-verified",
        "kind": "rw",
        "spark": [12, 14, 13, 19, 16, 17, 18],
    },
    {
        "name": "TuringCerts",
        "sub": "Turing Space",
        "sector": "Verifiable Credentials",
        "tx": "468,151 TX",
        "tx_num": 468151,
        "sponsor": "99.4%",
        "sponsor_num": 99.4,
        "status": "[ LIVE · VERIFIED ]",
        "cls": "tag-verified",
        "kind": "rw",
        "spark": [14, 15, 16, 18, 17, 18, 19],
    },
    {
        "name": "IOTA Identity",
        "sub": "Shared DID · incl. IncucaiID",
        "sector": "Digital Identity / DID",
        "tx": "284,361 TX",
        "tx_num": 284361,
        "sponsor": "100.0%",
        "sponsor_num": 100.0,
        "status": "[ LIVE · VERIFIED ]",
        "cls": "tag-verified",
        "kind": "rw",
        "spark": [11, 13, 12, 16, 15, 15, 16],
    },
    {
        "name": "TWIN ImmutableProof",
        "sub": "Global Trade / ADAPT",
        "sector": "Trade Infrastructure",
        "tx": "6,036 TX",
        "tx_num": 6036,
        "sponsor": "94.2%",
        "sponsor_num": 94.2,
        "status": "[ LIVE · VERIFIED ]",
        "cls": "tag-verified",
        "kind": "rw",
        "spark": [6, 8, 9, 13, 12, 14, 16],
    },
    {
        "name": "ObjectID",
        "sub": "GS1 Digital Twins",
        "sector": "Product Identity",
        "tx": "1,705 TX",
        "tx_num": 1705,
        "sponsor": "96.1%",
        "sponsor_num": 96.1,
        "status": "[ LIVE · VERIFIED ]",
        "cls": "tag-verified",
        "kind": "rw",
        "spark": [5, 7, 6, 10, 9, 11, 13],
    },
    {
        "name": "Salus Platform",
        "sub": "30 batch pkgs · 0x4876…",
        "sector": "Critical Minerals RWA",
        "tx": "97 TX",
        "tx_num": 97,
        "sponsor": "88.5%",
        "sponsor_num": 88.5,
        "status": "[ LIVE · VERIFIED ]",
        "cls": "tag-verified",
        "kind": "rw",
        "spark": [2, 3, 2, 5, 6, 8, 9],
    },
    {
        "name": "REAL Markets",
        "sub": "Perps DEX · 2 instances",
        "sector": "Automated Perps / HFT",
        "tx": "1,885,182 TX",
        "tx_note": "99.5% 24h PTBs",
        "tx_num": 1885182,
        "sponsor": "99.9%",
        "sponsor_num": 99.9,
        "status": "[ BOT-HEAVY ]",
        "cls": "tag-bot",
        "kind": "bot",
        "spark": [18, 13, 19, 15, 20, 14, 19],
    },
    {
        "name": "Orobo / Siemens",
        "sub": "EU DPP / AAS Pilots",
        "sector": "Digital Product Passports",
        "tx": "0 dedicated pkgs",
        "tx_num": 0,
        "sponsor": "Shared / Pilot",
        "sponsor_num": None,
        "status": "[ WATCHLIST ]",
        "cls": "tag-watch",
        "kind": "watch",
        "spark": None,
    },
]


def build_r04_a() -> str:
    """R04-A: Full-Width Swiss Ledger + 2px Proportion Rules."""
    css = """
    .page {
      width: 1600px;
      height: 900px;
      padding: 46px 60px 40px;
      display: flex;
      flex-direction: column;
      background: #FFFFFF;
    }
    .sec-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      padding-bottom: 16px;
      border-bottom: 1px solid #000000;
    }
    .sec-title {
      margin: 6px 0 0;
      font-size: 29px;
      font-weight: 300;
      letter-spacing: -0.02em;
    }
    .kpi-ribbon {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      border-bottom: 1px solid #E2E2E2;
      background: #FAFAFA;
      padding: 14px 20px;
      margin-bottom: 18px;
    }
    .kr-item { border-right: 1px solid #E2E2E2; padding: 0 18px; }
    .kr-item:first-child { padding-left: 0; }
    .kr-item:last-child { border-right: none; }
    .kr-k { font-family: var(--mono); font-size: 10.5px; color: var(--ink-3); letter-spacing: 0.07em; }
    .kr-v { font-family: var(--mono); font-size: 17px; font-weight: 600; margin-top: 3px; }

    table.ledger {
      width: 100%;
      border-collapse: collapse;
      flex: 1;
    }
    table.ledger th {
      text-align: left;
      font-family: var(--mono);
      font-size: 11px;
      font-weight: 500;
      color: var(--ink-3);
      letter-spacing: 0.08em;
      text-transform: uppercase;
      padding: 10px 12px 12px;
      border-bottom: 1px solid #000000;
    }
    table.ledger th:first-child, table.ledger td:first-child { padding-left: 0; }
    table.ledger th:last-child, table.ledger td:last-child { padding-right: 0; text-align: right; }
    table.ledger td {
      padding: 13px 12px;
      border-bottom: 1px solid #E2E2E2;
      vertical-align: middle;
    }
    table.ledger tr.row-bot { background: #FFFDF9; }
    table.ledger tr.row-watch td { color: #737373; }
    .proj-name { font-size: 15px; font-weight: 500; color: #000000; }
    .row-watch .proj-name { color: #4A4A4A; }
    .proj-sub { font-family: var(--mono); font-size: 11.5px; color: var(--ink-3); margin-top: 3px; }
    .sector-txt { font-size: 13.5px; color: var(--ink-2); }
    .tx-wrap {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 280px;
    }
    .tx-line {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      font-family: var(--mono);
      font-size: 14px;
      font-weight: 500;
    }
    .prop-track {
      width: 100%;
      height: 2px;
      background: #ECECEC;
      position: relative;
    }
    .prop-fill {
      height: 2px;
      background: var(--cobalt);
    }
    .prop-fill.bot {
      background: repeating-linear-gradient(90deg, #B45309 0 6px, transparent 6px 9px);
      width: 100%;
    }
    .footnote {
      margin-top: 14px;
      display: flex;
      justify-content: space-between;
      font-family: var(--mono);
      font-size: 11px;
      color: var(--ink-3);
    }
    """
    max_rw = 616341.0
    rows_html = []
    for idx, r in enumerate(ADOPTION_ROWS, start=1):
        row_cls = "row-bot" if r["kind"] == "bot" else ("row-watch" if r["kind"] == "watch" else "")
        if r["kind"] == "rw":
            pct = max(2.2, (r["tx_num"] / max_rw) * 100.0)
            share_lbl = f"{(r['tx_num'] / 1376691.0) * 100:.1f}% RW"
            bar_html = f'<div class="prop-track"><div class="prop-fill" style="width:{pct:.1f}%;"></div></div>'
        elif r["kind"] == "bot":
            share_lbl = "99.5% 24h PTBs"
            bar_html = '<div class="prop-track"><div class="prop-fill bot"></div></div>'
        else:
            share_lbl = "Shared rails"
            bar_html = '<div class="prop-track" style="background:transparent;border-top:1px dashed #D4D4D4;"></div>'

        rows_html.append(f"""
        <tr class="{row_cls}">
          <td style="width:76px;white-space:nowrap;color:#737373;font-size:13px;" class="idx">[ 0{idx} ]</td>
          <td style="width:330px;">
            <div class="proj-name">{r['name']}</div>
            <div class="proj-sub">{r['sub']}</div>
          </td>
          <td style="width:230px;" class="sector-txt">{r['sector']}</td>
          <td style="width:360px;">
            <div class="tx-wrap">
              <div class="tx-line">
                <span style="{'color:#B45309;' if r['kind']=='bot' else ''}">{r['tx']}</span>
                <span style="font-size:11px;color:{'#B45309' if r['kind']=='bot' else '#737373'};font-weight:400;">{share_lbl}</span>
              </div>
              {bar_html}
            </div>
          </td>
          <td style="width:150px;text-align:right;" class="mono">{r['sponsor']}</td>
          <td style="width:190px;"><span class="tag-badge {r['cls']}">{r['status']}</span></td>
        </tr>
        """)

    body = f"""
    <div class="page">
      <header class="sec-head">
        <div>
          <div class="idx" style="font-size:13px;color:#737373;">[ 03 ] REAL-WORLD ADOPTION &amp; PACKAGE ATTRIBUTION</div>
          <h1 class="sec-title">Verified IOTA Mainnet Package Registry &amp; Sponsorship Ledger</h1>
        </div>
        <div class="mono" style="font-size:12px;color:#4A4A4A;">8 TRACKED ENTITIES · EPOCH 585</div>
      </header>

      <div class="kpi-ribbon">
        <div class="kr-item"><div class="kr-k">VERIFIED REAL-WORLD TX</div><div class="kr-v" style="color:#1E40AF;">1,376,691 TX <span style="font-size:12px;color:#737373;font-weight:400;">(6 projects)</span></div></div>
        <div class="kr-item"><div class="kr-k">GAS-SPONSORED ADOPTION</div><div class="kr-v" style="color:#0F766E;">95.5% AVG <span style="font-size:12px;color:#737373;font-weight:400;">(Gasless UX)</span></div></div>
        <div class="kr-item"><div class="kr-k">ISOLATED BOT-HEAVY PERPS</div><div class="kr-v" style="color:#B45309;">1,885,182 TX <span style="font-size:12px;font-weight:400;">(REAL Markets)</span></div></div>
        <div class="kr-item"><div class="kr-k">PILOT WATCHLIST</div><div class="kr-v">1 ENTITY <span style="font-size:12px;color:#737373;font-weight:400;">(Orobo / Siemens)</span></div></div>
      </div>

      <table class="ledger">
        <thead>
          <tr>
            <th>IDX</th>
            <th>Project / Package</th>
            <th>Sector</th>
            <th>Cumulative Mainnet TX &amp; 2px Proportion Rule</th>
            <th style="text-align:right;">Sponsored %</th>
            <th style="text-align:right;">Attribution Status</th>
          </tr>
        </thead>
        <tbody>
          {''.join(rows_html)}
        </tbody>
      </table>

      <footer class="footnote">
        <span>PROPORTION SCALE: Solid 2px Cobalt rules scale to Verified Real-World leader (IOTA Notarization = 616,341 TX). Dashed Ochre isolates Bot-Heavy HFT volume.</span>
        <span>SOURCE: VERIFIED MOVE PACKAGE REGISTRY · IOTA MAINNET</span>
      </footer>
    </div>
    """
    return wrap_doc("R04-A Full-Width Swiss Adoption Ledger", css, body)


def build_r04_c() -> str:
    """R04-C: Compact Matrix + Inline 7d Sparklines + Gasless Sponsor Meter."""
    css = """
    .page {
      width: 1600px;
      height: 900px;
      padding: 46px 60px 40px;
      display: flex;
      flex-direction: column;
      background: #FFFFFF;
    }
    .sec-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      padding-bottom: 16px;
      border-bottom: 1px solid #000000;
      margin-bottom: 20px;
    }
    .sec-title {
      margin: 6px 0 0;
      font-size: 29px;
      font-weight: 300;
      letter-spacing: -0.02em;
    }
    table.matrix {
      width: 100%;
      border-collapse: collapse;
      flex: 1;
    }
    table.matrix th {
      text-align: left;
      font-family: var(--mono);
      font-size: 10.5px;
      font-weight: 500;
      color: var(--ink-3);
      letter-spacing: 0.08em;
      text-transform: uppercase;
      padding: 10px 10px 12px;
      border-bottom: 1px solid #000000;
    }
    table.matrix th:first-child, table.matrix td:first-child { padding-left: 0; }
    table.matrix th:last-child, table.matrix td:last-child { padding-right: 0; text-align: right; }
    table.matrix td {
      padding: 14px 10px;
      border-bottom: 1px solid #E2E2E2;
      vertical-align: middle;
    }
    table.matrix tr.bot-row { background: #FFFDF9; }
    table.matrix tr.watch-row { background: #FAFAFA; }
    .p-name { font-size: 14.5px; font-weight: 500; color: #000000; }
    .watch-row .p-name { color: #525252; }
    .p-sub { font-family: var(--mono); font-size: 11px; color: var(--ink-3); margin-top: 3px; }
    .sponsor-cell {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .meter-track {
      width: 104px;
      height: 2px;
      background: #E5E5E5;
      position: relative;
      flex-shrink: 0;
    }
    .meter-fill {
      height: 2px;
      background: var(--teal);
    }
    .meter-fill.bot { background: var(--ochre); }
    .summary-bar {
      margin-top: 18px;
      padding: 14px 20px;
      border-top: 1px solid #000000;
      border-bottom: 1px solid #E2E2E2;
      background: #FAFAFA;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-family: var(--mono);
      font-size: 11.5px;
      color: var(--ink-2);
    }
    """
    rows = []
    for r in ADOPTION_ROWS:
        if r["spark"] is not None:
            pts = " ".join(
                f"{4 + i * 16},{22 - v}" for i, v in enumerate(r["spark"])
            )
            stroke = "#B45309" if r["kind"] == "bot" else "#1E40AF"
            spark_svg = (
                f'<svg width="108" height="26" viewBox="0 0 108 26" fill="none">'
                f'<line x1="0" y1="24" x2="108" y2="24" stroke="#EFEFEF" stroke-width="1"/>'
                f'<polyline points="{pts}" stroke="{stroke}" stroke-width="1.8" fill="none"/>'
                f'<rect x="98" y="{22 - r["spark"][-1] - 2}" width="4" height="4" fill="{stroke}"/>'
                f'</svg>'
            )
        else:
            spark_svg = (
                '<svg width="108" height="26" viewBox="0 0 108 26" fill="none">'
                '<line x1="4" y1="15" x2="104" y2="15" stroke="#BDBDBD" stroke-width="1" stroke-dasharray="3 3"/>'
                '</svg>'
            )

        if r["sponsor_num"] is not None:
            fill_cls = "meter-fill bot" if r["kind"] == "bot" else "meter-fill"
            sponsor_html = (
                f'<div class="sponsor-cell">'
                f'<div class="meter-track"><div class="{fill_cls}" style="width:{r["sponsor_num"]}%;"></div></div>'
                f'<span class="mono" style="font-size:13px;font-weight:500;min-width:54px;text-align:right;">{r["sponsor"]}</span>'
                f'</div>'
            )
        else:
            sponsor_html = '<span class="mono" style="font-size:12px;color:#737373;">Shared / Pilot</span>'

        tx_note = f'<div class="mono" style="font-size:10.5px;color:#B45309;margin-top:2px;">{r["tx_note"]}</div>' if "tx_note" in r else ""
        tr_cls = "bot-row" if r["kind"] == "bot" else ("watch-row" if r["kind"] == "watch" else "")
        rows.append(f"""
        <tr class="{tr_cls}">
          <td style="width:330px;">
            <div class="p-name">{r['name']}</div>
            <div class="p-sub">{r['sub']}</div>
          </td>
          <td style="width:210px;font-size:13px;color:#4A4A4A;">{r['sector']}</td>
          <td style="width:190px;text-align:right;">
            <div class="mono" style="font-size:14px;font-weight:500;{'color:#B45309;' if r['kind']=='bot' else ''}">{r['tx']}</div>
            {tx_note}
          </td>
          <td style="width:140px;padding-left:28px;">{spark_svg}</td>
          <td style="width:210px;">{sponsor_html}</td>
          <td style="width:185px;"><span class="tag-badge {r['cls']}">{r['status']}</span></td>
        </tr>
        """)

    body = f"""
    <div class="page">
      <header class="sec-head">
        <div>
          <div class="idx" style="font-size:13px;color:#737373;">[ 03 ] REAL-WORLD ADOPTION · COMPACT TELEMETRY MATRIX</div>
          <h1 class="sec-title">Package Attribution, 7-Epoch Cadence &amp; Gasless Sponsorship Meter</h1>
        </div>
        <div class="mono" style="font-size:12px;color:#4A4A4A;">IOTA MAINNET · EPOCH 578–584 SPARKLINES</div>
      </header>

      <table class="matrix">
        <thead>
          <tr>
            <th>Project / Package</th>
            <th>Sector</th>
            <th style="text-align:right;">Cumulative Mainnet TX</th>
            <th style="padding-left:28px;">7-Epoch Spark</th>
            <th>Gasless Sponsor Meter</th>
            <th style="text-align:right;">Status</th>
          </tr>
        </thead>
        <tbody>
          {''.join(rows)}
        </tbody>
      </table>

      <footer class="summary-bar">
        <span><strong style="color:#000000;">GASLESS ENTERPRISE SIGNAL:</strong> 88.5% – 100.0% of verified Real-World TX execute via gas sponsorship (zero end-user token friction).</span>
        <span>6 VERIFIED REAL-WORLD · 1 BOT-HEAVY · 1 WATCHLIST</span>
      </footer>
    </div>
    """
    return wrap_doc("R04-C Compact Matrix + Sparklines + Sponsor Meter", css, body)


# ---------------------------------------------------------------------------
# ROUND 05 — Exchange Inflows / Outflows & Netflow Panel
# ---------------------------------------------------------------------------

def build_r05_b() -> str:
    """R05-B: 60/40 Split (14d Stem Plot + 6-Exchange Coverage Ledger)."""
    css = """
    .page {
      width: 1600px;
      height: 900px;
      padding: 44px 58px 38px;
      display: flex;
      flex-direction: column;
      background: #FFFFFF;
    }
    .sec-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      padding-bottom: 16px;
      border-bottom: 1px solid #000000;
    }
    .sec-title {
      margin: 6px 0 0;
      font-size: 29px;
      font-weight: 300;
      letter-spacing: -0.02em;
    }
    .agg-strip {
      display: grid;
      grid-template-columns: 1.4fr 1fr 1fr 1.15fr;
      border-bottom: 1px solid #E2E2E2;
      padding: 18px 0;
      margin-bottom: 24px;
    }
    .as-cell {
      padding: 0 24px;
      border-right: 1px solid #E2E2E2;
    }
    .as-cell:first-child { padding-left: 0; }
    .as-cell:last-child { border-right: none; padding-right: 0; }
    .as-k { font-family: var(--mono); font-size: 10.5px; color: var(--ink-3); letter-spacing: 0.08em; }
    .as-v { font-family: var(--mono); font-size: 22px; font-weight: 600; margin-top: 5px; }
    .as-s { font-size: 12px; color: var(--ink-2); margin-top: 3px; }

    .split {
      flex: 1;
      display: grid;
      grid-template-columns: 1.12fr 1.05fr;
      gap: 34px;
      min-height: 0;
    }
    .chart-pane {
      border: 1px solid #E2E2E2;
      padding: 20px 24px 16px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .pane-head {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-bottom: 12px;
    }
    .pane-k {
      font-family: var(--mono);
      font-size: 11px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--ink-2);
      font-weight: 600;
    }
    .ledger-pane {
      display: flex;
      flex-direction: column;
    }
    table.cex {
      width: 100%;
      border-collapse: collapse;
      flex: 1;
    }
    table.cex th {
      text-align: left;
      font-family: var(--mono);
      font-size: 10px;
      letter-spacing: 0.08em;
      color: var(--ink-3);
      text-transform: uppercase;
      padding: 0 6px 10px;
      border-bottom: 1px solid #000000;
    }
    table.cex th:first-child, table.cex td:first-child { padding-left: 0; }
    table.cex th:last-child, table.cex td:last-child { padding-right: 0; text-align: right; }
    table.cex td {
      padding: 13px 6px;
      border-bottom: 1px solid #E2E2E2;
      vertical-align: middle;
    }
    table.cex tr.pending td { color: #737373; background: #FCFCFC; }
    .ex-name { font-size: 14.5px; font-weight: 500; color: #000000; }
    .pending .ex-name { color: #525252; }
    .ex-sub { font-family: var(--mono); font-size: 10.5px; color: var(--ink-3); margin-top: 2px; }

    .coverage-footer {
      margin-top: 20px;
      border-top: 1px solid #000000;
      border-bottom: 1px solid #E2E2E2;
      background: #FAFAFA;
      padding: 12px 18px;
      font-family: var(--mono);
      font-size: 11.5px;
      color: #000000;
      letter-spacing: 0.04em;
      display: flex;
      justify-content: space-between;
    }
    """
    # 14d netflow stem data (in IOTA, ending at verified -2,350,000 IOTA)
    days = [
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
    # SVG viewBox 0 0 760 365; zero line at y=168; range +4M (y=28) to -4M (y=308) -> 35px per 1M
    zero_y = 168.0
    scale = 140.0 / 4000000.0

    grid = []
    for tick_m, lbl in [(4, "+4,000,000"), (2, "+2,000,000"), (0, "0 IOTA"), (-2, "-2,000,000"), (-4, "-4,000,000")]:
        y = zero_y - tick_m * 1000000 * scale
        stroke = "#000000" if tick_m == 0 else "#EFEFEF"
        sw = "1.2" if tick_m == 0 else "1"
        grid.append(
            f'<line x1="94" y1="{y:.1f}" x2="744" y2="{y:.1f}" stroke="{stroke}" stroke-width="{sw}"/>'
            f'<text x="84" y="{y+4:.1f}" text-anchor="end" fill="{ "#000000" if tick_m == 0 else "#737373" }" font-family="IBM Plex Mono" font-size="10.5">{lbl}</text>'
        )

    stems = []
    for i, (d, val) in enumerate(days):
        x = 122 + i * 46.5
        y = zero_y - val * scale
        col = "#DC2626" if val > 0 else "#15803D"
        is_last = i == len(days) - 1
        sw = "2.5" if is_last else "2"
        stems.append(
            f'<line x1="{x:.1f}" y1="{zero_y:.1f}" x2="{x:.1f}" y2="{y:.1f}" stroke="{col}" stroke-width="{sw}"/>'
            f'<rect x="{x-3.5:.1f}" y="{y-3.5:.1f}" width="7" height="7" fill="{col}"/>'
            f'<text x="{x:.1f}" y="336" text-anchor="middle" fill="{ "#000000" if is_last else "#737373" }" font-family="IBM Plex Mono" font-size="10.5" font-weight="{ "600" if is_last else "400" }">{d}</text>'
        )
        if is_last:
            stems.append(
                f'<text x="{x-8:.1f}" y="{y+18:.1f}" text-anchor="end" fill="#15803D" font-family="IBM Plex Mono" font-size="11.5" font-weight="600">-2,350,000 IOTA</text>'
            )

    body = f"""
    <div class="page">
      <header class="sec-head">
        <div>
          <div class="idx" style="font-size:13px;color:#737373;">[ 04 ] EXCHANGE INFLOWS, OUTFLOWS &amp; NETFLOW · 60/40 SPLIT</div>
          <h1 class="sec-title">Verified On-Chain CEX Reserves &amp; 14-Day Netflow Stem Telemetry</h1>
        </div>
        <div class="mono" style="font-size:12px;color:#4A4A4A;">2 / 6 EXCHANGES VERIFIED · 4 WALLETS</div>
      </header>

      <section class="agg-strip">
        <div class="as-cell">
          <div class="as-k">VERIFIED LIQUID CEX RESERVES</div>
          <div class="as-v">59,929,803 <span style="font-size:13px;color:#737373;font-weight:400;">IOTA</span></div>
          <div class="as-s">1.25% of circulating supply · 2 / 6 exchanges</div>
        </div>
        <div class="as-cell">
          <div class="as-k">24H TRACKED INFLOWS</div>
          <div class="as-v" style="color:#DC2626;">+5,960,000 <span style="font-size:13px;font-weight:400;">IOTA</span></div>
          <div class="as-s">Deposits into verified CEX wallets</div>
        </div>
        <div class="as-cell">
          <div class="as-k">24H TRACKED OUTFLOWS</div>
          <div class="as-v" style="color:#15803D;">-8,310,000 <span style="font-size:13px;font-weight:400;">IOTA</span></div>
          <div class="as-s">Withdrawals from verified CEX wallets</div>
        </div>
        <div class="as-cell">
          <div class="as-k">24H AGGREGATE NETFLOW</div>
          <div class="as-v" style="color:#15803D;">-2,350,000 <span style="font-size:13px;font-weight:400;">IOTA</span></div>
          <div class="as-s">Net Outflow (KuCoin + Gate.io)</div>
        </div>
      </section>

      <section class="split">
        <div class="chart-pane">
          <div class="pane-head">
            <span class="pane-k">14-Day Aggregate Verified Netflow Stem Plot (IOTA)</span>
            <span class="mono" style="font-size:11px;color:#737373;">
              <span style="color:#DC2626;">■ INFLOW (+)</span> &nbsp; <span style="color:#15803D;">■ OUTFLOW (−)</span>
            </span>
          </div>

          <svg width="100%" height="365" viewBox="0 0 760 365" fill="none">
            {''.join(grid)}
            {''.join(stems)}
            <text x="102" y="20" fill="#DC2626" font-family="IBM Plex Mono" font-size="10">↑ NET EXCHANGE INFLOW (SELL-SIDE LIQUIDITY)</text>
            <text x="102" y="356" fill="#15803D" font-family="IBM Plex Mono" font-size="10">↓ NET EXCHANGE OUTFLOW (SELF-CUSTODY / STAKING)</text>
          </svg>

          <div style="border-top:1px solid #EFEFEF;padding-top:10px;display:flex;justify-content:space-between;font-family:IBM Plex Mono;font-size:11px;color:#737373;">
            <span>SCOPE: KuCoin (3 wallets) + Gate.io (1 wallet)</span>
            <span>UNIT: STRICT NATIVE IOTA</span>
          </div>
        </div>

        <div class="ledger-pane">
          <div class="pane-head">
            <span class="pane-k">6-Exchange Coverage Ledger</span>
            <span class="mono" style="font-size:11px;color:#737373;">2 VERIFIED · 4 PENDING</span>
          </div>
          <table class="cex">
            <thead>
              <tr>
                <th>Exchange</th>
                <th style="text-align:right;">Liquid Reserve</th>
                <th style="text-align:right;">24h Netflow</th>
                <th style="text-align:right;">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <div class="ex-name">KuCoin</div>
                  <div class="ex-sub">3 wallets · +4,120,000 / -6,890,000 IOTA</div>
                </td>
                <td style="text-align:right;white-space:nowrap;font-size:12.5px;" class="mono">45,866,287 IOTA</td>
                <td style="text-align:right;white-space:nowrap;font-size:12.5px;color:#15803D;font-weight:600;" class="mono">-2,770,000 IOTA</td>
                <td style="white-space:nowrap;"><span class="tag-badge tag-verified">[ VERIFIED ]</span></td>
              </tr>
              <tr>
                <td>
                  <div class="ex-name">Gate.io</div>
                  <div class="ex-sub">1 wallet · +1,840,000 / -1,420,000 IOTA</div>
                </td>
                <td style="text-align:right;white-space:nowrap;font-size:12.5px;" class="mono">14,063,516 IOTA</td>
                <td style="text-align:right;white-space:nowrap;font-size:12.5px;color:#DC2626;font-weight:600;" class="mono">+420,000 IOTA</td>
                <td style="white-space:nowrap;"><span class="tag-badge tag-verified">[ VERIFIED ]</span></td>
              </tr>
              <tr class="pending">
                <td>
                  <div class="ex-name">Binance</div>
                  <div class="ex-sub">Validator 131,484,050 IOTA excluded</div>
                </td>
                <td colspan="2" style="text-align:right;" class="mono">Hot/Cold seed pending</td>
                <td><span class="tag-badge tag-pending">[ SEED PENDING ]</span></td>
              </tr>
              <tr class="pending">
                <td>
                  <div class="ex-name">OKX</div>
                  <div class="ex-sub">Mainnet cluster attribution</div>
                </td>
                <td colspan="2" style="text-align:right;" class="mono">Hot/Cold seed pending</td>
                <td><span class="tag-badge tag-pending">[ SEED PENDING ]</span></td>
              </tr>
              <tr class="pending">
                <td>
                  <div class="ex-name">Bitfinex</div>
                  <div class="ex-sub">Mainnet cluster attribution</div>
                </td>
                <td colspan="2" style="text-align:right;" class="mono">Hot/Cold seed pending</td>
                <td><span class="tag-badge tag-pending">[ SEED PENDING ]</span></td>
              </tr>
              <tr class="pending">
                <td>
                  <div class="ex-name">Upbit</div>
                  <div class="ex-sub">Mainnet cluster attribution</div>
                </td>
                <td colspan="2" style="text-align:right;" class="mono">Hot/Cold seed pending</td>
                <td><span class="tag-badge tag-pending">[ SEED PENDING ]</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <footer class="coverage-footer">
        <span>2 / 6 MAJOR EXCHANGES VERIFIED · 59,929,803 IOTA TRACKED · IN-HOUSE HOT↔COLD EXCLUDED · GAS-SPONSOR SWEEP DETECTION READY</span>
        <span>TRANSPARENT COVERAGE</span>
      </footer>
    </div>
    """
    return wrap_doc("R05-B 60/40 Split Stem Plot + Exchange Ledger", css, body)


def build_r05_c() -> str:
    """R05-C: Unified Mirror-Flow Balance Table with Reserve Bars."""
    css = """
    .page {
      width: 1600px;
      height: 900px;
      padding: 44px 58px 38px;
      display: flex;
      flex-direction: column;
      background: #FFFFFF;
    }
    .sec-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      padding-bottom: 16px;
      border-bottom: 1px solid #000000;
    }
    .sec-title {
      margin: 6px 0 0;
      font-size: 29px;
      font-weight: 300;
      letter-spacing: -0.02em;
    }
    .summary-row {
      display: grid;
      grid-template-columns: 1.35fr 1fr 1fr 1.15fr;
      background: #FAFAFA;
      border-bottom: 1px solid #E2E2E2;
      padding: 16px 20px;
      margin-bottom: 22px;
    }
    .sr-c { border-right: 1px solid #E2E2E2; padding: 0 20px; }
    .sr-c:first-child { padding-left: 0; }
    .sr-c:last-child { border-right: none; }
    .sr-k { font-family: var(--mono); font-size: 10.5px; color: var(--ink-3); letter-spacing: 0.08em; }
    .sr-v { font-family: var(--mono); font-size: 20px; font-weight: 600; margin-top: 4px; }

    table.mirror {
      width: 100%;
      border-collapse: collapse;
      flex: 1;
    }
    table.mirror th {
      text-align: left;
      font-family: var(--mono);
      font-size: 10.5px;
      letter-spacing: 0.08em;
      color: var(--ink-3);
      text-transform: uppercase;
      padding: 10px 10px 12px;
      border-bottom: 1px solid #000000;
    }
    table.mirror th:first-child, table.mirror td:first-child { padding-left: 0; }
    table.mirror th:last-child, table.mirror td:last-child { padding-right: 0; text-align: right; }
    table.mirror td {
      padding: 16px 10px;
      border-bottom: 1px solid #E2E2E2;
      vertical-align: middle;
    }
    table.mirror tr.pending td { color: #737373; background: #FCFCFC; }
    .ex-name { font-size: 15px; font-weight: 500; color: #000000; }
    .pending .ex-name { color: #525252; }
    .ex-sub { font-family: var(--mono); font-size: 11px; color: var(--ink-3); margin-top: 3px; }
    .res-track {
      width: 220px;
      height: 2px;
      background: #E8E8E8;
      margin-top: 7px;
    }
    .res-fill {
      height: 2px;
      background: var(--cobalt);
    }
    .coverage-footer {
      margin-top: 20px;
      border-top: 1px solid #000000;
      border-bottom: 1px solid #E2E2E2;
      background: #FAFAFA;
      padding: 13px 18px;
      font-family: var(--mono);
      font-size: 11.5px;
      color: #000000;
      letter-spacing: 0.04em;
      display: flex;
      justify-content: space-between;
    }
    """
    # Mirror flow SVG helper (center x=200; max flow = 7,000,000 IOTA -> 180px)
    def mirror_svg(out_iota: int, in_iota: int) -> str:
        out_w = (out_iota / 7500000.0) * 175.0
        in_w = (in_iota / 7500000.0) * 175.0
        return f"""
        <svg width="410" height="36" viewBox="0 0 410 36" fill="none">
          <line x1="205" y1="2" x2="205" y2="34" stroke="#000000" stroke-width="1"/>
          <line x1="12" y1="18" x2="398" y2="18" stroke="#EFEFEF" stroke-width="1"/>
          <line x1="{205 - out_w:.1f}" y1="18" x2="205" y2="18" stroke="#15803D" stroke-width="2.5"/>
          <rect x="{205 - out_w - 3:.1f}" y="15" width="6" height="6" fill="#15803D"/>
          <line x1="205" y1="18" x2="{205 + in_w:.1f}" y2="18" stroke="#DC2626" stroke-width="2.5"/>
          <rect x="{205 + in_w - 3:.1f}" y="15" width="6" height="6" fill="#DC2626"/>
          <text x="195" y="10" text-anchor="end" fill="#15803D" font-family="IBM Plex Mono" font-size="10.5">-{out_iota:,} IOTA</text>
          <text x="215" y="10" text-anchor="start" fill="#DC2626" font-family="IBM Plex Mono" font-size="10.5">+{in_iota:,} IOTA</text>
        </svg>
        """

    pending_track = """
    <svg width="410" height="24" viewBox="0 0 410 24" fill="none">
      <line x1="205" y1="3" x2="205" y2="21" stroke="#CCCCCC" stroke-width="1"/>
      <line x1="30" y1="12" x2="380" y2="12" stroke="#E2E2E2" stroke-width="1" stroke-dasharray="3 4"/>
      <rect x="128" y="4" width="154" height="16" fill="#FCFCFC"/>
      <text x="205" y="15" text-anchor="middle" fill="#8A8A8A" font-family="IBM Plex Mono" font-size="10">AWAITING SEED CLUSTER</text>
    </svg>
    """

    body = f"""
    <div class="page">
      <header class="sec-head">
        <div>
          <div class="idx" style="font-size:13px;color:#737373;">[ 04 ] EXCHANGE INFLOWS, OUTFLOWS &amp; NETFLOW · UNIFIED MIRROR-FLOW TABLE</div>
          <h1 class="sec-title">Liquid CEX Reserves &amp; Symmetric 24h Outflow / Inflow Balance</h1>
        </div>
        <div class="mono" style="font-size:12px;color:#4A4A4A;">STRICT NATIVE IOTA · EPOCH 584 / 585</div>
      </header>

      <section class="summary-row">
        <div class="sr-c">
          <div class="sr-k">VERIFIED CEX RESERVES (1.25% CIRC.)</div>
          <div class="sr-v">59,929,803 IOTA</div>
        </div>
        <div class="sr-c">
          <div class="sr-k">24H VERIFIED INFLOWS</div>
          <div class="sr-v" style="color:#DC2626;">+5,960,000 IOTA</div>
        </div>
        <div class="sr-c">
          <div class="sr-k">24H VERIFIED OUTFLOWS</div>
          <div class="sr-v" style="color:#15803D;">-8,310,000 IOTA</div>
        </div>
        <div class="sr-c">
          <div class="sr-k">24H NETFLOW (NET OUTFLOW)</div>
          <div class="sr-v" style="color:#15803D;">-2,350,000 IOTA</div>
        </div>
      </section>

      <table class="mirror">
        <thead>
          <tr>
            <th style="width:270px;">Exchange / Attribution Scope</th>
            <th style="width:260px;">Liquid Reserve &amp; Tracked Share</th>
            <th style="width:430px;text-align:center;">24h Mirror-Flow Track (← Outflow | Inflow →)</th>
            <th style="width:190px;text-align:right;">24h Netflow</th>
            <th style="width:175px;text-align:right;">Coverage Status</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <div class="ex-name">KuCoin</div>
              <div class="ex-sub">3 verified liquid wallets</div>
            </td>
            <td>
              <div class="mono" style="font-size:14px;font-weight:500;">45,866,287 IOTA <span style="font-size:11px;color:#737373;">(76.5%)</span></div>
              <div class="res-track"><div class="res-fill" style="width:76.5%;"></div></div>
            </td>
            <td style="text-align:center;">{mirror_svg(6890000, 4120000)}</td>
            <td style="text-align:right;color:#15803D;font-weight:600;font-size:14.5px;" class="mono">-2,770,000 IOTA</td>
            <td><span class="tag-badge tag-verified">[ VERIFIED ]</span></td>
          </tr>

          <tr>
            <td>
              <div class="ex-name">Gate.io</div>
              <div class="ex-sub">1 verified liquid wallet</div>
            </td>
            <td>
              <div class="mono" style="font-size:14px;font-weight:500;">14,063,516 IOTA <span style="font-size:11px;color:#737373;">(23.5%)</span></div>
              <div class="res-track"><div class="res-fill" style="width:23.5%;"></div></div>
            </td>
            <td style="text-align:center;">{mirror_svg(1420000, 1840000)}</td>
            <td style="text-align:right;color:#DC2626;font-weight:600;font-size:14.5px;" class="mono">+420,000 IOTA</td>
            <td><span class="tag-badge tag-verified">[ VERIFIED ]</span></td>
          </tr>

          <tr class="pending">
            <td>
              <div class="ex-name">Binance</div>
              <div class="ex-sub">Validator 131,484,050 IOTA excluded</div>
            </td>
            <td class="mono" style="font-size:12.5px;">Hot/Cold seed pending</td>
            <td style="text-align:center;">{pending_track}</td>
            <td style="text-align:right;" class="mono">—</td>
            <td><span class="tag-badge tag-pending">[ SEED PENDING ]</span></td>
          </tr>

          <tr class="pending">
            <td>
              <div class="ex-name">OKX</div>
              <div class="ex-sub">Exchange hot/cold discovery queue</div>
            </td>
            <td class="mono" style="font-size:12.5px;">Hot/Cold seed pending</td>
            <td style="text-align:center;">{pending_track}</td>
            <td style="text-align:right;" class="mono">—</td>
            <td><span class="tag-badge tag-pending">[ SEED PENDING ]</span></td>
          </tr>

          <tr class="pending">
            <td>
              <div class="ex-name">Bitfinex</div>
              <div class="ex-sub">Exchange hot/cold discovery queue</div>
            </td>
            <td class="mono" style="font-size:12.5px;">Hot/Cold seed pending</td>
            <td style="text-align:center;">{pending_track}</td>
            <td style="text-align:right;" class="mono">—</td>
            <td><span class="tag-badge tag-pending">[ SEED PENDING ]</span></td>
          </tr>

          <tr class="pending">
            <td>
              <div class="ex-name">Upbit</div>
              <div class="ex-sub">Exchange hot/cold discovery queue</div>
            </td>
            <td class="mono" style="font-size:12.5px;">Hot/Cold seed pending</td>
            <td style="text-align:center;">{pending_track}</td>
            <td style="text-align:right;" class="mono">—</td>
            <td><span class="tag-badge tag-pending">[ SEED PENDING ]</span></td>
          </tr>
        </tbody>
      </table>

      <footer class="coverage-footer">
        <span>2 / 6 MAJOR EXCHANGES VERIFIED · 59,929,803 IOTA TRACKED · IN-HOUSE HOT↔COLD EXCLUDED · GAS-SPONSOR SWEEP DETECTION READY</span>
        <span>EXCHANGE FLOW INTEGRITY</span>
      </footer>
    </div>
    """
    return wrap_doc("R05-C Unified Mirror-Flow Balance Table", css, body)


# ---------------------------------------------------------------------------
# ROUND 06 — Canvas, Typography & Accent Polarity
# ---------------------------------------------------------------------------

def build_r06_slice(
    *,
    title: str,
    bg: str,
    surface: str,
    ink: str,
    ink2: str,
    ink3: str,
    line: str,
    line_strong: str,
    accent: str,
    accent2: str,
    pos: str,
    bot: str,
    badge_v_bg: str,
    badge_v_bd: str,
    badge_b_bg: str,
    badge_b_bd: str,
) -> str:
    """Render an identical compact dashboard slice parameterized purely by palette tokens."""
    css = f"""
    html, body {{
      background: {bg};
      color: {ink};
    }}
    .page {{
      width: 1600px;
      height: 900px;
      padding: 40px 58px 38px;
      display: flex;
      flex-direction: column;
      background: {bg};
      color: {ink};
    }}
    .topbar {{
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 18px;
      border-bottom: 1px solid {line_strong};
    }}
    .brand {{
      font-size: 20px;
      font-weight: 500;
      letter-spacing: 0.1em;
      color: {ink};
    }}
    .tele {{
      display: flex;
      align-items: center;
      gap: 20px;
      font-family: var(--mono);
      font-size: 12px;
      color: {ink2};
    }}
    .tele strong {{ color: {ink}; font-weight: 500; }}
    .dot-live {{
      display: inline-block;
      width: 7px;
      height: 7px;
      background: {pos};
      margin-right: 6px;
      vertical-align: middle;
    }}

    /* 4-Col KPI strip */
    .kpis {{
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      border-bottom: 1px solid {line};
      margin-top: 26px;
      padding-bottom: 28px;
    }}
    .kpi {{
      padding: 0 28px;
      border-right: 1px solid {line};
    }}
    .kpi:first-child {{ padding-left: 0; }}
    .kpi:last-child {{ border-right: none; padding-right: 0; }}
    .kpi-rule {{
      width: 40px;
      height: 2px;
      margin-bottom: 14px;
    }}
    .kpi-k {{
      font-family: var(--mono);
      font-size: 11px;
      letter-spacing: 0.08em;
      color: {ink3};
      text-transform: uppercase;
      margin-bottom: 10px;
    }}
    .kpi-v {{
      font-family: var(--mono);
      font-size: 28px;
      font-weight: 500;
      letter-spacing: -0.025em;
      color: {ink};
    }}
    .kpi-s {{
      font-size: 12.5px;
      color: {ink2};
      margin-top: 8px;
    }}

    /* Bottom 2-col analytical split */
    .split {{
      flex: 1;
      display: grid;
      grid-template-columns: 1.2fr 1fr;
      gap: 40px;
      margin-top: 28px;
      min-height: 0;
    }}
    .panel {{
      border: 1px solid {line};
      background: {surface};
      padding: 22px 26px 18px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }}
    .panel-head {{
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      padding-bottom: 12px;
      border-bottom: 1px solid {line};
      margin-bottom: 14px;
    }}
    .panel-title {{
      font-family: var(--mono);
      font-size: 11.5px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: {ink};
      font-weight: 500;
    }}
    table.snap {{
      width: 100%;
      border-collapse: collapse;
      flex: 1;
    }}
    table.snap th {{
      text-align: left;
      font-family: var(--mono);
      font-size: 10.5px;
      color: {ink3};
      letter-spacing: 0.08em;
      text-transform: uppercase;
      padding: 6px 0 10px;
      border-bottom: 1px solid {line};
    }}
    table.snap td {{
      padding: 17px 0;
      border-bottom: 1px solid {line};
      vertical-align: middle;
    }}
    table.snap tr:last-child td {{ border-bottom: none; }}
    .st-v {{
      display: inline-block;
      font-family: var(--mono);
      font-size: 10.5px;
      padding: 3px 8px;
      color: {pos};
      border: 1px solid {badge_v_bd};
      background: {badge_v_bg};
    }}
    .st-b {{
      display: inline-block;
      font-family: var(--mono);
      font-size: 10.5px;
      padding: 3px 8px;
      color: {bot};
      border: 1px solid {badge_b_bd};
      background: {badge_b_bg};
    }}
    .foot {{
      margin-top: 20px;
      padding-top: 12px;
      border-top: 1px solid {line};
      display: flex;
      justify-content: space-between;
      font-family: var(--mono);
      font-size: 11px;
      color: {ink3};
    }}
    """
    epochs = ["E578", "E579", "E580", "E581", "E582", "E583", "E584"]
    org_vals = [4820, 5110, 4950, 6240, 5490, 5610, 5721]
    rw_vals = [2610, 2840, 2790, 3710, 3190, 3320, 3430]

    def px(i: int) -> float:
        return 76 + i * (558 / 6)

    def py(v: float) -> float:
        return 276 - (v / 7000.0) * 246.0

    org_pts = " ".join(f"{px(i):.1f},{py(v):.1f}" for i, v in enumerate(org_vals))
    rw_pts = " ".join(f"{px(i):.1f},{py(v):.1f}" for i, v in enumerate(rw_vals))

    grid = []
    for tick in [0, 2000, 4000, 6000]:
        y = py(tick)
        c = line_strong if tick == 0 else line
        grid.append(
            f'<line x1="56" y1="{y:.1f}" x2="646" y2="{y:.1f}" stroke="{c}" stroke-width="1"/>'
            f'<text x="48" y="{y+4:.1f}" text-anchor="end" fill="{ink3}" font-family="IBM Plex Mono" font-size="10.5">{tick:,}</text>'
        )

    marks = []
    for i, (ep, ov, rv) in enumerate(zip(epochs, org_vals, rw_vals)):
        x = px(i)
        yo, yr = py(ov), py(rv)
        is_last = i == len(epochs) - 1
        ov_l = "" if is_last else f'<text x="{x:.1f}" y="{yo-10:.1f}" text-anchor="middle" fill="{ink}" font-family="IBM Plex Mono" font-size="10.5">{ov:,}</text>'
        rv_l = "" if is_last else f'<text x="{x:.1f}" y="{yr+17:.1f}" text-anchor="middle" fill="{accent2}" font-family="IBM Plex Mono" font-size="10">{rv:,}</text>'
        marks.append(
            f'<rect x="{x-3:.1f}" y="{yo-3:.1f}" width="6" height="6" fill="{accent}"/>'
            f'{ov_l}'
            f'<rect x="{x-2.5:.1f}" y="{yr-2.5:.1f}" width="5" height="5" fill="{accent2}"/>'
            f'{rv_l}'
            f'<text x="{x:.1f}" y="298" text-anchor="middle" fill="{ink2}" font-family="IBM Plex Mono" font-size="11">{ep}</text>'
        )

    body = f"""
    <div class="page">
      <header class="topbar">
        <div class="brand">IOTA ANALYZER<span style="color:{accent};">_</span></div>
        <div class="tele">
          <span><span class="dot-live"></span><strong>LIVE</strong> · IOTA MAINNET</span>
          <span style="color:{line};">|</span>
          <span><strong>[ EPOCH 585 ]</strong> 24h cycle</span>
          <span style="color:{line};">|</span>
          <span>CHK <strong>228,642,412</strong></span>
          <span style="color:{line};">|</span>
          <span><strong>60</strong> VALIDATORS · NAKAMOTO <strong>7</strong></span>
          <span style="color:{line};">|</span>
          <span><strong>$0.0252</strong> (-2.7% 24h)</span>
        </div>
      </header>

      <section class="kpis">
        <div class="kpi">
          <div class="kpi-rule" style="background:{pos};"></div>
          <div class="kpi-k">Real Staking Yield</div>
          <div class="kpi-v" style="color:{pos};font-size:34px;">+5.19%</div>
          <div class="kpi-s">10.72% Nominal APY − 5.53% Net Infl.</div>
        </div>
        <div class="kpi">
          <div class="kpi-rule" style="background:{accent};"></div>
          <div class="kpi-k">Total Staked</div>
          <div class="kpi-v">2,433,335,711 <span style="font-size:13px;color:{ink3};">IOTA</span></div>
          <div class="kpi-s">48.20% of 5,048,527,851 IOTA supply</div>
        </div>
        <div class="kpi">
          <div class="kpi-rule" style="background:{ink};"></div>
          <div class="kpi-k">Epoch 584 Net Issuance</div>
          <div class="kpi-v">+764,733 <span style="font-size:13px;color:{ink3};">IOTA</span></div>
          <div class="kpi-s">+767,001 IOTA minted · -2,268 IOTA burned</div>
        </div>
        <div class="kpi">
          <div class="kpi-rule" style="background:{accent2};"></div>
          <div class="kpi-k">Non-HFT Organic (24h)</div>
          <div class="kpi-v">5,721 <span style="font-size:13px;color:{ink3};">TX</span></div>
          <div class="kpi-s">3,430 TX Real-World (60.0% share)</div>
        </div>
      </section>

      <section class="split">
        <div class="panel">
          <div>
            <div class="panel-head">
              <span class="panel-title"><span class="idx" style="color:{ink3};margin-right:8px;">[ 01 ]</span>Non-HFT Organic 7-Epoch Trend (E578–E584)</span>
              <span class="mono" style="font-size:11px;color:{accent};">5,721 TX / 24H</span>
            </div>
            <div style="display:flex;gap:22px;font-family:IBM Plex Mono;font-size:11px;margin-bottom:8px;">
              <span style="color:{ink};"><span style="display:inline-block;width:14px;height:2px;background:{accent};vertical-align:middle;margin-right:6px;"></span>Total Non-HFT Organic</span>
              <span style="color:{accent2};"><span style="display:inline-block;width:14px;height:2px;background:{accent2};vertical-align:middle;margin-right:6px;"></span>Real-World Enterprise Rails</span>
            </div>
          </div>
          <svg width="100%" height="316" viewBox="0 0 740 316" fill="none">
            {''.join(grid)}
            <polyline points="{org_pts}" stroke="{accent}" stroke-width="2" fill="none"/>
            <polyline points="{rw_pts}" stroke="{accent2}" stroke-width="2" fill="none"/>
            {''.join(marks)}
            <text x="654" y="{py(5721)+4:.1f}" fill="{accent}" font-family="IBM Plex Mono" font-size="11.5" font-weight="600">5,721 TX</text>
            <text x="654" y="{py(3430)+4:.1f}" fill="{accent2}" font-family="IBM Plex Mono" font-size="11.5" font-weight="600">3,430 TX</text>
          </svg>
        </div>

        <div class="panel">
          <div>
            <div class="panel-head">
              <span class="panel-title"><span class="idx" style="color:{ink3};margin-right:8px;">[ 02 ]</span>Verified Package Attribution Snapshot</span>
              <span class="mono" style="font-size:11px;color:{ink3};">MAINNET REGISTRY</span>
            </div>
          </div>
          <table class="snap">
            <thead>
              <tr>
                <th>Project</th>
                <th style="text-align:right;">Cumulative TX</th>
                <th style="text-align:right;">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <div style="font-size:14.5px;font-weight:500;color:{ink};">IOTA Notarization</div>
                  <div class="mono" style="font-size:11px;color:{ink3};margin-top:2px;">Shared Enterprise Rail · 95.0% sponsored</div>
                </td>
                <td style="text-align:right;font-size:14px;" class="mono">616,341 TX</td>
                <td style="text-align:right;"><span class="st-v">[ LIVE · VERIFIED ]</span></td>
              </tr>
              <tr>
                <td>
                  <div style="font-size:14.5px;font-weight:500;color:{ink};">TWIN ImmutableProof</div>
                  <div class="mono" style="font-size:11px;color:{ink3};margin-top:2px;">Global Trade / ADAPT · 94.2% sponsored</div>
                </td>
                <td style="text-align:right;font-size:14px;" class="mono">6,036 TX</td>
                <td style="text-align:right;"><span class="st-v">[ LIVE · VERIFIED ]</span></td>
              </tr>
              <tr>
                <td>
                  <div style="font-size:14.5px;font-weight:500;color:{ink};">Salus Platform</div>
                  <div class="mono" style="font-size:11px;color:{ink3};margin-top:2px;">Critical Minerals RWA · 30 batch pkgs</div>
                </td>
                <td style="text-align:right;font-size:14px;" class="mono">97 TX</td>
                <td style="text-align:right;"><span class="st-v">[ LIVE · VERIFIED ]</span></td>
              </tr>
              <tr>
                <td>
                  <div style="font-size:14.5px;font-weight:500;color:{ink};">REAL Markets (Perps)</div>
                  <div class="mono" style="font-size:11px;color:{ink3};margin-top:2px;">Automated Perps / HFT · 99.9% sponsored</div>
                </td>
                <td style="text-align:right;font-size:14px;color:{bot};" class="mono">1,885,182 TX</td>
                <td style="text-align:right;"><span class="st-b">[ BOT-HEAVY ]</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <footer class="foot">
        <span>STORAGE FUND: 42,540 IOTA (100% REFUNDABLE) · VERIFIED CEX RESERVES: 59,929,803 IOTA (2 / 6 EXCHANGES)</span>
        <span>35.1 RAW TPS · 12.6 PTB TPS · 0.5% ORGANIC SHARE</span>
      </footer>
    </div>
    """
    return wrap_doc(title, css, body)


def build_r06_a() -> str:
    """R06-A: Pure Swiss Paper + Cobalt."""
    return build_r06_slice(
        title="R06-A Pure Swiss Paper + Cobalt",
        bg="#FFFFFF",
        surface="#FAFAFA",
        ink="#000000",
        ink2="#4A4A4A",
        ink3="#737373",
        line="#E2E2E2",
        line_strong="#000000",
        accent="#1E40AF",
        accent2="#0F766E",
        pos="#15803D",
        bot="#B45309",
        badge_v_bg="#F4FBF6",
        badge_v_bd="#B7DEC2",
        badge_b_bg="#FEF9F0",
        badge_b_bd="#EBD1A7",
    )


def build_r06_b() -> str:
    """R06-B: Warm Technical Archival + Deep Teal."""
    return build_r06_slice(
        title="R06-B Warm Technical Archival + Deep Teal",
        bg="#F8F8F6",
        surface="#F2F2ED",
        ink="#111111",
        ink2="#4B4B45",
        ink3="#76766D",
        line="#DCDCD6",
        line_strong="#1C1C19",
        accent="#0F766E",
        accent2="#1E40AF",
        pos="#15803D",
        bot="#B45309",
        badge_v_bg="#EEF7F1",
        badge_v_bd="#BDDAC6",
        badge_b_bg="#FBF4E8",
        badge_b_bd="#E4C89B",
    )


def build_r06_c_fallback() -> str:
    """Optional HTML fallback for R06-C: Ultra-Lean Dark Scientific Slate (only used if NB fails text gate)."""
    return build_r06_slice(
        title="R06-C Ultra-Lean Dark Scientific Slate",
        bg="#0B0F14",
        surface="#0F141B",
        ink="#E6EDF3",
        ink2="#94A3B8",
        ink3="#64748B",
        line="#1F2937",
        line_strong="#334155",
        accent="#38BDF8",
        accent2="#14B8A6",
        pos="#34D399",
        bot="#F59E0B",
        badge_v_bg="#0D1F1A",
        badge_v_bd="#1D4D3E",
        badge_b_bg="#1F180D",
        badge_b_bd="#5C3D12",
    )


MODULES: dict[str, Callable[[], str]] = {
    "r01-a": build_r01_a,
    "r01-c": build_r01_c,
    "r02-b": build_r02_b,
    "r02-c": build_r02_c,
    "r03-a": build_r03_a,
    "r03-b": build_r03_b,
    "r04-a": build_r04_a,
    "r04-c": build_r04_c,
    "r05-b": build_r05_b,
    "r05-c": build_r05_c,
    "r06-a": build_r06_a,
    "r06-b": build_r06_b,
}


def render_modules(names: list[str] | None = None, include_r06c_fallback: bool = False) -> None:
    HTML_RAW_DIR.mkdir(parents=True, exist_ok=True)
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)

    registry = dict(MODULES)
    if include_r06c_fallback:
        registry["r06-c"] = build_r06_c_fallback

    selected = names if names else list(registry.keys())

    # 1. Generate HTML files + strict forbidden-unit audit BEFORE screenshotting
    html_paths: dict[str, Path] = {}
    for key in selected:
        html_str = registry[key]()
        matches = FORBIDDEN_UNIT_RE.findall(html_str)
        if matches:
            raise AssertionError(f"FORBIDDEN UNIT DETECTED in {key}: {matches}")
        html_path = HTML_RAW_DIR / f"{key}.html"
        html_path.write_text(html_str, encoding="utf-8", newline="\n")
        html_paths[key] = html_path

    # 2. Screenshot in Playwright Chromium at 1600x900 @ 2x DPR, assert Google Fonts loaded
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(
            viewport={"width": 1600, "height": 900},
            device_scale_factor=2,
        )
        page = context.new_page()

        for key, html_path in html_paths.items():
            page.goto(html_path.resolve().as_uri(), wait_until="networkidle")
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

            raw_png = HTML_RAW_DIR / f"{key}-2x.png"
            out_png = ASSETS_DIR / f"{key}.png"
            page.screenshot(path=str(raw_png), full_page=False)

            with Image.open(raw_png) as img:
                resized = img.convert("RGB").resize((1600, 900), Image.Resampling.LANCZOS)
                resized.save(out_png, format="PNG", optimize=True)

            print(f"[OK] Rendered {out_png.name} (1600x900, fonts={fonts_ok})")

        browser.close()


if __name__ == "__main__":
    use_fallback = "--include-r06c-fallback" in sys.argv
    explicit = [a for a in sys.argv[1:] if not a.startswith("--")]
    render_modules(names=explicit or None, include_r06c_fallback=use_fallback)
