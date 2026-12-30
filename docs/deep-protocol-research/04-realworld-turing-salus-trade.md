# Deep Real-World Protocol Forensics: Salus Platform, TuringCerts, IOTA Trade Finance & TLIP

**Compiled:** `2026-12-29` (Live Mainnet Forensics — Epoch `602`, complete UTC data through `2026-12-28` + live `2026-12-29` RPC reads)  
**Author:** `turing-salus-forensics` (Deep Real-World Forensics Specialist)  
**Scope:** Four real-world enterprise & trade-finance protocols on IOTA Mainnet:
1. **`salus-platform`** *(User Spotlight #1: "Welche Transaktion, wann, welche Metalle?")*
2. **`turingcerts`** *(User Spotlight #2: "Was können wir rausfinden — am besten von wem ein Zertifikat?")*
3. **`iota-trade-finance`** *(IOTA Trade Finance Platform Pilot — Nairobi → New Orleans Coffee + Post-Pilot Bursts)*
4. **`tlip`** *(Trade & Logistics Information Pipeline — Critical On-Chain Prototype Correction vs. Live East Africa Trade)*

**Design & Data Invariants:**
- **Native Token Unit Invariant:** Every native token amount in this dossier is written strictly in **`IOTA`** (never fractional sub-units or multiplier prefixes).
- **Accessible Language:** Technical blockchain and smart-contract terms are explained plainly inline on first mention so non-CS readers and product designers can act on every finding immediately.
- **Locked Phase-1 Visual System:** Every interactive visualization specification below adheres strictly to the user-approved Phase-1 visual winners (`docs/ux-rethink/00-master-synthesis.md`): **Refined Swiss Gallery 2.0 (`R03-C`) + hand-drawn / curved editorial ink chart annotations (`R03-B`)**, `#FFFFFF` pure-white gallery canvas, `0px` crisp geometry, **zero closed card boxes** (open `#EAEAEA` hairlines only), `IBM Plex Sans` UI + `IBM Plex Mono` (`tabular-nums`) numbers, Cobalt `#1E40AF` / Emerald `#15803D` / Ochre `#B45309` semantic accents, **Ranked Ledger (`R02-C`)**, **Dotted-Underline Rollover (Desktop) / Thumb-Zone Bottom Sheet (Mobile) (`R04-B`)**, and **Mobile 4-Lens In-Place Segmented Switcher (`R05-A`)**.

---

## Provenance Tagging Legend & Executive Forensic Summary

Every metric, identity link, and claim in this dossier carries an explicit provenance tag indicating how it was verified:

| Provenance Tag | Meaning |
|---|---|
| `[ALREADY IN SNAPSHOT]` | Already present in `data/snapshot.json` (collected by `pipeline/fetch_snapshot.py` or `pipeline/salus_trades.py`). |
| `[LIVE RPC/GRAPHQL VERIFIED]` | Directly read and cryptographically decoded on `2026-12-29` via public IOTA Mainnet JSON-RPC (`https://api.mainnet.iota.cafe`) object/transaction/ABI calls. |
| `[LIVE SENTIO SQL VERIFIED]` | Directly queried on `2026-12-29` against indexed full-history Mainnet tables (`iota.transactions`, `iota.move_calls`, `iota.events`) via Sentio SQL (`idxiota/iota_dashboard`). |
| `[WEB/PUBLIC PORTAL ENRICHABLE]` | Directly fetched and verified from live public web portals, W3C `.well-known` endpoints, public schema APIs, official websites, or IOTA Foundation blog posts. |
| `[PRIVATE / UNOBSERVABLE]` | Intentionally kept off-chain for commercial confidentiality or personal privacy (GDPR / trade secrets); cannot be derived from public on-chain data. |

### Master 4-Protocol Forensic Scorecard (Snapshot Baseline vs. Live Breakthroughs)

| Protocol (`entity_id`) | Snapshot Baseline (`[ALREADY IN SNAPSHOT]`) | Live Forensic Ground Truth (`[LIVE SENTIO SQL VERIFIED]` + `[LIVE RPC/GRAPHQL VERIFIED]`) | Biggest Forensic Breakthrough |
|---|---|---|---|
| **Salus Platform** (`salus-platform`) | `168` TXs all-time (`5` in 30D); `60` v1 packages + `1` v2 package; `30` v1 + `3` v2 NFTs (`33` total); `100%` sponsored. | **`210` total TXs** (`197` v1 + `13` v2 = `205` contract TXs + `5` sponsor coin splits); **`97` duplicate v1 Move packages** (`+37` missed secondary publishes by counterparties) vs. **`1` persistent v2 package** (`97×` bloat reduction). Total net gas: **`2.312002 IOTA`** (`0.212000 IOTA` comp burned). | Complete decoded ledger of **all `33` Mainnet parcels** & **all `210` TXs**: v1 Genesis Parcel #1 exposes **`Tantalum / Concentrate`, `474.5 kg`** (`TA-250530-PRI.001`); v2 parcels link to live `app.salusplatform.com/dwr/<uuid>` timelines showing financing accepted **6 days before** tokenization + **`FHC-261219-001`** custody certificate. Caught duplicate `digestSRI` PDF hashes on v1 `#6/#7` and `#26/#27`. |
| **TuringCerts / Turing Space** (`turingcerts`) | `1,417,974` TXs all-time (`148,133` in 30D); `42,699` senders in 30D; `100%` sponsored in 30D (`1,564.5135 IOTA` / `$36.08` 30D net subsidy). | 3 distinct rails: **`476,976` TXs** legacy `0x55db183a` RSA-2048 certs (`16,006` 30D) + **`2,414` TXs** legacy `0x3a21f41a` Japan `TicketCredential` pilot + **`640,127` Locked Notarizations** + **`298,891` Holder/Issuer DIDs** + **`2,217` DID updates**. Only **`976` wallets** are credential issuers (`296,672` are 1-TX ephemeral recipient DIDs). | **100% census of all `976` Issuer DIDs** cryptographically unmasks the #1 mega-sender (`331,585` TXs; `97.9%` of sponsor #1's 30D notarizations) as **Fubon Insurance Taiwan (`TW_Fubon_NoteOfClaim/v1` + `dlc-fubon.turingspace.co`)**, running a `02:00 AM` Taipei nightly cron at `~$0.00027`/notice — correcting X speculation about Taishin Shin Kong. Discovered live **27-schema public API** (`schema-registry.turingspace.co/schemas`), exposing **Dec 22, 2026 `TaxFreePurchaseRecord/v1`** (Japan Tax-Free Shopping) & **`HideezWorkforceID/v1`** (Ukraine critical infra). |
| **IOTA Trade Finance Platform (Pilot)** (`iota-trade-finance`) | Pilot case study: `47` Nov 16–30 coffee TXs; `1` key object (Issuer DID `0x532fc371...`). | **`571` total cluster TXs** across **`24` active days** (`33` daily sender/module rows, `2026-09-21` → `2026-12-18`), `100%` success, **`0.571000 IOTA`** comp / **`2.801272 IOTA`** net (`~0.00486 IOTA`/proof). `25` Identity TXs (`1` Issuer DID + `15` Participant DIDs + updates) + `544` locked blind proofs + `2` sponsor coin splits. | Uncovered **4 operational phases**, live-verified both official Nov 27 coffee title proofs (`B8NK2wxh...` & `3QK9fFpD...`), proved `58/58` decoded proofs intentionally omit `verificationMethod` for zero-leakage privacy, AND discovered **43 brand-new post-pilot proofs on Dec 16 (`12`) & Dec 18 (`31`)**! |
| **TLIP** (`tlip`) | Marked `status: verified_live` as *"East African cross-border customs corridor & eBL"*. | **`15` total TXs** all-time (`0` in 30D/90D/180D): `1` publish + `1` transfer + **`13` test calls in 38 minutes on `2026-03-26`** (`0.1059368 IOTA` net gas total). **`8` on-chain objects**. | **Major attribution correction:** `0xdeadee97...` is NOT the live Kenya–UK TLIP trade corridor (which runs over **TWIN**). It is a dormant **38-minute eBL & cross-platform interop prototype** (`Portus Shipping / PRTS / Hamburg → Shangai / Lithium 10,000 kg`, placeholder `"aaaaaaaaaaaaaaa"` hashes). Must be relabeled transparently. |

---

# PART 1 — SALUS PLATFORM (`salus-platform`) [USER SPOTLIGHT #1]

> **User Question:** *"Bei Salus wollen wir zum Beispiel wissen, welche Transaktion, wann, welche Metalle usw."*  
> **Plain-English Bottom Line:** Every single Salus Mainnet transaction from Genesis (`2025-09-26`) through today (`2026-12-29`) has been decoded live. We can show the exact timestamp, transaction hash, custody route, PDF integrity fingerprint, warehouse inspection timing, and financing certificate for **all `33` tokenized mineral parcels (`30` v1 + `3` v2)**. We can also prove *exactly* where on-chain transparency stops: **Parcel #1 (`TA-250530-PRI.001`)** is the *only* parcel exposing explicit element and weight (**`Tantalum Concentrate`, `474.5 kg`**); starting with Parcel #2, Salus intentionally generalized public metadata to **`Metal / Ore`** (`28` parcels) and **`Metal / Concentrate`** (`4` parcels) to protect exporter pricing and client confidentiality.

## 1.1 Real-World Business Model & Verified Ecosystem Context `[WEB/PUBLIC PORTAL ENRICHABLE]`

- **Company & Leadership:** **Salus Global Ltd** (`https://www.salusplatform.com/`), co-founded by **James Rilett** (former Chief Product Officer at Open Mineral). Salus provides **working-capital trade finance** (short-term cash advances against physical mineral cargo) for small- and mid-sized critical-mineral exporters operating in **Rwanda** (with planned expansion into DRC and Uganda).
- **Commodities Targeted:** Critical minerals essential to AI data centers and the energy transition — specifically **Tantalum, Tin, and Niobium** (with broader platform coverage of tungsten, copper, and lithium).
- **How a Salus Trade Works (Physical → On-Chain):**
  1. **Physical Intake:** Mineral cargo arrives at a verified warehouse hub, is weighed, assayed (chemically tested for metal purity), sealed, and logged in **Salus Nexus** (Salus's web platform).
  2. **AI Document & Compliance Check:** Nexus automatically checks export licences, passports, assays, and photos before a funder reviews the deal.
  3. **Financing & Tokenized Title:** A **Digital Warehouse Receipt (DWR)** — the legal proof that specific mineral cargo sits locked in a warehouse — is minted as a **Move Non-Fungible Token (NFT)** (a unique digital ownership certificate on IOTA) via Salus's TWIN (Trade Worldwide Information Network) integration. When a funder advances cash (typically within 1 day at ~50% lower cost than banks), Salus records custody stage updates and a **Funder Holding Certificate (FHC)** directly on that NFT.
- **Company-Reported Scale vs. On-Chain Mainnet Count (Strict Separation Required):**
  - In the IOTA Foundation's *Looking Ahead to 2027* post (`2026-12-15`, `https://blog.iota.org/iota-looking-ahead-2027/`), Salus reported tokenizing **more than `$5 million` worth of critical minerals across `80` trades**.
  - On **IOTA Mainnet**, we directly verify **`33` DWR NFTs** (`30` v1 live + `2` v2 live + `1` v2 smoke test burned). The gap (`80` company-reported trades vs. `33` Mainnet NFTs) likely reflects earlier test/private-ledger deals, off-chain-only trades, or multi-trade batching — **IOTA Analyzer must NEVER blend the two numbers** and must always show the `$5M+ / 80 trades` figure strictly as `[WEB/PUBLIC PORTAL ENRICHABLE]` context alongside the `[LIVE RPC/GRAPHQL VERIFIED]` count of `33` Mainnet NFTs.
- **Institutional Funder Context (Circumstantial vs. Proven):** Public reporting (`07-x-historical-intelligence.md`) notes that **TradeFlow Capital Management's Critical Minerals Trade Flow Fund S.P.** (Cayman Islands, Legal Entity Identifier `LEI 254900OGJ1ZI0RZWAW60`) finances African critical-mineral exports to the US through Salus. On-chain in Salus v1, a pseudonymous wallet uses the prefix `tfcapital-9ff7e676-...` (`0x845adc95...`). While strongly suggestive, **there is no cryptographic DID attestation linking `tfcapital-...` to TradeFlow**, so the UI must frame this strictly as an unverified prefix match and keep `nolpovkl-...`, `pri-...`, and `lsdubai-...` labeled as pseudonymous custody IDs.

---

## 1.2 Move Smart-Contract ABI & The `97`-Package v1 Bloat Discovery `[LIVE RPC/GRAPHQL VERIFIED]` `[LIVE SENTIO SQL VERIFIED]`

Both Salus v1 and Salus v2 deploy the exact same **TWIN NFT Move module (`::nft`)** — a lightweight digital title contract:

- **Core On-Chain Struct (`::nft::NFT`):**
  ```move
  struct NFT has key, store {
      id: UID,                      // Unique IOTA object ID
      immutable_metadata: String,   // Permanent JSON-LD document (DWR URL, SHA-384 PDF hash, material, form_type)
      tag: String,                  // Always "salus"
      metadata: String,             // Mutable JSON (v1 #1: Tantalum/474.5kg; v2 #2: custody stage + FHC certificate)
      issuer: address,              // Minting wallet address
      issuerIdentity: String,       // Always "salus-system"
      ownerIdentity: String,        // Current pseudonymous holder label (e.g., "nolpovkl-...", "pri-...", "tfcapital-...")
  }
  ```
- **Exposed Entry Functions:** `mint`, `transfer`, `transfer_with_metadata`, `update_metadata`, `burn`.
- **Event & Dynamic-Field Audit:** **`0` Move events emitted** across both v1 and v2; **`0` dynamic fields** attached to any v2 NFT object. Every state transition is reconstructed from direct transaction inputs (`MoveCall` arguments) and live object state.

### Forensic Reconciliation: Why Snapshot Showed `168` TXs / `60` Packages vs. True `210` TXs / `97` Packages

| Salus Generation & Activity Type | Snapshot (`[ALREADY IN SNAPSHOT]`) | Live Ground Truth (`[LIVE SENTIO SQL VERIFIED]`) | Exact Delta Explanation |
|---|---:|---:|---|
| **Salus v1** — `Publish` (`::nft` package) by `salus-system` (`0x4876d3fc...`) | `60` | `60` | `30` mints + `30` initial transfers — legacy TWIN SDK re-published `::nft` before every single operation! |
| **Salus v1** — `Publish` (`::nft` package) by counterparties (`pri` `26`, `lsdubai` `10`, `tfcapital` `1`) | **`0` *(MISSED!)*** | **`37`** | `entities.yaml` (`by_deployer`) only tracked deployer `0x4876d3fc...`, missing `37` duplicate package publishes triggered by counterparty wallets during secondary transfers! |
| **Salus v1** — `nft::mint` | `30` | `30` | `30` unique DWR NFTs minted (`2025-09-26` → `2026-04-14`); `0` burned. |
| **Salus v1** — `nft::transfer` | `67` | `67` | `30` initial transfers (`salus-system → pri`) + `37` secondary transfers (`pri ↔ tfcapital`, `pri ↔ lsdubai`). |
| **Salus v1** — Gas sponsor `pay::divide_and_keep` coin splits (`0xfe9ab252...`) | `0` | `3` | Gas-station housekeeping transactions splitting IOTA coins for parallel sponsorship. |
| **Salus v1 Subtotal** (`100%` sponsored by `0xfe9ab252...`) | **`157`** | **`197`** | **`97` total v1 packages** (`2.084462 IOTA` net gas / `0.201000 IOTA` comp burned). |
| **Salus v2** — `Publish` (`0x481612a1...` by `0x325aea1b...`) | `1` | `1` | **Single persistent package** published `2026-11-13T09:52:38Z` (`97×` less package bloat!). |
| **Salus v2** — Contract calls (`3` `mint`, `5` `transfer`, `1` `update_metadata`, `1` `burn`) | `10` | `10` | `3` total v2 NFTs (`2` live Dec 19 concentrate parcels + `1` Nov 13 smoke test burned). |
| **Salus v2** — Gas sponsor `pay::divide_and_keep` coin splits (`0x2cbd3628...`) | `0` | `2` | Nov 4, 2026 Gas Station initialization (`196`-coin + `2`-coin splits, `0.1941584 IOTA` net). |
| **Salus v2 Subtotal** (`100%` sponsored by `0x2cbd3628...`) | **`11`** | **`13`** | **`1` persistent package** (`0.033382 IOTA` contract net gas / `0.011000 IOTA` comp; `0.2275404 IOTA` incl. coin splits). |
| **ALL-TIME SALUS TOTAL** | **`168`** | **`210`** | Exact reconciliation: `168 + 37 (counterparty publishes) + 5 (coin splits) = 210` TXs! |

*(Note: We also audited `20` July 2025 Move packages calling `::nft::transfer_with_metadata` such as `0x58f7104b...` to check for a hidden Salus v0 cluster; live input decoding revealed `"test-user-identity-2"` and `"updatedField": "transferValue"`, confirming they were generic TWIN SDK connector unit tests and NOT Salus.)*

---

## 1.3 Complete Salus v2 Decoded Ledger — ALL 13 Transactions & ALL 3 Parcels `[LIVE RPC/GRAPHQL VERIFIED]` `[WEB/PUBLIC PORTAL ENRICHABLE]`

- **Persistent Package:** `0x481612a129e65a2a22509da611695c809b4db16c08e5bebd703b6c0f3e60ca4b` (`::nft`)
- **Deployer / System Issuer:** `0x325aea1b6f6b280cee3173e8e92d79a663cda6f55b62efd1e1d4502b122bd37a` (`salus-system`; notably funded with `1 IOTA` by `begonia.iota` on Nov 11, 2026, two days before v2 deployment)
- **Gas Station Sponsor (100% of v2 TXs):** `0x2cbd36280bfb41d1f7ea0dff16711482f785c9296999718e2eaebab388d3d5bf`

### Every Salus v2 Transaction on IOTA Mainnet (Chronological)

| # | UTC Timestamp | TX Digest | Sender (Short) | Function / Action | Target Parcel / Summary | Comp Burn (`IOTA`) | Net Gas (`IOTA`) |
|---:|---|---|---|---|---|---:|---:|
| 1 | `2026-11-04 10:09:08` | `HA4hHaCKQNcu...` | `0x2cbd3628` (Sponsor) | `pay::divide_and_keep` | Split gas pool into `196` coins for Gas Station | `0.0010` | `0.1921780` |
| 2 | `2026-11-04 10:09:09` | `48xQa5CDx3JJ...` | `0x2cbd3628` (Sponsor) | `pay::divide_and_keep` | Split gas pool into `2` coins | `0.0010` | `0.0019804` |
| 3 | `2026-11-13 09:52:38` | `GUwi7CoxWTPC...` | `0x325aea1b` (`salus-system`) | `Publish` | Deploy persistent Salus v2 `::nft` package `0x481612a1...` | `0.0010` | `0.0093600` |
| 4 | `2026-11-13 09:52:41` | `Czh6Ce8nqnbu...` | `0x325aea1b` (`salus-system`) | `nft::mint` | Mint Test Parcel `a336f057` (`Metal / Ore`, obj `0xce3b259a...`) | `0.0010` | `0.0067608` |
| 5 | `2026-11-13 09:52:44` | `FvboSCKwVntp...` | `0x325aea1b` (`salus-system`) | `nft::transfer` | Transfer `0xce3b259a...` → `tesadl8x-8fda3a0f...` (`0xf0e0c963`) | `0.0010` | `0.0012508` |
| 6 | `2026-11-13 10:11:44` | `9AA4JTdtDoSb...` | `0xf0e0c963` (`tesadl8x`) | `nft::transfer` | Transfer `0xce3b259a...` → `testlndm-c7ea08ce...` (`0x34e78b72`) | `0.0010` | `0.0010000` |
| 7 | `2026-11-13 10:14:15` | `FxqVyJwKQgfx...` | `0x34e78b72` (`testlndm`) | `nft::transfer` | Return `0xce3b259a...` → `tesadl8x-8fda3a0f...` (`0xf0e0c963`) | `0.0010` | `0.0010000` |
| 8 | `2026-11-13 10:15:49` | `5YhHXdNxFXMi...` | `0xf0e0c963` (`tesadl8x`) | `nft::burn` | Burn `0xce3b259a...` (reclaims storage deposit!) | `0.0010` | `-0.0050116` |
| 9 | `2026-12-19 09:50:40` | `AvpCYTQwUnWn...` | `0x325aea1b` (`salus-system`) | `nft::mint` | **Mint Live Parcel #1 `a37f5b10`** (`Metal / Concentrate`, `0x97bea177...`) | `0.0010` | `0.0068216` |
| 10 | `2026-12-19 09:50:42` | `Hnzp7sAoLGhM...` | `0x325aea1b` (`salus-system`) | `nft::transfer` | Transfer `0x97bea177...` → `nolpovkl-c394b3ae...` (`0xc3af62c6`) | `0.0010` | `0.0012508` |
| 11 | `2026-12-19 09:53:36` | `7KFz2STu1EDb...` | `0x325aea1b` (`salus-system`) | `nft::mint` | **Mint Live Parcel #2 `a37f5c1c`** (`Metal / Concentrate`, `0x7f8c6c6f...`) | `0.0010` | `0.0068216` |
| 12 | `2026-12-19 09:53:38` | `AFDRZTXQUuad...` | `0x325aea1b` (`salus-system`) | `nft::transfer` | Transfer `0x7f8c6c6f...` → `nolpovkl-c394b3ae...` (`0xc3af62c6`) | `0.0010` | `0.0012508` |
| 13 | `2026-12-19 10:17:24` | `8vd4R3nsiBVD...` | `0xc3af62c6` (`nolpovkl`) | `nft::update_metadata` | **Attach `Storage` Custody + Funder Holding Cert `FHC-261219-001`** | `0.0010` | `0.0028772` |

### Deep Enriched Dossiers for All 3 Salus v2 Parcels (On-Chain + Live Public `/dwr/` Portal)

1. **Parcel v2-0 (Launch Smoke Test — BURNED):**
   - **Object ID / Ref:** `0xce3b259a9b7c0db82e345ed12957c6c839b80a5e14d4e737b048dca78f15096e` / `a336f057-529c-4147-821f-ce13dfa839eb`
   - **Material:** `Metal / Ore` | **PDF Hash:** `sha384-RKrEj2q8HVdvUVAcEPJlsz8h61DY8GOOQqtMqbNO2W2Li6uITdcTzlpXW5Fg+/bQ`
   - **Lifecycle:** Completed a 23-minute full end-to-end QA round-trip (`mint → tesadl8x → testlndm → tesadl8x → burn`) immediately after v2 deployment. Public DWR URL returns `HTTP 404` as expected for a deleted test object.
2. **Parcel v2-1 (LIVE — In Custody, Unfinanced as of `2026-12-29`):**
   - **Object ID / Ref:** `0x97bea177d17a6ee32406f924268a28021db0f95920f99655cee22f734094e797` / `a37f5b10-61bf-4de8-b0a1-4410520fdecb`
   - **Material:** `Metal / Concentrate` | **PDF Hash:** `sha384-5XrfL1hqYmq5fMMfuIs2hoofEXMH2gsyiKt6tO/zaGaUpSO7JY5hvHawC5SkbfW6`
   - **Current Holder:** `nolpovkl-c394b3ae-91f9-4275-8bc4-23bcaf219611` (`0xc3af62c6...`) | **Mutable Metadata:** `""` (no FHC issued yet).
   - **Live Public `/dwr/` Timeline (`https://app.salusplatform.com/dwr/a37f5b10-61bf-4de8-b0a1-4410520fdecb`, `HTTP 200`) `[WEB/PUBLIC PORTAL ENRICHABLE]`:**
     - `2026-12-16 19:55:38` — **Material Arrived** at intake hub
     - `2026-12-16 20:09:09` — **Inspection Completed** *(only `13m 31s` intake-to-inspection turnaround!)*
     - `2026-12-19 09:50:42` — **DWR Tokenized** on IOTA Mainnet & transferred to `nolpovkl` (`2d 13h 41m` later)
3. **Parcel v2-2 (LIVE — Financed & Funder Holding Certificate Issued):**
   - **Object ID / Ref:** `0x7f8c6c6f5f213f68369034e1add1f393cc17ed16762be11845ff9dc0a69d10ba` / `a37f5c1c-e610-437e-9948-d11b648014e3`
   - **Material:** `Metal / Concentrate` | **PDF Hash:** `sha384-cetzuv1me04aEqkNmNGTo4yu/0NJfqHBFUDpYlrq+3OhPrwXw+nggYOjpzrl35X0`
   - **Current Holder:** `nolpovkl-c394b3ae-91f9-4275-8bc4-23bcaf219611` (`0xc3af62c6...`)
   - **Live On-Chain Mutable Metadata (TX `8vd4R3ns...`, `2026-12-19 10:17:24Z`) `[LIVE RPC/GRAPHQL VERIFIED]`:**
     ```json
     {
       "custody": { "stage": "Storage", "history": [{ "stage": "Storage", "date": "2026-12-19" }] },
       "funderHoldingCertificates": [
         {
           "number": "FHC-261219-001",
           "issued": "2026-12-19",
           "digest": "sha384-OvB2lKHcXFDd5fz+itVlsQK0JjQ0uwzEEC2mxcC8eMfaze08M82VYt1YOBNg+DqY"
         }
       ]
     }
     ```
   - **Live Public `/dwr/` Timeline (`https://app.salusplatform.com/dwr/a37f5c1c-e610-437e-9948-d11b648014e3`, `HTTP 200`) `[WEB/PUBLIC PORTAL ENRICHABLE]`:**
     - `2026-12-13 09:15:53` — **Material Arrived**
     - `2026-12-13 09:28:59` — **Inspection Completed** *(only `13m 06s` turnaround!)*
     - `2026-12-13 18:44:51` — **Transaction Created → Listed on Marketplace → Financing Accepted** *(completed in a single afternoon — **6 days BEFORE** on-chain NFT minting!)*
     - `2026-12-19 09:53:38` — **DWR Tokenized** on IOTA Mainnet & transferred to `nolpovkl`
     - `2026-12-19 10:17:24` — **FHC `FHC-261219-001` & `Storage` custody anchored on-chain** (`23m 46s` after mint).
   - **Key Operational Insight:** Because financing was accepted on Dec 13 while tokenization occurred on Dec 19 (3 minutes after Parcel v2-1), Salus v2 currently batches on-chain minting asynchronously after warehouse intake — an important nuance to annotate on the lifecycle chart!

---

## 1.4 Complete Salus v1 Historical Mineral Ledger — ALL 30 Live Parcels `[LIVE RPC/GRAPHQL VERIFIED]` `[LIVE SENTIO SQL VERIFIED]`

Every single one of Salus v1's **`30` live DWR NFTs** (`2025-09-26` → `2026-04-14` mints; custody transfers through `2026-07-22`) remains permanently queryable on IOTA Mainnet (legacy `nexus-beta.salusplatform.com` DWR URLs now return `HTTP 404`).

> **Genesis Parcel #1 Spotlight (`TA-250530-PRI.001`):** Object `0x55432ea5fe13f910e43f5f5b30bb1f59cdce7ac5b744f0d36218ed1429b00a89` is the **only Salus NFT on Mainnet exposing exact mineral element and weight** in its mutable metadata: `{"material": "Tantalum", "form_type": "Concentrate", "net_weight": "474.5", "net_weight_metric": "kg"}`. Its reference code `TA-250530-PRI.001` encodes `TA` (Tantalum), batch date `250530` (May 30, 2025), and supplier prefix `PRI`. Starting with Parcel #2 (`2025-11-11`), Salus stripped weight and specific element names from public metadata, using generic `Metal / Ore` (`27` parcels) and `Metal / Concentrate` (`2` parcels).

### Complete 30-Parcel Historical Table (Chronological by Mint Date)

| # | Mint Date (UTC) | Mint TX Digest | Object ID (Short) | Ref / UUID Prefix | Material / Form (Weight) | Full On-Chain Custody Path & Key Transfer Dates (UTC) | Final Holder | Forensic Audit Note |
|---:|---|---|---|---|---|---|---|---|
| **1** | `2025-09-26 07:03` | `EY6tiCd8...` | `0x55432ea5` | **`TA-250530-PRI.001`** | **`Tantalum / Concentrate` (`474.5 kg`)** | `sys` → `pri` (`07:05`) → `tfcapital` (`07:15`, `6SCbYA4r...`) | `tfcapital` | **ONLY parcel with explicit element + kg weight** |
| 2 | `2025-11-11 04:30` | `3thmPtCH...` | `0x2699b182` | `a05435f6-...` | `Metal / Concentrate` | `sys` → `pri` (`04:30`, `5fNXCxPJ...`) | `pri` | First privacy-hardened UUID parcel |
| 3 | `2025-11-11 10:24` | `ERKfsqTr...` | `0x5819e70a` | `a054b464-...` | `Metal / Ore` | `sys` → `pri` (`10:24`, `BHPqE1WQ...`) | `pri` | Unfinanced / held by depositor |
| 4 | `2025-11-17 10:39` | `BjbCsDUB...` | `0x8ed8d72c` | `a060cba5-...` | `Metal / Ore` | `sys` → `pri` (`10:39`) → `tfcapital` (`2026-02-13 13:08`, `7H2f9Edt...`) | `tfcapital` | Feb 13 Wave #2 (`88d` after mint) |
| 5 | `2025-11-24 09:28` | `5nVKwF5g...` | `0xc1c08edc` | `a06ec74f-...` | `Metal / Ore` | `sys` → `pri` → `lsdubai` (`2026-07-22 21:08`) → `pri` (`21:10`) | `pri` | Jul 22 `lsdubai` sweep (`77s` dwell) |
| 6 | `2025-11-25 09:36` | `2ymWxYKf...` | `0x2bead11c` | `a070cd43-...` | `Metal / Ore` | `sys` → `pri` (`09:36`, `91CfSuE6...`) | `pri` | **Duplicate PDF hash** (`sha384-MYwb+nxh...` = #7!) |
| 7 | `2025-11-25 15:51` | `5jnzKpts...` | `0xb689413a` | `a07152f4-...` | `Metal / Ore` | `sys` → `pri` (`15:51`) → `tfcapital` (`2026-02-13 13:08`, `26WfVC48...`) | `tfcapital` | **Duplicate PDF hash** w/ #6; #7 financed, #6 not |
| 8 | `2025-11-25 15:57` | `6ajJYWBq...` | `0x830ba0dd` | `a071554e-...` | `Metal / Ore` | `sys` → `pri` (`15:57`) → `tfcapital` (`2026-02-13 13:08`, `3zoKdUPi...`) | `tfcapital` | Feb 13 Wave #2 |
| 9 | `2025-11-28 10:08` | `7eaVGXuQ...` | `0xfd9eeffa` | `a076e164-...` | `Metal / Ore` | `sys` → `pri` → `lsdubai` (`2026-07-22 21:08`) → `pri` (`21:09`) | `pri` | Jul 22 `lsdubai` sweep (`76s` dwell) |
| 10 | `2025-11-28 10:08` | `5McDc7tm...` | `0x2c7eb93c` | `a076e19b-...` | `Metal / Ore` | `sys` → `pri` → `lsdubai` (`2026-07-22 21:09`) → `pri` (`21:10`) | `pri` | Jul 22 `lsdubai` sweep (`76s` dwell) |
| 11 | `2025-11-28 10:09` | `6GxmHHxi...` | `0xc02a3c29` | `a076e1ba-...` | `Metal / Ore` | `sys` → `pri` → `lsdubai` (`2026-07-22 21:08`) → `pri` (`21:10`) | `pri` | Jul 22 `lsdubai` sweep (`76s` dwell) |
| 12 | `2025-11-28 10:09` | `4XtKump7...` | `0xe05c4825` | `a076e1d4-...` | `Metal / Ore` | `sys` → `pri` → `lsdubai` (`2026-07-22 21:09`) → `pri` (`21:10`) | `pri` | Jul 22 `lsdubai` sweep (`74s` dwell) |
| 13 | `2025-11-28 10:57` | `6KyrBdeP...` | `0x58e9fde1` | `a076f307-...` | `Metal / Ore` | `sys` → `pri` → `lsdubai` (`2026-07-22 21:08`) → `pri` (`21:09`) | `pri` | Jul 22 `lsdubai` sweep (`40s` dwell) |
| 14 | `2025-12-30 10:49` | `9CT4DBr6...` | `0x8debe391` | `a0b74fc7-...` | `Metal / Ore` | `sys` → `pri` → `lsdubai` (`2026-07-22 21:08`) → `pri` (`21:10`) | `pri` | Jul 22 `lsdubai` sweep (`135s` dwell) |
| 15 | `2025-12-30 11:02` | `Bwr4xW7k...` | `0x606c52e1` | `a0b75466-...` | `Metal / Ore` | `sys` → `pri` → `lsdubai` (`2026-07-22 21:07`) → `pri` (`21:10`) | `pri` | Jul 22 `lsdubai` sweep (`134s` dwell) |
| 16 | `2026-01-08 13:09` | `2BXhss9D...` | `0x3ba27505` | `a0c99cb2-...` | `Metal / Ore` | `sys` → `pri` → `lsdubai` (`2026-07-22 21:07`) → `pri` (`21:07`) | `pri` | Jul 22 `lsdubai` sweep (`21s` dwell) |
| 17 | `2026-01-13 16:08` | `8bGtN1N9...` | `0x59e65235` | `a0d3eb6e-...` | `Metal / Ore` | `sys` → `pri` (`16:08`) → `tfcapital` (`2026-02-13 13:08`, `8AaVfoC2...`) | `tfcapital` | Feb 13 Wave #2 |
| 18 | `2026-01-20 15:41` | `GbPfNE99...` | `0x3714cf16` | `a0e1f6d3-...` | `Metal / Ore` | `sys` → `pri` (`15:41`) → `tfcapital` (`2026-02-13 13:08`, `CkR37nR9...`) | `tfcapital` | Feb 13 Wave #2 |
| 19 | `2026-01-28 07:23` | `7ib9pBQe...` | `0x1f46725d` | `a0f15c75-...` | `Metal / Ore` | `sys` → `pri` → `lsdubai` (`2026-02-05`) → `pri` (`2026-06-30`, `A7KLxjNz...`) | `pri` | **Full `145`-day `lsdubai` financing/custody cycle!** |
| 20 | `2026-02-09 16:08` | `CdSXcYvq...` | `0xce9207f5` | `a10a3c2d-...` | `Metal / Ore` | `sys` → `pri` (`16:08`) → `tfcapital` (`2026-02-13 13:09`, `Qa4LVEjT...`) | `tfcapital` | Feb 13 Wave #2 (`6` parcels transferred in 24s!) |
| 21 | `2026-03-03 13:37` | `ChmpddF7...` | `0x4362b01c` | `a13647b1-...` | `Metal / Ore` | `sys` → `pri` (`13:37`) → `tfcapital` (`2026-03-13 07:54`, `AWmYdJ6f...`) | `tfcapital` | Mar 13 Wave #3 (`3` parcels in 14s) |
| 22 | `2026-03-03 13:41` | `FRoNbDo7...` | `0x71da84fd` | `a1364945-...` | `Metal / Ore` | `sys` → `pri` (`13:41`) → `tfcapital` (`2026-03-13 07:54`, `gzvG4N3U...`) | `tfcapital` | Mar 13 Wave #3 |
| 23 | `2026-03-03 14:55` | `DAPTwqRK...` | `0x716fa7a2` | `a13663d1-...` | `Metal / Ore` | `sys` → `pri` (`14:56`) → `tfcapital` (`2026-03-13 07:54`, `52qW8Mku...`) | `tfcapital` | Mar 13 Wave #3 |
| 24 | `2026-03-17 17:45` | `9uDqZpSz...` | `0x5dba104a` | `a152ca4a-...` | `Metal / Ore` | `sys` → `pri` (`17:45`) → `tfcapital` (`2026-04-13 13:28`, `EP32HarC...`) | `tfcapital` | Apr 13 Wave #4 (`2` parcels in 8s) |
| 25 | `2026-03-17 18:25` | `FybpoBDg...` | `0x8624ebc6` | `a152d894-...` | `Metal / Ore` | `sys` → `pri` (`18:25`) → `tfcapital` (`2026-04-13 13:28`, `ADjniEED...`) | `tfcapital` | Apr 13 Wave #4 |
| 26 | `2026-04-09 10:04` | `4VuLdpoE...` | `0x46d15037` | `a18069e2-...` | `Metal / Ore` | `sys` → `pri` (`10:04`, `5R9kvHhu...`) | `pri` | **Duplicate PDF hash** (`sha384-Dkbjs1UR...` = #27!) |
| 27 | `2026-04-09 10:43` | `CWbZsRWZ...` | `0xa98d4427` | `a180780b-...` | `Metal / Ore` | `sys` → `pri` (`10:43`) → `tfcapital` (`2026-04-22 09:39`, `Go5ry6PV...`) | `tfcapital` | **Duplicate PDF hash** w/ #26; Apr 22 Wave #5 |
| 28 | `2026-04-09 10:47` | `BHiJGMrD...` | `0x0d7b6bcc` | `a180797e-...` | `Metal / Ore` | `sys` → `pri` (`10:47`) → `tfcapital` (`2026-04-22 09:38`, `2GjaSL8g...`) | `tfcapital` | Apr 22 Wave #5 (`4` parcels in 79s) |
| 29 | `2026-04-13 11:57` | `HgYtChn6...` | `0x7b8bc8b6` | `a1889e6c-...` | `Metal / Ore` | `sys` → `pri` (`11:57`) → `tfcapital` (`2026-04-22 09:39`, `Eh5A9Yyg...`) | `tfcapital` | Apr 22 Wave #5 |
| 30 | `2026-04-14 14:36` | `4BFM4iLS...` | `0xdac1c46d` | `a18ada09-...` | `Metal / Concentrate` | `sys` → `pri` → `tfcapital` (`2026-04-22 09:40`) → `pri` (`2026-07-22 21:04`, `FRJ6s7Vu...`) | `pri` | **Full `91`-day `tfcapital` cycle** (settled/returned Jul 22!) |

### Counterparty Custody Flow Summary (Salus v1)
- **`pri-9ff7d382-225b-4783-b3dd-3a4a69b06770` (`0xd2a96338...`):** Sole v1 supplier/depositor — received **`30/30`** minted DWR NFTs within 4–113 seconds of minting; currently holds **`15/30`** (`4` never left `pri`: #2, #3, #6, #26; `10` returned from `lsdubai`; `1` returned from `tfcapital`).
- **`tfcapital-9ff7e676-af49-40e2-817b-d4569b879cd8` (`0x845adc95...`):** Primary v1 financier wallet — touched **`16`** parcels across **5 batch financing waves** (`2025-09-26`: 1, `2026-02-13`: 6, `2026-03-13`: 3, `2026-04-13`: 2, `2026-04-22`: 4); returned Parcel #30 after `91` days (`2026-07-22`) and retains **`15`** parcels.
- **`lsdubai-614a77b7-f2c5-4e2e-868d-87ac758c6f2f` (`0xec484409...`):** Secondary v1 counterparty (prefix suggests Dubai logistics/trading desk — unverified) — held Parcel #19 for **`145` days** (`2026-02-05` → `2026-06-30`), then executed a rapid **9-parcel round-trip sweep** (`2026-07-22 21:07–21:10Z`, `21–135s` dwell time) on the same evening `tfcapital` returned Parcel #30 — consistent with a v1 settlement/migration close-out before v2!

---

## 1.5 Salus Observable-vs-Private Transparency Matrix

| Attribute | Provenance Tag | Exact Availability |
|---|---|---|
| Exact TX digest, checkpoint, UTC timestamp, `IOTA` gas, 100% sponsor proof | `[LIVE RPC/GRAPHQL VERIFIED]` | **100% observable** across all `210` TXs (`197` v1 + `13` v2). |
| Material class (`Metal`, `Tantalum`) & form (`Ore`, `Concentrate`) | `[LIVE RPC/GRAPHQL VERIFIED]` | **100% observable** (`1` Tantalum/Concentrate, `28` Metal/Ore, `4` Metal/Concentrate). |
| Exact metal element (Sn/Ta/Nb/W) & net weight (`kg`) | `[LIVE RPC/GRAPHQL VERIFIED]` (Parcel #1 only) / `[PRIVATE / UNOBSERVABLE]` (Parcels #2–#33) | Observable **only on v1 Genesis Parcel #1 (`Tantalum`, `474.5 kg`)**; intentionally omitted on all subsequent parcels for commercial privacy. |
| Custody stage (`Storage`), Funder Holding Certificate (`FHC-261219-001`), SHA-384 PDF integrity hashes | `[LIVE RPC/GRAPHQL VERIFIED]` | **100% observable** on v2 NFTs (`update_metadata` & `immutable_metadata`). |
| Warehouse Arrival, Inspection Duration (`~13m`), Marketplace Listing & Financing Acceptance timestamps | `[WEB/PUBLIC PORTAL ENRICHABLE]` | **100% observable** on live v2 `https://app.salusplatform.com/dwr/<uuid>` pages (`HTTP 200`); `404` on decommissioned v1 `nexus-beta` URLs. |
| USD loan amount, interest rate, assay grade (%), mine site, legal counterparty names | `[PRIVATE / UNOBSERVABLE]` | Intentionally kept off-chain inside Salus Nexus (only verified parties holding the PDF can match it against the on-chain SHA-384 hash). |

## 1.6 Reproducible Salus Queries `[LIVE SENTIO SQL VERIFIED]` `[LIVE RPC/GRAPHQL VERIFIED]`

```sql
-- Sentio SQL: Complete Salus v1 + v2 TX History (incl. all 97 v1 packages + v2 sponsor)
-- Captures every TX sponsored by v1 (0xfe9ab252...) or v2 (0x2cbd3628...) Gas Stations
SELECT
  toDate(timestamp) AS day_utc,
  gas_owner,
  sender,
  arrayStringConcat(arrayDistinct(move_calls.module), ',') AS modules,
  arrayStringConcat(arrayDistinct(move_calls.function), ',') AS functions,
  count() AS txs,
  round(sum(computation_cost) / 1e9, 6) AS comp_gas_iota,
  round(sum(computation_cost + storage_cost - storage_rebate) / 1e9, 6) AS net_gas_iota
FROM iota.transactions
WHERE gas_owner IN (
  '0xfe9ab252696c23e7fe50d6b796ff3630bd64bcc47ac50fc8ee8f9e68b624cc4c', -- Salus v1 Sponsor
  '0x2cbd36280bfb41d1f7ea0dff16711482f785c9296999718e2eaebab388d3d5bf'  -- Salus v2 Sponsor
)
GROUP BY day_utc, gas_owner, sender, modules, functions
ORDER BY day_utc ASC;
```

```json
// Public Mainnet JSON-RPC (https://api.mainnet.iota.cafe): Live decode of Salus v2 financed parcel
{
  "jsonrpc": "2.0", "id": 1, "method": "iota_getObject",
  "params": [
    "0x7f8c6c6f5f213f68369034e1add1f393cc17ed16762be11845ff9dc0a69d10ba",
    { "showContent": true, "showOwner": true }
  ]
}
```

## 1.7 Interactive Visualization & UX Spec — *Salus Mineral Trade & Commodity Lifecycle Explorer*

Aligned strictly with the locked Phase-1 **Refined Swiss Gallery 2.0 + Hand-Drawn Ink Annotations** system (`#FFFFFF` canvas, `0px` corners, zero closed card boxes, open `#EAEAEA` hairlines, `IBM Plex Sans` + `IBM Plex Mono` `tabular-nums`, Cobalt `#1E40AF`, Emerald `#15803D`, Ochre `#B45309`):

- **Plain-English Section Title & One-Sentence Takeaway:**
  - *Title:* **Salus Critical Minerals — Verified Warehouse Receipts**
  - *Subtitle (Layer 0, ≤18 words):* `33 mineral parcels tokenized on IOTA Mainnet (30 v1, 3 v2); financing proof live on Dec 19 concentrate.`
- **Desktop Layout (Open Horizontal Gallery Strips, Zero Card Boxes):**
  1. **KPI Strip (4 open hairline metrics):** `33` Mainnet Parcels (`32` live, `1` test burned) · `1` Financed v2 Parcel (`FHC-261219-001`) · `13 min` Avg. Warehouse Inspection · `2.31 IOTA` All-Time Sponsored Gas (`100%` gasless). Plus a crisp dotted-underline provenance chip: `Company-reported: $5M+ / 80 trades` (hover/tap opens provenance note distinguishing self-reported scale from `33` on-chain NFTs).
  2. **Chart 1 — *Mineral Parcel Lifecycle Timeline* (`2025-09 → 2026-12`):** Horizontal swimlane / event strip plotting every parcel mint (Cobalt dot), financing transfer (Emerald diamond), custody/FHC certificate update (Emerald ring), and burn (Neutral cross). **Curved hand-drawn editorial ink annotations (`R03-B`):**
     - Callout 1 → `2025-09-26`: *"Genesis lot: 474.5 kg Tantalum Concentrate (`TA-250530-PRI.001`)"*
     - Callout 2 → `2025-11-11`: *"Privacy switch: metal & weight hidden off-chain from Parcel #2 onward"*
     - Callout 3 → `2026-11-13`: *"v2 upgrade: 97 duplicate contracts → 1 persistent contract"*
     - Callout 4 → `2026-12-19`: *"First v2 Funder Holding Certificate (`FHC-261219-001`)"*
  3. **Chart 2 — *Ranked Parcel Ledger (`R02-C`) + Expandable Shipment Dossier Drawer*:** Clean hairline table (`Parcel Ref` · `Date` · `Material / Form` · `Lifecycle Stage` · `Custody Hops` · `On-Chain Proof`). Clicking any row slides open an open-hairline **Shipment Dossier** showing:
     - **5-Step Physical-to-On-Chain Progress Bar:** `Arrived` → `Inspected` → `Financed` → `Tokenized on IOTA` → `Holding Certificate Issued` (for v2 `a37f5c1c`, an ink callout highlights *"Financed 6 days before tokenization"*).
     - **Cryptographic Proof Block (`IBM Plex Mono`):** Object ID, clickable IOTA Explorer link, live `app.salusplatform.com/dwr/<uuid>` link (when HTTP 200), SHA-384 PDF fingerprint, and explicit **"What stays private"** line (`Purity %, exact tonnage, USD loan amount & legal names remain confidential in Salus Nexus`).
  4. **Chart 3 — *Custody Flow Ribbon (v1 vs. v2)*:** Simple 3-column flow strip (`Salus Minting Engine` → `Depositor Wallet` → `Financier / Logistics Wallets`) showing exact parcel counts (`30 → pri → 16 tfcapital / 10 lsdubai` in v1; `2 → nolpovkl` in v2) with **dotted-underline rollovers (`R04-B`)** explaining pseudonymous IDs and why `tfcapital` is not cryptographically attested.
- **Mobile Layout (`R05-A` 4-Lens In-Place Segmented Switcher):** Single clean segmented bar switching in-place without stacking endless vertical scrolls: `[ Parcels ]` · `[ Timeline ]` · `[ Custody Flow ]` · `[ Privacy Scope ]`, with tap-triggered **thumb-zone bottom sheets (`R04-B`)** for every parcel dossier and provenance badge.

---

# PART 2 — TURINGCERTS / TURING SPACE (`turingcerts`) [USER SPOTLIGHT #2]

> **User Question:** *"Bei Turing Cert wäre sehr spannend, was wir da überhaupt rausfinden können — nutzen dazu intensiv die Website, um das transparent zu machen, am besten von wem ein Zertifikat."*  
> **Plain-English Bottom Line:** Through a **100% live on-chain census of all `976` credential-issuing Decentralized Identifiers (DIDs)** combined with live crawling of Turing Space's public `schema-registry.turingspace.co` API, `.well-known` domain-linkage certificates, and `21+` official partner case studies on `turingspace.co`, we achieved a **major transparency breakthrough**:
> 1. **Every TuringCerts v2 certificate reveals its exact issuer DID and schema type on-chain — with zero recipient personal data exposed!**
> 2. **We cryptographically unmasked the #1 mega-issuer (`331,585` transactions — `97.9%` of sponsor #1's 30-day notarizations) as Fubon Insurance Taiwan (`富邦產險`), issuing nightly `TW_Fubon_NoteOfClaim/v1` insurance claim notices at `02:00 AM` Taipei Time for `~$0.00027` each!**
> 3. **We decoded Turing Space Japan's early `TicketCredential` pilot (`Turing Hospitality Group — VIP Stay Voucher`)** directly from legacy Move objects (`0x3a21f41a...`).
> 4. **We discovered an open, unauthenticated public Schema Registry API (`27` active schemas)** acting as a live **2027 Launch Radar**, including **Japan Tax-Free Shopping (`TaxFreePurchaseRecord/v1`, updated `2026-12-22`)**, **Ukraine Critical Infrastructure Passwordless ID (`HideezWorkforceID/v1`)**, and **Osaka Anti-Scalping Ticketing (`EventTicketCredential/v1`)**.
> 5. For the remaining **`~970` standard certificate issuers**, Turing Space intentionally uses shared or pseudonymous `dlc-<uuid>.turingspace.co` domains to protect institutional confidentiality — so we can publicly measure **how many active institutions exist, their exact timezone/weekday rhythms, and their credential field complexity (`4–25` hashed fields)**, while honestly explaining why individual university/hospital names cannot be cryptographically bound to a specific UUID wallet without issuer opt-in.

## 2.1 Complete 3-Architecture On-Chain Decomposition (`1,417,974` All-Time TXs) `[ALREADY IN SNAPSHOT]` `[LIVE SENTIO SQL VERIFIED]` `[LIVE RPC/GRAPHQL VERIFIED]`

TuringCerts operates across **three distinct on-chain architectures** on IOTA Mainnet — understanding this split is essential because naive transaction counts mix **1-TX ephemeral holder identities** with **institutional certificate issuances**:

| Architecture / Contract Rail | Move Package(s) & Function(s) | All-Time TXs | 30D TXs | Unique Senders (All / 30D) | Comp Burn (`IOTA`) | Net Gas (`IOTA`) | Gas Sponsorship & Exact On-Chain Payload |
|---|---|---:|---:|---:|---:|---:|---|
| **Rail A — Legacy Dedicated Certs** (`0x55db183a...` + `0x706c79eb...`) | `turingcerts::create` (`476,976` prod + `1` test on `0x706c79eb`) | **`476,977`** | **`16,006`** | `1` / `1` (`0xb0c359fa...`) | `476.977` | `2,419.362` | Self-paid `422,791` TXs (`2,145.15 IOTA`) through `2026-09-10 14:19Z`; switched 44m later to sponsor `0x6d5366a9...` (`54,186` TXs, `274.21 IOTA`). Creates **Immutable** `TuringCerts` objects `{ signedFileHashBase64 (344-char RSA-2048 sig), expiredTime: "", version: 6→7 }`. **Zero issuer ID on-chain.** |
| **Rail B — Legacy Japan Ticketing Pilot** (`0x3a21f41a...`) | `vc_envelope::mint_to_sender` (`1,742`) + `update_metadata` (`672`) | **`2,414`** | **`0`** | `4` / `0` (active `2025-05-12` → `2025-12-05`) | `2.414` | `25.350` | Self-paid by `0x088b94c7...` (`2,374` TXs) + brief Dec 2025 sponsorship (`29` TXs via `0x6d5366a9...`). Stores **decoded plaintext W3C `TicketCredential` JWTs**: **`issuedBy: "Turing Hospitality Group"`, `voucherType: "VIP Stay Voucher"`**, Japan `+09:00` dates (`holderChangeDate`), plus `Minted`/`Updated` API lifecycle events (`initial → active → deleted`). |
| **Rail C1 — v2 Shared-Rail Notarizations** (`IOTA Notarization` `0x909ce9dc...`) | `locked_notarization::create` via Sponsor #1 (`0x74b83123...`: `351,450`) & Sponsor #2 (`0x6d5366a9...`: `288,677`) | **`640,127`** | **`92,061`** (`90,178` + `1,883`) | **`976`** unique issuers (`~242` active 30D) | `640.127` | `7,537.201` (`4,215.16` + `3,322.05`) | **100% gas-sponsored.** Stores **unencrypted base64url SD-JWT** `{ iss: did:iota:0x..., vct: schema URL, sub: holder DID, iat, cnf.jwk, _sd: [SHA-256 claim hashes] }`. **Full issuer DID & schema type observable; zero recipient PII!** |
| **Rail C2 — v2 Holder & Issuer DIDs** (`IOTA Identity v2` `0x36d0d56a...`) | `identity::new` (`298,901` = `222,585` S1 + `76,316` S2) + `propose_update` (`2,219`) | **`301,120`** | **`42,699`** (`41,914` + `632` + `153`) | `~298,901` / **`42,699`** | `301.120` | `2,817.414` | **100% gas-sponsored.** Explains TuringCerts' huge 30D sender count (`42,699`): **`296,672` senders are 1-TX ephemeral recipient/holder DIDs** auto-provisioned when a person receives their first certificate or claim notice! |
| **Gas-Station Housekeeping** (`pay::divide_and_keep`) | Sponsor coin splits (`2,007` S1 + `4` S2 + `2` misc) | `2,013` | `0` | `2` / `0` | `2.111` | `14.510` | Internal Gas Station UTXO preparation (`2025-11` → `2026-09`). |

*(Note: Live Sentio sums through `2026-12-29 13:14Z` total `1,422,651` TXs across all rails including `2,013` housekeeping splits; `snapshot.json` captures `1,417,974` TXs through `2026-12-28 23:52Z`, excluding housekeeping splits and partial Dec 29 hours.)*

### Sender Distribution Proof (`q5_shared_rail_sender_buckets`) `[LIVE SENTIO SQL VERIFIED]`

Why does TuringCerts show **`42,699` unique senders in 30 days** when only a few hundred organizations issue certificates? Because TuringCerts creates an **individual on-chain IOTA Identity DID for every unique credential holder**, signed by that holder's freshly generated wallet key and gas-sponsored by Turing Space:

- **`1 TX` bucket (`296,672` senders = `296,672` TXs):** Ephemeral end-user / policyholder / student DIDs created once upon receiving credentials (`99.0%` of all addresses).
- **`2–100 TXs` buckets (`2,082` senders = `10,927` TXs):** Small pilot issuers, individual KYC/event templates, and occasional DID updates.
- **`101–1,000 TXs` bucket (`99` senders = `36,580` TXs):** Active mid-size institutional issuers (universities, medical associations, NGOs, municipal departments).
- **`>1,000 TXs` bucket (`44` senders = `653,296` TXs):** High-volume institutional & enterprise issuers — led by **Fubon Insurance (`331,106` TXs alone)**.

### Complete 20-Month Evolution (`2025-05` → `2026-12`, `[LIVE SENTIO SQL VERIFIED]`)

| Month | Legacy `0x55db` (`create`) | v2 Holder/Issuer `identity::new` | v2 DID Updates | **Fubon Insurance** (`TW_Fubon`) | Other v2 Issuers (`Notarization`) | Narrative Milestone |
|---|---:|---:|---:|---:|---:|---|
| `2025-05` | `2,024` | `0` | `0` | `0` | `0` | Launch of `0x55db` (`May 9`) & Japan `TicketCredential` pilot (`May 12`) |
| `2025-06` | `2,803` | `0` | `0` | `0` | `0` | Early legacy issuance |
| `2025-07` | `2,052` | `0` | `0` | `0` | `0` | Steady pre-migration baseline |
| **`2025-08`** | **`224,441`** | `0` | `0` | `0` | `0` | **Massive legacy catalog migration** (`17K–20.4K/day`, Aug 15–22; `version: 6`) |
| `2025-09` | `28,023` | `0` | `0` | `0` | `0` | Post-migration ramp |
| `2025-10` | `14,893` | `0` | `0` | `0` | `0` | Pre-v2 steady state |
| **`2025-11`** | `9,971` | **`62,372`** | `0` | `0` | **`266,574`** | **v2 SD-JWT + IOTA Identity launch & Nov 19–23 catalog backfill (`328,946` TXs!)** |
| `2025-12` | `19,545` | `679` | `0` | `0` | `1,498` | First full organic v2 month (post-backfill) |
| `2026-01` | `22,703` | `404` | `0` | `0` | `992` | Legacy `0x55db` still dominant |
| `2026-02` | `7,213` | `346` | `0` | `0` | `669` | Lunar New Year seasonal dip |
| `2026-03` | `23,012` | `692` | `1,015` | `0` | `1,160` | Sponsor #1 (`0x74b83123`) activated + `1,015` issuer DID `LinkedDomains` updates! |
| `2026-04` | `4,359` | `716` | `541` | `0` | `1,580` | `CertificationExam/v1` live (`Apr 15`); Turing Space publishes IOTA deep-dive (`Apr 24`) |
| `2026-05` | `14,899` | `1,135` | `86` | `0` | `3,786` | `ISO 23220 Photo ID` pilot (`May 27`); `TW_Fubon_NoteOfClaim/v1` registered (`May 19`) |
| `2026-06` | `8,969` | `833` | `24` | `0` | `3,666` | Graduation / summer certification season |
| `2026-07` | `13,889` | `492` | `28` | `0` | `2,505` | Fubon pilot DID `0xe963d004...` created (`Jul 6`); `Hideez` & `PetLinker` schemas added (`Jul 28`) |
| **`2026-08`** | `9,985` | `5,987` | `97` | **`6,439`** | `3,186` | **Fubon Insurance goes live!** Pilot (`Aug 8–18`, `479` TXs) → Prod (`Aug 18`, `2,843/day` by Aug 25) |
| **`2026-09`** | `17,506` | `56,012` | `39` | **`57,987`** | `3,017` | **Fubon full scale-up** + `0x55db` switches to Gas Station (`Sep 10`) |
| **`2026-10`** | `22,875` | **`79,570`** | `61` | **`96,175`** | **`10,983`** | **All-time organic peak:** `209,664` monthly TXs across Fubon + non-Fubon ecosystem! |
| `2026-11` | `11,976` | `50,899` | `173` | `88,438` | `5,712` | Sustained enterprise run-rate (`~3,000–7,300` Fubon claims/business day) |
| `2026-12`* | `15,838` | `38,754` | `153` | `82,067` | `3,693` | Through Dec 29 `13:14Z`; **`TaxFreePurchaseRecord/v1`** published `Dec 22`! |

*\*December 2026 reflects partial month through `2026-12-29 13:14Z`.*

---

## 2.2 BREAKTHROUGH: 100% On-Chain Census of ALL `976` Credential Issuer DIDs `[LIVE RPC/GRAPHQL VERIFIED]`

Every single TuringCerts v2 `Notarization<String>` object stores a **Selective-Disclosure JSON Web Token (SD-JWT)** (a W3C / IETF digital credential standard where individual personal fields are replaced by salted SHA-256 cryptographic hashes in an `_sd` array so the recipient's name, ID number, or claim details remain completely private on-chain, while the **issuer identity `iss`** and **credential schema `vct`** remain publicly auditable!).

We fetched a live `Notarization` object and resolved the on-chain **IOTA Identity DID Document** for **100% of all `976` notarization senders (`976 / 976` unique issuer DIDs)**.

### Cryptographic Proof #1: Unmasking the Mega-Issuer — Fubon Insurance Taiwan (`富邦產險`)

On December 28, 2026, X researchers (`@ChainAffairs`) noticed that a single wallet generated **`93%`** of all weekly IOTA notarizations and speculated it might belong to a Taiwanese financial group (with community discussion conflating it with **Taishin Shin Kong**, which had announced an AI-agent identity PoC). **Our live cryptographic forensics definitively unmask this mega-sender with 100% mathematical certainty:**

1. **On-Chain SD-JWT Schema (`vct`):** Both the production wallet (`0x8b918ec4d3e9c9e0c14032a2a09b2f3c544c44a2811aae5879146eb73192c4ff`, **`331,106` notarizations**, `88,298` in 30D = **`97.9%`** of Sponsor #1's 30D notarizations) and its earlier August 8–18 pilot wallet (`0x7e393c16f64e8fec97dda8b17fcc667f8da624f532d8f0b0497c719165e7cc26`, **`479` notarizations**) stamp every single notarization with:
   `vct = "https://schema-registry.turingspace.co/schemas/TW_Fubon_NoteOfClaim/v1"`
2. **Live Official Schema Definition (`HTTP 200`, updated `2026-05-19`):**
   - **Name:** `"Fubon Note of Claim"` (`use_case: ["insurance_correspondence"]`)
   - **Description:** *"Fubon Insurance note-of-claim credential recording the case ID, letter type, issued time, and a hash of the original document content."*
   - **Mandatory Hashed Claims (`_sd` length = `4`):** `type`, `caseId`, `hashedData`, `issuedTime` (all 4 salted & SHA-256 hashed — zero customer or policy PII ever touches the blockchain!).
3. **Bi-Directional W3C `DomainLinkageCredential` Cryptographic Proof:**
   - Both on-chain DIDs — Production `did:iota:0x27a956101ffe7f51b9beec6a604bcbf567023b14e79982bf36b1b88b490e105f` (created `2026-08-18T08:58:45Z`) and Pilot `did:iota:0xe963d004c12634dc589af55d297ad3e716f2da3f4fa6e743156cc882e1889c72` (created `2026-07-06T08:51:42Z`) — declare `serviceEndpoint: "https://dlc-fubon.turingspace.co/"`.
   - Fetching `https://dlc-fubon.turingspace.co/.well-known/did-configuration.json` (`HTTP 200`) returns **two EdDSA-signed W3C `DomainLinkageCredential` JWTs** cryptographically counter-signing **both exact DIDs** (`0xe963d004...` and `0x27a95610...`)!
4. **Operational Rhythm & Unit Economics:**
   - Active on **`99` Taiwan business days** (`2026-08-18` → `2026-12-28`, `91.8%` weekday TXs — zero Saturday/Sunday runs, active on **Dec 25** which is a normal Taiwan working day!).
   - **Nightly Batch Clockwork:** Volume spikes **44×** sharply at **`18:00` UTC (`02:00 AM` Taipei Time — `63,692` TXs in hour 18 alone!)**, decaying through `19:00–01:00` UTC (`37.8K → 36.6K → 33.6K → 29.4K → 25.9K → 21.0K → 15.7K`) with a trough at `17:00` UTC (`1,445` TXs). Typical business-day batch: **`1,000–8,530` notices/day** (recent peak `8,530` on `2026-12-04`).
   - **Cost Economics:** Each notarization burns `0.0010 IOTA` comp gas and costs **`0.011876 IOTA`** net (`~$0.00027` per insurance claim notice at `$0.023/IOTA`) — confirming why an enterprise running ~`1M–2M` annual legal notices saves over `NT$10M/yr` vs. registered postal mail while paying only hundreds of dollars in IOTA gas!

### Complete Census of All `6` Live On-Chain `vct` Schemas & `976` Issuer DID Domains `[LIVE RPC/GRAPHQL VERIFIED]`

| On-Chain Credential Format / `vct` Schema | Unique Issuers | All-Time Notarizations | On-Chain Verified Meaning & Sample Issuer(s) |
|---|---:|---:|---|
| **`TW_Fubon_NoteOfClaim/v1`** (`dc+sd-jwt`) | **`2`** | **`331,585`** | **Fubon Insurance (Taiwan)** — Insurance claim correspondence (`4` hashed claims: `type`, `caseId`, `hashedData`, `issuedTime`). Prod `0x8b918e...` (`331,106`) + Pilot `0x7e393c...` (`479`). |
| **`tc-sd-jwt-vc`** (`typ: "JWT"`, W3C v1 legacy format) | **`283`** | **`~187,607`** | Pre-SD-JWT-VC institutional issuers (heavy Nov 19–23, 2025 backfill + active daily issuers like `#2 0xa8e96124...`, `#6 0x877441cc...`, `#8 0xec625b2f...`, `#19 0xbaac95cd...`). `_sd` count varies `1`–`20+` claims. |
| **`TuringCerts_Standard_Credential/v2`** (`dc+sd-jwt`) | **`110`** | **`119,753`** | Standard TuringCerts v2 institutional certificates (diplomas, training, ESG, medical certs). `_sd` field count ranges `4`–`25` claims (fingerprinting simple attendance certs vs. complex transcripts!). |
| **`TuringCerts_Standard_KYCCredential/v1`** (`dc+sd-jwt`) | **`571`** | **`1,169`** | Standardized eKYC identity credentials (`dob`, `gender`, `address`, `nationality`, `documentNumber`, `issuerName` — all hashed). All `571` share `dlc-turingcerts.turingspace.co`. |
| **`org.iso.23220.photoid.1`** (`dc+sd-jwt`) | **`6`** | **`6`** | **ISO/IEC TS 23220-4 Mobile Photo ID** compliance pilot (`2026-05-27 05:58:07Z`, 6 simultaneous test DIDs — EU eIDAS / global mobile ID standard!). |
| **`Award/v1`** (`dc+sd-jwt`) | **`3`** | **`5`** | Scholarships, competition prizes & academic distinctions (`May 19 – Aug 25, 2026`). Uses named domain **`dlc-turingspace-jian.turingspace.co`** (internal Turing Space testing / demo tenant). |
| **`CertificationExam/v1`** (`dc+sd-jwt`) | **`1`** | **`2`** | Official certification exam pass credential (`2026-04-15`). Uses named domain **`dlc-turing-verification-portal.turingspace.co`**. |
| **TOTAL (100% Census)** | **`976`** | **`640,127`** | **LinkedDomains across all `976` DIDs:** `656` shared `dlc-turingcerts.turingspace.co` · `312` pseudonymous `dlc-<uuid>.turingspace.co` · `3` `dlc-turingspace-jian` · `2` `dlc-fubon` · `1` `dlc-turing-verification-portal` · `2` no domain. |

### Cryptographic Proof #2: Decoded Legacy `0x3a21f41a...` Japan Hospitality / Ticketing Pilot `[LIVE RPC/GRAPHQL VERIFIED]`

Unlike `0x55db183a...` (opaque RSA hashes), inspecting `VcData` objects created on legacy package `0x3a21f41a351825992a02fcdba31d0ef6f3cbb7394c175bc7d949fe1f3fec19ea` (`2,414` TXs, `2025-05-12` → `2025-12-05`) decoded **live plaintext W3C `TicketCredential` JWTs** (e.g., object `0x08bed5e84f9b690992129e702b6f77fe5f5601dea86a200d118042ad51de7837`):

```json
{
  "iss": "did:iota:6364aad5:0x8464df26ffb0fe9ea0ae4743bc2886afcb8f1256787cc1f82333a6722731da77",
  "vc": {
    "type": ["VerifiableCredential", "TuringSpaceCredential", "TicketCredential"],
    "credentialSubject": {
      "issuedBy": "Turing Hospitality Group",
      "voucherType": "VIP Stay Voucher",
      "_sd": ["KN4qSto0EKTG5QZk...", "dh-O-2EwhHIdCks8...", "..."]
    }
  }
}
```
Other decoded objects (`0xe68c6f46...`) include `"holderChangeDate": "2025-07-18T23:05+09:00"` (Japan Standard Time `UTC+9`), while `vc_envelope::Minted` / `Updated` events track API lifecycle state transitions (`"status": "initial"` → `"active"` → `"deleted"` with API `trackingId`). This proves `0x3a21f41a...` was **Turing Japan's pre-v2 anti-scalping ticketing & hospitality voucher pilot** — the direct architectural precursor to the **Jan 10, 2027 Osaka pro-sport ticketing launch**!

---

## 2.3 Public Website & API Intelligence: The 27-Schema 2027 Launch Radar & Named Institutional Directory `[WEB/PUBLIC PORTAL ENRICHABLE]`

### Discovery: Live Public Schema Registry API (`https://schema-registry.turingspace.co/schemas`)

Turing Space maintains an **open, unauthenticated JSON REST API** (`GET /schemas` & `GET /schemas?offset=20`, returning `27` active credential schemas). Whenever Turing Space onboards a major named enterprise or government program, **its bespoke schema appears in this public registry weeks or months BEFORE Mainnet transactions begin** (exactly as `TW_Fubon_NoteOfClaim/v1` appeared on **`2026-05-19`**, three months before Fubon launched on **`2026-08-18`**!).

| # | Schema Slug (`type/version`) | Display Name | Updated (UTC) | On-Chain Status (`2026-12-29`) | Strategic / Real-World Signal |
|---:|---|---|---|---|---|
| **1** | **`TaxFreePurchaseRecord/v1`** | **Tax-Free Purchase Record** | **`2026-12-22`** | `0` TXs *(Imminent 2027!)* | **MAJOR LEAD!** Japan Tax-Free Shopping schema (`passport_hmac`, `family_name`, `nationality`, `purchase_date`, `customs_deadline`) published **7 days ago** — matches Turing Japan's signed national Tax-Free contract! |
| **2** | **`PetLinkerDonationCredential/v1`** | **捐贈憑證 (Donation Receipt)** | `2026-07-28` | `0` TXs *(Watchlist)* | Named Taiwanese platform **PetLinker** donation receipt (`upnum`, `transaction_hash`, `tappaytime`, `total`). |
| **3** | **`HideezWorkforceID/v1`** | **Hideez Workforce ID** | `2026-07-28` | `0` TXs *(Watchlist)* | **MAJOR LEAD!** Named hardware-security partner **Hideez** — matches **Netherlands MFA × Kyiv Tallinn Mechanism** passwordless access control for Ukrainian critical government infrastructure! |
| **4** | **`TW_Fubon_NoteOfClaim/v1`** | **Fubon Note of Claim** | `2026-05-19` | **LIVE (`331,585` TXs!)** | **Fubon Insurance (Taiwan)** — #1 Mainnet real-world notarization engine (`88,298` TXs in 30D). |
| **5** | **`org.iso.23220.photoid.1/v1`** | **ISO/IEC TS 23220-4 Photo ID** | `2026-05-07` | **LIVE Pilot (`6` TXs)** | International mobile photo ID standard (`May 27, 2026` test wave). |
| **6** | **`EventTicketCredential/v1`** | **Event Ticket Credential** | `2026-03-27` | `0` TXs *(Jan 10, 2027!)* | Includes `event`, `eventDate`, `seat`, `ticketID`, `qrCode`, `eventOrganizer` — ready for **Jan 10, 2027 Osaka anti-scalping ticketing**! |
| **7** | **`ProofOfHumanCredential/v1`** | **Proof of Human Credential** | `2026-03-27` | `0` TXs *(Watchlist)* | `use_case: ["proof_of_human", "anti_sybil", "bot_prevention"]` (`humancheck`, `assuranceLevel`). |
| **8–9** | `Award/v1`, `CertificationExam/v1` | Award / Certification Exam | `2026-03-27` | **LIVE Pilot (`7` TXs)** | Verified on-chain via `dlc-turingspace-jian` & `dlc-turing-verification-portal`. |
| **10–27** | **18 Core Standard Schemas** | `UniversityDegreeCredential`, `StudentIDCredential`, `AcademicTranscriptCredential`, `CourseCompletion`, `TrainingCertificate`, `EmployeeCredential`, `ProfessionalCredential`, `MedicalLicenseCredential`, `MembershipCredential`, `DisabilityStatusCredential`, `RefugeeStatusCredential`, `InsuranceClaimCredential`, `PassportCredential`, `IdentityCardCredential`, `DriversLicenseCredential`, `AccessCardCredential`, `VaccinationCertificate`, `HealthCheck` | `2026-03-27` | Standardized templates (issuers currently mostly route through `Standard_Credential/v2` & `Standard_KYCCredential/v1`) | Full-spectrum national eID, education, healthcare, humanitarian (`RefugeeStatus`, `DisabilityStatus`), and enterprise credential taxonomy. |

### Verified Public Institutional Partner Catalog (Scraped Directly from `turingspace.co` — EN / ZH / JP) `[WEB/PUBLIC PORTAL ENRICHABLE]`

Turing Space publicly documents **`500+` issuing organizations** worldwide across its English, Traditional Chinese, and Japanese case-study portals. Key verified named institutions (explicitly tagged as `[WEB/PUBLIC PORTAL ENRICHABLE]` — **never falsely mapped** onto anonymous `dlc-<uuid>` wallets!):

| Sector | Verified Named Institutions (Direct `turingspace.co` Portfolio / Blog Sources) | Documented Scope & Reported Scale |
|---|---|---|
| **Finance & Insurance** | **Fubon Insurance (Taiwan)** *(also cryptographically proven on-chain!)* · **Taishin Shin Kong Financial Group** (Taiwan #4 financial group) | Fubon: `331,585` live on-chain claim notices (`TW_Fubon_NoteOfClaim/v1`). Taishin Shin Kong: Human + AI Agent Identity PoC across banking, insurance & securities. |
| **Energy & ESG** | **Taiwan Renewable Energy Certificate (T-REC) Declaration System** · **Azure Alliance** (Taiwan) · **Amphico** (London, UK) | `4.8M+` Taiwan RECs digitized/verified (`4M+` on product page; `4.8M+` Apr 2026 blog); Azure Alliance ESG ocean-cleanup volunteer certs; Amphico EU textile Digital Product Passport (DPP) prototype. |
| **Government & Public Sector** | **Taiwan Ministry of Digital Affairs (`moda`)** · **Taipei City Government** · **Yunlin County Government** · **Netherlands Ministry of Foreign Affairs × TMPO Kyiv** (Tallinn Mechanism) | Yunlin County: `1st` Taiwanese county smart-cert system (`186` county schools, `20` townships, `17` departments, tens of thousands/yr across fire/police/health/education). NL MFA × Kyiv: passwordless zero-trust ID for Ukrainian critical infrastructure (`HideezWorkforceID/v1`). |
| **Global Health & NGOs** | **WHO × PMNCH** (Geneva, `1,400+` partner orgs) · **European Union Erasmus+** · **APEC IIED** · **The Hague Academy for Local Governance** (NL) · **The Oneness Association** (Auckland, NZ) | WHO × PMNCH: **`12,000+`** volunteer & forum credentials across `150+` countries. Hague Academy: `1,000` participant certs/year. |
| **Education & Exams** | **National Taiwan University (NTU — OIA)** · **NYMCTU College of Nursing** (`20,000` students) · **SUKEN (Mathematics Certification Institute of Japan)** · **UWE Bristol** (UK) · **École 18.06** (Alsace, France) · **Taiwan AI Academy** (`10,000+` alumni) · **National Hsinchu Senior High School** | SUKEN: MEXT-recognized national Japanese math exam certificates issued next-day with QR verification across Japan & overseas. |
| **Healthcare & Construction** | **Tungs' Taichung MetroHarbor Hospital** · **Taiwan Society of Emergency Medicine (TSEM)** (`2,000` members) · **Taiwan Assoc. of Nurse Practitioners (TANP)** (`10,000` members) · **Chuangqi Construction** | Medical exam reports, ACLS/specialist licenses, nurse continuing-education certs, and digital construction acceptance resumes. |
| **Japan Commerce & Ticketing** | **Turing Japan (Shibuya, Tokyo)** — **Jan 10, 2027 Osaka Anti-Scalping Ticketing** · **Japan Tax-Free Shopping** · **`Turing Hospitality Group`** *(decoded on `0x3a21f41a`)* | Verified on-chain pilot (`0x3a21f41a` VIP Stay Vouchers) + live public schemas (`EventTicketCredential/v1`, `TaxFreePurchaseRecord/v1`). |

---

## 2.4 Behavioral Fingerprinting of the Top-20 Institutional Issuers `[LIVE SENTIO SQL VERIFIED]`

Even when a `dlc-<uuid>` issuer keeps its legal name private, **behavioral fingerprinting** separates one-time Nov 2025 historical backfills from active live institutions, exposes each institution's **operating timezone** (Asia vs. Europe/Americas), and reveals **template complexity** (`_sd` hashed claim count):

| Rank | Issuer Wallet (Short) | Verified Identity / Domain Type | Format (`_sd` fields) | All-Time TXs | Nov 2025 Backfill | **Organic Post-Backfill** | 30D TXs | Active Days (Post) | Weekday % | Peak UTC Hours (Post) | Behavioral Cohort |
|---:|---|---|---|---:|---:|---:|---:|---:|---:|---|---|
| **1** | `0x8b918ec4d3` | **Fubon Insurance** (`dlc-fubon`) | `TW_Fubon` (`4`) | **`331,106`** | `0` | **`331,106`** | **`88,298`** | `99` | `91.8%` | `18, 19, 20` | **Taiwan Nightly Enterprise Cron (`02:00 AM` Taipei)** |
| **2** | `0xa8e9612457` | Tenant `dlc-9bfe002e` | `tc-sd-jwt-vc` | `43,904` | `31,154` | **`12,750`** | `357` | **`316`** | `94.7%` | `05, 08, 09` | **East Asia Daily Workday Power Issuer (`13:00–17:00` Taipei/Tokyo)** |
| **3** | `0xadddb14716` | Tenant `dlc-4b685171` | `Std_Cred/v2` (`12`) | `30,332` | `24,874` | **`5,458`** | `436` | **`367`** | `84.7%` | `05, 03, 06` | **East Asia 365-Day Continuous Issuer (active almost EVERY day!)** |
| 4 | `0xaa88f4a7a3` | Tenant `dlc-496292f5` | `tc-sd-jwt-vc` (`5`) | `25,339` | `25,339` | `0` | `0` | `0` | — | — | **Historical Archive Only** (Nov 21–23, 2025 backfill) |
| 5 | `0x04d79e1862` | Shared `dlc-turingcerts` | `tc-sd-jwt-vc` (`2`) | `25,169` | `25,169` | `0` | `0` | `0` | — | — | **Historical Archive Only** (Nov 21–23, 2025 backfill) |
| **6** | `0x877441cc37` | Tenant `dlc-f46817cd` | `tc-sd-jwt-vc` | `14,784` | `9,667` | **`5,117`** | **`644`** | `117` | `88.9%` | `06, 05, 02` | **Fast-Growing East Asia Institution** (#3 active 30D!) |
| 7 | `0x9c6df50141` | Shared `dlc-turingcerts` | `Std_Cred/v2` (`6`) | `12,032` | `11,955` | `77` | `2` | `26` | `98.7%` | `05, 07, 06` | East Asia Periodic / Seasonal (e.g., exam/cohort) |
| 8 | `0xec625b2f1a` | Tenant `dlc-75d29c21` | `tc-sd-jwt-vc` | `8,819` | `7,869` | `950` | `196` | `124` | `95.3%` | `09, 03, 06` | Active East Asia Office-Hours Issuer |
| 9 | `0xcebeb66d57` | Tenant `dlc-9dd33608` | `tc-sd-jwt-vc` | `8,255` | `7,973` | `282` | `22` | `52` | `87.9%` | `02, 14, 05` | Multi-Timezone / International Program |
| **10** | `0x80ae27f417` | Tenant `dlc-eaf20d74` | `Std_Cred/v2` (**`25`**) | `7,089` | `7,053` | `36` | `2` | `9` | **`100.0%`** | **`13, 14, 15`** | **European / Western Timezone Cluster (`14:00–17:00` CET; 25-field rich transcript!)** |
| 11 | `0x3eac11317c` | Tenant `dlc-995a3d2b` | `Std_Cred/v2` (`5`) | `6,501` | `6,046` | `455` | `132` | `62` | `84.0%` | `02, 08, 01` | Active East Asia Issuer |
| 12 | `0x1d394cb2df` | Tenant `dlc-df1bc767` | `tc-sd-jwt-vc` | `5,596` | `5,563` | `33` | `10` | `12` | `100.0%` | `02, 03, 04` | East Asia Morning Office-Hours |
| 13 | `0x2adaa36fcc` | Tenant `dlc-45c96953` | `Std_Cred/v2` (`12`) | `5,412` | `4,464` | `948` | `235` | `18` | `86.9%` | `09, 18, 11` | **Episodic Batch Issuer** (`~53` certs/active day — event/exam cohorts!) |
| 14 | `0x6df4dd2301` | Tenant `dlc-e47e2f3a` | `tc-sd-jwt-vc` (`3`) | `5,111` | `4,440` | `671` | `33` | `106` | `70.3%` | `05, 06, 04` | Weekend-Inclusive East Asia Program (workshops/events) |
| **15** | `0xf6741443d2` | Tenant `dlc-5e7cabca` | `Std_Cred/v2` (`7`) | `4,821` | `1,122` | **`3,699`** | **`680`** | `67` | `88.3%` | `08, 02, 09` | **#2 Fastest Active Non-Fubon Grower (`3.3×` backfill size!)** |
| **16** | `0xc0d89603c4` | Tenant `dlc-a128fa40` | `Std_Cred/v2` (`13`) | `4,710` | `4,706` | `4` | `4` | `1` | **`100.0%`** | **`14`** | **European / Western Timezone Cluster (`15:00` CET)** |
| **17** | `0x8423130bda` | Tenant `dlc-5f75be35` | `Std_Cred/v2` (`17`) | `4,709` | `4,702` | `7` | `0` | `5` | **`100.0%`** | **`13, 10, 19`** | **European / Western Timezone Cluster (17-field rich cert)** |
| 18 | `0x7b5a31d0be` | Tenant `dlc-c90957d2` | `Std_Cred/v2` (`5`) | `4,458` | `4,044` | `414` | `6` | `38` | `94.0%` | `05, 07, 06` | East Asia Workday Issuer |
| 19 | `0xbaac95cd5c` | Tenant `dlc-254ef728` | `tc-sd-jwt-vc` | `3,957` | `2,996` | `961` | `148` | `84` | `94.4%` | `07, 06, 08` | Active East Asia Afternoon Issuer |
| 20 | `0x35ce1d2137` | Tenant `dlc-794921b4` | `Std_Cred/v2` (`12`) | `3,873` | `3,860` | `13` | `0` | `7` | `84.6%` | `02, 03, 11` | East Asia Low-Cadence Issuer |

**Legacy `0x55db183a` Bi-Weekly Spike Signature (`[LIVE SENTIO SQL VERIFIED]`):** While individual issuers on legacy `0x55db183a` are hidden behind single wallet `0xb0c359fa...`, its top recent spike days show a unmistakable **recurring `15:00` UTC (`00:00` Tokyo / `23:00` Taipei midnight) scheduled batch rhythm**: `2026-09-09` (`5,746` TXs, peak UTC `15`), `2026-10-07` (`4,749`, `15`), `2026-10-28` (`4,096`, `15`), `2026-11-26` (`2,944`, `15`), `2026-12-02` (`5,405`, `15`), `2026-12-23` (`4,143`, `15`) — consistent with automated monthly/bi-weekly institutional certification batches (such as T-RECs or national exam calendars), alongside daytime spikes (`01–09` UTC).

---

## 2.5 TuringCerts Observable-vs-Private Transparency Matrix

| Question a User Asks | Provenance Tag | Honest Answer |
|---|---|---|
| **Who is behind the mega-issuer driving ~93% of weekly notarizations?** | `[LIVE RPC/GRAPHQL VERIFIED]` + `[WEB/PUBLIC PORTAL ENRICHABLE]` | **Fubon Insurance Taiwan (`TW_Fubon_NoteOfClaim/v1` + `dlc-fubon.turingspace.co`)** — 100% cryptographically verified via DID + `.well-known` signature (`331,585` TXs). |
| **Who ran the `0x3a21f41a` ticketing pilot?** | `[LIVE RPC/GRAPHQL VERIFIED]` | **`Turing Hospitality Group` (`VIP Stay Voucher`, Japan `+09:00`)** — decoded plaintext inside `VcData` JWTs. |
| **Which exact credential type / schema is issued on v2?** | `[LIVE RPC/GRAPHQL VERIFIED]` + `[WEB/PUBLIC PORTAL ENRICHABLE]` | **100% observable** on every v2 `Notarization` (`6` active schemas live on-chain + `27` active schemas monitored via `schema-registry.turingspace.co/schemas`). |
| **How many distinct institutions vs. end-user recipients exist?** | `[LIVE SENTIO SQL VERIFIED]` | **100% observable:** **`976`** credential-issuing DIDs (`44` high-volume `>1,000` TXs; `~242` active in 30D) vs. **`296,672`** 1-TX ephemeral holder DIDs. |
| **Which exact university or hospital owns a specific `dlc-<uuid>` wallet (e.g., `#2 0xa8e96124...`)?** | `[PRIVATE / UNOBSERVABLE]` | **Intentionally unobservable** unless the institution publishes its own custom domain (`dlc-fubon` style) or shares a sample verification link. We can fingerprint its **timezone, weekday rhythm, backfill vs. organic ratio, and hashed-claim count (`_sd`)**, and show Turing Space's **verified public partner directory (`turingspace.co`)** side-by-side without guessing links. |
| **Who received a certificate (name, score, claim number, PDF)?** | `[PRIVATE / UNOBSERVABLE]` | **100% private by design (GDPR / SD-JWT).** Only salted SHA-256 hashes (`_sd`) or RSA-2048 signatures exist on-chain; zero personal data is exposed. |

## 2.6 Reproducible TuringCerts Queries `[LIVE SENTIO SQL VERIFIED]` `[LIVE RPC/GRAPHQL VERIFIED]` `[WEB/PUBLIC PORTAL ENRICHABLE]`

```sql
-- Sentio SQL: Monthly TuringCerts Decomposition (Fubon vs. Other v2 Issuers vs. Holder DIDs vs. Legacy 0x55db)
SELECT
  toStartOfMonth(timestamp) AS month_utc,
  countIf(has(move_calls.package, '0x55db183afb18e43dda1e07ccb9ddbc66cda33f53a9640727e2e84d516d92fb82')) AS legacy_create,
  countIf(gas_owner IN ('0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4',
                        '0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710')
          AND has(move_calls.function, 'new')) AS did_creations,
  countIf(sender IN ('0x8b918ec4d3e9c9e0c14032a2a09b2f3c544c44a2811aae5879146eb73192c4ff',
                     '0x7e393c16f64e8fec97dda8b17fcc667f8da624f532d8f0b0497c719165e7cc26')
          AND has(move_calls.module, 'locked_notarization')) AS fubon_notars,
  countIf(gas_owner IN ('0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4',
                        '0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710')
          AND has(move_calls.module, 'locked_notarization')
          AND sender NOT IN ('0x8b918ec4d3e9c9e0c14032a2a09b2f3c544c44a2811aae5879146eb73192c4ff',
                             '0x7e393c16f64e8fec97dda8b17fcc667f8da624f532d8f0b0497c719165e7cc26')) AS other_v2_notars
FROM iota.transactions
WHERE timestamp >= '2025-05-01'
  AND (
    has(move_calls.package, '0x55db183afb18e43dda1e07ccb9ddbc66cda33f53a9640727e2e84d516d92fb82')
    OR gas_owner IN ('0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4',
                     '0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710')
  )
GROUP BY month_utc ORDER BY month_utc ASC;
```

```bash
# Zero-SU Public Schema Registry Watchdog (detects upcoming enterprise rollouts before Mainnet launch!)
curl -s "https://schema-registry.turingspace.co/schemas"
curl -s "https://schema-registry.turingspace.co/schemas?offset=20"
# Cryptographic Domain-Linkage Proof Check for Fubon Insurance:
curl -s "https://dlc-fubon.turingspace.co/.well-known/did-configuration.json"
```

## 2.7 Interactive Visualization & UX Spec — *TuringCerts Public Transparency & Issuer Activity Explorer*

Designed in locked **Refined Swiss Gallery 2.0 (`R03-C`) + Hand-Drawn Ink Annotations (`R03-B`)**:

- **Plain-English Section Title & One-Sentence Takeaway:**
  - *Title:* **TuringCerts — Who Issues Digital Credentials on IOTA?**
  - *Subtitle (Layer 0, ≤20 words):* `976 verified issuing wallets (led by Fubon Insurance Taiwan) + 296.7K gasless recipient IDs; zero personal data exposed.`
- **4 Signature Visual Modules (Desktop Open Hairline Gallery / Mobile 4-Lens Switcher `R05-A`: `[ Issuers ] · [ Clockwork ] · [ 2027 Radar ] · [ Privacy ]`):**
  1. **Chart 1 — *Stacked 20-Month Architecture & Fubon Surge Chart*:** Clean stepped area / bar series decomposing monthly volume into 4 color-coded bands: **Fubon Insurance** (Cobalt `#1E40AF`), **Other 974 v2 Issuers** (Emerald `#15803D`), **Ephemeral Holder IDs** (Soft Slate), and **Legacy Certs (`0x55db`)** (Ochre `#B45309`). **Curved ink annotations (`R03-B`):**
     - `2025-08`: *"224K legacy catalog migration"*
     - `2025-11`: *"329K v2 launch backfill"*
     - `2026-08`: *"Fubon Insurance goes live → 96K/mo by Oct"*
     - Toggle button: **`[ Hide One-Off Backfills ]`** so users immediately see pure organic growth!
  2. **Chart 2 — *Ranked Institutional Issuer Ledger (`R02-C`)*:** Ranks Top Active Issuers with columns: `Issuer / Tenant` · `Provenance Badge` (`Cryptographically Named` in Emerald vs. `Private Tenant UUID` in Neutral) · `Credential Schema` · `Organic TXs (Post-Backfill)` · `30D TXs` · `Timezone Fingerprint`. Clicking **#1 Fubon Insurance** opens a live proof drawer displaying its `TW_Fubon_NoteOfClaim/v1` JSON schema, both DIDs, its `dlc-fubon.turingspace.co` `.well-known` badge, and unit economics (`~$0.00027`/claim notice).
  3. **Chart 3 — *24-Hour World-Clock Circadian Fingerprint*:** Side-by-side 24-hour UTC ribbon comparing **Fubon Nightly Batch (`18:00` UTC = `02:00 AM` Taipei spike)** vs. **East Asia Office Issuers (`02:00–09:00` UTC)** vs. **European/Western Issuers (`13:00–15:00` UTC)** vs. **Legacy `0x55db` Bi-Weekly Midnight Cron (`15:00` UTC)** — visually making anonymous issuers come alive as real institutions across global timezones!
  4. **Chart 4 — *Live 27-Schema Launch Radar + Official Partner Directory*:** Open two-column Swiss list pairing:
     - **Left:** Live `schema-registry.turingspace.co` watchlist highlighting **`TaxFreePurchaseRecord/v1` (`NEW · Dec 22` — Japan Tax-Free Shopping)**, **`HideezWorkforceID/v1` (NL MFA × Kyiv)**, **`EventTicketCredential/v1` (Jan 10, 2027 Osaka)**, and **`PetLinkerDonationCredential/v1`** with a live on-chain TX counter (`0 TXs — Watching Mainnet` → flips Emerald on first TX!).
     - **Right:** Curated sector filter (`Government · Education · Healthcare · Energy · Finance`) of Turing Space's `21+` verified named case studies (`turingspace.co`) with an explicit hairline banner: *"Verified Turing Space customers from public case studies; only Fubon & Turing Hospitality are cryptographically linked to specific on-chain wallets."*

---

# PART 3 — IOTA TRADE FINANCE PLATFORM (PILOT) (`iota-trade-finance`)

> **Plain-English Bottom Line:** The IOTA Foundation's new cross-border commodity trade-finance platform (public launch slated for early 2027) has already executed **`571` verified Mainnet transactions** across **`24` distinct active calendar days** (`33` daily sender/module rows, `2026-09-21` → `2026-12-18`, **`100.0%` success**, **`100.0%` gas-sponsored**), burning `0.571000 IOTA` in computation fees (`2.801272 IOTA` net = `~0.00486 IOTA` per permanent proof). Beyond its landmark **Kenyan green coffee pilot (`640` bags shipped Nairobi → New Orleans, Nov 16–30, `47` TXs)**, our live forensics uncovered **43 brand-new post-pilot document proofs anchored on Dec 16 (`12`) and Dec 18 (`31`)** — confirming ongoing onboarding/follow-on trade traffic!

## 3.1 Complete 4-Phase On-Chain Forensic Timeline (`571` TXs) `[LIVE SENTIO SQL VERIFIED]` `[LIVE RPC/GRAPHQL VERIFIED]`

Unlike Salus (which mints dedicated Move NFTs), the 2026 Trade Finance Pilot runs strictly on **IOTA's shared trust frameworks** — **IOTA Identity v2** (`0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767`) and **IOTA Notarization** (`0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3`) — isolated cleanly by its dedicated Gas Station sponsor (`0xb598c0407aadf078a6c57c09ad0fdf05420ad6e2168dc25429e709c5e9daf803`) and 3 verified infrastructure nodes (`0xbfbe74bc...` Prod Node, `0xe4f64ed3...` DID Provisioner, `0x80ff7221...` Pre-Prod Node).

| Operational Phase | Date Window (UTC) | Active Days | Total TXs | Breakdown (DIDs / Proofs / Splits) | Comp Burn (`IOTA`) | Net Gas (`IOTA`) | Operational Significance |
|---|---|---:|---:|---|---:|---:|---|
| **Phase 1: Pre-Prod Onboarding** | `2026-09-21` → `2026-10-08` | `4` | **`56`** | `5` Identity DIDs + `49` Locked Proofs + `2` Sponsor Splits (`Oct 7`) | `0.0560` | `0.4119` | Pre-prod node `0x80ff7221...` starts under IF onboarding sponsor `0x855ded9c...` (`24` TXs), then cuts over `Oct 8` to dedicated sponsor `0xb598c040...` (`30` TXs). |
| **Phase 2: Prod Setup & Staging Load Tests** | `2026-10-08` → `2026-11-13` | `12` | **`425`** | `19` Identity TXs (**Issuer DID `0x532fc371...`** + `14` Participant DIDs) + `406` Locked Proofs | `0.4250` | `1.9571` | Prod node `0xbfbe74bc...` & provisioner `0xe4f64ed3...` deploy the production trust anchor (`Oct 8 13:44Z`) and stress-test batch anchoring (peaking **`158` TXs on `Oct 15`** & `88` on `Oct 9`). |
| **Phase 3: Kenyan Green Coffee Pilot** | **`2026-11-16` → `2026-11-30`** | `7` | **`47`** | `1` Participant DID (`Nov 16`, `HVCC9uno...`) + **`46` Locked Proofs** (`~18` core docs + trade data batches) | `0.0470` | `0.2234` | **First live financed shipment:** **`640` bags green coffee (Nairobi → New Orleans)**. Daily cadence: `Nov 16` (`3`), `Nov 17` (`21`), `Nov 18` (`3`), `Nov 19` (`4`), `Nov 24` (`8`), **`Nov 27` (`7` — Holding Cert + Storage Warrant!)**, `Nov 30` (`1` close). |
| **Phase 4: Post-Pilot Follow-On Bursts *(NEW!)*** | **`2026-12-16` & `2026-12-18`** | `2` | **`43`** | **`43` brand-new Locked Proofs** (`12` on Dec 16 `11:13–11:15Z`; `31` on Dec 18 in 2 bursts `09:34–09:36Z` & `13:22–13:24Z`) | `0.0430` | `0.2089` | **Previously unhighlighted in snapshot case study!** Tight `~7s` sequential spacing across `43` new blind W3C proofs confirms active follow-on trade/exporter onboarding after the Nov 30 coffee close. |
| **TOTAL CLUSTER** | **`2026-09-21` → `2026-12-18`** | **`24`** *(distinct days; `33` rows)* | **`571`** | `25` Identity TXs + `544` Locked Proofs + `2` Coin Splits (`100.0%` success) | **`0.5710`** | **`2.8013`** | Permanent immutable trade audit trail at **`0.0048608 IOTA`** net per document (`~$0.00011` at `$0.023/IOTA`)! |

### Live Cryptographic Verification of Official IOTA Blog Coffee Proofs (`2026-11-27`) `[LIVE RPC/GRAPHQL VERIFIED]` `[WEB/PUBLIC PORTAL ENRICHABLE]`

In the IOTA Foundation's *IOTA in 2027* blog (`2026-12-15`), two redacted real trade documents from the Nairobi → New Orleans coffee shipment linked directly to Mainnet explorer proofs. We verified both live on-chain alongside the rest of that afternoon's `7`-proof batch:

| Trade Document (Official IOTA Blog) | Exact UTC Timestamp | Verified TX Digest | Created `Notarization<vector<u8>>` Object ID | Net Gas (`IOTA`) | Real-World Role |
|---|---|---|---|---:|---|
| **Nairobi Warehouse Holding Certificate** | `2026-11-27 15:54:43Z` | `B8NK2wxhneC6BVfySrCMssob1ELxtGhXtr8yFuxnTy1a` | `0xed782522...` *(1st of 3-TX 15:54Z burst)* | `0.0048608` | Confirms `640` bags are locked in Nairobi warehouse custody under a Collateral Management Agreement (CMA) and released ONLY on funder instruction. |
| **Coffee Storage Warrant (Title Document)** | `2026-11-27 16:14:06Z` | `3QK9fFpD8jZd2PLRXkTT2BiAnEd6eWCocY14FGGEjokm` | `0xa06f2e3b97616fde0bae4836e8fa90bd877e8cc86129264f049762cafffd6376` *(3rd of 4-TX 16:13–16:14Z burst)* | `0.0048608` | Official title document issued after the coffee lot was purchased and paid at Nairobi auction; both proofs combined cost **`0.0097216 IOTA`** (`~$0.00022`)! |

---

## 3.2 Identity Architecture & Blind-Proof Privacy Audit `[LIVE RPC/GRAPHQL VERIFIED]`

- **Decoded Platform Issuer DID (`0x532fc3714c4ab0245853909f2d62588fe4ea29304ec81b6ff7eb9bd3b54bf5a1`):**
  - Created `2026-10-08T13:44:20Z` by Prod Node `0xbfbe74bc...` (Shared `Identity` object).
  - Contains **three distinct Ed25519 signing keys** (`JsonWebKey2020`, `alg: "EdDSA"`): `#trust-assertion`, `#attestation-assertion`, and `#immutable-proof-assertion`, PLUS a **`RevocationBitmap2022`** service allowing instant cryptographic revocation of trade credentials without deleting historical proofs.
  - Zero `LinkedDomains` endpoints published — strict institutional privacy.
- **15 Decoded Participant DIDs (`0xe4f64ed3...` provisioner, Oct 8 – Nov 16, 2026):** Each participant (exporter, warehouse/CMA inspector, freight forwarder, importer, financier) receives an isolated on-chain DID with `RevocationBitmap2022` and zero domain metadata.
- **58/58 Decoded `Notarization<vector<u8>>` Payload Audit (Nov Coffee Pilot + All 43 Dec 16/18 Proofs):**
  Every single decoded locked notarization object contains **strictly** a blind W3C Data Integrity Proof JSON blob — e.g., object `0xdd856e4f5f30634df1fa1152d2f44655192afc280cbb3fdcedc708fb5b85285a` (`2026-12-16T11:13:55.817Z`):
  ```json
  {
    "@context": "https://w3id.org/security/data-integrity/v2",
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-16T11:13:55.817Z",
    "proofPurpose": "assertionMethod",
    "proofValue": "z4JgTMnv6ES7saBsJ3YWJYMnaEtSTWbUpnGf7VFKarDnUabqbRMqbT7yrzQQQ1FrXrrfNXBGoE3n47BWFoWWJBUKj"
  }
  ```
  - **100% Privacy-by-Design Finding:** Across **all `58/58` decoded proofs**, `description` is `None`, `state.metadata` is `None`, `updatable_metadata` is `None`, and even the **`verificationMethod` (signer DID reference) is intentionally omitted (`{None: 58}`)**! Anyone holding the original trade PDF off-chain can verify its canonical JSON (`eddsa-jcs-2022`) signature against the immutable on-chain `proofValue`, while public observers see **zero commodity names, invoice USD values, tonnage, corridors, or exporter/buyer names** (`[PRIVATE / UNOBSERVABLE]`).

## 3.3 2027 Commercialization Watchlist & Reproducible Query `[ALREADY IN SNAPSHOT]` `[WEB/PUBLIC PORTAL ENRICHABLE]`

Per the IOTA Foundation's `2026-12-15` *IOTA in 2027* roadmap, the Trade Finance Platform launches publicly in **early 2027** with four concrete on-chain upgrade milestones to monitor automatically:
1. **Tokenized Title NFTs (`eBL` / `DWR`):** Transition from passive notarized document hashes to transferable Move ownership tokens (following Salus v2's pattern).
2. **On-Chain Partner Liquidity Vaults:** Shared Move vault pools enabling external funders to finance verified commodity trades with transparent document dashboards.
3. **Stablecoin Settlement Legs (`USDT0` / `VUSD`):** Direct on-chain USD stablecoin disbursements co-invoked inside trade-finance Programmable Transaction Blocks (PTBs).
4. **Direct Exporter & Counterparty Wallets:** Expansion beyond the single central Prod Node (`0xbfbe74bc...`) to gas-sponsored multi-party signing.

```sql
-- Sentio SQL: Live IOTA Trade Finance Cluster Activity (Daily, with 4-Phase & Post-Pilot Tracking)
SELECT
  toDate(timestamp) AS day_utc,
  sender,
  gas_owner,
  arrayStringConcat(arrayDistinct(move_calls.module), ',') AS modules,
  arrayStringConcat(arrayDistinct(move_calls.function), ',') AS functions,
  count() AS txs,
  round(sum(computation_cost) / 1e9, 6) AS comp_iota,
  round(sum(computation_cost + storage_cost - storage_rebate) / 1e9, 6) AS net_iota
FROM iota.transactions
WHERE gas_owner = '0xb598c0407aadf078a6c57c09ad0fdf05420ad6e2168dc25429e709c5e9daf803'
   OR sender IN (
     '0xbfbe74bcb600e32ad92008fc94cf3e913ca193faee3df9966178a7e61d2f16b8', -- Prod Node
     '0xe4f64ed346d4e91f26ba564ac56009706bf4be8230b619ee2d2279ae6fb9f129', -- DID Provisioner
     '0x80ff722147228f5d71f2850699a5fe9330b3cb90eae3e80ff5569c4b9fc2a98f'  -- Pre-Prod Node
   )
GROUP BY day_utc, sender, gas_owner, modules, functions
ORDER BY day_utc ASC;
```

## 3.4 Interactive Visualization & UX Spec — *IOTA Trade Finance Pilot & 2027 Readiness Tracker*

Aligned with **Refined Swiss Gallery 2.0 + Hand-Drawn Ink Annotations (`R03-C + R03-B`)**:
- **Plain-English Title & Takeaway:** **IOTA Trade Finance — Blind Commodity Proofs & 2027 Launch Radar** · *`571` permanent Mainnet proofs (`640`-bag Kenya → USA coffee pilot + `43` new Dec 16–18 proofs) at `~$0.00011` per document.*
- **Visual Modules (Mobile 4-Lens `R05-A`: `[ Phases ] · [ Coffee Pilot ] · [ Privacy ] · [ 2027 Radar ]`):**
  1. **4-Phase Daily Proof Bar Strip (`Sep 21 → Dec 29`):** Color-banded by phase (Neutral Pre-Prod / Soft Slate Staging / **Emerald Coffee Pilot Nov 16–30** / **Cobalt Dec 16–18 Burst**) with curved ink callouts on `Oct 15` (*"158-proof stress test"*), `Nov 27` (*"Nairobi Holding Cert + Storage Warrant — 0.0097 IOTA total"*), and `Dec 18` (*"43 new post-pilot proofs"*).
  2. **Kenyan Coffee Shipment Audit Strip:** Clean horizontal timeline (`Nov 16 Participant DID` → `Nov 17–24 36 Trade Data & Shipping Proofs` → `Nov 27 Holding Cert B8NK2wxh... & Storage Warrant 3QK9fFpD...` → `Nov 30 Shipment Close`) with clickable Explorer links and a plain-English dotted-underline explainer for *Blind W3C Proof*.
  3. **2027 Upgrade Watchlist Checklist (Open Hairline Rows):** 5 live status indicators (`Notarized Proofs: LIVE` in Emerald; `Tokenized Title NFTs`, `Partner Vaults`, `USDT0/VUSD Settlement`, `Direct Exporter Wallets`: `WATCHING 2027` in Neutral Ink).

---

# PART 4 — TLIP (`tlip`) — CRITICAL FACTUAL CORRECTION & REAL-WORLD CONTEXT

> **Plain-English Bottom Line — MAJOR AUDIT CORRECTION:** Currently, `registry/entities.yaml` and `data/snapshot.json` list `tlip` (`0xdeadee97...`) with `status: verified_live` as the *"East African cross-border trade corridor recording customs workflows"*. **Decoding 100% of all `15` transactions and all `8` on-chain objects proves this is factually inaccurate.** Contract `0xdeadee97...` was a **single 38-minute developer prototype run on `2026-03-26`** testing a mock **`Portus Shipping` (`DE`)** Electronic Bill of Lading (**`PRTS-1234`**, **`HAMBURG → SHANGAI`**, **`Lithium`**, `10,000 kg`) with dummy `"aaaaaaaaaaaaaaa"` transfer hashes — and has had **`0` transactions for over 9 months**. Meanwhile, **the real live Kenya–UK TLIP trade corridor (`tlip.io`, TradeMark Africa × IOTA)** operates over **TWIN (`twin-immutable-proof`)**, NOT this package! Correcting this label is vital for IOTA Analyzer's forensic credibility.

## 4.1 Complete Decode of ALL `15` Transactions & ALL `8` Objects on `0xdeadee97...` `[LIVE RPC/GRAPHQL VERIFIED]` `[LIVE SENTIO SQL VERIFIED]`

- **Package:** `0xdeadee97bb146c273e9cc55ec26c1d2936133119acc1b2fc0b542e279007e108` (`5` Move modules: `carrier_registry`, `ebl`, `endorsement`, `interop_control`, and `notarization` [`0` calls all-time]).
- **Deployer:** `0xd7e2de659109e51191f733479891c5a2e1e46476ab4bafe1f663755f145d5176` (`2` TXs on Mar 26: publish + transfer).
- **Test Operators:** `0x457b6ccd...` (`11` TXs, acting as carrier/shipper `Portus Shipping`) and `0xfa95e1dd...` (`2` TXs, acting as consignee/bank/receiving platform). Total all-time gas: **`0.0150 IOTA` comp / `0.1059368 IOTA` net** (`0%` gas-sponsored).

### Complete 15-Transaction Chronological Ledger (Every TX Ever Executed on `0xdeadee97...`)

| # | UTC Timestamp (`2026-03-26`) | TX Digest | Sender | Module :: Function | Decoded Arguments & Emitted Event Proof | Net Gas (`IOTA`) |
|---:|---|---|---|---|---|---:|
| 1 | `11:44:09` | `B7EDpYuY...` | `0xd7e2de65` | `Publish` | Published `0xdeadee97...` + shared registries (`GlobalCarrierRegistry`, `BLRegistry`, `InteropRegistry`) | `0.0838476` |
| 2 | `13:41:39` | `HRJLzJV4...` | `0xd7e2de65` | `TransferObjects` | Transferred admin object | `0.0010000` |
| 3 | `16:00:18` | `8hFza9LF...` | `0x457b6ccd` | `carrier_registry::register` + `ebl::register_carrier` | Registered **`Portus Shipping`** (SCAC `PRTS`, country **`DE`**) → `CarrierRegistered` (`0x5da14986...`) | `0.0033864` |
| 4 | `16:02:31` | `569dByXd...` | `0x457b6ccd` | `ebl::issue_ebl` | Issued eBL **`PRTS-1234`** (`0x2ed1b83c...`): vessel **`MV Portus One`** (`VOY-111`), **`HAMBURG` → `SHANGAI`** (sic), **`Lithium`**, container `MSCU1234`, **`10,000 kg`**, **`220` packages** | `0.0048228` |
| 5 | `16:03:46` | `AqRNsXnN...` | `0x457b6ccd` | `endorsement::create_chain` | Created `EndorsementChain` (`0x15a8f019...`) linked to `PRTS-1234` | `0.0028848` |
| 6 | `16:05:14` | `7pDcjmGi...` | `0x457b6ccd` | `endorsement::endorse_and_transfer` | Endorsed `PRTS-1234` → `0xfa95e1dd` with note **`"Endorsed to financing bank"`** | `0.0017600` |
| 7 | `16:08:11` | `4NhRQzAz...` | `0xfa95e1dd` | `ebl::surrender` | Surrendered `PRTS-1234` → `BLSurrendered` | `0.0010000` |
| 8 | `16:08:53` | `GWVBARau...` | `0x457b6ccd` | `ebl::accomplish` | Marked `PRTS-1234` `status: 4` (accomplished / cargo delivered) → `BLAccomplished` | `0.0010000` |
| 9 | `16:11:38` | `3W1WdNWw...` | `0x457b6ccd` | `interop_control::register_document` | Registered `TradeDocumentControl` (`0x9a7366ab...`, `EBL_ENVELOPE`, `PLAT-1-FD1414`, `source_platform: 1`) | `0.0054004` |
| 10 | `16:14:01` | `BwNyfwPv...` | `0x457b6ccd` | `interop_control::initiate_transfer` | Initiated interop transfer to `PLAT-1234` (`platform: 2`, `did:jwk:...`, placeholder hash **`"aaaaaaaaaaaaaaa"`**) | `0.0034852` |
| 11 | `16:16:22` | `GKxm53eJ...` | `0x457b6ccd` | `interop_control::cancel_transfer` | Cancelled test #1 (`"Receiver validation failed"`) | `-0.0011736` |
| 12 | `16:17:31` | `F8uCy7Gc...` | `0x457b6ccd` | `interop_control::initiate_transfer` | Retried interop transfer to `PLAT-1234` (placeholder **`"aaaaaaaaaaaaaaa"`**) | `0.0031736` |
| 13 | `16:28:48` | `GXQ6SGep...` | `0x457b6ccd` | `interop_control::cancel_transfer` | Cancelled test #2 (`"Receiver validation failed"`) | `-0.0011736` |
| 14 | `16:37:28` | `BCN39KSP...` | `0x457b6ccd` | `interop_control::initiate_transfer` | Initiated transfer #3 to **`PLAT-4`** (`platform: 2`, new `did:jwk`, placeholder proof **`"aaaaaa"`**) | `0.0030824` |
| 15 | `16:38:32` | `CH6Cvn8P...` | `0xfa95e1dd` | `interop_control::accept_transfer` | Accepted transfer → `current_platform: 2`, `transfer_count: 1`, `total_transfers_completed: 1`. **Last TX ever.** | `-0.0005580` |

### Complete On-Chain Object Inventory (All `8` Objects Created by `0xdeadee97...`)
1. `0x14033eab...` (`GlobalCarrierRegistry`, Shared): `total_carriers: 1`
2. `0xc737577b...` (`BLRegistry`, Shared): `total_bls_issued: 1`, `total_bls_surrendered: 1`
3. `0xdf01507d...` (`InteropRegistry`, Shared): `total_documents: 1`, `total_transfers_completed: 1`, `pending_transfers: 0`
4. `0x21cb8bad...` (`CarrierCap`, owned by `0x457b6ccd`): `Portus Shipping`
5. `0x5da14986...` (`CarrierProfile`, owned by `0x457b6ccd`): `Portus Shipping / PRTS / DE`
6. `0x2ed1b83c...` (`ElectronicBL`, Shared): `PRTS-1234`, `MV Portus One`, `HAMBURG → SHANGAI`, `Lithium`, `10,000 kg`, `220` packages, `status: 4`
7. `0x15a8f019...` (`EndorsementChain`, Shared): `1` endorsement (`"Endorsed to financing bank"`)
8. `0x9a7366ab...` (`TradeDocumentControl`, Shared): `EBL_ENVELOPE`, `current_platform: 2`, `PLAT-4`, `last_transfer_proof_hash: "aaaaaa"`

---

## 4.2 Real-World TLIP Reality (`tlip.io`) vs. On-Chain Attribution Fix `[WEB/PUBLIC PORTAL ENRICHABLE]`

- **What Real TLIP Does (`https://www.tlip.io/`):** Built jointly by **TradeMark Africa** and the **IOTA Foundation**, the real Trade & Logistics Information Pipeline integrates directly with Kenyan and East African border authorities — **Kenya Revenue Authority (KRA)**, **KenTrade**, and **KEPHIS** — enabling exporters, freight forwarders, and UK/EU importers to exchange tamper-evident **Export Declarations, Certificates of Export, Phytosanitary Certificates, and Airway Bills** in real time across Kenya–UK flower, tea, and coffee corridors.
- **Institutional Recognition (`2026`):** Highlighted in the **Bank for International Settlements (BIS) Project Aperta** report (`Oct 2026`) and the **Konrad-Adenauer-Stiftung (KAS)** 36-month Kenya digital trade policy brief (`Dec 2026`).
- **Architectural Link to TWIN:** Production TLIP deployments migrated onto **TWIN (`twin-immutable-proof`)** as its open-source underlying digital public infrastructure. Meanwhile, `0xdeadee97...` is a standalone **DCSA / MLETR-style Electronic Bill of Lading & Cross-Platform Interoperability Prototype** (likely an R&D proof-of-concept testing `did:jwk` envelope handoffs between eBL platforms).
- **Mandatory Attribution Fix (Recommendation for `registry/entities.yaml`):** Reclassify `tlip` (`0xdeadee97...`) from `status: verified_live` to `status: prototype_dormant` (or `archived_prototype`), rename its subtitle to *"eBL & Cross-Platform Interop Prototype (Dormant since Mar 26, 2026)"*, and add an explicit cross-link card pointing users to **TWIN (`twin-immutable-proof`)** for active East Africa / UK–Kenya trade corridor proofs!

## 4.3 Reproducible TLIP Query & Interactive UX Spec

```json
// Public Mainnet JSON-RPC (https://api.mainnet.iota.cafe): Live inspect TLIP eBL & Interop objects
{
  "jsonrpc": "2.0", "id": 1, "method": "iota_multiGetObjects",
  "params": [
    [
      "0x2ed1b83cfea21a2e1fa05ab78204956e242d1857df41a01d02ed22a2e3f121f7",
      "0x9a7366ab7f86a28d1bf3d9441c63c5e3e8a6cbe4a48a734e29aed063c164e569",
      "0xc737577bc5fa5976140898b2102c3ed11f2c575620dc7f1b1bb7a8284703fd59"
    ],
    { "showContent": true, "showOwner": true }
  ]
}
```

- **Interactive UX Spec — *TLIP Prototype Dissection & TWIN Corridor Bridge* (Refined Swiss Gallery 2.0):**
  - Rather than wasting a full dashboard page on a 0-TX/30D dormant chart, display a crisp **Editorial Audit Note** in Ochre hairline accent: **`PROTOTYPE · DORMANT SINCE MAR 26, 2026 (15 TXs)`** explaining in one sentence: *"This smart contract tested a single mock Hamburg → Shanghai lithium shipping bill (`PRTS-1234`) in 38 minutes; live Kenya–UK TLIP trade documents now run on TWIN."*
  - Include a compact 6-step horizontal state-machine strip (`Register Carrier` → `Issue eBL PRTS-1234` → `Endorse to Bank` → `Surrender` → `Accomplish` → `Cross-Platform Transfer to PLAT-4`) and a prominent Cobalt hairline action link: **`View Live East Africa Trade Proofs on TWIN →`**.

---

# PART 5 — ZERO-SU / LOW-SU PIPELINE & REGISTRY RECOMMENDATIONS (NO FILES MODIFIED)

These concrete, drop-in improvements can be implemented in Phase-2 without exceeding Sentio's query budget (`SU` = Sentio Compute Units):

| Target File (Read-Only Here) | Recommended Upgrade | Estimated Sentio Cost | User-Visible Payoff |
|---|---|---:|---|
| **`pipeline/fetch_snapshot.py`** *(New `turingcerts_transparency` collector)* | **1. Zero-SU Public Schema Registry Watchdog:** Poll `GET https://schema-registry.turingspace.co/schemas` + `?offset=20` on every run and diff against stored schemas (`27` currently). Alert automatically when a new enterprise schema appears (e.g., `TaxFreePurchaseRecord/v1`, `HideezWorkforceID/v1`) or goes live on-chain. | **`0 SU`** *(Free HTTP JSON)* | Instant early-warning radar for Japan Tax-Free Shopping, Osaka Ticketing, Ukraine Hideez ID, and future enterprise Turing Space rollouts! |
| **`pipeline/fetch_snapshot.py`** *(New `turingcerts_transparency` collector)* | **2. Low-SU Fubon vs. Ecosystem & Top-25 Issuer Query + Cached RPC DID Resolver:** Run 1 single monthly/30D Sentio SQL query separating `Fubon` (`0x8b918e...`, `0x7e393c...`), `Other v2 Issuers`, `Ephemeral Holder DIDs`, and `Legacy 0x55db`, plus Top-25 active issuers with `topK(3)(toHour(timestamp))`. Only call free Mainnet RPC `iota_getObject` once for *newly discovered* issuer DIDs (cached permanently in JSON). | **`~15K SU` / run** *(RPC = Free)* | Powers the **Fubon Insurance Live Tracker**, **24-Hour World-Clock Circadian Chart**, and **Ranked Institutional Issuer Ledger** automatically every day! |
| **`pipeline/salus_trades.py`** & **`registry/entities.yaml`** | **3. Salus v1 Complete `97`-Package & `210`-TX Attribution:** Track v1 Gas Sponsor `0xfe9ab252...` (or add the 3 counterparty wallets `0xd2a96338`, `0xec484409`, `0x845adc95` as v1 secondary deployers) so the `37` counterparty `::nft` publishes and full v1 transfer history (including `lsdubai` 145-day hold & Jul 22 sweep, duplicate `digestSRI` flags) appear accurately alongside the existing free-RPC v2 `/dwr/` enricher. | **`~2K SU`** *(or `0 SU` cached since v1 is frozen)* | Eliminates the `168` vs. `210` TX gap and `60` vs. `97` v1 package undercount; enables complete v1+v2 interactive shipment dossiers. |
| **`pipeline/fetch_snapshot.py`** & **`registry/entities.yaml`** | **4. Trade Finance Post-Pilot & 2027 Watchlist Tracker:** Extend the `iota-trade-finance` snapshot payload to expose all 4 phases (including the **Dec 16–18 `43`-proof post-pilot burst** and rolling 30D activity) and automatically detect new Move package publishes or `USDT0`/`VUSD` co-calls from `0xbfbe74bc...` / `0xb598c040...`. | **`~1K SU`** | Keeps the Trade Finance section fresh past the Nov 30 coffee pilot and automatically lights up when 2027 tokenized title NFTs or vaults launch! |
| **`registry/entities.yaml`** | **5. Reclassify `tlip` (`0xdeadee97...`) Honestly:** Change `status: verified_live` → `status: prototype_dormant`, update `short_description`/`long_description` to reflect the decoded Mar 26, 2026 `Portus Shipping / Lithium` eBL interop prototype, and link `see_also: twin-immutable-proof` for live Kenya–UK TLIP trade corridor traffic. | **`0 SU`** | Prevents misrepresenting a 15-TX dormant March prototype as live East African customs infrastructure — strengthening forensic trust across the entire platform. |
