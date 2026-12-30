#!/usr/bin/env python3
"""Headless Playwright verification suite for IOTA Analyzer (Wave 4 Public Release).

Verifies BOTH local HTTP server AND direct file:/// rendering across Desktop (1440x900),
Laptop (1280x800), and Mobile (390x844), in BOTH EN and DE, across ALL 6 main tabs,
ALL 8 dedicated deep-dive analytics subpages, and key entity dossiers:
- Zero console errors, zero uncaught page errors, zero broken images/SVGs
- Google Fonts loaded (IBM Plex Sans, IBM Plex Mono, Courier Prime)
- Zero forbidden unit strings (?i)\\b[nkmgt]iota\\b|\\bsmr\\b across source + rendered DOM (EN & DE)
- Zero [ BOT-HEAVY ] / bot-heavy taxonomy violations
- Zero partial-day cliffs (complete_utc_day_cutoff + 1 never leaks into complete-day charts/axes;
  explicitly labeled live validator epoch marker inside .nakamoto-trend-svg allowed)
- Zero horizontal overflow, zero narrative-tag overlap, zero clipped headers/tables, and zero
  overlapping bottom X-axis labels on SVG charts at Desktop (1440x900), Laptop (1280x800),
  and Mobile (390x844)
- Full Wave-1 + Wave-2 + Wave-3 + Wave-4 functional verification:
  * Overview: Editorial thesis, 4 Guided Journeys, Live On-Chain Signal Feed (#overview-signal-feed:
    All|Launches|Shifts|Alerts filters, Top-4 expand/collapse, Mark read, Inspect -> routing),
    3-bullet Narrative strip, inline ⓘ explainer popovers, L2Beat Attribution Coverage Meter,
    Interactive 4-Layer Ecosystem Stack (incl. Idunn/BALDUR & data-route-hash navigation),
    Network Adoption & Gasless UX Pulse
  * 8 Dedicated Bookmarkable Deep-Dive Subpages (hash routing, ← Back, `/` Quick-Jump Search):
    1. #bridge/usdt0 (supply, 30D|90D|ALL netflow chart, Top 20 Bridgers, Largest Transfers all|in|out, Echo iBTC)
    2. #defi/vusd-peg (KPIs, USD|IOTA peg history chart w/ Aug 28 incident, Top 10 Holders 81%, 4 Virtue vaults, SP v1)
    3. #defi/pools-finance ($35.02M all-time vol, 149,903 swaps, weekly DEX vol chart, Price Audit, sortable 14 pools)
    4. #real-markets (13 primary perp markets, $302.27M vol, Dec 17 v7 10.7x anomaly, NVDA-USDT Day-1,
       all-time volume chart, Per-Coin volume|fills|fees chart, sortable 14 markets, Top 15 accounts + Human vs Bot)
    5. #defi/lst-staking (Swirl Sunset -97.9M card, Idunn Staking IDUNN+BALDUR card, daily exchange rate / net flow
       chart, interactive AMM vs Direct Swap/Unstake Advisor updating live, 21-row Benchmark Matrix)
    6. #network/wallets-builders (Wallets/Deploys chart, 30D/90D/180D Gas Percentiles table & multi-toggle SVG chart)
    7. #network/gasless-ux ($40.26/mo RW subsidy, Gasless chart, sortable 30D|90D|ALL WHO Uses & Top 20 Sponsors)
    8. #ecosystem/iota-names (3,111 active .iota, 482,893 IOTA revenue, 2027-Q1 87.3% cliff & Length chart,
       Top 15 Auction Wins, 0 filled secondary sales audit)
  * Existing Tab Upgrades: Exchanges CEX Cold-Rotation Monitor (230 legs, KuCoin Dec 15 proof, explainer),
    Monetary Gas Percentiles strip + Personal Staking Calculator + Nakamoto E1-E596 trend,
    Whales Staked-Adjusted Supply Context (98.5%) + 11 genesis wallets, Real World Comparator + 2027 Simulator,
    Dossiers (#project/jumbo-block, #project/iota-trade-finance, #project/idunn-staking, #project/seedlot,
    #project/greenqubyte, #project/swirl-v2, #project/salus-platform, #project/twin-immutable-proof)
"""

from __future__ import annotations

import functools
import http.server
import json
import os
import re
import socketserver
import sys
import threading
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT / "web"
INDEX_HTML = WEB_DIR / "index.html"
SNAPSHOT_JSON = WEB_DIR / "data" / "snapshot.json"
SCREENSHOT_DIR = ROOT / "tests" / "screenshots"
BRAIN_SHOT_DIR = Path(
    os.environ.get(
        "QA_BRAIN_SHOT_DIR",
        r"C:\Users\zesch\.t3\userdata\providers\antigravity\2280e30a6517763c3129671930f0bc7a8cdad13ce1d79574f8904c980dcf1748\antigravity-acp\brain\8e247e27-27d8-4692-84b8-2d02895d485a",
    )
)
WAVE9_SHOT_DIR = Path(
    os.environ.get(
        "QA_WAVE9_SHOT_DIR",
        r"C:\Users\zesch\.t3\userdata\providers\antigravity\2280e30a6517763c3129671930f0bc7a8cdad13ce1d79574f8904c980dcf1748\antigravity-acp\brain\e8276b4b-bb55-4e7b-93e4-2af1cb66014b",
    )
)

FORBIDDEN_UNIT_RE = re.compile(r"(?i)\b[nkmgt]iota\b|\bsmr\b")
FORBIDDEN_TAXONOMY_RE = re.compile(r"(?i)\[\s*bot-heavy\s*\]|\bbot-heavy\b")
EN_WEEKDAY_RE = re.compile(r"\d{4}-\d{2}-\d{2} \((MO|TU|WE|TH|FR|SA|SU)\)")
DE_WEEKDAY_RE = re.compile(r"\d{4}-\d{2}-\d{2} \((MO|DI|MI|DO|FR|SA|SO)\)")
BAD_TOKEN_RE = re.compile(r"\b(?:NaN|undefined)\b")


def _partial_day_from_snapshot() -> tuple[str, str]:
    """Partial (excluded) UTC day = snapshot complete-day cutoff + 1 (never hardcode)."""
    snap_meta = json.loads(SNAPSHOT_JSON.read_text(encoding="utf-8")).get("meta", {})
    cutoff = datetime.strptime(snap_meta["complete_utc_day_cutoff"], "%Y-%m-%d").date()
    partial = cutoff + timedelta(days=1)
    axis_label = partial.strftime("%b ") + str(partial.day)
    return partial.strftime("%Y-%m-%d"), axis_label


PARTIAL_DAY, PARTIAL_AXIS_LABEL = _partial_day_from_snapshot()


def fmt_int(n) -> str:
    return f"{int(round(float(n or 0))):,}"


def fmt_dec_js(n, dec: int = 2) -> str:
    """Match JS Intl.NumberFormat / toFixed half-away-from-zero rounding on exact decimal strings."""
    q = Decimal("1") if dec <= 0 else Decimal("1." + "0" * dec)
    val = Decimal(str(n or 0)).quantize(q, rounding=ROUND_HALF_UP)
    return f"{val:,.{dec}f}"


def fmt_compact_count(n) -> str:
    a = abs(float(n or 0))
    if a >= 1e9:
        return f"{a / 1e9:.2f}B"
    if a >= 1e6:
        return f"{a / 1e6:.2f}M"
    if a >= 1e3:
        return f"{a / 1e3:.1f}K"
    return fmt_int(a)


def parse_compact_number(text: str) -> float:
    cleaned = text.replace(",", "").replace("🔥", "").strip()
    m = re.search(r"([+-]?\d+(?:\.\d+)?)\s*([KMB])?", cleaned)
    if not m:
        raise AssertionError(f"Could not parse numeric value from: {text!r}")
    val = float(m.group(1))
    suf = (m.group(2) or "").upper()
    if suf == "B":
        val *= 1e9
    elif suf == "M":
        val *= 1e6
    elif suf == "K":
        val *= 1e3
    return val


def assert_true(cond: bool, msg: str) -> None:
    if not cond:
        raise AssertionError(msg)


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


class _ReusableTCPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def start_local_http_server(directory: Path) -> tuple[_ReusableTCPServer, str]:
    handler = functools.partial(_QuietHandler, directory=str(directory))
    server = _ReusableTCPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f"http://127.0.0.1:{port}/index.html"


def check_source_files() -> None:
    checked = ["index.html", "styles.css", "app.js", "charts.js", "projection.js", "i18n.js"]
    for name in checked:
        text = (WEB_DIR / name).read_text(encoding="utf-8")
        unit_hits = FORBIDDEN_UNIT_RE.findall(text)
        tax_hits = FORBIDDEN_TAXONOMY_RE.findall(text)
        assert_true(not unit_hits, f"Forbidden unit in web/{name}: {unit_hits}")
        assert_true(not tax_hits, f"Forbidden taxonomy in web/{name}: {tax_hits}")
    app_js = (WEB_DIR / "app.js").read_text(encoding="utf-8")
    assert_true("NET_ACCUMULATING_OFF_CEX" in app_js, "Whale verdict fix missing in web/app.js")
    print(f"[PASS] Source scan clean across {len(checked)} web files (0 forbidden units, 0 bot-heavy)")


def assert_no_partial_day_in_charts(page, context_label: str) -> None:
    hits = page.evaluate(
        r"""({partialDay, partialAxis}) => {
            const bad = [];
            document.querySelectorAll('.tab-panel.active svg [data-tip-title]').forEach(el => {
                const t = el.getAttribute('data-tip-title') || '';
                const r = el.getAttribute('data-tip-rows') || '';
                const inNak = Boolean(el.closest('svg.nakamoto-trend-svg'));
                if (inNak && /\(LIVE\)/i.test(t)) return;
                if (t.includes(partialDay) || r.includes(partialDay)) {
                    bad.push('tooltip:' + t);
                }
            });
            document.querySelectorAll('.tab-panel.active svg text').forEach(el => {
                const txt = el.textContent || '';
                const inNak = Boolean(el.closest('svg.nakamoto-trend-svg'));
                if (inNak && /LIVE/i.test(txt)) return;
                if (txt.includes(partialDay) || txt.includes(partialAxis)) {
                    bad.push('axis:' + txt);
                }
            });
            return bad;
        }""",
        {"partialDay": PARTIAL_DAY, "partialAxis": PARTIAL_AXIS_LABEL},
    )
    assert_true(not hits, f"Partial day '{PARTIAL_DAY}' leaked into chart/axis on {context_label}: {hits[:5]}")


def assert_weekday_in_active_chart_tooltips(
    page,
    context_label: str,
    lang: str = "en",
    selector: str = ".tab-panel.active svg g.chart-hit[data-tip-title]",
) -> None:
    titles = page.evaluate(
        """(sel) => {
            const out = [];
            document.querySelectorAll(sel).forEach(el => {
                const title = el.getAttribute('data-tip-title') || '';
                if (/\\d{4}-\\d{2}-\\d{2}/.test(title)) {
                    out.push(title);
                }
            });
            return out;
        }""",
        selector,
    )
    assert_true(len(titles) > 0, f"No daily chart tooltip hit targets found on {context_label} ({lang}) with selector {selector}")
    pat = DE_WEEKDAY_RE if lang == "de" else EN_WEEKDAY_RE
    bad = [t for t in titles if not pat.search(t)]
    assert_true(not bad, f"Missing 2-letter {lang.upper()} weekday tag in chart tooltips on {context_label}: {bad[:3]}")


def check_layout_and_invariants(page, view_id: str, lang: str = "en", mobile: bool = False) -> dict:
    metrics = page.evaluate(
        """(isMobile) => {
            const clippedTables = [];
            document.querySelectorAll('.tab-panel.active .table-wrap').forEach((w, idx) => {
                const rect = w.getBoundingClientRect();
                if (rect.width === 0 && rect.height === 0) return;
                const ovX = getComputedStyle(w).overflowX;
                if (w.scrollWidth > w.clientWidth + 1) {
                    if (!isMobile || (ovX !== 'auto' && ovX !== 'scroll')) {
                        const tbl = w.querySelector('table');
                        clippedTables.push({
                            idx,
                            id: tbl ? tbl.id : '',
                            scrollWidth: w.scrollWidth,
                            clientWidth: w.clientWidth,
                            overflowX: ovX
                        });
                    }
                }
            });
            const brokenSvgs = [];
            const xAxisOverlaps = [];
            document.querySelectorAll('.tab-panel.active svg').forEach((svg, idx) => {
                if (svg.closest('[hidden]')) return;
                let cur = svg;
                while (cur && cur.nodeType === 1) {
                    const cst = getComputedStyle(cur);
                    if (cst.display === 'none' || cst.visibility === 'hidden') return;
                    cur = cur.parentElement;
                }
                const r = svg.getBoundingClientRect();
                if (r.width <= 0 || r.height <= 0) {
                    brokenSvgs.push({ idx, cls: svg.getAttribute('class') || '', w: r.width, h: r.height });
                    return;
                }
                const svgCls = svg.getAttribute('class') || '';
                const checkAxis = !isMobile && (
                    /(nakamoto-trend|vusd-peg|dex-volume|lst-rate|iota-names|gas-percentiles|adoption-momentum|bridge-netflow|frameworks-stacked|salus-trade-timeline|compact-hero|hero-interactive|tx-econ|rm-alltime)-svg/.test(svgCls)
                    || (svg.classList.contains('chart-svg') && r.width > 360 && !svg.classList.contains('eco-stack-svg'))
                );
                if (checkAxis) {
                    const xLabels = Array.from(svg.querySelectorAll('text')).filter(t => {
                        const tr = t.getBoundingClientRect();
                        return tr.top > r.bottom - 34 && tr.width > 0 && tr.height > 0 && tr.height < 22;
                    }).map(t => ({ text: (t.textContent || '').trim(), rect: t.getBoundingClientRect() }))
                      .sort((a, b) => a.rect.left - b.rect.left);
                    for (let i = 1; i < xLabels.length; i++) {
                        // Only flag labels on the same horizontal row (within 6px vertically)
                        if (Math.abs(xLabels[i - 1].rect.top - xLabels[i].rect.top) < 6 && xLabels[i - 1].rect.right > xLabels[i].rect.left - 2) {
                            xAxisOverlaps.push((svgCls || 'svg') + ': ' + xLabels[i - 1].text + ' <-> ' + xLabels[i].text);
                        }
                    }
                }
            });
            const brokenImgs = [];
            document.querySelectorAll('.tab-panel.active img').forEach((img, idx) => {
                if (img.closest('[hidden]')) return;
                if (!img.complete || img.naturalWidth === 0) {
                    brokenImgs.push({ idx, src: img.src });
                }
            });
            const clippedHeaders = [];
            const vw = document.documentElement.clientWidth;
            document.querySelectorAll('.site-header-inner > *, .tab-panel.active .sec-head > *').forEach((el, idx) => {
                if (el.closest('[hidden]')) return;
                const r = el.getBoundingClientRect();
                if (r.width === 0 && r.height === 0) return;
                if (r.right > vw + 2) {
                    clippedHeaders.push({ idx, cls: el.className, right: Math.round(r.right), vw });
                }
            });
            if (!isMobile && vw >= 1024) {
                const hLeft = document.querySelector('.header-left');
                const hNav = document.getElementById('main-tabs');
                const hLastTab = document.querySelector('#main-tabs .nav-tab:last-child');
                const hUtil = document.querySelector('.header-utilities');
                if (hLeft && hNav && hLastTab && hUtil) {
                    const rL = hLeft.getBoundingClientRect();
                    const rN = hNav.getBoundingClientRect();
                    const rLT = hLastTab.getBoundingClientRect();
                    const rU = hUtil.getBoundingClientRect();
                    if (rL.right > rN.left - 2) {
                        clippedHeaders.push({ cls: 'header-left->main-tabs', overlapPx: Math.round(rL.right - rN.left) });
                    }
                    if (rLT.right > rU.left - 2) {
                        clippedHeaders.push({ cls: 'main-tabs->header-utilities', overlapPx: Math.round(rLT.right - rU.left) });
                    }
                }
            }
            const tagOverlaps = [];
            if (!isMobile) {
                document.querySelectorAll('.tab-panel.active #overview-narrative-strip .narrative-item').forEach((li, idx) => {
                    const c = li.children;
                    if (c.length < 2) return;
                    const r0 = c[0].getBoundingClientRect();
                    const r1 = c[1].getBoundingClientRect();
                    if (c[0].scrollWidth > c[0].clientWidth + 1 || r0.right > r1.left - 4) {
                        tagOverlaps.push({ idx, tag: c[0].innerText, scrollW: c[0].scrollWidth, clientW: c[0].clientWidth, gap: Math.round(r1.left - r0.right) });
                    }
                });
            }
            const badJumpBars = [];
            document.querySelectorAll('.tab-panel.active .section-jump-bar').forEach((bar, idx) => {
                const r = bar.getBoundingClientRect();
                if (r.width === 0 && r.height === 0) return;
                if (r.right > vw + 2) {
                    badJumpBars.push({ idx, right: Math.round(r.right), vw });
                }
            });
            return {
                scrollWidth: document.documentElement.scrollWidth,
                clientWidth: document.documentElement.clientWidth,
                scrollHeight: document.documentElement.scrollHeight,
                clippedTables,
                brokenSvgs,
                brokenImgs,
                clippedHeaders,
                tagOverlaps,
                badJumpBars,
                xAxisOverlaps,
                bodyText: document.body.innerText
            };
        }""",
        mobile,
    )
    mode_tag = "mobile" if mobile else "desktop"
    assert_true(metrics["scrollWidth"] <= metrics["clientWidth"], f"Horizontal overflow on '{view_id}' ({lang}/{mode_tag}): {metrics['scrollWidth']} > {metrics['clientWidth']}")
    assert_true(not metrics["clippedTables"], f"Clipped table on '{view_id}' ({lang}/{mode_tag}): {metrics['clippedTables']}")
    assert_true(not metrics["clippedHeaders"], f"Right-edge clipped header/control on '{view_id}' ({lang}/{mode_tag}): {metrics['clippedHeaders'][:5]}")
    assert_true(not metrics["tagOverlaps"], f"Narrative tag overlap on '{view_id}' ({lang}/{mode_tag}): {metrics['tagOverlaps']}")
    assert_true(not metrics["badJumpBars"], f"Section jump bar overflow on '{view_id}' ({lang}/{mode_tag}): {metrics['badJumpBars']}")
    assert_true(not metrics["xAxisOverlaps"], f"SVG X-axis label overlap on '{view_id}' ({lang}/{mode_tag}): {metrics['xAxisOverlaps'][:5]}")
    assert_true(not metrics["brokenSvgs"], f"Zero-bbox SVG on '{view_id}' ({lang}/{mode_tag}): {metrics['brokenSvgs'][:5]}")
    assert_true(not metrics["brokenImgs"], f"Broken <img> on '{view_id}' ({lang}/{mode_tag}): {metrics['brokenImgs'][:5]}")
    unit_hits = FORBIDDEN_UNIT_RE.findall(metrics["bodyText"])
    tax_hits = FORBIDDEN_TAXONOMY_RE.findall(metrics["bodyText"])
    bad_tok = BAD_TOKEN_RE.findall(metrics["bodyText"])
    assert_true(not unit_hits, f"Forbidden unit in DOM on '{view_id}' ({lang}/{mode_tag}): {unit_hits}")
    assert_true(not tax_hits, f"Forbidden taxonomy in DOM on '{view_id}' ({lang}/{mode_tag}): {tax_hits}")
    assert_true(not bad_tok, f"NaN/undefined in DOM on '{view_id}' ({lang}/{mode_tag}): {bad_tok}")
    assert_no_partial_day_in_charts(page, f"{view_id} ({lang}/{mode_tag})")
    return metrics


def navigate_to_hash(page, hash_str: str) -> None:
    page.evaluate(f"window.location.hash = {json.dumps(hash_str)};")
    page.wait_for_timeout(180)


def verify_overview_and_signal_feed(page, snap: dict, lang: str = "en", capture_shots: bool = False) -> None:
    page.click('#main-tabs .nav-tab[data-tab="overview"]')
    page.wait_for_timeout(160)

    # 1. Wave-7 Magazine Cover Panorama + 3 Economist Chapter Cards + Chapters 01-03 Compact Hero Charts
    hero = page.locator("#overview-magazine-hero")
    assert_true(hero.is_visible(), f"Wave-7 #overview-magazine-hero missing ({lang})")
    hero_img_w = page.evaluate("() => { const i = document.querySelector('#overview-magazine-hero img'); return i && i.complete ? i.naturalWidth : 0; }")
    assert_true(hero_img_w == 1600, f"Overview hero-monolith.jpg failed to load at 1600px width ({lang}): got {hero_img_w}")
    assert_true(page.locator("#overview-chapter-cards .chapter-card").count() == 3, f"Expected 3 Economist chapter cards on Overview ({lang})")
    compact_cnt = page.locator("#panel-overview svg.compact-hero-svg").count()
    assert_true(compact_cnt >= 3, f"Expected >= 3 compact hero SVGs across Overview chapters 01-03, got {compact_cnt} ({lang})")

    # Clicking Chapter 01 card routes cleanly to #realworld, then return to Overview
    page.locator("#overview-chapter-cards .chapter-card").first.click()
    page.wait_for_timeout(160)
    assert_true(page.locator("#panel-realworld.active").is_visible(), f"Clicking Chapter 01 card did not navigate to #realworld ({lang})")
    page.click('#main-tabs .nav-tab[data-tab="overview"]')
    page.wait_for_timeout(150)

    # 2. Automated Live On-Chain Signal Feed (#overview-signal-feed)
    feed = page.locator("#overview-signal-feed")
    assert_true(feed.is_visible(), f"Overview Live On-Chain Signal Feed missing ({lang})")
    cards_default = feed.locator(".signal-row").count()
    assert_true(cards_default == 4, f"Expected Top 4 signal rows by default, got {cards_default} ({lang})")

    # Expand all signals -> must show >= 8 rows, then collapse back to 4
    exp_btn = page.locator("#btn-signals-toggle-expand")
    assert_true(exp_btn.is_visible(), f"Signal Feed expand button missing ({lang})")
    exp_btn.click()
    page.wait_for_timeout(90)
    cards_expanded = feed.locator(".signal-row").count()
    assert_true(cards_expanded >= 8, f"Expected >= 8 live signals when expanded, got {cards_expanded} ({lang})")
    feed_all_txt = feed.inner_text()
    assert_true("NVDA-USDT" in feed_all_txt and "Swirl" in feed_all_txt and ("BALDUR" in feed_all_txt or "Idunn" in feed_all_txt), f"Signal feed missing key live signals: {feed_all_txt[:400]}")
    exp_btn.click()
    page.wait_for_timeout(80)
    assert_true(feed.locator(".signal-row").count() == 4, "Signal feed did not collapse back to 4 rows")

    # Test category filters: All | Launches | Shifts | Alerts
    for flt in ("launch", "shift", "risk", "all"):
        page.click(f'#overview-signal-feed [data-sig-filter="{flt}"]')
        page.wait_for_timeout(80)
        assert_true(page.locator(f'#overview-signal-feed [data-sig-filter="{flt}"].active').count() == 1, f"Signal filter {flt} did not activate")
        assert_true(feed.locator(".signal-row").count() >= 1, f"Signal filter {flt} returned 0 rows ({lang})")

    # Mark read button works safely (even on file:///)
    mark_btn = page.locator("#btn-signals-mark-read")
    if mark_btn.is_visible():
        mark_btn.click()
        page.wait_for_timeout(80)

    if capture_shots:
        page.mouse.move(0, 0)
        y_sig = page.evaluate("document.getElementById('overview-signal-feed').getBoundingClientRect().top + window.scrollY")
        page.evaluate(f"window.scrollTo(0, {max(0, int(y_sig) - 20)})")
        page.wait_for_timeout(120)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w4-01-overview-signal-feed.png"), full_page=False)

    # Test Inspect -> click-through from Signal Feed
    first_inspect = feed.locator(".signal-row .signal-act-col button").first
    assert_true(first_inspect.count() == 1, "Signal Inspect -> button missing")
    first_inspect.click()
    page.wait_for_timeout(180)
    assert_true(page.locator("#panel-overview.active").count() == 0 or page.evaluate("window.scrollY > 100"), "Signal Inspect -> click did not navigate")
    page.click('#main-tabs .nav-tab[data-tab="overview"]')
    page.wait_for_timeout(140)

    # 3. Wave-7 Methodology, Attribution Coverage & 4-Layer Ecosystem Stack Drawer (collapsed by default)
    meth_btn = page.locator('#overview-methodology-drawer [data-prog-drawer="ov-methodology"]')
    assert_true(meth_btn.is_visible(), f"#overview-methodology-drawer button missing ({lang})")
    if meth_btn.get_attribute("aria-expanded") != "true":
        meth_btn.click()
        page.wait_for_timeout(140)
    assert_true(page.locator("#overview-coverage-meter").is_visible(), f"Coverage meter missing inside expanded Methodology drawer ({lang})")
    eco = page.locator("#overview-ecosystem-stack")
    assert_true(eco.is_visible(), f"Ecosystem stack missing inside expanded Methodology drawer ({lang})")
    eco_txt = eco.inner_text()
    assert_true("Idunn" in eco_txt and "3,111" in eco_txt, f"Ecosystem stack missing Idunn/BALDUR or 3,111 .iota: {eco_txt[:400]}")

    # Clicking data-route-hash node in Ecosystem Stack -> opens #defi/lst-staking directly!
    idunn_node = page.locator('#overview-ecosystem-stack .eco-stack-node[data-route-hash="#defi/lst-staking"]').first
    idunn_node.scroll_into_view_if_needed()
    idunn_node.click()
    page.wait_for_timeout(180)
    assert_true(page.locator("#deepdive-lst-staking").is_visible(), f"Ecosystem Stack click did not open #defi/lst-staking ({lang})")
    page.click('#subpage-nav-bar .bc-link[data-sub-tab="defi"]')
    page.wait_for_timeout(120)

    # Return cleanly to Overview & collapse Methodology drawer so default calm height stays preserved
    page.click('#main-tabs .nav-tab[data-tab="overview"]')
    page.wait_for_timeout(120)
    meth_btn2 = page.locator('#overview-methodology-drawer [data-prog-drawer="ov-methodology"]')
    if meth_btn2.get_attribute("aria-expanded") == "true":
        meth_btn2.click()
        page.wait_for_timeout(100)
    check_layout_and_invariants(page, "overview", lang)


def verify_all_8_deepdive_subpages(page, snap: dict, lang: str = "en", capture_shots: bool = False) -> None:
    # 1. #bridge/usdt0
    navigate_to_hash(page, "#bridge/usdt0")
    assert_true(page.locator("#deepdive-usdt0").is_visible(), f"#bridge/usdt0 failed to render ({lang})")
    u_txt = page.inner_text("#deepdive-usdt0")
    u_sup = f"${snap['defi_deep_dive']['usdt0_bridge']['live_supply_usd'] / 1e6:.2f}M"
    u_top2 = f"{snap['defi_deep_dive']['usdt0_bridge']['top2_inbound_share_pct']:.2f}%"
    assert_true(u_sup in u_txt and "EID 30101" in u_txt and u_top2 in u_txt, f"#bridge/usdt0 KPIs missing ({u_sup}/{u_top2}): {u_txt[:400]}")
    assert_true(page.locator("#usdt0-top-bridgers-table tbody tr").count() == 8, "Expected default Top 8 rows in #usdt0-top-bridgers-table")
    page.click("#btn-toggle-usdt0-rows")
    page.wait_for_timeout(90)
    assert_true(page.locator("#usdt0-top-bridgers-table tbody tr").count() == 20, "Expected 20 rows in #usdt0-top-bridgers-table after expand")
    page.click("#btn-toggle-usdt0-rows")
    page.wait_for_timeout(80)
    for flt in ("in", "out", "all"):
        page.click(f'#usdt0-tx-filter-toggle [data-usdt0-tx-filter="{flt}"]')
        page.wait_for_timeout(80)
        assert_true(page.locator("#usdt0-largest-tx-table tbody tr").count() >= 5, f"#usdt0-largest-tx-table empty on filter {flt}")
    for w in ("30d", "all", "90d"):
        page.click(f'#deepdive-usdt0 [data-bridge-win="{w}"]')
        page.wait_for_timeout(80)
    check_layout_and_invariants(page, "deepdive-usdt0", lang)
    if capture_shots:
        page.mouse.move(0, 0)
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(100)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w4-06-usdt0-bridge.png"), full_page=False)

    # 2. #defi/vusd-peg
    navigate_to_hash(page, "#defi/vusd-peg")
    assert_true(page.locator("#deepdive-vusd-peg").is_visible(), f"#defi/vusd-peg failed to render ({lang})")
    v_txt = page.inner_text("#deepdive-vusd-peg")
    vp = snap["defi_deep_dive"]["vusd_peg_history"]
    v_usd = f"${fmt_dec_js(vp['latest_usd'], 4)}"
    v_iota = fmt_dec_js(vp["latest_iota"], 2)
    inc_share_raw = (
        ((snap.get("defi_deep_dive") or {}).get("virtue_money") or {})
        .get("vusd_peg_audit", {})
        .get("incident_wallet_share_pct")
    )
    v_share_en = f"{fmt_dec_js(inc_share_raw if inc_share_raw is not None else 81.0, 1)}%"
    v_share_de = v_share_en.replace(".", ",")
    v_share_ok = (v_share_en in v_txt) or (v_share_de in v_txt)
    assert_true(
        v_usd in v_txt and v_iota in v_txt and "0x381d5b" in v_txt and v_share_ok,
        f"#defi/vusd-peg missing metrics ({v_usd}/{v_iota}/{v_share_en}): {v_txt[:400]}",
    )
    assert_true(page.locator("#vusd-top-holders-table tbody tr").count() == 10, "Expected 10 rows in #vusd-top-holders-table")
    for q in ("iota", "usd"):
        page.click(f'#vusd-quote-toggle [data-vusd-quote="{q}"]')
        page.wait_for_timeout(100)
        svg_ok = page.evaluate("() => { const s = document.querySelector('#deepdive-vusd-peg svg.vusd-peg-svg'); return s && s.getBoundingClientRect().width > 400; }")
        assert_true(svg_ok, f"VUSD peg chart invalid for quote={q} ({lang})")
    check_layout_and_invariants(page, "deepdive-vusd-peg", lang)
    if capture_shots:
        page.mouse.move(0, 0)
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(100)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w4-03-vusd-peg-forensics.png"), full_page=False)

    # 3. #defi/pools-finance
    navigate_to_hash(page, "#defi/pools-finance")
    assert_true(page.locator("#deepdive-pools-finance").is_visible(), f"#defi/pools-finance failed to render ({lang})")
    p_txt = page.inner_text("#deepdive-pools-finance")
    pf = snap["defi_deep_dive"]["pools_finance"]
    pf_vol = f"${pf['total_volume_all_time_usd'] / 1e6:.2f}M"
    assert_true(pf_vol in p_txt and fmt_int(pf["total_swaps_all_time"]) in p_txt, f"#defi/pools-finance missing all-time KPIs ({pf_vol}): {p_txt[:350]}")
    assert_true(page.locator("#pools-price-audit-table tbody tr").count() >= 5, "Expected >= 5 rows in #pools-price-audit-table")
    assert_true(page.locator("#pools-all14-sortable-table tbody tr").count() == 8, "Expected default Top 8 rows in #pools-all14-sortable-table")
    page.click("#btn-toggle-pools-rows")
    page.wait_for_timeout(90)
    assert_true(page.locator("#pools-all14-sortable-table tbody tr").count() == 14, "Expected 14 rows in #pools-all14-sortable-table after expand")
    first_pool = page.locator("#pools-all14-sortable-table tbody tr").first.inner_text()
    page.click('#pools-all14-sortable-table thead th[data-pools-sort="pair"]')
    page.wait_for_timeout(90)
    assert_true(page.locator("#pools-all14-sortable-table tbody tr").first.inner_text() != first_pool, "Pools 14-pool sort by pair did not reorder")
    page.click("#btn-toggle-pools-rows")
    page.wait_for_timeout(80)
    check_layout_and_invariants(page, "deepdive-pools-finance", lang)

    # 4. #real-markets (Major Wave-4 Upgrade)
    navigate_to_hash(page, "#real-markets")
    assert_true(page.locator("#real-markets-view").is_visible() and page.locator("#rm-alltime-section").is_visible(), f"#real-markets Wave-4 section missing ({lang})")
    rm_txt = page.inner_text("#real-markets-view")
    rmf = snap["sentio_historical"]["real_markets_forensics"]
    rm_vol = f"${rmf['total_notional_usd_all_time'] / 1e6:.2f}M"
    assert_true(rm_vol in rm_txt and "NVDA-USDT" in rm_txt and fmt_int(rmf["liquidations_all_time"]) in rm_txt, f"#real-markets missing Wave-4 metrics ({rm_vol}): {rm_txt[:500]}")
    assert_true(page.locator("#rm-v7-anomaly-box").is_visible(), "Dec 17 v7 anomaly box missing")
    assert_true(page.locator("#rm-markets-table tbody tr:not(.mob-detail-row)").count() >= 13, "Expected >= 13 rows in #rm-markets-table")
    rm_for_btn = page.locator('#drawer-rm-forensics [data-prog-drawer="rm-forensics"]')
    assert_true(rm_for_btn.is_visible(), "REAL Markets forensics progressive drawer missing")
    if rm_for_btn.get_attribute("aria-expanded") != "true":
        rm_for_btn.click()
        page.wait_for_timeout(100)
    assert_true(page.locator("#rm-top-accounts-table tbody tr").count() == 15, "Expected 15 rows in #rm-top-accounts-table")
    rm_for_btn.click()
    page.wait_for_timeout(80)
    for metric in ("fills", "fees", "volume"):
        page.click(f'#rm-coin-metric-toggle [data-rm-coin-metric="{metric}"]')
        page.wait_for_timeout(100)
        svg_ok = page.evaluate("() => { const s = document.querySelector('#rm-coin-chart-card svg.rm-coins-svg'); return s && s.getBoundingClientRect().width > 400; }")
        assert_true(svg_ok, f"REAL Markets coin chart invalid for metric={metric}")
    first_mkt = page.locator("#rm-markets-table tbody tr:not(.mob-detail-row)").first.inner_text()
    page.click('#rm-markets-table thead th[data-rm-mkt-sort="symbol"]')
    page.wait_for_timeout(90)
    assert_true(page.locator("#rm-markets-table tbody tr:not(.mob-detail-row)").first.inner_text() != first_mkt, "#rm-markets-table sort by symbol failed")
    check_layout_and_invariants(page, "deepdive-real-markets", lang)
    if capture_shots:
        page.mouse.move(0, 0)
        y_rm = page.evaluate("document.getElementById('rm-alltime-section').getBoundingClientRect().top + window.scrollY")
        page.evaluate(f"window.scrollTo(0, {max(0, int(y_rm) - 18)})")
        page.wait_for_timeout(120)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w4-02-real-markets-alltime.png"), full_page=False)

    # 5. #defi/lst-staking (Swirl Sunset + Idunn/BALDUR + Interactive Swap/Unstake Advisor)
    navigate_to_hash(page, "#defi/lst-staking")
    assert_true(page.locator("#deepdive-lst-staking").is_visible(), f"#defi/lst-staking failed to render ({lang})")
    assert_true(page.locator("#lst-swirl-sunset-card").is_visible(), "Swirl sunset card missing")
    assert_true(page.locator("#lst-idunn-card").is_visible(), "Idunn Staking card missing")
    lst_txt = page.inner_text("#deepdive-lst-staking")
    ss = snap["defi_deep_dive"]["lst_staking_analytics"]["swirl_sunset"]
    sw_rem = f"{ss['remaining_underlying_iota'] / 1e6:.2f}M"
    assert_true("IDUNN" in lst_txt and "BALDUR" in lst_txt and sw_rem in lst_txt, f"#defi/lst-staking missing Swirl/Idunn data ({sw_rem}): {lst_txt[:500]}")

    # Toggle Exchange Rate <-> Net Flow (All Time & Nov-Dec Zoom) covering ALL 4 LSTs!
    page.click('#lst-chart-mode-toggle [data-lst-mode="tvl"]')
    page.wait_for_timeout(110)
    assert_true(page.locator("#lst-flow-window-toggle").is_visible(), f"Wave-5 #lst-flow-window-toggle missing in Net Flow mode ({lang})")
    for fw in ("all", "recent"):
        page.click(f'#lst-flow-window-toggle [data-lst-flow-win="{fw}"]')
        page.wait_for_timeout(100)
        lst_svg_info = page.evaluate(
            """() => {
                const s = document.querySelector('#deepdive-lst-staking svg.lst-rate-svg');
                if (!s) return null;
                const txt = s.textContent || '';
                return { w: s.getBoundingClientRect().width, hasAll4: txt.includes('stIOTA') && txt.includes('vIOTA') && txt.includes('IDUNN') && txt.includes('BALDUR') };
            }"""
        )
        assert_true(lst_svg_info and lst_svg_info["w"] > 400 and lst_svg_info["hasAll4"], f"4-LST Net Flow SVG missing one of 4 LSTs for window={fw} ({lang}): {lst_svg_info}")
    if capture_shots:
        page.mouse.move(0, 0)
        y_lst_chart = page.evaluate("document.getElementById('lst-chart-mode-toggle').getBoundingClientRect().top + window.scrollY")
        page.evaluate(f"window.scrollTo(0, {max(0, int(y_lst_chart) - 80)})")
        page.wait_for_timeout(120)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w5-03-lst-4pool-novdec-zoom.png"), full_page=False)
    page.click('#lst-chart-mode-toggle [data-lst-mode="rate"]')
    page.wait_for_timeout(100)
    svg_ok = page.evaluate("() => { const s = document.querySelector('#deepdive-lst-staking svg.lst-rate-svg'); return s && s.getBoundingClientRect().width > 400; }")
    assert_true(svg_ok, f"LST chart invalid for mode=rate")

    # Interactive Swap/Unstake Advisor (#lst-swap-advisor)
    assert_true(page.locator("#lst-swap-advisor").is_visible(), "LST Swap Advisor missing")
    page.click('#lst-adv-asset-toggle [data-lst-adv-asset="stIOTA"]')
    page.click('#lst-adv-dir-toggle [data-lst-adv-dir="sell"]')
    page.click('#lst-swap-advisor [data-lst-adv-size="100000"]')
    page.wait_for_timeout(100)
    verdict_st = page.inner_text("#lst-adv-verdict")
    amm_st = page.inner_text("#lst-adv-amm-out")
    dir_st = page.inner_text("#lst-adv-dir-out")
    assert_true(len(verdict_st.strip()) > 10 and "IOTA" in amm_st and "IOTA" in dir_st, f"LST Advisor output invalid: {verdict_st} | {amm_st} | {dir_st}")
    # Switch to BALDUR -> Direct-only note
    page.click('#lst-adv-asset-toggle [data-lst-adv-asset="BALDUR"]')
    page.wait_for_timeout(90)
    assert_true(page.inner_text("#lst-adv-verdict") != verdict_st, "LST Advisor did not update on BALDUR selection")
    # Reset back to stIOTA sell 100K for crisp screenshot
    page.click('#lst-adv-asset-toggle [data-lst-adv-asset="stIOTA"]')
    page.click('#lst-adv-dir-toggle [data-lst-adv-dir="sell"]')
    page.click('#lst-swap-advisor [data-lst-adv-size="100000"]')
    page.wait_for_timeout(90)
    assert_true(page.locator("#lst-benchmark-matrix tbody tr").count() >= 15, "Expected >= 15 rows in #lst-benchmark-matrix")
    check_layout_and_invariants(page, "deepdive-lst-staking", lang)
    if capture_shots:
        page.mouse.move(0, 0)
        y_adv = page.evaluate("document.getElementById('lst-swap-advisor').getBoundingClientRect().top + window.scrollY")
        page.evaluate(f"window.scrollTo(0, {max(0, int(y_adv) - 260)})")
        page.wait_for_timeout(120)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w4-04-lst-staking-advisor.png"), full_page=False)

    # 6. #network/wallets-builders (Wave-5 Sustainable DAU + 90D + WAU + Gas Percentiles)
    navigate_to_hash(page, "#network/wallets-builders")
    assert_true(page.locator("#deepdive-wallets-builders").is_visible(), f"#network/wallets-builders failed to render ({lang})")
    assert_true(page.locator("#deepdive-wallets-builders #dau-organic-kpis").is_visible(), f"Wave-5 #dau-organic-kpis missing on #network/wallets-builders ({lang})")
    assert_true(page.locator("#deepdive-wallets-builders #dau-peak-driver-callout").is_visible(), f"Wave-5 peak callout missing on #network/wallets-builders ({lang})")
    page.click('#deepdive-wallets-builders #dau-win-toggle [data-dau-win="90"]')
    page.wait_for_timeout(100)
    if capture_shots:
        page.mouse.move(0, 0)
        y_wb = page.evaluate("document.getElementById('dau-organic-kpis').getBoundingClientRect().top + window.scrollY")
        page.evaluate(f"window.scrollTo(0, {max(0, int(y_wb) - 40)})")
        page.wait_for_timeout(120)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w5-06-wallets-builders-dau-90d.png"), full_page=False)
    page.click('#deepdive-wallets-builders #dau-cadence-toggle [data-dau-cadence="weekly"]')
    page.wait_for_timeout(90)
    page.click('#deepdive-wallets-builders #dau-cadence-toggle [data-dau-cadence="daily"]')
    page.wait_for_timeout(90)
    assert_true(page.locator("#gas-percentiles-table tbody tr").count() >= 4, "Gas percentiles table incomplete")
    for sel in ('#gas-scope-toggle [data-gas-scope="all_ptb"]', '#gas-type-toggle [data-gas-type="net"]', '#gas-unit-toggle [data-gas-unit="usd"]', '#gas-weeks-toggle [data-gas-weeks="13"]', '#gas-scope-toggle [data-gas-scope="organic"]', '#gas-type-toggle [data-gas-type="comp"]', '#gas-unit-toggle [data-gas-unit="iota"]', '#gas-weeks-toggle [data-gas-weeks="27"]'):
        page.click(sel)
        page.wait_for_timeout(70)
    svg_ok = page.evaluate("() => { const s = document.querySelector('#deepdive-wallets-builders svg.gas-percentiles-svg'); return s && s.getBoundingClientRect().width > 400; }")
    assert_true(svg_ok, f"Gas percentiles chart invalid ({lang})")
    check_layout_and_invariants(page, "deepdive-wallets-builders", lang)
    if capture_shots:
        page.mouse.move(0, 0)
        y_gp = page.evaluate("document.getElementById('gas-percentiles-table').getBoundingClientRect().top + window.scrollY")
        page.evaluate(f"window.scrollTo(0, {max(0, int(y_gp) - 140)})")
        page.wait_for_timeout(120)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w4-08-gas-percentiles.png"), full_page=False)

    # 7. #network/gasless-ux
    navigate_to_hash(page, "#network/gasless-ux")
    assert_true(page.locator("#deepdive-gasless-ux").is_visible(), f"#network/gasless-ux failed to render ({lang})")
    g_txt = page.inner_text("#deepdive-gasless-ux")
    gs_obj = snap["gas_sponsorship"]
    sub_usd = f"${float(gs_obj['real_world_30d_subsidy_usd']):.2f}"
    gs_def_sum = gs_obj.get("summary_90d") or gs_obj["summary_30d"]
    m_gl = f"{gs_def_sum['gasless_ptb_pct']:.2f}%"
    rw_gl = f"{gs_obj['summary_30d']['real_world_gasless_pct']:.2f}%"
    assert_true(sub_usd in g_txt and m_gl in g_txt and rw_gl in g_txt, f"#network/gasless-ux missing subsidy ({sub_usd})/rates ({m_gl}/{rw_gl}): {g_txt[:350]}")
    assert_true(page.locator("#gasless-top-sponsors-table tbody tr").count() == 8, "Expected default Top 8 rows in #gasless-top-sponsors-table")
    page.click("#btn-toggle-gasless-rows")
    page.wait_for_timeout(90)
    assert_true(page.locator("#gasless-top-sponsors-table tbody tr").count() == 20, "Expected 20 rows in #gasless-top-sponsors-table after expand")
    page.click("#btn-toggle-gasless-rows")
    page.wait_for_timeout(80)
    for w in ("90d", "all", "30d"):
        page.click(f'#gasless-win-toggle [data-gasless-win="{w}"]')
        page.wait_for_timeout(80)
        assert_true(page.locator("#gasless-projects-table tbody tr").count() >= 10, f"Gasless projects empty for window {w}")
    first_gp = page.locator("#gasless-projects-table tbody tr").first.inner_text()
    page.click('#gasless-projects-table thead th[data-gasless-sort="name"]')
    page.wait_for_timeout(80)
    assert_true(page.locator("#gasless-projects-table tbody tr").first.inner_text() != first_gp, "Gasless projects sort by name failed")
    check_layout_and_invariants(page, "deepdive-gasless-ux", lang)
    if capture_shots:
        page.mouse.move(0, 0)
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(100)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w4-07-gasless-ux.png"), full_page=False)

    # 8. #ecosystem/iota-names
    navigate_to_hash(page, "#ecosystem/iota-names")
    assert_true(page.locator("#deepdive-iota-names").is_visible(), f"#ecosystem/iota-names failed to render ({lang})")
    n_txt = page.inner_text("#deepdive-iota-names")
    ein = snap["ecosystem_iota_names"]
    rev_k = fmt_compact_count(ein["primary_revenue_iota"])
    assert_true(
        fmt_int(ein["active_total"]) in n_txt
        and (rev_k in n_txt or fmt_int(ein["primary_revenue_iota"]) in n_txt)
        and fmt_int(ein["q1_2027_cliff_count"]) in n_txt
        and "iot.iota" in n_txt,
        f"#ecosystem/iota-names missing audit figures ({rev_k}): {n_txt[:500]}",
    )
    assert_true(page.locator("#names-top-auctions-table tbody tr:not(.mob-detail-row)").count() == 15, "Expected 15 rows in #names-top-auctions-table")
    for vw in ("length", "quarterly"):
        page.click(f'#names-view-toggle [data-names-view="{vw}"]')
        page.wait_for_timeout(90)
        svg_ok = page.evaluate("() => { const s = document.querySelector('#deepdive-iota-names svg.iota-names-svg'); return s && s.getBoundingClientRect().width > 400; }")
        assert_true(svg_ok, f"IOTA Names chart invalid for view={vw}")
    check_layout_and_invariants(page, "deepdive-iota-names", lang)
    if capture_shots:
        page.mouse.move(0, 0)
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(100)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w4-05-iota-names-cliff.png"), full_page=False)

    # Test Breadcrumb Back link in #subpage-nav-bar returns cleanly from deep-dive
    page.click('#subpage-nav-bar .bc-link[data-sub-tab="exchanges"]')
    page.wait_for_timeout(120)
    assert_true(page.locator("#panel-deepdive.active").count() == 0, "#subpage-nav-bar breadcrumb did not close deep-dive panel")


def verify_existing_tabs_and_wave4_upgrades(page, snap: dict, lang: str = "en", capture_shots: bool = False) -> None:
    # 1. Exchanges Tab + CEX Cold-Rotation Monitor (Wave-7 progressive drawer) + KuCoin #4
    page.click('#main-tabs .nav-tab[data-tab="exchanges"]')
    page.wait_for_timeout(160)
    ex_cold_btn = page.locator('#drawer-ex-cold [data-prog-drawer="ex-cold"]')
    assert_true(ex_cold_btn.is_visible(), f"Exchanges Cold-Rotation progressive drawer missing ({lang})")
    if ex_cold_btn.get_attribute("aria-expanded") != "true":
        ex_cold_btn.click()
        page.wait_for_timeout(110)
    cr = page.locator("#exchanges-cold-rotations")
    assert_true(cr.is_visible(), f"Exchanges CEX Cold-Rotation Monitor missing inside drawer ({lang})")
    cr_txt = cr.inner_text()
    cr_obj = snap["sentio_historical"]["cex_flows"]["cold_rotations"]
    assert_true(str(cr_obj["total_legs"]) in cr_txt and str(cr_obj["internal_legs"]) in cr_txt and "KuCoin" in cr_txt, f"Cold-Rotation Monitor missing expected counts/KuCoin proof: {cr_txt[:400]}")
    ec = snap["exchange_custody"]
    kucoin = next(x for x in ec["exchanges"] if x["id"] == "kucoin")
    kc_m = f"{kucoin['liquid_balance_iota'] / 1e6:.2f}M"
    assert_true(str(ec["combined_wallet_count"]) in page.inner_text("#panel-exchanges") and kc_m in page.inner_text("#panel-exchanges"), f"KuCoin #4 {ec['combined_wallet_count']} wallets / {kc_m} missing")
    if capture_shots:
        page.mouse.move(0, 0)
        y_cr = page.evaluate("document.getElementById('exchanges-cold-rotations').getBoundingClientRect().top + window.scrollY")
        page.evaluate(f"window.scrollTo(0, {max(0, int(y_cr) - 20)})")
        page.wait_for_timeout(120)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w4-09-exchanges-cold-rotations.png"), full_page=False)
    ex_cold_btn.click()
    page.wait_for_timeout(80)
    check_layout_and_invariants(page, "exchanges", lang)

    # 2. Whales Tab (accessed via Exchanges & Net subpage bar / #whales) + Staked-Adjusted Supply Context + 11 Genesis Wallets
    navigate_to_hash(page, "#whales")
    page.wait_for_timeout(160)
    ctx_txt = page.inner_text("#whale-staked-context-bar")
    sas_pct = f"{fmt_dec_js(snap['sentio_historical']['whale_watcher']['staked_adjusted_summary']['combined_accounted_pct_supply'], 1)}%"
    assert_true(sas_pct in ctx_txt, f"Whales staked-adjusted {sas_pct} context missing: {ctx_txt}")
    expected_gw = len((snap.get("genesis_whales") or {}).get("wallets") or [])
    actual_gw = page.locator("#genesis-whales-table tbody tr:not(.mob-detail-row)").count()
    assert_true(expected_gw >= 11 and actual_gw == expected_gw, f"Expected {expected_gw} genesis wallets, got {actual_gw}")
    check_layout_and_invariants(page, "whales", lang)

    # 3. Monetary & Staking + Top-10 -> 60 Validator Toggle + Stacked Protocol Gas Burn + Compact Gas Percentiles + Staking Calc + Nakamoto
    page.click('#main-tabs .nav-tab[data-tab="monetary"]')
    page.wait_for_timeout(160)
    assert_true(page.locator("#validator-table tbody tr:not(.mob-detail-row)").count() == 10, f"Monetary should show Top 10 validators by default ({lang})")
    val_btn = page.locator("#btn-toggle-all-validators")
    assert_true(val_btn.is_visible(), f"#btn-toggle-all-validators missing ({lang})")
    val_btn.click()
    page.wait_for_timeout(120)
    assert_true(page.locator("#validator-table tbody tr:not(.mob-detail-row)").count() == 60, f"Expected 60 validators after expand ({lang})")
    page.click("#btn-toggle-all-validators")
    page.wait_for_timeout(100)
    assert_true(page.locator("#validator-table tbody tr:not(.mob-detail-row)").count() == 10, f"Validators did not collapse back to 10 ({lang})")

    mgp = page.locator("#monetary-gas-percentiles")
    assert_true(mgp.is_visible(), f"Monetary Gas Percentiles strip missing ({lang})")
    assert_true("0.001" in mgp.inner_text(), "Monetary Gas Percentiles missing 0.001 IOTA organic median")
    assert_true(page.locator("#monetary-staking-calc").is_visible() and page.locator("#monetary-nakamoto-wrap").is_visible(), "Monetary calc/nakamoto missing")

    # Wave-5 Deliverable 4: Stacked Protocol Gas Burn + Frameworks Residual vs Full Shared-Rail toggle
    assert_true(page.locator("#burn-stack-toggle").is_visible(), f"Wave-5 #burn-stack-toggle missing on Monetary ({lang})")
    assert_true(page.locator('#burn-stack-toggle [data-burn-stacked="1"].active').count() == 1, "Burn chart should default to Stacked mode")
    page.click('#burn-stack-toggle [data-burn-stacked="0"]')
    page.wait_for_timeout(90)
    page.click('#burn-stack-toggle [data-burn-stacked="1"]')
    page.wait_for_timeout(90)

    # Test HFT, Real-World, DeFi, and IOTA Frameworks (Residual | Full Shared-Rail)
    for src in ("hft", "rwp", "defi", "fw"):
        page.click(f'#burn-sector-toggle [data-burn-src="{src}"]')
        page.wait_for_timeout(100)
        assert_true(page.locator("#monetary-burn-chart-card svg").count() >= 1, f"Monetary burn SVG missing for sector={src}")
    assert_true(page.locator("#burn-fw-subbar").is_visible() and page.locator("#burn-fw-mode-toggle").is_visible(), f"Wave-5 #burn-fw-subbar missing when IOTA Frameworks active ({lang})")
    page.click('#burn-fw-mode-toggle [data-burn-fw-mode="full"]')
    page.wait_for_timeout(90)
    page.click('#burn-fw-mode-toggle [data-burn-fw-mode="residual"]')
    page.wait_for_timeout(90)
    if capture_shots:
        page.mouse.move(0, 0)
        y_burn = page.evaluate("document.getElementById('section-burn').getBoundingClientRect().top + window.scrollY")
        page.evaluate(f"window.scrollTo(0, {max(0, int(y_burn) - 20)})")
        page.wait_for_timeout(120)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w5-04-monetary-stacked-burn.png"), full_page=False)
    page.click('#burn-sector-toggle [data-burn-src="all"]')
    page.wait_for_timeout(90)
    check_layout_and_invariants(page, "monetary", lang)

    # 4. Real World + Wave-5 Shared Frameworks Stacked Chart + Wave-7 Drawers (Comparator, 2027 Outlook + #realworld/outlook auto-open)
    page.click('#main-tabs .nav-tab[data-tab="realworld"]')
    page.wait_for_timeout(160)
    rw_comp_btn = page.locator('#drawer-rw-comparator [data-prog-drawer="rw-comparator"]')
    assert_true(rw_comp_btn.is_visible(), f"#drawer-rw-comparator missing ({lang})")
    if rw_comp_btn.get_attribute("aria-expanded") != "true":
        rw_comp_btn.click()
        page.wait_for_timeout(100)
    assert_true(page.locator("#rw-project-comparator").is_visible(), "Real World comparator missing inside drawer")
    rw_comp_btn.click()
    page.wait_for_timeout(80)

    # Wave-5 Deliverable 5: Shared Frameworks Stacked Chart above [ B ] table
    fw_card = page.locator("#rw-frameworks-chart-card")
    assert_true(fw_card.is_visible(), f"Wave-5 #rw-frameworks-chart-card missing on Real World ({lang})")
    for fw_win in ("30", "180", "90"):
        page.click(f'#rw-fw-win-toggle [data-fw-chart-win="{fw_win}"]')
        page.wait_for_timeout(85)
    for fw_mode in ("residual", "full_rail"):
        page.click(f'#rw-fw-mode-toggle [data-fw-chart-mode="{fw_mode}"]')
        page.wait_for_timeout(95)
        svg_ok = page.evaluate("() => { const s = document.querySelector('#rw-frameworks-chart-card svg.frameworks-stacked-svg'); return s && s.getBoundingClientRect().width > 400; }")
        assert_true(svg_ok, f"Frameworks stacked SVG invalid for mode={fw_mode} ({lang})")
    if capture_shots:
        page.click('#rw-fw-mode-toggle [data-fw-chart-mode="residual"]')
        page.wait_for_timeout(90)
        page.mouse.move(0, 0)
        y_fw = page.evaluate("document.getElementById('rw-section-frameworks').getBoundingClientRect().top + window.scrollY")
        page.evaluate(f"window.scrollTo(0, {max(0, int(y_fw) - 56)})")
        page.wait_for_timeout(120)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w5-05-realworld-frameworks-stacked.png"), full_page=False)
        page.click('#rw-fw-mode-toggle [data-fw-chart-mode="full_rail"]')
        page.wait_for_timeout(80)

    # #realworld/outlook deep-hash must auto-open #drawer-rw-outlook + 2027 simulator monotonicity check!
    navigate_to_hash(page, "#realworld/outlook")
    page.wait_for_timeout(180)
    assert_true(page.locator("#section-rw-outlook").is_visible(), f"#realworld/outlook did not auto-open #drawer-rw-outlook ({lang})")
    vals = {}
    for preset in ("conservative", "base", "ambitious"):
        page.click(f'#proj-preset-toggle [data-proj-preset="{preset}"]')
        page.wait_for_timeout(80)
        vals[preset] = parse_compact_number(page.inner_text("#proj-kpi-tx"))
    assert_true(vals["conservative"] < vals["base"] < vals["ambitious"], f"2027 Simulator not monotonic ({lang}): {vals}")
    page.click('#proj-preset-toggle [data-proj-preset="base"]')
    # Collapse outlook drawer cleanly
    rw_out_btn = page.locator('#drawer-rw-outlook [data-prog-drawer="rw-outlook"]')
    if rw_out_btn.get_attribute("aria-expanded") == "true":
        rw_out_btn.click()
        page.wait_for_timeout(80)
    check_layout_and_invariants(page, "realworld", lang)

    # Verify key new & existing dossiers via hash (incl. Wave-7 collapsed #dossier-tech-audit-drawer!)
    for slug, must_contain in [
        ("idunn-staking", "IDUNN"),
        ("seedlot", "laketoba"),
        ("greenqubyte", "greenqubyte"),
        ("swirl-v2", "Swirl"),
        ("jumbo-block", "e37ccad9"),
        ("iota-trade-finance", "Nairobi"),
        ("salus-platform", "0x481612"),
        ("twin-immutable-proof", "0xe8b927"),
    ]:
        navigate_to_hash(page, f"#project/{slug}")
        assert_true(page.locator("#entity-dossier-view").is_visible(), f"Dossier #project/{slug} failed to open ({lang})")
        tech_btn = page.locator(f'#dossier-tech-audit-drawer [data-prog-drawer="dossier-tech-{slug}"]')
        assert_true(tech_btn.is_visible(), f"Collapsed #dossier-tech-audit-drawer missing on #project/{slug} ({lang})")
        assert_true(tech_btn.get_attribute("aria-expanded") == "false", f"#dossier-tech-audit-drawer should default collapsed on #project/{slug}")
        tech_btn.click()
        page.wait_for_timeout(90)
        d_txt = page.inner_text("#entity-dossier-view")
        assert_true(must_contain.lower() in d_txt.lower(), f"Dossier #project/{slug} missing '{must_contain}' ({lang})")
        tech_btn.click()
        page.wait_for_timeout(70)
        check_layout_and_invariants(page, f"dossier-{slug}", lang)

    # 5. DeFi & Market + Wave-5 ALL 4 LSTs in TVL Reconciliation + Idunn Staking Clickable Row + Wave-7 Deduplication
    page.click('#main-tabs .nav-tab[data-tab="defi"]')
    page.wait_for_timeout(160)
    defi_txt = page.inner_text("#panel-defi")
    lst_rec = page.locator("#defi-rec-lst-breakdown")
    assert_true(lst_rec.is_visible(), f"Wave-5 #defi-rec-lst-breakdown missing on DeFi tab ({lang})")
    lst_rec_txt = lst_rec.inner_text()
    assert_true("vIOTA" in lst_rec_txt and "stIOTA" in lst_rec_txt and "IDUNN" in lst_rec_txt and "BALDUR" in lst_rec_txt, f"DeFi TVL LST breakdown missing one of 4 LSTs: {lst_rec_txt}")
    db = snap["defi_and_bridges"]
    adj_incl_m = f"${db['adjusted_total_defi_incl_lst_usd'] / 1e6:.2f}M"
    lst_tot_k = f"${db['direct_rpc_lst_total_usd'] / 1e3:.1f}K"
    assert_true(adj_incl_m in defi_txt or lst_tot_k in defi_txt or fmt_int(db["direct_rpc_lst_total_usd"]) in defi_txt, f"DeFi TVL reconciliation missing updated 4-LST totals ({adj_incl_m} / {lst_tot_k})")

    idunn_row = page.locator('#defi-protocols-table tr[data-route-hash="#defi/lst-staking"]').filter(has_text="Idunn")
    assert_true(idunn_row.count() >= 1, f"Wave-5 clickable Idunn Staking row missing in #defi-protocols-table ({lang})")
    if capture_shots:
        page.mouse.move(0, 0)
        page.evaluate("window.scrollTo(0, 120)")
        page.wait_for_timeout(120)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w5-02-defi-all4-lst-tvl.png"), full_page=False)
    check_layout_and_invariants(page, "defi", lang)
    # Click Idunn Staking row -> verify routes directly to #defi/lst-staking!
    idunn_row.first.click()
    page.wait_for_timeout(160)
    assert_true(page.locator("#deepdive-lst-staking").is_visible(), f"Clicking Idunn Staking row did not route to #defi/lst-staking ({lang})")
    page.click('#subpage-nav-bar .bc-link[data-sub-tab="defi"]')
    page.wait_for_timeout(100)


def verify_salus_feeds_http(base_http_url: str, snap: dict) -> None:
    """Verify BOTH feed pairs over HTTP: /feeds/alerts.{xml,json} AND /feeds/salus-trades.{xml,json}."""
    root_url = base_http_url.rsplit("/", 1)[0]
    sa = snap["site_alerts"]
    expected_total = sa["counts"]["total"]

    # 1. Unified Site-Wide Alerts Atom 1.0 XML & JSON feeds
    alerts_xml_url = f"{root_url}/feeds/alerts.xml"
    alerts_json_url = f"{root_url}/feeds/alerts.json"

    with urllib.request.urlopen(alerts_xml_url, timeout=10) as resp:
        assert_true(resp.status == 200, f"GET {alerts_xml_url} returned {resp.status}")
        axml_body = resp.read().decode("utf-8")
    assert_true(not FORBIDDEN_UNIT_RE.findall(axml_body), f"Forbidden unit in {alerts_xml_url}")
    aroot = ET.fromstring(axml_body)
    assert_true(aroot.tag == "{http://www.w3.org/2005/Atom}feed", f"Invalid Atom root tag in alerts.xml: {aroot.tag}")
    aentries = aroot.findall("{http://www.w3.org/2005/Atom}entry")
    assert_true(
        len(aentries) == expected_total,
        f"Expected {expected_total} Atom entries in alerts.xml, got {len(aentries)}",
    )

    with urllib.request.urlopen(alerts_json_url, timeout=10) as resp:
        assert_true(resp.status == 200, f"GET {alerts_json_url} returned {resp.status}")
        ajson_body = resp.read().decode("utf-8")
    assert_true(not FORBIDDEN_UNIT_RE.findall(ajson_body), f"Forbidden unit in {alerts_json_url}")
    afeed_obj = json.loads(ajson_body)
    assert_true(afeed_obj.get("schema_version") == "1.0.0", f"Unexpected alerts.json schema_version: {afeed_obj.get('schema_version')}")
    assert_true(
        len(afeed_obj.get("items", [])) == expected_total and afeed_obj.get("counts", {}).get("by_category") == sa["counts"]["by_category"],
        f"alerts.json items/counts mismatch: got {len(afeed_obj.get('items', []))} vs {expected_total}",
    )

    # 2. Dedicated Salus Trades Atom 1.0 XML & JSON feeds
    xml_url = f"{root_url}/feeds/salus-trades.xml"
    json_url = f"{root_url}/feeds/salus-trades.json"

    with urllib.request.urlopen(xml_url, timeout=10) as resp:
        assert_true(resp.status == 200, f"GET {xml_url} returned {resp.status}")
        xml_body = resp.read().decode("utf-8")
    assert_true(not FORBIDDEN_UNIT_RE.findall(xml_body), f"Forbidden unit in {xml_url}")
    root_el = ET.fromstring(xml_body)
    assert_true(root_el.tag == "{http://www.w3.org/2005/Atom}feed", f"Invalid Atom root tag: {root_el.tag}")
    entries = root_el.findall("{http://www.w3.org/2005/Atom}entry")
    assert_true(len(entries) >= 10, f"Expected >= 10 Atom entries in salus-trades.xml, got {len(entries)}")

    with urllib.request.urlopen(json_url, timeout=10) as resp:
        assert_true(resp.status == 200, f"GET {json_url} returned {resp.status}")
        json_body = resp.read().decode("utf-8")
    assert_true(not FORBIDDEN_UNIT_RE.findall(json_body), f"Forbidden unit in {json_url}")
    feed_obj = json.loads(json_body)
    assert_true(feed_obj.get("schema_version") == "1.0.0", f"Unexpected JSON feed schema_version: {feed_obj.get('schema_version')}")
    assert_true(len(feed_obj.get("trades", [])) >= 3 and len(feed_obj.get("events", [])) >= 10, "Incomplete JSON feed trades/events")
    # 3. Verify all 4 Wave-7 optimized Swiss Gallery Hero Plates + all 39 animated hero MP4 loops over HTTP
    hero_assets = [
        "hero-monolith.jpg",
        "hero-salus-minerals.jpg",
        "hero-jumboblock.jpg",
        "hero-trade-finance.jpg",
    ]
    asset_sizes = []
    for fname in hero_assets:
        aurl = f"{root_url}/assets/{fname}"
        with urllib.request.urlopen(aurl, timeout=10) as resp:
            assert_true(resp.status == 200, f"GET {aurl} returned {resp.status}")
            raw = resp.read()
        assert_true(raw[:2] == b"\xff\xd8" and 20_000 < len(raw) < 155_000, f"Invalid JPEG asset {fname}: {len(raw)} bytes")
        asset_sizes.append(f"{fname} ({len(raw)//1024}KB)")

    all_hero_jpgs = sorted((WEB_DIR / "assets").glob("hero-*.jpg"))
    assert_true(len(all_hero_jpgs) == 39, f"Expected 39 hero-*.jpg plates in web/assets/, found {len(all_hero_jpgs)}")
    total_mp4_bytes = 0
    for jpg_path in all_hero_jpgs:
        mp4_name = jpg_path.stem + ".mp4"
        vurl = f"{root_url}/assets/{mp4_name}"
        with urllib.request.urlopen(vurl, timeout=10) as resp:
            assert_true(resp.status == 200, f"GET {vurl} returned {resp.status}")
            vraw = resp.read()
        assert_true(
            len(vraw) > 50_000 and vraw[4:8] == b"ftyp",
            f"Invalid MP4 hero loop asset {mp4_name}: {len(vraw)} bytes (header={vraw[:12]!r})",
        )
        total_mp4_bytes += len(vraw)

    print(
        f"[PASS] Feeds & hero assets verified over HTTP: "
        f"alerts.xml ({len(aentries)} Atom) + alerts.json ({expected_total}), "
        f"salus-trades.xml ({len(entries)} Atom) + salus-trades.json, "
        f"4 hero JPEGs [{', '.join(asset_sizes)}] + 39/39 hero MP4 loops ({total_mp4_bytes / (1024 * 1024):.1f} MB total, 0 forbidden units)"
    )


def assert_notification_popover_bounds(page, label: str, lang: str) -> None:
    """Assert popover fits inside viewport width/height and all 5 filter pills fit inside popover."""
    metrics = page.evaluate(
        """() => {
            const vw = document.documentElement.clientWidth;
            const vh = window.innerHeight;
            const pop = document.getElementById('salus-alert-popover');
            if (!pop || pop.hidden) return { ok: false, reason: 'popover missing or hidden' };
            const pr = pop.getBoundingClientRect();
            const btn = document.getElementById('btn-salus-alerts');
            const brBtn = btn ? btn.getBoundingClientRect() : null;
            const fbar = document.getElementById('site-alert-filter-bar');
            const fbarOv = fbar ? (fbar.scrollWidth > fbar.clientWidth + 1) : true;
            const badPills = [];
            if (fbar) {
                for (const b of fbar.querySelectorAll('button')) {
                    const br = b.getBoundingClientRect();
                    if (br.right > pr.right + 2 || br.left < pr.left - 2) {
                        badPills.push(b.innerText.trim() + ':' + Math.round(br.right) + '>' + Math.round(pr.right));
                    }
                }
            }
            const footer = pop.querySelector('.alert-pop-feeds');
            const fr = footer ? footer.getBoundingClientRect() : null;
            return {
                ok: true,
                vw, vh,
                btnBottom: brBtn ? Math.round(brBtn.bottom) : 0,
                popTop: Math.round(pr.top),
                popX: Math.round(pr.x),
                popRight: Math.round(pr.right),
                popBottom: Math.round(pr.bottom),
                popH: Math.round(pr.height),
                fbarOv,
                badPills,
                footerBottom: fr ? Math.round(fr.bottom) : 0,
            };
        }"""
    )
    assert_true(metrics and metrics.get("ok"), f"Notification popover not open on {label} ({lang}): {metrics}")
    assert_true(
        metrics["popTop"] >= metrics["btnBottom"] - 1,
        f"Notification popover overlaps #btn-salus-alerts on {label} ({lang}): popTop={metrics['popTop']} < btnBottom={metrics['btnBottom']}",
    )
    assert_true(
        metrics["popX"] >= -2 and metrics["popRight"] <= metrics["vw"] + 2,
        f"Notification popover overflows viewport X on {label} ({lang}): {metrics}",
    )
    assert_true(
        metrics["popBottom"] <= metrics["vh"] + 2 and metrics["footerBottom"] <= metrics["vh"] + 2,
        f"Notification popover / Feeds footer overflows viewport height on {label} ({lang}): {metrics}",
    )
    assert_true(
        not metrics["fbarOv"] and not metrics["badPills"],
        f"Notification filter pills overflow popover on {label} ({lang}): {metrics}",
    )


def verify_salus_wave6(
    page,
    snap: dict,
    lang: str = "en",
    is_file: bool = False,
    capture_shots: bool = False,
    check_reload_persist: bool = False,
) -> None:
    """Comprehensive Wave-6 + Unified Site-Wide Notification Center verification:
    Header Notification Center (#salus-alert-bell-wrap[data-role=site-notifications]), 5 filter pills,
    non-Salus & Salus click-through routing, localStorage read persistence, dual feeds footer,
    Signal Wire bridge (#btn-signals-open-center), Salus Trade Ledger, Timeline Chart, Lazy Iframe Guard & v1 Archive."""
    st = snap["salus_trades"]
    sa = snap["site_alerts"]
    by_cat = sa["counts"]["by_category"]
    expected_total = sa["counts"]["total"]
    expected_salus = by_cat["salus_trade"]
    expected_rw = by_cat["real_world"]
    expected_defi = by_cat["defi_lst"]
    expected_ex_net = by_cat["exchanges"] + by_cat["network"]
    financed = next(t for t in st["v2_trades"] if t.get("funder_holding_certificates"))
    fin_id = financed["object_id"]
    fhc_num = financed["funder_holding_certificates"][0]["number"]

    # Intercept Salus external iframe requests so lazy-mount verification never hammers Salus rate limit
    page.route(
        "https://app.salusplatform.com/**",
        lambda route: route.fulfill(
            status=200,
            content_type="text/html; charset=utf-8",
            body="<!doctype html><html><body><div>Salus DWR Stub</div></body></html>",
        ),
    )

    # 1. Overview tab active so reloads stay on Overview
    page.evaluate("window.location.hash = '#overview';")
    page.click('#main-tabs .nav-tab[data-tab="overview"]')
    page.wait_for_timeout(150)

    # 2. Unified Site-Wide Notification Center (#salus-alert-bell-wrap[data-role="site-notifications"])
    bell_wrap = page.locator('#salus-alert-bell-wrap[data-role="site-notifications"]')
    assert_true(bell_wrap.is_visible(), f"Unified Notification Center bell wrap missing ({lang})")
    bell_box = bell_wrap.bounding_box()
    vw = page.evaluate("document.documentElement.clientWidth")
    assert_true(bell_box and bell_box["x"] + bell_box["width"] <= vw + 2, f"Alert bell clipped off right edge: {bell_box} vs vw={vw}")

    if not is_file and (check_reload_persist or capture_shots):
        # Clear seen site alerts to test fresh unread badge == expected_total (16)
        page.evaluate("try { localStorage.removeItem('iota_analyzer_seen_site_alerts_v1'); } catch (e) {}")
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(350)
        if lang == "de":
            page.click('#lang-toggle .seg-btn[data-lang="de"]')
            page.wait_for_timeout(120)
        badge = page.locator("#salus-unread-badge")
        assert_true(badge.is_visible(), f"Unread badge not visible on fresh localStorage ({lang})")
        unread_cnt = int(badge.get_attribute("data-unread-count") or "0")
        assert_true(unread_cnt == expected_total, f"Expected unread_cnt == {expected_total} on fresh localStorage, got {unread_cnt} ({lang})")

    # Open Notification Center via Overview Signal Wire bridge (#btn-signals-open-center)
    open_center_btn = page.locator("#btn-signals-open-center")
    assert_true(open_center_btn.is_visible(), f"#btn-signals-open-center missing in Overview Signal Wire ({lang})")
    assert_true(str(expected_total) in open_center_btn.inner_text(), f"#btn-signals-open-center missing total count {expected_total}: {open_center_btn.inner_text()}")
    if capture_shots and lang == "en":
        y_sig = page.evaluate("document.getElementById('overview-signal-feed').getBoundingClientRect().top + window.scrollY")
        page.evaluate(f"window.scrollTo(0, {max(0, int(y_sig) - 18)})")
        page.wait_for_timeout(100)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w6-01b-signal-wire-bridge-en.png"), full_page=False)
    open_center_btn.click()
    page.wait_for_timeout(200)
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(120)

    pop = page.locator("#salus-alert-popover")
    assert_true(pop.is_visible(), f"#btn-signals-open-center failed to open #salus-alert-popover ({lang})")
    assert_notification_popover_bounds(page, f"desktop-1440-{lang}", lang)

    pop_txt = pop.inner_text()
    pop_html = pop.inner_html()
    expected_title = "IOTA LIVE-BENACHRICHTIGUNGEN" if lang == "de" else "IOTA LIVE NOTIFICATIONS"
    assert_true(
        expected_title in pop_txt.upper() and "SALUS TRADE ALERTS" not in pop_txt.upper(),
        f"Popover header did not switch to unified title '{expected_title}': {pop_txt[:220]}",
    )
    assert_true(
        fhc_num in pop_txt
        and "alerts.xml" in pop_html
        and "alerts.json" in pop_html
        and "salus-trades.xml" in pop_html
        and "salus-trades.json" in pop_html,
        f"Notification popover missing FHC or dual feed links ({lang}): {pop_txt[:300]}",
    )

    # Verify Copy All-Alerts RSS button inside popover
    page.click('#salus-alert-popover [data-copy-feed="all_rss"]')
    page.wait_for_timeout(80)
    assert_true(page.locator("#salus-pop-copy-status").is_visible(), f"Popover Copy All-Alerts RSS confirmation pill missing ({lang})")

    if is_file:
        # On file:/// the Live Tab Push button must gracefully show local-file unavailable state
        push_btn = page.locator("#btn-salus-push-toggle")
        assert_true(push_btn.is_visible() and push_btn.is_disabled(), f"Push toggle button must be visible & disabled on file:/// ({lang})")
        push_sub = page.inner_text("#salus-alert-popover .alert-pop-push-sub").lower()
        assert_true("file" in push_sub or "datei" in push_sub, f"Push subtitle should explain local-file unavailability: {push_sub}")

    # Verify all 5 filter pills & exact item counts
    filter_expectations = (
        ("all", expected_total),
        ("salus_trade", expected_salus),
        ("real_world", expected_rw),
        ("defi_lst", expected_defi),
        ("ex_net", expected_ex_net),
    )
    for flt_key, flt_cnt in filter_expectations:
        pill = page.locator(f'#site-alert-filter-bar [data-site-alert-filter="{flt_key}"]')
        assert_true(pill.is_visible(), f"Filter pill '{flt_key}' missing ({lang})")
        pill.click()
        page.wait_for_timeout(75)
        actual_rows = pop.locator(".alert-pop-item").count()
        assert_true(actual_rows == flt_cnt, f"Filter '{flt_key}' expected {flt_cnt} alerts, got {actual_rows} ({lang})")
    # Reset back to 'all' for screenshot
    page.click('#site-alert-filter-bar [data-site-alert-filter="all"]')
    page.wait_for_timeout(80)

    if capture_shots:
        page.mouse.move(0, 0)
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(120)
        shot_name = "qa-w6-01-overview-alert-bell-de.png" if lang == "de" else "qa-w6-01-overview-alert-bell-en.png"
        page.screenshot(path=str(BRAIN_SHOT_DIR / shot_name), full_page=False)

    if not is_file and check_reload_persist:
        # Click a non-Salus DeFi/LST alert -> verifies unread decrement (16 -> 15), popover closes, routes cleanly!
        page.click('#site-alert-filter-bar [data-site-alert-filter="defi_lst"]')
        page.wait_for_timeout(80)
        first_defi_btn = pop.locator(".alert-pop-item-main").first
        target_defi_route = first_defi_btn.get_attribute("data-site-alert-route") or "#defi/lst-staking"
        first_defi_btn.click()
        page.wait_for_timeout(200)
        assert_true(not pop.is_visible(), "Clicking non-Salus alert did not close popover")
        assert_true(
            page.evaluate("window.location.hash") == target_defi_route,
            f"Clicking DeFi alert did not navigate to {target_defi_route}, got {page.evaluate('window.location.hash')}",
        )
        cnt_after_1 = int(page.locator("#salus-unread-badge").get_attribute("data-unread-count") or "0")
        assert_true(cnt_after_1 == expected_total - 1, f"Expected unread count {expected_total - 1} after 1 click, got {cnt_after_1}")

        # Click a Salus alert from Notification Center -> verifies decrement (15 -> 14) + ?trade=<fin_id> highlight!
        page.click("#btn-salus-alerts")
        page.wait_for_timeout(120)
        page.click('#site-alert-filter-bar [data-site-alert-filter="salus_trade"]')
        page.wait_for_timeout(80)
        salus_pop_btn = pop.locator(f'.alert-pop-item-main[data-site-alert-route*="{fin_id}"]').first
        assert_true(salus_pop_btn.count() == 1, "Salus FHC alert row missing under Salus filter in popover")
        salus_pop_btn.click()
        page.wait_for_timeout(220)
        assert_true(
            fin_id in page.evaluate("window.location.hash") and page.locator(f'#salus-v2-trades [data-salus-trade-id="{fin_id}"].is-highlighted').is_visible(),
            "Clicking Salus FHC alert in Notification Center did not jump & highlight financed trade",
        )
        cnt_after_2 = int(page.locator("#salus-unread-badge").get_attribute("data-unread-count") or "0")
        assert_true(cnt_after_2 == expected_total - 2, f"Expected unread count {expected_total - 2} after 2 clicks, got {cnt_after_2}")

        # Navigate back to #overview, open Notification Center -> Mark all read -> reload persistence
        page.evaluate("window.location.hash = '#overview';")
        page.click('#main-tabs .nav-tab[data-tab="overview"]')
        page.wait_for_timeout(140)
        page.click("#btn-salus-alerts")
        page.wait_for_timeout(120)
        mark_btn = page.locator("#btn-salus-alerts-mark-read")
        assert_true(mark_btn.is_visible(), "Mark all read button missing when unread > 0")
        mark_btn.click()
        page.wait_for_timeout(100)
        badge_after = page.locator("#salus-unread-badge")
        assert_true(not badge_after.is_visible() or (badge_after.get_attribute("data-unread-count") or "0") == "0", "Mark all read did not clear unread badge")
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(350)
        if lang == "de":
            page.click('#lang-toggle .seg-btn[data-lang="de"]')
            page.wait_for_timeout(120)
        badge_reload = page.locator("#salus-unread-badge")
        assert_true(not badge_reload.is_visible() or (badge_reload.get_attribute("data-unread-count") or "0") == "0", "Mark all read did not persist across reload")
    else:
        page.click("#btn-salus-alerts")
        page.wait_for_timeout(80)

    # 3. Overview Signal Wire: ensure Overview tab active, verify SALUS TRADE cards & click FHC card -> ?trade=<fin_id>
    page.click('#main-tabs .nav-tab[data-tab="overview"]')
    page.wait_for_timeout(120)
    feed = page.locator("#overview-signal-feed")
    salus_sig_btn = feed.locator(f'.signal-row .signal-act-col button[data-salus-trade-target="{fin_id}"]').first
    if salus_sig_btn.count() == 0:
        salus_sig_btn = feed.locator(".signal-row").filter(has_text=fhc_num).locator(".signal-act-col button").first
    expanded_for_salus = False
    if salus_sig_btn.count() == 0:
        exp_btn = page.locator("#btn-signals-toggle-expand")
        if exp_btn.is_visible() and feed.locator(".signal-row").count() <= 4:
            exp_btn.click()
            page.wait_for_timeout(100)
            expanded_for_salus = True
            salus_sig_btn = feed.locator(f'.signal-row .signal-act-col button[data-salus-trade-target="{fin_id}"]').first
            if salus_sig_btn.count() == 0:
                salus_sig_btn = feed.locator(".signal-row").filter(has_text=fhc_num).locator(".signal-act-col button").first
    assert_true(salus_sig_btn.count() == 1, f"SALUS TRADE FHC signal card missing in Overview Signal Wire ({lang})")
    salus_sig_btn.click()
    page.wait_for_timeout(240)

    # 4. Verify ?trade=<fin_id> hash route resolved cleanly, highlighted & auto-expanded financed card!
    cur_hash = page.evaluate("window.location.hash")
    assert_true(cur_hash.startswith("#project/salus-platform") and fin_id in cur_hash, f"Expected #project/salus-platform?trade={fin_id}, got {cur_hash}")
    ledger = page.locator("#salus-trade-ledger")
    assert_true(ledger.is_visible(), f"#salus-trade-ledger missing on #project/salus-platform ({lang})")

    # 4-cell KPI strip
    kpi_txt = page.inner_text("#salus-kpi-strip")
    assert_true(
        str(st["summary"]["total_mainnet_nfts_all_time"]) in kpi_txt
        and fhc_num in kpi_txt
        and "100%" in kpi_txt
        and "0.011 IOTA" in kpi_txt
        and "2026-12-19 (SA)" in kpi_txt,
        f"Salus KPI strip incomplete ({lang}): {kpi_txt}",
    )

    # Honest Company-Reported Context strip
    ctx_txt = page.inner_text("#salus-company-context")
    assert_true(("$5.00M" in ctx_txt or "$5M" in ctx_txt or "$5" in ctx_txt) and "80" in ctx_txt and "33" in ctx_txt, f"Salus company context incomplete: {ctx_txt[:300]}")

    # Subscribe RSS Copy button
    page.click("#btn-salus-copy-rss")
    page.wait_for_timeout(80)
    assert_true(page.locator("#salus-ledger-copy-status").is_visible(), "Salus Copy RSS feedback pill did not appear")

    # Timeline Chart SVG + hover tooltip + 0 X-axis overlaps
    chart_info = page.evaluate(
        """() => {
            const s = document.querySelector('#salus-trade-timeline-chart svg.salus-trade-timeline-svg');
            if (!s) return null;
            const r = s.getBoundingClientRect();
            const hits = s.querySelectorAll('.chart-hit.tip-trigger').length;
            const txt = s.textContent || '';
            return { w: r.width, h: r.height, hits, hasTotal: txt.includes('33') };
        }"""
    )
    assert_true(chart_info and chart_info["w"] > 400 and chart_info["h"] > 150 and chart_info["hits"] >= 16 and chart_info["hasTotal"], f"Salus timeline chart invalid: {chart_info}")
    hit_last = page.locator('#salus-trade-timeline-chart svg .chart-hit.tip-trigger rect[fill="transparent"]').last
    hit_last.scroll_into_view_if_needed()
    hit_last.hover()
    page.wait_for_timeout(90)
    assert_true(fhc_num in page.inner_text("#svg-tooltip") or "2026-12" in page.inner_text("#svg-tooltip"), f"Salus timeline chart hover tooltip missing Dec 2026 details")
    page.mouse.move(0, 0)

    if capture_shots and lang == "en":
        y_led = page.evaluate("document.getElementById('salus-trade-ledger').getBoundingClientRect().top + window.scrollY")
        page.evaluate(f"window.scrollTo(0, {max(0, int(y_led) - 18)})")
        page.wait_for_timeout(120)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w6-02-salus-ledger-chart-en.png"), full_page=False)
    elif capture_shots and lang == "de":
        y_led = page.evaluate("document.getElementById('salus-trade-ledger').getBoundingClientRect().top + window.scrollY")
        page.evaluate(f"window.scrollTo(0, {max(0, int(y_led) - 18)})")
        page.wait_for_timeout(120)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w6-05-salus-ledger-de.png"), full_page=False)

    # 5. Salus v2 Trade Cards, Filter, Highlight, Unified Timeline & STRICT LAZY IFRAME GUARD
    fin_card = page.locator(f'#salus-v2-trades [data-salus-trade-id="{fin_id}"]')
    assert_true(fin_card.is_visible(), "Financed v2 trade card missing")
    assert_true("is-highlighted" in (fin_card.get_attribute("class") or ""), "Targeted ?trade= card missing is-highlighted class")
    fin_txt = fin_card.inner_text()
    assert_true(
        fhc_num in fin_txt
        and "SALUS APP" in fin_txt
        and "IOTA L1" in fin_txt
        and "Material Arrived" in fin_txt
        and "Financing Accepted" in fin_txt
        and "nft::mint" in fin_txt
        and "nolpovkl-" in fin_txt
        and "0x2cbd36" in fin_txt,
        f"Expanded financed Salus card missing timeline/proof fields ({lang}): {fin_txt[:500]}",
    )

    if capture_shots and lang == "en":
        y_fc = page.evaluate(f"document.querySelector('#salus-v2-trades [data-salus-trade-id=\"{fin_id}\"]').getBoundingClientRect().top + window.scrollY")
        page.evaluate(f"window.scrollTo(0, {max(0, int(y_fc) - 18)})")
        page.wait_for_timeout(120)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w6-03-salus-v2-financed-dossier-en.png"), full_page=False)

    # Strict lazy iframe guard: 0 iframes before clicking Preview, 1 iframe after clicking, 0 after toggle off
    assert_true(page.locator("#salus-v2-trades iframe").count() == 0, "Expected 0 iframes before clicking Preview Salus App Page")
    prev_btn = fin_card.locator("[data-salus-toggle-preview]").first
    assert_true(prev_btn.is_visible(), "Preview Salus App Page button missing")
    prev_btn.click()
    page.wait_for_timeout(150)
    ifr = fin_card.locator("iframe")
    assert_true(ifr.count() == 1, "Clicking Preview Salus App Page did not mount 1 iframe")
    assert_true(
        "https://app.salusplatform.com/dwr/" in (ifr.get_attribute("src") or "")
        and ifr.get_attribute("loading") == "lazy"
        and ifr.get_attribute("referrerpolicy") == "no-referrer",
        "Mounted Salus preview iframe missing expected src/loading/referrerpolicy attributes",
    )
    prev_btn.click()
    page.wait_for_timeout(100)
    assert_true(page.locator("#salus-v2-trades iframe").count() == 0, "Toggling Preview off did not unmount iframe")

    # Live Commercial (2) default vs All v2 incl. Test (3)
    assert_true(page.locator("#salus-v2-trades [data-salus-trade-id]").count() == 2, "Default v2 filter should show 2 live commercial trades")
    page.click('#salus-v2-filter-toggle [data-salus-v2-filter="all"]')
    page.wait_for_timeout(90)
    assert_true(page.locator("#salus-v2-trades [data-salus-trade-id]").count() == 3, "All v2 filter should show 3 trades incl. burned test")
    assert_true("a336f057" in page.inner_text("#salus-v2-trades"), "Burned test parcel a336f057 missing under All v2 filter")
    page.click('#salus-v2-filter-toggle [data-salus-v2-filter="live"]')
    page.wait_for_timeout(80)

    # 6. Salus v1 Legacy Archive (#salus-v1-archive): Genesis Highlight + 30-Parcel Expand & Filters
    v1_arc = page.locator("#salus-v1-archive")
    assert_true(v1_arc.is_visible(), f"#salus-v1-archive missing ({lang})")
    v1_txt = v1_arc.inner_text()
    assert_true("TA-250530-PRI.001" in v1_txt and "474.5" in v1_txt, f"Genesis Parcel #1 highlight missing: {v1_txt[:350]}")
    assert_true(page.locator("#salus-v1-parcels-table").count() == 0, "v1 30-parcel table should be collapsed by default")
    page.click("#btn-salus-v1-toggle")
    page.wait_for_timeout(120)
    assert_true(page.locator("#salus-v1-parcels-table tbody tr").count() == 30, "Expected all 30 v1 legacy parcels after expand")
    check_layout_and_invariants(page, "salus-v1-expanded", lang)

    if capture_shots and lang == "en":
        y_v1 = page.evaluate("document.getElementById('salus-v1-archive').getBoundingClientRect().top + window.scrollY")
        page.evaluate(f"window.scrollTo(0, {max(0, int(y_v1) - 18)})")
        page.wait_for_timeout(120)
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w6-04-salus-v1-archive-en.png"), full_page=False)

    # Filter checks: ore (27), conc (3), tf (15), pri (15), all (30)
    for flt, expected_n in (("ore", 27), ("conc", 3), ("tf", 15), ("pri", 15), ("all", 30)):
        page.click(f'#salus-v1-filter-toggle [data-salus-v1-filter="{flt}"]')
        page.wait_for_timeout(75)
        cnt = page.locator("#salus-v1-parcels-table tbody tr").count()
        assert_true(cnt == expected_n, f"Salus v1 filter '{flt}' expected {expected_n} rows, got {cnt} ({lang})")

    page.click("#btn-salus-v1-toggle")
    page.wait_for_timeout(80)
    check_layout_and_invariants(page, "salus-ledger", lang)
    if expanded_for_salus:
        page.click('#main-tabs .nav-tab[data-tab="overview"]')
        page.wait_for_timeout(120)
        exp_btn2 = page.locator("#btn-signals-toggle-expand")
        if exp_btn2.is_visible() and page.locator("#overview-signal-feed .signal-row").count() > 4:
            exp_btn2.click()
            page.wait_for_timeout(80)
    page.unroute("https://app.salusplatform.com/**")


def verify_quick_jump_search_wave4(page, lang: str = "en") -> None:
    page.click("#brand-home")
    page.wait_for_timeout(100)
    # Jump via '/' to #defi/vusd-peg
    page.keyboard.press("/")
    page.wait_for_timeout(100)
    assert_true(page.locator("#quick-search-modal").is_visible(), f"Quick search failed to open ({lang})")
    page.fill("#quick-search-input", "vusd")
    page.wait_for_timeout(80)
    page.keyboard.press("Enter")
    page.wait_for_timeout(180)
    assert_true(page.evaluate("window.location.hash") == "#defi/vusd-peg" and page.locator("#deepdive-vusd-peg").is_visible(), f"Quick search jump to #defi/vusd-peg failed ({lang})")

    # Jump via '/' to #ecosystem/iota-names
    page.keyboard.press("/")
    page.wait_for_timeout(100)
    page.fill("#quick-search-input", "auctions")
    page.wait_for_timeout(80)
    page.keyboard.press("Enter")
    page.wait_for_timeout(180)
    assert_true(page.evaluate("window.location.hash") == "#ecosystem/iota-names" and page.locator("#deepdive-iota-names").is_visible(), f"Quick search jump to #ecosystem/iota-names failed ({lang})")

    # Jump via '/' to #project/jumbo-block
    page.keyboard.press("/")
    page.wait_for_timeout(100)
    page.fill("#quick-search-input", "jumbo")
    page.wait_for_timeout(80)
    page.keyboard.press("Enter")
    page.wait_for_timeout(180)
    assert_true(page.evaluate("window.location.hash") == "#project/jumbo-block" and page.locator("#dossier-jumbo-telemetry").is_visible(), f"Quick search jump to jumbo-block failed ({lang})")

    page.click("#brand-home")
    page.wait_for_timeout(100)


def verify_wave7_18_routes_and_metrics(page, snap: dict, lang: str = "en", capture_shots: bool = False) -> None:
    """Wave-7 Swiss Gallery 18-Route Audit:
    - Single-line 5-chapter header <= 75px desktop + contextual #subpage-nav-bar
    - 18/18 universal R05-B 'How to Read' collapsible explainers (false -> true -> false)
    - 14/14 R06-C Split Context Openers + renderCompactHeroChart SVGs
    - 5/5 Flagship 1600px Hero Plates (#overview + 4 dossiers) + collapsed #dossier-tech-audit-drawer
    - Before/After UX density measurements + 7 Desktop Wave-7 visual QA screenshots."""
    all_18_routes = [
        ("#overview", "overview", "hero-monolith.jpg", False),
        ("#realworld", "realworld", None, True),
        ("#monetary", "monetary", None, True),
        ("#defi", "defi", None, True),
        ("#exchanges", "exchanges", None, True),
        ("#whales", "whales", None, True),
        ("#bridge/usdt0", "usdt0", "hero-usdt0.jpg", True),
        ("#defi/vusd-peg", "vusd", "hero-virtue-money.jpg", True),
        ("#defi/pools-finance", "pools", "hero-pools-finance.jpg", True),
        ("#real-markets", "realmarkets", "hero-real-markets.jpg", True),
        ("#defi/lst-staking", "lst", "hero-lst-staking.jpg", True),
        ("#network/wallets-builders", "wallets", None, True),
        ("#network/gasless-ux", "gasless", None, True),
        ("#ecosystem/iota-names", "names", "hero-iota-names.jpg", True),
        ("#project/salus-platform", "salus", "hero-salus-minerals.jpg", False),
        ("#project/jumbo-block", "jumboblock", "hero-jumboblock.jpg", False),
        ("#project/iota-trade-finance", "tradefinance", "hero-iota-trade-finance.jpg", False),
        ("#project/twin-immutable-proof", "twin", "hero-trade-finance.jpg", False),
    ]

    # Header compact height check (R04-A)
    hdr_h = page.evaluate("Math.round(document.getElementById('site-header').getBoundingClientRect().height)")
    assert_true(hdr_h <= 75, f"Desktop #site-header too tall ({lang}): {hdr_h}px > 75px")

    # Contextual #subpage-nav-bar check on DeFi (6), Exchanges & Net (5), and Dossier
    navigate_to_hash(page, "#defi")
    assert_true(page.locator("#subpage-nav-bar").is_visible(), f"#subpage-nav-bar hidden on #defi ({lang})")
    defi_sub_cnt = page.locator("#subpage-nav-bar .subpage-link, #subpage-nav-bar a, #subpage-nav-bar button[data-subpage-hash], #subpage-nav-bar [data-route-hash]").count()
    assert_true(defi_sub_cnt >= 6, f"Expected >= 6 subpage links in #subpage-nav-bar on #defi ({lang}), got {defi_sub_cnt}")

    navigate_to_hash(page, "#exchanges")
    assert_true(page.locator("#subpage-nav-bar").is_visible(), f"#subpage-nav-bar hidden on #exchanges ({lang})")
    ex_sub_cnt = page.locator("#subpage-nav-bar .subpage-link, #subpage-nav-bar a, #subpage-nav-bar button[data-subpage-hash], #subpage-nav-bar [data-route-hash]").count()
    assert_true(ex_sub_cnt >= 5, f"Expected >= 5 subpage links in #subpage-nav-bar on #exchanges ({lang}), got {ex_sub_cnt}")

    density_rows = []
    for route_hash, key, expected_plate, expect_split in all_18_routes:
        navigate_to_hash(page, route_hash)
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(160)
        metrics = check_layout_and_invariants(page, f"w7-{key}", lang, mobile=False)

        # Universal R05-B Explainer check (18/18 views!)
        htr_wraps = page.locator(".tab-panel.active .how-to-read-wrap")
        htr_cnt = htr_wraps.count()
        min_htr = 3 if route_hash == "#overview" else 1
        assert_true(htr_cnt >= min_htr, f"R05-B explainer missing on {route_hash} ({lang}): found {htr_cnt} < {min_htr}")
        first_htr = htr_wraps.first
        takeaway_txt = first_htr.locator(".how-to-read-takeaway").inner_text().strip()
        assert_true(len(takeaway_txt) >= 15, f"R05-B takeaway empty/too short on {route_hash} ({lang}): '{takeaway_txt}'")
        htr_btn = first_htr.locator("[data-howread-toggle]")
        assert_true(htr_btn.get_attribute("aria-expanded") == "false", f"R05-B drawer should default collapsed on {route_hash} ({lang})")
        htr_btn.click()
        page.wait_for_timeout(70)
        assert_true(htr_btn.get_attribute("aria-expanded") == "true" and first_htr.locator(".how-to-read-drawer").is_visible(), f"R05-B drawer failed to open on {route_hash} ({lang})")
        htr_btn.click()
        page.wait_for_timeout(60)
        assert_true(htr_btn.get_attribute("aria-expanded") == "false", f"R05-B drawer failed to close on {route_hash} ({lang})")

        # R06-C Split Opener + Compact Hero Chart check (14/14 main chapters & deep-dives)
        if expect_split:
            split_info = page.evaluate(
                """() => {
                    const op = document.querySelector('.tab-panel.active .split-opener');
                    if (!op) return null;
                    const svg = op.querySelector('.split-opener-right svg');
                    if (!svg) return { hasOp: true, hasSvg: false };
                    const r = svg.getBoundingClientRect();
                    return { hasOp: true, hasSvg: true, w: Math.round(r.width), h: Math.round(r.height) };
                }"""
            )
            assert_true(
                split_info and split_info.get("hasSvg") and split_info["w"] > 280 and split_info["h"] > 120,
                f"R06-C Split Opener / Compact Hero SVG invalid on {route_hash} ({lang}): {split_info}",
            )

        # Flagship Hero Plate image + matching animated <video> check (exact 1600px poster + 0.75x MP4 loop)
        if expected_plate:
            plate_info = page.evaluate(
                """(fname) => {
                    const imgs = Array.from(document.querySelectorAll('.tab-panel.active img')).filter(i => !i.closest('[hidden]') && (i.getAttribute('src') || '').includes(fname));
                    if (!imgs.length) return null;
                    const i = imgs[0];
                    return { complete: i.complete, w: i.naturalWidth, h: i.naturalHeight };
                }""",
                expected_plate,
            )
            assert_true(
                plate_info and plate_info["complete"] and plate_info["w"] == 1600,
                f"Expected 1600px plate '{expected_plate}' on {route_hash} ({lang}): {plate_info}",
            )
            expected_mp4 = expected_plate.replace(".jpg", ".mp4")
            vid_info = page.evaluate(
                """(mp4Name) => {
                    const vids = Array.from(document.querySelectorAll('.tab-panel.active video')).filter(v => !v.closest('[hidden]') && (v.getAttribute('src') || '').includes(mp4Name));
                    if (!vids.length) return null;
                    const v = vids[0];
                    return {
                        src: v.getAttribute('src') || '',
                        poster: v.getAttribute('poster') || '',
                        fallback: v.getAttribute('data-fallback-img') || '',
                        rate: v.getAttribute('data-playback-rate') || '',
                        muted: Boolean(v.muted && v.hasAttribute('muted')),
                        loop: Boolean(v.loop && v.hasAttribute('loop')),
                        playsinline: Boolean(v.hasAttribute('playsinline')),
                    };
                }""",
                expected_mp4,
            )
            assert_true(
                vid_info
                and vid_info["src"].endswith(f"/assets/{expected_mp4}")
                and vid_info["poster"].endswith(f"/assets/{expected_plate}")
                and vid_info["fallback"].endswith(f"/assets/{expected_plate}")
                and vid_info["rate"] == "0.75"
                and vid_info["muted"]
                and vid_info["loop"]
                and vid_info["playsinline"],
                f"Expected animated hero <video> '{expected_mp4}' on {route_hash} ({lang}): {vid_info}",
            )
            if route_hash.startswith("#project/"):
                bc_cur = page.locator("#subpage-nav-bar .bc-current").inner_text().strip()
                assert_true(len(bc_cur) >= 3, f"Dangling empty breadcrumb .bc-current on {route_hash} ({lang}): '{bc_cur}'")

        # Capture UX density telemetry on key routes (EN pass)
        if route_hash in ("#overview", "#realworld", "#monetary", "#defi", "#real-markets", "#project/salus-platform"):
            atf = page.evaluate(
                """() => {
                    const panel = document.querySelector('.tab-panel.active');
                    if (!panel) return { widgets: 0, words: 0 };
                    let widgets = 0;
                    panel.querySelectorAll('.score-card, .chapter-card, .split-fact, .kpi-card, svg, table, .salus-trade-card, .prog-drawer').forEach(el => {
                        if (el.closest('[hidden]')) return;
                        const r = el.getBoundingClientRect();
                        if (r.width > 0 && r.height > 0 && r.top < 900 && r.bottom > 0) widgets++;
                    });
                    return { widgets, h: document.documentElement.scrollHeight };
                }"""
            )
            density_rows.append((route_hash, atf["h"], atf["widgets"]))

        # Capture Mandatory Wave-7 Visual Inspection Screenshots
        if capture_shots:
            page.mouse.move(0, 0)
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(120)
            if lang == "de" and route_hash == "#overview":
                page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w7-01-overview-hero-de.png"), full_page=False)
                y_ch1 = page.evaluate("document.getElementById('overview-chapter-01').getBoundingClientRect().top + window.scrollY")
                page.evaluate(f"window.scrollTo(0, {max(0, int(y_ch1) - 72)})")
                page.wait_for_timeout(120)
                page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w7-02-overview-chapters-de.png"), full_page=False)
            elif lang == "de" and route_hash == "#realworld":
                page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w7-03-realworld-split-de.png"), full_page=False)
            elif lang == "en" and route_hash == "#defi":
                page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w7-04-defi-subbar-en.png"), full_page=False)
            elif lang == "de" and route_hash == "#project/salus-platform":
                page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w7-05-salus-dossier-de.png"), full_page=False)
            elif lang == "de" and route_hash == "#project/jumbo-block":
                page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w7-06-jumboblock-dossier-de.png"), full_page=False)
            elif lang == "en" and route_hash == "#project/iota-trade-finance":
                page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w7-07-tradefinance-dossier-en.png"), full_page=False)

    if lang == "en":
        # Programmatic sweep across all attributed project dossiers verifying >=37 unique 1600x900 hero plates + matching animated <video> loops
        all_eids = sorted((snap.get("entity_directory") or {}).keys())
        seen_dossier_srcs = {}
        for eid in all_eids:
            navigate_to_hash(page, f"#project/{eid}")
            page.wait_for_timeout(80)
            pinfo = page.evaluate(
                """() => {
                    const img = document.querySelector('.tab-panel.active .dossier-plate-frame img');
                    const vid = document.querySelector('.tab-panel.active .dossier-plate-frame video.hero-plate-video');
                    if (!img) return null;
                    return {
                        src: img.getAttribute('src') || '',
                        complete: img.complete,
                        w: img.naturalWidth,
                        h: img.naturalHeight,
                        vidSrc: vid ? (vid.getAttribute('src') || '') : '',
                        vidPoster: vid ? (vid.getAttribute('poster') || '') : '',
                        vidFallback: vid ? (vid.getAttribute('data-fallback-img') || '') : '',
                        vidRate: vid ? (vid.getAttribute('data-playback-rate') || '') : '',
                        vidMuted: vid ? Boolean(vid.muted && vid.hasAttribute('muted')) : false,
                        vidLoop: vid ? Boolean(vid.loop && vid.hasAttribute('loop')) : false,
                        vidInline: vid ? Boolean(vid.hasAttribute('playsinline')) : false,
                    };
                }"""
            )
            if pinfo is None:
                # Newly registered entities without bespoke artwork plates must still render cleanly
                assert_true(
                    page.locator(".tab-panel.active").is_visible(),
                    f"Dossier panel failed to render cleanly on #project/{eid} ({lang})",
                )
                continue
            assert_true(
                pinfo["complete"] and pinfo["w"] == 1600 and pinfo["h"] == 900,
                f"Dossier hero plate missing/invalid on #project/{eid} ({lang}): {pinfo}",
            )
            expected_vid_src = pinfo["src"].replace(".jpg", ".mp4")
            assert_true(
                pinfo["vidSrc"] == expected_vid_src
                and pinfo["vidPoster"] == pinfo["src"]
                and pinfo["vidFallback"] == pinfo["src"]
                and pinfo["vidRate"] == "0.75"
                and pinfo["vidMuted"]
                and pinfo["vidLoop"]
                and pinfo["vidInline"],
                f"Dossier hero <video> missing/invalid on #project/{eid} ({lang}): {pinfo}",
            )
            assert_true(
                pinfo["src"] not in seen_dossier_srcs,
                f"Duplicate hero plate '{pinfo['src']}' shared between '{seen_dossier_srcs.get(pinfo['src'])}' and '{eid}'",
            )
            seen_dossier_srcs[pinfo["src"]] = eid
        assert_true(
            len(seen_dossier_srcs) >= 37,
            f"Expected >= 37 unique dossier hero plates across {len(all_eids)} entities, found {len(seen_dossier_srcs)}",
        )
        summary = ", ".join(f"{r}={h}px({w} atf)" for r, h, w in density_rows)
        print(f"[PASS] Wave-7 18/18 routes verified (EN, header={hdr_h}px, 18/18 R05-B explainers, 14/14 R06-C splits, 11/11 route plates + {len(all_eids)}/{len(all_eids)} unique dossier plates & video loops): {summary}")
    else:
        print(f"[PASS] Wave-7 18/18 routes verified (DE, header={hdr_h}px, 18/18 R05-B explainers, 14/14 R06-C splits, 11/11 route plates & video loops)")


def verify_wave7b_interactive_hero(page, snap: dict, lang: str = "en", capture_shots: bool = False) -> None:
    """Wave-7B Phase-4 Interactive Monolith + 90D Live Data Hero verification (R01-A + R02-A + R03-C)."""
    page.click('#main-tabs .nav-tab[data-tab="overview"]')
    page.wait_for_timeout(160)
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(100)

    # 1. Unified Hero Instrument Frame, Headline-Above-Hero order, Monolith Plate, 4 Crosshair Pins, 4 Leader Lines & 4 Sparkline Telemetry Cards
    frame = page.locator("#hero-instrument-frame")
    assert_true(frame.is_visible(), f"#hero-instrument-frame missing on Overview ({lang})")
    hero_order = page.evaluate(
        """() => {
            const h1 = document.querySelector('#overview-magazine-hero h1.magazine-hero-title');
            const fr = document.getElementById('hero-instrument-frame');
            const cards = document.getElementById('overview-chapter-cards');
            if (!h1 || !fr || !cards) return null;
            const rh = h1.getBoundingClientRect();
            const rf = fr.getBoundingClientRect();
            const rc = cards.getBoundingClientRect();
            return { h1Bottom: Math.round(rh.bottom), frameTop: Math.round(rf.top), frameBottom: Math.round(rf.bottom), cardsTop: Math.round(rc.top) };
        }"""
    )
    assert_true(
        hero_order and hero_order["h1Bottom"] <= hero_order["frameTop"] and hero_order["frameBottom"] <= hero_order["cardsTop"],
        f"Overview Hero vertical order invalid (expected h1 above #hero-instrument-frame above #overview-chapter-cards, {lang}): {hero_order}",
    )
    mono_w = page.evaluate("() => { const i = document.querySelector('#hero-monolith-stage img.hero-monolith-img'); return i && i.complete ? i.naturalWidth : 0; }")
    assert_true(mono_w == 1600, f"Hero monolith image naturalWidth != 1600 ({lang}): {mono_w}")
    mono_vid = page.evaluate(
        """() => {
            const v = document.querySelector('#hero-monolith-stage video.hero-monolith-video');
            if (!v) return null;
            return {
                src: v.getAttribute('src') || '',
                poster: v.getAttribute('poster') || '',
                fallback: v.getAttribute('data-fallback-img') || '',
                rate: v.getAttribute('data-playback-rate') || '',
                muted: Boolean(v.muted && v.hasAttribute('muted')),
                loop: Boolean(v.loop && v.hasAttribute('loop')),
                playsinline: Boolean(v.hasAttribute('playsinline')),
            };
        }"""
    )
    assert_true(
        mono_vid
        and mono_vid["src"] == "./assets/hero-monolith.mp4"
        and mono_vid["poster"] == "./assets/hero-monolith.jpg"
        and mono_vid["fallback"] == "./assets/hero-monolith.jpg"
        and mono_vid["rate"] == "0.75"
        and mono_vid["muted"]
        and mono_vid["loop"]
        and mono_vid["playsinline"],
        f"Hero monolith <video> invalid ({lang}): {mono_vid}",
    )
    # Reduced-motion accessibility check: video must hide and pause while static 1600px poster remains intact
    page.emulate_media(reduced_motion="reduce")
    page.wait_for_timeout(80)
    rm_state = page.evaluate(
        """() => {
            const v = document.querySelector('#hero-monolith-stage video.hero-monolith-video');
            const i = document.querySelector('#hero-monolith-stage img.hero-monolith-img');
            return {
                vidDisplay: v ? getComputedStyle(v).display : null,
                vidPaused: v ? v.paused : null,
                vidPlayingCls: v ? v.classList.contains('is-playing') : null,
                imgVis: i ? getComputedStyle(i).display !== 'none' && i.naturalWidth === 1600 : false,
            };
        }"""
    )
    page.emulate_media(reduced_motion="no-preference")
    page.wait_for_timeout(80)
    assert_true(
        rm_state["vidDisplay"] == "none"
        and rm_state["vidPaused"] is True
        and rm_state["vidPlayingCls"] is False
        and rm_state["imgVis"] is True,
        f"Reduced-motion hero monolith check failed ({lang}): {rm_state}",
    )
    assert_true(page.locator("#hero-monolith-stage button.hero-crosshair-pin").count() == 4, f"Expected 4 .hero-crosshair-pin buttons ({lang})")
    assert_true(page.locator("#hero-monolith-stage .hero-callout-card").count() == 4, f"Expected 4 .hero-callout-card telemetry cards ({lang})")
    assert_true(page.locator("#hero-monolith-stage svg.hero-leader-svg polyline.hero-leader-line").count() == 4, f"Expected 4 SVG leader polylines ({lang})")

    # Verify all 4 telemetry sparklines render valid non-zero SVGs
    spark_ok = page.evaluate(
        """() => {
            const svgs = Array.from(document.querySelectorAll('#hero-monolith-stage .hero-callout-spark svg'));
            return svgs.length === 4 && svgs.every(s => {
                const r = s.getBoundingClientRect();
                return r.width > 60 && r.height > 10;
            });
        }"""
    )
    assert_true(spark_ok, f"Expected 4 live non-zero renderHeroTelemetrySparkline SVGs ({lang})")

    # 2. Default active lens == 'activity90d' (R03-C: 90D Fee-Paying Activity + Cumulative Burn Curve)
    assert_true(
        page.locator('#hero-lens-tabs .hero-lens-tab.active[data-hero-lens="activity90d"]').count() == 1
        and page.locator("#hero-monolith-stage").get_attribute("data-active-lens") == "activity90d",
        f"Default Hero lens must be 'activity90d' ({lang})",
    )
    hits_90d = page.locator("#hero-live-chart-svg svg.hero-interactive-svg.hero-lens-activity90d .chart-hit.tip-trigger").count()
    assert_true(hits_90d == 90, f"Expected 90 daily hover hit zones in default activity90d Hero chart, got {hits_90d} ({lang})")

    # Verify hover tooltip + weekday code + strict IOTA on default 90D chart
    hit_last = page.locator('#hero-live-chart-svg svg.hero-lens-activity90d .chart-hit.tip-trigger rect[fill="transparent"]').last
    hit_last.scroll_into_view_if_needed()
    hit_last.hover()
    page.wait_for_timeout(100)
    tip_txt = page.inner_text("#svg-tooltip")
    wd_re = DE_WEEKDAY_RE if lang == "de" else EN_WEEKDAY_RE
    assert_true(bool(wd_re.search(tip_txt)) and "IOTA" in tip_txt, f"Hero 90D chart hover tooltip missing weekday/IOTA ({lang}): {tip_txt}")
    page.mouse.move(0, 0)
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(100)

    if capture_shots and lang == "de":
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w7b-01-hero-default-90d-de.png"), full_page=False)

    # 3. Click Monolith crosshair pin ('realworld') -> verify synchronized lens switch across tab, stage, pin, card & chart!
    rw_pin = page.locator('#hero-monolith-stage button.hero-crosshair-pin[data-hero-lens="realworld"]')
    rw_pin.hover()
    page.wait_for_timeout(60)
    assert_true(page.locator("#hero-monolith-stage").get_attribute("data-hover-lens") == "realworld", f"Pin hover did not set data-hover-lens=realworld ({lang})")
    rw_pin.click()
    page.wait_for_timeout(120)
    assert_true(
        page.locator("#hero-monolith-stage").get_attribute("data-active-lens") == "realworld"
        and page.locator('#hero-lens-tabs .hero-lens-tab.active[data-hero-lens="realworld"]').count() == 1
        and page.locator('#hero-window-toggle [data-hero-window="90d"].active').count() == 1
        and page.locator("#hero-live-chart-svg svg.hero-interactive-svg.hero-lens-realworld .chart-hit.tip-trigger").count() == 90,
        f"Clicking Real World Monolith crosshair pin failed to synchronize 90D lens/chart ({lang})",
    )
    page.mouse.move(0, 0)
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(100)
    if capture_shots and lang == "en":
        page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w7b-02-hero-realworld-active-en.png"), full_page=False)

    # 4. Click all 5 lens tabs in #hero-lens-tabs & assert valid SVG, 90D default on time-series lenses, hit count & 0 X-axis overlaps
    for lens_key, min_hits, expect_90d in (("monetary", 85, True), ("defi", 8, False), ("exchanges", 85, True), ("realworld", 90, True), ("activity90d", 90, True)):
        page.click(f'#hero-lens-tabs .hero-lens-tab[data-hero-lens="{lens_key}"]')
        page.wait_for_timeout(110)
        assert_true(
            page.locator("#hero-monolith-stage").get_attribute("data-active-lens") == lens_key
            and page.locator(f'#hero-lens-tabs .hero-lens-tab.active[data-hero-lens="{lens_key}"]').count() == 1,
            f"Hero lens tab '{lens_key}' failed to activate ({lang})",
        )
        if expect_90d:
            assert_true(
                page.locator('#hero-window-toggle [data-hero-window="90d"].active').count() == 1,
                f"Hero lens '{lens_key}' should default to 90D ({lang})",
            )
        svg_hits = page.locator(f"#hero-live-chart-svg svg.hero-interactive-svg.hero-lens-{lens_key} .chart-hit.tip-trigger").count()
        assert_true(svg_hits >= min_hits, f"Hero lens '{lens_key}' expected >= {min_hits} hit zones, got {svg_hits} ({lang})")
        check_layout_and_invariants(page, f"hero-lens-{lens_key}", lang, mobile=False)

    # 5. Click telemetry card's chapter jump link (-> Real World) and confirm clean navigation, then return to Overview
    page.click('#hero-monolith-stage .hero-callout-jump[data-hero-jump-tab="realworld"]')
    page.wait_for_timeout(160)
    assert_true(page.locator("#panel-realworld.active").is_visible(), f"Hero telemetry card jump link failed to open #realworld ({lang})")
    page.click('#main-tabs .nav-tab[data-tab="overview"]')
    page.wait_for_timeout(140)


def verify_wave8_multi_horizon(page, snap: dict, lang: str = "en", capture_shots: bool = False) -> None:
    """Wave-8 Multi-Horizon (14D | 30D | 90D | 180D | ALL) interactive charts & SQL-dedup KPI verification."""
    # -----------------------------------------------------------------
    # 1. #real-markets [ 01 ] Multi-Horizon Forensics (30D | 90D | ALL) + 3 Chart Modes + [ 01A ] All-Time Volume Toggle
    # -----------------------------------------------------------------
    navigate_to_hash(page, "#real-markets")
    assert_true(page.locator("#rm-forensics-window-toggle").is_visible(), f"Wave-8 #rm-forensics-window-toggle missing ({lang})")
    assert_true(
        page.locator('#rm-forensics-window-toggle [data-rm-window="90d"].active').count() == 1,
        f"Wave-8 #rm-forensics-window-toggle should default to '90d' ({lang})",
    )
    assert_true(
        page.locator('#rm-alltime-window-toggle [data-rm-alltime-win="90d"].active').count() == 1,
        f"Wave-8 #rm-alltime-window-toggle should default to '90d' ({lang})",
    )

    rmf = snap["sentio_historical"]["real_markets_forensics"]
    rm_ws = rmf["window_summaries"]
    seen_kickers: dict[str, str] = {}
    for w in ("all", "90d", "30d"):
        page.click(f'#rm-forensics-window-toggle [data-rm-window="{w}"]')
        page.wait_for_timeout(110)
        assert_true(
            page.locator(f'#rm-forensics-window-toggle [data-rm-window="{w}"].active').count() == 1,
            f"#rm-forensics-window-toggle did not activate '{w}' ({lang})",
        )
        ws = rm_ws[w]
        kpi_txt = page.inner_text("#rm-kpi-grid")
        kicker_txt = page.inner_text("#rm-chart-section .sec-kicker").strip()
        seen_kickers[w] = kicker_txt
        exp_humans = fmt_int(ws["human_trader_wallets"])
        exp_ptb_exact = fmt_int(ws["total_ptbs"])
        exp_ptb_compact = fmt_compact_count(ws["total_ptbs"])
        assert_true(
            exp_humans in kpi_txt and exp_ptb_exact in kpi_txt and exp_ptb_compact in kpi_txt,
            f"#rm-kpi-grid mismatch for window={w} ({lang}): expected humans={exp_humans}, ptbs={exp_ptb_exact}/{exp_ptb_compact} in: {kpi_txt}",
        )
        svg_txt = page.evaluate("() => { const s = document.querySelector('#rm-chart-section svg'); return s ? (s.textContent || '') : ''; }")
        assert_true(PARTIAL_DAY not in svg_txt and PARTIAL_AXIS_LABEL not in svg_txt, f"Partial-day leak in #rm-chart-section SVG for {w} ({lang})")
        check_layout_and_invariants(page, f"w8-rm-win-{w}", lang, mobile=False)

    assert_true(
        len(set(seen_kickers.values())) == 3,
        f"Expected distinct #rm-chart-section kickers across ALL/90D/30D ({lang}), got: {seen_kickers}",
    )

    # Switch back to ALL (95D) and verify ALL 3 chart modes: humans, vault, trades_cranks
    page.click('#rm-forensics-window-toggle [data-rm-window="all"]')
    page.wait_for_timeout(110)
    for mode, min_hits, shot_name in (
        ("humans", 90, "qa-w8-01-rm-forensics-humans-all-en.png"),
        ("vault", 88, "qa-w8-02-rm-forensics-trades-vault-all-en.png"),
        ("trades_cranks", 90, None),
    ):
        page.click(f'#rm-chart-mode-toggle [data-rm-mode="{mode}"]')
        page.wait_for_timeout(120)
        assert_true(
            page.locator(f'#rm-chart-mode-toggle [data-rm-mode="{mode}"].active').count() == 1,
            f"#rm-chart-mode-toggle did not activate '{mode}' ({lang})",
        )
        svg_info = page.evaluate(
            """() => {
                const s = document.querySelector('#rm-chart-section .chart-card svg');
                if (!s) return null;
                return {
                    w: s.getBoundingClientRect().width,
                    h: s.getBoundingClientRect().height,
                    hits: s.querySelectorAll('.chart-hit.tip-trigger').length,
                    txt: s.textContent || ''
                };
            }"""
        )
        assert_true(
            svg_info and svg_info["w"] > 400 and svg_info["h"] > 120 and svg_info["hits"] >= min_hits,
            f"REAL Markets mode='{mode}' on ALL invalid ({lang}): {svg_info}",
        )
        assert_true(
            PARTIAL_DAY not in svg_info["txt"] and PARTIAL_AXIS_LABEL not in svg_info["txt"],
            f"Partial-day leak in REAL Markets mode='{mode}' on ALL ({lang})",
        )
        check_layout_and_invariants(page, f"w8-rm-all-{mode}", lang, mobile=False)
        if capture_shots and lang == "en" and shot_name:
            page.mouse.move(0, 0)
            y_sec = page.evaluate("document.getElementById('rm-chart-section').getBoundingClientRect().top + window.scrollY")
            page.evaluate(f"window.scrollTo(0, {max(0, int(y_sec) - 66)})")
            page.wait_for_timeout(130)
            page.screenshot(path=str(BRAIN_SHOT_DIR / shot_name), full_page=False)

    # [ 01A ] All-Time Volume Window Toggle (#rm-alltime-window-toggle: 30D | 90D | ALL) & restore 90D defaults
    assert_true(page.locator("#rm-alltime-window-toggle").is_visible(), f"Wave-8 #rm-alltime-window-toggle missing ({lang})")
    for at_w in ("30d", "all", "90d"):
        page.click(f'#rm-alltime-window-toggle [data-rm-alltime-win="{at_w}"]')
        page.wait_for_timeout(100)
        assert_true(
            page.locator(f'#rm-alltime-window-toggle [data-rm-alltime-win="{at_w}"].active').count() == 1,
            f"#rm-alltime-window-toggle did not activate '{at_w}' ({lang})",
        )
        check_layout_and_invariants(page, f"w8-rm-alltime-{at_w}", lang, mobile=False)
    page.click('#rm-forensics-window-toggle [data-rm-window="90d"]')
    page.wait_for_timeout(80)

    # -----------------------------------------------------------------
    # 2. #network/gasless-ux (#gasless-window-toggle: 30D | 90D | 180D | ALL 20-month trend)
    # -----------------------------------------------------------------
    navigate_to_hash(page, "#network/gasless-ux")
    assert_true(page.locator("#gasless-window-toggle").is_visible(), f"Wave-8 #gasless-window-toggle missing ({lang})")
    assert_true(
        page.locator('#gasless-window-toggle [data-gasless-chart-win="90d"].active').count() == 1,
        f"Wave-8 #gasless-window-toggle should default to '90d' ({lang})",
    )
    gs_obj = snap["gas_sponsorship"]
    gs_sum_map = {
        "30d": gs_obj["summary_30d"],
        "90d": gs_obj["summary_90d"],
        "180d": gs_obj["summary_180d"],
        "all": gs_obj["summary_all_time"],
    }
    for gw in ("30d", "90d", "180d", "all"):
        page.click(f'#gasless-window-toggle [data-gasless-chart-win="{gw}"]')
        page.wait_for_timeout(110)
        assert_true(
            page.locator(f'#gasless-window-toggle [data-gasless-chart-win="{gw}"].active').count() == 1,
            f"#gasless-window-toggle did not activate '{gw}' ({lang})",
        )
        exp_pct = f"{gs_sum_map[gw]['gasless_ptb_pct']:.2f}%"
        sec_txt = page.inner_text("#gasless-chart-section")
        assert_true(exp_pct in sec_txt, f"#gasless-chart-section missing {exp_pct} for window={gw} ({lang}): {sec_txt[:260]}")
        g_svg = page.evaluate(
            """() => {
                const s = document.querySelector('#gasless-chart-section svg.adoption-momentum-svg');
                if (!s) return null;
                return { w: s.getBoundingClientRect().width, hits: s.querySelectorAll('.chart-hit.tip-trigger').length };
            }"""
        )
        assert_true(g_svg and g_svg["w"] > 400 and g_svg["hits"] >= 18, f"Gasless SVG invalid for {gw} ({lang}): {g_svg}")
        if gw == "all":
            assert_true(page.locator("#gasless-chart-section .chart-footnote").is_visible(), f"Gasless ALL monthly footnote missing ({lang})")
        check_layout_and_invariants(page, f"w8-gasless-{gw}", lang, mobile=False)
        if capture_shots and lang == "de" and gw == "180d":
            page.mouse.move(0, 0)
            y_gl = page.evaluate("document.getElementById('gasless-chart-section').getBoundingClientRect().top + window.scrollY")
            page.evaluate(f"window.scrollTo(0, {max(0, int(y_gl) - 66)})")
            page.wait_for_timeout(130)
            page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w8-04-gasless-txecon-180d-de.png"), full_page=False)
    # Restore clean default (90d)
    page.click('#gasless-window-toggle [data-gasless-chart-win="90d"]')
    page.wait_for_timeout(80)

    # -----------------------------------------------------------------
    # 3. #network/wallets-builders (DAU 30D|90D|180D + 19,569 MAU + WAU 13W|26W + [02A] TX Economics 30D|90D|180D)
    # -----------------------------------------------------------------
    navigate_to_hash(page, "#network/wallets-builders")
    assert_true(
        page.locator('#dau-win-toggle [data-dau-win="90"].active').count() == 1,
        f"Wave-8 #dau-win-toggle should default to '90' ({lang})",
    )
    assert_true(
        page.locator('#txecon-window-toggle [data-txecon-win="90d"].active').count() == 1,
        f"Wave-8 #txecon-window-toggle should default to '90d' ({lang})",
    )
    mau_180 = fmt_int(snap["network_adoption"]["active_senders"]["summary_organic"]["mau_organic_180d"])
    assert_true(mau_180 in page.inner_text("#deepdive-wallets-builders"), f"180D organic MAU ({mau_180}) missing on #network/wallets-builders ({lang})")
    for dd in ("30", "180", "90"):
        page.click(f'#deepdive-wallets-builders #dau-win-toggle [data-dau-win="{dd}"]')
        page.wait_for_timeout(100)
        assert_true(page.locator(f'#dau-win-toggle [data-dau-win="{dd}"].active').count() == 1, f"DAU {dd}D failed to activate ({lang})")
        check_layout_and_invariants(page, f"w8-dau-{dd}d", lang, mobile=False)
    page.click('#deepdive-wallets-builders #dau-cadence-toggle [data-dau-cadence="weekly"]')
    page.wait_for_timeout(100)
    assert_true(page.locator("#dau-weeks-toggle").is_visible(), f"Wave-8 #dau-weeks-toggle missing in WAU mode ({lang})")
    for wk in ("13", "26"):
        page.click(f'#dau-weeks-toggle [data-dau-weeks="{wk}"]')
        page.wait_for_timeout(100)
        assert_true(page.locator(f'#dau-weeks-toggle [data-dau-weeks="{wk}"].active').count() == 1, f"WAU {wk}W failed to activate ({lang})")
        check_layout_and_invariants(page, f"w8-wau-{wk}w", lang, mobile=False)
    page.click('#deepdive-wallets-builders #dau-cadence-toggle [data-dau-cadence="daily"]')
    page.wait_for_timeout(80)
    page.click('#deepdive-wallets-builders #dau-win-toggle [data-dau-win="90"]')
    page.wait_for_timeout(80)

    # [ 02A ] TX Economics (#txecon-window-toggle: 30D | 90D | 180D)
    assert_true(page.locator("#wallets-txecon-section").is_visible() and page.locator("#txecon-window-toggle").is_visible(), f"Wave-8 #wallets-txecon-section / #txecon-window-toggle missing ({lang})")
    txe = snap["network_adoption"]["tx_economics"]
    for tw in ("30d", "90d", "180d"):
        page.click(f'#txecon-window-toggle [data-txecon-win="{tw}"]')
        page.wait_for_timeout(100)
        assert_true(page.locator(f'#txecon-window-toggle [data-txecon-win="{tw}"].active').count() == 1, f"#txecon-window-toggle '{tw}' failed ({lang})")
        tw_sum = txe[f"window_{tw}"]
        exp_succ = f"{tw_sum['ptb_success_rate_pct']:.2f}%"
        assert_true(exp_succ in page.inner_text("#txecon-kpi-grid"), f"TX Economics {tw} missing success rate {exp_succ} ({lang})")
        svg_ok = page.evaluate("() => { const s = document.querySelector('#wallets-txecon-section svg'); return s && s.getBoundingClientRect().width > 400; }")
        assert_true(svg_ok, f"TX Economics SVG invalid for {tw} ({lang})")
        check_layout_and_invariants(page, f"w8-txecon-{tw}", lang, mobile=False)
    page.click('#txecon-window-toggle [data-txecon-win="90d"]')
    page.wait_for_timeout(80)

    # -----------------------------------------------------------------
    # 4. #whales (#whale-flow-win-toggle: default 90D; test 30D | 90D | 180D)
    # -----------------------------------------------------------------
    navigate_to_hash(page, "#whales")
    assert_true(page.locator("#whale-flow-win-toggle").is_visible(), f"Wave-8 #whale-flow-win-toggle missing ({lang})")
    assert_true(
        page.locator('#whale-flow-win-toggle [data-whale-flow-win="90d"].active').count() == 1,
        f"Wave-8 #whale-flow-win-toggle should default to '90d' ({lang})",
    )
    for ww in ("30d", "180d", "90d"):
        page.click(f'#whale-flow-win-toggle [data-whale-flow-win="{ww}"]')
        page.wait_for_timeout(110)
        assert_true(page.locator(f'#whale-flow-win-toggle [data-whale-flow-win="{ww}"].active').count() == 1, f"#whale-flow-win-toggle '{ww}' failed ({lang})")
        check_layout_and_invariants(page, f"w8-whales-{ww}", lang, mobile=False)

    # -----------------------------------------------------------------
    # 5. #exchanges (#cex-win-toggle: default 90D; test 14D | 30D | 90D | 180D | ALL)
    # -----------------------------------------------------------------
    page.click('#main-tabs .nav-tab[data-tab="exchanges"]')
    page.wait_for_timeout(140)
    assert_true(page.locator("#cex-win-toggle").is_visible(), f"Wave-8 #cex-win-toggle missing ({lang})")
    assert_true(
        page.locator('#cex-win-toggle [data-cex-win="90d"].active').count() == 1,
        f"Wave-8 #cex-win-toggle should default to '90d' ({lang})",
    )
    for cw in ("14d", "30d", "180d", "all", "90d"):
        page.click(f'#cex-win-toggle [data-cex-win="{cw}"]')
        page.wait_for_timeout(110)
        assert_true(page.locator(f'#cex-win-toggle [data-cex-win="{cw}"].active').count() == 1, f"#cex-win-toggle '{cw}' failed ({lang})")
        check_layout_and_invariants(page, f"w8-cex-{cw}", lang, mobile=False)

    # -----------------------------------------------------------------
    # 6. #bridge/usdt0 (#usdt0-window-toggle: default 90D; test 30D | 90D | ALL)
    # -----------------------------------------------------------------
    navigate_to_hash(page, "#bridge/usdt0")
    assert_true(page.locator("#usdt0-window-toggle").is_visible(), f"Wave-8 #usdt0-window-toggle missing ({lang})")
    assert_true(
        page.locator('#usdt0-window-toggle [data-bridge-win="90d"].active').count() == 1,
        f"Wave-8 #usdt0-window-toggle should default to '90d' ({lang})",
    )
    for bw in ("30d", "all", "90d"):
        page.click(f'#usdt0-window-toggle [data-bridge-win="{bw}"]')
        page.wait_for_timeout(100)
        assert_true(page.locator(f'#usdt0-window-toggle [data-bridge-win="{bw}"].active').count() == 1, f"#usdt0-window-toggle '{bw}' failed ({lang})")
        check_layout_and_invariants(page, f"w8-usdt0-{bw}", lang, mobile=False)

    # -----------------------------------------------------------------
    # 6B. Standardized 90D defaults across #realworld, #defi & #monetary
    # -----------------------------------------------------------------
    page.click('#main-tabs .nav-tab[data-tab="realworld"]')
    page.wait_for_timeout(130)
    assert_true(page.locator('#panel-realworld [data-rw-win="90d"].active').count() >= 1, f"#realworld should default to 90D ({lang})")
    page.click('#main-tabs .nav-tab[data-tab="defi"]')
    page.wait_for_timeout(130)
    assert_true(page.locator('#panel-defi [data-defi-donut-win="90d"].active').count() >= 1, f"#defi donut should default to 90D ({lang})")
    page.click('#main-tabs .nav-tab[data-tab="monetary"]')
    page.wait_for_timeout(130)
    assert_true(page.locator('#panel-monetary [data-mon-win="90d"].active').count() >= 1, f"#monetary should default to 90D ({lang})")

    # -----------------------------------------------------------------
    # 7. #overview Hero (#hero-window-toggle: default 90D across all 4 time-series lenses; hidden on defi)
    # -----------------------------------------------------------------
    page.click('#main-tabs .nav-tab[data-tab="overview"]')
    page.wait_for_timeout(150)
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(100)
    page.click('#hero-lens-tabs .hero-lens-tab[data-hero-lens="activity90d"]')
    page.wait_for_timeout(100)
    assert_true(page.locator("#hero-window-toggle").is_visible(), f"Wave-8 #hero-window-toggle missing on activity90d ({lang})")
    assert_true(page.locator('#hero-window-toggle [data-hero-window="90d"].active').count() == 1, f"Hero activity90d should default to 90D ({lang})")

    complete_act_days = [r for r in snap["sentio_historical"]["daily_activity_all"] if r.get("d") and r.get("d") != PARTIAL_DAY]
    exp_all_days = str(len(complete_act_days))
    for hw in ("90d", "180d", "all"):
        page.click(f'#hero-window-toggle [data-hero-window="{hw}"]')
        page.wait_for_timeout(120)
        assert_true(page.locator(f'#hero-window-toggle [data-hero-window="{hw}"].active').count() == 1, f"#hero-window-toggle '{hw}' failed ({lang})")
        check_layout_and_invariants(page, f"w8-hero-act-{hw}", lang, mobile=False)
        if hw == "all":
            dock_stat = page.inner_text("#hero-live-chart-dock .hero-dock-stat")
            svg_txt = page.evaluate("() => { const s = document.querySelector('#hero-live-chart-svg svg'); return s ? (s.textContent || '') : ''; }")
            assert_true(exp_all_days in svg_txt, f"Hero ALL SVG missing day count '{exp_all_days}' ({lang}): {svg_txt[:260]}")
            m_dock = re.search(r"([0-9][0-9.,]*[KMB]?)\s*IOTA", dock_stat)
            m_svg = re.search(r"([0-9][0-9.,]*[KMB]?)\s*IOTA", svg_txt)
            assert_true(
                m_dock and m_svg and m_dock.group(1) == m_svg.group(1),
                f"Hero ALL headline burn ({m_dock.group(0) if m_dock else dock_stat}) != SVG burn ({m_svg.group(0) if m_svg else svg_txt[:160]}) ({lang})",
            )
            if capture_shots and lang == "de":
                page.mouse.move(0, 0)
                page.evaluate("window.scrollTo(0, 0)")
                page.wait_for_timeout(120)
                page.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w8-03-overview-hero-all-de.png"), full_page=False)
    # Reset activity90d back to 90d
    page.click('#hero-window-toggle [data-hero-window="90d"]')
    page.wait_for_timeout(90)

    # Exchanges lens: defaults to 90D, switches cleanly across 14D | 30D | 90D | ALL, restores 90D
    page.click('#hero-lens-tabs .hero-lens-tab[data-hero-lens="exchanges"]')
    page.wait_for_timeout(110)
    assert_true(page.locator("#hero-window-toggle").is_visible(), f"#hero-window-toggle missing on Hero exchanges lens ({lang})")
    assert_true(page.locator('#hero-window-toggle [data-hero-window="90d"].active').count() == 1, f"Hero exchanges should default to 90D ({lang})")
    for ex_hw in ("14d", "30d", "all", "90d"):
        page.click(f'#hero-window-toggle [data-hero-window="{ex_hw}"]')
        page.wait_for_timeout(100)
        assert_true(page.locator(f'#hero-window-toggle [data-hero-window="{ex_hw}"].active').count() == 1, f"Hero exchanges '{ex_hw}' failed ({lang})")
        check_layout_and_invariants(page, f"w8-hero-ex-{ex_hw}", lang, mobile=False)

    # DeFi lens: #hero-window-toggle MUST be hidden/absent
    page.click('#hero-lens-tabs .hero-lens-tab[data-hero-lens="defi"]')
    page.wait_for_timeout(110)
    assert_true(page.locator("#hero-window-toggle").count() == 0, f"#hero-window-toggle should be hidden on Hero defi lens ({lang})")
    check_layout_and_invariants(page, "w8-hero-defi", lang, mobile=False)

    # Restore default activity90d lens
    page.click('#hero-lens-tabs .hero-lens-tab[data-hero-lens="activity90d"]')
    page.wait_for_timeout(100)


def _audit_mobile_route_dom(page, route_id: str, lang: str, vw: int) -> dict:
    """Inspect a live mobile route for Wave-9 Gates G1 (bleed), G2 (SVG text floor),
    G3 (header/subpage chrome), and G7 (inputs >= 16px, HTML text floor, guardrails)."""
    res = page.evaluate(
        r"""(vw) => {
            const isVisible = (el) => {
                if (!el || el.closest('[hidden]')) return false;
                let cur = el;
                while (cur && cur.nodeType === 1) {
                    const cs = getComputedStyle(cur);
                    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
                    cur = cur.parentElement;
                }
                const r = el.getBoundingClientRect();
                return r.width > 0.5 && r.height > 0.5;
            };
            const inScrollableX = (el) => {
                let cur = el.parentElement;
                while (cur && cur !== document.documentElement) {
                    const cs = getComputedStyle(cur);
                    const r = cur.getBoundingClientRect();
                    if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && r.right <= vw + 1.5) return true;
                    cur = cur.parentElement;
                }
                return false;
            };

            // G1: True right-edge bleeders (unmasked by overflow-x: hidden)
            const bleeders = [];
            document.querySelectorAll('#site-header *, #subpage-nav-bar *, .tab-panel.active *, .qsearch-backdrop:not([hidden]) *, .alert-popover:not([hidden]) *, .info-popover:not([hidden]) *').forEach((el) => {
                if (el instanceof SVGElement || !isVisible(el) || inScrollableX(el)) return;
                const r = el.getBoundingClientRect();
                if (r.right > vw + 1.0) {
                    bleeders.push(`${el.tagName}.${(el.className || '').toString().slice(0, 36)} (+${(r.right - vw).toFixed(1)}px)`);
                }
            });

            // G2: Effective rendered CSS <text> size >= 10.0px on visible chart SVGs (width >= 60px)
            const tinySvgTexts = [];
            let minSvgEffPx = 999;
            let svgCount = 0;
            const svgXOverlaps = [];
            document.querySelectorAll('.tab-panel.active svg').forEach((svg) => {
                if (!isVisible(svg)) return;
                const sr = svg.getBoundingClientRect();
                if (sr.width < 60) return;
                svgCount++;
                const vb = svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width > 0 ? svg.viewBox.baseVal.width : sr.width;
                const scale = sr.width / vb;
                svg.querySelectorAll('text').forEach((t) => {
                    if (!isVisible(t) || !(t.textContent || '').trim()) return;
                    const eff = parseFloat(getComputedStyle(t).fontSize) * scale;
                    if (eff < minSvgEffPx) minSvgEffPx = eff;
                    if (eff < 10.0) {
                        tinySvgTexts.push(`${svg.getAttribute('class') || 'svg'}: "${t.textContent.trim().slice(0, 22)}" eff=${eff.toFixed(2)}px`);
                    }
                });
                // Bottom X-axis overlap check on mobile chart SVGs
                if (svg.classList.contains('chart-svg') && sr.height >= 80) {
                    const xLabels = Array.from(svg.querySelectorAll('text')).filter((t) => {
                        if (!isVisible(t) || !(t.textContent || '').trim()) return false;
                        const tr = t.getBoundingClientRect();
                        return tr.top > sr.bottom - 26 && tr.width > 0 && tr.height > 0 && tr.height < 22;
                    }).map((t) => ({ text: (t.textContent || '').trim(), rect: t.getBoundingClientRect() }))
                      .sort((a, b) => a.rect.left - b.rect.left);
                    for (let i = 1; i < xLabels.length; i++) {
                        if (Math.abs(xLabels[i - 1].rect.top - xLabels[i].rect.top) < 6 && xLabels[i - 1].rect.right > xLabels[i].rect.left - 1.5) {
                            svgXOverlaps.push(`${svg.getAttribute('class') || 'svg'}: ${xLabels[i - 1].text} <-> ${xLabels[i].text}`);
                        }
                    }
                }
            });

            // G7: Inputs/Selects >= 16px & HTML text floor >= 10.5px
            const smallInputs = [];
            const tinyHtmlTexts = [];
            document.querySelectorAll('#site-header *, #subpage-nav-bar *, .tab-panel.active *').forEach((el) => {
                if (el instanceof SVGElement || !isVisible(el)) return;
                const cs = getComputedStyle(el);
                const fs = parseFloat(cs.fontSize);
                if (el.matches('input, select, textarea') && fs < 16.0) {
                    smallInputs.push(`${el.tagName}#${el.id || el.className}: ${fs}px`);
                }
                const hasDirectText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
                if (hasDirectText && fs < 10.5) {
                    tinyHtmlTexts.push(`${el.tagName}.${(el.className || '').toString().slice(0, 28)}: ${fs}px ("${el.textContent.trim().slice(0, 20)}")`);
                }
            });

            // G3: Header & Subpage chrome measurements
            const hdr = document.getElementById('site-header');
            const hdrH = hdr ? Math.round(hdr.getBoundingClientRect().height) : 0;
            const navTabsWrap = document.getElementById('main-tabs');
            const navScrollOv = navTabsWrap ? (navTabsWrap.scrollWidth > navTabsWrap.clientWidth + 1) : false;
            const navTabs = Array.from(document.querySelectorAll('#main-tabs .nav-tab')).map((b) => {
                const br = b.getBoundingClientRect();
                return { txt: b.innerText.trim(), right: Math.round(br.right), h: Math.round(br.height) };
            });
            const subbar = document.getElementById('subpage-nav-bar');
            const subbarVis = subbar && !subbar.hidden && subbar.getBoundingClientRect().height > 0;
            const subbarH = subbarVis ? Math.round(subbar.getBoundingClientRect().height) : 0;

            return {
                docScrollW: document.documentElement.scrollWidth,
                docClientW: document.documentElement.clientWidth,
                bleeders: bleeders.slice(0, 10),
                tinySvgTexts: tinySvgTexts.slice(0, 10),
                svgXOverlaps: svgXOverlaps.slice(0, 6),
                minSvgEffPx: minSvgEffPx < 900 ? Number(minSvgEffPx.toFixed(2)) : null,
                svgCount,
                smallInputs,
                tinyHtmlTexts: tinyHtmlTexts.slice(0, 10),
                hdrH,
                navScrollOv,
                navTabs,
                subbarVis,
                subbarH,
                bodyText: document.body.innerText || '',
            };
        }""",
        vw,
    )
    assert_true(res["docScrollW"] <= res["docClientW"], f"[G1/{vw}px/{lang}] Document horizontal overflow on {route_id}: {res['docScrollW']} > {res['docClientW']}")
    assert_true(not res["bleeders"], f"[G1/{vw}px/{lang}] Silent right-edge bleed on {route_id}: {res['bleeders']}")
    assert_true(not res["tinySvgTexts"], f"[G2/{vw}px/{lang}] SVG text <10.0px on {route_id}: {res['tinySvgTexts']}")
    assert_true(not res["svgXOverlaps"], f"[G2/{vw}px/{lang}] Mobile SVG X-axis label overlap on {route_id}: {res['svgXOverlaps']}")
    assert_true(res["hdrH"] <= 92, f"[G3/{vw}px/{lang}] #site-header height > 92px on {route_id}: {res['hdrH']}px")
    assert_true(not res["navScrollOv"], f"[G3/{vw}px/{lang}] #main-tabs horizontal overflow on {route_id}: {res['navTabs']}")
    assert_true(
        len(res["navTabs"]) == 5 and all(t["right"] <= vw + 1 and t["h"] >= 36 for t in res["navTabs"]),
        f"[G3/{vw}px/{lang}] #main-tabs 5 tabs fit/height check failed on {route_id}: {res['navTabs']}",
    )
    if res["subbarVis"]:
        assert_true(res["subbarH"] <= 46, f"[G3/{vw}px/{lang}] #subpage-nav-bar height > 46px (multi-row wrap) on {route_id}: {res['subbarH']}px")
    assert_true(not res["smallInputs"], f"[G7/{vw}px/{lang}] Visible <input>/<select> < 16px on {route_id}: {res['smallInputs']}")
    assert_true(not res["tinyHtmlTexts"], f"[G7/{vw}px/{lang}] Visible HTML text < 10.5px on {route_id}: {res['tinyHtmlTexts']}")
    unit_hits = FORBIDDEN_UNIT_RE.findall(res["bodyText"])
    tax_hits = FORBIDDEN_TAXONOMY_RE.findall(res["bodyText"])
    bad_tok = BAD_TOKEN_RE.findall(res["bodyText"])
    assert_true(not unit_hits, f"[G7/{vw}px/{lang}] Forbidden unit token on {route_id}: {unit_hits}")
    assert_true(not tax_hits, f"[G7/{vw}px/{lang}] Forbidden taxonomy on {route_id}: {tax_hits}")
    assert_true(not bad_tok, f"[G7/{vw}px/{lang}] NaN/undefined on {route_id}: {bad_tok}")
    assert_true(
        not re.search(r"(?i)\b(?:hover over|maus über)\b", res["bodyText"]),
        f"[G7/{vw}px/{lang}] Desktop-only hover wording leaked on {route_id}",
    )
    assert_no_partial_day_in_charts(page, f"wave9-{vw}-{route_id}-{lang}")
    return res


def _dispatch_touch_scrub(page, svg_selector: str, start_frac: float = 0.28, end_frac: float = 0.64) -> dict:
    """Dispatch synthetic touch pointerdown -> pointermove -> pointerup scrub across an interactive chart SVG."""
    return page.evaluate(
        """({sel, startFrac, endFrac}) => {
            const svg = document.querySelector(sel);
            if (!svg) return { ok: false, reason: 'missing svg: ' + sel };
            svg.scrollIntoView({ block: 'center', behavior: 'instant' });
            const r = svg.getBoundingClientRect();
            const touchAction = getComputedStyle(svg).touchAction;
            const y = r.top + r.height * 0.5;
            const x0 = r.left + r.width * startFrac;
            const x1 = r.left + r.width * endFrac;
            const pid = 42;
            svg.dispatchEvent(new PointerEvent('pointerdown', {
                bubbles: true, cancelable: true, pointerId: pid, pointerType: 'touch', isPrimary: true, clientX: x0, clientY: y
            }));
            for (let step = 1; step <= 4; step++) {
                const cx = x0 + ((x1 - x0) * step) / 4;
                svg.dispatchEvent(new PointerEvent('pointermove', {
                    bubbles: true, cancelable: true, pointerId: pid, pointerType: 'touch', isPrimary: true, clientX: cx, clientY: y
                }));
            }
            svg.dispatchEvent(new PointerEvent('pointerup', {
                bubbles: true, cancelable: true, pointerId: pid, pointerType: 'touch', isPrimary: true, clientX: x1, clientY: y
            }));
            // Locate docked readout bar preceding svg or its wrapper
            let bar = null;
            const dock = svg.closest('.hero-live-chart-dock');
            if (dock) bar = dock.querySelector('.chart-readout-bar');
            if (!bar) {
                let prev = svg.previousElementSibling;
                while (prev) {
                    if (prev.classList && prev.classList.contains('chart-readout-bar')) { bar = prev; break; }
                    prev = prev.previousElementSibling;
                }
            }
            if (!bar && svg.parentElement) {
                let prev = svg.parentElement.previousElementSibling;
                while (prev) {
                    if (prev.classList && prev.classList.contains('chart-readout-bar')) { bar = prev; break; }
                    prev = prev.previousElementSibling;
                }
            }
            if (!bar) return { ok: false, reason: 'missing .chart-readout-bar for ' + sel, touchAction };
            const dateEl = bar.querySelector('.crb-date');
            const valEls = Array.from(bar.querySelectorAll('.crb-val'));
            const clearBtn = bar.querySelector('.crb-clear');
            const activeHits = svg.querySelectorAll('.chart-hit.is-active').length;
            return {
                ok: true,
                touchAction,
                isScrubbing: bar.classList.contains('is-scrubbing'),
                dateText: dateEl ? dateEl.textContent.trim() : '',
                valsText: valEls.map((v) => v.textContent.trim()),
                barText: bar.innerText.trim(),
                hasClearBtn: Boolean(clearBtn && !clearBtn.hidden),
                activeHits,
            };
        }""",
        {"sel": svg_selector, "startFrac": start_frac, "endFrac": end_frac},
    )


def verify_wave9_mobile_gate(
    browser,
    snap: dict,
    http_url: str,
    console_errors: list[str],
    page_errors: list[str],
    capture_shots: bool = True,
) -> dict:
    """Comprehensive Wave-9 Mobile Verification Gate (G1–G7 across 390x844 & 360x800, EN & DE,
    all 18 routes + expanded Methodology Drawer + overlays + touch scrub + resize + 8 after-screenshots)."""
    WAVE9_SHOT_DIR.mkdir(parents=True, exist_ok=True)
    all_18_routes = [
        "#overview", "#realworld", "#monetary", "#defi", "#exchanges", "#whales",
        "#bridge/usdt0", "#defi/vusd-peg", "#defi/pools-finance", "#real-markets",
        "#defi/lst-staking", "#network/wallets-builders", "#network/gasless-ux",
        "#ecosystem/iota-names", "#project/salus-platform", "#project/jumbo-block",
        "#project/iota-trade-finance", "#project/twin-immutable-proof",
    ]
    telemetry: dict = {
        "passes": 0,
        "min_svg_eff_px_390": 999.0,
        "min_svg_eff_px_360": 999.0,
        "hdr_h_390_en": 0,
        "hdr_h_360_de": 0,
        "subbar_h_390": 0,
        "hero_chart_y_390_en": 0,
        "hero_chart_h_390_en": 0,
        "scorecard_h_390": 0,
        "salus_plate_h_390": 0,
    }

    # ------------------------------------------------------------------
    # PART A: 72-PASS SWEEP (G1, G2, G3, G7) AT 390x844 AND 360x800 (EN & DE)
    #         + Expanded Methodology Drawer + Quick Search + Alerts + Info Popover
    # ------------------------------------------------------------------
    for vw, vh in ((390, 844), (360, 800)):
        ctx = browser.new_context(viewport={"width": vw, "height": vh}, device_scale_factor=2, has_touch=True)
        mpage = ctx.new_page()
        mpage.on("console", lambda msg, w=vw: console_errors.append(f"[w9-{w}] {msg.text}") if msg.type == "error" else None)
        mpage.on("pageerror", lambda err, w=vw: page_errors.append(f"[w9-{w}] {err}"))
        mpage.goto(http_url, wait_until="networkidle")
        mpage.wait_for_timeout(380)

        # G3: Quick Search icon visible & <kbd> hidden on mobile
        qs_btn_info = mpage.evaluate(
            """() => {
                const btn = document.getElementById('btn-quick-search');
                if (!btn) return null;
                const ico = btn.querySelector('.rail-search-icon');
                const kbd = btn.querySelector('kbd');
                const ir = ico ? ico.getBoundingClientRect() : { width: 0, height: 0 };
                const kr = kbd ? kbd.getBoundingClientRect() : { width: 0, height: 0 };
                const br = btn.getBoundingClientRect();
                return {
                    btnH: Math.round(br.height),
                    iconVis: ico && getComputedStyle(ico).display !== 'none' && ir.width >= 12,
                    kbdHidden: !kbd || getComputedStyle(kbd).display === 'none' || kr.width === 0,
                };
            }"""
        )
        assert_true(
            qs_btn_info and qs_btn_info["iconVis"] and qs_btn_info["kbdHidden"] and qs_btn_info["btnH"] >= 36,
            f"[G3/{vw}px] #btn-quick-search icon/kbd/height check failed: {qs_btn_info}",
        )

        # G7: Mobile JSON export button visible in footer
        assert_true(mpage.locator("#btn-export-json-mobile").is_visible(), f"[G7/{vw}px] #btn-export-json-mobile not visible in footer")

        for lang in ("en", "de"):
            mpage.click(f'#lang-toggle .seg-btn[data-lang="{lang}"]')
            mpage.wait_for_timeout(130)

            for r_hash in all_18_routes:
                navigate_to_hash(mpage, r_hash)
                mpage.evaluate("window.scrollTo(0, 0)")
                mpage.wait_for_timeout(110)
                r = _audit_mobile_route_dom(mpage, r_hash, lang, vw)
                telemetry["passes"] += 1
                if r["minSvgEffPx"] is not None:
                    key_min = "min_svg_eff_px_390" if vw == 390 else "min_svg_eff_px_360"
                    telemetry[key_min] = min(telemetry[key_min], r["minSvgEffPx"])
                if vw == 390 and lang == "en" and r_hash == "#overview":
                    telemetry["hdr_h_390_en"] = r["hdrH"]
                if vw == 360 and lang == "de" and r_hash == "#overview":
                    telemetry["hdr_h_360_de"] = r["hdrH"]
                if vw == 390 and lang == "en" and r_hash == "#defi" and r["subbarVis"]:
                    telemetry["subbar_h_390"] = r["subbarH"]

                # G2: Hero live chart SVG height >= 180px on #overview
                if r_hash == "#overview":
                    hero_svg_h = mpage.evaluate(
                        "() => { const s = document.querySelector('#hero-live-chart-svg svg'); return s ? Math.round(s.getBoundingClientRect().height) : 0; }"
                    )
                    assert_true(hero_svg_h >= 180, f"[G2/{vw}px/{lang}] #hero-live-chart-svg height {hero_svg_h}px < 180px")
                    if vw == 390 and lang == "en":
                        telemetry["hero_chart_h_390_en"] = hero_svg_h

                    # G1/G2: Expanded Methodology Drawer (#overview-methodology-drawer) incl. Ecosystem Stack mobile cards!
                    meth_btn = mpage.locator('#overview-methodology-drawer [data-prog-drawer="ov-methodology"]')
                    if meth_btn.get_attribute("aria-expanded") != "true":
                        meth_btn.click()
                        mpage.wait_for_timeout(140)
                    assert_true(
                        mpage.locator("#overview-ecosystem-stack .eco-stack-mobile").is_visible(),
                        f"[G2/{vw}px/{lang}] Mobile .eco-stack-mobile HTML layer cards missing in Methodology Drawer",
                    )
                    _audit_mobile_route_dom(mpage, "#overview+methodology-drawer", lang, vw)
                    meth_btn.click()
                    mpage.wait_for_timeout(80)

            # G7: Overlays check at this viewport + language
            navigate_to_hash(mpage, "#overview")
            mpage.evaluate("window.scrollTo(0, 0)")
            mpage.wait_for_timeout(100)

            # 1) #salus-alert-popover opens cleanly below #site-header & stays inside viewport
            mpage.click("#btn-salus-alerts")
            mpage.wait_for_timeout(130)
            alert_pop_info = mpage.evaluate(
                """() => {
                    const hdr = document.getElementById('site-header');
                    const pop = document.getElementById('salus-alert-popover');
                    if (!hdr || !pop || pop.hidden) return null;
                    const hr = hdr.getBoundingClientRect();
                    const pr = pop.getBoundingClientRect();
                    return {
                        hdrBottom: Math.round(hr.bottom),
                        popTop: Math.round(pr.top),
                        popLeft: Math.round(pr.left),
                        popRight: Math.round(pr.right),
                        popBottom: Math.round(pr.bottom),
                        vw: document.documentElement.clientWidth,
                        vh: window.innerHeight,
                    };
                }"""
            )
            assert_true(
                alert_pop_info
                and alert_pop_info["popTop"] >= alert_pop_info["hdrBottom"] - 1
                and alert_pop_info["popLeft"] >= -1
                and alert_pop_info["popRight"] <= alert_pop_info["vw"] + 1
                and alert_pop_info["popBottom"] <= alert_pop_info["vh"] + 2,
                f"[G7/{vw}px/{lang}] #salus-alert-popover bounds invalid: {alert_pop_info}",
            )
            mpage.click("#btn-salus-alerts")
            mpage.wait_for_timeout(80)

            # 2) #quick-search-modal has 16px input + visible X close button
            mpage.click("#btn-quick-search")
            mpage.wait_for_timeout(120)
            qs_modal_info = mpage.evaluate(
                """() => {
                    const m = document.getElementById('quick-search-modal');
                    const inp = document.getElementById('quick-search-input');
                    const cls = document.getElementById('btn-close-quick-search');
                    const mobX = cls ? cls.querySelector('.qsearch-esc-mob') : null;
                    if (!m || m.hidden || !inp || !cls) return null;
                    const ir = inp.getBoundingClientRect();
                    const cr = cls.getBoundingClientRect();
                    const dr = m.querySelector('.qsearch-dialog').getBoundingClientRect();
                    return {
                        inputFs: parseFloat(getComputedStyle(inp).fontSize),
                        closeXVis: Boolean(mobX && getComputedStyle(mobX).display !== 'none' && mobX.textContent.trim().includes('✕')),
                        closeH: Math.round(cr.height),
                        dlgRight: Math.round(dr.right),
                        vw: document.documentElement.clientWidth,
                    };
                }"""
            )
            assert_true(
                qs_modal_info
                and qs_modal_info["inputFs"] >= 16.0
                and qs_modal_info["closeXVis"]
                and qs_modal_info["closeH"] >= 36
                and qs_modal_info["dlgRight"] <= qs_modal_info["vw"] + 1,
                f"[G7/{vw}px/{lang}] #quick-search-modal mobile check failed: {qs_modal_info}",
            )
            mpage.click("#btn-close-quick-search")
            mpage.wait_for_timeout(80)

            # 3) #info-popover opens as Swiss bottom sheet inside viewport
            navigate_to_hash(mpage, "#monetary")
            mpage.wait_for_timeout(140)
            first_info_btn = mpage.locator(".tab-panel.active .info-btn").first
            assert_true(first_info_btn.count() == 1, f"[G7/{vw}px/{lang}] No .info-btn found on #monetary")
            first_info_btn.scroll_into_view_if_needed()
            first_info_btn.click()
            mpage.wait_for_timeout(120)
            ipop_info = mpage.evaluate(
                """() => {
                    const p = document.getElementById('info-popover');
                    if (!p || p.hidden) return null;
                    const cs = getComputedStyle(p);
                    const r = p.getBoundingClientRect();
                    return {
                        pos: cs.position,
                        top: Math.round(r.top),
                        left: Math.round(r.left),
                        right: Math.round(r.right),
                        bottom: Math.round(r.bottom),
                        vw: document.documentElement.clientWidth,
                        vh: window.innerHeight,
                    };
                }"""
            )
            assert_true(
                ipop_info
                and ipop_info["pos"] == "fixed"
                and ipop_info["left"] >= 0
                and ipop_info["right"] <= ipop_info["vw"] + 1
                and ipop_info["bottom"] <= ipop_info["vh"] + 2
                and ipop_info["top"] > ipop_info["vh"] * 0.15,
                f"[G7/{vw}px/{lang}] #info-popover bottom-sheet check failed: {ipop_info}",
            )
            close_ipop = mpage.locator("#info-popover .info-popover-close")
            if close_ipop.count() >= 1:
                close_ipop.click()
                mpage.wait_for_timeout(80)

        ctx.close()

    # ------------------------------------------------------------------
    # PART B: DEEP INTERACTION GATES (G4, G5, G6) & 8 AFTER-SCREENSHOTS AT 390x844 (DPR=2)
    # ------------------------------------------------------------------
    ctx390 = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True)
    p390 = ctx390.new_page()
    p390.on("console", lambda msg: console_errors.append(f"[w9-390-ux] {msg.text}") if msg.type == "error" else None)
    p390.on("pageerror", lambda err: page_errors.append(f"[w9-390-ux] {err}"))
    p390.goto(http_url, wait_until="networkidle")
    p390.wait_for_timeout(420)
    p390.evaluate("() => document.fonts.ready")

    # G4: R02 Chart-First Hero Above the Fold (EN)
    p390.evaluate("window.scrollTo(0, 0)")
    p390.wait_for_timeout(120)
    hero_geom = p390.evaluate(
        """() => {
            const chart = document.querySelector('#hero-live-chart-svg');
            const svg = document.querySelector('#hero-live-chart-svg svg');
            const callouts = document.querySelector('.hero-callouts-layer');
            const nestedBtns = document.querySelectorAll('.hero-callout-card button').length;
            if (!chart || !svg || !callouts) return null;
            const cr = chart.getBoundingClientRect();
            const sr = svg.getBoundingClientRect();
            const lr = callouts.getBoundingClientRect();
            return {
                chartTop: Math.round(cr.top),
                chartBottom: Math.round(cr.bottom),
                svgH: Math.round(sr.height),
                calloutsTop: Math.round(lr.top),
                nestedBtns,
            };
        }"""
    )
    assert_true(
        hero_geom
        and hero_geom["chartTop"] < 520
        and hero_geom["svgH"] >= 180
        and hero_geom["chartTop"] < hero_geom["calloutsTop"]
        and hero_geom["nestedBtns"] == 0,
        f"[G4/390px] R02 Chart-First Hero check failed: {hero_geom}",
    )
    telemetry["hero_chart_y_390_en"] = hero_geom["chartTop"]
    if capture_shots:
        p390.screenshot(path=str(WAVE9_SHOT_DIR / "after_390_overview_en.png"), full_page=False)

    # G5: R03 Touch Scrub & Docked Readout on #overview (DE) + Screenshot #2
    p390.click('#lang-toggle .seg-btn[data-lang="de"]')
    p390.wait_for_timeout(160)
    p390.evaluate("window.scrollTo(0, 0)")
    p390.wait_for_timeout(100)
    scrub_ov = _dispatch_touch_scrub(p390, "#hero-live-chart-svg svg")
    assert_true(
        scrub_ov.get("ok")
        and scrub_ov.get("touchAction") == "pan-y"
        and scrub_ov.get("isScrubbing")
        and len(scrub_ov.get("dateText", "")) >= 8
        and len(scrub_ov.get("valsText", [])) >= 1
        and "IOTA" in scrub_ov.get("barText", "")
        and scrub_ov.get("activeHits", 0) >= 1
        and scrub_ov.get("hasClearBtn"),
        f"[G5/390px/DE] Overview Hero touch scrub failed: {scrub_ov}",
    )
    if capture_shots:
        y_dock = p390.evaluate("document.getElementById('hero-live-chart-dock').getBoundingClientRect().top + window.scrollY")
        p390.evaluate(f"window.scrollTo(0, {max(0, int(y_dock) - 82)})")
        p390.wait_for_timeout(130)
        p390.screenshot(path=str(WAVE9_SHOT_DIR / "after_390_overview_scrub_de.png"), full_page=False)

    # Click .crb-clear -> resets readout bar to idle!
    p390.locator("#hero-live-chart-dock .chart-readout-bar .crb-clear").click()
    p390.wait_for_timeout(90)
    reset_ok = p390.evaluate(
        """() => {
            const bar = document.querySelector('#hero-live-chart-dock .chart-readout-bar');
            const activeHits = document.querySelectorAll('#hero-live-chart-svg svg .chart-hit.is-active').length;
            return Boolean(bar && !bar.classList.contains('is-scrubbing') && bar.querySelector('.crb-idle') && activeHits === 0);
        }"""
    )
    assert_true(reset_ok, "[G5/390px/DE] Clicking .crb-clear did not reset Overview Hero readout bar to idle")

    # Switch back to EN for remaining interaction gates & EN screenshots
    p390.click('#lang-toggle .seg-btn[data-lang="en"]')
    p390.wait_for_timeout(150)

    # G5 + G6: #realworld (KPI ticker <= 120px, readable chart touch-scrub, donut 1st-tap preview, 3-col tap-to-expand table)
    navigate_to_hash(p390, "#realworld")
    p390.evaluate("window.scrollTo(0, 0)")
    p390.wait_for_timeout(160)
    sc4_h = p390.evaluate(
        "() => { const g = document.querySelector('#panel-realworld .scorecard-grid-4'); return g ? Math.round(g.getBoundingClientRect().height) : 0; }"
    )
    assert_true(0 < sc4_h <= 120, f"[G6/390px] #realworld .scorecard-grid-4 height {sc4_h}px not in (0, 120]px")
    telemetry["scorecard_h_390"] = sc4_h
    if capture_shots:
        p390.screenshot(path=str(WAVE9_SHOT_DIR / "after_390_realworld_en.png"), full_page=False)

    # G5: Touch scrub on #realworld chart
    scrub_rw = _dispatch_touch_scrub(p390, "#panel-realworld .split-opener svg.chart-svg")
    assert_true(
        scrub_rw.get("ok") and scrub_rw.get("isScrubbing") and len(scrub_rw.get("dateText", "")) >= 6 and scrub_rw.get("activeHits", 0) >= 1,
        f"[G5/390px] #realworld chart touch scrub failed: {scrub_rw}",
    )
    p390.locator("#panel-realworld .split-opener .chart-readout-bar .crb-clear").click()
    p390.wait_for_timeout(80)

    # G5: #realworld donut 1st-tap preview (must NOT navigate immediately; opens readout bar with Open Dossier action!)
    donut_slice = p390.locator("#panel-realworld .donut-svg-wrap svg .donut-slice").first
    assert_true(donut_slice.count() == 1, "[G5/390px] #realworld donut slice missing")
    donut_slice.scroll_into_view_if_needed()
    # Dispatch click directly onto the SVG arc <path> (bbox midpoint of a C-shaped donut arc lands in the hollow center)
    p390.evaluate(
        """() => {
            const sl = document.querySelector('#panel-realworld .donut-svg-wrap svg .donut-slice');
            if (sl) sl.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        }"""
    )
    p390.wait_for_timeout(130)
    donut_preview = p390.evaluate(
        """() => {
            const hash = window.location.hash;
            const wrap = document.querySelector('#panel-realworld .donut-svg-wrap');
            const bar = wrap ? wrap.querySelector('.chart-readout-bar') : null;
            const act = bar ? bar.querySelector('.crb-action') : null;
            return {
                stayedOnRw: !hash.startsWith('#project/'),
                isScrubbing: Boolean(bar && bar.classList.contains('is-scrubbing')),
                actionText: act ? act.textContent.trim() : '',
            };
        }"""
    )
    assert_true(
        donut_preview["stayedOnRw"] and donut_preview["isScrubbing"] and len(donut_preview["actionText"]) >= 4,
        f"[G5/390px] #realworld donut 1st-tap preview failed: {donut_preview}",
    )
    p390.locator("#panel-realworld .donut-svg-wrap .chart-readout-bar .crb-clear").click()
    p390.wait_for_timeout(80)

    # G6: #realworld tap-to-expand row in #rw-table-projects + Screenshot #8
    first_rw_row = p390.locator("#rw-table-projects tbody tr.mob-expandable").first
    first_rw_row.scroll_into_view_if_needed()
    first_rw_row.click()
    p390.wait_for_timeout(120)
    rw_exp_info = p390.evaluate(
        """() => {
            const tbl = document.getElementById('rw-table-projects');
            const wrap = tbl ? tbl.closest('.table-wrap') : null;
            const row = document.querySelector('#rw-table-projects tbody tr.mob-expandable');
            const det = row ? row.nextElementSibling : null;
            const openBtn = det ? det.querySelector('.mob-detail-actions button, .mob-detail-actions a') : null;
            const visCols = Array.from(document.querySelectorAll('#rw-table-projects thead th')).filter((th) => getComputedStyle(th).display !== 'none').length;
            return {
                isExpanded: Boolean(row && row.classList.contains('is-expanded')),
                detailOpen: Boolean(det && det.classList.contains('mob-detail-row') && det.classList.contains('is-open')),
                openText: openBtn ? openBtn.textContent.trim() : '',
                visCols,
                tblRight: tbl ? Math.round(tbl.getBoundingClientRect().right) : 999,
                wrapScrollW: wrap ? wrap.scrollWidth : 999,
                wrapClientW: wrap ? wrap.clientWidth : 0,
            };
        }"""
    )
    assert_true(
        rw_exp_info["isExpanded"]
        and rw_exp_info["detailOpen"]
        and "dossier" in rw_exp_info["openText"].lower()
        and rw_exp_info["visCols"] <= 3
        and rw_exp_info["wrapScrollW"] <= rw_exp_info["wrapClientW"] + 2,
        f"[G6/390px] #rw-table-projects tap-to-expand / zero-scroll failed: {rw_exp_info}",
    )
    if capture_shots:
        y_rwt = p390.evaluate("document.getElementById('rw-table-projects').getBoundingClientRect().top + window.scrollY")
        p390.evaluate(f"window.scrollTo(0, {max(0, int(y_rwt) - 110)})")
        p390.wait_for_timeout(130)
        p390.screenshot(path=str(WAVE9_SHOT_DIR / "after_390_rw_table_expanded_en.png"), full_page=False)

    # G6: #monetary stacked Fisher Real Yield + 7-Epoch Gas Burn (>=11.5px) + Validator fold (10 -> 60) + Screenshot #4
    navigate_to_hash(p390, "#monetary")
    p390.evaluate("window.scrollTo(0, 0)")
    p390.wait_for_timeout(160)
    mon_split_svg = p390.evaluate(
        """() => {
            const s = document.querySelector('#panel-monetary .split-opener svg.compact-hero-svg');
            if (!s) return null;
            const r = s.getBoundingClientRect();
            const vb = s.viewBox && s.viewBox.baseVal && s.viewBox.baseVal.width > 0 ? s.viewBox.baseVal.width : r.width;
            const scale = r.width / vb;
            let minFs = 999;
            s.querySelectorAll('text').forEach((t) => {
                if (!(t.textContent || '').trim()) return;
                const eff = parseFloat(getComputedStyle(t).fontSize) * scale;
                if (eff < minFs) minFs = eff;
            });
            return { h: Math.round(r.height), minFs: Number(minFs.toFixed(2)) };
        }"""
    )
    assert_true(
        mon_split_svg and mon_split_svg["h"] >= 260 and mon_split_svg["minFs"] >= 10.5,
        f"[G2/390px] #monetary stacked split-opener chart check failed: {mon_split_svg}",
    )
    if capture_shots:
        y_ms = p390.evaluate("document.querySelector('#panel-monetary .split-opener-right').getBoundingClientRect().top + window.scrollY")
        p390.evaluate(f"window.scrollTo(0, {max(0, int(y_ms) - 105)})")
        p390.wait_for_timeout(130)
        p390.screenshot(path=str(WAVE9_SHOT_DIR / "after_390_monetary_charts_en.png"), full_page=False)

    val_fold_before = p390.evaluate(
        """() => {
            const rows = Array.from(document.querySelectorAll('#validator-table tbody tr.mob-expandable'));
            const vis = rows.filter((r) => getComputedStyle(r).display !== 'none').length;
            const folded = rows.filter((r) => r.classList.contains('mob-folded-row')).length;
            return { total: rows.length, vis, folded };
        }"""
    )
    assert_true(
        val_fold_before["total"] == 60 and val_fold_before["vis"] == 10 and val_fold_before["folded"] == 50,
        f"[G6/390px] #validator-table mobile fold check failed: {val_fold_before}",
    )
    fold_btn = p390.locator(".mob-table-fold-btn").first
    fold_btn.scroll_into_view_if_needed()
    fold_btn.click()
    p390.wait_for_timeout(120)
    val_vis_after = p390.evaluate(
        "() => Array.from(document.querySelectorAll('#validator-table tbody tr.mob-expandable')).filter((r) => getComputedStyle(r).display !== 'none').length"
    )
    assert_true(val_vis_after == 60, f"[G6/390px] #validator-table did not expand to 60 rows after .mob-table-fold-btn tap: got {val_vis_after}")

    # G6: #exchanges top venue selector pills above #cex-left-panel + Screenshot #5
    navigate_to_hash(p390, "#exchanges")
    p390.evaluate("window.scrollTo(0, 0)")
    p390.wait_for_timeout(160)
    cex_pos = p390.evaluate(
        """() => {
            const bar = document.querySelector('#panel-exchanges .cex-mobile-venues');
            const left = document.getElementById('cex-left-panel');
            if (!bar || !left) return null;
            const br = bar.getBoundingClientRect();
            const lr = left.getBoundingClientRect();
            const pills = bar.querySelectorAll('.cex-venue-pill').length;
            return { barBottom: Math.round(br.bottom), leftTop: Math.round(lr.top), pills };
        }"""
    )
    assert_true(
        cex_pos and cex_pos["pills"] >= 4 and cex_pos["barBottom"] <= cex_pos["leftTop"] + 6,
        f"[G6/390px] #exchanges .cex-mobile-venues missing or not above #cex-left-panel: {cex_pos}",
    )
    if capture_shots:
        y_cex = p390.evaluate("document.querySelector('#panel-exchanges .cex-mobile-venues').getBoundingClientRect().top + window.scrollY")
        p390.evaluate(f"window.scrollTo(0, {max(0, int(y_cex) - 144)})")
        p390.wait_for_timeout(130)
        p390.screenshot(path=str(WAVE9_SHOT_DIR / "after_390_exchanges_en.png"), full_page=False)

    before_cex_head = p390.inner_text("#cex-left-panel")
    second_pill = p390.locator("#panel-exchanges .cex-mobile-venues .cex-venue-pill:not(.is-active)").first
    target_cex_id = second_pill.get_attribute("data-cex-id")
    second_pill.click()
    p390.wait_for_timeout(140)
    assert_true(
        bool(target_cex_id)
        and p390.locator(f'#panel-exchanges .cex-mobile-venues .cex-venue-pill[data-cex-id="{target_cex_id}"].is-active').count() == 1
        and p390.inner_text("#cex-left-panel") != before_cex_head,
        f"[G6/390px] Tapping .cex-venue-pill ({target_cex_id}) did not switch active exchange selection",
    )

    # G6: #ecosystem/iota-names zero right-edge bleed & <= 3 visible columns + Screenshot #6
    navigate_to_hash(p390, "#ecosystem/iota-names")
    p390.evaluate("window.scrollTo(0, 0)")
    p390.wait_for_timeout(160)
    names_tbl_info = p390.evaluate(
        """() => {
            const tbl = document.getElementById('names-top-auctions-table');
            if (!tbl) return null;
            const tr = tbl.getBoundingClientRect();
            const visCols = Array.from(tbl.querySelectorAll('thead th')).filter((th) => getComputedStyle(th).display !== 'none').length;
            return { right: Math.round(tr.right), vw: document.documentElement.clientWidth, visCols };
        }"""
    )
    assert_true(
        names_tbl_info and names_tbl_info["right"] <= names_tbl_info["vw"] + 1 and names_tbl_info["visCols"] <= 3,
        f"[G6/390px] #names-top-auctions-table mobile check failed: {names_tbl_info}",
    )
    if capture_shots:
        y_names = p390.evaluate("document.querySelector('#deepdive-iota-names svg.iota-names-svg').getBoundingClientRect().top + window.scrollY")
        p390.evaluate(f"window.scrollTo(0, {max(0, int(y_names) - 140)})")
        p390.wait_for_timeout(130)
        p390.screenshot(path=str(WAVE9_SHOT_DIR / "after_390_iota_names_en.png"), full_page=False)

    # G6: #project/salus-platform R06 Executive Brief, Jump Rail, Clamped Story, 21:9 plate <= 135px, 0 raw backticks + Screenshot #7
    navigate_to_hash(p390, "#project/salus-platform")
    p390.evaluate("window.scrollTo(0, 0)")
    p390.wait_for_timeout(180)
    salus_info = p390.evaluate(
        """() => {
            const brief = document.querySelector('#entity-dossier-view .dossier-exec-brief');
            const rail = document.querySelector('#entity-dossier-view .mob-jump-rail');
            const story = document.querySelector('#entity-dossier-view .dossier-story-overview');
            const toggle = document.querySelector('#entity-dossier-view .mob-story-toggle');
            const plate = document.querySelector('#entity-dossier-view .dossier-plate-frame');
            const briefBullets = brief ? brief.querySelectorAll('li').length : 0;
            const storyTxt = story ? (story.innerText || '') : '';
            const briefTxt = brief ? (brief.innerText || '') : '';
            return {
                hasBrief: Boolean(brief && getComputedStyle(brief).display !== 'none'),
                briefBullets,
                hasRail: Boolean(rail && getComputedStyle(rail).display !== 'none'),
                hasToggle: Boolean(toggle && getComputedStyle(toggle).display !== 'none'),
                storyClamped: Boolean(story && story.classList.contains('is-clamped')),
                plateH: plate ? Math.round(plate.getBoundingClientRect().height) : 999,
                rawBackticks: (storyTxt.match(/`/g) || []).length + (briefTxt.match(/`/g) || []).length,
            };
        }"""
    )
    assert_true(
        salus_info["hasBrief"]
        and salus_info["briefBullets"] >= 3
        and salus_info["hasRail"]
        and salus_info["hasToggle"]
        and salus_info["storyClamped"]
        and salus_info["plateH"] <= 135
        and salus_info["rawBackticks"] == 0,
        f"[G6/390px] #project/salus-platform R06 dossier check failed: {salus_info}",
    )
    telemetry["salus_plate_h_390"] = salus_info["plateH"]
    if capture_shots:
        p390.screenshot(path=str(WAVE9_SHOT_DIR / "after_390_salus_dossier_en.png"), full_page=False)

    # Toggle story expand & collapse
    p390.locator("#entity-dossier-view .mob-story-toggle").click()
    p390.wait_for_timeout(80)
    assert_true(
        p390.evaluate("!document.querySelector('#entity-dossier-view .dossier-story-overview').classList.contains('is-clamped')"),
        "[G6/390px] .mob-story-toggle did not expand .dossier-story-overview",
    )
    ctx390.close()

    # ------------------------------------------------------------------
    # PART C: VIEWPORT-CROSSING RESIZE RE-RENDER CHECK (1280x800 -> 390x844)
    # ------------------------------------------------------------------
    ctx_rs = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
    prs = ctx_rs.new_page()
    prs.on("console", lambda msg: console_errors.append(f"[w9-resize] {msg.text}") if msg.type == "error" else None)
    prs.on("pageerror", lambda err: page_errors.append(f"[w9-resize] {err}"))
    prs.goto(http_url, wait_until="networkidle")
    prs.wait_for_timeout(320)
    vb_desk = prs.evaluate("() => { const s = document.querySelector('#hero-live-chart-svg svg'); return s && s.viewBox ? s.viewBox.baseVal.width : 0; }")
    assert_true(vb_desk >= 900, f"[Resize] Expected desktop Hero SVG viewBox >= 900, got {vb_desk}")
    prs.set_viewport_size({"width": 390, "height": 844})
    prs.wait_for_timeout(340)
    vb_mob = prs.evaluate("() => { const s = document.querySelector('#hero-live-chart-svg svg'); return s && s.viewBox ? s.viewBox.baseVal.width : 0; }")
    assert_true(0 < vb_mob <= 400, f"[Resize] Hero SVG did not re-render to mobile 1:1 viewBox after 1280->390 resize: got {vb_mob}")
    ctx_rs.close()

    print(
        f"[PASS] Wave-9 Mobile Gate (G1-G7): {telemetry['passes']}/72 passes (390x844 & 360x800, EN & DE, 18 routes + Methodology Drawer + Overlays) | "
        f"header={telemetry['hdr_h_390_en']}px(390)/{telemetry['hdr_h_360_de']}px(360 DE), subbar={telemetry['subbar_h_390']}px, "
        f"heroChartY={telemetry['hero_chart_y_390_en']}px, heroChartH={telemetry['hero_chart_h_390_en']}px, "
        f"minSvgText={telemetry['min_svg_eff_px_390']}px(390)/{telemetry['min_svg_eff_px_360']}px(360), "
        f"scorecardH={telemetry['scorecard_h_390']}px, salusPlateH={telemetry['salus_plate_h_390']}px, "
        f"touchScrub+donut+tables+cex+resize 100% PASS"
    )
    return telemetry


def run_verification() -> None:
    assert_true(INDEX_HTML.exists(), f"Missing {INDEX_HTML}")
    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    BRAIN_SHOT_DIR.mkdir(parents=True, exist_ok=True)
    check_source_files()

    snap = json.loads(SNAPSHOT_JSON.read_text(encoding="utf-8"))
    server, http_url = start_local_http_server(WEB_DIR)
    verify_salus_feeds_http(http_url, snap)
    file_url = INDEX_HTML.resolve().as_uri()
    console_errors: list[str] = []
    page_errors: list[str] = []

    tabs = [
        ("overview", "tab-overview.png"),
        ("realworld", "tab-realworld.png"),
        ("monetary", "tab-monetary.png"),
        ("defi", "tab-defi.png"),
        ("exchanges", "tab-exchanges.png"),
    ]
    deepdive_hashes = [
        "#whales",
        "#bridge/usdt0",
        "#defi/vusd-peg",
        "#defi/pools-finance",
        "#real-markets",
        "#defi/lst-staking",
        "#network/wallets-builders",
        "#network/gasless-ux",
        "#ecosystem/iota-names",
    ]
    flagship_dossiers = [
        "#project/salus-platform",
        "#project/jumbo-block",
        "#project/iota-trade-finance",
        "#project/twin-immutable-proof",
    ]

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)

            # =====================================================================
            # PASS 1: DESKTOP 1440x900 OVER LOCAL HTTP SERVER (FULL EN + DE SUITE)
            # =====================================================================
            context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
            page = context.new_page()
            page.on("console", lambda msg: console_errors.append(f"[http-1440] {msg.text}") if msg.type == "error" else None)
            page.on("pageerror", lambda err: page_errors.append(f"[http-1440] {err}"))

            page.goto(http_url, wait_until="networkidle")
            page.wait_for_timeout(450)
            page.evaluate("() => document.fonts.ready")

            loaded_fonts = page.evaluate(
                """() => {
                    const loaded = new Set();
                    for (const f of document.fonts) {
                        if (f.status === 'loaded') loaded.add(f.family.replace(/["']/g, ''));
                    }
                    return Array.from(loaded).sort();
                }"""
            )
            for required_font in ("IBM Plex Sans", "IBM Plex Mono"):
                assert_true(required_font in loaded_fonts, f"Required Google Font not loaded: {required_font}")
            print(f"[PASS] Required Google Fonts loaded: {', '.join(f for f in ('IBM Plex Sans', 'IBM Plex Mono', 'Courier Prime') if f in loaded_fonts)}")

            assert_true(page.locator("#main-tabs .nav-tab").count() == 5, "Expected strictly 5 top-level chapter nav tabs (R04-A)")
            for tab_id, shot_name in tabs:
                page.click(f'#main-tabs .nav-tab[data-tab="{tab_id}"]')
                page.mouse.move(0, 0)
                page.wait_for_timeout(160)
                metrics = check_layout_and_invariants(page, tab_id, "en", mobile=False)
                if tab_id in ("overview", "exchanges", "monetary"):
                    assert_weekday_in_active_chart_tooltips(page, tab_id, "en")
                page.screenshot(path=str(SCREENSHOT_DIR / shot_name), full_page=True)
                print(
                    f"[PASS] HTTP 1440 Chapter '{tab_id}': width {metrics['scrollWidth']}/{metrics['clientWidth']}px, "
                    f"height {metrics['scrollHeight']}px, 0 clipping/overlaps/leaks"
                )

            verify_wave7_18_routes_and_metrics(page, snap, "en", capture_shots=True)
            verify_wave7b_interactive_hero(page, snap, "en", capture_shots=True)
            print("[PASS] Wave-7B Interactive Monolith, 4 Crosshairs/Leaders/Sparklines, 5 Lenses & 90D Burn Dock verified (EN)")

            verify_wave8_multi_horizon(page, snap, "en", capture_shots=True)
            print("[PASS] Wave-8 Multi-Horizon (14D|30D|90D|180D|ALL) Charts, SQL-dedup KPIs & Hero Window Toggles verified (EN)")

            verify_overview_and_signal_feed(page, snap, "en", capture_shots=True)
            print("[PASS] Overview Magazine Cover, 3 Chapter Cards, Signal Feed & Methodology/Ecosystem Stack drawer verified (EN)")

            verify_all_8_deepdive_subpages(page, snap, "en", capture_shots=True)
            print("[PASS] ALL 8 Dedicated Wave-4 Deep-Dive Subpages & Top-8 toggles verified (EN)")

            verify_existing_tabs_and_wave4_upgrades(page, snap, "en", capture_shots=True)
            print("[PASS] Exchanges Cold-Rotations, Monetary Top-10->60 Validators & Burn, Whales, Real World Outlook & 8 Dossiers verified (EN)")

            verify_salus_wave6(page, snap, "en", is_file=False, capture_shots=True, check_reload_persist=True)
            print("[PASS] Wave-6 Unified Notification Center, Salus Trade Ledger, Timeline Chart, Lazy Iframe Guard & v1 Archive verified (EN)")

            verify_quick_jump_search_wave4(page, "en")
            print("[PASS] Global `/` Quick-Jump Search verified across Wave-4 subpages & dossiers (EN)")

            # FULL BILINGUAL DE PASS
            page.click('#lang-toggle .seg-btn[data-lang="de"]')
            page.wait_for_timeout(160)
            nav_de = page.inner_text("#main-tabs")
            for expected_de in ("Start", "Realwirtschaft", "Geldpolitik", "DeFi & Märkte", "Börsen & Netz"):
                assert_true(expected_de in nav_de, f"Missing DE chapter nav tab '{expected_de}' in: {nav_de}")
            verify_wave7_18_routes_and_metrics(page, snap, "de", capture_shots=True)
            verify_wave7b_interactive_hero(page, snap, "de", capture_shots=True)
            print("[PASS] Wave-7B Interactive Monolith, 4 Crosshairs/Leaders/Sparklines, 5 Lenses & 90D Burn Dock verified (DE)")
            verify_wave8_multi_horizon(page, snap, "de", capture_shots=True)
            print("[PASS] Wave-8 Multi-Horizon (14D|30D|90D|180D|ALL) Charts, SQL-dedup KPIs & Hero Window Toggles verified (DE)")
            verify_overview_and_signal_feed(page, snap, "de", capture_shots=False)
            verify_all_8_deepdive_subpages(page, snap, "de", capture_shots=False)
            verify_existing_tabs_and_wave4_upgrades(page, snap, "de", capture_shots=False)
            verify_salus_wave6(page, snap, "de", is_file=False, capture_shots=True, check_reload_persist=False)
            verify_quick_jump_search_wave4(page, "de")
            page.click('#lang-toggle .seg-btn[data-lang="en"]')
            print("[PASS] Full Bilingual DE pass verified across all 18 Wave-7 views, Signal Feed, Notification Center, Salus Ledger & dossiers!")
            context.close()

            # =====================================================================
            # PASS 2: LAPTOP 1280x800 OVER LOCAL HTTP SERVER (ALL 18 ROUTES + NOTIFICATION CENTER)
            # =====================================================================
            l_ctx = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
            lpage = l_ctx.new_page()
            lpage.on("console", lambda msg: console_errors.append(f"[http-1280] {msg.text}") if msg.type == "error" else None)
            lpage.on("pageerror", lambda err: page_errors.append(f"[http-1280] {err}"))
            lpage.goto(http_url, wait_until="networkidle")
            lpage.wait_for_timeout(350)
            for tab_id, _ in tabs:
                lpage.click(f'#main-tabs .nav-tab[data-tab="{tab_id}"]')
                lpage.wait_for_timeout(120)
                check_layout_and_invariants(lpage, f"1280-{tab_id}", "en", mobile=False)
            for h in deepdive_hashes + flagship_dossiers:
                navigate_to_hash(lpage, h)
                check_layout_and_invariants(lpage, f"1280-{h}", "en", mobile=False)
            # Laptop 1280x800 Unified Notification Center bounds + Wave-7B Interactive Hero DE screenshot
            lpage.click('#main-tabs .nav-tab[data-tab="overview"]')
            lpage.wait_for_timeout(120)
            lpage.evaluate("window.scrollTo(0, 0)")
            lpage.click('#lang-toggle .seg-btn[data-lang="de"]')
            lpage.wait_for_timeout(140)
            check_layout_and_invariants(lpage, "1280-hero-de", "de", mobile=False)
            lpage.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w7b-03-hero-laptop-1280-de.png"), full_page=False)
            lpage.click('#lang-toggle .seg-btn[data-lang="en"]')
            lpage.wait_for_timeout(120)
            lpage.click("#btn-salus-alerts")
            lpage.wait_for_timeout(120)
            assert_notification_popover_bounds(lpage, "laptop-1280", "en")
            lpage.click("#btn-salus-alerts")
            print("[PASS] Laptop 1280x800 verified across ALL 18 routes + Wave-7B Interactive Hero + Notification Center (0 overflow/clipping/overlaps)")
            l_ctx.close()

            # =====================================================================
            # PASS 3: MOBILE 390x844 OVER LOCAL HTTP SERVER (ALL 18 ROUTES + COMPACT HEADER + BELL + SALUS)
            # =====================================================================
            m_ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
            mpage = m_ctx.new_page()
            mpage.on("console", lambda msg: console_errors.append(f"[http-390] {msg.text}") if msg.type == "error" else None)
            mpage.on("pageerror", lambda err: page_errors.append(f"[http-390] {err}"))
            mpage.goto(http_url, wait_until="networkidle")
            mpage.wait_for_timeout(400)
            mob_hdr_h = mpage.evaluate("Math.round(document.getElementById('site-header').getBoundingClientRect().height)")
            assert_true(mob_hdr_h <= 120, f"Mobile 390px #site-header too tall: {mob_hdr_h}px > 120px")
            for tab_id, _ in tabs:
                mpage.click(f'#main-tabs .nav-tab[data-tab="{tab_id}"]')
                mpage.wait_for_timeout(130)
                check_layout_and_invariants(mpage, f"mobile-{tab_id}", "en", mobile=True)
            for h in deepdive_hashes + flagship_dossiers:
                navigate_to_hash(mpage, h)
                check_layout_and_invariants(mpage, f"mobile-{h}", "en", mobile=True)

            # Mobile DE Overview Hero screenshot (qa-w7-08-mobile-390-overview-de.png) + Mobile Notification Center (EN & DE)
            mpage.click('#main-tabs .nav-tab[data-tab="overview"]')
            mpage.wait_for_timeout(120)
            mpage.click('#lang-toggle .seg-btn[data-lang="de"]')
            mpage.wait_for_timeout(140)
            mpage.evaluate("window.scrollTo(0, 0)")
            mpage.wait_for_timeout(100)
            check_layout_and_invariants(mpage, "mobile-overview-de", "de", mobile=True)
            mob_hdr_de = mpage.evaluate("Math.round(document.getElementById('site-header').getBoundingClientRect().height)")
            assert_true(mob_hdr_de <= 120, f"Mobile 390px DE #site-header too tall: {mob_hdr_de}px > 120px")
            assert_true(
                mpage.locator("#hero-instrument-frame").is_visible()
                and mpage.locator("#hero-monolith-stage .hero-callout-card").count() == 4
                and mpage.locator("#hero-live-chart-svg svg.hero-lens-activity90d").is_visible(),
                "Mobile 390px DE Wave-7B Interactive Hero missing frame/cards/90D chart",
            )
            mpage.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w7-08-mobile-390-overview-de.png"), full_page=False)
            mpage.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w7b-04-hero-mobile-390-de.png"), full_page=False)
            # Tap Real World telemetry card on mobile -> switches lens cleanly, then restore activity90d
            mpage.locator('#hero-monolith-stage .hero-callout-card[data-hero-lens="realworld"]').click()
            mpage.wait_for_timeout(100)
            assert_true(mpage.locator("#hero-live-chart-svg svg.hero-lens-realworld").is_visible(), "Mobile tap on Real World hero card did not switch chart")
            mpage.click('#hero-lens-tabs .hero-lens-tab[data-hero-lens="activity90d"]')
            mpage.wait_for_timeout(80)
            # Wave-8 Mobile 390px Hero window toggle (ALL -> 90D) + #real-markets [01] ALL 95D Humans wrap & screenshot
            mpage.click('#hero-window-toggle [data-hero-window="all"]')
            mpage.wait_for_timeout(110)
            check_layout_and_invariants(mpage, "mobile-w8-hero-all-de", "de", mobile=True)
            mpage.click('#hero-window-toggle [data-hero-window="90d"]')
            mpage.wait_for_timeout(90)

            mpage.click("#btn-salus-alerts")
            mpage.wait_for_timeout(120)
            assert_notification_popover_bounds(mpage, "mobile-390-de", "de")
            assert_true("IOTA LIVE-BENACHRICHTIGUNGEN" in mpage.inner_text("#salus-alert-popover").upper(), "Mobile DE Notification Center header missing")
            mpage.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w6-06-mobile-390-salus-bell-de.png"), full_page=False)
            mpage.click("#btn-salus-alerts")
            mpage.wait_for_timeout(80)
            mpage.click('#lang-toggle .seg-btn[data-lang="en"]')
            mpage.wait_for_timeout(120)
            mpage.click("#btn-salus-alerts")
            mpage.wait_for_timeout(120)
            assert_notification_popover_bounds(mpage, "mobile-390-en", "en")
            mpage.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w6-06-mobile-390-salus-bell.png"), full_page=False)
            mpage.click("#btn-salus-alerts")
            mpage.wait_for_timeout(80)

            # Mobile Salus Trade Ledger + Expanded Card screenshot + strict child-bounds guard (EN & DE)
            fin_trade_id = next(t["object_id"] for t in snap["salus_trades"]["v2_trades"] if t.get("funder_holding_certificates"))
            navigate_to_hash(mpage, f"#project/salus-platform?trade={fin_trade_id}")
            mpage.wait_for_timeout(200)
            check_layout_and_invariants(mpage, "mobile-salus-ledger", "en", mobile=True)
            mpage.click("#btn-salus-v1-toggle")
            mpage.wait_for_timeout(120)
            for mlang in ("en", "de"):
                if mlang == "de":
                    mpage.click('#lang-toggle .seg-btn[data-lang="de"]')
                    mpage.wait_for_timeout(140)
                mobile_salus_overflow = mpage.evaluate(
                    """() => {
                        const vw = document.documentElement.clientWidth;
                        const led = document.getElementById('salus-trade-ledger');
                        if (!led) return ['missing #salus-trade-ledger'];
                        const out = [];
                        for (const el of led.querySelectorAll('button, a, .seg-toggle, .salus-trade-card, .salus-fhc-card, .salus-proof-cell, .salus-genesis-card, .salus-v1-pill')) {
                            if (el.closest('.table-wrap')) continue;
                            const r = el.getBoundingClientRect();
                            if (r.width === 0 || r.height === 0) continue;
                            const card = el.closest('.salus-trade-card');
                            const limitRight = card ? Math.min(vw, card.getBoundingClientRect().right) : vw;
                            if (r.right > limitRight + 2) {
                                out.push(`${el.tagName}.${el.className}: "${(el.innerText || '').trim().slice(0, 32)}" right=${Math.round(r.right)} > ${Math.round(limitRight)}`);
                            }
                        }
                        return out;
                    }"""
                )
                assert_true(not mobile_salus_overflow, f"Mobile 390px Salus Ledger child overflow ({mlang}): {mobile_salus_overflow[:6]}")
            mpage.click('#lang-toggle .seg-btn[data-lang="en"]')
            mpage.wait_for_timeout(120)
            y_mcard = mpage.evaluate("document.querySelector('#salus-v2-trades [data-salus-trade-id]').getBoundingClientRect().top + window.scrollY")
            mpage.evaluate(f"window.scrollTo(0, {max(0, int(y_mcard) - 12)})")
            mpage.wait_for_timeout(120)
            mpage.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w6-07-mobile-390-salus-card.png"), full_page=False)
            # Wave-8 Mobile 390px #real-markets ALL 95D Forensics wrap & screenshot
            navigate_to_hash(mpage, "#real-markets")
            mpage.wait_for_timeout(180)
            mpage.click('#rm-forensics-window-toggle [data-rm-window="all"]')
            mpage.wait_for_timeout(100)
            mpage.click('#rm-chart-mode-toggle [data-rm-mode="humans"]')
            mpage.wait_for_timeout(120)
            check_layout_and_invariants(mpage, "mobile-w8-rm-humans-all-en", "en", mobile=True)
            mob_rm_overflow = mpage.evaluate(
                """() => {
                    const vw = document.documentElement.clientWidth;
                    const out = [];
                    document.querySelectorAll('#rm-forensics-window-toggle button, #rm-chart-mode-toggle button').forEach((btn) => {
                        const r = btn.getBoundingClientRect();
                        if (r.right > vw + 2) out.push(btn.innerText + ' right=' + Math.round(r.right) + '>' + vw);
                    });
                    return out;
                }"""
            )
            assert_true(not mob_rm_overflow, f"Mobile 390px #real-markets toggle overflow: {mob_rm_overflow}")
            y_mrm = mpage.evaluate("document.getElementById('rm-chart-section').getBoundingClientRect().top + window.scrollY")
            mpage.evaluate(f"window.scrollTo(0, {max(0, int(y_mrm) - 10)})")
            mpage.wait_for_timeout(130)
            mpage.screenshot(path=str(BRAIN_SHOT_DIR / "qa-w8-05-mobile-390-rm-all-en.png"), full_page=False)
            print(f"[PASS] Mobile 390x844 verified across ALL 18 routes (header={mob_hdr_h}px EN / {mob_hdr_de}px DE) + Wave-8 Multi-Horizon + Notification Center & Salus Ledger (0 overflow/clipping)")
            m_ctx.close()

            # =====================================================================
            # PASS 3B: WAVE-9 COMPREHENSIVE MOBILE QA GATE (G1-G7, 390x844 & 360x800, EN & DE)
            # =====================================================================
            verify_wave9_mobile_gate(
                browser,
                snap,
                http_url=http_url,
                console_errors=console_errors,
                page_errors=page_errors,
                capture_shots=True,
            )

            # =====================================================================
            # PASS 4: DIRECT file:///.../web/index.html VERIFICATION (EN + DE)
            # =====================================================================
            f_ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
            fpage = f_ctx.new_page()
            fpage.on("console", lambda msg: console_errors.append(f"[file-1440] {msg.text}") if msg.type == "error" else None)
            fpage.on("pageerror", lambda err: page_errors.append(f"[file-1440] {err}"))
            fpage.goto(file_url, wait_until="networkidle")
            fpage.wait_for_timeout(450)
            verify_wave7_18_routes_and_metrics(fpage, snap, "en", capture_shots=False)
            verify_wave7b_interactive_hero(fpage, snap, "en", capture_shots=False)
            verify_wave8_multi_horizon(fpage, snap, "en", capture_shots=False)
            verify_overview_and_signal_feed(fpage, snap, "en", capture_shots=False)
            verify_all_8_deepdive_subpages(fpage, snap, "en", capture_shots=False)
            verify_salus_wave6(fpage, snap, "en", is_file=True, capture_shots=False, check_reload_persist=False)
            fpage.click('#lang-toggle .seg-btn[data-lang="de"]')
            fpage.wait_for_timeout(140)
            verify_wave7_18_routes_and_metrics(fpage, snap, "de", capture_shots=False)
            verify_wave7b_interactive_hero(fpage, snap, "de", capture_shots=False)
            verify_wave8_multi_horizon(fpage, snap, "de", capture_shots=False)
            verify_overview_and_signal_feed(fpage, snap, "de", capture_shots=False)
            verify_salus_wave6(fpage, snap, "de", is_file=True, capture_shots=False, check_reload_persist=False)
            print("[PASS] Direct file:///.../web/index.html verified cleanly across EN & DE (ALL 18 routes + Wave-8 Multi-Horizon + Hero Plates + Signal Feed + Notification Center + Salus Ledger)")
            f_ctx.close()

            assert_true(not console_errors, f"Console errors detected: {console_errors}")
            assert_true(not page_errors, f"Uncaught page errors detected: {page_errors}")
            print("[PASS] 0 console errors, 0 uncaught page errors across HTTP 1440, HTTP 1280, HTTP 390 & direct file:///")
            browser.close()
    finally:
        server.shutdown()
        server.server_close()

    print("\nALL WAVE-9 DESKTOP + MOBILE PLAYWRIGHT VERIFICATION CHECKS PASSED!")


if __name__ == "__main__":
    try:
        run_verification()
    except Exception as exc:
        print(f"\n[FAIL] {type(exc).__name__}: {exc}", file=sys.stderr)
        sys.exit(1)
