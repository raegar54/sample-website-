// Depth for the website: palace doors, layered hero, turning photos, and the 3D table. Not used on the table page.
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const gate = $('#gate'), root = document.documentElement;

  // Doors open once per visit. Any touch, key or scroll skips them.
  if (root.classList.contains('gate-on')) {
    const end = () => { root.classList.remove('gate-on'); gate.remove(); for (const n of ['pointerdown', 'keydown', 'wheel', 'hashchange']) removeEventListener(n, end); };
    for (const n of ['pointerdown', 'keydown', 'wheel', 'hashchange']) addEventListener(n, end, { passive: true });
    setTimeout(end, 3300);
  } else gate.remove();

  const soon = (el, margin, go) => { const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { near.disconnect(); go(); } }, { rootMargin: margin }); near.observe(el); };

  // The way in: a 3D palace across the lake, then its courtyard. Without 3D, both are simply photos, one after the other.
  const arrive = $('.arrive'), view = $('.palace'), pics = window.Photos?.ok && location.protocol !== 'file:'; let along = 0;
  if (!calm && pics) {
    arrive.classList.add('go');
    const court = $('.court'), pic = $('.court>.pic'), text = $('.c-text'), items = $$('#services li'), cut = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), part = (p, a, b) => { const t = cut((p - a) / (b - a)); return t * t * (3 - 2 * t); };
    let busy = false, before = 0, lit = -1;
    const goal = () => cut(-arrive.getBoundingClientRect().top / (arrive.offsetHeight - innerHeight));
    const show = p => { const o = part(p, .5, .6), t = part(p, .62, .7); court.style.opacity = o; court.style.visibility = o > .01 ? 'visible' : 'hidden'; pic.style.transform = `scale(${1.3 - .3 * part(p, .5, .72)})`; text.style.opacity = t; text.style.transform = `translateY(${(1 - t) * 50}px)`; if (!view.classList.contains('is3d')) $('.hero>.pic').style.scale = 1 + part(p, 0, .6) * .9;
      const on = p < .68 ? -1 : Math.min(items.length - 1, Math.floor((p - .68) / .31 * items.length)); if (on !== lit) { lit = on; items.forEach((e, i) => { e.classList.toggle('on', i === on); e.classList.toggle('was', i < on); }); } };
    const step = now => { const g = goal(), dt = Math.min(.05, (now - before) / 1000); before = now; along += (g - along) * (1 - Math.exp(-dt * 6)); if (Math.abs(g - along) < .0004) { along = g; busy = false; } show(along); if (busy) requestAnimationFrame(step); };
    const wake = () => { if (!busy && document.body.dataset.view === 'site') { busy = true; before = performance.now(); requestAnimationFrame(step); } };
    addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake); along = goal(); show(along);
    $('#enter').onclick = e => { e.preventDefault(); const from = scrollY, to = arrive.offsetTop + (arrive.offsetHeight - innerHeight) * .72, t0 = performance.now(); let on = true; const stop = () => { on = false; }; for (const n of ['wheel', 'touchstart', 'keydown']) addEventListener(n, stop, { once: true, passive: true });
      const go = now => { if (!on) return; const k = cut((now - t0) / 7500); scrollTo({ top: from + (to - from) * k * k * (3 - 2 * k), behavior: 'instant' }); if (k < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); };
    soon(arrive, '0px', () => import('./palace.js').then(m => m.start(view, () => along)).catch(e => console.info('3D palace not available, showing the photo:', e.message))); // never on the table page
  }

  if (!calm) {
    const hero = $('.hero'), title = $('.hero-in'), rooms = $('#rooms');
    const deep = $$('.venue>.pic, .trio .pic, .intro .arch, .feature'); deep.forEach(e => e.classList.add('deep'));
    let mx = 0, my = 0, queued = false;
    const paint = () => {
      queued = false;
      if (document.body.dataset.view !== 'site') return;
      const vh = innerHeight, y = scrollY;
      const dim = Math.max(0, 1 - y / vh * 1.1); title.style.translate = `${mx * 14}px ${my * 8 - Math.min(y, vh) * .12}px`; title.style.opacity = dim; title.style.visibility = dim ? 'visible' : 'hidden';
      const boxes = deep.map(e => e.getBoundingClientRect()); // read everything first, then write
      const line = rooms.getBoundingClientRect(), cards = [...rooms.children], at = cards.map(c => (c.offsetLeft - rooms.offsetLeft - rooms.scrollLeft) / c.offsetWidth);
      deep.forEach((e, i) => { const b = boxes[i]; if (b.bottom > -100 && b.top < vh + 100) e.style.setProperty('--s', Math.max(-1, Math.min(1, (b.top + b.height / 2 - vh / 2) / vh)).toFixed(3)); });
      if (line.bottom > -100 && line.top < vh + 100) cards.forEach((c, i) => c.style.setProperty('--o', Math.max(-1, Math.min(1, at[i])).toFixed(3)));
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); addEventListener('hashchange', ask); rooms.addEventListener('scroll', ask, { passive: true }); ask();
    if (mouse) {
      hero.addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; ask(); });
      // Photos lean towards the pointer
      [...deep, ...$$('.room .ph')].forEach(e => {
        e.classList.add('lean');
        e.addEventListener('pointermove', p => { const b = e.getBoundingClientRect(); e.style.setProperty('--ry', ((p.clientX - b.left) / b.width - .5) * 12 + 'deg'); e.style.setProperty('--rx', (.5 - (p.clientY - b.top) / b.height) * 9 + 'deg'); });
        e.addEventListener('pointerleave', () => { e.style.setProperty('--ry', '0deg'); e.style.setProperty('--rx', '0deg'); });
      });
    }
  }

  // The restaurants become a hall to walk through
  const dine = $('#dine');
  if (pics) {
    dine.classList.add('walk'); // sized from the start, so nothing jumps when the 3D arrives
    soon(dine, '1200px', () => import('./hall.js').then(m => m.start(dine)).catch(e => { dine.classList.remove('walk', 'is3d'); console.info('3D hall not available, showing photos:', e.message); }));
  }

  // The 3D table loads when it is about to be seen. If anything fails, the flat card and phone stay.
  const stage = $('#stage');
  if (window.WebGL2RenderingContext && !navigator.connection?.saveData) {
    soon(stage, '700px', () => {
      const now = () => ({ table: $('#tableNo').value, svg: $('#qr').innerHTML });
      import('./scene.js').then(m => m.start(stage, now())).then(s => { const n = now(); s.set(n.table, n.svg); window.stage3d = s; }).catch(e => { console.info('3D table not available, showing the flat one:', e.message); });
    });
  }
}
