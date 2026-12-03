// Magrathea – Spiel 3 (Lande-Genre, eigenes Design). Pixel, einfarbig Bernstein. Der Planet ist noch im Bau:
// Marvins Kapsel muss auf einer Baustelle aufsetzen. Handy: linke Hälfte halten = Schub, rechte Hälfte ziehen (oder Handy neigen) = kippen.
// Mac: Pfeil hoch / Leertaste = Schub, Pfeil links/rechts = kippen.
const Magrathea = (() => {
    const C = '#FFB25C';
    const SHIP = ['...XXX...', '..X...X..', '.X.X.X.X.', '.X.....X.', 'XXXXXXXXX', '.X.XXX.X.', '.X.....X.', 'X.......X', 'X.......X'];   // Kapsel mit Marvins Augen
    const PADS = [{ name: 'WÜSTE', m: 2 }, { name: 'KÜSTE', m: 3 }, { name: 'FJORD', m: 5 }];   // je schmaler, desto mehr Punkte
    const BAR = 1.5, ZONE = 266;   // Dicke Landebalken; ab ZONE = Daumenbereich (wie Vogon Wave)
    const LIMIT = { vy: 15, vx: 8, ang: .22 };   // sanft = langsamer als das, fast aufrecht
    const CRASH = ['Ein neuer Krater. Stand nicht im Bauplan.', 'Ich sagte: sanft. Niemand hört mir zu.', 'Die Schwerkraft gewinnt. Wie immer.',
        'Aufgeschlagen. Der Planet hat es kaum bemerkt.', 'Das war kein Landen. Das war Geologie.'];
    const LANDED = ['Gelandet. Ich bin überwältigt. Nicht.', 'Sanft wie ein Formular in Triplikat.', 'Der Planet ist ohnehin noch nicht fertig.',
        'Aufgesetzt. Applaus wäre unangebracht.', 'Ein Gehirn wie ein Planet. Und ich parke.'];
    const LAST = 'Das letzte Leben. Endlich ein Lichtblick.';
    const keys = {}, touch = new Map(); let kTap = false, s;   // touch: Finger-ID → { gas } oder { x0, a0 } (Kippen)

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const pick = a => a[Math.floor(Math.random() * a.length)];
    function terrain(A, n) {   // zackiges Gelände mit drei flachen Landeflächen, je eine pro Drittel
        const ws = [Math.max(24, 36 - n * 2), Math.max(18, 27 - n * 2), Math.max(13, 19 - n)];
        const reg = [0, 1, 2].sort(() => Math.random() - .5);
        s.pads = PADS.map((p, i) => { const w = ws[i], x1 = Math.round(reg[i] * 60 + 4 + Math.random() * (52 - w)); return { ...p, x1, x2: x1 + w, y: Math.round(190 + Math.random() * 55) }; }).sort((a, b) => a.x1 - b.x1);
        const pts = []; let x = 0, y = 205 + Math.random() * 40;
        const jag = to => { while (x < to) { pts.push({ x, y }); x += 5 + Math.random() * 7; y = clamp(y + (Math.random() - .5) * 60, 140, 258); } };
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
        s.n = n; terrain(A, n);
        s.g = 16 + Math.min(n, 6) * 1.5; s.fuel = s.fuel0 = Math.max(45, 100 - n * 9);
        s.x = 20 + Math.random() * (A.W - 40); s.y = 44; s.vx = (Math.random() - .5) * 30; s.vy = 0; s.ang = 0;
        s.state = 'play'; s.banner = 2; s.msg = 'BAUSTELLE ' + (n + 1); s.hold = 0; s.thrust = false; s.low = false;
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
                const cv = A.ctx().canvas, toX = e => { const r = cv.getBoundingClientRect(); return (e.clientX - r.left) / r.width * A.W; };
                cv.addEventListener('pointerdown', e => { const x = toX(e); touch.set(e.pointerId, x < A.W / 2 ? { gas: true } : { x0: x, a0: s.ang, x }); });
                cv.addEventListener('pointermove', e => { const f = touch.get(e.pointerId); if (f && !f.gas) f.x = toX(e); });
                const up = e => touch.delete(e.pointerId); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
            }
            s = { lives: 3, score: 0, parts: [], t: 0, hi: +(localStorage.getItem('marvin.magratheaHi') || 0) };
            level(A, 0); s.state = 'title';
        },
        update(A, dt) {
            const tap = A.input.tap || kTap; kTap = false;
            s.t += dt; s.banner = Math.max(0, s.banner - dt);
            s.parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 30 * dt; p.l -= dt; }); s.parts = s.parts.filter(p => p.l > 0);
            if (s.state === 'title') { if (tap) { s.state = 'play'; s.t = 0; } return; }
            if (s.state === 'over') { if (tap && s.t > 1) { this.init(A); s.state = 'play'; } return; }
            if (s.state === 'landed') { if (tap && s.t > 1.2) level(A, s.n + 1); return; }
            if (s.state === 'crashed') { if (tap && s.t > 1.2) { level(A, s.n); if (s.lives === 1) { s.msg = LAST; s.banner = 3; } } return; }
            if (A.paused) return;
            // Kippen: rechter Finger ziehen (vom Aufsetzpunkt aus), sonst Handy neigen; Pfeiltasten am Mac
            const fs = [...touch.values()], steer = fs.find(f => !f.gas), gx = Math.abs(A.input.gx || 0) > .15 ? A.input.gx : 0;
            const kd = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
            if (kd) s.ang = clamp(s.ang + kd * 2.4 * dt, -1.3, 1.3);
            else if (steer) s.ang = clamp(steer.a0 + (steer.x - steer.x0) / 35 * 1.3, -1.3, 1.3);
            else if (gx) s.ang += (gx * 1.3 - s.ang) * Math.min(1, dt * 8);
            s.thrust = (fs.some(f => f.gas) || keys.ArrowUp || keys[' ']) && s.fuel > 0;
            let ax = 0, ay = s.g;
            if (s.thrust) {
                ax = Math.sin(s.ang) * 44; ay -= Math.cos(s.ang) * 44; s.fuel = Math.max(0, s.fuel - 9 * dt);
                if ((s.hum = (s.hum || 0) - dt) < 0) { s.hum = .09; A.beep(55 + Math.random() * 20, .08, 'sawtooth'); }
                if (Math.random() < .5) s.parts.push({ x: s.x - Math.sin(s.ang) * 6, y: s.y + Math.cos(s.ang) * 6, vx: -Math.sin(s.ang) * 30 + (Math.random() - .5) * 14, vy: Math.cos(s.ang) * 30, l: .25 });
                if (!s.fuel) { s.msg = 'TANK LEER'; s.banner = 2; }
            }
            if (!s.low && s.fuel < s.fuel0 * .2) { s.low = true; s.msg = 'Treibstoff fast leer. Wie mein Lebenswille.'; s.banner = 2.5; A.beep(300, .1); }
            s.vx += ax * dt; s.vy += ay * dt; s.x += s.vx * dt; s.y += s.vy * dt;
            if (s.x < -5) s.x += A.W + 10; if (s.x > A.W + 5) s.x -= A.W + 10;   // links raus = rechts rein
            if (s.y < 10) { s.y = 10; s.vy = Math.max(0, s.vy); }
            const h = hull(s.ang);
            if (!h.some(p => p.y >= groundY(p.x))) return;
            // Bodenkontakt: sanft auf einer Landefläche = gelandet, sonst Absturz
            const [l, r] = h, pad = s.pads.find(p => l.x >= p.x1 && r.x <= p.x2);
            if (pad && Math.abs(s.vy) <= LIMIT.vy && Math.abs(s.vx) <= LIMIT.vx && Math.abs(s.ang) <= LIMIT.ang) {
                s.y = pad.y - BAR - 4.5; s.ang = 0; s.vx = s.vy = 0; s.state = 'landed'; s.t = 0; s.thrust = false;
                s.gain = pad.m * 50 + Math.round(s.fuel); s.score += s.gain; s.pad = pad; s.msg = pick(LANDED);
                A.beep(523, .1); A.beep(659, .12); A.beep(784, .2);
            } else {
                s.state = 'crashed'; s.t = 0; s.thrust = false; s.msg = pick(CRASH); A.beep(110, .5, 'sawtooth');
                for (let i = 0; i < 24; i++) s.parts.push({ x: s.x, y: s.y, vx: (Math.random() - .5) * 90, vy: -Math.random() * 70, l: .6 + Math.random() * .6 });
                if (--s.lives <= 0) { s.state = 'over'; if (s.score > s.hi) try { localStorage.setItem('marvin.magratheaHi', s.score); } catch (e) {} }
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
            // Gelände: Rauchglas-Füllung bis zum Daumenbereich, hauchdünne Kante, Landebalken liegen auf der Linie
            c.beginPath(); c.moveTo(0, ZONE); s.ground.forEach(p => c.lineTo(p.x, p.y)); c.lineTo(A.W, ZONE); c.closePath();
            c.fillStyle = 'rgba(255,178,92,.07)'; c.fill();
            c.shadowColor = A.GLOW; c.shadowBlur = 2; c.strokeStyle = C; c.lineWidth = .4; c.lineJoin = 'miter';
            c.beginPath(); s.ground.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke();
            s.pads.forEach(p => A.rect(p.x1, p.y - BAR, p.x2 - p.x1, BAR, C));
            c.shadowBlur = 0;
            A.rect(0, ZONE, A.W, .4, 'rgba(255,178,92,.35)');   // Daumenbereich: links Schub, rechts kippen
            A.rect(A.W / 2, ZONE + 10, .4, A.H - ZONE - 20, 'rgba(255,178,92,.15)');
            A.text('SCHUB', A.W / 4, ZONE + 30, 5, 'rgba(255,178,92,.35)'); A.text('◄ KIPPEN ►', A.W * .75, ZONE + 30, 5, 'rgba(255,178,92,.35)');
            s.pads.forEach(p => { const cx = (p.x1 + p.x2) / 2; A.text(p.name, cx, p.y + 9, 4, C); A.text('×' + p.m, cx, p.y + 16, 4, A.DIM); });
            if (s.state === 'title') {
                if (s.t % 1 < .6) A.text('TIPPEN', A.W / 2, 128, 7, C);
                A.text('Links halten = Schub · rechts ziehen = kippen', A.W / 2, ZONE + 46, 6, A.DIM, 'center', '300 Sora, sans-serif');
                return;
            }
            // Anzeigen: Treibstoff, Fallen, Seitwärts (blinkt, wenn zu schnell zum Landen)
            const warn = (bad) => bad && s.t % .4 < .2 ? 'rgba(255,178,92,.25)' : C;
            A.text('TANK', 8, 30, 5, C, 'left'); A.round(32, 25.5, 50, 5, 2, null, 'rgba(255,178,92,.6)'); A.rect(33, 26.5, 48 * s.fuel / s.fuel0, 3, C);
            if (s.state === 'play') {   // Tempo direkt neben der Kapsel, dort wo man hinschaut
                const right = s.x < A.W - 40, tx = right ? s.x + 9 : s.x - 9, al = right ? 'left' : 'right';
                A.text('↓' + Math.round(Math.max(0, s.vy)), tx, s.y - 1, 5, warn(s.vy > LIMIT.vy), al);
                A.text('↔' + Math.round(Math.abs(s.vx)), tx, s.y + 6, 5, warn(Math.abs(s.vx) > LIMIT.vx), al);
            }
            c.shadowColor = A.GLOW; c.shadowBlur = 3;
            s.parts.forEach(p => A.rect(Math.round(p.x), Math.round(p.y), 1, 1, C));
            if (s.state === 'play' || s.state === 'landed') {
                c.save(); c.translate(s.x, s.y); c.rotate(s.ang); c.fillStyle = C;
                SHIP.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === 'X') c.fillRect(i - 4.5, j - 4.5, 1, 1); });
                if (s.thrust) for (let i = 0; i < 3; i++) c.fillRect(-1 + Math.floor(Math.random() * 3), 5 + Math.random() * 5, 1, 1);
                c.restore();
            }
            c.shadowBlur = 0;
            for (let i = 0; i < s.lives - 1; i++) { c.save(); c.translate(A.W - 12 - i * 12, 28); c.scale(.7, .7); c.fillStyle = C; SHIP.forEach((r, j) => { for (let k = 0; k < r.length; k++) if (r[k] === 'X') c.fillRect(k - 4.5, j - 4.5, 1, 1); }); c.restore(); }
            if (s.state === 'landed') {
                A.text('GELANDET', A.W / 2, 60, 9, C); A.text(`${s.pad.name} ×${s.pad.m} · +${s.gain}`, A.W / 2, 76, 6, C);
                wrap(A, s.msg, 94, A.DIM); if (s.t > 1.2 && s.t % 1 < .6) A.text('TIPPEN', A.W / 2, 124, 7, C);
            }
            if (s.state === 'crashed') { wrap(A, s.msg, 70, C); if (s.t > 1.2 && s.t % 1 < .6) A.text('TIPPEN', A.W / 2, 106, 7, C); }
            if (s.state === 'over') { A.text('GAME OVER', A.W / 2, 70, 11, C); A.text('Wie erwartet.', A.W / 2, 90, 7, A.DIM, 'center', 'italic 300 Sora, sans-serif'); if (s.t > 1 && s.t % 1 < .6) A.text('NOCHMAL?', A.W / 2, 118, 7, C); }
            if (s.banner > 0 && s.state === 'play') wrap(A, s.msg, 56, `rgba(255,178,92,${Math.min(1, s.banner)})`);
            if (A.paused && s.state === 'play') A.text('PAUSE', A.W / 2, A.H / 2 - 40, 9, C);
        },
    };
    function wrap(A, msg, y, col) {   // Spruch in Zeilen, nie breiter als der Bildschirm (Großbuchstaben = Pixel-Schrift)
        const c = A.ctx(), f = msg === msg.toUpperCase() ? "'Press Start 2P', monospace" : 'italic 300 Sora, sans-serif', size = f[0] === "'" ? 6 : 7;
        c.font = f.replace(/(Sora|'Press)/, size + 'px $1'); const lines = [''];
        msg.split(' ').forEach(w => { const t = (lines.at(-1) + ' ' + w).trim(); if (c.measureText(t).width > A.W - 24 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; });
        lines.forEach((l, i) => A.text(l, A.W / 2, y + i * 10, size, col, 'center', f));
    }
})();
