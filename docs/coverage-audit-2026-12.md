# IOTA Analyzer — Deep On-Chain & Dashboard Coverage Audit (December 2026)

**Audit Date:** 2026-12-22 UTC (Complete UTC Day Cutoff: `2026-12-21`, plus partial `2026-12-22` scan through `18:06 UTC`)  
**Network:** IOTA Rebased Mainnet (`iota-mainnet`, Genesis `2025-05-05`)  
**Methodology:** Read-only Sentio ClickHouse SQL (`iota.transactions`, `iota.move_calls`, `iota.balance_changes`, `iota.object_changes`), live IOTA Mainnet JSON-RPC (`api.mainnet.iota.cafe`), and GraphQL (`graphql.mainnet.iota.cafe`). Total Sentio audit compute cost: **195,533 SU** (~0.098% of the 200M SU/month free tier).  
**Unit Invariant:** All native token quantities are expressed strictly in **`IOTA`** (never sub-unit aliases or metric-prefixed multiples).

---

## Executive Summary

IOTA Analyzer already delivers the most rigorous, transparent attribution of IOTA Rebased Mainnet activity available publicly — clearly separating zero-fee Consensus housekeeping from fee-paying Programmable Transaction Blocks (**PTBs** — IOTA Move's atomic user transactions that can bundle multiple smart-contract calls into one transaction), resolving multi-version Move upgrade lineages, and isolating shared-rail enterprise tenants without double-counting.

However, this live **2026-12-22** audit uncovered **four high-impact findings** that materially affect today's dashboard accuracy:

1. **CRITICAL (P0) — REAL Markets Hard Upgrade Cutover (`v4`–`v7`) on Dec 16–17, 2026:**  
   REAL Markets upgraded both its Primary and Secondary perpetuals orderbooks through four Move package versions (`v4`–`v7`) plus new companion oracle/math packages on **Dec 16–17**. On **Dec 18–21**, the old registered `v1`–`v3` packages dropped to **0 TX/day**, while **`4,877,348 TX`** (`7,496.73 IOTA` gas burned across Dec 16–21 complete UTC days) spilled into the unattributed `DeFi, Bridge & Native` fallback bucket.  
   - **Under current `registry/entities.yaml` (before adding `v4`–`v7`):** 30D known-project attribution drops to **`85.38%`** of fee-paying PTBs (**`3.92%`** of non-HFT PTBs), and refreshing `snapshot.json` without updating REAL Markets would create a **fake 30× spike** in `DeFi, Bridge & Native` (~1.25M TX/day).
   - **After adding REAL Markets `v4`–`v7` + companions (True Structural Coverage):** Known named projects immediately recover to **`99.74%`** of 30D fee-paying PTBs (**`99.87%`** of gas burned), **`99.40%`** of 90D PTBs (**`99.69%`** of gas), and **`70.93%`** of all-time PTBs (**`82.74%`** of gas). Excluding HFT, known projects + shared frameworks + Native L1 Core account for **`78.14%`** of 30D non-HFT PTBs (`19.88%` is the single `anchor` flash-borrow bot, and **only `1.98%` = `5,746 TX`** across the entire mainnet is other unattributed 3rd-party Move contracts — of which `4,428 TX` is the `arena` gaming contract, leaving just **`1,318 TX` = `0.45%`** long tail!).
2. **PROVEN VERDICT ON `0x2c906c6d...` (`25.10M IOTA` in `Cluster U1`):**  
   **100% IOTA Foundation Operations / Ecosystem Treasury — NOT a CEX Sweep Buffer.** Eight independent on-chain proofs (including directly funding the official IOTA Foundation validator registration `validator.r.mainnet.iota.cafe` / `iotafoundation.png`, funding the official IOTA Foundation Move framework deployer `0x56afb2ed...` in its very first outbound TX, topping up Stardust Vesting Vault #2, funding the IF onboarding sponsor `0x855ded9c...`, Salus v2 sponsor `0x2cbd3628...`, GiveRep reward pools, and the Dec 16 `gate` contract, with **0 external gas sponsorships** and one-way withdrawals from **both** Cluster U1 and Cluster U4) definitively prove misclassification. Leaving it in `Cluster U1` inflates tracked CEX reserves by **+25.10M IOTA** and corrupts Cluster U1 netflow accounting.
3. **Shared-Rail Enterprise Attribution Is Already 98.8%–99.9% Complete (and 100% Solvable on Audit Trails & Hierarchies):**  
   - `IOTA Identity v2`: **`99.87%`** all-time / **`99.96%`** 30D attributed.
   - `IOTA Notarization`: **`98.78%`** all-time / **`99.00%`** 30D attributed (99.5% of the unattributed residual comes from just **two** wallets: a Jan 2026 LoRaWAN `TTN-ORACLE` burst of `5,711 TX` and an ongoing opaque `sha256` anchor wallet `0x29038291...` at `~33 TX/day`).
   - `IOTA Audit Trails` (`76.09%` → **`100.00%` solvable**): all 11 "unattributed" Aug 2026 TXs (`0x5a049646...`) carry `globalAssetId: 2602241123456` (Siemens / ifak Magdeburg TrustPass!).
   - `IOTA Hierarchies` (`70.97%` → **`100.00%` solvable**): all 18 "unattributed" Apr 2026 TXs (`0xf67025a4...`) carry `laketoba.seedlot.io` (**Seedlot**!).
4. **CEX Custody Rotation Blind Spot Exposed Live (Dec 15, 2026):**  
   Named Verified CEX tracked balances fell from `60.02M IOTA` (`1.25%` circ.) on Dec 14 to **`33.92M IOTA` (`0.71%` circ.)** on Dec 22. Tracing the Dec 15 `-20,000,000 IOTA` drop revealed a two-hop rotation from KuCoin #1 → KuCoin #2 → brand-new untracked wallet `0xe333663e52ee...` (`20.00M IOTA`, #14 largest liquid wallet on IOTA). Static Proof-of-Reserves (**PoR**) wallet lists miss exchange cold-wallet rotations immediately unless paired with automated large-outflow rotation flags.

---

## 1. Quantitative Mainnet Attribution Coverage (30D, 90D, ALL)

> **Scope & Definitions:** All windows below cover strictly **complete UTC days** ending **`2026-12-21`** (`30D` = `2026-11-22..2026-12-21`; `90D` = `2026-09-23..2026-12-21`; `ALL` = Genesis `2025-05-05..2026-12-21`). Partial UTC day `2026-12-22` (through `18:04 UTC`: `2,174,893` total TX, `1,250,491` fee-paying PTBs, `2,469.51 IOTA` gas burned) is isolated and excluded from window ratios, matching IOTA Analyzer's Complete UTC Day invariant.
>
> **Important Methodological Clarification (`Native L1 Core` vs. `Unattributed 3P Move`):** Currently, `pipeline/fetch_snapshot.py` places every fee-paying PTB that is not HFT, Real-World, or an IOTA Framework into `defi_bridge_native`, and then dumps everything outside tracked DeFi contracts into one black-box residual (`"Native Transfers, Staking & Unattributed Apps"`). Below, we split that residual cleanly into:
> - **Native L1 Core Only:** Pure `IOTA` transfers (no Move call), validator staking (`0x3::iota_system`), timelock/coin framework calls (`0x1`/`0x2`), native Stardust compatibility (`0x107a`), and contract publish/upgrade transactions. These are *known native L1 operations*, not mystery dApps.
> - **Unattributed 3rd-Party Move Packages:** PTBs calling at least one non-core Move package not in `registry/entities.yaml` — further separated into (i) the single `anchor` flash-borrow bot (`0x1b33a3cf...`), (ii) 12 dead 2025–2026 NFT-mint/spam-to-earn farming contracts, and (iii) all other unattributed 3rd-party Move packages.

### 1.1 Headline Coverage Comparison: Current Registry (with Dec 16–17 Drift) vs. Post-Fix Structural Coverage

| Coverage Metric | 30D Current Registry | **30D Post-RM-v7 Fix** | 90D Current Registry | **90D Post-RM-v7 Fix** | ALL Current Registry | **ALL Post-RM-v7 Fix** |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| **Total Mainnet TX** (incl. 0-fee Consensus) | 90,686,848 | 90,686,848 | 226,409,284 | 226,409,284 | 1,141,418,470 | 1,141,418,470 |
| **Consensus / System Noise (`0 IOTA` fee)** | 56,740,488 (`62.57%`) | 56,740,488 (`62.57%`) | 169,946,959 (`75.06%`) | 169,946,959 (`75.06%`) | 1,059,640,644 (`92.84%`) | 1,059,640,644 (`92.84%`) |
| **Fee-Paying PTBs (100% Economic Activity)** | 33,946,360 (`37.43%`) | 33,946,360 (`37.43%`) | 56,462,325 (`24.94%`) | 56,462,325 (`24.94%`) | 81,777,826 (`7.16%`) | 81,777,826 (`7.16%`) |
| **Total Computation Gas Burned (`IOTA`)** | `67,226.80 IOTA` | `67,226.80 IOTA` | `111,635.46 IOTA` | `111,635.46 IOTA` | `138,106.45 IOTA` | `138,106.45 IOTA` |
| **Known Named Projects — % of Total TX** | `31.96%` | **`37.34%`** | `22.64%` | **`24.79%`** | `4.65%` | **`5.08%`** |
| **Known Named Projects — % of Fee-Paying PTBs** | `85.38%` | **`99.74%`** | `90.77%` | **`99.40%`** | `64.96%` | **`70.93%`** |
| **Known + Frameworks + Native Core — % of PTBs** | `85.45%` | **`99.81%`** | `90.90%` | **`99.54%`** | `66.43%` | **`72.40%`** |
| **Known Named Projects — % of Total Gas Burned** | `88.71%` | **`99.87%`** | `92.98%` | **`99.69%`** | `77.31%` | **`82.74%`** |
| **Non-HFT Fee-Paying PTBs (count)** | 5,167,200 | **289,852** | 5,836,871 | **959,467** | 31,132,729 | **26,255,325** |
| **Known Named Projects — % of Non-HFT PTBs** | `3.92%` | **`69.96%`** | `10.68%` | **`64.94%`** | `7.96%` | **`9.44%`** |
| **Known + Frameworks + Native — % of Non-HFT PTBs** | `4.38%` | **`78.14%`** | `11.94%` | **`72.64%`** | `11.83%` | **`14.03%`** |
| **Unattributed 3P Move — % of Non-HFT PTBs** | `95.62%` | **`21.86%`** | `88.06%` | **`27.36%`** | `88.17%` | **`85.97%`** |
| **Unattributed 3P Move *excl. `anchor` bot & 12 dead farms* — % of Non-HFT PTBs** | `94.50%` | **`1.98%`** (`5,746 TX`) | `83.72%` | **`0.97%`** (`9,287 TX`) | `29.79%` | **`0.62%`** (`163,476 TX`) |

### 1.2 Full Mutually-Exclusive Strata Breakdown (Post-RM-v7 Fix, Complete UTC through 2026-12-21)

Every fee-paying PTB belongs to **exactly one** stratum (zero double-counting; strata sum to `100.00%` of PTBs and gas):

| Mutually-Exclusive PTB Stratum | 30D TX | 30D % PTB | 30D % Non-HFT | 30D Gas (`IOTA`) | 90D TX | 90D % Non-HFT | ALL TX | ALL % PTB | ALL Gas (`IOTA`) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **1. Known HFT Perps & Oracles** *(incl. RM v4–v7)* | 33,656,508 | `99.15%` | — | `66,907.67` | 55,502,858 | — | 55,522,501 | `67.89%` | `110,958.31` |
| **2. Known Real-World Projects** *(dedicated + shared rail + Trade Fin. + Salus v2)* | 159,554 | `0.47%` | `55.05%` | `159.55` | 520,586 | `54.26%` | 1,410,533 | `1.72%` | `1,410.58` |
| **3. Known DeFi, Bridges, NFT & Naming** | 43,233 | `0.13%` | `14.92%` | `69.16` | 102,526 | `10.69%` | 1,068,196 | `1.31%` | `1,897.21` |
| **4. Shared IOTA Frameworks** *(unattributed tenant residual)* | 2,717 | `0.01%` | `0.94%` | `2.72` | 4,081 | `0.43%` | 11,781 | `0.01%` | `11.79` |
| **5. Native L1 Core Only** *(transfers, staking, 0x1/0x2, Stardust 0x107a, publishes)* | 20,990 | `0.06%` | `7.24%` | `21.22` | 69,742 | `7.27%` | 1,193,292 | `1.46%` | `1,209.71` |
| — *Pure IOTA transfers (`empty(move_calls)`)* | *13,297* | *`0.04%`* | *`4.59%`* | *`13.31`* | *43,394* | *`4.52%`* | *925,742* | *`1.13%`* | *`928.94`* |
| — *Native Staking (`0x3::iota_system`)* | *4,123* | *`0.01%`* | *`1.42%`* | *`4.26`* | *14,273* | *`1.49%`* | *170,895* | *`0.21%`* | *`180.87`* |
| — *Stardust Compat (`0x107a`)* | *2,293* | *`0.01%`* | *`0.79%`* | *`2.31`* | *2,713* | *`0.28%`* | *9,428* | *`0.01%`* | *`10.07`* |
| — *Core `0x1`/`0x2` (timelocks, coins) + Publishes* | *1,277* | *`<0.01%`* | *`0.44%`* | *`1.34`* | *9,362* | *`0.98%`* | *87,227* | *`0.11%`* | *`89.83`* |
| **6. Unattributed: `anchor` Flash-Borrow Bot (`0x1b33a3cf...`)** | 57,612 | `0.17%` | `19.88%` | `57.61` | 253,245 | `26.39%` | 6,277,368 | `7.68%` | `6,277.41` |
| **7. Unattributed: 12 Dead 2025–2026 Mint/Spam Farms** | 0 | `0.00%` | `0.00%` | `0.00` | 0 | `0.00%` | 16,130,679 | `19.73%` | `16,130.68` |
| **8. Unattributed: All Other 3rd-Party Move Packages** | 5,746 | `0.02%` | `1.98%` | `8.87` | 9,287 | `0.97%` | 163,476 | `0.20%` | `210.77` |
| **TOTAL FEE-PAYING PTBs** | **33,946,360** | **`100.00%`** | **`100.00%`** *(289,852)* | **`67,226.80`** | **56,462,325** | **`100.00%`** *(959,467)* | **81,777,826** | **`100.00%`** | **`138,106.45`** |

**Key Takeaway on Historical "Unattributed" Traffic:**  
Previously, the `ALL` window showed `~23.6M TX` (`95.2%` of `defi_bridge_native`) in an unexplained residual. This audit accounts for **99.3% of that historical residual**:
- **`16,130,679 TX`** (`16,130.68 IOTA` gas) came from **12 dead 2025–2026 mint/spam-to-earn farming contracts** (`spam` `5.09M`, `free_nft` `1.48M`, `otterfly_1..3` `3.20M`, `aylab_1..3` `3.17M`, plus **4 newly discovered sister contracts** shutting down at the exact same `2025-12-31` cutoff: `chamillion` `1.07M`, `isla_silver` `1.06M`, `isla_gold` `1.06M`, and `aylab_2` `0x850390d6d336...` `1.05M`).
- **`6,277,368 TX`** (`6,277.41 IOTA` gas) came from the single Genesis-day `anchor` flash-borrow bot (`0x1b33a3cf...`).
- **`1,193,292 TX`** (`1,209.71 IOTA` gas) is legitimate **Native L1 Core** activity (wallet-to-wallet `IOTA` transfers, staking, timelock unlocks, Stardust migrations).
- Only **`163,476 TX`** (`0.20%` of all-time PTBs; `210.77 IOTA` gas) remains in the genuine long tail of unattributed 3rd-party Move contracts across 19.5 months.

---

## 2. Fresh Dec 14–22, 2026 On-Chain Scan

### 2.1 Breaking Finding: REAL Markets `v4`–`v7` Upgrade Cutover (Dec 16–17, 2026)

On **2026-12-16** (Secondary/staging instance, deployer `0xf038e6e9d38ab4ab6519f9d361bc1676e14adb4cf5a9312f95dc342f1ffe5290`) and **2026-12-17** (Primary production instance, deployer `0x1c2c1419c3707401c65a8a8e8407e474882822c396978c94b60592560425677e`), REAL Markets executed a full **in-place Move package upgrade** from `v3` through `v7` (verified via GraphQL `packageVersions`), simultaneously introducing a new custom mark-price/oracle architecture (`internal_source`, `mark_source`, `recipe`, `ema`, `cross`, `signer_set`) and `fixed18` `v2`.

**Daily Handoff Proof (Sentio `iota.transactions`, Dec 12–22):**

| UTC Day | Registered Old RM (`v1`–`v3`) | New RM (`v4`–`v7` + Companions) | Spilled into Unattributed (`new` excl. Pyth Lazer) | Spilled Gas (`IOTA`) |
| :--- | ---: | ---: | ---: | ---: |
| `2026-12-12` | 1,005,771 | 0 | 0 | `0.00` |
| `2026-12-13` | 1,010,071 | 0 | 0 | `0.00` |
| `2026-12-14` | 1,120,414 | 6 | 6 | `0.01` |
| `2026-12-15` | 1,157,303 | 0 | 0 | `0.00` |
| `2026-12-16` | 1,083,643 | 70,533 | 16,232 | `32.47` |
| `2026-12-17` | 412,634 | 744,500 | 542,908 | `961.77` |
| `2026-12-18` | **0** | **1,504,413** | **1,212,737** | `1,904.36` |
| `2026-12-19` | **0** | **1,445,013** | **1,153,395** | `1,786.69` |
| `2026-12-20` | **0** | **1,445,832** | **1,153,955** | `1,792.01` |
| `2026-12-21` | **0** | **1,543,998** | **1,253,512** | `2,021.21` |
| `2026-12-22` *(partial 18:06 UTC)* | **0** | **1,207,612** | **987,677** | `1,621.93` |

**Vault Continuity Check (Live RPC, 2026-12-22):**  
Because `v4`–`v7` are in-place upgrades of the original packages (`0xe92eb206...` and `0x9119cb8c...`), the shared `USDT0` collateral vaults did **not** migrate:
- Live `USDT0` Total Supply (via LayerZero OFT `0x7fdb961e...`): **`$1,730,667.02`** (up from `~$1.50M` on Dec 14).
- Primary REAL Markets `USDT0` Vault (`0xce941d91...`): **`$1,701,302.72`** (`98.30%` of all `USDT0` on IOTA Mainnet; `237` vault mutations Dec 14–22).
- Secondary REAL Markets `USDT0` Vault (`0x2e4f0f46...`): **`$3,435.00`** (`14` mutations Dec 14–22).

**Bonus Forensic Discovery — 5 Earlier Radar "Mysteries" Are All REAL Markets Companions:**  
Co-invocation and deployer checks proved that five unattributed packages appearing in the Dec 14–22 radar also belong to REAL Markets' infrastructure:
- `0x1d8982d9de4bd248f6f3c6642ea2e46356732bc9a0850e043c086b4d018fe1b1` (`soul_bound`, `139 TX` / `127` senders Dec 14–22, `886` all-time) — co-invoked with `account`, `registry`, `withdraw` (soulbound trader-account guard).
- `0x3466bbaa530cfae7ff860209cfa45451409a20f3d72e26e1ef6da55980dbb030` (`registry::AccountRegistry`, `80 TX` / `80` senders since Dec 17) — co-invoked with `account` and `soul_bound`.
- `0xf432f3588525ba4cc0ba43d68d15af51122f0a435d6a6a5bc3bdbee611edbf25` (`address_registry`, `98 TX` Dec 14–22, `414` all-time) — top caller is `real-markets-primary` deployer `0xd438aac7a34a...` (whitelist registry).
- `0xa6bc53164075d450d967a2c3742106d1960389c1a68beabea063157c118d4aa1` (`forge`, `38 TX` Dec 14–22) & `0x1cdbe72217683e08a82dfe32fcac0c13dc00fb8d74031c4fc824beadfe22d099` (`forge`, `32 TX` Dec 14–22) — **NOT TokenLabs Forge AMM**; these are Move multisig upgrade-quorum governance contracts (`propose_authorize_upgrade`, `commit_upgrade`) operated by the Primary (`0x1c2c1419...`) and Secondary (`0xf038e6e9...`) REAL Markets upgrade deployers!
- Plus wrapper action contracts `0xb3f0b6cef4b5...` (`286 TX` Dec 17–22), `0x3bed8595d3df...` (`176 TX` Nov–Dec), `0xfa2823dcbcb0...` (`90 TX` Nov–Dec), and `0x54687aea9510...` (`28 TX` Dec 17–22, `partial_liquidation`/`perps`).

### 2.2 Non-REAL-Markets Unattributed & Newly Published Packages (Dec 14–22, 2026)

Excluding REAL Markets `v4`–`v7` and its companions, the full scan of active unattributed contracts and all **37 packages published between Dec 14 and Dec 22** found:

| Package (Short) | Modules | TX (Dec 14–22) | TX (30D) | TX (All-Time) | Senders (Dec 14–22) | First Seen | Forensic Classification & Confidence |
| :--- | :--- | ---: | ---: | ---: | ---: | :--- | :--- |
| `0x1b33a3cf7eb5...` | `anchor`, `assets_bag`, `request` | 6,200 | 57,612 | 6,277,498 | 3 | `2025-05-05` | **Flash-borrow bot revived** (was paused Dec 9–13, resumed Dec 14+). Keep excluded from organic DeFi. |
| `0xeeec69cc984a...` | `arena` | 2,529 | 4,428 | 4,646 | 3 | `2026-12-08` | **Gaming Arena (operator-driven)** — still active (~300 TX/day, `heartbeat`/`record_kill`); studio brand remains unverified. |
| `0x1135b8f47d9f...` | `wot_identity`, `wot_trust`, `file_vault`, `wot_account`, `wot_time_release` | 94 | 81 | 94 | 17 | `2026-12-18` | **PROVEN: WoT-ID `v21`** (verified via GraphQL `packageVersions` on `0x7638a51d...`; adds Passkeys, File Vault, Time Release). |
| `0xa37ada8e851a...` | `gate` (`create`, `approve`, `fund`, `ChainConfig`) | 91 | 82 | 91 | 5 | `2026-12-16` | **HIGH: IOTA Foundation Cross-Chain Claim/Bridge Gate** — both `gate::create` (`0x52b00133...`) and `gate::approve` (`0xde5e7364...`, 81 TXs incl. 35-call batch Dec 21) were funded directly by Foundation Ops wallet `0x2c906c6d...` on Dec 16! |
| `0xfdccf09798b9...` | `router_trading`, `liquidity_pool`, `trading_calc`, `BTC_USD`, `ETH_USD`, `IOTA_USD` | 53 | 166 | 6,979 | 1 | `2025-07-14` | **Second Perps / Leveraged DEX (`CPLP`)** — LP-backed perps DEX using Pyth VAAs (+ older router `0x9ce7f6e1...` 8,771 TX). Single keeper/operator active recently; brand verification pending. |
| `0x4f59b392c336...` & `0x803fa6c8aa39...` | `dvn_fee_lib`, `executor_fee_lib` (`LayerZeroWitness`) | 45 each | 128 each | 640 each | 37 | `2025-10-30` | **PROVEN: LayerZero V2 Fee Libraries** — deployed in the `2025-10-30` LayerZero cluster; co-invoked on `USDT0` cross-chain sends. |
| `0xe50fa4924462...` | `stability_pool`, `balance_number` | 15 | 129 | 8,309 | — | `2025-09-12` | **PROVEN: Virtue Money Stability Pool `v4`** (verified via GraphQL `packageVersions` on `0xc7ab9b93...`; `entities.yaml` skipped `v2`–`v6`). |
| `0x9d2108dc73f5...` | `bank` (`deposit`/`withdraw` permits) | 24 | 114 | 22,233 | 2 | `2026-04-08` | **2-Wallet Bot Loop Bank** (unchanged since Dec 14 forensics; brand unverified). |
| `0xf603fd31367b...` | `bank` (`flash_borrow`/`flash_repay`) | 17 | 78 | 3,933 | 4 | `2026-06-05` | **Flash-Loan Arb Bank** (co-invoked with Pools Finance/Swirl; brand unverified). |
| `0x96a8c7acc7e6...` | `baldur`, `valuation` (`create_pool`, `deposit`, `exit_slot`) | 1 | 1 | 1 | 1 | `2026-12-20` | **NEW DeFi / Staking Pool Prototype (`Baldur`)** — just published Dec 20; add to radar watchlist. |

### 2.3 Notable Registered Protocol Changes (Dec 14–21 vs. Prior 8 Days Dec 6–13)

| Entity | Dec 14–21 (8d) | Dec 6–13 (8d) | 8d Change | 30D Complete (ending Dec 21) | Notes |
| :--- | ---: | ---: | ---: | ---: | :--- |
| **REAL Markets (Old `v1`–`v3` + New `v4`–`v7`)** | ~10,490,000* | 8,877,488 | `+18.2%` | ~33,656,508* | Throughput *accelerated* to `~1.50M TX/day` post-`v7` upgrade on Dec 18–21! |
| **IOTA Notarization (Full Rail)** | 23,546 | 21,942 | `+7.3%` | 99,228 | Driven by TuringCerts v2 (`22,537`), TWIN Era 2 (`731`), unattributed `0x29038291...` (`~235`), Trade Finance (`43`). |
| **IOTA Identity (Full Rail)** | 10,524 | 8,840 | `+19.0%` | 46,656 | Steady growth (`99.96%` TuringCerts v2 + IncucaiID). |
| **IOTA Punks (NFT Collection)** | 3,356 | 0 | `NEW WAVE` | 13,293 | Second L2→L1 bridge mint wave (`Dec 14–21`), adding `3,356` L1 mints on top of the Dec 2–5 wave (`9,937`). |
| **TuringCerts (Dedicated `turingcerts::create`)** | 1,994 | 860 | `+131.9%` | 13,096 | Dedicated issuance doubled WoW alongside steady shared-rail v2 volume. |
| **WoT-ID (`v1`–`v20` + Offline + `v21`)** | 1,291* | 469 | `+175.3%` | 1,785* | Sharp usage pickup + `v21` release on Dec 18 (`94 TX`, 17 senders). |
| **JUMBO BLOCK (`JB-ANCHOR-V1`)** | **384** | **385** | `-0.3%` | 1,450 | Clockwork precision: `384 TX / 8 days = 48.00 TX/day` (**100.0% uptime**). |
| **IOTA Trade Finance (Pilot)** | 43 | 0 | `RESUMED` | 59 | Active again Dec 14–18 (`43` new Notarization proofs after the Nov 16–30 coffee pilot!). |
| **Salus Platform (incl. Salus v2)** | **5** | 0 | `LIVE TEST` | 5 | First live activity since Apr 2026 (`5 TX` on Dec 19 via Salus v2 `0x481612a1...`!). |
| **Pools Finance (AMM + Staking)** | 938 | 1,220 | `-23.1%` | 4,419 | Quiet holiday-week DeFi cooling across Pools, TokenLabs (`-18.7%`), and Virtue (`-42.5%`). |
| **USDT0 (OFT Bridge)** | 120 | 92 | `+30.4%` | 335 | Accompanied by `$1.73M` all-time-high `USDT0` supply on IOTA Mainnet. |
| **ObjectID** | 17 | 0 | `ACTIVE` | 33 | Intermittent live activity continuing through Dec 21. |
| **Orobo (EU DPP)** | 11 | 22 | `-50.0%` | 83 | Steady low-rate live pilot calls through Dec 21. |

*\*Including REAL Markets `v4`–`v7` and WoT-ID `v21`.*

---

## 3. Shared-Rail Attribution Coverage (`Notarization`, `Identity`, `Audit Trails`, `Hierarchies`)

Enterprise builders increasingly execute over shared IOTA Foundation Move frameworks instead of deploying standalone contracts. Measuring how much of each shared rail is cleanly attributed to named projects (via verified senders and gas sponsors) vs. still unattributed is therefore a core transparency test.

### 3.1 Exact Attribution Breakdown per Shared Framework (Complete UTC through `2026-12-21`)

*(Note: `TWIN Era 2` and `IOTA Trade Finance Platform` are cleanly separated below with zero overlap; `TuringCerts v2`, `IncucaiID`, and `Siemens / ifak TrustPass` match current registry rules.)*

| Shared IOTA Framework | Window | Total Rail TX | Attributed TX | **Attributed %** | Named Tenant Breakdown | Unattributed TX | **Unattributed %** |
| :--- | :--- | ---: | ---: | ---: | :--- | ---: | ---: |
| **IOTA Notarization** (`0x909ce9dc...`) | **ALL** | 640,981 | 633,135 | **`98.78%`** | TuringCerts v2 `622,208` · TWIN Era 2 `10,093` · Trade Fin. `544` · IncucaiID `290` | 7,846 | `1.22%` |
| | **90D** | 296,692 | 294,576 | **`99.29%`** | TuringCerts v2 `288,003` · TWIN Era 2 `6,011` · Trade Fin. `544` · IncucaiID `18` | 2,116 | `0.71%` |
| | **30D** | 99,228 | 98,235 | **`99.00%`** | TuringCerts v2 `96,263` · TWIN Era 2 `1,906` · Trade Fin. `59` · IncucaiID `7` | 993 | `1.00%` |
| **IOTA Identity v2** (`0x36d0d56a...`) | **ALL** | 294,523 | 294,138 | **`99.87%`** | TuringCerts v2 `293,365` · IncucaiID `671` · TWIN Era 2 `77` · Trade Fin. `25` | 385 | `0.13%` |
| | **90D** | 179,331 | 179,268 | **`99.96%`** | TuringCerts v2 `179,156` · IncucaiID `85` · Trade Fin. `22` · TWIN Era 2 `5` | 63 | `0.04%` |
| | **30D** | 46,654 | 46,634 | **`99.96%`** | TuringCerts v2 `46,620` · IncucaiID `14` | 20 | `0.04%` |
| **IOTA Identity v1** (`0x84cf5d12...`) | **ALL** | 512 | 24 | `4.69%` | TuringCerts v2 `12` · Siemens `9` · TWIN `3` | 488 | `95.31%` |
| | **90D / 30D** | 9 / 2 | 9 / 2 | **`100.00%`** | Siemens / ifak TrustPass `9` / `2` | 0 / 0 | `0.00%` |
| **IOTA Audit Trails** (`v1`+`v2`) | **ALL** | 46 | 35 | **`76.09%`** *(→ **`100%`**)* | Siemens / ifak TrustPass `35` (`32` v1 + `3` v2) | 11 | `23.91%` *(→ **`0%`**)* |
| | **90D / 30D** | 35 / 16 | 35 / 16 | **`100.00%`** | Siemens / ifak TrustPass `35` / `16` | 0 / 0 | `0.00%` |
| **IOTA Hierarchies** (`0x0f75165f...`) | **ALL** | 62 | 44 | **`70.97%`** *(→ **`100%`**)* | IncucaiID `44` | 18 | `29.03%` *(→ **`0%`**)* |
| | **90D / 30D** | 0 / 0 | 0 / 0 | `—` | Quiet over trailing 90D | 0 / 0 | `—` |

### 3.2 Forensic Decode of Unattributed Shared-Rail Residuals

Inspecting the actual on-chain transaction inputs and created Move objects via `iota_getTransactionBlock` / `iota_getObject` decoded the vast majority of the remaining unattributed shared-rail traffic:

1. **100% of Unattributed `IOTA Audit Trails` (`11 TX`) = Siemens / ifak TrustPass (Magdeburg):**  
   Wallet `0x5a0496469666ab8774e32d019ee6cfd6010b366c21a9d78cd67c86207aa3b477` (`11` Audit Trails v1 TX + `6` Identity v1 TX, Aug 14–17, 2026; sample digest `5idjdquxTuNX7k6PWBxsKwTSCE4FkDGPu4TorYtXTQH2`) writes `ServiceCheckbookEntryCredential` payloads explicitly naming **`globalAssetId: "2602241123456"`**, `Magdeburg, DE`, and `Handwerkskammer Magdeburg` — the **exact same SIRIUS 3RW55 asset ID** already tracked under `siemens-sirius-dpp`. Adding this third controller address brings `IOTA Audit Trails` to **`100.00%` all-time attribution (46/46 TX)**.
2. **100% of Unattributed `IOTA Hierarchies` (`18 TX`) = Seedlot (`laketoba.seedlot.io`):**  
   Gas sponsor `0xf67025a4979d...` (`18 TX` on `2026-04-21`; sample digest `HxFoFAmQWESRh78wGUYqPZpATxbksZ4vNaFMeBRMg246`) registers accreditation properties for domain **`laketoba.seedlot.io`** (Seedlot's Lake Toba coffee/agricultural provenance hierarchy). Adding this sponsor to `seedlot` brings `IOTA Hierarchies` to **`100.00%` all-time attribution (62/62 TX)**.
3. **99.5% of Unattributed `IOTA Notarization` (`7,804 / 7,846 TX`) = Just TWO Single-Wallet Anchors:**  
   - `0x0e0a4d486b5a...` (**`5,711 TX`**, Jan 10–14, 2026; sample `4f8huRsfUn85xRXdSJYm6i2UyP5P1HtcfbNdBpSCXatE`): An IoT LoRaWAN telemetry burst containing JSON metadata `{"device_id":"nodo2","tag":"TTN-ORACLE"}` (The Things Network oracle pilot; dormant since Jan 14).
   - `0x29038291a448...` (**`2,093 TX` all-time / `980 TX` 30D = `98.7%` of all recent unattributed Notarization**; active daily Oct 12 – Dec 21; sample `HVUtYiXgxLyRqHNmLEMvzYF6oayYRSQiTheRPkdohMki`): Automated blind `sha256` 32-byte digest anchoring (`description: None`, `~33 TX/day` = ~1 anchor every 44 minutes). Because payloads carry zero plaintext identifiers, it must remain honestly unattributed (privacy-by-design).
   - Newly spotted active Notarization caller: `0x5a335b7d9e4a...` (`14 TX`, active Dec 17; sample `9NpjNrLzxQjCdyq7VG7rfnpoU6PTpTKN3KqYREuPzFpE`) explicitly labels its proofs **`greenqubyte notarization`** (watch for volume growth).
4. **Unattributed `IOTA Identity v1/v2` Quick Wins & Active Sponsors:**  
   - `0x164625aaa09a...` (`49 TX` on Identity v1, Jul–Aug 2025) is **TWIN's own Era 1 deployer** (`entities.yaml` did not list its deployer in `shared_rail_senders`).
   - `0x46365ba3a2ea...` (`14 TX` on Identity v2, Sep–Dec 2025) is **Orobo's own deployer** (creating Orobo's LinkedDomains DIDs `orobo-dpp-id.ndara.io`).
   - `0x855ded9c888161637854e7539baf9fbae50edf7d78dda0936188676a71c164a7` (`31 TX` across `14` senders, Sep–Oct 2026) is the **IOTA Foundation Onboarding Gas Sponsor** (funded by `0x2c906c6d...`).
   - Active Identity v2 gas sponsors creating anonymous/standard DIDs without LinkedDomains metadata: `0xb7ed4b1c834d...` (`85 TX`, `81` senders, active Dec 21) and `0x589b1b586b89...` (`21 TX`, `21` senders, active Dec 18).

---

## 4. CEX & Whale Supply Coverage + Forensic Verdict on `0x2c906c6d...`

### 4.1 Definitive Verdict on `0x2c906c6d64cd675290d61e8b83e34db35f251a43c90da9d8e4add63a916b9be2`

**VERDICT: PROVEN IOTA FOUNDATION OPERATIONS / ECOSYSTEM TREASURY — REMOVE FROM `Cluster U1` IMMEDIATELY.**

Live RPC balance (2026-12-22): **`25,104,607.62 IOTA`** liquid (`0 IOTA` staked, `0 IOTA` timelocked).  
Full all-time ledger (`2025-05-05 07:39:04` to `2026-12-16 15:12:48`): **only `98` transactions total** (`41` inbound = `311,222,755.06 IOTA`; `57` outbound = `286,118,147.44 IOTA`).

**Eight Independent On-Chain Proofs (100% Verifiable on `iotascan.com`):**

| # | Evidence | Date (UTC) | Amount (`IOTA`) | Counterparty / Digest | Why It Proves Foundation Ops (Not CEX) |
| :-: | :--- | :--- | ---: | :--- | :--- |
| **1** | **Official IOTA Foundation Validator Registration** | `2026-11-30` | `10.00` | `0x42c4229e...` → TX `7iY8DApFuSLRrXjUWbvmRo49yrhRvTtMNJKAsMF6ytk4` | Funded wallet called `iota_system::request_add_validator_candidate` with official metadata **`https://iota.org`**, **`https://files.iota.org/media/validators-logo/iotafoundation.png`**, and **`/dns/validator.r.mainnet.iota.cafe`**! |
| **2** | **Very First Outbound TX = IF Framework Deployer** | `2025-05-19` | `500.00` | `0x56afb2ed...` (`7B92fXzKtB69WbW34kftNVGMh8QRAekasq3A6YWZn6xV`) | Funded the official IOTA Foundation deployer that published `IOTA Notarization`, `IOTA Identity`, and `IOTA Audit Trails`. |
| **3** | **Foundation Vesting Vault #2 Gas Top-Ups** | `2025-10-31` & `2025-11-26` | `20.00` + `100.00` | `0xb8b0ee6d...` (`wLmriMUgExDAVGbEzpwfNvxqxmmY5mA5ZZLuxieRSnT`) | Topped up operational gas for the `250M IOTA` Ecosystem/Foundation Stardust Vesting Vault #2 (`genesis_whales.yaml`). |
| **4** | **IF Onboarding Gas Sponsor** | `2026-09-21` | `150.00` | `0x855ded9c888161637854e7539baf9fbae50edf7d78dda0936188676a71c164a7` | Funded the IOTA Foundation gas sponsor that sponsored Trade Finance pre-prod (`0x80ff7221...`) and 14 Identity v2 onboarding wallets. |
| **5** | **Salus v2 Gas Sponsor** | `2026-11-04` | `20.00` | `0x2cbd36280bfb41d1f7ea0dff16711482f785c9296999718e2eaebab388d3d5bf` | Funded the dedicated gas sponsor for the Salus v2 DWR NFT Move package (`0x481612a1...`). |
| **6** | **Dec 16 `gate` Contract Launch & Approver** | `2026-12-16` | `10.00` + `10.00` | `0x52b00133...` (`gate::create`) & `0xde5e7364...` (`gate::approve`, 81 TX) | Directly funded both operator wallets of the brand-new Dec 16 `0xa37ada8e...` `gate` contract on mainnet. |
| **7** | **GiveRep Community Campaign Funding** | `2025-10`–`2026-01` | `265,025.00` | `0x61906318ee95...` (`giverep_claim::create_pool` / `deposit`) | Funded the IOTA ecosystem GiveRep/LiquidLink community incentive reward pools across 4 transfers. |
| **8** | **Zero CEX Sweep Behavior + Multi-CEX One-Way Withdrawals** | Full History | `93.00M` IN / `0` OUT to CEX | `41.35M` from Cluster U1 + `51.65M` from Cluster U4 (`0` sent back!) | `as_external_sponsor_tx = 0` (never sponsored a single deposit sweep!), only `5 TX/month`, and withdrew one-way from **two separate CEX clusters** (U1 & U4) — classic institutional/treasury multi-exchange withdrawal behavior, *not* a Cluster U1 internal buffer. |

**Accounting Damage Caused by Current Misclassification:**
- Inflates `Cluster U1` reserves (`579.15M` → true **`554.04M IOTA`**) and combined CEX reserves (`1,422.19M` → **`1,397.09M IOTA`**) by **`+25.10M IOTA`** (`+0.52%` of circulating supply).
- Suppresses real CEX outflows: the `33.35M IOTA` Dec 1–2 withdrawal from Cluster U1 Hot (`0xecca037e...`) → `0x2c906c6d...` is currently stripped out as an `excluded_internal_rebalance`!
- Corrupts Cluster U1 inflows/outflows by recording `0x2c906c6d...`'s withdrawals from **Cluster U4** (`51.65M IOTA`) and internal Foundation treasury rotations (`0x43be1066...`, `0x309f424d...`, `0xcf667ce3...`) as Cluster U1 customer exchange flows!

### 4.2 Mainnet CEX & Whale Supply Coverage Audit (Live RPC + Sentio, 2026-12-22)

Live network totals (`iotax_getLatestIotaSystemState` + `iotax_getCirculatingSupply`):
- **Total Supply:** `5,056,161,406 IOTA` · **Circulating Supply:** `4,796,955,595 IOTA` (`94.87%`) · **Total Staked:** `2,462,285,358 IOTA` (`48.70%` of total supply).

| Supply Tracking Tier | Wallets | Live Balance (`IOTA`) | % of Circulating | % of Total Supply | Audit Assessment |
| :--- | ---: | ---: | ---: | ---: | :--- |
| **Named Verified CEX** *(KuCoin `20.05M`, Gate.io `13.81M`, Bitfinex legacy `0.06M`)* | 5 | `33,923,969` | **`0.71%`** | `0.67%` | **SEVERE COVERAGE GAP** (down from `1.25%` on Dec 14 due to KuCoin Dec 15 `20M` cold rotation; 7 top venues still `seed_pending`: Binance, OKX, Upbit, MEXC, Bybit, Bitvavo, Bithumb). |
| **Unattributed CEX Clusters U1–U5** *(corrected ex-`0x2c906c6d...`)* | 21 *(was 22)* | `1,363,161,501` *(gross `1,388.27M`)* | **`28.42%`** *(gross `28.94%`)* | `26.96%` | **Strong structural coverage** of liquid CEX float (zero exchange-name guessing). Removing `0x2c906c6d...` purifies Cluster U1. |
| **Combined Tracked CEX Custody** *(corrected)* | 26 | `1,397,085,470` | **`29.12%`** | `27.63%` | Tracks ~29% of circulating IOTA across 26 verified/clustered liquid wallets. |
| **Tracked Genesis Whales, Timelocks & Large Stakers** *(10 wallets, liquid + staked + timelocked)* | 10 | `~1,088,247,966` *(liquid `288.5M`, staked `560.3M`, TL `239.4M`)* | — | **`21.52%`** | Excellent multi-state accounting (liquid + delegated stake + timelocks). Adding `0x2c906c6d...` (`25.10M`) lifts this to `1,113.35M IOTA` (`22.02%`). |
| **Untracked Liquid Mega-Whales (`>= 10M IOTA`)** | **10** | **`193,956,295`** | **`4.04%`** | `3.84%` | **Visible blind spot!** 10 untracked wallets hold `>=10M` liquid `IOTA` — see exact list below. |

**Top Untracked Liquid Wallets (`>= 10M IOTA`, live Sentio `balance_changes` 2026-12-22):**
1. **`0xaa4d51f0f871...`** — **`53,794,355 IOTA`** (`1.12%` circ., `1,737` balance-change rows, active `2026-04-28..2026-12-22`) — high-velocity hot/custody or OTC wallet; prime candidate for a **Cluster U6** or named exchange seed check!
2. **`0x544f29c24d27...`** — **`24,445,460 IOTA`** (`0.51%` circ., `3,853` rows, `2025-05-05..2026-11-06`) — high-activity Genesis-era hub (possibly a rotated CEX hot wallet or market maker).
3. **`0xe333663e52ee372055b2b2ecf895636b998fb2e3a5fc768c8c2ff2a7299c945a`** — **`20,000,083 IOTA`** (`0.42%` circ., `6` rows, `2026-12-10..2026-12-15`) — **DIRECT RECEIVER OF KUCOIN'S DEC 15 `20,000,000 IOTA` TRANSFER** (`Enc7wGB3ie7gxomYtKhLLyFJnFA7unBmCTE2JnBu35Mj` from KuCoin #2 `0x96af1639...`, right after KuCoin #1 sent `20M` to KuCoin #2 in `8HPvmRmcKCrBDBH25JjDZAKzkXVCk9iJuaCCFby5TTR2`)! Almost certainly a **new KuCoin cold wallet** not yet updated in DefiLlama's PoR adapter — causing the Exchanges tab to misreport a `-20M IOTA` KuCoin outflow!
4. **`0x6d7eb3511ae0...`** — **`19,023,386 IOTA`** (`0.40%` circ., `1,090` rows, active `2026-12-22`).
5. **`0xfc84fb3341b7...`** (`16.42M IOTA`, active Dec 6), **`0xfbd06fa17d65...`** (`14.01M IOTA`, active Nov 18), **`0x7ddc29ca5d76...`** (`13.02M IOTA`, `4,567` rows, active Dec 22 — active exchange/arb hot wallet!), **`0x27a687edc373...`** (`11.28M IOTA`, dormant Genesis whale!), **`0x381d5b5fa3ae...`** (`11.17M IOTA`, single-day Aug 28), **`0x0c5c782f5bcb...`** (`10.79M IOTA`, new Dec 17–21!).

**Structural Blind Spot in Glassnode Holder Cohorts (`whale_watcher.holder_cohorts`):**  
The cohort table computes tiers strictly from liquid native `IOTA` in `iota.balance_changes` (~`2.33B IOTA` liquid float) and excludes **`2.46B IOTA` (`48.7%` of total supply) delegated to validators** and locked timelocks. While the UI includes a footnote disclosing this, a whale who stakes `50M IOTA` drops out of the `Mega Whales (>=10M)` liquid cohort — making staking look visually like "whale distribution" unless paired with net staking deltas.

---

## 5. Honest Blind-Spot Scorecard: IOTA Analyzer vs. PULSE & Public IOTA Tools

### 5.1 What IOTA Analyzer ALREADY Nails Better Than Any Public IOTA Tool

| Capability | Typical Public IOTA Dashboards (e.g., PULSE / Explorers / DefiLlama) | IOTA Analyzer Today (Verified Strength) |
| :--- | :--- | :--- |
| **1. Signal-vs.-Noise Honesty** | Report inflated raw TPS (~30–40 TPS) mixing `62%–93%` zero-fee Consensus prologues with user transactions — or dismiss HFT perps as "spam". | Enforces strict **0-fee Consensus = Noise** vs. **100% value-bearing Fee-Paying PTBs**, neutrally attributing HFT Perps (`[ HFT · FEE-PAYING ]`) as the #1 gas-burn engine (`99.5%` of 30D burn) while giving Real-World adoption a dedicated dual-scale view. |
| **2. Monetary & Real-Yield Reality** | Quote nominal staking APY (~10%–12%) or hype fee burn without comparing to epoch issuance (~767k `IOTA`/day). | Live **Deflation Reality Check** (`Burn / Issuance ≈ 0.3%`, exact `~300×` burn multiplier needed for deflation) + Fisher-exact **Real Staking Yield** (Nominal APY adjusted for net inflation) across 5 time windows. |
| **3. Direct-RPC DeFi TVL Gap Audit** | DefiLlama reports only `~$330k` chain TVL, missing **`~82%`** of real on-chain TVL (`$1.70M` `USDT0` in REAL Markets vaults + omitted Pools Finance pools). | Reads REAL Markets `USDT0` vaults, LayerZero `USDT0` OFT treasury, Swirl `stIOTA`, TokenLabs `vIOTA`, Virtue 4 collateral vaults, and Pools Finance AMM pools **directly from Mainnet RPC/GraphQL** — with penny-accurate `$0.00` daily vault history. |
| **4. Shared-Rail Enterprise Attribution** | Show only raw `IOTA Notarization` / `Identity` totals, or guess enterprise shares with no on-chain proof. | Isolates **98.8%–99.96%** of `Notarization` & `Identity v2` traffic to verified tenants (`TuringCerts v2`, `TWIN Era 2`, `Trade Finance`, `IncucaiID`, `Siemens/ifak`) via `(sender / gas_owner)` with **zero double-counting** against framework macro buckets. |
| **5. REAL Markets Deep Forensics** | Treat 30M+ HFT PTBs as an opaque black box. | Dedicated `#real-markets` forensic subpage breaking down exact `matched_trades` (`~2.86M`), `pure_crank_oracle` (`~27.4M`), `liquidations` (`114`), `human_trader_wallets` (`142`), and `deposit/withdraw` counts. |
| **6. Complete UTC Day Integrity** | Daily charts suffer fake "cliff drops" on today's incomplete UTC day. | Strict `toDate(timestamp) < toDate(now())` cutoff across every daily chart, sparkline, and flow series, isolating today cleanly in `partial_today_utc`. |
| **7. Evidence-First CEX & Whale Accounting** | Guess exchange names, count Binance's `131.5M IOTA` validator staking pool as liquid CEX inventory, or double-count hot↔cold shuffles. | Strictly separates Named PoR Exchanges vs. Unattributed Clusters (U1–U5), excludes validator pools & internal same-cluster rebalances, tags gas-sponsored sweeps, and tracks 10 Genesis whales across liquid + staked + timelocked states. |
| **8. Transparent Unattributed Package Radar** | Hide unattributed contracts inside "Other" so new protocols or bots go unnoticed. | Surfaces the Top 15 unattributed Move packages over 30D with module/function fingerprints, sender counts, and `iotascan` links — the exact instrument that caught IOTA Punks, Arena, and REAL Markets `v7`. |
| **9. Strict Native `IOTA` Discipline & €0/mo Reproducibility** | Mix legacy units, proprietary closed backends, or paid indexers. | 100% strict `IOTA` units, Git-versioned YAML registries, zero-build static UI, and full Genesis-to-present rollups at **~192k SU/run (~€0/mo)**. |

### 5.2 Exact Remaining Data, Pipeline & UX Blind Spots (Ranked by Impact)

| Rank | Priority | Blind Spot / Gap | Measured Impact (2026-12-22) | Root Cause |
| :-: | :-: | :--- | :--- | :--- |
| **1** | **P0 (Critical)** | **Static Upgrade Lineage Drift (REAL Markets `v4`–`v7` & WoT-ID `v21`)** | **`4,877,348 TX` (`14.38%` of 30D PTBs, `7,497 IOTA` gas)** spilled into `defi_bridge_native` in 5 days; `real-markets-primary` dropped to `0 TX/day` on Dec 18–21! | `registry/entities.yaml` lists Move package addresses statically; `fetch_snapshot.py` does NOT auto-expand `packageVersions` via GraphQL at runtime (unlike Salus `by_deployer`). |
| **2** | **P0 (Critical)** | **`0x2c906c6d...` Misclassified as `Cluster U1 Sweep Buffer`** | Inflates CEX reserves by **`+25.10M IOTA`** (`+0.52%` circ.), drops `33.35M` real U1 outflow as internal rebalance, and injects `51.65M` Cluster U4 withdrawals + Foundation ops into Cluster U1 flows. | One-way withdrawals from U1 Hot (`0xecca037e...`) triggered naive topology clustering without verifying `as_external_sponsor_tx == 0` or outbound Foundation ops destinations. |
| **3** | **P1 (High)** | **`defi_bridge_native` Conflates Native L1 Core + Unattributed 3P Apps + Dead Farms** | In `overview_bucket_breakdown`, `"Native Transfers, Staking & Unattributed Apps"` appears as an opaque **`77%` (90D) / `95.2%` (ALL)** black box, and subtracts non-deduplicated DeFi entity sums (`bucket_tx - tracked_sum`), distorting residual math. | Query 1B uses a single `ELSE 'defi_bridge_native'` catch-all without separating `empty(non_core_pkgs)` (Native L1 Core) from `non-empty unattributed 3P packages`, and doesn't isolate the 12 dead 2025–2026 farms (`16.13M TX`) or `anchor` bot (`6.28M TX`). |
| **4** | **P1 (High)** | **Named CEX Coverage Shrunk to `0.71%` + Silent Cold-Wallet Rotation (`KuCoin -20M`)** | Named CEX dropped from `1.25%` → `0.71%` circ.; 7 major venues (`Binance, OKX, Upbit, MEXC, Bybit, Bitvavo, Bithumb`) remain `seed_pending`; KuCoin's Dec 15 `20M` move to `0xe333663e...` reads as a massive retail outflow; `10` untracked `>=10M` liquid wallets (`194M IOTA` = `4.04%` circ.) sit outside any cluster. | Reliance on static DefiLlama PoR adapters (which lag wallet rotations) + no automated alert when a tracked CEX sends `>=5M IOTA` to a brand-new 0-history address. |
| **5** | **P1 (High)** | **No Live Attribution Coverage Scorecard or Drift Guardrail in Pipeline/UI** | Neither `snapshot.json` nor the UI prominently reports `"X% of fee-paying PTBs / Y% of non-HFT PTBs attributed"` — and there is zero automated warning if an unattributed package suddenly exceeds e.g. `>10%` of daily PTBs (as happened Dec 17!). | Coverage percentages aren't precomputed in `fetch_snapshot.py`, and radar only lists top 15 without triggering a pipeline drift warning. |
| **6** | **P2 (Medium)** | **Frontend Verdict Bug (`NET_ACCUMULATING` vs `NET_ACCUMULATING_OFF_CEX`)** | On Tab 4 (`Whales`), whenever whales are net accumulating off CEX, the green accumulation banner **never fires** and silently displays `MIXED_BALANCED`! | `pipeline/fetch_snapshot.py:4068` emits `"NET_ACCUMULATING"`, while `web/app.js:2916` checks `verdict === 'NET_ACCUMULATING_OFF_CEX'`. |
| **7** | **P2 (Medium)** | **Missing Quick-Win Attributions on Shared Rails & DeFi Companions** | `11` Siemens Audit Trails TX (`0x5a049646...`), `18` Seedlot Hierarchies TX (`0xf67025a4...`), `49` TWIN Identity v1 TX (`0x164625aa...`), `14` Orobo Identity v2 TX (`0x46365ba3...`), `8,309` Virtue `stability_pool v4` TX, `640` LayerZero fee-lib TX, and `91` IF `gate` TX (`0xa37ada8e...`). | Partial lineage registration (Virtue v1 & v7 only; skipping v2–v6) and incomplete controller/sponsor lists on shared rails. |
| **8** | **P2 (Medium)** | **Broken `iota_trade_scanner` Upstream + Staking Blind Spot in Holder Cohorts** | `iota-trade-scanner.net` consistently fails DNS lookup (`Errno 11001`, wasting `11.1s` per snapshot run); Glassnode holder cohorts omit `2.46B IOTA` (`48.7%` supply) in delegated validator stakes. | Dead external domain still polled synchronously; `iota.balance_changes` only tracks liquid `Coin<IOTA>` balances, not `StakedIota` objects. |
| **9** | **P2 (Low-Med)** | **Off-Chain / Privacy-Preserving Real-World Activity Inherently Unobservable** | Blind hash anchors (`0x29038291...`, `980 TX/30D` on Notarization), private/off-chain TWIN node traffic, and pre-mainnet pilots (`GLEIF vLEI`) cannot be attributed by payload inspection alone. | Fundamental cryptographic privacy-by-design on public L1s; requires partner wallet disclosures or verified `LinkedDomains` DIDs rather than guessing. |

---

## 6. Concrete Actionable Recommendations

### Part A — Registry & Pipeline Improvements (`registry/` & `pipeline/`)

1. **[P0] Register REAL Markets `v4`–`v7` + Companions AND Automate GraphQL `packageVersions` Expansion:**
   - Immediately add to `registry/entities.yaml`:
     - `real-markets-primary`: `v4` (`0xfc53684d...`), `v5` (`0x193c99ae...`), `v6` (`0xcc66a015...`), `v7` (`0xd6dada63e68af4afda5caeade7273250f7c28911e65e9e605118cff9c4e5882b`), `fixed18` `v2` (`0x0c78a8e3...`), `mark_source`/`internal_source` (`0x3fba884e...`), `cross`/`signer_set` (`0xa30882c8...`), `soul_bound` (`0x1d8982d9...`), `registry` (`0x3466bbaa...`), `address_registry` (`0xf432f358...`), `forge` (`0xa6bc5316...`), wrappers (`0xb3f0b6ce...`, `0x3bed8595...`, `0xfa2823dc...`, `0x54687aea...`), plus upgrade deployer `0x1c2c1419c3707401c65a8a8e8407e474882822c396978c94b60592560425677e`.
     - `real-markets-secondary`: `v4` (`0xa77ea5ae...`), `v5` (`0x60507b82...`), `v6` (`0xd8e85d7e...`), `v7` (`0x3c009449c4aec18d2a552a958c9484daa627edbe436b016fcbcdf2ec0f7b5895`), `fixed18` `v2` (`0x6241a28b...`), `forge` (`0x1cdbe722...`), plus upgrade deployer `0xf038e6e9d38ab4ab6519f9d361bc1676e14adb4cf5a9312f95dc342f1ffe5290`.
   - **Permanent Architectural Fix in `pipeline/fetch_snapshot.py`:** Before building Sentio SQL queries, run ONE batched free GraphQL `packageVersions` query across all `version: 1` lineage roots in `entities.yaml` (`real-markets-primary`, `real-markets-secondary`, `wot-id`, `virtue-money` stability pool & vaults, `pools-finance`, `swirl-v2`, `iota-identity`, `iota-audit-trails`, `iota-notarization`, etc.). Auto-append any newly discovered higher versions in memory (and log a `registry_drift_detected` array in `snapshot.json` meta!) so **future Move upgrades NEVER silently break dashboard attribution again**.
2. **[P0] Excise `0x2c906c6d...` from `Cluster U1` (`registry/cex_wallets.yaml`) → Move to `registry/genesis_whales.yaml`:**
   - Remove `0x2c906c6d64cd675290d61e8b83e34db35f251a43c90da9d8e4add63a916b9be2` from `cluster_u1` in `cex_wallets.yaml` (documenting it in `excluded_addresses` with the 8 proofs so future clustering scripts never re-add it).
   - Add it to `genesis_whales.yaml` under a new `foundation_ops` category (`"IOTA Foundation Operations / Ecosystem Treasury"`).
3. **[P1] Split `defi_bridge_native` Cleanly into 3 Explicit Sub-Buckets in Query 1B & Export `coverage_summary`:**
   - Separate the current catch-all into:
     1. **`defi_bridge_nft` (Verified Registered DeFi, Bridges, NFTs & Naming)**,
     2. **`native_l1_core` (Native Transfers, Staking, Timelocks, Stardust `0x107a` & Publishes)**, and
     3. **`unattributed_3p_move`** (further tagging the 12 dead 2025–2026 mint/spam farms & `anchor` bot in an explicit `historical_farming_and_bots` breakdown so all-time charts stay honest!).
   - Export a top-level `sentio_historical.coverage_summary` object (`30d`, `90d`, `all`) reporting exact `%` of Total TX, Fee-Paying PTBs, Non-HFT PTBs, and Gas Burned — plus a boolean `drift_alert` if any unattributed package exceeds `>5%` of trailing 7D fee-paying PTBs!
4. **[P1] Add Quick-Win Verified Attributions from This Audit to `registry/entities.yaml`:**
   - `wot-id`: add `v21` (`0x1135b8f47d9fd622ad5905365cfbcf3eb17408b0b43f32feabdc1b9b27cdef5d`).
   - `siemens-sirius-dpp`: add 3rd controller `0x5a0496469666ab8774e32d019ee6cfd6010b366c21a9d78cd67c86207aa3b477` (`IOTA Audit Trails` → **100.00%** all-time!).
   - `seedlot`: add shared-rail Hierarchies sponsor `0xf67025a4979d...` (verify full 64-hex address from digest `HxFoFAmQWESRh78wGUYqPZpATxbksZ4vNaFMeBRMg246`; `IOTA Hierarchies` → **100.00%** all-time!).
   - `virtue-money`: add missing `stability_pool` `v2`–`v6` (esp. `v4` `0xe50fa492446245d9dd4bc61641a4ab2e72cd1276703d6ae8e41377a046b0929b`).
   - `layerzero-v2`: add `dvn_fee_lib` (`0x4f59b392c336...`) & `executor_fee_lib` (`0x803fa6c8aa39...`).
   - `twin-immutable-proof` & `orobo`: add deployers `0x164625aaa09a...` and `0x46365ba3a2ea...` to `shared_rail_senders` for Identity v1/v2.
   - New candidate entities to monitor/add after brand confirmation: **IOTA Foundation Gate** (`0xa37ada8e851a...`), **CPLP Perps DEX** (`0xfdccf09798b9...` + `0x9ce7f6e1575d...`), **GreenQubyte** (`0x5a335b7d9e4a...` on Notarization), and **Baldur** (`0x96a8c7acc7e6...`).
5. **[P1–P2] CEX Rotation Detection, Untracked Mega-Whales & Dead Endpoint Cleanup:**
   - Add an automated **CEX Cold-Rotation Detector** in `fetch_snapshot.py`: flag any single outbound transfer `>= 5M IOTA` from a tracked CEX wallet to a `<30-day-old` wallet with `<=10` TXs (would have instantly flagged KuCoin's Dec 15 `20M IOTA` move to `0xe333663e...`!).
   - Audit `0xaa4d51f0f871...` (`53.79M IOTA`, active daily) and `0x7ddc29ca5d76...` (`13.02M IOTA`, `4,567` rows) for potential `Cluster U6` / exchange attribution; add dormant `0x27a687edc373...` (`11.28M IOTA`) to `genesis_whales.yaml`.
   - Remove or disable the dead `iota-trade-scanner.net` HTTP call (saves `11s` latency per run and eliminates a permanent `error` status in `meta.source_status`).

### Part B — Dashboard UX & Transparency Improvements (`web/`)

1. **[P0] Fix the Whale Accumulation Verdict Bug (`web/app.js:2916`):**  
   Match `verdict === 'NET_ACCUMULATING' || verdict === 'NET_ACCUMULATING_OFF_CEX'` so the green accumulation banner renders accurately instead of silently falling back to `MIXED_BALANCED`.
2. **[P1] Add a Swiss-Editorial "Attribution Coverage & Data Integrity" Micro-Strip (Overview + Real World Tabs):**  
   Display a calm, `1px`-hairline monospace disclosure pill powered by `coverage_summary`:  
   `ATTRIBUTION COVERAGE (30D): 99.7% FEE-PAYING PTBs · 78.1% NON-HFT (+19.9% ANCHOR BOT · 2.0% UNATTRIBUTED 3P)`  
   And if `drift_alert === true` (e.g., an unregistered upgrade package exceeds `5%` of 7D PTBs), show an amber editorial callout linking straight to the Unattributed Radar so visitors immediately know when a protocol upgraded before the registry caught up.
3. **[P1] Split `Native L1 Core` vs. `Unattributed 3P Apps` in Overview Tooltips & Real-World Legend:**  
   Replace the confusing `"Native Transfers, Staking & Unattributed Apps (77%)"` residual line in the `DeFi, Bridge & Native` hover tooltip with three clean rows:
   - `Verified DeFi, Bridges & NFTs`
   - `Native IOTA Transfers & Staking (L1 Core)`
   - `Unattributed 3rd-Party Move Contracts` *(with 1-click jump to Radar `[ D ]` — and an explicit note on the `ALL` window separating the `16.13M TX` dead 2025–2026 mint farms & `6.28M` `anchor` bot!)*
4. **[P1] Surface Shared-Rail Attribution Progress Bars on Tab 2 (`Real World` → Section `[ B ]`):**  
   Inside the `IOTA Foundation Frameworks` table and dossiers, display a subtle horizontal attribution bar per rail (e.g., `IOTA Notarization: 99.0% attributed to named projects · 1.0% unattributed / privacy-blind`, `IOTA Audit Trails: 100% attributed`, `IOTA Identity v2: 99.96% attributed`) so non-expert visitors immediately understand *why* framework counts don't double-count project counts.
5. **[P2] Surface CEX Cold-Rotation Footnotes & Staked-Supply Context on Exchanges & Whales Tabs:**  
   - On `Exchanges`: display an explicit inline note when a named CEX shows a suspected cold-wallet rotation (e.g., KuCoin Dec 15 `20M IOTA` → `0xe333663e...` pending PoR adapter update), and update `Cluster U1` to reflect the clean 5-wallet custody set (`554.04M IOTA`) after removing Foundation Ops `0x2c906c6d...`.
   - On `Whales`: add a compact two-segment supply context bar above the Glassnode Liquid Holder Cohorts table (`48.7% Staked with Validators [2.46B IOTA]` vs. `51.3% Liquid / Cohort-Indexed [2.33B IOTA]`) so users never misread large staking delegations as whale sell-offs.
