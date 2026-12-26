# IOTA Analyzer — Phase-1 Design Decisions & Analytical Framing

**Arena Batch:** `iota-analyzer-phase1-v1` (6/6 HTML/CSS + SVG rounds locked)  
**Locked Date:** 2026-12-11  
**Status:** Frozen for Phase-2 Assembly & Production Frontend  
**Reference Architecture:** [`docs/architecture.md`](./architecture.md)

---

## 1. Locked Visual System & Design Tokens (R06 Winner: Option A)

Winner: **`r06-pure-swiss-paper-cobalt`** (*Pure Swiss Paper + 2px Cobalt Editorial*).

| Token Category | Token / Value | Role & Usage |
| :--- | :--- | :--- |
| **Canvas Background** | `#FFFFFF` | Pure Swiss paper surface; zero tinted cards or dark-mode neon gradients. |
| **Primary Ink** | `#000000` | Headings, primary tabular numerals, axis labels, and active states. |
| **Hairline Rules** | `#E2E2E2` (`1px solid`) | Grid dividers, ledger row separators, and panel boundaries. |
| **Primary Accent** | `#1E40AF` (`2px` Cobalt) | Structural active indicators, top rules, primary signal series, and key callouts. |
| **Corner Radius** | `0px` | Strict Swiss editorial geometry across all containers, badges, bars, and inputs. |
| **Editorial Sans** | `IBM Plex Sans` (`300`, `400`) | Section headings, prose explanations, and calm navigation labels. |
| **Numeric / Telemetry Mono** | `IBM Plex Mono` | All metrics, timestamps, addresses, percentages, and tabular tables (`tabular-nums`). |
| **Annotation Mono** | `Courier Prime` | Methodological footnotes, equations, and source-attribution tags. |
| **Native Unit Invariant** | `IOTA` only | Strictly whole `IOTA` on every axis, KPI tile, tooltip, table, and export. Metric-prefixed multiples and sub-unit aliases are prohibited. |

---

## 2. Phase-1 Round-by-Round Decisions Summary

| Round | Component Scope | Locked Winner | Key User Refinement / Spec |
| :--- | :--- | :--- | :--- |
| **R01** | Header & Navigation | **Option A** (`r01-dual-rail-telemetry`) | Dual-Rail Telemetry + Hairline Nav. **Refinement:** Make top telemetry KPIs slightly smaller and calmer. |
| **R02** | Monetary KPI Strip | **Option C** (`r02-micro-spark-ledger`) | 5-Col Micro-Spark Ledger + Net Issuance Equation (`Rewards − Burn = Net Issuance`). |
| **R03** | Signal vs. Noise | **Option B** (`r03-dual-scale-tufte`) | Dual-Scale Tufte Precision Chart. **Critical Refinement:** Only 0-fee Consensus/System TXs are noise; all fee-paying PTBs are value-bearing economic activity attributed by source. |
| **R04** | Real-World Adoption & Package Attribution | **Option C** (`r04-compact-spark-sponsor-matrix`) | Compact Matrix + Inline 7d Sparklines + Gasless Sponsor Meter. Neutral badges (`[ HFT · FEE-PAYING ]`, never `[ BOT-HEAVY ]`). |
| **R05** | Exchange Inflows / Outflows & Netflow | **Hybrid C + B** | Combines **Option B** (14-day Netflow Stem Plot) + **Option C** (Unified Mirror-Flow Balance Table with Reserve Bars). |
| **R06** | Canvas, Typography & Accent | **Option A** (`r06-pure-swiss-paper-cobalt`) | Pure `#FFFFFF` canvas, `#000000` ink, `#E2E2E2` hairlines, `IBM Plex Sans 300/400` + `IBM Plex Mono` + `Courier Prime`, `2px` Cobalt `#1E40AF`. |

---

## 3. Detailed Component Specifications

### R01 — Header & Navigation (`r01-dual-rail-telemetry`)
- **Layout:** Two-tier Swiss hairline header:
  - **Upper Rail (Telemetry Bar):** Compact, live mainnet status strip (Epoch ID, Spot Reference Price, Network TPS / Fee-Paying PTB share, Last Updated UTC).
  - **Lower Rail (Primary Navigation):** Clean horizontal hairline navigation with `2px` Cobalt `#1E40AF` active underline.
- **Locked Refinement:** Reduce font size, contrast weight, and vertical padding of the upper telemetry KPIs so they read as calm, subordinate instruments rather than competing with the primary monetary ledger below.

### R02 — Monetary KPI Strip (`r02-micro-spark-ledger`)
- **Layout:** 5-column equal-width ledger separated by `1px` `#E2E2E2` vertical hairlines, anchored directly above or alongside the explicit **Net Issuance Equation** (`Epoch Rewards − Gas Burn = Net Issuance`).
- **Visual Idiom:** Inline SVG micro-sparklines per column showing 7-epoch trajectory alongside tabular `IOTA` values, Burn/Issuance ratio, Annualized Net Inflation, and Fisher-adjusted Real Staking Yield.

### R03 — Signal vs. Noise & Fee-Paying Economic Attribution (`r03-dual-scale-tufte`)
- **Locked Analytical Principle:**
  > *"Everything that pays gas fees has economic value — do NOT sort out REAL Markets or Pyth as 'noise'; show transparently where fee-paying transactions come from. Only zero-fee Consensus / System transactions are noise."*
- **Formalized 2-Tier + 3-Source Economic Taxonomy:**
  1. **Protocol Noise (0 Fee):**
     - `ConsensusCommitPrologue` + `RandomnessStateUpdate` (~62% of raw mainnet transactions).
     - Pays zero gas fee; purely validator consensus and protocol housekeeping.
  2. **Fee-Paying Economic Activity (100% Value-Bearing PTBs), attributed transparently by source:**
     - **Source 1 — HFT Perps & Oracles:** `REAL Markets` (primary & secondary perpetuals orderbooks), `Pyth Lazer`, `Pyth Core`. Legitimate fee-paying volume and the network's primary gas-burn driver. Always tagged neutrally as **`[ HFT · FEE-PAYING ]`** — never `[ BOT-HEAVY ]` or `noise`.
     - **Source 2 — Real-World & Enterprise:** `IOTA Notarization`, `IOTA Identity`, `IncucaiID`, `TuringCerts`, `TWIN`, `TLIP`, `ObjectID`, `Salus`, `Seedlot`, `Bolt.Earth`, plus transparent pre-mainnet/ecosystem watchlists (`Orobo`, `Siemens`, `GLEIF`, `Jumbo Block`).
     - **Source 3 — DeFi, Bridge & Native:** `Pools Finance`, `Virtue`, `Swirl`, `TokenLabs`, `LayerZero USDT0`, `IOTA Names`, native staking and `IOTA` transfers.
- **Dual-Scale Tufte Precision Chart Justification:**
  - High-frequency perpetuals settlement and oracle feeds generate orders of magnitude more daily transactions than enterprise notarization or credential issuance.
  - Plotting both on a single linear Y-axis visually flattens Real-World & Enterprise growth into an unreadable baseline.
  - The Dual-Scale Tufte layout resolves this honestly without discarding fee-paying volume: the **primary scale** renders total Fee-Paying Economic Activity (broken down by source, with Protocol Noise separated cleanly), while a **dedicated secondary / zoomed scale** renders Real-World & Enterprise activity at full visual resolution.

### R04 — Real-World Adoption & Package Attribution (`r04-compact-spark-sponsor-matrix`)
- **Layout:** High-density tabular matrix with:
  - Entity name, category, and neutral status/type badge (`[ REAL-WORLD ]`, `[ SHARED RAIL ]`, `[ WATCHLIST ]`, `[ HFT · FEE-PAYING ]` — strictly banning dismissive `[ BOT-HEAVY ]` labels).
  - Inline 7-day SVG activity sparkline per entity.
  - **Gasless Sponsor Meter:** Visualizes gas-sponsored transaction share, distinguishing chain-wide sponsored PTBs (which include `REAL Markets` sequencer sponsorship) from non-HFT organic/enterprise gas sponsorship.
  - Explicit shared-rail dependency notes (`IncucaiID` → `IOTA Notarization` + `IOTA Identity`; `GLEIF vLEI` → `IOTA Identity` + `IOTA Hierarchies` + `TWIN`) with zero fabricated tenant percentages.

### R05 — Exchange Inflows / Outflows & Netflow (**Hybrid C + B**)
Combines the two highest-rated exchange-flow idioms into a single cohesive module:
1. **Top Visual — 14-Day Netflow Stem Plot (from Option B):**
   - Vertical stems anchored to a crisp `0 IOTA` horizontal baseline showing daily aggregate netflow across verified exchanges.
   - Immediately exposes directional accumulation (net outflow from exchanges) vs. sell-side supply buildup (net inflow to exchanges) with minimal ink.
2. **Bottom Ledger — Unified Mirror-Flow Balance Table with Reserve Bars (from Option C):**
   - Per-exchange tabular rows showing verified liquid balance (`IOTA` and USD), horizontal reserve-share bar, and mirrored Inflow / Outflow flow bars.
   - Mandatory honest coverage footer: verified vs. `seed_pending` exchange counts (`2 verified / 6 pending`), tracked coverage percentage of circulating `IOTA`, explicit exclusion of validator staking pools (including Binance validator `0x6dc06b...`), and hot↔cold / deposit-sweep accounting notes.

---

## 4. Non-Negotiable Frontend & Content Guardrails

1. **Strict `IOTA` Unit Discipline:** Zero occurrences of sub-unit aliases or metric-prefixed multiples in UI labels, chart axes, tooltips, or documentation.
2. **Neutral Economic Terminology:** Never label fee-paying protocols (`REAL Markets`, `Pyth`) as `noise` or `bot-heavy`. Reserve `Protocol Noise` strictly for zero-fee Consensus / System transactions.
3. **Swiss Editorial Restraint:** Maintain `#FFFFFF` canvas, `0px` corner radius, `#E2E2E2` `1px` hairlines, and `2px` Cobalt `#1E40AF` accents. Avoid drop shadows, glassmorphism, or decorative gradients.
4. **Honest Attribution Disclosures:** Always surface shared-rail overlaps, watchlist status, DefiLlama TVL gaps, and CEX tracked-supply coverage ratios inline next to headline figures.

---

## Phase 2 Locked Architectural & Interaction Decisions

**Arena Batch:** `iota-analyzer-phase2-v1` (3/3 assembly & interaction rounds locked)  
**Locked Date:** 2026-12-11  
**Status:** Frozen for Production Static Frontend (`web/`)

### 1. R01 — Full-Page Layout (`All Weak` — Tag: `Too dense / crowded`)
- **User Feedback:** *"Too much happening on one screen. Separate cleanly, much more whitespace and clarity — opening the site should not overwhelm."*
- **Architectural Rule Locked:** Generous Swiss editorial whitespace (`max-width: 1240px`, `48px` outer padding, `56–72px` vertical band spacing) and **strict 5-tab separation**:
  - **`Overview`** — Calm landing page: ONLY the Monetary 5-Col Micro-Spark Strip + Dual-Scale Fee-Paying vs. Consensus Chart + 3 quiet 1-line jump links; **NO walls of tables**.
  - **`Real World`** — Dedicated deep-dive using winning `P2-R03-B`.
  - **`Exchanges`** — Dedicated deep-dive using winning `P2-R02-B` + interactive `TOTAL` / per-exchange master-detail.
  - **`Monetary & Staking`** — Dedicated deep-dive with 7-epoch charts, Deflation Reality Check simulator, and 60-validator Nakamoto table.
  - **`DeFi & Market`** — Dedicated deep-dive with transparent `$1.80M` adjusted TVL vs. `$331K` DefiLlama gap, stablecoins, and CEX perp OI/funding.

### 2. R02 — Exchange Hybrid (`Winner: Option B` — `p2-r02-side-by-side-42-58`)
- **Layout:** Asymmetric 42% / 58% side-by-side desktop composition pairing the Netflow Stem Plot on the left with the Unified Mirror-Flow Balance Table on the right.
- **Interactive Refinement Locked:** Add a clickable **`TOTAL (All Verified Exchanges)`** master row at the top of the right-hand Mirror-Flow table (selected by default). Clicking **`TOTAL`** or any individual exchange row (`KuCoin`, `Gate.io`) dynamically updates the left 42% 14d/30d Netflow Stem Plot + 7d Cumulative overlay to display that selection.

### 3. R03 — Real-World & Fee Attribution (`Winner: Option B` — `p2-r03-sector-scorecard-segmented`)
- **Layout:** 4-Card Sector Scorecard + Grouped Real-World / HFT Fee-Paying / Watchlist Ledger.
- **Locked Components:** Inline sparklines, gasless sponsor meters, neutral `[ HFT · FEE-PAYING ]` badges, and honest `Last Active` dates across every tracked entity.

---

## Phase 3 Locked Editorial Flow & Visual Craft Decisions (`iota-analyzer-phase3-flow-v1`, 2026-12-26)

**Arena Batch:** `iota-analyzer-phase3-flow-v1` (8/8 editorial flow, visual craft & progressive-disclosure rounds locked)  
**Locked Date:** 2026-12-26  
**Status:** Frozen for Wave-7 Site-Wide Progressive Editorial Overhaul (`web/`)  
**Reference UX Audit:** [`docs/ux-flow-review-2026-12.md`](./ux-flow-review-2026-12.md)

### 1. Phase-3 Round-by-Round Winners Summary

| Round | Component / Flow Scope | Locked Winner | Spec & Editorial Principle |
| :--- | :--- | :--- | :--- |
| **R01** | Hero Artwork Direction | **Option B** (`hero-art-monolith`) | Architectural White Monolith & Cobalt Plane (`web/assets/hero-monolith.jpg`) — quiet museum-grade architectural minimalism matching pure `#FFFFFF` paper & `#1E40AF` Cobalt. |
| **R02** | Landing Composition | **Option B** (`magazine-cover-panorama`) | Full-bleed `16:5` Panorama Hero + Centered Editorial Headline + 3 Economist-style Chapter Cards introducing visitors calmly before any dense tables. |
| **R03** | Progressive Disclosure Flow | **Option C** (`numbered-chapter-report`) | Numbered Editorial Chapter Report (`01`–`04`): 1 clear plain-language thesis on the left paired with 1 crisp visual on the right, separated by generous `72–88px` vertical breaks. |
| **R04** | Navigation & Wayfinding | **Option A** (`minimal-5tab-breadcrumbs`) | Minimal 5-Chapter Topbar (`Start`/`Overview`, `Real World`, `Monetary`, `DeFi & Markets`, `Exchanges & Net`) + Calm Breadcrumb & Subpage Bar — preserving 100% of all 18 legacy `#hash` routes! |
| **R05** | Metric Explainers & Methodology | **Option B** (`collapsible-methodology`) | 1-sentence plain-language Takeaway Headline above charts + collapsible `'How to Read / Wie liest man diese Grafik?'` drawer across all 18 views. |
| **R06** | Deep-Dive Subpage Opener | **Option C** (`split-context-hero-chart`) | Split Context Subpage Opener: 3 plain-language key facts on the left paired with 1 dominant gallery hero chart (`renderCompactHeroChart`) on the right. |
| **R07** | Project Dossier Flow | **Option A** (`story-banner-to-ledger`) | 3-Stage Project Dossier Story Flow: (1) Editorial Banner + Case Study → (2) Live Proof / Activity Timeline → (3) Individual Trades / Ledger + collapsed bottom Attribution/ABI drawer. |
| **R08** | Visual Density & Paper Rhythm | **Option A** (`ultra-airy-gallery`) | Ultra-Airy Gallery Paper: `#FFFFFF` canvas, `max-width: 1160px`, `72–88px` section breaks, open `#E2E2E2` hairlines, zero closed card boxes, larger calm typography (`>= 12px` labels / `15px` prose). |

### 2. Phase-3 Visual Assets & Delivery Standards
- **Optimized Static Plates (`web/assets/`):**
  - `web/assets/hero-monolith.jpg` — Primary `R01-B` / `R02-B` landing panorama plate (`1600×900`, progressive JPEG, `< 140 KB`).
  - `web/assets/hero-salus-minerals.jpg` — `R07-A` Editorial dossier banner plate for `#project/salus-platform` (`1600×900`, progressive JPEG, `< 140 KB`).
  - `web/assets/hero-jumboblock.jpg` — `R07-A` Swiss water-engineering dossier banner plate for `#project/jumbo-block` (`1600×900`, progressive JPEG, `< 150 KB`).
  - `web/assets/hero-trade-finance.jpg` — `R07-A` Swiss trade-provenance dossier banner plate for `#project/iota-trade-finance` / `#project/twin-immutable-proof` (`1600×900`, progressive JPEG, `< 150 KB`).
- **CDN Caching (`web/_headers`):** `/assets/*` served with `Cache-Control: public, max-age=604800, immutable` and `X-Content-Type-Options: nosniff`.
- **Non-Negotiable Carry-Over Invariants:** Strict `IOTA`-only native units across all prose, charts, captions, and tooltips; neutral `[ HFT · FEE-PAYING ]` taxonomy (only 0-fee Consensus = Noise); complete 24h UTC days only; full EN + DE parity; zero broken legacy `#hash` links across all 18 views.

---

## Phase 4 Locked Interactive Overview Hero Decisions (iota-analyzer-phase4-hero-v1, 2026-12-26)

**Arena Batch:** `iota-analyzer-phase4-hero-v1` (3/3 interactive Overview Hero architecture, guidance & default data-story rounds locked)  
**Locked Date:** 2026-12-26  
**Status:** Frozen for Wave-7B Production Interactive Overview Hero (`web/`)

### Phase-4 Round-by-Round Winners Summary

| Round | Component / Hero Scope | Locked Winner | Spec & Interactive Behavior |
| :--- | :--- | :--- | :--- |
| **R01** | Interactive Hero Architecture | **Option A** (`monolith-annotated-callouts`) | Centered `web/assets/hero-monolith.jpg` with **4 interactive Swiss optical crosshair pins**, crisp `1px` SVG leader lines, and **4 live translucent telemetry cards** with micro-SVG sparklines (`Real World`, `Monetary & Staking`, `DeFi & 4 LSTs`, `Exchanges 14D Netflow`). |
| **R02** | Hero Interactivity & Guidance | **Option A** (`lens-tabs-hover-cursor`) | Self-explanatory interactive **lens switcher bar** top-right inside the Hero stage (synchronized live with clicking any of the 4 Monolith crosshair pins / telemetry cards) + active hover crosshair & detail tooltips. |
| **R03** | Default Hero Live Data Story | **Option C** (`default-90d-fee-activity-burn`) | Default live Hero chart on initial load is the **90-Day Stacked Fee-Paying Mainnet Activity** (HFT / DeFi / Real-World — strictly excluding zero-fee consensus noise) paired with the **Cumulative Gas Burn Curve** (strictly in `IOTA` units). |

- **Carry-Over Guardrails:** Strictly `IOTA` units only (zero metric-prefixed multiples or foreign unit aliases), neutral `[ HFT · FEE-PAYING ]` economic taxonomy, complete 24h UTC days only, full EN & DE parity, zero broken links, and zero horizontal overflow on desktop/laptop/mobile.
