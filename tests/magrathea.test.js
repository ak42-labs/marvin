// Magrathea-Test (Spiel 3). Start: node tests/magrathea.test.js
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
    page.on('pageerror', e => errors.push(e.message));
    let fail = 0;
    const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++; };
    const S = () => page.evaluate(() => { const s = Magrathea.debug(); return { state: s.state, y: s.y, vy: s.vy, fuel: s.fuel, lives: s.lives, score: s.score }; });
    const wait = ms => page.waitForTimeout(ms);

    await page.goto(ORIGIN + 'games/magrathea.html?ton=0');
    await wait(500);
    ok((await S()).state === 'title', 'Titelbild');
    ok(await page.evaluate(() => Arcade.sound === false), '?ton=0 schaltet Ton aus');
    const box = await page.locator('#cv').boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await wait(200);
    ok((await S()).state === 'play', 'Tipp startet das Spiel');

    // Schub: Finger halten bremst den Fall und verbraucht Treibstoff
    await page.evaluate(() => Object.assign(Magrathea.debug(), { y: 60, vy: 0, vx: 0, ang: 0 }));
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await wait(600);
    let s = await S(); await page.mouse.up();
    ok(s.vy < 0 && s.fuel < 100, `Finger halten = Schub (vy ${s.vy.toFixed(1)}, Tank ${s.fuel.toFixed(0)})`);

    // Sanfte Landung: direkt über der Mitte einer Landefläche, langsam fallen
    const place = vy => page.evaluate(vy => { const s = Magrathea.debug(), p = s.pads[1]; Object.assign(s, { x: (p.x1 + p.x2) / 2, y: p.y - 7, vy, vx: 0, ang: 0 }); }, vy);
    await place(5); await wait(1500);
    s = await S();
    ok(s.state === 'landed' && s.score > 0, `sanft aufgesetzt = gelandet (${s.state}, Punkte ${s.score})`);
    await page.screenshot({ path: process.env.SHOT || '/dev/null' }).catch(() => {});
    await wait(1300); await page.mouse.click(box.x + 20, box.y + 20); await wait(200);
    ok((await S()).state === 'play', 'Tipp = nächste Baustelle');

    // Zu schnell: Absturz, ein Leben weniger
    await place(60); await wait(800);
    s = await S();
    ok(s.state === 'crashed' && s.lives === 2, `zu schnell = Absturz (${s.state}, Leben ${s.lives})`);

    // Schief aufsetzen = Absturz
    await wait(1300); await page.mouse.click(box.x + 20, box.y + 20); await wait(200);
    await page.evaluate(() => { const s = Magrathea.debug(), p = s.pads[1]; Object.assign(s, { x: (p.x1 + p.x2) / 2, y: p.y - 12, vy: 4, vx: 0, ang: .6 }); });
    await wait(800);
    ok((await S()).state === 'crashed', 'schief aufgesetzt = Absturz');

    // ✕ führt zurück zur Spielauswahl
    await page.click('#x'); await page.waitForURL(/games\/index\.html/).catch(() => {});
    ok(page.url().includes('games/index.html?ton=0'), '✕ führt zur Spielauswahl');
    ok(!errors.length, 'keine Seitenfehler' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await browser.close();
    process.exit(fail ? 1 : 0);
})();
