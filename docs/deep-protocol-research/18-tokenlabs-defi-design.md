# Deep Protocol Research & Design Blueprint 18: TokenLabs Public Ecosystem, Site Gap Audit, Zero-SU Collector & Swiss Gallery 2.0 DeFi Explorer

**Date:** 2026-12-30 UTC  
**Owner:** `@tokenlabs-osint-defi` (Public Ecosystem, Product Specs & DeFi Integration Architect)  
**Cross-Checked On-Chain Baseline:** `@tokenlabs-onchain-hunter` (`#131`, `17-tokenlabs-deep-forensics.md`, verified live on IOTA Mainnet `2026-12-30 UTC`)  
**Target Implementation Files (Phase 7B — Spec Only, Zero Code Edits Here):**
- `pipeline/collectors/tokenlabs_live.py` + `registry/entities.yaml` + `pipeline/fetch_snapshot.py` (`@infra-macro-forensics`)
- `web/modules/tokenlabs_explorer.js` (`@vusd-lst-forensics`)
- `web/modules/protocol_directory.js` (`@markets-defi-forensics`)
- `web/index.html`, `web/app.js`, `web/modules/glossary_surface.js`, `web/modules/swiss2_modules.css`, `web/i18n.js` (`@ux-flow-designer`)

**Reference Market Prices Used (Geo-Block-Free OKX Spot, `2026-12-30 UTC`):**  
`1 IOTA = $0.023020` · `1 vIOTA = 1.096284 IOTA ($0.025236)` · `1 TLN = 0.114925 IOTA ($0.002646)` (derived live from Pools Finance `vIOTA/TLN`).  
**Unit Invariant:** All native amounts are expressed strictly in whole **`IOTA`** (zero prefixed sub- or super-units anywhere in copy, schemas, charts, or UI labels).

---

## Executive Summary

TokenLabs (`tokenlabs.network`) is **the #1 organic DeFi application on IOTA Mainnet by 30-day active users** — generating **`3,638` paid transactions across `212` active wallets in the last 30 days** (`89,331` transactions and `1,326` unique wallets all-time, `2025-08-01 → 2026-12-29`) `[TIER 1 — PROVEN ON-CHAIN]`. Yet across the current IOTA Analyzer `#defi` tab, `#project/tokenlabs`, and the 49-Entity Protocol Directory, TokenLabs is treated almost exclusively as a single-product liquid-staking token (`vIOTA`), leaving **three entire live product pillars invisible to readers**:

1. **FORGE AMM (Automated Market Maker DEX) & Hybrid Swap UI (`tokenlabs.network/swap`):** Operates **2 live native Move liquidity pools** (`vIOTA/USDT0` at `$3,507` TVL / `1,812` all-time swaps / `610` 30D swaps / `3.02%` AMM APR + `18.97%` `$TLN` farm APR = `21.99%` combined; and graduated memecoin `SLM/IOTA` at `$469` TVL / `73` all-time swaps), while `/swap` acts as a **client-side hybrid swap router** combining TokenLabs' FORGE AMM with 11 Pools Finance AMM pools `[TIER 1 — PROVEN ON-CHAIN]` + `[TIER 2 — PUBLIC FRONTEND / API]`.
2. **FORGE Memecoin Market & Bonding-Curve Launchpad (`tokenlabs.network/forge`):** A 100% on-chain bonding-curve token launcher with 3 graduation tiers (`25,000` / `50,000` / `100,000 IOTA`), **`86` launched tokens** (`59` creators), **`1` graduation** (`SLM`, `1.16%` rate, `23,248.61 IOTA` LP permanently burned to `0x0`), **`15,100.52 IOTA` (`$347.61`)** locked across `85` active curves, **`196,411.93 IOTA` (`$10,344.55`)** cumulative trading volume across `1,383` swaps (`230` traders), and **`3,714.01 IOTA`** in collected protocol fees `[TIER 1 — PROVEN ON-CHAIN]`.
3. **8-Pool `$TLN` Yield-Farming Hub (`tokenlabs.network/tln-token`, `/farms` → redirects to `/tln-token`):** **`$101,751.23` gross farm-locked value** (`$9,052.48` net unduplicated pure `$TLN` staking representing **`62.73%` of live `$TLN` supply**) across **`8` actively emitting `StakePool` contracts** and **`676` deduplicated active non-zero stakers** (`917` active positions; `63,014` all-time harvests) — with an imminent **Jan 10–19, 2027 reward-schedule cliff** across 5 of the 8 pools `[TIER 1 — PROVEN ON-CHAIN]`.
4. **Core `vIOTA` Liquid Staking & Validator Node (`tokenlabs.network/stake`):** **`12,271,523.15 IOTA` (`$282,490.46`)** staked (`56.0%` of IOTA's LST market), `89.85%` actively deployed in DeFi, paired with an honest **3-validator concentration alert** (`TokenLabs.Network` self-delegates `6.00M IOTA` / `50.6%` at its hard on-chain cap) `[TIER 1 — PROVEN ON-CHAIN]`.
5. **Net Unduplicated Protocol TVL Reconciliation:** **`$294,109.72` (`12,776,269.55 IOTA` eq.)** across all four pillars (`$282,490.46` vIOTA LST + `$2,219.17` FORGE AMM non-vIOTA legs + `$347.61` FORGE curves + `$9,052.48` pure `$TLN` staking), strictly preventing double-counting of `vIOTA` deposited into farms/AMM or Pools Finance LP tokens staked inside TokenLabs farms `[TIER 1 — PROVEN ON-CHAIN]`.

Crucially, our OSINT audit also caught **three major integrity traps** that this blueprint explicitly guards against:
- **Trap A — Legacy 2024 EVM Docs vs. Live IOTA Move Mainnet:** `docs.tokenlabs.network` describes TokenLabs' older 2024 EVM (ERC-20) product vision (Token Locker, Vesting, Multisender, "no proprietary tokens"). On **IOTA Mainnet (Move)**, there is **ZERO** on-chain CLMM, Token Locker, Vesting, Governance DAO, or on-chain Aggregator Router `[NOT FOUND ON MAINNET]`.
- **Trap B — Buggy Off-Chain Launchpad API Cache:** TokenLabs' public `/api/launchpad/tokens` backend cache reports `74` tokens instead of the `86` real on-chain `TokenCreated` launches (hiding delisted coins and containing a corrupted `MainNetTest` row pointing to `0x2::iota::IOTA`). Therefore, **`pipeline/collectors/tokenlabs_live.py` MUST read 100% directly from IOTA Mainnet JSON-RPC and GraphQL at `0 SU`** — never from TokenLabs' off-chain database cache!
- **Trap C — Contractor Wallet Disambiguation:** Contractor deployer `0x6f5dab30...` deployed both TokenLabs' pre-launch NFT Marketplace (`publicEnabled: false`, 19 test TXs) AND an unrelated private arbitrage contract (`0xf603fd31...::bank`, `AdminCap` owned by `0x1b4dcc4f...`). Our registry strictly excludes `0xf603fd31...::bank` from all TokenLabs metrics.

---

## Section 1: Exhaustive Public Product, Contract, Audit & External Tracker Discovery

All public endpoints, sitemaps, documentation pages, audit reports, and frontend static JavaScript bundles were audited strictly via sanctioned public HTTP GET requests on `2026-12-29 / 2026-12-30 UTC` (respecting `robots.txt`; zero auth/admin endpoints touched). Every on-chain package and shared object was then independently verified on IOTA Mainnet by `@tokenlabs-onchain-hunter`.

### 1.1 Official Public Surfaces & Live Product Map (`tokenlabs.network`)

`tokenlabs.network` is a Next.js App Router application (`246` URLs in `sitemap.xml` across `en` / `de` / `es`). Every single route below returned `HTTP 200` on `2026-12-30 UTC`:

| Public Product Pillar | Official URL(s) (`HTTP 200`) | Live Mainnet Status | Verified On-Chain Contracts / Objects | Provenance |
|---|---|---|---|---|
| **1. Native Validator & `vIOTA` Liquid Staking** | `tokenlabs.network/stake`<br>`tokenlabs.network/stake/manager`<br>`tokenlabs.network/staking`<br>`tokenlabs.network/analytics` | **LIVE (#1 IOTA LST)** | Validator `0xe7f6929a...a1a2` (`50.77M IOTA`, `8.0%` comm)<br>Packages: `v1` `0xe4abf8b6...` → `v2` `0x6ab984df...`<br>`NativePool`: `0xb435fa61ee8d5473ab36de02c88756f8c74fcc031b4e3a2fe2a6647bb06b2872`<br>`Metadata`: `0xb45b32d8d58c6499795036faa92b0561c6df089cdd4fc6ae8a0543981a698bf1` | `[TIER 1 — PROVEN ON-CHAIN]` |
| **2. Hybrid Swap UI & FORGE AMM DEX** | `tokenlabs.network/swap` | **LIVE (2 Native Pools + Pools Finance Routing)** | Packages: `v1` `0xf1b6e1fb...` → `v2` `0x0559c5bd...` → `v3` `0x9f1ce3f4...`<br>`GlobalRegistry`: `0xe60618bb81643183c6a7aaaf316e489370e45bb055049ee2b548e9098b67071c`<br>`UpgradeCap`: `0x779c160eff792276977e4aa4720e747e4a8377888d6b68da33cfa30029000bde`<br>Pools: `vIOTA/USDT0` (`0x0f849c77...e5aa`) & `SLM/IOTA` (`0xa3a01599...3f88`)<br>*Client-side router also quotes 11 Pools Finance AMM pools (`0xe059cfd1...` / config `0x37cf8655...`)* | `[TIER 1 — PROVEN ON-CHAIN]` + `[TIER 2 — PUBLIC FRONTEND / API]` |
| **3. FORGE Memecoin Market & Bonding-Curve Launchpad** | `tokenlabs.network/forge`<br>`tokenlabs.network/en/forge/create` | **LIVE (86 Launches, 1 Graduated; Low Recent Vol)** | Package: `0x89c445e60dd5f4fd7586c400c8b37c339851efa847634a042ef7b4de376efa22` (`curve`, `events`, `factory`, `graduation`)<br>`GlobalFactory`: `0xac2fa236439e4093e485ff73aa3e87423be6d87b8ddc77c5d07a411b3375a348`<br>3 tiers: `25,000` / `50,000` / `100,000 IOTA` · `1.0%` trade fee · `7.0%` graduation fee | `[TIER 1 — PROVEN ON-CHAIN]` |
| **4. `$TLN` Token & 8-Pool Farming Hub** | `tokenlabs.network/tln-token`<br>`tokenlabs.network/farms` *(redirects → `/tln-token`)* | **LIVE (8 Active Farms, 676 Stakers)** | Token: `0xb63c04714082f9edb86b4b8fd07f89f0afebb9e6a96dd1a360a810e17691b674::tln_token::TLN_TOKEN`<br>Farming Hub: `v1` `0xb6200217...` → `v2` `0xaf720252...` → `v3` `0xd5c9963e...`<br>`GlobalConfig`: `0xad0c222b5bfe63b50f31fee194bab69b636ffb70556053bc42234d8734ef280e`<br>All 8 registered `StakePool` objects (full IDs in §3.2) | `[TIER 1 — PROVEN ON-CHAIN]` |
| **5. FORGE Airdrop & `$TLN` Payment Burn Gateway** | `tokenlabs.network/en/forge/airdrop` | **LIVE (Utility Contracts)** | `forge_airdrop`: `0x49efa5dae3e67b8cdd5cdfd557bbac5d4043a712e476c9d8f2ef4179ef7b755e` (`::airdrop::airdrop_equal`, `99` TXs / `92` airdrops / `14,810` recipients)<br>`simple_payment`: `0xaa560ead...` (`823` TXs, `80%` `$TLN` burn gateway, `4,049.12 TLN` burned) | `[TIER 1 — PROVEN ON-CHAIN]` |
| **6. NFT Marketplace *(Pre-Launch)*** | `/api/marketplace/config` (`publicEnabled: false`, `feeBps: 200`) | **PRE-LAUNCH / HIDDEN** | Packages `v1` `0x3279182b382ba71653a2ae08b107704929d5dc9b553dc8dd574406b64855db8e` → `v6` `0x185fac98d160856f7910daeef8026a4181937c239db0721f0a9a34151da0f1ef`<br>`marketplaceId`: `0x2f5aae79129ec7216627054c3ec26f96732b84f7fd89f5c32decfea561e26c09`<br>`factoryId`: `0x7577b83219e430edd28ecbcb0f09f6996339f93950020f7fccd36d98bdf1c882`<br>`primaryMarketId`: `0x35eebeae2929f805fd7a3f2bb34900e3e2afa9fa4bc1e1987f6a9eba43cb515e`<br>*(Only `19` Sep 3, 2026 test TXs; strictly gated off in UI)* | `[TIER 1 — PROVEN ON-CHAIN]` + `[TIER 2 — PUBLIC FRONTEND / API]` |
| **7. Education, Academy & Testnet Oracle** | `tokenlabs.network/academy`<br>`tokenlabs.network/trivia`<br>`testnet.oracle.tokenlabs.network` | **OFF-CHAIN / TESTNET** | Free IOTA Rebased courses (`en`/`de`/`es`) & testnet oracle UI (`0` Mainnet contracts) | `[TIER 2 — PUBLIC FRONTEND / API]` |
| **8. Legacy 2024 EVM Documentation** | `docs.tokenlabs.network` (`llms.txt`, 11 GitBook pages) | **LEGACY EVM DOCS (Not Live on IOTA Move)** | Describes ERC-20 Token Factory, Multisender, Vesting/Lock Token, "no proprietary tokens". **None of these EVM locker/vesting/DAO contracts exist on IOTA L1 Move.** | `[OFF-CHAIN / LEGACY EVM DOCS]` + `[NOT FOUND ON MAINNET]` |

### 1.2 Security Audits, GitHub & External Aggregator Coverage Audit

| External Source / Tracker | Exact Public URL (`HTTP 200` Verified) | What It Actually Covers | Blind Spots / Honesty Notes |
|---|---|---|---|
| **MoveBit Move Audit** | `https://movebit.xyz/reports/20260202-Tokenlabs-Final-Audit-Report.pdf` | IOTA Move **`vIOTA` Liquid Staking** (`Feb 2, 2026`) | Covers `vIOTA` LST only — **no public Move audit PDF is linked** on `/security` for FORGE Launchpad, FORGE AMM, TLN Farming Hub, Airdrop, or Marketplace. |
| **AuditOne Audit** | `https://www.auditone.io/audit-report/tokenlabs-audit` | **2024 EVM** Solidity contracts | Legacy EVM scope — must NOT be presented as an audit of IOTA Move FORGE/DEX contracts. |
| **SolidProof Audit** | `https://github.com/solidproof/projects/blob/74e27616dbe5db11f1b79b2d696a0b1eaedf1b49/2024/TokenLabs/SmartContract_Audit_Solidproof_TokenLabs.pdf` | **2024 EVM** Solidity contracts | Legacy EVM scope — same distinction applies. |
| **GitHub Org (`Tokenlabs-LLC`)** | `https://github.com/Tokenlabs-LLC/DefiLlama-Adapters` | Single public fork (`pushed_at: 2026-02-18`) containing DefiLlama LST adapter PR | Move smart-contract source repos are **closed-source** (not published under `Tokenlabs-LLC`). |
| **DefiLlama (`tokenlabs`)** | `https://defillama.com/protocol/tokenlabs`<br>`https://api.llama.fi/protocol/tokenlabs`<br>Adapter: `projects/tokenlabs/index.js` | Reads **ONLY** `vIOTA` `NativePool` (`0xb435fa61...`, `$280.7K` reported) under category `Liquid Staking` | **100% blind to:** FORGE AMM (`$3,976` gross / `$2,219` net), FORGE Launchpad curves (`$348`), `$TLN` single-sided staking (`$9,052`), and the 8-pool Farming Hub (`$101,751` gross)! Omits **`$11,619` of net unduplicated TVL** and 100% of swap/launchpad volume. |
| **GeckoTerminal** | `https://api.geckoterminal.com/api/v2/networks/iota/dexes` | Indexes **ONLY `pools-finance`** on `iota` | **0 TokenLabs FORGE AMM pools indexed** (neither `vIOTA/USDT0` nor `SLM/IOTA` appears on GeckoTerminal). |
| **DexScreener** | `https://api.dexscreener.com/latest/dex/search?q=vIOTA` / `TLN` | **0 IOTA L1 TokenLabs pairs** | Completely unindexed on DexScreener — making IOTA Analyzer the **sole independent open dashboard** tracking TokenLabs FORGE AMM + Launchpad + Farming live from Mainnet! |

### 1.3 Public Frontend APIs Discovered vs. Why Our Collector Must Stay 100% Direct-RPC (`0 SU`)

Inspecting TokenLabs' public Next.js chunks (`55` static chunks) revealed public read-only endpoints used by the frontend (`/api/launchpad/config`, `/api/launchpad/stats?network=mainnet`, `/api/launchpad/tokens?network=mainnet`, `/api/launchpad/popular-curve?network=mainnet`, `/api/dex/pools`, `/api/farming/config`, `/api/mainnet/farming/tvl`, `/api/liquid-staking/config`, `/api/mainnet/liquid-staking/stats`, `/api/tln/stats`, `/api/token-prices`, `/api/marketplace/config`).

**Two decisive discrepancies prove why our collector MUST read directly from IOTA Mainnet RPC/GraphQL rather than scraping TokenLabs' off-chain API:**
1. **Launchpad DB Cache Drift:** `/api/launchpad/stats` reports `totalTokens: 74`, `totalLockedNanos: 14,430.35 IOTA` (omitting delisted tokens while injecting a broken `MainNetTest` row with `coinType: "0x2::iota::IOTA"`), whereas live on-chain `GlobalFactory` (`0xac2fa236...`) proves **`86` launched tokens**, **`1` graduated (`SLM`)**, and **`15,100.52 IOTA`** locked across `85` live curves `[TIER 1 — PROVEN ON-CHAIN]`.
2. **Beneficial vs. Direct `vIOTA` Holders:** `/api/mainnet/liquid-staking/stats` shows `viotaHolderCount: 743`, which sums direct `vIOTA` coin holders (`261`) + `StakePool<vIOTA>` table entries (`484`, of which only `77` currently have non-zero balance!). Direct RPC gives the exact honest split: **`261` direct `vIOTA` wallets + `77` active `vIOTA` farm stakers** (and `676` deduplicated active stakers across all 8 farms).

*(We still document the public `/api/*/config` endpoints as a discovery reference so any future newly registered `StakePool` or FORGE pool can be cross-checked, while keeping `pipeline/collectors/tokenlabs_live.py` 100% sovereign on IOTA Mainnet RPC + GraphQL!)*

---

## Section 2: Current Site Gap Audit (`iota-analyzer`)

Every file in the repository touching DeFi, TokenLabs, or entity attribution was audited line-by-line. Below is the exact checklist of every gap blocking TokenLabs coverage today:

| # | File & Exact Lines | Current Behavior / Gap | Required Phase-7B Fix |
|---|---|---|---|
| **G1** | `registry/entities.yaml` (`L2152–2208`) | Lists only `8` packages (`2` deployers). Missing **`10` verified Mainnet packages** (`simple_payment` `0xaa560ead...`, `tln_farming_hub v2` `0xaf720252...`, `forge_amm v2` `0x0559c5bd...`, `forge_airdrop` `0x49efa5da...`, `nft_marketplace v1–v6` `0x3279182b... → 0x185fac98...`) and `2` additional deployers (`0x89a5f5df...`, `0x6f5dab30...`). Also has **empty `links: []`**, empty `use_case`, empty `attribution_method`, empty `coin_types`, empty `shared_objects`, and empty `sample_tx_digests`! | Expand to all `18` verified packages (`4` deployers, explicitly excluding `0xf603fd31...::bank`), populate `coin_types` (`vIOTA`, `TLN`), `shared_objects` (`NativePool`, `GlobalRegistry`, `GlobalFactory`, `GlobalConfig`, all 8 `StakePool`s), `links` (website, `/forge`, `/swap`, `/stake`, `/tln-token`, `/security`, MoveBit audit, DefiLlama, `@TokenLabsX`), and 4 verified `sample_tx_digests` (SLM graduation, `vIOTA/USDT0` pool creation, `vIOTA` genesis, `simple_payment` burn). |
| **G2** | `pipeline/collectors/defi_risk_live.py` (`L70–74`, `L410–455`, `L555–576`) | Reads ONLY `vIOTA` `NativePool`, **1 of 8** `StakePool`s (`vIOTA` only), and raw reserves of 2 `forge_amm_pools` (no USD TVL, no fee rate, no APR, no swap volume, no swap counts). Reads **0** FORGE Launchpad bonding curves, **0** launched memecoins, **0** `$TLN` supply/burn stats, **0** other 7 farms! | Add dedicated `0 SU` collector **`pipeline/collectors/tokenlabs_live.py`** outputting `snapshot.tokenlabs_live` (full schema in §3), while keeping `defi_live_telemetry.liquid_staking.tokenlabs` backward-compatible for existing LST charts. |
| **G3** | `pipeline/fetch_snapshot.py` (`L915–1007`, `L7472–7498`, `defi_and_bridges`, `human_activity`) | (a) `defi_and_bridges.direct_rpc_protocols.tokenlabs` tracks ONLY `vIOTA` LST TVL (`$277K`), omitting `$11.6K` net unduplicated FORGE AMM + Launchpad + `$TLN` staking TVL.<br>(b) Sentio query `13.10` tracks ONLY `vIOTA` daily flows — no daily breakdown across TokenLabs' 4 live pillars (`vIOTA` LST vs. `TLN` Farming vs. FORGE AMM vs. FORGE Launchpad).<br>(c) `human_activity.top_destinations_30d` mislabels TokenLabs' `210` 30D humans as **`tokenlabs_lst`**, hiding that **`170` of `212` 30D wallets are `$TLN` farmers** and `25` are FORGE AMM traders! | (a) Wire `tokenlabs_live.collect_tokenlabs_live()` into `fetch_snapshot.py` → `snapshot["tokenlabs_live"]`.<br>(b) Add a single lightweight (~150 SU) Sentio query for TokenLabs 4-pillar daily activity + FORGE AMM/Launchpad historical volume (or cache historical closed months + `0 SU` incremental RPC events!).<br>(c) Rename `tokenlabs_lst` display label in human activity UI to `"TokenLabs (vIOTA · Farms · FORGE)"` (keep key backward-compatible or map label cleanly). |
| **G4** | `web/app.js` — **`#defi` Tab** (`L9672–10631`) | (a) **Flagship Sw2 Band (`L10568`):** Mounts ONLY `#sw2-defi-virtue-mount` (`renderVirtueStressTest`) — **ZERO TokenLabs explorer band**!<br>(b) **Protocol TVL Table (`L9832–9840`):** Labels TokenLabs `"TokenLabs (vIOTA)"` (`Category: Liquid Staking`) and routes clicks to `#defi/lst-staking`, hiding FORGE AMM, Launchpad, and 8 Farms.<br>(c) **6-Card DeFi Deep-Dive Hub (`L10554–10564`):** Has cards for LST, REAL Markets, Pools Finance, Virtue vUSD, USDT0 Bridge, `.iota` Names — **NO TokenLabs card**.<br>(d) **DeFi Subpage Nav Bar (`L3393–3401`):** 6 links, none for TokenLabs (`#project/tokenlabs`).<br>(e) **TVL Reconciliation Waterfall (`L10469–10500`):** Lists TokenLabs solely inside `+ Liquid Staking`; add transparent footnote/breakdown showing `+$11.6K` net non-LST TokenLabs DeFi (FORGE AMM non-vIOTA + Launchpad curves + `$TLN` single staking) without breaking DefiLlama comparability.<br>(f) **Quick-Jump Search (`L475–484`):** Searching `forge`, `memecoin`, `launchpad`, `tln`, or `farming` misses TokenLabs! | (a) Mount **`<div id="sw2-defi-tokenlabs-mount" class="sw2-host-band"></div>`** in `#defi` directly below `#sw2-defi-virtue-mount` (calling `mountSw2Module(..., 'renderTokenLabsExplorer')`).<br>(b) Update `#defi-protocols-table` row for TokenLabs to `"TokenLabs (vIOTA · FORGE · Farms)"`, category `"DeFi Suite & LST"`, showing net unduplicated `$294.1K` (with sub-line `"$282.5K vIOTA LST · $9.1K TLN Staking · $2.2K FORGE AMM · $0.3K Curves"`), routing to `#project/tokenlabs`.<br>(c) Add a dedicated **TokenLabs DeFi Hub** card in `#defi-deepdive-hub` AND add `TokenLabs` pill in the `#defi` subpage nav bar (`#project/tokenlabs`).<br>(d) Add Quick-Jump search entries for `TokenLabs DeFi Hub (Swaps, FORGE Launchpad, Farms & vIOTA)` with keywords `tokenlabs forge swap amm memecoin launchpad farming tln viota slm tat`. |
| **G5** | `web/app.js` — **`#project/tokenlabs`** (`L5620–5649`) | `renderEntityDossier()` mounts specialized Sw2 explorers ONLY for `salus-platform`, `turingcerts`, and `virtue-money` — `#project/tokenlabs` falls back to the generic 3-KPI bar + plain TX sparkline (and empty links row!). | Mount **`#sw2-dossier-tokenlabs-mount`** (`renderTokenLabsExplorer`) inside `renderEntityDossier()` when `e.id === 'tokenlabs'`, matching the exact Salus / Turing / Virtue dossier pattern! |
| **G6** | `web/modules/protocol_directory.js` (`L224`, `L601–615`, `L1198–1285`, `L1817–1860`) | (a) `getPermalink("tokenlabs")` points to `#defi/lst-staking` instead of `#project/tokenlabs`!<br>(b) Clicking TokenLabs in the 49-entity ledger opens `renderLstTrioInline()`, showing ONLY the 4-LST validator table and hiding FORGE AMM, Launchpad, and all 8 `$TLN` Farms!<br>(c) Row headline metric shows only `vIOTA` staked, ignoring `212` 30D active wallets (`#1` DeFi app) and `$101.8K` farm TVL. | (a) Change `getPermalink("tokenlabs")` → `"#project/tokenlabs"`.<br>(b) Delegate `row.id === "tokenlabs"` in `mountInlineDossier()` directly to `SW2.renderTokenLabsExplorer(bodyEl, snap, { inline: true, compact: true })` (plus a lean live fallback if module isn't loaded).<br>(c) Enrich TokenLabs row copy: `categorySub: "vIOTA LST · FORGE AMM & Launchpad · 8 TLN Farms"`, `signal: "56.0% LST share (3 vals) · 86 memecoins (1 grad) · 8 farms ($101.8K / 676 stakers) · #1 DeFi users (212 30D)"`, `metricMain: "$294.1K Net TVL"`, `metricSub: "12.78M IOTA eq."`. |
| **G7** | `web/app.js` — **`#defi/lst-staking` & `#defi/pools-finance`** (`L11016–11305`) | (a) `#defi/lst-staking` gives Swirl a Sunset card and Idunn a Challenger card, while **#1 LST TokenLabs (`56.0%` share)** has NO card of its own.<br>(b) `#defi/pools-finance` omits the cross-link explaining that `tokenlabs.network/swap` routes trades across Pools Finance's 5 `vIOTA`/`TLN` pools (`29,676` all-time swaps) AND TokenLabs' own FORGE AMM (`2` pools). | (a) Add a concise TokenLabs `#1 LST` callout bar in `#defi/lst-staking` linking directly to `#project/tokenlabs`.<br>(b) Add a 1-line editorial note in `#defi/pools-finance` cross-linking TokenLabs FORGE AMM & hybrid `/swap` routing. |
| **G8** | `web/index.html` (`L154–164`) & `web/modules/glossary_surface.js` | `index.html` does not load `tokenlabs_explorer.js`; `glossary_surface.js` lacks plain-English definitions for `bonding_curve`, `amm_graduation`, `lp_farming`, `swap_aggregator`, and `tln_burn_gateway`. | Add `<script src="./modules/tokenlabs_explorer.js?v=20261230-w7"></script>` before `protocol_directory.js` & `app.js` (classic `<script>` for `file:///` compatibility!) and register the 5 plain-English terms in `glossary_surface.js`. |

---

## Section 3: Zero-SU Live Collector & Snapshot Schema (`pipeline/collectors/tokenlabs_live.py`)

### 3.1 Zero-SU Architecture & Direct Mainnet Read Plan

`pipeline/collectors/tokenlabs_live.py` runs completely at **`0 Sentio SU`** during normal snapshot refreshes using strictly public IOTA Mainnet JSON-RPC (`https://api.mainnet.iota.cafe`) and GraphQL (`https://graphql.mainnet.iota.cafe`) plus geo-block-free OKX/Bitfinex/CoinGecko spot price fallback (matching `macro_validators_live.py`). Expected wall-clock runtime: **`~3.5–5.5 seconds`** with `ThreadPoolExecutor(max_workers=6)`.

| Parallel Batch | Exact RPC / GraphQL Calls | Exact Target Object / Event IDs | Data Produced |
|---|---|---|---|
| **Batch 1 — Core Single-Call Multi-Get (`1` RPC call)** | `iota_multiGetObjects` (`showType: true, showContent: true`) | `NativePool` (`0xb435fa61...`), `Metadata` (`0xb45b32d8...`), `GlobalRegistry` (`0xe60618bb...`), `GlobalFactory` (`0xac2fa236...`), `GlobalConfig` (`0xad0c222b...`), `DEX UpgradeCap` (`0x779c160e...`), `Marketplace` (`0x2f5aae79...`), **`8` `StakePool` objects** (`0xa0d728ff...`, `0x366c579c...`, `0x3d1083db...`, `0x99b74e97...`, `0x9768c2d4...`, `0x36da8ff5...`, `0x14d6e2e3...`, `0xe3046644...`), and Pools Finance LP reference pools (`stIOTA/vIOTA` `0x716c2540...`, `vIOTA/TLN` `0x90c25188...`) | `vIOTA` TVL & exchange rate, all 8 farm balances / reward vaults / `reward_per_sec` / `end_timestamp` / `duration_unstake_time_sec` / `emergency_locked`, `GlobalFactory` `token_count` / `accumulated_fees` / `trading_fee_bps` / `graduation_fee_bps` / `is_paused`, `GlobalRegistry` `pool_count`, live `vIOTA/TLN` price, and LP token USD valuation! |
| **Batch 2 — Coin Supplies & Active Validators (`3` RPC calls)** | `iotax_getTotalSupply` (`vIOTA`, `TLN`) + `iotax_getLatestIotaSystemState` | `0xe4abf8b6...::cert::CERT`, `0xb63c0471...::tln_token::TLN_TOKEN` | Exact live `$TLN` supply (`5,455,141.99 TLN`), `vIOTA` supply, and `TokenLabs.Network` validator stake/APY/commission (`50.77M IOTA`, `8.0%`). |
| **Batch 3 — All FORGE AMM Pools (`1` GraphQL call)** | GraphQL `objects(filter: {type: "0xf1b6e1fb...::pool::Pool"})` | Automatically discovers `vIOTA/USDT0` (`0x0f849c77...`), `SLM/IOTA` (`0xa3a01599...`), AND any future graduated/created FORGE AMM pools! | Exact `reserve_a`, `reserve_b`, `lp_supply`, `fee_bps`, `is_paused`, spot price, gross & net MTM TVL. |
| **Batch 4 — All FORGE Bonding-Curve Tokens (`2–3` paginated RPC calls)** | `iotax_getDynamicFields(GlobalFactory 0xac2fa236...)` + batched `iota_multiGetObjects` (chunks of 50) | All `TokenState` dynamic-field objects (`86` tokens today; auto-scales as new memecoins launch!) | Exact per-token `coin_type`, `name`/`symbol`, `curve_index` (`0/1/2` → `25k/50k/100k IOTA` target), `iota_accumulated`, `progress_pct`, `has_graduated`, `graduated_pool_id`, `creator`, `created_at_utc`. |
| **Batch 5 — Live Event Windows (`0 SU` GraphQL/RPC `iotax_queryEvents`)** | `iotax_queryEvents` (descending, paginated over trailing 30D + cursor-cached all-time totals) | `0xf1b6e1fb...::pool::Swap`, `0x89c445e6...::events::SwapEvent`, `0x89c445e6...::events::TokenCreated`, `0x89c445e6...::events::GraduatedEvent`, `0x49efa5da...::airdrop::*` | Trailing 24H/7D/30D swap counts, `IOTA` & USD volume, unique traders, AMM Fee APR (`vol_30d * 0.003 * 12 / tvl`), top-2 arb bot share %, and daily activity series! |
| **Batch 6 — Active Non-Zero Farm Staker Count (Optional Fast Walk / Cached Delta)** | `iotax_getDynamicFields` on each `StakePool.stakes` table (`2,456` rows total, paginated in 50-row batches or refreshed daily) | Deduplicated active (`amount > 0`) staker count per pool & globally (`676` active stakers across `917` positions vs. `2,456` historical table rows!) | Prevents inflating staker counts with exited `0`-balance entries! *(Fast mode fallback uses `stakes.fields.size` explicitly tagged `historical_entries` if RPC times out.)* |

**Historical All-Time Baseline + Incremental Merge (Zero Sentio Re-Scan):**  
Following `virtue_stress_test` / `turing_issuers_directory` practice, immutable closed-history aggregates (e.g., May–Nov 2026 FORGE launchpad swaps & `$TLN` lifetime mint/burn baseline through `2026-12-29`) can be refreshed once per full Sentio snapshot run (`~150 SU` single grouped query across the 18 packages) while `tokenlabs_live.py` overlays live `0 SU` RPC state + trailing-30D events on every refresh!

### 3.2 Exact Anti-Double-Counting TVL Formula (Non-Negotiable Accounting Rule)

Because `vIOTA` is composable across TokenLabs' own products AND Pools Finance, the collector MUST compute and emit **both Gross Ecosystem Exposure and Net Unduplicated Protocol TVL**:

$$\text{TVL}_{\text{Net TokenLabs}} = \underbrace{\text{TVL}_{\text{vIOTA LST}}}_{\$282,490.46} + \underbrace{\text{TVL}_{\text{FORGE AMM (ex-vIOTA leg)}}}_{\$2,219.17} + \underbrace{\text{TVL}_{\text{FORGE Curves (IOTA locked)}}}_{\$347.61} + \underbrace{\text{TVL}_{\text{Pure TLN Staking (4 pools)}}}_{\$9,052.48} = \mathbf{\$294,109.72}$$

- **Explicitly Excluded from Net TVL (Shown Transparently in Gross Farm Breakdown):**
  - `3,172,275.06 vIOTA` (`$80,057`) staked in `StakePool<vIOTA>` → already counted inside `vIOTA` LST TVL (`$282,490.46`).
  - `69,625.46 vIOTA` (`$1,757.10`) inside FORGE AMM `vIOTA/USDT0` pool → already counted inside `vIOTA` LST TVL; only the `$1,749.93 USDT0` leg + `$469.24 SLM/IOTA` (`2 × 10,191.90 IOTA` leg) add `$2,219.17` net!
  - `Pools stIOTA/vIOTA LP` (`$7,149`) and `Pools vIOTA/TLN LP` (`$2,100`) staked inside TokenLabs farms → already counted inside Pools Finance TVL.
  - `FORGE vIOTA/USDT0 LP` (`$3,393`) staked inside TokenLabs farm `0x99b74e97...` → already counted inside FORGE AMM pool `0x0f849c77...`.

### 3.3 Exact `snapshot.tokenlabs_live` JSON Schema Contract

```json
{
  "schema_version": "1.0.0",
  "collected_at_utc": "2026-12-30T01:05:00Z",
  "as_of_complete_utc_day": "2026-12-29",
  "cost_sentio_su": 0,
  "unit": "IOTA",
  "reference_prices": {
    "iota_usd": 0.023020,
    "viota_iota": 1.096284,
    "viota_usd": 0.025236,
    "tln_iota": 0.114925,
    "tln_usd": 0.002646,
    "price_source": "okx_spot + pools_viota_tln_rpc"
  },
  "summary": {
    "net_unduplicated_tvl_usd": 294109.72,
    "net_unduplicated_tvl_iota": 12776269.55,
    "tvl_components_net_usd": {
      "viota_lst_usd": 282490.46,
      "pure_tln_staking_usd": 9052.48,
      "forge_amm_ex_viota_usd": 2219.17,
      "forge_curves_usd": 347.61
    },
    "gross_farm_tvl_usd": 101751.23,
    "tx_all_time": 89331,
    "tx_30d": 3638,
    "tx_7d": 795,
    "tx_success_rate_all_pct": 93.49,
    "unique_wallets_all_time": 1326,
    "unique_wallets_30d": 212,
    "unique_wallets_7d": 101,
    "comp_gas_all_iota": 688.46,
    "comp_gas_30d_iota": 24.73,
    "net_gas_all_iota": 1660.46,
    "net_gas_30d_iota": 78.93,
    "human_vs_bot_30d": {
      "operator_wallets": 1,
      "operator_tx": 122,
      "high_freq_bot_wallets": 5,
      "high_freq_bot_tx": 1720,
      "daily_harvester_wallets": 12,
      "daily_harvester_tx": 648,
      "repeat_human_wallets": 102,
      "repeat_human_tx": 954,
      "single_day_human_wallets": 92,
      "single_day_human_tx": 194
    },
    "subsystem_activity": [
      { "id": "tln_farming_hub", "label": "TLN Farming Hub (8 Pools)", "tx_all": 70264, "tx_30d": 1977, "wallets_all": 981, "wallets_30d": 170 },
      { "id": "viota_lst", "label": "vIOTA Liquid Staking", "tx_all": 14134, "tx_30d": 1431, "wallets_all": 749, "wallets_30d": 62 },
      { "id": "forge_amm", "label": "FORGE AMM (Swaps & LPs)", "tx_all": 2083, "tx_30d": 597, "wallets_all": 91, "wallets_30d": 25 },
      { "id": "tln_token", "label": "TLN Mint & Burn Distribution", "tx_all": 1762, "tx_30d": 90, "wallets_all": 2, "wallets_30d": 1 },
      { "id": "forge_launchpad", "label": "FORGE Memecoin Launchpad", "tx_all": 1435, "tx_30d": 3, "wallets_all": 233, "wallets_30d": 2 },
      { "id": "simple_payment", "label": "TLN Payment Burn Gateway", "tx_all": 823, "tx_30d": 8, "wallets_all": 122, "wallets_30d": 1 },
      { "id": "forge_airdrop", "label": "FORGE Batch Airdrop", "tx_all": 99, "tx_30d": 0, "wallets_all": 20, "wallets_30d": 0 },
      { "id": "nft_marketplace_prelaunch", "label": "NFT Marketplace (Pre-Launch)", "tx_all": 19, "tx_30d": 0, "wallets_all": 2, "wallets_30d": 0 }
    ]
  },
  "swaps_and_amm": {
    "registry_id": "0xe60618bb81643183c6a7aaaf316e489370e45bb055049ee2b548e9098b67071c",
    "upgrade_cap_id": "0x779c160eff792276977e4aa4720e747e4a8377888d6b68da33cfa30029000bde",
    "pool_count": 2,
    "gross_mtm_tvl_usd": 3976.27,
    "net_ex_viota_tvl_usd": 2219.17,
    "gross_mtm_tvl_iota": 172731.10,
    "swaps_all_time": 1885,
    "swaps_30d": 613,
    "volume_all_time_usd": 11894.12,
    "volume_all_time_iota": 310786.0,
    "volume_30d_usd": 2921.95,
    "volume_30d_iota": 113474.74,
    "default_fee_pct": 0.30,
    "lp_fee_share_pct": 100.0,
    "top2_arb_bot_30d_swap_share_pct": 74.1,
    "top2_arb_bot_30d_vol_share_pct": 94.5,
    "hybrid_router_context": {
      "is_onchain_aggregator": false,
      "routing_note": "tokenlabs.network/swap routes client-side across TokenLabs FORGE AMM (2 pools) and Pools Finance (11 pools, incl. 5 vIOTA/TLN pairs).",
      "pools_finance_tokenlabs_pairs_count": 5,
      "pools_finance_tokenlabs_swaps_all": 29676,
      "pools_finance_tokenlabs_swaps_30d": 1065
    },
    "pools": [
      {
        "pool_id": "0x0f849c773e43312458beb60297843196b2b4dd526201c4b4ca4a70ae287de5aa",
        "pair": "vIOTA/USDT0",
        "origin": "curated_amm",
        "launched_utc": "2026-10-04",
        "is_paused": false,
        "fee_pct": 0.30,
        "coin_a_symbol": "vIOTA",
        "reserve_a": 69625.46,
        "coin_b_symbol": "USDT0",
        "reserve_b": 1749.93,
        "tvl_usd": 3507.03,
        "net_ex_viota_tvl_usd": 1749.93,
        "swaps_all": 1812,
        "swaps_30d": 610,
        "volume_all_usd": 10876.56,
        "volume_all_iota": 288228.0,
        "volume_30d_usd": 2899.88,
        "volume_30d_iota": 112516.0,
        "traders_all": 59,
        "traders_30d": 22,
        "lp_providers_all": 44,
        "lp_adds_all": 676,
        "lp_removes_all": 31,
        "amm_fee_apr_pct": 3.02,
        "farm_bonus_apr_pct": 18.97,
        "combined_apr_pct": 21.99,
        "vol_to_tvl_annualized_x": 10.06,
        "iotascan_url": "https://iotascan.com/mainnet/object/0x0f849c773e43312458beb60297843196b2b4dd526201c4b4ca4a70ae287de5aa"
      },
      {
        "pool_id": "0xa3a0159926c79ec37b9338f9ed031343d4b9f0c79361f657a00ffdc36cc13f88",
        "pair": "SLM/IOTA",
        "origin": "forge_graduated",
        "launched_utc": "2026-06-08",
        "is_paused": false,
        "fee_pct": 0.30,
        "coin_a_symbol": "SLM",
        "reserve_a": 895571429.95,
        "coin_b_symbol": "IOTA",
        "reserve_b": 10191.90,
        "tvl_usd": 469.24,
        "net_ex_viota_tvl_usd": 469.24,
        "fdv_usd": 262.0,
        "swaps_all": 73,
        "swaps_30d": 3,
        "volume_all_usd": 1017.56,
        "volume_all_iota": 22558.0,
        "volume_30d_usd": 22.07,
        "volume_30d_iota": 958.74,
        "traders_all": 36,
        "traders_30d": 2,
        "lp_providers_all": 1,
        "lp_locked_at_burn_addr": true,
        "amm_fee_apr_pct": 0.17,
        "farm_bonus_apr_pct": 0.0,
        "combined_apr_pct": 0.17,
        "vol_to_tvl_annualized_x": 0.57,
        "iotascan_url": "https://iotascan.com/mainnet/object/0xa3a0159926c79ec37b9338f9ed031343d4b9f0c79361f657a00ffdc36cc13f88"
      }
    ],
    "daily_activity_series": [
      { "d": "2026-05-18", "amm_swaps": 0, "amm_vol_iota": 0, "curve_swaps": 42, "curve_vol_iota": 12450, "farm_tx": 210, "lst_tx": 34 }
    ]
  },
  "forge_launchpad": {
    "factory_id": "0xac2fa236439e4093e485ff73aa3e87423be6d87b8ddc77c5d07a411b3375a348",
    "package_id": "0x89c445e60dd5f4fd7586c400c8b37c339851efa847634a042ef7b4de376efa22",
    "is_paused": false,
    "trading_fee_pct": 1.0,
    "graduation_fee_pct": 7.0,
    "curve_tiers_iota": [25000, 50000, 100000],
    "tier_launch_counts": { "tier_0_25k": 73, "tier_1_50k": 10, "tier_2_100k": 3 },
    "total_launched_tokens": 86,
    "abandoned_deposit_packets": 18,
    "unique_creators": 59,
    "graduated_count": 1,
    "active_curves_count": 85,
    "curves_gt_1_iota": 57,
    "curves_gt_100_iota": 11,
    "graduation_rate_pct": 1.16,
    "active_curves_tvl_iota": 15100.52,
    "active_curves_tvl_usd": 347.61,
    "swaps_all_time": 1383,
    "swaps_30d": 3,
    "volume_all_time_iota": 196411.93,
    "volume_all_time_usd": 10344.55,
    "buy_volume_all_iota": 118850.0,
    "sell_volume_all_iota": 77561.93,
    "volume_30d_iota": 3362.0,
    "volume_30d_usd": 78.67,
    "unique_traders_all": 230,
    "unique_traders_30d": 2,
    "total_fees_earned_iota": 3714.0143,
    "trading_fees_iota": 1964.1193,
    "graduation_fees_iota": 1749.8950,
    "fees_withdrawn_iota": 3466.3769,
    "fees_unclaimed_iota": 247.6371,
    "creator_self_trade_buy_pct": 19.9,
    "creator_self_trade_sell_pct": 14.9,
    "top4_volume_share_pct": 84.1,
    "may_2026_launches": 74,
    "oct_dec_2026_launches": 0,
    "tokens": [
      {
        "symbol": "SLM",
        "name": "SALIMA",
        "coin_type": "0xe87cda1e9012953a576ccd18a94b1dd14aa3828ee68fd5b972907bc15ba9b8dd::slm::SLM",
        "status": "graduated",
        "tier_target_iota": 25000,
        "iota_reserve": 24998.50,
        "amm_iota_reserve": 10191.90,
        "progress_pct": 100.0,
        "curve_volume_iota": 27875.0,
        "combined_volume_iota": 50433.0,
        "graduated_pool_id": "0xa3a0159926c79ec37b9338f9ed031343d4b9f0c79361f657a00ffdc36cc13f88",
        "graduated_at_utc": "2026-06-08T12:40:00Z"
      },
      {
        "symbol": "TAT",
        "name": "IOTATO",
        "coin_type": "0x3493d6a80b40178d896ff5780f07ed46c940e0b3a64479839ad20cc6a1718af3::tat::TAT",
        "status": "active",
        "tier_target_iota": 25000,
        "iota_reserve": 7080.89,
        "reserve_usd": 163.00,
        "progress_pct": 28.32,
        "share_of_active_tvl_pct": 46.89,
        "curve_volume_iota": 39848.0,
        "curve_volume_usd": 1819.0
      },
      {
        "symbol": "CWIO",
        "name": "CRYPTO WORLD IBERO OFICIAL",
        "coin_type": "0x7972ad6f36b6bad6e4fe128018f47747f9c4ff6b4a9d1d9ec86a75010052b358::cwio::CWIO",
        "status": "active",
        "tier_target_iota": 25000,
        "iota_reserve": 2656.03,
        "reserve_usd": 61.14,
        "progress_pct": 10.62,
        "curve_volume_iota": 30753.0,
        "curve_volume_usd": 1633.0
      },
      {
        "symbol": "TWIN",
        "name": "TWIN (FORGE Memecoin — Unrelated to TWIN.org)",
        "status": "active",
        "tier_target_iota": 25000,
        "iota_reserve": 529.0,
        "progress_pct": 2.12,
        "curve_volume_iota": 66753.0,
        "curve_volume_usd": 3848.0
      }
    ]
  },
  "staking_and_farming": {
    "viota_lst": {
      "pool_id": "0xb435fa61ee8d5473ab36de02c88756f8c74fcc031b4e3a2fe2a6647bb06b2872",
      "metadata_id": "0xb45b32d8d58c6499795036faa92b0561c6df089cdd4fc6ae8a0543981a698bf1",
      "total_staked_iota": 12271523.15,
      "tvl_usd": 282490.46,
      "viota_supply": 11193743.23,
      "exchange_rate_iota_per_viota": 1.096284,
      "lst_market_share_pct": 56.0,
      "reward_fee_pct": 5.0,
      "paused": false,
      "active_validators_count": 3,
      "registered_validator_slots": 15,
      "top1_validator_share_pct": 50.6,
      "validators": [
        { "name": "TokenLabs.Network", "address": "0xe7f6929a0d929a0ef8c590b840cfbfd12326fc00844841ed623c8c7cd2c3a1a2", "staked_iota": 6000000.0, "cap_iota": 6000000.0, "share_pct": 50.6, "is_self_delegated": true },
        { "name": "DLT.GREEN", "address": "0x2762540744dfaeda69885db1f8e85c8c02e471ce41914aea9a85b3e6d63996a5", "staked_iota": 3000000.0, "share_pct": 25.3, "is_self_delegated": false },
        { "name": "Nightly", "address": "0x4f4f6153034184ae65b9e78e7ff2520f2c701e619262e8fb1f42b9107485ba1c", "staked_iota": 2854886.98, "share_pct": 24.1, "is_self_delegated": false }
      ],
      "composability_pct": {
        "virtue_cdp": 31.21,
        "pools_finance_amm": 29.20,
        "tokenlabs_viota_farm": 28.33,
        "idle_wallets": 9.85,
        "forge_amm_and_other": 1.41
      }
    },
    "farming_hub": {
      "global_config_id": "0xad0c222b5bfe63b50f31fee194bab69b636ffb70556053bc42234d8734ef280e",
      "active_pools_count": 8,
      "gross_locked_usd": 101751.23,
      "gross_locked_iota": 4420123.0,
      "pure_tln_staked_amount": 3421744.38,
      "pure_tln_staked_usd": 9052.48,
      "pure_tln_share_of_supply_pct": 62.73,
      "unclaimed_rewards_vault_usd": 517.35,
      "active_stakers_dedup": 676,
      "active_positions": 917,
      "historical_wallets": 970,
      "historical_table_entries": 2456,
      "harvests_all_time": 63014,
      "harvests_30d": 1858,
      "harvested_all_time": { "tln": 1816576.0, "iota": 4276.0, "viota": 4026.0 },
      "pools_expiring_jan_2027": 6,
      "pools": [
        { "pool_id": "0xa0d728ffdd4eb5347c695a511c248f0cb3274421f9ecee367fb694d8e2f08df9", "label": "vIOTA → TLN", "stake_asset": "vIOTA", "reward_asset": "TLN", "lock_days": 0, "tvl_usd": 80057.0, "staked_amount": 3172275.06, "apr_pct": 4.16, "active_stakers": 77, "historical_entries": 484, "end_utc": "2027-01-10", "is_overlap_with_lst": true },
        { "pool_id": "0x366c579c3711835de216217795d86e014acc4c9b6a5b5c02e43e306f34d38962", "label": "Pools stIOTA/vIOTA LP → TLN", "stake_asset": "Pools LP (96.6%)", "reward_asset": "TLN", "lock_days": 0, "tvl_usd": 7149.0, "apr_pct": 5.19, "active_stakers": 11, "historical_entries": 70, "end_utc": "2027-01-31", "is_overlap_with_pools_finance": true },
        { "pool_id": "0x3d1083db677f8b7218577c5e755e6b745d98a72397fa748245c0b94acfd65d86", "label": "TLN (180d Lock) → TLN", "stake_asset": "TLN", "reward_asset": "TLN", "lock_days": 180, "tvl_usd": 7002.0, "staked_amount": 2646561.12, "apr_pct": 23.71, "active_stakers": 520, "historical_entries": 639, "end_utc": "2027-01-10", "is_net_tln_tvl": true },
        { "pool_id": "0x99b74e97ac07aa0bb5bdb5480eda6269c3f581d9a056e0cd35a1955276627c80", "label": "FORGE vIOTA/USDT0 LP → TLN", "stake_asset": "FORGE LP (96.7%)", "reward_asset": "TLN", "lock_days": 0, "tvl_usd": 3393.0, "apr_pct": 18.97, "amm_apr_pct": 3.02, "combined_apr_pct": 21.99, "active_stakers": 29, "historical_entries": 44, "end_utc": "2027-01-17", "is_overlap_with_forge_amm": true },
        { "pool_id": "0x9768c2d4acd9e03b7f355c57a8085364baa132cb890ba385a3b614209d77a664", "label": "Pools vIOTA/TLN LP → TLN", "stake_asset": "Pools LP (98.4%)", "reward_asset": "TLN", "lock_days": 0, "tvl_usd": 2100.0, "apr_pct": 17.11, "active_stakers": 51, "historical_entries": 122, "end_utc": "2027-01-19", "is_overlap_with_pools_finance": true },
        { "pool_id": "0x36da8ff5187f4681983d86b356929795f5f1dbe78f8e01f94bc7571ee3fd5969", "label": "TLN Flex → TLN", "stake_asset": "TLN", "reward_asset": "TLN", "lock_days": 0, "tvl_usd": 833.0, "staked_amount": 314725.80, "apr_pct": 1.61, "active_stakers": 88, "historical_entries": 636, "end_utc": "2029-07-07", "is_net_tln_tvl": true },
        { "pool_id": "0x14d6e2e3e970ad779e807c7ccd43912d0f323f440f8ef8b9d974aaf8ffef3e88", "label": "TLN Flex → IOTA", "stake_asset": "TLN", "reward_asset": "IOTA", "lock_days": 0, "tvl_usd": 657.0, "staked_amount": 248305.79, "apr_pct": 4.15, "active_stakers": 100, "historical_entries": 281, "end_utc": "2027-02-05", "is_net_tln_tvl": true },
        { "pool_id": "0xe304664427b23f7f2e30d18238288502dc5f2529dc523e94736af83d120a674a", "label": "TLN Flex → vIOTA", "stake_asset": "TLN", "reward_asset": "vIOTA", "lock_days": 0, "tvl_usd": 561.0, "staked_amount": 212151.67, "apr_pct": 4.09, "active_stakers": 41, "historical_entries": 180, "end_utc": "2027-01-12", "is_net_tln_tvl": true }
      ]
    }
  },
  "tln_tokenomics_and_utilities": {
    "coin_type": "0xb63c04714082f9edb86b4b8fd07f89f0afebb9e6a96dd1a360a810e17691b674::tln_token::TLN_TOKEN",
    "minted_all_time_tln": 5551975.05,
    "mint_events_all_time": 755414,
    "direct_burned_tln": 92783.95,
    "payment_gateway_burned_tln": 4049.12,
    "payment_gateway_pending_burn_tln": 321.82,
    "payment_gateway_tx_count": 813,
    "payment_gateway_volume_tln": 5463.68,
    "live_supply_tln": 5455141.99,
    "fdv_usd": 14434.0,
    "staked_in_farms_tln": 3421744.38,
    "staked_in_farms_pct": 62.73,
    "forge_airdrop": {
      "package_id": "0x49efa5dae3e67b8cdd5cdfd557bbac5d4043a712e476c9d8f2ef4179ef7b755e",
      "tx_all": 99,
      "airdrops_count": 92,
      "total_recipients": 14810
    },
    "nft_marketplace_prelaunch": {
      "public_enabled": false,
      "fee_bps": 200,
      "package_v1": "0x3279182b382ba71653a2ae08b107704929d5dc9b553dc8dd574406b64855db8e",
      "package_latest": "0x185fac98d160856f7910daeef8026a4181937c239db0721f0a9a34151da0f1ef",
      "marketplace_id": "0x2f5aae79129ec7216627054c3ec26f96732b84f7fd89f5c32decfea561e26c09",
      "test_tx_count": 19
    },
    "not_found_on_mainnet": [
      "Concentrated Liquidity AMM (CLMM)",
      "On-Chain Token Locker / Vesting Contract",
      "On-Chain Governance / DAO Voting Contract",
      "On-Chain Swap Aggregator Router (routing is client-side)"
    ]
  }
}
```

---

## Section 4: Refined Swiss Gallery 2.0 Interactive UI Blueprint (`web/modules/tokenlabs_explorer.js`)

**Public API Contract:**  
Exposes `window.IotaSw2.renderTokenLabsExplorer(container, snapshot, opts)` following the exact IIFE (`(function (global) { 'use strict'; ... })(window);`) zero-build pattern of `virtue_stress_test.js`, `salus_explorer.js`, and `turing_explorer.js`.

**Three Synchronized Mount Surfaces (`opts` controls density cleanly):**
1. **`#defi` Tab (`#sw2-defi-tokenlabs-mount`, full mode `{}`):** Mounted directly beneath `#sw2-defi-virtue-mount` so `#defi` showcases both flagship interactive DeFi modules (Virtue Liquidation Stress-Test + TokenLabs Multi-Product DeFi Explorer) in one coherent Swiss Gallery 2.0 rhythm!
2. **`#project/tokenlabs` (`#sw2-dossier-tokenlabs-mount`, full mode `{ dossier: true }`):** Mounted in Stage 02 of `renderEntityDossier()` right below the 3 open-hairline focus KPIs.
3. **49-Entity Protocol Directory Inline Drawer (`protocol_directory.js`, compact mode `{ inline: true, compact: true }`):** Renders the Verdict Header + 4-Cell KPI Strip + Compact Tabbed View (defaults to compact 5-row top pools/tokens with `"Open full TokenLabs page →"` link to `#project/tokenlabs`).

### 4.1 Visual System & Layout Skeleton (Strict Swiss Gallery 2.0)

- **Paper & Borders:** Pure `#FFFFFF` canvas (`var(--sw2-bg)`), `0px` sharp corners everywhere, **ZERO closed 4-sided boxes**, open `#EAEAEA` hairlines (`var(--sw2-hairline)`) and `#000000` (`var(--sw2-anchor)`) section anchor rules only.
- **Typography:** `IBM Plex Sans` for UI labels & plain-English prose; `IBM Plex Mono` (`font-variant-numeric: tabular-nums`) for every single number, address, fee, APR, and date; `Newsreader` italic (`Georgia` fallback) exclusively for curved editorial ink annotations on SVG charts.
- **Semantic Color Discipline:** Cobalt `#1E40AF` (primary volume/swaps/TVL & active tabs), Emerald `#15803D` (live active/graduated/yield), Ochre `#B45309` (concentration alerts, Jan 2027 farm expiry cliff, bot-share & low-liquidity caution), Muted Slate `#64748B` (secondary baseline & inactive curves).
- **Plain-English First:** Every specialized DeFi term (`Bonding Curve`, `AMM Graduation`, `Liquidity Farming`, `Hybrid Swap Router`, `Liquid Staking`, `Token Burn Gateway`) renders via `Sw2.termHtml(key, label)` dotted-underline rollover triggers bound with `Sw2.bindGlossary(container, snapshot)` — never bare unexplained jargon!

#### Top Band (Always Visible Above Sub-Tabs)
1. **Editorial Header (`.sw2-header`):**
   - Kicker (`.sw2-kicker`): `LIVE ON-CHAIN DEFI SUITE · DIRECT RPC + GRAPHQL`
   - Title (`.sw2-title`): `TokenLabs: Swaps, FORGE Memecoin Market, Farming & vIOTA`
   - Plain-English Verdict (`.sw2-subtitle`): *"IOTA's most-used everyday DeFi app (`212` active wallets in 30 days) — combining `vIOTA` liquid staking, 8 live `$TLN` yield farms, 2 native FORGE swap pools, and an on-chain memecoin launchpad."*
   - Right provenance badge (`.sw2-badge.sw2-badge--verified`): `18 MAINNET PACKAGES · NET TVL`
2. **4-Cell Open-Hairline KPI Anchor Strip (`.sw2-kpi-strip.sw2-kpi-strip--4`):**

| KPI Cell | Live Verified Value | Plain-English Sub-Label (No Double-Counting!) | Tone |
|---|---|---|---|
| **Net Protocol Value Locked** | **`$294.1K`** | `12.78M IOTA eq. · Excludes vIOTA & Pools LP overlaps` | `.sw2-c-cobalt` |
| **30D Active Wallets (`#1` DeFi)** | **`212`** | `3,638 30D TXs · 89,331 all-time · 1,326 wallets` | `.sw2-c-emerald` |
| **Live Yield Farms (8 Pools)** | **`$101.8K`** | `676 active stakers · 62.7% of $TLN supply staked` | `.sw2-c-ink` |
| **FORGE Swaps & Launchpad** | **`$22.2K`** | `$11.9K AMM (1,885 swaps) · $10.3K curves (86 coins, 1 grad)` | `.sw2-c-ochre` |

3. **4-Tab Navigation Bar (`.sw2-tabs`, `role="tablist"`):**
   - Tab 1 (Default): **`Swaps & Pools (2)`**
   - Tab 2: **`Memecoin Launchpad (86)`**
   - Tab 3: **`Staking & Farms (vIOTA + 8)`**
   - Tab 4: **`$TLN Tokenomics & Audit`**

---

### 4.2 Tab 1 — Swaps & FORGE AMM Pools (Plain-English Question: *"How deep are TokenLabs' own swap pools, who is trading, and what does `/swap` actually route through?"*)

1. **Interactive Activity Chart (`.sw2-chart-wrap` + `.sw2-readout-bar`):**
   - **Docked Single-Crosshair Readout Bar** above the SVG (updates on desktop mouseover OR mobile tap/scrub; strictly 1 active crosshair; dispatches `sw2:chart-scrub-start` so glossary popovers auto-close!).
   - **Series Toggle Pills (`.sw2-pills`):** `[ Swaps & Launchpad Vol (IOTA) ]` | `[ Daily Transactions by Product ]` + Timeframe `[ 30D ]` `[ 90D ]` `[ All Time ]`.
   - **SVG Visual Grammar:** Dual-tone stepped bar/area chart (Cobalt `#1E40AF` FORGE AMM swaps/volume + Slate/Ochre `#B45309` FORGE bonding-curve launchpad swaps/volume; optional 4-layer stack when viewing TXs across Farming / LST / AMM / Launchpad).
   - **3 Curved Editorial Ink Annotations (`Newsreader` italic + quadratic Bezier arrows):**
     - `May 18–31`: *"FORGE launch wave — 74 of 86 memecoins created"*
     - `Jun 8`: *"SLM becomes only graduated coin (25K IOTA curve)"*
     - `Oct 4`: *"vIOTA/USDT0 pool + TLN farm spark daily swaps"*
2. **Live FORGE AMM Pools Ranked Table (`.sw2-table-wrap` → `.sw2-table`):**

| Pool Pair | Origin Badge | Reserves (Live RPC) | Pool TVL (MTM) | 30D Swaps / Vol | All-Time Vol (`IOTA` & USD) | Fee & Total APR | Explorer |
|---|---|---|---|---:|---:|---:|---|
| **`vIOTA / USDT0`** | `CURATED AMM` | `69.6K vIOTA` + `$1,750 USDT0` | **`$3,507`** | `610` · `$2,900` | `288.2K IOTA` (`$10.9K`) | `0.30%` · **`22.0%`** *(3.0% fee + 19.0% TLN)* | `iotascan ↗` |
| **`SLM / IOTA`** | `GRADUATED` | `895.6M SLM` + `10.2K IOTA` | **`$469`** | `3` · `$22` | `22.6K IOTA` (`$1.0K`) | `0.30%` · `0.2%` *(LP burned to `0x0`)* | `iotascan ↗` |

3. **Two Honest Open-Hairline Callout Bars (`.sw2-note-bar`):**
   - **Bot-vs.-Human Transparency (`.sw2-note-bar--warn`):** *"Automated arbitrage note: Two arbitrage bots (`0x0d78…` and `0xb9cf…`) executed **74.1% of 30-day swaps** and **94.5% of 30-day volume** in `vIOTA/USDT0` (`10.06×` annualized turnover), keeping the pool tightly aligned with `IOTA` spot prices across `22` active 30D traders (`59` all-time)."*
   - **Hybrid Swap Router Disclosure (`.sw2-note-bar`):** *"How `tokenlabs.network/swap` works: TokenLabs does not run an on-chain aggregator contract. Its website compares prices client-side across **TokenLabs' 2 native FORGE pools** and **11 Pools Finance pools** (including 5 `vIOTA`/`TLN` pools with `29,676` all-time swaps / `1,065` in 30D). Pools Finance liquidity is counted strictly under Pools Finance — zero double-counting."*

---

### 4.3 Tab 2 — FORGE Memecoin Market & Launchpad (Plain-English Question: *"How many memecoins launched on FORGE, how close are they to graduating, and is trading still active?"*)

1. **Compact 4-Cell Launchpad Scorecard (`.sw2-kpi-strip.sw2-kpi-strip--4`):**
   - **Tokens Launched:** **`86`** (`59` unique creators · `18` abandoned drafts excluded)
   - **Graduated to DEX:** **`1`** (`1.16%` rate · **`SLM`** graduated Jun 8 @ `25,000 IOTA`)
   - **Active Curve TVL:** **`15,101 IOTA`** (`$348` across `85` active curves · `11` hold `> 100 IOTA`)
   - **All-Time Volume & Fees:** **`196,412 IOTA`** (`$10,345` · `1,383` swaps · `230` traders · `3,714 IOTA` fees)
2. **Interactive Bonding-Curve Graduation Progress Chart (Horizontal Hairline SVG):**
   - Plots the **Top 6 Tokens by Bonding-Curve Progress / Reserve** against their graduation finish line (`100%` dashed vertical rule at `25,000` / `50,000` / `100,000 IOTA`):
     - **`SLM` (`SALIMA`)** — **`100.0%`** (`24,999 / 25,000 IOTA` → Graduated Emerald bar, `23,249 IOTA` LP locked permanently at `0x0`)
     - **`TAT` (`IOTATO`)** — **`28.3%`** (`7,081 / 25,000 IOTA` · **`46.9%` of all active curve TVL!**)
     - **`CWIO` (`Crypto World Ibero`)** — **`10.6%`** (`2,656 / 25,000 IOTA`)
     - **`DOM`** — **`3.9%`** (`986 / 25,000 IOTA`)
     - **`TWIN` *(memecoin)*** — **`2.1%`** (`529 / 25,000 IOTA` — `#1` all-time curve volume at `66,753 IOTA` / `$3,848`!)
     - **`LRDC` (`100K` tier)** — **`1.3%`** (`1,269 / 100,000 IOTA`)
   - **Curved Editorial Ink Callouts (`Newsreader` italic):**
     - Pointing to `TAT`: *"46.9% of all remaining curve IOTA sits in TAT alone"*
     - Pointing to empty right rail: *"Activity cooled sharply: only 3 swaps (3,362 IOTA) in 30D · 0 new launches Oct–Dec"*
3. **Filterable, Searchable Top Launched Tokens Ledger (`.sw2-toolbar` + `.sw2-table`):**
   - **Filter Pills:** `[ All 86 ]` `[ Graduated (1) ]` `[ Active > 100 IOTA (11) ]` `[ Top Volume ]`
   - **Search Input (`.sw2-search`, strictly `font-size: 16px` on mobile G7!):** `"Filter by ticker, name, or creator..."`
   - **Columns (Mobile collapses Tier & Creator cleanly — zero horizontal overflow!):**
     - `Token` (Ticker + Name + Honest disambiguation pill on `TWIN`: `MEMECOIN · NOT TWIN.ORG`)
     - `Status` (`GRADUATED ✓` emerald / `ACTIVE CURVE` cobalt / `DORMANT <1 IOTA` muted)
     - `Curve Progress` (Inline `.sw2-bar-track` + exact `%` & tier `25K`/`50K`/`100K IOTA`)
     - `Locked Reserve` (`IOTA` primary + USD sub-line)
     - `All-Time Volume` (`IOTA` primary + USD sub-line)
     - `Traders` / `Link` (`iotascan ↗`)
   - **Default Page Size:** Top `10` rows with crisp `"Show all 86 tokens"` toggle button so DOM stays light and scannable.
4. **Honest Market-Quality Footnote (`.sw2-note-bar--warn`):**
   - *"Market-quality check: The top 4 tokens (`TWIN`, `TAT`, `CWIO`, `SLM`) account for **84.1%** of all launchpad volume, and creator wallets executed **19.9% of buy volume** and **14.9% of sell volume**. Protocol fees (`1.0%` trading + `7.0%` graduation = `3,714.01 IOTA` total) are 100% reconciled on-chain (`3,466.38 IOTA` withdrawn + `247.64 IOTA` unclaimed)."*

---

### 4.4 Tab 3 — Liquid Staking (`vIOTA`) & 8-Pool `$TLN` Farming Hub (Plain-English Question: *"Where does every `vIOTA` actually sit, how decentralized are its validators, and what are the real yields & expiry dates across all 8 farms?"*)

Uses an open-hairline **`.sw2-split.sw2-split--45-55`** layout (stacks cleanly to 1 column at `<= 900px`):

- **Left Column (`.sw2-split-col.sw2-split-col--ruled`) — `vIOTA` Liquid Staking Composability & Decentralization:**
  1. **Headline Metrics (`.sw2-kpi-strip.sw2-kpi-strip--2`):**
     - `Total Staked`: **`12.27M IOTA`** (`$282.5K` · `56.0%` of IOTA LST market · `1.0963 IOTA/vIOTA`)
     - `Active DeFi Usage`: **`89.9%`** (`9.85%` idle in `261` wallets · `5.0%` reward fee · MoveBit audited)
  2. **100%-Stacked Composability Ribbon (`.sw2-bar-track--lg`):**
     - `31.2%` Virtue CDP (`#1E40AF`) | `29.2%` Pools Finance DEX (`#15803D`) | `28.3%` TokenLabs `vIOTA` Farm (`#0F766E`) | `1.4%` FORGE AMM & Rewarders (`#B45309`) | `9.9%` User Wallets (`#CBD5E1`).
  3. **3-Validator Concentration Meter (Honest Decentralization Audit):**
     - Compact SVG horizontal bars showing all 3 active validators out of `15` registered slots:
       - **`TokenLabs.Network` (Self-Delegated):** **`6,000,000 IOTA` (`50.6%`)** — Ochre bar pinned flush against vertical dashed `6.0M CAP` line with curved ink note: *"Pinned at 6.00M hard self-cap; 12 of 15 slots hold 0 IOTA"*.
       - **`DLT.GREEN`:** `3,000,000 IOTA` (`25.3%`)
       - **`Nightly`:** `2,854,887 IOTA` (`24.1%`)
     - Cross-link button: `"Compare all 4 IOTA LSTs (vIOTA · stIOTA · IDUNN · BALDUR) →"` (`#defi/lst-staking`).

- **Right Column (`.sw2-split-col`) — All 8 Live `$TLN` Yield-Farming Pools:**
  1. **Farm Summary Strip:** `$101,751` Gross Locked (`$9,052` Net Pure `$TLN` = `62.73%` of supply) · **`676` Active Stakers** (`917` positions · `63,014` all-time harvests) · **`$517` Unclaimed Rewards Vault**.
  2. **Expiry Cliff Callout (`.sw2-note-bar--warn`):** *"Upcoming schedule cliff: **5 of 8 active farms expire between Jan 10 and Jan 19, 2027** (`vIOTA → TLN`, `TLN 180d-Lock`, `TLN → vIOTA`, `FORGE vIOTA/USDT0 LP`, and `Pools vIOTA/TLN LP`) unless TokenLabs tops up and extends reward schedules on-chain."*
  3. **8-Pool Ranked Table (`.sw2-table`):**
     - Columns: `Farm Pool`, `TVL (USD)`, `Bonus APR`, `Active Stakers`, `Ends (UTC)`.
     - Highlights double-counted overlap cleanly with subtle mono tags (`LST overlap`, `Pools LP`, `FORGE LP`, `Net TLN TVL`) so readers immediately understand why `$101.8K` gross farms add exactly `$9.1K` to net protocol TVL!
     - Highlights `TLN (180d Lock) → TLN` (**`23.71%` APR**, **`520` active stakers** — TokenLabs' largest single retail cohort!) and `FORGE vIOTA/USDT0 LP → TLN` (**`21.99%` combined APR**).

---

### 4.5 Tab 4 — `$TLN` Tokenomics, Utilities & Honest Scope Audit (Plain-English Question: *"How is `$TLN` minted and burned, what else is live on Mainnet, and what is NOT live yet?"*)

1. **Exact `$TLN` Supply Reconciliation Ledger (`.sw2-kpi-strip.sw2-kpi-strip--4`):**
   - `Total Minted`: **`5,551,975 TLN`** (`755,414` automatic reward mints, `00–02 UTC` daily)
   - `Total Burned`: **`96,833 TLN`** (`1.74%` of minted: `92,784` direct + `4,049` `simple_payment` 80% burn)
   - `Live Supply / FDV`: **`5,455,142 TLN`** (`$14,434` FDV @ `$0.002646` / `0.1149 IOTA`)
   - `Locked in Farms`: **`3,421,744 TLN`** (**`62.73%`** of live supply staked across 4 `$TLN` pools)
2. **Secondary On-Chain Utilities & Provenance Table (`.sw2-table`):**
   - **FORGE Batch Airdrop (`0x49efa5da...`):** `LIVE UTILITY` · `92` airdrops reaching `14,810` wallets (`99` TXs, `0` in 30D).
   - **`simple_payment` Burn Gateway (`0xaa560ead...`):** `LIVE UTILITY` · `813` payments (`5,464 TLN` processed, `80%` burned = `4,049 TLN`, `322 TLN` queued).
   - **NFT Marketplace (`0x3279182b... → 0x185fac98...`):** `PRE-LAUNCH · HIDDEN` · `publicEnabled: false`, `2.0%` fee (`19` Sep 3 test TXs; zero public sales).
   - **Audit Scope Separation:** MoveBit (`Feb 2, 2026`, covers `vIOTA` Move LST) vs. AuditOne & SolidProof (`2024`, legacy EVM only; no public Move audit PDF linked for FORGE/Farms).
3. **Explicit `[NOT FOUND ON MAINNET]` Guardrail Box (`.sw2-note-bar--privacy`):**
   - *"Verified absent on IOTA Mainnet (legacy `docs.tokenlabs.network` describes 2024 EVM tooling): **No** concentrated-liquidity (CLMM) DEX, **no** on-chain token locker or vesting contract, **no** on-chain DAO/governance contract, and **no** on-chain swap aggregator router. Private arbitrage contract `0xf603fd31...::bank` (deployed by contractor `0x6f5dab30...`) is cryptographically proven non-TokenLabs and excluded."*

---

## Section 5: Plain-English Glossary Additions (`web/modules/glossary_surface.js`)

Register these **5 concise plain-English definitions** (18–26 words each, strictly whole `IOTA` units) in `window.IotaSw2.Glossary` so every technical term inside `tokenlabs_explorer.js` gets desktop rollover cards and mobile thumb-zone bottom sheets automatically:

| Glossary Key | Plain-English Title | Definition (18–26 Words) |
|---|---|---|
| `bonding_curve` | `Bonding Curve Launch` | `An automatic pricing formula where a new token's price rises step-by-step in IOTA as people buy, without needing upfront liquidity from a founder.` |
| `amm_graduation` | `Automatic Pool Graduation` | `When a launchpad token collects its target IOTA (such as 25,000 IOTA), the contract automatically moves its liquidity into a permanent open swap pool.` |
| `lp_farming` | `Liquidity & Token Farming` | `Staking tokens or swap-pool receipts in a reward contract to earn extra incentive tokens like TLN on top of normal trading fees or staking yield.` |
| `swap_aggregator` | `Client-Side Swap Router` | `A website interface that compares prices across separate exchanges—such as FORGE AMM and Pools Finance—and lets your wallet execute the best single trade.` |
| `tln_burn_gateway` | `Token Burn Gateway` | `A payment contract that permanently destroys 80% of every TLN service fee paid on TokenLabs, reducing total circulating TLN supply on-chain.` |

---

## Section 6: Strict Mobile Gate G2 & G7 + Static QA Checklist (For Phase 7B Verification)

Every implementing and auditing agent (`@vusd-lst-forensics`, `@markets-defi-forensics`, `@ux-flow-designer`, `@site-auditor`) MUST pass all 8 gates before Phase 7B sign-off:

1. **Zero Hardcoded Fallback Lies:** Every KPI, pool row, curve bar, and farm APR reads strictly from `snapshot.tokenlabs_live` (with clean `.sw2-empty` partial-data fallback if absent — never fabricated placeholder numbers).
2. **Strict `IOTA` Unit Invariant:** Automated grep across `tokenlabs_live.py`, `tokenlabs_explorer.js`, `protocol_directory.js`, `app.js`, and `i18n.js` returns **`0` matches** for forbidden prefixed IOTA units.
3. **Mobile Gate G2 (SVG Legibility at `360px` & `390px`):** Both SVG charts (Daily Activity Chart + Bonding-Curve Progress Chart + Validator Concentration Chart) switch dynamically to a compact mobile `viewBox` (`W = 336`, `isMobile = window.innerWidth <= 640`) with `<text font-size="11.2">`–`11.5` so **rendered on-screen SVG text is `>= 10.0px`** at `360px` and `390px` viewports, with zero overlapping curved annotations!
4. **Mobile Gate G7 (Inputs, Micro-Typography & Touch Targets at `360px`/`390px`):**
   - Launchpad token search input uses `.sw2-search` (`font-size: 16px !important` at `<= 640px`, preventing iOS Safari auto-zoom).
   - Every badge, kicker, table header, pill, and axis label renders at **`>= 10.5px`**.
   - All sub-tabs, filter pills, and clickable rows meet `>= 36px` tap height; zero horizontal page overflow (`document.documentElement.scrollWidth <= window.innerWidth`).
   - All hover effects strictly wrapped inside `@media (hover: hover) and (pointer: fine)` (zero sticky touch hover!).
5. **Single-Crosshair & Glossary Mutual Exclusion:** Touching/scrubbing any SVG chart displays strictly 1 active crosshair, updates `.sw2-readout-bar`, and dispatches `CustomEvent('sw2:chart-scrub-start')` so any open glossary sheet closes cleanly.
6. **Zero-Build `file:///` Compatibility:** Classic `<script src="./modules/tokenlabs_explorer.js">` IIFE (no ES modules, no `fetch()` required when `window.__IOTA_SNAPSHOT__` is loaded via `snapshot.js`).
7. **Anti-Double-Counting TVL Parity:** Verify `tokenlabs_live.summary.net_unduplicated_tvl_usd` (`$294,109.72`) equals `viota_lst + pure_tln_staking + forge_amm_ex_viota + forge_curves` to within `$0.02`, and verify `#defi` TVL waterfall does NOT double-count `vIOTA` or Pools Finance LP tokens.
8. **Inline Drawer & Dossier Parity:** Clicking TokenLabs in the 49-Entity Protocol Directory opens `renderTokenLabsExplorer(..., { inline: true, compact: true })`, clicking `"Open full page / permalink →"` opens `#project/tokenlabs` with the full 4-tab explorer, AND visiting `#defi` renders the full 4-tab explorer in `#sw2-defi-tokenlabs-mount` directly below Virtue Money!
