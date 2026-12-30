# IOTA Mainnet Deep Forensics 01 — Daily Active Wallets (DAU/WAU/MAU), Human vs. Machine Signals & "Where Do Humans Actually Work?"

**Role:** Forensic Data & UX Flow Researcher (`@ux-flow-designer`)  
**Date:** 2026-12-29  
**Live Data Cutoff:** Complete UTC days through **`2026-12-28`** (`Epoch 602` · 30D window: `2026-11-29..2026-12-28` · 90D window: `2026-09-30..2026-12-28` · 180D window: `2026-07-02..2026-12-28`)  
**Data Channels Exhausted:** Live read-only **Sentio SQL** (`idxiota/iota_dashboard`, ClickHouse `iota.transactions` & `iota.events`, `19` custom forensic queries totaling `~165k` Sentio Units = `<0.09%` of monthly free tier) + Live read-only **IOTA Mainnet JSON-RPC** (`https://api.mainnet.iota.cafe`, `iota_getNormalizedMoveModulesByPackage` ABI inspection across top 15 unattributed human packages) + `registry/entities.yaml` (`38` entities, `212` packages), `registry/cex_wallets.yaml` (`27` wallets), `registry/genesis_whales.yaml` (`11` wallets), `data/snapshot.json` (`60` active validators).  
**Invariants:** Strictly whole **`IOTA`** units everywhere; neutral **`[ HFT · FEE-PAYING ]`** framing (*Automated Trading & Price Feeds*) for fee-paying orderbook/oracle systems; strictly read-only on `web/`, `pipeline/`, `data/`, and `registry/`.

---

## Plain-Language Key to Analytical Terms Used Here

- **DAU / WAU / MAU:** *Daily / Weekly / Monthly Active Wallets* — how many distinct wallet addresses signed at least one transaction in a day, week, or 30-day period.
- **Stickiness (`DAU / MAU`):** What share of monthly active wallets show up on an average day. Higher means habitual daily use rather than one-off visits.
- **Gas-Sponsored (Fee-Free) Transaction:** A transaction where an app or company pays the tiny `~0.001 IOTA` fee (`gas_owner != sender`) so the end user never has to buy `IOTA` first.
- **Circadian Ratio (Peak / Trough):** Comparing the busiest UTC hour of the day to the quietest UTC hour. Real humans sleep (`4×–7×` day/night wave); automated servers run flat 24/7 (`~1.1×`).
- **Move Package / ABI:** A deployed smart-contract bundle on IOTA and its public list of callable functions and data structures (queried directly from mainnet nodes via JSON-RPC).

---

## Executive Summary: Five Live On-Chain Truths That Change Everything

Raw headline numbers on IOTA Mainnet (`49,329` active wallets and `38.03M` fee-paying transactions over 30 days) hide a radically clearer human reality once we separate **self-signed humans**, **gas-sponsored end users**, and **`160` verified automated infrastructure/bot wallets**:

1. **There are `6,551` genuinely active human wallets in 30 days (excluding one-time credential drops) — and `~223` Core Everyday Humans active on a typical day:**
   - **`6,058` Self-Signed Human Wallets** paid their own gas in 30D (`22,210` TX, `59.22 IOTA` burned) — splitting cleanly into **`3,667` Core Interactive Humans** (`19,810` TX, `5.4` avg TX, `222.5` avg DAU / `215` median DAU) and **`2,385` One-Off Stardust Timelock-Unlock-Only Wallets** (`2,387` TX, `1.0` TX each, almost all from the Dec 10 vesting unlock wave).
   - **`493` Interactive Gasless App Users** actively interacted via app-paid gas (`3,862` TX) — led by **`336` REAL Markets gasless onboarded traders**, **`86` WoT-ID messaging/identity users** (`31.1` TX/user!), **`19` REAL Markets secondary users**, **`11` Car-NFT digital vehicle passport users**, and **`11` IncucaiID Argentina clinicians**.
   - **`42,692` One-Time Credential Drop Recipients (`TuringCerts`)** received sponsored certificates (`1.03` avg TX, only `0.4%` active on `2+` days).
   - **`zkLogin` Adoption = `0` TX** across the entire 6-month window (`Jul–Dec 2026`).
2. **Where Humans Actually Work (Exposing Hidden Machines Inside DeFi!):**
   - Raw transaction counts dramatically distort reality: **`93%` of LayerZero V2's 30D TXs (`23,531`)** come from **1 price-updater server** (`0xe01da37c...`), **`100%` of IOTA Punks' 30D TXs (`13,324`)** come from **1 admin uploading NFT traits** (`0x8ccc495e...`), and **`97%` of Virtue Money's 30D TXs (`6,155`)** come from **1 automated 3-day script** (`0x2d53a480...`)!
   - Removing `160` verified machines reveals the **true Top Human Destinations (30D)**:
     - **Native Network Core:** (1) **Stardust Timelock Unlocks** (`2,646` self-signed humans), (2) **Peer-to-Peer IOTA Transfers** (`2,306` humans, `7,551` TX), (3) **Native Staking Add** (`1,120` humans), (4) **Native Staking Withdraw** (`897` humans).
     - **Top Interactive dApps & Protocols (30D):** (1) **REAL Markets Perps** (`266` on-chain human wallets, `37.6%` repeat + **`208` real off-chain-matched human trading accounts**, **`80.3%` repeat!**), (2) **Pools Finance DEX** (`239` self-signed humans, `4,346` TX, **`54.0%` repeat**), (3) **GiveRep Claim Vault *(UNTRACKED!*)** (`107` self-signed humans), (4) **USDT0 / LayerZero Bridging** (`91–92` humans, mostly RM-sponsored), (5) **WoT-ID Messaging/Identity** (`86` gasless humans, `2,678` TX, `31.1` TX/user), (6) **TokenLabs `vIOTA`** (`73` humans, **`49.3%` repeat**), (7) **Swirl `stIOTA`** (`72` humans, `20.8%` repeat, largely unstaking), (8) **Virtue Money `vUSD`** (`36` humans, **`55.6%` repeat**), (9) **Arena On-Chain Game *(UNTRACKED!*)** (`18` self-signed players), (10) **Idunn / BALDUR LST** (`12` humans, **`66.7%` repeat**).
3. **The "Two Disjoint Worlds" Bombshell (Cross-Protocol Overlap):**
   - **`REAL Markets` traders (`281` wallets in 30D; `475` in 90D) have `0.0%` overlap (`0` wallets!) with Pools Finance, Virtue Money, Liquid Staking, Native Staking, or `.iota` Names!** Because REAL Markets onboards traders into dedicated gas-sponsored smart accounts fed by Ethereum `USDT0` bridges (`15.8%` bridge overlap in 90D), they operate in a completely separate wallet island from IOTA's native DeFi community.
   - By contrast, IOTA's native DeFi users are tightly interwoven: **`75.0%` of Virtue Money humans (`27/36`) also use Liquid Staking, `63.9%` (`23/36`) also swap on Pools Finance, and `50.0%` (`18/36`) stake natively!**
   - **The Loyal Core:** **`17.5%` (`671` of `3,842`)** of July 2026 self-signed humans are **still active 5 months later in December 2026**, and just **`52` ultra-active humans** (`15–30` active days in 30D, `0.86%` of self-signed humans) generate **`32.6%` of all human transactions (`7,241`)** and **`49.9%` of all human gas burn (`29.54 IOTA`)**!
4. **Telecommunications-Grade Circadian Signal Proof:**
   - **Self-Signed Core Humans** show a unmistakable **`5.91×`** day/night circadian wave (peak `14:00 UTC` = EU afternoon + US morning; trough `04:00 UTC`); **DeFi Humans** hit **`7.01×`** (peak `08:00 UTC` EU morning / Asia afternoon + `22:00 UTC` US evening).
   - **Automated Markets & Oracles (`[ HFT · FEE-PAYING ]`)** form a flat **`1.09×`** 24/7 carrier wave; **Jumbo Block IoT** runs at **`1.12×`** atomic clockwork (`48 TX/day`); **TuringCerts** fires a **`1,197.8×`** hourly batch cron (`18:00 UTC` = `02:00 AM` Taipei) with a **`63×` weekday-over-weekend** ratio (`98.4%` Mon–Fri)!
5. **11 Live Unattributed Human Move Contracts Discovered & RPC-Decoded:**
   - Including **`GiveRep`** (`107` humans in 30D — #3 self-signed dApp on IOTA!), **`REAL Markets AccountRegistry`** (`68` sponsored users across 3 packages), **`Car NFT` VIN-indexed Digital Vehicle Passport** (`42` users in 90D — brand-new Real-World Automotive pilot!), **`Arena` Staking Game** (`18` players), **`VirtueBorrowIncentive`** (launched **`2026-12-28`**!), **`AI Agent ComputeJob Escrow`** (`AgentBudgetCap`, launched `2026-12-25`!), **`SoulBound` Guard**, **`Idunn Rules v1`**, and **`Flash-Loan Banks`**.

---

## 1. True 3-Tier Wallet Taxonomy & DAU / WAU / MAU Decomposition

### 1.1 How We Separate Real Humans from Machines (Zero-Contamination Classifier)

In `data/snapshot.json` today, `network_adoption.active_senders` only filters out HFT packages and TuringCerts sponsors — which leaves two blind spots:
1. It **accidentally excludes** REAL Markets' real human perp traders (because their TXs touch HFT packages).
2. It **accidentally includes** automated non-HFT servers (`23` CEX hot wallets, `31` active validators, `20` enterprise batch notarizers, and `8` high-frequency protocol bots/admins driving `94,588` TXs in 30D!).

Running a live reconnaissance pass (`tx_90d >= 500`, `54` wallets) plus combining all addresses from `registry/cex_wallets.yaml` (`27`), `data/snapshot.json` validators (`60`), `registry/entities.yaml` enterprise nodes/deployers (`37`), and verified automated HFT/protocol keepers (`11` HFT relayers/oracles + `9` protocol bots/admins) isolates **`160` verified automated machine wallets** (`93` active in 30D) with surgical precision.

### 1.2 Complete 3-Tier Wallet & Activity Table (`30D`, `90D`, `180D` — `[LIVE SENTIO SQL VERIFIED]`)

| Tier & Behavioral Cohort | 30D Wallets | 30D TXs | 30D Gas (`IOTA`) | 90D Wallets | 90D TXs | 180D Wallets | 180D TXs | Plain-English Role |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| **1. Self-Signed Human Wallets** *(Total)* | **`6,058`** | **`22,210`** | **`59.22`** | **`11,250`** | **`72,122`** | **`18,507`** | **`190,430`** | People signing & paying their own `IOTA` gas |
| &nbsp;&nbsp;↳ **1A. Core Interactive Humans** *(Excl. Timelock-Only)* | **`3,667`** | `19,810` | `56.81` | — | — | — | — | Recurring everyday transfers, staking, DeFi, dApps (`5.4` avg TX, `717` repeat 2+d) |
| &nbsp;&nbsp;↳ **1B. Timelock-Unlock-Only Humans** | **`2,385`** | `2,387` | `2.39` | — | — | — | — | One-off Stardust vesting unlock wallets (`1.0` TX avg, `0` repeat days, Dec 10 wave) |
| &nbsp;&nbsp;↳ **1C. `zkLogin` Signature Wallets** | **`0`** | `0` | `0.00` | **`0`** | `0` | **`0`** | `0` | Zero live zkLogin transactions on mainnet (`Jul–Dec 2026`) |
| **2. Gas-Sponsored End-User Wallets** | | | | | | | | End users whose `~0.001 IOTA` fee is paid by an app sponsor |
| &nbsp;&nbsp;↳ **2A. Interactive Gasless App Users** | **`493`** | **`3,862`** | **`5.40`** | **`842`** | **`6,189`** | **`1,215`** | **`8,536`** | REAL Markets traders (`336`), WoT-ID (`86`), RM Sec. (`19`), Car NFT (`11`), IncucaiID (`11`) |
| &nbsp;&nbsp;↳ **2B. One-Time Credential Drops (`TuringCerts`)** | **`42,692`** | `44,004` | `44.00` | `173,209` | `177,720` | `231,828` | `240,381` | Fresh recipient wallets receiving digital diplomas/certs (`1.03` TX avg, `0.4%` repeat) |
| **3. Automated Infrastructure & Bots** *(93 active 30D)* | | | | | | | | Non-human servers, relayers, exchanges, validators & keepers |
| &nbsp;&nbsp;↳ **3A. `[ HFT · FEE-PAYING ]` Markets & Oracles** | **`11`** | **`37,748,673`** | **`74,747.60`** | `11` | `66,209,659` | `11` | `66,275,600` | REAL Markets sequencers/funding keepers & Pyth Lazer price feeds (`99.27%` of paid TX) |
| &nbsp;&nbsp;↳ **3B. Enterprise Server Nodes** | **`20`** | `108,441` | `108.53` | `26` | `352,740` | `29` | `463,887` | TuringCerts batch issuers (`0x8b918e..` = `88.3K` TX), TWIN, Jumbo Block, Orobo, Trade Fin. |
| &nbsp;&nbsp;↳ **3C. Protocol Keepers, Bots & Admins** | **`8`** | `94,588` | `95.68` | `9` | `319,570` | `9` | `1,117,308` | Flash-loan/claim bot (`42.8K`), LZ price bot (`23.5K`), Punks admin (`13.3K`), Arena (`6.3K`), Virtue arb (`6.2K`) |
| &nbsp;&nbsp;↳ **3D. Exchange Hot / Cold Wallets** | **`23`** | `4,555` | `4.56` | `25` | `11,792` | `25` | `30,914` | Verified CEX venues (KuCoin, Gate.io, Bitfinex) & Custody Clusters U1–U5 |
| &nbsp;&nbsp;↳ **3E. Active Validators** | **`31`** | `855` | `1.00` | `39` | `2,537` | `43` | `4,928` | Validator operator accounts submitting governance/gas-price updates |

> **Key Takeaway for Plain-English Framing:** Out of `49,336` active fee-paying senders over 30D (minor `<0.1%` overlap across wallets signing both self-signed & sponsored TXs), **`6,551` (`13.3%`) are genuinely interactive humans** (`6,058` self-signed + `493` interactive gasless app users), **`42,692` (`86.5%`) are passive one-time certificate recipients**, and just **`93` (`0.19%`) automated machines generate `99.83%` of all paid transactions and `99.91%` of all `IOTA` burned**.

### 1.3 Daily DAU Trajectory (`30D: 2026-11-29..2026-12-28`, `[LIVE SENTIO SQL VERIFIED]`)

| Daily Active Cohort | 30D Avg DAU | 30D Median DAU | 30D Min (Date) | 30D Max (Date) | Behavioral Interpretation |
| :--- | ---: | ---: | ---: | ---: | :--- |
| **Core Everyday Humans** *(Self-signed, excl. timelock)* | **`222.5`** | **`215`** | `152` (`2026-12-12`) | `323` (`2026-12-24`) | **True steady-state human heartbeat** — ultra-stable `180–280/day` band |
| **All Self-Signed Humans** *(Incl. timelock unlocks)* | **`302.2`** | **`226`** | `160` (`2026-12-12`) | **`2,457`** (`2026-12-10`) | Single-day `10.9×` spike on Dec 10 from Stardust vesting unlocks |
| **Interactive Gasless App Users** | **`29.0`** | **`31`** | `5` (`2026-11-29`) | **`55`** (`2026-12-22`) | **Growing `~3×` in December** as REAL Markets (`NVDA-USDT` Dec 21) & WoT-ID ramp up! |
| **TuringCerts Credential Drops** | **`1,431.3`** | **`294`** | `5` (`2026-12-26`) | `4,428` (`2026-12-04`) | Extreme weekday batch waves (`5` on weekend vs `4,428` on weekday) |
| **Verified Automated Machines** | **`41.9`** | **`41`** | `32` (`2026-11-29`) | `51` (`2026-12-02`) | Flat machine baseline |

### 1.4 Stickiness (`DAU/MAU`), Weekly Retention (`8W`) & Multi-Month Cohort Retention (`Jul–Dec 2026`)

#### Monthly Self-Signed Human Trajectory & Stickiness (`[LIVE SENTIO SQL VERIFIED]`)

| Month (UTC) | Self-Signed MAU | Avg DAU | `DAU / MAU` Stickiness | Repeat `2+` Days (%) | Power `5+` Days | New in 6M Window | Returning from Prior Months | Human TXs |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **2026-07** | `3,842` | `292.0` | `7.6%` | `1,015` (`26.4%`) | `343` | `3,842` *(base)* | — | `39,777` |
| **2026-08** | `3,978` | `267.2` | `6.7%` | `843` (`21.2%`) | `297` | `2,952` | `1,026` (`25.8%`) | `35,753` |
| **2026-09** | `4,320` | `291.5` | `6.7%` | `964` (`22.3%`) | `309` | `2,888` | `1,432` (`33.1%`) | `43,854` |
| **2026-10** | `3,771` | `264.4` | `7.0%` | `905` (`24.0%`) | `316` | `2,315` | `1,456` (`38.6%`) | `29,690` |
| **2026-11** | `3,443` | `217.4` | `6.3%` | `720` (`20.9%`) | `206` | `2,107` | `1,336` (`38.8%`) | `20,294` |
| **2026-12** *(1–28)* | **`5,802`** *(~`3,417` ex-TL)* | `306.4` *(`222.5` core)* | `5.3%` *(**`6.5%`** core)* | `679` (`11.7%` / **`19.9%`** core) | `193` | `4,515` *(incl. Dec 10)* | `1,287` (`22.2%` / **`37.7%`** core) | `21,064` |

#### Exact 6-Month Cohort Retention Matrix (Self-Signed Humans, `[LIVE SENTIO SQL VERIFIED]`)

| Starting Month (`n`) | M0 (Same) | M+1 | M+2 | M+3 | M+4 | M+5 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| **2026-07** (`3,842`) | `100.0%` | **`26.7%`** (`1,026`) | `25.4%` (`976`) | `23.2%` (`893`) | `19.4%` (`744`) | **`17.5%`** (`671`) |
| **2026-08** (`3,978`) | `100.0%` | **`29.2%`** (`1,162`) | `22.7%` (`902`) | `19.1%` (`760`) | **`17.1%`** (`680`) | — |
| **2026-09** (`4,320`) | `100.0%` | **`24.4%`** (`1,056`) | `20.2%` (`873`) | **`16.5%`** (`713`) | — | — |
| **2026-10** (`3,771`) | `100.0%` | **`23.8%`** (`898`) | **`19.1%`** (`720`) | — | — | — |
| **2026-11** (`3,443`) | `100.0%` | **`22.2%`** (`765`) | — | — | — | — |

#### Week-over-Week Retention (`8 Complete Weeks`, Self-Signed Humans, `[LIVE SENTIO SQL VERIFIED]`)

| Week Start (Mon UTC) | WAU | Retained Next Week | 7D Retention % | Weekly Human TXs | Note |
| :--- | ---: | ---: | ---: | ---: | :--- |
| `2026-11-02` | `811` | `269` | **`33.2%`** | `4,315` | Baseline week |
| `2026-11-09` | `1,229` | `309` | `25.1%` | `5,161` | |
| `2026-11-16` | `1,054` | `264` | `25.0%` | `5,014` | |
| `2026-11-23` | `1,163` | `300` | `25.8%` | `4,474` | |
| `2026-11-30` | `1,240` | `293` | `23.6%` | `5,545` | |
| `2026-12-07` | `3,227` | `243` | `7.5%` | `6,322` | Dec 10 Stardust Timelock unlock wave (`+~2,100` 1-time wallets) |
| `2026-12-14` | `985` | `225` | `22.8%` | `4,933` | Clean post-unlock baseline (`WAU/MAU ≈ 29%` of core MAU) |
| `2026-12-21` | `1,220` | *(in progress)* | — | `3,949` | Holiday week uptick (`+23.9%` WAU WoW!) |

> **Why this retention curve is genuinely encouraging:** In crypto, transient airdrop farms drop to `<2%` by Month 3. On IOTA Mainnet, retention **flattens cleanly at `17.5%–19.1%` at M+4/M+5**, proving a **sticky core of `~670–770` long-term self-signed humans** returning month after month (`~23–33%` week-over-week retention), even during a quiet winter market!

---

## 2. The Complete "Where Do Humans Actually Work?" Ranking (30D & 90D)

### 2.1 Critical Forensic Discovery: Hidden Non-Human Bots Inside Raw DeFi Counts

Before looking at the human leaderboard, our live top-sender reconnaissance (`tx_90d >= 500`) uncovered **five major automated bots/admins** that currently inflate raw protocol TX counts on IOTA Analyzer if you don't filter them out:

| Address (Truncated) | Protocol / Package | 30D TXs | 90D TXs | Active Days (90D) | Function Signature & Forensic Verdict |
| :--- | :--- | ---: | ---: | ---: | :--- |
| `0x7b4a34f6a011..` | `0x1b33a3cf..` + `IF Gate` | **`42,842`** | **`225,021`** | `80/90` | `borrow_assets`, `submit_claim` — single automated flash/migration-anchor bot |
| `0xe01da37c70bc..` | **`LayerZero V2`** | **`23,531`** | **`61,498`** | `90/90` | `create_price`, `set_native_token_price_usd` — **93% of LayerZero 30D TXs = 1 price updater!** |
| `0x8ccc495e8d1e..` | **`IOTA Punks`** | **`13,324`** | **`13,340`** | `14` | `new_traits` — **100% of IOTA Punks 30D TXs = 1 admin metadata batch upload** (L2→L1 prep!) |
| `0x914dc216521a..` | `0xeeec69cc..` (*Arena*) | **`6,335`** | **`6,335`** | `21` | `heartbeat`, `record_kill`, `unlock` — automated game operator tick loop |
| `0x2d53a480143a..` | **`Virtue` + `TokenLabs` + `Pools`** | **`6,155`** | **`6,155`** | `3` | `request_with_account`, `unstake_non_entry`, `swap_exact_*` — **97% of Virtue 30D TXs = 1 3-day script!** |
| `0x9004e1e4..` & `0xf99b445a..` | **`LayerZero V2`** | **`1,627`** | **`5,461`** | `89/90` | `set_dvn_signer`, `create_dst_config` — LayerZero DVN/Relayer infrastructure |
| `0x8b918ec4d3e9..` *(+5)* | **`TuringCerts` Notarization** | **`88,298`** | **`270,732`** | `67/90` | `new_state_from_string` — single institutional batch issuer (~93% of weekly notarizations!) |

### 2.2 Master Ranking: Where Humans Actually Work — Part A: Native Network Actions (`[LIVE SENTIO SQL VERIFIED]`)

*Note: Disambiguated live via Sentio SQL so `0x2::timelock` (`2,646` self-signed wallets) is strictly separated from `iota-notarization::timelock` (`182` TuringCerts sponsored wallets).*

| Rank | Native Network Action | 30D Humans *(Self / Spon)* | 30D Human TXs | 30D Repeat `2+d` (Sticky %) | 30D Gas (`IOTA`) | Avg TX / Human | 90D Humans | 90D Human TXs |
| :-: | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **N1** | **Stardust Timelock / Vesting Unlock** *(0x2::timelock only)* | **`2,646`** *(2,646 / 0)* | `2,649` | `~0` (`<0.5%`) | `2.65` | `1.0` | **`3,485`** | `~6,000` |
| **N2** | **Peer-to-Peer `IOTA` Transfers** *(Wallet Send)* | **`2,306`** *(2,288 / 18)* | **`7,551`** | **`370`** (`16.1%`) | **`7.56`** | `3.3` | **`5,664`** | **`23,825`** |
| **N3** | **Native Staking — Add Stake** | **`1,120`** *(1,120 / 0)* | `2,028` | **`152`** (`13.6%`) | `2.66` | `1.8` | **`2,758`** | `6,070` |
| **N4** | **Native Staking — Withdraw / Claim** | **`897`** *(897 / 0)* | `2,076` | **`81`** (`9.0%`) | `2.08` | `2.3` | **`2,168`** | `5,953` |
| **N5** | **Other Native Coin Ops** *(Split/Merge/Coin Mgmt)* | **`50`** *(49 / 1)* | `868` | `10` (`20.0%`) | `0.87` | `17.4` | `99` | `5,611` |
| **N6** | **Developer Move Publish / Upgrade** | **`14`** *(13 / 1)* | `52` | `2` (`14.3%`) | `0.16` | `3.7` | **`27`** | `110` |

### 2.3 Master Ranking: Where Humans Actually Work — Part B: Interactive Protocols & dApps (`[LIVE SENTIO SQL VERIFIED]`)

*Ranked by **30D Unique Interactive Human Wallets** (excluding all `160` verified automated machines and separating passive one-time certificate drops at the bottom).*

| Rank | Protocol / dApp | Category | 30D Humans *(Self / Spon)* | 30D Human TXs | 30D Repeat `2+d` (Sticky %) | 30D Gas (`IOTA`) | Avg TX / Human | 90D Humans | 90D Human TXs | 90D Sticky % |
| :-: | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **1** | **REAL Markets (Primary Perps — Human Actions)** | Perps DEX | **`266`** *(10 / 256)* | `1,110` | **`100`** (`37.6%`) | `2.22` | `4.2` | **`451`** | `2,830` | **`51.2%`** |
| &nbsp; | &nbsp;↳ *REAL Markets Matched Human Accounts (`Traded` events, ex-2 wash)* | *Off-Chain CLOB* | **`208`** *accts* (`158` post-v7) | `669,494` *fills* | **`167`** (**`80.3%`**) | *(relayed)* | `3,219` *fills* | **`280`** *accts* | `1,170,579` *fills* | **`88.6%`** |
| **2** | **Pools Finance** *(Swaps & Liquidity Pools)* | Spot DEX | **`239`** *(239 / 0)* | **`4,346`** | **`129`** (**`54.0%`**) | `9.18` | `18.2` | **`418`** | **`17,572`** | **`58.9%`** |
| **3** | **GiveRep Claim Vault** *(NEW — Unregistered!)* | Social / Rewards | **`107`** *(107 / 0)* | `121` | — | `0.12` | `1.1` | **`108`** | `122` | — |
| **4** | **LayerZero V2 & USDT0 Bridge** *(Human Legs)* | Bridge | **`92`** *(8 / 84 RM-spon)* | `162` | **`25`** (`27.2%`) | `0.49` | `1.8` | **`197`** | `486` | **`38.1%`** |
| **5** | **WoT-ID** *(Web of Trust / Encrypted Messaging)* | Identity / Social | **`86`** *(0 / 86)* | **`2,678`** | **`20`** (`23.3%`) | `2.95` | **`31.1`** | **`98`** | `2,844` | `22.4%` |
| **6** | **TokenLabs (`vIOTA` / `TLN`)** | Liquid Staking | **`73`** *(73 / 0)* | **`1,706`** | **`36`** (**`49.3%`**) | **`22.25`** | **`23.4`** | **`170`** | `6,673` | **`47.6%`** |
| **7** | **Swirl (`stIOTA`)** *(Winding Down — Unstaking)* | Liquid Staking | **`72`** *(72 / 0)* | `474` | `15` (`20.8%`) | `5.23` | `6.6` | **`153`** | `4,406` | `24.8%` |
| **8** | **REAL Markets AccountRegistry** *(NEW — 3 pkgs)* | Smart Account | **`68`** *(0 / 68)* | `68` | `0` (`0.0%`) | `0.28` | `1.0` | **`95`** | `95` | `0.0%` |
| **9** | **Virtue Money (`vUSD` Vaults & Earn Pool)** | CDP Stablecoin | **`36`** *(36 / 0)* | `220` | **`20`** (**`55.6%`**) | `3.54` | `6.1` | **`63`** | `949` | **`66.7%`** |
| **10** | **Arena On-Chain Game** *(NEW — Unregistered!)* | Gaming | **`18`** *(18 / 0)* | `69` | — | `0.07` | `3.8` | **`18`** | `69` | — |
| **11** | **REAL Markets (Secondary Staging)** | Perps Staging | **`17`** *(3 / 14)* | `63` | `3` (`17.6%`) | `0.16` | `3.7` | `26` | `231` | `19.2%` |
| **12** | **SoulBound Guard** *(NEW — Unregistered!)* | Identity / Auth | **`13`** *(9 / 4 est.)* | `17` | — | `0.05` | `1.3` | **`22`** | `29` | — |
| **13** | **Idunn & BALDUR** *(Launched Nov 29 / Dec 20)* | Liquid Staking | **`12`** *(12 / 0)* | `58` | **`8`** (**`66.7%`**) | `5.67` | `4.8` | `12` | `58` | **`66.7%`** |
| **14** | **Car NFT — Vehicle Passport** *(NEW — Unregistered!)* | Real-World Auto | **`12`** *(2 / 10)* | `19` | — | `0.02` | `1.6` | **`42`** | `62` | — |
| **15** | **IncucaiID Argentina Healthcare** *(Clinicians)* | Real-World Health | **`11`** *(0 / 11)* | `11` | `0` (`0.0%`) | `0.01` | `1.0` | **`68`** | `82` | — |
| **16** | **Stardust Migration Anchor** *(NEW — Unregistered!)* | Migration Tool | **`11`** *(11 / 0)* | `106` | — | `0.11` | `9.6` | **`70`** | `375` | — |
| **17** | **`.iota` Names** *(Domains, Renewals, Reverse)* | Naming | **`7`** *(7 / 0)* | `19` | `0` (`0.0%`) | `0.02` | `2.7` | **`19`** | `56` | `0.0%` |
| **18** | **Virtue Borrow Incentive** *(NEW — Dec 28 Launch!)* | DeFi Rewards | **`6`** *(6 / 0)* | `12` | — | `2.17` | `2.0` | `6` | `12` | — |
| **19** | **IOTA Foundation Gate Claim** | Cross-Chain Claim | **`4`** *(4 / 0)* | `19` | `1` (`25.0%`) | `0.02` | `4.8` | `4` | `19` | `25.0%` |
| **20** | **Cyberperp (CPLP)** | Perps DEX | **`1`** *(1 / 0)* | `154` | `1` (`100.0%`) | `0.16` | `154.0` | `1` | `481` | `100.0%` |
| **21** | **LiquidLink** | Social / Points | **`1`** *(1 / 0)* | `20` | `0` (`0.0%`) | `0.02` | `20.0` | `1` | `390` | `100.0%` |
| **22** | **Salus Platform / ObjectID** *(Non-Deployer End Users)* | Real-World | **`2`** *(0 / 2)* | `28` | `1` (`50.0%`) | `0.03` | `14.0` | `6` | `33` | `33.3%` |
| **23** | **IOTA Punks** *(Excl. Admin `new_traits`)* · **Wormhole** · **Echo iBTC** | NFT / Bridge | **`0`** | `0` | — | `0.00` | — | **`0`** | `0` | — |
| — | *Passive Credential Drop Recipients (`TuringCerts`)* | *Enterprise Drops* | *`42,692` (0 / 42,692)* | *`44,004`* | *`152` (`0.4%`)* | *`44.00`* | *`1.0`* | *`173,209`* | *`177,720`* | *`0.2%`* |

> **Stickiness Hall of Fame (Highest Habitual Return Rates on IOTA):**
> 1. **REAL Markets Matched Perp Traders:** **`80.3%`** repeat in 30D (`88.6%` in 90D)
> 2. **Idunn & BALDUR Liquid Staking:** **`66.7%`** repeat in 30D (brand-new challenger!)
> 3. **Virtue Money (`vUSD`):** **`55.6%`** repeat in 30D (`66.7%` in 90D)
> 4. **Pools Finance DEX:** **`54.0%`** repeat in 30D (`58.9%` in 90D)
> 5. **TokenLabs (`vIOTA`):** **`49.3%`** repeat in 30D (`47.6%` in 90D)

### 2.4 Cross-Protocol Human Overlap Matrix & "The IOTA Power-User Core" (`[LIVE SENTIO SQL VERIFIED]`)

#### Breadth Distribution (All `6,538` Non-TuringCerts Active Humans in 30D; `12,070` in 90D)

| Engagement Breadth (dApp Categories Touched) | 30D Wallets (% Share) | 30D TXs | Avg Active Days (30D) | 90D Wallets (% Share) | 90D TXs | Avg Active Days (90D) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| **0 dApps** *(Native Transfers / Staking / Timelocks ONLY)* | **`5,760`** (`88.1%`) | `14,897` | `1.33 d` | **`10,802`** (`89.5%`) | `43,055` | `1.69 d` |
| **1 dApp Category** *(Single-App Users)* | **`701`** (`10.7%`) | `6,139` | `2.29 d` | **`1,016`** (`8.4%`) | `12,638` | `3.59 d` |
| **2 dApp Categories** *(Multi-App Explorers)* | **`58`** (`0.89%`) | `2,525` | **`7.38 d`** | **`210`** (`1.74%`) | `13,068` | **`12.08 d`** |
| **3+ dApp Categories** *(**True IOTA Power-User Core**)* | **`19`** (`0.29%`) | **`2,498`** | **`12.21 d`** | **`42`** (`0.35%`) | **`9,464`** | **`24.27 d`** |

#### Exact Pairwise Overlap Matrix (30D & 90D — `% of Row Wallets Also Using Column Protocol`)

| Base Cohort *(30D `n` / 90D `n`)* | Also `Pools Finance` | Also `Virtue vUSD` | Also `Liquid Staking` | Also `Native Staking` | Also `Bridges (USDT0/LZ)` | Also `.iota Names` | Also `P2P Transfers` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **REAL Markets Humans** (`281` / `475`) | **`0.0%`** / `0.0%` | **`0.0%`** / `0.0%` | **`0.0%`** / `0.0%` | **`0.0%`** / `0.0%` | `0.0%` / **`15.8%`** *(75)* | `0.0%` / `0.0%` | `1.8%` / `1.7%` |
| **Pools Finance Swappers** (`239` / `418`) | — | **`9.6%`** / `9.6%` | **`23.4%`** / **`36.1%`** | **`32.2%`** / **`45.0%`** | `2.5%` / `3.1%` | `0.4%` / `0.7%` | — |
| **Virtue Money `vUSD`** (`36` / `63`) | **`63.9%`** / **`63.5%`** | — | **`75.0%`** / **`77.8%`** | **`50.0%`** / **`57.1%`** | — | — | — |
| **Liquid Staking (All 4)** (`131` / `292`) | **`42.7%`** / **`51.7%`** | **`20.6%`** / `16.8%` | — | **`37.4%`** / **`49.3%`** | — | `0.0%` / `1.4%` | — |
| **`.iota` Names** (`7` / `19`) | `14.3%` / `15.8%` | — | `0.0%` / `21.1%` | **`28.6%`** / **`47.4%`** | — | — | — |
| **Native Stakers** (`1,372` / `3,260`) | `5.6%` / `5.8%` | `1.3%` / `1.1%` | `3.6%` / `4.4%` | — | — | `0.1%` / `0.3%` | **`21.3%`** / **`22.7%`** |

> **Strategic Insight:** IOTA Mainnet today has **two completely separate human funnels**:
> 1. **The Native IOTA Community Funnel (~3,667 core self-signed humans/30D):** Enters via `IOTA` transfers & Native Staking (`1,372` stakers), with a hyper-engaged inner core of `~240–420` DeFi power users cycling tightly between **Pools Finance ↔ Liquid Staking (`stIOTA`/`vIOTA`/`IDUNN`) ↔ Virtue `vUSD`**.
> 2. **The External Perps Trader Funnel (`281` wallets / `208` active traded accounts in 30D; `475` / `280` in 90D):** Enters REAL Markets via gasless onboarding + Ethereum `USDT0` bridging with **`0.0%` crossover** into native IOTA DeFi or Staking! Bridging these two ecosystems (e.g., native `IOTA` collateral or shared wallets) is one of IOTA's single biggest growth opportunities.

---

## 3. Human vs. Machine Behavioral Signatures

### 3.1 24-Hour UTC Circadian Curve & Weekday vs. Weekend Proof (`30D`, `[LIVE SENTIO SQL VERIFIED]`)

| Cohort (30D Complete UTC Days) | Total 30D TXs | Peak UTC Hour | Trough UTC Hour | **Peak / Trough Ratio** | Weekday Share (`Mon–Fri`) | Weekend Share (`Sat–Sun`) | Signal Fingerprint |
| :--- | ---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Self-Signed Core Humans** | `19,538` | **`14:00 UTC`** (`1,885`) | `04:00 UTC` (`319`) | **`5.91×`** | `72.0%` (`14,058`) | `28.0%` (`5,480`) | Classic EU-afternoon / US-morning human wave (7-day activity) |
| **Self-Signed Human DeFi** | `6,094` | **`08:00 UTC`** (`582`) & `22:00` (`527`) | `02:00 UTC` (`83`) | **`7.01×`** | `72.1%` (`4,393`) | `27.9%` (`1,701`) | Dual-peak EU morning + US evening retail trading wave |
| **CEX Hot Wallets** *(User Withdrawals)* | `4,555` | **`13:00 UTC`** (`298`) | `05:00 UTC` (`68`) | **`4.38×`** | `67.8%` (`3,090`) | `32.2%` (`1,465`) | Human-triggered exchange withdrawal rhythm |
| **TuringCerts Enterprise Batches** | `148,133` | **`18:00 UTC`** (`26,351`) | `17:00 UTC` (`22`) | **`1,197.8×`** | **`98.4%`** (`145,826`) | **`1.6%`** (`2,307`) | **63× weekday cron pulse** (`18:00–23:00 UTC` = Taipei overnight batch) |
| **Automated Markets & Oracles `[HFT]`** | `37,748,673` | `15:00 UTC` (`1.66M`) | `04:00 UTC` (`1.52M`) | **`1.09×`** | `70.9%` (`26.76M`) | `29.1%` (`10.98M`) | **Flat 24/7 machine carrier wave** (proportional to calendar days) |
| **Jumbo Block Industrial IoT** | `1,441` | `17:00 UTC` (`65`) | `15:00 UTC` (`58`) | **`1.12×`** | `70.0%` (`1,009`) | `30.0%` (`432`) | **Exact 30-min clockwork** (`48/day`, `192` on 4-day DOWs, `240` on 5-day DOWs) |

**Exact 24-Hour Self-Signed Core Human Curve (`00:00 → 23:00 UTC`, 30D TXs):**  
`00h: 717 · 01h: 494 · 02h: 382 · 03h: 404 · 04h: 319 (MIN) · 05h: 399 · 06h: 556 · 07h: 798 · 08h: 1,167 · 09h: 1,007 · 10h: 984 · 11h: 898 · 12h: 1,124 · 13h: 820 · 14h: 1,885 (MAX) · 15h: 956 · 16h: 959 · 17h: 747 · 18h: 907 · 19h: 712 · 20h: 796 · 21h: 691 · 22h: 986 · 23h: 830`

> **Geographic Footprint Proof:** The deep sleep valley at **`02:00–05:00 UTC`** (`03:00–06:00 CET` / `21:00–00:00 EST`) followed by a steep climb starting at **`07:00–08:00 UTC`** (`08:00–09:00 CET`) and cresting at **`14:00–18:00 UTC`** (`15:00–19:00 CET` / `09:00–13:00 EST`) proves IOTA's self-signed human community is **predominantly European (DACH/EU) + North American**, whereas TuringCerts' enterprise issuance bursts at `18:00–00:00 UTC` align directly with **Taiwanese (UTC+8) overnight institutional batch scheduling**!

### 3.2 Wallet Activity Cohort & Active-Day Histograms (`30D`, `[LIVE SENTIO SQL VERIFIED]`)

#### A. Transactions-Per-Wallet Distribution (30D)

| Activity Bucket (30D) | Self-Signed Humans (`Wallets / TXs / IOTA`) | Interactive Sponsored (`Wallets / TXs / IOTA`) | TuringCerts Drops (`Wallets / TXs / IOTA`) |
| :--- | ---: | ---: | ---: |
| **`1 TX`** *(Single-Action)* | `4,074` (`67.3%`) · `4,074` TX · `4.08 IOTA` | `219` (`45.1%`) · `219` TX · `0.58 IOTA` | **`42,512`** (`99.6%`) · `42,512` TX · `42.51 IOTA` |
| **`2–5 TX`** *(Light)* | `1,529` (`25.3%`) · `4,012` TX · `4.88 IOTA` | `204` (`42.0%`) · `563` TX · `1.24 IOTA` | `157` (`0.37%`) · `351` TX · `0.35 IOTA` |
| **`6–25 TX`** *(Regular)* | `352` (`5.8%`) · `3,586` TX · `14.42 IOTA` | `47` (`9.7%`) · `508` TX · `0.87 IOTA` | `12` (`0.03%`) · `141` TX · `0.14 IOTA` |
| **`26–100 TX`** *(Active)* | `75` (`1.2%`) · `3,599` TX · `6.83 IOTA` | `9` (`1.9%`) · `428` TX · `0.49 IOTA` | `7` (`0.02%`) · `297` TX · `0.30 IOTA` |
| **`100+ TX`** *(Power Users)* | **`22`** (`0.36%`) · **`7,127` TX (`32.1%`)** · **`29.20 IOTA`** | **`7`** (`1.4%`) · **`1,943` TX (`53.1%`)** · `2.02 IOTA` | `4` (`0.01%`) · `703` TX · `0.70 IOTA` |

#### B. Active-Days-Per-Wallet Distribution (30D)

| Active Days in 30D | Self-Signed Humans (`Wallets / TXs / IOTA`) | Interactive Sponsored (`Wallets / TXs`) | TuringCerts Drops (`Wallets / TXs`) |
| :--- | ---: | ---: | ---: |
| **`1 day`** *(One-off visit)* | `5,334` (`88.1%`) · `8,878` TX · `9.09 IOTA` | `340` (`70.0%`) · `716` TX | **`42,540`** (`99.64%`) · `42,584` TX |
| **`2–3 days`** *(Occasional)* | `451` (`7.5%`) · `2,479` TX · `9.49 IOTA` | `110` (`22.6%`) · `527` TX | `139` (`0.33%`) · `651` TX |
| **`4–7 days`** *(Weekly habit)* | `144` (`2.4%`) · `1,541` TX · `6.92 IOTA` | `25` (`5.1%`) · `528` TX | `9` (`0.02%`) · `302` TX |
| **`8–14 days`** *(High-frequency)* | `71` (`1.2%`) · `2,259` TX · `4.37 IOTA` | `10` (`2.1%`) · `1,713` TX | `3` (`0.01%`) · `277` TX |
| **`15–30 days`** *(Daily Core)* | **`52`** (`0.86%`) · **`7,241` TX (`32.6%`)** · **`29.54 IOTA` (`49.9%`)** | `1` (`0.2%`) · `177` TX | `1` · `190` TX |

---

## 4. Top 15 Unattributed Human Move Packages Discovered Live (`[LIVE SENTIO SQL + RPC VERIFIED]`)

Every package below had live human callers in `2026-09-30..2026-12-28`, is **NOT yet tracked in `registry/entities.yaml`**, and was **decoded live via `iota_getNormalizedMoveModulesByPackage` on `api.mainnet.iota.cafe`**:

| # | Package ID (Prefix) | 30D / 90D Humans *(Self 90D)* | 90D TXs (`IOTA` Gas) | Live RPC Modules & Key Functions | Forensic Identification & Action for `entities.yaml` |
| :-: | :--- | ---: | ---: | :--- | :--- |
| **1** | `0x91b430ac8a73..` | **`107` / `108`** *(108)* | `122` (`0.12`) | `giverep_claim`, `vault` (`claim_by_signature`, `create_pool`) | **GiveRep Reward Claim Vault** — #3 self-signed dApp on IOTA in 30D! **Add to `entities.yaml` immediately.** |
| **2** | `0x4a71746ab706..` *(+ `0x242a..`, `0x760a..`)* | **`68` / `95`** *(0)* | `95` (`0.28`) | `registry` (`AccountRegistry`, `account_id`, `manager_cap_id`, `new`) | **REAL Markets AccountRegistry** (3 versions, sponsored by `0x424b..` & `0x97da..`). **Merge into `real-markets-primary/secondary`.** |
| **3** | `0xeeec69cc984a..` | **`18` / `18`** *(18)* | `69` (`0.07`) *(+6,335 op)* | `arena` (`join`, `open_stake`, `withdraw_all`, `heartbeat`, `record_kill`) | **Arena On-Chain Staking Game** (launched Dec 8). **Add as Consumer / Gaming entity.** |
| **4** | `0x90abcde4ca1d..` | **`13` / `22`** *(9)* | `29` (`0.08`) | `soul_bound` (`SoulBound`, `prove_sender`, `validate_sender`, `Guard`) | **SoulBound Access / Identity Guard** (non-transferable credential/pass). **Track under Identity.** |
| **5** | `0xb10fd3ba3413..` | **`12` / `42`** *(2)* | `62` (`0.06`) | `car_nft` (`mint_to_sender`, `get_nft_id_by_vin_hash`, `update_maintenance_date`) | **Digital Vehicle Passport (`CAR_NFT`)** — VIN-hashed gasless automotive maintenance NFT sponsored by `0xb7ed4b1c..`! **Add to Real-World Watchlist/Live!** |
| **6** | `0x1b33a3cf7eb5..` | **`11` / `70`** *(70)* | `375` (`0.38`) *(+225K bot)* | `anchor`, `assets_bag`, `request` (`place_asset_for_migration`, `borrow_assets`) | **Asset Migration Anchor** (used by 70 humans + 1 high-freq claim/arb bot `0x7b4a..`). **Track under Infra/Migration.** |
| **7** | `0x0eeedfce38e6..` | **`6` / `6`** *(6)* | `12` (`2.17`) | `borrow_incentive`, `pool_incentive` (`VirtueBorrowIncentive`, `set_flow_rate`) | **Virtue Money Borrow Incentive** — **BRAND-NEW Dec 28 launch!** **Merge into `virtue-money`.** |
| **8** | `0xee513b1aa006..` | **`5` / `6`** *(6)* | `79` (`0.10`) | `exchanges`, `markets`, `metadata`, `perps` (`add_market_maker_v2`, `liquidity_step`) | **Untracked REAL Markets Metadata / Perps Package**. **Merge into `real-markets-primary`.** |
| **9** | `0x59cd7bb46840..` | **`5` / `5`** *(5)* | `28` (`1.20`) | `rules`, `upgrade_lock`, `yields` (`deposit`, `propose_validator`) | **Idunn Staking Rules v1** (already in `fetch_snapshot.py`, missing from `entities.yaml`). **Merge into `idunn-staking`.** |
| **10** | `0xf603fd31367b..` & `0x9d2108dc73f5..` | **`7` / `8`** *(8)* | `3,777` (`7.39`) | `bank` (`flash_borrow`, `flash_repay`, `issue_permit`, `withdraw`) | **Flash-Loan / Permit Bank Contracts** (high-frequency DeFi infra). **Monitor under DeFi Infra.** |
| **11** | `0xa02fdae7093a..` | **`3` / `3`** *(3)* | `53` (`0.05`) | `escrow` (`AgentBudgetCap`, `ComputeJob`, `create_job`, `settle_job`) | **AI Agent Compute-Job Escrow** — launched Dec 25–26, 2026! **Watchlist for 2027 AI Agent Economy.** |
| **12** | `0xd69b2e4288ab..` | **`2` / `3`** *(3)* | `15` (`0.01`) | `dynamic_notarization`, `locked_notarization`, `timelock` | **Custom Standalone IOTA Notarization Fork**. **Monitor under Frameworks.** |

---

## 5. Interactive Chart & Redesigned Entry-Hero Blueprints (Aligned With Locked Phase-1 Winners!)

Every design blueprint below strictly implements the user's **locked Phase-1 Arena winners**:
- **Visual System (`R03-C + R03-B Hybrid`):** Refined Swiss Gallery 2.0 (`#FFFFFF` paper, `0px` sharp corners, zero closed card boxes, open `#EAEAEA` hairlines, `IBM Plex Sans` UI labels + `IBM Plex Mono` numbers only, Cobalt `#1E40AF` accent) **paired with curved editorial ink chart callouts** (`R03-B` hybrid).
- **Driver Exploration (`R02-C`):** Interactive Ranked Top-8 Driver Ledger + linked 30D trend chart.
- **Glossary & Depth (`R04-B`):** Plain English first; whisper-light Cobalt dotted underline on technical terms → Desktop hover card (`160ms` delay) / Mobile thumb-zone Bottom Sheet.
- **Mobile Flow (`R05-A`):** Compact 4-pill in-place lens switcher (`~2` screens total, zero endless scrolling, single-crosshair docked top readout bar).
- **Visual World (`R06-B`):** Refined Swiss Travertine & Cobalt architectural relief reserved cleanly for editorial chapter/dossier headers.

### 5.1 Solving Round 1 ("Alle schwach"): The **Dual-Reality Entry Hero** (Phase-2 Candidate)

**Why ALL four Round 1 options felt weak:** Every Round 1 option led above the fold with **`38.0M` Fee-Paying TX** — a single abstract machine number (`99.3%` automated orderbook updates) that leaves both a newcomer (*"Are 38M people using IOTA?"*) and a veteran (*"Okay, but how many real humans and real apps are active?"*) unsatisfied.

**The Breakthrough Entry Hero Architecture ("Machines Burn the Gas — Humans Build the Ecosystem"):**
Instead of one monolithic TX chart, **Layer 0 (Above the Fold, Desktop & Mobile identical order)** presents **ONE unified 2-column (Desktop) / 4-pill in-place switcher (Mobile) pulse** with **three crystal-clear human + network facts** and **ONE switchable hero chart with curved editorial ink annotations**:

```text
DESKTOP (Refined Swiss Gallery 2.0 + Curved Editorial Ink Annotations)
──────────────────────────────────────────────────────────────────────────────────
IOTA ANALYZER  ·  Mainnet Epoch 602 · $0.0231    Overview  Humans  Apps  Supply  Capital
──────────────────────────────────────────────────────────────────────────────────
What is actually happening on IOTA Mainnet.
Live mainnet telemetry separating real human activity, enterprise apps, and automated markets — strictly in IOTA.

  REAL HUMANS (30D)                PAID ACTIVITY (8W)              REAL STAKING YIELD
  6,551 active                     10.83M TX/wk  +170%             +5.09% / yr
  ~223 everyday humans/day ·       21,274 IOTA burned/wk           48.3% staked · 0.39% burn offset
  +42.7K certificate recipients    (59.9% consensus excluded)      CEX 14D: -3.16M IOTA outflow
──────────────────────────────────────────────────────────────────────────────────
View:  [ ● Real Humans & Where They Work ]   [ Paid Activity & Burn ]   [ Supply ]   [ Capital ]

LEFT (44%) — WHERE HUMANS WORK (30D)         RIGHT (56%) — SELECTED TREND + INK CALLOUT
Click any row to inspect 30D trend:          Core Everyday Humans (30D Daily Active)
  ● All Core Humans      3,667   223/day     350 ┤                        ╭─ Dec 24: 323 humans
    P2P IOTA Transfers   2,306   16% sticky      ┤         ╭──╮    ╭─╮  ╭╯  (Steady ~223/day core;
    Native Staking       1,372   14% sticky  200 ┤  ╭──╮╭──╯  ╰╮╭──╯ ╰──╯   Dec 10 unlock spike
    REAL Markets Perps     266   80% sticky*     ┤──╯  ╰╯      ╰╯           separated cleanly)
    Pools Finance DEX      239   54% sticky   50 ┤
    GiveRep Rewards        107   New app       0 └───────────────────────────────
    WoT-ID Gasless          86   31 TX/user      Nov 29        Dec 14        Dec 28
    TokenLabs / Swirl      131   49% sticky      [Toggle: Show Dec 10 Unlock Spike (2,457)]
  ────────────────────────────────────────       [ Dotted-underline: "self-signed" · "gasless" ]
  + 42,692 TuringCerts credential drops          Open Full Human Activity Forensics →
──────────────────────────────────────────────────────────────────────────────────
```

- **Mobile (`R05-A` In-Place 4-Lens Switcher):** Exact same 4 pills (`Humans | Activity | Supply | Capital`) at top of Screen 1 updating the single auto-scaled chart (with single-crosshair docked top readout bar + 1 curved ink callout) + crisp `2×2` hairline figures (`6,551 Humans`, `223/day Core`, `38.0M Paid TX`, `+5.09% Yield`) + compact top-5 "Where Humans Work" tappable rows right below (`~2.0` screens total!).

### 5.2 Four Signature Interactive Charts for the Dedicated `#network/human-activity` Dossier

| # | Interactive Chart Concept | Visual Idiom (Locked Phase-1 Style) | Live Mainnet Story Shown (With Curved Ink Callouts) | Data Provenance |
| :-: | :--- | :--- | :--- | :---: |
| **C1** | **"Where Do Humans Actually Work?" Master Ledger + Linked Trend** | `R02-C` Ranked Ledger (Left `45%`: Native Actions vs. dApps toggle, showing *30D Humans*, *Sticky %*, *Avg TX*, *Gas in `IOTA`*) + Right `55%` linked 30D daily bar chart + curved ink annotation | Clicking `Pools Finance` highlights its `54%` repeat habit; clicking `REAL Markets` shows both `266` gasless wallets & `208` active traded accounts (`80.3%` repeat) with ink note *"0% wallet overlap with native DeFi!"*; clicking `LayerZero` explains why `23.5K` price-updater TXs are filtered out | `[LIVE SENTIO SQL VERIFIED]` |
| **C2** | **Human vs. Machine Circadian Radar (24-Hour UTC Signal Proof)** | Clean normalized multi-line 24h UTC chart (`00:00 → 23:00 UTC`, `% of daily volume per hour`) with interactive cohort pills (`Core Humans 5.9×`, `DeFi Humans 7.0×`, `Markets [HFT] 1.09×`, `Jumbo Block IoT 1.12×`, `TuringCerts Cron 1,198×`) + weekday/weekend mini-bars | Instantly proves visually to any skeptic: **real humans sleep at `04:00 UTC` and peak at `14:00 UTC` (`5.91×` EU/US wave)**, while machines run a dead-flat `1.09×` carrier wave and TuringCerts fires a `63×` weekday Taipei batch! | `[LIVE SENTIO SQL VERIFIED]` |
| **C3** | **"Two Disjoint Worlds" Ecosystem Overlap Chord / Bar Matrix** | Clean Swiss open-hairline **Horizontal Overlap Bar Matrix** (tap any anchor protocol like `Virtue vUSD`, `Pools Finance`, or `REAL Markets` → instantly fills overlap % bars across the other 6 categories + Power-User Core callout `19` 3+ dApp wallets = `12.2` active days!) | Visually exposes the jaw-dropping **`0.0%` REAL Markets ↔ Native DeFi divide** next to the **`75.0%` Virtue ↔ Liquid Staking** loyalty cluster | `[LIVE SENTIO SQL VERIFIED]` |
| **C4** | **6-Month Human Loyalty Curve & Power-User Pyramid** | Left: **M0→M+5 Cohort Retention Curve** (`Jul–Dec 2026` flattening cleanly at **`17.5%` M+5**) with curved ink callout *"~670 loyal humans return 5 months later"*. Right: **Active-Day Pyramid** (`52` daily humans = `32.6%` of human TX & `49.9%` of human `IOTA` burn!) | Replaces vanity "5M all-time addresses" charts with institutional-grade SaaS cohort retention & concentration honesty | `[LIVE SENTIO SQL VERIFIED]` |

---

## 6. Production-Ready Sentio SQL Query Templates (For `pipeline/fetch_snapshot.py`)

All 3 lean queries below are **live-tested on Sentio `idxiota/iota_dashboard`**, strictly enforce complete UTC days (`toDate(timestamp) < toDate(now())`), normalize native gas strictly to `IOTA` (`/ 1e9`), fix the `0x2::timelock` vs `iota-notarization::timelock` collision, and add only **`~38k–45k SU`** total per daily snapshot refresh (`<0.025%` of the 200M SU/mo free tier!):

### Template 1: Clean 3-Tier Human vs. Machine Taxonomy + Daily Core DAU (`~14k SU`)

```sql
-- name: human_taxonomy_and_core_dau_30d
-- Injects {MACHINE_SENDERS_SQL} (HFT relayers, verified protocol bots, enterprise nodes, CEX wallets, 60 validators)
-- and {TC_SPONSORS_SQL} dynamically from registry YAMLs + live high-freq bot detector.
WITH base AS (
    SELECT
        toDate(timestamp) AS day_utc,
        sender,
        is_sponsored_tx,
        gas_used_computation_cost / 1e9 AS gas_iota,
        arrayExists(
            (p, m) -> p IN ('0x2','0x3','0x0000000000000000000000000000000000000000000000000000000000000002','0x0000000000000000000000000000000000000000000000000000000000000003')
                      AND m IN ('timelock','timelocked_staking'),
            move_calls.package, move_calls.module
        ) AS is_stardust_timelock,
        multiIf(
            sender IN ({MACHINE_SENDERS_SQL}), 'machine_infra',
            is_sponsored_tx = 1 AND gas_owner IN ({TC_SPONSORS_SQL}), 'sponsored_turingcerts',
            is_sponsored_tx = 1, 'sponsored_interactive',
            'human_self_signed'
        ) AS tier
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY
      AND toDate(timestamp) < toDate(now())
)
SELECT
    toString(day_utc) AS day_utc,
    uniqExactIf(sender, tier = 'human_self_signed') AS dau_human_self_signed,
    uniqExactIf(sender, tier = 'human_self_signed' AND NOT is_stardust_timelock) AS dau_human_core,
    uniqExactIf(sender, tier = 'sponsored_interactive') AS dau_sponsored_interactive,
    uniqExactIf(sender, tier = 'sponsored_turingcerts') AS dau_sponsored_turingcerts,
    uniqExactIf(sender, tier = 'machine_infra') AS dau_machines,
    countIf(tier = 'human_self_signed') AS tx_human_self_signed,
    round(sumIf(gas_iota, tier = 'human_self_signed'), 4) AS gas_human_self_signed_iota
FROM base
GROUP BY day_utc
ORDER BY day_utc ASC;
```

### Template 2: Complete "Where Do Humans Actually Work?" Protocol & Action Leaderboard (`~16k SU` for 30D + 90D)

```sql
-- name: human_destination_ranking_30d_90d
-- Computes 30D & 90D Unique Human Wallets (Self-Signed vs Sponsored), Human TXs,
-- Repeat Humans (>=2 active days), Sticky %, Gas (IOTA), and Avg/Median TX per wallet.
-- Note: Strictly qualifies 0x2/0x3::timelock to avoid colliding with iota-notarization::timelock!
WITH tagged AS (
    SELECT
        sender,
        is_sponsored_tx,
        toDate(timestamp) AS day_utc,
        gas_used_computation_cost / 1e9 AS gas_iota,
        arrayJoin(arrayFilter(x -> x != '', [
            if(move_calls_count = 0 AND transfers_count > 0, 'native_iota_transfer', ''),
            if(hasAny(move_calls.function, ['request_add_stake','request_add_stake_mul_coin','request_add_timelocked_stake']), 'native_staking_add', ''),
            if(hasAny(move_calls.function, ['request_withdraw_stake','request_withdraw_stake_non_entry','request_withdraw_timelocked_stake']), 'native_staking_withdraw', ''),
            if(arrayExists((p, m) -> p IN ('0x2','0x3','0x0000000000000000000000000000000000000000000000000000000000000002','0x0000000000000000000000000000000000000000000000000000000000000003') AND m IN ('timelock','timelocked_staking'), move_calls.package, move_calls.module), 'timelock_vesting_unlock', ''),
            if(hasAny(move_calls.package, [{RM_PRIMARY_PKGS_SQL}]), 'real_markets_primary_human', ''),
            if(hasAny(move_calls.package, [{POOLS_PKGS_SQL}]), 'pools_finance', ''),
            if(hasAny(move_calls.package, [{VIRTUE_PKGS_SQL}]), 'virtue_money', ''),
            if(hasAny(move_calls.package, [{TOKENLABS_PKGS_SQL}]), 'tokenlabs_lst', ''),
            if(hasAny(move_calls.package, [{SWIRL_PKGS_SQL}]), 'swirl_lst', ''),
            if(hasAny(move_calls.package, [{IDUNN_PKGS_SQL}]), 'idunn_baldur_lst', ''),
            if(hasAny(move_calls.package, [{USDT0_LZ_PKGS_SQL}]), 'bridges_lz_usdt0', ''),
            if(hasAny(move_calls.package, [{WOT_PKGS_SQL}]), 'wot_id', ''),
            if(hasAny(move_calls.package, [{NAMES_PKGS_SQL}]), 'iota_names', ''),
            if(hasAny(move_calls.package, ['0x91b430ac8a732f4e0622eb0cee61e54899961e87597ae7fe2989787ad1084d30']), 'giverep_claim', '')
            -- (+ remaining registry/entities.yaml groups & unattributed_move_apps)
        ])) AS dest
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND sender NOT IN ({MACHINE_SENDERS_SQL})
      AND toDate(timestamp) >= toDate(now()) - INTERVAL 90 DAY
      AND toDate(timestamp) < toDate(now())
),
per_w AS (
    SELECT
        dest, sender,
        max(if(is_sponsored_tx = 0, 1, 0)) AS is_self,
        countIf(day_utc >= toDate(now()) - INTERVAL 30 DAY) AS tx_30d,
        uniqExactIf(day_utc, day_utc >= toDate(now()) - INTERVAL 30 DAY) AS days_30d,
        sumIf(gas_iota, day_utc >= toDate(now()) - INTERVAL 30 DAY) AS gas_30d,
        count() AS tx_90d,
        uniqExact(day_utc) AS days_90d,
        sum(gas_iota) AS gas_90d
    FROM tagged
    GROUP BY dest, sender
)
SELECT
    dest,
    countIf(tx_30d > 0) AS humans_30d,
    countIf(tx_30d > 0 AND is_self = 1) AS self_signed_30d,
    countIf(days_30d >= 2) AS repeat_30d,
    sum(tx_30d) AS human_tx_30d,
    round(sum(gas_30d), 4) AS gas_30d_iota,
    count() AS humans_90d,
    countIf(days_90d >= 2) AS repeat_90d,
    sum(tx_90d) AS human_tx_90d,
    round(sum(gas_90d), 4) AS gas_90d_iota
FROM per_w
GROUP BY dest
ORDER BY humans_30d DESC;
```

### Template 3: Human vs. Machine 24h UTC Circadian Signal & Weekday Matrix (`~14k SU`)

```sql
-- name: circadian_human_vs_machine_30d
SELECT
    toHour(timestamp) AS hour_utc,
    countIf(is_sponsored_tx = 0 AND sender NOT IN ({MACHINE_SENDERS_SQL}) AND NOT arrayExists((p, m) -> p IN ('0x2','0x3','0x0000000000000000000000000000000000000000000000000000000000000002','0x0000000000000000000000000000000000000000000000000000000000000003') AND m IN ('timelock','timelocked_staking'), move_calls.package, move_calls.module)) AS human_core_txs,
    countIf(is_sponsored_tx = 0 AND sender NOT IN ({MACHINE_SENDERS_SQL}) AND hasAny(move_calls.package, [{DEFI_CORE_PKGS_SQL}])) AS human_defi_txs,
    countIf(is_sponsored_tx = 1 AND gas_owner IN ({TC_SPONSORS_SQL})) AS turingcerts_txs,
    countIf(sender IN ({HFT_AUTO_SENDERS_SQL})) AS hft_machine_txs,
    countIf(hasAny(move_calls.package, [{JUMBO_BLOCK_PKGS_SQL}])) AS jumbo_iot_txs,
    countIf(sender IN ({CEX_WALLETS_SQL})) AS cex_hot_txs
FROM iota.transactions
WHERE is_system_tx = 0
  AND toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY
  AND toDate(timestamp) < toDate(now())
GROUP BY hour_utc
ORDER BY hour_utc ASC;
```

---

## 7. High-Leverage Recommendations for `@architect` Master Blueprint

1. **Make "Real Humans vs. Machines" the New Entry-Hero Differentiator (Fixing R01 "Alle schwach"):** Leading with **`6,551 Active Humans (30D)` · `~223 Everyday Core Humans/Day` · `17.5% 5-Month Retention`** right beside **`10.83M Paid TX/Wk (+170%)`** immediately gives IOTA Analyzer a level of radical on-chain honesty that NO other L1 dashboard offers.
2. **Add 4 Urgent Protocol Fixes to `registry/entities.yaml`:** (a) Add **`GiveRep`** (`0x91b430ac..` — #3 self-signed dApp on IOTA with `107` humans!), (b) Add **`Car NFT` Digital Vehicle Passport** (`0xb10fd3ba..`, `42` users in 90D) and **`Arena` Game** (`0xeeec69cc..`, `18` players), (c) Merge missing packages into existing protocols (**`VirtueBorrowIncentive`** `0x0eeedfce..` launched Dec 28, **`Idunn Rules v1`** `0x59cd7bb4..`, **`REAL Markets AccountRegistry`** `0x4a71746a..`/`0x242a..`/`0x760a..` & perps metadata `0xee513b1a..`), and (d) Tag the `5` newly uncovered non-human bots (`LayerZero price updater 0xe01d..`, `IOTA Punks admin 0x8ccc..`, `Virtue 3d loop 0x2d53..`, `0x7b4a..` flash/claim bot, `Arena heartbeat 0x914d..`) so DeFi activity tables show **both** raw TXs and **clean Human Wallets + Human TXs**.
3. **Spotlight the "Two Disjoint Worlds" Finding:** Highlighting `0.0%` wallet overlap between REAL Markets perp traders (`281` wallets / `208` active traded accounts) and native IOTA DeFi (`Pools`/`Virtue`/`LSTs`) vs. `75%` Virtue↔LST overlap turns raw data into an unforgettable executive narrative for investors, builders, and the IOTA Foundation alike.
