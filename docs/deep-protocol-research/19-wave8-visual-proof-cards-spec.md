# Wave 8 Implementation Blueprint — Visual Clickable Proof Cards Across All Real-World Projects

**Compiled:** `2026-12-30` (Post-Wave 7 Live Baseline — Epoch `603`, `21/21` live sources `ok`, `17/17` `pytest`, `72/72` Mobile Gate G1–G7)  
**Author:** `architect` (Lead System & UI Architect)  
**Goal:** Make every Real-World project on IOTA Analyzer visually tangible, immediately scannable, and deeply verifiable by introducing a **unified Swiss Gallery 2.0 Visual Proof Card System** — clicking any vehicle, battery pack, mineral shipment, medical device, tax report, credential, or IoT release opens a crisp **Proof Card Pop-Up** (floating modal on Desktop, thumb-zone Bottom Sheet on Mobile) with brand emblems, technical icons/photos, exact verified on-chain fields, privacy boundary, and 1-click IOTA Explorer + external verifier links.

**Mandatory Visual, Accessibility & Data Invariants (Enforced Across ALL Wave-8 Files):**
1. **Refined Swiss Gallery 2.0 (`R03-C + R03-B`):** Pure `#FFFFFF` surface, `0px` crisp corners, open `#EAEAEA` hairlines (subtle `1px` top accent rule for visual proof tiles — zero heavy dark boxes, zero drop-shadow clutter, zero rounded pills), `IBM Plex Sans` UI + `IBM Plex Mono` (`tabular-nums`) for numbers/hashes + `Newsreader` italic for brief editorial callouts.
2. **Strict Units & Plain English:** Strictly whole **`IOTA`** everywhere (zero forbidden sub-units or multiplier prefixes); zero unexplained jargon; every card separates **`Verified On-Chain`** from **`Private / Off-Chain`** cleanly.
3. **Wave-9 Mobile Gates G1–G7 Mandatory:** Zero horizontal overflow (`overflowX = 0`) at `390×844` & `360×800`; all `<input>`/`<select>` `>= 16px`; all badges/micro-text `>= 10.5px`; all SVG text `effectiveFontSize >= 10.0px`; ALL `:hover` rules guarded inside `@media (hover: hover) and (pointer: fine)`; tap-safe scroll gate (`|dx| < 8px && |dy| < 8px`) before opening cards on touch devices; `closeProofCard()` closes cleanly on `Escape`, backdrop tap, or `hashchange` (and closes any open Glossary popover via `window.IotaSw2.closeGlossary()`).
4. **Honest Demo vs. Real Provenance Guardrails:**
   - **Otomorph:** Default view filters to **Real French SIV Vehicles (`~18–20` unique cars)** with an explicit filter pill to toggle **All `86` Mints (incl. Demo/Test)**; `Autosur`/`Norauto` `0xd69b2e42...` records remain flagged honestly as demo VIN fixtures.
   - **Orobo:** `Alba Concepts` ceramic tile DPPs carry an explicit `CUSTOMER DEMO` badge; `364` unpublished DPPs remain summarized in a clean privacy strip without guessing partner names.
   - **Salus:** Company-reported `$5M+ / 80 trades` remains strictly separated from `33` verified Mainnet NFTs.

---

# SECTION 1 — Unified Proof Card Engine (`web/modules/proof_cards.js`)

**Owner:** `@ux-flow-designer` (plus shared CSS classes `.sw2-pc-*` in `web/modules/swiss2_modules.css`)  
**Global API Contract (`window.IotaSw2`):**

```js
window.IotaSw2.openProofCard(cardData)         // Opens Desktop modal (max-w 540px) or Mobile thumb-zone Bottom Sheet
window.IotaSw2.closeProofCard()                // Closes modal/sheet, restores focus & scroll lock
window.IotaSw2.renderProofCardGrid(cards, opts)// Returns clean HTML grid of clickable .sw2-pc-tile cards (auto-binds click + keyboard Enter/Space)
window.IotaSw2.bindProofCards(rootEl, cardMap) // Delegates clicks on [data-proof-card-id] cleanly (scroll-safe on touch!)
window.IotaSw2.proofEmblemSvg(kind, opts)      // Returns crisp, lightweight inline SVG brand monograms & technical silhouettes
```

### 1.1 Standard `cardData` Schema (Used by EVERY Project Module)
```json
{
  "id": "orobo-vdl-9769021c",
  "projectId": "orobo",
  "projectName": "Orobo EU Digital Product Passport",
  "categoryBadge": "EV BUS BATTERY · EN 18223",
  "provenanceTier": "tier1_onchain",
  "provenanceLabel": "VERIFIED ON-CHAIN + SHA-256 MATCH",
  "isDemo": false,
  "title": "VDL Bus & Coach B.V. — 504 kWh Battery Pack",
  "subtitle": "Durapower DPBEVV50302S · 2,730 kg · 10-Year EU Lock",
  "emblem": { "kind": "ev_bus", "monogram": "VDL", "accent": "#1E40AF" },
  "media": { "imageUrl": null, "fallbackKind": "ev_bus", "alt": "VDL Electric Bus Battery Pack" },
  "heroStat": { "label": "RATED ENERGY", "value": "504 kWh", "sub": "2,730 kg mass" },
  "timestampUtc": "2026-12-10 03:01 UTC",
  "fields": [
    { "label": "Legal Operator", "value": "VDL Bus & Coach B.V. (NL)", "mono": false },
    { "label": "EU VAT / ID", "value": "0223:NL009104070B01", "mono": true },
    { "label": "Manufacturer", "value": "Durapower Group (SG / CN)", "mono": false },
    { "label": "On-Chain SHA-256", "value": "5ac2b64475209...", "mono": true, "copyable": true },
    { "label": "Regulatory Lock", "value": "3,652 days (until Dec 2036)", "mono": true }
  ],
  "privacyNote": "Cell-level supplier pricing and private fleet telemetry remain off-chain.",
  "links": [
    { "label": "Verify Object on IOTA Explorer", "url": "https://iotascan.com/mainnet/object/0x206422a1...", "primary": true },
    { "label": "Open Live EN 18223 Passport", "url": "https://orobo.io/dpp/9769021c-8f30-4516-84fb-3ebc955c0e3a", "primary": false }
  ]
}
```

### 1.2 Desktop Pop-Up vs. Mobile Bottom Sheet Behavior
- **Desktop (`vw > 640px`):** Centered pure `#FFFFFF` architectural modal (`max-width: 540px`, `0px` corners, `3px` semantic top accent border — Emerald `#15803D` for Tier-1 verified, Cobalt `#1E40AF` for standard, Ochre `#B45309` for demo/privacy watch — crisp `1px solid #D4D4D8` outer hairline over light scrim `rgba(17, 17, 17, 0.34)`). Header shows **Emblem/Photo + Category Badge + Title + `×` Close (`44×44px`)**; Body shows **2-column structured on-chain metadata grid (`IBM Plex Mono` for hashes/IDs with 1-click `Copy` button)** + muted **`What Stays Private`** hairline strip; Footer renders **1-click primary `Verify on IOTA Explorer ↗`** + secondary external verifier CTA (e.g. `Open Live /dwr/ Timeline ↗`, `Open EN 18223 Passport ↗`, `View .well-known Proof ↗`).
- **Mobile (`vw <= 640px`):** Slides up cleanly as a **thumb-zone Bottom Sheet** (`max-height: 86dvh`, `overflow-y: auto`, `padding-bottom: max(18px, env(safe-area-inset-bottom))`, `0px` top corners, `3px` top accent rule, sticky header with `44×44px` close button). Zero page jump on open/close!

### 1.3 Lightweight Custom Inline SVG Emblem & Silhouette Library (`proofEmblemSvg`)
Zero external icon libraries or broken third-party logos! Crisp `1.5px` stroke architectural Swiss technical icons + clean typographic monograms (`IBM Plex Mono` bold):
- **Otomorph Auto Marques:** Crisp circular/hex Swiss marque badges (`MB` Mercedes, `PEU` Peugeot, `REN` Renault, `CIT` Citroën, `BMW`, `KIA`, `MINI`, `FIAT`, `FORD`, `POR` Porsche, `DAC` Dacia, `OPEL`, `NIS` Nissan, `LUC` Lucid) + 4 clean vehicle body silhouettes (`car_sedan`, `car_suv`, `car_van` for Sprinter/Jumpy, `car_compact` for 500/C1/206) used as instant zero-flicker placeholders AND fallback if an IPFS gateway image times out or 404s!
- **Orobo Industrial Hardware:** `ev_bus` (VDL Bus + `VDL` monogram), `mobile_crane` (Spierings Crane + `SMC` monogram), `ev_battery` (Durapower/GLC + `GLC`/`DP` monogram), `eyewear` (MoovWave Sunglasses + `MW`), `ceramic_tile` (Alba Concepts + `AC`).
- **Salus Minerals:** Periodic-table-style architectural element tiles — **`Ta` (`73 · Tantalum`, Ochre accent)** for Genesis Parcel #1 (`474.5 kg`), **`Me` (`Concentrate`, Emerald)** for financed v2 parcels, **`Ore` (`Metal Ore`, Cobalt)** for v1 parcels.
- **All Other Real-World Rails:** `tax_doc` (`DLT.GREEN`), `medical_plate` (`Lizard Medical Pedana Postura`), `forklift` (`ITWAY/ICOY`), `twin_node` (`NXC`/`TWIN` consignment cube), `pq_vault` (`wot.id` lattice lock), `insurance_cert` (`Fubon` shield), `pet_receipt` (`PetsCare/PetLinker`), `ticket` (`Turing Hospitality`), `hospital_cross` (`INCUCAI` Argentina), `industrial_aas` (`Siemens SIRIUS 3RW55`), `concrete_iot` (`Jumbo Block` sensor wave + `PQC` web shield).

---

# SECTION 2 — Dedicated Visual Galleries & Module Upgrades (Phase 8B)

## 2.1 New Module: `web/modules/otomorph_orobo_gallery.js` (`@otomorph-rails-hunter`)
Exposes TWO clean Swiss Gallery 2.0 interactive visual galleries (both supporting full page + `{ inline: true, compact: true }` directory mounting):

### A. `window.IotaSw2.renderOtomorphGallery(container, snapshot, opts)`
Mounted on `#realworld`, `#project/otomorph-car-nft`, and inline inside `#sw2-directory-mount`:
- **Headline Strip (4 open KPIs):** `~19` Verified French SIV Cars (`86` total mints) · `20` Auto Brands · `89` Gasless Owner DIDs · `865.2 IOTA` Sponsor Balance.
- **Filter Bar (Mobile G7 `16px` search + crisp `.sw2-pills`):** `[ Real French SIV Cars (~19) | All 86 Mints | Electric (BEV/MHEV) | Combustion (ICE) ]` + brand filter/search.
- **Visual Car Passport Card Grid (`.sw2-pc-grid`, 3-col Desktop / 2-col Tablet / 1-col Mobile):**
  - Each tile shows:
    - **Top Media Strip (`148px` height, `#F8FAFC` gallery mat):** Lazy-loaded real on-chain `image_url` (`loading="lazy"`, `decoding="async"`, `referrerpolicy="no-referrer"`, rewritten safely from `ipfs://` or dead web3.storage hosts to resilient public IPFS gateway `https://ipfs.io/ipfs/<cid>` with `onerror` instantaneously revealing the crisp custom SVG car silhouette + marque badge — **zero broken image icons ever!**).
    - **Top-Left Overlay Tag (crisp `0px` label):** Marque monogram + Year (`2025` / `2020`) + Fuel badge (`BEV` Emerald / `ICE` Neutral / `MHEV` Cobalt).
    - **Body:** Make & Model (`MERCEDES SPRINTER 4-t Fourgon`, `PEUGEOT 5008`, `RENAULT SCENIC`, `MINI MINI`, `BMW SERIE 1`), concise monospace spec line (`142 hp · 62,000 km`), mint date, and `Inspect Passport →` cue.
  - **Clicking ANY Card** opens `window.IotaSw2.openProofCard(...)` displaying: full photo/silhouette, all decoded `CarNFT` fields (`brand`, `model`, `year`, `fuel`, `power`, `mileage`, `last_maintenance_date`, `last_TC_status`, truncated `vin_hash`, `current_owner`), SIV vs. Demo classification note, `0xd69b2e42...` private notarization demo guardrail, and 1-click `Verify CarNFT on IOTA Explorer ↗`!

### B. `window.IotaSw2.renderOroboGallery(container, snapshot, opts)`
Mounted on `#realworld`, `#project/orobo`, and inline inside `#sw2-directory-mount`:
- **Headline Strip (4 open KPIs):** `93` 1:1 Hash-Matched DPPs (`20.4%` of `457`) · `89` Durapower EV/Crane Packs (**`22.75 MWh` / `139.86 t`**) · `5` Named Legal Entities · `4.77 IOTA` (`~$0.11`) All-Time Gas.
- **Filter Pills:** `[ All Proven (5 Companies) | EV Bus & Crane Batteries (89) | Recycled & Consumer (2) | Demo (2) ]`.
- **Company-Badged Product Passport Card Grid:**
  - **Card 1 — `VDL Bus & Coach B.V.` × `Durapower` (`71` EV Bus Packs · NL VAT `0223:NL009104070B01`):** Shows `VDL` monogram + EV Bus SVG, `3` live models (`504 kWh / 2,730 kg` [34], `251.75 kWh / 1,959.5 kg` [20], `432 kWh` [17]). Click opens Proof Card with exact live sample UUID `9769021c-...`, byte-for-byte SHA-256 hash match, `battery-passport.durapowergroup.com` PDF reference, and `Open Live EN 18223 Passport ↗`!
  - **Card 2 — `Spierings Mobile Cranes B.V.` × `Durapower` (`18` Hybrid Crane Packs · NL VAT `0223:NL807640086B01`):** Shows `SMC` monogram + Mobile Crane SVG, `DPHEVV032CA1` (`31.97 kWh / 284 kg`, serials `0308AP13073–13090`). Click opens Proof Card with sample `9b7d4e01-...` & exact hash `5ac2b64475209...`!
  - **Card 3 — `GLC Recycle` (`GLC039`, `1` Recycled EV Battery · `100 kWh`, `18%` Recycled Li):** Click opens Proof Card (`8490ff24-...`, exact hash `0f55a235b8f55...`)!
  - **Card 4 — `MoovWave Pte Ltd` (`GM100` Bio-Acetate Sunglasses · `1` DPP):** Click opens Proof Card (`fd7e0584-...`, exact hash `e947d510bae1e...`)!
  - **Card 5 — `Alba Concepts` (`ALBA-001/002` Dutch Ceramic Tiles · Explicitly Badged `CUSTOMER DEMO`):** `23.26 kg CO2e`, `87%` recyclability, hashes `49c39bfeac581...` / `7a2ee76022a7e...`.
  - **Individual Sample Passport Cards (Quick-Click Row Below):** Direct clickable cards for live sample serials (`VDL 504 kWh`, `VDL 251.8 kWh`, `Spierings 32 kWh`, `GLC039`, `MoovWave GM100`).
- **Compact Privacy Strip Below Grid:** Clean open hairline bar summarizing the **`364` unpublished private DPPs** (`294` construction, `43` food, `11` electronics, `11` Dec 21 battery, `1` `pending_deletion` locked until `2030-12-24`) + `9` live `orobo-dpp-id.*` CNAMEs (noting `9/9` RFC 8037 JWS caveat).

## 2.2 Compact Salus Upgrade (`web/modules/salus_explorer.js` — `@turing-salus-forensics`)
Keep 100% live data while making Salus **dramatically sleeker, denser, and visually inviting**:
- **Ultra-Compact Single-Row 5-Step Progress Rail:** Replace the tall multi-line step diagram with a sleek, tight horizontal **5-dot hairline progress bar (`height ~74px` desktop, compact 5-node strip mobile)** (`Arrived Dec 13` → `13m Check` → `Financed Dec 13 (6d early!)` → `Tokenized Dec 19` → `FHC-261219-001`) with one subtle Ochre inline pill `Financed 6d before mint`!
- **Visual Featured Parcel Cards + Clickable 33-Parcel Feed:**
  - Add a tight 3-card top highlight row (**v2 Financed Concentrate `a37f5c1c`** [`Me` Emerald tile + `FHC-261219-001`], **v2 In-Custody Concentrate `a37f5b10`** [`Me` Cobalt tile + `13m 31s` check], **v1 Genesis Lot `TA-250530-PRI.001`** [`Ta` Ochre tile + **`474.5 kg Tantalum`**]) directly above the compact filterable 33-parcel ledger (`All 33 | v2 Live | Financed | Genesis`).
  - **Clicking ANY of the 3 top cards OR any of the 33 rows** opens `window.IotaSw2.openProofCard(...)` with the parcel's element tile, complete custody route (`sys → pri → tfcapital` / `nolpovkl`), exact UTC timestamps, SHA-384 PDF hash (+ duplicate-hash warning on `#6/#7` & `#26/#27`), explicit `"What Stays Private"` strip (`assay %, exact kg on #2–33, USD loan`), and 1-click `Verify NFT on IOTA Explorer ↗` + `Open Live /dwr/ Page ↗`!

## 2.3 Clickable Proof Cards Across ALL Other Real-World Projects (`@markets-defi-forensics`, `@turing-salus-forensics`, `@ux-flow-designer`)
- **`web/modules/protocol_directory.js` (`@markets-defi-forensics`):**
  - Delegate `otomorph-car-nft` inline drawer → `renderOtomorphGallery(el, snap, { inline: true, compact: true })` and `orobo` inline drawer → `renderOroboGallery(el, snap, { inline: true, compact: true })`!
  - Add crisp clickable Proof Card strips (opening `window.IotaSw2.openProofCard`) inside the inline dossiers for **ObjectID** (`DLT.GREEN` Dec Staking Tax Report, `NXC` Milano Twin Dataset, `Lizard Medical Pedana Postura AllinIA`, `ITWAY/ICOY Forklift`), **WoT-ID** (`IdentityRegistry` 140 PQ Profiles + `AttestationV3` Corporate Trust Proof), **IncucaiID** (`firma.incucai.gov.ar` National Root + `SINTRA C20` Clinical PDF Proof), **Siemens / ifak** (`SIRIUS 3RW55` Live AAS Checkbook Entry), **Jumbo Block** (`JB-ANCHOR-V1` Stormwater Sensor Anchor + `jb-integrity` PQC Signed Website Release), and **IOTA Trade Finance** (`Nov 27 Nairobi Coffee Holding Cert B8NK2wxh...` & `Storage Warrant 3QK9fFpD...`).
- **`web/modules/turing_explorer.js` (`@turing-salus-forensics`):** Make each of the 4 strictly on-chain verified rows (`Fubon Insurance Taiwan`, `PetsCare / PetLinker Taiwan`, `Turing Hospitality Group`, `Turing Space Verification Portal`) clickable to open a rich `openProofCard()` modal (with `.well-known` JWT proof, schema link, and Explorer CTA) while keeping the collapsed `"Off-Chain & Press Context"` `<details>` drawer untouched!
- **`web/modules/twin_corridor_explorer.js` (`@ux-flow-designer`):** Add 3 clickable Tier-1 Proof Cards inside the streamlined TWIN module (`Era-2 Blind Proof Sample`, `Regime-1A Consignment aig:<vertex> Proof`, `Dec 24 70-DID Onboarding Anchor`) opening `openProofCard()` cleanly (strictly Tier-1 on-chain — zero Poland holiday webpage!).

---

# SECTION 3 — Exact `0 SU` Live JSON Contract (`pipeline/collectors/realworld_live.py` — `@infra-macro-forensics`)

Add **two lightweight, `0 SU` live arrays** (strictly `IOTA` units, `12–15s` timeouts, zero Sentio queries!) inside `snapshot["realworld_live_telemetry"]`:

1. **`otomorph_and_secondary_live.data.otomorph.car_passports[]` (`0 SU` via `iotax_getDynamicFields` / `iota_multiGetObjects` on `CarNFT` package `0xb10fd3ba...`):**
   - Collects ALL live `CarNFT` objects (`~82–86` objects in 2 batched `iota_multiGetObjects` calls = `~350 ms`, `0 SU`!).
   - Exact schema per item:
     ```json
     {
       "object_id": "0xba55c76d...",
       "brand": "MERCEDES",
       "model": "SPRINTER 4-t Fourgon",
       "year": 2020,
       "fuel": "ICE",
       "power_hp": 142,
       "mileage_km": 62000,
       "vin_hash_prefix": "e7fb6682f4e4",
       "image_url": "https://ipfs.io/ipfs/...",
       "raw_image_url": "https://...",
       "last_maintenance_date": "2025-11-12",
       "last_tc_status": "valid",
       "owner_short": "0x7c1a...9f2e",
       "is_siv_real": true,
       "cohort": "siv_real",
       "explorer_url": "https://iotascan.com/mainnet/object/0xba55c76d..."
     }
     ```
   - Classification rule (deterministic, zero guessing): `is_siv_real = True` when `brand == brand.upper()` AND `vin_hash_prefix` is NOT the `12x` repeated demo Ford Fiesta (`WF0JXXGAHJKD30348` / `931f2c16a6d1`) AND NOT `FAKEFK098FR000000`!
2. **`orobo_dpp_store.data.en18223_verified_partners.featured_passports[]` (`0 SU` cached + verified against live `TraceabilityStore` hashes):**
   - Emits `8–10` clickable sample passports covering every proven entity (`VDL Bus 504 kWh`, `VDL Bus 251.75 kWh`, `VDL Bus 432 kWh`, `Spierings Crane 31.97 kWh`, `GLC Recycle 100 kWh`, `MoovWave GM100`, `Alba Concepts ALBA-001 [demo]`) with exact `dpp_uuid`, `company`, `eu_vat`, `product_model`, `category`, `rated_energy_kwh`, `mass_kg`, `sha256_prefix`, `lock_days`, `mint_date_utc`, `passport_url` (`https://orobo.io/dpp/<uuid>`), `is_demo`, and `explorer_url`!
3. **`featured_proof_cards` helper inside `objectid_partners_live`, `incucai_argentina`, `siemens_sirius_trails`, `jumbo_block_dual`, `wot_id_registry`, and `twin_corridor_forensics`:**
   - Ensure each already-collected section exposes at least `1–3` concrete verified object IDs / TX digests (`DLT.GREEN` latest `OIDDocument`, `Lizard Medical Pedana Postura`, `ITWAY/ICOY Forklift`, `INCUCAI` National Root + latest SINTRA C20, `Siemens SIRIUS 3RW55` Trail #1, `Jumbo Block` latest `JB-ANCHOR-V1` + `jb-integrity` release, `TWIN` Era-2 proof + Regime-1A `aig:` object) so every Proof Card links to a real, clickable Mainnet object!

---

# SECTION 4 — Zero-Overlap Phase-8B Execution Ownership Matrix

*(Launches immediately after Phase-8A commit & push completes!)*

| Worker | Strict File Ownership (ZERO Overlap!) | Concrete Phase-8B Deliverables |
|---|---|---|
| **`@infra-macro-forensics`** | `pipeline/collectors/realworld_live.py`, `tests/test_new_collectors.py`, `data/snapshot.json`, `web/data/snapshot.{json,js}` | Add `0 SU` batched `car_passports[]` RPC collector (`86` live `CarNFT`s) + `orobo` `featured_passports[]` + sample verified object IDs for ObjectID/Incucai/Siemens/Jumbo/TWIN; run `pytest -v` + live `fetch_snapshot.py` & sync byte-identical `snapshot.{json,js}`! |
| **`@ux-flow-designer`** | `web/modules/proof_cards.js` (NEW), `web/modules/swiss2_modules.css`, `web/modules/twin_corridor_explorer.js`, `web/index.html`, `web/app.js` | Build unified `proof_cards.js` (`openProofCard`, `closeProofCard`, `renderProofCardGrid`, `bindProofCards`, `proofEmblemSvg` Swiss monogram/silhouette library) + `.sw2-pc-*` CSS (G2/G7 compliant); add clickable Tier-1 Proof Cards inside `twin_corridor_explorer.js`; wire `proof_cards.js` + `otomorph_orobo_gallery.js` in `index.html` and mount Otomorph & Orobo galleries cleanly on `#realworld`, `#project/otomorph-car-nft`, and `#project/orobo` in `app.js`! |
| **`@otomorph-rails-hunter`** | `web/modules/otomorph_orobo_gallery.js` (NEW) | Build `renderOtomorphGallery` (lazy IPFS photos + instant SVG car fallback, SIV-real default filter + All 86 toggle, clickable Car Proof Cards) AND `renderOroboGallery` (company-badged VDL/Spierings/GLC/MoovWave/Alba cards + 364-private strip, clickable EN 18223 Proof Cards) using `window.IotaSw2.proofEmblemSvg` & `openProofCard`! |
| **`@turing-salus-forensics`** | `web/modules/salus_explorer.js`, `web/modules/turing_explorer.js` | Upgrade `salus_explorer.js` to sleek compact single-row 5-step progress rail + 3 periodic-element featured cards + all-33 clickable rows opening `openProofCard()`; wire clickable `openProofCard()` on TuringCerts' 4 strictly on-chain verified issuers (preserving collapsed Press drawer!). |
| **`@markets-defi-forensics`** | `web/modules/protocol_directory.js` | Delegate `otomorph-car-nft` → `renderOtomorphGallery` and `orobo` → `renderOroboGallery`; add clickable Proof Card strips (opening `openProofCard()`) inside inline dossiers for ObjectID, WoT-ID, IncucaiID, Siemens, Jumbo Block, and IOTA Trade Finance! |
| **`@site-auditor`** | Read-only QA (scratch verification scripts + live screenshots) | Run `pytest -v`, `node --check`, full `python tests/verify_web.py` (Exit `0`, `72/72` Mobile Gate G1–G7 + `file:///`), live Playwright verification clicking Proof Cards across Otomorph, Orobo, Salus, TuringCerts, ObjectID & TWIN on Desktop (`1440×900` modal) + Mobile (`390×844` & `360×800` thumb-zone Bottom Sheet, `0` broken images, `overflowX = 0`, `0` errors), and flag crisp live screenshots! |
