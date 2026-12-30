# Deep Forensic Research Dossier 05 — Real-World Enterprise, Digital Product Passports, IoT, Healthcare & Science (10 Protocols)

**Date:** 2026-12-29 (Live On-Chain Probes up to `2026-12-29 13:30 UTC`; Snapshot Complete-Day Cutoff: `2026-12-28 UTC`)  
**Scope:** Exhaustive on-chain (`IOTA Mainnet JSON-RPC` at `https://api.mainnet.iota.cafe` + `Sentio ClickHouse SQL` analytics warehouse), official documentation, web endpoints, and X.com intelligence audit across **all 10 remaining Real-World protocols** on IOTA Mainnet (complementing standalone dossiers on `turingcerts`, `salus-platform`, `iota-trade-finance`, and `tlip`).  
**Visual Design Target:** User-locked Phase-1 aesthetic — **Refined Swiss Gallery 2.0** (pure `#FFFFFF` canvas, `0px` sharp geometry, hairline rules, zero closed card boxes, Sans editorial typography + tabular Monospace figures) + **hand-drawn/curved editorial ink chart annotations** + **Ranked Ledger** + **Dotted-Underline Rollover** (desktop hover card / mobile bottom-sheet explainer) + **Mobile 4-Lens Switcher**.

> **Plain-English Glossary of Core Technical Terms Used Throughout This Report**
> - **Move Package / ABI (Application Binary Interface):** A smart contract bundle deployed on IOTA Mainnet; its ABI is the public catalog of callable functions and data fields stored inside it.
> - **JSON-RPC (`https://api.mainnet.iota.cafe`):** A direct, free, read-only query interface to a public IOTA network node that returns live on-chain objects and transaction details at **0 SU** (zero paid database compute cost).
> - **Sentio SQL / SU (Compute Units):** Our historical blockchain SQL warehouse (`iota.transactions`, `iota.move_calls`, `iota.events`, `iota.balance_changes`), where queries consume a monthly Compute Unit (`SU`) budget.
> - **DID (Decentralized Identifier) & LinkedDomains:** A tamper-proof digital identity stored on IOTA (`did:iota:...`) that can point to a real organization's website (`https://.../.well-known/did-configuration.json`) for two-way cryptographic proof of ownership.
> - **Gas Sponsorship ("Gasless" Transactions):** An enterprise pattern where a dedicated sponsor wallet pays the tiny network transaction fee (typically `0.001 IOTA` computation + storage deposit) so doctors, exporters, or consumers never have to buy or hold IOTA tokens.
> - **Merkle Root:** A single 32-byte cryptographic fingerprint summarizing an entire batch of private records (such as sensor readings or laboratory files). Changing even one bit of any record changes the root, while keeping the raw data private off-chain.
> - **Shared Rails (`IOTA Notarization`, `IOTA Identity`, `IOTA Hierarchies`, `IOTA Audit Trails`):** Reusable IOTA Foundation framework contracts that multiple real-world organizations share instead of writing bespoke smart contracts from scratch.
> - **Unit Rule:** Every native IOTA amount in this dossier is expressed strictly in whole **`IOTA`** (`1 IOTA = 1,000,000,000` raw on-chain base units).

---

## Executive Summary & Cross-Protocol Forensic Matrix

Across these 10 real-world protocols, IOTA Mainnet hosts **over 22,600 verified organic enterprise, government, industrial, and scientific transactions**—almost all operating silently behind gas-sponsored backends or deterministic edge gateways rather than retail crypto wallets. Live object-level decoding on `2026-12-29` uncovered **three major findings that are completely invisible in current transaction-count snapshots**:

1. **Jumbo Block's Brand-New Second Mainnet Product (`jb-integrity`) Launched on Christmas Eve (Not Yet in `registry/entities.yaml`):** While inspecting Jumbo Block's `JB-ANCHOR-V1` IoT telemetry gateway (`100.0%` uptime across `37/37` complete UTC days), live Sentio event scans uncovered a newly published Move package — **`0x4f9f0020bd1f0df68fd36ece940ec081705243192d6c53cee3c7659a0109d7e3`** (`releases` module, deployed `2026-12-24 14:23:51 UTC` by a new third ZANNI GROUP wallet `0x1ac73188...`) — already anchoring **`20` signed website software releases** across `jumboblock.de`, `zanni.de`, and `jumboblockmusic.com`!
2. **Orobo's Entire 457-Passport Regulatory Ledger Is Readable Live at `0 SU`:** Orobo emits zero Move events, so transaction counts alone looked opaque. Walking the dynamic fields of Orobo's live `TraceabilityStore` (`0x206422a1...`) via free JSON-RPC decoded **all `457` unique Digital Product Passports (`572` immutable entries)**—revealing exact product sectors (`construction: 294`, `battery_passport: 83`, `food_beverages: 43`, `consumer_electronics: 12`, `fashion_apparel: 2`) and **regulatory-grade retention locks** (`10 years` for construction/batteries, `5 years` for apparel, `2 years` for food/beverages), with **100% of December 2026's 83-entry wave dedicated to `battery_passport`** ahead of the EU Battery Regulation's February 18, 2027 mandate.
3. **Critical Registry Misattribution on `bolt-earth-realfi` (`0x7110f3de...` Is Actually Dormant `ChargeFrog`, With Zero Post-Publish Transactions):** Reading the live bytecode and `CoinMetadata` of `0x7110f3de3ddd9621d27def0543c5bce0b16140322fce9e34fcd63170a64d56b9` proved that this package is **not India's Bolt.Earth EV charging network**—it is **`ChargeFrog`** (`"ChargeFrog BOLT Token"`, `"A green energy charging station powered by investors"`), a multi-chain hackathon prototype referencing UK/Malaysian sites (`Nottingham`, `Mount Austin`, `Majestic Labs`, `EcoMajestic`) whose deployer published the contract on `2026-01-16` and never called a single function afterward (`0` post-publish TXs). Meanwhile, the wallet holding `boltearth.iota` (`0x182f8940...`) has only executed domain renewals and coin transfers (`0` contract publishes).

### Master 10-Protocol Forensic Comparison Matrix

| # | Protocol ID & Real-World Domain | Dashboard Tier Recommendation | Snapshot TX (All / 30D) `[ALREADY IN SNAPSHOT]` | Last Active (UTC) | Gasless Share (30D) | Total Comp / Net Gas (`IOTA`) | Live RPC Deep-Decode Yield (`0 SU`) | Key Headline Forensic Discovery |
|---|---|---|---|---|---|---|---|---|
| **1** | **`twin-immutable-proof`** Global Cross-Border Digital Trade | **Tier 1 Flagship** | `16,600` / `1,817` | `2026-12-29 13:25` `[LIVE SENTIO SQL VERIFIED]` | `100.0%` | `16.60` / `86.7652 IOTA` (Era 2 sponsor) | Raw `DataIntegrityProof` JSON (`eddsa-jcs-2022`) + `70` Dec 24 DIDs w/ `RevocationBitmap2022` | **97.6% Mon–Fri customs rhythm**; `10,369` Era 2 proofs arrive in **`3,165` consignment bundles** (avg `3.28` docs/shipment); `0` commercial PII exposed on-chain. |
| **2** | **`orobo`** EU Digital Product Passports (TOTM Tech) | **Tier 1 Flagship** | `939` / `83` | `2026-12-21 02:00` | `100.0%` | `0.939` / `~3.24 IOTA` | **All `457` DPPs (`572` entries)** walked live from `TraceabilityStore` | Dec 2026 wave is **100% `battery_passport` (`83` entries, `3,652`-day lock)**; construction (`294`), food (`43`, `730`-day lock), fashion (`2`, `1,825`-day lock); verified LinkedDomains DIDs (`moovwave.com`, `ndara.io`). |
| **3** | **`jumbo-block`** KRITIS Stormwater Concrete IoT + Web Integrity | **Tier 1 Flagship** | `1,894` / `1,441` (`JB-ANCHOR-V1`) + **`20` new `jb-integrity`** | `2026-12-29 13:30` `[LIVE SENTIO SQL VERIFIED]` | `0.0%` (self-paid) | `1.894` / `1.894 IOTA` (exact `0.001`/TX!) | `Anchored` RFC 6962 Merkle roots + **new `jb-integrity` package `0x4f9f0020...`** | **`37/37` complete days (`100.0%` uptime)**; **`12,421` IoT uplinks** anchored with visible Nov 23 sensor upgrade (`2.5 -> 7` rec/anchor) & Dec 8 edge restart; **brand-new `jb-integrity` website release anchor live Dec 24!** |
| **4** | **`incucai-id`** Argentina National Organ-Transplant Healthcare | **Tier 1 Flagship** | `1,006` / `18` | `2026-12-26 21:38` | `100.0%` | `1.006` / `7.5112 IOTA` | Institutional DID + **25-Entity Provincial Federation + all 24 provincial DIDs** + C20 PDF hashes | Verified two-way PKI linkage to `firma.incucai.gov.ar`; **`667` healthcare DIDs** + **`290` C20 pre-transplant PDF notarizations**; zero patient PII on-chain; strict privacy tightening between Apr pilot & Dec prod. |
| **5** | **`siemens-sirius-dpp`** Industrial AAS Digital Checkbook Pilot (ifak × Siemens) | **Tier 2 Focused (Pilot)** | `61` / `4` (`46` AuditTrail events) | `2026-12-15 10:37` | `0.0%` (self-paid) | `0.061 IOTA` | **All `4` AuditTrails (`30` live records)** incl. all `10` SPS 2026 checkbook entries | Accounts for **100% of all `IOTA Audit Trails` mainnet traffic**; full W3C VC v2 + IDTA AAS `ServiceRecord` JSON decoded (Nuremberg, Magdeburg, Berlin, Paris, Siemens Czech `NST Trutnov`); honest pilot framing required. |
| **6** | **`objectid`** Product Digital Twins, MQTT & Document Trust (29 pkgs) | **Tier 2 Focused** | `1,731` / `42` | `2026-12-27 14:09` | `64.29%` (`27/42`) | `1.733` / `13.1539 IOTA` (sponsor) | Live `OIDObject`, `OIDDocument`, `OIDComponent`, `OIDEvent`, `SubscriptionAccount` | 29-package suite spans 4 tracks: (1) Aug–Sep `oid_twin` 5-min IoT burst (`1,279` TX), (2) Italian industrial twins (**ITWAY ICOY forklift**, **NXC automotive**), (3) live **`DLT.GREEN GmbH`** Austrian staking-report approvals (Dec 27), (4) dormant GS1 EPCIS Hub. |
| **7** | **`seedlot`** Lake Toba Specialty Coffee Provenance | **Tier 2 Dormant / Genesis** | `368` / `0` | `2026-04-21 07:29` | `100%` (historical) | `0.414 IOTA` (`24.7569 IOTA` sponsor bal) | **All `147` coffee lots** (`1,185 m` avg elevation, IPFS KML polygons) + **6 KTH farmer groups** | Complete April 2026 genesis onboarding of 6 named North Sumatra forest-farmer collectives & `@iota/hierarchies` federation (`laketoba.seedlot.io`), but **`0` harvests, `0` bags, `0` cupping scores, `0` USDC payouts** since Apr 21. |
| **8** | **`bolt-earth-realfi`** EV Charging RealFi (**Misattributed!**) | **Tier 3 Registry Fix / Watchlist** | `0` / `0` (post-publish) | `2026-01-16 12:43` (publish only) | `N/A` | `0.2012 IOTA` (publish only) | `CoinMetadata<BOLT>` = **`ChargeFrog BOLT Token`** + 4 dormant station wrappers | **Critical audit correction:** `0x7110f3de...` is **`ChargeFrog`** (not India's Bolt.Earth), with `0` post-publish calls and `0` BOLT supply. Re-label `ChargeFrog (Dormant)` and move genuine `Bolt.Earth` to watchlist. |
| **9** | **`greenqubyte`** Scientific Research Data Provenance | **Tier 2 Focused (Early Live)** | `14` / `3` | `2026-12-17 20:26` | `0.0%` (self-paid) | `0.014` / `0.0471 IOTA` (`239.89 IOTA` bal) | **All `13` permanent `Notarization` objects** (`4` training + `9` epoch roots) + `did:web` | Non-custodial client-side SHA-256 / Ed25519 Merkle rollups permanently locked until year 2106 (`0.003576 IOTA`/epoch); `did:web:greenqubyte.com` verified live; individual file count per epoch stays strictly private. |
| **10** | **`gleif-vlei`** Global Organizational Identity (vLEI × IOTA) | **Tier 3 Shared-Rail Watchlist** | `0` / `0` (untracked) | None on mainnet yet | `N/A` | `0 IOTA` | **100% census of `IOTA Hierarchies` (`5/5` accounted for)** + global event scan | **Zero GLEIF/vLEI objects or events exist on IOTA Mainnet today** (`4/5` Hierarchies belong to INCUCAI, `1/5` to Seedlot; all `35` keyword hits in `iota.events` are random hash/CID false positives). Ready for automated 5-trigger watch monitor. |

---

## Protocol 1 — `twin-immutable-proof` (TWIN: Trade Worldwide Information Network)

### 1.1 Real-World Story & Institutional Context
**What practically happens:** When an agricultural exporter in East Africa (for example, Kenyan cut-flower or tea shippers moving goods to the UK or EU) prepares an international consignment, customs brokers, phytosanitary inspectors, freight forwarders, and port authorities generate a bundle of trade documents—certificates of origin, packing lists, bills of lading, and sanitary clearances. **TWIN (Trade Worldwide Information Network)** stamps a cryptographic seal of every trade document onto IOTA Mainnet so border agencies in both countries can verify in milliseconds that a document has not been forged or altered in transit—without ever exposing confidential prices, buyer names, or customs manifests on a public blockchain.

- **Institutional Backing `[WEB/API ENRICHABLE]`:** Launched May 8, 2025 at the AfCFTA Digital Trade Forum in Lusaka by the **TWIN Foundation** alongside five founding consortium partners: **IOTA Foundation**, **World Economic Forum (WEF)**, **TradeMark Africa**, **Tony Blair Institute for Global Change**, and the **UK Chartered Institute of Export & International Trade** (`twin.org`).
- **Live Corridors & Regulatory Catalysts `[WEB/API ENRICHABLE]`:** Evolved directly out of Kenya's **TLIP (Trade Logistics Information Pipeline)** and **ADAPT** programs, with UK Border 2025 live trials (`UK Border Target Operating Model`), citations in the **Bank for International Settlements (BIS) Project Aperta** report (October 2026) and **Konrad-Adenauer-Stiftung (KAS) Kenya** 36-month digital trade policy brief (December 26, 2026), and European R&D backing under Horizon Europe **MISSION** (`€8.92M`). Major regulatory demand drivers ahead: **EU CBAM** (Carbon Border Adjustment Mechanism, definitive regime Jan 2026), **EU eFTI** (electronic Freight Transport Information, Jul 2027), and **EU ViDA** (VAT in the Digital Age, Jul 2030).

### 1.2 Verified Contracts, Deployers, Sponsors & Key Objects

| Role | Address / Object ID | Attribution & Verification Status |
|---|---|---|
| **Era 1 Deployer** | `0x164625aaa09a1504cd37ba25ab98525cf2e15792f06a12dd378a044a0d719abe` | `[ALREADY IN SNAPSHOT]` Deployed 13 `verifiable_storage` packages (`2025-07` → `2026-07`). |
| **Era 1 Dominant Package (v1)** | `0xf9510519dfc1cf035a0ee8a2f9bdb770d9eba3f49fb519cf406214d27372cc13` | `[LIVE SENTIO SQL VERIFIED]` `2,964` `store_data` TXs (`2025-12-19` → `2026-05-25`). |
| **Era 1 Dominant Package (v9)** | `0x656f3f34082f1250ddd1cf4beb1437f97abb8689f723e6752527c9f98a56f51b` | `[LIVE SENTIO SQL VERIFIED]` `2,905` `store_data` TXs (`2026-05-30` → `2026-07-20`). |
| **Era 1 Early Alt Package (alt1)** | `0x9c3dd66dcd05d86ac1b9485fdcc912dd3ef63447c86ad7af94709b77ba552909` | `[LIVE SENTIO SQL VERIFIED]` `165` TXs (`117` store, `28` update, `20` delete; `2025-07-28` → `2025-08-25`). |
| **Era 1 Remaining Lineage (10 pkgs)** | `0x90cb2022...` (genesis), `0x5a308b6b...` (v2), `0xb9f1d3cc...` (v3), `0xefffb30f...` (v4), `0xf2643f57...` (v5), `0x6d318275...` (v6), `0x94f7be41...` (v7), `0x4c8bcef8...` (v8), `0x206ca00e...` (alt2), `0xca3c5fb7...` (alt3: `2` TXs) | `[LIVE SENTIO SQL VERIFIED]` Upgrade lineage snapshots; v2–v8 had `0` direct calls as traffic routed through v1/v9. |
| **Era 2 Shared Notarization Rail** | `0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3` | `[LIVE RPC/GRAPHQL VERIFIED]` IOTA Foundation `locked_notarization::create<vector<u8>>`. |
| **Era 2 Shared Identity v2 Rail** | `0x84cf5d12de2f9731a89bb519bc0c982a941b319a33abefdd5ed2054ad931de08` (package lineage `0x36d0d56a...`) | `[LIVE RPC/GRAPHQL VERIFIED]` W3C DID objects with `RevocationBitmap2022`. |
| **Era 2 Active Gas Sponsor** | `0x5b45067591bd332447ec0ff190594060bf461c5619cf3ed933bd13b91d2b6bf3` | `[ALREADY IN SNAPSHOT]` Rank #13 network sponsor (`16,393` sponsored TXs all-time, `86.7652 IOTA` net gas = `~$2.00`). |
| **Era 1 Legacy Gas Sponsor** | `0x278f2a12f9cb6f2c54f6f08bad283c3abc588696fadff6cf9dd88fd20019afeb` | `[ALREADY IN SNAPSHOT]` Rank #20 sponsor (`683` TXs, `2.0752 IOTA`, Jul–Aug 2025). |
| **Era 2 Production Proof Sender** | `0xe8b927e5c54e1dc821369fd1ae8860c1a5f2ae58241404b0b89aed68affa4614` | `[LIVE SENTIO SQL VERIFIED]` `10,369` locked notarizations (`2026-07-23` → live `2026-12-29 13:25 UTC`). |
| **Era 2 DID Provisioner Sender** | `0x738b63295e02c6b1f597d0fe12c1812c8a2f85f1e457544230efeb7ce96c1dee` | `[LIVE SENTIO SQL VERIFIED]` Provisioned `70` live DIDs in a 3.5h batch on `2026-12-24`. |

### 1.3 Live Decoded Payloads & Forensic Discoveries

#### Era 1 → Era 2 Architectural Migration (Zero Downtime Handover)
- **Era 1 (`2025-07-28` → `2026-07-20`, `6,036` TXs):** Used custom Move module `verifiable_storage` (`StorageItem` struct with an `allowlist` capped at `max_allowlist_size: 100`), storing **Base64-encoded** W3C `DataIntegrityProof` blobs. Monthly trajectory ramped smoothly from `161` TX (Jul 2025) → `238` (Jan 2026) → `869` (Feb) → `859` (Mar) → `565` (Apr) → `432` (May) → `1,799` (Jun) → `1,104` (Jul 1–20).
- **Era 2 (`2026-07-23` → live, `10,451` TXs through Dec 28 + live Dec 29 proofs):** Cut over within 72 hours to IOTA's standardized **`IOTA Notarization`** (`notarization::new_state_from_bytes` + `timelock::none` + `locked_notarization::create`), writing **raw UTF-8 JSON `DataIntegrityProof`** objects with permanent update/transfer locks. Monthly Era 2 throughput stabilized at **`2,082` (Aug) → `2,168` (Sep) → `2,168` (Oct) → `1,870` (Nov) → `1,764` (Dec 1–28)**.

#### Live Decoded Era 2 Trade Proof (`2026-12-29 13:25:38 UTC`, TX `8is2rbRUVmYuBEyGQcrtQKtTG2BxikhQ1PENxqeVvPdH`, Object `0x6405f38c71dd1598c9d945e0db953932000f7004312bace107fe742c256906c1`) `[LIVE RPC/GRAPHQL VERIFIED]`
```json
{
  "type": "DataIntegrityProof",
  "cryptosuite": "eddsa-jcs-2022",
  "created": "2026-12-29T13:25:37.467Z",
  "proofPurpose": "assertionMethod",
  "proofValue": "z2tX7DeYfHfWm8R6Sz6XumQ3ee7fCXidLW3HLYPdde1vjVYTL6tBkFs32iVWPdGzNXf7tpR3WMzob1wYxgzqpybHh",
  "@context": "https://w3id.org/security/data-integrity/v2"
}
```
Notice the strict **privacy-by-design** boundary: only the W3C EdDSA-JCS-2022 signature envelope and timestamp touch the public ledger. Commodity codes, shipper/consignee names, invoice amounts, and port origin/destination remain `[PRIVATE / UNOBSERVABLE]` inside off-chain TWIN node databases.

#### Live Decoded December 24 DID Provisioning Wave (`2026-12-24 14:42–18:07 UTC`, `70` New DIDs, Sample Object `0x866641402b3159835da76fda6ace363ae3fde1d4f1d6df0bcea4537da2e588d4`) `[LIVE RPC/GRAPHQL VERIFIED]`
```json
{
  "doc": {
    "id": "did:0:0",
    "service": [
      {
        "id": "did:0:0#revocation",
        "type": "RevocationBitmap2022",
        "serviceEndpoint": "data:application/octet-stream;base64,eJyzMmAAAwADKABr"
      }
    ]
  },
  "meta": {
    "created": "2026-12-24T18:07:22Z",
    "updated": "2026-12-24T18:07:22Z"
  }
}
```
Why this matters: On Christmas Eve 2026, TWIN wallet `0x738b6329...` batch-provisioned **`70` fresh IOTA Identity v2 DIDs**, each pre-wired with an empty compressed **`RevocationBitmap2022`** (a compact bit-array allowing instant credential revocation—e.g., if a phytosanitary certificate or exporter license is later cancelled). This is a textbook signature of onboarding a new batch of institutional trade participants or issuer endpoints!

#### Forensic Proof of Real-World Customs Operations: Weekday Rhythm & Consignment Burst Clustering `[LIVE SENTIO SQL VERIFIED]`
Even though document contents are encrypted off-chain, the **temporal fingerprint** of TWIN's `10,451` Era 2 transactions proves genuine international commercial trade (not synthetic bot traffic):
- **97.6% Mon–Fri Customs Signature:** Mon `1,497`, Tue `2,273`, Wed `2,458`, Thu `2,258`, Fri `1,714` (**`10,200` weekday TXs**) vs. Sat `100` & Sun `151` (**`251` weekend TXs** — a **95% weekend cliff**!).
- **East Africa & Europe Business-Hours Peak (UTC):** Throughput surges sharply between **`07:00–11:00 UTC`** (`07h: 1,000`, `08h: 1,129`, `09h: 894`, `10h: 1,008`, `11h: 766`)—matching **10:00–14:00 East Africa Time (EAT, Kenya/Uganda/Tanzania)** and **08:00–12:00 CET (Europe)** customs clearance desks—followed by secondary waves at `14:00 UTC` (`695`) and `22:00 UTC` (`501`, overnight air-cargo cutoffs).
- **Consignment Document Bundles (Session Clustering, `gap > 60s`):** Grouping consecutive proofs separated by `<= 60 seconds` reveals that TWIN's `10,369` production notarizations arrived as **`3,165` distinct consignment bursts**:
  - **Mean:** **`3.28` documents per consignment** | **Median (P50):** `2` docs | **P90:** `6` docs | **Max:** `30` docs
  - **Distribution:** `906` single-document proofs (`28.6%`), `1,560` standard `2–5` document shipment bundles (`49.3%`), and `699` large `6+` document customs packs (`22.1%`). Live example on Dec 29: 5 proofs fired back-to-back in 14 seconds (`13:25:24`, `13:25:27`, `13:25:31`, `13:25:34`, `13:25:38 UTC`).

### 1.4 Provenance-Tagged Metrics Summary

| Metric | Verified Value | Provenance Tag |
|---|---|---|
| All-time attributed TXs (`Era 1` + `Era 2`) | `16,600` (`6,036` dedicated + `10,564` shared rail) | `[ALREADY IN SNAPSHOT]` |
| Trailing 30D TXs / Unique Senders / Success Rate | `1,817` TX / `2` senders / `100.0%` success | `[ALREADY IN SNAPSHOT]` |
| Gas Sponsorship Share (30D) & Total Sponsor Net Outlay | `100.0%` gasless / `86.7652 IOTA` (`~$2.00` all-time incl. storage) | `[ALREADY IN SNAPSHOT]` |
| Weekday Share (Mon–Fri) of Era 2 Traffic | `97.6%` (`10,200 / 10,451` TXs) | `[LIVE SENTIO SQL VERIFIED]` |
| Inferred Consignment Bursts (`gap <= 60s`) | `3,165` shipments (avg `3.28` docs/shipment, P90 `6`) | `[LIVE SENTIO SQL VERIFIED]` |
| Dec 24, 2026 Issuer DID Provisioning Batch | `70` new `IOTA Identity v2` DIDs w/ `RevocationBitmap2022` | `[LIVE RPC/GRAPHQL VERIFIED]` |
| Underlying Commodity Value, Origin/Destination Ports, Shipper Names | Encrypted off-chain inside TWIN node infrastructure | `[PRIVATE / UNOBSERVABLE]` |

### 1.5 Copy-Paste Queries (`Sentio SQL` + `0 SU RPC`)
```sql
-- TWIN Era 2 Weekday/Hour Customs Rhythm & Consignment Burst Analysis (~180 SU)
WITH ordered AS (
  SELECT
    timestamp,
    toDayOfWeek(timestamp) AS dow,
    toHour(timestamp) AS hour_utc,
    dateDiff('second', lagInFrame(timestamp) OVER (ORDER BY timestamp), timestamp) AS gap_sec
  FROM iota.transactions
  WHERE sender = '0xe8b927e5c54e1dc821369fd1ae8860c1a5f2ae58241404b0b89aed68affa4614'
    AND gas_owner = '0x5b45067591bd332447ec0ff190594060bf461c5619cf3ed933bd13b91d2b6bf3'
    AND status = 'success'
    AND toDate(timestamp) < toDate(now())
),
bursts AS (
  SELECT *, sumIf(1, gap_sec IS NULL OR gap_sec > 60) OVER (ORDER BY timestamp) AS burst_id
  FROM ordered
),
per_burst AS (
  SELECT burst_id, count() AS docs_in_burst FROM bursts GROUP BY burst_id
)
SELECT
  count() AS total_bursts,
  sum(docs_in_burst) AS total_docs,
  round(avg(docs_in_burst), 2) AS avg_docs_per_burst,
  quantileExact(0.5)(docs_in_burst) AS p50_docs,
  quantileExact(0.9)(docs_in_burst) AS p90_docs,
  max(docs_in_burst) AS max_docs_in_burst
FROM per_burst;
```
**Free Public RPC (`0 SU`) Live Payload Check:** Call `iota_getTransactionBlock(digest, {"showObjectChanges": true})` on the latest digest from `0xe8b927e5...`, grab the created `Notarization` object ID, and call `iota_getObject(id, {"showContent": true})` → decode `content.fields.state.fields.data` as UTF-8 JSON to display the live `DataIntegrityProof` envelope.

### 1.6 Interactive Chart Blueprint (Refined Swiss Gallery 2.0)
- **Hero Visual — "Global Customs Pulse" Two-Era Timeline + Consignment Rhythm Heatmap:**
  - **Primary Chart (Desktop):** Clean white-canvas monthly stacked column chart (`2025-07` → `2026-12`) separating **Era 1 (`verifiable_storage`, muted slate hairline fill)** from **Era 2 (`IOTA Notarization`, crisp deep ink fill)**, with **two curved hand-drawn ink annotations**:
    1. Arrow pointing to `2026-07` handover: *"Zero-downtime cutover to shared IOTA Notarization (72h window)"*
    2. Arrow pointing to `2026-12-24` marker pip: *"+70 new issuer DIDs pre-loaded with revocation bitmaps"*
  - **Companion Visual:** A minimalist `7 × 24` **Customs Hours Matrix** (Day of Week × UTC Hour) using pure 4-step monochrome ink intensity—visually screaming *"Real-world border trade, not 24/7 bots"* with a curved callout highlighting the `07:00–11:00 UTC` East Africa / Europe customs peak and the `95%` weekend drop.
- **Ranked Ledger + Dotted-Underline Rollovers:** Right below the charts, a hairline ledger of TWIN's `3,165` inferred consignment sizes (`Single doc`, `2–5 doc bundle`, `6+ doc customs pack`) and sponsor economics (`86.77 IOTA ≈ $2.00` for `16,393` proofs!). Hovering/tapping dotted-underline terms like `eddsa-jcs-2022`, `RevocationBitmap2022`, or `Consignment Burst` opens a crisp popover (mobile: slide-up bottom sheet) displaying the real decoded JSON from `2026-12-29 13:25 UTC` and explaining why shipper PII never appears on-chain.
- **Mobile 4-Lens Switcher (`<= 767px`):** `Eras` (Era 1→2 migration) | `Customs Rhythm` (Weekday vs. weekend bar + peak hours) | `Shipments` (Consignment bundle histogram) | `Live Proof` (Decoded W3C JSON + sponsor cost).

---

## Protocol 2 — `orobo` (Orobo EU Digital Product Passport — TOTM Technologies)

### 2.1 Real-World Story & Institutional Context
**What practically happens:** Under the European Union's new **ESPR (Ecodesign for Sustainable Products Regulation)** and **EU Battery Regulation (EU 2023/1542)**—which makes Digital Product Passports mandatory for EV and industrial batteries starting **February 18, 2027**—manufacturers must attach an unforgeable digital lifecycle passport to physical goods (batteries, construction materials, electronics, textiles, food). **Orobo** builds this passport infrastructure natively on IOTA Move: whenever a manufacturer creates a passport or records a supply-chain step, Orobo hashes the off-chain product dossier and locks the hash inside an on-chain time-locked chain whose expiration automatically matches the legal retention requirement for that product category.

- **Corporate & Commercial Milestones `[WEB/API ENRICHABLE]`:**
  - **TOTM Technologies Majority Acquisition (December 7, 2026):** Singapore-listed biometric & digital identity group TOTM Technologies acquired a majority stake in Orobo to integrate EU DPP infrastructure with biometric/enterprise identity across Europe and Asia.
  - **Zero-Knowledge Agricultural Cold-Chain PoC (`zkVerify` MoU):** Partnered with `@ZKVProtocol` on a **Zero-Knowledge Mango Agricultural Cold-Chain** proof-of-concept proving cold-chain integrity without leaking supplier trade secrets.
  - **Published Enterprise Stack (`orobo.io/documents`):** Official docs expose a **Construction DPP Template**, an **EN 18222 API** (European circular-economy DPP standard), Partner Webhooks API, and an automated organization onboarding CLI (`thor orobo:admin:workflow:generate "Org" "domain.com"`). Active ecosystem links include **ASEAN DEFA**, **Singapore Environment Council**, and **Shenzhen IEIC**.

### 2.2 Verified Contracts, Deployers, Sponsors & Key Objects

| Role | Address / Object ID | Attribution & Verification Status |
|---|---|---|
| **Active Prod v2 Package** | `0x288042cc63d1f6b5b5b472aec1f4ea5b9b4adf672479664f24e1d7d80941ad0f` | `[LIVE SENTIO SQL VERIFIED]` Module `traceability`; `588` `create_dpp_entry` TXs (`2025-12-07` → `2026-12-21`). |
| **Live Prod `TraceabilityStore`** | `0x206422a1ba3fa635cf42cd35f3b7d84b3f2266b70daa54e1ca4927b367b10ffc` | `[LIVE RPC/GRAPHQL VERIFIED]` Shared store holding `total_dpps: 457`, `total_entries: 572` inside Table `0xe13945ce...`. |
| **Staging v2 Package & Store** | `0xee5e416db1ce7de692f3bbbe2d26e55a1ef84030c1468392e559761e86e99163` / Store `0x1d363642...` | `[LIVE SENTIO SQL VERIFIED]` `127` `create_dpp_entry` TXs (`2025-12-01` → `2025-12-07`). |
| **Legacy v1 Packages (4 pkgs)** | `0x2da124ac...` (`127` TX), `0x48703d55...` (`36` TX), `0xfa481ddb...` (`28` TX), `0xa8eef587...` (`27` TX) | `[LIVE SENTIO SQL VERIFIED]` Early `create_entry` (`HashEntry`) deployments (`2025-07-10` → `2025-08-28`). |
| **Deployers & Gas Sponsor** | Owner `0x8009891c...`; Active Gas Sponsor `0x46365ba3a2eab8639d41f8ff2be3adf50e384db5c7d81b0d726bfea5674fb3f5`; Legacy `0xd6046214...` | `[ALREADY IN SNAPSHOT]` `100.0%` gas-sponsored in 30D (`67.63%` all-time, `~3.24 IOTA` total net subsidy = `$0.08`). |
| **Verified LinkedDomains DIDs** | `0xd91b99a4...` (`https://orobo-dpp-id.moovwave.com/`, Feb 24, 2026) & `0x0da04a7d...` (`https://orobo-dpp-id.ndara.io/`, Dec 17, 2025) | `[LIVE RPC/GRAPHQL VERIFIED]` Bidirectional `IOTA Identity v2` organizational DID anchors (`6` shared-rail TXs). |

### 2.3 Live Decoded Payloads & Forensic Discoveries (`0 SU` Full Census of All 457 Passports!)

**Critical Architecture Insight:** Orobo's `traceability::create_dpp_entry` emits **zero Move events** (`0` rows in `iota.events`!), storing every passport inside an on-chain Move `Table<String, DppChain>` (`0xe13945cee257f50db12da3ffb6970df8edcfaa0a16daf50b8b83666d8270bcde`). Each `DppChain` holds a vector of `CustomTimeLock<DppEntry>` structs containing: `sequence_number`, `dpp_id` (UUID), `hash` (SHA-256), `prev_hash` (cryptographic hash link to previous step), `created_at`, `expiration_timestamp_ms`, `action`, `category`, and `metadata`.

By paginating `iotax_getDynamicFields` on `0xe13945ce...` and batch-reading with `iota_multiGetObjects` (**100% free via Public JSON-RPC = `0 SU`**), we decoded **every single one of Orobo's `457` live production DPPs (`572` entries)**:

#### Complete Live Product Category & Regulatory Lock-Duration Matrix (`572` Entries Across `457` DPPs) `[LIVE RPC/GRAPHQL VERIFIED]`

| On-Chain `category` | Live Entries | Share | Enforced On-Chain `CustomTimeLock` Duration | Corresponding Regulatory Mandate |
|---|---|---|---|---|
| **`construction`** | **`294`** | `51.4%` | **`3,650` days (`10` years)** | EU Construction Products Regulation (CPR) / ESPR durability horizon |
| **`default`** *(journey steps)* | **`134`** | `23.4%` | **`3,650` days (`10` years)** | Linked supply-chain updates appended to existing DPPs |
| **`battery_passport`** | **`83`** | `14.5%` | **`3,652` days (`10` yrs incl. leap days)** | **EU Battery Regulation (mandatory Feb 18, 2027) — 100% of Dec 2026 wave!** |
| **`food_beverages`** | **`43`** | `7.5%` | **`730` days (`2` years)** | Perishable / FMCG shelf-life & food-safety traceability window |
| **`consumer_electronics`** | **`12`** | `2.1%` | **`3,650` days (`10` years)** | EU ESPR electronics right-to-repair / lifecycle horizon |
| **`building_materials`** | **`2`** | `0.3%` | **`3,650` days (`10` years)** | Construction sub-vertical |
| **`fashion_apparel`** | **`2`** | `0.3%` | **`1,825` days (`5` years)** | **EU Textile Strategy / ESPR apparel retention window** |
| **`electronics`** / **`batteries`** | **`1`** / **`1`** | `0.3%` | **`3,650` days (`10` years)** | Early schema naming variants prior to `battery_passport` standardization |

- **Lifecycle Chain Depth:** `343` DPPs (`75.1%`) have `1` entry, `113` DPPs (`24.7%`) have `2` hash-linked entries, and `1` DPP (`39a95be9-1754-4c4f-8071-2e674d11a49e`) has **`3` hash-chained entries** (`seq 0` Journey Step `default` → `seq 1` DPP Created `construction`, `prev_hash == seq0.hash` → `seq 2` Journey Step `default`, `prev_hash == seq1.hash`, locked until year **2035**!).
- **Monthly Production Waves (`572` live store entries vs. `588` total prod_v2 TXs):** `2025-12`: `199` entries (construction + food pilot wave) → `2026-01`: `1` → `2026-02`: `252` (peak construction wave) → `2026-03`: `34` → `2026-09`: `3` → **`2026-12`: `83` entries (`100% battery_passport`!)**.

#### Live Decoded Multi-Category Sample Entries `[LIVE RPC/GRAPHQL VERIFIED]`
```json
// December 2026 EU Battery Passport Wave (3,652-day lock)
{
  "dpp_id": "9769021c-8f30-4516-84fb-3ebc955c0e3a",
  "sequence_number": "0",
  "action": "Journey Step Created",
  "category": "battery_passport",
  "hash": "bfb705166816981fa8b45046f32ce02acc31991f806b81c4af98001e4617a882",
  "prev_hash": "",
  "expiration_days": 3652,
  "metadata": "{\"created_via\":\"native_dpp_traceability_service\",\"version\":\"1.0\"}"
}
```
What stays `[PRIVATE / UNOBSERVABLE]` on-chain: brand SKU names, bill-of-materials percentages, carbon-footprint kg CO2e values, and supplier factory locations live behind Orobo's EN 18222 Partner API and are committed on-chain strictly via their SHA-256 `hash`.

### 2.4 Provenance-Tagged Metrics Summary

| Metric | Verified Value | Provenance Tag |
|---|---|---|
| Total Attributed TXs (All / 30D) | `939` (`933` dedicated + `6` Identity DID) / `83` (30D) | `[ALREADY IN SNAPSHOT]` |
| Gas Sponsorship (30D) & All-Time Subsidy | `100.0%` sponsored (`0x46365ba3...`) / `~3.24 IOTA` (`$0.08`) | `[ALREADY IN SNAPSHOT]` |
| Live Unique DPPs & Chained Entries (Prod v2) | `457` DPPs / `572` entries (`355` Created + `217` Journey Steps) | `[LIVE RPC/GRAPHQL VERIFIED]` |
| Product Sector Breakdown & Time-Lock Policy | `294` construction (`10y`), `83` battery_passport (`10y` — 100% of Dec wave), `43` food (`2y`), `12` consumer electronics (`10y`), `2` fashion (`5y`) | `[LIVE RPC/GRAPHQL VERIFIED]` |
| Multi-Step Chained DPPs (`>= 2` linked hashes) | `114` DPPs (`24.9%` of store; max chain length `3`) | `[LIVE RPC/GRAPHQL VERIFIED]` |
| Verified Organization LinkedDomains DIDs | `2` (`orobo-dpp-id.moovwave.com`, `orobo-dpp-id.ndara.io`) | `[LIVE RPC/GRAPHQL VERIFIED]` |
| Product Carbon Scores, Material Composition & Brand SKUs | Off-chain EN 18222 API (hashed via SHA-256 on-chain) | `[PRIVATE / UNOBSERVABLE]` |

### 2.5 Copy-Paste Queries (`0 SU RPC` Collector + `Sentio SQL`)
**Recommended `0 SU` Live Collector (`pipeline/fetch_snapshot.py`):**
1. `iota_getObject("0x206422a1ba3fa635cf42cd35f3b7d84b3f2266b70daa54e1ca4927b367b10ffc", {"showContent": true})` → reads `total_dpps`, `total_entries`, and Table ID `0xe13945cee257f50db12da3ffb6970df8edcfaa0a16daf50b8b83666d8270bcde`.
2. Paginate `iotax_getDynamicFields(table_id, cursor, 50)` (`~10` RPC calls) and batch-read with `iota_multiGetObjects(ids, {"showContent": true})` (`~10` RPC calls) → yields complete live category counts, lock durations, action mix, and chain depths at **`0 SU`**!

```sql
-- Orobo Monthly Package Evolution (v1 -> v2, ~40 SU)
SELECT
  formatDateTime(timestamp, '%Y-%m') AS month_utc,
  package,
  function,
  count(DISTINCT transaction_digest) AS txs
FROM iota.move_calls
WHERE package IN (
  '0x288042cc63d1f6b5b5b472aec1f4ea5b9b4adf672479664f24e1d7d80941ad0f',
  '0xee5e416db1ce7de692f3bbbe2d26e55a1ef84030c1468392e559761e86e99163',
  '0x2da124acae26875de8e5cdeacf7b46b08df1ebfe0a7d4bedd9674903111713cf',
  '0x48703d558a2ae090d456982bbfa141c1a46f90fa81cb823082986c2550dbb4aa',
  '0xfa481ddbd2045f07a2f455f00423e72da37515a635c4b6144fb0415a7365d5c9',
  '0xa8eef5873a49e4eb67925c9cd76836a355be0f3d9969cb1ab54354af8f3de513'
)
  AND toDate(timestamp) < toDate(now())
GROUP BY month_utc, package, function
ORDER BY month_utc, txs DESC;
```

### 2.6 Interactive Chart Blueprint (Refined Swiss Gallery 2.0)
- **Hero Visual — "EU Passport Compliance Horizon" Horizontal Ranked Bar + Regulatory Time-Lock Ruler:**
  - **Left/Top Panel:** Ranked Ledger of all 9 decoded product categories (`construction` `294`, `default` `134`, `battery_passport` `83`, `food_beverages` `43`, `consumer_electronics` `12`, `fashion_apparel` `2`, etc.) paired with a proportional **Time-Lock Timeline Ruler** showing exact on-chain lock expiration (`2028` for food `2y`, `2031` for fashion `5y`, `2036` for EU batteries & construction `10y`).
  - **Curved Hand-Drawn Ink Annotation:** Pointing straight to December 2026's `battery_passport` bar: *"100% of Dec 2026 wave (83 entries) — locked 10 yrs ahead of Feb 18, 2027 EU Battery Passport mandate."*
- **Dotted-Underline Rollovers:** Tapping/hovering `CustomTimeLock`, `EN 18222`, or `Chain Depth (3 steps)` opens a live inspector displaying the real 3-step hash-chained DPP `39a95be9-...` (`prev_hash` visually linked arrow-by-arrow from `seq 0` → `seq 1` → `seq 2`).
- **Mobile 4-Lens Switcher (`<= 767px`):** `Categories` (Sector breakdown) | `Lock Horizon` (`2y / 5y / 10y` legal retention bars) | `Monthly Waves` (v1→v2 timeline) | `Sample Chain` (Live 3-step hash proof).

---

## Protocol 3 — `jumbo-block` (Jumbo Block — ZANNI GROUP, Bochum, Germany)

### 3.1 Real-World Story & Institutional Context
**What practically happens:** **JUMBO BLOCK** (developed by **ZANNI GROUP**, Bochum, Germany) manufactures massive, modular, heavy-duty underground precast concrete stormwater retention cubes (`2.5 m × 2.5 m × 2.5 m`, `13.9 m³` net storage volume per module, `4.2 t` dry weight, traffic load `EN 1991-2 LM1`, `80–120 year` design life — marketed as *"Echte Schwammstadt 2.0"* / Sponge City 2.0, with physical demonstration installations at **BBW® Weißensee** in Thuringia and **Monheim am Rhein**). Built directly inside these underground basins are autonomous **LoRaWAN** wireless sensors (`5–10 year` battery life) tracking water level, precipitation, and structural status across a 6-level water traffic light (`Alert Levels 0–4`, protected under German utility model **DPMA `20 2026 000 087`**).

Why IOTA Mainnet? German water infrastructure is now legally bound by the **KRITIS Umbrella Act** (*KRITIS-Dachgesetz*, effective March 17, 2026), **NIS-2 Implementation Act** (effective December 6, 2025), and **EU Cyber Resilience Act (CRA)**, all requiring tamper-evident audit logs during flash-flood incidents. Every 30 minutes (`:00` and `:30`), Jumbo Block's Dashboard (`v8.1.0+`, currently `v8.3.0 "Brilon"`) canonicalizes every sensor uplink (**RFC 8785** JSON), hashes them into a Certificate-Transparency-style Merkle tree (**RFC 6962**), chains it to the previous anchor (`prev`), and emits a single stateless event on IOTA Mainnet—keeping raw water-level readings private with the municipal operator while making tampering mathematically impossible.

### 3.2 Verified Contracts, Deployers & BOMBSHELL New Product (`jb-integrity`)

| Role | Address / Object ID | Attribution & Verification Status |
|---|---|---|
| **Product #1: `JB-ANCHOR-V1` Prod Package** | `0x1a99369fc8e4196c2e5b558b77ed4edb8bf33a8e9dffca1fff810df3976defda` | `[ALREADY IN SNAPSHOT]` Module `anchor::anchor`; `1,798` verified TXs through Dec 28 (`1,825+` live Dec 29 13:30 UTC). |
| **Product #1: Pre-Launch Validation Package** | `0xa79dc84d58da36ab365a8895fd3b0889cf134996cfc7955f6865a2be89295893` | `[ALREADY IN SNAPSHOT]` `96` TXs (`2026-11-19` → `2026-11-21`). |
| **Product #1: Prod Plant Wallet & Pre-Launch Wallet** | Prod: `0x3cb1777c7a12d76206e98f945852632cfbe041c80f8053dd79ae43952248df7b`; Pre-launch: `0x9defa32257d8170566f7241e872c6d68f2b36674212b2ff37e0bc3f654f6a121` | `[ALREADY IN SNAPSHOT]` **Privacy architecture:** per founder on X, **1 wallet = 1 commercial installation** so customers cannot be cross-linked! |
| **NEW Product #2: `jb-integrity` Package (NOT YET IN REGISTRY!)** | **`0x4f9f0020bd1f0df68fd36ece940ec081705243192d6c53cee3c7659a0109d7e3`** | `[LIVE SENTIO SQL VERIFIED]` Published `2026-12-24 14:23:51 UTC` (TX `GC6vTrBPTmpfih4k7Bg4MF6PmkxA6nGTEbaQEbt2EHL6`); module `releases`; **`20` live release anchors** (`Dec 24`–`Dec 28`). |
| **NEW Product #2: 3rd ZANNI GROUP Wallet** | **`0x1ac73188a683f515470113632d2f46904aebc38731f7243b9a624eb5ad14da14`** | `[LIVE SENTIO SQL VERIFIED]` Publisher & sole signer of `jb-integrity` (`owner: "ZANNI GROUP"`, `project_url: "https://zanni.de/"`). |

### 3.3 Live Decoded Payloads & Forensic Discoveries

#### Product #1 (`JB-ANCHOR-V1`): Stateless Precision & Real Physical Sensor Diagnostics!
- **Zero-Storage Gas Engineering:** Calling `anchor::anchor(plant, seq, from_ms, to_ms, count, root, prev)` creates **zero on-chain objects** (`storageCost == storageRebate == 0.0009804 IOTA`), producing an **exact net fee of `0.001 IOTA` per 30-minute anchor** (`0.048 IOTA/day`, **`17.52 IOTA/year`** per physical installation — ~`$0.40/year`!).
- **Live Decoded Event (`2026-12-29 13:30:00.921 UTC`, TX `EZvFZfigG3mufKy52RQFT3RUbJhCcf64Nes2Ce6jXtAT`) `[LIVE SENTIO SQL VERIFIED]`:**
```json
{
  "plant": "e37ccad9-2e2e-cdb0-72c9-12af3da49d4e",
  "seq": 1825,
  "from_ms": 1798549200000,
  "to_ms": 1798551000000,
  "window_duration_min": 30.0,
  "count": 7,
  "root": "b1443ac0274972b91d7a29637618672010e1c90ba9b07516613a66f7eef6dab0",
  "prev": "f2aa834ae72efc1ff1766434827d3cad24e45762ebe7fe1c0661b99ab33d1412",
  "sender": "0x3cb1777c7a12d76206e98f945852632cfbe041c80f8053dd79ae43952248df7b"
}
```
- **Are raw water levels or kWh readable on-chain? No (`[PRIVATE / UNOBSERVABLE]`) — BUT real physical hardware & LoRaWAN telemetry behavior IS directly visible inside `count` and `to_ms - from_ms`!** Walking all `41` daily rows (`1,894` anchors, **`12,421` total IoT uplinks**, `12,184` in prod) uncovered real-world operational signatures:
  1. **Nov 19–22 Baseline (`2–3` records/anchor = `120` uplinks/day):** Initial commissioning telemetry cadence.
  2. **Nov 23 Hardware/Firmware Expansion (`55` anchors, `329` records, `26.17 min` avg window):** The gateway rolled out expanded sensor coverage—from Nov 24 onward, steady-state throughput locked cleanly onto **exact `7` sensor records per 30-minute window = `336` uplinks/day**!
  3. **Nov 28 Alert/Event Spike (`48` anchors, `337` records, `max_count: 8`):** One extra event-driven record (e.g., threshold crossing or control-center decision) fired inside a 30-minute window.
  4. **Dec 8 Real Edge Gateway Restart (`49` anchors, `295` records, `min_count: 1`, `avg_window_min: 29.2`):** An extra split window (`49` instead of `48`) plus **`~41` missing uplinks (~3 hours of sensor silence)** while the anchoring watchdog preserved unbroken hash-chain continuity!
  5. **Single Dropped LoRaWAN Radio Packets:** Cleanly visible on `Nov 30` (`334`), `Dec 2` (`335`), `Dec 7` (`334`, min `5`), `Dec 14` (`335`), and `Dec 19` (`335`)—the unmistakable fingerprint of real wireless RF hardware rather than a synthetic cron loop!

#### BOMBSHELL Discovery — Product #2: `jb-integrity` Signed Website Release Anchoring (`0x4f9f0020...`) `[LIVE SENTIO SQL VERIFIED]`
Triggered by the December 24 X.com clue referencing a live website health indicator (`"H"` button on `jumboblock.de` calling `jumboblockmusic.com/_integrity/health.php`), live Sentio event queries uncovered an entire **second production Move protocol** by ZANNI GROUP:
- **Move ABI (`releases` module):** Structs `ReleaseRecord`, `DocumentRecord`, `Registry`; entry functions `anchor_release`, `anchor_document`; events `ReleaseAnchored`, `DocumentAnchored`; IOTA Display metadata verbatim:
  - `ReleaseRecord`: `"Freigabe Nr. {seq} - Paket {package}"` — `"jb-integrity: signierte Freigabe Nr. {seq} des Website-Pakets {package} vom {created}, SHA-256 {sha256}"` (`project_url: "https://zanni.de/"`).
  - `DocumentRecord`: `"jb-integrity: {kind} - {title}, SHA-256 {sha256}"`.
- **All `20` Live `ReleaseAnchored` Transactions (`2026-12-24 14:27` → `2026-12-28 10:42 UTC`):**
  - **`jumboblock`** (`jumboblock.de`): **`6`** releases anchored (`seq 151` → `156`; latest TX `BzRM2oSYqfQcAJn4eESi9wVMmZpHYvgE2AvtmZEZm4BP`, `2026-12-25 23:31 UTC`, SHA-256 `817437dd...`).
  - **`zanni`** (`zanni.de`): **`5`** releases anchored (`seq 58` → `62`; latest TX `A1ppcGGgaeCjQ1eRzLGPRFN7FXt7W8G5JnUaus4gdJba`, `2026-12-25 23:31 UTC`, SHA-256 `6808a7fd...`).
  - **`music`** (`jumboblockmusic.com`, the independent verification server): **`9`** releases anchored (`seq 49` → `57`; latest TX `E6EpDaVV8yZx2zkAZd95Zm5pmPCKyrVTArgyVe2PcPNh`, `2026-12-28 10:42 UTC`, SHA-256 `ee8a0e12...`).
- **Action for `registry/entities.yaml`:** Register `0x4f9f0020bd1f0df68fd36ece940ec081705243192d6c53cee3c7659a0109d7e3` and wallet `0x1ac73188a683f515470113632d2f46904aebc38731f7243b9a624eb5ad14da14` under `jumbo-block` as `prod_jb_integrity_v1`!

### 3.4 Provenance-Tagged Metrics Summary

| Metric | Verified Value | Provenance Tag |
|---|---|---|
| `JB-ANCHOR-V1` Verified TXs (All / 30D) | `1,894` (`1,798` prod + `96` pre-launch) / `1,441` (30D) | `[ALREADY IN SNAPSHOT]` |
| Complete-Day Uptime SLA (`>= 48 TX/day`) | **`37 / 37` complete UTC days = `100.0%`** | `[LIVE SENTIO SQL VERIFIED]` |
| Total IoT Sensor Uplinks Anchored (`sum(count)`) | **`12,421`** (`12,184` prod, `6.78` avg/anchor; steady `336`/day) | `[LIVE SENTIO SQL VERIFIED]` |
| Exact Net Cost per Anchor / Annual Plant Cost | `0.001 IOTA` (`0` net storage) / `17.52 IOTA/year` | `[LIVE SENTIO SQL VERIFIED]` |
| `jb-integrity` Website Release Anchors (NEW!) | **`20` TXs** across 3 ZANNI domains (`jumboblock` `6`, `zanni` `5`, `music` `9`) | `[LIVE SENTIO SQL VERIFIED]` |
| Active Commercial Plant Wallets | `1` verified production plant (`e37ccad9-...`; watch for 2nd customer wallet!) | `[LIVE SENTIO SQL VERIFIED]` |
| Raw Water Levels (cm), Rainfall (mm), GPS Coordinates | Strictly off-chain inside operator's local Dashboard (KRITIS privacy) | `[PRIVATE / UNOBSERVABLE]` |

### 3.5 Copy-Paste Queries (`Sentio SQL` — Unified `JB-ANCHOR-V1` + `jb-integrity`)
```sql
-- Jumbo Block Daily Sensor Packet Diagnostics + Uptime SLA (~65 SU)
SELECT
  toDate(timestamp) AS day_utc,
  package_id,
  count() AS anchors,
  sum(toUInt64OrZero(JSONExtractString(fields, 'count'))) AS total_records,
  min(toUInt64OrZero(JSONExtractString(fields, 'count'))) AS min_rec_per_anchor,
  max(toUInt64OrZero(JSONExtractString(fields, 'count'))) AS max_rec_per_anchor,
  round(avg((toUInt64OrZero(JSONExtractString(fields, 'to_ms')) - toUInt64OrZero(JSONExtractString(fields, 'from_ms'))) / 60000.0), 2) AS avg_window_min
FROM iota.events
WHERE package_id IN (
  '0x1a99369fc8e4196c2e5b558b77ed4edb8bf33a8e9dffca1fff810df3976defda',
  '0xa79dc84d58da36ab365a8895fd3b0889cf134996cfc7955f6865a2be89295893'
)
  AND toDate(timestamp) < toDate(now())
GROUP BY day_utc, package_id
ORDER BY day_utc;

-- NEW: Jumbo Block jb-integrity Website Release Anchors (~25 SU)
SELECT
  JSONExtractString(fields, 'package') AS site_package,
  count() AS releases_anchored,
  max(toUInt64OrZero(JSONExtractString(fields, 'seq'))) AS latest_seq,
  min(timestamp) AS first_ts_utc,
  max(timestamp) AS last_ts_utc
FROM iota.events
WHERE package_id = '0x4f9f0020bd1f0df68fd36ece940ec081705243192d6c53cee3c7659a0109d7e3'
  AND type LIKE '%::releases::ReleaseAnchored'
  AND toDate(timestamp) < toDate(now())
GROUP BY site_package
ORDER BY releases_anchored DESC;
```

### 3.6 Interactive Chart Blueprint (Refined Swiss Gallery 2.0)
- **Hero Visual — "Industrial Heartbeat Barcode + LoRaWAN Telemetry Diagnostics" Dual Strip:**
  - **Top Strip (Existing Swiss Barcode Upgraded):** Keep the crisp vertical-tick 30-day Uptime Barcode (`37/37` green-ink perfection at `48/day`), now paired directly underneath with a **Daily Sensor Uplinks Step-Line (`total_records/day`)** showing the exact physical story:
    - Curved ink annotation #1 at `Nov 23`: *"Sensor expansion: 120 → 336 uplinks/day (exact 7/window)"*
    - Curved ink annotation #2 at `Nov 28`: *"8-record spike: extra event-triggered reading"*
    - Curved ink annotation #3 at `Dec 8`: *"Edge gateway restart (49 anchors, 295 uplinks) — hash chain unbroken"*
  - **Lower Ranked Ledger — "Two-Product ZANNI Integrity Suite":** Clean hairline table comparing **`JB-ANCHOR-V1`** (`1,894` anchors / `12,421` IoT uplinks / `0.001 IOTA` stateless) alongside newly discovered **`jb-integrity`** (`20` signed website releases across `jumboblock.de` #156, `zanni.de` #62, `jumboblockmusic.com` #57).
- **Dotted-Underline Rollovers:** Hover/tap `RFC 6962 Merkle Root`, `1 Wallet = 1 Plant`, or `KRITIS-Dachgesetz` to reveal the live decoded `seq #1825` anchor JSON and plain-English explanation of why raw water levels stay private.
- **Mobile 4-Lens Switcher (`<= 767px`):** `Uptime` (`37/37` SLA barcode) | `IoT Uplinks` (`120→336`/day step-line + Dec 8 anomaly) | `Web Integrity` (New `jb-integrity` 3-site ledger) | `Unit Economics` (`17.52 IOTA/yr` stateless breakdown).

---

## Protocol 4 — `incucai-id` (IncucaiID — Argentina National Healthcare: INCUCAI × Extrimian)

### 4.1 Real-World Story & Institutional Context
**What practically happens:** **INCUCAI** (*Instituto Nacional Central Único Coordinador de Ablación e Implante*) is Argentina's national organ donation and transplantation authority under the Ministry of Health. In partnership with Argentine Self-Sovereign Identity pioneer **Extrimian** (creators of the **QuarkID** stack) and state telecom infrastructure operator **ARSAT**, INCUCAI integrated IOTA directly into **SINTRA** (Argentina's national transplant information system, formalized under **INCUCAI Resolution 199/2026**). When physicians across Argentina's 24 sub-national jurisdictions digitally co-sign critical pre-transplant eligibility records—specifically **Form C20 (*Indicación de Evaluación Pretrasplante*)**—IncucaiID verifies their institutional credentials against a national trust hierarchy on IOTA and permanently anchors the PDF's SHA-256 hash on IOTA Mainnet, 100% gas-sponsored so doctors never interact with cryptocurrency.

### 4.2 Verified Contracts, Sponsors & Key Objects

| Role | Address / Object ID | Attribution & Verification Status |
|---|---|---|
| **Institutional DID (`firma.incucai.gov.ar`)** | `0xc5c4c8d3741249a2dda3cfc30ccf889c6e7bb0f341467cc54b523ad927ff05db` | `[LIVE RPC/GRAPHQL VERIFIED]` Created `2026-04-20 02:52:15 UTC`; verified bidirectional `LinkedDomains` JWT at `https://firma.incucai.gov.ar/.well-known/did-configuration.json` (valid Apr 2026 → Dec 2027). |
| **25-Entity Provincial Federation (`IOTA Hierarchies`)** | `0xb61f55933ac3d4f18ebebd1262dc4bfc428bf0630fb36589b1029f46f057d084` | `[LIVE RPC/GRAPHQL VERIFIED]` Created `2026-04-20 04:50:16 UTC` (TX `DHhCBBLZHfFU35tqDmP1KYQCdeN3ZqhR5fpmP97yLPVw`): `1` national root (`0x99568ab1...`) + **`24` provincial procurement agency wallets** (23 provinces + CABA). |
| **3 Early Staging Federations (Apr 16)** | `0x0fb78da3...`, `0xebb5dfe5...`, `0x28df8340...` | `[LIVE RPC/GRAPHQL VERIFIED]` Created by staging operator `0x48d6f674...` four days prior to production cutover. |
| **Dedicated Gas Sponsor Wallet** | `0xa8e5f3146098bc98e5c122e46e238bf4d402240a847d87e7ff1c613401999fa7` | `[ALREADY IN SNAPSHOT]` Rank #18 network sponsor (`1,006` TXs, `100%` gasless, `7.5112 IOTA` total net gas = `$0.17`!). |
| **Key Shared-Rail Senders** | National Root `0x99568ab1...`; C20 Notarizer `0x23eb98ec...`; Staging `0x48d6f674...` | `[LIVE SENTIO SQL VERIFIED]` Plus `667` distinct physician/agency wallets onboarded via `identity::new_with_controllers`. |

### 4.3 Live Decoded Payloads & Forensic Discoveries

#### 1) Bidirectional Government PKI Verification (`firma.incucai.gov.ar`) `[LIVE RPC/GRAPHQL VERIFIED]` + `[WEB/API ENRICHABLE]`
Decoding the binary `did_doc` inside `0xc5c4c8d3...` revealed exact QuarkID interoperability:
```json
{
  "doc": {
    "id": "did:0:0",
    "alsoKnownAs": ["did:quarkid:EiBmpJeukSHcXkIToqyD7yhnpjGgyoeV_BpEHIecKxCtsQ"],
    "authentication": [{
      "id": "did:0:0#key-1",
      "type": "JsonWebKey2020",
      "publicKeyJwk": { "kty": "OKP", "alg": "EdDSA", "crv": "Ed25519", "x": "a-p4tCfNDvZ2lJpRi7UCq-xlG-xr3setBrL8Lry27pQ" }
    }],
    "service": [{
      "id": "did:0:0#linked-domain",
      "type": "LinkedDomains",
      "serviceEndpoint": "https://firma.incucai.gov.ar/"
    }]
  },
  "meta": { "created": "2026-04-20T02:52:15Z", "updated": "2026-04-20T02:52:15Z" }
}
```
Fetching `https://firma.incucai.gov.ar/.well-known/did-configuration.json` returned a live cryptographically signed `DomainLinkageCredential` JWT proving that the official `.gov.ar` Ministry domain actively authorizes this exact on-chain IOTA DID.

#### 2) Full Live Decode of All 25 Federated Healthcare Entities (`1` National + `24` Provincial) `[LIVE RPC/GRAPHQL VERIFIED]`
Inspecting `0xb61f5593...` showed `accreditations_to_accredit = 1` (INCUCAI national root `0x99568ab1...`) and `accreditations_to_attest = 25` (`1` root + `24` provincial agency wallets—matching Argentina's exact 23 provinces + Autonomous City of Buenos Aires!). Governance enforces four strict schema rules:
- `agency.type` ∈ `{"provincial_procurement_agency"}`
- `agency.status` ∈ `{"active", "suspended", "revoked"}`
- `agency.name` & `agency.province` (open string properties attested off-chain via credentials)

Resolving every one of the 24 provincial wallets via `iotax_getOwnedObjects` → `ControllerCap.controller_of` → `iota_multiGetObjects` verified **`24 / 24` live provincial `IOTA Identity` DIDs** (e.g., `#1` `0x50d085db...` `did:quarkid:EiAcTpRb...` through `#24` `0x9c4b761d...` `did:quarkid:EiAAYSZ-...`), all minted in a single automated 66-second national deployment batch on **`2026-04-20 02:52:18–02:53:24 UTC`**. Crucially, **provincial names are intentionally omitted from the public chain** (kept inside off-chain QuarkID/SINTRA credentials).

#### 3) Privacy Evolution Inside Live C20 Pre-Transplant Clinical Notarizations (`290` Anchored PDFs) `[LIVE RPC/GRAPHQL VERIFIED]`
Reading live `Notarization<String>` objects created by `0x23eb98ec...` confirms **zero patient names, national IDs (DNI), medical diagnoses, or organ types ever appear on-chain**, and reveals a notable privacy hardening between April's pilot and December's production traffic:
- **Early Apr 23 Pilot Sample:** Included physician signer names in metadata (`"Signed by Alejandra Moreau and José Conti"`).
- **Live Dec 2, 2026 Production Sample (TX `2jjDzx5ADEPT5PAiMDUeZW2wQqcU2x7QYhD9EwPDf5ng`, Object `0x081298b9...`):** Stripped even physician names down to anonymous cryptographic metadata:
```json
{
  "state_data": "sha256:16a34d87911510916ddc3dee63db82d330ba213c967d16831d23c46b52cef6b3",
  "immutable_description": "Constancia 493696 - FIRMADO",
  "state_metadata": {
    "filename": "C20 - INDICACION DE EVALUACION PRETRASPLANTE.pdf",
    "contentType": "application/pdf",
    "description": "Constancia 493696 - FIRMADO",
    "signersCount": 2,
    "notarizedAt": "2026-12-02T17:14:35.765Z",
    "signerDid": "did:iota:0x..."
  }
}
```
- **Monthly Rollout Cadence (`[LIVE SENTIO SQL VERIFIED]`):** Onboarded `5` DIDs (Jan) → `107` DIDs (Feb) → `44` Hierarchies + `90` DIDs + `20` C20s (Apr national launch) → **post-Resolution 199/2026 surge: `227` TXs in Jun (`161` DIDs, `66` C20s) & `301` TXs in Jul (`137` DIDs, `164` C20s)** → steady tail `75` (Aug) → `53` (Sep) → `41` (Oct) → `21` (Nov) → `15` (Dec: `9` new clinician DIDs + `6` C20 PDFs through Dec 26).

### 4.4 Provenance-Tagged Metrics Summary

| Metric | Verified Value | Provenance Tag |
|---|---|---|
| Total Gas-Sponsored Healthcare TXs (All / 30D) | `1,006` / `18` (`100.0%` gasless, `7.5112 IOTA` = `$0.17` total!) | `[ALREADY IN SNAPSHOT]` |
| Unique Clinician / Institutional DIDs Created | **`667`** (`identity::new_with_controllers`, Jan 30 → Dec 26) | `[LIVE SENTIO SQL VERIFIED]` |
| Clinical Pre-Transplant PDFs Notarized (`C20`) | **`290`** (`locked_notarization::create<String>`, Apr 16 → Dec 2) | `[LIVE SENTIO SQL VERIFIED]` |
| Accredited Provincial Health Agencies in Federation | **`25` total** (`1` national root + `24` provincial DIDs live) | `[LIVE RPC/GRAPHQL VERIFIED]` |
| Two-Way `.gov.ar` Domain Verification | `firma.incucai.gov.ar/.well-known/did-configuration.json` valid → Dec 2027 | `[WEB/API ENRICHABLE]` |
| Patient Identities, Organ Lists, Hospital Names, Province Mapping | Strictly confidential inside SINTRA / QuarkID off-chain systems | `[PRIVATE / UNOBSERVABLE]` |

### 4.5 Copy-Paste Queries (`Sentio SQL` + `0 SU RPC`)
```sql
-- IncucaiID Monthly Breakdown Across All 3 IOTA Trust Rails (~55 SU)
SELECT
  formatDateTime(t.timestamp, '%Y-%m') AS month_utc,
  count(DISTINCT t.digest) AS txs,
  count(DISTINCT t.sender) AS unique_senders,
  count(DISTINCT if(mc.package = '0x84cf5d12de2f9731a89bb519bc0c982a941b319a33abefdd5ed2054ad931de08', t.digest, NULL)) AS ident_txs,
  count(DISTINCT if(mc.package = '0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3', t.digest, NULL)) AS notar_txs,
  count(DISTINCT if(mc.package = '0x0f75165f01198edbc758df00d61440a46300efb639f3a5c33a7c797a8a66d371', t.digest, NULL)) AS hier_txs,
  round(sum((t.gas_computation_cost + t.gas_storage_cost - t.gas_storage_rebate) / 1e9), 4) AS net_gas_iota
FROM iota.transactions t
LEFT JOIN iota.move_calls mc ON t.digest = mc.transaction_digest
WHERE t.gas_owner = '0xa8e5f3146098bc98e5c122e46e238bf4d402240a847d87e7ff1c613401999fa7'
  AND t.status = 'success'
  AND toDate(t.timestamp) < toDate(now())
GROUP BY month_utc
ORDER BY month_utc;
```
**Free Public RPC (`0 SU`) Federation Health Check:** `iota_getObject("0xb61f55933ac3d4f18ebebd1262dc4bfc428bf0630fb36589b1029f46f057d084", {"showContent": true})` verifies live `root_authorities` count (`1`) and `accreditations_to_attest` size (`25`) in 1 single free call!

### 4.6 Interactive Chart Blueprint (Refined Swiss Gallery 2.0)
- **Hero Visual — "National Healthcare Trust Stack" 3-Rail Monthly Bar + Privacy Shield Strip:**
  - Stacked monthly columns (`2026-01` → `2026-12`) cleanly splitting the 3 shared IOTA rails: **Clinician DIDs (`667`, charcoal)**, **C20 Clinical PDFs (`290`, deep teal-ink)**, and **National Hierarchy Setup (`44`, hairline hatch)**.
  - **Two Curved Hand-Drawn Ink Annotations:**
    1. Pointing to `2026-04`: *"Apr 20: 1 national + 24 provincial health agencies accredited in 66 seconds"*
    2. Pointing to `2026-06 / 2026-07` peak (`528` TXs): *"Post-Resolution 199/2026 SINTRA rollout wave (230 C20 clinical PDFs)"*
- **Ranked Ledger — "Public Proof vs. Patient Privacy Boundary":** A clean two-column Swiss comparison table showing **What Is Publicly Verifiable On-Chain** (`firma.incucai.gov.ar` JWT, `25` accredited agency slots, `Constancia #493696` SHA-256 hash, `signersCount: 2`) side-by-side with **What Never Touches the Chain** (Patient names, DNI numbers, medical diagnoses, doctor names in Dec prod).
- **Dotted-Underline Rollovers:** Tapping `QuarkID`, `Form C20`, or `7.51 IOTA Total Cost` opens a plain-English explainer + the live decoded Dec 2 `Constancia 493696` object.
- **Mobile 4-Lens Switcher (`<= 767px`):** `Rollout` (3-rail monthly chart) | `25-Province Tree` (1 National → 24 Provincial accreditation visual) | `Privacy Audit` (Public vs. Private table) | `Live C20 Proof` (Decoded Dec 2 JSON + `$0.17` total gov cost).

---

## Protocol 5 — `siemens-sirius-dpp` (Siemens / ifak TrustPass — SIRIUS 3RW55 Industrial Checkbook)

### 5.1 Real-World Story & Institutional Context
**What practically happens:** **ifak** (*Institut für Automation und Kommunikation e.V.*, Magdeburg, Germany) partnered with **Siemens** industrial switchgear data (**SIRIUS 3RW55** high-feature industrial motor soft starter, device instance `2602241123456`) to build **TrustPass**—an Industry 4.0 **Digital Checkbook (*Digitales Checkheft*)** aligned with the **IDTA Asset Administration Shell (AAS)** standard (Germany's standardized digital-twin container for factory machinery). Every manufacturing, commissioning, repair, or second-life refurbishment check performed on a physical machine is signed as a **W3C Verifiable Credential v2** and appended to an on-chain **`IOTA Audit Trail`** (`0x960d8a37...`), proving the unit's full maintenance provenance when resold into circular "second-life" industrial markets.

- **Honest Production-Maturity Framing (Mandatory):** Forensics prove this is a **live mainnet industrial demonstrator / trade-fair pilot** (showcased live at **SPS 2026 — Smart Production Solutions** in Nuremberg, Nov 24–26, 2026, and demonstrated in Paris & Berlin on Dec 15, 2026)—**not yet a mass-production factory-line rollout**. Being transparently honest about pilot status builds maximum credibility with engineering readers.

### 5.2 Verified Contracts, Controllers & ALL 4 Live Mainnet AuditTrails

**100% Framework Attribution Discovery:** Querying the entire `IOTA Audit Trails` shared package (`0x960d8a375af7bd09d19f08a9648940caf7e76289de90aa258b9e8e30a84f1b8a`) across all of IOTA Mainnet proved that **all `4` AuditTrail objects (`46` events, `135` Move calls, `61` attributed TXs including Asset DID ops)** belong exclusively to the **Siemens / ifak SIRIUS 3RW55** pilot!

| AuditTrail Object ID | Controller Wallet (Self-Paid, `0%` Gasless) | Created (UTC) | Live Retained Records | Forensic Purpose & Real Locations Decoded |
|---|---|---|---|---|
| **`0xd088ab653e1a4080868b971179f2bbdf2d4d30dbd2e564445fdf22e23319f4ec`** | `0x5a0496469666ab8774e32d019ee6cfd6010b366c21a9d78cd67c86207aa3b477` | `2026-08-14 11:24:55` | `9` (`seq 0`–`8`) | **Trail #1 (Aug Validation):** First mainnet schema tests (`TestMainnet`–`Test3Mainnet`, Refurbish VC structure). |
| **`0xd56a616539a1843d7b6a72d520be5b092c1bb47f3adb8ac0d2c672e48a18ab07`** | `0x6a10a998b3255c70573f34b6635a02a86ae6e03a80736099925cf806ca95c95c` | `2026-09-24 06:59:20` | `4` retained (`seq 0, 2, 3, 7`; 4 pruned) | **Trail #2 (Sep–Nov Staging):** Second-life service testing across Magdeburg, Berlin, and Hamburg; exercised `delete_record` permissions. |
| **`0xf0b2f3713545ace66363a95a65d5063b3eebeb7501d2ded539c9dbd16d828b39`** | `0x7b8432311ead5fe1aa3a137e638a570d762685a419396cc1d927481c0a39b324` | `2026-11-15 12:33:02` | `7` (`seq 0`–`6`) | **Trail #3 (Nov–Dec 15 Active Demo):** Includes **`NST Trutnov`** (Siemens' real Czech SIRIUS switchgear factory!), Erlangen, Magdeburg, and **Dec 15 entries from `Siemens AG` (Paris) & `Siemens Berlin`**! |
| **`0xe412bea6410f1a0e69401db38564e30090717b4404ee12e7b798b00b550490a7`** *(Registered Key Object)* | `0x7b8432311ead5fe1aa3a137e638a570d762685a419396cc1d927481c0a39b324` | `2026-11-24 07:44:09` | **`10` (`seq 0`–`9`)** | **Trail #4 (SPS 2026 Nuremberg Live Booth Checkbook):** Linked to Asset DID `0x5f3a81ab197ea199889cf02b469744601364554738fb28896e09a9ba74377354` (`/asset/2602241123456`). |

### 5.3 Live Decoded Payloads — All 10 Entries of SPS 2026 Checkbook (`0xe412bea6...`) `[LIVE RPC/GRAPHQL VERIFIED]`

Every record inside `0xe412bea6...` (`LinkedTable<u64, Record<Data>>`) embeds a **complete, self-contained JSON payload** uniting four enterprise standards simultaneously:
1. **W3C Verifiable Credential v2** (`ServiceCheckbookEntryCredential`)
2. **IDTA Asset Administration Shell (AAS)** (`SubmodelElementCollection` `ServiceRecord`, semanticId `urn:dlt-checkbook:aas:ServiceRecord:1.0`, OpenStreetMap lat/lon coordinates)
3. **`OrganizationRoleCredential`** issued by **`did:web:ifak.de`** certifying the technician's role
4. **`IotaWalletPersonalMessageProof2026`** + SHA-256 `predecessor` hash chaining each service log to the prior entry!

| Seq | On-Chain Timestamp (UTC) | Organization / Booth Signer | Role / Location | Operation & Decoded Checkbook Entry | Outcome & Honest Pilot Note |
|---|---|---|---|---|---|
| **`#0`** | `2026-11-24 07:47` | **Siemens AG** | Manufacturer · Nuremberg | *Manufacturing of soft starter* | `passed` (Genesis factory birth log) |
| **`#1`** | `2026-11-25 08:02` | **Demo Service Partner GmbH** | Service Partner · Berlin | *Service testing for second life* | `passed` (Demonstrator role VC) |
| **`#2`** | `2026-11-25 08:31` | **Siemens** | OEM Service · Nuremberg | *Service* | `passed` |
| **`#3`** | `2026-11-25 10:49` | **DLT.GREEN GmbH** | *Autorisierter Systemintegrator* · Nuremberg | *"DLT.GREEN and INSOFT was here"* | `passed` (Cross-link: same Austrian firm live on ObjectID!) |
| **`#4`** | `2026-11-25 13:10` | **ifak** | R&D Authority · Magdeburg | *New service entry* | `passed` |
| **`#5`** | `2026-11-25 15:47` | **Nuremburg Messe** | Visitor Demo · Heidelberg | *Service for second use* | `passed` |
| **`#6`** | `2026-11-25 16:03` | **what** | Live Booth Visitor · Nuremberg | *Testing for useability* | `great passed` (Interactive trade-show input) |
| **`#7`** | `2026-11-25 16:31` | **Sustainability Governance Team** | Sustainability · Nice, France | *"Florent was here"* | `passed` |
| **`#8`** | `2026-11-26 09:19` | **Nina und Johannes** | Booth Demo · Nuremberg | *SPS demo* | `passed` |
| **`#9`** | `2026-11-26 09:50` | **ifak** | *Jährliche Wartung* · Magdeburg | *"DLT ist super1!"* | `passed` (Simulated future `performedAt: 2030-07-14` lifecycle test) |

### 5.4 Provenance-Tagged Metrics Summary

| Metric | Verified Value | Provenance Tag |
|---|---|---|
| Attributed Mainnet TXs (All / 30D) | `61` / `4` (`0%` gasless, `0.061 IOTA` comp gas) | `[ALREADY IN SNAPSHOT]` |
| Share of All Mainnet `IOTA Audit Trails` Activity | **`100.0%`** (`4 / 4` AuditTrail objects, `46 / 46` events) | `[LIVE SENTIO SQL VERIFIED]` |
| Total Retained Decoded Lifecycle Records Across 4 Trails | **`30` records** (`9` + `4` + `7` + `10`; latest Dec 15 Paris/Berlin) | `[LIVE RPC/GRAPHQL VERIFIED]` |
| Embedded Open Standards Verified On-Chain | `W3C VC v2` + `IDTA AAS 1.0` + `did:web:ifak.de` + `SHA-256` chaining | `[LIVE RPC/GRAPHQL VERIFIED]` |
| Commercial Production Factory Volume (SIRIUS units/yr) | Pilot/demonstrator only today; no factory-wide rollout on-chain yet | `[PRIVATE / UNOBSERVABLE]` |

### 5.5 Copy-Paste Queries (`0 SU RPC` Full Checkbook Reader + `Sentio SQL`)
**Free Public RPC (`0 SU`) Live Checkbook Collector:**
1. Call `iota_multiGetObjects` on all 4 AuditTrail IDs (`0xe412bea6...`, `0xf0b2f371...`, `0xd56a6165...`, `0xd088ab65...`) with `{"showContent": true}` → reads `records.fields.id.id` (`LinkedTable` ID) and `records.fields.size`.
2. Call `iotax_getDynamicFields(linked_table_id)` + `iota_multiGetObjects` → decode each entry's byte vector as UTF-8 JSON to render every single live AAS `ServiceRecord` entry at **`0 SU`**!

```sql
-- Siemens / ifak Audit Trails Live Activity Monitor (~20 SU)
SELECT
  toDate(timestamp) AS day_utc,
  sender,
  count(DISTINCT transaction_digest) AS txs,
  count() AS move_calls
FROM iota.move_calls
WHERE package = '0x960d8a375af7bd09d19f08a9648940caf7e76289de90aa258b9e8e30a84f1b8a'
  AND toDate(timestamp) < toDate(now())
GROUP BY day_utc, sender
ORDER BY day_utc DESC;
```

### 5.6 Interactive Chart Blueprint (Refined Swiss Gallery 2.0)
- **Hero Visual — "SIRIUS 3RW55 Digital Checkbook Timeline" (Interactive Vertical Hash-Linked Ledger):**
  - Rather than a misleading bar chart over 4–10 pilot entries, render an **authentic Industrial Service Checkbook Timeline** on pure white canvas: a vertical hairline chain where each node (`#0` → `#9` on Trail #4, or toggleable to Trail #3's `NST Trutnov` → `Paris` → `Berlin` Dec 15 logs) displays timestamp, signer badge (`Siemens AG`, `ifak`, `DLT.GREEN GmbH`), city, operation type, and a crisp green `passed` indicator—linked by explicit truncated SHA-256 `predecessor` hashes.
  - **Curved Hand-Drawn Ink Annotation:** Honest editorial callout right beside the timeline header: *"Live mainnet pilot (100% of IOTA Audit Trails usage) — SPS 2026 Nuremberg demo & Dec 15 Siemens Paris/Berlin tests, not yet factory-scale."*
- **Dotted-Underline Rollovers:** Tapping `IDTA AAS`, `did:web:ifak.de`, or any checkbook row opens the exact live JSON `ServiceCheckbookEntryCredential` payload + plain-English explanation of Asset Administration Shells.
- **Mobile 4-Lens Switcher (`<= 767px`):** `SPS Checkbook` (`#0–#9` timeline) | `Dec 15 Trail` (Trail #3 Trutnov/Paris/Berlin) | `4-Trail Census` (All 4 mainnet trails ranked) | `AAS Standard` (How W3C VC + AAS + hash chain fit together).

---

## Protocol 6 — `objectid` (ObjectID — 29-Package Digital Twin, GS1 & Document Trust Suite)

### 6.1 Real-World Story & Institutional Context
**What practically happens:** **ObjectID** (`objectid.io`, built by Italian enterprise engineering partners including **NXC Technology**) provides a modular industrial trust layer on IOTA Mainnet connecting physical machines, industrial assets, live MQTT IoT telemetry streams, and regulated business documents to domain-linked digital identities. Instead of building a single monolithic contract, ObjectID deployed **29 Move packages** across four distinct real-world product pillars—all backed by a dedicated **gas sponsor (`0x7bf476fa...`)** so industrial technicians, logistics terminals, and document verifiers never have to touch crypto wallets or hold `IOTA`.

- **Official Platform Pillars `[WEB/API ENRICHABLE]`:** Verified live on `objectid.io`: (1) **Product Identity (`oid_object`)** — domain-linked digital twins with attached sub-components and maintenance logs; (2) **Digital Twin (`oid_twin`)** — real-time MQTT industrial telemetry streams anchored via prepaid credit subscriptions; (3) **Document Lifecycle Trust (`oid_document`)** — multi-approver PDF notarization with `DRAFT → APPROVAL_PENDING → APPROVED → RELEASED` state transitions; and (4) **GS1 Supply Chain (`OIDGs1IHub`)** — GS1 EPCIS 2.0 / GTIN / SGTIN / SSCC / Digital Link standard compliance.

### 6.2 Verified Contracts (29-Package Lineage Decoded Into 5 Functional Tracks)

| Product Track | Key Verified Package IDs (All 29 Tracked in Registry) | Live TXs (`[LIVE SENTIO SQL VERIFIED]`) | Active Window (UTC) | Forensic Role & ABI Summary |
|---|---|---|---|---|
| **1. `oid_twin` IoT Telemetry** | **`0x9c0bba22b50956cd713053804dd058d2fc41a064ba8b1a64bac9d74c15f572e7`** (v1 burst) + `0x0a792a28...` (v2) | **`1,302`** (`1,279` `add_dataset`) | `2026-08-22` → `2026-09-01` | 10-day industrial MQTT digital-twin telemetry run pulsing every **exact 300 seconds (5 minutes)**. ABI includes `OIDTwinDataset`, `OIDTwinCommand`, `OIDTwinState`, `OIDTwinModelRef`, `OIDTwinMaturityAssessment`. |
| **2. Core Product Twin (`oid_object` / `oid_identity` / `oid_credit`)** | **`0xc6b77b8ab151fda5c98b544bda1f769e259146dc4388324e6737ecb9ab1a7465`** (active core) + `15` upgrade/split packages (`2025-05` → `2026-06`) | **`230+`** (`56` `update_op_code`, `38` `update_geolocation`, `28` `mint_credit`, `25` `create_object`, `16` `anonymous_message`, `13` `delete_object`) | `2025-07-30` → `2026-11-30` | Domain-linked physical product twins (`OIDObject`, `OIDComponent`, `OIDEvent`, `ControllerCap`) for real Italian industrial customers (`icoy.it`, `nxc.technology`, `opentia.com`). |
| **3. Active Document Verification (`oid_document`)** | **`0x430720f08d7b26143a4099d64b48b3f9755ab0050728ece301b715eb0b1aa3c8`** (active Jun–Dec 2026) + `0x6399e605...` (`30` TX) + 2 Jan v1 pkgs | **`82+`** (`52` on active `0x4307...`: `16` `create_document`, `12` `approve_document`, `24` `update_document_status`; **`42` TX in 30D**) | `2026-01-01` → **`2026-12-27 14:09 UTC`** | **Live commercial revenue workflow today!** Actively used by **`DLT.GREEN GmbH` (Austria)** to approve & publish verifiable IOTA Mainnet Staking Tax Reports! |
| **4. Config & Key Rotation (`oid_config` / `oid_key_rotation` / `sponsor`)** | **`0x6148d3674590634d59f8f972d71dd6148e014dd9c036c048d446853dd80049f4`** (`34` `set_default_json`); `0x47265dae...` (`0` calls!); `0x1c3cc903...`; `0xc6d7ac4a...` | **`34+`** | `2026-02-05` → `2026-11-02` | Dynamic JSON configuration templates, cryptographic key rotation, and dedicated `sponsor` module. |
| **5. GS1 Integration Hub (`OIDGs1IHub`)** | **`0x949abb7b9e90778d62a70636736a69376284f31f0e40a3e5e7003a839d72be34`** | **`0`** (deployed, awaiting activation) | Published `2026-02-25` | Full GS1 EPCIS 2.0 / GTIN / SGTIN / SSCC / GLN / Digital Link ABI (`GS1Registry`, `GS1Resource`, `GS1Event`) deployed on mainnet, ready for enterprise supply-chain onboarding. |

- **Deployers & Gas Sponsor:** Deployers `0x59dadd46...` & `0xbca71c7a...`; Gas Sponsor **`0x7bf476fae029732ba7d222a0fba228b876ced601d588ed23762a8cc10247c0f7`** (Rank #17 network sponsor: **`1,654` sponsored TXs across `92` unique end-user wallets**, `13.1539 IOTA` net gas all-time = `$0.30`!).

### 6.3 Live Decoded On-Chain Objects & Real Commercial Customers `[LIVE RPC/GRAPHQL VERIFIED]`

Reading live Move objects across all 3 active tracks uncovered **four named real-world European commercial entities** operating live on ObjectID:

1. **ITWAY / ICOY Industrial Safety Forklift (`https://icoy.it/` — Publicly Traded Italian Tech Group, Object `0x31ed2dbc8db676e830ddc421355b265d454431e48d5a15a597a48691b17648ce`):**
```json
{
  "type": "oid_object::OIDObject",
  "object_type": "device",
  "description": "ICOY NUOVO BORGO TERMINAL",
  "immutable_metadata": "{\"serialNumber\":\"NBT-FL-001\",\"manufacturer\":\"ITWAY\",\"model\":\"ICOY MOVER FORKLIFT\"}",
  "product_url": "https://icoy.it/",
  "creator_did": "did:iota:0xb2182c338c79ba86a12a03eaab659a9214410a23cdf15bdd2e0084b00c23e2ee"
}
```
2. **NXC Technology Automotive Twin & Real Italian Service Logs (`https://nxc.technology/`, Object `0xf82920aa...`, Plus Code `8FQFJ8H4+XJ` = Northern Italy):** Linked `OIDComponent` objects (`Engine`, `Battery`, `Wheel certification`, `documentazione`) and real `OIDEvent` maintenance history:
   - `repair` (`0x3617225e...`): `{"repair_provider":"riparate batteia guasta"}` (*"repaired faulty battery"*)
   - `inspection` (`0x57b78e06...`): `{"result":"ottimo "}`, `{"status":"tutto ok"}`
   - `maintenance` (`0xc7dd0317...`) & `loan` (`0xd88f2489...`)
3. **Opentia (`https://www.opentia.com/`):** Verified `ControllerCap` (`0x9818657b...`) linking `opentia.com` to on-chain DID `0xe9be53ab...`.
4. **DLT.GREEN GmbH (Austria) — LIVE Active Commercial Document Workflow (`2026-12-27 14:09:46 UTC`, TX `Hv1boWD3ewW4iy9WXgcBfqNJoE7g3WFTmFMfvzoNC8da`, Object `0x261adc0950265c3daf7932fbd1e73c5288d8118660e0bd9e7a222f5ef3635579`):**
```json
{
  "type": "oid_document::OIDDocument",
  "creator_url": "https://dlt.green/",
  "description": "Staking Report",
  "document_url": "https://dlt.green/api/did/0x261adc0950265c3daf7932fbd1e73c5288d8118660e0bd9e7a222f5ef3635579",
  "hash": "617806589d222d771ba12b3d7fab9e1436c892dcc6996f1df7938d126dc5d214",
  "credit": 16,
  "status": 3,
  "immutable_metadata": "{\"Company\":\"DLT.GREEN GmbH\",\"CompanyCountry\":\"AT\",\"Network\":\"IOTA Mainnet\",\"Locale\":\"Deutsch\",\"Currency\":\"EUR\",\"PricingMode\":\"to the respective epoch\",\"DateRangeFrom\":\"2025-05-01\",\"DateRangeTo\":\"2026-11-30\",\"Timezone\":\"Europe/Berlin\"}",
  "change_log": [
    "DOCUMENT status updated -> APPROVAL_PENDING",
    "APPROVER status updated -> APPROVED",
    "ObjectID automatic action -> APPROVED",
    "DOCUMENT status updated -> RELEASED"
  ]
}
```
5. **`oid_twin` Prepaid SaaS Subscription Account (`0xfbf771e193bb5df106ba0f9f78d185b50604e4f83e8e1d0651f2fde6d206f959`):** Reveals ObjectID's live SaaS credit metering directly on-chain (`customer_id: "base-311f15c65c6f3b47"`, `plan: 1`, `credit_limit: 10000`, **`credits_used: 1294`**, `twin_limit: 5`, `active_twin_count: 1`). The associated twin `0x1fbab18a...` was cleanly deleted via `delete_twin` after the 10-day August IoT trial to reclaim IOTA storage deposit!

### 6.4 Provenance-Tagged Metrics Summary

| Metric | Verified Value | Provenance Tag |
|---|---|---|
| Total Attributed TXs (All / 30D) | `1,731` / `42` (`92.86%` 30D success; `64.29%` sponsored in 30D) | `[ALREADY IN SNAPSHOT]` |
| Gas Sponsor All-Time Reach (`0x7bf476fa...`) | `1,654` TXs across **`92` unique end-user wallets** (`13.1539 IOTA` = `$0.30`) | `[ALREADY IN SNAPSHOT]` |
| Active Move Package Architecture | `29` packages across 5 tracks (`1,279` `oid_twin`, `230+` `oid_object`, `82+` `oid_document`, `34` `oid_config`, `0` `OIDGs1IHub`) | `[LIVE SENTIO SQL VERIFIED]` |
| Verified Named European Enterprise Issuers On-Chain | **4 live orgs:** `ITWAY/ICOY` (`icoy.it`), `NXC Technology` (`nxc.technology`), `Opentia` (`opentia.com`), **`DLT.GREEN GmbH`** (`dlt.green` — active Dec 27!) | `[LIVE RPC/GRAPHQL VERIFIED]` |
| SaaS Credit Metering (`SubscriptionAccount`) | `1,294 / 10,000` credits consumed during Aug 22–Sep 1 5-min IoT burst | `[LIVE RPC/GRAPHQL VERIFIED]` |
| Underlying MQTT Sensor Payloads & Private PDF Contents | Stored on customer Integration Server / `dlt.green` API (SHA-256 anchored only) | `[PRIVATE / UNOBSERVABLE]` |

### 6.5 Copy-Paste Queries (`Sentio SQL` + `0 SU RPC`)
```sql
-- ObjectID Activity Decomposed Across Its 5 Functional Pillars (~70 SU)
SELECT
  CASE
    WHEN module = 'oid_twin' THEN 'oid_twin (MQTT IoT)'
    WHEN module = 'oid_document' THEN 'oid_document (PDF Workflow)'
    WHEN module IN ('oid_object','oid_identity','oid_credit') THEN 'oid_core (Product Twins)'
    WHEN module = 'OIDGs1IHub' THEN 'GS1 EPCIS Hub'
    ELSE 'oid_config / utils'
  END AS product_pillar,
  count(DISTINCT transaction_digest) AS txs,
  min(timestamp) AS first_ts_utc,
  max(timestamp) AS last_ts_utc
FROM iota.move_calls
WHERE package IN (
  '0x9c0bba22b50956cd713053804dd058d2fc41a064ba8b1a64bac9d74c15f572e7',
  '0x0a792a289ebef800d8cf4867cf186fb3fb81915549b200d7e48be1cddc24a9ac',
  '0xc6b77b8ab151fda5c98b544bda1f769e259146dc4388324e6737ecb9ab1a7465',
  '0x430720f08d7b26143a4099d64b48b3f9755ab0050728ece301b715eb0b1aa3c8',
  '0x6399e60508027bc419c5ba01d77859dfee4c266e93c0c70e48fe7079b1c76079',
  '0x6148d3674590634d59f8f972d71dd6148e014dd9c036c048d446853dd80049f4',
  '0x949abb7b9e90778d62a70636736a69376284f31f0e40a3e5e7003a839d72be34'
)
  AND toDate(timestamp) < toDate(now())
GROUP BY product_pillar
ORDER BY txs DESC;
```
**Free Public RPC (`0 SU`) Live Issuer Spotlight:** Fetch `iota_multiGetObjects` on `0x261adc09...` (latest `DLT.GREEN` `OIDDocument`), `0x31ed2dbc...` (`ITWAY ICOY` forklift), and `0xfbf771e1...` (`SubscriptionAccount`) to keep live SaaS credits and active corporate proofs fresh at `0 SU`.

### 6.6 Interactive Chart Blueprint (Refined Swiss Gallery 2.0)
- **Hero Visual — "29-Package Modular Suite: 5-Pillar Swimlane + Live Enterprise Directory":**
  - **Top Swimlane Chart:** Five crisp horizontal monochrome timeline tracks (one per pillar: `oid_twin`, `oid_core`, `oid_document`, `oid_config`, `GS1 Hub`) from Jul 2025 → Dec 2026, exposing why a raw TX count alone is misleading:
    - Curved ink annotation #1 at `Aug 22–Sep 1`: *"1,279-TX 5-min MQTT telemetry pilot (1,294 SaaS credits used, then cleanly deleted)"*
    - Curved ink annotation #2 at `Dec 16–27`: *"Active today: DLT.GREEN GmbH (AT) issuing approved IOTA Staking Tax Reports"*
    - Curved ink annotation #3 on `GS1 Hub`: *"Deployed Feb 25 — 0 mainnet calls yet (ready for EPCIS onboarding)"*
  - **Lower Ranked Ledger — "Verified On-Chain Issuers":** Four crisp rows (`DLT.GREEN GmbH`, `ITWAY / ICOY`, `NXC Technology`, `Opentia`) with domain badge, asset/document type, and clickable dotted-underline sample object ID.
- **Dotted-Underline Rollovers:** Tapping `DLT.GREEN Staking Report` or `ICOY MOVER FORKLIFT` reveals the live decoded JSON (`change_log` approval pipeline or forklift serial `NBT-FL-001`).
- **Mobile 4-Lens Switcher (`<= 767px`):** `5 Pillars` (Swimlane breakdown) | `Live Customers` (4 verified EU orgs) | `Document Flow` (Dec `DLT.GREEN` approval pipeline) | `Gas Sponsor` (`92` users for `$0.30`).

---

## Protocol 7 — `seedlot` (Seedlot — Lake Toba Direct-Trade Specialty Coffee Provenance)

### 7.1 Real-World Story & Institutional Context
**What practically happens:** **Seedlot** (`laketoba.seedlot.io`) is a direct-trade specialty coffee and agroforestry provenance platform built for smallholder forest-farmer cooperatives (*KTH — Kelompok Tani Hutan*) farming high-altitude Arabica coffee around **Lake Toba, North Sumatra, Indonesia**. Under the **EU Deforestation Regulation (EUDR)**, European coffee importers must prove with exact GPS land polygons (KML files) that every single coffee lot was grown on non-deforested land. Seedlot maps every farmer's physical parcel as an on-chain `Lot` object (carrying its elevation in meters above sea level, IPFS KML polygon CID, and SHA-256 hash), accredits farmer-group leaders via an **`@iota/hierarchies` Federation**, and provides full Move smart-contract modules for harvests, bags, specialty cupping scores, sustainability certificates, and USDC direct-trade payouts.

- **Honest Dormancy Audit (Mandatory):** Live RPC & Sentio verification on `2026-12-29` confirms **zero new transactions since April 21, 2026 (`0` TX in 30D/90D/180D)**. Genesis farm onboarding was completed thoroughly (`147` mapped lots, `6` accredited KTH farmer groups, `293` audit records), but **zero post-harvest commercial events** have occurred on-chain yet.

### 7.2 Verified Contracts, Sponsor & Key Objects

| Role | Address / Object ID | Attribution & Verification Status |
|---|---|---|
| **Core 14-Module Move Package** | `0x6fa1ad63484171db9383511b3ab440e5c2bdd53eff792c1d2806a5345d1b5c79` | `[ALREADY IN SNAPSHOT]` Modules: `access`, `admin`, `audit`, `certifications`, `collective`, `events`, `identity`, `lot`, `lot_display`, `produce_token`, `registry`, `stake`, `types`, `usdc`. (`350` core TXs). |
| **Lake Toba `@iota/hierarchies` Federation** | `0x6a89d2121d7b00229417ad454a64fba9c155dc18ecde8332cc0edc6513c957bc` | `[LIVE RPC/GRAPHQL VERIFIED]` **1 of only 5 Hierarchies Federations on all of IOTA Mainnet** (`18` TXs, 2 roots, 8 accreditations, 6 governance properties: `lot.verified`, `lot.organic`, `farmer.certified`, `farmer.trained`, `batch.quality.grade_a`, `domain.owned = "laketoba.seedlot.io"`). |
| **Lake Toba Collective Object** | `0x607de523bcedf72fa79206a4d072c85f84f504407644b3594a8843cc6cf4a57b` | `[LIVE RPC/GRAPHQL VERIFIED]` `did:iota:laketoba.seedlot.io`, `147` lots added (`2026-04-21 07:27–07:29 UTC`). |
| **Gas Sponsor Wallet** | `0xf67025a4979d8be4cf201a692b894849d85c92bbdb5159ad9bfccf0a8369723c` | `[LIVE RPC/GRAPHQL VERIFIED]` Live balance **`24.7569212 IOTA`** across `241` pre-split gas coins (untouched since Apr 2026 — funded & ready to resume!). |

### 7.3 Live Decoded Farm Ledger (`0 SU` Full Audit of All 147 Coffee Lots & All 6 KTH Farmer Groups) `[LIVE RPC/GRAPHQL VERIFIED]`

#### 1) All 6 Accredited Lake Toba Smallholder Forest-Farmer Groups (*KTH*) & Mapped Lots
| Rank | Smallholder Cooperative (*KTH*) | Accredited Group Head | On-Chain Farmer Wallet | Mapped On-Chain `Lot`s |
|---|---|---|---|---|
| **1** | **KTH Lestari** | **Benson Marbun** | `0x65a48f5d12e643f1b290ba42bde2ef99fba9305c39f77eea14af54915eec297a` | **`77`** (`52.4%`) |
| **2** | **KTH Sipolha** | **Anton Ambarita** | `0x1a8853697b620aba46c55ad580a2a91c38e6f1b9c288b6c4782f979d31a61a6f` | **`41`** (`27.9%`) |
| **3** | **KTH Gorbus Nauli** | **Dodi Damanik** | `0x9a86f73280c936a6d73adcb2dd30671ef08e0d582838579a0b06a332319c3ee9` | **`24`** (`16.3%`) |
| **4** | **KTH Harangan** | **Ramlan Tampubolon** | `0x19803a1dca1860060fc361262f939925172a50ab20e77452900fd48be977966c` | **`3`** (`2.0%`) |
| **5** | **KTH Bonan Dolok Indah** | **Inaro Vanriga Sinaga** | `0x6e23422c12db16d408c1d6c1a152acb5ae37597d286693309efcd93eeb81408b` | **`1`** (`0.7%`) |
| **6** | **KTH Naro Green** | **Gomgom Sinaga** | `0xc8cf01c5...` *(plus 1 genesis/test lot on `0x5a9e2e51...`)* | **`0`** *(accredited; `1` test lot on `0x5a9e...`)* |

*(Plus `ManagerCredential` & `OracleAuthorizationCredential` issued to collective operator `0x13854ba30522fc01dcccf17e5a1cab4cc9dd591dd4440d385de6979de68451e9` = 8 live credentials total!)*

#### 2) Live Decoded Coffee Lot Sample (`0x194ba2185ce0ac0bb8ec83eaa12e7072a15b28acdacdfff3778322ab35784448`) `[LIVE RPC/GRAPHQL VERIFIED]`
```json
{
  "type": "seedlot::lot::Lot",
  "country": "Indonesia",
  "region": "North Sumatra",
  "masl": "1171",
  "active": true,
  "farmer_did": "did:iota:0x65a48f5d12e643f1b290ba42bde2ef99fba9305c39f77eea14af54915eec297a",
  "kml_ipfs": "ipfs://bafkreieqzpmriz5ua3wpcjrilynbuqpc7dfwd3igibvg3pjnintk4kzpry",
  "kml_hash_hex": "90cbd91467b406ecf126285e1a1a41e2f8cb61ed06406a6dbd2d4366ae2b2f8e"
}
```
- **Geographic & Agroforestry Footprint (`147` Lots):** `146` real lots in `North Sumatra` (+1 empty genesis test lot), elevation averaging **`1,185.1 m` above sea level** (peak **`1,320 m`** — textbook specialty high-grown Arabica belt), `146` lots with carbon/agroforestry buffer pools (`buffer_pool_trees` events logged), and `293` immutable `AuditRecordAppended` entries across `147` `LotAuditTrail` objects.
- **Post-Harvest Commercial Activation Check (100% Honest):** Reading every downstream registry object proves **`0` active commercial batches yet**: `BagRegistry = 0`, `HarvestRegistry = 0`, `LifecycleRegistry = 0`, `CuppingScoreRegistry = 0`, `SustainabilityCertRegistry = 0`, `USDCTreasury = 0`, `SeedlotTreasury = 0` (`royalty_rate_bps: 250` = `2.5%`).

### 7.4 Provenance-Tagged Metrics Summary

| Metric | Verified Value | Provenance Tag |
|---|---|---|
| Total Attributed TXs (All / 30D) | `368` (`350` core + `18` Hierarchies) / **`0` (30D — dormant since Apr 21)** | `[ALREADY IN SNAPSHOT]` |
| Live Mapped Coffee Lots (`North Sumatra`) | **`147` lots** (`146` real Lake Toba parcels w/ IPFS KML polygons, avg `1,185.1 m`, max `1,320 m`) | `[LIVE RPC/GRAPHQL VERIFIED]` |
| Accredited Farmer Cooperatives (*KTH*) | **`6` named groups** (`KTH Lestari`, `Sipolha`, `Gorbus Nauli`, `Harangan`, `Bonan Dolok Indah`, `Naro Green`) | `[LIVE RPC/GRAPHQL VERIFIED]` |
| Post-Harvest Supply Chain & Settlement Activity | **`0` harvests, `0` coffee bags, `0` cupping scores, `0` USDC payouts** | `[LIVE RPC/GRAPHQL VERIFIED]` |
| Gas Sponsor Readiness (`0xf67025a4...`) | **`24.7569 IOTA`** across `241` pre-split gas coins (ready to reactivate) | `[LIVE RPC/GRAPHQL VERIFIED]` |
| Individual Smallholder Household Income / Off-Chain Coffee Buyers | Not recorded on-chain while commercial registries remain at `0` | `[PRIVATE / UNOBSERVABLE]` |

### 7.5 Copy-Paste Queries (`0 SU RPC` Wakeup Watch + `Sentio SQL`)
**Free Public RPC (`0 SU`) Wakeup Detector:** Query `iota_getBalance("0xf67025a4979d8be4cf201a692b894849d85c92bbdb5159ad9bfccf0a8369723c")` and `iota_getObject` on the `HarvestRegistry` / `BagRegistry` / `USDCTreasury` IDs. The moment `totalBalance` moves below `24.7569212 IOTA` or any downstream registry increments above `0`, Seedlot has transitioned from genesis mapping into live harvest commercialization!

```sql
-- Seedlot Event Funnel & Wakeup Monitor (~25 SU)
SELECT
  splitByString('::', type)[-1] AS event_name,
  count() AS events,
  min(timestamp) AS first_ts_utc,
  max(timestamp) AS last_ts_utc
FROM iota.events
WHERE package_id = '0x6fa1ad63484171db9383511b3ab440e5c2bdd53eff792c1d2806a5345d1b5c79'
  AND toDate(timestamp) < toDate(now())
GROUP BY event_name
ORDER BY events DESC;
```

### 7.6 Interactive Chart Blueprint (Refined Swiss Gallery 2.0)
- **Hero Visual — "Seed-to-Cup Readiness Funnel" Horizontal Pipeline + KTH Cooperative Ranked Ledger:**
  - **Top Visual (Lifecycle Funnel):** Six crisp architectural blocks arranged left-to-right showing **Completed Genesis Stages (filled deep ink)** vs. **Awaiting Activation Stages (dotted hairline outline at `0`)**:
    `[1. Federation & 6 KTH Heads: 8 creds]` → `[2. EUDR Farm Lots: 147 lots]` → `[3. Audit Trails: 293 logs]` → `[4. Harvests: 0]` → `[5. Coffee Bags & Cupping: 0]` → `[6. USDC Direct Payouts: 0]`.
  - **Curved Hand-Drawn Ink Annotation:** Pointing at the drop from Stage 3 to Stage 4: *"Genesis EUDR mapping completed Apr 21, 2026 (`24.76 IOTA` sponsor funded) — watching for first harvest & export batch."*
  - **Lower Ranked Ledger:** All 6 named Lake Toba *KTH* cooperatives ranked by lot count (`KTH Lestari: 77`, `KTH Sipolha: 41`, `KTH Gorbus Nauli: 24`, etc.) with average parcel elevation (`1,185 m`) and a dotted-underline link to a real IPFS KML boundary hash.
- **Mobile 4-Lens Switcher (`<= 767px`):** `Lifecycle` (6-stage funnel) | `6 KTH Groups` (Ranked cooperative ledger) | `EUDR Lots` (Elevation & KML hash sample) | `Watch Signal` (`24.76 IOTA` sponsor wakeup monitor).

---

## Protocol 8 — `bolt-earth-realfi` (CRITICAL FORENSIC AUDIT: ChargeFrog Misattribution & Dormancy!)

### 8.1 Major Forensic Finding — Why Current Attribution Is Wrong
**What practically happened:** `registry/entities.yaml` currently lists Move package `0x7110f3de3ddd9621d27def0543c5bce0b16140322fce9e34fcd63170a64d56b9` under **`bolt-earth-realfi`** (*"Bolt.Earth RealFi — EV charging infrastructure RealFi deployment"*), with `0` transactions attributed in `snapshot.json`.

**Direct bytecode disassembly + live RPC object decoding on `2026-12-29` proves a critical misattribution:**
1. **Package `0x7110f3de...` is NOT India's Bolt.Earth — it is `ChargeFrog`!** Reading its live `CoinMetadata<BOLT>` (`0x2a4d4ecf9c65949ef5ed5261246598c1d02bf54068ec638548eb3dcd3c6594dd`) and `Display<StationFund>` (`0x245afb9a...`) returned verbatim on-chain branding:
   - `CoinMetadata.name`: **`"ChargeFrog BOLT Token"`**
   - `CoinMetadata.symbol`: **`"BOLT"`** (`decimals: 9`)
   - `CoinMetadata.description`: **`"Closed-loop BOLT token"`**
   - `Display<StationFund>`: **`"ChargeFrog Station #{station_id}"`** — **`"A green energy charging station powered by investors."`**
   - Cross-referencing web documentation (`[WEB/API ENRICHABLE]`): **ChargeFrog** is a multi-chain Web3 buildathon/hackathon EV-charging RWA tokenization prototype (with deployments across Hedera/Arbitrum/IOTA) whose closed-loop charging credit happens to be named **`BOLT`**. The ticker name `BOLT` caused an understandable earlier conflation with **Bolt.Earth** (the real Indian EV charging network that operates `30,000+` charge points and announced IOTA RealFi collaboration interest).
2. **Exact On-Chain Lifecycle — Zero Post-Publish Transactions (`[LIVE SENTIO SQL VERIFIED]` + `[LIVE RPC/GRAPHQL VERIFIED]`):**
   - On **`2026-01-16 12:38:24 UTC`** (TX `GWdh62d1XhGcAAjaGVaynhdu7oqXCHhpRoBmNwgDxFQj`), deployer wallet **`0x1d4ec616351c6be450771d2b291c41579177218da6c5735f2c80af8661f36da3`** received **`5.00 IOTA`**.
   - Five minutes later, at **`2026-01-16 12:43:51 UTC`** (TX `Dg31WfZVbXeH3JPQQyYUzH3hJf3YvcDGwpga2WtNGc2J`), it published `0x7110f3de...` (spending **`0.201204 IOTA`**), initializing 11 Move modules (`bolt`, `proxy`, `registry`, `shares`, `station`, `station_ecomajestic`, `station_majestic_labs`, `station_mount_austin`, `station_nottingham`, `tokenized_asset`, `unlock`), `BoltTreasury` (`total_supply: 0`), and 4 station asset wrappers referencing UK & Malaysian sites (**`Nottingham`**, **`Mount Austin`**, **`Majestic Labs`**, **`EcoMajestic`**).
   - **Zero Move calls, zero `BoltPurchased` events, and zero station shares have ever been executed since.** Deployer balance remains untouched at **`4.7987964 IOTA`** (`1` coin object).
3. **Forensic Check on `boltearth.iota` Domain (`[LIVE SENTIO SQL VERIFIED]`):** X.com intelligence noted `boltearth.iota` sold for `50 IOTA` in the January 2026 Genesis Auction. Querying all `30` mainnet transactions of the `boltearth.iota` target wallet **`0x182f8940ce9ed90ec5be805f085ebe1d015e09e0dbd5f297e26f5da24a8b6c3e`** (`2026-07-21` → `2026-12-04`) showed **exclusively `IOTA Names` domain renewals (`payment::renew`) and plain coin transfers (`publish_count = 0`)**—zero smart contracts deployed.

### 8.2 Verified Contracts & On-Chain Objects (ChargeFrog Prototype)

| Role | Address / Object ID | Attribution & Verification Status |
|---|---|---|
| **Misattributed Package (Actually `ChargeFrog`)** | `0x7110f3de3ddd9621d27def0543c5bce0b16140322fce9e34fcd63170a64d56b9` | `[LIVE RPC/GRAPHQL VERIFIED]` 11 modules; published `2026-01-16 12:43:51 UTC`; **`0` post-publish TXs**. |
| **Deployer Wallet** | `0x1d4ec616351c6be450771d2b291c41579177218da6c5735f2c80af8661f36da3` | `[LIVE RPC/GRAPHQL VERIFIED]` Funded `5.00 IOTA`, spent `0.201204 IOTA` on publish, idle at `4.7987964 IOTA`. |
| **`CoinMetadata<BOLT>` & `BoltTreasury`** | `0x2a4d4ecf...` (`"ChargeFrog BOLT Token"`) & `0xbda3d3b4...` (`total_supply: 0`) | `[LIVE RPC/GRAPHQL VERIFIED]` Proves `ChargeFrog` branding & `0` circulating supply. |
| **4 Dormant Station Wrappers** | `0x4d120b8d...` (`Nottingham`), `0xd555640c...` (`Mount Austin`), `0xb10572db...` (`Majestic Labs`), `0xfe273942...` (`EcoMajestic`) | `[LIVE RPC/GRAPHQL VERIFIED]` UK + Johor/Selangor (Malaysia) demo station references; `0` investor shares minted. |
| **`boltearth.iota` Domain Holder Wallet** | `0x182f8940ce9ed90ec5be805f085ebe1d015e09e0dbd5f297e26f5da24a8b6c3e` | `[LIVE SENTIO SQL VERIFIED]` `30` TXs (`payment::renew` + transfers only); `0` packages published. |

### 8.3 Live Decoded Proof of Misattribution (`0x2a4d4ecf...`) `[LIVE RPC/GRAPHQL VERIFIED]`
```json
{
  "objectId": "0x2a4d4ecf9c65949ef5ed5261246598c1d02bf54068ec638548eb3dcd3c6594dd",
  "type": "0x2::coin::CoinMetadata<0x7110f3de3ddd9621d27def0543c5bce0b16140322fce9e34fcd63170a64d56b9::bolt::BOLT>",
  "fields": {
    "decimals": 9,
    "name": "ChargeFrog BOLT Token",
    "symbol": "BOLT",
    "description": "Closed-loop BOLT token",
    "icon_url": "https://green-late-sailfish-40.mypinata.cloud/ipfs/bafybeig27ag7ajgbyoebzackksoof6vlp5t5cxs26ql2vvcq7dxitoz6f4"
  }
}
```

### 8.4 Provenance-Tagged Metrics Summary & Registry Recommendation

| Metric | Verified Value | Provenance Tag |
|---|---|---|
| Post-Publish Smart-Contract TXs on `0x7110f3de...` | **`0`** (`1` publish TX on `2026-01-16`, `0` Move calls since) | `[ALREADY IN SNAPSHOT]` / `[LIVE SENTIO SQL VERIFIED]` |
| Verified Brand Inside Live Bytecode & Metadata | **`ChargeFrog`** (`ChargeFrog BOLT Token`, UK/Malaysia stations — **NOT India's Bolt.Earth**) | `[LIVE RPC/GRAPHQL VERIFIED]` |
| Minted `BOLT` Supply & Funded EV Stations | `0 BOLT` / `0` funded stations (`4` empty station wrappers) | `[LIVE RPC/GRAPHQL VERIFIED]` |
| Genuine India `Bolt.Earth` Mainnet Contract Presence | **`0` verified Move packages on IOTA Mainnet today** (watchlist item) | `[LIVE SENTIO SQL VERIFIED]` |
| Real-World Bolt.Earth Off-Chain Charging Network Size | `30,000+` EV charging points across India (not yet bridged on-chain) | `[WEB/API ENRICHABLE]` / `[PRIVATE / UNOBSERVABLE]` |

**Strict Registry Hygiene Action (for `@architect` / future registry patch):**
1. Re-label `0x7110f3de...` cleanly as **`chargefrog-ev-prototype`** (`status: dormant_prototype`, `0` post-publish TXs).
2. Convert **`bolt-earth-realfi`** to `status: watchlist_no_mainnet_contract` (zero false claims of live EV charging telemetry until a genuine Bolt.Earth package deploys!).

### 8.5 Copy-Paste Queries (`Sentio SQL` Watchlist Trigger)
```sql
-- Automated Watchlist Detector: Any ChargeFrog Wakeup OR New EV/Bolt Package Publish (~30 SU)
SELECT timestamp, transaction_digest, package, module, function
FROM iota.move_calls
WHERE (
  package = '0x7110f3de3ddd9621d27def0543c5bce0b16140322fce9e34fcd63170a64d56b9'
  OR lower(module) LIKE '%chargefrog%'
  OR lower(module) LIKE '%boltearth%'
)
  AND toDate(timestamp) < toDate(now())
LIMIT 50;
```

### 8.6 Interactive Chart Blueprint (Refined Swiss Gallery 2.0)
- **Visual Treatment — "Forensic Integrity Callout Card" (No Fake Charts!):** Never fabricate a chart around `0` transactions. Render an authoritative **Swiss Forensic Audit Ledger** inside the Watchlist / Dormant section showing:
  - Hairline status badge: `REGISTRY AUDIT CORRECTION · 0 POST-PUBLISH TX`
  - **Side-by-Side Attribution Audit Table:** *"What the ticker looked like (`BOLT` → assumed Bolt.Earth)"* vs. *"What live mainnet bytecode actually says (`ChargeFrog BOLT Token`, 4 UK/Malaysia station shells, idle since Jan 16, 2026)"*.
  - **Curved Hand-Drawn Ink Annotation:** *"Evidence-first rule: ticker collisions get caught on-chain, never swept under the rug."*
- **Dotted-Underline Rollover:** Tapping `CoinMetadata<BOLT>` reveals the verbatim JSON proving `ChargeFrog BOLT Token`.
- **Mobile 4-Lens Switcher (`<= 767px`):** Collapse into a clean single-panel **Forensic Watchlist Entry** (no redundant 4-lens tabs for a zero-activity watchlist item).

---

## Protocol 9 — `greenqubyte` (GreenQubyte — Scientific & Research Data Provenance)

### 9.1 Real-World Story & Institutional Context
**What practically happens:** Academic laboratories, clinical researchers, biotech teams, and AI research groups constantly face reproducibility crises and intellectual-property priority disputes (*"Prove this dataset, lab notebook, or AI model training log existed unchanged on date X without publishing our proprietary data before peer review!"*). **GreenQubyte** (`greenqubyte.com`) solves this with a non-custodial browser workflow: raw scientific files are hashed locally inside the researcher's browser using Web Crypto **SHA-256** and signed with **Ed25519**, batched into periodic **Merkle-tree epoch roots**, and permanently anchored on IOTA Mainnet using **`IOTA Notarization`** locked until the maximum 32-bit Unix timestamp (**`4,294,967,295` = February 7, 2106**!).

- **Live W3C Web Identity Verified `[WEB/API ENRICHABLE]`:** Fetching `https://greenqubyte.com/.well-known/did.json` resolves a live W3C **`did:web:greenqubyte.com`** document publishing Ed25519 `Multikey` `z6MkvDg8...` and verification API endpoint `https://api.greenqubyte.com`.

### 9.2 Verified Wallet, Shared Rail & Complete 14-Transaction Census

| Role | Address / Object ID | Attribution & Verification Status |
|---|---|---|
| **Sole Anchoring Wallet (Self-Paid, `0%` Gasless)** | `0x5a335b7d9e4a868b747ec18c78113f049435ece8062cad79dc4f9400e0c5510d` | `[ALREADY IN SNAPSHOT]` Funded **`+239.94 IOTA`** (`2026-10-09 21:00:12 UTC`, TX `7D9V8bvcmnus...`); live balance **`239.8928716 IOTA`** (total lifetime spend **`0.0471284 IOTA`**!). |
| **Shared Rail Used** | `0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3` (`IOTA Notarization`) | `[LIVE RPC/GRAPHQL VERIFIED]` Permanent `Notarization<vector<u8>>` with `delete_lock: UnlockAt(4294967295)`. |

### 9.3 Live Decoded Census — ALL 14 Mainnet Transactions & ALL 13 Live Objects `[LIVE RPC/GRAPHQL VERIFIED]`

We decoded **100% (`14 / 14`)** of GreenQubyte's mainnet transactions and **100% (`13 / 13`)** of its created `Notarization<vector<u8>>` objects:

| # | Timestamp (UTC) | TX Digest | Net Cost (`IOTA`) | Decoded Metadata Label | Live Object ID | 32-Byte SHA-256 / Merkle Root (`hex` prefix) |
|---|---|---|---|---|---|---|
| `1` | `2026-10-09 21:01:56` | `5bcApY1JfqT2...` | `-0.001000` | *(Initial failed test)* | *(none)* | — |
| `2` | `2026-10-09 21:03:06` | `B6XpLysL9VWA...` | `-0.003485` | `sha256:greenqubyte:training` | `0x81546ae4...` | `b1386a47d67314ad...` |
| `3` | `2026-10-09 21:03:14` | `2PkJVVWT7Z52...` | `-0.003485` | `sha256:greenqubyte:training` | `0x029fe97a...` | `2d5af80ebe6b74b0...` |
| `4` | `2026-10-09 21:04:09` | `5cvgzUoEeGsz...` | `-0.003485` | `sha256:greenqubyte:training` | `0x46d2941f...` | `edc9036586830414...` |
| `5` | `2026-10-09 21:07:58` | `6qrTBMCcso3B...` | `-0.003485` | `sha256:greenqubyte:training` | `0x48ac2aea...` | `d0d10378a3b61a2d...` |
| **`6`** | `2026-10-09 21:08:17` | `6vEnoCeskzPi...` | `-0.003576` | **`greenqubyte:epoch:e154b22a`** | `0xe0a0cb79...` | `c0268eaf70969401...` |
| **`7`** | `2026-10-09 21:25:01` | `E1StoQeir6qV...` | `-0.003576` | **`greenqubyte:epoch:0ec794c7`** | `0x33db1e30...` | `6d4f4f9fd25ac656...` |
| **`8`** | `2026-10-09 21:59:01` | `8JdvJeXy8Z3o...` | `-0.003576` | **`greenqubyte:epoch:f6d05dee`** | `0x23c182ca...` | `9e8bb8c0fd3e4891...` |
| **`9`** | `2026-10-09 22:35:04` | `CfHuc4xSbJZK...` | `-0.003576` | **`greenqubyte:epoch:63c17da2`** | `0xe066dc18...` | `bb3439622eacaa52...` |
| **`10`** | `2026-11-22 14:10:03` | `HTD7vvvduuC4...` | `-0.003576` | **`greenqubyte:epoch:dd5f0637`** | `0x9d3fd06e...` | `c0d838230ee9db5d...` |
| **`11`** | `2026-11-22 14:25:06` | `BaEKeVS9o1wf...` | `-0.003576` | **`greenqubyte:epoch:1fd61ed4`** | `0x3858a372...` | `3ae7d39e7c3a8b15...` |
| **`12`** | `2026-12-05 17:33:18` | `3sr3Btg1gfi9...` | `-0.003576` | **`greenqubyte:epoch:a4857668`** | `0x147dddbe...` | `d1c275131d710486...` |
| **`13`** | `2026-12-05 17:43:22` | `By3xHuugd6Fy...` | `-0.003576` | **`greenqubyte:epoch:3b2cdc87`** | `0xbae71ee9...` | `24f587eb789be604...` |
| **`14`** | `2026-12-17 20:26:39` | `9NpjNrLzxQjC...` | `-0.003576` | **`greenqubyte:epoch:fc082f47`** | `0xe418566e...` | `ae174490b6166fb2...` |

- **Extraordinary Runway Math:** At an exact net cost of **`0.003576 IOTA` per permanent 80-year-locked Merkle epoch** (`$0.000084`), GreenQubyte's remaining wallet balance of **`239.8929 IOTA`** funds **`67,084` future research epochs**!

### 9.4 Provenance-Tagged Metrics Summary

| Metric | Verified Value | Provenance Tag |
|---|---|---|
| Total Attributed TXs (All / 30D) | `14` (`13` success + `1` failed test) / `3` (30D) | `[ALREADY IN SNAPSHOT]` |
| Live Permanent Merkle Epoch Anchors | **`9` production epochs** + `4` training anchors (`UnlockAt` year **2106**) | `[LIVE RPC/GRAPHQL VERIFIED]` |
| Exact Permanent Storage Cost & Funded Runway | `0.003576 IOTA`/epoch (`239.8929 IOTA` bal = `67,084` epochs runway) | `[LIVE RPC/GRAPHQL VERIFIED]` |
| Public Key Infrastructure (`did:web`) | `https://greenqubyte.com/.well-known/did.json` (`Ed25519` verified live) | `[WEB/API ENRICHABLE]` |
| Number of Lab Files / Researchers Batched Per Epoch | Intentionally concealed inside each 32-byte Merkle root | `[PRIVATE / UNOBSERVABLE]` |

### 9.5 Copy-Paste Queries (`Sentio SQL` + `0 SU RPC`)
```sql
-- GreenQubyte Epoch Cadence & Exact Net Cost Tracker (~15 SU)
SELECT
  timestamp,
  digest,
  status,
  round((gas_computation_cost + gas_storage_cost - gas_storage_rebate) / 1e9, 6) AS net_cost_iota
FROM iota.transactions
WHERE sender = '0x5a335b7d9e4a868b747ec18c78113f049435ece8062cad79dc4f9400e0c5510d'
  AND toDate(timestamp) < toDate(now())
ORDER BY timestamp DESC;
```
**Free Public RPC (`0 SU`) Collector:** Call `iotax_getOwnedObjects("0x5a335b7d9e4a868b747ec18c78113f049435ece8062cad79dc4f9400e0c5510d", {"options":{"showContent":true}})` + `iota_getBalance` to list every permanent `Notarization<vector<u8>>` object and compute funded runway at **`0 SU`**!

### 9.6 Interactive Chart Blueprint (Refined Swiss Gallery 2.0)
- **Hero Visual — "80-Year Scientific Vault Timeline" Dot-Plot + Epoch Hash Ledger:**
  - Crisp horizontal event-strip timeline (`Oct 9` → `Dec 17`) separating the 4 open-circle `training` anchors from the 9 solid-ink `epoch` rollups, paired with a **Curved Hand-Drawn Ink Annotation**: *"Every epoch is permanently locked until Feb 7, 2106 for `0.003576 IOTA` — `239.89 IOTA` runway funds 67,084 epochs."*
  - Clean **Ranked Epoch Ledger** listing all 9 production epochs (`e154b22a` → `fc082f47`) with copyable SHA-256 Merkle roots and a clear privacy notice stating that individual lab document counts inside each Merkle tree are `[PRIVATE / UNOBSERVABLE]`.
- **Dotted-Underline Rollovers:** Tapping `UnlockAt(4294967295)` or `did:web:greenqubyte.com` opens a plain-English explainer of non-custodial browser SHA-256 hashing and maximum Unix timestamp permanent locks.
- **Mobile 4-Lens Switcher (`<= 767px`):** `Epoch Feed` (9-epoch ledger) | `Cadence` (Oct→Dec dot-plot) | `Runway` (`67,084` epochs funded math) | `Privacy Model` (Client-side hash + `did:web`).

---

## Protocol 10 — `gleif-vlei` (GLEIF vLEI Ecosystem — Shared-Rail Watchlist)

### 10.1 Real-World Story & Institutional Context
**What practically happens:** **GLEIF** (*Global Legal Entity Identifier Foundation*, established by the G20 Financial Stability Board in Basel) maintains the global registry of over **`3 million` Legal Entity Identifiers (LEIs)**—20-character ISO 17442 codes used by banks, regulators, and corporations worldwide to identify legal entities in financial and trade transactions. **vLEI (verifiable Legal Entity Identifier)** is GLEIF's cryptographic next generation built on **KERI (Key Event Receipt Infrastructure)**: a strict 4-tier global chain of trust (`GLEIF Root → Qualified vLEI Issuer [QVI] → Legal Entity Organization → Official / Engagement Context Role [OOR / ECR]`, such as a CFO or customs officer authorized to sign a trade invoice).

- **Strategic Partnership Context `[WEB/API ENRICHABLE]`:** In **September 2025**, GLEIF and the IOTA Foundation announced a strategic collaboration bridging GLEIF's KERI-based vLEI trust chain with **IOTA Identity**, **IOTA Hierarchies**, and **TWIN / ICC UK Next-Generation Trade Corridors**—enabling real-time corporate counterparty verification across global trade finance. Notably, IOTA's live trade-finance protocol **Salus** already operates with an LEI-bearing institutional funder (**TradeFlow Capital Management**, LEI `254900OGJ1ZI0RZWAW60`), illustrating the natural convergence of vLEI and IOTA RealFi.

### 10.2 Exhaustive Mainnet Census — Proof of Zero Production Objects Today `[LIVE SENTIO SQL VERIFIED]` + `[LIVE RPC/GRAPHQL VERIFIED]`

To ensure we did not miss any quiet pilot on IOTA's shared trust rails, we ran **two exhaustive mainnet-wide censuses** on `2026-12-29`:

1. **100% Census of `IOTA Hierarchies` (`0x0f75165f01198edbc758df00d61440a46300efb639f3a5c33a7c797a8a66d371`):** Only **`5` `Federation` objects exist on the entire IOTA Mainnet**—and **100% (`5 / 5`) are now positively attributed**:

| # | Federation Object ID | Created (UTC) | Root Authority Wallet(s) | Attestors | Schema Properties Decoded Live | Positive Owner Attribution |
|---|---|---|---|---|---|---|
| `1` | `0x0fb78da3cc01d7bee67fbb82535d6f3491a913fde3fef6cfaabc6e70eefcf25b` | `2026-04-16 02:52` | `0x48d6f674...` | `1` | `[]` | **INCUCAI / Extrimian** (staging #1) |
| `2` | `0xebb5dfe571b206d4e88c85577ef034f054b37b088e5e5f5148f1e1447f11ad12` | `2026-04-16 02:59` | `0x48d6f674...` | `1` | `[]` | **INCUCAI / Extrimian** (staging #2) |
| `3` | `0x28df83407ff33f3e1475964ea373ab602f21b92bd4905163f4f3b54824344ad0` | `2026-04-16 03:14` | `0x48d6f674...` | `2` | `agency.{name,type,status,province}` | **INCUCAI / Extrimian** (staging #3) |
| `4` | `0xb61f55933ac3d4f18ebebd1262dc4bfc428bf0630fb36589b1029f46f057d084` | `2026-04-20 04:50` | `0x99568ab1...` | **`25`** | `agency.{name,type,status,province}` | **INCUCAI Argentina** (production) |
| `5` | `0x6a89d2121d7b00229417ad454a64fba9c155dc18ecde8332cc0edc6513c957bc` | `2026-04-21 05:27` | `0x52f3cf39...`, `0x8257903a...` | **`8`** | `lot.{verified,organic}`, `farmer.*`, `domain.owned` | **Seedlot Lake Toba** (production) |

   → **Verdict:** **`0 / 5` mainnet `IOTA Hierarchies` Federations belong to GLEIF, vLEI, or any QVI.**

2. **Mainnet-Wide `iota.events` Keyword Scan (`gleif`, `vlei`, `qvi`, `keri`):** Returned `35` raw string matches across all historical events—manual forensic inspection proved **`35 / 35` (`100%`) are false positives** caused by random 4-letter character collisions inside legacy 81-tryte migration payout hashes (e.g., `...QVITE...`, `...KERI...`) and IPFS Base32 CIDs (`...cfjqvig3...`). **Zero real GLEIF/vLEI events exist on IOTA Mainnet as of `2026-12-29`.**

### 10.3 Five Automated "Light-Up Signals" to Detect Production Launch First

When GLEIF × IOTA transitions from R&D / KERI bridge architecture into live mainnet production, **one or more of these 5 deterministic on-chain signals will light up immediately**:

| # | Automated On-Chain Light-Up Signal | Exact Detection Mechanism | Cost |
|---|---|---|---|
| **1** | **New `FederationCreatedEvent` (#6+) on `IOTA Hierarchies`** | Watch `0x0f75165f...::main::FederationCreatedEvent` for any new Federation whose `properties` include `lei`, `vlei`, `qvi`, `oor`, `ecr`, or `gleif`. | `~15 SU` |
| **2** | **`LinkedDomains` DID Pointing to `gleif.org` or an Accredited QVI** | Monitor `IOTA Identity v2` DID updates (`identity::propose_update`) resolving to `gleif.org`, `provenant.net`, `vlei.io`, `gs1.org`, `nordlei.org`, `rapidlei.com`, or `cfca.com.cn`. | `~30 SU` |
| **3** | **Dedicated KERI Witness / vLEI Bridge Move Package** | Scan new mainnet package publishes for modules naming `vlei`, `keri`, `gleif`, `qvi`, `acdc` (Authentic Chained Data Container), or `lei`. | `~20 SU` |
| **4** | **`RevocationBitmap2022` Issuer Registries Paired With LEI Schemas** | Track bursts of `IOTA Identity v2` DID creation (similar to TWIN's Dec 24 70-DID wave) linked to corporate QVI wallets. | `~25 SU` |
| **5** | **20-Character ISO 17442 LEI Codes Inside TWIN / Salus / Trade Finance Proofs** | Regex `[0-9A-Z]{18}[0-9]{2}` on decoded notarization metadata or trade-finance counterparty registries. | `0 SU` (RPC) |

### 10.4 Provenance-Tagged Metrics Summary

| Metric | Verified Value | Provenance Tag |
|---|---|---|
| Verified GLEIF / vLEI / QVI Mainnet Objects & Events Today | **`0`** (`5/5` Hierarchies accounted for; `35/35` event string hits false positives) | `[LIVE SENTIO SQL VERIFIED]` / `[LIVE RPC/GRAPHQL VERIFIED]` |
| Global GLEIF LEI Ecosystem Scale (Off-Chain Context) | `3M+` issued LEIs; Sep 2025 GLEIF × IOTA Foundation MoU | `[WEB/API ENRICHABLE]` |
| Live On-Chain Bridge / QVI Launch Date & Active KERI Witnesses | Not yet deployed on IOTA Mainnet (monitored via 5 automated triggers) | `[PRIVATE / UNOBSERVABLE]` |

### 10.5 Copy-Paste Queries (`Sentio SQL` Automated Watchlist Monitor)
```sql
-- Automated GLEIF / vLEI Production Light-Up Monitor (~20 SU)
SELECT
  timestamp,
  transaction_digest,
  sender,
  JSONExtractString(fields, 'federation_address') AS new_federation_id
FROM iota.events
WHERE package_id = '0x0f75165f01198edbc758df00d61440a46300efb639f3a5c33a7c797a8a66d371'
  AND type LIKE '%::main::FederationCreatedEvent'
  AND JSONExtractString(fields, 'federation_address') NOT IN (
    '0x0fb78da3cc01d7bee67fbb82535d6f3491a913fde3fef6cfaabc6e70eefcf25b',
    '0xebb5dfe571b206d4e88c85577ef034f054b37b088e5e5f5148f1e1447f11ad12',
    '0x28df83407ff33f3e1475964ea373ab602f21b92bd4905163f4f3b54824344ad0',
    '0xb61f55933ac3d4f18ebebd1262dc4bfc428bf0630fb36589b1029f46f057d084',
    '0x6a89d2121d7b00229417ad454a64fba9c155dc18ecde8332cc0edc6513c957bc'
  )
  AND toDate(timestamp) < toDate(now());
```

### 10.6 Interactive Chart Blueprint (Refined Swiss Gallery 2.0)
- **Hero Visual — "vLEI Trust-Chain Readiness Radar" (4-Tier Architecture Strip + 5-Signal Watch Ledger):**
  - Clean horizontal 4-tier hierarchy diagram (`GLEIF Root` → `QVI` → `Legal Entity` → `ECR/OOR Role`) rendered in crisp Swiss dotted hairlines labeled **`Awaiting Mainnet Genesis`**, paired with a **Curved Hand-Drawn Ink Annotation**: *"Exhaustive Dec 29 census: 5/5 IOTA Hierarchies belong to INCUCAI (4) & Seedlot (1) — 0 GLEIF objects live yet."*
  - Below it, the **5-Signal Automated Watchlist Ledger** showing each trigger (`Hierarchies #6+`, `gleif.org/QVI LinkedDomains`, `KERI Move Package`, `QVI RevocationBitmap`, `LEI in TWIN/Salus`) with live status pips (`QUIET` → flips instantly to `LIVE` when mainnet lights up!).
- **Mobile 4-Lens Switcher (`<= 767px`):** Compact 2-lens watchlist toggle: `Readiness Signals` (5-trigger status ledger) | `4-Tier vLEI Stack` (Plain-English KERI + IOTA Hierarchies explainer).

---

## Consolidated Pipeline Upgrade Roadmap & SU Budget (Zero-Waste Architecture)

One of the strongest engineering conclusions of this forensic audit is that **nearly all deep object-level intelligence across these 10 protocols can be fetched at `0 SU` via free public IOTA Mainnet JSON-RPC**, reserving our monthly Sentio `SU` budget strictly for historical time-series aggregations:

| Protocol | Proposed Pipeline Collector Upgrade (`pipeline/fetch_snapshot.py`) | Channel | Estimated Cost / Snapshot Run | Unlockable UI Insight |
|---|---|---|---|---|
| **Orobo** | Walk `TraceabilityStore` `0x206422a1...` (`Table` `0xe13945ce...`) | Free Public RPC | **`0 SU`** (~20 RPC calls) | Live `457+` DPP count, 9 product sectors (`battery_passport`, `construction`, `food`, `fashion`), `2y/5y/10y` lock-duration distribution, multi-step chain depths! |
| **Siemens / ifak** | Read all 4 `AuditTrail` `LinkedTable` dynamic fields | Free Public RPC | **`0 SU`** (~8 RPC calls) | Live verbatim SPS 2026 & Dec 15 Paris/Berlin AAS `ServiceRecord` checkbook entries (`30+` logs). |
| **INCUCAI** | Read Federation `0xb61f5593...` + Institutional DID `0xc5c4c8d3...` + latest C20 object | Free Public RPC | **`0 SU`** (~3 RPC calls) | Live `25`-agency accreditation count, `.gov.ar` linkage, latest C20 `Constancia` proof. |
| **Seedlot** | Read sponsor `0xf67025a4...` balance + `HarvestRegistry` / `BagRegistry` / `USDCTreasury` counts | Free Public RPC | **`0 SU`** (~4 RPC calls) | Instant wakeup detector the moment Seedlot transitions from `147` mapped lots to first live harvest/export! |
| **GreenQubyte** | `iotax_getOwnedObjects` + `iota_getBalance` on `0x5a335b7d...` | Free Public RPC | **`0 SU`** (2 RPC calls) | Live count of permanent `2106`-locked Merkle epochs + funded runway (`67,084` epochs). |
| **Jumbo Block** | Add **`jb-integrity` (`0x4f9f0020...`)** to `entities.yaml` + extend `JB-ANCHOR-V1` daily query with `sum(count)` & `avg_window_min` | Sentio SQL | **`~90 SU`** (incremental `~25 SU`) | Dual-product ZANNI panel (`JB-ANCHOR-V1` `12,421+` IoT uplinks + sensor anomalies AND `jb-integrity` signed website releases!). |
| **TWIN** | Add Era 2 weekday/UTC-hour matrix + 60s consignment-burst clustering (`3,165` shipments) + Dec 24 DID batch tracker | Sentio SQL | **`~180 SU`** | Proves `97.6%` Mon–Fri customs signature & `3.28` docs/consignment bundles on live dashboard. |
| **ObjectID** | Group existing 29-package query into 5 product pillars (`oid_twin`, `oid_core`, `oid_document`, `oid_config`, `GS1`) + RPC sample of latest `oid_document` | Sentio SQL + RPC | **`~70 SU`** | Separates active commercial **`DLT.GREEN`** staking reports from the historical Aug `oid_twin` telemetry burst. |
| **GLEIF vLEI** | Single `FederationCreatedEvent` exclusion query (`NOT IN` 5 known IDs) | Sentio SQL | **`~20 SU`** | First-mover automatic alert the moment Federation `#6` (or any QVI/vLEI hierarchy) lands on mainnet. |
| **Bolt.Earth / ChargeFrog** | Registry correction + lightweight watchlist query | Sentio SQL | **`~20 SU`** | Eliminates ticker-collision misattribution while watching for genuine Bolt.Earth deployment. |

**Total Incremental Budget for Deep Real-World Upgrade Across All 10 Protocols:** **`~380 SU` per full refresh** (with `5` of the `10` deep object decoders running at **`0 SU`** via free JSON-RPC!).

---

## Registry Hygiene Action List (For Future `registry/entities.yaml` Patch — Not Edited Here)

1. **`jumbo-block` — ADD newly discovered `jb-integrity` product:**
   - Package: `0x4f9f0020bd1f0df68fd36ece940ec081705243192d6c53cee3c7659a0109d7e3` (`role: prod_jb_integrity_v1`, module `releases`, published `2026-12-24 14:23:51 UTC`, `20` live TXs).
   - Deployer/Signer wallet #3: `0x1ac73188a683f515470113632d2f46904aebc38731f7243b9a624eb5ad14da14`.
2. **`bolt-earth-realfi` — FIX ChargeFrog misattribution:**
   - Re-assign `0x7110f3de3ddd9621d27def0543c5bce0b16140322fce9e34fcd63170a64d56b9` (and deployer `0x1d4ec616...`) to a cleanly labeled dormant entry `chargefrog-ev-prototype` (`status: dormant_prototype`, `0` post-publish TXs).
   - Keep `bolt-earth-realfi` strictly as `status: watchlist_no_mainnet_contract` until a genuine Bolt.Earth contract deploys.
3. **`orobo` — ADD key object for `0 SU` passport census:**
   - Register Prod v2 `TraceabilityStore` `0x206422a1ba3fa635cf42cd35f3b7d84b3f2266b70daa54e1ca4927b367b10ffc` (and Table `0xe13945cee257f50db12da3ffb6970df8edcfaa0a16daf50b8b83666d8270bcde`) plus verified LinkedDomains DIDs `0xd91b99a4...` (`moovwave.com`) & `0x0da04a7d...` (`ndara.io`).
4. **`siemens-sirius-dpp` — ADD all 3 sibling `AuditTrail` objects:**
   - Register Trail #1 (`0xd088ab65...`), Trail #2 (`0xd56a6165...`), and Trail #3 (`0xf0b2f371...`, active Dec 15 Paris/Berlin & `NST Trutnov`) alongside Trail #4 (`0xe412bea6...`).
5. **`seedlot` — Update lot count from `146` → `147` (`146` North Sumatra + `1` genesis test) & register `Collective` `0x607de523...`** alongside downstream `HarvestRegistry` / `BagRegistry` / `USDCTreasury` wakeup object IDs.
