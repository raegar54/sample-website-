// The page a guest sees after scanning the QR code or tapping the NFC card (#table-7).
{
  let table = 0, course = 'All', cart = {};
  const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const key = () => 'zareen-cart-' + table;
  const count = () => Object.values(cart).reduce((a, b) => a + b, 0);
  const subtotal = () => Object.entries(cart).reduce((a, [id, q]) => a + byId(id).price * q, 0);
  let toastTimer;
  const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 2600); };

  const stepper = id => cart[id]
    ? `<div class="qty"><button data-step="-1" data-id="${id}" aria-label="One less ${byId(id).name}">−</button><output>${cart[id]}</output><button data-step="1" data-id="${id}" aria-label="One more ${byId(id).name}">+</button></div>`
    : `<button class="add" data-step="1" data-id="${id}" aria-label="Add ${byId(id).name}">Add</button>`;

  const courses = ['All', 'Signatures', 'Vegetarian', ...new Set(MENU.map(d => d.course))];
  function drawChips() { $('#tChips').innerHTML = courses.map(c => `<button data-course="${c}" aria-pressed="${c === course}">${c}</button>`).join(''); }
  function drawList() {
    const q = $('#tSearch').value.trim().toLowerCase();
    const list = MENU.filter(d => (course === 'All' || (course === 'Signatures' ? d.signature : course === 'Vegetarian' ? d.diet === 'veg' : d.course === course))
      && (!q || (d.name + d.text + d.made).toLowerCase().includes(q)));
    $('#tList').innerHTML = [...new Set(list.map(d => d.course))].map(c => `<h2>${c}</h2>` + list.filter(d => d.course === c).map(d =>
      `<div class="t-dish"><button class="t-open" data-dish="${d.id}"><b>${mark(d)}${d.name}</b><strong>${inr(d.price)}</strong><span>${d.text}</span></button><div class="t-side"><img src="img/${d.img}.jpg" alt="" loading="lazy"><div data-slot="${d.id}">${stepper(d.id)}</div></div></div>`).join('')).join('')
      || '<p style="padding:32px 0">No dish matches that. Try another word or choose All.</p>';
  }
  function drawCart() {
    const n = count(), sub = subtotal(), tax = sub * HOTEL.taxRate;
    $('#cartBar').hidden = !n;
    $('#cartBar').innerHTML = `<span>${n} ${n === 1 ? 'item' : 'items'}, view order</span><span>${inr(sub)}</span>`;
    $$('[data-slot]').forEach(s => { s.innerHTML = stepper(s.dataset.slot); });
    $('#cartLines').innerHTML = Object.keys(cart).map(id => `<div class="line-i"><span>${byId(id).name}</span>${stepper(id)}<span>${inr(byId(id).price * cart[id])}</span></div>`).join('') || '<p>Nothing here yet. Add a dish to begin.</p>';
    $('#cartSum').innerHTML = n ? `<p class="sum"><span>Dishes</span><span>${inr(sub)}</span></p><p class="sum"><span>Taxes (${HOTEL.taxRate * 100}%)</span><span>${inr(tax)}</span></p><p class="sum total"><span>Total</span><span>${inr(sub + tax)}</span></p>` : '';
    $('#placeBtn').disabled = !n;
  }
  function step(id, by) {
    sendId = null; // a changed order is a new order
    cart[id] = Math.min(20, (cart[id] || 0) + by);
    if (cart[id] <= 0) delete cart[id];
    store.set(key(), cart); drawCart();
  }
  document.addEventListener('click', e => {
    const s = e.target.closest('[data-step]');
    if (!s) return;
    const { id } = s.dataset, by = +s.dataset.step, home = s.closest('[data-slot],#cartLines');
    step(id, by);
    home?.querySelector(`[data-id="${id}"][data-step="${by}"],[data-id="${id}"]`)?.focus({ preventScroll: true });
  });

  // Orders sent from this phone, followed until they are served
  let mine = [], bills = new Map(), watching = [], sendId = null;
  const STEPS = { new: 0, cooking: 1, ready: 2, served: 3 };
  const billOf = o => o.bill && bills.get(o.bill)?.t;
  const unpaid = () => mine.filter(o => o.t && o.t.status !== 'cancelled' && !billOf(o)?.paid);
  const items = t => (t.items || []).map(i => ({ dish: byId(i.id), qty: +i.qty || 0 })).filter(l => l.dish);
  function drawStatus() {
    const live = mine.filter(o => o.t), due = unpaid();
    $('#tStatus').hidden = !live.length;
    const orders = live.filter(({ t }, i) => i < 3 || t.status !== 'served').map(({ t }) => {
      const n = items(t).reduce((a, l) => a + l.qty, 0), stage = STEPS[t.status];
      const head = `<b>Your order</b>, ${n} ${n === 1 ? 'item' : 'items'}`;
      if (t.status === 'cancelled') return `<div>${head}<p>The kitchen could not take this order. A steward will help you.</p></div>`;
      return `<div>${head}<ol>${['Received', 'Cooking', 'Coming out', 'Served'].map((s, i) => `<li class="${i <= stage ? 'on' : ''}">${s}</li>`).join('')}</ol></div>`;
    }).join('');
    const seen = [...bills.values()].map(b => b.t).filter(Boolean).map(t => {
      if (t.paid) return `<p class="paid"><b>Paid ${inr(+t.total || 0)}</b>${t.demo ? ' (demo, no money moved)' : ''}, ${wayName(t.method)}. Receipt ${t.id.slice(0, 8).toUpperCase()}. Thank you.</p>`;
      if (t.status === 'cancelled') return due.some(o => o.bill === t.id) ? '<p>We could not complete that way of paying. Please choose another.</p>' : '';
      return t.online ? '' : `<p>${wayName(t.method)}, ${inr(+t.total || 0)}. A steward is coming to you.</p>`;
    }).join('');
    const asked = due.length && due.every(o => { const b = billOf(o); return b && b.open && !b.online; });
    $('#tStatus').innerHTML = orders + seen + (due.length ? `<button class="btn" id="tPay">${asked ? 'Pay another way' : 'View bill and pay'}</button>` : '')
      + (Orders.mode === 'device' ? '<p class="small">Preview: this order is only on this device. <a href="#kitchen">Open the kitchen screen</a> to move it along.</p>' : '');
  }
  const mineKey = () => 'zareen-mine-' + table;
  function follow() {
    watching.forEach(f => f());
    // This phone's orders from the past four hours, newest first
    mine = (store.get(mineKey()) || []).filter(o => Date.now() - o.at < 4 * 3600e3).reverse();
    bills = new Map(mine.filter(o => o.bill).map(o => [o.bill, {}]));
    drawStatus();
    watching = [...mine.map(o => Orders.watch(o.id, t => { o.t = t; drawStatus(); })),
      ...[...bills].map(([id, b]) => Orders.watch(id, t => { b.t = t; drawStatus(); }))];
  }
  function bill() {
    const due = unpaid();
    if (!due.length) return false;
    const lines = new Map();
    due.forEach(o => items(o.t).forEach(l => lines.set(l.dish.id, { dish: l.dish, qty: (lines.get(l.dish.id)?.qty || 0) + l.qty })));
    const ids = due.map(o => o.id), k = mineKey(), forTable = table;
    openBill({ table, orders: ids, lines: [...lines.values()], placed(billId) {
      store.set(k, (store.get(k) || []).map(o => ids.includes(o.id) ? { ...o, bill: billId } : o));
      if (table === forTable) follow();
    } });
    return true;
  }
  $('#tStatus').addEventListener('click', e => { if (e.target.id === 'tPay') bill(); });
  $('#placeBtn').onclick = async () => {
    const btn = $('#placeBtn'), forTable = table;
    btn.disabled = true; btn.textContent = 'Sending'; $('#cartMsg').textContent = '';
    sendId ||= [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
    try {
      const id = await Orders.send({ kind: 'order', table, note: $('#cartNote').value.trim(), items: Object.entries(cart).map(([id, qty]) => ({ id, qty })) }, sendId);
      sendId = null;
      const k = 'zareen-mine-' + forTable;
      store.set(k, [...(store.get(k) || []).slice(-29), { id, at: Date.now() }]);
      cart = {}; store.set('zareen-cart-' + forTable, cart); $('#cartNote').value = ''; drawCart(); $('#cart').close();
      if (table === forTable) { follow(); scrollTo({ top: 0, behavior: 'smooth' }); }
    } catch { $('#cartMsg').textContent = 'That did not reach the kitchen. Please try again or call a steward.'; }
    btn.textContent = 'Send to kitchen'; btn.disabled = !count();
  };
  $$('[data-call]').forEach(b => b.onclick = async () => {
    if (b.dataset.call === 'Bill' && bill()) return;
    b.disabled = true;
    try { await Orders.send({ kind: 'request', table, request: b.dataset.call }); toast(Orders.mode === 'device' ? 'Preview: saved on this device only' : 'Sent. We are on our way'); }
    catch { toast('That did not send. Please wave to a steward'); }
    setTimeout(() => { b.disabled = false; }, 4000);
  });

  $('#tChips').onclick = e => { const b = e.target.closest('button'); if (!b) return; const x = $('#tChips').scrollLeft; course = b.dataset.course; drawChips(); $('#tChips').scrollLeft = x; drawList(); };
  $('#tSearch').oninput = drawList;
  $('#tList').addEventListener('click', e => { const d = e.target.closest('[data-dish]'); if (d) showDish(d.dataset.dish, `<div data-slot="${d.dataset.dish}">${stepper(d.dataset.dish)}</div>`); });
  $('#cartBar').onclick = () => { drawCart(); $('#cart').showModal(); };
  $('#tExit').onclick = () => { location.hash = 'top'; };
  $('#tLinks').innerHTML = linkCards();
  $('#tWifi').innerHTML = `<span><b>Wi-Fi: ${HOTEL.wifi.network}</b><br>Password: ${HOTEL.wifi.password}</span><button>Copy</button>`;
  $('#tWifi button').onclick = () => navigator.clipboard.writeText(HOTEL.wifi.password).then(() => toast('Password copied')).catch(() => toast('Press and hold the password to copy it'));

  function welcome() {
    $('#welcome').innerHTML = `<div class="ph"><img src="img/dastaan.jpg" alt=""></div><div class="in"><h2>Welcome to table ${table}</h2><p>Order from here whenever you are ready.</p><button class="btn" data-close>See the menu</button><div class="links">${linkCards()}</div></div>`;
    $('#welcome').showModal();
  }
  function route() {
    const n = +(location.hash.match(/^#table-(\d+)$/) || [])[1], on = n >= 1 && n <= HOTEL.tables;
    $$('dialog[open]').forEach(d => d.close());
    const kitchen = location.hash === '#kitchen';
    $('#site').hidden = on || kitchen; $('#tableView').hidden = !on; $('#kitchenView').hidden = !kitchen;
    const was = document.body.dataset.view;
    document.body.dataset.view = on ? 'table' : kitchen ? 'kitchen' : 'site';
    if (!on) { watching.forEach(f => f()); watching = []; }
    if (kitchen) { table = 0; scrollTo(0, 0); Kitchen.open(); return; }
    Kitchen.close();
    if (!on) { if (was && was !== 'site') document.getElementById(location.hash.slice(1))?.scrollIntoView(); table = 0; return; }
    table = n; $('#tNo').textContent = n;
    cart = Object.fromEntries(Object.entries(store.get(key()) || {}).filter(([id, q]) => byId(id) && q > 0));
    scrollTo({ top: 0, behavior: 'instant' });
    drawChips(); drawList(); drawCart(); follow(); welcome();
  }
  addEventListener('hashchange', route); route();
}
