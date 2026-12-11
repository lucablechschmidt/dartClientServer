# Test am Pi – offene Abnahmen am Board

> Sammelt die DoD aller Meilensteine, die im Code fertig sind, aber noch nicht am echten Board (Pi, Handys) abgenommen wurden. Die Detailpläne dazu liegen seit 11.11.2026 in `docs/archive/` (M5–M10, M13, M14); die Paragraphen unten verweisen dorthin. Was automatisch geprüft wird (Vitest, Abdeckung, Playwright in `e2e/`), ist erledigt und steht hier nicht.
> Ablauf: Luca deployt (`./scripts/deploy.sh`), spielt die Punkte durch, hakt sie ab und trägt Auffälliges unten unter „Beobachtungen vom Board“ ein. Ist ein Meilenstein komplett abgehakt: in `docs/project.md` abhaken, Commit „Mn: done“.
> Luca: alles.

---

## 0. Vorbereitung

- [x] Aktuellen Stand deployen; was läuft: `ssh pi 'grep IMAGE_TAG darts/.env'`.
- [ ] Mindestens zwei Handys mit Login, eines davon im Mobilfunk ohne WLAN.
- Vieles lässt sich an einem Abend verbinden: das Best-of-3 aus M5 ist das aus M6 (mit Flugmodus), ein 180er darin deckt M10 ab, und das Match eignet sich zum Nachrechnen für M8. Für M9 braucht es vier bzw. sechs Spieler (Gäste gehen auch).

---

## M5 – X01 vollständig

Plan: `archive/m5-plan.md` §0, §7.

- [x] Best-of-3-Legs-Match zu zweit am Board: Leg-Sieg-Screen, Anwurf wechselt pro Leg, Undo über die Leg-Grenze zurück ins vorige Leg.
- [ ] 4-Spieler-Spiel mit Platzierungen bis Platz 4; der Letzte kann zu Ende spielen oder aufgeben.
- [x] Historie zeigt beendete und abgebrochene Matches.

## M6 – Robustheit am Board

Plan: `archive/m6-plan.md` §0, §6.

- [ ] Komplettes Best-of-3 am Board mit zwei bis vier Mitspielern, Handy im Mobilfunk ohne WLAN.
- [ ] Während des Matches den Flugmodus etwa eine Minute einschalten, weiterwerfen, wieder ausschalten: nichts geht verloren. Notieren, was die Statuszeile gezeigt hat.
- [ ] Was auffällt (Schriftgrößen, Tippfehler am Keypad, Verzögerungen) unten eintragen; wird als Nachbesserung in M6 erledigt.

## M7 – Cricket, Elimination, SplitScore

Plan: `archive/m7-plan.md` §0, §7.

- [x] Cricket zu dritt am Board durchspielen, Undo stimmt.
- [x] Elimination am Board durchspielen, Undo stimmt (auch das Zurücknehmen einer Elimination).
- [x] SplitScore am Board durchspielen, Undo stimmt.

## M8 – Statistiken und Reporting

Plan: `archive/m8-plan.md` §0, §7, §8.

- [ ] Ein reales X01-Match aussuchen und für einen Spieler von Hand nachrechnen: Average, First-9, 180er, Highest Finish, Best Leg. Alle Kennzahlen stimmen mit `/account/stats` und `/match/[id]/stats`.
- [ ] Elo eines Modus an zwei, drei Matches von Hand nachrechnen (Start 1000, K 32; Mehrspieler-Match: jeder gegen jeden mit K/√(n−1), zu viert bei 1000: +28, +9, −9, −28), stimmt mit `/account/rankings`.
- [ ] Turnier mit festgelegter Setzliste startet in der angetippten Reihenfolge.
- [x] Performance: siehe §Messungen unten (19.11.2026, höchstens 90 ms).

## M9 – Turniere

Plan: `archive/m9-plan.md` §0, §5.

- [ ] Round Robin zu viert komplett über die App; die Tabelle stimmt mit der Handrechnung.
- [ ] K.-o. zu sechst mit Freilosen läuft bis zum Finale.

## M10 – Achievements

Plan: `archive/m10-plan.md` §0, §7.

- [ ] Ein 180er im Spiel zeigt den Banner „Neu für …“ auf dem Sieg-Screen.
- [ ] Danach steht er unter Konto → Erfolge.
- [ ] Undo vom Sieg-Screen nimmt ihn wieder weg.
- [ ] Alte Spiele mit 180ern zählen sofort (Galerie eines Spielers mit älterem 180er prüfen).

## M11 – Sound und Komfort am Board

Plan: `m11-plan.md` §1, §2, §5.

- [ ] Ein 180er (T20 T20 T20) spielt einen der drei Töne auf dem Host-Handy, egal wer geworfen hat.
- [ ] Derselbe 180er klingt auch auf einem Zuschauer-Handy, das das Match nur ansieht (dort vorher einmal irgendwo getippt, sonst sperrt der Browser den Ton).
- [ ] Undo nach einem 180er und Neuladen der Seite spielen ihn nicht noch einmal.
- [ ] Konto → Ton „Aus“: dieses Gerät bleibt beim nächsten 180er still, die anderen nicht.
- [ ] Eine gedrückte Taste leuchtet am Board sichtbar auf, auch bei schnellem Tippen und in Hell und Dunkel.
- [ ] SplitScore-Matchverlauf (`m11-plan.md` §4): nach einem echten SplitScore-Spiel „Statistik“ auf dem Sieg-Screen; jede Runde stimmt mit dem Gespielten überein (Darts, Punkte, halbiert, Stand), auch über `/history` geöffnet; die Tabelle passt mit drei Spielern aufs Handy.

## M12 – Betrieb und Härtung

Plan: `archive/m12-plan.md` §5, §6.

- [x] iPhone (Safari) → Teilen → „Zum Home-Bildschirm“ (19.11.2026): Name „DART“, Dartscheiben-Icon; Start vom Icon ohne Browserleiste, die Anmeldung bleibt erhalten.
- [ ] Falls ein Android-Handy mitspielt: Android (Chrome) → „App installieren“ bzw. „Zum Startbildschirm hinzufügen“: dasselbe; das Icon wird von der runden Maske nicht beschnitten.
- [ ] Im Vollbild ein Match zählen: oben und unten nichts verdeckt (Notch, Home-Leiste), Hell und Dunkel.
- [x] Rate-Limit pro Gerät (E18, bestanden 19.11.2026): auf Handy A (Mobilfunk) zehnmal mit falschem Passwort anmelden, der elfte Versuch meldet „zu viele Versuche“; Handy B (anderes Netz) kann sich sofort anmelden.
- [x] Sicherheits-Header über den Funnel (19.11.2026, alle da): `curl -sI https://<pi>.<tailnet>.ts.net/login` zeigt `content-security-policy`, `x-frame-options: DENY`, `x-content-type-options: nosniff`, `referrer-policy: same-origin` (`archive/m12-plan.md` §5a).

## M13 – Code-Review und Konsolidierung

Plan: `archive/m13-plan.md` §0.3, §3.2 Schritt 4, §7. Kontrast und `synchronous` sind entschieden (`architecture.md` E16, E17).

- [x] Statistik-Seiten mit der Pi-Datenbank messen, Zielwert < 500 ms (siehe §Messungen; 19.11.2026, höchstens 90 ms).
- [x] Optional: `curl /api/health` bei gesperrter Datenbank liefert `{"ok":false}` ohne Pfad (wurde nicht von Hand geprüft).

## M14 – Styling

Plan: `archive/m14-plan.md` §0, §4.4, §5.

- [ ] Screenshots `docs/screenshots/*-desktop.png` ansehen: auf 1440 px sitzen Überschrift, Labels und Karten jeder Tab-Seite in einer Spalte; die Statistik zeigt Diagramm und Dartscheibe nebeneinander mit normaler Achsenschrift.
- [ ] Am Handy (375 px) sieht alles aus wie vorher.
- [ ] Animationen am Handy abnehmen (Kandidaten 1, 2, 4, 5, 6, 7); der Zählscreen nimmt Eingaben ohne Wartezeit an.
- [ ] Mit „Bewegung reduzieren“ (System-Einstellung) läuft keine Animation.
- Nach der Abnahme kommt Schritt 3 als Code (Kandidaten 3 und 8, `archive/m14-plan.md` §4.4; Checkliste in `project.md` M14).

## M15 – Training

Plan: `m15-plan.md` §7.

- [ ] Checkouts am Handy: ein paar Finishes werfen, mit Undo zurück ins vorige Finish und einmal neu laden; beenden zeigt die Zusammenfassung.
- [ ] Random Player am Handy bis zum Ende, mit Undo und einem Reload mittendrin; vor dem Ende ist der Gegner nirgends zu erkennen.
- [ ] Random Player mittendrin verlassen und übers Menü zurück: „Weiterspielen“ führt ins laufende Spiel.
- [ ] Danach sind Statistik, Rangliste, Erfolge und Verlauf unverändert.

## Nachträge ohne eigenen Plan (11.–19.11.2026)

Features, die nach dem Archivieren der Pläne direkt umgesetzt wurden (Commits vom 11., 17. und 19.11.2026); die Regeln stehen in `legacy-analysis.md` §9, `architecture.md` E8 und `theme.md`.

- [x] Adaptives Tastenfeld: In Cricket zu dritt sind Felder gesperrt, die alle geschlossen haben. In SplitScore gehen in der Double-Runde Zahlen erst mit Double, in der Triple-Runde erst mit Triple. X, 0 und Undo gehen immer.
- [x] X in Cricket und SplitScore: nach einem Treffer füllt X den Rest der Aufnahme mit Fehlwürfen, der Spieler wechselt; ein Undo nimmt beide Fehlwürfe zusammen zurück, Treffer gehen einzeln zurück. Im hellen Modus hebt sich X deutlich von den gesperrten Tasten ab.
- [x] Vor dem ersten Dart lassen sich die Spieler im Zählscreen per Halten und Ziehen umsortieren; nach dem ersten Dart nicht mehr.
- [ ] Checkout-Hinweis je Out-Regel: X01 mit Single-Out zeigt bei 40 einen anderen Weg als mit Double-Out (D20).
- [x] SplitScore: das erste Ziel (15) steht neben dem Anwurf-Hinweis.
- [x] Spielregeln: der Info-Knopf im Setup jedes Modus zeigt die Regeln, die Abschnitte klappen auf und zu.
- [ ] Ein abgebrochenes Spiel steht in keiner Statistik und ist am Tag nach dem Start aus der Historie verschwunden.
- [ ] Historie `/history`: Filter nach Modus, „Weitere laden“ holt die nächsten 25.
- [x] Statistik: ein Tipp auf ein Feld der Dartscheibe zeigt Single, Double und Triple getrennt; Cricket und SplitScore zeigen Highscore und Durchschnitt der Punkte am Spielende.
- [x] Rangliste: der Elo-Verlauf zeigt die eigene Linie, ein Tipp auf einen Namen blendet dessen Linie ein und aus (höchstens fünf).
- [ ] Ein Mehrspieler-Match (drei oder vier Spieler) verändert die Elo aller Teilnehmer (E8, 19.11.2026); ein Match mit Gast nicht.
- [x] Erfolg „JJ „Nine“ McCarthy“: T1 T1 T1 in einer Aufnahme (nicht in Cricket) steht danach unter Konto → Erfolge.
- [ ] „Kontrast erhöhen“ in den Bedienungshilfen des Handys macht Grau und Blau dunkler.

---

## Messungen

Statistik-Performance auf dem Pi (`archive/m8-plan.md` §7, `archive/m13-plan.md` §3.2 Schritt 4). Messen z. B. mit `time curl -s -b cookie https://…/account/stats`. Schwelle 500 ms; erst wenn die nicht reicht, kommt eine Aggregat-Tabelle (`archive/m13-plan.md` §5).

| Datum | DB-Größe | beendete Matches | `/account/stats` | `/account/rankings` | Sieg-Screen | Bemerkung |
|---|---|---|---|---|---|---|
| 19.11.2026 | – | Testdaten | ≤ 90 ms | ≤ 90 ms | ≤ 90 ms | höchster gemessener Wert 90 ms, weit unter der Schwelle; keine Aggregat-Tabelle nötig. Nach dem Löschen der Testdaten und einigen Wochen echter Spiele bei Gelegenheit wiederholen. |

---

## Beobachtungen vom Board

(Aus `archive/m6-plan.md` §7 übernommen; hier weiterführen. Was nicht sofort gemacht wird, kann auch als Punkt in `m11-plan.md` „Kleinkram vom Board“ landen.)

Bekannt aus den Tests (1.11.2026):

- Reißt das Netz ab, **bevor** der Zählscreen fertig geladen ist, fehlt ein nachgeladenes Code-Stück und es erscheint die Fehlerseite („Nochmal versuchen“). Ist die Seite einmal geladen und die erste Aufnahme gespeichert, geht nichts mehr verloren. Am Board heißt das: Spiel bei Netz öffnen. Abhilfe wäre ein Service Worker, der die Seite vorhält (PWA in M12).
- Nach einem Abriss der Live-Verbindung (SSE) lädt jedes Gerät beim Wiederverbinden einmal nach; vorher konnte ein zuschauendes Handy den alten Stand behalten.

Vom Board:

- 7.11.2026: Checkout-Hinweise geprüft, vier falsche Einträge (10, 53, 86, 143) korrigiert (erledigt).
- 7.11.2026: allein spielend steht die vorherige Aufnahme blass hinter den leeren Feldern (erledigt).
