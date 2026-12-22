# IOTA Analyzer — Schritt-für-Schritt Go-Live-Playbook (€0/Monat)

Dieses Playbook führt Sie **Klick für Klick** von Ihrem lokalen Projektordner bis zur öffentlich erreichbaren, vollautomatisch aktualisierten Live-Webseite — dauerhaft für **€0,00/Monat** (bzw. unter €1/Monat, falls Sie zusätzlich eine komplett neue Domain registrieren möchten).

> **Harte Sicherheits- & Isolationsgarantie (Null-Kontakt zum TenderBlick-VPS):**
> Stage 1 läuft **zu 100 % serverlos und strikt getrennt** in unabhängigen Gratis-Kontingenten (GitHub + optional Cloudflare). Zu keinem Zeitpunkt berühren Dateien, Skripte, Zugangsdaten, Container, Cronjobs oder DNS-Einträge Ihren produktiven Contabo-TenderBlick-VPS. Ein Ausfall oder Experiment bei IOTA Analyzer hat technisch **null Rückwirkung** auf TenderBlick.

---

## Überblick: Wie das System im Betrieb arbeitet

Anstatt einen eigenen 24/7-Server zu betreiben und zu patchen, arbeitet IOTA Analyzer wie eine **automatisierte Messstation** mit weltweiter statischer Auslieferung:

```text
GitHub Actions (alle 2 Stunden um XX:15 Uhr UTC — temporärer Cloud-Rechner)
  │
  ├─► startet `python pipeline/fetch_snapshot.py` (~4,5–5,0 Min Gesamtlaufzeit)
  │     ├─ fragt IOTA Mainnet (JSON-RPC & GraphQL), DefiLlama, Börsen-APIs
  │     │  und Sentio SQL (vollständige Historie ab Mai 2025) ab
  │     ├─ erzeugt `data/snapshot.json` + Kopien in `web/data/`
  │     │  (aktuell ~1,52 MB roh / ~353 KB gzip-komprimiert, ~191k SU/Lauf)
  │     └─ prüft automatisch vor jeder Veröffentlichung:
  │          ✓ Sentio-Status "ok" (Selbstschutz: kein Überschreiben bei API-Störung)
  │          ✓ Kernprojekte (`jumbo-block`, `iota-trade-finance`, `twin-immutable-proof`) vorhanden
  │          ✓ Dateigrößen-Budget (100 KB bis 10 MB — weit unter Cloudflare 25 MiB)
  │          ✓ Strikte `IOTA`-Einheitenregel (0 unerlaubte Präfix- oder Fremdeinheiten)
  │
  └─► lädt nur bei echten Messwert-Änderungen auf den Standard-Branch (`main` oder `master`) hoch
        │
        ├─► Weg A (Empfohlen): Cloudflare Pages erkennt Änderung in `web/*`
        │     └─ verteilt `web/` weltweit auf >300 CDN-Knoten (~15 Sek, unbegrenzter Traffic)
        │
        └─► Weg B (Ohne Zusatzkonto): GitHub Pages (`deploy-pages.yml`) startet automatisch
              └─ veröffentlicht ausschließlich den Ordner `web/` direkt über GitHub (~30 Sek)
```

### Kurz-Glossar (alle DevOps-Begriffe in einem Satz)

- **Git & Repository (Repo):** Ein lokales und bei GitHub gespiegeltes Versionsarchiv, das jede Änderung am Projekt lückenlos protokolliert.
- **Branch (`master` / `main`):** Ein Entwicklungszweig im Repository; Ihr lokaler Ordner startet auf `master`, moderne GitHub-Repos nutzen meist `main` — unsere Workflows funktionieren mit beiden Namen automatisch.
- **Commit & Push:** Ein *Commit* friert einen geprüften Arbeitsstand lokal ein; ein *Push* überträgt diesen Stand auf den GitHub-Server.
- **`.gitignore`:** Eine Ausschlussliste, die Git anweist, sensible oder temporäre Dateien (wie `.env` oder lokale Screenshots) niemals mit hochzuladen.
- **GitHub Actions & Runner:** Ein kostenloser Automatisierungsdienst bei GitHub, der nach Zeitplan kurzzeitig einen frischen Linux-Rechner (*Runner*) startet, unser Python-Skript ausführt und danach wieder abschaltet.
- **Cron-Ausdruck:** Ein kompaktes 5-Felder-Zeitplanformat; `15 */2 * * *` bedeutet *„zur 15. Minute jeder zweiten Stunde (00:15, 02:15, 04:15 … Uhr UTC)“*.
- **GitHub Secrets:** Ein verschlüsselter Schlüsseltresor in den GitHub-Einstellungen für API-Schlüssel (`SENTIO_API_KEY`), die niemals im Code erscheinen und in Protokollen automatisch geschwärzt werden.
- **Cloudflare Pages:** Ein kostenloser Hosting-Dienst für rein statische Webseiten (HTML, CSS, JavaScript, JSON) ohne eigenen Server und ohne Traffic-Limit.
- **GitHub Pages:** Der direkt in GitHub eingebaute Hosting-Dienst für statische Webseiten (ideal, wenn kein zweites Konto gewünscht ist).
- **CDN (Content Delivery Network):** Ein weltweit verteiltes Netz aus Zwischenspeicher-Servern, das Dateien vom geografisch nächsten Knoten ausliefert — vergleichbar mit dezentralen Edge-Caches in der Nachrichtentechnik.
- **Build watch paths:** Eine Filterregel bei Cloudflare Pages, damit nur echte Änderungen im Ordner `web/` einen neuen Auslieferungslauf (*Build*) auslösen.
- **Direct Upload (`wrangler`):** Das direkte Hochladen fertiger statischer Dateien über Cloudflares Kommandozeilen-Werkzeug `wrangler`, ohne dass Cloudflare selbst einen Build startet (zählt nicht gegen das 500-Build-Limit).
- **HTTP-Header & `Cache-Control` (`web/_headers`):** Steuerfelder im Antwortkopf jeder Datei, die Browsern und dem CDN vorgeben, wie lange Daten zwischengespeichert werden (bei uns: max. 5 Minuten für `/data/*`, 24 Stunden für statisches CSS/JS).
- **DNS, CNAME & TTL:** Das DNS ist das „Telefonbuch des Internets“; ein **CNAME-Eintrag** leitet eine eigene Subdomain (z. B. `iota-analyzer.zesch.digital`) auf den Zielnamen des Hosters weiter, und **TTL** (*Time to Live*) legt die Zwischenspeicherzeit dieses Eintrags fest.
- **HTTPS / TLS-Zertifikat:** Automatische Transportverschlüsselung für das Schloss-Symbol im Browser — bei beiden Hostern kostenlos und vollautomatisch erneuert.
- **OpenGraph-Metadaten:** Unsichtbare Beschreibungs-Tags im HTML-Kopf (`web/index.html`), aus denen X, LinkedIn, Telegram oder WhatsApp beim Teilen automatisch eine saubere Link-Vorschaukarte erzeugen.

---

## Phase 0: Lokale Sicherheitsprüfung & erster sauberer Commit

Bevor irgendetwas das eigene Gerät verlässt, prüfen wir in der Windows PowerShell (`pwsh`), dass **keine Geheimnisse** (`.env` mit `SENTIO_API_KEY`) und kein lokaler Datenmüll (Screenshots, Python-Caches) in Git landen.

1. Öffnen Sie ein Windows-PowerShell-Terminal (`pwsh`) und wechseln Sie in den Projektordner:
   ```powershell
   cd C:\Users\zesch\.t3\projects\iota-analyzer
   ```
2. Prüfen Sie, ob `.gitignore` die sensiblen und temporären Pfade zuverlässig blockiert:
   ```powershell
   git check-ignore -v .env .pytest_cache pipeline/__pycache__ tests/screenshots
   ```
   **Erwartete Ausgabe:** Für jeden der vier Pfade erscheint eine Zeile wie `.gitignore:2:.env  .env`. Damit ist bewiesen, dass Git diese Dateien ignoriert.
3. Prüfen Sie die Dateiliste und Ihren aktuellen Branch:
   ```powershell
   git status --short
   git branch -a
   ```
   **Sicherheits-Check:** In der Ausgabe von `git status --short` darf **nirgends `.env`** auftauchen! Erscheint `* master`, wissen Sie, dass Ihr lokaler Branch derzeit `master` heißt (das lösen wir in Phase 1 sauber auf).
4. Alle freigegebenen Projektdateien vormerken, noch einmal kurz kontrollieren und den ersten vollständigen Stand lokal festschreiben (*Commit*):
   ```powershell
   git add .
   git status --short
   git commit -m "feat: initial stage-1 iota analyzer release"
   ```
   *(Kontrollieren Sie nach `git add .` kurz, dass kein `.env` unter den grün/neu vorgemerkten `A`-Dateien steht, bevor Sie `git commit` ausführen.)*

---

## Phase 1: GitHub-Repository anlegen, hochladen & `SENTIO_API_KEY` sichern

### Kurze Vorentscheidung: **Public** oder **Private** Repository?

| Kriterium | **Public Repository** *(Klare Empfehlung)* | **Private Repository** |
| :--- | :--- | :--- |
| **GitHub Actions Minuten** | **Unbegrenzt (€0,00)** — 2-Stunden-Takt läuft dauerhaft sorgenfrei | **2.000 Min/Monat** — wegen ~5–6 abgerechneten Min/Lauf bitte Cron auf **3-Stunden-Takt (`15 */3 * * *`)** umstellen! |
| **Cloudflare Pages** | €0,00 (volle Unterstützung) | €0,00 (volle Unterstützung) |
| **GitHub Pages** | €0,00 (sofort nutzbar) | Nicht im Gratis-Tarif (erfordert GitHub Pro für $4/Monat) |
| **Sicherheit Ihres `SENTIO_API_KEY`** | **100 % geheim** (liegt nur im verschlüsselten GitHub-Secrets-Tresor, niemals im Code) | **100 % geheim** |
| **Glaubwürdigkeit als Analyse-Tool** | Offene Methodik (`entities.yaml`, SQL-Abfragen) stärkt Vertrauen | Geschlossen |

> **Falls Sie ein privates Repository wählen:** Ändern Sie vor dem Hochladen (oder später direkt im GitHub-Webeditor) in `.github/workflows/refresh-snapshot.yml` die Zeile `- cron: '15 */2 * * *'` auf `- cron: '15 */3 * * *'`. Damit bleiben Sie bei maximal ~62–74 % des 2.000-Minuten-Gratisbudgets.

### Schritt 1.1 — Repository bei GitHub erstellen (Klick für Klick)

1. Öffnen Sie im Browser [https://github.com/new](https://github.com/new) (bei Bedarf vorher kostenloses GitHub-Konto anlegen).
2. **Repository name:** `iota-analyzer`
3. **Description *(optional)*:** `Independent, fact-verified on-chain analytics for IOTA Rebased Mainnet`
4. **Visibility:** **Public** *(empfohlen)* oder **Private** auswählen.
5. **Wichtig bei „Initialize this repository with…“:** Alle Häkchen **ausgeschaltet lassen** (kein README, keine `.gitignore`, keine Lizenz hinzufügen — diese Dateien existieren bereits lokal).
6. Auf **Create repository** klicken.

### Schritt 1.2 — Projekt per PowerShell hochladen (`main` vs. `master`)

Ersetzen Sie `<ihr-github-name>` durch Ihren tatsächlichen GitHub-Benutzernamen.

**Variante A — Empfohlen (wechselt lokal sauber von `master` auf `main`):**
```powershell
git remote add origin https://github.com/<ihr-github-name>/iota-analyzer.git
git branch -M main
git push -u origin main
```

**Variante B — Falls Sie bewusst beim Branch-Namen `master` bleiben möchten:**
```powershell
git remote add origin https://github.com/<ihr-github-name>/iota-analyzer.git
git push -u origin master
```

*(Beide Varianten funktionieren sofort: Sowohl `.github/workflows/refresh-snapshot.yml` als auch `.github/workflows/deploy-pages.yml` erkennen automatisch, ob Ihr Standard-Branch `main` oder `master` heißt.)*

### Schritt 1.3 — `SENTIO_API_KEY` im GitHub-Tresor (*Secrets*) hinterlegen

1. Öffnen Sie Ihr neues Repository auf GitHub.
2. Klicken Sie oben im Menü auf **Settings** (Zahnrad-Symbol).
3. Klicken Sie links in der Seitenleiste auf **Secrets and variables → Actions**.
4. Bleiben Sie im Reiter **Secrets** und klicken Sie bei *Repository secrets* auf **New repository secret**.
5. Füllen Sie genau zwei Felder aus:
   - **Name:** `SENTIO_API_KEY` *(exakte Großschreibung!)*
   - **Secret:** Den Schlüsselwert aus Ihrer lokalen Datei `C:\Users\zesch\.t3\projects\iota-analyzer\.env` (nur der Wert rechts vom `=`, ohne Anführungszeichen und ohne Leerzeichen) einfügen.
6. Klicken Sie auf **Add secret**.
7. *(Optional, meist nicht nötig)* Nur wenn Sie irgendwann ein eigenes Sentio-Projekt statt des öffentlichen `idxiota/iota_dashboard` nutzen wollen, legen Sie im Reiter **Variables** eine Variable `SENTIO_PROJECT_SLUG` an.
8. **Schreibrecht für automatische Snapshot-Commits prüfen:**
   Klicken Sie links auf **Actions → General**, scrollen Sie ganz nach unten zu **Workflow permissions** und prüfen Sie, dass **Read and write permissions** aktiviert ist (bei Bedarf auswählen und **Save** klicken).

---

## Phase 2: Ersten automatischen Snapshot-Lauf testen & prüfen

Anstatt auf die nächste `:15`-Uhrzeit zu warten, starten wir den automatischen Datenabruf einmal per Knopfdruck:

1. Klicken Sie im GitHub-Repository oben auf den Reiter **Actions**.
2. Wählen Sie links in der Liste **Refresh Mainnet Snapshot**.
3. Klicken Sie rechts auf **Run workflow** → im Auswahlfeld steht Ihr Standard-Branch (`main` bzw. `master`) → klicken Sie auf den grünen Button **Run workflow**.
4. Nach wenigen Sekunden erscheint oben ein neuer Lauf (*Fetch, Verify & Commit Live Snapshot*). Klicken Sie darauf, um den Fortschritt live mitzuverfolgen (Gesamtdauer ca. **4–5 Minuten**, da 22+ historische Sentio-Abfragen laufen).
5. **Woran Sie den vollen Erfolg erkennen:**
   Alle Schritte zeigen einen **grünen Haken**. Klicken Sie auf den Schritt **Verify snapshot integrity, Sentio health, key entities, size budget & IOTA unit invariant** — dort erscheinen vier Bestätigungszeilen:
   - `Verified snapshot integrity: ~1,515,435 bytes raw (~353,341 bytes gzipped) | unit_invariant=IOTA (0 forbidden hits)`
   - `Verified entities: jumbo-block (...), iota-trade-finance (...), twin-immutable-proof (...)`
   - `Verified Sentio SQL: status=ok | 596+ complete UTC days | ~191,406 SU this run (~69–72M SU/mo = ~35–36% of 200M free tier)`
   - Danach im Schritt **Commit and push updated snapshot**: entweder ein neuer automatischer Commit *oder* (falls sich seit dem lokalen Stand nichts geändert hat) die saubere Meldung `No meaningful data change... Skipping commit to preserve build quota.`

> **Eingebauter Störungsschutz:** Sollte Sentio SQL irgendwann eine kurze Störung haben, schlägt dieser Prüfschritt bewusst **vor** dem Commit fehl. Ihre öffentliche Webseite behält dann nahtlos den letzten vollständig funktionierenden Datensatz, statt leere Charts anzuzeigen.

---

## Phase 3A (Empfohlen — €0/Monat): Cloudflare Pages einrichten

Cloudflare Pages ist die **beste Wahl für den öffentlichen Betrieb**: **€0/Monat**, **unbegrenzte Bandbreite** (kein Traffic-Limit!), >300 weltweite CDN-Knoten, automatische Unterstützung unserer `web/_headers` (Caching & Sicherheits-Header) und funktioniert sowohl mit **Public** als auch **Private** Repositories.

### Schritt 3A.1 — Projekt im Cloudflare Dashboard anlegen (Klick für Klick)

1. Öffnen Sie [https://dash.cloudflare.com/](https://dash.cloudflare.com/) und melden Sie sich an (kostenloses Konto genügt; keine Kreditkarte für Pages erforderlich).
2. Klicken Sie in der linken Seitenleiste auf **Workers & Pages**.
3. Klicken Sie auf **Create** → Reiter **Pages** → **Import an existing Git repository** (bzw. *Connect to Git*).
4. Klicken Sie auf **Connect GitHub**, melden Sie sich bei GitHub an und geben Sie Zugriff auf das Repository `iota-analyzer`.
5. Wählen Sie `iota-analyzer` aus und klicken Sie auf **Begin setup**.
6. Tragen Sie die Einstellungen **exakt gemäß dieser Tabelle** ein:

| Feld im Cloudflare-Formular | Exakter Wert | Erläuterung |
| :--- | :--- | :--- |
| **Project name** | `iota-analyzer` | Ergibt Ihre sofortige Start-URL `https://iota-analyzer.pages.dev` |
| **Production branch** | `main` *(oder `master`)* | Exakt der Name Ihres Standard-Branches aus Phase 1.2 |
| **Framework preset** | `None` | Rein statisches HTML/CSS/JS — kein Framework nötig |
| **Build command** | *(komplett leer lassen!)* | Kein Node.js, kein Compiler, kein Bundler erforderlich |
| **Build output directory** | `web` | Veröffentlicht **ausschließlich** den Ordner `web/` |

7. Klicken Sie auf **Save and Deploy**. Nach rund **15–20 Sekunden** erscheint Ihre Live-URL (`https://iota-analyzer.pages.dev`).

### Schritt 3A.2 — Pflicht-Einstellung: Build-Kontingent mit Pfadfilter schützen

Cloudflare Pages erlaubt im Gratis-Tarif **500 Git-Builds pro Monat**. Mit unserem 2-Stunden-Takt verbraucht der Bot maximal **360–372 Builds/Monat** (~128 Builds Puffer). Damit Änderungen an Dokumentation (`docs/`), `README.md` oder Tests **0 Builds** kosten, setzen wir jetzt den Pfadfilter:

1. Öffnen Sie in Ihrem Cloudflare-Pages-Projekt **Settings → Build → Build watch paths**.
2. Klicken Sie auf **Edit**.
3. Tragen Sie unter **Include paths** exakt ein:
   ```text
   web/*
   ```
4. Klicken Sie auf **Save**.

### Schritt 3A.3 — Live-Test & Cache-Header prüfen

1. Öffnen Sie `https://iota-analyzer.pages.dev` im Browser und prüfen Sie alle 6 Tabs, den `EN`/`DE`-Umschalter und die Suche (`/`-Taste).
2. Prüfen Sie kurz in PowerShell, ob unsere `web/_headers` aktiv greift (Hinweis: `curl.exe` statt `curl`, da PowerShell `curl` sonst als `Invoke-WebRequest` interpretiert):
   ```powershell
   curl.exe -I https://iota-analyzer.pages.dev/data/snapshot.json
   ```
   **Erwartete Zeilen im HTTP-Antwortkopf:**
   - `cache-control: public, max-age=300, must-revalidate` *(frische Daten erscheinen weltweit innerhalb von max. 5 Minuten)*
   - `x-content-type-options: nosniff`
   - `x-frame-options: DENY`

> **Keine Sorge wegen `deploy-pages.yml`:** Die fertige GitHub-Pages-Workflow-Datei `.github/workflows/deploy-pages.yml` stört Cloudflare Pages überhaupt nicht. Solange GitHub Pages deaktiviert bleibt, erkennt der Workflow das automatisch und überspringt sich fehlerfrei (grüner Haken, keine Fehler-Mails, 0 abgerechnete Minuten auf privaten Repos).

### Optionales Profi-Upgrade: Cloudflare Direct Upload (`wrangler`) — €0/Monat & **ohne 500-Build-Limit**

Für den 2-Stunden-Takt ist die normale Git-Anbindung (Schritt 3A.1 + 3A.2) am einfachsten und hat bereits über 125 Builds Puffer pro Monat. Falls Sie irgendwann **häufiger als alle 2 Stunden** (z. B. stündlich = ~720×/Monat) aktualisieren möchten, lässt sich das 500-Build-Limit komplett legal und für **€0/Monat** umgehen:

- **Warum das funktioniert:** Bei **Direct Upload** baut Cloudflare nichts selbst, sondern GitHub Actions lädt den fertigen Ordner `web/` direkt hoch — Direct Uploads zählen bei Cloudflare **nicht** gegen das 500-Build-Kontingent (unbegrenzte Deploys!).
- **So aktivieren Sie es bei späterem Bedarf (3 Schritte):**
  1. Im Cloudflare Dashboard ein neues Pages-Projekt über **Create → Pages → Direct Upload** anlegen (Name z. B. `iota-analyzer`) und unter **My Profile → API Tokens → Create Token** einen minimalen Token mit Recht **Account → Cloudflare Pages → Edit** erzeugen.
  2. Im GitHub-Repo unter **Settings → Secrets and variables → Actions** zwei Secrets anlegen: `CLOUDFLARE_API_TOKEN` und `CLOUDFLARE_ACCOUNT_ID` (die Account-ID steht rechts auf der Cloudflare-Startseite unter *Workers & Pages*).
  3. Am Ende von `.github/workflows/refresh-snapshot.yml` (nach dem Commit) einen 4-Zeilen-Schritt ergänzen:
     ```yaml
     - name: Direct-upload web/ to Cloudflare Pages (0 build quota used)
       env:
         CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
         CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
       run: npx --yes wrangler@latest pages deploy web --project-name=iota-analyzer --branch=main
     ```

---

## Phase 3B (Alternative ohne Zusatzkonto — €0/Monat): GitHub Pages in 3 Klicks

Wenn Sie bewusst **kein Cloudflare-Konto** anlegen möchten und Ihr Repository **Public** ist, können Sie die Seite in exakt 3 Klicks direkt über GitHub hosten:

1. **Klick 1:** Öffnen Sie im GitHub-Repository **Settings → Pages**.
2. **Klick 2:** Wählen Sie unter **Build and deployment → Source** im Dropdown-Menü den Eintrag **GitHub Actions**. *(Speichert automatisch.)*
3. **Klick 3:** Öffnen Sie oben **Actions → Deploy Static Web to GitHub Pages → Run workflow → Run workflow**, um die Erstveröffentlichung sofort anzustoßen.

Nach ca. 30 Sekunden erscheint im Workflow-Lauf der fertige Link:
`https://<ihr-github-name>.github.io/iota-analyzer/`

**Gut zu wissen bei Option 3B:**
- Veröffentlicht strikt **nur** `web/` (niemals `pipeline/`, `docs/` oder `.env`).
- Aktualisiert sich ab sofort vollautomatisch nach jedem 2-Stunden-Snapshot (`workflow_run`) sowie bei jeder UI-Änderung in `web/**`.
- **Unterschiede zu Cloudflare Pages:** Kostenlos nur bei **Public Repository**; weiches Bandbreiten-Limit von **100 GB/Monat** (~280.000 volle Erstaufrufe bei ~353 KB gzipped); `web/_headers` wird von GitHub Pages ignoriert (GitHub setzt standardmäßig ca. 10 Minuten Cache).

---

## Phase 4 (Optional — €0/Monat): Eigene Subdomain anbinden (z. B. `iota-analyzer.zesch.digital`)

Eine Subdomain unter Ihrer bestehenden Domain kostet **€0,00/Monat** zusätzlich (nur ein kostenloser DNS-Eintrag). Eine komplett neue eigene Domain (z. B. `iota-analyzer.org` bei Cloudflare Registrar zum Einkaufspreis) liegt bei ca. **€0,50–1,00/Monat**.

### Schritt 4.1 — Exakter `CNAME`-Eintrag beim Domain-Anbieter

Legen Sie bei Ihrem DNS-Anbieter (z. B. Cloudflare DNS, IONOS, Hetzner DNS, INWX, Namecheap) genau **einen** `CNAME`-Eintrag an:

| Hoster-Variante | DNS-Typ | Name / Host | Ziel / Wert (*Target*) | TTL | Hinweis |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Cloudflare Pages (3A)** | `CNAME` | `iota-analyzer` | `iota-analyzer.pages.dev` *(exakten Zielnamen aus Cloudflare-Dialog prüfen)* | Auto / `300` | Bei Cloudflare-DNS: orange Wolke (*Proxied*) aktiv lassen; bei externem DNS: normaler `CNAME` |
| **GitHub Pages (3B)** | `CNAME` | `iota-analyzer` | `<ihr-github-name>.github.io` | Auto / `300` | Nur den Hostnamen ohne `/iota-analyzer/` eintragen! |

### Schritt 4.2 — Domain beim Hoster freischalten & HTTPS prüfen

- **Bei Cloudflare Pages:** Projekt → **Custom domains → Set up a custom domain** → `iota-analyzer.zesch.digital` eingeben → bestätigen. Nach 2–15 Minuten springt der Status auf **Active** und das kostenlose TLS/HTTPS-Zertifikat ist aktiv.
- **Bei GitHub Pages:** Repository → **Settings → Pages → Custom domain** → `iota-analyzer.zesch.digital` eingeben → **Save** → sobald die grüne DNS-Prüfung erscheint, Haken bei **Enforce HTTPS** setzen.
- **Schnelltest in PowerShell:**
  ```powershell
  curl.exe -I https://iota-analyzer.zesch.digital
  ```
  Erwartet wird `HTTP/2 200` ohne Zertifikatswarnung.

### Schritt 4.3 — OpenGraph-Vorschau beim Teilen prüfen

`web/index.html` enthält bereits fertige **OpenGraph- (`og:title`, `og:description`)** und **X/Twitter-Card-Metadaten**. Nach dem Go-Live können Sie in 10 Sekunden prüfen, wie geteilte Links auf X, LinkedIn oder Telegram aussehen:

1. Öffnen Sie [https://www.opengraph.xyz/](https://www.opengraph.xyz/) (oder den [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/)).
2. Geben Sie Ihre Live-URL ein (z. B. `https://iota-analyzer.zesch.digital` oder `https://iota-analyzer.pages.dev`).
3. Prüfen Sie, dass Titel (**`IOTA Analyzer — Mainnet Fundamental Intelligence`**) und Beschreibung sauber und ohne Abbruch angezeigt werden.

---

## Phase 5: Kostenlose Fehler-E-Mails, Kontingent-Wächter & Troubleshooting

### 5.1 Kostenlose Störungsbenachrichtigungen einschalten (1 Minute)

Damit Sie niemals aktiv nachsehen müssen, ob der 2-Stunden-Datenabruf noch läuft, nutzen Sie GitHubs kostenlose E-Mail-Benachrichtigung bei Workflow-Fehlern:

1. Klicken Sie oben rechts auf GitHub auf Ihr **Profilbild → Settings**.
2. Wählen Sie links **Notifications**.
3. Scrollen Sie zum Abschnitt **Actions**:
   - **Email** aktivieren.
   - Haken setzen bei **Send notifications for failed workflows only**.
4. Fertig! Bei grünem Normalbetrieb herrscht komplette Ruhe; nur falls ein Lauf tatsächlich abbricht (z. B. Sentio-Ausfall oder abgelaufener API-Key), erhalten Sie sofort eine E-Mail mit direktem Link ins Fehlerprotokoll.

### 5.2 Dauerhafte €0/Monat-Kontingent-Tabelle (aktuell & mit Wave-3-Reserve)

Gemessener Ist-Stand der Pipeline: `data/snapshot.json` = **`1,52 MB` roh / `~353 KB` gzipped**, Sentio SQL = **`191.406 SU` (~191k SU)**, Laufzeit inkl. Runner-Start = **`~4,5–5,0 Min`** (GitHub rundet jeden Job auf volle Minuten auf = **`5–6` abgerechnete Min/Lauf**). Die Tabelle zeigt sowohl den heutigen Stand (`~200k SU`) als auch reichlich Reserve für künftige Daten-Erweiterungen (`~280k–300k SU`).

| Dienst & Gratis-Limit | **Public Repo + 2h-Takt** *(Empfohlen, 372 Läufe/31d)* | **Private Repo + 3h-Takt** *(248 Läufe/31d)* | Dauerhafte Sicherheitsgrenze |
| :--- | :--- | :--- | :--- |
| **GitHub Actions** *(Public: unbegrenzt / Private: 2.000 Min)* | **0 % — Unbegrenzt (€0,00)** *(~1.860–2.232 reale Min, komplett gratis)* | **62–74 %** (`1.240–1.488 / 2.000 Min`, über 500 Min Puffer) | Auf Private Repo **niemals** unter 3h-Takt (`15 */3 * * *`) gehen! |
| **Sentio SQL (Heute ~200k SU/Lauf)** *(Limit: 200 Mio. SU/Mo)* | **~36–37 %** (`72,0–74,4 Mio. SU`) | **~24–25 %** (`48,0–49,6 Mio. SU`) | Über **125 Mio. SU** monatlicher Puffer |
| **Sentio SQL (Ausgebaut ~280k SU/Lauf)** *(Limit: 200 Mio. SU/Mo)* | **~50–52 %** (`100,8–104,2 Mio. SU`) | **~34–35 %** (`67,2–69,4 Mio. SU`) | Selbst bei **300k SU/Lauf** erst **56 %** (`111,6 Mio. SU`) bei 2h-Takt! |
| **Cloudflare Pages Builds** *(Limit: 500 Builds/Mo)* | **≤ 74,4 %** (`≤ 372 / 500 Builds` + `web/*` Watch-Path) | **≤ 49,6 %** (`≤ 248 / 500 Builds`) | Mit *Direct Upload* (`wrangler`) sogar **0 % / unbegrenzt** |
| **Cloudflare Bandbreite & Dateigröße** *(Unbegrenzt / 25 MiB)* | **0 % Bandbreitenlimit · `6,1 %` Dateigröße** (`1,52 MB` / `25 MiB`) | **0 % Bandbreitenlimit · `6,1 %` Dateigröße** | Workflow warnt/stoppt automatisch ab `10 MB` (Sicherheitsdeckel) |
| **GitHub Pages *(Option 3B)*** *(Soft Limit: 100 GB/Mo)* | **~280.000 volle Seitenaufrufe/Mo** bei `353 KB` gzipped | *(Nicht im Gratis-Tarif)* | Bei sehr hohem Traffic jederzeit kostenlos zu Cloudflare Pages wechseln |
| **Gesamtkosten pro Monat** | **€0,00 / Monat** | **€0,00 / Monat** | **Null Berührung mit TenderBlick-VPS** |

### 5.3 Praktische Troubleshooting-FAQ (Symptom → Ursache → Lösung)

1. **„Im Browser stehen trotz grünem GitHub-Actions-Lauf noch alte Zahlen.“**
   - *Ursache:* Entweder hält Cloudflare die Datei noch bis zu 5 Minuten im Edge-Cache (`max-age=300`), oder der eigene Browser hat noch eine alte Sitzung im Speicher.
   - *Lösung:* 5 Minuten warten und im Browser hart neu laden (`Strg + Shift + R`). Per `curl.exe -I https://<ihre-domain>/data/snapshot.json` prüfen, ob `last-modified` aktuell ist und `cache-control: public, max-age=300, must-revalidate` zurückkommt.
2. **„Cloudflare Pages meldet, dass 500 Builds/Monat fast erreicht sind.“**
   - *Ursache:* Oft wurde der Pfadfilter `web/*` vergessen, sodass viele Doku-Commits mitgezählt haben — oder es wurden viele manuelle Test-Deploys angestoßen.
   - *Lösung:* In Cloudflare unter **Settings → Build → Build watch paths** `web/*` eintragen. Alternativ den Cron-Takt in `.github/workflows/refresh-snapshot.yml` kurzfristig auf `15 */3 * * *` (max. 248 Builds/Mo) stellen oder auf **Direct Upload (`wrangler`)** aus Phase 3A umstellen (0 Build-Kontingent).
3. **„`Refresh Mainnet Snapshot` bricht mit `HTTP 403` oder `sentio_historical.status != ok` ab.“**
   - *Ursache:* Entweder ist der Sentio-Dienst kurzzeitig überlastet, das 200M-SU-Monatskontingent im Sentio-Konto wurde anderweitig verbraucht, oder `SENTIO_API_KEY` enthält ein versehentliches Leerzeichen / ist abgelaufen.
   - *Wichtig:* Ihre Live-Webseite bleibt dank unseres Selbstschutzes vollständig online (alter Datensatz wird **nicht** überschrieben!).
   - *Lösung:* Im [Sentio-Dashboard](https://app.sentio.xyz/) Status & verbleibendes SU-Kontingent prüfen, ggf. unter GitHub **Settings → Secrets → `SENTIO_API_KEY`** den Schlüssel sauber neu speichern und unter **Actions → Run workflow** erneut testen.
4. **„GitHub warnt bei einem Private Repo vor aufgebrauchten Actions-Minuten.“**
   - *Ursache:* Bei 2h-Takt überschreiten ~372 Läufe × 5–6 abgerechnete Minuten die 2.000-Minuten-Grenze kostenloser privater Repos.
   - *Lösung:* Entweder in `.github/workflows/refresh-snapshot.yml` den Cron-Takt auf `'15 */3 * * *'` ändern (sinkt auf ~1.240–1.488 Min/Monat) **oder** das Repository unter **Settings → General → Danger Zone → Change visibility** auf **Public** stellen (sofort unbegrenzte Gratis-Minuten; `SENTIO_API_KEY` bleibt sicher im Secrets-Tresor).
5. **„Lokales `git push` wird mit `rejected (fetch first / non-fast-forward)` abgelehnt.“**
   - *Ursache:* Ganz normal im laufenden Betrieb! Der 2-Stunden-Bot hat auf GitHub zwischendurch einen neuen `data: refresh mainnet snapshot`-Commit abgelegt, den Ihr lokaler Rechner noch nicht kennt.
   - *Lösung:* Kurz den aktuellen Stand holen und sauber obenauf legen:
     ```powershell
     git pull --rebase origin main   # bzw. master, falls Sie bei master geblieben sind
     git push
     ```

---

## Kompakte 10-Minuten-Go-Live-Checkliste

- [ ] **Phase 0:** `git check-ignore -v .env` positiv geprüft; `.env` taucht **nicht** in `git status --short` auf; erster lokaler Commit erstellt.
- [ ] **Phase 1:** GitHub-Repo (`Public` empfohlen) angelegt, Projekt gepusht (`main` oder `master`), `SENTIO_API_KEY` als GitHub Secret gespeichert, *Read and write permissions* aktiv.
- [ ] **Phase 2:** *Refresh Mainnet Snapshot* einmal manuell gestartet → grüner Haken, `unit_invariant=IOTA (0 forbidden hits)`, Sentio `status=ok`.
- [ ] **Phase 3A *(Empfohlen)*:** Cloudflare Pages verbunden (`Framework: None`, `Build command: leer`, `Output: web`, **Build watch paths: `web/*`**) — **oder Phase 3B:** GitHub Pages (*Source: GitHub Actions*) aktiviert.
- [ ] **Phase 4 *(Optional)*:** `CNAME`-Eintrag für `iota-analyzer.zesch.digital` aktiv, HTTPS-Schloss grün, OpenGraph-Vorschau auf `opengraph.xyz` geprüft.
- [ ] **Phase 5:** GitHub-Actions-Fehler-E-Mails aktiviert (*failed workflows only*), Live-URL im Browser auf Desktop & Smartphone getestet, nach 2 Stunden automatische Zeitstempel-Aktualisierung oben rechts im Dashboard bestätigt.

---

## Ausbaupfad Stage 2 (~€4–8/Monat — heute NICHT benötigt)

Stage 1 deckt den kompletten produktiven Betrieb bei **€0,00/Monat** ab. Ein Upgrade auf Stage 2 wird erst dann relevant, wenn Sie irgendwann sekundengenaue Live-Streams, lückenlose eigene 24/7-Checkpoint-Indizierung aller Börsen-Einzahlungen oder vollständige Unabhängigkeit von Sentio benötigen:

- **Infrastruktur:** Ein eigener, komplett von TenderBlick isolierter **Hetzner CAX11** (~€4/Mo, 2 vCPU ARM64, 4 GB RAM) oder **CAX21** (~€7–8/Mo, 4 vCPU ARM64, 8 GB RAM) + **Cloudflare R2 Free Tier** (10 GB Speicher, 10 Mio. Lesezugriffe/Mo, €0 Traffic-Gebühren).
- **Nahtloser Übergang:** Das statische Frontend auf Cloudflare Pages bliebe dabei komplett unverändert — es liest dann schlicht die JSON-Snapshots aus R2 statt aus Git.
