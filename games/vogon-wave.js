// Vogon Wave – Spiel 2 (Abwehr-Genre, eigenes Design). Pixel, einfarbig Bernstein. Vogonen schießen mit Gedichten,
// Deckung sind A38-Aktenstapel. Marvin-Energie: Finger halten = schießen (Energie sinkt), loslassen = aufladen.
const VogonWave = (() => {
    const C = '#FFB25C';
    const SPR = {   // eigene Figuren, je 2 Bilder (Watschelschritt)
        a: [['..XXXXXXX..', '.XXXXXXXXX.', 'XX.XXXXX.XX', 'XXXXXXXXXXX', 'XX.......XX', '.XXXXXXXXX.', '.X.X...X.X.'],
            ['..XXXXXXX..', '.XXXXXXXXX.', 'XX.XXXXX.XX', 'XXXXXXXXXXX', 'XX.......XX', '.XXXXXXXXX.', 'X.X.....X.X']],
        b: [['...XXXXX...', '.XXXXXXXXX.', 'XXX.XXX.XXX', 'XXXXXXXXXXX', 'X.XXXXXXX.X', 'X..X...X..X', '..XX...XX..'],
            ['...XXXXX...', '.XXXXXXXXX.', 'XXX.XXX.XXX', 'XXXXXXXXXXX', 'X.XXXXXXX.X', '.X.X...X.X.', 'XX.......XX']],
        c: [['....XXX....', '..XXXXXXX..', '.XX.XXX.XX.', '.XXXXXXXXX.', '..X.XXX.X..', '.X..X.X..X.', 'X...X.X...X'],   // Formular-Vogon mit Stempelarmen
            ['....XXX....', '..XXXXXXX..', '.XX.XXX.XX.', '.XXXXXXXXX.', 'X.X.XXX.X.X', '.X..X.X..X.', '....X.X....']],
    };
    const BOSS = ['....XXXXX....', '..XXXXXXXXX..', '.XXXXXXXXXXX.', 'XX.X.XXX.X.XX', 'XXXXXXXXXXXXX', 'XXX.......XXX', '.X.X.X.X.X.X.'];
    const SHIP = ['......X......', '.....XXX.....', '..X.XX.XX.X..', '.XXXX.X.XXXX.', 'XXXXXXXXXXXXX', 'XX.XX...XX.XX'];
    const POEM = ['XXX', 'X.X', 'XXX', '.X.', '.X.'];
    const LINES = ['O FRETTCHEN', 'GRÜNSCHLEIMIG', 'MEIN HERZ, EIN FORMULAR', 'GEFALTET IN TRIPLIKAT', 'DU BLUBBERNDES DING'];
    const QUIPS = ['Getroffen. Von einem Gedicht. Tiefer kann man nicht sinken.', 'Vogonen-Lyrik. Schlimmer als ich dachte. Und ich dachte schlimm.',
        'Ich hätte ausweichen können. Wozu eigentlich?', 'Der Schmerz ist erträglich. Der Reim nicht.'];
    const POEMS = [   // Marvins Siegesgedichte (eigene Verse, bewusst schlecht)
        ['Die Welle fiel, der Himmel leer.', 'Ich freu mich nicht. Nicht wirklich sehr.'],
        ['Oh Vogon, grün und aufgebläht,', 'dein Vers war schlimm. Dein Ende spät.'],
        ['Formular A38', 'hat mehr als ihr gelacht.'],
        ['Ein Sieg, so groß wie ein Planet.', 'Und keiner, der mich je versteht.'],
        ['Ich reime nicht. Ich hab gesiegt.', 'Das ist das Höchste, was man kriegt.']];
    const LAST = 'Das letzte Leben. Endlich ein Lichtblick.';
    const ROWS = ['c', 'a', 'a', 'b', 'b'], PTS = { c: 30, a: 20, b: 10 }, COLS = 8, DX = 19, DY = 15, PY = 246, GROUND = 262;
    let s;

    const spr = (A, rows, x, y) => { x = Math.round(x); y = Math.round(y); rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === 'X') A.rect(x + i, y + j, 1, 1, C); }); };
    function wave(A, n) {
        s.vog = []; ROWS.forEach((k, r) => { for (let i = 0; i < COLS; i++) s.vog.push({ k, x: 14 + i * DX, y: 40 + Math.min(n, 4) * 6 + r * DY }); });
        s.shields = [32, 90, 148].map(cx => ({ x: cx - 11, y: 206, px: Array.from({ length: 10 }, (_, j) => Array.from({ length: 22 }, (_, i) => !(j > 6 && i > 6 && i < 15))) }));
        s.dir = 1; s.step = 0; s.frame = 0; s.n = n; s.bombs = []; s.shot = []; s.banner = 2; s.msg = 'WELLE ' + (n + 1);
    }
    function shieldHit(x, y) {
        for (const sh of s.shields) {
            const i = Math.floor(x - sh.x), j = Math.floor(y - sh.y);
            if (i >= 0 && i < 22 && j >= 0 && j < 10 && sh.px[j][i]) {
                for (let dj = -1; dj <= 1; dj++) for (let di = -2; di <= 2; di++) if (sh.px[j + dj] && Math.random() < .75) sh.px[j + dj][i + di] = false;
                return true;
            }
        }
        return false;
    }

    return {
        name: 'Vogon Wave',
        wave: (A, n) => wave(A, n),
        init(A) { s = { px: A.W / 2, lives: 3, score: 0, energy: 1, cool: 0, boss: null, bossT: 12, parts: [], state: 'title', t: 0, hi: +(localStorage.getItem('marvin.vogonHi') || 0) }; wave(A, 0); },
        update(A, dt) {
            s.t += dt; s.banner = Math.max(0, s.banner - dt);
            if (A.input.tap) { s.ax = A.input.x; s.sx = s.px; }   // relativ steuern: Bezugspunkt bei jedem Antippen, auch im Titel/Spruch
            if (s.state === 'win') { s.parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt; }); s.parts = s.parts.filter(p => p.l > 0); if (s.t > 6 || (s.t > 1.5 && A.input.tap)) { s.state = 'play'; wave(A, s.n + 1); } return; }   // Siegespause
            if (s.state !== 'play') { if (A.input.tap) { if (s.state === 'over') { this.init(A); s.ax = A.input.x; s.sx = s.px; } s.state = 'play'; s.banner = 2; } return; }
            if (A.paused) return;
            if (s.hold > 0) { s.hold -= dt; return; }
            if (A.input.tap) s.cool = 0;
            if (A.input.down || A.input.tap) s.px = Math.max(8, Math.min(A.W - 8, s.sx + (A.input.x - s.ax) * 1.3));
            // Marvin-Energie
            if (A.input.tap || (A.input.down && VogonWave.auto)) { const c = A.input.tap ? .06 : .1; if ((s.cool -= dt) < 0 && s.energy >= c) { s.cool = .2; s.energy -= c; s.shot.push({ x: s.px, y: PY - 2 }); A.beep(1200, .03); } }
            else s.energy = Math.min(1, s.energy + dt * .8);
            s.shot.forEach(b => b.y -= 230 * dt);
            // Vogonen marschieren: je weniger, desto schneller
            s.step -= dt;
            if (s.step < 0) {
                s.step = .05 + .55 * s.vog.length / (ROWS.length * COLS) - Math.min(s.n, 5) * .03; s.frame ^= 1; A.beep(s.frame ? 70 : 60, .06, 'triangle');
                const edge = s.vog.some(v => (s.dir > 0 && v.x + 11 >= A.W - 3) || (s.dir < 0 && v.x <= 3));
                if (edge) { s.dir *= -1; s.vog.forEach(v => v.y += 5); } else s.vog.forEach(v => v.x += 2 * s.dir);
            }
            // Gedichte fallen (nur unterste Vogonen je Spalte)
            if (s.vog.length && Math.random() < dt * (.8 + s.n * .25)) {
                const low = Object.values(s.vog.reduce((m, v) => { const c = Math.round(v.x / DX); if (!m[c] || m[c].y < v.y) m[c] = v; return m; }, {}));
                const v = low[Math.floor(Math.random() * low.length)]; s.bombs.push({ x: v.x + 5, y: v.y + 7 });
                if (Math.random() < .12 && !s.banner) { s.msg = LINES[Math.floor(Math.random() * LINES.length)]; s.banner = 1.2; }
            }
            s.bombs.forEach(b => b.y += (55 + s.n * 6) * dt);
            // Kommandant
            if (!s.boss && (s.bossT -= dt) < 0) { s.boss = { x: s.frame ? -14 : A.W, d: s.frame ? 1 : -1 }; s.bossT = 14 + Math.random() * 8; }
            if (s.boss) { s.boss.x += s.boss.d * 35 * dt; if (Math.sin(s.t * 20) > .9) A.beep(900, .02, 'triangle'); if (s.boss.x < -16 || s.boss.x > A.W + 2) s.boss = null; }
            // Treffer: eigene Schüsse
            s.shot = s.shot.filter(b => {
                if (b.y < 26 || shieldHit(b.x, b.y)) return false;
                const v = s.vog.find(v => b.x >= v.x && b.x <= v.x + 11 && b.y >= v.y && b.y <= v.y + 7);
                if (v) { s.vog.splice(s.vog.indexOf(v), 1); s.score += PTS[v.k]; boom(v.x + 5, v.y + 3); A.beep(400 + Math.random() * 200, .05, 'sawtooth'); return false; }
                if (s.boss && b.x >= s.boss.x && b.x <= s.boss.x + 13 && b.y >= 28 && b.y <= 35) { const p = [42, 84, 420][Math.floor(Math.random() * 3)]; s.score += p; s.msg = p + ' PUNKTE'; s.banner = 1.4; boom(s.boss.x + 6, 31); s.boss = null; A.beep(880, .08); A.beep(1320, .12); return false; }
                return true;
            });
            // Treffer: Gedichte
            s.bombs = s.bombs.filter(b => {
                if (b.y > GROUND || shieldHit(b.x + 1, b.y + 4)) return false;
                if (b.y + 5 >= PY && b.y <= PY + 6 && Math.abs(b.x + 1 - s.px) < 7) { hurt(A); return false; }
                return true;
            });
            s.vog.forEach(v => { if (v.y + 7 >= 206) s.shields.forEach(sh => { for (let j = 0; j < 10; j++) for (let i = 0; i < 22; i++) if (sh.x + i >= v.x && sh.x + i <= v.x + 11 && sh.y + j <= v.y + 7) sh.px[j][i] = false; }); });
            if (s.vog.some(v => v.y + 7 >= PY)) { s.lives = 0; over(A); }
            s.parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt; }); s.parts = s.parts.filter(p => p.l > 0);
            if (!s.vog.length && s.state === 'play') { s.score += 420; A.beep(523, .1); A.beep(659, .12); A.beep(784, .2); s.state = 'win'; s.t = 0; s.poem = POEMS[s.n % POEMS.length]; }
        },
        draw(A) {
            A.text(String(s.score).padStart(4, '0'), 8, 18, 8, C, 'left'); A.text('HI ' + Math.max(s.hi, s.score), A.W - 8, 18, 6, C, 'right');
            if (s.state === 'title') {
                A.text('VOGON', A.W / 2, 110, 14, C); A.text('WAVE', A.W / 2, 132, 14, C);
                [['c', 30], ['a', 20], ['b', 10]].forEach(([k, p], i) => { spr(A, SPR[k][Math.floor(s.t * 2) & 1], 58, 160 + i * 14); A.text('= ' + p, 76, 167 + i * 14, 6, C, 'left'); });
                spr(A, BOSS, 57, 202); A.text('= ???', 76, 208, 6, C, 'left');
                if (s.t % 1 < .6) A.text('TIPPEN', A.W / 2, 240, 7, C);
                A.text('Irgendwo ziehen = fliegen · Tippen/Halten = schießen', A.W / 2, 262, 6, A.DIM, 'center', '300 Sora, sans-serif');
                return;
            }
            if (s.state === 'over') { A.text('GAME OVER', A.W / 2, 120, 11, C); A.text('Wie erwartet.', A.W / 2, 142, 7, A.DIM, 'center', 'italic 300 Sora, sans-serif'); if (s.t % 1 < .6) A.text('NOCHMAL?', A.W / 2, 185, 7, C); return; }
            if (s.state === 'win') {
                A.text('WELLE ' + (s.n + 1), A.W / 2, 80, 9, C); A.text('GESCHAFFT', A.W / 2, 96, 9, C); A.text('+420', A.W / 2, 116, 7, C);
                s.poem.forEach((l, i) => A.text(l, A.W / 2, 150 + i * 12, 7, `rgba(255,178,92,${Math.min(1, Math.max(0, s.t * 1.5 - i * .6))})`, 'center', 'italic 300 Sora, sans-serif'));
                A.text('– Marvin', A.W / 2, 150 + s.poem.length * 12 + 6, 6, A.DIM, 'center', '300 Sora, sans-serif');
                if (s.t > 1.5 && s.t % 1 < .6) A.text('TIPPEN', A.W / 2, 196, 7, C);
            } else {
            if (s.boss) spr(A, BOSS, s.boss.x, 28);
            }
            s.vog.forEach(v => spr(A, SPR[v.k][s.frame], v.x, v.y));
            s.shields.forEach((sh, k) => { sh.px.forEach((r, j) => r.forEach((on, i) => on && A.rect(sh.x + i, sh.y + j, 1, 1, C))); A.text('A38', sh.x + 11, 225, 4, C); });
            s.bombs.forEach(b => spr(A, POEM, b.x, b.y));
            s.shot.forEach(b => A.rect(Math.round(b.x), Math.round(b.y), 1, 4, C));
            s.parts.forEach(p => A.rect(Math.round(p.x), Math.round(p.y), 1, 1, C));
            if (s.state !== 'over' && !(s.hold > 0 && s.t % .3 < .15)) spr(A, SHIP, s.px - 6, PY);
            A.rect(0, GROUND, A.W, 1, C);
            for (let i = 0; i < s.lives - 1; i++) spr(A, SHIP, 6 + i * 16, GROUND + 5);
            A.text('ENERGIE', 112, GROUND + 10, 4, C, 'left');
            for (let i = 0; i < 10; i++) if (i < Math.floor(s.energy * 10 + .001)) A.rect(112 + i * 6, GROUND + 13, 4, 4, C); else { A.rect(112 + i * 6, GROUND + 13, 4, 1, C); A.rect(112 + i * 6, GROUND + 16, 4, 1, C); }
            if (s.banner > 0 && s.state === 'play') wrap(A, s.msg, 170, `rgba(255,178,92,${Math.min(1, s.banner)})`);
            if (A.paused && s.state === 'play') A.text('PAUSE', A.W / 2, A.H / 2, 9, C);
        },
    };
    function boom(x, y) { for (let i = 0; i < 8; i++) s.parts.push({ x, y, vx: (Math.random() - .5) * 70, vy: (Math.random() - .5) * 70, l: .35 }); }
    function hurt(A) {
        boom(s.px, PY + 3); A.beep(140, .35, 'sawtooth'); s.bombs = [];
        if (--s.lives <= 0) return over(A);
        s.msg = s.lives === 1 ? LAST : QUIPS[Math.floor(Math.random() * QUIPS.length)]; s.banner = 3.2; s.hold = 2.2; s.energy = 1;
    }
    function over(A) { s.state = 'over'; s.t = 0; A.beep(110, .6, 'sawtooth'); if (s.score > s.hi) try { localStorage.setItem('marvin.vogonHi', s.score); } catch (e) {} }
    function wrap(A, msg, y, col) {
        const c = A.ctx(), f = msg === msg.toUpperCase() ? "'Press Start 2P', monospace" : 'italic 300 Sora, sans-serif', size = f[0] === "'" ? 6 : 7;
        c.font = f.replace(/(Sora|'Press)/, size + 'px $1'); const lines = [''];
        msg.split(' ').forEach(w => { const t = (lines.at(-1) + ' ' + w).trim(); if (c.measureText(t).width > A.W - 24 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; });
        lines.forEach((l, i) => A.text(l, A.W / 2, y + i * 10, size, col, 'center', f));
    }
})();
