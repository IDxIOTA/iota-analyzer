# IOTA Analyzer — UX- & Informationsarchitektur-Audit (Dezember 2026)

**Stand der Analyse:** 25. Dezember 2026 · **Live-Referenz:** `https://iota-analyzer.idxiota.workers.dev/`  
**Gemessener Snapshot:** `2026-12-25T05:59:32Z` (vollständige UTC-Tage bis `2026-12-24` · Epoche 598 · 60 Validatoren · 16 Live-Alerts)  
**Prüfumfang:** Alle **18 Live-Routen** (6 Haupt-Tabs, 4 Projekt-Dossiers, 8 Deep-Dive-Unterseiten)  
**Messverfahren:** Automatisierte Vermessung über einen lokalen statischen HTTP-Server auf `web/` mit *Playwright* (einem ferngesteuerten, unsichtbaren Chromium-Browser für objektive Layout-Messungen) in **Desktop `1440×900`** (Englisch & Deutsch) sowie **Mobile `390×844`** — **0 Konsolenfehler**.  
**Design-Leitplanke:** Bewahrung der Substanz und der **Swiss Technical Editorial**-Ästhetik (`#FFFFFF` Papierfläche, `0px` Eckenradius, `1px` Haarlinien `#E2E2E2`, `2px` Kobaltblau `#1E40AF`, `IBM Plex Sans / Mono`, `Courier Prime`) sowie strikter **`IOTA`-Einheitendisziplin** — bei deutlich ruhigerer, schrittweiser Besucherführung.

---

## Kurze Begriffserklärung vorab

Da dieses Audit bewusst aus technischer Ingenieur-Sicht und ohne unkommentierten UX-Jargon geschrieben ist, vorab fünf zentrale Begriffe der Nutzerführung:

- **Above the Fold** *(„über dem Falz“)*: Der Bildschirmausschnitt, den ein Besucher unmittelbar beim Öffnen einer Seite sieht, **bevor** er zum ersten Mal scrollt (`y ≤ 900 px` am Desktop, `y ≤ 844 px` am Smartphone).
- **Progressive Disclosure** *(schrittweises Aufdecken)*: Ein Aufbauprinzip, bei dem zunächst nur die Kernaussage und die wichtigsten 1–3 Fakten sichtbar sind, während Detailtabellen, Adresslisten und Rohdaten erst per bewusstem Klick aufgeklappt werden.
- **Informationsarchitektur (IA)**: Die Gliederung einer Website in Themenbereiche, Hierarchie-Ebenen und Klickpfade, sodass Besucher jederzeit wissen, wo sie sind und was als Nächstes kommt.
- **Wayfinding** *(Orientierung / Wegführung)*: Alle sichtbaren Hinweise (Navigation, *Breadcrumbs* = Klickpfad-Spuren wie `Real World › Salus`, Zurück-Buttons, Abschnittstitel), die beim Zurechtfinden zwischen vielen Unterseiten helfen.
- **Master-Detail**: Ein geteiltes Seitenlayout, bei dem eine Übersicht (z. B. eine Tabelle rechts) den gewählten Eintrag steuert und links daneben sofort dessen Detailansicht aktualisiert (wie heute auf `#exchanges`).

---

## 1. Executive Diagnosis: Warum eine inhaltlich starke Website aktuell „erschlägt“

Die Substanz von IOTA Analyzer ist außergewöhnlich stark: direkte On-Chain-Verifikation statt blindem Kopieren von Drittanbieter-Zahlen, transparente Trennung von 0-Fee-Konsensrauschen und echter gebührenpflichtiger Aktivität, lückenlose Real-World-Nachweise bis zum einzelnen Smart Contract. Genau das macht das Projekt wertvoll.

**Warum entsteht beim Öffnen dennoch sofort das Gefühl, „erschlagen“ zu werden?**  
Der Blick in [`docs/design-decisions.md`](./design-decisions.md) liefert den historischen Schlüssel: Bereits in Phase 2 (`R01`) lautete das Nutzer-Feedback *„Too much happening on one screen… opening the site should not overwhelm“*. Damals wurde für `#overview` eine ruhige Startseite mit exakt **zwei Modulen** (5er-KPI-Leiste + Dual-Scale-Chart) plus 3 kurzen Sprungzeilen beschlossen. In den darauffolgenden Erweiterungswellen (Wave 3 & Wave 4: Salus-Handelsregister, 16 Live-Alerts, Ecosystem-Stack-Diagramm, Adoption-Pulse, 7 neue Deep-Dive-Seiten, Real-Markets-Forensik, 2027-Projektionssimulator) wurden immer weitere hochkomplexe Blöcke **additiv auf die bestehenden Seiten gestapelt**, ohne die Seiten neu zu schneiden oder hinter Aufklapp-Ebenen zu ordnen.

Die objektiven Playwright-Messungen über alle 18 Routen legen **fünf klar bezifferbare Hauptursachen** offen:

### Ursache 1: Kein ruhiger Einstieg — sofortige Reizüberflutung *Above the Fold*
Beim Öffnen der Startseite (`#overview`, Desktop `1440×900`) empfängt den Besucher **kein einladender Hero-Bereich** *(also keine ruhige Titelseite mit klarer Kernbotschaft)*, sondern direkt ein technisches Finanz-Cockpit (`[ 01 ] EXECUTIVE SNAPSHOT — Monetary Reality, Staking Yield & Exchange Netflow`). Noch **vor dem ersten Scrollen** prasseln auf den Besucher ein:
- **416 sichtbare Wörter** und **75 Zahlenwerte** auf `#overview` (über alle 18 Routen im Schnitt **288 Wörter**, **67 Zahlen**, **7,3 Widgets** und **19,9 klickbare Elemente** vor dem ersten Scrollen).
- Spitzenwerte bei der Sofort-Dichte: **`#exchanges` mit 110 Zahlenwerten**, **`#realworld` mit 86 Zahlenwerten & 33 Buttons**, **`#real-markets` mit 86 Zahlenwerten & 10 Widgets** und **`#defi/lst-staking` mit 348 Wörtern & 75 Zahlen** noch vor dem ersten Diagramm.
- In der gesamten 11.441 Zeilen langen Anwendung (`web/app.js`) besitzt genau **1 von 18 Routen** (`#overview`) eine redaktionelle `.editorial-thesis`-Einleitung — und selbst diese steht als unscheinbare 24-Wörter-Unterzeile direkt über einer 5-spaltigen Kennzahlenwand mit Mini-Diagrammen, Emissionsgleichung, 3-Punkte-Zahlenbriefing und 4 Pfadkarten.

### Ursache 2: Extreme Seitenlängen durch fast fehlendes *Progressive Disclosure*
Fast alle Daten, Roh-Tabellen und Detailbeweise werden **standardmäßig komplett aufgeklappt** ausgeliefert. Die Folge sind endlose vertikale Papierrollen:
- **`#monetary`**: **8.951 px** (**9,95×** Desktop-Bildschirme · **10,03×** auf Deutsch · **16,87×** auf Mobile) mit **2.716 Wörtern**, **1.378 Zahlen** und einer sofort voll ausgerollten 60-Zeilen-Validatoren-Tabelle (`4.023 px` allein für Sektion 7).
- **`#realworld`**: **8.736 px** (**9,71×** Desktop · **9,97×** auf Deutsch · **19,30×** auf Mobile!) mit **7 Tabellen (65 Zeilen)**, **73 Badges** und **2.610 Wörtern**.
- **`#real-markets`**: **7.030 px** (**7,81×** Desktop · **11,39×** Mobile) mit **142 Badges** und **5 Tabellen (91 Zeilen)**.
- **`#defi`**: **6.015 px** (**6,68×** Desktop · **13,69×** Mobile) und **`#project/salus-platform`**: **5.660 px** (**6,29×** Desktop · **11,66×** Mobile).
- Über alle 18 Ansichten hinweg rendert die Website **574 Tabellenzeilen** sofort sichtbar ohne Einklapp-Schicht (nur die 4 DeFi-Protokoll-Akkordeons, die Salus-v2-Trade-Karten und ein „Alle anzeigen“-Button ab Platz 16 im Fee-Leaderboard nutzen überhaupt *Progressive Disclosure*).

### Ursache 3: Starke Inhalts-Doppelung zwischen Haupt-Tabs, Dossiers und Deep-Dives
Durch das schrittweise Anbauen neuer Analyse-Wellen erscheinen dieselben Kennzahlen und Charts an mehreren Stellen gleichzeitig:
- **`#overview` vs. `#network/wallets-builders`**: Der komplette Block *Active Wallets, Move Deployments & Gasless Sponsorship* (`849 px` hoch) steht vollständig auf `#overview` **und** nahezu deckungsgleich erneut auf `#network/wallets-builders`.
- **`#defi` vs. 6 DeFi-Unterseiten**: `#defi` rendert inline bereits ein 604-px-USDT0-Bridge-Panel, ein 700-px-Emerging/IOTA-Names-Panel sowie 4 Protokoll-Akkordeons (Pools, Virtue VUSD, LST, iBTC) — und stellt direkt darüber zusätzlich 6 große Karten hin, die auf 6 separate Deep-Dive-Seiten mit denselben Themen führen.
- **Projekt-Dossiers (alle 4)**: Unmittelbar nach dem 4-Karten-Aktivitätsstreifen (der bereits *Gas Burn All-Time* und *30D* zeigt) folgt ein weiterer 4-Karten-Block (`[ 02B ] Gas Burn Footprint & Mainnet Fee Share`), der dieselben Gas-Werte (oft `< 2 IOTA`) noch einmal aufbläht — noch **vor** dem eigentlichen Projekt-Diagramm oder Live-Uptime-Beweis.
- **`#real-markets`**: Die neuere Wave-4-Sektion (*All-Time 13 Markets*, `2.490 px`) wurde schlicht **über** die ältere 30-Tage-Forensik (`3.685 px`) geklebt — inklusive irreführendem Kopfbalken `[ REAL MARKETS · 30D ON-CHAIN FORENSICS ]` über einer All-Time-Auswertung und zwei konkurrierenden 4er-KPI-Blöcken.

### Ursache 4: Fachjargon & Entwickler-Interna im Spitzenbereich bei kaum Erklärhilfen
Besucher ohne tiefes Krypto-/Move-Vorwissen treffen im ersten Blickfeld auf ungefilterte Fachbegriffe und sogar interne Skript-Namen:
- In den Projekt-Dossiers (`#project/salus-platform`, `#project/jumbo-block`, `#project/iota-trade-finance`, `#project/twin-immutable-proof`) steht **Box `[ 02 ] ON-CHAIN ATTRIBUTION METHODOLOGY`** gleichberechtigt ganz oben neben der Projektbeschreibung — mit Texten wie *„Query 0 discovers all Move packages… while `pipeline/salus_trades.py` indexes every v2 NFT lifecycle TX…“* oder *„schema-verified `iota.events` discovery matching `::anchor::Anchored` with all 6 required ABI fields (plant, prev, from_ms, to_ms, seq, count)“*. Das gehört in eine aufklappbare Audit-Schublade (Stufe 3), nicht in die ersten 5 Sekunden!
- Gleichzeitig gibt es über alle 18 Ansichten hinweg nur **13 gerenderte `(i)`-Erklärbuttons** (für insgesamt **9 Begriffe**). **14 von 18 Seiten besitzen exakt 0 Inline-Erklärbuttons** (`#exchanges`, `#whales`, `#defi`, alle 4 Projekt-Dossiers und 7 von 8 Deep-Dives). Begriffe wie *PTB*, *TVL*, *Direct RPC vs. DefiLlama*, *AMM Spot*, *MCR / CDP*, *LayerZero OFT*, *DWR / FHC*, *Open Interest*, *Funding Rate*, *P50/P95/P99* oder *Cold Rotation* bleiben ohne schnelle Ein-Satz-Brücke stehen.

### Ursache 5: Mikro-Typografie-Dichte & Mobile-Chrome-Kompression
Eine Vermessung von `web/styles.css` (6.177 Zeilen, 270 `font-size`-Regeln) erklärt, warum selbst kürzere Seiten optisch „eng“ und technisch-hektisch wirken:
- **68,5% aller Schriftgrößen-Regeln (185 von 270)** liegen bei **`≤ 11,5 px`**, und **51,5% (139 Regeln)** sogar bei **`≤ 10,5 px`** — überwiegend in versalem *IBM Plex Mono*. Ruhige Leseprosa (`14–16 px` *IBM Plex Sans*) kommt nur in wenigen Regeln vor (`14 px`: 4×, `15 px`: 4×, `16 px`: 5×). Alles wirkt wie eine dicht bedruckte Mess-Skala statt wie ein ruhiger Schweizer Leitartikel mit klarer Hierarchie.
- **Mobile-Engpass (`390×844`):** Die zweizeilige obere Telemetrie-Leiste bricht auf dem Smartphone in **4 Zeilen** um (`115 px`), zusammen mit der Navigationsleiste belegt allein der Seitenkopf **196 px = 23,2% der gesamten Bildschirmhöhe** (auf Tabs mit zusätzlicher Section-Jump-Bar wie `#realworld`, `#whales`, `#monetary`, `#defi` sogar **~251 px = 30%**!). In der Tab-Leiste wird *„Monetary & Staking“* am rechten Rand bei **`„Mon“`** abgeschnitten, *„DeFi & Market“* verschwindet ganz außerhalb des Sichtfelds, und **6 von 18 Routen** (`#overview`, `#realworld`, `#whales`, `#monetary`, `#defi`, `#ecosystem/iota-names`) erzeugen ein **horizontales Überlaufen** (`scrollWidth > 390 px`).

> [!IMPORTANT]
> **Diagnose in einem Satz:** IOTA Analyzer hat kein Qualitätsproblem — im Gegenteil, das Datenfundament ist erstklassig. Es hat ein **Taktungs- und Schichtungsproblem**: Die Website serviert *Hauptgang, Beilagen, Rezeptbuch und Laborprotokoll gleichzeitig auf einem Teller*, statt den Besucher ruhig in **3 klaren Stufen** von der Kernaussage bis zum On-Chain-Beweis zu begleiten.

---

## 2. Vollständige Seiten-für-Seiten-Matrix (alle 18 Live-Routen)

### 2.1 Gesamtübersicht der objektiven Playwright-Messwerte (`1440×900` Desktop & `390×844` Mobile)

*Legende:* **D-px / D-×** = Desktop-Gesamthöhe in Pixel / Vielfaches der 900-px-Bildschirmhöhe · **M-×** = Mobile-Höhe als Vielfaches von 844 px (`*` = horizontales Überlaufen am Smartphone gemessen) · **ATF** = *Above the Fold* (`y ≤ 900 px` Desktop, inkl. Kopfzeile) · **Widgets** = sichtbare KPI-Kacheln, Callout-Boxen, Navigationskarten, Charts & Tabellen · **Tab.-Z.** = sofort sichtbare Tabellenzeilen · **Thesis-Klarheit** = wie schnell ein Erstbesucher die Hauptaussage der Seite in unter 5 Sekunden erfasst.

| # | Route | Typ | D-px (`×` Scr.) | M-`×` Scr. | ATF Wörter / Zahlen | ATF Widgets / Buttons | Gesamt KPI / Bdg / Tab.-Z. / Ch. / `(i)` | Thesis-Klarheit (0–5s) | Überlastung |
| :- | :--- | :--- | ---: | ---: | ---: | ---: | :---: | :--- | :---: |
| 1 | `#overview` | Haupt-Tab | 4.397 (`4,9×`) | `9,9×`* | **416** / **75** | **11** / **24** | 21 / 14 / 0 / 3 / 7 | Mittel (These da, aber überflutet) | **Kritisch** |
| 2 | `#realworld` | Haupt-Tab | 8.736 (`9,7×`) | **`19,3×`**`*` | 336 / **86** | **11** / **33** | 17 / 73 / 65 / 3 / 2 | Schwach (0 These, Zahlen-Konflikt) | **Kritisch** |
| 3 | `#exchanges` | Haupt-Tab | 2.870 (`3,2×`) | `6,9×` | 389 / **110** | 8 / 19 | 7 / 47 / 33 / 1 / 0 | Gut (3-Karten-Erklärung hilft) | **Mittel** |
| 4 | `#whales` | Haupt-Tab | 4.212 (`4,7×`) | `8,7×`* | 261 / 64 | 8 / 20 | 9 / 58 / 38 / 1 / 0 | Mittel (Verdict da, Jargon offen) | **Hoch** |
| 5 | `#monetary` | Haupt-Tab | **8.951 (`10,0×`)** | `16,9×`* | 322 / 74 | **11** / **30** | 22 / 24 / **85** / 4 / 3 | Stark oben, erstickt darunter | **Kritisch** |
| 6 | `#defi` | Haupt-Tab | 6.015 (`6,7×`) | `13,7×`* | 273 / 53 | 4 / 21 | 19 / 45 / 38 / 4 / 0 | Schwach (Jargon ohne Einstieg) | **Kritisch** |
| 7 | `#project/salus-platform` | Dossier | 5.660 (`6,3×`) | `11,7×` | 341 / 72 | 6 / 21 | 19 / 79 / 25 / 2 / 0 | Schwach (Dev-Interna ganz oben) | **Kritisch** |
| 8 | `#project/jumbo-block` | Dossier | 3.477 (`3,9×`) | `7,2×` | 305 / 62 | 6 / 17 | 12 / 28 / 7 / 2 / 0 | Mittel (ABI-Jargon vor Heartbeat) | **Hoch** |
| 9 | `#project/iota-trade-finance` | Dossier | 3.737 (`4,2×`) | `8,2×` | 322 / 67 | 6 / 19 | 12 / 32 / 5 / 1 / 0 | Mittel (Methodik vor Pilot-Story) | **Hoch** |
| 10 | `#project/twin-immutable-proof` | Dossier | 3.675 (`4,1×`) | `7,1×` | 304 / 66 | **10** / 21 | 8 / 52 / 11 / 1 / 0 | Mittel (8 KPIs vor Chart) | **Hoch** |
| 11 | `#bridge/usdt0` | Deep-Dive | 2.858 (`3,2×`) | `4,4×` | 209 / 50 | 5 / 17 | 4 / 43 / 40 / 1 / 0 | Gut (1-Satz-Metrik + Chart) | **Mittel** |
| 12 | `#defi/vusd-peg` | Deep-Dive | 2.211 (`2,5×`) | `3,7×` | 196 / 51 | 5 / 16 | 4 / 9 / 14 / 1 / 0 | Mittel (Pre-Depeg-Wert irritiert) | **Mittel** |
| 13 | `#defi/pools-finance` | Deep-Dive | 2.102 (`2,3×`) | `3,5×` | 185 / 53 | 5 / 14 | 4 / 15 / 20 / 1 / 0 | Mittel (MTM/Par unerklärt) | **Mittel** |
| 14 | `#real-markets` | Deep-Dive | 7.030 (`7,8×`) | `11,4×` | 280 / **86** | **10** / 14 | 12 / **142** / **91** / 3 / 0 | Schwach (2 Epochen vermischt) | **Kritisch** |
| 15 | `#defi/lst-staking` | Deep-Dive | 2.723 (`3,0×`) | `5,0×` | **348** / **75** | 8 / 19 | 8 / 25 / 21 / 1 / 0 | Mittel (2 Textboxen vor Chart) | **Hoch** |
| 16 | `#network/wallets-builders` | Deep-Dive | 2.162 (`2,4×`) | `3,7×` | 239 / 52 | 6 / **23** | 4 / 2 / 9 / 2 / 1 | Gut (klarer Fokus, zu viele Toggles) | **Mittel** |
| 17 | `#network/gasless-ux` | Deep-Dive | 3.419 (`3,8×`) | `7,1×` | 220 / 46 | 6 / 14 | 4 / 70 / 49 / 1 / 0 | Gut oben, Tabellenwand darunter | **Hoch** |
| 18 | `#ecosystem/iota-names` | Deep-Dive | **1.889 (`2,1×`)** | `3,8×`* | 233 / 58 | 6 / 16 | 4 / 16 / 23 / 2 / 0 | Gut (klare Q1-2027-Story) | **Gut** |

*Hinweis zu Deutsch (DE) vs. Englisch (EN):* Durch längere deutsche Komposita wachsen die ohnehin extrem langen Hauptseiten noch weiter an — `#realworld` auf **8.976 px (`+240 px` = `10,0×`)**, `#monetary` auf **9.026 px (`+75 px` = `10,0×`)**, `#overview` auf **4.447 px (`+50 px`)**.

---

### 2.2 Einzelanalyse & 3-Stufen-Flow: Gruppe A — Die 6 Haupt-Tabs

#### 1. `#overview` — Startseite & Executive Snapshot (`Kritisch`)
- **Messwerte:** Desktop `4.397 px` (`4,9×`) · Mobile `8.372 px` (`9,9×`, Horizontal-Overflow) · Above the Fold: **416 Wörter, 75 Zahlen, 11 Widgets, 24 Buttons** · Gesamt: 5 Hauptsektionen (aber **11 eigenständige Inhaltsmodule**, weil Modul 01 allein 7 Unterblöcke auf `1.618 px` bündelt!), 21 KPI-Kacheln, 10 Nav-Karten, 55 Buttons, 3 Charts + 5 Sparklines.
- **Was den Besucher heute zuerst erschlägt:** Null ruhiger Empfang. Sofort unter zwei dichten Kopfleisten stehen 5 komplexe Finanz-Kacheln (`+5,65% Fisher`, `2,44B IOTA`, `2.923 IOTA`, `42.595 IOTA`, `+13,90M IOTA`) mit 5 Sparklines, direkt darunter die Emissions-Gleichung, direkt darunter 3 eng gesetzte Briefings mit 23 weiteren Zahlen, direkt darunter 4 „Choose Your Lens“-Karten — noch bevor auch nur ein einziges Leit-Diagramm oder eine Erklärung von IOTA zu sehen ist. Unten folgen zusätzlich Live-Signal-Feed, Coverage-Meter, 4-Layer-Stack, Dual-Scale-Chart, das komplette (mit `#network/wallets-builders` doppelte) Adoption-Pulse-Modul und 4 weitere Sprungkarten.
- **Was der Besucher zuerst verstehen muss:** (1) *Was ist IOTA Analyzer und warum ist er vertrauenswürdig?* (unabhängige On-Chain-Fakten, strikt in `IOTA`). (2) *Was ist heute die eine zentrale Lageeinschätzung?* (Real-World-Nutzung wächst messbar, Staking liefert reale Rendite über Inflation, Gebühren-Burn deckt erst einen Bruchteil der Emission). (3) *Welcher Themenpfad passt zu meiner Frage?*
- **Konkreter 3-Stufen-Flow:**
  - **Stufe 1 (Ruhiger Einstieg & Kernaussage, `≤ 900 px`):** Hochwertiger Swiss-Editorial-Hero mit ruhiger, abstrakt-technischer Schweizer Leit-Grafik (statt KPI-Wand), 1 präziser Hauptthese in `16 px` Fließtext und genau **3 großen Leit-Signalen** (*Real-World-Aktivität*, *Reale Staking-Rendite*, *Börsen-Nettofluss*) + 1 klarer Primär-Einstieg.
  - **Stufe 2 (Leit-Visualisierung & Erklärung):** Das **Dual-Scale Signal-vs.-Noise-Diagramm** (Herzstück von IOTA Analyzer) mit einer kurzen Ein-Satz-Randnotiz links/rechts daneben, gefolgt von einer kompakten **4-Pfade-Orientierung** in die 5 Fach-Tabs.
  - **Stufe 3 (Aufklappbare Beweise / Experten-Tiefe):** Emissions-Gleichung, Attribution-Coverage-Meter, 4-Layer-Ecosystem-Stack und Live-Signal-Feed wandern in sauber getrennte, standardmäßig geschlossene **„System-Diagnose & Live-Feed aufklappen“**-Schubladen; das doppelte Adoption-Pulse-Modul wird auf eine 1-Zeilen-Vorschau gekürzt und verweist sauber auf `#network/wallets-builders`.

#### 2. `#realworld` — Real-World-Adoption & Projekt-Register (`Kritisch`)
- **Messwerte:** Desktop `8.736 px` (`9,7×`, DE `10,0×`) · Mobile **`16.287 px` (`19,3×`**, Horizontal-Overflow) · Above the Fold: **336 Wörter, 86 Zahlen, 11 Widgets, 33 Buttons** · Gesamt: 17 KPIs, 73 Badges, 80 Buttons, 7 Tabellen (**65 Zeilen**), 3 Charts + 23 Sparklines, 2.610 Wörter.
- **Was den Besucher heute zuerst erschlägt:** Drei gestapelte Navigationsleisten übereinander (Telemetrie + Haupt-Tabs + Section-Jump-Bar = 251 px auf Mobile). Direkt darunter folgen Filter-Banner, 4 Scorecards (wobei `684.858 Real-World-TX` und `596.532 Framework-TX` ohne Erklärung wie ein Rechenfehler wirken, weil Shared-Rail-Transaktionen in beiden Zahlen stecken!), 3 Unit-Economics-Karten und schon angeschnitten der 180D-Donut mit 7 weiteren Filterknöpfen. Darunter stapeln sich 5 komplette Tabellen (Projekte, Komparator, Frameworks + Stacked Chart, HFT, Unlabeled Radar) plus der `1.898 px` lange 2027–2028-Simulator.
- **Was der Besucher zuerst verstehen muss:** *Laufen auf IOTA heute echte Industrie- und Behörden-Anwendungen — welche sind live in Produktion, und wie günstig sind sie wirklich?*
- **Konkreter 3-Stufen-Flow:**
  - **Stufe 1 (Ruhiger Einstieg & Kernaussage):** Klare 1-Satz-These (*„14 geprüfte Real-World-Projekte laufen im Mainnet — 1.000 Industrie-Nachweise kosten ~1 IOTA“*), dazu **3 kompakte Kennzahlen** (Aktive Live-Deployments, 30D-Real-World-TX, Kosten pro 1.000 Proofs) — ohne die verwirrende Doppelzählung von Projekten und Shared-Rail-Frameworks direkt nebeneinander.
  - **Stufe 2 (Leit-Visualisierung & Erklärung):** Der **Real-World-Donut** (mit klarer Ein-Satz-Notiz zu *TuringCerts* als größtem Einzeltreiber) kombiniert mit der **kuratierten Top-Projekte-Liste** (standardmäßig Filter „Live in Produktion“, max. 8 Zeilen, Klick öffnet Projekt-Dossier).
  - **Stufe 3 (Aufklappbare Beweise / Experten-Tiefe):** Projekt-Komparator (`Compare 2`), IOTA-Frameworks-Tiefendiagramm, HFT-Referenztabelle, Unlabeled-Package-Radar (`[ D ]`) und der interaktive **2027–2028-Projektionssimulator** werden als klar benannte **Aufklapp-Sektionen / Unter-Tabs** angeboten (reduziert die Start-Höhe von `9,7×` auf `~2,8×`!).

#### 3. `#exchanges` — Börsenbestände & Nettoflüsse (`Mittel`)
- **Messwerte:** Desktop `2.870 px` (`3,2×`) · Mobile `5.792 px` (`6,9×`) · Above the Fold: **389 Wörter, 110 Zahlen (Spitzenwert aller 18 Routen!)**, 8 Widgets, 19 Buttons · Gesamt: 7 KPIs, 47 Badges, 2 Tabellen (33 Zeilen), 1 Chart + 11 Sparklines, **0 `(i)`-Buttons**.
- **Was den Besucher heute zuerst erschlägt:** Positiv hervorzuheben ist die 3-Karten-Lesehilfe ganz oben (*Outflow = grün*, *Inflow = rot*, *Netflow-Formel*) — sie ist ein Vorbild für die gesamte Website. Dennoch treffen im ersten Bildschirm sofort **110 Zahlen** aufeinander, weil links die Detail-KPIs + Chart und rechts gleichzeitig 8+ komplexe Tabellenzeilen (mit je 5–6 Zahlenwerten und Mirror-Balken) starten. Unten folgt unangekündigt eine zweite 1.058-px-Sektion zu *Cold Rotations*.
- **Was der Besucher zuerst verstehen muss:** *Fließen derzeit mehr IOTA von den Börsen ab (Akkumulation) oder auf die Börsen zu (potenzieller Verkaufsdruck) — und welcher Teil des Bestands ist überhaupt sichtbar?*
- **Konkreter 3-Stufen-Flow:**
  - **Stufe 1 (Ruhiger Einstieg & Kernaussage):** Ein einziger, klarer **Status-Satz als Leit-Urteil** (z. B. *„30T-Nettoabfluss von −17,6 Mio. IOTA über 27 erfasste Börsen-Wallets — entspricht 29,6% der Umlaufmenge“*) + eine schlanke 1-Zeilen-Farblegende (statt 3 großer Kästen, die `120 px` verbrauchen).
  - **Stufe 2 (Leit-Visualisierung & Erklärung):** Das bewährte **42%/58%-Master-Detail** (links Nettofluss-Stabdiagramm, rechts Börsen-Tabelle) — rechts aber initial auf **3 Gruppen-Summenzeilen + Top-Börsen** verschlankt, während die 7 `SEED PENDING`-Börsen eingeklappt bleiben.
  - **Stufe 3 (Aufklappbare Beweise / Experten-Tiefe):** Der komplette Block `[ 02 ] Cold-Rotation-Monitor` (inkl. KuCoin-Beweis & 12-Zeilen-Ereignistabelle) sowie einzelne Wallet-Adresslisten und die ausführliche Methodik-Notiz wandern in aufklappbare Detail-Schubladen.

#### 4. `#whales` — Großanleger, Kohorten & Genesis-Wallets (`Hoch`)
- **Messwerte:** Desktop `4.212 px` (`4,7×`) · Mobile `7.355 px` (`8,7×`, Horizontal-Overflow) · Above the Fold: 261 Wörter, 64 Zahlen, 8 Widgets, 20 Buttons · Gesamt: 9 KPIs, 58 Badges, 43 Buttons, 3 Tabellen (38 Zeilen), 1 Chart, **0 `(i)`-Buttons**, 608 Zahlen.
- **Was den Besucher heute zuerst erschlägt:** Drei gestapelte Nav-Leisten (inkl. Section-Jump-Bar), dann ein Verdict-Banner + eine dicht gepackte Farblegende (`≥ 250.000 IOTA`) + 4 Zahlenkacheln + Fluss-Diagramm. Begriffe wie *OTC / Peer*, *Single-sided staking rollovers*, *Internal CEX rebalances* und *Timelock Vesting* stehen ohne Ein-Satz-Erklärung im Raum. Darunter türmen sich 3 große Tabellenblöcke (`Cohorts` mit 7 Spalten, `Genesis Whales` mit 5 weiteren KPIs + mehrzeiligen Delta-Stapeln, `Top 20 Movements`).
- **Was der Besucher zuerst verstehen muss:** *Verkaufen große Halter aktuell über Börsen, oder sammeln sie außerhalb von Börsen — und wie viel Angebot steckt überhaupt in Staking vs. freien Groß-Wallets?*
- **Konkreter 3-Stufen-Flow:**
  - **Stufe 1 (Ruhiger Einstieg & Kernaussage):** Klares **Regime-Urteil** (Akkumulation / Ausgeglichen / Distribution) in verständlichem Klartext + kurze Ein-Satz-Erklärung der `250.000 IOTA`-Schwelle und warum interne Börsen-Umbuchungen herausgefiltert werden.
  - **Stufe 2 (Leit-Visualisierung & Erklärung):** Das **30T/90T-Whale-Fluss-Diagramm** (mit nur 3 statt 4 Begleit-Kennzahlen) plus der kompakte **Staked-vs.-Liquid-Balken** (erklärt auf einen Blick, dass ~48% gestakt sind und nicht im freien Umlauf schwimmen).
  - **Stufe 3 (Aufklappbare Beweise / Experten-Tiefe):** Die drei großen Tabellen (*339K-Kohorten-Matrix*, *Genesis-Whale-Register mit 360T-Dossiers* und *Top-20-Einzeltransfers*) als umschaltbare Registerkarten oder aufklappbare Forensik-Blöcke unterhalb des Haupt-Charts.

#### 5. `#monetary` — Geldpolitik, Staking-Rendite & Validatoren (`Kritisch`)
- **Messwerte:** Desktop **`8.951 px` (`10,0×`, längste Desktop-Seite!)** · Mobile `14.238 px` (`16,9×`, Horizontal-Overflow) · Above the Fold: 322 Wörter, 74 Zahlen, 11 Widgets, 30 Buttons · Gesamt: **7 Sektionen**, **22 KPIs**, 59 Buttons, 4 Tabellen (**85 Zeilen**), 4 Charts, **2.716 Wörter**, **1.378 Zahlen**.
- **Was den Besucher heute zuerst erschlägt:** Bemerkenswert: Das **oberste Modul (`Why Staking Offsets Supply Dilution`) ist einer der didaktisch besten Einstiege der ganzen Website** (links klares Balken-Diagramm Nicht-Staker vs. Staker, rechts 3-Satz-Erklärung + 3 Zahlen). **Doch direkt ab `y = 553 px` überdreht die Seite:** noch Above the Fold quetscht sich der interaktive Staking-Rechner hinein, und darunter folgen **6 weitere Voll-Sektionen** — darunter eine 15-Zeilen-Burn-Rangliste, eine Gas-Perzentile-Tabelle, Storage-Fund, der Deflation-Simulator, Nakamoto-Trend, Rising/Falling-Movers und schließlich eine **ungekürzte 60-Zeilen-Validatoren-Tabelle (`4.023 px` allein!)**.
- **Was der Besucher zuerst verstehen muss:** *Verliere ich als Nicht-Staker durch Inflation, was bringt Staking real, wie weit ist IOTA von Deflation entfernt — und wie dezentral ist das Netzwerk?*
- **Konkreter 3-Stufen-Flow:**
  - **Stufe 1 (Ruhiger Einstieg & Kernaussage):** Das starke **Real-Yield-Erklärdiagramm** allein im ersten Sichtfeld behalten (mit noch großzügigerem Weißraum) — der Staking-Rechner rückt erst direkt danach als bewusst wählbares Werkzeug nach unten, nicht mehr gequetscht an den Bildschirmrand.
  - **Stufe 2 (Leit-Visualisierung & Erklärung):** Drei klare thematische Unter-Kapitel via ruhiger Sekundär-Tabs statt 9-Meter-Endlosseite: **(A) Staking & Rendite-Rechner**, **(B) Gas-Burn, Storage Fund & Deflation-Realität**, **(C) Dezentralisierung & 60 Validatoren** (mit Nakamoto-Trend + Top-10-Validatoren).
  - **Stufe 3 (Aufklappbare Beweise / Experten-Tiefe):** Die 7-Epochen-Rohdaten-Tabelle, das vollständige Fee-Burn-Leaderboard (Top 15 / Alle), die Gas-Perzentile-Referenz und Zeilen 11–60 der Validatoren-Tabelle standardmäßig einklappen („Alle 60 Validatoren anzeigen & durchsuchen“).

#### 6. `#defi` — DeFi, Stablecoins & Marktstruktur (`Kritisch`)
- **Messwerte:** Desktop `6.015 px` (`6,7×`) · Mobile `11.552 px` (`13,7×`, Horizontal-Overflow) · Above the Fold: 273 Wörter, 53 Zahlen, 4 große Widgets (davon 2 breite Tabellen), 21 Buttons · Gesamt: **7 Sektionen**, 19 KPIs, 45 Badges, 5 Tabellen (38 Zeilen), 4 Charts, **0 `(i)`-Buttons**.
- **Was den Besucher heute zuerst erschlägt:** Sprung ins eiskalte Wasser ohne Einleitung: Titel `DefiLlama Baseline vs. Direct-RPC Unindexed Vaults` — ein interessierter Leser ohne DeFi-Hintergrund weiß weder, was *TVL* ist, noch warum *DefiLlama* 84% übersieht. Direkt darunter stehen 5 verschachtelte Vergleichsbalken und zwei breite Tabellen. Unten wiederholen sich dann Inhalte, die bereits eigene Deep-Dive-Seiten haben (USDT0-Bridge, Pools/Virtue/LST-Akkordeons, IOTA Names), plus CEX-Derivate (Open Interest & Funding Rates) ganz am Schluss.
- **Was der Besucher zuerst verstehen muss:** *Wie viel echtes Kapital liegt tatsächlich im IOTA-DeFi-Ökosystem (und warum zeigen Standard-Tracker nur einen Bruchteil davon) — und wo liegen Risiken (z. B. VUSD-Depeg, Swirl-Auslauf)?*
- **Konkreter 3-Stufen-Flow:**
  - **Stufe 1 (Ruhiger Einstieg & Kernaussage):** Klare 1-Satz-Übersetzung (*„Auf IOTA liegen real $2,58 Mio. DeFi- & Staking-Kapital — 84% davon fehlen bei Standard-Trackern wie DefiLlama, weil sie in den REAL-Markets-Tresoren liegen“*) + der saubere **TVL-Abgleichsbalken** mit 1-Satz-Erklärung für *TVL* und *Direct RPC*.
  - **Stufe 2 (Leit-Visualisierung & Erklärung):** Der **historische Combined-TVL-Chart** + die kompakte **Protokoll- & Stablecoin-Übersicht** (mit klaren Risiko-Hinweisen zu VUSD `$0,63` und Swirl-Sunset) sowie der übersichtliche **6-Karten-Verteiler** in die dedizierten Deep-Dive-Seiten.
  - **Stufe 3 (Aufklappbare Beweise / Experten-Tiefe):** Die doppelten Inline-Sektionen (volles USDT0-Bridge-Chart, komplettes IOTA-Names-Panel, Pools-RPC-Audit-Box) entfernen bzw. auf 1-Zeilen-Teaser eindampfen, die auf die jeweiligen Deep-Dive-Seiten führen; die 4 Protokoll-Akkordeons und die CEX-Perpetuals-Tabelle bleiben sauber als aufklappbare Experten-Module am Ende.

---

### 2.3 Einzelanalyse & 3-Stufen-Flow: Gruppe B — Die 4 zentralen Projekt-Dossiers

> [!NOTE]
> **Gemeinsames Muster aller 4 Dossiers:** Alle 4 Projektseiten nutzen dasselbe Template (`renderEntityDossier`). Genau dadurch wiederholen sich überall dieselben drei Schwächen: **(1)** Box `[ 02 ] ON-CHAIN ATTRIBUTION METHODOLOGY` bläst Entwickler-Interna (Python-Skripte, SQL-Queries, ABI-Feldlisten, Hex-Adressen) gleichberechtigt in den allerersten Bildschirm; **(2)** direkt nach dem 4-Karten-Aktivitätsstreifen wiederholt `[ 02B ] Gas Burn Footprint` dieselben Gas-Zahlen ein zweites Mal; **(3)** das spannendste Projektergebnis (Salus Live-Trades, Jumbo-Block-100%-Heartbeat, Trade-Finance-Kaffee-Pilot, TWIN-Aktivitätsverlauf) landet unter dem Falz.

#### 7. `#project/salus-platform` — Salus Platform Dossier (`Kritisch`)
- **Messwerte:** Desktop `5.660 px` (`6,3×`) · Mobile `9.844 px` (`11,7×`) · Above the Fold: **341 Wörter, 72 Zahlen, 6 Widgets, 21 Buttons** · Gesamt: 19 KPIs, **79 Badges**, **80 Buttons**, 3 Tabellen (25 Zeilen), 2 Charts, 1.537 Wörter, **0 `(i)`-Buttons**.
- **Was den Besucher heute zuerst erschlägt:** Oben 4 externe Link-Buttons, dann zwei lange Textkästen nebeneinander: links gemischt mit Hex-Adressen (`0x481612a1...`) und literal dargestellten Backticks (`` `nft` ``), rechts rohe Entwickler-Dokumentation (*„Query 0 discovers… while `pipeline/salus_trades.py` indexes…“*). Auf Mobile füllen Kopfzeile + Links den kompletten ersten Bildschirm ohne eine einzige Kennzahl. Das eigentliche Highlight — das **Live-Register realer Rohstoff-Lagerscheine (DWR NFTs)** (`2.080 px` hoch) — startet erst am unteren Rand des Desktop-Bildschirms.
- **Was der Besucher zuerst verstehen muss:** *Was macht Salus in der realen Welt (digitalisierte Lagerscheine für kritische Mineralien wie Tantal/Zinn), welche echten finanzierten Lieferungen sind heute live auf IOTA nachweisbar, und was trennt Unternehmensangaben ($5M+) von direkt On-Chain prüfbaren NFTs (33)?*
- **Konkreter 3-Stufen-Flow:**
  - **Stufe 1 (Ruhiger Einstieg & Kernaussage):** Titel + Status + 2-Satz-Klartext ohne Hex-Adressen (was Salus tut & was ein *DWR* / *FHC* ist) + genau **3 Hauptkennzahlen** (`33 Mainnet-DWR-NFTs`, `1 live finanziertes FHC-Zertifikat`, `100% Gasless für Nutzer`). Externe Links & RSS/JSON-Feeds kompakt in eine ruhige Nebenleiste.
  - **Stufe 2 (Leit-Visualisierung & Erklärung):** Sofort das **Live-v2-Trade-Register** (mit der kompakten Timeline-Grafik + übersichtlichen Trade-Karten, initial **eingeklappt** statt 1 Voll-Tabelle sofort offen) und dem ehrlichen Kontext-Hinweis (On-Chain-Nachweis vs. gemeldetes Handelsvolumen).
  - **Stufe 3 (Aufklappbare Beweise / Experten-Tiefe):** Das 30-Parcel-v1-Archiv, die redundante Gas-Burn-Sektion (`0,2 IOTA`), das 180D-TX-Chart, Package-/Sender-Tabellen, die Entwickler-Methodik (`by_deployer`, `salus_trades.py`) und die On-Chain-Adress-Register wandern in klare aufklappbare Audit-Schubladen.

#### 8. `#project/jumbo-block` — Jumbo Block Dossier (`Hoch`)
- **Messwerte:** Desktop `3.477 px` (`3,9×`) · Mobile `6.074 px` (`7,2×`) · Above the Fold: 305 Wörter, 62 Zahlen, 6 Widgets, 17 Buttons · Gesamt: 12 KPIs, 28 Badges, 3 Tabellen (7 Zeilen), 2 Charts, **0 `(i)`-Buttons**.
- **Was den Besucher heute zuerst erschlägt:** Rechts im obersten Sichtfeld steht ein 90-Wörter-Technikblock zu *„schema-verified `iota.events` discovery matching `::anchor::Anchored` with all 6 required ABI fields (plant, prev, from_ms, to_ms, seq, count)“*. Direkt unter dem 4er-Aktivitätsstreifen blockiert dann `[ 02B ] Gas Burn Footprint` (`1,7 IOTA`) den Weg zum eigentlichen Star der Seite: dem **100%-Uptime-Herzschlag-Barcode** der deutschen Regenwasser-Anlage (erst ab `y = 1.101 px`!).
- **Was der Besucher zuerst verstehen muss:** *Eine reale deutsche Industrieanlage verankert seit dem 21. November alle 30 Minuten (48×/Tag) fälschungssicher Messdaten auf IOTA — mit 100% Verlässlichkeit für ca. $0,44/Jahr.*
- **Konkreter 3-Stufen-Flow:**
  - **Stufe 1 (Ruhiger Einstieg & Kernaussage):** Kurze Klartext-Einordnung (*Was ist Jumbo Block?*) + **4 fokussierte Live-Kennzahlen** direkt aus der Anlagen-Telemetrie (Aktive Anlagen, 30T-Uptime `100,0%`, Taktung `48 Anchors/Tag`, Jahreskosten `17,52 IOTA/Jahr`).
  - **Stufe 2 (Leit-Visualisierung & Erklärung):** Der **30-Tage-Uptime-Barcode** + das **Tages-Chart mit der blauen 48-TX/Tag-Soll-Linie** direkt im Sichtbereich — das macht industrielle Zuverlässigkeit in 2 Sekunden visuell greifbar.
  - **Stufe 3 (Aufklappbare Beweise / Experten-Tiefe):** Die Anlagen-Tabelle, der False-Positive-Ausschlussbericht, die doppelte Gas-Burn-Box (mit Stufe 1 verschmelzen), die 3-Schichten-ABI-Methodik sowie Package-/Deployer-Listen in aufklappbare Audit-Register auslagern.

#### 9. `#project/iota-trade-finance` — IOTA Trade Finance Platform (`Hoch`)
- **Messwerte:** Desktop `3.737 px` (`4,2×`) · Mobile `6.894 px` (`8,2×`) · Above the Fold: 322 Wörter, 67 Zahlen, 6 Widgets, 19 Buttons · Gesamt: 12 KPIs, 32 Badges, 2 Tabellen (5 Zeilen), 1 Chart, **0 `(i)`-Buttons**.
- **Was den Besucher heute zuerst erschlägt:** Wieder stehen erst zwei breite Prosa-/Methodik-Kästen (`301 px` hoch) und 4 abstrakte TX-Karten über der eigentlichen Geschichte, bevor die spannende **Kaffee-Handelsfinanzierungs-Fallstudie** (`y = 855 px`) überhaupt beginnt. Darunter folgen dann Gas-Burn-Duplikat, Shared-Rail-Split, Chart, Package-/Sender-Tabellen und Roh-Adressen.
- **Was der Besucher zuerst verstehen muss:** *Wie nutzt der echte Rohstoffhandel (Kaffee-Korridor) IOTA für fälschungssichere, datenschutzkonforme Handelsdokumente — was lief im Pilot bereits On-Chain, und woran erkennt man 2027 den Übergang in den Massenbetrieb?*
- **Konkreter 3-Stufen-Flow:**
  - **Stufe 1 (Ruhiger Einstieg & Kernaussage):** Titel + 2-Satz-Einordnung + die **4 konkreten Pilot-Fakten** (*Ware: Kaffee*, *Handelskorridor*, *Pilot-Zeitraum*, *Verifizierte On-Chain-Transaktionen*) ganz oben statt generischer TX-Karten.
  - **Stufe 2 (Leit-Visualisierung & Erklärung):** Die **Pilot-Fallstudie inkl. Datenschutz-Prinzip** (warum sensible Handelsdaten privat bleiben und nur kryptografische Nachweise On-Chain stehen) + die **2027-Watchlist-Meilensteine** („Woran wir Produktivstart erkennen“).
  - **Stufe 3 (Aufklappbare Beweise / Experten-Tiefe):** Generische Gas-Burn-Wiederholung entfernen; Shared-Rail-Aufteilung, 180D-Aktivitätsverlauf, Entwickler-Methodik, Sender-Tabellen und Beispiel-Transaktionen in aufklappbare „On-Chain-Nachweise“-Schubladen legen.

#### 10. `#project/twin-immutable-proof` — TWIN Dossier (`Hoch`)
- **Messwerte:** Desktop `3.675 px` (`4,1×`) · Mobile `5.982 px` (`7,1×`) · Above the Fold: 304 Wörter, 66 Zahlen, **10 Widgets**, 21 Buttons · Gesamt: 8 KPIs, 52 Badges, 61 Buttons, 2 Tabellen (11 Zeilen), 1 Chart, **0 `(i)`-Buttons**.
- **Was den Besucher heute zuerst erschlägt:** Hier rutscht sogar die redundante `[ 02B ] Gas Burn Footprint`-Sektion noch komplett in die ersten 900 Pixel hinein — dadurch sieht der Besucher **8 Kennzahlen-Kacheln + 2 lange Prosa-Boxen (= 10 Widgets)** Above the Fold, ohne ein einziges Diagramm zu sehen. Das Tagesaktivitäts-Diagramm beginnt erst bei `y = 1.215 px`, danach folgen `1.823 px` reine Adress-, Package- und Transaktionslisten.
- **Was der Besucher zuerst verstehen muss:** *Was ist TWIN (globales digitales Zolldokumenten-Netzwerk mit Weltwirtschaftsforum / TWIN Foundation), wie stark ist es bereits im Mainnet aktiv, und wie hängt es mit den IOTA-Basis-Frameworks zusammen?*
- **Konkreter 3-Stufen-Flow:**
  - **Stufe 1 (Ruhiger Einstieg & Kernaussage):** Klartext-Kurzprofil von TWIN + **3 Kernkennzahlen** (Verifizierte TWIN-TX gesamt/30T, Gasless-Anteil, letzte Aktivität) + direkte klickbare Verknüpfung zu den genutzten IOTA-Basis-Rails (z. B. *IOTA Notarization*).
  - **Stufe 2 (Leit-Visualisierung & Erklärung):** Direkt das **180D-Aktivitätsdiagramm** zusammen mit dem kompakten **Dedicated-vs.-Shared-Rail-Balken** (erklärt mit einem Satz, warum ein Teil der Nutzung über eigene Pakete und ein Teil über gemeinsame Infrastruktur läuft).
  - **Stufe 3 (Aufklappbare Beweise / Experten-Tiefe):** Redundantes Gas-Burn-Panel in den Metrik-Kopf integrieren; die `1.823 px` langen Package-, Sender-, Objekt- und Transaktions-Nachweislisten sowie die Attributions-Methodik sauber einklappen.

---

### 2.4 Einzelanalyse & 3-Stufen-Flow: Gruppe C — Alle 8 Deep-Dive-Unterseiten

#### 11. `#bridge/usdt0` — USDT0 Cross-Chain Bridge (`Mittel`)
- **Messwerte:** Desktop `2.858 px` (`3,2×`) · Mobile `3.710 px` (`4,4×`) · Above the Fold: 209 Wörter, 50 Zahlen, 5 Widgets, 17 Buttons · Gesamt: 4 KPIs, 43 Badges, 67 Buttons, 2 Tabellen (**40 Zeilen**: Top 20 Bridger + Top 20 Transfers), 1 Chart, **0 `(i)`-Buttons**.
- **Was den Besucher heute zuerst erschlägt:** Der Einstieg (Titel + 4 KPIs + Nettofluss-Chart) ist erfreulich klar — allerdings wirft die Unterzeile sofort Fachjargon (*LayerZero Endpoint ID 30101*, *OFT*) ohne Erklärung ein, und unter dem Chart folgen **40 ungekürzte Adress-/Transferzeilen** (mit 561 Zahlenwerten) plus die iBTC-Warnbox ganz unten.
- **Was der Besucher zuerst verstehen muss:** *Wie kommt Stablecoin-Kapital (USDT0) von Ethereum auf IOTA, ist der Nettofluss positiv, und wie stark hängt das Kapital an einzelnen Großnutzern (Top 2 = 83% aller Zuflüsse)?*
- **Konkreter 3-Stufen-Flow:**
  - **Stufe 1:** Klare 1-Satz-These zur Kapitalkonzentration (Top 2 = 83,2%, 98% liegen in REAL Markets) + Ein-Satz-Erklärung für *LayerZero OFT* + 4 KPIs.
  - **Stufe 2:** Das **USDT0-Brücken-Nettofluss-Diagramm** (30D/90D/ALL) + kompakter Vergleichs-Hinweis zur eingefrorenen Echo-iBTC-Brücke.
  - **Stufe 3:** Top-20-Bridger und Top-20-Einzeltransfers initial auf **Top 5** kürzen mit „Alle 20 anzeigen“-Schalter.

#### 12. `#defi/vusd-peg` — Virtue VUSD Peg-Kurve & Depeg-Forensik (`Mittel`)
- **Messwerte:** Desktop `2.211 px` (`2,5×`) · Mobile `3.086 px` (`3,7×`) · Above the Fold: 196 Wörter, 51 Zahlen, 5 Widgets, 16 Buttons · Gesamt: 4 KPIs, 9 Badges, 2 Tabellen (14 Zeilen), 1 Chart, **0 `(i)`-Buttons**.
- **Was den Besucher heute zuerst erschlägt:** Strukturell eine der ruhigsten Unterseiten! Allerdings stößt ein Erstbesucher im KPI-Block sofort auf einen scheinbaren Widerspruch: Kachel 2 zeigt groß **`$0.3469`** (`PRE-DEPEG AVG`) mit der Unterzeile *„Stable ~$1.00 peg prior to Aug 28“* — erst ein Hinweiskasten *unterhalb* des Charts löst auf, wie der historische Pool-Preis zustande kam. Zudem fehlt eine kurze Erklärung, was ein *Depeg* und ein *Collateral Ratio (CR)* sind.
- **Was der Besucher zuerst verstehen muss:** *Warum handelt der IOTA-Stablecoin VUSD derzeit bei ~$0,63 statt $1,00 — was passierte am 28. August, und wie gut sind die offenen Vaults heute noch besichert?*
- **Konkreter 3-Stufen-Flow:**
  - **Stufe 1:** 1-Satz-Klartext-Zusammenfassung des 28.-August-Vorfalls (ungedeckte Token-Lücke → 81% bei einer Adresse) + 4 unmissverständliche Kennzahlen (den irritierenden `$0,3469`-Label-Widerspruch direkt klarstellen).
  - **Stufe 2:** Die **historische VUSD-Peg-Kurve** mit klar markierter `$1,00`-Ziel-Linie und annotiertem 28.-August-Ereignis + Ein-Satz-Randnotiz zur Preisberechnung.
  - **Stufe 3:** Top-10-VUSD-Halter, die 4 Virtue-Collateral-Vaults (inkl. *MCR*-Erklärung) und der Stability-Pool als aufklappbare Forensik-Beweise.

#### 13. `#defi/pools-finance` — Pools Finance DEX & 14 Pools (`Mittel`)
- **Messwerte:** Desktop `2.102 px` (`2,3×`) · Mobile `2.937 px` (`3,5×`) · Above the Fold: **185 Wörter** (niedrigster Wert!), 53 Zahlen, 5 Widgets, 14 Buttons · Gesamt: 4 KPIs, 15 Badges, 2 Tabellen (20 Zeilen), 1 Chart, **0 `(i)`-Buttons**.
- **Was den Besucher heute zuerst erschlägt:** Kompakt gebaut, aber durchgehend im Experten-Telegrammstil: `MTM TVL`, `Par TVL`, `Omitted vs DefiLlama`, `AMM Spot` und `Constant-Product Pools` bleiben unerklärt; unter dem Volumen-Chart stehen beide vollen Tabellen (6-Zeilen-Preis-Audit + alle 14 Pools mit 8 Spalten) unmittelbar offen.
- **Was der Besucher zuerst verstehen muss:** *Wie viel Handelsvolumen läuft auf IOTAs größter dezentraler Börse (Pools Finance), welche Handelspaare tragen den Löwenanteil, und weichen die Pool-Kurse vom Weltmarkt ab?*
- **Konkreter 3-Stufen-Flow:**
  - **Stufe 1:** 1-Satz-Einordnung (*„IOTAs zentraler AMM-Handelsplatz: $35M+ Gesamtvolumen, 70% davon über ein einziges Paar — echtes RPC-TVL liegt über DefiLlama“*) + 4 KPIs mit Kurzerklärung für *MTM* (Marktbewertung) vs. *Par* (Nennwert).
  - **Stufe 2:** Das **All-Time-Volumen-Diagramm** + die kompakte **Preis-Abweichungs-Übersicht** (zeigt sofort, welche Pools sauber am Markt liegen und wo VUSD abweicht).
  - **Stufe 3:** Die vollständige 14-Pools-Tabelle standardmäßig auf **Top 5 nach Liquidität** fokussieren mit „Alle 14 Pools anzeigen“-Toggle.

#### 14. `#real-markets` — REAL Markets Forensik (`Kritisch`)
- **Messwerte:** Desktop **`7.030 px` (`7,8×`)** · Mobile `9.615 px` (`11,4×`) · Above the Fold: 280 Wörter, **86 Zahlen, 10 Widgets**, 14 Buttons · Gesamt: 12 KPIs, **142 Badges (Rekordwert!)**, 78 Buttons, **5 Tabellen (91 Zeilen!)**, 3 Charts, 1.635 Wörter, **904 Zahlen**, **0 `(i)`-Buttons**.
- **Was den Besucher heute zuerst erschlägt:** Das massivste Überlastungs-Beispiel unter den Unterseiten. Der Kopfbalken verspricht `[ 30D ON-CHAIN FORENSICS ]`, doch direkt darunter startet `[ 01A ] ALL-TIME PERPETUALS PERFORMANCE` mit 4 KPIs, gefolgt von einer großen *Dec-17-v7-Anomaly-Box*, die **4 weitere Mini-KPI-Boxen** enthält (= 8 Kennzahlen-Kacheln + Textbox + angeschnittenes Chart im ersten Bildschirm!). Danach folgen 2 Volumen-Charts, eine 13-Märkte-Tabelle, ein Staging-Hinweis, eine Top-15-Accounts-Tabelle — und erst bei `y = 2.834 px` beginnt **die zweite Hälfte der Seite** mit 4 weiteren 30D-KPIs, Architektur-Box, 30D-Chart und 3 weiteren Forensik-Tabellen (`3.260 px` lang).
- **Was der Besucher zuerst verstehen muss:** *Ist REAL Markets echter Handel oder nur Bot-Rauschen? Die klare Antwort: 99,9% der Transaktionen sind gebührenzahlende Infrastruktur-Updates („Cranks“), aber dahinter stehen $317M+ echtes Volumen und ein dramatischer Qualitätssprung nach dem v7-Upgrade am 17. Dezember (2 automatische Wash-Accounts stoppten → Gebührenertrag pro Dollar stieg 11,3×).*
- **Konkreter 3-Stufen-Flow:**
  - **Stufe 1 (Ruhiger Einstieg & Kernaussage):** Einheitlicher Kopfbalken (Widerspruch 30D vs. All-Time auflösen) + **1 klare Leit-These** zum v7-Wendepunkt + **4 zusammengeführte Spitzen-KPIs** (Gesamtvolumen, Echte Gebühren/FeePot, Aktive Trader-Wallets, v7-Gebührenrendite-Sprung `11,3×`).
  - **Stufe 2 (Leit-Visualisierung & Erklärung):** Zwei umschaltbare Kern-Ansichten statt zwei aufeinandergeklebter Seiten: **Reiter A „Handelsvolumen & v7-Wendepunkt“** (Volumen-Chart + Coin-Balken + kompakte 13-Märkte-Liste) und **Reiter B „Menschliche Trader vs. Automatik-Cranks (30T)“** (Architektur-Kurzbild + 30T-Chart).
  - **Stufe 3 (Aufklappbare Beweise / Experten-Tiefe):** Top-15-Trading-Accounts, Move-Funktions-Taxonomie, 14-Packages-Tabelle und Top-15-Sender-Wallets (`3.260 px` Roh-Forensik!) konsequent als aufklappbare Forensik-Schubladen verpacken (senkt die Einstiegs-Höhe von `7,8×` auf `~2,5×`!).

#### 15. `#defi/lst-staking` — Liquid Staking: Swirl, TokenLabs & Idunn (`Hoch`)
- **Messwerte:** Desktop `2.723 px` (`3,0×`) · Mobile `4.196 px` (`5,0×`) · Above the Fold: **348 Wörter, 75 Zahlen, 8 Widgets, 19 Buttons** (dichtester Subpage-Opener!) · Gesamt: 8 KPIs, 25 Badges, 1 Tabelle (21 Zeilen), 1 Chart, **0 `(i)`-Buttons**.
- **Was den Besucher heute zuerst erschlägt:** Obwohl die Gesamthöhe moderat ist (`3,0×`), platzt der erste Bildschirm förmlich aus den Nähten: Unter dem Hero stapeln sich sofort die große rote/gelbe **Swirl-Sunset-Warnbox** (Text + 4 KPI-Zellen + Peak-Tage + EVM-Hinweis) **UND** die grüne **Idunn-Challenger-Box** (3 externe Buttons + 2 Absätze + 2 Pool-Karten) — **348 Wörter und 75 Zahlen**, bevor überhaupt der Wechselkurs-Chart (`y = 954 px`) erscheint.
- **Was der Besucher zuerst verstehen muss:** *Was ist Liquid Staking (LST), warum ziehen Anleger aus Swirl ab und wer übernimmt (TokenLabs & Idunn) — und wie tausche ich meine LSTs am günstigsten ohne Kursverlust (Slippage)?*
- **Konkreter 3-Stufen-Flow:**
  - **Stufe 1:** 1-Satz-Erklärung von *Liquid Staking* + kompakte **4-Protokolle-Vergleichszeile** (stIOTA, vIOTA, IDUNN, BALDUR mit TVL, Kurs & Status-Ampel) plus ein kompakter 2-Zeilen-Warnhinweis zum Swirl-Auslauf (statt 2 riesiger Prosa-Boxen).
  - **Stufe 2:** Der **Wechselkurs- & Nettofluss-Chart** direkt im oberen Sichtbereich + der sehr nützliche **Interaktive AMM-vs.-Direkt-Swap-Berater** (spart Nutzern konkret Geld durch Slippage-Vergleich!).
  - **Stufe 3:** Ausführliche Swirl-Auslauf-Forensik (Peak-Exit-Tage, EVM-Abgrenzung), Idunn-Architekturdetails und die 21-Zeilen-Benchmark-Matrix in aufklappbare Detail-Sektionen verlegen.

#### 16. `#network/wallets-builders` — Aktive Wallets, Move-Entwickler & Gas-Stabilität (`Mittel`)
- **Messwerte:** Desktop `2.162 px` (`2,4×`) · Mobile `3.082 px` (`3,7×`) · Above the Fold: 239 Wörter, 52 Zahlen, 6 Widgets, **23 Buttons** · Gesamt: 4 KPIs, **8 Segmented-Toggle-Gruppen**, 1 Tabelle (9 Zeilen), 2 Charts, 1 `(i)`-Button.
- **Was den Besucher heute zuerst erschlägt:** Insgesamt gut dimensioniert (`2,4×`), aber gleich **8 getrennte Umschalt-Leisten** (23 Buttons im ersten Sichtfeld, davon allein 4 unabhängige Toggle-Gruppen im Gas-Perzentile-Kopf: `Organic/All`, `Comp/Net`, `IOTA/USD`, `90D/180D`!). Außerdem ist die obere Hälfte ein **1:1-Duplikat** von `#overview` Modul 02B.
- **Was der Besucher zuerst verstehen muss:** *Wie viele echte, wiederkehrende Nutzer und Entwickler arbeiten auf IOTA (bereinigt um einmalige Zertifikats-Wallets) — und bleiben die Gebühren stabil bei 0,001 IOTA?*
- **Konkreter 3-Stufen-Flow:**
  - **Stufe 1:** Klare 2-Satz-These (*„~275 organische Tages-Wallets mit 60% Wiederkehrerquote, 934 Move-Pakete und flache 0,001 IOTA Gebühren über 180 Tage“*) + die 4 klaren Kernkennzahlen (inkl. Ein-Satz-Hinweis zum 10.-Dezember-Timelock-Peak).
  - **Stufe 2:** Beide Leit-Charts (*Organische Wallets / Move-Deployments* und *Gas-Gebühren-Stabilität*), aber mit **halbierten Controls**: Standard-Ansicht ohne 4-fach-Toggle-Wand — erweiterte Achsen-Filter (`Comp/Net`, `IOTA/USD`) hinter einem kompakten „Filter anpassen“-Regler.
  - **Stufe 3:** Die 9-Zeilen-Perzentile-Referenztabelle (`P50/P75/P95/P99`) + Storage-Tail-Notiz als aufklappbare Methodik-Tabelle darunter.

#### 17. `#network/gasless-ux` — Gasless UX & Gas-Station-Sponsoren (`Hoch`)
- **Messwerte:** Desktop `3.419 px` (`3,8×`) · Mobile `5.983 px` (`7,1×`) · Above the Fold: 220 Wörter, 46 Zahlen, 6 Widgets, 14 Buttons · Gesamt: 4 KPIs, **70 Badges**, 2 Tabellen (**49 Zeilen**: 29 Projekte + 20 Sponsoren), 1 Chart, 1.029 Wörter, **0 `(i)`-Buttons**.
- **Was den Besucher heute zuerst erschlägt:** Der obere Einstieg (gute 1-Satz-Erklärung *„Unternehmen zahlen ~$0,00025/TX, sodass Endnutzer null Token besitzen müssen“* + „How it works“-Box + 4 KPIs + Chart) funktioniert richtig gut! Der Überlastungs-Sprung passiert ab `y = 957 px`: Zwei riesige, voll ausgeklappte Tabellen mit zusammen **49 Zeilen** und **70 farbigen Badges** strecken die Seite auf `3.419 px` (`7,1×` Mobile).
- **Was der Besucher zuerst verstehen muss:** *Wie alltagstauglich ist gebührenfreie Nutzung („Gasless UX“) auf IOTA heute bereits — und wie lächerlich gering sind die Kosten für Unternehmen (~$40/Monat für alle Real-World-Projekte zusammen)?*
- **Konkreter 3-Stufen-Flow:**
  - **Stufe 1:** Die gelungene 1-Satz-These + **3 prägnante Kernzahlen** (*Real-World Gasless-Anteil*, *Monatliche Gesamtkosten aller Real-World-Sponsoren*, *Mainnet-Gesamtanteil*). Die redundante „How it works“-Box kürzen und direkt als ruhige Randnotiz integrieren.
  - **Stufe 2:** Das **Gasless-Verlaufsdiagramm** + kompakte **Top-8-Projekte mit höchster Gasless-Quote** (mit direktem Klick ins Projekt-Dossier).
  - **Stufe 3:** Alle weiteren 21 Projekte sowie die 20-Zeilen-Sponsoren-Wallet-Tabelle (`Top 20 Gas-Sponsor Wallets`) standardmäßig auf Top 5 begrenzen und per Klick aufklappbar machen.

#### 18. `#ecosystem/iota-names` — IOTA Names (`.iota`) Register & 2027-Klippe (`Gut`)
- **Messwerte:** Desktop **`1.889 px` (`2,1×`, kompakteste Seite!)** · Mobile `3.232 px` (`3,8×`, aber **Horizontal-Overflow!**) · Above the Fold: 233 Wörter, 58 Zahlen, 6 Widgets, 16 Buttons · Gesamt: 4 KPIs, 16 Badges, 33 Buttons, 2 Tabellen (23 Zeilen), 2 Charts, **0 `(i)`-Buttons**.
- **Was den Besucher heute zuerst erschlägt:** Diese Route ist heute bereits das **beste Positivbeispiel** für Fokus und Erzählbogen: klare Story (3.111 aktive `.iota`-Namen, Q1-2027-Verlängerungsklippe), kurze Gesamtlänge, direktes Histogramm Above the Fold. Kleine Reibungspunkte bleiben: ein unerklärtes Mobile-Overflow-Problem, leicht gedrängte Sub-Labels in den 4 KPI-Karten und eine 15-Zeilen-Auktionstabelle direkt neben Subdomains und Sparkline.
- **Was der Besucher zuerst verstehen muss:** *Wie gesund wächst das `.iota`-Namenssystem — und warum steht im 1. Quartal 2027 der große Belastungstest an (Verlängerungswelle der ersten Registrierungen)?*
- **Konkreter 3-Stufen-Flow:**
  - **Stufe 1:** 1-Satz-These zur Q1-2027-Verlängerungsklippe + 4 luftigere KPI-Karten (Unterzeilen um 30% straffen, Mobile-Overflow beheben).
  - **Stufe 2:** Das **Ablauf-Histogramm nach Quartal** (mit Hervorhebung `2027-Q1`) + kompakter Monatstrend-Sparkline + ehrliche Einordnung zum Zweitmarkt.
  - **Stufe 3:** Top-15-Genesis-Auktionen und Top-8-Subdomain-Eltern standardmäßig auf Top 5 komprimieren („Alle Auktionen & Subdomains aufklappen“).

---

## 3. Querschnitts-Architektur: Vom Kontrollraum zum Schweizer Editorial-Flow

Um alle 18 Ansichten nachhaltig zu beruhigen — **ohne auch nur ein einziges On-Chain-Detail zu löschen** — braucht IOTA Analyzer fünf übergreifende Architektur-Regeln:

### 3.1 Einladender Swiss-Editorial Hero-Einstieg (Startseite `#overview`)
Die Startseite darf kein überfülltes Instrumentenbrett sein, sondern funktioniert wie das **Titelblatt einer hochwertigen Schweizer Wirtschaftspublikation** (z. B. *NZZ Folio* oder ein *ETH-Technikbericht*):
- **Ruhige Ankunft (`y = 0..760 px`):** Links klare Typografie — ein ruhiger Obertitel (`IOTA MAINNET · UNABHÄNGIGE ON-CHAIN-ANALYSE`), eine verständliche Haupt-Überschrift und eine **2-Zeilen-These in echtem `16 px` Fließtext**, die sofort klärt, *was* die Seite leistet. Rechts daneben eine **abstrakte, hochpräzise Schweizer Editorial-Grafik** (z. B. geometrische Schicht- oder Fluss-Skizze in Schwarz, feinen Haarlinien und Kobaltblau — seriös, dateninspiriert, niemals verspielt).
- **Exakt 3 kuratierte Leit-Signale statt 5 Mini-Cockpits:** Nur die drei wichtigsten Tageswerte (*Real-World-Aktivität*, *Reale Staking-Rendite*, *Börsen-Nettofluss*) — ruhig gesetzt, ohne gequetschte Formeln und ohne 5 parallele Sparklines im ersten Blickfeld.
- **Sanfte Überleitung:** Ein klarer Einstiegs-Hinweis (*„In 2 Minuten verstehen ↓“* oder direkte Themen-Auswahl), der den Besucher kontrolliert in Stufe 2 (Dual-Scale-Chart) führt.

### 3.2 Einheitliches 3-Stufen-Muster & *Story-vs.-Experten*-Schichtung
Jede einzelne Seite — ob Haupt-Tab, Projekt-Dossier oder Deep-Dive — folgt künftig derselben wiedererkennbaren Choreografie:

```
┌─────────────────────────────────────────────────────────────────────────┐
│ STUFE 1 — ANKOMMEN & VERSTEHEN (Above the Fold, ruhig & luftig)         │
│ • 1 klare Überschrift + 1–2 Sätze Klartext-These (15–16 px Sans)        │
│ • Max. 3–4 entschlackte Leit-Kennzahlen (keine verschachtelten Boxen)   │
├─────────────────────────────────────────────────────────────────────────┤
│ STUFE 2 — SEHEN & EINORDNEN (1–2 Bildschirmhöhen)                       │
│ • 1 primäres Leit-Diagramm mit kurzer Ein-Satz-Randnotiz daneben        │
│ • Kuratierte Kern-Tabelle (max. 5–8 Zeilen) oder interaktiver Fokus     │
├─────────────────────────────────────────────────────────────────────────┤
│ STUFE 3 — PRÜFEN & FORSCHEN (Standardmäßig eingeklappt / 1 Klick)       │
│ • „Beweis-Schubladen“ (Accordion / Tab): vollständige Tabellen (14–60   │
│   Zeilen), On-Chain-Adressen, Move-Packages, Entwickler-Methodik,       │
│   Simulatoren & Roh-Forensik                                            │
└─────────────────────────────────────────────────────────────────────────┘
```

- **Zusätzlicher Komfort für Stammnutzer:** Ein dezenter, optionaler Umschalter **`Briefing` | `Experte`** (im lokalen Speicher gemerkt) erlaubt es Power-Usern, Stufe-3-Schubladen auf Wunsch direkt geöffnet zu lassen — während jeder Erstbesucher standardmäßig im ruhigen **Briefing-Fluss** startet.

### 3.3 Navigation & *Wayfinding* (Orientierung) über 18 Ansichten
Aktuell konkurrieren **drei horizontale Leisten** (Telemetrie-Leiste + Haupt-Tabs + Section-Jump-Bar) plus verstreute Hub-Karten miteinander. Die neue Navigations-Architektur schafft Ordnung:
1. **Kopfleiste verschlanken (Desktop & Mobile):**
   - Auf dem Desktop bleibt die obere Telemetrie-Leiste flüsterleise (`28–30 px`, reduzierte 4 Kernwerte: `LIVE · Epoche · Preis · Stand` — Validatoren & Nakamoto wandern dorthin, wo sie hingehören: in `Monetary & Staking`).
   - Auf **Mobile (`390×844`)** wird die Telemetrie-Leiste zu **1 einzigen kompakten Zeile** (`LIVE · E598 · $0.0249 · 16 Alerts`) komprimiert, und `Export JSON` wandert ins Menü — das senkt die mobile Kopfzeilenhöhe von **196 px (23,2%) auf ≤ 104 px (12,3%)**! Die 6 Haupt-Tabs erhalten auf Mobile eine sauber sichtbare Scroll-Anzeige oder ein klares Klapp-Menü (nie wieder abgeschnittenes `„Mon“`).
2. **Abschaffung der 3. Navigationsleiste (Section-Jump-Bar):** Wenn Hauptseiten dank *Progressive Disclosure* und Unter-Reitern von `9–10×` auf `2,5–3,5×` schrumpfen, wird die unruhige graue Button-Leiste (`[ 01 ] Scorecards | [ 01B ] Share Donut ...`) komplett überflüssig.
3. **Klares 2-Ebenen-System für 18 Ansichten (Single Source of Truth — keine Doppelungen!):**
   - **Ebene 1 (6 Haupt-Tabs):** Überblick & Steuerung (`Overview`, `Real World`, `Exchanges`, `Whales`, `Monetary & Staking`, `DeFi & Market`).
   - **Ebene 2 (Dossiers & Deep-Dives):** Jede Unterseite hat ein einheitliches, ruhiges **Breadcrumb-Kopfband** (`← Zurück zu DeFi & Market  ·  DeFi / Virtue VUSD Forensik`) und verlinkte Nachbar-Deep-Dives am Seitenende. Gleichzeitig werden doppelte Voll-Module auf `#overview` und `#defi` durch **1-Zeilen-Vorschaukarten** ersetzt, die sauber in die jeweilige Unterseite führen.

### 3.4 Inline-Erklärungen, Randnotizen (*Margin Notes*) & Glossar-Strategie
Ein Analysetool für anspruchsvolle, technisch denkende Leser ohne Spezial-Krypto-Vokabular muss Fachbegriffe **im Moment der Begegnung** klären — nicht erst nach Google-Suche:
- **Dreistufige Erklär-Hierarchie:**
  1. **Kurze Randnotizen (*Margin Notes*, direkt neben Charts & Formeln):** Ein bis zwei ruhige Sätze in normaler Leseschrift neben jedem zentralen Diagramm, die sagen: *„Was zeigt diese Kurve — und was bedeutet das praktisch?“*
  2. **Dezent gepunktete Fachbegriffe mit Klick-/Hover-Karte:** Ausbau des bestehenden `(i)`-Glossars von heute **9 Begriffen (13 Buttons)** auf **~28 Kernbegriffe** über alle 18 Seiten (u. a. *PTB*, *TVL*, *Direct RPC*, *AMM & Slippage*, *Depeg*, *MCR / CDP*, *Liquid Staking*, *LayerZero OFT*, *DWR / FHC*, *Nakamoto-Koeffizient*, *Open Interest*, *Funding Rate*, *Cold Rotation*, *Timelock*).
  3. **Verbannung von Entwickler-Interna in die Audit-Schublade:** Dateinamen (`pipeline/salus_trades.py`), SQL-Nummern (`Query 0`), Move-ABI-Felder (`::anchor::Anchored`) und lange Hex-Adressen erscheinen **ausschließlich** in der aufklappbaren Stufe-3-Sektion *„Methodik & On-Chain-Quellen“* — vollständig erhalten für Prüfer, aber unsichtbar für den Erstleser.

### 3.5 Typografie-, Weißraum- & Papier-Rhythmus
Um die klassische Schweizer Editorial-Ruhe zurückzugewinnen (ohne vom `#FFFFFF`-Papier-System abzuweichen):
- **Raus aus der `10 px`-Monospace-Falle:** Der Anteil von Schriftgrößen `≤ 11,5 px` wird von heute **68,5%** drastisch reduziert. Fließtext, Thesen und Erklärungen laufen konsistent in **`15–16 px` IBM Plex Sans** (`line-height: 1.6`, max. 65–72 Zeichen Zeilenbreite für optimales Lesen). `IBM Plex Mono` (`11–13 px`) wird gezielt für Zahlen, Tabellen und Zeitstempel reserviert — nicht mehr für ganze Erklärabsätze!
- **Weniger Rahmen, mehr Luft:** Statt verschachtelter Kästchen-in-Kästchen (wie z. B. 4 Mini-Boxen in der v7-Box auf `#real-markets` oder 3 gestapelte Boxen auf `#overview`) trennen **großzügige Abstände (`72–88 px` zwischen Kapiteln)** und einzelne präzise **`1px`-Haarlinien** die Inhalte.
- **Badge-Diät:** Maximal **1–2 Status-Tags pro Überschrift** statt bunter Etiketten-Schwärme (auf `#real-markets` heute 142 Badges, auf `#project/salus-platform` 79 Badges).

### 3.6 Messbare Ziel-Leitplanken (Vorher vs. Nachher)

| UX-Dichte-Kennzahl | Heute gemessen (Ist) | Zielwert nach Phase-3-Umbau (Soll) |
| :--- | :--- | :--- |
| **Startseite `#overview` Above the Fold** (`1440×900`) | 416 Wörter · 75 Zahlen · 11 Widgets · 24 Buttons | **≤ 140 Wörter · ≤ 18 Zahlen · ≤ 4 Widgets · ≤ 8 Buttons** |
| **Ø Above-the-Fold-Last (alle 18 Routen)** | 288 Wörter · 67 Zahlen · 7,3 Widgets | **≤ 170 Wörter · ≤ 28 Zahlen · ≤ 4–5 Widgets** |
| **Maximale Standard-Seitenlänge Desktop** (vor Aufklappen) | bis `10,0×` (`8.951 px` auf `#monetary`) | **≤ `3,5×` (`≤ 3.150 px`)** auf jeder Route |
| **Maximale Standard-Seitenlänge Mobile** (vor Aufklappen) | bis `19,3×` (`16.287 px` auf `#realworld`) | **≤ `5,5×` (`≤ 4.650 px`)** & **0 Horizontal-Overflows** |
| **Mobile Kopfzeilen-Höhe (`390×844`)** | `196 px` (23,2%), mit Jump-Bar `251 px` (30%) | **≤ `108 px` (≤ 12,8%)**, alle 6 Tabs klar erreichbar |
| **Sofort sichtbare Tabellenzeilen gesamt (18 Routen)** | 574 Zeilen ungefiltert | **≤ 120 Zeilen** initial (Rest in 1-Klick-Schubladen) |
| **Routen mit Inline-Erklärungen / Klartext-These** | 4 von 18 Routen (`(i)`), 1 von 18 (`.editorial-thesis`) | **18 von 18 Routen (100%)** |

---

## 4. Mapping auf die 8-Runden Phase-3 Design Preference Arena

Die geplante **Phase-3 Design Preference Arena** (ein strukturiertes, blindes A/B-Auswahlverfahren, bei dem mehrere konkrete visuelle Entwürfe nebeneinander bewertet werden, statt abstrakt über „schöner / ruhiger“ zu diskutieren) löst exakt die oben gemessenen Engpässe. Jede der **8 Runden (`R01`–`R08`)** klärt eine präzise Gestaltungsfrage:

| Runde | Thema | Welches gemessene Audit-Problem wird hier gelöst? | Konkrete Design-Frage für den blinden Vergleich | Abnahme-Kriterium (Audit-Messlatte) |
| :--- | :--- | :--- | :--- | :--- |
| **`R01`** | **Hero Artwork** *(Leit-Grafik der Startseite)* | `#overview` startet kalt mit einer 5-Spalten-Finanzwand statt einer einladenden Titelseite. | Welche **ruhige, seriöse Schweizer Grafik** (geometrisches Netzwerk-Relief, typografisches Daten-Diagramm oder architektonische Schicht-Illustration) vermittelt sofort Glaubwürdigkeit und Tiefe — ganz ohne Spielerei? | Passt zu `#FFFFFF` / `0px` / `#1E40AF`, lenkt nicht ab, lädt sofort als leichtes SVG ohne Datenballast. |
| **`R02`** | **Landing Composition** *(Startseiten-Aufbau)* | `416` Wörter, `75` Zahlen, `11` Widgets Above the Fold + 11 gestapelte Module auf `#overview`. | Wie arrangieren wir **Hero-Grafik, Hauptthese, 3 Leit-Signale und den Einstieg in Stufe 2** auf den ersten `900 px`, sodass der Besucher aufatmet und neugierig weiterliest? | `≤ 140` Wörter & `≤ 18` Zahlen Above the Fold; klare Blickführung von These → 3 Zahlen → Weiterlesen. |
| **`R03`** | **Progressive Disclosure Flow** *(Aufklapp- & Tiefen-System)* | `574` sofort ausgeklappte Tabellenzeilen; Seiten bis `10×` Desktop / `19,3×` Mobile (`#monetary`, `#realworld`, `#real-markets`). | Wie gestalten wir **Stufe-3-Schubladen, Tabellen-Verkürzungen („Top 5 / Alle 60“) und den `Briefing | Experte`-Modus** im Schweizer Stil, damit Tiefe spürbar bleibt, aber nie erschlägt? | Jede Hauptseite initial `≤ 3,5×` Desktop-Höhe; Aufklappen erfolgt sofort, barrierefrei und ohne Layout-Sprung. |
| **`R04`** | **Navigation & Wayfinding** *(Orientierung über 18 Ansichten)* | 3 gestapelte Leisten am Desktop; `196–251 px` Mobile-Header, abgeschnittene Tabs (`„Mon“`), 6× Mobile-Overflow, doppelte Hub-Links. | Wie ordnen wir **Telemetrie-Leiste, 6 Hauptbereiche, 4+ Dossiers und 8 Deep-Dives** klar in 2 Ebenen (inkl. Breadcrumbs & sauberer Mobile-Navigation)? | Max. 2 Kopfleisten am Desktop, `≤ 108 px` auf Mobile, 0 abgeschnittene Tabs, 0 horizontale Overflows. |
| **`R05`** | **Explainer & Margin Notes** *(Erklärungen & Randnotizen)* | 14 von 18 Routen haben `0` Erklärhilfen; Fachbegriffe (*TVL, PTB, MCR, OFT, Cold Rotation*) stehen isoliert im Text. | Wie integrieren wir **ruhige Randnotizen neben Charts** und **dezente Inline-Glossar-Karten** (wie Fußnoten/Marginalien in Schweizer Fachbüchern), ohne das Layout unruhig zu machen? | 100% der 18 Routen besitzen Klartext-Brücken; Erklärung liest sich in ≤ 2 Sekunden direkt im Kontext. |
| **`R06`** | **Subpage Opener** *(Einstieg der 8 Deep-Dive-Seiten)* | Inkonsistente Kopfbereiche (`#defi/lst-staking` `348` Wörter ATF, `#real-markets` `86` Zahlen & 30D/All-Time-Konflikt, fehlende Thesen). | Welches **einheitliche Eröffnungsmuster** (Breadcrumb → Klartext-These → 3–4 ruhige Leit-Werte → Leit-Chart) macht alle 8 Deep-Dive-Seiten sofort verständlich? | Einheitliches Template über alle 8 Unterseiten; erstes Leit-Diagramm startet zuverlässig im oder direkt am ersten Blickfeld. |
| **`R07`** | **Project Dossier Flow** *(Aufbau der Projekt-Dossiers)* | Entwickler-Interna (`salus_trades.py`, `Query 0`, ABI-Felder) + doppelte Gas-Burn-Boxen verdrängen Live-Beweise unter den Fold. | Wie bauen wir die **4+ Projekt-Dossiers** vom Ergebnis her auf (*Was macht das Projekt? → Live-Beweis / Heartbeat / Trades → Aufklappbare Audit-Technik*)? | 0 Hex-Adressen oder Skript-Pfade im Kopfbereich; Live-Projektbeweis rückt in Stufe 1/2 vor; Gas-Burn-Duplikat entfällt. |
| **`R08`** | **Visual Density & Paper Rhythm** *(Typografie & Weißraum)* | **68,5%** aller CSS-Schriftgrößen liegen bei `≤ 11,5 px`; zu viele Kasten-Rahmen und bis zu `142` Badges pro Seite. | Welcher **Typografie-Maßstab (`15–16 px` Sans-Prosa vs. präzises Mono), Weißraum-Rhythmus und Linien-Einsatz** verwandelt die enge Instrumententafel in echtes Swiss Editorial? | Klare visuelle Hierarchie (Prosa klar größer als Meta-Labels), deutlich ruhigere Flächen, Reduktion sichtbarer Rahmen & Badges um `≥ 50%`. |

---

## 5. Empfohlene Umsetzungsreihenfolge nach der Arena

1. **Fundament zuerst (`R08` + `R04` + `R05`):** Typografie-Skala, Weißraum-Rhythmus, schlanke 2-Ebenen-Navigation (inkl. Mobile-Overflow-Fix auf allen 6 betroffenen Routen) und das einheitliche Randnotizen-/Glossar-System festzurren.
2. **Neuer erster Eindruck (`R01` + `R02`):** `#overview` konsequent auf den ruhigen 3-Stufen-Hero-Einstieg umbauen und das doppelte Adoption-Pulse-Modul entfernen (Verlinkung auf `#network/wallets-builders`).
3. **Schwergewichte entlasten (`R03` + `R06` + `R07`):** Zuerst die sechs `Kritisch`-Routen entschärfen (`#monetary`, `#realworld`, `#real-markets`, `#defi`, `#project/salus-platform` sowie `#overview`), danach die `Hoch`-Dossiers (`#project/jumbo-block`, `#project/iota-trade-finance`, `#project/twin-immutable-proof`) und schließlich den Feinschliff der verbleibenden Deep-Dive-Seiten (`#exchanges` bis `#ecosystem/iota-names`).
4. **Objektive Abschlussmessung:** Dasselbe Playwright-Messprotokoll (`1440×900` + `390×844`, alle 18 Routen) nach dem Umbau erneut ausführen und gegen die Ziel-Leitplanken aus Abschnitt 3.6 abnehmen.
