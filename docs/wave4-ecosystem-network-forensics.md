# IOTA Analyzer — Wave-4 Ecosystem, Gasless UX & Network Forensics Audit (December 2026)

**Audit Date:** 2026-12-22 UTC (Complete UTC Day Cutoff: `2026-12-21`; live RPC snapshots taken `2026-12-22 ~20:55–21:02 UTC`)  
**Network:** IOTA Rebased Mainnet (`iota-mainnet`, Genesis `2025-05-05`)  
**Reference Spot Price (`data/snapshot.json` `schema_version: 1.4.0`):** `1 IOTA = $0.02348`  
**Endpoints Used:**
- Sentio ClickHouse SQL: `POST https://app.sentio.xyz/api/v1/analytics/idxiota/iota_dashboard/sql/execute` (`User-Agent: iota-analyzer/1.0 (+https://github.com/iota-analyzer)`, schema prefix `iota.*`)
- IOTA Mainnet JSON-RPC: `https://api.mainnet.iota.cafe` (`0 SU` cost)
- Public web verification: `https://seedlot.io/`, `https://laketoba.seedlot.io/`, `https://laketoba.seedlot.io/.well-known/did-configuration.json`, `https://greenqubyte.com/`, `https://greenqubyte.com/.well-known/did.json`, `https://idunnstaking.com/`

**Total Live Research Spend:** **`93,589 SU`** across 35 saved Sentio queries (`0.047%` of the 200M SU/month free tier; zero keys or `.env` values logged).  
**Unit Invariant:** Strictly **`IOTA`** everywhere (`raw / 10^9` at ingest).  
**Time-Window Invariant:** All Sentio daily/window aggregates exclude the incomplete current UTC day (`toDate(timestamp) < toDate(now())`). Note: live RPC object state queries (`NameRecord` registry, `Baldur` pool, `Seedlot` registries, wallet balances) reflect the exact chain tip on `2026-12-22`.

---

## Executive Summary & Headline Discoveries

This Wave-4 audit adds five deep on-chain datasets on top of the current **`221,879 SU/run`** snapshot baseline (`37` Sentio queries in `data/snapshot.json`). Our **lean recommended production bundle costs just `45,157 SU/run`** (under the **`~50,000 SU`** target for this half of Wave 4, bringing the baseline + our half to **`267,036 SU/run`** — and combined with the companion DeFi/Markets half in `docs/wave4-defi-markets-forensics.md` [`33,123 SU/run`], total Wave 4 is **`78,280 SU/run` → `~300,159 SU/run`**, ~`40k SU` below the **`<= 340,000 SU/run`** ceiling!).

### Top Six Live Findings (New in Wave 4)

1. **`.iota` (IOTA Names) Has `3,111` Live Records — NOT `441` — and `482,892.85 IOTA` Primary Revenue (`0` Secondary Sales!):**  
   The earlier count of `441` only summed `NameRecordAddedEvent`s emitted directly by the core package (`0x6d2c7436...`). Walking all `3,111` live `NameRecord` objects via free RPC pagination (`0 SU`) plus cross-package event scans (`2,117 SU`) reconciles every single name to the exact integer: **`2,497` Genesis Auctions (`373,492.85 IOTA`) + `298` Direct Registrations (`41,550.00 IOTA`) + `144` Admin Registrations + `142` Node Subnames + `25` `room` Leaf Subnames (`clueless.iota`) + `6` `subname_proxy` Subnames − `1` Removed (`dlt-green.iota`) = `3,111`**. Total primary revenue including **`193` renewals (`67,850.00 IOTA`)** is **`482,892.85 IOTA` (`$11,338.32`)**, with a massive **`2027-Q1` renewal cliff (`2,694` of `3,111` records = `86.6%`)**. Secondary market reality check: **TradePort Bidding (`0xe6c41569...`) logged `19` bids placed, ALL `19` cancelled, and `0` filled (`0.00 IOTA` secondary volume!)** — and **`0` `0x2::kiosk::ItemPurchased<NameRegistration>` sales** exist all-time.
2. **Gasless Sponsor Leaderboard (ALL-TIME `67.53M` Gasless TXs) — Top 15 Cover `99.985%`:**  
   Just 15 sponsor wallets funded **`67,520,882 / 67,530,969` (`99.985%`)** of all sponsored transactions since Genesis (`122,617.78 IOTA` computation gas / **`161,287.20 IOTA` net gas incl. storage**). Active sponsoring is dominated by `REAL Markets` + `Pyth Lazer` (`~54.5M` TXs, `~110.6k IOTA` net gas), while **`TuringCerts v2` (`0x74b83123...` + `0x6d5366a9...`)** is the #1 active non-HFT sponsor (**`962,787` gasless TXs, `291,182` unique users, `10,306.18 IOTA` net gas**). Crucially, three 2025/early-2026 mega-sponsors (`aylab_3`, `aylab_1`, `free_nft`) account for `11.00M` historical TXs and `5.97M` one-time user wallets — all **dormant since Dec 2025 / Mar 2026**. Also newly surfaced: **`WoT-ID`** went **`100.00%` gasless** in trailing 30D (`1,785 / 1,785` TXs via `0xaed2e120...`).
3. **180D Gas Fee Percentiles (`P50/P75/P95/P99`) Reveal Flat Sub-Millicent Computation + Storage-Driven Organic Tail:**  
   Across `180D` (`57.61M` PTBs), pure **computation gas** is rock-steady at **`0.001 IOTA` (`$0.000023`)** for organic PTBs (`P50=P75=P95=0.001`, `P99=0.002`) and **`0.002 IOTA` (`$0.000047`)** for All PTBs (`P50=P75=P95=0.002`, rising to `P95=P99=0.004` / `$0.000094` in mid-Dec after `REAL Markets` v7). By contrast, **net gas (computation + storage − rebate)** for organic PTBs rose from `P50 = 0.001` (`180D`) to **`0.007337 IOTA` (`$0.000172`, `30D`)** and `P95 = 0.011876 IOTA` (`$0.000279`) — **driven by `TuringCerts v2` creating permanent on-chain notarization/DID storage objects**, not network congestion!
4. **CEX Cold-Rotation Detector (`>= 5M IOTA`, 180D, `3,049 SU`): `96.5%` Internal Housekeeping, `0` Unexplained Outflows!**  
   Out of **`230` outbound `>= 5M IOTA` legs** (`2.42B IOTA` gross) across all 27 tracked CEX/cluster wallets over 180D, **`222` (`96.5%`, `2.27B IOTA`)** stayed strictly inside the same exchange or cluster — including KuCoin's two-hop Dec 15 cold rotation (`KuCoin #1 → #2 → #4` + change to `#3`). Of the **only `8` external `>= 5M IOTA` transfers (`149.39M IOTA`)**, forensic tracing cracked **100% (all 6 unique recipient wallets)**:
   - **`2` newly proven internal cluster routers/staging wallets:** `0x5dd9e63c...` (swept **`183.52M IOTA`** directly into `Cluster U3 Cold`!) and `0xce788cc2...` (forwarded `258.17M IOTA` in 3–30s hops into `Cluster U4 Hot`!).
   - **`3` staking/validator whales (`74.39M IOTA`):** `Binance Validator Top Delegator` (`60.00M`), `0x71905610...` (`8.07M` staked in 18 min!), and `Kiln Top Delegator` (`6.32M`).
   - **`1` ecosystem treasury (`40.00M IOTA`):** `IOTA Foundation Operations` (`0x2c906c6d...`).
5. **`Baldur` (`0x96a8c7ac...`) Identified & Independently Verified as `Idunn Staking`'s Second Live LST (`523,584 IOTA` TVL!):**  
   Published `2026-12-20 16:36 UTC` by deployer `0xc9dda98d...` (who also launched `Idunn` on `2026-11-29`!), `Baldur` is **NOT** a dormant 1-TX prototype anymore. Cross-checking the public `https://idunnstaking.com/` JS bundle (German § 5 DDG notice, operator **Rico Hertwig**) plus live Mainnet objects confirms **`BALDUR`** (9 decimals) is live with **`523,584.00 IOTA` total staked** across **`20` validator slots** (`7` weight groups summing to `10,000 bps`, `34` validator rules), governed by a timelocked `UpgradeLock` with an explicit emergency-exit mechanism.
6. **`Seedlot` & `GreenQubyte` Fully Verified (Both Initially Funded via `Cluster U1` Withdrawal Rail!):**  
   - **`Seedlot` (`seedlot.io`, `laketoba.seedlot.io`):** Live coffee-agroforestry registry in North Sumatra (`50,000+` trees, `~320 ha`, `200+` families) using `@iota/hierarchies` instead of DIF JWTs (`did-configuration.json` verified live!). **`146` verified coffee lots** anchored on-chain in April 2026 (`371` gas-sponsored TXs + `23` self-paid coin splits = `394` total TXs from sponsor `0xf67025a4...`). Post-harvest modules (`BagRegistry`, `HarvestRegistry`, `USDC`) remain at **`0`** — ready for harvest-season activation.
   - **`GreenQubyte` (`greenqubyte.com`):** Client-side SHA-256 + `did:web:greenqubyte.com` Ed25519 + Merkle-tree epoch batching anchored onto `IOTA Notarization` (`locked_notarization::create<vector<u8>>`, permanent `UnlockAt(4294967295)` lock). **`14` self-paid TXs** (`13` succeeded, `1` failed test; `0.047124 IOTA` net gas total; balance **`239.892872 IOTA`** remaining). *Note: its website prominently highlights RFC 3161 & Bitcoin OpenTimestamps while also listing IOTA mainnet as running in production at `api.greenqubyte.com` (Stages 1–5).*

---

## 0. Lean Wave-4 Sentio SU Budget (Target: `~50k SU` for This Half)

Current `data/snapshot.json` baseline (`schema_version: 1.4.0`): **`221,879 SU/run`** (`37` queries).  
*Term note:* **SU (Sentio Units)** is Sentio's compute metering unit (`200M SU/month` on the free tier). Each query returns its exact `runtimeCost` in SU.

| # | Feature / Query | Source | Measured SU | Latency | Budget Tier | Notes / Optimization |
| :-: | :--- | :--- | ---: | ---: | :--- | :--- |
| **W4-E1** | `.iota` live `NameRecord`s (`3,111`), configs, treasury balance | RPC (`iotax_getDynamicFields` + `iota_multiGetObjects`) | **`0 SU`** | `~2.5 s` | **Core (In Budget)** | Zero Sentio cost; paginate once per run or cache daily |
| **W4-E2** | `.iota` exact direct + renewal revenue (`payments::TransactionEvent`) | Sentio `iota.events` | **`208 SU`** | `95 ms` | **Core (In Budget)** | Exact down to base integer unit |
| **W4-E3** | `.iota` Genesis auction revenue (`AuctionFinalizedEvent`) | Sentio `iota.events` | **`281 SU`** | `116 ms` | **Core (In Budget)** | `2,497` auctions (`373,492.85 IOTA`) |
| **W4-E4** | `.iota` cross-package registry adds (`auction`, `subnames`, `room`, `proxy`) | Sentio `iota.events` | **`810 SU`** | `586 ms` | **Core (In Budget)** | Reconciles all `3,111` records |
| **W4-E5** | `.iota` TradePort bids (`0xe6c41569...`) + Kiosk sales scan | Sentio `iota.events` | **`209 + 609 = 818 SU`** | `0.7 s` | **Core (In Budget)** | Confirms `0` secondary sales honestly |
| **W4-E6** | Top 15 Gasless Sponsors (`30D`/`90D`/`ALL`, HFT + Organic combined in 1 pass) | Sentio `iota.transactions` | **`24,437 SU`** | `24.3 s` | **Core (In Budget)** | Add `is_organic` `countIf`/`sumIf` to avoid duplicate `21,318 SU` scan! |
| **W4-E7** | Gas Fee Percentiles (`30D`/`90D`/`180D` `P50/P75/P95/P99` + 27-week curve) | Sentio `iota.transactions` | **`7,045 + 6,853 = 13,898 SU`** | `13.7 s` | **Core (In Budget)** | Can fold into **1 query (~`7,100 SU`)** to save `~6.8k SU`! |
| **W4-E8** | CEX Cold-Rotation Detector (`>= 5M IOTA`, `180D`, all 27 wallets) | Sentio `iota.balance_changes` | **`1,217 + 1,422 + 410 = 3,049 SU`** | `2.8 s` | **Core (In Budget)** | `90D` drops this to `~1,800 SU` |
| **W4-E9** | Staked-Adjusted Holder Cohorts context | Existing snapshot + RPC | **`0 SU`** | `<10 ms` | **Core (In Budget)** | No Sentio staking table exists (see §4.2) |
| **W4-E10** | `Baldur` (`Idunn Staking`) pool RPC + calls + events | RPC (`0`) + `move_calls` (`609`) + `events` (`414`) | **`1,023 SU`** | `0.7 s` | **Core (In Budget)** | Live `523.6k IOTA` TVL |
| **W4-E11** | `Seedlot` registries RPC + calls + events | RPC (`0`) + `move_calls` (`210`) + `events` (`208`) | **`418 SU`** | `0.1 s` | **Core (In Budget)** | Avoid `iota.transactions` scan (`8,057 SU`!) |
| **W4-E12** | `GreenQubyte` wallet RPC + `balance_changes` | RPC (`0`) + `balance_changes` (`215`) | **`215 SU`** | `0.1 s` | **Core (In Budget)** | Avoid `iota.transactions` scan (`10,879 SU`!) |
| | **LEAN CORE SUBTOTAL (Recommended)** | | **`45,157 SU/run`** | **`~45 s`** | **UNDER `50k SU`!** | Combined w/ baseline = **`267,036 SU/run`** (`73k SU` left for DeFi half!) |
| **W4-OPT1** | Fold `gasless_by_project` `30D` into existing `entity_senders_sponsored_30d_complete` (`27,861 SU`) | Sentio `iota.transactions` | **`~0 SU` extra** | — | **Recommended Fold** | Already scans same 30D rows! |
| **W4-OPT2** | Standalone `gasless_by_project_all_windows` (`30D`/`90D`/`ALL`) | Sentio `iota.transactions` | **`21,945 SU`** | `60.9 s` | **Defer / Weekly Job** | Slowest query (`131 s` wall); run daily/weekly instead of every 2h cron |
| | *Un-optimized total (if W4-OPT2 runs every snapshot)* | | *`67,102 SU/run`* | *`~106 s`* | *Exceeds 50k target* | *Keep W4-OPT2 on weekly cadence or fold `30D`* |

**Cost Optimization Takeaway (50× Cheaper):** For sparse real-world entities (`Seedlot`, `GreenQubyte`, `Baldur`), **never scan `iota.transactions` without a tight date filter** (`8,057`–`10,879 SU` each!). Query `iota.move_calls`, `iota.events`, and `iota.balance_changes` instead (`208`–`609 SU` each — **20× to 50× cheaper**!).

---

## 1. `.iota` (IOTA Names) Complete Audit

### 1.1 Contract Constellation & On-Chain Config (`0 SU` Direct RPC)

| Component | Full 64-Hex Mainnet ID | Live Verified Config / Role |
| :--- | :--- | :--- |
| **Core Package** | `0x6d2c743607ef275bd6934fe5c2a7e5179cca6fbd2049cfa79de2310b74f3cf83` | `admin`, `controller`, `payment`, `pricing_config`, `registry`, `name_registration`, `deny_list` |
| **Registry Shared Object (`IotaNames`)** | `0xa14e5d0481a7aa346157078e6facba3cd895d97038cd87b9f2cc24b0c6102d75` | Holds configs, auth keys, `Registry` table, `DenyList`, and `BalanceKey<IOTA>` treasury |
| **Registry `Table<Name, NameRecord>`** | `0xa773cef7d762871354f6ae19ad174dfb1153d2d247c4886ada0b5330b9543b57` | **`size: 3,111`** (all 3,111 entries fetched live via `iotax_getDynamicFields`) |
| **Reverse Registry Table** | `0x18fa62ab8b0ab95ae61088082bd5db796863016fda8f3205b1ea7d13b1792317` | **`size: 222`** default reverse-lookup mappings |
| **Payments Package** | `0x53d3d37f00949a1baad95fa4fca0b3d0d70ff6121be316f9e46d37c2d29c71eb` | Emits `::payment::TransactionEvent` (`491` events since `2026-02-16`) |
| **Genesis Auction Package** | `0x7f58de1c1a2664390d410382c8958098374baa0c6a937e2faac21ea783fe6824` | Ran `2026-01-12` → `2026-02-18` (`2,497` auctions, `3,661` bids, `2,469` extensions) |
| **Subnames Package** | `0x772859a9d860acc1e49905cf3bd4bedd932cf2a172c3802714dbea5b2acc6420` | `142` node subnames (`max_depth: 10`, `min_label_size: 3`, `min_duration: 1 day`) |
| **Subname Proxy Package** | `0x868e32df312bd642086e4745c1d05aaafc1a51d0e001a7be399e3894a6714b9f` | `6` node subnames + `89` `set_target_address` calls |
| **CouponHouse Package** | `0x6c16703f7b8fc1bfd90b0d412edf3dcc898787b51068eef28d7e38b454638f4e` | Authorized (`setup` once; no discount events observed — `base == paid` on all 491 TXs) |
| **`clueless.iota` `room` Package** | `0xcc350a5bae3d689f15850b3f09277e95c5ed98ac70b79a64e7edd380988b93ee` | `25` leaf subnames (`catalog`, `curator`, `entry`, `room`, `scoring`; `exp = 0`) |
| **Registry `BalanceKey<IOTA>` Object** | `0xca2376ddf90ebb835f42292a9aaaba79fbea0f0e11122c37709056321c5364e4` | **`59,650.00 IOTA` (`$1,400.58`)** currently held in treasury |

*Term note:* **Dynamic Field** is how Move smart contracts attach key-value rows (like domain records or config structs) to a parent object (`Registry`) without bloating one giant array. Reading them with `iotax_getDynamicFields` + `iota_multiGetObjects` costs zero Sentio SU.

**Live Pricing & Governance Rules (`PricingConfig` = `RenewalConfig`):**
- **3 characters:** `1,500 IOTA / year` (`$35.22 / yr`)
- **4 characters:** `250 IOTA / year` (`$5.87 / yr`)
- **5–63 characters:** `50 IOTA / year` (`$1.17 / yr`)
- **Max registration term:** `5` years · **Accepted currency:** `0x2::iota::IOTA` only (9 decimals)
- **DenyList (`0xe8f93b6f...`):** `913` blocked labels · `3,270` reserved labels

### 1.2 Exact Record Reconciliation (`3,111 == 3,111`)

Why `data/snapshot.json` previously showed `441` active names: it filtered `iota.events` by `package_id = '0x6d2c...'`, missing records emitted when `auction`, `subnames`, `room`, and `subname_proxy` called into the registry!

| Source Package / Module | Role | Records Added / Removed | Date Range (UTC) |
| :--- | :--- | ---: | :--- |
| `0x7f58de1c...::auction` | Genesis English auctions (`AuctionStarted` / `Finalized`) | `+2,497` | `2026-01-12` → `2026-02-18` |
| `0x6d2c7436...::payment` | Direct FCFS registrations (`payment::register`) | `+298` | `2026-02-16` → `2026-12-19` |
| `0x6d2c7436...::admin` | Admin registrations (`register_names` / `register_name`) | `+144` | `2026-01-12` → `2026-07-03` |
| `0x6d2c7436...::admin` | Admin removal (`dlt-green.iota` replaced in same TX) | `−1` | `2026-07-03` |
| **Top-Level `.iota` Subtotal (`levels == 2`)** | **Exact match to live RPC table (`2,938`)** | **`2,938`** | — |
| `0x772859a9...::subnames` | Node subnames (e.g., `pay.bender.iota`) | `+142` | `2026-01-14` → `2026-11-30` |
| `0xcc350a5b...::room` | Leaf subnames (`*.clueless.iota`, `exp = 0`) | `+25` | `2026-06-09` → `2026-07-19` |
| `0x868e32df...::subname_proxy` | Nested subnames (e.g., `danjoffjess.lowe.loeweneier.iota`) | `+6` | `2026-01-15` → `2026-01-29` |
| **Subnames Subtotal (`levels >= 3`)** | **Exact match to live RPC (`167` lvl-3 + `6` lvl-4)** | **`173`** | — |
| **GRAND TOTAL LIVE `NameRecord`s** | **Exact match to RPC `Registry.size`** | **`3,111`** | — |

**Usage Depth Across All `3,111` Records:** `818` (`26.3%`) have a `target_address` configured · `222` reverse lookups active · `65` (`2.1%`) have profile `user_data` (avatar/socials/addresses).  
**Top Subname Parents:** `clueless.iota` (`25`), `bookings.iota` (`13`), `likes.iota` (`9`), `rentals.iota` (`8`), `sports.iota` (`7`), `agents.iota` (`6`), `tfwallets.iota` (`6`), `blues.iota` (`4`), `loeweneier.iota` (`4`), `aerie.iota` (`4`), `zuerich.iota` (`3`), `gcash.iota` (`3`), `ellman.iota` (`3`), `winner.iota` (`3`), `transport.iota` (`3`).

### 1.3 Domain Length Breakdown (`2,938` Top-Level `.iota` Names)

| Length Tier | Exact Count | Share of Top-Level | Annual Base Price (`IOTA`) | Notable Live Sample Names |
| :--- | ---: | ---: | ---: | :--- |
| **3 chars** | **`91`** | `3.1%` | `1,500 IOTA` | `000.iota`, `001.iota`, `007.iota`, `111.iota`, `123.iota`, `360.iota`, `777.iota`, `888.iota`, `999.iota`, `abc.iota`, `agi.iota`, `api.iota`, `app.iota`, `art.iota`, `bot.iota`, `bvb.iota`, `ceo.iota`, `gov.iota`, `iot.iota`, `rwa.iota`, `usd.iota`, `vip.iota` |
| **4 chars** | **`267`** | `9.1%` | `250 IOTA` | `0000.iota`, `1337.iota`, `8888.iota`, `9999.iota`, `adam.iota`, `aldi.iota`, `alex.iota`, `anna.iota`, `anon.iota`, `aral.iota`, `asia.iota`, `defi.iota`, `nfts.iota`, `sign.iota` |
| **5 chars** | **`510`** | `17.4%` | `50 IOTA` | *(exact lengths: `5` → `510`)* |
| **6–10 chars** | **`1,432`** | `48.7%` | `50 IOTA` | `6`: `440` · `7`: `362` · `8`: `270` · `9`: `208` · `10`: `152` |
| **11+ chars** | **`638`** | `21.7%` | `50 IOTA` | Max length observed: **`63` chars** (`1` name) |
| **TOTAL** | **`2,938`** | **`100.0%`** | — | Excludes `173` subnames |

### 1.4 Live Expiration Histogram (The `2027-Q1` Renewal Cliff!)

As of `2026-12-22`: **`0` top-level names expired**, **`1` subname expired** (`2026-Q3`), and **`25` leaf subnames** use sentinel `expiration_timestamp_ms = 0` (tied to parent expiration, mainly `clueless.iota`).

| Quarter | Top-Level `.iota` | All Records (incl. Subnames) | Share of Expiring (`3,086`) | Monthly Peak Detail (Top-Level) |
| :--- | ---: | ---: | ---: | :--- |
| `2026-Q3` *(expired)* | `0` | `1` | `<0.1%` | `2026-09`: `1` subname |
| **`2027-Q1`** ⚠️ | **`2,567`** | **`2,694`** | **`87.3%`** | **`2027-01`: `2,202` · `2027-02`: `338` · `2027-03`: `27`** *(Jan 2026 launch wave!)* |
| `2027-Q2` | `62` | `66` | `2.1%` | `2027-04`: `37` · `2027-05`: `13` · `2027-06`: `12` |
| `2027-Q3` | `35` | `41` | `1.3%` | `2027-07`: `9` · `2027-08`: `11` · `2027-09`: `15` |
| `2027-Q4` | `6` | `6` | `0.2%` | `2027-10`: `3` · `2027-12`: `3` |
| `2028-Q1..Q3` | `69` | `73` | `2.4%` | `2028-01`: `50` · `2028-02`: `7` · others: `12` |
| `2029-Q1..Q4` | `78` | `80` | `2.6%` | `2029-01`: `75` · `2029-02`: `2` · `2029-11`: `1` |
| `2030-Q1..Q2` | `21` | `21` | `0.7%` | `2030-01`: `15` · `2030-02`: `3` · `2030-03`: `2` · `2030-04`: `1` |
| `2031-Q1..Q4` | `59` | `63` | `2.0%` | `2031-01`: `17` · `2031-09`: `10` · `2031-12`: `11` · others: `21` |
| `2032-Q1..Q3` | `41` | `41` | `1.3%` | `2032-01`: `40` · `2032-09`: `1` *(max 5-yr renewals)* |

**Renewal Velocity Insight:** Because `87.3%` of all expiring `.iota` domains roll off their 1-year Genesis Auction term in **January–February 2027**, **Q1 2027 renewal retention rate** will be the single most informative `.iota` adoption KPI to track! Only **`268` top-level names (`9.1%`)** are already extended beyond 2027 (`2028–2032`).

### 1.5 Primary Revenue (`482,892.85 IOTA`) & Treasury Reconciliation

| Revenue Stream | TX / Event Count | Years Bought | Total Revenue (`IOTA`) | USD @ `$0.02348` | Median / Max Price |
| :--- | ---: | ---: | ---: | ---: | :--- |
| **Genesis Auctions (`2026-01`–`02`)** | `2,497` (`1,976` Jan, `521` Feb) | `2,497` *(1-yr)* | **`373,492.85 IOTA`** | **`$8,769.61`** | Median `50` · Max **`13,630 IOTA`** (`iot.iota`) |
| **Direct Registrations (`2026-02`–`12`)** | `298` events (`298` TXs) | `499` yrs | **`41,550.00 IOTA`** | **`$975.59`** | Top: `gov.iota`, `usd.iota`, `aud.iota`, `777.iota`, `123.iota`, `oil.iota`, `111.iota`, `007.iota` (`1,500` each) |
| **Renewals (`2026-02`–`12`)** | `193` events (`183` TXs) | `464` yrs | **`67,850.00 IOTA`** | **`$1,593.12`** | Top: `iot.iota` (`7,500`/5y), `red.iota` (`7,500`/5y), `god.iota` (`6,000`/4y), `gin.iota` & `rwa.iota` (`4,500+3,000`) |
| **TOTAL PRIMARY REVENUE** | **`2,988` events** | **`3,460` yrs** | **`482,892.85 IOTA`** | **`$11,338.32`** | Zero coupon discounts (`base == paid` on all 491) |

**Monthly Direct + Renewal Revenue Trend (2026 UTC):** `Feb`: `16,700` reg + `18,750` ren · `Mar`: `2,050` reg · `Apr`: `4,000` reg + `1,700` ren · `May`: `2,250` reg + `3,000` ren · `Jun`: `1,300` reg · `Jul`: `1,750` reg + `14,400` ren · `Aug`: `1,450` reg + `350` ren · `Sep`: `8,350` reg + `800` ren · `Oct`: `400` reg · `Nov`: `400` reg + **`28,750` ren** *(3-char renewals: `iot`, `gin`, `rwa`, `360`!)* · `Dec` (through Dec 21): `2,900` reg + `100` ren.

**Top 10 Genesis Auction Wins (`AuctionFinalizedEvent`, `0x7f58de1c...`):**
1. **`iot.iota`** — **`13,630 IOTA`** (`$320.03`, `2026-01-14`, `C6GSZu7Q...`)
2. **`defi.iota`** — `4,360 IOTA` (`2026-01-14`, `BK1TiiA7...`)
3. **`vip.iota`** — `4,310 IOTA` (`2026-01-15`, `Borj5srP...`)
4. **`pay.iota`** — `4,220 IOTA` (`2026-01-14`, `HfLPLMyu...`)
5. **`identity.iota`** — `4,060 IOTA` (`2026-01-14`, `4a4YWDhr...`)
6. **`world.iota`** — `3,010 IOTA` (`2026-01-14`, `5Zj1T9qX...`)
7. **`contract.iota`** — `3,000 IOTA` (`2026-01-17`, `D8GJTf9e...`)
8. **`sign.iota`** — `3,000 IOTA` (`2026-01-15`, `917pihzn...`)
9. **`hermes.iota`** — `2,220 IOTA` (`2026-01-16`, `DBRwsQPK...`)
10. **`verify.iota`** — `2,190 IOTA` (`2026-01-14`, `8nwHLaSx...`)

**Treasury Accounting Check:** Direct payments (`109,400.00 IOTA`) − single `iota_names::withdraw` on `2026-07-03` (`BUPSmkG8QZgr1NtVNjFaJMYsArkaWMECs7RHbEZRZUEU`, admin `0xe0f49be393bfebfa72940c1b2ee0dba53c2a003cea0380b352b06fa925903ecc`, which staked **`49,750.00 IOTA`** in Epoch 424!) = **`59,650.00 IOTA` EXACTLY** (`== BalanceKey<IOTA>` live on-chain!). *Note:* The `373,492.85 IOTA` collected in the separate Genesis Auction package (`0x7f58de1c...`) did **not** flow into `BalanceKey<IOTA>`.

### 1.6 Secondary Market Reality Check: **0 Filled Trades on Kiosk / TradePort!**

*Term note:* **Kiosk** (`0x2::kiosk`) is IOTA Move's native NFT escrow/listing framework. **TradePort** is the ecosystem NFT marketplace indexing Kiosk listings and running on-chain bidding pools (`tradeport_biddings`).

- **`0x2::kiosk::ItemPurchased<NameRegistration>`:** **`0` sales all-time** (in fact, across the *entire* IOTA Mainnet, only **`1`** `0x2::kiosk::ItemPurchased` event exists all-time: a `1.00 IOTA` `Creamies` sale on `2026-11-27`!).
- **TradePort Bidding (`0xe6c41569ca8bed156b9e90c34eab3f2575c92755cafd0ce0fbfa475ad9ba29ed`):** **`38` events** referencing `NameRegistration` = **`19` `CreateSingleBidEvent` + `19` `CancelSingleBidEvent` + `0` `MatchSingleBidEvent` (`0.00 IOTA` secondary volume!)**.
  - Highest **unfilled** bids ever placed (all cancelled by `2026-09-03 12:41–12:42 UTC`, when TradePort swept all stale bids): `track.iota` (`160 IOTA`), `transport.iota` (`160 IOTA`), `access.iota` (`160 IOTA`), `alexander.iota` (`100 IOTA`), `agent.iota` (`60 IOTA`), `hanna.iota` (`10 IOTA`), plus `1 IOTA` bids on `pepsi.iota`, `starship.iota`, `tiktok.iota`, `starlink.iota`, `transworld.iota`.
- **`iota.object_changes` check (`1,213 SU`):** Only `442` `NameRegistration` rows appear (all creation records, `0` post-creation transfers tracked as `transferred` there). *Honest caveat:* Private peer-to-peer wallet transfers or off-chain OTC deals outside Kiosk/TradePort are not captured by marketplace events, so label strictly as **`"Marketplace Secondary Sales (Kiosk & TradePort): 0"`**.

---

## 2. Gasless UX (`sender != gas_owner`) Sponsor & Project Leaderboard

### 2.1 Top 15 Gas-Station Sponsor Wallets (ALL-TIME, `24,437 SU`!)

*Term note:* **Gas-Sponsored TX** (`sender != gas_owner`, identical to `is_sponsored_tx = 1` on fee-paying PTBs) lets an app's sponsor wallet pay the tiny network fee so end users need **zero `IOTA` balance**. **`comp_gas`** is pure execution fee (always burned); **`net_gas`** = `computation + storage − storage_rebate` (what actually leaves the sponsor wallet, and can even go *negative* when deleted objects refund prior storage deposits!).

Across Genesis → `2026-12-21`: **`67,530,969`** gas-sponsored TXs out of `81,777,826` fee-paying PTBs (`82.58%`), totaling **`122,628.72 IOTA` comp gas** / **`161,339.99 IOTA` net gas (`$3,788.26`)**. The **Top 15 sponsors** cover **`67,520,882` TXs (`99.985%`)**!

| # | Full 64-Hex Sponsor Wallet (`gas_owner`) | Attributed Entity / Contract | TX (`ALL`) | TX (`90D`) | TX (`30D`) | Unique Users (`ALL` / `30D`) | Comp Gas (`IOTA`, `ALL`) | Net Gas (`IOTA`, `ALL`) | Active Window |
| :-: | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| **1** | `0x7f3a56d6dbd113161b4ac9f09c3b43861c1903585b669e430ce6010742b4745a` | **REAL Markets (Primary Sequencer)** | `31,693,933` | `31,693,933` | `19,529,025` | `1` / `1` | `61,120.35` | `61,529.65` | `2026-09-25` → live |
| **2** | `0x1d236c9d37b82ab1039db24ede4d97640fe80472f2203fdd7611401abb6be8a7` | **REAL Markets / Pyth Lazer Oracle #1** | `16,037,830` | `16,037,830` | `8,572,201` | `6` / `5` | `33,006.99` | `32,806.64` | `2026-09-28` → live |
| **3** | `0x0cd1f6bc9df4b2c5b333abea246e9b0614a96f5912f1a05e0e9cd409d8e6e847` | *Legacy:* `aylab_3` (`0xbf1e1f47...`) | `6,161,754` | `0` | `0` | `2,940,210` / `0` | `6,161.75` | `18,247.62` | `2025-08-04` → `2025-12-31` |
| **4** | `0x925046bab54ad35cee11727fa081aa44e66a5c4042f320d1d616bba6380e3e4e` | **REAL Markets / Pyth Lazer Oracle #2** | `5,522,779` | `5,522,779` | `3,308,783` | `6` / `6` | `11,975.55` | `11,765.56` | `2026-09-29` → live |
| **5** | `0x8baddf7f94952e86e995dc4f55f7095ae939d743544aa17b3f84010bdf74d15a` | *Legacy:* `aylab_1` (`0x18f7a02f...`) | `3,354,320` | `0` | `0` | `1,540,575` / `0` | `3,354.32` | `9,935.59` | `2025-10-23` → `2025-12-31` |
| **6** | `0x3297473eaf80e2a6e26c7ec219d5af2392af05ec01402290b05d5dee1b9d0551` | *Legacy:* `free_nft` (`0x86a84861...`) | `1,484,560` | `0` | `0` | `1,484,560` / `0` | `1,484.56` | `12,000.00` | `2026-02-03` → `2026-03-15` |
| **7** | `0x0c072d9a429ddb51ac41a56f299e45be2329088a6ba8bcbe21885ae1dc7f631a` | **REAL Markets Secondary Oracle #1** | `1,035,261` | `1,035,261` | `1,035,261` | `4` / `4` | `2,070.52` | `2,071.12` | `2026-12-03` → live |
| **8** | `0xca3c490a77a37a36ffe4d6b75bb301756dc26a6d672cd7053730641eb21214cb` | **REAL Markets Secondary Oracle #2** | `973,865` | `973,865` | `973,865` | `4` / `4` | `1,947.73` | `1,948.28` | `2026-12-02` → live |
| **9** | `0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4` | **TuringCerts v2 Sponsor #1** *(RW #1)* | `551,652` | `450,903` | `140,729` | **`217,259` / `46,078`** | `551.65` | `6,038.42` | `2026-03-21` → live |
| **10** | `0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710` | **TuringCerts v2 Sponsor #2** *(RW #2)* | `411,135` | `61,262` | `15,250` | **`76,099` / `644`** | `411.14` | `4,267.76` | `2025-11-19` → live |
| **11** | `0xfdf2ae9efda65fed9645b7b8f2a310ad0409b2d2ffeda92128af103c1f46f871` | **REAL Markets Secondary Sequencer** | `235,960` | `235,960` | `235,960` | `1` / `1` | `471.92` | `470.55` | `2026-11-24` → live |
| **12** | `0xbb5627eecdc1ca37bf84dfbe1e4e66b4ccceb6babe0dab56d4a6325408411693` | *Legacy:* `otterfly_2` (`0x2d8ae580...`) | `36,212` | `0` | `0` | `33,979` / `0` | `36.21` | `108.43` | `2025-07-30` → `2025-08-04` |
| **13** | `0x5b45067591bd332447ec0ff190594060bf461c5619cf3ed933bd13b91d2b6bf3` | **TWIN Era 2** *(RW)* | `16,042` | `6,016` | `1,906` | `22` / `1` | `16.04` | `85.39` | `2025-11-15` → live |
| **14** | `0xd154c80d619336ee634d5ce0b510ce7d11d4dc6bc9e29bf20592bfa9a79b600d` | Unlabeled (`0x661937ee...` / `0xd9b6fe71...`) | `3,110` | `275` | `219` | `5` / `1` | `3.79` | `5.96` | `2025-07-02` → `2026-11-30` |
| **15** | `0x424bed6f5aa204af36ac3b6a977f394aea8f74ece3dde98efb36a596d60f256a` | **REAL Markets `soul_bound` / LZ Worker**\* | `2,469` | `2,469` | `668` | `471` / `267` | `5.26` | `6.23` | `2026-09-24` → live |

*\*Note on #15 (`0x424bed6f...`):* Appears twice in Sentio's raw `topK` split (also `409` TXs calling `0x56a262af...` LayerZero `bytes32_lib`, with `-7.92 IOTA` net gas from storage refunds!). **Ranks #16–#20 (Notable Active Enterprise Sponsors):** `#16` `0xaed2e120e9de1dbf9d2b5a1547f2535cbe3a3393d71edb31b2c126faf100c99f` (**`WoT-ID`**, `1,814` TXs, `60` users, `17.37 IOTA` net) · `#17` `0x7bf476fae029732ba7d222a0fba228b876ced601d588ed23762a8cc10247c0f7` (**`ObjectID`**, `1,644` TXs, `92` users, `13.07 IOTA` net) · `#18` `0xa8e5f3146098bc98e5c122e46e238bf4d402240a847d87e7ff1c613401999fa7` (**`IncucaiID Argentina`**, `1,005` TXs, `666` users, `7.50 IOTA` net). **Additional Verified Organic Sponsors (from Non-HFT Top 20, `21,318 SU`):** `0x46365ba3...` (**`Orobo`**, `643` TXs, `3.31 IOTA` net) · `0xb598c040...` (**`IOTA Trade Finance`**, `545` TXs, `2.54 IOTA` net) · `0x45745c3d...` (**`WoT-ID` legacy**, `409` TXs, `2.74 IOTA` net) · `0xf67025a4...` (**`Seedlot`**, `371` sponsored TXs, `4.72 IOTA` net).

### 2.2 Per-Project Gasless UX Across `30D`, `90D`, and `ALL` (`21,945 SU`)

| Project / Entity | `30D` TX (Gasless %) | `90D` TX (Gasless %) | `ALL` TX (Gasless %) | Gasless Users (`ALL` / `30D`) | Net Subsidy (`30D` / `ALL`, `IOTA`) | USD Subsidy (`ALL` @ `$0.02348`) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| **REAL Markets (Primary)** | `31,411,165` (**`100.00%`**) | `53,257,717` (`100.00%`) | `53,257,717` (`100.00%`) | `397` / `208` | `62,003.29` / **`106,116.57`** | `$2,491.62` |
| **REAL Markets (Secondary)** | `2,245,527` (**`99.99%`**) | `2,245,527` (`99.99%`) | `2,245,527` (`99.99%`) | `18` / `18` | `4,490.86` / **`4,490.86`** | `$105.45` |
| **TuringCerts** *(RW)* | `155,979` (**`100.00%`**) | `512,165` (`100.00%`) | `1,387,963` (`69.37%`)\* | **`291,182` / `46,653`** | `1,653.15` / **`10,306.18`** | `$241.99` |
| **TWIN Era 2** *(RW)* | `1,906` (**`100.00%`**) | `6,016` (`100.00%`) | `16,249` (`99.20%`) | `23` / `1` | `9.26` / **`85.57`** | `$2.01` |
| **WoT-ID** *(Framework)* | `1,785` (**`100.00%`**) | `1,983` (`99.85%`) | `3,114` (`71.36%`) | `85` / `57` | `17.16` / **`20.11`** | `$0.47` |
| **ObjectID** *(RW)* | `33` (`51.52%`) | `37` (`48.65%`) | `1,721` (`93.20%`) | `26` / `1` | `0.11` / **`12.52`** | `$0.29` |
| **IncucaiID Argentina** *(RW)* | `21` (**`100.00%`**) | `103` (`100.00%`) | `1,005` (`100.00%`) | **`666` / `15`** | `0.17` / **`7.50`** | `$0.18` |
| **Orobo (EU DPP)** *(RW)* | `83` (**`100.00%`**) | `86` (`100.00%`) | `939` (`67.63%`) | `2` / `1` | `0.49` / **`3.24`** | `$0.08` |
| **IOTA Trade Finance** *(RW)* | `59` (**`100.00%`**) | `566` (`100.00%`) | `569` (`100.00%`) | `3` / `1` | `0.29` / **`2.61`** | `$0.06` |
| **Seedlot** *(RW, core pkg)* | `0` (`—`) | `0` (`—`) | `368` (**`100.00%`**) | `3` / `0` | `0.00` / **`4.20`** | `$0.10` |
| **Salus Platform** *(v2)* | `5` (**`100.00%`**) | `10` (`100.00%`) | `20` (`100.00%`) | `7` / `2` | `0.02` / **`0.05`** | `$0.001` |
| **LayerZero V2** *(Bridge)* | `24,250` (`0.50%`) | `67,413` (`0.67%`) | `742,574` (`0.06%`) | `162` / `70` | `−3.12` / `−11.69`† | `−$0.27` |
| **Unattributed / Legacy** (`aylab`, `free_nft`) | `83,792` (`0.39%`) | `331,064` (`0.15%`) | `23,756,341` (`46.48%`) | `4,672,084` / `37` | `1.16` / `40,300.48` | `$946.26` |
| **Self-Paid Entities** (`0.00%` gasless) | `Pools Finance` (`3,532`), `Swirl` (`459`), `TokenLabs` (`1,422`), `Cyberperp` (`162`), `IOTA Punks` (`13,293`), `Jumbo Block` (`1,450`), `IOTA Names` (`37`), `IF Gate` (`82`), `Siemens/ifak` (`18`), `GreenQubyte` (`5`), `Virtue` (`2` gasless `ALL` / `0` `30D`) | | | | | |
| **TOTAL NETWORK (Exact Match)** | **`33,946,360` (`99.62%`)** | **`56,462,325` (`99.22%`)** | **`81,777,826` (`82.58%`)** | — | **`68,172.98` / `161,339.99`** | **`$3,788.26`** |

*\*`TuringCerts` v1 (2025) was self-paid; v2 shared-rail issuance is `100.00%` gasless! †Negative net gas on `LayerZero V2` occurs when storage rebates from consumed objects exceed computation cost.*

**Real-World Headline:** Sponsoring **all `158,070` Real-World gasless transactions in 30D** (covering `46,675+` users across `TuringCerts`, `TWIN`, `IncucaiID`, `Orobo`, `IOTA Trade Finance`, `ObjectID`, and `Salus v2`) cost their operators a combined **`$39.07/month`** (`1,663.6 IOTA` net) — **roughly `$0.00025` per gasless enterprise transaction**!

---

## 3. 90D & 180D Gas Fee Percentiles (`P50 / P75 / P95 / P99`)

*Term note:* **Percentiles** show the distribution of fees paid per transaction: `P50` is the median (half cost less), `P95` means 95% of transactions cost at most this amount, and `P99` captures the top 1% heaviest transactions.

### 3.1 Summary Table (`30D`, `90D`, `180D` — `7,045 SU`, `7.0 s`)

| Window | PTB Count (Organic) | Metric | **`P50` (`IOTA` / USD)** | **`P75` (`IOTA` / USD)** | **`P95` (`IOTA` / USD)** | **`P99` (`IOTA` / USD)** |
| :--- | ---: | :--- | ---: | ---: | ---: | ---: |
| **`30D`** | `33,946,360` (`289,618`) | All PTBs — **Comp** | `0.002` (`$0.000047`) | `0.002` (`$0.000047`) | `0.002` (`$0.000047`) | **`0.004`** (`$0.000094`) |
| **`30D`** | | All PTBs — **Net** | `0.002` (`$0.000047`) | `0.002` (`$0.000047`) | `0.004` (`$0.000094`) | `0.004462` (`$0.000105`) |
| **`30D`** | | Organic — **Comp** | **`0.001`** (`$0.000023`) | `0.001` (`$0.000023`) | `0.001` (`$0.000023`) | `0.00101` (`$0.000024`) |
| **`30D`** | | Organic — **Net**\* | **`0.007337`** (`$0.000172`) | `0.011876` (`$0.000279`) | `0.011876` (`$0.000279`) | `0.012917` (`$0.000303`) |
| **`90D`** | `56,462,325` (`958,898`) | All PTBs — **Comp** | `0.002` (`$0.000047`) | `0.002` (`$0.000047`) | `0.002` (`$0.000047`) | `0.004` (`$0.000094`) |
| **`90D`** | | All PTBs — **Net** | `0.002` (`$0.000047`) | `0.002` (`$0.000047`) | `0.004462` (`$0.000105`) | `0.006112` (`$0.000144`) |
| **`90D`** | | Organic — **Comp** | `0.001` (`$0.000023`) | `0.001` (`$0.000023`) | `0.001` (`$0.000023`) | `0.002` (`$0.000047`) |
| **`90D`** | | Organic — **Net**\* | `0.006229` (`$0.000146`) | `0.011876` (`$0.000279`) | `0.011876` (`$0.000279`) | `0.012917` (`$0.000303`) |
| **`180D`** | `57,609,226` (`2,104,967`) | All PTBs — **Comp** | `0.002` (`$0.000047`) | `0.002` (`$0.000047`) | `0.002` (`$0.000047`) | `0.004` (`$0.000094`) |
| **`180D`** | | All PTBs — **Net** | `0.002` (`$0.000047`) | `0.002` (`$0.000047`) | `0.004462` (`$0.000105`) | `0.009421` (`$0.000221`) |
| **`180D`** | | Organic — **Comp** | `0.001` (`$0.000023`) | `0.001` (`$0.000023`) | `0.001` (`$0.000023`) | `0.002` (`$0.000047`) |
| **`180D`** | | Organic — **Net**\* | **`0.001`** (`$0.000023`) | `0.009421` (`$0.000221`) | `0.011876` (`$0.000279`) | `0.012917` (`$0.000303`) |

*\*Why is Organic `net_gas` P50 higher (`0.007337 IOTA`) than All-PTB `net_gas` P50 (`0.002 IOTA`)? Because `TuringCerts v2` creates **permanent on-chain notarization & DID objects** (refundable storage deposit ≈ `0.0108 IOTA` per certificate), whereas `REAL Markets` HFT mostly **mutates existing shared orderbook objects** (near-zero new storage!).*

### 3.2 27-Week 180D Trend (`6,853 SU`, `6.7 s` — Chart-Ready!)

| Week Start (UTC) | Total PTBs | Organic PTBs | All Comp `P50` | All Comp `P95` | All Comp `P99` | Org Comp `P50`/`P99` | All Net `P95` | All Net `P99` |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `2026-06-22` *(partial)* | `46,444` | `46,330` | `0.001` | `0.00101` | `0.002` | `0.001` / `0.002` | `0.005058` | `0.008923` |
| `2026-06-29` | `128,911` | `128,791` | `0.001` | `0.00101` | `0.002` | `0.001` / `0.002` | `0.002391` | `0.006096` |
| `2026-07-06` | `123,374` | `123,260` | `0.001` | `0.001` | `0.002` | `0.001` / `0.00101` | `0.005058` | `0.006849` |
| `2026-07-13` | `101,675` | `101,586` | `0.001` | `0.001` | `0.002` | `0.001` / `0.002` | `0.001980` | `0.006632` |
| `2026-07-20` | `85,190` | `85,147` | `0.001` | `0.001` | `0.001` | `0.001` / `0.001` | `0.002315` | `0.014019` |
| `2026-07-27` | `72,165` | `72,076` | `0.001` | `0.001` | `0.002` | `0.001` / `0.002` | `0.005058` | `0.011693` |
| `2026-08-03` | `71,195` | `71,141` | `0.001` | `0.001` | `0.002` | `0.001` / `0.002` | `0.005058` | `0.010758` |
| `2026-08-10` | `61,745` | `61,690` | `0.001` | `0.001` | `0.002` | `0.001` / `0.00101` | `0.005058` | `0.013380` |
| `2026-08-17` | `88,997` | `88,871` | `0.001` | `0.001` | `0.002` | `0.001` / `0.002` | `0.005058` | `0.011876` |
| `2026-08-24` | `78,306` | `78,278` | `0.001` | `0.001` | `0.002` | `0.001` / `0.002` | `0.011876` | `0.011876` |
| `2026-08-31` | `71,412` | `71,412` | `0.001` | `0.001` | `0.001` | `0.001` / `0.001` | `0.011876` | `0.011876` |
| `2026-09-07` | `117,012` | `117,012` | `0.001` | `0.001` | `0.001` | `0.001` / `0.001` | `0.011876` | `0.011876` |
| `2026-09-14` | `71,840` | `71,840` | `0.001` | `0.001` | `0.001` | `0.001` / `0.001` | `0.011876` | `0.011876` |
| `2026-09-21` | `82,700` | `82,045` | `0.001` | `0.001` | `0.002` | `0.001` / `0.001` | `0.011876` | `0.012405` |
| `2026-09-28` *(RM launch)* | `549,488` | `100,645` | **`0.002`** | `0.002` | `0.002` | `0.001` / `0.00101` | `0.009421` | `0.011876` |
| `2026-10-05` | `942,331` | `82,704` | `0.002` | `0.002` | `0.002` | `0.001` / `0.002` | `0.006112` | `0.011876` |
| `2026-10-12` | `1,430,825` | `71,775` | `0.002` | `0.002` | `0.002` | `0.001` / `0.00101` | `0.004462` | `0.011876` |
| `2026-10-19` | `1,998,434` | `63,561` | `0.002` | `0.002` | `0.002` | `0.001` / `0.00101` | `0.004462` | `0.009421` |
| `2026-10-26` | `2,934,784` | `79,792` | `0.002` | `0.002` | `0.002` | `0.001` / `0.002` | `0.004462` | `0.009421` |
| `2026-11-02` | `3,852,133` | `71,018` | `0.002` | `0.002` | `0.002` | `0.001` / `0.00101` | `0.004462` | `0.009421` |
| `2026-11-09` | `5,222,749` | `82,065` | `0.002` | `0.002` | `0.002` | `0.001` / `0.00101` | `0.004462` | `0.004797` |
| `2026-11-16` | `6,428,380` | `67,743` | `0.002` | `0.002` | `0.002` | `0.001` / `0.001` | `0.003231` | `0.004462` |
| `2026-11-23` | `6,735,606` | `66,152` | `0.002` | `0.002` | `0.002` | `0.001` / `0.00101` | `0.004462` | `0.004462` |
| `2026-11-30` | `7,952,206` | `109,738` | `0.002` | `0.002` | `0.002` | `0.001` / `0.001` | `0.002000` | `0.004462` |
| `2026-12-07` | `7,770,156` | `47,577` | `0.002` | `0.002` | `0.002` | `0.001` / `0.002` | `0.002188` | `0.004462` |
| `2026-12-14` *(RM v7)* | `9,042,450` | `58,012` | `0.002` | **`0.004`** | **`0.004`** | `0.001` / `0.00101` | `0.004000` | `0.004462` |
| `2026-12-21` *(1 day)* | `1,548,718` | `4,706` | `0.002` | **`0.004`** | **`0.004`** | `0.001` / `0.002` | `0.004000` | `0.004000` |

**Narrative:** Even as weekly throughput jumped **`125×`** from `72k` PTBs/week (July) to **`9.04M` PTBs/week** (mid-December), **organic users paid the exact same `0.001 IOTA` (`$0.000023`) median computation fee every single week for 6 straight months!**

---

## 4. CEX Cold-Rotation Detector (`>= 5M IOTA`, `180D`) & Staked-Adjusted Cohorts

### 4.1 Complete 180D Scan Across All 27 Tracked CEX/Cluster Wallets (`3,049 SU`)

Scanned all `27` wallets from `registry/cex_wallets.yaml` v1.2.1 (`6` named + `21` cluster wallets) across `180D` (`2026-06-25` → `2026-12-21`) for every outbound balance leg `<= -5,000,000 IOTA`:
- **Total `>= 5M IOTA` outbound legs:** **`230` TX legs (`2,415,080,561.71 IOTA` gross)** (`146` in trailing `90D`).
- **Purely Internal Hot↔Cold Transfers (`222 / 230` = `96.5%`!):** **`2,265,687,016.59 IOTA` gross** stayed strictly inside the same registered exchange or cluster:
  - `Cluster U4`: `177` TX (`1,612.41M IOTA`) · `Cluster U1`: `7` TX (`229.55M`) · `Cluster U2`: `20` TX (`165.84M`) · `Cluster U3`: `8` TX (`121.43M`) · `KuCoin`: `7` TX (`112.46M`) · `Cluster U5`: `3` TX (`24.00M`).
  - **KuCoin Dec 15 Two-Hop Cold Rotation Proof:** First `8HPvmRmcKCrBDBH2` (`2026-12-15 16:43 UTC`) moved **`20,000,000.00 IOTA`** `KuCoin #1 → KuCoin #2`; five hours later `Enc7wGB3ie7gxomY` (`21:42 UTC`) moved **`20,253,312.16 IOTA`** from `KuCoin #2` → **`KuCoin #4 (Cold, 0xe333663e...)` `+20,000,000.00`** + **`KuCoin #3` `+253,312.15` atomic change output**. Live RPC Dec 22 confirms `KuCoin #4` still holds **`20,000,082.9881 IOTA`** (`6` coins, untouched!).

**ALL `8` Outbound `>= 5M IOTA` Events to Non-Registry Addresses (`149,393,545.26 IOTA` — `100%` Forensically Classified!):**

| Timestamp (UTC) | Digest | Source CEX / Cluster | Recipient (Full 64-Hex) | Amount (`IOTA`) | Classification | Cryptographic On-Chain Proof |
| :--- | :--- | :--- | :--- | ---: | :--- | :--- |
| `2026-12-07 18:00:36` | `5quN1nhT8vpW7eAwhZi4rmCVBBXd2eTXPJAK3wFPKxh1` | `Cluster U4 Rebalance Router` (`0x55a5bffe...`) | `0xb9010ce4f84bf7510cd2af07061643d54d384a9e839f92abf661365381b77900` | `6,323,749.87` | **`staking_or_validator`** | Known **`Kiln Top Delegator`** (`registry/genesis_whales.yaml`); `721` lifetime TXs, `4.91B` turnover; live RPC Dec 22 shows `0` liq / `0` staked following the Dec 18–22 Kiln→Luganodes migration. |
| `2026-12-02 03:44:11` | `ENM2xhecqGPtgm1tdxez22AA86po2QiceUo4mKvXvGBm` | `Cluster U1 Hot` (`0xecca037e...`) | `0x2c906c6d64cd675290d61e8b83e34db35f251a43c90da9d8e4add63a916b9be2` | `9,000,000.00` | **`external_withdrawal`** | Known **`IOTA Foundation Ops`** (`registry/genesis_whales.yaml`); holds `25.10M IOTA` liquid today. |
| `2026-12-02 03:30:11` | `9pcBWXM73zc6veErQEk4w9YA5ALV5oK6SJ7qwLGTgLrF` | `Cluster U1 Hot` (`0xecca037e...`) | `0x2c906c6d64cd675290d61e8b83e34db35f251a43c90da9d8e4add63a916b9be2` | `24,349,795.00` | **`external_withdrawal`** | Known **`IOTA Foundation Ops`** (same as above). |
| `2026-12-01 13:30:37` | `FhQUdTJ3DXrS8bv6czwbnwATQNxXrsdcZXsNnhp3D2MT` | `Cluster U4 Hot` (`0x2ab07ce8...`) | `0x2c906c6d64cd675290d61e8b83e34db35f251a43c90da9d8e4add63a916b9be2` | `6,650,000.00` | **`external_withdrawal`** | Known **`IOTA Foundation Ops`** (same as above). |
| `2026-10-04 14:55:55` | `ERwVFDBo7tFcwvz2rDicVAsPSFhdHKRQziGrMRpcAZk3` | `Cluster U4 Hot` (`0x2ab07ce8...`) | `0x7190561010ebe4dcd4b698d41927d93482c6bdb481af7f7ed4aad768d5500ec2` | `8,070,000.45` | **`staking_or_validator`** *(New whale!)* | Genesis `timelocked_staking` wallet (`2025-05-05`); **18 min after withdrawal** staked `4.07M` (`7XfjKmZP...`) + `4.00M` (`M8XEsPiJ...`) via `iota_system::request_add_stake`. Holds **`9.98M IOTA` staked across 3 validators**! |
| `2026-09-28 04:15:59` | `FNcKP7vwDaHTonhAx3C2Ds2F1ak7hpJXQqFViCu414Sp` | `Cluster U3 Hot` (`0x687bc09c...`) | `0x5dd9e63c3b5314762c4a55f014ed4606d8afcf052635889dbc67052873f540a0` | `25,000,000.00` | **`internal_cold_rotation`** *(Registry candidate!)* | **Direct proof:** Batched U1 (`2.5M` lots) + U3 Hot (`25M`) and swept **`183,519,501.33 IOTA`** on `2026-10-12` (`EouGWLock4UsLt4Ht5S8BfJDDAHG1KpK3yAAmoRoDR4W`) **directly into `Cluster U3 Cold` (`0x3fd7ec7f...`)**! |
| `2026-08-24 15:31:30` | `7WsgxjsoG9gQgH2CMVTTsmE9eSdbfVNPh9TD8c1P5WDM` | `Cluster U1 Cold Staging` (`0x51c55f98...`) | `0xdad128da865ab192a517446372458525453181c7dca69d56f5e163c07c0cb642` | `60,000,000.00` | **`staking_or_validator`** | Known **`Binance Validator Top Delegator`** (`registry/genesis_whales.yaml`); holds **`62.21M IOTA` staked** on `binance` validator pool! |
| `2026-07-31 10:30:12` | `59ZgfNnpRdHZakTxqQCUfsAhSwAZuckRSYXEmkdmnMKe` | `Cluster U1 Rotated Hot` (`0x5b8bc6d0...`) | `0xce788cc2ba98a2d7a028eaf2e62f4c39a914669cce5798a777870b7e83123184` | `9,999,999.94` | **`internal_cold_rotation`** *(Router candidate!)* | `720` TXs / `258.17M IOTA` turnover / `0.06 IOTA` balance: **forwards every deposit in 3–30 seconds straight into `Cluster U4 Hot` (`0x2ab07ce8...`)** (incl. `40.00M` from IF Ops Nov 21, 2025!). |

**Actionable Registry Note (for next pipeline wave — do not edit in this research wave):** Add `0x5dd9e63c...` under `cluster_u3` (`cold_staging`) and investigate `0xce788cc2...` under `cluster_u4` (`deposit_router`, keeping exchange names strictly unguessed!). Note: `0x5dd9e63c...` and `0xce788cc2...` prove two unlabeled wallets act purely as custody plumbing — **never** treat them as retail whale accumulation!

#### Analytical Answer: **"What does a CEX Cold Rotation mean for IOTA?"**

An exchange **cold rotation** is **purely internal custody housekeeping — NOT a bullish supply shock, NOT a bearish sell signal, and NOT whale accumulation.** When an exchange moves e.g. `20.00M IOTA` from its online hot wallet (`KuCoin #2`) to a newly generated offline cold wallet (`KuCoin #4`) — proven atomically when leftover **change returns immediately to another known exchange wallet (`KuCoin #3`)** — **zero `IOTA` left the exchange's balance sheet and zero net sell-side supply changed.**

Why tracking cold rotations matters critically on IOTA Analyzer:
1. **Prevents false "-20M CEX outflow" headlines:** Naive trackers label any transfer into a fresh wallet as "off-exchange whale withdrawal." For example, before adding `KuCoin #4` (`0xe333663e...`), Dec 15 falsely looked like **`-20M IOTA` leaving exchanges** (equal to `50%` of KuCoin's tracked reserve!).
2. **Separates true supply removal from plumbing:** Compare the **`2.27B IOTA`** of internal rotations above against **`74.39M IOTA`** actually withdrawn & staked (`0xdad128da...`, `0x71905610...`, `0xb9010ce4...`) — **only staking withdrawals and genuine external wallet retention actually reduce liquid sell-side supply on orderbooks.**
3. **Maintains coverage accuracy:** Auto-flagging `>= 5M IOTA` sweeps with atomic change-back outputs or rapid forwarding keeps `registry/cex_wallets.yaml` accurate as exchanges periodically rotate keys for security hygiene.

### 4.2 Staked-Adjusted Holder Cohorts Feasibility (`0 SU` Design)

**Live Sentio Schema Probe Result:** Queried `iota.objects`, `iota.staking`, `iota.stakes`, `iota.validators`, `iota.epochs`, `iota.checkpoints`, `iota.coin_balances`, `iota.address_balances`, and `iota.object_snapshots` — **none exist** on Sentio (`code: 81, Database iota does not exist`). Sentio exposes only: `iota.transactions`, `iota.events`, `iota.move_calls`, `iota.balance_changes`, and `iota.object_changes` (confirmed!).

**What we already have (`data/snapshot.json`):**
- **Liquid cohorts (`iota.balance_changes`, `2,820 SU`):** `339,059` funded wallets holding **`2,542,921,778.40 IOTA`** liquid (`50.3%` of `5.06B` total supply; excl. delegated stakes & `0x2::timelock::TimeLock`).
- **Total staked supply (`0 SU` RPC):** **`2,439,182,640.75 IOTA`** (`48.2%` of total supply).
- **Combined reconciliation:** `2.543B` liquid + `2.439B` staked ≈ **`4.982B` (`98.5%` of total supply!)** — the remaining `~75M` sits in unstaked shared Move objects/timelocks!

**Recommended `0 SU` Low-Cost Solution (Do NOT try to RPC-poll `339k` wallets!):**
1. Keep the existing liquid-only Glassnode cohort table labeled transparently (`"Liquid IOTA Only — Excludes 2.44B Staked"`).
2. Add a **`0 SU` Staked-Supply Adjustment Overlay** panel combining:
   - Total Staked `IOTA` (`2.439B`, `48.2%` of total supply)
   - Tracked `genesis_whales` live `staked + timelocked` (`298.3M` staked + `239.4M` timelocked across the 11 registry addresses — already fetched in `0 SU`!)
   - Optionally batch `iotax_getStakes` only for the **top `~100` wallets** (`>= 1M IOTA` liquid, `92 + 16 = 108` addresses) — `<2 s` RPC, `0 SU`, showing how much of the Mega-Whale/Whale tiers *actually* stake versus sit liquid!

*(Note: Reconstructing full historical staked balances via `iota.events` `StakingRequestEvent` / `UnstakingRequestEvent` is fragile because rewards compound automatically per epoch without emitting events, so RPC `iotax_getStakes` is the only exact source.)*

---

## 5. Deep On-Chain & Public Web Forensics: `Baldur`, `Seedlot`, `GreenQubyte`

### 5.1 `Baldur` (`0x96a8c7ac...`) — **Verified as `Idunn Staking`'s Second Live LST!**

*Cross-verified independently via live JSON-RPC (`0 SU`), Sentio SQL (`1,023 SU`), and direct fetch of `https://idunnstaking.com/` JS bundle (`assets/index-BxAB7e0D.js`, 1.88 MB, German § 5 DDG notice).*

- **Identity (PROVEN):** `Baldur` is **Idunn Staking's second live liquid staking token (`BALDUR`, 9 decimals)** — operated by **Rico Hertwig** (`idunnstaking.com`). The exact same deployer wallet (`0xc9dda98d...`, funded `10.00 IOTA` on `2026-11-28 21:34 UTC` by `0x77bcac3a...`, which is also `fee_recipient`!) published **`Idunn`** (`0xbaa2f96c...`) on `2026-11-29` and **`Baldur`** (`0x96a8c7ac...`) on `2026-12-20`.
- **Verified Full 64-Hex Mainnet IDs:**
  - **Core Package (`baldur`, `valuation`):** `0x96a8c7acc7e6d0c0273989df62ae45de67a26171edac92b76a2dd761202c470d` (published `2026-12-20 16:36:09 UTC`, TX `79L5jWYquT1XXneJBiYZo7aRmw74Ko2nMJA6Jj5dtm3C`)
  - **Rules Package (`rules`, `upgrade_lock`, `yields`):** `0xeb2d6ca9d408aaa908227d21af0ebcfd6aea40540734b174f7fb8404b31e7177` (published `2026-12-20 17:17:52 UTC`, TX `5gcPqRJYgxFEbjDGBdrYYZuGQ4sfREgAoH9yFpcvXEou`)
  - **Live Pool Object (`baldur::Pool`):** `0xde93e723fc6792b76b1d645860b06147bfa7a08df6fa9ce477313099a30e70a2` (`create_pool` `2026-12-20 17:02:55 UTC`)
  - **Manager Object (`rules::Manager`):** `0xbac6271aff324074cfc36c8adbc06a413acaed2f3c10bf03afa0a44bdd343d05`
  - **UpgradeLock (`upgrade_lock::UpgradeLock`):** `0xd7dad2c49f2a9b33912c1ec67cbcb90e38e36845efe07e17447f005f9f1e2c2c` (`admin = 0xc9dda98d...`, `emergency = 0x4174077e...`)
  - **`CoinMetadata<BALDUR>`:** `0x18cd3adc24ca87f90bf8ad966f44fa4bfd53b0deccb66d47573f7e60c56e9833`
  - **Deployer:** `0xc9dda98ddb9968a35846824fb2ea16b565348029077d22516b09ab1bcf2139fa` (`9.4651 IOTA` bal)
  - **Fee Recipient / Initial Funder:** `0x77bcac3a9a19fd821b5c2ddbf3fb0425f2d60cf4536b05ec4c4520d888e71c24` (`0.7204 IOTA` bal)
  - **Sibling `Idunn` Core Package (same deployer):** `0xbaa2f96c94...` (published `2026-11-29`, TX `6pvJKQirwJQwhXVu7V7VQrh5TGRZCCXqn91h67nvRvav`; rules v1 `0x59cd7bb468...`, v2 `0xd866a69c7c...`)
- **Move Architecture & Design (2 Core Modules):**
  - `baldur`: Structs `Pool`, `Slot` (holds `vector<StakedIota>`), `ActRate`, `Setup`, `ManagerCap`, `BALDUR`, events `Deposited`, `Withdrawn`, `Exited`, `PartialUnstaked`, `RateUpdated`, `ValidatorChanged`, `FeeRecipientChanged`, `IconUrlChanged`, `VersionChanged`. Entry/public APIs include `create_pool`, `deposit`, `withdraw`, `stake`, `unstake_partial`, `exit_slot`, `refresh`, `add_member`, `remove_member`, `rate`, `app_fee_shares`. Includes an explicit **emergency exit (`Notausgang`)** directly on the core package so holders can exit slots even without the rules router!
  - `valuation`: Friend-only helpers `no_rate`, `rate_of`, `value_at`.
- **Live On-Chain State (`2026-12-22`, Epoch `596`):** **`total_iota = 523,584.00 IOTA` (`$12,293.75`)** · **`BALDUR` supply = `523,584.00`** (`1.000000` initial rate; `1.0 BALDUR` locked seed share; `buffer = 0.0`) · **`20` active validator slots** · **`34` `ValidatorEntry` rules across `7` groups** (`group_shares_bps = [2000, 1500, 2500, 1000, 1000, 1500, 500]` = `100%`) · **`22` Move calls** (`Dec 20–22`).
- **What Is NOT Publicly Disclosed / Unproven:** Full source audit status, exact commission/protocol fee percentage (check `rules::yields` / UI disclosure — not assumed here), and who provided the `523.58k IOTA` initial deposits beyond their transaction digests (`A7CMtnC9...`–`aWm5U3q4...`). Note also `idunnstaking.com` sets `<meta name="robots" content="noindex, nofollow">` (intentionally quiet launch).

### 5.2 `Seedlot` (`0x6fa1ad63...`) — Direct-Trade Coffee Provenance & `@iota/hierarchies`

- **Public Identity (`https://seedlot.io/` & `https://laketoba.seedlot.io/`):** Specialty green-coffee direct-trade & agroforestry provenance platform operating in Indonesia (North Sumatra / Lake Toba highlands, Bali Kintamani, South Sulawesi). The **Lake Toba Collective** hub covers **`50,000+` coffee trees**, **`~320 ha` managed land**, **`200+` smallholder farmer families**, **`1,200m+` altitude**, growing Typica, Sigarar Utang, and Lini S varietals (established 2024 partnership; notes stepping in after USAID withdrawal).
- **Verified Cryptographic Domain Linkage (`https://laketoba.seedlot.io/.well-known/did-configuration.json`):** Explicitly uses **`@iota/hierarchies` (`0x0f75165f...`)** rather than DIF JWT credentials!
  - Federation ID: `0x6a89d2121d7b00229417ad454a64fba9c155dc18ecde8332cc0edc6513c957bc` (claim: `domain.owned = laketoba.seedlot.io`)
  - Subject (Collective): `0x607de523bcedf72fa79206a4d072c85f84f504407644b3594a8843cc6cf4a57b` (`did:iota:laketoba.seedlot.io`)
  - Accreditation TX: `HxFoFAmQWESRh78wGUYqPZpATxbksZ4vNaFMeBRMg246` · Property TX: `73bFCpArdCfmM5PgNHQb6TQeTAsGhCGkizBGHKbjGCqP`
- **Verified Addresses:** Core Package `0x6fa1ad63484171db9383511b3ab440e5c2bdd53eff792c1d2806a5345d1b5c79` (published `2026-04-20 03:11:06 UTC`) · Deployer / Root Authority `0x52f3cf3925ac74c8da644016953f0a40dfa92150f5e50f62232dc51d93256746` · Gas Sponsor `0xf67025a4979d8be4cf201a692b894849d85c92bbdb5159ad9bfccf0a8369723c` (live balance **`24.7569 IOTA`**; funded `+29.94 IOTA` on `2026-04-19 15:58 UTC` via `Cluster U1 Rotated Hot` `0x5b8bc6d0...` — `30.00 − 0.06` withdrawal fee!).
- **All `14` Move Modules (Inspected via Live RPC):**
  `access` (RBAC checks: farmer/farming-head/q-grader/oracle/kyc) · `admin` (`SeedlotTreasury`, `royalty_rate_bps = 250` = `2.5%`, pause/recovery) · `audit` (`LotAuditTrail`, append-only hashes) · `certifications` (`CuppingScore`, Fairtrade/Organic/Rainforest/UTZ) · `collective` (`CollectiveRegistry`, farming heads, domain linkage) · `events` (48 lifecycle event structs) · `identity` (`TrustAnchorRegistry`, `CredentialRegistry`, `FederationInfo`) · `lot` (KML boundary hash, IPFS link, MASL altitude, farmer DID; Display URL `https://lots.seedlot.io/onchain/{id}`) · `lot_display` · `produce_token` (`BagRegistry`, `HarvestRegistry`, `LifecycleRegistry`, harvest→processed→roasted→sold stages) · `registry` (`SeedlotRegistry`, varietal & pool allocation) · `stake` (tree-based `Stake` NFTs: individual/pooled/passive, split/merge) · `types` (`GeoLocation`, `HarvestBatch`, `InvestmentTranche`) · `usdc` (`USDCTreasury` placeholder token).
- **Live On-Chain Counts (`2026-12-22`, `0 SU` RPC + `418 SU` Sentio):**
  - **Active onboarding burst (`2026-04-19` → `2026-04-22`):** `394` total TXs from sponsor `0xf67025a4...` (`389` succeeded: **`371` gas-sponsored** across 3 senders [`0x13854ba3...`, `0x52f3cf39...`, `0x8257903a...`] + `23` self-paid `pay` coin splits; `0.4440 IOTA` comp gas).
  - **Populated:** **`147`** `LotCreated` (`146` registered in `SeedlotRegistry` after `146` varietals / `Arabica` / `~310` trees/lot / `1,153m` MASL / KML hashes), **`1`** Collective (`Lake Toba Collective`), **`1`** Pool (`Lake Toba Arabica`, `30%` buffer), **`1`** Trust Anchor, **`8`** Credentials (`FarmingHeadCredential`, etc.), **`6`** Farming Heads, **`293`** `AuditRecordAppended`.
  - **Dormant / Not Yet Activated (`0`):** `BagRegistry = 0`, `HarvestRegistry = 0`, `LifecycleRegistry = 0`, `SustainabilityCertRegistry = 0`, `USDCTreasury.total_minted = 0`, `SeedlotTreasury.balance = 0`. *(Honest takeaway: Genesis farm-mapping & trust-hierarchy setup is live and genuine; commercial bag-sales/USDC settlement flows have not run on mainnet yet!)*

### 5.3 `GreenQubyte` (`0x5a335b7d...`) — Scientific Research Data Provenance

- **Public Identity (`https://greenqubyte.com/` & `https://greenqubyte.com/.well-known/did.json`):** Non-custodial cryptographic "proof of discovery" registry for research labs, universities, and IP teams. Raw files (lab notebooks, genomic sequences, AI weights) are **hashed strictly client-side in the browser (SHA-256 via Web Crypto API)** so raw data never leaves the lab.
  - Live W3C DID: **`did:web:greenqubyte.com`** (`Multikey` Ed25519 `z6MkvDg8iXW3U2oRT98zAZC5PjwUjpg8z3dUMfpkdz1RTPFK`, endpoint `https://api.greenqubyte.com`).
  - *Honest web nuance:* The homepage prominently highlights RFC 3161 (eIDAS) + Bitcoin OpenTimestamps anchoring, and explicitly states *"Stages 1–5 run in production at api.greenqubyte.com (FastAPI, SQLite, Ed25519 PKI, Merkle batching, IOTA mainnet)."*
- **Verified Mainnet Wallet & Funding:**
  - Sender / Gas Owner (100% self-paid, `0%` gasless): `0x5a335b7d9e4a868b747ec18c78113f049435ece8062cad79dc4f9400e0c5510d`
  - Funded: **`+239.94 IOTA`** (`240.00 − 0.06` withdrawal fee) on **`2026-10-09 21:00:12 UTC`** (`7D9V8bvcmnusEyqD7gk1kAiVX7AQADkMFgrcvcN93KLF`) from `0x5b8bc6d0...` (`Cluster U1 Rotated Hot` exchange withdrawal rail).
  - Live Balance (`2026-12-22`): **`239.892872 IOTA`** (`1` coin; reconciles to `239.94 − 0.047124 = 239.892876` within `0.000004 IOTA`!).
- **Exact On-Chain Notarization Payload (Inspected TX `9NpjNrLzxQjCdyq7VG7rfnpoU6PTpTKN3KqYREuPzFpE`, `2026-12-17`):**
  Calls shared **`IOTA Notarization` (`0x909ce9dc...`)** in a 3-command PTB:
  1. `notarization::new_state_from_bytes(root_bytes[32], "sha256:greenqubyte:epoch:fc082f47")`
  2. `timelock::unlock_at(4294967295, Clock)` *(max `u32` ≈ year 2106 = permanently locked!)*
  3. `locked_notarization::create<vector<u8>>(state, "greenqubyte notarization (greenqubyte:epoch:fc082f47)", [], delete_lock, Clock)`
  - Creates immutable `Notarization<vector<u8>>` object (`0xe418566e...` in sample), `transfer_lock = UntilDestroyed`, `update_lock = UntilDestroyed`.
- **Activity Profile (`2026-10-09` → `2026-12-17`):** **`14` TXs total** (`1` failed initial launch test + **`13` succeeded** across 4 epoch bursts: `8` ok on Oct 9, `2` Nov 22, `2` Dec 5, `1` Dec 17). Total cost: **`0.014000 IOTA` comp / `0.047124 IOTA` net gas (`$0.0011` total!)** — `~0.003576 IOTA` (`$0.000084`) per permanently locked Merkle epoch anchor!
- **What Is NOT Publicly Disclosed:** Exact legal operator/company jurisdiction, number of customer research labs, or total documents batched per Merkle epoch (only epoch roots hit IOTA Mainnet, by privacy design).

---

## 6. Copy-Paste-Ready ClickHouse SQL Queries & RPC Calls

All queries verified verbatim on `POST https://app.sentio.xyz/api/v1/analytics/idxiota/iota_dashboard/sql/execute` using `iota.*`.

### 6.1 `.iota` Primary Revenue & Secondary Check (`2,117 SU` total + `0 SU` RPC)

- **Free RPC (`0 SU`):** `iota_multiGetObjects` on `PricingConfig` (`0xcd158654...`), `RenewalConfig` (`0xdacb7dc6...`), `BalanceKey<IOTA>` (`0xca2376dd...`); paginate `iotax_getDynamicFields` on `0xa773cef7d762871354f6ae19ad174dfb1153d2d247c4886ada0b5330b9543b57` (`pageSize=50`), batch `iota_multiGetObjects(..., {"showContent": true})`.

```sql
-- W4-E2: Exact direct & renewal revenue (208 SU, 95 ms)
SELECT
    JSONExtractBool(fields, 'is_renewal') AS is_renewal,
    formatDateTime(toStartOfMonth(timestamp), '%Y-%m') AS month_utc,
    count() AS events,
    sum(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'years'), '"'))) AS total_years,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'base_amount'), '"')))) / 1e9, 4) AS base_iota,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'currency_amount'), '"')))) / 1e9, 4) AS paid_iota
FROM iota.events
WHERE package_id = '0x53d3d37f00949a1baad95fa4fca0b3d0d70ff6121be316f9e46d37c2d29c71eb'
  AND type LIKE '%::payment::TransactionEvent'
  AND toDate(timestamp) < toDate(now())
GROUP BY is_renewal, month_utc
ORDER BY month_utc ASC, is_renewal ASC;

-- W4-E3: Genesis auction revenue (281 SU, 116 ms)
SELECT
    formatDateTime(toStartOfMonth(timestamp), '%Y-%m') AS month_utc,
    count() AS auctions_finalized,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'winning_bid'), '"')))) / 1e9, 4) AS total_winning_iota,
    round(quantile(0.50)(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'winning_bid'), '"')))) / 1e9, 2) AS median_bid_iota,
    round(max(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'winning_bid'), '"')))) / 1e9, 2) AS max_bid_iota
FROM iota.events
WHERE package_id = '0x7f58de1c1a2664390d410382c8958098374baa0c6a937e2faac21ea783fe6824'
  AND type LIKE '%::auction::AuctionFinalizedEvent'
  AND toDate(timestamp) < toDate(now())
GROUP BY month_utc
ORDER BY month_utc ASC;

-- W4-E4: Cross-package NameRecordAdded reconciliation (810 SU, 586 ms)
SELECT package_id, module, type, count() AS cnt,
       toString(min(timestamp)) AS first_ts, toString(max(timestamp)) AS last_ts
FROM iota.events
WHERE toDate(timestamp) < toDate(now())
  AND (type LIKE '%NameRecordAddedEvent%' OR type LIKE '%iota_names%' OR type LIKE '%subnames%')
GROUP BY package_id, module, type
ORDER BY cnt DESC
LIMIT 30;

-- W4-E5a: TradePort .iota bidding check (209 SU, 103 ms)
SELECT toString(timestamp) AS ts_utc, digest, type, fields
FROM iota.events
WHERE package_id = '0xe6c41569ca8bed156b9e90c34eab3f2575c92755cafd0ce0fbfa475ad9ba29ed'
  AND (type LIKE '%NameRegistration%' OR fields LIKE '%NameRegistration%' OR fields LIKE '%0x6d2c743607ef275bd6934fe5c2a7e5179cca6fbd2049cfa79de2310b74f3cf83%')
  AND toDate(timestamp) < toDate(now())
ORDER BY timestamp ASC;

-- W4-E5b: Global Kiosk sales scan (609 SU, 580 ms)
SELECT package_id, module, type, count() AS cnt,
       toString(min(timestamp)) AS first_ts, toString(max(timestamp)) AS last_ts
FROM iota.events
WHERE toDate(timestamp) < toDate(now())
  AND (type LIKE '%::kiosk::ItemPurchased%' OR type LIKE '%::kiosk::ItemListed%' OR type LIKE '%::kiosk::ItemDelisted%')
GROUP BY package_id, module, type
ORDER BY cnt DESC
LIMIT 30;
```

### 6.2 Top 15 Gasless Sponsors (`24,437 SU`, Combined HFT + Organic)

```sql
-- W4-E6: Top 20 Gas-Station Sponsors (ALL / 90D / 30D, 24,437 SU, 24.3 s)
-- Tip: Inject dynamic <HFT_PKGS> from registry/entities.yaml to add is_organic splits
-- in the same pass and skip running a second 21,318 SU query!
SELECT
    gas_owner,
    count() AS tx_all,
    countIf(toDate(timestamp) >= toDate(now()) - INTERVAL 90 DAY) AS tx_90d,
    countIf(toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY) AS tx_30d,
    uniqExact(sender) AS unique_users_all,
    uniqExactIf(sender, toDate(timestamp) >= toDate(now()) - INTERVAL 90 DAY) AS unique_users_90d,
    uniqExactIf(sender, toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY) AS unique_users_30d,
    round(sum(toFloat64(gas_used_computation_cost)) / 1e9, 4) AS comp_gas_iota_all,
    round(sumIf(toFloat64(gas_used_computation_cost), toDate(timestamp) >= toDate(now()) - INTERVAL 90 DAY) / 1e9, 4) AS comp_gas_iota_90d,
    round(sumIf(toFloat64(gas_used_computation_cost), toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY) / 1e9, 4) AS comp_gas_iota_30d,
    round(sum(toFloat64(toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate))) / 1e9, 4) AS net_gas_iota_all,
    round(sumIf(toFloat64(toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)), toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY) / 1e9, 4) AS net_gas_iota_30d,
    topK(2)(move_calls.package[1]) AS top_pkgs,
    toString(min(timestamp)) AS first_ts,
    toString(max(timestamp)) AS last_ts
FROM iota.transactions
WHERE is_system_tx = 0
  AND sender != gas_owner
  AND toDate(timestamp) >= toDate('2025-05-05')
  AND toDate(timestamp) < toDate(now())
GROUP BY gas_owner
ORDER BY tx_all DESC
LIMIT 20;
```

### 6.3 90D & 180D Gas Fee Percentiles (`7,045 + 6,853 = 13,898 SU`)

```sql
-- W4-E7a: Window summary 30d / 90d / 180d (7,045 SU, 7.0 s)
-- Inject full dynamic <HFT_PKGS> (35 packages) from registry/entities.yaml
SELECT
    w AS window_name,
    count() AS ptb_tx,
    countIf(is_organic) AS organic_tx,
    round(quantile(0.50)(comp_iota), 6) AS all_comp_p50,
    round(quantile(0.75)(comp_iota), 6) AS all_comp_p75,
    round(quantile(0.95)(comp_iota), 6) AS all_comp_p95,
    round(quantile(0.99)(comp_iota), 6) AS all_comp_p99,
    round(quantile(0.50)(net_iota), 6) AS all_net_p50,
    round(quantile(0.75)(net_iota), 6) AS all_net_p75,
    round(quantile(0.95)(net_iota), 6) AS all_net_p95,
    round(quantile(0.99)(net_iota), 6) AS all_net_p99,
    round(quantileIf(0.50)(comp_iota, is_organic), 6) AS org_comp_p50,
    round(quantileIf(0.75)(comp_iota, is_organic), 6) AS org_comp_p75,
    round(quantileIf(0.95)(comp_iota, is_organic), 6) AS org_comp_p95,
    round(quantileIf(0.99)(comp_iota, is_organic), 6) AS org_comp_p99,
    round(quantileIf(0.50)(net_iota, is_organic), 6) AS org_net_p50,
    round(quantileIf(0.75)(net_iota, is_organic), 6) AS org_net_p75,
    round(quantileIf(0.95)(net_iota, is_organic), 6) AS org_net_p95,
    round(quantileIf(0.99)(net_iota, is_organic), 6) AS org_net_p99
FROM (
    SELECT
        gas_used_computation_cost / 1e9 AS comp_iota,
        (toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9 AS net_iota,
        NOT hasAny(move_calls.package, [<HFT_PKGS>]) AS is_organic,
        arrayJoin(arrayFilter(x -> x != '', [
            if(toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY, '30d', ''),
            if(toDate(timestamp) >= toDate(now()) - INTERVAL 90 DAY, '90d', ''),
            '180d'
        ])) AS w
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate(now()) - INTERVAL 180 DAY
      AND toDate(timestamp) < toDate(now())
)
GROUP BY w
ORDER BY ptb_tx ASC;

-- W4-E7b: 27-week 180D chart series (6,853 SU, 6.7 s)
SELECT
    toString(toStartOfWeek(toDate(timestamp), 1)) AS week_start_utc,
    count() AS ptb_tx,
    countIf(NOT hasAny(move_calls.package, [<HFT_PKGS>])) AS organic_tx,
    round(quantile(0.50)(gas_used_computation_cost / 1e9), 6) AS all_comp_p50,
    round(quantile(0.75)(gas_used_computation_cost / 1e9), 6) AS all_comp_p75,
    round(quantile(0.95)(gas_used_computation_cost / 1e9), 6) AS all_comp_p95,
    round(quantile(0.99)(gas_used_computation_cost / 1e9), 6) AS all_comp_p99,
    round(quantileIf(0.50)(gas_used_computation_cost / 1e9, NOT hasAny(move_calls.package, [<HFT_PKGS>])), 6) AS org_comp_p50,
    round(quantileIf(0.75)(gas_used_computation_cost / 1e9, NOT hasAny(move_calls.package, [<HFT_PKGS>])), 6) AS org_comp_p75,
    round(quantileIf(0.95)(gas_used_computation_cost / 1e9, NOT hasAny(move_calls.package, [<HFT_PKGS>])), 6) AS org_comp_p95,
    round(quantileIf(0.99)(gas_used_computation_cost / 1e9, NOT hasAny(move_calls.package, [<HFT_PKGS>])), 6) AS org_comp_p99,
    round(quantile(0.95)((toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9), 6) AS all_net_p95,
    round(quantile(0.99)((toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9), 6) AS all_net_p99
FROM iota.transactions
WHERE is_system_tx = 0
  AND toDate(timestamp) >= toDate(now()) - INTERVAL 180 DAY
  AND toDate(timestamp) < toDate(now())
GROUP BY week_start_utc
ORDER BY week_start_utc ASC;
```

### 6.4 CEX Cold-Rotation Detector (`3,049 SU`, `180D`, 27 Wallets)

```sql
-- W4-E8a: All outbound legs >= 5M IOTA (1,217 SU, 1.2 s)
-- Inject all 27 wallets dynamically from registry/cex_wallets.yaml
SELECT
    digest,
    toString(min(timestamp)) AS ts_utc,
    owner_address AS from_cex,
    round(sum(toFloat64(coalesce(amount_number, toInt256OrZero(amount)))) / 1e9, 4) AS delta_iota
FROM iota.balance_changes
WHERE coin_type = '0x2::iota::IOTA'
  AND owner_address IN (<ALL_27_CEX_WALLETS>)
  AND toDate(timestamp) >= toDate(now()) - INTERVAL 180 DAY
  AND toDate(timestamp) < toDate(now())
GROUP BY digest, from_cex
HAVING delta_iota <= -5000000
ORDER BY ts_utc DESC;

-- W4-E8b: Counterparties & atomic change-back outputs (1,422 SU, 1.2 s)
SELECT
    digest,
    owner_address,
    round(sum(toFloat64(coalesce(amount_number, toInt256OrZero(amount)))) / 1e9, 4) AS delta_iota
FROM iota.balance_changes
WHERE coin_type = '0x2::iota::IOTA'
  AND digest IN (<DIGESTS_FROM_E8A>)
GROUP BY digest, owner_address
HAVING abs(delta_iota) >= 100
ORDER BY digest, delta_iota ASC;

-- W4-E8c: Profile external >= 5M recipients (410 SU, 0.4 s)
SELECT
    owner_address,
    uniqExact(digest) AS tx_count,
    toString(min(timestamp)) AS first_seen_utc,
    toString(max(timestamp)) AS last_seen_utc,
    round(sum(toFloat64(coalesce(amount_number, toInt256OrZero(amount)))) / 1e9, 2) AS net_liquid_iota,
    round(sumIf(toFloat64(coalesce(amount_number, toInt256OrZero(amount))), amount_number > 0) / 1e9, 2) AS total_in_iota,
    round(sumIf(toFloat64(coalesce(amount_number, toInt256OrZero(amount))), amount_number < 0) / 1e9, 2) AS total_out_iota
FROM iota.balance_changes
WHERE coin_type = '0x2::iota::IOTA'
  AND owner_address IN (<EXTERNAL_TARGET_WALLETS>)
  AND toDate(timestamp) < toDate(now())
GROUP BY owner_address;
```

### 6.5 Lean Telemetry Queries for `Baldur`, `Seedlot`, `GreenQubyte` (`1,656 SU` Total!)

```sql
-- W4-E10: Baldur (Idunn Staking) calls + events (609 + 414 = 1,023 SU)
SELECT package, digest, toString(timestamp) AS ts, module, function
FROM iota.move_calls
WHERE package IN (
    '0x96a8c7acc7e6d0c0273989df62ae45de67a26171edac92b76a2dd761202c470d',
    '0xeb2d6ca9d408aaa908227d21af0ebcfd6aea40540734b174f7fb8404b31e7177'
)
ORDER BY timestamp ASC LIMIT 200;

-- W4-E11: Seedlot calls + events (210 + 208 = 418 SU; never scan iota.transactions!)
SELECT module, function, count() AS calls, uniqExact(digest) AS txs,
       toString(min(timestamp)) AS first_ts, toString(max(timestamp)) AS last_ts
FROM iota.move_calls
WHERE package = '0x6fa1ad63484171db9383511b3ab440e5c2bdd53eff792c1d2806a5345d1b5c79'
GROUP BY module, function ORDER BY txs DESC;

-- W4-E12: GreenQubyte self-paid activity via balance_changes (215 SU vs 10,879 SU!)
SELECT toString(timestamp) AS ts, digest,
       round(toFloat64(coalesce(amount_number, toInt256OrZero(amount))) / 1e9, 6) AS amount_iota
FROM iota.balance_changes
WHERE owner_address = '0x5a335b7d9e4a868b747ec18c78113f049435ece8062cad79dc4f9400e0c5510d'
  AND coin_type = '0x2::iota::IOTA'
ORDER BY timestamp ASC LIMIT 100;
```

---

## 7. Recommended JSON Snapshot Schema (`data/snapshot.json` Wave 4)

```json
{
  "ecosystem_directory": {
    "iota_names_stats": {
      "total_live_records": 3111,
      "top_level_count": 2938,
      "subname_count": 173,
      "with_target_address": 818,
      "reverse_lookup_count": 222,
      "with_user_data": 65,
      "treasury_balance_iota": 59650.0,
      "pricing_iota_per_year": { "3": 1500, "4": 250, "5_to_63": 50 },
      "length_breakdown_top_level": { "3": 91, "4": 267, "5": 510, "6_10": 1432, "11_plus": 638 },
      "expiration_by_quarter": { "2026-Q3": 1, "2027-Q1": 2694, "2027-Q2": 66 },
      "primary_revenue": {
        "auctions_count": 2497, "auctions_iota": 373492.85,
        "direct_reg_count": 298, "direct_reg_iota": 41550.0,
        "renewals_count": 193, "renewals_iota": 67850.0,
        "total_primary_iota": 482892.85, "total_primary_usd": 11338.32,
        "top_sales": [{ "name": "iot.iota", "venue": "genesis_auction", "price_iota": 13630.0 }]
      },
      "secondary_market": {
        "kiosk_sales_count": 0, "tradeport_bids_created": 19,
        "tradeport_bids_cancelled": 19, "tradeport_bids_matched": 0,
        "secondary_volume_iota": 0.0, "note": "Marketplace events only; excludes P2P transfers."
      }
    }
  },
  "gas_sponsorship": {
    "top_sponsors_all": [{ "gas_owner": "0x...", "entity_id": "real-markets-primary", "tx_all": 31693933, "tx_90d": 31693933, "tx_30d": 19529025, "unique_users_all": 1, "comp_gas_iota_all": 61120.35, "net_gas_iota_all": 61529.65, "is_active_30d": true }]
  },
  "network_adoption": {
    "gas_percentiles": {
      "windows": { "30d": {}, "90d": {}, "180d": {} },
      "weekly_180d": [{ "week_start_utc": "2026-06-29", "ptb_tx": 128911, "organic_tx": 128791, "all_comp_p50": 0.001, "all_comp_p75": 0.001, "all_comp_p95": 0.00101, "all_comp_p99": 0.002, "org_net_p95": 0.002391 }]
    }
  },
  "exchange_custody": {
    "cold_rotation_detector": {
      "window_days": 180, "threshold_iota": 5000000, "wallets_scanned": 27,
      "total_legs": 230, "internal_legs": 222, "external_flagged_legs": 8,
      "events": [{ "ts_utc": "...", "digest": "...", "from_wallet": "...", "to_wallet": "...", "amount_iota": 0.0, "classification": "internal_cold_rotation | external_withdrawal | staking_or_validator", "proof_summary": "..." }]
    }
  },
  "defi_and_bridges": {
    "direct_rpc_protocols": {
      "idunn_baldur": {
        "core_package_id": "0x96a8c7acc7e6d0c0273989df62ae45de67a26171edac92b76a2dd761202c470d",
        "rules_package_id": "0xeb2d6ca9d408aaa908227d21af0ebcfd6aea40540734b174f7fb8404b31e7177",
        "pool_id": "0xde93e723fc6792b76b1d645860b06147bfa7a08df6fa9ce477313099a30e70a2",
        "total_staked_iota": 523584.0, "token_supply": 523584.0, "validator_slots": 20, "last_refresh_epoch": 596
      }
    }
  }
}
```

---

## 8. Verification Checklist

- **Strict file ownership:** Created **only** `docs/wave4-ecosystem-network-forensics.md`; zero edits to `registry/`, `pipeline/`, `web/`, `data/`, `.github/`, or `tests/`.
- **Secrets check:** Zero API keys, tokens, or `.env` values printed, logged, or included.
- **Unit invariant:** Strictly `IOTA` everywhere (zero scaled prefixes and zero legacy pre-Rebased tickers).
- **Complete UTC cutoff:** All Sentio daily/window series enforce `toDate(timestamp) < toDate(now())` (`2026-12-21`).
- **Live reconciliation:** `IOTA Names` (`3,111 == 3,111`, treasury `59,650.00 == 59,650.00`), `Gasless` (`81,777,826 == 81,777,826` and `67,530,969 == 67,530,969` exact match to `data/snapshot.json`), `GreenQubyte` (`239.94 − 0.047124 = 239.892876` vs RPC `239.892872`), `CEX 180D >= 5M` (`230` legs: `222` internal + `8` external, `100%` classified).
- **Honest labeling:** Zero exchange-name guessing; `Baldur` attributed strictly via live `idunnstaking.com` JS bundle + Mainnet object match; `Seedlot` post-harvest zero counts and `GreenQubyte` undisclosed company metadata noted plainly; `0` secondary `.iota` marketplace sales reported without hype.
