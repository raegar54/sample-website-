// The guest's phone and the kitchen screen, side by side on one page. An order placed on the phone reaches the kitchen at once.
// It is a sample: everything stays on this page, nothing is sent and no money moves. The section plays itself; anyone can take over by tapping.
window.Pair = (() => {
  const NEXT = { new: ['cooking', 'Start cooking'], cooking: ['ready', 'Mark ready'], ready: ['served', 'Served'] }, STEPS = ['new', 'cooking', 'ready', 'served'];
  const DIETS = { veg: 'Vegetarian', egg: 'Contains egg', non: 'Non-vegetarian' }, PAY = [['UPI', 'Google Pay, PhonePe, Paytm'], ['Card', 'Credit or debit'], ['Cash', 'We bring the bill']];
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const mark = d => `<i class="diet ${d}" role="img" aria-label="${DIETS[d]}"></i>`;
  let o, root, phone, board, tabs, table, screen, cart, note, way, diet, orders, calls, side, nid = 1, idle = 0, touched = 0;
  const dish = id => o.items.find(d => d.id === id), lines = c => Object.entries(c).map(([id, n]) => ({ d: dish(id), n }));
  const sum = c => { const net = lines(c).reduce((a, l) => a + l.d.price * l.n, 0), tax = Math.round(net * (o.tax || 0)); return { net, tax, all: net + tax }; }, count = c => Object.values(c).reduce((a, b) => a + b, 0);
  const mine = () => orders.filter(x => x.mine), due = () => mine().filter(x => !x.paid && !x.cash);
  const askCash = () => { if (!calls.some(c => c.mine && c.what === 'Bill, cash')) calls.push({ id: nid++, table, mine: true, what: 'Bill, cash' }); }; // one call covers every cash order still open

  function fresh() {
    screen = 'hello'; cart = {}; note = ''; way = ''; diet = 'all'; calls = []; side = 'guest'; idle = 0;
    orders = o.others.map(([t, status, mins, items, paid]) => ({ id: nid++, table: t, status, at: Date.now() - mins * 60000, items, paid }));
  }
  const step = id => cart[id] ? `<span class="pr-qty"><button type="button" data-less="${id}" aria-label="One less ${esc(dish(id).name)}">−</button><b>${cart[id]}</b><button type="button" data-more="${id}" aria-label="One more ${esc(dish(id).name)}">+</button></span>` : `<button type="button" class="pr-add" data-more="${id}" aria-label="Add ${esc(dish(id).name)}">Add</button>`;
  const total = c => { const s = sum(c); return (s.tax ? `<p><span>Dishes</span><span>${inr(s.net)}</span></p><p><span>Taxes (${o.tax * 100}%)</span><span>${inr(s.tax)}</span></p>` : '') + `<p class="all"><span>Total${s.tax ? '' : ', taxes included'}</span><span>${inr(s.all)}</span></p>`; };
  const help = () => `<div class="pr-help">${['Call staff', 'Water'].map(w => { const on = calls.some(c => c.mine && c.what === w); return `<button type="button" data-call="${w}"${on ? ' disabled' : ''}>${on ? 'On the way' : w}</button>`; }).join('')}</div>`;
  const top = (t, back) => `<header class="pr-top">${back ? `<button type="button" data-go="${back}" aria-label="Back">‹</button>` : ''}<b>${t}</b><span>Table ${table}</span></header>`;

  const SCREENS = {
    hello: () => `<div class="pr-hello"><img src="${o.photo}" alt=""><div><p>${esc(o.name)}</p><h3>Welcome to table ${table}</h3><button type="button" class="pr-main" data-go="menu">See the menu</button>
      <div class="pr-links">${o.links.map(([n, t, u]) => `<a href="${u}" target="_blank" rel="noopener"><b>${n}</b><small>${esc(t)}</small></a>`).join('')}</div></div></div>`,
    menu: () => { const list = o.items.filter(d => diet === 'all' || d.diet === diet), n = count(cart);
      return top('Menu', 'hello') + `<div class="pr-scroll">${help()}<div class="pr-chips">${[['all', 'All'], ['veg', 'Veg'], ['egg', 'Egg'], ['non', 'Non-veg']].map(([k, t]) => `<button type="button" data-diet-is="${k}" aria-pressed="${k === diet}">${k === 'all' ? '' : mark(k)}${t}</button>`).join('')}</div>
        ${[...new Set(list.map(d => d.group))].map(g => `<h4>${esc(g)}</h4>` + list.filter(d => d.group === g).map(d => `<div class="pr-dish" data-row="${d.id}"><img src="${d.photo}" alt="" loading="lazy"><div><b>${mark(d.diet)}${esc(d.name)}</b><span>${inr(d.price)}</span></div>${step(d.id)}</div>`).join('')).join('')}</div>`
        + (n ? `<button type="button" class="pr-main pr-bar" data-go="cart"><span>${n} ${n === 1 ? 'item' : 'items'}</span><span>View order, ${inr(sum(cart).net)}</span></button>` : ''); },
    cart: () => top('Your order', 'menu') + `<div class="pr-scroll">${lines(cart).map(({ d, n }) => `<div class="pr-line"><span>${mark(d.diet)}${esc(d.name)}</span>${step(d.id)}<b>${inr(d.price * n)}</b></div>`).join('')}
      <label class="pr-note">Note for the kitchen<input data-note maxlength="80" value="${esc(note)}" placeholder="Less spice, no nuts" autocomplete="off"></label><div class="pr-sum">${total(cart)}</div>${ways()}</div>
      <div class="pr-foot"><button type="button" class="pr-main" data-pay="now"${way ? '' : ' disabled'}>${!way ? 'Choose how to pay' : way === 'Cash' ? 'Order, and pay in cash' : `Pay ${inr(sum(cart).all)} and order`}</button><button type="button" class="pr-second" data-pay="later">Order now, pay later</button></div>`,
    status: () => { const list = mine(), owe = due();
      return top('Your order', '') + `<div class="pr-scroll" aria-live="polite">${help()}${list.map(x => { const at = STEPS.indexOf(x.status); return `<div class="pr-track"><b>${['The kitchen has your order', 'Cooking now', 'Coming to your table', 'Served. Enjoy!'][at]}</b><ol>${['Received', 'Cooking', 'Ready', 'Served'].map((s, i) => `<li class="${i <= at ? 'on' : ''}">${s}</li>`).join('')}</ol>${lines(x.items).map(l => `<p>${l.n} × ${esc(l.d.name)}</p>`).join('')}<p class="${x.paid ? 'pr-paid' : ''}">${x.paid ? `Paid ${inr(sum(x.items).all)} by ${x.paid} (sample)` : x.cash ? `${inr(sum(x.items).all)} in cash. We are bringing the bill` : `${inr(sum(x.items).all)} to pay`}</p></div>`; }).join('')}
        ${owe.length ? `<h4>Pay the bill</h4>${ways()}<button type="button" class="pr-main" data-settle${way ? '' : ' disabled'}>${!way ? 'Choose how to pay' : way === 'Cash' ? 'Ask for the bill' : `Pay ${inr(owe.reduce((a, x) => a + sum(x.items).all, 0))}`}</button>` : ''}<button type="button" class="pr-second" data-go="menu">Order something more</button></div>`; }
  };
  const ways = () => `<div class="pr-ways" role="group" aria-label="How to pay">${PAY.map(([w, t]) => `<button type="button" data-way="${w}" aria-pressed="${w === way}"><b>${w}</b><small>${t}</small></button>`).join('')}</div>`;

  const ago = x => { const m = Math.floor((Date.now() - x.at) / 60000); return m > 0 ? m + ' min' : 'Just now'; };
  const ticket = x => `<article class="pr-card${x.mine ? ' mine' : ''}" data-ticket="${x.id}"><header><b>Table ${x.table}</b><i class="${x.paid ? 'yes' : ''}">${x.paid ? 'Paid' : x.cash ? 'Cash' : 'Pay later'}</i><time>${ago(x)}</time></header><ul>${lines(x.items).map(l => `<li><b>${l.n}</b><span>${mark(l.d.diet)}${esc(l.d.name)}</span></li>`).join('')}</ul>${x.note ? `<p>${esc(x.note)}</p>` : ''}<button type="button" class="pr-main" data-move="${x.id}">${NEXT[x.status][1]}</button></article>`;
  const kitchen = () => `<header class="pr-ktop"><b>Kitchen</b><span>Live</span></header>${calls.length ? `<div class="pr-calls">${calls.map(c => `<p><b>Table ${c.table}</b> ${c.what}<button type="button" data-done="${c.id}">Done</button></p>`).join('')}</div>` : ''}
    <div class="pr-cols">${[['new', 'New'], ['cooking', 'Cooking'], ['ready', 'Ready']].map(([s, t]) => { const l = orders.filter(x => x.status === s).sort((a, b) => !!b.mine - !!a.mine || a.at - b.at); return `<section><h4>${t} <span>${l.length}</span></h4>${l.map(ticket).join('') || `<p class="pr-none">${{ new: 'No new orders', cooking: 'Nothing on the stove', ready: 'Nothing waiting' }[s]}</p>`}</section>`; }).join('')}</div>`;

  // Redraws one side, keeping its place and the button in use
  const KEYS = ['more', 'less', 'go', 'way', 'move', 'call', 'dietIs', 'pay'];
  let drawn = '';
  function put(box, html, same) {
    const a = box.contains(document.activeElement) ? document.activeElement : null, k = a && KEYS.find(k => k in a.dataset), v = k && a.dataset[k], sc = box.querySelector('.pr-scroll'), y = same && sc ? sc.scrollTop : 0, by = box.scrollTop;
    box.innerHTML = html; if (y) box.querySelector('.pr-scroll').scrollTop = y; box.scrollTop = by;
    if (a) { const all = [...box.querySelectorAll('button:not(:disabled)')]; (all.find(b => k && b.dataset[k] === v) || (k === 'less' && all.find(b => b.dataset.more === v)) || all.find(b => b.matches('.pr-main')) || all[0])?.focus({ preventScroll: true }); }
  }
  function draw() {
    put(phone, SCREENS[screen](), drawn === screen); drawn = screen; put(board, kitchen(), true); root.dataset.side = side;
    const n = orders.filter(x => x.status === 'new').length + calls.length;
    tabs.innerHTML = [['guest', 'Guest’s phone', 0], ['kitchen', 'Kitchen screen', n]].map(([k, t, c]) => `<button type="button" data-side="${k}" aria-pressed="${side === k}">${t}${c ? `<i>${c}<span> waiting</span></i>` : ''}</button>`).join('');
  }
  const flash = x => { const e = board.querySelector(`[data-ticket="${x.id}"]`); if (!e) return; e.classList.add('in'); const b = board.getBoundingClientRect(), r = e.getBoundingClientRect(); if (r.top < b.top + 60 || r.bottom > b.bottom) board.scrollBy({ top: r.top - b.top - 90, behavior: 'smooth' }); };
  function place(paid) {
    const x = { id: nid++, table, mine: true, status: 'new', at: Date.now(), items: cart, note: note.trim(), paid: paid && way !== 'Cash' ? way : '', cash: paid && way === 'Cash' };
    orders.push(x); if (x.cash) askCash(); cart = {}; note = ''; way = ''; screen = 'status'; draw(); flash(x);
  }
  function move(id) {
    const x = orders.find(x => x.id === +id); if (!x) return; x.status = NEXT[x.status][0]; if (x.status === 'served' && !x.mine) orders = orders.filter(y => y !== x);
    draw(); flash(x);
  }
  function click(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset; if (e.isTrusted) touched = Date.now(); root.querySelectorAll('.pr-tap').forEach(t => t.classList.remove('pr-tap'));
    if (d.side) { side = d.side; draw(); if (e.isTrusted) tabs.querySelector(`[data-side=${side}]`).focus({ preventScroll: true }); }
    else if (d.more || d.less) { const id = d.more || d.less, n = (cart[id] || 0) + (d.more ? 1 : -1); if (n > 0) cart[id] = Math.min(20, n); else delete cart[id]; if (screen === 'cart' && !count(cart)) screen = 'menu'; draw(); }
    else if (d.go) { screen = d.go === 'hello' && mine().length ? 'status' : d.go; draw(); }
    else if (d.dietIs) { diet = d.dietIs; draw(); }
    else if (d.way) { way = d.way; draw(); }
    else if (d.pay) place(d.pay === 'now');
    else if ('settle' in d) { due().forEach(x => { if (way === 'Cash') x.cash = true; else x.paid = way; }); if (way === 'Cash') askCash(); way = ''; draw(); }
    else if (d.call) { calls.push({ id: nid++, table, mine: true, what: d.call }); draw(); }
    else if (d.done) { const c = calls.find(c => c.id === +d.done); if (c?.what === 'Bill, cash') mine().forEach(x => { if (x.cash && !x.paid) x.paid = 'cash'; }); calls = calls.filter(y => y !== c); draw(); }
    else if (d.move) move(d.move);
  }

  // ---------- Plays itself: shows which button is pressed, then presses it ----------
  const small = () => getComputedStyle(tabs).display !== 'none';
  const press = (box, pick) => { const b = box.querySelector(pick); if (!b) return false; const sc = b.closest('.pr-scroll') || (box === board ? board : null);
    if (sc) { const s = sc.getBoundingClientRect(), r = (b.closest('.pr-dish,.pr-card') || b).getBoundingClientRect(); if (r.top < s.top + 50 || r.bottom > s.bottom - 70) sc.scrollBy({ top: r.top - s.top - s.height / 2 + r.height / 2, behavior: 'smooth' }); }
    b.classList.add('pr-tap'); const was = Date.now(); setTimeout(() => { if (b.isConnected && touched < was) b.click(); }, 800); return true; };
  function next() {
    const live = mine().find(x => x.status !== 'served');
    if (live) { if (small() && side !== 'kitchen') return void press(tabs, '[data-side=kitchen]'); return void press(board, `[data-move="${live.id}"]`); }
    if (small() && side !== 'guest') return void press(tabs, '[data-side=guest]');
    if (screen === 'hello') return void press(phone, '[data-go=menu]');
    if (screen === 'menu') { const id = o.play.find(id => !cart[id]); if (diet !== 'all') return void press(phone, '[data-diet-is=all]'); return void press(phone, count(cart) < o.play.length && id ? `[data-more="${id}"]` : '[data-go=cart]'); }
    if (screen === 'cart') return void press(phone, way ? '[data-pay=now]' : '[data-way=UPI]');
    if (++idle > 1) { fresh(); draw(); } // served: let it be read, then a new guest sits down
  }

  // ---------- A phone that scanned the code (#table-7) gets this full screen ----------
  function route() {
    const n = +(location.hash.match(/^#table-(\d+)$/) || [])[1], on = n >= 1 && n <= o.tables, was = document.body.dataset.view === 'table', full = document.querySelector('#tableView');
    if (on) { document.querySelectorAll('dialog[open]').forEach(d => d.close()); table = n; fresh(); draw(); full.append(root); }
    else if (was) { home.after(root); table = o.table; fresh(); draw(); }
    full.hidden = !on; document.querySelector('#site').hidden = on; document.body.dataset.view = on ? 'table' : 'site';
    const go = () => scrollTo({ top: on ? 0 : document.getElementById(location.hash.slice(1))?.offsetTop || 0, behavior: 'instant' });
    if (on || was) { go(); requestAnimationFrame(() => requestAnimationFrame(go)); } // the page finds its full height again first
  }
  let home;
  function start(options) {
    o = options; root = document.querySelector('#pair'); table = o.table;
    root.innerHTML = '<div class="pr-tabs" role="group" aria-label="Show"></div><div class="pr-phone"><div class="pr-screen"></div></div><div class="pr-board" tabindex="0" role="region" aria-label="Kitchen screen"></div>';
    tabs = root.querySelector('.pr-tabs'); phone = root.querySelector('.pr-screen'); board = root.querySelector('.pr-board'); fresh(); draw();
    root.addEventListener('click', click); root.addEventListener('input', e => { if ('note' in e.target.dataset) { note = e.target.value; touched = Date.now(); } });
    setInterval(() => board.querySelectorAll('[data-ticket]').forEach(e => { e.querySelector('time').textContent = ago(orders.find(x => x.id === +e.dataset.ticket)); }), 20000);
    Auto.every(root, 2700, next);
    if (o.scan) {
      home = document.createComment('pair'); root.before(home); addEventListener('hashchange', route); route();
      // Nobody is standing in the kitchen when a visitor scans the sample code, so the order moves on by itself
      setInterval(() => { const x = mine().find(x => x.status !== 'served'); if (document.body.dataset.view === 'table' && x && Date.now() - Math.max(touched, x.moved || x.at) > 7000) { x.moved = Date.now(); move(x.id); } }, 1000);
    }
  }
  return { start, get state() { return { screen, side, table, cart, orders, calls }; } };
})();
