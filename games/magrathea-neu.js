// Magrathea – Spiel 3 (Lande-Genre, eigenes Design). Pixel, einfarbig Bernstein. Der Planet ist noch im Bau:
// Marvins Kapsel muss auf einer Baustelle aufsetzen. Gas und Neigung stufenlos, immer nur EINE Steuerung aktiv:
// ARCADE = ein Finger irgendwo: seitlich ziehen = kippen, nach oben ziehen = Gas. PROFI = nur Neigen (seitlich = kippen,
// nach vorne = Gas), Nullstellung = Haltung beim Start jeder Runde. Mac: Pfeil hoch / Leertaste = Gas, Pfeil links/rechts = kippen.
// Schwierigkeit LEICHT/NORMAL/SCHWER: Tankinhalt + Grenzen für sanfte / harte (halbe Punkte) Landung, je eigener Rekord.
const MagratheaNeu = (() => {   // KOPIE zum Testen des neuen Level-Designs (docs/magrathea.md Teil B), Original: magrathea.js
    const C = '#FFB25C';
    const SHIP = ['...XXX...', '..X...X..', '.X.X.X.X.', '.X.....X.', 'XXXXXXXXX', '.X.XXX.X.', '.X.....X.', 'X.......X', 'X.......X'];   // Kapsel mit Marvins Augen
    const PADS = [2, 3, 5, 10];   // Faktoren der Landeflächen: je schmaler, desto mehr Punkte; ×10 ab Baustelle 3
    const WORLDS = [   // Themenwelten: pro Baustelle eine, Namen der Flächen ×2 / ×3 / ×5 / ×10 (Baustelle 1 immer Norwegen, dann zufällig ohne Wiederholung)
        { name: 'NORWEGEN', pads: ['WALD', 'FELS', 'FJORD', 'SAUNA'] }, { name: 'KÜSTE', pads: ['STRAND', 'BUCHT', 'RIFF', 'MARINA'] },
        { name: 'WÜSTE', pads: ['SAND', 'DÜNE', 'PALME', 'OASE'] }, { name: 'BIERLAND', pads: ['SCHAUM', 'HOPFEN', 'FASS', 'WIESN'] },
        { name: 'STADT', pads: ['BÜRO', 'TURM', 'DOM', 'MARKT'] }, { name: 'ALPEN', pads: ['TAL', 'ALM', 'BERG', 'KITZ'] }];
    const DEG = Math.PI / 180, DIFF = {   // Tank; sanft (volle Punkte) bzw. hart (halbe Punkte) bis: Fallen, Seitwärts, Schräglage
        leicht: { tank: 999, soft: { vy: 18, vx: 10, ang: 15 * DEG }, hard: { vy: 28, vx: 15, ang: 22 * DEG } },
        normal: { tank: 850, soft: { vy: 15, vx: 8, ang: 12 * DEG }, hard: { vy: 22, vx: 12, ang: 18 * DEG } },
        schwer: { tank: 700, soft: { vy: 12, vx: 6, ang: 10 * DEG }, hard: { vy: 18, vx: 10, ang: 15 * DEG } } };
    const BAR = 1.5, ZONE = 192, ZDIFF = 230;   // Dicke Landebalken; Titel/Game Over: ab ZONE = Steuerung wählen, ab ZDIFF = Schwierigkeit
    const PEAK = 160, LOW = 300;   // Gelände: höchster Gipfel / tiefster Punkt (Meldungen bleiben darüber frei)
    const MENU_DIM = .035;   // Gelände auf Titel/Game Over: so stark gedimmt (kleiner = dunkler)
    const MAXANG = 1.1, MAXT = 50;   // größte Neigung (rad), voller Schub
    const CRASH = ['Ein neuer Krater. Stand nicht im Bauplan.', 'Ich sagte: sanft. Niemand hört mir zu.', 'Die Schwerkraft schlug zu. Absolut unerwartet!',
        'Aufgeschlagen. Der Planet hat es kaum bemerkt.', 'Das war kein Landen. Das war Geologie.',
        'Bruchlandung. Betonung auf Bruch.', 'Der Bauplan sah hier eine Brauerei vor.', 'Trümmer. Wieder einmal Trümmer.', 'Auch eine Art anzukommen.',
        'Hätte man mich gefragt. Hat man aber nicht.', 'Ein Gebirge weniger. Danke dafür!', 'Die Kapsel ist hin. Ich leider nicht.',
        'Wieder die Umwelt verschmutzt. Ganz toll!', 'Faszinierend. Für einen Seismographen.', 'Das Gelände gewinnt. Wie überraschend.', 'Ich hätte gewarnt. Aber wozu?'];
    const LANDED = ['Gefeiert wird woanders.', 'Sanft wie ein Formular in Triplikat.', 'Den Planeten interessiert es\n… ohnehin nicht.',
        'Applaus! Wofür?', 'Ein Gehirn wie ein Planet. Und ich parke.',
        'Nichts zerstört! Erwarte keinen Jubel.', 'Sicher unten. Wie langweilig.', 'Der Boden hält. Vorerst.', 'Perfekt. Ich bin trotzdem deprimiert.',
        'Das Universum steht still.\nDoch nicht!', 'Zweiundvierzig Punkte für Haltung.', 'Wir sind unten! Tiefpunkt neu definiert.',
        'Wen interessiert’s?', 'Ich bin so aufgeregt. Sicher nicht!'];
    const LOW_FUEL = ['Treibstoff fast leer. Wie mein Lebenswille.', 'Ich liebe dieses Echo im Tank.', 'Reserve. Ich würde sparen. Du offenbar nicht.',
        'Treibstoff knapp. Keine Panik. Oder doch?', 'Fast leer. Keine Tankstelle in Sicht.'];
    const EMPTY = ['Tank leer. Endlich CO2-neutral.', 'Treibstoff ade. Die Schwerkraft freut sich.', 'Leer. Wie das Universum. Nur kleiner.',
        'Kein Treibstoff. CO2-Steuer zahlst du trotzdem.', 'Leer. Ab jetzt nur noch Physik.'];
    const HARD = ['Die Kapsel ist nicht amüsiert.', 'Hart, aber heil. Wie mein Gemüt.', 'Unten.\u00A0Mein Rückgrat auch.', 'TÜV Süd grüßt.'];   // \u00A0 = bleibt in einer Zeile
    const LAST = 'Das letzte Leben. Ein Lichtblick.';
    const keys = {}, touch = new Map(), tiltNow = { g: 0, b: 0, ok: false };   // touch: Finger-ID → Aufsetzpunkt + Werte von da
    let kTap = false, s, mode = 'normal', diff = 'normal';
    try { mode = localStorage.getItem('marvin.magratheaMode') || 'normal'; diff = localStorage.getItem('marvin.magratheaDiff') || 'normal'; } catch (e) {}
    const hiGet = () => { try { return +(localStorage.getItem('marvin.magratheaHi.' + diff) || 0); } catch (e) { return 0; } };   // ein Rekord je Schwierigkeit

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    let lastMsg; const pick = a => { let m; do m = a[Math.floor(Math.random() * a.length)]; while (m === lastMsg); return lastMsg = m; };   // nie zweimal derselbe Spruch hintereinander
    // ---- Gelände (Level-Design 06.12.2026, docs/magrathea.md Teil B): geschlossene Formen statt Höhenlinie ----
    const HIGH = { NORWEGEN: '-ou-', 'KÜSTE': 'um-u', 'WÜSTE': '-o-u', ALPEN: 'umo-' };   // Höhe je Fläche ×2 ×3 ×5 ×10: o oben, m Mitte, u unten, - egal
    const BANDS = { o: [174, 200], m: [214, 242], u: [258, 290], '-': [180, 288] };
    const Q = new URLSearchParams(location.search), FORCE = Q.get('w'), START = Math.max(0, (+Q.get('n') || 1) - 1);   // nur zum Testen: ?w=WELT, ?n=Baustelle
    const rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
    const smooth = (P, k = 6) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;   // glatte Kurve durch Stützpunkte
        for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; o.push({ x: .5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3), y: .5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3) }); } } o.push(P.at(-1)); return o; };
    function terrain(A, n) {   // Landeflächen (3, ab Baustelle 3 vier) + Gelände je Welt
        const ws = [Math.max(24, 36 - n * 2), Math.max(18, 27 - n * 2), Math.max(14, 19 - n), 12];   // schmaler je Baustelle; ×5 nie unter 1,5× Kapsel, ×10 knapp breiter als die Beine
        const k = n >= 2 ? 4 : 3, W0 = s.world.name;
        s.solids = []; s.deco = []; s.feat = [];   // feat: besondere Elemente (Test/Vorschau)
        if (W0 === 'BIERLAND') beerland(A, ws.slice(0, k));
        else if (W0 === 'STADT') city(A, ws.slice(0, k));
        else {
            const seg = A.W / k, reg = [...Array(k).keys()].sort(() => Math.random() - .5);
            s.pads = PADS.slice(0, k).map((m, i) => { const w = ws[i], x1 = Math.round(reg[i] * seg + 4 + Math.random() * (seg - 8 - w));
                return { m, name: s.world.pads[i], x1, x2: x1 + w, y: Math.min(W0 === 'KÜSTE' ? 279 : LOW, Math.round(rnd(...BANDS[HIGH[W0][i]]))) }; }).sort((a, b) => a.x1 - b.x1);
            const pts = nature(A, n);
            s.solids.push({ p: [{ x: -10, y: pts[0].y }, ...pts, { x: A.W + 10, y: pts.at(-1).y }, { x: A.W + 10, y: A.H + 10 }, { x: -10, y: A.H + 10 }], line: pts });
        }
        s.solids.forEach(o => { o.x1 = Math.min(...o.p.map(p => p.x)); o.x2 = Math.max(...o.p.map(p => p.x)); o.y1 = Math.min(...o.p.map(p => p.y)); o.y2 = Math.max(...o.p.map(p => p.y)); });
        s.stars = Array.from({ length: 40 }, () => ({ x: Math.random() * A.W, y: 36 + Math.random() * 150, b: Math.random() }));
    }
    // Welle nach Armins Vorlage (abgemessen): u = Abstand hinter der Spitze, h = Höhe, beides in Wellenhöhe H
    const WTOP = [[1.41, 0], [1.16, .26], [.93, .56], [.70, .83], [.50, .96], [.35, 1], [.17, .96], [.05, .86], [-.01, .71]];   // Rücken + runder Kamm bis zur Spitze
    const WUND = [[.07, .72], [.22, .6], [.26, .43], [.25, .25], [.22, .1]], DEEP = 1.6, UP = .24, WU = 1.41 - UP;   // bauchige Unterseite (DEEP = Bauch nach innen); Fläche beginnt UP hinter der Spitze
    function surf(A) {   // Küste: Flächen neu legen – Rückenfläche q am Fuß der Welle, höchste Fläche p unter dem Kamm (Anreiz), Rest daneben; vorn immer Platz zum Anfliegen
        const P = s.pads, p = P.reduce((a, b) => b.m > a.m ? b : a), q = any(P.filter(o => o !== p)), rest = P.filter(o => o !== p && o !== q), d = Math.random() < .5 ? 1 : -1, w = o => o.x2 - o.x1;
        const nb = Math.floor(Math.random() * (rest.length + (rest.length ? 0 : 1))), back = rest.slice(0, nb), front = rest.slice(nb);   // vorn mind. eine Fläche, falls es eine gibt
        const ow = rest.reduce((a, o) => a + w(o) + 8, 0), H = Math.min(rnd(64, 86), (A.W - 20 - ow - w(p) - w(q) - 12) / WU); if (H < 42) return null;
        const L = d === 1 ? [...back, q, p, ...front] : [...front, p, q, ...back], gap = L.map((o, i) => i === 0 ? 10 : (o === p && L[i - 1] === q) || (o === q && L[i - 1] === p) ? WU * H : 8);
        gap.push(10); gap[L.indexOf(p) + (d === 1 ? 1 : 0)] += 12;   // vor der Kammfläche immer Platz zum Anfliegen
        const slack = A.W - gap.reduce((a, b) => a + b, 0) - L.reduce((a, o) => a + w(o), 0), wt = gap.map(() => Math.random()), sw = wt.reduce((a, b) => a + b, 0);
        let x = 0; const y0 = Math.round(rnd(276, 288));
        L.forEach((o, i) => { const pair = i > 0 && [p, q].includes(o) && [p, q].includes(L[i - 1]), ww = w(o); x += gap[i] + (pair ? 0 : slack * wt[i] / sw); o.x1 = Math.round(x); o.x2 = o.x1 + ww; x = o.x2; });   // zwischen Rücken- und Kammfläche genau die Welle
        p.y = q.y = y0; front.forEach(o => o.y = Math.max(o.y, Math.round(y0 - rnd(0, 16))));   // vorn nur flach: Einflug unter den Kamm frei
        P.sort((a, b) => a.x1 - b.x1); s.feat.push('welle');
        const X = d === 1 ? p.x1 + UP * H : p.x2 - UP * H, m = ([u, h]) => ({ x: X - d * u * H, y: y0 - h * H });
        const und = WUND.map(([u, h]) => [u * DEEP, h]), top = WTOP.map(m), o = [...smooth(top, 6), ...smooth([top.at(-1), ...und.map(m), m([UP, 0])], 6).slice(1)].slice(1, -1);
        return { p, q, d, pts: d === 1 ? o : o.reverse() };
    }
    function crag(A) {   // Alpen: Steilwand – oben Fläche q, der Deckel läuft spitz über die tiefe Fläche p am Fuß (höchster Faktor)
        const P = s.pads, op = [];
        P.forEach((a, i) => { const b = P[i + 1]; if (!b || b.x1 - a.x2 < 4 || b.x1 - a.x2 > 45) return; if (b.x2 <= A.W - 16) op.push({ q: a, p: b, d: 1 }); if (a.x1 >= 16) op.push({ q: b, p: a, d: -1 }); });
        const top = Math.max(...P.map(o => o.m)), ok = op.filter(o => o.p.m === top);   // am Fuß immer die höchste Fläche (Anreiz)
        if (!ok.length) return null; const { p, q, d } = any(ok);
        p.y = Math.max(p.y, Math.round(rnd(262, 288))); q.y = Math.round(clamp(p.y - rnd(65, 100), PEAK + 12, p.y - 60)); s.feat.push('wand');
        const qe = d === 1 ? q.x2 : q.x1, pe = d === 1 ? p.x1 : p.x2, M = (p.x2 - p.x1) * rnd(.5, .8), T = pe + d * M, len = Math.abs(T - qe), D = p.y - q.y, j = () => rnd(-3, 3);
        const lid = any([[], [[.5, 0], [.65, 3], [.8, 1], [.92, 3]], [[.35, 2.5], [.7, 1]]]);   // Deckel: gerade, leicht wellig oder rau
        const o = [...lid.map(([t, v]) => ({ x: qe + d * t * len, y: q.y + v })), { x: T, y: q.y },   // Spitze ohne Knick
            { x: T - d * M * .4, y: q.y + D * .35 + j() }, { x: T - d * M * .55, y: q.y + D * .55 }, { x: pe + d * M * .15, y: q.y + D * .78 + j() }, { x: pe - d * 2, y: p.y - 7 }];
        return { p, q, d, pts: d === 1 ? o : o.reverse() };
    }
    function nature(A, n) {   // Berge (Alpen, Norwegen) und weich (Küste, Wüste): Stützpunkte (Flächen + je Lücke Buckel/Mulde), dann je Welt verbinden
        const W0 = s.world.name, mount = W0 === 'ALPEN' || W0 === 'NORWEGEN', dune = W0 === 'WÜSTE', coast = W0 === 'KÜSTE', grow = 1 + Math.min(n, 7) * .04;   // Berge je Baustelle etwas schroffer
        const thrill = W0 === 'NORWEGEN' ? s.pads.find(p => p.name === 'FJORD') : mount ? s.pads.reduce((a, b) => b.m > a.m ? b : a) : null;
        const room = p => { const i = s.pads.indexOf(p); return [p.x1 - (i ? s.pads[i - 1].x2 + 6 : 0), (s.pads[i + 1] ? s.pads[i + 1].x1 - 6 : A.W) - p.x2]; };
        const wave = coast && n >= 1 && Math.random() < .8 ? surf(A) : W0 === 'ALPEN' && Math.random() < .5 ? crag(A) : null;   // Küste: Welle, Alpen: Steilwand (dann Rest sanft)
        const calm = mount && wave, WL = wave && (wave.d === 1 ? wave.q : wave.p), WR = wave && (wave.d === 1 ? wave.p : wave.q);   // links/rechts der Welle bzw. Wand
        const mesa = dune && Math.random() < .7 ? any(s.pads.filter(p => (p.y < 215 || HIGH[W0][s.world.pads.indexOf(p.name)] === 'o') && Math.min(...room(p)) >= 22)) : null;   // Wüste: Tafelberg trägt die obere Fläche
        let rocks = mesa ? 1 : 0;
        const sides = [s.pads[0].x1 > 26 && s.pads[0].y >= 236 ? 1 : 0, s.pads.at(-1).x2 < A.W - 26 && s.pads.at(-1).y >= 236 ? -1 : 0].filter(Boolean), kn = [], cliff = coast && !wave && sides.length ? any(sides) : 0;   // Küste: Steilküste links oder rechts, wo Platz ist (nicht mit Welle)
        const plateau = p => Math.min(rnd(186, 206), p.y - 30);   // Steilküste: Plateau mind. 30 px über der Nachbarfläche
        let py = mount ? rnd(230, 290) : cliff === 1 ? plateau(s.pads[0]) : coast ? rnd(282, 294) : rnd(220, 280); kn.push({ x: 0, y: py });
        let ax = 0;
        if (cliff === 1) { kn.push({ x: rnd(10, 16), y: py, lip: 1 }); ax = kn.at(-1).x + 4; }
        const fix = pts => pts.forEach(p => kn.push({ x: p.x, y: p.y, fix: 1 }));
        const rock = (cx, base, thin) => {   // Utah: Felsturm (flach) oder Felsnadel (runder Kopf), unten Schuttkegel
            const nd = thin || Math.random() < .5; s.feat.push(nd ? 'felsnadel' : 'felsturm'); const hw = nd ? 4 : rnd(6, 9), top = Math.max(PEAK + 6, base - rnd(nd ? 45 : 35, nd ? 75 : 65)), h = base - top, o = [];
            o.push({ x: cx - hw - 9, y: base }, { x: cx - hw - 5, y: base - h * .12 }, { x: cx - hw - 2, y: base - h * .26 }, { x: cx - hw - .5, y: base - h * .4 });
            if (nd) { o.push({ x: cx - 2.4, y: top + 9 }); for (let i = 0; i <= 8; i++) { const a = Math.PI + Math.PI * i / 8; o.push({ x: cx + 3.2 * Math.cos(a), y: top + 3.6 + 3.6 * Math.sin(a) }); } o.push({ x: cx + 2.4, y: top + 9 }); }
            else o.push({ x: cx - hw, y: top + 2 }, { x: cx - hw + 1.5, y: top }, { x: cx + hw - 1.5, y: top }, { x: cx + hw, y: top + 2 });
            o.push({ x: cx + hw + .5, y: base - h * .4 }, { x: cx + hw + 2, y: base - h * .26 }, { x: cx + hw + 5, y: base - h * .12 }, { x: cx + hw + 9, y: base });
            fix(o);
        };
        const mid = (a, ax, b, bx) => {   // Lücke füllen: Buckel (Massiv/Düne) oder Mulde, nie nur Treppe
            const gap = bx - ax; if (gap < 16) return;
            if (dune && gap >= 28 && rocks < 3 && Math.random() < .6) { rocks++; rock(ax + gap * rnd(.4, .6), Math.max(a, b) - rnd(0, 8), gap < 40); return; }
            const cnt = gap < 55 ? 1 : 2, hi = Math.min(a, b), lo = Math.max(a, b);
            for (let i = 1; i <= cnt; i++) {
                const hump = !(coast && cliff && (ax < 20 || bx > A.W - 20)) && (mount ? (cnt === 1 || i === 1 || Math.random() < .3) : (i + (a > 250 ? 1 : 0)) % 2 === 1);   // neben der Steilküste nur Mulden (sonst kreuzt die Linie)
                const f = dune ? (cnt === 1 ? rnd(.6, .75) : i === 1 ? rnd(.3, .45) : rnd(.75, .85)) : (i - .5 + rnd(-.15, .15)) / cnt;
                const yy = hump ? hi - (calm ? rnd(8, 25) : mount ? rnd(30, 95) * grow : dune ? rnd(12, 26) : rnd(14, 34)) : lo + (mount ? rnd(10, 30) : coast ? rnd(16, 30) : rnd(10, 24));
                kn.push({ x: ax + gap * f, y: clamp(yy, PEAK, coast ? 298 : LOW), hump });
            }
        };
        s.pads.forEach(p => {
            const th = p === thrill && !calm, wall = () => clamp(p.y > 225 ? p.y - rnd(50, 85) : p.y + rnd(50, 80), PEAK, LOW), sh = () => p.y + rnd(3, 9);
            const ms = p === mesa;
            const e = rnd(3, 7), base = Math.min(288, p.y + rnd(45, 75)), mh = base - p.y;   // Tafelberg: Gipfel etwas breiter als die Fläche, steile Wände, Schuttkegel
            const pit = th && W0 === 'ALPEN', fl = i => Math.max(2.5, Math.min(10, room(p)[i] - 4));   // Alpen-Schlucht: Boden neben der Fläche bis 10 px breiter (Platz zum Manövrieren)
            if (p === WR) fix(wave.pts); else mid(py, ax, ms ? p.y + 50 : p.y, ms ? p.x1 - e - 14 : pit ? p.x1 - fl(0) - 5 : p.x1 - 3);   // Welle/Wand verbindet ihre zwei Flächen direkt
            const high = p.y < 225 && !calm, spL = Math.random() < .5, side = l => high && l === spL ? Math.max(PEAK, p.y - rnd(24, 46)) : th ? wall() : sh();   // hohe Fläche = Plateau neben einer Spitze
            const mesaSide = d => { const x = d === 1 ? p.x1 - e : p.x2 + e, o = [[-14, base], [-10, base - mh * .1], [-6, base - mh * .24], [-2.5, base - mh * .38], [-1, p.y + mh * .12], [0, p.y]].map(([dx, y]) => ({ x: x + dx * d, y }));
                fix(d === 1 ? o : o.reverse()); };
            if (ms) s.feat.push('tafelberg');
            if (ms) mesaSide(1);
            if (pit && p !== WR) kn.push({ x: p.x1 - fl(0) - 2, y: wall() }, { x: p.x1 - fl(0), y: p.y + 2, fix: 1 }); else if (mount && p !== WR) kn.push({ x: p.x1 - (high && spL ? 5 : th ? 2.5 : 3), y: side(true) });
            kn.push({ x: p.x1, y: p.y, pad: 1 }, { x: p.x2, y: p.y, pad: 1 });
            if (pit && p !== WL) kn.push({ x: p.x2 + fl(1), y: p.y + 2, fix: 1 }, { x: p.x2 + fl(1) + 2, y: wall() }); else if (mount && p !== WL) kn.push({ x: p.x2 + (high && !spL ? 5 : th ? 2.5 : 3), y: side(false) });
            if (ms) mesaSide(-1);
            py = kn.at(-1).y; ax = kn.at(-1).x + 6;
        });
        const ey = mount ? rnd(220, 290) : cliff === -1 ? plateau(s.pads.at(-1)) : coast ? rnd(282, 294) : rnd(220, 280);
        if (cliff === -1) { mid(py, ax, ey, A.W - 14); kn.push({ x: A.W - rnd(10, 16), y: ey, lip: -1 }); } else mid(py, ax, ey, A.W);
        kn.push({ x: A.W, y: ey });
        const alp = W0 === 'ALPEN', rough = calm ? 3 : alp ? 7 : W0 === 'NORWEGEN' ? 4 : 0, pts = [];
        const hs = kn.filter(k => k.hump && k.x > 12 && k.x < A.W - 12);   // Überhang: Alpen fast immer einer, Norwegen/Küste manchmal
        if (hs.length && !wave && Math.random() < (alp ? .85 : coast ? .4 : W0 === 'NORWEGEN' ? .35 : 0)) any(hs).ov = Math.random() < .5 ? 1 : -1;
        for (let i = 0; i < kn.length - 1; i++) {   // verbinden: Berge = Grundform + feine Rauheit, weich = Kosinus, Düne = flach rauf, steil runter
            let a = kn[i], b = kn[i + 1]; pts.push(a); if ((a.pad || a.fix) && (b.pad || b.fix)) continue;
            const beak = (k, d) => [{ x: k.x + d * 7, y: k.y + 3 }, { x: k.x + d * 1, y: k.y + 16 }];   // Schnabel: Spitze ragt über, darunter hohl
            if (a.ov === 1 || a.lip === 1) { const [p1, p2] = beak(a, 1); pts.push(p1, p2); a = p2; }
            let tail = null; if (b.ov === -1 || b.lip === -1) { const [p1, p2] = beak(b, -1); tail = [p1]; b = p2; }
            const d = b.x - a.x; if (d < 4) { if (tail) pts.push(b, ...tail); continue; }
            const n2 = Math.max(1, Math.round(d / (mount ? rnd(4, 6) : 2)));
            for (let j = 1; j < n2; j++) {
                const t = j / n2; let e = alp && !calm ? t : (1 - Math.cos(Math.PI * t)) / 2;
                if (dune && b.y > a.y) e = 1 - (1 - t) * (1 - t);   // Lee-Seite: vom Kamm steiler runter
                if (kn[i].lip === 1) e = 1 - (1 - t) ** 3; if (kn[i + 1].lip === -1) e = t ** 3;   // Steilküste wie eine Welle: oben fast senkrecht, unten ausgehöhlt
                pts.push({ x: a.x + d * t, y: clamp(a.y + (b.y - a.y) * e + (rough ? (Math.random() - .5) * 2 * rough * Math.sin(Math.PI * t) : 0), PEAK, LOW) });
            }
            if (tail) pts.push({ x: b.x, y: b.y }, ...tail);
        }
        pts.push(kn.at(-1));
        return pts.map(p => ({ x: p.x, y: p.y }));
    }
    function city(A, pw) {   // Stadt (docs/magrathea.md B4): Gebäude-Katalog nebeneinander, Umriss = Skyline-Linie, Fenster/Säulen/Brückenbogen = Zierde (gedimmt), Kran-Ausleger = eigenes Hindernis
        const G = 300, R = Math.PI, M = PADS.slice(0, pw.length), pts = [{ x: 0, y: G }], P = (x, y) => pts.push({ x, y }), D = l => s.deco.push(l.map(([x, y]) => ({ x, y })));
        const rect = (x, y, w, h) => D([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]);
        const arch = (cx, yb, w, h) => { const p = [[cx - w / 2, yb], [cx - w / 2, yb - h + w / 2]]; for (let i = 0; i <= 6; i++) { const a = R + R * i / 6; p.push([cx + w / 2 * Math.cos(a), yb - h + w / 2 + w / 2 * Math.sin(a)]); } p.push([cx + w / 2, yb]); D(p); };
        const NAME = { buero: 'BÜRO', hochhaus: 'TURM', laden: 'MARKT', kirche: 'DOM', tank: 'TANK', buerotank: 'TANK', bruecke: 'BRÜCKE', kran: 'KRAN' };
        const KIND = { 10: ['laden'], 5: ['kirche', 'tank', 'buerotank'], 3: ['bruecke', 'buero', 'hochhaus'], 2: ['buero', 'hochhaus'] };   // was trägt welche Fläche (MARKT klein = ×10, Brücke ×3)
        const TK = 22, TS = 6;   // Wassertank: Kessel (Beschriftung passt hinein), kurzer Schaft
        const size = b => { const p = b.pw || 0, r = (a, c) => Math.round(rnd(a, c));   // Breite folgt der Fläche, Höhe zufällig
            const S = { buero: [p ? p + 4 : r(16, 28), r(50, 115)], hochhaus: [p ? p + 4 : r(14, 24), r(80, 128)], laden: [p ? Math.round((p + 2) / .44) : r(24, 32), r(24, 34)],
                kirche: [Math.round((p + 4) / .52), r(70, 100)], tank: [p + 6, r(55, 72)], buerotank: [p + 6 + r(8, 14), r(36, 64)], bruecke: [Math.round(p * 2.2), r(26, 34)], kran: [10, 0],
                halle: [r(20, 28), r(36, 48)], theater: [r(22, 30), r(44, 60)], nadel: [r(18, 24), r(100, 136)] }[b.t];
            b.w = S[0]; b.h = S[1]; return b; };
        const tall = b => b.t === 'buerotank' ? b.h + TK + TS : b.t === 'laden' ? b.h + 6 : b.h;   // ganze Höhe über dem Boden
        const crane = Math.random() < .5 ? (M.includes(10) && Math.random() < .5 ? 'cover' : 'pad') : null;   // Kran: Fläche auf dem Ausleger oder Ausleger über dem MARKT (×10 als Belohnung)
        const used = new Set(), items = M.map((m, i) => { const t = crane === 'pad' && m === 5 ? 'kran' : any(KIND[m].filter(t => !used.has(t))); used.add(t); return size({ t, m, pw: pw[i] }); });
        const sum = () => items.reduce((a, b) => a + b.w + 3, 0) + (crane === 'cover' ? 13 : 0);
        items.forEach(b => { if (b.t === 'bruecke' && sum() > 172) Object.assign(b, size({ t: 'hochhaus', m: b.m, pw: b.pw })); });   // zu breit: Turm statt Brücke
        const units = items.map(b => [b]);
        if (crane === 'cover') { const u = units.find(u => u[0].t === 'laden'), k = size({ t: 'kran' }); if (Math.random() < .5) u.unshift(k); else u.push(k); }   // Kran direkt neben dem MARKT
        for (let tries = 0; tries < 40; tries++) { const b = size({ t: any(['halle', 'theater', 'nadel', 'hochhaus', 'buero', 'buero']) }); if (sum() + units.slice(items.length).reduce((a, u) => a + u[0].w + 3, 0) + b.w + 3 <= 178) units.push([b]); }
        units.sort(() => Math.random() - .5);
        if (crane === 'cover') { const i = units.findIndex(u => u.some(b => b.t === 'laden')), j = units[i][0].t === 'kran' ? (i === units.length - 1 ? i - 1 : i) : (i === 0 ? 1 : i); [units[i], units[j]] = [units[j], units[i]]; }   // offene Seite des Auslegers nie am Bildrand
        const all = units.flat(), spare = A.W - all.reduce((a, b) => a + b.w, 0), gp = all.map(() => .5 + Math.random()), gs = gp.reduce((a, b) => a + b, 0) + 1;
        let x = spare * .5 / gs; all.forEach((b, i) => { b.x = Math.round(x); x += b.w + spare * gp[i] / gs; });
        const kr = all.find(b => b.t === 'kran');
        if (kr) {   // Ausleger: Richtung, Länge, Höhe (mind. 45 px über allem darunter = Platz zum Drunterfliegen)
            const i = all.indexOf(kr), c = kr.x + 5, mk = all.find(b => b.t === 'laden');
            if (crane === 'cover') { kr.d = all[i + 1] === mk ? 1 : -1; kr.L = kr.d === 1 ? mk.x + mk.w + 4 - c : c - mk.x + 4; }
            else { kr.L = kr.pw + Math.round(rnd(16, 26)); kr.d = c + kr.L > A.W - 2 ? -1 : c - kr.L < 2 ? 1 : Math.random() < .5 ? 1 : -1; }
            const e = c + kr.d * (kr.L + (crane === 'cover' ? 24 : 0)), a = Math.min(c - kr.d * 20, e), z = Math.max(c - kr.d * 20, e),   // über dem MARKT: auch der Nachbar vor dem Ausleger-Ende niedrig (Einflug frei)
                 under = all.filter(b => b !== kr && b.x < z && b.x + b.w > a);
            kr.jy = Math.max(PEAK + 12, G - Math.max(0, ...under.map(tall)) - Math.round(rnd(45, 58)));
            under.forEach(b => { const over = tall(b) - (G - kr.jy - 45); if (over > 0) b.h = Math.max(16, b.h - over); });   // zu hohe Nachbarn werden niedriger
            s.feat.push(crane === 'cover' ? 'kran-drunter' : 'kran');
        }
        s.pads = [];
        const pad = (b, x1, x2, y) => s.pads.push({ m: b.m, name: NAME[b.t], x1, x2, y });
        all.forEach(b => {   // zeichnen (Linie von links nach rechts), Fenster nicht unter der Beschriftung
            const { x, w, h } = b, T = G - h, top = b.pw ? T + 22 : T + 6;
            if (b.t === 'buero' || b.t === 'hochhaus' || b.t === 'buerotank') {
                P(x, G); P(x, T);
                if (b.t === 'buerotank') { const tw = b.pw + 6, tx = x + (w - tw) / 2, sh = tw * .28, t = T - TK - TS;   // Tank auf dem Dach, Kessel ragt über
                    [[tx + sh, T], [tx + sh, t + TK], [tx, t + TK], [tx, t + 3], [tx + 3, t], [tx + tw - 3, t], [tx + tw, t + 3], [tx + tw, t + TK], [tx + tw - sh, t + TK], [tx + tw - sh, T]].forEach(p => P(...p));
                    pad(b, tx + 3, tx + tw - 3, t); }
                else if (b.pw) pad(b, x + 2, x + w - 2, T);
                P(x + w, T); P(x + w, G);
                const t0 = b.t === 'buerotank' ? T + 6 : top;
                if (b.t === 'hochhaus') { const n = Math.round(w / 4); for (let i = 1; i < n; i++) D([[x + w * i / n, t0 - 2], [x + w * i / n, G - 2]]); }
                else { const c = Math.max(2, Math.round(w / 7)); for (let r = 0; t0 + r * 11 < G - 8; r++) for (let i = 0; i < c; i++) { const cx = x + w * (i + .5) / c; if (r === 0 && !b.pw) arch(cx, T + 13, w / c * .5, 7); else rect(cx - w / c * .25, t0 + r * 11, w / c * .5, 6); } }
                return; }
            if (b.t === 'laden') { const sw = b.pw ? b.pw + 2 : w * .44, s0 = x + (w - sw) / 2; [[x, G], [x, T], [s0, T], [s0, T - 6], [s0 + sw, T - 6], [s0 + sw, T], [x + w, T], [x + w, G]].forEach(p => P(...p));
                if (b.pw) pad(b, s0 + 1, s0 + sw - 1, T - 6); const wy = b.pw ? T + 16 : T + 6; if (G - 3 - wy > 6) { rect(x + 3, wy, w - 6, G - 3 - wy); D([[x + w / 2, wy], [x + w / 2, G - 3]]); } return; }
            if (b.t === 'kirche') { const t = w * .24, m = h * .58, cap = cx => { for (let i = 0; i <= 6; i++) { const a = R + R * i / 6; P(cx + t / 2 * Math.cos(a), T + t / 2 * Math.sin(a)); } };   // zwei Türme, dazwischen tiefes Dach (Schlupf)
                P(x, G); P(x, T); cap(x + t / 2); P(x + t, T); P(x + t, G - m); pad(b, x + t + 2, x + w - t - 2, G - m); P(x + w - t, G - m); P(x + w - t, T); cap(x + w - t / 2); P(x + w, T); P(x + w, G);
                [x + t / 2, x + w - t / 2].forEach(cx => { arch(cx, T + 16, t * .45, 8); arch(cx, G - h * .4, t * .45, 9); });
                for (let i = 0; i < 2; i++) arch(x + t + (w - 2 * t) * (i + .5) / 2, G - 6, (w - 2 * t) / 2 * .45, Math.min(m - 26, 22)); return; }
            if (b.t === 'tank') { const sh = w * .28; [[x + sh, G], [x + sh, T + TK], [x, T + TK], [x, T + 3], [x + 3, T], [x + w - 3, T], [x + w, T + 3], [x + w, T + TK], [x + w - sh, T + TK], [x + w - sh, G]].forEach(p => P(...p));   // eigenständiger Wasserturm
                pad(b, x + 3, x + w - 3, T); for (let i = 1; i < 3; i++) D([[x + sh + (w - 2 * sh) * i / 3, T + TK + 2], [x + sh + (w - 2 * sh) * i / 3, G - 1]]); return; }
            if (b.t === 'bruecke') { const k = G - 14, arc = []; P(x, G); P(x, k); pad(b, x + (w - b.pw) / 2, x + (w + b.pw) / 2, k); P(x + w, k); P(x + w, G);   // Fahrbahn = Fläche, Bogen = Zierde
                for (let i = 0; i <= 14; i++) arc.push([x + w * i / 14, k - h * Math.sin(R * i / 14)]); D(arc); for (let i = 1; i < 7; i++) D([[x + w * i / 7, k], [x + w * i / 7, k - h * Math.sin(R * i / 7)]]); return; }
            if (b.t === 'halle') { const h1 = h * .45; P(x, G); P(x, G - h1); for (let i = 0; i <= 12; i++) { const a = R + R * i / 12; P(x + w / 2 + w / 2 * Math.cos(a), G - h1 + (h - h1) * Math.sin(a)); } P(x + w, G);   // Kuppelhalle
                const n = Math.max(2, Math.round(w / 9)); for (let i = 0; i < n; i++) arch(x + w * (i + .5) / n, G, w / n * .55, h1 * .7); D([[x, G - h1], [x + w, G - h1]]); return; }
            if (b.t === 'theater') { const bh = h * .7; [[x, G], [x, G - bh], [x + 2, G - bh], [x + w / 2, T], [x + w - 2, G - bh], [x + w, G - bh], [x + w, G]].forEach(p => P(...p));   // Giebel + Säulen
                D([[x + 2, G - bh], [x + w - 2, G - bh]]); const n = Math.round(w / 5); for (let i = 0; i <= n; i++) D([[x + 3 + (w - 6) * i / n, G - bh + 4], [x + 3 + (w - 6) * i / n, G - 3]]); return; }
            if (b.t === 'nadel') { [[0, 0], [0, .55], [.2, .55], [.2, .8], [.38, .8], [.38, .9], [.49, .9], [.49, 1], [.51, 1], [.51, .9], [.62, .9], [.62, .8], [.8, .8], [.8, .55], [1, .55], [1, 0]].forEach(([u, v]) => P(x + w * u, G - h * v));   // gestufter Turm mit Antenne
                for (let r = G - h * .78; r < G - 8; r += 9) { rect(x + w * .3, r, w * .14, 5); rect(x + w * .56, r, w * .14, 5); } return; }
            if (b.t === 'kran') { const c = x + 5, jy = b.jy, d = b.d, L = b.L; P(c - 3, G); P(c - 3, jy + 4); P(c + 3, jy + 4); P(c + 3, G);   // Mast in der Linie, Ausleger als eigene Form
                for (let y = G - 2; y > jy + 10; y -= 6) D([[c - 3, y], [c + 3, y - 3], [c - 3, y - 6]]);
                const X = u => c + d * u, jib = [[-20, 4], [-20, 0], [-3, 0], [0, -6], [3, 0], [L, 0], [L, 4], [-8, 4], [-8, 12], [-17, 12], [-17, 4]].map(([u, v]) => ({ x: X(u), y: jy + v }));
                s.solids.push({ p: d === 1 ? jib : jib.reverse() });
                for (let u = 6; u < L - 6; u += 6) D([[X(u), jy + 4], [X(u + 3), jy], [X(u + 6), jy + 4]]); D([[X(0), jy - 6], [X(L), jy]]); D([[X(0), jy - 6], [X(-20), jy]]);
                const hx = X(Math.min(L * .3, 14)); D([[hx, jy + 4], [hx, jy + 22]]); D([[hx - 2, jy + 22], [hx + 2, jy + 22], [hx + 2, jy + 26], [hx, jy + 28], [hx - 1.5, jy + 26.5]]);   // Seil + Haken (Zierde)
                if (b.pw) { const e = X(L - 3), f = X(L - 3 - b.pw); pad(b, Math.min(e, f), Math.max(e, f), jy); } return; }
        });
        P(A.W, G); s.pads.sort((a, b) => a.x1 - b.x1);
        s.solids.push({ p: [{ x: -10, y: G }, ...pts, { x: A.W + 10, y: G }, { x: A.W + 10, y: A.H + 10 }, { x: -10, y: A.H + 10 }], line: pts });
    }
    function beerland(A, pw) {   // Bierland = Bierstadt: Gegenstände mit festen Verhältnissen auf Boden, Tisch oder Kisten (docs/magrathea.md B5)
        const G = 300, M = PADS.slice(0, pw.length), add = (o, deco = [], drip) => { s.solids.push({ p: o }); deco.forEach(d => s.deco.push(d)); if (drip) s.deco.push(drip); };
        s.solids.push({ p: [{ x: -10, y: G }, { x: A.W + 10, y: G }, { x: A.W + 10, y: A.H + 10 }, { x: -10, y: A.H + 10 }], line: [{ x: -10, y: G }, { x: A.W + 10, y: G }] });
        let DRIP = null;
        const foam = (xl, xr, y) => {   // Schaumkrone: Wolke aus drei Kreisen, ragt über den Rand, Tropfen als Zeichnung (keine Fläche)
            const W = xr - xl, cs = [[xl + .2 * W, y - .1 * W, .27 * W], [xl + .5 * W, y - .28 * W, .31 * W], [xl + .8 * W, y - .08 * W, .26 * W]], o = [];
            for (let x = xl - .08 * W; x <= xr + .07 * W; x += .5) { let t = Infinity; cs.forEach(([cx, cy, r]) => { const d = r * r - (x - cx) ** 2; if (d > 0) t = Math.min(t, cy - Math.sqrt(d)); }); if (t < Infinity) o.push({ x, y: Math.min(t, y + (x < xl || x > xr ? 2 : 0)) }); }
            const dx = xl + .62 * W, dw = Math.max(2, W * .14), dd = Math.max(4, W * .3), yb = y + 2.5; DRIP = [{ x: xl, y: yb }, { x: dx - dw / 2, y: yb }, { x: dx - dw / 2, y: yb + dd }];
            for (let a = 0; a <= 8; a++) { const t = Math.PI - Math.PI * a / 8; DRIP.push({ x: dx + dw / 2 * Math.cos(t), y: yb + dd + dw / 2 * Math.sin(t) }); } DRIP.push({ x: dx + dw / 2, y: yb }, { x: xr, y: yb });
            return [{ x: xl, y }, ...o, { x: xr, y }];
        };
        const fin = o => { const d = DRIP; DRIP = null; return d; };
        const sym = (cx, g, h, prof, w) => { const l = smooth(prof.map(([t, hw]) => ({ x: cx - hw * w, y: g - h + t * h }))); return { l, r: l.map(p => ({ x: 2 * cx - p.x, y: p.y })) }; };
        const cub = (a, b, d, e, k = 10) => { const o = []; for (let i = 1; i <= k; i++) { const t = i / k, u = 1 - t; o.push({ x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * d.x + t * t * t * e.x, y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * d.y + t * t * t * e.y }); } return o; };
        const krug = (cx, g, w, top, flip) => {   // Maßkrug 1 : 1,6, Bodenplatte, gerader Rand, Henkel (flip = Henkel links), innen D-Loch als Zeichnung
            const h = w * 1.6, x0 = cx - w / 2, x1 = cx + w / 2, T = g - h, hw = w * .5, ya = T + h * .22, yb = T + h * .72, cy = (ya + yb) / 2;
            const o = [{ x: x0 - .8, y: g }, { x: x0 - .8, y: g - 2 }, { x: x0, y: g - 2.6 }, { x: x0, y: T }];
            if (top === 'foam') o.push(...foam(x0, x1, T)); else o.push({ x: x1, y: T });
            const Ah = { x: x1 + hw * .4, y: ya - 1 }, Bm = { x: x1 + hw, y: cy + (yb - ya) * .08 }, E = { x: x1 + hw * .3, y: yb + 1 };
            o.push({ x: x1, y: ya - 1 }, Ah, ...cub(Ah, { x: x1 + hw * .9, y: ya - 1 }, { x: x1 + hw * 1.02, y: ya + (yb - ya) * .2 }, Bm), ...cub(Bm, { x: x1 + hw * .98, y: yb - (yb - ya) * .1 }, { x: x1 + hw * .7, y: yb + 1 }, E),
                { x: x1, y: yb + 2 }, { x: x1, y: g - 2.6 }, { x: x1 + .8, y: g - 2 }, { x: x1 + .8, y: g });
            const t = Math.max(2.5, w * .11), iA = { x: x1 + 1.2, y: ya + t }, iB = { x: x1 + hw - t, y: cy + (yb - ya) * .06 }, iE = { x: x1 + 1.2, y: yb - t * .6 };
            const hole = [iA, { x: x1 + hw * .35, y: ya + t }, ...cub({ x: x1 + hw * .35, y: ya + t }, { x: x1 + hw - t, y: ya + t }, { x: x1 + hw - t, y: ya + (yb - ya) * .3 }, iB, 8),
                ...cub(iB, { x: x1 + hw - t, y: yb - (yb - ya) * .2 }, { x: x1 + hw * .5, y: yb - t * .6 }, { x: x1 + hw * .25, y: yb - t * .6 }, 8), iE, iA];
            const m = p => flip ? { x: 2 * cx - p.x, y: p.y } : p, drip = fin();
            add(flip ? o.map(m).reverse() : o, [hole.map(m)], drip && drip.map(m)); return { T };
        };
        const glass = (cx, g, w, top, h, prof, rim) => { const { l, r } = sym(cx, g, h, prof, w), o = [...l.slice().reverse()], T = g - h;
            if (top === 'foam') o.push(...foam(cx - w * rim, cx + w * rim, T)); o.push(...r); add(o, [], fin()); return { T }; };
        const weizen = (cx, g, w, top) => glass(cx, g, w, top, w * 3, [[0, .44], [.08, .48], [.22, .5], [.45, .43], [.7, .32], [.82, .28], [.9, .3], [.95, .36], [1, .38]], .44);
        const tulpe = (cx, g, w, top) => glass(cx, g, w, top, w * 2, [[0, .42], [.12, .47], [.28, .5], [.4, .42], [.48, .2], [.52, .07], [.84, .07], [.9, .12], [.95, .42], [1, .45]], .42);
        const fass = (cx, g, w) => { const h = w * 1.3, { l, r } = sym(cx, g, h, [[0, .42], [.25, .48], [.5, .5], [.75, .48], [1, .42]], w), T = g - h;
            const hoop = f => { const y = T + h * f, hw = w * (.42 + .08 * Math.sin(Math.PI * f)); return [{ x: cx - hw, y }, { x: cx + hw, y }]; };
            add([...l.slice().reverse(), ...r], [hoop(.16), hoop(.84)]); return { T }; };
        const flasche = (cx, g, w) => {   // Flasche 1 : 3,3: Kronkorken + Wulst, langer Hals-Ansatz, gerader Bauch
            const h = w * 3.3, T = g - h, Y = t => T + t * h;
            const head = [[0, .25], [.025, .27], [.045, .27], [.055, .21], [.075, .2], [.085, .235], [.115, .235], [.125, .2]].map(([t, hw]) => ({ x: cx - w * hw, y: Y(t) }));
            const sh = smooth([[.125, .2], [.22, .21], [.34, .3], [.46, .45], [.56, .5]].map(([t, hw]) => ({ x: cx - w * hw, y: Y(t) }))).slice(1);
            const l = [...head, ...sh, { x: cx - w * .5, y: g }]; add([...l.slice().reverse(), ...l.map(p => ({ x: 2 * cx - p.x, y: p.y }))]); return { T };
        };
        const sixpack = (cx, g, w) => {   // Sixpack von der Seite: niedriger Träger, drei Flaschen, Griff in der Mitte
            const h = w * .38, x0 = cx - w / 2, T = g - h, sw0 = w / 3, o = [{ x: x0, y: g }, { x: x0, y: T }];
            for (let i = 0; i < 3; i++) { const bx = x0 + sw0 * (i + .5), nw = sw0 * .17, sw = sw0 * .4, b = [[0, sw], [.25, sw], [.6, nw * 1.1], [.78, nw]];
                if (i === 1) o.push({ x: bx - sw, y: T }, { x: bx - sw, y: T - sw0 * .55 }, { x: bx - nw * 1.6, y: T - sw0 * .55 });
                const L = smooth(b.map(([t, q]) => ({ x: bx - q, y: T - t * sw0 * 1.25 }))); o.push(...(i === 1 ? L.filter(p => p.y < T - sw0 * .55) : L), { x: bx - nw * 1.25, y: T - sw0 * 1.02 }, { x: bx - nw * 1.25, y: T - sw0 * 1.15 }, { x: bx + nw * 1.25, y: T - sw0 * 1.15 }, { x: bx + nw * 1.25, y: T - sw0 * 1.02 });
                const R = L.map(p => ({ x: 2 * bx - p.x, y: p.y })).reverse(); o.push(...(i === 1 ? R.filter(p => p.y < T - sw0 * .55) : R));
                if (i === 1) o.push({ x: bx + nw * 1.6, y: T - sw0 * .55 }, { x: bx + sw, y: T - sw0 * .55 }, { x: bx + sw, y: T }); }
            o.push({ x: x0 + w, y: T }, { x: x0 + w, y: g }); add(o, [[{ x: x0 + 2, y: T + h * .45 }, { x: x0 + w - 2, y: T + h * .45 }]]); return { T };
        };
        const kiste = (cx, g, w, closed) => {   // Bierkiste 1,5 : 1; offen mit vier Hälsen (Kulisse), geschlossen = Sockel
            const h = w / 1.5, x0 = cx - w / 2, T = g - h, sn = w / 4, o = [{ x: x0, y: g }, { x: x0, y: T }];
            for (let i = 0; i < (closed ? 0 : 4); i++) { const bx = x0 + sn * (i + .5), nw = sn * .2, sh = sn * .42; o.push({ x: bx - sh, y: T });
                o.push(...smooth([{ x: bx - sh, y: T }, { x: bx - sh, y: T - sn * .3 }, { x: bx - nw, y: T - sn * .75 }]).slice(1), { x: bx - nw, y: T - sn * 1.05 }, { x: bx + nw, y: T - sn * 1.05 }, ...smooth([{ x: bx + nw, y: T - sn * .75 }, { x: bx + sh, y: T - sn * .3 }, { x: bx + sh, y: T }])); }
            o.push({ x: x0 + w, y: T }, { x: x0 + w, y: g }); add(o, [[{ x: x0 + w * .3, y: T + h * .35 }, { x: x0 + w * .7, y: T + h * .35 }]]); return { T };
        };
        let grounds = 0;
        const items = M.map((m, i) => {   // je Fläche ein passender Gegenstand: ×10 Flasche / Fass auf Fass, ×5 Weizen / Tulpe / Boden, ×3 Krug / Fass, ×2 Fass / Krug / Boden
            const w = pw[i]; let t = any(m === 10 ? ['flasche', 'fass2'] : m === 5 ? ['weizen', 'tulpe', 'boden'] : m === 3 ? ['krug', 'fass'] : ['fass', 'krug', 'boden']);
            if (t === 'boden' && grounds++) t = m === 5 ? 'weizen' : 'fass';   // höchstens eine Fläche am Boden
            const it = { m, i, w: 0, ground: t === 'boden' }, on = (bw, fn) => Object.assign(it, { w: bw, d: (cx, g) => ({ T: fn(cx, g).T, x1: cx - w / 2, x2: cx + w / 2 }) });
            if (t === 'boden') return Object.assign(it, { w: w + 2, d: (cx, g) => ({ T: g, x1: cx - w / 2, x2: cx + w / 2 }) });
            if (t === 'flasche') { const bw = (w + 1) / .5; return on(bw, (cx, g) => flasche(cx, g, bw)); }
            if (t === 'fass2') { const fw = (w + 1) / .84, bw = fw + 10; return Object.assign(it, { w: bw + 2, d: (cx, g) => ({ T: fass(cx, fass(cx, g, bw).T, fw).T, x1: cx - w / 2, x2: cx + w / 2 }) }); }   // kleines Fass auf großem
            if (t === 'weizen') { const gw = (w + 1) / .88; return on(gw + 2, (cx, g) => weizen(cx, g, gw, 'pad')); }
            if (t === 'tulpe') { const gw = (w + 1) / .84; return on(gw, (cx, g) => tulpe(cx, g, gw, 'pad')); }
            if (t === 'krug') { const kw = w + 2, fl = Math.random() < .5; return Object.assign(it, { w: kw * 1.42, d: (cx, g) => { const x = cx + (fl ? 1 : -1) * kw * .21; return { T: krug(x, g, kw, 'pad', fl).T, x1: x - w / 2, x2: x + w / 2 }; } }); }
            const fw = (w + 1) / .84; return on(fw + 2, (cx, g) => fass(cx, g, fw));
        });
        const deco = [() => { const w = any([8, 11, 14]); return { w, d: (cx, g) => flasche(cx, g, w) }; }, () => ({ w: 30, d: (cx, g) => sixpack(cx, g, 30) }),
            () => { const w = any([16, 22]), fl = Math.random() < .5; return { w: w * 1.42, d: (cx, g) => krug(cx + (fl ? 1 : -1) * w * .21, g, w, 'foam', fl) }; },
            () => { const w = any([10, 14, 18]); return { w: w + 4, d: (cx, g) => weizen(cx, g, w, 'foam') }; },
            () => { const w = any([14, 18]); return { w, d: (cx, g) => tulpe(cx, g, w, 'foam') }; }, () => { const w = any([18, 22]); return { w: w + 2, d: (cx, g) => fass(cx, g, w) }; }];
        const all = items.slice(); let used = all.reduce((a, b) => a + b.w, 0) + 7 * (all.length + 1);
        for (let tries = 0; tries < 30; tries++) { const d = any(deco)(); if (used + d.w + 7 <= 178) { all.push(d); used += d.w + 7; } }
        all.sort(() => Math.random() - .5);
        [0, all.length - 1].forEach(e => { if (all[e].ground) { const j = all.findIndex((it, i) => i > 0 && i < all.length - 1 && !it.ground); [all[e], all[j]] = [all[j], all[e]]; } });   // Boden-Fläche nie am Rand
        const spare = A.W - all.reduce((a, b) => a + b.w, 0), gaps = all.map(() => 1 + Math.random()), gs = gaps.reduce((a, b) => a + b, 0), f = (spare - 4) / gs;
        let x = 2; const pos = all.map((it, i) => { x += gaps[i] * f; const p = x; x += it.w; return p; });
        const base = all.map(() => G);   // Standhöhe je Teil: Boden, Tisch, Kisten
        let tries = 0, tabs = 0; const want = Math.random() < .5 ? 1 : 2;
        while (tabs < want && tries++ < 30) {   // Biertische (1–2) über 2–3 Teilen, darunter Sixpack, 1–2 Kisten oder leer
            const len = 2 + (Math.random() < .4), s0 = Math.floor(Math.random() * (all.length - len + 1));
            if (s0 + len > all.length || all.slice(s0, s0 + len).some(it => it.ground) || base.slice(Math.max(0, s0 - 1), s0 + len + 1).some(v => v < G)) continue;
            const ty = G - (tabs ? 36 : 48), x1 = pos[s0] - 3, x2 = pos[s0 + len - 1] + all[s0 + len - 1].w + 3;
            const kind = tabs === 0 ? 'six' : any(['kiste', 'kiste2', 'six', 'leer']), nk = kind === 'kiste2' ? 2 : 1, cx0 = x1 + 8;
            for (let j = 0; j < nk && cx0 + 26 * j + 24 < x2 - 6; j++) kind === 'six' ? sixpack(cx0 + 15 + 32 * j, G, 30) : kind !== 'leer' && kiste(cx0 + 12 + 26 * j, G, 24);
            const rect = (a, b, c, d) => [{ x: a, y: b }, { x: c, y: b }, { x: c, y: d }, { x: a, y: d }];
            s.solids.push({ p: rect(x1, ty, x2, ty + 2), line: [{ x: x1 + 3, y: G }, { x: x1 + 3, y: ty + 2 }, { x: x1, y: ty + 2 }, { x: x1, y: ty }, { x: x2, y: ty }, { x: x2, y: ty + 2 }, { x: x2 - 3, y: ty + 2 }, { x: x2 - 3, y: G }] },
                { p: rect(x1 + 3, ty + 2, x1 + 5, G), line: [], fill: false }, { p: rect(x2 - 5, ty + 2, x2 - 3, G), line: [], fill: false });   // Platte + Beine (Linie zeichnet die Platte)
            for (let j = s0; j < s0 + len; j++) base[j] = ty; tabs++;
        }
        all.forEach((it, i) => { if (base[i] < G || it.ground || Math.random() > .3) return;   // einzelne Teile auf geschlossene Kisten (1–2 hoch)
            const kw = Math.max(20, Math.min(it.w + 2, 30)), kh = kw / 1.5, nk = Math.random() < .4 ? 2 : 1;
            for (let j = 0; j < nk; j++) kiste(pos[i] + it.w / 2, G - j * kh, kw, true); base[i] = G - nk * kh; });
        s.pads = [];
        all.forEach((it, i) => { const r = it.d(pos[i] + it.w / 2, base[i]); if (!it.m) return;
            s.pads.push({ m: it.m, name: s.world.pads[it.i], x1: r.x1, x2: r.x2, y: r.T, lab: r.T === G ? G + 7 : it.m === 10 ? r.T - 3.5 : r.T + 7 }); });   // Bierland: nur „×n“, ×10 über der Fläche
        s.pads.sort((a, b) => a.x1 - b.x1);
    }
    function solidAt(x, y) {   // steckt der Punkt in einer Geländeform? (gerade/ungerade Strahl-Regel)
        return s.solids.some(o => { if (x < o.x1 || x > o.x2 || y < o.y1 || y > o.y2) return false;
            let inn = false; const p = o.p; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inn = !inn; } return inn; });
    }
    function hit(h) {   // Kontakt: Kapsel-Punkt in Form oder Landebalken, oder eine Formecke in der Kapsel (dünne Spitzen)
        if (h.some(p => solidAt(p.x, p.y) || s.pads.some(q => p.x >= q.x1 && p.x <= q.x2 && p.y >= q.y - BAR && p.y <= q.y + 1))) return true;
        const co = Math.cos(s.ang), si = Math.sin(s.ang);
        return s.solids.some(o => o.x1 <= s.x + 7 && o.x2 >= s.x - 7 && o.y1 <= s.y + 7 && o.y2 >= s.y - 7 && o.p.some(v => { const dx = v.x - s.x, dy = v.y - s.y, lx = dx * co + dy * si, ly = -dx * si + dy * co; return Math.abs(lx) <= 4.5 && Math.abs(ly) <= 4.5; }));
    }
    function labelTop(A, p) {   // Name unter der Fläche; kreuzt eine Flanke die Schrift, rutscht er tiefer, zu tief = über die Fläche
        const c = A.ctx(); c.font = "4px 'Press Start 2P'"; const cx = (p.x1 + p.x2) / 2, hw = Math.max(2, c.measureText(p.name).width / 2 - 2);   // Schrift darf eine Flanke um 2 px streifen
        let top = p.y + 4;
        for (let x = cx - hw; x <= cx + hw; x++) { let y = p.y + 1; while (y < A.H - 14 && !solidAt(x, y)) y++; top = Math.max(top, y + 3); }
        top = Math.min(top, A.H - 14); return top > p.y + 20 ? p.y - 21 : top;
    }
    function level(A, n) {
        if (s.wn !== n) {   // neue Baustelle = neue Welt (nach Absturz bleibt sie)
            const prev = s.world; s.wn = n;
            s.world = FORCE ? WORLDS.find(w => w.name === FORCE) || WORLDS[0] : n === 0 ? WORLDS[0] : (() => { let w; do w = WORLDS[Math.floor(Math.random() * WORLDS.length)]; while (w === prev); return w; })();
        }
        s.n = n; terrain(A, n);
        s.g = 16 * (1 + Math.min(Math.floor(n / 2), 4) * .075); s.fuel = s.fuel0 = DIFF[diff].tank;   // Schwerkraft alle 2 Baustellen +7,5 % (max +30 %), Tank jede Baustelle voll
        s.x = 20 + Math.random() * (A.W - 40); s.y = 54; s.vx = (Math.random() - .5) * 30; s.vy = 0; s.ang = 0;
        s.state = 'play'; s.banner = 2; s.msg = 'BAUSTELLE ' + (n + 1) + ' · ' + s.world.name; s.hold = 0; s.thr = 0; s.low = false;
        s.zero = { ...tiltNow };   // Profi: so wie das Handy jetzt gehalten wird = gerade, kein Gas
        if (mode === 'profi' && !tiltNow.ok) s.msg = 'KEIN NEIGUNGSSENSOR';
        touch.forEach(f => { f.a0 = 0; f.t0 = 0; f.x0 = f.x; f.y0 = f.y; });
    }
    function hull(a) {   // Kontaktpunkte (lokal → Welt): Beine, Seiten, Kuppel
        return [[-4, 4.5], [4, 4.5], [0, 4.5], [-4.5, 0], [4.5, 0], [0, -4.5]].map(([px, py]) => ({ x: s.x + px * Math.cos(a) - py * Math.sin(a), y: s.y + px * Math.sin(a) + py * Math.cos(a) }));
    }

    return {
        name: 'Magrathea',
        debug: () => s,   // Test/Vorschau: Zustand lesen und setzen
        level: n => level(Arcade, n),   // Test/Vorschau: neue Baustelle n (0 = erste) bauen
        hitAt: (x, y, a = 0) => { const o = { x: s.x, y: s.y, ang: s.ang }; Object.assign(s, { x, y, ang: a }); const r = hit(hull(a)); Object.assign(s, o); return r; },   // Test: berührt die Kapsel hier etwas?
        init(A) {
            if (!window.__magKeys) {   // Tastatur (Mac), nur einmal anmelden
                window.__magKeys = 1;
                addEventListener('keydown', e => { if (['ArrowUp', 'ArrowLeft', 'ArrowRight', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); if (!keys[e.key]) kTap = true; keys[e.key] = true; } });
                addEventListener('keyup', e => { keys[e.key] = false; });
                const cv = A.ctx().canvas, pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * A.W, y: (e.clientY - r.top) / r.height * A.H }; };
                addEventListener('pointerdown', e => {   // ganze Seite ist Steuerfläche (auch unter dem Bild), nur die Knöpfe nicht. Aufsetzpunkt = aktuelle Neigung/Gas
                    if (e.target.closest?.('button')) return; kTap = true;
                    const p = pos(e); touch.clear(); touch.set(e.pointerId, { ...p, x0: p.x, y0: p.y, a0: s.ang, t0: s.thr });
                    if ((s.state === 'title' || s.state === 'over') && p.y > ZONE && p.y <= ZDIFF + 30) {   // unten wählen statt starten
                        s.pickMode = true;
                        if (p.y < ZDIFF) mode = p.x < A.W / 2 ? 'normal' : 'profi'; else { diff = ['leicht', 'normal', 'schwer'][Math.min(2, Math.floor(p.x / (A.W / 3)))]; s.hi = hiGet(); if (s.state === 'title') s.fuel = s.fuel0 = DIFF[diff].tank; }
                        try { localStorage.setItem('marvin.magratheaMode', mode); localStorage.setItem('marvin.magratheaDiff', diff); } catch (e) {}
                    }
                });
                addEventListener('pointermove', e => { const f = touch.get(e.pointerId); if (f) Object.assign(f, pos(e)); });
                const up = e => touch.delete(e.pointerId); addEventListener('pointerup', up); addEventListener('pointercancel', up);
                addEventListener('deviceorientation', e => { if (e.gamma == null) return; tiltNow.g = e.gamma; tiltNow.b = e.beta; tiltNow.ok = true; });
            }
            s = { lives: 3, score: 0, parts: [], t: 0, hi: hiGet() };
            level(A, START); s.state = 'title';
        },
        update(A, dt) {
            const tap = A.input.tap || kTap; kTap = false;
            s.t += dt; s.banner = Math.max(0, s.banner - dt);
            s.parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 30 * dt; p.l -= dt; }); s.parts = s.parts.filter(p => p.l > 0);
            if (s.state === 'title') { if (tap && !s.pickMode) level(A, START); s.pickMode = false; return; }
            if (s.state === 'over') { if (tap && s.t > 1 && !s.pickMode) { this.init(A); s.state = 'play'; } s.pickMode = false; return; }
            if (s.state === 'landed') { if (tap && s.t > 1.2) level(A, s.n + 1); return; }
            if (s.state === 'crashed') { if (tap && s.t > 1.2) { level(A, s.n); if (s.lives === 1) { s.msg = LAST; s.banner = 5; } } return; }
            if (A.paused) return;
            // Steuerung: Tasten (Mac) gehen immer; sonst NORMAL = Finger, PROFI = nur Neigen
            const kd = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), kg = keys.ArrowUp || keys[' '], f = touch.values().next().value;
            if (kd || kg) {
                if (kd) s.ang = clamp(s.ang + kd * 2.4 * dt, -MAXANG, MAXANG);
                s.thr = clamp(s.thr + (kg ? 4 : -4) * dt, 0, 1);   // Taste: Gas fährt weich hoch/runter
            } else if (mode === 'profi') {
                const dz = (v, d) => Math.sign(v) * Math.max(0, Math.abs(v) - d);   // kleine Totzone gegen Zittern
                const tgt = clamp(dz(tiltNow.g - s.zero.g, 3) / 50, -1, 1) * MAXANG;   // 50° Handy = volle Neigung
                s.ang += (tgt - s.ang) * Math.min(1, dt * 5);                      // geglättet: Kapsel folgt ruhig statt zappelig
                s.thr = clamp(dz(s.zero.b - tiltNow.b, 3) / 18, 0, 1);             // 18° nach vorne = volles Gas
            } else if (f) {
                s.ang = clamp(f.a0 + (f.x - f.x0) / 60 * MAXANG, -MAXANG, MAXANG);   // 60 px seitlich = volle Neigung
                s.thr = clamp(f.t0 + (f.y0 - f.y) / 40, 0, 1);                       // 40 px nach oben = volles Gas
            } else s.thr = 0;   // Finger weg = Gas weg, Neigung bleibt
            if (!s.fuel) s.thr = 0;
            s.thrust = s.thr > .02;
            let ax = 0, ay = s.g;
            if (s.thrust) {
                ax = Math.sin(s.ang) * MAXT * s.thr; ay -= Math.cos(s.ang) * MAXT * s.thr; s.fuel = Math.max(0, s.fuel - 100 * s.thr * dt);   // Vollgas ≈ 100 pro Sekunde
                if ((s.hum = (s.hum || 0) - dt) < 0) { s.hum = .09; A.beep(45 + s.thr * 40 + Math.random() * 10, .08, 'sawtooth'); }
                if (Math.random() < s.thr) s.parts.push({ x: s.x - Math.sin(s.ang) * 6, y: s.y + Math.cos(s.ang) * 6, vx: -Math.sin(s.ang) * 30 + (Math.random() - .5) * 14, vy: Math.cos(s.ang) * 30, l: .25 });
                if (!s.fuel) { s.msg = pick(EMPTY); s.banner = 5; s.thr = 0; }
            }
            if (!s.low && s.fuel < s.fuel0 * .2) { s.low = true; s.msg = pick(LOW_FUEL); s.banner = 5; A.beep(300, .1); }
            s.vx += ax * dt; s.vy += ay * dt; s.x += s.vx * dt; s.y += s.vy * dt;
            if (s.x < -5) s.x += A.W + 10; if (s.x > A.W + 5) s.x -= A.W + 10;   // links raus = rechts rein
            if (s.y < 10) { s.y = 10; s.vy = Math.max(0, s.vy); }
            const h = hull(s.ang);
            if (!hit(h)) return;
            // Kontakt: beide Füße über einer Landefläche und auf Höhe des Balkens: sanft = volle Punkte, hart = halbe Punkte, sonst Absturz
            const [l, r] = h, feet = Math.max(l.y, r.y), pad = s.pads.find(p => l.x >= p.x1 && r.x <= p.x2 && Math.abs(feet - (p.y - BAR)) < 3), D = DIFF[diff];
            const within = L => Math.abs(s.vy) <= L.vy && Math.abs(s.vx) <= L.vx && Math.abs(s.ang) <= L.ang;
            if (pad && within(D.hard)) {
                s.hard = !within(D.soft);
                s.y = pad.y - BAR - 4.5; s.ang = 0; s.vx = s.vy = 0; s.state = 'landed'; s.t = 0; s.thrust = false;
                s.gain = Math.round(Math.max(s.fuel, 50) * pad.m / (s.hard ? 2 : 1));   // Rest-Tank × Faktor (mind. 50 × Faktor), hart = die Hälfte
                s.score += s.gain; s.pad = pad; s.msg = pick(s.hard ? HARD : LANDED);
                A.beep(523, .1); A.beep(659, .12); A.beep(784, .2);
            } else {
                s.state = 'crashed'; s.t = 0; s.thrust = false; s.msg = pick(CRASH); A.beep(110, .5, 'sawtooth');
                for (let i = 0; i < 24; i++) s.parts.push({ x: s.x, y: s.y, vx: (Math.random() - .5) * 90, vy: -Math.random() * 70, l: .6 + Math.random() * .6 });
                if (--s.lives <= 0) { s.state = 'over'; if (s.score > s.hi) try { localStorage.setItem('marvin.magratheaHi.' + diff, s.score); } catch (e) {} }
            }
        },
        draw(A) {
            const c = A.ctx();
            A.text(String(s.score).padStart(4, '0'), 8, 18, 8, C, 'left'); A.text('HI ' + Math.max(s.hi, s.score), A.W - 8, 18, 6, C, 'right');
            s.stars.forEach(t => A.rect(Math.round(t.x), Math.round(t.y), 1, 1, `rgba(255,178,92,${.15 + .35 * Math.abs(Math.sin(s.t * .7 + t.b * 9))})`));
            if (s.state === 'title') {
                A.text('MAGRA', A.W / 2, 70, 14, C); A.text('THEA', A.W / 2, 92, 14, C);
                A.text('Planetenbau. Bitte sanft aufsetzen.', A.W / 2, 108, 6, A.DIM, 'center', 'italic 300 Sora, sans-serif');
            }
            // Gelände: Rauchglas-Füllung, hauchdünne Kante, Landebalken liegen auf der Linie. Titel/Game Over: nur angedeutet
            const menu = s.state === 'title' || s.state === 'over'; c.globalAlpha = menu ? MENU_DIM : 1;
            const path = (P, close) => { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); if (close) c.closePath(); };
            const fill = c.createLinearGradient(0, PEAK, 0, A.H); fill.addColorStop(0, 'rgba(255,178,92,.09)'); fill.addColorStop(1, 'rgba(255,178,92,0)');
            c.fillStyle = fill; s.solids.forEach(o => { if (o.fill !== false) { path(o.p, true); c.fill(); } });   // läuft nach unten aus
            c.shadowColor = A.GLOW; c.shadowBlur = 2; c.strokeStyle = C; c.lineWidth = .4; c.lineJoin = 'miter';
            s.solids.forEach(o => { if (o.line) { if (o.line.length) { path(o.line); c.stroke(); } } else { path(o.p, true); c.stroke(); } });   // Gegenstände rundum zu (auch unten, z. B. Krug auf der Kiste)
            c.strokeStyle = 'rgba(255,178,92,.55)'; c.lineWidth = .35; s.deco.forEach(d => { path(d); c.stroke(); }); c.strokeStyle = C;   // Reifen, Henkel-Loch, Tropfen
            s.pads.forEach(p => A.rect(p.x1, p.y - BAR, p.x2 - p.x1, BAR, C));
            c.shadowBlur = 0;

            c.globalAlpha = 1;
            if (!menu) s.pads.forEach(p => { const cx = (p.x1 + p.x2) / 2;
                if (p.lab) return A.text('×' + p.m, cx, p.lab, 4, C);   // Bierland: nur Faktor
                if (p.top === undefined) p.top = labelTop(A, p);
                A.text(p.name, cx, p.top + 5, 4, C); A.text('×' + p.m, cx, p.top + 12, 4, A.DIM); });
            if (s.state === 'title') {
                if (s.t % 1 < .6) A.text('TIPPEN', A.W / 2, 128, 7, C);
                modes(A);
                return;
            }
            // Anzeigen: Treibstoff, Fallen, Seitwärts (blinkt, wenn zu schnell zum Landen)
            const mix = (a, b, f) => 'rgb(' + a.map((x, i) => Math.round(x + (b[i] - x) * clamp(f, 0, 1))).join(',') + ')';
            const AMB = [255, 178, 92], ORA = [255, 140, 64], TER = [226, 96, 70];   // Amber → warmes Orange → Terrakotta (gedämpft, keine Signalfarben)
            const zone = (v, k) => { const so = DIFF[diff].soft[k], ha = DIFF[diff].hard[k];   // fließender Übergang: ab 70 % von „sanft“ wird es wärmer
                return v <= so ? mix(AMB, ORA, (v - so * .7) / (so * .3)) : mix(ORA, TER, (v - so) / (ha - so)); };
            const lowTank = s.state === 'play' && s.fuel < s.fuel0 * .2, tc = lowTank && s.t % .5 < .25 ? 'rgba(255,178,92,.2)' : C;   // unter 20 % blinkt die Tankanzeige
            if (s.state !== 'over') {   // bei Game Over kein Tank
                A.text('TANK', 8, 30, 5, tc, 'left'); A.round(32, 25.5, 50, 5, 2, null, 'rgba(255,178,92,.6)'); A.rect(33, 26.5, 48 * s.fuel / s.fuel0, 3, tc);
                A.text(String(Math.ceil(s.fuel)).padStart(4, '0'), 87, 30, 5, tc, 'left');   // zählt beim Gasgeben herunter
            }
            if (s.state === 'play') {   // Tempo direkt neben der Kapsel, dort wo man hinschaut
                const right = s.x < A.W - 40, tx = right ? s.x + 9 : s.x - 9, al = right ? 'left' : 'right';
                A.text('↓' + Math.round(Math.max(0, s.vy)), tx, s.y - 1, 5, zone(Math.max(0, s.vy), 'vy'), al);
                A.text('↔' + Math.round(Math.abs(s.vx)), tx, s.y + 6, 5, zone(Math.abs(s.vx), 'vx'), al);
            }
            c.shadowColor = A.GLOW; c.shadowBlur = 3;
            s.parts.forEach(p => A.rect(Math.round(p.x), Math.round(p.y), 1, 1, C));
            if (s.state === 'play' || s.state === 'landed') {
                c.save(); c.translate(s.x, s.y); c.rotate(s.ang); c.fillStyle = C;
                SHIP.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === 'X') c.fillRect(i - 4.5, j - 4.5, 1, 1); });
                if (s.thrust) for (let i = 0; i < 1 + s.thr * 4; i++) c.fillRect(-1 + Math.floor(Math.random() * 3), 5 + Math.random() * (1 + s.thr * 8), 1, 1);   // Flamme so lang wie das Gas
                c.restore();
            }
            c.shadowBlur = 0;
            for (let i = 0; i < s.lives - 1; i++) { c.save(); c.translate(A.W - 12 - i * 12, 28); c.scale(.7, .7); c.fillStyle = C; SHIP.forEach((r, j) => { for (let k = 0; k < r.length; k++) if (r[k] === 'X') c.fillRect(k - 4.5, j - 4.5, 1, 1); }); c.restore(); }
            if (s.state === 'landed') {
                A.text(s.hard ? 'HART GELANDET' : 'GELANDET', A.W / 2, 96, s.hard ? 9 : 11, C); A.text(`${s.pad.name} ×${s.pad.m} · +${s.gain}`, A.W / 2, 112, 6, C);
                say(A, s.msg, 132, 'TIPPEN', s.t > 1.2);
            }
            if (s.state === 'crashed') say(A, s.msg, 110, 'TIPPEN', s.t > 1.2);
            if (s.state === 'over') { A.text('GAME OVER', A.W / 2, 96, 11, C); say(A, s.msg, 120, 'NOCHMAL?', s.t > 1); modes(A); }
            if (s.banner > 0 && s.state === 'play') wrap(A, s.msg, 96, `rgba(255,178,92,${Math.min(1, s.banner)})`, 0, true);
            if (A.paused && s.state === 'play') A.text('PAUSE', A.W / 2, A.H / 2 - 40, 9, C);
        },
    };
    function modes(A) {   // Einstellungen (Titel und Game Over, immer an derselben Stelle): zwei ruhige Zeilen, eng und mittig, Arcade-Pfeil ► vor der Wahl
        const opt = (l, x, y, on) => {
            A.text(l, x, y, 6, on ? C : 'rgba(255,178,92,.55)');   // gewählt = Amber mit Pfeil, Rest gedämpftes Amber
            if (on) { const c = A.ctx(); c.font = "6px 'Press Start 2P'"; const ax = x - c.measureText(l).width / 2 - 9; for (let k = 0; k < 4; k++) A.rect(ax - 1 + k, y - 6.5 + k, 1, 7 - 2 * k, C); }   // Pixel-Pfeil
        };
        [['normal', 'ARCADE', -26], ['profi', 'PROFI', 30]].forEach(([m, l, dx]) => opt(l, A.W / 2 + dx, ZONE + 14, mode === m));   // intern weiter normal/profi (gespeicherte Wahl bleibt)
        A.text((mode === 'profi' ? 'Handy neigen' : 'Finger ziehen') + ':  ◄ ► lenken · ▲ Gas', A.W / 2, ZONE + 29, 6, 'rgba(255,243,230,.7)', 'center', '300 Sora, sans-serif');
        [['leicht', 'LEICHT', -58], ['normal', 'NORMAL', 0], ['schwer', 'SCHWER', 58]].forEach(([d, l, dx]) => opt(l, A.W / 2 + dx, ZONE + 56, diff === d));   // etwas abgesetzt von der Erklärung
    }
    function say(A, msg, y, prompt, show) {   // Marvins Spruch: jeder Satz eine Zeile, groß; darunter die Aufforderung (blinkt)
        const n = wrap(A, msg, y, C, 8, true);
        if (show && s.t % 1 < .6) A.text(prompt, A.W / 2, y + n * 11 + 14, 7, C);
    }
    function wrap(A, msg, y, col, big, bySentence) {   // Spruch in Zeilen, nie breiter als der Bildschirm (Großbuchstaben = Pixel-Schrift)
        const c = A.ctx(), f = msg === msg.toUpperCase() ? "'Press Start 2P', monospace" : 'italic 300 Sora, sans-serif', size = big || (f[0] === "'" ? 6 : 7);
        c.font = f.replace(/(Sora|'Press)/, size + 'px $1'); const lines = [];
        const fits = s => c.measureText(s).width <= A.W - 24;
        const parts = !bySentence ? [msg] : msg.split('\n').flatMap(block => {   // \n = gewollter Umbruch
            const ss = block.split(/(?<=[.!?]) +/);   // nur normales Leerzeichen trennt (geschütztes bleibt)
            if (ss.length < 3) return ss;                       // 1–2 Sätze: jeder Satz eine Zeile
            if (fits(block)) return [block];                    // 3+ kurze Sätze: eine Zeile, wenn sie passt
            let k = 1; while (k < ss.length - 1 && fits(ss.slice(0, k + 1).join(' '))) k++;
            return [ss.slice(0, k).join(' '), ss.slice(k).join(' ')];   // sonst zwei Zeilen, vorne so viel wie passt
        });
        parts.forEach(part => {   // was dann noch zu breit ist, bricht zwischen Wörtern um
            lines.push(''); part.split(' ').forEach(w => { const t = (lines.at(-1) + ' ' + w).trim(); if (!fits(t) && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; });
        });
        lines.forEach((l, i) => A.text(l, A.W / 2, y + i * (size + 3), size, col, 'center', f));
        return lines.length;
    }
})();
