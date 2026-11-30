// Marvin Arcade – gemeinsamer Rahmen für alle Easter-Egg-Spiele (Canvas, Pixel, Eingabe, Ton, Schleife).
// Ein Spiel = Objekt { name, init(A), update(A, dt), draw(A) }. Start: Arcade.run(spiel, canvas).
const Arcade = (() => {
    const W = 180, H = 320;                          // logische Pixel (Hochformat), wird scharf hochskaliert
    const FG = '#FFF3E6', GLOW = '#FF9A3C', DIM = 'rgba(255,243,230,.35)';
    const A = { W, H, FG, GLOW, DIM, input: { x: W / 2, down: false, tap: false, tilt: false, gx: 0 }, sound: true };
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
    A.rect = (x, y, w, h, c = FG) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    A.text = (s, x, y, size = 8, c = FG, align = 'center') => {
        ctx.fillStyle = c; ctx.font = size + "px 'Press Start 2P', monospace"; ctx.textAlign = align; ctx.fillText(s, Math.round(x), Math.round(y));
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
        cv.width = W; cv.height = H; ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
        if (!cv.dataset.bound) { bind(cv); cv.dataset.bound = 1; }
        game = g; g.init(A); last = performance.now();
        const loop = t => {
            const dt = Math.min(.033, (t - last) / 1000); last = t;
            if (A.input.tilt) A.input.x = Math.max(0, Math.min(W, A.input.x + A.input.gx * 260 * dt));
            game.update(A, dt); A.input.tap = false;
            ctx.fillStyle = '#0B0806'; ctx.fillRect(0, 0, W, H);
            ctx.shadowColor = GLOW; ctx.shadowBlur = 4; game.draw(A); ctx.shadowBlur = 0;
            raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
    };
    A.stop = () => cancelAnimationFrame(raf);
    return A;
})();
