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
| **R04** | Real-World Adoption & Package Attribution | **Option C** (`r04-compact-spark-sponsor-matrix`) | Compact Matrix + Inline 7d Sparklines + Gasless Sponsor Meter. Neutral badges (`[ HFT · FEE-PAYING ]`, never dismissive bot labels). |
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
     - **Source 1 — HFT Perps & Oracles:** `REAL Markets` (primary & secondary perpetuals orderbooks), `Pyth Lazer`, `Pyth Core`. Legitimate fee-paying volume and the network's primary gas-burn driver. Always tagged neutrally as **`[ HFT · FEE-PAYING ]`** — never dismissive bot labels or `noise`.
     - **Source 2 — Real-World & Enterprise:** `IOTA Notarization`, `IOTA Identity`, `IncucaiID`, `TuringCerts`, `TWIN`, `TLIP`, `ObjectID`, `Salus`, `Seedlot`, `Bolt.Earth`, plus transparent pre-mainnet/ecosystem watchlists (`Orobo`, `Siemens`, `GLEIF`, `Jumbo Block`).
     - **Source 3 — DeFi, Bridge & Native:** `Pools Finance`, `Virtue`, `Swirl`, `TokenLabs`, `LayerZero USDT0`, `IOTA Names`, native staking and `IOTA` transfers.
- **Dual-Scale Tufte Precision Chart Justification:**
  - High-frequency perpetuals settlement and oracle feeds generate orders of magnitude more daily transactions than enterprise notarization or credential issuance.
  - Plotting both on a single linear Y-axis visually flattens Real-World & Enterprise growth into an unreadable baseline.
  - The Dual-Scale Tufte layout resolves this honestly without discarding fee-paying volume: the **primary scale** renders total Fee-Paying Economic Activity (broken down by source, with Protocol Noise separated cleanly), while a **dedicated secondary / zoomed scale** renders Real-World & Enterprise activity at full visual resolution.

### R04 — Real-World Adoption & Package Attribution (`r04-compact-spark-sponsor-matrix`)
- **Layout:** High-density tabular matrix with:
  - Entity name, category, and neutral status/type badge (`[ REAL-WORLD ]`, `[ SHARED RAIL ]`, `[ WATCHLIST ]`, `[ HFT · FEE-PAYING ]` — strictly banning dismissive bot labels).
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
2. **Neutral Economic Terminology:** Never label fee-paying protocols (`REAL Markets`, `Pyth`) as `noise` or dismissive bot labels. Reserve `Protocol Noise` strictly for zero-fee Consensus / System transactions.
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

---

## Phase 5 Locked Mobile UX & Responsive Chart Decisions (`iota-analyzer-mobile-phase1-v1`, 2026-12-28)

**Arena Batch:** `iota-analyzer-mobile-phase1-v1` (6/6 blind smartphone `390×844` rounds locked)  
**Locked Date:** 2026-12-28  
**Status:** Frozen for Wave-9 Mobile Optimization (`web/`)  
**Companion Audit Report:** [`docs/mobile-optimization-audit-2026-12.md`](./mobile-optimization-audit-2026-12.md)  
**Interactive Blind Arena:** [`docs/prototypes/design-arena-mobile-phase1/index.html`](./prototypes/design-arena-mobile-phase1/index.html)

### 1. Phase-5 Round-by-Round Winners Summary (`Track B`)

| Round | Mobile UX Scope | Locked Winner | Spec & Production Wave-9 Behavior |
| :--- | :--- | :--- | :--- |
| **R01** | Header, Navigation & Utilities (`r01-mobile-header-nav`) | **Option B** (`compact-2row-broadsheet-rail`) | Compact 2-row sticky Swiss broadsheet header (`<= 86px` total chrome): Row 1 pairs the wordmark, compact Epoch/Spot telemetry, a `>= 36×36px` `16px` magnifier SVG search button (replacing bare `<kbd>/</kbd>`), Alerts bell, and EN/DE toggle; Row 2 holds the 5-chapter horizontal hairline rail using compact `navMob.*` labels (`5/5` fit on `360px`) with subtle right-edge fade and zero bottom tab bar so vertical chart height stays maximized. |
| **R02** | Overview Hero & Above-the-Fold (`r02-overview-hero-mobile`) | **Option B** (`chart-first-instrument-hero`) | Chart-First Instrument Hero: places the headline KPI, compact `w7.w7b.lensMob.*` lens switcher, and the live 90-day interactive SVG chart directly on Screen 1 above the fold (`<= 520px` top), positioning the monolith plate and 2×2 telemetry callout tiles cleanly below so mobile readers reach live Mainnet data immediately. |
| **R03** | Mobile Chart Geometry & Touch Readout (`r03-mobile-charts-readout`) | **Option A** (`docked-readout-inset-y-bottom-tf`) | True 1:1 responsive mobile SVG chart engine (`getChartViewport`, `w ≈ 328–358px`, `~4:3` aspect ratio, `>= 11px` native CSS-px axis text across all 35 chart renderers) with **Economist Inset Y-Axis Labels** floating above horizontal `#E2E2E2` hairlines (`#FFFFFF` halo, `padL/padR ≈ 6–8px`), a fixed `44px` **Docked Top Readout Bar** (`.chart-readout-bar`, `IBM Plex Mono`, `tabular-nums`, explicit `IOTA`) driven by universal `touch-action: pan-y` pointer scrubbing (`bindChartScrub()`), and a thumb-zone `44px` **bottom timeframe bar** (`ALL`/`ALLE`, `30D`/`30T`, `90D`/`90T`). |
| **R04** | Typography & KPI Density (`r04-typography-kpi-density`) | **Option A** (`horizontal-ticker-compact-type`) | Compact `64px` horizontal `scroll-snap` KPI ticker strip (`2.3` tiles visible with right-edge peek + `Swipe →` / `Wischen →` affordance) paired with a calm compact Swiss editorial type scale: `>= 11px` hard floor on all HTML/SVG labels, kickers, badges, and footnotes (`0` sub-10px nodes), `20–22px` mobile headings, mandatory `16px` floor on all `input`/`select`/`textarea` controls (preventing iOS Safari auto-zoom), and global EN/DE `hyphens: auto` (with `hyphens: none` on tabular numerals and `0x...` hex strings). |
| **R05** | Dense Tables & Multi-Column Ledgers (`r05-mobile-tables-ledgers`) | **Option A** (`compact-3col-tap-to-expand`) | Zero-horizontal-scroll **Compact 3-Column Sortable Ledger** with inline **Tap-to-Expand Detail Drawer** (`.mob-detail-row` + `.mob-exp-chevron`) and Top-10 fold (`Show all {n}` / `Alle {n} anzeigen`) across dense ledgers (60 Validators, Real World projects/frameworks, Whales, DeFi, `.iota` auctions), paired with a horizontal mobile venue pill strip above Exchanges Netflow and `min-width: 0` scroll-fade containment across all `.table-wrap` fallbacks. |
| **R06** | Subpage & Project Dossier Flow (`r06-subpage-dossier-flow`) | **Option A** (`executive-brief-jump-pills`) | Guided mobile reading order for deep-dives and all 37 project dossiers: compact header + `2px #1E40AF` **Executive Brief** (`KEY TAKEAWAYS` / `KURZ-ÜBERBLICK`, 3 bullets) + sticky horizontal **Jump Pills** (`.mob-jump-rail`: `Overview · Chart · Trades · Ledger · Methodology`) + slim `21:9` (`<= 118px`) living hero plate + 4-line clamped story overview with expand toggle (`Read full case study ▾`) so the primary proof chart lands on Screen 1 instead of `y = 2,628–3,456px`. |

### 2. Paired Track A Engineering & Automated Quality Gates
- **Objective Track A Foundation (documented in [`docs/mobile-optimization-audit-2026-12.md`](./mobile-optimization-audit-2026-12.md), Section 3):**
  - **A1 (Responsive 1:1 Chart Engine):** `getChartViewport()`, `niceCeilingDiv3()`, canonical `fmtIotaCompact()`, vertical stacking for split-panel hero lenses (`monetary`, `defi`), label-above-bar horizontal charts, HTML Swiss layer cards for `renderEcosystemStackDiagram`, two-tap donut preview, and debounced breakpoint-crossing `resize` / `orientationchange` re-rendering.
  - **A2 (Mobile CSS & Overlay Hardening):** Dedicated `<= 640px` and `<= 480px` smartphone tiers + `<= 900px` tablet collapse, `--crimson: var(--red)` fix (7 broken rules), global `.sub-panel { min-width: 0 }` table-clipping fix, `>= 36–44px` touch targets, `24×28px` sharp Swiss touch range-slider thumbs, bottom-sheet `#info-popover`, keyboard-safe `#quick-search-modal`, single-scroll `#salus-alert-popover`, and mobile footer JSON export.
  - **A3 (EN/DE Parity & Mobile Microcopy):** Dedicated `navMob.*`, `w7.w7b.lensMob.*`, `mobile.*`, and `parity.*` dictionaries in `web/i18n.js` eliminating all 45+ hardcoded EN leaks, all 9 desktop-only hover/mouse/monolith-pin copy bugs, the 6 overflowing `.tag-badge` strings, and overlong DE kickers/controls/table headers.
- **Automated Mobile Gate (`tests/verify_web.py`, Gates G1–G7):** Enforces `0px` silent right-edge bleed, `>= 10.0px` effective SVG text (`11.0px` target) with zero overlaps, `>= 10.5px` HTML text floor, `>= 16.0px` inputs, `>= 36–40px` touch targets, live `pan-y` touch-scrubbing readout verification, breakpoint-crossing resize re-render, and zero console/page errors across all 18 routes at `360×800` and `390×844` in both EN and DE.

### 3. Carry-Over Guardrails (Strictly Preserved)
- **Native `IOTA`-Only Units:** Strictly whole `IOTA` on every mobile/desktop axis, readout bar, KPI ticker, table, tooltip, and export — zero metric-prefixed multiples, sub-unit aliases, or legacy shimmer-network tokens.
- **Neutral Economic Taxonomy:** Always preserve **`[ HFT · FEE-PAYING ]`** for fee-paying high-frequency protocols (`REAL Markets`, `Pyth`) and reserve `Consensus Noise (0 Fee)` / `Konsens-Rauschen (0 Gebühr)` strictly for zero-fee consensus messages.
- **Locked Swiss Gallery Design Tokens:** Pure `#FFFFFF` canvas, `#000000` primary ink, `#52525B` muted ink, `#E2E2E2` `1px` hairlines, `#1E40AF` `2px` Cobalt accent, `0px` corner radius, and `IBM Plex Sans` + `IBM Plex Mono` (`tabular-nums`) + `Courier Prime`.
- **100% EN + DE Parity & Zero Desktop Regressions:** Complete key and `{placeholder}` parity across EN and DE, complete 24h UTC days only, zero broken `#hash` routes, and desktop (`> 1040px`) layout and living hero plates preserved 100% intact.

---

## Wave 10 — Flagship Swiss Blue TX Sources + Linked Live Pie Hero Dashboard (2026-12-29)

**Scope:** Overview Hero Flagship Command Center (`activity90d` default lens — *TX Sources & Burn*)  
**Locked Date:** 2026-12-29  
**Status:** Frozen for Wave-10 Production Frontend (`web/`)  
**Data Baseline:** Complete 24h UTC daily history (`603` days through `2026-12-28`, exact `hft + defi + rwp + fw === ptb` partition across `49` tracked entities / `241` packages + 30D `human_activity` context)

### 1. Coordinated Swiss Monolith Blue Palette (WCAG-Verified on `#FFFFFF` & `#EEF4FF`)

Derived directly from the Cobalt glass plane of `web/assets/hero-monolith.jpg`, every bar/slice fill satisfies **WCAG 1.4.11 (`>= 3.0:1`)** on `#FFFFFF` (and active fills pass on `#EEF4FF`), every label ink passes **WCAG 2.1 AA/AAA (`5.9:1–18.3:1`)**, and every adjacent pair separates cleanly in both luminance and CIELAB `ΔE` (`36.2–72.2`) across both `All Paid TX` and `Organic (Excl. HFT)` views:

| Series / Instrument Role | CSS Token | Default Fill / Stroke | Active / Emphasis Fill | WCAG Ink Hex | Stack / Donut Role |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **HFT & Oracles** `[ HFT · FEE-PAYING ]` | `--hb-hft` | **`#5B91E8`** (*Glacier Sky*, `3.15:1`) | **`#3B76DF`** (`3.93:1` on `#EEF4FF`) | `#1E4DB0` (`7.65:1`) | Stack Top · Donut Slice 1 (from 12:00) |
| **DeFi, Bridge & Native** | `--hb-defi` | **`#2563EB`** (*Royal Cobalt*, `5.17:1`) | **`#1D4ED8`** (`6.70:1`) | `#1D4ED8` (`6.70:1`) | Stack Mid · Donut Slice 2 |
| **Real-World Projects** | `--hb-rwp` | **`#0C2356`** (*Abyssal Navy*, `15.10:1`) | **`#07173B`** (`17.58:1`) | `#0C2356` (`15.10:1`) | Stack Bottom · Donut Slice 3 |
| **IOTA Frameworks (Shared Rails)** | `--hb-fw` | **`#0284C7`** (*Arctic Cerulean*, `4.10:1`) | **`#0369A1`** (`5.93:1`) | `#0369A1` (`5.93:1`) | Stack Base-Mid · Donut Slice 4 |
| **Cumulative Gas Burn Curve (`IOTA`)** | `--hb-burn` | **`#07142E`** (`2.4px` over `4.4px #FFFFFF` halo) | Node `#1E40AF` (`7×7px` sq, `1.5px #FFF`) | `#07142E` / Axis `#1E40AF` | Right Y-Axis Overlay (switches to Organic Burn in Organic scope) |
| **Spotlight Band & Cobalt Optical Bridge** | `--hb-spot` / `--hb-spot-rail` | Band **`#EEF4FF`** (`0.92`), rails **`#C7D9FA`** | Pointer / Date Pill / Bridge **`#1E40AF`** | `#FFFFFF` on `#1E40AF` (`8.72:1`) | Dedicated `#hero-active-spotlight` layer connecting active bar to Pie header |
| **0-Fee Consensus Noise** *(Footnote only)* | `--hb-noise` | `#CBD5E1` (*Cool Stone*) | — | `#475569` (`7.58:1`) | Excluded from paid totals; cited strictly in `Courier Prime` footnote |

### 2. Unified `66% / 34%` Side-by-Side Bar + Coupled Live Pie Architecture

- **Commanding Screen-1 Hierarchy:** Inside `#hero-instrument-frame`, `#hero-live-chart-dock` sits directly beneath `#hero-lens-bar` so the Flagship Blue Bar + Coupled Live Pie instrument commands desktop and mobile viewports immediately, while `#hero-monolith-stage` anchors cleanly below as a slim `~176px` architectural monolith frieze (`64px` living plate + 4 crosshair pins + vertical leader hairlines) paired with an open 4-column telemetry strip — keeping 100% of Wave-7B, Wave-8, and Wave-9 automated test contracts intact.
- **Responsive Coupled Grid:**
  - **Desktop (`> 1040px`):** `66% / 34%` grid pairing the stacked Bar + Cumulative Burn SVG (`viewBox="0 0 900 440"`, clean `22px` Top Optical Rail) with the live Day Breakdown Donut (`viewBox="0 0 200 200"`, `176×176px`) separated by an open `1px #E2E2E2` hairline.
  - **Tablet (`901–1040px` / `641–900px`):** Tightens to `60% / 40%`, then stacks cleanly to `1fr` with a 2-column horizontal Pie sub-grid (`164px` Donut left, breakdown and drivers right) under a `2px #1E40AF` top seam.
  - **Mobile (`<= 640px`):** Preserves the Wave-9 `Chart-First` mobile flow (`viewBox` width `<= 400`, `>= 10.5px` effective SVG/HTML text, `touch-action: pan-y` scrub readout bar coupled live to the Pie below; `136px` side-by-side Donut at `390px`, centered `148px` stacked Donut at `<= 375px` with `0px` horizontal bleed).
- **Coupled Interaction & `60fps` In-Place State Machine:**
  - **Latest Complete UTC Day Default:** Opens on the latest finished 24h UTC day (`LATEST` / `AKTUELL`), strictly excluding today's partial UTC day.
  - **Live Pointer Sync & Sticky Mouse-Leave:** Moving the pointer across daily bars morphs the spotlight band, Cobalt Optical Bridge rail, Donut arcs, source rows, `IOTA` burn ledger, and Top Protocols in-place (`< 0.4ms`, `requestAnimationFrame`-coalesced, zero `innerHTML` rebuild). Leaving the bar chart hides the floating tooltip while keeping the Pie **locked** (`LOCKED` / `FIXIERT`) on the last inspected day with a 1-click `Latest` (`Letzter Tag`) reset control.
  - **Click-to-Pin:** Clicking any bar pins (`PINNED` / `ANGEHEFTET`) that date so readers can cross horizontally into the Pie panel to inspect slices or open project dossiers without overwriting the selected day.
  - **Bidirectional Pie ↔ Bar Highlighting:** Focusing any Donut slice, breakdown row, or source filter chip sets `data-focus-source` for `O(1)` pure-CSS dimming of the other 3 bar layers (`opacity: 0.18`) and other 3 Donut slices (`opacity: 0.24`), radially popping the active slice `+5px` along its bisector while updating the Donut center KPI.
  - **1-Click `All Paid TX` / `Organic (Excl. HFT)` Scale Liberation:** Rescales the Bar Y-axis to non-HFT paid volume, switches the Cumulative Gas Burn curve to Organic Gas Burn (strictly in `IOTA`), and expands the Linked Donut to 100% of Organic Paid TX.
  - **Small-Slice Visual Honesty:** Applies a `4.5°` visual arc floor (`MIN_SLICE_DEG = 4.5`) for non-zero slices below `1.2%` (borrowing strictly from the dominant slice) and a `1.8px` baseline floor on stacked organic bars, while always reporting exact unfloored percentages paired with an explicit clarity caption.
  - **Time-Lapse `▶ Replay` & Keyboard Stepping (`←` / `→` / `Home` / `End` / `Esc`):** Sweeps sequentially across `30D`, `90D`, `180D`, or `ALL` (`603` days), immediately pauses on any pointer, touch, keyboard, or lens/window interaction, and hides/disables cleanly under `prefers-reduced-motion: reduce`.
  - **180D Top Protocols & Honest Shared-Rail Attribution:** Lists clickable daily protocol chips (`#project/<id>`) across the trailing 180 complete UTC days with strict non-double-counting rules: `iota_frameworks` gross rail totals are never summed alongside `real_world_projects` when residual `r.fw === 0`; `pyth-lazer` is explicitly labeled `co-invoked oracle` (never summed with REAL Markets); chips represent non-exclusive daily protocol touches (with a calm availability note on dates older than 180D), enriched with daily active human wallet counts (`human_activity.daily_30d`) and a subtle 30D human-activity context pill in `#hero-lens-bar`.
  - **Desktop Readout-Bar Containment & Peer Touch-Scrub Preservation:** Restricts `.chart-readout-bar` to mobile/touch-only viewports so touchscreen desktop laptops (`> 640px` on Hero, `> 900px` globally) stay clutter-free, while preserving `@media (hover: hover) and (pointer: fine)` isolation, `.is-touch-scrub`, `.donut-slice.is-active`, and tightened `niceCeilingDiv3()` Y-axis ceilings.

### 3. Refined Swiss Gallery 2.0 & Non-Negotiable Copy Guardrails

- **Visual Restraint:** Pure `#FFFFFF` canvas, open `#EAEAEA` / `#E2E2E2` hairlines (zero closed card boxes, zero drop shadows), `0px` corner radius, `IBM Plex Sans` for UI labels + `IBM Plex Mono` (`tabular-nums`) strictly for numeric figures, `Courier Prime` for 0-fee consensus footnotes, and collision-guarded curved Swiss editorial ink peak callouts on desktop (`>= 900px`).
- **Plain, Accessible Bilingual Copy (`heroCmd.*` in `web/i18n.js`):** 100% EN/DE key and `{placeholder}` parity using clear everyday phrasing (`Paid Transactions` / `Bezahlte Transaktionen`, `Automated Orderbook Updates`), strictly whole **`IOTA`** units (zero metric-prefixed multiples or sub-unit aliases), neutral **`[ HFT · FEE-PAYING ]`** framing (reserving `Consensus Noise (0 Fee)` strictly for zero-fee consensus messages), and zero desktop-only pointer wording across both EN and DE.
