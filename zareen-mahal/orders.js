// Carries orders and requests between table phones and the kitchen screen.
//   server : server.js is running (it sets HOTEL.api). Use this with real guests.
//   shared : the hosted preview's database. Only people allowed to edit it can send.
//   device : no connection. Orders stay in this browser, for trying things out.
window.Orders = (() => {
  const KEY = 'zareen-orders', local = new Set();
  let mode = HOTEL.api ? 'server' : 'device', db = null, pin = '', memory = [];
  try { pin = sessionStorage.getItem('zareen-pin') || ''; } catch {}

  const newId = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  const isOpen = s => s !== 'served' && s !== 'cancelled';
  const readLocal = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return memory; } };
  const writeLocal = list => { memory = list; try { localStorage.setItem(KEY, JSON.stringify(list.slice(-200))); } catch {} local.forEach(f => f()); };
  addEventListener('storage', e => { if (e.key === KEY) local.forEach(f => f()); });

  async function api(path, options = {}) {
    const r = await fetch(HOTEL.api + path, { ...options, headers: { 'Content-Type': 'application/json', ...(pin && { 'X-Kitchen-Pin': pin }) }, signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw Object.assign(new Error('Request failed'), { status: r.status });
    return r.json();
  }
  // Repeats a request until stopped. The next one starts only after the last has finished.
  function poll(work, failed, ms) {
    let timer, stopped = false;
    const run = async () => { try { const v = await work(); if (!stopped) v(); } catch (e) { if (!stopped) failed(e); } if (!stopped) timer = setTimeout(run, ms); };
    run();
    return () => { stopped = true; clearTimeout(timer); };
  }

  const ready = (async () => {
    if (HOTEL.api || !window.claude?.use) return;
    const found = window.claude.use('db').then(d => { if (d) { db = d; mode = 'shared'; } }).catch(() => {});
    await Promise.race([found, new Promise(r => setTimeout(r, 8000))]);
  })();

  async function put(id, full) {
    if (mode === 'shared') {
      try { await db.doc('orders/' + id).set(full); }
      catch (e) { if (!['invalid_argument', 'not_granted', 'capability_disabled'].includes(e.code)) throw e; mode = 'device'; }
    }
    if (mode === 'device') writeLocal([...readLocal().filter(t => t.id !== id), { id, ...full }]);
  }

  const load = async id => mode === 'shared' ? (await db.doc('orders/' + id).get()).data() : readLocal().find(t => t.id === id);
  const change = async (id, c) => { if (mode === 'shared') await db.doc('orders/' + id).update(c); else writeLocal(readLocal().map(t => t.id === id ? { ...t, ...c } : t)); };
  // Previews only: paying a bill releases its waiting orders to the kitchen, and undoing it takes them back.
  async function applyPaid(bill, id, paid) {
    for (const oid of bill.orders || []) {
      const o = await load(oid);
      if (!o) continue;
      await change(oid, paid ? { paidBy: id, held: false, open: isOpen(o.status), ...(o.held && { at: Date.now() }) }
        : { paidBy: null, ...(o.prepay && o.status === 'new' && { held: true, open: false }) });
    }
  }

  return {
    ready, isOpen, newId,
    get mode() { return mode; },
    setPin(p) { pin = p; try { sessionStorage.setItem('zareen-pin', p); } catch {} },

    // ticket: { kind: 'order' | 'request', table, items: [{ id, qty }], note, request, prepay }
    // A prepay order is held back from the kitchen until its bill is paid.
    async send(ticket, id = newId()) {
      await ready;
      const full = { ...ticket, status: 'new', open: !ticket.prepay, held: !!ticket.prepay, at: Date.now() };
      if (mode === 'server') {
        const r = await api('/orders', { method: 'POST', body: JSON.stringify({ id, ...ticket }) });
        if (r.held && !ticket.prepay) await this.release(id); // an earlier try got through as pay-now
      }
      else await put(id, full);
      return id;
    },

    // Guest: send a held order to the kitchen now and pay later.
    async release(id) {
      if (mode === 'server') return api(`/orders/${id}/release`, { method: 'POST', body: '{}' });
      await change(id, { held: false, prepay: false, open: true, at: Date.now() });
    },
    // Guest: take back an order that the kitchen has not received.
    async discard(id, billId) {
      if (mode === 'server') return api(`/orders/${id}/discard`, { method: 'POST', body: '{}' });
      if (billId) await change(billId, { status: 'cancelled', open: false });
      await change(id, { status: 'cancelled', held: false, open: false });
    },

    // bill: { kind: 'bill', table, orders: [ids], tip, method, online, room, name }
    // Resolves to { pay } with Razorpay details when the server takes the payment online.
    // The server works out the total itself. `total` is only used in previews.
    async sendBill(bill, id, total) {
      await ready;
      if (mode === 'server') return api('/orders', { method: 'POST', body: JSON.stringify({ id, ...bill }) });
      await put(id, { ...bill, total, paid: false, status: 'new', open: !bill.online, at: Date.now() });
      return {};
    },
    // Asks the server to check a finished Razorpay payment. The money may have moved, so retry before giving up.
    async confirm(id, r) {
      for (let i = 0; ; i++) {
        try { return await api(`/orders/${id}/confirm`, { method: 'POST', body: JSON.stringify({ payment: r.razorpay_payment_id, signature: r.razorpay_signature }) }); }
        catch (e) { if (i === 3) throw Object.assign(e, { paying: true }); await new Promise(ok => setTimeout(ok, 1500)); }
      }
    },

    // Follow one ticket (guest side). Calls back with the ticket.
    watch(id, next) {
      let stop = () => {}, ended = false;
      ready.then(() => {
        if (ended) return;
        if (mode === 'server') stop = poll(async () => { const t = await api('/orders/' + id); return () => next(t); }, () => {}, 4000);
        else if (mode === 'shared') stop = db.doc('orders/' + id).onSnapshot(s => s.exists && next({ id, ...s.data() }), () => {});
        else { const f = () => { const t = readLocal().find(t => t.id === id); if (t) next(t); }; local.add(f); f(); stop = () => local.delete(f); }
      });
      return () => { ended = true; stop(); };
    },

    // Follow every open ticket (kitchen side). state: 'live' | 'lost' | 'pin'
    watchOpen(next, state) {
      let stop = () => {}, ended = false;
      ready.then(() => {
        if (ended) return;
        if (mode === 'server') stop = poll(async () => { const l = await api('/orders'); return () => { state('live'); next(l); }; }, e => state(e.status === 401 ? 'pin' : e.status === 429 ? 'wait' : 'lost'), 2500);
        else if (mode === 'shared') {
          const late = setTimeout(() => state('lost'), 10000);
          const off = db.collection('orders').where('open', '==', true).onSnapshot(s => {
            if (!s.metadata.fromCache) { clearTimeout(late); state('live'); }
            next(s.docs.map(d => ({ id: d.id, ...d.data() })));
          }, () => { clearTimeout(late); state('lost'); });
          stop = () => { clearTimeout(late); off(); };
        } else { const f = () => next(readLocal().filter(t => t.open)); local.add(f); state('live'); f(); stop = () => local.delete(f); }
      });
      return () => { ended = true; stop(); };
    },

    // extra: { paid } for bills in previews. The server decides that by itself.
    async setStatus(id, status, extra = {}) {
      if (mode === 'server') await api('/orders/' + id, { method: 'PATCH', body: JSON.stringify({ status }) });
      else {
        const before = await load(id);
        await change(id, { status, open: isOpen(status), ...extra });
        if (before?.kind === 'bill' && 'paid' in extra && !!before.paid !== extra.paid) await applyPaid(before, id, extra.paid);
        if (before?.kind === 'order' && before.paidBy) {
          if (status === 'cancelled') await change(before.paidBy, { refund: 'cancelled', status: 'new', open: true });
          else if (before.status === 'cancelled') await change(before.paidBy, { refund: null });
        }
      }
    }
  };
})();
