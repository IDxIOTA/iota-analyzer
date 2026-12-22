# Forensik-Dossier: Unidentifizierte Move-Pakete (Radar-Top-15 + historische Riesen)

**Stand:** 2026-12-14 · **Methode:** Sentio-SQL (`iota.move_calls`, `iota.transactions`) +
IOTA-JSON-RPC (`iota_getNormalizedMoveModulesByPackage`, `iota_getObject`,
`iota_getTransactionBlock`) + Deployer-Census (alle Publish-/Upgrade-TX der
betreffenden Wallets, per RPC aufgelöst) + Web-Recherche.
**Kosten:** ~39.000 Sentio-SU (≈ 0,02 % des Gratis-Kontingents 200 Mio. SU/Monat).

Jede Aussage unten ist direkt an der Kette prüfbar: Paketlinks zeigen auf
iotascan, Publish-Digests auf die jeweilige Erstellungs-Transaktion.
Konfidenzstufen: **bewiesen** (On-Chain-Fingerabdruck eindeutig) ·
**hoch** (mehrere unabhängige Indizien, Restzweifel benannt) ·
**offen** (Name nicht belegt, Evidenzlage dokumentiert).

---

## 1. Ergebnisübersicht

| # | Paket (Kurzform) | Zuordnung | Konfidenz | Deployer-Wallet | Status |
|---|---|---|---|---|---|
| 1 | `0x1b33a3cf…` (anchor) | Flash-Borrow-Bot-Loop, Name unbekannt | offen | `0x8779ca52…` | inaktiv seit 2026-12-09 |
| 2 | `0x65034c53…` (iotapunks) | **IOTA Punks** NFT-Collection | bewiesen | `0x8bfa0f4b…` | Mint-Welle beendet |
| 3 | `0x0000…107a` | IOTA Systempaket (Stardust-Kompatibilität) | bewiesen | System (`0x0…`) | live, kein Protokoll |
| 4 | `0xeeec69cc…` (arena) | Gaming-Arena (Operator-Modell), Markenname offen | offen | `0x351b74d5…` | live seit 2026-12-08 |
| 5 | `0xb6200217…` (stake_entries) | **Pools Finance** Standalone-Staking | hoch | `0x9bd84e61…` | live |
| 6 | `0x9f1ce3f4…` (pool) | **TokenLabs Forge** AMM (v3) | bewiesen | `0x55556790…` (= TokenLabs) | live |
| 7 | `0x86aa277c…` (incentive) | **Virtue Money** Incentive-Checker | bewiesen | `0xf67d0193…` | live |
| 8 | `0x7400af41…` (account) | **Virtue Money** Account-Lib | bewiesen | `0xf67d0193…` | live |
| 9 | `0x4d628110…` (core) | **LiquidLink** Invitation-Registry | hoch | `0xd6a54ff7…` | reaktiviert 2026-11 |
| 10 | `0xf603fd31…` (bank) | Flash-Loan-Bank, Name offen | offen | `0x6f5dab30…` | live (Bot-Nutzung) |
| 11 | `0x3286665f…` (offline_messages) | **WoT-ID** Offline-Mailbox | bewiesen | `0x9ec28685…` (v2) | live |
| 12 | `0x1fcc7555…` (point_manager) | **Virtue Money** Punkte-System | bewiesen | `0xf67d0193…` | live |
| 13 | `0x661937ee…` (vault) | Claim-Pass-Airdrop-Vault (Serien-Deployer) | hoch (Typ) | `0xb8b1380e…` | live, 1 Sender |
| 14 | `0x9d2108dc…` (bank) | Bank mit Deposit/Withdraw-Permits, Name offen | offen | `0xb9cf086f…` | live (2-Wallet-Loop) |
| 15 | `0x365c5a0b…` (songs) | Musik-Katalog-Anchoring (Einmal-Batch), Label offen | offen | `0x7a9afb1a…` | ruhend |

**Historische Riesen** (alle tot, 0 TX in 30 Tagen): `spam` (5,09 Mio. TX),
`free_nft` (1,48 Mio.), `otterfly_1/2/3` + `aylab_1/2/3` (je ~1,06 Mio.) —
Details in Kapitel 6.

**Zusammengehörige Cluster (Kernbefunde):**

- **Virtue Money** ist kein 4-Pakete-Protokoll, sondern eine **21-Pakete-Suite**
  eines einzigen Deployers — die Registry enthielt nur die 4 Kernpakete.
- **WoT-ID** hat seine Deployer-Wallet gewechselt (`0x45745c3d…` → `0x9ec28685…`);
  `offline_messages` ist die Mailbox-Komponente desselben Teams.
- **TokenLabs** betreibt mit Forge eine Bonding-Curve + AMM — die beiden
  „unbekannten“ Pool-Pakete plus Curve-Factory gehören dazu (zwei Wallets).
- Die beiden `bank`-Pakete sind **nicht** verwandt (0 gemeinsame TX all-time).

---

## 2. Cluster Virtue Money — die „DeFi-Suite“ ist Virtue (bewiesen)

**Kernbeweis (dreifach):**

1. **Struct-Namen:** Incentive-Paket enthält die Structs `VirtueBorrowIncentive`
   und `VirtuePoolIncentive`; das Point-Paket enthält `VirtuePointWitness`.
   Das sind vom Autor hartcodierte Produktnamen — kein Zufall möglich.
2. **Deployer-Identität:** Alle Pakete wurden von `0xf67d0193e9cd65c3c8232dbfe0694eb9e14397326bdc362a4fe9d590984f5a12`
   veröffentlicht — derselben Wallet wie die vier bereits registrierten
   Virtue-Pakete (VUSD-Coin + Vault v1/v2/v3). Census: 39 Publish-/Upgrade-TX.
3. **Code-Referenzen:** Alle registrierten Virtue-Pakete referenzieren das
   Account-Paket (`0x7400af41…`) als Bibliothek; das Incentive-Paket
   referenziert Account + Vault-v1. Friend-Deklarationen verknüpfen die Pakete
   versionsübergreifend.

**Publikations-Chronologie (Auszug aus dem Census):**

- 2025-06-19, 07:00–07:12 UTC — vier Publishes in zwölf Minuten:
  account (`5aZ2aG8J…`), Preis-Orakel (`6EPZWU2w…`), VUSD-Coin (`7Mozifhk…`),
  Vault-Prototyp (`FyH1JjsW…`).
- 2025-06-23/25 — Vault v1 (`0xcdeeb40c…`), Rule-Pakete (Pyth/Cert/Whitelist),
  Stability-Pool v1 (`0xc7ab9b93…`).
- 2025-07-24/25/29 — mehrere Borrow-Incentive-Iterationen (alle später ersetzt).
- 2025-09-12 — aktuelles Incentive-Paket (`0x86aa277c…`).
- 2025-10-28/29 — Punkte-System: Vorgänger `0x745a1c67…` (zweite Wallet
  `0x6ff423cb…`, Juli–Oktober 2025, 8.301 TX) endet am 29.10. um 01:53 UTC;
  Nachfolger `0x1fcc7555…` startet 14 Minuten später (02:07). Wallet-Wechsel
  innerhalb desselben Teams.
- 2026-02-09 — `vcert_rule`; 2026-08-26 — `switchboard_rule` (nur 205 Calls in
  drei Tagen, Testburst); 2026-09-17 — `recovery`-Paket (1 Call).

**Vollständige Suite (jetzt in der Registry, 21 Pakete):**

| Paket | Rolle | TX all-time | TX 30d | Anmerkung |
|---|---|---|---|---|
| `0xd3b63e60…` | VUSD-Coin | — | — | registriert |
| `0xcdeeb40c…` / `0x34fa327e…` / `0xb0ca0191…` | Vault v1/v2/v3 (CDP) | — | 224 (gesamt) | registriert |
| `0x3dd951f4…`, `0x9dc7e7df…`, `0xfe91ba27…` | Vault-Vorgänger (19.–23.06.2025) | klein | 0 | neu ergänzt |
| `0x7400af41…` | Account-Lib (`account`, `double`, `float`, `linked_table`) | 41.688 | 422 | Radar-Paket #8 |
| `0x7eebbee9…` | Preis-Orakel (`aggregater`, `collector`, `listing`, `result`) | 11.679 | 94 | publiziert 07:05 am 19.06.2025 |
| `0xc7ab9b93…` → `0x71aee053…` | Stability-Pool v1 → v7 (`balance_number`, `stability_pool`) | 306 → 2 | 0 | direkte Calls selten; Nutzung läuft über Vault-PTBs |
| `0x86aa277c…` | Incentives (`borrow_incentive`, `pool_incentive` + Events) | 33.074 | 428 | Radar-Paket #7 |
| `0x1fcc7555…` | Punkte (`config`, `point`, `point_manager`) | 15.683 | 224 | Radar-Paket #12, v6 |
| `0x745a1c67…` | Punkte-Vorgänger (Wallet `0x6ff423cb…`) | 8.301 | 0 | endet 2025-10-29 01:53 UTC |
| `0xed5a8dac…` | `pyth_rule` (Vault-Checker) | 11.272 | 0 | tot seit 2026-08-27 |
| `0x01edb9af…` | `cert_rule` | 10.907 | 63 | live |
| `0x2c331733…` | `vcert_rule` | 3.318 | 22 | live seit 2026-02-09 |
| `0x39fb7adf…` | `switchboard_rule` | 205 | 0 | nur Testburst 26.–28.08.2026 |
| `0x23081899…` | `whitelist_rule` | 14 | 0 | praktisch ungenutzt |
| `0x24e3bae5…` | `pyth_lazer_rule` (externer Deployer `0x231b8f89…`) | 181 | 94 | Nachfolger der Pyth-Rule; nur in Virtue-PTBs aufgerufen |
| `0x732ce638…` | `recovery` | 1 | 0 | einziger Call 2026-10-01 |

**Transaktions-Anatomie (30 Tage, Co-Invocation):** Jede Virtue-PTB berührt
gleichzeitig Vault-v3, Account, Incentive-Checker und Punkte (`emit_point`):
224 gemeinsame TX — Sender-Listen der drei Radar-Pakete sind identisch
(Top-Sender `0x3ad8d88c…` mit 71/71/70 TX = Crank-/Keeper-Wallets).
In denselben PTBs erscheinen außerdem Preis-Orakel (94), `pyth_lazer_rule` (94),
Pyth Lazer selbst (94), `cert_rule` (63), `vcert_rule` (22), Stability-Pool v4
(163). Wichtige Einordnung: Die Registry-Ergänzung ändert die Virtue-30d-TX-Zahl
im Dashboard kaum (gleiche PTBs), vervollständigt aber Paket-Lineage und
Fee-attribution pro Paket.

Sinkende Tendenz: Account 17.533 TX/360d → 422/30d; Incentive ähnlich.
Virtue ist im 2. Halbjahr 2026 deutlich ruhiger geworden.

---

## 3. Cluster WoT-ID + Offline Messages (bewiesen)

**Offline-Messages-Pakete:**

| Paket | Version | Deployer | Publish | TX all-time | Letzte TX |
|---|---|---|---|---|---|
| [`0x7e0e6ec6…`](https://iotascan.com/mainnet/object/0x7e0e6ec613c494f22718bfe774e5ddad19119ddda9edce34fc6940a6093f1bdf) | v1 (12 Funcs) | `0x45745c3d…` | 2026-07-25T12:32:18Z (`GHhBXBqi…`) | 216 | 2026-10-28 |
| [`0x3286665f…`](https://iotascan.com/mainnet/object/0x3286665f7e994354d5a8c73dbc82ac04398de34c7bf68945f85a5927e4758e7d) | v2 (16 Funcs, +TTL/Expiry) | `0x9ec28685…` | Upgrade 2026-11-01 | 256 | live (229/30d) |

**Beweis der Zugehörigkeit:** Der v1-Deployer `0x45745c3d1ef637cb8c920e2bbc8b05ae2f8dbeb28fd6fb601aea92a31f35408f`
ist exakt der Wallet, die die komplette registrierte WoT-ID-Lineage v1–v11
publiziert hat (Census: 32 Publish-/Upgrade-Einträge, u. a.
`0x7638a51d…` v1 → `0x09d38cef…` v11) — `offline_messages` war ihre
allerletzte Publish am 25.07.2026. Der v2-Betreiber `0x9ec28685…` upgradet seit
22.07.2026 die WoT-Lineage weiter (v12–v20; v20 `0xa57cb705…` gestartet am
13.12.2026) **und** betreibt `offline_messages` v2. Die WoT-Pakete enthalten
selbst ein `mailbox`-Modul — die Offline-Dropbox (verschlüsselte Nachrichten
mit TTL, `deposit_message` 115 / `claim_message` 102 in 30d) ist die
netzwerkunabhängige Erweiterung derselben Komponente. 15 Sender in 30d,
verteilt (Top-Sender nur 51) — echte Nutzer, kein Bot.

**Befund für die Registry:** WoT-ID hat Mitte 2026 die Deployer-Wallet
gewechselt. Beide Wallets + 3 Pakete (v20, offline v1/v2) sind jetzt eingetragen.

## 4. Cluster TokenLabs Forge (bewiesen / hoch)

**Deployer-Census von `0x5555679093281ffa85c51c24b55fc45ff0f1bb6a57c0bee2c61eae3d5b54ae7c`:**
TLN-Token (`0xb63c0471…`, 01.08.2025), `simple_payment` (`0xaa560ead…`),
vIOTA-Certificate v1+v2 (die registrierten TokenLabs-Kernpakete) — und die
AMM-Pools. Das Radar-Pool-Paket wurde von genau dieser Wallet auf v3 upgradet
(04.10.2026, `Cse5eiQd…`). TokenLabs ist damit der Betreiber der
AMM-Pools `0x9f1ce3f4…` (1.545 TX all-time, 447/30d, Swaps via
`swap_a_to_b_returning` 243 + `swap_b_to_a_returning` 159 in 30d).

**Vorgänger-Paket & Curve-Factory (zweite Wallet `0x89a5f5df…`):**

- [`0xf1b6e1fb…`](https://iotascan.com/mainnet/object/0xf1b6e1fb384d4d308aa97722066ab93a801b071552ca647c2f4504c2928079cb)
  — Pool v1, publiziert 2026-05-18 19:56 UTC (`AGdULRqu…`), 720 TX all-time,
  weiterhin live (124/30d). Gleiches Modul (`pool`), fast gleiche Structs
  (`GlobalRegistry`, `FactoryTrusted/Untrusted`, `PairReservation` — das
  Cetus-AMM-Designmuster).
- [`0x89c445e6…`](https://iotascan.com/mainnet/object/0x89c445e60dd5f4fd7586c400c8b37c339851efa847634a042ef7b4de376efa22)
  — `curve`/`factory`/`graduation` (Bonding-Curve-Launcher), 1.432 TX,
  publiziert in derselben Minute.
- Am selben Abend (20:10 / 22:23 UTC) upgradet/publiziert die TokenLabs-Wallet
  eigene Pool-Pakete — koordiniertes Vorgehen zweier Wallets desselben Teams.
- Das passt exakt zur öffentlichen Produktbeschreibung von TokenLabs **Forge**:
  „Anyone can launch a token on IOTA with a bonding curve that graduates
  automatically to an AMM“ (tokenlabs.network).
- Co-Invocation: Pool-v3-TX berühren Pool-v1 in 114 Fällen (30d) — v3-Swaps
  routen teilweise über v1-Pools/LP-Typen.

**Folgepaket `0x0559c5bd…` (pool v2):** genau 1 Call all-time (der Upgrade-Moment
am 18.05.2026) — verworfene Iteration, nicht registriert.

Top-Sender des Pool-v3 sind u. a. die Bank2-Deployer-Wallet (173 TX) und eine
Virtue-Crank-Wallet (29 TX) — Arbitrage-/Routing-Verkehr, kein organisches
Retail-Volumen.

---

## 5. Einzelpakete im Detail

### 5.1 IOTA Punks — `0x65034c53…` (bewiesen)

- **Paket:** [`0x65034c5392fbc59cc5b6d20a4e5980a0dc4cd65fe6c5762d8f5b4fe0c9e2cd31`](https://iotascan.com/mainnet/object/0x65034c5392fbc59cc5b6d20a4e5980a0dc4cd65fe6c5762d8f5b4fe0c9e2cd31),
  Modul `iotapunks`, Structs u. a. `IotaPunk`, `Traits`, `RelayerCap`,
  `AdminCap`, `Collection`; Funktionen u. a. Trait-Getter
  (`beard`, `hair`, `headwear`, `clothing_color`, `facewear`), `rarity`,
  `ranking`, `mint_by_relayer`, `team_mint`, `batch_team_mint`, `freeze_collection`.
- **Deployer:** `0x8bfa0f4ba8ab9b2849e8fb99bcd4d43b9fdab2cf84f20e5d7a117ad74ab165ea`,
  Publish `7UtDer3e1N3AsqDneRGdaW77pgeNvNZzH4RyhZuS5kzG` am 2026-04-14T08:26:27Z
  (einzige Publish dieser Wallet).
- **Nutzung:** 10.441 TX all-time. Neuer Rhythmus exakt wie der öffentliche
  L1-Bridge-Prozess (iotapunks.com): Trickle Apr–Nov 2026 (≤14/Tag),
  dann Bridge-Mint-Welle 02.12.: 734 · 03.12.: 2.717 · 04.12.: 3.000 ·
  05.12.: 3.486 = 9.937 TX — deckt sich mit der publizierten Zahl
  „Bridged to L1: 10.440“ (10.441 On-Chain-Calls inkl. Trickle).
- **Sender:** einziger aktiver Sender in 30d ist die Relayer-Wallet
  `0x8ccc495e…` (≠ Deployer) — Nutzer zahlen auf L2, der Relayer prägt auf L1.
  `new_traits` + `mint_by_relayer` immer gepaart (9.937×).
- **Web:** iotapunks.com — 15.555er Collection, 32×32-Pixelart,
  $PUNK-Token-Ökonomie, L2 (`IOTA EVM`, Chain-ID 8822) → L1-Bridge.

### 5.2 Pools-Finance-Staking — `0xb6200217…` (hoch)

- **Paket:** [`0xb62002179b008534f36eac97075f8822dd47bf287757bccce6671e7870ed747f`](https://iotascan.com/mainnet/object/0xb62002179b008534f36eac97075f8822dd47bf287757bccce6671e7870ed747f),
  Module `stake`/`stake_config`/`stake_entries` (Entry-Funktionen: `stake`,
  `unstake`, `harvest`, `register_pool`, `deposit_reward_coins`,
  Emergency-/Admin-Setzer), Structs `StakePool`, `UserStake`, `GlobalConfig`.
- **Kernindizien:** (1) Das registrierte Pools-Finance-Paket `0x8426aee0…`
  (AMM v4) enthält **exakt dasselbe Modul-Triplett** `stake`/`stake_config`/
  `stake_entries` — Code-Fingerabdruck, keine generischen Namen.
  (2) Diese Module im AMM-Paket haben **0 Calls all-time** — sämtliches
  Staking läuft über das Standalone-Paket (63.575 TX all-time, 2.027/30d).
  (3) Staking-TX ko-okkurrieren mit Pools-Swaps.
- **Deployer:** `0x9bd84e617831511634d8aca9120e90b07ba9e4fd920029e1fe4c887fc8599841`
  — nicht identisch mit den beiden AMM-Deployer-Wallets (03.01.2026 publiziert,
  `GiXmMakV…`; v2 `0xaf720252…` mit nur 3 Calls übersprungen; v3 `0xd5c9963e…`
  parallel mit 5.787 TX). Vermutlich drittes Team-/Contributor-Wallet.
- **Nutzung:** 154 Sender/30d, verteilt (Top 172) — organisches Retail-Staking:
  `harvest` 1.070 · `stake` 767 · `unstake` 167 (30d).

### 5.3 LiquidLink — `0x4d628110…` (hoch)

- **Paket:** [`0x4d62811016a2e0a3a44adcdaaf1f8fc46aa2e807ccb208dfb4cb00642a668b2a`](https://iotascan.com/mainnet/object/0x4d62811016a2e0a3a44adcdaaf1f8fc46aa2e807ccb208dfb4cb00642a668b2a),
  Module `core`/`events`, Structs `State`, `AdminCap`, Events
  `InviteeAdded`/`InviteeUpdated`; einzige Entry-Funktion `init_invitation`.
- **Deployer:** `0xd6a54ff7f851b58c19729c11d210d46fd46d702b9d9caff78747de1914c934ee`
  (Publish `A55DAij4…`, 30.06.2025). Census (11 TX): zusätzlich
  `iota_liquidlink_profile`/`like`-Pakete (v1 `0xc6b57570…` 129 TX,
  v3 `0xc2d77633…` 191 TX, beide Aug 2025–Aug 2026) sowie
  Profil-/Point-/Utils-Pakete am selben Tag. Ein Schwester-`core`-Paket
  (`0x4d0f8380…`) wurde nie aufgerufen.
- **Web:** LiquidLink (liquidlink.io) ist On-Chain-Incentive-Infrastruktur mit
  Profil-NFTs, Punkte-System („Point system live on IOTA and Sui mainnet“) und
  Einladungsmechanik — alle Modul-Semantiken decken sich.
- **Auffälligkeit:** Die 380 `init_invitation`-Calls der letzten 30 Tage stammen
  **ausschließlich vom Deployer selbst** — aktive Vorbereitung einer neuen
  Invitation-Saison (Seed-Zeichnung), keine Fremdnutzung.

### 5.4 Anchor — `0x1b33a3cf…` (Name offen, Verhalten bewiesen)

- **Paket:** [`0x1b33a3cf7eb5dde04ed7ae571db1763006811ff6b7bb35b3d1c780de153af9dd`](https://iotascan.com/mainnet/object/0x1b33a3cf7eb5dde04ed7ae571db1763006811ff6b7bb35b3d1c780de153af9dd),
  Module `anchor`/`assets_bag`/`request`. Structs: `Anchor`
  (Felder: `0x2::borrow::Referent<AssetsBag>`, `state_metadata`, `state_index`),
  `Receipt` (Hot-Potato-Beleg), `AssetsBag`, `Request`, `Message`,
  `RequestEvent`. Publish-Abhängigkeiten: `0x2`, `0x1`, `0x107a`.
- **Deployer:** `0x8779ca52589fd6f4ca1776b63b200a7b8f9fd71f2c4d386a987dfdb24569fc5e`,
  Publish `3bai1oJTEnqqxDp7XBs6Vdg8LFmcNFQ7W2hVjAXZgeTR` am
  **2025-05-05T09:13:15Z — wenige Stunden nach Mainnet-Genesis** (erste TX
  09:16 UTC). Einzige Publish dieser Wallet; UpgradeCap liegt bei ihr.
- **Verhalten:** Jede Transaktion führt exakt `borrow_assets` →
  `transition` → `return_assets_from_borrow` aus (30d je 94.345×) — eine
  Flash-Borrow-Schleife. 99,85 % aller 30d-TX stammen von **einer** Bot-Wallet
  `0x7b4a34f6a011794f0ecbe5e5beb96102d3eef6122eb929b9f50a8d757bfbdd67`
  (≠ Deployer). Begleitend wird fast immer das Systempaket `0x107a`
  (Asset-Extraktion) berührt (94.388 gemeinsame TX).
- **Verlauf:** 6.271.298 TX all-time. Wochenvolumen: Spitze ~145.000/Woche
  (Juli 2025), danach stetiger Zerfall auf ~17.000/Woche (Okt/Nov 2026),
  dann Stillstand (letzte 7 Tage: 5 TX; letzte Aktivität 2026-12-09).
  Einordnung: langlebiger Test-/Arbitrage-Bot, kein organisches Protokoll.
  Die `*_for_migration`-Funktionen deuten auf Stardust→Rebased-Migrations-
  Werkzeugnutzung am Genesis-Tag hin — der Bot-Betreiber ist unbekannt.
- **Nicht in der Registry aufgenommen** (kein belegter Protokollname; würde
  sonst 94k Bot-TX/30d als „DeFi“ verbuchen).

### 5.5 Arena — `0xeeec69cc…` (Typ bewiesen, Markenname offen)

- **Paket:** [`0xeeec69cc984a6bb2d5b3937dc9f74b4e099e3e87c9d77bc96787a32f5b912eee`](https://iotascan.com/mainnet/object/0xeeec69cc984a6bb2d5b3937dc9f74b4e099e3e87c9d77bc96787a32f5b912eee),
  ein Modul `arena`, 21 Funktionen, Structs u. a. `Arena`, `AdminCap`,
  `OperatorCap`, `SupportKey`; Entry-Funktionen ohne Operator-Bezug:
  `join`, `open_stake`, `unlock`, `top_up`, `donate_all`, `withdraw_all`.
- **Deployer:** `0x351b74d5d8b4cd926bc89c5566bc89cb555dfa01ac2e4b49069e1d7f62439018`,
  Publish `64DmR7QzdD4goPrSNxRKhwLcw3T6ox6i3j7X8ex6ewRh` am 2026-12-08T12:08:56Z
  (einzige Publish).
- **Verhalten (Server-Operator-Modell):** 2.252 TX in 6 Tagen. Eine
  Operator-Wallet `0x914dc216…` sendet 94 % (`heartbeat` 1.584×,
  `record_kill` 357× = Spielserver meldet Herzschlag + Spieler-Kills),
  Spieler-Wallets dagegen selten (`join` 72×, `unlock` 71×, `open_stake` 18×).
  Starttage: 159 → 292 → 302 → 757 → 314 → 293 TX/Tag (08.–13.12.).
- **Offen:** Welches Spiel/Studio dahintersteht, ist öffentlich nicht belegt
  (Web-Recherche ohne Treffer). **Nicht registriert** — nach Namensklärung
  als neue Entität nachtragbar.

### 5.6 Die zwei „Bank“-Pakete — keine Verwandtschaft (bewiesen)

Beide heißen Modul `bank` mit Structs `Bank`/`BANK`/`BalanceKey`/`AdminCap`/
`Permit`, sind aber **unabhängige Implementierungen**:

| | `0xf603fd31…` (Flash-Bank) | `0x9d2108dc…` (Permit-Bank) |
|---|---|---|
| Deployer | `0x6f5dab30…` | `0xb9cf086f…` |
| Publish | 2026-06-05 (`78WCMhc4…`) | 2026-04-08 (`FZnrYyra…`) |
| Funktionen | 20 (u. a. `flash_borrow`, `flash_repay`, `issue_permit`, `set_fee`, `pause`) | 6 (`deposit`, `withdraw`, `issue_permit`, `burn_permit`, `create_bank`, `balance_of`) |
| TX all-time / 30d | 3.920 / 288 | 22.213 / 195 |
| Sender-Muster 30d | 4 Wallets à ~70 TX, `flash_borrow`=`flash_repay`=286 | 2 Wallets (98+97), `deposit`=`withdraw`=195 |
| Begleitung | Pools-Finance-Core (286), Swirl, TokenLabs-Cert — Arbitrage-Routen | — |

**Harter Negativbefund:** Paket-Overlap all-time = **0 TX**. Beide wurden nie
in derselben Transaktion aufgerufen (die identische `last_seen`-Minute im
Snapshot war Zufall zweier Bot-Loops).

**Zusatzbefunde:**

- Der Flash-Bank-Deployer `0x6f5dab30…` publizierte im September 2026 zusätzlich
  eine NFT-Marktplatz-Lineage (`kiosk_market`, `marketplace`, `nft_factory`,
  `primary_sale`, 6 Pakete an einem Abend) — zusammen nur 10 Calls all-time,
  praktisch ungenutzt. Profil: Entwicklungswerkstatt für NFT-/DeFi-Bausteine.
- Der Permit-Bank-Deployer `0xb9cf086f…` taucht als Top-Sender bei
  TokenLabs-Pool-v3 (173 TX) und als #3-Sender bei Anchor (19 TX) auf —
  ein aktiver Trader-/Bot-Betreiber, kein separates Protokoll-Team.

### 5.7 Vault-Claime — `0x661937ee…` (Typ hoch, Betreiber offen)

- **Paket:** [`0x661937ee7f999fc4040464bd3de66ba413c2644d3970b7027dece7773f2663bf`](https://iotascan.com/mainnet/object/0x661937ee7f999fc4040464bd3de66ba413c2644d3970b7027dece7773f2663bf),
  Modul `vault`, Structs `Vault`, `ClaimPass`, `ClaimPassVerifyMessage`;
  Funktionen `create_vault`, `add_coin`, `claim_coins_with_pass`,
  `get_claim_pass_with_signature`, `increase_received_count_with_pass` —
  ein Airdrop-/Gift-Vault, bei dem Empfänger mit einer signierten
  Berechtigung Coins abholen.
- **Deployer:** `0xb8b1380eb2f879440e6f568edbc3aab46b54c48b8bfe81acbc1b4cf15a2706c6`
  (Publish `BqFnWYic…`, 28.06.2025). **Serien-Deployer:** 37 Pakete
  (Jun 2025–Jan 2026) — ~13 `vault`-Varianten, 5× `giftdrop_iota`,
  4× `demo_coin`, 3× `gas_station`, 3× `demo_krill_coin`, Spiele
  (`chess` ×3, `tic_tac_iota` ×3, `game_2048` ×3), `tunnel`,
  `campaign_rewards`, `giverep_claim` (passt zur öffentlich belegten
  LiquidLink×GiveRep-Kampagne). Profil: experimenteller Entwickler /
  Airdrop-Infrastruktur-Dienstleister, kein einzelnes Produkt.
- **Nutzung:** 3.195 TX all-time; 30d: 222 TX, davon 218 von **einer** Wallet
  (`0x73ae75fa…`) im Dreischritt `get_claim_pass_with_signature` →
  `increase_received_count_with_pass` → `claim_coins_with_pass` —
  Verteil-Bot für laufende Drops.

### 5.8 Songs — `0x365c5a0b…` (Einmal-Batch, Label offen)

- **Paket:** [`0x365c5a0b2e833cdd5a16e54538ded66f5ff1580aa43bf9d9db6ee5a35e8cb8e2`](https://iotascan.com/mainnet/object/0x365c5a0b2e833cdd5a16e54538ded66f5ff1580aa43bf9d9db6ee5a35e8cb8e2),
  Modul `songs`, einzige Entry-Funktion `anchor_song`; Structs `Catalog`,
  `SongRecord`, `LabelCap`, `SongAnchored` mit Feldern u. a. `title`,
  `artist`, `label`, `isrc`, `audio_sha256`, `release_date`.
- **Deployer = einziger Sender:** `0x7a9afb1a0c969b293bb65c59bb8f2f8145601a1dfe6e63d991d67330741ec584`
  (Publish `G3WdWkDU…`, 2026-11-28T22:50:59Z). Am selben Abend 22:54:08–22:56:59
  UTC wurden **184 Songs in 171 Sekunden** verankert — ein Katalog-Upload
  (Batch-Anchoring eines Musik-Labels), danach keine Aktivität.
- **Offen:** Label-Identität nicht belegt. Nicht registriert (Einmalaktion).

### 5.9 Systempaket `0x107a…` — kein Protokoll (bewiesen)

- **Paket:** `0x000000000000000000000000000000000000000000000000000000000000107a`,
  12 Module: `alias`, `alias_output`, `basic_output`, `nft`, `nft_output`,
  `irc27`, `address_unlock_condition`, `expiration_unlock_condition`,
  `timelock_unlock_condition`, `storage_deposit_return_unlock_condition`,
  `stardust_upgrade_label`, `utilities`.
- Das ist das **native Stardust-Kompatibilitätspaket** der IOTA-Rebased-
  Runtime (Alias-/Basic-/NFT-Outputs der alten Stardust-Welt als Move-Objekte,
  IRC27-Metadaten). Version 2, Upgrade-Sender `0x0…0` (System), 08.05.2025.
- 9.396 TX all-time / 2.311 (30d) sind reguläre Nutzer-Extraktionen
  (`extract_assets`) und Grundrauschen (2.300 Sender/30d) — **kein
  zu attribuierendes Protokoll**. War nur im Radar, weil die Ausschlussliste
  des Radars `0x107a` nicht kannte.
- **Fix:** Aufnahme in die Registry unter `iota-system` — das Radar schließt
  registrierte Pakete automatisch aus.

---

## 6. Historische Riesenpakete (alle tot — per Modul-Suche zurückgeholt)

Methodisch: Die Radar-Top-15 sieht nur 30 Tage. Über eine Sentio-Suche auf
die Modulnamen (`spam`, `free_nft`, `otterfly_*`, `aylab_*`) kamen die
Pakete mit den größten Allzeit-Volumina zurück ins Bild. Alle haben
aktuell 0 TX/30d und fallen daher nicht ins Dashboard-Radar — sie erklären
aber die Allzeit-Buckets (z. B. `defi_bridge_native` all-time).

| Paket | Modul | Deployer | Publish | TX all-time | Aktivitätsfenster |
|---|---|---|---|---|---|
| [`0x206501fb…`](https://iotascan.com/mainnet/object/0x206501fb7068b78c2fe3c827a019a6490c9b2aa3dbcd80071b7813e7d56a05c7) | `spam` (+`icon`) | `0xd3906909…` | 2025-08-14 | 5.093.827 | 14.08.2025 – 17.03.2026 |
| [`0x86a84861…`](https://iotascan.com/mainnet/object/0x86a84861b13936bc8f1428645743d7d2f5cf7211cec6b9e56ba079ce34444c27) | `free_nft` | `0x2cd37802…` | 2026-02-03 | 1.484.566 | 03.02. – 15.03.2026 |
| [`0x35fa1824…`](https://iotascan.com/mainnet/object/0x35fa18242ac21488acad5214cad9df140ecfc2fd86591458a6bc65afa92b8eab) | `otterfly_1` | `0xfe407119…` | 2025-07-30 | 1.072.586 | 30.07. – 31.12.2025 |
| [`0x2d8ae580…`](https://iotascan.com/mainnet/object/0x2d8ae580ee457e3d9c86508da8659d877ee49c01f19c231907dbadeba6eeb78e) | `otterfly_2` | `0xfe407119…` | 2025-07-30 | 1.073.025 | 30.07. – 31.12.2025 |
| [`0x467c17f5…`](https://iotascan.com/mainnet/object/0x467c17f519710abef65fb131fbf5698e93ec5f0afc08593aa7199d430dcbc337) | `otterfly_3` | `0xfe407119…` | 2025-08-01 | 1.057.048 | 01.08. – 31.12.2025 |
| [`0x18f7a02f…`](https://iotascan.com/mainnet/object/0x18f7a02f87e3611870a057e150b5e7313f0087e4df199ac982ea57f38d6b3b30) | `aylab_1` | `0xfe407119…` | 2025-08-01 | 1.058.669 | 01.08. – 31.12.2025 |
| [`0x850390d6…`](https://iotascan.com/mainnet/object/0x850390d6d33626f132214b5c99ccda5363f502ccd7dc61f9b7685b505ebd079d) | `aylab_2` | `0xfe407119…` | 2025-08-01 | 1.057.876 | 01.08. – 31.12.2025 |
| [`0xbf1e1f47…`](https://iotascan.com/mainnet/object/0xbf1e1f471d7f7b54e1c13ffbd0cb96d72b12c206cb27663bc130edaf45599b95) | `aylab_3` | `0xfe407119…` | 2025-08-01 | 1.058.577 | 01.08. – 31.12.2025 |
| [`0xb17286aa…`](https://iotascan.com/mainnet/object/0xb17286aa03512a1c4cf6465666ea80abe91d2e9d57265b9eb1507e2596419aea) | `aylab_nft` | `0x5e60e1ba…` | 2025-07-07 | 45 | nur 07.07.2025 |

**Befunde:**

- **OtterFly ×3 + AyLab ×3:** Sechs baugleiche NFT-Mint-Pakete
  (`mint_to_sender`, `burn`, `transfer`; Structs `OtterFly{n}NFT`/`Aylab{n}NFT`),
  alle von `0xfe407119a75c69efebc82764e22e99429c3f5723f9b2e19c848789d8167e2cdb`
  innerhalb von 48 Stunden publiziert (30.07.–01.08.2025). Je ~1,06 Mio. TX —
  identische Zählerstände lassen auf dieselbe Bot-Schleife schließen, die
  alle sechs Pakete pro Runde aufruft. Alle sechs endeten **in derselben
  Minute am 31.12.2025, 17:21–17:23 UTC** (koordinierter Kampagnen-Stopp,
  Silvester-Grenze). Das siebte Paket `aylab_nft` (andere Wallet
  `0x5e60e1ba…`, 07.07.2025, nur 45 Calls) ist der Prototyp/die Marke
  „AyLab“ — Produktion lief über die sechs Pakete der zweiten Wallet.
- **`spam`:** Kein Zähler-Spielzeug, sondern ein Epoch-Belohnungssystem
  (`EpochCounter`, `EpochStats`, `UserCounter`; `claim_user_counter`,
  `admin_set_total_epoch_reward`, `admin_pause/resume`). 5,09 Mio. TX in
  7 Monaten, verstummt seit 17.03.2026. Einordnung: Activity-/Farming-
  Mechanik („Spam-to-Earn“-Epochs), vom Betreiber selbst so benannt.
- **`free_nft`:** `mint_for_free` — Gratis-NFT-Mint-Farm, 1,48 Mio. TX in
  sechs Wochen (Feb–März 2026), seither tot.

Gemeinsam: ~13,7 Mio. TX reiner Mint-/Farming-Verkehr ohne ökonomischen
Gegenwert — sie erklären einen Großteil des historischen
`other_defi_native`-Residuals und sollten bei Allzeit-Betrachtungen
ausgeklammert werden.

---

## 7. Deployer-Register (alle im Census gefundenen Wallets)

| Wallet | Pakete (Census) | Identität / Rolle |
|---|---|---|
| `0xf67d0193e9cd65c3c8232dbfe0694eb9e14397326bdc362a4fe9d590984f5a12` | 39 Einträge (21 Pakete) | **Virtue Money** Haupt-Deployer |
| `0x6ff423cb66243ef1fb02dff88aeed580362e2b28f59b92e10b81074b49bea4e1` | 6 (3 Adressen + Upgrades) | Virtue Punkte-Team (2. Wallet, bis 10/2025) |
| `0x45745c3d1ef637cb8c920e2bbc8b05ae2f8dbeb28fd6fb601aea92a31f35408f` | 57 (32 Einträge) | **WoT-ID** Legacy-Deployer (v1–v11, Offline v1) |
| `0x9ec2868547a129b4cf8a44eec40ffaa51355230eb2ce87ef0d780a6c3195330b` | 10 Upgrades | **WoT-ID** aktuell (v12–v20, Offline v2) |
| `0x5555679093281ffa85c51c24b55fc45ff0f1bb6a57c0bee2c61eae3d5b54ae7c` | 7 | **TokenLabs** Deployer (TLN, vIOTA, Forge-Pool) |
| `0x89a5f5df176776170e46525f8cf8b87beabf9582d8013d6b5c6e72d42964477e` | 3 | TokenLabs Forge (2. Wallet): Pool v1, Curve-Factory, Airdrop |
| `0x9bd84e617831511634d8aca9120e90b07ba9e4fd920029e1fe4c887fc8599841` | 5 (3 Adressen) | Pools-Finance-Staking-Deployer |
| `0xd6a54ff7f851b58c19729c11d210d46fd46d702b9d9caff78747de1914c934ee` | 11 | **LiquidLink** Deployer |
| `0xb8b1380eb2f879440e6f568edbc3aab46b54c48b8bfe81acbc1b4cf15a2706c6` | 40 (37 Pakete) | Serien-Deployer: Vaults/Giftdrops/Games/Demos |
| `0x6f5dab302061f9db95f4d6dbbf0e25cceb2b38cb482b56bc0b00e633c44ce546` | 7 | Flash-Bank + (toter) NFT-Marktplatz |
| `0xb9cf086f7e5e7932901b00e13310cd4ea53fe891722deaea4fbe50b348efc92e` | 1 | Permit-Bank; Trader-Wallet (Pool #1-Sender, Anchor-Sender) |
| `0x8779ca52589fd6f4ca1776b63b200a7b8f9fd71f2c4d386a987dfdb24569fc5e` | 1 | Anchor (Genesis-Tag 2025-05-05) |
| `0x8bfa0f4ba8ab9b2849e8fb99bcd4d43b9fdab2cf84f20e5d7a117ad74ab165ea` | 1 | **IOTA Punks** |
| `0x351b74d5d8b4cd926bc89c5566bc89cb555dfa01ac2e4b49069e1d7f62439018` | 1 | Arena (Dez 2026) |
| `0x7a9afb1a0c969b293bb65c59bb8f2f8145601a1dfe6e63d991d67330741ec584` | 1 | Songs (Musik-Katalog) |
| `0xfe407119a75c69efebc82764e22e99429c3f5723f9b2e19c848789d8167e2cdb` | 6 | OtterFly/AyLab-Mint-Farmen (tot) |
| `0xd3906909a7bfc50ea9f4c0772a75bc99cd0da938c90ec05a556de1b5407bd639` | 1+ | `spam`-Epoch-System (tot) |
| `0x2cd378022200c182264a4f70a7c0ae0fb3007153ab68e232d51d6b0822a88e93` | 1 | `free_nft` (tot) |

Muster über alle Cluster hinweg: **Mehr-Wallet-Betrieb ist die Norm.**
Fast jedes untersuchte Protokoll nutzt 2+ Deployer-Wallets mit klarer
Arbeitsteilung (Publish-Wallet vs. Upgrade-Wallet) oder zeitlichem Wechsel
(WoT-ID, Virtue-Punkte). Für künftige Radar-Funde ist der Deployer-Census
daher Pflichtprogramm vor jeder Namensvergabe.

## 8. Offene Punkte (bewusst nicht geraten)

1. **Anchor-Betreiber:** Deployer (`0x8779ca52…`) ≠ Bot-Wallet (`0x7b4a34f6…`).
   Wer betreibt die Flash-Loop, und warum endete sie im Dezember 2026?
2. **Arena-Marke:** Operator-Modell ist klar, der Spielname nicht.
   Sender-Map der Operator-Wallet `0x914dc216…` könnte das Studio zeigen.
3. **Bank-Namen:** Beide Banks sind funktionsfähige Bausteine ohne belegte
   Marke. Der Flash-Bank-Deployer betreibt parallel einen (ungenutzten)
   NFT-Marktplatz — Suite-Name unbekannt.
4. **Songs-Label:** ISRCs der 184 Records wären on-chain auslesbar
   (`record_of`-Getter) — Label-Identifikation möglich, aber nicht erfolgt.
5. **Staking-Deployer vs. Pools-Team:** Zeitliche und personelle Verbindung
   zur Pools-Finance-Kerncrew ist plausibel, aber nicht belegt (keine
   gemeinsamen Wallets/Transaktionen gefunden).
6. **offline_messages v2 Original-Publish:** Der v1-Publish des
   `0x3286665f…`-Pakets (vor dem v2-Upgrade am 01.11.2026) ist im Census
   beider WoT-Wallets nicht enthalten — drittes Team-Wallet möglich.

## 9. Änderungen an Registry & Pipeline (14.12.2026)

**`registry/entities.yaml`** (validiert: 33 Entitäten, 167 Pakete, keine Duplikate):

- `virtue-money`: +17 Pakete (21 gesamt), Deployer eingetragen.
- `tokenlabs`: +4 Pakete (TLN-Token, Forge-AMM v1+v3, Curve-Factory), Deployer eingetragen.
- `pools-finance`: +2 Staking-Pakete, Staking-Deployer als dritte Deployer-Wallet.
- `wot-id`: +3 Pakete (Lineage v20, Offline-Messages v1+v2), beide Deployer-Wallets.
- `iota-system`: +1 (natives `0x107a`-Paket) — Radar-Ausschluss erfolgt automatisch.
- **Neu:** `iotapunks` (IOTA Punks) und `liquidlink` (LiquidLink) als eigene Entitäten.

**`pipeline/fetch_snapshot.py`:** Radar-Profile korrigiert (Virtue-Trio,
Staking, Pool, Punks, LiquidLink) und um die drei gefundenen Deployer
(offline/bank2/songs) ergänzt. Keine SQL-Änderung nötig — das Radar
schließt registrierte Pakete dynamisch aus.

**Nicht geändert:** `data/snapshot.json` (Dashboard) — die neuen
Attribuierungen (Virtue-Suite, TokenLabs-Forge, Pools-Staking, WoT-Offline,
IOTA Punks, LiquidLink) werden erst mit dem nächsten Snapshot-Refresh
sichtbar. Erwartete Effekte: Pools Finance +~2.100 TX/30d (Staking),
TokenLabs +~570 TX/30d (Forge), WoT-Framework +~230 TX/30d (Offline),
Residual „Native & Unattributed“ entsprechend kleiner.

## 10. Selbst prüfen (Anleitung)

1. **Paket & Module:** iotascan-Link beim Paket (Tabellen oben) → „Modules“
   zeigt Structs/Funktionen; alternativ JSON-RPC
   `iota_getNormalizedMoveModulesByPackage` auf `https://api.mainnet.iota.cafe`.
2. **Wer hat es gebracht:** Publish-Digest (oben je Paket genannt) auf
   iotascan öffnen → Sender = Deployer, `objectChanges.type="published"`
   zeigt `packageId` + Modulliste.
3. **Nutzung:** Sentio-Tabellen `iota.move_calls` (Filter `package = …`)
   bzw. die Radar-Tabelle im Dashboard (Tab „Unattributed Radar“,
   nach Refresh bereinigt).
4. **Zusammengehörigkeit:** identische Deployer-Adresse im Publish-Digest
   plus Modul-/Struct-Namen (`Virtue*`, `iota_liquidlink_profile`, …)
   sind die härtesten Fingerabdrücke — alle oben zitiert.
