// Depth for the website: the walk in, turning photos, the kitchen tour and the 3D table. Not used on the table page.
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const soon = (el, margin, go) => { const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { near.disconnect(); go(); } }, { rootMargin: margin }); near.observe(el); };

  // The way in. It plays by itself: through the gate at night, up to the palace, in at the golden door, then round the courtyard.
  const pics = window.Photos?.ok && location.protocol !== 'file:', arrive = $('.arrive');
  if (!calm && pics) {
    const items = $$('#services li'), names = items.map(e => [e.querySelector('b').textContent, e.style.getPropertyValue('--hue')]), HOLD = 3.6, tag = $('#aTag'), bar = Walk.controls($('#aBar'), names, HOLD); let begun = false;
    // Where each service is in the photo of the courtyard: centre and size of the ring, as parts of the photo
    const SPOT = [[.5, .205, .15, .07, 'Your windows, second floor'], [.5, .635, .07, .11, 'All three kitchens, this way'], [.5, .93, .13, .08, 'The mandap stands here'], [.75, .70, .08, .07, 'Grandparents’ favourite sofa'], [.27, .885, .08, .08, 'Table for two, by candlelight'], [.075, .72, .06, .15, 'Down this side to the pool'], [.5, .385, .14, .075, 'Someone is always awake up here'], [.94, .76, .05, .14, 'Your car waits outside']];
    arrive.classList.add('live');
    const begin = () => { if (begun || document.body.dataset.view !== 'site') return; begun = true; Walk.start({
      box: $('#film'), hold: HOLD, tag, under: .9, top: a => a > 1 ? 76 : 70, aim: a => a > 1 ? [.12, .34] : [0, .3],
      intro: [
        { secs: 9.4, layers: [{ img: 'palace', at: [0, .62, -3], h: 2.24, relief: .06, grow: [.8, .5, .7], water: 1 }, { img: 'gate', mask: 'gate-mask', relief: .07, grow: [.5, .5, .6], water: 1 }],
          path: a => { const d = a > 1 ? 1.12 : 1.42; return [[0, 0, -.06, d], [2.4, 0, -.07, d * .92], [5, 0, -.15, .34], [6.2, 0, -.02, -.35], [7.4, 0, .12, -1.0], [9.4, 0, -.2, -2.2]]; } },
        { wall: { img: 'door', mask: 'door-mask', relief: .09 }, hole: [.2907, .6913, .4903, .9083], seam: .505, opens: [2.2, 5], secs: 7.4, fade: 1.2, light: [1, .66, .3], edge: [.32, .2, .04], lamps: [[.10, .74, .2, .22], [.885, .74, .2, .22]],
          path: a => a > 1 ? [[0, 0, -.06, 1.0], [2.5, -.004, -.16, .66], [4.7, -.006, -.195, .36], [7.4, -.0059, -.1993, -.3]] : [[0, 0, -.02, 1.16], [2.5, -.004, -.13, .92], [4.7, -.006, -.19, .5], [7.4, -.0059, -.1993, -.3]] }
      ],
      shots: [{ img: 'court', relief: .1, stops: SPOT.map((p, i) => ({ at: p.slice(0, 2), r: p.slice(2, 4), hue: names[i][1], zoom: 1.5 })) }],
      tick: t => arrive.classList.toggle('moving', t > 2.4),
      on: s => {
        if (s.mode === 'lost') return arrive.classList.remove('live', 'moving', 'in');
        arrive.classList.toggle('in', s.mode !== 'intro'); if (s.mode !== 'intro') arrive.classList.add('moving'); arrive.classList.toggle('all', s.mode === 'end'); bar.show(s);
        items.forEach((e, i) => e.classList.toggle('on', i === s.step)); if (s.step >= 0) { tag.textContent = SPOT[s.step][4]; tag.style.setProperty('--hue', names[s.step][1]); }
      }
    }).then(w => { window.film = w; bar.bind(w); }).catch(e => { arrive.classList.remove('live', 'moving', 'in'); console.info('The walk-in is not available, showing photos:', e.message); }); };
    begin(); addEventListener('hashchange', () => setTimeout(begin)); // never on the table page
  }

  if (!calm) {
    const rooms = $('#rooms');
    const deep = $$('.venue>.pic, .trio .pic, .intro .arch, .feature'); deep.forEach(e => e.classList.add('deep'));
    let queued = false;
    const paint = () => {
      queued = false;
      if (document.body.dataset.view !== 'site') return;
      const vh = innerHeight;
      const boxes = deep.map(e => e.getBoundingClientRect()); // read everything first, then write
      const line = rooms.getBoundingClientRect(), cards = [...rooms.children], at = cards.map(c => (c.offsetLeft - rooms.offsetLeft - rooms.scrollLeft) / c.offsetWidth);
      deep.forEach((e, i) => { const b = boxes[i]; if (b.bottom > -100 && b.top < vh + 100) e.style.setProperty('--s', Math.max(-1, Math.min(1, (b.top + b.height / 2 - vh / 2) / vh)).toFixed(3)); });
      if (line.bottom > -100 && line.top < vh + 100) cards.forEach((c, i) => c.style.setProperty('--o', Math.max(-1, Math.min(1, at[i])).toFixed(3)));
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); addEventListener('hashchange', ask); rooms.addEventListener('scroll', ask, { passive: true }); ask();
    if (mouse) {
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
