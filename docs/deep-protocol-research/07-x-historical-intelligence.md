# Historical X (x.com) & Obsidian Intelligence Dossier — IOTA Ecosystem Protocols

**Compiled:** 2026-12-29 (via logged-in T3 `default` browser session on `x.com` + Obsidian `brain` vault `40_Wissen/IOTA/`)  
**Scope:** Historical primary-source posts from official protocol accounts (`@Virtue_Money`, `@turing_certs`, `@PoolsFinance`, `@HelloOrobo`, `@TWINGlobalOrg`, `@jumboblock_de`, `@TokenLabsX`, `@Idunnstaking`, `@IotaPunks_71`, `@swirlstake`, `@Liquidlink_io`, `@ObjectID_io`, `@dlt_green`, `@iota`) and independent IOTA on-chain researchers (`@whatmicha`, `@iotadotnews`, `@theiotafeed`, `@ChainAffairs`, `@Salimasbegum`, `@tanglelytics`, `@id_iota`).  
**Unit Invariant:** All native token figures normalized strictly to **`IOTA`**.

---

## 1. DeFi, Stablecoins & Liquid Staking — Crucial Historical Context & Live Clues

### 1.1 Virtue Money (`VUSD`) — Oracle Attack, Relaunch, PSM & Public SkyEye Dashboard (`@Virtue_Money`, `@TokenLabsX`)
- **Public Transparency Dashboard (`info.virtue.money` — "Virtue SkyEye"):** Announced **2025-12-02** ([post](https://x.com/Virtue_Money/status/1995884318313381899), [link](https://x.com/Virtue_Money/status/1995884522366283884)): *"track the full liquidation history in our public dashboard, view active CDP positions, audit collateral types, review repayment flows, and explore protocol-wide historical patterns."* **Actionable clue:** Inspect `info.virtue.money` (and its underlying API/queries) alongside direct on-chain Trove/StabilityPool reads!
- **Aug 28–29, 2026 Oracle Manipulation Attack & Freeze:**
  - **2026-08-29** ([post](https://x.com/Virtue_Money/status/2093733984463470671)): Protocol frozen; **47 abnormal liquidation events affected 45 users**; VUSD became materially undercollateralized ([warning](https://x.com/Virtue_Money/status/2093733986325631180)).
  - **2026-08-30** ([TokenLabs](https://x.com/TokenLabsX/status/2093996844502122946)): >1/3 of IOTA community validators applied a deny-list freezing attacker wallets to stop dumping while remediation was negotiated.
  - **2026-08-30 & 2026-09-10 Reconciliation** ([post](https://x.com/Virtue_Money/status/2097922872845209852)): Exact impact across the 47 liquidated positions: **`23,215,117 IOTA`-equivalent collateral removed** to clear **`455,102.94 VUSD` debt** (~`$904,939` at untainted snapshot price `1 IOTA = $0.0389806` on 2026-08-28 21:51:13 UTC). Non-liquidated user collateral remained intact.
  - **2026-10-01** ([post](https://x.com/Virtue_Money/status/2105492599884947775)): Validators declined Plan A (protocol-level upgrade to recover attacker funds), shifting remediation to Plan B.
  - **2026-10-19 Relaunch + PSM** ([post](https://x.com/Virtue_Money/status/2112185188965040533)): Protocol relaunched with **Peg Stability Module (PSM)** live, enabling **`USDT0` → `VUSD` 1:1 minting**.
  - **2026-12-17 & 2026-12-23 Plan B First Repayment Completed** ([post](https://x.com/Virtue_Money/status/2135768141175341187)): **`8,490,000 IOTA` sent to 45 affected wallets**, covering **`73.55%`** of each net claim (up from `59.55%` estimate thanks to StealthEX recovery & stIOTA/vIOTA redemption); **`26.45%` remains outstanding**.
- **Storytelling Gold for Charts:** Plotting historical liquidations across the IOTA price chart MUST visually annotate the **Aug 28, 2026 Oracle Exploit Spike (47 abnormal liquidations)** separately from organic market liquidations, AND plot the **Plan B Recovery Progress (`73.55%` / `8.49M IOTA` repaid)** alongside the live **Liquidation Wall vs. Earn / Stability Pool Buffer**!

### 1.2 Liquid Staking Shift: Swirl Wind-Down vs. TokenLabs (`vIOTA`) vs. Idunn (`IDUNN` & `BALDUR`)
- **Swirl (`stIOTA`) Orderly Wind-Down:** Announced **2026-11-20** ([post](https://x.com/swirlstake/status/2123860120832446858)) — operating costs outweighed protocol value; orderly exit timeline. As of **2026-12-26** ([post](https://x.com/id_iota/status/2136779056129376508)), **`5.32M IOTA`** remained in `stIOTA` out of **`21.35M IOTA`** total IOTA LST market (**`12.31M IOTA` / `57.6%`** in TokenLabs `vIOTA`; **`17.5%`** in Idunn `IDUNN + BALDUR`).
- **Idunn Staking (`IDUNN` + `BALDUR`) Automated Governance & Validator Rebalancing:**
  - **2026-12-21** ([post](https://x.com/Idunnstaking/status/2135102895834140943)): **`BALDUR`** launched on Mainnet — spreads stake automatically across **20 validators in 7 countries** for decentralization (whereas **`IDUNN`** optimizes pure yield); immutable core with direct on-chain exit without website ([post](https://x.com/Idunnstaking/status/2133524404001022136)). Crossed `~2.94M IOTA` combined by Dec 23 ([post](https://x.com/Idunnstaking/status/2135720515859865622)).
  - **2026-12-26 Automated Smart-Contract Validator Rotation** ([post](https://x.com/Idunnstaking/status/2136903914590978092)): Smart contract automatically replaced `iota.guru` (`11.965%` 7-epoch APY) with `Blockscope.net` (`12.476%`, `+0.512 pp` > fixed `0.5%` rotation threshold) with zero manual intervention! **Killer Chart Idea:** Live Validator Allocation & Automatic Rotation Log for `IDUNN` / `BALDUR` + **Swirl Exit Migration Tracker** showing where unstaked `stIOTA` flows (`vIOTA` vs. `IDUNN/BALDUR` vs. native staking)!
- **TokenLabs (`vIOTA`, DEX, FORGE Launchpad):**
  - Launched **FORGE** (`tokenlabs.network/forge`, **2026-05-19**, [post](https://x.com/TokenLabsX/status/2056505458949488668)) — 100% on-chain bonding-curve token launchpad where every trade burns `$TLN` (and graduates to TokenLabs AMM!).
  - Launched **`vIOTA/USDT0` pool + TLN farm** (`0.3%` swap fee, **2026-10-05**, [post](https://x.com/TokenLabsX/status/2107149066761109750)).

### 1.3 REAL Markets, Pools Finance, Bridges (`USDT0`, Stargate), LiquidLink & IOTA Punks
- **REAL Markets Forensics (`@theiotafeed`, `@iotadotnews`, `@Salimasbegum`, `@IotaPunks_71`):**
  - **2026-10-18/19** ([Iota Feed](https://x.com/theiotafeed/status/2111937770625319367), [IOTA News](https://x.com/iotadotnews/status/2126677742787916155)): Publicly uncovered via REAL Markets' GitHub Rust SDK (`github.com/realmarkets/...`, `real.xyz`) as an invite-only "private mainnet" perps DEX settling on IOTA L1; docs had zero mentions of IOTA; early vault showed 1 market-maker account holding 80% of deposits.
  - **2026-11-13** ([IOTA News](https://x.com/iotadotnews/status/2121242680336273660)): Sample showed `99.1%` of fee-paying TXs paid by just 5 REAL Markets infrastructure wallets.
  - **2026-12-05** ([IOTA News](https://x.com/iotadotnews/status/2129214214384320830)): PULSE discovered a **second identical REAL trading instance** on Mainnet PLUS an associated **"Pre-TGE REAL Token"** funded from adjacent wallets!
  - **2026-12-22** ([PULSE](https://x.com/IotaPunks_71/status/2135057995675713539)): Market **#13 (`NVDA-USDT`)** went live on IOTA L1!
- **Pools Finance (`@PoolsFinance`):** Whitelisted pools include `$vIOTA/$stIOTA`, `$CYB/$stIOTA`, `$iBTC/$stIOTA` (Feb 2026, [post](https://x.com/PoolsFinance/status/2023704021853258060)); CLMM upgrade teased Nov 2025 ([post](https://x.com/PoolsFinance/status/1993198154548654124)). Low recent X cadence since Feb 2026 — verify active CLMM vs. legacy pools directly on-chain!
- **USDT0 / LayerZero / Stargate (`@IotaPunks_71`, `@StargateFinance`):**
  - **2026-12-29 LIVE** ([PULSE Bridge Watch](https://x.com/IotaPunks_71/status/2137907623542632451)): **`1.98M USDT0`** supply on IOTA L1 (**`+11.48%` in 24h**, up from `1.75M` on Dec 25!), **`1,530` transfers all-time**, **`3-of-3` DVN quorum**.
  - **2025-12-05** ([Stargate](https://x.com/StargateFinance/status/1997077662461055261)): IOTA live on Stargate with **`$CYB` (`@cyberperp`)** as the first cross-chain Stargate asset!
- **LiquidLink (`@Liquidlink_io`):** Live since Jun 2025 (Swirl points `1 pt/hr/stIOTA`, Virtue VUSD borrow points Nov 2025, `10M IOTA` 10th-anniversary ecosystem campaign Nov 2025, TokenLabs LP tracking Feb 2026).
- **IOTA Punks & IOTA EVM Sunset (`@IotaPunks_71`, `@iota`):**
  - **CRITICAL ECOSYSTEM DEADLINE:** **IOTA EVM (L2) shuts down permanently on January 31, 2027** (withdrawal-only since Dec 18 after Dec 5–6 L2 exploits; IOTA L1 unaffected). **IOTA Punks** holders must bridge L2 NFTs to L1 before Jan 31, 2027 ([pinned post](https://x.com/IotaPunks_71/status/2133947061704036455)) — tracking **L2→L1 NFT & asset migration progress** ahead of Jan 31 is a timely, high-interest visual!
  - `@IotaPunks_71` (`pulse.iotapunks.com`) also tracks **IOTA Names Quick-Renew** (batching up to 50 names/TX), registration/auction trends, and expiration alerts!

---

## 2. Real-World Projects — High-Signal X Forensics & Hidden Details

### 2.1 Salus Platform (`@salusplatform`, `@whatmicha`, `@iota`, `@Salimasbegum`)
- **Public Verification URL Pattern Found!** `@whatmicha`'s 7-part forensic thread (**2026-12-23**, [thread 1/7](https://x.com/whatmicha/status/2135723320192520350) → [2/7](https://x.com/whatmicha/status/2135723326039581051)) revealed:
  - Dec 19, 2026: **2 new Salus Digital Warehouse Receipts (DWRs)** for metal concentrates tokenized on IOTA Mainnet; one parcel had its financing offer accepted **6 days before** its DWR NFT minted, and was updated on-chain with **Funder Holding Certificate `FHC-261219-001`**.
  - **Direct Web DWR Verification URL:** `app.salusplatform.com/dwr/<uuid>` (e.g., `app.salusplatform.com/dwr/a37f5c1c-e...`)! **Actionable clue for `turing-salus-forensics`:** Check on-chain Salus NFT URLs/metadata fields to see if full public DWR verification pages expose exact mineral type, weight, warehouse, grade, and dates!
  - **Reported Scale & Minerals:** Co-founder **James Rilett** (former CPO of Open Mineral) reported **`>$5M` in critical minerals tokenized across `80` trades** — specifically **Tantalum, Tin, and Niobium** ([IOTA](https://x.com/iota/status/2135759839783522333), [Salima](https://x.com/Salimasbegum/status/2133180051998806246)).
  - **Institutional Funder Clue:** **TradeFlow's Critical Minerals Trade Flow Fund S.P.** (Cayman Islands, est. Jan 2024, **LEI `254900OGJ1ZI0RZWAW60`**) publicly confirmed financing African critical mineral exports to the US through Salus (direct attribution of the Dec 19 NFTs remains open). Also noted `begonia.iota` funded the Salus issuer wallet with `1 IOTA` on Nov 11, 2 days prior to v2 NFT deployment.

### 2.2 TuringCerts / Turing Space (`@turing_certs`, `@Salimasbegum`, `@ChainAffairs`, `@IotaPunks_71`)
- **Massive Live Scale & Named Institutional Deployments:**
  - **Tech Stack** ([post](https://x.com/turing_certs/status/2047661845872308453)): DIDs + IETF SD-JWT VCs via **IOTA Identity**, tamper-proof anchoring via **IOTA Notarization**, zero-friction UX via **IOTA Gas Station** (`100%` gasless — `1.41M+` TXs anchored all-time!).
  - **Publicly Announced Deployments** ([post](https://x.com/turing_certs/status/2049100278457328025), [Salima Dec 28](https://x.com/Salimasbegum/status/2137313515308204440)):
    1. **Taishin Shin Kong** (Taiwan's 4th-largest financial group): Completed PoC for **Human + AI Agent Identity** across banking, insurance, and securities.
    2. **Taiwanese Financial Group Bank Notices (`@ChainAffairs` Dec 28, [post](https://x.com/ChainAffairs/status/2137538899388076353)):** **1 single sender generated `93%` of all IOTA notarizations in a single week** — on-chain/public trail points to a Taiwanese financial giant saving `>NT$10M/yr`; **`2M` bank notices/yr cost only `~$244` in IOTA gas fees**!
    3. **WHO Volunteers:** **`12,000+`** credentials across `150+` countries.
    4. **Taiwan Renewable Energy Certificates (T-RECs):** **`3.5M+`** verified.
    5. **Global Issuers:** **`500+`** organizations issuing via TuringCerts.
    6. **Japan 2027 Rollouts:** **Jan 10, 2027 Osaka Anti-Scalping Ticketing** (pro-sport cheerleading event) + signed contract for **Japan Tax-Free Shopping** digital proofs!
  - **Observed On-Chain Surge Spikes:** Dec 16 (`706 TX/day`, `+407%`) → Dec 24 (`4,143 TX/day`, `+1,947%` vs. 7D avg!).

### 2.3 Jumbo Block (`@jumboblock_de` — ZANNI GROUP)
- **Two Separate Live Mainnet Uses Confirmed on X!**
  1. **`JB-ANCHOR-V1` Rainwater Retention IoT Dashboard** ([post](https://x.com/jumboblock_de/status/2133525951199735912)): Running on Mainnet since Jul 17/21, 2026; `JB-ANCHOR-V1` live since **Nov 21, 2026**, anchoring every **30 minutes** (`48 TX/day = 17,520 TX/yr` per plant, costing *"less than a cup of coffee per year"*). **Critical Privacy Architecture Confirmed Directly by Founder:** Sensor readings & locations stay with the operator; **each installation uses its own separate chain and own wallet** so customers cannot be linked on-chain! Therefore, tracking **unique active `JB-ANCHOR-V1` sender wallets** directly measures **number of live commercial installations**!
  2. **`jb-integrity` Website Integrity Anchoring — LAUNCHED EARLY ON DEC 24, 2026!** ([post](https://x.com/jumboblock_de/status/2136122045972856844)): Originally planned for 2027, accelerated live Dec 24 due to AI-assisted website attacks! Every approved release of `jumboblock.de`, `zanni.de`, and `jumboblockmusic.com` is anchored publicly on IOTA Mainnet and verified via the `"H"` (Health) button (`#NIS2`, `#KRITIS`, `#ISO27001`). **Actionable clue:** Check on-chain for a NEW Jumbo Block / `jb-integrity` package or wallet starting ~Dec 24!

### 2.4 Orobo (`@HelloOrobo` — TOTM Technologies), TWIN / TLIP / Trade Finance, IncucaiID, Siemens, ObjectID, WoT-ID, GLEIF
- **Orobo:** Majority stake acquired by **TOTM Technologies** (Dec 7, 2026, [post](https://x.com/HelloOrobo/status/2129721587633181039)); MoU with **`@ZKVProtocol` (zkVerify)** for **Zero-Knowledge Mango Agricultural Cold-Chain PoC** (temperature/time bounds verified without exposing raw sensors — picked up by `@wallstreetbets`, `43.3K` views!); EU Battery Passports (Feb 2027), ASEAN DEFA, PPWR, Singapore Environment Council (SEC), Chinese manufacturers via Shenzhen IEIC!
- **IOTA Trade Finance Platform (Coffee Shipment Pilot):** First financed deal = **640 bags green coffee (Nairobi, Kenya → New Orleans, USA)**, `~18` notarized documents (`LockedNotarization` on `0x909ce9dc...`, incl. Holding Certificate `B8NK2wxh...` & Storage Warrant `3QK9fFpD...` on Nov 27 costing just **`0.00972 IOTA`** total!). Public platform slated early 2027.
- **TWIN & TLIP (`@TWINGlobalOrg`, `@whatmicha`):** Named in **BIS Project Aperta** report (Oct 2026) and **Konrad-Adenauer-Stiftung (KAS)** 36-month Kenya digital trade policy brief (Dec 26, 2026); Horizon Europe **MISSION** maritime project (`€8.92M`, COSCO/DFDS/Finnlines) cited on X; regulatory catalysts: EU CBAM (Jan 2026), eFTI (Jul 2027), EU ViDA e-invoicing (Jul 2030).
- **IncucaiID (`@iota`, `@incucaioficial`, `@Extrimian`):** Live since Jul/Aug 2026 under Argentina **Resolution 199/2026** — **25 verifiable institutional identities** (INCUCAI + 24 provincial agencies), zero patient data on-chain, cryptographic document signing only.
- **Siemens / ifak TrustPass (`@Salimasbegum`, `@Vrom14286662`):** Showcased live at **SPS 2026 Nuremberg** (Nov 24, 2026) — verifiable industrial asset lifecycle records on IOTA Mainnet; Siemens explicitly stated industrial clients reject centralized databases and demand cross-organizational sovereignty.
- **ObjectID (`@ObjectID_io`, `@dlt_green`):** Live on Mainnet since Jun 18, 2025; launched **ObjectID GS1 Integration Hub** (Feb 2026) for GS1-native digital twins & document notarization; live commercial user **`@dlt_green`** uses ObjectID for on-chain PDF verification of Staking Reports!
- **Web of Trust ID (`wot.id`, `@dlt_green`, `@Vrom14286662`, `@iotadotnews`):** Built by **Axel (`wotAX`)** — quantum-safe self-sovereign identity, encrypted communication, file vault & asset exchange on IOTA Mainnet Beta; **`@dlt_green`** opened the first official partner group on Dec 23, 2026!
- **GLEIF vLEI (`@DomSchiener`, `@iota`):** Official partnership (Sep 2025) linking GLEIF's `3M+` legal entity identifiers with IOTA verifiable credentials & ICC UK "Next-Generation Trade Corridors".

---

## 3. Macro Security-Budget Debate & Newly Discovered Projects NOT Yet in `registry/entities.yaml`!

- **The #1 Community Macro Debate on X (Dec 27–28, 2026):** `@iotadotnews` showed 1 full year of Mainnet (`2025-12-22 → 2026-12-22`) distributed **`~279.96M IOTA` in staking rewards vs. only `5.31 IOTA` in fee tips** — sparking the **"Security Budget vs. Enterprise Affordability"** debate (`@Deep_Sea_Iotan`, `@ChainAffairs`, `@RavelAlphaHQ`, `@id_iota`): ultra-cheap gas (`$244/yr` for `2M` bank notices, `0.00972 IOTA` for coffee trade proofs) drives enterprise adoption, while HFT perps (`REAL Markets`, `148.5K+ IOTA` burned since Oct 2026) currently drive almost all fee burn. **This duality is the single most compelling macro narrative for IOTA Analyzer!**
- **Whale/Validator Event Spotted on X:** `@tanglelytics` caught a **`262M IOTA` unstake** (`+854.4K IOTA` rewards, ~95% of stake) at validator **Kiln** on Dec 17, 2026 — proving **Large Validator Stake Rotation Alerts** are killer content!
- **Newly Spotted Projects on X Worth Checking in Mainnet Census (Not Yet in `registry/entities.yaml`):**
  1. **`@VeriPura`** — SHA-256 anchoring of private trade documents on IOTA for border inspection (`PASS / FLAG / NOT CHECKED`) — check Notarization/unknown callers!
  2. **`@getbreezance` (formerly Deposy)** — Website CO₂ savings anchored optionally on IOTA Ledger — check Notarization/unknown callers!
  3. **`jb-integrity` (ZANNI GROUP / Jumbo Block)** — Live Dec 24, 2026 website-state anchoring (`jumboblock.de`, `zanni.de`, `jumboblockmusic.com`) — check new wallet/package!
  4. **`TokenLabs FORGE` & `TokenLabs DEX`** (`tokenlabs.network/forge`) — Mainnet bonding-curve launchpad burning `$TLN` + `vIOTA/USDT0` AMM!
  5. **`@Cyberglow_CYB`** (`GlowID`, `GlowBooking`, `PayLink`, `Object Passport`, `La Simulación`) — active solo builder currently shipping on Testnet (Watchlist for 2027 Mainnet!).
  6. **`@switchboardxyz`** — Oracle data feeds mentioned by `@iota` (Sep 2025) — check if live Mainnet package exists alongside Pyth!
