# IOTA Analyzer — Content & On-Chain Ecosystem Expansion Audit (December 2026)

**Audit Date:** 2026-12-22 UTC (Complete UTC Day Cutoff: `2026-12-21`; live RPC/GraphQL snapshots taken `2026-12-22 ~19:10 UTC`)  
**Network:** IOTA Rebased Mainnet (`iota-mainnet`, Genesis `2025-05-05`)  
**Endpoints Audited:** Sentio ClickHouse SQL (`POST https://app.sentio.xyz/api/v1/analytics/idxiota/iota_dashboard/sql/execute`, `iota.*` schema), IOTA Mainnet JSON-RPC (`api.mainnet.iota.cafe`), IOTA GraphQL (`graphql.mainnet.iota.cafe`), DefiLlama API (`api.llama.fi`), Binance Spot (`IOTA = $0.02350`, `BTC = $45,196.45` at probe time; snapshot reference `$0.02318` / `$45,107.65`).  
**Total Live Audit Sentio Spend:** **`105,998 SU`** across 4 read-only probe waves (`28,291` + `34,483` + `32,151` + `11,073` SU = `0.053%` of the 200M SU/month free tier).  
**Unit Invariant:** All native token amounts are expressed strictly in whole **`IOTA`** (base integer units divided by `10^9` immediately on ingest).  
**Time-Window Invariant:** All daily series and trailing window aggregates exclude the incomplete current UTC day (`toDate(timestamp) < toDate(now())`).

---

## Executive Summary & Headline Discoveries

This live audit evaluated every major DeFi, bridge, transaction-economics, and ecosystem/decentralization dataset that can be added to IOTA Analyzer on top of the current **`191,406 SU/run`** snapshot baseline (`data/snapshot.json`, `schema_version: 1.3.0`).

### Top Six Live Findings (Not Yet Surfaced on the Dashboard)

1. **KuCoin Dec 15 `20.00M IOTA` Wallet (`0xe333663e...`) — `VERIFIED` KuCoin Cold Custody:**  
   All **6 transactions ever** on `0xe333663e52ee372055b2b2ecf895636b998fb2e3a5fc768c8c2ff2a7299c945a` form a closed loop exclusively with registered KuCoin #2 and KuCoin #3 wallets — including a `100 IOTA` test deposit from KuCoin #3, four small `1–10 IOTA` return tests to KuCoin #2, and the Dec 15 `20,000,000.00 IOTA` sweep from KuCoin #2 that routed **`253,312.15 IOTA` change directly back to KuCoin #3** in the exact same atomic transaction (`Enc7wGB3ie7gxomYtKhLLyFJnFA7unBmCTE2JnBu35Mj`). Adding it restores KuCoin's tracked reserve from `20.05M` → **`40.05M IOTA`** (Named CEX coverage `0.71%` → **`1.12%`** of circulating supply).
2. **`VUSD` `$5.12M` Supply & `-40.6%` Depeg Forensically Explained (Aug 28 Switchboard Oracle Compromise):**  
   `iotax_getTotalSupply` reports **`$5,118,406.56 VUSD`** while Virtue Money's 4 active vaults only report **`$62,262.58`** minted (`$119,959.53` collateral, **`192.7%`** aggregate collateralization ratio). Live holder indexing (`612 SU`) + public incident verification cracked it completely: wallet **`0x381d5b5f...`** (dormant since **`2026-08-28 23:04 UTC`**) holds **`4,146,017.57 VUSD` (`81.0%` of total supply)** plus **`11,174,259.82 IOTA`** — consistent with the Aug 28–29 **Switchboard Move oracle key compromise** (~4.94M unbacked `VUSD` minted, *not* a Virtue smart-contract bug). Consequently, `VUSD` trades at **`$0.5939` (`-40.6%` depeg)** on Pools Finance (`IOTA/VUSD`), and Virtue's `StabilityPool v1` holds **`$333,507.49` face-value `VUSD`** (`196` positions).
3. **Echo Protocol `iBTC` Bridge Has Been `FROZEN` Since May 21, 2026 (`209 SU`):**  
   Total `iBTC` supply is only **`0.0382333478 iBTC`** (`~$1,728` at `$45,196` BTC, **`87` holders `>0`**). Sentio event scanning uncovered `bridge::EmergencyOpEvent: {"frozen": true}` on **`2026-05-21 12:37:16 UTC`** (zero claims since May 14, zero withdrawals since Jan 8). Moreover, `0.014330 iBTC` (`37.5%` of supply) sits in Virtue's `iBTC` vault at **`88.0%` collateralization ratio** (vs. `110%` minimum at `$45.2k` BTC).
4. **Gasless Sponsored UX Is IOTA's Quantified Killer Advantage — AND `95%` of "New Wallets" Are TuringCerts:**  
   Across trailing 30 complete UTC days, **`99.62%`** of all fee-paying PTBs (`33,816,291 / 33,946,360`) — and **`82.58%`** all-time (`67.53M / 81.78M`) — are **gas-sponsored (`sender != gas_owner`)**, matching Sentio's `is_sponsored_tx = 1` flag to the exact integer. Enterprise credential/trade rails (`TuringCerts`, `TWIN Era 2`, `Orobo`, `IOTA Trade Finance`, `IncucaiID`, `Salus v2`) run **`100.00%` gasless**, while self-paying users pay a median of just **`0.001–0.002 IOTA` (`$0.000024–$0.000047`)**. Crucially, honesty check: **`95.7%` of 30D new senders (`50,651 / 52,934`)** are **TuringCerts v2 sponsored recipient wallets**, not retail traders!
5. **`USDT0` LayerZero OFT Bridge Flows & Pools Finance 30D Swap Volume Cost Only `~1,233 SU` Combined!**  
   - **100.0%** of `USDT0` cross-chain flows connect to **LayerZero EID `30101` (Ethereum Mainnet)**: All-time **`$1,813,962.32` IN** (`888 TX`) vs. **`$86,673.05` OUT** (`470 TX`) = **`+$1,727,289.27` net** through Dec 21 complete UTC (reconciles cleanly against live Dec 22 supply **`$1,730,672.02`**!). Cost: **`623 SU`**.
   - **Pools Finance:** All **14 live pools** yield **`$577,359.18` mark-to-market TVL** (pricing `VUSD` at `$0.5939` spot; `$706,220.76` naive `$1.00` par) vs. DefiLlama's **`$187,081.13`**, and **`2,659` swaps / `$68,498.70` 30D USD volume** (cost: **`610 SU`**!).
6. **Live Staking Migration Event (`Kiln` → `Luganodes`, Dec 17–22, 2026) — `0 SU` Historical Nakamoto Ready:**  
   `data/snapshot.json` already stores **113 epochs** (`2025-05-06` → `2026-12-21`) across **76 validators** (`0 SU`). It captures a dramatic live staking event: **`262.78M IOTA` unstaked from `Kiln`** (`276.17M` → `13.39M`) on **Epoch 592 (`2026-12-18`)**, temporarily raising **Nakamoto (33% stake) from `6` → `8`**, before **`265.02M IOTA` landed on `Luganodes`** in **Epoch 596 (`2026-12-22` live RPC: `330.78M IOTA`, `13.56%` stake capped at `10.00%` voting power)**, pulling Nakamoto Stake back to **`6`** (Voting Power **`7`**).

### Budget Summary — Tier 1 Fits Comfortably Inside Target

| Metric | Current Baseline | **Tier 1 Addition (Recommended Now)** | **Projected New Total** |
| :--- | ---: | ---: | ---: |
| **Sentio SU / snapshot run** | `191,406 SU` | **`+57,506 SU`** *(folded 1A)* to **`+73,012 SU`** *(standalone)* | **`~249k–264k SU/run`** *(target `<= 280k–340k`)* |
| **Monthly @ 2h Public Cron (`360/mo`)** | `~68.9M SU` (`34.5%`) | `+20.7M–26.7M SU` | **`~89.6M–95.6M SU` (`45%–48%` of 200M free tier)** |
| **Monthly @ 3h Private Cron (`240/mo`)** | `~45.9M SU` (`23.0%`) | `+13.8M–17.8M SU` | **`~59.7M–63.7M SU` (`30%–32%` of 200M free tier)** |
| **Free RPC / GraphQL / Local Additions** | `0 SU` | **`0 SU`** *(all-14 pools, Virtue SP, LST APY, Gate, Nakamoto 113ep)* | **`0 SU`** |

---

## 1. DeFi & Bridges Deep-Dive

> **Ecosystem Context (Dec 2026):** Public coverage confirms that IOTA's legacy **IOTA EVM** side-chain suffered early-December 2026 exploits and entered withdrawal-only mode ahead of permanent shutdown on **January 31, 2027**. This underscores why native **IOTA Rebased (MoveVM L1)** DeFi telemetry — read directly from Layer-1 objects and Sentio — is far more reliable than DefiLlama's lagging chain rollup (`$304,548.62` reported TVL vs. `$2.01M+` adjusted L1 TVL in `data/snapshot.json`).

### 1.1 Pools Finance — All 14 Live `amm_swap::Pool` Objects & 30D Swap Volume

All **14** pool objects live under package `0xc0d0341970ed92ff0d72f7419b8a812d9a98708dd8078dcc6f9d26c1b9c62332::amm_swap::Pool` (GraphQL returned **1 page, 0 extra pools under `v4` `0x8426aee0...`**). Every pool uses `trade_fee = 0.30%` (`3/1000`), `protocol_fee = 25%` of swap fees, and `isStable = false` (constant-product AMM).

**Valuation Note:** Live Binance spot at probe time was `IOTA = $0.02350`, `BTC = $45,196.45`; LST redemption rates: `stIOTA = 1.199305 IOTA` (`$0.02818`), `vIOTA = 1.094170 IOTA` (`$0.02571`). Because `IOTA/VUSD` implies **`1 VUSD = $0.5939`** (snapshot reference `$0.5858`), we show **mark-to-market TVL** (pricing `VUSD` at spot) rather than naive `$1.00` par!

| Pair | Pool Object ID (short) | Reserve A | Reserve B | Spot Price / Peg Check | **MTM TVL (USD)** | 30D Swaps | 30D Swappers | **30D Vol (USD)** |
| :--- | :--- | ---: | ---: | :--- | ---: | ---: | ---: | ---: |
| **`IOTA / VUSD`** | `0xb768e68c...` | `8,010,332.02 IOTA` | `316,964.07 VUSD` | **`1 VUSD = $0.5939`** (`-40.6%` depeg!) | **`$376,485.61`** *(par `$505,206.87`)* | 130 | 45 | **`$41,082.78`** |
| **`IOTA / vIOTA`** | `0x164db379...` | `3,362,934.13 IOTA` | `3,082,755.31 vIOTA` | `1 vIOTA = 1.09089 IOTA` (`-0.30%` vs protocol) | **`$158,295.81`** | 305 | 17 | **`$5,336.78`** |
| **`IOTA / USDT0`** | `0x40614d32...` | `570,266.46 IOTA` | `13,303.92 USDT0` | `1 IOTA = $0.02333` (`-0.73%` vs Binance) | **`$26,705.18`** | **1,202** | 22 | **`$19,982.03`** |
| **`stIOTA / vIOTA`** | `0x716c2540...` | `133,982.10 stIOTA` | `146,697.35 vIOTA` | `1 stIOTA = 1.09490 vIOTA` (`-0.11%` vs parity) | **`$7,548.13`** | 179 | 61 | `$908.67` |
| **`IOTA / BRA`** | `0x62cf58f6...` | `71,756.08 IOTA` | `96.64B BRA` | micro-cap meme | `$3,372.54` | 5 | 4 | `$153.81` |
| **`vIOTA / TLN`** | `0x90c25188...` | `44,591.76 vIOTA` | `370,419.36 TLN` | `1 TLN ≈ $0.003095` | `$2,293.17` | 476 | **66** | `$433.70` |
| **`IOTA / stIOTA`** | `0xcd2b2764...` | `43,759.71 IOTA` | `36,520.90 stIOTA` | `1 stIOTA = 1.19821 IOTA` (`-0.09%` vs protocol) | **`$2,057.65`** | 188 | 63 | `$542.45` |
| **`stIOTA / VUSD`** | `0x9b5c57e9...` | `7,240.22 stIOTA` | `345.52 VUSD` | `1 VUSD = $0.5906` (`-40.9%` depeg) | `$408.12` *(par `$549.57`)* | 51 | 22 | `$41.56` |
| **`stIOTA / iBTC`** | `0x5bfad3ec...` | `909.01 stIOTA` | `0.0016 iBTC` | illiquid (`$16,169` implied `iBTC`) | `$97.23` | 9 | 4 | `$3.46` |
| **`stIOTA / TLN`** | `0x16866908...` | `1,325.18 stIOTA` | `11,989.59 TLN` | `1 TLN ≈ $0.003115` | `$74.70` | 107 | 37 | `$13.42` |
| **`IRT / vIOTA`** | `0xc3cb4e51...` | `9,363,238.64 IRT` | `385.76 vIOTA` | micro-cap | `$19.84` | 0 | 0 | `$0.00` |
| **`IOTA / IOTAL`** | `0x6ea1202a...` | `0.91 IOTA` | `36,570.07 IOTAL` | dust | `$0.04` | 6 | 5 | `$0.03` |
| **`stIOTA / CYB`** | `0xab0fa403...` | `0.62 stIOTA` | `6.33 CYB` | dust (`1 CYB ≈ $0.00278`) | `$0.04` | 1 | 1 | `$0.00` |
| **`USDT0 / VUSD`** | `0x2017054d...` | `0.000007 USDT0` | `0.000017 VUSD` | **dust** (`7` / `17` raw units) | `$0.00` | 0 | 0 | `$0.00` |
| **TOTAL (14 Pools)** | — | — | — | — | **`$577,358.06`** *(vs. DL `$187,081`)* | **`2,659`** | `162` TX senders | **`$68,498.70`** |

**Key Insights:**
- **DefiLlama Gap:** DefiLlama reports `$187,081.13` (missing **`$390,277` = `67.6%`** of live Pools Finance mark-to-market TVL!).
- **Single-LP Concentration:** Wallet `0x014366e0...` holds virtually `100%` of the `IOTA/vIOTA` LP (`3.22 × 10^15` raw shares) plus `257,696.79 VUSD`, `IOTA/VUSD` LP, `IOTA/USDT0` LP, `CYB`, and `CPLP<VUSD>`.
- **Implied 30D `VUSD` Execution Price:** On `IOTA/VUSD`, `$41,082.78 / 71,213.72 VUSD = $0.5769` average 30D fill price — closely matching live spot `$0.5858–$0.5939`.
- **Pipeline Cost:** Pool reserves/TVL/pegs = **`0 SU`** (already fetched in `iota_graphql_pools_audit`!). 30D swap volume & swappers via `::amm_swap::SwapEvent` = **`610 SU` (`393 ms`)**! *(Note: `amm_entries` + `amm_router` swap TXs = `2,582` TXs; `2,659` `SwapEvent`s include multi-hop swaps.)*

---

### 1.2 Virtue Money (`VUSD` CDP) — Vaults, Stability Pool, Supply Gap & Aug 28 Incident

**Live Vaults (`0 SU`, batched `iota_multiGetObjects`):**

| Collateral Vault | Vault Object ID | Collateral Amount | USD Value (live) | `VUSD` Minted | Supply Cap | Vault CR | Interest Rate | Min CR | Open Positions |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **`vIOTA`** | `0x53b6405d...` | `3,497,325.36 vIOTA` | **`$89,926.69`** | **`$46,711.82`** | `$150,000` | `192.5%` | `6.00%` | `110%` | 5 |
| **`stIOTA`** | `0xc9cb4946...` | `1,037,686.43 stIOTA` | **`$29,245.80`** | **`$14,739.97`** | `$0` *(paused/closed)* | `198.4%` | `6.00%` | `110%` | 40 |
| **`iBTC`** | `0xcc094d9e...` | `0.014330 iBTC` | `$647.65` | `$736.14` | `$1,000` | **`88.0%`** ⚠️ | `5.50%` | `110%` | 3 |
| **`IOTA`** | `0xaf306be8...` | `5,931.73 IOTA` | `$139.40` | `$74.65` | `$200,000` | `186.7%` | `5.50%` | `110%` | 15 |
| **TOTAL (4 Vaults)** | — | — | **`$119,959.53`** | **`$62,262.58`** | — | **`192.7%`** | — | — | **63** |

*(⚠️ `iBTC` vault is **below the `110%` minimum collateralization ratio** at `$45,196` BTC face-value vs. `$736.14` debt — while market value of `$736.14 VUSD` at `$0.5939` spot is `$437.19`. Note also `stIOTA` cap is set to `0`, preventing new `stIOTA` mints.)*

**Stability Pool (`0 SU`, GraphQL / RPC):**
- Shared Object: **`0x6101272394511caf38ce5a6d120d3b4d009b6efabae8faac43aa9ac938cec558`** (`0xc7ab9b9353...::stability_pool::StabilityPool`)
- **`vusd_balance`:** **`333,507.49 VUSD`** (face value; **`~$198,070` mark-to-market** at `$0.5939` spot!)
- **Active Depositor Positions (`position_table.size`):** **`196`**
- **Fee / Rebate Parameters:** `fee_rate = 20,000,000` (`2.0%`), `rebate_rate = 5,000,000` (`0.5%`), connected to `VirtuePoolIncentive`.

**`VUSD` Total Supply (`$5.12M`) vs. Vault Minted (`$62.26k`) — Complete Reconciliation (`612 SU`):**

| Holder / Location | `VUSD` (6 dec) | Share of Supply | Notes |
| :--- | ---: | ---: | :--- |
| **`0x381d5b5f...` (Aug 28 Incident Wallet)** | **`4,146,017.57`** | **`81.0%`** | Received in single 73-min window `2026-08-28 21:51–23:04 UTC` alongside `11,174,259.82 IOTA`; frozen/dormant since. Matches public Aug 28–29 Switchboard oracle exploit! |
| **Virtue `StabilityPool` (`0x61012723...`)** | **`333,507.49`** | `6.5%` | `196` stability-pool deposits (`0 SU` direct RPC). |
| **Pools Finance `IOTA/VUSD` Pool (`0xb768e68c...`)** | **`316,964.07`** | `6.2%` | Spot peg **`$0.5939`** (`-40.6%` below `$1.00`). |
| **`0x014366e0...` (Primary Pools LP Wallet)** | **`257,696.79`** | `5.0%` | Last active `2026-11-25`. |
| **`0x231b8f89...` (External Rule Deployer?)** | `43,613.80` | `0.9%` | Matches `pyth_lazer_rule` deployer prefix from `entities.yaml`! |
| **All Other Wallets (~330 holders)** | `~20,606.84` | `0.4%` | `334` wallets total `> 0` (`287` non-dust). |
| **LIVE `TreasuryCap` (`0x0695bf8c...`)** | **`5,118,406.56`** | **`100.0%`** | Confirmed via both `iotax_getTotalSupply` & `iota_getObject`. |

> **Editorial Takeaway:** Showing `VUSD` as a generic `$5.12M` stablecoin without an explanatory badge **heavily distorts IOTA stablecoin market cap**! Labeling `VUSD` honestly with `(i) active vault debt ($62.3k)`, `(ii) AMM spot peg ($0.5939)`, `(iii) Stability Pool ($333.5k face / 196 positions)`, and `(iv) frozen Aug 28 Switchboard-incident overhang ($4.15M in 0x381d5b5f...)` gives institutional visitors unmatched clarity.

---

### 1.3 Liquid Staking: Swirl (`stIOTA`) & TokenLabs (`vIOTA`)

| Metric | Swirl (`stIOTA`) | TokenLabs (`vIOTA`) | Native Staking Benchmark |
| :--- | ---: | ---: | ---: |
| **Token Launch Date (Sentio `balance_changes`)** | `2025-05-06` (`595 days`) | **`2026-02-02` (`323 days`)** | Genesis `2025-05-05` |
| **Underlying Staked + Rewards (`IOTA`)** | `6,209,761.28 IOTA` | `19,252,006.70 IOTA` | `2,439,182,640.75 IOTA` |
| **LST Token Supply** | `5,177,801.75 stIOTA` | `17,595,082.04 vIOTA` | — |
| **Live Exchange Rate (`IOTA` / LST)** | **`1.199305`** | **`1.094170`** | — |
| **Pools Finance AMM Rate vs. Protocol** | `1.19821` (**`-0.09%`**) | `1.09089` (**`-0.30%`**) | Tight parity! |
| **Protocol `base_reward_fee` Field** | `1000` (`10%`) | `500` (`5%`) | — |
| **Implied Cumulative CAGR (Launch → Dec 22)** | **`11.80%` APY** | **`10.71%` APY** | **`11.53%`** stake-weighted (`8.19%–12.41%`) |
| **Live TVL (USD @ `$0.02350` IOTA)** | **`$145,929.39`** *(DL `$128,808`)* | **`$452,422.16`** *(DL `$444,021`)* | `$57.32M` total staked |
| **Wallet Holders (`> 0` / non-dust, Sentio)** | **`542` / `534`** | **`271` / `266`** | — |
| **Virtue Vault Collateral Share** | `1,037,686 stIOTA` (`20.0%` of supply) | `3,497,325 vIOTA` (`19.9%` of supply) | — |

*(Note: `iotax_getTotalSupply` fails for both LSTs because supply lives inside their shared metadata objects; `fetch_snapshot.py` already reads both cleanly in `0 SU`. Launch-date correction matters: `vIOTA` launched Feb 2, 2026 — assuming Genesis overstates its age by 272 days!)*

**Cost to Add:** Holder counts for **all 5 DeFi tokens** (`stIOTA`, `vIOTA`, `iBTC`, `VUSD`, `USDT0`) in a single query = **`813 SU` (`791 ms`)**. Implied APY vs. native staking = **`0 SU`**. *(Note: `iota.balance_changes` counts wallet-owned objects, excluding coins locked inside shared Move vaults/AMM pools — label clearly as `"Unique Wallet Holders"`!)*

---

### 1.4 `USDT0` LayerZero OFT Bridge Flows (`623 SU`!)

- **Schema Verified (`iota.events`):** Package **`0xe6a11eb6a514b5510d731e5ed9d8e9294bcaad3b4696fa5d45406d11560b5902`**, module `oft`:
  - **`OFTReceivedEvent`** (Inbound Mint / Bridge IN): fields `amount_received_ld` (6 decimals), `src_eid`, `to_address`, `guid`.
  - **`OFTSentEvent`** (Outbound Burn / Bridge OUT): fields `amount_sent_ld` (6 decimals; note `amount_received_ld` is ALSO present on `OFTSentEvent` — **filter strictly by `type`!**), `dst_eid`, `from_address`, `guid`.
  - First bridge activity: `2026-04-07` (`OFTSent`), first inbound mint: `2026-09-17` (`OFTReceived`).
- **Source / Destination Chain Breakdown (`usdt0_oft_eids`, `623 SU`):** **100.0%** of all bridge volume connects to LayerZero **EID `30101` = Ethereum Mainnet**!
- **Exact Reconciled Bridge Netflows (Complete UTC Days through `2026-12-21`):**

| Window | Bridge IN (`OFTReceived`) | Bridge OUT (`OFTSent`) | **Net Bridge Flow (USD)** |
| :--- | ---: | ---: | ---: |
| **30D** (`Nov 22–Dec 21`) | `207 TX` · **`$798,119.84`** | `128 TX` · `$39,141.67` | **`+$758,978.17`** |
| **90D** (`Sep 23–Dec 21`) | `884 TX` · **`$1,813,960.97`** | `463 TX` · `$86,672.96` | **`+$1,727,288.01`** |
| **ALL** (through Dec 21) | `888 TX` · **`$1,813,962.34`** | `470 TX` · `$86,673.06` | **`+$1,727,289.28`** |

- **Reconciliation Proof:** Live Dec 22 OFT supply = **`$1,730,672.02`** (difference of **`$3,382.74`** = partial UTC day `2026-12-22`!).
- **Largest Single Day (30D):** `2026-12-17` saw **`$206,320.55`** bridged IN across `21 TX`!
- **Wallet Holders (`> 0` / non-dust):** `73` / `50` (`98.5%` of total `USDT0` supply sits in REAL Markets' two collateral vaults!).

---

### 1.5 Echo Protocol `iBTC` (`209 SU`)

- **Coin Type:** `0x387c459c5c947aac7404e53ba69541c5d64f3cf96f3bc515e7f8a067fb725b54::ibtc::IBTC` (**10 decimals**).
- **Live Total Supply (`0 SU`):** **`0.0382333478 iBTC`** (`~$1,728` at `$45,196` BTC).
- **Holders (`iota.balance_changes`):** **`87`** wallets `> 0` (`64` non-dust). **`0.014330 iBTC` (`37.5%`)** is locked in Virtue's `iBTC` vault.
- **Historical Bridge Events (`209 SU`):** `42` `TokenTransferClaimed` (`2025-08-25` → **`2026-05-14`**), `17` `TokenWithdrawEvent` (`2025-08-25` → **`2026-01-08`**).
- **Operational Alert:** **`bridge::EmergencyOpEvent: {"frozen": true}`** fired on **`2026-05-21 12:37:16 UTC`** (followed by committee rotation `2026-05-22`). **Bridge has been frozen for 7 months!** (And on Pools Finance `stIOTA/iBTC`, TVL is just `$97.23`.)

---

### 1.6 Emerging Protocols (`CPLP` / Cyberperp, `Baldur`, and DefiLlama Check)

1. **`CPLP` = Cyberperp Native Move Perpetuals DEX (MAJOR DISCOVERY!):**
   - **Active Package (`v2`):** `0xfdccf09798b9265b5a774c2ecbe65a54dbd62ebd0f7645c35d53a2d0d9e9cf21` (**`6,975 TX` all-time**, **`166 TX` / 30D**, active `2025-07-14` → `2026-12-22`).
   - **Legacy Package (`v1`):** `0x9ce7f6e1575d59241a4e9d8029ed527ec01e867bfb8639698c483b5757bcd079` (**`8,771 TX` all-time**, `0 TX` / 30D, `2025-10-23` → `2026-09-21`).
   - **Proof:** Exact Move struct is **`CPLP`** (`CyberLP`, Cyberperp's multi-asset liquidity pool token) with pairs `BTC_USD`, `ETH_USD`, `IOTA_USD`, Pyth VAA oracle integration, `delegates`, `referral`, `rewards_manager`, and live shared pool **`0x2c90b7d4...` (`LiquidityPool<VUSD>`, `withdraw_fee = 1000`, `deposit_fee = 0`)**. Note: **DefiLlama already lists `Cyberperp` on IOTA with `tvl: $0`!** Total combined history: **`15,746 TX`**.
2. **`Baldur` (`0x96a8c7acc7e6d0c0273989df62ae45de67a26171edac92b76a2dd761202c470d`):**
   - Newly published **`2026-12-20 17:02:55 UTC`** (**`1 TX`** so far: `baldur::create_pool`).
   - Move modules (`baldur`, `valuation`) reveal a **pooled/slot-based validator staking wrapper** (`ActRate`, `Deposited`, `Exited`, `PartialUnstaked`, `Slot`, `ValidatorChanged`, `stake`, `unstake_partial`, `exit_slot`, `withdraw`, `app_fee_shares`). **Status:** Early prototype — monitor on Watchlist (Tier 2).
3. **Other DefiLlama IOTA Entries Checked:** `Gamma`, `SYMMIO`, `WAGMI`, `Velocimeter V4`, `Graphene`, `MagicSea AMM/LB`, `Deepr Finance`, `IOLEND` all show `None` on IOTA L1 (legacy **IOTA EVM** deployments being sunset Jan 31, 2027). **Zero other live native Move DeFi protocols** appeared via `search_web` or DefiLlama.

---

## 2. IOTA TX & Network Economics

### 2.1 Active Senders & New Senders Cohort (`27,571 SU` total for All-Time + 30D Daily)

| Metric | All Fee-Paying PTBs | Non-HFT PTBs | Honesty / Interpretation Note |
| :--- | ---: | ---: | :--- |
| **All-Time Unique Senders** (`2025-05-05..2026-12-21`) | **`5,072,059`** | `5,071,706` | Includes 2025 mint/farming waves & enterprise credential recipients |
| **90D Active Senders** | `190,926` | `190,575` | `186,131` (`97.5%`) first seen within 90D |
| **30D Active Senders** | **`52,934`** | **`52,694`** | **`50,651` (`95.7%`) first seen within 30D** |
| **7D Active Senders** | `8,336` | `8,196` | Steady core + TuringCerts batch waves |
| **Typical Non-Batch Daily Active (`dau_non_hft`)** | `273–442 / day` | `247–415 / day` | e.g., Dec 12–13, Dec 18–21 |
| **Batch Spike Days (Dec 14, 16, 17)** | `3,518–3,737 / day` | `3,479–3,711 / day` | **95% (`10,153` wallets) = TuringCerts v2 sponsored credential wallets!** |

> **CRITICAL TRANSPARENCY GUARDRAIL:** Query `dec_14_17_new_sender_driver` (`3,026 SU`) proved that **`10,153` of ~`10,700` new senders** during the Dec 14/16/17 spikes were **gas-sponsored by TuringCerts v2 (`0x74b83123...` / `0x6d5366a9...`)**. Any dashboard chart of Active/New Wallets **MUST split** `(a) TuringCerts-Sponsored Recipient Wallets` vs. `(b) All Other Active/New Wallets (~250–450/day, ~100–220 new/day)` so visitors get institutional truth instead of inflated "wallet growth".

---

### 2.2 Gas-Sponsored TX % — Exact Schema & Per-Project Breakdown (`8,085 SU`)

- **Exact Sentio `iota.transactions` Columns Verified:**
  - `sender` (String) and `gas_owner` (String) — **`sender != gas_owner`** equals **`is_sponsored_tx = 1`** to the **exact single transaction on every single day** (`33,816,291 == 33,816,291` in trailing 30 complete UTC days!).
- **Headline Network Gasless Share:**
  - **30D Complete UTC:** **`99.62%`** (`33,816,291 / 33,946,360` fee-paying PTBs!)
  - **All-Time Complete UTC:** **`82.58%`** (`67,530,969 / 81,777,826` fee-paying PTBs!)
  - **Pre-30D Historical:** `70.49%` (`33,714,678 / 47,831,466` — surged as REAL Markets & TuringCerts v2 scaled!)

**Per-Project 30D Gasless & Success Rates (Complete UTC `2026-11-22..2026-12-21`):**

| Protocol / Project | 30D TXs | Gas-Sponsored TXs | **Gasless %** | TX Success % | Unique Senders | Median Gas (`IOTA`) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| **TuringCerts** *(RW)* | `155,979` | `155,979` | **`100.00%`** | `100.00%` | `46,653` | `0.001` |
| **TWIN Era 2** *(RW)* | `1,906` | `1,906` | **`100.00%`** | `100.00%` | `1` | `0.001` |
| **Orobo (EU DPP)** *(RW)* | `83` | `83` | **`100.00%`** | `100.00%` | `1` | `0.001` |
| **IOTA Trade Finance** *(RW)* | `59` | `59` | **`100.00%`** | `100.00%` | `1` | `0.001` |
| **IncucaiID (Argentina)** *(RW)* | `21` | `21` | **`100.00%`** | `100.00%` | `15` | `0.001` |
| **Salus v2 (DWR NFT)** *(RW)* | `5` | `5` | **`100.00%`** | `100.00%` | `2` | `0.001` |
| **REAL Markets (HFT)**\* | `31,386,003` | `31,385,792` | **`100.00%`** | `98.95%` | `252` | `0.002` |
| **`USDT0` LayerZero OFT** | `335` | `121` | **`36.12%`** | `100.00%` | `77` | `0.001` |
| **Jumbo Block** *(M2M self-paid)* | `1,450` | `0` | `0.00%` | `100.00%` | `1` | `0.001` |
| **Siemens / ifak** *(pilot)* | `18` | `0` | `0.00%` | `100.00%` | `1` | `0.001` |
| **ObjectID** *(ops)* | `14` | `0` | `0.00%` | `100.00%` | `1` | `0.001` |
| **Pools Finance** *(DeFi)* | `2,077` | `0` | `0.00%` | `98.89%` | `162` | `0.001` |
| **Virtue Money** *(DeFi)* | `57` | `0` | `0.00%` | `100.00%` | `11` | `0.002` |
| **IOTA Names (`.iota`)** | `37` | `0` | `0.00%` | `100.00%` | `7` | `0.001` |
| **IOTA Punks** *(NFT relayer)* | `13,293` | `0` | `0.00%` | `100.00%` | `1` | `0.001` |

*\*Probe used core exchange packages; production SQL MUST pull the complete RM companion package list dynamically from `registry/entities.yaml` so zero companion oracle/math TXs fall into `other_ptb`.*

---

### 2.3 Monthly Move Package Deployments Since Genesis (`9,085 SU`)

Complete UTC months `2025-05` through `2026-12` (partial Dec 22 excluded):
- **All-Time Total (`20` months):** **`933`** publish TXs (**`868` succeeded = `93.0%`**), comprising **`61` Salus batch packages** + **`872` non-Salus deployments**!
- **Peak Builder Months:** **`2025-07`** (`123` pkgs, `19` deployers — post-Genesis launch wave), **`2026-05`** (`113` pkgs, **`63` unique deployers** — hackathon/builder peak!), **`2025-10`** (`77` pkgs, `23` deployers), **`2026-03`** (`72` pkgs, `22` deployers).
- **Trailing Quarter:** `2026-09`: `36` (`9` dep.) · `2026-10`: `7` (`6` dep.) · `2026-11`: `40` (`12` dep., incl. `1` Salus v2) · `2026-12` (through Dec 21): `22` (`11` dep.).

*(Full monthly table verified in `sentio_probe_1.json`; `publish_count = 1` per TX across all 933 rows.)*

---

### 2.4 TX Success Rate, Median / P95 Gas Fee & Avg / Peak Daily TPS (`7,262 SU` + `16,506 SU`)

| Metric | Trailing 30 Complete UTC Days | All-Time (`596` Complete Days, Genesis → Dec 21) |
| :--- | ---: | ---: |
| **Total TX (incl. 0-fee Consensus)** | `90,686,848` | `1,141,418,470` |
| **Fee-Paying PTBs** | `33,946,360` | `81,777,826` |
| **PTB TX Success Rate (`status = 'success'`)** | **`99.03%`** (`33,615,867 / 33,946,360`) | **`99.39%`** (`81,281,396 / 81,777,826`) |
| **Avg Daily Total TPS** *(incl. Consensus)* | **`34.99 TPS`** | `22.17 TPS` |
| **Peak Daily Total TPS** | **`39.79 TPS`** (`3,437,872 TX` on **`2026-12-21`**) | **`39.79 TPS`** (`2026-12-21`) |
| **Avg Daily Fee-Paying PTB TPS** | **`13.10 TPS`** | `1.59 TPS` |
| **Peak Daily Fee-Paying PTB TPS** | **`17.92 TPS`** (`1,548,718 TX` on **`2026-12-21`**) | **`17.92 TPS`** (`2026-12-21`) |
| **Median Computation Gas / PTB** | **`0.002 IOTA`** (`$0.000047`) | — *(add quantile to Query 1A if wanted)* |
| **P95 Computation Gas / PTB** | `0.002 IOTA` (`Dec 1–16`) → **`0.004 IOTA`** (`$0.000094`, **`Dec 18–21`** post-RM `v7`!) | — |
| **Median Net Gas / PTB** *(incl. storage rebate)* | **`0.002 IOTA`** (`$0.000047`) | — |
| **P95 Net Gas / PTB** | `0.002–0.004462 IOTA` (`$0.000047–$0.000105`) | — |

*(Note: Enterprise/DeFi median gas is **`0.001 IOTA` = `$0.000024`**, while HFT RM `v7` bumped global P95 from `0.002` to `0.004 IOTA` and pushed global TX success rate from `99.4%` → `97.7%` on Dec 18–21 — likely order cancellations/slippage/stale-oracle reverts inside high-speed matching!)*

---

## 3. Ecosystem & Decentralization

### 3.1 `IOTA Names` (`.iota`) — Live Registry Stats (`820 SU` Total!)

Package: `0x6d2c743607ef275bd6934fe5c2a7e5179cca6fbd2049cfa79de2310b74f3cf83` (Registry object `0xa14e5d0481a7aa346157078e6facba3cd895d97038cd87b9f2cc24b0c6102d75`).
- **Active `.iota` Names:** **`441`** (`442` `NameRecordAddedEvent` − `1` `NameRecordRemovedEvent` on `2026-07-03`).
- **Direct User Registrations (`payment::register`):** **`298`** TXs (+ `5` `admin::register_names` batch TXs accounting for the rest).
- **Renewals (`payment::renew`):** **`183`** renewal TXs (`193` calls)!
- **Usage Activity:** **`861`** `TargetAddressSetEvent`, **`234`** `ReverseLookupSetEvent` (`30` unset), **`13`** `UserDataSetEvent` (`3` unset).
- **Monthly Registration Trend (2026):** `Jan`: **`143`** · `Feb`: **`112`** · `Mar`: `30` · `Apr`: `47` · `May`: `16` · `Jun`: `17` · `Jul`: `17` (`-1` removed) · `Aug`: `13` · `Sep`: `27` · `Oct`: `4` · `Nov`: `2` · **`Dec` (through Dec 21): `14`** *(rebound!)*.
- **Cost:** **`408 SU`** (monthly events) + **`412 SU`** (move_calls registrations/renewals) = **`820 SU` (`0.43s`)**!

---

### 3.2 Historical Validator Nakamoto Coefficient & Top-5 Stake Share (`0 SU`!)

**Verified in `data/snapshot.json`:** `staking_and_decentralization.validator_history` **ALREADY stores 113 completed epochs** (`Epoch 1` = `2025-05-06` through `Epoch 595` = `2026-12-21`) across **76 historical/active validators**! Zero extra API calls or Sentio credits needed — compute in pure Python!

*(Term note: **Nakamoto Coefficient** = minimum number of top validators needed to control strictly `>33.3%` [consensus halt threshold] or `>50%` of stake/voting power. Higher = more decentralized. **HHI** = Herfindahl-Hirschman concentration index; lower = more evenly distributed.)*

| Epoch (Date UTC) | Active Validators | Total Stake (`IOTA`) | Nakamoto `33%` (Stake) | Nakamoto `50%` (Stake) | **Top-5 Stake Share** | Top-10 Share | HHI |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Ep 1** (`2025-05-06`, Genesis) | 13 | `741.08M` | `4` | `5` | **`51.22%`** | `88.43%` | `858.5` |
| **Ep 64** (`2025-07-08`) | 52 | `2,113.99M` | `5` | `8` | `37.34%` | `58.78%` | `453.0` |
| **Ep 190** (`2025-11-11`) | 70 | `2,305.16M` | `7` | `12` | `28.77%` | `45.10%` | `301.3` |
| **Ep 351** (`2026-04-21`) | 71 | `2,449.06M` | `7` | `13` | `28.10%` | `44.32%` | `294.9` |
| **Ep 519** (`2026-10-06`) | 62 | `2,384.54M` | `6` | `11` | `31.99%` | `46.54%` | `362.0` |
| **Ep 591** (`2026-12-17`) | 60 | `2,433.39M` | **`6`** | `12` | **`30.50%`** | `46.26%` | `360.2` |
| **Ep 592–595** (`Dec 18–21`) | 60 | **`2,171–2,174M`** | **`8`** *(temp!)* | `13` | **`25.18%`** | `42.26%` | `290.5` |
| **Live Ep 596** (`2026-12-22` RPC) | 60 | **`2,439.18M`** | **`6`** *(VP: **`7`**)* | `11` *(VP: **`12`**)* | **`32.69%`** *(VP: **`29.39%`**)* | — | — |

**Bonus Live Event Discovery (Critical Context!):**  
Between **Epoch 591 (`Dec 17`)** and **Epoch 596 (`Dec 22`)**, a single massive delegator unstaked **`262.78M IOTA` from `Kiln`** (`276.17M` → `13.39M`) — causing the temporary 4-epoch dip in total stake (`2.17B`) and spike in Nakamoto (`6` → `8`) — and **`265.02M IOTA` re-staked into `Luganodes`** in Epoch 596 (`65.76M` → **`330.78M IOTA`**, `13.56%` stake, **voting power capped at `10.00%`** = `1000/10000`!). **Always append the live RPC current epoch (`Ep 596`)** and note the voting-power cap! *(Note: `validator_history` records stake per validator, not historical capped `votingPower`, so label the historical line strictly `"Stake Nakamoto (33%)"` and overlay `"Live Voting-Power Nakamoto = 7"`.)*

---

### 3.3 KuCoin Dec 15 `20.00M IOTA` Cold-Wallet Lead (`0xe333663e...`) — **`VERIFIED`**

- **Address:** `0xe333663e52ee372055b2b2ecf895636b998fb2e3a5fc768c8c2ff2a7299c945a`
- **Live RPC Balance (`2026-12-22`):** **`20,000,082.9881168 IOTA`** across `6` coin objects (`0` staked, `0` timelocked, `0` other tokens).
- **VERDICT: `VERIFIED` — KuCoin Cold Custody Wallet (`#4`)** (Confidence: **Cryptographically Proven**, `612 + 2,824 = 3,436 SU`!).

**Complete All-Time On-Chain Transaction Ledger (6 of 6 TXs EVER — zero external counterparties!):**

| # | Timestamp (UTC) | Digest | Sender | Balance Flows (`IOTA`) | Proof Significance |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **1** | `2026-12-10 07:49:18` | `GK43GcTb4xMc...` | **KuCoin #3** (`0xc2e0c96a...`) | KuCoin #3 `-100.003` → `0xe333663e...` **`+100.00`** | Initial test deposit from verified KuCoin PoR wallet #3 |
| **2** | `2026-12-10 11:42:39` | `oAKrEK5qYVit...` | `0xe333663e...` | `0xe333663e...` `-5.003` → **KuCoin #2** (`0x96af1639...`) **`+5.00`** | Return-key verification test #1 to KuCoin #2 |
| **3** | `2026-12-11 07:13:19` | `JD61P9kvGtTB...` | `0xe333663e...` | `0xe333663e...` `-10.003` → **KuCoin #2** **`+10.00`** | Return-key verification test #2 to KuCoin #2 |
| **4** | `2026-12-11 08:17:39` | `Bag81vLy7dvz...` | `0xe333663e...` | `0xe333663e...` `-1.003` → **KuCoin #2** **`+1.00`** | Return-key verification test #3 to KuCoin #2 |
| **5** | `2026-12-11 09:38:18` | `sMYAQN4oWL79...` | `0xe333663e...` | `0xe333663e...` `-1.003` → **KuCoin #2** **`+1.00`** | Return-key verification test #4 to KuCoin #2 |
| **6** | **`2026-12-15 21:42:19`** | **`Enc7wGB3ie7g...`** | **KuCoin #2** (`0x96af1639...`) | **KuCoin #2 `-20,253,312.15`** → **`0xe333663e...` `+20,000,000.00`** + **KuCoin #3 `+253,312.15` CHANGE!** | **Definitive same-TX change-address proof!** Exact round `20.00M IOTA` cold transfer + exact remainder routed straight back to KuCoin #3! |

**Action for `registry/cex_wallets.yaml` (next pipeline wave):** Add `0xe333663e...` under `kucoin` as `"KuCoin #4 (Cold — Verified On-Chain Change Proof; Pending DefiLlama PoR Sync)"`, immediately restoring KuCoin tracked balance (`20.05M` → `40.05M IOTA`) and eliminating the fake `-20.00M` Dec 15 outflow!

---

### 3.4 `IOTA Foundation gate`, `GreenQubyte` & `Seedlot`

| Project / Contract | Verified Full 64-Hex Address(es) | TX / Activity (Complete UTC) | Live Verified Description |
| :--- | :--- | :--- | :--- |
| **`IOTA Foundation gate`** | Package: `0xa37ada8e851a6074494f8b653405dfac3e2c1b88bd37a486eb0a0e5b148027a7`<br>Shared Obj: `0x8569e38e05aedb137919fa5258d8d258d5eeaf8fc051efeef39d0d5d0f9e4b90`<br>Treasury: `0x52b00133...` · Admin: `0xde5e7364...` | **`82 TX`** (`140` calls, `2026-12-16`→`2026-12-22`, active today!) | Admin-gated cross-chain claim/payout contract (`create`, `fund`, `submit_claim`, `approve`, `reject`, `reinstate`, `ChainConfig`). Both `treasury` and `admin` funded directly by Foundation Ops (`0x2c906c6d...`). **Live state (`0 SU`):** **`81` approved claims (`355,707.99 IOTA`)**, `0` rejected, **`292,364.01 IOTA` remaining reserve** (`648,072 IOTA` total funded). Consistent with cross-chain / EVM recovery payouts (keep label neutral until Foundation publishes an official announcement). |
| **`GreenQubyte`** | Sender on `IOTA Notarization` (`0x909ce9dc...`):<br>`0x5a335b7d9e4a868b747ec18c78113f049435ece8062cad79dc4f9400e0c5510d` | **`14 TX`** (`2026-10-09` → `2026-12-17`) | Decentralized research-data provenance platform (`greenqubyte.com`). Client-side SHA-256 hashing + `did:web:greenqubyte.com` Ed25519 signatures + Merkle-tree rollups anchored to IOTA Mainnet (first TX matches public Oct 9, 2026 launch date verbatim!). Labels notarizations `"greenqubyte notarization"`. |
| **`Seedlot`** | Core pkg: `0x6fa1ad63484171db9383511b3ab440e5c2bdd53eff792c1d2806a5345d1b5c79`<br>Hierarchies sponsor: `0xf67025a4979d8be4cf201a692b894849d85c92bbdb5159ad9bfccf0a8369723c` | **`398` sponsored TXs** across 4 senders (`2026-04-19` → `2026-04-22`) | Agricultural/coffee direct-trade supply-chain & harvest provenance (`seedlot.io`, `laketoba.seedlot.io`). 14 Move modules covering `collective`, `lot` (KML/MASL geo-bounds), `produce_token` (`BagRegistry`), `certifications` (`CuppingScore`, Fairtrade/Organic/Rainforest/UTZ), `audit`, `identity` (`FederationInfo`), `stake` (`InvestmentTranche`), and `usdc`. Sponsor `0xf67025a4...` already registered in `entities.yaml`! |

---

## 4. Prioritized Roadmap: Tier 1 (Implement Now) vs. Tier 2 (Backlog)

### 4.1 Tier 1 Shortlist — High Impact, Ultra-Low SU (`+57.5k–73.0k SU/run`)

| # | Feature / Metric | Source | Measured SU | Latency | Impact | Target Snapshot Path |
| :-: | :--- | :--- | ---: | ---: | :--- | :--- |
| **T1-1** | **Historical Validator Nakamoto (33%/50%), Top-5/Top-10 Stake Share & HHI (113 epochs + Live Ep 596)** | Local `snapshot.json` Python post-processing | **`0 SU`** | `<5 ms` | Shows decentralization trajectory + live Kiln→Luganodes event | `staking_and_decentralization.decentralization_history` |
| **T1-2** | **Virtue StabilityPool TVL & Positions + Vault CR/IR/MCR/Cap + `VUSD` Peg & Incident Overhang** | Direct RPC/GraphQL + top-holder query (`612 SU`) | **`612 SU`** *(core RPC = `0 SU`)* | `0.5 s` | Fixes `$5.12M` `VUSD` mirage, surfaces `$333.5k` SP & `88%` `iBTC` CR | `defi_and_bridges.direct_rpc_protocols.virtue.stability_pool` + `.vusd_peg_audit` |
| **T1-3** | **Pools Finance All-14-Pool MTM Reserves + 30D Swap Count, Swappers & USD Volume** | GraphQL (`0 SU`) + Sentio `::amm_swap::SwapEvent` | **`610 SU`** | `0.4 s` | First real native DEX volume (`$68.5k` / `2,659` swaps) & exact `VUSD` depeg | `defi_and_bridges.pools_finance_rpc_audit.swap_volume_30d` |
| **T1-4** | **`USDT0` LayerZero OFT Bridge Flows (`30D`/`90D`/`ALL`, Daily Netflow, EID `30101` Ethereum)** | Sentio `iota.events` (`OFTReceived`/`OFTSent`) | **`623 SU`** | `0.4 s` | Live cross-chain stablecoin inflow story (`+$1.73M` net!) | `defi_and_bridges.usdt0_bridge_flows` |
| **T1-5** | **DeFi & LST Token Holders (`stIOTA`, `vIOTA`, `VUSD`, `iBTC`, `USDT0`) + Echo `iBTC` Frozen Status + LST APY** | Sentio `balance_changes` (`813`) + `iBTC` events (`209`) + Python APY (`0`) | **`1,022 SU`** | `0.9 s` | Exposes `iBTC` frozen bridge alert & true `vIOTA` vs `stIOTA` vs native APY | `defi_and_bridges.token_holders_and_alerts` + `swirl/tokenlabs.implied_apy_pct` |
| **T1-6** | **`IOTA Names` (`.iota`) Active Count, Monthly Regs, Renewals, Target/Reverse Lookups** | Sentio `iota.events` (`408`) + `iota.move_calls` (`412`) | **`820 SU`** | `0.4 s` | Core ecosystem identity adoption (`441` active, `183` renewals) | `ecosystem_directory.iota_names_stats` |
| **T1-7** | **Emerging Protocols (`CPLP`/Cyberperp v1+v2, `IF gate`, `Baldur`)** | Sentio `move_calls` (`816`) + RPC `Gate` obj (`0 SU`) | **`816 SU`** | `0.7 s` | Surfaces Cyberperp (`15.7k TX`), IF `gate` (`81` claims / `292k IOTA` reserve) | `defi_and_bridges.emerging_protocols` |
| **T1-8** | **30D Daily TX Economics (Success %, Median/P95 Gas `IOTA` & USD, Avg/Peak TPS, Gasless %)** | Sentio `iota.transactions` (30D scalar scan) | **`7,262 SU`** | `7.0 s` | Core network health + gasless UX (`99.62%`) + `$0.000047` median fee | `sentio_historical.tx_economics_30d` |
| **T1-9** | **Per-Project 30D Gasless UX Rates (Real-World vs. HFT vs. DeFi vs. Bridges)** | Sentio `iota.transactions` (30D, dynamic registry lists) | **`8,085 SU`** | `8.0 s` | IOTA's #1 enterprise killer feature (`100%` gasless RW apps!) | `sentio_historical.gasless_by_entity_30d` |
| **T1-10** | **Monthly Move Package Deployments Since Genesis (`publish_count > 0`, incl. Salus split & deployers)** | Sentio `iota.transactions` (`is_system_tx = 0`) | **`9,085 SU`** | `9.0 s` | Builder momentum since May 2025 (`933` total / `872` non-Salus) | `sentio_historical.monthly_move_publishes` |
| **T1-11** | **Active & New Senders Cohorts (`ALL`/`90D`/`30D`/`7D` + Daily 30D, Split Excl. TuringCerts)** | Sentio `iota.transactions` (2 lean queries) | **`27,571 SU`** | `27.1 s` | Honest wallet adoption without TuringCerts recipient inflation | `sentio_historical.sender_cohorts` |
| **T1-12** | **All-Time TX Economics Summary (Avg/Peak TPS, Peak Day, All-Time Success %, All-Time Gasless %)** | Fold into existing Query 1A (`daily_system_totals_genesis`) *(or standalone)* | **`~1,000 SU`** *(standalone `16,506 SU`)* | `+0.5 s` | Avoids duplicate full-table scan while adding peak-TPS & all-time success % | `sentio_historical.tx_economics_all_time` |
| — | **Registry Quick-Wins (Zero SU Extra!)** | `registry/cex_wallets.yaml` (`KuCoin #4` `0xe333663e...`) + `entities.yaml` (`Cyberperp/CPLP`, `GreenQubyte`, `IF gate`) | **`0 SU`** | — | Fixes Dec 15 KuCoin `-20M` false outflow + attributes `15.7k` Cyberperp TXs | `registry/*.yaml` |
| | **TIER 1 COMBINED ADDITION** | | **`~57,506 SU`** *(folded)* / **`73,012 SU`** *(standalone)* | **`~55–72 s`** | **Total snapshot = `~249k–264k SU/run` (`<= 0.132%` of 200M/mo)** | |

### 4.2 Tier 2 Backlog — Future Enhancements (Defer Until Needed)

| # | Idea | Why Defer (Tier 2) | Est. SU / Effort |
| :-: | :--- | :--- | :--- |
| **T2-1** | **All-Time Daily Pools Finance Swap Volume Chart (180D/ALL)** | 30D volume (`$68.5k`) gives strong context; historical multi-pool USD requires historical `IOTA` & `VUSD` spot prices | `~1,500–2,500 SU` + price archive |
| **T2-2** | **Daily `stIOTA` / `vIOTA` Historical Exchange-Rate & APY Curve** | No clean `RateUpdated` event index verified across upgrades; start storing daily snapshots from today forward in `data/` | `0 SU` forward / event audit |
| **T2-3** | **Full `IOTA Names` Live Expiration Histogram & Subdomain Analytics** | Requires walking dynamic fields on `0xa14e5d04...` or decoding all 442 `NameRecordAddedEvent` + 193 `renew` events | `~800 SU` + medium parser |
| **T2-4** | **Staked-Adjusted Glassnode Holder Cohorts (`Liquid + StakedIota`)** | Requires periodic RPC stake enumeration across top wallets (not in `iota.balance_changes`), high RPC call count | `0 SU`, high RPC latency |
| **T2-5** | **All-Time `90D`/`180D` Daily Gasless & Success-Rate Curves** | Adding `countIf(status='success')` & `countIf(is_sponsored_tx=1)` into Query 1A is cheap (`~1k SU`), but median/P95 gas quantiles over 1.1B rows should stay 30D | `~20k+ SU` if quantiles over ALL |
| **T2-6** | **Automated CEX Cold-Wallet Rotation Detector (`>= 5M IOTA` → new wallet)** | High value for ops hygiene (would have auto-caught KuCoin `0xe333663e...`!); combine with `0xaa4d51f0...` (`53.8M`) forensic review | `~1,500 SU` |
| **T2-7** | **`Baldur` Staking Pool Tracker (if TVL/TX grows)** | Only `1 TX` published Dec 20, 2026 — watch passively on Unattributed Radar | `0 SU` until traction |
| **T2-8** | **Per-Protocol `IOTA` USD Fee Revenue (Token-Terminal Style)** | Trivially derivable client-side (`gas_burned_iota * spot_price_usd`) once spot price exists; historical USD fee series needs daily `IOTA/USD` history | `0 SU` + daily price feed |

---

## 5. Copy-Paste-Ready Implementation Spec for `data-pipeline-2`

All SQL queries below are **tested verbatim against live Sentio ClickHouse (`iota.*`)** with `User-Agent: iota-analyzer/1.0 (+https://github.com/iota-analyzer)` and exclude today's partial UTC day (`toDate(timestamp) < toDate(now())`).

### T1-1: Historical Validator Decentralization (`0 SU` — Pure Python)

Compute directly from existing `staking_and_decentralization.validator_history` (`epochs`, `by_validator`) and append live `staking_and_decentralization.validators` (`Ep 596`):

```python
# Recommended target: staking_and_decentralization["decentralization_history"]
# Each row: { epoch, date_utc, active_validators, total_staked_iota,
#             nakamoto_33_stake, nakamoto_50_stake, top1_pct, top3_pct,
#             top5_pct, top10_pct, hhi, is_live_epoch }
# Important note: historical rows measure STAKE Nakamoto (GraphQL lacks historical
# votingPower caps); include live_voting_power_nakamoto_33 & live_voting_power_top5_pct
# from current RPC epoch alongside `is_live_epoch: true`.
```

### T1-2: Virtue StabilityPool + Vault Risk Params (`0 SU` RPC + `612 SU` Top Holders)

- **Direct RPC (`iota_getObject` with `{"showContent": True}`):**
  - StabilityPool v1: `0x6101272394511caf38ce5a6d120d3b4d009b6efabae8faac43aa9ac938cec558` → read `fields.vusd_balance.fields.value / 1e6`, `fields.position_table.fields.size`, `fields.fee_rate.fields.value / 1e9 * 100`, `fields.rebate_rate.fields.value / 1e9 * 100`.
  - Existing 4 Vault objects (`VIRTUE_VAULT_SPECS` already fetched!) → additionally parse `limited_supply.fields.limit / 1e6` (`cap_usd`), `interest_rate.fields.value / 1e18 * 100` (`interest_rate_pct`), `min_collateral_ratio.fields.value / 1e9 * 100` (`min_cr_pct`), `position_table.fields.size` (`positions`), and compute `cr_pct = value_usd / vusd_minted_usd * 100`.
- **Sentio SQL (`vusd_top10_holders`, `612 SU`, `511 ms`):**
```sql
SELECT
    owner_address,
    round(sum(toFloat64(coalesce(amount_number, toInt256OrZero(amount)))) / 1e6, 2) AS bal_vusd,
    count() AS rows,
    toString(min(timestamp)) AS first_ts,
    toString(max(timestamp)) AS last_ts
FROM iota.balance_changes
WHERE coin_type = '0xd3b63e603a78786facf65ff22e79701f3e824881a12fa3268d62a75530fe904f::vusd::VUSD'
  AND toDate(timestamp) < toDate(now())
GROUP BY owner_address
ORDER BY bal_vusd DESC
LIMIT 10;
```
- **JSON fields:** `defi_and_bridges.direct_rpc_protocols.virtue.stability_pool` (`object_id`, `vusd_balance_face_usd`, `vusd_balance_mtm_usd`, `positions_count`, `fee_rate_pct`, `rebate_rate_pct`) + `vusd_supply_reconciliation` (`treasury_cap_supply_usd`, `active_vault_debt_usd`, `incident_wallet_address`, `incident_wallet_vusd_usd`, `amm_spot_price_usd`).

### T1-3: Pools Finance 30D Swap Volume (`610 SU`, `393 ms`)

```sql
SELECT
    JSONExtractString(fields, 'pool_id') AS pool_id,
    count() AS swaps_30d,
    uniqExact(JSONExtractString(fields, 'sender')) AS unique_swappers_30d,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_a_in'), '"')))) AS sum_a_in_raw,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_a_out'), '"')))) AS sum_a_out_raw,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_b_in'), '"')))) AS sum_b_in_raw,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_b_out'), '"')))) AS sum_b_out_raw
FROM iota.events
WHERE package_id IN (
    '0xc0d0341970ed92ff0d72f7419b8a812d9a98708dd8078dcc6f9d26c1b9c62332',
    '0xe059cfd1e0154373b34ed3dd40e359600374626cbaa22005635014b511ed5885',
    '0x1e52dffc42ed98909ae942ae766b4f1cc9e1b6d301807f47b9cc867aade71724',
    '0x8426aee08fc77dab031bdc4d29b5d4b48464ce9ad0eb02c4bbaff9cd29f51357'
)
  AND type LIKE '%::amm_swap::SwapEvent'
  AND toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY
  AND toDate(timestamp) < toDate(now())
GROUP BY pool_id
ORDER BY swaps_30d DESC;
```
- **Python volume calculation (zero double-counting):** For each pool, `a_tot = (sum_a_in_raw + sum_a_out_raw) / 10**dec_a`; `vol_usd = a_tot * price_usd[sym_a]` (or `b_tot * price_usd[sym_b]` if `sym_a` unpriced). Store under `defi_and_bridges.pools_finance_rpc_audit.swap_volume_30d` (`total_swaps_30d`, `total_volume_usd_30d`, `by_pool`). Also fix `pools_finance_rpc_audit` to store ALL 14 pools (`fee_pct`, `is_stable`, `peg_deviation_pct` for LST & `VUSD` pools, and `mtm_tvl_usd` vs `par_tvl_usd`).

### T1-4: `USDT0` LayerZero OFT Bridge Flows (`623 SU`, `396 ms`)

```sql
SELECT
    toString(toDate(timestamp)) AS day_utc,
    if(type LIKE '%OFTReceivedEvent', 'in', 'out') AS direction,
    JSONExtractUInt(fields, 'src_eid') AS src_eid,
    JSONExtractUInt(fields, 'dst_eid') AS dst_eid,
    count() AS tx_count,
    round(sum(toFloat64(if(
        type LIKE '%OFTReceivedEvent',
        toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_received_ld'), '"')),
        toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_sent_ld'), '"'))
    ))) / 1e6, 2) AS amount_usd
FROM iota.events
WHERE package_id = '0xe6a11eb6a514b5510d731e5ed9d8e9294bcaad3b4696fa5d45406d11560b5902'
  AND (type LIKE '%OFTReceivedEvent' OR type LIKE '%OFTSentEvent')
  AND toDate(timestamp) < toDate(now())
GROUP BY day_utc, direction, src_eid, dst_eid
ORDER BY day_utc ASC, direction ASC;
```
- **JSON fields:** `defi_and_bridges.usdt0_bridge_flows` (`windows.{30d,90d,all}.{in_tx,in_usd,out_tx,out_usd,net_usd}`, `by_peer_eid` mapping `30101 -> "Ethereum Mainnet"`, `daily_series`). **Critical pitfall avoided:** NEVER sum `amount_received_ld` across `OFTSentEvent`!

### T1-5: DeFi & LST Token Holders (`813 SU`) + Echo `iBTC` Freeze Check (`209 SU`)

```sql
-- Query A: defi_token_holders (813 SU, 791 ms)
WITH bals AS (
    SELECT
        coin_type,
        owner_address,
        sum(toFloat64(coalesce(amount_number, toInt256OrZero(amount)))) AS raw_bal,
        min(timestamp) AS first_ts,
        max(timestamp) AS last_ts
    FROM iota.balance_changes
    WHERE coin_type IN (
        '0x346778989a9f57480ec3fee15f2cd68409c73a62112d40a3efd13987997be68c::cert::CERT',
        '0xe4abf8b6183c106282addbfb8483a043e1a60f1fd3dd91fb727fa284306a27fd::cert::CERT',
        '0x387c459c5c947aac7404e53ba69541c5d64f3cf96f3bc515e7f8a067fb725b54::ibtc::IBTC',
        '0xd3b63e603a78786facf65ff22e79701f3e824881a12fa3268d62a75530fe904f::vusd::VUSD',
        '0x25afeacdd3b0e757ae40aa4b9852261003e1dffeeb37d2c4f2904bb809807ac9::usdt0::USDT0'
    )
      AND toDate(timestamp) < toDate(now())
    GROUP BY coin_type, owner_address
)
SELECT
    coin_type,
    countIf(raw_bal > 0) AS holders_gt0,
    countIf(raw_bal > 1000) AS holders_gt_dust,
    toString(min(first_ts)) AS token_first_seen_utc,
    toString(max(last_ts)) AS token_last_seen_utc
FROM bals
GROUP BY coin_type;

-- Query B: ibtc_bridge_status (209 SU, 173 ms)
SELECT
    type,
    count() AS event_count,
    toString(min(timestamp)) AS first_ts_utc,
    toString(max(timestamp)) AS last_ts_utc,
    argMax(fields, timestamp) AS latest_fields
FROM iota.events
WHERE package_id = '0x387c459c5c947aac7404e53ba69541c5d64f3cf96f3bc515e7f8a067fb725b54'
  AND type IN (
      '0x387c459c5c947aac7404e53ba69541c5d64f3cf96f3bc515e7f8a067fb725b54::bridge::EmergencyOpEvent',
      '0x387c459c5c947aac7404e53ba69541c5d64f3cf96f3bc515e7f8a067fb725b54::bridge::TokenTransferClaimed',
      '0x387c459c5c947aac7404e53ba69541c5d64f3cf96f3bc515e7f8a067fb725b54::bridge::TokenWithdrawEvent'
  )
  AND toDate(timestamp) < toDate(now())
GROUP BY type;
```
- **JSON fields:** `defi_and_bridges.token_holders` (keyed by symbol: `holders_wallet_gt0`, `holders_non_dust`, `first_seen_utc`, `last_seen_utc`), `defi_and_bridges.direct_rpc_protocols.echo_ibtc` (`supply_ibtc`, `supply_usd`, `bridge_frozen`, `frozen_since_utc`, `last_claim_utc`, `last_withdraw_utc`), plus `implied_apy_since_launch_pct` on `swirl` and `tokenlabs`.

### T1-6: `IOTA Names` (`.iota`) Monthly Stats & Renewals (`408 + 412 = 820 SU`)

```sql
-- Query A: iota_names_events_monthly (408 SU, 185 ms)
SELECT
    formatDateTime(toStartOfMonth(timestamp), '%Y-%m') AS month_utc,
    countIf(type LIKE '%NameRecordAddedEvent') AS added,
    countIf(type LIKE '%NameRecordRemovedEvent') AS removed,
    countIf(type LIKE '%TargetAddressSetEvent') AS target_set,
    countIf(type LIKE '%ReverseLookupSetEvent') AS reverse_set,
    countIf(type LIKE '%ReverseLookupUnsetEvent') AS reverse_unset,
    countIf(type LIKE '%UserDataSetEvent') AS user_data_set
FROM iota.events
WHERE package_id = '0x6d2c743607ef275bd6934fe5c2a7e5179cca6fbd2049cfa79de2310b74f3cf83'
  AND toDate(timestamp) < toDate(now())
GROUP BY month_utc
ORDER BY month_utc ASC;

-- Query B: iota_names_calls_summary (412 SU, 249 ms)
SELECT module, function, count() AS calls, uniqExact(digest) AS txs
FROM iota.move_calls
WHERE package = '0x6d2c743607ef275bd6934fe5c2a7e5179cca6fbd2049cfa79de2310b74f3cf83'
  AND toDate(timestamp) < toDate(now())
GROUP BY module, function
ORDER BY txs DESC
LIMIT 20;
```
- **JSON fields:** `ecosystem_directory.iota_names_stats` (`active_names`, `total_registered`, `total_removed`, `user_register_txs`, `admin_register_txs`, `renewal_txs`, `target_address_set_events`, `reverse_lookup_set_events`, `monthly_series`).

### T1-7: Emerging Protocols (`816 SU` + `0 SU` RPC)

```sql
SELECT
    package,
    count() AS calls,
    uniqExact(digest) AS txs_all,
    uniqExactIf(digest, toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY) AS txs_30d,
    toString(min(timestamp)) AS first_seen_utc,
    toString(max(timestamp)) AS last_seen_utc
FROM iota.move_calls
WHERE package IN (
    '0xfdccf09798b9265b5a774c2ecbe65a54dbd62ebd0f7645c35d53a2d0d9e9cf21', -- Cyberperp CPLP v2
    '0x9ce7f6e1575d59241a4e9d8029ed527ec01e867bfb8639698c483b5757bcd079', -- Cyberperp CPLP v1
    '0xa37ada8e851a6074494f8b653405dfac3e2c1b88bd37a486eb0a0e5b148027a7', -- IF gate
    '0x96a8c7acc7e6d0c0273989df62ae45de67a26171edac92b76a2dd761202c470d'  -- Baldur prototype
)
  AND toDate(timestamp) < toDate(now())
GROUP BY package;
```
- Plus `iota_getObject` on `0x8569e38e05aedb137919fa5258d8d258d5eeaf8fc051efeef39d0d5d0f9e4b90` (`0 SU`) for `approved_count`, `rejected_count`, `approved_amount / 1e9`, `reserve / 1e9`.

### T1-8: 30D Daily TX Economics (`7,262 SU`, `7.0 s`)

```sql
SELECT
    toString(toDate(timestamp)) AS day_utc,
    count() AS total_tx,
    countIf(is_system_tx = 0) AS ptb_tx,
    countIf(is_system_tx = 0 AND status = 'success') AS ptb_success_tx,
    countIf(is_system_tx = 0 AND sender != gas_owner) AS gasless_ptb_tx,
    round(quantile(0.5)(if(is_system_tx = 0, gas_used_computation_cost / 1e9, NULL)), 6) AS median_comp_gas_iota,
    round(quantile(0.95)(if(is_system_tx = 0, gas_used_computation_cost / 1e9, NULL)), 6) AS p95_comp_gas_iota,
    round(quantile(0.5)(if(is_system_tx = 0, (toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9, NULL)), 6) AS median_net_gas_iota,
    round(quantile(0.95)(if(is_system_tx = 0, (toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9, NULL)), 6) AS p95_net_gas_iota
FROM iota.transactions
WHERE toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY
  AND toDate(timestamp) < toDate(now())
GROUP BY day_utc
ORDER BY day_utc ASC;
```
- **JSON fields:** `sentio_historical.tx_economics_30d` (`summary.{ptb_success_rate_pct, gasless_ptb_pct, avg_daily_total_tps, peak_daily_total_tps, avg_daily_ptb_tps, peak_daily_ptb_tps, median_comp_gas_iota, median_comp_gas_usd, p95_comp_gas_iota, p95_comp_gas_usd}`, `daily`).

### T1-9: Per-Project 30D Gasless UX Rates (`8,085 SU`, `8.0 s`)

Generate the `multiIf(...)` predicates **dynamically from `registry/entities.yaml` + auto-discovered `packageVersions`** (exact same pattern `fetch_snapshot.py` already uses in Query 1B!) — returning `entity_id, tx_30d, gasless_tx_30d, success_tx_30d, unique_senders_30d, med_gas_iota` over trailing 30 complete UTC days (`is_system_tx = 0`).
- **JSON fields:** `sentio_historical.gasless_by_entity_30d` (list sorted by `tx_30d DESC`, plus `real_world_gasless_pct` & `defi_gasless_pct` rollups). *(Note: can alternatively be merged into existing `entity_senders_sponsored_30d_complete` [28,406 SU] for **~0 extra SU**!)*

### T1-10: Monthly Move Package Deployments (`9,085 SU`, `9.0 s`)

```sql
SELECT
    formatDateTime(toStartOfMonth(timestamp), '%Y-%m') AS month_utc,
    countIf(publish_count > 0) AS publish_txs,
    sum(publish_count) AS packages_published,
    uniqExactIf(sender, publish_count > 0) AS unique_deployers,
    countIf(publish_count > 0 AND status = 'success') AS success_publish_txs,
    countIf(publish_count > 0 AND sender IN (
        '0x4876d3fca2cb61ce39d4f920ad0705f5921995642c69201ee5adfa8f94c34225',
        '0x325aea1b6f6b280cee3173e8e92d79a663cda6f55b62efd1e1d4502b122bd37a'
    )) AS salus_batch_publishes
FROM iota.transactions
WHERE is_system_tx = 0
  AND timestamp >= toDateTime('2025-05-05 00:00:00')
  AND toDate(timestamp) < toDate(now())
GROUP BY month_utc
ORDER BY month_utc ASC;
```
- **JSON fields:** `sentio_historical.monthly_move_publishes` (`total_all_time`, `total_non_salus`, `total_salus_batch`, `success_rate_pct`, `months`).

### T1-11: Active & New Sender Cohorts — Split Excl. TuringCerts (`14,487 + 13,084 = 27,571 SU`)

```sql
-- Query A: sender_cohort_summary (14,487 SU, 14.3 s)
-- Inject full dynamic HFT_PKGS_SQL from registry/entities.yaml + TuringCerts sponsors
WITH per_sender AS (
    SELECT
        sender,
        min(toDate(timestamp)) AS first_day,
        minIf(toDate(timestamp), NOT hasAny(move_calls.package, [<HFT_PKGS>])) AS first_non_hft_day,
        max(toDate(timestamp)) AS last_day,
        maxIf(toDate(timestamp), NOT hasAny(move_calls.package, [<HFT_PKGS>])) AS last_non_hft_day,
        countIf(gas_owner NOT IN (
            '0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4',
            '0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710'
        )) AS non_tc_txs
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate('2025-05-05')
      AND toDate(timestamp) < toDate(now())
    GROUP BY sender
)
SELECT
    count() AS all_time_senders,
    countIf(last_day >= toDate(now()) - INTERVAL 90 DAY) AS active_90d_all,
    countIf(last_day >= toDate(now()) - INTERVAL 30 DAY) AS active_30d_all,
    countIf(last_day >= toDate(now()) - INTERVAL 7 DAY) AS active_7d_all,
    countIf(first_non_hft_day >= toDate('2025-05-05')) AS all_time_non_hft_senders,
    countIf(last_non_hft_day >= toDate(now()) - INTERVAL 90 DAY) AS active_90d_non_hft,
    countIf(last_non_hft_day >= toDate(now()) - INTERVAL 30 DAY) AS active_30d_non_hft,
    countIf(last_non_hft_day >= toDate(now()) - INTERVAL 7 DAY) AS active_7d_non_hft,
    countIf(last_day >= toDate(now()) - INTERVAL 30 DAY AND non_tc_txs > 0) AS active_30d_excl_turingcerts,
    countIf(first_day >= toDate(now()) - INTERVAL 30 DAY) AS new_30d_all,
    countIf(first_day >= toDate(now()) - INTERVAL 30 DAY AND non_tc_txs > 0) AS new_30d_excl_turingcerts
FROM per_sender;

-- Query B: daily_active_new_senders_30d (13,084 SU, 12.9 s)
WITH first_seen AS (
    SELECT sender, min(toDate(timestamp)) AS first_day
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate('2025-05-05')
      AND toDate(timestamp) < toDate(now())
    GROUP BY sender
)
SELECT
    toString(toDate(t.timestamp)) AS day_utc,
    uniqExact(t.sender) AS dau_all_ptb,
    uniqExactIf(t.sender, NOT hasAny(t.move_calls.package, [<HFT_PKGS>])) AS dau_non_hft,
    uniqExactIf(t.sender, t.gas_owner NOT IN (
        '0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4',
        '0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710'
    )) AS dau_excl_turingcerts,
    uniqExactIf(t.sender, f.first_day = toDate(t.timestamp)) AS new_senders_all,
    uniqExactIf(t.sender, f.first_day = toDate(t.timestamp) AND t.gas_owner NOT IN (
        '0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4',
        '0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710'
    )) AS new_senders_excl_turingcerts
FROM iota.transactions AS t
LEFT JOIN first_seen AS f ON t.sender = f.sender
WHERE t.is_system_tx = 0
  AND toDate(t.timestamp) >= toDate(now()) - INTERVAL 30 DAY
  AND toDate(t.timestamp) < toDate(now())
GROUP BY day_utc
ORDER BY day_utc ASC;
```

### T1-12: Fold Into Existing Query 1A (`daily_system_totals_genesis`, `~+1,000 SU`)

Append these two columns directly to existing Query 1A in `pipeline/sentio_queries.sql` (avoiding a separate `16,506 SU` full-table scan!):
```sql
countIf(is_system_tx = 0 AND status = 'success') AS fee_paying_ptb_success_tx,
countIf(is_system_tx = 0 AND is_sponsored_tx = 1) AS fee_paying_ptb_sponsored_tx,
```
Then compute `avg_daily_tps`, `peak_daily_tps`, `peak_total_day`, `avg_ptb_tps`, `peak_ptb_tps`, `peak_ptb_day`, `all_time_success_rate_pct`, and `all_time_gasless_pct` purely in Python!

---

## 6. Verification Checklist for This Audit

- **File ownership:** Created **only** `docs/content-expansion-audit-2026-12.md`; zero edits to `registry/`, `pipeline/`, `web/`, `data/`, `.github/`, or `tests/`.
- **Secrets check:** Zero API keys or `.env` values printed, logged, or stored anywhere.
- **Unit invariant:** Every native token quantity expressed strictly in whole **`IOTA`**.
- **Complete UTC day invariant:** Every Sentio daily/window series filtered with `toDate(timestamp) < toDate(now())` (cutoff `2026-12-21`).
- **Measured Sentio costs:** Every Tier-1 SU estimate comes verbatim from live Sentio `runtimeCost` responses (`2026-12-22`).
