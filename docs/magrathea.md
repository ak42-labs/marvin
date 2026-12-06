# Magrathea – Spiel 3 der Marvin Arcade (Lande-Spiel)

Status: Teil A umgesetzt (Original-Spiel). Teil B = neues Level-Design, freigegeben 06.12.2026, Umsetzung als Kopie (siehe B, Fortschritt). Teil C = offen.
Dateien: `games/magrathea.js`, `games/magrathea.html`, Test `node tests/magrathea.test.js` (Pixel 7, ~36 Prüfungen).
Arbeitsweise mit Armin: **erst besprechen, dann Bilder/Mock-up, dann umsetzen**. Fragen in Antworten **immer zuerst**, Details danach.
Versionsgeschichte im Detail: `docs/changelog.md` (alle Zeilen „Magrathea …“).

---

## A. Was im Spiel ist (Stand 06.12.2026)

**Idee:** Eigenes Lande-Spiel (Schwerkraft, Schub, Tank, zackiges Gelände) – kein Nachbau. Marvins Kapsel (Pixel, mit Augen) landet auf Baustellen des Planetenbauers Magrathea. Hochformat 180×320, einfarbig Amber, Press Start 2P + Sora.

**Steuerung** (immer nur eine aktiv, Wahl unten am Titel/Game Over, gespeichert `marvin.magratheaMode` = `normal`|`profi`):
*   **ARCADE** (intern `normal`): ein Finger irgendwo auf der ganzen Seite (auch unter dem Bild, nur Knöpfe nicht). Seitlich ziehen = kippen (60 px = volle Neigung), rauf ziehen = Gas stufenlos (40 px = voll). Loslassen = Gas weg, Neigung bleibt; neu aufsetzen macht dort weiter.
*   **PROFI**: nur Neigen. Seitlich = kippen (50° Handy = voll, geglättet), nach vorne (Oberkante weg) = Gas (18° = voll), 3° Totzone. Nullstellung = Haltung beim Start jeder Runde.
*   **Mac**: Pfeil links/rechts = kippen, Pfeil hoch/Leertaste = Gas (fährt weich hoch/runter).
*   Größte Neigung 63°.

**Schwierigkeit** (`marvin.magratheaDiff`, je eigener Rekord `marvin.magratheaHi.<stufe>`):

| | LEICHT | NORMAL | SCHWER |
|---|---|---|---|
| Tank | 999 | 850 | 700 |
| sanft (volle Punkte) bis ↓ / ↔ / Schräglage | 18 / 10 / 15° | 15 / 8 / 12° | 12 / 6 / 10° |
| hart (halbe Punkte, „HART GELANDET“) bis | 28 / 15 / 22° | 22 / 12 / 18° | 18 / 10 / 15° |

**Je Baustelle schwerer** (für alle Stufen gleich): Landeflächen schmaler (×5 nie unter 14 px ≈ 1,5× Kapsel, ×10 = 12 px), Gelände schroffer (ab Baustelle 8 gleich), Schwerkraft alle 2 Baustellen +7,5 % (max +30 %). Tank jede Baustelle wieder voll (Kürzen = Reserve, falls zu leicht).

**Punkte:** Rest-Tank × Faktor (mind. 50 × Faktor), hart = die Hälfte. Vollgas ≈ 100 Tank pro Sekunde. 3 Leben.

**Landeflächen + Themenwelten:** 3 Flächen (×2, ×3, ×5), ab Baustelle 3 eine vierte ×10 (Luxus). Pro Baustelle eine Welt (Baustelle 1 immer Norwegen, dann zufällig ohne direkte Wiederholung; nach Absturz bleibt sie). Einblendung „BAUSTELLE n · WELT“.

| Welt | ×2 | ×3 | ×5 | ×10 |
|---|---|---|---|---|
| NORWEGEN | WALD | FELS | FJORD | SAUNA |
| KÜSTE | STRAND | BUCHT | RIFF | MARINA |
| WÜSTE | SAND | DÜNE | PALME | OASE |
| BIERLAND | SCHAUM | HOPFEN | FASS | WIESN |
| BAUSTELLE | KIES | BETON | KRAN | POOL |  ← Kopie: STADT | BÜRO | TURM | DOM | MARKT |
| ALPEN | TAL | ALM | BERG | KITZ |

**Bildschirm:**
*   Oben: Punkte, HI (der gewählten Stufe), TANK-Balken + Zahl (zählt runter, blinkt unter 20 %), Leben.
*   Tempo ↓/↔ neben der Kapsel, Farbe fließend Amber → Orange → Terrakotta (ab 70 % der Sanft-Grenze wärmer, Orange = harter Bereich, Terrakotta = Absturz). Kein Blinken.
*   Meldungen mittig im Himmel, Reihenfolge: Überschrift (GELANDET / HART GELANDET / GAME OVER) → Marvins Spruch → Aufforderung (TIPPEN / NOCHMAL?). Spruch-Zeilen: 2 Sätze = je eine Zeile; 3 kurze Sätze = eine Zeile, sonst max. 2 Zeilen; `\n` = gewollter Umbruch; geschütztes Leerzeichen ` ` hält zusammen.
*   Gelände: hauchdünne Linie, Füllung läuft nach unten aus, Landebalken liegen auf der Linie. Gipfel nie höher als y 160 (Meldungen bleiben frei).
*   Titel / Game Over: Gelände stark gedimmt (`MENU_DIM` .035), Einstellungen an gleicher Stelle in zwei ruhigen Zeilen, eng und mittig: `► ARCADE   PROFI` / Erklärung („Finger ziehen: ◄ ► lenken · ▲ Gas“ bzw. „Handy neigen: …“) / `LEICHT ► NORMAL SCHWER`. Gewählt = Amber + Pixelpfeil, Rest gedämpftes Amber. Tipp dort startet nicht.

**Marvins Sprüche** (Liste im Code: `CRASH`, `LANDED`, `HARD`, `LOW_FUEL`, `EMPTY`, `LAST`). Regeln, mit Armin erarbeitet: trocken-zynisch, **du** statt Sie, kein englisches „… Nicht.“-Muster, nicht wiederholen, was die Überschrift schon sagt (kein „Gelandet.“ unter GELANDET – Ausnahmen mit Bezug: „Wir sind unten! Tiefpunkt neu definiert.“, „Sicher unten. Wie langweilig.“). Nie zweimal derselbe Spruch hintereinander. Einblendungen im Flug 5 s.

---

## B. Neues Level-Design (entschieden 06.12.2026, Umsetzung läuft als Kopie)

**Vorgehen:** Umsetzung in einer **Kopie** `games/magrathea-neu.html` + `games/magrathea-neu.js` (globaler Name `MagratheaNeu`), Test `node tests/magrathea-neu.test.js`. Nicht in `games/list.js`, nur per Direkt-Link `https://ak42-labs.github.io/marvin/games/magrathea-neu.html` (Zusatz `?w=BIERLAND` erzwingt eine Welt, `?n=3` startet bei Baustelle 3 – nur zum Testen). Kein Branch, weil Pages nur `main` ausliefert und Armin am Handy testen soll; das Original und sein geteilter Link bleiben unberührt. **Gibt Armin die Kopie frei:** Inhalt der Kopie ins Original übernehmen (Name wieder `Magrathea`, Testparameter dürfen bleiben), Kopie + Kopie-Test löschen, Changelog, `CLAUDE.md`.

**Fortschritt (abhaken beim Bauen):**
- [x] B1 Kollision mit geschlossener Form
- [x] B2 Alpen + Norwegen
- [x] B3 Küste (Steilküste, große Welle) + Wüste (Dünen, Utah-Felsen)
- [x] B4 Baustelle = Skyline → ersetzt durch Stadt (B4 neu)
- [x] B5 Bierland = Bierstadt
- [x] B6 Namen rutschen / Bierland nur ×n
- [x] Test, Handy-Prüfung, Link an Armin (06.12.2026, alle Prüfungen grün)
- [x] Armin testet am Handy (1. Durchgang, 06.12.) – Rückmeldung:
  - Norwegen, Bierland: passt, abgehakt. Alpen: abgehakt bis auf Beschriftung (behoben) und Wunsch nach schrägen Steilwänden mit Überhang + Fläche am Fuß.
  - Küste: Welle höher, nie am Bildrand (behoben); Wellenform war „erwürgter Truthahn“ → neue Form (Kamm rollt über, Spitze hängt, darunter hohl) als Vorschau.
  - Alpen: Kletterwand (kantig, kippt schräg über eine tiefe Fläche; ersetzt dort den Schnabel) als Vorschau.
  - Offen, eigene Besprechung: Wüste fehlt „Esprit“; Baustelle wird „Stadt / City Skyline“ mit Elementen wie in Armins ursprünglichen Skyline-Screenshots.
- [x] Mock-ups Welle + Steilwand mit Armin abgestimmt (06.12., mehrere Runden), umgesetzt in der Kopie:
  - **Welle (Küste):** Form von Armins Vorlage abgemessen (`WTOP`/`WUND` in `magrathea-neu.js`, in Wellenhöhe H): langer Rücken, runder Kamm, Spitze waagrecht ohne Dorn, Unterseite bauchiges C (`DEEP` = weiter nach innen), läuft flach in den Boden. `surf()` legt die Flächen neu: Rückenfläche direkt am Fuß des Rückens, Kammfläche unter dem Kamm (veraltet „nie ×10“ → jetzt immer die höchste Fläche, siehe Belohnung unten), vorn Platz zum Anfliegen (nie vom Bildrand).
  - **Steilwand (Alpen, halbe-halbe):** `crag()` – oben Fläche, Deckel gerade/leicht wellig/rau, läuft spitz (ohne Knick) über die tiefe Fläche am Fuß. Level mit Wand = Rest sanft (keine Spitzen, weiche Hügel); ohne Wand = spitze Alpen wie gehabt. Schnabel nur ohne Wand.
- [x] Armin testet Welle + Steilwand am Handy (06.12.: „sehr sehr gut, so drinnen lassen“)
- [x] Stadt (statt Baustelle) mit Armin per Mock-up abgestimmt („gekauft“), umgesetzt in der Kopie – siehe B4
- [x] 2. Handy-Runde Küste/Alpen (06.12.): vor der Kammfläche immer freie Einflugseite (12 px mehr Platz, Flächen davor flach ≤ 16 px über dem Wellenfuß); Alpen-Schlucht der ×10 mit Boden bis 10 px neben der Fläche (vorher 2,5 px, „keine Toleranz“)
- [ ] Armin testet Stadt am Handy
- [x] Belohnung (Armin 06.12., ersetzt „nie ×10 unter der Welle“): das Schwere gehört unten rein – unter dem Wellenkamm und am Fuß der Steilwand liegt immer die höchste Fläche (ab Baustelle 3 ×10), beim Kran der MARKT ×10 unter dem Ausleger
- [ ] Danach Wüste („Esprit“)
- [ ] Freigabe: Kopie ins Original übernehmen, Kopie löschen

### B1. Kollision: geschlossene Form statt Höhenlinie
Umsetzung: `terrain()` → `nature()` (Berge, Küste, Wüste) / `city()` / `beerland()`; `solidAt()`, `hit()`, `labelTop()`. `s.feat` listet besondere Elemente (welle, wand, kran, kran-drunter, tafelberg, felsturm, felsnadel) für Tests. Test-Schnittstelle: `MagratheaNeu.level(n)`, `MagratheaNeu.hitAt(x, y, winkel)`.
Bisher kannte das Spiel nur „Boden-Höhe bei x“ (`groundY`). Überhänge (Welle, Kletterfels, Weizenglas-Bauch, Tulpenstiel, Krug-Henkel, Tisch) brauchen echte Formen.
*   Gelände = Liste geschlossener Formen `s.solids` (Punkt-in-Polygon, gerade/ungerade Strahl-Regel). Berge/Küste/Wüste/Stadt = eine Form (Linie + unten zu), Bierland = Bodenstreifen + je Gegenstand eine Form (+ Tischplatte, Tischbeine).
*   Treffer = ein Kapsel-Punkt (Beine, Unterseite Mitte, Seiten, Kuppel) steckt in einer Form oder einem Landebalken, **oder** eine Formecke steckt in der Kapsel (fängt dünne Spitzen zwischen den Beinen).
*   Landung wie bisher (Grenzen je Schwierigkeit), zusätzlich muss der tiefste Fuß auf Höhe der Balken-Oberkante sein (±3 px). Wer mit der Seite am Überhang hängen bleibt, stürzt ab.
*   Später denkbar (Armin): Decke/Höhle oben – jetzt nicht.

### B2. Alpen + Norwegen (abgehakt)
*   **Höhe nach Bedeutung** (Neigung je Fläche ×2 ×3 ×5 ×10; o = oben y 174–200, m = Mitte 214–242, u = unten 258–290, - = egal 180–288): NORWEGEN `-ou-` (WALD egal, FELS oben, FJORD unten, SAUNA egal), KÜSTE `um-u`, WÜSTE `-o-u`, BAUSTELLE `u-o-` (Kopie: STADT, Höhe aus den Gebäuden), ALPEN `umo-` (TAL unten, ALM Mitte, BERG oben, KITZ egal aber knifflig). BIERLAND: Höhe ergibt sich aus den Gegenständen.
*   Stützpunkte = Flächen + je Lücke Massiv-Buckel (1 bei Lücke < 55 px, sonst 2; Buckel 30–95 px über der höheren Seite, Mulden 10–30 px).
*   Verbinden: Alpen gerade Linien mit Rauheit ±7 (alle 4–6 px), Norwegen Kosinus mit Rauheit ±4.
*   **Nervenkitzel-Fläche:** Alpen = höchster Faktor, Norwegen = FJORD. Tief liegend → Wände links/rechts 50–85 px hoch (2,5 px neben der Fläche) = Schlucht; hoch liegend → Abbrüche 50–80 px.
*   Hohe Flächen (y < 225): auf einer Seite eine Spitze (5 px daneben, 24–46 px höher) = Plateau neben dem Gipfel; sonst Schulter 3–9 px tiefer.
*   **Überhang** („Schnabel“ an einem Buckel: Punkte (x ± 7, y + 3), (x ± 1, y + 16)): Alpen 85 %, Küste 40 %, Norwegen 35 % – höchstens einer pro Bild. Nicht übertreiben.
*   Gipfel nie höher als y 160.

### B3. Küste + Wüste
*   **Küste:** sanft rollend (Kosinus), zwischen Flächen Buckel oder Mulde. Steilküste auf einer Seite (Rand-Plateau 186–206), Profil wie eine Welle (`1-(1-t)^3` bzw. `t^3`) mit Schnabel-Überhang. Keine Wasserlinie.
*   **Große Welle** (neu, nicht bei jeder Küste: ab Baustelle 2 manchmal, ~50 %): 40–70 px hoch, Kamm rollt nach vorne über, **Landefläche am Fuß unter dem Kamm** (Kamm ragt 35–60 % über die Fläche) – Mutprobe: unter den Überhang schweben.
*   **Wüste:** Dünen (Stützpunkte 24–36 px, Buckel 12–26 px, flach rauf, Lee-Seite steil `1-(1-t)^2`).
*   **Utah-Felsen** (Monument Valley, als Elemente auf den Dünen, nicht immer): **Tafelberg** (breit, flach, steile Wände, unten Schuttkegel; der Gipfel trägt die Fläche ×3), **Felsturm** (schmaler, flach, keine Fläche), **Felsnadel** (schlank, runder Kopf). Höchstens 3 Felsen pro Bild. Name DÜNE evtl. später MESA (Namen werden ohnehin noch angepasst).

### B4. Stadt (ersetzt Baustelle/Skyline, umgesetzt 06.12.2026 in der Kopie)
*   Welt `STADT`, Flächen BÜRO ×2, TURM ×3, DOM ×5, MARKT ×10. Code: `city()` in `magrathea-neu.js` (ersetzt `skyline()`).
*   **Gebäude-Katalog** im Stil von Armins Clip-Art (Mittelzeile): Umriss hell, Fenster/Säulen gedimmt (Deko, durchfliegbar). Unter Beschriftungen keine Fenster.
*   **Zuordnung:** ×10 MARKT (Fläche auf dem Schild), ×5 DOM oder TANK (Wassertank frei stehend oder auf einem Dach; Bürohaus mit Tank = halb so hoch wie Hochhaus), ×3 BRÜCKE/BÜRO/TURM, ×2 BÜRO/TURM (nach Breite). Kessel 22 px hoch (Beschriftung passt), Säule kurz. Deko-Gebäude ohne Fläche (Halle, Theater, Nadel) füllen auf.
*   **Kran** (statt Statue, ~halbe Levels): waagrechter Ausleger als eigene feste Form. Entweder Fläche KRAN auf dem Ausleger-Ende (übernimmt ×5) oder Ausleger über dem MARKT ×10 → drunter einfliegen. Einflugschneise unter dem Ausleger immer ≥ 45 px. Ausleger über dem MARKT: die offene Seite (Ausleger-Ende) liegt nie am Bildrand, der Nachbar dort wird ebenfalls niedriger (Einflug frei, Handy-Test 06.12.).
*   Brücke: Bogen = Deko, Fläche auf der Fahrbahn. Zu breit → Hochhaus statt Brücke.

### B5. Bierland = Bierstadt (abgehakt, Mock-up `bier-land` gezeigt)
Katalog mit **festen Verhältnissen** (Größe variabel, Verhältnis nie):

| Form | Verhältnis (B : H) | Details | Fläche |
|---|---|---|---|
| Maßkrug | 1 : 1,6 (+ Henkel 0,5 B) | gerader Rand oben (keine Daumenrast), Henkel nach Vorlage, kürzer (oben 22 %, unten 72 % der Höhe), Bodenplatte sichtbar, Henkel links oder rechts, innen D-Loch (nur Zeichnung, Henkel ist massiv) | ×3, ×2 |
| Weizenglas | 1 : 3 | mit Bauch, unten schmal, Fuß leicht breiter; Profil `[[0,.44],[.08,.48],[.22,.5],[.45,.43],[.7,.32],[.82,.28],[.9,.3],[.95,.36],[1,.38]]`, Rand .88 B | ×5 |
| Tulpe | 1 : 2 | Kelch auf Stiel (Überhang), Profil `[[0,.42],[.12,.47],[.28,.5],[.4,.42],[.48,.2],[.52,.07],[.84,.07],[.9,.12],[.95,.42],[1,.45]]`, Rand .84 B | ×5 |
| Fass stehend | 1 : 1,3 | gewölbt `[[0,.42],[.25,.48],[.5,.5],[.75,.48],[1,.42]]`, Reifen bei 16 % / 86 %, Deckel .84 B | ×3, ×2; kleines Fass auf großem = ×10 |
| Flasche | 1 : 3,3 | Kronkorken + Wulst, langer Hals-Ansatz, gerader Bauch; Kronkorken (.5 B) = ×10-Fläche „wie ein Gipfelplateau“ | ×10 |
| Sixpack | Höhe .38 B | drei Flaschen von der Seite, niedriger Träger mit Griff | – (unter Tischen) |
| Bierkiste | 1,5 : 1 | mit 4 Hälsen nur als Kulisse unter Tischen; geschlossen = Sockel | – |

*   **Schaumkrone** = Wolke aus 3 Kreisen, ragt über den Rand, mit Tropfen als Zeichnung. **Schaum = keine Fläche.** Ohne Schaum = flacher Rand = Fläche.
*   **Dose gestrichen** (zu formlos).
*   Zuordnung: ×10 Flasche oder Fass auf Fass · ×5 Weizen, Tulpe oder Boden · ×3 Krug oder Fass · ×2 Fass, Krug oder Boden.
*   Regeln: höchstens **eine** Fläche am Boden, nie am Bildrand, nie zwei Boden-Flächen nebeneinander. Abstand zwischen Gegenständen ≥ 6 px. Boden y 300.
*   **Biertische** (1–2, Höhe Boden −48 bzw. −36) über 2–3 Gegenständen (keine Boden-Fläche darunter), dürfen über den Rand ragen. Unter dem Tisch: Sixpack, 1–2 Kisten oder leer (keine Fläche unter dem Tisch, sonst „schwebt“ man).
*   Einzelne Gegenstände stehen manchmal (30 %) auf 1–2 geschlossenen Kisten. **Alles, was auf Kiste oder Tisch steht, ist unten zu** (Krug mit geschlossener Bodenplatte – sonst rinnt das Bier aus, „absolute Verschwendung“).
*   Beschriftung im Bierland **nur „×n“** (×10 über der Fläche), andere Welten behalten Namen + Faktor.

### B6. Namen rutschen nach unten statt Gelände zu verbreitern
Kreuzt eine Flanke die Schrift, rutscht der Name tiefer: Schriftbreite messen, über diese Breite die Oberkante des Geländes unter der Fläche suchen, Name 3 px darunter (max. bis unten −14). Rutscht er mehr als 20 px, steht er **über** der Fläche.

### B7. Ring (Scroll-Welt) – später, als Demo-Link `?ring=1`
Armin hat den normalen Link an zwei Leute weitergegeben → normaler Link bleibt unverändert, Ring nur mit `?ring=1`. Gefällt er, wird er Normalfall.
*   Welt 3 Bildschirme breit, endlos im Kreis (Ende = Anfang, gleiche Höhe), 6–9 Landeflächen, Kamera fährt mit. Biertische dürfen dann über den Bildrand gehen.
*   Hinweis-Schild im Gelände, pro Baustelle zufällig: „SEHENSWÜRDIGER ABGRUND ►“, „PANORAMABLICK GEBÜHRENPFLICHTIG ►“, „WUNDERSCHÖNE BAUSTELLEN ►“.
*   **Bonus nur im Ring** (Platzierung „intelligent“): **Tankkanister +100** am Fallschirm (schlägt am Boden auf und ist weg), **Babelfisch = Extraleben** (selten, schwimmt davon; Sprüche: „Ein Babelfisch. Übersetzt alles. Nur kein Talent.“, „Extraleben. Als ob eines nicht reicht.“). Einsammeln = durchfliegen.

---

## C. Offen / später
*   Namen der Flächen später anpassen (z. B. DÜNE → MESA, Bierland-Namen).
*   Zugang zum Spiel-Link evtl. nur mit gültigem Gemini-/Sheet-Schlüssel (später).
*   Tank je Stufe kürzen, falls zu leicht.
*   Am Themenende: Stand in `CLAUDE.md` (§3 Dateien, §6 Status, §7) eintragen.
*   Vorschau-Zweig `magrathea-vorschau` auf GitHub kann gelöscht werden (Löschen von hier aus nicht erlaubt).
