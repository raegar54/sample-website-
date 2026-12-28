// The way in. It plays by itself: the street at dusk, up to the porch, the oak doors open, then a look round the room.
{
  const sec = $('.arrive'), box = $('#film'), items = $$('#services li'), names = items.map(e => [$('b', e).textContent, e.style.getPropertyValue('--hue')]), HOLD = 3.6;
  const TAGS = ['Our espresso bar', 'Two menus, clearly marked', 'Two chairs, one lamp', 'Seats twenty-four', 'Out through this side', 'Crayons in the drawer', 'Sockets under the bench', 'Still warm at ten'];
  // Where each service is in the photo of the room: centre and size of the ring, as parts of the photo
  const SPOT = [[.60, .41, .10, .10], [.37, .30, .10, .13], [.13, .56, .13, .11], [.70, .63, .16, .12], [.10, .34, .09, .15], [.19, .88, .17, .11], [.93, .63, .065, .15], [.457, .58, .07, .12]];
  if (!calm && window.WebGL2RenderingContext && location.protocol !== 'file:' && !navigator.connection?.saveData) {
    sec.classList.add('live'); const bar = Walk.controls($('#aBar'), names, HOLD), tag = $('#aTag');
    Walk.start({
      box, base: 'assets/img/', hold: HOLD, tag, under: .9, aim: a => a > 1 ? [.12, .34] : [0, .3],
      intro: [
        { layers: [{ img: 'out', relief: .09, grow: [.6, 0, 0] }], secs: 6, path: a => { const d = Math.min(.5, .75 / a) / .42 / 1.06, x = a > 1 ? 0 : -.14; return [[0, x, 0, d], [2.2, x * 1.05, -.005, d * .93], [4.2, -.17, -.04, d * .55], [6, -.19, -.055, .24]]; } },
        { wall: { img: 'porch', mask: 'porch-mask', relief: .1 }, hole: [.3645, .6355, .4275, .8106], seam: .504, opens: [2.3, 4.9], secs: 7.2, fade: 1.1, light: [1, .62, .28], edge: [.13, .055, .02], lamps: [[.147, .525, .15, .5], [.87, .525, .15, .5], [.507, .375, .13, .4]],
          path: a => a > 1 ? [[0, 0, .07, 1.02], [2.6, 0, -.05, .64], [4.6, 0, -.115, .36], [7.2, 0, -.119, -.3]] : [[0, 0, .05, 1.16], [2.6, 0, -.05, .86], [4.6, 0, -.115, .46], [7.2, 0, -.119, -.3]] }
      ],
      shots: [{ img: 'reserve', relief: .1, stops: SPOT.map((p, i) => ({ at: p.slice(0, 2), r: p.slice(2), hue: names[i][1], zoom: 1.5 })) }],
      tick: t => sec.classList.toggle('moving', t > 2.4),
      on: s => {
        if (s.mode === 'lost') return sec.classList.remove('live', 'moving', 'in');
        sec.classList.toggle('in', s.mode !== 'intro'); if (s.mode !== 'intro') sec.classList.add('moving'); sec.classList.toggle('all', s.mode === 'end'); bar.show(s);
        items.forEach((e, i) => e.classList.toggle('on', i === s.step)); if (s.step >= 0) { tag.textContent = TAGS[s.step]; tag.style.setProperty('--hue', names[s.step][1]); }
      }
    }).then(w => { window.film = w; bar.bind(w); }).catch(e => { sec.classList.remove('live', 'moving', 'in'); console.info('The walk-in is not available, showing photos:', e.message); });
  }

  // Embers rise wherever there is an .embers canvas on screen
  if (!calm) $$('.embers').forEach(c => {
    const x = c.getContext('2d'); let on = false, w = 0, h = 0, t0 = 0;
    const dots = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random(), v: .03 + Math.random() * .06, s: .8 + Math.random() * 2, a: Math.random() * 6 }));
    const size = () => { w = c.width = c.offsetWidth; h = c.height = c.offsetHeight; }; new ResizeObserver(size).observe(c);
    const draw = now => { if (!on) return; const dt = Math.min(.05, (now - t0) / 1000); t0 = now; x.clearRect(0, 0, w, h); x.globalCompositeOperation = 'lighter';
      for (const d of dots) { d.y -= d.v * dt; if (d.y < -.03) { d.y = 1.03; d.x = Math.random(); } const px = (d.x + Math.sin(now / 1400 + d.a) * .012) * w, py = d.y * h, f = .35 + .65 * Math.abs(Math.sin(now / 700 + d.a)); x.fillStyle = `rgba(255,120,40,${.16 * f})`; x.beginPath(); x.arc(px, py, d.s * 3.4, 0, 7); x.fill(); x.fillStyle = `rgba(255,205,130,${.85 * f})`; x.beginPath(); x.arc(px, py, d.s * .8, 0, 7); x.fill(); }
      requestAnimationFrame(draw); };
    new IntersectionObserver(es => { const go = es.at(-1).isIntersecting; if (go && !on) { on = true; t0 = performance.now(); requestAnimationFrame(draw); } else if (!go) on = false; }).observe(c);
  });
}
