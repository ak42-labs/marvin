// Laderaum-Test (ux-v3.1 §9). Start: node tests/laderaum.test.js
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
            let p = url.slice(ORIGIN.length).split('?')[0] || 'index.html';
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
    await test('Laderaum: zeigt Gekauftes einmal, Tippen = zurück in den Proviant, Löschen = endgültig inkl. Doppelte', async (b) => {
        const srv = makeServer();
        const P = (id, title, status, since) => ({ id, title, status, aisle_id: 'a1', category_id: '', due_date: '', notes: '', updated_at: since, status_since: since });
        srv.tasks.push(P('p1', 'Brot', 'done', '2026-12-01T10:00:00Z'), P('p2', 'brot', 'done', '2026-12-02T10:00:00Z'),
            P('p3', 'Shampoo', 'done', '2026-11-20T10:00:00Z'), P('p4', 'Milch', 'shopping', '2026-12-02T10:00:00Z'), P('p5', 'Milch', 'done', '2026-11-01T10:00:00Z'));
        const { page } = await setup(b, srv, () => ({}));
        await waitFor(async () => (await task(page, 'p1')));
        await page.evaluate(() => switchTab('shopping'));
        const link = () => page.$eval('#done-link', e => e.hidden ? '' : e.textContent);
        assert((await link()) === 'LADERAUM · 2', 'Link: ' + await link());
        await page.click('#done-link');
        const titles = () => page.$$eval('#task-list .card .card-title', els => els.map(e => e.textContent));
        assert(JSON.stringify(await titles()) === '["brot","Shampoo"]', 'Liste: ' + JSON.stringify(await titles()));
        assert((await page.textContent('#status-sub')).includes('Laderaum'), 'Überschrift');
        await page.screenshot({ path: process.env.SHOT || '/dev/null' }).catch(() => {});
        // Tippen: Brot zurück auf die Einkaufsliste
        await page.locator('#task-list .card', { hasText: 'brot' }).click();
        assert(await waitFor(async () => srv.tasks.find(t => t.id === 'p2').status === 'shopping'), 'nicht zurück im Proviant');
        assert(JSON.stringify(await titles()) === '["Shampoo"]', 'nach Tippen: ' + JSON.stringify(await titles()));
        // Lange drücken -> Löschen (2×) -> endgültig
        await page.evaluate(() => openForm(allTasks.find(t => t.id === 'p3'), 'prov'));
        const del = await page.$('#edit-delete');
        await del.click(); await del.click();
        assert(await waitFor(async () => !srv.tasks.find(t => t.id === 'p3')), 'Shampoo nicht gelöscht');
        assert((await link()) === '← ZURÜCK', 'Link im Laderaum');
        await page.click('#done-link');
        assert((await page.textContent('#status-sub')).includes('EINKAUF'), 'zurück nicht im Proviant');
        assert((await link()) === 'LADERAUM · 0', 'Zähler danach: ' + await link());
        assert(srv.tasks.find(t => t.id === 'p1'), 'p1 (älteres Brot) darf beim Tippen nicht gelöscht werden');
    });
    await test('Laderaum: Löschen entfernt auch ältere Einkäufe desselben Artikels', async (b) => {
        const srv = makeServer();
        const P = (id, title, since) => ({ id, title, status: 'done', aisle_id: 'a1', category_id: '', due_date: '', notes: '', updated_at: since, status_since: since });
        srv.tasks.push(P('k1', 'Käse', '2026-12-01T10:00:00Z'), P('k2', 'Käse', '2026-12-02T10:00:00Z'));
        const { page } = await setup(b, srv, () => ({}));
        await waitFor(async () => (await task(page, 'k1')));
        await page.evaluate(() => { switchTab('shopping'); toggleDone(); openForm(allTasks.find(t => t.id === 'k2'), 'prov'); });
        const del = await page.$('#edit-delete');
        await del.click(); await del.click();
        assert(await waitFor(async () => !srv.tasks.some(t => t.title === 'Käse')), 'Doppelte nicht gelöscht: ' + srv.tasks.map(t => t.id));
        assert((await task(page, 't1')).title === 'Mutter anrufen', 'Aufgaben unberührt');
    });
    console.log(`\n${results.filter(r => r[0]).length}/${results.length} bestanden`);
    process.exit(results.every(r => r[0]) ? 0 : 1);
})();
