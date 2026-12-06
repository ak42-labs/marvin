# Magrathea – Spiel 3 der Marvin Arcade (Lande-Spiel)

Status: umgesetzt bis 06.12.2026 (Teil A). Teil B = entschieden, noch nicht gebaut. Teil C = offen.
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
| BAUSTELLE | KIES | BETON | KRAN | POOL |
| ALPEN | TAL | ALM | BERG | KITZ |

**Bildschirm:**
*   Oben: Punkte, HI (der gewählten Stufe), TANK-Balken + Zahl (zählt runter, blinkt unter 20 %), Leben.
*   Tempo ↓/↔ neben der Kapsel, Farbe fließend Amber → Orange → Terrakotta (ab 70 % der Sanft-Grenze wärmer, Orange = harter Bereich, Terrakotta = Absturz). Kein Blinken.
*   Meldungen mittig im Himmel, Reihenfolge: Überschrift (GELANDET / HART GELANDET / GAME OVER) → Marvins Spruch → Aufforderung (TIPPEN / NOCHMAL?). Spruch-Zeilen: 2 Sätze = je eine Zeile; 3 kurze Sätze = eine Zeile, sonst max. 2 Zeilen; `\n` = gewollter Umbruch; geschütztes Leerzeichen ` ` hält zusammen.
*   Gelände: hauchdünne Linie, Füllung läuft nach unten aus, Landebalken liegen auf der Linie. Gipfel nie höher als y 160 (Meldungen bleiben frei).
*   Titel / Game Over: Gelände stark gedimmt (`MENU_DIM` .035), Einstellungen an gleicher Stelle in zwei ruhigen Zeilen, eng und mittig: `► ARCADE   PROFI` / Erklärung („Finger ziehen: ◄ ► lenken · ▲ Gas“ bzw. „Handy neigen: …“) / `LEICHT ► NORMAL SCHWER`. Gewählt = Amber + Pixelpfeil, Rest gedämpftes Amber. Tipp dort startet nicht.

**Marvins Sprüche** (Liste im Code: `CRASH`, `LANDED`, `HARD`, `LOW_FUEL`, `EMPTY`, `LAST`). Regeln, mit Armin erarbeitet: trocken-zynisch, **du** statt Sie, kein englisches „… Nicht.“-Muster, nicht wiederholen, was die Überschrift schon sagt (kein „Gelandet.“ unter GELANDET – Ausnahmen mit Bezug: „Wir sind unten! Tiefpunkt neu definiert.“, „Sicher unten. Wie langweilig.“). Nie zweimal derselbe Spruch hintereinander. Einblendungen im Flug 5 s.

---

## B. Entschieden, noch nicht gebaut

### B1. Geländeform je Welt (Mock-up gezeigt, Armin gefällt die Richtung)
![Mock-up der sechs Welten](img/magrathea-formen.png)

*   **zackig**: ALPEN (Rauheit ×1,35), NORWEGEN (+ schmale tiefe Fjord-Einschnitte, ~20 % je Punkt: zwei Punkte 50–90 px tiefer, 3–5 px breit).
*   **weich**: WÜSTE, KÜSTE – Stützpunkte alle 10–20 px, dazwischen Kosinus-Kurve (alle 2 px), Landeflächen bleiben flach. KÜSTE: gestrichelte Wasserlinie in den Tälern (im Mock-up bei y 292 – **höher legen**, damit sie zuverlässig sichtbar ist).
*   **eckig**: BAUSTELLE, BIERLAND – waagrechte Stufen 6–16 px, dazwischen senkrechte Sprünge (x + 0,3), Rauheit ×0,8.
*   Offen: KÜSTE evtl. als Steilküste eckig, dann BIERLAND weich (Aufteilung 2-2-2 bleibt).
*   Mock-up-Code (in `terrain()` statt der bisherigen `jag`-Schleife):

```js
const style = { ALPEN: 'zack', NORWEGEN: 'zack', 'WÜSTE': 'weich', 'KÜSTE': 'weich', BAUSTELLE: 'eck', BIERLAND: 'eck' }[s.world.name];
const R = rough * (s.world.name === 'ALPEN' ? 1.35 : style === 'eck' ? .8 : 1);
let pts = []; let x = 0, y = 235 + Math.random() * 40;
const next = () => clamp(y + (Math.random() - .5) * R, PEAK, LOW);
const jag = to => { while (x < to) {
    if (style === 'eck') { const run = 6 + Math.random() * 10; pts.push({ x, y }, { x: Math.min(x + run, to), y }); x = Math.min(x + run, to) + .3; y = next(); continue; }
    pts.push({ x, y });
    if (s.world.name === 'NORWEGEN' && Math.random() < .2 && x + 8 < to) { const d = Math.min(LOW, y + 50 + Math.random() * 40); pts.push({ x: x + 3, y: d }, { x: x + 5, y: d }); x += 8; continue; }
    x += style === 'weich' ? 10 + Math.random() * 10 : 5 + Math.random() * 7; y = next(); } };
// Landeflächen-Punkte mit pad: 1 markieren; danach bei 'weich' zwischen Nicht-Flächen-Punkten Kosinus-Kurve einfügen.
```

### B2. Namen rutschen nach unten statt Gelände zu verbreitern
Spektakuläre knappe Flächen neben Spitzen sollen bleiben. Kreuzt eine Flanke die Schrift, rutscht der Name tiefer (unten gehen Spitzen auseinander): Schriftbreite messen, über diese Breite die tiefste Geländelinie suchen, Name 3 px darunter (max. bis unten −14). Im Mock-up gezeigt (POOL, SAUNA).

### B3. Ring (Scroll-Welt) als Demo-Link `games/magrathea.html?ring=1`
Armin hat den normalen Link an zwei Leute weitergegeben → normaler Link bleibt unverändert, Ring nur mit `?ring=1`. Gefällt er, wird er Normalfall.
*   Welt 3 Bildschirme breit, endlos im Kreis (Ende des Geländes = Anfang, gleiche Höhe), 6–9 Landeflächen, Kamera fährt mit (Kapsel nie am Rand).
*   Hinweis, dass es weitergeht: Straßenschild im Gelände (fest, nicht dauernd eingeblendet), pro Baustelle zufällig: „SEHENSWÜRDIGER ABGRUND ►“, „PANORAMABLICK GEBÜHRENPFLICHTIG ►“ (zweizeilig), „WUNDERSCHÖNE BAUSTELLEN ►“.
*   **Bonus-Objekte nur im Ring** (Platzierung „intelligent“, nicht zufällig herumstehend – Details beim Bau besprechen):
    *   **Tankkanister +100** an kleinem Fallschirm, schwebt herab, schlägt am Boden auf und ist weg (Versorgungslieferung).
    *   **Babelfisch = Extraleben**, selten (höchstens 1 je Baustelle), schwimmt quer durchs All davon. Wer ihn jagt, riskiert genau das Leben, das er gewinnt. Sprüche: „Ein Babelfisch. Übersetzt alles. Nur kein Talent.“, „Extraleben. Als ob eines nicht reicht.“
    *   Einsammeln = durchfliegen, Piepser + Spruch.

---

## C. Offen / später
*   **Armins neue Idee zum Level-Design** (nach Kontext-Komprimierung, 06.12.2026) – noch nicht besprochen.
*   KÜSTE weich oder eckig (siehe B1).
*   Zugang zum Spiel-Link evtl. nur mit gültigem Gemini-/Sheet-Schlüssel (später).
*   Tank je Stufe kürzen, falls zu leicht.
*   Am Themenende: Stand in `CLAUDE.md` (§3 Dateien, §6 Status, §7) eintragen.
*   Vorschau-Zweig `magrathea-vorschau` auf GitHub kann gelöscht werden (Löschen von hier aus nicht erlaubt).
