// The page a guest sees after scanning the QR code or tapping the NFC card (#table-7).
{
  let table = 0, course = 'All', cart = {}, timers = [];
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
    cart[id] = (cart[id] || 0) + by;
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

  function showStatus(items, stage) {
    const steps = ['Received', 'In the kitchen', 'On its way'];
    $('#tStatus').hidden = false;
    $('#tStatus').innerHTML = `<b>Order for table ${table}</b>, ${items} ${items === 1 ? 'item' : 'items'}<ol>${steps.map((s, i) => `<li class="${i <= stage ? 'on' : ''}">${s}</li>`).join('')}</ol>${HOTEL.orderEndpoint ? '' : '<p class="small" style="margin-top:8px">Demo: progress is simulated and no kitchen was notified.</p>'}`;
  }
  $('#placeBtn').onclick = async () => {
    const items = count(), order = { table, note: $('#cartNote').value.trim(), items: Object.entries(cart).map(([id, qty]) => ({ id, name: byId(id).name, qty, price: byId(id).price })), total: Math.round(subtotal() * (1 + HOTEL.taxRate)) };
    $('#cartMsg').textContent = '';
    if (HOTEL.orderEndpoint) {
      $('#placeBtn').disabled = true;
      try {
        const r = await fetch(HOTEL.orderEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(order) });
        if (!r.ok) throw new Error(r.status);
      } catch { $('#placeBtn').disabled = false; $('#cartMsg').textContent = 'That did not reach the kitchen. Please try again or call a steward.'; return; }
    }
    cart = {}; store.set(key(), cart); $('#cartNote').value = ''; drawCart(); $('#cart').close();
    timers.forEach(clearTimeout); timers = [];
    showStatus(items, 0); scrollTo({ top: 0, behavior: 'smooth' });
    if (!HOTEL.orderEndpoint) timers = [setTimeout(() => showStatus(items, 1), 5000), setTimeout(() => showStatus(items, 2), 14000)];
  };

  $('#tChips').onclick = e => { const b = e.target.closest('button'); if (!b) return; const x = $('#tChips').scrollLeft; course = b.dataset.course; drawChips(); $('#tChips').scrollLeft = x; drawList(); };
  $('#tSearch').oninput = drawList;
  $('#tList').addEventListener('click', e => { const d = e.target.closest('[data-dish]'); if (d) showDish(d.dataset.dish, `<div data-slot="${d.dataset.dish}">${stepper(d.dataset.dish)}</div>`); });
  $('#cartBar').onclick = () => { drawCart(); $('#cart').showModal(); };
  $$('[data-call]').forEach(b => b.onclick = () => toast(b.dataset.call + (HOTEL.orderEndpoint ? '' : ' (demo)')));
  if (HOTEL.orderEndpoint) $$('[data-call]').forEach(b => b.onclick = async () => {
    try { const r = await fetch(HOTEL.orderEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ table, request: b.textContent }) }); toast(r.ok ? b.dataset.call : 'Please wave to a steward'); } catch { toast('Please wave to a steward'); }
  });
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
    $('#site').hidden = on; $('#tableView').hidden = !on;
    document.body.dataset.view = on ? 'table' : 'site';
    if (!on) { if (table) document.getElementById(location.hash.slice(1))?.scrollIntoView(); table = 0; return; }
    if (n !== table) { timers.forEach(clearTimeout); $('#tStatus').hidden = true; }
    table = n; $('#tNo').textContent = n;
    cart = Object.fromEntries(Object.entries(store.get(key()) || {}).filter(([id, q]) => byId(id) && q > 0));
    scrollTo({ top: 0, behavior: 'instant' });
    drawChips(); drawList(); drawCart(); welcome();
  }
  addEventListener('hashchange', route); route();
}
