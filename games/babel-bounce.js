// Babel Bounce – Spiel 1 (Ziegel-Genre, eigenes Design). Der Ball ist ein Babelfisch, die Ziegel ein Turm aus Sprachen.
const BabelBounce = (() => {
    const LEVELS = [   // # = Ziegel, = = harter Ziegel (2 Treffer), . = leer
        { name: 'HELLO WORLD', map: ['..########..', '.##########.', '############', '############', '.##########.'] },
        { name: 'TURM ZU BABEL', map: ['.....##.....', '....####....', '...######...', '..===##===..', '.##########.', '############'] },
        { name: '42', map: ['=..=..====..', '=..=.....=..', '====..====..', '...=..=.....', '...=..====..'] },
        { name: "DON'T PANIC", map: ['============', '#.#.#.#.#.#.', '.#.#.#.#.#.#', '############', '=..=..=..=..'] },
    ];
    const POWERS = {   // Buchstabe auf der Kapsel → Wirkung
        L: { name: 'LASER-PATCH', on: s => { s.laser = 8; } },
        M: { name: 'MULTITHREADING', on: s => { s.balls = s.balls.concat(s.balls.slice(0, 1).flatMap(b => [{ ...b, vx: -b.vx }, { ...b, vy: -Math.abs(b.vy), vx: b.vx * .5 }])); } },
        B: { name: 'BANDBREITE+', on: s => { s.wide = 10; } },
        '*': { name: 'EXTRA LEBEN', on: s => { s.lives++; } },
    };
    const QUIPS = ['Noch ein Turm. Wie originell.', 'Gehirn so groß wie ein Planet. Und ich spiele Ball.', 'Ich hab schon Schlimmeres zerstört.'];
    const BW = 14, BH = 7, TOP = 40;
    let s;

    function level(A, n) {
        const L = LEVELS[n % LEVELS.length]; s.bricks = [];
        L.map.forEach((row, r) => [...row].forEach((c, i) => { if (c !== '.') s.bricks.push({ x: 6 + i * BW, y: TOP + r * BH, hp: c === '=' ? 2 : 1 }); }));
        s.level = n; s.banner = 2; s.msg = L.name; serve(A);
    }
    function serve(A) { s.balls = [{ x: s.px, y: A.H - 34, vx: 0, vy: 0, stuck: true }]; s.laser = 0; s.wide = 0; }

    return {
        name: 'Babel Bounce',
        init(A) { s = { px: A.W / 2, lives: 3, score: 0, shots: [], caps: [], parts: [], state: 'title', t: 0, cool: 0 }; level(A, 0); },
        update(A, dt) {
            s.t += dt; s.banner = Math.max(0, s.banner - dt);
            if (s.state !== 'play') { if (A.input.tap) { if (s.state === 'over') this.init(A); s.state = 'play'; } return; }
            const pw = s.wide > 0 ? 44 : 28; s.wide = Math.max(0, s.wide - dt); s.laser = Math.max(0, s.laser - dt);
            s.px += (Math.max(pw / 2, Math.min(A.W - pw / 2, A.input.x)) - s.px) * Math.min(1, dt * 18); s.pw = pw;
            const py = A.H - 28, sp = 130 + s.level * 12;
            if (A.input.tap) s.balls.forEach(b => { if (b.stuck) { b.stuck = false; b.vx = sp * .45; b.vy = -sp; } });
            if (s.laser && (s.cool -= dt) < 0) { s.cool = .28; s.shots.push({ x: s.px - pw / 2 + 2, y: py }, { x: s.px + pw / 2 - 3, y: py }); A.beep(1400, .02); }
            s.shots.forEach(sh => sh.y -= 260 * dt);
            for (const b of s.balls) {
                if (b.stuck) { b.x = s.px; b.y = py - 4; continue; }
                b.x += b.vx * dt; b.y += b.vy * dt;
                if (b.x < 2 || b.x > A.W - 2) { b.vx *= -1; b.x = Math.max(2, Math.min(A.W - 2, b.x)); A.beep(220, .02); }
                if (b.y < 14) { b.vy = Math.abs(b.vy); A.beep(220, .02); }
                if (b.vy > 0 && b.y > py - 2 && b.y < py + 4 && Math.abs(b.x - s.px) < pw / 2 + 2) {   // Winkel je nach Trefferstelle
                    const k = (b.x - s.px) / (pw / 2), v = Math.hypot(b.vx, b.vy);
                    b.vx = v * Math.sin(k * 1.05); b.vy = -v * Math.cos(k * 1.05); A.beep(330, .03);
                }
                const br = s.bricks.find(k => b.x > k.x - 1 && b.x < k.x + BW && b.y > k.y - 1 && b.y < k.y + BH);
                if (br) { hit(A, br); const cx = br.x + BW / 2, cy = br.y + BH / 2; if (Math.abs(b.x - cx) / BW > Math.abs(b.y - cy) / BH) b.vx *= -1; else b.vy *= -1; }
            }
            s.shots = s.shots.filter(sh => { const br = s.bricks.find(k => sh.x > k.x && sh.x < k.x + BW && sh.y > k.y && sh.y < k.y + BH); if (br) hit(A, br); return !br && sh.y > 0; });
            s.balls = s.balls.filter(b => b.y < A.H + 4);
            s.caps.forEach(c => c.y += 45 * dt);
            s.caps = s.caps.filter(c => {
                if (c.y > py - 4 && c.y < py + 6 && Math.abs(c.x - s.px) < s.pw / 2 + 5) { POWERS[c.k].on(s); s.msg = POWERS[c.k].name; s.banner = 1.6; A.beep(880, .08); A.beep(1320, .1); return false; }
                return c.y < A.H;
            });
            s.parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.l -= dt; }); s.parts = s.parts.filter(p => p.l > 0);
            if (!s.balls.length) {
                if (--s.lives <= 0) { s.state = 'over'; A.beep(110, .6, 'sawtooth'); }
                else { s.msg = QUIPS[s.lives % QUIPS.length]; s.banner = 2; serve(A); A.beep(160, .3); }
            }
            if (!s.bricks.length) { s.score += 420; level(A, s.level + 1); A.beep(523, .1); A.beep(784, .15); }
        },
        draw(A) {
            A.text(String(s.score).padStart(5, '0'), 6, 10, 6, A.FG, 'left');
            for (let i = 0; i < s.lives; i++) A.rect(A.W - 10 - i * 7, 5, 5, 4);
            A.rect(0, 13, A.W, 1, A.DIM);
            s.bricks.forEach(k => { A.rect(k.x, k.y, BW - 1, BH - 1, k.hp > 1 ? A.FG : A.DIM); if (k.hp > 1) A.rect(k.x + 2, k.y + 2, BW - 5, BH - 5, '#0B0806'); });
            s.caps.forEach(c => { A.rect(c.x - 6, c.y - 4, 12, 8); A.text(c.k, c.x, c.y + 3, 6, '#0B0806'); });
            s.shots.forEach(sh => A.rect(sh.x, sh.y, 1, 4));
            s.parts.forEach(p => A.rect(p.x, p.y, 1, 1));
            if (s.state === 'play') {
                const py = A.H - 28; A.rect(s.px - s.pw / 2, py, s.pw, 3); if (s.laser) { A.rect(s.px - s.pw / 2, py - 2, 2, 2); A.rect(s.px + s.pw / 2 - 2, py - 2, 2, 2); }
                s.balls.forEach(b => fish(A, b));
            }
            if (s.banner > 0 && s.state === 'play') A.text(s.msg, A.W / 2, A.H * .62, 6, `rgba(255,243,230,${Math.min(1, s.banner)})`);
            if (s.state === 'title') { A.text('BABEL', A.W / 2, 150, 14); A.text('BOUNCE', A.W / 2, 170, 14); if (s.t % 1 < .6) A.text('TIPPEN', A.W / 2, 220, 7); A.text('Finger ziehen = Schläger', A.W / 2, 250, 5, A.DIM); }
            if (s.state === 'over') { A.text('GAME OVER', A.W / 2, 150, 11); A.text('Wie erwartet.', A.W / 2, 172, 6, A.DIM); A.text(String(s.score), A.W / 2, 196, 8); if (s.t % 1 < .6) A.text('NOCHMAL?', A.W / 2, 230, 7); }
        },
    };
    function fish(A, b) {   // Babelfisch: 4×3 Körper + Schwanzflosse gegen die Flugrichtung
        const d = b.vx < 0 ? 1 : -1;
        A.rect(b.x - 2, b.y - 1, 4, 3); A.rect(b.x + d * 3, b.y - 2, 1, 1); A.rect(b.x + d * 3, b.y + 1, 1, 1); A.rect(b.x + d * 2, b.y, 1, 1);
    }
    function hit(A, k) {
        if (--k.hp > 0) { A.beep(500, .03); return; }
        s.bricks.splice(s.bricks.indexOf(k), 1); s.score += 42; A.beep(660 + Math.random() * 200, .03);
        for (let i = 0; i < 6; i++) s.parts.push({ x: k.x + BW / 2, y: k.y + BH / 2, vx: (Math.random() - .5) * 80, vy: (Math.random() - .8) * 60, l: .5 });
        if (Math.random() < .14) { const ks = Object.keys(POWERS), r = Math.random(); s.caps.push({ x: k.x + BW / 2, y: k.y, k: r < .05 ? '*' : ks[Math.floor(Math.random() * 3)] }); }
    }
})();
