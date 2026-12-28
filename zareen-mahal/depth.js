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

  if (!calm) {
    const hero = $('.hero'), title = $('.hero-in'), rooms = $('#rooms');
    const deep = $$('.venue>.pic, .trio .pic, .intro .arch, .feature'); deep.forEach(e => e.classList.add('deep'));
    let mx = 0, my = 0, queued = false;
    const paint = () => {
      queued = false;
      if (document.body.dataset.view !== 'site') return;
      const vh = innerHeight, y = scrollY;
      if (y < vh) { title.style.translate = `${mx * 14}px ${my * 8 - y * .12}px`; title.style.opacity = Math.max(0, 1 - y / vh * 1.1); }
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
  const dine = $('#dine'), soon = (el, margin, go) => { const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { near.disconnect(); go(); } }, { rootMargin: margin }); near.observe(el); };
  if (window.Photos?.ok && location.protocol !== 'file:') {
    dine.classList.add('walk'); // taller from the start, so nothing jumps when the 3D arrives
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
