# IOTA Analyzer — Information Architecture, Flow Options & Plain-Language Pattern

**Role:** Information Architecture (IA) & UX Flow Designer  
**Date:** 2026-12-29  
**Live Data Baseline Audited:** `data/snapshot.json` (`schema 1.5.0`, generated `2026-12-29T01:57:08Z`, complete UTC days through `2026-12-28`, `Epoch 602`, `60` active validators, spot reference `$0.023064`)  
**Frontend Audited (Read-Only):** `web/index.html`, `web/app.js` (`12,819` lines), `web/i18n.js` (`3,740` lines), `web/styles.css`, `docs/design-decisions.md`, `docs/ux-flow-review-2026-12.md`, `docs/mobile-optimization-audit-2026-12.md`  
**Unit Invariant:** All native token amounts strictly in **`IOTA`**.

---

## Plain-Language Key to UX Terms Used in This Document

- **Information Architecture (IA):** How information is grouped, ordered, and linked across screens so a visitor always knows what they are looking at and where to go next.
- **Layer 0 / Layer 1 / Layer 2 (Progressive Disclosure):** Showing only the essential headline signal on first glance (**Layer 0**), revealing the building blocks as you scroll (**Layer 1**), and keeping raw tables, wallet lists, and technical proofs tucked behind intentional clicks (**Layer 2**).
- **Above the Fold:** Everything visible on the very first screen before scrolling (`1440×900` on Desktop, `390×844` on Mobile).
- **Unified Reading Order (DOM Parity):** Serving the exact same top-to-bottom sequence of information on Desktop and Mobile — adapting layout width, never flipping the story order with CSS reordering tricks.
- **Bottom Sheet:** A clean panel that slides up from the bottom edge of a smartphone screen to show a short explanation without leaving the page or covering the chart above it.

---

## 1. Structural Diagnosis: Why Desktop & Mobile Still Feel Disjointed

Even after the Wave-7 editorial refresh and Wave-9 mobile chart engine, inspecting `web/app.js` and `web/styles.css` reveals **five structural IA flaws** that make both Desktop and Mobile feel cluttered and unintuitive:

1. **Four-Fold Repetition on `#overview` (`web/app.js:3315–3597`):** On a single landing page, the same four domains (*Real World*, *Monetary*, *DeFi*, *Exchanges*) are presented **four separate times**:
   - **(1)** Top navigation bar (`5` tabs),
   - **(2)** Hero lens switcher (`5` tabs inside `#hero-lens-bar`),
   - **(3)** Four translucent telemetry cards pinned onto the Monolith sculpture (`#hero-monolith-stage`, each with a sparkline and jump link),
   - **(4)** Three summary cards directly beneath the hero (`#overview-chapter-cards`), followed immediately by **four full Editorial Chapters (`01–04`)** repeating those same metrics and charts again.
2. **Causal Story Is Inverted — Drivers Are Hidden at the Bottom:** A visitor's natural first question is: *"Is activity on IOTA growing, and who is actually driving it?"* Today, the hero chart jumps straight into stacked fee-paying bars without framing the total network picture, its primary CTA button (`web/app.js:2158`) sends the user to the **`Monetary`** tab instead of an activity breakdown, and the actual **Transaction Composition & Attribution Breakdown** (`signalVsNoiseDrawerHtml`, `coverageMeterHtml`, `ecoStackDrawerHtml`) is buried inside a collapsed drawer at the very bottom of Chapter 04 (`#overview-methodology-drawer`, `web/app.js:3589`).
3. **Desktop and Mobile Tell Different Opening Stories:** On Desktop, `#hero-monolith-stage` (artwork + 4 floating cards) sits **above** `#hero-live-chart-dock`. On Mobile (`web/styles.css`), CSS `order: 2` forces `#hero-live-chart-dock` **above** the Monolith stage — a responsive band-aid that breaks parity between devices while still leaving all redundant cards and chapters underneath.
4. **Prose Density & Severe Glossary Deficit:** Across `12,819` lines of `web/app.js`, there are only **`9`** `infoBtnHtml()` triggers (`7` unique explainer keys used), leaving `14+` routes with **zero** inline plain-language explainers. Meanwhile, `web/i18n.js` (EN half) exposes heavy unexplained insider jargon right in headings, KPI labels, and pills: `PTB` (`50` lines), `crank` (`34` lines), `Fisher` (`28`), `ABI` (`27`), `DWR` (`23`), `FHC` (`22`), `OFT` (`20`), `Nakamoto` (`20`), `MTM` (`14`), `sequencer` (`8`), `MCR` (`7`), `CLOB` (`6`), `Cold Rotation` (`3`), `Seed Pending` (`2`).
5. **The Real Story Inside `data/snapshot.json` Is Dramatically Clearer Than the Current UI Shows:** Inspecting the last 8 complete weeks (`2026-11-03` to `2026-12-28`) in `sentio_historical.daily_activity_all` reveals an unmistakable, crystal-clear story that the current UI obscures:
   - **Validator Heartbeat (0 Fee)** stays flat at **`~13.24M TX/week`** (`~1.89M/day`).
   - **Fee-Paying Activity** nearly **tripled in 8 weeks**: **`4.02M → 10.83M TX/week` (`+169.6%`)**, lifting weekly gas burned from **`7,962 IOTA → 21,274 IOTA`**.
   - **Exact Weekly Drivers (already computable client-side today from `entity_attribution.*.daily_series`):** Last week's `+14.5%` paid-TX surge came from **REAL Markets Primary** (`+15.8%`, `9.98M TX/wk`), **TuringCerts** (`+24.2%`, `30,011 TX/wk`), and **Virtue Money** (`11 → 6,155 TX/wk`), while **Jumbo Block** anchored industrial rainwater data like clockwork at **`336 TX/wk` (`48/day`, `100.0%` uptime)**.

---

## 2. Verified Live Data Grounding (`data/snapshot.json`)

Every metric in the 3 IA proposals below is tagged with its exact availability status:

### 2.1 `[AVAILABLE TODAY]` — Zero Pipeline Changes Needed

| Analytical Question | Exact Live Value (`as of 2026-12-28`, `E602`) | Exact Path in `data/snapshot.json` |
| :--- | :--- | :--- |
| **8-Week Paid Activity Trend** | `4.02M → 10.83M TX/wk` (`+169.6%`); `603` complete daily rows (`2025-05-05..2026-12-28`) | `sentio_historical.daily_activity_all[]` (`d, tot, sys, ptb, hft, rwp, fw, defi, spon, gas`) |
| **30D Total vs. Paid vs. Consensus Split** | `94.77M` total = `56.74M` consensus (`59.9%`, `0 IOTA`) + `38.03M` paid (`40.1%`, `75,066 IOTA` burned) | `sentio_historical.activity_windows['30d']` + `coverage_summary.windows['30d']` |
| **3 Paid Activity Buckets (30D)** | **Trading & Price Feeds:** `37.75M TX` (`74,753 IOTA`) · **Real-World Apps:** `151,590 TX` + `3,693` shared fw (`99.03%` gas-free) · **DeFi, Bridges & Transfers:** `122,051 TX` | `sentio_historical.activity_windows['30d']` + `gas_sponsorship.summary_30d` |
| **Per-Entity 180D Daily Series + WoW Delta** | `37` tracked entities (`14` Real World, `5` Frameworks, `4` HFT, `14` DeFi/Bridge); `10/14` RW, `4/4` HFT, `13/14` DeFi have `180d` daily arrays → client JS computes `7D` & `WoW %` directly | `sentio_historical.entity_attribution.<group>[].daily_series` + `tx_30d`, `tx_all`, `gas_burned_30d_iota`, `sponsored_pct_30d` |
| **REAL Markets Orderbook vs. Human Trades** | `37.75M` 30D TX (`35.88M` automated orderbook/price updates + `1.87M` matched trades, `274` human trader wallets); `$338.52M` all-time volume across `13` markets; Dec 17 v7 upgrade (`11.9×` fee yield jump) | `sentio_historical.real_markets_forensics` (`matched_trades_tx`, `pure_crank_oracle_tx`, `human_trader_wallets_30d`, `total_notional_usd_all_time`, `v7_anomaly_summary`) |
| **Supply, Inflation & Staking Yield** | `5.06B IOTA` total (`4.81B` circ., `2.45B` = `48.33%` staked); `+767,000 IOTA/day` minted vs. `3,025 IOTA/day` burned (`0.39%` offset, `5.51%/yr` net inflation); `+5.09%/yr` real staking yield (`10.88%` nominal); `601` completed epochs | `network_and_monetary.supply`, `.deflation_reality_check`, `.deflation_windows`, `.epoch_history_all[]`, `.storage_fund` (`42,834 IOTA` locked, `100%` refundable) |
| **Validators & Decentralization** | `60` active validators, Nakamoto score `7` (voting power) / `6` (stake), `60`-validator history & 30D/90D rising/falling movers | `staking_and_decentralization` + `validator_decentralization_history` |
| **Active Wallets, Builders & Gas Cost** | `49,329` active wallets 30D (`6,631` excl. one-time TuringCerts credential wallets); `935` Move packages deployed; median fee flat at `0.001 IOTA` (`$0.000023`) across 180D | `network_adoption.active_senders`, `.move_deployments`, `.gas_percentiles` |
| **DeFi Value & Risk Signals** | `$2.75M` real DeFi+LST value (`$2.24M` ex-LST vs. `$289K` on DefiLlama = `87.1%` gap); `4` LSTs (`$506K` combined); `VUSD` at `$0.5814`; `Swirl` winding down (`-98.85M IOTA`); `USDT0` bridge & `3,111` `.iota` names (`87.3%` expire Q1 2027) | `defi_and_bridges`, `defi_deep_dive`, `ecosystem_iota_names`, `market_and_derivatives` |
| **Exchanges & Whales** | `1.41B IOTA` (`29.39%` of circulating) across `27` tracked wallets (`2` named active + `1` legacy + `5` clusters); `-19.60M IOTA` 30D netflow (`-3.16M IOTA` 14D); Whale 30D verdict `Balanced` (`-11.04M IOTA`), 90D `Distributing` (`+220.99M IOTA`); `339,349` funded wallets | `exchange_custody`, `sentio_historical.cex_flows`, `sentio_historical.whale_watcher`, `genesis_whales` |
| **Real-World Proof Highlights & Alerts** | `Salus` live v2 mineral warehouse receipts (`3` v2 NFTs, `1` financed `FHC-261219-001`), `Jumbo Block` (`100.0%` uptime, `48/day`), `16` automated alerts, `99.81%` attribution coverage | `salus_trades`, `site_alerts.items[]`, `sentio_historical.coverage_summary` |

### 2.2 Optional `[NEW PIPELINE METRIC]` Candidates (Clearly Flagged)

None of the 3 IA options are blocked on pipeline changes — **all 3 can ship 100% on today's `data/snapshot.json`**. However, four lightweight additions in `pipeline/fetch_snapshot.py` would make Layer 1 and Layer 2 even cleaner:
1. **`[NEW PIPELINE METRIC]` `entity_attribution.<group>[].tx_7d` & `wow_tx_pct`:** Today `tx_7d` is absent and computed client-side from `daily_series[-7:]`; pre-computing it guarantees exact parity for entities without full daily series (e.g., watchlist/sparse projects) and enables instant server-verified "Top Movers This Week."
2. **`[NEW PIPELINE METRIC]` `weekly_driver_summary` (top 3 positive/negative TX deltas + 1-line cause):** Deterministic backend summary explaining *"Why did paid activity move `+14.5%` this week?"* in EN & DE without client heuristics.
3. **`[NEW PIPELINE METRIC]` `real_markets_forensics.organic_notional_30d_usd` (excl. halted wash accounts):** Gives newcomers one clean number for genuine post-v7 daily trading volume alongside total notional volume.
4. **`[NEW PIPELINE METRIC]` `network_and_monetary.daily_total_supply_all[]`:** Today total supply history is back-calculated from `net_issuance_iota`; storing the exact daily `total_supply_iota` makes the Supply vs. Burn trend chart 100% audit-grade.

---

## 3. Three Distinct Information Flow & IA Architecture Options

All three options enforce **five shared non-negotiable rules**:
1. **Identical Desktop & Mobile Logical Flow:** Zero CSS `order` swaps between devices; both viewports follow the exact same Layer 0 → Layer 1 → Layer 2 sequence.
2. **Eliminate Overview Quadruple-Repetition:** Remove the redundant `chapter-cards-3` block and unify hero controls with navigation so every band adds *new* depth instead of repeating the screen above it.
3. **Neutral Economic Framing:** Only zero-fee validator consensus is labeled **System / Consensus Heartbeat (0 Fee)**; fee-paying trading (`REAL Markets`, `Pyth`) is labeled neutrally as **Automated Markets & Price Feeds (Fee-Paying)**.
4. **Zero Broken Legacy Routes:** All `18` existing `#hash` routes and `37` entity/wallet/validator dossiers remain bookmarkable and reachable as Layer 2 views (mapped in Section 3.4).
5. **Dual-Audience Pathing:** A curious newcomer gets a calm 30-second understanding without opening a single drawer; a veteran analyst reaches raw per-protocol charts, `60` validators, `11` genesis whales, and JSON exports in 1–2 clicks.

---

### Option A — The Causal Funnel (*"Big Picture → Building Blocks → Economic Impact → Proof"*)

**Core Mental Model:** Mirrors how an engineer traces a signal chain from output back to its sources — the exact intuitive flow the user described. You enter on **one unmistakable network pulse** (activity over recent weeks), scroll one step down to **decompose that activity into its building blocks** (click any block to see the exact apps/protocols inside it), scroll one more step to see **how usage translates into IOTA supply, staking yield, and capital flows**, and click into Layer 2 only for the specific piece you want to investigate deeply.

**Primary Navigation (4 Calm Top Destinations + Search/Alerts/EN-DE):**
`Pulse (Home)` · `Activity & Apps` *(Real World + Frameworks + Trading + Wallets)* · `Supply & Staking` *(Monetary + Validators)* · `Capital & Markets` *(DeFi + Exchanges + Whales)*

#### Viewport-by-Viewport Blueprint (Identical Order on Desktop `1440×900` & Mobile `390×844`)

```text
DESKTOP (1440×900)                               MOBILE (390×844)
┌──────────────────────────────────────────┐     ┌─────────────────────────┐
│ IOTA ANALYZER · Mainnet E602 · $0.0231   │     │ IOTA ANALYZER  🔍 🔔 EN │
│ Pulse | Activity | Supply | Capital  🔍  │     │ Pulse·Activity·Supply·… │
├──────────────────────────────────────────┤     ├─────────────────────────┤
│ LAYER 0 · ABOVE THE FOLD (~740px)        │     │ LAYER 0 · SCREEN 1      │
│ "IOTA Mainnet Pulse" + 1-line thesis     │     │ "IOTA Mainnet Pulse"    │
│                                          │     │ 1-line live thesis      │
│ ┌──────────────────────────────────────┐ │     │ ┌─────────────────────┐ │
│ │ PRIMARY CHART: Weekly Paid Activity  │ │     │ │ Docked Readout Bar  │ │
│ │ (8W default: 4.02M → 10.83M TX/wk)   │ │     │ │ Weekly Paid Chart   │ │
│ │ [Paid Only] [+ Validator Heartbeat]  │ │     │ │ (4:3, 1:1 11px SVG) │ │
│ │ Time: [8W] [90D] [180D] [ALL]        │ │     │ │ [8W][90D][180D][ALL]│ │
│ └──────────────────────────────────────┘ │     │ └─────────────────────┘ │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐   │     │ [ Paid TX ] [ Yield ] → │ (3-tile
│ │10.83M TX │ │ +5.09%   │ │ 151.6K   │   │     │  10.83M     +5.09%      │  swipe/row)
│ │Paid 7D   │ │Real Yield│ │Real-World│   │     ├─────────────────────────┤
│ └──────────┘ └──────────┘ └──────────┘   │     │ LAYER 1 · BAND 1        │
├──────────────────────────────────────────┤     │ Where do TXs come from? │
│ LAYER 1 · BAND 1: ACTIVITY BUILDING BLOCKS     │ [59.9% Sys | 40.1% Paid]│
│ "Where do transactions come from?"       │     │ ┌─────────────────────┐ │
│ [59.9% Consensus (0 Fee) | 40.1% Paid]   │     │ │ 1. Trading & Feeds ▸│ │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐   │     │ │ 2. Real-World Apps ▸│ │
│ │1.Trading │ │2.Real-   │ │3.DeFi &  │   │     │ │ 3. DeFi & Users    ▸│ │
│ │& Feeds   │ │World Apps│ │Transfers │   │     │ └─────────────────────┘ │
│ │37.75M TX │ │151.6K TX │ │122.1K TX │   │     │  ↳ Tapping opens inline │
│ │[Inspect▾]│ │[Inspect▾]│ │[Inspect▾]│   │     │    Top-5 entities list  │
│ └──────────┘ └──────────┘ └──────────┘   │     ├─────────────────────────┤
│ ↳ Active Block Expands Inline (L1.5):    │     │ LAYER 1 · BAND 2        │
│   Zoomed Trend + Top 5 Drivers (WoW %)   │     │ Supply, Burn & Staking  │
│   + 1-click "Inspect Protocol →" (L2)    │     │ Mint vs Burn visual bar │
├──────────────────────────────────────────┤     │ Staker +5.09% vs -5.51% │
│ LAYER 1 · BAND 2: SUPPLY & STAKING       │     ├─────────────────────────┤
│ "Does activity offset inflation?"        │     │ LAYER 1 · BAND 3        │
│ [Mint +767K vs Burn 3,025 IOTA/day]      │     │ Capital & Custody       │
│ [Staker +5.09% vs Non-Staker -5.51%]     │     │ DeFi $2.75M · CEX -19.6M│
├──────────────────────────────────────────┤     ├─────────────────────────┤
│ LAYER 1 · BAND 3: CAPITAL & SIGNALS      │     │ LAYER 1 · BAND 4        │
│ Left: DeFi ($2.75M) | Right: CEX (-19.6M)│     │ Top 3 Live Alerts +     │
│ Bottom: 3 Live Signals + [Audit Proof ▾] │     │ [Verify Attribution ▾]  │
└──────────────────────────────────────────┘     └─────────────────────────┘
```

#### Exact Metrics by Layer (Option A)

| Layer | Section | Exact Metrics Shown (Grounded in `data/snapshot.json`) | Interaction / Drill-Down |
| :--- | :--- | :--- | :--- |
| **Layer 0** *(First Screen)* | **Mainnet Pulse** | • **Chart:** Weekly Paid Activity (`daily_activity_all` aggregated by week, default last `8` complete weeks: `4.02M → 10.83M TX/wk`, `+169.6%`) + subtle cumulative `IOTA` gas burn line (`7,962 → 21,274 IOTA/wk`); optional 1-click toggle `+ Show Validator Heartbeat (~13.2M/wk, 0 Fee)` (`sys`).<br>• **3 Anchor KPIs:** `10.83M TX` Paid Activity 7D (`+14.5%` WoW) · `+5.09%/yr` Real Staking Yield (`48.3%` staked) · `151,590 TX` Real-World Apps 30D (`10` live projects, `99.0%` fee-free). | Hover/scrub chart points; toggle `8W / 90D / 180D / ALL`; tap any anchor KPI to smooth-scroll straight to its Layer 1 band. |
| **Layer 1** *(Scroll Band 1)* | **Building Blocks: Where Activity Comes From** | • **Proportional Split Strip (30D):** `59.9%` Validator Heartbeat (`56.74M TX`, `0 IOTA`) vs. `40.1%` Paid Activity (`38.03M TX`, `75,066 IOTA`).<br>• **3 Interactive Building-Block Cards:**<br>  1. **Automated Trading & Price Feeds:** `37.75M TX` (30D) · `74,753 IOTA` burned · *REAL Markets, Pyth Lazer*<br>  2. **Real-World & Enterprise Apps:** `151,590 TX` (30D) · `99.0%` gas-free · *TuringCerts, TWIN, Jumbo Block, Salus*<br>  3. **DeFi, Bridges & Everyday Users:** `122,051 TX` (30D) · `6,631` recurring wallets (`49,329` incl. cert recipients) · *LayerZero, Pools, Virtue, LSTs*<br>• **Inline Layer 1.5 Expansion (open by default on Block 2 or whichever user taps):** Dedicated zoomed trend chart for that bucket (solving the scale distortion cleanly!) + **Top 5 Contributors** with `30D TX`, `WoW %` *(client-computed from `daily_series` or `[NEW PIPELINE METRIC]`)*, `IOTA` burned, and 1-line role. | Clicking any of the 3 blocks switches the inline breakdown below it; clicking a contributor opens its Layer 2 dossier (`#project/salus-platform`, `#real-markets`, `#defi/pools-finance`, etc.). |
| **Layer 1** *(Scroll Band 2)* | **Supply, Inflation & Staking** | • **Daily Supply Scale:** `+767,000 IOTA/day` new staking rewards vs. `3,025 IOTA/day` permanently burned (`0.39%` offset · `5.51%/yr` net inflation · `5.06B IOTA` total supply).<br>• **Staker vs. Non-Staker Impact Bar:** Stakers `+5.09%/yr` real growth (`10.88%` nominal) vs. Non-stakers `-5.51%/yr` dilution (`2.45B IOTA` staked across `60` validators, Nakamoto `7`). | Inline button `"Simulate Your Stake ▾"` (quick 1-input preview) or `"Open Supply & Validators →"` (`#monetary`). |
| **Layer 1** *(Scroll Band 3)* | **Capital, Custody & Live Signals** | • **DeFi Capital Tile:** `$2.75M` verified on-chain value (`$2.24M` ex-LST vs. `$289K` on DefiLlama — `87.1%` hidden gap) + concise alert pills (`VUSD $0.58`, `Swirl winding down`).<br>• **Exchange & Whale Tile:** `-19.60M IOTA` 30D exchange netflow (`1.41B IOTA` = `29.4%` tracked on `27` wallets) + 14D stem mini-chart + Whale status (`30D Balanced`).<br>• **Top 3 Live Signals** (`site_alerts.items` top 3) + collapsed **Audit Proof Drawer** (`99.81%` attribution coverage, 4-Layer Architecture, JSON export). | Click into `#defi`, `#exchanges`, `#whales`, or expand Audit Proof Drawer in place. |
| **Layer 2** *(On-Demand Deep Dives)* | **Full Workbenches & 37 Dossiers** | All `18` existing views & `37` dossiers — each refactored to open with **1-line plain verdict + 3 facts + 1 primary chart**, with raw forensic tables, ABI/Move package lists, and simulators inside collapsed Stage-3 drawers. | Breadcrumb back to exact Layer 1 band (`Pulse › Building Blocks › Salus Platform`). |

- **How It Serves Newcomers:** Answers *"What is happening?" → "Who is doing it?" → "What does it mean for the token?"* in strict cause-and-effect sequence with zero jumps required.
- **How It Serves Veterans:** Inline Layer 1.5 block switching gives instant WoW surge attribution across all 3 buckets right on the homepage, while top nav & contributor rows jump directly into `#real-markets`, `#monetary` (`60` validators), `#exchanges`, `#whales`, and any of the `37` dossiers.
- **Pros:** Most natural narrative progression; directly fulfills the user's "activity chart → building blocks → drill deeper" mental model; eliminates all Overview duplication; ~3.0× desktop height (down from 4.9×) and ~5.5× mobile height (down from 7.7–9.9×).
- **Cons:** Visitors who only care about Exchange Flows or Staking Validators must either scroll past Band 1 or use the top nav; retiring or relocating the Monolith artwork off the primary data stage is a visual trade-off to test blindly in Wave 2.

---

### Option B — The Calm Executive Instrument (*"3-KPI Switchboard + 1 Hero Stage + Unified Driver Matrix"*)

**Core Mental Model:** Inspired by the calmest high-signal analytical hubs (`growthepie.xyz`, `ultrasound.money`, `Linear`). Instead of a multi-chapter homepage scroll, **Overview is a compact 2-screen instrument** (`<= 1,700px` Desktop, `<= 2,400px` Mobile). Exactly **three clean KPI tiles** at the top act as a master switchboard controlling **one spacious interactive chart**, followed immediately by **one unified, filterable "What's Driving IOTA Right Now?" ranked driver table** (Top 8 entities across the entire chain) + **3 live alerts**. All deep tools live cleanly inside four focused top-bar workbenches — **zero content duplication between Home and Tabs**.

**Primary Navigation (5 Crisp Workbenches):**
`Overview` · `Real World` · `Monetary` · `DeFi` · `Exchanges & Net` *(same 5 tabs as today, zero relearning for returning users!)*

#### Viewport-by-Viewport Blueprint (Identical Order on Desktop `1440×900` & Mobile `390×844`)

```text
DESKTOP (1440×900)                               MOBILE (390×844)
┌──────────────────────────────────────────┐     ┌─────────────────────────┐
│ IOTA ANALYZER · E602 · $0.0231           │     │ IOTA ANALYZER  🔍 🔔 EN │
│ Overview | Real World | Monetary | DeFi… │     │ Overview·RW·Mon·DeFi·Ex │
├──────────────────────────────────────────┤     ├─────────────────────────┤
│ LAYER 0 · SCREEN 1 (~780px)              │     │ LAYER 0 · SCREEN 1      │
│ 3-KPI SWITCHBOARD (active = 2px Cobalt)  │     │ 3-KPI SWITCHBOARD       │
│ ┌────────────┐ ┌───────────┐ ┌─────────┐ │     │ ┌──────┐┌──────┐┌─────┐ │
│ │● 1.ACTIVITY│ │2.SUPPLY & │ │3.CAPITAL│ │     │ │ACTIV.││SUPPLY││CAP. │ │
│ │ 10.83M TX  │ │ STAKING   │ │& FLOWS  │ │     │ │10.83M││+5.09%││-19.6│ │
│ │ +170% (8W) │ │ +5.09% yr │ │-19.6M 30│ │     │ │+170% ││Real  ││IOTA │ │
│ └────────────┘ └───────────┘ └─────────┘ │     │ └──────┘└──────┘└─────┘ │
│ ┌──────────────────────────────────────┐ │     │ ┌─────────────────────┐ │
│ │ SINGLE HERO CHART STAGE              │ │     │ │ Docked Readout Bar  │ │
│ │ (Switches cleanly with KPI 1 / 2 / 3)│ │     │ │ SINGLE HERO CHART   │ │
│ │ Active: Paid Activity + Burn (8W/90D)│ │     │ │ (4:3, 1:1 11px SVG) │ │
│ │ + 1-line live plain-English takeaway │ │     │ │ 1-line takeaway     │ │
│ │ + "Open Full Workbench →"            │ │     │ │ [8W][30D][90D][ALL] │ │
│ └──────────────────────────────────────┘ │     │ └─────────────────────┘ │
├──────────────────────────────────────────┤     ├─────────────────────────┤
│ LAYER 1 · SCREEN 2 (~820px)              │     │ LAYER 1 · SCREEN 2      │
│ "WHO IS DRIVING ACTIVITY? (30D)"         │     │ "WHO IS DRIVING TX?"    │
│ Filter: [All] [Real World] [Trading] [DeFi]    │ [All][Real World][DeFi] │
│ Scale:  [Paid TX] [IOTA Burned]          │     │ Compact 3-Col Table:    │
│ ┌──────────────────────────────────────┐ │     │ Project | 30D TX | WoW  │
│ │ #1 REAL Markets   37.75M  +15% 74.8K │ │     │ 1. REAL Markets +15% ▸│
│ │ #2 Pyth Lazer†     8.50M   +1% 21.7K │ │     │ 2. TuringCerts  +24% ▸│
│ │ #3 TuringCerts   148.1K   +24%   148 │ │     │ 3. LayerZero     +0% ▸│
│ │ #4 LayerZero V2   25.3K    +0%    26 │ │     │ ... (Top 6 + Show All)│
│ │ †Co-invoked inside REAL Markets TXs  │ │     ├─────────────────────────┤
│ │  (non-exclusive; not additive to 38M)│ │     │ LAYER 1 · SCREEN 3      │
│ └──────────────────────────────────────┘ │     │ 3 Live Alerts           │
│ LIVE WIRE (3 rows) · [99.8% Audit ▾]     │     │ [99.8% Audit Proof ▾]   │
└──────────────────────────────────────────┘     └─────────────────────────┘
```

#### Exact Metrics by Layer (Option B)

| Layer | Section | Exact Metrics Shown (Grounded in `data/snapshot.json`) | Interaction / Drill-Down |
| :--- | :--- | :--- | :--- |
| **Layer 0** *(Screen 1)* | **3-KPI Master Switchboard + Single Chart Stage** | • **Tile 1 — Activity (default active):** `10.83M TX` paid (7D, `+169.6%` vs 8W ago) · sub: `40.1%` paid / `59.9%` consensus (`0 IOTA`). Chart shows **Weekly Paid Activity Stacked by 3 Drivers** + optional toggle `Exclude High-Frequency` (switches smoothly to zoomed Real-World + DeFi scale!).<br>• **Tile 2 — Supply & Staking:** `+5.09%/yr` real staking yield · sub: `48.3%` staked · `3,025 IOTA/day` burned vs `767K` minted. Chart shows **7-Epoch / 90D Burn vs. Issuance + Staker vs. Dilution Bar**.<br>• **Tile 3 — Capital & Flows:** `-19.6M IOTA` 30D exchange netflow · sub: `$2.75M` verified DeFi+LST (`87%` missing on DefiLlama). Chart shows **30D Exchange Netflow Stem Plot** + quick toggle to **Combined DeFi TVL**. | Clicking/tapping any of the 3 tiles swaps the chart and 1-sentence takeaway in place (`0` scroll required!). A single clean button below the chart opens the matching full workbench. |
| **Layer 1** *(Screen 2)* | **Unified Cross-Ecosystem Driver Matrix + Live Wire** | • **Ranked Driver Matrix (Top 8 default, expandable to all `37` entities):** Combines `real_world_projects`, `hft_fee_paying`, and `defi_bridge_infra` into ONE table with category pills (`All`, `Real World`, `Trading & Feeds`, `DeFi & Bridges`) and metric toggle (`Transactions` vs `IOTA Burned`). **Mandatory non-exclusive disclosure (`†`):** Flag `Pyth Lazer` (`8.50M` TX, `21.7K IOTA` gas) explicitly as co-invoked inside `REAL Markets` batch transactions (`non_exclusive: true` in `overview_bucket_breakdown`) so the table never implies `37.75M + 8.50M = 46.25M > 38.03M` total paid TX (and never shows a naive sum row across overlapping contracts). Columns (Desktop): *Entity + Plain 4-Word Role*, *Category Pill*, *30D TX*, *7D Change (`WoW %`)*, *30D Burn (`IOTA`)*, *Sparkline*. Mobile: Compact 3-col (*Entity*, *30D TX*, *WoW %*) + tap-to-expand detail row.<br>• **Compact Live Wire (Top 3 signals)** from `site_alerts.items` + collapsed **Coverage & Audit Drawer** (`99.81%` fee-paying attributed, `99.26%` shared rails). | Filter to `Real World` in 1 tap to instantly compare `TuringCerts` (`148K`), `TWIN` (`1,817`), `Jumbo Block` (`1,441`), `Salus` (`5` live v2 trades); click any row to jump directly to its Layer 2 dossier. |
| **Layer 2** *(4 Tabbed Workbenches + Subpages)* | **Focused Deep-Dive Workbenches** | Each of the 4 specialist tabs (`Real World`, `Monetary`, `DeFi`, `Exchanges & Net`) opens with a strict **2-part opener** (*1-line verdict + 3 KPIs + 1 primary chart*) and moves all heavy calculators, simulators, `60`-validator tables, `11` genesis whale ledgers, and `REAL Markets` raw function tables into collapsed drawers or sub-tabs. | Bookmarkable `#hash` routes; sticky breadcrumb bar (`Overview › DeFi › REAL Markets`). |

- **How It Serves Newcomers:** Radical visual calm — only **3 numbers** and **1 chart** on Screen 1, zero scrolling past walls of prose, and a plain-English category filter (`Real World` vs. `Trading & Feeds`) that prevents HFT volume from confusing them.
- **How It Serves Veterans:** Fastest analytical workflow of all three options! Returning users inspect Activity, Supply, and Exchange Flows in 3 clicks without scrolling, scan all top movers across the entire chain in one sortable table, and jump straight to raw workbenches.
- **Pros:** Shortest, cleanest landing page (`~1.8×` desktop, `~2.8×` mobile); zero duplication with secondary tabs; keeps existing 5-tab top navigation intact; effortless Desktop/Mobile parity.
- **Cons:** Less "editorial storytelling" on scroll — a newcomer who never clicks Tiles 2 and 3 won't see Supply/Inflation or Exchange Flows automatically on the homepage unless they tap the tiles or tabs.

---

### Option C — The Question-Led Modular Story (*"5 Plain-English Questions, Answered Step by Step"*)

**Core Mental Model:** Inspired by **Our World in Data** and **The Economist** visual explainers. Replaces intimidating crypto domain labels (`Monetary`, `Signal vs. Noise`, `Exchanges & Net`, `Attribution`) with the **exact 5 plain-English questions** a curious human asks — pairing every question with a **live dynamic 1-sentence verdict**, **1 clean visual**, and a **1-tap "Go Deeper →" doorway** into the veteran tools. A lightweight sticky **Question Pill Bar** (`Usage · Who · Supply · Capital · Signals`) lets veterans skip straight to any question on both Desktop and Mobile while newcomers glide straight through top to bottom.

**Primary Navigation (Unified Question Spine + Classic Deep-Dive Index):**
Topbar stays ultra-minimal (`Overview` + `Explore All Data ▾` index drawer or 4 plain tabs: `Usage`, `Apps`, `Supply`, `Capital`), while a clean sticky **5-Question Jump Rail** (`Q1 Usage` · `Q2 Who` · `Q3 Supply` · `Q4 Capital` · `Q5 Live`) anchors the Overview scroll journey.

#### Viewport-by-Viewport Blueprint (Identical Order on Desktop `1440×900` & Mobile `390×844`)

```text
DESKTOP (1440×900)                               MOBILE (390×844)
┌──────────────────────────────────────────┐     ┌─────────────────────────┐
│ IOTA ANALYZER · Mainnet E602 · $0.0231   │     │ IOTA ANALYZER  🔍 🔔 EN │
│ Q1 Usage · Q2 Who · Q3 Supply · Q4 Cap · │     │ Usage·Who·Supply·Cap·Now│
├──────────────────────────────────────────┤     ├─────────────────────────┤
│ LAYER 0 · Q1 (ABOVE THE FOLD ~760px)     │     │ LAYER 0 · Q1 (SCREEN 1) │
│ 01 / IS IOTA ACTUALLY BEING USED?        │     │ 01 / IS IOTA BEING USED?│
│ Dynamic Verdict (<=18 words):            │     │ Dynamic Verdict:        │
│ "Paid activity rose +170% in 8 weeks to  │     │ "Paid activity rose     │
│  10.8M TX/wk across trading & 10 RW apps"│     │  +170% in 8 weeks..."   │
│ ┌──────────────────────────────────────┐ │     │ ┌─────────────────────┐ │
│ │ WEEKLY ACTIVITY CHART (8W default)   │ │     │ │ Docked Readout Bar  │ │
│ │ [All Paid] [Excl. High-Frequency]    │ │     │ │ WEEKLY CHART (4:3)  │ │
│ │ [+ Validator Heartbeat]              │ │     │ │ [All Paid][Excl HFT]│ │
│ └──────────────────────────────────────┘ │     │ └─────────────────────┘ │
│ 4 Question Preview Pills (1 number each):│     │ Jump to: Q2 Who (37) ·  │
│ [Who? 37 apps] [Supply? +5.1%] [Cap?…]   │     │ Q3 Supply (+5.1%) →     │
├──────────────────────────────────────────┤     ├─────────────────────────┤
│ LAYER 1 · Q2: WHO DRIVES THE ACTIVITY?   │     │ LAYER 1 · Q2: WHO?      │
│ 2-Tab Scale Switch:                      │     │ [Full Network] [Excl HFT]│
│ [Full Network (99.3% Trading/Feeds)] vs  │     │ Stacked Driver Chart +  │
│ [Real-World & Everyday Users (277K TX)]  │     │ Top 4 Story Cards:      │
│ + 4 Spotlight Cards (REAL, TuringCerts,  │     │ • REAL Markets ($339M)  │
│   Jumbo Block 100%, Salus Minerals)      │     │ • TuringCerts (148K TX) │
├──────────────────────────────────────────┤     │ • Jumbo Block (100% up) │
│ LAYER 1 · Q3: INFLATION & STAKING?       │     │ • Salus (Live Minerals) │
│ Verdict: "Staking beats inflation by     │     ├─────────────────────────┤
│  +5.09%/yr; gas burn covers 0.39%."      │     │ LAYER 1 · Q3: SUPPLY?   │
│ Left: Staker vs Non-Staker visual        │     │ Verdict + Yield Visual  │
│ Right: Mint vs Burn scale + [Calculator▾]│     │ [Try Staking Calc ▾]    │
├──────────────────────────────────────────┤     ├─────────────────────────┤
│ LAYER 1 · Q4: WHERE IS CAPITAL MOVING?   │     │ LAYER 1 · Q4: CAPITAL?  │
│ Verdict: "-19.6M IOTA left exchanges     │     │ Verdict + CEX Stem Chart│
│  (30D); $2.75M sits in DeFi & LSTs."     │     │ + DeFi Gap Bar ($2.75M) │
├──────────────────────────────────────────┤     ├─────────────────────────┤
│ LAYER 1 · Q5: WHAT CHANGED & PROOF?      │     │ LAYER 1 · Q5: LIVE NOW? │
│ 4 Plain-English Events + [Audit Drawer▾] │     │ 4 Events + [Audit ▾]    │
└──────────────────────────────────────────┘     └─────────────────────────┘
```

#### Exact Metrics by Layer (Option C)

| Layer | Question Chapter | Exact Live Verdict & Metrics (from `data/snapshot.json`) | On-Demand Drill-Down (Layer 2) |
| :--- | :--- | :--- | :--- |
| **Layer 0** *(Screen 1)* | **Q1 — Is IOTA actually being used right now?** | **Dynamic Verdict:** *"Yes — paid activity grew `+170%` in 8 weeks to `10.83M TX/week`, led by automated trading alongside `10` active real-world apps."*<br>• **1 Primary Chart:** 8-week paid TX bars + `IOTA` gas burned (`21,274 IOTA/wk`), with clean inline mode switch **`All Paid`** vs. **`Excluding High-Frequency`** (instantly reveals Real-World + DeFi trajectory without dual-axis jargon!).<br>• **3 Inline Fact Chips:** `10.83M` Paid TX (7D) · `49,329` Active Wallets 30D (`6,631` recurring) · `$0.000023` Median Fee (`0.001 IOTA`). | Clicking `Excluding High-Frequency` smoothly transitions the same chart; tapping any Q2–Q5 jump pill scrolls straight there. |
| **Layer 1** *(Band 1)* | **Q2 — Who is generating these transactions?** | **Dynamic Verdict:** *"Automated markets (`REAL Markets`, `Pyth`) drive `99.3%` of paid TX and gas burn, while `10` live enterprise apps run `99%` gas-free for users."*<br>• **Interactive 3-Part Breakdown Bar** (`59.9%` Consensus Heartbeat · `39.8%` Automated Trading/Feeds · `0.3%` Real-World & DeFi) + **4 Curated Spotlight Cards** (*REAL Markets* `$338.5M` all-time vol / `274` traders · *TuringCerts* `148.1K` credentials · *Jumbo Block* `100%` uptime `48/day` · *Salus* `3` live v2 mineral trades). | Tap any Spotlight Card → full dossier (`#real-markets`, `#project/salus-platform`, `#project/jumbo-block`); tap `"Browse All 37 Tracked Projects →"` (`#realworld`). |
| **Layer 1** *(Band 2)* | **Q3 — Is IOTA inflationary — and what does staking earn?** | **Dynamic Verdict:** *"Supply grows `+5.51%/yr` (`+767K` minted vs. `3,025 IOTA` burned/day), so stakers gain `+5.09%/yr` real share while non-stakers dilute."*<br>• **Paired Visuals:** Staker (`+5.09%`) vs. Non-Staker (`-5.51%`) horizontal bar + Daily Issuance vs. Burn visual (`0.39%` offset).<br>• **Collapsed Inline Tool:** `[ Try 1-Click Staking Calculator ▾ ]`. | Expand calculator inline, or click `"Open Validators (60) & Deflation Simulator →"` (`#monetary`). |
| **Layer 1** *(Band 3)* | **Q4 — Are holders moving IOTA to exchanges or DeFi?** | **Dynamic Verdict:** *"`19.6M` more `IOTA` left tracked exchanges than entered over 30 days, while `$2.75M` sits across DeFi & Liquid Staking (`87%` invisible on DefiLlama)."*<br>• **Visual:** 30D Exchange Netflow Stem Plot (`1.41B IOTA` = `29.4%` tracked) + clean **DefiLlama (`$289K`) vs. On-Chain Audit (`$2.75M`)** horizontal comparison bar + `VUSD $0.58` / `Swirl sunset` risk tags. | Click `"Explore Exchange Wallets & Whales →"` (`#exchanges`, `#whales`) or `"Explore DeFi, Bridge & LSTs →"` (`#defi`). |
| **Layer 1** *(Band 4)* | **Q5 — What changed this week — and can I verify it?** | • **Top 4 Plain-English Alerts** (`site_alerts.items`, rewritten jargon-free) + **1-Line Trust Bar** (`99.81%` of paid TX matched to named contracts · `0` hidden fees · `100%` verifiable on-chain).<br>• **Collapsed Proof Drawer:** Attribution Coverage Meter, 4-Layer Architecture, Unlabeled Contracts Radar, Raw JSON Export. | Click any alert → relevant deep dive; open Audit Drawer for technical methodology. |
| **Layer 2** *(On-Demand Deep Dives)* | **Full Subpages & Project Stories** | Same unified Layer 2 specification: every deep dive opens with its own plain question + 1-sentence verdict + primary proof chart, keeping raw tables and Move ABI proofs collapsed below. | Full `#hash` deep-link parity across all `18` views. |

- **How It Serves Newcomers:** Highest newcomer comprehension of all three options — literally zero guesswork required to understand what any section is about, because every section title is a question they already have in their head, answered in one sentence before the chart.
- **How It Serves Veterans:** The sticky `Q1–Q5` jump rail + `Explore All Data` directory + `Q5` Audit Drawer preserve 1-click speed to every deep dive, while the `All Paid` / `Excl. High-Frequency` switch solves the #1 analytical friction point on IOTA.
- **Pros:** Best dual-audience bridge; eliminates opaque labels ("Monetary", "Signal vs. Noise"); dynamic verdict headlines make weekly changes immediately legible; identical top-to-bottom rhythm on Desktop and Mobile.
- **Cons:** Longer Overview than Option B (`~3.8×` desktop, `~6.0×` mobile), so it requires strict copy discipline (Section 4.1) to prevent turning into an essay; slightly more prose per chapter than Option B's ultra-spartan instrument feel.

---

### 3.4 Side-by-Side Comparison & Complete 18-Route Preservation Map

| Evaluation Dimension | Option A: Causal Funnel | Option B: Calm Executive Instrument | Option C: Question-Led Modular Story |
| :--- | :--- | :--- | :--- |
| **Landing Height (Desktop / Mobile)** | `~3.0×` / `~5.5×` screens | **`~1.8×` / `~2.8×` screens** *(shortest)* | `~3.8×` / `~6.0×` screens |
| **Above-the-Fold Complexity (Layer 0)** | 1 Chart + 3 Anchor KPIs | **3 Switchboard KPIs + 1 Chart** | 1 Verdict + 1 Chart + 3 Chips |
| **Best Audience Fit** | **Balanced** (Newcomer flow + Analyst drill-in) | **Experienced Analyst / Returning User** | **Curious Newcomer + Editorial Reader** |
| **How It Solves HFT vs. Real-World Scale** | Clickable 3 Building Blocks expand a zoomed bucket chart inline | Filterable Driver Matrix (`All` / `Real World`) + Chart toggle | Explicit `[All Paid] / [Excl. High-Frequency]` switch on Q1 & Q2 |
| **Desktop ↔ Mobile Flow Parity** | **100% Identical** (no CSS `order` flip) | **100% Identical** (no CSS `order` flip) | **100% Identical** (no CSS `order` flip) |
| **Duplication Between Home & Tabs** | Very Low (Bands preview; tabs hold workbenches) | **Zero** (Home = pulse + matrix; tabs = tools) | Low (Chapters = verdicts; tabs = deep dives) |
| **Fits Monolith Artwork Best?** | Optional masthead strip (test blindly) | Pure data canvas (artwork on dossiers only) | Optional subtle editorial cover header |
| **Pipeline Changes Required** | **0 required** (`2` optional WoW helpers) | **0 required** (`1` optional WoW helper) | **0 required** (`2` optional verdict helpers) |

**Preservation of All 18 Legacy `#hash` Routes & 37 Dossiers (Identical Across Options A, B, C):**
Every existing URL stays 100% functional as a Layer 2 destination:
- **Activity & Real-World Deep Dives:** `#realworld`, `#project/salus-platform`, `#project/jumbo-block`, `#project/iota-trade-finance`, `#project/twin-immutable-proof` (plus all 33 other entity dossiers), `#network/wallets-builders`, `#network/gasless-ux`, `#ecosystem/iota-names`.
- **Trading & DeFi Deep Dives:** `#defi`, `#real-markets`, `#bridge/usdt0`, `#defi/vusd-peg`, `#defi/pools-finance`, `#defi/lst-staking`.
- **Monetary & Security Deep Dives:** `#monetary`, plus all `60` `#validator/<addr>` dossiers.
- **Capital & Custody Deep Dives:** `#exchanges`, `#whales`, plus all `11` `#wallet/<id>` genesis dossiers.

---

## 4. Minimal Copy & On-Demand Plain-Language Glossary Pattern

### 4.1 Hard Word-Count Budgets (Before vs. After)

Today (post-Wave-9 live measurements verified in [`01-site-and-jargon-audit.md`](./01-site-and-jargon-audit.md)), `#overview` renders **274 words** in the Hero alone (**978 words** across Overview total), `#monetary` renders **1,950 words**, `#realworld` renders **1,302 words**, and `#real-markets` renders **924 words** (already reduced from the pre-Wave-7 peak, yet still `225–486` words per chart). Enforcing strict hard budgets cuts visible prose by another **55–70%** without losing a single verified fact (technical explanations move into on-demand tooltips and Layer 2 audit drawers):

| UI Surface | Current Live Average | New Hard Budget (EN / DE) | Structural Rule |
| :--- | :---: | :---: | :--- |
| **Page Title (H1)** | `8–14` words | **`<= 7` words** | Plain question or crisp title; zero colons or subtitles stuffed into H1. |
| **Page / Layer 0 Subtitle (Thesis)** | `24–45` words | **`<= 18` words** *(1 sentence)* | Answers "what does this screen tell me?" — zero acronyms without a glossary trigger. |
| **KPI Tile** | `12–22` words (kicker + value + 2 sub-lines) | **`<= 6` words** *(2–3 word label + 1 value + 3-word sub)* | Never put formulas or methodology notes inside a KPI sub-line. |
| **Chart Takeaway Headline** | `20–35` words + separate `How to read` block | **`<= 15` words** *(1 line above chart)* | State the takeaway (*"Paid TX rose +170% in 8 weeks"*), not the axis title. |
| **Section / Band Intro Prose** | `35–65` words (`2–4` sentences) | **`<= 22` words** *(max 1 sentence; `0` if chart takeaway suffices)* | If a headline + visual already explains the band, delete the intro paragraph completely. |
| **Entity / Project Card Summary** | `25–55` words (incl. hex addresses & query notes) | **`<= 10` words** *(plain-English role only)* | E.g., *"Tokenized warehouse receipts for critical minerals"*. Zero `0x...` hex or script names. |
| **Live Alert Item** | `28–45` words (title + jargon takeaway) | **`<= 18` words** *(8-word title + 10-word fact)* | Plain language first; link straight to proof. |
| **On-Demand Glossary Tooltip / Sheet** | `35–60` words *(only 9 exist today)* | **`18–26` words** *(1 crisp sentence + optional 1-line example)* | Self-contained plain English; never defines one acronym using another unexplained acronym. |
| **Technical Methodology / ABI / Audit Notes** | Visible inline at top of page (`80–250` words) | **`0` words visible by default** | Strictly inside collapsed Layer 2 / Stage 3 `[ Audit & Methodology ▾ ]` drawer. |

---

### 4.2 Before / After Plain-English Terminology Guide (Top 16 Jargon Offenders)

Every item below was verified in `web/i18n.js` and `web/app.js` with live occurrence counts. Surface labels are provided in **EN** and **DE** so translation parity stays 100% locked.

| # | Current UI Jargon *(EN lines in `i18n.js`)* | Plain-English Surface Label *(EN / DE)* | Exact 1-Sentence Rollover / Tap Explanation *(EN)* | UX Action |
| :- | :--- | :--- | :--- | :--- |
| **1** | **`Cranks` / `Pure Crank & Oracle TX`** (`34` lines — `#real-markets`, `#realworld`) | **Orderbook Updates** / *Orderbuch-Updates* | Automated background transactions that refresh live market prices and order books on REAL Markets — they pay real `IOTA` gas fees, even though no human clicked "trade." | **Replace on surface** + Glossary pill *(mention `"cranks"` only in muted mono inside sheet)* |
| **2** | **`PTB` / `Fee-Paying PTBs`** (`50` lines — `#overview`, `#realworld`, `#real-markets`) | **Paid Transactions** / *Bezahlte Transaktionen* | Normal user, app, or trading transactions that pay a small `IOTA` network fee — unlike free background messages between validators. | **Replace on surface** + Glossary pill *(note `PTB = Programmable Transaction Block` in sheet)* |
| **3** | **`ConsensusCommitPrologue` / `Protocol Noise (0 Fee)`** (`12` lines — `#overview`, `#realworld`) | **Validator Heartbeat (0 Fee)** / *Validator-Takt (0 Gebühr)* | Automatic zero-fee sync messages that IOTA's 60 validators exchange every second to agree on network state — they are excluded from economic activity counts. | **Replace on surface** + Glossary pill |
| **4** | **`Real Yield (Fisher Exact)`** (`28` lines — `#overview`, `#monetary`) | **Real Staking Yield** / *Reale Staking-Rendite* | Your true annual growth in `IOTA` share after subtracting new token inflation (`10.88%` rewards adjusted for `5.51%` inflation = `+5.09%` real gain). | **Replace on surface** + Glossary pill *(put exact Fisher formula inside sheet)* |
| **5** | **`Storage Fund`** (`17` lines — `#overview`, `#monetary`) | **Refundable Storage Deposit** / *Erstattbares Speicher-Pfand* | A small `IOTA` deposit locked when data is saved on-chain and refunded 100% when deleted — tracked separately so it is never confused with permanently burned fees. | **Keep + Glossary pill** (clearer label) |
| **6** | **`Shared Rails` / `Shared-Rail Attributed`** (`20` lines — `#overview`, `#realworld`, dossiers) | **Shared IOTA Modules** / *Gemeinsame IOTA-Module* | Ready-made IOTA Foundation building blocks (such as Notarization and Identity) used by multiple enterprises at once, separated per project via verified sponsor wallets. | **Replace on surface** + Glossary pill |
| **7** | **`Gas Sponsorship` / `Gas Station`** (`26` lines — `#overview`, `#realworld`, `#network/gasless-ux`) | **Fee-Free for Users (Sponsored)** / *Gebührenfrei für Nutzer* | The app or enterprise pays the tiny `~0.001 IOTA` fee in the background so end users never need to buy or hold crypto tokens. | **Replace on surface** + Glossary pill |
| **8** | **`Attribution Coverage` & `Drift Alert`** (`21` lines — `#overview`, `#realworld`) | **Identified Activity** / *Zugeordnete Aktivität* | The share of paid transactions (`99.81%`) matched to known apps or protocols; an alert fires automatically if an unknown contract exceeds `5%` of weekly activity. | **Replace on surface** + Glossary pill |
| **9** | **`Adjusted Chain TVL` vs. `Direct-RPC Unindexed Vaults`** (`15` lines — `#defi`, `#overview`) | **Verified On-Chain Value** / *Geprüftes On-Chain-Kapital* | Total dollar value locked in IOTA DeFi and staking apps read directly from the blockchain (`$2.75M`), including REAL Markets vaults missed by third-party trackers like DefiLlama (`$289K`). | **Replace on surface** + Glossary pill |
| **10** | **`MTM TVL` vs. `Par TVL`** (`14` lines — `#defi/pools-finance`) | **Market Value** vs. **Face Value** / *Marktwert vs. Nennwert* | Market Value prices stablecoins at what they actually trade for today (`VUSD` at `$0.58`), whereas Face Value assumes every stablecoin is still worth `$1.00`. | **Replace on surface** + Glossary pill |
| **11** | **`VUSD Depeg` / `MCR` / `CDP`** (`31` lines combined — `#defi`, `#defi/vusd-peg`) | **Below $1 Target** · **Min. Safety Ratio** / *Unter $1-Ziel · Sicherheitsquote* | VUSD is meant to track `$1.00` but currently trades near `$0.58`; the Minimum Safety Ratio (`MCR`) is the collateral cushion a borrower's vault must keep to avoid liquidation. | **Replace on surface** + Glossary pill |
| **12** | **`Off-Chain CLOB + Sequencer Settlement`** (`14` lines — `#real-markets`) | **Fast Orderbook + On-Chain Settlement** / *Orderbuch + On-Chain-Abwicklung* | REAL Markets matches buy and sell orders off-chain for speed, then submits batches of completed trades and price updates onto IOTA Mainnet through automated relay wallets. | **Replace on surface** + Move details to Layer 2 drawer |
| **13** | **`LayerZero OFT (EID 30101)`** (`20` lines — `#defi`, `#bridge/usdt0`) | **Ethereum ↔ IOTA Token Bridge** / *Ethereum ↔ IOTA Brücke* | The cross-chain bridge moving `USDT0` stablecoins between Ethereum and IOTA without needing a middleman exchange. | **Replace on surface** + Glossary pill *(put `EID 30101` in Layer 2 audit drawer)* |
| **14** | **`Nakamoto Coefficient (BFT Threshold)`** (`20` lines — footer, `#monetary`) | **Decentralization Score (`7`)** / *Dezentralisierungs-Wert (`7`)* | The minimum number of independent validators (`7` out of `60`) needed to halt consensus (`>33.3%` voting power) — higher means harder for any small group to disrupt the network. | **Keep + Plain label & Glossary pill** |
| **15** | **`Cold Rotation` & `Seed Pending`** (`5` lines — `#exchanges`) | **Internal Wallet Move** & **Not Yet Tracked** / *Interne Umbuchung · Noch nicht erfasst* | Internal moves shift funds between an exchange's own storage wallets (not real buying or selling), while "Not Yet Tracked" marks exchanges whose verified IOTA addresses are not confirmed yet. | **Replace on surface** + Glossary pill |
| **16** | **`DWR` / `FHC` / `ABI-verified` / `Move Package`** (`72` lines combined — Salus & Jumbo Block dossiers) | **Digital Warehouse Receipt** · **Financing Certificate** / *Digitaler Lagerschein · Finanzierungsnachweis* | On Salus, a digital warehouse receipt (`DWR`) proves real mineral inventory in storage, and a financing certificate (`FHC`) proves a lender funded that shipment on-chain. | **Replace on surface**; move `ABI` / `Move Package` / Python script names **100% into Layer 2 Audit Drawer** |

---

### 4.3 Unified Desktop Hover + Mobile Tap Glossary UX Specification

Today's site splits help across `#svg-tooltip` (desktop hover only, `0` mobile trigger) and `#info-popover` (tiny `22×16px` `ⓘ` button in only `9` places). Replace both prose-explainer surfaces with **one unified Glossary Engine** (keeping `#svg-tooltip` strictly for desktop chart hover readouts):

#### 1. Visual Trigger Pattern (Minimal Swiss Editorial Restraint)
- **Inline Term Trigger (`.term-tip`):** Semantic `<button type="button" class="term-tip" data-term="cranks">` styled as normal body/label text with a calm **`1px dotted #1E40AF`** underline (`text-underline-offset: 3px`) and subtle hover ink shift to `#1E40AF`. **Zero circular `(?)` icon spam inside sentences.**
- **Metric / Header Help Trigger (`.help-pill`):** Compact monochrome `?` indicator placed *only* next to KPI or section titles where underlining the whole label feels noisy. Visually `16×16px` crisp square (`0px` radius, `1px solid #D4D4D8`), but wrapped in an invisible `36×36px` hit-padding target on touch devices (`min-width: 36px; min-height: 36px` via negative margin) so fingers never miss.
- **Density Rule:** Maximum **2–3 glossary triggers per viewport band** — never underline the same term twice on the same screen.

#### 2. Desktop Behavior (`@media (hover: hover) and (pointer: fine)` & `vw > 640px`)
- **Rollover Open:** Hovering (after a calm **`160ms` intent delay** so casual mouse sweeps never cause flicker) or pressing `Tab` focus opens a floating Swiss **Definition Card** (`#glossary-surface`):
  - Max width `320px`, `#FFFFFF` fill, `1px solid #111111` hairline border, `2px solid #1E40AF` top accent rule, `0px` corner radius.
  - Auto-positions below or above the trigger (`viewport clamp >= 12px` all sides).
  - **Pointer Grace Bridge (`150ms` close delay):** Moving the cursor from the underlined term into the card keeps it open so the user can click an optional `"Explore Deep Dive →"` link inside the card.
  - Clicking the term pins the card open; `Esc` or outside click closes it immediately.

#### 3. Mobile Behavior (`@media (hover: none), (pointer: coarse)` or `vw <= 640px`)
- **Clean-Tap Bottom Sheet:** Tapping any `.term-tip` or `.help-pill` slides open `#glossary-surface` docked to the bottom edge of the screen:
  - `position: fixed; left: 0; right: 0; bottom: 0; z-index: 160; max-height: 46dvh; overflow-y: auto;`
  - Backed by a light dismissible scrim (`rgba(0,0,0,0.22)` — tapping anywhere above the sheet closes it immediately).
  - **Anatomy (max 4 elements):**
    1. **Header Row:** Plain-English Title (`IBM Plex Sans 600, 15px`) + Technical/Insider Alias in muted mono (`e.g., REAL MARKETS · "CRANKS"`) + `44×44px` `×` close button.
    2. **1-Sentence Explanation:** `14.5px IBM Plex Sans`, line-height `1.5`, max `26` words.
    3. **Live Context Line (optional, dynamic from `snapshot.json`):** e.g., *"Last 30 days: 35.88M orderbook updates vs. 1.87M matched trades."*
    4. **Optional Deep-Dive Action:** Single clean `44px` link button (e.g., `Open REAL Markets Forensics →`) that closes the sheet and navigates to Layer 2.

#### 4. Guaranteed Zero Conflict With Chart Touch Scrubbing (`bindChartScrub()`)
Mobile charts in `web/app.js:1145–1200` rely on `touch-action: pan-y` + `pointerdown` / horizontal `pointermove` on `svg.chart-svg`. Four concrete interaction rules prevent any overlap or accidental misfire:
1. **Strict Spatial Exclusion Zone:** `.term-tip` and `.help-pill` elements are **strictly forbidden inside `<svg class="chart-svg">`** or overlaid on top of chart plot areas. They live exclusively in HTML headers, chart takeaways, KPI titles, and HTML legend chips *above or below* the SVG canvas.
2. **Scroll-Safe Tap Discrimination:** On touch pointers, `.term-tip` records `(startX, startY)` on `pointerdown` and opens the Bottom Sheet **only on `pointerup` when `|dx| < 8px && |dy| < 8px`**. Swiping vertically over a dotted-underlined word scrolls the page naturally without ever popping open a sheet.
3. **Mutual Exclusion With Chart Scrub:** When `bindChartScrub()` detects `pointerdown` inside `svg.chart-svg`, it immediately calls `closeGlossarySurface()` before starting a scrub. Conversely, opening the Glossary Bottom Sheet clears any active chart scrub handle so the docked `.chart-readout-bar` never fights with the sheet.
4. **Single-Overlay Invariant:** Opening `#glossary-surface` automatically closes `#salus-alert-popover` and `#quick-search-modal`, and pressing browser Back (`hashchange`) or switching tabs dismisses the sheet cleanly.

---

## 5. Summary Recommendation for `@architect` Synthesis

- **Recommended Primary Architecture to Prototype First:** **Option A (The Causal Funnel)** — it maps 1-to-1 to the user's exact intuition (*recent activity chart → clickable building blocks → supply/staking & capital consequence → Layer 2 proof*), serves newcomers and veterans equally well on a unified Desktop/Mobile scroll spine, and requires **0 pipeline changes** to launch.
- **Best High-Contrast A/B Challengers for Wave-2 Design Preference Arena:**
  - Test **Option A (Causal Funnel)** vs. **Option B (Calm 3-KPI Switchboard Instrument)** vs. **Option C (Question-Led Q1–Q5 Story)** directly on equalized live `data/snapshot.json` numbers across BOTH `1440×900` Desktop and `390×844` Mobile frames.
  - Pair every option with the **Section 4.1 Word-Count Budgets**, **Section 4.2 Plain-English Terminology Rewrites** (eliminating `"cranks"`, `"PTB"`, `"ABI"`, `"DWR"`, `"FHC"`, `"MTM"`, `"MCR"`, `"OFT"` from surface labels), and the **Section 4.3 Unified Hover / Tap Bottom-Sheet Glossary**.
