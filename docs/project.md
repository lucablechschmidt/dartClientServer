# Projektplan – Darts Scorer Web

> Umsetzung mit Claude Code in der CLI. Grundlage sind `architecture.md` und `legacy-analysis.md`.
> Prinzip: **so früh wie möglich ein vertikaler Durchstich**, der schon der echte Zählscreen ist, danach Schicht für Schicht ausbauen.

---

## Arbeitsweise mit Claude Code

1. **Ein Repo, eine `CLAUDE.md`.** Sie nennt Stack, Befehle (`npm run dev`, `npm test`, `./scripts/deploy.sh`), Konventionen und verweist auf die Docs. Nach M1 schärfen.
2. **Ein Meilenstein ist eine Session.** Bei größeren Schritten zuerst den **Plan-Modus** nutzen (Claude plant, ihr prüft, dann wird umgesetzt).
3. **Klein schneiden.** Jeweils eine Aufgabe aus der Liste unten in den Prompt geben, nicht den ganzen Meilenstein auf einmal.
4. **Test-first bei Logik.** „Schreib zuerst Vitest-Fälle für diese Regeln, zeig sie mir, dann implementieren.“
5. **Jeder grüne Schritt ist ein Commit.** Claude committen lassen oder selbst committen. Ein Diff, der nicht verstanden wird, wird nicht committet; dann fragt man Claude, was er tut.
6. **Definition of Done prüfen lassen.** Am Ende eines Meilensteins: „Prüf die DoD aus project.md und sag mir, was fehlt.“
7. **Den Kontext sauber halten.** `/clear` zwischen unabhängigen Aufgaben. Entscheidungen gehören in `architecture.md`, nicht nur in den Chat.
8. **Abhaken.** Erledigte Aufgaben in dieser Datei mit `[x]` markieren.

---

## Übersicht

Die Meilensteine sind in der Reihenfolge nummeriert, in der sie umgesetzt werden (seit 23.10.2026). Commits davor nennen noch die alten Nummern (Spalte „früher“):

| Meilenstein | Inhalt | Stand | früher |
|---|---|---|---|
| M0 | Vorbereitung und Analyse | fertig | M0 |
| M1 | Vertikaler Durchstich | fertig, DoD am Handy geprüft | M1 |
| M2 | Gastspieler | fertig, DoD am Handy geprüft | M1b |
| M3 | Accounts per Einladung | fertig, deployt, DoD mit zwei Handys geprüft | M4 |
| M4 | Eingabe auf mehreren Geräten | fertig, deployt, DoD mit Rate-Limit-Probe geprüft | M4b |
| M5 | X01 vollständig | fertig, DoD am Board offen | M2 |
| M6 | Robustheit am Board | fertig bis auf den Praxistest am Board | M3 |
| M7 | Cricket, Elimination, SplitScore | fertig, DoD am Board offen | M3b |
| M8 | Statistiken und Reporting | fertig, DoD am Board offen | M5 |
| M9 | Turniere | fertig, DoD am Board offen | M7 |
| M10 | Achievements | fertig, DoD am Board offen | M8 |
| M11 | Sound und Komfort am Board | fertig (Schnelleingabe entfällt), DoD am Board offen | M9 |
| M12 | Betrieb und Härtung, inkl. Ingress prüfen (Caddy, Rate-Limit) | fertig (Stromtest bestanden, Updates von Hand), Abnahme am Handy offen | M6 und M4c |
| M13 | Code-Review und Konsolidierung | A–F fertig, Messung am Pi höchstens 90 ms (B); `synchronous` (E16) und Tastenfarben (E17) entschieden | – |
| M14 | Styling: Desktop-Layout, dezente Animationen | fertig bis Schritt 3 (wartet auf Abnahme am Board) | – |
| M15 | Training: Checkouts, Random Player | fertig, DoD am Handy offen | – |

Jeder Meilenstein hat einen Detailplan `docs/mN-plan.md`; umgesetzte liegen in `docs/archive/`, ihre noch offene Abnahme am Board sammelt `docs/test-pi.md`.

---

## M0 – Vorbereitung und Analyse

**Ziel:** Repo steht, die alte App ist verstanden, der Pi ist erreichbar, der Netzwerkpfad ist klar.

- [x] Das Swift-Repo als Unterordner `Legacy/` (nur lesen) im Repo
- [x] `docs/legacy-analysis.md`: Datenmodell, Spielregeln, Screens und Abläufe, berechnete Statistiken
- [x] Swift-Modell mit `architecture.md` §6 verglichen, Zielmodell festgelegt, E2–E5, E7, E8 entschieden
- [x] FritzBox: Anschlussart geprüft (E1): DS-Lite → Tailscale Funnel, keine Portfreigabe
- [x] Pi: Raspberry Pi OS Lite 64-bit, SSH-Key, Docker und Compose installieren, `ssh pi` als Alias in `~/.ssh/config`
- [x] Tailscale auf dem Pi, MagicDNS + HTTPS + Funnel aktiviert, `tailscale funnel --bg 8080` → `https://<pi>.<tailnet>.ts.net`
- [x] Entscheidung SD oder SSD (E6) festhalten (23.10.2026: SD bleibt)

**DoD:** `ssh pi docker run --rm hello-world` läuft; `tailscale funnel status` zeigt den Hostnamen; E6 ist in `architecture.md` eingetragen.

---

## M1 – Vertikaler Durchstich 🎯

**Ziel:** Aus dem Internet per Handy ein X01-Leg mit 2–n Spielern auf dem **Legacy-Zählscreen** zählen, mit In/Out-Regeln, Bust, Undo und Checkout-Hinweis. Die Aufnahmen landen in SQLite auf dem Pi. **Nach einem Reload und nach einem Container-Neustart geht es an derselben Stelle weiter.**

Detailplan: `docs/archive/m1-plan.md`.

- [x] Next.js-Projekt (TypeScript strict, Tailwind, ESLint, Vitest), `output: 'standalone'`, Schichten und Lint-Regel laut `architecture.md` §9
- [x] Theme laut `docs/theme.md`: Tokens Light/Dark aus den Legacy-Assets, Toggle, Layout-Grid für den Zählscreen, Storybook-artige Seite `/dev/theme` mit allen Bausteinen
- [x] `src/domain/x01/`: Port von `DartThrow` + `ClassicGame` als reine Funktionen, **Tests zuerst** (Bust-Grenzen, In/Out, Checkout, Spielerwechsel, Undo über den Spielerwechsel, Undo nach Bust)
- [x] `src/domain/checkouts.ts` aus `Checkouts.swift`
- [x] Drizzle + better-sqlite3, Schema `player`, `match`, `match_player`, `leg`, `visit` laut `architecture.md` §6, erste Migration, Migration beim App-Start
- [x] Spielerliste: anlegen, umbenennen, löschen
- [x] Neues Spiel: Spieler in Reihenfolge wählen, 501/401/301, In- und Out-Regel (Sets/Legs noch fix 1/1)
- [x] Wiederverwendbare Bausteine `Keypad`, `KeypadButton`, `PlayerPanel`, `DartSlots`, `CheckoutHint` mit Fixtures und Tests für die Modifier-Logik
- [x] Zählscreen `/match/[id]`: Spieler-Panels (≤2 groß, ≥3 Multiplayer-Variante), Checkout-Hinweis, Keypad; jede abgeschlossene Aufnahme ist eine Server Action über das `MatchRepository` (E11, ursprünglich pro Dart)
- [x] Sieg-Screen: Sieger, Darts, Average, Rest der anderen, „Letzten Wurf rückgängig“, „Restart“ (gleiche Spieler, Anwurf wechselt)
- [x] `/api/health`
- [x] `Dockerfile` (multi-stage, arm64), `docker-compose.yml` mit Volume `./data:/data`
- [x] Caddy-Container auf `127.0.0.1:8080` mit `Caddyfile` (`basic_auth`, kein TLS; TLS macht Tailscale Funnel)
- [x] `scripts/deploy.sh` (buildx arm64 → `docker save | ssh pi docker load` → `compose up -d`)
- [x] `README.md`: Entwicklung, Deploy, Logs (`docker compose logs -f app`), Neustart
- [x] `CLAUDE.md` schärfen

**DoD (live vorführen), am Handy geprüft (23.10.2026):**
1. Auf dem Handy **im Mobilfunknetz, ohne WLAN** die URL öffnen → gültiges HTTPS → Login-Abfrage
2. Zwei Spieler anlegen, 501 Double-Out starten, eine Aufnahme mit Bust und eine mit T20 eingeben, Rest und Panels stimmen
3. Seite neu laden → gleicher Stand, gleicher Spieler am Zug, angefangene Aufnahme noch da (auf demselben Gerät, E11)
4. `ssh pi docker compose restart app` → erneut laden → gleicher Stand
5. Undo über den Spielerwechsel zurück funktioniert; Leg auschecken → Sieg-Screen
6. Die Datei `darts.db` liegt auf dem Pi im Volume
7. Zählscreen in Light und Dark, hoch und quer, auf Handy und Tablet ohne Scrollen und Abschneiden

> Bewusst noch nicht enthalten: Sets und Legs, Platzierungen bei 3+ Spielern, Spielübersicht, Auth-System, Offline-Puffer, 180-Sound.

---

## M2 – Gastspieler

**Ziel:** Wer nur heute Abend mitwirft, wird im Screen „Neues Spiel“ als Gast hinzugefügt, ohne Login. Gast-Matches zählen in keiner Rangliste; nur die Feldtreffer der regulären Mitspieler bleiben erhalten (E12).

Detailplan: `docs/archive/m2-plan.md`.

- [x] Schema: `player.guest_until` (NULL = regulärer Spieler; Gast = Zeitpunkt, bis zu dem er in Listen erscheint, Anlegen + 24 h), Migration
- [x] `src/domain/player`: `isGuestVisible(player, now)`; Repository listet reguläre Spieler plus sichtbare Gäste
- [x] `src/domain/stats/fieldHits.ts` mit Tests: Treffer pro Feld aus Aufnahmen (Single 1, Double 2, Triple 3; eine gebustete Aufnahme zählt gar nicht; T20 S20 T5 → 4×20, 3×5)
- [x] Schema `player_field_hits` (§6); Aufräumen beim App-Start und einmal am Tag: Gast-Matches, deren letzter Gast abgelaufen ist → Feldtreffer der regulären Teilnehmer addieren, Match samt Legs und Aufnahmen löschen, Gäste ohne Matches löschen; Test gegen das In-Memory-Repository
- [x] Screen „Neues Spiel“ (jeder Modus): Zeile „Gast hinzufügen“ in der Spielerliste (Name eingeben, Server Action), der Gast ist sofort ausgewählt und als Gast markiert (Icon oder Beschriftung); erscheint in allen Setup-Screens des Abends, nicht im Tab „Spieler“
- [x] Namen sind eindeutig über alle Spieler, Gäste eingeschlossen, ohne Groß/Klein (Unique-Index auf `lower(name)`, Fehlertext in der UI)
- [x] Gast nachträglich: Tab „Spieler“ zeigt sichtbare Gäste in einem eigenen Abschnitt mit Umbenennen und „Entfernen“ (nur ohne Matches); der Zusatz „Gast“ steht nur im Setup, nicht im Spiel; „Dauerhaft übernehmen“ (setzt `guest_until` auf NULL; seine Matches bleiben Gast-Matches, solange ein anderer Gast beteiligt ist) gibt es erst in M3 im Admin-Tab, weil nur der Admin das darf
- [x] Rangliste und Elo (M8) ignorieren Gast-Matches komplett, auch für reguläre Teilnehmer
- [x] Smoke-Test: Gast anlegen, Match spielen, Seite neu laden, zweites Match in anderem Modus (sobald vorhanden) mit demselben Gast

**DoD (live vorführen):** Am Handy im Setup „Gast hinzufügen“ → Name → Gast ist ausgewählt; Match spielen; Browser schließen und neu öffnen → zweites Match, Gast steht noch in der Liste; am nächsten Tag sind Gast und seine Matches weg; die Feldtreffer der regulären Mitspieler aus diesen Matches stehen in `player_field_hits` (nachgerechnet an einer Aufnahme T20 S20 T5); in der Rangliste (M8) ändert sich durch ein Gast-Match nichts.

---

## M3 – Accounts per Einladung

**Ziel:** Jeder Mitspieler hat einen eigenen Login, eingeladen per QR-Code vom Admin. Die Basic Auth in Caddy entfällt.

Detailplan: `docs/archive/m3-plan.md`.

**Ablauf (E10, Details und Fälle in `docs/archive/m3-plan.md` §1–2):**
1. Es gibt keine getrennten Nutzer: ein **Spieler mit `password_hash`** kann sich einloggen, `is_admin` ist eine Spalte am Spieler. Der erste Admin wird beim App-Start aus `ADMIN_USER`/`ADMIN_PASSWORD_HASH` in `.env` angelegt, wenn noch keiner existiert. Die Datenbank wird beim M3-Deploy geleert; alle Mitspieler kommen per Einladung neu hinein.
2. Tab **Konto** (für alle gleich): aufklappbare Karte „Profil“ (zugeklappt mit dem Namen) mit eigenem Namen (umbenennen), Passwort ändern, Abmelden; darunter (seit 6.11.2026) drei Zeilen zu eigenen Seiten: Rangliste, Statistik, Erfolge. Für den Admin seit 5.11.2026 ein eigener vierter Tab **Verwaltung** (`/admin`, nur für Admins sichtbar), darin auch die ausklappbare Karte „Spiele und Turniere“ zum Löschen (Turniere samt Spielen), sowie: „Einladungslink erzeugen“ (Token 24 h, einmal nutzbar) als QR-Code und Link; Liste aller Spieler mit Umbenennen, „Login erzeugen“ (Spieler ohne Login), „Passwort zurücksetzen“, „Spieler löschen“ (das ursprüngliche „Login löschen“ ist seit 29.10.2026 entfernt, ebenso die Login-Kennzeichnung; nur „Admin“ steht noch an der Zeile); Gäste des Tages mit „Dauerhaft übernehmen“.
3. Der Eingeladene scannt den Code, Seite `/einladung/<token>`: Name und Passwort → Spieler mit Login entsteht, der Token ist verbraucht, er ist eingeloggt. Ein schon vergebener Name wird abgelehnt (für Gäste und Spieler ohne Login erzeugt der Admin stattdessen einen Login).
4. Login-Seite für alle (Name + Passwort), Logout. Session-Cookie 1 Jahr ab Login (`httpOnly`, `secure`, `sameSite=lax`). Ohne Session ist nur Login und Einladung erreichbar.
5. Rechte: Eingeloggte benennen sich selbst und Gäste um und entfernen Gäste; Admins benennen alle um und löschen Spieler, außer sich selbst und andere Admins; „Spieler löschen“ geht seit 5.11.2026 immer: offene Matches des Spielers werden abgebrochen, beendete bleiben und zählen für die anderen (architecture.md §6).
6. **Neues Spiel:** wie heute, Liste aller Spieler plus Gäste, in Reihenfolge antippen. Gezählt wird weiter auf einem Gerät (E3).

- [x] Schema: `player` + `password_hash NULL`, `is_admin`; `session` (id, player_id, expires_at); `invite` (id, kind register|password, player_id, reset_sessions, expires_at, used_at) (§6)
- [x] Passwort-Hash mit bcrypt (`bcryptjs`, kompatibel zu `caddy hash-password`, damit der Admin-Hash aus `.env` weiter gilt), Session-Cookie httpOnly/secure/sameSite=lax, 1 Jahr ab Login
- [x] Admin-Bootstrap beim Start aus `.env`, nur wenn kein Admin existiert
- [x] Services mit Tests: `login`, `logout`, `createRegisterInvite`, `createPasswordInvite`, `redeem`, `promoteGuest`, `renamePlayer` mit Rechteprüfung, `changeOwnPassword`; Autorisierung serverseitig in jeder Action
- [x] Seiten: `/login`, `/einladung/[token]`, Tab `/account` (QR-Code als SVG serverseitig mit `qrcode`), Tab „Spieler“ ohne „Spieler anlegen“ (nur noch Gäste)
- [x] Rate-Limit für Login und Token-Einlösen (in der App, pro IP)
- [x] Caddy: `basic_auth` entfernen, `deploy/env.example`, `scripts/hash-password.sh` und README anpassen; `.env` auf dem Pi umstellen, `darts.db` leeren

**DoD (live vorführen):** Admin loggt sich mit den `.env`-Zugangsdaten ein, erzeugt einen QR-Code; ein zweites Handy scannt ihn, legt „Name + Passwort“ an und landet eingeloggt in der App; derselbe QR-Code funktioniert kein zweites Mal; der Name des Admins wird beim Einlösen abgelehnt; der neue Spieler erscheint bei „Neues Spiel“ und kann ausgewählt werden; er kann sich selbst umbenennen, den Admin nicht; ohne Login zeigt jede andere Seite die Login-Seite; nach Logout ist der Zugriff weg; nach Browser-Neustart ist man noch eingeloggt; Passwort-Reset über einen zweiten QR-Code klappt; ein Gast wird vom Admin übernommen und bekommt per „Login erzeugen“ einen Login.

---

## M4 – Eingabe auf mehreren Geräten

**Ziel:** Beim Start entscheidet man, ob ein Handy alle Darts eingibt (Default) oder jeder Spieler auf seinem eigenen Gerät (E13).

Detailplan: `docs/archive/m4-plan.md`.

- [x] Schema: `match.input_mode` ('single' | 'per-player'), Default 'single'; `match.host_player_id` (Spieler, dessen Gerät das Match gestartet hat)
- [x] Setup: Pille „Eingabe: ein Handy / jeder selbst“ neben den anderen Optionen, Wert geht mit dem Formular
- [x] **Spielübersicht** (vorgezogen aus M5): Matches mit Status `running` und jünger als 24 h, mit Teilnehmern; Tippen öffnet den Zählscreen; nur darüber findet das zweite Handy das Match
- [x] Geschlossene Matches (abgebrochen oder älter als 24 h): über die URL noch ansehbar, Eingabe und Undo gesperrt (`match-closed`)
- [x] **Abbrechen**: Host oder Admin sehen oben links statt „Zurück“ einen Abbrechen-Button, Rückfrage in der App, dann Status `abandoned` und zurück zur Spielwahl
- [x] Zählscreen bei `per-player`: Keypad und Undo nur aktiv, wenn der Spieler am Zug der eingeloggte Spieler dieses Geräts ist; Spieler ohne Login (Gäste) wirft das Start-Handy (`host_player_id`); andere Geräte zeigen „… ist dran“
- [x] Live-Aktualisierung: Server liefert den Stand nach jeder abgeschlossenen Aufnahme an alle Geräte (SSE über eine Route, Fallback Polling); die offene Aufnahme bleibt wie bei E11 nur auf dem eingebenden Gerät
- [x] Server prüft die Berechtigung bei `commitVisit`/`undoVisit` (Session = Spieler am Zug, oder Host-Gerät für Spieler ohne Login)
- [x] Smoke-Test mit zwei Browser-Kontexten: zwei Logins, je ein Handy, abwechselnd werfen, Undo nur vom berechtigten Gerät

**DoD (live vorführen):** Drei Spieler, einer davon Gast; zwei Handys mit Login, Spiel auf Handy A im Modus „jeder selbst“ gestartet; Handy B sieht das Match in der Spielübersicht und kann nur werfen, wenn B dran ist; der Gast wirft auf Handy A; nach jeder Aufnahme zeigen beide Handys denselben Stand; Undo geht nur vom Gerät, das zuletzt eingegeben hat; Handy A bricht das Spiel ab, Handy B sieht es gesperrt und nicht mehr in der Übersicht.

**Rate-Limit-Probe** (gehört zur DoD, nur prüfen, kein Code): Handy A meldet sich zehnmal mit falschem Passwort an, der elfte Versuch mit richtigem Passwort muss „Zu viele Versuche“ zeigen. Direkt danach meldet sich Handy B aus einem anderen Netz an (Mobilfunk gegen WLAN). Wird B auch gesperrt, zählt das Limit alle Geräte gemeinsam; dann entscheiden, ob M12 Teil B vorgezogen wird. Zum Schluss `ssh pi 'cd darts && docker compose restart app'`, das gibt den Login sofort wieder frei (das Limit liegt nur im Speicher), auch für den Admin.

---

## M5 – X01 vollständig

Detailplan: `docs/archive/m5-plan.md`.

**Ziel:** Alle X01-Regeln aus Legacy plus das, was Legacy nur angefangen hat, als getestetes reines TypeScript.

- [x] Sets und Legs: Leg-Ende, Set-Ende, Match-Ende, wechselnder Anwurf pro Leg (E7: nur bei 2 Spielern)
- [x] Platzierungen bei 3+ Spielern: herunterspielen, bis alle Plätze feststehen; der Letzte kann zu Ende spielen oder aufgeben
- [x] Anwurf vor dem ersten Dart wählbar („ToStart“), bei jeder Spielerzahl
- [x] Undo über Leg-, Set- und Match-Grenzen
- [x] Historie: beendete und abgebrochene Matches (Spielübersicht und Abbrechen: M4)

**DoD:** `npm test` ist grün, die Abdeckung von `src/domain` liegt über 90 %, mindestens 30 Regel-Testfälle; ein Best-of-3-Legs-Match und ein 4-Spieler-Spiel mit Platzierungen laufen durch. Abnahme am Board: `docs/test-pi.md`.

---

## M6 – Robustheit am Board

Detailplan: `docs/archive/m6-plan.md`.

**Ziel:** Ein echtes Match komplett am Board zählen, auch bei wackligem Netz.

- [x] Darts zählen lokal, nur die fertige Aufnahme geht an den Server (`commitVisit`/`undoVisit`, E11); Retry-Warteschlange mit Backoff, Anzeige „nicht gespeichert“, offene Aufnahme im localStorage des Geräts
- [x] Playwright-Test für den Netz-Ausfall: Flugmodus während einer Aufnahme, danach ist alles gespeichert (`e2e/offline.spec.ts`); Warteschlange überlebt einen Reload, Hinweis nach 10 Minuten
- [x] Playwright-Smoke-Test: Spieler anlegen → Match anlegen → Leg auschecken → Match-Ende (`e2e/`, ersetzt die Smoke-Skripte)
- [ ] Deploy und **Praxistest am echten Board**
  - [x] Befund 7.11.2026: Checkout-Hinweise geprüft, vier falsche Einträge (10, 53, 86, 143) korrigiert, immer der Weg mit den wenigsten Darts (50 → DBull), der Hinweis bleibt innerhalb der Aufnahme auf dem begonnenen Weg
  - [x] Befund 7.11.2026: allein spielend steht die vorherige Aufnahme blass hinter den leeren Feldern, um Fehleingaben zu erkennen

**DoD:** Ein komplettes Best-of-3-Match wird am Board gezählt. Danach wird der Flugmodus kurz ein- und wieder ausgeschaltet, und es geht nichts verloren. Abnahme am Board: `docs/test-pi.md`.

---

## M7 – Cricket, Elimination, SplitScore

Detailplan: `docs/archive/m7-plan.md`.

**Ziel:** Die drei übrigen Legacy-Modi, je ein Domänenmodul und ein Screen (Regeln: `legacy-analysis.md` §4–6).

- [x] `src/domain/cricket/` mit Tests: Marks, Punkte ab dem 4. Mark, geschlossene Felder, Sieg
- [x] `src/domain/elimination/` mit Tests: hochzählen, Out-Regel, Elimination und ihr Undo
- [x] `src/domain/splitscore/` mit Tests: Zielfeld-Reihenfolge, Halbieren, Replay
- [x] Setup-Screens und Panel-Varianten (Cricket-Marks, „nächste Elimination“, aktuelles Zielfeld)

**DoD:** Jeder Modus wird einmal am Board durchgespielt; Undo stimmt in allen dreien. Abnahme am Board: `docs/test-pi.md`.

---

## M8 – Statistiken und Reporting

Detailplan: `docs/archive/m8-plan.md`.

**Ziel:** Die Auswertungen, für die es die App gibt.

- [x] `src/domain/stats/` mit Tests: 3-Dart-Average (Definition wie Legacy, Bust zählt 0), First-9, 180/140+/100+, Highest Finish, Best Leg (Darts), Highest Score, Feldtreffer, Spiele/Siege und **Elo je Modus** (E8; seit 19.11.2026 auch Mehrspieler-Matches, jeder gegen jeden mit K/√(n−1)); nur beendete Matches; Gast-Matches (E12) zählen in keiner Rangliste und nicht für Elo; Feldtreffer = Treffer aus vorhandenen Aufnahmen plus `player_field_hits`
- [x] **Meine Statistik** im Tab Konto (nur das eigene Profil, auch für den Admin): Kennzahlen, Zeitfilter, Average-Verlauf (eigenes SVG), Feldtreffer als SVG-Dartscheibe, letzte Matches
- [x] **Ranglisten je Modus** im Tab Konto als ausklappbare Karten (zugeklappt: eigener Platz und Elo; aufgeklappt: Platz, Name, Elo, Spiele)
- [x] **Elo-Verlauf** in der aufgeklappten Rangliste (17.11.2026): Liniendiagramm wie „Average je Spiel“, Zeitraum Alles / Dieses Jahr / 30 Tage; zuerst nur der eigene Verlauf, ein Tipp auf einen Namen in der Rangliste blendet weitere Spieler ein oder aus (höchstens 5, je eine Farbe)
- [x] **Punkte am Spielende** in „Meine Statistik“ (17.11.2026): je eine Kachel „Highscore“ und „Average“ für Cricket und SplitScore, nur die Punkte am Ende eines Spiels, unabhängig von der Platzierung; wie die übrigen Zahlen ohne Gast-Spiele und mit Zeitfilter
- [x] Match-Detailansicht mit Statistik pro Leg (nur Teilnehmer)
- [x] Turnier-Setzliste: ausgelost oder vom Ersteller festgelegt (ohne Elo)
- [x] Performance prüfen (SQL-Aggregation statt alles in JS, wenn es langsam wird): mit echten Daten auf dem Pi messen (`docs/test-pi.md` Messungen). Das Laden ist seit M13 Paket B gebündelt (4 Abfragen statt 5–6 je Match, Spielerfilter in SQL); die Messung trägt `docs/test-pi.md`.
- Später, eigener Meilenstein: **Checkout-Quote** (Checkouts ÷ Checkout-Darts), aus M8 herausgenommen am 5.11.2026

**DoD:** Die Berichte zeigen für reale Daten aus M6 korrekte Werte (mit einem von Hand nachgerechneten Match gegengeprüft). Abnahme am Board: `docs/test-pi.md`.

---

## M9 – Turniere

**Ziel:** Ein Abend als Turnier, immer 1 vs 1: Jeder gegen jeden, K.-o.-Baum oder Gruppen + K.-o., Setzliste ausgelost (Elo-Vorschlag kommt mit M8), jedes Turnierspiel ist ein normales X01-Match.

Detailplan: `docs/archive/m9-plan.md`.

- [x] `src/domain/tournament/`: Round Robin (Berger-Tabelle statt des Legacy-Generators, Freilos bei ungerader Zahl), K.-o.-Baum mit Freilosen nach Setzliste, Gruppen + K.-o., Tabelle mit Tie-Breaks; Tests
- [x] Schema `tournament`, `tournament_player`, `tournament_round_format`, `tournament_match`; Match entsteht beim Start des Spiels (`is_tournament`)
- [x] Seiten `/tournaments`, `/tournaments/new`, `/tournaments/[id]` (Spielplan, Tabelle oder Baum, „Spielen“, Sieger)
- [x] Match-Ende trägt den Sieger ein und öffnet die nächste Runde; Undo vom Sieg-Screen, solange das nächste Spiel des Siegers nicht begonnen hat; „Sieger festlegen“ nach einem Leg

**DoD:** Round Robin zu viert komplett über die App, Tabelle stimmt mit der Handrechnung; K.-o. zu sechst mit Freilosen bis zum Finale. Abnahme am Board: `docs/test-pi.md`.

---

## M10 – Achievements

**Ziel:** Auszeichnungen, die ein Spieler einmal verdient und behält, erkannt aus den Aufnahmen: 180, 170-Checkout („Gone Fishing“), mit jedem Doppel ein Leg gewonnen, SplitScore mit 1 Punkt beendet, SplitScore ohne Halbierung (auch mit genau 175), Elimination als Erster einen Mitspieler genullt („First Blood“), 9-Darter, Shanghai, Cricket alle Felder zu ohne Punkte und trotzdem gewonnen.

Detailplan: `docs/archive/m10-plan.md`.

- [x] `src/domain/achievements/`: eine Erkennerfunktion je Achievement über `MatchState` aller Modi, Fortschritt für „alle Finishes“ (21 Doppel, nur Double Out); Tests mit Positiv- und Negativfall
- [x] Berechnet aus den beendeten Spielen (kein Hook, Undo und gelöschte Spiele stimmen von selbst, rückwirkend ohne Lauf); nur Achievements aus Gast-Spielen werden beim Aufräumen in `player_achievement` gesichert
- [x] Sieg-Screen-Banner „Neu: …“, Galerie in „Meine Statistik“ (nur die eigene); keine Spalte in den Ranglisten
- [x] Neu (17.11.2026): **JJ „Nine“ McCarthy** (`jj-nine`), „Erziele die besten 9 Punkte möglich (T1T1T1)“: in einer Aufnahme T1 T1 T1 geworfen und gezählt (kein Bust, kein überworfener Dart), in allen Modi außer Cricket; in SplitScore damit nur in der Triple-Runde möglich

**DoD:** 180 im Spiel zeigt das Banner und steht in der Galerie; Undo nimmt es zurück; alte Matches haben ihre 180er sofort. Abnahme am Board: `docs/test-pi.md`.

---

## M11 – Sound und Komfort am Board

**Ziel:** Kleine Dinge, die das Zählen am Board angenehmer machen; jeder Punkt einzeln weglassbar.

Detailplan: `docs/m11-plan.md`. Abnahme am Board: `docs/test-pi.md` M11.

- [x] 180-Sound: die drei `.m4a` aus `Legacy/Dart/Assets.xcassets` per `<audio>`, zufällig eine, auf jedem Gerät, das die Aufnahme sieht; Schalter „Ton“ im Konto
- [x] ~~Haptik bei Bust und Match-Ende (Android)~~ (entfällt, `m11-plan.md` §7.3), sichtbare Tastenrückmeldung
- [x] ~~Schnelleingabe pro Aufnahme, nur falls die Dart-Eingabe am Board nervt (M6): Summe wird in drei Darts zerlegt, `visit.is_quick`, Feldtreffer lassen solche Aufnahmen aus~~ (nicht gewünscht, 19.11.2026)
- [ ] Kleinkram vom Board (Sammelstelle aus M6)

**DoD:** 180 löst den Sound aus, auch auf dem Zuschauer-Handy; eine gedrückte Taste leuchtet sichtbar auf.

---

## M12 – Betrieb und Härtung

Detailplan: `docs/archive/m12-plan.md`. Abnahme am Handy: `docs/test-pi.md` M12. Kein Backup (E14, bewusst: Spiel-Projekt).

- [x] PWA: Manifest, Icon, „Zum Startbildschirm hinzufügen“ (Name „DART“, Dartscheiben-Icon; Abnahme am Handy in `docs/test-pi.md` M12)
- [x] ~~unattended-upgrades auf dem Pi, stündlicher Funnel-Check mit Logzeile~~ (entfällt, 19.11.2026: Updates von Hand laut README, der Check vom Pi aus prüfte den öffentlichen Weg nicht; Healthcheck für Caddy entfällt mit E18)
- [ ] Optional: Umzug auf USB-SSD (E6, nur bei SD-Fehlern)
- [x] Security-Durchgang über den ganzen Code gegen `architecture.md` §10 (`docs/archive/m12-plan.md` §5a), Befunde behoben oder bewusst akzeptiert (Protokoll §7; Header am Pi über den Funnel geprüft, 19.11.2026)

**Teil B – Ingress prüfen** (früher eigener Meilenstein, `docs/archive/m12-plan.md` Teil B):

- [x] Diagnose-Seite `/diag` (nur Admin, hinter `DIAG_ENABLED`): ankommende Header, abgeleitete Client-IP, SSE-Ticks, Server-Action-Probe
- [x] Probe A über den heutigen Weg (Funnel → Caddy → App), Probe B mit Funnel direkt auf die App (19.11.2026, `archive/m12-plan.md` §B6)
- [x] Entscheidung E18: Caddy entfällt (Funnel liefert die Handy-IP, SSE und Server Actions laufen ohne Caddy)
- [x] Rate-Limit zählt pro Gerät (wenn Funnel die IP liefert) oder pro Spielername: pro Gerät, letzter `X-Forwarded-For`-Eintrag; Gegenprobe am Handy nach dem Umbau ok (19.11.2026), die Probe mit zwei Handys steht in `docs/test-pi.md` M12
- [x] Diagnose-Code wieder entfernt, README und `architecture.md` nachgezogen (19.11.2026)

**DoD:** Der Pi wird hart vom Strom getrennt und wieder eingeschaltet; die App läuft wieder, ein laufendes Match ist noch da; die App ist am Handy als Icon auf dem Home-Bildschirm und startet im Vollbild. Teil B: Messwerte in `docs/archive/m12-plan.md` §B6, E18 eingetragen, zehn Fehlversuche von Handy A sperren Handy B nicht, Diagnose-Code entfernt.

---

## M13 – Code-Review und Konsolidierung

**Ziel:** Die Befunde aus dem Review (6.11.2026) abarbeiten, ohne Verhalten zu ändern, außer wo der Befund ein Fehler ist.

Detailplan: `docs/archive/m13-plan.md` (eigener Meilenstein, §6 Frage 1).

- [x] Paket A – Eingabevalidierung und Fehlerfluss (dazu: beim Restart bleibt der Host Host)
- [x] Paket B – Pi-Ressourcen im Code: beendete Matches gebündelt laden, Spielerfilter in SQL, Rate-Limit-Map begrenzt, Datenbank beim Prozessende schließen
- [x] Paket B – Messung mit synthetischen Daten und mit der Pi-Datenbank (`docs/test-pi.md` Messungen)
- [x] Paket B – `synchronous = NORMAL` entscheiden (E16: `FULL` bleibt)
- [x] Paket C – Client-Lebenszyklus und Rückmeldung (dazu: Start-Button im Setup gesperrt, Lade-Platzhalter erst nach 150 ms)
- [x] Paket D – Konsolidierung und Doku
- [x] Paket E – nur wiederverwendbare Bausteine teilen: `choice-menu.tsx` (§6 Frage 4)
- [x] Paket F – Barrierefreiheit, nie auf Kosten der UX für Sehende (Axe-Lauf ohne Befund außer Kontrast)
- [x] Paket F – Kontrast von Grau und Akzent entscheiden (Option c, 11.11.2026, `theme.md` §1)
- [x] Paket F – Kontrast der Tastenfarben und der Hinweis-Leiste entscheiden (E17: Legacy-Farben bleiben)

**DoD:** siehe `docs/archive/m13-plan.md` §3. Abnahme am Board: `docs/test-pi.md`.

---

## M14 – Styling

**Ziel:** Die Tab-Seiten sehen auf Tablet und Desktop aufgeräumt aus, und die App bewegt sich dezent wie unter iOS, ohne das Zählen zu verzögern.

Detailplan: `docs/archive/m14-plan.md`.

- [x] Average-Diagramm mit fester Höhe und Schrift (§2.1)
- [x] `PageFrame` mit schmaler und breiter Spalte, Abschnitt „Breiten“ in `theme.md` (§2.2)
- [x] Statistik: im breiten Rahmen Diagramm und Dartscheibe nebeneinander, letzte Spiele unten (§2.3)
- [x] Bewegungs-Tokens, Abschnitt „Bewegung“ in `theme.md` (§4.2)
- [x] Animationen 1, 2, 4, 5, 6, 7 (§4.3)
- [ ] nach Abnahme am Board: Animationen 3 und 8 (§4.4)

**DoD:** siehe `docs/archive/m14-plan.md` §5. Abnahme am Board: `docs/test-pi.md`.

---

## M15 – Training

**Ziel:** Allein am Board üben, ohne dass es in Statistik oder Erfolge eingeht.

Detailplan: `docs/m15-plan.md`.

- [x] Menüpunkt „Training“ und Auswahl `/training`
- [x] Checkouts: zufällige Finishes, je 9 Darts
- [x] Random Player: gegen ein gewonnenes Leg von früher, Auflösung am Ende
- [x] Browser-Tests und Doku

**DoD:** siehe `docs/m15-plan.md` §7. Abnahme am Handy: `docs/test-pi.md` M15.

---

## Entscheidungen

Alle geklärten Fragen stehen als Entscheidungen E1–E19 in `docs/architecture.md` §11. Offene Fragen stehen im jeweiligen Plan unter „Offene Fragen“ (Defaults gelten ohne Antwort).
