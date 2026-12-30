# IOTA Analyzer — Wave 5 & Wave 6 As-Built Integration Specification

**Completed & Independently Verified:** `2026-12-29` (Live Mainnet Epoch `603`, complete UTC cutoff `2026-12-28`, spot `$0.0226 / IOTA`)  
**Author:** `architect` (Architecture Guardian & Final Sign-Off)  
**Status:** **LIVE & 100% VERIFIED** across Desktop (`1440×900`), Laptop (`1280×800`), Mobile (`390×844` & `360×800` touch), and standalone `file:///.../web/index.html` (`0` console errors, `0` page errors, `0` forbidden IOTA units).

---

## 1. Locked User-Voted Design Winners Shipped Live

All 6 rounds of the Phase-2 Blind Design Preference Arena (`docs/prototypes/ux-rethink-phase2/index.html`, `arenaId: "iota-analyzer-ux-rethink-phase2-v1"`) are now running live on **100% real on-chain and public-portal data** inside the production website (`web/index.html`):

| Arena Round | Locked User Winner | Production Implementation | Live Route(s) |
|---|---|---|---|
| **R01 — Entry Hero** | **Option C (`hero-blue-bar-pie-hybrid`)** | Flagship Swiss Blue Stacked TX Bar Chart + Coupled Live Pie/Donut (`Organic Zoom`, mouse-leave latch, `▶ Replay`, zero idle desktop readout bar) | `#overview` (top hero, `#hero-instrument-frame`) |
| **R02 — Humans & Circadian** | **Option A (`humans-ranked-ledger-circadian`)** | [`web/modules/humans_explorer.js`](file:///C:/Users/zesch/.t3/projects/iota-analyzer/web/modules/humans_explorer.js) — 5-cohort wallet breakdown (`49,329` raw → `3,667` core / `6,536` real humans) + interactive ranked app ledger + 24h World-Clock SVG | `#overview` (`#sw2-humans-mount`) |
| **R03 — Virtue Money (`vUSD`)** | **Hybrid: Option B Top + Option C Deeper** | [`web/modules/virtue_stress_test.js`](file:///C:/Users/zesch/.t3/projects/iota-analyzer/web/modules/virtue_stress_test.js) — Live `0% → -60%` price-drop slider against Full vs. Ex-Whale #1 Earn buffers + deeper 50/50 Ranked Vault Health Ledger & 18-month Earn/Liquidation history | `#defi`, `#defi/vusd-peg`, `#project/virtue-money`, inline inside `#sw2-directory-mount` |
| **R04 — Salus Minerals** | **Option A (`salus-ranked-ledger-5step`)** | [`web/modules/salus_explorer.js`](file:///C:/Users/zesch/.t3/projects/iota-analyzer/web/modules/salus_explorer.js) — 5-step physical-to-on-chain progress bar + filterable 33-parcel ranked ledger + click-open shipment dossiers & privacy guardrails | `#project/salus-platform`, `#realworld`, inline inside `#sw2-directory-mount` |
| **R05 — TuringCerts + Companies** | **Option A (`turing-surge-fubon-proof`) + Full Company Directory** | [`web/modules/turing_explorer.js`](file:///C:/Users/zesch/.t3/projects/iota-analyzer/web/modules/turing_explorer.js) — 20-month stacked surge SVG with live `[ Hide One-Off Backfills ]` toggle + 4 `.well-known` cryptographic proofs (**Fubon Insurance Taiwan**, **PetsCare / PetLinker Taiwan**, **Turing Hospitality Group**, **Turing Verification Portal**) + **41 source-verified TuringCerts organizations** + `+ 12` broader verified IOTA real-world clusters + 27-schema 2027 Launch Radar | `#project/turingcerts`, `#realworld`, inline inside `#sw2-directory-mount` |
| **R06 — 49-Entity Directory** | **Option C (`nav-master-ranked-directory`)** | [`web/modules/protocol_directory.js`](file:///C:/Users/zesch/.t3/projects/iota-analyzer/web/modules/protocol_directory.js) — Filterable 49-entity master ledger with zero-jump inline slide-down dossiers (delegating live Virtue/Salus/TuringCerts explorers + built-in dossiers for all other 46 entities) | `#overview` (`#sw2-directory-mount`) |
| **Global Depth (`R04-B`) & Visual System (`R03-C + R03-B`)** | **Swiss Gallery 2.0 + Curved Ink Annotations + Dotted Rollovers** | [`web/modules/swiss2_modules.css`](file:///C:/Users/zesch/.t3/projects/iota-analyzer/web/modules/swiss2_modules.css) + [`web/modules/glossary_surface.js`](file:///C:/Users/zesch/.t3/projects/iota-analyzer/web/modules/glossary_surface.js) (`32` plain-English terms; `160ms` clamped desktop popover + scroll-safe mobile thumb-zone bottom sheet) | Global across all views |

---

## 2. As-Built Frontend Wiring (`web/index.html` & `web/app.js`)

### 2.1 Asset Load Order (`web/index.html`)
1. **Typography (`L18`):** Loads `IBM Plex Sans` (UI/prose), `IBM Plex Mono` (`tabular-nums` numbers only), and `Newsreader` italic (curved editorial ink chart annotations).
2. **Stylesheet (`L22`):** Loads `./modules/swiss2_modules.css?v=20261229-w6` immediately after `./styles.css` (all classes strictly scoped under `.sw2-*` so zero styles collide with legacy selectors; mobile `@media (max-width: 640px)` enforces `16px` input floor preventing iOS auto-zoom and `10.5px` minimum badge legibility).
3. **Scripts (`L154–L164`):** Loads `./data/snapshot.js`, followed by all 6 self-contained modules (`glossary_surface.js`, `humans_explorer.js`, `virtue_stress_test.js`, `salus_explorer.js`, `turing_explorer.js`, `protocol_directory.js`), followed by `./app.js?v=20261229-w6`.

### 2.2 Global Namespace Contract (`window.IotaSw2`)
Every module attaches cleanly to `window.IotaSw2`:
- **Glossary (`glossary_surface.js`):** `Glossary` (`32` terms + alias resolver — `35/35` `.sw2-term` keys across all 5 explorers verified resolved), `termHtml(key, label)`, `bindGlossary(rootEl, snapshot)`, `openGlossary(...)`, `closeGlossary()`.
- **Explorers:** `renderHumansExplorer(el, snapshot)`, `renderVirtueStressTest(el, snapshot, opts)`, `renderSalusExplorer(el, snapshot, opts)`, `renderTuringExplorer(el, snapshot, opts)`, `buildProtocolDirectoryModel(snapshot)`, `renderProtocolDirectory(el, snapshot, opts)`.

### 2.3 Exact Production Mounts & Safety Guards (`web/app.js`)
- **Mount Helpers (`L12051–L12090`):** `mountSw2Module(el, fnName, opts)` wraps each render in fault-isolated `try/catch`; `bindSw2Glossary(rootEl)` rebinds `.sw2-term` triggers after every route render and closes open sheets on navigation (`renderAll()`).
- **Overview (`L4259–L4260`, `L4405–L4407`):** Mounts `#sw2-humans-mount` and `#sw2-directory-mount` directly below the Flagship Blue Hero while preserving `#hero-instrument-frame`, `#overview-chapter-cards`, `#overview-signal-feed`, and collapsed `#overview-methodology-drawer`.
- **Dedicated Sub-Pages:**
  - `#defi` (`L10568`, `L10629`) & `#defi/vusd-peg` (`L10925`, `L11011`) → `renderVirtueStressTest`
  - `#realworld` (`L6611–L6612`, `L6643–L6644`) → `renderTuringExplorer` + `renderSalusExplorer`
  - `#project/{salus-platform,turingcerts,virtue-money}` (`L5621–L5623`, `L5645–L5647`) → respective flagship explorer
- **Chart-Scrub & Event-Delegation Safety Guards:**
  - `bindChartScrub()` (`L1237`, `L1253`) calls `window.IotaSw2.closeGlossary()` on chart interaction so popovers never overlap active crosshairs.
  - Global `[data-entity-id]` click/keydown handlers (`L13455–L13457`, `L13748–L13750`) explicitly ignore `.sw2-dir-row`, `.sw2-ledger-row`, and anything inside `[data-sw2-module], .sw2-section, .sw2-host-band` so clicking any of the 49 directory rows expands its inline drawer smoothly with zero hash jump (`scroll_delta = 0px`), while explicit `<a href="#project/...">` permalink links still navigate natively.
  - Mobile SVG responsiveness (`<= 640px`): All explorer SVGs (`humans_explorer.js`, `virtue_stress_test.js`, `turing_explorer.js`, `salus_explorer.js`, `protocol_directory.js`) switch to dedicated narrow `viewBox` widths (`320–336px`) with debounced `resize` listeners so every SVG label maintains `effectiveFontSize >= 10.0px` on both `390×844` and `360×800` viewports.

---

## 3. Live Data Pipeline & Registry Contract (`pipeline/` + `registry/` + `data/`)

Every module reads live from `window.__IOTA_SNAPSHOT__` (`web/data/snapshot.js`, byte-identical to `data/snapshot.json` and `web/data/snapshot.json`, **`2,953,933 B`**):

| Layer | Files | Live Verified Production Output |
|---|---|---|
| **Registry** | [`registry/entities.yaml`](file:///C:/Users/zesch/.t3/projects/iota-analyzer/registry/entities.yaml) (`v1.6.0`), [`registry/genesis_whales.yaml`](file:///C:/Users/zesch/.t3/projects/iota-analyzer/registry/genesis_whales.yaml) (`v1.2.0`) | **`49` entities** (`241` unique normalized 64-hex packages, `0` errors); all 4 mandatory corrections (`tlip` → `prototype_dormant`, `bolt-earth-realfi` → `watchlist_2027` + `chargefrog-bolt`, `wot-id` → independent real-world SSI, `pools_stake` → `tokenlabs`), 10 entity completions, 10 newly discovered entities, `12` genesis whale wallets + `3` verified CEX tags. |
| **P0 Price Waterfall (`0 SU`)** | [`pipeline/collectors/macro_validators_live.py`](file:///C:/Users/zesch/.t3/projects/iota-analyzer/pipeline/collectors/macro_validators_live.py) | Replaced geo-blocked Binance HTTP 451 with verified 5-tier waterfall (`OKX → Bitfinex → KuCoin → Gate.io → DefiLlama`, `604d` candles via OKX). Restored **`vusd_peg_history.pre_depeg_avg_usd = $0.9914`** (was `$0.3226`) and **`pools_finance.total_volume_all_time_usd = $35,097,789.25`** (was `$8.43M`). |
| **DeFi & Risk Live (`0 SU`)** | [`pipeline/collectors/defi_risk_live.py`](file:///C:/Users/zesch/.t3/projects/iota-analyzer/pipeline/collectors/defi_risk_live.py) | `10/10` sections OK: Virtue `31`-pt `slider_curve` (`2.5%` steps + `6` exact live vault triggers), `59` `all_cdps`, `23` `vaults_by_risk`, `earn_pool` whale breakdown, live RPC-verified `plan_b_repayment_live` (`8,487,570.62 IOTA` / `45` wallets / `73.55%`), LST Trio (`21.92M IOTA`), REAL Markets (`13` live markets, `NVDA-USDT` #1), Pools (`14` pools, `$567K` MTM), Pyth Lazer (`17` feeds), `USDT0`, `.iota` Names cliff, IOTA Punks, IF Gate. |
| **Real-World & Turing Directory (`0 SU`)** | [`pipeline/collectors/realworld_live.py`](file:///C:/Users/zesch/.t3/projects/iota-analyzer/pipeline/collectors/realworld_live.py), [`pipeline/collectors/turing_issuers_directory.py`](file:///C:/Users/zesch/.t3/projects/iota-analyzer/pipeline/collectors/turing_issuers_directory.py) | `11/11` sections OK: **`41` source-verified TuringCerts orgs** (`4` `verified_onchain_did` — **Fubon Insurance Taiwan**, **PetsCare / PetLinker Taiwan** [`dlc-petscare.turingspace.co`], **Turing Hospitality Group**, **Turing Verification Portal** — `9` `confirmed_iota_deployment`, `28` `turing_platform_customer`) + **`12` broader verified IOTA real-world clusters** (`30+` named orgs), `27` live `schema-registry.turingspace.co` templates, `33` Salus parcels (`/dwr/` enriched), `457` Orobo DPPs (`83` Dec batteries + `8` partners), Jumbo Block `JB-ANCHOR-V1` + `jb-integrity` (`20` releases), Siemens `4` trails, IncucaiID, Seedlot, GreenQubyte, Hierarchies `5/5`, `wot.id` `134` profiles. |
| **Lean Sentio & Macro** | [`pipeline/fetch_snapshot.py`](file:///C:/Users/zesch/.t3/projects/iota-analyzer/pipeline/fetch_snapshot.py) | `20/20` sources `ok`: `human_activity` (`6,536` combined humans, `219.2` core DAU, `16` destinations, `24h` circadian matrix), `virtue_risk_live.history` (`475d` Earn + `iota_usd` + `352` unique `liq_txs`), `turingcerts_monthly_20m` (`20` months, `551,531` flagged backfills vs `866,430` organic), `validator_yield_forensics` (`60` vals, `Luganodes -4.50 pp` cap alert, `52` commission changes), `macro_guardrails` (`279,955,005.67 IOTA`/yr rewards, `140,902.44 IOTA`/yr burn, `4,540.8 TPS` 1× breakeven, `33d` EVM shutdown, `91.58%` RW/ID storage growth). |

---

## 4. Independent Quality Gate Results (`@site-auditor`, `#110`)

- **Unit & Schema Tests:** `python -m pytest -v` → **`14 passed in 0.56s`** (`tests/test_new_collectors.py`).
- **Syntax & Invariants:** `node --check` PASS on `web/app.js`, `web/charts.js`, `web/data/snapshot.js`, and all 6 `web/modules/*.js`; **`0` forbidden prefixed IOTA units** across the entire codebase; **`0` secret leaks**; **`0` partial-day UTC leaks** (`2026-12-28` cutoff); byte-identical `data/snapshot.json` == `web/data/snapshot.json`.
- **Full Official Repo Gate (`python tests/verify_web.py`):** **Exit `0` — 100% PASS** across HTTP `1440×900` (EN & DE, 18/18 routes + Wave-7B + Wave-8 + 8 Deep-Dives + Alerts + `/` Quick-Jump), Laptop `1280×800`, Mobile `390×844`, **Wave-9 Mobile Gate G1–G7 (`72/72` across `390×844` & `360×800`, EN & DE)**, and direct `file:///.../web/index.html` (EN & DE), with **`0` console errors and `0` page errors**.
- **Interactive Live-Site E2E Verified (`verify_wave6_live_site.py` + `verify_mobile_chart_fix.py`):** Wave-10 Blue Hero hover/latch/`Organic Zoom`, Mobile single-selector (`6/6` charts `visibleCursorCount === 1`, vertical scroll `0` misfires), Virtue slider `0% ($0) → 15% ($21,684) → 45% ($28,678) → 60% ($54,304)`, Salus 33-parcel filters & dossiers, TuringCerts backfill toggle + 41 companies directory, 49-entity zero-jump inline drawers (`scroll_delta = 0px`), and Desktop hover / Mobile bottom-sheet glossary (`R04-B`).
- **Visually Inspected Live-Site Proofs (`@architect` verified):**
  - [`wave6-live-desktop-overview-hero.png`](file:///C:/Users/zesch/.t3/userdata/providers/antigravity/2280e30a6517763c3129671930f0bc7a8cdad13ce1d79574f8904c980dcf1748/antigravity-acp/brain/e2641d61-544d-4d62-ad42-dd22187aebf2/wave6-live-desktop-overview-hero.png) — Live Desktop Overview Blue Hero Bar & Coupled Live Pie (`Organic` mode)
  - [`wave6-live-desktop-virtue-r03.png`](file:///C:/Users/zesch/.t3/userdata/providers/antigravity/2280e30a6517763c3129671930f0bc7a8cdad13ce1d79574f8904c980dcf1748/antigravity-acp/brain/e2641d61-544d-4d62-ad42-dd22187aebf2/wave6-live-desktop-virtue-r03.png) — Live Desktop Virtue Stress-Test Slider shocked to `-30%`
  - [`wave6-live-desktop-turing-companies-r05.png`](file:///C:/Users/zesch/.t3/userdata/providers/antigravity/2280e30a6517763c3129671930f0bc7a8cdad13ce1d79574f8904c980dcf1748/antigravity-acp/brain/e2641d61-544d-4d62-ad42-dd22187aebf2/wave6-live-desktop-turing-companies-r05.png) — Live Desktop TuringCerts On-Chain Proofs & 41 Verified Companies
  - [`wave6-live-mobile-390-overview.png`](file:///C:/Users/zesch/.t3/userdata/providers/antigravity/2280e30a6517763c3129671930f0bc7a8cdad13ce1d79574f8904c980dcf1748/antigravity-acp/brain/e2641d61-544d-4d62-ad42-dd22187aebf2/wave6-live-mobile-390-overview.png) — Live Mobile `390px` Overview Blue Hero with Zero Overflow
