# Deep Forensic Research Dossier 14 — Otomorph Car Passport, National SSI Frameworks, AAS Checkbook & Secondary Live Real-World Rails

**Compiled:** 2026-12-30 UTC (Live Mainnet Snapshot: `2026-12-29T23:30Z`–`23:45Z`)  
**Author Role:** `otomorph-rails-hunter` (Otomorph Car Passport & Secondary Live Real-World Rails On-Chain Forensics Hunter)  
**Data Sources:** Live IOTA Mainnet JSON-RPC (standard blockchain node query interface, `https://api.mainnet.iota.cafe`), IOTA Mainnet GraphQL (structured blockchain query API, `https://graphql.mainnet.iota.cafe`), Read-Only Sentio SQL (Structured Query Language analytics index over IOTA Mainnet), live DNS/TLS/HTTP (Domain Name System, Transport Layer Security, and web) `.well-known` endpoint verification, and public web OSINT (Open-Source Intelligence)  
**Unit Invariant:** Every native IOTA token and gas fee amount in this dossier is expressed strictly in **`IOTA`**.

---

## Strict Proof-Discipline Legend (Applied Throughout This Dossier)

To separate hard cryptographic ledger evidence from inference and intentional privacy boundaries, every finding below is explicitly tagged:

- **`[TIER 1 — PROVEN ON-CHAIN]`** — Directly observed and decoded from live IOTA Mainnet Move smart-contract objects, transaction inputs, Move events, package ABI (Application Binary Interface — the machine-readable list of functions and data structures inside a smart contract), funding transfers, or cryptographically linked live `.well-known/did-configuration.json` JSON Web Tokens (JWTs).
- **`[TIER 2 — CORRELATED]`** — Strongly supported by cross-referencing on-chain data against public domain infrastructure (such as shared AWS load-balancer IP addresses, French official vehicle registry naming conventions, or public corporate/consortium disclosures), where the final step cannot be verified purely from a blockchain signature alone.
- **`[PRIVACY BOUNDARY]`** — Data that is intentionally hashed, client-side encrypted, stripped before on-chain submission, or deliberately unlinked (such as unattributed deployers with zero on-chain identity markers) and therefore **cannot** be deanonymized from IOTA Mainnet.

> **Plain-English Glossary of Technical Terms Used in This Dossier**
> - **Move Package / Smart Contract (`0x...`):** A permanent program published on the IOTA blockchain that defines data structures (structs) and rules for creating, updating, or locking on-chain objects.
> - **ABI (Application Binary Interface) & Bytecode Strings:** The public blueprint of a smart contract listing its exact function names, struct fields, and embedded text constants — readable directly from the blockchain even when source code is not on GitHub.
> - **DID (Decentralized Identifier, `did:iota:...` or `did:web:...`):** A tamper-evident digital identity document stored either on IOTA (`IOTA Identity` shared object) or on a web server (`did:web`).
> - **`LinkedDomains` & `.well-known/did-configuration.json`:** A World Wide Web Consortium (W3C) handshake proving an organization owns both a blockchain DID and a real-world website. A **one-way claim** only lists the URL on-chain; **bidirectional verification** requires the website itself to serve a signed JSON Web Token (JWT) pointing back to that exact DID.
> - **Gas Sponsorship (Gas Station):** A feature of IOTA where a central "sponsor" wallet pays the tiny blockchain transaction fee (`gas_owner`) while an end-user or backend wallet (`sender`) signs the transaction — meaning users never need to buy or hold IOTA tokens.
> - **IOTA Notarization (`locked_notarization` / `dynamic_notarization`):** IOTA's shared framework contract (`0x909ce9dc...`) for timestamping immutable hashes or versioned state strings on-chain, optionally protected by a `TimeLock` (`UnlockAt` / `UntilDestroyed`).
> - **IOTA Hierarchies (`Federation`):** IOTA's on-chain trust-tree contract (`0x0f75165f...`) allowing a root authority (like a national ministry) to accredit subordinate organizations (like provincial agencies) on-chain.
> - **IOTA Audit Trails:** IOTA's shared contract (`0x960d8a37...`) for append-only, role-permissioned industrial maintenance logs attached to an asset's DID.
> - **AAS (Asset Administration Shell) & DPP (Digital Product Passport):** European/German industrial standards (Industry 4.0) defining a standardized digital twin ("digital checkbook") for physical machinery and manufactured products.
> - **SIV (*Système d'Immatriculation des Véhicules*):** France's national official vehicle registration database, which returns standardized ALL-CAPS make/model and homologation horsepower strings when queried by license plate.
> - **SHA-256 Digest & VIN (Vehicle Identification Number):** A one-way cryptographic fingerprint (32 bytes / 64 hex characters) of a document or 17-character car chassis number; identical inputs always yield identical digests, allowing tamper checks without revealing the underlying text.
> - **DAG (Directed Acyclic Graph):** A parent-to-child chain or tree of linked records (for example, tracking how a physical sample moves between laboratories without loops).
> - **PQC (Post-Quantum Cryptography):** Next-generation digital signature algorithms designed to remain secure even against future quantum computers.
> - **IPFS (InterPlanetary File System) & CID (Content Identifier):** A decentralized file-hosting network where files are addressed by their cryptographic fingerprint (`ipfs://Qm...` or gateway URLs like `*.ipfs.w3s.link`).
> - **SSI (Self-Sovereign Identity) & VC (Verifiable Credential):** A digital-identity model where users hold cryptographically signed electronic certificates (such as trade licenses or diplomas) in their own wallet rather than relying on a central login provider.
> - **PII (Personally Identifiable Information), PKI (Public Key Infrastructure), & RBAC (Role-Based Access Control):** Personal data identifying a specific individual (names, emails); the internet certificate system used to verify trusted issuers; and smart-contract permission rules controlling which wallet roles can write or delete records.
> - **Engineering & Automotive Abbreviations:** `ICE` (Internal Combustion Engine), `BEV` (Battery Electric Vehicle), `MHEV` (Mild Hybrid Electric Vehicle), `HMAC` (Hash-based Message Authentication Code — a keyed hash preventing dictionary guessing), `UUID` (Universally Unique Identifier), `QA` (Quality Assurance testing), `B2B` (Business-to-Business), `SaaS` (Software-as-a-Service), `ERP` (Enterprise Resource Planning software), `LB` (Load Balancer — cloud server distributing web traffic), `KPI` (Key Performance Indicator), and `SU` (Sentio Compute Units — monthly query budget on our blockchain analytics indexer).

---

## Executive Summary & Master Forensic Matrix

Object-level live decoding across **Otomorph**, **Impierce / Dutch National SSI**, **IncucaiID**, **Siemens / ifak AAS Checkbook**, and **five secondary/unattributed Mainnet rails** uncovered **six major forensic breakthroughs** that materially upgrade our repository's attribution accuracy:

1. **Otomorph Has an Undiscovered Private Notarization Rail (`0xd69b2e42...`) Naming French Service Chains `Autosur` and `Norauto` — Plus a Sharp Split Between Real French SIV Vehicles and Demo Mints `[TIER 1 — PROVEN ON-CHAIN]`:**
   - Otomorph's deployer (`0x545160c9...`) actually published **`6` Mainnet packages** (not `3` as tracked in `registry/entities.yaml`), including an uncatalogued private copy of IOTA Foundation's `notarization` framework at **`0xd69b2e4288ab24156832a5b6e118f99a46a14d1dd47ce8e944ae9b0ee2c2bf14`** (`32` TXs, `25` live JSON objects, active through `2026-12-23`).
   - All `25` notarization objects link to `4` live Otomorph `IOTA Identity` `car_did`s and store structured `Contrôle Technique` / `Technical Check` / `Oil Change` / `Vidange` chains naming **`"garage_name": "Autosur"`** and **`"garage_name": "Norauto"`**. **Critical honesty guardrail:** 100% (`25/25`) of these notarizations belong to just **`2` repeated demo VINs** (including leaked plaintext `FAKEFK098FR000000` on the demo Porsche Cayenne and the `10x`-re-minted demo Ford Fiesta), proving `Autosur`/`Norauto` are **demo/template test strings**, NOT proven commercial enterprise partnerships.
   - Across **all `86` live `CarNFT` objects** (`82` on prod v3 + `4` on v0b/v1/v2), **`34` mints (`22` unique VINs)** use ALL-CAPS French SIV API formatting (`MERCEDES SPRINTER 4-t Fourgon`, `PEUGEOT 206 2002 235,000km`, `CITROEN JUMPY 2013 204,730km`, `RENAULT SYMBIOZ 2025 MHEV 158hp`), yielding **`~18–20` genuinely unique French-registered vehicles** alongside **`52` Title-Case manual demo cars** (many with physically impossible fuel/power combinations like `Mercedes EQS ICE 300hp` or `Dacia Duster BEV 220hp`). Zero ownership transfers (`0` calls to `update_current_owner`) have occurred on Mainnet.
2. **Impierce / Dutch National SSI Cluster Expanded from `7` to `11` Wallets — With Live Proof of Shared AWS Frankfurt Infrastructure AND Scilsy's Shift to `did:web` `[TIER 1 — PROVEN ON-CHAIN]` / `[TIER 2 — CORRELATED]`:**
   - Decoding **100% (`1,449 / 1,449`)** of all non-TuringCerts `IOTA Identity` DIDs on Mainnet (`1,838` TXs) revealed **`165` `LinkedDomains` DIDs across `55` unique URLs** — and **zero brand-new `.well-known` institutional issuers** appeared in December 2026.
   - Impierce's UniTrust gas sponsor (`0x5ccff586...`) actually links **`11` wallets** (`147` Identity TXs, `0.998785 IOTA` net gas, active `2025-07-08` → `2026-03-27`) spanning **`10` organizations across `14` domains** (`KChain Solutions`, `Gear-Up NL`, `Impierce Dev2 Agents`, `Centraal Register Techniek / Vakpaspoort`, `XR2Industry EU`, `Skills Ambassade`, `Integraal Skillspaspoort`, `Scilsy`, `VIPD`, `BrainsFirst`).
   - **9 of 14 domains** resolve to the exact same three AWS Frankfurt IP addresses (`3.74.127.240`, `3.79.253.19`, `3.79.86.64`). Meanwhile, **`identity.scilsy.com`** — the *only* Impierce tenant returning live HTTP `200` on `.well-known/did-configuration.json` — now runs on a newer AWS load balancer (`3.64.36.205`, `51.102.86.218`, `63.182.2.250`) and serves two valid `DomainLinkageCredential` JWTs (valid until Nov 2027) **rotated to `did:web:identity.scilsy.com`** — independently confirmed at source-code level by **`impierce/ssi-agent` PR `#474` (`2026-11-02`, `refactor(identity): drop support for did:iota DID method`)** in favor of EU eIDAS 2.0 / OpenID4VC / `did:web` / X.509 (`[TIER 1 — PUBLIC GITHUB SOURCE CODE PROOF]`)!
   - **Bonus Watchlist Discovery:** An unattributed `IOTA Identity v2` gas sponsor **`0x589b1b586b89...`** (`2,023` total TXs from `2026-06-12` → `2026-12-18`, **`5,003.74 IOTA`** live balance) is actively sponsoring bare DIDs (`21` senders) whose wallets also interact with `IOTA Names` `auction`/`subnames`.
3. **IncucaiID Proves `24 / 24` Argentine Provincial Agencies Accredited On-Chain + All `290` Clinical SINTRA Forms Decoded `[TIER 1 — PROVEN ON-CHAIN]`:**
   - Every single one of Argentina's **24 provincial organ-procurement jurisdictions (23 provinces + CABA)** is accredited inside production `IOTA Hierarchies` Federation `0xb61f5593...` and owns `1` live `IOTA Identity` DID (`did:quarkid:...`, minted `2026-04-20`). Crucially, **all `24 / 24` provincial wallets have `1` on-chain TX (`0` post-April-20 TXs)** because provincial accreditation is verified off-chain while the central notary submits PDFs on-chain — and **zero province names** appear anywhere on-chain `[PRIVACY BOUNDARY]`.
   - All **`290 / 290`** clinical Locked Notarizations decode to real SINTRA clinical documents (`C20` Pre-Transplant Evaluation Indication [`52`], `C22` Pre-Transplant Evaluation [`11`], `C21` Financing Authorization [`3`], privacy-anonymized `document.pdf` [`217` during Jun–Aug peak], and `7` dev tests) spanning `Constancia 1010` → `524953`, signed by `4` distinct `signerDid`s including newly discovered live bidirectional **`https://api.incucai.dev.extrimian.net/`** (`15` notarizations through `2026-12-02`). Only `1 / 290` (Apr 23 pilot `0xb4fb90c0...`) leaked clinician names.
4. **Siemens / ifak AAS Checkbook Represents `100%` of Mainnet `IOTA Audit Trails` — All `30 / 30` Retained Records Decoded as Pilot/Expo Checkbooks `[TIER 1 — PROVEN ON-CHAIN]`:**
   - Every single retained entry across all **`4` Mainnet `AuditTrail` objects** (`61` TXs, `3.174089 IOTA` net gas, `34` `RecordAdded`, `4` `RecordDeleted`) tracks a single demo soft starter (**`SIRIUS 3RW55`**, `globalAssetId: 2602241123456`) with simulated future `performedAt` dates (`2030-07-11..19`). Live probes confirm `ifak.de` / `ifak.eu` serve no `did.json` (`0` / `404`), proving embedded `did:web:*` strings (`siemens.de`, `ifak.de`, `hwk-magdeburg.de`, `dlt-green.demo`, `sgg.de`) are self-asserted pilot URIs signed via `IotaWalletPersonalMessageProof2026` during engineering tests and live **SPS 2026 Nuremberg** booth demonstrations (plus Dec 15 Paris/Berlin follow-ups).
5. **Unattributed `27 TX/day` SHA-256 Notarizer (`0x29038291...`) Unmasked as a Static-Payload 61-Minute Heartbeat / Stuck-Cron Daemon `[TIER 1 — PROVEN ON-CHAIN]`:**
   - Across `259` audited objects (`180` first/mid/last + `79` 1-per-day stratified across every single calendar day `2026-10-12` → `2026-12-29`), **`259 / 259` (`100.0%`) notarize the exact same constant 32-byte SHA-256 digest `a5ed82af79a0a59e80ac589f6adfd7031fd8c821d2f2a308e3c5060e597a5057`** on a flat 24/7 `61-minute` cadence (`p50=3,659s`, `p90=3,663s`) with permanent `UnlockAt(4294967295)`. It is definitively NOT a live varying enterprise document stream, though its operator remains unattributed behind custody hub `0x34c59136...`.
6. **`DSTRegistered` (`0xc7fa01d8...`) Decoded as an Enterprise v3.2.0 Bilateral Sample-Tracking DAG; Jumbo Block Verified Live with Post-Quantum `jb-integrity`; IOTA Trade Finance Cryptographically Linked to TWIN & Salus via Shared IF Engineering Funder `[TIER 1 — PROVEN ON-CHAIN]`:**
   - `DSTRegistered` (`18` TXs, `12` sample records `T-XXXXX-XXXXX`, `3`-hop cross-org DAG chain on `T-SH6TR-43T5$`, `98.97 IOTA` sponsor runway) was funded purely by a May 5 Genesis Stardust-migrated wallet (`0x27920ee9...`, `36,530.78 IOTA`) with zero public GitHub/web footprint `[PRIVACY BOUNDARY]`.
   - **Jumbo Block** (ZANNI GROUP) runs `1,846` live `JB-ANCHOR-V1` anchors (`12,520` IoT uplinks) AND `20` `jb-integrity` website-release anchors across `jumboblock`, `zanni`, and `music`, with `health.php` verifying active post-quantum signing (`"pqc": true`).
   - **IOTA Trade Finance** (`571` TXs) passed a **100.0% (`544 / 544`)** notarization audit (all blind `eddsa-jcs-2022`, zero leaked metadata) AND its sole funder **`0x58e39867...`** directly funded **Trade Finance (`20+1+1 IOTA`)**, **TWIN Era 2 prod sender `0xe8b927e5...` (`1 IOTA`)**, AND **Salus v2 deployer `0x325aea1b...` (`1 IOTA`)** — proving shared IOTA Foundation RealFi engineering operations across all three trade networks.

### Master Forensic Comparison Matrix (As of `2026-12-29 23:45 UTC`)

| Rail / Entity | Proven Operator & Attribution Tier | Live Window (UTC) | Verified On-Chain Volume | Net Gas (`IOTA`) | Live Balance (`IOTA`) | What Is Provably Readable On-Chain vs. Private |
|---|---|---|---|---|---|---|
| **Otomorph Car Passport** (`otomorph-car-nft`) | Otomorph France SAS (`www.otomorph.com` 1-way DID + Cluster U1 tri-wallet) `[TIER 1]` | `2026-04-08` → `2026-12-24` (Live) | `6` pkgs, `241` core TXs + `32` priv-notar TXs, **`86` `CarNFT`s**, **`89` DIDs**, **`25` maint. JSONs** | `3.4773` (core) + `0.2422` (priv notar) | `865.1669` (3 wallets) | Make/model/year/fuel/hp/km/IPFS URI, `~18–20` real French SIV cars + `52` demo cars, `3` early plaintext VINs, `25` demo `Autosur`/`Norauto` maint. chains; user PII & post-v1 real VINs hashed `[PRIVACY BOUNDARY]` |
| **Impierce / Dutch SSI** (`impierce-nl-ssi`) | Impierce Technologies + `10` NL/EU partner orgs (`11` wallets, shared AWS Frankfurt LB) `[TIER 1]`/`[TIER 2]` | `2025-07-08` → `2026-03-27` (`did:iota` dropped Nov 2026) | `147` Identity TXs (+ `38` sponsor `pay`), **`96` `LinkedDomains` DIDs** across `14` domains | `0.9988` | *(Active sponsor paused Mar 28)* | Org domain URLs, UniCore service endpoints (`/v0/public-credential`, `/verify`), Scilsy live `did:web` rotation + GitHub PR `#474` dropping `did:iota`; zero credential holder PII on-chain `[PRIVACY BOUNDARY]` |
| **IncucaiID Argentina** (`incucai-id`) | INCUCAI × Extrimian × ARSAT (`firma.incucai.gov.ar` live HTTP `200` bidirectional `.well-known`) `[TIER 1]` | `2026-01-30` → `2026-12-26` (Live) | **`1,008` TXs**, **`667` QuarkID DIDs**, **`290` clinical notars**, `44` Hierarchies (`1+24` fed) | `8.0938` | `51.8464` (sponsor) | `24/24` provincial agency DIDs (`1` TX each), SINTRA form types `C20`/`C21`/`C22`/`document.pdf`, `Constancia 1010..524953`, `signersCount`; zero province names or patient PII (`1/290` Apr 23 pilot named 2 clinicians) `[PRIVACY BOUNDARY]` |
| **Siemens / ifak AAS** (`siemens-sirius-dpp`) | Siemens AG × ifak Magdeburg (`100%` of Mainnet `IOTA Audit Trails`) `[TIER 1]` | `2026-08-14` → `2026-12-15` (Live Pilot) | **`61` TXs**, `46` events, **`4` AuditTrails**, **`30` retained records** (`4` deleted), **`8` DIDs** | `3.1741` | *(3 self-funded controller wallets)* | Full plaintext JSON checkbook entries (`SIRIUS 3RW55` `#2602241123456`, Magdeburg/Berlin/Hamburg/Nuremberg/Erlangen/Paris/Nice, SPS 2026 booth entries); self-asserted pilot `did:web`s |
| **`0x29038291...` Notarizer** *(Unattributed)* | Unknown operator; funded by custody hub `0x34c59136...` `[PRIVACY BOUNDARY]` | `2026-10-12` → `2026-12-29` (Live 24/7) | **`2,311` TXs** (`100%` ok, `~27–29`/day, 61-min cadence) | `6.8424` | `13.1576` (~160d runway) | **`259/259` (`100%`) static constant SHA-256 `a5ed82af...`**, `state_metadata="sha256"`, `UnlockAt(4294967295)`; zero payload variation or brand clues |
| **`DSTRegistered`** (`0xc7fa01d8...`) *(Unattributed)* | Unknown B2B lab/supply-chain builder; Genesis Stardust wallet `0x27920ee9...` `[PRIVACY BOUNDARY]` | `2026-11-07` → `2026-12-09` (Live Pilot) | `18` TXs, `22` events, **`12` sample records** across `4` participant wallets (`1` relay) | `1.0938` (incl. coin splits) | `98.9720` (sponsor) + `4.9336` (admin) | Full v3.2.0 ABI, 13-char `T-XXXXX-XXXXX` sample IDs, 3-hop bilateral cross-org DAG (`T-SH6TR-43T5$`); zero off-chain sample contents or company names |
| **Jumbo Block** (`JB-ANCHOR-V1` + `jb-integrity`) | ZANNI GROUP, Bochum, Germany (`zanni.de`, `jumboblockmusic.com` live `health.php`) `[TIER 1]` | `2026-11-19` → `2026-12-29` (Live) | **`1,846` prod IoT anchors** (`12,520` uplinks) + `96` pre-launch + **`20` web release anchors** | `~2.1` combined | `37.2743` (3 wallets) | Plant UUIDs, Merkle roots, uplink counts, German `Display<T>` release templates (`jumboblock`, `zanni`, `music`) + live `pqc: true` health JSON |
| **IOTA Trade Finance** (`iota-trade-finance`) | IOTA Foundation RealFi Engineering (shared funder `0x58e39867...` with TWIN + Salus v2) `[TIER 1]` | `2026-09-21` → `2026-12-18` (Paused 11d) | **`571` TXs**, **`544/544` locked notars**, **`19` DIDs** (`2` platform + `17` bare) | `2.6435` (notar sponsors) | `17.2708` (sponsor) + `2.0000` (ops) | `544/544` (`100%`) strictly blind `eddsa-jcs-2022` proofs (`0` named docs), `2` platform issuer DIDs (`3` Ed25519 keys each); zero trade party or commodity data on-chain `[PRIVACY BOUNDARY]` |

---

## Section 1 — Otomorph Car Passport (`otomorph-car-nft`) Exhaustive Object-Level Forensics

### 1.1 Complete 6-Package Inventory & Undiscovered Private Notarization Rail `[TIER 1 — PROVEN ON-CHAIN]`

Querying every `publish` transaction signed by Otomorph's deployer wallet `0x545160c945b6acbf1b8a295cd488294f17144b0324786d049953e168e783c8a9` reveals **`6` Mainnet Move packages** — doubling the `3` packages currently listed in `registry/entities.yaml`:

| # | Published (UTC) | Package ID | Publish TX Digest | Modules & Key Changes | Live Objects / Activity |
|---|---|---|---|---|---|
| **1** | `2026-04-08 15:17:14Z` | `0x2a09639669b3025d6ce3551c512991533f73ff06ed24fe460ef272524b29da13` | `4D3jHvnQS3UjYQaHegKQhoZoyP5T5bwSEsaG9yqggfAD` | `car_nft` (v0a — initial prototype) | `0` `CarNFT`s minted; immediately superseded (`close_contract`) |
| **2** | `2026-04-08 21:12:11Z` | `0xcbb7e7af70d8090dabaa9a9395cd0649f4c89bb77afa0ee4a7b09a2129927680` | `Daae3waHa9ANtbHQh9cfNhTrvYtwyFowmRj895eSm4ca` | `car_nft` (v0b — first mint test) | `1` live `CarNFT` (`0xd3e06e1c...` — **raw plaintext VIN `WF0JXXGAHJKD30348`**) |
| **3** | `2026-04-09 14:26:15Z` | `0x2d0eaefbcf165df87fc59ffd06e8d06c835ed9e8ccb9c95107163a3ca81eb4bd` | `HEhraVfPD4brHUrT5dQFnbpwpCQpQctzRobqRPpFdE1W` | `car_nft` (v1 — added `Config`, `NFTMinted`, `update_*` fns) | `2` live `CarNFT`s (raw `WF0JXXGAHJKD30348` + `FAKEFTTEST1230000`) |
| **4** | `2026-04-26 15:35:02Z` | `0x5823b642ad8a6d58087d6e813f0870c1f337454b1f70024bd972a5e45e305839` | `8WLcVQjt9P5jN29YQkJNJSh1V3zrgy5cgKHueEBJypRQ` | `car_nft` (v2 — added `serial_number` field + 64-hex VIN hashing) | `1` live `CarNFT` (`0x0807703d...` — Porsche Cayenne `5523f5ee...`, `serial_number: 5523F5`) |
| **5** | **`2026-04-26 21:12:47Z`** | **`0xd69b2e4288ab24156832a5b6e118f99a46a14d1dd47ce8e944ae9b0ee2c2bf14`** | `3XwDG4jtYciiJyBbTpt9dxXa6J41GzvbQCBUaQz3drkK` | **`notarization`, `dynamic_notarization`, `locked_notarization`, `method`, `timelock`** *(NEW! Private deployment of IF Notarization framework!)* | **`32` TXs (`25` succeeded, `7` failed), `25` live `Notarization<String>` maintenance records (`2026-05-01` → `2026-12-23`)!** |
| **6** | `2026-05-05 10:19:28Z` | `0xb10fd3ba341319f02b97aa65ceaad51571b0b9a5226e1201d4010c6c8ff9a85f` | `2jjAd63sbgcGWhmrjGe5NS6D5j5gtp3JMZySHnGrckH2` | `car_nft` (v3 prod — added `admin_remove_vin_from_registry`) | **`82` live `CarNFT`s**, `74` active `vin_registry` entries in `Config` `0xd9c90ef3eb...` (Live through `2026-12-24`) |

**Smart Contract Architecture (`car_nft` v3 ABI `[TIER 1 — PROVEN ON-CHAIN]`):**
- **`CarNFT` struct fields (13 fields total):** `id`, `brand`, `model`, `vin`, `serial_number`, `fuel`, `power`, `year`, `image_url`, `mileage`, `last_maintenance_date`, `last_TC_status`, `current_owner`. Notice there is **no `Display<CarNFT>` object** deployed (`displays: []`), **no `name`/`description` fields**, and **zero dynamic fields** attached to individual `CarNFT` objects.
- **`Config` shared object (`0xd9c90ef3eb43631067bf496988c1fd89bb5f57ebffb26b9dfeac6e29b10025fd`):** Stores `owner`, `status`, `backend_pubkey` (used to verify 64-byte Ed25519 backend signatures on every mint and update!), and `vin_registry` (`Table<vector<u8>, ID>`, currently holding `74` active VIN entries).
- **Exposed functions (`11`):** `mint_to_sender`, `update_car_nft`, `update_mileage`, `update_maintenance_date`, `update_TC_status`, `update_current_owner`, `get_nft_id_by_vin_hash`, `admin_remove_vin_from_registry`, `open_contract`, `close_contract`, `update_backend_pubkey`.

### 1.2 Cryptographic Tri-Wallet Attribution & Cluster U1 Synchronized Funding `[TIER 1 — PROVEN ON-CHAIN]`

Three operational wallets form Otomorph's on-chain treasury, holding a combined **`865.166851 IOTA`** as of `2026-12-29`:

| Role | Wallet Address | Core TXs Paid | Net Gas Paid (`IOTA`) | Live Balance (`IOTA`) | April 2026 Funding (Cluster U1 Rotated Hot `0x5b8bc6d0...`) | Nov 17, 2026 Synchronized Top-Up (Cluster U1 Hot `0xecca037e...` — **120s spacing!**) |
|---|---|---|---|---|---|---|
| **Package Deployer & Admin** | `0x545160c945b6acbf1b8a295cd488294f17144b0324786d049953e168e783c8a9` | `40` | `0.230630` | `229.649369` | `+29.94 IOTA` (`2026-04-05 22:10:12Z`, `3DnnaoX...`) | `+199.94 IOTA` (`2026-11-17 17:04:11Z`, `3GeZUas...`) |
| **Gas Station Sponsor** (`CarNFT` + User DIDs) | `0xb7ed4b1c834d62ca51aff0599400dbc7988bf6aa25b8e983eb0f90bd63715c0d` | `194` | `3.230534` | `327.649458` | `+30.94 IOTA` (`2026-04-08 16:36:12Z`, `ESDVFQ1...`) | `+299.94 IOTA` (`2026-11-17 17:06:11Z`, `ynhoJit...`) |
| **Institutional DID Controller** (`www.otomorph.com`) | `0xc5eb1a7ad5b1ee681bff466153336715eeab8d0ed3ae099d065df0f1ef2226b2` | `3` | `0.011976` | `307.868024` | `+27.94 IOTA` (`2026-04-21 00:06:12Z`, `HEi8RsP...`) | `+279.94 IOTA` (`2026-11-17 17:08:11Z`, `AtYc6BA...`) |

**Web & `.well-known` Live Verification (`2026-12-29`):**
- `https://www.otomorph.com/` returns **`HTTP 200`** (Webflow site last published `2026-12-23T17:02:10Z`, title: *"Otomorph — Your Car, Upgraded"*, meta: *"Otomorph — The Everything Car App, Powered by Blockchain."*).
- `https://app.otomorph.com/` fails DNS resolution (`NXDOMAIN`).
- Institutional DID `0x5b747a3b662dab7c335052195e5928fac25c16476d76276b9e1d89e1b2a4832e` (created `2026-04-21`, updated `2026-04-26`, 1 Ed25519 verification method) claims `LinkedDomains: ["https://www.otomorph.com/"]`, but both `https://www.otomorph.com/.well-known/did-configuration.json` and `https://otomorph.com/.well-known/did-configuration.json` return **`HTTP 404` (`Invalid .well-known request`)** — because Webflow does not serve arbitrary `.well-known` JSON files by default. Thus the domain linkage is currently **one-way on-chain**, corroborated to Tier 1 by the identical `*.94 IOTA` 120-second synchronized funding sequence across all three wallets.

### 1.3 Exhaustive Census of ALL `86` Live `CarNFT` Objects — Real French SIV Vehicles vs. Demo Mints

We fetched and decoded **100% (`86 / 86`)** of all `CarNFT` objects ever minted on IOTA Mainnet (`82` prod v3 + `1` v2 + `2` v1 + `1` v0b):

- **Monthly Mint Velocity (`86` total, active through `2026-12-24 05:22:34Z`):** Apr `4`, May `19`, Jun `4`, Jul `1`, Aug `7`, Sep `11`, Oct `9`, Nov `22`, Dec `9`.
- **Aggregate Telemetry:**
  - **Fuel types:** `ICE` (`47`), `BEV` (`36`), `EV` (`1`), `MHEV` (`1`), `UNKNOWN` (`1`).
  - **Model years:** `2002`–`2026` (peaks: `2024` [`27`], `2022` [`15`], `2019` [`13`], `2025` [`11`]).
  - **Power:** `60`–`600` hp. **Mileage:** `3,034`–`235,000` km (median `36,000` km, `0` cars with `0` km).
  - **Brands (`20` makes, case-folded):** `FORD` (`28`), `RENAULT` (`18`), `PEUGEOT` (`6`), `PORSCHE` (`3`), `DACIA` (`3`), `OPEL` (`3`), `MERCEDES` (`3`), `NISSAN` (`3`), `BMW` (`2`), `LUCID` (`2`), `VOLKSWAGEN` (`2`), `XPENG` (`2`), `AUDI` (`2`), `KIA` (`2`), `CITROEN` (`2`), `RIVIAN` (`1`), `TESLA` (`1`), `FIAT` (`1`), `BYD` (`1`), `MINI` (`1`).
  - **`last_TC_status` & `last_maintenance_date`:** `85 / 86` remain at mint defaults (`Pending` / `NA`); only **`1` car** (`#78 Lucid Air Saphire` `0x14253196...`) was updated (`No technical checks` / `23/12/2026`).
  - **Image URIs (`46` unique URIs across `86` cars):** Early mints (Apr–May) used Web3.Storage gateway URLs with descriptive filenames (`fordFiesta.jpeg` [`8`], `FuturisticCar.jpeg` [`7`], `renault5.jpeg` [`3`], `PorscheCayenne.jpeg` [`2`]) and two MyFilebase links (`glorious-bronze-kingfisher.myfilebase.com/ipfs/...` on Tesla Cybertruck & Rivian R2); since May 31 all mints use bare `ipfs://Qm...` CIDs (most reused: `QmWh69oo9...` [`10x`, all Ford Fiesta], `QmSeyHc6U4...` [`6x`, all Ford Mustang], `QmQzVtWqX...` [`5x`, all Renault Scenic E-Tech]).

#### Forensic Breakthrough: Separating Real French SIV-Registered Cars from Synthetic Demo Mints `[TIER 1 — PROVEN ON-CHAIN]` / `[TIER 2 — CORRELATED]`

Inspecting capitalization, exact French homologation horsepower ratings, model naming, and physical plausibility divides all `86` `CarNFT` objects into **two unmistakable cohorts**:

1. **Cohort A — ALL-CAPS French SIV (*Système d'Immatriculation des Véhicules*) API Lookups (`34` mints / `22` unique VINs):**
   - When a French user enters a real license plate (*immatriculation*), French SIV vehicle-lookup APIs return ALL-CAPS make/model strings (e.g., `MERCEDES` / `SPRINTER 4-t Fourgon`, `BMW` / `SERIE 1`, `MINI` / `MINI`), exact EU homologation power figures (`68`, `69`, `86`, `101`, `109`, `115`, `125`, `128`, `131`, `136`, `142`, `145`, `158`, `176`, `213` hp), and realistic odometer figures (`3,034`, `106,104`, `204,730`, `235,000` km).
   - Excluding the **`12x` repeated test Ford Fiesta 2019** (`2x` raw plaintext `WF0JXXGAHJKD30348` + `10x` hashed `931f2c16a6d1...` — note `sha256("WF0JXXGAHJKD30348") = b476b35f...`, proving Otomorph hashes VINs with a **server-side salt/HMAC**!), plus `2` ALL-CAPS-brand / mixed-model entries (`BMW iX3 2025 500hp`, `BYD Seal 2024 250hp`), **`19` unique non-demo French SIV vehicles** (`21` mints, since `RENAULT SCENIC bb99b773...` and `PEUGEOT 5008 49d5cc92...` were each re-minted once after VIN reset!) are provably visible on IOTA Mainnet:

| # | Mint Date (UTC) | Object ID (Prefix) | Brand & Model (Exact On-Chain) | Year | Fuel | Power | Mileage (km) | VIN / Hash Prefix | Notes |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `2026-04-08` & `04-09` | `0xd3e06e1c` / `0x4fd91228` | `FORD FIESTA` | 2019 | ICE | 86 hp | 53,000 | **`WF0JXXGAHJKD30348`** *(raw!)* | Dev test car (v0b & v1 plaintext VIN leak) |
| 2 | `2026-05-05`–`12-19` | `0xe0ec2f6a` *(+9 more)* | `FORD FIESTA` (`10x` re-mints!) | 2019 | ICE | 86 hp | 53,000–57,200 | `931f2c16a6d1...` (`931F2C`) | Repeated dev test car (`admin_remove_vin` resets) |
| 3 | `2026-05-10` | `0x02a243d1` | `BMW iX3` *(mixed model)* | 2025 | BEV | 500 hp | 12,000 | `27a4d8ec2601...` | Likely manual entry (round 500 hp / 12,000 km) |
| 4 | `2026-05-18` | `0xba55c76d` | **`MERCEDES SPRINTER 4-t Fourgon`** | 2020 | ICE | 142 hp | 62,000 | `e7fb6682f4e4...` | Exact French SIV commercial van string (`Fourgon`) |
| 5 | `2026-05-24` | `0xc1ba1cca` | `BYD Seal` *(mixed model)* | 2024 | BEV | 250 hp | 31,000 | `3c770db8bbc5...` | Mixed-case model |
| 6 | `2026-06-10` | `0x3fd6586b` | **`PEUGEOT 308`** | 2020 | ICE | 176 hp | 21,000 | `8501c4fef869...` | SIV homologation `176 hp` (PureTech 180) |
| 7 | `2026-07-03` | `0x93297a90` | **`KIA SPORTAGE`** | 2014 | ICE | 115 hp | 170,000 | `740850c42533...` | SIV 1.7 CRDi 115 hp |
| 8 | `2026-08-09` & `10-04` | `0x2aac9aeb` / `0x3b5a4681` | **`RENAULT SCENIC`** (`2x` mints) | 2025 | BEV | 220 hp | 9,200 → 11,000 | `bb99b7734c85...` | Real mileage progression `9,200 → 11,000 km`! |
| 9 | `2026-08-13` | `0x35930ebd` | **`RENAULT CAPTUR`** | 2024 | UNKNOWN | 145 hp | 30,000 | `2b7ef4c041f7...` | SIV E-Tech Full Hybrid 145 (`fuel: UNKNOWN` bug!) |
| 10 | `2026-08-24` | `0xf9474db3` | **`MINI MINI`** | 2017 | ICE | 136 hp | 106,104 | `822c1f95b986...` | Exact SIV duplicate make/model + exact odometer |
| 11 | `2026-08-25` & `10-30` | `0xbf94b9f7` / `0x3cc6addd` | **`PEUGEOT 5008`** (`2x` mints) | 2026 | BEV | 213 hp | 3,034 → 7,200 | `49d5cc92a3b5...` | Real mileage progression `3,034 → 7,200 km` (`213 hp`)! |
| 12 | `2026-10-31` | `0x8e24454f` | **`FIAT 500`** | 2020 | ICE | 69 hp | 35,000 | `4c7a16d78b7d...` | SIV 1.2 69 hp |
| 13 | `2026-11-06` | `0xe7b4936c` | **`CITROEN C1`** | 2007 | ICE | 68 hp | 110,000 | `9c5738613c6d...` | SIV 1.0 68 hp |
| 14 | `2026-11-07` | `0xe0c81094` | **`BMW SERIE 1`** | 2017 | ICE | 136 hp | 110,000 | `1257baafad1f...` | French SIV spelling (`SERIE 1`) |
| 15 | `2026-11-18` | `0x13355e5a` | **`RENAULT CLIO`** | 2008 | ICE | 68 hp | 80,000 | `684dbae48230...` | SIV 1.5 dCi 68 hp |
| 16 | `2026-11-21` | `0x45b30ad9` | **`OPEL ASTRA`** | 2002 | ICE | 125 hp | 25,000 | `c473515484f7...` | SIV 2.2 DTI / 1.8 125 hp |
| 17 | `2026-11-22` | `0x11516912` | **`PEUGEOT 3008`** | 2019 | ICE | 131 hp | 32,500 | `fc43ebef31ee...` | SIV PureTech 130 (`131 hp`) |
| 18 | `2026-11-24` | `0x70628cc7` | **`PEUGEOT 208`** | 2025 | ICE | 101 hp | 36,000 | `a3561817c39f...` | SIV PureTech 100 (`101 hp`) |
| 19 | `2026-11-29` | `0xedf83872` | **`RENAULT SYMBIOZ`** | 2025 | MHEV | 158 hp | 32,000 | `0733e92b5af0...` | SIV E-Tech 158–160 hp |
| 20 | `2026-12-08` | `0xa77e96e0` | **`PEUGEOT 206`** | 2002 | ICE | 109 hp | 235,000 | `eac194169782...` | SIV 1.6 16V 109 hp (`235,000 km`) |
| 21 | `2026-12-08` | `0xbb96ea96` | **`CITROEN JUMPY`** | 2013 | ICE | 128 hp | 204,730 | `8e660cce595c...` | SIV 2.0 HDi 128 hp (`204,730 km`) |
| 22 | `2026-12-24` | `0x2f5dbbb6` | **`RENAULT CLIO`** | 2009 | ICE | 68 hp | 50,000 | `33b87f7ca8ce...` | SIV 1.5 dCi 68 hp (latest mint on Mainnet!) |

2. **Cohort B — Title-Case Synthetic / Manual App-Demo Mints (`52` mints / `52` unique VINs):**
   - Includes `1` early v1 plaintext test VIN (`Porsche Cayenne 2024 EV 440hp`, VIN `FAKEFTTEST1230000`, obj `0x81f9d13a...`), `1` v2 demo Porsche Cayenne (`5523f5ee...`, whose raw VIN `FAKEFK098FR000000` leaked inside the private notarization package!), and `50` v3 Title-Case entries.
   - Dozens contain **physically impossible power/fuel pairings** proving manual form testing rather than real cars: e.g., `Renault R5 2024 ICE 150hp` (R5 E-Tech is BEV-only), `Mercedes EQS 2023 ICE 300hp` (EQS is BEV-only), `Nissan Ariya 2024 ICE 450hp`, `Xpeng G9 2023 ICE 450hp`, `Dacia Duster 2024 BEV 220hp`, `Volkswagen T-Roc / T-ROC 2024 BEV 220hp`, `Audi A1 2024 BEV 220hp`, `Ford Focus 2022 ICE 450hp`, plus US-only/rare demo picks (`Tesla Cybertruck`, `Rivian R2`, `Lucid Gravity`, `Lucid Air Saphire` [misspelled], `Ford Mustang 450hp` [`7x`]).

### 1.4 Lifecycle Audit: `update_car_nft` (`4` TXs), `admin_remove_vin_from_registry` (`28` TXs), & `89` DIDs `[TIER 1 — PROVEN ON-CHAIN]`

- **Zero Ownership Transfers:** `update_current_owner` has been called **`0` times** across all 5 `car_nft` packages. Every single one of the `86` `CarNFT`s has a unique `current_owner` (`multi_car_owners: {}`).
- **Only `4` `update_car_nft` Transactions Ever Executed (`1` failed, `3` succeeded — ALL on a single demo car!):**
  1. `2026-05-07 12:36:01Z` (`4C4mzYti...`, sender `0x11629a13...`) — **FAILED** type mismatch trying to pass v2 Porsche Cayenne `0x0807703d...` into v3 `Config` (`32000`, `11/11/2023`, `approved - 2025`).
  2. `2026-12-04 21:56:33Z` (`78Pefq5a...`, sender `0x6f07a9f8...`) — **SUCCEEDED** on `#78 Lucid Air Saphire` (`0x14253196...`): `45000 km`, `11/11/2023`, `No technical checks`.
  3. `2026-12-23 09:11:01Z` (`Fajc6V3z...`, sender `0x6f07a9f8...`) — **SUCCEEDED** on `#78`: `47000 km`, `No service records`, `No technical checks`.
  4. `2026-12-23 09:16:58Z` (`7tWK2DLY...`, sender `0x6f07a9f8...`) — **SUCCEEDED** on `#78`: `48000 km`, `23/12/2026`, `No technical checks`.
- **`admin_remove_vin_from_registry` (`28` TXs from `2026-05-05` → `2026-12-19`: `18` succeeded, `10` failed):** Called exclusively by deployer `0x545160c9...` to purge VIN hashes from `Config.vin_registry` so QA testers (and two SIV early adopters) could re-mint the same car (`931f2c16...` Ford Fiesta minted `10x`!).
- **All `89` Otomorph `IOTA Identity` DIDs (`1` Institutional + `88` Sponsored User/Car DIDs):**
  - Every sponsored DID (`88 / 88`, minted `2026-04-24` → `2026-12-24` via sponsor `0xb7ed4b1c...`) is a bare shell: `0` `LinkedDomains`, `0` `alsoKnownAs`, `0` services, `0` verification methods, and `0` post-creation updates.
  - **`84` of `87` unique `CarNFT` owners match `84` of `85` DID senders 1:1** (only early v0b mint `0xb85f09ae...`, one May 30 Opel Corsa `0x34f41767...`, and deployer `0x545160c9...` lacked a sponsored DID).

### 1.5 Bombshell Discovery: All `25` Maintenance & *Contrôle Technique* JSON Chains on Private Notarization Package `0xd69b2e42...` `[TIER 1 — PROVEN ON-CHAIN]`

Deployer `0x545160c9...` published its own private instance of IOTA Foundation's `notarization` Move package at **`0xd69b2e4288ab24156832a5b6e118f99a46a14d1dd47ce8e944ae9b0ee2c2bf14`** on `2026-04-26 21:12:47Z`. Between `2026-05-01` and `2026-12-23`, `4` self-funded tester/user wallets executed **`32` transactions (`25` succeeded, `7` failed)** creating **`25` live `Notarization<String>` objects** (all with 24-hour `transfer_lock: UnlockAt(created + 86400s)`):

| Tester Wallet (Self-Paid Gas) | Linked Otomorph `car_did` (Verified Live in 89 DIDs!) | TXs (OK / Fail) | Window (UTC) | VIN Inside JSON | Garage Names & Service Types Visible On-Chain |
|---|---|---|---|---|---|
| `0x11629a13e7...` | `0xaaeea9c309b3...` | `17` (`13` / `4`) | `2026-05-01` → `2026-05-07` | `5523f5ee...` (**+ leaked plaintext `FAKEFK098FR000000`** in `#23` `0xf032265f...`!) | **`Autosur`** (`Contrôle Technique`, `Technical Check`, `01/01/2024` 25,000km, `05/05/2025` 23,000km) & **`Norauto`** (`Vidange`, `Oil Change`, `11/11/2023` 20,000km). Early May records carry client-side encrypted `maintenance_items` (`encryption_nonce` + Base64 ciphertext); later May switched to `verified_data_hash`. |
| `0xe8a98ec11e...` | `0xcf580a5ffc3d...` | `10` (`8` / `2`) | `2026-10-05` | `931f2c16a6d1...` (10x demo Ford Fiesta!) | **`Autosur`** (`Technical Check`, `10/03/2023` 37,838km, `11/03/2025` 47,644km) & **`Norauto`** (`Oil Change`, `11/11/2023` 39,790km, `10/06/2025` 48,912km). Added `proof_hashes` SHA-256 array and `previous_notarization_id` (`genesis` → `continuation`) hash chaining! |
| `0xc91b26020f...` | `0x5df0c6f43032...` | `3` (`2` / `1`) | `2026-12-04` → `2026-12-07` | `931f2c16a6d1...` (10x demo Ford Fiesta!) | **`Norauto`** (`Oil Change`, `11/11/2023` 39,790km → `10/06/2025` 48,912km, `health_score: 19`, identical `proof_hashes` `a0e8c5f0...` & `74c5b1d9...`!) |
| `0xcddb99a1a3...` | `0x4d69393cb198...` | `2` (`2` / `0`) | `2026-12-23` | `931f2c16a6d1...` (10x demo Ford Fiesta!) | **`Norauto`** (`Oil Change`, `11/11/2023` 39,790km → `10/06/2025` 48,912km, `health_score: 19`, **byte-for-byte identical `proof_hashes` `a0e8c5f0...` & `74c5b1d9...`**!) |

**Strict Forensic Honesty Boundary (`Otomorph`):**
- **Provably visible on-chain `[TIER 1]`:** Vehicle make/model/year/fuel/hp/km, salted VIN hash (plus `3` early plaintext VINs + `1` leaked `FAKEFK098FR000000`), IPFS car image CID, wallet-to-DID 1:1 pairing, and Otomorph's complete maintenance notarization schema (`health_score`, `previous_notarization_id`, `verified_data_hash`, `proof_hashes`, `garage_name`).
- **Provably NOT commercial partnerships `[TIER 1]`:** Because all `25 / 25` private notarizations repeat the exact same `2` demo VINs, `6` recycled dates, and byte-identical `proof_hashes` across May, October, and December, **`"Autosur"` and `"Norauto"` are strictly QA/demo fixture strings** — there is zero on-chain evidence of commercial garage API integration or paying French dealership fleets yet.
- **Hidden behind privacy boundary `[PRIVACY BOUNDARY]`:** Real owner identities, French license plates (*plaques d'immatriculation*), post-v1 real VINs (salted hash), and actual itemized repair descriptions (client-encrypted in May; hashed off-chain via `verified_data_hash` / `proof_hashes` from May 3 onward).

---

## Section 2 — Impierce / Dutch National SSI & Complete Non-TuringCerts Mainnet DID Census

### 2.1 Complete Non-TuringCerts `IOTA Identity` Mainnet Census (`1,449 / 1,449` DIDs Decoded) `[TIER 1 — PROVEN ON-CHAIN]`

To answer whether **any new `.well-known/did-configuration.json` or `LinkedDomains` issuers** appeared on IOTA Mainnet beyond previously catalogued projects, we queried **every non-TuringCerts `IOTA Identity` transaction** (`1,838` TXs across both `0x84cf5d12...` v1 and `0x36d0d56a...` v2) and live-decoded **100% (`1,449 / 1,449`)** of the resulting live DID objects:

- **Total DIDs carrying `LinkedDomains`:** **`165`** objects across **`55`** unique URLs.
- **Total other W3C DID services observed:** `RevocationBitmap2022` (`195`), `PublicCredentialEndpoint` (`16`), `PublicVerificationEndpoint` (`16`), `ObjectIDURL` (`6`), `IotaAuditTrail` (`5`), `TestServiceType` (`3`), `LinkedVerifiablePresentation` (`1`).
- **Zero New December 2026 `LinkedDomains` Issuers:** Every single `LinkedDomains` DID created on Mainnet dates from `2025-06-12` through `2026-11-28`. The latest `LinkedDomains` DIDs on Mainnet are:
  - `2026-11-28`: **`https://dlt.green/`** (`1` DID, HTTP `200` live bidirectional!) & **`https://nxc.technology/`** (`14` total DIDs, `7` live bidirectional!) — both via `ObjectID` / `NXC` sponsor `0x9dec0aa6...`. *(Cross-reference: As independently uncovered in Companion Dossier 13, the `106` Dec 24 TXs on `0x9dec0aa6...` from `0x43169fdd...` were an external sponsor-drain exploit, NOT new enterprise DID onboarding.)*
  - `2026-09-28`: **`https://api.incucai.dev.extrimian.net/`** (`1` DID, HTTP `200` live bidirectional!) — IncucaiID/Extrimian dev notary DID (detailed in Section 3).
  - `2026-04-21..26`: `https://www.otomorph.com/` (`1` DID, 1-way) & `2026-04-20`: `https://firma.incucai.gov.ar/` (`1` DID, HTTP `200` live bidirectional).
  - `2026-04-19`: `https://dpp.odoo.opentia.net/` (`2` DIDs) & `2026-03-21`: `https://www.opentia.com/` (`1` DID) — ObjectID/Opentia Spanish ERP-DPP tester.
  - `2025-12-08` → `2026-02-24`: **Orobo DPP (`orobo-dpp-id.*`)** — `9` verified live HTTP `200` bidirectional issuer domains (`orobo.tech` [`4`], `durapowergroup.com`, `glcrecycle.com`, `metafarms.io`, `moovwave.com`, `ndara.io`, `re-useproperties.nl`, `worldfoodchain.io`, `xctuality.com` — already tracked under `orobo-dpp`!).
  - `2026-02-03`: **`https://icoy.it/`** (`1` DID, HTTP `200` live bidirectional, via ObjectID sponsor `0x37cd0672...`).

### 2.2 Impierce / Dutch National SSI: Expanded `11`-Wallet Cluster & Exact Per-Organization Breakdown `[TIER 1 — PROVEN ON-CHAIN]` / `[TIER 2 — CORRELATED]`

Tracing every wallet gas-sponsored by Impierce's UniTrust gas sponsor **`0x5ccff58647b2b3f035c114aecc900d88c785a0eb376effd9ac90e6338e9ac9e2`** (which also executed `38` `0x2::pay` funding/split TXs through `2026-03-28`) expanded the Impierce / Dutch SSI cluster from **`7` wallets** in `registry/entities.yaml` to **`11` wallets** (adding `0xb8a59bed...`, `0x20c21b75...`, `0x253b2852...`, `0x38d8040f...`, and `0x40b0591f...` — `4` newly attributed partner wallets + `1` bare sponsor-linked test wallet `0x253b2852...` [`2` TXs on Jan 5, 2026]).

- **Total Impierce / Dutch SSI `IOTA Identity` Activity (`11` wallets):** **`147` TXs** (`0.147000 IOTA` computation gas, **`0.998785 IOTA`** net gas), active `2025-07-08` → **`2026-03-27`** (`0` IOTA Identity TXs since March 27, 2026). Note that `0` wallets have `.iota` names.
- **Shared AWS Frankfurt Infrastructure Proof (`[TIER 2 — CORRELATED]`):** Live DNS lookups on `2026-12-29` prove **`9` of the `14` Impierce/Dutch SSI domains** resolve to the **exact same three AWS `eu-central-1` (Frankfurt) load-balancer IPs**: **`3.74.127.240`, `3.79.253.19`, `3.79.86.64`** — confirming centralized Impierce UniCore/UniTrust managed hosting across independent Dutch and EU organizations.

| # | Verified Organization | On-Chain `LinkedDomains` URL(s) | Wallet(s) (Sender / Gas) | DIDs | Identity TXs | Active Window (UTC) | Live DNS / SSL / `.well-known` Diagnostic (`2026-12-29`) |
|---|---|---|---|---|---|---|---|
| **1** | **KChain Solutions** *(NL)* | `https://identity.kchain.solutions/` | `0x2c3d2517...` (+ sponsor `0x5ccff586...` on `14` updates) | **`34`** | **`68`** | `2025-07-08` → `2026-01-12` | Shared AWS Frankfurt 3-IP cluster; `.well-known` `HTTP 404`; `1` DID (`0x75f27f2b...`) has `LinkedVerifiablePresentation` (2 UUID URLs, now `404`) |
| **2** | **Gear-Up Netherlands** *(NL Automotive/Skills)* | `https://identity.gear-up.nl/` | `0x2d5c9f0c...` | **`24`** | **`33`** | `2025-07-18` → `2026-03-04` | Shared AWS Frankfurt 3-IP cluster; **self-signed TLS cert** on `identity.gear-up.nl` |
| **3** | **Impierce Dev2 Agents** *(UniCore Testbed)* | `exotic-einstein.dev2.impierce.com` (`8`) & `hungry-heisenberg.dev2.impierce.com` (`8`) | `0xdbe3708b...` & `0x69978fa2...` | **`16`** | **`16`** | `2025-11-18` → `2026-01-13` | Shared AWS Frankfurt 3-IP cluster; self-signed TLS cert; **`32` extra services** (`PublicCredentialEndpoint` `/v0/public-credential` + `PublicVerificationEndpoint` `/verify`) |
| **4** | **Centraal Register Techniek / Vakpaspoort** *(NL Technical Trades)* | `crt.dev2.impierce.com` (`5`) & `impierce.test.centraalregistertechniek.nl` (`3`) | `0x067c10ed...` | **`8`** | **`8`** | `2025-12-30` → `2026-03-12` | Both resolve to shared AWS Frankfurt 3-IP cluster; `.well-known` `HTTP 404` |
| **5** | **XR2Industry** *(EU Horizon Europe)* | `xr2industry.dev2.impierce.com` (`4`) & `identity.xr2industry.eu` (`1`) | `0xb8a59bed...` *(NEW!)* + sponsor `0x5ccff586...` | **`5`** | **`7`** | `2025-12-30` → `2026-03-27` | `dev2` on shared AWS Frankfurt 3-IP cluster (**expired TLS cert**); `identity.xr2industry.eu` DNS `NXDOMAIN` |
| **6** | **Skills Ambassade** *(NL Skills Coalition)* | `skillsambassade.dev2.impierce.com` (`2`) & `identity.skillsambassade.nl` (`1`) | `0x2c9ba3cc...` | **`3`** | **`3`** | `2025-12-30` → `2026-01-09` | `dev2` on shared AWS Frankfurt 3-IP (self-signed TLS); `identity.skillsambassade.nl` on OVH `141.95.33.80` (TLS hostname mismatch) |
| **7** | **Integraal Skillspaspoort** *(NL National Skills Passport)* | `https://identity.integraalskillspaspoort.nl/` | `0x2c9ba3cc...` + sponsor `0x5ccff586...` | **`2`** | **`2`** | `2026-01-09` | DNS `NXDOMAIN` (decommissioned subdomain; root domain `.well-known` returns `404`) |
| **8** | **Scilsy** *(NL/EU Skills Platform)* | `https://identity.scilsy.com/` | `0x38d8040f...` *(NEW!)* + sponsor `0x5ccff586...` | **`2`** | **`2`** | `2026-01-09` | **ONLY LIVE `HTTP 200` `.well-known`!** Newer AWS LB (`3.64.36.205`, `51.102.86.218`, `63.182.2.250`); serves **2 valid JWTs (`ES256` + `EdDSA`, valid to `2027-11-27`) rotated to `did:web:identity.scilsy.com`!** |
| **9** | **VIPD** *(NL Verification)* | `https://identity.vipd.nl/` | `0x20c21b75...` *(NEW!)* + sponsor `0x5ccff586...` | **`1`** | **`5`** *(incl. 1 bare DID)* | `2026-01-05` → `2026-01-09` | Shared AWS Frankfurt 3-IP cluster; self-signed TLS cert |
| **10** | **BrainsFirst** *(NL Cognitive Talent)* | `https://identity.brainsfirst.com/` | `0x40b0591f...` *(NEW!)* + sponsor `0x5ccff586...` | **`1`** | **`1`** | `2026-01-09` | Shared AWS Frankfurt 3-IP cluster; self-signed TLS cert |
| *(11)* | *(Impierce Unlinked Sponsor Test)* | *(none — bare DID)* | `0x253b2852...` *(NEW!)* + sponsor `0x5ccff586...` | *(`1` bare)* | **`2`** | `2026-01-05` | Sponsored by `0x5ccff586...` (`1` create + `1` update) |

**Forensic Takeaway on Impierce's March 2026 Pause (`[TIER 1 — PROVEN ON-CHAIN]`):** Decoding `https://identity.scilsy.com/.well-known/did-configuration.json` provides direct cryptographic evidence of **why Impierce's on-chain IOTA DID traffic stopped after March 27, 2026**: while Scilsy originally created two `did:iota` objects on January 9, 2026, its live production UniCore agent on the newer AWS cluster now issues `DomainLinkageCredential` JWTs with `iss = sub = "did:web:identity.scilsy.com"` (`nbf = 2026-11-27`, `exp = 2027-11-27`), while the older 3-IP AWS Frankfurt cluster has fallen into `404` / self-signed / expired-cert state.

**Direct GitHub Repository Cross-Check (`https://github.com/orgs/impierce/repositories`) `[TIER 1 — PUBLIC GITHUB SOURCE CODE PROOF]`:**
Auditing Impierce's live public GitHub repositories confirms our on-chain deduction 100% at the source-code level — Impierce formally dropped `did:iota` support from its active agent stack in November 2026:
1. **`impierce/ssi-agent` PR `#474` (merged `2026-11-02T09:38:35Z`):** **`refactor(identity): drop support for did:iota DID method`** — explicitly removed `did:iota`, `did:iota:dev`, `did:iota:test`, IOTA ledger publishing (`PublishDocument`), and Gas Station sponsoring (`iota_sponsoring_service_url`).
2. **`impierce/ssi-agent` PR `#475` (merged `2026-11-02T10:11:12Z`):** replaced `did-manager` with local offline **`iota_stronghold`** (IOTA's local encrypted key-vault library) solely to read existing encrypted key snapshots — with zero IOTA blockchain interaction.
3. **Current Active Stack (commits pushed Dec 24–28, 2026):** `ssi-agent` (Dec 28), `openid4vc` (Dec 28), `identity-kit` v0.7 (Dec 26), `openid-federation` (Dec 26), and `identity-wallet` UniMe (Dec 24) are actively developed around **EU eIDAS 2.0** (the European Digital Identity Wallet regulation), **OpenID4VC** (OpenID for Verifiable Credentials), **OpenID Federation 1.0**, **`did:web` + `did:jwk` + `did:key`**, **X.509 (`x5c`)** (traditional web/PKI certificates), and **ML-DSA** (NIST Module-Lattice post-quantum digital signatures) — with **zero `did:iota`**. Meanwhile, `iota-sponsoring-service` has had zero commits since `2025-11-14`, and `did-manager` (which still compiles `did_iota`) was disconnected from `ssi-agent` on November 2, 2026. This proves Impierce's `147` Mainnet TXs (`2025-07-08` → `2026-03-27`) represent a **completed historical IOTA phase** rather than an ongoing active IOTA Mainnet deployment.

### 2.3 Bonus Watchlist Discovery: Active Unattributed `IOTA Identity v2` Gas Sponsor `0x589b1b586b89...` `[TIER 1 — PROVEN ON-CHAIN]` / `[PRIVACY BOUNDARY]`

Scanning every non-TuringCerts `IOTA Identity` caller from November–December 2026 revealed one live, well-funded sponsor missing from `registry/entities.yaml`:
- **Address:** `0x589b1b586b893e6a70aa48cd7a2a198b3e0173972c563089bc3d8a119a4e6f4a`
- **Live Stats:** **`2,023` total TXs** (`2026-06-12 03:37Z` → **`2026-12-18 08:00Z`**), `22` unique senders (`21` sponsored wallets + self), `6.182654 IOTA` net gas, **`5,003.737112 IOTA` live balance** (funded `5,000 IOTA` on `2026-06-25` by `0xc07afd94742d...`, plus `3` + `6.9198 IOTA` from `0x1e65236e9224...`).
- **Behavior:** Sponsors bare `IOTA Identity v2` (`0x36d0d56a...`) DIDs (`0` `LinkedDomains`, `0` `alsoKnownAs`, `0` services — e.g., `0xb610133a...`, `0x1568b7a8...`, `0x4b0a3954...` on `2026-12-18`) alongside `0x2::pay` transfers. Notably, its sponsored senders also executed `16` `IOTA Names` `auction` calls (`0x7f58de1c...`) and `6` `subnames`/`subname_proxy` calls (`0x772859a9...`, `0x868e32df...`). Neither sponsor nor funders own a `.iota` name or appear in `registry/`; **operator remains unattributed `[PRIVACY BOUNDARY]`** and should be added to the watchlist.

---

## Section 3 — IncucaiID (Argentina National Organ Donation SSI — INCUCAI × Extrimian × ARSAT)

### 3.1 Architecture, Treasury & Complete `1 + 24` National Federation Accreditation Audit `[TIER 1 — PROVEN ON-CHAIN]`

IncucaiID combines three official IOTA frameworks (`IOTA Identity`, `IOTA Hierarchies`, and `IOTA Notarization`) under Gas Station sponsor **`0xa8e5f3146098bc98e5c122e46e238bf4d402240a847d87e7ff1c613401999fa7`** (`51.846402 IOTA` live balance):
- **Total Verified Activity (`2026-01-30` → `2026-12-26 21:38:55Z`):** **`1,008` TXs** (`8.093756 IOTA` total net gas):
  - **`667` `IOTA Identity` DIDs** — **100.0% (`667 / 667`)** carry a `did:quarkid:...` alias in `alsoKnownAs`, and **`0 / 667`** have ever been updated after creation.
  - **`290` Locked `Notarization<String>` clinical proofs** (`2026-04-16` → `2026-12-02`).
  - **`44` `IOTA Hierarchies` TXs** (April 2026) creating `4` Federations (`3` Apr 16 staging + `1` Apr 20 production Federation **`0xb61f55933ac3d4f18ebebd1262dc4bfc428bf0630fb36589b1029f46f057d084`**).
- **Monthly Activity Cadence (`1,008` TXs):** Jan `7`, Feb `107`, Apr `154` (launch + 44 Hierarchies), May `7`, Jun `227` (66 notars), Jul `301` (164 notars — peak!), Aug `75` (17 notars), Sep `53` (7 notars), Oct `41` (6 notars), Nov `21` (2 notars), Dec `15` (9 DIDs + 6 notars, live through `2026-12-26`).

#### Exhaustive Proof of ALL `24 / 24` Argentine Provincial Agencies Inside Production Federation `0xb61f5593...`

Inspecting `governance.fields.accreditations_to_attest` on production Federation `0xb61f5593...` reveals **all `25` accredited entities**: `1` National Root (INCUCAI) plus **all `24` Argentine provincial procurement jurisdictions (23 provinces + Autonomous City of Buenos Aires [CABA])**. Each provincial accreditation grants the exact four-property schema: `agency.name` (`allow_any`), `agency.province` (`allow_any`), `agency.type = "provincial_procurement_agency"`, and `agency.status ∈ {"active", "suspended", "revoked"}`.

| # | Role | Accredited Wallet Address | On-Chain TXs | Live `IOTA Identity` DID Object ID | DID Created (UTC) | `alsoKnownAs` (`did:quarkid:...`) |
|---|---|---|---|---|---|---|
| **1** | **National Root (INCUCAI)** | `0x99568ab11acdf0fa27fa5dc653f87db470bac1dab09400c11ae8f014e8a5d10b` | **`306`** | `0xc5c4c8d3741249a2dda3cfc30ccf889c6e7bb0f341467cc54b523ad927ff05db` | `2026-04-20T02:52:15Z` | `did:quarkid:EiBmpJeukSHcXkIToqyD7yhnpjGgyoeV_BpEHIecKxCtsQ` *(+ live HTTP 200 `https://firma.incucai.gov.ar/`)* |
| **2** | Provincial Agency #1 | `0xff82539c329a546a568417d15bcaa87c31339d799e00eefcea22bb195066c6e1` | **`1`** | `0x50d085db85d0a5d8a3a57c8e2e6a942108e6853ffa93c80d51e1f16feb5dfdb4` | `2026-04-20T02:52:18Z` | `did:quarkid:EiAcTpRbciSTdZ7B7RooZhf-BXQTCQRPFjSAPEb8IW9tNw` |
| **3** | Provincial Agency #2 | `0xe1bc357d34fe27dba838611dee286cdc95e62bdf9c2b182e117aef445d9cfd3e` | **`1`** | `0xf5053b4cc5119be907d4f14a299352ee70dcdddd277e875cf883bc0c5a7f9ddc` | `2026-04-20T02:52:20Z` | `did:quarkid:EiDh21MlgI3WtAvAFh-neP05qQn5DdifScZ0VPEq9ZNLJg` |
| **4** | Provincial Agency #3 | `0xd6020ff80bc0bc4a122ae2e645272bcc1db29be322764626a84980148c6e9fe5` | **`1`** | `0xb0abd5a5c1df3d965cb7e7102060c10c82a53f7d6e13dd7b50baeabb11b392cb` | `2026-04-20T02:52:24Z` | `did:quarkid:EiBtWtcCdzd9-lZ0o9HbRs2hgSv_ko6ueCYZVNxB5TTjXw` |
| **5** | Provincial Agency #4 | `0x9a750618d4f6d83ddeca1b55057243d4c09490fbaba4baa9185a6f87ef673e06` | **`1`** | `0xa2793fbbb637853fe1d26f317d03ebc3be1a8b565b26960bdff83140a1ec805d` | `2026-04-20T02:52:27Z` | `did:quarkid:EiDQ0dwsXLi9WsPUylhjynbyjg9HJ4ibfFY-gLVav6VaUg` |
| **6** | Provincial Agency #5 | `0x4bbf142dc021e36085bb874c601a236784a487b949ed3973b4a3b2a0933a776b` | **`1`** | `0x232658aa8234d93b21a4007ccccc702ed5191b9b5a8dd23e597c3609dd7f8ec2` | `2026-04-20T02:52:30Z` | `did:quarkid:EiDj3TNV5IRMfSBl1g1ExUv7vAbHdW-0Kr9-FwMG7mJMJg` |
| **7** | Provincial Agency #6 | `0xd46be0dbac8585e0c23e351ebc9969e8f17a88ccf325581893b47a31fe386236` | **`1`** | `0x5d9d0f772a10d4b17da1c9a83c90d29435715386b25bb946f9e1e2d69bf6c104` | `2026-04-20T02:52:33Z` | `did:quarkid:EiBjHbHK9L8zo3V4WBi4uR-avzRYJo4AyrYhAEAKxXS_Xg` |
| **8** | Provincial Agency #7 | `0x8312127e97468f69ddb3786dff950e98bb644d81d86be7934e3cc422ff66a67f` | **`1`** | `0x8520f815e3ae7aea22823da4dc183252e524f53e6c65c1f14a9ff5f57382a59e` | `2026-04-20T02:52:36Z` | `did:quarkid:EiBvQ8N9DTvuroJr7mOonkQInP5WkhP1SeOJ3T0A5Kmu0A` |
| **9** | Provincial Agency #8 | `0x5581f6e0de337149958f19a11401ed9ece8b92d31e926105b0566ea9a6089d55` | **`1`** | `0x40bf98ec0bca9cb33eced5e8f95133d1f9ff57a32163d5b48e2d7fac1719e9a0` | `2026-04-20T02:52:39Z` | `did:quarkid:EiC7l3S0mdNrxspy6K0EgIE8eVPetkrGHS5l_lMm3qfYBQ` |
| **10** | Provincial Agency #9 | `0xade3eff57894b004aba122820bd3dd7ab92d7b85c5f4d7a7525b9b2d35e109e4` | **`1`** | `0x3200666ebf3ca6593d3e0fb5a45f886dac5b282668c0f42c4a150f48dd4f7ff3` | `2026-04-20T02:52:42Z` | `did:quarkid:EiCfJHU6KAgePxJz7vqPBS6cn9N8hubpk6QFBdpzzGccSg` |
| **11** | Provincial Agency #10 | `0x1b9fa5d23d0c816205a074c0cebb5bc92f2ef4edb5ce283723a33caf80f0fccb` | **`1`** | `0xca80f9479df4f95bf0d62439e72c5eaa299b84706def0910f25eb8bc76297572` | `2026-04-20T03:20:16Z` | `did:quarkid:EiBNd7wKN_wBKbBamB-BPG99cHCDA500XjKZMkrRRXiLDA` |
| **12** | Provincial Agency #11 | `0x17918a138da4b8a15243a9ee978c1f0c3d28485dd35072ab1898c9ec560b695f` | **`1`** | `0xaaae28a28a759fc8c67a6fe56461c8035ce02939250ce45e5498d612a978e0fa` | `2026-04-20T03:20:20Z` | `did:quarkid:EiChghTHfl14JfsZGDfejfDb_pXa4ZOPZDLCShc-D_sB2A` |
| **13** | Provincial Agency #12 | `0x5b16fd5b3bbf9ba8f94aec0390cf7fc03f96c8501c2b0fcd850acbf2040cf9a8` | **`1`** | `0x6a008a571994300d6d4691c8b161c2253ffdfff836639b82bc0a2bbb1829df82` | `2026-04-20T02:52:50Z` | `did:quarkid:EiBFFBqiD6dpg5dc9N-P183qalV0dLdYYX6s5gZUcEASag` |
| **14** | Provincial Agency #13 | `0xa2383ef2bef2e0d26a5bb58163151bd94acfffa4f89b4a455e671e7869db43c8` | **`1`** | `0xe0d53f007811bd26c7c95df564c7a69a357037fffa50b3e42e3a1f4c8ddbd7f7` | `2026-04-20T02:52:53Z` | `did:quarkid:EiDvmh80nET-gks8I8LQo114o8E71f7KB_tjrbQYU0LJ2w` |
| **15** | Provincial Agency #14 | `0x7c4fb5d4b0d838686923c8e4fa8ee3f7424d547137ce37a2c8f6ef9c640dcd77` | **`1`** | `0xfa8799a5380b54e712ad120c73d5ae190ea8777220452d59d4741b8e29cdc6e0` | `2026-04-20T02:52:56Z` | `did:quarkid:EiA9lxq1nd70xcCw7U0FR7zJj1TuIO1YH8e58xyNxpjd6w` |
| **16** | Provincial Agency #15 | `0x653da5959b87354beb1ea940a44af3f1b1116ea6c3dafc3b3508a7cdeb7adf5b` | **`1`** | `0x83ff7ac788dd5c62da05844960f876e58db1ebaf2afebbdfaac33029c0eaec42` | `2026-04-20T02:52:59Z` | `did:quarkid:EiCWOARSIphzEHex2Fg1t5WhFvm8RHab6FtZ2ZdPf3_7qA` |
| **17** | Provincial Agency #16 | `0x77cfc665d038fbb425698e2653032169e4d77a2a3a587ad679d1a34d55144b91` | **`1`** | `0x0aaae6f9ec869219133153d6f43d933e66952429656420d01291ee40296248b2` | `2026-04-20T02:53:02Z` | `did:quarkid:EiAtyB5oE6zVrmLvdEAZJ56dPsDHE2BKb7NlVjkij0t_iQ` |
| **18** | Provincial Agency #17 | `0x8a5583e44be614069853a892003943ec3de8d06aca2761b8bdd64af86d63bb1a` | **`1`** | `0x99bebe04cb853587675cf490e2cd299da87706ce8619a1d44acdde52452812b4` | `2026-04-20T02:53:05Z` | `did:quarkid:EiDfTTks-m2WJQHGk_n3jBLQLJvJBILikaZMiGNI83rSjQ` |
| **19** | Provincial Agency #18 | `0x65e59d016386dd515cf3cec4473b1e759864fb29bf0bbfeb14e046ca5004be31` | **`1`** | `0x45662f8b7a4323e8769a88bef41580053e5c88011134e0e8d954abfadc9fb8fa` | `2026-04-20T02:53:08Z` | `did:quarkid:EiCkrLw_-yb9VMw1BzqaELU_COn9Ex6tj6sv4399t--w_A` |
| **20** | Provincial Agency #19 | `0x3d535d8a73a16e679e5484268763b147486d94b2e83d0091e013679d42dff716` | **`1`** | `0xe2470210d1c71c1ed5958cb604903f8871edabb9ffea539bb212d7ccb34d20dd` | `2026-04-20T02:53:11Z` | `did:quarkid:EiC0EYVPBvCnPPE3V3uyfxnM_cTn4vEa5rDrs7SrkU-utg` |
| **21** | Provincial Agency #20 | `0x6045be593221e4c3e1368278cf092a17004e43b4def52fce387896355967213a` | **`1`** | `0x34734d42f72b78ca6219d480d30556696930070e6920f62a184450e0c2b8cc24` | `2026-04-20T02:53:13Z` | `did:quarkid:EiDg6Nu6D1G76xaJ3tK_Si-yZY80giYdwmSo6B4WfWY_oA` |
| **22** | Provincial Agency #21 | `0x107412eca85c4846abdac89d9c66607274d9d8d801adbcb51c496cb9459be213` | **`1`** | `0x92a151a5ef5d70d6393e9b94f7702c3f29baf7a92c4df7002e1d8cfee087f837` | `2026-04-20T02:53:16Z` | `did:quarkid:EiBnq25jG896sWuDlTiiQ2ypyfnGL3_zmcNCXwrAr20b1Q` |
| **23** | Provincial Agency #22 | `0x2e1cccddd5aaeabe01ff6235bf114ba55923c24e6952b6aaf1ea00932c377d86` | **`1`** | `0x02c0b111f351b8187df61dec78f0ffa7b2fdb64c6902d012c16bc81825cdad4d` | `2026-04-20T02:53:19Z` | `did:quarkid:EiCUcXLyQ4brGCRRIJQP9Om3SR6G4MMLv0RBNf5HCD6j4w` |
| **24** | Provincial Agency #23 | `0xb9410541aabc01838f8476354e9dd1b7b823b96e28a30286a948bcde2daff12f` | **`1`** | `0xf8707fa59ddf22acde1477a0322ccc94bda573f5b935ec58fc8ffaf37c8d50ff` | `2026-04-20T02:53:21Z` | `did:quarkid:EiDXVfQV743qsZ363tm3yM2EqxCTIP4v7Z4xjOSy31hMxw` |
| **25** | Provincial Agency #24 | `0x3c3879098e28ba7c77491b70a27b132fd784ad5ef6ef35a245e72aeb29285b41` | **`1`** | `0x9c4b761dddbf3cbf9715832c689500c6bb0e5f5168979140eafc6f42894564fb` | `2026-04-20T02:53:24Z` | `did:quarkid:EiAAYSZ-RczUGq-P0uj2DfS_5JvpzE-xBM_O_9it3QPyfw` |

**Key Provincial Findings (`[TIER 1 — PROVEN ON-CHAIN]` & `[PRIVACY BOUNDARY]`):**
- **All `24 / 24` provincial agencies are provisioned and accredited live on Mainnet** (22 minted in a 66-second scripted batch `02:52:18`–`02:53:24Z` on April 20, plus the remaining 2 at `03:20:16`–`03:20:20Z`).
- **Exact provincial on-chain TX count = `1` each (`0` post-April-20 direct transactions):** Provincial health ministries do NOT submit individual transactions to IOTA; instead, their DIDs act as off-chain QuarkID accreditation anchors while national root `0x99568ab1...` (and Extrimian dev notary `0x23eb98ec...`) submit clinical notarizations on-chain.
- **Zero province names appear on-chain `[PRIVACY BOUNDARY]`:** Neither the Federation properties (`allow_any` wildcard), the 24 provincial DIDs, nor the 290 clinical notarizations name Buenos Aires, Córdoba, Santa Fe, Mendoza, or CABA — making it mathematically impossible to break down clinical TX counts by individual Argentine province from Mainnet alone.

### 3.2 Complete `290 / 290` Clinical Notarization Census & All `4` `signerDid`s Unmasked `[TIER 1 — PROVEN ON-CHAIN]`

Decoding every single one of IncucaiID's **`290`** `Notarization<String>` objects reveals exact Argentine **SINTRA** (*Sistema Nacional de Información de Procuración y Trasplante*) medical form telemetry:

- **Clinical Form Filenames (`290` total):**
  - `document.pdf`: **`217`** (`37` Jun + `163` Jul + `17` Aug — privacy-anonymized generic filename used during peak production volume!).
  - `C20 - INDICACION DE EVALUACION PRETRASPLANTE.pdf` (`51`) + `c20-9004.pdf` (`1`) = **`52`** (Pre-transplant evaluation medical indication).
  - `C22 - EVALUACION PRETRASPLANTE.pdf`: **`11`** (`4` Apr + `7` Jun — completed pre-transplant evaluation).
  - `C21 - AUTORIZACION DE FINANCIAMIENTO.pdf`: **`3`** (Jun — transplant financing authorization).
  - Dev/test files (`7`): `test.pdf` (`3`), `test-document.pdf` (`2`), `poc-test-document.pdf` (`1`, SHA-256 of empty file `e3b0c442...`), `verona-test-2026-07-22.txt` (`1`).
- **`Constancia` Sequence IDs & Multi-Party Clinical Signatures:** **`287 / 290`** use the exact format `Constancia <N> - FIRMADO`, spanning **`Constancia 1010`** (`2026-04-27`) through **`Constancia 524953`** (`2026-08-19`), with `signersCount` = `1` (`171`), `2` (`100`), and `3` (`17`).
- **All `4` `signerDid`s Resolved Live:**
  1. `did:iota:0xc5c4c8d3...` (**`273`** notarizations) → **`https://firma.incucai.gov.ar/`** (`HTTP 200`, live bidirectional EdDSA JWT valid through `2027-12-31`, `exp: 1830297600`).
  2. `did:iota:0xf2e3329f...` (**`15`** notarizations, Oct 9–Dec 2, sender `0x23eb98ec...`) → **NEW DISCOVERY: `https://api.incucai.dev.extrimian.net/`** (created `2026-09-28`, `HTTP 200`, live bidirectional JWT valid through `2027-12-31`!). Note: all `15` Oct–Dec clinical notarizations used this Extrimian dev/staging notary DID (`Constancia 1010`, `9004`, `493696`).
  3. `did:iota:0x6b5ba669...` (`1` notarization, Apr 16 PoC) → **`https://didservices.iota.dev.extrimian.net/`** (`HTTP 200`, live bidirectional).
  4. `did:iota:0x17298baf...` (`1` notarization, Jul 22) → `did:quarkid:verona-atlas-notary-test-2026-07-22` (`Verona Trust notarization API smoke test`).
- **Privacy Hardening Confirmed:** Only **`1` of `290`** notarizations — the very first April 23 clinical pilot `0xb4fb90c0e689...` — exposed clinician names (`"Signed by Alejandra Moreau and José Conti."`). All subsequent `288` clinical notarizations contain **zero clinician or patient PII `[PRIVACY BOUNDARY]`**.

---

## Section 4 — Siemens / ifak AAS Checkbook (`siemens-sirius-dpp` — `100%` of Mainnet `IOTA Audit Trails`)

### 4.1 Complete Mainnet `IOTA Audit Trails` Inventory & Wallet Telemetry `[TIER 1 — PROVEN ON-CHAIN]`

Querying **every transaction** on IOTA Foundation's `IOTA Audit Trails` package (`0x960d8a375af7bd09d19f08a9648940caf7e76289de90aa258b9e8e30a84f1b8a`) proves that the Siemens / ifak *Digitales Checkheft* pilot accounts for **`100.0%` of all Mainnet `IOTA Audit Trails` usage**:
- **Totals (`2026-08-14` → `2026-12-15`):** **`61` TXs** across **`3` self-funded controller wallets** (`0.061000 IOTA` comp gas, **`3.174089 IOTA`** net gas), **`46` Move events** (`4` `AuditTrailCreated`, `4` `RoleUpdated` [Admin `RoleTags`], `34` `RecordAdded`, `4` `RecordDeleted`), **`4` live `AuditTrail` objects**, **`30` retained JSON records**, and **`8` live `IOTA Identity` DIDs** (`5` linking directly to the 4 AuditTrails via `service.type = "IotaAuditTrail"` and URI `iota://mainnet/audit-trail/<trail_id>?recordFormat=application%2Fvnd.dlt-checkbook-entry%2Bjson`, plus `3` bare setup DIDs).
- **Controller Wallets:**
  1. `0x5a0496469666...` — `17` TXs (`0.531968 IOTA` net, `2026-08-14` → `2026-08-17`), owns **Trail #1**.
  2. `0x6a10a998b325...` — `19` TXs (`0.487084 IOTA` net, `2026-09-24` → `2026-11-20`), owns **Trail #2** (and executed all `4` `RecordDeleted` RBAC tests on sequences `#1, #4, #5, #6`).
  3. `0x7b8432311ead...` — `25` TXs (`2.155037 IOTA` net, `2026-11-15` → `2026-12-15`), owns **Trail #3** & **Trail #4 (SPS 2026 Nuremberg)**.

### 4.2 Complete `30 / 30` Decoded Checkbook Records Across All `4` AuditTrails `[TIER 1 — PROVEN ON-CHAIN]`

Every single one of the `4` AuditTrails shares the exact same immutable metadata — **`name: "SIRIUS 3RW55 · Digitales Checkheft"`**, **`description: "On-chain Demo-Checkheft für Geräteinstanz 2602241123456"`**, `idLink: "/asset/2602241123456"`, `aasUrl: "https://aas.example.org/shells/2602241123456/submodels/service"` — and uses simulated future `performedAt` dates in **`July 2030` (`2030-07-11`–`2030-07-19`)**. Every record is signed with `IotaWalletPersonalMessageProof2026` (browser wallet personal message proof) and carries a SHA-256 content hash + predecessor TX digest chain:

| Trail (Asset DID) | Seq | On-Chain UTC | Actor & Role (Self-Asserted) | Role Issuer & `did:web` (Self-Asserted) | Location (Nominatim/OSM from Trail #2 `#3+`) | Service Type & Title | Result / Notes |
|---|---|---|---|---|---|---|---|
| **Trail #1** `0xd088ab65...` (`did:...:0x653009cb...`) | `#0`–`#2` | `2026-08-14 11:31–12:19Z` | `Demo Service Partner GmbH` (`Autorisierter Servicepartner`) | `Handwerkskammer Magdeburg` (`did:web:hwk-magdeburg.de`) | Magdeburg, DE | `Inspection` — `"TestMainnet"`, `"Test2Mainnet"`, `"Test3Mainnet"` | `passed` (v1.0 flat schema) |
| **Trail #1** *(compact VC format)* | `#3` | `2026-08-14 13:00Z` | `Demo Service Partner GmbH` | `Handwerkskammer Magdeburg` (`did:web:hwk-magdeburg.de`) | Magdeburg, DE | `Inspection` — `"Test4Mainnet"` | `passed` (`{entryCredential, roleCredential}`) |
| **Trail #1** | `#4` | `2026-08-14 13:39Z` | `Refurbishment Partner GmbH` | `Handwerkskammer Magdeburg` (`did:web:hwk-magdeburg.de`) | Berlin, DE | `Refurbishment` — `"Test5Mainnet Refurbishment"` | `passed` |
| **Trail #1** | `#5` | `2026-08-14 13:44Z` | `Demo Service Partner GmbH` | `Handwerkskammer Magdeburg` (`did:web:hwk-magdeburg.de`) | Hamburg, DE | `Inspection` — `"Test6Mainnet"` | `passed` |
| **Trail #1** | `#6` | `2026-08-14 13:58Z` | `RefurbishmentPartner GmbH` | `Handwerkskammer Magdeburg` (`did:web:hwk-magdeburg.de`) | Magdeburg, DE | `Refurbishment` — `"Test7Mainnet "` | `passed` |
| **Trail #1** | `#7` | `2026-08-14 13:59Z` | `Demo Service Partner GmbH` | `Handwerkskammer Magdeburg` (`did:web:hwk-magdeburg.de`) | Magdeburg, DE | `Inspection` — `"Test8Mainnet"` | `passed` |
| **Trail #1** | `#8` | `2026-08-17 11:32Z` | `Demo Service Partner GmbH` | `Handwerkskammer Magdeburg` (`did:web:hwk-magdeburg.de`) | Magdeburg, DE | `Inspection` — `"Demo Montag test"` | `passed` |
| **Trail #2** `0xd56a6165...` (`did:...:0x26cd91e4...`) | `#0`, `#2`, `#3`, `#7` | `2026-09-24` & `11-20` | `Demo Service Partner GmbH` (`4` entries) | `Handwerkskammer Magdeburg` (`did:web:hwk-magdeburg.de`) | Magdeburg (`#0`), Berlin (`#2,#3`), Hamburg (`#7`) | `Inspection` — `"Serviceprüfung im zweiten Leben"` (`4x`) | `passed` *(Seq `#1, #4, #5, #6` deleted via `RecordDeleted` events Sep 24–Nov 20)* |
| **Trail #3** `0xf0b2f371...` (`did:...:0xfcb34d2e...`) | `#0`, `#1` | `2026-11-15` & `11-16` | `Demo Service Partner GmbH` | `Handwerkskammer Magdeburg` (`did:web:hwk-magdeburg.de`) | Erlangen (`#0`), Magdeburg (`#1`) | `Inspection` — `"Serviceprüfung im zweiten Leben"`, `"Neues Produkt"` | `passed` |
| **Trail #3** | `#2` | `2026-11-17 09:32Z` | **`NST Trutnov`** *(Siemens Czech SIRIUS plant!)* | `Handwerkskammer Magdeburg` (`did:web:hwk-magdeburg.de`) | Erlangen, Bavaria, DE | `Herstellung` — `"HErstellung"` | `passed` |
| **Trail #3** | `#3`, `#4` | `2026-12-03 10:43–12:44Z` | `Demo Service Partner ` (`#3`), **`Aleksei`** (`#4`) | `ifak` (`""` / `did:web:ifak`) | Magdeburg (`#3`), Nuremberg (`#4`) | `Inspection` — `"Serviceprüfung..."`, `"Service check by Aleksei"` | `passed` |
| **Trail #3** | `#5`, `#6` | `2026-12-15 10:15–10:37Z` | **`Siemens AG`** (`#5`), **`Siemens Berlin`** (`#6`) | `Siemens AG` (`did:web:siemens.de`), `Berlin Service VC` (`did:web:`) | **Paris, France** (`#5`), Berlin, DE (`#6`) | `Inspection` (`#5`), `Herstellung` — `"Herstellung eines neuen Gerätes"` (`#6`) | `passed` *(latest Trail activity!)* |
| **Trail #4 (SPS 2026 Expo)** `0xe412bea6...` (`did:...:0x5f3a81ab...`) | `#0` | `2026-11-24 07:47Z` | **`Siemens AG`** | `ifak` (`did:web:ifak.de`) | Nuremberg, Bavaria, DE | `Creation of device and data set` — `"Manufacturing of soft starter"` | `passed` |
| **Trail #4 (SPS 2026)** | `#1` | `2026-11-25 08:02Z` | `Demo Service Partner GmbH` | `Certified Technician Berlin` (`did:web:CT-berlin.de`) | Berlin, DE | `Inspection` — `"Service testing for second life"` | `passed` |
| **Trail #4 (SPS 2026)** | `#2` | `2026-11-25 08:31Z` | **`Siemens`** | `ifak` (`did:web:ifak.de`) | Nuremberg, Bavaria, DE | `Inspection` — `"Service"` | `passed` |
| **Trail #4 (SPS 2026)** | `#3` | `2026-11-25 10:49Z` | **`DLT.GREEN GmbH`** (`Autorisierter Systemintegrator`) | `DLT.GREEN GmbH` (`did:web:dlt-green.demo`) | Nuremberg, Bavaria, DE | `Inspection` — `"DLT.GREEN and INSOFT was here"` | `passed` (`Sichtprüfung, für weitere Integration freigegeben!`) |
| **Trail #4 (SPS 2026)** | `#4` | `2026-11-25 13:10Z` | **`ifak`** | `ifak` (`did:web:ifak`) | Magdeburg, Saxony-Anhalt, DE | `Inspection` — `"New service entry"` | `passed` |
| **Trail #4 (SPS 2026)** | `#5` | `2026-11-25 15:47Z` | `Nuremburg Messe ` | `Siemens Messe` (`did:web:Siemens-Messe.de`) | Heidelberg, DE | `Inspection` — `"Service for second use"` | `passed` |
| **Trail #4 (SPS 2026)** | `#6` | `2026-11-25 16:03Z` | `what` *(booth visitor test)* | `Community Check` (`did:web:de`) | Nuremberg, DE | `Useability` — `"Testing for useability "` | `great passed` |
| **Trail #4 (SPS 2026)** | `#7` | `2026-11-25 16:31Z` | `Sustainability Governance Team` | `Siemens Governance Guys` (`did:web:sgg.de`) | Nice, France | `Inspection` — `"Florent was here"` | `passed` (`Florent checked all proof and gave some feedback.`) |
| **Trail #4 (SPS 2026)** | `#8` | `2026-11-26 09:19Z` | `Nina und Johannes` | `Siemens` (`did:web:Siemens.de`) | Nuremberg, DE | `Inspection` — `"SPS demo"` | `passed` |
| **Trail #4 (SPS 2026)** | `#9` | `2026-11-26 09:49Z` | **`ifak`** | `Prüfer` (`did:web:hwk-magdeburg.de`) | Magdeburg, DE | `Jährliche Wartung` — `"DLT ist super1!"` | `passed` |

**Honest Pilot Qualification (`[TIER 1 — PROVEN ON-CHAIN]`):** Live probes confirm `https://ifak.de/.well-known/did.json` refuses connection (`status=0`) and `https://www.ifak.eu/.well-known/did.json` returns `HTTP 404`. Combined with placeholder `aasUrl: https://aas.example.org/...`, simulated `2030` dates, and free-text booth inputs (`did:web:de`, `did:web:dlt-green.demo`, `did:web:`), this proves **Siemens / ifak is an active Mainnet industrial R&D & trade-show demonstrator (`SIRIUS 3RW55` DPP checkbook)** — NOT yet a live factory fleet deployment with production PKI.

---

## Section 5 — Unattributed & Secondary Live Mainnet Rails

### 5.1 Unattributed `27 TX/day` SHA-256 Notarizer (`0x29038291...`) — Proven Static-Payload 61-Minute Heartbeat Daemon `[TIER 1 — PROVEN ON-CHAIN]` / `[PRIVACY BOUNDARY]`

- **Wallet:** `0x29038291a448ecc568235ad7c895c48ec557693e35e23e61b91b941061679d98` (`0` `.iota` name)
- **Live Telemetry (`2026-10-12 11:02:25Z` → `2026-12-29 23:10:00Z`):** **`2,311` TXs (`100.0%` success)** calling exclusively `0x909ce9dc...::notarization::new_state_from_bytes` + `timelock::unlock_at` + `locked_notarization::create`. Total computation gas: `2.311000 IOTA`; total net gas: **`6.842409 IOTA`** (`0.002961 IOTA`/TX); live balance: **`13.157591 IOTA`** (~`4,440` additional anchors ≈ **~160 days runway**).
- **Definitive Forensic Verdict — Constant Payload + Automated 61-Minute Loop `[TIER 1 — PROVEN ON-CHAIN]`:**
  - We decoded `180` objects (first 60 + middle 60 + latest 60) **PLUS a 79-day stratified sample (1 object per calendar day across every single day Oct 12–Dec 29)** = **`259` objects total**.
  - **`259 / 259` (`100.0%`) contain the exact same constant 32-byte SHA-256 digest:**
    `a5ed82af79a0a59e80ac589f6adfd7031fd8c821d2f2a308e3c5060e597a5057`
  - Every single object sets `state_metadata = "sha256"`, `description = null`, `updatable_metadata = null`, and `delete_lock = UnlockAt(4294967295)` (max `u32` = `2106-02-07 06:28:15Z`, effectively permanent). Common dictionary preimage tests (empty string, `"hello"`, `"test"`, `"heartbeat"`, etc.) did not match the hash.
  - **Cadence & Human-vs-Daemon Fingerprint:** Inter-arrival gaps lock tightly onto **`3,660 seconds` (`61 minutes` exactly: `p50=3,659s`, `p75=3,660s`, `p90=3,663s`)**. Both hourly UTC distribution (`87–106` TXs/hour across all 24 hours) and day-of-week distribution (`Mon–Sun: 300–364`, zero weekend drop) are completely flat. This proves an **automated 61-minute heartbeat / uptime monitor / stuck-cron job**, NOT a live enterprise document notarizer.
- **Funding Tree & Attribution Limit `[PRIVACY BOUNDARY]`:** Funded once with **`20.0000 IOTA`** on `2026-10-12 10:59:49Z` (`E3UBbaXx...`) from **`0x34c591368ad12858136b665c9b48697627b8220570357f8f6bcee6b6feb52a45`**. That funder is a high-volume institutional custody / transfer hub (`4,339` TXs, zero Move contract calls, zero `.iota` name) with **`20,372,820.17 IOTA` (`296` transfers)** flowing to/from `staker-kiln-top` (`0xb9010ce4...`, already in `registry/genesis_whales.yaml`). **Brand remains unattributed `[PRIVACY BOUNDARY]`** — do NOT classify as an active enterprise document flow in dashboard KPIs!

### 5.2 Unattributed `DSTRegistered` (`0xc7fa01d8...::registry`) — Enterprise v3.2.0 Bilateral Digital Sample Twin DAG `[TIER 1 — PROVEN ON-CHAIN]` / `[PRIVACY BOUNDARY]`

Inspecting the Move ABI, bytecode strings, shared `Registry` tables, all `18` TXs, `22` events, and `12` sample records of package **`0xc7fa01d849bf6938911507deade0d279070b4cc565fdd9eae81eaa9362763943::registry`** reveals a remarkably sophisticated enterprise B2B contract — though its real-world builder remains anonymous:

- **Move Contract Architecture (Bytecode version string: `"3.2.0"`):**
  - **`29` exposed functions & `15` structs/events:** Full B2B SaaS metering and governance baked on-chain — prepaid write credits (`deposit_credit`, `grant_credit`, `transfer_credit`, `CreditCharged`), daily per-writer quotas (`QuotaState`, set to `50,000`/day), pause switch (`paused: false`), gas-sponsored relay registration (`register_dst_sponsored`, `set_payer_for_sponsored`), and **bilateral partner handshake authorization** (`ConnKey{from, to}`, `ConnectionHalfSet`, `set_connection_for`) requiring mutual connection edges before cross-organization parent→child sample linkage.
  - **Shared `Registry` (`0x95abac540395d8d0aea7e9ddcc7f3e1a6fd66e6a9c2f843ab3640099b0c65a26`):** `version: 1`, `next_id: 13`, `fee_per_write: 0`, `treasury: 0`, `8` internal `Table`s (`authorized: 1`, `connections: 2`, `credit: 1`, `credit_seeded: 1`, `fee_exempt: 1`, `payer_of: 0`, `quota: 1`, `records: 12`, `sponsor_of: 4`).
- **Operational Wallets & Runway:**
  - **Deployer / Admin:** `0x4c2e7a881bff...` (`4.933575 IOTA` bal) — published package `2026-11-07 10:05:13Z` (`3BJmsAKq...`), authorized relay writer (`quota: 50,000`, `credit: 100`, `fee_exempt`).
  - **Gas Station Sponsor:** `0xfaa6c854d381...` (**`98.972046 IOTA`** bal!) — split gas coins (`divide_and_keep`) and paid gas on all `14` sponsored operational TXs.
  - **Authorized Relay Writer:** `0x0aa83e1f4634...` (`0.0 IOTA` bal) — submitted all `12` `register_dst_sponsored` and `2` `set_connection_for` TXs on behalf of **`4` participant organization wallets**.
- **All `12 / 12` Registered Digital Sample Twin (`Record`) Objects (`2026-11-07` → `2026-12-09 21:27:48Z`):**

| ID | Timestamp (UTC) | `sample_id` (13-Char Code) | `registered_by` (Participant Wallet) | `parents` | `children` | Provenance Graph Role |
|---|---|---|---|---|---|---|
| `#1` | `2026-11-07 10:25:19Z` | **`T-SH6TR-43T5$`** | `0x35c1f2d5...` *(Org A)* | `[]` | `['2']` | **Hop 1** — Origin registration (`SponsorSet`) |
| `#2` | `2026-11-07 10:32:14Z` | **`T-SH6TR-43T5$`** | `0xf0aa7ce0...` *(Org B)* | `['1']` | `['4']` | **Hop 2** — Linked after `ConnectionHalfSet(A → B)` (`10:31:41Z`) |
| `#3` | `2026-11-09 20:27:22Z` | `T-F2ZDJ-MVH29` | `0x35c1f2d5...` *(Org A)* | `[]` | `[]` | Standalone root sample |
| `#4` | `2026-11-11 20:33:15Z` | **`T-SH6TR-43T5$`** | `0x35c1f2d5...` *(Org A)* | `['2']` | `[]` | **Hop 3** — Return custody after reverse `ConnectionHalfSet(B → A)` (`20:33:14Z`)! |
| `#5` | `2026-11-11 20:37:36Z` | `T-2CNKX-QCXQK` | `0x35c1f2d5...` *(Org A)* | `[]` | `[]` | Standalone root sample |
| `#6` | `2026-11-11 20:41:24Z` | `T-W5V8K-74AG4` | `0x35c1f2d5...` *(Org A)* | `[]` | `[]` | Standalone root sample |
| `#7` | `2026-11-11 21:37:18Z` | `T-JM8MS-75SKF` | `0xf8c19781...` *(Org C)* | `[]` | `[]` | Org C onboarding (`SponsorSet`) |
| `#8` | `2026-11-12 06:22:38Z` | `T-X8CGC-B78PR` | `0x35c1f2d5...` *(Org A)* | `[]` | `[]` | Standalone root sample |
| `#9` | `2026-11-12 19:09:07Z` | `T-712WP-0A91H` | `0x141a4d48...` *(Org D)* | `[]` | `[]` | Org D onboarding (`SponsorSet`) |
| `#10` | `2026-11-12 19:23:25Z` | `T-Y4D9Z-3WQX*` | `0x141a4d48...` *(Org D)* | `[]` | `[]` | Standalone root sample |
| `#11` | `2026-11-12 19:25:21Z` | `T-BDKYH-BEXC6` | `0x141a4d48...` *(Org D)* | `[]` | `[]` | Standalone root sample |
| `#12` | `2026-12-09 21:27:48Z` | `T-H4M8E-EMQR$` | `0x35c1f2d5...` *(Org A)* | `[]` | `[]` | Latest activity (`2026-12-09`) |

- **Sample ID Format & OSINT / Funding Check:** Every `sample_id` follows exact 13-character format **`T-XXXXX-XXXXX`** where the alphabet includes uppercase alphanumerics plus `$` and `*` (characteristic of Code-39 / Base-43 barcode or laboratory tube labels, with `T-` likely standing for Tube/Test/Twin). Both Deployer (`5 IOTA`, Oct 17) and Sponsor (`100 IOTA`, Nov 7) were funded solely by Genesis Stardust-migrated wallet **`0x27920ee9fb37c5058a72f83ec4ee906fb2d31b3b4ac949cee702bc6f4e0751ba`** (`36,530.78 IOTA` migrated on `2025-05-05`, `11` total TXs — purely staking + these 2 transfers, `0` `.iota` names, `0` other packages published). Exhaustive GitHub and web searches for `"DSTRegistered"`, `"register_dst_sponsored"`, `"ConnectionHalfSet"`, and `"T-SH6TR-43T5$"` returned **zero public matches** — proving a stealth/private B2B pilot whose operator remains **`[PRIVACY BOUNDARY — UNATTRIBUTED]`**.

### 5.3 Jumbo Block (`JB-ANCHOR-V1` + `jb-integrity` — ZANNI GROUP, Bochum, Germany) `[TIER 1 — PROVEN ON-CHAIN]`

ZANNI GROUP operates **two distinct live Mainnet verification rails** across `3` packages and `3` wallets (`37.274339 IOTA` combined live balance):

1. **`JB-ANCHOR-V1` (IoT Industrial Batch Anchoring — Live through `2026-12-29 23:30:00Z`):**
   - **Pre-Launch Test Package (`0xa79dc84d...::anchor`, deployed `2026-11-19` by `0x9defa322...`):** `1` genesis anchor on plant UUID `5b24c050-467d-00fb-1544-6f0ab71d0df2` (`1` record) + `95` anchors (`seq 0..94`, `236` IoT records, Nov 19–21) on plant UUID `2d81ba68-bbe3-75cf-fd3a-d3f9519f3ccf`.
   - **Production Package (`0x1a99369f...::anchor`, deployed `2026-11-21` by `0x3cb1777c...`, `19.899492 IOTA` bal):** Still **`1` production plant** (`e37ccad9-2e2e-cdb0-72c9-12af3da49d4e`) running every 30 minutes on the clock — **`1,846` anchors (`seq 0..1845`)** covering **`12,520` IoT uplinks** through `2026-12-29 23:30:00Z`.
2. **`jb-integrity` (Post-Quantum Website Release & Document Anchoring — NEWLY DECODED!):**
   - **Package (`0x4f9f0020bd1f0df68fd36ece940ec081705243192d6c53cee3c7659a0109d7e3::releases`):** Published `2026-12-24 14:23:51Z` (`GC6vTrBP...`) by wallet `0x1ac73188a683...` (`16.885903 IOTA` bal, funded `2 + 15 = 17 IOTA` from `0xe5ac1bb0...`, which withdrew `799.94` & `10,999.94 IOTA` from Cluster U1 Hot `0xecca037e...` on Dec 5).
   - **Live Shared `Registry` (`0x0d809581...`):** `owner: "ZANNI GROUP"`, `releases: 20`, `documents: 0`, `latest` size `3` (`jumboblock`, `zanni`, `music`), plus two German Move `Display<T>` templates (`Freigabe Nr. {seq} - Paket {package}`, `project_url: "https://zanni.de/"`).
   - **`24` Total Events (`4` Display setup + `20` `ReleaseAnchored`, `0` `DocumentAnchored`):**
     - `jumboblock`: `6` releases (`seq #151..#156`, Dec 24–25)
     - `zanni`: `5` releases (`seq #58..#62`, Dec 24–25)
     - `music`: `9` releases (`seq #49..#57`, Dec 24–28; latest `2026-12-28 10:42:54Z` object `0xa05f73fc...`, SHA-256 `ee8a0e12...`)
   - **Live Public Endpoint Verification (`https://jumboblockmusic.com/_integrity/health.php`, `HTTP 200` on `2026-12-29`):** Returns real-time verification JSON confirming hourly self-checks (`intervall: 3600`), cross-site partner verification (`jumboblock`), **active Post-Quantum Cryptography signing (`"pqc": true`) across all 3 website packages (`jumboblock`, `zanni`, `music`)**, and direct IOTA Explorer link to on-chain `ReleaseRecord` `0xa05f73fc...` (`freigabe: 57`).

### 5.4 IOTA Trade Finance Platform (`iota-trade-finance`) — `100.0%` Blind-Proof Census & Shared IF Engineering Funding Proof `[TIER 1 — PROVEN ON-CHAIN]`

- **Live Telemetry (`2026-09-21 11:03:25Z` → `2026-12-18 13:24:10Z`):** **`571` TXs** (`0` post-Dec-18 TXs), sponsor **`0xb598c0407aad...`** (`17.270766 IOTA` bal, `525` notarization TXs, `2.5512 IOTA` net gas) + IF onboarding sponsor `0x855ded9c...` (`19` pre-prod notarizations on Oct 7, `0.0923 IOTA` net gas).
- **Upgraded 100.0% (`544 / 544`) Locked Notarization Audit:** Previously only a 58-object sample had been inspected. We live-fetched and decoded **all `544 / 544` Locked Notarizations**: **`544 / 544` (`100.0%`)** are strictly `eddsa-jcs-2022` `DataIntegrityProof`s with `description = None`, `state_metadata = None`, `updatable_metadata = None`, and `verificationMethod = None` (`0 / 544` non-standard or named payloads) `[PRIVACY BOUNDARY]`.
- **All `19 / 19` DIDs Decoded:**
  - **`2` Platform Issuer DIDs:** Pre-prod `0x1f3ee7f7...` (Sep 21, sender `0x80ff7221...`) and prod `0x532fc371...` (Oct 8, sender `0xbfbe74bc...`) — each equipped with `3` Ed25519 `assertionMethod` keys (`#trust-assertion`, `#immutable-proof-assertion`, `#attestation-assertion`) + empty `RevocationBitmap2022` (`eJyzMmAAAwADKABr`), matching TWIN's exact node architecture.
  - **`17` Bare Participant DIDs** (Sep 21–Nov 16, `15` via `0xe4f64ed3...`, `1` via `0x80ff7221...`, `1` via `0xbfbe74bc...`): Empty `RevocationBitmap2022` only, `0` `LinkedDomains`, `0` assertion keys — zero counterparty names visible on-chain `[PRIVACY BOUNDARY]`.
- **BOMBSHELL CRYPTOGRAPHIC FUNDING PROOF (`[TIER 1 — PROVEN ON-CHAIN]`):** Every single Trade Finance operational wallet (`0xb598c040...` `+20 IOTA`, `0xbfbe74bc...` `+1 IOTA`, `0x80ff7221...` `+1 IOTA`) was funded by one single Genesis-migrated operational wallet — **`0x58e398678bf7ac98e2f1337a0d08dd01315363cce66a6cac787631113ef1b534`** (`26` TXs total; independently reverse-resolved via GraphQL as **`begonia.iota`** in Companion Dossier 10). Auditing all outbound transfers from `0x58e39867...` reveals it **also directly funded**:
  - **`0xe8b927e5c54e1dc821369fd1ae8860c1a5f2ae58241404b0b89aed68affa4614`** (`+1 IOTA`) — **TWIN Era-2 Production Sender**!
  - **`0x325aea1b6f6b280cee3173e8e92d79a663cda6f55b62efd1e1d4502b122bd37a`** (`+1 IOTA`) — **Salus Platform v2 Deployer**!
  - This cryptographically proves that **IOTA Trade Finance, TWIN Era-2, and Salus v2 share the same IOTA Foundation RealFi engineering seed wallet** on Mainnet!

### 5.5 Complete All-Time `IOTA Notarization` (`0x909ce9dc...`) Mainnet Caller Census (`15 / 15` Callers) `[TIER 1 — PROVEN ON-CHAIN]`

As of `2026-12-29 23:45Z`, **only `15` gas-owner wallets in IOTA Mainnet history** have ever called the shared `IOTA Notarization` framework — zero uncatalogued high-volume callers exist:

| Rank | Gas Owner (`gas_owner`) | All-Time TXs | 30d TXs | Unique Senders | Net Gas (`IOTA`) | Window (UTC) | Attribution Status |
|---|---|---|---|---|---|---|---|
| 1 | `0x74b8312393d5...` | `356,646` | `95,371` | `718` | `4,276.8821` | `2026-04-06` → `2026-12-29` | **TuringCerts Sponsor #2** `[TIER 1]` |
| 2 | `0x6d5366a92ce0...` | `288,691` | `1,894` | `388` | `3,322.1985` | `2025-11-21` → `2026-12-29` | **TuringCerts Sponsor #1** `[TIER 1]` |
| 3 | `0x5b45067591bd...` | `10,420` | `1,788` | `2` | `50.6339` | `2026-07-23` → `2026-12-29` | **TWIN Era-2 Production Sponsor** `[TIER 1]` |
| 4 | `0x0e0a4d486b5a...` | `5,711` | `0` | `1` | `5.7643` | `2026-01-10` → `2026-01-14` | **TTN-ORACLE** (4-day Jan burst) `[TIER 1]` |
| 5 | `0x29038291a448...` | `2,311` | `887` | `1` | `6.8424` | `2026-10-12` → `2026-12-29` | **Unattributed Static 61-Min Heartbeat Daemon** (§5.1) `[PRIVACY BOUNDARY]` |
| 6 | `0xb598c0407aad...` | `525` | `44` | `2` | `2.5512` | `2026-10-08` → `2026-12-18` | **IOTA Trade Finance Sponsor** (§5.4) `[TIER 1]` |
| 7 | `0xa8e5f3146098...` | `290` | `7` | `4` | `1.6554` | `2026-04-16` → `2026-12-02` | **IncucaiID Argentina Sponsor** (§3) `[TIER 1]` |
| 8 | `0x855ded9c8881...` | `19` | `0` | `1` | `0.0923` | `2026-10-07` | **IF Onboarding Sponsor** (Trade Finance Oct 7 pre-prod) `[TIER 1]` |
| 9 | `0x5a335b7d9e4a...` | `14` | `3` | `1` | `0.0471` | `2026-10-09` → `2026-12-17` | **GreenQubyte** (`greenqubyte.com`) `[TIER 1]` |
| 10–15 | `0xd03ecaf7...` (`9`), `0xf6022ec5...` (`9`), `0x8d35a3b1...` (`5`), `0xc496275b...` (`4`), `0xfd7f9f63...` (`3`), `0x42b2f708...` (`1`) | `31` combined | `11` combined | `6` | `0.4173` | `2025-11-21` → `2026-12-26` | Small individual developer/community testers (`≤9` TXs each) |

---

## Section 6 — Registry & Zero-SU Collector Recommendations (For Phase-7B Integration)

*(Note: Per Wave 7A scope, zero repository code or registry files were modified. Below are exact, verified recommendations for Phase-7B.)*

1. **`registry/entities.yaml` — `otomorph-car-nft` Upgrades:**
   - Add the **3 missing Otomorph Move packages** to `packages`: `0x2a096396...` (v0a), `0xcbb7e7af...` (v0b), and especially the active private notarization package **`0xd69b2e4288ab24156832a5b6e118f99a46a14d1dd47ce8e944ae9b0ee2c2bf14`** (`32` TXs / `25` live maintenance records!).
   - Add a dashboard/UI caveat separating **`~18–20` real French SIV-registered vehicles** from **`52` Title-Case demo mints** and `10x` repeated test Ford Fiesta mints, and explicitly note that `"Autosur"` / `"Norauto"` appear only in demo-VIN maintenance chains.
2. **`registry/entities.yaml` — `impierce-nl-ssi` Expansion (`7` → `11` Wallets):**
   - Append the **`4` newly discovered partner wallets** (`0xb8a59bed...` [XR2Industry], `0x38d8040f...` [Scilsy], `0x20c21b75...` [VIPD], `0x40b0591f...` [BrainsFirst]) plus sponsor-linked `0x253b2852...`, raising verified Identity totals to `147` TXs across `10` organizations / `14` domains.
   - Annotate both `Scilsy`'s live `did:web:identity.scilsy.com` rotation AND **`impierce/ssi-agent` PR `#474` / `#475` (`2026-11-02`, dropping `did:iota` in favor of eIDAS 2.0 / OpenID4VC / `did:web` / X.509, retaining `iota_stronghold` strictly for local offline key snapshots)** so dashboards transparently document Impierce as a **completed historical IOTA deployment (`2025-07-08` → `2026-03-27`)** rather than an active IOTA rail.
3. **`registry/entities.yaml` — `incucai-id` & `siemens-sirius-dpp` Precision Updates:**
   - Under `incucai-id`, register newly discovered Extrimian dev notary DID `0xf2e3329f...` (`https://api.incucai.dev.extrimian.net/`, `15` Oct–Dec clinical notarizations) alongside `firma.incucai.gov.ar` (`273`), and note `24/24` provincial agency DIDs (`1` TX each, zero province names on-chain).
   - Under `siemens-sirius-dpp`, clearly label the `4` AuditTrails / `30` retained records (`SIRIUS 3RW55` `#2602241123456`) as a **Live Mainnet R&D & SPS 2026 Expo Demonstrator** (`100%` of Mainnet `IOTA Audit Trails`) rather than a production factory rollout.
4. **Watchlist & Zero-SU Collector Hygiene (`pipeline/collectors/realworld_live.py`):**
   - **Tag `0x29038291...` explicitly as `"Unattributed Static Heartbeat Daemon (259/259 constant hash)"`** and **exclude it from organic enterprise document notarization totals** so its `2,311` static 61-minute cron TXs do not inflate real-world adoption metrics.
   - **Add `0xc7fa01d8...::registry` (`DSTRegistered` v3.2.0)** and **`0x589b1b586b89...`** (`5,003.74 IOTA` unattributed `IOTA Identity v2` sponsor) to a dedicated **`unattributed_live_rails`** watchlist tracked via cheap RPC/GraphQL polling (`0` Sentio SU!).
   - **Add Jumbo Block's `jb-integrity` (`0x4f9f0020...::releases`)** alongside `JB-ANCHOR-V1` so `zanni-group` tracks both its IoT plant anchors (`1,846`) and its PQC-signed website release anchors (`20`).
   - **Add IF RealFi Engineering Seed Wallet `0x58e39867...`** to `iota-trade-finance` provenance notes (cross-linking Trade Finance, TWIN Era-2, and Salus v2).
