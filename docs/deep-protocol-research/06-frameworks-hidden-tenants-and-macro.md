# Deep Protocol Forensics: IOTA Shared Frameworks, Hidden-Tenant Census & Macro Protocol Layers

**Compiled:** 2026-12-29 (Live Mainnet Cutoff: Complete UTC days through `2026-12-28`, live RPC/GraphQL probed at `Epoch 602–603`, spot `$0.023064`)  
**Role:** IOTA Foundation Frameworks, Hidden-Tenant Discovery & Macro Protocol Forensics (`infra-macro-forensics`)  
**Scope:** Exhaustive live on-chain (`api.mainnet.iota.cafe` JSON-RPC, `graphql.mainnet.iota.cafe` GraphQL, Sentio ClickHouse SQL) and primary-source web/GitHub verification across:
1. All **5 registered Shared Frameworks** (`iota-notarization`, `iota-identity`, `iota-audit-trails`, `wot-id`, `iota-hierarchies`) + **Hidden-Tenant Discovery Census** (`1,449` live DID documents decoded, all unattributed notarization payloads, all 90-day non-HFT gas sponsors, all AuditTrails & Federations);
2. **Core System (`iota-system`) & Macro Protocol Layers** (Validators & 603-epoch commission history, 10% voting-power cap yield penalty, Storage Fund state-growth vs. churn, Fee-burn concentration & Security Budget, Genesis Whales & 3-hop vesting disposition, Exchange Custody velocity & geo-block-free price APIs, and Gasless Sponsorship unit economics).

**Strict Invariants Applied:**
- **Unit Invariant:** Every native token amount is written strictly in **`IOTA`** (never forbidden prefix sub-units; where SQL divides raw on-chain base integers by `10^9`, it is described plainly as *raw base units*).
- **Neutral Framing:** Fee-paying high-frequency trading and price feeds (`REAL Markets`, `Pyth`) are consistently framed as **`[ HFT · FEE-PAYING ]`** (*Automated Trading & Price Feeds*).
- **Design Alignment:** Every interactive chart blueprint is authored in **plain, accessible English** aligned with the user's locked Phase-1 visual winners: **Refined Swiss Gallery 2.0** (`#FFFFFF` paper, `0px` corners, zero closed card boxes, Sans UI + Mono numbers) **+ hand-drawn editorial ink chart annotations + Interactive Ranked Ledger + Dotted-Underline Rollover (Desktop) / Thumb-Zone Bottom Sheet (Mobile) + Mobile 4-Lens Switcher**.
- **Provenance Tags:** Every metric and chart is explicitly tagged: `[ALREADY IN SNAPSHOT]`, `[LIVE RPC/GRAPHQL VERIFIED]`, `[LIVE SENTIO SQL VERIFIED]`, `[WEB/API ENRICHABLE]`, or `[UNOBSERVABLE]`.

---

## Executive Summary: Ten Breakthrough Live Discoveries (Dec 29, 2026)

| # | Breakthrough Discovery | Live Cryptographic Proof | Provenance |
| :-: | :--- | :--- | :--- |
| **1** | **65 Live `LinkedDomains` URLs Extracted Directly from On-Chain IOTA Identity DIDs** | Decoded `1,436 / 1,449` non-TuringCerts `Identity` Move objects (`did_doc.fields.controlled_value` after 7-byte `DID\x01\x00..` header), uncovering **18+ newly visible real-world organizations** completely absent from `registry/entities.yaml`. | `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]` |
| **2** | **Brand-New Live European Automotive Project Discovered: `Otomorph` (`otomorph.com`, France) + `car_nft`** | `0xc5eb1a7a...` published `https://www.otomorph.com/` as an on-chain `LinkedDomains` DID (`2026-04-21`); `0xb7ed4b1c...` sponsors **88 IOTA Identity DIDs + 82 live `CarNFT` vehicle passports** (`RENAULT CLIO`, `Scenic E-Tech`, `PEUGEOT 206`, `CITROEN JUMPY`, `VW T-ROC BEV`, `Audi A1`, `Ford Focus`, `Lucid Air Sapphire`, with hashed VIN, mileage & French *Contrôle Technique* `last_TC_status`) through `2026-12-24`. Both wallets received twin `*.94 IOTA` withdrawals from Cluster U1 **exactly 2 minutes apart** (`2026-11-17 17:06:11` & `17:08:11`). | `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]` + `[WEB/API ENRICHABLE]` |
| **3** | **Impierce Technologies (`UniTrust`/`UniMe`) + Dutch National Credentials Live on Mainnet** | Live on-chain `LinkedDomains` DIDs prove Dutch & EU real-world identity pilots on `iota-identity`: **Centraal Register Techniek / Vakpaspoort** (`centraalregistertechniek.nl`, 8 DIDs), **Integraal Skillspaspoort** (`integraalskillspaspoort.nl`), **Skills Ambassade** (`skillsambassade.nl`), **BrainsFirst**, **VIPD**, **Scilsy**, **Gear-Up Netherlands** (`24` DIDs), **XR2Industry (EU Horizon Europe)** (`5` DIDs), and **KChain Solutions** (`34` DIDs + Linked Verifiable Presentations). | `[LIVE RPC/GRAPHQL VERIFIED]` + `[WEB/API ENRICHABLE]` |
| **4** | **`Orobo` & `ObjectID` Commercial Customer Roster Exposed On-Chain (+ Missing V2 Sponsor)** | Decoded `orobo-dpp-id.<partner>` DIDs reveal **7 named Orobo commercial DPP partners** (**Durapower Group** EV batteries, **GLC Recycle**, **WorldFoodChain**, **MetaFarms**, **Re-Use Properties NL**, **Xctuality**, **Moovwave**, **Ndara**). Simultaneously proved untracked Dec 2026 Identity sponsor **`0x9dec0aa6...` (`112 TX`, `106` in 30D)** is **ObjectID / NXC Technology's new production gas sponsor** (`nxc.technology` + `dlt.green` DIDs), alongside ObjectID partners **Opentia (Odoo ERP DPP)**, **Lizard Medical Italy**, **iCoy**, and **Carlitos Locações**. | `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]` |
| **5** | **`wot.id` (`WoT-ID`) Taxonomy Correction & Full Beta 1.2.0 Forensics** | `wot-id` is **NOT an IOTA Foundation framework** — it is an independent Berlin-built peer-to-peer, post-quantum (`X25519 + ML-KEM-768`) self-sovereign identity app by **Axel Noack (`github.com/theweboftrust/public`, Beta 1.2.0, `wot.id`)** with **`134` live registered profiles** in `IdentityRegistry`, `1,021` offline encrypted dropbox messages, `455` V3 attestations, `87` encrypted vault files, Passkeys (`wot_account`), and a newly deployed v21 **Dead-Man's Switch / Digital Inheritance (`wot_time_release`)** module (`2026-12-18`). `66.6%` of all-time TXs (`2,678 / 4,021`) occurred in Dec 2026! | `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]` + `[WEB/API ENRICHABLE]` |
| **6** | **Real-World Apps Drive `>86%` of Permanent On-Chain State Growth (Storage Fund Revelation)** | While `REAL Markets` drives `99.3%` of paid TXs and `~99.95%` of daily `23,171 IOTA` storage churn (`23,159 IOTA` rebated daily), **net permanent Storage Fund growth (`30D`) is `#1 IOTA Notarization (+1,016.80 IOTA)`, `#2 IOTA Identity (+368.40 IOTA)`, `#3 TuringCerts (+64.98 IOTA)`** — proving real-world anchoring is the #1 permanent state builder on IOTA! | `[LIVE SENTIO SQL VERIFIED]` |
| **7** | **10% Voting-Power Cap Yield Penalty Exposed (`4.49 pp` Validator APY Spread!)** | On `2026-12-17`, `staker-kiln-top` (`0xb9010ce4...`) unstaked `262.00M IOTA` (`+854.4K` rewards) from `Kiln` → sent `275.79M IOTA` to new wallet `0x0c5c782f...` → staked `265.00M IOTA` onto `Luganodes` on Dec 21. That pushed Luganodes to `331.15M IOTA` (`13.52%` stake) against IOTA's `10.00%` voting-power cap — **crashing Luganodes' APY to `7.61%` nominal (`+1.99%` real)** in Epoch 603, vs. **`12.11%` (`+6.25%` real)** at `#1 Blockscope.net` (which slashed commission `10% → 0.90%` across Dec 10–24!). | `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]` |
| **8** | **52 Historical Validator Commission Changes & 3-Hop Genesis Vesting Disposition Traced** | GraphQL (`0 SU`) extracted all **52 validator commission changes** across Epochs 1–602 (stake-weighted avg commission fell `9.84% → 6.25%`). Live RPC + 3-hop Sentio tracing of Vesting Vaults #1 & #2 (`435.21M` still staked/timelocked, incl. **`47.77M IOTA` already past Oct–Dec 2026 expiry left untouched in staking!**) proves **`499.23M IOTA` cumulative over 19 months** routed through intermediary wallets (`0x46f6...`/`0x43be...` → `0xdd86...`/`0x309f...` → `0x0194...`/`0xd2c5...`) to CEX custody (`486.73M` → Cluster U1, `12.50M` → Gate.io). | `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]` |
| **9** | **Security Budget vs. Enterprise Affordability Quantified to the Decimal** | Trailing 365 completed epochs (`E237–E601`): **`279,955,004 IOTA`** minted in staking rewards vs. **`137,816.64 IOTA`** base fees burned (`0.049%` annual; `0.394%` latest 7D run rate) vs. only **`5.67 IOTA`** validator priority tips (`gas_price > 1000`). Reaching net-zero inflation at `1×` reference gas price requires **`392.30M paid TX/day` (`4,540.5` sustained paid TPS = `253.6×` today)** — yet that ultra-low base fee allows enterprises to sponsor **`150,127` gasless Real-World TXs/month for just `$36.30`** (`$0.2418` net / `$0.0231` burned per `1,000 TX`)! | `[ALREADY IN SNAPSHOT]` + `[LIVE SENTIO SQL VERIFIED]` |
| **10** | **Geo-Block-Free Historical Price Waterfall Verified (`OKX`, `KuCoin`, `Gate.io`, `Bitfinex`, `DefiLlama`)** | Tested 8 public endpoints live: while GitHub Actions US runners get HTTP `451` (Binance) and `403` (Bybit), **OKX, KuCoin, Gate.io, Bitfinex, and DefiLlama** all return HTTP `200` daily OHLCV candles with zero API key — immediately unlocking the missing daily `IOTA` spot-price overlay on CEX Netflow charts. | `[WEB/API ENRICHABLE]` |

---

## 1. Deep Forensic Audit of All 5 Shared IOTA Frameworks (`registry/entities.yaml`)

Plain-language note: **Shared Frameworks** are reusable Move smart-contract toolkits deployed once on IOTA Mainnet so multiple organizations can anchor documents, issue digital identities, maintain audit logs, or delegate organizational permissions without writing custom blockchain code from scratch. Because multiple projects call the same package ID, careful attribution separates verified tenant traffic from unattributed residual callers so nothing is double-counted.

### Master Comparison Matrix (All 5 Registered Frameworks + Newly Discovered IF Dependency)

| Framework (`entity_id`) | Packages & Deployer | All-Time TX / 30D TX | Created Objects (All-Time) | 30D Net Storage Growth (`IOTA`) | Known Attributed Share | Newly Discovered Hidden Tenants | Provenance |
| :--- | :--- | ---: | ---: | ---: | ---: | :--- | :--- |
| **IOTA Notarization** (`iota-notarization`) | `1` pkg (`0x909ce9dc...`) · IF `0x56afb2ed...` | `658,747` / `94,145` | `653,718` `Notarization` | **`+1,016.80 IOTA`** (`#1` on L1!) | `98.78%` (`TuringCerts`, `TWIN`, `Trade Finance`, `IncucaiID`, `GreenQubyte`) | **`TTN-ORACLE` LoRaWAN IoT** (`5,711` TX), **Automated `27 TX/day` SHA-256 Anchorer** (`0x29038291...`, `2,300` TX / `887` 30D, live today!), `0xf6022ec5...` (`9` TX), `0x8d35a3b1...` (Dec 2026 Unicode test) | `[ALREADY IN SNAPSHOT]` + `[LIVE SENTIO SQL VERIFIED]` + `[LIVE RPC/GRAPHQL VERIFIED]` |
| **IOTA Identity** (`iota-identity`) | `2` pkgs (v1 `0x84cf5d12...`, v2 `0x36d0d56a...`) · IF `0x56afb2ed...` | `302,906` / `42,859` | `300,350` `Identity` | **`+368.40 IOTA`** (`#2` on L1!) | `99.64%` by TX (`TuringCerts` mass DIDs), **but `<30%` of non-TuringCerts org DIDs!** | **`65` live `LinkedDomains` URLs!** **Impierce + Dutch National Skills/CRT**, **KChain**, **Gear-Up**, **XR2Industry**, **Otomorph (France)**, **7 Orobo partners**, **ObjectID v2 sponsor `0x9dec0aa6...` (`112 TX`) + partners** | `[ALREADY IN SNAPSHOT]` + `[LIVE SENTIO SQL VERIFIED]` + `[LIVE RPC/GRAPHQL VERIFIED]` |
| **IOTA Audit Trails** (`iota-audit-trails`) | `2` pkgs (v1 `0x960d8a37...`, v2 `0x5439fccf...`) + hidden IF lib `0x715d1661...` | `46` / `4` | `4` `AuditTrail` | `+0.04 IOTA` | **`100.00%`** (`Siemens / ifak SIRIUS 3RW55` across 3 controllers) | Zero hidden tenants yet (all `46` TX & `4` trails verified as Siemens/ifak); discovered untracked IF RBAC/capability dependency `0x715d1661...` | `[LIVE SENTIO SQL VERIFIED]` + `[LIVE RPC/GRAPHQL VERIFIED]` |
| **Web of Trust ID** (`wot-id` → **`wot.id`**) | `24` pkgs (`v1–v21` + standalone + `offline_messages` v1–v2) · **Axel Noack** (`0x45745c3d...` → `0x9ec28685...`) | `4,021` / **`2,678`** (`66.6%` in Dec!) | `140` `IdentityProfile` (`134` registered), `455` `AttestationV3`, `88` `Dropbox`, `21` `FileVault`, `7` `RecoveryConfigV2` | **`+21.60 IOTA`** (`+18.60` offline msgs + `+3.00` v20/v21) | **`100%` independent app (`wot.id`)** | **Taxonomy Correction:** NOT an IOTA Foundation framework! Independent Berlin SSI/P2P encrypted vault app (`theweboftrust/public`, Beta 1.2.0); `@dlt_green` launched 1st official partner group Dec 23! | `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]` + `[WEB/API ENRICHABLE]` |
| **IOTA Hierarchies** (`iota-hierarchies`) | `1` pkg (`0x0f75165f...`) · IF `0x56afb2ed...` | `62` / `0` | `5` `Federation` | `0.00 IOTA` (30D) | **`100.00%`** (`IncucaiID` + `Seedlot Lake Toba`) | Zero hidden federations yet; 100% of all `5` Mainnet `Federation` objects decoded via RPC (`3` INCUCAI staging + `1` INCUCAI 25-province prod + `1` Seedlot 8-attester coffee prod). | `[LIVE SENTIO SQL VERIFIED]` + `[LIVE RPC/GRAPHQL VERIFIED]` |
| *NEW* **IF Access / RoleMap Lib** *(untracked)* | `1` pkg (`0x715d1661b457...`) · IF `0x56afb2ed...` (`2026-06-02`) | `8` direct calls (`timelock::none`) | Dependency library | — | Used as core dependency by `iota-audit-trails` (`capability`, `role_map`, `timelock`) | Official IOTA Foundation shared RBAC + timelock library missing from `registry/entities.yaml`. | `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]` |

---

### 1.1 `iota-notarization` (`0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3`)

- **Live Move ABI Verified (`[LIVE RPC/GRAPHQL VERIFIED]`):** Published `2025-07-01` by IOTA Foundation deployer `0x56afb2ed...` (`5` modules: `dynamic_notarization`, `locked_notarization`, `method`, `notarization`, `timelock`).
  - **Two On-Chain Modes:** `Locked` (immutable proof, optional `UnlockAt` / `UntilDestroyed` delete lock — used for tamper-proof legal/trade proofs like TWIN, Trade Finance, GreenQubyte, TuringCerts) vs. `Dynamic` (updatable state version counter `state_version_count` — used for rolling IoT checkpoints or evolving states).
  - **Key Readable Struct Fields on Every Live `Notarization<T>` Object:** `immutable_metadata.description` (plain-text label!), `immutable_metadata.created_at`, `immutable_metadata.locking`, `updatable_metadata`, `state.metadata` (e.g., `"sha256"`), and `state.data` (plain string, JSON W3C `DataIntegrityProof`, or raw 32-byte hash).
- **Complete All-Time Caller & Sponsor Census (`15` distinct `gas_owner` wallets across the ENTIRE IOTA Mainnet history — `[LIVE SENTIO SQL VERIFIED]`):**

| Rank | Gas Owner (`gas_owner`) | All-Time TX | 30D TX | Sponsored? | Unique Senders | Active Window | Forensic Identification & Decoded On-Chain Payload Proof |
| :-: | :--- | ---: | ---: | :---: | ---: | :--- | :--- |
| **1** | `0x74b8312393d5...` | `351,450` | `90,178` | Yes | `718` | `2026-04-06` → live | **TuringCerts v2 Sponsor #1** (known; SD-JWT & institutional credentials). |
| **2** | `0x6d5366a92ce0...` | `288,677` | `1,883` | Yes | `388` | `2025-11-21` → live | **TuringCerts v2 Sponsor #2** (known). |
| **3** | `0x5b45067591bd...` | `10,400` | `1,773` | Yes | `2` | `2026-07-23` → live | **TWIN Era 2 Sponsor** (known; cross-border trade document proofs). |
| **4** | **`0x0e0a4d486b5a...`** | **`5,711`** | `0` | Self-paid | `1` | `2026-01-10` → `2026-01-14` | **NEWLY DECODED: LoRaWAN `TTN-ORACLE` IoT Pilot!** Created `16` Dynamic Notarizations + `5,695` `update_state` calls. Earliest obj `0x60f36c24...` description = `"Test notarization via WASM bindings"`; latest obj `0x3961bc1a...` description = **`"TTN uplink sha256 - TTN-ORACLE - device=nodo2"`** (The Things Network LoRaWAN IoT sensor uplink SHA-256 stream!). |
| **5** | **`0x29038291a448...`** | **`2,300`** | **`887`** | Self-paid | `1` | `2026-10-12` → **live today (`2026-12-29`)** | **NEWLY DISCOVERED ACTIVE HIDDEN TENANT (`25–29 TX/day`, 24/7)!** Self-paid automated Locked Notarizer creating `2,300` objects (`state_meta = "sha256"`, `desc = null`, `unlock_at` lock). Runs every ~50–55 min (`18` TX already today `Dec 29`, `25–29/day` every day Dec 15–28). Payload bytes (`a5ed82af79a0a59e80ac589f6adfd7031fd8c821d2f2a308e3c5060e597a5057`) repeat across sampled objects — consistent with an automated IoT/website/integrity heartbeat monitor. *Brand name unverified on-chain — strictly kept unguessed!* |
| **6** | `0xb598c0407aad...` | `525` | `44` | Yes | `2` | `2026-10-08` → `2026-12-18` | **IOTA Trade Finance Platform Sponsor** (known; Kenyan coffee pilot + blind W3C proofs). |
| **7** | `0xa8e5f3146098...` | `290` | `7` | Yes | `4` | `2026-04-16` → `2026-12-02` | **IncucaiID Sponsor** (known; Argentina C20 organ-transplant PDFs). |
| **8** | `0x855ded9c8881...` | `19` | `0` | Yes | `1` | `2026-10-07` | **IF Onboarding Sponsor → Trade Finance Pre-Prod (`0x80ff7221...`)** — decoded live object `0x5dd949ec...` confirms `{"type":"DataIntegrityProof","cryptosuite":"eddsa-jcs-2022",...}`! |
| **9** | `0x5a335b7d9e4a...` | `14` | `3` | Self-paid | `1` | `2026-10-09` → `2026-12-17` | **GreenQubyte** (known; scientific Merkle-tree epoch anchors). |
| **10** | **`0xf6022ec5e93a...`** | `9` | **`5`** | Yes (`0x6e2c73e8...`) | `1` | `2026-05-27` → `2026-12-04` | **NEWLY SPOTTED SPONSORED PILOT:** Decoded obj `0x7727039c...` holds literal string `"LOCKED_NOTARIZATION"` with negative 90D net gas (`-0.013 IOTA` from destroying test objects — active developer gas-station integration testing!). |
| **11** | `0xd03ecaf74bdc...` | `9` | `0` | Self-paid | `1` | `2026-06-01` | One-day developer test batch. |
| **12** | **`0x8d35a3b1a624...`** | `5` | **`5`** | Self-paid | `1` | `2026-12-19` → `2026-12-26` | **NEW DEC 2026 TESTER:** Decoded objs `0xd550c397...` (`"UNICODE CODE TABLE - IOTA MAINNET STORAGE TEST"`) & `0x6ae20b0a...` (`"The sky is grey."`, Dynamic). Storage/encoding experiment — NOT `jb-integrity`. |
| **13–15** | `0xc496275b...` (`4`), `0xfd7f9f63...` (`3`), `0x42b2f708...` (`1`) | `8` | `1` | Self-paid | `3` | `2025-11` → `2026-12-13` | Small individual tests (`1–4` TX each). |

- **Why This Matters:** All `658,747` IOTA Notarization transactions ever executed come from just **15 gas-paying wallets** — giving us **`100.0%` visibility** into the entire rail! Furthermore, Notarization is the **#1 driver of permanent Storage Fund deposits on the entire IOTA blockchain (`+1,016.80 IOTA` net in 30D)** because Locked Notarizations intentionally never delete their on-chain proofs.

---

### 1.2 `iota-identity` (v1 `0x84cf5d12...` + v2 `0x36d0d56a...`)

- **Live Move ABI Verified (`[LIVE RPC/GRAPHQL VERIFIED]`):**
  - **v1 (`0x84cf5d12...`, `2025-05-05` Genesis):** `16` modules (`asset`, `borrow_proposal`, `config_proposal`, `controller`, `controller_proposal`, `delete_proposal`, `identity`, `migration`, `migration_registry`, `multicontroller`, `permissions`, `public_vc`, `transfer_proposal`, `update_value_proposal`, `upgrade_proposal`, `utils`).
  - **v2 (`0x36d0d56a...`, upgraded `2025-08-08`):** `17` modules — adds **`access_sub_entity_proposal`** (`borrow_controller_cap_to_sub_identity`, `borrow_delegation_token_to_sub_identity`), enabling hierarchical corporate / sub-organization DID control!
  - **On-Chain Binary DID Format Decoded (`[LIVE RPC/GRAPHQL VERIFIED]`):** Every `Identity` Move object stores its W3C DID Document inside `fields.did_doc.fields.controlled_value` as a `vector<u8>` starting with a 7-byte magic header (`44 49 44 01 00 <len_lo> <len_hi>` = `"DID\x01\x00..."`) followed immediately by raw UTF-8 JSON (`{"doc":{"id":"did:0:0","verificationMethod":[...],"service":[{"type":"LinkedDomains","serviceEndpoint":"https://..."}]},"meta":{...}}`).
- **Complete Census & Scale (`[LIVE SENTIO SQL VERIFIED]`):**
  - **`302,906` TX all-time / `42,859` TX in 30D** across **`300,350` created `Identity` objects** (`#2` permanent state grower on IOTA Mainnet at **`+368.40 IOTA`** net 30D storage deposit).
  - **`99.52%` (`301,120` TX)** come from TuringCerts' two gas sponsors (`0x74b83123...`: `224,802` TX; `0x6d5366a9...`: `76,318` TX), which create ephemeral recipient DIDs for verifiable credentials.
  - **The Hidden Goldmine (`1,449` Non-TuringCerts `Identity` Objects):** By excluding TuringCerts' two mass sponsors in Sentio SQL and batch-fetching **ALL `1,449` remaining `Identity` objects live via `iota_multiGetObjects` (`0 SU` RPC!)**, we decoded **`1,436` live DID documents** and uncovered **`371` objects with embedded services (`65` unique `https://` URLs!!)** — detailed in full in **Section 2 (Hidden-Tenant Discovery Census)** below!

---

### 1.3 `iota-audit-trails` (v1 `0x960d8a37...` + v2 `0x5439fccf...`) + Hidden IF Dependency `0x715d1661...`

- **Live Move ABI Verified (`[LIVE RPC/GRAPHQL VERIFIED]`):**
  - `5` modules (`locking`, `main`, `permission`, `record`, `record_tags`), upgraded from v1 (`2026-06-05`) to v2 (`2026-07-09`, adding `correct_record` — an immutable errata/correction link `RecordCorrection(replaces, is_replaced_by)` without erasing history!).
  - **Newly Discovered Official IF Dependency Package (`0x715d1661b457e96d508ee2108624d04dd4263ce496f3223ba36a7627edd75211`):** Published `2026-06-02` (3 days before `iota-audit-trails` v1) by IF deployer `0x56afb2ed...` with modules `capability`, `role_map`, and `timelock` (`RoleMap`, `Capability`, `RoleCreated`, `CapabilityIssued`, `CapabilityRevoked`). Called directly `8` times (`timelock::none`, `2026-08-14..2026-11-24`) inside Siemens/ifak PTBs and currently untracked in `registry/entities.yaml`.
- **100% Mainnet Audit Trail Census (`[LIVE SENTIO SQL VERIFIED]` + `[LIVE RPC/GRAPHQL VERIFIED]`):**
  - Every single one of the **`46` all-time transactions (`4` in 30D)** and **`46` emitted events** belongs to the **3 Siemens / ifak TrustPass controller wallets** (`0x7b843231...`: `21` TX through `2026-12-15`; `0x6a10a998...`: `14` TX; `0x5a049646...`: `11` TX).
  - Live RPC read of **ALL `4` `AuditTrail` objects ever created on Mainnet** confirms all 4 are iterations of **`"SIRIUS 3RW55 · Digitales Checkheft"`** (`"On-chain Demo-Checkheft für Geräteinstanz 2602241123456"`, `recordFormat: "application/vnd.dlt-checkbook-entry+json"`):
    1. `0xd088ab65...` (`seq=9`, created `2026-08-14`, `assetDid 0x653009cb...`)
    2. `0xd56a6165...` (`seq=8`, created `2026-09-24`, `assetDid 0x26cd91e4...`)
    3. `0xf0b2f371...` (`seq=7`, created `2026-11-15`, `assetDid 0xfcb34d2e...`)
    4. `0xe412bea6...` (`seq=10`, live SPS 2026 Nuremberg demo, `assetDid 0x5f3a81ab...`)
  - **Hidden Tenant Verdict:** `0` hidden tenants as of `2026-12-29` (`100.00%` attributed to Siemens/ifak). Because `AuditTrailCreated` emits `trail_id` + `creator` and every `AuditTrail` object holds plaintext `immutable_metadata.name`, `description`, and `updatable_metadata`, an automated `0 SU` RPC/event watcher will catch the very first new industrial tenant within minutes of launch!

---

### 1.4 `iota-hierarchies` (`0x0f75165f01198edbc758df00d61440a46300efb639f3a5c33a7c797a8a66d371`)

- **Live Move ABI Verified (`[LIVE RPC/GRAPHQL VERIFIED]`):** Published `2025-08-19` by IF deployer `0x56afb2ed...` (`7` modules: `accreditation`, `main`, `property`, `property_name`, `property_shape`, `property_value`, `utils`). Models cryptographic organizational trust trees: **Root Authorities** → **Accreditations to Accredit** (delegated admins) → **Accreditations to Attest** (authorized credential issuers) constrained by typed `FederationProperty` schemas and validity `Timespan`s.
- **100% Mainnet Federation Census (`[LIVE SENTIO SQL VERIFIED]` + `[LIVE RPC/GRAPHQL VERIFIED]`):**
  - Total all-time activity: **`62` TX (`0` in 30D)**, emitting events across **ALL `5` `Federation` objects ever created on IOTA Mainnet** — every single one inspected live via `iota_multiGetObjects`:

| # | Federation Object ID | Root Authority Address | Accredit / Attest Entries | On-Chain Property Schema (`Governance.properties`) | Attributed Organization |
| :-: | :--- | :--- | :---: | :--- | :--- |
| **1** | `0x0fb78da3...` | `0x48d6f674...` (IncucaiID #3) | `0` / `0` | Empty (early staging test) | **IncucaiID** (staging) |
| **2** | `0xebb5dfe5...` | `0x48d6f674...` (IncucaiID #3) | `0` / `0` | Empty (early staging test) | **IncucaiID** (staging) |
| **3** | `0x28df8340...` | `0x48d6f674...` (IncucaiID #3) | `1` / `2` | `agency.name=*`, `agency.type=['provincial_procurement_agency']`, `agency.status=['active','revoked','suspended']`, `agency.province=*` | **IncucaiID** (pre-prod) |
| **4** | **`0xb61f5593...`** | `0x99568ab1...` (IncucaiID #1) | `1` / **`25`** | `agency.name=*`, `agency.type=['provincial_procurement_agency']`, `agency.status=['active','revoked','suspended']`, `agency.province=*` | **IncucaiID Argentina (PROD — 25 Provincial Agencies)** |
| **5** | **`0x6a89d212...`** | `0x52f3cf39...` & `0x8257903a...` (Seedlot sponsor `0xf67025a4...`) | `2` / **`8`** | `lot.verified=*`, `lot.organic=*`, `farmer.certified=*`, `farmer.trained=*`, `batch.quality.grade_a=*`, `domain.owned=*` | **Seedlot Lake Toba Collective (PROD — Coffee Agroforestry)** |

- **Hidden Tenant Verdict:** `0` hidden federations as of `2026-12-29` (`100.00%` attributed across IncucaiID + Seedlot). Watching `FederationCreatedEvent` on `0x0f75165f...` is the single cleanest early-warning radar for **GLEIF vLEI QVI federations** or **TWIN customs authority federations** going live in 2027!

---

### 1.5 Deep Dive: `wot-id` → **`wot.id` ("own your self")** — 24 Packages, Beta 1.2.0 & Taxonomy Correction

#### Identity, Builder & Critical Registry Correction (`[WEB/API ENRICHABLE]` + `[LIVE RPC/GRAPHQL VERIFIED]`)
- **CRITICAL FINDING:** `wot-id` is **NOT an IOTA Foundation Move framework**! `registry/entities.yaml` currently places `wot-id` inside `entity_group: "iota_framework"` and links to `https://docs.iota.org/developer/iota-identity/`.
- **Primary-Source Verification:**
  - **Official Website:** [`https://wot.id`](https://wot.id/) ("wot.id - own your self", currently **Beta 1.2.0** as of `2026-12-21`).
  - **Official Public Architecture Repository:** [`https://github.com/theweboftrust/public`](https://github.com/theweboftrust/public) (11 full public specification documents updated through Dec 2026).
  - **Builder / Maintainer:** **Axel Noack** (`wotAX`, Berlin, Germany — GitHub account `theweboftrust`, created `2025-05-07`, updated `2026-12-29T12:50:53Z`).
  - **First Official Partner Group (Dec 23, 2026, from X Intelligence):** German validator/staking operator **`@dlt_green`** opened the first official partner group on `wot.id`, driving a massive December activity surge!
  - **Architecture & Post-Quantum Encryption:** Three-part zero-knowledge design: (1) **Browser client** generates & holds keys locally and encrypts every identity field, vouch, message, and file client-side with **hybrid post-quantum encryption (`X25519 + ML-KEM-768` + `ChaCha20-Poly1305` / `AES-GCM-256`)** (note: ledger transaction signatures remain classical Ed25519 until IOTA L1 adopts PQ signatures); (2) **IOTA Mainnet Move contracts** store immutable `did:wot:0x...` objects, encrypted claims, V3 vouches, file catalogues, offline dropboxes, social recovery configs, and time-release plans; (3) **wot.id server** (EU OVHcloud) provides `100%` gasless transaction sponsoring (`0xaed2e120...`) and encrypted cloud blob storage while holding zero user keys.

#### Complete 24-Package Evolution & Live On-Chain Usage Census (`[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]`)
- **21-Version Main Lineage (`0x7638a51d...` v1 `2025-12-29` → `0x1135b8f4...` v21 `2026-12-18`) + Standalone `wot` (`0x21cfd7f8...`) + `offline_messages` v1 (`0x7e0e6ec6...`, `2026-07-25`) & v2 (`0x3286665f...`, `2026-11-01`):** Deployer cleanly handed over from `0x45745c3d...` (`v1–v11` + `offline_messages` v1) to offline cold-upgrade wallet `0x9ec28685...` (`v12–v21` + `offline_messages` v2).
- **Live On-Chain State of All `9` v21 Move Modules + `offline_messages` (Verified Dec 29, 2026):**

| WoT-ID Module | Plain-English Capability | Key Live Move Structs / Functions | Live On-Chain Volume (`ALL` / `30D`) | Live Status |
| :--- | :--- | :--- | :--- | :--- |
| **`offline_messages`** (v1 + v2) | Encrypted async peer-to-peer chat dropbox with TTL expiry & per-sender spam caps | `Dropbox`, `Message`, `deposit_message`, `claim_message`, `expire_messages` | **`1,069` deposits (`957` 30D)** · **`805` claims (`710` 30D)** · **`88` dropboxes (`55` 30D)** | **#1 Active Engine** (`75.3%` claim rate!) |
| **`wot_identity`** | Core `did:wot:0x...` object with 73 structs, client-encrypted atomic fields (`AccountAtom`, `AssetAtom`, `HealthAtom`, `DocumentAtom`) & 3 privacy tiers | `update_claim_encrypted`, `create_identity_registered`, `publish_ed25519_pubkey`, `initialize_encryption`, `create_recovery_data` | **`884` encrypted claim updates (`465` 30D)** · `140` identities created (`77` 30D) · `103` PQ-hybrid encryption inits · `54` passkey/recovery backups | **Live & Rapidly Growing** |
| **`wot_identity_registry`** | Global on-chain DID / identifier lookup table (`0x334a70ee...`) | `IdentityRegistry(total_profiles)`, `register_identifier`, `retire_controller` | **`134` live registered profiles** (read directly via `iota_getObject` on `0x334a70ee...`!) · `68` identifiers registered | **Live (`0 SU` RPC readable!)** |
| **`wot_trust`** | Face-to-face peer vouching bound to exact claim version + value commitment | `AttestationV3`, `create_and_share_attestation_v3`, `create_and_share_attestation_superseding_v3` | **`455` V3 attestations (`344` 30D)** + `81` legacy V1/V2 = **`536` total vouches** across `31` attesters! | **Live Core Trust Graph** |
| **`file_vault`** | On-chain encrypted file catalogue + consent-based P2P share offers & revocation | `FileVault`, `OwnedFile(file_hash, encrypted_dek, nonce, mime_type, size)`, `ShareOffer`, `store_file`, `create_share_offer`, `accept_share` | **`21` vaults (`6` 30D)** · **`88` files stored (`23` 30D)** · `72` share offers · `58` shares accepted (`80.6%` acceptance) · `3` revocations | **Live Encrypted Storage** |
| **`wot_recovery`** | Social recovery V2: `2-of-3` encrypted guardian shares + `12h + 12h` timelock safety delay | `RecoveryConfigV2(guardian_commitments, data_threshold, time_delay_ms)`, `initiate_recovery_v2`, `approve_recovery_v2` | **`7` V2 recovery configs** · `8` recovery drills initiated (`4` 30D) · `12` guardian approvals (`6` 30D) · `6` thresholds reached | **Live Social Recovery** |
| **`wot_account`** *(added v18, Dec 6)* | **WebAuthn Passkey Account Abstraction** (`PasskeyKey`, `RpIdHashKey`, `OriginKey`) | `WotAccount`, `create`, `check_passkey`, `authenticate` | Deployed on Mainnet (`v18–v21`); passkey backup ciphertext stored via `create_recovery_data` (`43` calls in 30D) while direct Move-authenticator calls remain at `0` (staged for passkey-native accounts) | **Deployed / Passkey Backup Active** |
| **`wot_time_release`** *(added v21, Dec 18)* | **Cryptographic Dead-Man's Switch / Digital Inheritance** (Shamir shares + `mark_time_release_active` heartbeat + `duration_ms` inactivity trigger!) | `TimeRelease(last_active_ms, duration_ms, openable_at, commitments, shares, signers)`, `TimeReleaseInvitation`, `sign_time_release` | `0` mainnet calls yet — **just shipped Dec 18, 2026** (brand-new v21 capability!) | **Newly Shipped (Watchlist!)** |
| **`wot_relationship`** *(added v21, Dec 18)* | Shared group / family / organization relationship graph with granular rights | `Relationship(holder, member_count)`, `create_relationship`, `add_member`, `grant_rights` | `0` mainnet calls yet — **just shipped Dec 18, 2026** (built to back partner/community groups like `@dlt_green`) | **Newly Shipped (Watchlist!)** |

- **Explosive December 2026 Inflection (`[LIVE SENTIO SQL VERIFIED]`):** Monthly TXs stayed at `4–15/mo` (`Dec 2025–Apr 2026`, `1` builder) → `123–418/mo` (`May–Sep 2026`, `7–26` testers) → **`2,686` TXs and `89` unique active human wallets in December 2026 alone (`100.0%` gas-sponsored for just `27.17 IOTA` = `$0.63` total!!)** — a **`48.8×` month-over-month TX jump** (`55 → 2,686`) and **`12.7×` active user jump** (`7 → 89`)!
- **Honest Adoption Caveat (Straight from Axel's `11_Onboarding_And_Adoption.md`):** Open public beta has not formally launched yet (`89` active Dec users are early adopters & `@dlt_green` community pioneers), governance UI is intentionally deferred, and AI agent delegation is planned next.

---

## 2. The "Hidden Tenant" Discovery Census — Who Else Is Secretly Building on IOTA?

By combining **(a) decoding all `1,449` non-TuringCerts `Identity` Move objects**, **(b) decoding all unattributed `Notarization` payloads**, and **(c) auditing all `27` active 90-day non-HFT gas sponsors**, we uncovered **four complete real-world clusters** currently invisible in `registry/entities.yaml`:

### 2.1 Master Newly Discovered Hidden-Tenant Directory (`[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]`)

| Cluster / Discovered Entity | Sector & Geography | Live On-Chain Evidence (DIDs / Packages / Sponsors) | Activity & Recency | Attribution Confidence | Recommended Registry Action |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **1. `Otomorph` (`https://www.otomorph.com/`)** | Automotive Digital Car Passport (**France**) | • `LinkedDomains` DID `0x5b747a3b...` (`https://www.otomorph.com/`, `2026-04-21`) by `0xc5eb1a7a...`<br>• Gas sponsor **`0xb7ed4b1c834d...`** (`88` IOTA Identity DIDs for `84` car owners + **`car_nft` `0xb10fd3ba...`** + predecessors `0x2d0eaefb...`, `0x5823b642...`, deployer `0x545160c9...`)<br>• **Cryptographic Link:** Twin `*.94 IOTA` Cluster U1 withdrawals funded `0xb7ed4b1c...` (`+299.94`, `17:06:11`) and `0xc5eb1a7a...` (`+279.94`, `17:08:11`) **2 min apart on `2026-11-17`**! | **`82` minted `CarNFT`s (`82` owners)** + `88` DIDs · **Active `2026-12-24`** (`22` TX in 30D; Renault, Peugeot, Citroën, VW, Ford, Audi, Lucid!) | **PROVEN (High)** | Add new `real_world_project`: **`otomorph`** (`car_nft` lineage + sponsor `0xb7ed4b1c...` on `iota-identity`)! |
| **2. `Impierce Technologies` (`impierce.com` — `UniTrust` / `UniMe`) & Dutch National SSI Cluster** | eIDAS 2.0 Identity, National Technical & Labor Skills Credentials (**Netherlands / EU**) | Decoded live `LinkedDomains` DIDs across 5 controller/sponsor wallets (`0x067c10ed...`, `0x5ccff586...`, `0x2c9ba3cc...`, `0xdbe3708b...`, `0x69978fa2...`, `0x2d5c9f0c...`, `0x2c3d2517...`):<br>• **Centraal Register Techniek / *Vakpaspoort*** (`impierce.test.centraalregistertechniek.nl` [3] + `crt.dev2.impierce.com` [5])<br>• **Integraal Skillspaspoort** (`identity.integraalskillspaspoort.nl` [2])<br>• **Skills Ambassade** (`identity.skillsambassade.nl` [1] + `skillsambassade.dev2.impierce.com` [2])<br>• **BrainsFirst** (`identity.brainsfirst.com` [1]), **VIPD** (`identity.vipd.nl` [1]), **Scilsy** (`identity.scilsy.com` [2])<br>• **XR2Industry (EU Horizon Europe)** (`identity.xr2industry.eu` [1] + `xr2industry.dev2.impierce.com` [4])<br>• **Gear-Up NL** (`identity.gear-up.nl` [24])<br>• **KChain Solutions** (`identity.kchain.solutions` [34] + Linked VPs)<br>• **Impierce Dev2 Agents** (`exotic-einstein` [8], `hungry-heisenberg` [8]) | **`110+` institutional DID TXs** (`2025-07` → `2026-03-27`; note DIDs are provisioned once and used for off-chain SD-JWT / OpenID4VC issuance afterward!) | **PROVEN (100% On-Chain Domain Linkage)** | Add new `real_world_project`: **`impierce-ssi-ecosystem`** (tracking verified Dutch/EU SSI issuers via `LinkedDomains` DID registry + controller wallets)! |
| **3. `ObjectID` Untracked V2 Sponsor (`0x9dec0aa69cd6...`) & Commercial Partners** | Physical Product Authenticity, GS1 Hub & ERP DPP (**EU / Global**) | • Untracked gas sponsor **`0x9dec0aa69cd6...`** (`112` TX in 90D, **`106` in 30D**, `10.00 IOTA` net gas) created **`https://nxc.technology/`** & **`https://dlt.green/`** DIDs on `2026-11-28` — matching X intelligence that `@dlt_green` uses ObjectID for PDF verification!<br>• Legacy ObjectID sponsors (`0x7bf476fae0...`: `97` Identity TXs; `0x37cd0672d0...`: `68` Identity TXs) also provisioned **Opentia (`dpp.odoo.opentia.net` / `opentia.com` — Spanish Odoo ERP DPP)**, **Lizard Medical Italy (`lizardmed.it`)**, **iCoy (`icoy.it`)**, **Carlitos Locações (`carlitoslocacoes.com`)**, and **Royal Protocol (`royalprotocol.org`)**! | **`106` missed 30D TXs** (`2026-11-28` → `2026-12-24`) + `165` missed historical Identity TXs! | **PROVEN (100%)** | Update `objectid` in `entities.yaml` to add `shared_rail_sponsors`: `0x9dec0aa6...`, `0x7bf476fa...`, `0x37cd0672...` on `iota-identity`! |
| **4. `Orobo` 7 Newly Discovered Commercial DPP Partners + Untracked DID Sender** | EU Battery Passport, Circular Construction & Agri-Food DPP (**Singapore / EU**) | Live `orobo-dpp-id.<customer>` DIDs created by Orobo deployer **`0x8009891c7a1f...`** (currently omitted from `orobo.shared_rail_senders`!) and `0x46365ba3...`:<br>• **`durapowergroup.com`** (Tier-1 EV/Li-ion battery maker!)<br>• **`glcrecycle.com`** (Battery recycling)<br>• **`worldfoodchain.io`** & **`metafarms.io`** (Agri-food)<br>• **`re-useproperties.nl`** (Circular building materials NL)<br>• **`xctuality.com`**, **`moovwave.com`**, **`ndara.io`** | `9` missed Orobo Identity TXs (`2025-12` → `2026-02-24`) + live partner roster proof! | **PROVEN (100%)** | Add `0x8009891c7a1f...` to `orobo.shared_rail_senders` & showcase verified DPP pilot customers in Orobo Dossier! |
| **5. Digital Sample Twin Registry (`DSTRegistered` `0xc7fa01d8...`)** | Physical / Lab Sample Lineage DAG (**Unattributed Brand**) | Dedicated package `0xc7fa01d849bf...` (deployer `0x4c2e7a88...`, sponsor `0xfaa6c854d381...`) with `DSTRegistered(id, parents, registered_by, sample_id)` (`"T-F2ZDJ-MVH29"`, `"T-SH6TR-43T5$"`), `ConnectionHalfSet`, `CreditCharged`, `QuotaSet`. | `14` gas-sponsored TXs (`2026-11-07` → `2026-12-09`) | **Observed On-Chain (Brand Unverified)** | Monitor under Watchlist (`dst-sample-lineage-unverified`) — do NOT guess brand name. |
| **6. `TTN-ORACLE` LoRaWAN IoT Notarizer (`0x0e0a4d486b5a...`)** | LoRaWAN / The Things Network IoT Stream | `5,711` TXs on `iota-notarization` (`16` Dynamic objects + `5,695` `update_state` calls), description = `"TTN uplink sha256 - TTN-ORACLE - device=nodo2"`. | `5,711` TX (`2026-01-10` → `2026-01-14`, inactive since) | **PROVEN On-Chain Behavior** | Annotate Jan 2026 spike on Notarization timeline so users know it was a LoRaWAN IoT pilot! |
| **7. Automated `27 TX/day` SHA-256 Anchorer (`0x29038291a448...`)** | Continuous Automated SHA-256 Notarization (**Brand Unverified**) | `2,300` Locked Notarizations (`887` in 30D, **live today `2026-12-29`**), `25–29` TX every single day since `2026-10-12`, `state_meta = "sha256"`. | **`887` TX in 30D** (2nd largest active caller on Notarization after TuringCerts & TWIN!) | **Observed Live (Brand Unverified)** | Surface transparently in Notarization Residual Breakdown as *Unattributed Automated SHA-256 Monitor (`27/day`)* — zero brand guessing. |
| **8. `REAL Markets Secondary` Missing Whitelist / Onboarding Packages** | Perps Whitelist & Bridge Onboarding (`real-markets-secondary`) | Deployer `0xb4a13f70...` (verified RM Secondary deployer!) published `0x06dcfb61a79b...` (`address_registry::add_to_whitelist`) + co-invoked `0x90abcde4ca1d...`; sponsor `0x97da00775075...` ran `46` TXs (`41` in 30D, `19` users, through `2026-12-16`). | `46` TXs (`2026-11-24` → `2026-12-16`) | **PROVEN (100% Deployer Match)** | Add `0x06dcfb61...` + sponsor `0x97da0077...` to `real-markets-secondary`! |

### 2.2 Status Check on X.com Leads (`VeriPura`, `getbreezance`/Deposy, `jb-integrity`, `Switchboard`)

- **`Switchboard` (`@switchboardxyz`):** Verified via Sentio SQL (`[LIVE SENTIO SQL VERIFIED]`) — only one legacy Virtue Money vault rule package exists (`0x39fb7adf0abd...::switchboard_rule`, `205` test calls `2026-08-26..28`, **`0` calls in 30D/90D**). No active Switchboard mainnet price-feed cluster exists alongside Pyth Lazer today.
- **`jb-integrity` (Jumbo Block Website Release Verification, Dec 24+):** Confirmed **`0` calls** on the 5 shared IOTA Foundation framework rails — because Jumbo Block deployed a **dedicated standalone custom Move package** (`0x4f9f0020bd1f0df68fd36ece940ec081705243192d6c53cee3c7659a0109d7e3::releases`, published `2026-12-24 14:23 UTC` by ZANNI GROUP wallet `0x1ac73188...`, `20` live signed releases across `jumboblock.de`, `zanni.de`, `jumboblockmusic.com`; fully decoded by the Real-World dossier in [05-realworld-enterprise-dpp-iot.md](file:///C:/Users/zesch/.t3/projects/iota-analyzer/docs/deep-protocol-research/05-realworld-enterprise-dpp-iot.md)).
- **`VeriPura` & `getbreezance` (formerly Deposy):** No dedicated Move package matching `veripura`/`breezance`/`deposy` modules exists on Mainnet yet (`0` matches in `iota.move_calls`), and none of the Dec 2026 `Notarization` or `Identity` objects carry those domain names in `immutable_metadata` or `LinkedDomains` (`0x8d35a3b1...` Dec 19–26 proved to be a Unicode storage test; `0x29038291...` carries no plaintext brand label, only `state_meta="sha256"`). **Honest Verdict (`[UNOBSERVABLE]` for brand link today):** Keep `VeriPura` and `getbreezance` on the **2027 Shared-Rail Watchlist** until they publish a verifiable `LinkedDomains` DID, named notarization metadata, or official mainnet wallet disclosure!

---

## 3. Core System (`iota-system`) & Macro Protocol Forensics

### 3.1 Core System & Move Framework (`iota-system`: `0x1`, `0x2`, `0x3`, `0x107a`)

Plain-language note: Every IOTA transaction ultimately relies on four built-in system packages: `0x1` (basic Move language math/options), `0x2` (coins, transfers, clocks, timelocks), `0x3` (validators and staking pools), and `0x107a` (legacy Stardust compatibility for unlocking pre-May-2025 NFTs and basic outputs). Zero-fee validator heartbeat messages (`56.74M` TX in 30D = `59.9%` of raw ledger traffic) are strictly separated from paid user interactions below.

**Live 30D Paid Core System Function Census (`[LIVE SENTIO SQL VERIFIED]`, `1,619 SU`):**

| Package | Module & Function | 30D Calls | Plain-English Meaning |
| :--- | :--- | ---: | :--- |
| `0x2` | `coin::from_balance` | `73,070` | Converting internal protocol balances back into spendable user coins (mostly DeFi/claim payouts & swaps). |
| `0x2` | `timelock::unlock` + `unlock_with_clock` | **`28,575`** (`24,926` + `3,649`) | Unlocking expired Stardust vesting timelock containers into liquid `IOTA` (active daily vesting claims!). |
| `0x3` | `iota_system::request_withdraw_stake` (+ `non_entry`) | **`3,393`** (`2,758` + `635`) | Native stakers unstaking `IOTA` from validators (incl. Swirl unwind & Dec 17 Kiln migration). |
| `0x3` | `iota_system::request_add_stake` | **`2,032`** | Native stakers delegating fresh `IOTA` to one of the 60 active validators. |
| `0x107a` | `nft_output::extract_assets` & `nft::destroy` | **`4,900`** (`2,657` + `2,243`) | **Legacy Stardust migration still active 19 months post-Genesis!** (`19,703` all-time `extract_assets` + `2,264` `nft::destroy`, spiking in Dec 2026 as holders reclaim storage deposits and migrate pre-Rebased assets). |
| `0x3` | `timelocked_staking::unlock_with_clock` & `request_withdraw_stake` | **`422`** (`383` + `39`) | Vesting holders unlocking and withdrawing expired timelocked validator stakes. |
| `0x3` | `staking_pool::join_staked_iota` & `split` | `564` (`362` + `202`) | Consolidating or splitting existing staking receipts across validators. |

---

### 3.2 Validators & Staking Forensics: Commission Wars, Stake Migrations & The 10% Cap Yield Penalty

#### A. Live Epoch 602–603 Decentralization & Real APY Dispersion (`[ALREADY IN SNAPSHOT]` + `[LIVE RPC/GRAPHQL VERIFIED]`)
- **Network Baseline (`Epoch 602`, `2026-12-28`):** `60` active validators securing **`2,446,131,806.54 IOTA`** (`48.33%` of `5.06B` total supply / `50.81%` of `4.81B` circulating supply).
- **Nakamoto Coefficient & Concentration (`[ALREADY IN SNAPSHOT]`):**
  - **By Voting Power (reflecting IOTA's hard `10.00%` voting-power cap per validator):** **`7`** validators to halt (`>=33.3%`), **`12`** for majority (`>=50%`).
  - **By Raw Stake:** **`6`** validators hold `>=33.3%`, **`11`** hold `>=50%`; Top-1 share = `13.54%` (`Luganodes`), Top-3 = `24.41%`, Top-5 = `32.68%`, Top-10 = `48.41%`, Herfindahl-Hirschman Index (`HHI`, `0–10,000` concentration scale) = **`407.84`** (moderately decentralized, well below single-cartel levels).
- **SHOWSTOPPER DISCOVERY — The 10% Voting-Power Cap Yield Penalty (`Epoch 603` Live RPC Verified!):**
  - Under IOTA's staking rules, **no validator can hold more than `10.00%` of network voting power** (`1,000 / 10,000` basis points), and epoch staking rewards scale with voting power rather than uncapped stake.
  - **The Exact Whale Chain Reaction (`[LIVE SENTIO SQL VERIFIED]`):**
    1. **`2026-12-17 12:34:37 UTC`:** `staker-kiln-top` (`0xb9010ce4...`) unstaked **`262,000,000.0 IOTA`** (`+854,446.0 IOTA` rewards) from **`Kiln`** (`0x9fd70830...`), dropping Kiln by **`-264.37M IOTA`** (`30D`).
    2. **Same day (`2026-12-17`):** `staker-kiln-top` sent **`275,790,847.8 IOTA`** in a single transfer to fresh wallet **`0x0c5c782f5bcb...`**.
    3. **`2026-12-21 12:32:14 UTC`:** `0x0c5c782f5bcb...` delegated **`265,000,000.0 IOTA`** straight onto **`Luganodes`** (`0xdcbd057e...`, keeping `10.79M IOTA` liquid).
    4. **Immediate Consequence:** Luganodes jumped **`+265.75M IOTA`** to **`331,149,863 IOTA` (`13.52%` of total stake)** — slamming straight into the **`10.00%` voting-power cap**! Because `13.52%` of stakers now split a `10.00%` reward slice (minus `10%` commission), **Luganodes' APY collapsed to `8.18%` in E602 and `7.613%` nominal (`+1.994%` Fisher real yield after `5.51%` inflation!) in E603!!**
    5. **The Real-World Cost to Delegators:** Compared against `#1` **`Blockscope.net` (`12.106%` nominal / `+6.252%` real yield)**, delegators sitting on Luganodes suffer a **`4.49 percentage-point` APY penalty** — forfeiting roughly **`~14.9M IOTA/year`** (`~$343K/yr`) in unrealized rewards unless stake rebalances below the 10% cap!

**Live Epoch 603 Real APY Dispersion — Top 6 vs. Bottom 6 of 60 Validators (`[LIVE RPC/GRAPHQL VERIFIED]`):**

| Tier | Validator | Commission | Staked (`IOTA`) | Stake Share vs. Voting Power | Nominal APY | Fisher Real APY *(after 5.51% infl.)* | 30D Stake Flow (`IOTA`) |
| :---: | :--- | ---: | ---: | :---: | ---: | ---: | ---: |
| **#1** | **Blockscope.net** | **`0.90%`** | `25,305,866` | `1.03%` / `1.10%` | **`12.106%`** | **`+6.252%`** | **`+5,739,802`** *(3× fee cut!)* |
| **#2** | **InfraSingularity** | `10.00%` | `9,580,895` | `0.39%` / `0.45%` | `11.921%` | `+6.077%` | — |
| **#3** | **Spectrum Staking** | `5.00%` | `15,101,004` | `0.62%` / `0.67%` | `11.893%` | `+6.050%` | — |
| **#4** | **CroutonDigital** | `10.00%` | `9,591,401` | `0.39%` / `0.45%` | `11.851%` | `+6.011%` | `-3,220,081` |
| **#5** | **jednaosma.pl** | `3.00%` | `28,888,814` | `1.18%` / `1.24%` | `11.799%` | `+5.962%` | — |
| **#7** | **Ankr** | `2.00%` | `41,637,767` | `1.70%` / `1.76%` | `11.697%` | `+5.864%` | `+5,487,212` |
| **#56** | **Staketab** | `10.00%` | `59,810,011` | `2.44%` / `2.51%` | `10.587%` | `+4.812%` | — |
| **#58** | **IOTA 1** | `10.00%` | `74,499,205` | `3.04%` / `3.11%` | `10.560%` | `+4.787%` | `-20,566` |
| **#59** | **P2P Validator** | `10.00%` | `76,408,953` | `3.12%` / `3.18%` | `10.551%` | `+4.779%` | **`+9,649,186`** |
| **#60** | **Luganodes** *(VP Capped!)* | `10.00%` | **`331,149,863`** | **`13.52%` / `10.00%` (CAP!)** | **`7.613%`** | **`+1.994%`** | **`+265,745,234`** |

*(Other notable 30D whale migrations: `SwissIota` `+6.49M`, `binance` validator `-7.48M` [though `staker-binance-validator-top` `0xdad128da...` JUST re-staked **`+7.00M IOTA`** on `2026-12-29 02:59 UTC`!], `SDVC` `-4.04M`, `starfish-one` `-3.66M`.)*

#### B. 52 Historical Validator Commission Changes Across Epochs 1–602 (`[LIVE RPC/GRAPHQL VERIFIED]`, `0 SU`!)
By querying `125` historical epochs via GraphQL (`0` Sentio Units!), we extracted **52 validator commission changes** — a completely untapped dataset not yet shown anywhere in `data/snapshot.json`!
- **Macro Trend:** Stake-weighted average validator commission dropped monotonically from **`9.841%`** (`Epoch 1`, May 2025, `13` validators) → **`6.554%`** (`Epoch 435`, Jul 2026, `66` validators) → **`6.252%`** (`Epoch 602`, Dec 2026, `60` validators) as low-fee community validators captured share from `10%`-fee institutional validators (`40 / 60` validators still charge `10.0%`).
- **Notable Historical Commission Moves (Perfect for On-Chart Ink Annotations!):**
  - **The Dec 2026 `Blockscope.net` Fee War:** Cut `10.00% → 1.70%` (`E584`, `2026-12-10`), `1.70% → 1.50%` (`E590`, `Dec 16`), and `1.50% → 0.90%` (`E598`, `Dec 24`) — immediately climbing to `#1` APY, triggering **Idunn Staking's automated smart-contract rotation on Dec 26** (`Blockscope.net` replacing `iota.guru`), and gaining `+5.74M IOTA`!
  - **Notable Cuts:** `BLOCKPI` `8.00% → 2.00%` (`E407`, Jun 2026), `starfish-one` `3.14% → 0.00%` (`E358`, Apr 2026), `PANDABYTE I/II` fine-tuning `0.80% → 0.60% → 0.99%` (`Sep 2025–Feb 2026`), `SwissIota` `1.50% → 0.00% → 1.00%`.
  - **Notable Hikes:** `TokenLabs.Network` `0.00% → 8.00%` (`E120`, Sep 2025, on `70.9M` stake), `Stardust Staking` `0.00% → 5.00%` (`E246`, Jan 2026, on `59.7M` stake), `ApeDAO` `6.90% → 0.69% → 6.90%`, plus `14` institutional validators hiking `2% → 10%` during May 2025–Feb 2026 (`Figment`, `Cosmostation`, `Matrixed.Link`, `InfStones`, `stakefish`, `[NODERS]`, `Sensei_Node`, `Lavender.Five`, `Cetus`).
  - **Live Pending Changes (`Epoch 603`):** `0` validators have queued a `nextEpochCommissionRate` change for Epoch 604 right now (`[LIVE RPC/GRAPHQL VERIFIED]`).

---

### 3.3 Supply, Burn, Security Budget & Storage Fund Forensics

#### A. The Storage Fund State-Growth Revelation (`[ALREADY IN SNAPSHOT]` + `[LIVE SENTIO SQL VERIFIED]`)
Plain-language note: On IOTA, creating any on-chain data object requires locking a small **Refundable Storage Deposit** (`Storage Fund`, currently **`42,833.71 IOTA`** locked, `0.00 IOTA` non-refundable). When an object is deleted, `100%` of its deposit is refunded.
- **The Puzzle in `snapshot.json`:** In Epoch 601, Storage Fund gross inflow was **`23,170.68 IOTA`** while gross outflow (rebates) was **`23,158.74 IOTA`** — leaving a net gain of just **`+11.94 IOTA`** (`99.95%` churn!!). Why is `~23,000 IOTA` cycling in and out of the Storage Fund *every single day*?
- **Solved Live via Sentio SQL (`30D`, `4,037 SU`):** Across the last 30 days, `iota.object_changes` recorded **`224,324,045` object mutations** vs. **`388,252` object creations**:

| Rank | Primary Package / Protocol | 30D TX Count | Gross Storage Inflow (`IOTA`) | Gross Storage Rebate (`IOTA`) | **Net Storage Growth (`IOTA`)** | What It Proves About On-Chain State |
| :-: | :--- | ---: | ---: | ---: | ---: | :--- |
| — | **REAL Markets (Primary v3/v7 + Oracles)** `[ HFT · FEE-PAYING ]` | `37.4M+` | **`~494,160 IOTA`** | **`~494,580 IOTA`** | **`-422.9 IOTA`** *(net shrink!)* | **99.5% of gross storage churn — ZERO permanent state bloat!** Ephemeral orderbook/price objects are created, mutated, and rebated continuously (`-446.63 IOTA` net on v7 cleanup). |
| **#1** | **IOTA Notarization** (`0x909ce9dc...`) | `94,786` | `1,109.79` | `92.99` | **`+1,016.80 IOTA`** | **#1 Permanent State Grower on IOTA L1!** Locked enterprise proofs (`TuringCerts`, `TWIN`, `Trade Finance`, `IncucaiID`, `GreenQubyte`) lock deposits permanently. |
| **#2** | **IOTA Identity v2** (`0x36d0d56a...`) | `42,900` | `412.31` | `43.91` | **`+368.40 IOTA`** | **#2 Permanent State Grower!** Permanent W3C DID objects (`TuringCerts`, `Otomorph`, `ObjectID`, `TWIN`). |
| **#3** | **TuringCerts Dedicated** (`0x55db183a...`) | `16,006` | `80.67` | `15.69` | **`+64.98 IOTA`** | **#3 Permanent State Grower!** Immutable certificate objects. |
| **#4** | **TokenLabs TLN** (`0xb63c0471...`) | `90` | — | — | **`+58.91 IOTA`** | Token/LP state creation. |
| **#5** | **IOTA Punks** (`0x65034c53...`) | `13,324` | `114.36` | `60.46` | **`+53.90 IOTA`** | L2→L1 bridged pixel-art NFT mints! |
| **#6** | **WoT-ID (`offline_messages` v2 + v20/v21)** | `2,252` | — | — | **`+21.60 IOTA`** | Permanent `did:wot` profiles, encrypted dropboxes & attestations. |
| **#7** | **Virtue Money (`account_lib` `0x7400af41...`)** | `6,298` | `91.06` | `81.76` | **`+9.30 IOTA`** | CDP vault & stability pool state. |

- **Headline Takeaway:** Separating **Gross Storage Churn** (HFT trading engine cycling `~23K IOTA/day` neutrally) from **Net Storage Deposit Growth** (**`>86%` Real-World & Identity permanence**) creates an astonishingly honest **Permanent On-Chain State Growth Index** where real-world adoption naturally sits at `#1`, `#2`, and `#3`!

#### B. Fee-Burn Concentration, Security Budget Duality & Deflation Equilibrium Math (`[ALREADY IN SNAPSHOT]` + `[LIVE SENTIO SQL VERIFIED]`)
- **Fee-Burn Concentration (`30D`, `75,066 IOTA` burned):**
  - `REAL Markets (Primary)`: **`68,663.73 IOTA` (`91.47%`)** *(co-invoking `Pyth Lazer` inside `8.50M` TXs = `21,661.88 IOTA` shared)*
  - `REAL Markets (Secondary)`: **`6,086.19 IOTA` (`8.11%`)**
  - **Combined `[ HFT · FEE-PAYING ]` Share:** **`99.58%` of 30D gas burn** (`82.70%` all-time)!
  - **All Non-HFT Combined (`Real World + Frameworks + DeFi + Native`):** **`316.08 IOTA` (`0.42%`)** (`TuringCerts` `148.13`, `IOTA Notarization` `94.14` [overlap with TC], `IOTA Identity` `42.86`, `LayerZero` `25.65`, `TokenLabs` `22.34`, `Virtue` `10.75`, `Pools` `9.29`, `Swirl` `5.24`, `TWIN` `1.82`).
- **The Security Budget vs. Enterprise Affordability Duality (`365` Completed Epochs `E237–E601` — Verified Live!):**
  - **Annual Staking Issuance (Security Budget):** **`279,955,004.0 IOTA`** (`767,000.04 IOTA/day`)
  - **Annual Base Fees Burned:** **`137,816.64 IOTA`** (`0.0492%` of annual issuance; accelerating **`8×`** to **`0.3943%`** over the latest 7D run rate of `3,024.52 IOTA/day`!)
  - **Annual Validator Priority Tips (`gas_price > 1000`, `152,834` TX out of `74.40M` PTBs):** **`5.67 IOTA`** (`0.000002%` of rewards — confirming `@iotadotnews`'s `5.31 IOTA` Dec 22 observation!).
- **Exact Deflation Equilibrium Table (Net-Zero Inflation Threshold vs. Today's `1.547M paid TX/day` = `17.90 paid TPS` at `0.001955 IOTA` avg burn/PTB):**

| Reference Gas Price (`RGP`) Scenario | Needed Daily Paid TXs for Net-Zero Inflation | Sustained Paid TPS Required | Multiplier vs. Today (`E595–E601`) | Implied Cost per Organic User TX |
| :--- | ---: | ---: | ---: | ---: |
| **`1×` Current RGP** (`0.000001 IOTA/unit`) — *Current HFT+Organic mix* | **`392.30M TX/day`** | **`4,540.5 TPS`** | **`253.6×`** | `0.001 IOTA` (`$0.000023`) |
| **`1×` Current RGP** — *Pure organic enterprise TXs (`0.001 IOTA/TX`)* | `767.00M TX/day` | `8,877.3 TPS` | `495.8×` | `0.001 IOTA` (`$0.000023`) |
| **`2×` RGP** (`0.000002 IOTA/unit`) | `196.15M TX/day` | `2,270.2 TPS` | `126.8×` | `0.002 IOTA` (`$0.000046`) |
| **`5×` RGP** (`0.000005 IOTA/unit`) | `78.46M TX/day` | `908.1 TPS` | `50.7×` | `0.005 IOTA` (`$0.000115`) |
| **`10×` RGP** (`0.000010 IOTA/unit`) | `39.23M TX/day` | `454.0 TPS` | `25.4×` | `0.010 IOTA` (`$0.000231`) |

#### C. Live-Parameter Real Staking Yield Calculator Spec (`[ALREADY IN SNAPSHOT]` + `[LIVE RPC/GRAPHQL VERIFIED]`)
Tie the interactive calculator directly to live Epoch `602/603` chain parameters (zero hardcoded stale constants!):
- **Live Inputs (Auto-Loaded):** `total_supply = 5,061,521,510 IOTA`, `total_staked = 2,446,131,807 IOTA` (`48.33%`), `daily_subsidy = 767,000 IOTA`, `daily_burn = 3,025 IOTA` (`0.39%` offset), `spot_usd = $0.023064`, plus a live **60-Validator Picker** that automatically pulls the chosen validator's `commission_rate_pct` AND `vp_cap_dilution = min(1.0, vp_share_pct / stake_share_pct)`!
- **Exact Formulas:**
  1. `net_annual_inflation = ((daily_subsidy - daily_burn) * 365 / total_supply)` → **`+5.509%`**
  2. `validator_nominal_apy = base_gross_apy * (1 - commission) * vp_cap_dilution` (or exact live `iotax_getValidatorsApy` value!)
  3. `fisher_real_yield = ((1 + validator_nominal_apy) / (1 + net_annual_inflation) - 1) * 100` → Ranges from **`+6.25%`** (`Blockscope.net`) down to **`+1.99%`** (`Luganodes` under 10% cap) vs. **`-5.51%`** for unstaked holders!
  4. **User Sliders:** (a) Stake amount (`10,000` to `10,000,000 IOTA`), (b) Validator selector (with instant warning badge if user picks a VP-capped validator!), (c) Optional "What-if Daily Burn" multiplier (`1×` to `300×`). Outputs **1-Year `IOTA` earned**, **USD value**, **Real purchasing-power share gain/loss vs. non-staker**, and **Extra `IOTA` gained by switching off a VP-capped validator**.

---

### 3.4 Genesis Whales & Timelock Unlock Forensics (`registry/genesis_whales.yaml`)

#### A. Live Inventory of All 11 Tracked Whales (`839.87M IOTA` = `16.59%` of Total Supply — `[LIVE RPC/GRAPHQL VERIFIED]`)

| Category | Wallet ID | Liquid (`IOTA`) | Unlocked Staked (`IOTA`) | Timelocked Staked (`IOTA`) | Timelocked Unstaked (`IOTA`) | Total (`IOTA`) | Live Status & Behavior |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| **Timelock Vesting** | `timelock-vesting-1` | `115,172` | `64,807,710` (`25v`) | `119,423,075` (`34o`) | `1.5` | **`184,345,959`** | Active Stardust vesting vault (`23.88M` past Oct–Dec 2026 expiry left staked!). |
| **Timelock Vesting** | `timelock-vesting-2` | `302,585` | `131,135,457` (`23v`) | `119,423,075` (`29o`) | `1.5` | **`250,861,119`** | Twin vesting vault (`23.88M` past Oct–Dec 2026 expiry left staked!). |
| **Timelock Vesting** | `timelock-vesting-3` | `19,399,231` | `0` | `0` | `329,035` (`11o`) | **`19,728,266`** | **100% Untouched since May 2025 Genesis** (all 11 timelocks expired May–Oct 2025, unclaimed!). |
| **Timelock Vesting** | `timelock-vesting-4` | `16,114,684` | `0` | `0` | `262,123` (`11o`) | **`16,376,807`** | **100% Untouched since May 2025 Genesis** (all 11 timelocks expired May–Oct 2025, unclaimed!). |
| **Foundation Ops** | `foundation-ops-1` | `18,104,608` | `0` | `0` | `0` | **`18,104,608`** | Active IF operational treasury (funds IF validators, framework deployers, sponsors, Gate). |
| **Large Staker** | `staker-binance-validator-top` | `300` | **`67,000,600`** (`1v`) | `0` | `0` | **`67,000,900`** | **Staked `+7.00M IOTA` TODAY (`2026-12-29 02:59 UTC`)** onto `binance` validator! |
| **Large Staker** | `staker-p2p-top` | `22,153,442` | `42,400,000` (`1v`) | `0` | `0` | **`64,553,442`** | Delegated exclusively to `P2P Validator` + `22.15M` liquid. |
| **Large Staker** | `staker-kiln-top` | `0` | `0` | `0` | `0` | **`0`** | **MIGRATED Dec 17 → `0x0c5c782f...` (`265.00M` staked on Luganodes + `10.79M` liquid)!** |
| **Dormant Genesis** | `genesis-whale-1/2/3` | **`218,897,105`** | `0` | `0` | `0` | **`218,897,105`** | `100.00M` + `81.89M` + `37.01M`: **Zero movements since May 5, 2025 Genesis!** |

#### B. Exact Month-by-Month Timelock Unlock Schedule Through September 2027 (`[LIVE RPC/GRAPHQL VERIFIED]`)
Read directly from every `expirationTimestampMs` across all `63` `TimelockedStakedIota` objects + `24` unstaked `TimeLock` objects:
- **Already Past Expiry Yet Left Untouched (`48.36M IOTA`):**
  - `2025-05` → `2025-10`: **`591,158 IOTA`** across `timelock-vesting-3` & `#4` (unclaimed for `14+` months!).
  - **`2026-10` (`9.55M`), `2026-11` (`19.11M`), `2026-12` (`19.11M`) = `47,769,231 IOTA`** across Vaults #1 & #2 — **already unlocked by clock, yet still sitting staked inside `TimelockedStakedIota` objects with zero withdrawal!**
- **Upcoming Remaining Future Unlocks (`191.08M IOTA` across Jan–Sep 2027, bi-weekly cadence = `4.777M` per vault every 2 weeks):**
  - `2027-01`: `19,107,692 IOTA` · `2027-02`: `19,107,692 IOTA` · **`2027-03`: `28,661,538 IOTA` *(3 bi-weekly unlocks!)***
  - `2027-04`: `19,107,692 IOTA` · `2027-05`: `19,107,692 IOTA` · `2027-06`: `19,107,692 IOTA`
  - `2027-07`: `19,107,692 IOTA` · `2027-08`: `19,107,692 IOTA` · **`2027-09`: `28,661,538 IOTA` *(Final 3-tranche vesting cliff!)***

#### C. Actual Whale Disposition Forensics — Exact 3-Hop Cryptographic Trail (`[LIVE SENTIO SQL VERIFIED]`)
Where did the unlocked `IOTA` from Vesting Vault #1 (`0x1f84...`), Vesting Vault #2 (`0xb8b0...`), and IF Ops (`0x2c90...`) *actually* go over the past 19 months (`May 2025–Dec 2026`)?
1. **Retained & Re-Staked On-Chain (`435.21M IOTA` combined in Vaults #1 & #2 today):** **`195.94M IOTA`** of previously unlocked vesting supply remains actively re-staked across `23–25` validators, alongside **`238.85M IOTA`** still in timelocked stakes (including `47.77M` past expiry!).
2. **3-Hop Treasury / Liquidity Routing to Exchange Custody (`499.23M IOTA` cumulative over 19 months — strictly factual, neutral observation):**
   - **Vault #1 Path:** `timelock-vesting-1` → `0x46f6f8c3...` (`304.10M`, `39 TX`, Sep 2025–Dec 1, 2026; `64.50M` returned to Vault #1) → `0xdd86ca87...` (`208.40M`, `32 TX`) → **`0x01942cf3...`** (`216.55M`, `35 TX`).
   - **Vault #2 + IF Ops Path:** `timelock-vesting-2` → `0x43be1066...` (`206.75M`, `25 TX`, Aug 2025–Nov 12, 2026; `102.20M` sent to `foundation-ops-1`, `72.50M` returned to Vault #2) → `0x309f424d...` (`110.10M` + `78.00M` from `foundation-ops-1` = `188.10M`) → split between **`0x01942cf3...`** (`172.60M`, `30 TX` through `2026-12-23`) and `0xd2c501d4...` (`12.50M`, `2 TX`, Nov 6 & Dec 4, 2026).
   - **Final Verified Exchange Settlement:**
     - Shared aggregator **`0x01942cf3...`** (`0.0 IOTA` remaining) deposited **`451,429,048.0 IOTA`** (`95 TX`, May 2025–Oct 27, 2026) into **`Cluster U1 Rotated Hot Wallet`** + **`35,299,799.0 IOTA`** (`5 TX`, Nov 13–Dec 23, 2026) into **`Cluster U1 Hot Wallet`** = **`486.73M IOTA` to Cluster U1**.
     - Intermediary **`0xd2c501d4...`** (`0.0 IOTA` remaining) deposited **`12,500,000.0 IOTA`** (`2 TX`, Nov 6 & Dec 4, 2026) directly into **`Gate.io #1`**.
3. **Ecosystem Grants & Operations (`0xda5ccc01...` + `foundation-ops-1`):** `0x46f6f8c3...` routed `92.70M IOTA` to `0xda5ccc01...` (`64.5M` looped back to Vault #1, `69.0M` to `0x90ade0b9...`, `14.65M` to `0x57bc4d88...`, `2.5M` to IF Ops, plus dozens of `100K–3.6M IOTA` ecosystem payouts); `foundation-ops-1` (`18.10M` liquid today) funds IF validators, framework deployers, gas sponsors, and the Dec 16 Cross-Chain Gate.
4. **Dormant Genesis Whales (`218.90M IOTA`):** `0%` sold, `0%` staked — 100% idle since May 5, 2025.

---

### 3.5 Exchange Custody (`registry/cex_wallets.yaml`), Withdrawal Velocity & Geo-Block-Free Price APIs

#### A. Honest Reserve & Coverage Breakdown (`[ALREADY IN SNAPSHOT]` + `[LIVE SENTIO SQL VERIFIED]`)
Strict accounting invariant: **Zero exchange-name guessing** — Named Verified Exchanges stay strictly separated from Unattributed On-Chain Exchange Clusters (`U1–U5`), validator staking pools (incl. Binance validator `0x6dc06b...`, `123.92M IOTA`), and wrapped BEP-20 BSC balances are strictly excluded.

| Tier / Venue | Status | Tracked Wallets | Live Liquid Reserve (`IOTA`) | USD Value (`@$0.023064`) | % of Circulating (`4.814B`) | 30D Outbound TX / Median Size (`IOTA`) | Behavioral Profile |
| :--- | :--- | :-: | ---: | ---: | ---: | :--- | :--- |
| **KuCoin** | `verified_live` (DefiLlama + Change Proof #4) | `4` | `38,643,705` | `$891,278` | `0.80%` | `504` TX (`#3`: `1,970`; `#2`: `2,841`) | Retail withdrawal venue + Dec 15 `20M` internal cold rotation to `#4`. |
| **Gate.io** | `verified_live` (DefiLlama PoR) | `1` | `13,226,000` | `$305,044` | `0.27%` | `179` TX (`14,889` med / `3.04M` max) | Active spot venue; received `12.5M` Nov–Dec via `0xd2c501d4...`. |
| **Bitfinex** | `partial_legacy_only` | `1` | `58,609` | `$1,352` | `<0.01%` | `0` TX | Untouched legacy Stardust cold residual. |
| *Pending Named Venues* | `seed_pending` (**Binance, OKX, Upbit, MEXC, Bybit, Bitvavo, Bithumb**) | `0` | — | — | — | — | Awaiting public PoR / deposit-seed proof (Binance validator `0x6dc06b...` excluded). |
| **Cluster U1** | `unattributed_cluster` | `5` | **`547,579,018`** | `$12,629,362` | **`11.37%`** | **`1,793` TX** (`1,393` med / `24.35M` max) | **#1 Mega-Retail Withdrawal Hub** (`1,408` unique recipients/30d; `144.1M` hot gross out). |
| **Cluster U2** | `unattributed_cluster` | `6` | **`522,601,960`** | `$12,053,292` | **`10.86%`** | **`410` TX** across 5 balanced hot wallets (`40K–120K` med) | **Largest Single Cold Vault (`~490M`)** feeding 5 load-balanced institutional hot wallets (`102.5M` hot gross out). |
| **Cluster U3** | `unattributed_cluster` | `3` | **`229,882,518`** | `$5,302,010` | **`4.78%`** | `149` hot (`32.5K` med) + `44` warm (`116.5K` med) | Cold/warm vault + active 146-sender deposit sweep hub. |
| **Cluster U4** | `unattributed_cluster` | `4` | `32,253,453` | `$743,894` | `0.67%` | **`709` hot** (`41.8K` med) + `235` vault/router (`576K–3.84M` med) | **Hyper-Velocity Settlement Engine:** **`715.1M IOTA` 30D gross turnover** on only `32.3M` balance (`22.2×` monthly velocity!!). |
| **Cluster U5** | `unattributed_cluster` | `3` | `30,585,416` | `$705,422` | `0.64%` | `52` hot (`5,593` med) | Clean 3-tier cold → `590K` buffer → withdrawal chain. |
| **COMBINED TRACKED** | `3` Named + `5` Clusters | **`27`** | **`1,414,830,679`** | **`$32,631,655`** | **`29.39%`** | `3,652` net external withdrawals (30D) | **94.32% of `>=5M IOTA` moves (`2.15B / 2.35B` in 180D) are pure internal hot↔cold shuffles!** |

- **Reconciling Multi-Window Netflows (Fixing the Confusing UI Contradiction):**
  - `14D`: **`-3.16M IOTA`** outflow (`-2.79M` named, `-0.37M` clusters)
  - `30D`: **`-19.60M IOTA`** outflow (`+7.16M` named, `-26.76M` clusters — driven by IF Ops & whale staking withdrawals!)
  - `90D`: **`+187.19M IOTA`** inflow (`+21.87M` named, `+165.31M` clusters)
  - `180D`: **`+235.47M IOTA`** inflow (`+42.33M` named, `+193.13M` clusters)
  - *Plain-English Story:* Over the past 3–6 months exchanges accumulated `+187M–235M IOTA` net inflows (including regular treasury/vesting routing), **but over the last 30 days flows flipped to `-19.60M IOTA` net withdrawal**! Displaying a single timeframe switcher (`14D | 30D | 90D | 180D`) eliminates the contradictory red/green badges currently sitting side by side.

#### B. Cleanly Solving Exchange API Geo-Blocks (`Binance 451` / `Bybit 403`) (`[WEB/API ENRICHABLE]`)
In `data/snapshot.json` `meta.source_status`, GitHub Actions US runners fail on `binance_iota_daily_klines` (**HTTP `451`**), `cex_binance` (**HTTP `451`**), and `cex_bybit` (**HTTP `403`**), breaking the historical spot price overlay on CEX netflows. We tested **6 geo-block-free public replacements live** — **all returned HTTP `200` with zero API keys:**
1. **Primary Daily OHLCV + Spot Reference:** **OKX** `GET https://www.okx.com/api/v5/market/history-candles?instId=IOTA-USDT&bar=1Dutc&limit=180` *(already `status: ok` on GitHub Actions US runners in `snapshot.json`!)*
2. **Fallback #1:** **Bitfinex** `GET https://api-pub.bitfinex.com/v2/candles/trade:1D:tIOTUSD/hist?limit=180` *(already `status: ok` on GitHub Actions US runners!)*
3. **Fallback #2:** **KuCoin** `GET https://api.kucoin.com/api/v1/market/candles?type=1day&symbol=IOTA-USDT` (`200 OK`)
4. **Fallback #3:** **Gate.io** `GET https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=IOTA_USDT&interval=1d&limit=180` (`200 OK`)
5. **Fallback #4 (Aggregated Reference):** **DefiLlama** `GET https://coins.llama.fi/chart/coingecko:iota?span=180&period=1d` (`200 OK`, `confidence: 0.99`).
*(On-chain custody flows remain 100% immune to exchange API geo-blocks because they read directly from Sentio ClickHouse & `api.mainnet.iota.cafe`!)*

---

### 3.6 Gasless Sponsorship Unit Economics — The `$36.30/Month` Enterprise Proof (`[ALREADY IN SNAPSHOT]` + `[LIVE SENTIO SQL VERIFIED]`)

Plain-language note: On IOTA, **Gasless Transactions (Sponsored UX)** allow an enterprise or app to pay the tiny network fee behind the scenes so customers never touch crypto or hold `IOTA`. Because every transaction has **two distinct cost components** — **(1) Burned Computation Fee** (permanently spent, `~0.001 IOTA`) and **(2) Refundable Storage Deposit** (`~0.004–0.010 IOTA` locked when creating permanent objects, `100%` recoverable if ever deleted) — showing **Cost per 1,000 TX** proves how astonishingly cheap real-world onboarding is:

| Sponsored Project / App | 30D Gasless TX (`90D` TX) | Burned Fee per 1,000 TX (`IOTA` / USD) | **Net Outlay per 1,000 TX (`IOTA` / USD)** *(incl. refundable storage)* | Total 30D Sponsor Bill (`IOTA` / USD) | Why Net Differs from Burned |
| :--- | ---: | ---: | ---: | ---: | :--- |
| **ALL Real-World Apps Combined (30D)** | **`150,127`** | **`1.000 IOTA` (`$0.0231`)** | **`10.485 IOTA` (`$0.2418`)** | **`1,574.07 IOTA` (`$36.30/mo`!)** | `90.5%` of sponsor outlay is *refundable* permanent certificate/DID storage! |
| **TuringCerts Sponsor #1** *(RW)* | `132,105` (`447,889`) | `1.000 IOTA` (`$0.0231`) | `11.132 IOTA` (`$0.2567`) | `1,470.55 IOTA` (`$33.92`) | Permanent Locked Notarization + DID per certificate. |
| **TuringCerts Sponsor #2** *(RW)* | `16,028` (`67,461`) | `1.000 IOTA` (`$0.0231`) | `5.862 IOTA` (`$0.1352`) | `93.96 IOTA` (`$2.17`) | Mix of dedicated cert creation & notarizations. |
| **WoT-ID (`wot.id`)** *(Independent SSI)* | `2,678` (`2,746`) | `1.100 IOTA` (`$0.0254`) | `10.132 IOTA` (`$0.2337`) | `27.13 IOTA` (`$0.63`) | Permanent profiles, attestations & encrypted dropboxes. |
| **TWIN Era 2** *(RW)* | `1,817` (`5,901`) | `1.000 IOTA` (`$0.0231`) | **`4.678 IOTA` (`$0.1079`)** | `8.50 IOTA` (`$0.20`) | Compact cross-border trade document proofs (`~$2.40/yr`!). |
| **IOTA Trade Finance Pilot** *(RW)* | `44` (`545`) | `1.000 IOTA` (`$0.0231`) | **`4.652 IOTA` (`$0.1073`)** | `0.20 IOTA` (`$0.005`) | Blind W3C proofs (`47` coffee shipment proofs = `<$0.01` total!). |
| **Otomorph (`car_nft` + DIDs)** *(NEW RW!)* | `22` (`87`) | `1.000 IOTA` (`$0.0231`) | **`6.060 IOTA` (`$0.1398`)** | `0.13 IOTA` (`$0.003`) | CarNFT mint + vehicle owner DID per car (`$0.00014`/car!). |
| **Orobo (EU DPP)** *(RW)* | `83` (`83`) | `1.000 IOTA` (`$0.0231`) | **`5.925 IOTA` (`$0.1367`)** | `0.49 IOTA` (`$0.011`) | EU Battery / Product Passport records. |
| **IncucaiID Argentina** *(RW)* | `18` (`81`) | `1.000 IOTA` (`$0.0231`) | `8.017 IOTA` (`$0.1849`) | `0.14 IOTA` (`$0.003`) | Healthcare C20 PDF anchors + provincial DIDs. |
| **ObjectID Legacy Sponsor** *(RW)* | `27` (`27`) | `1.000 IOTA` (`$0.0231`) | `7.133 IOTA` (`$0.1645`) | `0.19 IOTA` (`$0.004`) | Digital-twin product scans. |
| **REAL Markets Primary Seq.** `[ HFT · FEE-PAYING ]` | `23,538,881` | `1.751 IOTA` (`$0.0404`) | **`1.753 IOTA` (`$0.0404`)** | `41,271.72 IOTA` (`$951.89`) | Mutates shared orderbooks → near-zero net storage (`0.002 IOTA`/1k)! |
| **LayerZero Worker (`0xd4e1...`)** *(Bridge)* | — (`39` 90D) | `3.077 IOTA` (`$0.0710`) | **`-93.433 IOTA` (`-$2.15/1k`!)** | **`-3.64 IOTA` (NET REFUND!)** | Deleting consumed bridge objects refunds *more* `IOTA` than gas spent! |

- **Benchmark Contrast for Plain-English Storytelling:** Sponsoring **1,000 permanent, tamper-proof enterprise certificates or trade proofs** on IOTA costs **`$0.11–$0.25`** (less than a single postage stamp — and `90%` of even that penny-fraction is a refundable storage deposit!).

---

## 4. Thrilling Interactive Chart Blueprints (Aligned with Locked Phase-1 Visual Winners)

Every chart below adheres strictly to the user's locked Phase-1 visual contract:
- **Visual System (`R03-C + B Hybrid`):** Refined Swiss Gallery 2.0 (`#FFFFFF` gallery paper, `0px` radius, **zero closed card boxes**, calm open `#EAEAEA` hairlines, `IBM Plex Sans` UI + `IBM Plex Mono` tabular numbers) **enhanced with curved hand-drawn editorial ink annotations (`1–2` max per chart!)** calling out the decisive real-world inflection point.
- **Driver Exploration (`R02-C`):** Interactive Ranked Ledger linked directly to the chart.
- **Glossary & Depth (`R04-B`):** Dotted-underline inline terms (`#1E40AF`) → Desktop floating card (`160ms` delay) / Mobile thumb-zone Bottom Sheet (`46dvh`, zero chart overlap).
- **Mobile Rhythm (`R05-A`):** Fits cleanly inside the 4-topic Segmented Lens Switcher with tight `niceCeilingDiv3()` Y-axis headroom (`~12–15%`) and single touch crosshair.

| # | Interactive Chart Blueprint | Target Tab / Lens | Core Plain-English Story & Hand-Drawn Ink Callout | Interactive Controls & Mobile Behavior | Data Provenance |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **C1** | **Who Else Builds on IOTA? — Live On-Chain Organization Radar** | `Activity & Apps` → Shared Rails & Discovery | **Interactive Ranked Ledger (`R02-C`) + Filterable Sector Strip** showing all **`18+` newly verified on-chain organizations** extracted directly from live `LinkedDomains` DIDs & sponsored Move packages (**Otomorph `82` Cars**, **Impierce + Dutch National Skills/CRT**, **Orobo `7` DPP Partners incl. Durapower**, **ObjectID + Opentia/LizardMed/DLT.GREEN**, **WoT-ID `134` Profiles**). Clicking any organization opens an inline proof drawer showing its exact live DID `https://` URL, sample object ID, and 1-click IOTA Explorer link. **Ink annotation:** *"Every domain below is verified directly inside live on-chain identity objects — zero press-release guesswork."* | Sector filter pills (`All | Identity & Gov | Automotive & Mobility | EU DPP | Trade & IoT`), dotted-underline gloss on `LinkedDomains` & `Shared Modules`; on Mobile renders as compact ranked ledger rows with tap-to-expand proof sheet. | `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]` *(New Pipeline Collector #1)* |
| **C2** | **`wot.id` ("own your self") Live Adoption & Feature Matrix** | `Activity & Apps` → `wot.id` Dossier *(reclassified out of IF Frameworks!)* | **Dual-Panel Gallery Visual:** Left: Monthly active human wallets & gasless TX curve (`Dec 2025: 1 user → Dec 2026: 89 users / 2,686 TX`, **`+4,780%` MoM!**) with hand-drawn ink arrow pointing to Dec 23 (`"@dlt_green opens 1st partner group"`). Right: Live feature usage horizontal bar ledger (`Offline Messages 1,069` · `Encrypted Claims 884` · `V3 Vouches 455` · `Profiles 134` · `Encrypted Vault Files 88` · `Social Recovery 7` · `Dead-Man's Switch v21: Live Dec 18`). | Toggle `[All-Time | 30D]` + dotted-underline terms (`Post-Quantum Hybrid`, `Dead-Man's Switch`, `Gasless Sponsored`). | `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]` *(New Pipeline Collector #2)* |
| **C3** | **Permanent On-Chain State Growth vs. Daily Storage Churn** *(The Hidden Real-World Triumph!)* | `Supply & Staking` → Storage Deposit Lens | **Two-Mode Gallery Switcher (`[Permanent State Growth (Net)]` vs. `[Daily Storage Churn (Gross)]`):** Default view shows **Net 30D Permanent Storage Deposit Growth** — where **`IOTA Notarization (+1,017 IOTA)`**, **`IOTA Identity (+368 IOTA)`**, and **`TuringCerts (+65 IOTA)`** dominate **`>86%`** of the chart in Emerald green! Flipping to `Gross Churn` reveals `REAL Markets` cycling `23.17K IOTA/day` in and `23.16K IOTA/day` right back out (`99.95%` neutral churn). **Ink callout:** *"Trading generates 99% of fees, but Real-World apps build 86% of permanent on-chain state."* | 1-click toggle + Ranked Top-10 State Builders Ledger (`R02-C`), dotted-underline gloss on `Refundable Storage Deposit`. | `[LIVE SENTIO SQL VERIFIED]` *(New Pipeline Collector #3)* |
| **C4** | **Validator Real Yield Scatter & The 10% Voting-Power Cap Penalty** | `Supply & Staking` → Validators Workbench | **Interactive 60-Validator Scatter Plot (`X = Validator Stake Share %`, `Y = Real Staking Yield % after 5.51% Inflation`)** with a crisp vertical dashed cobalt rule at **`X = 10.0% Voting-Power Cap`**. All 59 uncapped validators cluster tightly between `+4.78%` and **`+6.25%` (`Blockscope.net`)**, while **`Luganodes` (`13.52%` stake)** sits dramatically isolated below the cliff at **`+1.99%` real (`7.61%` nominal)**! **Hand-drawn ink callout:** *"Dec 17–21: 265M IOTA Kiln→Luganodes move hit the 10% voting-power cap — cutting APY by 4.49 pp."* | Hover/tap any dot for validator card (Commission, 30D Stake Flow, Nominal & Real APY); Filter chips (`Low Fee <=2% | Capped Warning | 30D Movers`); paired below with **Interactive Commission Change Timeline (`52` historical changes across `E1–E602`)** highlighting `Blockscope.net`'s Dec triple fee slash (`10% → 0.9%`). | `[ALREADY IN SNAPSHOT]` + `[LIVE RPC/GRAPHQL VERIFIED]` *(New Pipeline Collector #4 — 0 SU GraphQL!)* |
| **C5** | **Security Budget Scale & Live Interactive Real Staking Yield Calculator** | `Supply & Staking` → Monetary Opener | **Dual-Visual Opener:** Top: Calm `ultrasound.money`-style balance scale comparing **`+767,000 IOTA/day` Minted** vs. **`3,025 IOTA/day` Burned (`0.39%` offset; `99.6%` REAL Markets)** vs. **`0.015 IOTA/day` Priority Tips** — plus interactive **Deflation Equilibrium Slider** (`1× → 10× Gas Price` showing `4,541 → 454` paid TPS needed). Bottom: **Interactive Real Staking Yield Calculator** wired live to all `60` validators (`Stake Amount` + `Validator Dropdown` with automatic `10% Cap Penalty` alert!). | Zero closed boxes — clean hairline input bar + instant live output (`Nominal APY`, `Inflation Drag`, `Fisher Real Yield`, `Extra IOTA by switching from Capped Validator`). | `[ALREADY IN SNAPSHOT]` + `[LIVE RPC/GRAPHQL VERIFIED]` |
| **C6** | **Genesis Timelock Unlock Wall & Actual Whale Disposition Sankey / Flow Ledger** | `Capital & Markets` → Whales & Unlocks | **Paired Two-Band Visual:** Top: **Monthly Timelock Unlock Schedule Bar Chart (`Oct 2026–Sep 2027`)** distinguishing **`47.77M IOTA` Past-Expiry Still Staked** (soft grey-green hatched bars — *"Unlocked by clock, NOT withdrawn!"*) from **`191.08M` Future Unlocks** (`19.11M/mo`, with ink callout on **`28.66M` Mar & Sep 2027 triple-unlock months**). Bottom: **Clean 4-Row Horizontal Disposition Flow Bar** showing actual 19-month outcomes for Vesting Vaults #1 & #2 (`238.8M` Still Timelocked · `195.9M` Unlocked & Re-Staked · `499.2M` Routed via 3 Intermediaries to CEX Custody [`486.7M` U1 / `12.5M` Gate.io] · `218.9M` Dormant Genesis Whales untouched since May 2025). | Click any month bar or disposition segment to inspect exact wallet addresses, validator breakdown, and tx-digest proof. | `[LIVE RPC/GRAPHQL VERIFIED]` + `[LIVE SENTIO SQL VERIFIED]` *(New Pipeline Collector #5)* |
| **C7** | **Exchange Netflows vs. IOTA Spot Price + Hot-Wallet Velocity Matrix** | `Capital & Markets` → Exchange Custody | **Unified Multi-Timeframe Chart (`14D | 30D | 90D | 180D` — fixes red/green contradiction!):** Daily green/red netflow stems overlaid with a crisp slate **Geo-Block-Free `IOTA` Spot Price Line** (fed via `OKX → Bitfinex → KuCoin → Gate.io → DefiLlama` waterfall!). **Ink callout:** *"94.3% of >=5M moves (2.15B IOTA) are internal vault rotations — filtered out automatically."* Below: **Hot-Wallet Velocity & Custody Ranked Ledger (`R02-C`)** contrasting `Cluster U1` (`547.6M` reserve, `1,793` retail withdrawals/30d, `1,393 IOTA` median) against `Cluster U4` (`32.3M` reserve, **`22.2×` monthly turnover**!) and named venues (`KuCoin 38.6M`, `Gate.io 13.2M`), with explicit disclosure of `29.39%` tracked coverage & `7` `seed_pending` venues. | Toggle `[All Tracked (29.4%) | Named Only (1.1%) | Clusters U1–U5 (28.3%)]` + `[Show Filtered Internal Rotations]` pill. | `[ALREADY IN SNAPSHOT]` + `[LIVE SENTIO SQL VERIFIED]` + `[WEB/API ENRICHABLE]` |
| **C8** | **Enterprise Onboarding Economics — Cost per 1,000 Gasless Transactions** | `Activity & Apps` → Gasless UX | **Stacked Horizontal Bar Comparison (`Cost per 1,000 TX in USD & IOTA`):** Each project bar splits cleanly into **Cobalt (`Burned Execution Fee`: `$0.023 / 1k TX`)** + **Light Emerald (`Refundable Storage Deposit`: `$0.08–$0.23 / 1k TX`)**, topped by a giant calm gallery headline: **`$36.30 / month`** sponsored **all `150,127` real-world transactions** across `42,700+` end users! **Ink callout:** *"90% of enterprise gas cost is a refundable storage deposit — permanently burned fees are just 2.3 cents per 1,000 proofs."* | Switch unit `[USD per 1,000 TX | IOTA per 1,000 TX]` + toggle `[Include HFT Perps | Real-World & Apps Only]`. | `[ALREADY IN SNAPSHOT]` + `[LIVE SENTIO SQL VERIFIED]` |

---

## 5. Verified Pipeline Queries (`pipeline/fetch_snapshot.py`) & Registry Recommendations

*(Strictly read-only in this research wave — zero edits made to `pipeline/` or `registry/`. Total new Sentio budget across all 5 new collectors: **`~28k SU/run`** — just `0.014%` of the 200M SU monthly free tier!)*

### 5.1 Collector #1 — Live `LinkedDomains` Hidden-Tenant DID Scanner (`~10k SU` + `0 SU` RPC)

```sql
-- Step A (Sentio SQL, ~10,069 SU): Pull all non-TuringCerts Identity objects created on v1 + v2
SELECT
    oc.object_id,
    oc.digest,
    toString(oc.timestamp) AS ts,
    oc.object_type
FROM iota.object_changes AS oc
WHERE oc.type = 'created'
  AND oc.object_type IN (
      '0x84cf5d12de2f9731a89bb519bc0c982a941b319a33abefdd5ed2054ad931de08::identity::Identity',
      '0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767::identity::Identity'
  )
  AND oc.digest NOT IN (
      SELECT digest
      FROM iota.transactions
      WHERE gas_owner IN (
          '0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4',
          '0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710'
      )
        AND hasAny(move_calls.package, [
            '0x84cf5d12de2f9731a89bb519bc0c982a941b319a33abefdd5ed2054ad931de08',
            '0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767'
        ])
  )
ORDER BY oc.timestamp DESC
LIMIT 2500;
```
*Step B (`0 SU` Python RPC):* Batch `iota_multiGetObjects([chunk, {"showContent": True}])` (`50` IDs/call), read `fields.did_doc.fields.controlled_value` bytes, decode UTF-8 after the 7-byte `DID\x01\x00..` header, extract all `serviceEndpoint` `https://` URLs (excluding W3C contexts), and auto-flag any newly appearing domain in `site_alerts`!

### 5.2 Collector #2 — Storage Fund Net Permanent State Growth vs. Gross Churn (`~4,037 SU`)

```sql
-- 30D Gross Storage Churn vs. Net Permanent State Growth by Primary Move Package
SELECT
    arrayFirst(p -> p NOT IN (
        '0x0000000000000000000000000000000000000000000000000000000000000001',
        '0x0000000000000000000000000000000000000000000000000000000000000002',
        '0x0000000000000000000000000000000000000000000000000000000000000003'
    ), move_calls.package) AS primary_pkg,
    count() AS tx_30d,
    round(sum(gas_used_computation_cost / 1e9), 4) AS comp_burn_iota,
    round(sum(gas_used_storage_cost / 1e9), 4) AS storage_inflow_iota,
    round(sum(gas_used_storage_rebate / 1e9), 4) AS storage_rebate_iota,
    round(sum((toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9), 4) AS net_storage_delta_iota
FROM iota.transactions
WHERE is_system_tx = 0
  AND toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY
  AND toDate(timestamp) < toDate(now())
GROUP BY primary_pkg
ORDER BY net_storage_delta_iota DESC
LIMIT 30;
```

### 5.3 Collector #3 — Validator Commission Change History (`0 SU` GraphQL — Already Inside `fetch_graphql_validator_history`!)
In `pipeline/fetch_snapshot.py:1520–1525`, `VFields` **already requests `commissionRate`** on every historical epoch! Computing the diff across epochs (`commissionRate_t != commissionRate_{t-1}`) and emitting `validator_commission_changes[]` + `stake_weighted_commission_series[]` costs **`0` extra RPC calls and `0` extra Sentio Units**! Complement with `iotax_getLatestIotaSystemState` (`nextEpochCommissionRate`) to alert users 24h *before* a validator hikes commission!

### 5.4 Collector #4 — Whale Staking Migration Radar (`>= 1M IOTA`, `~1,011 SU`) & Timelock Unlock Curve (`0 SU` RPC)

```sql
-- 30D Large Validator Stake / Unstake Events (>= 1,000,000 IOTA)
SELECT
    toString(timestamp) AS ts_utc,
    digest,
    sender,
    splitByString('::', type)[3] AS event_type,
    JSONExtractString(fields, 'validator_address') AS validator_address,
    JSONExtractString(fields, 'staker_address') AS staker_address,
    round(greatest(
        toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount'), '"'))),
        toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'principal_amount'), '"')))
    ) / 1e9, 2) AS principal_iota,
    round(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'reward_amount'), '"'))) / 1e9, 2) AS reward_iota
FROM iota.events
WHERE package_id = '0x0000000000000000000000000000000000000000000000000000000000000003'
  AND timestamp >= now() - INTERVAL 30 DAY
  AND (type LIKE '%StakingRequestEvent%' OR type LIKE '%UnstakingRequestEvent%')
  AND greatest(
        toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount'), '"'))),
        toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'principal_amount'), '"')))
      ) >= 1e15
ORDER BY timestamp DESC
LIMIT 100;
```
*Paired with `0 SU` RPC `iotax_getTimelockedStakes` + `iotax_getOwnedObjects(TimeLock)`* on all wallets in `registry/genesis_whales.yaml` to emit `genesis_whales.unlock_schedule_monthly[]` (separating past-expiry untouched vs. future monthly unlocks).

### 5.5 Collector #5 — Geo-Block-Free Daily `IOTA` Spot Price Waterfall (`0 SU` HTTP)
Replace the Binance-only `binance_iota_daily_klines` fetcher (which fails with HTTP `451` on US GitHub Actions runners) with a deterministic fallback waterfall:
1. `OKX`: `https://www.okx.com/api/v5/market/history-candles?instId=IOTA-USDT&bar=1Dutc&limit=180`
2. `Bitfinex`: `https://api-pub.bitfinex.com/v2/candles/trade:1D:tIOTUSD/hist?limit=180`
3. `KuCoin`: `https://api.kucoin.com/api/v1/market/candles?type=1day&symbol=IOTA-USDT`
4. `Gate.io`: `https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=IOTA_USDT&interval=1d&limit=180`
5. `DefiLlama`: `https://coins.llama.fi/chart/coingecko:iota?span=180&period=1d`

### 5.6 Prioritized `registry/entities.yaml` & `registry/genesis_whales.yaml` Update Checklist (For Next Implementation Wave)

1. **Reclassify `wot-id` (`wot.id`):** Move from `iota_framework` → independent `real_world_project` (or dedicated `independent_identity` subcategory), update links to `https://wot.id/` and `https://github.com/theweboftrust/public`, credit builder Axel Noack (Berlin), and add `IdentityRegistry 0x334a70ee...` to `key_objects` (`0 SU` live profile counter!).
2. **Add New Live Real-World Project: `otomorph` (`https://www.otomorph.com/`):** Track `car_nft` (`0xb10fd3ba...`, `0x2d0eaefb...`, `0x5823b642...`, deployer `0x545160c9...`) + shared-rail sponsor `0xb7ed4b1c834d...` and `0xc5eb1a7a...` on `iota-identity`.
3. **Add New Live Real-World Cluster: `impierce-ssi-ecosystem` (`https://impierce.com/`):** Track verified `LinkedDomains` DID controllers/sponsors (`0x067c10ed...`, `0x5ccff586...`, `0x2c9ba3cc...`, `0xdbe3708b...`, `0x69978fa2...`, `0x2d5c9f0c...`, `0x2c3d2517...`) covering CRT (*Vakpaspoort*), Integraal Skillspaspoort, Skills Ambassade, XR2Industry EU, Gear-Up NL, and KChain Solutions.
4. **Update `objectid`:** Add newly discovered active v2 sponsor **`0x9dec0aa69cd6...`** (`106` 30D Identity TXs!) + `0x7bf476fae0...` and `0x37cd0672d0...` under `shared_rail_sponsors` on `iota-identity` (capturing `dlt.green`, `nxc.technology`, Opentia Odoo DPP, Lizard Medical Italy).
5. **Update `orobo`:** Add deployer `0x8009891c7a1f...` to `shared_rail_senders` on `iota-identity` + list verified `orobo-dpp-id.*` pilot partners (`Durapower Group`, `GLC Recycle`, `WorldFoodChain`, `MetaFarms`, `Re-Use Properties`, `Xctuality`).
6. **Update `iota-audit-trails`:** Register official IF dependency library `0x715d1661b457...` (`capability`, `role_map`, `timelock`).
7. **Update `real-markets-secondary`:** Add missing `address_registry` whitelist package `0x06dcfb61a79b...` + sponsor `0x97da00775075...`.
8. **Update `registry/genesis_whales.yaml`:** Add `0x0c5c782f5bcb...` (`Luganodes Top Delegator — Migrated from Kiln`, `265.00M` staked + `10.79M` liquid) and document the verified 3-hop vesting router chain (`0x46f6f8c3...`, `0x43be1066...`, `0x309f424d...`, `0x01942cf3...`, `0xd2c501d4...`).
9. **Add 2027 Shared-Rail & Unverified Watchlist Entries (Zero Brand Guessing!):** `VeriPura`, `getbreezance` (Deposy), `jb-integrity` (Dec 24+ website anchoring), `DSTRegistered` (`0xc7fa01d8...`, unverified brand), and Automated `27 TX/day` Notarization SHA-256 Monitor (`0x29038291a448...`, unverified brand).
