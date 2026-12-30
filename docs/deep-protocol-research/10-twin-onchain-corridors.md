# Deep On-Chain Forensic Dossier 10 — TWIN Mainnet Attribution, Payload Evolution, Funding Graph & Corridor Signatures

**Compiled:** `2026-12-29` (Live Mainnet Queries through `2026-12-29 23:40 UTC`; Complete-UTC-Day Statistical Window: `2026-01-16` → `2026-12-28`)  
**Author:** `twin-onchain-forensics` (Dedicated TWIN Mainnet On-Chain Forensics Hunter)  
**Data Sources:** Live read-only IOTA Mainnet JSON-RPC (`https://api.mainnet.iota.cafe`, direct public node queries at zero database compute cost), IOTA Mainnet GraphQL (`https://graphql.mainnet.iota.cafe`, structured ledger lookup interface), and Sentio ClickHouse SQL (`iota.transactions`, `iota.move_calls`, `iota.object_changes`, `iota.balance_changes`, `iota.events`, full Genesis-to-present indexed history).  
**Companion Dossier:** [11-twin-specs-and-corridors.md](file:///C:/Users/zesch/.t3/projects/iota-analyzer/docs/deep-protocol-research/11-twin-specs-and-corridors.md) (open-source TWIN specifications, Move contract repos, and off-chain corridor documentation).

> **Plain-English Glossary of Technical Terms Used in This Dossier**
> - **Move Package / ABI (Application Binary Interface):** A smart contract deployed on IOTA Mainnet; its ABI is the public list of data structures and callable functions stored inside the contract.
> - **JSON-RPC & GraphQL:** Free, read-only programming interfaces (`api.mainnet.iota.cafe` and `graphql.mainnet.iota.cafe`) that read live objects, balances, and `.iota` names directly from an IOTA network node.
> - **Sentio SQL (Structured Query Language):** An analytical database indexing every IOTA Mainnet transaction since Genesis (`2025-05-05`) so we can run exact full-history counts, timestamps, and funding traces.
> - **Gas Sponsorship ("Gasless" Transactions):** A setup where a central Gas Station wallet pays the small network fee (in `IOTA`) on behalf of trade servers, so exporters and border agencies never need to buy or hold tokens.
> - **DID (Decentralized Identifier) & `RevocationBitmap2022`:** A tamper-proof W3C digital identity stored on IOTA (`did:iota:0x...`). A `RevocationBitmap2022` is a compressed bit-list (stored in `RoaringBitmap` format, a compact way to represent integer sets) that lets an issuer instantly revoke a compromised certificate without deleting historical proofs.
> - **AIG (`AuditableItemGraph`) Vertex & Changeset:** In TWIN's architecture, a physical trade consignment is tracked as a graph node ("vertex") whose updates (attaching a certificate, invoice, or border status) each generate a cryptographically signed "changeset" hash anchored on-chain.
> - **DST (Daylight Saving Time) & Timezones:** `UTC` is Coordinated Universal Time. **Kenya, Uganda, and Tanzania** stay on fixed East Africa Time (`EAT = UTC+3`) all year with **zero clock changes**. **Poland, the Netherlands, and Central Europe** shift between Winter (`CET = UTC+1`) and Summer (`CEST = UTC+2`) on the last Sundays of March (`2026-03-29`) and October (`2026-10-25`); the **United Kingdom** shifts on the exact same two dates between `GMT (UTC+0)` and `BST (UTC+1)`.
> - **Statistical Tests (`Mann-Whitney U`, `p-value`, `Z-score`, `Permutation Test`):** Standard mathematical tests measuring whether an observed drop or time shift could happen by random chance. A `p-value` below `0.01` means less than a `1%` chance of occurring randomly; a `Z-score` measures how many standard deviations a day sits below (`-`) or above (`+`) normal peer weekdays.
> - **Native Unit Invariant:** Every native IOTA token quantity in this report is expressed strictly in whole **`IOTA`** (`1 IOTA = 1,000,000,000` raw on-chain base units).

---

## Proof-Discipline Legend

Every single claim in this dossier carries an explicit epistemic tag separating hard cryptographic facts from statistical corridor signatures and off-chain privacy boundaries:

| Tag | Forensic Meaning |
|---|---|
| **`[TIER 1 — PROVEN ON-CHAIN]`** | Directly and cryptographically observable in live IOTA Mainnet Move objects, DID documents, transaction inputs, package upgrades, balance transfers, or indexed full-history ledger tables. |
| **`[TIER 2 — CORRELATED ON-CHAIN SIGNATURE]`** | Quantified statistical pattern in on-chain timestamps (DST clock shifts, 5-minute cron ticks, multi-country public-holiday dropouts, or consignment burst histograms) cross-matched against documented corridors — always accompanied by exact sample sizes (`n`), dates, `Z-scores`, and `p-values`. |
| **`[PRIVACY BOUNDARY]`** | Commercial, customs, or counterparty data that TWIN intentionally hashes or keeps off-chain and that **mathematically cannot be read** from IOTA Mainnet. |

---

## Executive Summary — Six Major Breakthroughs Beyond the Existing Baseline

Earlier research ([05-realworld-enterprise-dpp-iot.md](file:///C:/Users/zesch/.t3/projects/iota-analyzer/docs/deep-protocol-research/05-realworld-enterprise-dpp-iot.md)) established TWIN's headline volume (`16,600` snapshot TXs), `97.6%` weekday Era-2 rhythm, `70` Dec 24 DIDs, and blind Era-2 JSON envelopes. Exhaustive live decoding across **all `18,457` active-sponsor TXs**, **all `726` legacy-sponsor TXs**, **all `150` TWIN DIDs**, **all `340` early Era-1 `ImmutableProof` objects**, and **all `16,232` complete-day 2026 production timestamps** produced **six major discoveries that fundamentally upgrade — and in one critical respect overturn — the previous understanding of TWIN on IOTA Mainnet**:

1. **OVERTHROW OF THE "PURE KENYA CLOCK" ASSUMPTION — THE ENTIRE TWIN PRODUCTION CLOCK OBEYS EUROPEAN DAYLIGHT SAVING TIME TO THE EXACT DAY AND MINUTE (`MW z = -18.37, p < 10^{-74}`!) `[TIER 2 — CORRELATED ON-CHAIN SIGNATURE]`:**
   - Earlier analyses inspecting only Summer/Autumn Era-2 hours saw a `06:00–11:00 UTC` peak and assumed it matched Kenyan business hours (`09:00–14:00 EAT`). Testing across **both 2026 European DST transitions** (`2026-03-29` Spring Forward and `2026-10-25` Autumn Fall Back) **mathematically refutes** a pure unshifted Kenya (`UTC+3`, no DST) origin for the dominant production stream (`0xe8b927e5...`):
   - **On Sunday `2026-10-25`, the entire 24-hour clock stepped forward by exactly `+1.000 hour` in UTC overnight:**
     - `01:01 UTC` (`309` Summer TXs = `4.99%`) dropped to **`0` TXs (`0.00%`)** for the rest of the year while **`02:01 UTC`** instantly turned on (`165/171` TXs at exact minute `:01`)!
     - `04:01 UTC` (`145` Summer TXs) moved to **`05:01 UTC`** (`100/100` TXs at exact minute `:01`)!
     - `18:01 UTC` (`353` Summer TXs = `5.70%`) dropped to `0.28%` while **`19:01 UTC`** jumped from `0.34%` to `5.13%`!
     - `22:01 UTC` (`431` Summer TXs = `6.07%`) moved to **`23:01 UTC`** (`5.64%`, `205/271` at `:01` = **exact `00:01` midnight `CET/CEST`!**)!
     - **Even excluding all overnight batch hours**, daytime human office hours (`06:00–16:59 UTC`) shifted **`+1.153 hours`** later in Era-2 Winter (`n = 7,560`, **`MW z = -18.374`, `p < 10^{-74}`**) and **`-0.728 hours`** earlier on Era-1 Spring Forward (`n = 4,167`, **`MW z = -8.379`, `p < 10^{-16}`**)! For `5–6`-document consignment packs (`5,298` Era-2 TXs), Summer-vs-Winter 24h cross-correlation is **`r = 0.9030` at `lag +1h`** vs. **`r = 0.1626` at `lag 0h`** (Kenya no-DST)!
2. **MULTI-COUNTRY HOLIDAY DROPOUT KNOCKOUT — POLAND SCORES `7 FOR 7` (`-80.8%` MEAN DROP, `perm_p = 0.00001`), WHILE KENYA MASHUJAA DAY (`+26.6%`), UK SUMMER BANK HOLIDAY (`+35.9%`), AND DUTCH KING'S DAY (`0.0%`) DO NOT DROP `[TIER 2 — CORRELATED ON-CHAIN SIGNATURE]`:**
   - Cleaning out all three technical upgrade/cutover windows (`Mar 25–26`, `May 26–Jun 2`, `Jul 21–22`), **every single Polish statutory weekday holiday in 2026** dropped sharply (`Apr 6` `-72.2%`, `May 1` `-87.5%`, `Jun 4` `-68.2%`, `Aug 14` Polish Assumption comp-day `-82.0%`, **100%-unconfounded `Nov 11` Poland Independence Day `-60.5%` / daytime `07h–14h` `-91%` (`z = -3.33`)**, **100%-unconfounded `Dec 24` Polish Wigilia statutory holiday `-95.3%` (`z = -2.46`)**, `Dec 25` `-100%`). On Poland-strictly-exclusive holidays (`n = 4`, zero overlap with UK, Kenya, or Netherlands): **`-76.5%` drop (`MW p = 0.00067`, `perm_p = 0.00015`)**!
   - Meanwhile, **Kenya Mashujaa Day (`Oct 20`) ran `+26.6%` ABOVE normal (`112` vs `88.5` median)**, **UK Summer Bank Holiday (`Aug 31`) ran `+35.9%` ABOVE normal (`87` vs `64.0`)**, **Dutch King's Day (`Apr 27`) was `100.0%` normal (`18` vs `18`)**, and **NL/German/EU Ascension Day (`May 14`) was `97.3%` normal (`36` vs `37`)** — ruling out Germany/NL/Nordics and proving that **`0xe8b927e5...`'s dominant H2 2026 volume matches a European `CET/CEST`–`GMT/BST` corridor (most strongly matching Poland ↔ UK chilled/border trade, ~470–560 consignments/month in Sep–Dec = ~2,000+ consignments)**, while any Kenya ↔ UK/EU traffic multiplexed behind the same node either rides European-scheduled flight/bridge cycles or forms a smaller share of this specific wallet!
3. **ALL `340` EARLY ERA-1 OBJECTS (`2025-12-19` → `2026-02-09`) DECODED LIVE — EXPOSING `3` SIGNER NODE DIDs, `schema.twindev.org` URLs, AND `174` GROUND-TRUTH `aig:<vertex>` CONSIGNMENT LIFECYCLES `[TIER 1 — PROVEN ON-CHAIN]`:**
   - Before TWIN stripped signer metadata for privacy (matching commit `4034336`), all **`340` Regime-1A `StorageItem` objects** (`834–835` bytes each) stored full JSON-LD `ImmutableProof` documents pointing to `https://schema.twindev.org/immutable-proof/`, containing **exact `proof.verificationMethod` signer DIDs** and **`proofObjectId` (`aig:<vertex_id>:changeset:<changeset_id>`)**!
   - This **cryptographically proves** that pre-rotation sender `0xfbf87d8a...` (`140` TXs, Jan 16–28) and main production sender `0xe8b927e5...` (`194` Regime-1A TXs + `15,936` subsequent proofs) are **the exact same TWIN production node**, signing with the **exact same Master Node DID `did:iota:0xc5c970c0d5ca7653c9e281dccade07ce739d15a525efc3c29c1bd1987b19e0d7#immutable-proof-assertion`**!
   - Walking all `340` `aig` IDs recovers **174 unique physical consignment vertices** (`mean 1.95` changesets/vertex; `44` multi-changeset consignments spanning **`median 3.27 days`**, `P90 = 10.87 days`, `max = 13.24 days`, up to `12` updates on a single consignment!).
4. **100.00% MATHEMATICAL PRIVACY PROOF ACROSS ALL `10,420` ERA-2 NOTARIZATIONS + DISCOVERY OF A NEW ERA-2 TWIN NODE (`0x64d3389c...`) `[TIER 1 — PROVEN ON-CHAIN]`:**
   - Storage-cost fingerprinting across **every single one of all `10,420` Era-2 notarizations** (`10,415` by `0xe8b927e5...` + **`5` newly discovered proofs by `0x64d3389c...` on `2026-11-11`**) proves that **100.00% (`10,420 / 10,420`)** occupy **strictly two storage-cost values (`0.0048412 IOTA` = `292` bytes [`80.22%`] and `0.0048336 IOTA` = `291` bytes [`19.78%`])** — the exact 1-byte Base58btc length variation of a 64-byte Ed25519 signature (`88` vs `87` chars)! Zero Era-2 proofs contain `description`, `state_metadata`, `updatable_metadata`, `verificationMethod`, or a single byte of commercial PII. Median off-chain signing-to-L1 finality latency across 75 sampled proofs is **`1.983 seconds`** (`min 1.005s`, `P90 2.382s`).
5. **100% CENSUS OF ALL `150` TWIN DIDs (`2025-07` → `2026-12-24`) `[TIER 1 — PROVEN ON-CHAIN]`:**
   - Beyond the `70` Dec 24 DIDs, TWIN created **`80` earlier DIDs** across 6 waves — including a **`16`-wallet genesis onboarding wave on `2025-12-09`**, **`13` production node/issuer DIDs** with embedded `#immutable-proof-assertion` and `#attestation-assertion` keys (3 of which also carry `#trust-assertion`, marking **3 full TWIN Trust-Anchor Nodes**: `0xb4cea531...` Dec 2025, `0xc5c970c0...` Jan 2026 Prod Node, and **`0x930763ae...` Nov 10, 2026 New Era-2 Node `0x64d3389c...`**!). All **`147/150`** `RevocationBitmap2022` services decompress to `3a30000000000000` (**`0` revoked credentials**), `0/150` have `alsoKnownAs`, and **`0/119` production DIDs expose `LinkedDomains`** (`3` July 2025 SDK tests used `https://example.com/service`).
6. **CRYPTOGRAPHIC FUNDING GRAPH LINKS TWIN DIRECTLY TO IOTA FOUNDATION VESTING VAULT #1, SALUS v1, SALUS v2, AND IOTA TRADE FINANCE (`begonia.iota`) `[TIER 1 — PROVEN ON-CHAIN]`:**
   - **`96.2%` (`1,000 / 1,040 IOTA`)** of TWIN's active Gas Station (`0x5b450675...`, current balance `942.639276 IOTA` across `7,477` split coins) was funded on `2026-07-03` by **`0xda5ccc01b0fe...`**, which received `4.30M IOTA` directly from **IOTA Foundation Vesting Vault #1 (`0x1f84eae76c22...`)**.
   - TWIN's Gas Station was initially bootstrapped with `10 IOTA` on `2025-11-14` by **`0xd7930fdf4595...`** — whose **only other outflow on Mainnet** was **`10 IOTA` to Salus Platform v1's Gas Sponsor (`0xfe9ab252696c...`)** on `2025-09-25`!
   - TWIN's production proof sender (`0xe8b927e5...`) received `1 IOTA` on `2026-07-23` from **`0x58e398678bf7...` (`begonia.iota`, verified live via GraphQL)** — the **exact same operator wallet** that funded **IOTA Trade Finance Platform's Gas Sponsor (`0xb598c040...`, `+20 IOTA` Oct 7) & Prod Node (`0xbfbe74bc...`, `+1 IOTA` Oct 8)** AND **Salus v2's Deployer (`0x325aea1b...`, `+1 IOTA` Nov 11)**!

---

## 1. Complete Package, Wallet, Sponsor, Event & Funding Graph `[TIER 1 — PROVEN ON-CHAIN]`

### 1.1 Complete Mainnet Package Inventory (`13` Registered Era-1 + `43` Early TWIN SDK `::nft` Packages + `3` Era-2 Shared-Rail Packages)

A global scan of `iota.move_calls` and `iota.object_changes` (`type = 'published'`) across all of IOTA Mainnet confirms that **zero unregistered `verifiable_storage` packages exist outside TWIN's `13` known packages** (the only other `module LIKE '%twin%'` hits on Mainnet belong strictly to ObjectID's unrelated `oid_twin` packages `0x9c0bba22...` / `0x0a792a28...`, excluded cleanly). However, auditing all publish transactions from TWIN's wallets uncovered **`43` early TWIN SDK `::nft` packages** (`July 10 – May 7, 2026`) plus **`10` on-chain Move upgrade transactions** executed by `0x164625aaa0...` (`Mar 10 – May 8, 2026`):

| Era & Package Role | Package ID | Publish / Upgrade UTC | Publisher / Sponsor | Active TXs (Success) | Functions / ABI Summary |
|---|---|---|---|---:|---|
| **Pre-Era-1 SDK `::nft` Suite (`43` pkgs + `1` upgrade)** | `0x471ac7b2...` .. `0x98da1c55...` (top active: `0x06fa09d9...` `509` TXs, `0x9177e8cd...` `197` TXs, `0x58f7104b...` `68` TXs) | `2025-07-10` → `2026-05-07` | `0x278f2a12` (`17`), `0xb83948c6` (`13`), `0x164625aa` (`13` + `1` upg) | **`~1,000+`** *(SDK QA)* | Early TWIN NFT connector integration tests (`"Complex NFT"`, `"https://example.com/nft.png"`). Explains `80%` of legacy sponsor `0x278f2a12`'s `726` TXs! |
| **Era-1 Genesis (`genesis`)** | `0x90cb202216d3000f75b1ec990740ee5969ee8e03adf54c0a0fe3df6ac8f60155` | `2025-07-28 07:42:44` | `0x164625aa` (self-paid) | `0` calls (`1` pub) | Original `verifiable_storage`: `StorageItem`, `StorageCreated`, `StorageUpdated`; `store/update/delete_data`. |
| **Era-1 Dev Sandbox (`alt1`)** | `0x9c3dd66dcd05d86ac1b9485fdcc912dd3ef63447c86ad7af94709b77ba552909` | `2025-07-28 11:06:06` | `0x164625aa` (self-paid) | **`165`** (`117` store, `28` update, `20` delete) | Same genesis ABI; Jul 28–Aug 25, 2025 SDK tests (`"Hello, IOTA Verifiable Storage!"`, `"Gas station verifiable storage item"`, plus `syncPointers`). |
| **Era-1 Production Lineage `v1`** | `0xf9510519dfc1cf035a0ee8a2f9bdb770d9eba3f49fb519cf406214d27372cc13` | `2025-09-26 10:54:09` | `0x164625aa` (self-paid) | **`2,964`** (`store_data`, `2025-12-19` → `2026-05-25`) | Adds `MigrationState`, `UpgradeCapRegistry`, `get_version`, `get_item_version`. Powered Regimes 1A, 1B, and early 1C! |
| **Era-1 Upgrade Lineage `v2–v8` (`7` upgrades)** | `v2` `0x5a308b6b` (`Mar 10`), `v3` `0xb9f1d3cc` (`Mar 16`), `v4` `0xefffb30f` (`Mar 17`), `v5` `0xf2643f57`, `v6` `0x6d318275`, `v7` `0x94f7be41`, `v8` `0x4c8bcef8` (all 4 on `May 8 06:33–06:47`) | `2026-03-10` → `2026-05-08` | `0x164625aa` (`authorize_upgrade` + `commit_upgrade`) | `0` direct calls | Intermediate contract upgrades leading to `v9` (`5` rapid upgrades in 16 minutes on `2026-05-08 06:33–06:49 UTC`). |
| **Era-1 Production Lineage `v9`** | `0x656f3f34082f1250ddd1cf4beb1437f97abb8689f723e6752527c9f98a56f51b` | `2026-05-08 06:49:23` | `0x164625aa` (upgrade TX `2JrDqxKt...`) | **`2,905`** (`store_data`, `2026-05-30` → `2026-07-20`) | Final Era-1 production contract (`8` canary TXs by `0x770d9235` + `2,897` prod TXs by `0xe8b927e5`). |
| **Era-1 Staging (`alt2` & `alt3`)** | `alt2` `0x206ca00e...` (`May 7 13:23`), `alt3` `0xca3c5fb7...` (`May 7 13:27` upgrade) | `2026-05-07` | `0x164625aa` (self-paid) | **`2`** (`alt3`: `"mainnet-v2-test"`, `"mainnet-v2-version-check"`) | Dry-run upgrade test executed the day before the `May 8` `v5→v9` production upgrade! |
| **Era-2 Shared Notarization Rail** | `0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3` | `2025-07-01` (IF Deployer `0x56afb2ed...`) | Sponsored by `0x5b450675...` | **`10,420`** (`10,415` `0xe8b927e5` + **`5` `0x64d3389c`**) | `notarization::new_state_from_bytes` + `timelock::none` + `locked_notarization::create<vector<u8>>`. |
| **Era-2 Shared Identity Rail (`v1` & `v2`)** | `v1` `0x84cf5d12...` / `v2` `0x36d0d56a...` | `2025-05-05` / `2025-08-08` (IF Deployer) | Sponsored by `0x5b450675...` (`150` TXs) + Jul 2025 tests | **`150`** sponsored TXs (`119` prod/pre-prod DIDs + `31` Jul–Aug 2025 SDK test DIDs = **`150` unique `Identity` objects**) | `identity::new` + `controller::borrow` / `identity::propose_update` / `controller::put_back`. |

### 1.2 Complete Reconciliation of All TWIN Wallets, Sponsors & Gas Outlay (Strictly in `IOTA`)

Reconciling `data/snapshot.json` (`16,600` TXs) against live full-history Sentio SQL (`2026-12-29`) resolves every single transaction to the exact unit:

| Wallet Address | Verified On-Chain Role | Active Window (UTC) | TXs (Success / Fail) | Comp Burn (`IOTA`) | Net Gas (`IOTA`) | Live RPC Balance (`IOTA`) |
|---|---|---|---:|---:|---:|---:|
| **`0x5b45067591bd332447ec0ff190594060bf461c5619cf3ed933bd13b91d2b6bf3`** | **Active Production Gas Station Sponsor** (`100.0%` success across all `18,457` TXs!) | `2025-11-14` → live `2026-12-29` | **`18,457` / `0`** (`16,439` protocol + `2,018` `pay::divide_and_keep` coin splits) | `18.5070` (`16.4390` proto + `2.0680` splits) | **`97.3607`** (`86.9887` proto + `10.3720` splits) | **`942.639276`** (`7,477` coins!) |
| **`0xe8b927e5c54e1dc821369fd1ae8860c1a5f2ae58241404b0b89aed68affa4614`** | **Primary Production Proof Node** (Era-1 `v1` `2,818` + `v9` `2,897` + Era-2 Notarization `10,415` = `16,130` proofs!) | `2026-01-28` → live `2026-12-29` | **`16,130` / `0`** | `16.1300` | `85.0704` *(paid by `0x5b450675`)* | `1.000000` (`1` untouched coin) |
| **`0xfbf87d8a5b8d29ebce06148e601a2ca381977c1630d57ef0155a0b17868b2d2d`** | **Era-1 Pre-Rotation Key of Same Prod Node** (signed with identical Master DID `0xc5c970c0...`!) | `2026-01-16` → `2026-01-28` | **`140` / `0`** | `0.1400` | `1.6138` *(paid by `0x5b450675`)* | `0.000000` |
| **`0x738b63295e02c6b1f597d0fe12c1812c8a2f85f1e457544230efeb7ce96c1dee`** | **Master Institutional DID Provisioner** (`100` `identity::new` + `23` `propose_update`) | `2025-12-09` → `2026-12-24` | **`123` / `0`** | `0.1230` | `0.1272` *(paid by `0x5b450675`)* | `100.000000` (`1` untouched coin) |
| **`0x64d3389ccefa02adc8455d4d8b9e2416d0d091a51280495c2fff87202337cc60`** | **NEWLY DISCOVERED Secondary Era-2 Node** (`2` DIDs + `3` updates + `5` Era-2 `locked_notarization` proofs!) | `2026-11-10` → `2026-11-11` | **`10` / `0`** | `0.0100` | `0.0089` *(paid by `0x5b450675`)* | `0.000000` |
| **`0xc5499e08c974bedc027ad3a7ed3d3be5fcdccfd778f2b361bebc20c2986bc659`** | **Dec 2025 Genesis Production Node** (`2` DIDs incl. 3-key `0xb4cea531...` + `3` updates + `5` Era-1 `v1` proofs) | `2025-12-09` → `2026-08-13` | **`10` / `0`** | `0.0100` | `0.0708` *(paid by `0x5b450675`)* | `0.099000` |
| **`0x770d923599cd37d891eac7ebdca8ea83b8b192f5035283fe7930d04aaaf1324d`** | **Era-1 `v9` Canary Test Sender** (validating `v9` before `0xe8b927e5` cutover) | `2026-05-30` → `2026-06-02` | **`8` / `0`** | `0.0080` | `0.0483` *(paid by `0x5b450675`)* | `0.000000` |
| **`0xc4c36f432095461931eb00932c3d7be10f707c2d19bec65c5180102274383f40`** | **Nov 15, 2025 Pre-Prod DID Node** (`1` DID `0xac803df7...` + `2` key updates) | `2025-11-15` | **`3` / `0`** | `0.0030` | `-0.0132` *(paid by `0x5b450675`)* | `0.000000` |
| **`0x54407ccaa56ac003b8a7073551430f4b2883111d6e9bb8c1cd7e24c7c8a37618`** | **Jan 14, 2026 Smoke-Test Sender** (`1` Era-1 `v1` proof signed by DID `0xadc707fc...`) | `2026-01-14` | **`1` / `0`** | `0.0010` | `0.0115` *(paid by `0x5b450675`)* | `0.000000` |
| **14 Individual `2025-12-09` DID Wallets** (`0x3c9194...`, `0x43e647...`, `0x53a536...`, `0x5f1f19...`, `0x613496...`, `0x8be9e4...`, `0xa7f902...`, `0xaa9de8...`, `0xae5a9f...`, `0xc3919b...`, `0xd64628...`, `0xe31cf4...`, `0xeba34b...`, `0xff5c35...`) | **Dec 9, 2025 Genesis Participant DID Cohort** (`1` sponsored `identity::new` TX each, `02:03–02:35 UTC`) | `2025-12-09` | **`14` / `0`** | `0.0140` | `0.0513` *(paid by `0x5b450675`)* | `0.000000` *(all 14)* |
| **`0x164625aaa09a1504cd37ba25ab98525cf2e15792f06a12dd378a044a0d719abe`** | **Era-1 Contract Deployer & Upgrader** (`17` publishes, `10` upgrades, `alt1`/`alt3` tests, Jul 2025 `::nft` & DID tests) | `2025-07-11` → `2026-05-08` | **`448` / `4`** *(self-paid)* | `0.4590` | `1.5871` | `105.412932` |
| **`0x278f2a12f9cb6f2c54f6f08bad283c3abc588696fadff6cf9dd88fd20019afeb`** | **Legacy Jul–Aug 2025 SDK Gas Sponsor** (`581` `::nft` QA + `85` `alt1` + `33` publishes + `16` DID tests + `6` splits + `5` misc) | `2025-07-09` → `2025-08-25` | **`718` / `8`** | `0.7260` | `2.3104` | `4.689643` (`49` coins) |
| **`0xb83948c6db006a2d50669ff9fc80eef8a3a958bd3060050865fe9255fa4e5521`** | **Genesis Developer Wallet** (Jul 9–21, 2025 `::nft` & DID SDK tests; funded legacy sponsor `0x278f2a12`) | `2025-07-09` → `2025-07-21` | *covered under `0x278f2a12` + self-paid* | — | — | `8.211475` |

- **Exact Attribution Accounting:** Core TWIN protocol transactions through live `2026-12-29` equal **`16,606` TXs** (`10,420` Era-2 Notarizations + `6,036` Era-1 `verifiable_storage` [`5,869` sponsored by `0x5b450675` + `85` sponsored by `0x278f2a12` + `82` self-paid by `0x164625aa`] + `150` `0x5b450675`-sponsored Identity DID TXs — matching `snapshot.json`'s complete-day `16,600` plus `6` partial Dec 29 proofs!). Including Gas Station coin-splitting housekeeping (`2,018` TXs) and July–August 2025 TWIN SDK `::nft`/DID/publish QA (`~1,000+` TXs across `0x278f2a12` and `0x164625aa`), TWIN's full infrastructure footprint exceeds **`19,635` Mainnet transactions** at a total active-sponsor net cost of **`97.3607 IOTA`** (`86.9887 IOTA` for protocol proofs/DIDs — **`0.00529 IOTA` average per permanent proof**, and just **`0.00486 IOTA` in Era 2**!).
- **Move Event Inventory:** Every Era-1 proof emits `verifiable_storage::StorageCreated` (`6,036` total), every Era-2 proof emits `locked_notarization::LockedNotarizationCreated` (`10,420` total), every DID creation emits `controller::NewDelegationTokenEvent`, and every DID key update emits `identity::ProposalEvent` (`executed: true`). Zero other custom events exist.

### 1.3 Multi-Hop Funding Graph — Cryptographic Proof of Shared IOTA Foundation Infrastructure `[TIER 1 — PROVEN ON-CHAIN]`

Tracing every incoming native `IOTA` transfer (`>= 0.05 IOTA`) across 2–3 hops uncovers an unmistakable institutional funding topology proving that **TWIN, IOTA Trade Finance Platform, Salus v1, and Salus v2 share the same IOTA Foundation treasury and operational bootstrapper wallets**:

```mermaid
flowchart TD
    V1["IOTA Foundation Vesting Vault #1\n0x1f84eae7..."] -->|"4.30M IOTA (Jun 2025)"| DA5C["IF Treasury Distributor\n0xda5ccc01... (bal: 98.5k IOTA)"]
    DA5C -->|"1,000.00 IOTA\n2026-07-03 (AywjVAjp...)"| SPON["TWIN Active Gas Sponsor\n0x5b450675... (bal: 942.64 IOTA)"]
    DA5C -->|"2.75M IOTA (Oct 30 2025)"| D390["Batch Distributor\n0xd3906909..."]
    D390 -->|"13,076.49 IOTA (Oct 30 2025)"| W844["Funder 0x844d7a42...\n(bal: 816.28 IOTA)"]
    W844 -->|"100.00 IOTA\n2025-12-09 (4nvpK6GT...)"| DIDP["TWIN DID Provisioner\n0x738b6329... (bal: 100.00 IOTA)"]

    D793["Shared Bootstrapper\n0xd7930fdf... (bal: 1,058 IOTA)"] -->|"10.00 IOTA\n2025-11-14 (4dTD2qt8...)"| SPON
    D793 -->|"10.00 IOTA\n2025-09-25"| SAL1["Salus Platform v1 Sponsor\n0xfe9ab252..."]

    HUB7["High-Volume Treasury/Ops\n0x7ddc29ca... (bal: 13.56M IOTA)"] -->|"30.00 IOTA\n2026-02-18 (4iCyTg4g...)"| SPON
    HUB7 -->|"50.00 IOTA (Dec 19 2025)"| W315["0x315eeb32..."]
    W315 -->|"0.10 IOTA (Dec 19 2025)"| C549["TWIN Dec-2025 Node\n0xc5499e08..."]

    BEG["begonia.iota (Verified GraphQL!)\n0x58e39867... (bal: 513.71 IOTA)"] -->|"1.00 IOTA\n2026-07-23 (CeGccRxR...)"| PROD["TWIN Prod Proof Sender\n0xe8b927e5... (bal: 1.00 IOTA)"]
    BEG -->|"20.00 IOTA (Oct 7 2026)"| TFSP["IOTA Trade Finance Sponsor\n0xb598c040..."]
    BEG -->|"1.00 IOTA (Oct 8 2026)"| TFND["IOTA Trade Finance Prod Node\n0xbfbe74bc..."]
    BEG -->|"1.00 IOTA (Nov 11 2026)"| SAL2["Salus v2 Deployer\n0x325aea1b..."]

    C0F7["Genesis Whale/Dev\n0xc0f7f15a... (bal: 196.7k IOTA)"] -->|"107.00 IOTA\n2025-07-11 (9RSTwqKM...)"| DEP1["TWIN Era-1 Deployer\n0x164625aa... (bal: 105.41 IOTA)"]
```

- **Key Proven Funding Links:**
  1. **IOTA Foundation Vesting Vault #1 backs `96.2%` of TWIN's production gas:** `0x5b450675...` received exactly three inflows totaling `1,040.00 IOTA` (`+10` from `0xd7930fdf...` on Nov 14, 2025; `+30` from `0x7ddc29ca...` on Feb 18, 2026; `+1,000` from `0xda5ccc01...` on Jul 3, 2026 — just 20 days before Era-2 cutover!). With `942.6393 IOTA` remaining, TWIN's Gas Station holds **`~194,000` Era-2 proofs of runway** (~8 years at current `~2,000/month` throughput) before needing a top-up!
  2. **Zero Independent Commercial Partner Gas Funding Observed:** Every production proof sender (`0xe8b927e5`, `0xfbf87d8a`, `0x770d9235`, `0x64d3389c`) and DID provisioner (`0x738b6329`) runs `100%` gas-sponsored by `0x5b450675...`; even the `1 IOTA` (`0xe8b927e5`) and `100 IOTA` (`0x738b6329`) seeded into them remain completely untouched. There is **no** on-chain gas funding from separate external partner wallets (e.g., KEPHIS, UK Gov, or exporters).
  3. **Three-Way Operator Proof via `begonia.iota` (`0x58e398678bf7...`):** Verified live via GraphQL `iotaNamesDefaultName`, `begonia.iota` directly seeded `1 IOTA` to TWIN's Era-2 production node (`0xe8b927e5`, Jul 23), `20 + 1 IOTA` to IOTA Trade Finance (`0xb598c040` / `0xbfbe74bc`, Oct 7–8), and `1 IOTA` to Salus v2 (`0x325aea1b`, Nov 11) — confirming unified devops stewardship across IOTA's entire trade-infrastructure stack.

---

## 2. Exhaustive Payload, Storage-Cost & 150-DID Decoding `[TIER 1 — PROVEN ON-CHAIN]`

### 2.1 Four Distinct On-Chain Payload Regimes Uncovered via Storage-Cost Fingerprinting

Because IOTA's `storage_cost` scales linearly with exact object byte size, grouping all `16,456` proof transactions (`6,036` Era 1 + `10,420` Era 2) by `gas_used_storage_cost` creates a **100% exhaustive census** with zero blind spots:

| Regime | Date Window (UTC) | Package & Sender(s) | Exact TX Count | Storage Cost (`IOTA`) | Decoded Payload Size | Exact On-Chain Structure & Privacy Boundary |
|---|---|---|---:|---:|---:|---|
| **0. Dev Sandbox (`alt1`/`alt3`)** | `2025-07-28` → `2025-08-25` & `2026-05-07` | `0x9c3dd66d`, `0xca3c5fb7` (`0x164625aa`, `0x278f2a12`) | `167` | `0.00314–0.00370` | `15–56` B | Plaintext SDK QA strings (`"Hello, IOTA Verifiable Storage!"`, `"Gas station verifiable storage item"`, `"mainnet-v2-test"`, `{"version":"1","syncPointers":{}}`). |
| **1A. Full `ImmutableProof` + Signer DID + AIG Vertex** | **`2025-12-19` → `2026-02-09`** | `v1` (`0xc5499e08` `5`, `0x54407cca` `1`, `0xfbf87d8a` `140`, `0xe8b927e5` `194`) | **`340`** (`277` + `63`) | `0.011514` / `0.011484` | **`835` / `834` B** | **FULL JSON-LD `ImmutableProof`** exposing `schema.twindev.org` contexts, **`proof.verificationMethod` (`did:iota:0x...#immutable-proof-assertion`)**, **`proofObjectHash`**, and **`proofObjectId` (`aig:<vertex>:changeset:<hash>`)**! |
| **1B. Minimal Stub (`id` + `type` Only)** | **`2026-02-09` → `2026-03-25`** | `v1` (`0xe8b927e5`) | **`1,542`** | `0.0054036` | **`232` B** | Stripped JSON-LD containing ONLY `@context`, `id` (64-hex hash), and `type: "ImmutableProof"` — halving storage cost (`-53.1%`) and removing `proof` & `proofObjectId`. |
| **1C. Privacy-Hardened Base64 `DataIntegrityProof`** | **`2026-03-27` → `2026-07-20`** | `v1` (`1,082`) + `v9` (`2,905`) (`0xe8b927e5`, `0x770d9235`) | **`3,987`** (`3,207` + `780`) | `0.0060116` / `0.0059812` | **`292` / `291` B** | Standalone W3C `DataIntegrityProof` (`eddsa-jcs-2022`) with **`verificationMethod` permanently stripped** (matching TWIN commit `4034336`), Base64-encoded inside `StorageItem`. |
| **2. Era-2 Shared-Rail `locked_notarization`** | **`2026-07-23` → live `2026-12-29`** | `0x909ce9dc` (`0xe8b927e5` `10,415` + **`0x64d3389c` `5`**) | **`10,420`** (`8,359` + `2,061`) | **`0.0048412` / `0.0048336`** | **`292` / `291` B** | **100.00% (`10,420/10,420`) byte-identical** raw UTF-8 `DataIntegrityProof` JSON locked permanently via `timelock::none` (`-19.5%` cheaper than Era-1 `v9`). `0` dynamic fields, `0` `description`, `0` `state_metadata`, `0` `updatable_metadata`. |

#### 2.1.1 Complete Decode of ALL `340` Regime-1A Objects — Signer DIDs & Ground-Truth Consignment Lifecycles `[TIER 1 — PROVEN ON-CHAIN]`

Batch-fetching **100% (`340 / 340`)** of Regime-1A `StorageItem` objects live via free RPC produced two major cryptographic proofs:

1. **Exact Signer DID Attribution Across All `340` Early Proofs:**
   - `0xc5499e08...` (`5` TXs, `2025-12-19`): **`did:iota:0xb4cea531a0c26bf1be3259aed740ea42bfc00c7635950e33d92bf4dad88d0e7a#immutable-proof-assertion`**
   - `0x54407cca...` (`1` TX, `2026-01-14`): **`did:iota:0xadc707fcf5a63e7806e447b2d501054682835409306b2c7f6e4c8f301645dbb8#immutable-proof-assertion`**
   - `0xfbf87d8a...` (`140` TXs, `2026-01-16..28`) **AND** `0xe8b927e5...` (`194` TXs, `2026-01-28..02-09`): **100% (`334 / 334`) signed by the EXACT SAME Master Node DID `did:iota:0xc5c970c0d5ca7653c9e281dccade07ce739d15a525efc3c29c1bd1987b19e0d7#immutable-proof-assertion`!**
   - Moreover, DID `0xc5c970c0...` was created on `2026-01-15 09:59:48 UTC` and last updated on **`2026-01-28 09:26:55 UTC`** — literally **4 minutes and 9 seconds before** `0xe8b927e5...` took over production signing from `0xfbf87d8a...` at `2026-01-28 09:31:04 UTC`! That proves wallet rotation with zero operational discontinuity.
2. **Ground-Truth Consignment Lifecycles (`174` Unique `aig` Vertices):**
   - **100% (`340 / 340`)** of `proofObjectId` values use the prefix **`aig:`** (`aig:<64-hex-vertex>:changeset:<64-hex-hash>`) — zero `ais:` or standalone document prefixes appeared in this window.
   - Those `340` proofs map to **`174` distinct `aig` consignment vertices** (`mean 1.954` changesets/vertex): `130` vertices received `1` proof in this window, while **`44` consignments accumulated `2` to `12` updates** (`2`: `8`, `3`: `15`, `4`: `5`, `5`: `3`, `6`: `1`, `7`: `3`, `8`: `2`, `9`: `3`, `10`: `1`, `11`: `2`, `12`: `1`).
   - **Elapsed Lifespan of Multi-Update Consignments (`n = 44`, right-censored at Feb 9):** `min = 90.0 min` (`1.5 h`), `P25 = 785.0 min` (`13.1 h`), **`median = 4,715.0 min` (`3.27 days`)**, `P90 = 15,655.3 min` (`10.87 days`), **`max = 19,070.0 min` (`13.24 days`)**! For example, consignment `aig:673e0091...` logged `12` updates from `2026-01-29 02:01 UTC` through `2026-02-05 07:21 UTC` (`7.22 days`), and `aig:0a97fecd...` logged `11` updates from `2026-01-26 11:01 UTC` through `2026-02-06 02:01 UTC` (`10.62 days`).

#### 2.1.2 Era-2 Proof Structure & Live Signing Latency (`75` Stratified Decodes + `10,420` Full Storage Census) `[TIER 1 — PROVEN ON-CHAIN]`

- **100.00% Uniformity Across All `10,420` Proofs:** Every single Era-2 notarization (including **all `5` proofs from newly discovered node `0x64d3389c...`** on `2026-11-11 08:07:58–08:08:10 UTC`, digests `FVusrm8W...` → `Ee7hWzzV...`) carries strictly the 6 JSON keys `{"@context", "created", "cryptosuite", "proofPurpose", "proofValue", "type"}` with `"cryptosuite": "eddsa-jcs-2022"`.
- **Why Only Two Byte Lengths (`291` & `292` B) Exist:** An Ed25519 signature is `64` random bytes; encoded in multibase `Base58btc` (`z...`), it produces `88` characters `~80.2%` of the time (`292` B → `0.0048412 IOTA` storage) and `87` characters `~19.8%` of the time (`291` B → `0.0048336 IOTA` storage) — matching our exact observed split of `8,359` (`80.22%`) vs `2,061` (`19.78%`)! This mathematically guarantees **zero hidden fields** in all `10,420` objects.
- **Off-Chain Signing → L1 Finality Latency (`n = 75`):** Comparing the JSON `"created"` timestamp inside each proof against IOTA L1 block `timestampMs` yields **`min = 1.005 s`**, **`median = 1.983 s`**, **`P90 = 2.382 s`**, **`max = 3.267 s`** — confirming real-time direct anchoring with sub-2-second finality!

### 2.2 Complete 100% Census of ALL `150` TWIN DIDs (`2025-07-10` → `2026-12-24`) `[TIER 1 — PROVEN ON-CHAIN]`

Batch-decoding **every single `Identity` Move object (`150 / 150`)** ever created or updated under TWIN's sponsors/deployers yields the first complete institutional identity map of TWIN on Mainnet:

| Onboarding Wave | UTC Date(s) | Sender Wallet(s) | Total DIDs | Mutated / With Embedded Keys | Embedded `assertionMethod` Key Roles | Forensic Interpretation |
|---|---|---|---:|---:|---|---|
| **W0. SDK Integration Tests** | `2025-07-10` → `2025-08-18` | `0xb83948c6` (`19`), `0x164625aa` (`12`) | `31` | `12` / `7` | `#testVerificationMethod` (`3`), `#unrevocation-test-key` (`3`), `#proofTestMethod` (`3`), `#attestation-assertion` + `#immutable-proof-assertion` (`1`) | Early QA suite; **only `3` DIDs** (`0x47de0167`, `0x4d6dcd3d`, `0x6efbf8fb`) contain a URL — strictly `TestServiceType: https://example.com/service`. |
| **W1. Pre-Prod Node** | `2025-11-15` | `0xc4c36f43...` (`1` wallet) | `1` | `1` / `1` | `#attestation-assertion`, `#immutable-proof-assertion` | First `0x5b450675`-sponsored node DID (`0xac803df7...`). |
| **W2. Genesis 16-Wallet Onboarding** | `2025-12-09` (`02:03–10:57`) | `14` 1-TX wallets + `0xc5499e08` (`2`) + `0x738b6329` (`1`) | **`17`** | `1` / `1` | **`0xb4cea531...`** (`0xc5499e08`): **`#trust-assertion` + `#attestation-assertion` + `#immutable-proof-assertion`** | First full 3-key TWIN Node Trust Anchor (`0xb4cea531...`, signed the `5` Dec 19 Regime-1A proofs) + `16` bare participant DIDs (`RevocationBitmap2022` only). |
| **W3. Dec 19 Batch** | `2025-12-19` | `0x738b6329...` | `4` | `0` / `0` | None (`RevocationBitmap2022` only) | Participant/organization DIDs created same day Era-1 `v1` went live. |
| **W4. Prod Node & Org Onboarding** | `2026-01-14` → `2026-05-28` (`Jan 14`: `2`, `Jan 15`: `4`, `Jan 28`: `5`, `Mar 4`: `4`, `May 8`: `8`, `May 28`: `2`) | `0x738b6329...` | **`25`** | `9` / `9` | **`0xc5c970c0...`** (`Jan 15`, `7` updates → `Jan 28`): **`#trust-assertion` + `#attestation-assertion` + `#immutable-proof-assertion`**; `8` others carry `#immutable-proof-assertion` + `#attestation-assertion` | **`0xc5c970c0...`** is proven on-chain as the **Master Production Node DID** (signing all `334` Jan–Feb proofs), alongside `8` two-key issuer/node DIDs and `16` bare participant DIDs! |
| **W5. New Era-2 Node (`0x64d3389c`)** | `2026-11-10` (`02:47–03:06`) | `0x64d3389c...` | **`2`** | `1` / `1` | **`0x930763ae...`**: **`#trust-assertion` + `#attestation-assertion` + `#immutable-proof-assertion`** | **Brand-new 3rd TWIN Trust-Anchor Node** provisioned Nov 10 and live-tested with `5` Era-2 locked notarizations on Nov 11! |
| **W6. Christmas Eve 70-DID Wave** | `2026-12-24` (`14:42–18:07`) | `0x738b6329...` | **`70`** | `0` / `0` | None yet (`RevocationBitmap2022` only) | Automated batch over `204.67 min` (`median gap = 6.35 s`, `min = 2.99 s`, split into `10` sub-batches separated by `65s–74m` pauses) — mass pre-provisioning of participant identities ahead of 2027! |
| **TOTAL TWIN DIDs** | **`2025-07-10` → `2026-12-24`** | `20` distinct wallets | **`150`** | `24` / `19` | **`3`** 3-key Trust-Anchor Nodes + **`10`** 2-key Issuer DIDs + **`106`** bare prod participant DIDs + `31` SDK QA | **`0 / 150` `alsoKnownAs`** · **`0 / 119` production `LinkedDomains`** · **`0 / 147` revoked credentials** (`100%` bitmaps = `3a30000000000000` empty RoaringBitmap)! |

- **Why No `LinkedDomains` Appear on Production DIDs:** Unlike Orobo, IncucaiID, or Impierce (which bind DIDs to corporate web domains via `.well-known/did-configuration.json`), TWIN uses off-chain Gaia-X / Eclipse DCP clearing houses and private participant registries — so **zero company names, country codes, customs agency names, or node URLs appear anywhere inside all `150` TWIN DIDs** (`[PRIVACY BOUNDARY]`).

---

## 3. Operational Streams, Temporal Forensics, DST-Shift Proof & 8-Country Holiday Analysis

### 3.1 Exact 5-Minute Polling Cron & Four Scheduled Overnight Batch Ticks `[TIER 1 — PROVEN ON-CHAIN]`

Inspecting the minute-of-hour (`00..59`) across all **`16,232` complete-day 2026 production proofs** (`2026-01-16` → `2026-12-28`) reveals an exact automated ingestion engine rather than ad-hoc manual clicks:
- **Exact 5-Minute Polling Cadence:** **`93.02%` (`15,099 / 16,232`)** of all 2026 proofs land on `minute % 5 IN {0, 1}` (`mod 0`: `8,373`, `mod 1`: `6,726`, vs. `mod 2`: `608`, `mod 3`: `313`, `mod 4`: `212`), with `99.9%` adherence in Jan–May and Oct–Nov (`2026-11`: `1,447` at `mod 0`, `413` at `mod 1`, **`0` at `mod 2/3/4`**!). During Jun–Aug 2026, temporary queue backpressure spilled a small fraction into `mod 2–4` before tightening back to exact 5-minute boundaries in Sep–Dec.
- **Four Exact-Minute Scheduled Batch Ticks:** Outside core daytime desk hours, traffic concentrates overwhelmingly into **four razor-sharp `:01` minute spikes** — for example, in Era-2 Winter (`Oct 25–Dec 28`), `02:01 UTC` holds **`165 / 171` (`96.5%`)** of all `02h` proofs, `05:01 UTC` holds **`100 / 100` (`100.0%`)** of all `05h` proofs, and `23:01 UTC` holds **`205 / 271` (`75.6%`)** of all `23h` proofs!

### 3.2 THE BREAKTHROUGH — Exact `+1.000`-Hour European DST Step-Function Proof `[TIER 2 — CORRELATED ON-CHAIN SIGNATURE]`

Testing the weekday UTC clock across **both 2026 European/UK Daylight Saving Time transitions** (`Sun 2026-03-29 01:00 UTC` Spring Forward and `Sun 2026-10-25 01:00 UTC` Autumn Fall Back) produces the strongest geographical proof attainable from timestamp forensics:

#### A. Full 24-Hour Weekday UTC Profile Across All 4 Seasonal Regimes (`N = 15,631` Complete-Day Weekday Proofs)

| UTC Hour | Local `CET/CEST` (`PL/NL/EU`) | Local `GMT/BST` (`UK`) | E1 Winter (`Jan 28–Mar 28`, `n=1,698`) | E1 Summer (`Mar 29–Jul 20`, `n=3,816`) | E2 Summer (`Jul 23–Oct 24`, `n=6,197`) | E2 Winter (`Oct 25–Dec 28`, `n=3,921`) | Exact DST Signature Observed |
|---:|---|---|---:|---:|---:|---:|---|
| **`01h`** | `02h CET` / `03h CEST` | `01h GMT` / `02h BST` | `0.29%` | **`3.41%`** | **`4.99%`** | **`0.00%`** | **`03:01 CEST` (`02:01 BST`) batch — vanishes to `0/3,921` in Winter!** |
| **`02h`** | `03h CET` / `04h CEST` | `02h GMT` / `03h BST` | **`3.77%`** | `1.00%` | `1.61%` | **`4.36%`** | **`03:01 CET` (`02:01 GMT`) batch — turns on instantly Oct 26!** |
| **`04h`** | `05h CET` / `06h CEST` | `04h GMT` / `05h BST` | `0.12%` | **`2.83%`** | **`2.34%`** | `0.26%` | **`06:01 CEST` (`05:01 BST`) morning batch** |
| **`05h`** | `06h CET` / `07h CEST` | `05h GMT` / `06h BST` | **`2.71%`** | `3.64%` | `1.48%` | **`2.55%`** | **`06:01 CET` (`05:01 GMT`) morning batch (`100/100` at `:01`!)** |
| **`06h`** | `07h CET` / `08h CEST` | `06h GMT` / `07h BST` | `3.95%` | **`7.26%`** | **`7.96%`** | **`1.61%`** | **Daytime office start (`08:00 CEST` / `07:00 BST`) — drops `5×` in Winter!** |
| **`07h`** | `08h CET` / `09h CEST` | `07h GMT` / `08h BST` | `5.89%` | **`11.64%`** | **`11.63%`** | **`6.91%`** | Morning ramp shifts `+1h` later in Winter |
| **`08h–11h`** | `09h–13h` | `08h–12h` | Peak **`09h` (`12.90%`)** | Peak **`07h–08h` (`22.44%`)** | Peak **`07h–08h` (`23.88%`)** | Peak **`10h–11h` (`24.89%`)** | Core European morning customs peak shifts strictly with DST |
| **`12h–13h`** | `13h–15h` | `12h–14h` | `10.24%` | `13.94%` | `10.54%` | **`8.11%`** | Midday European lunch trough (`13:00–15:00 CET` / `12:00–14:00 GMT`) |
| **`14h`** | `15h CET` / `16h CEST` | `14h GMT` / `15h BST` | `7.36%` | `6.50%` | **`6.97%`** | `6.55%` | Afternoon wave |
| **`15h`** | `16h CET` / `17h CEST` | `15h GMT` / `16h BST` | **`6.83%`** | **`2.23%`** | **`1.94%`** | **`8.52%`** | **End-of-day wave (`16:00–17:00 CET`) — quadruples in Winter!** |
| **`18h`** | `19h CET` / `20h CEST` | `18h GMT` / `19h BST` | `2.06%` | **`3.75%`** | **`5.70%`** | **`0.28%`** | **`20:01 CEST` (`19:01 BST`) evening batch — vanishes in Winter!** |
| **`19h`** | `20h CET` / `21h CEST` | `19h GMT` / `20h BST` | **`2.89%`** | `0.60%` | **`0.34%`** | **`5.13%`** | **`20:01 CET` (`19:01 GMT`) evening batch — jumps `15×` in Winter!** |
| **`22h`** | `23h CET` / `00h CEST` | `22h GMT` / `23h BST` | `1.53%` | **`2.94%`** | **`6.07%`** | `1.79%` | **`00:01 CEST` (EXACT CENTRAL EUROPEAN MIDNIGHT!)** |
| **`23h`** | `00h CET` / `01h CEST` | `23h GMT` / `00h BST` | **`2.65%`** | `0.34%` | **`0.05%`** | **`5.64%`** | **`00:01 CET` (EXACT CENTRAL EUROPEAN MIDNIGHT — jumps `113×` in Winter!)** |

#### B. Exact Overnight Step-Function Proof Across Sunday `2026-10-25` & Statistical Verification

| Date (2026) | Day | Total TXs | `01h` | `02h` | `06h` | `07h` | `15h` | `18h` | `19h` | `22h` | `23h` | First Overnight / Evening Ticks (UTC) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `2026-10-19` | Mon | `79` | **`5`** | `0` | **`6`** | `2` | `9` | **`8`** | `0` | **`11`** | `0` | `01:01` · `18:01` · `22:01` |
| `2026-10-20` | Tue *(KE Mashujaa Day!)* | **`112`** | **`5`** | `6` | **`9`** | `27` | `0` | **`11`** | `0` | **`11`** | `0` | `01:01` · `18:01` · `22:01` |
| `2026-10-21` | Wed | `117` | **`11`** | `0` | **`6`** | `10` | `1` | **`9`** | `0` | **`5`** | `0` | `01:01` · `18:20` · `22:01` |
| `2026-10-22` | Thu | `104` | **`5`** | `0` | **`6`** | `17` | `7` | **`6`** | `0` | **`6`** | `0` | `01:01` · `18:00` · `22:01` |
| `2026-10-23` | Fri | `110` | **`5`** | `0` | `0` | `3` | `0` | **`1`** | `0` | `0` | `0` | `00:00` · `18:11` |
| **`2026-10-25`** | **Sun (EU/UK DST FALL BACK!)** | `12` | `0` | `0` | `0` | `0` | `0` | `0` | `0` | `0` | **`5`** | **`23:01` STARTS THAT EXACT NIGHT!** |
| `2026-10-26` | Mon | `67` | **`0`** | **`5`** | **`0`** | **`6`** | `5` | **`0`** | `0` | **`0`** | **`11`** | **`02:01` · `23:01`** |
| `2026-10-27` | Tue | `92` | **`0`** | **`5`** | **`0`** | **`3`** | **`15`** | **`0`** | **`18`** | **`0`** | **`5`** | **`02:01` · `19:01` · `23:01`** |
| `2026-10-28` | Wed | `125` | **`0`** | **`5`** | **`0`** | **`9`** | **`17`** | **`0`** | **`7`** | **`0`** | **`11`** | **`02:01` · `19:10` · `23:01`** |
| `2026-10-29` | Thu | `107` | **`0`** | `0` | **`0`** | **`13`** | **`7`** | **`0`** | **`11`** | `6` | **`5`** | **`19:00` · `23:01`** |
| `2026-10-30` | Fri | `105` | **`0`** | **`5`** | **`0`** | **`10`** | **`8`** | **`0`** | `0` | `0` | `0` | **`02:01`** |

- **Formal Statistical Proof (Separating Daytime Human Hours `06:00–16:59 UTC` from Overnight Crons!):**
  - **Era-2 Daytime-Only (`n = 4,593` Summer vs. `n = 2,967` Winter):** Mean UTC hour shifted **`+1.153 hours`** later in Winter (`10.117h → 11.270h`, median `+1.500h`, `P90 +1.066h`), **Mann-Whitney `z = -18.374`, `p < 10^{-74}`**!
  - **Era-1 Daytime-Only (`n = 1,341` Winter vs. `n = 2,826` Summer):** Mean UTC hour shifted **`-0.728 hours`** earlier on Spring Forward (`11.130h → 10.402h`, median `-0.834h`, `P90 -0.833h`), **Mann-Whitney `z = -8.379`, `p < 10^{-16}`**!
  - **Tight `±4`-Week Transition Controls (eliminating seasonal drift):**
    - `Sep 28–Oct 23` (`n = 1,887`) vs `Oct 26–Nov 20` (`n = 1,823`): `P10` shifted **`6.333h → 7.333h` (`+1.000h`!)**, `P25` shifted **`7.917h → 8.917h` (`+1.000h`!)**, `P50` shifted **`10.000h → 11.017h` (`+1.017h`!)**; 24h cross-correlation **`lag +1h = 0.8896`** vs. `lag 0h = 0.4092`!
    - `Mar 2–Mar 24` (`n = 733`) vs `Mar 30–Apr 24` (`n = 514`): `P25` shifted `-1.166h`, `P50` shifted `-1.167h`, `P75` shifted `-1.150h`; 24h cross-correlation **`lag +1h = 0.9386`** vs. `lag 0h = 0.7833`!
  - **Sub-Population Check (`pack_5_6` Consignment Bundles, `n = 5,298` Era-2 TXs):** `P10` shifted **`6.250h → 7.250h` (`+1.000h`!)**; 24h cross-correlation **`lag +1h = 0.9030`** vs. **`lag 0h = 0.1626`** (Kenya no-DST)!
  - **Forensic Meaning:** A pure Kenyan (`UTC+3`, no DST) export desk cannot shift its daytime human submission hours and 4 exact-minute daily batch schedules by `+1.000` hour overnight on `2026-03-29` and `2026-10-25`. The operational clock is locked to **European Daylight Saving Time (`CET/CEST` and/or `GMT/BST`)** — with the `22:01` Summer / `23:01` Winter spike landing at **exact `00:01` midnight Central European Time (`CET/CEST` — Poland / EU)**!

### 3.3 Exact Consignment Bundle Burst Distribution & the August 14 Bundling Upgrade `[TIER 1 — PROVEN ON-CHAIN]`

Grouping consecutive production proofs separated by `<= 60 seconds` across all `16,232` complete-day 2026 proofs uncovers **`6,319` consignment bursts** (`3,143` Era 1 + `3,176` Era 2) and pinpoints an **exact operational architecture shift on `2026-08-13..17`**:

| Period / Era | Total Bursts (`<= 60s`) | Total Proofs | Mean / Median / P90 / Max | `1` Doc | `2` Docs | `3` Docs | `4` Docs | **`5` Docs** | **`6` Docs** | `7–10` Docs | `11+` Docs | Median Intra-Burst Gap |
|---|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Era-1 Prod (`Jan 16–Jul 20`)** | `3,143` | `5,863` | `1.87` / `1` / `4` / `18` | `1,883` (`59.9%`) | `696` | `201` | `154` | `45` | `116` | `35` | `13` | `12.41 s` |
| **Era-2 Prod (`Jul 23–Dec 28`)** | **`3,176`** | **`10,369`** | **`3.27` / `2` / `6` / `30`** | `923` (`29.1%`) | `712` | `306` | `144` | **`392`** (`12.3%`) | **`577`** (`18.2%`) | `103` | `19` | **`4.20 s`** |
| **Combined 2026 Prod** | **`6,319`** | **`16,232`** | `2.57` / `2` / `6` / `30` | `2,806` | `1,408` | `507` | `298` | `437` | `693` | `138` | `32` | `9.30 s` |

- **Gap-Threshold Sensitivity (Era-2 Prod):** `15s`: `3,650` bursts (`mean 2.84`) · `30s`: `3,608` (`2.87`) · **`60s`: `3,176` (`3.27`)** · `120s`: `2,621` (`3.96`) · `300s`: `2,130` (`4.87`).
- **The Exact August 14 Multi-Document Bundling Inflection (`monthly_burst_evolution`):**
  - `2026-01..03`: `mean 1.85–2.12` docs/burst (`0–1` six-doc packs/mo)
  - `2026-04..05`: `mean 1.11–1.12` (`88%` single-doc)
  - `2026-06..08` (through `Aug 12`): `mean 2.25–2.28` (`Aug 12`: `133` TX / `100` bursts = `1.33` docs/burst)
  - **`2026-08-17` → `2026-12-28` (Steady-State Consignment Packs!):** Right after the `Aug 13` DID updates (`3VSoMt5z...`) and `Aug 14` low-volume Friday, Era 2 locked onto **`424–564` consignment bursts/month** (`Sep`: `556`, `Oct`: `564`, `Nov`: `478`, `Dec`: `424`) with **`mean 3.84–4.00` docs/burst (`median 4`)** and a massive **bimodal peak at `5` (`71–91`/mo) and `6` (`110–134`/mo) documents per burst** — before dropping off a cliff (`577` bursts of `6` docs vs. only `38` bursts of `7` docs!).
  - **Time-of-Day × Bundle-Size Signature (Era 2):** Overnight/evening scheduled bursts (`18:00–04:59 UTC`) are overwhelmingly **`5–6`-doc consignment packs** (`mean 4.03–4.08`, **`median = 5`**, only `15–16%` singles!), whereas daytime hours (`05:00–17:59 UTC`) mix `5–6`-doc packs with `1–3`-doc incremental status/document updates (`mean 2.79–3.24`, `median = 2`, `30–35%` singles).

### 3.4 Exhaustive 8-Country Public-Holiday Dropout Correlation `[TIER 2 — CORRELATED ON-CHAIN SIGNATURE]`

To eliminate confirmation bias, we ran **two complementary protocols** across all complete 2026 weekdays (`2026-01-28` → `2026-12-28`), comparing every day against its exact **same-weekday non-holiday peer median within `±35 days`** (`8–10` matched peers) while rigorously separating **verified technical outage/upgrade windows** (`Mar 25–26` Regime 1B→1C upgrade, `May 26–Jun 2` `v1→v9` contract upgrade + canary, `Jul 21–22` Era-1→Era-2 cutover, and `Oct 8 12:00Z → Oct 12 09:30Z` 69.6-hour bridge outage):

#### A. Blind Anomaly Scan — Top Unconfounded Lowest-Volume Weekdays of 2026 (Ranked Purely by Ratio to Same-Weekday Median)

| Rank | Date (2026) | TXs | Peer Median | Drop % | Z-Score | Verified Cause / National Holiday Match |
|---:|---|---:|---:|---:|---:|---|
| 1 | **`2026-03-20` (Fri)** | **`0`** | `37.0` | `-100.0%` | `-2.82` | **Eid al-Fitr (est. Fri — Kenya / Uganda / Tanzania / Rwanda / Morocco)** *(isolated 1-day drop; Thu `11`, Mon `44`!)* |
| 2 | **`2026-10-09` (Fri)** | **`0`** | `101.0` | `-100.0%` | `-6.89` | **69.6-Hour Bridge Outage** (Thu Oct 8 cut off dead at `11:55 UTC`, `0` evening/overnight batches; Mon Oct 12 resumed at `09:32 UTC` — coincidentally Uganda Independence Day, NOT a holiday pattern!) |
| 3 | **`2026-12-25` (Fri)** | **`0`** | `86.0` | `-100.0%` | `-5.03` | **Christmas Day (Poland / UK / NL / Kenya / EU)** |
| 4 | **`2026-12-24` (Thu)** | **`4`** | `85.0` | **`-95.3%`** | **`-2.46`** | **Polish Statutory Holiday — Wigilia / Christmas Eve** *(official public holiday in Poland since 2025; half-day/slowdown in UK/EU; zero outage)* |
| 5 | **`2026-05-25` (Mon)** | **`4`** | `63.0` | `-93.7%` | `-1.45` | **UK Spring Bank Holiday / NL Whit Monday** *(confounded: `v1` shut down for `v9` upgrade right after `07:50 UTC`)* |
| 6 | **`2026-05-04` (Mon)** | **`2`** | `18.0` | **`-88.9%`** | `-1.19` | **UK Early May Bank Holiday** *(also tail of Poland's May 1–3 "Majówka" weekend; only `22:01`/`23:06 UTC` = midnight Poland fired!)* |
| 7 | **`2026-05-01` (Fri)** | **`4`** | `32.0` | **`-87.5%`** | `-1.93` | **Labour Day (Poland + Kenya + East Africa + Morocco; NOT UK, NOT Netherlands!)** |
| 8 | **`2026-08-14` (Fri)** | **`15`** | `83.5` | **`-82.0%`** | `-1.88` | **Polish Assumption Mandatory Comp Day** *(Sat Aug 15 statutory holiday → Fri Aug 14 off under Polish Labor Code Art. 130 §2; note: also coincided with Aug 13–14 multi-doc bundling transition)* |
| 9 | **`2026-04-06` (Mon)** | **`5`** | `18.0` | **`-72.2%`** | `-1.61` | **Easter Monday (Poland / UK / NL / Kenya / EU)** |
| 10 | **`2026-06-04` (Thu)** | **`24`** | `75.5` | **`-68.2%`** | `-1.24` | **Corpus Christi (Poland-only!)** *(partially confounded: `Jun 3` Wed was also `26` TXs right after `v9` restart before `Jun 5` jumped to `68`)* |
| 11 | **`2026-12-28` (Mon)** | **`29`** | `79.0` | **`-63.3%`** | `-1.91` | **UK Boxing Day Substitute Bank Holiday** *(also post-Christmas quiet week)* |
| 12 | **`2026-11-11` (Wed)** | **`45`** | `114.0` | **`-60.5%`** | **`-3.33`** | **Poland Independence Day (100% UNCONFOUNDED, POLAND-ONLY!)** — Daytime `07h–14h` collapsed **`-91%`** (`7` TXs vs `~80`), surging back to `105` Thu & `114` Fri! |

*(Excluded technical migration dates logged transparently: `2026-03-25..26` [`1`, `0` TXs — Regime 1B→1C upgrade], `2026-05-26..29` [`0` TXs — `v1→v9` blackout, coincidentally overlapping Eid al-Adha May 27], `2026-05-30..06-02` [`8` canary TXs by `0x770d9235`, coincidentally overlapping Kenya Madaraka Day Jun 1], `2026-07-21..22` [`0` TXs — Era 1→2 cutover].)*

#### B. Head-to-Head 8-Country Statistical Matrix (Clean Non-Outage Weekdays, `100,000`-Permutation & One-Sided Mann-Whitney U Tests)

| Country / Holiday Cohort | `n` | Exact Dates & Peer Ratios (`TX / Median`) | Mean Drop % | Median Ratio | Mann-Whitney `Z` (`p`) | 100k Perm `p` | Forensic Verdict |
|---|---:|---|---:|---:|---|---|---|
| **POLAND — All 7 Statutory 2026 Weekdays** | `7` | `Apr 6 (0.28)`, `May 1 (0.13)`, `Jun 4 (0.32)`, `Aug 14 (0.18)`, `Nov 11 (0.40)`, `Dec 24 (0.05)`, `Dec 25 (0.00)` | **`-80.8%`** | **`0.180`** | **`-4.28` (`p = 0.00001`)** | **`0.00001`** | **#1 STRONGEST MATCH (`7 / 7` hit rate!)** |
| **POLAND — Strictly Exclusive (NO UK, NO KE, NO NL)** | `4` | `Jun 4 (0.32)`, `Aug 14 (0.18)`, **`Nov 11 (0.40)`**, **`Dec 24 (0.05)`** | **`-76.5%`** | **`0.249`** | **`-3.21` (`p = 0.00067`)** | **`0.00015`** | **HIGHLY SIGNIFICANT (`p < 0.0002`!)** *(even excluding `Jun 4`, `3/3` drop `-60.5%` to `-95.3%`)* |
| **UK — All 7 Bank Holidays** | `7` | `Apr 3 (0.67)`, `Apr 6 (0.28)`, `May 4 (0.11)`, `May 25 (0.06)`, **`Aug 31 (1.36!)`**, `Dec 25 (0.00)`, `Dec 28 (0.37)` | **`-59.4%`** | `0.278` | `-3.05` (`p = 0.00116`) | `0.00018` | **Secondary / Receiving-Side Match** — drops on May/Easter/Xmas, **NO drop on UK-only Summer Bank Hol `Aug 31` (`+35.9%`!)** |
| **UK — Excl. Easter & Christmas** | `4` | `May 4 (0.11)`, `May 25 (0.06)`, **`Aug 31 (1.36!)`**, `Dec 28 (0.37)` | `-52.5%` | `0.239` | `-1.82` (`p = 0.03461`) | `0.00861` | Mixed (confounded by `May 25` `v1` shutdown; `Aug 31` normal) |
| **KENYA — Clean All (Excl. `v1→v9` Outage)** | `6` | `Mar 20 (0.00)`, `Apr 3 (0.67)`, `Apr 6 (0.28)`, `May 1 (0.13)`, **`Oct 20 (1.27!)`**, `Dec 25 (0.00)` | `-61.1%` | `0.202` | `-2.77` (`p = 0.00281`) | `0.00026` | Driven by shared Christian holidays + `May 1` (shared w/ PL) + `Mar 20` Eid |
| **KENYA — Clean Excl. Christian** | `3` | `Mar 20 Eid (0.00)`, `May 1 Labour (0.13)`, **`Oct 20 Mashujaa (1.27!)`** | `-53.6%` | `0.125` | `-1.35` (`p = 0.08842`) | `0.01881` | **REFUTED AS SOLE DRIVER:** 100% Kenya-only **Mashujaa Day (`Oct 20`) ran `+26.6%` ABOVE normal (`112` TXs)!** *(Jamhuri Fri `Dec 11` `65`, Mon `Dec 14` `97` `+56.5%`; `Jun 1` Madaraka Day fell inside `v9` canary outage)* |
| **NETHERLANDS — Strictly Exclusive (NO UK, NO KE)** | `3` | **`Apr 27 King's Day (1.00!)`**, `May 5 (0.34)`, **`May 14 Ascension (0.97!)`** | `-22.9%` | `0.973` | `-1.02` (`p = 0.15306`) | `0.20879` | **NOT SIGNIFICANT** (`King's Day` = `100%`, `Ascension` = `97.3%` — also rules out Germany/France/Nordics!) |
| **UGANDA — Exclusive** | `5` | `Feb 16 (2.14)`, `Mar 9 (1.10)`, `Jun 3 (0.35)`, `Jun 9 (1.24)`, `Oct 9 (0.00 outage)` | `-3.6%` | `1.100` | `-0.06` (`p = 0.47635`) | `0.49454` | **ZERO SIGNAL** |
| **TANZANIA — Exclusive** | `4` | `Apr 7 (0.41)`, `Jul 7 (0.70)`, `Oct 14 (1.04)`, `Dec 9 (0.79)` | `-26.5%` | `0.745` | `-1.44` (`p = 0.07454`) | `0.15146` | **NOT SIGNIFICANT** |
| **RWANDA — Exclusive** | `5` | `Feb 2 (0.73)`, `Apr 7 (0.41)`, `Jul 1 (0.73)`, `Jul 3 (1.06)`, `Aug 7 (1.16)` | `-18.4%` | `0.733` | `-1.03` (`p = 0.15247`) | `0.22813` | **NOT SIGNIFICANT** |
| **MOROCCO — Exclusive** | `6` | `Jul 30 (0.32)`, `Aug 14 (0.18)`, `Aug 20 (1.34)`, `Aug 21 (1.21)`, `Nov 6 (1.21)`, `Nov 18 (0.98)` | `-12.7%` | `1.091` | `-0.12` (`p = 0.45067`) | `0.30386` | **ZERO SIGNAL** |

### 3.5 Synthesized Corridor Attribution Verdict (`[TIER 2 — CORRELATED ON-CHAIN SIGNATURE]`)

Cross-referencing our live on-chain statistics against the publicly documented TWIN corridors catalogued in [11-twin-specs-and-corridors.md](file:///C:/Users/zesch/.t3/projects/iota-analyzer/docs/deep-protocol-research/11-twin-specs-and-corridors.md) yields a nuanced, rock-solid forensic verdict:

1. **Primary On-Chain Correlated Stream on `0xe8b927e5...` — European `CET/CEST` ↔ `UK (GMT/BST)` Trade Pipeline (Strongest Fit: Poland → UK Border Trade!):**
   - **Three independent on-chain signatures converge simultaneously:**
     - **(a) Exact European DST step-function (`p < 10^{-74}`)** on both `2026-03-29` and `2026-10-25`, with midnight batch ticks (`22:01` Summer → `23:01` Winter) pinned to **`00:01` Central European Time (`CET/CEST`)** and daytime customs desks running **`08:00–17:00 CET/CEST` (`07:00–16:00 UK`)**.
     - **(b) `7/7` Polish statutory holiday dropouts (`-80.8%`, `perm_p = 0.00001`)** — specifically unconfounded **Nov 11 Poland Independence Day (`-60.5%`, daytime `-91%`, `z = -3.33`)** and **Dec 24 Polish Wigilia (`-95.3%`)** — alongside **Dec 14–22 pre-Christmas export surge (`+55%` to `+106%`, peaking `167` TXs on Dec 17)**, while UK-only Summer Bank Holiday (`Aug 31`: `+35.9%`), Kenya Mashujaa Day (`Oct 20`: `+26.6%`), Dutch King's Day (`Apr 27`: `0.0%`), and NL/German Ascension Day (`May 14`: `-2.7%`) showed **zero drop**!
     - **(c) Consignment scale & H2 2026 inflection:** The `Aug 14` upgrade locked Era 2 onto **`424–564` consignment bursts/month (`~1,950–2,000+` consignments across Sep–Dec alone, `3,176` Era-2 bursts total)** with bimodal `5–6`-document packs — directly echoing the documented **Poland → UK chilled poultry corridor (`~2,000` consignments w/ UK Cabinet Office, Suffolk Coastal Port Health / Felixstowe, Mobius Technology, GIW Poland)** and **H2 2026 UK port pilots (Teesside Digital Trade Testbed / 3Sixty Trade Ltd / MCP Destin8)**!
2. **Co-Multiplexed Kenya ↔ UK/EU (TLIP) Traffic — Cannot Be Excluded as a Secondary/Shared Slice (Honest Uncertainty):**
   - Because TWIN's multi-tenant node architecture (`TWIN_TENANT_ENABLED=true`) signs proofs for multiple corridors through **one single node wallet (`0xe8b927e5...`)**, on-chain telemetry cannot split exact percentage shares between co-hosted corridors.
   - Notably, **(a)** `2026-03-20` (Eid al-Fitr in Kenya, normal workday in Poland/UK) saw an isolated `0`-TX Friday (`z = -2.82`) during Era 1; **(b)** Regime-1A (`Jan 16–Feb 9`) `aig` consignment vertices spanned `median 3.27 days` (`max 13.24 days` — longer than 24–48h road/ferry poultry transit, consistent with multi-stage sea/air documentation or pre-booking-to-clearance lifecycles); and **(c)** residual daytime traffic (`7–24` TXs) still fired on Polish holidays (`Nov 11`, `Jun 4`).
   - **Honest Scientific Conclusion:** **We can prove with `p < 10^{-74}` that `0xe8b927e5...` is overwhelmingly governed by a European `CET/CEST`–`GMT/BST` operational clock (with Poland ↔ UK providing the single cleanest holiday fit), NOT a pure unshifted Kenyan (`UTC+3`) customs stream.** Any Kenyan TLIP traffic on this wallet either constitutes a minority share or is ingested via European-timezone bridge schedules / IATA DST-shifting UK/EU cargo flights.

---

## 4. Complete Era-1 → Era-2 Continuity, Monthly Volume & Economics `[TIER 1 — PROVEN ON-CHAIN]`

| Month (UTC) | Era-1 `verifiable_storage` TXs | Era-2 `locked_notarization` TXs | Sponsored DID TXs | Total Core TXs | Active Wallets | Avg Docs / Burst (Prod) | Net Gas (`IOTA`) | Major On-Chain Milestone |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| `2025-07` | `161` | `0` | `0` *(31 QA self/legacy)* | `161` | `2` | — | `0.3883` | `alt1` sandbox + `43` TWIN SDK `::nft` QA packages |
| `2025-08` | `4` | `0` | `0` | `4` | `1` | — | `0.0133` | `syncPointers` test (`Aug 25`) |
| `2025-11` | `0` | `0` | `3` | `3` | `1` | — | `-0.0132` | Active Gas Station `0x5b450675` initialized (`Nov 14`) |
| `2025-12` | `5` | `0` | `23` | `28` | **`16`** | — | `0.1661` | `16`-wallet genesis DID wave (`Dec 9`) + Era-1 `v1` Regime 1A live (`Dec 19`) |
| `2026-01` | `238` | `0` | `21` | `259` | `4` | `2.12` | `2.8515` | Master DID `0xc5c970c0` live (`Jan 15`); `0xfbf87d8a → 0xe8b927e5` rotation (`Jan 28`) |
| `2026-02` | `869` | `0` | `0` | `869` | `1` | `1.85` | `5.3050` | **Regime 1A → 1B (`Feb 9`)**: stripped `232`-B stub halves gas cost (`-53%`) |
| `2026-03` | `859` | `0` | `8` | `867` | `2` | `1.94` | `4.7026` | **Regime 1B → 1C (`Mar 25–27`)**: blind `292`-B `DataIntegrityProof`; Spring DST `-1h` (`Mar 29`) |
| `2026-04` | `565` | `0` | `0` | `565` | `1` | `1.11` | `3.4049` | Steady single-doc anchoring (`88%` singles) |
| `2026-05` | `432` | `0` | `18` | `450` | `4` | `1.12` | `2.5252` | `v5→v9` upgrades (`May 8`); `v1→v9` migration blackout (`May 26–29`) + canary (`May 30`) |
| `2026-06` | **`1,799`** | `0` | `0` | **`1,799`** | `2` | `2.28` | `10.7825` | **`4.2×` volume inflection** on `v9` (`Jun 3`); first `6`-doc packs (`73`) |
| `2026-07` | `1,104` | **`399`** | `0` | `1,503` | `1` | `2.25` | `8.5912` | **`+1,000 IOTA` IF top-up (`Jul 3`); 72h Era-1 → Era-2 cutover (`Jul 20–23`)** |
| `2026-08` | `0` | **`2,080`** | `2` | `2,082` | `3` | `2.25 → 4.2` | `10.0966` | **Aug 14 bundling upgrade** jumps consignment packs to `~4` docs/burst |
| `2026-09` | `0` | **`2,168`** | `0` | `2,168` | `1` | **`3.90`** | `10.5350` | Steady-state Era-2 plateau (`556` bursts, `221` five/six-doc packs) |
| `2026-10` | `0` | **`2,168`** | `0` | `2,168` | `1` | **`3.84`** | `10.5351` | Oct 8–12 bridge outage (`69.6h`); **Autumn DST `+1.000h` step-function (`Oct 25`)** |
| `2026-11` | `0` | `1,865` | `5` | `1,870` | `2` | **`3.89`** | `9.0473` | **New Era-2 Node `0x64d3389c` (`Nov 10–11`)**; Poland Nov 11 drop (`-60.5%`) |
| `2026-12` *(thru Dec 29)* | `0` | `1,740` | **`70`** | `1,810` | `2` | **`4.00`** | `8.4654` | Pre-Xmas peak (`Dec 17`: `167` TXs); **`70`-DID wave (`Dec 24`)**; Xmas shutdown (`Dec 24–25`) |
| **TOTAL (Core Proto)** | **`6,036`** | **`10,420`** | **`150`** | **`16,606`** | **`21`** | `2.57` (`3.27` E2) | **`87.3903`** *(+ `10.3720` splits)* | **`100.00%` success rate on `0x5b450675`** · **`0.00486 IOTA` / Era-2 proof** |

---

## 5. Strict Privacy Boundary & What Cannot Be Read On-Chain `[PRIVACY BOUNDARY]`

Even with exhaustive object-level, storage-cost, ABI, DID, and multi-hop funding forensics, **the following commercial details remain cryptographically unobservable on IOTA Mainnet by architectural design**:

1. **Zero Commodity, Value, or Counterparty PII (`100.00%` Verified Across `10,420` Era-2 Proofs):** No HS commodity codes (flowers, tea, coffee, chilled poultry, meat), no cargo weights, no USD/EUR/GBP invoice amounts, no shipper/exporter or consignee/importer names, and no port/airport/border codes (`NBO`, `MBA`, `FXT`, `LHR`, `RTM`, `WAW`) ever appear on-chain.
2. **Zero On-Chain Document Type Labels:** Unlike Orobo (`category: "battery_passport"`) or TuringCerts (`vct: schema URL`), TWIN's Era-2 notarizations strip even the document type (`Phytosanitary Certificate` vs `Certificate of Origin` vs `Air Waybill` vs `Commercial Invoice`) and leave `description`, `state_metadata`, and `updatable_metadata` `null` on `100%` of objects.
3. **Zero On-Chain Organization Names Inside All `150` DIDs:** None of the `119` production/pre-prod DIDs publish `LinkedDomains`, `alsoKnownAs`, or named service endpoints; all `147` `RevocationBitmap2022` lists are empty (`0` revocations).
4. **Multi-Tenant Mixing Inside `0xe8b927e5...`:** Because TWIN's shared multi-tenant node wallet signs for every connected corridor hosted on that node, exact corridor percentage splits (e.g., exact `%` Poland ↔ UK vs `%` Kenya ↔ UK/EU) cannot be cryptographically separated on-chain — only statistically bounded via our DST-shift and public-holiday tests (`[TIER 2]`).

---

## 6. Actionable Integration Recommendations for `@architect` (Phase 7B Spec)

1. **Update `registry/entities.yaml` (`twin-immutable-proof`):**
   - Add newly discovered Era-2 node **`0x64d3389ccefa02adc8455d4d8b9e2416d0d091a51280495c2fff87202337cc60`** and Era-1 pre-rotation / canary / genesis senders (`0xfbf87d8a...`, `0x770d9235...`, `0xc5499e08...`, `0x54407cca...`, `0xc4c36f43...`) to `shared_rail_senders` / audit notes, and register the **3 verified TWIN Trust-Anchor Node DIDs** (`0xb4cea531...`, **`0xc5c970c0...`** [Master Prod Node], **`0x930763ae...`** [Nov 10 New Node]) under `key_objects`.
2. **Build a Dedicated TWIN On-Chain Forensics Panel (`#project/twin-immutable-proof` + `#realworld`):**
   - **Chart 1 — Four-Regime Payload & Architecture Evolution (`2025-12` → `2026-12`):** Stacked monthly timeline with hand-drawn ink annotations marking `Regime 1A` (`835` B + `3` signer DIDs + `174` AIG vertices), `Regime 1B` (`232` B stub), `Regime 1C` (privacy hardening `292` B), `Era 2` (`locked_notarization`, `0.00486 IOTA`/proof), the `Aug 14` bundling upgrade (`1.3 → 4.0` docs/burst), and the `Dec 24` `70`-DID onboarding wave.
   - **Chart 2 — The European DST Step-Function Proof (`Summer` vs. `Winter` 24h Overlay):** Overlaid `00..23h UTC` curves before and after `2026-10-25` showing the exact `+1.000h` jump (`01:01→02:01`, `18:01→19:01`, `22:01→23:01`, `MW z = -18.37, p < 10^{-74}`) alongside the **8-Country Public-Holiday Dropout Scorecard** (honestly showing Poland `7/7` `-80.8%` vs. Kenya Mashujaa Day `+26.6%` & UK Summer Bank Hol `+35.9%`, strictly badged **`[TIER 2 — CORRELATED SIGNATURE]`** and clearly separated from **`[TIER 1 — PROVEN ON-CHAIN]`** metrics and **`[PRIVACY BOUNDARY]`**).
   - **Zero-SU Live Monitor (`pipeline/collectors/realworld_live.py`):** Poll `0x5b450675...` live balance (`942.64 IOTA` runway), watch for any `RevocationBitmap2022` changing away from `eJyzMmAAAwADKABr` (first live TWIN credential revocation!), and watch for any new 3-key Trust-Anchor DIDs or new senders sponsored by `0x5b450675...` (just like `0x64d3389c...` on Nov 10–11!).
