// Marvin Arcade – gemeinsamer Rahmen für alle Easter-Egg-Spiele (Canvas, Pixel, Eingabe, Ton, Schleife).
// Ein Spiel = Objekt { name, init(A), update(A, dt), draw(A) }. Start: Arcade.run(spiel, canvas).
const Arcade = (() => {
    const W = 180, H = 320;                          // logische Pixel (Hochformat), wird scharf hochskaliert
    const FG = '#FFF3E6', GLOW = '#FF9A3C', DIM = 'rgba(255,243,230,.35)', EYE = '#FFB25C', CHAMP = 'rgba(255,208,154,.75)';
    const A = { W, H, FG, GLOW, DIM, EYE, CHAMP, input: { x: W / 2, down: false, tap: false, tilt: false, gx: 0 }, sound: true };
    let ctx, game, last = 0, raf = 0, audio;

    A.beep = (f, d = .05, type = 'square') => {
        if (!A.sound) return;
        try {
            audio ||= new AudioContext();
            const o = audio.createOscillator(), g = audio.createGain();
            o.type = type; o.frequency.value = f; g.gain.value = .05;
            g.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + d);
            o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + d);
        } catch (e) {}
    };
    A.rect = (x, y, w, h, c = FG) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    A.text = (s, x, y, size = 8, c = FG, align = 'center', font = "'Press Start 2P', monospace") => {
        ctx.fillStyle = c; ctx.font = font.replace(/(Sora|'Press)/, size + 'px $1'); ctx.textAlign = align; ctx.fillText(s, x, y);
    };
    A.round = (x, y, w, h, r, fill, stroke) => {   // Glas-Rechteck mit Rundung
        ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = .5; ctx.stroke(); }
    };
    A.ctx = () => ctx;

    function bind(cv) {
        const toX = e => { const r = cv.getBoundingClientRect(); return (e.clientX - r.left) / r.width * W; };
        cv.addEventListener('pointerdown', e => { A.input.down = true; A.input.tap = true; A.input.x = toX(e); cv.setPointerCapture(e.pointerId); });
        cv.addEventListener('pointermove', e => { if (A.input.down) A.input.x = toX(e); });
        const up = () => { A.input.down = false; };
        cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
        addEventListener('deviceorientation', e => { A.input.gx = Math.max(-1, Math.min(1, (e.gamma || 0) / 25)); });
    }

    A.run = (g, cv) => {
        cancelAnimationFrame(raf);
        const k = cv.clientWidth * devicePixelRatio / W;   // scharf auf jedem Handy: logisch 180×320, echt in Gerätepixeln
        cv.width = Math.round(W * k); cv.height = Math.round(H * k); ctx = cv.getContext('2d'); ctx.setTransform(k, 0, 0, k, 0, 0);
        if (!cv.dataset.bound) { bind(cv); cv.dataset.bound = 1; }
        game = g; g.init(A); last = performance.now();
        const loop = t => {
            const dt = Math.min(.033, (t - last) / 1000); last = t;
            if (A.input.tilt) A.input.x = Math.max(0, Math.min(W, A.input.x + A.input.gx * 260 * dt));
            game.update(A, dt); A.input.tap = false;
            ctx.clearRect(0, 0, W, H); game.draw(A);
            raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
    };
    A.stop = () => cancelAnimationFrame(raf);
    return A;
})();
