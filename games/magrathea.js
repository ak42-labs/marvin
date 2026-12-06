// Magrathea – Spiel 3 (Lande-Genre, eigenes Design). Pixel, einfarbig Bernstein. Der Planet ist noch im Bau:
// Marvins Kapsel muss auf einer Baustelle aufsetzen. Gas und Neigung stufenlos, immer nur EINE Steuerung aktiv:
// ARCADE = ein Finger irgendwo: seitlich ziehen = kippen, nach oben ziehen = Gas. PROFI = nur Neigen (seitlich = kippen,
// nach vorne = Gas), Nullstellung = Haltung beim Start jeder Runde. Mac: Pfeil hoch / Leertaste = Gas, Pfeil links/rechts = kippen.
// Schwierigkeit LEICHT/NORMAL/SCHWER: Tankinhalt + Grenzen für sanfte / harte (halbe Punkte) Landung, je eigener Rekord.
const Magrathea = (() => {
    const C = '#FFB25C';
    const SHIP = ['...XXX...', '..X...X..', '.X.X.X.X.', '.X.....X.', 'XXXXXXXXX', '.X.XXX.X.', '.X.....X.', 'X.......X', 'X.......X'];   // Kapsel mit Marvins Augen
    const PADS = [2, 3, 5, 10];   // Faktoren der Landeflächen: je schmaler, desto mehr Punkte; ×10 ab Baustelle 3
    const WORLDS = [   // Themenwelten: pro Baustelle eine, Namen der Flächen ×2 / ×3 / ×5 / ×10 (Baustelle 1 immer Norwegen, dann zufällig ohne Wiederholung)
        { name: 'NORWEGEN', pads: ['WALD', 'FELS', 'FJORD', 'SAUNA'] }, { name: 'KÜSTE', pads: ['STRAND', 'BUCHT', 'RIFF', 'MARINA'] },
        { name: 'WÜSTE', pads: ['SAND', 'DÜNE', 'PALME', 'OASE'] }, { name: 'BIERLAND', pads: ['SCHAUM', 'HOPFEN', 'FASS', 'WIESN'] },
        { name: 'BAUSTELLE', pads: ['KIES', 'BETON', 'KRAN', 'POOL'] }, { name: 'ALPEN', pads: ['TAL', 'ALM', 'BERG', 'KITZ'] }];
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
    function terrain(A, n) {   // zackiges Gelände mit flachen Landeflächen (3, ab Baustelle 3 vier), je eine pro Abschnitt
        const ws = [Math.max(24, 36 - n * 2), Math.max(18, 27 - n * 2), Math.max(14, 19 - n), 12];   // schmaler je Baustelle; ×5 nie unter 1,5× Kapsel, ×10 knapp breiter als die Beine
        const rough = 100 + Math.min(n, 7) * 9;   // Gelände schroffer je Baustelle (größere Sprünge, steilere Flanken), ab Baustelle 8 gleich
        const k = n >= 2 ? 4 : 3, seg = A.W / k, reg = [...Array(k).keys()].sort(() => Math.random() - .5);
        s.pads = PADS.slice(0, k).map((m, i) => { const w = ws[i], x1 = Math.round(reg[i] * seg + 4 + Math.random() * (seg - 8 - w)); return { m, name: s.world.pads[i], x1, x2: x1 + w, y: Math.round(220 + Math.random() * 68) }; }).sort((a, b) => a.x1 - b.x1);
        const pts = []; let x = 0, y = 235 + Math.random() * 40;
        const jag = to => { while (x < to) { pts.push({ x, y }); x += 5 + Math.random() * 7; y = clamp(y + (Math.random() - .5) * rough, PEAK, LOW); } };
        s.pads.forEach(p => { jag(p.x1 - 3); pts.push({ x: p.x1, y: p.y }, { x: p.x2, y: p.y }); x = p.x2 + 4 + Math.random() * 4; y = p.y + (Math.random() - .5) * 30; });
        jag(A.W); pts.push({ x: A.W, y });
        s.ground = pts;
        s.stars = Array.from({ length: 40 }, () => ({ x: Math.random() * A.W, y: 36 + Math.random() * 150, b: Math.random() }));
    }
    function groundY(x) {   // Landeflächen: Balken liegt auf der Linie, Oberkante = Boden
        const pad = s.pads.find(p => x >= p.x1 && x <= p.x2); if (pad) return pad.y - BAR;
        const g = s.ground; if (x <= 0) return g[0].y; if (x >= g.at(-1).x) return g.at(-1).y;
        for (let i = 1; i < g.length; i++) if (g[i].x >= x) { const a = g[i - 1], b = g[i]; return a.y + (b.y - a.y) * (x - a.x) / ((b.x - a.x) || 1); }
    }
    function level(A, n) {
        if (s.wn !== n) {   // neue Baustelle = neue Welt (nach Absturz bleibt sie)
            const prev = s.world; s.wn = n;
            s.world = n === 0 ? WORLDS[0] : (() => { let w; do w = WORLDS[Math.floor(Math.random() * WORLDS.length)]; while (w === prev); return w; })();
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
        return [[-4, 4.5], [4, 4.5], [-4.5, 0], [4.5, 0], [0, -4.5]].map(([px, py]) => ({ x: s.x + px * Math.cos(a) - py * Math.sin(a), y: s.y + px * Math.sin(a) + py * Math.cos(a) }));
    }

    return {
        name: 'Magrathea',
        debug: () => s,   // Test/Vorschau: Zustand lesen und setzen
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
            level(A, 0); s.state = 'title';
        },
        update(A, dt) {
            const tap = A.input.tap || kTap; kTap = false;
            s.t += dt; s.banner = Math.max(0, s.banner - dt);
            s.parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 30 * dt; p.l -= dt; }); s.parts = s.parts.filter(p => p.l > 0);
            if (s.state === 'title') { if (tap && !s.pickMode) level(A, 0); s.pickMode = false; return; }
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
            if (!h.some(p => p.y >= groundY(p.x))) return;
            // Bodenkontakt auf einer Landefläche: sanft = volle Punkte, hart = halbe Punkte, sonst Absturz
            const [l, r] = h, pad = s.pads.find(p => l.x >= p.x1 && r.x <= p.x2), D = DIFF[diff];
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
            c.beginPath(); c.moveTo(0, A.H); s.ground.forEach(p => c.lineTo(p.x, p.y)); c.lineTo(A.W, A.H); c.closePath();
            const fill = c.createLinearGradient(0, PEAK, 0, A.H); fill.addColorStop(0, 'rgba(255,178,92,.09)'); fill.addColorStop(1, 'rgba(255,178,92,0)');
            c.fillStyle = fill; c.fill();   // läuft nach unten aus
            c.shadowColor = A.GLOW; c.shadowBlur = 2; c.strokeStyle = C; c.lineWidth = .4; c.lineJoin = 'miter';
            c.beginPath(); s.ground.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke();
            s.pads.forEach(p => A.rect(p.x1, p.y - BAR, p.x2 - p.x1, BAR, C));
            c.shadowBlur = 0;

            c.globalAlpha = 1;
            if (!menu) s.pads.forEach(p => { const cx = (p.x1 + p.x2) / 2; A.text(p.name, cx, p.y + 9, 4, C); A.text('×' + p.m, cx, p.y + 16, 4, A.DIM); });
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
