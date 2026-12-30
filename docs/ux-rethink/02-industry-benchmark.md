# Industry Benchmark: Simplicity-at-Entry, Progressive Depth & L1 Activity Storytelling

**Role:** Industry Benchmark Researcher (`benchmark-researcher`)  
**Date:** 2026-12-29  
**Target Project:** IOTA Analyzer (`C:\Users\zesch\.t3\projects\iota-analyzer`)  
**Scope:** Strictly read-only research benchmark covering top **Dune Analytics** L1/L2 dashboards, leading **standalone crypto analytics platforms**, and best-in-class **non-crypto data-storytelling & product-analytics interfaces** — distilled into concrete, actionable UX patterns for Desktop (`1440×900`) and Mobile (`390×844`).  
**Unit Invariant:** All IOTA token values are written strictly in **`IOTA`**.

---

## Executive Summary (5 Takeaways That Directly Reshape IOTA Analyzer)

1. **The Best Dashboards Answer a Thesis First — They Do Not Open With a Cockpit.** Platforms that feel effortless (**ultrasound.money**, **growthepie**, **Our World in Data**) open with **1 clear framing question**, **3–4 headline numbers max**, and **1 primary visual** above the fold. Typical crypto dashboards ("Wall Street terminals") fail newcomers by dumping 60–110 numbers, 5+ sparkline cards, and raw tables into the first screen before the visitor even knows what the network is doing.
2. **Every High-Throughput L1 Must Separate System Housekeeping From User Activity Up Front.** On Dune, every respected Solana overview (`@jhackworth`, `@21co`, Blockworks) splits **Vote vs. Non-Vote** transactions immediately because consensus votes distort raw volume by 75%+. IOTA has an even sharper **two-cliff scale skew** in live mainnet data (30D cutoff `2026-12-28`): `59.9%` (`56.74M TX`) is zero-fee consensus housekeeping, and inside the `40.1%` (`38.03M TX`) fee-paying activity, `99.3%` (`37.75M TX`) comes from high-frequency market/oracle contracts (`REAL Markets` + `Pyth Lazer`), leaving `0.7%` (`277.3K TX`, `~9.2K TX/day`) for all Real-World Projects, DeFi, Bridges, and Wallet Transfers combined. **A single stacked bar chart mathematically hides real-world and DeFi activity to `< 0.3 pixels`.**
3. **Group Attribution Into "Top 4–5 Drivers + Other" — Never Show Raw Contract IDs at Entry.** Both **growthepie** (Blockspace categories via Open Labels) and top **Dune** dashboards (`@hildobby`, `@sealaunch`, `@ilemi`) enforce a strict `4–5 + Other` series cap with consistent semantic colors. Visitors see *categories first* (e.g., Automated Market/Oracle, Real-World Apps, DeFi & Bridges, Wallet Transfers), then click to drill down to named protocols, and only reach raw Move packages/addresses at Layer 3.
4. **Separate "Explain the Concept" From "Explain the Data Point."** Best-in-class analytics products (**Stripe**, **Linear**, **Apple Stocks**, **Our World in Data**) never mix chart tooltips with conceptual definitions:
   - **Chart Inspection (Mobile):** Replace floating tooltips (which fingers cover) with a **fixed top readout bar** updated live during horizontal touch scrubbing.
   - **Concept/Jargon Help:** First rename insider slang into plain language directly in the UI label; for unavoidable domain terms (*Inflation*, *Real Staking Yield*, *Fee Burn*, *Epoch*), use a **dotted-underline toggletip** (`hover` popover on Desktop → non-blocking **bottom sheet** on Mobile, max 25 words, zero circular jargon).
5. **Additive Feature Creep Recreates the Wall Street Terminal.** Every standalone reference site that stayed calm over multiple years (**ultrasound.money**, **L2BEAT**, **Our World in Data**) enforces strict **progressive disclosure** (*showing the high-level answer first and hiding secondary tables, methodology notes, and simulators behind tabs, drawers, or drill-downs*). Stacking new modules directly onto the main scroll turns even a clean Swiss editorial grid into a 10-screen wall of data.

---

## 1. Benchmark Group A: Top Public Dune Analytics L1/L2 Dashboards

Community-leading Dune dashboards for **Solana, Base, Arbitrum, Ethereum, Sui, and Polygon** — including widely starred work by **`@hildobby`** (*Ethereum Staking*, *Multi-Chain Gas*), **`@21co`** (*21Shares Institutional Key Metrics*), **`@entropy_advisors`** (*Arbitrum One Network Overview*), **`@jhackworth`** (*Base Activity*, *Ethereum & L2 Growth*, *Solana Overviews*), **`@ilemi`** (*Solana DEX & Token Overviews*), **`@sealaunch`** (*Cross-Chain Market Share*), and **`Blockworks Research`** (*Real Economic Value / REV*) — converge on a surprisingly uniform information hierarchy.

### 1.1 Anatomy of High-Signal Dune L1/L2 Overview Dashboards

| Structural Tier | Typical Position & Density | Metrics Shown Across Top Dashboards | How They Frame It for Scannability |
| :--- | :--- | :--- | :--- |
| **Tier 1: Macro Pulse Rail** | Top row (`3–5` single-value counter tiles) | Active Addresses (24h/7d/30d), Non-Vote / User TX count, Fees / REV (Real Economic Value = fees + tips), TVL or Stablecoin Supply | One atomic number per tile + explicit timeframe (`7D` / `30D`) + period-over-period delta (`+12.4% vs. prior 7d`). Never raw unformatted decimals. |
| **Tier 2: Activity & Adoption Trend** | Full-width primary time-series chart | Daily/Weekly User Transactions (with system/vote TX stripped out or shown as a secondary toggle), Daily Active Wallets, New vs. Returning Users | Full-width bars or area chart with a 7-day moving average line overlaid so daily spikes do not obscure the weekly trend. |
| **Tier 3: "Who Drives the Chain?" Attribution** | Side-by-side 2-column split (Chart left + Ranked Leaderboard right) | Top 5 fee payers / gas consumers ("Gas Guzzlers"), Top protocols/programs by TX share, Category breakdown (DEX, Transfers, NFTs, Stablecoins, Bridges) | SQL enforces `CASE WHEN rank <= 5 THEN protocol ELSE 'Other' END`. Consistent color per protocol across every chart on the page. |
| **Tier 4: Tokenomics, Fees & Supply** | Dedicated lower band | Median/Average TX cost, Total Fees vs. Burned Fees, Net Issuance / Staking Ratio (e.g., `@hildobby` Staking inflows/outflows, `Blockworks` REV vs. Issuance) | Presented as an **economic balance** (inflow vs. outflow, issued vs. burned), never as isolated raw numbers without a denominator. |
| **Tier 5: Raw Audit Tables** | Very bottom of page | Contract/program address leaderboards, wallet cohorts, top recent events | Explicitly kept out of the first two screens ("Tables belong at the bottom for researchers, never at eye level"). |

### 1.2 Chain-Specific Framing Tricks Worth Borrowing for IOTA

- **Solana (`@jhackworth`, `@21co`, `Blockworks`):** Immediately separates **Consensus Vote TX** from **Non-Vote TX** and surfaces **Bot/Arbitrage vs. Organic App** volume. *Direct IOTA parallel:* Separate `0-Fee System Housekeeping` from `Fee-Paying Activity`, and cleanly isolate `Automated High-Frequency Market/Oracle` traffic (`REAL Markets` + `Pyth Lazer`) from `Real-World & Everyday Ecosystem Apps`.
- **Base & Arbitrum (`@entropy_advisors`, `@jhackworth`):** Anchor the user story around *cost efficiency* (median TX fee in cents) and *consumer/ecosystem app share* — showing which 4–5 apps actually move the needle week-over-week rather than listing 60 contracts equally.
- **Ethereum (`@hildobby` Gas & Staking):** Uses **paired comparative blocks** (e.g., *Staking Inflows vs. Outflows*, *Median Gas Past 2 Weeks vs. 6 Months*, *Top Gas Spenders Leaderboard*) so even a non-technical reader understands directionality in under 3 seconds.
- **Sui (Move L1 peer on Dune & Suiscan):** Treats **Epochs (~24h cycles)**, **Validator Staking Yield**, **Programmable Transaction Blocks (PTBs)**, and **Move Packages** as distinct layers — showing human-readable ecosystem metrics first and hiding Move package hashes inside drill-down tabs.

### 1.3 Where Dune Dashboards Still Fail (And Why IOTA Analyzer Can Beat Them)

Dune's grid engine has hard UX ceilings:
- **Static Markdown headers instead of contextual help:** Dune authors explain jargon in big text walls above charts because Dune lacks inline hover/tap glossary terms.
- **Broken mobile responsiveness:** Multi-column Dune grids collapse into 15+ stacked narrow charts with tiny legends and unreadable axis labels on phones.
- **No cross-chart click-to-drill-down:** Clicking a slice of a Dune stacked bar cannot smoothly filter the rest of the page or open a clean protocol drawer.

*Takeaway for IOTA Analyzer:* Adopt Dune's **proven L1 metric hierarchy and `Top 5 + Other` attribution rigor**, but replace Dune's text walls and rigid boxes with progressive disclosure, native click-to-drill-down, and true mobile-first layouts.

---

## 2. Benchmark Group B: Best-in-Class Standalone Crypto Dashboards

To understand why some crypto analytics sites feel **effortless and iconic** while others feel like **noisy Wall Street terminals**, seven leading standalone platforms were benchmarked across entry density, narrative clarity, attribution UX, and mobile ergonomics.

### 2.1 Comparative Matrix: Standalone Blockchain Analytics Platforms

| Platform | Signature Strength | Entry Screen (Above the Fold) | How It Handles Attribution / Complexity | Why It Feels Effortless (or Heavy) | Concrete Lesson for IOTA Analyzer |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ultrasound.money** | **Single-thesis monetary storytelling** | Global timeframe pills (`5m`–`All`) + **1 hero supply chart** + **3 paired counters** (*Net Change*, *Burned*, *Issued*). | Splits complexity into a clean **Dual Engine** (Issuance vs. Burn), hides formulas behind expandable cards/nerd icons, and puts the **Burn Leaderboard** cleanly below as a compact ranked list with category pills. | **Effortless:** Answers 1 emotional question (*"Is supply growing or shrinking?"*) in 3 seconds. Uses one unified timeframe switch across the whole page. | Adopt the **Dual-Engine visual framing** for IOTA Supply (`767,000 IOTA/day` Issued vs. `3,025 IOTA/day` Burned = `+5.51%/yr` net inflation, `+5.09%` real staking yield) and unify timeframe switching (`7D / 30D / 90D`). |
| **growthepie.xyz** | **Human-readable Blockspace attribution** | Clean top metric switcher + comparative trend chart + short **Quick Bites** (2-sentence data takeaways). | Groups thousands of smart contracts into **6 human categories** (*DeFi, Transfers, NFTs, Social, Gaming, Infrastructure + Unclassified*) via the Open Labels Initiative; visualizes shares with **stacked bars** and **treemaps** plus a **Top Applications** view. | **Effortless:** Translates raw contract hex into everyday human activity verticals. Keeps "Unclassified" honest instead of faking 100% coverage. | Adopt **category-first attribution** (`Market/Oracle HFT`, `Real-World Apps`, `DeFi & Bridges`, `Transfers & Other`) before protocol names, and keep `"Unattributed / Other"` explicitly visible and clickable. |
| **L2BEAT** | **Radical transparency + layered activity (`UOPS`)** | 1 full-width aggregate activity chart + 3 summary callouts (`Current UOPS`, `Max`, `Ratio`) directly above a clean sortable summary table. | Uses a **2-state metric toggle** (`UOPS` vs. `TPS`) to separate user actions from raw protocol transactions; pushes deep risk matrices, proofs, and contract lists into **expandable drawers / dedicated project pages**; hides methodology behind subtle `?` icons. | **Mostly effortless on entry**, dense only when you explicitly drill into a project. Trust comes from honest labeling and risk/stage badges. | Mirror L2BEAT's **1-toggle lens switch** (e.g., *All Fee-Paying* vs. *Everyday Ecosystem / Excl. HFT*) so newcomers see clean signal without being buried in caveats. |
| **Artemis** | **Curated fundamental views + clean sector slicing** | Compact KPI banner + customisable clean trend charts grouped by fundamental pillar (*Activity, Fees, Stablecoins, Developers*). | Organizes chains as comparable economic systems with clean **sector tabs** rather than dumping every metric onto one endless page. | **Clean & analytical** (calm whitespace, crisp typography), though geared more toward analysts than total beginners. | Organize deeper layers by **user question / pillar** (*Activity & Drivers*, *Token & Staking*, *Capital & Flows*, *Real-World Proof*) instead of exposing database table structures. |
| **Token Terminal** | **Standardized TradFi financial framing** | Institutional layout with global search (`Cmd+K`), P&L-style rows (*Fees → Supply-Side → Protocol Revenue*), valuation ratios. | Translates alien crypto mechanics into familiar financial accounting terms (*Revenue, Expenses/Issuance, Net Earnings*). | **Leans toward Bloomberg/Wall Street terminal** — powerful for institutional analysts, intimidating for curious newcomers due to dense multi-column tables and financial ratios (`P/S`, `FDV`). | Borrow the **accounting clarity** (`Issuance − Burn = Net Supply Change`; `Cost per 1,000 transactions in IOTA`), NOT the Wall Street terminal density. |
| **DefiLlama** | **Universal cross-chain benchmarking & protocol directory** | Left sidebar navigation + top summary KPIs (`TVL`, `24h Volume`, `Fees`) + primary TVL area chart + ranked protocol table. | Strict protocol attribution by sector (`DEX`, `Lending`, `Liquid Staking`, `Bridge`) with anti-double-counting toggles (`Include Staking`, `Include Borrowed`). | **Fast for veterans, overwhelming for beginners:** Dense horizontal multi-column tables break badly on mobile and expose raw jargon (`TVL`, `Mcap/TVL`, `1d/7d/1m`) with minimal inline onboarding. | Use **progressive column hiding** on mobile tables (max 3 data points per row: Name + Primary Metric + 7D/30D Change) and put DefiLlama vs. Direct-RPC reconciliation at Layer 2, never as a newcomer's first chart. |
| **SuiVision / Suiscan / Solscan** | **Native Move / high-TPS explorer telemetry** | Universal search bar + 4–6 network telemetry boxes (*TPS, Epochs, Reference Gas Price, Validators, Total TX*) + live block/checkpoint feed. | Directly models Move concepts: **Epochs**, **System Prologues vs. User PTBs**, **Packages & Modules**, and **Protocol Tagging**. | **Developer-first cockpit:** Great for looking up a hash or checking validator APY, poor at storytelling ("What actually changed this week and why?"). | Use SuiVision/Suiscan as a **Layer 3 verification target** (deep-linking to `iotascan.com` for raw Move packages/digests), NOT as the Layer 0 homepage template. |

### 2.2 What Separates "Effortless Clarity" From a "Noisy Wall Street Terminal"

Comparing **ultrasound.money + growthepie** against **terminal-style crypto sites** reveals **five concrete structural differences** (not vague aesthetic preferences):

1. **Focal Point Count (`1` vs. `6+`):** Effortless sites give the eye **one unmistakable hero object** per viewport (e.g., ultrasound.money's net-supply chart; growthepie's active category chart). Wall Street terminals put 5 sparkline tiles, a live ticker, an alert feed, and a multi-column table in direct competition at `y = 0`.
2. **Narrative Framing Before Numbers:** Effortless sites label sections with the **human question or plain-English conclusion** (*"Where is Ethereum burn coming from?"*, *"Supply growth since Merge"*). Terminals label sections with **internal technical taxonomy** (*"[01] EXECUTIVE SNAPSHOT — Monetary Reality, Fisher Yield & PTB Attribution"*).
3. **Strict Numeric Density Ceiling Above the Fold:** Effortless analytics screens display **8–18 total numbers** above the fold (`1440×900`). Terminal-style dashboards routinely cross **60–110+ numbers** above the fold (for reference, IOTA Analyzer's pre-Wave-7/9 audit hit **75 numbers and 416 words** on `#overview` and **110 numbers** on `#exchanges`; even after Wave-9 compression, the live Overview Hero still carries **274 words** — `978` total — and `30` bordered elements before scrolling, per `01-site-and-jargon-audit.md`).
4. **Honest Simplification via Toggles, Not Parallel Panels:** When a dataset has two valid lenses (e.g., *TPS vs. UOPS* on L2BEAT, or *All Real-World vs. Excl. TuringCerts* / *All Fee-Paying vs. Excl. HFT* on IOTA), effortless sites use **1 clean segmented control on the same chart**. Terminals render both charts plus a third explanatory table stacked vertically at the same time.
5. **Tables Are Searchable Appendices, Never Entry Walls:** On effortless sites, the top 5 drivers appear as a visual ranked bar/list; rows 6–60 live behind a *"Show all 60 validators"* button or a secondary *Table* tab.

---

## 3. Benchmark Group C: Non-Crypto Data Storytelling & Product Analytics

Crypto dashboards rarely invent good UX from scratch — the highest-clarity patterns come from **data journalism** and **modern software analytics**.

### 3.1 Our World in Data (Grapher Engine)
- **Title + Takeaway Subtitle Contract:** Every chart has a strict two-line header:
  - **Title** = *What is measured* (e.g., `Weekly Fee-Paying Transactions on IOTA`).
  - **Subtitle** = *1-sentence plain-English takeaway or scope note* — **zero database jargon, zero pipeline notes** (e.g., `Automated market activity drives 99% of volume; switch lens below to inspect real-world and DeFi apps.`).
- **Multi-Modal Progressive Tabs (`Chart` | `Breakdown` | `Table` | `Sources & Method`):** Keeps the default card ultra-clean while guaranteeing full institutional auditability 1 click away. On narrow mobile viewports, secondary tabs collapse cleanly without wrapping into multi-row button piles.
- **Data-First Minimalism:** Hairline horizontal gridlines only, no vertical gridlines, no heavy enclosing card-within-card borders.

### 3.2 Financial Times (Visual Vocabulary & Chart Doctor) & The Economist (Graphic Detail)
- **Question-First Chart Selection (FT Visual Vocabulary):** Pick the chart strictly by the analytical relationship (*Change over Time*, *Part-to-Whole*, *Ranking*, *Deviation/Contribution*), never by habit.
- **Direct Labeling Over Detached Legends:** Especially on mobile, forcing the eye to bounce between a color box at the bottom and a stacked slice in the middle destroys comprehension. Place the label and value **directly at the bar tip or inside the top summary pills** whenever possible.
- **Horizontal Bars & Vertical Small Multiples on Mobile:** Rotate categorical comparisons to horizontal bars on phones (labels read naturally left-to-right, never diagonally!). Collapse multi-panel grids into a clean vertical stack sharing the same scale or crisp min/max callouts in each panel header.

### 3.3 Stripe Dashboard, Linear Insights & Apple Stocks (Modern Analytical Surfaces)
- **Clean Default Curve + Crosshair on Demand:** Stripe and Linear display **one calm, high-contrast trend visual** per module with almost zero visual noise until the user hovers (Desktop) or scrubs (Mobile).
- **The Decoupled "Fixed Top Readout" Scrub Pattern (Apple Stocks / Robinhood / Stripe Mobile):**
  - *Why it matters:* Floating tooltips fail on touchscreens because the user's thumb covers the exact number they want to inspect (and on touch-drag, poorly guarded hover + touch handlers create **duplicate cursor/tooltip artifacts**).
  - *How it works:* As the user touches and drags horizontally across a chart, a single vertical crosshair snaps to the nearest day/week, and a **dedicated fixed readout strip directly above the chart** updates in place (`Dec 18 · 1.28M TX · +8.4% vs. prev week`). Lifting the finger returns cleanly to the default summary (`30D Total / Latest Complete Day`).
- **Inline Metric Formulas on Hover (Stripe):** Complex financial labels (*Net Volume*, *Churn*, *Real Yield*) carry a subtle dashed/dotted underline or tiny `ⓘ` icon that reveals the exact plain-language formula in 1–2 lines only when requested.

---

## 4. Actionable Pattern 1: The "Canonical L1 Questions" Hierarchy

What is actually most interesting to someone **new to IOTA** in the first 10 seconds — AND still immediately useful to an **IOTA veteran** checking in daily?

Synthesizing Dune's top chain dashboards, growthepie, ultrasound.money, and FT/OWID storytelling yields a strict **4-Layer Progressive Hierarchy** that stays **identical in logical order on Desktop and Mobile**:

### Layer 0 — First 10 Seconds (Above the Fold: *"Is IOTA alive, growing, and economically healthy right now?"*)

A newcomer does **not** start by asking about Move packages, Fisher exact formulas, or ABI field verification. They ask **3–4 intuitive questions**:

| # | Canonical Newcomer Question | Veteran Signal Inside the Same Metric | Real IOTA Anchor (`data/snapshot.json`, cutoff `2026-12-28`) | Strict Visual Budget |
| :- | :--- | :--- | :--- | :--- |
| **Q1** | **How busy is the network — and is it growing or shrinking?** | Fee-paying TX trend (excluding `0-fee` consensus noise) + `7D/30D` change | `38.03M` fee-paying TX in 30d (`~1.27M/day`) + `277.3K` everyday ecosystem TX (`~9.2K/day`) | **1 Hero KPI + Delta** (or Hero Chart) |
| **Q2** | **Where is that activity actually coming from?** | Concentration split: High-frequency market/oracle vs. Real-World vs. DeFi/Transfers | `99.3%` High-Frequency Trading/Oracles (`REAL Markets` + `Pyth Lazer`) vs. `0.7%` Real-World & DeFi apps | **1 Visual Composition Strip** (clickable segments) |
| **Q3** | **How is the IOTA supply changing — and does staking protect me?** | Net inflation vs. staking yield + fee burn offset | `+5.51%/yr` net supply growth · `+5.09%` real staking yield (`10.88%` nominal) · `0.39%` of new supply offset by fee burns (`3,025` burned vs. `767,000 IOTA/day` issued) | **1 Paired Monetary KPI** |
| **Q4** | *(Optional 4th slot)* **Are real-world businesses actually using it — or is capital flowing in/out?** | Active verified real-world deployments OR 30D Exchange Netflow | e.g., `10` active real-world deployments in 30D (`12` all-time, `14` tracked; `151.6K TX` / 30d) OR 30D Exchange Netflow in `IOTA` | **1 Secondary Pulse KPI** |

**Hard Layer-0 Guardrails (Derived From Benchmark Audit):**
- **Total KPI tiles above the fold:** **3 to 4 max** (down from competing Hero callouts + chapter cards + equation strips).
- **Total numbers above the fold:** **`≤ 18`** (versus `75` in the pre-Wave-7/9 baseline and still-crowded multi-card hero blocks on the live post-Wave-9 site).
- **Prose budget above the fold:** **1 single-sentence editorial verdict (`≤ 22 words`)** explaining the current state in plain English — zero multi-bullet walls of text.
- **Zero raw technical jargon at Layer 0:** Never show `PTB`, `ConsensusCommitPrologue`, `Fisher exact`, `Direct RPC`, or `cranks` unfiltered on the opening screen.

### Layer 1 — First Scroll Band (*"What drove transaction changes over recent weeks?"*)
- **Single Primary Visual Question:** *"How did network activity change over the last 4–12 weeks, and which building blocks caused the ups and downs?"*
- Shows the **time-series trend** paired directly with **driver attribution** (detailed in Pattern 2 below), plus a clean **1-line lens toggle** (`All Fee-Paying` | `Everyday Ecosystem (Excl. HFT)` | `Incl. System Noise`).
- **Second Scroll Band (Monetary Engine — ultrasound.money pattern):** Simple side-by-side visual of **New Supply Issued (`767,000 IOTA/day`) vs. Fees Burned (`3,025 IOTA/day`)** + the already-strong **Staker vs. Non-Staker Real Yield bar** (which the previous audit noted is the clearest didactic element on the site).

### Layer 2 — Click-to-Explore Breakdowns (*"Who are the biggest projects, apps, exchanges, or validators?"*)
- Triggered only when the visitor scrolls further, switches to a focused topic tab, or clicks a category/driver bar:
  - **Ranked Driver Cards / Compact Top-5 Tables** (e.g., Top Real-World projects, Top DeFi & Bridge apps, Top Exchanges by tracked `IOTA` balance, Top 10 Validators + Nakamoto decentralization indicator).
  - Each row shows at most **3–4 fields** (Name + plain-English 3-word role tag + Volume/Share + Weekly/30D Change). Clicking any row opens its clean **Project / Entity Dossier**.

### Layer 3 — On-Demand Deep Dive & Forensic Audit (*"Show me the proof, formulas, and raw contracts."*)
- **Collapsed by default** behind clear disclosure tabs/drawers (`Audit & Methodology`, `All 60 Validators`, `Deflation Simulator`, `2027–2028 Outlook`, `Unattributed Contracts Radar`, `Raw Move Packages & iotascan Links`).
- Serves veterans, journalists, and researchers with **zero loss of existing depth**, while keeping Layers 0–2 completely calm.

---

## 5. Actionable Pattern 2: Best Chart Types for *"Where Do Transactions Come From & How Did They Change Over Recent Weeks?"*

This is the single hardest visualization problem on IOTA Analyzer — and the one the user specifically highlighted.

### 5.1 Why Standard Crypto Charts Fail on IOTA's Data Distribution

Look at the actual 30-day mainnet distribution (`2026-11-29` → `2026-12-28`, `data/snapshot.json`):

```text
Total Raw Mainnet TX (30D): 94,770,037  (100.0%)
├── System Consensus Housekeeping (0 Fee) ..... 56,742,849  (59.9% of total)  [0 IOTA burned]
└── Fee-Paying Activity ....................... 38,027,188  (40.1% of total)  [75,066 IOTA burned]
    ├── Automated Market & Oracle (HFT) ....... 37,749,854  (99.3% of fee-paying)
    │   └── REAL Markets Perps + Pyth Lazer
    └── Everyday Ecosystem Activity ...........    277,334  ( 0.7% of fee-paying | ~9,244 TX/day)
        ├── Real-World Applications ...........    151,590  (54.7% of everyday)
        │   ├── TuringCerts ...................    148,133  (97.7% of real-world)
        │   └── TWIN, Jumbo Block, Orobo, TF...      3,457  ( 2.3% of real-world)
        ├── DeFi, Bridges & Wallet Transfers ..    122,051  (44.0% of everyday)
        │   └── Native transfers, LayerZero V2, Virtue VUSD, IOTA Punks, Pools Finance...
        └── Shared IOTA Frameworks (unattr.) ..      3,693  ( 1.3% of everyday)
```
*Note: Across 30D (`2026-11-29` → `2026-12-28`), `10` tracked real-world projects were active (`12` all-time, `14` tracked); TuringCerts accounted for `148,133 TX` (`97.7%`) and the other `9` active deployments totaled `3,457 TX` (`2.3%`).*

**Mathematical Reality:** A ratio of `56.7M : 37.7M : 0.28M` is a **200× scale gap** (and `12,000×` down to individual industrial pilots). Putting all buckets on one linear Y-axis makes everything below `REAL Markets` literally invisible. Putting them on a log-scale stacked bar is a classic data-viz crime (stacked bars CANNOT use logarithmic axes because segment heights no longer sum visually!).

### 5.2 Concrete Evaluation of 6 Chart Types (FT Visual Vocabulary × Dune × growthepie)

| Chart Pattern | What Question It Answers Best | Handles IOTA's 200× Scale Skew? | Mobile Ergonomics (`390px`) | Verdict for IOTA Analyzer |
| :--- | :--- | :--- | :--- | :--- |
| **1. Absolute Stacked Bar (Weekly/Daily)** | *"How big was total activity each week, and what were the main pieces?"* | **Only inside a matched scale lens** (works great once System Noise & HFT are separated via lens toggle). | **Strong** if capped at `4–5` series + `12–16` weekly bars (daily 90-bar stacks get too thin on phones). | **USE as primary chart — WITH a mandatory 2-lens switch** (*All Fee-Paying* vs. *Everyday Apps Excl. HFT*). |
| **2. 100% Normalized Stacked Area / Bar** | *"How did the market share / mix shift over recent weeks?"* | **No for mixed scales** (`99.3%` still crushes `0.7%`), **Yes inside Everyday Ecosystem** (clearly shows Real-World vs. DeFi/Bridge share shifting week by week). | **Moderate:** Good as a secondary `% Share` toggle on the stacked bar, bad as the only view (hides whether total volume doubled or halved!). | **USE only as an optional `Volume | % Share` toggle** on the Everyday Ecosystem stacked bar. |
| **3. Small Multiples (Faceted Category Panels)** | *"Did Real-World, DeFi, Transfers, and Market Activity each rise or fall independently over the last 8 weeks?"* | **EXCELLENT!** Each category gets its own independent Y-axis scale + clear weekly delta badge (`+18%` / `−6%`), solving the `200×` skew completely without log-scale distortion. | **EXCELLENT!** Collapses cleanly into a 1-column vertical stack of compact spark-bars (The Economist / FT gold standard). | **HIGHEST-CLARITY PATTERN** for showing all 4–5 building blocks side-by-side without hiding smaller growing sectors. |
| **4. Period-over-Period Waterfall / Diverging Driver Bar** | *"Why did transactions rise/drop by +X% over the last 2 weeks? Which exact protocol caused it?"* | **Good within each lens** (e.g., `+420K REAL Markets`, `+12K LayerZero`, `−8K TuringCerts`). | **Use Horizontal Diverging Bars**, NOT vertical staircase waterfalls (vertical staircases break at `390px`). | **USE as a compact "What Moved This Week?" companion strip** right below the main trend chart. |
| **5. Ranked Driver Bars + Click-to-Filter Time Series** | *"Who are the top 5 drivers right now, and how did THIS specific driver trend?"* | **EXCELLENT!** Clicking any ranked row (*REAL Markets*, *TuringCerts*, *LayerZero V2*, *Jumbo Block*) isolates its trend line above at its own native scale. | **EXCELLENT!** Tap a clean ranked row (Name + 1-line role + Bar + 7D delta) → chart above updates or opens project dossier. | **ESSENTIAL INTERACTION LAYER** — creates the exact "zoom into any building block" flow the user described. |
| **6. Donut / Treemap (Static Snapshot)** | *"What is the current snapshot share across categories?"* | **Poor across cliffs** (a `0.7%` slice is unclickable on mobile), **Good inside one tier** (e.g., Real-World share with `Excl. TuringCerts` toggle). | **Treemaps get cramped at `390px`;** horizontal proportional bar ("Marimekko / Segmented Composition Strip") beats pie/donut on mobile every time. | **REPLACE Donuts with a 1-row Segmented Composition Bar** for Layer 0/1; keep Treemap/Donut only as optional Layer 2 views. |

### 5.3 The Recommended "Two-Step Decomposition" Pattern (Best of growthepie + FT + Dune)

To deliver the user's exact desired mental model (*"cleanly see transaction changes over recent weeks → understand the building blocks behind them → drill deeper into any piece"*), pair **two synchronized components** instead of one overloaded chart:

1. **Top Component — Clean Weekly Activity Chart with 2-Position Lens Switch:**
   - **Default View (Weekly Bars, trailing 8–12 complete weeks, or Daily 30D toggle):** Shows **Fee-Paying Activity** (zero-fee consensus housekeeping explicitly excluded by default, noted in a subtle 1-line toggle chip: `System Housekeeping hidden · 59.9% ⓘ`).
   - **Clean Lens Switch (right in the chart header):**
     - `All Fee-Paying` *(shows the full macro picture: Automated Market/Oracle vs. Everyday Ecosystem)*
     - `Everyday Ecosystem (Excl. HFT)` *(magnifies Real-World Apps, DeFi & Bridges, Wallet Transfers, and Shared Frameworks into crisp stacked weekly bars with max `4` color-coded segments + `Other`!)*
   - **Why Weekly Bars by Default (with Daily `30D` option):** On both Desktop and Mobile (`390px`), `8–12` weekly stacked bars have generous bar width (`18–24px` on mobile), readable direct labels, and instantly answer *"how did it change over recent weeks?"* without daily weekend/batch jitter.

2. **Directly Below — Interactive "Building Blocks" Strip (Small Multiples OR Ranked Driver Cards):**
   - Breaks the activity into **4 plain-language building blocks** (strictly `≤ 4–5` blocks!):
     1. **Automated Trading & Price Feeds** *(REAL Markets + Pyth Lazer — high-frequency fee-paying)*
     2. **Real-World Applications** *(Certificates, Supply Chain, Industrial Sensors)*
     3. **DeFi, Bridges & NFTs** *(LayerZero, Pools, Virtue, Swirl, TokenLabs)*
     4. **Wallet Transfers & Staking** *(Standard `IOTA` sends, staking actions & unattributed apps)*
     *(Plus an optional muted pill/footer row for **Network Housekeeping (0 Fee)** so veterans see the full `94.8M` reconciliation without distorting user charts.)*
   - Each building block card displays **only 4 elements**: Plain Name · Current Period Volume · `WoW / 30D` % Change · Mini 8-week trend spark-bar (each on its own honest Y-scale!).
   - **Click / Tap Behavior (Progressive Drill-Down):** Clicking any building block smoothly filters/isolates that block in the chart above and reveals its **Top 5 Named Contributors + "Other"** directly underneath (e.g., clicking *Real-World Applications* immediately reveals `TuringCerts`, `TWIN`, `Jumbo Block`, `IOTA Trade Finance`, `ObjectID`, plus an `Excl. TuringCerts` toggle). Clicking a named contributor opens its full Project Dossier.

**Visual Guardrails for This Pattern:**
- **Series Cap:** Never exceed **4–5 colored categories + 1 muted grey `Other`** in any stacked chart.
- **Color Discipline:** Assign one fixed semantic color per category across the entire site (e.g., Deep Slate/Navy for Automated Market/Oracle, Emerald for Real-World Applications, Cobalt for DeFi & Bridges, Soft Grey for Transfers/Other, Faint Crosshatch/Light Grey for 0-Fee Housekeeping). Never reuse the same color for two different concepts across tabs.

---

## 6. Actionable Pattern 3: Explaining Technical Concepts On Demand (Zero Walls of Text)

The user explicitly wants **zero walls of text** and **zero unexplained insider terms** (citing **"cranks"** for Real Markets as a prime failure where even an engaged user has no idea what the word means).

Benchmarking **Stripe**, **Our World in Data**, **L2BEAT**, **ultrasound.money**, and WCAG **toggletip** accessibility standards yields a strict **3-Step Terminology Filter** and an exact **Desktop + Mobile Interaction Spec**.

### 6.1 The 3-Step Terminology Filter (Before Writing Any Tooltip!)

| Filter Step | Rule | Concrete IOTA Example |
| :--- | :--- | :--- |
| **Step 1: Delete or Rename Insider Slang** | Never put developer/protocol jargon in a primary UI label and "fix" it with a tooltip. If a plain English phrase is clearer and accurate, **replace the visible label**. | `"Cranks"` → **`Automated Order-Book Updates`** (with optional tooltip noting developers call these *cranks*); `"PTB"` → **`Transaction`** (or `Bundled Transaction`); `"ConsensusCommitPrologue"` → **`Network Housekeeping (0 Fee)`**; `"Shared-Rail Attribution"` → **`Verified App Activity (via Shared IOTA Tools)`**. |
| **Step 2: Attach On-Demand Explainers to Essential Domain Terms** | Only terms a user *benefits* from learning (e.g., *Real Staking Yield*, *Fee Burn*, *Epoch*, *Sponsored Transactions*, *TVL*, *Nakamoto Coefficient*) stay in the UI — each paired with a subtle on-demand explainer. | `Real Staking Yield` *(dotted underline)* → *"Your actual purchasing-power gain from staking after subtracting new `IOTA` inflation."* |
| **Step 3: Move Engineering Methodology to Layer 3** | Pipeline script names (`salus_trades.py`), SQL queries, ABI fields (`plant, prev, from_ms`), and RPC vs. DefiLlama mechanics NEVER appear in Layer 0–1 prose or tooltips — they belong inside a collapsed **`How we verify this ▸`** drawer. | Keeps project dossiers and DeFi pages scannable in 5 seconds while preserving 100% forensic credibility. |

### 6.2 Exact Desktop Hover vs. Mobile Tap Specification

| Dimension | Desktop (`hover: hover` + Keyboard) | Mobile (`pointer: coarse`, `390×844`) |
| :--- | :--- | :--- |
| **Visual Signifier** | Subtle **1px dotted bottom border** (`border-bottom: 1px dotted #94A3B8`) directly under the term (distinct from solid hyperlinks!) — OR a quiet inline `ⓘ` button (`14px`) on metric card titles. Never bright badge clutter. | Exact same dotted underline / `ⓘ` icon, wrapped in a native `<button type="button">` with an invisible **minimum `44×44px` tap target** padding so fingers never miss. |
| **Trigger Interaction** | Opens smoothly on **hover (`120ms` delay to prevent accidental flicker while moving the mouse)**, **keyboard `Focus` + `Enter/Space`**, OR **click** (clicking pins it open until `Esc` or outside click). | Opens strictly on **explicit tap** (never on touch-scroll!). Dismisses via **backdrop tap**, **swipe down**, or **`✕` button**. |
| **Presentation Container** | Compact **floating popover card** (`max-width: 280px`, crisp `1px` border, subtle shadow, smart viewport edge-flip so it never clips off-screen). | **Non-blocking Bottom Sheet** sliding up cleanly from the bottom thumb zone (`max-height: 40vh`, full viewport width, generous `16px–20px` padding, high contrast). *Why:* Floating popovers clip at `390px` edges and sit under thumbs; bottom sheets read effortlessly with zero horizontal overflow. |
| **Copy Budget & Rule** | **Strict 2-part micro-structure (`≤ 25–30 words` max):**<br>1. **Term Title** (plain name + optional technical alias in brackets, e.g., *Automated Updates ("Cranks")*)<br>2. **1–2 plain sentences** (*what it means in practice + why it matters here*). **Zero circular jargon** (never define a crypto term using two other crypto terms!). Optional 1-line formula or `"Read methodology →"` link for veterans. | Identical concise text — never a scrolling essay inside a bottom sheet. |
| **Accessibility (`ARIA`)** | Semantic `<button aria-expanded="false" aria-controls="tip-id">` (**Toggletip** pattern, not `title=""` attribute!). Announces cleanly to screen readers and dismisses on `Escape`. | Same semantic button + focus management; does **not** lock page scroll unless opened deliberately, and restores focus cleanly on close. |
| **Gesture Isolation (CRITICAL)** | Hover popovers live strictly on text/headers outside the SVG plot area, never competing with the chart crosshair hover. | **Zero overlap with chart touch scrubbing:** Term buttons live in card headers/labels *above* or *below* the SVG canvas — never inside the scrubbable plot rectangle. Chart scrubbing strictly uses the **Fixed Top Readout Bar** (Apple Stocks / Stripe pattern), so there is **never** a floating tooltip colliding with either a user's finger or a glossary sheet! |

---

## 7. Concrete Anti-Patterns to Avoid (Desktop & Especially Mobile)

Synthesizing documented failures across Dune dashboards, Wall Street-style crypto terminals, mobile fintech apps, and IOTA Analyzer's own December 2026 audit yields **10 concrete anti-patterns** to ban from the redesign:

| # | Anti-Pattern | What It Looks Like in Practice | Why It Fails (Especially on Mobile) | Hard Design Rule to Prevent It |
| :- | :--- | :--- | :--- | :--- |
| **1** | **Airplane Cockpit Above the Fold** | Opening the homepage directly into stacked KPI strips, callout grids, and prose blocks before the first chart (e.g., `75+` numbers / `416` words in the pre-Wave-7/9 audit; still `274` words in the live post-Wave-9 Overview Hero out of `978` total per `01`). | Newcomers bounce in 5 seconds because they see zero clear starting point; mobile users scroll multiple screens just to pass competing summary widgets. | Cap Layer 0 at **1 single-sentence thesis + 3–4 KPIs + 1 primary visual** (`≤ 18` numbers above the fold). |
| **2** | **Scale-Crushing Single Stacked Chart** | Plotting `56.7M` consensus noise, `37.7M` HFT, and `277K` everyday apps on one linear stacked area/bar. | Smaller but strategically vital sectors (`Real-World`, `DeFi`) shrink to `< 0.3px` and vanish completely, misleading newcomers into thinking nothing else exists. | Always separate scale tiers via a **Lens Toggle** (*All Fee-Paying* vs. *Everyday Apps*) or **Small Multiples** with independent scales. |
| **3** | **Rainbow Spaghetti (`>5` Colored Series)** | Stacking 10–15 individual protocols or tokens in neon colors with a 3-row legend below. | On `390px` screens, the legend takes more height than the chart and nobody can match 12 colors to 2px-wide slivers. | Hard cap: **4–5 colored categories + 1 neutral grey `Other`**. Put individual protocols in the clickable ranked list below. |
| **4** | **Floating Tooltips + Dual Touch Selectors on Mobile** | Reusing desktop mouse-hover floating tooltips on touchscreens, or binding both `click`/`touchstart` and `touchmove`/`pointermove` selectors without clearing the other. | Fingers cover floating tooltips ("fat finger" occlusion), accidental touch-drags lock vertical page scrolling, and duplicate selectors appear simultaneously on tap+drag. | On touch charts, **disable floating popups completely**. Render **1 single crosshair** driven by unified `Pointer Events` updating a **Fixed Top Readout Strip** above the chart; require deliberate horizontal intent (`dx > dy`) before claiming the gesture so vertical scrolling stays silky-smooth. |
| **5** | **Stacked Mobile Chrome Eating Viewport Height** | Multi-row telemetry tickers + main tab strip + section jump pills stacked atop a `844px` phone screen (reached `196–251px` in the pre-Wave-7/9 audit; reduced to `81–118px` post-Wave-9 per `01`, yet still crowds entry when paired with sub-tab bars). | Leaves too little vertical height for the opening visual, clips tab labels mid-word, and makes mobile entry feel cramped before scrolling begins. | Keep mobile top chrome **≤ 96px total** (compact brand + language/menu bar + clean scrollable/bottom nav; move secondary telemetry into a quiet collapsible status pill or footer). |
| **6** | **Uncollapsed 60-Row Tables & Endless Mobile Scroll** | Rendering full validator, exchange, or forensic tables (6–8 columns wide) expanded by default. | Forces horizontal overflow or stretches pages to extreme scroll depths (`14–19×` pre-Wave-7/9; still **`7.6×–13.1×`** screens on live post-Wave-9 mobile per `01`). | Default to **Top 5–8 rows** with a `"Show all N"` expander. On mobile (`< 640px`), switch tables to **stacked 2-line list cards** (max 3 data points visible per row; tap row to expand details). |
| **7** | **Wall-of-Text Inline Methodology & Developer Internals** | Putting SQL query descriptions, Python filenames, ABI struct names, and hex contract addresses in prominent boxes near the top of project pages. | Instantly alienates non-engineers and buries the actual human story (like a real German industrial plant running at 100% uptime) below the fold. | Ban developer/pipeline internals from Layers 0–2. Place all methodology, hex IDs, and verification notes inside a collapsed **`Verification & Methodology ▸`** drawer at Layer 3. |
| **8** | **Jargon Explained With More Jargon** | Defining `"PTB"` as *"an atomic Move programmable transaction block invoking shared object mutations."* | Creates a recursive dead end where newcomers still have to Google three words in the definition. | Enforce the **Plain-English Substitution Test**: every visible label and tooltip must make sense to a smart non-crypto engineer (*Nachrichtentechnik* / analytical background) on first read without external lookup. |
| **9** | **Orphaned Numbers Without Direction or Denominator** | Showing `"3,025 IOTA burned/day"` or `"151,590 TX"` alone without saying if that is up/down or what it compares to. | A newcomer cannot tell whether `3,025 IOTA/day` is huge or tiny until they see it beside `767,000 IOTA/day` issued (`0.39%` offset). | Every KPI tile must pair the **value** with **1 contextual anchor** (a `%` period delta, a `%` share, or a `vs.` denominator). |
| **10** | **Additive Feature Creep Without Information-Architecture Pruning** | Adding every new analysis wave (new simulator, alert strip, second KPI row, inline copy of a deep-dive page) straight onto the primary tab. | Duplicates metrics across tabs, creates conflicting totals (e.g., shared-rail double counting confusion), and destroys whitespace discipline. | Enforce a strict **One-Home Rule + Page Height Budget**: every deep dataset has **one** canonical home (linked via a clean 1-line teaser from Overview, never duplicated inline), and primary tabs target **`≤ 3.5×` Desktop viewport height** in their default collapsed state. |

---

## 8. Synthesis Checklist for Downstream Design (`@ux-flow-designer`, `@visual-critic`, `@architect`)

To turn this industry benchmark directly into the IOTA Analyzer redesign and Wave-2 Blind A/B Arena rounds:

1. **Test Layer-0 Radical Simplicity:** Benchmark `3–4` KPIs + `1` single-sentence thesis + `1` hero visual (`≤ 18` numbers above the fold) against denser layouts — verify whether newcomers understand *"What is happening on IOTA right now?"* in **under 10 seconds** on both `1440×900` and `390×844`.
2. **Test the 2-Step Transaction Driver Visual:** Compare **Stacked Weekly Bars + Lens Switch (`All Fee-Paying` | `Everyday Apps`)** against **Small Multiples (4 independently scaled building-block panels)** and **Ranked Driver Strip + Click-to-Isolate Chart** using real `data/snapshot.json` figures (`56.7M` housekeeping / `37.7M` market HFT / `277K` everyday apps).
3. **Adopt the ultrasound.money Monetary Frame:** Present supply/inflation as one unmistakable visual balance (**`767,000 IOTA/day` Issued vs. `3,025 IOTA/day` Burned → `+5.51%/yr` Net Growth · `+5.09%` Real Staking Yield**), keeping the Deflation Simulator and 60-validator table collapsed at Layer 3.
4. **Ship Strict Mobile Touch Discipline:** Implement the **Apple Stocks / Stripe Fixed Top Readout Strip** (single unified crosshair, zero floating hover popups on touch) alongside **Dotted-Underline Toggletips** (`Desktop hover popover` → `Mobile non-blocking bottom sheet`) after renaming insider slang like *"cranks"* directly into plain English.
5. **Respect the `IOTA` Invariant & Coverage Honesty:** Follow L2BEAT and growthepie by keeping `"Unattributed / Other"` explicitly visible and auditable at Layer 2–3, and expressing every native token value exclusively in **`IOTA`**.
