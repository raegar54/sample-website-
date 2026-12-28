// Serves the site and passes orders from tables to the kitchen. No dependencies.
// KITCHEN_PIN=... PUBLIC_URL=https://... PORT=8080 node server.js
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const { PORT = 8080, PUBLIC_URL = '', TRUST_PROXY, DATA_DIR = path.join(__dirname, 'data') } = process.env;
const PIN = process.env.KITCHEN_PIN || crypto.randomInt(1e7, 1e8).toString();

const ctx = { window: {} }; ctx.window.window = ctx.window;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'config.js'), 'utf8').replace(/HOTEL\./g, 'window.HOTEL.'), ctx);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'menu.js'), 'utf8'), ctx);
const { HOTEL, MENU } = ctx.window, prices = new Map(MENU.map(d => [d.id, d.price]));

// Every change is one appended line; the last line for an id wins.
fs.mkdirSync(DATA_DIR, { recursive: true });
const LOG = path.join(DATA_DIR, 'orders.jsonl'), orders = new Map();
if (fs.existsSync(LOG)) for (const l of fs.readFileSync(LOG, 'utf8').split('\n')) { try { const t = JSON.parse(l); orders.set(t.id, t); } catch { /* blank or cut-off last line */ } }
const save = t => { fs.appendFileSync(LOG, JSON.stringify(t) + '\n'); orders.set(t.id, t); };

const hits = new Map();
const recent = key => (hits.get(key) || []).filter(t => t > Date.now() - (key.startsWith('pin') ? 600e3 : 60e3));
const hit = key => hits.set(key, [...recent(key), Date.now()]);
setInterval(() => hits.forEach((_, k) => { if (!recent(k).length) hits.delete(k); }), 60e3).unref();

const same = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(a).digest(), crypto.createHash('sha256').update(b).digest());
const fail = (code, error) => Object.assign(new Error(error), { code });
function staff(req, ip) {
  if (recent('pin' + ip).length >= 10) throw fail(429, 'Too many attempts');
  const given = req.headers['x-kitchen-pin'];
  if (!given) throw fail(401, 'PIN needed');
  if (!same(given, PIN)) { hit('pin' + ip); throw fail(401, 'Wrong PIN'); }
}
async function body(req) {
  let s = '';
  for await (const c of req) { s += c; if (s.length > 10000) throw fail(413, 'Too large'); }
  try { const v = JSON.parse(s); if (v && typeof v === 'object') return v; } catch {}
  throw fail(400, 'Invalid JSON');
}
function ticket(b) {
  if (!/^[0-9a-f]{32}$/.test(b.id)) throw fail(400, 'Invalid id');
  if (!Number.isInteger(b.table) || b.table < 1 || b.table > HOTEL.tables) throw fail(400, 'Unknown table');
  const t = { id: b.id, kind: b.kind, table: b.table, status: 'new', open: true, at: Date.now() };
  if (b.kind === 'request') {
    if (!['Call steward', 'Water', 'Bill'].includes(b.request)) throw fail(400, 'Unknown request');
    return { ...t, request: b.request };
  }
  if (b.kind !== 'order' || !Array.isArray(b.items) || !b.items.length || b.items.length > 40) throw fail(400, 'Invalid order');
  const items = b.items.map(i => {
    if (!prices.has(i?.id) || !Number.isInteger(i.qty) || i.qty < 1 || i.qty > 20) throw fail(400, 'Invalid item');
    return { id: i.id, qty: i.qty };
  });
  const sub = items.reduce((a, i) => a + prices.get(i.id) * i.qty, 0);
  return { ...t, items, note: String(b.note ?? '').slice(0, 300), total: Math.round(sub * (1 + HOTEL.taxRate)) };
}
async function api(req, id, ip) {
  if (req.method === 'POST' && !id) {
    const t = ticket(await body(req));
    if (orders.has(t.id)) return { id: t.id }; // a retry of an order we already have
    if (recent('table' + t.table).length >= 10 || recent('ip' + ip).length >= 120) throw fail(429, 'Please wait a moment');
    hit('table' + t.table); hit('ip' + ip);
    save(t);
    return { id: t.id };
  }
  if (req.method === 'GET' && id) { const t = orders.get(id); if (!t) throw fail(404, 'Not found'); return t; }
  if (req.method === 'GET') { staff(req, ip); return [...orders.values()].filter(t => t.open); }
  if (req.method === 'PATCH' && id) {
    staff(req, ip);
    const { status } = await body(req), t = orders.get(id);
    if (!t) throw fail(404, 'Not found');
    if (!['new', 'cooking', 'ready', 'served', 'cancelled'].includes(status)) throw fail(400, 'Unknown status');
    save({ ...t, status, open: status !== 'served' && status !== 'cancelled' });
    return { id };
  }
  throw fail(405, 'Not allowed');
}

const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2' };
const PUBLIC = /^\/(index\.html|cards\.html|styles\.css|(config|menu|site|orders|kitchen|table)\.js|(img|fonts|vendor)\/[\w-]+\.(jpg|svg|woff2|js))$/;
http.createServer(async (req, res) => {
  const ip = (TRUST_PROXY && req.headers['x-forwarded-for']?.split(',').pop().trim()) || req.socket.remoteAddress;
  const url = req.url.split('?')[0], m = url.match(/^\/api\/orders(?:\/([0-9a-f]{32}))?$/);
  const send = (code, type, data) => { res.writeHead(code, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': m || !/jpg|woff2/.test(url) ? 'no-cache' : 'public, max-age=86400' }); res.end(data); };
  try {
    if (m) return send(200, 'application/json', JSON.stringify(await api(req, m[1], ip)));
    const file = url === '/' ? '/index.html' : url;
    if (!PUBLIC.test(file)) return send(404, 'text/plain', 'Not found');
    let data = await fs.promises.readFile(path.join(__dirname, file));
    if (file === '/config.js') data += `\nHOTEL.api = '/api';\nHOTEL.siteUrl = ${JSON.stringify(PUBLIC_URL)};\n`;
    send(200, TYPES[file.split('.').pop()], data);
  } catch (e) {
    if (!e.code || typeof e.code !== 'number') { console.error(e); return send(500, 'application/json', '{"error":"Server error"}'); }
    send(e.code, 'application/json', JSON.stringify({ error: e.message }));
  }
}).listen(PORT, () => {
  console.log(`Zareen Mahal is open at http://localhost:${PORT}`);
  if (!process.env.KITCHEN_PIN) console.log(`Kitchen PIN for this run: ${PIN}`);
});
