# Deep Forensic Attribution Dossier 13 — ObjectID (`objectid.io`) & WoT-ID (`wot.id`) Exhaustive On-Chain Object, Partner & Privacy Decoding

**Compiled:** 2026-12-30 (Live Mainnet RPC, GraphQL & Sentio SQL Probes through `2026-12-29 23:38 UTC`)  
**Role:** `vusd-lst-forensics` — Wave 7 Deep On-Chain Attribution Hunt  
**Scope:** 100% object-level, transaction-level, event-level, and `.well-known` two-way cryptographic attribution audit of:
1. **ObjectID (`objectid.io` / NXC Technology):** All **31** verified Move packages (29 registered + **2 newly discovered production packages!**), all `1,732` dedicated-package TXs across `29` unique senders, all `276` shared-rail `iota-identity` TXs across all 3 sponsors (`0x7bf476fa...`, `0x37cd0672...`, and Move Account-Abstraction sponsor `0x9dec0aa6...`), **100% of live objects** (`18` `OIDDocument`, `22` `OIDObject`, `4` `OIDComponent`, `15` `OIDEvent`, `2` `OIDTwin`, `1,280` `OIDTwinDataset`, `1,296` `OIDTwinEvent`, `2` `SubscriptionAccount`, `32` `ControllerCap`, `1` `Config`, `1` `GS1Registry`, `1` `Sponsor`), and **all `112` sponsored `IOTA Identity` DIDs**.
2. **WoT-ID (`wot.id` — "own your self", Axel Noack / wotAX, Berlin):** All **42** on-chain packages (`24` registered active/production lineage + **18 newly mapped Jun–Dec 2025 pre-v1 development prototypes**), all `4,229` successful TXs (`4,459` total), all `295` dynamic fields inside `IdentityRegistry` (`0x334a70ee...`), all `140` live main-lineage `IdentityProfile` objects, complete **`AttestationV3` (`455`) + legacy `Attestation` (`81`) trust-graph topology**, all `21` `FileVault` objects (`71` live `OwnedFile`s / `46` `SharedFile`s / `20` `ShareOffer`s), all `88` `offline_messages::Dropbox` objects (`1,021` deposits / `769` claims / `252` waiting), `RecoveryConfigV2`/`RecoveryProposalV2`/`RecoveryInvitationV2`, and all `12` official specs from `github.com/theweboftrust/public`.

> **Strict Proof Discipline & Invariants Used Throughout This Report**
> - **`[TIER 1 — PROVEN ON-CHAIN]`**: Directly observed in live IOTA Mainnet Move objects, Move events, transaction execution effects, or verified **two-way** cryptographic linkage (on-chain DID `LinkedDomains` matched by a signed JWT inside the partner domain's own `https://<domain>/.well-known/did-configuration.json`).
> - **`[TIER 2 — CORRELATED]`**: Strong behavioral, temporal, or one-way self-declared on-chain signals matched against external context (e.g., a one-way `LinkedDomains` string inside a DID without a matching `.well-known` host file, or the Dec 23 `@dlt_green` partner-group announcement coinciding with `wot.id`'s all-time peak TX day). Never promoted to Tier 1.
> - **`[PRIVACY BOUNDARY]`**: Data intentionally hashed, client-side encrypted, or stored off-chain that **cannot** be read from the public IOTA ledger.
> - **Strict Unit Invariant:** Every native token value is expressed strictly in whole **`IOTA`** (`1 IOTA = 1,000,000,000` raw on-chain base units). Zero forbidden unit prefixes appear anywhere in this report.

---

## Executive Summary — Six Major Wave-7 Forensic Breakthroughs

| # | Protocol | Breakthrough Discovery | Proof Tier | Dashboard / Registry Impact |
| :-: | :--- | :--- | :---: | :--- |
| **1** | **ObjectID** | **Christmas Eve Move Account-Abstraction Sponsor Drain Caught Live (`106` TXs / `9.9696 IOTA` in 7.5 min) + 2.5-Hour Emergency Security Patch (`Package #31`)!** Between `2026-12-24 06:21:30` and `06:29:06 UTC`, single external address `0x43169fdd...` exploited ObjectID's newly deployed on-chain Move Account-Abstraction sponsor (`0x9dec0aa6...`, `0xc6d7ac4a::sponsor::authenticate`) by bundling a dummy no-op `0x36d0d56a::permissions::all` call alongside `SplitCoins`/`TransferObjects` and `0x2::table::new/add` byte-stuffing to drain **`9.969585 IOTA`** into attacker-owned storage deposits. Just **2h 34m later (`09:03:25 UTC`)**, ObjectID deployer `0x59dadd46...` emergency-deployed **Package #31 (`0x8ecb860d...`, adding a new `call_policy::classify` guard)** and rotated the authenticator at `09:04:10 UTC` (`GYDd1Xn3...`). | `[TIER 1 — PROVEN ON-CHAIN]` | **CRITICAL METRIC FIX:** Prior research counted those `106` Dec 24 TXs on `0x9dec0aa6...` as "+106 organic enterprise ObjectID/DLT.GREEN 30D TXs"! Only **`6` TXs** on `0x9dec0aa6...` were legitimate (`1` Nov 2 + `5` Nov 28). Excluding `0x43169fdd...` prevents falsely inflating Real-World 30D adoption! |
| **2** | **ObjectID** | **Complete Partner Verification Tiering: Separating 2-Way Proven Enterprise Customers from Self-Service Test Domains!** Auditing all `112` sponsored DIDs + `32` `ControllerCap`s + live `.well-known/did-configuration.json` endpoints proves **3 two-way verified production enterprises** (**DLT.GREEN GmbH**, **NXC Technology**, **ITWAY / ICOY**), **1 hardware-active Italian medical device tenant** (**Lizard Medical Italy** — `2` live **`Pedana Postura` (`AllinIA`, fw `4.0.2`)** medical twins + `5` `ControllerCap`s + `21` TXs!), **1 testnet-linked ERP partner** (**Opentia / Attestia.io** — `attestia.io/.well-known` verified live on Testnet + `1` Mainnet `ControllerCap`), while exposing that **`prada.com`, `cisco.com`, `lefigaro.fr`, `google.de`, `abc.com`, `example.com`** (and unverified 1-way claims `carlitoslocacoes.com`, `royalprotocol.org`, `fomofox.info`, `b4web.biz`) have **ZERO `.well-known` linkage and ZERO live on-chain objects**. | `[TIER 1 — PROVEN ON-CHAIN]` | Stops over-claiming self-service dApp test DIDs as commercial partners; elevates **Lizard Medical (`Pedana Postura`)** and **`DLT.GREEN`'s 12 live DACH/Spain Staking Tax Reports** into crisp Tier-1 evidence! |
| **3** | **ObjectID** | **100% Attribution of `1,279`-TX August `oid_twin` IoT Burst + 2 Missing Production Packages (`#30` & `#31`)!** Decoding `nxc.technology/.well-known/did-configuration.json` (`26` linked DIDs: `7` Mainnet + `19` Testnet) + `SubscriptionCreated` events proves `customer_id = "base-311f15c65c6f3b47"` maps 1:1 to **NXC Technology's Mainnet DID `0x5525e073...311f15c65c6f3b47`** (`1,294` credits used across `1,279` live `OIDTwinDataset`s & `1,294` `OIDTwinEvent`s; plus **2 live `OIDTwin`s** still on-chain: `"OID-demo-Twin"` in Milano & `"Mainnet-Demo-Twin"`). Also discovered **Package #30 (`0x968c3557...`, `oid_twin` v3, Sep 17)** explicitly whitelisted inside `Sponsor` `0x9dec0aa6...`, plus **Package #31 (`0x8ecb860d...`, Dec 24)**. | `[TIER 1 — PROVEN ON-CHAIN]` | Update `registry/entities.yaml` from 29 → **31** ObjectID packages; account for `1,732 / 1,732` dedicated TXs (`100.0%`) by exact partner! |
| **4** | **WoT-ID (`wot.id`)** | **Complete `AttestationV3` Web-of-Trust Topology Decoded (`455` Vouches, `36` Humans/Orgs, `84.4%` Reciprocity, Corporate Claims Live)!** Walking all `455` live `AttestationV3` objects (`242` Active / `211` Superseded or Revoked / `2` Erased; `455/455` at fixed standard `trust_level = 185000` = `+85`, verifying Axel Noack's binding R-D spec!) reconstructs **one giant core cluster of `29` mutually-vouched identities** (`[29, 3, 2, 2]` connected components, `39` reciprocal pairs out of `91` directed pairs!). Crucially, on-chain attested claim labels include **`legal_name` (`13`), `business_purpose` (`8`), `formation_date` (`7`), `legal_form` (`6`)** — proving real **corporate/organization identities** are already being vouched for on Mainnet! | `[TIER 1 — PROVEN ON-CHAIN]` | Unlocks a live `0-SU` Web-of-Trust Graph & Corporate-vs.-Human Claim breakdown without exposing a single byte of private user data! |
| **5** | **WoT-ID (`wot.id`)** | **Zero-Plaintext Production Privacy Audit Confirmed Across All `295` Registry Entries, `140` Profiles, `71` Vault Files (`221.88 MB`) & `1,021` Offline Messages!** Every single live `IdentityRegistry` (`0x334a70ee...`) secondary identifier (`41` `id:email` + `6` pilot IDs) is strictly **keyed-hashed** (`0 / 295` plaintext emails; the only plaintext `id:email:` keys found live exclusively on 3 retired Oct–Dec 2025 pre-v1 developer prototype registries referencing `wot.id` / `axelnoack.com` / `hochschule-stralsund.de`). In `FileVault` (`21` vaults, `71` live files = `221.88 MB`), **`65 / 71` (`91.5%`)** have sealed filenames/MIME types (`Sep 2026+`) while `6 / 71` legacy pre-sealing files retain plaintext MIME (`3` JPEG, `2` PDF, `1` ZIP). Offline Messages (`88` dropboxes) reconcile to the exact object: **`1,021` deposited = `769` claimed (`75.3%`, median claim latency `4.36 hours`) + `252` waiting**. | `[TIER 1 — PROVEN ON-CHAIN]` | Verifies `wot.id`'s privacy claims against live mainnet bytecode & state with surgical precision; proves `42` total packages (`24` prod + `18` Jun–Dec 2025 dev prototypes). |
| **6** | **Pipeline Hygiene** | **Two Corrupted Sponsor Address Suffixes Caught in `pipeline/fetch_snapshot.py`!** Lines `176` (`wot.id` legacy sponsor) and `178` (`ObjectID` v2 AA sponsor) in `KNOWN_GAS_SPONSOR_MAP` carry mismatched hex suffixes vs. real Mainnet addresses (`0x45745c3d1ef637cb...` and `0x9dec0aa69cd66bd3...`, which ARE correct in `registry/entities.yaml`), silently breaking sponsor leaderboard labels for those two wallets. | `[TIER 1 — PROVEN ON-CHAIN]` | Trivial 2-line fix for `@infra-macro-forensics` in Phase 7B! |

---

# PART I — OBJECTID (`objectid.io` / NXC Technology) EXHAUSTIVE ON-CHAIN ATTRIBUTION

## 1. Complete 31-Package Inventory & Architecture Audit `[TIER 1 — PROVEN ON-CHAIN]`

**Plain-English Context:** ObjectID (developed by Italian enterprise engineering group **NXC Technology** / SDV Consulting) connects physical products, industrial machinery, medical devices, IoT telemetry streams, and regulated business PDFs to verifiable identities on IOTA Mainnet. Rather than one monolithic smart contract, ObjectID deployed **31 Move packages** between `2025-05-28` and `2026-12-24` by two deployers (`0x59dadd46e10bc3d890a0d20aa3fd1a460110eab5d368922ac1db02883434cc43` and `0xbca71c7ae4b8f78e8ac038c4c8aca89d74432a6def0d6395cc5b5c898c66b596`) across **6 functional pillars**.

### 1.1 Two Newly Discovered Production Packages Missing from `registry/entities.yaml`

| # | Package ID | Published (UTC) | Publisher & TX Digest | Modules & Verified Role | Proof |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **#30** | **`0x968c35576f54ee72c4987413a370eda4e686d38e1cf05428aeab66778be638d8`** | `2026-09-17 08:47:19` | `0x59dadd46...` · TX `Hnexk3ouNt7FNqEYqq5cUECYf3BxkzSr87jjaCc9ggDz` | `oid_twin` (v3) — adds `DataReader` (`subject_did`, `scopes`, `valid_from`, `expires_at`, `history_from`, `measurements`), `CompositionMemberKey`, `DataAccessKey`, `IdentifierMappingKey`. `1` live test call (`lifecycle_design`, `2026-09-17 09:21:14`). Explicitly listed inside live `Sponsor` `0x9dec0aa6...`'s `allowed_packages`! | `[TIER 1 — PROVEN ON-CHAIN]` |
| **#31** | **`0x8ecb860d1f1a241535b803c577cf5c7eade48953762199cfa533d7fa914bed2a`** | `2026-12-24 09:03:25` | `0x59dadd46...` · TX `9xrf9M6rwE1hmDRAaPfGa5Kfg6LRJWHZ3gxEt4mtiK7n` | `call_policy` (`classify`) + `sponsor` (v2) — **Emergency Account-Abstraction security patch** deployed 2h 34m after the Dec 24 `0x9dec0aa6...` sponsor drain, immediately bound via `rotate_authenticator` TX `GYDd1Xn3AxPjjiYNCKY5ZkNUSTXRmDARtN2FRMcLgvqi` (`09:04:10 UTC`)! | `[TIER 1 — PROVEN ON-CHAIN]` |

### 1.2 Live On-Chain Production Configuration Manifest (`0x6148d367...::oid_config::Config`, Object `0x3351d3692783...`) `[TIER 1 — PROVEN ON-CHAIN]`

Decoding the byte vector inside live shared `Config` object `0x3351d3692783...` reveals ObjectID's exact active Mainnet runtime pointer table (secrets/dummy tokens redacted):
- **Active Product Twin (`OIDobjectPackage`):** `0x777dea8594edfecc0ded212f165fb1cd16b4afd4f50a059a1d77d9c2555d1a56` (`oid_object`, Jun 9, 2026)
- **Active Document Workflow (`documentPackages`):** `0x430720f08d7b26143a4099d64b48b3f9755ab0050728ece301b715eb0b1aa3c8` (`oid_document`, Jun 12, 2026)
- **Active Identity & Credit & Key Rotation:** `0x690aae3f...` (`oid_identity`), `0x93da2fbb...` (`oid_credit`), `0x1c3cc903...` (`oid_key_rotation`), `0x0747d198...` (`utils`)
- **Active GS1 EPCIS Hub (`OIDgs1Pagackage`):** `0x949abb7b9e90778d62a70636736a69376284f31f0e40a3e5e7003a839d72be34` (`GS1Registry` `0xc394c078...`: `by_alt`, `by_gs1`, `by_id` all at **`size: 0`** — deployed Feb 25, 2026, awaiting first commercial GS1 registration!)
- **Active Sponsorship Mode (`sponsorship.mode`):** `"aa-onchain"` pointing to Move Account-Abstraction Sponsor **`0x9dec0aa69cd66bd3194572c112ce93efc0fa0f8d38a782958025922ceae2f904`** (originally backed by `0xc6d7ac4a...`, patched Dec 24 to `0x8ecb860d...`), plus legacy off-chain gas station endpoints (`m-gas1.objectid.io`, `m-gas2.objectid.io`) and backend APIs (`api.objectid.io/api/create-OID-controllerCap`, `api.objectid.io/api/credits/pending/register`).

---

## 2. CRITICAL FORENSIC DISCOVERY — The Christmas Eve (`2026-12-24`) Move Account-Abstraction Sponsor Drain on `0x9dec0aa6...` `[TIER 1 — PROVEN ON-CHAIN]`

**What Practically Happened (Plain English):** In November 2026, ObjectID launched one of the earliest live **Move Account-Abstraction (AA) on-chain gas sponsors** on IOTA Mainnet (`0x9dec0aa69cd66bd3194572c112ce93efc0fa0f8d38a782958025922ceae2f904`, a shared `Sponsor` object governed by `0xc6d7ac4a...::sponsor::authenticate` with `max_gas_budget = 0.1 IOTA`, `max_gas_price = 5000`, and `13` allowlisted packages including `IOTA Identity v2` `0x36d0d56a...`). Instead of requiring an off-chain server to co-sign every gasless transaction, any user could ask the on-chain `Sponsor` object to pay gas automatically if their Programmable Transaction Block (PTB) passed `authenticate`.

**Exact On-Chain Timeline of the Exploit & 2.5-Hour Emergency Patch:**
1. **`2026-11-02 11:28:32 UTC`:** ObjectID deployer `0x59dadd46...` created AA `Sponsor` `0x9dec0aa6...` (`0xc6d7ac4a::sponsor::create`) and ran 1 test (`oid_object::update_object`, `0.001 IOTA`).
2. **`2026-11-28 18:07–19:45 UTC`:** **Only `5` genuine enterprise DID transactions** ran through `0x9dec0aa6...` (`0.02945 IOTA` total net gas):
   - **`DLT.GREEN GmbH` (`0x3b0aae86...`):** Created DID `0xe1e1b2d1fd87...` (`identity::new`, `0.0086 IOTA`) and linked `https://dlt.green/` (`propose_update`, `0.001806 IOTA`).
   - **`NXC Technology` (`0x28c9b889...`):** Created DID (`identity::new`, `0.0086 IOTA`) and linked `https://nxc.technology/` (`propose_update`, `0.001844 IOTA`).
   - **Unnamed DID (`0x441e6cf0...`):** Created DID `0x0b1b26d8a8f3...` (`identity::new`, `0.0086 IOTA`, no domain attached).
3. **`2026-12-23` (Reconnaissance):** External wallet **`0x43169fdd437542e9c914f76733edfd481eb3148acb0fafcfc33f23a1564c8d18`** ran `14` self-paid probe transactions (`0.025256 IOTA`).
4. **`2026-12-24 06:21:30 → 06:29:06 UTC` (7m 36s Drain Window — `106` TXs, `9.969585 IOTA` Drained):**
   - `0x43169fdd...` exploited a validation gap in `0xc6d7ac4a::sponsor::check_commands`: the v1 authenticator verified that an allowlisted package (`0x36d0d56a...`) appeared in the PTB, **without rejecting arbitrary `SplitCoins`, `TransferObjects`, or `0x2::table::new/add` storage-allocation commands in the same PTB**!
   - Starting with TX `9VP5qcojjb7i...` (`-0.010804 IOTA`), escalating through `EnRBuaaUuTmg...` (`-0.016686 IOTA`), and ending at TX `ADm6WZCPK3D8...` (`-0.081697 IOTA` per TX via `0x2::table::new<vector<u8>, vector<u8>>` + `table::add` byte-stuffing paired with a dummy no-op `0x36d0d56a::permissions::all` call), `0x43169fdd...` fired **`106` transactions (`104` succeeded, `2` failed)**, forcing `0x9dec0aa6...`'s gas coin (`0x5c4ded93...`) to pay **`0.106000 IOTA` computation + `9.971389 IOTA` Storage Fund deposits − `0.107804 IOTA` rebates = `9.969585 IOTA` net** into objects owned by `0x43169fdd...`!
   - *(Note on attribution discipline: As of `2026-12-29`, `0x43169fdd...` had `self_net_gas_iota = +0.017784 IOTA` and had not yet executed a mass rebate-harvesting burn of those tables/coins. We strictly report the on-chain drain mechanics without speculating whether `0x43169fdd...` was a malicious drainer or a white-hat security tester.)*
5. **`2026-12-24 09:03:25 & 09:04:10 UTC` (Emergency Fix in 2h 34m):** ObjectID deployer `0x59dadd46...` published **Package #31 (`0x8ecb860d1f1a241535b803c577cf5c7eade48953762199cfa533d7fa914bed2a`, adding `call_policy::classify`)** and 45 seconds later called `rotate_authenticator` (`GYDd1Xn3...`) on `0x9dec0aa6...` (`4.513538 IOTA` remaining live balance today), shutting down the exploit permanently (`0` abusive TXs since!).

**Why This Matters for IOTA Analyzer (`[TIER 1 — PROVEN ON-CHAIN]`):**
- Earlier Dossier 06 & `registry/entities.yaml` attributed `0x9dec0aa6...`'s **`106` Dec 24 transactions** to ObjectID's 30D enterprise volume (`"+106 missed 30D TXs: nxc.technology, dlt.green"`).
- **Exact Truth:** Of `0x9dec0aa6...`'s `112` total TXs, **`106` (`94.6%`) were the Dec 24 AA sponsor drain by `0x43169fdd...`** and **`0` were genuine December enterprise transactions**! ObjectID's real December 2026 enterprise activity was **`27` TXs (`24` ok) by `DLT.GREEN GmbH`** on `0x430720f0::oid_document` (sponsored by `0x7bf476fa...`, live balance `5.656818 IOTA`).

---

## 3. Complete Census of ALL Live On-Chain ObjectID Artifacts (`100%` Decoded) `[TIER 1 — PROVEN ON-CHAIN]`

Walking all `128` `key`-ability Move struct types across all `30` active/historical ObjectID packages via `0-SU` GraphQL + JSON-RPC decoded **every single live object on IOTA Mainnet**:

### 3.1 All `18` Live `OIDDocument` Objects (`12` Production DLT.GREEN + `6` NXC Dev/Test)

| Cohort | Live Docs | Package | Creator DID & `.well-known` Status | Decoded On-Chain Content & Lifecycle |
| :--- | :---: | :--- | :--- | :--- |
| **DLT.GREEN GmbH (Austria) — LIVE PRODUCTION** | **`12`** | `0x430720f0...` (`oid_document` v4) | `did:iota:0xe1e1b2d1fd87c9d0bb98df1426780ff49cd8b2ff5464d2522dd21d4eb9d8154c` (`https://dlt.green/` — **2-Way `.well-known` PROVEN**, exp `2027-11-27`) | **100% (`12/12`)** titled `"Staking Report"`, `status: 3` (`RELEASED`), `credit: 16` (`4` credits spent per doc), `document_url: https://dlt.green/api/did/<objectId>` (live HTTP `200`, returns SVG verification badge/logo), full 4-step `change_log` (`APPROVAL_PENDING → APPROVER APPROVED → ObjectID automatic action APPROVED → RELEASED`), issued **`2026-12-16` → `2026-12-27`**! Decoded `immutable_metadata` across all 12 reports reveals real DACH + Spain customer footprint:<br>• **Timezones:** `Europe/Berlin` (**6**), `Europe/Vienna` (**4**), `Europe/Zurich` (**1**), `Europe/Madrid` (**1**)<br>• **Currencies:** `EUR` (**11**), `USD` (**1**, Zurich report `0xac3ab649...`)<br>• **Tax Periods:** `2025-05-01..2026-11-30` (**10** full-Genesis staking reports), `2026-01-01..2026-11-30` (**2** full-year 2026 reports)<br>• **Latest Doc:** `0x261adc0950265c3daf7932fbd1e73c5288d8118660e0bd9e7a222f5ef3635579` (`2026-12-27 14:09:46 UTC`, TX `Hv1boWD3...`, SHA-256 `61780658...`). |
| **NXC Technology — Dev / Integration Tests** | **`6`** | `0xb218da21...` (`2`), `0x23ba3cf0...` (`1`), `0x6399e605...` (`2`), `0x430720f0...` (`1`) | `did:iota:0x5525e073...` (`5`) & `did:iota:0x319d1bbd...` (`1`) (`https://nxc.technology/` — **2-Way `.well-known` PROVEN**) | Early engineering test documents (`Jan 1 – Jun 12, 2026`): `"my document"`, `"my doc"`, `"my new document"`, `"aaa"`, `"test"` (only `0xd98a79b9...` reached `status: 3` `RELEASED`), and empty draft `0x1676360b...`. |

### 3.2 All `22` Live `OIDObject`, `4` `OIDComponent`, and `15` `OIDEvent` Objects

| Partner / Creator | Live `OIDObject`s | Live `OIDComponent`s & `OIDEvent`s | Exact On-Chain Decoded Products & Metadata |
| :--- | :---: | :---: | :--- |
| **Lizard Medical Italy (`https://lizardmed.it/`)** | **`2`** | `0` comps · **`1` `OIDEvent`** | **NEWLY UNMASKED HARDWARE DIGITAL TWINS!** Both objects (`0x44e347f8735e...` on `0xc6b77b8a...` created `2025-11-18` & `0x286be5a7e804...` on `0x777dea85...` created `2026-06-09`) share `creator_did: did:iota:0x443c0fc02cc7805a15f06f9108f0193fa15fb9a810fb0d7022950842ec401d9e` (bound to `https://lizardmed.it/` via **4 `ControllerCap`s** owned by `0x1363ae6b...`, plus a 5th `ControllerCap` for DID `0x58e422b2...`):<br>• **`description`: `"Pedana Postura"`** (Stabilometric postural diagnostic platform)<br>• **`immutable_metadata`:** `{"model":"AllinIA","serialNumber":"A01-48-55-98-100-55-119-50-86-54-53-85-61"}`<br>• **`mutable_metadata`:** `{"firmwareVersion":"4.0.2"}` · **`geolocation`:** `8FQFH8X7+P9` (Northern Italy)<br>• Also authored `OIDEvent` `0x57b78e06...` (`inspection`: `{"result":"ottimo "}`, `{"status":"tutto ok"}`) on NXC Battery `0xce5d7a49...`! |
| **ITWAY / ICOY (`https://icoy.it/`)** | **`1`** | `0` comps · `0` events | **2-Way `.well-known` Verified Industrial Forklift Twin!** Object `0x31ed2dbc8db676e830ddc421355b265d454431e48d5a15a597a48691b17648ce` (`0xc6b77b8a...`, created `2026-02-10`), `creator_did: did:iota:0xb2182c338c79...` (matches `icoy.it/.well-known/did-configuration.json`!), `description: "ICOY NUOVO BORGO TERMINAL"`, `immutable_metadata: {"serialNumber":"NBT-FL-001","manufacturer":"ITWAY","model":"ICOY MOVER FORKLIFT"}`, linked to dedicated `ObjectIDURL` item DID `0x5f73f5bead17...`. |
| **NXC Technology (`https://nxc.technology/`) — Showcase / Demo Catalog** | **`19`** | **`4` `OIDComponent`s** · **`14` `OIDEvent`s** | Multi-sector demonstrator twins authored by NXC's 2-way verified DIDs (`0x319d1bbd...`, `0x5525e073...`, `0x83ad2202...`) across **9 product categories**:<br>• **Automotive (`3`):** `"SDV super Car"` (`0x6166dc77...`, `VIN: 1234`, Hybrid, linked to 3 `OIDComponent`s: `Engine` `0x3dd8ee2c...`, `Battery` `0xce5d7a49...` + `documentazione` `0xd98a79b9...`, `Wheel certification` `0x4af9fae2...`; `maintenance` & `loan` events + **17 encrypted-GPS `OIDMessage` anonymous scan alerts!**), plus `0xf82920aa...` (`8FQFJ8H4+XJ`, linked to 5 `ObjectIDURL` DIDs, `loan` event) and `0x066352ac...`<br>• **Engine & Battery (`2`):** `0x3dd8ee2c...` (`M01` Electric Engine + `inspection` + 2 `OIDMessage` scans), `0xce5d7a49...` (`BT0001` Li-ion Battery + `"riparate batteia guasta"` repair log)<br>• **Fashion / Leather / Footwear (`6`):** `4` `"Black leather bag"` Italy demos (`0x559daf7e...`, `0x5115a2f1...`, `0xf0d5938b...`, `0x45306913...` w/ `resale` + `4` `repair` + `1` `manufacture` events), `"my shoses"` (`0x2d8e8619...`), `"clothing"` (`0xfb7ebcae...`)<br>• **Wine & Food (`4`):** `"Brunello di Montalcino"` (`0x65680655...`, Sangiovese 2023), `"Barolo"` (`0x90f7d656...`, Casa Lombardi DOCG 2024, Piemonte `8FCM4986+7H`), `wine` (`0x7e61ed03...`, `object_did: 0xf7291059...`), `food` (`0x787acc71...`, `logistic` event `Gran Canaria → Monza`)<br>• **Pharma (`2`):** `"Aspirina"` (`0xa6427685...`, `factory: Milano`; `0x7cbf73f2...`)<br>• **Aerospace & Electronics (`2`):** `aerospace_component` (`0xba2f81f4...`), `"IoT device"` (`0xd1e972b0...`). |

### 3.3 Live `oid_twin` MQTT Telemetry & SaaS Subscriptions (`100%` Attributed to NXC / ObjectID!) `[TIER 1 — PROVEN ON-CHAIN]`

- **Cryptographic Proof of Who Ran the `1,279`-TX August `oid_twin` Burst:** Both `SubscriptionAccount` objects (`0xfbf771e1...` on v1 `0x9c0bba22...` with **`1,294 / 10,000` credits used**, and `0xf70a0090...` on v2 `0x0a792a28...` with **`2 / 10,000` credits used**) record:
  - `customer_id: "base-311f15c65c6f3b47"` and `owner_controller_id: "0x5525e0732faaa0863507f40b75c562c3f8edba1435a374a6311f15c65c6f3b47"` — matching **`nxc.technology/.well-known/did-configuration.json` entry #11** (`did:iota:0x5525e073...311f15c65c6f3b47`)!
  - `steward_did: "did:iota:0x1c490a1b1d8b50dd301fb5828f28b23587f9081bc8403ea440aa0d45da4158a3"` — bound via `ControllerCap` `0xde25e22f...` (`owner: 0x99d85603...`, `1,295` TXs!) to **`https://objectid.io/`**!
- **All Live `oid_twin` Objects Still On-Chain Today:**
  - **v1 (`0x9c0bba22...`, Aug 22–Sep 1, 2026):** `1` live `OIDTwin` (`0xb5975927...`, `"OID-demo-Twin"`, `imageId: "energy-system"`, GPS `45.4542119, 9.111351` = `"Milano, Lombardia, Italia"`), **`1,279` live `OIDTwinDataset`** objects (`dataset_type: "telemetry"`, `schema_uri: "objectid-profile://interfaces/mqtt/v1"`, exact 5-min SHA-256 windows; note that although 7 older twin shells were deleted via `delete_twin`, the `1,279` datasets & `1,294` `OIDTwinEvent`s & `2` `OIDTwinState`s for twin `0x1fbab18a...` remain live objects on-chain!).
  - **v2 (`0x0a792a28...`, Sep 9, 2026):** `1` live `OIDTwin` (`0x2f93860c...`, `"Mainnet-Demo-Twin"`, `imageId: "logistics-system"`, `children` Table `size: 3`), `1` live `OIDTwinDataset` (`0x06203d5b...`, `on-demand-export`), `2` live `OIDTwinEvent`s.

---

## 4. Exhaustive Per-Partner Verification & Exact Transaction Attribution Matrix (`ObjectID`)

### 4.1 Exact `.well-known/did-configuration.json` Two-Way Verification Audit (All `112` Sponsored DIDs)

Of the **`112` unique `IOTA Identity` DIDs** created/mutated across ObjectID's 3 sponsors (`0x7bf476fa...`: `84` DIDs; `0x37cd0672...`: `55` DIDs; `0x9dec0aa6...`: `3` DIDs — with overlap when DIDs updated across sponsors), **`66` DIDs carry NO `LinkedDomains`** (`6` carry `ObjectIDURL` pointers to `OIDObject`s `0xf82920aa...` [5] and `0x31ed2dbc...` [1]; `60` are empty/unlinked DIDs) and **`46` DIDs carry `LinkedDomains` across `24` unique URLs**.

Live HTTP verification of `.well-known/did-configuration.json` cleanly separates **real verified partners** from **self-service public dApp test entries**:

| Verification Tier | Organization / Domain | Live `.well-known` Check (`2026-12-30`) | Sponsored DIDs | `ControllerCap`s | Live `OID` Objects (`Obj`/`Doc`/`Twin`/`Evt`) | Dedicated Pkg TXs (`1,732` total) | Shared-Rail Identity TXs | Total Attributed TXs | Net Gas (`IOTA`) | Proof Tier |
| :--- | :--- | :--- | :---: | :---: | :--- | ---: | ---: | ---: | ---: | :---: |
| **A. 2-Way Verified Production Partners** | **DLT.GREEN GmbH** (`dlt.green`, Austria) | **HTTP 200 · 2-Way Mainnet JWT MATCH** (`did:iota:0xe1e1b2d1...`, exp `2027-11-27`) | `1` | `1` | **`12` `OIDDocument`** (Staking Reports, Dec 16–27!) | **`27`** (`24` ok) | `2` (`Nov 28` via `0x9dec`) | **`29`** | `0.2030` | `[TIER 1]` |
| **A. 2-Way Verified Production Partners** | **NXC Technology** (`nxc.technology` + `objectid.io`, Italy — Builder & Operator) | **HTTP 200 · 2-Way Mainnet JWT MATCH** (`7` Mainnet + `19` Testnet DIDs in `nxc.technology/.well-known`, incl. `0x5525e073...`, `0x319d1bbd...`, `0x16fc36f2...`, `0x83ad2202...`, `0x4d931fcd...`, `0xadcf7f45...`, `0x1a56f684...`) | `16` (`14` nxc + `1` typo + `1` oid + `1` dapp URL) | `21` (`20` nxc + `1` oid) | **`19` `OIDObject`**, **`6` `OIDDocument`**, **`4` `OIDComponent`**, **`14` `OIDEvent`**, **`2` `OIDTwin`**, **`1,280` `OIDTwinDataset`**, **`1,296` `OIDTwinEvent`**, **`2` `SubscriptionAccount`** | **`1,666`** (`1,380` Twin/Core + `251` NXC + `35` Oracle/Admin) | `38` | **`1,704`** | `12.7689` | `[TIER 1]` |
| **A. 2-Way Verified Production Partners** | **ITWAY / ICOY** (`icoy.it`, Italy — Publicly Traded ICT Group) | **HTTP 200 · 2-Way Mainnet JWT MATCH** (`did:iota:0xb2182c33...`, exp `2027-02-02`) | `1` (+`1` item DID) | `1` | **`1` `OIDObject`** (`ICOY MOVER FORKLIFT`, `NBT-FL-001`) | **`2`** (`2` ok) | `4` (`2` org + `2` item DID) | **`6`** | `0.0252` | `[TIER 1]` |
| **B. Hardware-Active On-Chain Partner (No `.well-known` Live Today)** | **Lizard Medical Italy** (`lizardmed.it`, Italy) | Connection timeout / unreachable (`None`); **HOWEVER** authorized by ObjectID's own Oracle (`5` `ControllerCap`s across 4 pkgs!) + actively minted hardware twins! | `2` (`0x443c0fc0...`, `0x58e422b2...`) | **`5`** | **`2` `OIDObject`** (`Pedana Postura AllinIA`, fw `4.0.2`), **`1` `OIDEvent`** (`inspection`) | **`21`** (`18` ok) | `4` | **`25`** | `0.0531` | `[TIER 1]` (Objects/Caps) / `[TIER 2]` (Domain) |
| **C. ERP Partner Verified on Testnet `.well-known` + Mainnet Cap** | **Opentia / Attestia.io** (`opentia.com`, `dpp.odoo.opentia.net`, `attestia.io`, Spain) | `opentia.com` `404`; **`dpp.odoo.opentia.net`, `attestia.io`, & `dpp.odoo.attestia.io` ALL return HTTP 200 JSON** linking Testnet DID `0x69e29fbd...` (`origin: https://dpp.odoo.attestia.io/`, exp `2027-12-20`)! Mainnet DIDs `0xe9be53ab...`, `0xc5313258...`, `0xe5cfb806...` not yet listed in `.well-known`. | `3` (`1` opentia + `2` odoo) | `1` (`0x9818657b...`) | `0` live `OIDObject`/`OIDDocument` on Mainnet yet | **`0`** | `8` (`4` opentia + `4` odoo) | **`8`** | `0.0365` | `[TIER 1]` (Cap/DID) / `[TIER 2]` (Mainnet prod) |
| **D. 1-Way On-Chain `ControllerCap` + DID Only (0 Objects, 0 `.well-known`)** | **Royal Protocol** (`royalprotocol.org`) & **FomoFox** (`fomofox.info`) | Both return **HTTP 404** on `.well-known/did-configuration.json` | `2` (`1` each) | `2` (`1` each) | `0` | **`0`** | `4` (`2` each) | **`4`** | `0.0209` | `[TIER 2 — CORRELATED]` |
| **E. 1-Way Self-Declared DIDs Only (No `ControllerCap`, No `.well-known`, 0 Objects)** | **Carlitos Locações** (`carlitoslocacoes.com`, Brazil — 3 DIDs Jul 2025), **B4Web** (`b4web.biz`, 1 DID Sep 2025) | `carlitoslocacoes.com` returns HTML homepage (no JSON); `b4web.biz` HTTP 404 | `4` (`3` + `1`) | `0` | `0` | **`0`** | `8` (`6` + `2`) | **`8`** | `0.0418` | `[TIER 2 — CORRELATED]` |
| **F. Obvious Public Self-Service Test / Junk DIDs** | `abc.com` (`4`), `example.com` (`3`), `prada.com` (`1`), `cisco.com` (`1`), `lefigaro.fr` (`1`), `google.de` (`1`), `meintest.de` (`1`), `titi.com` (`1`), `toto.com` (`1`), `aaaa.llll` (`1`), `abcdef.com` (`1`) | **Unverified / Do NOT claim as partners!** Anyone could enter any URL into the open ObjectID DID form. | `16` | `0` | `0` | **`0`** | `32` | **`32`** | `0.1670` | **EXCLUDE (Test Noise)** |
| **G. Anonymous / Unlinked Activity** | Anonymous QR/NFC Scanners (`16` 1-TX wallets) + `60` No-Domain DIDs (+ `5` NXC `ObjectIDURL` item DIDs) | N/A | `65` (`60` empty + `5` NXC item DIDs) | `0` | `16` `OIDMessage` events (encrypted GPS scans on NXC Car & Engine) | **`16`** (`16` ok) | `70` | **`86`** | `0.5790` | `[TIER 1]` (Telemetry) |
| **H. EXCLUDE — Dec 24 AA Sponsor Drain Incident** | External Wallet **`0x43169fdd...`** via AA Sponsor `0x9dec0aa6...` (`2026-12-24 06:21–06:29 UTC`) | Exploit of v1 `sponsor::check_commands` (`permissions::all` + `SplitCoins`/`table::add`), patched 2.5h later by `0x8ecb860d...`! | `0` DIDs created | `0` | `0` ObjectID objects (attacker-owned dust coins/tables only) | **`0`** | **`106`** (`104` ok + `2` fail) | **`106` (EXCLUDE!)** | **`9.9696`** | **`[TIER 1 — EXPLOIT / NON-ORGANIC]`** |
| **TOTAL RECONCILED** | **100% of All ObjectID Dedicated (30 pkgs) + Shared-Rail TXs** | — | **`112` unique DIDs** | **`31` domain caps (+1 config cap = `32`)** | **`22` Obj · `18` Doc · `4` Comp · `15` Evt · `2` Twin · `1,280` DS · `1,296` TEvt** | **`1,732`** (`1,703` ok) | **`276`** (`170` legit + `106` Dec 24 drain) | **`2,008`** (`1,902` legit + `106` drain) | **`23.865` total (`13.895` legit + `9.970` drain)** | **100.0% Exact Match** |

### 4.2 ObjectID Privacy Boundary `[PRIVACY BOUNDARY]`
- **Publicly Readable On-Chain:** Organization DIDs & `LinkedDomains`, `ControllerCap` domain strings, `OIDObject` descriptions/serial numbers/Plus Codes/firmware versions, `OIDDocument` tax-report metadata (`Company`, `Country`, `Currency`, `Timezone`, `DateRange`), approval `change_log` steps, document SHA-256 hashes, `OIDTwin` visibility settings & SaaS credit meters (`credits_used / credit_limit`).
- **Strictly Private / Off-Chain:** Raw PDF staking reports (wallet addresses, balances, euro tax gains — only the SHA-256 hash is on-chain, while `dlt.green/api/did/<id>` returns a public SVG badge!), raw MQTT IoT sensor payloads (stored off-chain behind `objectid-connector://mqtt`, SHA-256 committed in `OIDTwinDataset.payload_hash`), and consumer scan GPS coordinates inside `OIDMessage` events (Base64 ciphertext strings such as `"S1kPCXMLDHN7xB30..."`!).

---

# PART II — WoT-ID (`wot.id` — "own your self") EXHAUSTIVE ON-CHAIN ATTRIBUTION & PRIVACY AUDIT

## 5. Complete 42-Package Evolution & Sponsor Economics `[TIER 1 — PROVEN ON-CHAIN]`

**Plain-English Context:** **`wot.id`** (*"own your self"*, Beta 1.2.0) is an independent consumer self-sovereign identity, face-to-face Web of Trust vouching, post-quantum encrypted file vault, and encrypted messaging application built in Berlin by **Prof. Dr. Axel Noack** (`wotAX`, `github.com/theweboftrust/public`) — **strictly independent from the IOTA Foundation's official framework suite**.

### 5.1 Complete Two-Phase Package History (`42` Total Packages on IOTA Mainnet)
1. **Phase A — 18 Pre-v1 Development Prototypes (`2025-06-22` → `2025-12-27`, Deployer `0x45745c3d1ef637cb...`, currently untracked in `entities.yaml`):**
   - Reveals 6 months of public mainnet prototyping: `2025-06-22` (`0x43243e4a...`: `credentials, identity, trust`) → `2025-07-22` (`0x083bd2e1...`: added `health_lab_simple`!) → `2025-08-05` (`0x07543293...`: `wot_individual_profile`) → `2025-08-31` (`0x21cfd7f8...` & `0x0cc4f981...`: `wot_identity, wot_trust`) → `2025-10-03` (`0xb2454f43...`, `0xd0c17c5d...`, `0x114f0cd1...`: first `identity_registry`) → `2025-10-24` (`0x1e3245f4...`), `2025-11-28` (`0x79717bc0...`), `2025-12-12` (`0x7310315a...`), `2025-12-27` (`0x9075885a...`: first `mailbox`). Together these early prototypes hold `34` retired test `IdentityProfile` objects, `7` retired prototype `IdentityRegistry` objects, and `191` `HealthAtom` test records (`store_health_atom`, Dec 18–19, 2025, `1` builder wallet).
2. **Phase B — 24 Active/Production Lineage Packages (`2025-12-29` → Live `2026-12-29`):**
   - **Main Upgradeable Lineage (`v1` `0x7638a51d...` on `2025-12-29` → `v20` `0xa57cb705...` on `2026-12-13` → `v21` `0x1135b8f4...` on `2026-12-18 15:20:52 UTC`):** Deployer transitioned cleanly from `0x45745c3d1ef637cb...` (`v1–v11`) to offline cold-signing upgrade wallet `0x9ec2868547a129b4...` (`v12–v21`). **Verified `0` v22+ packages as of `2026-12-30` (`v21` is latest live).**
   - **Separate `offline_messages` Package:** `v1` (`0x7e0e6ec6...`, `2026-07-25`) → `v2` (`0x3286665f...`, `2026-11-01 12:11:10 UTC`, `1,662` sponsored TXs through `2026-12-29`).

### 5.2 Complete Historical & December 2026 Daily Growth Trajectory (`4,229` Successful TXs / `36.8041 IOTA` Net Gas)

- **Gas Sponsorship Economics (`32` total gas payers across history):**
  - **Active Gas Sponsor (`0xaed2e120e9de1dbf9d2b5a1547f2535cbe3a3393d71edb31b2c126faf100c99f`):** **`2,659` Move-call TXs** (`3,891` total sponsored TXs incl. auxiliary calls) across **`93` unique human/org wallets** (`2026-10-28` → live `2026-12-29`) for just **`27.7281 IOTA` net gas (`2.9420 IOTA` computation burned ≈ `$0.64` total!)**.
  - **Legacy Gas Sponsor (`0x45745c3d1ef637cb8c920e2bbc8b05ae2f8dbeb28fd6fb601aea92a31f35408f`):** **`905` WoT TXs** (`34` senders, `4.8139 IOTA` net gas, `2025-09-17` → `2026-10-27`). *(Note: `pipeline/fetch_snapshot.py:176` had a corrupted suffix `0x45745c3d9b4f8c08...` — must be fixed to `...1ef637cb...`!)*
  - **Self-Paid Early Testers (`Jun–Sep 2026`, `30` wallets):** **`665` TXs** (`4.2622 IOTA` net gas) during the brief window when the v1 gas station retired (`2026-08-31`) before v2 co-signed sponsorship launched (`2026-09-15` / `2026-10-28`).
- **Two Clear December 2026 Adoption Waves (`2,601` ok TXs / `89` unique senders / `77` new profiles created in Dec alone = `61.5%` of ALL-TIME TXs!):**
  - **Wave #1 (`Dec 13–15`, v20 Upgrade + Beta 1.2.0 Rollout):** `267` (`Dec 13`) → **`414`** (`Dec 14`, `16` users, `80` `AttestationMadeV3` events, `240` offline msgs, `26` vault TXs, `9` new profiles) → `252` (`Dec 15`, `17` users, `121` identity TXs).
  - **Wave #2 (`Dec 23`, All-Time Peak Single Day!):** **`440` TXs across `15` active users** (`369` offline messages, `55` identity ops, `14` trust TXs / `31` V3 attestations, **`9` new profiles created**) — aligning to the exact calendar date with **`@dlt_green`'s X announcement opening the first official partner group on `wot.id`** (`[TIER 2 — CORRELATED]`), followed by a second onboarding mini-wave on `Dec 27` (`8` new profiles)!

---

## 6. Exhaustive Decoding of ALL `wot.id` On-Chain State Modules `[TIER 1 — PROVEN ON-CHAIN]`

### 6.1 `IdentityRegistry` (`0x334a70ee...`) & All `140` Live Production `IdentityProfile` Objects

Walking **100% of all `295` dynamic fields** inside the live shared `IdentityRegistry` (`0x334a70ee16409b749bf221a9d0aafdd8c829db22474e2363a0bdd43e9b45ad92`) and all **`140` live main-lineage `IdentityProfile` objects** (`134` registered in `0x334a70ee...` + `6` unregistered early profiles):

| Registry / Profile Structure | Exact Live Count | Decoded Public Structure (`[TIER 1 — PROVEN ON-CHAIN]`) | Privacy Boundary (`[PRIVACY BOUNDARY]`) |
| :--- | :---: | :--- | :--- |
| **Registered DIDs (`0x1::string::String` keys)** | **`134`** | **`115` modern `did:wot:0x...`** + **`19` legacy `did:iota:mainnet:...`** mapping DID → `ProfileRegistration(profile_id, controller)`. | Contains zero human names, handles, or group names (verified: `0` human-readable `@handles` exist in `IdentityRegistry` — `wot.id` intentionally has *"no public profile, no search, no directory"* per spec doc `11_Onboarding_And_Adoption.md`!). |
| **Controller Address Reverse-Maps (`addr:<32B>`)** | **`113`** | Maps 32-byte IOTA signing address → registered DID. | Pseudonymous IOTA address only. |
| **Secondary Identifier Keys (`id:*`)** | **`47`** | **`41` `id:email:<hex_hash>`** + **`3` `id:wot_pilot_wallet:<hex_hash>`** + **`3` `id:wot_pilot_funded_email:<hex_hash>`** + `1` `floor_version` key (`113 + 47 + 1 = 161` `vector<u8>` keys; `161 + 134 = 295` exact!). | **`0 / 295` plaintext emails exist in live production `0x334a70ee...`!** Every secondary lookup is a keyed hash. *(Legacy audit: Plaintext `id:email:` byte keys appear ONLY in 3 retired Oct–Dec 2025 developer prototype registries `0x1e3245f4...`, `0x79717bc0...`, `0x9075885a...` with founder/dev test domains `wot.id`, `hochschule-stralsund.de`, `axelnoack.com`, and `privaterelay.appleid.com`.)* |
| **Live Production `IdentityProfile` Objects** | **`140`** | Monthly creation curve: `2025-12` (`2`) → `2026-01..03` (`5`) → `2026-05` (`11`) → `2026-06` (`11`) → `2026-07..08` (`7`) → `2026-09` (`16`) → `2026-10` (`10`) → `2026-11` (`1`) → **`2026-12` (`77`, `55.0%` of all profiles!)**. **Key Setup:** `108` `encryption:ed25519_pubkey`, `95` `HybridPublicKey` (`X25519 + ML-KEM-768`), `95` `EncryptedDEK`, `45` `RecoveryData` passkey/root backups. **Claims Stored:** `411` total `total_claims` (`68` profiles with `0` claims, `72` profiles with `1–25` claims; `466` `EncryptedIdentityClaim` DFs across all profiles). | **100% (`93 / 93` sampled across 30 profiles)** of modern profile claims are `EncryptedIdentityClaim` (`value_enc` ciphertext; privacy bands: `51` Band `3` [Private/Owner-Only], `42` Band `0` [Circle-Readable encrypted]). Only **plain-text field labels** are visible on-chain: `first_name` (`54`), `account_type` (`49`), `email` (`41`), `family_name` (`28`), `circle_policy` (`25`), `nickname` (`19`), `middle_name` (`16`), `gender` (`13`), `nationality` (`13`), `place_of_birth` (`12`), `city` (`10`), `country` (`10`), `postal_code` (`9`), `date_of_birth` (`8`), `street_address` (`7`), `current_residence` (`4`). Only `3` legacy Dec 2025 `claim:first_name` DFs predate mandatory encryption (retired at contract level). |

### 6.2 `wot_trust` Complete Web-of-Trust Graph Topology (`455` `AttestationV3` + `81` Legacy `Attestation`) `[TIER 1 — PROVEN ON-CHAIN]`

Decoding **100% of all `455` live `AttestationV3` objects** (plus `81` legacy v1/v2 `Attestation` objects & `3` unused `TrustProfile` shells) reveals a tightly interconnected real human + corporate Web of Trust:

- **Status Distribution (`455` V3 Vouches):**
  - **`242` Active (`status = 0`, `53.2%`)** — currently valid peer verifications.
  - **`211` Superseded / Revoked (`status = 3`, `46.4%`)** — replaced when peers re-vouched for updated claim versions (`83` `create_and_share_attestation_superseding_v3` TXs) or withdrawn (`258` total `AttestationStatusChanged` events).
  - **`2` Erased (`status = 4`, `0.4%`)** — permanently voided by the subject identity.
  - **Fixed Trust Level Confirmed (`455 / 455 = 100.0%`):** Every single `AttestationV3` carries `trust_level = 185000` (`+85` on the `-100..+100` wire scale), cryptographically confirming Axel Noack's binding R-D spec declaration (`07_Trust_Architecture_And_Management.md`) that vouches today are binary counts, not graded scores!
- **Graph Topology Metrics (`36` Unique Normalized Identities — `100%` Active Core):**
  - **Directed Vouch Pairs:** **`91`** all-time (`90` active) across **`36`** unique identities (`31` unique attesters, `36` unique subjects).
  - **Extraordinary Reciprocity (`84.4%` Mutual!):** **`39` reciprocal pairs** (`38` active — i.e., `76 / 90` active directed edges are two-way face-to-face + remote reciprocal vouches!), plus **`1` self-vouch** (early test).
  - **Connected Component Sizes:** **`[29, 3, 2, 2]`** — **`80.6%` (`29 / 36`) of all vouched users form ONE single giant Web-of-Trust component** centered around early builder/community hubs, plus one isolated 3-person triad and two isolated pairs!
- **BREAKTHROUGH — Corporate / Organization Claims Explicitly Verified On-Chain (`Top 15 Attestation Types`):**
  - **Human / Individual Claims:** `account_type` (`146`), `first_name` (`111`), **`human_being` (`49` — Proof-of-Humanity face-to-face checks!)**, `family_name` (`22`), `middle_name` (`13`), `nickname` (`13`), `street_address` (`8`), `nationality` (`8`), `gender` (`7`), `postal_code` (`7`), `country` (`6`).
  - **Corporate / Legal Entity Claims (`34` V3 Vouches!):** **`legal_name` (`13`), `business_purpose` (`8`), `formation_date` (`7`), `legal_form` (`6`)** — cryptographically proving that **organizations (such as partner group pioneers like `@dlt_green` or `wotAX`) have registered corporate identity profiles and received peer attestations on IOTA Mainnet** (`[TIER 1 — PROVEN ON-CHAIN]` for corporate claim presence; `[PRIVACY BOUNDARY]` for exact legal entity names, which remain ciphertext!).
- **Top 8 Multi-Module Activity & Trust Hubs (`[TIER 1 — PROVEN ON-CHAIN]`):**

| Rank | Pseudonymous Controller Address | Out-Degree (Peers Vouched) | In-Degree (Vouched By) | Total V3 Vouches Given | Offline Msgs Sent / Claimed | Live `FileVault` Files | `RecoveryConfigV2` | Forensic Behavioral Role |
| :-: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **1** | `0x8081aa0218f7...` | **`14`** | **`12`** | `76` | **`280` / `64`** | **`26`** | `0` | **#1 Network Super-Hub** (top connectivity, top messenger, top vault user; active since Sep 3) |
| **2** | `0x07fc53a798ef...` | **`8`** | `6` | `50` | `50` / `68` | `1` | `1` | **Core Builder / Pioneer Hub** (active since Jun 17; tested recovery & status transitions) |
| **3** | `0x2f119071c331...` | **`6`** | **`6`** | **`78`** | `194` / `90` | `0` | `0` | **#1 Vouch Volume Issuer** & #3 active Talk participant |
| **4** | `0xdf45e11ebfb3...` | **`6`** | **`6`** | `49` | **`224` / `143`** | `1` | `0` | **#1 Offline Message Receiver** (`143` claimed) & #2 sender |
| **5** | `0x82f78642bcfc...` | `5` | `4` | `23` | `60` / `36` | **`17`** | **`3`** | **Core Storage & Recovery Tester** (active since Jun 21; 3 recovery configs, 17 files) |
| **6** | `0x1fe32b80de51...` | `5` | `4` | `13` | `31` / `64` | `0` | `0` | Active core cluster member |
| **7** | `0xa6263d875b49...` | `5` | `5` | `9` | `32` / `33` | `0` | `0` | Symmetric `5/5` mutual cluster peer |
| **8** | `0x5a1cfe42f772...` | `4` | `3` | `17` | `32` / `33` | **`13`** | `0` | Active vault & trust cluster peer (`13` files) |

*(Note: Individual human/organization names behind these addresses cannot be proven on-chain because all profile values are client-side encrypted — strictly `[PRIVACY BOUNDARY]`!)*

### 6.3 `file_vault` Encrypted File Catalogue (`21` Vaults · `71` Live Files · `221.88 MB`) `[TIER 1 — PROVEN ON-CHAIN]`

Walking **100% of direct dynamic fields** across all **`21` live `FileVault` objects** (plus `20` live `ShareOffer`s):
- **Live On-Chain Catalogue Scale:** **`71` live `OwnedFile`s** (`87` `store_file` TXs − `19` `FileRemoved` events ≈ `68–71` net across upgrades), **`46` live `SharedFile`s** (`72` `create_share_offer` TXs, `30`+ `ShareAccepted`, `2` `ShareRejected`, `3` `ShareRevoked`, `1` `ShareUnrevoked`, `2` live `RevocationRow`s).
- **Real Payload Volume (Stored Off-Chain as Ciphertext in EU OVHcloud, Catalogued On-Chain):** **`232,653,377` bytes = `221.88 MB`**, median file **`457 KB`**, largest single encrypted file **`25.52 MB`**!
- **Readable Category Distribution (Explicitly Acknowledged as Remaining Metadata Gap in Spec Doc `09` §7):** `identity` (**`44`**, `62.0%`), `other` (`9`), `technical` (`7`), `personal` (`6`), `creative` (`4`), `legal` (`1`).
- **Cryptographic Privacy-Sealing Audit (`Sep 2026` Upgrade Verified Live!):**
  - **`65 / 71` (`91.5%`)** live `OwnedFile` entries carry **sealed encrypted names and sealed MIME types** (unreadable ciphertext tokens).
  - **`6 / 71` (`8.5%`)** earliest pre-sealing entries (`May–Aug 2026`) retain plaintext MIME types (`3` `image/jpeg`, `2` `application/pdf`, `1` `application/zip`) — verifying Axel Noack's published specification (`09_Data_Storage_And_Asset_Management.md` §4.7: *"Entries written before the sealing keep their names in the clear"*) down to the exact count!
- **Monthly File Uploads:** `2026-05` (`1`) → `2026-07` (`6`) → `2026-08` (`1`) → **`2026-09` (`32`)** → `2026-10` (`8`) → `2026-11` (`3`) → **`2026-12` (`20`)**.

### 6.4 `offline_messages` Encrypted Async Talk Dropboxes (`88` Dropboxes · `1,021` Messages) `[TIER 1 — PROVEN ON-CHAIN]`

- **Exact 100.0% Object Reconciliation:** Across **`88` live `Dropbox` objects**, there are **`1,021` live `Message` objects** on-chain (`1,021` `MessageDeposited` events across `24` unique senders → `30` unique recipient dropboxes forming **`106` distinct conversation pairs**):
  - **`769` Claimed (`75.3%`):** `769` `MessageClaimed` events == **`769` `Message` objects owned by `AddressOwner`** (transferred to recipient upon claim).
  - **`252` Waiting Unclaimed (`24.7%`):** Sum of `Dropbox.message_count` across all `88` dropboxes == **`252`** == **`252` `Message` objects owned by `ObjectOwner`**!
- **Message Size & Human Claim Latency (`n = 769` Matched Deposit→Claim Pairs):**
  - Encrypted payload size: median **`2,058` bytes**, max **`14,595` bytes** (`X25519 + ML-KEM-768 + ChaCha20-Poly1305` sealed envelope; message body strictly `[PRIVACY BOUNDARY]`).
  - **Claim Latency:** min **`4.8 seconds`**, **median (`P50`) `4.36 hours` (`261.7 min`)**, **`P90` `67.5 hours` (`2.81 days`)**, max **`481.9 hours` (`20.1 days`)** — an unmistakable signature of asynchronous human-to-human messaging when recipients return online!

### 6.5 Social Recovery (`wot_recovery`) & Newly Shipped v21 Modules (`wot_account`, `wot_time_release`, `wot_relationship`) `[TIER 1 — PROVEN ON-CHAIN]`

| Module | Live On-Chain Objects & Events | Forensic Status & Watchlist Signal |
| :--- | :--- | :--- |
| **`wot_recovery` (V2 Guardian Recovery)** | **`7` `RecoveryConfigV2`** (`data_threshold: 2`, `12h` guardian activation delay), **`8` `RecoveryProposalV2`** (`12` `RecoveryApprovedV2`, `6` `RecoveryThresholdReachedV2`, `7` `RecoveryProposalCancelledV2`), **`2` `RecoveryInvitationV2`** (`4` `RecoveryInvitationAcceptedV2`) | **Live & Actively Drilled** (`Dec 6–11` end-to-end social recovery drills across guardian wallets like `0x8a5062b4...` & `0x07fc53a7...`). |
| **`wot_account` (WebAuthn Passkeys — v18, Dec 6)** | `0` live `WotAccount` objects; **`45` live `RecoveryData`** passkey-locked encrypted root backups (`52` `create_recovery_data` calls) | Per spec doc `05`: passkey currently locks the local root seed (backed up encrypted in `RecoveryData`), while Move-level `WotAccount::authenticate` awaits passkey-native L1 activation. |
| **`wot_time_release` (Dead-Man's Switch / Inheritance — v21, Dec 18)** | **`0` live `TimeRelease` / `TimeReleaseInvitation` objects yet** (`7` funcs live in bytecode: `create_time_release_invitation`, `accept_time_release_invitation`, `mark_time_release_active`, `sign_time_release`, etc.) | **Brand-new Dec 18 capability** — ready for `0-SU` GraphQL wakeup watch! |
| **`wot_relationship` (On-Chain Groups / Orgs — v21, Dec 18)** | **`0` live `Relationship` objects yet** (`11` funcs live in bytecode: `create_relationship`, `add_member`, `grant_rights`, `revoke_rights`, `transfer_relationship`, etc.) | **Brand-new Dec 18 capability** — note that `@dlt_green`'s Dec 23 partner group currently runs via Talk group messaging (`offline_messages` surge) rather than `wot_relationship` Move objects yet! Watching `RelationshipCreated` will catch the exact moment on-chain group governance activates! |
| **`mailbox` (Retired Gen-1 Messaging)** | `8` frozen `Mailbox` objects, `3` `Message` objects (retired Jul 25, 2026) | Permanently retired; superseded by `offline_messages`. |

---

## 7. Actionable Phase-7B Engineering & UI Spec for `@architect`

### 7.1 Mandatory Registry & Pipeline Data-Hygiene Patches (`registry/entities.yaml` & `pipeline/fetch_snapshot.py`)
1. **Exclude Dec 24 AA Sponsor Drain from ObjectID Enterprise Metrics:** In `pipeline/sentio_queries.sql` / `fetch_snapshot.py`, filter `sender != '0x43169fdd437542e9c914f76733edfd481eb3148acb0fafcfc33f23a1564c8d18'` on ObjectID's `0x9dec0aa6...` shared-rail rule so the **`106` Dec 24 exploit TXs (`9.9696 IOTA`)** are NEVER miscounted as organic Real-World 30D transactions! Optionally annotate the Dec 24 incident transparently inside ObjectID's dossier as an audited security event patched in 2.5 hours (`0x8ecb860d...`).
2. **Add ObjectID's 2 Newly Discovered Packages (`29 → 31`):** Append `0x968c35576f54ee72c4987413a370eda4e686d38e1cf05428aeab66778be638d8` (`oid_twin_v3`, Sep 17) and `0x8ecb860d1f1a241535b803c577cf5c7eade48953762199cfa533d7fa914bed2a` (`sponsor_v2_call_policy`, Dec 24) to `objectid` in `registry/entities.yaml`.
3. **Fix 2 Corrupted Sponsor Address Suffixes in `pipeline/fetch_snapshot.py`:**
   - Line `176` (`wot.id Legacy Gas Sponsor`): change `0x45745c3d9b4f8c08...` → **`0x45745c3d1ef637cb8c920e2bbc8b05ae2f8dbeb28fd6fb601aea92a31f35408f`**.
   - Line `178` (`ObjectID v2 AA Sponsor`): change `0x9dec0aa69cd6d0a6...` → **`0x9dec0aa69cd66bd3194572c112ce93efc0fa0f8d38a782958025922ceae2f904`**.

### 7.2 Zero-SU Live Collector Extensions (`pipeline/collectors/realworld_live.py`)
- **New `_collect_objectid_live()` (`0 SU`):** GraphQL-walk `0x430720f0...::oid_document::OIDDocument` (live `DLT.GREEN` report count `12`, regions, latest timestamp), `0x777dea85...::oid_object::OIDObject` + `0xc6b77b8a...::oid_object::OIDObject` (live `Lizard Medical Pedana Postura`, `ITWAY ICOY`, `NXC`), `GS1Registry` `0xc394c078...` (live `0` wakeup watch), and `Sponsor` `0x9dec0aa6...` + `0x7bf476fa...` balances (`4.51 IOTA` / `5.66 IOTA`).
- **Upgraded `_collect_wot_id()` (`0 SU`):** In addition to `IdentityRegistry.total_profiles` (`134`) and sponsor balance, GraphQL-count `AttestationV3` (`455`, active vs. superseded, corporate vs. human claim labels), `FileVault` (`21` vaults / `71` live files / `221.88 MB`), `Dropbox` (`88` / `252` waiting), `RecoveryConfigV2` (`7`), AND **v21 wakeup counters** for `wot_time_release::TimeRelease` (`0`) & `wot_relationship::Relationship` (`0`)!

### 7.3 Swiss Gallery 2.0 Interactive Dossier Blueprints (for `protocol_directory.js` & `#realworld`)
- **ObjectID Inline Dossier:**
  - **Tiered Partner Ledger:** Cleanly separate **Tier-1 On-Chain Verified Commercial Partners** (`DLT.GREEN GmbH`: `12` live Dec staking reports across DE/AT/CH/ES · `ITWAY/ICOY`: `NBT-FL-001` forklift · `Lizard Medical IT`: `2` `Pedana Postura AllinIA` medical twins · `NXC Technology`: `1,279` MQTT IoT telemetry datasets + `19` showcase twins) from **Testnet/Cap-Only Partners** (`Opentia/Attestia.io`) and **Excluded Non-Organic Traffic** (`106` Dec 24 AA sponsor drain TXs + `16` self-service test DIDs).
  - **Curved Ink Annotation Callout:** Pointing to Dec 2026: *"12 live DLT.GREEN tax reports (DE/AT/CH/ES) + 2.5h Move AA security patch on Dec 24 (`0x8ecb860d`)."*
- **`wot.id` Inline Dossier:**
  - **4-Pillar Consumer SSI Telemetry Strip:** `134` Registered Profiles (`0` plaintext emails in prod registry) · `455` Web-of-Trust Vouches (`29`-user core cluster, `84.4%` mutual, `34` corporate-entity vouches!) · `71` Encrypted Files (`221.88 MB`, `91.5%` sealed) · `1,021` Offline Messages (`75.3%` claimed, `4.36h` median latency).
  - **Privacy Guardrail Banner:** Explicitly explains what is public graph structure (`labels`, `who vouched for whom`, `file sizes/categories`) vs. what stays mathematically unreadable (`X25519 + ML-KEM-768` encrypted profile values, messages, and file bytes).

---

## 8. Reproducible Verification Queries (`0 SU` RPC/GraphQL + Low-SU Sentio SQL)

```graphql
# 0-SU Live ObjectID Active Documents (DLT.GREEN) & WoT-ID Trust Graph Counts
query {
  oidDocs: objects(first: 50, filter: { type: "0x430720f08d7b26143a4099d64b48b3f9755ab0050728ece301b715eb0b1aa3c8::oid_document::OIDDocument" }) {
    nodes { address asMoveObject { contents { json } } }
  }
  wotV3: objects(first: 50, filter: { type: "0xb86ece1410cb36d220a589eaa0b2811f8f96bcea8471a66bee4c7aee270a02f5::wot_trust::AttestationV3" }) {
    nodes { address asMoveObject { contents { json } } }
  }
  wotTimeReleaseWakeup: objects(first: 5, filter: { type: "0x1135b8f47d9fd622ad5905365cfbcf3eb17408b0b43f32feabdc1b9b27cdef5d::wot_time_release::TimeRelease" }) {
    nodes { address }
  }
  wotRelationshipWakeup: objects(first: 5, filter: { type: "0x1135b8f47d9fd622ad5905365cfbcf3eb17408b0b43f32feabdc1b9b27cdef5d::wot_relationship::Relationship" }) {
    nodes { address }
  }
}
```

```sql
-- Clean ObjectID Shared-Rail Sponsor Audit (Excluding Dec 24 AA Drain 0x43169fdd...)
SELECT
  gas_owner,
  if(sender = '0x43169fdd437542e9c914f76733edfd481eb3148acb0fafcfc33f23a1564c8d18', 'dec24_aa_drain_exclude', 'legit_objectid_identity') AS traffic_class,
  count() AS txs,
  uniqExact(sender) AS unique_senders,
  round(sum((toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9), 6) AS net_gas_iota
FROM iota.transactions
WHERE is_system_tx = 0
  AND gas_owner IN (
    '0x9dec0aa69cd66bd3194572c112ce93efc0fa0f8d38a782958025922ceae2f904',
    '0x7bf476fae029732ba7d222a0fba228b876ced601d588ed23762a8cc10247c0f7',
    '0x37cd0672d0e1912316c467923feac5440ac088862a57eaf9a767a0172daaf8a8'
  )
  AND hasAny(move_calls.package, [
    '0x84cf5d12de2f9731a89bb519bc0c982a941b319a33abefdd5ed2054ad931de08',
    '0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767'
  ])
GROUP BY gas_owner, traffic_class
ORDER BY txs DESC;
```
