# Deep Forensic Protocol Research — Trading, Perpetuals, DEX, Oracles, Bridges & Consumer dApps on IOTA Mainnet

- **Author:** `markets-defi-forensics` (Swarm Forensic Researcher)
- **As-Of Date:** `2026-12-29 UTC` (Complete UTC day cutoff for time-series windows: `2026-12-28 UTC`; spot references: `1 IOTA = $0.023064`, `1 BTC = $49,034.60`)
- **Scope:** Complete, live-verified forensic audit of **all 12 registry entities across 11 protocol families**:
  1. `real-markets-primary` & 2. `real-markets-secondary` (Orderbook Perpetual Futures)
  3. `pools-finance` (Automated Market Maker Spot DEX)
  4. `cyberperp-cplp` (Liquidity-Pool Perpetuals DEX)
  5. `pyth-lazer` & 6. `pyth-core` (Price Oracles)
  7. `layerzero-v2`, 8. `usdt0`, & 9. `wormhole-core` (Cross-Chain Bridges & Omnichain Stablecoin)
  10. `iota-names` (`.iota` Decentralized Naming Service)
  11. `iotapunks` (Bridged Community NFT Collection) & 12. `liquidlink` (On-Chain Profiles & Incentive Campaigns)
- **Data Channels Exhausted:** Local `data/snapshot.json` + `registry/entities.yaml` + `pipeline/sentio_queries.sql` + `pipeline/fetch_snapshot.py`; live read-only **IOTA Mainnet JSON-RPC** (`https://api.mainnet.iota.cafe`, direct blockchain state queries) and **GraphQL** (`https://graphql.mainnet.iota.cafe`, structured live object queries); **40+ live read-only Sentio ClickHouse SQL queries** (indexed historical blockchain database, ~105k Sentio Units total spent during discovery); official public APIs (**Pyth Lazer 4,138-symbol catalog**, **Pyth Hermes feed catalog**, **DefiLlama**, **LayerZero Scan**, **OKX / KuCoin / Gate.io** historical candle checks); and verified protocol websites/docs.
- **Unit & Framing Invariants:**
  - Native token amounts are expressed strictly in **`IOTA`** (`1 IOTA = 1,000,000,000` raw on-chain base units).
  - Fee-paying high-frequency trading (HFT) and price-oracle protocols are framed neutrally as **`[ HFT · FEE-PAYING ]`** (*Automated Trading & Price Feeds*). User-facing chart copy calls periodic settlement/oracle maintenance **"Automated Orderbook Updates"** and **"Live Price Updates"** — never "spam" or developer slang like "cranks."
- **Visual System Alignment (Locked Phase-1 Winners):** Every chart blueprint below is built directly for **Refined Swiss Gallery 2.0** (`#FFFFFF` gallery canvas, `0px` sharp corners, zero closed card boxes, crisp hairlines, Sans UI labels + tabular Monospace figures) paired with **hand-drawn curved editorial ink annotations**, **Interactive Ranked Ledgers**, **Dotted-Underline Term Rollovers** (hover card on desktop / thumb-zone Bottom Sheet on mobile), and the **Mobile 4-Lens In-Place Segmented Switcher**.

### Provenance Tag Legend
Every metric, table, and chart blueprint carries an explicit verification tag:
- **`[ALREADY IN SNAPSHOT]`** — Already computed in `data/snapshot.json` (`2026-12-29T01:57:08Z`).
- **`[LIVE RPC/GRAPHQL VERIFIED]`** — Read directly from live IOTA Mainnet Move objects, Move Application Binary Interfaces (ABIs — the machine-readable list of functions and data structs inside a smart contract), or dynamic fields on `2026-12-29`.
- **`[LIVE SENTIO SQL VERIFIED]`** — Verified via live ClickHouse SQL execution against Sentio's IOTA Mainnet warehouse on `2026-12-29` (measured cost in Sentio Units, `SU`, recorded inline).
- **`[WEB/API ENRICHABLE]`** — Verified from an external public API or official protocol documentation (Pyth catalog, DefiLlama, exchange candles, protocol ToS).
- **`[UNOBSERVABLE]`** — Cannot be verified on-chain (e.g., off-chain points balances, private peer-to-peer OTC prices, or off-chain orderbook cancellations before execution) and must be disclosed honestly rather than estimated.

---

## Executive Summary & Master 12-Entity Forensic Matrix

Across IOTA Mainnet's trading, decentralized exchange (DEX), oracle, bridge, and consumer layers, **raw transaction counts mislead dramatically unless paired with live contract state and capital-flow accounting**:

1. **One exchange drives almost all fee burn AND almost all bridged dollars:** `real-markets-primary` generates **`34.71M` 30D TXs** (`68,663.73 IOTA` 30D gas burned) and holds **`$1,951,925`** live `USDT0` collateral (`98.61%` of all `USDT0` on IOTA). Yet its **#1 market by live Open Interest (`$204,027`, `31.86%` of total exchange OI)** is not Bitcoin — it is **`NVDA-USDT` (24/7 synthetic Nvidia stock perpetuals)** launched just 8 days ago on Dec 21, 2026! Meanwhile, REAL Markets does **not** yet list an `IOTA-USDT` perpetual, and its Terms of Service disclose a planned migration to an independent Layer-1 chain (*"REAL Chain"*) — the single largest structural fee-burn concentration risk on IOTA.
2. **Every bridge dollar is accounted for to the penny:** `100.0%` of `USDT0` (`$2,084,203` IN vs `$105,295` OUT) arrives from Ethereum Mainnet (`EID 30101`). While **`91.1%` of inbound transactions are retail clips under `$1,000`**, just **`7` whale/market-maker wallets (`16` transfers `>= $10k`) supplied `$1,780,827` (`85.4%`)** — and **`98.44%`** flowed straight into REAL Markets' vault, leaving just `$12,644` (`0.64%`) in Pools Finance and `$12,556` (`0.63%`) idle across `73` user wallets. LayerZero V2's `748,406` lifetime TXs are **`98.65%` automated gas-price heartbeats**; its only two real bridged tokens are **`USDT0` (`82.3%`)** and **CyberPerp's `$CYB` token (`14.9%`, bridged from IOTA EVM `EID 30284`)**. Wormhole Core (`19,647` TXs) has bridged **zero tokens ever** — `99.96%` were legacy Pyth Core price proofs that stopped permanently on `2026-08-25`.
3. **DEX liquidity is trapped in an idle depegged pool while one small pool does all the work:** Direct GraphQL inspection of Pools Finance's 14 pools reveals **`$567,021` mark-to-market TVL** (`3.1×` higher than DefiLlama's `$181,064`, which misses `68%` of reserves). Yet **`$369,449` (`65.2%`)** sits nearly motionless in the depegged `IOTA/VUSD` pool (`1 VUSD = $0.5827`, turning over just `0.28×`/yr for `0.06%` LP APR), while the tiny `$26,471` **`IOTA/USDT0`** pool drives **`58.1%` of DEX volume (`11.20×` Vol/TVL, `2.52%` APR)**. Meanwhile, `Top-5` arbitrage bots execute `62.4%` of swap counts, while `~170` humans drive `53.0%` of dollar volume.
4. **Consumer & legacy DeFi protocols expose stark concentration and retention cliffs:**
   - **Cyberperp (`cyberperp-cplp`)** shows `154` 30D TXs — **100% are a single bot toggling `pause`/`restart`** (`0` real trades since `2026-06-19`, `$0` live OI), yet its on-chain vault still holds **`2,424.79 VUSD`** (while DefiLlama shows `$0`).
   - **`.iota` Names (`iota-names`)** faces an **`87.27%` (`2,693`-name) renewal cliff in Jan–Feb 2027** controlled largely by **`9` mega-squatters** (`2.4%` of buyers) who hoarded **`1,280` domains (`45.8%` of supply)** — mostly RWA keywords and corporate trademarks (`dhlexpress.iota`, `red-bull.iota`, `daimlertruckholding.iota`) — with only **`22.2%`** reverse-lookup usage vs **`51.2%`** among single-name personal users.
   - **IOTA Punks (`iotapunks`)** saw **`13,324` NFTs (`96.4%`)** bridge in Dec 2026 ahead of the **Jan 31, 2027 IOTA EVM shutdown**, but **`13,139` (`95.02%`)** landed in a **single silent cold vault (`0x86c8f0e7...`, `0` outbound TXs)**, and `#2` holder (`409` punks) is the exact same wallet as the `#1` `.iota` mega-squatter (`426` domains)!
   - **LiquidLink (`liquidlink`)** had **only `46` human TXs across `28` wallets all-time** (`0` human wallets for the last 11 months, Feb–Dec 2026) vs **`790` automated deployer writes** across 7 packages (including a missing v1 profile package with `129` earlier profiles).

| # | Entity ID | Role / Framing Tag | 30D TX / All-Time TX `[ALREADY IN SNAPSHOT]` | 30D / All-Time Gas (`IOTA`) | Live TVL / OI / Supply `[LIVE RPC/GRAPHQL VERIFIED]` | Headline Forensic Discovery | Signature Interactive Chart |
|---|---|---|---|---|---|---|---|
| 1 | `real-markets-primary` | `[ HFT · FEE-PAYING ]` Orderbook Perps | `34,706,732` / `63,235,014` | `68,663.73` / `125,720.87` | **`$1,951,925`** USDT0 Vault · **`$640,398`** Live OI (13 mkts) | **`NVDA-USDT` is #1 by OI (`$204k`, `31.9%`)** via 24/7 custom oracle; Dec 17 v7 cut wash fills 97% & jumped fee yield ~10× + launched 50% on-chain referrals | **Per-Market OI & Retail Skew Ledger + v7 Regime Shift Dual-Axis Chart** |
| 2 | `real-markets-secondary` | `[ HFT · FEE-PAYING ]` Staging Perps | `3,043,078` / `3,043,876` | `6,086.19` / `6,087.68` | **`$3,435`** USDT0 Vault · `$0.01` FeePot · 5 mkts (`4` paused) | Staging mirror burning **`~203 IOTA/day`** (`169 IOTA/d` on 5 Pyth Lazer feeds + `2,880 TX/d` BTC heartbeat) with 4 staged markets (`ETH/SOL/BNB/LIT`) | **Primary vs. Staging Footprint & Gas Overhead Callout Bar** |
| 3 | `pools-finance` | `[ ORGANIC DEFI ]` Spot AMM DEX | `4,404` / `248,339` | `9.29` / `374.48` | **`$567,021`** MTM TVL (`$699,455` Par; 14 pools) | DefiLlama misses **68% (`$386k`)** of MTM TVL; `IOTA/USDT0` hits **`11.20×` Vol/TVL** vs `IOTA/VUSD` stranded at `0.28×`; `Top-5` bots = `62.4%` swaps / `47%` vol | **Capital Efficiency Scatter (TVL vs. Annualized Turnover) + Human vs. Bot Size Split** |
| 4 | `cyberperp-cplp` | `[ LEGACY DEFI · DORMANT ]` LP Perps | `154` / `15,775` | `0.16` / `97.05` | **`2,424.79 VUSD`** Vault (`1,562 CPLP`) · **`$0`** Live OI | **100% of 30D TXs are a zombie `pause`/`restart` bot** (`0` trades since Jun 19, 2026); historically `$14.20M` vol across **12 markets** (`86.6%` `IOTA_USD`!) | **Cyberperp vs. REAL Markets Lifecycle & Asset-Mix Comparison** |
| 5 | `pyth-lazer` | `[ HFT · FEE-PAYING ]` Sub-Second Oracle | `8,499,738` / `14,782,764` | `21,661.88` / `34,228.01` | `State` (`1` signer) · **17 live cross-rate feeds** (`12` Pri + `5` Sec) | Fires every **`4.98s–5.11s`** (`~17.1k`/d/feed) burning **`994 IOTA/d`**; serves **2 ecosystems** (`REAL Markets` `>99.99%` + **`Virtue Money`** post-exploit!) | **Live 17-Feed Cadence & Daily `IOTA` Gas Ledger** |
| 6 | `pyth-core` | `[ LEGACY ORACLE · DORMANT ]` Pull Oracle | `0` / `19,640` | `0.00` / `357.00` | **13 `PriceInfoObject`s** (frozen `2026-08-25`) | Powered **Virtue Money** (`~11.2k` TXs) & **Cyberperp** (`8,352` TXs); went completely dark `2026-08-25 14:02Z` — **3 days before Virtue's exploit** | **Oracle Regime Migration Timeline (Pyth Core → Pyth Lazer)** |
| 7 | `layerzero-v2` | `[ BRIDGE INFRA ]` Omnichain Transport | `25,320` / `748,406` | `25.65` / `750.12` | `EndpointV2` (`EID 30423`, 3-of-3 DVN quorum) | **`98.65%` (`738,272` TXs) are gas-oracle heartbeats**; real traffic = `1,877` msgs: **`82.3%` USDT0** (`EID 30101` ETH) + **`14.9%` `$CYB`** (`EID 30284` IOTA EVM) | **Real Messages vs. Gas-Oracle Noise Split + Corridors Matrix** |
| 8 | `usdt0` | `[ ORGANIC DEFI ]` Omnichain Stablecoin | `461` / `1,541` | `0.79` / `2.96` | **`$1,979,003`** live supply (`73` wallets `>0`) | `100%` Ethereum inflows (`$2.084M` IN / `$105k` OUT, `436` users); **`7` whales = `85.4%` vol**; **`98.44%` flows straight into REAL Markets Vault** | **Bridge-to-Destination Sankey / Flow Bar + Ticket-Size Barbell** |
| 9 | `wormhole-core` | `[ LEGACY INFRA · DORMANT ]` VAA Verifier | `0` / `19,647` | `0.00` / `357.03` | `State` (`guardian_set_index: 7`, `7` gov VAAs) | **`99.96%` (`19,639/19,647`) were Pyth Core price VAAs** — **ZERO token bridges ever ran on Wormhole IOTA Mainnet**; silent since `2026-08-25` | **Co-Invoked Dependency Callout (Paired with Pyth Core)** |
| 10 | `iota-names` | `[ CONSUMER / IDENTITY ]` `.iota` Domains | `19` / `1,384` *(core reg)* | `0.02` / `2.36` | **`3,111`** live records · **`59,900 IOTA`** treasury (`483,143 IOTA` rev) | **`9` mega-squatters (`2.4%`) hoarded `1,280` names (`45.8%`)** (`22.2%` rev-lookup vs `51.2%` 1-name users); **`87.27%` expire Jan–Feb 2027**; `0` secondary sales | **2027-Q1 Renewal Cliff + Squatter vs. Personal Utility Split** |
| 11 | `iotapunks` | `[ CONSUMER / NFT ]` Bridged Pixel Art | `13,324` / `13,828` | `13.32` / `13.83` | **`13,827 / 15,555` (`88.9%`)** bridged on L1 (`31` recipients) | **`13,324` (`96.4%`) bridged in Dec 2026** before Jan 31 EVM shutdown, but **`13,139` (`95.0%`) went to ONE silent vault** (`0` outbound TXs; `0` Kiosk sales) | **EVM-to-L1 Migration Countdown Gauge + Holder Lorenz Curve** |
| 12 | `liquidlink` | `[ CONSUMER / SOCIAL ]` Profiles & Points | `20` / `702` *(836 across all 7 pkgs)* | `0.02` / `0.70` | **`274`** profiles (`129` v1 + `145` v3) · **`511`** invites | **Only `46` human TXs (`28` wallets) ever** (`0` human wallets Feb–Dec 2026; `0` active `6+` days) vs **`790` deployer/relayer TXs**; points are off-chain | **Campaign Burst vs. Zero-Stickiness Human Activity Timeline** |

---

## Critical Pipeline Bugs & Registry Gaps Uncovered During Live Forensics

Before diving into each protocol, five concrete, high-impact bugs and missing contracts discovered during our live audit should be handed directly to `@architect` for the next pipeline/registry update:

1. **CRITICAL PIPELINE BUG — Binance HTTP 451 Silent Historical Price Corruption (`pipeline/fetch_snapshot.py`):**
   - In the `2026-12-29` snapshot, Binance's historical `IOTAUSDT` 1-day klines endpoint returned HTTP 451 (regional geoblock) and silently fell back to today's flat `$0.023064` spot price across all 499 historical days.
   - **Impact:** Corrupted `pools_finance.total_volume_all_time_usd` from its true **`$35.09M`** (Wave-4 verified) down to **`$8.43M`** (`-76%` understatement!), AND corrupted `vusd_peg_history.pre_depeg_avg_usd` from true **`$0.9912`** down to **`$0.3226`**!
   - **Live-Verified Fix `[WEB/API ENRICHABLE]`:** On `2026-12-29`, we tested three un-geoblocked exchanges live and confirmed **HTTP 200** for full historical `IOTA/USDT` daily candles on **OKX** (`https://www.okx.com/api/v5/market/history-candles?instId=IOTA-USDT&bar=1Dutc`), **KuCoin** (`https://api.kucoin.com/api/v1/market/candles?symbol=IOTA-USDT&type=1day`), and **Gate.io** (`https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=IOTA_USDT&interval=1d`). Switching the primary candle provider + adding an assertion guard (`pre_depeg_avg_usd` must be `$0.90–$1.05`) permanently fixes both dashboards.
2. **REGISTRY GAP — 8 Unregistered REAL Markets v7 Packages (Published Dec 16–17, 2026):**
   - **Primary deployer (`0x1c2c1419...`, Dec 17):** `0x3e75f22a3d5365cb2cbd5cd3a954f9e0d96277a467cd2b8dffee9fa8467b552c` (`referrals`, `treasury`, `version` — emitting 156 live `FeeSharePaid` payouts!), `0xa30882c8dfca5001478a806123851ab55256eff9b68cf2f18d13842dd039ed5e` (`cross`, `signer_set` — custom 24/7 oracle powering `NVDA-USDT`!), `0x3fba884e4fee9997786cbfe576e0fe74b93c5812c6673c8c22163ccb9f2af604` (`ema`, `mark_source`), and `0x42a09ac63867df8f74ebf397f3786a2f911a604bf486335d6fe50c2fb0e71883` (`guard`).
   - **Secondary deployer (`0xf038e6e9...`, Dec 16):** matching staging quartet `0x377dcd66...`, `0x51781b76...`, `0xa0f38671...`, `0x926af4f6...`.
3. **ATTRIBUTION MISCLASSIFICATION — `pools_stake_v1` (`0xb6200217...`) is TokenLabs' `$TLN` Farming Hub:**
   - Currently registered under `pools-finance` in `registry/entities.yaml`, yet live GraphQL inspection of all **8 `StakePool` objects** proves every single farm distributes/stakes **TokenLabs' `$TLN`** (`2,456` active staking positions across `TLN`, `vIOTA`, Pools LP tokens, AND **TokenLabs' own FORGE AMM `vIOTA/USDT0` LP `0xf1b6e1fb...`**). Should be flagged as a shared TokenLabs farming contract rather than pure Pools Finance DEX volume.
4. **REGISTRY GAP — LiquidLink v1 Profile Package (`0xc6b57570...`) & 4 Other Deployer Packages Missing:**
   - Deployer `0xd6a54ff7...` published **7 packages** (`entities.yaml` tracks only 2). Missing package `0xc6b5757021d52e8159f3435663080848bc47dec3679fbe202642774ba4748d2d` minted **`129` v1 profile NFTs** (Aug–Sep 2025) — nearly half of LiquidLink's true `274`-profile total!
5. **REGISTRY LABEL SWAP — Cyberperp v1/v2 & Additional Market Upgrade Packages:**
   - `entities.yaml` labels `0xfdccf097...` as v2 and `0x9ce7f6e1...` as v1, whereas on-chain timestamps prove **`0xfdccf097...` ran first (Jul–Oct 2025)** and **`0x9ce7f6e1...` was the Oct 2025–Jun 2026 upgrade**. Furthermore, 9 of Cyberperp's 12 markets were added via 3 unregistered market-extension packages (`0xc24f0c5b...` SOL/XRP/BNB, `0xb4e1cdb8...` ZEC/HYPE/LINK/ASTER, `0x2ba3a07b...` XAU/XAG).

---

## Chapter 1: REAL Markets Primary (`real-markets-primary`) & Secondary (`real-markets-secondary`)

### 1.1 Architecture & Live Move ABI Forensics `[LIVE RPC/GRAPHQL VERIFIED]`
REAL Markets is a **Central Limit Order Book (CLOB — a traditional bid/ask order-matching exchange like Nasdaq or Binance, rather than a passive liquidity pool) perpetual futures exchange** running on IOTA Move, operated by **REAL Ecosystem Limited (BVI)** (founded by former Vega Protocol engineers).

- **How it works in plain English:** Traders deposit `USDT0` (bridged US Dollar Tether) into a single shared Move margin vault (`0xce941d91...`). Orders are matched off-chain by a fast **Sequencer** (a centralized matching engine that orders bids and asks in milliseconds) and settled in verifiable cryptographic batches on IOTA Mainnet, where Move smart contracts enforce every user's margin balance, funding payments, liquidations, and withdrawals — so the operator cannot steal vault collateral.
- **21 Registered Primary Packages + 4 New v7 Packages (Dec 17, 2026):** Core settlement lives in `0xe92eb206...` (`account`, `collateral`, `exchange`, `fee`, `insurance`, `market_v2`, `withdraw`) and action wrappers (`0xa7e5d207...`, plus upgraded entrypoints `0xd6dada63...` / `0x01c62299...`). On `2026-12-17`, deployer `0x1c2c1419...` shipped **4 new v7 modules**:
  1. `0x3e75f22a...::referrals` — On-chain **50% affiliate/referral fee-share engine** (`FeeSharePaid`, `156` payouts live since Dec 17).
  2. `0xa30882c8...::cross` — Multi-signer custom **CrossSource oracle** (powers external perp-index cross-checks AND **24/7 synthetic Nvidia stock pricing** without Pyth Lazer!).
  3. `0x3fba884e...::mark_source` — Exponential Moving Average (`ema`) mark-price smoothing engine.
  4. `0x42a09ac6...::guard` — Protocol risk guard.
- **Live Vault & FeePot Balances (Dec 29, 2026 `[LIVE RPC/GRAPHQL VERIFIED]`):**
  - **Primary `USDT0` Margin Vault (`0xce941d91...`):** **`$1,951,925.14`** (up `+$250k` since Dec 22; **`98.61%`** of all `USDT0` on IOTA Mainnet!).
  - **Primary `FeePot` (sum across all 13 live `PerpMetadataV1` / `FeePot` objects):** **`$22,201.17`** lifetime accrued fees (`$21,913.72` unwithdrawn in live FeePots — reconciling within 0.04% of our Sentio cumulative `TradeFee` sum of `$21,922.23` through Dec 28!).
  - **Secondary/Staging `USDT0` Vault (`0x2e4f0f46...`):** **`$3,435.00`** · FeePot = **`$0.01`**.
- **Important Honest Distinction on "LP Yield" (`[UNOBSERVABLE]` / Architectural Clarification):** Unlike GMX or Cyberperp's CPLP, REAL Markets Primary **does NOT have a passive public Liquidity Provider (LP) yield vault** (`Vault TVL = Trader + Market-Maker Margin Collateral`, NOT pooled LP liquidity). Trading fees flow strictly to the protocol `FeePot` (`$22,201`) and v7 `referrals` (`50%` share of referred taker fees). Market-making profit accrues directly to professional market-making accounts (e.g., `#1` MM account `0xfdb52e33...` earned `+$91,973.84` realized PnL).

### 1.2 Live 13-Market Inventory, Open Interest, Long/Short Skew & 7D Funding Rates `[LIVE RPC/GRAPHQL VERIFIED]` `[LIVE SENTIO SQL VERIFIED]`
By replaying every `PositionUpdate` / `Fill` net contract delta across all 282 accounts in Sentio (`204 SU`) and cross-joining against all 13 live GraphQL `Market` objects + `FeePot` balances + 7-day `FundingRateUpdated` events (`1,073 SU`), we reconstructed **exact, penny-verified live Open Interest (`long_contracts == short_contracts` to 4 decimal places on all 13 markets!)**:

| Rank | Market (`status=0` Live) | Oracle Architecture | Max Lev | Live Open Interest (1-Side USD) | OI Share | Long vs. Short Accts (Skew) | Post-v7 Fills (Dec 17–28) | Post-v7 Net Fees (`$`) | 7D Avg Funding (APR) | 7D Funding Range (Min / Max) |
|---|---|---|---|---|---|---|---|---|---|---|
| **1** | **`NVDA-USDT`** *(Equity! Launched Dec 21)* | **Dual Custom `CrossSource`** (`NVDA---EXTENDED` + `NVDA---24_7`; **NO Pyth Lazer**) | `10x` | **`$204,027.43`** (`1,436.56 NVDA`) | **`31.86%`** | `6L` vs `6S` (Balanced) | `2,508` (`42` accts) | `$69.10` (`$73.35` life) | **`+10.95%`** | `+10.95%` / `+10.95%` *(pinned base)* |
| **2** | **`BNB-USDT`** | Pyth Lazer `#15/#8` + `CrossSource` | `20x` | **`$116,614.14`** (`266.88 BNB`) | `18.21%` | `5L` vs `3S` (Long-skew) | `2,762` (`26` accts) | `$63.45` | **`+11.00%`** | `+10.95%` / `+16.44%` |
| **3** | **`ETH-USDT`** | Pyth Lazer `#2/#8` + `CrossSource` | `25x` | **`$80,903.73`** (`55.99 ETH`) | `12.63%` | `19L` vs `13S` (Long-skew) | `11,572` (`70` accts) | `$1,090.05` | `+6.49%` | `-2.90%` / `+10.95%` |
| **4** | **`BTC-USDT`** | Pyth Lazer `#1/#8` + `CrossSource` | `25x` | **`$70,816.38`** (`1.5528 BTC`) | `11.06%` | **`35L` vs `16S`** *(Heavy retail long!)* | **`48,658`** (`139` accts) | **`$4,125.78`** | `+7.38%` | `-3.83%` / `+10.95%` |
| **5** | **`XAUT-USDT`** *(Tether Gold!)* | Pyth Lazer `#172/#8` + `CrossSource` | `20x` | **`$50,102.81`** (`13.621 XAUT`) | `7.82%` | **`9L` vs `2S`** *(Long-skew)* | `2,564` (`28` accts) | `$403.88` | `+6.90%` | `-29.78%` / `+10.95%` |
| **6** | **`SOL-USDT`** | Pyth Lazer `#6/#8` + `CrossSource` | `20x` | `$31,250.66` (`547.23 SOL`) | `4.88%` | `10L` vs `6S` | `5,480` (`48` accts) | `$91.22` | `+8.90%` | `-12.64%` / `+10.95%` |
| **7** | **`HYPE-USDT`** | Pyth Lazer `#110/#8` + `CrossSource` | `10x` | `$22,248.23` (`340.99 HYPE`) | `3.47%` | `7L` vs `6S` | `5,708` (`38` accts) | `$70.12` | `+9.14%` | `-11.81%` / `+10.95%` |
| **8** | **`LIT-USDT`** | Pyth Lazer `#2921/#8` + `CrossSource` | `5x` | `$21,322.65` (`8,643.5 LIT`) | `3.33%` | `9L` vs `4S` | `2,560` (`33` accts) | `$29.21` | **`-18.01%`** | **`-51.46%`** / `+10.95%` *(heavy short demand)* |
| **9** | **`ZEC-USDT`** | Pyth Lazer `#66/#8` + `CrossSource` | `10x` | `$14,004.48` (`20.96 ZEC`) | `2.19%` | `6L` vs `5S` | `3,358` (`35` accts) | `$77.46` | `+10.95%` | `+10.95%` / `+10.95%` |
| **10** | **`NEAR-USDT`** | Pyth Lazer `#27/#8` + `CrossSource` | `10x` | `$10,675.60` (`4,588.5 NEAR`) | `1.67%` | `5L` vs `7S` *(Short-skew)* | `3,076` (`22` accts) | `$29.24` | `+6.35%` | `-29.04%` / `+10.95%` |
| **11** | **`XMR-USDT`** | Pyth Lazer `#200/#8` + `CrossSource` | `10x` | `$9,745.38` (`27.07 XMR`) | `1.52%` | `5L` vs `4S` | `1,838` (`23` accts) | `$11.68` | `+4.94%` | **`-177.56%` / `+49.42%`** *(wildest swings)* |
| **12** | **`XRP-USDT`** | Pyth Lazer `#14/#8` + `CrossSource` | `20x` | `$5,579.53` (`7,267 XRP`) | `0.87%` | `2L` vs `3S` | `4,122` (`33` accts) | `$111.88` | `+8.97%` | `-1.61%` / `+10.95%` |
| **13** | **`ENA-USDT`** | Pyth Lazer `#85/#8` + `CrossSource` | `10x` | `$3,165.10` (`28,005 ENA`) | `0.49%` | `6L` vs `5S` | `2,150` (`25` accts) | `$40.10` | `+3.52%` | `-25.18%` / `+10.95%` |
| — | **TOTAL (13 Live Markets)** | 12 Pyth Lazer + 1 Equity Dual-Custom | `5x–25x` | **`$640,398.42`** (`205` open pos) | `100.0%` | **`124` Long vs `81` Short accts** | **`96,356`** | **`$6,213.17`** | Base `+10.95%` | `-177.6%` to `+49.4%` |

**Three Unmissable Market Stories:**
1. **Wall Street Equities + Gold Already = `39.7%` of Open Interest on IOTA!** `NVDA-USDT` (`$204.0k`, `31.86%`) plus `XAUT-USDT` Gold (`$50.1k`, `7.82%`) account for **`$254,130` (`39.68%`)** of all live open positions on REAL Markets — proving traders are using IOTA's fastest exchange as a 24/7 synthetic equity & commodities venue, even while `BTC-USDT` (`66.4%` of post-v7 fees) and `ETH-USDT` (`17.5%`) dominate active trading turnover.
2. **Retail Is Structurally Long, Market Makers Take the Short Side:** Across all 13 markets, **`124` accounts sit Long vs only `81` Short** (in `BTC-USDT`: **`35` Longs vs `16` Shorts**; in `XAUT-USDT`: **`9` Longs vs `2` Shorts**). Because every dollar of Long OI must be matched by a dollar of Short OI, professional market makers carry larger concentrated short books against a broad crowd of smaller retail longs — explaining why baseline funding sits near `+10.95% APR` (`0.00125%/hr`, longs paying shorts).
3. **Missing Native Asset (`IOTA-USDT` = Not Listed Yet):** Neither Primary (13 markets) nor Secondary (5 markets) lists an `IOTA-USDT` perpetual yet — a striking contrast to Cyberperp, where `IOTA_USD` drove `86.6%` of lifetime volume!

### 1.3 Secondary Instance (`real-markets-secondary`) Forensics `[LIVE RPC/GRAPHQL VERIFIED]` `[ALREADY IN SNAPSHOT]`
- **5 Live Market Objects Discovered via GraphQL:** `BTC-USDT` (`status=0`, active staging loop) PLUS **4 paused/staged markets (`status=1`)**: `ETH-USDT` (`25x`), `SOL-USDT` (`20x`), `BNB-USDT` (`10x`), and `LIT-USDT` (`5x`).
- **Real Footprint:** `3,043,078` 30D TXs (`6,086.19 IOTA` gas burned — **`~203 IOTA/day`**, `100.0%` sponsored across `22` senders), `$3,435.00` vault collateral, and `$0.01` total FeePot.
- **Staging Overhead Breakdown:** `169.31 IOTA/day` (`~83%` of Secondary's daily burn) goes solely to pushing **5 Pyth Lazer feeds (`LIT`, `ETH`, `SOL`, `BTC`, `BNB`) every `5.08s–5.11s`** (`~16,910` updates/day each) even though **4 of the 5 markets are paused**, plus a `1 TX / 30s` (`2,880 TX/day`) BTC staging heartbeat. Notice also that Secondary received the v7 contract upgrades on **`2026-12-16`** — exactly 24 hours before Primary (`2026-12-17`) — proving it acts as REAL's live mainnet pre-production canary!

### 1.4 The Dec 17 v7 Regime Shift, Referral Engine & Insurance Fund Forensics `[LIVE SENTIO SQL VERIFIED]`
- **All-Time Scale (Sep 23 – Dec 28, 2026):** **`9,703,160` fill rows**, **`$338.52M`** one-sided notional volume, **`$21,922.23`** net `TradeFee` (`30D`: `37.75M` combined Primary+Secondary PTBs, `74,753 IOTA` burned, `99.997%` automated settlement/oracle/funding TXs vs `772` direct human-wallet TXs from `274` human traders).
- **What Actually Happened on Dec 17, 2026 (`13:07 UTC` v7 Cutover):**
  1. **Two Automated Volume Accounts Shut Off:** Accounts `0x976c...` and `0xe7aa...` (which previously accounted for **`88.43%` of all historical fills** at tiny `~$12` average fill sizes) ceased trading simultaneously at the v7 cutover, dropping daily fill rows by **`96%–99%`** (from `~190k/day` pre-v7 to `1,772 – 13,896/day` post-v7).
  2. **Tiered Maker-Rebate / Taker-Fee Schedule Activated (`FeeConfigSetRate`, 12:40 UTC Dec 17):** Exact on-chain rates decoded from `0xb0b89d39...`: Tier 0 retail pays **`0.0 bps` maker / `4.0 bps` (`0.04%`) taker**, scaling smoothly down to VIP/MM tiers paying **`-0.5 bps` maker rebate / `0.8 bps` taker**! Combined with halting zero-fee wash fills, **effective protocol fee yield surged ~8× to 11.9×** (from `~0.15 bps` pre-v7 to `~1.2+ bps` post-v7), generating **`$6,213` in net fees in just 11.5 post-v7 days** (`28%` of all lifetime fees in 12% of the exchange's lifespan!).
  3. **On-Chain 50% Referral Fee-Share Launched:** New package `0x3e75f22a...::referrals` emitted **`156` `FeeSharePaid` payouts** at `share = 0.50` (`500000000000000000` Fixed18), routing half of referred taker fees directly on-chain (e.g., affiliate `0xbf98c3bc...` already received `$212.61` cumulative on BTC and `$33.79` on ETH!).
  4. **v7 Fill Kind Shift (`kind=4`):** Post-v7 introduced **`69` `kind=4` fills** (`57` BTC, `10` ETH, `1` ENA, `1` XMR) while full `kind=1` forced liquidations dropped to `0` from Dec 18–28 (vs `120` liquidation fills in the preceding 19 days).
- **Orderbook Liquidations vs. Volatility Proof (30D):** During the **Dec 3–4 Bitcoin crash** (BTC dropped `-29.8%` from `$59,620` to `$41,852`), REAL Markets processed **`70` liquidation fills** (`52` on Dec 3 + `18` on Dec 4) while daily fill cadence held rock-steady (`199,964` and `193,296` fills) with **zero bad-debt insurance draws**!
- **Insurance Fund Draw Proof (4 Events All-Time):** The Insurance Vault (`0x780879a6...`) absorbed **`$77.35` total bad debt** across exactly **4 `InsuranceDrawn<USDT0>` events** during an Oct 24–26 volatility episode:
  - `2026-10-24 15:53Z` (`ETH-USDT`): **`$32.49`** (`rloss $34.87`, account `0x61157bc2...`)
  - `2026-10-24 21:30Z` (`BTC-USDT` + `SOL-USDT`, same TX): **`$0.91`** + **`$27.19`** (account `0xb044d456...`)
  - `2026-10-26 14:10Z` (`ETH-USDT`): **`$16.76`** (`rloss $19.12`, account `0x61157bc2...`)

### 1.5 Trader Profitability, Retention Cohorts & Deposit-Size Barbell `[LIVE SENTIO SQL VERIFIED]`
Across all **`282` unique trading accounts** ever active on REAL Markets Primary (`203 SU` + `8,051 SU`):
- **Trader PnL Reality:** **`85` profitable (`30.1%`)** vs **`187` unprofitable (`66.3%`)** (`10` flat); **`92` accounts (`32.6%`) experienced at least 1 liquidation**; median trader realized PnL = **`-$33.48`**.
  - **#1 Winner (Market Maker `0xfdb52e33...`):** Active **all 92 days**, all 13 markets, `717,085` fills, `0` liquidations → **`+$91,973.84` PnL** (paid `$4,875.47` fees).
  - **#1 Loser (`0xba1b080c...`):** Active 55 days, 12 markets, `27,805` fills, `0` liquidations → **`-$54,936.33` PnL**.
  - **Retail Wipeout Pattern:** Ranks #3–#12 by absolute PnL are almost all directional retail traders losing `$1,082 – $2,345` across `2 – 7` liquidations each.
- **Surprisingly Sticky Human Retention:** **`158 / 282` (`56.0%`)** of all-time accounts traded **after** the Dec 17 v7 upgrade! Distribution by active days: `32` (`11.3%`) traded 1 day · `46` (`16.3%`) 2–3 days · `93` (`33.0%`) 4–10 days · **`79` (`28.0%`) 11–30 days** · **`32` (`11.3%`) 31+ days** (`39.4%` active 11+ days!).
- **Capital Deposit Barbell (`rm_deposit_size_hist`, `3,828 SU`):**
  - **Retail (`< $1,000`):** **`880` deposits (`90.7%` of deposit TXs)** across `~135+` wallets = just **`$136,696` (`6.6%` of capital)**.
  - **Mid-Tier (`$1k – $10k`):** `74` deposits (`56` wallets) = `$157,161` (`7.6%`).
  - **Institutional / MM (`>= $10,000`):** Just **`16` deposits (`1.6%` of TXs) by `5` wallets** = **`$1,768,693` (`85.8%` of all deposited capital!)**, including `8` clips `>= $100k` by `2` wallets (`$1,481,713`) — and **zero `$100k+` withdrawals ever** (`$114,596` total withdrawals all-time vs `$2,062,549` total deposits!).
- **Strategic Ecosystem Risk `[WEB/API ENRICHABLE]`:** Per REAL Ecosystem Limited's Terms of Service & roadmap disclosures, REAL Markets plans to migrate eventually to its own sovereign L1 (**"REAL Chain"**). Because REAL Markets + Pyth Lazer currently generate **`~99%` of IOTA Mainnet's fee-paying transaction count and gas burn**, tracking REAL's vault growth, post-v7 organic fee yield, and any withdrawal shift is existential network intelligence.

### 1.6 Signature Interactive Chart Blueprint — REAL Markets
- **Chart 1A (Primary): *Live Market Open Interest & Retail Skew Ledger*** (`#markets/real-markets` · Mobile Lens 1: **Markets**)
  - **Visual Pattern:** Refined Swiss Gallery **Interactive Ranked Ledger** (13 rows sorted by live OI, tabular mono numbers) paired with a split horizontal **Long vs. Short Account Skew** bar per market and click-to-inspect **7D Funding Rate & Daily Fill Sparkline**.
  - **Hand-Drawn Editorial Ink Annotations:** Curved ink arrow pointing to Row #1 **`NVDA-USDT ($204k, 31.9% OI)`** — *"Wall Street on IOTA: synthetic Nvidia stock became the #1 market in just 8 days — without Pyth Lazer"*; secondary ink callout on **`BTC-USDT (35L / 16S)`** — *"Retail crowds long; market makers carry the short book"*.
  - **Dotted-Underline Rollover Terms:** `Open Interest`, `Funding Rate`, `Orderbook Perpetuals`, `Liquidation`.
- **Chart 1B (Companion): *The Dec 17 v7 Quality Inflection*** (Mobile Lens 2: **Activity & Fees**)
  - **Visual Pattern:** Dual-panel Swiss Gallery line + bar chart over 30D: top panel plots daily **Matched Fills** (showing the `-97%` drop on Dec 17 when 2 automated volume bots stopped) overlaid with BTC high-low crash band (Dec 3–4, `70` liquidations); bottom panel plots **Fee Yield (basis points earned per $10k traded)** jumping **`~10×`** on Dec 17 (`0.15 → ~1.2 bps`).
  - **Hand-Drawn Ink Annotation:** Vertical dotted ink divider at `Dec 17 · v7 Upgrade` with arrow: *"97% fewer bot fills — 10× higher real fee yield + 50% on-chain referrals"*.

### 1.7 Pipeline Query Templates — REAL Markets
- **Live OI & Long/Short Skew (`[LIVE SENTIO SQL VERIFIED]`, `204 SU`, 1.1s):**
```sql
WITH fills AS (
  SELECT
    JSONExtractString(fields, 'market_id') AS market_id,
    JSONExtractString(fields, 'account_id') AS account_id,
    toFloat64OrZero(JSONExtractString(fields, 'price', 'value')) / 1e18 AS px,
    toFloat64OrZero(JSONExtractString(fields, 'size', 'value')) / 1e18
      * if(JSONExtractBool(fields, 'is_long'), 1.0, -1.0) AS signed_qty,
    timestamp
  FROM iota.events
  WHERE package_id = '0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8'
    AND type LIKE '%::events::Fill%'
    AND toDate(timestamp) < toDate(now())
),
pos AS (
  SELECT market_id, account_id, sum(signed_qty) AS net_qty
  FROM fills GROUP BY market_id, account_id HAVING abs(net_qty) > 1e-6
),
last_px AS (
  SELECT market_id, argMax(px, timestamp) AS ref_px FROM fills GROUP BY market_id
)
SELECT
  p.market_id,
  round(lp.ref_px, 4) AS ref_px,
  count() AS open_positions,
  countIf(p.net_qty > 0) AS long_accts,
  countIf(p.net_qty < 0) AS short_accts,
  round(sumIf(p.net_qty, p.net_qty > 0) * lp.ref_px, 2) AS long_oi_usd,
  round(sumIf(-p.net_qty, p.net_qty < 0) * lp.ref_px, 2) AS short_oi_usd
FROM pos p JOIN last_px lp ON p.market_id = lp.market_id
GROUP BY p.market_id, lp.ref_px ORDER BY long_oi_usd DESC;
```
- **Live Vault, FeePot & Market Metadata (`[LIVE RPC/GRAPHQL VERIFIED]`, `0 SU`):** GraphQL `objects(filter: {type: "0xee513b1a...::markets::Market"})` + `iota_multiGetObjects` on each market's `FeePot` and vault `0xce941d91...`.

---

## Chapter 2: Pools Finance (`pools-finance`)

### 2.1 Live 14-Pool Inventory, Capital Efficiency & DefiLlama Audit `[LIVE RPC/GRAPHQL VERIFIED]` `[ALREADY IN SNAPSHOT]`
Pools Finance is IOTA Mainnet's primary native **Automated Market Maker (AMM — a spot token-swapping exchange where anyone deposits two tokens into a shared reserve pool and traders swap directly against the pool formula)** decentralized exchange.
- **Exact Fee Structure Verified in Live Pool Objects:** Every one of the **14 live `amm_swap::Pool` objects** uses `isStable = false` (classic constant-product `x * y = k` curve) with a **`0.30%` total swap fee** split **`75%` to Liquidity Providers (`0.225%`)** and **`25%` to the Protocol Treasury (`0.075%`)**.
- **DefiLlama Coverage Gap (`68%` Missing!):** DefiLlama reports **`$181,064`** TVL (`$185,859` intraday Dec 29 API), whereas direct GraphQL reads of all 14 live pools show **`$567,021.27` Mark-to-Market (MTM — valued at live on-chain swap prices) TVL** (`$699,455.21` at VUSD `$1.00` par) — meaning DefiLlama omits **`$385,958` (`68.1%`)** of live MTM liquidity (and omits `$198,202` even in strictly non-VUSD major pools like `IOTA/vIOTA` and `IOTA/USDT0`!).

| Rank | Pool Pair | Live Reserves | MTM TVL (`$`) | TVL Share | 30D Volume (`$`) | 30D Swaps (`Users`) | 30D LP Fees (`0.225%`) | Annualized LP Fee APR | Capital Efficiency (`Ann. Vol / TVL`) | Spot / Peg Status |
|---|---|---|---|---|---|---|---|---|---|---|
| **1** | **`IOTA / VUSD`** | `8.01M IOTA` + `317.0k VUSD` | **`$369,449`** (`$501.7k` Par) | **`65.16%`** | `$8,526.22` | `111` (`37`) | `$19.18` | **`0.06%`** | **`0.28×`** *(Stranded!)* | `1 VUSD = $0.5827` (`-41.73%` depeg) |
| **2** | **`IOTA / vIOTA`** | `3.37M IOTA` + `3.08M vIOTA` | **`$155,488`** | `27.42%` | `$5,220.51` | `269` (`18`) | `$11.75` | **`0.09%`** | **`0.41×`** | `1 vIOTA = 1.0927 IOTA` (`-0.30%`) |
| **3** | **`IOTA / USDT0`** | `575.6k IOTA` + `13,196 USDT0` | **`$26,471`** | `4.67%` | **`$24,358.77`** (`58.1%`!) | **`1,343`** (`24`) | **`$54.81`** | **`2.52%`** | **`11.20×`** *(Workhorse!)* | `1 IOTA = $0.02293` (`-0.59%`) |
| **4** | **`stIOTA / vIOTA`** | `134.1k stIOTA` + `146.8k vIOTA` | `$7,425` | `1.31%` | `$1,753.26` | `189` (`56`) | `$3.94` | `0.65%` | `2.87×` | `1 stIOTA = 1.0949 vIOTA` (`-0.09%`) |
| **5** | **`IOTA / BRA`** | `74.4k IOTA` + `93.2B BRA` | `$3,432` | `0.61%` | `$210.92` | `7` (`5`) | `$0.47` | `0.17%` | `0.75×` | Meme pool |
| **6** | **`vIOTA / TLN`** | `42.3k vIOTA` + `402.2k TLN` | `$2,140` | `0.38%` | `$493.14` | **`498`** (**`63`** — #1 users!) | `$1.11` | `0.63%` | `2.80×` | `$TLN` farm harvest pool |
| **7** | **`IOTA / stIOTA`** | `43.8k IOTA` + `36.6k stIOTA` | `$2,023` | `0.36%` | `$1,343.64` | `168` (`56`) | `$3.02` | **`1.82%`** | **`8.08×`** | `1 stIOTA = 1.1976 IOTA` (`-0.29%`) |
| **8** | `stIOTA / VUSD` | `7,270 stIOTA` + `344 VUSD` | `$402` | `0.07%` | `$6.24` | `34` (`18`) | `$0.01` | `0.04%` | `0.19×` | `1 VUSD = $0.5853` (`-41.47%`) |
| **9–13** | 5 Micro Pools (`stIOTA/iBTC`, `stIOTA/TLN`, `IRT/vIOTA`, `stIOTA/CYB`, `IOTA/IOTAL`) | Dust reserves | `$191` | `0.03%` | `$15.75` | `124` | `$0.03` | `0.03%–0.91%` | `0.13×–4.06×` | Micro / legacy |
| **14** | `USDT0 / VUSD` | `0` / `0` | `$0` | `0.00%` | `$0.00` | `0` (`0`) | `$0.00` | `0.00%` | `0.00×` | Empty (33 lifetime micro-swaps, `$1.96`) |
| — | **ALL 14 POOLS** | — | **`$567,021`** | `100.0%` | **`$41,928.44`** | **`2,743`** (`~175`) | **`$94.34`** (`$31.45` proto) | `0.20%` wtd | `0.90×` wtd | — |

**The Capital Efficiency Paradox:** `92.6%` of Pools Finance's TVL (`$524.9k`) sits in just two pools (`IOTA/VUSD` and `IOTA/vIOTA`) earning **`0.06%–0.09%` annualized LP fees** (virtually zero), because `VUSD` remains `-41.73%` below peg after Virtue's Aug 28 Switchboard exploit. Conversely, **`IOTA/USDT0` holds just `4.67%` of TVL (`$26.5k`) yet drives `58.1%` of all DEX volume (`11.20×` annual turnover, `2.52%` LP APR)** — proving organic spot demand on IOTA wants **`USDT0` rails, not `VUSD`**.

### 2.2 Human vs. Arbitrage Bot Flow & Swap-Size Histogram (30D) `[LIVE SENTIO SQL VERIFIED]`
Querying all `2,743` 30D `SwapEvent`s (`831 SU`) and isolating the **Top 5 automated arbitrage & farm-harvest bots** (`0x0d78...`, `0xb9cf...`, `0xb127...`, `0xf5fc...`, `0x6378...`, active 17–30 days/month) from the **`~170` organic human traders** reveals a clean behavioral split:

| Swap Clip Size (USD) | Top-5 Arb/Harvest Bots (Swaps) | Bots Volume (`$`) | Organic Humans (Swaps / Wallets) | Humans Volume (`$`) | Who Dominates This Tier? |
|---|---|---|---|---|---|
| `< $1` | `273` (`4` bots) | `$63.85` | **`729`** (`76` humans) | `$138.36` | Humans (`$TLN` micro-harvests & dust swaps) |
| `$1 – $10` | **`429`** (`3` bots) | `$1,978.65` | `130` (`44` humans) | `$419.06` | Arb bots (`77%` of count) |
| `$10 – $100` | **`1,000`** (`4` bots) | **`$19,231.98`** | `113` (`32` humans) | `$2,787.80` | **Arb sweet spot (`90%` of count, `87%` of vol)** |
| `$100 – $500` | `10` (`2` bots) | `$1,300.79` | **`48`** (`17` humans) | **`$8,899.24`** | **Humans (`87%` of volume!)** |
| `$500 – $2,000` | `1` (`1` bot) | `$601.00` | **`9`** (`6` humans) | **`$8,440.55`** | **Humans (`93%` of volume!)** |
| `$2,000+` | `0` | `$0.00` | **`1`** (`1` human) | **`$5,456.74`** | **100% Human** |
| **TOTAL (30D)** | **`1,713` (`62.4%` swaps)** | **`$23,176` (`47.0%`)** | **`1,030` (`37.6%` swaps)** | **`$26,142` (`53.0%`)** | **Bots drive tx count; Humans drive real dollars!** |

*(Note: Sentio raw-pool event sum totals `$49.3k` incl. multi-hop routed legs vs `$41.9k` single-sided snapshot total; proportions are identical.)*

### 2.3 18-Month LP Deposit vs. Withdrawal Trend & TokenLabs Farm Catch `[LIVE SENTIO SQL VERIFIED]` `[LIVE RPC/GRAPHQL VERIFIED]`
- **Exact Monthly LP Activity (`7,553` `amm_swap::LiquidityEvent`s, Jul 2025 – Dec 2026, `1,014 SU`):** **`5,984` LP Adds vs `1,569` LP Removes** (`3.8:1` add-to-remove ratio):
  - **Phase 1 — Launch Boom (Jul–Sep 2025):** `829` adds (`233` LPs) in Jul → `569` adds (`119` LPs) in Aug → first net-withdrawal month in **Oct 2025 (`142` adds vs `157` removes)**, followed by a near-complete winter freeze (**Nov 2025–Jan 2026:** just `14–26` adds/month).
  - **Phase 2 — TokenLabs `$TLN` Farming Revival (Feb–Jun 2026):** Liquidity additions exploded **21×** in **Feb 2026 (`555` adds, `114` LPs)** and peaked in **Mar 2026 (`636` adds vs `65` removes)**, settling into a steady **`216–290` adds/month vs `17–52` removes/month** through Dec 2026 (`256` adds from `29` LPs vs `41` removes from `7` LPs).
- **Attribution Discovery (`pools_stake_v1`, `0xb6200217...`):** Inspecting all **8 live `StakePool` objects** proves this contract — currently attributed to `pools-finance` in `entities.yaml` — is actually **TokenLabs' `$TLN` Farming Hub** (`2,456` active farm positions across `TLN` single-staking, `vIOTA → TLN`, `TLN → vIOTA`, `TLN → IOTA`, Pools `vIOTA/TLN` & `stIOTA/vIOTA` LPs, AND **TokenLabs' rival FORGE AMM `vIOTA/USDT0` LP `0xf1b6e1fb...`**, with reward schedules running through Jan 2027 / Jul 2029). That explains why `vIOTA/TLN` has the highest unique swapper count (`63`) on Pools Finance despite just `$2,140` TVL!

### 2.4 Signature Interactive Chart Blueprint — Pools Finance
- **Chart 2A: *Pool Capital Efficiency Matrix (TVL vs. Annualized Turnover)*** (`#defi/pools-finance` · Mobile Lens 1: **Pools & Efficiency**)
  - **Visual Pattern:** Clean Swiss Gallery **Log-Scale Scatter + Ranked Pool Ledger** (X-axis: Live MTM TVL; Y-axis: Annualized Vol/TVL turnover; dot size = 30D USD volume; color = cobalt for `USDT0`/LST pools, warm travertine-amber for depegged `VUSD` pools). Clicking any pool highlights its row and opens a 14-pool live reserve drawer.
  - **Hand-Drawn Ink Annotations:** Two opposing curved ink callouts: top-left at **`IOTA/USDT0`** (*"4.7% of TVL doing 58% of volume — 11.2× annual turnover, 2.52% APR"*) and bottom-right at **`IOTA/VUSD`** (*"65% of TVL trapped at $0.58 VUSD — 0.28× turnover, 0.06% APR"*).
  - **Dotted-Underline Rollover Terms:** `AMM (Automated Market Maker)`, `MTM TVL`, `Capital Efficiency (Vol/TVL)`, `LP Fee APR`.
- **Chart 2B: *Who Actually Trades? Bots vs. Humans by Trade Size*** (Mobile Lens 2: **Flow & LPs**)
  - **Visual Pattern:** Paired horizontal mirror bars across the 6 trade-size tiers (`<$1` to `$2k+`), contrasting **Top-5 Arb Bots** (`1,000` trades in `$10–$100`) against **~170 Humans** (`10 of 11` trades `$500+`), with toggle to **18-Month LP Adds vs. Removes** bar timeline (highlighting the Feb 2026 `$TLN` farm revival!).

### 2.5 Pipeline Query Templates — Pools Finance
- **30D Swap-Size & Human-vs-Bot Split (`[LIVE SENTIO SQL VERIFIED]`, `831 SU`):** Query `iota.events` where `type LIKE '%8708dd8078dcc6f9d26c1b9c62332::amm_swap::SwapEvent%'` over trailing 30 complete UTC days; identify Top-5 multi-day arbitrage addresses (`uniqExact(toDate(timestamp)) >= 15`) and bucket trade USD sizes into `<$1 / $1–10 / $10–100 / $100–500 / $500–2k / $2k+`.
- **Monthly LP Adds vs. Removes (`[LIVE SENTIO SQL VERIFIED]`, `1,014 SU`):**
```sql
SELECT
  formatDateTime(toStartOfMonth(timestamp), '%Y-%m') AS ym,
  countIf(JSONExtractBool(fields, 'is_add_liquidity') = true) AS adds,
  countIf(JSONExtractBool(fields, 'is_add_liquidity') = false) AS removes,
  uniqExact(sender) AS uniq_lps
FROM iota.events
WHERE type LIKE '%8708dd8078dcc6f9d26c1b9c62332::amm_swap::LiquidityEvent%'
  AND toDate(timestamp) < toDate(now())
GROUP BY ym ORDER BY ym;
```

---

## Chapter 3: Cyberperp CPLP (`cyberperp-cplp`)

### 3.1 Live CPLP Vault State vs. DefiLlama `$0` & Dormant Open Interest `[LIVE RPC/GRAPHQL VERIFIED]`
Cyberperp is a **Liquidity-Pool-backed Perpetual Futures DEX** (modeled on GMX's GLP design: liquidity providers deposit `VUSD` into a shared pool to mint `CPLP` receipt tokens, acting as the direct counterparty to leveraged traders).
- **DefiLlama Reports `$0` — On-Chain Vault Still Holds `2,424.79 VUSD`!** Direct GraphQL inspection (`0 SU`) of `GlobalVault` (`0x3f989e9c...`) across all 6 sub-vaults proves the pool was never fully drained:
  - `LiquidityPoolVault`: **`2,342.75 VUSD`** · `TreasuryVault`: **`72.63 VUSD`** · `RebateVault`: **`9.41 VUSD`**
  - `CollateralVault`: **`0.00 VUSD`** · `FeeLiquidityPoolVault`: **`0.00 VUSD`** · `StakingRewardsVault`: **`0.00 VUSD`**
  - **`LiquidityPool` (`0x1e60a8a3...`):** **`1,562.09 CPLP`** still circulating (`highest_price: 1.669984 VUSD/CPLP`), with **`15+` partial `WithdrawalPlan` redemption queues** remaining on-chain.
- **Live Open Interest = `$0.00` Across All 12 `PairState` Objects:** Every single live `PairState` shows `long_open_interest = 0`, `short_open_interest = 0`, and `orders.size = 0` (except `1` stale unexecuted order left in `IOTA_USD`, `last_accrue_timestamp = 1781888150` = **`2026-06-19`**).

### 3.2 Complete 12-Market History & The "Zombie Heartbeat" Discovery `[LIVE SENTIO SQL VERIFIED]`
- **30D "Zombie Bot" Exposed (`cyberperp_30d_functions`, `411 SU`):** Snapshot attribution shows `154` 30D TXs for `cyberperp-cplp` (`1` unique sender, `0.158 IOTA` gas). Decoding all 154 calls reveals **ZERO real trades** — **100% are an automated keeper loop calling:**
  - `76` × `router_trading::restart`
  - `74` × `router_trading::pause`
  - `4` × `rewards_manager::withdraw_fee_stake`
  - **Last real user trade on Cyberperp occurred on `2026-06-19 16:55:50Z`** — more than 6 months ago!
- **All-Time 12-Market Trading History (`15,775` TXs, `4,364` position events across 4 upgraded packages, `446 SU`):**
  - **Total New-Position Open Notional:** **`$6,383,220.68`** (**`$14,195,744.63`** total position event volume incl. opens, increases, closes, liquidations, TP/SL).
  - **Cumulative LP Deposits:** **`594,895.64 VUSD`** (`107` deposits from `48` unique LPs; `185` withdrawal claims from `28` LPs).
  - **Cumulative Trading Fees:** **`$5,683.03 VUSD`** position fees (`$5,670.09` distributed via `DepositFeeEvent`: `60%` `$3,409.77` to CPLP LPs, `20%` `$1,130.16` to Dev Treasury, `20%` `$1,130.16` to Staking).
  - **Liquidations:** **`632` liquidations** totaling **`$3,291,789.11`** (`23.2%` of total event volume!).
  - **Complete 12-Market Breakdown:** **`IOTA_USD`** dominated **`86.6%`** of lifetime volume (`$12,290,109`, `3,112` events, `525` liquidations, `123` unique traders!), followed by `BTC_USD` (`$1,090,000`, `28` users), `ETH_USD` (`$529,304`, `24` users), `SOL_USD` (`$127,064`, `5` users), `XRP_USD` (`$84,670`, `5` users), `ZEC_USD` (`$25,118`), `BNB_USD` (`$25,083`), `HYPE_USD` (`$9,002`), `XAU_USD` Gold (`$7,808`), `XAG_USD` Silver (`$7,342`), `LINK_USD` (`$126`), and `ASTER_USD` (`$120`).

### 3.3 Head-to-Head Forensic Comparison: Cyberperp CPLP vs. REAL Markets `[LIVE SENTIO SQL VERIFIED]` `[LIVE RPC/GRAPHQL VERIFIED]`

| Dimension | Cyberperp CPLP (`cyberperp-cplp`) | REAL Markets Primary (`real-markets-primary`) | Strategic Takeaway |
|---|---|---|---|
| **Architecture & Collateral** | LP-Pool Perps (`CPLP` vault) backed by **`VUSD`** | CLOB Orderbook Perps backed by **`USDT0`** | `VUSD` fragility killed LP-backed perps; `USDT0` + orderbook unlocked institutional depth |
| **Active Lifespan** | Jul 2025 – **Jun 19, 2026** *(Dormant; 30D = pause/restart bot)* | Sep 23, 2026 – **Active Live (`2026-12-29`)** | Complete generational handoff of IOTA derivatives |
| **Live Vault TVL / Live OI** | **`2,424.79 VUSD`** (`~$1,413` MTM) / **`$0.00` OI** | **`$1,951,925 USDT0`** / **`$640,398` OI** | **`1,381×`** larger live collateral base on REAL |
| **All-Time Volume / Fees** | `$14.20M` event vol (`$6.38M` opens) / `$5,683` fees | **`$338.52M`** 1-sided vol / **`$22,201`** fees | REAL did **`24×`** more volume in 3 months than Cyberperp in 11 months |
| **#1 Market Listed** | **`IOTA_USD` (`86.6%` of volume, `123` traders)** | **`NVDA-USDT`** (`31.9%` OI) & **`BTC-USDT`** (`66%` post-v7 fees) | **Unfilled Demand Gap:** `IOTA-USDT` was Cyberperp's entire product-market fit, yet REAL hasn't listed it yet! |
| **Oracle Stack** | Legacy **Pyth Core + Wormhole VAAs** (`8,352` TXs) | **Pyth Lazer** (12 mkts) + **Multi-Signer Custom** (`NVDA`) | Sub-second gas-sponsored oracles replaced manual pull-VAAs |

### 3.4 Signature Interactive Chart Blueprint — Cyberperp CPLP
- **Chart 3A: *The Two Eras of IOTA Perps (Cyberperp vs. REAL Markets)*** (`#markets/perps-comparison` · Mobile Lens 3: **Perps History**)
  - **Visual Pattern:** Continuous monthly timeline (Jul 2025 → Dec 2026) comparing Cyberperp monthly volume/trades (muted slate-gray bars peaking late 2025, dropping to zero Jun 2026) vs. REAL Markets post-Sep 2026 volume & fee yield (crisp cobalt), plus an explicit **`[ DORMANT · BOT-ONLY 30D ]`** status chip on Cyberperp.
  - **Hand-Drawn Ink Annotations:** Curved arrow pointing to Cyberperp's Jul–Dec 2026 flatline: *"154 TXs in 30D look alive — 100% are 1 bot toggling pause/restart. Zero trades since June 19"*; second callout over Cyberperp's `86.6% IOTA_USD` bar: *"Native IOTA perps demand proved real here — still unlisted on REAL Markets"*.
- **Pipeline Query Spec (`[LIVE SENTIO SQL VERIFIED]`, `411 SU`):** Track `iota.move_calls` on Cyberperp packages (`0xfdccf097...`, `0x9ce7f6e1...`) grouped by `(module, function)` so the pipeline automatically flags `is_bot_only_30d = (trade_calls == 0)` instead of showing misleading `154 TXs` as active DeFi!

---

## Chapter 4: Price Oracles — Pyth Lazer (`pyth-lazer`) & Pyth Core (`pyth-core`)

### 4.1 Pyth Lazer (`pyth-lazer`): All 17 Live Feeds, Exact Cadence & `IOTA` Gas Cost `[LIVE RPC/GRAPHQL VERIFIED]` `[LIVE SENTIO SQL VERIFIED]` `[WEB/API ENRICHABLE]`
**Pyth Lazer (`0x8aa43bd5...`)** is Pyth Network's ultra-low-latency verification contract (`14.78M` all-time TXs / `8.50M` 30D TXs / **`21,661.88 IOTA` 30D gas burned**, `100.0%` gas-sponsored).
- **Zero-Event Architecture Verified:** Unlike Pyth Core, `pyth_lazer::update` emits **0 Move events** (`0` rows all-time in `iota.events`) — it performs stateless Ed25519 signature verification against shared object `state::State` (`0xbfaaf85f...`, holding `1` trusted signer key expiring in `2036`) and passes the verified price struct straight into the calling protocol's Programmable Transaction Block (PTB — a multi-step atomic transaction bundle on IOTA Move).
- **All 17 Live Pyth Lazer Feeds Decoded (`pyth_lazer_symbols.json` 4,138-symbol catalog + live `CrossRateSource` objects + 24h gas query `5,442 SU`):**

| Feed Pair (Decoded Pyth Lazer IDs) | Consumer Instance | 24h Updates | Avg Cadence | 24h Gas Burned (Total Dual-Oracle TX) | 24h Gas Allocated to Pyth Lazer | Notes |
|---|---|---|---|---|---|---|
| `ZEC/USD ÷ USDT/USD` (`#66 / #8`) | REAL Primary | `17,347` | `4.98s` | `69.39 IOTA` | `34.69 IOTA` | Bundled 1:1 with `rm_cross_source` (`0.004 IOTA/TX`) |
| `LIT/USD ÷ USDT/USD` (`#2921 / #8`) | REAL Primary | `17,315` | `4.99s` | `69.26 IOTA` | `34.63 IOTA` | Bundled 1:1 with `rm_cross_source` |
| `XMR/USD ÷ USDT/USD` (`#200 / #8`) | REAL Primary | `17,314` | `4.99s` | `69.26 IOTA` | `34.63 IOTA` | Bundled 1:1 with `rm_cross_source` |
| `NEAR/USD ÷ USDT/USD` (`#27 / #8`) | REAL Primary | `17,268` | `5.00s` | `69.07 IOTA` | `34.54 IOTA` | Bundled 1:1 with `rm_cross_source` |
| `ENA/USD ÷ USDT/USD` (`#85 / #8`) | REAL Primary | `17,237` | `5.01s` | `68.95 IOTA` | `34.47 IOTA` | Bundled 1:1 with `rm_cross_source` |
| `HYPE/USD ÷ USDT/USD` (`#110 / #8`) | REAL Primary | `17,120` | `5.05s` | `68.48 IOTA` | `34.24 IOTA` | Bundled 1:1 with `rm_cross_source` |
| `BTC/USD ÷ USDT/USD` (`#1 / #8`) | REAL Primary | `17,119` | `5.05s` | `68.48 IOTA` | `34.24 IOTA` | Bundled 1:1 with `rm_cross_source` |
| `ETH/USD ÷ USDT/USD` (`#2 / #8`) | REAL Primary | `17,115` | `5.05s` | `68.46 IOTA` | `34.23 IOTA` | Bundled 1:1 with `rm_cross_source` |
| `SOL/USD ÷ USDT/USD` (`#6 / #8`) | REAL Primary | `17,111` | `5.05s` | `68.44 IOTA` | `34.22 IOTA` | Bundled 1:1 with `rm_cross_source` |
| `XRP/USD ÷ USDT/USD` (`#14 / #8`) | REAL Primary | `17,110` | `5.05s` | `68.44 IOTA` | `34.22 IOTA` | Bundled 1:1 with `rm_cross_source` |
| `BNB/USD ÷ USDT/USD` (`#15 / #8`) | REAL Primary | `17,095` | `5.05s` | `68.38 IOTA` | `34.19 IOTA` | Bundled 1:1 with `rm_cross_source` |
| `XAUT/USD ÷ USDT/USD` (`#172 / #8`) | REAL Primary | `17,074` | `5.06s` | `68.30 IOTA` | `34.15 IOTA` | Tether Gold spot feed |
| **`NVDA/USDT` *(Non-Pyth Comparison)*** | REAL Primary | `17,135` | `5.04s` | **`51.41 IOTA`** | **`0.00 IOTA`** | Dual custom `CrossSource` (`NVDA---EXTENDED` + `24_7`; **25% cheaper gas!**) |
| **`5` Staging Feeds (`LIT`, `ETH`, `SOL`, `BTC`, `BNB`)** | REAL Secondary (`0x425c02a9`) | `16,901–17,021` ea | `5.08s–5.11s` | **`169.31 IOTA`** (`33.8–34.0` ea) | **`169.31 IOTA`** | Single-feed TX (`0.002 IOTA/TX`) feeding `4` paused + `1` staging mkt! |
| **TOTAL 24H LIVE ORACLE FOOTPRINT** | `31` feed objects | **`~290,000` TXs/day** | **`~5.0s`** | **`1,045.62 IOTA/day`** | **`994.21 IOTA/day`** *(with Lazer)* | **`~31,370 IOTA/month`** burned keeping prices fresh on IOTA! |

- **SECOND LIVE CONSUMER DISCOVERED (`pyth_lazer_coinvoked_30d`, `5,875 SU`):** Everyone assumed Pyth Lazer was used solely by REAL Markets — our co-invocation matrix proves **TWO distinct consumer ecosystems call Pyth Lazer on Mainnet**:
  1. **REAL Markets Primary & Secondary:** `>99.99%` of calls (`8.50M` TXs/30D, `~21,659 IOTA` gas).
  2. **Virtue Money (`VUSD` CDP Protocol):** Co-invokes `0x8aa43bd5...` (`pyth-lazer`) alongside `0x24e3bae5...::pyth_lazer_rule` and Virtue's core packages (`0x1fcc7555...`, `0x7400af41...`, `0xb0ca0191...`) — **`~40+` TXs in 30D (`~1.8 IOTA` gas)**! This proves Virtue Money migrated its `IOTA/USD` collateral oracle off legacy Pyth Core (and off Switchboard after the Aug 28, 2026 exploit) onto **Pyth Lazer**!

### 4.2 Pyth Core (`pyth-core`): All 13 Legacy Feeds & Exact Shutdown Timestamp `[LIVE RPC/GRAPHQL VERIFIED]` `[LIVE SENTIO SQL VERIFIED]`
**Pyth Core (`0x7792c84e...`)** is the legacy pull-oracle requiring Wormhole Guardian Verifiable Action Approvals (VAAs — multi-signature cross-chain attestations signed by Wormhole's 19 guardian nodes). It recorded **`19,640` all-time TXs (`357.00 IOTA` gas)** and **`0` TXs in the last 90+ days**.
- **All 13 Live `PriceInfoObject`s Decoded (via Pyth Hermes catalog + `812 SU` all-time query):**
  1. `Crypto.IOTA/USD`: **`14,532` updates** (Jun 22, 2025 – **`2026-08-25 14:02:51Z`**)
  2. `Crypto.BTC/USD`: **`8,502` updates** (Jul 14, 2025 – **`2026-08-25 14:02:51Z`**)
  3. `Crypto.ETH/USD`: `353` updates (last Mar 13, 2026) · 4. `Crypto.SOL/USD`: `159` · 5. `Crypto.XRP/USD`: `82` · 6. `Crypto.BNB/USD`: `59` · 7. `Metal.XAU/USD` Gold: `25` · 8. `Crypto.ZEC/USD`: `24` · 9. `Metal.XAG/USD` Silver: `19` · 10. `Crypto.HYPE/USD`: `12` · 11. `Crypto.ASTER/USD`: `4` · 12. `Crypto.LINK/USD`: `4` · 13. `Crypto.SUI/USD`: `1` (May 7, 2025 genesis deployment test).
- **Exact Consumer Attribution (`pyth_wormhole_coinvoked_all`, `11,479 SU`):** Pyth Core + Wormhole were co-invoked by **exactly two protocols in IOTA history**:
  - **Virtue Money (`VUSD`):** `~11,200` TXs (`~275 IOTA` gas, Jun 2025 – **`2026-08-25 14:02:51Z`**).
  - **Cyberperp (`CPLP`):** **`8,352` TXs** (`5,203` on v2 + `3,149` on v1; `81.72 IOTA` gas, Jul 2025 – **`2026-06-19 16:55:50Z`**).
- **Forensic Smoking Gun:** Pyth Core stopped updating permanently on **`2026-08-25 14:02:51Z`** — **exactly 3 days before Virtue Money's `2026-08-28` Switchboard oracle exploit** — before Virtue later adopted Pyth Lazer (`0x24e3bae5...::pyth_lazer_rule`)!

### 4.3 Signature Interactive Chart Blueprint — Pyth Lazer & Pyth Core
- **Chart 4A: *Live Price Feeds Ledger & Daily `IOTA` Burn*** (`#infra/oracles` · Mobile Lens 1: **Live Feeds**)
  - **Visual Pattern:** Refined Swiss Gallery **Ranked Ledger** of all 17 live Pyth Lazer feeds + NVDA custom feed, displaying Decoded Ticker, Cadence (`4.98s`), Updates/24h, Daily `IOTA` Burn, and Consumer Badge (`REAL Primary`, `REAL Staging`, `Virtue Money`). Paired with a slim horizontal **Oracle Era Timeline** comparing `Pyth Core` (Jun 2025 – Aug 25, 2026, `19.6k` TXs) against `Pyth Lazer` (Sep 2026 – present, `14.78M` TXs — a **`750×` throughput leap**!).
  - **Hand-Drawn Ink Annotations:** Curved ink note at `2026-08-25` on the timeline: *"Pyth Core froze 3 days before Virtue's exploit — Virtue later migrated to Pyth Lazer"*; arrow at the 5 Secondary rows: *"169 IOTA/day burned feeding 4 paused staging markets"*.
  - **Dotted-Underline Rollover Terms:** `Price Oracle`, `PTB (Programmable Transaction Block)`, `VAA (Cross-Chain Proof)`, `Cadence`.

### 4.4 Pipeline Query Templates — Oracles
- **24h Per-Feed Cadence & Exact `IOTA` Gas Allocation (`[LIVE SENTIO SQL VERIFIED]`, `5,442 SU`):** Query `iota.move_calls` over the last complete UTC day joining `iota.transactions` (`computation_cost / 1e9`), grouping by the shared `CrossRateSource` / `CrossSource` object argument (`arguments[0]`) and counting co-invocations of `0x8aa43bd5...` (`pyth-lazer`), then mapping feed IDs via cached `pyth_lazer_symbols.json` (`[WEB/API ENRICHABLE]`).
- **Consumer Co-Invocation Monitor (`[LIVE SENTIO SQL VERIFIED]`, `5,875 SU`, run weekly):** Group `iota.move_calls` transactions containing `0x8aa43bd5...` by `arraySort(groupUniqArray(package))` to automatically detect any NEW DeFi protocol adopting Pyth Lazer on IOTA!


---

## Chapter 5: Cross-Chain Bridges & Stablecoin — LayerZero V2 (`layerzero-v2`), USDT0 (`usdt0`) & Wormhole Core (`wormhole-core`)

### 5.1 LayerZero V2 (`layerzero-v2`): Separating `98.65%` Heartbeat Noise from Real Cross-Chain Traffic `[LIVE RPC/GRAPHQL VERIFIED]` `[LIVE SENTIO SQL VERIFIED]`
**LayerZero V2 (`0xb8e0cd76...`, 9 packages)** is IOTA Mainnet's active cross-chain messaging stack (`EndpointV2` verified live at **`EID 30423`** = IOTA L1 Mainnet; Ultra Light Node `ULN302` configured with a **3-of-3 Decentralized Verifier Network [DVN — independent security verifiers that must all agree before a cross-chain transfer executes] quorum**: `0x1f4fa...`, `0x28500...`, `0xa5606...`, requiring `15` Ethereum block confirmations).
- **The `98.65%` Gas-Oracle Illusion (`lz_v2_events_and_calls`, `4,439 SU`):** LayerZero V2 has **`748,406` all-time TXs (`25,320` in 30D; `750.12 IOTA` all-time gas)**. Yet **`738,272` of those TXs (`98.65%`) are NOT bridge transfers** — they are automated `price_feed::set_price` (`477k+`) and `set_price_for_arbitrum` (`261k+`) keeper calls updating remote chain gas-fee conversion tables!
- **100% Complete Census of ALL Real LayerZero Cross-Chain Messages on IOTA Mainnet (`lz_oapps_from_calls`, `8,049 SU` + live `CoinMetadata` RPC decode):**
  Across IOTA's entire history, LayerZero V2 delivered exactly **`1,193` inbound `execute_lz_receive`** + **`684` outbound `endpoint_v2::send`** = **`1,877` real cross-chain messages**, fully decoded to every Omnichain Application (OApp):

| Rank | OApp Package | Decoded Asset / App `[LIVE RPC/GRAPHQL VERIFIED]` | Decoded Peer Chain (`EID`) | Inbound / Outbound TXs | Real Msg Share | Bridged Volume & Active Window |
|---|---|---|---|---|---|---|
| **1** | `0xe6a11eb6...` | **`USDT0` (Omnichain Tether, 6 dec)** | **Ethereum Mainnet (`EID 30101`)** | `1,005` IN / `523` OUT (`1,545` LZ calls) | **`82.3%`** | **`$2,084,203` IN / `$105,295` OUT** (Apr 7 – Dec 29, 2026; **Active**) |
| **2** | `0xfdbeee28...` | **`CYB` (`CyberPerp.io` Utility/Gov Token, 6 dec)** | **IOTA EVM (`EID 30284`)** | `161` IN (`37` u) / `115` OUT (`22` u) | **`14.9%`** | **`926,568 CYB` IN / `212,817 CYB` OUT** (`713,751 CYB` net on L1; Nov 28, 2025 – Nov 12, 2026) |
| **3** | `0x980f5583...` | LayerZero Official `counter` Smoke-Test OApp | Cross-chain compose test | `6` IN / `13` OUT (`19` TXs) | `1.0%` | Testnet-style mainnet smoke tests (Oct 30 – Nov 25, 2025) |
| **4** | `0xb1f57684...` | `MUSDT` (Mock USDT, `iotaspam.io` test OFT) | **IOTA EVM (`EID 30284`)** | `3` IN / `4` OUT (`7` TXs) | `0.4%` | Developer test token (Dec 1–2, 2025) |
| **5** | `0xed312b3f...` | Test OFT (`0xed312b3f...`) | **Arbitrum (`EID 30110`)** | `2` IN / `3` OUT (`5` TXs) | `0.3%` | Developer test transfers (Dec 2–3, 2025) |
| **6** | `0x50e4261b...` | `MYOFTAPP` (Paused Test OFT, `100 bps` fee) | **BNB Smart Chain (`EID 30102`)** | `2` IN (`8` config/msg calls) | `0.4%` | Paused immediately on launch day (Nov 27, 2025) |
| **7+** | `0x7a5630ec...` & 9 single-TX OApps | Micro / Test OFTs (incl. **Sui `EID 30378`**) | Sui (`30378`) + misc | `~13` TXs total | `0.7%` | 1–2 TX integration tests (Nov 2025 – Sep 2026) |

**Key Bridge Insight:** Outside of `USDT0` from Ethereum (`82.3%`) and CyberPerp's `$CYB` migrating from IOTA EVM (`14.9%`), **zero other production assets bridge over LayerZero V2 onto IOTA Mainnet** today.

### 5.2 USDT0 (`usdt0`): Net Flows, Whale vs. Retail Barbell & Exact Post-Bridge Accounting `[ALREADY IN SNAPSHOT]` `[LIVE SENTIO SQL VERIFIED]`
**USDT0 (`0xe6a11eb6...`, shared OFT treasury `0x7fdb961e...`)** is Tether's Omnichain Fungible Token (OFT — a cross-chain token standard that burns tokens on the source chain and mints 1:1 native tokens on the destination chain) bridged exclusively from **Ethereum Mainnet (`EID 30101`)**.
- **Exact Reconciliation (Dec 29 Live Supply vs. Cumulative Flows):**
  - **All-Time Bridge Flows (`2026-04-07` to `2026-12-28`):** `1,005` Inbound (`$2,084,203.35`) − `523` Outbound (`$105,294.63`) = **`+$1,978,908.72` net inflow** across **`436` unique human/MM addresses** (parsed strictly from `OFTReceivedEvent.to_address` and `OFTSentEvent.from_address`, never the LayerZero executor address!).
  - **Live Dec 29 On-Chain Supply:** **`$1,979,002.95`** (`+$94.23` intraday Dec 29 delta — **99.995% penny-exact match!**).
  - **Acceleration in Trailing 30D:** `+$1,008,252.01` net inflow (`$1,062,547` IN vs `$54,295` OUT) — **more than half (`50.9%`) of all net USDT0 ever bridged to IOTA arrived in the last 30 days!**
- **Ticket-Size Barbell (`usdt0_ticket_size_hist`, `633 SU`) — Retail Count, Whale Capital:**

| Transfer Size Tier | Inbound TXs (`%` of TXs) | Inbound Users | Inbound Volume (`%` of Vol) | Outbound TXs (`%` of TXs) | Outbound Users | Outbound Volume (`%` of Vol) |
|---|---|---|---|---|---|---|
| `< $10` | `215` (`21.4%`) | `45` | `$822.54` (`0.04%`) | `132` (`25.2%`) | `35` | `$480.06` (`0.46%`) |
| `$10 – $100` | `375` (`37.3%`) | `143` | `$13,920.20` (`0.67%`) | `211` (`40.3%`) | `98` | `$5,960.82` (`5.66%`) |
| `$100 – $1,000` | `326` (`32.4%`) | `185` | `$128,666.72` (`6.17%`) | `166` (`31.7%`) | `106` | `$61,118.99` (`58.05%`) |
| **`Subtotal Retail (< $1k)`** | **`916` (`91.1%`!)** | — | **`$143,409.46` (`6.88%`)** | **`509` (`97.3%`!)** | — | **`$67,559.87` (`64.16%`)** |
| `$1,000 – $10,000` | `73` (`7.3%`) | `58` | `$159,966.47` (`7.68%`) | `13` (`2.5%`) | `12` | `$22,004.50` (`20.90%`) |
| `$10,000 – $100,000` | `8` (`0.8%`) | `5` | `$299,114.03` (`14.35%`) | `1` (`0.2%`) | `1` | `$15,730.27` (`14.94%`) |
| `$100,000+` | **`8` (`0.8%`)** | **`2`** | **`$1,481,713.35` (`71.09%`!)** | **`0` (`0.0%`)** | **`0`** | **`$0.00` (`0.00%`)** |
| **`Subtotal Whales (>= $10k)`** | **`16` (`1.6%`)** | **`7`** | **`$1,780,827.38` (`85.44%`!)** | **`1` (`0.2%`)** | **`1`** | **`$15,730.27` (`14.94%`)** |

- **WHERE BRIDGED `USDT0` ACTUALLY GOES ON IOTA (`usdt0_where_it_goes`, `11,471 SU`, 100.00% Reconciled!):**
  By tracing every `USDT0` balance change across all IOTA transactions from genesis to `2026-12-28`, we accounted for **100.00% of the `$1,978,908.72` circulating supply**:
  1. **`REAL Markets Primary Vault` (`0xce941d91...`):** **`$1,947,953.87` (`98.44%`)** (`$1,951,925` live Dec 29; `$2,062,549` deposited − `$114,596` withdrawn across `284` senders).
  2. **`Pools Finance (IOTA/USDT0)` (`0x40614d32...`):** **`$12,643.95` (`0.64%`)** (`$13,196` live Dec 29; `1,937` swap/LP TXs across `68` senders).
  3. **`Idle User Wallets`:** **`$12,556.01` (`0.63%`)** sitting across **`73` wallets with `> $0`** (`51` non-dust wallets).
  4. **`REAL Markets Secondary Vault` (`0x2e4f0f46...`):** **`$3,435.00` (`0.17%`)** (`8` senders).
  5. **`TokenLabs FORGE vIOTA/USDT0 + Virtue PSM + Other Contracts`:** **`$2,319.86` (`0.12%`)**.
  - **Bottom Line:** `USDT0` on IOTA Mainnet is **not yet a general-purpose DeFi stablecoin** — it is almost exclusively **`98.61%` margin collateral funding REAL Markets** (`$1.955M` across Primary + Secondary), with just **`$27.5k` (`1.39%`)** circulating across the entire rest of IOTA DeFi and user wallets!

### 5.3 Wormhole Core (`wormhole-core`): Zero Token Bridges Ever `[LIVE RPC/GRAPHQL VERIFIED]` `[LIVE SENTIO SQL VERIFIED]`
- **Live Contract State (`0xd43b448a...`):** `guardian_set_index = 7` (`8` guardian sets), only **`7` consumed governance VAAs** all-time.
- **Forensic Verdict (`pyth_wormhole_coinvoked_all`, `11,479 SU`):** Out of **`19,647` all-time Wormhole TXs (`357.03 IOTA` gas)**, **`19,639` (`99.96%`) were co-invoked solely to verify Pyth Core price VAAs** for Virtue Money and Cyberperp; the remaining **`8` TXs (`0.04%`)** were Wormhole guardian-set admin transactions. **ZERO cross-chain asset transfers or Wormhole Portal/NTT token bridges have ever executed on IOTA Mainnet**, and Wormhole has been **100% silent since `2026-08-25 14:02:51Z`**.

### 5.4 Signature Interactive Chart Blueprint — Bridges & USDT0
- **Chart 5A: *Where Every Bridged Dollar Goes (USDT0 Flow Bar + Destination Split)*** (`#bridges/usdt0` · Mobile Lens 1: **Capital Flow**)
  - **Visual Pattern:** Swiss Gallery **Proportional Destination Bar** (not a noisy 3D Sankey — a razor-sharp horizontal stacked architectural bar with exact mono callouts) mapping `Ethereum (EID 30101) → $2.08M IN / -$105k OUT → $1.98M Net` directly into the 5 verified destinations (`98.44%` REAL Primary · `0.64%` Pools Finance · `0.63%` Idle Wallets · `0.17%` REAL Staging · `0.12%` Other), paired with a **Weekly Net Inflow vs. Outflow** timeline.
  - **Hand-Drawn Ink Annotations:** Curved ink loop around the `98.44%` cobalt block: *"98.4 cents of every bridged USDT0 dollar sits inside REAL Markets' margin vault — only $27.5k circulates elsewhere on IOTA"*; second callout over the `Ticket-Size Barbell` companion panel: *"91% of bridge TXs are retail (<$1k), but 7 whales brought 85% of the dollars — and none have exited"*.
- **Chart 5B: *Bridge Reality Check (LayerZero V2 vs. Wormhole Core)*** (Mobile Lens 2: **Corridors & Infra**)
  - **Visual Pattern:** Two-row architectural strip showing (1) **LayerZero V2:** `98.65%` Gas-Price Heartbeats (`738k` TXs) vs `1.35%` Real Messages (`1,877`: `82.3%` USDT0 ↔ ETH, `14.9%` `$CYB` ↔ IOTA EVM, `2.8%` tests), and (2) **Wormhole Core:** `99.96%` Legacy Pyth Price Proofs (`0` Token Bridges Ever · Dormant since Aug 25, 2026).
  - **Dotted-Underline Rollover Terms:** `OFT (Omnichain Fungible Token)`, `EID (LayerZero Chain ID)`, `DVN Quorum`, `VAA (Guardian Proof)`.

### 5.5 Pipeline Query Templates — Bridges & USDT0
- **USDT0 Destination Accounting (`[LIVE SENTIO SQL VERIFIED]`, `11,471 SU`, run daily or weekly):** Sum `iota.balance_changes` where `coin_type LIKE '%e6a11eb6...::usdt0::USDT0%'` joined to `iota.move_calls` package buckets (`real_markets_primary`, `real_markets_secondary`, `pools_finance`, `usdt0_bridge_oft`, `other`) so any future shift of `USDT0` out of REAL Markets into Pools Finance / lending / wallets surfaces automatically!
- **USDT0 Ticket-Size Histogram (`[LIVE SENTIO SQL VERIFIED]`, `633 SU`):** Bucket `OFTReceivedEvent` (`amount_received_ld / 1e6`) & `OFTSentEvent` (`amount_sent_ld / 1e6`) on `0xe6a11eb6...` into 6 tiers (`<$10` to `$100k+`).

---

## Chapter 6: IOTA Names (`.iota` — `iota-names`)

### 6.1 Registrations, Revenue, Pricing Tiers & Zero Secondary Liquidity `[ALREADY IN SNAPSHOT]` `[LIVE RPC/GRAPHQL VERIFIED]`
**IOTA Names (`0x6d2c7436...` core registry + `0x7f58de1c...` genesis auctions + `0x53d3d37f...` payments)** is IOTA's official Move decentralized naming service (`NameRecord` NFTs mapping human names like `alice.iota` to wallet addresses).
- **Exact Live Registry Census (Dec 29, 2026):** **`3,111` active `NameRecord`s** (`2,938` top-level `.iota` domains + `173` subnames, led by `clueless.iota` with `25` subnames and `bookings.iota` with `13`).
- **Complete Primary Treasury Revenue (`483,142.85 IOTA` / `$11,143.21`):**
  - **Genesis Auctions (Jan–Feb 2026):** `2,497` domains won for **`373,492.85 IOTA`** (`77.3%` of revenue; `#1` bid `iot.iota` = `13,630 IOTA`, `#2` `defi.iota` = `4,360 IOTA`, `#3` `vip.iota` = `4,310 IOTA`, `#4` `pay.iota` = `4,220 IOTA`, `#5` `identity.iota` = `4,060 IOTA`).
  - **Direct Registrations (Feb–Dec 2026):** `298` registrations (`499` domain-years) for **`41,550.00 IOTA`** — collapsed from `2,119` added in Jan 2026 and `633` in Feb 2026 down to just **`2–14` new domains/month in Q4 2026** (`14` in Dec 2026).
  - **Renewals:** `194` renewal TXs (`469` domain-years) for **`68,100.00 IOTA`** (notably `93` renewals in Jul 2026 for `14,400 IOTA` and `19` big multi-year renewals in Nov 2026 for `28,750 IOTA`).
  - **Live Treasury Balance:** **`59,900.00 IOTA`** sitting on-chain (`49,750 IOTA` withdrawn and staked in Epoch 424).
- **Name-Length Distribution (`2,938` Top-Level Names):**
  - **3-character (`1,500 IOTA/yr`):** `91` (`3.10%` — e.g., `ceo.iota`, `doc.iota`, `key.iota`, `pro.iota`)
  - **4-character (`250 IOTA/yr`):** `267` (`9.09%` — e.g., `call.iota`, `city.iota`, `send.iota`, `nfts.iota`)
  - **5-character (`50 IOTA/yr`):** `510` (`17.36%`) · **6–10 chars (`50 IOTA/yr`):** `1,432` (`48.74%`) · **11+ chars (`50 IOTA/yr`):** `638` (`21.72%`).
- **Secondary Marketplace Liquidity = Literally Zero:** Across Kiosk and TradePort, **`0` secondary marketplace sales have ever filled (`0.00 IOTA` volume)** — `19` TradePort bids were placed (top bid `160 IOTA`), and **all `19` were cancelled**. *(Private peer-to-peer wallet transfers or off-chain OTC deals are `[UNOBSERVABLE]` in marketplace events.)*

### 6.2 Mega-Squatter Forensics vs. Real Personal Users & Reverse-Resolution Gap `[LIVE SENTIO SQL VERIFIED]`
Joining all `2,795` primary domain purchases (`2,497` auctions + `298` direct registrations across **`380` unique buyer wallets**) against `ReverseLookupSetEvent` (`638 SU` + `611 SU`) uncovers the **defining structural risk of `.iota` Names**:

| Buyer Tier | Unique Wallets (`%` of Buyers) | Domains Purchased (`%` of Supply) | `IOTA` Spent | Wallets With Reverse Lookup Set | Reverse-Resolution Adoption Rate |
|---|---|---|---|---|---|
| **`51+` Names (Mega-Squatters)** | **`9` (`2.4%`)** | **`1,280` (`45.8%`!)** | **`187,576.36 IOTA`** (`45.2%`) | `2 / 9` | **`22.2%`** *(Speculators!)* |
| `11 – 50` Names (Portfolio Hoarders) | `37` (`9.7%`) | `753` (`26.9%`) | `127,806.21 IOTA` | `15 / 37` | `40.5%` |
| `4 – 10` Names (Small Collectors) | `67` (`17.6%`) | `412` (`14.7%`) | `55,403.64 IOTA` | `26 / 67` | `38.8%` |
| `2 – 3` Names (Enthusiasts) | `64` (`16.8%`) | `147` (`5.3%`) | `24,371.88 IOTA` | `33 / 64` | **`51.6%`** |
| **`1` Name (Personal Users)** | **`203` (`53.4%`)** | **`203` (`7.3%`)** | `19,884.76 IOTA` | `104 / 203` | **`51.2%`** *(Real Identity!)* |
| **TOTAL (`380` Buyers)** | **`380` (`100%`)** | **`2,795` (`100%`)** | **`415,042.85 IOTA`** *(excl. renewals)* | `180 / 380` *(222 total live incl. transfers)* | `47.4%` of buyers (`7.1%` of all `3,111` names!) |

- **Who Are the Top Mega-Squatters & What Did They Hoard? (`iota_names_squatters_samples`, `638 SU`):**
  1. **`0xeb0f6124...` (`426` names, `23,993 IOTA`, NO reverse lookup):** Hoarded institutional RWA buzzwords (`onchainsettlement.iota`, `tokenizationprotocol.iota`, `tokenizedequity.iota`, `identityframework.iota`, `riskmanagement.iota`) — **AND is also the #2 IOTA Punks holder (`409` punks)!**
  2. **`0xcf1d006d...` (`263` names, `48,236.64 IOTA`, NO reverse lookup):** Hoarded IOTA enterprise/trade-finance brand keywords (`dhlexpress.iota`, `transnet.iota`, `boltearth.iota`, `sonatrachspa.iota`, `identity.iota`, `world.iota`, `verify.iota`, `tariff.iota`, `kyc.iota`).
  3. **`0xc8a7534e...` (`128` names, `13,110 IOTA`, NO reverse lookup):** Sovereign countries, trade blocs & ports (`usa.iota`, `spain.iota`, `italy.iota`, `rotterdam.iota`, `mercosur.iota`, `vatican.iota`).
  4. **`0x56634ac0...` (`102` names, `13,750 IOTA`, rev=Yes):** Global consumer & football trademarks (`red-bull.iota`, `deutsche-telekom.iota`, `nivea.iota`, `man-united.iota`, `general-electric.iota`, `ronaldo.iota`).
  5. **`0x9b82bf48...` (`101` names, `33,250 IOTA`, NO reverse lookup):** German & short dictionary generics (`stiftung.iota`, `bild.iota`, `chf.iota`, `deal.iota`, `glas.iota`).
  6. **`0x3b248fb9...` (`66` names, `10,910 IOTA`, NO reverse lookup):** German DAX/industrial trademarks (`daimlertruckholding.iota`, `hapag-lloyd.iota`, `miele.iota`, `benteler.iota`, `ebayinc.iota`, `aliexpress.iota`).
- **The Imminent `2027-Q1` Renewal Cliff (`2,693` Records = `87.27%`!):** Because `2,303` records expire in **Jan 2027** and `363` in **Feb 2027** (literally **days away from our Dec 29, 2026 snapshot!**), `.iota` Names' 2027 survival and treasury cashflow depend overwhelmingly on whether **just 9 trademark/keyword squatters** choose to renew `1,280` speculative names that have generated **`0` secondary marketplace sales**!

### 6.3 Signature Interactive Chart Blueprint — IOTA Names (`.iota`)
- **Chart 6A: *The Jan–Feb 2027 Renewal Cliff & Squatter Concentration*** (`#consumer/iota-names` · Mobile Lens 1: **Renewal Cliff**)
  - **Visual Pattern:** Swiss Gallery **Monthly Expiration Histogram** (Jan 2027 towering at `2,303` expiring names + Feb 2027 at `363`, dwarfing every other month at `3–50`), paired side-by-side with a **Buyer Concentration vs. Reverse-Resolution Rate** grouped bar (`51.2%` reverse-lookup adoption among 203 single-name personal users vs just `22.2%` among the 9 mega-squatters holding `45.8%` of supply!).
  - **Hand-Drawn Ink Annotations:** Bold curved ink warning over the Jan–Feb 2027 tower: *"87.3% of all .iota names expire in the next 60 days — 9 squatters control nearly half of them, with 0 marketplace sales so far"*; inline sample tag chips under the squatter tier (`dhlexpress.iota · red-bull.iota · daimlertruckholding.iota`).
  - **Dotted-Underline Rollover Terms:** `Reverse Resolution`, `Kiosk / TradePort`, `Renewal Cliff`.
- **Pipeline Query Template (`[LIVE SENTIO SQL VERIFIED]`, `638 SU` + `611 SU`):** Union `TransactionEvent` (`is_renewal = false`, `0x53d3d37f...`) + `AuctionFinalizedEvent` (`0x7f58de1c...`), extract `JSONExtractString(fields, 'name', 'labels', 2)` for actual domain names, and LEFT JOIN `ReverseLookupSetEvent` senders to track monthly squatter renewal retention live throughout Q1 2027!

---

## Chapter 7: Community NFTs & Social Incentives — IOTA Punks (`iotapunks`) & LiquidLink (`liquidlink`)

### 7.1 IOTA Punks (`iotapunks`): The Pre-Shutdown Migration Rush & Single-Vault Shock `[LIVE SENTIO SQL VERIFIED]` `[LIVE RPC/GRAPHQL VERIFIED]`
**IOTA Punks (`0x65034c53...`)** is IOTA's flagship 15,555-piece 32×32 pixel-art NFT collection (featuring community traits like `Dom` and `Holger` characters with on-chain `ranking`/`rarity` metadata), migrating from legacy IOTA EVM (Layer 2) to IOTA Rebased L1 via a single relayer wallet (`0x8ccc495e...`, calling `iotapunks::mint_by_relayer`, spending `0.001 IOTA`/mint = `13.83 IOTA` all-time gas).
- **The Dec 2026 Migration Rush Ahead of the Jan 31, 2027 IOTA EVM Shutdown (`punks_sample_and_monthly`, `621 SU`):**
  - **Total Bridged onto L1 (`2026-12-28`):** **`13,827` of `15,555` (`88.89%`)** — leaving **`1,728` punks (`11.11%`) still unbridged** with just **33 days remaining** before IOTA EVM permanently shuts down on **`2027-01-31`**!
  - **Monthly Timeline:** Apr 2026 launch (`416` punks, `13` recipients) → 7-month trickle from May to Nov 2026 (`14, 0, 1, 30, 26, 15, 1` = just `87` punks!) → **MASSIVE Dec 2026 surge: `13,324` punks (`96.36%` of all L1 punks!) minted in 25 days** (last mint `2026-12-25 22:52Z`)!
- **THE BOMBSHELL HOLDER DISTRIBUTION (`punks_mint_recipient_dist`, `209 SU`):**
  Across all **`13,827` bridged L1 punks**, there are **ONLY `31` UNIQUE MINT RECIPIENT WALLETS** (median `6` punks/wallet):

| Holder Tier | Recipient Wallets | Punks Received | Share of L1 Supply | Forensic Finding |
|---|---|---|---|---|
| **`501+` (Single Mega-Vault)** | **`1`** (`0x86c8f0e7...`) | **`13,139`** | **`95.02%`!!** | Swept Dec 2–19, 2026 (`17` days); holds `0.998 IOTA` and has sent **`0` outbound TXs ever** (custodial migration vault / treasury escrow!) |
| **`101 – 500` (Whales)** | **`2`** | **`512`** | **`3.70%`** | **`#2` `0xeb0f6124...` (`409` punks, Apr–Dec 2026)** = **EXACT SAME WALLET as `#1` `.iota` squatter (`426` domains!)**; `#3` `0x2ecc489e...` (`103` punks, Apr–May 2026) |
| `21 – 100` | `1` (`0x57e1cfed...`) | `25` | `0.18%` | Bridged Sep–Dec 2026 |
| `6 – 20` | `13` | `121` | `0.88%` | Community collectors (`7–16` punks each; `6` diamond-hand wallets from Apr 2026 held `250+` days!) |
| `2 – 5` | `6` | `22` | `0.16%` | Small collectors |
| `1` Punk | `8` | `8` | `0.06%` | Individual PFP holders |
| **TOTAL** | **`31` Wallets** | **`13,827`** | **`100.0%`** | **Excluding the 1 custodial vault (`13,139`), only `688` punks across `30` real collector wallets!** |

- **Marketplace Sales, Kiosk Wrapping & Diamond-Hand Duration (`punks_marketplace_events`, `610 SU` + live GraphQL check):**
  - **Kiosk / TradePort Secondary Sales = `0` Ever:** The only non-mint events referencing `IotaPunk` across the entire chain are `1` `TransferPolicyCreated` (`2026-04-14`) and `1` `Display::VersionUpdated` (`2026-08-28`). Zero marketplace listings or trades!
  - **Diamond-Hand Holding Duration:** Early April 2026 migrators (`13` wallets, `416` punks — incl. `0x2ecc489e...` with `103` punks) have held on L1 for **`240–258` days**; the Dec 2026 wave (`13,324` punks) has a `3–26`-day L1 tenure (though originating from legacy EVM holdings).
  - **Honest Observability Disclosure (`[UNOBSERVABLE]` in Sentio SQL; `[LIVE RPC/GRAPHQL VERIFIED]` via GraphQL):** Live testing proved Sentio's `iota.object_changes` table returns **`0` rows** for `IotaPunk` owned NFT objects (`object_id` lookup returned empty even for verified mint digests!). However, live GraphQL `objects(filter: {type: "0x65034c53...::iotapunks::IotaPunk"})` works cleanly (and revealed a mix of `AddressOwner` and `Parent` Kiosk-wrapped objects on our 50-node sample). Full live current-holder reconciliation after private P2P transfers therefore requires **GraphQL pagination (`0 SU`)** rather than Sentio SQL.

### 7.2 LiquidLink (`liquidlink`): Campaign Bursts vs. Zero Post-Campaign Human Stickiness `[LIVE SENTIO SQL VERIFIED]` `[LIVE RPC/GRAPHQL VERIFIED]`
**LiquidLink** is a modular on-chain identity, invitation, and campaign points infrastructure deployed across Sui and IOTA by deployer `0xd6a54ff7...`.
- **Registry Gap Uncovered (`liquidlink_deployer_packages`, `613 SU`):** While `entities.yaml` tracks only 2 packages (`0x4d628110...` invitations + `0xc2d77633...` v3 profile), deployer `0xd6a54ff7...` actually published **7 Move packages** on IOTA Mainnet (2 `point/profile` packages, 2 `core/events` invitation packages, 2 `utils` packages, plus **missing v1 profile package `0xc6b57570...`**).
- **Complete On-Chain Activity Census Across All 7 Packages (`735 SU` + `8,250 SU`):**
  - `init_invitation` (`0x4d628110...::core`): **`511` calls** (Jun 30, 2025 – Dec 4, 2026; verified live `State.invitees.size = 511` via GraphQL!).
  - `mint_to_user` (`0xc2d77633...` v3 profile): **`145` profiles** (Oct 1, 2025 – Aug 31, 2026).
  - `mint_to_user` (`0xc6b57570...` **MISSING v1 profile**): **`129` profiles** (Aug 25 – Sep 18, 2025) → **True Total = `274` on-chain profiles (`+89%` higher than currently tracked!)**.
  - `give_like` (`0xc2d77633...::like`): **`29` calls** (Oct 14 – Dec 7, 2025 — dead for 12+ months).
  - `update_texts` (`0xc2d77633...`): **`17` calls** (Oct 2, 2025 – Jan 31, 2026 — dead for 11 months).
  - **On-Chain Points Calls (`point` modules `0x12fc1744...` & `0x249dd22d...`) = `0` Ever:** LiquidLink's points & leaderboard balances are computed **entirely off-chain** (`[UNOBSERVABLE]` on-chain) while using IOTA Move solely to anchor profile NFTs and invitation records.
- **The Post-Campaign Human Stickiness Verdict (`liquidlink_human_stickiness`, `8,250 SU`):**
  Separating deployer/relayer transactions (`0xd6a54ff7...`) from genuine human-initiated wallet transactions across **all 7 packages over 18 months** exposes a dramatic contrast:
  - **Deployer / Backend Writes:** **`790` TXs (`94.5%` of all `836` TXs)** — including a sudden **`370`-TX backend burst in Nov 2026** and `20` in Dec 2026 (`init_invitation` relays) that make LiquidLink appear "active" in raw 90D stats!
  - **Genuine Human-Signed Transactions:** **ONLY `46` TXs total across `28` unique human wallets in IOTA history!**
    - Monthly human wallets: `19` in **Oct 2025** (`32` TXs) → `7` in **Nov 2025** (`8` TXs) → `4` in **Dec 2025** (`4` TXs) → `2` in **Jan 2026** (`2` TXs) → **`0` human wallets for 11 consecutive months (Feb 2026 – Dec 2026)!**
    - **Retention Cohorts (`28` human wallets):** `21` (`75.0%`) active **1 day only** · `6` (`21.4%`) active **2 days** · `1` (`3.6%`) active **3–5 days** · **`0` (`0.0%`) active 6+ days!**

### 7.3 Signature Interactive Chart Blueprints — IOTA Punks & LiquidLink
- **Chart 7A (IOTA Punks): *EVM-Shutdown Migration Countdown & Vault Concentration*** (`#consumer/iotapunks` · Mobile Lens 2: **NFTs & Social**)
  - **Visual Pattern:** Top hairline progress gauge (`13,827 / 15,555 = 88.9% Bridged · 1,728 Left · 33 Days to Jan 31, 2027 EVM Shutdown`) above a dual-view **Monthly Migration Bar Chart** (Apr 2026 `416` vs Dec 2026 `13,324`) + **31-Wallet Concentration Strip** cleanly separating the `1` silent vault (`13,139` = `95.0%`) from the `30` collector wallets (`688` punks, led by cross-protocol whale `0xeb0f6124...` with `409` punks + `426` `.iota` domains).
  - **Hand-Drawn Ink Annotation:** Curved ink bracket over Dec 2026's `13,324` spike: *"96% of all L1 Punks bridged in Dec 2026 — yet 95% went to 1 silent vault (0 outbound TXs) and 0 traded on Kiosk"*.
- **Chart 7B (LiquidLink): *Backend Relays vs. Human Stickiness Timeline*** (`#consumer/liquidlink`)
  - **Visual Pattern:** Stacked monthly column chart (Jun 2025 – Dec 2026) in muted light-slate (**Deployer/Backend Relays: `790` TXs**, spiking to `370` in Nov 2026) vs. stark cobalt (**Direct Human Wallets: `46` TXs total**, vanishing after Jan 2026), with a 3-bar **Human Retention Decay Strip** (`75%` 1-day, `21%` 2-day, `0%` 6+ days).
  - **Hand-Drawn Ink Annotation:** Arrow over Nov 2026's `370`-TX spike: *"Looks like a revival — 100% deployer backend writes. Last human wallet TX was Jan 31, 2026"*.

---

## Chapter 8: Pipeline Integration Plan, Sentio SU Budget & Plain-English UX Glossary

### 8.1 Recommended New Pipeline Queries & Refresh Cadence (Budget-Safe)
To power every signature chart above inside `data/snapshot.json` while keeping daily Sentio costs ultra-lean (`< 12,000 SU/day` incremental; heavy full-history scans run weekly or cached):

| # | Target Snapshot Key | Data Channel | Measured Cost (`SU`) | Recommended Cadence | Powers Which Protocol & Chart |
|---|---|---|---|---|---|
| 1 | `real_markets.live_markets_oi` | Sentio SQL (`Fill` net delta) + GraphQL `Market`/`FeePot` | `204 SU` + `0 SU` RPC | **Every daily run** | REAL Markets 13-Market OI & Long/Short Skew Ledger |
| 2 | `real_markets.v7_regime_and_referrals` | Sentio SQL (`Fill` 30D + `FeeSharePaid` + `InsuranceDrawn`) | `2,832 SU` | **Every daily run** | REAL Markets Dec 17 v7 Quality Inflection & BTC Vol Overlay |
| 3 | `real_markets.funding_7d` | Sentio SQL (`FundingRateUpdated`, 7D) | `1,073 SU` | **Every daily run** | Per-Market 7D Annualized Funding APR Strip |
| 4 | `real_markets.trader_pnl_cohorts` | Sentio SQL (`Fill` + `Deposit/Withdraw` all-time) | `4,031 SU` | **Weekly refresh** | Trader Profitability (`30.1%` profitable), Retention & Deposit Barbell |
| 5 | `pools_finance.historical_candles_fix` | **OKX / KuCoin / Gate.io REST API** *(replaces geo-blocked Binance)* | `0 SU` | **Every daily run** | Fixes Pools All-Time Vol (`$35.1M`) & VUSD Pre-Depeg Avg (`$0.991`) |
| 6 | `pools_finance.human_vs_arb_and_lp` | Sentio SQL (`SwapEvent` 30D + `LiquidityEvent` monthly `is_add_liquidity`) | `1,845 SU` | **Every daily run** | Pools Capital Efficiency Matrix + Bot vs. Human Size Split + LP Trend |
| 7 | `cyberperp.live_vault_and_30d_audit` | GraphQL `GlobalVault`/`PairState` + Sentio 30D `move_calls` | `411 SU` + `0 SU` RPC | **Every daily run** | Cyberperp `[ DORMANT · BOT-ONLY 30D ]` Guard & Live Vault Balance |
| 8 | `oracles.pyth_lazer_24h_per_feed` | Sentio SQL (24h `move_calls` + `transactions`) + `pyth_lazer_symbols.json` | `5,442 SU` | **Every daily run** | Pyth Lazer 17-Feed Cadence & Daily `IOTA` Burn Ledger |
| 9 | `bridges.usdt0_ticket_and_destinations` | Sentio SQL (`OFT*` + `balance_changes` destination rollup) | `633 SU` (daily) / `11.5k SU` (weekly) | **Daily hist / Weekly dest** | USDT0 Flow-to-Destination Bar (`98.44%` REAL) & Whale Barbell |
| 10 | `bridges.layerzero_oapps_audit` | Sentio SQL (`execute_lz_receive`/`send` + `price_feed` split) | `8,049 SU` | **Weekly refresh** | LayerZero `98.65%` Heartbeats vs. Real Corridors (`USDT0` + `$CYB`) |
| 11 | `iota_names.squatter_concentration` | Sentio SQL (`AuctionFinalized` + `TransactionEvent` + `ReverseLookupSet`) | `1,249 SU` | **Weekly refresh** | `.iota` Renewal Cliff + Squatter vs. Personal Reverse-Lookup Chart |
| 12 | `consumer.punks_and_liquidlink` | Sentio SQL (`PunkMinted` + LiquidLink 7-pkg human vs. deployer) + GraphQL sample | `2,000 SU` *(scoped 30D)* | **Daily (Punks) / Weekly (LL)** | IOTA Punks EVM-Shutdown Countdown + LiquidLink Human Stickiness |

### 8.2 Mobile 4-Lens In-Place Segmented Switcher Map (Swiss Gallery 2.0)
To honor the **~2-screen mobile depth budget** across these 11 protocol families without cramped scrolling, group them cleanly under the site's 4-lens switcher tabs:
- **Markets & Perps Section (`#markets`):** `1. Live Markets & OI` (REAL 13-market ledger) · `2. v7 Yield & Traders` (Dec 17 regime shift + PnL/deposit barbell) · `3. Perps History` (Cyberperp vs. REAL lifecycle) · `4. Price Oracles` (Pyth Lazer 17-feed burn + Pyth Core sunset).
- **DEX & Bridges Section (`#defi-bridges`):** `1. Pools Efficiency` (14-pool Vol/TVL scatter + DefiLlama gap) · `2. Bots vs. Humans` (Pools swap-size mirror + LP adds/removes) · `3. USDT0 Flow` (Bridge-to-REAL destination bar + ticket barbell) · `4. Bridge Infra` (LayerZero heartbeats vs. `$CYB`/`USDT0` + Wormhole zero-bridge audit).
- **Consumer & Identity Section (`#consumer`):** `1. .iota Renewal Cliff` (Jan–Feb 2027 expiry + squatter concentration) · `2. .iota Utility` (Reverse lookup `51%` vs `22%` + `0` Kiosk sales) · `3. IOTA Punks` (EVM-shutdown migration gauge + single-vault concentration) · `4. LiquidLink` (Backend relays vs. human stickiness decay).

### 8.3 Plain-English Dotted-Underline Glossary Spec (Desktop Hover Card / Mobile Bottom Sheet)
Every developer or trading acronym on these pages MUST carry a dotted underline opening a 1-sentence plain-English explanation tailored to analytical non-software-engineer readers:

| Dotted-Underline Term | Plain-English Definition (Max 22 Words) |
|---|---|
| **`[ HFT · FEE-PAYING ]`** | Automated trading and live price-feed software that submits rapid updates and pays real `IOTA` gas fees on every transaction. |
| **Orderbook Perpetuals (`CLOB`)** | Leveraged futures contracts with no expiry date, matched directly between buyers and sellers on a live bid-and-ask order book. |
| **Open Interest (`OI`)** | Total dollar value of currently active leveraged trading contracts held open by buyers and matched equally by sellers. |
| **Funding Rate (`APR`)** | Periodic fee paid between long and short traders to keep a perpetual contract's price anchored near the real market price. |
| **Automated Market Maker (`AMM`)** | A decentralized token exchange where traders swap directly against shared two-token liquidity pools instead of waiting for another human buyer. |
| **Capital Efficiency (`Vol/TVL`)** | How many times a year each dollar locked in a trading pool gets turned over into real trading volume. |
| **Mark-to-Market (`MTM`) TVL** | Total value locked measured using live on-chain swap prices (e.g., `$0.58` per `VUSD`) rather than assuming `$1.00` face value. |
| **Price Oracle** | A cryptographically signed service that brings real-world asset prices (like Bitcoin or Nvidia stock) onto the blockchain so smart contracts can read them. |
| **Omnichain Token (`OFT`)** | A cross-chain token standard (used by `USDT0` and `$CYB`) that burns tokens on the source blockchain and mints matching tokens 1:1 on IOTA. |
| **DVN Quorum** | A group of independent cross-chain security verifiers that must all approve a bridge message before tokens are minted on IOTA. |
| **Reverse Resolution** | A setting that lets wallets and explorers display your `.iota` name automatically whenever your long hexadecimal address appears. |
| **Move Package / ABI** | A published smart-contract bundle on IOTA whose public blueprint (`ABI`) lists every callable function and on-chain data vault. |
| **Gas Sponsorship** | When an application or relayer pays the `IOTA` transaction fee on behalf of users so they do not need `IOTA` in their wallet to click trade. |
