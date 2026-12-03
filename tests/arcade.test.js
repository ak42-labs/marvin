// Arcade-Test. Start: node tests/arcade.test.js
// Simuliertes Handy (Pixel 7), Backend + Gemini als Attrappe im Speicher, Netz an/aus/langsam per Schalter.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const ORIGIN = 'http://marvin.test/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };

function makeServer() {
    const now = () => new Date().toISOString();
    const s = {
        down: false, delay: 0, getAllDelay: 0, hang: false, calls: [],
        tasks: [
            { id: 't1', title: 'Mutter anrufen', status: 'todo', category_id: '', due_date: '', notes: '', updated_at: '2026-11-01T10:00:00Z', status_since: '2026-11-01T10:00:00Z' },
            { id: 't2', title: 'Steuer', status: 'backlog', category_id: '', due_date: '', notes: '', updated_at: '2026-11-01T10:00:00Z', status_since: '2026-11-01T10:00:00Z' },
        ],
        events: [], n: 0,
    };
    s.handle = (b) => {
        s.calls.push(b.action);
        const ok = (data) => ({ status: 'success', data, info: {} });
        switch (b.action) {
            case 'getAll': return ok({ tasks: JSON.parse(JSON.stringify(s.tasks)), events: JSON.parse(JSON.stringify(s.events)), categories: [], terms: [], shop_aisles: [], shop_items: [], settings: {} });
            case 'addTask': { const t = { ...b.task, id: 'srv' + (++s.n), updated_at: now(), status_since: now() }; s.tasks.push(t); return ok(t); }
            case 'updateTask': { const t = s.tasks.find(x => x.id === b.id); if (!t) return { status: 'error', message: 'nicht gefunden' }; Object.assign(t, b.changes, { updated_at: now() }); return ok(t); }
            case 'updateTasks': return ok(b.items.map(i => Object.assign(s.tasks.find(x => x.id === i.id) || {}, i.changes)));
            case 'deleteTask': { s.tasks = s.tasks.filter(x => x.id !== b.id); return ok(true); }
            case 'importTasks': return ok({ tasks: [] });
            default: return ok({});
        }
    };
    return s;
}

async function setup(browser, server, gemini) {
    const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' });
    await ctx.route('**/*', async (route) => {
        const url = route.request().url();
        if (url.startsWith('https://script.google.com/')) {
            if (server.down) return route.abort('internetdisconnected');
            const body = JSON.parse(route.request().postData() || '{}');
            const wait = body.action === 'getAll' ? server.getAllDelay : server.delay;
            if (server.hang) return; // antwortet nie
            const res = server.handle(body); // Server verarbeitet sofort, Antwort kommt verzögert (wie echtes Netz)
            if (wait) await new Promise(r => setTimeout(r, wait));
            return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(res) }).catch(() => {});
        }
        if (url.includes('generativelanguage.googleapis.com')) {
            if (server.down) return route.abort('internetdisconnected');
            return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(gemini()) }] } }] }) });
        }
        if (url.startsWith(ORIGIN)) {
            let p = url.slice(ORIGIN.length).split('?')[0] || 'index.html'; if (p.endsWith('/')) p += 'index.html';
            const f = path.join(ROOT, p);
            if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
            return route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
        }
        return route.abort();
    });
    await ctx.addInitScript(() => {
        if (!localStorage.getItem('marvin.backendToken')) { localStorage.setItem('marvin.backendToken', 'x'); localStorage.setItem('marvin.geminiKey', 'k'); localStorage.setItem('marvin.gags', '0'); }
    });
    const page = await ctx.newPage();
    page.on('pageerror', e => console.log('  [Seitenfehler]', e.message));
    await page.goto(ORIGIN);
    return { ctx, page };
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const queueText = (page) => page.$eval('#status-queue', el => el.hidden ? '' : el.textContent);
const task = (page, id) => page.evaluate((id) => { const t = allTasks.find(x => x.id === id); return t && { ...t }; }, id);
const goOnline = (page, server) => { server.down = false; return page.evaluate(() => window.dispatchEvent(new Event('online'))); };
async function waitFor(fn, ms = 10000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await sleep(100); } return false; }

const results = [];
async function test(name, fn) {
    const browser = await chromium.launch();
    try { await fn(browser); results.push([true, name]); console.log('✓', name); }
    catch (e) { results.push([false, name]); console.log('✗', name, '\n   ', e.message); }
    finally { await browser.close(); }
}
function assert(c, msg) { if (!c) throw new Error(msg); }



(async () => {
    await test('Arcade: Doppeltipp öffnet Spielauswahl, Spiel startet, ✕ zurück und schließen', async (b) => {
        const srv = makeServer();
        const { page } = await setup(b, srv, () => ({}));
        page.on('dialog', d => d.dismiss());
        await waitFor(async () => (await task(page, 't1')));
        await sleep(800);
        const btn = page.locator('#marvin-btn');
        await btn.click(); await sleep(120); await btn.click();
        assert(await waitFor(async () => !!(await page.$('#arcade'))), 'keine Arcade');
        const fr = page.frameLocator('#arcade');
        assert(await waitFor(async () => (await fr.locator('a.game').count()) >= 2), 'Spiele fehlen');
        if (process.env.SHOT1) await page.screenshot({ path: process.env.SHOT1 });
        await fr.locator('a.game', { hasText: 'VOGON' }).click();
        assert(await waitFor(async () => (await fr.locator('canvas#cv').count()) === 1), 'Spiel lädt nicht');
        await sleep(1500);
        if (process.env.SHOT2) await page.screenshot({ path: process.env.SHOT2 });
        await fr.locator('#x').click();
        assert(await waitFor(async () => (await fr.locator('a.game').count()) >= 2), '✕ im Spiel führt nicht zur Auswahl');
        await fr.locator('#close').click();
        assert(await waitFor(async () => !(await page.$('#arcade'))), 'Arcade schließt nicht');
        assert(!srv.calls.includes('addTask'), 'Doppeltipp hat etwas angelegt');
    });
    await test('Arcade-Seite direkt aufrufbar (ohne ✕), Babel Bounce direkt', async (b) => {
        const srv = makeServer();
        const { page } = await setup(b, srv, () => ({}));
        await page.goto(ORIGIN + 'games/');
        assert((await page.locator('a.game').count()) >= 2, 'Liste leer');
        assert(await page.locator('#close').isHidden(), '✕ sichtbar obwohl direkt');
        await page.goto(ORIGIN + 'games/babel-bounce.html');
        await sleep(1000);
        assert((await page.locator('canvas#cv').count()) === 1, 'kein Canvas');
    });
    await test('Arcade offen: Marvins Gesicht still und ohne Gags, nach ✕ wieder Ton', async (b) => {
        const srv = makeServer();
        const { ctx, page } = await setup(b, srv, () => ({}));
        // Töne nur der Hauptseite zählen (Spiele im iframe haben eigene)
        await ctx.addInitScript(() => {
            if (window !== top) return;
            window.__tones = 0;
            const A = window.AudioContext;
            window.AudioContext = class extends A { createOscillator() { window.__tones++; return super.createOscillator(); } };
        });
        await page.evaluate(() => { localStorage.setItem('marvin.voice', 'on'); localStorage.setItem('marvin.gags', '3'); });
        await page.reload();
        await waitFor(async () => (await task(page, 't1')));
        await sleep(800);
        const tones = () => page.evaluate(() => window.__tones);
        const btn = page.locator('#marvin-btn');
        await btn.click(); await sleep(120); await btn.click();
        assert(await waitFor(async () => !!(await page.$('#arcade'))), 'keine Arcade');
        await page.frameLocator('#arcade').locator('a.game').first().waitFor();
        const t0 = await tones();
        await page.evaluate(() => { Face.react('done', { hyperspaceEmpty: true }); Face.sync(true); });
        await sleep(4000);
        assert(await tones() === t0, `Gesicht piept bei offener Arcade (${await tones() - t0} Töne)`);
        assert(!(await page.evaluate(() => Face._state().auto)), 'Autopilot läuft bei offener Arcade');
        await page.frameLocator('#arcade').locator('#close').click();
        assert(await waitFor(async () => !(await page.$('#arcade'))), 'Arcade schließt nicht');
        const t1 = await tones();
        await page.evaluate(() => Face.react('done', { hyperspaceEmpty: true }));
        assert(await waitFor(async () => (await tones()) > t1, 5000), 'nach ✕ kein Ton mehr');
    });
    console.log(`\n${results.filter(r => r[0]).length}/${results.length} bestanden`);
    process.exit(results.every(r => r[0]) ? 0 : 1);
})();
