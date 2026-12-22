# IOTA Analyzer — Cross-Chain UX Benchmarks & Auditable Real-World TX Projection Specification

**Author:** Benchmark Researcher & Projection Modeler (`benchmark-researcher`)  
**Date:** 2026-12-22  
**Target Codebase:** `iota-analyzer` (`web/` zero-build static frontend, `data/snapshot.json`, `registry/entities.yaml`)  
**Design System Reference:** [`docs/design-decisions.md`](./design-decisions.md) (*Swiss Technical Editorial* — `#FFFFFF` paper, `1px` `#E2E2E2` hairlines, `0px` corner radius, `2px` Cobalt `#1E40AF`, `IBM Plex Sans` / `IBM Plex Mono` / `Courier Prime`, EN default + DE toggle)  
**Hard Invariants:**
1. **Strict `IOTA` Unit Discipline:** Every native token metric, formula, slider, axis, tooltip, and footnote is expressed exclusively in whole or decimal `IOTA` (zero sub-unit aliases or metric-prefixed multiples).
2. **Neutral Fee-Paying Taxonomy:** Only zero-fee consensus & protocol housekeeping (`ConsensusCommitPrologue`, `RandomnessStateUpdate`) is labeled **Protocol Noise (0 Fee)**. All fee-paying programmable transactions (including `REAL Markets` and `Pyth Lazer`) are value-bearing economic activity attributed neutrally by source (`[ HFT · FEE-PAYING ]`).
3. **Complete 24h UTC Days Only:** Every historical chart, sparkline, uptime calculation, and trailing baseline strictly excludes the in-progress UTC day (`sentio_historical.partial_today_utc`).
4. **Zero-Build Static Feasibility:** Every UX pattern and projection calculation specified below runs natively in vanilla HTML/CSS/JS + pure inline SVG (`web/app.js`, `web/charts.js`, `web/i18n.js`, `web/styles.css`) directly from `data/snapshot.json` (with `web/data/snapshot.js` fallback for offline `file:///` viewing) — zero build pipeline, zero paid SaaS dependencies, and zero server backend required.

---

### Quick Plain-Language Glossary (Terms Used in This Document)

Because this specification bridges on-chain analytics, user-interface design, and financial modeling, key technical terms are defined briefly up front:

- **Zero-Build Static Frontend:** Plain HTML, CSS, and JavaScript files served directly to the browser without a compilation step or live database server; all charts are drawn inside the browser as crisp vector graphics (**inline SVG**).
- **Progressive Disclosure:** Showing a calm, easy-to-read executive summary first and revealing deeper charts, tables, and raw contract addresses only when the visitor clicks or hovers — preventing information overload.
- **Trailing Run-Rate (Annualization):** Taking the exact number of verified transactions over a recent completed window (for example, the last 90 complete UTC days) and scaling it linearly to 365 days (`TX_90d / 90 × 365`) to show what annual volume looks like if nothing changes.
- **Smoothstep S-Curve (`3u² − 2u³`):** A simple, deterministic mathematical curve that moves smoothly from `0` (before a catalyst launches) to `1` (at full rollout maturity), modeling realistic enterprise adoption (slow start → faster scaling → steady state) without arbitrary exponential blow-up.
- **Confidence Envelope:** A shaded visual band stretching from the **Conservative** to the **Ambitious** scenario so readers see an honest range of possible outcomes rather than one falsely precise prediction line.

---

# Part A — Cross-Chain Analytics & Adoption Dashboard Benchmarks

## A.1 What the Best Analytics Dashboards on Other Chains Do Extraordinarily Well

To elevate IOTA Analyzer from a strong forensic ledger into a category-defining public intelligence platform that welcomes both curious non-experts and institutional analysts, eight benchmark platforms were audited across UX clarity, real-world adoption storytelling, verification honesty, and Move-chain ergonomics.

| Benchmark Platform | Core Domain | Standout UX & Storytelling Patterns | Why Non-Experts & Institutions Trust It | What IOTA Analyzer Already Nails | Concrete Swiss-Editorial Adaptation for IOTA Analyzer |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **growthepie** (`growthepie.com`) | Ethereum L1/L2 Fundamentals & Apps | **Quick Bites** (2–3 sentence data-backed editorial takeaways); plain-language **"What is this metric?"** explainers; **Open Labels Initiative** (human-readable app categories instead of raw hex); **Blockspace** usage split; `/` keyboard quick-search; open JSON endpoints. | Translates raw hashes and gas into human stories ("visualizing the story through data") while keeping positive-sum, neutral framing. | Already has 5-bucket macro composition, open JSON export, EN/DE toggle, and neutral fee taxonomy. | Add a 3-bullet **"Today in 30 Seconds" Narrative Strip** on Overview/Real World, clickable **`ⓘ` plain-language metric explainers**, and `/` global search. |
| **RWA.xyz** (`rwa.xyz`) | Tokenized Real-World Assets | **Two-axis taxonomy** (separates *economic vertical* from *on-chain legal/technical rail*); **Institutional Entity Dossiers** linking contracts to real-world counterparties; **Lifecycle Stages** (`Pilot` → `Production` → `Matured/Dormant`, preserving history honestly); 1-click CSV export. | Never hides dormant or early-stage pilots; connects every smart contract to verifiable off-chain business reality. | Already has clickable Entity Dossiers with descriptions, links, sample TX digests, and dedicated vs. shared-rail attribution split. | Add **Lifecycle & Sector Filter Pills**, **Featured Case-Study Cards** (e.g., Nairobi→New Orleans coffee trade, SIRIUS 3RW55 checkbook), **2027 Watchlist Milestones**, and **1-click CSV export**. |
| **DePINscan** (`depinscan.io`) | Physical Infrastructure & IoT Networks | **Live physical heartbeat & hardware utilization** (active physical sites/devices, uptime rate, sensor data anchored); **geospatial deployment footprint** turning abstract TXs into tangible physical infrastructure. | Visitors immediately *see* real-world machinery ticking on-chain rather than abstract financial loops. | Tracks `jumbo-block` (live 30-min stormwater plant anchoring) and `siemens-sirius-dpp` (industrial soft starter). | Build a **Live Industrial Heartbeat Strip & 30-Day Uptime Barcode** powered by `jumbo-block.anchor_telemetry` + a crisp monochrome **SVG Adoption Corridor Map** (Wave 2). |
| **L2Beat** (`l2beat.com`) | Security, Risk & Verification Transparency | **Radical honesty as a moat:** explicit **Verification / Stage Badges** (`Stage 0/1/2`), color-coded **Risk & Coverage Matrices**, and clean architectural flow diagrams showing exactly where trust or blind spots exist. | Institutions trust L2Beat *because* it explicitly discloses what is verified vs. unverified instead of inflating headline numbers. | Already discloses DefiLlama TVL gap, CEX tracked-supply coverage, shared-rail overlaps, and the Trending Unlabeled Packages Radar `[ D ]`. | Surface a compact **Live Attribution Coverage Meter** (`% of fee-paying TX` & `% of non-HFT TX` verified) + crisp 4-tier **Verification Badges** + a mini **"How Shared-Rail Attribution Works"** schematic. |
| **Artemis Terminal** (`artemis.xyz`) | Cross-Chain Fundamentals & Scenarios | **Narrative-driven curated views**, fundamental KPI comparisons across sectors, and **interactive scenario modeling** linking trailing on-chain fundamentals directly to forward catalysts. | Lets analysts test their own assumptions interactively instead of passively accepting static commentary. | Already has the **Deflation Reality Check Simulator** on `Monetary & Staking` (`1×–10,000×` burn slider). | Add a dedicated **Real-World TX & Gas-Burn Outlook Simulator** (Part B) inside `Real World` that bridges live trailing reality to 2027–2028 catalyst scenarios and links directly to the Monetary simulator. |
| **Token Terminal** (`tokenterminal.com`) | On-Chain Financials & Unit Economics | **TradFi P&L framing** (`Issuance − Burn = Net Monetary Flow`), standardized protocol fee/revenue leaderboards, and transparent **unit economics** (cost per transaction / customer action). | Speaks the financial language of analysts and engineers with zero Web3 slang. | Already has the Net Issuance Equation, Fee & Gas Burn Leaderboard, and Fisher Real Staking Yield visual explainer. | Add an **Enterprise Unit-Economics Callout** translating `0.001 IOTA/TX` and `100% Gas Sponsorship` into USD cost per 1,000 proofs, annual `IOTA` burned per plant/corridor, and issuance offset. |
| **Chainspect** (`chainspect.app`) | Throughput, Scaling & Decentralization | **Actual TPS vs. Max Capacity headroom**, finality clarity, and compact validator/Nakamoto telemetry without clutter. | Shows not only current load, but how much congestion-free headroom remains as adoption scales 10×–1,000×. | Already shows live Nakamoto coefficient (with voting-power cap tooltip), 60-validator table, and daily TX totals. | Display **Implied TPS & Capacity Headroom** alongside the Outlook Simulator so visitors see that even `130K+ Real-World TX/day` (`~1.55 TPS`) uses `<1%` of Move parallel execution capacity. |
| **SuiVision / Suiscan** (`suivision.xyz` / `suiscan.xyz`) | Move-Chain Package & Object Exploration | **Package upgrade lineage visualization (`v1 → v2 → ... → vN`)**, clear distinction between **stateless Move events vs. persistent objects** (vital for storage deposits), and 1-click explorer inspection. | Move chains work via immutable versioned packages and objects rather than single EVM contract addresses; exposing lineage makes verification obvious. | Already tracks full package upgrade lineages (`WoT-ID` 20 versions, `TWIN` 13 Era-1 pkgs, `ObjectID` 29 pkgs, `Salus` 60 batch pkgs) and links to `iotascan.com`. | Add a compact **Move Architecture & Storage Footprint Tag** (`Stateless Events · 0 Storage Lock` vs. `Shared-Rail Objects` vs. `Per-Batch Package`) + horizontal **Upgrade / Era Timeline** inside dossiers (Wave 2). |

---

## A.2 Top 10 High-Leverage, Zero-Build UX Features Tailored to IOTA Analyzer

Every recommendation below obeys the locked Swiss Technical Editorial visual system (`#FFFFFF` paper, `1px` `#E2E2E2` hairlines, `0px` radius, `2px` Cobalt `#1E40AF`, generous whitespace, EN + DE) and requires **zero external JS frameworks or charting libraries**.

### Wave 1 — Build NOW (Quick, High-Impact Wins Powered Directly by Live `snapshot.json`)

#### 1. Plain-Language Executive Narrative Strip ("Today in 30 Seconds") + Inline Metric Explainers (`ⓘ`)
- **Inspiration:** growthepie (*Quick Bites* & plain-language metric definitions).
- **What it solves:** First-time visitors (including engineers and investors unfamiliar with Move/PoS jargon) see accurate KPIs on `Overview` and `Real World`, but benefit enormously from a calm 3-line auto-generated summary answering *"What is actually happening on IOTA right now?"*
- **Exact Design (Swiss Editorial):**
  - Placed directly below the `Overview` 5-KPI strip (above Module 02) as a `1px solid #E2E2E2` hairline box with a `2px` left Cobalt `#1E40AF` rule (`#FAFAFA` subtle paper tint, generous `16px 20px` padding) containing **exactly 3 auto-computed bilingual (EN/DE) bullets**:
    1. **Monetary Reality:** *"Stakers earn `+{real_yield}%` real yield after `+{inflation}%` annual net supply growth; gas burns currently offset `{burn_pct}%` of daily staking issuance."*
    2. **Where Activity Comes From:** *"`{fee_pct}%` of mainnet transactions pay gas fees (led by `REAL Markets` + `Pyth Lazer` HFT), while `{rwp_30d}` verified Real-World transactions ran across `{active_rw_count}` live deployments over the last 30 complete days."*
    3. **Real-World Concentration & Catalyst Note:** *"TuringCerts currently drives `{tc_share}%` of live Real-World TX, while JUMBO BLOCK (`{jb_plants}` active plant, `48` anchors/day) and TWIN/Trade Finance represent the emerging industrial & trade-corridor wave."*
  - Pair complex headers (`Fisher Real Yield`, `Storage Fund`, `Shared-Rail Attribution`, `Sponsored TX`, `Consensus Noise (0 Fee)`) with a subtle `ⓘ` button that uses the existing `#svg-tooltip` engine to deliver a crisp 2-sentence plain-language explanation in EN and DE.

#### 2. Real-World TX & Gas-Burn Outlook Simulator (Historical + Baseline + Catalysts + Sliders)
- **Inspiration:** Artemis Terminal (fundamental scenario modeling) + Token Terminal (unit economics).
- **What it solves:** Visitors ask *"Real-world TX is ~2M/yr today — what could 2027–2028 actually look like if JUMBO BLOCK plants, TWIN/ADAPT corridors, Trade Finance, and EU Battery Passports scale?"* Without a rigorous in-app model, readers either dismiss early pilot counts or rely on unverified social-media hype.
- **Exact Design:** Full mathematical, JSON/JS config, slider, and inline SVG chart specification is detailed in **Part B** below. Lives as `[ 03 ] REAL-WORLD TX & GAS-BURN OUTLOOK (2027–2028)` on the `Real World` tab, reachable via a quiet 1-line jump cue from `Overview` and linked forward to `Monetary & Staking` (`#section-reality`).

#### 3. Live Industrial Heartbeat & 30-Day Uptime Barcode (`JB-ANCHOR-V1`)
- **Inspiration:** DePINscan (physical hardware heartbeat & operational reliability).
- **What it solves:** Most blockchain dashboards only count transactions. Showing a real German stormwater/rainwater KRITIS infrastructure plant anchoring RFC 6962 Merkle roots **every 30 minutes with 100% uptime** turns abstract Move events into visceral, undeniable physical proof.
- **Exact Design:**
  - Powered directly by `jumbo-block.anchor_telemetry` (exported by `data-pipeline`):
  - **Compact Physical Proof Banner** above the `[ A ] Real-World Projects` table (and expanded inside the JUMBO BLOCK Entity Dossier):
    - 4 inline tabular telemetry readouts: `ACTIVE VERIFIED PLANTS` (e.g., `1`), `30-MIN CADENCE UPTIME` (`100.0%` across complete UTC days), `IOT SENSOR RECORDS ANCHORED` (`sum(count)` from `Anchored` events), and `STATELESS COST` (`0.001 IOTA / anchor · 0 IOTA storage lock`).
    - **30-Day Swiss Uptime Barcode (Inline SVG, `height: 22px`):** 30 crisp `0px`-radius vertical micro-bars (1 per complete UTC day): Emerald `#15803D` if `tx >= 48 × active_plants`, Ochre `#B45309` if partial cadence (`1..47`), light `#E2E2E2` before launch. Hovering any bar triggers `#svg-tooltip` with `Date (WD) · Anchors / Expected · Sensor Records Anchored`.
    - Explicitly separates `verified` deployments from `abi_matched_unverified` packages (zero silent conflation!).

#### 4. Verification Tier Badges & Live Attribution Coverage Meter
- **Inspiration:** L2Beat (transparent verification tiers & coverage honesty).
- **What it solves:** Non-experts need to know at a glance *how trustworthy* a label is and *how much of the blockchain is actually accounted for*.
- **Exact Design:**
  - **Compact Coverage Meter Strip** right beneath the `Real World` Filter Banner (reading `sentio_historical.coverage_summary` when available, with graceful fallback):
    - Displays two crisp horizontal hairline progress bars: **(a) Total Fee-Paying TX Attributed (`%`)** and **(b) Non-HFT Fee-Paying TX Attributed (`%`)**, plus a clickable link jumping directly to `[ D ] Trending Unattributed Packages Radar` so anyone can inspect the remaining unlabeled contracts.
  - **Standardized 4-Tier Verification Badge Grammar** (strictly `0px` radius, `IBM Plex Mono` `9px` uppercase):
    - `[ VERIFIED PKG ]` (Emerald `#15803D`) — Dedicated Move package lineage cryptographically matched to project deployer/docs.
    - `[ VERIFIED SHARED RAIL ]` (Cobalt `#1E40AF`) — Verified controller/sponsor wallets isolated on `IOTA Notarization` / `Identity` / `Audit Trails` / `Hierarchies` (zero double-counting).
    - `[ LIVE PILOT ]` (Ochre `#B45309`) — Verified mainnet production pilot / demonstrator (e.g., `IOTA Trade Finance Platform`, `Siemens / ifak TrustPass`), transparently distinguished from mass production.
    - `[ WATCHLIST / RADAR ]` (Muted `#737373`) — Announced ecosystem stack without isolated keys yet (`GLEIF vLEI`) or ABI-matched unverified contract.

#### 5. Institutional Case-Study Cards, Lifecycle Stage Filters & 2027 Watchlist Milestones inside Entity Dossiers
- **Inspiration:** RWA.xyz (connecting on-chain objects to real-world trades & lifecycle states).
- **What it solves:** A count like `47 TX` for `IOTA Trade Finance Platform (Pilot)` looks tiny in a raw table unless the visitor immediately sees what those 47 TXs actually accomplished: **640 bags of green coffee shipped from Nairobi to New Orleans with blind W3C DataIntegrityProof privacy-by-design**, plus the exact **2027 milestone checklist** (`Tokenized Title NFTs`, `On-Chain Partner Vaults`, `USDT0/VUSD Settlement`, `Salus v2 Convergence`).
- **Exact Design:**
  - **Lifecycle Filter Chips** alongside the `Real World` search bar: `All` · `Production` · `Live Pilot` · `Historical / Dormant` · `Watchlist`. (Preserves dormant deployments like `Salus v1` and `TLIP legacy` transparently instead of burying them.)
  - **Dossier Case-Study Block** (`border-left: 2px solid #15803D`, `#FAFAFA` surface): renders `entity.case_study` cleanly whenever present in `snapshot.json` (headline, corridor/asset, date window, TX count, privacy/technical proof note, clickable `iotascan.com` sample TX pills).
  - **Dossier 2027 Watchlist Strip:** renders `entity.watchlist_2027` as crisp Swiss milestone checkboxes (`[ PENDING ]` / `[ LIVE ]`) so analysts can track announced capabilities transitioning from blog announcement to verified on-chain code.

#### 6. Enterprise Unit-Economics & Gas-Sponsorship Translator
- **Inspiration:** Token Terminal (unit economics) + Chainspect (capacity headroom).
- **What it solves:** Translates cryptic gas numbers (`0.0010 IOTA/TX`, `100% Sponsored`) into clear business intuition for non-crypto visitors.
- **Exact Design:**
  - Compact 3-column hairline strip inside `Real World` (directly connecting the Real-World Ledger to the Outlook Simulator):
    1. **Cost per 1,000 Enterprise Proofs:** `1.00 IOTA` (`~$X.XX` dynamically multiplied by `market_and_derivatives.spot_reference_price_usd`) — explains *why* enterprises use IOTA Gas Stations to sponsor 100% of user fees.
    2. **Annual Burn of 1 Industrial Plant (`JB-ANCHOR-V1`):** `17,520 TX/yr = 17.52 IOTA/yr` (`~$X.XX/yr`) — makes real-world unit economics tangible.
    3. **Scaling Reality & Headroom:** Shows current Real-World throughput in TPS (e.g., `~0.065 TPS` on 90D baseline) alongside the exact multiplier vs. protocol issuance (`767,000 IOTA/day`), keeping monetary expectations 100% grounded.

---

### Wave 2 — Stage-2 Polish & Interactive Exploration (High-Value Static-Feasible Upgrades)

#### 7. Minimalist Swiss Vector Adoption Footprint (Corridors & Regions SVG)
- **Inspiration:** DePINscan + RWA.xyz geographic context.
- **What it solves:** Visually shows that IOTA's real-world footprint is genuinely global — spanning **DACH / Germany** (JUMBO BLOCK, Siemens/ifak TrustPass), **EU** (Orobo Battery DPP), **Kenya ↔ UK / EU / USA** (TWIN, TLIP, Trade Finance coffee corridor), **Argentina** (IncucaiID 25-entity national health federation), **Taiwan / Japan** (TuringCerts), and **Central/East Africa** (Salus critical minerals).
- **Exact Design:** Pure lightweight inline SVG (`< 12 KB`, monochrome `#E2E2E2` continent outlines on `#FFFFFF` paper, `1px` Cobalt `#1E40AF` dashed trade-corridor arcs, clickable Emerald `#15803D` square site markers — zero Mapbox/Leaflet bloat). Clicking any marker opens the corresponding Entity Dossier or highlights that corridor in the Projection Simulator.

#### 8. Move Architecture & Upgrade Lineage Timeline inside Entity Dossiers
- **Inspiration:** SuiVision / Suiscan (Move package versioning & object storage clarity).
- **What it solves:** Makes Move's technical advantages (upgradable lineages, shared rails, stateless events vs. refundable storage objects) effortless to understand visually.
- **Exact Design:** Horizontal `1px` SVG timeline bar inside Dossiers plotting package versions / era transitions (e.g., `TWIN: Era 1 (13 verifiable_storage pkgs, May 2025–Jul 2026) ──▶ Migration 2026-07-23 ──▶ Era 2 (IOTA Notarization + Identity)`), paired with an explicit storage badge (`STATELESS EVENTS · 0 STORAGE LOCK` vs. `PERSISTENT OBJECTS · REFUNDABLE DEPOSIT`).

#### 9. Global Quick-Jump Command Palette (`/`) & Shareable Deep-Link URLs
- **Inspiration:** growthepie (`/` search) + Artemis (shareable analytical views).
- **What it solves:** Power users, journalists, and analysts want to jump straight to `jumbo-block`, `incucai-id`, `Kiln`, or `KuCoin` in 2 keystrokes, and share a specific projection scenario or dossier via URL.
- **Exact Design:** Lightweight modal triggered by `/` or a calm `Search /` button in Rail 1, filtering projects, frameworks, validators, exchanges, and glossary terms client-side in `< 2 ms`. Extend `window.location.hash` routing (already used for `#real-markets`) to support `#realworld/jumbo-block`, `#realworld/iota-trade-finance`, and `#realworld/outlook?preset=base&exTc=1`.

#### 10. 1-Click CSV Export & "Copy Methodology Citation" per Ledger & Scenario
- **Inspiration:** RWA.xyz + Token Terminal analyst ergonomics.
- **What it solves:** Researchers, journalists, and community analysts currently can export the full raw `snapshot.json`, but often want a clean CSV of the Real-World ledger or the 2027–2028 Projection Table for Excel/Sheets, plus an accurate citation line with exact UTC snapshot timestamp.
- **Exact Design:** Quiet `Export CSV` and `Copy Citation` hairline buttons (`rail-action-btn` style) on the Real-World Ledger and Outlook Workbench, generating UTF-8 CSV blobs client-side with zero backend calls.

---

## A.3 End-to-End User Flow ("Hero → Narrative → Real-World Proof → Interactive Exploration → Outlook")

Preserving the locked Phase-2 R01 anti-crowding rule (*"opening the site should not overwhelm"*), the user journey unfolds across five deliberate stages with generous Swiss whitespace (`56–72px` vertical rhythm):

```mermaid
flowchart LR
    H["1. HERO\n(Overview Top)\nQuiet Telemetry Rail\n5-KPI Micro-Spark Strip\nNet Issuance Equation"]
    N["2. NARRATIVE\n(Overview Middle)\nToday in 30 Seconds (3 bullets)\n5-Bucket Macro Bar (0-Fee Noise vs Fee-Paying)\nDual-Scale Magnified Non-HFT Chart"]
    P["3. REAL-WORLD PROOF\n(Real World Top)\nAttribution Coverage Meter\n4-Card Sector Scorecard\nJUMBO BLOCK Live Uptime Barcode\nReal-World Share Donut (All / Excl. TuringCerts)"]
    E["4. INTERACTIVE EXPLORATION\n(Real World Ledgers & Dossiers)\nLifecycle Filters + Ledgers [A][B][C][D]\nClickable Entity Dossiers\nCase Studies, 2027 Watchlist & iotascan Proofs"]
    O["5. OUTLOOK\n(Real World [03] + Monetary Bridge)\nVerified History | Baseline | Catalyst Scenarios\nConservative / Base / Ambitious + 6 Sliders\nGas Burn & Issuance Reality Bridge"]

    H --> N
    N -->|"Calm Jump Card: Real World"| P
    N -->|"Calm Jump Card: Outlook"| O
    P -->|"Click Slice / Row"| E
    P -->|"Scroll / Anchor"| O
    E -->|"Back to Real World / Outlook"| O
    O -->|"Test Burn in Deflation Simulator"| M["Monetary & Staking\n(#section-reality)"]
```

- **Stage 1 — Hero (`Overview`, first viewport):** Calm telemetry rail (`EPOCH · VALIDATORS · NAKAMOTO · SPOT · SNAPSHOT`) + 5 clickable KPI cards + Net Issuance Equation. Answers *"What is the network's monetary & security posture today?"* in 5 seconds.
- **Stage 2 — Narrative (`Overview`, second viewport):** 3-bullet **"Today in 30 Seconds"** editorial brief + Interactive 5-bucket Composition Bar (separating 0-fee Consensus Noise from 100% value-bearing Fee-Paying PTBs) + Magnified Non-HFT Daily/Cumulative Chart + 4 calm jump cards (adding a direct subtitle cue to `Real World & 2027 Outlook`).
- **Stage 3 — Real-World Proof (`Real World` Tab, top half):** Live Attribution Coverage Meter + 4-Card Sector Scorecard + **Physical Proof Heartbeat Strip** (`JB-ANCHOR-V1` 30-day cadence barcode + live anchored IoT sensor records) + Interactive Real-World Share Donut with `All Projects` vs. `Excl. TuringCerts` toggle.
- **Stage 4 — Interactive Exploration (`Real World` Tab, middle + Dossiers):** Separated `[ A ] Real-World Projects`, `[ B ] IOTA Frameworks`, `[ C ] HFT Fee-Paying`, `[ D ] Trending Unattributed Radar` ledgers with lifecycle chips (`Production` / `Live Pilot` / `Historical` / `Watchlist`). Clicking any entity opens its institutional **Entity Dossier** (plain-language overview, case study, 2027 milestone watchlist, attribution split, daily/cumulative chart, top packages/senders, and 1-click `iotascan.com` verification links).
- **Stage 5 — Outlook (`Real World` Tab, `[ 03 ] Real-World TX & Gas-Burn Outlook`):** Scientifically separates Verified On-Chain History, Pure Historical Baseline Run-Rate, and Catalyst-Driven 2027–2028 Scenarios (`Conservative` / `Base` / `Ambitious` + live sliders), ending with a 1-click bridge to `Monetary & Staking` (`#section-reality`) to test implied gas burn against the `767,000 IOTA/day` issuance schedule.

---

# Part B — Scientifically Transparent Real-World TX Projection Model

## B.1 Verified On-Chain Historical Baseline Audit (`data/snapshot.json`)

Every forward projection MUST anchor directly to verified mainnet reality read dynamically from `data/snapshot.json` (never hardcoded stale baselines). Below is the audited empirical baseline extracted from the current repository snapshot (`588` complete UTC days from `2025-05-05` through `2026-12-13`; incomplete `2026-12-14` excluded per invariant — note that once `data-pipeline` refreshes the snapshot to `2026-12-21` and splits `iota-trade-finance` cleanly out of `twin-immutable-proof`, the client-side engine automatically recalculates from the refreshed JSON).

### Observed Historical Aggregates (Complete UTC Days)

| Window | Complete Days | Real-World Projects TX | Unattributed Frameworks TX | Combined RW + FW TX | Daily Avg (TX/day) | Annualized Run-Rate (TX/yr) | RW Avg Gas / TX | Non-TuringCerts RW TX | Non-TuringCerts Annualized |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **30D** (`2026-11-14 → 12-13`) | 30 | 142,348 | 1,501 | 143,849 | 4,795.0 | 1,750,163 | `0.00100 IOTA` | 2,966 (+1,501 FW) | 54,348 |
| **90D** (`2026-09-15 → 12-13`) ★ | 90 | 505,494 | 2,787 | 508,281 | 5,647.6 | 2,061,362 | `0.00100 IOTA` | 7,743 (+2,787 FW) | 42,705 |
| **180D** (`2026-06-17 → 12-13`) | 180 | 638,032 | 3,656 | 641,688 | 3,564.9 | 1,301,201 | `0.00100 IOTA` | 15,241 (+3,656 FW) | 38,319 |
| **365D** (`2025-12-14 → 12-13`) | 365 | 743,272 | 9,859 | 753,131 | 2,063.4 | 753,131 | `0.00100 IOTA` | ~22,226 (+9,859 FW) | ~32,085 |
| **ALL** (`2025-05-05 → 12-13`) | 588 | 1,374,260 | 10,368 | 1,384,628 | 2,354.8 | 859,511 | `0.00100 IOTA` | 21,340 (+10,368 FW) | 19,681 |

*★ Recommended Default Baseline Window: **90D** (`2026-09-15 → 2026-12-13`), user-switchable across `30D` / `90D` / `180D`.*

### Observed Monthly Trajectory (Selected Recent Months — Complete Days)

| Month | Days | TuringCerts | TWIN (incl. pre-split TF) | JUMBO BLOCK | Orobo | Siemens / ifak | ObjectID | IncucaiID | Unattr. FW | Total RW + FW | Avg / Day |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `2026-07` | 31 | 16,914 | 1,503 | 0 | 0 | 0 | 0 | 301 | 234 | 18,971 | 612.0 |
| `2026-08` | 31 | 25,694 | 2,082 | 0 | 0 | 0 | 1,296 | 75 | 287 | 29,434 | 949.5 |
| `2026-09` | 30 | 134,561 | 2,168 | 0 | 3 | 13 | 14 | 53 | 465 | 137,277 | 4,575.9 |
| `2026-10` | 31 | 209,664 | 2,592 | 0 | 0 | 2 | 0 | 41 | 708 | 213,007 | 6,871.2 |
| `2026-11` | 30 | 157,198 | 1,948 | 549 | 0 | 25 | 20 | 21 | 982 | 160,743 | 5,358.1 |
| `2026-12` *(13d)* | 13 | 72,787 | 682 | 625 | 72 | 2 | 0 | 7 | 898 | 75,073 | 5,774.8 |

### Four Critical Empirical Realities That Shape the Model

1. **Single-Tenant Concentration Today:** Across the trailing 90D window, **TuringCerts** accounts for `497,751 TX` (**98.5%** of attributed Real-World TX, `~2.02M TX/yr` annualized). Excluding TuringCerts, all other Real-World deployments + unattributed frameworks currently run at **`~55.5K TX/yr`** (`~152 TX/day`, adjusting JUMBO BLOCK to its deterministic `17,520 TX/yr` live 1-plant run-rate). Therefore, the UI MUST expose an **`All Real-World` | `Excl. TuringCerts`** toggle so analysts can inspect both aggregate volume and the emerging multi-sector industrial/trade ramp without distortion.
2. **Exact Empirical Gas Economics:** Every verified Real-World entity and Framework on IOTA Mainnet currently averages **`0.00100 IOTA/TX`** (standard single-action PTB at `reference_gas_price = 0.000001 IOTA`), whereas complex multi-step DeFi/Perps PTBs (`REAL Markets`, `Pyth Lazer`) average **`0.00200 IOTA/TX`**. Complex multi-object Trade Finance settlement PTBs (minting Title NFT + stablecoin settlement + vault update) or multi-module DPP writes realistically range **`0.0015–0.0050 IOTA/TX`**.
3. **Deterministic vs. Stochastic Live Baselines:** Because **JUMBO BLOCK (`JB-ANCHOR-V1`)** launched production on `2026-11-21` with deterministic 30-minute firmware cadence (`48 TX/day/plant`), dividing 23 days of production by 90 days would understate its live steady-state by `73%`. The model therefore anchors JUMBO BLOCK's `t = 0` live run-rate directly to `active_verified_plants × 17,520 TX/yr` (read from `jumbo-block.anchor_telemetry.active_verified_plants`, fallback `1`).
4. **Honest Monetary Context (`deflation_reality_check`):** Current 7-epoch validator rewards average **`767,000 IOTA/day`** (`~279.96M IOTA/yr`), while total mainnet burn (dominated by HFT) averages **`2,207 IOTA/day`** (`0.29%` of issuance). Ultra-low enterprise fees (`0.001–0.0025 IOTA/TX`) are a **feature** that unlocks commercial adoption — meaning Real-World adoption primarily drives **economic utility, RWA/Trade Finance TVL, Storage Fund lockups, and institutional credibility**, rather than single-handedly making `IOTA` net deflationary at `<100M TX/day`.

---

## B.2 Strict 3-Layer Visual & Mathematical Separation Rule

To prevent any confusion between observed facts and forward hypotheses, the Projection Engine and its chart strictly separate three distinct layers:

1. **Layer 1 — Verified On-Chain Historical Reality (Solid Emerald `#15803D`, `2px`, Past → `LAST COMPLETE UTC DAY`):**
   - Computed directly from `snapshot.json -> sentio_historical.daily_activity_all` (or entity `daily_series` when `Excl. TuringCerts` is toggled), aggregated into **monthly annualized run-rates** `(month_tx / complete_days_in_month) × 365` (or monthly TX totals — user-toggleable, default: **Monthly TX** with annualized run-rate in tooltip & KPI cards) across the trailing 12–18 months.
   - Separated from the forecast zone by a sharp vertical `1px` black hairline labeled **`TODAY · VERIFIED CUTOFF (YYYY-MM-DD)`**.
2. **Layer 2 — Pure Historical Baseline Run-Rate (Dashed Neutral Grey `#737373`, `1.5px`, Forward 24 Months `2027-01 → 2028-12`):**
   - Flat reference trajectory showing what happens if **zero new catalysts scale** and every currently live deployment simply maintains its observed trailing baseline (`~2.07M TX/yr` total, or `~55.5K TX/yr` excluding TuringCerts).
3. **Layer 3 — Catalyst-Driven Projections (Cobalt `#1E40AF` Active Line + Shaded `Conservative → Ambitious` Confidence Envelope, Forward 24 Months `2027-01 → 2028-12`):**
   - Shaded Cobalt confidence band (`fill="rgba(30,64,175,0.08)"`, bounded by dotted `#93C5FD` / `#1E40AF` Conservative lower edge and Ambitious upper edge) ALWAYS visible behind the active scenario curve so users immediately see uncertainty magnitude.
   - Solid `2px` Cobalt `#1E40AF` curve displays the currently selected preset (`Conservative`, `Base`, `Ambitious`) — or switches to crisp `2px` Teal `#0F766E` labeled **`CUSTOM USER SCENARIO`** the instant a user moves any slider!

---

## B.3 Exact Mathematical Specification & Zero Double-Counting Proof

### 1. Dynamic Live Baseline Extraction (Zero Double-Counting)

Let $W \in \{30, 90, 180\}$ be the user-selected trailing complete-day window (default $W = 90$). For each tracked entity $e$ in `sentio_historical.entity_attribution`, let $\text{tx}_W(e)$ be its observed complete-day transactions over window $W$, and define its annualized live run-rate:

$$R_{\text{live}}(e) = \frac{\text{tx}_W(e)}{W} \times 365$$

The 6 individually modeled drivers cover disjoint sets of registry entity IDs:

| Driver Key | Mapped Registry Entity IDs | Live $t=0$ Annualized Run-Rate $R_{k,\text{live}}$ Formula |
| :--- | :--- | :--- |
| `jumbo_block` | `["jumbo-block"]` | `active_verified_plants × 17,520` *(reads `anchor_telemetry.active_verified_plants`, fallback `1` if `tx_30d > 0`)* |
| `twin_corridors` | `["twin-immutable-proof", "tlip"]` | $R_{\text{live}}(\text{twin-immutable-proof}) + R_{\text{live}}(\text{tlip})$ |
| `trade_finance` | `["iota-trade-finance", "salus-platform"]` | $R_{\text{live}}(\text{iota-trade-finance}) + R_{\text{live}}(\text{salus-platform})$ *(gracefully `0` if `iota-trade-finance` not yet present)* |
| `eu_dpp` | `["orobo", "siemens-sirius-dpp", "objectid"]` | $R_{\text{live}}(\text{orobo}) + R_{\text{live}}(\text{siemens-sirius-dpp}) + R_{\text{live}}(\text{objectid})$ |
| `turingcerts` | `["turingcerts"]` | $R_{\text{live}}(\text{turingcerts})$ *(set to `0` when `excludeTuringCerts === true`)* |
| `public_identity` | `["incucai-id", "gleif-vlei", "wot-id"]` | $R_{\text{live}}(\text{incucai-id}) + R_{\text{live}}(\text{gleif-vlei}) + R_{\text{live}}(\text{wot-id})$ |

To guarantee **zero double-counting AND zero omission**, all remaining live Real-World projects (`seedlot`, `bolt-earth-realfi`, or any future project added to `entities.yaml`) plus unattributed `IOTA Frameworks` traffic (excluding `wot-id`, which is inside `public_identity`) form the **Residual Unmodeled Baseline**:

$$R_{\text{residual}} = \max\!\left(0,\; \frac{\text{win.real\_world\_projects\_tx} + \text{win.iota\_frameworks\_tx}}{W} \times 365 - \sum_{e \in \text{Mapped}} R_{\text{live}}(e)\right)$$

*(Note: Because `jumbo_block`'s live run-rate uses its deterministic `active_verified_plants × 17,520` steady-state, subtracting raw `R_live(jumbo-block)` when calculating $R_{\text{residual}}$ ensures the residual never turns negative or double-counts JUMBO BLOCK.)*

Therefore, the **Pure Historical Baseline Run-Rate** (Layer 2) is cleanly:

$$R_{\text{baseline\_total}} = R_{\text{residual}} + \sum_{k=1}^{6} R_{k,\text{live}}$$

### 2. Driver Target Formulas & Smoothstep Monthly Ramp ($t = 1 \dots 24$ Months)

For each forward month $t \in \{1, 2, \dots, 24\}$ (representing Month 1 = `2027-01` through Month 24 = `2028-12`, dynamically offset from `complete_utc_day_cutoff`), each catalyst driver $k$ transitions smoothly from its live baseline $R_{k,\text{live}}$ to its user-selected / preset target annualized run-rate $R_{k,\text{target}}$ starting at catalyst activation month $t_{\text{start}, k}$ over ramp duration $t_{\text{ramp}, k}$:

$$u_k(t) = \text{clamp}\!\left(\frac{t - t_{\text{start}, k}}{t_{\text{ramp}, k}},\; 0,\; 1\right)$$

$$S_k(t) = 3 \cdot u_k(t)^2 - 2 \cdot u_k(t)^3 \quad \in [0, 1]$$

$$R_k(t) = R_{k,\text{live}} + \left(R_{k,\text{target}} - R_{k,\text{live}}\right) \cdot S_k(t)$$

*Why this formula is auditable and safe:*
- If a user sets a slider **below** today's live baseline (for example, testing TuringCerts contraction at `0.5×`), $R_{k,\text{target}} - R_{k,\text{live}} < 0$, so the model transparently projects **downside contraction**, not just upside growth!
- Before a catalyst's launch/mandate date ($t \le t_{\text{start}, k}$), $S_k(t) = 0$ and the driver stays strictly flat at its observed mainnet baseline.
- Total projected annualized run-rate at month $t$ is:

$$R_{\text{total}}(t) = R_{\text{residual}} + \sum_{k=1}^{6} R_k(t)$$

- Monthly transaction volume in month $t$ is:

$$\text{TX}_{\text{month}}(t) = \frac{R_{\text{total}}(t)}{12}$$

- Cumulative 24-month projected transactions (`2027–2028`) are $\sum_{t=1}^{24} \text{TX}_{\text{month}}(t)$.

### 3. Gas-Burn, Issuance Offset, Throughput & Storage Economics

Each driver carries an empirically calibrated base gas fee per transaction $g_k$ (`IOTA/TX`), optionally scaled by a global **Fee Sensitivity Mode** (`observed` = per-driver empirical fees; `blended_002` = `0.0020 IOTA/TX` across all drivers; `complex_005` = `0.0050 IOTA/TX` across all drivers):

$$G_{\text{annual}}(t) = R_{\text{residual}} \cdot g_{\text{res}} + \sum_{k=1}^{6} R_k(t) \cdot g_k \quad [\text{IOTA/year}]$$

$$G_{\text{daily}}(t) = \frac{G_{\text{annual}}(t)}{365} \quad [\text{IOTA/day}]$$

$$\text{Issuance\_Offset\_Pct}(t) = \frac{G_{\text{daily}}(t)}{\text{avg\_epoch\_rewards\_iota}} \times 100\%$$

$$\text{Implied\_TPS}(t) = \frac{R_{\text{total}}(t)}{365 \times 86{,}400}$$

$$\text{Enterprise\_USD\_per\_1000\_TX}(g_k) = 1000 \times g_k \times P_{\text{IOTA\_USD}}$$

*(where `avg_epoch_rewards_iota` is read live from `network_and_monetary.deflation_reality_check.avg_epoch_rewards_iota` [currently `767,000.3 IOTA/day`] and $P_{\text{IOTA\_USD}}$ from `market_and_derivatives.spot_reference_price_usd`).*

**Storage Fund Distinction (Explicit Disclosure):**
- **Stateless Event Drivers (`JUMBO BLOCK`):** Emits `Anchored` Move events with **0 persistent objects created** → `0 IOTA` locked in the Storage Fund regardless of scale.
- **Persistent Object Drivers (`TWIN`, `Trade Finance`, `EU DPP`, `TuringCerts`, `IncucaiID`):** Each newly created locked notarization, DID, Title NFT, or DPP object locks a small **100% refundable** Storage Fund deposit (`~0.001–0.015 IOTA` depending on byte size) for the lifetime of the object — adding incremental circulating-supply lockup on top of permanent gas burn (shown as a qualitative architectural note rather than guessing byte sizes).

---

## B.4 Audited Catalyst Driver Catalog (Formulas, Unit Economics, Sources & Presets)

### Driver 1 — JUMBO BLOCK Industrial IoT Anchoring (`jumbo_block`)
- **Live On-Chain Status (`2026-12-13`):** `1` verified production stormwater/rainwater KRITIS plant running immutable Move contract `JB-ANCHOR-V1` (`0x1a99369f...`) since `2026-11-21` (`1,174 TX` all-time incl. 48h pre-launch validation; steady `48 TX/day`, `0.0010 IOTA/TX`, `0%` gas-sponsored, stateless `Anchored` events).
- **Exact Formula:** `TX_annual = active_plants × 48 × 365 = active_plants × 17,520 TX/yr` · `Gas = TX_annual × 0.0010 IOTA/TX`.
- **Catalyst Timing:** Live now (`t_start = 0`, `t_ramp = 24` months).
- **Confidence Rating:** **HIGH on TX/plant** (deterministic firmware cadence); **MEDIUM on plant rollout** (depends on Zanni Group commercial/municipal KRITIS & NIS-2 adoption across Germany/EU).
- **Presets (End-2028 Target):**
  - **Conservative:** `10 plants` → `175,200 TX/yr` (`480 TX/day`, `175.2 IOTA/yr`)
  - **Base:** `50 plants` → `876,000 TX/yr` (`2,400 TX/day`, `876.0 IOTA/yr`)
  - **Ambitious:** `250 plants` → `4,380,000 TX/yr` (`12,000 TX/day`, `4,380.0 IOTA/yr`)
- **Primary Sources:**
  - JUMBO BLOCK Technical Blog — `JB-ANCHOR-V1` (Nov 2026): `https://jumboblock.de/de/blog/jb-anchor-v1-iota-verankerung/`
  - JUMBO BLOCK Live IoT Dashboard: `https://jumboblock.de/de/dashboard-iot/`

### Driver 2 — TWIN & TLIP Cross-Border Trade Corridors (`twin_corridors`)
- **Live On-Chain Status (`2026-12-13`):** `TWIN` Era 2 running daily over shared `IOTA Notarization` & `IOTA Identity` rails (`15,980 TX` all-time across Era 1 + Era 2; `6,329 TX` in trailing 90D = `~25.7K TX/yr` annualized, `100%` gas-sponsored, `0.0010 IOTA/TX`). `TLIP` legacy dedicated contract `0xdeadee97...` (`13 TX` all-time).
- **Catalyst Evidence:** TWIN Foundation launched May 8, 2025 (WEF, TradeMark Africa, Tony Blair Institute, IOTA Foundation). **ADAPT** (Africa Digital Access and Public Infrastructure for Trade) announced Nov 17, 2025 with **Kenya, Morocco, and Nigeria** confirmed as pioneer implementation countries on May 19, 2026. Kenya's UK/EU horticultural corridors (flowers, avocados, coffee, tea) historically involve 20–100+ documents/events per consignment; anchoring milestone customs, phytosanitary, eBL, and origin proofs generates an estimated **`25 TX/shipment`** (explicitly documented model constant).
- **Exact Formula:** `TX_annual = active_corridors × shipments_per_corridor_per_month × 12 × 25 TX/shipment` · `Gas = TX_annual × 0.0010 IOTA/TX`.
- **Catalyst Timing:** Live pilot corridors now; ADAPT & UK/EU scale-up starts `t_start = 2` (`2027-02`), `t_ramp = 22` months.
- **Confidence Rating:** **MEDIUM** (strong sovereign/WEF/TradeMark Africa institutional backing and live Era 2 rail, but government customs single-window onboarding timelines are historically lumpy).
- **Presets (End-2028 Target):**
  - **Conservative:** `3 corridors × 300 shipments/mo × 25 TX` → `270,000 TX/yr` (`740 TX/day`, `270.0 IOTA/yr`)
  - **Base:** `8 corridors × 1,500 shipments/mo × 25 TX` → `3,600,000 TX/yr` (`9,863 TX/day`, `3,600.0 IOTA/yr`)
  - **Ambitious:** `20 corridors × 4,000 shipments/mo × 25 TX` → `24,000,000 TX/yr` (`65,753 TX/day`, `24,000.0 IOTA/yr`)
- **Primary Sources:**
  - IOTA Blog — *TWIN Foundation Launched* (2025-05-08): `https://blog.iota.org/twin-foundation-launched/`
  - IOTA Blog — *ADAPT: Building Africa's Digital Trade Future* (2025-11-17): `https://blog.iota.org/adapt-building-africas-digital-trade-future/`
  - IOTA Blog — *Kenya, Morocco, and Nigeria Lead First ADAPT Implementations* (2026-05-19): `https://blog.iota.org/`
  - TWIN Official Portal: `https://www.twin.org/` · TradeMark Africa: `https://www.trademarkafrica.com/`

### Driver 3 — IOTA Trade Finance Platform & Salus v2 (`trade_finance`)
- **Live On-Chain Status (`2026-12`):**
  - **Salus v1:** Tokenized **>$5M** across **~80 critical-mineral trades** (tantalum, tin, niobium; `60` per-batch Move packages, `157 TX` all-time on v1; Salus v2 gas-sponsored test package `0x481612a1...` live Dec 2026). Implied empirical average ticket size: **`$5,000,000 / 80 ≈ $62,500–$65,000 per trade`**.
  - **IOTA Trade Finance Platform Pilot (Nov 16–30, 2026):** First live agricultural commodity pilot (640 bags green coffee, Nairobi → New Orleans) generated **`47 TX`** across participant DIDs and blind W3C DataIntegrityProof trade notarizations (`iota-trade-finance` split cleanly by `data-pipeline`).
- **Catalyst Evidence:** Official December 15, 2026 blog post (*"IOTA in 2027: How We're Bringing Trade Finance Onchain"*) announces **early 2027 public platform launch** with Tokenized Title NFTs, On-Chain Partner Vaults, and `USDT0`/`VUSD` stablecoin settlement. Full financed lifecycle (DID onboarding + document proofs + Title NFT mint/transfer + vault drawdown/repayment) models at **`50 TX/trade`** at **`0.0025 IOTA/TX`** (higher than simple notarization due to multi-call DeFi/NFT PTBs).
- **Exact Formula:** `TX_annual = monthly_financed_trades × 12 × 50 TX/trade` · `Gas = TX_annual × 0.0025 IOTA/TX` · `Implied Annual GMV = monthly_financed_trades × 12 × $65,000`.
- **Catalyst Timing:** Early 2027 public launch (`t_start = 3` = `2027-03`, `t_ramp = 21` months).
- **Confidence Rating:** **MEDIUM** (live pilot already verified on mainnet, clear early-2027 launch roadmap, but trade-finance liquidity ramp depends on institutional credit/vault capital).
- **Presets (End-2028 Target):**
  - **Conservative:** `50 trades/mo` (`600/yr`, `~$39M` GMV) → `30,000 TX/yr` (`82 TX/day`, `75.0 IOTA/yr`)
  - **Base:** `350 trades/mo` (`4,200/yr`, `~$273M` GMV) → `210,000 TX/yr` (`575 TX/day`, `525.0 IOTA/yr`)
  - **Ambitious:** `2,000 trades/mo` (`24,000/yr`, `~$1.56B` GMV) → `1,200,000 TX/yr` (`3,288 TX/day`, `3,000.0 IOTA/yr`)
- **Primary Sources:**
  - IOTA Blog — *IOTA in 2027: How We're Bringing Trade Finance Onchain* (2026-12-15): `https://blog.iota.org/iota-in-2027-how-were-bringing-trade-finance-onchain/`
  - IOTA Blog — *Trade Finance, Reinvented* (Salus $5M / 80 trades): `https://blog.iota.org/trade-finance-reinvented-unlocking-a-2-5t-gap-through-tokenization/`
  - Salus Platform: `https://www.salusplatform.com/`

### Driver 4 — EU Digital Product Passports & Industrial Audit Trails (`eu_dpp`)
- **Live On-Chain Status (`2026-12-13`):** Pre-mandate pilot scale across three verified mainnet deployments: **Orobo** (`922 TX` all-time across 6 verified traceability contracts; `72 TX` in Dec 2026 battery passport records with GLC Recycle), **Siemens / ifak TrustPass** (`42 TX` live SIRIUS 3RW55 industrial AAS checkbook pilot on `IOTA Audit Trails`), and **ObjectID** (`1,704 TX` all-time across 29 `oid_*` packages). Combined 90D run-rate: `~556 TX/yr`.
- **Catalyst Evidence (Hard EU Legal Mandate):** Under **Article 77 of EU Regulation (EU) 2023/1542**, item-level **Digital Battery Passports become legally mandatory on February 18, 2027** for every EV battery, light-means-of-transport (LMT) battery, and industrial battery `>2 kWh` placed on the EU market (millions of physical units/year across Europe, with >2.5M+ BEV batteries alone plus millions of e-bike/stationary storage packs). **EU ESPR ((EU) 2024/1781)** extends DPPs horizontally to industrial equipment, electronics, and textiles from 2027 onward.
- **Honest Market-Share Discipline:** IOTA competes with centralized SaaS DPP providers and other ledgers, so presets model strictly realistic niche-to-commercial capture (`25K` → `250K` → `2.5M` passports/yr on IOTA — roughly `<0.2%` to `~2–5%` of eligible EU battery + industrial/AAS units). Each passport lifecycle averages **`4 TX/passport`** (mint/register + manufacturing provenance + ownership/compliance update + service/recycling checkpoint) at **`0.0015 IOTA/TX`**.
- **Exact Formula:** `TX_annual = annual_passports_issued × 4 TX/passport` · `Gas = TX_annual × 0.0015 IOTA/TX`.
- **Catalyst Timing:** Legal enforcement trigger `t_start = 2` (`2027-02`, EU Battery Regulation deadline), `t_ramp = 22` months.
- **Confidence Rating:** **LOW–MEDIUM** (regulatory deadline is 100% legally fixed, but IOTA's exact commercial market share vs. off-chain cloud DPP vendors remains an open competitive variable).
- **Presets (End-2028 Target):**
  - **Conservative:** `25,000 passports/yr` → `100,000 TX/yr` (`274 TX/day`, `150.0 IOTA/yr`)
  - **Base:** `250,000 passports/yr` → `1,000,000 TX/yr` (`2,740 TX/day`, `1,500.0 IOTA/yr`)
  - **Ambitious:** `2,500,000 passports/yr` → `10,000,000 TX/yr` (`27,397 TX/day`, `15,000.0 IOTA/yr`)
- **Primary Sources:**
  - EU Batteries Regulation (EU) 2023/1542, Art. 77 (mandatory Feb 18, 2027) & EU ESPR (EU) 2024/1781
  - IOTA Blog — *Orobo & IOTA: Trusted Product Data for Trade* (2026-04-09): `https://blog.iota.org/orobo-trusted-product-data/`
  - IOTA Blog — *IOTA Audit Trails* (2026-06-11): `https://blog.iota.org/iota-audit-trails/`
  - Orobo Docs: `https://orobo.io/documents` · ObjectID: `https://objectid.io/`

### Driver 5 — TuringCerts / Turing Space Verifiable Credentials (`turingcerts`)
- **Live On-Chain Status (`2026-12-13`):** The flagship live Real-World volume anchor on IOTA Mainnet: **`1,352,920 TX` all-time**, **`497,751 TX` in trailing 90D** (`5,531 TX/day`, **`~2.02M TX/yr`** annualized), `100%` gas-sponsored, `0.0010 IOTA/TX`, combining dedicated `turingcerts::create` with v2 SD-JWT anchoring on `IOTA Notarization` & `IOTA Identity`.
- **Catalyst Evidence:** Deployed across `500+` institutions (Taiwan Ministry of Digital Affairs, Fubon financial/sustainability ecosystem, Taiwan Renewable Energy Certificates, Dai Nippon Printing hospitality/travel verification pilots in Japan, universities in Asia/US/Europe, WHO/PMNCH).
- **Exact Formula:** `TX_annual = R_live(turingcerts) × growth_multiplier` (`growth_multiplier` ranges `0.5×` to `5.0×`, explicitly allowing contraction stress-testing!) · `Gas = TX_annual × 0.0010 IOTA/TX`.
- **Catalyst Timing:** Live scaled production (`t_start = 0`, `t_ramp = 24` months).
- **Confidence Rating:** **HIGH** (already producing `~150K–210K TX/month` organically on mainnet; downside risk transparently testable down to `0.5×`).
- **Presets (End-2028 Target, anchored to live 90D `2.019M TX/yr`):**
  - **Conservative:** `1.0×` (flat plateau, zero additional growth) → `2,018,657 TX/yr` (`5,531 TX/day`, `2,018.7 IOTA/yr`)
  - **Base:** `1.8×` → `3,633,582 TX/yr` (`9,955 TX/day`, `3,633.6 IOTA/yr`)
  - **Ambitious:** `3.5×` → `7,065,299 TX/yr` (`19,357 TX/day`, `7,065.3 IOTA/yr`)
- **Primary Sources:**
  - TuringCerts Official Portal: `https://www.turingcerts.com/`
  - IOTA Showcase — Turing Space: `https://www.iota.org/learn/showcases/turing-space`

### Driver 6 — Public Sector Digital Identity & Trust Federations (`public_identity`)
- **Live On-Chain Status (`2026-12-13`):**
  - **IncucaiID (Argentina INCUCAI × Extrimian):** Live since `2026-06-10` under INCUCAI Resolution 199/2026 (`998 TX` all-time; `103 TX` in 90D), connecting INCUCAI with all `24` provincial agencies via `IOTA Hierarchies`, `IOTA Identity`, and `IOTA Notarization` (`100%` gas-sponsored, `0.0010 IOTA/TX`). Initial scope covers heart/lung waiting-list clinical signing (`C20` PDFs).
  - **WoT-ID:** Active 20-version decentralized Web-of-Trust lineage (`1,836 TX` all-time; `801 TX` in 90D).
  - **GLEIF vLEI:** Strategic partnership linking corporate verifiable Legal Entity Identifiers with `IOTA Identity`, `Hierarchies`, and `TWIN` (`watchlist` today).
- **Catalyst Evidence:** Argentina's national SINTRA system manages **`~7,350` active organ waiting-list patients** and **`~4,500–5,400` annual organ/cornea transplants** across `24` provincial authorities under the *2026–2028 Strategic Federal Plan*, expanding beyond heart/lung into renal, hepatic, and tissue clinical workflows. Pairing SINTRA expansion with GLEIF vLEI corporate trade-party credentialing across TWIN corridors models at **`3 TX/workflow`** (DID verification + document hash notarization + counter-signature/audit entry) at **`0.0010 IOTA/TX`**.
- **Exact Formula:** `TX_annual = monthly_verified_workflows × 12 × 3 TX/workflow` · `Gas = TX_annual × 0.0010 IOTA/TX`.
- **Catalyst Timing:** Live initial rollout now; multi-province & vLEI expansion `t_start = 3` (`2027-03`), `t_ramp = 21` months.
- **Confidence Rating:** **MEDIUM** (IncucaiID is already live in national public healthcare, while GLEIF vLEI mainnet volume depends on TWIN corporate onboarding).
- **Presets (End-2028 Target):**
  - **Conservative:** `1,000 workflows/mo` → `36,000 TX/yr` (`99 TX/day`, `36.0 IOTA/yr`)
  - **Base:** `10,000 workflows/mo` → `360,000 TX/yr` (`986 TX/day`, `360.0 IOTA/yr`)
  - **Ambitious:** `60,000 workflows/mo` → `2,160,000 TX/yr` (`5,918 TX/day`, `2,160.0 IOTA/yr`)
- **Primary Sources:**
  - IOTA Blog — *A National Health Authority, Live and Verifiable on IOTA* (2026-07-30): `https://blog.iota.org/extrimian-incucai-iota/`
  - INCUCAI / SINTRA National Statistics (Argentina Ministry of Health, 2025–2026): `https://www.argentina.gob.ar/salud/incucai`
  - GLEIF vLEI Framework: `https://www.gleif.org/en/vlei/introducing-the-verifiable-lei-vlei`

---

## B.5 Complete Audited Scenario Summary (Anchored to Live `2026-12-13` 90D Baseline)

All numbers below were programmatically cross-checked against `data/snapshot.json` (`90D` baseline adjusted for JUMBO BLOCK's live 1-plant deterministic cadence = **`2,074,121 TX/yr`** total, of which **`55,464 TX/yr`** is Non-TuringCerts):

| Driver / Metric | Live 90D Adjusted Baseline | Conservative (End-2028) | Base (End-2028) | Ambitious (End-2028) | Base Fee (`IOTA/TX`) |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **1. JUMBO BLOCK IoT (`JB-ANCHOR-V1`)** | 17,520 *(1 plant)* | 175,200 *(10 plants)* | 876,000 *(50 plants)* | 4,380,000 *(250 plants)* | `0.0010` |
| **2. TWIN / TLIP Trade Corridors** | 25,668 *(live Era 2)* | 270,000 *(3×300/mo)* | 3,600,000 *(8×1,500/mo)* | 24,000,000 *(20×4,000/mo)* | `0.0010` |
| **3. Trade Finance & Salus v2** | *(in TWIN pre-split)* | 30,000 *(50/mo · ~$39M)* | 210,000 *(350/mo · ~$273M)* | 1,200,000 *(2,000/mo · ~$1.56B)* | `0.0025` |
| **4. EU DPP & Industrial Audit Trails** | 556 *(pilots)* | 100,000 *(25K/yr)* | 1,000,000 *(250K/yr)* | 10,000,000 *(2.5M/yr)* | `0.0015` |
| **5. TuringCerts Credentials** | 2,018,657 *(1.0×)* | 2,018,657 *(1.0×)* | 3,633,582 *(1.8×)* | 7,065,299 *(3.5×)* | `0.0010` |
| **6. Public Sector ID & vLEI** | 3,666 *(live)* | 36,000 *(1K/mo)* | 360,000 *(10K/mo)* | 2,160,000 *(60K/mo)* | `0.0010` |
| **Residual Unmodeled Baseline** | 8,054 | 8,054 | 8,054 | 8,054 | `0.0010` |
| **TOTAL REAL-WORLD TX / YEAR** | **2,074,121** | **2,637,911** | **9,687,637** | **48,813,353** | — |
| **Daily Run-Rate (TX / Day)** | 5,683 | 7,227 | 26,541 | 133,735 | — |
| **Implied Real-World TPS** | `0.066 TPS` | `0.084 TPS` | `0.307 TPS` | `1.548 TPS` | — |
| **Growth Multiple vs. Live 90D Total** | `1.0×` | `1.3×` | `4.7×` | `23.5×` | — |
| **TOTAL EXCL. TURINGCERTS (TX / YR)** | **55,464** | **619,254** | **6,054,054** | **41,748,054** | — |
| **Growth Multiple Excl. TuringCerts** | `1.0×` | **`11.2×`** | **`109.2×`** | **`752.7×`** | — |
| **Gas Burn — Base RW Fees (`IOTA/yr`)** | `2,074.1 IOTA` | `2,732.9 IOTA` | `10,502.6 IOTA` | `55,613.4 IOTA` | Observed |
| **Gas Burn — Base RW Fees (`IOTA/day`)** | `5.68 IOTA/d` | `7.49 IOTA/d` | `28.77 IOTA/d` | `152.37 IOTA/d` | Observed |
| **% of Daily Staking Issuance (`767K/d`)** | `0.0007%` | `0.0010%` | `0.0038%` | `0.0199%` | Observed |
| **Gas Burn — Complex `0.005 IOTA/TX` (`IOTA/d`)** | `28.41 IOTA/d` | `36.14 IOTA/d` | `132.71 IOTA/d` | `668.68 IOTA/d` | Stress Test |

### Key Analytical Takeaways Surfaced Automatically to the Visitor
1. **Diversification Inflection:** Even in the **Base** scenario (`9.69M TX/yr`), non-TuringCerts enterprise volume scales **~109×**, transforming IOTA's Real-World mix from `97%` single-tenant (`TuringCerts`) into a genuinely multi-sector enterprise ledger (`37%` TWIN trade, `38%` TuringCerts, `10%` EU DPP, `9%` JUMBO BLOCK IoT, `4%` Public ID, `2%` Trade Finance + `~$273M/yr` financed commodity GMV).
2. **Transparent Monetary Reality:** Because IOTA's gas fees are intentionally low (`0.001–0.0025 IOTA/TX`), Real-World adoption in 2027–2028 burns **`7.5–152.4 IOTA/day`** (`0.001%–0.020%` of daily validator rewards). Real-World adoption is therefore evaluated honestly as an **economic utility, RWA capital-flow, and ecosystem demand catalyst**, while protocol deflation remains governed by total network throughput (DeFi + HFT + mass-scale enterprise) as modeled in `Monetary & Staking`.

---

## B.6 Frontend-Ready Configuration Schema & Reference Engine (`web/`)

The frontend builder can drop the following self-contained config + deterministic pure-JS calculator directly into a new classic script `web/projection.js` (loaded right before `web/app.js` in `web/index.html`, matching `i18n.js` and `charts.js` so `file:///` works with zero CORS/module issues).

### 1. Declarative JSON/JS Configuration (`window.IOTA_PROJECTION_CONFIG`)

```javascript
window.IOTA_PROJECTION_CONFIG = {
  version: '1.0.0',
  horizon_months: 24,
  default_baseline_window: '90d', // '30d' | '90d' | '180d'
  default_preset: 'base',         // 'conservative' | 'base' | 'ambitious'
  fee_modes: {
    observed:    { label_en: 'Observed RW Fees (0.001–0.0025 IOTA)', label_de: 'Beobachtete RW-Gebühren (0,001–0,0025 IOTA)', override_iota: null },
    blended_002: { label_en: 'Blended PTB (0.002 IOTA/TX)',          label_de: 'Gemischte PTB (0,002 IOTA/TX)',               override_iota: 0.002 },
    complex_005: { label_en: 'Complex / Stress (0.005 IOTA/TX)',     label_de: 'Komplex / Stresstest (0,005 IOTA/TX)',        override_iota: 0.005 }
  },
  milestones: [
    { month_offset: 2, label_en: 'EU BATTERY DPP MANDATE (FEB 2027)', label_de: 'EU-BATTERIEPASS PFLICHT (FEB 2027)' },
    { month_offset: 3, label_en: 'TRADE FINANCE PUBLIC LAUNCH',       label_de: 'TRADE FINANCE START' },
    { month_offset: 9, label_en: 'ADAPT CORRIDOR SCALE-UP',           label_de: 'ADAPT-KORRIDOR-AUSBAU' }
  ],
  drivers: [
    {
      id: 'jumbo_block',
      entity_ids: ['jumbo-block'],
      name_en: 'JUMBO BLOCK IoT Plants (JB-ANCHOR-V1)',
      name_de: 'JUMBO BLOCK IoT-Anlagen (JB-ANCHOR-V1)',
      formula_en: 'Plants × 48 anchors/day × 365 days = Plants × 17,520 TX/yr',
      formula_de: 'Anlagen × 48 Anker/Tag × 365 Tage = Anlagen × 17.520 TX/Jahr',
      color: '#15803D',
      confidence: 'high_cadence',
      t_start_month: 0,
      t_ramp_months: 24,
      base_gas_iota_per_tx: 0.0010,
      storage_model: 'stateless_events',
      unit_tx_multiplier: 17520, // 48 * 365
      live_override: 'jumbo_block_plants',
      controls: [
        { key: 'jb_plants', label_en: 'Active Plants', label_de: 'Aktive Anlagen', min: 1, max: 500, step: 1, unit_en: 'plants', unit_de: 'Anlagen', scale: 'linear' }
      ],
      presets: {
        conservative: { jb_plants: 10 },
        base:         { jb_plants: 50 },
        ambitious:    { jb_plants: 250 }
      },
      source: { label: 'JUMBO BLOCK JB-ANCHOR-V1 (Nov 2026)', url: 'https://jumboblock.de/de/blog/jb-anchor-v1-iota-verankerung/' }
    },
    {
      id: 'twin_corridors',
      entity_ids: ['twin-immutable-proof', 'tlip'],
      name_en: 'TWIN / TLIP & ADAPT Trade Corridors',
      name_de: 'TWIN / TLIP & ADAPT Handelskorridore',
      formula_en: 'Corridors × Shipments/mo × 12 × 25 TX/shipment',
      formula_de: 'Korridore × Sendungen/Monat × 12 × 25 TX/Sendung',
      color: '#1E40AF',
      confidence: 'medium',
      t_start_month: 2,
      t_ramp_months: 22,
      base_gas_iota_per_tx: 0.0010,
      storage_model: 'shared_rail_objects',
      tx_per_shipment: 25,
      controls: [
        { key: 'twin_corridors', label_en: 'Active Corridors',        label_de: 'Aktive Korridore',        min: 1,  max: 30,   step: 1,  unit_en: 'corridors', unit_de: 'Korridore', scale: 'linear' },
        { key: 'twin_ship_mo',   label_en: 'Shipments / Corridor / Mo', label_de: 'Sendungen / Korridor / Mon.', min: 50, max: 6000, step: 50, unit_en: '/mo',       unit_de: '/Mon.',     scale: 'linear' }
      ],
      presets: {
        conservative: { twin_corridors: 3,  twin_ship_mo: 300 },
        base:         { twin_corridors: 8,  twin_ship_mo: 1500 },
        ambitious:    { twin_corridors: 20, twin_ship_mo: 4000 }
      },
      source: { label: 'TWIN Foundation & ADAPT (2025–2026)', url: 'https://blog.iota.org/adapt-building-africas-digital-trade-future/' }
    },
    {
      id: 'trade_finance',
      entity_ids: ['iota-trade-finance', 'salus-platform'],
      name_en: 'IOTA Trade Finance & Salus v2',
      name_de: 'IOTA Trade Finance & Salus v2',
      formula_en: 'Financed Trades/mo × 12 × 50 TX/trade (~$65K avg ticket)',
      formula_de: 'Finanzierte Trades/Mon. × 12 × 50 TX/Trade (~65.000 $ Ø-Volumen)',
      color: '#0F766E',
      confidence: 'medium',
      t_start_month: 3,
      t_ramp_months: 21,
      base_gas_iota_per_tx: 0.0025,
      storage_model: 'title_nft_and_vaults',
      tx_per_trade: 50,
      avg_trade_ticket_usd: 65000, // Calibrated from Salus verified >$5M / 80 trades
      controls: [
        { key: 'tf_trades_mo', label_en: 'Financed Trades / Month', label_de: 'Finanzierte Trades / Monat', min: 0, max: 4000, step: 10, unit_en: 'trades/mo', unit_de: 'Trades/Mon.', scale: 'linear' }
      ],
      presets: {
        conservative: { tf_trades_mo: 50 },
        base:         { tf_trades_mo: 350 },
        ambitious:    { tf_trades_mo: 2000 }
      },
      source: { label: 'IOTA in 2027 Blog (2026-12-15)', url: 'https://blog.iota.org/iota-in-2027-how-were-bringing-trade-finance-onchain/' }
    },
    {
      id: 'eu_dpp',
      entity_ids: ['orobo', 'siemens-sirius-dpp', 'objectid'],
      name_en: 'EU Digital Product Passports & Industrial AAS',
      name_de: 'EU-Produktpässe (DPP) & Industrie-AAS',
      formula_en: 'Annual Passports Issued × 4 lifecycle TX/passport',
      formula_de: 'Jährl. Produktpässe × 4 Lebenszyklus-TX/Pass',
      color: '#4338CA',
      confidence: 'low_medium',
      t_start_month: 2, // EU Battery Passport mandatory Feb 18, 2027
      t_ramp_months: 22,
      base_gas_iota_per_tx: 0.0015,
      storage_model: 'dpp_and_audit_objects',
      tx_per_passport: 4,
      controls: [
        // Log-friendly discrete steps or direct range for wide enterprise span
        { key: 'dpp_passports_k', label_en: 'Annual Passports (Thousands)', label_de: 'Pässe / Jahr (Tausend)', min: 0, max: 5000, step: 5, unit_en: 'K/yr', unit_de: 'Tsd./Jahr', scale: 'linear' }
      ],
      presets: {
        conservative: { dpp_passports_k: 25 },
        base:         { dpp_passports_k: 250 },
        ambitious:    { dpp_passports_k: 2500 }
      },
      source: { label: 'EU Reg 2023/1542 (Feb 2027) & Orobo / Audit Trails', url: 'https://blog.iota.org/orobo-trusted-product-data/' }
    },
    {
      id: 'turingcerts',
      entity_ids: ['turingcerts'],
      name_en: 'TuringCerts Verifiable Credentials',
      name_de: 'TuringCerts Nachweise & Zertifikate',
      formula_en: 'Live Trailing Run-Rate × Growth Factor (0.5× contraction to 5.0×)',
      formula_de: 'Aktuelle Run-Rate × Wachstumsfaktor (0,5× Rückgang bis 5,0×)',
      color: '#B45309',
      confidence: 'high',
      t_start_month: 0,
      t_ramp_months: 24,
      base_gas_iota_per_tx: 0.0010,
      storage_model: 'hybrid_pkg_and_shared_rail',
      is_turingcerts: true,
      controls: [
        { key: 'tc_mult', label_en: '24M Growth Factor', label_de: '24M-Wachstumsfaktor', min: 0.5, max: 5.0, step: 0.1, unit_en: '×', unit_de: '×', scale: 'linear' }
      ],
      presets: {
        conservative: { tc_mult: 1.0 },
        base:         { tc_mult: 1.8 },
        ambitious:    { tc_mult: 3.5 }
      },
      source: { label: 'Turing Space / IOTA Showcase (500+ Institutions)', url: 'https://www.iota.org/learn/showcases/turing-space' }
    },
    {
      id: 'public_identity',
      entity_ids: ['incucai-id', 'gleif-vlei', 'wot-id'],
      name_en: 'Public Sector ID & Trust Federations (IncucaiID, vLEI)',
      name_de: 'Behörden-ID & Vertrauensnetze (IncucaiID, vLEI)',
      formula_en: 'Verified Workflows/mo × 12 × 3 TX/workflow',
      formula_de: 'Verifizierte Vorgänge/Mon. × 12 × 3 TX/Vorgang',
      color: '#334155',
      confidence: 'medium',
      t_start_month: 3,
      t_ramp_months: 21,
      base_gas_iota_per_tx: 0.0010,
      storage_model: 'shared_rail_objects',
      tx_per_workflow: 3,
      controls: [
        { key: 'id_wf_mo', label_en: 'Verified Workflows / Month', label_de: 'Verifizierte Vorgänge / Mon.', min: 0, max: 100000, step: 500, unit_en: '/mo', unit_de: '/Mon.', scale: 'linear' }
      ],
      presets: {
        conservative: { id_wf_mo: 1000 },
        base:         { id_wf_mo: 10000 },
        ambitious:    { id_wf_mo: 60000 }
      },
      source: { label: 'INCUCAI × Extrimian (2026-07-30) & GLEIF vLEI', url: 'https://blog.iota.org/extrimian-incucai-iota/' }
    }
  ]
};
```

### 2. Deterministic Reference Calculation Engine (`computeProjectionModel`)

```javascript
/* Pure deterministic calculator — zero external dependencies, 100% unit-testable */
function smoothstep(t, tStart, tRamp) {
  if (t <= tStart) return 0;
  if (tRamp <= 0) return 1;
  const u = Math.max(0, Math.min(1, (t - tStart) / tRamp));
  return u * u * (3 - 2 * u);
}

function computeDriverTargetAnnualTx(driver, inputs, liveAnnualTx) {
  switch (driver.id) {
    case 'jumbo_block':
      return Number(inputs.jb_plants || 0) * driver.unit_tx_multiplier;
    case 'twin_corridors':
      return Number(inputs.twin_corridors || 0) * Number(inputs.twin_ship_mo || 0) * 12 * driver.tx_per_shipment;
    case 'trade_finance':
      return Number(inputs.tf_trades_mo || 0) * 12 * driver.tx_per_trade;
    case 'eu_dpp':
      return Number(inputs.dpp_passports_k || 0) * 1000 * driver.tx_per_passport;
    case 'turingcerts':
      return liveAnnualTx * Number(inputs.tc_mult != null ? inputs.tc_mult : 1.0);
    case 'public_identity':
      return Number(inputs.id_wf_mo || 0) * 12 * driver.tx_per_workflow;
    default:
      return liveAnnualTx;
  }
}

function computeProjectionModel(snapshot, config, opts) {
  const winKey = opts.baselineWindow || config.default_baseline_window; // '30d' | '90d' | '180d'
  const exclTc = Boolean(opts.excludeTuringCerts);
  const feeMode = config.fee_modes[opts.feeMode || 'observed'] || config.fee_modes.observed;
  const sh = snapshot.sentio_historical || {};
  const win = (sh.activity_windows || {})[winKey] || (sh.activity_windows || {})['90d'];
  const winDays = Number(win.days_covered || 90);
  const txField = 'tx_' + winKey;

  // 1. Index all live entities from snapshot.json
  const ea = sh.entity_attribution || {};
  const entById = {};
  (ea.real_world_projects || []).concat(ea.iota_frameworks || []).forEach(function (e) {
    if (e && e.id) entById[e.id] = e;
  });

  // 2. Live baseline per driver + residual unmodeled baseline (zero double-counting)
  let rawMappedSumAnn = 0;
  const liveByDriver = {};
  config.drivers.forEach(function (d) {
    let rawSumWin = 0;
    d.entity_ids.forEach(function (id) {
      if (entById[id]) rawSumWin += Number(entById[id][txField] || 0);
    });
    const rawAnn = (rawSumWin / winDays) * 365;
    rawMappedSumAnn += rawAnn;

    if (d.is_turingcerts && exclTc) {
      liveByDriver[d.id] = 0;
    } else if (d.live_override === 'jumbo_block_plants') {
      const jb = entById['jumbo-block'] || {};
      const activePlants = (jb.anchor_telemetry && jb.anchor_telemetry.active_verified_plants != null)
        ? Number(jb.anchor_telemetry.active_verified_plants)
        : (Number(jb.tx_30d || 0) > 0 ? 1 : 0);
      liveByDriver[d.id] = Math.max(activePlants * d.unit_tx_multiplier, rawAnn);
    } else {
      liveByDriver[d.id] = rawAnn;
    }
  });

  const rawMacroAnn = ((Number(win.real_world_projects_tx || 0) + Number(win.iota_frameworks_tx || 0)) / winDays) * 365;
  const residualAnn = Math.max(0, rawMacroAnn - rawMappedSumAnn);

  function evaluateScenario(inputMap) {
    const H = config.horizon_months;
    const months = [];
    let cum24mTx = 0;
    let cum24mGasIota = 0;

    for (let m = 1; m <= H; m++) {
      let annTx = residualAnn;
      let annGas = residualAnn * (feeMode.override_iota != null ? feeMode.override_iota : 0.0010);
      const breakdown = { residual: residualAnn / 12 };

      config.drivers.forEach(function (d) {
        if (d.is_turingcerts && exclTc) {
          breakdown[d.id] = 0;
          return;
        }
        const liveAnn = liveByDriver[d.id] || 0;
        const targetAnn = computeDriverTargetAnnualTx(d, inputMap, liveAnn);
        const s = smoothstep(m, d.t_start_month, d.t_ramp_months);
        const curAnn = liveAnn + (targetAnn - liveAnn) * s;
        const gasPerTx = feeMode.override_iota != null ? feeMode.override_iota : d.base_gas_iota_per_tx;
        annTx += curAnn;
        annGas += curAnn * gasPerTx;
        breakdown[d.id] = curAnn / 12;
      });

      const monthlyTx = annTx / 12;
      const monthlyGas = annGas / 12;
      cum24mTx += monthlyTx;
      cum24mGasIota += monthlyGas;
      months.push({
        month_index: m,
        monthly_tx: monthlyTx,
        annualized_tx: annTx,
        daily_tx: annTx / 365,
        monthly_gas_iota: monthlyGas,
        annualized_gas_iota: annGas,
        breakdown_monthly: breakdown
      });
    }

    const endMonth = months[months.length - 1];
    const dailyIssuance = Number(
      snapshot.network_and_monetary &&
      snapshot.network_and_monetary.deflation_reality_check &&
      snapshot.network_and_monetary.deflation_reality_check.avg_epoch_rewards_iota
    ) || 767000;

    return {
      months: months,
      end_annual_tx: endMonth.annualized_tx,
      end_daily_tx: endMonth.daily_tx,
      end_tps: endMonth.annualized_tx / (365 * 86400),
      end_annual_gas_iota: endMonth.annualized_gas_iota,
      end_daily_gas_iota: endMonth.annualized_gas_iota / 365,
      end_issuance_offset_pct: ((endMonth.annualized_gas_iota / 365) / dailyIssuance) * 100,
      implied_tf_gmv_usd: Number(inputMap.tf_trades_mo || 0) * 12 * 65000,
      cum_24m_tx: cum24mTx,
      cum_24m_gas_iota: cum24mGasIota
    };
  }

  // Helper to merge preset inputs across all drivers
  function buildPresetInputs(presetKey) {
    const out = {};
    config.drivers.forEach(function (d) {
      Object.assign(out, d.presets[presetKey] || {});
    });
    return out;
  }

  const baselineTotalAnn = residualAnn + config.drivers.reduce(function (acc, d) {
    return acc + (liveByDriver[d.id] || 0);
  }, 0);

  return {
    window_key: winKey,
    exclude_turingcerts: exclTc,
    baseline_annual_tx: baselineTotalAnn,
    baseline_monthly_tx: baselineTotalAnn / 12,
    residual_annual_tx: residualAnn,
    live_by_driver: liveByDriver,
    scenarios: {
      conservative: evaluateScenario(buildPresetInputs('conservative')),
      base:         evaluateScenario(buildPresetInputs('base')),
      ambitious:    evaluateScenario(buildPresetInputs('ambitious')),
      active:       evaluateScenario(opts.activeInputs || buildPresetInputs(config.default_preset))
    }
  };
}

window.IOTA_PROJECTION = {
  smoothstep: smoothstep,
  computeDriverTargetAnnualTx: computeDriverTargetAnnualTx,
  computeProjectionModel: computeProjectionModel
};
```

---

## B.7 Exact Chart & Workbench Layout Specification (`web/charts.js` + `web/styles.css`)

To preserve Swiss Technical Editorial harmony and match the existing `.sim-grid`, `.scorecard-grid-4`, `.chart-card`, and `.swiss-table` CSS classes already in `web/styles.css`, the Outlook Workbench renders as Section **`[ 03 ]`** on the **`Real World`** tab (`#section-rw-outlook`):

```text
+----------------------------------------------------------------------------------+
| [ 03 ] REAL-WORLD TX & GAS-BURN OUTLOOK (2027–2028) · VERIFIED BASE + CATALYSTS  |
| Real-World Adoption Forecast & Unit-Economics Workbench                          |
| Controls: [Conservative | Base | Ambitious | Custom]  [All RW | Excl. TuringCerts]|
|           [Baseline: 30D | 90D | 180D]  [Fee Tier: Observed | 0.002 | 0.005 IOTA] |
+----------------------------------------------------------------------------------+
| [2028 TARGET TX/YR] | [DAILY PACE & TPS] | [GAS BURN & ISSUANCE] | [NON-TC / GMV]|
|  9.69M TX/yr        |  26,541 TX/day     |  10,503 IOTA/yr       |  109.2× ex-TC |
|  4.7× vs 90D base   |  0.307 TPS (<0.1%) |  28.8 IOTA/d (0.004%) |  ~$273M TF GMV|
+----------------------------------------------------------------------------------+
| DUAL-ZONE INLINE SVG TRAJECTORY CHART (renderRealWorldProjectionChart)           |
|                                                                                  |
|  VERIFIED ON-CHAIN HISTORY  |  FORWARD 24-MONTH PROJECTION (2027–2028)           |
|  (12–18 Complete Months)    |  Shaded Confidence Envelope (Cons. -> Amb.)        |
|                             |                                 ..---- Ambitious   |
|                             |                           ____--  (Cobalt Band)    |
|                             |                     ____--  Base / Active (2px     |
|                             |              _____--        Cobalt #1E40AF)        |
|         /\                  |  - - - - - - - - - - - - - - Dashed Grey Baseline  |
|  ______/  \___ (Solid       |  - - - - - - - - - - - - - - (Zero-Catalyst Rate)  |
|  Emerald #15803D)           |                                                    |
|                             ^ TODAY CUTOFF  |Feb'27 DPP |Mar'27 TF   |Q4'27 ADAPT|
+----------------------------------------------------------------------------------+
| LEFT 48%: 6 SWISS DRIVER SLIDERS          | RIGHT 52%: DRIVER AUDIT TABLE        |
| ----------------------------------------- | ------------------------------------ |
| [1] JUMBO BLOCK Plants        [50 plants] | Driver      | Live  | 2028  | Burn   |
|     ====|---------------  876,000 TX/yr   | JUMBO BLOCK | 17.5K | 876K  | 876    |
|     17,520 TX/yr/plant · [Source ↗]       | TWIN / TLIP | 25.7K | 3.60M | 3,600  |
| [2] TWIN Corridors [8] × Ship/mo [1,500]  | Trade Fin.  |    0  | 210K  | 525    |
|     3,600,000 TX/yr · [Source ↗]          | EU DPP/AAS  |  0.6K | 1.00M | 1,500  |
| [3] Trade Finance Deals/mo     [350/mo]   | TuringCerts | 2.02M | 3.63M | 3,634  |
|     210,000 TX/yr · ~$273M GMV [Source ↗] | Public ID   |  3.7K | 360K  | 360    |
| [4] EU DPP Passports/yr       [250K/yr]   | Residual    |  8.1K | 8.1K  | 8.1    |
|     1,000,000 TX/yr · [Source ↗]          | ------------------------------------ |
| [5] TuringCerts Growth Factor   [1.8×]    | TOTAL       | 2.07M | 9.69M | 10,503 |
|     3,633,582 TX/yr · [Source ↗]          |                                      |
| [6] Public ID Workflows/mo    [10,000/mo] | [ Test in Deflation Simulator -> ]   |
|     360,000 TX/yr · [Source ↗]            | [ Export Projection CSV ]            |
+----------------------------------------------------------------------------------+
| METHODOLOGICAL DISCLOSURE (Courier Prime 11px): Separates verified on-chain fact |
| from catalyst scenarios; gas burn reflects IOTA's ultra-low enterprise fee floor.|
+----------------------------------------------------------------------------------+
```

### Specific Visual & Interaction Details for `web/charts.js` (`renderRealWorldProjectionChart`)

1. **Exact SVG Dimensions & Typography:** Matches existing `charts.js` viewBox (`960 × 310`), `IBM Plex Mono` `10px` tabular axis labels, `1px` `#EFEFEF` horizontal gridlines, `niceCeilingDiv4()` Y-axis ticks (always whole/compact `TX/month` with `0` baseline — **no truncated Y-axis**; optional `Linear | Log` scale toggle ONLY if Ambitious vs. Historical spans `>25×`, defaulting strictly to **Linear** so slopes are never distorted!).
2. **Zone Split Marker:** Crisp vertical `1px solid #000000` rule at the exact boundary between the last complete historical month and Forecast Month 1, topped by a `0px`-radius monochrome tag: `VERIFIED HISTORY ◀ | ▶ SCENARIO MODEL`.
3. **Series Styling (Strict Palette):**
   - **Verified Historical Reality:** Solid `2px` Emerald `#15803D` line with subtle `#15803D` `6%` area wash + circular `2.5px` data points on each complete historical month.
   - **Pure Historical Baseline Run-Rate:** Dashed `1.5px` Neutral Grey `#737373` (`stroke-dasharray="4 4"`) horizontal projection across all 24 forecast months.
   - **Confidence Envelope (`Conservative` → `Ambitious`):** Closed SVG `<polygon>` / `<path>` filled with `rgba(30, 64, 175, 0.08)` and hairline `1px` dashed `#93C5FD` boundaries.
   - **Active Scenario Curve:** Solid `2.5px` Cobalt `#1E40AF` (when on `Conservative` / `Base` / `Ambitious` preset) or Teal `#0F766E` (when user edits any slider into `Custom`).
   - **Catalyst Milestone Ticks:** Subtle vertical `1px` `#E2E2E2` tick markers along the X-axis at Month 2 (`FEB '27 EU BATTERY DPP`), Month 3 (`MAR '27 TRADE FINANCE`), and Month 9 (`ADAPT SCALE-UP`).
4. **Interactive Hover Tooltip (`#svg-tooltip`):**
   - Hovering any **historical month** shows: `YYYY-MM (VERIFIED ON-CHAIN)`, `Monthly TX`, `Daily Avg`, `Annualized Pace`, and a subtle `OBSERVED FACT` footer.
   - Hovering any **forecast month** shows: `YYYY-MM (SCENARIO PROJECTION — MONTH +N)`, `Active Scenario Monthly TX` + `Annualized Pace`, `Baseline Run-Rate`, `Conservative–Ambitious Range`, `Implied Daily Gas Burn (IOTA/day)`, AND the **top 3 contributing drivers** for that month.
5. **Cross-Tab Monetary Bridge:** Clicking **`Test this TX volume in Deflation Reality Check →`** switches to `Monetary & Staking`, scrolls smoothly to `#section-reality`, and highlights the exact additional daily `IOTA` burn implied by the user's Real-World scenario alongside current HFT + DeFi burn — keeping the entire dashboard unified as a single, honest analytical instrument.

---

## B.8 Implementation Handoff Checklist for `frontend-builder`

1. Create `web/projection.js` containing `window.IOTA_PROJECTION_CONFIG` and `window.IOTA_PROJECTION.computeProjectionModel(...)`; load via `<script src="./projection.js"></script>` in `web/index.html` before `app.js`.
2. Add `renderRealWorldProjectionChart(...)` and `renderUptimeBarcode(...)` to `web/charts.js` (pure inline SVG, `0px` radius, EN + DE tooltips).
3. Add bilingual (`en` + `de`) dictionary keys in `web/i18n.js` for: (a) Overview "Today in 30 Seconds" narrative strip, (b) `ⓘ` metric explainers, (c) Verification badges & Coverage Meter, (d) JUMBO BLOCK Live Heartbeat banner, (e) Dossier `case_study` & `watchlist_2027` cards, and (f) `[ 03 ] Real-World TX & Gas-Burn Outlook` workbench.
4. Wire `STATE` fields in `web/app.js`: `projPreset`, `projBaselineWin`, `projExclTc`, `projFeeMode`, `projInputs`, `rwLifecycleFilter`.
5. Enforce all invariants in `tests/verify_web.py`: zero forbidden unit strings anywhere in rendered DOM, complete UTC days only, `Conservative < Base < Ambitious` monotonicity check, and zero console errors on both HTTP and `file:///`.
