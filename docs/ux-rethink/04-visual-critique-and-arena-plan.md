# IOTA Analyzer — Visual Systems Critique & Wave-2 Blind A/B Arena Plan

**Date:** 2026-12-29  
**Role:** Visual Systems Critic & A/B Experiment Planner (`visual-critic`)  
**Scope:** Strictly read-only visual audit of `web/` (`index.html`, `styles.css`, `app.js`, `charts.js`, 39 hero plate pairs) and all 7 prior design arenas/audits in `docs/` → concrete visual verdict & Wave-2 Blind A/B Testing Blueprint.  
**Live Data Anchor (Equalized Real Mainnet Snapshot):** Epoch `602` · Complete 24h UTC days through `2026-12-28` (`web/data/snapshot.json`) · Spot `$0.0231` · All native token amounts strictly in **`IOTA`**.

---

## Executive Verdict (The Short Answer)

**Swiss Editorial is not broken — our *additive layering* of five design waves on top of it is.**

When we compare what the user genuinely loved in earlier blind votes — pure white `#FFFFFF` paper, generous breathing room, zero closed card boxes (`p3-r08-a.png`), and museum-grade sculptural hero plates (`hero-monolith.jpg`, `hero-virtue-money.jpg`) — against what currently renders in production, the diagnosis is unmistakable:

1. **The site currently looks more like a cramped flight-instrument panel than a calm Swiss gallery.** Across `9,251` lines of `web/styles.css`, there are **`442` border rules**, **`226` monospace font rules vs. only `27` sans-serif rules** (an `8.4:1` typewriter bias), and **`245` micro-font rules (`<= 11px`)**. Above the fold on Desktop Overview (`1440×900`), the eye hits **`30` bordered elements, `84` visible border edges, and `16` closed 4-sided boxes** simultaneously.
2. **We built a "Frankenstein Hero" and then repeated it twice.** Production bolted three separate Phase-4 winners together inside one `981px`-tall box (5-lens toolbar + monolith sculpture with 4 leader lines & 4 boxed sparkline cards + 90-day dual-axis chart dock), then placed 3 Chapter Cards directly below repeating the exact same 4 numbers, followed by Chapters `01`–`03` repeating them a third time.
3. **Mobile (`390×844`) fixed chart legibility in Wave 9, yet still suffers from `7.6`-screen stacking fatigue (`6,387px`)** plus visible visual rough edges (a `60px` letterboxed monolith sliver inside a box, `45–55%` wasted vertical Y-axis headroom on mobile charts, horizontally amputated swipe KPI tiles like `"JUM / 10 / 48"` with no fade cue, and leftover desktop `"Tap or hover"` copy).

**Recommendation:** Do **not** blindly keep the current Swiss execution, and do **not** assume a complete abandonment is better either. Instead, **radically subtract ~50% of chrome, borders, and repeated text** into a cleaned-up **Refined Swiss Gallery 2.0** and test it **strictly blind** side-by-side against two genuinely different visual worlds — **Modern Analytical Minimal** (Linear / growthepie-inspired) and **Editorial Scrollytelling / Data Journalism** (Financial Times / The Economist-inspired) — across **5 focused Wave-2 Arena rounds** (Desktop + Mobile).

---

## 1. Forensic Visual Audit of the Current Production System (`web/`)

To base this critique on objective visual evidence rather than opinion, we inspected `web/styles.css`, `web/index.html`, `web/app.js`, `web/charts.js`, all 7 historical prototype arenas under `docs/prototypes/`, and live headless *Playwright* (automated Chromium browser) renders at Desktop `1440×900` and Mobile `390×844`.

### 1.1 Measured Visual Noise & Typography Telemetry

*Note on terms: **DOM** (Document Object Model) is the live tree of rendered elements inside the browser; **Above the Fold** means everything visible on the first screen before scrolling (`y <= 900px` desktop, `y <= 844px` mobile); **Monospace** (`IBM Plex Mono` / `Courier Prime`) is fixed-width code/typewriter font; **Sans** (`IBM Plex Sans`) is clean editorial reading font.*

| Measured Visual Dimension | `web/styles.css` (Static Rules) | Live Desktop `#overview` (`1440×900`) | Live Desktop `#realworld` (`1440×900`) | Live Desktop `#monetary` (`1440×900`) | Live Mobile `#overview` (`390×844`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Total Stylesheet / Page Height** | `9,251` lines (`191 KB`) | `3,572px` (`4.0×` screens) | `4,878px` (`5.4×` screens) | `6,816px` (`7.6×` screens) | **`6,387px` (`7.6×` screens)** |
| **Border Rules / Visible Bordered Nodes** | **`442`** border decls | `83` total (**`30` Above Fold**) | `246` total (`34` Above Fold) | `370` total (`24` Above Fold) | `95` total (`23` Above Fold) |
| **Individual Border Edges Above Fold** | — | **`84` visible edges** | `73` visible edges | `56` visible edges | `63` visible edges |
| **Closed 4-Sided Boxes Above Fold** | — | **`16` closed boxes** | `10` closed boxes | `9` closed boxes | `11` closed boxes |
| **Monospace vs. Editorial Sans Ratio** | **`226` mono vs. `27` sans (`8.4:1`)** | **`192` mono vs. `50` sans (`3.8:1`)** | **`317` mono vs. `72` sans (`4.4:1`)** | **`543` mono vs. `75` sans (`7.2:1`)** | `167` mono vs. `50` sans (`3.3:1`) |
| **Text Nodes `<= 11.5px` (Micro-Type)** | **`245`** rules `<= 11px` | **`172 / 242` (`71.1%`)** (`44` `<= 10px`) | **`240 / 389` (`61.7%`)** (`91` `<= 10px`) | **`447 / 618` (`72.3%`)** (`124` `<= 10px`) | `156 / 217` (`71.9%`, `0` `<= 10px`) |
| **Calm Body-Sized Text (`14–16px`)** | Only **`45`** rules `>= 15px` | Only **`13` nodes (`5.4%`)** | Only **`3` nodes (`0.8%`)** | Only **`11` nodes (`1.8%`)** | Only **`11` nodes (`5.1%`)** |
| **Visible Words (Total / Above Fold)** | — | `1,046` / `210` | `1,375` / `260` | `1,819` / `293` | `957` / `106` |

### 1.2 The Five Visual Root Causes Making the Site Feel Clustered & Fragmented

1. **The "Frankenstein Hero" & Competing Focal Points (`web/app.js:3317–3455`, `web/styles.css:6282–6653`):**
   - On Desktop `#overview`, the entire first screen (`top: 87px`, height `981px` — spilling past the `900px` fold!) tries to be **five things inside one double-bordered frame**: (a) an editorial headline, (b) a live-status bar + 5 boxed lens buttons, (c) a sculptural monolith plate overlaid with 4 optical crosshair pins, 4 diagonal SVG leader lines, and 4 bordered telemetry cards each containing a micro-sparkline and link, AND (d) a full-width 90-day dual-axis bar+line chart dock with 4 timeframe buttons and an `"Open Monetary & Burn →"` link.
   - Because all four zones carry roughly equal visual contrast and crisp `1px` borders, **there is no singular visual entry point**. A visitor's eyes ping-pong between 4 corner boxes, the blue glass slab, the 5 top tabs, and the brown/blue chart below.
   - **Triple-Repetition Anti-Pattern:** Immediately under that `981px` hero box sit the 3 Chapter Cards (`.chapter-cards-3`, `app.js:3429–3454`) repeating `151,590 TX`, `+5.09% Real Yield`, `$2.24M TVL`, and `-3.16M IOTA` — and immediately below *those* start Chapters `01`, `02`, and `03` (`app.js:3458–3572`) repeating the exact same metrics a third time.

2. **Monospace Overload & Micro-Typography Exhaustion (`web/styles.css`):**
   - Classic Swiss editorial typography (*Neue Zürcher Zeitung*, *Vitra*, *Josef Müller-Brockmann*) uses **clean sans-serif** for hierarchy, labels, and controls, reserving **monospace** strictly for tabular numerals and small archive indices.
   - Here, `71%` of rendered text nodes on Desktop Overview are `<= 11.5px` and nearly `80%` are rendered in `IBM Plex Mono` — including button labels, tab pills, chart headers, `"Tap or hover chart for daily values"`, card footers, and sub-captions. The result feels like a dense engineering printout rather than an inviting, calm publication.

3. **Broken Promise of "Zero Closed Boxes" (Legacy CSS Layering):**
   - In Phase 3 (`R08-A`, `docs/prototypes/design-arena-phase3/assets/p3-r08-a.png`), the user explicitly voted for **Ultra-Airy Gallery Paper: open hairlines, zero closed boxes, generous white space**.
   - Yet because `web/styles.css` still carries Waves 1 through 9 stacked sequentially (`L1` through `L9251`), closed `1px` rectangles surround almost every control: the header status pill, Search button, Alerts button, EN/DE toggle, JSON button, the entire `.hero-instrument-frame`, all 4 `.hero-callout-card`s, the 5 `.hero-lens-tab`s, timeframe toggles, `.equation-strip`, `"How to read this chart?"` buttons, and legacy framed boxes like `#monetary`'s `.yield-explainer-frame` (`1px solid #000` outer box with a nested blue-bordered formula box inside it). Every extra closed box chops the white page into noisy visual shards.

4. **Subpage Double-Summary Fatigue & Unexplained Technical Jargon (`#realworld`, `#monetary`, `#real-markets`):**
   - Adding the Wave-7 Split Opener (`.split-opener`) on top of existing Phase-2 page modules created immediate above-the-fold duplication:
     - On **`#realworld`**, the Split Opener displays `522,249` (Real-World Projects) and `476,422` (IOTA Frameworks) next to a 30D chart, and literally `40px` below it, the 4-card Scorecard prints `522,249` and `476,422` *again* — with zero instant visual cue explaining why the two overlap (`476,422` is total shared-rail volume, part of which is already inside `522,249`)!
     - On **`#monetary`**, the Split Opener shows `+5.09%` Real Yield, `48.3%` staked, `3,025 IOTA` burned + a Fisher horizontal bar chart — and immediately underneath, a black-bordered box repeats `+10.88%`, `-5.51%`, `+5.09%` and the Fisher formula a second time before the user ever reaches the interactive Staking Calculator.
     - On **`#real-markets`**, a breathtaking brushed-steel & copper architectural plate sits directly above raw insider copy: `"Automated Cranks"`, `"CRANK SHARE (30D): 95.0%"`, `"11.9x FEE"`, `"2.0bp"`, and `"Dec 17 v7 regime shift"` — creating jarring whiplash between museum-grade art direction and developer-only forensics jargon.

5. **Mobile Stacking Fatigue & 4 Concrete Visual Rough Edges (`390×844`):**
   - Wave 9 deserves real credit: mobile SVG text is now crisp `11.5px` (zero `3px` dust specks), horizontal overflow is gone, and touch scrubbing exists. **However, four visual flaws hurt calm and polish on smartphones:**
     1. **Cramped `60px` Monolith Letterbox Sliver:** On Screen 1 (`mob-overview-top.png`), the monolith sculpture is squashed into a tiny horizontal strip inside a `1px` box above clipped lens pills (`DeFi` cut off on the right), adding visual clutter without letting the artwork breathe.
     2. **Wasted Vertical Chart Headroom (`45–55%` Empty Plot):** Because `niceCeilingDiv3()` (`web/charts.js:94–102`) forces Y-axes to a multiple of 3 steps using coarse `1 / 1.5 / 2 / 2.5 / 5 / 10` jumps, a 90D activity peak of `~1.6M TX` jumps all the way to a **`3M` ceiling** (leaving the top half of the chart completely blank!), and Real-World's `13.7K` peak jumps to a **`30K` ceiling** (`55%` blank plot!).
     3. **Amputated Horizontal Swipe KPI Strip:** In `#overview` Chapters and `#realworld`, the `scroll-snap` horizontal KPI strip slices the 3rd tile straight through the letters (`"JUM / 10 / 48"` and `"GAS / 99 / $0.0"`) with hard borders and no subtle right-edge gradient fade or swipe indicator — looking visually broken rather than intentionally scrollable.
     4. **7.6-Screen Overview Marathon + Desktop Copy Leak:** Even after moving the chart to Screen 1, Mobile `#overview` is still `6,387px` (`7.6` full phone screens) because Hero (`1,568px` including the 2×2 stacked cards below) + 3 Chapter Cards + 4 full Chapters all stack linearly, and the chart footer still prints `"Tap or hover chart for daily values"`.

---

## 2. Honest Verdict on Swiss Editorial (And Lessons from 7 Prior Arenas)

### 2.1 What Works Beautifully vs. What Hurts vs. What Must Be Tested Blindly

| Category | Specific Visual Elements | Verdict & Rationale |
| :--- | :--- | :--- |
| **KEEP AS CORE DNA** *(Proven strengths)* | • Pure light canvas (zero neon dark-mode crypto casino look)<br>• 39 museum-grade sculptural Nano Banana hero plates (`hero-monolith.jpg`, `hero-virtue-money.jpg`, etc.)<br>• Tabular numerals (`tabular-nums`) & strict whole-`IOTA` unit discipline<br>• Semantic 4-color discipline (Cobalt `#1E40AF`, Emerald `#15803D`, Ochre `#B45309`, Neutral Ink)<br>• Calm institutional tone & neutral `[ HFT · FEE-PAYING ]` framing | These give IOTA Analyzer an unmistakable, trustworthy brand identity that immediately sets it apart from noisy trading terminals. Throwing away the light editorial trust or the 39 bespoke plates without strong evidence would be a mistake. |
| **CUT IMMEDIATELY** *(Indisputable visual friction)* | • The "Frankenstein Hero" (bolting monolith + 4 leader-line cards + 5 lens tabs + 90D chart dock in one container)<br>• Triple repetition (Hero → 3 Chapter Cards → Chapters 01–03)<br>• Closed 4-sided box chrome around buttons, header pills, equations, and legacy Wave-1/2 frames<br>• Monospace on non-numeric UI labels, captions, and micro-kickers (`71% <= 11.5px`)<br>• Duplicate Split Opener + Legacy Scorecard/Explainer stacks on subpages<br>• Mobile `niceCeilingDiv3` 50% empty chart headroom & un-faded clipped KPI strips | None of these represent true Swiss Editorial design — they are artifacts of incremental feature accretion. Cutting ~50% of borders, badges, and repeated summaries will make *any* visual system feel twice as calm. |
| **CHALLENGE BLINDLY IN A/B** *(Genuine taste forks — do not guess!)* | • **Hard `0px` Swiss print rules & pure `#FFFFFF`** vs. **soft `6–8px` Modern Analytical cards on `#F8F9FB`** vs. **warm `#FCFBF8` serif/sans Data Journalism**<br>• **Decorative sculptural Monolith on the landing screen** vs. **instant data-first canvas (moving plates to chapter/project headers)**<br>• **How to visualize multi-scale TX drivers** (`37.75M` HFT vs. `151.6K` Real-World vs. `122.1K` DeFi)<br>• **How to explain jargon on demand** (inline dotted rollover vs. expandable drawer pill vs. direct on-chart ink callouts) | The user explicitly asked us to challenge whether strict Swiss Editorial is truly the best fit for live multi-layered network data. Only a **blind side-by-side comparison holding real data constant** will answer this honestly without confirmation bias. |

### 2.2 Retrospective Map of All 7 Prior Arenas (Preventing Repeat Mistakes)

| Prior Arena (`docs/prototypes/`) | What the User Consistently Voted For | Structural Mistake Made When Shipping | Rule for Wave-2 Rethink |
| :--- | :--- | :--- | :--- |
| **`design-arena-phase1`** (`6` rounds) | Pure `#FFFFFF` paper + Cobalt (`R06-A` beat Dark Slate `R06-C`), dual-scale honest attribution (`R03-B`), calm telemetry (`R01-A`). | Kept `10–11px` monospace everywhere from the initial terminal prototype. | Do **not** re-test dark mode (already rejected); test **light-mode visual modernization** instead. |
| **`design-arena-phase2`** (`3` rounds) | Rejected crowded single-page layouts (`All Weak`: *"opening the site should not overwhelm"*); loved asymmetric split views (`42/58`). | Added Waves 3–6 on top of the quiet 2-module Overview, re-crowding it. | Enforce a hard **1-primary-focal-point-per-band** budget on Overview. |
| **`design-arena-phase3`** (`8` rounds) | **Architectural Monolith (`R01-B`)**, **Ultra-Airy Gallery Paper (`R08-A`: zero boxes, open hairlines)**, numbered `01`–`04` chapters (`R03-C`), minimal 5-tab header (`R04-A`). | Shipped Wave-7 chapters *without removing* legacy closed boxes on subpages (`styles.css` grew to `9,251` lines). | Actually honor `R08-A` by stripping legacy box chrome, and test whether soft modern surfaces feel even calmer. |
| **`design-arena-phase4`** (`3` rounds) | Annotated Monolith (`R01-A`) + Lens Tabs (`R02-A`) + 90D Activity & Burn (`R03-C`). | **Critical error:** Merged all 3 separate round winners into ONE stacked `981px` mega-widget AND kept Phase-3's 3 Chapter Cards right underneath! | **One Hero Pattern Only:** Never stack two competing entry modules on top of each other. |
| **`design-arena-mobile-phase1`** (`6` rounds) | Compact 2-row header (`R01-B`), Chart-First Screen 1 (`R02-B`), docked top readout + inset Y-axis (`R03-A`), compact 3-col tap-to-expand tables (`R05-A`), Executive Brief + jump pills (`R06-A`). | Left the 4 monolith cards + 3 chapter cards + 4 full chapters stacked below Screen 1 (`7.6` screens), and introduced `niceCeilingDiv3` Y-axis bloat + clipped ticker edges. | Keep the winning 2-row header & docked readout bar; test **radical vertical compression** (`~2.5–3` screens) and clean non-clipped KPI grids on mobile. |
| **`hero-arena-defi` & `hero-arena-realworld`** (`35` rounds) | Concrete, unmistakable physical metaphors in travertine, steel, and cobalt/emerald glass on pure white (`Google Flow / Nano Banana 3` overwhelmingly beat generic minimal geometry). | Placed gorgeous plates directly above dense jargon walls (`#real-markets`), creating aesthetic-vs-copy dissonance. | Reuse the 39 winning plates wherever visual storytelling belongs; never let a plate fight with cluttered box chrome or jargon. |

---

## 3. Three Distinct Visual System Directions to Compare Blindly

To genuinely challenge Swiss Editorial rather than offering three near-identical tweaks, Wave 2 will pit three sharply differentiated, best-in-class visual systems against each other — all light-mode (honoring the user's clear preference against neon dark terminals), all strictly using whole `IOTA` units, and all designed cohesively for **both Desktop and Mobile**.

### Direction 1 — *Refined Swiss Gallery / Editorial Minimal* ("Swiss 2.0 by Subtraction")
- **Core Thesis:** Keep the soul the user loves (pure `#FFFFFF` paper, `0px` Swiss geometry, Cobalt `#1E40AF`, sculptural architectural plates), but **cut ~50% of borders, badges, monospace chrome, and repeated text** so it finally looks like the *Ultra-Airy Gallery Paper* (`p3-r08-a.png`) the user actually voted for.
- **Visual System Tokens:**
  - **Canvas & Chrome:** Pure `#FFFFFF` everywhere; **zero 4-sided card boxes** on primary reading bands. Separation comes purely from generous whitespace (`64–88px` desktop, `36–44px` mobile) and ultra-light `1px #EAEAEA` open horizontal hairlines (using `#000000` only as a rare `1px` chart baseline or `2px` active indicator). Header utilities lose their rectangular box borders and become quiet ghost controls (`Search`, `Alerts`, `EN/DE`).
  - **Typography Reset:** Flip the mono-to-sans ratio! All section titles, UI controls, tab pills, legends, and plain-language captions move to calm **`IBM Plex Sans` (`13–15px` body/UI, `300/400` display headlines)**. Reserve **`IBM Plex Mono` (`tabular-nums`) strictly for numbers, dates, and `IOTA` amounts**. Retire `Courier Prime` completely (2 fonts instead of 3).
  - **Hero & Flow:** Kill the 4-card crosshair web and 3 redundant chapter cards. Landing opens with **1 plain-language thesis sentence + 3 airy open-hairline headline figures + 1 dominant interactive driver chart** (with the monolith plate either as a quiet, borderless `21:5` sculptural accent ribbon at the top OR reserved cleanly for the brand cover / project dossiers — tested directly in Round 1!).
  - **Strengths:** Highest brand continuity; zero wasted investment on the 39 existing Nano Banana plates; timeless museum-catalog authority.
  - **Risk:** Strict `0px` corners and stark white canvas can still feel slightly "print / academic" compared to interactive modern web apps if spacing or hover affordances aren't razor-sharp.

### Direction 2 — *Modern Analytical Minimal* (Linear / growthepie.xyz / ultrasound.money-Inspired)
- **Core Thesis:** Challenge strict print-editorial minimalism directly by testing a **calm, ultra-crisp modern analytical product interface** built for effortless interactive data scanning rather than magazine reading.
- **Visual System Tokens:**
  - **Canvas & Chrome:** Whisper-cool off-white canvas (`#F7F8FA` / `#F8F9FB`) paired with crisp elevated `#FFFFFF` analytical panels using **subtle `8px` corner radius** (`6px` on segmented pills/buttons), ultra-soft `1px solid #E6EAF0` hairlines, and negligible ambient separation (`0 1px 2px rgba(15,23,42,0.03)` — never heavy drop shadows). Zero stark `#000000` boxes; deep slate ink (`#0F172A` primary, `#475569` secondary, `#64748B` muted) softens visual harshness for long reading sessions.
  - **Typography:** Clean geometric sans-serif throughout (**`Inter` or `IBM Plex Sans`** with `font-feature-settings: "tnum"` tabular numerals built directly into the sans font — **zero typewriter monospace** except for raw `0x...` addresses inside expanded proof drawers). Crisp medium-weight (`500–600`) micro-hierarchy makes interactive controls immediately recognizable as clickable vs. static text.
  - **Hero & Flow:** **Data-first entry — zero decorative sculpture banner pushing charts down on Overview.** Opens cleanly with a 1-line live network pulse header + 4 scannable metric cards (with clear +/- trend badges) + a large, interactive **"Where Activity Comes From"** driver canvas front and center. Existing sculptural hero plates transition gracefully into compact rounded visual cards inside project dossiers (`Salus`, `Jumbo Block`, `TWIN`) and chapter index cards.
  - **Strengths:** Instant interactive affordance (users immediately know what is clickable/filterable); effortlessly bridges Desktop and Mobile; feels familiar to visitors coming from growthepie, Linear, Stripe, or Artemis without being noisy.
  - **Risk:** Less uniquely iconic than Swiss Gallery; requires subtle frame adaptation (`8px` mask / cool surface framing) for the 39 pure-white sculptural plates so they blend cleanly onto `#F7F8FA`.

### Direction 3 — *Editorial Scrollytelling / Data Journalism* (Financial Times / The Economist / The Pudding-Inspired)
- **Core Thesis:** Treat IOTA Analyzer as a **living daily visual briefing** rather than a dashboard — guiding both newcomers and veterans through a clear 4-step narrative arc where every scroll band answers exactly one human question with one heavily annotated chart and almost zero prose paragraphs.
- **Visual System Tokens:**
  - **Canvas & Chrome:** Warm archival paper (`#FCFBF8`) alternating gently with soft stone (`#F4F2EC`) full-bleed chapter bands — **zero card boxes, zero grid-lines around KPIs**. Thin `2px` top-of-chapter editorial accent bar (`#1E40AF` Cobalt or `#0F766E` Deep Teal) replaces framed containers.
  - **Typography:** Editorial contrast pairing — expressive, authoritative **serif headlines** (`Newsreader` or `Source Serif 4`, weight `400/500`) for the 1-sentence chapter thesis, paired with ultra-legible **`IBM Plex Sans`** (`15px`) for short annotations and **`IBM Plex Mono`** (`tabular-nums`) for data callouts.
  - **Hero & Flow:** Opens like a flagship *Financial Times* / *Economist* visual essay: **1 bold human question & direct answer** (*"IOTA processed 38.0M fee-paying transactions in 30 days — 99% from high-frequency markets, while 14 tracked real-world apps (10 active in 30D) ran 99% gasless."*), followed by a single wide, **directly annotated visual** with crisp ink leader arrows pointing straight at the key insight on the chart itself (e.g., `"Dec 17 v7 upgrade → 11.9× fee yield"`). Deep tables and raw Move proofs live inside calm full-width `"Inspect underlying ledger →"` slide-over drawers rather than crowding the scroll flow.
  - **Strengths:** Highest comprehension speed for newcomers; drastically cuts body prose because insights live *on* the charts; feels extraordinarily refined, memorable, and unhurried on both desktop and mobile.
  - **Risk:** Can feel slower for power-users who want instant multi-metric filtering unless paired with a crisp top jump bar and fast drawer/tab switching; warm `#FCFBF8` paper creates a slight edge mismatch against pure `#FFFFFF` backgrounds on existing plates unless plates use a subtle soft-vignette blend (`mix-blend-mode: multiply` — which works remarkably well on pure white backgrounds!).

### 3.1 Eight-Axis Visual System Comparison Matrix

| Visual Axis | Direction 1: *Refined Swiss Gallery 2.0* | Direction 2: *Modern Analytical Minimal* | Direction 3: *Editorial Data Journalism* |
| :--- | :--- | :--- | :--- |
| **Canvas & Surface** | Pure `#FFFFFF` paper; zero tinted cards | Cool `#F8F9FB` canvas + crisp `#FFFFFF` panels | Warm archival `#FCFBF8` + alternating `#F4F2EC` bands |
| **Borders & Corners** | `0px` radius; open horizontal `#EAEAEA` hairlines only (0 closed boxes) | `8px` card / `6px` control radius; whisper `#E6EAF0` borders | `0px` / `2px`; full-bleed band breaks + `2px` top chapter rule |
| **Typography Stack** | `IBM Plex Sans` (headings + UI) + `IBM Plex Mono` (numbers only) | `Inter` / `IBM Plex Sans` (`tnum` tabular numerals; zero typewriter mono) | `Newsreader` / `Source Serif 4` (headlines) + `IBM Plex Sans` + `IBM Plex Mono` |
| **Primary Entry Focal Point** | 1 calm thesis + 3 hairline stats + 1 dominant chart (Monolith cleanly separated or minimal) | Instant data canvas: 4 clean KPI pills + interactive Driver Visualization | 1-sentence visual-journalism verdict + 1 directly annotated story graphic |
| **Visual Chrome Budget** | **~50% cut** vs. live site (`<= 12` border edges Above Fold) | **~55% cut** vs. live site (soft grouping replaces harsh hairlines) | **~65% cut** vs. live site (whitespace & band tone replace borders) |
| **Jargon & Depth UX** | Dotted inline term rollover + clean `"Deep Proof"` hairline drawer | Interactive tooltip chip + slide-over detail sheet / tab filter | Direct on-chart ink callouts + plain-language inline glossary popover |
| **Mobile Rhythm (`390×844`)** | `~2.5–3` screens; 1 question per band; crisp `2×2` open-hairline stats | `~2` screens via in-place segmented lens pills + thumb-friendly cards | `~3` screens; Economist single-column balance-sheet rows + annotated charts |
| **Existing 39 Hero Plates** | **100% native fit** (pure `#FFFFFF` seamless match) | Fits cleanly inside `8px` rounded dossier/chapter frames | **Seamless via CSS `mix-blend-mode: multiply`** on `#FCFBF8` paper! |

---

## 4. Google Flow MCP (`flow-mcp`) Readiness & Tooling Split

### 4.1 Read-Only Readiness Check Report

| Check Item | Status | Observed Evidence & Next Action |
| :--- | :---: | :--- |
| **Local `flow-mcp` Build (`C:\Users\zesch\flow-mcp\dist\index.js`)** | **Present** | Verified on disk (`True`). |
| **Dedicated Chrome Profile (`C:\Users\zesch\.flow-mcp\chrome-profile`)** | **Present** | Verified on disk (`True`). |
| **Proven Repo Track Record (`Nano Banana 3`)** | **Verified** | Prior arenas `docs/prototypes/hero-arena-defi/arena-spec.json` (`19` rounds) and `hero-arena-realworld/arena-spec.json` (`16` rounds) successfully generated and deployed `39` museum-grade plates (`web/assets/hero-*.jpg`). |
| **Live `flow_status` Session & Open Project Check** | **Ready (`signedIn: true`)** | Verified live by `@coordinator` via `flow_status({})`: **`signedIn: true`, `inProject: false`** (dedicated Chrome session active and logged in; ready for `0`-credit Nano Banana 3 generation immediately after calling `flow_new_project` in Wave 2). Reminder: keep Chrome open and PC awake while batches run. |

*(Strictly read-only honored: zero images, zero videos, and zero Flow credits were triggered during this audit.)*

### 4.2 Where to Use Playwright HTML/CSS/SVG vs. Google Flow (`flow-mcp`)

A core mistake in AI-assisted UI testing is asking generative image models to draw dense financial charts or exact German/English data tables (which causes distorted scales, misspelled numbers, and fake `IOTA` unit drift — biasing votes on artifacts instead of layout!). Conversely, pure HTML/CSS cannot convey tactile sculptural art direction or organic editorial visual metaphors.

| Wave-2 Artifact Type | Recommended Engine | Exact Rationale |
| :--- | :--- | :--- |
| **Rounds 1, 2, 3, 4 & 5 Core Voting Plates** *(Layouts, typography ratios, border density, real multi-scale charts, rollover/tap explainers, `390×844` mobile frames)* | **Headless Playwright (`HTML/CSS/SVG → PNG`)** | Guarantees **100% identical real Epoch-602 `IOTA` numbers**, razor-sharp real fonts (`IBM Plex Sans/Mono`, `Inter`, `Newsreader`), exact `1px` hairline vs. `8px` soft-card fidelity, honest chart scales, and genuine `390×844` smartphone ergonomics. |
| **Optional Companion Round 3B / Art-Direction Plates** *(Testing sculptural/atmospheric visual worlds for Directions 1, 2, and 3)* | **Google Flow (`flow_agent_images`, Nano Banana 3 — `0` credits)** | Generates 3–6 text-free (`"no text, no labels, no watermarks, no borders"`) `16:9` architectural/editorial visual plates expressing each direction's material world: (1) *Swiss White Travertine & Cobalt Glass*, (2) *Modern Frosted Optical Glass & Cool Titanium on `#F8F9FB`*, (3) *Warm Archival Paper & Brushed Brass Editorial Object*. Embedded cleanly inside the Playwright HTML shells so typography stays pixel-sharp while artwork stays authentic! |
| **Simplified Entry Metaphor Plate** *(For Round 1 Option B / Editorial Cover — a calm `21:5` zero-text panoramic visual replacing the noisy 4-pin monolith web)* | **Existing `web/assets/hero-monolith.jpg` + optional `2–3` Google Flow (`flow_generate`, `0` credits) `21:9` calm alternatives** | Lets us test whether keeping the beloved Monolith cleanly *without* 4 overlaid boxes beats a quieter panoramic editorial relief — at zero credit cost. |
| **Existing 39 Project Hero Plates (`web/assets/hero-*.jpg`)** | **Do NOT regenerate in Wave 2 Phase 1** | Only consider restyling 3 pilot plates *after* the user locks Direction 1, 2, or 3. If Direction 1 wins (or Direction 3 uses `mix-blend-mode: multiply`), all 39 existing plates remain 100% reusable immediately. |

---

## 5. Concrete Wave-2 Blind A/B Design Preference Arena Plan

Following the `design-preference-arena` skill (`C:\Users\zesch\.gemini\config\skills\design-preference-arena\SKILL.md`), Wave 2 uses **2-phase bottom-up decomposition**:
- **Phase 1 (`docs/prototypes/ux-rethink-phase1/`):** **5 crisp single-variable rounds** isolating one clear design decision per round — every round presenting **both Desktop and Mobile coherence** (either as Desktop+Mobile composite `1600×900` plates or dedicated dual-phone `390×844` plates) so the user never picks a desktop layout that collapses poorly on a smartphone.
- **Phase 2 (`docs/prototypes/ux-rethink-phase2/`):** Locks the Phase-1 winners into **2–3 complete full-page Overview + Driver Deep-Dive assemblies** (Desktop + Mobile) for final sign-off before modifying any production code in `web/`.

### 5.1 Equalized Real IOTA Mainnet Data Pack (Mandatory Across Every Option)

To guarantee **zero confounding variables**, every single option in Rounds 1–5 renders the **exact same verified Epoch-602 mainnet numbers** (`web/data/snapshot.json`, complete 24h UTC days through `2026-12-28`, reconciled to the integer, strictly in `IOTA`):

- **30-Day Network Activity (`94,770,037` total TXs):**
  - Zero-Fee Validator Consensus (Housekeeping): **`56,742,849` TXs (`59.9%`)** · `0 IOTA` burned.
  - Fee-Paying Economic Activity: **`38,027,188` TXs (`40.1%`)** · **`75,066 IOTA`** burned (`132,700 IOTA` over 90D).
- **Fee-Paying Drivers Breakdown (30D, mutually exclusive buckets summing to `38,027,188`):**
  1. **High-Frequency Markets & Price Oracles (`[ HFT · FEE-PAYING ]`):** **`37,749,854` TXs** (`99.3%` of fee-paying · `74,753 IOTA` burned) — `REAL Markets` Primary (`34.71M`) & Secondary (`3.04M`), with `Pyth Lazer` price updates co-invoked inside `8.50M` of those transactions. Inside REAL Markets, **`95.0%` (`35.88M`)** are automated orderbook & price maintenance updates (formerly labeled *"Cranks"*) and **`1.87M`** are matched trader fills across `274` active human wallets (30D).
  2. **Real-World Enterprise Apps:** **`151,590` TXs** (`152 IOTA` burned · **`99.0%` gasless** for end users) — led by `TuringCerts` (`148,133`), `TWIN` (`1,817`), `Jumbo Block` (`1,441`, `100.0%` uptime), `Orobo` (`83`), `IOTA Trade Finance` (`44`), `ObjectID` (`42`), `IncucaiID` (`18`), `Salus Platform` (`5`).
  3. **DeFi, Bridges & Native Transfers:** **`122,051` TXs** (`157 IOTA` burned) — led by Native Transfers, Staking & Unattributed Apps (`69,576`, comprising `21,370` native core transfers/staking plus residual unattributed Move app calls in `overview_bucket_breakdown['30d']`), `LayerZero V2` (`25,320`), `IOTA Punks` (`13,324`), `Virtue Money` (`6,354`), `Pools Finance` (`4,404`), `TokenLabs` (`1,750`).
  4. **Other Shared IOTA Frameworks (unattributed rail traffic):** **`3,693` TXs** (`4 IOTA` burned).
- **Supply, Inflation & Staking (Epoch 602):**
  - Total Supply: **`5.06B IOTA`** · Staked: **`2.45B IOTA` (`48.3%`)** across `60` validators.
  - Real Staking Yield: **`+5.09%`** (`10.88%` nominal staking reward vs. `5.51%` net annual supply inflation).
  - Daily Supply Balance (7-epoch avg): **`+767,000 IOTA` minted − `3,025 IOTA` burned = `+763,975 IOTA` net new supply/day** (`0.39%` burn offset).
- **Capital & Exchange Flows:**
  - Gross On-Chain DeFi + Liquid Staking: **`$2.75M`** (`$2.24M` DeFi incl. `$1.95M` REAL Markets vaults + `$505.6K` across 4 Liquid Staking tokens).
  - 14-Day Exchange Netflow: **`-3.16M IOTA`** (net outflow from exchanges) across `27` tracked wallets (`29.4%` of circulating supply).

---

### 5.2 The Five Phase-1 Blind Arena Rounds (`1600×900` Standardized Plates)

*Strict Blindness Rule: Visible labels in the arena are ONLY `Option A`, `Option B`, `Option C` (and `Option D` in Round 1). Direction names, generator sources, and `variantId`s are hidden until the opt-in reveal on the final summary screen, and slot positions are rotated across rounds so no visual direction always sits on the left.*

#### Round 1 — Above-the-Fold Entry Simplicity (`r01-entry-simplicity`)
- **Isolated Variable:** First-5-seconds visual hierarchy, focal point, and role of decorative hero artwork vs. live data.
- **Neutral Evaluation Question:** *"Welcher Einstieg beantwortet in den ersten 5 Sekunden am ruhigsten und klarsten ‚Was passiert gerade im IOTA-Netzwerk?‘ — ohne zu erschlagen?"*
- **Canvas Spec:** `1600×900` PNG showing **Desktop (`1140×820`) on the left + paired Mobile (`320×690` phone frame) on the right** so cross-device entry coherence is judged together.
- **Generator:** `100%` Headless Playwright (`HTML/CSS/SVG`), reusing `web/assets/hero-monolith.jpg` only in the option that tests sculptural cover art.
- **Blind Options (Rotated Slots):**
  - **Slot A (`entry-analytical-canvas`):** *Immediate Data Canvas (Zero Hero Artwork on Overview)* — 1-line live summary headline, 4 ultra-clean KPI pills (`38.0M Fee-Paying TX`, `151.6K Real-World`, `+5.09% Real Yield`, `-3.16M IOTA CEX Flow`), and 1 dominant interactive activity chart filling the primary focal area.
  - **Slot B (`entry-swiss-gallery-clean`):** *Refined Swiss Gallery Chart-First (Zero 4-Card Web)* — Pure `#FFFFFF` canvas, calm editorial headline + 3 open-hairline figures + 1 full-width clean chart; monolith reduced to a subtle, borderless top-right visual accent or absent above the fold.
  - **Slot C (`entry-editorial-briefing`):** *Data-Journalism Cover ("IOTA Today in 10 Seconds")* — 1 bold plain-language verdict headline (`"38M fee-paying transactions in 30 days — 99% markets, 14 tracked real-world apps (10 active 30D)"`), 1 directly annotated hero graphic, and 3 quiet jump links below.
  - **Slot D (`entry-sculptural-cover-reborn`):** *Calm Sculptural Monolith Cover (Stripped of All 4 Boxed Cards & Leader Lines)* — Keeps `hero-monolith.jpg` pure and unobstructed in a clean `21:6` gallery frame with 1 headline + 3 open-hairline numbers directly underneath (chart cleanly starts on Band 2 — testing whether the user wants *artwork serenity* or *data immediacy* first!).

#### Round 2 — "Where Do Transactions Come From?" Driver Visualization (`r02-tx-drivers-viz`)
- **Isolated Variable:** Chart idiom & visual grouping for answering *"Where does network activity come from, who drives it, and how did it shift over recent weeks?"* without hiding `151.6K` Real-World activity under `37.75M` HFT volume.
- **Neutral Evaluation Question:** *"Welche Grafik macht am schnellsten begreifbar, woher IOTA-Transaktionen kommen (Märkte vs. Realwirtschaft vs. DeFi) und wie sie sich über die letzten Wochen entwickelt haben?"*
- **Canvas Spec:** `1600×900` PNG (Desktop wide module + small Mobile preview inset bottom-right).
- **Generator:** `100%` Headless Playwright (`HTML/CSS/SVG`) with exact reconciled 30D daily series from `web/data/snapshot.json`.
- **Blind Options (Rotated Slots):**
  - **Slot A (`drivers-small-multiples-3up`):** *3 Synchronized Small Multiples (FT / OWID Style)* — Quiet slim consensus-filter bar at top (`59.9% zero-fee consensus excluded`), followed by **3 equal-width panels side-by-side** sharing the same 30-day X-axis: (1) *Markets & Price Feeds (`37.75M`)*, (2) *Real-World Apps (`151.6K`)*, (3) *DeFi & Native (`122.1K`)*. Each has its own honest Y-scale, weekly delta badge, and top 3 clickable named drivers underneath (`REAL Markets`, `TuringCerts`, `TWIN`, `Jumbo Block`, `LayerZero`, `Pools Finance`).
  - **Slot B (`drivers-funnel-zoom-toggle`):** *Two-Stage Proportion Strip + Stacked Weekly Bars with 1-Click "Zoom Real-World & DeFi" Switch* — Compact horizontal proportion strip separating Consensus vs. Fee-Paying at top, above ONE large, crisp stacked weekly bar chart with a prominent segmented switch (`All Fee-Paying` | `Real-World & DeFi Zoom`) and clean `IOTA` burn overlay.
  - **Slot C (`drivers-ranked-ledger-master`):** *Interactive Ranked Driver Ledger + Linked Trend Chart (growthepie / Artemis Style)* — Left `45%` lists the top 8 named transaction drivers grouped cleanly by category with inline horizontal 30D volume bars, `7D vs. prev 7D` momentum pill, and `IOTA` gas burned; right `55%` shows a single clean 30D trend chart that dynamically highlights whichever driver row is selected.

#### Round 3 — Visual System, Aesthetics & Density (`r03-visual-system-challenge`)
- **Isolated Variable:** **Pure visual language** (canvas color, borders/corners, typography family & mono/sans ratio, color restraint) — holding the **exact same layout wireframe, same copy, and same Epoch-602 data 100% identical** across all 3 options so the user tests Swiss Editorial vs. alternatives cleanly!
- **Neutral Evaluation Question:** *"Bei exakt gleichen Daten und gleichem Aufbau: Welche visuelle Sprache (Fläche, Schrift, Linien, Ruhe) wirkt am klarsten, hochwertigsten und angenehmsten zu lesen?"*
- **Canvas Spec:** `1600×900` PNG (full desktop viewport showing Header + Entry Strip + Primary Chart + 1 Chapter Preview).
- **Generator:** Headless Playwright (`HTML/CSS/SVG`) + optional companion **Google Flow (`Nano Banana 3`, 0 credits)** subtle material-world art-direction thumbnails embedded inside a small side-inset for each option (or run as an optional 1-round *Visual Atmosphere Warm-up* if the user wants to feel pure Flow art-direction plates separately).
- **Blind Options (Rotated Slots — deliberately NOT putting Swiss in Slot A!):**
  - **Slot A (`vis-modern-analytical`):** *Direction 2 — Modern Analytical Minimal* (`#F8F9FB` canvas, `#FFFFFF` `8px`-radius soft cards, `#E6EAF0` borders, `Inter`/`IBM Plex Sans` `tnum` sans-first typography, pill controls, crisp slate `#0F172A` ink).
  - **Slot B (`vis-editorial-journalism`):** *Direction 3 — Editorial Data Journalism* (`#FCFBF8` warm archival paper + `#F4F2EC` alternating band, `Newsreader` serif thesis headline + `IBM Plex Sans` body + `IBM Plex Mono` data labels, zero boxes, `2px` Cobalt top editorial rule, direct on-chart ink callouts).
  - **Slot C (`vis-refined-swiss-2`):** *Direction 1 — Refined Swiss Gallery 2.0* (`#FFFFFF` pure paper, `0px` corners, `50%` fewer borders — open `#EAEAEA` hairlines only, zero closed card boxes, `IBM Plex Sans` UI labels + `IBM Plex Mono` numbers only, Cobalt `#1E40AF` accent).

#### Round 4 — Progressive Depth & Plain-Language Jargon Rollover / Mobile-Tap Pattern (`r04-jargon-progressive-depth`)
- **Isolated Variable:** How to strip verbose explanatory paragraphs from the page while giving newcomers 1-second clarity on technical terms (demonstrated live on **`REAL Markets` — renaming `"Automated Cranks"` to `"Automated Orderbook Updates"`** — plus **`Real Staking Yield`** and **`Gasless Sponsorship`**) across both Desktop hover and Mobile tap!
- **Neutral Evaluation Question:** *"Wie sollen Fachbegriffe und tiefere Erklärungen (z. B. automatisierte Orderbuch-Updates statt ‚Cranks‘ oder Realrendite) auf Desktop und Smartphone aufrufbar sein, ohne die Seite mit Text zu überladen?"*
- **Canvas Spec:** `1600×900` PNG showing **Desktop state (left, 65%)** + **Mobile `390px` active tap state (right, 35%)** side by side.
- **Generator:** `100%` Headless Playwright (`HTML/CSS/SVG`).
- **Blind Options (Rotated Slots):**
  - **Slot A (`depth-onchart-callouts`):** *Direct On-Chart Ink Callouts + Minimal Glossary Bar* — Replaces the `"Takeaway"` paragraph and `"How to read?"` box completely with 2 crisp ink pointers directly on the chart (`"95% automated orderbook & price updates — pays gas, not human trades"` / `"Dec 17 upgrade: fee yield jumped 11.9×"`) plus a single quiet `"Terms"` button at bottom-right.
  - **Slot B (`depth-dotted-rollover-sheet`):** *Inline Dotted-Underline Rollover (Desktop) + Clean Bottom-Sheet Tap Card (Mobile)* — Zero `(i)` icon clutter; plain-language terms carry a whisper-light dotted underline (`automated orderbook updates`). Hovering on desktop opens a crisp 2-line floating card (Plain meaning + quiet footnote: *"Protocol term: Cranks"*) and tapping on mobile slides up a thumb-friendly Swiss bottom sheet with a `1`-tap `"Show raw on-chain proof →"` link.
  - **Slot C (`depth-twostep-pill-drawer`):** *Single Calm `"Explain / Proof"` Segmented Pill Beneath Headline* — Default view shows zero prose paragraphs (only headline + chart). One tap on `Plain English` slides open a crisp 3-bullet plain summary; one tap on `Verify On-Chain` reveals exact Move packages, formulas, and raw methodology.

#### Round 5 — Mobile Scroll Flow, Rhythm & Chart Interaction (`r05-mobile-flow-rhythm`)
- **Isolated Variable:** End-to-end smartphone (`390×844`) scrolling economy, KPI grouping (fixing clipped horizontal swipe tiles), tight Y-axis scaling (fixing 50% empty headroom), and single-selector touch inspection (preventing the double-selector bug).
- **Neutral Evaluation Question:** *"Welcher Mobile-Ablauf auf 390×844 fühlt sich beim Scrollen und Antippen von Grafiken am ruhigsten, kürzesten und übersichtlichsten an?"*
- **Canvas Spec:** `1600×900` PNG holding **two crisp `390×844` smartphone device frames side-by-side** (*Left: Screen 1 Above the Fold with active single-crosshair touch readout · Right: Screen 2 Scrolled flow & progressive depth*), matching the proven Phase-5 Mobile Arena framing.
- **Generator:** `100%` Headless Playwright (`HTML/CSS/SVG`) rendered natively at `390×844` (`deviceScaleFactor: 2`).
- **Blind Options (Rotated Slots):**
  - **Slot A (`mob-segmented-lens-sheet`):** *In-Place Segmented Lens Sheet (`~2.0` screens total)* — Compact 2-row header, 1-line network status, horizontal 4-pill switcher (`Drivers | Real World | Supply | Capital`) that updates the primary auto-scaled chart + `2×2` clean non-clipped metric summary *in place*, eliminating the 4 stacked chapters completely (deep dives open via clean bottom CTA `"Open full chapter →"`).
  - **Slot B (`mob-single-card-bands`):** *Focused 1-Question-Per-Band Flow (`~2.6` screens total)* — Immediate auto-scaled Driver Chart (tight `1.8M` ceiling instead of `3M`, single touch crosshair + docked readout bar), clean `2×2` open-hairline summary (zero amputated swipe text), followed by 3 sleek collapsed chapter rows (`Real World · 151.6K TX ▾`, `Supply & Staking · +5.09% ▾`, `Capital & Exchanges · -3.16M IOTA ▾`) that expand on tap.
  - **Slot C (`mob-editorial-briefing`):** *Economist-Style Vertical Briefing (`~3.0` screens total)* — Slim `84px` borderless sculptural ribbon, bold 2-line daily digest, full-width single-line balance-sheet rows (zero horizontal clipping even for long German compound nouns), and clean compact charts with tap-to-inspect full-screen scrub modal.

---

### 5.3 Blindness Rotation Map & Ready-to-Build `arena-spec.json` Blueprint

Notice how **no visual direction or architectural philosophy sits in the same letter slot twice**, eliminating left-column bias:

| Round | Focus Variable | Slot A (Hidden `variantId`) | Slot B (Hidden `variantId`) | Slot C (Hidden `variantId`) | Slot D (Hidden `variantId`) | Generator |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| **R01** | Entry Simplicity (Desk+Mob) | `entry-analytical-canvas` | `entry-swiss-gallery-clean` | `entry-editorial-briefing` | `entry-sculptural-cover-reborn` | Playwright HTML/CSS/SVG |
| **R02** | TX Driver Visualization | `drivers-small-multiples-3up` | `drivers-funnel-zoom-toggle` | `drivers-ranked-ledger-master` | — | Playwright HTML/CSS/SVG |
| **R03** | Visual System (Swiss Challenge) | `vis-modern-analytical` | `vis-editorial-journalism` | `vis-refined-swiss-2` | — | Playwright (+ optional Flow plates) |
| **R04** | Progressive Depth & Jargon UX | `depth-onchart-callouts` | `depth-dotted-rollover-sheet` | `depth-twostep-pill-drawer` | — | Playwright HTML/CSS/SVG |
| **R05** | Mobile Scroll Flow (`390×844`) | `mob-segmented-lens-sheet` | `mob-single-card-bands` | `mob-editorial-briefing` | — | Playwright HTML/CSS/SVG |

#### Domain-Tuned `quickTags` for `docs/prototypes/ux-rethink-phase1/arena-spec.json`
```json
[
  "Sofort in 5 Sek. klar",
  "Ruhiger & weniger Ballast",
  "Besserer Treiber-Überblick",
  "Weniger Boxen & Linien",
  "Fachbegriffe gut gelöst",
  "Auf Mobile super lesbar",
  "Swiss-Look überzeugt",
  "Moderner Look besser",
  "Immer noch zu viel Text",
  "Zu leer / zu wenig Daten",
  "Hybrid-Idee (siehe Notiz)"
]
```

#### Wave-2 Build & Mandatory Verification Protocol (`design-preference-arena` Steps 4–5)
1. **Stage blind assets** under `docs/prototypes/ux-rethink-phase1/assets/` using strictly neutral filenames (`r01-opt-1.png` … `r05-opt-3.png`) — zero variant names, direction labels, or generator tags in filenames or pixels.
2. **Visual inspection gate:** Open and inspect every rendered `1600×900` PNG with `read_file` before compiling the arena; reject any variant with clipped labels, overlapping ticks, or inconsistent `IOTA` numbers.
3. **Compile self-contained single-file arena** (Base64-embedded images so it works both in sandboxed viewers and `file:///`):
   ```bash
   python "C:\Users\zesch\.gemini\config\skills\design-preference-arena\scripts\build_arena.py" ^
     --spec docs/prototypes/ux-rethink-phase1/arena-spec.json ^
     --out docs/prototypes/ux-rethink-phase1/index.html ^
     --strict-images
   ```
4. **Playwright dual-context gate (`file:///` + isolated `page.set_content(html)`):**
   - Assert `img.complete === true && img.naturalWidth > 0` and `0` `.option-img-error` elements across Rounds `1..5`.
   - Assert zero leaked `variantId`, `source`, or `internalTitle` strings in visible DOM text prior to clicking the opt-in reveal toggle on the summary screen.
   - Exercise tag pills, text note input (confirming keys `1`/`2`/`t`/`s` do not misfire shortcuts inside text inputs), voting, lightbox zoom/flip, and compact `votes.json` export (confirming relative paths, zero Base64 bloat, and `0` console/page errors).

### 5.4 Phase-2 Assembly Path (Closing the Loop Before Touching `web/`)

Once the user submits their Phase-1 votes and synthesis notes (e.g., *"Visual system from R03-C Refined Swiss, TX drivers from R02-A Small Multiples, dotted rollover from R04-B, mobile flow from R05-B"*):
1. **Lock the winning tokens & patterns** into a concise Phase-2 Composition Arena (`docs/prototypes/ux-rethink-phase2/`, `2–3` full-page Desktop + Mobile scrollable comparisons) combining ONLY the winning sub-modules — strictly forbidding additive stacking of runner-ups.
2. If **Direction 2 (Modern Analytical)** or **Direction 3 (Editorial Journalism)** wins Round 3, run a quick `0`-credit Google Flow (`flow_agent_images`) 3-plate pilot (`Overview`, `Salus`, `REAL Markets`) to verify whether existing hero plates blend seamlessly (via framing or `mix-blend-mode: multiply`) or benefit from a subtle surface refresh.
3. Only after Phase-2 sign-off, refactor `web/styles.css` (pruning legacy redundant boxes/micro-font rules rather than appending a 10th additive wave!) alongside `web/app.js`, `web/charts.js`, and `web/i18n.js`.
