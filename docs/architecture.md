# IOTA Analyzer — Technical Architecture Specification

**Status:** Stage 1 Foundation (Live Verified)  
**Primary Language:** English (scientific, fact-verified editorial tone)  
**Target Network:** IOTA Rebased Mainnet (`iota-mainnet`)

---

## 1. Core Architectural Invariants

1. **Strict Native Unit Rule (`IOTA` Only):** Every native token quantity across documentation, YAML registries, code comments, JSON schemas, SQL views, and UI displays MUST strictly be expressed in whole **`IOTA`**. On-chain raw integers are denominated in 10^-9 base units and are converted immediately upon ingest (`raw_int / 1e9`) into `*_iota` fields. Sub-unit aliases and metric-prefixed multiples (10^-9, 10^3, 10^6) are prohibited everywhere.
2. **Evidence-First Attribution:** No synthetic TVL, no inferred tenant shares on shared rails, and no unverified CEX wallet guesses. Unknowns, shared-rail overlaps, and partial coverage ratios are surfaced explicitly alongside verified metrics.
3. **Zero TenderBlick VPS Risk:** IOTA Analyzer is completely isolated from the Contabo TenderBlick production VPS. Stage 1 runs 100% serverless at **€0/month**; Stage 2 scales onto an isolated **Hetzner CAX21 (~€8/month)** host if and when full checkpoint streaming is required.

---

## 2. Scope & PULSE Parity Matrix

IOTA Analyzer achieves analytical parity on core network, staking, DeFi, market, and exchange-flow dimensions while stripping non-analytical hype modules and adding five **Beyond-PULSE scientific verification modules**.

| Domain | Scope | IOTA Analyzer Module | Beyond-PULSE Scientific Upgrade |
| :--- | :---: | :--- | :--- |
| **Network & Monetary Reality** | **IN** | Epoch stats, Supply, Burn vs. Issuance, Storage Fund | **Deflation Reality Check:** live Burn/Issuance ratio (~0.30%), exact annualized net inflation (~5.5%), and Fisher-adjusted **Real Staking Yield** (Nominal APY minus inflation dilution). |
| **Transaction Quality** | **IN** | Raw TX throughput & TPS | **2-Tier + 3-Source Signal-vs.-Noise & Economic Attribution:** separates zero-fee Protocol Noise (Consensus/System) from 100% value-bearing Fee-Paying PTBs attributed transparently across HFT Perps & Oracles, DeFi/Bridge/Native, and Real-World & Enterprise (dual-scale chart), plus Gas-Sponsored TX separation. |
| **Real-World & Package Attribution** | **IN** | Ecosystem app tracker | **Upgrade-Safe Move Attribution:** resolves full `packageVersions` lineages, deployer-level batch publishers (`salus-platform`), shared enterprise rails (`IncucaiID`), and explicit pre-mainnet watchlists (`Orobo`, `Siemens SIRIUS DPP`). |
| **Staking & Decentralization** | **IN** | 60 active validators, stake share, APY | Dual **Nakamoto Coefficient** (by voting power AND by raw delegated stake at the 33.33% BFT liveness/halt threshold) plus stake-weighted APY. |
| **DeFi, Bridges & Stablecoins** | **IN** | DeFiLlama protocol TVL | **Direct-RPC TVL Gap Audit:** reads unindexed `REAL Markets` USDT0 vaults (~$1.47M, ~82% TVL gap on DefiLlama) and direct on-chain `USDT0` (via LayerZero OFT object) & `VUSD` supplies. |
| **Market & Derivatives** | **IN** | Spot price, 24h volume | Multi-venue spot + perpetuals Open Interest & funding rates across **Binance, Bybit, OKX, and Bitfinex**. |
| **Exchange Flows** | **IN** | CEX reserves & netflows | **Honest Coverage Accounting:** DefiLlama-verified KuCoin & Gate.io addresses, explicit validator exclusion (Binance validator `0x6dc06b...`), hot↔cold exclusion, gas-sponsor sweep detection, and disclosed tracked-supply coverage ratio. |
| **PUNKS Universe (NFTs)** | **OUT** | Excluded | Non-analytical collectible tracking omitted to preserve signal clarity. |
| **News Ticker & Token-Gating** | **OUT** | Excluded | Open, public scientific dashboard; no paywalls or promotional news feeds. |
| **Name Drops Sniping Bots** | **OUT** | Excluded | `.iota` naming tracked only as an organic Tier-3 protocol (`iota-names`). |
| **Commit Watch (GitHub)** | **OUT** | Excluded | Commit volume is noisy and gameable; focus stays on verifiable on-chain execution. |

---

## 3. Data Sources & Verified Live Limits

Every upstream source was live-probed against IOTA Mainnet on **2026-12-11 (Epoch 585)** to establish hard operational limits:

| Source | Endpoint | What We Read | Verified Operational Limit / Quirk |
| :--- | :--- | :--- | :--- |
| **IOTA Mainnet JSON-RPC** | `https://api.mainnet.iota.cafe` | `iotax_getLatestIotaSystemState`, `iotax_getValidatorsApy`, `iotax_getTotalSupply`, `iotax_getCirculatingSupply`, `iotax_getBalance`, `iota_getObject` | `iotax_getTotalSupply` works for `IOTA` and `VUSD`, but **fails for `USDT0`** because USDT0 wraps `TreasuryCap` inside its LayerZero OFT shared object (`0x7fdb961e...`). Our fetcher reads the OFT object directly via `iota_getObject`. |
| **IOTA Mainnet GraphQL** | `https://graphql.mainnet.iota.cafe` | Historical `epoch(id: N)` monetary records, recent `transactionBlocks`, Move `packageVersions`, shared Move objects | **Asymmetric retention:** `epoch(id: 1)` back to genesis (`2025-05-06`) is retained indefinitely, whereas `transactionBlocks` undergo a **~29-day rolling pruning window** (oldest live TX at probe: Epoch 556, `2026-11-12`). Max page size = 50 nodes per request. |
| **DefiLlama Public API** | `https://api.llama.fi/v2/chains`, `/protocols` | Reported IOTA chain TVL & protocol breakdown (Pools Finance, Virtue, Swirl, TokenLabs) | Reports `~$329k` chain TVL (excluding liquid staking) and **omits `REAL Markets`**, missing **~82%** of real on-chain TVL (`~$1.47M` USDT0 locked in `0xce941d91...` + `0x2e4f0f46...`). Also serves as auditable proof-of-reserves source for KuCoin & Gate.io wallets. |
| **Sentio SQL API** *(Optional Free Tier)* | `https://app.sentio.xyz/api/v1/analytics/...` | Historical `>29-day` transaction rollups, Move package call counts, CEX flows, and deployer activity over Sentio's built-in `iota.*` ClickHouse tables (`iota.transactions`, `iota.move_calls`, `iota.balance_changes`, `iota.object_changes`) | Free tier includes **200M Sentio Units (SU)/month**; a full 30-day rollup consumes only **~48k SU (~0.024% of free tier)**—sufficient for daily/hourly >29d rollups without running a custom archive node. Activated automatically when `SENTIO_API_KEY` is configured (env or local `.env`); skipped cleanly when unset. |
| **IOTA Trade Scanner API** | `https://iota-trade-scanner.net/api/v1/ecosystem/teams` | Curated metadata for 44 IOTA Rebased ecosystem teams (descriptions, links, deployer hints) | Used strictly as metadata enrichment alongside our Git-versioned, on-chain-verified `registry/entities.yaml`. |
| **CEX Public Market APIs** | Binance (`api`/`fapi`), OKX (`v5`), Bybit (`v5`), Bitfinex (`v2`) | Spot price/24h volume, perpetuals Open Interest, funding rates, mark/index basis | Bybit currently lists `IOTAUSDT` linear perpetuals only (no spot pair); Bitfinex uses `tIOTUSD` (spot) and `tIOTF0:USTF0` (perp derivatives status array). |

---

## 4. Monetary Reality & Deflation Reality Check Formulae

IOTA Rebased burns computation gas fees while minting epoch staking rewards (~767,000 IOTA/epoch). Live GraphQL epoch verification confirms exact raw-unit identity across completed epochs:

```text
burn_iota                = totalGasFees / 1e9
rewards_iota             = totalStakeRewards / 1e9
net_issuance_iota        = rewards_iota - burn_iota
                         == (epoch[n+1].iotaTotalSupply - epoch[n].iotaTotalSupply) / 1e9
burn_to_issuance_pct     = (burn_iota / rewards_iota) * 100
```

Annualized inflation and real staking yield over the trailing 7 completed epochs (`N = 7`, exact measured epoch duration in seconds):

```text
epochs_per_year              = (365 * 86400) / avg_epoch_duration_sec
net_annualized_inflation_pct = (avg_net_issuance_iota * epochs_per_year / total_supply_iota) * 100
nominal_staking_apy_pct      = sum(validator_apy_i * validator_stake_i) / sum(validator_stake_i) * 100
real_staking_yield_pct       = (((1 + nominal_apy) / (1 + net_annualized_inflation)) - 1) * 100
```

For **Decentralization**, we compute two Nakamoto Coefficients using the standard Byzantine Fault Tolerance (BFT) liveness/halt threshold (**> 33.33%** cumulative control, minimum validators `k` whose sum strictly exceeds one-third of the total):
- `nakamoto_voting_power`: sorted by on-chain `votingPower` (basis points out of 10,000, which enforces per-validator governance caps).
- `nakamoto_stake`: sorted by raw `stakingPoolIotaBalance` (exposes capital concentration even when voting power is capped).

---

## 5. Signal-vs.-Noise Taxonomy & Move Package Attribution

Raw IOTA TPS conflates zero-fee validator consensus housekeeping with fee-paying economic activity. IOTA Analyzer enforces a strict scientific boundary:

> **Fee-Paying Attribution Principle:** *Only zero-fee Consensus / System transactions (`ConsensusCommitPrologue`, `RandomnessStateUpdate`) are Protocol Noise.* Every Programmable Transaction Block (PTB) that pays gas fees carries real economic value and directly drives IOTA's fee burn. High-frequency perpetuals (`REAL Markets`) and low-latency oracles (`Pyth Lazer`) are **never** discarded as "noise" or labeled "bot-heavy"—they are attributed transparently as legitimate fee-paying economic activity (`[ HFT · FEE-PAYING ]`).

Every transaction passes through a deterministic **2-Tier + 3-Source** classifier anchored to [`registry/entities.yaml`](../registry/entities.yaml):

1. **Protocol Noise (0 Fee — ~62% of raw TX):** `ConsensusCommitPrologue`, `RandomnessStateUpdate`, epoch transitions, and core `0x1`/`0x2`/`0x3` framework maintenance.
2. **Fee-Paying Economic Activity (100% Value-Bearing PTBs), attributed transparently by source:**
   - **HFT Perps & Oracles (`hft_perps`):** `REAL Markets` (primary & secondary perpetuals orderbooks) and `Pyth Lazer` / `Pyth Core` — legitimate fee-paying volume and primary gas-burn driver, tagged neutrally as `[ HFT · FEE-PAYING ]`.
   - **Real-World & Enterprise (`organic_real_world`):** `IOTA Notarization`, `IOTA Identity`, `IncucaiID`, `TuringCerts`, `TWIN`, `TLIP`, `ObjectID`, `Salus`, `Seedlot`, `Bolt.Earth`, plus pre-mainnet/ecosystem watchlists (`Orobo`, `Siemens`, `GLEIF`, `Jumbo Block`).
   - **DeFi, Bridge & Native (`organic_defi`):** `Pools Finance`, `Virtue`, `Swirl`, `TokenLabs`, `LayerZero USDT0`, `IOTA Names`, native staking and `IOTA` transfers.

```mermaid
flowchart LR
    Raw["Raw Mainnet TXs"] --> FeeCheck{"Zero-Fee System / Consensus?"}
    FeeCheck -- Yes --> Noise["Protocol Noise (0 Fee)<br/>ConsensusCommitPrologue &amp; RandomnessStateUpdate"]
    FeeCheck -- No --> Econ["Fee-Paying Economic Activity<br/>(100% Value-Bearing PTBs)"]
    Econ --> HFT["HFT Perps &amp; Oracles<br/>REAL Markets · Pyth Lazer<br/>[ HFT · FEE-PAYING ]"]
    Econ --> RW["Real-World &amp; Enterprise<br/>Notarization · Identity · TWIN · TLIP · Salus<br/>(Dedicated Secondary Scale)"]
    Econ --> DeFi["DeFi, Bridge &amp; Native<br/>Pools · Virtue · Swirl · USDT0 · Native"]
```

### Dual-Scale Visualization Justification
Because fee-paying HFT perpetuals and oracle updates execute at orders-of-magnitude higher frequency than Real-World & Enterprise notarizations or credential issuances, plotting both on a single linear Y-axis visually compresses enterprise adoption trends into a flat line. Instead of filtering out fee-paying HFT volume, IOTA Analyzer renders a **Dual-Scale Tufte Precision Chart** (locked in [`docs/design-decisions.md`](./design-decisions.md)): total Fee-Paying Economic Activity (and its source breakdown) is shown on the primary scale, while Real-World & Enterprise activity is plotted on a dedicated secondary/zoomed scale so both dynamics remain transparent and legible.

### Gas-Sponsored Transaction Tracking
Move natively separates `sender` from `gasInput.gasSponsor`. Crucially, live mainnet probing revealed that **`REAL Markets`' primary sequencer itself uses a dedicated gas-sponsor wallet**, meaning naive chain-wide sponsored-TX percentages reflect HFT gas pools rather than enterprise UX onboarding. IOTA Analyzer therefore reports **two** sponsored metrics:
1. `gas_sponsored_all_ptb_pct`: share of all sampled PTBs where `gasSponsor != sender`.
2. `gas_sponsored_organic_ptb_pct`: share of **non-HFT organic PTBs (Tiers 3 + 4)** where `gasSponsor != sender` (true user/enterprise fee abstraction signal).

### Upgrade-Safe Move Package Attribution
Move packages on IOTA Rebased change their on-chain address on every upgrade, while some enterprise builders redeploy standalone packages per batch. Our registry enforces four explicit tracking modes:

1. **`by_package_lineage`:** Maps every version returned by GraphQL `packageVersions` (plus companion packages and standalone redeployments) to one canonical entity ID. Examples: `wot-id` (19 versions + standalone), `swirl-v2` (9 versions), `twin-immutable-proof` (genesis + 9-version lineage), `pools-finance` (4 versions), `real-markets-primary` (3 exchange versions + 3 companion oracle/math/funding packages).
2. **`by_deployer`:** Required for **`salus-platform`** (`0x4876d3fca2cb...`), which publishes a brand-new Move package per commodity tokenization batch. In Stage 1 (Sentio SQL) and Stage 2 (DuckDB), every `Publish` transaction originating from a `by_deployer` address automatically expands the entity's package set.
3. **`shared_rail_dependency` (`status: shared_rail_live` / `shared_rail_ecosystem`):** Enterprise integrations such as **`IncucaiID`** (Argentina healthcare — INCUCAI + Extrimian + ARSAT) and **`GLEIF vLEI`** execute over shared official Move rails (`iota-notarization`, `iota-identity`, `iota-hierarchies`). Because multiple tenants share those packages, IOTA Analyzer attributes activity to the verified shared rail and explicitly notes dependent enterprise deployments without inventing tenant percentages.
4. **`watchlist` (`status: watchlist_pre_mainnet` / `watchlist_pilot`):** High-interest real-world programs (`Orobo` EU DPP, `Siemens AAS / SIRIUS DPP`, `Jumbo Block`) are tracked transparently in the registry with zero fabricated TX counts until verifiable mainnet packages are published.

---

## 6. Honest Exchange Inflow / Outflow / Netflow Accounting

Exchange flow metrics on emerging L1s are frequently distorted by mislabeled staking pools, internal hot↔cold reshuffles, and unverified address guesses. [`registry/cex_wallets.yaml`](../registry/cex_wallets.yaml) enforces four strict accounting safeguards:

1. **Publicly Evidenced Custody Only:** Live tracking begins with the 4 addresses publicly anchored in DefiLlama's Proof-of-Reserves adapters (**KuCoin #1–#3**, **Gate.io #1**). Venues lacking public Move custody proofs (**Binance, OKX, Bitfinex, Upbit, MEXC, Bybit**) are marked `seed_pending` until verified via controlled deposit/withdrawal clustering.
2. **Validator Pool Exclusion:** Exchange-operated validator addresses—specifically Binance's active validator **`0x6dc06b49261ceac6420a7132dcc13fb95e33d9e163fb6132187b740886b16691`** (~131.5M delegated IOTA)—are explicitly excluded so third-party delegated stake is never mistaken for liquid exchange inventory.
3. **Internal Hot↔Cold Exclusion & Gas-Sponsor Sweep Heuristic:** When aggregating flows (via Sentio SQL in Stage 1 or DuckDB in Stage 2):
   - Any transfer where both the net debited address and net credited address belong to the same exchange cluster is classified as `internal_rebalance` and excluded from inflows/outflows.
   - Because Move exchanges sweep single-use customer deposit addresses by paying gas from a shared exchange hot/sponsor wallet (`gasSponsor ∈ exchange_cluster` while `sender ∉ exchange_cluster`), inflows where `gasSponsor` is an exchange address are labeled `deposit_sweep` rather than conflated with fresh external transfers—preventing double-counting when deposit addresses are later discovered.
4. **Mandatory Coverage Ratio Disclosure:** Every snapshot and UI chart explicitly prints:
   - `tracked_cex_liquid_iota` (~59.9M IOTA at initial verification),
   - `tracked_coverage_of_circulating_pct` (~1.25% of circulating supply), and
   - the count of `verified_live` vs. `seed_pending` exchanges (`2 verified / 6 pending`).

---

## 7. Hosting Blueprint — Stage 1 (€0/mo) vs. Stage 2 (~€8/mo)

**Hard Operational Boundary:** Zero code, timers, files, containers, or databases touch the user's Contabo TenderBlick VPS.

```mermaid
flowchart TD
    subgraph S1["Stage 1 — €0/month Serverless (Active)"]
        GHA["GitHub Actions / CF Workers Cron (15–60 min)"] --> Fetch["pipeline/fetch_snapshot.py"]
        Fetch --> RPC["mainnet.iota.cafe (JSON-RPC + GraphQL)"]
        Fetch --> Ext["DefiLlama + CEX APIs + Trade Scanner"]
        Fetch -. "Optional (>29d SQL)" .-> Sentio["Sentio Free Tier (200M SU/mo)"]
        Fetch --> R2["Cloudflare R2 (JSON Snapshots + Rolling History)"]
        R2 --> Pages["Cloudflare Pages (Static Swiss-Editorial UI)"]
    end

    subgraph S2["Stage 2 — ~€8/month Isolated Hybrid (Upgrade Path)"]
        Hetzner["Isolated Hetzner CAX21 (ARM64, 4 vCPU, 8 GB RAM)"]
        Hetzner --> Rust["Rust iota-data-ingestion-core Worker"]
        Rust --> Duck["Local DuckDB (Parquet Daily Rollups)"]
        Duck --> R2
    end
```

### Stage 1: €0/month Serverless (Current Implementation)
- **Compute:** GitHub Actions scheduled workflow (or Cloudflare Workers Cron Trigger) runs `pipeline/fetch_snapshot.py` every 15–60 minutes.
- **Storage:** Cloudflare R2 free tier (10 GB storage, zero egress fees) stores `latest/snapshot.json` plus append-only daily epoch/metric history JSONs—permanently preserving data beyond GraphQL's 29-day TX pruning window.
- **Historical >29d Queries:** Optional [`pipeline/sentio_queries.sql`](../pipeline/sentio_queries.sql) executed against Sentio's free tier (`200M SU/month`) when `SENTIO_API_KEY` is provided in GitHub/Cloudflare secrets.
- **Frontend Delivery:** Static build hosted on Cloudflare Pages (unlimited bandwidth, zero server maintenance).

### Stage 2: ~€8/month Isolated Hybrid Upgrade Path (Future Trigger)
- **Trigger Conditions:** Activate only if we need (a) 100% continuous checkpoint-level CEX deposit/withdrawal clustering across all 24h flows, (b) real-time deployer auto-discovery (`salus-platform` batches) without Sentio quota dependence, or (c) sub-minute multi-year custom Move event queries.
- **Infrastructure:** Dedicated **Hetzner CAX21** (ARM64 Ampere, 4 vCPU, 8 GB RAM, 80 GB NVMe, ~€8/mo, completely independent account/network from TenderBlick).
- **Ingestion & Storage:** Lightweight Rust worker built on `iota-data-ingestion-core` streams official IOTA mainnet checkpoints directly into **DuckDB** (embedded analytical columnar database), writing compact Parquet & JSON rollups to Cloudflare R2. Because the frontend only reads from R2, Cloudflare Pages remains 100% online and fast even during indexer upgrades or restarts.

---

## 8. Design System Anchor

- **Locked Specification:** All Phase-1 visual, typographic, layout, and analytical framing decisions are frozen in [`docs/design-decisions.md`](./design-decisions.md) (`iota-analyzer-phase1-v1`, 6/6 rounds locked).
- **Visual Direction:** Zesch Digital **"Pure Swiss Paper + 2px Cobalt"** (`#FFFFFF` canvas, `#000000` ink, `#E2E2E2` `1px` hairlines, `0px` corner radius, `2px` Cobalt `#1E40AF` accent, `IBM Plex Sans 300/400` + `IBM Plex Mono` + `Courier Prime`) — disciplined grid alignment, tabular numerals, and zero speculative crypto-neon aesthetics.
- **Locked Core Modules:** Calm Dual-Rail Telemetry header (R01-A), 5-Col Micro-Spark Monetary Ledger with Net Issuance Equation (R02-C), Dual-Scale Tufte Signal-vs.-Noise & Economic Attribution chart (R03-B), Compact Spark/Sponsor Real-World Matrix with neutral `[ HFT · FEE-PAYING ]` badges (R04-C), and the Hybrid C+B Exchange Flow module combining a 14-day Netflow Stem Plot with a Unified Mirror-Flow Balance Table (R05-C+B).
- **Language & Units:** English UI copy throughout; strict `IOTA` unit discipline on every axis, KPI tile, tooltip, and CSV/JSON export.
