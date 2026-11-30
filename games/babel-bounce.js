// Babel Bounce – Spiel 1 (Ziegel-Genre, eigenes Design). Extras fallen als Babelfische, die Ziegel sind ein Turm aus Sprachen.
const BabelBounce = (() => {
    const LEVELS = [   // # = Ziegel, = = harter Ziegel (2 Treffer), X = Firewall (unzerstörbar), . = leer
        { name: 'HELLO WORLD', map: ['..########..', '.##########.', '############', '############', '.##########.'] },
        { name: 'TURM ZU BABEL', map: ['.....##.....', '....####....', '...######...', '..===##===..', '.##########.', '############'] },
        { name: '42', map: ['=..=..====..', '=..=.....=..', '====..====..', '...=..=.....', '...=..====..'] },
        { name: "DON'T PANIC", map: ['============', '#.#.#.#.#.#.', '.#.#.#.#.#.#', '############', '=..=..=..=..'] },
        { name: 'HINTERTÜR', map: ['############', '############', '=====..=====', '#####..#####', '#####..#####', 'XXXX....XXXX'] },
        { name: 'FIREWALL', map: ['#.#.#..#.#.#', '############', '=##########=', 'XXXXX..XXXXX', '............', '..##....##..'] },
        { name: 'VOGONEN-POESIE', map: ['============', '#..........#', '#.########.#', '#.#=====.#.#', '#.########.#', 'XXXXXX..XXXX'] },
        { name: 'DAS ENDE DES UNIVERSUMS', map: ['=#=#=#=#=#=#', '#=#=#=#=#=#=', '############', 'X..X####X..X', '############', '.XX......XX.'] },
    ];
    const POWERS = {   // Buchstabe auf der Kapsel → Wirkung
        L: { name: 'LASER-PATCH', on: s => { s.laser = 8; } },
        M: { name: 'MULTITHREADING', on: s => { s.balls = s.balls.concat(s.balls.slice(0, 1).flatMap(b => [{ ...b, vx: -b.vx }, { ...b, vy: -Math.abs(b.vy), vx: b.vx * .5 }])); } },
        B: { name: 'BANDBREITE+', on: s => { s.wide = 10; } },
        '*': { name: 'EXTRA LEBEN', on: s => { s.lives++; } },
    };
    const QUIPS = [
        'Gehirn so groß wie ein Planet. Und ich spiele Ball.', 'Das war vorhersehbar. Für mich jedenfalls.', 'Der Ball ist weg. Wie meine Lebensfreude.',
        'Noch ein Leben. Als ob eines nicht schon genug wäre.', 'Ich hätte ihn erwischt. Mich fragt aber keiner.'];
    const LAST = 'Das letzte Leben. Endlich ein Lichtblick.';
    const BW = 14.5, BH = 7.5, TOP = 50;
    const FISH = new Path2D('M7 17Q2 17 3 24Q4 28 6 29M33 17Q38 17 37 24Q36 28 34 29M15 10Q11 4 13 3Q20 6 27 3Q29 4 25 10M33.5 26A13.5 16.5 0 1 1 6.5 26A13.5 16.5 0 1 1 33.5 26M17 42Q15 47 18 47Q20 45 22 47Q25 47 23 42');   // Armins Skizze, Kopf unten
    let s;

    function level(A, n) {
        const L = LEVELS[n % LEVELS.length]; s.bricks = [];
        L.map.forEach((row, r) => [...row].forEach((c, i) => { if (c !== '.') s.bricks.push({ x: 3 + i * BW, y: TOP + r * BH, hp: c === '=' ? 2 : c === 'X' ? Infinity : 1 }); }));
        s.level = n; s.banner = 2; s.msg = L.name; if (s.shots.length) { s.msg = 'ÜBERLADUNG'; s.banner = 1.6; } serve(A);
    }
    function serve(A) { s.balls = [{ x: s.px, y: A.H - 48, vx: 0, vy: 0, stuck: true }]; s.laser = 0; s.wide = 0; }

    return {
        name: 'Babel Bounce',
        level: (A, n) => level(A, n),   // Vorschau/Test: direkt in Level n springen
        init(A) { s = { px: A.W / 2, lives: 3, score: 0, shots: [], caps: [], parts: [], state: 'title', t: 0, cool: 0 }; level(A, 0); },
        update(A, dt) {
            s.t += dt; s.banner = Math.max(0, s.banner - dt);
            if (s.state !== 'play') { if (A.input.tap) { if (s.state === 'over') this.init(A); s.state = 'play'; } return; }
            if (A.paused) return;
            if (s.hold > 0) { s.hold -= dt; return; }   // Marvins Spruch: Spiel steht kurz
            const pw = s.wide > 0 ? 66 : 46; s.wide = Math.max(0, s.wide - dt); s.laser = Math.max(0, s.laser - dt);
            s.px += (Math.max(pw / 2, Math.min(A.W - pw / 2, A.input.x)) - s.px) * Math.min(1, dt * 18); s.pw = pw;
            const py = A.H - 44, sp = 130 + s.level * 12;
            if (A.input.tap) s.balls.forEach(b => { if (b.stuck) { b.stuck = false; b.vx = sp * .45; b.vy = -sp; } });
            if (s.laser && (s.cool -= dt) < 0) { s.cool = .28; s.shots.push({ x: s.px - pw / 2 + 9, y: py }, { x: s.px + pw / 2 - 9, y: py }); A.beep(1400, .02); }
            s.shots.forEach(sh => sh.y -= 260 * dt);
            for (const b of s.balls) {
                if (b.stuck) { b.x = s.px; b.y = py - 4; continue; }
                b.x += b.vx * dt; b.y += b.vy * dt;
                if (b.x < 2 || b.x > A.W - 2) { b.vx *= -1; b.x = Math.max(2, Math.min(A.W - 2, b.x)); A.beep(220, .02); }
                if (b.y < 30) { b.vy = Math.abs(b.vy); A.beep(220, .02); }
                if (b.vy > 0 && b.y > py - 3 && b.y < py + 5 && Math.abs(b.x - s.px) < pw / 2 + 2) {   // Winkel je nach Trefferstelle
                    const k = (b.x - s.px) / (pw / 2), v = Math.hypot(b.vx, b.vy);
                    b.vx = v * Math.sin(k * 1.05); b.vy = -v * Math.cos(k * 1.05); A.beep(330, .03);
                }
                const br = s.bricks.find(k => b.x > k.x - 1 && b.x < k.x + BW && b.y > k.y - 1 && b.y < k.y + BH);
                if (br && br.hp === Infinity && !b.leak && Math.random() < .06) { b.leak = br; s.msg = 'SICHERHEITSLECK'; s.banner = 1.4; A.beep(90, .2, 'sawtooth'); }   // seltener, gewollter Gag
                if (br && br !== b.leak) {
                    hit(A, br);
                    const px = b.x - b.vx * dt;   // Seite aus der Position vor diesem Schritt: kam er von links/rechts → waagrecht abprallen, sonst senkrecht
                    if (px <= br.x - 1 || px >= br.x + BW) { b.vx *= -1; b.x = px; } else { b.vy *= -1; b.y += b.vy * dt; }
                }
                if (b.leak && !br) b.leak = null;
            }
            s.shots = s.shots.filter(sh => { const br = s.bricks.find(k => sh.x > k.x && sh.x < k.x + BW && sh.y > k.y && sh.y < k.y + BH); if (br) hit(A, br); return !br && sh.y > 0; });
            s.balls = s.balls.filter(b => b.y < A.H + 4);
            s.caps.forEach(c => { c.y += 40 * dt; c.t = (c.t || 0) + dt; });
            s.caps = s.caps.filter(c => {
                if (c.y > py - 7 && c.y < py + 7 && Math.abs(c.x - s.px) < s.pw / 2 + 8) { POWERS[c.k].on(s); s.msg = POWERS[c.k].name; s.banner = 1.6; A.beep(880, .08); A.beep(1320, .1); return false; }
                return c.y < A.H;
            });
            s.parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.l -= dt; }); s.parts = s.parts.filter(p => p.l > 0);
            if (!s.balls.length) {
                if (--s.lives <= 0) { s.state = 'over'; A.beep(110, .6, 'sawtooth'); }
                else { s.msg = s.lives === 1 ? LAST : QUIPS[Math.floor(Math.random() * QUIPS.length)]; s.banner = 3.2; s.hold = 2.2; serve(A); A.beep(160, .3); }
            }
            if (!s.bricks.some(k => k.hp !== Infinity)) { s.score += 420; level(A, s.level + 1); A.beep(523, .1); A.beep(784, .15); }
        },
        draw(A) {
            const c = A.ctx(), py = A.H - 44;
            A.text(String(s.score).padStart(6, '0'), 10, 20, 7, A.FG, 'left');
            for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(A.W - 12 - (2 - i) * 7, 17, 2.2, 0, 7); c.fillStyle = A.FG; c.strokeStyle = A.FG; c.lineWidth = .6; i < s.lives ? c.fill() : c.stroke(); }
            A.text(`LEVEL ${s.level + 1} · ${LEVELS[s.level % LEVELS.length].name}`, A.W / 2, 37, 4, 'rgba(255,243,230,.5)');
            s.bricks.forEach(k => k.hp === Infinity
                ? (A.round(k.x, k.y, BW - 1.5, BH - 1.5, 1.5, 'rgba(255,243,230,.16)', 'rgba(255,243,230,.45)'), A.rect(k.x + 2, k.y + BH / 2 - 1, BW - 5.5, .6, 'rgba(255,243,230,.45)'))
                : k.hp > 1
                ? A.round(k.x, k.y, BW - 1.5, BH - 1.5, 1.5, 'rgba(255,190,120,.28)', 'rgba(255,208,154,.55)')
                : A.round(k.x, k.y, BW - 1.5, BH - 1.5, 1.5, 'rgba(255,255,255,.06)', 'rgba(255,243,230,.18)'));
            s.caps.forEach(k => fish(A, k));
            c.shadowColor = A.GLOW; c.shadowBlur = 4;
            s.shots.forEach(sh => A.round(sh.x - .5, sh.y, 1, 5, .5, A.FG));
            s.parts.forEach(p => A.rect(p.x, p.y, 1, 1, A.CHAMP));
            if (s.state === 'play') {
                if (s.laser) { A.round(s.px - s.pw / 2 + 7.5, py - 3, 3, 4, .8, '#FFD09A'); A.round(s.px + s.pw / 2 - 10.5, py - 3, 3, 4, .8, '#FFD09A'); }
                const gr = c.createLinearGradient(0, py, 0, py + 8); gr.addColorStop(0, 'rgba(255,208,154,.55)'); gr.addColorStop(1, 'rgba(255,150,60,.25)');
                c.shadowBlur = 9; A.round(s.px - s.pw / 2, py, s.pw, 8, 4, gr, 'rgba(255,208,154,.8)');
                c.shadowBlur = 7; s.balls.forEach(b => { c.beginPath(); c.arc(b.x, b.y, 3, 0, 7); c.fillStyle = A.EYE; c.fill(); });
            }
            c.shadowBlur = 0;
            if (s.banner > 0 && s.state === 'play') wrap(A, s.msg, A.H * .6, `rgba(201,168,136,${Math.min(1, s.banner)})`);
            if (A.paused && s.state === 'play') A.text('PAUSE', A.W / 2, A.H / 2, 9);
            if (s.state === 'title') { A.text('BABEL', A.W / 2, 150, 14); A.text('BOUNCE', A.W / 2, 172, 14); if (s.t % 1 < .6) A.text('TIPPEN', A.W / 2, 220, 7); A.text('Finger ziehen = Schläger', A.W / 2, 245, 6, A.DIM, 'center', '300 Sora, sans-serif'); }
            if (s.state === 'over') { A.text('GAME OVER', A.W / 2, 150, 11); A.text('Wie erwartet.', A.W / 2, 172, 7, A.DIM, 'center', 'italic 300 Sora, sans-serif'); A.text(String(s.score), A.W / 2, 196, 8); if (s.t % 1 < .6) A.text('NOCHMAL?', A.W / 2, 230, 7); }
        },
    };
    function fish(A, k) {   // Babelfisch quer, nur Umrandung, Buchstabe rechts unten, schwimmt leicht wellig
        const c = A.ctx(); c.save();
        c.translate(k.x + Math.sin(k.t * 4) * 1.5, k.y); c.scale(.32, .32); c.translate(-25, -26);
        c.save(); c.translate(25, 26); c.rotate(Math.PI / 2); c.translate(-20, -26);   // Kopf nach links
        c.strokeStyle = A.CHAMP; c.lineWidth = 1.3; c.lineJoin = c.lineCap = 'round'; c.stroke(FISH);
        c.beginPath(); c.arc(14, 34, 1.7, 0, 7); c.fillStyle = A.CHAMP; c.fill(); c.restore();
        A.text(k.k, 30, 35, 8, A.CHAMP); c.restore();
    }
    function wrap(A, msg, y, col) {   // Spruch in Zeilen, nie breiter als der Bildschirm
        const c = A.ctx(), f = 'italic 300 Sora, sans-serif'; c.font = f.replace('Sora', '7px Sora');
        const lines = [''];
        msg.split(' ').forEach(w => { const t = (lines.at(-1) + ' ' + w).trim(); if (c.measureText(t).width > A.W - 24 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; });
        lines.forEach((l, i) => A.text(l, A.W / 2, y + i * 10, 7, col, 'center', f));
    }
    function hit(A, k) {
        if (--k.hp > 0) { A.beep(500, .03); return; }
        s.bricks.splice(s.bricks.indexOf(k), 1); s.score += 42; A.beep(660 + Math.random() * 200, .03);
        for (let i = 0; i < 6; i++) s.parts.push({ x: k.x + BW / 2, y: k.y + BH / 2, vx: (Math.random() - .5) * 80, vy: (Math.random() - .8) * 60, l: .5 });
        if (Math.random() < .14) { const ks = Object.keys(POWERS), r = Math.random(); s.caps.push({ x: k.x + BW / 2, y: k.y, k: r < .05 ? '*' : ks[Math.floor(Math.random() * 3)] }); }
    }
})();
