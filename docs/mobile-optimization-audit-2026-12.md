# IOTA Analyzer — Complete Mobile Optimization Set & Audit Report

**Audit Date:** 2026-12-28  
**Scope:** All 18 live routes (`5` primary chapters, `8` deep-dive subpages, `1` dedicated whales route, `4` flagship project dossiers) + `5` Hero Monolith lenses + `5` interactive overlays across `360×800`, `390×844`, and `412×915` smartphone viewports in **EN & DE** (`83` automated browser passes).  
**Target Release:** Wave-9 Mobile Optimization (`web/charts.js`, `web/styles.css`, `web/app.js`, `web/i18n.js`, `web/index.html`, `tests/verify_web.py`)  
**Companion Arena:** Phase-5 Mobile Design Preference Arena — [`docs/prototypes/design-arena-mobile-phase1/index.html`](./prototypes/design-arena-mobile-phase1/index.html)  
**Locked Visual Reference:** [`docs/design-decisions.md`](./design-decisions.md) (*Pure Swiss Paper + 2px Cobalt Editorial*)

---

## Plain-Language Overview: What Is Happening on Smartphones Today

The live application is functionally healthy on phones — all **83 mobile test passes ran with zero script crashes or broken images**. However, the visual and ergonomic experience on smartphones (`360–412px` screen width) fails severely for four structural reasons:

1. **Desktop-wide charts are shrunk 3× like photographs:** Almost every SVG chart (scalable vector graphic drawn on an internal coordinate grid called a `viewBox`) hardcodes a `1080px`-wide desktop canvas. When squeezed into a `332px` smartphone frame, a crisp `11px` axis label collapses to **`3.2–3.5px`** (microscopic dust specks), and the flagship Overview Hero chart flattens into a **`66px`-tall ribbon**.
2. **No smartphone layout tier exists:** Across `7,604` lines of styling rules (`web/styles.css`), the smallest screen-width rule (`media query` breakpoint) stops at `760px` (iPad Mini width). A narrow `360px` Android phone receives the exact same spacing, heading sizes, and 3-column mini-grids as a `760px` tablet.
3. **Silent right-edge clipping is hidden from existing tests:** Because `web/styles.css` applies `overflow-x: hidden` (a clipping rule that chops off anything wider than the screen instead of showing a scrollbar), wide tables and long German badges get silently amputated past the right edge of the phone — including **4 broken tables** whose horizontal scrolling stops working completely.
4. **Desktop mouse assumptions break touchscreens:** Zero touch or finger-scrub event handlers exist for charts; tooltips rely on desktop mouse hover; search inputs are smaller than `16px` (forcing iOS Safari to zoom the screen on tap); range sliders have tiny `12×18px` handles; and top headers + decorative photo banners push the first interactive chart far below the first screen (`y = 1,017px` on Overview, `y = 2,628px` on the Salus dossier).

To solve this cleanly without guesswork, this report divides all fixes into two strictly separated tracks:

- **Track A (Section 3 — Ship Directly in Wave-9):** Every objective, indisputable engineering fix (responsive 1:1 mobile chart engine, touch scrubbing, CSS breakpoints, broken grid & `--crimson` bugfixes, `min-width: 0` table clipping fixes, `>= 11px` readable typography floor, touch-target sizing, EN/DE hyphenation, and 45+ translation parity fixes).
- **Track B (Section 4 — Decided Blind in Phase-5 Mobile Arena):** Six genuine layout and editorial trade-offs (navigation shell, hero framing, chart readout style, KPI density, dense tables, and dossier reading flow) tested side-by-side on live `390×844` smartphone mockups so user taste — not assumptions — locks the final layout.

---

## 1. Executive Summary & Baseline Mobile Telemetry

### 1.1 Headline Quantitative Baseline vs. Wave-9 Target State

| Mobile Metric / Audit Dimension | Current Baseline (`360×800` / `390×844`, EN & DE) | Wave-9 Target State (Hard Gate) | Primary Track |
| :--- | :--- | :--- | :--- |
| **Effective SVG Chart Text Size** | **`2.52–3.54px`** on `390px` (`2.28px` min on `360px` inside Methodology Drawer; `2.69px` route min on `360px`) | **`>= 11.0px`** native 1:1 CSS px (automated gate **`>= 10.0px`**) | Track A1 |
| **Overview Hero Chart Height** | **`66.1px`** on `390px` (`60.1px` on `360px`, `5.02:1` ribbon) | **`230–255px`** total SVG height (`~1.4–1.55:1`, `~190–205px` plot) | Track A1 + R03 |
| **Charts Failing `< 10px` Effective Text** | **`43 / 55` (`78.2%`)** rendered route charts (`30 / 32 = 93.8%` of text-bearing chart renderers) | **`0 / 55` (`0%`)** across all 36 chart renderers | Track A1 |
| **Undersized Touch Targets (`< 40×40px`)** | **`717 / 846` (`84.8%`)** interactive elements (`648 / 846 = 76.6%` `< 32×32px`) | **`>= 36–44px`** ergonomic floor (Apple Human Interface Guidelines / WCAG 2.2 accessibility floor: `44px` primary nav & timeframe bars; `>= 36px` secondary controls) | Track A2 + R01 |
| **Silent Right-Edge Clipping (`rect.right > vw`)** | **4 clipped tables** (`#defi` `+29.9/+93.4px`, `#ecosystem/iota-names` `+72.5/+132.0px`) + **`3/18` EN `390px`**, **`5/18` DE `390px`**, **`10/18` DE `360px`** bleed routes (+ `+7.9/+37.3px` at `412px`) | **`0px` bleed (`0 / 18` routes)** across `360`, `390`, `412` in EN & DE + all overlays | Track A2 + A3 |
| **Overview (`#overview`) First Live Chart Y-Pos** | **`y = 1,017px`** EN (`1,045px` DE) — `0%` visible above the `844px` fold | **Above / at the fold** (chart visible on Screen 1, `<= 520px` top) | Track A2 + R02 |
| **Salus Dossier First Chart Y-Pos** | **`y = 2,628px`** (`#project/iota-trade-finance` hits **`y = 3,456px`**) | **Screen 1** (`<= 760px` via compact banner, clamped overview & R06 flow) | Track A2 + A3 + R06 |
| **Smartphone CSS Breakpoints (`<= 640px`)** | **`0`** below `760px` (only `1120px`, `1040px`, `760px` in `web/styles.css`) | Dedicated **`<= 640px`** & **`<= 480px`** tiers + **`761–900px`** tablet fix | Track A2 |
| **Sub-10px Micro-Fonts (CSS & DOM)** | **`101` CSS rules `<= 10px`** + **`33` inline `app.js` styles `<= 9.5px`** → **`419` live DOM (browser page-tree) text nodes `< 10px`** (down to `8px`) | **`>= 11px` floor** (`0` visible HTML text nodes `< 10.5px`) | Track A2 + R04 |
| **German/English Hyphenation (`hyphens: auto`)** | **`0`** occurrences in `web/styles.css` despite `51` unbroken tokens `>= 18` chars (up to `25` chars in DE) | **Full `hyphens: auto`** on prose/headings/labels + compound-word fixes | Track A3 |
| **Undefined `--crimson` CSS Token Bug** | **`7` broken references** (`styles.css` L4599–5243) — invisible Staking Calculator inflation bar & uncolored alerts | **`0` undefined variables** (`var(--red)` / `--crimson` alias fixed) | Track A2 |
| **EN/DE Translation Parity Leaks** | **`45+` hardcoded EN UI labels** in DE mode + `2` `app.js` unit/locale bugs (`L3084`, `L3038`) | **`0` hardcoded EN leaks** across UI controls, chapters, and chart axes | Track A3 |
| **Touch Chart Inspection & Scrubbing** | **`0`** `pointer*` / `touch*` / `resize` listeners (`#svg-tooltip` clips on `360px`) | **100% of `31` interactive charts** touch-scrubbable with docked readout bar | Track A1 |
| **Runtime Stability (Console / Page Errors)** | **`0` console errors, `0` uncaught page errors** across all 83 route passes | **`0` console / page errors** preserved | Gate (Sec. 5) |

---

### 1.2 Baseline Telemetry Across All 18 Routes (`390×844` & `360×800`, EN & DE)

*Measured via automated Chromium Playwright mobile audit (headless browser test suite; `mobile_audit_metrics.json`, 83 route passes including `412×915` spot checks). "Chrome" = total sticky top header + subpage navigation height before page content begins. "1st Chart Y" = vertical pixel position of the first data-bearing chart SVG (excluding 28px inline micro-sparklines). "Bleed" = worst element protruding past the right viewport edge outside a scrollable container.*

| Route (`18` Audited Views) | Top Chrome (`390px`) | 1st Chart `Y` (`390px` EN) | Doc Height (`390px` EN / Screens) | Min SVG Text (`390px` / `360px`) | Touch Targets `< 40px` (`390px` EN) | Right-Edge Bleed (`390` EN / `390` DE / `360` DE) |
| :--- | ---: | ---: | ---: | :---: | :---: | :---: |
| `#overview` | `91.9px` | **`1,017px`** | `6,490px` (`7.7×`) | `3.23px` / `2.94px` | `52 / 60` | `0px` / `0px` / **`+15.6px`** |
| `#realworld` | `91.9px` | `662px` | `9,320px` (`11.0×`) | `3.11px` / `2.82px` | `37 / 68` | `0px` / **`+59.3px`** / **`+89.3px`** |
| `#monetary` | `91.9px` | `642px` | **`11,709px`** (`13.9×`) | `3.07px` / `2.78px` | `63 / 92` | `0px` / **`+13.0px`** / **`+43.0px`** |
| `#defi` | `144.7px` | `682px` | `5,281px` (`6.3×`) | `3.48px` / `3.19px` | `29 / 43` | **`+29.9px`** / **`+63.4px`** / **`+93.4px`** |
| `#exchanges` | `144.7px` | `703px` | `3,650px` (`4.3×`) | `5.87px` / `5.38px` | `30 / 32` | `0px` / `0px` / `0px` |
| `#whales` | `144.7px` | `728px` | `5,926px` (`7.0×`) | `3.48px` / `3.19px` | `39 / 51` | **`+17.2px`** / **`+41.9px`** / **`+71.9px`** |
| `#real-markets` | `144.7px` | `924px` | `5,393px` (`6.4×`) | `3.31px` / `3.04px` | `46 / 47` | `0px` / `0px` / `0px` |
| `#bridge/usdt0` | `144.7px` | `942px` | `3,270px` (`3.9×`) | `3.48px` / `3.19px` | `52 / 52` | `0px` / `0px` / `0px` |
| `#defi/vusd-peg` | `144.7px` | `918px` | `3,344px` (`4.0×`) | `3.31px` / `3.04px` | `38 / 38` | `0px` / `0px` / `0px` |
| `#defi/pools-finance` | `144.7px` | `918px` | `3,037px` (`3.6×`) | `3.48px` / `3.19px` | `30 / 30` | `0px` / `0px` / `0px` |
| `#defi/lst-staking` | `144.7px` | `942px` | `4,976px` (`5.9×`) | `3.31px` / `3.04px` | `39 / 39` | `0px` / `0px` / `0px` |
| `#network/wallets-builders` | `144.7px` | `717px` | `4,637px` (`5.5×`) | `3.31px` / `3.04px` | `41 / 41` | `0px` / `0px` / `0px` |
| `#network/gasless-ux` | `144.7px` | `692px` | `5,153px` (`6.1×`) | `3.48px` / `3.19px` | `38 / 65` | `0px` / `0px` / `0px` |
| `#ecosystem/iota-names` | `144.7px` | `918px` | `3,456px` (`4.1×`) | `3.48px` / `3.19px` | `52 / 52` | **`+72.5px`** / **`+102.0px`** / **`+132.0px`** |
| `#project/salus-platform` | `145.7px` | **`2,628px`** | `5,703px` (`6.8×`) | **`2.96px`** / **`2.69px`** | `47 / 48` | `0px` / `0px` / **`+20.8px`** |
| `#project/jumbo-block` | `145.7px` | `2,278px` | `3,946px` (`4.7×`) | `3.48px` / `3.19px` | `31 / 32` | `0px` / `0px` / **`+20.8px`** |
| `#project/iota-trade-finance` | `169.5px` | **`3,456px`** | `4,194px` (`5.0×`) | `3.48px` / `3.19px` | `25 / 27` | `0px` / `0px` / **`+20.8px`** |
| `#project/twin-immutable-proof` | `169.5px` | `1,776px` | `2,514px` (`3.0×`) | `3.48px` / `3.19px` | `28 / 29` | `0px` / `0px` / **`+27.4px`** |

**Additional Telemetry Spot Checks (`412×915` Large Phone & Overlays):**
- **`412×915` Spot Checks:** Even on wider flagship Android screens, `#defi` still bleeds **`+7.9px` EN** (`#defi-protocols-table` clipped) and `#realworld` bleeds **`+37.3px` DE** (`.rw-sub-meta`), while SVG text stays at `3.17–3.69px`.
- **Expanded Methodology Drawer (`#overview-methodology-drawer`):** Adds `+2,504px` height, reveals the worst SVG text in the entire application (`renderEcosystemStackDiagram` at **`2.52px` on `390px` / `2.28px` on `360px`**), and leaks a green status badge **`+17px` (`+47px` at `360px`)** right through the card border.
- **Interactive Overlays (`390×844` & `360×800`):**
  - `#quick-search-modal`: Input is `14.5px` (triggers iOS auto-zoom), top padding (`84px`) + `75vh` height crushes results when the on-screen keyboard appears, and the footer prints desktop `↑↓ / Enter / Esc` keyboard hints.
  - `#salus-alert-popover`: `16 / 32` controls are `< 40px`, nested scrolling traps touch swipes, and the static Push/RSS footer occupies `~45%` of popover height (leaving only ~2 alerts visible).
  - `#info-popover` & `#svg-tooltip`: Trigger button is `22×16px`, close `×` is `23×20px`, `#info-popover` lacks `max-height` scroll containment, and `#svg-tooltip` (`max-width: 375px`) hits the viewport boundary on `360–390px` screens while offering zero touch trigger.
- **Wide Tables (`390×844` EN):** `22` of `26` visible tables require `144–594px` of horizontal scrolling with zero sticky first column or scroll-fade cue (widest: `#lst-benchmark-matrix` `952px`, `#whale-cohorts-table` `929px`, `#rw-table-projects` `924px`, `#rw-table-frameworks` `865px`, `#genesis-whales-table` `852px`, `#rm-markets-table` `829px`), plus the `4` broken non-scrolling tables on `#defi` and `#ecosystem/iota-names`.

---

## 2. External Mobile Benchmarks Synthesis

Proven mobile design patterns from leading **Crypto & On-Chain Analytics** platforms and **Editorial Data Journalism / Financial** publishers were audited and translated strictly into `iota-analyzer`'s locked Swiss Gallery design tokens:
- **Locked Palette & Rules:** Pure `#FFFFFF` canvas, `#000000` ink, `#52525B` muted ink, `#E2E2E2` `1px` hairlines, `#1E40AF` `2px` Cobalt accent, `0px` corner radius everywhere.
- **Locked Typography:** `IBM Plex Sans` (headings/prose), `IBM Plex Mono` (`tabular-nums` lining figures so live numbers never jitter horizontally), `Courier Prime` (methodology & equations).
- **Locked Domain Guardrails:** Strictly whole **`IOTA`** units everywhere (zero sub-unit aliases, metric-prefixed multiples, or legacy shimmer-network tokens), neutral **`[ HFT · FEE-PAYING ]`** taxonomy (only zero-fee consensus messages are `Protocol Noise`), complete 24h UTC days, full EN/DE parity.

### 2.1 Industry Pattern Comparison & Swiss Gallery Mapping

| UX Domain | Crypto Analytics Benchmarks | Editorial Data Journalism & Finance Benchmarks | Swiss Gallery Adaptation for `iota-analyzer` |
| :--- | :--- | :--- | :--- |
| **Primary Navigation (`5` Chapters + `18` Views)** | **CoinGecko / Arkham / Artemis:** Persistent 5-item bottom tab bar in natural thumb zone (+20% discoverability per Nielsen Norman Group UX research). **DefiLlama / Token Terminal / Etherscan:** Slim top bar + prominent search + drawer for overflow utilities. **L2BEAT / GrowThePie:** Sticky horizontal sub-tab switcher under header. | **Bloomberg / WSJ / FT:** Compact masthead + auto-hiding horizontal chapter rail with subtle edge fade; preserves 100% of vertical chart height. | Keep top chrome `<= 96px` (`0px` radius, `2px #1E40AF` active bar). Replace bare `/` search box with crisp `16px` magnifier SVG (`>= 36×36px`). Test **Bottom Tab Bar vs. Compact 2-Row Rail vs. Command Bar + Index Sheet** blind in Arena **R01**. |
| **Mobile Chart Geometry & Aspect Ratio** | **CoinGecko / Token Terminal:** Dedicated mobile plot height (`>= 220px`), minimal tick count, direct tap scrub. | **Financial Times (Visual Vocabulary) / The Economist / OWID Grapher / Datawrapper:** Never squeeze `16:9` or `5:1` desktop canvases onto `360px` phones. Use **`4:3` to `5:4` (`~1.4–1.55:1`)** with **`220–260px` total height** (`190–210px` plot). **Datawrapper Plot-Height Rule:** Keep titles, legends, and footnotes in **HTML outside the SVG** so German line wraps never shrink the plot. | Build `getChartViewport()` in `web/charts.js` rendering SVGs at **1:1 CSS pixel width (`~358px`)** on `<= 640px`. Hard **`11px`** SVG axis floor (`11.0` rendered CSS px). Horizontal `#E2E2E2` hairlines only, zero vertical gridlines, `3–4` X-ticks, `3` Y-intervals. |
| **Touch Inspection & Scroll-Conflict Prevention** | **CoinGecko / Artemis:** Top headline updates live while scrubbing. | **Apple Stocks / Robinhood:** Vertical crosshair + **Docked Top Readout Bar** above plot so the user's thumb never covers numbers. **TradingView / Highcharts / MDN:** Never set `touch-action: none` on full-width mobile charts (blocks page scrolling); use **`touch-action: pan-y`** or **Tap-to-Inspect Tracking Mode**. | Default to `touch-action: pan-y` on all `.chart-svg` elements + universal delegated `bindChartScrub()` controller updating a `44px` Swiss hairline `.chart-readout-bar` (`IBM Plex Mono`, `tabular-nums`, explicit `IOTA`). Test **Inset-Y + Bottom Timeframe vs. Small Multiples vs. Top Toolbar + Tracking Card** in Arena **R03**. |
| **Dual-Scale & Multi-Series Charts** | **Token Terminal / Artemis:** Single-series toggle or stacked comparison panels instead of cramped dual Y-axes. | **The Economist / OWID / FT:** Dual Y-axes eat `80–140px` horizontally on a `360px` phone and distort visual slopes. Prefer **Vertical Small Multiples** (stacked panels sharing 1 X-axis & synced crosshair) or **Economist inset Y-ticks** floating above horizontal gridlines. | Stack split-panel SVGs (`monetary`, `defi`) vertically on mobile; strip `114–152px` right badge lanes (`padR -> 12px`) and move endpoint values into HTML legend chips above the SVG. |
| **KPI Summary Strips & Typography** | **Artemis / DefiLlama:** Ultra-compact ticker or stacked 1-line ledger rows so charts appear immediately above the fold. | **FT Origami (`o-typography`) / Bloomberg / WSJ:** Calm editorial scale (`11–12px` floor for labels/captions; `14–15px` body; `16px` inputs; `22–25px` H1). **2×2 Swiss hairline grid** or **single-line balance-sheet rows** prevent ugly German wrapping. | Enforce **`>= 11px`** floor across all CSS/DOM nodes and scale mobile headings down (`26–30px -> 20–22px`). Test **Horizontal Snap Ticker vs. 2×2 Hairline Grid vs. Broadsheet Ledger Rows** blind in Arena **R04**. |
| **Dense Multi-Column Tables (`60` Validators, Real World, Whales)** | **DefiLlama / Token Terminal:** Sticky Col-1 (`position: sticky; left: 0; background: #FFF`) + horizontal scroll + edge fade. **L2BEAT / GrowThePie:** Compact 3-col table + tap-to-expand detail drawer. **Arkham / Etherscan:** Stacked entity cards with sort bar. | **FT Origami (`o-table`) / Stripe / NN/g:** Sticky first column with `12–16px` left safe margin (avoids iOS edge-swipe-back), right fade cue (`pointer-events: none`), and Top-10 fold (`Show all 60`) to stop 12-screen scroll traps. | Fix `.sub-panel { min-width: 0 }` globally and add scroll-fade cues + `>= 36px` sortable headers across all 48 tables. Test **Compact 3-Col + Expand Drawer vs. Swiss Entity Cards vs. Sticky Col-1 Horizontal Ledger** blind in Arena **R05**. |
| **Subpages & Long Project Dossiers (`37` Dossiers)** | **CoinGecko / L2BEAT:** Compact asset header + sticky section tabs (`Snapshot | On-Chain | Context`) so metrics appear on Screen 1. | **Bloomberg / WSJ / FT Longform:** Executive 3-bullet abstract + primary chart first; methodology, equations, and multi-paragraph history collapsed inside native `<details>` hairline drawers. | Tighten mobile dossier banner from `16:9` (`220px`) to slim `21:9` (`<= 135px`), clamp `.dossier-story-overview` to 4 lines + expand toggle, and fold `realMarkets.archBody`. Test **Executive Brief + Jump Pills vs. Slim Banner Chart-First vs. Tabbed Dossier Sheet** blind in Arena **R06**. |

### 2.2 Target Swiss Editorial Mobile Typographic Scale (`360–430px`)

| Typographic Role | Font Family & Weight | Mobile Size (`<= 480px`) | Line Height / Features | Notes |
| :--- | :--- | :---: | :---: | :--- |
| **Page H1** (`.magazine-hero-title`, `.dossier-title`) | `IBM Plex Sans` `600` | `22–24px` | `1.18`, `-0.02em` | Calm broadsheet authority; fits 1–2 lines even in German |
| **Section H2** (`.sec-title`, `.ed-chapter-title`) | `IBM Plex Sans` `600` | `18–20px` | `1.22` | Down from unscaled desktop `26–27px` |
| **Chart / Module H3** | `IBM Plex Sans` `600` | `14–15px` | `1.30` | Crisp hierarchy without bold clutter |
| **Editorial Body / Lead** | `IBM Plex Sans` `400` | `14–15px` | `1.50` | `hyphens: auto` enabled for EN/DE |
| **Form Inputs & Selects** (`input`, `select`) | `IBM Plex Sans` / `Mono` | **`16px` exact** | `1.30` | Mandatory floor preventing iOS Safari auto-zoom |
| **Hero Macro KPI** | `IBM Plex Mono` `500` | `24–28px` | `1.10`, `tabular-nums` | Size creates hierarchy, not heavy weight |
| **Strip KPI / Table Numerals** | `IBM Plex Mono` `400/500` | `15–18px` / `12.5–13.5px` | `1.20`, `tabular-nums` | Right-aligned figures; `hyphens: none` |
| **Labels, Kickers, Badges, Axis Ticks, Footnotes** | `IBM Plex Mono` / `Courier Prime` | **`11–12px` hard floor** | `1.30`, `+0.04em` | Eliminates all `101` sub-10px CSS rules & `3.2px` SVG dust |

---

## 3. Track A — Complete Indisputable Objective Optimization Set (Ship Directly in Wave-9)

Everything in Track A is an unambiguous defect or objective usability floor with zero creative ambiguity. Wave-9 ships Track A across `web/charts.js`, `web/styles.css`, `web/index.html`, `web/app.js`, and `web/i18n.js` independently of the Phase-5 Arena vote.

---

### A1. Responsive 1:1 Mobile Chart Engine (`web/charts.js` + `web/app.js`)

**Root Cause Math:** Every SVG scales uniformly by `scale = renderedWidth / viewBoxWidth`. On a `390px` iPhone, an inner chart container is `358px` wide (`332–334px` inside `12px`-padded docks, and `302–328px` on a `360px` Android). When `web/charts.js` hardcodes `viewBox="0 0 1080 215"`, `scale = 332 / 1080 = 0.307`:
- `10.5px` SVG text becomes **`3.23 CSS px`** (unreadable).
- `1px` gridlines thin to **`0.31px`** (sub-pixel flicker).
- `180D`/`ALL` invisible hit rectangles shrink to **`1.2–2.0 CSS px`** wide (impossible for a thumb).

#### 1. Core Viewport Geometry Engine (`getChartViewport` + `niceCeilingDiv3` in `web/charts.js`)

Add one shared geometry factory at the top of `web/charts.js` so every chart switches cleanly to **1:1 CSS pixel coordinates** on screens `<= 640px` (`11px` in SVG = **`11.0px`** on screen):

```js
function getChartViewport(opts, preset = {}) {
  const vw = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 1200;
  const mobile = (opts && opts.mobile != null) ? Boolean(opts.mobile) : (vw <= 640);
  if (!mobile) {
    const w = preset.deskW || 1080;
    const h = preset.deskH || 268;
    const padL = preset.deskPadL ?? 64;
    const padR = preset.deskPadR ?? 26;
    const padT = preset.deskPadT ?? 28;
    const padB = preset.deskPadB ?? 34;
    return {
      mobile: false, w, h, padL, padR, padT, padB,
      plotW: w - padL - padR, plotH: h - padT - padB,
      fsAxis: 10.5, fsMeta: 10.5, xMaxTicks: preset.deskXTicks || 7, ySteps: 4,
      showInlineBarLabels: true, showRightBadgeLane: true, strokeBoost: 1
    };
  }
  const cw = (opts && opts.containerWidth)
    ? opts.containerWidth
    : Math.max(304, Math.min(400, vw - 32));
  const w = Math.round(cw);
  const isDual = Boolean(preset.dualY);
  const padL = preset.mobPadL ?? 44;
  const padR = isDual ? (preset.mobPadR ?? 44) : (preset.mobPadR ?? 12);
  const padT = preset.mobPadT ?? 16;   // HTML header carries title & legend outside SVG
  const padB = preset.mobPadB ?? 26;
  const h = preset.mobH || (isDual ? 248 : 232); // ~1.45–1.55 ratio -> ~190–206px dedicated plot
  return {
    mobile: true, w, h, padL, padR, padT, padB,
    plotW: w - padL - padR, plotH: h - padT - padB,
    fsAxis: 11, fsMeta: 11, xMaxTicks: preset.mobXTicks || 4, ySteps: 3,
    showInlineBarLabels: false, showRightBadgeLane: false, strokeBoost: 1.15
  };
}

function niceCeilingDiv3(rawMax) {
  if (!Number.isFinite(rawMax) || rawMax <= 0) return 3;
  const rawStep = rawMax / 3;
  const exp = Math.floor(Math.log10(rawStep));
  const mag = Math.pow(10, exp);
  const norm = rawStep / mag;
  const niceNorm = norm <= 1 ? 1 : norm <= 1.5 ? 1.5 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  return niceNorm * mag * 3;
}
```

#### 2. Unified `IOTA` Formatter & Narrow Y-Axis Unit Pattern
- **Consolidate duplicate helpers:** Merge the copy-pasted `fmtIotaShort` / `fmtSignedIotaShort` (`web/charts.js:6402`, `7972`), `fmtCompactGasIota` (`web/charts.js:2172`), and `fmtCompactIota` (`web/app.js:191`) into ONE canonical helper **`fmtIotaCompact(v, { signed = false, maxDec = 2, lang = 'en' })`** that always outputs magnitude + space + `IOTA` (e.g., `12.4M IOTA`, `+450K IOTA`, `1.25B IOTA` in EN; `12,4 Mio. IOTA` / `1,25 Mrd. IOTA` or compact `M`/`B` consistently in DE — strictly never sub-unit aliases or metric-prefixed multiples).
- **Narrow Mobile Y-Axis Rule (`padL = 42–46px`):** Never repeat `IOTA` on every tick label inside a `358px` SVG (`12.4M IOTA` eats `68px` = 20% of width). Instead:
  1. Print the explicit unit **once** in the HTML sub-header / axis kicker directly above the Y-axis (`CUM. BURN (IOTA)`, `DAILY NETFLOW (IOTA)`, `GAS (IOTA)`).
  2. Render Y-axis tick values with short 4–5 char numbers (`0`, `4M`, `8M`, `12M` or `+5M`, `0`, `-5M`, and trimmed decimals `0.002` instead of `0.0020` for gas percentiles).
  3. Print explicit **`IOTA`** on every number inside the docked readout strip and desktop tooltip.

#### 3. HTML Chart Chrome + Docked Top Readout Bar (`.chart-readout-bar`)
- **Move titles, kickers, and `<tspan>` legends out of SVG into HTML** (`.chart-mobile-head` + `.chart-legend`) whenever `vp.mobile === true`. Wrapped German titles expand cleanly above the SVG without stealing a single pixel of plot height.
- **Dual-Mode Inspection:**
  - **Desktop (`pointer: fine` & `vw > 640px`):** Keep floating `#svg-tooltip`, hardened with `max-width: min(375px, calc(100vw - 24px)); min-width: 0;`.
  - **Mobile (`pointer: coarse` or `vw <= 640px`):** Mount a fixed-height Swiss hairline **Docked Readout Strip** (`.chart-readout-bar`: `min-height: 44px`, `#FFFFFF` background, `1px solid #000000` bottom rule, `11px IBM Plex Mono`, `font-variant-numeric: tabular-nums`) directly above each interactive SVG.
    - *Idle state:* Displays the latest complete UTC day summary or concise prompt (`Tap or drag chart to inspect` / `Grafik antippen oder ziehen`).
    - *Active scrub state:* Displays Date `(WD)` + top `2–4` key series values with explicit `IOTA` / USD / TX units + a `36×36px` `×` reset button. Because the strip sits *above* the plot, the user's thumb never occludes a single digit.

#### 4. Universal Delegated Touch/Pointer Scrub Controller (`bindChartScrub()` in `web/app.js`)
One ~75-line delegated controller on `.stage` fixes touch interactivity across **all 31 interactive charts at once** with zero per-chart event leaks:
- **CSS Foundation:**
  ```css
  .chart-svg { touch-action: pan-y; user-select: none; -webkit-user-select: none; }
  .chart-hit.is-active .chart-cursor-line { opacity: 1; }
  ```
  (`touch-action: pan-y` instructs iOS Safari and Android Chrome to keep vertical page scrolling 100% native while letting JavaScript intercept horizontal finger drags cleanly.)
- **Coordinate-to-Hit-Band Nearest Matching:** On `pointerdown` / `pointermove` inside any `svg.chart-svg`, convert `e.clientX` into SVG coordinates:
  `svgX = ((e.clientX - svgRect.left) / svgRect.width) * vb.width`
  and pick the `.chart-hit` `<g>` whose `<rect>` center `cx = x + width / 2` minimizes `|cx - svgX|`. This completely eliminates the `1.8px` hit-band problem on `180D` and `ALL` series — even a broad thumb scrubs smoothly day-by-day.
- **Horizontal-Row Charts (`rm-coins-svg`, `renderHorizontalGallery`):** Match by `svgY` (`|cy - svgY|`) instead of `svgX`.
- **Gesture Disambiguation:** Lock horizontal scrub only when `|dx| > 8 && |dx| > |dy|` (or on single tap `|dx| < 6 && |dy| < 6`), never hijacking diagonal/vertical page scrolling.
- **Donut Chart Two-Tap Pattern (`renderRealWorldDonutChart`):** First tap highlights the slice and populates `.chart-readout-bar` with entity metrics + an explicit **`Open Dossier →`** (`Dossier öffnen →`) button instead of immediately navigating away on accidental touch.

#### 5. Breakpoint-Crossing `resize` / `orientationchange` Handler (`web/app.js`)
- Track `STATE.chartBp = getChartBp()` (`'mob'` `<= 640`, `'mid'` `641–900`, `'desk'` `> 900`) plus `STATE.chartWidthBucket = Math.round(window.innerWidth / 48)`.
- Attach one debounced (`180ms`) `resize` + `orientationchange` listener in `bindEvents()` that calls `renderActiveView()` **only when `chartBp` changes or on mobile orientation flip**, restoring `window.scrollY` and preserving `STATE.openDrawers`.

#### 6. Special Mobile Layout Conversions (`vp.mobile === true`)
1. **Split-Panel SVGs Stacked Vertically:** `renderHeroInteractiveChart` (`monetary` & `defi` lenses) and `renderCompactHeroChart` (`monetary` kind) currently pack two charts side-by-side in one `1080×215` or `640×270` SVG. On mobile, stack Sub-panel A (e.g., Fisher Real Yield / Staking) cleanly **above** Sub-panel B (7-Epoch Gas Burn) as two readable `358×175` vertical bands (`358×368` total or two separate SVGs).
2. **Horizontal Bars → Label-Above-Bar Stacked Rows:** `renderRealMarketsCoinChart` (`padL=118, padR=148`), `renderIotaNamesExpirationChart` `length` view (`padL=136, padR=200`), `renderRealYieldExplainerChart`, and `renderCompactHeroChart` `renderHorizontalGallery` lose `266–336px` to side gutters on desktop. On mobile, switch to `xL = 4, xR = w - 4, rowH = 42`: **Line 1** renders Entity Name (left) + Formatted Value (right) in `11.5px` mono; **Line 2** renders the full-width `10px` bar beneath.
3. **Right Badge Lane Removal:** `renderRealWorldProjectionChart` (`padR=142`, also truncate long `web/projection.js:93–110` milestone labels cleanly on mobile), `renderLstExchangeRateChart` (`padR=152`), `renderGasPercentilesChart` (`padR=114`), and `renderVusdPegHistoryChart` (`padR=68`) collapse `padR -> 12` on mobile and display series end-values as crisp HTML legend chips above the plot.
4. **Architecture Diagram → Swiss HTML Layer Cards (`renderEcosystemStackDiagram`):** Currently the worst readability failure on the site (`2.52px` @ `390px`, `2.28px` @ `360px`, `18px`-tall untappable SVG boxes). When `vp.mobile === true`, return semantic **Swiss HTML stacked layer cards** (`L3 Applications` → `L2 Shared Frameworks` → `L1 Core Protocol`) using `1px solid #E2E2E2` rules, `>= 12px` labels, and `>= 40px` tap rows while reusing the exact same `data-project-id`, `data-route-hash`, and `data-nav-target` click attributes.
5. **Uptime Barcode & Inline App Sparkline:** Update `renderUptimeBarcode` (`760×56` → `358×64` mobile, 30-day default window so each day bar is `~10px` wide + `11px` start/end dates) and migrate `renderIotaNamesMonthlySpark` (`web/app.js:885–926`) into `web/charts.js` with `358×104` mobile `viewBox` and `11px` ticks.

#### 7. Complete 36-Chart Wave-9 Rollout Map (80/20 Leverage Order)

| Rollout Wave | Scope & Impact | Chart Renderers Included (All `36` Visual Renderers Accounted For) |
| :--- | :--- | :--- |
| **Wave 1 — Core Engine + Flagship Multi-Views** *(Fixes `65%+` of mobile impressions & `100%` of touch/tooltips)* | Engine primitives (`getChartViewport`, `niceCeilingDiv3`, `fmtIotaCompact`, `bindChartScrub`, `.chart-readout-bar`, `resize` handler, `#svg-tooltip` clamp) + **2 multi-mode renderers** covering `15+` views | 1. `renderHeroInteractiveChart` (`charts.js:7862`, 5 Overview hero lenses)<br>2. `renderCompactHeroChart` (`charts.js:6260`, 14 kinds across 14 subpages + Overview chapters) |
| **Wave 2 — 10 Core Chapter Cartesian Charts** *(~15 lines each via `getChartViewport`)* | Fixes primary full-width charts on Overview, Monetary, Exchanges, Whales, DeFi, Real Markets & Dossiers | 3. `renderSignalVsNoiseChart` (`L319`) · 4. `renderEpochBurnChart` (`L1417`) · 5. `renderExchangeNetflowChart` (`L758`) · 6. `renderWhaleFlowChart` (`L914`) · 7. `renderCombinedTvlChart` (`L1840`) · 8. `renderRealMarketsVaultChart` (`L1956`) · 9. `renderHistoricalTvlChart` (`L2062`) · 10. `renderEntityDailyChart` (`L616`) · 11. `renderStorageFundChart` (`L1648`) · 12. `renderValidatorHistoryChart` (`L1743`) |
| **Wave 3 — 18 Deep-Dive, Horizontal, Diagram & Special Renderers** *(Completes `100%` `0/55` `<10px` gate)* | Right-badge-lane charts (4), dense timeline & deep-dive Cartesian charts (8), horizontal-bar conversions (3), barcode/stack/inline-spark (3) | **Right-Lane → HTML Chips:** 13. `renderRealWorldProjectionChart` (`L2180`) · 14. `renderLstExchangeRateChart` (`L4775`) · 15. `renderGasPercentilesChart` (`L5305`) · 16. `renderVusdPegHistoryChart` (`L4184`)<br>**Dense / Deep-Dive Cartesian:** 17. `renderSalusTradeTimelineChart` (`L5714`) · 18. `renderAdoptionMomentumChart` (`L3175`) · 19. `renderBridgeNetflowChart` (`L3796`) · 20. `renderNakamotoTrendChart` (`L3967`) · 21. `renderAllTimeDexVolumeChart` (`L4383`) · 22. `renderFrameworksStackedChart` (`L5506`) · 23. `renderRealMarketsForensicsChart` (`L1140`) · 24. `renderWalletTrajectoryChart` (`L1049`)<br>**Horizontal Label-Above-Bar:** 25. `renderRealMarketsCoinChart` (`L4649`) · 26. `renderIotaNamesExpirationChart` (`L5109`) · 27. `renderRealYieldExplainerChart` (`L1275`)<br>**Special / HTML / Inline:** 28. `renderEcosystemStackDiagram` (`L2733` → HTML cards) · 29. `renderUptimeBarcode` (`L2591`) · 30. `renderIotaNamesMonthlySpark` (`app.js:885`) |
| **Already Compliant / Non-Text Sparklines (6)** | Touch upgrade on Donut only; rest already pass `>= 10px` or contain zero `<text>` | 31. `renderRealWorldDonutChart` (`L520`, fixed `276×276` — add two-tap preview + fix center label overlap `'ALL PROJECTS (' × '521K'`) · 32. `renderMirrorFlowBar` (`L879`, fixed `118×28`) · 33. `renderHeroTelemetrySparkline` (`L8761`, text-free) · 34. `renderInlineSparkline` (`L277`, text-free) · 35–36. `renderKpiSparkline` (`L194`) & `renderKpiNetflowSparkline` (`L238`, currently 0 callers — prune or retain) |

---

### A2. CSS Breakpoints, Broken Grids, Overlays & Bugfixes (`web/styles.css` + `web/index.html` + `web/app.js`)

| ID | Defect / Structural Root Cause (Exact File & Lines) | Concrete Wave-9 Fix |
| :--- | :--- | :--- |
| **A2.1** | **Zero Smartphone Breakpoint + Tablet Gap (`styles.css:7390–7560`):** Only `1120px`, `1040px`, and `760px` exist. `.comparator-controls` (`L4416`, `minmax(280px, 1fr) auto minmax(280px, 1fr)`) and `.rec-row` (`L1982`, `375px 1fr 130px`) break between `761px` and `900px`. | Add dedicated **`@media (max-width: 640px)`** and **`@media (max-width: 480px)`** blocks. Move `.comparator-controls` and `.rec-row` collapse up to **`@media (max-width: 900px)`**. On `<= 480px`: `.container { padding: 0 12px; }`, `.stage { padding: 18px 0 40px; }`, section spacing `34px`, inner box padding `18–26px -> 12–14px` (`.sim-grid`, `.reconcile-box`, `.yield-explainer-frame`, `.donut-frame`, `.staking-calc-box`, `.cex-left-panel`, `.case-study-card`, `.proj-panel`, `.comparator-box`, `.advisor-box`, `.coverage-meter-card`, `.tier1-frame`, `.tier2-frame`). Use CSS variable `--header-h` for `.section-block { scroll-margin-top }`. |
| **A2.2** | **Undefined `--crimson` CSS Variable (`styles.css` L4599, L4635, L4771, L4785, L4805, L4979, L5243):** Referenced 7 times while `:root` only defines `--red: #DC2626`. Makes the Staking Calculator inflation bar (`.staking-split-infl`) completely invisible and leaves alert borders/titles uncolored. | Replace all 7 `var(--crimson)` occurrences with `var(--red)` (and optionally define `--crimson: var(--red)` in `:root` as a defensive alias). |
| **A2.3** | **4 Silent Right-Edge Clipped Tables (`#defi` `+29.9/+93.4px`, `#ecosystem/iota-names` `+72.5/+132.0px`):** `.sub-panel` inside grid/flex parents lacks **`min-width: 0`**, causing the parent container to stretch to table width instead of letting `.table-wrap { overflow-x: auto }` scroll internally. | Set **`.sub-panel, .tab-panel, .panel-grid > * { min-width: 0; max-width: 100%; }`** globally. Instantly unlocks horizontal scrolling on `#defi-protocols-table` and `#names-top-auctions-table` and eliminates all 4 clipped tables across `360px`, `390px`, and `412px`. |
| **A2.4** | **Unhandled Multi-Column Grids Never Collapsing on `360px`:** `.split-cols-3` (`L2439`), `.yield-mini-cards` (`L2575` + `white-space: nowrap` on `.yield-mini-lbl` `L2597`), `.rm-role-strip` (`L2883`) stay 3 columns (`~85px/col`!). `.sim-kpi-grid` (`L1860`), `.watchlist-grid`, and `.ops-strip-4` (`L2790`, `L7424`) stay cramped 2-col with broken cell borders. | Collapse `.split-cols-3`, `.yield-mini-cards`, `.rm-role-strip`, `.sim-kpi-grid`, and `.ops-strip-4` cleanly to `1fr` (or `repeat(2, minmax(0, 1fr))` with clean `1px` row+col hairlines where compact) at `<= 640px` / `<= 480px`. Remove `white-space: nowrap` on `.yield-mini-lbl`. Fix `.rec-val { text-align: left }` and add `flex-wrap: wrap; gap: 4px 10px;` on `.sim-track-labels`, `.cex-table-head-bar`, `.watchlist-head`, `.movers-head`, and `.horizon-in-out`. |
| **A2.5** | **iOS Safari Auto-Zoom on Inputs & Selects (`styles.css` L1024, L2948, L3170, L4442, L4566):** `.swiss-input` (`12px`), `.swiss-select` (`11–12px`), `.qsearch-input` (`14.5px`), and `.calc-num-input` (`15px`) are all `< 16px`, causing Safari to force-zoom the viewport on tap. Also `.swiss-input { width: 100% !important }` (`L7517`) breaks `#lst-adv-custom-input` (`app.js:9754`). | Inside `@media (max-width: 760px)`, enforce **`input, select, textarea, .swiss-input, .swiss-select, .qsearch-input, .calc-num-input { font-size: 16px; }`** and scope full-width input rules so `#lst-adv-custom-input` keeps a clean flex row with preset pills. |
| **A2.6** | **Unusable `12×18px` Range Sliders on Touch (`styles.css:1792–1820`; `app.js:4495, 7616, 7981, 7997`):** Deflation Reality Check, Staking Calculator, and 2027 Outlook sliders are nearly impossible to drag with a thumb. | On `<= 760px` / `@media (pointer: coarse)`: enlarge `.swiss-range` thumb to **`24px × 28px`** (`border-radius: 0px` Swiss rectangle, `2px solid #000`, `#FFF` center rule) with `padding: 12px 0; touch-action: pan-y;`. |
| **A2.7** | **Overlays Broken or Cramped on Mobile (`#svg-tooltip`, `#info-popover`, `#quick-search-modal`, `#salus-alert-popover`):** | • **`#svg-tooltip` (`L2092`):** `max-width: min(375px, calc(100vw - 24px)); min-width: 0;` + tap-to-toggle on `.tip-trigger`.<br>• **`#info-popover` (`L3293`, `app.js:357`):** On `<= 640px`, dock as a **Swiss bottom sheet** (`position: fixed; left: 12px; right: 12px; bottom: 12px; top: auto; max-height: 70dvh; overflow-y: auto;`) with subtle backdrop scrim and `36×36px` `×` close button.<br>• **`#quick-search-modal` (`L3122`):** On `<= 640px`, set `padding: 10px; max-height: 55dvh;` (dynamic viewport height stays visible above the mobile keyboard), `40×40px` `×` close button, and hide desktop `↑↓ / Enter / Esc` hints under `@media (pointer: coarse)` / `<= 760px`.<br>• **`#salus-alert-popover` (`L7548`, `app.js:1587`):** Replace hardcoded `Math.max(84, bRect.bottom + 6)` with live `#site-header` bottom measurement (`hdrRect.bottom + 6`); remove nested `34vh` scroll trap so the popover uses ONE scroll container; wrap `.alert-pop-push` and compact the Push/RSS footer into a collapsible strip on mobile so `>= 5` alerts remain visible. |
| **A2.8** | **Exchanges Master-Detail Inverted Mobile Flow (`app.js:6075–6103, 11551–11556`; `styles.css:7412`):** At `<= 1120px`, `.cex-left-panel` (netflow chart) stacks *above* `.cex-right-panel` (venue table). Tapping `KuCoin` or `Cluster U1` updates the chart **`~650px` off-screen above** with zero visual feedback. | On `<= 760px`, render a compact **horizontal venue selector strip** (`TOTAL · KuCoin · Gate.io · Binance · Cluster U1`) directly above `.cex-left-panel`, AND when tapping a venue row in the table below, smoothly scroll `#cex-left-panel` into view (`scrollIntoView({ behavior: 'smooth', block: 'start' })`) with a brief cobalt highlight flash. |
| **A2.9** | **Invalid Nested Interactive Button in Hero Cards (`app.js:2898–2948`):** `.hero-callout-jump` (`9.5px` `<button>`) is nested inside `role="button"` `.hero-callout-card` — invalid ARIA (screen-reader accessibility) nesting and a mobile double-tap trap. | Remove the nested `.hero-callout-jump` button on mobile (or convert it to a non-interactive inline micro-cue). Tapping the card switches the active lens; navigating to the full chapter uses the single `#btn-hero-open-chapter` action button directly inside the chart dock. |
| **A2.10** | **Cryptic `/` Search Box (`index.html:49–51`, `styles.css:7490`):** Hiding `.rail-search-btn span` below `760px` leaves only a tiny `22×22px` `/` `<kbd>` box that phone users do not recognize as Search. | Hide `<kbd class="kbd-key">` on `<= 760px` / touch devices and render a crisp **`16px` Swiss stroke magnifier SVG** inside a `>= 36×36px` button (`aria-label="Search"` / `"Suche"`). |
| **A2.11** | **Micro-Font Floor (`101` CSS rules + `33` inline `app.js` styles) & Touch-Target Floor (`84.8% < 40px`):** `419` DOM text nodes drop below `10px` (down to `8px`); `.seg-btn` averages `21.5px` tall; `.info-btn` is `22×16px`. | Enforce **`>= 11px`** minimum font size across all mobile labels, badges, captions, and table cells; scale headings (`26–30px -> 20–22px`); migrate all `33` inline `style="font-size:..."` overrides in `app.js` into CSS classes. Raise interactive touch heights to **`>= 36–44px`** (`min-height: 36px` for `.seg-btn`, `.stage-chip`, `.info-btn`, `.alert-filter-pill`, `.how-to-read-btn`, sortable `th`; `40–44px` for `.nav-tab`, `.subpage-link`, and full-width equal-flex timeframe bars). |
| **A2.12** | **Baseline Table Ergonomics & P2 Swiss Craft Polish:** | • Add right-edge scroll-fade cue (`linear-gradient` mask) + `touch-action: pan-x pan-y` on all `48` `.table-wrap` containers.<br>• Tighten `.dossier-plate-frame` on mobile from `16/9` (`max-height: 220px`, `L7497`) to slim **`21/9` (`max-height: 135px`)** so decorative plates stop pushing charts down.<br>• Fix dead/mislayered `.section-jump-bar` (`top: 0; z-index: 30` slides under `#site-header` `z-index: 40`) and remove or mount orphaned `whalesJumpBarHtml` (`app.js:6449`).<br>• Expose **JSON Export** in the mobile footer (or utility drawer) since `.header-export-btn` is hidden on phones; replace literal `.tele-dot` middots in `.footer-meta-bar` with CSS border/gap dividers; bump `.footer-inner` `10px -> 11px`.<br>• Pause infinite `will-change: transform` living-plate sheen animations on narrow/low-power mobile screens (preserve `prefers-reduced-motion`).<br>• On `#project/salus-platform`, replace the `420px` scroll-trapping mobile DWR iframe (`L5899`) with a primary **`Open Document ↗`** CTA + opt-in inline preview button. |

---

### A3. EN/DE Mobile Microcopy, Hyphenation & Parity Fixes (`web/i18n.js` + `web/app.js` + `web/charts.js`)

While `web/i18n.js` has exact key-count parity (`1,630` EN / `1,630` DE keys, `0` missing keys), **`37` short UI controls expand `+30%` to `+75%` in German**, **`45+` hardcoded English strings** bypass `i18n.js` completely in DE mode, and **`0` CSS hyphenation rules** exist for `51` unbroken tokens `>= 18` chars (up to `25` chars in German).

#### 1. Hyphenation & German Compound-Word Safety (`web/styles.css` + `web/i18n.js`)
- Add global mobile-safe hyphenation on prose, headings, labels, and card titles (keeping `hyphens: none` on `.mono` figures, equations, and `0x...` hex addresses):
  ```css
  h1, h2, h3, p, .sec-title, .dossier-title, .ed-chapter-title,
  .proto-name, .score-kicker, .ed-metric-lbl, .focus-fact-lbl, .tag-badge {
    overflow-wrap: break-word;
    hyphens: auto;
    -webkit-hyphens: auto;
    hyphenate-limit-chars: 8 4 4;
  }
  .mono, code, .addr-mono, .eq-box { hyphens: none; -webkit-hyphens: none; }
  ```
- Ensure `document.documentElement.lang` is initialized on first page load (currently only updated on toggle at `web/app.js:10675`).
- Because mobile WebKit often skips automatic hyphenation on `text-transform: uppercase`, replace unbroken ALL-CAPS German compound hazards with clean hyphenated German (e.g., `deepdives.names.kpiCliff`: `Q1-2027-VERLÄNGERUNGSKLIPPE` → `ABLAUF-KLIPPE Q1 2027`; `deepdives.gasless.kpiSub`: `GESAMTE REALWIRTSCHAFTS-SUBVENTION (30T)` → `REALWORLD-SUBVENTION (30T)`; `realworld.card3Label`: `[ 03 ] GEBÜHRENPFLICHTIGE HFT & ORACLES` → `[ 03 ] HFT & ORACLES (MIT GEBÜHR)`; `overview.covBar1Label`: `GEBÜHRENPFLICHTIGE PTBS ZUGEORDNET` → `PTBS MIT GEBÜHR ZUGEORDNET`; `w7.exPendingKicker`: `NOCH NICHT VERIFIZIERTE BÖRSEN` → `BÖRSEN OHNE SEED`).

#### 2. Compact Mobile Navigation, Lens Tabs, Timeframes & Filter Controls
- **5 Primary Nav Tabs (`nav.*`):** Trim mobile labels from `55–56` chars (`~365px`, clipping on `360px`) down to `39–40` chars (`~265–270px`):
  - **EN:** `Overview` · `Real World` · `Monetary` · `DeFi` · `Exchanges`
  - **DE:** `Start` · `Realwirtschaft` · `Geldpolitik` · `DeFi` · `Börsen` *(or `Realwelt` if bottom tab bar is locked in R01)*
- **Subpage Breadcrumbs & Back Pills (`w7.backTo*`):** Shorten `← Back to Real World` / `← Zurück zur Realwirtschaft` (`27c`) to `← Real World` / `← Realwirtschaft`, `← Monetary` / `← Geldpolitik`, `← Whales` / `← Wale`; hide the root `Overview ›` crumb on `<= 640px`.
- **5 Hero Lens Tabs (`w7.w7b.lens*`):** Shorten from `73–77c` (3-row wrap!) to `44–47c`:
  - **EN:** `Activity` · `Real World` · `Staking` · `DeFi & LSTs` · `Exchanges`
  - **DE:** `Aktivität` · `Realwirtschaft` · `Staking` · `DeFi & LSTs` · `Börsen`
- **~25 Timeframe Seg-Toggles (`app.js` L1885–10025):** Route **every** timeframe switcher through **`fmtWinBadgeLocalized()`** (`app.js:1729`) using **`ALLE`** (`4c`, shorter than `GESAMT` `6c`) in DE, and strip parenthetical counts (`ALL (E1–E595)`, `ALL (595 Ep.)`, `ALL (494d)` → `ALL` / `ALLE`; `30D` → `30T`; `90D` → `90T`).
- **Shortened Oversized Mode/Filter `.seg-btn` Groups:**
  - `defi.tvlMode*`: `Combined` / `REAL Markets` / `DefiLlama` · DE: `Kombiniert` / `REAL Markets` / `DefiLlama`
  - `realMarkets.mode*`: `Trades vs. Cranks` / `Human Wallets` / `USDT0 Vault` · DE: `Trades vs. Cranks` / `Trader-Wallets` / `USDT0-Vault`
  - `monetary.burn*`: `All` / `HFT` / `Real World` / `Frameworks` / `DeFi` · DE: `Alle` / `HFT` / `Realwirtschaft` / `Frameworks` / `DeFi`
  - `wave4Addons.burnFwMode*`: `Residual Only` / `Full Rail` · DE: `Nur Residual` / `Voller Rail`
  - `monetary.lbMode*`: `By Project` / `By Package` · DE: `Nach Projekt` / `Nach Paket`
  - `deepdives.lst.advDir*` & assets: `Buy / Mint` / `Sell / Unstake` · DE: `Kaufen / Mint` / `Verkauf / Unstake`; asset pills → `stIOTA` / `vIOTA` / `IDUNN` / `BALDUR`
  - `deepdives.wallets.*`: `Organic` / `All PTBs` & `Comp Gas` / `Net Gas` · DE: `Organisch` / `Alle PTBs` & `Rechen-Gas` / `Netto-Gas`
  - `realworld.stage*`: `Production ({n})` / `Watchlist ({n})` · DE: `Produktiv ({n})` / `Watchlist ({n})`
  - `salus.filter*`: `Live ({n})` / `All v2 ({n})` · DE: `Live ({n})` / `Alle v2 ({n})`

#### 3. Wrapping `.tag-badge`, Shortening 6 Overflowing Badges, Verbose Kickers & Table Headers
- **CSS Fix (`<= 760px`):** `.tag-badge { white-space: normal; line-height: 1.3; font-size: 11px; max-width: 100%; }` (fixes the `+17px`/`+47px` Methodology Drawer drift badge and `#whales` `+41.9px` bleed immediately). Strip inline `style="font-size:8px"` / `8.5px` in `app.js:5463, 5900–5980, 8121, 8613, 8674, 9492`.
- **Shorten the 6 Overflowing Badges (`> 40c`):**
  1. `monetary.nakHistBadgeLive` (`72c` DE) → EN `E{live} · NAKAMOTO {nVp} (VP)` / DE `E{live} · NAKAMOTO {nVp} (SR)` *(Top-5 % moves to subtitle)*
  2. `salus.ctxBadge` (`66c` DE) → EN `REPORTED VS. ON-CHAIN` / DE `BERICHTET VS. ON-CHAIN`
  3. `wave4Addons.whaleReconcileBadge` (`54c` DE) → EN `{pct}% SUPPLY RECONCILED` / DE `{pct}% ANGEBOT ABGEGLICHEN`
  4. `realworld.dossier.dynamicBatchBadge` (`50c` DE) → EN `{n} BATCH PKGS (DEPLOYER)` / DE `{n} BATCH-PAKETE (DEPLOYER)`
  5. `realworld.outlook.badgeProjection` (`47c` DE) → EN `MODELED PROJECTION` / DE `MODELL-PROGNOSE`
  6. `deepdives.lst.sunsetBadgePausedFalse` (`41c` EN) → EN `REDEEMABLE (NOT PAUSED)` / DE `EINLÖSBAR (NICHT PAUSIERT)`
  - *Invariant preserved:* **`[ HFT · FEE-PAYING ]`** (`16c`, `~110px`) fits cleanly on one line and stays verbatim.
- **Trim `11` Embedded-Instruction Kickers (`66–90c` → `<= 38c`):** Strip `· CLICK ANY ROW / SLICE...` (`· ZEILE ANKLICKEN...`) from `overview.m1Kicker`, `m2Kicker`, `covKicker`, `stackKicker`, `realworld.donutKicker`, `s2Kicker`, `monetary.lbKicker`, `s3Kicker`, `nakHistKicker`, `defi.donutKicker`, `deepdives.lst.advKicker`, and tighten Hero card kickers (`w7.w7b.cardExKicker` → `CEX NETFLOW (14D)` / `BÖRSEN-FLUSS (14T)`; `cardMonKicker` → `STAKING & YIELD` / `STAKING & RENDITE`; `dockAct*Kicker` → `{win} FEE-PAYING ACTIVITY & BURN` / `{win} AKTIVITÄT & GAS-BURN (MIT GEBÜHR)`).
- **Shorten `12` Widening Table Headers & `8` Chart Titles:** Shorten `defi.colNotes` (`NOTES`/`HINWEIS`), `deepdives.gasless.colSubIota` (`SUBSIDY (IOTA)`/`SUBVENTION (IOTA)`), `salus.tlColEvent` (`MILESTONE`/`EREIGNIS`), `deepdives.usdt0.colAddr` (`WALLET`), `whales.cohColWallets` (`WALLETS (90D→NOW)`/`(90T→JETZT)`), `realworld.colBurnWin` (`BURN ({gasLabel})`), `deepdives.gasless.colGasAll` (`COMP/NET (IOTA)`/`RECH./NET. (IOTA)`), `deepdives.names.colBid` (`WINNING BID`/`HÖCHSTGEBOT`), `defi.ddLstColApy` (`IMPLIED APY`/`IMPLIZ. APY`), `monetary.lbColBurn`/`lbColShare` (`🔥 BURN (IOTA)`/`GEBÜHREN %`), `whales.whaleColDelta` (`30/180/360D Δ`/`30/180/360T Δ`), and `deepdives.vusd.colActive` (`ACTIVE`/`AKTIV`). Move parenthetical date windows `({start} → {end} · {days} COMPLETE UTC DAYS)` out of the 8 `70–101c` chart titles into a secondary metadata line.

#### 4. Fix All 9 Desktop-Only "Hover / Monolith Pin" Strings
- **Critical bug in `w7.w7b.dockHint`:** Currently instructs phone users in German (`135c`) to *"move the mouse over the graphic"* and *"click a monolith pin"* even though monolith pins are `display: none !important` below `1040px` (`styles.css:7452`)!
  - **EN:** `"Tap or hover chart for daily values · Switch lens above."` (`56c`)
  - **DE:** `"Grafik antippen für Tageswerte · Linse oben wechseln."` (`53c`)
- Replace desktop-only `Hover` / `überfahren` / `Info bei Hover` wording in the remaining **8 locations**: `overview.hoverBarHint`, `overview.completeDaysNote`, `overview.pulseChartNote`, `monetary.dCard2Sub`, `monetary.valDossier.chartNote`, `defi.tvlNoteRm`, `salus.chartNote`, and `web/charts.js:3156`.

#### 5. Eliminate All 45+ Hardcoded EN Parity Leaks + Unit & Neutral Taxonomy Polish
- **45+ Hardcoded EN Leaks → `web/i18n.js` (EN + DE):**
  1. Overview chapter sublabels (`web/app.js:2962, 2996, 3001, 3006, 3033, 3038, 3043, 3051, 3075, 3085`): `'30D'`, `'active / tracked'`, `'~0.001 IOTA sponsored'`, `'TX/d · 0 downtime'`, `'Simple +...'`, `'all-time'`, `'% offset'`, `'Incl. REAL Markets vaults'`, `'% supply on CEX'`.
  2. Subpage opener `facts` & `badgeHtml` (`web/app.js:4986, 5531–5532, 5711–5768, 5991–5993, 6463–6464, 6611, 7528–7530, 8121, 8335, 8569, 8634, 8708, 8920–8922, 9320, 9416, 9421, 9550, 9638, 9865–9870, 9991, 10085`).
  3. Hardcoded EN SVG axis headers in `web/charts.js:1084, 1686, 1781, 4904, 8053`.
  4. *Data-pipeline note (tracked separately):* All 37 project dossier narratives in `web/data/snapshot.json` (`short_description`, `long_description`, `attribution_method`) currently carry EN text only (`0` `_de` fields) and are flagged for a future pipeline translation pass.
- **Native `IOTA` Unit & DE Locale Bugfixes (`web/app.js`):**
  - **`web/app.js:3084`:** Overview Ch. 03 `14D CEX NETFLOW` calls `fmtCompactNum(cex14Net, true)` without the `IOTA` unit → switch to **`fmtCompactIota(cex14Net, true)`**.
  - **`web/app.js:3038`:** Hardcodes `'B IOTA staked'` even in German mode → localize to **`Mrd. IOTA gestaked`** in DE.
- **Neutral Economic Taxonomy Alignment (DE):**
  - `wave4Addons.rmV7Title` (DE): align `BOT-STOPP` → **`WASH-FILL-STOPP`** (matching EN `WASH-FILL HALT`).
  - `w7.opRmIntro` (DE): align `Bots` → **`Sequencer-Cranks`** (matching EN `sequencer cranks`), and optionally align `realworld.secCSub` / `realworld.rmForensicsBtn` / `defi.rmForensicsCta` to `(Traders vs. Cranks)` / `(Trader vs. Cranks)`.

#### 6. Editorial Prose Clamping & Mobile Progressive Disclosure
- **Clamp `.dossier-story-overview` (`web/app.js:4247`) to 4 lines on mobile (`<= 760px`)** with an inline **`Read more ▾` / `Mehr lesen ▾`** toggle (`-webkit-line-clamp: 4`). Across all 37 project dossiers, `long_description` averages `386c` (`9–10` lines) and peaks at `865c` (`20` lines on `virtue-money`, `600c` / `14` lines on `salus-platform`), currently pushing Stage-02 charts to `y = 2,628–3,456px`.
- **Fold `realMarkets.archBody` (`510c` EN / `496c` DE = `12` lines)** into a collapsed `<details>` disclosure row on `<= 760px` (likewise fold `realworld.outlook.disclosure`, `realworld.completeDaysFoot`, and `whales.cohDisclosure` on phones).
- **Tighten lead copy:** Shorten `w7.heroSub` from `5` lines (`186–188c`) to `2` crisp lines (`~92c`: EN `"Verifiable IOTA Mainnet data: enterprise proofs, real staking yield & DeFi — strictly in IOTA."` / DE `"Prüfbare IOTA-Mainnet-Daten: Realwirtschaft, reale Staking-Rendite & DeFi — strikt in IOTA."`); trim `w7.ed1Prose`–`ed4Prose`, `w7.op*Intro` (`<= 110c`), and `w7.htr.*Take` (`<= 105–114c`); shorten `explainers.badge` (`PLAIN-LANGUAGE EXPLAINER` → `QUICK EXPLAINER` to match DE `KURZ ERKLÄRT`).

---

## 4. Track B — 6 High-Impact Mobile UX Design Decisions (Phase-5 Mobile Arena)

Because layout priority, information density, and table interaction involve genuine user-preference trade-offs, **6 blind side-by-side rounds** are presented in [`docs/prototypes/design-arena-mobile-phase1/index.html`](./prototypes/design-arena-mobile-phase1/index.html) (`arenaId: "iota-analyzer-mobile-phase1-v1"`). Each option renders **two live `390×844` smartphone screens side-by-side (`1600×900` studio frame)** populated with real `web/data/snapshot.json` Mainnet data and strict Swiss Gallery tokens (`#FFFFFF`, `#000000`, `#E2E2E2`, `#1E40AF`, `0px` radius, `IOTA` only).

### 4.1 Phase-5 Mobile Arena Round Map & Wave-9 Implementation Locks

| Round | Mobile UX Decision | Blind Options Tested (`A` / `B` / `C` — Rotated Slots) | Core Trade-Off Evaluated | How the Winner Locks Into Wave-9 Code |
| :---: | :--- | :--- | :--- | :--- |
| **R01** | **Header & Navigation** (`r01-mobile-header-nav`) | • **Slot A (`bottom-tab-bar-slim-masthead`):** 44px slim top masthead (`Wordmark · Search · ≡`) + fixed 52px Swiss bottom tab bar (5 chapters)<br>• **Slot B (`compact-2row-broadsheet-rail`):** Compact 2-row sticky top header + horizontal 5-tab hairline rail w/ fade<br>• **Slot C (`command-bar-index-sheet`):** Single 48px command bar (`[ Chapter ▾ ]` index sheet + Search/Alerts/EN-DE) | 1-tap thumb-zone discoverability vs. zero bottom bar (max vertical plot height) vs. single-bar minimalism for 18 routes | Locks `#site-header`, `#main-tabs`, `#subpage-nav-bar` DOM & mobile CSS in `web/index.html` + `web/styles.css` (plus optional `#mobile-bottom-nav` or `#chapter-index-sheet` in `web/app.js`). |
| **R02** | **Overview Hero & Above-the-Fold** (`r02-overview-hero-mobile`) | • **Slot A (`compact-monolith-gallery-tiles`):** Slim monolith visual + compact 2×2 telemetry tiles → live chart peeking at fold<br>• **Slot B (`chart-first-instrument-hero`):** Headline KPI + live 90D interactive chart immediately on Screen 1; telemetry below<br>• **Slot C (`executive-pulse-ledger-hero`):** Framed 3-row "Network Pulse" ledger acting as interactive lens switcher above chart | Museum editorial cover feel vs. immediate chart-first terminal utility vs. compact executive pulse ledger | Locks `#hero-instrument-frame`, `.hero-monolith-stage`, `.hero-callouts-layer`, and `.hero-live-chart-dock` order & sizing in `web/app.js` + `web/styles.css`. |
| **R03** | **Mobile Chart Geometry & Readout** (`r03-mobile-charts-readout`) | • **Slot A (`docked-readout-inset-y-bottom-tf`):** `4:3` SVG with inset Y-ticks floating above gridlines, docked top readout strip (`pan-y` scrub) + 44px timeframe bar *below* plot<br>• **Slot B (`small-multiples-direct-end-labels`):** Stacked synchronized small-multiples panels sharing 1 X-axis + direct right-edge labels<br>• **Slot C (`toolbar-above-pinned-tracking-card`):** `5:4` plot with controls *above* + tap/hold tracking card readout (`×` dismiss) | Maximum horizontal plot width & thumb-zone timeframe reach vs. eliminating dual Y-axes via small multiples vs. zero-conflict explicit tracking mode | Locks `getChartViewport()` mobile presets (inset vs. outer Y-ticks, small-multiples stacking rule for dual-axis charts) in `web/charts.js` and readout/timeframe placement in `web/app.js`. |
| **R04** | **Typography & KPI Density (EN & DE)** (`r04-typography-kpi-density`) | • **Slot A (`horizontal-ticker-compact-type`):** 64px horizontal `scroll-snap` KPI ticker strip (2.3 tiles visible + edge peek)<br>• **Slot B (`swiss-2x2-hairline-kpi-grid`):** Balanced 2×2 Swiss hairline grid (`1px #E2E2E2` internal rules, 4 KPIs visible at once)<br>• **Slot C (`broadsheet-balance-sheet-rows`):** Full-width 38px 1-line stacked ledger rows (`Label ..... Value Δ`, maximum DE readability) | Above-the-fold vertical savings vs. at-a-glance 4-metric overview vs. zero-wrap German compound-word clarity | Locks mobile layout rules for `.scorecard-grid-4`, `.focus-facts-3`, `.ed-metrics-row`, `.dossier-focus-3`, `.win-kpi-grid-4`, `.cex-kpi-strip`, and mobile font scale tokens in `web/styles.css`. |
| **R05** | **Dense Tables & Ledgers** (`r05-mobile-tables-ledgers`) | • **Slot A (`compact-3col-tap-to-expand`):** Zero horizontal scroll — 3 crisp sortable columns + metric picker + tap-to-expand detail drawer<br>• **Slot B (`swiss-hairline-entity-cards`):** Hairline-bordered stacked entity cards (Header + 2×2 micro-KPI grid) + sticky sort/filter bar<br>• **Slot C (`sticky-col1-horizontal-ledger`):** `position: sticky; left: 0` entity column + horizontal metric scroll w/ right fade + Top-10 `Show all` fold | Zero sideways scrolling + inline details vs. scannable feed/directory cards vs. pure cross-row numeric comparison | Locks the mobile table rendering pattern in `web/app.js` + `web/styles.css` for the 10 widest tables (`#validator-table`, `#rw-table-projects`, `#rw-table-frameworks`, `#genesis-whales-table`, `#whale-cohorts-table`, `#rm-markets-table`, Exchanges Mirror-Flow, DeFi LST/Pools, IOTA Names). |
| **R06** | **Subpage & Dossier Reading Flow** (`r06-subpage-dossier-flow`) | • **Slot A (`executive-brief-jump-pills`):** Sticky section jump pills + 3-bullet Key Findings box (`2px #1E40AF` rule) → chart → collapsed deep-dives<br>• **Slot B (`slim-banner-chart-first-story-drawer`):** Slim `21:9` banner + primary chart immediately on Screen 1 + collapsed 4-line story/methodology drawers<br>• **Slot C (`tabbed-swiss-dossier-sheet`):** Fixed compact dossier header + 3 Swiss underline tabs (`Snapshot | On-Chain | Context`) eliminating 5,000px scrolls | Guided intelligence brief vs. visual banner + immediate chart vs. zero-scroll tabbed dossier navigation | Locks `renderSplitOpener()`, `renderEntityDossier()` (all 37 project dossiers), and deep-dive subpage composition in `web/app.js` + `web/styles.css`. |

### 4.2 Wave-9 Execution Sequence
1. **Phase 9A (Track A Foundation):** Ship A1 (Chart Engine + Wave 1–3 upgrades), A2 (Breakpoints, `--crimson`, `min-width: 0`, grids, inputs, sliders, overlays, Exchanges scroll, touch floor), and A3 (Hyphenation, compact controls, badges, 9 hover strings, 45+ EN/DE leaks, prose clamping).
2. **Phase 9B (Track B Arena Lock):** Record the user's blind Phase-5 Arena winners (`R01–R06`) in `docs/design-decisions.md` and wire each locked layout choice directly into the corresponding module listed above.
3. **Phase 9C (Automated Mobile Gate):** Enable the Section 5 assertions in `tests/verify_web.py` and require 100% green pass across HTTP Desktop (`1440×900`), Laptop (`1280×800`), Mobile (`390×844` & `360×800`, EN & DE), and direct `file:///`.

---

## 5. Automated Mobile Verification Gate (`tests/verify_web.py` Wave-9 Additions)

### 5.1 Why Existing Mobile Checks Missed Today's Regressions
Reviewing `tests/verify_web.py` reveals five blind spots in the current Pass 3 (`390×844`) checks:
1. **`overflow-x: hidden` masked real clipping:** Line `344` only checked `documentElement.scrollWidth <= clientWidth`, which stayed `0` even while `#ecosystem/iota-names` was chopped off by `+72.5px` (`+132px` DE).
2. **SVG X-axis overlap check was disabled on mobile:** Line `254` explicitly set `const checkAxis = !isMobile && (...)`.
3. **Zero effective SVG font-size check:** No assertion computed `svgFont * (renderedWidth / viewBoxWidth)`, letting `2.52–3.54px` text pass silently.
4. **Zero HTML font floor, touch-target, or `360×800` DE sweep:** Pass 3 only swept all 18 routes in EN at `390×844` (testing DE only on Overview + Salus).
5. **Zero touch-scrub interaction test:** No synthetic pointer/touch drag tested mobile chart scrubbing or docked readout updates.

### 5.2 Exact Wave-9 Assertions to Add to `tests/verify_web.py`

Add a dedicated `check_mobile_quality_gate(page, route_id, lang, vw)` helper invoked inside `PASS 3` across **all 18 routes** at **both `360×800` and `390×844` in EN and DE (`72` mobile route passes)**, plus overlay passes (`#quick-search-modal`, `#salus-alert-popover`, `#info-popover`, `#overview-methodology-drawer`):

| Gate # | Assertion Name | Exact Condition Enforced | Failure Caught |
| :---: | :--- | :--- | :--- |
| **G1** | **Zero Silent Right-Edge Bleeders** | For every visible element inside `.tab-panel.active`, `#site-header`, and open modals/popovers *not* inside a horizontally scrollable ancestor (`overflow-x: auto\|scroll` with `clientWidth <= vw`), assert **`rect.right <= vw + 1.5`** and **`rect.left >= -1.5`**. | Catches missing `min-width: 0` tables (`#defi`, `#ecosystem/iota-names`), overflowing `.tag-badge` pills, wide `.prog-drawer-cue` DE buttons, and Methodology Drawer drift badge. |
| **G2** | **SVG Effective Text Floor (`>= 10.0px`) & Zero Overlaps** | For every visible `<text>` inside `.tab-panel.active svg` (with `renderedWidth >= 60px`), compute `effPx = parseFloat(getComputedStyle(t).fontSize) * (svgRect.width / vb.width)` (when `viewBox` is present). Assert **`effPx >= 10.0`** (target `11.0px`), **`0` overlapping SVG `<text>` bounding boxes**, **`0` text nodes clipped past SVG box bounds**, and re-enable X-axis overlap detection on mobile (`remove !isMobile` guard at `tests/verify_web.py:254`). | Guarantees desktop `1080px` SVGs can never silently regress onto phones and catches donut/axis label collisions. |
| **G3** | **HTML Typography & iOS Input Floor** | For every visible text-bearing element inside `.tab-panel.active` and `#site-header` (excluding visually hidden `.sr-only`), assert computed **`fontSize >= 10.5px`** (`11px` design floor). For every visible `input`, `select`, and `textarea`, assert computed **`fontSize >= 16.0px`**. | Prevents micro-font regressions (`8–9.5px` badges/footnotes) and prevents iOS Safari auto-zoom regressions. |
| **G4** | **Touch-Target Ergonomics** | Assert `min-height >= 36px` (and width `>= 36px`) on primary mobile controls: `.nav-tab`, `.seg-btn`, `.hero-lens-tab`, `.subpage-link`, `#btn-quick-search`, `#btn-salus-alerts`, `.info-btn`, `.how-to-read-btn`, `.alert-filter-pill`, and sortable `.swiss-table th`. Assert `>= 40px` on locked primary nav & timeframe bar controls. | Prevents `16–23px` untappable mobile buttons from creeping back in. |
| **G5** | **Touch Scrub & Docked Readout Functional Test** | On `#overview` (Hero Interactive Chart), `#monetary` (Epoch Burn), `#exchanges` (Netflow), and `#project/salus-platform` (Trade Timeline) at `390×844` (EN & DE): (a) assert `getComputedStyle(svg).touchAction === 'pan-y'`; (b) dispatch `pointerdown` + `pointermove` across `30% -> 65%` of `svgRect.width`; (c) assert `.chart-readout-bar` becomes active and updates text with a valid `YYYY-MM-DD` date + explicit `IOTA` / metric value (`!= idle text`); (d) assert one `.chart-hit.is-active` crosshair is highlighted; (e) click `.chart-readout-clear` (`×`) and assert reset. | Proves real touch inspection works end-to-end without breaking vertical page scroll. |
| **G6** | **Viewport-Crossing Resize Re-Render Check** | Load `#overview` at `1280×800`, resize viewport dynamically to `390×844` (crossing `640px`), wait `250ms`, and assert active Hero SVG `viewBox` width drops from `1080` to `<= 400` and effective SVG text remains `>= 10.0px`. | Verifies breakpoint-crossing `resize` / `orientationchange` handler works cleanly without reload. |
| **G7** | **Strict Units, Taxonomy, DE Parity & Runtime Zero-Error Gate** | Across all `72` mobile route passes (`360×800` & `390×844`, EN & DE): assert `0` matches for `FORBIDDEN_UNIT_RE` (`tests/verify_web.py:70`), `0` matches for `FORBIDDEN_TAXONOMY_RE` (`L71`), `0` `BAD_TOKEN_RE` (`NaN`/`undefined`), `0` partial-day leaks (`assert_no_partial_day_in_charts`), `0` untranslated `ALL`/`30D`/`90D` timeframe pills in DE mode, `0` desktop-only `"Hover over"`/`"Maus über"` strings in mobile DOM, and **`0` console errors / `0` uncaught page errors**. | Locks all domain, bilingual, unit, and runtime invariants permanently in automated test runs. |

#### Reference Playwright Evaluation Snippet for Gates G1–G3 (`tests/verify_web.py`)

```python
def assert_mobile_wave9_gate(page, route_id: str, lang: str, vw: int) -> None:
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
                    if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && r.right <= vw + 2) return true;
                    cur = cur.parentElement;
                }
                return false;
            };

            // G1: True right-edge bleeders (unmasked by overflow-x: hidden)
            const bleeders = [];
            document.querySelectorAll('#site-header *, .tab-panel.active *, .modal-backdrop:not([hidden]) *, .alert-popover.open *, .info-popover.open *').forEach((el) => {
                if (el instanceof SVGElement || !isVisible(el) || inScrollableX(el)) return;
                const r = el.getBoundingClientRect();
                if (r.right > vw + 1.5) {
                    bleeders.push(`${el.tagName}.${(el.className || '').toString().slice(0, 32)} (+${(r.right - vw).toFixed(1)}px)`);
                }
            });

            // G2: Effective SVG text size >= 10.0 CSS px
            const tinySvgTexts = [];
            document.querySelectorAll('.tab-panel.active svg').forEach((svg) => {
                if (!isVisible(svg)) return;
                const sr = svg.getBoundingClientRect();
                if (sr.width < 60) return;
                const vb = svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width > 0 ? svg.viewBox.baseVal.width : sr.width;
                const scale = sr.width / vb;
                svg.querySelectorAll('text').forEach((t) => {
                    if (!isVisible(t) || !(t.textContent || '').trim()) return;
                    const eff = parseFloat(getComputedStyle(t).fontSize) * scale;
                    if (eff < 10.0) {
                        tinySvgTexts.push(`${svg.getAttribute('class') || 'svg'}: "${t.textContent.trim().slice(0, 20)}" eff=${eff.toFixed(2)}px`);
                    }
                });
            });

            // G3: HTML text floor >= 10.5px & inputs >= 16px
            const tinyHtmlTexts = [];
            const smallInputs = [];
            document.querySelectorAll('#site-header *, .tab-panel.active *').forEach((el) => {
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

            return { bleeders: bleeders.slice(0, 8), tinySvgTexts: tinySvgTexts.slice(0, 8), tinyHtmlTexts: tinyHtmlTexts.slice(0, 8), smallInputs };
        }""",
        vw,
    )
    assert_true(not res["bleeders"], f"[{vw}px/{lang}] Right-edge bleed on {route_id}: {res['bleeders']}")
    assert_true(not res["tinySvgTexts"], f"[{vw}px/{lang}] SVG text <10px on {route_id}: {res['tinySvgTexts']}")
    assert_true(not res["tinyHtmlTexts"], f"[{vw}px/{lang}] HTML text <10.5px on {route_id}: {res['tinyHtmlTexts']}")
    assert_true(not res["smallInputs"], f"[{vw}px/{lang}] Input <16px (iOS zoom risk) on {route_id}: {res['smallInputs']}")
```

---

*End of Report — Ready for Wave-9 Implementation (`Track A`) and Phase-5 Mobile Design Preference Arena Voting (`Track B`).*
