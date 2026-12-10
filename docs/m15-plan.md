# M15-Plan – Training

> Detailplan zu `project.md` M15 (10.12.2026). Neuer Bereich „Training“ im Spielmenü unter „Turnier“, zuerst mit zwei Varianten: **Checkouts** und **Random Player**. Weitere können folgen.
> Stand: umgesetzt (10.12.2026) mit den Defaults aus §8; offen sind die Abnahme am Handy (`test-pi.md` M15) und die Fragen 8 und 9.

---

## 0. Ziel

- Allein am Board üben, auf einem Gerät.
- Trainingsspiele zählen **nirgends**: keine Statistik, keine Rangliste, kein Elo, keine Erfolge, keine Feldtreffer, nicht im Verlauf.

## 1. Grundentscheidung: Training wird nicht gespeichert

Der Stand liegt nur im `localStorage` des Geräts, getrennt je eingeloggtem Spieler. Es entsteht kein `match` in der Datenbank.

- „Zählt nicht“ gilt damit von selbst. Statistik, Erfolge, Verlauf und Aufräumroutine bleiben unverändert, kein Filter kann vergessen werden.
- Keine Migration, kein Bot als Spieler in der Tabelle `player`.
- Reload und geschlossener Tab verlieren nichts; Zählen geht ohne Netz.
- Preis: Ein Training lässt sich nicht auf einem zweiten Gerät fortsetzen oder ansehen, und es gibt keine Trainingshistorie.

Der Server wird nur einmal gebraucht: um für „Random Player“ einen Gegner zu holen (nur lesend).

## 2. Routen

| Route | Inhalt |
|---|---|
| `/` | Spielmenü, neuer Button „Training“ unter „Turnier“ |
| `/training` | Auswahl der Variante |
| `/training/checkouts` | Checkout-Training (ohne Setup, startet oder setzt fort) |
| `/training/random-player` | Setup: Startpunktzahl, Regeln, max. Average |
| `/training/random-player/play` | Zählscreen gegen den Gegner; ohne laufendes Training zurück zum Setup |

Jede Seite ruft `requireSession()`. Keine Tab-Leiste auf Setup und Zählscreens, wie bei `/new/[mode]`.

## 3. Screens

### 3.1 Auswahl `/training`

```
‹ Zurück
Training
Zählt nicht für Statistik und Erfolge

┌────────────────────────────────────┐
│ Checkouts                        › │
│ Zufällige Finishes, je 9 Darts     │
├────────────────────────────────────┤
│ Random Player                    › │
│ Gegen ein echten Spieler von früher│
└────────────────────────────────────┘
```

`CardList`/`CardRow`. Eine weitere Variante ist später eine weitere Zeile.

### 3.2 Checkouts `/training/checkouts`

```
✕              Checkouts
        3 von 7 geschafft

               121
        Aufnahme 2 von 3
           [T20] [ 1 ] [   ]

        Checkout: D20            ← Hinweis-Leiste
┌────────────────────────────────────┐
│              Keypad                │
└────────────────────────────────────┘
```

- Zähler, großer Rest, die drei Dart-Plätze, Checkout-Hinweis, das normale Keypad.
- Nach geschafftem oder verpasstem Finish kurze Meldung („Geschafft mit 5 Darts“ / „Nicht geschafft“) in der Hinweis-Leiste, das nächste Finish steht sofort da.
- ✕ fragt nach (`ConfirmSheet`) und zeigt dann die Zusammenfassung: geschafft/versucht, Quote, höchstes geschafftes Finish, die verpassten Finishes. Buttons „Nochmal“ und „Fertig“.

### 3.3 Setup `/training/random-player`

```
‹ Zurück
Random Player
Training

┌────────────────────────────────────┐
│ ◎ Startpunktzahl             501 ⌄ │
│ [Single In ⌄]     [Double Out ⌄]   │
├────────────────────────────────────┤
│ ◎ Max. Average                50 ⌄ │
└────────────────────────────────────┘

[ Starten                          → ]
         501 · Average bis 50
```

- Startpunktzahl und Regeln wie im X01-Setup (`ScoreChoice`, `RuleTile`).
- Max. Average im selben Bauteil wie die Startpunktzahl: 40, 50, 60, 80, „egal“ und ein eigener Wert (20–180). Default egal.
- Gibt es keinen passenden Gegner: Fehlermeldung „Kein passendes Spiel gefunden. Average erhöhen oder andere Startpunktzahl wählen.“

### 3.4 Zählscreen `/training/random-player/play`

- Der normale X01-Zählscreen (`StandardBoard`) mit zwei Panels: eigener Name und „Bot“.
- Anwurf: vor dem ersten Dart ein Panel antippen, wie beim normalen Spiel. Default: ich.
- Nach der eigenen Aufnahme erscheint die Aufnahme des Gegners nach etwa halben Sekunde in dessen Panel, solange ist das Keypad gesperrt.
- Undo nimmt den letzten **eigenen** Dart zurück, eine danach geworfene Gegner-Aufnahme verschwindet mit. Wirft der Gegner danach erneut, wirft er dasselbe.

### 3.5 Ende mit Auflösung

```
            Gewonnen!   (oder: Verloren)

        Dein Gegner war
             Anna
        am 3.12.2026 · Average 47,3 · 33 Darts

        Du: Average 51,0 · 30 Darts

[ Neuer Gegner ]
[ Fertig ]
  Letzten Dart zurücknehmen
```

„Neuer Gegner“ startet mit denselben Einstellungen. ✕ während des Spiels bricht ab und löst den Gegner ebenfalls auf.

## 4. Regeln

### 4.1 Checkouts

- Die Finishes kommen aus `CHECKOUT_RESTS` (`src/domain/checkouts.ts`, also genau die Einträge aus `ROUTES`), zufällig, nie zweimal dasselbe direkt nacheinander.
- Je Finish 3 Aufnahmen (9 Darts), Double Out. Bust wie im X01: Die Aufnahme zählt 0 und ist verbraucht.
- Checkout beendet das Finish sofort; nach der dritten Aufnahme ohne Checkout ist es verpasst.
- Undo geht auch über die Grenze zurück ins vorige Finish; das schon gezogene nächste Finish bleibt dasselbe.
- Läuft, bis man beendet.

### 4.2 Random Player

- Kandidaten: beendete X01-Spiele mit derselben Startpunktzahl und denselben In/Out-Regeln, **ohne Gäste**.
- Gegner ist **ein Leg, das der Sieger des Spiels per Checkout gewonnen hat**. Der Average dieses Legs (3-Dart, wie in der Statistik) muss ≤ Max. Average sein.
- Aus allen passenden Legs wird eines zufällig gezogen, auch eigene.
- Der Gegner wirft die Aufnahmen dieses Legs in der gespeicherten Reihenfolge. Weil das Leg mit einem Checkout endet, gehen ihm die Aufnahmen nie aus.
- Gespielt wird genau ein Leg.
- Name und Datum kommen mit den Aufnahmen aufs Gerät, werden aber erst am Ende angezeigt.

Frage: Für mehr abwechlungsreiche Spiele können alle Aufnahmen bis aufs Finish und ggf erste Punkte zufällig passieren; Ist das umsetzbar? → Ja, Vorschlag in §8 Frage 8.

## 5. Code

| Schicht | Neu |
|---|---|
| `src/domain/training/checkouts.ts` | Zustand `{ targets, rounds }`, `applyDart`, `undoDart`, Zusammenfassung; je Finish ein X01-Leg mit einem Spieler. Zufall als Parameter |
| `src/domain/training/opponent.ts` | `opponentCandidates(matches, filter)`; Zustand `{ script, starter, eigene Aufnahmen }`, daraus das X01-Leg mit zwei Spielern; `applyDart`, `undoDart` |
| `src/server/training-service.ts`, `training-actions.ts` | `findOpponent(deps, filter)`: `listFinishedMatches`, Kandidaten, Auswahl mit `deps.random()`; Zod-Prüfung in der Action |
| `src/components/training/` | Hooks für den Stand im `localStorage` |
| `src/components/screens/training/` | Auswahl, Checkout-Screen, Setup, Gegner-Screen, Auflösung |
| `src/app/(site)/training/page.tsx`, `src/app/training/…` | die Routen aus §2 |
| `src/i18n/de.ts` | Abschnitt `training` |

Wiederverwendet: X01-Regeln, `Keypad`, `ScoreGrid`, `StandardBoard`, `DartSlots`, `CheckoutHint`, `ScoreChoice`, `RuleTile`, `ConfirmSheet`, `useWakeLock`, 180-Sound. `useVisitSync` wird nicht gebraucht (kein Server beim Zählen).

Die Datenbank (`src/db`) bleibt unverändert.

## 6. Schritte

Jeder Schritt ist ein Commit, Domäne test-first.

1. `feat(training): add the training menu` – Button, `/training`, Texte.
2. `feat(training): checkout training rules` – Domäne mit Tests.
3. `feat(training): checkout training screen` – Route, Speicher, Zusammenfassung.
4. `feat(training): pick a random opponent` – Kandidaten und Service mit Tests.
5. `feat(training): play against a random player` – Setup, Zählscreen, Auflösung.
6. `test(training): browser tests` – `e2e/training.spec.ts`, Screenshots.
7. `docs(training): …` – `architecture.md` (neue Entscheidung E19 „Training wird nicht gespeichert“), `CLAUDE.md` Routen, `docs/test-pi.md`.

## 7. DoD

- Beide Varianten am Handy einmal bis zum Ende gespielt, mit Undo und einem Reload mittendrin.
- Danach sind Statistik, Rangliste, Erfolge und Verlauf unverändert.
- Der Gegner ist bis zum Ende nirgends zu erkennen.

## 8. Offene Fragen (Defaults gelten ohne Antwort)

1. **Nicht speichern (§1) in Ordnung, oder willst du später sehen, wie sich deine Checkout-Quote entwickelt?** Default: nicht speichern.
2. **Checkouts: Bereich wählbar** (z. B. 2–40, 41–100, 101–170)? Unter den Finishes sind viele mit nur einem Dart. Default: alle, ohne Auswahl.
3. **Checkouts: Hinweis mit dem Weg anzeigen?** Default: ja, immer.
4. **Checkouts: feste Rundenzahl** (z. B. 10 Finishes) statt endlos? Default: endlos.
5. **Random Player: In/Out-Regeln müssen auch passen**, nicht nur die Startpunktzahl? Default: ja, sonst kann der Gegner mit einem Wurf gewinnen, der bei dir nicht gilt.
6. **Random Player: Max. Average bezogen auf das gespielte Leg** oder auf das ganze Spiel? Default: das Leg, denn genau gegen das spielst du.
7. **Random Player: eigene alte Spiele als Gegner erlauben?** Default: ja.
8. **Random Player: Aufnahmen zufällig statt wie gespeichert** (Frage aus §4.2)? Umsetzbar. Fest bleiben die Finish-Aufnahme und bei Double/Triple In alles bis zu den ersten Punkten. Zwei Wege für den Teil dazwischen:
   - a) **Mischen:** dieselben Aufnahmen in zufälliger Reihenfolge. Summe, Dartzahl und Average bleiben, das Finish passt weiterhin. Kleiner Aufwand (Busts bleiben an ihrem Platz).
   - b) **Neu würfeln:** erfundene Aufnahmen mit derselben Gesamtsumme und Anzahl. Mehr Abwechslung, aber deutlich mehr Aufwand (glaubwürdige Darts), und man spielt nicht mehr gegen das echte Leg.

   Default: wie gespeichert (§4.2). Empfehlung, falls es abwechslungsreicher werden soll: a.
9. **Random Player: laufendes Spiel im Setup zum Weiterspielen anbieten?** Nach einem Reload geht es weiter; wer aber die App verlässt und wieder über das Menü kommt, landet im Setup, und „Starten“ ersetzt das laufende Spiel. Default: so lassen.
