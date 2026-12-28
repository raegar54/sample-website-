// Moves a section on by itself while it is on screen. A tap or key press gives the visitor ten quiet seconds, then it carries on.
window.Auto = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, list = []; let off = calm, seen = 0;
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'auto-btn'; btn.innerHTML = '<i></i>'; btn.hidden = true; const name = () => { btn.classList.toggle('off', off); btn.setAttribute('aria-label', off ? 'Play the moving highlights' : 'Pause the moving highlights'); document.documentElement.classList.toggle('auto-off', off); };
  btn.onclick = () => { off = !off; name(); }; name(); if (!calm) document.body.append(btn);
  const every = (sec, ms, next, quiet = sec) => {
    const o = { on: false, wait: ms, at: performance.now() }; list.push(o);
    for (const n of ['pointerdown', 'keydown']) quiet.addEventListener(n, () => { o.wait = 10000; }, { passive: true });
    new IntersectionObserver(es => { const v = es.at(-1).isIntersecting; if (v !== o.on) { o.on = v; seen += v ? 1 : -1; btn.hidden = !seen; if (v) o.wait = Math.min(o.wait, 1000); } }, { rootMargin: '-25% 0px -25% 0px' }).observe(sec);
    if (!calm) setInterval(() => { const now = performance.now(), gone = Math.min(1000, now - o.at); o.at = now; if (!o.on || off || document.hidden || (document.body.dataset.view || 'site') !== 'site' || document.querySelector('dialog[open]')) return; o.wait -= gone; if (o.wait <= 0) { o.wait = ms; next(); } }, 200);
    return o;
  };
  // Lights up the items of a list one after another, in changing colours. Only items on screen take part, and nothing changes size.
  const HUES = ['#ffc04a', '#ff7fa8', '#6be3a4', '#7ccbff', '#ff8a4c', '#c3a6ff'];
  const glow = (sec, pick, ms = 2400, each = () => {}) => {
    let k = 0, at = null;
    return every(sec, ms, () => {
      const items = [...sec.querySelectorAll(pick)].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.top > 60 && b.bottom < innerHeight - 10; }); if (!items.length) return;
      const next = items[(items.indexOf(at) + 1) % items.length]; at?.classList.remove('hot'); at = next; at.style.setProperty('--hue', HUES[k++ % HUES.length]); at.classList.add('hot'); each(at);
    });
  };
  return { every, glow };
})();
