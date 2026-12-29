// Serves the site and passes orders from tables to the kitchen. No dependencies.
// KITCHEN_PIN=... PUBLIC_URL=https://... PORT=8080 node server.js
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), zlib = require('zlib');
const zipped = new Map();
const { PORT = 8080, PUBLIC_URL = '', TRUST_PROXY, DATA_DIR = path.join(__dirname, 'data') } = process.env;
const { RAZORPAY_KEY_ID: RZP_KEY, RAZORPAY_KEY_SECRET: RZP_SECRET, RAZORPAY_WEBHOOK_SECRET: RZP_HOOK, RAZORPAY_API = 'https://api.razorpay.com' } = process.env;
const ONLINE = !!(RZP_KEY && RZP_SECRET);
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
async function text(req, max) {
  const parts = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > max) throw fail(413, 'Too large'); parts.push(c); }
  return Buffer.concat(parts).toString('utf8');
}
async function body(req) {
  const s = await text(req, 10000);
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
  if (b.kind === 'bill') return bill(b, t);
  if (b.kind !== 'order' || !Array.isArray(b.items) || !b.items.length || b.items.length > 40) throw fail(400, 'Invalid order');
  const items = b.items.map(i => {
    if (!prices.has(i?.id) || !Number.isInteger(i.qty) || i.qty < 1 || i.qty > 20) throw fail(400, 'Invalid item');
    return { id: i.id, qty: i.qty };
  });
  const sub = items.reduce((a, i) => a + prices.get(i.id) * i.qty, 0);
  const prepay = !!HOTEL.payFirst || b.prepay === true; // held back from the kitchen until paid
  return { ...t, items, ...(prepay && { prepay, held: true, open: false }), note: String(b.note ?? '').slice(0, 300), total: Math.round(sub * (1 + HOTEL.taxRate)) };
}
const billsFor = ids => [...orders.values()].filter(t => t.kind === 'bill' && t.orders.some(o => ids.includes(o)));
function bill(b, t) {
  const ids = [...new Set(Array.isArray(b.orders) ? b.orders.slice(0, 40) : [])], list = ids.map(id => orders.get(id));
  // Order ids are long random secrets, so only the phone that ordered can bill them.
  if (!ids.length || list.some(o => o?.kind !== 'order' || o.table !== t.table || o.status === 'cancelled')) throw fail(400, 'Invalid orders');
  if (billsFor(ids).some(x => x.paid)) throw fail(409, 'Already paid');
  const online = ['upi', 'card', 'netbanking'].includes(b.method);
  if (online ? !ONLINE : !['cash', 'machine', 'room'].includes(b.method)) throw fail(400, 'Unknown payment method');
  if (![0, 5, 10].includes(b.tip)) throw fail(400, 'Invalid tip');
  const sub = list.flatMap(o => o.items).reduce((a, i) => a + (prices.get(i.id) ?? 0) * i.qty, 0);
  const out = { ...t, orders: ids, tip: b.tip, method: b.method, online, paid: false, open: !online, total: Math.round(sub * (1 + HOTEL.taxRate)) + Math.round(sub * b.tip / 100) };
  if (b.method === 'room') {
    if (!/^[A-Za-z0-9-]{1,6}$/.test(b.room) || typeof b.name !== 'string' || !b.name.trim()) throw fail(400, 'Room and surname needed');
    Object.assign(out, { room: b.room, name: b.name.trim().slice(0, 40) });
  }
  return out;
}

// Marks a bill's orders as paid, which releases any held ones to the kitchen. Undoing it takes them back.
function applyPaid(b, paid) {
  b.orders.map(id => orders.get(id)).forEach(o => save(paid
    ? { ...o, paidBy: b.id, held: false, open: isOpen(o.status), ...(o.held && { at: Date.now() }) }
    : { ...o, paidBy: null, ...(o.prepay && o.status === 'new' && { held: true, open: false }) }));
}
const isOpen = s => s !== 'served' && s !== 'cancelled';
// Guest actions on an order the kitchen has not received
function held(id, action) {
  const o = orders.get(id);
  if (o?.kind !== 'order') throw fail(404, 'Not found');
  if (action === 'release') {
    if (HOTEL.payFirst) throw fail(409, 'Payment comes first');
    if (o.held) save({ ...o, held: false, prepay: false, open: true, at: Date.now() });
  } else {
    if (!o.held) throw fail(409, 'The kitchen already has this order');
    billsFor([id]).filter(x => !x.paid).forEach(x => save({ ...x, status: 'cancelled', open: false }));
    save({ ...o, held: false, status: 'cancelled', open: false });
  }
  return { id };
}

// Razorpay
async function razorpay(path, data) {
  const r = await fetch(RAZORPAY_API + '/v1' + path, { method: data ? 'POST' : 'GET', signal: AbortSignal.timeout(10000), body: data && JSON.stringify(data),
    headers: { Authorization: 'Basic ' + Buffer.from(`${RZP_KEY}:${RZP_SECRET}`).toString('base64'), 'Content-Type': 'application/json' } }).catch(() => null);
  if (!r?.ok) { console.error('Razorpay', path, r?.status ?? 'no answer'); throw fail(502, 'Payment service unavailable'); }
  return r.json();
}
const signed = (data, secret, sig) => typeof sig === 'string' && same(crypto.createHmac('sha256', secret).update(data).digest('hex'), sig);
const payInfo = t => ({ id: t.id, held: t.held, ...(t.online && { pay: { key: RZP_KEY, order: t.rzpOrder, amount: t.total * 100 } }) });
function markPaid(id, payment) {
  const t = orders.get(id);
  if (t.paid) return;
  const others = billsFor(t.orders).filter(x => x.id !== id);
  save({ ...t, paid: true, payment, status: 'new', open: true, ...(others.some(x => x.paid) ? { refund: 'twice' } : t.orders.some(o => orders.get(o).status === 'cancelled') && { refund: 'cancelled' }) }); // open, so staff see it
  if (!others.some(x => x.paid)) applyPaid(t, true);
  others.filter(x => !x.paid && x.status !== 'cancelled').forEach(x => save({ ...x, status: 'cancelled', open: false }));
}
// Trust nothing but Razorpay's own record: right order, right amount, money captured.
async function settle(t, paymentId) {
  if (!/^pay_\w+$/.test(paymentId)) throw fail(400, 'Invalid payment');
  let p = await razorpay('/payments/' + paymentId);
  const right = p.order_id === t.rzpOrder && p.amount === t.total * 100 && p.currency === 'INR';
  if (!right) throw fail(400, 'Payment does not match this bill');
  if (p.status === 'authorized') p = await razorpay(`/payments/${paymentId}/capture`, { amount: p.amount, currency: 'INR' });
  if (p.status !== 'captured') throw fail(402, 'Not paid yet');
  markPaid(t.id, paymentId);
}
async function webhook(req) {
  const raw = await text(req, 200000);
  if (!RZP_HOOK || !signed(raw, RZP_HOOK, req.headers['x-razorpay-signature'])) throw fail(400, 'Bad signature');
  const p = JSON.parse(raw).payload?.payment?.entity, t = p && [...orders.values()].find(t => t.rzpOrder && t.rzpOrder === p.order_id);
  if (t && !t.paid && ['authorized', 'captured'].includes(p.status)) await settle(t, p.id);
  return { ok: true };
}
async function confirm(req, id) {
  const { payment, signature } = await body(req), t = orders.get(id);
  if (!t?.rzpOrder) throw fail(404, 'Not found');
  if (!signed(`${t.rzpOrder}|${payment}`, RZP_SECRET, signature)) throw fail(400, 'Bad signature');
  if (!t.paid) await settle(t, payment);
  return { id, paid: true };
}

async function api(req, id, ip) {
  if (req.method === 'POST' && !id) {
    const b = await body(req);
    if (orders.has(b.id)) return payInfo(orders.get(b.id)); // a retry of something we already have
    const t = ticket(b);
    if (recent('table' + t.table).length >= 10 || recent('ip' + ip).length >= 120) throw fail(429, 'Please wait a moment');
    hit('table' + t.table); hit('ip' + ip);
    if (t.online) t.rzpOrder = (await razorpay('/orders', { amount: t.total * 100, currency: 'INR', receipt: t.id, notes: { table: String(t.table) } })).id;
    if (t.kind === 'bill') {
      const others = billsFor(t.orders);
      if (others.some(x => x.paid)) throw fail(409, 'Already paid');
      others.filter(x => x.status !== 'cancelled').forEach(x => save({ ...x, status: 'cancelled', open: false })); // the newest choice replaces earlier ones
    }
    save(t);
    return payInfo(t);
  }
  if (req.method === 'GET' && id) { const t = orders.get(id); if (!t) throw fail(404, 'Not found'); return t; }
  if (req.method === 'GET') { staff(req, ip); return [...orders.values()].filter(t => t.open); }
  if (req.method === 'PATCH' && id) {
    staff(req, ip);
    const { status } = await body(req), t = orders.get(id);
    if (!t) throw fail(404, 'Not found');
    if (!['new', 'cooking', 'ready', 'served', 'cancelled'].includes(status)) throw fail(400, 'Unknown status');
    if (t.held) throw fail(409, 'Waiting for payment');
    if (t.kind === 'bill' && t.online && !t.paid) throw fail(409, 'Razorpay has not confirmed this payment');
    if (t.kind === 'bill' && !t.online && status !== 'cancelled' && billsFor(t.orders).some(x => x.id !== id && x.paid)) throw fail(409, 'Already paid another way');
    save({ ...t, status, ...(t.kind === 'bill' && !t.online && { paid: status === 'served' }), open: isOpen(status) });
    if (t.kind === 'bill' && !t.online && t.paid !== (status === 'served')) applyPaid(t, status === 'served');
    if (t.kind === 'order' && t.paidBy) { // a paid order was cancelled, or the cancellation undone
      const b = orders.get(t.paidBy);
      if (status === 'cancelled') save({ ...b, refund: 'cancelled', status: 'new', open: true });
      else if (t.status === 'cancelled' && b.refund === 'cancelled') save({ ...b, refund: null });
    }
    return { id };
  }
  throw fail(405, 'Not allowed');
}

const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2' };
const PUBLIC = /^\/(index\.html|cards\.html|styles\.css|pair\.css|(config|menu|site|orders|pay|kitchen|table|depth|scene|photos|forms|hall|walk|auto|ride|motion|smooth|pair)\.js|(img|img\/depth|fonts|vendor)\/[\w-]+\.(jpg|svg|woff2|js))$/;
http.createServer(async (req, res) => {
  const ip = (TRUST_PROXY && req.headers['x-forwarded-for']?.split(',').pop().trim()) || req.socket.remoteAddress;
  const url = req.url.split('?')[0], m = url.match(/^\/api\/orders(?:\/([0-9a-f]{32})(?:\/(confirm|release|discard))?)?$/), hook = url === '/api/razorpay';
  const send = (code, type, data) => { res.writeHead(code, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': m || hook || !/jpg|woff2|vendor/.test(url) ? 'no-cache' : 'public, max-age=86400' }); res.end(data); };
  try {
    if (hook && req.method === 'POST') return send(200, 'application/json', JSON.stringify(await webhook(req)));
    if (m?.[2] && req.method === 'POST') return send(200, 'application/json', JSON.stringify(m[2] === 'confirm' ? await confirm(req, m[1]) : held(m[1], m[2])));
    if (m && !m[2]) return send(200, 'application/json', JSON.stringify(await api(req, m[1], ip)));
    const file = url === '/' ? '/index.html' : url;
    if (!PUBLIC.test(file)) return send(404, 'text/plain', 'Not found');
    let data = await fs.promises.readFile(path.join(__dirname, file));
    if (file === '/config.js') data += `\nHOTEL.api = '/api';\nHOTEL.payOnline = ${ONLINE};\nHOTEL.siteUrl = ${JSON.stringify(PUBLIC_URL)};\n`;
    if (file.startsWith('/vendor/') && /\bgzip\b/.test(req.headers['accept-encoding'])) { // the 3D library is large
      if (!zipped.has(file)) zipped.set(file, zlib.gzipSync(data));
      res.setHeader('Content-Encoding', 'gzip'); res.setHeader('Vary', 'Accept-Encoding'); data = zipped.get(file);
    }
    send(200, TYPES[file.split('.').pop()], data);
  } catch (e) {
    if (!e.code || typeof e.code !== 'number') { console.error(e); return send(500, 'application/json', '{"error":"Server error"}'); }
    send(e.code, 'application/json', JSON.stringify({ error: e.message }));
  }
}).listen(PORT, () => {
  console.log(`Zareen Mahal is open at http://localhost:${PORT}`);
  console.log(ONLINE ? `Online payment is on${RZP_KEY.startsWith('rzp_test_') ? ' (test keys, no real money)' : ''}` : 'Online payment is off: no Razorpay keys');
  if (ONLINE && !RZP_HOOK) console.log('Warning: set RAZORPAY_WEBHOOK_SECRET, or payments from phones that lose signal may be missed');
  if (!process.env.KITCHEN_PIN) console.log(`Kitchen PIN for this run: ${PIN}`);
});
