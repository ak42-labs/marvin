// Hoch/Runter-Verschieben (4.12.0). Start: node tests/reihenfolge.test.js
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



// Echte Fingerbewegung (CDP): halten, dann ziehen
async function touchDrag(page, sel, toY, hold = 320) {
    const cdp = await page.context().newCDPSession(page);
    const r = await page.$eval(sel, el => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    const T = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: r.x, y }] });
    await T('touchStart', r.y); await sleep(hold);
    const steps = 12;
    for (let i = 1; i <= steps; i++) { await T('touchMove', r.y + (toY - r.y) * i / steps); await sleep(30); }
    await T('touchEnd'); await sleep(500);
}
const titles = (page) => page.$$eval('#task-list .card .card-title', els => els.map(e => e.textContent));
const cardSel = (page, title) => page.evaluate(t => { const c = [...document.querySelectorAll('#task-list .card')].find(c => c.textContent.includes(t)); c.id = 'x-' + t.replace(/\W/g, ''); return '#' + c.id; }, title);
const yOf = (page, title) => page.evaluate(t => { const c = [...document.querySelectorAll('#task-list .card')].find(c => c.textContent.includes(t)).getBoundingClientRect(); return c.top + 4; }, title);
const T = (id, title, status, extra = {}) => ({ id, title, status, category_id: '', due_date: '', notes: '', aisle_id: '', updated_at: '2026-11-01T10:00:00Z', status_since: '2026-11-01T10:00:00Z', ...extra });

(async () => {
    await test('Planetenhirn: halten + hochziehen ordnet um, bleibt nach Neuladen, langsames Netz', async (b) => {
        const srv = makeServer(); srv.tasks = [T('a', 'Alpha', 'backlog'), T('b', 'Bravo', 'backlog'), T('c', 'Charlie', 'backlog')];
        srv.delay = 3000;
        const { page, ctx } = await setup(b, srv, () => ({}));
        await page.evaluate(() => switchTab('backlog')); await sleep(400);
        assert((await titles(page)).join() === 'Alpha,Bravo,Charlie', 'Start: ' + await titles(page));
        await touchDrag(page, await cardSel(page, 'Charlie'), await yOf(page, 'Alpha'));
        assert((await titles(page)).join() === 'Charlie,Alpha,Bravo', 'sofort: ' + await titles(page));
        assert(await page.evaluate(() => !document.getElementById('editor').open), 'Bearbeiten darf nicht aufgehen');
        await waitFor(() => srv.tasks.find(t => t.id === 'c').sort === 1, 8000);
        assert(srv.tasks.map(t => t.sort).join() === '2,3,1', 'Sheet: ' + srv.tasks.map(t => t.sort));
        await page.screenshot({ path: process.env.SHOT || '/tmp/r1.png' });
        await page.reload(); await sleep(1500); await page.evaluate(() => switchTab('backlog')); await sleep(300);
        assert((await titles(page)).join() === 'Charlie,Alpha,Bravo', 'nach Neuladen: ' + await titles(page));
        await ctx.close();
    });
    await test('Stillhalten = Bearbeiten wie bisher, kurzes Wischen hoch = kein Umordnen', async (b) => {
        const srv = makeServer(); srv.tasks = [T('a', 'Alpha', 'backlog'), T('b', 'Bravo', 'backlog')];
        const { page, ctx } = await setup(b, srv, () => ({}));
        await page.evaluate(() => switchTab('backlog')); await sleep(400);
        await touchDrag(page, await cardSel(page, 'Bravo'), (await yOf(page, 'Alpha')), 0);
        assert((await titles(page)).join() === 'Alpha,Bravo', 'Wischen ordnete um: ' + await titles(page));
        const cdp = await page.context().newCDPSession(page); const y = await yOf(page, 'Alpha') + 10;
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y }] }); await sleep(800);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(300);
        assert(await page.evaluate(() => document.getElementById('editor').open), 'Bearbeiten ging nicht auf');
        await ctx.close();
    });
    await test('Proviant: über die Abteilungsgrenze ziehen wechselt die Abteilung und merkt sie', async (b) => {
        const srv = makeServer();
        srv.tasks = [T('p1', 'Mozzarella', 'shopping', { aisle_id: 'm' }), T('p2', 'Bircher Müsli', 'shopping', { aisle_id: 'f' }), T('p3', 'Brot', 'shopping', { aisle_id: 'f' })];
        const orig = srv.handle; let shop = null;
        srv.handle = (bd) => { if (bd.action === 'getAll') { const r = orig(bd); r.data.shop_aisles = [{ id: 'm', name: 'molkerei', sort: 1, store: 'supermarket' }, { id: 'f', name: 'frühstück', sort: 2, store: 'supermarket' }]; return r; } if (bd.action === 'setShopItem') shop = bd; return orig(bd); };
        const { page, ctx } = await setup(b, srv, () => ({}));
        await page.evaluate(() => switchTab('shopping')); await sleep(400);
        assert((await titles(page)).join() === 'Mozzarella,Bircher Müsli,Brot', 'Start: ' + await titles(page));
        await touchDrag(page, await cardSel(page, 'Bircher'), await yOf(page, 'Mozzarella'));
        await waitFor(() => srv.tasks.find(t => t.id === 'p2').aisle_id === 'm');
        assert(srv.tasks.find(t => t.id === 'p2').aisle_id === 'm', 'Abteilung nicht gewechselt');
        assert(shop && shop.aisle_id === 'm', 'nicht gemerkt');
        assert((await titles(page)).join() === 'Bircher Müsli,Mozzarella,Brot', 'Anzeige: ' + await titles(page));
        await ctx.close();
    });
    const bad = results.filter(r => !r[0]).length;
    console.log(bad ? `\n${bad} fehlgeschlagen` : '\nAlle grün'); process.exit(bad ? 1 : 0);
})();
