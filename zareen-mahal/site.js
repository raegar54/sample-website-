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
  const solid = () => nav.classList.toggle('solid', scrollY > 60);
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
  let venue = 'dastaan';
  const drawMenu = () => {
    $('#venueTabs').innerHTML = VENUES.map(v => `<button data-venue="${v.id}" aria-pressed="${v.id === venue}">${v.name}</button>`).join('');
    const list = MENU.filter(d => d.venue === venue && (!$('#vegOnly').checked || d.diet === 'veg'));
    const v = VENUES.find(v => v.id === venue);
    $('#menuList').innerHTML = `<p>${v.kind}, open ${v.hours}</p>` + [...new Set(list.map(d => d.course))].map(c => `<h3 class="course">${c}</h3><div class="dishes">${list.filter(d => d.course === c).map(d => `<button class="dish" data-dish="${d.id}"><i class="pic" data-depth=".09"><img src="img/${d.img}.jpg" alt="" loading="lazy"></i><span><b>${mark(d)}${d.name}</b>${d.text}</span><strong>${inr(d.price)}</strong></button>`).join('')}</div>`).join('');
    window.Photos?.scan($('#menuList'));
  };
  $$('[data-show]').forEach(a => a.addEventListener('click', () => { venue = a.dataset.show; drawMenu(); }));
  $('#menu').addEventListener('click', e => {
    const t = e.target.closest('[data-venue]'), d = e.target.closest('[data-dish]');
    if (t) { venue = t.dataset.venue; drawMenu(); $(`[data-venue=${venue}]`).focus(); }
    if (d) showDish(d.dataset.dish);
  });
  $('#vegOnly').onchange = drawMenu;
  drawMenu();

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
    $('#bookMsg').textContent = `Thank you, ${$('#b-name').value.trim()}. This is a demo, so no request was sent.`;
    e.target.reset();
  });
  $('#footPhone').textContent = HOTEL.phone;
  $('#footLinks').innerHTML = HOTEL.links.filter(l => l.url[0] !== '#').map(l => `<a href="${l.url}" target="_blank" rel="noopener">${l.label}</a>`).join('');
}
