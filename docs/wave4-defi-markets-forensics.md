# Wave 4 Research — DeFi, REAL Markets, USDT0 Bridge & LST Deep Forensics

- **Prepared:** `2026-12-22` UTC (complete UTC-day cutoff: **`2026-12-21`**; partial day `2026-12-22` excluded from all complete daily/weekly series)
- **Role:** Read-only forensic research (`docs/wave4-defi-markets-forensics.md` only — zero production code or data files modified)
- **Endpoints Used:**
  - Sentio ClickHouse SQL API: `POST https://app.sentio.xyz/api/v1/analytics/idxiota/iota_dashboard/sql/execute` (`User-Agent: iota-analyzer/1.0 (+https://github.com/iota-analyzer)`, table prefix `iota.*`)
  - IOTA Mainnet JSON-RPC: `https://api.mainnet.iota.cafe`
  - Binance Public Spot Klines (historical `IOTA/USDT` daily close): `https://api.binance.com/api/v3/klines?symbol=IOTAUSDT&interval=1d`
  - Public Web Docs/Sites: `https://idunnstaking.com/` (+ public JS bundle `Version 1.2.3`), `https://swirlstake.com/`, `https://docs.swirlstake.com/`, public web search
- **Unit Invariant:** Strictly **`IOTA`** everywhere (`raw / 1e9` for 9-decimal assets; `raw / 1e6` for 6-decimal `USDT0`/`VUSD`; `raw / 1e8` for 8-decimal `iBTC`).
- **Snapshot Baseline Cross-Check:** `data/snapshot.json` (`v1.4.0`, `IOTA` spot `$0.02348`, `BTC` spot `$45,339.10`, existing Sentio run cost `221,879 SU`).

> **Quick Glossary (Plain Language)**
> - **SU (`runtimeCost` / Sentio Units):** Sentio's metered query-compute cost returned on every SQL response. The free tier allows **200,000,000 SU/month**.
> - **Dynamic Field (Move/IOTA):** A key–value entry attached to a shared on-chain object (for example, `Exchange` or `Market`) without changing the parent struct definition.
> - **`Fixed18` / `SFixed18`:** Fixed-point integer encoding where `1.0` equals `10^18` (used by REAL Markets for prices, contract counts, and fee rates; `SFixed18` adds an `is_negative` boolean).
> - **LayerZero `EID` (Endpoint ID):** Numeric chain identifier inside LayerZero V2 bridge messages (`30101` = Ethereum Mainnet).
> - **Constant-Product AMM (`x · y = k`):** Pool formula where trading larger amounts shifts the effective price against the trader (price impact / slippage) in addition to the flat `0.30%` swap fee.
> - **ClickHouse Window Function (`any(...) OVER (...)`):** Reads the immediately preceding row inside each `(account_id, market_id)` group sorted by `revision`, letting us reconstruct exact trade sizes even though the `Traded` event only logs the resulting open position.

---

## Executive Summary & Budget Verdict

| Area | Headline Verified Findings (`<= 2026-12-21` UTC) | Recommended Prod SU |
|---|---|---:|
| **1. REAL Markets** | **13 primary perpetual markets** (`BTC`, `ETH`, `SOL`, `HYPE`, `XAUT`, `XRP`, `BNB`, `ZEC`, `LIT`, `NEAR`, `XMR`, `ENA`, **`NVDA` launched Dec 21!**) + 1 secondary staging market (`BTC-USDT`, `2,880` TX/day heartbeat). All-time primary: **`9,648,150` fill events**, **`$302.64M` one-sided notional USD volume**, **`$17,465.93` net TradeFee** (`$18,013.64` live RPC `FeePot.lifetime_fees` incl. partial Dec 22). **Major anomaly:** 2 accounts (`0x976c…`, `0xe7aa…`) generated **88.43% of all fills** (`~$12` avg trade size, `16.85%` of dollar volume) and **halted simultaneously at v7 upgrade (`2026-12-17 13:07:53Z`)**; daily fills dropped **96–99%**, yet **fee revenue per dollar jumped 8×** (`0.15 → 1.18 bps`) and Dec 21 hit **67 active accounts** (with `NVDA-USDT` trading `$285.8k` on Day 1). | **`23,039 SU`** *(lean)* / `35,547 SU` *(incl. redundant verif.)* |
| **2. Pools Finance & `VUSD` Peg** | Confirmed **exact 14 pools** (`v4` created `USDT0/VUSD` on Sep 29 & `IOTA/USDT0` on Oct 27 — no 15th pool). All-time DEX volume (`2025-07-09 .. 2026-12-21`): **`$35.09M` across `149,903` swaps** (monthly volume fell **99.5%** from `$4.81M` Aug 2025 peak to `$26.1k` Oct / `$33.6k` Dec 2026). `IOTA/VUSD` peg averaged **`$0.9912`** across 411 pre-depeg days, **crashed on `2026-08-28`** (`251,209 VUSD` dumped, `23.18 → 4.82 IOTA/VUSD`), troughed at **`$0.0478`** (`2026-09-20`), and sits at **`$0.5895`** (`25.19 IOTA/VUSD`) on Dec 21. Slippage makes `IOTA/stIOTA` unusable past `~100 IOTA` (`-49.4%` at `$1k`). | **`4,061 SU`** *(weekly)* / `4,513 SU` *(daily)* |
| **3. `USDT0` Bridge** | **`100%` Ethereum Mainnet (`EID 30101`)**: `888` IN (`$1,813,962.32`, `282` recipients via `to_address`, **NOT** tx `sender`!) and `470` OUT (`$86,673.05`, `176` senders). Net events `$1,727,289.27` vs live supply `$1,730,670.02` (`-$3,380.75` = partial Dec 22). **Top 2 wallets = `84.95%` of all inbound (`$1.54M`)** — both proven **direct REAL Markets `deposit_v2` depositors** (`24` + `9` calls). | **`2,372 SU`** |
| **4. Swirl Sunset, Idunn/Baldur & LSTs** | **Swirl (`stIOTA`)**: Contract is **still `paused: false`** as of `2026-12-22T20:52Z`, but suffered a **`-97.92M IOTA` net exodus in Nov–Dec 2026** (peak days `-50.12M` Nov 25, `-46.26M` Nov 19, `-3.15M` exact 1:1 migration to TokenLabs Nov 30, `-3.90M` Dec 8, `-265.5k` Dec 21), down ~94% to **`6.21M IOTA`**. Third-party press (Binance Square / TechFlowPost) cites **Dec 23, 2026 discontinuation**; separately, **IOTA EVM** sunsets **Jan 31, 2027**. **Idunn Staking (`idunnstaking.com`)** is **LIVE on Mainnet** with **TWO LSTs** (`IDUNN`: `2.42M IOTA`, `BALDUR`: `0.52M IOTA`; combined **`2.94M IOTA` / `$69.1k`** — already **47.4% of Swirl**!) charging only **`1%` reward fee + `0.1%` instant exit fee** (immutable core). Daily historical exchange rates reconstructed for both Swirl (`528/595` days w/ `RatioUpdatedEvent`) and TokenLabs (`323/323` days). | **`3,651 SU`** |
| **TOTAL** | **All 4 Wave-4 DeFi / Markets / LST modules (full Genesis history)** | **`33,123 SU` *(lean)*** / **`45,631 SU` *(max, incl. redundant verif.)*** |

### Budget Fit Check (Target: `<= ~50–65k SU` for this half, `<= 340,000 SU` total/run)
- **Wave-3 Snapshot Baseline:** `221,879 SU/run`
- **Recommended Lean Wave-4 DeFi/Markets/LST Addition:** **`33,123 SU/run`** *(actually **`33,575 SU`** if daily Pools chunks `1,870 SU` are preferred over weekly `1,418 SU` — see Section 5 Budget Table)*
- **Projected Total (before Ecosystem/Network half):** **`255,002–255,454 SU/run`** → leaves **`~84,500–85,000 SU/run`** of headroom inside the `340,000 SU/run` ceiling (**~0.13% of the 200M SU/month free tier per run**).

---

## 1. REAL Markets Deep Forensics

### 1.1 Verified Package IDs & Shared Objects

**Primary (`real-markets-primary`) — USDT0 Cross-Margin Perpetuals:**
- **Exchange Shared Object:** `0xc2eb80d2571506d7bb949e274dbb4180f53bbdec9aab841d57b6fbcaaf497726` (`allow_deposits: true`, `allow_withdrawals: true`, `platform_mode: 0`, `version: 6`, `sequencer: 0x25850069e350d35f5212a55f2018f13e9c4cfef20ede6010e27ff94b2a25539a`)
- **USDT0 Collateral Vault:** `0xce941d9171b75780315a19af37e6381f76ec902cc6b3e2b3c774431730bb9d6c` (`balance: $1,701,279.46`, `min_withdrawal_amount: $5.00`)
- **Insurance Fund Config:** `0xb2b06132d5cc0b6c81252c69b7485bdbb135e9742c712ee3656a5e018da687e0` (`fund_cooldown_period_ms: 86,400,000` = 24h, `fund_limit: 0.10`, `validation_buffer: 0.02`, `next_queue_key: 4`)
- **Exchange Packages Emitting `events::Traded` (Move upgrades split events across 3 package IDs):**
  - v1: `0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8` (`2,623,406` fills, `2026-09-28 .. 2026-11-09`)
  - v3: `0x01c62299a85208517ff6372f0ddff399c77c9b56e64aa46e39f649d050992ee0` (`6,983,398` fills, `2026-11-09 .. 2026-12-17`)
  - v7: `0xd6dada63e68af4afda5caeade7273250f7c28911e65e9e605118cff9c4e5882b` (`41,346` fills, `2026-12-17 .. 2026-12-21`)
  - *(Note: v2 `0x96c8388b…`, v4 `0xfc53684d…`, v5 `0x193c99ae…`, v6 `0xcc66a015…` emitted `0` `Traded` events; funding events live under companion `0xbbed9d7e7548a4830945c0880c872178d1e4130fd3b93d98f5a3b03d98a303b7` with `10,660,033` `FundingUpdated` events.)*
- **On-Chain Metadata (`ExchangeMetadataV1` dynamic field `0x3c70baaef94b772930ae1c26f73c34bbe61861b56d99348075352a8669490d41`):** `431` dynamic fields total (`424` `Field<ID, ID>` mapping entries, `1` collateral vault lookup, `5` `CreationVersionKey`, `1` `ExchangeMetadataV1`); `account_hard_rate_limit: 15000`, `global_hard_rate_limit: 150000`, scheduled trading-mode ramp (`PostOnly → ReduceOnly → Continuous`).

**Secondary (`real-markets-secondary`) — Staging Instance:**
- **Exchange Shared Object:** `0x7f6e095dfb2d02e081aeb810e10aa53c0d89e85bce8610c7f8b2a6bc164d40aa` (`36` dynamic fields, `sequencer: 0xd98e1a56…`)
- **USDT0 Vault:** `0x2e4f0f4640ce5862cb32e50a6e77b27cee9320be0a735ee864e4dd8729d821f3` (`balance: $3,435.00`)
- **Packages Emitting `Traded`:** v3 `0xb154e701cac43a5eec0a2db1957427b0ae77d8e47c1e98077e1fa082b6e4e1a1` (`136,802` fills, `2026-12-02 .. 2026-12-16`) & v7 `0x3c009449c4aec18d2a552a958c9484daa627edbe436b016fcbcdf2ec0f7b5895` (`40,684` fills, `2026-12-16 .. 2026-12-21`).

> **Blind Spot / Schema Note:** REAL Markets stores **no live aggregate Open Interest (OI)** field on the `Market` object (`Market` fields: `id`, `market_id`, `version`, `price`, `price_max_age_ms`, `imr`, `mmr`, `cumulative_funding`, `fees`, `sequencer_status`). Reconstructing exact live OI would require indexing every `Account`'s open position objects across the exchange. **Honest caveat:** `Traded` does **not** emit a direct `quantity` / `delta_contracts` field either — however, every `Traded` event emits `open_contracts` (`Fixed18`), `is_long`, `revision` (`u64`), and `trade_price` (`Fixed18`), allowing **99.95–99.99% exact consecutive-revision delta reconstruction** (`|signed_pos - prev_pos| × trade_price / 2` for one-sided notional USD). Our reconstructed `TradeFee` sum (`$17,465.93` through Dec 21) reconciles within **3.0%** of live RPC `FeePot.lifetime_fees` (`$18,013.64` incl. partial Dec 22) — confirming accuracy!
> - *`FeePot.lifetime_fees` decoding:* Stored as an unsigned 128-bit integer offset by `2^127 = 170141183460469231731687303715884105728`. Actual signed USD = `(raw - 2^127) / 1e6`.

### 1.2 Exact List of All Traded Markets (All-Time through `2026-12-21`)

All 13 primary markets (and 1 secondary market) have **`quote_unit: "USDT"`** and **`settlement_asset: "USDT"`** (`PerpMetadataV1` dynamic field `"product_metadata"` on each `market_id` object), collateralized by **`USDT0`**.

| # | Inst. | Symbol | Full `market_id` | Launch UTC | Fill Events | Fill % | Trade TXs | Uniq Accts | `kind!=0` | Price Range (`$`) | One-Sided Vol (`$`) | Vol % | Non-`top2` Side %* | Net `TradeFee` (`$`) | Eff. Fee (bps) | Live `FeePot` (`$`)† |
|---:|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | prim | **`BTC-USDT`** | `0x03d9f492be9ec3289c0ecbd5b60e9df3c8c74bb5fd51f697a2b85f065f51a9d5` | `2026-09-28` | `1,356,808` | `14.06%` | `660,843` | `223` | `383` | `40,946.10 – 87,389.70` | **`$192,708,800.51`** | **`63.68%`** | **`95.7%`** | `$10,709.38` | `0.56` | `$11,182.60` |
| 2 | prim | **`ETH-USDT`** | `0xc677aafef3f33649973c8d86acb0f929f54fe1a6168b200399b9465d9e0fd00c` | `2026-10-07` | `1,168,918` | `12.12%` | `579,726` | `133` | `47` | `1,246.42 – 2,588.94` | **`$39,818,503.23`** | **`13.16%`** | `84.8%` | `$3,307.90` | `0.83` | `$3,337.26` |
| 3 | prim | **`XAUT-USDT`** | `0x16e576efa4a6f5e27380390c100196c91f89abc5e07307d0e342ed0e61823cd6` | `2026-10-26` | `898,388` | `9.31%` | `447,418` | `73` | `18` | `3,425.66 – 4,129.11` | **`$13,362,999.58`** | `4.42%` | `61.3%` | `$1,493.28` | **`1.12`** | `$1,495.95` |
| 4 | prim | **`HYPE-USDT`** | `0x7fa781f5e1d1da7165cf96e5a6898235f55f2d812dd429d3feed69ff776dfa70` | `2026-10-21` | `956,534` | `9.91%` | `475,093` | `101` | `56` | `54.80 – 97.01` | `$11,046,851.52` | `3.65%` | `55.9%` | `$574.17` | `0.52` | `$576.56` |
| 5 | prim | **`SOL-USDT`** | `0xca22f2b22f8c16be70d29e5cc8434bedb778c51d6cb224b64c3ee7d152567936` | `2026-10-14` | `1,048,744` | `10.87%` | `519,744` | `93` | `18` | `52.14 – 109.17` | `$11,007,371.90` | `3.64%` | `52.4%` | `$661.17` | `0.60` | `$667.15` |
| 6 | prim | **`XRP-USDT`** | `0xc314a4bc10a6937259f74d480ced63f55add6de39b13b983eea74bbb319c6d98` | `2026-10-29` | `789,342` | `8.18%` | `391,540` | `42` | `8` | `0.6476 – 1.3400` | `$8,390,726.55` | `2.77%` | `52.5%` | `$177.03` | `0.21` | `$180.31` |
| 7 | prim | **`ZEC-USDT`** | `0x0255d21d230632a4963ae67ba6e543f9d2a80b1d5a3069fd84da525124bfcd66` | `2026-11-05` | `660,830` | `6.85%` | `327,715` | `51` | `6` | `595.81 – 1,386.39` | `$6,845,910.36` | `2.26%` | `52.2%` | `$174.75` | `0.26` | `$176.79` |
| 8 | prim | **`BNB-USDT`** | `0x8a7c11d4d1aa1383658eda14cca21be864fe21c911277d4fb2caeb0364f53e68` | `2026-11-03` | `710,208` | `7.36%` | `352,876` | `41` | `0` | `398.95 – 724.10` | `$5,670,514.28` | `1.87%` | `35.7%` | `$128.32` | `0.23` | `$129.03` |
| 9 | prim | **`NEAR-USDT`** | `0x0bcb88ff6a2c7b394e2579bd0ef659d6344143f9d3e0dd8fb64e86300bc2f010` | `2026-11-12` | `563,298` | `5.84%` | `280,179` | `34` | `4` | `2.1206 – 3.6343` | `$4,448,105.02` | `1.47%` | `36.7%` | `$155.40` | `0.35` | `$156.16` |
| 10 | prim | **`LIT-USDT`** | `0xd77974a7c47965d7cdbb7f13b238aecab4fa6d2d9995317fe05136d03c778114` | `2026-11-11` | `573,622` | `5.95%` | `286,306` | `41` | `4` | `1.7544 – 3.4388` | `$3,639,230.04` | `1.20%` | `21.0%` | `$33.55` | `0.09` | `$36.48` |
| 11 | prim | **`ENA-USDT`** | `0xe6bcdc29b032c00b3614c6d9236f601fb5a15670f1c9aa7aeab8ddee86fdba38` | `2026-11-19` | `460,386` | `4.77%` | `229,218` | `21` | `2` | `0.0787 – 0.1294` | `$2,741,516.74` | `0.91%` | `16.7%` | `$25.24` | `0.09` | `$27.03` |
| 12 | prim | **`XMR-USDT`** | `0x8def23de67380cb320decaa86398baad39e7744d07373a4f88e039fd827f4635` | `2026-11-19` | `460,514` | `4.77%` | `229,994` | `25` | `4` | `238.40 – 529.77` | `$2,677,335.04` | `0.88%` | `9.6%` | `$16.65` | `0.06` | `$17.30` |
| 13 | prim | **`NVDA-USDT`** | `0x329b9ff754b79c03528a744d27ec49b207557835fbb85600779fb6be10814d7b` | **`2026-12-21`** | `558` | `0.01%` | `210` | `15` | `0` | `140.50 – 143.70` | `$285,758.41` | `0.09%` | `100.0%` | `$9.07` | `0.32` | `$31.02` |
| — | **Total** | **13 Primary** | — | — | **`9,648,150`** | `100%` | **`4,780,861`** | **`241`** | **`550`** | — | **`$302,643,623.18`** | `100%` | **`83.15%`** | **`$17,465.93`** | **`0.58`** | **`$18,013.64`** |
| S1 | sec | `BTC-USDT` | `0xe94ce3b855b733fff9b9c9043ce57b568a288c3b33bb02ac2e9bfd6c11f728fc` | `2026-12-02` | `177,486` | `100%` | `63,509` | `5` | `0` | `40,969.80 – 60,140.80` | *(staging)* | — | — | — | — | `$0.01` |

*\*Note: Every matched trade emits 2 sides (maker + taker). `Non-top2 Side %` = `(two_sided_vol_ex_top2 / (2 × total_one_sided_vol)) × 100`. `top2` = `0x976c30da…` + `0xe7aa38d6…`.*
*†Live RPC `FeePot.lifetime_fees` read at `2026-12-22T20:54Z` (includes partial `2026-12-22`; note `NVDA-USDT` accrued `$21.95` more fee on Day 2 alone!).*

### 1.3 All-Time Weekly Curve & The Dec 17 v7 Structural Regime Shift

| Week Starting (Mon UTC) | Fill Events | One-Sided Vol (`$`) | Non-`top2` Side % | Net Fees (`$`) | Avg Fee (bps) | `kind!=0` |
|---|---:|---:|---:|---:|---:|---:|
| `2026-09-28` | `85,564` | `$3,257,690.15` | `80.5%` | `$502.17` | `1.54` | `12` |
| `2026-10-05` | `197,604` | `$5,001,578.01` | `72.5%` | `$719.63` | `1.44` | `48` |
| `2026-10-12` | `331,436` | `$5,821,077.24` | `64.9%` | `$803.44` | `1.38` | `24` |
| `2026-10-19` | `442,780` | `$6,288,465.93` | `59.7%` | `$731.69` | `1.16` | `26` |
| `2026-10-26` | `638,322` | `$11,582,362.07` | `68.7%` | `$1,504.37` | `1.30` | `60` |
| `2026-11-02` | `842,548` | `$9,612,801.11` | `50.5%` | `$894.61` | `0.93` | `48` |
| `2026-11-09` | `1,081,586` | `$15,351,248.96` | `63.6%` | `$1,848.28` | `1.20` | `108` |
| `2026-11-16` | `1,265,338` | `$17,559,715.88` | `61.4%` | `$2,036.35` | `1.16` | `60` |
| `2026-11-23` | `1,389,096` | `$23,075,860.98` | `66.4%` | `$2,849.69` | `1.23` | `18` |
| `2026-11-30` | `1,369,222` | `$51,852,965.40` | `85.8%` | `$2,508.48` | `0.48` | `84` |
| `2026-12-07` | `1,302,256` | **`$76,070,541.56`** | `91.9%` | `$408.42` | **`0.05`** | `8` |
| `2026-12-14` | `694,328` | `$74,490,179.09` | `96.8%` | `$2,335.74` | `0.31` | `41` |
| `2026-12-21` *(1 day)* | `8,070` | `$2,679,136.80` | `100.0%` | `$323.08` | **`1.21`** | `13` |

**Daily Transition Around v7 Upgrade (`2026-12-17 13:07:53Z`):**
- `2026-12-14`: `203,218` fills | `$18.45M` vol | `$290.69` fee (`0.16 bps`) | `47` accts
- `2026-12-15`: `198,550` fills | `$23.87M` vol | `$318.15` fee (`0.13 bps`) | `37` accts
- `2026-12-16`: `174,058` fills | `$16.66M` vol | `$246.86` fee (`0.15 bps`) | `41` accts
- `2026-12-17`: `110,534` fills | `$7.34M` vol | `$640.19` fee (`0.87 bps`) | `48` accts *(v7 cutover)*
- `2026-12-18`: `3,832` fills | `$4.12M` vol | `$418.62` fee (`1.02 bps`) | `43` accts
- `2026-12-19`: `1,772` fills | `$2.70M` vol | `$283.51` fee (`1.05 bps`) | `42` accts
- `2026-12-20`: `2,364` fills | `$1.35M` vol | `$137.71` fee (`1.02 bps`) | `41` accts
- `2026-12-21`: `8,070` fills | `$2.68M` vol | `$323.08` fee (`1.21 bps`) | **`67` accts** *(`NVDA-USDT` launch!)*

**Secondary Staging Pattern:** Every single day from Dec 5–21 printed **exact `2,880` TXs/day (`= 1 TX every 30.0 seconds`)** across 3 test accounts (`BTC-USDT`, lifetime fees `$0.01`).

### 1.4 Account Concentration, Fee Tiers & Liquidations

**Top Accounts (`241` unique trading accounts on Primary all-time):**
1. `0x976c30da30a9e9f0397f6b6f497effa4ce094012672bb72bd5dc68d7504b9835` — `4,274,011` fills (**`44.30%`**), `12` markets, `79` days (`2026-09-30 .. 2026-12-17 13:07:53Z`)
2. `0xe7aa38d6b3a5918085d3f4fa2ffc65413e1b0ebe5d3a943493ffee46386f61de` — `4,258,272` fills (**`44.14%`**), `12` markets, `79` days (`2026-09-30 .. 2026-12-17 13:07:52Z`)
3. `0xfdb52e334f5445643b0778b67e6f3e3a68ab1e179e44c1e0d3b69c7c2d77a7ad` — `695,216` fills (`7.21%`), all `13` markets, `85` days *(still active!)*
4. `0xf9f0491c54da47c9b7c101be4f679f9c6a9ed4bdc8165fcabaf96640fdb39bb2` — `230,850` fills (`2.39%`), `12` markets, `6` days (`2026-12-12 .. 2026-12-17` — halted with v7; explains the `0.02–0.15 bps` ultra-low-fee spike during `W/2026-12-07`!)
5. `0xbbebbb60306f5cddd7b497d590667a5fb0801f5b5ced6820a5934e68022e944f` — `33,390` fills (`0.35%`)
- **Top 4 accounts = `98.03%` of fills**; **remaining `226` accounts (outside Top 15) = `51,475` fills (`0.53%`)**.
- **Fee schedule observed on-chain (`FeeConfigSetRate`):** Tier 0 = `0 / 4.0 bps` (maker/taker); Tier 1 = `0 / 0 bps`; Tiers 2–4 = `-0.3 / 1.0`, `-0.4 / 0.9`, `-0.5 / 0.8 bps` (negative maker = rebate); Tier 5 = `0 / 3.6 bps`; Tier 9 = `0 / 3.2 bps`.
- **Two-Sided MM vs. Human Split (All-Time):**
  - *By `Traded` fill count:* **`98.03%`** Top-4 MM/loop accounts (`#1–#4`) vs **`1.97%`** other 237 accounts.
  - *By USD notional:* `top2` (`0x976c` + `0xe7aa`) averaged **`~$12` per matched trade** (`$51.01M / ~4.26M`) — **88.43% of fill count, but only `16.85%` of dollar volume** (concentrated in long-tail markets: `XMR` `90.4%`, `ENA` `83.3%`, `LIT` `79.0%`, vs. `BTC` `4.3%`).
  - *By PTB sender role (from `snapshot.json` 30d):* `99.9967%` automated sequencer/oracle/funding/keeper cranks (`33.66M` PTBs) vs `227` human trader wallets (`620` direct TXs).
- **Liquidations & `kind` Breakdown (All-Time Primary):**
  - `kind = 0` (regular trade): `9,647,600` fills (`4,780,635` TXs)
  - `kind = 1` (liquidation — `open_contracts: 0`, no `TradeFee`, `TradePnL` loss): **`522` fills (`255` TXs)** — exact 1:1 match with `account::liquidate` (`261` calls, **`255` TXs**, peak `29` on `2026-11-14` & `26` on `2026-12-03`)!
  - `kind = 4` (new v7 fill kind starting `2026-12-17 17:08:26Z`, `open_contracts > 0`, carries `FundingPayment` + `TradePnL` + `TradeFee`): **`28` fills (`27` TXs)** through Dec 21 (`33` incl. partial Dec 22). *(Exact enum label is not stored in `Traded` ABI — do not speculate; label honestly as `v7 kind=4 fill`.)*
  - Key Move calls all-time: `trade` (`4,803,141` calls / `4,761,714` TXs), `process_withdrawal` (`958`), `deposit_v2` (`919` calls / `863` TXs), `request_withdrawal` (`468`), `liquidate` (`261` calls / `255` TXs).

### 1.5 Copy-Paste SQL Queries & Measured SU Costs

#### Query RM-1: Chunked All-Time Per-Day × Per-Market Notional USD Volume & Net Fees (`16,764 SU` across 7 date chunks)
*(Run across non-overlapping date ranges to prevent ClickHouse window-function memory drops — single 85-day scan returned 0 rows empty at `3,475 SU`!)*
```sql
SELECT
    day_utc,
    market_id,
    count() AS fill_rows,
    countIf(prev_rev > 0 AND rev = prev_rev + 1) AS exact_consec,
    round(sumIf(abs(signed_pos - prev_pos) * px, prev_rev > 0 AND rev = prev_rev + 1) / 2.0, 2) AS total_vol_usd,
    round(sumIf(abs(signed_pos - prev_pos) * px, prev_rev > 0 AND rev = prev_rev + 1 AND account_id NOT IN (
        '0x976c30da30a9e9f0397f6b6f497effa4ce094012672bb72bd5dc68d7504b9835',
        '0xe7aa38d6b3a5918085d3f4fa2ffc65413e1b0ebe5d3a943493ffee46386f61de'
    )) / 2.0, 2) AS ex_top2_notional_approx_usd,
    round(sum(trade_fee_usd), 4) AS net_fee_usd
FROM (
    SELECT
        toString(toDate(timestamp)) AS day_utc,
        JSONExtractString(fields, 'market_id') AS market_id,
        JSONExtractString(fields, 'account_id') AS account_id,
        toUInt64OrZero(JSONExtractString(fields, 'revision')) AS rev,
        if(JSONExtractBool(fields, 'is_long'), 1.0, -1.0)
            * (toFloat64OrZero(JSONExtractString(JSONExtractRaw(fields, 'open_contracts'), 'value')) / 1e18) AS signed_pos,
        toFloat64OrZero(JSONExtractString(JSONExtractRaw(fields, 'trade_price'), 'value')) / 1e18 AS px,
        any(if(JSONExtractBool(fields, 'is_long'), 1.0, -1.0)
            * (toFloat64OrZero(JSONExtractString(JSONExtractRaw(fields, 'open_contracts'), 'value')) / 1e18))
            OVER (PARTITION BY JSONExtractString(fields, 'account_id'), JSONExtractString(fields, 'market_id')
                  ORDER BY toUInt64OrZero(JSONExtractString(fields, 'revision')) ASC
                  ROWS BETWEEN 1 PRECEDING AND 1 PRECEDING) AS prev_pos,
        any(toUInt64OrZero(JSONExtractString(fields, 'revision')))
            OVER (PARTITION BY JSONExtractString(fields, 'account_id'), JSONExtractString(fields, 'market_id')
                  ORDER BY toUInt64OrZero(JSONExtractString(fields, 'revision')) ASC
                  ROWS BETWEEN 1 PRECEDING AND 1 PRECEDING) AS prev_rev,
        arraySum(arrayMap(
            x -> if(JSONExtractString(x, 'label') = 'TradeFee',
                    if(JSONExtractBool(x, 'is_neg'), 1.0, -1.0) * toFloat64OrZero(JSONExtractString(x, 'value')) / 1e6,
                    0.0),
            JSONExtractArrayRaw(fields, 'balance_updates')
        )) AS trade_fee_usd
    FROM iota.events
    WHERE package_id IN (
        '0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8',
        '0x01c62299a85208517ff6372f0ddff399c77c9b56e64aa46e39f649d050992ee0',
        '0xd6dada63e68af4afda5caeade7273250f7c28911e65e9e605118cff9c4e5882b'
    )
      AND type LIKE '%::events::Traded%'
      AND toDate(timestamp) >= toDate('{START_DATE}')
      AND toDate(timestamp) < toDate('{END_DATE}')
      AND toDate(timestamp) < toDate(now())
)
GROUP BY day_utc, market_id
ORDER BY day_utc ASC, market_id ASC;
```
- **Measured Chunk Costs:** `2026-09-28..10-15` (`1,014`), `10-15..11-01` (`2,015`), `11-01..11-15` (`3,239`), `11-15..12-01` (`5,440`), `12-01..12-10` (`2,427`), `12-10..12-17` (`2,020`), `12-17..12-22` (`609`) → **`16,764 SU` total**. *(To auto-track future v8+ upgrades, inject all primary package IDs from `registry/entities.yaml`!)*

#### Query RM-2: Top 25 Accounts Concentration (`3,039 SU`)
```sql
SELECT
    JSONExtractString(fields, 'account_id') AS account_id,
    count() AS fill_events,
    uniqExact(JSONExtractString(fields, 'market_id')) AS markets_traded,
    uniqExact(toDate(timestamp)) AS active_days,
    toString(min(timestamp)) AS first_ts,
    toString(max(timestamp)) AS last_ts
FROM iota.events
WHERE package_id IN (
    '0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8',
    '0x01c62299a85208517ff6372f0ddff399c77c9b56e64aa46e39f649d050992ee0',
    '0xd6dada63e68af4afda5caeade7273250f7c28911e65e9e605118cff9c4e5882b'
)
  AND type LIKE '%::events::Traded%'
  AND toDate(timestamp) < toDate(now())
GROUP BY account_id
ORDER BY fill_events DESC
LIMIT 25;
```

#### Query RM-3: Daily Key Move Calls — Liquidations, Deposits & Withdrawals (`3,028 SU`)
```sql
SELECT
    toString(toDate(timestamp)) AS day_utc,
    package,
    function,
    count() AS calls,
    uniqExact(digest) AS txs
FROM iota.move_calls
WHERE package IN (
    '0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8',
    '0x96c8388b35f01797675069cde9698f5c73b6f94ce004052a534820e32d8bab0d',
    '0x01c62299a85208517ff6372f0ddff399c77c9b56e64aa46e39f649d050992ee0',
    '0xfc53684d8d4b6cc7e879efec8b1c588277922002367fe97e3b3702395f0a2328',
    '0x193c99ae3166ddf84ac687b5661de34f38da659b4e6720472451a71ea37a75a2',
    '0xcc66a015487be46e52173b542e8379f2b708f1487f57f7953362bd8d6186bf94',
    '0xd6dada63e68af4afda5caeade7273250f7c28911e65e9e605118cff9c4e5882b',
    '0x54687aea951008bcdbadb761ab9ee26c44b0b143dd9c1adebb9cf603a313c258'
)
  AND function IN ('liquidate', 'partial_liquidate', 'backstop_liquidate', 'trade', 'deposit_v2', 'request_withdrawal', 'process_withdrawal')
  AND toDate(timestamp) < toDate(now())
GROUP BY day_utc, package, function
ORDER BY day_utc ASC;
```

#### Query RM-4 *(Optional Verification)*: Per-Market Summary & `kind` Breakdown
- `rm_markets_all_time_v2` (both instances, min/max prices, uniq accounts): **`5,640 SU`** *(redundant if RM-1 runs!)*
- `rm_daily_trades_all` (includes secondary staging): **`4,041 SU`**
- `rm_traded_kinds` (`kind=0/1/4` exact counts): **`2,827 SU`**
- `rm_fees_collected_2026_12_21` (`MarketFeesCollected` v7): **`208 SU`**
- **Zero-SU RPC Discovery:** `iotax_getDynamicFields` on `0xc2eb80d2…`, then `iota_getObject` + `iotax_getDynamicFields` on each `market_id` for `PerpMetadataV1` (`underlying`/`quote_unit`/`settlement_asset`) and `FeePot<USDT0>` (`lifetime_fees`/`pot`).

---

## 2. Pools Finance All-Time DEX Volume & `VUSD` Historical Peg Curve

### 2.1 Pool Inventory & `v4` Audit (`InitPoolEvent`, `1,417 SU`)
- Confirmed **exactly 14 pools ever created** (`2025-07-08 .. 2026-11-28`). Package `v4` (`0x8426aee08fc77dab031bdc4d29b5d4b48464ce9ad0eb02c4bbaff9cd29f51357`) created **2 pools**:
  - `USDT0/VUSD` (`0x2017054d9e193c9e1382beda0913b43410ca211476244f02478836d2e65d2621`, `2026-09-29`, now empty `0/0` reserves)
  - `IOTA/USDT0` (`0x40614d3241e58b2ea3dbd91eb9b0d8ac279bf5180500a1e44ea117ec25f2f48b`, `2026-10-27`)
- **All 14 pools** are constant-product (`isStable: false`, `amplification_p: 0`) with **`trade_fee = 3/1000` (`0.30%`)** and **`protocol_fee = 25/100` (`25%` of trade fee = `0.075%` protocol / `0.225%` LPs)**.
- **Sentio 1,000-Row Cap Alert:** Daily `pool × day` output totals `3,241` rows across 531 days (`2025-07-09 .. 2026-12-21`). Use either **6 quarterly chunks (`1,870 SU`)** for daily-per-pool OR **1 single weekly rollup (`553` rows, `1,418 SU`)**!

### 2.2 All-Time Volume Breakdown (Historical Binance `IOTA/USDT` Daily Close)

**Total All-Time Volume (`2025-07-09 .. 2026-12-21`):** **`$35,087,333.55`** across **`149,903` swaps** *(one-sided USD valuation; legs priced via `USDT0` → `IOTA` → `stIOTA`/`vIOTA` historical rate → `VUSD` daily `IOTA/VUSD` VW price)*.

| Pool | Pool ID | Swaps | All-Time Vol (`$`) | Share % | 30D Vol (`snapshot.json`) | Live Spot vs Ref |
|---|---|---:|---:|---:|---:|---|
| `stIOTA/VUSD` | `0x9b5c57e9eb88e85abf9b9b29ac7814ff7289ea2904c2713b5df92c8ebf99fe1b` | `63,256` | **`$24,649,249.09`** | **`70.25%`** | `$41.52` | `1 VUSD = $0.5901` (`-40.99%`) |
| `IOTA/stIOTA` | `0xcd2b276437db9612fc7a8d85fe5b3b09a6b5638c0b3ab2003f5f7b284e353d8c` | `38,383` | **`$8,538,900.72`** | **`24.34%`** | `$541.99` | `1 stIOTA = 1.19821 IOTA` (`-0.09%`) |
| `IOTA/VUSD` | `0xb768e68c0337a58d8b769f6c270f0b17541f5a5952d9fd9bae1fa909027ce756` | `14,903` | **`$1,211,418.26`** | `3.45%` | `$41,047.82` | `1 VUSD = $0.5934` (`-40.66%`) |
| `stIOTA/vIOTA` | `0x716c2540d0b79f55c3b093edb975a95c51a70d081d2339f29a4622758b413d27` | `7,174` | `$293,309.24` | `0.84%` | `$907.90` | `1 stIOTA = 1.09490 vIOTA` (`-0.11%`) |
| `stIOTA/TLN` | `0x168669080aafe0434d4b0b86ffa9e4786cdbb42de7074e3fcd6c40d4f987320f` | `14,687` | `$245,646.91` | `0.70%` | `$13.41` | — |
| `vIOTA/TLN` | `0x90c251884d6a99fd9536f1955a38323d90f75e58eef0593eedb386935373d298` | `6,437` | `$61,440.63` | `0.18%` | `$433.33` | — |
| `IOTA/USDT0` | `0x40614d3241e58b2ea3dbd91eb9b0d8ac279bf5180500a1e44ea117ec25f2f48b` | `1,562` | `$33,702.42` | `0.10%` | `$19,965.02` | `1 IOTA = $0.02333` (`-0.64%` vs CEX) |
| `stIOTA/CYB` | `0xab0fa403e2f366c56c31a8ddc6bfd7f236aafcf33cd8cd95b00d280e4d582f17` | `207` | `$23,691.11` | `0.07%` | `$0.00` | — |
| `IRT/vIOTA` | `0xc3cb4e5156ca635526b22f05e5cc357d7cc7d7d5d0f3338fa15294a772e381b8` | `837` | `$13,293.21` | `0.04%` | `$0.00` | — |
| `IOTA/BRA` | `0x62cf58f654159333951f47aac462f4360e477ddf02af71f79b0bdf25278e9e47` | `880` | `$8,729.67` | `0.02%` | `$153.68` | — |
| `IOTA/vIOTA` | `0x164db3796db7fd9e99ae16fca6d5422f7dc4663914985ac9729cfe463e7e4702` | `305` | `$5,925.41` | `0.02%` | `$5,332.24` | `1 vIOTA = 1.09089 IOTA` (`-0.30%`) |
| `stIOTA/iBTC` | `0x5bfad3ec1f92e45fce283849d8f84617edb232e63af665c5b76653b5e63d0ee1` | `1,233` | `$2,024.88` | `0.01%` | `$3.46` | — |
| `USDT0/VUSD` | `0x2017054d9e193c9e1382beda0913b43410ca211476244f02478836d2e65d2621` | `33` | `$1.96` | `0.00%` | `$0.00` | Empty (`0/0`, last swap `2026-10-26`) |
| `IOTA/IOTAL` | `0x6ea1202a81afe849a938f91f41a8cd1ef3292c4452cbe59522605a26342889c9` | `6` | `$0.04` | `0.00%` | `$0.03` | — |

**Monthly Volume Arc:** Peaked **`$4.81M`** (`2025-08`), `$4.50M` (`2025-10`, peak day `$713,279` on `2025-10-30`), `$3.05M` (`2026-01`), `$2.59M` (`2026-02`, peak swaps `23,676`), `$1.56M` (`2026-06`), `$884k` (`2026-08` depeg month) → collapsed to **`$41.2k`** (`2026-09`), **`$26.1k`** (`2026-10`), `$91.5k` (`2026-11`), **`$33.6k`** (`2026-12` through Dec 21). The top 3 pools (`stIOTA/VUSD`, `IOTA/stIOTA`, `IOTA/VUSD`) account for **`98.04%`** of all-time volume.

### 2.3 All-Time Daily `VUSD` Peg Curve (`IOTA/VUSD`, `494` Active Days, `1,226 SU`)

- **Pre-Depeg (`2025-07-09 .. 2026-08-27`, `vol >= $50`, `n = 411` days):** Mean **`$0.9912`** (range `$0.8810 .. $1.1027`; monthly volume-weighted range `$0.9703 .. $1.0333`).
- **Depeg Event (`2026-08-28`, Switchboard oracle key compromise):**
  - `2026-08-26`: `44` swaps | `1,996.61 VUSD` | **`23.4116 IOTA/VUSD`** | `IOTA` `$0.0429` | **`VUSD = $1.0044`**
  - `2026-08-27`: `29` swaps | `1,262.18 VUSD` | **`23.1777 IOTA/VUSD`** | `IOTA` `$0.0422` | **`VUSD = $0.9781`**
  - **`2026-08-28`**: **`161` swaps** | **`251,209.16 VUSD`** (`1.21M IOTA`!) | **`4.8173 IOTA/VUSD`** (`-79.2%` in `IOTA`!) | `IOTA` `$0.0398` | **`VUSD = $0.1917`**
  - `2026-08-29`: `31` swaps | `6,737.79 VUSD` | **`3.2073 IOTA/VUSD`** | `IOTA` `$0.0397` | **`VUSD = $0.1273`**
- **Post-Depeg (`>= 2026-08-29`, `vol >= $50`, `n = 24` days):** Mean **`$0.5901`**
  - **Trough:** **`2026-09-20`** → `1.0176 IOTA/VUSD` = **`$0.0478`** (`166.4 VUSD`, `3` swaps)
  - **Recovery High:** **`2026-11-26`** → `24.9549 IOTA/VUSD` = **`$0.8060`** (`5,314.8 VUSD`, `6` swaps)
  - **Latest Complete Day (`2026-12-21`):** `9` swaps | `1,986.96 VUSD` | **`25.1925 IOTA/VUSD`** | `IOTA` `$0.0234` | **`VUSD = $0.5895`** (matches live RPC spot `$0.5934` / `-40.66%`!)
- **Direct `USDT0/VUSD` Cross-Check (Caveat):** Only **`33` micro-swaps ever (`$1.96` total volume, `2026-10-05 .. 2026-10-26`)**, printing noisy ratios `$0.1576 .. $1.0057`. Pool now has `0/0` reserves — **do not rely on `USDT0/VUSD` as a peg oracle; use `IOTA/VUSD × IOTA/USD`!**

### 2.4 Copy-Paste SQL Queries (`Pools Finance`)

#### Query PF-1: All-Time Weekly Volume Across All 14 Pools (`1,418 SU`, `553` rows `< 1,000` cap)
```sql
SELECT
    toString(toMonday(toDate(timestamp))) AS week_utc,
    JSONExtractString(fields, 'pool_id') AS pool_id,
    count() AS swaps,
    uniqExact(JSONExtractString(fields, 'sender')) AS swappers,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_a_in'), '"')))) AS a_in,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_a_out'), '"')))) AS a_out,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_b_in'), '"')))) AS b_in,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_b_out'), '"')))) AS b_out
FROM iota.events
WHERE package_id IN (
    '0xc0d0341970ed92ff0d72f7419b8a812d9a98708dd8078dcc6f9d26c1b9c62332',
    '0xe059cfd1e0154373b34ed3dd40e359600374626cbaa22005635014b511ed5885',
    '0x1e52dffc42ed98909ae942ae766b4f1cc9e1b6d301807f47b9cc867aade71724',
    '0x8426aee08fc77dab031bdc4d29b5d4b48464ce9ad0eb02c4bbaff9cd29f51357'
)
  AND type LIKE '%::amm_swap::SwapEvent'
  AND toDate(timestamp) < toDate(now())
GROUP BY week_utc, pool_id
ORDER BY week_utc ASC, pool_id ASC;
```
*(For full daily `pool × day`, add `toDate(timestamp) >= toDate('{Q_START}') AND toDate(timestamp) < toDate('{Q_END}')` across 6 quarterly chunks — measured `1,870 SU` total.)*

#### Query PF-2: All-Time Daily `VUSD` Peg Series on `IOTA/VUSD` (`1,226 SU`, `494` rows `< 1,000` cap)
```sql
SELECT
    toString(toDate(timestamp)) AS day_utc,
    count() AS swaps,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_a_in'), '"')))) / 1e9, 4) AS iota_in,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_a_out'), '"')))) / 1e9, 4) AS iota_out,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_b_in'), '"')))) / 1e6, 4) AS vusd_in,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_b_out'), '"')))) / 1e6, 4) AS vusd_out
FROM iota.events
WHERE package_id IN (
    '0xc0d0341970ed92ff0d72f7419b8a812d9a98708dd8078dcc6f9d26c1b9c62332',
    '0xe059cfd1e0154373b34ed3dd40e359600374626cbaa22005635014b511ed5885',
    '0x1e52dffc42ed98909ae942ae766b4f1cc9e1b6d301807f47b9cc867aade71724',
    '0x8426aee08fc77dab031bdc4d29b5d4b48464ce9ad0eb02c4bbaff9cd29f51357'
)
  AND type LIKE '%::amm_swap::SwapEvent'
  AND JSONExtractString(fields, 'pool_id') = '0xb768e68c0337a58d8b769f6c270f0b17541f5a5952d9fd9bae1fa909027ce756'
  AND toDate(timestamp) < toDate(now())
GROUP BY day_utc
ORDER BY day_utc ASC;
```
- **External Free Price Feed (0 SU):** `GET https://api.binance.com/api/v3/klines?symbol=IOTAUSDT&interval=1d&startTime=1751932800000&limit=1000` (note: DefiLlama `coins.llama.fi/chart/coingecko:iota` returned `HTTP 400`, so use Binance `IOTAUSDT` daily klines!).
- **Pool Discovery Guard (`1,417 SU`):** Filter `type LIKE '%::amm_swap::InitPoolEvent'` across all 4 packages to auto-detect any future 15th pool.

---

## 3. `USDT0` Bridge Deep Analytics (LayerZero OFT)

- **OFT Package:** `0xe6a11eb6a514b5510d731e5ed9d8e9294bcaad3b4696fa5d45406d11560b5902` (`OFTInitedEvent` `2026-03-20`; first `OFTSentEvent` `2026-04-07`; first `OFTReceivedEvent` `2026-09-17`; `RateLimitSetEvent` `44`, `RateLimitUnsetEvent` `2`)
- **Critical Attribution Pitfall:** On inbound `OFTReceivedEvent`, the transaction `sender` is one of **`2` LayerZero executor wallets** (e.g., `0xf99b445a…`) — **NEVER** use `sender` for inbound bridgers! Always extract **`JSONExtractString(fields, 'to_address')`** for `OFTReceivedEvent` and **`JSONExtractString(fields, 'from_address')`** for `OFTSentEvent`.
- **Reconciliation (`<= 2026-12-21`):** **`888` IN = `$1,813,962.32`** (`282` recipients) − **`470` OUT = `$86,673.05`** (`176` senders) = **`$1,727,289.27`** net events vs **`$1,730,670.02`** live OFT supply (`diff = -$3,380.75` = partial `2026-12-22`). Total unique bridge users: **`375`**.
- **Peer Chain Breakdown (`419 SU`):** **`100.00%` Ethereum Mainnet (`EID 30101`)** — zero transfers on Arbitrum, Optimism, Base, Solana, or BNB Chain.

### 3.1 Top 10 Bridgers (By Gross Volume; `618 SU`)

| # | User Address (`to_address` / `from_address`) | IN TXs | IN (`$`) | OUT TXs | OUT (`$`) | Netflow (`$`) | Window UTC | Verified Link |
|---:|---|---:|---:|---:|---:|---:|---|---|
| 1 | `0xfbe69bdfce8006bc6637562ad0d6ca5cb92aaeabbc19e173a519c71e5d733a80` | `13` | **`$855,992.51`** | `3` | `$15,740.27` | `$840,252.25` | `2026-09-28..11-30` | **24 REAL Markets `deposit_v2`/WD TXs** (`net bal = $0`) |
| 2 | `0x8f681b1e75e4b573b99991b0e8fc337dcf0a012ef7fe0501fdc2ed6f17e493ad` | `8` | **`$685,005.00`** | `0` | `$0.00` | `$685,005.00` | `2026-10-12..12-17` | **9 REAL Markets `deposit_v2` TXs** (`net bal = $0`) |
| 3 | `0x7b5702b12016c632fe98f6dca1b4ddd8253efe7a66bdb548010e28e89641c3e1` | `1` | `$32,000.00` | `0` | `$0.00` | `$32,000.00` | `2026-12-02` | — |
| 4 | `0xdfc2dcd21d2390ede1bdf6afa542c4a73f2a0e6d2878048b012bd94a957fcfdd` | `5` | `$21,950.00` | `0` | `$0.00` | `$21,950.00` | `2026-11-12..12-10` | — |
| 5 | `0x0ee4c80d32aa594427d899e80f0a3dc8228c98c7e443cced05af291a6f2a539f` | `2` | `$17,276.99` | `0` | `$0.00` | `$17,276.99` | `2026-09-25..10-20` | Created `IOTA/USDT0` pool |
| 6 | `0x232863abeb931feb8931bb2874a4059e494e6b79e8033e508484eed46763aed2` | `3` | `$15,000.00` | `0` | `$0.00` | `$15,000.00` | `2026-09-28` | — |
| 7 | `0xecf00d1caa2faeca7e4bf146d7e16a5f1d3ef23d799e786a5d4807e34c632777` | `11` | `$5,625.73` | `6` | `$3,427.78` | `$2,197.95` | `2026-09-26..12-02` | — |
| 8 | `0x8be1b5f2879963661cc163f3c9d2a47a7e60101283d1059aae6bedb194240841` | `9` | `$7,328.70` | `0` | `$0.00` | `$7,328.70` | `2026-10-01..12-18` | — |
| 9 | `0x48e7403b5af59d40baf8193352749e77fbae7bb0c4e61a0bfd5c5fa317911f76` | `6` | `$6,418.68` | `0` | `$0.00` | `$6,418.68` | `2026-10-11..12-05` | — |
| 10 | `0xd15012aef17bc4010c66ac09daf6506b1c7291f58b079a267d603bbd14d70535` | `1` | `$5,000.00` | `0` | `$0.00` | `$5,000.00` | `2026-12-20` | — |

- **Concentration:** Top 2 wallets (`#1 + #2`) = **`$1,540,997.51` (`84.95%` of ALL inbound `USDT0`!)**; Top 5 = **`88.88%`** inbound; Top 5 outbound = **`31.68%`** (`$27,455.08`, highly dispersed retail exits).

### 3.2 Largest Individual Bridge Transfers (`722 SU`)
- **Top 5 Inbound (`EID 30101`):**
  1. `2026-11-30 01:15:14Z` | **`$285,000.00`** | `AfqKsc1qYc47W3hj9Laf3yrVfjxPLU14n5Kar8CEZ6HQ` → `0x8f681b1e…`
  2. `2026-12-17 22:02:32Z` | **`$200,000.00`** | `7M1pECQtrP2H4xnCdubF6MfbceXVgxVpbQNfunDZ5Voq` → `0x8f681b1e…` *(deposited to REAL Markets 26s later at `22:02:58Z`!)*
  3. `2026-10-21 11:29:21Z` | **`$181,282.91`** | `9kmTYMMj4bJTEjH4TpX4FgUBACLR5LqmQSrULcvEJawF` → `0xfbe69bdf…`
  4. `2026-11-06 07:57:55Z` | **`$180,000.00`** | `GTnG2d3xt4amrtAGLYAY6FW6et98ynGSiJEDnHmz9ur7` → `0x8f681b1e…`
  5. `2026-10-29 17:40:19Z` | **`$158,425.27`** | `C4r3jMyzw1SHZ7WHm2dcT66ncxusBmYN82cVWppJ42Vq` → `0xfbe69bdf…`
- **Top 5 Outbound (`EID 30101`):**
  1. `2026-10-06 10:52:06Z` | **`$15,730.27`** | `595i9yddsKkACKXVaDL2gsnw1bwS9KZfc72iT4BSRt4o` ← `0xfbe69bdf…`
  2. `2026-12-12 08:26:53Z` | `$2,028.70` | `8y6HtCExN5F4bCcphg4aJwmYTmYczKBxydKeb9wb3YcK` ← `0xfc1714b8…`
  3. `2026-12-14 00:33:14Z` | `$2,011.00` | `A2AFUUKifkp3Did2syWnn3VPBF4a7wnPk2QJQ7pvUVNG` ← `0x468c79c2…`
  4. `2026-11-30 01:28:04Z` | `$2,000.00` | `YHtWUtGMWQWbeC15yDB5sjq3MDMjjbXpietvZAsKXbS` ← `0x6029ec71…`
  5. `2026-12-13 19:52:05Z` | `$1,787.16` | `B9daGfXZKB8pCfnb9sdJ1QuSTPPnmKZpPWdA7KJc5AYw` ← `0x3733d3b4…`

### 3.3 Copy-Paste SQL Queries (`USDT0`, Combined `2,372 SU`)

```sql
-- Query U-1: Top 20 Bridgers (618 SU)
SELECT
    if(type LIKE '%OFTReceivedEvent', lower(JSONExtractString(fields, 'to_address')), lower(JSONExtractString(fields, 'from_address'))) AS user_address,
    countIf(type LIKE '%OFTReceivedEvent') AS in_txs,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_received_ld'), '"'))) / 1e6, type LIKE '%OFTReceivedEvent'), 2) AS in_usd,
    countIf(type LIKE '%OFTSentEvent') AS out_txs,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_sent_ld'), '"'))) / 1e6, type LIKE '%OFTSentEvent'), 2) AS out_usd,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_received_ld'), '"'))) / 1e6, type LIKE '%OFTReceivedEvent')
        - sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_sent_ld'), '"'))) / 1e6, type LIKE '%OFTSentEvent'), 2) AS netflow_usd,
    toString(min(timestamp)) AS first_ts_utc,
    toString(max(timestamp)) AS last_ts_utc
FROM iota.events
WHERE package_id = '0xe6a11eb6a514b5510d731e5ed9d8e9294bcaad3b4696fa5d45406d11560b5902'
  AND (type LIKE '%OFTReceivedEvent' OR type LIKE '%OFTSentEvent')
  AND toDate(timestamp) < toDate(now())
GROUP BY user_address
ORDER BY (in_usd + out_usd) DESC
LIMIT 20;

-- Query U-2: Top 10 IN + Top 10 OUT Largest Individual Transfers (722 SU)
-- (Sentio caveat: wrap each branch with SELECT * FROM (...) LIMIT 10 so UNION ALL returns strictly 20 rows, not 1,358!)
SELECT * FROM (
    SELECT 'in' AS direction, digest, toString(timestamp) AS ts_utc, lower(JSONExtractString(fields, 'to_address')) AS user_address,
           JSONExtractUInt(fields, 'src_eid') AS peer_eid,
           round(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_received_ld'), '"'))) / 1e6, 2) AS amount_usd
    FROM iota.events
    WHERE package_id = '0xe6a11eb6a514b5510d731e5ed9d8e9294bcaad3b4696fa5d45406d11560b5902'
      AND type LIKE '%OFTReceivedEvent' AND toDate(timestamp) < toDate(now())
    ORDER BY amount_usd DESC LIMIT 10
)
UNION ALL
SELECT * FROM (
    SELECT 'out' AS direction, digest, toString(timestamp) AS ts_utc, lower(JSONExtractString(fields, 'from_address')) AS user_address,
           JSONExtractUInt(fields, 'dst_eid') AS peer_eid,
           round(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_sent_ld'), '"'))) / 1e6, 2) AS amount_usd
    FROM iota.events
    WHERE package_id = '0xe6a11eb6a514b5510d731e5ed9d8e9294bcaad3b4696fa5d45406d11560b5902'
      AND type LIKE '%OFTSentEvent' AND toDate(timestamp) < toDate(now())
    ORDER BY amount_usd DESC LIMIT 10
);

-- Query U-3: Peer Chain Breakdown (419 SU) & Totals (613 SU)
SELECT
    if(type LIKE '%OFTReceivedEvent', JSONExtractUInt(fields, 'src_eid'), JSONExtractUInt(fields, 'dst_eid')) AS peer_eid,
    countIf(type LIKE '%OFTReceivedEvent') AS in_txs,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_received_ld'), '"'))) / 1e6, type LIKE '%OFTReceivedEvent'), 2) AS in_usd,
    countIf(type LIKE '%OFTSentEvent') AS out_txs,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_sent_ld'), '"'))) / 1e6, type LIKE '%OFTSentEvent'), 2) AS out_usd,
    toString(min(timestamp)) AS first_ts, toString(max(timestamp)) AS last_ts
FROM iota.events
WHERE package_id = '0xe6a11eb6a514b5510d731e5ed9d8e9294bcaad3b4696fa5d45406d11560b5902'
  AND (type LIKE '%OFTReceivedEvent' OR type LIKE '%OFTSentEvent')
  AND toDate(timestamp) < toDate(now())
GROUP BY peer_eid
ORDER BY (in_usd + out_usd) DESC;
```
*(Bug caught during probing: bare `(SELECT … LIMIT 10) UNION ALL (SELECT … LIMIT 10)` returned `1,358` rows because Sentio's SQL rewriter strips parentheses around top-level `UNION ALL` branches unless wrapped in `SELECT * FROM (...)`. Also keep existing `usdt0_oft_bridge_flows` daily query for the cumulative chart.)*

---

## 4. Swirl Sunset, Idunn Staking (`IDUNN` & `BALDUR`) & Daily LST Exchange Rates

### 4.1 Swirl (`stIOTA`) Sunset Verification — On-Chain vs. Public Sources
- **Important Distinction (avoid conflation!):**
  - **IOTA EVM permanent shutdown:** Confirmed directly via `iota.org` search hits — following Dec 5–6, 2026 exploits, IOTA EVM resumed in withdrawal-only mode on **Dec 18, 2026** and stops block production permanently on **Jan 31, 2027**.
  - **Swirl (`stIOTA` on IOTA L1 Move):** Third-party press reports (Binance Square, TechFlowPost) state Swirl scheduled **discontinuation of `stIOTA` liquid staking for December 23, 2026**. Direct fetches of `https://swirlstake.com/` and `https://docs.swirlstake.com/` returned `HTTP 200` with **no sunset notice yet** inside static HTML (`swirlstake.com/sitemap.xml` returned `403`, and X.com posts were not directly fetched).
- **Live On-Chain State (`2026-12-22T20:52Z`, `0x02d641d7…`):** **`paused: false`**, `base_reward_fee: 1000` (`10.0%`), `total_staked: 5,564,988.26 IOTA`, `total_rewards: 655,280.36 IOTA`, `collected_rewards: 9,677.89 IOTA` (`underlying ≈ 6.21M IOTA`, `$145.8k`).
- **On-Chain `OperatorCapTransferred` Events (`1,614 SU`):** Key transferred **twice** in late 2026 (`2026-09-01 12:58:27Z`: `0xd9948c5e… → 0x12e6e7b6…`; `2026-11-09 14:44:01Z`: `0x12e6e7b6… → 0x7bb5738b…`). All-time `FeeCollectedEvent` sum: **`1,506,006.21 IOTA`** across `17` collections (`latest: 92,598.50 IOTA` on `2026-12-01`).
- **Massive On-Chain Outflow Exodus (Nov–Dec 2026):**
  - `2026-10`: **`+21.75M IOTA`** net inflow (`+28.01M` staked, `-6.25M` unstaked)
  - **`2026-11`**: **`-90.09M IOTA`** net outflow (`+15.63M` staked, **`-105.72M`** unstaked across `459` TXs!)
    - Peak exits: **`2026-11-25` (`-50.12M IOTA`)**, **`2026-11-19` (`-46.26M IOTA`)**, **`2026-11-30` (`-3.15M IOTA` — exact 1:1 whale migration to TokenLabs `+3,152,664.6 IOTA` the same day!)**
  - **`2026-12` (`Dec 1–21`)**: **`-7.84M IOTA`** net outflow (`+6.42M` staked, `-14.25M` unstaked across `152` TXs)
    - Notable Dec exits: `2026-12-08` (`-3.90M`), `2026-12-09` (`-1.77M`), `2026-12-04` (`-910.7k`), `2026-12-05` (`-525.1k`), **`2026-12-21` (`-265.5k`: `0xdbc68bda…` withdrew `142.3k IOTA`, `0x46fddf18…` withdrew `98.9k IOTA`; `0x1de87eac…` runs a daily ~`378k + 69k IOTA` 08:01–08:57 UTC rebalance loop)**.
- **All-Time Swirl Cumulative Flows:** `+410,119,786.68 IOTA` staked (`28,354` TXs) vs `-418,553,888.93 IOTA` unstaked (`26,476` TXs) — difference (`-8.43M IOTA`) reflects compounded staking rewards paid out over 594 days plus `1.51M IOTA` protocol fees!
- **TokenLabs (`vIOTA`) Counter-Flow (Dec 2026 Boom!):** `+6.66M IOTA` net in Nov + **`+8.70M IOTA` net in Dec** (incl. **`+7.00M IOTA` on `2026-12-14`** and `+3.15M` on `2026-11-30`), reaching **`19.25M IOTA`** (`$452.0k`, **3.1× Swirl's TVL**).

### 4.2 Idunn Staking (`https://idunnstaking.com/`) — **LIVE ON MAINNET WITH 2 LSTs!**
- **Site & Operator Access:** Public `GET https://idunnstaking.com/` returned **`HTTP 200`** (client-side React SPA, `robots.txt` explicitly allows `search=yes,ai-train=no,use=reference`; meta tag `noindex, nofollow` explains sparse search-engine results). German operator per § 5 DDG notice in `Version 1.2.3` bundle (14 languages): **Rico Hertwig** (`c/o COCENTER, Koppoldstr. 1, 86551 Aichach, Germany`, `contact@idunnstaking.com`). **No `@Idunnstaking` X handle** was referenced in the bundle or indexed publicly (caveat: X.com itself was not directly browsed).
- **Architecture:** Immutable core package (`withdraw` / `exit_slot` can **never** be paused or altered by upgrades) + `2-of-3` multisig-upgradable `rules` package (selects validators & fee recipient). **`TreasuryCap` is wrapped inside each shared `Pool` object** (so `iotax_getTotalSupply` fails — read `fields.treasury.fields.total_supply.fields.value` and `fields.total_iota` directly via `iota_getObject`, exactly like `USDT0`!).
- **Immutable Fee Model (both `IDUNN` and `BALDUR`):** **`1.0%` of staking rewards** (vs. `5%` TokenLabs, `10%` Swirl!) + **`0.1%` instant withdrawal fee** (no lock-up period; **no DEX pools exist yet**!).

| Token | Strategy | Core Pkg (Immutable) | Rules Pkg (v-latest) | Shared `Pool` Object | Manager Object | Launch UTC | Slots | TVL (`IOTA`) | Supply | Exch. Rate |
|---|---|---|---|---|---|---|---:|---:|---:|---:|
| **`IDUNN`** | Top 10 validators by trailing 7-epoch yield (`+0.5pp` hysteresis) | `0xbaa2f96c9426803b50aa7a59038cf1ff1fd7435fdb8250690d57d015e700c9db` | `0xd866a69c7cd2fa170b980f171a5b48cafd88899b7ad9ff2dde9ab385384ea769` *(v1 type pkg: `0x59cd7bb4…`)* | `0x7af7fc63bbc2e94f9b53027e664bb909a49f3a5f833b6c9d66f38bef7d17c4e5` | `0xccee28fc28d4a86d43c93e5b8bc986bf82528695fba0dcae9d3c603a4f0dfe2d` | `2026-11-29` | `10` | **`2,420,320.43`** (`$56.8k`) | `2,406,382.20` | `1.005792` |
| **`BALDUR`** | Fixed shares across 7 ecosystem-support validator groups (up to `25%` candidate boost) | `0x96a8c7acc7e6d0c0273989df62ae45de67a26171edac92b76a2dd761202c470d` | `0xeb2d6ca9d408aaa908227d21af0ebcfd6aea40540734b174f7fb8404b31e7177` | `0xde93e723fc6792b76b1d645860b06147bfa7a08df6fa9ce477313099a30e70a2` | `0xbac6271aff324074cfc36c8adbc06a413acaed2f3c10bf03afa0a44bdd343d05` | `2026-12-20` | `20` | **`523,584.00`** (`$12.3k`) | `523,584.00` | `1.000000` |

- **Additional `BALDUR` IDs:** `coinMetadataId`: `0x18cd3adc24ca87f90bf8ad966f44fa4bfd53b0deccb66d47573f7e60c56e9833`, `upgradeLockId`: `0xd7dad2c49f2a9b33912c1ec67cbcb90e38e36845efe07e17447f005f9f1e2c2c`.
- **Combined Idunn Staking TVL:** **`2,943,904.43 IOTA` (`$69,123` USD)** — already **`47.4%` of Swirl's remaining TVL** just 23 days after launch! *(Note: We cross-posted `BALDUR`'s verified IDs to `@eco-net-researcher` in board `#54`.)*
- **On-Chain Activity (`idunn_baldur_events`: `208 SU`):** `IDUNN`: `23` deposits (`2026-12-08..12-22`), `6` withdraws (`2026-12-02`), `11` `RateUpdated` events. `BALDUR`: `10` deposits (`2026-12-21..12-22`), `20` `ValidatorChanged`, `2` `RateUpdated`.

### 4.3 Historical Daily LST Exchange Rates (`IOTA` per LST Token)

- **Swirl (`stIOTA`, `swirl_daily_rates_flows`, `1,219 SU`, `595` days, `528` w/ `RatioUpdatedEvent`):**
  - *Note:* `RatioUpdatedEvent.ratio / 1e18` stores **`stIOTA / IOTA`** (inverse! e.g. `0.834043` → `1 / ratio = 1.198979 IOTA/stIOTA`). Cross-checked against `StakedEvent` / `UnstakedEvent` (`iota_amount / cert_amount`) to 10 decimal places!
  - Milestones: `2025-05-06` `1.000000` → `2025-06-01` `1.007697` → `2025-09-01` `1.047928` → `2025-12-01` `1.076226` → `2026-02-02` `1.094690` → `2026-05-06` `1.121183` → `2026-08-01` `1.147515` → `2026-11-01` `1.173342` → `2026-12-01` `1.190306` → **`2026-12-21` `1.198979`** *(live Dec 22 RPC: `1.199305`)*!
- **TokenLabs (`vIOTA`, `tokenlabs_daily_rates_flows`, `610 SU`, `323/323` days covered!):**
  - Milestones: `2026-02-02` `1.000000` → `2026-03-01` `1.005825` → `2026-05-01` `1.023362` → `2026-07-01` `1.041265` → `2026-09-01` `1.059728` → `2026-11-01` `1.078981` → `2026-12-01` `1.087876` → **`2026-12-21` `1.093844`** *(live Dec 22 RPC: `1.094170`)*!

### 4.4 Pools Finance AMM vs. Direct Provider Mint / Unstake Math (`0.30%` Pool Fee)

Formula: `out = (dx × 0.997 × R_out) / (R_in + dx × 0.997)`; `price_impact_ex_fee = dx_eff / (R_in + dx_eff)`. Reference: `IOTA = $0.02348` (`$1k ≈ 42,589 IOTA`, `$10k ≈ 425,894 IOTA`).

| Pool (Reserves / Spot vs Direct) | Direction | `$1,000` (`42,589 IOTA`) | `$10,000` (`425,894 IOTA`) | `10,000 IOTA` (`$235`) | `100,000 IOTA` (`$2,348`) | Direct Fee / Exit Note |
|---|---|---|---|---|---|---|
| **`IOTA/stIOTA`** (`43.8k IOTA` / `36.5k stIOTA`, `-0.09%`) | **Buy `stIOTA`** | AMM `17,986` vs Direct `35,512` (**`-49.35%`**) | AMM `33,109` vs `355,118` (**`-90.68%`**) | AMM `6,777` vs `8,338` (**`-18.73%`**) | AMM `25,381` vs `83,382` (**`-69.56%`**) | Direct mint: **`0%`**; dynamic instant-unstake fee (small). *Do NOT swap `stIOTA` on AMM!* |
| **`IOTA/stIOTA`** | **Sell `stIOTA`** | AMM `21,541` vs `42,589` (**`-49.42%`**) | AMM `39,668` vs `425,894` (**`-90.69%`**) | AMM `8,114` vs `10,000` (**`-18.86%`**) | AMM `30,403` vs `100,000` (**`-69.60%`**) | Same — direct unstake beats AMM massively at all listed sizes. |
| **`IOTA/vIOTA`** (`3.36M IOTA` / `3.08M vIOTA`, `-0.30%`) | **Buy `vIOTA`** | AMM `38,439` vs `38,924` (`-1.25%`) | AMM `345,603` vs `389,240` (`-11.21%`) | AMM `9,112` vs `9,139` (`-0.30%`) | AMM `88,762` vs `91,393` (`-2.88%`) | Direct mint (`0%`) always beats AMM; AMM only viable for small swaps (`<= 10K IOTA`). |
| **`IOTA/vIOTA`** | **Sell `vIOTA`** | AMM `41,808` vs `42,589` (`-1.83%`) | AMM `376,009` vs `425,894` (`-11.71%`) | AMM `9,911` vs `10,000` (`-0.89%`) | AMM `96,547` vs `100,000` (`-3.45%`) | Direct instant unstake beats AMM at all listed sizes. |
| **`IOTA/USDT0`** (`570k IOTA` / `$13.3k USDT0`, `-0.64%`) | **Buy / Sell `IOTA`** | Buy `$1k`: `39,757 IOTA` (`$0.02515`, **`7.25%`** all-in) | Buy `$10k`: `244,289 IOTA` (`$0.04094`, **`43.01%`** all-in) | Sell `10K IOTA`: `$228.60` (`$0.02286`, `2.01%` all-in) | Sell `100K IOTA`: `$1,979.80` (`$0.01980`, **`15.14%`** all-in) | No direct mint/redeem alternative on-chain; bridge + CEX cheaper above `~$500`. |
| **`IDUNN` / `BALDUR`** *(No DEX pools)* | Direct only | `0%` mint / `0.1%` exit | `0%` mint / `0.1%` exit | `0%` mint / `0.1%` exit | `0%` mint / `0.1%` exit | Immutable `0.1%` flat instant exit fee beats AMM pools above `~$0`! |

### 4.5 Copy-Paste SQL Queries (`LSTs`, Combined `3,651 SU`)

```sql
-- Query LST-1: Swirl v1-v9 Daily Exchange Rate & Inflow/Outflow (1,219 SU)
SELECT
    toString(toDate(timestamp)) AS day_utc,
    countIf(type LIKE '%::native_pool::StakedEvent') AS stake_txs,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'iota_amount'), '"'))) / 1e9, type LIKE '%::native_pool::StakedEvent'), 2) AS staked_iota,
    countIf(type LIKE '%::native_pool::UnstakedEvent') AS unstake_txs,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'iota_amount'), '"'))) / 1e9, type LIKE '%::native_pool::UnstakedEvent'), 2) AS unstaked_iota,
    argMaxIf(1.0 / nullIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'ratio'), '"'))) / 1e18, 0),
             timestamp, type LIKE '%::native_pool::RatioUpdatedEvent') AS rate_from_ratio_event,
    argMaxIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'iota_amount'), '"')))
             / nullIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'cert_amount'), '"'))), 0),
             timestamp, type LIKE '%::native_pool::StakedEvent' AND toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'cert_amount'), '"')) > 0) AS rate_from_stake
FROM iota.events
WHERE package_id IN (
    '0x346778989a9f57480ec3fee15f2cd68409c73a62112d40a3efd13987997be68c',
    '0xa4682f62428176133307b7f3f04c468b99d33a3dc6cf46efa266d9d3ee4aa933',
    '0xe7c1268b45053e57db0007c744138b4349597f8d36d6f0ad1296377f535dc6f4',
    '0xb8a3dd2c4754a15e656c2dbabbeb86afef51bfafba79d6fe52310754930ba918',
    '0x2b36d4f76396d34c509b839bffe1c4e27c48e20f3c9c3ed2187588651b613841',
    '0x315d2c4f5b1c408d6e3700218c1d83ab1a422bb83a4c99097d501271ec2427',
    '0xd282b91f8e6dc8ca5b381d22754d5423e9049851a0f6777240c3be2b3b2bb7a7',
    '0xb498bfb84a10de0449659e1f4b3e96d063c71f7faa40843dec55d05038b7dbab',
    '0xa38a034356187b52c603282198fc831f0f710e16a61b141986697372ef16b292'
)
  AND (type LIKE '%::native_pool::StakedEvent' OR type LIKE '%::native_pool::UnstakedEvent' OR type LIKE '%::native_pool::RatioUpdatedEvent')
  AND toDate(timestamp) < toDate(now())
GROUP BY day_utc
ORDER BY day_utc ASC;

-- Query LST-2: TokenLabs vIOTA v1-v2 Daily Exchange Rate & Flows (610 SU)
SELECT
    toString(toDate(timestamp)) AS day_utc,
    countIf(type LIKE '%::native_pool::StakedEvent' OR type LIKE '%::native_pool::StakedToValidatorsEvent') AS stake_txs,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'iota_amount'), '"'))) / 1e9,
                type LIKE '%::native_pool::StakedEvent' OR type LIKE '%::native_pool::StakedToValidatorsEvent'), 2) AS staked_iota,
    countIf(type LIKE '%::native_pool::UnstakedEvent') AS unstake_txs,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'iota_amount'), '"'))) / 1e9,
                type LIKE '%::native_pool::UnstakedEvent'), 2) AS unstaked_iota,
    argMaxIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'iota_amount'), '"')))
             / nullIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'cert_amount'), '"'))), 0),
             timestamp,
             (type LIKE '%::native_pool::StakedEvent' OR type LIKE '%::native_pool::StakedToValidatorsEvent')
               AND toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'cert_amount'), '"')) > 0) AS rate_iota_per_viota
FROM iota.events
WHERE package_id IN (
    '0xe4abf8b6183c106282addbfb8483a043e1a60f1fd3dd91fb727fa284306a27fd',
    '0x6ab984dfae09bbef27551765622a85f461e0b46629eee60807b6e5399c0f7f0f'
)
  AND (type LIKE '%::native_pool::StakedEvent' OR type LIKE '%::native_pool::StakedToValidatorsEvent' OR type LIKE '%::native_pool::UnstakedEvent')
  AND toDate(timestamp) < toDate(now())
GROUP BY day_utc
ORDER BY day_utc ASC;
```
- **Swirl Admin Watch (`1,614 SU`):** `type LIKE '%::ownership::OperatorCapTransferred' OR '%::native_pool::PausedEvent' OR '%::native_pool::BaseRewardFeeChangedEvent' OR '%::native_pool::FeeCollectedEvent'`.
- **Idunn + Baldur Events (`208 SU`):** `WHERE package_id IN ('0xbaa2f96c…', '0xd866a69c…', '0x96a8c7ac…', '0xeb2d6ca9…')` (plus `0 SU` RPC `iota_getObject` on `0x7af7fc63…` & `0xde93e723…`).

---

## 5. Complete Sentio SU Budget & Production Inclusion Recommendation

| Query | Module | Measured SU | Prod Recommendation |
|---|---|---:|---|
| `RM-1` (7 date chunks) | REAL Markets | `16,764` | **INCLUDE** *(core all-time notional + market share + fee curve)* |
| `RM-2` (`rm_top_accounts_all`) | REAL Markets | `3,039` | **INCLUDE** *(MM vs retail concentration)* |
| `RM-3` (`rm_primary_key_calls_daily`) | REAL Markets | `3,028` | **INCLUDE** *(all-time liquidations/deposits/WDs)* |
| `rm_fees_collected_2026_12_21` | REAL Markets | `208` | **INCLUDE** *(v7 live fee audit)* |
| `PF-1` (`pools_weekly_single`) | Pools Finance | `1,418` | **INCLUDE** *(all-time DEX volume across 14 pools; swap to 6 daily chunks at `1,870 SU` if daily chart desired)* |
| `PF-2` (`vusd_iota_daily_single`) | Pools Finance | `1,226` | **INCLUDE** *(494-day `VUSD` peg in `IOTA` & USD)* |
| `pools_init_events` | Pools Finance | `1,417` | **INCLUDE** *(auto-detects any future 15th pool)* |
| `U-1` (`usdt0_top_bridgers`) | `USDT0` Bridge | `618` | **INCLUDE** |
| `U-2` (`usdt0_largest_transfers`) | `USDT0` Bridge | `722` | **INCLUDE** |
| `U-3` (`usdt0_peer_chains`) | `USDT0` Bridge | `419` | **INCLUDE** |
| `usdt0_summary_totals` | `USDT0` Bridge | `613` | **INCLUDE** |
| `LST-1` (`swirl_daily_rates_flows`) | Swirl `stIOTA` | `1,219` | **INCLUDE** |
| `swirl_admin_events` | Swirl `stIOTA` | `1,614` | **INCLUDE** *(detects `PausedEvent` & `OperatorCap` changes!)* |
| `LST-2` (`tokenlabs_daily_rates_flows`) | TokenLabs `vIOTA` | `610` | **INCLUDE** |
| `idunn_baldur_events` | Idunn + Baldur | `208` | **INCLUDE** *(new LST challenger tracking!)* |
| **Lean Production Subtotal** | **15 queries** | **`33,123 SU`** | *(**`33,575 SU`** if daily Pools chunks used)* — **well under `50–65k SU` target!** |
| `rm_daily_trades_all` / `rm_traded_kinds` / `rm_markets_all_time_v2` | REAL Markets | `12,508` | **SKIP in prod** *(covered by `RM-1` + RPC `PerpMetadataV1`!)* |

*(Operational tip: during testing, bursting >10 concurrent Sentio calls triggered `HTTP 429` queue limit `100`. Run Wave-4 queries sequentially with a short `0.3s` pause or bounded 2-worker pool + exponential backoff.)*

---

## 6. Recommended `snapshot.json` Schema Additions (`v1.5.0`)

```json
{
  "sentio_historical": {
    "real_markets_deep": {
      "as_of_complete_utc_day": "2026-12-21",
      "totals_primary": {
        "markets_count": 13,
        "fill_events_all": 9648150,
        "one_sided_notional_usd_all": 302643623.18,
        "net_trade_fees_usd_all": 17465.93,
        "live_fee_pot_lifetime_usd": 18013.64,
        "unique_accounts_all": 241,
        "liquidations_tx_all": 255,
        "v7_regime_shift_utc": "2026-12-17T13:07:53Z",
        "top2_fill_share_pct": 88.43,
        "top2_side_notional_share_pct": 16.85
      },
      "markets": [{ "symbol": "BTC-USDT", "market_id": "0x...", "launch_utc": "2026-09-28", "fill_events": 0, "trade_txs": 0, "unique_accounts": 0, "one_sided_notional_usd": 0, "volume_share_pct": 0, "non_top2_side_pct": 0, "net_fee_usd": 0, "live_fee_pot_usd": 0, "min_price_usd": 0, "max_price_usd": 0 }],
      "weekly_series": [{ "week_utc": "2026-12-14", "fill_events": 0, "one_sided_notional_usd": 0, "non_top2_side_pct": 0, "net_fee_usd": 0, "avg_fee_bps": 0 }],
      "daily_regime_30d": [{ "day_utc": "2026-12-21", "fill_events": 0, "one_sided_notional_usd": 0, "active_accounts": 0, "net_fee_usd": 0, "liquidations_tx": 0 }],
      "top_accounts": [{ "account_id": "0x...", "fill_events": 0, "share_pct": 0, "markets_traded": 0, "active_days": 0, "last_ts_utc": "" }],
      "secondary_staging": { "symbol": "BTC-USDT", "fill_events_all": 177486, "steady_tx_per_day": 2880, "live_fee_pot_usd": 0.01 },
      "open_interest_note": "On-chain Market struct omits aggregate OI; reconstructed notional derives from consecutive revision deltas on Traded.open_contracts."
    }
  },
  "defi_deep_dive": {
    "pools_finance": {
      "all_time_volume_usd": 35087333.55,
      "all_time_swaps": 149903,
      "price_source": "binance_IOTAUSDT_1d_close",
      "weekly_volume_series": [{ "week_utc": "2025-07-07", "swaps": 0, "volume_usd": 0 }],
      "by_pool_all_time": [{ "pool_id": "0x...", "pair": "stIOTA/VUSD", "swaps_all": 0, "volume_usd_all": 0, "share_pct": 0 }],
      "amm_vs_direct_matrix": [{ "pair": "IOTA/stIOTA", "size_label": "$1k", "direction": "buy", "amm_out": 0, "direct_out": 0, "delta_pct": -49.35, "impact_ex_fee_pct": 49.25 }]
    },
    "virtue_money": {
      "vusd_peg_history_daily": [{ "day_utc": "2026-08-28", "swaps": 161, "vusd_vol": 251209.16, "vusd_in_iota": 4.8173, "iota_usd": 0.0398, "vusd_usd": 0.1917 }],
      "vusd_peg_stats": { "pre_depeg_avg_usd": 0.9912, "post_depeg_avg_usd": 0.5901, "post_depeg_low_usd": 0.0478, "post_depeg_low_date": "2026-09-20", "usdt0_vusd_pool_swaps_all": 33, "usdt0_vusd_pool_vol_usd_all": 1.96 }
    },
    "usdt0_bridge": {
      "unique_users_all": 375,
      "top2_inbound_share_pct": 84.95,
      "top_bridgers": [{ "user_address": "0x...", "in_txs": 0, "in_usd": 0, "out_txs": 0, "out_usd": 0, "netflow_usd": 0, "real_markets_deposit_txs": 0 }],
      "largest_transfers_in": [{ "digest": "", "ts_utc": "", "user_address": "0x...", "peer_eid": 30101, "amount_usd": 0 }],
      "largest_transfers_out": [{ "digest": "", "ts_utc": "", "user_address": "0x...", "peer_eid": 30101, "amount_usd": 0 }]
    },
    "lst_comparison": {
      "swirl_status": { "paused_onchain": false, "checked_at_utc": "2026-12-22T20:52:00Z", "net_flow_nov_dec_2026_iota": -97924012.6, "operator_cap_transfers": [], "third_party_sunset_note": "Press cites Dec 23, 2026 stIOTA discontinuation; separate from IOTA EVM Jan 31, 2027 shutdown." },
      "daily_rates": { "swirl": [{ "day_utc": "", "rate_iota": 1.0, "staked_iota": 0, "unstaked_iota": 0 }], "tokenlabs": [{ "day_utc": "", "rate_iota": 1.0, "staked_iota": 0, "unstaked_iota": 0 }] },
      "challengers_idunn_staking": [{ "symbol": "IDUNN", "core_package_id": "0x...", "rules_package_id": "0x...", "pool_object_id": "0x...", "tvl_iota": 2420320.43, "supply": 2406382.2, "exchange_rate_iota": 1.005792, "reward_fee_pct": 1.0, "instant_exit_fee_pct": 0.1, "slots": 10 }]
    }
  }
}
```
*(Registry follow-up for Wave-4 implementation worker: add `idunn-staking` covering both `IDUNN` and `BALDUR` packages to `registry/entities.yaml`, and add primary/secondary v7 `Traded` & `NVDA-USDT` metadata labels.)*
