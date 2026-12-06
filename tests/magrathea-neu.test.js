// Magrathea-Test, KOPIE mit neuem Level-Design (docs/magrathea.md Teil B). Start: node tests/magrathea-neu.test.js
// Simuliertes Handy (Pixel 7): Start per Tipp, sanfte Landung gelingt, zu schnell = Absturz, Schub per Finger, keine Seitenfehler.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), ORIGIN = 'http://marvin.test/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript' };

(async () => {
    const browser = await chromium.launch();
    const ctx = await browser.newContext({ ...devices['Pixel 7'] });
    await ctx.route('**/*', route => {
        const url = route.request().url();
        if (!url.startsWith(ORIGIN)) return route.abort();
        const f = path.join(ROOT, url.slice(ORIGIN.length).split('?')[0]);
        if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
        route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'text/plain', body: fs.readFileSync(f) });
    });
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => { if (!/setPointerCapture/.test(e.message)) errors.push(e.message); });   // künstliche Test-Finger haben keinen echten Pointer
    let fail = 0;
    const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++; };
    const S = () => page.evaluate(() => { const s = MagratheaNeu.debug(); return { state: s.state, y: s.y, vy: s.vy, fuel: s.fuel, lives: s.lives, score: s.score }; });
    const wait = ms => page.waitForTimeout(ms);

    await page.goto(ORIGIN + 'games/magrathea-neu.html?ton=0');
    await wait(500);
    ok((await S()).state === 'title', 'Titelbild');
    ok(await page.evaluate(() => Arcade.sound === false), '?ton=0 schaltet Ton aus');
    const box = await page.locator('#cv').boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await wait(200);
    ok((await S()).state === 'play', 'Tipp startet das Spiel');
    ok(await page.evaluate(() => { const s = MagratheaNeu.debug(); return s.world.name === 'NORWEGEN' && s.pads.map(p => p.name).sort().join() === 'FELS,FJORD,WALD' && s.msg === 'BAUSTELLE 1 · NORWEGEN'; }), 'Baustelle 1 = Welt NORWEGEN (WALD, FELS, FJORD)');

    // NORMAL: ein Finger irgendwo – seitlich ziehen = kippen, rauf ziehen = Gas (stufenlos), loslassen = Gas weg, Neigung bleibt
    const finger = (type, fx, fy) => page.evaluate(([type, x, y]) => document.getElementById('cv').dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: x, clientY: y, bubbles: true, pointerType: 'touch' })), [type, box.x + box.width * fx, box.y + box.height * fy]);
    const D = () => page.evaluate(() => { const s = MagratheaNeu.debug(); return { thr: s.thr, ang: s.ang, vy: s.vy, fuel: s.fuel }; });
    await page.evaluate(() => Object.assign(MagratheaNeu.debug(), { y: 60, vy: 0, vx: 0, ang: 0 }));
    await finger('pointerdown', .5, .6); await wait(100);
    let d = await D(); ok(d.thr === 0 && d.ang === 0, 'Finger aufsetzen allein = nichts');
    await finger('pointermove', .5, .6 - 20 / 320); await wait(100);
    d = await D(); ok(d.thr > .4 && d.thr < .6, `halb rauf = halbes Gas (${d.thr.toFixed(2)})`);
    await finger('pointermove', .5, .6 - 90 / 320); await wait(500);
    d = await D(); ok(d.thr === 1 && d.vy < 0 && d.fuel < 850, `ganz rauf = volles Gas, Kapsel steigt (vy ${d.vy.toFixed(1)})`);
    await finger('pointermove', .5 + 30 / 180, .6 - 90 / 320); await wait(100);
    d = await D(); ok(d.ang > .5 && d.ang < .6, `seitlich ziehen = kippt stufenlos (Winkel ${d.ang.toFixed(2)})`);
    await finger('pointerup', .66, .32); await wait(100);
    d = await D(); ok(d.thr === 0 && d.ang > .5, 'loslassen = Gas weg, Neigung bleibt');
    await finger('pointerdown', .3, .5); await finger('pointermove', .3 - 30 / 180, .5); await wait(100);
    d = await D(); ok(Math.abs(d.ang) < .05 && d.thr === 0, `neu aufsetzen macht da weiter, wo man war (Winkel ${d.ang.toFixed(2)})`);
    await finger('pointerup', .13, .5);
    // Finger unterhalb des Bildes (Leiste neben den Knöpfen) steuert auch
    const below = (type, dy) => page.evaluate(([type, x, y]) => document.elementFromPoint(x, y).dispatchEvent(new PointerEvent(type, { pointerId: 9, clientX: x, clientY: y, bubbles: true, pointerType: 'touch' })), [type, box.x + 8, box.y + box.height + 30 - dy]);
    await below('pointerdown', 0); await below('pointermove', 120); await wait(100); d = await D(); await below('pointerup', 120);
    ok(d.thr === 1, `Finger ganz unten (unter dem Bild) gibt auch Gas (${d.thr.toFixed(2)})`);
    await page.click('#pause'); await wait(50); await page.click('#pause');
    ok((await D()).thr === 0, 'Knöpfe unten steuern nicht');
    // Mac: Pfeiltasten
    await page.keyboard.down('ArrowUp'); await wait(400); d = await D(); await page.keyboard.up('ArrowUp');
    ok(d.thr > .9, `Pfeil hoch = Gas (${d.thr.toFixed(2)})`);
    await page.evaluate(() => Object.assign(MagratheaNeu.debug(), { ang: 0 }));

    // Sanfte Landung: direkt über der Mitte einer Landefläche, langsam fallen
    const place = vy => page.evaluate(vy => { const s = MagratheaNeu.debug(), p = s.pads[1]; Object.assign(s, { x: (p.x1 + p.x2) / 2, y: p.y - 7, vy, vx: 0, ang: 0 }); }, vy);
    await place(5); await wait(1500);
    s = await S();
    ok(s.state === 'landed' && s.score > 0, `sanft aufgesetzt = gelandet (${s.state}, Punkte ${s.score})`);
    await page.screenshot({ path: process.env.SHOT || '/dev/null' }).catch(() => {});
    await wait(1300); await page.mouse.click(box.x + 20, box.y + 20); await wait(200);
    ok((await S()).state === 'play', 'Tipp = nächste Baustelle');

    // Harte Landung (NORMAL: sanft bis 15, hart bis 22) = gelandet, halbe Punkte
    await page.evaluate(() => { const s = MagratheaNeu.debug(), p = s.pads[1]; Object.assign(s, { x: (p.x1 + p.x2) / 2, y: p.y - 7, vy: 18, vx: 0, ang: 0, fuel: 600 }); });
    await wait(800);
    let h = await page.evaluate(() => { const s = MagratheaNeu.debug(); return { state: s.state, hard: s.hard, gain: s.gain, m: s.pad && s.pad.m }; });
    ok(h.state === 'landed' && h.hard && h.gain === 600 * h.m / 2, `hart aufgesetzt = HART GELANDET, halbe Punkte (${h.gain} = 600 × ${h.m} / 2)`);
    await wait(1300); await page.mouse.click(box.x + 20, box.y + 20); await wait(200);
    h = await page.evaluate(() => { const s = MagratheaNeu.debug(); return { n: s.pads.length, m10: s.pads.some(p => p.m === 10), fuel: s.fuel }; });
    ok(h.n === 4 && h.m10, 'ab Baustelle 3: vier Landeflächen, eine davon ×10');
    ok(Math.round(h.fuel) === 850, `neue Baustelle = Tank voll (NORMAL 850, jetzt ${Math.round(h.fuel)})`);

    // Zu schnell: Absturz, ein Leben weniger
    await place(60); await wait(800);
    s = await S();
    ok(s.state === 'crashed' && s.lives === 2, `zu schnell = Absturz (${s.state}, Leben ${s.lives})`);

    // Schief aufsetzen = Absturz
    await wait(1300); await page.mouse.click(box.x + 20, box.y + 20); await wait(200);
    await page.evaluate(() => { const s = MagratheaNeu.debug(), p = s.pads[1]; Object.assign(s, { x: (p.x1 + p.x2) / 2, y: p.y - 12, vy: 4, vx: 0, ang: .6 }); });
    await wait(800);
    ok((await S()).state === 'crashed', 'schief aufgesetzt = Absturz');

    // Neues Spiel nach Game Over: keine NaN-Werte, Kapsel fliegt normal (Fehler 1. Version)
    await page.evaluate(() => Object.assign(MagratheaNeu.debug(), { lives: 1, state: 'play', vy: 60, ang: 0 }));
    await wait(1500); ok((await S()).state === 'over', 'letztes Leben weg = Game Over');
    await page.screenshot({ path: process.env.SHOT4 || '/dev/null' }).catch(() => {});
    ok(await page.evaluate(() => +localStorage.getItem('marvin.magratheaHi.normal')) > 0, 'Rekord für NORMAL gespeichert');
    await finger('pointerdown', .83, 239 / 320); await finger('pointerup', .83, 239 / 320); await wait(150);
    ok((await S()).state === 'over' && await page.evaluate(() => localStorage.getItem('marvin.magratheaDiff')) === 'schwer' && await page.evaluate(() => MagratheaNeu.debug().hi) === 0, 'Game Over: SCHWER wählen, eigener Rekord (noch 0)');
    await finger('pointerdown', .5, 239 / 320); await finger('pointerup', .5, 239 / 320); await wait(150);
    ok(await page.evaluate(() => MagratheaNeu.debug().hi) > 0, 'zurück auf NORMAL zeigt dessen Rekord');
    await finger('pointerdown', .75, 203 / 320); await finger('pointerup', .75, 203 / 320); await wait(300);
    ok((await S()).state === 'over' && await page.evaluate(() => localStorage.getItem('marvin.magratheaMode')) === 'profi', 'Game Over: unten Modus wählen (PROFI), startet nicht');
    await finger('pointerdown', .25, 203 / 320); await finger('pointerup', .25, 203 / 320); await wait(100);
    ok(await page.evaluate(() => localStorage.getItem('marvin.magratheaMode')) === 'normal', 'Game Over: zurück auf NORMAL');
    await finger('pointerdown', .5, .4); await finger('pointermove', .6, .4); await wait(400);
    s = await page.evaluate(() => { const s = MagratheaNeu.debug(); return { state: s.state, x: s.x, y: s.y, ang: s.ang, score: s.score }; });
    ok(s.state === 'play' && [s.x, s.y, s.ang].every(Number.isFinite) && s.y > 30, `neues Spiel läuft sauber (x ${s.x.toFixed(0)}, y ${s.y.toFixed(0)})`);
    await finger('pointerup', .6, .4);
    await page.screenshot({ path: process.env.SHOT2 || '/dev/null' }).catch(() => {});

    // PROFI: nur Neigen, Nullstellung beim Start; Finger tun nichts
    const tilt = (g, b) => page.evaluate(([g, b]) => dispatchEvent(Object.assign(new Event('deviceorientation'), { gamma: g, beta: b })), [g, b]);
    await page.goto(ORIGIN + 'games/magrathea-neu.html?ton=0'); await wait(400);
    await page.mouse.click(box.x + box.width * .75, box.y + box.height * 203 / 320); await wait(150);
    ok((await page.evaluate(() => MagratheaNeu.debug().state)) === 'title', 'Modus-Wahl unten startet das Spiel nicht');
    await tilt(8, 55); await page.mouse.click(box.x + box.width / 2, box.y + box.height * .4); await wait(150);
    await page.evaluate(() => Object.assign(MagratheaNeu.debug(), { y: 60, vy: 0, vx: 0 }));
    d = await D(); ok(d.ang === 0 && d.thr === 0, 'schief gehaltenes Handy beim Start = gerade (Nullstellung)');
    await tilt(8 + 3 + 25, 55); await wait(1500); d = await D();
    ok(Math.abs(d.ang - .55) < .02, `seitlich neigen = kippen, 25° = halbe Neigung, geglättet (${d.ang.toFixed(2)})`);
    await tilt(8, 55 - 3 - 9); await wait(100); d = await D();
    ok(Math.abs(d.thr - .5) < .02, `9° nach vorne = halbes Gas (${d.thr.toFixed(2)})`);
    await tilt(8, 55 - 3 - 18); await wait(1500); d = await D();
    ok(d.thr === 1 && Math.abs(d.ang) < .01, `nach vorne neigen = Gas (${d.thr.toFixed(2)})`);
    await tilt(8, 55); await finger('pointerdown', .5, .6); await finger('pointermove', .8, .2); await wait(100); d = await D(); await finger('pointerup', .8, .2);
    ok(d.thr === 0 && Math.abs(d.ang) < .01, 'Profi: Finger steuert nicht');
    await page.evaluate(() => localStorage.removeItem('marvin.magratheaMode'));
    await page.screenshot({ path: process.env.SHOT3 || '/dev/null' }).catch(() => {});

    // Tank unter 20 % blinkt (Anzeige wechselt zwischen hell und blass)
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * .4); await wait(150);
    await page.evaluate(() => Object.assign(MagratheaNeu.debug(), { fuel: 150, y: 60, vy: 0 }));
    const px = () => page.evaluate(() => { const c = document.getElementById('cv'), k = c.width / 180, d = c.getContext('2d').getImageData(Math.round(34 * k), Math.round(28 * k), 1, 1).data; return d[3]; });   // Deckkraft (Canvas ist durchsichtig, Farbe bleibt gleich)
    const seen = new Set(); for (let i = 0; i < 8; i++) { seen.add((await px()) > 150); await wait(70); }
    ok(seen.size === 2, 'Tank unter 20 % blinkt');


    // Neues Level-Design: geschlossene Formen, jede Fläche landbar, Überhänge, Kontakt an der Seite = Absturz
    for (const w of ['ALPEN', 'NORWEGEN', 'KÜSTE', 'WÜSTE', 'BAUSTELLE', 'BIERLAND']) {
        await page.goto(ORIGIN + 'games/magrathea-neu.html?ton=0&w=' + encodeURIComponent(w)); await wait(250);
        const r = await page.evaluate(() => { const M = MagratheaNeu, bad = [], feat = {}; let top = 0;
            for (let i = 0; i < 120; i++) { const n = i % 8; M.level(n); const s = M.debug();
                s.feat.forEach(f => feat[f] = 1);
                if (s.pads.length !== (n >= 2 ? 4 : 3)) bad.push('Anzahl ' + s.pads.length);
                s.pads.forEach(p => { const cx = (p.x1 + p.x2) / 2, rest = p.y - 1.5 - 4.5;
                    if (p.x2 - p.x1 < 11.5 || p.x1 < 0 || p.x2 > 180) bad.push('Breite/Lage ' + p.name);
                    if (M.hitAt(cx, rest - .3)) bad.push('belegt ' + p.name + ' n' + n);
                    if (!M.hitAt(cx, rest + .6)) bad.push('kein Boden ' + p.name);
                    if (p.y < 150 || p.y > 300) bad.push('Höhe ' + p.name + ' ' + p.y); });
                s.solids.forEach(o => o.p.forEach(v => { if (!Number.isFinite(v.x + v.y)) bad.push('NaN'); if (v.y < 159.5 && v.y > -5) top++; }));
            }
            return { bad: [...new Set(bad)].slice(0, 5), feat: Object.keys(feat).sort().join(','), top }; });
        ok(!r.bad.length && !r.top, `${w}: 120 Baustellen, jede Fläche frei und landbar, nichts über y 160 ${r.bad.join(' | ')}${r.top ? ' Gipfel zu hoch ' + r.top : ''}${r.feat ? ' (' + r.feat + ')' : ''}`);
    }
    // Kontakt-Regeln an einer festen Form prüfen (Testgelände: Boden y 280, Überhang rechts)
    const rig = () => page.evaluate(() => { const s = MagratheaNeu.debug();
        const box = (a, b, c, d) => { const p = [{ x: a, y: b }, { x: c, y: b }, { x: c, y: d }, { x: a, y: d }]; return { p, x1: a, x2: c, y1: b, y2: d }; };
        s.solids = [box(-10, 280, 190, 330), Object.assign(box(100, 200, 180, 230), {}), { p: [{ x: 40, y: 280 }, { x: 41, y: 240 }, { x: 42, y: 280 }], x1: 40, x2: 42, y1: 240, y2: 280 }];
        s.pads = [{ m: 5, name: 'TEST', x1: 110, x2: 130, y: 280 }]; s.deco = []; s.state = 'play'; s.fuel = 500; s.banner = 0; });
    await page.goto(ORIGIN + 'games/magrathea-neu.html?ton=0'); await wait(300); await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await wait(150);
    await rig(); await page.evaluate(() => Object.assign(MagratheaNeu.debug(), { x: 120, y: 262, vx: 0, vy: 5, ang: 0 })); await wait(1500);
    ok((await S()).state === 'landed', 'Landung unter einem Überhang (Fläche im Schatten) gelingt');
    await wait(1300); await page.mouse.click(box.x + 20, box.y + 20); await wait(200);
    await rig(); await page.evaluate(() => Object.assign(MagratheaNeu.debug(), { x: 120, y: 236, vx: 0, vy: -8, ang: 0 })); await wait(500);
    ok((await S()).state === 'crashed', 'von unten an den Überhang = Absturz');
    await wait(1300); await page.mouse.click(box.x + 20, box.y + 20); await wait(200);
    await rig(); await page.evaluate(() => Object.assign(MagratheaNeu.debug(), { x: 41, y: 225, vx: 0, vy: 8, ang: 0 })); await wait(1200);
    ok((await S()).state === 'crashed', 'dünne Spitze zwischen den Beinen = Absturz');
    ok(await page.evaluate(() => { const M = MagratheaNeu; return M.hitAt(96, 215) && !M.hitAt(94, 215) && M.hitAt(120, 234) && !M.hitAt(120, 236); }), 'Seite bzw. Kuppel am Überhang = Kontakt, knapp daneben frei');
    // Bierland: nur „×n“, Gegenstand auf Tisch/Kiste unten geschlossen
    await page.goto(ORIGIN + 'games/magrathea-neu.html?ton=0&w=BIERLAND&n=3'); await wait(300); await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await wait(150);
    ok(await page.evaluate(() => { const s = MagratheaNeu.debug(); return s.world.name === 'BIERLAND' && s.pads.length === 4 && s.pads.every(p => p.lab); }), 'Bierland: vier Flächen, Beschriftung nur ×n');
    await page.evaluate(() => { const s = MagratheaNeu.debug(), p = s.pads[0]; Object.assign(s, { x: (p.x1 + p.x2) / 2, y: p.y - 7, vy: 5, vx: 0, ang: 0 }); }); await wait(900);
    ok((await S()).state === 'landed', 'Bierland: Landung auf einem Gegenstand');
    await page.screenshot({ path: process.env.SHOT5 || '/dev/null' }).catch(() => {});

    // ✕ führt zurück zur Spielauswahl
    await page.click('#x'); await page.waitForURL(/games\/index\.html/).catch(() => {});
    ok(page.url().includes('games/index.html?ton=0'), '✕ führt zur Spielauswahl');
    ok(!errors.length, 'keine Seitenfehler' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await browser.close();
    process.exit(fail ? 1 : 0);
})();
