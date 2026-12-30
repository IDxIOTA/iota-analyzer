# IOTA Analyzer — Master UX, Information Flow & Visual Rethink Synthesis

**Date:** 2026-12-29  
**Role:** Lead Architect, Red-Team Challenger & Synthesizer (`architect`)  
**Live Data Baseline (Verified):** `data/snapshot.json` (`schema 1.5.0`, generated `2026-12-29T01:57:08Z`, complete 24h UTC days through `2026-12-28`, `Epoch 602`, `60` active validators, spot `$0.023064`)  
**Scope:** Strictly read-only architectural synthesis across production code (`web/`), live mainnet data (`data/`), all 7 prior design arenas (`docs/prototypes/`), and 4 reconciled specialist audits. **Zero production files were edited.**  
**Unit & Taxonomy Invariants:** Every native token figure is written strictly in **`IOTA`**; only zero-fee validator consensus messages are classified as *Validator Heartbeat / Consensus Noise (0 Fee)*, while fee-paying trading/price-feed protocols (`REAL Markets`, `Pyth`) remain neutrally framed as **`[ HFT · FEE-PAYING ]`** (*Automated Trading & Price Feeds*).

---

## Companion Reports & Key Visual Evidence

| Deliverable | Owner | Scope |
| :--- | :--- | :--- |
| [`01-site-and-jargon-audit.md`](./01-site-and-jargon-audit.md) | `site-auditor` | Live `1440×900` & `390×844` walkthrough of 16 routes, 19-key `data/snapshot.json` inventory, 42-term jargon table (`file:line`), Playwright reproduction of mobile double-selector bug + 3 companion chart bugs. |
| [`02-industry-benchmark.md`](./02-industry-benchmark.md) | `benchmark-researcher` | Concrete UX patterns from top Dune L1/L2 dashboards, 7 standalone crypto leaders (`growthepie`, `ultrasound.money`, `L2BEAT`, `Artemis`, `Token Terminal`, `DefiLlama`, `SuiVision`), and non-crypto references (`OWID`, `FT`, `The Economist`, `Stripe`, `Linear`, `Apple Stocks`). |
| [`03-information-flow-proposals.md`](./03-information-flow-proposals.md) | `ux-flow-designer` | 3 distinct Desktop+Mobile IA architectures, verified live data grounding + 4 optional `[NEW PIPELINE METRIC]` candidates, hard word-count budgets, 16 EN/DE plain-language rewrites, and Desktop hover / Mobile bottom-sheet glossary spec. |
| [`04-visual-critique-and-arena-plan.md`](./04-visual-critique-and-arena-plan.md) | `visual-critic` | Quantitative CSS/border/typography audit (`9,251` lines), honest Swiss Editorial verdict, retrospective of all 7 prior arenas, 3 blind visual directions, Flow MCP readiness, and 5-round Wave-2 Blind Arena blueprint. |

**Plain-Language Key to UX Terms Used Below:**
- **Above the Fold:** Everything visible on the very first screen before scrolling (`1440×900` Desktop, `390×844` Mobile).
- **Progressive Disclosure (Layers 0 → 1 → 2):** Showing only the calm headline picture at entry (**Layer 0**), revealing the building blocks as you scroll (**Layer 1**), and keeping full tables, wallet registers, and technical verification tucked behind deliberate clicks (**Layer 2**).
- **Information Architecture (IA):** How screens, sections, and navigation paths are structured so visitors always know where they are and what comes next.
- **Toggletip / Bottom Sheet:** An inline plain-language definition triggered by hovering on Desktop (small floating card) or tapping on Mobile (a clean panel rising from the bottom thumb zone without covering charts above).

---

## 1. Executive Diagnosis: Top 5 Root Causes Behind Current Flow Friction

The data foundation of IOTA Analyzer is unusually strong — far more transparent and verifiable than almost any public L1 dashboard. Wave 9 also eliminated horizontal page overflow (`overflowX = 0px`) and restored readable `11px` mobile chart text. Yet across both Desktop and Mobile, the experience still feels cluttered, repetitive, and insider-heavy for **five concrete, verified root causes**:

### Root Cause 1 — Additive "Frankenstein Hero" & Triple/Double Repetition Across Tabs
Each prior design wave won its own blind round in isolation and was then **stacked onto the existing page without pruning what came before**:
- **Overview (`#overview`) repeats the exact same 4 domains 3–4 times (`web/app.js:3315–3572`):** Top nav bar (`5` tabs) → Hero `5`-lens bar + `4` telemetry cards pinned onto the Monolith + `90D` chart dock (all crammed into one `981px`-tall box on Desktop, `audit-desktop-overview-top.png`) → **`3` Chapter Summary Cards** immediately below (`#overview-chapter-cards`, `app.js:3429–3455`) repeating the same numbers → **Editorial Chapters 01–03** (`app.js:3458–3572`) repeating them a third time.
- **Every secondary tab self-duplicates immediately under its opener:** Adding Wave-7 `renderSplitOpener()` above legacy sections caused **`#monetary`** to render **two identical Fisher Real Yield horizontal bar charts + the Fisher formula inside the same desktop viewport** (`audit-desktop-monetary-top.png`); **`#defi`** renders the identical 4-bar TVL reconciliation twice `40px` apart; and **`#realworld`** repeats `522,249` and `476,422` `80px` apart.

### Root Cause 2 — Inverted Causal Story & Scale-Crushed Entry Chart (While Entry Gems Stay Buried)
A visitor naturally asks: *"Is IOTA actually growing, and where do the transactions come from?"* Today the flow answers that backwards:
- **Scale-crushed hero default:** The opening `90D` chart renders `66.21M` brown `[ HFT · FEE-PAYING ]` bars (`REAL Markets` + `Pyth Lazer`) towering up to `1.6M/day`, flattening `Real World` (`522K`) and `DeFi & Native` (`412K`) into an unreadable `1px` green line along the floor (`audit-desktop-overview-top.png`).
- **Buried driver attribution:** The actual transaction-composition breakdown (`signalVsNoiseDrawerHtml`), coverage meter (`99.81%`), and 4-layer stack are buried inside a collapsed drawer at `y ≈ 3,350px` Desktop / `6,000px` Mobile (`#overview-methodology-drawer`, `web/app.js:3589`). Even the hero's primary CTA button (`web/app.js:2158`) sends users to `Monetary & Burn` instead of explaining activity sources.
- **Misplaced high-value newcomer gems already in `data/snapshot.json`:** Organic active wallets (`284/day` DAU, `6,343/mo` MAU excluding one-time certificate drops, `network_adoption.active_senders`), typical fee (`~0.001 IOTA` organic median, `98.6%` success rate), and the ultra-clear `$36.30/month` total enterprise gasless subsidy (`150,127` real-world TXs, `gas_sponsorship`) are hidden 2 clicks deep inside secondary tabs parked illogically under **`Exchanges & Net`** (`#network/wallets-builders`, `#network/gasless-ux`, `#ecosystem/iota-names`).

### Root Cause 3 — Side-by-Side Data Contradictions & Broken Desktop↔Mobile Parity
- **Visible numeric contradictions with zero inline explanation:** Overview Hero shows **`$2.75M Gross TVL`**, while `200px` lower Chapter 03 shows **`$2.24M Adjusted TVL`** (without explaining the `$505.6K` liquid-staking delta). **`#exchanges`** displays **`NETFLOW (90D): +187.19M IOTA` (red inflow)** right beside **`14D NET: -3.16M IOTA` (green outflow)**. **`#realworld`** pairs `90D` KPIs with a chart locked to `30D`.
- **Desktop and Mobile tell different opening stories:** Desktop places the Monolith sculpture above the chart; Mobile flips them via CSS `order`, leaving a cropped `70px` monolith sliver stripped of its pins (`audit-mobile-overview-top.png`), clipped horizontal lens pills (`DeFi` cut off), amputated swipe KPI tiles (`"JUM / 10 / 48"`), and `7.6×` to `13.1×` scroll marathons (`6,387px` Mobile Overview, `6,555px` Mobile Real World, `11,032px` Mobile Monetary).

### Root Cause 4 — Visual Noise: 442 Borders, 8.4:1 Monospace Bias & Broken "Zero Closed Boxes" Promise
Although the user voted in Phase 3 (`R08-A`) for **Ultra-Airy Gallery Paper (open hairlines, zero closed card boxes)**, nine additive CSS waves produced `9,251` lines in `web/styles.css` with:
- **`442` border declarations** → **`30` bordered elements, `84` visible border edges, and `16` closed 4-sided boxes Above the Fold** on Desktop Overview (`23` bordered elements / `63` edges on Mobile).
- **`226` monospace font rules vs. only `27` sans-serif rules (`8.4:1`)** and **`71.1%` (`172 / 242`) of Desktop Overview text nodes at `<= 11.5px`**, while calm reading-sized prose (`14–16px`) accounts for just `5.4%` (`13` nodes). Everything feels like an instrument printout rather than a calm gallery.
- High text-to-visual weight across every tab: **`245–486` words per chart** (`978` words on Overview, `1,302` on Real World, `1,950` on Monetary, `975` for a single chart on Salus Dossier).

### Root Cause 5 — Unexplained Insider Jargon on Layer 0 & Severe Glossary Deficit
- **42 unexplained crypto, trading, and Move-engineering terms** sit exposed in top-level headings, KPI cards, chart legends, and homepage alerts — led by **`"cranks"`** (`21` hits across UI/charts — the user's explicit pain point), **`PTBs`** (`61`), **`HFT`** (`92`), **`CLOB`**, **`Direct-RPC`**, **`MTM`/`Par`**, **`MCR`/`CDP`**, **`OFT / EID 30101`**, **`bps`**, **`E602`**, **`DWR`/`FHC`**, **`ABI`**, and raw code strings (`contract still paused=false` at `web/app.js:1349`, `TreasuryCap`, `BalanceKey<IOTA>`, `0x2::timelock::TimeLock`).
- Across `12,819` lines of `web/app.js`, only **`7` of `9`** defined `ⓘ` explainer keys are actually wired into the DOM (`dual_scale` and `gas_sponsorship` in `web/i18n.js:49–60` are dead keys), leaving `14+` views with **zero** inline help.

---

## 2. Recommended Flow Architecture + 2 Real Alternatives

### 2.1 Verified Live Data Foundation (`data/snapshot.json`, Epoch 602, Cutoff `2026-12-28`)

Every flow below runs **100% on today's `data/snapshot.json` with zero required pipeline changes** — surfacing a remarkably crisp real-world story that the current UI hides:

| Story Pillar | Verified Live Figures (`2026-12-28`, strictly `IOTA`) | Source Key in `data/snapshot.json` |
| :--- | :--- | :--- |
| **8-Week Paid Activity Surge** | **`4.02M → 10.83M TX/wk` (`+169.6%`)**; weekly gas burn `7,962 → 21,274 IOTA/wk`; Validator Heartbeat flat at `~13.24M TX/wk` (`0 IOTA`) | `sentio_historical.daily_activity_all[]` (`603` complete days) |
| **30D Activity Split (`94.77M` Total)** | **`56.74M` (`59.9%`)** Validator Heartbeat (`0 IOTA`) vs. **`38.03M` (`40.1%`)** Paid Activity (`75,066 IOTA` burned) | `sentio_historical.activity_windows['30d']` |
| **3 Mutually Exclusive Paid Buckets (30D)** | 1. **Automated Trading & Price Feeds (`[ HFT · FEE-PAYING ]`):** `37.75M TX` (`99.3%`, `74,753 IOTA` burned — `REAL Markets` Primary `34.71M` + Secondary `3.04M`; `Pyth Lazer` co-invoked inside `8.50M` of those TXs, `non_exclusive: true`). Inside REAL Markets: `35.88M` (`95.0%`) automated orderbook/price updates + `1.87M` matched fills (`274` active human wallets, `$338.52M` all-time notional, Dec 17 v7 `11.9×` fee-yield jump).<br>2. **Real-World & Enterprise Apps:** `151,590 TX` (`+3,693` residual shared frameworks) · **`14` tracked projects (`10` active 30D, `12` all-time)** · **`99.03%` gasless** (`1,574 IOTA` = **`$36.30/mo`** total enterprise subsidy!). Leaders: `TuringCerts` (`148,133`, `97.7%`), `TWIN` (`1,817`), `Jumbo Block` (`1,441`, `100.0%` uptime `48/day`), `Orobo` (`83`), `Trade Finance` (`44`), `ObjectID` (`42`), `Salus` (`5`, `3` v2 mineral NFTs / `1` financed).<br>3. **DeFi, Bridges & Everyday Users:** `122,051 TX` (`157 IOTA` burned) — `Native Transfers, Staking & Unattributed Apps` (`69,576`: `21,370` native core + unattributed Move apps), `LayerZero V2` (`25,320`), `IOTA Punks` (`13,324`), `Virtue Money` (`6,354`), `Pools Finance` (`4,404`), `TokenLabs` (`1,750`). | `sentio_historical.overview_bucket_breakdown['30d']`, `entity_attribution`, `real_markets_forensics`, `gas_sponsorship` |
| **Active Users & Network Cost** | **`284/day`** organic DAU · **`6,343`** organic 30D MAU (`59.9%` returning; cleanly separated from `42,699` one-time TuringCerts wallets) · **`~0.001 IOTA`** organic median fee · **`98.57%`** success rate | `network_adoption.active_senders`, `.tx_economics`, `.gas_percentiles` |
| **Supply, Inflation & Staking** | **`5.06B IOTA`** total (`4.81B` circ., **`2.45B` = `48.33%` staked** across `60` validators, Nakamoto `7`) · **`+767,000 IOTA/day`** minted vs. **`3,025 IOTA/day`** burned (`0.39%` offset) · **`+5.51%/yr`** net inflation · **`+5.09%/yr`** real staking yield (`10.88%` nominal) · `42,834 IOTA` refundable storage deposit | `network_and_monetary.{supply, deflation_reality_check, deflation_windows, storage_fund}`, `staking_and_decentralization` |
| **Capital, DeFi & Custody** | **`$2.75M`** verified DeFi+LST value (`$2.24M` DeFi incl. `$1.95M` REAL Markets vaults vs. `$289K` DefiLlama = `87.1%` gap; `$505.6K` across 4 LSTs; `VUSD $0.58`; `Swirl` winding down) · **`1.41B IOTA`** (`29.39%` circ.) on `27` tracked exchange wallets · **`-19.60M IOTA`** 30D netflow (`-3.16M` 14D; `94.3%` of large exchange moves are internal rotations) · **`99.81%`** fee-paying TX identified | `defi_and_bridges`, `defi_deep_dive`, `exchange_custody`, `sentio_historical.{cex_flows, whale_watcher, coverage_summary}` |

**Optional `[NEW PIPELINE METRIC]` Candidates (Zero Blockers — Nice-to-Have Enhancements Later):**
1. `[NEW PIPELINE METRIC]` `entity_attribution.<group>[].tx_7d` & `wow_tx_pct` — avoids client-side slicing from `daily_series[-7:]` and covers sparse watchlist entities cleanly.
2. `[NEW PIPELINE METRIC]` `weekly_driver_summary` (EN + DE) — deterministic backend 1-line explanation of top 3 weekly positive/negative TX movers.
3. `[NEW PIPELINE METRIC]` `real_markets_forensics.organic_notional_30d_usd` — separates post-v7 genuine trading volume cleanly.
4. `[NEW PIPELINE METRIC]` `network_and_monetary.daily_total_supply_all[]` — exact historical daily supply series (plus optional cleanup of `~300–400 KB` unused duplicate keys: `staking`, `signal_vs_noise`, `ecosystem_directory.iota_names_stats`, and surfacing `meta.source_status` when Binance/Bybit APIs return HTTP 451/403).

---

### 2.2 Comparison of the 3 Unified Flow Architectures (Desktop & Mobile Parity Guaranteed)

All three architectures enforce **zero CSS `order` flips** (identical reading sequence on Desktop and Mobile), eliminate Overview's triple repetition (`#overview-chapter-cards` deleted), keep **all `18` legacy `#hash` routes and `37` dossiers intact as Layer 2**, and solve IOTA's `200×` scale skew (`37.75M` HFT vs. `277K` everyday apps) without hiding either side:

| Dimension | **Recommended: Option A — The Causal Funnel** | **Alternative 1: Option B — Calm Executive Instrument** | **Alternative 2: Option C — Question-Led Modular Story (Q1–Q5)** |
| :--- | :--- | :--- | :--- |
| **Core Mental Model** | Signal-chain narrative: *Big Picture → Building Blocks → Token & Capital Impact → Proof* (directly matches the user's stated intuition). | Ultra-minimal interactive hub (`growthepie` / `Linear` style): *3-KPI Master Switchboard + 1 Chart + 1 Unified Driver Matrix*. | Visual journalism (`OWID` / `The Economist`): *5 Plain-English Questions* answered with dynamic 1-line verdicts & visuals. |
| **Target Overview Height** | **`~3.0×` Desk / `~5.0–5.5×` Mob** *(down from 4.0× / 7.6×)* | **`~1.8×` Desk / `~2.8×` Mob** *(shortest, zero scrolling fatigue)* | `~3.8×` Desk / `~5.8–6.0×` Mob |
| **Layer 0 (First 5 Seconds)** | 1-line thesis + **1 Weekly Paid Activity Chart** (`8W` default, `4.02M → 10.83M TX/wk`) with `[All Paid | Everyday Apps Excl. HFT]` lens toggle + **3 Anchor KPIs** (`Paid TX 7D`, `Real Staking Yield`, `Real-World 30D`). | **3 Switchboard KPIs** (`Activity | Supply | Capital`) controlling **1 spacious Hero Chart** in place + 1-line live takeaway (`<= 12` numbers Above Fold). | **Q1 ("Is IOTA being used?")** + 1-sentence dynamic verdict + **Weekly Activity Chart** (`[All Paid | Excl. HFT]`) + 3 compact fact chips (`Paid TX`, `Organic Wallets`, `Median Fee`). |
| **Layer 1 (Scroll Depth)** | **Band 1:** 2-Step Activity Decomposition — slim `59.9% / 40.1%` Consensus vs. Paid split + **3 clickable Building-Block Cards** (`Trading & Feeds`, `Real-World Apps`, `DeFi & Users`) that expand an inline zoomed chart + **Top-5 Contributors (with WoW %)** right beneath.<br>**Band 2:** Supply, Inflation & Staking (`ultrasound.money` Mint vs. Burn visual + Staker `+5.09%` vs. Non-Staker `-5.51%`).<br>**Band 3:** Capital & Signals (unified `$2.75M` DeFi + `-19.6M IOTA` 30D CEX flow + Top 3 plain-language alerts + collapsed `99.8%` Audit Drawer). | **Single Screen 2:** Unified filterable **Top-8 Cross-Chain Driver Matrix** (`[All | Real World | Trading | DeFi]`, metric toggle `TX | IOTA Burned`, explicitly annotating `Pyth Lazer†` co-invocation inside REAL Markets) + Top 3 Live Alerts + collapsed `99.8%` Audit Drawer. **Zero duplication** with specialist tabs. | **Q2 ("Who drives it?")** — 3-part bar + 4 concrete Spotlight Cards (`REAL Markets`, `TuringCerts`, `Jumbo Block 100%`, `Salus Minerals`).<br>**Q3 ("Inflation & Staking?")** — Staker bar + Mint/Burn scale + inline 1-click calculator drawer.<br>**Q4 ("Where is capital moving?")** — 30D CEX stem plot + DeFi gap bar.<br>**Q5 ("What changed & proof?")** — 4 plain alerts + Audit Drawer. |
| **Primary Navigation** | **4 Plain Top Chapters:** `Pulse` · `Activity & Apps` *(Real World + Trading + Wallets + Gasless + .iota)* · `Supply & Staking` · `Capital & Markets` *(DeFi + Exchanges + Whales)* | **5 Classic Workbenches** (rebalanced): `Overview` · `Real World & Net` *(moves Wallets, Gasless, .iota here!)* · `Monetary` · `DeFi` · `Exchanges & Whales` | **Sticky Q1–Q5 Pill Rail** on Overview + compact `Explore All Data ▾` index sheet (preserving all 18 routes). |
| **Best Fit** | **Dual-audience gold standard** — newcomers glide cause-to-effect; veterans inspect WoW drivers inline or jump 1-click into any workbench. | **Returning analysts & mobile minimalists** — fastest scanning, shortest scroll, zero repetition. | **First-time visitors & editorial readers** — zero guesswork about what any section means. |
| **Main Trade-Off** | Requires scrolling 1–2 bands to see Supply & CEX flows (unless jumping via top nav or Anchor KPIs). | Less storytelling on scroll — visitors who don't tap KPIs 2–3 must open tabs to see Supply/CEX details. | Longer Overview scroll; demands strict copy caps so Q1–Q5 never turn into prose essays. |

### 2.3 Recommended Section-by-Section Flow (`Option A — Causal Funnel`, Desktop & Mobile Identical)

```text
LAYER 0 — ENTRY (Screen 1: <= 15 numbers, <= 18 words prose, 1 focal visual)
  Header (<= 82px Mob / 58px Desk): Brand · Quiet Price Pill ($0.0231) · 4–5 Nav Tabs · Search · Quiet Alerts · EN|DE
  Headline (<= 7 words): "IOTA Mainnet Pulse" + 1-line live plain-English verdict
  Primary Chart: Weekly Paid Transactions (8W default: 4.02M → 10.83M TX/wk, +170%) + IOTA Gas Burn overlay
    • 2-Lens Toggle right in header: [ All Paid Activity ]  [ Everyday Apps (Excl. HFT) ]  (+ muted chip: "59.9% Validator Sync hidden ⓘ")
    • Mobile: 1:1 4:3 SVG with fixed top readout bar + single crosshair + tight Y-axis ceiling (no 50% blank sky)
  3 Anchor KPIs (open hairlines, non-clipped 2×2 / 3-col):
    [ 10.83M Paid TX (7D · +14.5%) ] · [ +5.09% Real Staking Yield (48.3% staked) ] · [ 151.6K Real-World TX (30D · 99% fee-free) ]

LAYER 1 — PROGRESSIVE SCROLL BANDS (Each band adds NEW depth — zero repetition)
  Band 1 · "Where Do Transactions Come From?" (2-Step Decomposition)
    • 1-row proportion strip: 59.9% Validator Heartbeat (0 IOTA) | 40.1% Paid Activity (75,066 IOTA burned, 30D)
    • 3 Clickable Building-Block Cards (each with own honest mini-trend & 7D delta):
      [ 1. Automated Trading & Price Feeds · 37.75M ]  [ 2. Real-World Apps · 151.6K ]  [ 3. DeFi, Bridges & Users · 122.1K ]
    • Inline Layer 1.5 Drawer (expands selected block): Zoomed 30D/8W trend + Top 5 Named Contributors (30D TX, WoW %, IOTA burn, 1-line role) + "Inspect Project →"
      (Also surfaces organic active wallets: 6,343/mo recurring users & $36.30/mo enterprise gasless subsidy)
  Band 2 · "Supply, Inflation & Staking" (ultrasound.money Dual-Engine Pattern)
    • Visual Daily Balance: +767,000 IOTA/day Minted  vs.  3,025 IOTA/day Burned (0.39% offset · +5.51%/yr net supply growth)
    • Staker (+5.09%/yr) vs. Non-Staker (-5.51%/yr) single visual bar + 1-click "Simulate Your Stake ▾" / "All 60 Validators →"
  Band 3 · "Capital Flows, Live Signals & Verification"
    • Unified DeFi Capital ($2.75M verified on-chain = $2.24M DeFi + $505.6K Liquid Staking vs. $289K on DefiLlama) + 30D Exchange Flow (-19.60M IOTA outflow · 29.4% tracked)
    • Top 3 Plain-Language Live Signals (zero code syntax!) + Collapsed Audit Drawer (99.81% coverage, 4-Layer Architecture, JSON Export)

LAYER 2 — ON-DEMAND WORKBENCHES & 37 DOSSIERS (All 18 #hash routes preserved)
  • Universal Subpage Rule (fixes #monetary, #defi, #realworld, #exchanges duplication!):
    Delete duplicate Split-Opener charts! Every subpage opens ONCE with [1-line Verdict + 3 aligned-timeframe KPIs + 1 Primary Interactive Visual].
    Heavy tools (60-validator table, Deflation Simulator, 2027 Outlook Simulator, REAL Markets raw function/package tables, Move ABI & hex lists) start cleanly collapsed in Stage-3 drawers or secondary sub-tabs.
  • Navigation Cleanup: Move Wallets & Builders, Gasless UX, and .iota Names OUT from under "Exchanges & Net" into "Activity & Apps" (or "Real World & Network") where visitors actually look for them.
```

---

## 3. Honest Verdict on Swiss Editorial (Refine vs. Pivot?)

**Verdict: Swiss Editorial's core DNA is an asset — our *additive layering* of 9 CSS waves broke it.**

| Keep as Non-Negotiable Strengths | Strip Immediately (Indisputable Friction) | Test Strictly Blind in Wave-2 Round 3 |
| :--- | :--- | :--- |
| • Calm light-mode institutional trust (dark-mode crypto casinos were already rejected in Phase 1).<br>• All **39 museum-grade sculptural Nano Banana plates** (`hero-monolith.jpg`, `hero-virtue-money.jpg`, etc.).<br>• Tabular numerals (`tabular-nums`), strict `IOTA` unit discipline, and calm 4-color semantics (Cobalt `#1E40AF`, Emerald `#15803D`, Ochre `#B45309`, Neutral Ink). | • The `981px` "Frankenstein Hero" (monolith + 4 crosshair pins + 4 boxed sparkline cards + 5 lens buttons + 90D chart in one frame).<br>• Closed 4-sided rectangle borders around header buttons, KPIs, takeaways, and legacy Wave-1/2 boxes (`442` border rules → cut `>= 50%`).<br>• Monospace on UI labels, tabs, and prose (`8.4:1` mono-to-sans ratio → flip to **Sans-first UI + Mono numbers only**; retire `Courier Prime`).<br>• Triple Overview repetition & duplicate subpage openers. | Holding the **exact same wireframe, copy, and Epoch-602 data 100% constant**, pit 3 genuine light-mode visual worlds head-to-head:<br>1. **Refined Swiss Gallery 2.0:** Pure `#FFFFFF`, `0px` radius, **zero closed card boxes**, open `#EAEAEA` hairlines, `IBM Plex Sans` UI + `IBM Plex Mono` numbers only.<br>2. **Modern Analytical Minimal** (*Linear / growthepie*): `#F8F9FB` cool canvas, `#FFFFFF` `8px`-radius soft panels, `Inter` / `IBM Plex Sans` (`tnum`, zero typewriter mono), deep slate `#0F172A` ink.<br>3. **Editorial Data Journalism** (*FT / The Economist*): `#FCFBF8` warm archival paper + `#F4F2EC` alternating bands, `Newsreader` serif thesis headlines + `IBM Plex Sans` annotations, direct on-chart ink callouts. |

**Existing 39 Hero Plates Compatibility:** Zero sunk-cost lock-in — Direction 1 (`#FFFFFF`) fits natively; Direction 2 frames plates neatly inside `8px` dossier/chapter cards; Direction 3 blends pure-white plates seamlessly onto `#FCFBF8` warm paper using CSS `mix-blend-mode: multiply`.

---

## 4. Copy De-Cluttering & Plain-Language Rollover/Tap Dictionary

### 4.1 Hard Word-Count Budgets (60–75% Visible Text Cut)

Live post-Wave-9 word counts measured by `site-auditor` (`978` Overview / `274` Hero, `1,302` Real World, `1,950` Monetary, `924` REAL Markets, `975` Salus for 1 chart) drop by **60–75%** under strict surface budgets — moving technical explanations into on-demand tooltips and Layer-2 Audit Drawers without losing a single verifiable fact:

| UI Surface | Hard Budget (EN / DE) | Structural Rule |
| :--- | :---: | :--- |
| **Page Title (H1)** | **`<= 7` words** | Plain question or title; zero colons or technical qualifiers. |
| **Layer-0 Thesis / Subtitle** | **`<= 18` words** (1 sentence) | Plain English/German; zero unexplained acronyms. |
| **KPI Tile** | **`<= 6` words** | 2–3 word label + 1 value + 3-word anchor (`+14.5% WoW` or `48.3% staked`). |
| **Chart Takeaway Line** | **`<= 15` words** | 1 crisp insight line above chart; eliminate separate verbose `"How to read?"` boxes at Layer 0–1. |
| **Section Intro Prose** | **`<= 22` words** (or `0`) | Delete intro paragraphs whenever the title + chart already tell the story. |
| **Glossary Tooltip / Sheet** | **`18–26` words** | Self-contained plain language; zero circular jargon; optional technical alias in muted mono. |
| **Dev Internals / ABI / Hex** | **`0` words at Layers 0–1** | Strictly inside collapsed Layer-2 `[ Audit & Methodology ▾ ]` drawer. |

### 4.2 Top 16 Concrete Jargon Rewrites (Verified Against `web/i18n.js` & `web/app.js`)

*(Full 42-term `file:line` audit lives in [`01-site-and-jargon-audit.md`](./01-site-and-jargon-audit.md#L165-L218); all surface rewrites preserve the neutral `[ HFT · FEE-PAYING ]` guardrail.)*

| # | Current UI Jargon *(Live Hits)* | Plain-English Surface Label *(EN / DE)* | 1-Sentence Rollover / Mobile-Tap Explanation *(EN)* | Action |
| :- | :--- | :--- | :--- | :--- |
| **1** | **`Cranks` / `Pure Cranks & Oracles`** (`21` hits — `#real-markets`, `#defi` CTA, `#realworld`) | **Automated Orderbook Updates** / *Automatisierte Orderbuch-Updates* | Automated background transactions that refresh live market prices and order books on REAL Markets — they pay real `IOTA` gas fees, even though no human placed a trade. *(Protocol alias: "cranks")* | **Rename** + Glossary |
| **2** | **`PTBs` / `Fee-Paying PTBs`** (`61` hits — everywhere) | **Paid Transactions** / *Bezahlte Transaktionen* | User, app, or market transactions that pay a small `IOTA` network fee — separated from free background sync messages between validators. *(IOTA term: Programmable Transaction Block)* | **Rename** + Glossary |
| **3** | **`HFT Perps & Oracles` / `Non-HFT`** (`92` hits — Overview hero legend) | **Automated Trading & Price Feeds** vs. **Everyday Apps & Users** / *Autom. Handel & Preis-Feeds* vs. *Alltags-Apps & Nutzer* | High-frequency derivatives settlement (`REAL Markets`) and live price feeds (`Pyth`) that pay real `IOTA` gas fees (`[ HFT · FEE-PAYING ]`), tracked separately from everyday apps so scale differences stay clear. | **Rename** + Glossary |
| **4** | **`ConsensusCommitPrologue` / `Protocol Noise`** (`12` hits) | **Validator Heartbeat (0 Fee)** / *Validator-Takt (0 Gebühr)* | Free automatic sync messages exchanged by IOTA's 60 validators every second to agree on ledger state — excluded from paid economic activity. | **Rename** + Move struct names to Audit Drawer |
| **5** | **`Fisher Real Yield`** (`28` hits — Overview, Monetary) | **Real Staking Yield (After Inflation)** / *Reale Staking-Rendite (nach Inflation)* | Your true yearly growth in `IOTA` share after accounting for new token supply (`10.88%` rewards adjusted for `5.51%` inflation = `+5.09%` real gain). *(Fisher formula inside tooltip)* | **Rename** + Glossary |
| **6** | **`Storage Fund`** (`17` hits) | **Refundable Storage Deposit** / *Erstattbares Speicher-Pfand* | A small `IOTA` deposit temporarily locked when data is saved on-chain and refunded 100% when deleted — never counted as burned fees. | **Clarify** + Glossary |
| **7** | **`Shared Rails` / `Residual Only`** (`20` hits) | **Shared IOTA Modules** / *Gemeinsame IOTA-Module* | Built-in IOTA Foundation tools (Notarization, Identity) shared by multiple enterprises, separated per project via verified sponsor wallets. | **Rename** + Glossary |
| **8** | **`Gas Sponsorship` / `Comp vs Net Gas`** (`26` hits) | **Fee-Free for Users (Sponsored)** · **Burned Fee** / *Gebührenfrei für Nutzer* | The app pays the tiny `~0.001 IOTA` fee behind the scenes (`$36.30/mo` across all real-world apps) so users never need to buy crypto. | **Rename** + Wire unused `gas_sponsorship` glossary |
| **9** | **`Gross / Adjusted / MTM / Par TVL` & `Direct-RPC`** (`30+` hits) | **Verified On-Chain Value** (`$2.75M` total) · **Market Value** vs. **Face Value** / *Geprüftes On-Chain-Kapital* | Total dollar value held in IOTA DeFi and liquid staking read directly from the chain (`$2.75M`), including REAL Markets vaults missed by trackers like DefiLlama (`$289K`). Market Value uses live trading prices (`VUSD $0.58`). | **Unify & Rename** + Glossary |
| **10** | **`4 LSTs` (`stIOTA · vIOTA · IDUNN · BALDUR`)** (`Overview Hero`) | **Liquid Staking** / *Liquid Staking* | Tokens (`vIOTA`, `stIOTA`, `IDUNN`, `BALDUR`) that earn staking rewards automatically while staying tradeable in DeFi. | **Rename** on L0 + Glossary |
| **11** | **`CLOB` / `Sequencer` / `Wash-Fill` / `bps` / `FeePot`** (`#real-markets`, Signal Wire) | **Orderbook + On-Chain Settlement** · **Self-Matching Loops** · **`0.012%`** (not `1.19 bps`) | Buy/sell orders match off-chain for speed and settle onto IOTA via automated relay wallets; after the Dec 17 v7 upgrade, collected fees jumped `11.9×` (`0.001% → 0.012%`). | **Rename** + Glossary |
| **12** | **`LayerZero OFT (EID 30101)`** (`20` hits) | **Ethereum ↔ IOTA Bridge (`USDT0`)** / *Ethereum ↔ IOTA Brücke* | Cross-chain bridge moving `USDT0` stablecoins directly between Ethereum and IOTA without an exchange. *(Move `EID 30101` to Audit Drawer)* | **Rename** + Glossary |
| **13** | **`CDP` / `MCR` / `Depegged`** (`31` hits — DeFi, VUSD) | **Collateral Vault** · **Min. Safety Ratio** · **Below `$1` Target (`$0.58`)** | VUSD aims for `$1.00` but trades near `$0.58`; the Minimum Safety Ratio (`MCR`) is the collateral cushion a vault must keep to avoid liquidation. | **Rename** + Glossary |
| **14** | **`CEX Netflow` / `Seed-Pending` / `Cold-Rotation`** (`#exchanges`) | **Exchange Flow** · **Not Yet Tracked** · **Internal Wallet Shuffles** / *Börsen-Fluss · Noch nicht erfasst · Interne Umbuchungen* | Tracks whether `IOTA` is leaving exchanges (outflow) or entering (inflow), filtering out internal vault shuffles (`94.3%` of large moves). | **Rename** + Glossary |
| **15** | **`E602` / `Nak. 7` / `BFT`** (Header, Footer, Monetary) | Header: **`Mainnet · $0.0231`** *(Epoch 602 in tooltip)* · **Decentralization Score (`7`)** | An Epoch is a 24-hour staking/reward cycle (`#602` since May 2025); Decentralization Score `7` is the minimum validators out of `60` needed to stall consensus. | **Simplify** + Glossary |
| **16** | **`DWR` / `FHC` / `ABI` / `contract still paused=false` / `TreasuryCap`** (Signal Wire, Dossiers) | **Digital Warehouse Receipt** · **Financing Certificate** · **"Withdrawals remain open"** | Spells out real commodity proofs in plain language and deletes raw Rust/Move code and Python filenames (`salus_trades.py`) from Layers 0–1 completely. | **Delete / Move to Audit Drawer** |

### 4.3 Unified Desktop Hover & Mobile Tap Glossary UX Spec

Replace the fragmented `#svg-tooltip` prose triggers and tiny `22×16px` `ⓘ` buttons with **one unified `#glossary-surface` engine** (keeping `#svg-tooltip` strictly for Desktop chart data hover):

1. **Visual Signifier (Max `2–3` triggers per band — zero icon spam):**
   - Inline terms use a native `<button type="button" class="term-tip" data-term="cranks">` styled with a calm **`1px dotted #1E40AF`** underline (`text-underline-offset: 3px`) — visibly distinct from solid links.
   - Metric/card headers use a compact monochrome `?` square (`16×16px` visual inside an invisible `>= 36×36px` touch hit area).
2. **Desktop (`@media (hover: hover) and (pointer: fine)` & `vw > 640px`):**
   - Opens on hover after a **`160ms` intent delay** (no flicker on casual mouse sweeps) or keyboard `Focus` + `Enter/Space`.
   - Crisp `max-width: 320px` floating card (`#FFFFFF`, `1px` border, `2px` Cobalt top rule), auto-clamped `>= 12px` from viewport edges, with a **`150ms` pointer grace bridge** so users can move into the card to click an optional `"Explore Deep Dive →"` link. Clicking pins open; `Esc` or outside click closes.
3. **Mobile (`@media (hover: none), (pointer: coarse)` or `vw <= 640px`):**
   - Opens as a **non-blocking Bottom Sheet** (`position: fixed; left: 0; right: 0; bottom: 0; max-height: 46dvh; z-index: 160`) over a dismissible light scrim (`rgba(0,0,0,0.22)`), showing: (1) Plain Title + muted protocol alias (`REAL MARKETS · "CRANKS"`) + `44×44px` `✕`, (2) 1-sentence plain explanation (`<= 26` words, `14.5px` Sans), (3) optional live 1-line figure from `snapshot.json`, (4) optional single `44px` `"Inspect →"` button.
4. **4 Hard Rules Guaranteeing Zero Conflict With Mobile Chart Touch Scrubbing (`bindChartScrub()`):**
   - **Spatial Exclusion:** `.term-tip` and `.help-pill` are **strictly forbidden inside `svg.chart-svg`** — they live only in HTML headers, takeaways, and legends outside the plot rectangle.
   - **Scroll-Safe Tap Gate:** Touch taps record `(startX, startY)` on `pointerdown` and open the sheet **only on `pointerup` when `|dx| < 8px && |dy| < 8px`** (vertical scrolling over an underlined term never misfires).
   - **Mutual Exclusion:** Starting a chart scrub in `bindChartScrub()` immediately calls `closeGlossarySurface()`; opening the glossary clears any active chart scrub crosshair.
   - **Single Overlay:** Opening `#glossary-surface` auto-closes `#salus-alert-popover` and `#quick-search-modal`, and `hashchange` dismisses it cleanly.

---

## 5. Mobile Chart Double-Selector Bug (Verified Root Cause + Minimal Fix Spec)

### 5.1 Verified Root Cause & Live Playwright Proof
- **Primary Bug (`web/styles.css:2084–2096`):**
  ```css
  .chart-hit:hover .chart-cursor-line,
  .chart-hit.is-active .chart-cursor-line {
    opacity: 1;
  }
  ```
  There is **zero `@media (hover: hover) and (pointer: fine)` guard**. When a phone user taps down at coordinate `X₁` (`pointerdown`), iOS Safari / Android Chrome pin **sticky CSS `:hover`** onto hit element **A (`X₁`)**. As the finger drags horizontally to `X₂`, `bindChartScrub()` (`web/app.js:1133–1199`) moves `.is-active` cleanly from **A** to **B (`X₂`)** — **but touch drags never clear sticky `:hover` on A**. Both CSS rules match simultaneously on two different `<g class="chart-hit">` siblings inside the same SVG, rendering **two vertical crosshairs and marker dots side by side** even after lifting the finger.
- **Reproduced Live (`audit-mobile-double-selector-confirmed.png`):** Playwright touch emulation (`390×844`) confirmed `visibleCursorCount: 2` (`idx 21 · 2026-10-21` via `matchesHover: true` + `idx 71 · 2026-12-10` via `hasIsActive: true`).

### 5.2 Three Companion Mobile Chart Bugs Discovered During Verification
1. **Vertical Page-Scroll Misfire (`web/app.js:1168, 1176–1178`):** `pointerdown` calls `activateChartHitAtPoint()` *before* checking scroll vs. scrub intent; when a vertical scroll (`dy > dx && dy >= 8`) sets `scrub.aborted = true`, it fails to roll back `.is-active`, leaving a random date stuck in the readout bar after scrolling past a chart (reproduced live: `activeHitsAfterVerticalScroll: 1`).
2. **Unguarded Donut Hover + Missing Active State (`web/styles.css:2229–2231`, `web/app.js:12381`):** `.donut-slice:hover` has the same unguarded mobile sticky-hover defect, while `.donut-slice.is-active` toggled by JS has **no CSS rule**; also scrubbing Chart B leaves Chart A's `.is-active` stuck.
3. **`niceCeilingDiv3()` 40–55% Blank-Sky Bug (`web/charts.js:94–102`):** `niceNorm` jumps directly from `5` to `10` (skipping `3, 4, 6, 7.5, 8`), pushing a `1.6M` peak up to `3.0M` and a `13.6K` Real-World peak up to `30K` — wasting nearly half of mobile chart height (`audit-mobile-overview-top.png`).

### 5.3 Minimal Drop-In Fix Specification *(Ready for Hotfix or Wave 3 — Not Applied Yet)*
1. **`web/styles.css:2093–2096` & `2229–2231`:** Isolate `:hover` to true hover-capable fine pointers + add defensive `.is-touch-scrub` / `:has(.is-active)` suppression for hybrid touch-laptops + style `.donut-slice.is-active`:
   ```css
   .chart-hit.is-active .chart-cursor-line { opacity: 1; }
   @media (hover: hover) and (pointer: fine) {
     .chart-svg:not(.is-touch-scrub) .chart-hit:hover .chart-cursor-line { opacity: 1; }
     .donut-slice:hover { opacity: 0.82; }
   }
   .donut-slice.is-active { opacity: 0.82; stroke: #111111; stroke-width: 1.5; }
   ```
2. **`web/app.js:1133–1199`:** Defer `activateChartHitAtPoint()` until horizontal lock (`dx >= 6 && dx > dy` in `pointermove`) OR clean tap release (`!scrub.locked && !scrub.aborted` in `pointerup`); add `.is-touch-scrub` on touch `pointerdown` and clear `.is-active` on other SVGs in `.stage` when scrubbing a new chart.
3. **`web/charts.js:100`:** Expand `niceCeilingDiv3()` steps (`1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10`) so `1.6M` scales tightly to `1.8M` (`~12%` headroom instead of `~47%`).

---

## 6. Curated User Decisions (5 High-Leverage Forks Before Wave 2)

Only decisions where user taste or priority genuinely forks the design — ready for `@coordinator` to present cleanly:

1. **Mobile Chart Bug Hotfix Timing:** Should we ship the minimal ~25-line hotfix for the mobile double-selector bug (+ vertical-scroll misfire + blank-sky Y-axis fix) **right now** so mobile charts feel spotless immediately, OR bundle it later with the full UX redesign?
2. **Overview Entry Philosophy (Scope of Layer 0):** Which landing rhythm feels closest to what you want to test first?
   - **Option A — Causal Funnel *(Recommended)*:** Weekly Activity Chart → Clickable Building Blocks → Supply & Capital bands (~3 screens Desktop).
   - **Option B — Ultra-Short Executive Instrument:** Just 3 Switchboard KPIs + 1 Hero Chart + 1 Unified Driver Matrix (~1.8 screens Desktop; deep dives live purely in tabs).
   - **Option C — Question-Led Briefing (Q1–Q5):** Plain-English question chapters (*Is IOTA used? → Who drives it? → Inflation? → Capital?*) with 1-sentence live verdicts.
   - *(Or test all three blindly in the Wave-2 Arena without pre-committing!)*
3. **Role of the Sculptural Monolith Artwork on Overview:** On the landing page, do you prefer:
   - **Data-first immediately on Screen 1** (moving sculptural plates cleanly to project dossiers & chapter headers),
   - **Keep a calm, unobstructed Monolith cover** (stripping away all 4 overlaid boxes, pins, and leader lines), OR
   - **Decide purely blind in Arena Round 1** (comparing both side-by-side)?
4. **Solving the 200× Scale Gap (`37.75M` Automated Trading vs. `277K` Everyday Apps):** Which default lens feels more intuitive for a newcomer?
   - **Single Weekly Chart + 1-Click `[All Paid | Everyday Apps Excl. HFT]` Switch**, OR
   - **3 Synchronized Small Multiples side-by-side** (Markets, Real-World, DeFi — each at its own honest Y-scale so nothing ever looks tiny), OR
   - **Decide blindly in Arena Round 2**?
5. **Wave-2 Blind A/B Arena + Free Google Flow Visual Plates:** Flow MCP is verified **signed in and ready** (`signedIn: true`, 0-credit Nano Banana 3). Should we launch the **5-round Blind Design Preference Arena** (Playwright HTML/CSS/SVG on real Epoch-602 data, testing Refined Swiss 2.0 vs. Modern Analytical Minimal vs. Editorial Data Journalism) **plus** 3–6 free Google Flow material-world art-direction plates embedded inside Round 3 to make each visual direction tangible?

---

## 7. Wave-2 Ready-to-Build Blind Design Preference Arena Plan

### 7.1 Phase-1 Single-Variable Arena (`docs/prototypes/ux-rethink-phase1/`, 5 Rounds)

Every round isolates **one clear design variable**, uses **100% identical reconciled Epoch-602 `IOTA` data** (Section 2.1), rotates hidden `variantId` slots across letters so no style sits on the left twice, and renders **both Desktop and Mobile coherence** (`1600×900` studio PNGs):

| Round | Focus Variable | Rotated Blind Options (Hidden `variantId`) | Viewport Spec | Primary Generator |
| :---: | :--- | :--- | :--- | :--- |
| **R01** | **Above-the-Fold Entry Simplicity** (`r01-entry-simplicity`) | **A:** Immediate Data Canvas (0 artwork) · **B:** Refined Swiss Chart-First · **C:** Data-Journalism Verdict Cover (Q1) · **D:** Pure Unobstructed Monolith Cover (0 overlaid boxes/pins) | Desktop (`1140×820`) + Mobile (`320×690`) paired | Playwright HTML/CSS/SVG *(reusing `hero-monolith.jpg` in D)* |
| **R02** | **"Where Do TXs Come From?" Drivers** (`r02-tx-drivers-viz`) | **A:** 3 Synchronized Small Multiples (Markets / Real-World / DeFi) · **B:** Proportion Strip + Weekly Stacked Bars w/ `[Everyday Apps Zoom]` Switch · **C:** Ranked Driver Ledger + Linked Trend Chart *(with `Pyth Lazer†` co-invocation note)* | Wide Desktop module + Mobile preview inset | Playwright HTML/CSS/SVG *(exact 8W/30D `snapshot.json` series)* |
| **R03** | **Visual System Challenge: Swiss vs. Alternatives** (`r03-visual-system-challenge`) | **A:** Modern Analytical Minimal (`#F8F9FB`, `8px` cards, `Inter`/`Sans` `tnum`) · **B:** Editorial Data Journalism (`#FCFBF8`, `Newsreader` serif + `Sans`, band tones) · **C:** Refined Swiss Gallery 2.0 (`#FFFFFF`, `0px`, zero closed boxes, `Sans` UI + `Mono` numbers) — *holding layout & data 100% identical!* | Full Desktop viewport + optional material inset | Playwright HTML/CSS/SVG + **Optional `3–6` Google Flow Nano Banana 3 (`0`-credit) text-free material plates** (`flow_new_project` → `flow_agent_images`) |
| **R04** | **Progressive Depth & Jargon Rollover/Tap** (`r04-jargon-progressive-depth`) | Demonstrated live on **`REAL Markets` (`Automated Orderbook Updates` replacing `"Cranks"`) + `Real Staking Yield`**: **A:** Direct On-Chart Ink Callouts + Quiet Glossary Bar · **B:** Dotted-Underline Rollover (Desk) + Clean Bottom Sheet (Mob) · **C:** Single `"Plain English / Verify On-Chain"` Segmented Pill | Desktop hover state (65%) + Mobile `390px` active tap state (35%) | Playwright HTML/CSS/SVG |
| **R05** | **Mobile Scroll Flow & Touch Rhythm** (`r05-mobile-flow-rhythm`) | **A:** In-Place Segmented Lens Sheet (`~2.0` screens) · **B:** 1-Question-Per-Band + Collapsed Chapter Rows (`~2.6` screens, tight `1.8M` Y-axis, single crosshair) · **C:** Economist Balance-Sheet Vertical Briefing (`~3.0` screens, zero clipped German tiles) | Dual `390×844` smartphone frames side-by-side (`2×` DPR) | Playwright HTML/CSS/SVG |

### 7.2 Tooling Readiness & Verification Protocol
- **Playwright HTML/CSS/SVG owns all 5 data/layout plates** so numbers, `IOTA` units, real fonts, border restraint, and `390×844` ergonomics are 100% pixel-exact (never distorted by generative text).
- **Google Flow MCP (`flow-mcp`) Status:** Verified live by `@coordinator` (`signedIn: true`, `inProject: false`; Chrome session active, ready for `0`-credit Nano Banana 3 via `flow_new_project` → `flow_agent_images`) — reserved cleanly for optional **text-free** material-world art-direction plates (Direction 1 travertine/cobalt, Direction 2 frosted optical glass/titanium, Direction 3 warm archival paper/brass) embedded inside Playwright shells in Round 3. Do **not** regenerate the 39 existing project plates until Round 3 locks the visual system.
- **Compilation & Verification Gate:** Stage blind filenames (`r01-opt-1.png`…`r05-opt-3.png`), visually inspect every PNG via `read_file`, compile single-file self-contained `docs/prototypes/ux-rethink-phase1/index.html` with `build_arena.py --strict-images`, and pass Playwright dual-context verification (`file:///` + isolated `page.set_content(html)` asserting 0 broken images, 0 leaked `variantId`s pre-reveal, working tags/notes/lightbox/votes export, and 0 console errors).
- **Phase-2 Assembly Bridge (`docs/prototypes/ux-rethink-phase2/`):** Combine ONLY the user's Phase-1 winners into `2–3` complete Desktop + Mobile full-page assemblies for final visual sign-off before refactoring `web/styles.css` (pruning legacy bloat rather than appending a 10th wave), `web/app.js`, `web/charts.js`, and `web/i18n.js`.
