const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
const inr = n => '₹' + n.toLocaleString('en-IN');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dietName = { veg: 'Vegetarian', egg: 'Contains egg', non: 'Non-vegetarian' };
const mark = d => `<i class="diet ${d}" role="img" aria-label="${dietName[d]}"></i>`;
const OCCASIONS = ['Just a good evening', 'Morning date', 'Noon date', 'Blind date', 'Night date', 'Candle night', 'Birthday', 'Party', 'Team meeting', 'Family time', 'Just me'];
const goBook = (what, time, guests, where) => { $('#f-what').value = what; if (time) $('#f-time').value = time; if (guests) $('#f-guests').value = guests; if (where) $('#f-where').value = where; };

// ---------- Navigation ----------
{
  const nav = $('#nav'), burger = $('#burger'), open = on => { nav.classList.toggle('open', on); burger.setAttribute('aria-expanded', on); };
  burger.onclick = () => open(!nav.classList.contains('open'));
  $$('#links a').forEach(a => a.addEventListener('click', () => open(false)));
  addEventListener('keydown', e => e.key === 'Escape' && open(false));
  const solid = () => nav.classList.toggle('solid', scrollY > innerHeight * .5); addEventListener('scroll', solid, { passive: true }); solid();
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .08 });
  $$('.rise').forEach(el => seen.observe(el));
  $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }));
  $$('.frame').forEach(f => f.addEventListener('click', () => { const s = $('img', f), b = $('#lightbox img'); b.src = s.src; b.alt = s.alt; $('#lightbox').showModal(); }));
}

// ---------- Excuses ----------
{
  const EX = [
    ['I’m too tired', 'Then don’t dress up.', 'Take the sofa by the bookshelf, order one hot chocolate, and let somebody else do the washing up tonight.', 'n-candle', 'Waiting for you: the sofa, and a Midnight Hot Chocolate'],
    ['It’s raining', 'Good. That is the best show in town.', 'Rain on our long window, two hot cups, nowhere to be. Ask for table four. We keep dry towels by the door.', 'n-rain', 'Waiting for you: table four, and a Cinnamon Latte'],
    ['I have work to finish', 'Bring it with you.', 'The quiet corner has a plug, strong Wi-Fi and nobody’s phone calls. You will finish an hour early. Then there is cake.', 'meeting', 'Waiting for you: the quiet corner, and a Hand Pour-over'],
    ['I have no one to go with', 'Some of our favourite guests come alone.', 'The window counter was built for one: a view, a lamp and a shelf of books. No one here will ever ask if you are waiting for somebody.', 'alone', 'Waiting for you: the window counter, and an Oak Flat White'],
    ['It’s too late now', 'The kitchen is open till half past eleven.', 'Most of the good conversations in this room started after ten. The candles are still tall.', 'date-night', 'Waiting for you: a corner table, and Tiramisu with two forks'],
    ['We have coffee at home', 'You do.', 'But when did coffee at home last turn into two hours of talking, with both phones face down?', 'n-roses', 'Waiting for you: a small table, and Cappuccino for Two']
  ];
  const list = $('#exList'), box = $('#exAnswer');
  list.innerHTML = EX.map((e, i) => `<button type="button" data-i="${i}">${e[0]}</button>`).join('');
  const show = (i, scroll) => {
    const [, h, t, img, wait] = EX[i];
    $$('button', list).forEach((b, n) => b.setAttribute('aria-pressed', n === i));
    box.innerHTML = `<div class="ex-card"><div class="pic" data-depth=".06"><img src="assets/img/${img}.jpg" alt=""></div><div class="ex-text"><h3>${h}</h3><p>${t}</p><p class="ex-wait">${wait}</p><a class="btn" href="#reserve">All right, I’m coming</a></div></div>`;
    window.Photos?.scan(box); if (scroll && innerWidth < 900) box.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
  };
  list.onclick = e => { const b = e.target.closest('button'); if (b) show(+b.dataset.i, true); };
  show(1);
}

// ---------- Dates ----------
{
  const D = [
    ['Morning date', 'date-day', '09:00', 'Before the city gets loud.', 'Two cups, one croissant, and the whole day still ahead of you both.', ['A window table in the soft light', 'One pastry, two forks', 'A walk map of the old town, if you don’t want it to end'], 'Window tables', '50% 40%'],
    ['Noon date', 'date-noon', '13:00', 'Steal one hour from the middle of the week.', 'It will feel like a holiday nobody else knows about.', ['Lunch on the table in fifteen minutes', 'The cool side, away from the sun', 'The bill only when you ask for it'], 'Window tables', '60% 40%'],
    ['Blind date', 'date-blind', '18:00', 'Meeting for the first time is brave.', 'We make the rest easy. Look for the table with the small brass fox on it.', ['A bright table in plain view, close to our staff', 'Question cards in the drawer, for when the talk runs dry', 'Ask us if “the oak table is free” and we step in, no questions'], 'Window tables', '55% 35%'],
    ['Night date', 'date-night', '20:00', 'The lamps go low at eight. So do the voices.', 'Outside is traffic. In here it is only the two of you.', ['A corner table, well apart from the next', 'Slow music, never louder than you', 'A dessert plate with one line written by you'], 'Quiet corner', '50% 50%'],
    ['Candle night', 'date-candle', '21:30', 'Forty candles, and one face to look at.', 'We light them together at half past nine, and the room goes quiet by itself.', ['Your table dressed with candles and roses', 'Your handwritten note, waiting under the plate', 'Your song, once, when you give us the sign'], 'Quiet corner', '48% 45%']
  ];
  const tabs = $('#dTabs'), photos = $('#dPhotos'), text = $('#dText'), sec = $('#dates'); let now = -1;
  $('#ticks').innerHTML = Array.from({ length: 12 }, (_, i) => `<path d="M100 ${i % 3 ? 14 : 12}V${i % 3 ? 20 : 26}" transform="rotate(${i * 30} 100 100)"/>`).join('');
  tabs.innerHTML = D.map((d, i) => `<button type="button" role="tab" id="d-${i}" aria-controls="dText">${d[0]}</button>`).join('');
  photos.innerHTML = D.map(d => `<div class="pic" data-depth=".055"><img src="assets/img/${d[1]}.jpg" alt="" loading="lazy" style="object-position:${d[7]}"></div>`).join('');
  const show = i => {
    if (i === now) return; now = i; const [name, , time, h, t, list, where] = D[i], [hh, mm] = time.split(':').map(Number);
    sec.dataset.mood = i; [...tabs.children].forEach((b, n) => { b.setAttribute('aria-selected', n === i); b.tabIndex = n === i ? 0 : -1; }); [...photos.children].forEach((p, n) => p.classList.toggle('on', n === i));
    text.setAttribute('aria-labelledby', 'd-' + i);
    text.innerHTML = `<h3>${h}</h3><p>${t}</p><ul>${list.map(x => `<li>${x}</li>`).join('')}</ul><a class="btn" href="#reserve">Book a ${name.toLowerCase()}</a>`;
    $('a', text).onclick = () => goBook(name, time, 2, where);
    $('#hHand').style.transform = `rotate(${(hh + mm / 60) * 30}deg)`; $('#mHand').style.transform = `rotate(${hh * 360 + mm * 6}deg)`;
  };
  tabs.onclick = e => { const b = e.target.closest('button'); if (b) show([...tabs.children].indexOf(b)); };
  tabs.onkeydown = e => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (s) { e.preventDefault(); show((now + s + D.length) % D.length); tabs.children[now].focus(); } };
  // Opens on the date that fits the hour right now
  const h = new Date().getHours(); show(h < 5 ? 4 : h < 11 ? 0 : h < 16 ? 1 : h < 19 ? 2 : h < 21 ? 3 : 4);
}

// ---------- Menu ----------
{
  let diet = 'all', group = 'plates';
  const list = $('#mList'), card = $('#menu'), plate = $('.plate'), imgs = $$('img', plate); let top = 0, shown = '';
  const fits = d => diet === 'all' || d.diet === diet;
  const DIETS = [['all', 'Everything'], ['veg', 'Veg'], ['egg', 'With egg'], ['non', 'Non-veg']];
  const lay = d => { if (!d || shown === d.id) return; shown = d.id; top ^= 1; imgs[top].src = `assets/img/${d.img}.jpg`; imgs[top].classList.add('on'); imgs[top ^ 1].classList.remove('on'); $('p', $('#mShow')).textContent = d.text; };
  const draw = () => {
    $('#dietBar').innerHTML = DIETS.map(([k, n]) => `<button type="button" data-diet="${k}" aria-pressed="${k === diet}">${k === 'all' ? '' : mark(k)}${n} <small>${MENU.filter(d => k === 'all' || d.diet === k).length}</small></button>`).join('');
    $('#mTabs').innerHTML = GROUPS.map(([k, n]) => `<button type="button" data-group="${k}" aria-pressed="${k === group}"${MENU.some(d => d.group === k && fits(d)) ? '' : ' disabled'}>${n}</button>`).join('');
    const items = MENU.filter(d => d.group === group && fits(d)), rows = l => l.map((d, i) => `<button type="button" class="dish" data-dish="${d.id}" style="--i:${i}"><img src="assets/img/${d.img}.jpg" alt="" loading="lazy"><span><b>${mark(d.diet)}${d.name}${d.star ? '<em>House favourite</em>' : ''}</b><small>${d.text}</small></span><strong>${inr(d.price)}</strong></button>`).join('');
    // Plates are listed as two clearly separate kitchens
    list.innerHTML = group !== 'plates' ? rows(items) : [['veg', 'From the veg kitchen'], ['egg', 'With egg'], ['non', 'From the non-veg kitchen']].map(([k, n]) => { const l = items.filter(d => d.diet === k); return l.length ? `<h3 class="${k}">${mark(k)}${n}</h3>${rows(l)}` : ''; }).join('');
    lay(items.find(d => d.star) || items[0]);
  };
  const story = id => {
    const d = MENU.find(d => d.id === id), box = $('#dish');
    box.innerHTML = `<button class="x" data-close aria-label="Close">×</button><div class="pic" data-drag data-depth=".05"><img src="assets/img/${d.img}.jpg" alt="${d.name}"></div><div class="story"><h2>${d.name}</h2><p>${d.text}</p><p class="price">${inr(d.price)}</p>
      <dl><dt>Type</dt><dd>${mark(d.diet)}${dietName[d.diet]}</dd><dt>Best for</dt><dd>${d.best}</dd><dt>Made with</dt><dd>${d.made}</dd><dt>Allergens</dt><dd>${d.allergens.join(', ') || 'None listed'}</dd>${d.spice ? `<dt>Spice</dt><dd>${['', 'Mild', 'Medium', 'Hot'][d.spice]}</dd>` : ''}<dt>Ready in</dt><dd>About ${d.mins} minutes</dd><dt>Goes with</dt><dd>${d.pair}</dd></dl></div>`;
    window.Photos?.scan(box); box.showModal(); box.scrollTop = 0;
  };
  card.addEventListener('click', e => {
    const a = e.target.closest('[data-diet]'), b = e.target.closest('[data-group]'), c = e.target.closest('[data-dish]');
    if (a) { diet = a.dataset.diet; if (!MENU.some(d => d.group === group && fits(d))) group = 'plates'; draw(); $(`[data-diet=${diet}]`).focus(); }
    if (b) { group = b.dataset.group; draw(); $(`[data-group=${group}]`).focus(); }
    if (c) story(c.dataset.dish);
  });
  for (const n of ['pointerover', 'focusin']) list.addEventListener(n, e => { const b = e.target.closest('[data-dish]'); if (b) lay(MENU.find(d => d.id === b.dataset.dish)); });
  draw();
}

// ---------- Occasions ----------
{
  const O = [
    ['Birthday', 'birthday', 'Birthdays', 'You keep them talking. We dim the lights and come out of the kitchen with the cake.', ['Eggless or classic cake, made here', 'Balloons and a name board, up before you arrive', 'A free photo print to take home'], 8, 'The Oak Room', '19:00'],
    ['Party', 'party', 'Parties', 'Farewells, reunions, good results, no reason at all. Close the door of the Oak Room and be as loud as you like.', ['Your own playlist on our speakers', 'Veg and non-veg platters, priced per head', 'One bill, or split it by phone'], 16, 'The Oak Room', '20:00'],
    ['Team meeting', 'meeting', 'Team meetings', 'The one meeting this month people will want to attend. A screen, a door that shuts, and coffee that keeps arriving.', ['Screen, HDMI, whiteboard and fast Wi-Fi', 'Working lunch served without a pause', 'GST invoice the same day'], 10, 'The Oak Room', '11:00'],
    ['Family time', 'family', 'Family time', 'Grandmother gets the soft chair. The little one gets crayons. You get to finish a hot coffee, for once.', ['High chairs and a children’s plate from ₹180', 'Away from the smoking terrace and the bar', 'Early dinner from half past six'], 5, 'Family side', '18:30'],
    ['Just me', 'alone', 'Just you', 'A table for one is not half a table. Read, write, stare at the street. Stay for hours over one cup.', ['The window counter, no booking needed', 'A shelf of books you may take home', 'Nobody asks if anyone is joining you'], 1, 'Window tables', '16:00']
  ];
  $('#stack').innerHTML = O.map(([what, img, h, t, l], i) => `<article style="--n:${i}"><div class="pic"><img src="assets/img/${img}.jpg" alt="" loading="lazy"></div><div><h3>${h}</h3><p>${t}</p><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul><a class="btn" href="#reserve" data-o="${i}">Plan it with us</a></div></article>`).join('');
  $('#stack').addEventListener('click', e => { const a = e.target.closest('[data-o]'); if (a) { const o = O[a.dataset.o]; goBook(o[0], o[7], o[5], o[6]); } });
}

// ---------- The house ----------
window.ZONES = [
  ['Window tables', 'For two. Morning sun, evening lamps, and the whole street to talk about.'],
  ['Quiet corner', 'No calls, no speakers overhead. For work, books and serious whispering.'],
  ['Family side', 'Round tables, soft chairs and room for a pram.'],
  ['Two kitchens', 'Veg on the left, non-veg on the right. They share nothing but the roof.'],
  ['The Oak Room', 'A door that shuts, a screen and one long table for up to 24.'],
  ['Smoking terrace', 'Outdoors, behind a glass wall and its own door, so no smoke comes inside. Adults only.']
];
{
  $('#zones').innerHTML = ZONES.map(([n, t], i) => `<li><button type="button" data-z="${i}" aria-pressed="false"><b>${n}</b><span>${t}</span></button></li>`).join('');
  const near = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; near.disconnect();
    if (window.WebGL2RenderingContext && location.protocol !== 'file:' && !navigator.connection?.saveData) import('./house.js').then(m => m.start($('#stage'))).then(h => { window.house = h; }).catch(e => console.info('3D house not available, showing a photo:', e.message));
  }, { rootMargin: '700px' }); near.observe($('#stage'));
  $('#zones').onclick = e => { const b = e.target.closest('[data-z]'); if (!b) return; if (window.house) house.go(+b.dataset.z, true); else $$('[data-z]').forEach(x => x.setAttribute('aria-pressed', x === b)); };
}

// ---------- Lamp ----------
$('#lBtn').onclick = () => { const on = $('#lBtn').getAttribute('aria-pressed') !== 'true'; $('#lBtn').setAttribute('aria-pressed', on); $('#lamp').classList.toggle('lit', on); $('#lState').textContent = on ? 'The lamp is on. Someone will be with you in a minute.' : 'The lamp is off. The evening is yours.'; };

// ---------- Booking (demo only: nothing is sent) ----------
{
  const form = $('#form'), d = new Date(), pad = n => String(n).padStart(2, '0');
  $('#f-what').innerHTML = OCCASIONS.map(o => `<option>${o}</option>`).join('');
  $('#f-date').min = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; $('#year').textContent = d.getFullYear();
  form.addEventListener('submit', e => { e.preventDefault(); $('#msg').textContent = `Thank you, ${$('#f-name').value.trim()}. This is a demo, so no table has been booked.`; form.reset(); });
}

// ---------- Notes to take home ----------
{
  const N = [
    ['☕', 'You have got through every hard day so far. All of them.'],
    ['🌧️', 'Rain doesn’t cancel a good plan. It only changes the table.'],
    ['🕯️', 'Some people are candles. Sit near them.'],
    ['🥐', 'Good things need three days to rise. Ask any croissant.'],
    ['💛', 'Call the person you just thought of.'],
    ['🌙', 'Whatever didn’t get done today will wait. You are allowed to rest.'],
    ['🎂', 'May you always be a little too old for this many candles.'],
    ['🌻', 'Somebody smiled today because of you. You may never find out who.'],
    ['🫶', 'Love is mostly saving someone the last bite.'],
    ['📖', 'Not every chapter needs a plot. Some only need a window seat.'],
    ['👨‍👩‍👧', 'The noisiest table is usually the happiest one.'],
    ['✨', 'Tomorrow smells of fresh bread. We checked.']
  ];
  let i = new Date().getDate() % N.length; const pick = $('#nPick');
  const show = () => { $('#nEmoji').textContent = N[i][0]; $('#nText').textContent = N[i][1]; $('#nShare').href = 'https://wa.me/?text=' + encodeURIComponent(`${N[i][0]} ${N[i][1]}\n\nFrom Ember & Oak, with love.`); };
  $('#nNext').onclick = () => { i = (i + 1) % N.length; pick.classList.remove('turn'); void pick.offsetWidth; pick.classList.add('turn'); setTimeout(show, calm ? 0 : 220); }; show();
  const B = [['p', 'n-mugs', 'You two. Yes, you two.'], ['n', 0], ['p', 'n-rain', 'Best seat in any storm'], ['n', 8], ['p', 'n-sparkler', 'Make the wish anyway'], ['n', 5], ['p', 'n-hearts', 'You are somebody’s favourite'], ['n', 7], ['p', 'n-reader', 'Page 212, second coffee'], ['n', 2], ['p', 'date-candle', 'Light one more'], ['n', 11]];
  $('#board').innerHTML = B.map((b, k) => { const tilt = [-3, 2.5, 1.5, -2, 3, -1.5, 2, -3, -1, 2.8, -2.4, 1.2][k]; return b[0] === 'p' ? `<figure class="polaroid rise" style="--t:${tilt}deg"><img src="assets/img/${b[1]}.jpg" alt="" loading="lazy"><figcaption>${b[2]}</figcaption></figure>` : `<p class="slip rise s${k % 4}" style="--t:${tilt}deg"><i aria-hidden="true">${N[b[1]][0]}</i>${N[b[1]][1]}</p>`; }).join('');
  $('.bulbs').innerHTML = Array.from({ length: 16 }, (_, k) => `<i style="--k:${k}"></i>`).join('');
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .1 }); $$('#board .rise').forEach(e => seen.observe(e));
}
