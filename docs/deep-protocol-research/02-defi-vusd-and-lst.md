# Deep Forensic Research Dossier 02: DeFi Stablecoin (`Virtue / VUSD`), Liquid Staking (`Swirl`, `Idunn`, `TokenLabs`), BTC Bridge (`Echo iBTC`), and Cross-Chain Claim (`IOTA Foundation Gate`)

**Author:** `@vusd-lst-forensics`  
**Audit Date (UTC):** `2026-12-29` (Live Mainnet Epoch `602`; complete-UTC-day baseline `2026-12-28`, with live RPC reads through `2026-12-29T13:59Z`)  
**Scope:** Exhaustive Move-ABI, live IOTA Mainnet JSON-RPC (`api.mainnet.iota.cafe`), GraphQL (`graphql.mainnet.iota.cafe`), Sentio ClickHouse SQL (`iota.*`), and web/docs/API forensics across all **6 assigned protocols** (`virtue-money`, `swirl-v2`, `idunn-staking`, `tokenlabs`, `echo-ibtc`, `iota-foundation-gate`).  
**Hard Invariants Applied:**
- **Unit Invariant:** 100% of native token amounts are expressed strictly in whole **`IOTA`** (`1 IOTA = 1,000,000,000` raw base units).
- **Phase-1 Visual System Alignment:** Every interactive chart blueprint uses plain, accessible English tailored for **Refined Swiss Gallery 2.0** (`#FFFFFF` gallery paper, `0px` crisp hairline dividers, zero boxed cards, Sans labels + tabular Mono numbers), **hand-drawn / curved editorial ink annotations**, **Interactive Ranked Ledgers**, **Dotted-Underline Rollovers (Desktop) / Thumb-Zone Bottom Sheets (Mobile)**, and the **Mobile 4-Lens Segmented Switcher**.
- **Strict Data Provenance Tagging:** Every metric and chart is explicitly tagged with `[ALREADY IN SNAPSHOT]`, `[LIVE RPC/GRAPHQL VERIFIED]`, `[LIVE SENTIO SQL VERIFIED]`, `[WEB/API ENRICHABLE]`, or `[UNOBSERVABLE]`, backed by exact verified query specs and live extracted numbers.

---

## Executive Synthesis: Top Cross-Protocol Forensic Breakthroughs

Before diving protocol-by-protocol, six high-impact findings cut across all 6 protocols and immediately elevate IOTA Analyzer from basic TVL cards into an institutional-grade forensic intelligence platform:

1. **Virtue (`VUSD`) Live Risk Map Solved Down to Every Single Vault (`59` CDPs & `196` Earn Positions Decoded Live):**
   - Total live active vault debt is **`$56,148.38`** stored (**`$56,376.80`** including `$228.42` uncapitalized accrued interest), backed by **`$110,874.31`** collateral (`196.7%` live aggregate collateral ratio).
   - **Two whale wallets control `83.1%` (`$46,637`) of all active debt**, and **Whale #2 (`0x48c11eccf9...`, `$21,645` live debt in `vIOTA`) sits at `124.0%` CR — triggering a `$21.6k` liquidation cliff on just an `-11.3%` IOTA price drop to `$0.02046`!** Worse: this exact wallet was ALREADY liquidated for `$58,493` (`2,234,035 stIOTA`) on `2026-12-05` and immediately re-levered in `vIOTA`.
   - **All 3 `iBTC` vaults (`$740.32` live debt) are ALREADY underwater (`77.6%`, `103.1%`, `103.5%` CR)** — unliquidated zombie bad debt because Echo's `iBTC` bridge has been permanently frozen since `2026-05-21`.
   - **Earn (Stability Pool) Buffer Coverage & Hidden Concentration Fragility:** The live Stability Pool holds **`327,135.89 VUSD` face value** (`$190,682` mark-to-market at `$0.5827`), covering **580.3% (5.80×)** of all active CDP debt (`100%` covered even in a `-99%` IOTA crash!). **HOWEVER, a single whale wallet (`0x014366e0607b...`) holds `65.22%` (`213,365.77 VUSD`) of the entire Earn buffer**, and Top 5 depositors hold **`96.93%`**.
   - **18-Month Earn Curve Reconciled to `$0.00` Discrepancy:** Reconstructed daily from `2025-06-25` to `2026-12-29` (`$2.00` → peak `$640,579.74` on `2025-09-17` → organic stress low `$75,245` during the `2026-06-05` `$397.8k` liquidation crash → `$76,091` post-exploit → `+$113,406.35` `RecoveryMint` on `2026-10-01` → `$327,135.89` live). Also exposed a **Dec 26–28 wash-cycling bot (`0x2d53a48014...`)** that deposited and withdrew the exact same `205.402459 VUSD` **1,073 times** (`$0` net Earn change).
2. **100.00% Reconciliation of the `$5.11M` VUSD Supply Gap + Pipeline Bug Fix for VUSD Peg History:**
   - We discovered **2 unregistered Virtue mainnet packages** missing from `registry/entities.yaml`: **`VirtuePSM` (`0x3553aff52bad6b066d76bfe0d7a397772a83eb9bea8a8c9ae6b72d75c52defe3`)** and **`VirtueRecovery v2` (`0x7e46b6abe0bcb9f4e7bd9087b7bd6be738f626e84e7bbc7349a0a620287807ec`)**.
   - Supply reconciles to `$0.01`: `VirtueCDP` net `$56,148.38` + `VirtueRecovery v1` (`2026-10-01`, 46 SP depositors) `$113,406.35` + `VirtueRecovery v2` (`2026-10-19`, reclassifying exploit bad debt out of CDP vaults) `$4,942,737.62` + `VirtuePSM` net `$0.00` (`$2,138.51` minted & burned) = **`$5,112,292.35`** vs. live RPC **`$5,112,292.36`**.
   - **Critical `snapshot.json` Bug Uncovered & Solved:** Because Binance returned `HTTP 451` (geo-block), `data/snapshot.json` multiplied 2025 `IOTA/VUSD` swap ratios by today's `$0.023064` IOTA spot, falsely showing `pre_depeg_avg_usd = $0.3226`. Using Virtue's own on-chain `aggregater::PriceAggregated<IOTA>` oracle (`465` days!), the **true pre-exploit VUSD peg averaged `$0.9932` (median `$0.9939`)**, crashed to **`$0.0194`** (`2026-09-20`), and now trades at **`$0.56–$0.58`** because public redemption remains restricted to protocol admins (`docs.virtue.money/redemption.md`), the PSM is empty, and `$4.94M` unbacked recovery supply overhangs the market.
   - **Plan B Repayment Verified On-Chain:** TX `4ajr2qZ89AmRZPbZtYPGGR5rehd39PvooN89Y3hxbsZv` (`2026-12-23 13:20:28 UTC`) sent **`8,487,570.62 IOTA`** (`73.55%` of the `11.54M IOTA` net claim pool) to exactly **`45` victim wallets**.
3. **One Cross-Protocol Super-Wallet (`0x014366e0607b...`) Connects 4 of Our 6 Protocols:**
   - The single wallet `0x014366e0607ba19939890dee83912bbe824f13a26180d207096976994aacebb3` (labeled "Primary Pools Finance LP Wallet" in `snapshot.json`) simultaneously:
     1. **Funded `99.997%` (`648,050 IOTA`) of the IOTA Foundation Gate payout reserve** on `2026-12-21`;
     2. **Unstaked `97,931,071.35 IOTA` from Swirl (`stIOTA`)** between `2026-11-19` and `2026-12-09` (**`99%` of Swirl's entire Nov–Dec net exodus!**) and now holds **`141,398,062.8 IOTA` natively staked** on L1 validators;
     3. **Holds `65.22%` (`213,365.77 VUSD`) of Virtue's Stability Pool** (and received `$89,111.37` of the Oct 1 `RecoveryMint`).
4. **The Great Liquid Staking Reshuffle (`21.92M IOTA` Combined LST Market):**
   - **Swirl (`stIOTA`, `5.32M IOTA` / `24.3%` share):** Officially winding down (`2026-11-20` announcement, `2026-12-23` closure via Ankr/IOTA), yet live on-chain `paused = false` — users can still safely withdraw! Active validator delegation shrank to just **4 validators** (`Matrixed.Link 67.0%`).
   - **TokenLabs (`vIOTA`, `12.27M IOTA` / `56.0%` share):** Undisputed #1 LST and **IOTA's most composable DeFi asset (`89.85%` of supply actively deployed across Virtue `31.2%`, Pools AMM `29.2%`, single-sided `StakePool` `28.3%` with `484` stakers, and TokenLabs AMM `0.6%`)** — BUT delegates **100% of its `11.86M IOTA` principal to just 3 validators** (`TokenLabs.Network 50.6%` at its `6M` cap, `DLT.GREEN 25.3%`, `Nightly 24.1%`)!
   - **Idunn Staking (`IDUNN` `2.56M IOTA` + `BALDUR` `1.77M IOTA` = `4.33M IOTA` / `19.8%` share):** Fastest-growing challenger at **`1%` reward fee** (vs. Swirl `10%` / TokenLabs `5%`) with **non-pausable immutable core exit**! `IDUNN` has already executed **3 automated smart-contract validator rotations** (incl. `2026-12-25` replacing `iota.guru` with `Blockscope.net`), while `BALDUR` splits stake across **20 validators in 7 decoded ecosystem-support groups** — though both remain highly concentrated among early whales (`12` `IDUNN` holders, `7` `BALDUR` holders) with zero DEX/CDP pools yet.
5. **Echo `iBTC` Permanent Freeze Post-Mortem:**
   - Only `42` bridge claims (`0.330187 iBTC`) and `17` withdrawals (`0.291954 iBTC`) ever happened; all-time peak supply was just **`0.178708 iBTC` (`~$8.8k`)** on `2025-12-24`.
   - Two days after Echo's `$76.7M` Monad admin-key exploit (`2026-05-18/19`), Echo rotated its IOTA submitter and fired `bridge::EmergencyOpEvent { frozen: true }` on **`2026-05-21 12:37 UTC`** — never unfrozen. Today **`37.48%` (`0.01433 iBTC`) of the remaining `0.03823 iBTC` (`$1,875`) is trapped as unliquidated bad debt inside Virtue's 3 underwater vaults**.
6. **IOTA Foundation Gate (`Cross-Chain Claim`) 2-Hop Post-Claim Flow Trace (`440,498 IOTA` Traced):**
   - `116` of `116` submitted IOTA EVM exit claims have been approved (`0` rejected, median manual review latency `16.36 hours`), utilizing **`68.0%`** (`440,497.82 IOTA`) of the `648,072.00 IOTA` funded reserve ahead of the **January 31, 2027 permanent IOTA EVM shutdown**.
   - **2-Hop Flow Surprise:** While `46.3%` (`203,940 IOTA`, `51` wallets) remains held idle and `17.0%` (`75,088 IOTA`, `17` wallets) went straight into **native IOTA staking**, a naive 1-hop CEX check misses the biggest mover: **#1 claimant `0x0fae94f35541...` (`145,238 IOTA`) forwarded `145,237 IOTA` through intermediary `0x7a25a8936b5d...` directly into Exchange Cluster U3 (`0x687bc09c267b...`) within 13 minutes** — meaning **`33.0%` of all Gate payouts flowed to an exchange via 2-hop sweep**, while only `1.4%` (`6,155 IOTA`) entered IOTA DeFi.

---

## Master Cross-Protocol Telemetry Matrix (Live Verified `2026-12-29`)

| Protocol | Registry ID | Packages (Found) | Live TVL / Reserve | Active Users / Holders | Live Safety / Operational Status | Primary Data Provenance |
|---|---|---:|---:|---:|---|---|
| **Virtue Money (`VUSD`)** | `virtue-money` | `26` (+`2` new!) | `$110,874` CDP coll. / `$327,136` SP face (`$190,683` MTM) | `59` CDPs, `130` active SP depositors, `334` VUSD holders | **Live (Post-Exploit Recovery):** `stIOTA` vault cap `$0`; 3 `iBTC` CDPs underwater; VUSD `$0.58`; Plan B `73.55%` repaid | `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]` |
| **Swirl (`stIOTA`)** | `swirl-v2` | `9` | `5,322,153 IOTA` (`$122,750`) | `534` wallet holders (`-98.85M IOTA` Nov–Dec exit) | **Winding Down (Safe Exit Open):** Announced Nov 20 / closed Dec 23, yet on-chain `paused=false`; `10%` reward fee | `[ALREADY IN SNAPSHOT]` + `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]` |
| **Idunn Staking (`IDUNN` & `BALDUR`)** | `idunn-staking` | `4` (+`1` rules v1) | `4,330,384 IOTA` (`$99,876`: `2.56M` IDUNN + `1.77M` BALDUR) | `12` IDUNN holders, `7` BALDUR holders | **Live & Rapidly Growing:** Immutable core, non-pausable exit, `1%` reward fee + `0.1%` instant exit, `0` DEX pools yet | `[ALREADY IN SNAPSHOT]` + `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]` |
| **TokenLabs (`vIOTA` / `TLN` / `FORGE`)** | `tokenlabs` | `6` | `12,271,181 IOTA` (`$283,023`) + `$3.5k` vIOTA/USDT0 AMM | `262` vIOTA wallets, `484` farm stakers, `2,180` TLN holders | **Live (#1 LST):** `89.85%` DeFi-deployed; `5%` fee; **only 3 active validators** (`50.6%` self-delegated) | `[ALREADY IN SNAPSHOT]` + `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]` |
| **Echo Protocol (`iBTC`)** | `echo-ibtc` | `5` | `0.038233 iBTC` (`$1,875` @ `$49,035/BTC`) | `87` wallets (`64` non-dust) | **PERMANENTLY FROZEN:** `EmergencyOpEvent { frozen: true }` since `2026-05-21`; `37.5%` trapped in underwater Virtue vaults | `[ALREADY IN SNAPSHOT]` + `[LIVE SENTIO SQL VERIFIED]` |
| **IOTA Foundation Gate** | `iota-foundation-gate` | `1` | `207,574 IOTA` reserve left (`440,498 IOTA` paid of `648,072 IOTA`) | `72` unique recipients (`116` approved, `0` rejected) | **Active Evacuation Window:** Manual-review L2→L1 claim gate ahead of **Jan 31, 2027 IOTA EVM shutdown** | `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]` |

---

## Protocol 1: Virtue Money (`VUSD` Stablecoin & CDP Protocol) — Flagship Deep-Dive

**Registry ID:** `virtue-money`  
**Core Packages Inspected via `iota_getNormalizedMoveModulesByPackage`:**
- `vusd_coin` (`0xd3b63e603a78786facf65ff22e79701f3e824881a12fa3268d62a75530fe904f`): modules `admin`, `limited_supply`, `module_request`, `vusd`
- `vault_latest` (`v3`, `0xb0ca01917f84a07774397395467fc2d56de377fab9d603cb79b82f062d1f6e9a`): modules `events`, `flashloan`, `memo`, `request`, `response`, `vault`, `version`, `witness`
- `stability_pool_latest` (`v7`, `0x71aee053d58cedb8bbfe726d0ed3e9da2554742fd51d05de278d486b90d25759`): modules `balance_number`, `stability_pool`
- `price_oracle` (`0x7eebbee92f64ba2912bdbfba1864a362c463879fc5b3eacc735c1dcb255cc2cf`): modules `aggregater`, `collector`, `listing`, `result`
- `rule_pyth_lazer` (`0x24e3bae5be0985b32336a5cea2ff95304b1d5cf99dc1f28d6e0acb3eb65209bd`): module `pyth_lazer_rule` (replaced legacy Pyth/Switchboard after Aug 28!)
- `incentives_latest` (`0x86aa277cf34776edba2ccf29b2c61a1b49d652a34c5a2321e787ca717412fd10`): modules `borrow_incentive`, `pool_incentive` (+ events)
- `recovery` (`v1`, `0x732ce63849c64d630f256f2a926c90b309ffbc6a9a6806239088e1649ff8c952`): modules `recovery`, `recovery_events`
- **NEWLY DISCOVERED UNREGISTERED PACKAGES (add to `registry/entities.yaml`!):**
  1. **`VirtuePSM` (`0x3553aff52bad6b066d76bfe0d7a397772a83eb9bea8a8c9ae6b72d75c52defe3`)** — 1:1 `USDT0`↔`VUSD` Peg Stability Module launched `2026-10-19` (`25` Mints `$2,138.51`, `43` Burns `$2,138.51`, `43` USDT0 fee collections; currently `$0` net supply).
  2. **`VirtueRecovery v2` (`0x7e46b6abe0bcb9f4e7bd9087b7bd6be738f626e84e7bbc7349a0a620287807ec`)** — Relaunch accounting settlement upgrade on `2026-10-19` (minted `$4,981,026.30` and burned `$38,288.68` = `$4,942,737.62` net bad-debt reclassification).

### 1.1 Exact Move Contract Mechanics & Live Objects (`[LIVE RPC/GRAPHQL VERIFIED]`)

Walking all 4 live `Vault<T>` shared objects and the single shared `StabilityPool` object reveals exact contract mechanics that differ crucially from textbook Liquity:
- **Vault `Position` Schema (`LinkedTable<address, Position>`):** Each vault stores `{ coll_amount, debt_amount, timestamp }` per borrower. Interest accrues continuously since `timestamp` at fixed simple APR (`5.5%` on `IOTA` & `iBTC`, `6.0%` on `stIOTA` & `vIOTA`), with zero upfront borrow fee (`docs.virtue.money`). Across all 59 live vaults, uncapitalized accrued interest since last touch totals **`$228.42`** (lifting stored debt from `$56,148.38` to **`$56,376.80`** live debt).
- **Single Shared Stability Pool (`0x6101272394511caf38ce5a6d120d3b4d009b6efabae8faac43aa9ac938cec558`):**
  - Stores exact per-depositor `vusd_balance` (`sum of 196 positions = 327,135,892,127 = 327,135.892127 VUSD`, exact `1.000000` match to top-level `vusd_balance`!) plus per-depositor `VecMap<TypeName, BalanceNumber>` `coll_balances`.
  - **Whitelisted Single Liquidator (`liquidator = 0xa91dc2a71868a36b284460446acbce45f1785f9abd703e8481296dd09ef1f170`):** Only this address executes `stability_pool::liquidate_directly` + `withdraw_by_liquidator_and_update` (iterating across Earn depositors in one PTB!). Notice **`fee_rate = 2.0%`** (`20,000,000 / 1e9`), **`rebate_rate = 0.5%`** (`5,000,000 / 1e9`), and docs cite `0.7%` protocol liquidation fee + `99.3%` collateral distributed to Earn depositors.
  - **Unclaimed Liquidated Collateral Sitting Inside the Stability Pool Today (`4` Direct Dynamic Fields):**
    - **`690,455.7333 stIOTA`** (`$19,127.70` at `$0.027703`)
    - **`2,851.5401 vIOTA`** (`$72.08` at `$0.025278`)
    - **`0.00052734 iBTC`** (`$25.86` at `$49,034.60`)
    - **`612.0327 IOTA`** (`$14.12` at `$0.023064`)
    - **Total unclaimed collateral rewards inside Earn:** **`$19,239.76`** across `121` depositor positions!
- **Redemption Status (`[WEB/API ENRICHABLE]` + `[LIVE SENTIO SQL VERIFIED]`):** Official documentation (`https://docs.virtue.money/redemption.md`) explicitly confirms public 1:1 collateral redemption is **"Temporarily Restricted Access — restricted to protocol-level actors only"**, and Sentio confirms **0 public redemption calls all-time**. This structural lack of open redemption arbitrage + empty PSM + `$4.94M` exploit supply overhang explains why `VUSD` trades persistently at **`$0.56–$0.58`** despite healthy live vault overcollateralization (`196.7%`).
- **Virtue SkyEye (`info.virtue.money`) Forensic Check (`[WEB/API ENRICHABLE]`):** Inspecting all 14 Next.js JS chunks on `https://info.virtue.money/` confirms **SkyEye uses ZERO private backend database** — it calls `api.mainnet.iota.cafe`, `graphql.mainnet.iota.cafe`, and `/api/pyth-lazer` directly. Thus IOTA Analyzer can reproduce 100% of SkyEye's live vault data directly via free RPC (`0` Sentio SU!) AND beat SkyEye with full 18-month historical liquidation & Earn trajectories from Sentio!

### 1.2 Live CDP Vault Breakdown & Exact Liquidation Wall (`[LIVE RPC/GRAPHQL VERIFIED]`)

Reference live prices (`2026-12-29`): `IOTA = $0.023064`, `stIOTA = $0.027703` (`1.201136 IOTA`), `vIOTA = $0.025278` (`1.095983 IOTA`), `iBTC = $49,034.60`. All 4 vaults use `MCR = 110.0%`.

| Collateral Vault | Vault Object ID | Open CDPs | Collateral Locked | Collateral Value (USD) | Stored Debt (`VUSD`) | Live Debt incl. Interest (`VUSD`) | Live CR | Borrow APR | Supply Cap (`VUSD`) | Status |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| **`vIOTA`** | `0x53b6405d...dd26` | `4` | `3,494,325.36 vIOTA` | `$88,328.69` | `$46,646.60` | `$46,774.50` | `188.8%` | `6.0%` | `$150,000` | **Primary Active Vault (`83.0%` of debt)** |
| **`stIOTA`** | `0xc9cb4946...e259` | `38` | `783,531.69 stIOTA` | `$21,706.18` | `$8,691.01` | `$8,786.38` | `247.0%` | `6.0%` | **`$0` (PAUSED)** | **Wind-Down Only** (Swirl sunset) |
| **`iBTC`** | `0xcc094d9e...c5c9` | `3` | `0.01432958 iBTC` | `$702.65` | `$736.14` | `$740.32` | **`94.9%`** | `5.5%` | `$1,000` | **INSOLVENT ZOMBIE DEBT** (all 3 `<110%`!) |
| **`IOTA`** | `0xaf306be8...48d5` | `14` | `5,931.23 IOTA` | `$136.80` | `$74.64` | `$75.60` | `181.0%` | `5.5%` | `$200,000` | Active (tiny dust vaults only) |
| **ALL 4 VAULTS** | — | **`59`** | — | **`$110,874.32`** | **`$56,148.38`** | **`$56,376.80`** | **`196.7%`** | `5.5–6.0%` | `$351,000` | **Top 5 CDPs = `96.9%` of total debt** |

#### Top 10 Individual Active Vaults & Whale Risk Table (`[LIVE RPC/GRAPHQL VERIFIED]`)

| Rank | Vault | Borrower Wallet | Collateral | Coll. USD | Live Debt (`VUSD`) | Share of Total Debt | Live CR | Exact Liquidation Price (`IOTA` or `BTC`) | Drop to Liquidation | Forensic Risk Note |
|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| **1** | `vIOTA` | `0x99117af9ef...` | `2,431,818.44 vIOTA` | `$61,470.90` | `$25,119.57` | **`44.6%`** | `244.7%` | `IOTA = $0.01037` | `-55.0%` | Migrated from Swirl (`2.64M IOTA` unstaked Nov 30–Dec 14) |
| **2** | `vIOTA` | `0x48c11eccf9...` | `1,062,006.90 vIOTA` | `$26,845.15` | `$21,644.93` | **`38.4%`** | **`124.0%`** | **`IOTA = $0.02046`** | **`-11.3%`** | **IMMEDIATE CLIFF! Already liquidated `$58.5k` on Dec 5!** |
| **3** | `stIOTA` | `0x293f9a46a5...` | `284,696.86 stIOTA` | `$7,886.96` | `$4,634.17` | `8.2%` | `170.2%` | `IOTA = $0.01491` | `-35.4%` | Largest remaining `stIOTA` borrower (paused cap) |
| **4** | `stIOTA` | `0x40c0d74fdc...` | `105,420.10 stIOTA` | `$2,920.45` | `$1,860.60` | `3.3%` | `157.0%` | `IOTA = $0.01616` | `-29.9%` | Mid-tier `stIOTA` wall (`-30%` band) |
| **5** | `stIOTA` | `0xd2ac050be0...` | `227,692.36 stIOTA` | `$6,307.76` | `$1,331.09` | `2.4%` | `473.9%` | `IOTA = $0.00535` | `-76.8%` | Deeply overcollateralized safe vault |
| **6** | `stIOTA` | `0xf682d12bad...` | `43,606.34 stIOTA` | `$1,208.03` | `$505.52` | `0.9%` | `239.0%` | `IOTA = $0.01062` | `-54.0%` | Safe retail vault |
| **7** | `iBTC` | `0x0b86153850...` | `0.00847830 iBTC` | `$415.73` | `$401.79` | `0.7%` | **`103.5%`** | **`BTC = $52,129`** | **UNDERWATER** | Unliquidated zombie CDP (Echo iBTC frozen) |
| **8** | `stIOTA` | `0x6a7c944307...` | `16,865.00 stIOTA` | `$467.21` | `$333.22` | `0.6%` | `140.2%` | `IOTA = $0.01809` | `-21.6%` | Untouched since Feb 6, 2026 (`$16.97` accrued interest) |
| **9** | `iBTC` | `0x670bd675fc...` | `0.00385140 iBTC` | `$188.85` | `$243.44` | `0.4%` | **`77.6%`** | **`BTC = $69,530`** | **INSOLVENT** | Worth less than debt (`-$54.59` bad debt) |
| **10** | `iBTC` | `0xf602498caa...` | `0.00199988 iBTC` | `$98.07` | `$95.09` | `0.2%` | **`103.1%`** | **`BTC = $52,299`** | **UNDERWATER** | Unliquidated zombie CDP (Echo iBTC frozen) |

#### Exact IOTA-Correlated Liquidation Waterfall vs. Live Earn Buffer (`[LIVE RPC/GRAPHQL VERIFIED]`)

Because `IOTA`, `stIOTA`, and `vIOTA` all track the `IOTA` spot price (multiplied by each LST's live exchange rate), we map the **exact cumulative liquidation debt wall** against **100% of the live Earn Stability Pool (`327,135.89 VUSD` face value)** AND under a **Whale-Exit Stress Scenario (`113,770.12 VUSD` if #1 depositor `0x014366e0...` withdraws its `65.22%` share!)**:

| IOTA Price Shock | Sim. IOTA Price | Cumulative Vaults Liquidated | Cumulative Debt Liquidated (`VUSD`) | Collateral Seized at Shock Price (USD) | Earn Buffer Used (Full `$327.1k` SP) | Earn Buffer Used (Ex-#1 Whale `$113.8k` SP) | Dominant Trigger in Band |
|---:|---:|---:|---:|---:|---:|---:|---|
| **`0%` (Now)** | `$0.02306` | `0` IOTA (`+3` iBTC) | `$0.00` (`+$740` iBTC) | `$0.00` | `0.0%` | `0.0%` | 3 frozen `iBTC` vaults already `<110%` |
| **`-5%`** | `$0.02191` | `0` | `$0.00` | `$0.00` | `0.0%` | `0.0%` | Safe zone |
| **`-10%`** | `$0.02076` | `1` | `$0.50` | `$0.55` | `0.0%` | `0.0%` | Dust IOTA CDP (`0x96cafc...`) |
| **`-15%`** | `$0.01960` | **`4`** | **`$21,682`** | `$22,858` | **`6.6%`** | **`19.1%`** | **WALL #1: Whale #2 `0x48c11ecc...` (`$21,645` @ `$0.02046`, `-11.3%`)!** |
| **`-20%`** | `$0.01845` | `6` | `$21,744` | `$21,579` | `6.6%` | `19.1%` | 2 small IOTA vaults (`$61`) |
| **`-25%`** | `$0.01730` | `8` | `$22,078` | `$20,582` | `6.7%` | `19.4%` | `0x6a7c94...` (`$333` stIOTA @ `$0.01809`) |
| **`-30%`** | `$0.01614` | `11` | `$23,958` | `$21,085` | `7.3%` | `21.1%` | `0x40c0d7...` (`$1,861` stIOTA @ `$0.01616`) |
| **`-40%`** | `$0.01384` | `18` | `$28,676` | `$23,028` | `8.8%` | `25.2%` | **WALL #2: `0x293f9a...` (`$4,634` stIOTA @ `$0.01491`, `-35.4%`)** |
| **`-50%`** | `$0.01153` | `20` | `$28,698` | `$19,213` | `8.8%` | `25.2%` | Quiet mid-band |
| **`-60%`** | `$0.00923` | **`23`** | **`$54,327`** | `$40,442` | **`16.6%`** | **`47.8%`** | **WALL #3: Whale #1 `0x99117af9...` (`$25,120` @ `$0.01037`, `-55.0%`)!** |
| **`-80%`** | `$0.00461` | `28` | `$55,658` | `$21,483` | `17.0%` | `48.9%` | `0xd2ac05...` (`$1,331` stIOTA @ `$0.00535`) |
| **`-90%`** | `$0.00231` | `32` | `$55,661` | `$10,743` | `17.0%` | `48.9%` | **Earn buffer still has `83.0%` (`$271.5k`) left!** |

### 1.3 Stability Pool (`Earn`) Whale Concentration & 18-Month Historical Trajectory (`[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]`)

- **Current Earn Depositor Concentration (`196` positions, `130` non-zero, `327,135.89 VUSD`):**
  - **#1 (`0x014366e0607b...` — Cross-Protocol Mega-Entity / Primary Pools LP / IF Gate Funder):** **`213,365.77 VUSD` (`65.22%`)** — also received `$89,111.37` (`78.6%`) of the Oct 1 `RecoveryMint`.
  - **#2 (`0xeb11389083b4...`):** `31,394.63 VUSD` (`9.60%`)
  - **#3 (`0xef452201b0ed...`):** `30,713.63 VUSD` (`9.39%`)
  - **#4 (`0xb9cf086f7e5e...`):** `30,277.77 VUSD` (`9.26%`)
  - **#5 (`0x72216b3ab289...`):** `11,348.07 VUSD` (`3.47%`)
  - **Top 5 Combined = `317,099.87 VUSD` (`96.93%`)**; remaining `125` active retail Earn wallets combine for just **`10,036.02 VUSD` (`3.07%`)**!
- **18-Month Earn Balance Milestones (`$0.00` Exact Reconciliation with Live RPC):**
  - `2025-06-25` (Launch): `$2.00` → `2025-07-29`: `$101,016.05` → **`2025-09-17` (All-Time Peak): `$640,579.74`**
  - `2025-10-14` (SP Direct Liquidation Activation): `$352,733` → `2026-03-01`: `$498,620.31`
  - **`2026-06-05` (Biggest Organic Stress Test):** `$397,780.64` liquidated in one day at `IOTA = $0.04302`, draining Earn down to **`$75,245`** EOD (only ~18% buffer margin left!)
  - `2026-08-27` (Pre-Exploit): `$189,515.47`
  - **`2026-08-28` (Switchboard Exploit Day):** Attacker deposited `$4,000,000` unbacked `VUSD` into Earn, triggered `$455,103.01` liquidations to siphon collateral, and withdrew `$3,658,318`, leaving Earn at **`$76,094.66`** (`-$113,421` net loss to legitimate SP depositors!).
  - **`2026-10-01` (RecoveryMint):** `0x732ce638...::recovery` minted **`+$113,406.35 VUSD`** directly into 46 SP accounts, restoring Earn to **`$189,497.63`** (matching pre-exploit `$189,515`!).
  - `2026-10-19` (Relaunch): `$229,108.75` → `2026-12-01` (Post-relaunch peak): `$398,566.07` → `2026-12-05` (`$58.5k` liquidation): `$334,088` → `2026-12-28` (`$6.27k` liquidations): `$327,239.71` → `2026-12-29` (Live): **`$327,135.89`**.
- **Wash-Bot Hygiene Warning (`[LIVE SENTIO SQL VERIFIED]`):** Between `2026-12-26` and `2026-12-28`, single wallet `0x2d53a48014...` executed **`1,073` identical Deposit + Withdraw cycles of `205.402459 VUSD`** (`$252,476.13` gross in, `$252,476.13` gross out = `$0.00` net TVL impact!). Any UI chart showing Earn activity MUST plot **Net Balance (`EOD VUSD`)** and filter/annotate wash cycles!

### 1.4 Complete Historical Liquidations & Switchboard Exploit Forensics (`[LIVE SENTIO SQL VERIFIED]`)

We parsed **ALL `545` liquidation events across `372` transactions** from `2025-08-02` through `2026-12-28`, cleanly separating **Organic Market Liquidations** from the **Aug 28, 2026 Switchboard Oracle Attack**:

- **Organic Market Liquidations (`497` events):** **`$1,257,302.43 VUSD` total debt liquidated**
  - `stIOTA`: `365` liqs | `$1,213,791.62` debt | `22,523,938.96 stIOTA` seized (`96.5%` of organic volume!)
  - `IOTA`: `121` liqs | `$42,403.03` debt | `654,120.20 IOTA` seized
  - `iBTC`: `3` liqs | `$952.52` debt | `0.0167 iBTC` seized
  - `vIOTA`: `8` liqs | `$155.26` debt | `4,939.25 vIOTA` seized
- **Aug 28, 2026 Switchboard Oracle Attack (`47` victim vaults / `45` users + `1` attacker `$0.07` test = `48` events):**
  - Attacker (`0x381d5b5fa3ae0ba5b3d0ce3421a43d48397cf6eb2a87e624d56dec5e68e7c7e9`) compromised all 14 Switchboard oracle keys (`2026-08-28 21:48–22:45 UTC`), spiked IOTA oracle price to `$10,000,000` to mint `~4.94M` unbacked `VUSD`, then crashed the oracle feed down to `$0.0105` (and `$0.00`), wrongfully liquidating **`47` victim positions (`45` users)** for **`$455,102.94` debt** (`16,911,443.63 stIOTA` + `3,611,650.83 IOTA` + `54,017.07 vIOTA` = `~23.22M IOTA`-equivalent!).
  - **Recovery Timeline Verified On-Chain:**
    - `2026-09-01`: Admin called `stability_pool::claim_by_admin` (`1` TX, `141` calls), recovering `3,259,682.71 stIOTA` + `3,095,262.62 IOTA` + `8,232.95 vIOTA` (~`7.0M IOTA`-equiv) into recovery custody.
    - `2026-10-01`: Validators rejected Plan A (protocol-level state override); Virtue executed `VirtueRecovery v1` minting `$113,406.35` into 46 SP accounts.
    - `2026-10-19`: Protocol relaunched with `PythLazerRule` replacing Switchboard/legacy Pyth, `VirtuePSM` (`USDT0` 1:1), and `VirtueRecovery v2` (`$4,942,737.62` net bad-debt reclassification).
    - `2026-12-23 13:20:28 UTC` (`4ajr2qZ89AmRZPbZtYPGGR5rehd39PvooN89Y3hxbsZv`): **Plan B First Payout Completed** — `0x34adddfebf80...` distributed **`8,487,570.62 IOTA`** to **`45` victim wallets (`73.55%` repaid; `26.45%` / `~3.05M IOTA` remaining)**.

#### Top 10 Biggest Organic Liquidation Crash Days (`[LIVE SENTIO SQL VERIFIED]`)

| Date (UTC) | Organic Liqs | Debt Liquidated (`VUSD`) | On-Chain IOTA Oracle Price | EOD Earn SP Balance | Forensic Story |
|---|---:|---:|---:|---:|---|
| **`2026-06-05`** | `20` | **`$397,780.64`** | `$0.04302` | **`$75,245`** | **All-time biggest stress test — Earn nearly drained!** |
| **`2026-03-06`** | `1` | **`$174,460.69`** | `$0.06425` | `$296,359` | Single mega-whale `stIOTA` liquidation |
| **`2025-12-18`** | `7` | **`$112,258.47`** | `$0.08371` | `$205,988` | Sub-`$0.09` breakdown cascade |
| **`2026-12-05`** | `5` | **`$58,493.28`** | `$0.02411` | `$334,088` | `0x48c11ecc...` lost `2.23M stIOTA` (same whale now at `124%` CR!) |
| **`2025-10-14`** | `41` | `$55,648.33` | `$0.15102` | `$352,733` | First day of automated SP direct liquidations |
| **`2025-10-17`** | `9` | `$47,095.26` | `$0.13050` | `$421,623` | Oct 2025 correction wave |
| **`2026-06-26`** | `5` | `$42,092.13` | `$0.03639` | `$191,621` | Late-June slide below `$0.04` |
| **`2026-06-24`** | `4` | `$40,617.59` | `$0.04020` | `$247,646` | Pre-breakdown sweep |
| **`2026-06-23`** | `2` | `$37,943.63` | `$0.04071` | `$107,748` | Two whale vaults cleared |
| **`2026-12-28`** *(Latest!)* | `4` | `$6,268.21` | `$0.02223` | `$327,240` | `0xc0812c53...` (`252k stIOTA`, `$6,149`) + 3 small vaults |

### 1.5 Protocol Revenue, Peg Reconstruction & Interactive Chart Blueprints

- **All-Time Protocol Revenue (`vusd::Collect`, `[LIVE SENTIO SQL VERIFIED]`):**
  - Borrow Interest (`memo="interest"`): **`$172,692.12 VUSD`** (`26,087` events across `25,735` TXs).
  - Liquidation Fees (`memo="liquidation_fee"`): **`779,206.08 stIOTA`** + **`84,629.71 IOTA`** + **`1,170.87 vIOTA`** + **`0.000331 iBTC`** (`30,058` events across `351` TXs).
- **True On-Chain VUSD Peg History (`[LIVE SENTIO SQL VERIFIED]`):**
  - Combining Pools Finance `IOTA/VUSD` (`0xb768e68c...`) daily swap ratio × Virtue's on-chain `aggregater::PriceAggregated<IOTA>` (`465` days) fixes `snapshot.json`'s Binance `HTTP 451` bug: Pre-exploit (`415` days) avg **`$0.9932`**, median **`$0.9939`**; Exploit trough **`$0.0194`** (`2026-09-20`); Post-relaunch (`61` days) avg **`$0.6863`**, latest **`$0.5603–$0.5814`**.

#### Killer Interactive Chart Suite for Virtue Money (Swiss Gallery 2.0 + Hand-Drawn Ink Annotations)

1. **Chart V1 — "Live Liquidation Wall & Earn Safety Buffer" (Signature Interactive Stress-Test Chart)** `[LIVE RPC/GRAPHQL VERIFIED]`
   - **Plain-English User Question:** *"If IOTA's price drops 10%, 25%, or 60%, how much borrower debt gets liquidated — and is there enough VUSD in the Earn pool to absorb it?"*
   - **Visual Grammar:** Crisp white Swiss Gallery stepped waterfall / vertical bars along an X-axis of simulated IOTA prices (`$0.023` down to `$0.005`, with `-10% / -20% / -40% / -60%` secondary ticks), overlaid with TWO horizontal threshold hairlines:
     1. **Cobalt Solid Line (`$327,136 VUSD`):** Full Live Earn Stability Pool (`5.80×` full-book coverage).
     2. **Amber Dashed Line (`$113,770 VUSD`):** Stress Buffer if #1 Depositor (`65.2%`) Exits (`2.02×` coverage).
   - **Hand-Drawn Ink Annotations:** Curved ink callout arrow pointing straight to the `-11.3%` spike: *"Whale #2 (`$21.6k` vIOTA) liquidates at `$0.02046` — same wallet liquidated Dec 5"*, plus a red side-pill badge for *"3 frozen iBTC vaults already underwater (`$740`)"*.
   - **Interactive Controls:** Interactive price-drop slider (`0%` to `-80%`) + toggle `[Include #1 Earn Whale (65%)]` + click any bar to reveal the **Ranked Vault Ledger** below (dotted-underline glossary rollovers for `Minimum Collateral Ratio`, `Stability Pool`, `Zombie Bad Debt`).
2. **Chart V2 — "IOTA Price History With Every Past Liquidation & Earn Buffer Trajectory"** `[LIVE SENTIO SQL VERIFIED]`
   - **Plain-English User Question:** *"When did past liquidations happen, at what IOTA price, and how has the Earn pool grown or shrunk over time?"*
   - **Visual Grammar:** Synchronized dual-band Swiss chart (`18M` full history with `30D / 90D / ALL` pills):
     - **Top Band:** Clean charcoal line of **On-Chain IOTA Price (`$0.18` → `$0.022`)** with **proportional ink circles / vertical stems** marking EVERY historical liquidation event scaled by USD debt liquidated (**Cobalt stems = Organic Market Liquidations**, **Coral hollow burst = Aug 28 Switchboard Exploit 47 Abnormal Liquidations** so users never confuse the hack with market mechanics!).
     - **Bottom Band:** Filled pale-slate area of **Daily Earn Stability Pool Balance (`$2` → `$640.6k` peak → `$75.2k` Jun 5 low → `$327.1k` live)** with hand-drawn ink callouts on **`Jun 5: $397.8k crash nearly emptied Earn`**, **`Oct 1: +$113.4k Recovery Mint`**, **`Dec 23: 8.49M IOTA Plan B Repayment (73.55%)`**, and a muted toggle explaining the Dec 26–28 wash-bot exclusion.
3. **Chart V3 — "VUSD Dollar Peg & Supply Backing Audit (`$56k` Backed vs. `$5.06M` Recovery Overhang)"** `[LIVE SENTIO SQL VERIFIED]` + `[LIVE RPC/GRAPHQL VERIFIED]`
   - **Plain-English User Question:** *"Why is VUSD worth `$0.58` instead of `$1.00`, and how much of its supply is actually backed by active vaults?"*
   - **Visual Grammar:** Left: True `$1.00` Peg History line (using on-chain Virtue oracle — fixing Binance 451!) with horizontal `$1.00` parity hairline and curved ink callout at Aug 28 (`$0.994` median → `$0.019` trough → `$0.58` recovery). Right: Horizontal Swiss stacked ledger bar reconciling 100% of `5,112,292 VUSD` (`1.1%` Active Vault Debt / `2.2%` Oct 1 SP Recovery Mint / `96.7%` Oct 19 Exploit Debt Reclassification; `81.1%` dormant in attacker wallet).

#### Exact Production Pipeline Queries for Virtue Money

- **Live RPC (`0` SU):** `iota_multiGetObjects` on the 4 Vault IDs + `VIRTUE_STABILITY_POOL_ID`, then `iotax_getDynamicFields` + `iota_multiGetObjects` on each vault's `position_table.fields.id.id` (`59` objects = `2` RPC calls) and Stability Pool's `position_table.fields.id.id` (`196` objects = `4` RPC calls) + `iotax_getDynamicFields` on `VIRTUE_STABILITY_POOL_ID` (`4` unclaimed collateral buckets).
- **Sentio SQL (`~4,500` SU total across 3 queries):**
  1. `virtue_oracle_daily_prices`: `SELECT toString(toDate(timestamp)) AS day_utc, ..., quantile(0.5)(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields,'result'),'"')))/1e9) AS median_px_usd FROM iota.events WHERE package_id='0x7eebbee92f64ba2912bdbfba1864a362c463879fc5b3eacc735c1dcb255cc2cf' AND type LIKE '%::aggregater::PriceAggregated%' GROUP BY day_utc, asset` *(replaces blocked Binance klines!)*.
  2. `virtue_sp_daily_curve`: `SELECT toString(toDate(timestamp)) AS day_utc, sumIf(.../1e6, type LIKE '%::stability_pool::Deposit') AS dep, sumIf(.../1e6, type LIKE '%::stability_pool::Withdraw' AND NOT JSONExtractBool(fields,'for_liquidation')) AS user_wd, sumIf(.../1e6, type LIKE '%::stability_pool::Withdraw' AND JSONExtractBool(fields,'for_liquidation')) AS liq_burn FROM iota.events WHERE package_id IN (<virtue_pkgs>) AND (type LIKE '%::stability_pool::Deposit' OR type LIKE '%::stability_pool::Withdraw') GROUP BY day_utc`.
  3. `virtue_liquidations_ledger`: CTE `liq_txs` from `iota.move_calls WHERE function IN ('liquidate_directly','liquidate') AND module IN ('stability_pool','whitelist_rule','vault')` joined to `iota.events WHERE type LIKE '%::events::PositionUpdated' OR type LIKE '%::aggregater::PriceAggregated%'`.

---

## Protocol 2: Swirl Liquid Staking (`stIOTA`) — Wind-Down & Exodus Forensics

**Registry ID:** `swirl-v2` | **Packages:** `9` upgrades (`v1` `0x34677898...` → `v9` `0xa38a0343...`)  
**Core ABI (`swirl_v9`):** Modules `cert`, `math`, `native_pool`, `ownership`, `validator_set`. Shared objects: `NativePool` (`0x02d641d7...`), `Metadata<CERT>` (`0x8c25ec84...`).

### 2.1 Live On-Chain Safety Status vs. Shutdown Announcements (`[LIVE RPC/GRAPHQL VERIFIED]` + `[WEB/API ENRICHABLE]`)

- **Public Wind-Down Timeline:** Swirl (co-engineered with Ankr) announced its orderly wind-down on **`2026-11-20`** (`@swirlstake`: operating costs exceeded protocol value), and Ankr confirmed IOTA liquid staking (Swirl) officially closed on **`2026-12-23`** (transitioning partner interfaces to withdrawal-only). Yet `swirlstake.com` (`HTTP 200`, `144 KB`) still serves its standard title with no static sunset banner.
- **Crucial On-Chain Safety Verdict (`2026-12-29`):**
  - `NativePool.paused = false` — **unstaking remains 100% live and unpaused on-chain!**
  - **No redemption queue backlog:** `pending = 0 IOTA`; withdrawals execute directly via `native_pool::unstake` (standard epoch unstaking or instant reserve depending on pool liquidity).
  - **Remaining Backing (`100%` Solvent):** `total_staked = 4,694,985.89 IOTA` + `total_rewards = 638,397.18 IOTA` − `collected_rewards = 10,809.32 IOTA` = **`5,322,573.75 IOTA`** (`$122,750`) backing `4,430,134.86 stIOTA` → exchange rate **`1.201136 IOTA / stIOTA`** (`11.77%` implied APY since May 6, 2025 launch; `10.0%` base reward fee).
  - **Governance Custody Note:** `OperatorCapTransferred` occurred 3 times (`2025-05-06`, `2026-09-01`, `2026-11-09` → current operator `0x7bb5738be603...`, 11 days before the Nov 20 sunset announcement!).

### 2.2 Where Did Swirl's `-98.85M IOTA` Exodus Actually Go? (`[LIVE SENTIO SQL VERIFIED]` + `[LIVE RPC/GRAPHQL VERIFIED]`)

- **Monthly Trajectory:** Swirl surged to **`>100M IOTA`** TVL after launching May 2025 (`+47.2M` net May 2025, `+15.4M` Jun, `+14.4M` Jul, `+21.8M` Oct 2026), before collapsing by **`-90.09M IOTA` net in Nov 2026** (`105.72M` unstaked vs `15.63M` staked) and **`-8.76M IOTA` net in Dec 2026** (`18.65M` unstaked vs `9.89M` staked).
- **The Shocking Exodus Attribution:**
  1. **`0x014366e0607b...` (`97,931,071.35 IOTA` unstaked in 12 TXs, Nov 19–Dec 9):** Accounted for **99% of Swirl's net Nov–Dec exodus** — did **NOT** move to another LST! Live RPC confirms this wallet now holds **`141,398,062.8 IOTA` natively staked** on IOTA L1 validators (`0 vIOTA`, `0 IDUNN`, `0 BALDUR`).
  2. **`0x1de87eac3178...` (`11,443,034.10 IOTA` across `72` TXs, Nov 2–Dec 29):** High-frequency arbitrage / DeFi router cycling between `stIOTA`, `vIOTA`, and Pools Finance.
  3. **`0x34adddfebf80...` (`3,895,732.04 IOTA` on Dec 8):** **Virtue Money's Plan B Recovery Treasury** redeeming seized Aug 28 `stIOTA` back into liquid `IOTA` to fund the Dec 23 `8.49M IOTA` repayment to 45 victims!
  4. **Virtue CDP Whales Migrating `stIOTA` → `vIOTA`:** `0x99117af9eff0...` (`2,644,505.50 IOTA` unstaked Nov 30–Dec 14 → now Virtue's #1 `vIOTA` CDP with `2.43M vIOTA`!) and `0x48c11eccf90a...` (`1,193,504.55 IOTA` unstaked Dec 4 → now Virtue's #2 `vIOTA` CDP with `1.06M vIOTA`!).
- **Where the Remaining `4.43M stIOTA` (`5.32M IOTA`) Is Still Trapped/Held:**
  - `534` user wallets (many dormant since Summer 2025!): **`1,951,162 stIOTA` (`44.0%`)** — Top 1 holder `0x3a775482...` (`487,461 stIOTA`, untouched since `2025-07-11`!).
  - **Virtue Money `stIOTA` Vault (Cap Paused `$0`):** `783,532 stIOTA` (`17.7%`, `38` open CDPs).
  - **Virtue Stability Pool Unclaimed Rewards:** `690,456 stIOTA` (`15.6%`).
  - **Pools Finance AMM Pools (`stIOTA/vIOTA` `134k` + `IOTA/stIOTA` `36.6k` + `stIOTA/VUSD` `7.3k` + others):** `~180,000 stIOTA` (`4.1%`).
  - **Virtue Fee Bank + Rewarders + LP Farms:** residual `~825k stIOTA` (`18.6%`).
- **Live Validator Concentration (`4` Active out of `24` Configured):** `Matrixed.Link` **`67.0%` (`3,145,477 IOTA`)**, `jednaosma.pl` `14.4%` (`675,727 IOTA`), `InfStones` `10.5%` (`491,514 IOTA`), `Nightly` `8.1%` (`382,268 IOTA`).

#### Interactive Chart Blueprint — Swirl (`stIOTA`)
- **Chart S1 — "Swirl Wind-Down & Remaining Funds Safety Monitor"** `[ALREADY IN SNAPSHOT]` + `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]`
  - **Plain-English Question:** *"Is Swirl safe to exit right now, how much IOTA is still left inside, and where did the 98M IOTA that exited go?"*
  - **Visual Grammar:** Top Swiss status hairline strip (`Contract Paused: NO · Safe Exit Open · 5.32M IOTA Left · 1 stIOTA = 1.2011 IOTA`). Main visual: **Monthly Net Flow Bars + TVL Area** with hand-drawn ink callout on Nov 2026 (`-90.1M IOTA: 1 whale moved 97.9M to Native Staking`), paired with a **Remaining `4.43M stIOTA` Location Breakdown** bar (`44%` dormant wallets / `18%` Virtue CDPs / `16%` Virtue Earn unclaimed / `4%` DEX) so stranded holders see immediately where remaining `stIOTA` sits.

---

## Protocol 3: Idunn Staking (`IDUNN` & `BALDUR` Dual-LST Protocol)

**Registry ID:** `idunn-staking` | **Packages:** `IDUNN` immutable core (`0xbaa2f96c...`) + rules v1/v2 (`0x59cd7bb4...`, `0xd866a69c...`); `BALDUR` immutable core (`0x96a8c7ac...`) + rules (`0xeb2d6ca9...`).  
**Operator:** Rico Hertwig (Germany, § 5 DDG legal notice in live `idunnstaking.com` JS bundle; `contact@idunnstaking.com`).

### 3.1 Move Architecture & Security Differentiators (`[LIVE RPC/GRAPHQL VERIFIED]`)

Inspecting the normalized ABIs (`idunn`, `baldur`, `valuation`, `rules`, `upgrade_lock`, `yields`) proves why Idunn Staking is attracting sophisticated early whales despite launching only weeks ago:
- **Non-Pausable Immutable Core:** Neither `idunn::Pool` nor `baldur::Pool` has a `paused` boolean or `UpgradeCap`! Even if `idunnstaking.com` goes offline forever, any holder can call `withdraw` or direct-slot `exit_slot` permissionlessly on L1.
- **Anti-Inflation-Attack Dead Shares:** Both pools permanently burned `locked_shares = 1.0` (`1,000,000,000` raw) at genesis.
- **Timelocked Governance (`UpgradeLock` `0xd7dad2c4...`):** Only validator-selection `rules` packages can upgrade, gated behind an on-chain `UpgradeAnnounced` timelock (`ready_ms`, already verified live on `2026-12-05` before `idunn` rules v2 activated on `2026-12-08`!).
- **Ultra-Low Fee Disruptor:** **`1.0%` staking reward fee** (vs. Swirl `10.0%`, TokenLabs `5.0%`) + flat **`0.1%` instant exit fee** (paid to `fee_recipient` `0x77bcac3a...`).

### 3.2 Dual-LST Mechanics, Live Validator Splits & Automated Rotations (`[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]` + `[WEB/API ENRICHABLE]`)

1. **`IDUNN` — Pure Yield Optimizer (Launched `2026-11-29`, `2,561,475.12 IOTA` / `$59,078`, rate `1.007587`):**
   - Perfectly equal-weighted **`10.00%` (`~255,066 IOTA` principal) × 10 top-yield validators** selected by trailing 7-epoch APY with a `+0.50 pp` hysteresis buffer to prevent churn:
     - `Blockscope.net` (`12.11%` APY, `0.9%` comm), `jednaosma.pl` (`11.80%`, `3%`), `Ankr` (`11.70%`, `2%`), `BLOCKPI` (`11.66%`, `2%`), `Klever` (`11.61%`, `2%`), `starfish-one` (`11.60%`, `0%`), `LinkPool` (`11.55%`, `2%`), `Allnodes` (`11.49%`, `2%`), `Cream` (`11.39%`, `0%`), `SwissIota` (`11.33%`, `1%`).
   - **All 3 Live Automated Smart-Contract Validator Rotations Decoded (`idunn::ValidatorChanged`):**
     1. `2026-12-02 22:01:43 UTC`: **`Spectrum Staking` removed → `Kiln` added**
     2. `2026-12-08 23:58:51 UTC`: **`Kiln` removed → `SwissIota` added** *(9 days BEFORE Kiln's Dec 17 262M IOTA unstake!)*
     3. `2026-12-25 09:44:40 UTC` (publicly highlighted Dec 26): **`iota.guru` (`11.965%` 7-ep APY) removed → `Blockscope.net` (`12.476%`, `+0.512 pp` > `0.50%` threshold) added!**
2. **`BALDUR` — Decentralization & Ecosystem-Public-Goods Index (Launched `2026-12-20`, `1,768,908.48 IOTA` / `$40,798`, rate `1.001575`):**
   - Spreads stake across **20 validators in 7 countries** governed by **34 on-chain `ValidatorEntry` rules** across **7 weighted ecosystem-support groups** (exact `group_shares_bps` + labels decoded from `baldur_manager` `0xbac6271a...` and live `idunnstaking.com` bundle):

| Group | Share Target | Plain-English Mission (Decoded from `gruppen`) | Member Validators (Weight) |
|---:|---:|---|---|
| **0** | **`20.0%`** | Free Full Indexers / Public RPCs | `DLT.GREEN` (`12`), `Ankr` (`8`) |
| **1** | **`15.0%`** | Low-Stake / Nakamoto Decentralization | `Encapsulate`, `Spectrum Staking`, `Sentio`, `Liquify`, `STAKEME`, `CroutonDigital`, `Simply Staking`, `GiveRep` (`1` each) |
| **2** | **`25.0%`** | Core Ecosystem Apps | `DLT.GREEN`, `PANDABYTE II`, `Nightly`, `Staketab`, `TokenLabs.Network`, `Sentio` (`1` each) |
| **3** | **`10.0%`** | Smaller / Community Apps | `iota.guru`, `Cream`, `starfish-one` (`1` each) |
| **4** | **`10.0%`** | Non-US / Non-EU Geographic Diversity | `Sensei_Node`, `Allnodes`, `Node.Monster`, `GiveRep`, `Encapsulate` (`1` each) |
| **5** | **`15.0%`** | Independent Bare-Metal Hardware / Own Network | `DLT.GREEN` (`2`), `Allnodes` (`2`), `Simply Staking` (`2`), `Liquify` (`2`), `Spectrum Staking` (`2`), `Encapsulate` (`2`), `PANDABYTE II` (`1`) |
| **6** | **`5.0%`** | Education & Documentation | `TokenLabs.Network` (`2`), `Encapsulate` (`1`), `Sentio` (`1`) |

   - Because validators contributing to multiple public goods accumulate shares across groups, **`DLT.GREEN`** receives `12.0% + 4.17% + 2.31% = 18.47%` (`326,378 IOTA`), followed by `Ankr` (`8.0%`), `Encapsulate` (`7.4%`), `Sentio` (`7.3%`), and `TokenLabs.Network` (`6.7%`) — **matching live on-chain slot balances to 3 decimal places!**
- **Holder Concentration & DeFi Gap (`[LIVE SENTIO SQL VERIFIED]`):**
  - `IDUNN`: **`12` holders** (`53` deposits, `7` withdrawals); Top 5 hold **`91.5%`**.
  - `BALDUR`: **`7` holders** (`19` deposits, **`0` withdrawals ever!**); Top 3 (`0xd569ce...` `45.5%`, `0x30854f...` `26.0%`, `0xdc27e0...` `22.8%`) hold **`94.3%`** — and **all 3 are also Top 5 `IDUNN` holders** (early institutional/whale adopters testing both strategies).
  - **DeFi Integrations:** Currently **`0`** DEX pools on Pools Finance/TokenLabs and **`0`** Virtue collateral vaults (`100%` wallet-held). Tracking the first `IDUNN`/`BALDUR` AMM pool or CDP listing is a prime watchlist milestone!

#### Interactive Chart Blueprint — Idunn Staking (`IDUNN` & `BALDUR`)
- **Chart I1 — "Dual-Strategy Validator Allocation & Live Auto-Rotation Log"** `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]`
  - **Plain-English Question:** *"How do IDUNN (max yield) and BALDUR (decentralization) actually split staked IOTA across validators — and when did the smart contract automatically swap a validator?"*
  - **Visual Grammar:** In-place segmented toggle (`[IDUNN · 10 Yield Slots]` vs. `[BALDUR · 20 Decentralization Slots / 7 Groups]`). Ranked horizontal Swiss bars showing live `IOTA` stake, validator APY, and commission; in BALDUR mode, toggleable grouping by the 7 public-good categories. Below: crisp **Automated Rotation Ledger** timeline highlighting `Dec 25: Blockscope.net (12.48%) auto-replaced iota.guru (11.97%)` with hand-drawn ink margin note!

---

## Protocol 4: TokenLabs (`vIOTA` / `TLN` / `FORGE`) — DeFi Composability King vs. Validator Concentration

**Registry ID:** `tokenlabs` | **Packages (`6`):** `vIOTA` liquid staking (`core_v1` `0xe4abf8b6...`, `core_v2` `0x6ab984df...`), `tln_token` (`0xb63c0471...`), `forge_amm_v1/v3` (`0xf1b6e1fb...`, `0x9f1ce3f4...`), `forge_curve_factory` (`0x89c445e6...`).

### 4.1 Live Metrics & Complete `99.7%` DeFi Composability Breakdown (`[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]`)

- **Core LST State (`2026-12-29`):** Launched `2026-02-02`, now **#1 IOTA LST (`56.0%` market share)**: `total_staked = 11,861,565.98 IOTA` + `total_rewards = 413,794.63 IOTA` (`collected_rewards = 0`) = **`12,275,360.61 IOTA` (`$283,023`)** backing `11,197,243.66 vIOTA` → exchange rate **`1.095983 IOTA / vIOTA`** (`10.70%` implied APY, `5.0%` reward fee, `paused = false`). AMM secondary rate (`1.092662`) trades within `-0.30%` of intrinsic value!
- **Monthly Growth & Swirl Migration Surge:** After stabilizing around `~5M–6M IOTA` in Q2–Q3 2026, `vIOTA` surged **`+6.66M IOTA` net in Nov 2026** (`10.77M` staked vs `4.11M` unstaked) and **`+1.70M IOTA` net in Dec 2026** (`19.08M` staked vs `17.39M` unstaked — massive 2-way DeFi velocity!) directly capturing Swirl migrants.
- **Exact `vIOTA` Supply Location Audit (`11,197,244 vIOTA` Total Supply — `99.69%` Reconciled!):**

| Where `vIOTA` Sits On-Chain | Object ID / Protocol | `vIOTA` Locked | Share of Total Supply | Users / Context |
|---|---|---:|---:|---|
| **Virtue Money CDP Vault** | `0x53b6405d...dd26` | `3,494,325.36` | **`31.21%`** | `4` vaults (`2` whales hold `99.98%`) |
| **Pools Finance AMM Pools** | `IOTA/vIOTA` (`3.08M`), `stIOTA/vIOTA` (`147k`), `vIOTA/TLN` (`42k`), `IRT/vIOTA` (`0.4k`) | `3,269,272.00` | **`29.20%`** | `$7.5k` 30D swap vol across 4 pairs |
| **Single-Sided `vIOTA` Staking Farm** | `0xa0d728ff...8df9` (`StakePool<vIOTA>`) | `3,172,275.06` | **`28.33%`** | **`484` active stakers** earning `$TLN`! |
| **Liquid User Wallets** | `262` wallets (`#1`: `0xd904b4a7...` `306k vIOTA`) | `1,102,819.13` | **`9.85%`** | Only `9.85%` sits idle! |
| **TokenLabs Own AMM (`vIOTA/USDT0`)** | `0x0f849c77...e5aa` (launched `2026-10-04`) | `69,498.48` | `0.62%` | Paired with `$1,752.68 USDT0` (`0.3%` fee) |
| **Virtue Rewarders / Fee Bank / SP** | `PoolRewarder` (`41.4k`), `Bank` (`10.3k`), `SP` (`2.9k`) | `~54,600.00` | `0.49%` | Active incentive & fee balances |
| **TOTAL RECONCILED** | — | **`11,162,790.03`** | **`99.69%`** | **`89.85%` actively working in DeFi!** |

- **Critical Centralization Finding (`[LIVE RPC/GRAPHQL VERIFIED]`):** Despite `15` validator slots inside `ValidatorSet` (`0xeee7c883...`), **100.0% of TokenLabs' `11,861,566 IOTA` staked principal is delegated to ONLY 3 validators**:
  1. **`TokenLabs.Network` (self-delegated!):** **`6,000,000.00 IOTA` (`50.58%`)** — sitting at its exact on-chain dynamic-field `validator_cap_base = 6,000,000 IOTA`!
  2. **`DLT.GREEN`:** `3,000,000.00 IOTA` (`25.29%`)
  3. **`Nightly`:** `2,861,565.98 IOTA` (`24.12%`)
  - Comparing LST decentralization side-by-side (`TokenLabs = 3 validators`, `Swirl = 4`, `IDUNN = 10`, `BALDUR = 20`) creates one of the sharpest, most honest visuals on the entire site!

### 4.2 `$TLN` Tokenomics & FORGE Launchpad / DEX Forensics (`[LIVE SENTIO SQL VERIFIED]` + `[LIVE RPC/GRAPHQL VERIFIED]`)

- **`$TLN` Token (`0xb63c0471...::tln_token::TLN_TOKEN`):**
  - **Total Minted:** **`5,551,975.05 TLN`** across **`755,414` mint events** (`1,691` batch distribution TXs from `2025-08-01` to `2026-12-29` — daily validator & LP staking rewards!).
  - **Total Burned:** **`92,783.95 TLN`** (`65` burn TXs, `1.67%` of all-time minted; last burn `2026-09-23`).
  - **Holder Breadth:** **`2,180` wallets** (`1,881` holding `>= 1 TLN`; `1.42M TLN` in user wallets + `402k TLN` in Pools Finance `vIOTA/TLN` + farms).
- **FORGE Bonding-Curve Launchpad & TokenLabs DEX (`0x89c445e6...` + `0xf1b6e1fb...`):**
  - Configured with `3` curve tiers (`25k`, `50k`, `100k IOTA` graduation targets, `100` bins each).
  - **`86` tokens launched** (`events::TokenCreated`, May 18–Sep 28, 2026), generating **`1,383` bonding-curve swaps** (`May 18–Dec 22`).
  - **Only `1` token graduated (`1.16%` graduation rate):** **`SLM`** (`0xe87cda1e...::slm::SLM`) graduated on `2026-06-08 12:40 UTC` (`23,248.6 IOTA` LP locked to burn address `0x0`, `1,749.9 IOTA` graduation fee; current AMM pool `0xa3a01599...` holds `10,192 IOTA` + `895.6M SLM`, `50` swaps all-time).
  - **TokenLabs `vIOTA/USDT0` AMM Pool (`0x0f849c77...`, launched `2026-10-04`):** Holds `69,498.48 vIOTA` + `$1,752.68 USDT0` (`~$3,510` TVL) and recorded **`1,823` swaps** + **`690` LP adds** through `2026-12-29` (making it active daily retail/farm liquidity!).

#### Interactive Chart Blueprint — Unified LST Comparison + TokenLabs Composability
- **Chart L1 — "The IOTA Liquid Staking Arena: Market Share, Yield, Fee & Decentralization Scorecard"** `[ALREADY IN SNAPSHOT]` + `[LIVE RPC/GRAPHQL VERIFIED]`
  - **Plain-English Question:** *"Which liquid staking token gives me the best yield, lowest fee, deepest DeFi usage, and safest validator spread?"*
  - **Visual Grammar:** Ranked Swiss Gallery Ledger (4 rows: `vIOTA`, `stIOTA`, `IDUNN`, `BALDUR`) showing tabular Mono metrics (`TVL IOTA`, `Implied APY`, `Fee %`, `Active Validators`, `DeFi Deployed %`, `Status Pill`) linked to an interactive **4-Line Normalized Exchange Rate & TVL Migration Chart** (`1.000 → 1.201` for `stIOTA`, `1.000 → 1.096` for `vIOTA`, `1.000 → 1.008` for `IDUNN`, `1.000 → 1.002` for `BALDUR`) with hand-drawn ink callout on `Nov 20: Swirl wind-down sparks vIOTA & Idunn surge`.
- **Chart L2 — "Where Every `vIOTA` Works (89.9% DeFi Composability Bar) & 3-Validator Concentration Callout"** `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]`
  - Horizontal 100%-stacked Swiss gallery ribbon (`31.2%` Virtue Collateral | `29.2%` Pools DEX | `28.3%` Single-Sided Farm | `1.1%` TokenLabs AMM & Rewarders | `9.9%` User Wallets) right above a 3-bar validator-cap meter showing `TokenLabs.Network` pinned at `6.00M / 6.00M IOTA` (`50.6%`).

---

## Protocol 5: Echo Protocol (`iBTC`) — Frozen Bitcoin Bridge Post-Mortem

**Registry ID:** `echo-ibtc` | **Packages (`5`):** `core_v1` (`0x387c459c...`) → `core_v5` (`0x646ebba1...`).  
**Core ABI (`echo_ibtc_v5`):** Modules `bridge`, `chain_ids`, `committee`, `crypto`, `ibtc`, `limiter`, `message`, `message_types`, `treasury`. Uses 10 decimals on Move (`decimal_multiplier = 10^10`) vs. 8 decimals on bridge wire messages (`0.2%` outbound withdrawal fee, e.g. `7,000,000` → `6,986,000`).

### 5.1 Complete Mint/Burn Ledger, Freeze Timeline & Dormancy Audit (`[LIVE SENTIO SQL VERIFIED]` + `[LIVE RPC/GRAPHQL VERIFIED]`)

- **All-Time Bridge Volume (Exact 59-TX Reconciliation — `0.00000001 iBTC` Precision!):**
  - **Total Minted (`42` `TokenTransferClaimed` TXs, `2025-08-25` → `2026-05-14`):** **`0.33018696 iBTC`**
  - **Total Burned (`17` `TokenWithdrawEvent` TXs, `2025-08-25` → `2026-01-08`):** **`0.29195360 iBTC`**
  - **All-Time Peak Supply:** Only **`0.17870815 iBTC`** (`~$8,763` at current BTC, `~$15k` at Dec 2025 BTC!) reached on **`2025-12-24 09:48 UTC`**.
  - **Current Stranded Supply:** **`0.03823335 iBTC`** (`$1,874.76` at `$49,035/BTC`).
- **Exact May 2026 Emergency Freeze Sequence (Linked to Monad `$76.7M` Exploit):**
  - `2026-05-18/19`: Attacker compromised an Echo admin EOA key on Monad, minting `~1,000` unbacked `eBTC` (`$76.7M` notional, `~$868k` drained on Curvance). Echo later moved to wind down operations.
  - `2026-05-21 12:02:48 UTC`: New IOTA submitter (`0x974a8dcf...`) enabled.
  - `2026-05-21 12:20:16 UTC`: Old submitter (`0x85e3b331...`) deactivated.
  - **`2026-05-21 12:37:16 UTC`:** **`bridge::EmergencyOpEvent { frozen: true }`** executed — **permanently freezing the IOTA `iBTC` bridge (`222` days frozen and counting!)**.
  - `2026-05-22 08:25–08:40 UTC`: Bridge committee rotated (`CommitteeUpdateEvent`), but `frozen` was never lifted.
- **Where the Remaining `0.038233 iBTC` Sits Today (Active Usage vs. Dormancy):**
  - **Virtue Money `iBTC` Vault (3 Underwater Zombie CDPs!):** **`0.01432958 iBTC` (`37.48%`)** — stuck unliquidated at `77.6%–103.5%` CR!
  - **Virtue Stability Pool Unclaimed:** `0.00052734 iBTC` (`1.38%`).
  - **Pools Finance `stIOTA/iBTC` AMM Pool:** `0.0016 iBTC` (`4.18%`; 30D volume = **`$1.06`** — completely dead liquidity!).
  - **`87` User Wallets (`64` non-dust):** **`0.021776 iBTC` (`56.96%`)** — `#1` wallet `0xd8c22c75...` holds `0.008456 iBTC` (`22.1%`, untouched since `2026-03-09`). Monthly transfers collapsed from `843` TXs in Jan 2026 (arbitrage peak) to just **`10` micro-transfers (`0.000165 iBTC` = `$8`) in Dec 2026**.

#### Interactive Chart Blueprint — Echo `iBTC`
- **Chart E1 — "Echo `iBTC` Lifecycle: From `$15k` Peak to Permanent Freeze"** `[ALREADY IN SNAPSHOT]` + `[LIVE SENTIO SQL VERIFIED]`
  - **Plain-English Question:** *"Is there real Bitcoin liquidity on IOTA today, or is `iBTC` defunct?"*
  - **Visual Grammar:** Compact single-band Swiss Gallery step-area chart showing **Cumulative `iBTC` Supply (`0` → `0.1787` peak Dec 24, 2025 → `0.0382` flatline)** with a stark coral vertical freeze rule at **`May 21, 2026: Bridge Frozen (2 days after Monad hack)`** and a horizontal stranded-asset bar below (`37.5%` underwater Virtue vaults | `4.2%` dead DEX pool | `57.0%` stranded in 87 wallets). Honest "Dormant / Frozen Asset" framing prevents newcomers from mistakenly buying stranded `iBTC`.

---

## Protocol 6: IOTA Foundation Gate (`Cross-Chain Claim` — IOTA EVM Evacuation)

**Registry ID:** `iota-foundation-gate` | **Package (`1`):** `0xa37ada8e851a6074494f8b653405dfac3e2c1b88bd37a486eb0a0e5b148027a7` (module `gate`: `create`, `fund`, `submit_claim`, `approve`, `reject`, `reinstate`) | **Shared Object:** `Gate` (`0x8569e38e05aedb137919fa5258d8d258d5eeaf8fc051efeef39d0d5d0f9e4b90`).

### 6.1 Exact Context, Claim Curve & Review Operations (`[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]` + `[WEB/API ENRICHABLE]`)

- **Why Gate Exists:** Following early December 2026 IOTA EVM (L2) exploits, the IOTA Foundation announced an orderly **permanent sunset of IOTA EVM on January 31, 2027** (`withdrawal-only` mode reopened `2026-12-18`, `10 IOTA` minimum floor). Every L2→L1 IOTA withdrawal routes through this gated L1 contract (`chain = 0x7b4a34f6...`) for manual Foundation verification (`admin = 0xde5e7364...`, `treasury = 0x52b00133...`).
- **Live Reserve & Utilization (`2026-12-29`):**
  - **Total Reserve Funded (`3` TXs):** **`648,072.00 IOTA`** (`22 IOTA` test by `0xef397984...` on Dec 17; **`51,000 IOTA` + `597,050 IOTA` = `648,050 IOTA` funded by `0x014366e0607b...` on Dec 21**!).
  - **Total Approved & Paid Out:** **`440,497.8190 IOTA`** across **`116` claims (`72` unique recipient wallets)** = **`67.97%` of reserve utilized**, **`0` claims rejected (`100.0%` approval rate!)**, **`0` claims pending**.
  - **Remaining Reserve Pool:** **`207,574.1810 IOTA`** (`32.03%` remaining buffer before top-up needed).
- **Ticket Size & Manual Approval Latency Distribution:**
  - **Claim Sizes:** Min **`10.00 IOTA`** (exact policy minimum), P25 `52.50 IOTA`, **Median `228.27 IOTA`**, Mean `3,797.39 IOTA`, P90 `10,000.00 IOTA`, Max single claim **`73,218.00 IOTA`** (#1 cumulative claimant `0x0fae94f35541...` claimed `145,238.0 IOTA` across 2 whale claims + dust!).
  - **Approval Latency (Submit → Admin Batch Approval):** Min **`0.19 hours` (11 min)**, **Median `16.36 hours`**, Mean `25.60 hours`, Max **`91.72 hours`** (because zero claims were approved during the Dec 18–20 launch weekend, creating a `54`-claim queue that the admin cleared in a **`60`-claim Monday morning batch on Dec 21 totaling `185,200 IOTA`**!).
  - **Daily Velocity:** Peaked Dec 18 (`24` submissions) and Dec 21 (`167,774 IOTA` submitted, `185,200 IOTA` approved), tapering cleanly to `2` claims (`2,523 IOTA`) on Dec 28 — with **33 days remaining** until the **January 31, 2027 IOTA EVM shutdown**!

### 6.2 Post-Claim Capital Flow Forensics: Where Claimed IOTA Actually Went (`[LIVE SENTIO SQL VERIFIED]` + `[LIVE RPC/GRAPHQL VERIFIED]`)

Tracing all `72` unique Gate recipients across **2 hops** (`331` post-claim transactions + live RPC liquid/staked queries + `cex_wallets.yaml` matching) reveals exact behavioral disposition of all **`440,497.82 IOTA`** paid out:

| Post-Claim Destination (2-Hop Verified) | Claimed `IOTA` Attributed | Share of Paid `IOTA` | Wallets | Forensic Detail |
|---|---:|---:|---:|---|
| **Held Liquid / Idle in Claim Wallet** | `203,939.69 IOTA` | **`46.3%`** | `51` | Majority of retail claimants (`#2` `0xd5a9b2...` `48.4k`, `#4` `0x59edcb...` `30.1k`) still parked liquid |
| **Swept to Exchange (`CEX` — 1-Hop + 2-Hop)** | `145,253.52 IOTA` | **`33.0%`** | `2` | **2-Hop Catch:** `#1` claimant `0x0fae94f3...` sent `145,237 IOTA` → deposit addr `0x7a25a893...` → swept within `13 min` to **Exchange Cluster U3 (`0x687bc09c...`)**! (`16.5 IOTA` direct CEX) |
| **Staked Natively on IOTA L1 Validators** | `75,087.85 IOTA` | **`17.0%`** | `17` | Strong L1 conviction (`#3` `0x600248...` staked `37.6k`, `#7` `0xc56b46...` staked `20.9k`, `#10` `0x978e91...` staked `10.0k`) |
| **Transferred to Other Non-CEX Wallets** | `10,061.93 IOTA` | `2.3%` | `7` | Personal wallet consolidations |
| **Deployed in IOTA L1 DeFi** | `6,154.84 IOTA` | **`1.4%`** | `5` | `Pools Finance` `5,736.2 IOTA` (`3` wallets), `TokenLabs` `418.6 IOTA` (`1` wallet), `.iota Names` `0.04 IOTA` |
| **TOTAL CLAIMED & TRACED** | **`440,497.82 IOTA`** | **`100.0%`** | **`72`** | **Near-zero DeFi capture (`1.4%`); retail holds or stakes, 1 whale swept to CEX** |

#### Interactive Chart Blueprint — IOTA Foundation Gate
- **Chart G1 — "IOTA EVM Evacuation Tracker: Claim Curve, Reserve Runway & Post-Claim Flow"** `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]`
  - **Plain-English Question:** *"How fast are users moving IOTA off the shutting-down IOTA EVM before Jan 31, 2027 — how much payout reserve is left — and are they staking it or selling it on exchanges?"*
  - **Visual Grammar:** Top Swiss countdown header (`33 Days to IOTA EVM Shutdown · 440.5K IOTA Approved · 207.6K Reserve Left · 16.4h Median Review`).
    - **Left Panel:** Daily Submitted vs. Approved bars + Cumulative Paid vs. `648.1K` Reserve Capacity ceiling line (hand-drawn ink note: *"Dec 21: 60-claim Monday batch cleared weekend backlog"*).
    - **Right Panel:** Crisp 5-row **Post-Claim Destination Ranked Ledger** (`46.3%` Held Idle | `33.0%` Swept to Exchange [2-hop verified] | `17.0%` Natively Staked | `2.3%` Wallet Transfer | `1.4%` L1 DeFi) with dotted-underline rollover explaining 2-hop CEX sweep attribution!

---

## Mobile 4-Lens Switcher Fit & Implementation Priorities for `@architect`

How all 6 protocols slot cleanly into the user's locked **Mobile 4-Lens Segmented Switcher** (DeFi & Staking Hub):
- **Lens 1 (`Virtue Risk`):** Chart V1 (`Liquidation Wall vs. Earn Buffer` with quick `-15% / -40% / -60%` preset pills) + 2×2 KPIs (`Live Debt $56.4K`, `Earn Buffer $327.1K / 5.8×`, `Next Cliff -11.3%`, `VUSD Peg $0.58`).
- **Lens 2 (`Virtue History`):** Chart V2 (`IOTA Price + Historical Liquidations + Earn Curve`) + 2×2 KPIs (`497 Organic Liqs`, `$1.26M Cleared`, `Aug 28 Exploit 47 CDPs`, `Plan B 73.6% Repaid`).
- **Lens 3 (`Liquid Staking`):** Chart L1 (`4-LST Arena: vIOTA / stIOTA / IDUNN / BALDUR`) + 2×2 KPIs (`21.9M IOTA Total LST`, `vIOTA 56% Share`, `Swirl Exit Open`, `Idunn 1% Fee`).
- **Lens 4 (`Bridges & Gate`):** Toggle between **IF Gate Evacuation (`G1`)** & **Echo `iBTC` Freeze (`E1`)** + 2×2 KPIs (`440.5K Gate Paid`, `33% 2-Hop CEX / 17% Staked`, `33D to EVM Sunset`, `iBTC Frozen Since May 21`).

### Actionable Engineering Backlog for Pipeline & Registry (Zero Guesswork)

| Priority | Target | Exact Change Needed | Est. Sentio Cost | Impact |
|---|---|---|---|---|
| **P0** | `pipeline/fetch_snapshot.py` | **Fix `vusd_peg_history` Binance HTTP 451 bug** by reading Virtue's on-chain `aggregater::PriceAggregated<IOTA>` (`465` days) as primary historical IOTA/USD price source! | `~820 SU` | Fixes false `$0.32` pre-exploit peg → true `$0.993` peg immediately! |
| **P0** | `pipeline/fetch_snapshot.py` | Add **Virtue Live Position & SP Walker** (`iotax_getDynamicFields` on 4 vault `position_table`s + SP `position_table` + 4 SP unclaimed collateral DFs) → emits `liquidation_waterfall`, `top_vaults`, `sp_concentration`! | **`0 SU` (free RPC!)** | Delivers the user's #1 requested chart (`Liquidation Wall vs. Earn Buffer`) live every run! |
| **P0** | `pipeline/sentio_queries.sql` | Add **`virtue_sp_daily_curve`** + **`virtue_liquidations_ledger`** (separating organic vs. Aug 28 exploit + flagging wash-bot cycles) | `~2,700 SU` | Delivers exact 18M Earn trajectory (`$0.00` diff!) + every past liquidation plotted over IOTA price! |
| **P1** | `registry/entities.yaml` | Add **2 newly discovered Virtue packages**: `VirtuePSM` (`0x3553aff5...`) and `VirtueRecovery v2` (`0x7e46b6ab...`) + `idunn_rules_v1` (`0x59cd7bb4...`) | `0 SU` | Closes 100% of VUSD `$5.11M` supply & Idunn rules attribution |
| **P1** | `pipeline/fetch_snapshot.py` | Add **4-LST Live Validator Split Reader** (`Swirl`/`TokenLabs` `ValidatorSet.vaults` + `Idunn`/`Baldur` `slots` + `StakePool<vIOTA>` `0xa0d728ff...` composability check) | **`0 SU` (free RPC!)** | Powers LST decentralization scorecard (`3` vs `4` vs `10` vs `20` validators) & `89.9%` vIOTA DeFi map |
| **P1** | `pipeline/sentio_queries.sql` | Add **IF Gate Claim Ledger & 2-Hop Post-Claim Flow Query** (`gate_events` + 2-hop recipient trace against `cex_wallets.yaml` & staking) | `~10,500 SU` | Powers live IOTA EVM shutdown countdown & post-claim Staked vs. CEX vs. Idle tracker |

**Total Added Sentio Compute Budget:** `~14,000 SU / snapshot run` (`0.007%` of the `200,000,000 SU/month` free tier!).

---

## Appendix: Exact Live-Verified RPC, GraphQL & Sentio SQL Query Catalog (All 6 Protocols)

Every query below was executed live against `https://api.mainnet.iota.cafe`, `https://graphql.mainnet.iota.cafe`, or Sentio ClickHouse (`idxiota/iota_dashboard`) on `2026-12-29` with verified row counts and Sentio Unit (SU) costs.

### A1. Virtue Money (`virtue-money`) — Live Liquidation Wall, Earn Curve & Historical Liquidations

- **Live RPC (`0` SU):**
  1. `iota_multiGetObjects([["0xaf306be8419cf059642acdba3b4e79a5ae893101ae62c8331cefede779ef48d5","0xc9cb494657425f350af0948b8509efdd621626922e9337fd65eb161ec33de259","0xcc094d9e3b491b0c943bb18daf07a49bd951f34688f9610d90982de06fc0c5c9","0x53b6405d2672be1e73f8ddea1766dbda57f1fed677be58fbfedc9fdddaafdd26","0x6101272394511caf38ce5a6d120d3b4d009b6efabae8faac43aa9ac938cec558"], {"showContent": true}])`
  2. Walk `iotax_getDynamicFields(position_table.fields.id.id)` + `iota_multiGetObjects` for each Vault (`59` total CDP `Position` objects → `coll_amount`, `debt_amount`, `timestamp`) and Stability Pool (`196` `Position` objects → `vusd_balance.fields.value / 1e6`) + `iotax_getDynamicFields("0x6101272394511caf38ce5a6d120d3b4d009b6efabae8faac43aa9ac938cec558")` (`4` unclaimed collateral `Balance<T>` objects).
  3. Live accrued debt per CDP: `live_debt = (debt_amount / 1e6) * (1 + (interest_rate / 1e18) * ((now_ms - timestamp) / 31536000000))`; liquidation asset price `= live_debt * (min_collateral_ratio / 1e9) / (coll_amount / 10^decimal)`.
- **Sentio SQL — On-Chain IOTA/LST/iBTC Oracle Price History (`821 SU`, `1,492` rows, replaces geo-blocked Binance klines):**
```sql
SELECT
    toString(toDate(timestamp)) AS day_utc,
    multiIf(
        type LIKE '%::iota::IOTA>', 'IOTA',
        type LIKE '%346778989a9f57480ec3fee15f2cd68409c73a62112d40a3efd13987997be68c::cert::CERT>', 'stIOTA',
        type LIKE '%e4abf8b6183c106282addbfb8483a043e1a60f1fd3dd91fb727fa284306a27fd::cert::CERT>', 'vIOTA',
        type LIKE '%::ibtc::IBTC>', 'iBTC', 'other'
    ) AS asset,
    count() AS updates,
    round(quantile(0.5)(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'result'), '"'))) / 1e9), 6) AS median_px_usd
FROM iota.events
WHERE package_id = '0x7eebbee92f64ba2912bdbfba1864a362c463879fc5b3eacc735c1dcb255cc2cf'
  AND type LIKE '%::aggregater::PriceAggregated%'
  AND toDate(timestamp) < toDate(now())
GROUP BY day_utc, asset
ORDER BY day_utc ASC, asset ASC;
```
- **Sentio SQL — Daily Stability Pool (`Earn`) vUSD Trajectory (`1,628 SU`, `476` rows, `$0.00` reconciliation diff vs. live RPC):**
```sql
SELECT
    toString(toDate(timestamp)) AS day_utc,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount'), '"'))) / 1e6,
                type LIKE '%::stability_pool::Deposit'), 4) AS deposited_vusd,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount'), '"'))) / 1e6,
                type LIKE '%::stability_pool::Withdraw' AND NOT JSONExtractBool(fields, 'for_liquidation')), 4) AS user_withdrawn_vusd,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount'), '"'))) / 1e6,
                type LIKE '%::stability_pool::Withdraw' AND JSONExtractBool(fields, 'for_liquidation')), 4) AS liq_absorbed_vusd
FROM iota.events
WHERE package_id IN (<all_28_virtue_packages_incl_recovery_v1_v2_and_psm>)
  AND (type LIKE '%::stability_pool::Deposit' OR type LIKE '%::stability_pool::Withdraw')
  AND toDate(timestamp) < toDate(now())
GROUP BY day_utc
ORDER BY day_utc ASC;
```
- **Sentio SQL — Complete Historical Liquidation Ledger With On-Chain Prices (`1,029 SU`, `2,222` rows → `545` liquidations):**
```sql
WITH liq_txs AS (
    SELECT DISTINCT digest
    FROM iota.move_calls
    WHERE package IN (<virtue_vault_sp_whitelist_packages>)
      AND function IN ('liquidate_directly', 'liquidate')
      AND module IN ('stability_pool', 'whitelist_rule', 'vault')
)
SELECT e.digest, toString(e.timestamp) AS ts, e.sender AS executor, e.type AS ev_type, e.fields
FROM iota.events AS e
WHERE e.digest IN (SELECT digest FROM liq_txs)
  AND (e.type LIKE '%::events::PositionUpdated' OR e.type LIKE '%::aggregater::PriceAggregated%' OR e.type LIKE '%::vusd::Burn%')
ORDER BY e.timestamp ASC;
```

### A2. Liquid Staking Trio (`swirl-v2`, `idunn-staking`, `tokenlabs`) — Validators, Composability & Rotations

- **Live RPC Validator Split Reader (`0` SU):**
  - `Swirl` (`0x02d641d7...`) & `TokenLabs` (`0xb435fa61...`): read `fields.validator_set.fields.vaults.fields.id.id` → `iotax_getDynamicFields` → `iota_multiGetObjects` → `total_staked / 1e9` per validator address (cross-referenced against `iotax_getLatestIotaSystemState`).
  - `Idunn` (`0x7af7fc63...`) & `Baldur` (`0xde93e723...`): read inline `fields.slots[]` (`pool_id`, `principal / 1e9`) and `baldur_manager` (`0xbac6271a...`) `fields.group_shares_bps` + `fields.validators[]` (`34` entries).
  - `vIOTA` Single-Sided Farm (`0xa0d728ffdd4eb5347c695a511c248f0cb3274421f9ecee367fb694d8e2f08df9`): `iota_getObject` → `fields.stake_coins / 1e9` (`3,172,275.06 vIOTA`) & `fields.stakes.fields.size` (`484` stakers).
- **Live GraphQL TokenLabs AMM Pools (`0` SU):**
```graphql
{
  objects(first: 50, filter: {type: "0xf1b6e1fb384d4d308aa97722066ab93a801b071552ca647c2f4504c2928079cb::pool::Pool"}) {
    nodes { address asMoveObject { contents { type { repr } json } } }
  }
}
```
- **Sentio SQL — Idunn/Baldur Auto-Rotation & Upgrade Log (`1,017 SU`, `139` rows):**
  Filter `iota.events` on the 5 Idunn/Baldur core+rules packages where `type LIKE '%::ValidatorChanged' OR type LIKE '%::UpgradeAnnounced' OR type LIKE '%::Deposited' OR type LIKE '%::Withdrawn' OR type LIKE '%::Exited'`.

### A3. Echo `iBTC` (`echo-ibtc`) & IOTA Foundation Gate (`iota-foundation-gate`)

- **Echo `iBTC` Exact Mint/Burn Ledger (`411 SU`, `59` rows):** Pull `digest` from `iota.events` across Echo's 5 packages (`type LIKE '%TokenTransferClaimed' OR type LIKE '%TokenWithdrawEvent'`), then aggregate `sum(amount)/1e10` per `digest` in `iota.balance_changes WHERE coin_type='0x387c459c5c947aac7404e53ba69541c5d64f3cf96f3bc515e7f8a067fb725b54::ibtc::IBTC'`.
- **IF Gate Claim Ledger & 2-Hop Post-Claim Flow (`~10,500 SU` combined):**
  1. Live RPC (`0` SU): `iota_getObject("0x8569e38e05aedb137919fa5258d8d258d5eeaf8fc051efeef39d0d5d0f9e4b90", {"showContent": true})` → `approved_count`, `rejected_count`, `approved_amount / 1e9`, `reserve / 1e9`.
  2. Sentio SQL: query `iota.events WHERE package_id='0xa37ada8e851a6074494f8b653405dfac3e2c1b88bd37a486eb0a0e5b148027a7'` (`ClaimSubmitted`, `ClaimApproved`, `ReserveFunded`), extract `JSONExtractString(fields, 'target')` (recipient wallet), then trace post-approval `iota.transactions` + `iota.balance_changes` across **2 hops** against `registry/cex_wallets.yaml`, native staking (`request_add_stake`), and DeFi packages in `registry/entities.yaml`.

