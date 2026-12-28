// The way in: doors open once per visit, then scrolling walks from the street, through the doors, into the room. Also the floating embers.
{
  const root = document.documentElement, gate = $('#gate'), sec = $('.arrive'), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t), part = (p, a, b) => ease(clamp((p - a) / (b - a)));
  if (root.classList.contains('gate-on')) {
    const end = () => { root.classList.remove('gate-on'); gate.remove(); for (const n of ['pointerdown', 'keydown', 'wheel']) removeEventListener(n, end); };
    for (const n of ['pointerdown', 'keydown', 'wheel']) addEventListener(n, end, { passive: true }); setTimeout(end, 4100);
  } else gate.remove();

  if (!calm) {
    sec.classList.add('go');
    const street = $('.street'), hello = $('.hello'), inside = $('.inside'), inPic = $('.inside>.pic'), inText = $('.in-text'), doors = $('.doors'), [l, r] = $$('.doors .leaf'), items = $$('#services li');
    let at = 0, busy = false, before = 0, lit = -1;
    const goal = () => clamp(-sec.getBoundingClientRect().top / (sec.offsetHeight - innerHeight));
    const show = (el, o) => { el.style.opacity = o; el.style.visibility = o > .01 ? 'visible' : 'hidden'; };
    const paint = p => {
      const z = part(p, 0, .4), open = part(p, .44, .64);
      street.style.transform = `scale(${1 + z * 2.3})`; street.style.setProperty('--glow', part(p, .22, .37)); show(street, p < .44 ? 1 : 0);
      show(hello, 1 - clamp(p / .13)); hello.style.transform = `translateY(${-p * 420}px)`;
      const d = part(p, .33, .42), gone = part(p, .6, .7); show(doors, d * (1 - gone)); doors.style.transform = `scale(${1.25 - .25 * d + part(p, .5, .7) * 1.1})`;
      l.style.transform = `rotateY(${-98 * open}deg)`; r.style.transform = `rotateY(${98 * open}deg)`;
      show(inside, p > .43 ? 1 : 0); inPic.style.transform = `scale(${1.35 - .35 * part(p, .44, .72)})`;
      const t = part(p, .62, .72); show(inText, t); inText.style.transform = `translateY(${(1 - t) * 50}px)`;
      const on = p < .7 ? -1 : Math.min(items.length - 1, Math.floor((p - .7) / .29 * items.length)); if (on !== lit) { lit = on; items.forEach((e, i) => { e.classList.toggle('on', i === on); e.classList.toggle('was', i < on); }); }
    };
    const step = now => { const g = goal(), dt = Math.min(.05, (now - before) / 1000); before = now; at += (g - at) * (1 - Math.exp(-dt * 7)); if (Math.abs(g - at) < .0004) { at = g; busy = false; } paint(at); if (busy) requestAnimationFrame(step); };
    const ask = () => { if (!busy && (scrollY < sec.offsetTop + sec.offsetHeight || at < 1)) { busy = true; before = performance.now(); requestAnimationFrame(step); } };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); at = goal(); paint(at);
    // "Come inside" walks there at a pace the eye can follow. Any touch, wheel or key hands it back.
    $('a[href="#inside"]').onclick = e => {
      e.preventDefault(); const from = scrollY, to = sec.offsetTop + (sec.offsetHeight - innerHeight) * .74, t0 = performance.now(); let on = true; const stop = () => { on = false; }; for (const n of ['wheel', 'touchstart', 'keydown']) addEventListener(n, stop, { once: true, passive: true });
      const go = now => { if (!on) return; const k = clamp((now - t0) / 5200); scrollTo({ top: from + (to - from) * ease(k), behavior: 'instant' }); if (k < 1) requestAnimationFrame(go); }; requestAnimationFrame(go);
    };

    // Embers rise wherever there is an .embers canvas on screen
    $$('.embers').forEach(c => {
      const x = c.getContext('2d'); let on = false, w = 0, h = 0, t0 = 0;
      const dots = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), v: .03 + Math.random() * .06, s: .8 + Math.random() * 2, a: Math.random() * 6 }));
      const size = () => { w = c.width = c.offsetWidth; h = c.height = c.offsetHeight; }; new ResizeObserver(size).observe(c);
      const draw = now => { if (!on) return; const dt = Math.min(.05, (now - t0) / 1000); t0 = now; x.clearRect(0, 0, w, h); x.globalCompositeOperation = 'lighter';
        for (const d of dots) { d.y -= d.v * dt; if (d.y < -.03) { d.y = 1.03; d.x = Math.random(); } const px = (d.x + Math.sin(now / 1400 + d.a) * .012) * w, py = d.y * h, f = .35 + .65 * Math.abs(Math.sin(now / 700 + d.a)); x.fillStyle = `rgba(255,120,40,${.16 * f})`; x.beginPath(); x.arc(px, py, d.s * 3.4, 0, 7); x.fill(); x.fillStyle = `rgba(255,205,130,${.85 * f})`; x.beginPath(); x.arc(px, py, d.s * .8, 0, 7); x.fill(); }
        requestAnimationFrame(draw); };
      new IntersectionObserver(es => { const go = es.at(-1).isIntersecting; if (go && !on) { on = true; t0 = performance.now(); requestAnimationFrame(draw); } else if (!go) on = false; }).observe(c);
    });
  }
}
