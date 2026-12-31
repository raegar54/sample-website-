const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const byId = id => MENU.find(d => d.id === id);
const dietName = { veg: 'Vegetarian', egg: 'Contains egg', non: 'Non-vegetarian' };
const mark = d => `<i class="diet ${d.diet}" role="img" aria-label="${dietName[d.diet]}"></i>`;
const ICONS = {
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.3 6.7h.01"/>',
  facebook: '<path d="M14 21v-8h3l.5-3.5H14V7.5c0-1.200.6-2 2-2h1.700V2.600C17 2.400 16 2.300 15 2.300c-2.700 0-4.500 1.600-4.500 4.700v2.500H7.500V13h3v8z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  star: '<path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>'
};
const linkCards = () => HOTEL.links.map(l => `<a href="${l.url}"${l.url[0] === '#' ? '' : ' target="_blank" rel="noopener"'}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[l.icon]}</svg>${l.label}<small>${l.text}</small></a>`).join('');

document.documentElement.classList.add('js');

// Close dialogs by button or backdrop
$$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }));

// Dish details, shared by the website and the table page
function showDish(id, extra = '') {
  const d = byId(id), v = VENUES.find(v => v.id === d.venue);
  $('#dish').innerHTML = `<button class="x" data-close aria-label="Close">×</button><div class="ph pic" data-drag data-depth=".05"><img src="img/${d.img}.jpg" alt="${d.name}"></div>
    <div class="in"><h2>${d.name}</h2><p>${d.text}</p><p class="price">${inr(d.price)}</p>
    <dl><dt>Type</dt><dd>${mark(d)}${dietName[d.diet]}${d.alcohol ? ', contains alcohol' : ''}</dd><dt>Made with</dt><dd>${d.made}</dd>
    <dt>Allergens</dt><dd>${d.allergens.join(', ') || 'None listed'}</dd><dt>Spice</dt><dd>${['None', 'Mild', 'Medium', 'Hot'][d.spice]}</dd>
    <dt>Portion</dt><dd>${d.serves}, about ${d.mins} minutes</dd><dt>Pair with</dt><dd>${d.pair}</dd><dt>Served at</dt><dd>${v.name}</dd></dl>${extra}</div>`;
  if (document.body.dataset.view === 'site') window.Photos?.scan($('#dish'));
  $('#dish').showModal();
  $('#dish').scrollTop = 0;
}

{
  // Navigation
  const nav = $('#nav'), burger = $('#burger');
  const open = on => { nav.classList.toggle('open', on); burger.setAttribute('aria-expanded', on); };
  burger.onclick = () => open(!nav.classList.contains('open'));
  $$('#links a').forEach(a => a.addEventListener('click', () => open(false)));
  addEventListener('keydown', e => e.key === 'Escape' && open(false));
  // The sample line sits above the bar at the top of the page, then scrolls away
  const note = $('#sampleNote'), lift = () => { nav.style.top = Math.max(0, note.offsetHeight - scrollY) + 'px'; };
  const size = () => { document.documentElement.style.setProperty('--note', note.offsetHeight + 'px'); lift(); };
  size(); addEventListener('resize', size); document.fonts?.ready.then(size); addEventListener('hashchange', () => setTimeout(size));
  const solid = () => { nav.classList.toggle('solid', scrollY > 60); lift(); };
  addEventListener('scroll', solid, { passive: true }); solid();

  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .1 });
  $$('.rise').forEach(el => seen.observe(el));

  // Rooms
  const ROOMS = [
    ['room-courtyard', 'Courtyard Room', 'Tall timber doors that open to the garden, and morning light across the floor.', '38 m²', 'Garden', 18500],
    ['room-garden', 'Garden Pavilion', 'A carved teak headboard, a private walled garden and an outdoor shower.', '52 m²', 'Private garden', 26000],
    ['room-maharani', 'Maharani Suite', 'A tufted sofa at the foot of the bed, silk drapes and a writing desk by the window.', '78 m²', 'Palace front', 42000],
    ['room-sky', 'Sky Residence', 'One open floor with a glass bathing room, a lounge and windows on three sides.', '120 m²', 'Skyline', 68000]
  ];
  const rooms = $('#rooms');
  rooms.innerHTML = ROOMS.map(([img, name, text, size, view, price]) => `<article class="room"><div class="ph pic"><img src="img/${img}.jpg" alt="${name}" loading="lazy"></div><h3>${name}</h3><p>${text}</p><dl><div><dt>Size</dt><dd>${size}</dd></div><div><dt>View</dt><dd>${view}</dd></div><div><dt>From</dt><dd>${inr(price)} a night</dd></div></dl></article>`).join('');
  const go = dir => rooms.scrollBy({ left: dir * (rooms.firstElementChild.offsetWidth + 24), behavior: 'smooth' });
  $('#prev').onclick = () => go(-1); $('#next').onclick = () => go(1);
  rooms.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); go(k); } });

  // Menu
  const star = byId('thali');
  $('#feature').innerHTML = `<div class="pic" data-depth=".05"><img src="img/${star.img}.jpg" alt="${star.name}" loading="lazy"></div><div class="f-text"><h3>${star.name}</h3><p>${star.text}</p><button class="btn" data-dish="${star.id}">${inr(star.price)}, see what is on it</button></div>`;
  let venue = 'dastaan', diet = 'all';
  const DIETS = [['all', 'All'], ['veg', 'Veg'], ['egg', 'With egg'], ['non', 'Non-veg']];
  const drawMenu = () => {
    $('#venueTabs').innerHTML = VENUES.map(v => `<button data-venue="${v.id}" aria-pressed="${v.id === venue}">${v.name}</button>`).join('');
    $('#diets').innerHTML = DIETS.map(([k, n]) => { const c = MENU.filter(d => d.venue === venue && (k === 'all' || d.diet === k)).length; return `<button data-diet="${k}" aria-pressed="${k === diet}"${c ? '' : ' disabled'}>${k === 'all' ? '' : mark({ diet: k })}${n} ${c}</button>`; }).join('');
    const list = MENU.filter(d => d.venue === venue && (diet === 'all' || d.diet === diet));
    const v = VENUES.find(v => v.id === venue);
    $('#menuList').innerHTML = `<p>${v.kind}, open ${v.hours}</p>` + [...new Set(list.map(d => d.course))].map(c => `<h3 class="course">${c}</h3><div class="dishes">${list.filter(d => d.course === c).map(d => `<button class="dish" data-dish="${d.id}"><i class="pic" data-depth=".09"><img src="img/${d.img}.jpg" alt="" loading="lazy"></i><span><b>${mark(d)}${d.name}</b>${d.text}</span><strong>${inr(d.price)}</strong></button>`).join('')}</div>`).join('');
    window.Photos?.scan($('#menuList'));
  };
  $$('[data-show]').forEach(a => a.addEventListener('click', () => { venue = a.dataset.show; diet = 'all'; drawMenu(); }));
  $('#menu').addEventListener('click', e => {
    const t = e.target.closest('[data-venue]'), d = e.target.closest('[data-dish]'), k = e.target.closest('[data-diet]');
    if (k) { diet = k.dataset.diet; drawMenu(); if (e.isTrusted) $(`[data-diet=${diet}]`).focus(); }
    if (t) { venue = t.dataset.venue; if (!MENU.some(d => d.venue === venue && d.diet === diet)) diet = 'all'; drawMenu(); if (e.isTrusted) $(`[data-venue=${venue}]`).focus(); }
    if (d) showDish(d.dataset.dish);
  });
  drawMenu();

  // Occasions: one panel open at a time
  const HOSTS = [
    ['Couples', 'o-couple', 'A stay for two', 2, 'Come for the weekend. Forget which day it is.', ['Dinner for two on the lake steps', 'Late checkout, always', 'A note and marigolds waiting in the room']],
    ['Families', 'o-family', 'A family holiday', 5, 'Three generations, joined rooms, one long table.', ['Children under six stay free', 'Kite making and storytelling at five', 'Ramps, lifts and soft food for grandparents']],
    ['Weddings', 'o-wedding', 'A wedding', 250, 'You marry. We worry about everything else.', ['Mandap in the courtyard or beside the water', 'Mehendi, sangeet and feast under one plan', 'Separate veg and non-veg wedding kitchens']],
    ['Parties', 'o-party', 'A party', 60, 'Birthdays, anniversaries, or simply Saturday.', ['A terrace with its own bar and sound', 'Menus per head, so there are no surprises', 'Cars home for every guest who wants one']],
    ['Vacations', 'o-vacation', 'A long vacation', 2, 'Stay a week. By Thursday we will know your tea.', ['Seventh night with our compliments', 'Boat at sunrise, old city by tuk-tuk', 'Laundry done while you are at the pool']]
  ];
  const panels = $('#panels');
  panels.innerHTML = HOSTS.map(([n, img, , , line, list], i) => `<article class="panel${i === 2 ? ' open' : ''}"><img src="img/${img}.jpg" alt="" loading="lazy"><h3><button aria-expanded="${i === 2}" aria-controls="host-${i}">${n}</button></h3><div id="host-${i}"><p>${line}</p><ul>${list.map(x => `<li>${x}</li>`).join('')}</ul><a class="btn" href="#reserve" data-host="${i}">Plan this</a></div></article>`).join('');
  panels.addEventListener('click', e => {
    const a = e.target.closest('[data-host]'), p = e.target.closest('.panel');
    if (a) { $('#b-what').value = HOSTS[a.dataset.host][2]; $('#b-guests').value = HOSTS[a.dataset.host][3]; } else if (p) openPanel(p);
  });
  const openPanel = p => $$('.panel').forEach(x => { x.classList.toggle('open', x === p); x.querySelector('button').setAttribute('aria-expanded', x === p); });

  // Every part of the page shows itself, one thing at a time
  { let k = -1; Auto.every($('#stay'), 4200, () => { rooms.children[k]?.classList.remove('hot'); k = (k + 1) % ROOMS.length; const c = rooms.children[k]; c.style.setProperty('--hue', ['#ffb340', '#2fbf8a', '#ff6fa3', '#4aa8ff'][k]); c.classList.add('hot'); rooms.scrollTo({ left: c.offsetLeft - rooms.offsetLeft, behavior: 'smooth' }); }); }
  Auto.every($('#occasions'), 5200, () => { const all = $$('.panel'); openPanel(all[(all.findIndex(x => x.classList.contains('open')) + 1) % all.length]); });
  Auto.glow($('#menu'), '.dish', 2400); Auto.glow($('#table'), '.ticks li', 2600); Auto.glow($('#moments'), 'figure', 2800); Auto.glow($('#safe'), '.s-two li', 2200);

  // Tap or scan demo
  const pick = $('#tableNo'), stage = $('#stage');
  pick.innerHTML = Array.from({ length: HOTEL.tables }, (_, i) => `<option${i === 6 ? ' selected' : ''}>${i + 1}</option>`).join('');
  const payFirst = () => $('#payStyle input:checked').value === 'first';
  const setTable = () => { const n = pick.value; $('#tentNo').textContent = $('#popNo').textContent = n; const first = payFirst(); $('#openTable').href = '#table-' + n + (first ? '-prepay' : ''); $('#qr').innerHTML = qrSvg(tableUrl(n, first)); window.stage3d?.set(n, $('#qr').innerHTML);
    $('#payStyleText').textContent = first ? 'The kitchen receives the order only once it is paid. Good for cafés and busy counters.' : 'Two buttons on the order: pay now, or order now and pay later. Good for a long dinner.'; };
  $('#payStyle').onchange = () => setTable();
  pick.onchange = setTable; setTable();
  $('#tapBtn').onclick = () => {
    const n = pick.value;
    window.stage3d?.tap();
    stage.classList.add('armed'); void stage.offsetWidth;
    stage.classList.add('tapped');
    setTimeout(() => stage.classList.remove('armed'), 500);
    setTimeout(() => { location.hash = 'table-' + n + (payFirst() ? '-prepay' : ''); stage.classList.remove('tapped'); }, 1900);
  };

  // Reservation (demo: nothing is sent)
  const now = new Date(), pad = n => String(n).padStart(2, '0');
  $('#b-date').min = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  $('#book').addEventListener('submit', e => {
    e.preventDefault();
    const field = $('#b-name'), name = field.value.trim();
    if (!name) { field.value = ''; $('#bookMsg').textContent = 'Please type your name.'; field.reportValidity(); return; }
    $('#bookMsg').textContent = `Thank you, ${name}. This is a demo, so no request was sent.`;
    e.target.reset();
  });
  $('#footPhone').textContent = HOTEL.phone;
  $('#footLinks').innerHTML = HOTEL.links.filter(l => l.url[0] !== '#').map(l => `<a href="${l.url}" target="_blank" rel="noopener">${l.label}</a>`).join('');
}
