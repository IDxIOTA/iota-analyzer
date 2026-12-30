# Deep Forensic Research Dossier 17: TokenLabs Complete Mainnet On-Chain Forensics (Swaps, Liquidity Pools, Staking/Farms, Memecoin Launchpad, `$TLN` Burn Engine & Pre-Launch Marketplace)

- **Author:** `tokenlabs-onchain-hunter` (Dedicated TokenLabs Mainnet Forensics Hunter)
- **As-Of Timestamp:** `2026-12-30 00:05 UTC` (Complete UTC day cutoff for time-series & 30D windows: `2026-11-30` → `2026-12-29 UTC`)
- **Live Geo-Block-Free Spot Prices (`[TIER 2 — PUBLIC API / INDEXER]` + `[TIER 1 — PROVEN ON-CHAIN]`):**
  - **`IOTA`:** `$0.023020` (live OKX `IOTA-USDT` spot; full 700-day OKX daily `1Dutc` candles `2025-01-30..2026-12-30` used for all historical USD volume conversions — zero Binance HTTP 451 corruption)
  - **`vIOTA` (TokenLabs LST):** `1.096284 IOTA` = **`$0.025236`** (live on-chain `NativePool` `0xb435fa61...` intrinsic rate)
  - **`stIOTA` (Swirl LST):** `1.197527 IOTA` = **`$0.027567`** (live on-chain ratio)
  - **`$TLN` (TokenLabs Token):** `0.114925 IOTA` = **`$0.002646`** (`9.5391 TLN / vIOTA` via live Pools Finance `vIOTA/TLN` AMM reserves `0x90c25188...`)
  - **`SLM` (Graduated FORGE Memecoin):** `0.0000113803 IOTA` = **`$0.0000002620`** (`$261.98` fully diluted valuation via live FORGE AMM `SLM/IOTA` reserves `0xa3a01599...`)
- **Data Channels Exhausted:** Live read-only **IOTA Mainnet JSON-RPC** (`https://api.mainnet.iota.cafe`), **IOTA Mainnet GraphQL** (`https://graphql.mainnet.iota.cafe`), **read-only Sentio ClickHouse SQL** (`idxiota/iota_dashboard`, ~`127,000` Sentio Units total spent across exhaustive discovery & event census — `0.06%` of the `200M SU/mo` free tier), OKX historical daily candles, and cross-verification against `@tokenlabs-osint-defi` (`#130`, `18-tokenlabs-defi-design.md`).
- **Hard Invariants:** Native token quantities are normalized strictly to whole **`IOTA`** (`1 IOTA = 1,000,000,000` raw base units); zero secrets or `.env` values are printed or embedded; zero double-counting between `vIOTA` liquid staking, Pools Finance LP pools, and TokenLabs' own contracts.

### Provenance Tag Legend
- **`[TIER 1 — PROVEN ON-CHAIN]`** — Cryptographically verified directly from live IOTA Mainnet Move objects, Move Application Binary Interfaces (ABIs — the machine-readable list of functions and data structures inside a smart contract), dynamic fields, publish transactions, or indexed `iota.*` Sentio tables.
- **`[TIER 2 — PUBLIC API / INDEXER]`** — Verified via public off-chain APIs (OKX spot/historical candles, DefiLlama, GeckoTerminal/DexScreener coverage checks, or public `tokenlabs.network` frontend configuration cross-checked with `@tokenlabs-osint-defi`).
- **`[NOT FOUND ON MAINNET]`** — Exhaustively searched across all 4 TokenLabs deployers, funding-linked wallets, validator operator wallet, and global IOTA Mainnet published Move modules with **zero** matching Mainnet deployment found (prevents inventing features that do not exist on-chain).

---

## 1. Executive Summary — Why TokenLabs Was Severely Under-Represented

Prior to this audit, external trackers and our own `#defi` tab captured only a narrow slice of TokenLabs:
- **DefiLlama** (`projects/tokenlabs/index.js`) indexes **only** the `vIOTA` liquid staking `NativePool` (`$280.7k`), omitting `100%` of TokenLabs' **FORGE AMM** (`vIOTA/USDT0` & `SLM/IOTA`), **FORGE Memecoin Launchpad** (`86` bonding-curve tokens), **TLN Farming Hub** (`8` active staking/LP farms), **`$TLN` Burn Gateway** (`simple_payment`), and **FORGE Airdrop** tool.
- **Our own `registry/entities.yaml` (`v1.6.0`)** tracked only **`8` packages across `2` deployers**, missing **`10` verified TokenLabs Mainnet packages and `2` additional deployers** (including `simple_payment`, `forge_airdrop`, `tln_farming_hub v2`, `forge_amm v2`, and the 6-version pre-launch NFT Marketplace) — and our earlier `01-human-activity-and-dau.md` attributed only `73` 30-day users (`vIOTA` alone) instead of TokenLabs' true **`212` 30-day active wallets** (`2.9×` larger!).

### Six Headline Mainnet Forensic Breakthroughs `[TIER 1 — PROVEN ON-CHAIN]`

1. **Complete 18-Package, 4-Deployer, 8-Subsystem Ecosystem (`89,331` All-Time TXs · `1,326` Wallets):**
   - Tracing every publish transaction, `UpgradeCap` (the Move ownership object required to upgrade a smart contract package), `AdminCap`, validator wallet (`TokenLabs.Network`, `50.77M IOTA` staked), and funding counterparty expanded TokenLabs from `8` → **`18` verified Mainnet Move packages** across **`4` deployers** (`0x55556790...`, `0x9bd84e61...`, **`0x89a5f5df...`**, **`0x6f5dab30...`**).
   - **Unified Deduplicated Activity (`2025-08-01` → `2026-12-29`):** **`89,331` transactions** (`83,517` succeeded = `93.5%`), **`1,326` unique wallets** all-time, **`3,638` TXs / `212` wallets in 30D** (`795` TXs / `101` wallets in 7D), burning **`688.46 IOTA`** in computation gas (**`1,660.46 IOTA`** net gas including `755,414` minted `$TLN` Coin object storage deposits).
2. **True TVL Reconciliation — `$294,109.72` Net Unduplicated (`12,776,269.55 IOTA` eq.) vs. `$101,751.23` Gross Farm-Locked:**
   - **`vIOTA` Liquid Staking:** **`$282,490.46`** (`12,271,523.15 IOTA` backing `11,193,743.23 vIOTA`).
   - **FORGE AMM (`2` live pools, `0.30%` fee, `100%` LP):** **`$3,976.27`** gross MTM TVL (`$2,219.17` net excluding `vIOTA` leg already counted in LST).
   - **FORGE Bonding Curves (`85` active memecoin curves):** **`$347.61`** (`15,100.52 IOTA` live locked).
   - **TLN Single-Staking (`4` pure `$TLN` pools):** **`$9,052.48`** (`3,421,744.38 TLN` = **`62.73%` of live `$TLN` supply!** — of which **`2,646,561.12 TLN`** sits in the **180-day lockup pool** across **`520` active stakers**!).
   - **TLN Farming Hub Gross (`8` active farms):** **`$101,751.23`** (`4,420,122.9 IOTA` eq., + `$517.35` live unclaimed rewards vault) across **`676` deduplicated currently-active non-zero staker wallets** (`917` active positions; `970` historical stakers / `2,456` table entries; `63,014` all-time harvests distributing `1,816,576 TLN` + `4,276 IOTA` + `4,026 vIOTA`).
3. **FORGE AMM (`vIOTA/USDT0`) Matches Pools Finance's Best Pool on Turnover — Driven `94.5%` by Two Arbitrage Bots:**
   - TokenLabs' own AMM `GlobalRegistry` (`0xe60618bb...`) hosts **exactly `2` live pools** (`vIOTA/USDT0` `$3,507.03` TVL and graduated memecoin `SLM/IOTA` `$469.24` TVL).
   - Despite holding only `$3,507` TVL, `vIOTA/USDT0` achieved **`$10,876.56` all-time volume (`1,812` swaps, `59` traders)** and **`$2,899.88` 30D volume (`610` swaps, `22` traders)** — an annualized capital turnover of **`10.06×` Vol/TVL** (`3.02%` AMM swap APR + `18.97%` `$TLN` farm APR = **`21.99%` combined LP APR!**). However, **two arbitrage bots** (`0x0d7809b7...` and `0xb9cf086f...`, the exact same bots active on Pools Finance) generate **`74.1%` of 30D swaps and `94.5%` of 30D dollar volume**!
   - **Hybrid Swap Router Clarity:** TokenLabs' `tokenlabs.network/swap` UI is a **client-side hybrid router** combining its `2` FORGE AMM pools with **Pools Finance's AMM** (`14` pools, of which `5` trade `vIOTA`/`TLN` and executed `29,676` lifetime / `1,065` 30D swaps — tracked strictly under `pools-finance` to prevent double-counting).
4. **FORGE Memecoin Launchpad (`86` Launched Tokens, `1` Graduation, `0.0003 IOTA` Exact Fee Proof):**
   - Live dynamic-field census of `GlobalFactory` (`0xac2fa236...`) reconciles **100% (`86 / 86`)** of all launched memecoins (`59` unique creators; `73` on the `25k IOTA` Tier-0 curve, `10` on `50k IOTA`, `3` on `100k IOTA`), plus **`18` abandoned unconsumed `DepositPacket`s** — correcting TokenLabs' own off-chain API (`totalTokens: 74` with a bogus `0x2::iota::IOTA` DB row!).
   - All-time curve trading totaled **`1,383` swaps**, **`196,411.93 IOTA`** (**`$10,344.55`**; `118,849.71 IOTA` buys / `77,562.22 IOTA` sells; `230` traders; creator self-trading = `19.9%` of buys / `14.9%` of sells). **Top 4 tokens (`TWIN`, `TAT`, `CWIO`, `SLM`) account for `84.1%` (`165,227.8 IOTA`) of all curve volume**, and **`TAT` (`7,080.9 IOTA`, `28.3%` progress)** holds **`46.9%`** of all live bonding-curve TVL!
   - **Only `1` token graduated (`1.16%`):** **`SLM` (`SALIMA`)** on `2026-06-08` (`24,998.50 IOTA` raised → `23,248.61 IOTA` LP permanently burned to `0x0`, `1,749.90 IOTA` 7% graduation fee). Total launchpad fees earned = **`3,714.0143 IOTA`** (`1,964.1193` trading + `1,749.8950` graduation), reconciling to **`0.0003 IOTA`** against `2` treasury withdrawals (`3,466.3769 IOTA`) + live `accumulated_fees` (`247.6371 IOTA`)!
   - **Honest Lifecycle Trajectory:** `74 / 86` (`86.0%`) of memecoins launched in **May 2026**, `10` in Jun, `2` in Jul–Sep (last launch `2026-09-28`), and **`0` launches in Oct–Dec 2026** (`3` swaps in 30D for `3,362.00 IOTA` / `$78.67` across `2` traders).
5. **Hidden `$TLN` Burn Engine (`simple_payment`, `823` TXs) Reconciles Live `$TLN` Supply to `0.000086 TLN`:**
   - Unregistered package `0xaa560ead...::simple_payment` (`2025-10-22` → `2026-12-04`) processed **`813` utility-fee payments** from **`122` unique payers** totaling **`5,463.68 TLN`** at a hardcoded **`80%` burn / `20%` treasury split** (`4,049.12 TLN` burned on `2025-11-07` + `321.824 TLN` sitting live in `pending_burn`).
   - Adding those `4,049.12 TLN` to the `65` direct `tln_token::TokensBurned` events (`92,783.9474 TLN`) gives **`96,833.0674 TLN` total burned (`1.74%` of minted)** — reconciling `5,551,975.0528` minted minus `96,833.0674` burned = **`5,455,141.9854 TLN`** vs. live on-chain `TreasuryCap` supply **`5,455,141.9853 TLN`** (residual: **`0.000086 TLN`**)!
6. **Strict Contractor Disambiguation & Negative Proofs (`[NOT FOUND ON MAINNET]`):**
   - Deployer #4 (`0x6f5dab30...`) deployed **both** TokenLabs' 6-version **Pre-Launch NFT Marketplace** (`0x3279182b...` → `0x185fac98...`, `19` Sep 3 test TXs, `publicEnabled: false`) **and** an earlier flash-loan contract `0xf603fd31...::bank` (`2026-06-05`, `3,954` TXs). Live `AdminCap` inspection proves `0xf603fd31...::bank` is owned by **`0x1b4dcc4f...`** running 4 private zero-fee arbitrage bots — **strictly excluded** from TokenLabs' DeFi metrics!
   - Exhaustive global Move module scans prove **`[NOT FOUND ON MAINNET]`** for any TokenLabs CLMM (Concentrated Liquidity Market Maker), Token Locker, Vesting, DAO Governance, or on-chain Swap Aggregator contract.

### Master 8-Subsystem Forensic Matrix `[TIER 1 — PROVEN ON-CHAIN]`

| # | Subsystem | Packages (`v`) | Live Status | All-Time TXs (`30D`) | All-Time Wallets (`30D`) | Comp / Net Gas (`IOTA`) | Live TVL (`IOTA` eq. / USD) | Headline Metric |
|---|---|---|---|---:|---:|---:|---:|---|
| **1** | **`vIOTA` Liquid Staking** | `2` (`v1–v2`) | **Active** | `14,134` (`1,431`) | `749` (`62`) | `314.47` / `320.81` | **`12,271,523 IOTA` / `$282,490`** | #1 IOTA LST (`1.096284` rate; `3` validators; `6.00M` cap hit) |
| **2** | **TLN Farming Hub (`8` Farms)** | `3` (`v1–v3`) | **Active** | **`70,264`** (`1,977`) | **`981`** (`170`) | `79.13` / `-21.49` | `4,420,123 IOTA` / **`$101,751`** *(gross)* | **`676` active stakers**; `62.73%` of `$TLN` staked; `1.61%–23.71%` APR |
| **3** | **FORGE AMM (`2` Pools)** | `3` (`v1–v3`) | **Active** | `2,083` (`597`) | `91` (`25`) | `3.95` / `3.45` | `172,731 IOTA` / **`$3,976`** *(gross)* | `$11,894` AT vol (`$2,922` 30D); `vIOTA/USDT0` `10.06×` Vol/TVL |
| **4** | **FORGE Memecoin Launchpad** | `1` (`v1`) | **Live / Quiet** | `1,435` (`3`) | `233` (`2`) | `1.44` / `3.11` | `15,101 IOTA` / **`$348`** | **`86` tokens** (`59` creators), **`1` grad (`SLM`)**, `196,412 IOTA` vol |
| **5** | **`$TLN` Token (`tln_token`)** | `1` (`v1`) | **Active** | `1,762` (`90`) | `2` (`1`) | `289.12` / `1,339.28` | `5.455M TLN` (`$14,434` FDV) | `755,414` mints (`00–02 UTC`); `96,833 TLN` burned (`1.74%`) |
| **6** | **Payment & Burn Gateway** | `1` (`v1`) | **Active (Low)** | `823` (`8`) | `122` (`1`) | `0.82` / `-3.73` | `402.28 TLN` (`$1.06`) | **`813` payments** (`5,463.68 TLN`), **`80%` burn** (`4,049 TLN` burned) |
| **7** | **FORGE Airdrop Tool** | `1` (`v1`) | **Idle (Jun)** | `99` (`0`) | `20` (`0`) | `2.31` / `21.97` | `$0` (stateless) | **`92` airdrops** delivering **`14,810` recipient transfers** |
| **8** | **NFT Marketplace (Pre-Launch)** | `6` (`v1–v6`) | **Pre-Launch** | `19` (`0`) | `2` (`0`) | `0.02` / `0.05` | `0.13 IOTA` fees (`$0.00`) | `publicEnabled: false`; `fee_bps: 200`; Sep 3 QA only |
| — | **UNIFIED DEDUPLICATED TOTAL** | **`18` pkgs** | **Live DeFi Hub** | **`89,331`** (**`3,638`**) | **`1,326`** (**`212`**) | **`688.46` / `1,660.46`** | **`12,776,270 IOTA` / `$294,110`** *(net)* | **100% deduplicated across multi-package PTBs & LP overlaps** |

*(Note: Individual subsystem TX counts sum to `90,619` vs. `89,331` unified deduplicated TXs because `1,288` Programmable Transaction Blocks [PTBs — single transactions bundling multiple contract calls] invoke two or more TokenLabs packages atomically, e.g., minting `vIOTA` and staking it in a single click.)*

---

## 2. Complete Package Lineage, Deployer Map & Negative Proofs

### 2.1 Verified TokenLabs Wallets & Validator Identity `[TIER 1 — PROVEN ON-CHAIN]`

| Role | Full Normalized Address | Live Balance (`IOTA`) | Contracts Deployed / Owned Capabilities |
|---|---|---:|---|
| **Deployer #1 (Core Admin & Treasury)** | `0x5555679093281ffa85c51c24b55fc45ff0f1bb6a57c0bee2c61eae3d5b54ae7c` | `6,396.52 IOTA` | Deployed `tln_token`, `simple_payment`, `vIOTA` v1–v2, `forge_amm` v2–v3, test coin `TEST`; **holds `7` `UpgradeCap`s**, `vIOTA` `OwnerCap` + `OperatorCap`, `FORGE` `factory::AdminCap` + `pool::AdminCap`, `simple_payment::AdminCap`; `3,409` operator TXs across 514 days |
| **Deployer #2 (Farming Hub)** | `0x9bd84e617831511634d8aca9120e90b07ba9e4fd920029e1fe4c887fc8599841` | `1.76 IOTA` | Deployed `tln_farming_hub` v1–v3 (`stake`, `stake_config`, `stake_entries`); holds `UpgradeCap` `0x11467670...` (version 3) |
| **Deployer #3 (FORGE Launchpad / AMM v1 / Airdrop)** | `0x89a5f5df176776170e46525f8cf8b87beabf9582d8013d6b5c6e72d42964477e` | `3.76 IOTA` | **NEWLY DISCOVERED:** Deployed `forge_amm` v1, `forge_curve_factory` v1, and `forge_airdrop` v1, then transferred all `3` `UpgradeCap`s + both `AdminCap`s cleanly to `0x55556790...` |
| **Deployer #4 (NFT Marketplace Contractor)** | `0x6f5dab302061f9db95f4d6dbbf0e25cceb2b38cb482b56bc0b00e633c44ce546` | `active` | **NEWLY DISCOVERED:** Deployed Pre-Launch NFT Marketplace `v1–v6` (`2026-09-03`), holding `UpgradeCap` `0xc731f512...`, `marketplace::AdminCap`, `nft_factory::FactoryAdminCap`. *(Also deployed unrelated flash-loan contract `0xf603fd31...::bank` for third-party owner `0x1b4dcc4f...` on `2026-06-05` — strictly excluded below.)* |
| **Validator Operator (`TokenLabs.Network`)** | `0xe7f6929a0d929a0ef8c590b840cfbfd12326fc00844841ed623c8c7cd2c3a1a2` | `34.84 IOTA` *(liquid)* | Active IOTA Mainnet validator (**`50,772,147.88 IOTA`** total delegated stake, `8.0%` commission, `https://node.tokenlabs.network`, staking pool ID verified via `iotax_getLatestIotaSystemState`). Receives `6,000,000.00 IOTA` (`11.8%` of validator stake; `50.6%` of `vIOTA`) from `vIOTA` `NativePool` |

### 2.2 Master 18-Package Registry & Upgrade Lineage Table `[TIER 1 — PROVEN ON-CHAIN]`

| # | Subsystem | Ver | Package Address (Full 64-Hex) | Published UTC | Deployer | Modules | In `entities.yaml`? |
|---:|---|---:|---|---|---|---|---|
| 1 | `tln_token` | `1` | `0xb63c04714082f9edb86b4b8fd07f89f0afebb9e6a96dd1a360a810e17691b674` | `2025-08-01 00:18Z` | `0x55556790...` | `tln_token` | Tracked |
| 2 | `simple_payment` | `1` | `0xaa560ead3f1c756ac896b44585de0435e9761b8aeaf6cd6c9bf9a4fe8cec332b` | `2025-10-22 17:22Z` | `0x55556790...` | `simple_payment` | **MISSING (NEW!)** |
| 3 | `tln_farming_hub` | `1` | `0xb62002179b008534f36eac97075f8822dd47bf287757bccce6671e7870ed747f` | `2026-01-03 13:07Z` | `0x9bd84e61...` | `stake`, `stake_config`, `stake_entries` | Tracked |
| 4 | `tln_farming_hub` | `2` | `0xaf720252ba0238e4b2c98746b8d8d571f79634728d09defea0920a1a9fd8f799` | `2026-01-21 15:45Z` | `0x9bd84e61...` | `stake`, `stake_config`, `stake_entries` *(+`compound`)* | **MISSING (NEW!)** |
| 5 | `tln_farming_hub` | `3` | `0xd5c9963e521f8089611586104d08f6a68582ac2b515b35c2299b1ade03e2d47d` | `2026-01-21 17:20Z` | `0x9bd84e61...` | `stake`, `stake_config`, `stake_entries` *(+`compound_with_extra`)* | Tracked |
| 6 | `viota_lst` | `1` | `0xe4abf8b6183c106282addbfb8483a043e1a60f1fd3dd91fb727fa284306a27fd` | `2026-02-02 21:10Z` | `0x55556790...` | `cert`, `math`, `native_pool`, `ownership`, `validator_set` | Tracked |
| 7 | `viota_lst` | `2` | `0x6ab984dfae09bbef27551765622a85f461e0b46629eee60807b6e5399c0f7f0f` | `2026-02-21 12:14Z` | `0x55556790...` | `cert`, `math`, `native_pool`, `ownership`, `validator_set` *(+`validator_cap_base`)* | Tracked |
| 8 | `forge_amm` | `1` | `0xf1b6e1fb384d4d308aa97722066ab93a801b071552ca647c2f4504c2928079cb` | `2026-05-18 19:56Z` | `0x89a5f5df...` | `pool` | Tracked |
| 9 | `forge_launchpad` | `1` | `0x89c445e60dd5f4fd7586c400c8b37c339851efa847634a042ef7b4de376efa22` | `2026-05-18 19:56Z` | `0x89a5f5df...` | `curve`, `events`, `factory`, `graduation` | Tracked |
| 10 | `forge_amm` | `2` | `0x0559c5bdc95da6b4e1c77d8514ba35fc7d95e2797227538583a57bd0262f5674` | `2026-05-18 20:10Z` | `0x55556790...` | `pool` *(+`transfer_amm_admin_cap`)* | **MISSING (NEW!)** |
| 11 | `forge_airdrop` | `1` | `0x49efa5dae3e67b8cdd5cdfd557bbac5d4043a712e476c9d8f2ef4179ef7b755e` | `2026-06-01 14:21Z` | `0x89a5f5df...` | `airdrop` (`airdrop_equal`) | **MISSING (NEW!)** |
| 12 | `nft_marketplace` | `1` | `0x3279182b382ba71653a2ae08b107704929d5dc9b553dc8dd574406b64855db8e` | `2026-09-03 16:44Z` | `0x6f5dab30...` | `kiosk_market`, `marketplace`, `nft_factory` | **MISSING (NEW!)** |
| 13 | `nft_marketplace` | `2` | `0x8082c29a8a2b68f8c388547e56ed51470a4d4da629e7e22f5d53d814f95f4404` | `2026-09-03 17:14Z` | `0x6f5dab30...` | `kiosk_market`, `marketplace`, `nft_factory`, `primary_sale` | **MISSING (NEW!)** |
| 14 | `nft_marketplace` | `3` | `0xd00c3a4a7b60ef0f0699554f201c0659dc79a027d99ef007104cabf380f36aa0` | `2026-09-03 17:37Z` | `0x6f5dab30...` | `kiosk_market`, `marketplace`, `nft_factory`, `primary_sale` | **MISSING (NEW!)** |
| 15 | `nft_marketplace` | `4` | `0xb7b9737d73bc068096f9fe66eabd3b47ba3b7aa1ab3a41ff0dd3988f880caa0d` | `2026-09-03 18:06Z` | `0x6f5dab30...` | `kiosk_market`, `marketplace`, `nft_factory`, `primary_sale` | **MISSING (NEW!)** |
| 16 | `nft_marketplace` | `5` | `0xf1c9c54ad098a969ce851e2cd2223c6e946325933096ca3ab6b7b7dd4d37870c` | `2026-09-03 18:44Z` | `0x6f5dab30...` | `kiosk_market`, `marketplace`, `nft_factory`, `primary_sale` | **MISSING (NEW!)** |
| 17 | `nft_marketplace` | `6` | `0x185fac98d160856f7910daeef8026a4181937c239db0721f0a9a34151da0f1ef` | `2026-09-03 20:51Z` | `0x6f5dab30...` | `kiosk_market`, `marketplace`, `nft_factory`, `primary_sale` | **MISSING (NEW!)** |
| 18 | `forge_amm` | `3` | `0x9f1ce3f4adf2c1090e82741e596695a384d434435aff16854f1a726a866bc8b8` | `2026-10-04 20:39Z` | `0x55556790...` | `pool` *(+`swap_a_to_b_returning`, `swap_b_to_a_returning`)* | Tracked |

*(Also catalogued but excluded from core protocol TX counts: `0xc5d59c97208b6d3757197f427218857a83b269b44caecf288184e03e40363893`, `test::TEST`, published `2026-05-18 22:23Z` by `0x55556790...` as a launch-day `DepositPacket` smoke test.)*

### 2.3 Strict Exclusions & Negative Proofs (`[NOT FOUND ON MAINNET]`)

To ensure **zero false attributions** and **zero fabricated DeFi modules**, we audited every co-invoked and keyword-matched Move package across the entire IOTA Mainnet (`iota.object_changes WHERE type = 'published'`):

1. **Shared-Contractor Flash-Loan Bank (`0xf603fd31367b5093d7ea9a62044311d7ebfd63af5df98c0e0c4f11c4afb497d2::bank`) — STRICTLY EXCLUDED (`[TIER 1 — PROVEN ON-CHAIN]`):**
   - Deployed `2026-06-05` by Deployer #4 (`0x6f5dab30...`), `3,954` lifetime TXs (`1,036` co-invoked with `vIOTA`/TokenLabs).
   - **Proof of Exclusion:** Its live `AdminCap` (`0x8a6b4504...`) is owned by independent address **`0x1b4dcc4f2a44107482ce94048057b305c8dbf7a062c1f09832f902c2ae3f2ec7`**, and `99.2%` of its TXs come from 4 private flash-loan arbitrage bots (`0xe4b8f83f...` `1,014`, `0xa6ae9848...` `977`, `0xa7322de6...` `977`, `0x3ed06b26...` `954`) borrowing zero-fee (`fee_bps = 0`, `max_loan_per_tx = u64::MAX`) flash liquidity across Pools Finance and `vIOTA` — just like rival arb bot `0xb9cf086f...`'s identical bank `0x9d2108dc...` (`4,463` TXs). Move contractor `0x6f5dab30...` simply built contracts for two separate clients.
2. **Other Suspicious Global-Scan DeFi Contracts Audited & Excluded (`[TIER 1 — PROVEN ON-CHAIN]`):**
   - `0x3632c949...` / `0x42af8139...` (`router`, `swap`, `yield_farm`, Jan 2026, `400` TXs) → deployed by **Cyberperp's deployer `0x14effa2d...`**, NOT TokenLabs.
   - `0x4434574f...` (`lp_farm`, `5` TXs) & `0xfadad64e...` (`router_adapter`, `0` TXs, Nov 28, 2026) → deployed by unrelated wallet `0xb11ec9edd7d8...`.
   - `0x5a4e38ee...` / `0x4b39b16b...` (`token_factory`, `swap`, `airdrop`, Nov 2025, `0` TXs) → unrelated dormant deployer `0x6f3691a19bf3...`.
   - `0x243d84a5...` / `0xb055acdc...` (`tln`, Jun 5, 2026, `0` TXs) → unrelated user (`0x2ad3819f1b3c...`) who created an unconsumed FORGE `DepositPacket` named `TLN`.
   - `0xccc84905...::reward_voucher` (`16,843` TXs, Sep 2026) → deployed by external wallet `0xdb49ace4...` (merely airdropped one voucher to `0x55556790...`).
3. **Confirmed `[NOT FOUND ON MAINNET]` Subsystems:**
   - **CLMM (Concentrated Liquidity AMM):** `[NOT FOUND ON MAINNET]` — FORGE AMM is strictly constant-product (`x * y = k`).
   - **On-Chain Swap Aggregator / Smart Router Contract:** `[NOT FOUND ON MAINNET]` — `tokenlabs.network/swap` executes **client-side PTB routing** directly against FORGE AMM (`0xf1b6e1fb...` / `0x9f1ce3f4...`) and Pools Finance (`0xe059cfd1...`).
   - **Token Locker / Vesting / Timelock Vault Contract:** `[NOT FOUND ON MAINNET]` — only the `180`-day lockup inside TLN Farming Hub pool `0x3d1083db...` (`duration_unstake_time_sec = 15,552,000`) locks user tokens on-chain.
   - **DAO Governance / On-Chain Voting Contract:** `[NOT FOUND ON MAINNET]` — all admin permissions sit in single-owner Move capabilities (`OwnerCap`, `AdminCap`) held by `0x55556790...` and `0x9bd84e61...`.
   - **Dedicated Move Token Creator Factory Contract:** `[NOT FOUND ON MAINNET]` — users compile/publish standard Move coin packages directly via their wallet (`iota::coin::create_currency`), optionally paying TokenLabs' `$TLN` fee gateway (`simple_payment`) or shipping a `DepositPacket` into FORGE `GlobalFactory`.

---

## 3. Unified Activity, Gas Burn (`IOTA`) & Human-vs-Bot Forensics `[TIER 1 — PROVEN ON-CHAIN]`

### 3.1 17-Month Unified Trajectory (`2025-08-01` → `2026-12-29`, 514 Complete UTC Days)

| Month | Unified TXs | Computation Gas (`IOTA`) | Net Gas incl. Storage (`IOTA`) | Key Ecosystem Event Driving Cadence |
|---|---:|---:|---:|---|
| `2025-08` | `105` | `14.17` | `67.53` | `$TLN` token launch (`Aug 1`); daily validator staker reward minting begins (`00–02 UTC`) |
| `2025-09` | `90` | `15.46` | `72.23` | Steady daily `$TLN` reward distributions (`~3` batch TXs/day) |
| `2025-10` | `357` | `16.71` | `74.23` | **`simple_payment` 80%-burn gateway launches (`Oct 22`)** — `262` payments in launch month |
| `2025-11` | `111` | `15.14` | `70.11` | First `simple_payment` burn (`4,049.12 TLN` burned `Nov 7`) |
| `2025-12` | `397` | `18.20` | `82.17` | Second `simple_payment` wave (`298` payments) |
| `2026-01` | `8,788` | `27.47` | `16.86` | **TLN Farming Hub launches (`Jan 3`, v2/v3 `Jan 21`)** — `22×` TX surge; unstake rebates lower net gas |
| **`2026-02`** | **`22,488`** | **`329.91`** | **`401.78`** | **`vIOTA` LST launches (`Feb 2`) + `vIOTA` farm (`Feb 6`)** — **all-time wallet peak `341` DAU on `2026-02-09` (`1,411` TXs)**! |
| `2026-03` | `10,529` | `31.17` | `106.09` | Sustained farming, compounding (`compound_with_extra`), and `vIOTA` minting |
| `2026-04` | `7,053` | `27.22` | `91.26` | Steady farming + `vIOTA` DeFi integration into Virtue Money CDPs |
| `2026-05` | `6,779` | `26.20` | `93.47` | **FORGE Memecoin Launchpad + FORGE AMM launch (`May 18`)** — `74` memecoins launched! |
| `2026-06` | `6,846` | `27.63` | `107.98` | **FORGE Airdrop (`Jun 1`) + `SLM` solo graduation (`Jun 8`)** — `467` curve swaps + `92` airdrops |
| `2026-07` | `5,923` | `25.94` | `86.88` | Farming core holds while memecoin launches taper (`1` launch) |
| `2026-08` | `2,893` | `20.74` | `78.39` | Post-summer trough; Virtue Switchboard exploit (`Aug 28`) |
| `2026-09` | `2,876` | `19.71` | `74.77` | Pre-launch NFT Marketplace deployed (`Sep 3`, `19` QA TXs); last FORGE token launched (`Sep 28`) |
| `2026-10` | `7,550` | `28.42` | `85.32` | **FORGE AMM v3 + `vIOTA/USDT0` pool & farm launch (`Oct 4–5`)** — **all-time TX peak `1,968` TXs on `2026-10-27`!** |
| `2026-11` | `3,003` | `20.33` | `75.01` | Swirl wind-down (`Nov 20`) drives `+6.66M IOTA` net inflows into `vIOTA` |
| `2026-12` *(1–29)* | `3,543` | `24.06` | `76.36` | Active **`113` TXs/day & `30` DAU** over last 14 complete days (`Dec 16–29`: `82–151` TXs/day, `19–36` wallets/day) |

### 3.2 Human vs. Automated Bot / Operator Segmentation `[TIER 1 — PROVEN ON-CHAIN]`

Separating TokenLabs' operator wallets, high-frequency arbitrage/rebalance bots, and daily auto-harvesters from organic human DeFi users across **trailing 30 complete UTC days (`2026-11-30` → `2026-12-29`: `3,638` TXs, `212` wallets)**:

| 30D Behavioral Segment | Wallets | Wallet Share | 30D TXs | TX Share | Who Is Inside This Segment? |
|---|---:|---:|---:|---:|---|
| **Organic Repeat Humans (`2–14` active days)** | **`102`** | **`48.1%`** | `954` | `26.2%` | Core sticky retail stakers, farmers, `vIOTA` users & LPs returning multiple times/month |
| **Organic Single-Day Humans (`1` active day)** | **`92`** | **`43.4%`** | `194` | `5.3%` | Monthly farm harvesters, occasional `vIOTA` minters/swappers |
| **Daily Farm Harvesters (`15+` active days, `<100` TXs)** | `12` | `5.7%` | `648` | `17.8%` | Dedicated daily/twice-daily farm harvesters (`~2` TXs/day across `15–30` days, e.g., `0xc6a28127...`, `0x419fff46...`, `0x194e30e7...` = `60` TXs / `30` days each) |
| **High-Frequency Arb & Harvest Bots (`>= 100` TXs/30D)** | **`5`** | **`2.4%`** | **`1,720`** | **`47.3%`** | Led by **`0x0d7809b7da5f...` (`1,008` TXs / `30` days** — `vIOTA` + `vIOTA/USDT0` arb bot!), `0x1de87eac3178...` (`341` TXs), `0xb9cf086f7e5e...` (`138` TXs — Pools/FORGE arb bot!), `0x2e67ce984ac3...` (`117` TXs), `0x637849886fa4...` (`116` TXs) |
| **TokenLabs Core Operator (`0x55556790...`)** | `1` | `0.5%` | `122` | `3.4%` | Daily `tln_token` reward minting (`~3`/day) + `vIOTA` epoch `update_rewards` / `rebalance` (~`1`/day) |
| **TOTAL (30D Complete Days)** | **`212`** | **`100.0%`** | **`3,638`** | **`100.0%`** | **`194` organic humans (`91.5%` of wallets) + `12` daily harvesters + `5` bots (`47.3%` of TXs) + `1` operator** |

**All-Time Cohort Stickiness (`1,326` unique wallets):** Only `230` wallets (`17.3%`) ever sent just `1` transaction, while **`1,096` wallets (`82.7%`) returned for `2+` TXs** and **`185` non-operator wallets executed `100+` lifetime transactions** — proving TokenLabs has the stickiest organic repeat user base of any native DeFi application on IOTA Mainnet.

---

## 4. Subsystem A: FORGE AMM & Hybrid Swap Router `[TIER 1 — PROVEN ON-CHAIN]`

**Packages:** `forge_amm` v1 (`0xf1b6e1fb...`, May 18, 2026) → v2 (`0x0559c5bd...`, May 18, 2026, added `transfer_amm_admin_cap`) → v3 (`0x9f1ce3f4...`, Oct 4, 2026, added `swap_a_to_b_returning` / `swap_b_to_a_returning` for composable PTB routing).  
**Core Registry:** `GlobalRegistry` (`0xe60618bb81643183c6a7aaaf316e489370e45bb055049ee2b548e9098b67071c`), `version = 3`, `is_paused = false`, trusts FORGE Launchpad `GlobalFactory` (`0xac2fa236...`).

### 4.1 Live Inventory of ALL FORGE AMM Pools (`2` Pools Total — Zero Hidden Pools!)

Exhaustive inspection of `GlobalRegistry` and GraphQL `objects(filter: {type: "0xf1b6e1fb...::pool::Pool"})` confirms **exactly `2` live pools** exist on TokenLabs' native AMM. Both use constant-product `x * y = k` pricing with a **`0.30%` (`30 / 10,000`) swap fee retained `100%` inside the pool for Liquidity Providers** (zero protocol treasury skim) and `1,000` raw minimum LP units permanently locked at creation (`locked_liquidity = 1000`):

| Pool Pair & Object ID | Live Reserves | Live MTM TVL (`$`) / `IOTA` eq. | Spot Pricing & Peg | All-Time Swaps / Traders | All-Time Vol (`$` / `IOTA`) | 30D Swaps / Traders | 30D Vol (`$` / `IOTA`) | 30D LP Fees / APR | Capital Eff. (`Ann. Vol / TVL`) | LPs (`Adds` / `Rem`) |
|---|---|---:|---|---:|---:|---:|---:|---:|---:|---:|
| **`vIOTA / USDT0`**<br>`0x0f849c77...e5aa`<br>*(Launched Oct 4, 2026)* | `69,625.46 vIOTA`<br>`1,749.93 USDT0` | **`$3,507.03`**<br>(`152,347.0 IOTA`) | `1 vIOTA = $0.025133`<br>(`-0.41%` vs intrinsic) | **`1,812`**<br>(`59` tr) | **`$10,876.56`**<br>(`288,228.1 IOTA`) | **`610`**<br>(`22` tr) | **`$2,899.88`**<br>(`112,515.5 IOTA`) | `$8.70`<br>**`3.02%`** *(+`18.97%` farm = `21.99%`!)* | **`10.06×`** | `44` LPs<br>(`676` / `31`) |
| **`SLM / IOTA`**<br>`0xa3a01599...3f88`<br>*(Graduated Jun 8, 2026)* | `895.57M SLM`<br>`10,191.90 IOTA` | **`$469.24`**<br>(`20,383.8 IOTA`) | `1 SLM = $0.000000262`<br>(`$262` FDV; `-56%` IOTA res vs grad) | `73`<br>(`36` tr) | `$1,017.56`<br>(`22,557.9 IOTA`) | `3`<br>(`3` tr) | `$22.07`<br>(`709.7 IOTA`) | `$0.07`<br>`0.17%` | `0.57×` | `7` LPs<br>(`17` / `2`) |
| **ALL FORGE AMM (`2` Pools)** | — | **`$3,976.27`**<br>(`172,730.8 IOTA`) | `0.30%` fee (`100%` LP) | **`1,885`** | **`$11,894.12`**<br>(`310,786.0 IOTA`) | **`613`** | **`$2,921.95`**<br>(`113,225.2 IOTA`) | **`$8.77`**<br>**`2.68%` wtd** | **`8.94×` wtd** | **`693` / `33`** |

### 4.2 Arbitrage Bot Concentration & Monthly AMM Cadence `[TIER 1 — PROVEN ON-CHAIN]`

- **Monthly FORGE AMM Volume:** `Jun 2026` (`SLM` graduation month): `24` swaps (`$970.97` / `21,315 IOTA`) → near-zero `Jul–Sep` (`$6.64` across `23` swaps) → **`Oct 2026` (`vIOTA/USDT0` launch): `867` swaps (`$6,318.86` / `126,012 IOTA`)** → `Nov 2026`: `371` swaps (`$1,725.40` / `51,647 IOTA`) → **`Dec 2026`: `600` swaps (`$2,872.24` / `111,627 IOTA`)**!
- **Bot vs. Human Reality on `vIOTA/USDT0`:**
  - **All-Time:** Top-2 arbitrage bots (`0xb9cf086f...` `455` swaps / `$5,931.98` across `76` days; `0x0d7809b7...` `339` swaps / `$1,633.10` across `30` days) drove **`43.8%` of swaps (`794 / 1,812`) and `69.6%` of dollar volume (`$7,565 / $10,877`)**.
  - **Trailing 30D (`610` swaps / `$2,899.88`):** Those exact two bots drove **`74.1%` of swaps (`452 / 610`) and `94.5%` of dollar volume (`$2,741.59 / $2,899.88`)**, while the remaining **`20` human/farmer wallets** executed `158` swaps totaling `$158.29` (mostly tiny `$TLN` / `vIOTA` farm-harvest rebalances of `$0.02–$5.50`!).
- **Client-Side Hybrid Swap Router Boundary (`[TIER 1]` + `[TIER 2]`):** TokenLabs' `/swap` frontend combines its own `2` FORGE AMM pools with **Pools Finance's AMM** (`0xe059cfd1...`). Across Pools Finance's `5` TokenLabs-related pools, Pools Finance processed **`29,676` all-time swaps (`1,065` in 30D)** — broken down as `stIOTA/TLN` (`14,710` AT / `104` 30D), `stIOTA/vIOTA` (`7,217` AT / `189` 30D), `vIOTA/TLN` (`6,571` AT / `504` 30D — `#1` human swap pair!), `IRT/vIOTA` (`838` AT / `1` 30D), and `IOTA/vIOTA` (`340` AT / `267` 30D). **Accounting rule:** Pools Finance pool TVL and swap volume stay strictly under `pools-finance` so ecosystem totals never double-count; our TokenLabs UI should show FORGE AMM natively and clearly badge Pools Finance pairs as *"Routed via Pools Finance AMM"*.

---

## 5. Subsystem B: FORGE Memecoin Launchpad & Bonding Curves `[TIER 1 — PROVEN ON-CHAIN]`

**Package:** `0x89c445e60dd5f4fd7586c400c8b37c339851efa847634a042ef7b4de376efa22` (modules: `curve`, `events`, `factory`, `graduation`; published `2026-05-18 19:56Z` by `0x89a5f5df...`, `AdminCap` + `UpgradeCap` owned by `0x55556790...`).  
**Shared Object:** `GlobalFactory` (`0xac2fa236439e4093e485ff73aa3e87423be6d87b8ddc77c5d07a411b3375a348`, `version = 2`, `token_count = 86`).

### 5.1 On-Chain Bonding-Curve Architecture & Exact Fee Reconciliation

FORGE implements a **100-bin discrete stepwise bonding curve** (fixed `1,000,000,000` token total supply per launch, 9 decimals). Creators select one of **3 configured graduation tiers** stored in `GlobalFactory.curves` (`0x35cd2c9e...`):

| Curve ID | Graduation Target (`IOTA`) | Curve Sale Allocation (`%`) | Reserved for AMM LP (`%`) | Bin Width | Tokens Launched on Tier | Graduated |
|---:|---:|---:|---:|---:|---:|---:|
| **`0`** *(Standard)* | **`24,998.50 IOTA`** | `61.53%` (`615.3M`) | `38.47%` (`384.7M`) | `303` | **`73`** (`84.9%`) | **`1` (`SLM`)** |
| **`1`** *(Medium)* | **`49,996.00 IOTA`** | `64.28%` (`642.8M`) | `35.72%` (`357.2M`) | `808` | `10` (`11.6%`) | `0` |
| **`2`** *(Large)* | **`99,991.00 IOTA`** | `65.51%` (`655.1M`) | `34.49%` (`344.9M`) | `1,818` | `3` (`3.5%`) | `0` |

- **Exact Fee Parameters (`GlobalFactory`):** `trading_fee_bps = 100` (**`1.00%`** on every buy and sell), `graduation_fee_bps = 700` (**`7.00%`** of raised `IOTA` on graduation), `min_in = 0.001 IOTA`.
- **Penny-Exact Treasury Fee Reconciliation (`0.0003 IOTA` precision across `1,383` swaps + `1` graduation!):**
  - Sum of `fee` across all `1,383` `SwapEvent`s: **`1,964.1193 IOTA`** (`$103.46` at trade-day OKX prices)
  - `GraduationExecuted.graduation_fee_paid` on `SLM` (`2026-06-08`): **`1,749.8950 IOTA`** (`7.00%` of `24,998.50 IOTA`)
  - **Total Launchpad Fees Earned All-Time:** **`3,714.0143 IOTA`**
  - **Treasury Withdrawals (`FeesWithdrawn` to `0x55556790...`):** `1,219.0830 IOTA` (`2026-06-01`, `HF4xqRcn...`) + `2,247.2939 IOTA` (`2026-06-16`, `G5xvADFa...`) = **`3,466.3769 IOTA`**
  - **Live Unclaimed Balance (`GlobalFactory.accumulated_fees`):** **`247.6371 IOTA`** (`$5.70`)
  - **Reconciliation:** `3,466.3769 + 247.6371 = 3,714.0140 IOTA` vs. `3,714.0143 IOTA` earned (residual = `0.0003 IOTA`!).

### 5.2 Complete 86-Token Census, Abandoned Launches & Monthly Cadence

- **100% Ground-Truth Count:** `86` `TokenCreated` events == `86` `PairReserved` events == `86` live `TokenStateKey` dynamic fields in `GlobalFactory` (launched by **`59` unique creator wallets**; top repeat creators: `0xad114f5c...` `6` tokens, `0xa3d6bdae...` `5`, `0xd64ccc92...`/`0xadd58cc2...`/`0x95c6ba97...` `4` each).
  - **Off-Chain API Bug Exposed:** TokenLabs' public `/api/launchpad/tokens` endpoint reported only `74` tokens (and mistakenly included a bogus `0x2::iota::IOTA` *"MainNetTest"* row), proving direct on-chain `GlobalFactory` enumeration is strictly superior!
  - **Abandoned Pre-Launch Packets (`18` objects):** `18` unconsumed `factory::DepositPacket<T>` shared objects still sit live on-chain from creators who published a coin package and called `ship_packet` without completing `consume_packet` (including `5` retry attempts for `SLM` by `0xa545b374...`, `2` each for `IOTC` and `ESTOICOS`, plus `D10S`, `LCK`, `MIGA`, `LRDC`, `TLN`, `XXX`, `CDC`, `BURN`, and `TEST`).
- **Live Reserves & Trading Volume:**
  - **Live Bonding-Curve TVL (`85` active curves):** **`15,100.52 IOTA`** (**`$347.61`**); `57` curves hold `> 1 IOTA`, `11` hold `> 100 IOTA`, and **`1` token (`TAT`) holds `46.9%` (`7,080.9 IOTA`) of all curve TVL!**
  - **All-Time Curve Volume:** **`196,411.93 IOTA`** (**`$10,344.55`**) across **`1,383` swaps** and **`230` unique traders** (`118,849.71 IOTA` buys vs. `77,562.22 IOTA` sells).
  - **Creator Self-Trading Share:** Token creators accounted for **`23,641.02 IOTA` (`19.9%`) of all buy volume** and **`11,565.16 IOTA` (`14.9%`) of all sell volume**.
  - **Monthly Launch & Swap Cadence (Clear Boom-to-Cooling Curve):**

| Month | Tokens Launched | Curve Swaps | Curve Volume (`IOTA`) | Curve Volume (`USD`, OKX Daily) | Milestone |
|---|---:|---:|---:|---:|---|
| **`2026-05`** | **`74`** (`86.0%`) | **`663`** | **`120,920.66 IOTA`** | **`$7,039.49`** | FORGE launch boom (`May 18–31`); `TWIN`, `TAT`, `CWIO`, `SLM` surge |
| **`2026-06`** | `10` (`11.6%`) | `467` | `59,653.22 IOTA` | `$2,761.17` | **`SLM` graduates (`Jun 8`)**; `2` treasury fee withdrawals |
| `2026-07` | `1` | `146` | `8,093.39 IOTA` | `$299.28` | Sharp summer cool-down |
| `2026-08` | `0` | `38` | `1,573.45 IOTA` | `$59.13` | Zero launches |
| `2026-09` | `1` | `25` | `157.72 IOTA` | `$7.91` | Final new token launch (`2026-09-28`) |
| `2026-10` | `0` | `34` | `657.32 IOTA` | `$35.91` | Dormant launches; residual curve trades |
| `2026-11` | `0` | `7` | `1,994.14 IOTA` | `$63.01` | Sporadic curve exits |
| `2026-12` *(30D)* | `0` | `3` | `3,362.00 IOTA` | `$78.67` | `2` traders in trailing 30D (last curve swap `2026-12-22`) |
| **ALL-TIME** | **`86`** | **`1,383`** | **`196,411.93 IOTA`** | **`$10,344.55`** | **`1 / 86` (`1.16%`) graduated to FORGE AMM** |

### 5.3 Top 20 FORGE Memecoins Leaderboard (Ranked by All-Time Curve Volume) `[TIER 1 — PROVEN ON-CHAIN]`

| Rank | Ticker | Token Name | Curve Tier | Status / Progress | Live Reserve (`IOTA`) | All-Time Vol (`IOTA`) | All-Time Vol (`$`) | Swaps (`Traders`) | Coin Package Prefix |
|---:|---|---|---:|---|---:|---:|---:|---:|---|
| **1** | **`TWIN`** | Twin *(community meme)* | `50k` | Active (`1.1%`) | `528.7 IOTA` | **`66,752.7`** | **`$3,848.36`** | `170` (`72`) | `0xedfde36ab409...::twin::TWIN` |
| **2** | **`TAT`** | IOTATO | `25k` | **Active (`28.3%` — #1 TVL!)** | **`7,080.9 IOTA`** | **`39,847.5`** | **`$1,818.95`** | **`180`** (`67`) | `0x3493d6a80b40...::tat::TAT` |
| **3** | **`CWIO`** | CRYPTO WORLD IBERO OFICIAL | `25k` | Active (`10.6%`) | **`2,656.0 IOTA`** | **`30,752.8`** | **`$1,632.99`** | `119` (`57`) | `0x7972ad6f36b6...::cwio::CWIO` |
| **4** | **`SLM`** | **SALIMA** | `25k` | **GRADUATED (`100%`, Jun 8)** | `0.0` *(AMM: `10,192 IOTA`)* | **`27,874.8`** *(+`22.6k` AMM)* | **`$1,413.74`** *(+`$1,018` AMM)* | `114` (`41`) | `0xe87cda1e9012...::slm::SLM` |
| **5** | `CLOUD` | Cloud Strife | `25k` | Active (`1.1%`) | `283.0 IOTA` | `2,767.7` | `$165.87` | `51` (`35`) | `0x4334475e09b7...::cloud::CLOUD` |
| **6** | `CREO` | IN IOTA WE TRUST | `25k` | Active (`0.4%`) | `109.0 IOTA` | `2,315.3` | `$132.49` | `18` (`10`) | `0x06a05547f3a6...::creo::CREO` |
| **7** | `BURN` | TOASTER | `25k` | Active (`0.3%`) | `83.5 IOTA` | `2,155.2` | `$116.45` | `27` (`13`) | `0x0433744ad925...::burn::BURN` |
| **8** | `ALOFOKE` | Alofoke Radio Show | `25k` | Active (`0.2%`) | `51.5 IOTA` | `2,051.9` | `$115.78` | `9` (`7`) | `0xedf20c7c63c6...::alofoke::ALOFOKE` |
| **9** | `XXX` | onlyxxx | `25k` | Active (`0.0%`) | `4.0 IOTA` | `1,996.0` | `$74.65` | `3` (`2`) | `0x5484c836d302...::xxx::XXX` |
| **10** | `DOM` | DOM | `25k` | Active (`3.9%`) | `986.0 IOTA` | `1,796.5` | `$95.16` | `7` (`4`) | `0x750e37623e47...::dom::DOM` |
| **11** | `LRDC` | La REML de Cherokee Di | `100k` | Active (`1.3%`) | **`1,269.4 IOTA`** | `1,439.0` | `$65.29` | `13` (`5`) | `0x0074ec8a251e...::lrdc::LRDC` |
| **12** | `ALIE` | Aliexpress | `25k` | Active (`0.1%`) | `13.1 IOTA` | `1,113.2` | `$54.00` | `24` (`19`) | `0xa2ab7a48ceca...::alie::ALIE` |
| **13** | `GMM` | GiveMeMoney | `100k` | Active (`0.0%`) | `0.0 IOTA` | `1,104.5` | `$61.58` | `12` (`2`) | `0x43055e76af27...::gmm::GMM` |
| **14** | `FCB` | BARCELONA | `50k` | Active (`0.0%`) | `0.9 IOTA` | `1,035.9` | `$57.07` | `6` (`4`) | `0x06f5f8b9b883...::fcb::FCB` |
| **15** | `SALUS` | SALUS PLATAFORM *(meme)* | `25k` | Active (`0.0%`) | `4.4 IOTA` | `1,032.4` | `$49.91` | `6` (`3`) | `0x79b21faca01d...::salus::SALUS` |
| **16** | `ADAPT` | The Africa Digital Acc *(meme)* | `25k` | Active (`0.0%`) | `8.8 IOTA` | `1,030.0` | `$49.85` | `6` (`3`) | `0xa3a6001343c1...::adapt::ADAPT` |
| **17** | `SONS` | SONSTEBO | `50k` | Active (`0.0%`) | `4.8 IOTA` | `840.0` | `$39.01` | `20` (`17`) | `0x1641307065c3...::sons::SONS` |
| **18** | `FIRSTCT` | 1ST CHOICE TOKEN | `100k` | Active (`0.0%`) | `3.0 IOTA` | `665.7` | `$37.29` | `3` (`2`) | `0x2e72007f8b8d...::firstct::FIRSTCT` |
| **19** | `TRUMP` | Donald Trump | `50k` | Active (`0.0%`) | `5.2 IOTA` | `640.6` | `$36.52` | `27` (`10`) | `0x7f648d4a6a04...::trump::TRUMP` |
| **20** | `COPE` | TangleSessions | `50k` | Active (`1.1%`) | `564.3 IOTA` | `580.0` | `$32.11` | `5` (`4`) | `0x314f0368952b...::cope::COPE` |
| — | *66 others* | Remaining 66 FORGE curves | `25k–100k` | Active (`0.0%–2.2%`) | `1,453.0 IOTA` | `9,712.2` | `$491.50` | `573` | — |
| — | **ALL 86** | **Complete FORGE Census** | **3 Tiers** | **`1` Grad / `85` Active** | **`15,100.5 IOTA`** | **`196,411.9`** | **`$10,344.55`** | **`1,383` (`230`)** | **100% live-verified** |

*(Note for UI copy: Community memecoins `TWIN`, `SALUS`, and `ADAPT` on FORGE are permissionless community-created memecoins completely unaffiliated with the official TWIN Foundation, Salus Platform, or IOTA Foundation!)*

---

## 6. Subsystem C: TLN Farming Hub / Staking Pools (`8` Live Farms) `[TIER 1 — PROVEN ON-CHAIN]`

**Packages:** `0xb6200217...` (`v1`, Jan 3, 2026) → `0xaf720252...` (`v2`, Jan 21, added `compound`) → `0xd5c9963e...` (`v3`, Jan 21, added `compound_with_extra`), deployed by `0x9bd84e61...`.  
**Shared Config:** `GlobalConfig` (`0xad0c222b5bfe63b50f31fee194bab69b636ffb70556053bc42234d8734ef280e`, `global_emergency = false`).

### 6.1 Complete Live 8-Pool Staking, APR & Active-Staker Matrix (Decoded at `0 SU`)

Walking every `StakePool` object **and every single `UserStake` dynamic field** inside all 8 `stakes` tables proved a critical operational distinction: while historical table entries total `2,456` across `970` unique wallets (because zero-balance rows remain in Move `Table`s after users unstake), **currently active non-zero positions total `917` across `676` deduplicated unique staker wallets**!

| # | Farm Pair (`Stake → Reward`) & Object ID | Lockup | Staked Quantity | Live Value (`$` / `IOTA` eq.) | Live On-Chain APR | Active Stakers (`Hist.`) | Top-1 Share | Unclaimed Reward Vault | Schedule Ends (UTC) | Harvests AT (`30D`) |
|---:|---|---|---:|---:|---:|---:|---:|---:|---|---:|
| **1** | **`vIOTA` Single → `$TLN`**<br>`0xa0d728ff...8df9` | Flex (`0d`) | `3,172,275.06 vIOTA` (`28.3%` of `vIOTA`!) | **`$80,057.00`**<br>(`3,477,715 IOTA`) | **`4.16%`** *(+`~10.7%` LST = `~14.9%`!)* | `77` (`484`) | `20.8%` | `79,070.6 TLN` (`$209.22`) | `2027-01-10` | `10,441` (`322`) |
| **2** | **`Pools stIOTA/vIOTA` LP → `$TLN`**<br>`0x366c579c...8962` | Flex (`0d`) | `96.6%` of Pools LP (`133.9k` LP) | **`$7,149.37`**<br>(`310,572 IOTA`) | **`5.19%`** | `11` (`70`) | `44.4%` | `13,351.8 TLN` (`$35.33`) | `2027-01-31` | `2,608` (`83`) |
| **3** | **`$TLN` 180-Day Lock → `$TLN`**<br>`0x3d1083db...5d86` | **`180d`** | **`2,646,561.12 TLN`** (`48.5%` of `$TLN`!) | **`$7,001.68`**<br>(`304,156 IOTA`) | **`23.71%`** | **`520`** (`639`) | `16.5%` | `47,805.8 TLN` (`$126.49`) | `2027-01-10` | **`28,997`** (`553`) |
| **4** | **`FORGE vIOTA/USDT0` LP → `$TLN`**<br>`0x99b74e97...7c80` | Flex (`0d`) | `96.7%` of FORGE LP (`333.6` LP) | **`$3,392.69`**<br>(`147,380 IOTA`) | **`18.97%`** *(+`3.02%` AMM = **`21.99%`**!)* | `29` (`44`) | `30.6%` | `22,642.3 TLN` (`$59.91`) | `2027-01-17` | `1,295` (`252`) |
| **5** | **`Pools vIOTA/TLN` LP → `$TLN`**<br>`0x9768c2d4...a664` | Flex (`0d`) | `98.4%` of Pools LP (`126.8k` LP) | **`$2,099.69`**<br>(`91,211 IOTA`) | **`17.11%`** | `51` (`122`) | `20.5%` | `15,815.8 TLN` (`$41.85`) | `2027-01-19` | `7,011` (`365`) |
| **6** | **`$TLN` Flexible → `$TLN`**<br>`0x36da8ff5...5969` | Flex (`0d`) | `314,725.80 TLN` | `$832.63`<br>(`36,170 IOTA`) | `1.61%` | `88` (`636`) | **`79.2%`** | `14,848.4 TLN` (`$39.29`) | `2029-07-07` | `6,473` (`22`) |
| **7** | **`$TLN` Flexible → `IOTA`**<br>`0x14d6e2e3...3e88` | Flex (`0d`) | `248,305.79 TLN` | `$656.91`<br>(`28,537 IOTA`) | **`4.15%`** *(real `IOTA` yield!)* | `100` (`281`) | `20.8%` | `167.4 IOTA` (`$3.85`) | `2027-02-05` | `3,221` (`159`) |
| **8** | **`$TLN` Flexible → `vIOTA`**<br>`0xe3046644...674a` | Flex (`0d`) | `212,151.67 TLN` | `$561.26`<br>(`24,382 IOTA`) | **`4.09%`** *(real `vIOTA` yield!)* | `41` (`180`) | `31.3%` | `58.7 vIOTA` (`$1.48`) | `2027-01-12` | `2,968` (`102`) |
| — | **ALL 8 LIVE FARMS** | — | **`3.42M TLN` + `3.17M vIOTA` + `3` LPs** | **`$101,751.23`**<br>(`4,420,123 IOTA`) | **`1.61%–23.71%`** | **`676` dedup**<br>(`917` pos) | — | **`$517.35`** | **7/8 expire Jan–Feb 2027** | **`63,014`** (`1,858`) |

### 6.2 Three Sharp Farming Hub Findings `[TIER 1 — PROVEN ON-CHAIN]`

1. **`62.73%` of All `$TLN` Supply Is Staked (`48.5%` Hard-Locked for 180 Days!):** Across the 4 single-sided `$TLN` pools, users hold **`3,421,744.38 TLN` (`$9,052.48`)** staked — **`62.73%`** of the live `5,455,141.99 TLN` supply, led by `520` active stakers in the 180-day lock pool (`2,646,561 TLN`).
2. **Nearly 100% of Incentivized LP Liquidity Lives Inside TokenLabs' Farms:** **`96.7%`** of FORGE `vIOTA/USDT0` LP, **`96.6%`** of Pools `stIOTA/vIOTA` LP, and **`98.4%`** of Pools `vIOTA/TLN` LP are staked directly in these farms — proving TokenLabs' `$TLN` emissions actively subsidize liquidity on **both** its own AMM and Pools Finance!
3. **All-Time Rewards Paid & Jan 2027 Renewal Horizon:** Across **`63,014` harvest events** (`37,615` `harvest`, `21,273` `stake`, `4,993` `unstake`, `4,917` `compound_with_extra`, `903` `compound`, `169` `deposit_reward_coins`, `383` `update_pool_duration`), farmers have harvested **`1,816,575.99 TLN` + `4,275.64 IOTA` + `4,026.28 vIOTA`**. Seven of the 8 farms have current reward schedules expiring between **`2027-01-10` and `2027-02-05`** (standard monthly top-up cadence by operator `0x55556790...` — worth surfacing as a live countdown pill in our UI!).

---

## 7. Subsystems D–H: `vIOTA` LST, `$TLN` Tokenomics, `simple_payment` Burn Engine, FORGE Airdrop & Pre-Launch NFT Marketplace `[TIER 1 — PROVEN ON-CHAIN]`

### 7.1 `vIOTA` Liquid Staking (`0xe4abf8b6...` / `0x6ab984df...`) — Live Dec 30 Refresh
- **Live State (`NativePool` `0xb435fa61...`, `Metadata` `0xb45b32d8...`):** `total_staked = 11,857,728.52 IOTA`, `total_rewards = 413,794.63 IOTA`, `collected_rewards = 0`, `pending = 0` → **`12,271,523.15 IOTA` (`$282,490.46`)** backing **`11,193,743.23 vIOTA`** → live intrinsic rate **`1.096284 IOTA / vIOTA`** (`base_reward_fee = 5.0%`, `paused = false`).
- **3-Validator Delegation Split (Live Dec 30):** `100.0%` delegated to strictly **3 validators** out of 15 configured slots:
  1. **`TokenLabs.Network` (self-delegated!):** `6,000,000.00 IOTA` (**`50.60%`**, pinned at on-chain `validator_cap_base = 6,000,000 IOTA`)
  2. **`DLT.GREEN`:** `3,000,000.00 IOTA` (`25.30%`)
  3. **`Nightly`:** `2,857,728.52 IOTA` (`24.10%`)

### 7.2 `$TLN` Tokenomics & `simple_payment` 80%-Burn Engine (`0xb63c0471...` + `0xaa560ead...`)
- **Live Supply & Security Parameters (`Treasury` `0xe563b788...`, `AdminState` `0x0ed5fd47...`):**
  - **Live Total Supply:** **`5,455,141.9853 TLN`** (**`$14,434.31` FDV** at `$0.002646/TLN`). Note: `TreasuryCap` is wrapped inside `Treasury.cap`, so `iotax_getTotalSupply` fails — collectors MUST read `Treasury` object `0xe563b788...` directly (`0 SU`)!
  - **On-Chain Guardrails:** `global_pause = false`, `blacklist.size = 0`, `freezers.size = 0`, `minters.size = 1`, and a smart-contract **`00:00–02:00 UTC` daily minting window** (`minting_start_hour_utc = 0`, `minting_end_hour_utc = 2`).
- **Exact `0.000086 TLN` Supply Proof:**
  - `tln_token::TokensMinted` (`755,414` mints across `1,691` daily batch TXs, `2025-08-01..2026-12-29`; `225,000 TLN` in trailing 30D ≈ `7,500 TLN/day`): **`+5,551,975.0528 TLN`**
  - `tln_token::TokensBurned` (`65` direct burns, `2025-08-01..2026-09-23`): **`-92,783.9474 TLN`**
  - `simple_payment::burn_pending` (`TX BjCnARm...`, `2025-11-07`): **`-4,049.1200 TLN`**
  - **Calculated Supply:** **`5,455,141.9854 TLN`** vs. **Live `TreasuryCap` Supply:** **`5,455,141.9853 TLN`** (`0.000086 TLN` rounding residual!).
  - **Total Burned All-Time:** **`96,833.0674 TLN`** (`1.74%` of minted), PLUS **`321.8240 TLN`** sitting live in `PaymentState.pending_burn` awaiting the next `burn_pending()` call!
- **`simple_payment` (`0xaa560ead...`, `PaymentState` `0xa9c53fb8...`) Audit:**
  - **`813` `PaymentMade` events** (`2025-10-22` → `2026-12-04`; `8` in 30D) from **`122` unique payers**, totaling **`5,463.6800 TLN`** paid (`burn_percentage = 80%` → `4,370.9440 TLN` allocated to burn, `1,092.7360 TLN` allocated to treasury receiver `0x55556790...` of which `1,012.2800 TLN` was withdrawn in `2` `ResidualWithdrawn` TXs and `80.4560 TLN` remains live alongside `321.8240 TLN` pending burn = `402.2800 TLN` live balance!).
  - **Payment Denominations:** `1.0 TLN` (`398` payments), `20.0 TLN` (`252` payments), `0.01 TLN` (`128`), `0.1 TLN` (`24`), `2.0 TLN` (`11`). Only `1 / 122` payers published a Move package on the same day, confirming `simple_payment` is TokenLabs' general-purpose `$TLN` micro-fee & 80%-burn payment rail (platform utilities/campaigns/services) rather than strictly on-chain Move publishing.

### 7.3 FORGE Airdrop Tool (`0x49efa5da...`)
- Published `2026-06-01` by Deployer #3 (`0x89a5f5df...`), single stateless module `airdrop::airdrop_equal`.
- Executed **`99` TXs** emitting **`92` `AirdropExecuted` events** (`2026-06-01` → `2026-06-18`; `0` in 30D) from **`20` unique senders**, delivering **`14,810` equal-share token distributions** across `15+` FORGE memecoins — led by `VKT` (`13` batches), `TANGLECAT` (`12`), `TEGO` (`12`), `VALDEIOTA` (`10`), `CWIO` (`6`), `KTSL` (`6`), and `3` batches each for `CREMAET`, `MRR`, `ALIE`, `TWIN`, `SLM`, `CFB`, `TI`, `GEN`, and `CLOUD`.

### 7.4 Pre-Launch NFT Marketplace (`0x3279182b...` → `0x185fac98...`, `v1–v6`)
- Deployed `2026-09-03` across `6` rapid upgrades (`16:44Z` → `20:51Z`) by Deployer #4 (`0x6f5dab30...`), exposing `kiosk_market`, `marketplace`, `nft_factory`, and `primary_sale`.
- **Live Shared Objects (`0 SU`):**
  - `Marketplace` (`0x2f5aae79...`): `fee_bps = 200` (`2.0%`), `fees = 0.00002 IOTA`, `paused = false`
  - `NftFactory` (`0x7577b832...`): `collection_fee = 1,000 IOTA`, `mint_fee = 0.01 IOTA`, `fees = 0.13 IOTA`, `paused = false`
  - `PrimaryMarket` (`0x35eebeae...`): `fee_bps = 200` (`2.0%`), `paused = false`
- **On-Chain Status:** Strictly **`19` QA/setup TXs on `2026-09-03`** (`4` `primary_sale::mint_and_transfer`, `2` `list`, `2` `nft_factory::mint_and_transfer`, `1` `buy_and_transfer`, `1` `cancel_and_transfer`, plus init/fee-config calls) and **`0` TXs since `2026-09-03`**, aligning 100% with `tokenlabs.network`'s `publicEnabled: false` flag (`#130`). Surface honestly as **`Pre-Launch / QA Only`** — never inflate active DeFi counts with it!

---

## 8. Net Unduplicated TVL Reconciliation Table `[TIER 1 — PROVEN ON-CHAIN]`

To prevent the classic DeFi analytics mistake of counting the same `vIOTA` twice (once in `NativePool`, again inside a farm or AMM pool) or stealing Pools Finance's LP TVL into TokenLabs, our collector and UI must report **both** per-subsystem Gross Locked Value and **Net Unduplicated TokenLabs Protocol TVL**:

| Component | Gross Value (`USD`) | Gross (`IOTA` eq.) | Counted in Net TokenLabs TVL? | Exact Accounting Rationale |
|---|---:|---:|---|---|
| **1. `vIOTA` Liquid Staking (`NativePool`)** | **`$282,490.46`** | `12,271,523.15` | **YES (`100%`: `$282,490.46`)** | Core underlying staked `IOTA` + accrued rewards |
| **2. FORGE AMM `vIOTA/USDT0` (`0x0f849c77...`)** | `$3,507.03` | `152,347.00` | **PARTIAL (`$1,749.93` `USDT0` leg)** | `69,625 vIOTA` (`$1,757.10`) already counted in Row #1 |
| **3. FORGE AMM `SLM/IOTA` (`0xa3a01599...`)** | `$469.24` | `20,383.80` | **YES (`100%`: `$469.24`)** | Native `IOTA` + graduated `SLM` pair |
| **4. FORGE Bonding Curves (`85` active)** | `$347.61` | `15,100.52` | **YES (`100%`: `$347.61`)** | Live `IOTA` locked inside active bonding curves |
| **5. TLN Single-Staking (`4` pure `$TLN` farms)** | **`$9,052.48`** | `393,244.14` | **YES (`100%`: `$9,052.48`)** | `3,421,744.38 TLN` native governance/utility staking (`62.7%` of supply) |
| **6. `vIOTA` Single-Sided Farm (`0xa0d728ff...`)** | `$80,057.00` | `3,477,714.80` | **NO (`$0` net — overlap)** | `3,172,275 vIOTA` already backed by Row #1 (`NativePool`) |
| **7. FORGE `vIOTA/USDT0` LP Farm (`0x99b74e97...`)** | `$3,392.69` | `147,380.10` | **NO (`$0` net — overlap)** | `96.7%` of Row #2 LP tokens already counted above |
| **8. Pools Finance LP Farms (`stIOTA/vIOTA` + `vIOTA/TLN`)** | `$9,249.06` | `401,783.50` | **NO (`$0` net — Pools TVL)** | Underlying reserves sit inside Pools Finance AMM pools |
| **9. Unclaimed Farm Rewards Vault (`8` farms)** | `$517.35` | `22,473.94` | *Disclosed separately* | Pending rewards awaiting farmer harvest (`TLN`/`IOTA`/`vIOTA`) |
| **NET UNDUPLICATED TOKENLABS PROTOCOL TVL** | **`$294,109.72`** | **`12,776,269.55`** | **`100%` Zero-Overlap Total** | **`+$13.4k` above DefiLlama's `$280.7k` + full `$101.8k` Farm / `$4.0k` AMM / `86`-token visibility!** |

*(External infrastructure note: TokenLabs also operates the `TokenLabs.Network` validator holding `50,772,147.88 IOTA` total native stake — of which `6,000,000.00 IOTA` is `vIOTA`'s self-delegation and `44,772,147.88 IOTA` is external native validator delegation, kept strictly distinct from DeFi protocol TVL.)*

---

## 9. Battle-Tested `0 SU` Live Collector Blueprint (`pipeline/collectors/tokenlabs_live.py`) & Registry Patch

### 9.1 Live-Verified Zero-SU RPC/GraphQL Execution Plan (Tested on `2026-12-30`!)

We live-tested every single RPC & GraphQL call required for `@infra-macro-forensics` to build `pipeline/collectors/tokenlabs_live.py` at **`0 SU` (`~1.5–3.0` seconds total wall-clock!)**:

1. **Step 1 — Batched Core Shared-Object Read (`1` RPC call, verified `145 ms`, `0 SU`):**
   Call `iota_multiGetObjects([CORE_21_OBJECTS, {"showType": True, "showContent": True}])` covering:
   - `vIOTA` `NativePool` (`0xb435fa61...`) & `Metadata` (`0xb45b32d8...`)
   - FORGE AMM `GlobalRegistry` (`0xe60618bb...`) + Pools (`0x0f849c77...`, `0xa3a01599...`)
   - FORGE Launchpad `GlobalFactory` (`0xac2fa236...`)
   - TLN Farming Hub `GlobalConfig` (`0xad0c222b...`) + all `8` `StakePool` objects (`0x99b74e97...`, `0x366c579c...`, `0x3d1083db...`, `0xa0d728ff...`, `0x36da8ff5...`, `0x9768c2d4...`, `0x14d6e2e3...`, `0xe3046644...`)
   - `$TLN` `Treasury` (`0xe563b788...`, reading `cap.fields.total_supply.fields.value`) & `AdminState` (`0x0ed5fd47...`)
   - `simple_payment` `PaymentState` (`0xa9c53fb8...`)
   - Pre-Launch Marketplace (`0x2f5aae79...`, `0x7577b832...`, `0x35eebeae...`)
2. **Step 2 — Auto-Discovery of Any New FORGE AMM Pools or TLN Farms (`1` GraphQL call, verified `97 ms`, `0 SU`):**
   Query `objects(filter: {type: "0xf1b6e1fb...::pool::Pool"})` and `objects(filter: {type: "0xb6200217...::stake::StakePool"})` in one combined GraphQL document so any newly graduated memecoin pool or newly launched farm is discovered automatically without hardcoding!
3. **Step 3 — Complete Live FORGE Bonding-Curve Census (`~12` RPC calls, `~1.2 s`, `0 SU`):**
   - Walk `iotax_getDynamicFields("0xac2fa236439e4093e485ff73aa3e87423be6d87b8ddc77c5d07a411b3375a348")` (`430` dynamic fields = `5` keys × `86` tokens → `9` pages of 50), filter strictly to `TokenStateKey<T>` and `IotaPoolKey<T>` (`172` IDs → `4` batched `iota_multiGetObjects` calls!), plus `iotax_getDynamicFields("0x35cd2c9ed25c008fefea6c5d6b930a5c05a1a750dce83e55213456a249c256ed")` (`3` curve tiers).
   - Cache static `iotax_getCoinMetadata` by `coin_type` (or resolve only for Top-25 by reserve + any new `coin_type` not yet cached!).
4. **Step 4 — Live `vIOTA` Validator Split & Trailing-30D FORGE AMM Swaps (`~14` RPC calls, `~1.0 s`, `0 SU`):**
   - Walk `ValidatorSet.vaults` dynamic fields on `NativePool` (`1` call + `1` multiGet) for the live 3-validator split.
   - Paginate `iotax_queryEvents({"MoveEventType": "0xf1b6e1fb384d4d308aa97722066ab93a801b071552ca647c2f4504c2928079cb::pool::Swap"}, cursor, 50, True)` stopping as soon as `timestampMs < now_ms - 30*86400*1000` (`~13` pages = `613` 30D swaps, live-verified `325 ms`/page!) → yields **exact live 30D FORGE AMM swap count, USD/`IOTA` volume, 30D LP fees, 30D APR, Vol/TVL, and daily 30D swap chart at `0 SU`!**
5. **CRITICAL RPC PRUNING CAVEAT FOR `@infra-macro-forensics` (Live-Verified!):**
   - `iotax_queryEvents` on `https://api.mainnet.iota.cafe` prunes events older than ~`90–120` days (`TokenCreated` returned only `1` event from Sep 28; `GraduationExecuted` from Jun 8 returned `0`).
   - **Solution:** Use `0 SU` RPC/GraphQL for **100% of live TVL, reserves, all 86 bonding-curve states, all 8 farm APRs/active stakers, `$TLN` live supply, `PaymentState`, AND trailing-30D FORGE AMM swaps**; pair it with a lightweight optional **Sentio SQL rollup (~`15k SU`/run — `0.0075%` of free tier)** for full Genesis-to-present historical volumes, all-time 86-token swap leaderboard, and 17-month daily activity series (with graceful fallback to the last verified baseline when `SENTIO_API_KEY` is absent!).
6. **Optional Active-Staker Walk Optimization:** Walking all `2,456` `UserStake` rows across the `8` farms takes `~50` RPC pages (`~4s`); run it via `ThreadPoolExecutor(max_workers=4)` (`~1.2s`) to keep exact live `active_nonzero_stakers` (`676` deduped) fresh every snapshot!

### 9.2 Recommended `snapshot.json` Key Schema (`tokenlabs_ecosystem`)

```json
{
  "as_of_utc": "2026-12-30T00:05:00Z",
  "spot_prices": {
    "iota_usd": 0.02302,
    "viota_rate_iota": 1.096284,
    "viota_usd": 0.025236,
    "tln_usd": 0.002646,
    "tln_iota": 0.114925
  },
  "tvl_summary": {
    "net_unduplicated_usd": 294109.72,
    "net_unduplicated_iota_eq": 12776269.55,
    "viota_lst_usd": 282490.46,
    "viota_lst_iota": 12271523.15,
    "forge_amm_gross_usd": 3976.27,
    "forge_curves_usd": 347.61,
    "forge_curves_iota": 15100.52,
    "tln_single_staking_usd": 9052.48,
    "tln_farming_hub_gross_usd": 101751.23,
    "farm_unclaimed_rewards_usd": 517.35
  },
  "activity_summary": {
    "packages_tracked": 18,
    "all_time_txs": 89331,
    "txs_30d": 3638,
    "txs_7d": 795,
    "wallets_all_time": 1326,
    "wallets_30d": 212,
    "wallets_7d": 101,
    "comp_gas_all_time_iota": 688.4556,
    "net_gas_all_time_iota": 1660.456,
    "by_subsystem": [],
    "human_vs_bot_30d": [],
    "daily_unified": []
  },
  "forge_amm": { "pools": [], "hybrid_router_pools_finance_context": {} },
  "forge_launchpad": {
    "factory_id": "0xac2fa236439e4093e485ff73aa3e87423be6d87b8ddc77c5d07a411b3375a348",
    "total_tokens": 86,
    "graduated_count": 1,
    "abandoned_deposit_packets": 18,
    "live_reserve_iota": 15100.52,
    "total_volume_iota": 196411.93,
    "total_volume_usd": 10344.55,
    "fees_earned_iota": 3714.0143,
    "unclaimed_fees_iota": 247.6371,
    "curves": [],
    "monthly_cadence": [],
    "top_tokens": []
  },
  "tln_farming_hub": {
    "active_staker_wallets_dedup": 676,
    "active_positions": 917,
    "historical_staker_wallets": 970,
    "tln_staked_share_of_supply_pct": 62.73,
    "pools": []
  },
  "tln_token_and_burn": {
    "live_supply_tln": 5455141.9853,
    "total_minted_tln": 5551975.0528,
    "total_burned_tln": 96833.0674,
    "pending_burn_tln": 321.824,
    "simple_payment_count": 813,
    "simple_payment_burn_pct": 80,
    "airdrop_batches": 92,
    "airdrop_recipients": 14810
  },
  "nft_marketplace_prelaunch": {
    "public_enabled": false,
    "versions": 6,
    "qa_txs_all_time": 19,
    "fee_bps": 200
  }
}
```

### 9.3 Exact `registry/entities.yaml` Additions for `@infra-macro-forensics` & `@architect`

Under `id: "tokenlabs"`, add:
- **2 new `deployers`:**
  - `0x89a5f5df176776170e46525f8cf8b87beabf9582d8013d6b5c6e72d42964477e` (FORGE AMM v1, Launchpad v1, Airdrop v1)
  - `0x6f5dab302061f9db95f4d6dbbf0e25cceb2b38cb482b56bc0b00e633c44ce546` (Pre-Launch NFT Marketplace v1–v6; note: do **NOT** set `tracking_mode: by_deployer` because this contractor also deployed third-party `0xf603fd31...::bank`!)
- **10 missing `packages`:**
  - `0xaa560ead3f1c756ac896b44585de0435e9761b8aeaf6cd6c9bf9a4fe8cec332b` (`v1`, `simple_payment_burn_gateway`, modules: `["simple_payment"]`)
  - `0xaf720252ba0238e4b2c98746b8d8d571f79634728d09defea0920a1a9fd8f799` (`v2`, `tln_farming_hub_v2`, modules: `["stake", "stake_config", "stake_entries"]`)
  - `0x0559c5bdc95da6b4e1c77d8514ba35fc7d95e2797227538583a57bd0262f5674` (`v2`, `forge_amm_v2`, modules: `["pool"]`)
  - `0x49efa5dae3e67b8cdd5cdfd557bbac5d4043a712e476c9d8f2ef4179ef7b755e` (`v1`, `forge_airdrop`, modules: `["airdrop"]`)
  - `0x3279182b382ba71653a2ae08b107704929d5dc9b553dc8dd574406b64855db8e` (`v1`, `nft_marketplace_prelaunch_v1`)
  - `0x8082c29a8a2b68f8c388547e56ed51470a4d4da629e7e22f5d53d814f95f4404` (`v2`, `nft_marketplace_prelaunch_v2`)
  - `0xd00c3a4a7b60ef0f0699554f201c0659dc79a027d99ef007104cabf380f36aa0` (`v3`, `nft_marketplace_prelaunch_v3`)
  - `0xb7b9737d73bc068096f9fe66eabd3b47ba3b7aa1ab3a41ff0dd3988f880caa0d` (`v4`, `nft_marketplace_prelaunch_v4`)
  - `0xf1c9c54ad098a969ce851e2cd2223c6e946325933096ca3ab6b7b7dd4d37870c` (`v5`, `nft_marketplace_prelaunch_v5`)
  - `0x185fac98d160856f7910daeef8026a4181937c239db0721f0a9a34151da0f1ef` (`v6`, `nft_marketplace_prelaunch_latest`)
- **Key `shared_objects`:** `native_pool` (`0xb435fa61...`), `viota_metadata` (`0xb45b32d8...`), `forge_amm_registry` (`0xe60618bb...`), `forge_factory` (`0xac2fa236...`), `tln_stake_config` (`0xad0c222b...`), `tln_treasury` (`0xe563b788...`), `tln_admin_state` (`0x0ed5fd47...`), `simple_payment_state` (`0xa9c53fb8...`), `prelaunch_marketplace` (`0x2f5aae79...`), `prelaunch_nft_factory` (`0x7577b832...`), `prelaunch_primary_market` (`0x35eebeae...`).
