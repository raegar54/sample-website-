// Soft mouse-wheel scrolling. Touch, keyboard and reduced-motion settings are left alone.
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let to = 0, at = 0, going = false, before = 0;
  const step = now => {
    const dt = Math.min(.12, Math.max(0, now - before) / 1000); before = now;
    if (Math.abs(scrollY - at) > 3) { going = false; return; } // something else moved the page
    at += (to - at) * (1 - Math.exp(-dt * 9));
    if (Math.abs(to - at) < .5) { scrollTo({ top: to, behavior: 'instant' }); going = false; return; }
    scrollTo({ top: at, behavior: 'instant' }); requestAnimationFrame(step);
  };
  const inside = e => { for (let n = e.target; n && n !== document.body; n = n.parentElement) { if (n.nodeName === 'DIALOG' || n.nodeName === 'SELECT' || n.nodeName === 'TEXTAREA') return true; if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY) && n !== document.documentElement) return true; } return false; };
  addEventListener('wheel', e => {
    if (calm.matches || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || document.querySelector('dialog[open]') || (document.body.dataset.view || 'site') !== 'site' || inside(e)) return;
    e.preventDefault();
    const max = document.documentElement.scrollHeight - innerHeight, d = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1);
    if (!going) { at = to = scrollY; before = performance.now(); going = true; requestAnimationFrame(step); }
    to = Math.max(0, Math.min(max, to + d));
  }, { passive: false });
}
