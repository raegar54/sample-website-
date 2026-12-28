// Plays the whole page by itself, from the front door to the last line: glides to a place, waits until it has shown itself, moves on.
// Scrolling, touching, typing or following a link hands the page over to the visitor. After a quiet moment it carries on from where they are.
// The button in the header stops it for good, or continues.
window.Ride = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, q = s => document.querySelector(s), nav = q('#nav'), wide = () => innerWidth >= 900;
  let token = 0, mode = 'hand', gliding = false, plan = {}, stops = [], spot = 0, held = [], later = 0, typed = false, stopped = false;
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'ride'; btn.innerHTML = '<i></i><span></span>';
  const name = () => { const t = { ride: 'Pause tour', hand: 'Continue tour', off: 'Play tour', end: 'Watch again' }[mode]; btn.querySelector('span').textContent = t; btn.setAttribute('aria-label', t); btn.dataset.mode = mode; Auto.pace = mode === 'ride' ? .62 : 1; };

  const live = () => !document.hidden && (document.body.dataset.view || 'site') === 'site' && !q('dialog[open]') && !nav.classList.contains('open');
  // Waits until ready() is true, or until max seconds of being watched have passed
  const wait = (id, max, ready = () => false) => new Promise((ok, no) => { let left = max * 1000, before = performance.now(); const t = setInterval(() => {
    const now = performance.now(), gone = Math.min(1000, now - before); before = now; if (id !== token) { clearInterval(t); return no('stopped'); } if (!live()) return;
    if (Math.abs(scrollY - spot) > 90) { clearInterval(t); hand(); rest(); return no('stopped'); } // the scroll bar was dragged
    left -= gone; if (left <= 0 || ready()) { clearInterval(t); ok(); } }, 100); });
  const limit = y => Math.round(Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, y)));
  // Glides to a place that may still move while the page loads. Starts and stops gently, and never rushes.
  const glide = (id, where) => new Promise((ok, no) => {
    const from = scrollY, first = limit(where()), secs = Math.max(1.1, Math.min(2.6, .8 + Math.abs(first - from) / 800)); let k = 0, before = performance.now(), set = from; gliding = true;
    if (Math.abs(first - from) < 4) { gliding = false; spot = scrollY; return ok(); }
    const step = now => {
      if (id !== token) { gliding = false; return no('stopped'); }
      if (Math.abs(scrollY - set) > 160) { gliding = false; hand(); rest(); return no('stopped'); }
      if (live()) k = Math.min(1, k + Math.min(.2, Math.max(0, now - before) / 1000) / secs); before = now;
      const e = k < .5 ? 4 * k * k * k : 1 - (2 - 2 * k) ** 3 / 2; scrollTo({ top: from + (limit(where()) - from) * e, behavior: 'instant' }); set = scrollY;
      if (k < 1) requestAnimationFrame(step); else { gliding = false; spot = scrollY; ok(); }
    }; requestAnimationFrame(step);
  });

  const box = e => { const b = e.getBoundingClientRect(); return { y: b.top + scrollY, h: b.height }; }, bar = () => nav.offsetHeight;
  // Middle of the screen if it fits, otherwise just under the header
  const show = e => () => { const { y, h } = box(e), free = innerHeight - bar(); return h > free * .92 ? y - bar() - 12 : y - bar() - (free - h) / 2; };
  const autos = sec => Auto.list.filter(o => sec.contains(o.sec));
  // Waits while the section lights up n of its things. If nothing there moves, it gives time to read.
  const beats = async (id, sec, n, follow) => {
    const all = autos(sec), start = all.map(o => o.count), most = () => Math.max(0, ...all.map((o, i) => o.count - start[i])); if (!all.length) return wait(id, 3.4);
    await wait(id, 2.2, () => all.some(o => o.on)); if (!all.some(o => o.on)) return wait(id, 1.4);
    const ms = Math.max(...all.filter(o => o.on).map(o => o.ms)) * Auto.pace;
    for (let i = 1; i <= n; i++) { await wait(id, ms / 1000 + 1.4, () => most() >= i); if (follow && !wide()) { await wait(id, .9); const e = q(follow); if (e) await glide(id, show(e)); } }
    await wait(id, ms / 1000 * .85);
  };
  const pages = (from, to) => { const free = innerHeight - bar(), n = Math.ceil(Math.max(0, to - from - innerHeight) / (free * .78)); return Array.from({ length: n + 1 }, (_, i) => from + (n ? (to - innerHeight - from) * i / n : 0)); };

  async function visit(id, sec, p, lead) {
    sec.nextElementSibling?.querySelectorAll?.('img[loading=lazy]').forEach(i => { i.loading = 'eager'; }); // the next place is ready before we get there
    if (p.film) { const f = () => window.film?.state; await glide(id, () => 0); const plain = () => !sec.classList.contains('live'); await wait(id, 14, () => f() || plain()); if (!f()) return wait(id, 4.5); if (!f().playing && f().mode !== 'end') film.toggle(); return wait(id, 90, () => !f() || ['end', 'lost'].includes(f().mode)).then(() => wait(id, 1.6)); }
    if (p.walk || p.hall) {
      const at = q(p.at) || sec; await glide(id, box(at).h >= innerHeight - 2 ? () => box(at).y : show(at));
      if (p.hall) { await wait(id, 10, () => window.hallTour); const h = window.hallTour; if (h) { h.play(true); return wait(id, 80, () => h.state.phase === 'end').then(() => wait(id, .8)); } }
      else { await wait(id, 9, p.walk); const w = p.walk(); if (w) { if (!w.state.playing) w.toggle(); let was = -1; return wait(id, 90, () => { const s = w.state, done = s.step < was || s.mode !== 'tour'; was = s.step; return done; }); } }
    }
    if (p.each) { // cards that slide over each other
      const list = [...sec.querySelectorAll(p.each)]; await glide(id, () => box(sec).y); await wait(id, 2.4); let y = 0;
      for (const e of list) { const before = y; y += e.offsetHeight + parseFloat(getComputedStyle(e).marginBottom); const top = parseFloat(getComputedStyle(e).top) || 90; await glide(id, () => box(e.parentElement).y + before - top); await beats(id, sec, p.beats || 3); }
      return;
    }
    const { y, h } = box(sec), at = p.at && q(!wide() && p.phone || p.at);
    if (at && !(lead && box(at).y + box(at).h < scrollY + bar() + 40)) {
      if (show(at)() - y > innerHeight * .3 && !lead) { await glide(id, () => box(sec).y); await wait(id, 2.6); }
      for (const f of p.parts || [null]) {
        await glide(id, p.top ? () => box(at).y - bar() - 14 : show(at)); f?.(); if (p.start) { p.start(); autos(sec).forEach(o => { o.wait = o.ms; }); } await beats(id, sec, p.beats || 3, p.follow);
        if (p.list) { const l = q(p.list), end = () => box(l).y + box(l).h + 20, ys = pages(scrollY, end()).slice(1, 3); for (const t of ys) { await glide(id, () => t); await beats(id, sec, p.beats || 3); } }
      }
      if (p.only) return; const rest = pages(y, y + h).filter(t => t > scrollY + innerHeight * .25); for (const t of rest) { await glide(id, () => t); await beats(id, sec, 3); } return;
    }
    p.start?.(); const extra = h - innerHeight, off = extra < innerHeight * .3 ? [extra * .6] : pages(0, h);
    for (const t of off) { if (lead && t !== off.at(-1) && y + t < scrollY - 60) continue; await glide(id, () => Math.max(box(sec).y + t, lead ? scrollY : 0)); await beats(id, sec, p.beats || 3); }
  }
  async function ride(i, lead) {
    const id = ++token; clearTimeout(later); mode = 'ride'; name(); Auto.hold(false); held.splice(0).forEach(f => f());
    try { for (; i < stops.length; i++) { try { await visit(id, stops[i], plan['#' + stops[i].id] || {}, lead); } catch (e) { if (e === 'stopped') throw e; console.error('Tour skipped a place:', e); } lead = false; } await glide(id, () => 1e9); await wait(id, 2); token++; mode = 'end'; name(); }
    catch (e) { if (e !== 'stopped') { console.error(e); if (id === token) hand(); } }
  }
  const hand = () => { if (mode !== 'ride') return; token++; mode = 'hand'; name(); };
  // Carries on by itself once the visitor has done nothing for a while. Never while they are filling in a form.
  const rest = (ms = 7000) => { clearTimeout(later); if (typed || mode !== 'hand' || !stops.length) return; later = setTimeout(() => live() && !document.activeElement?.matches('input,select,textarea') ? resume() : rest(ms), ms); };
  const pause = () => { hand(); clearTimeout(later); later = 0; stopped = true; Auto.hold(true); // the button stops everything that moves by itself
    for (const w of [window.film, ...Object.values(window.tours || {})]) if (w?.state?.playing && w.state.mode !== 'end') { w.toggle(); held.push(() => { if (!w.state.playing) w.toggle(); }); }
    if (window.hallTour?.state.playing) { hallTour.play(false); held.push(() => hallTour.play(true)); } };
  const resume = () => { stopped = false; const i = here(); if (i === 0 && window.film?.state?.mode === 'end') ride(1); else ride(i, true); };
  const here = () => { let n = 0; stops.forEach((s, i) => { if (box(s).y <= scrollY + innerHeight * .4) n = i; }); return n; };
  const go = () => { if (mode === 'ride') return pause(); if (mode === 'end') { held = []; scrollTo({ top: 0, behavior: 'instant' }); spot = 0; if (window.film?.state) film.replay(); return ride(0); } typed = false; resume(); };

  function ask() {
    mode = 'off'; nav.insertBefore(btn, q('#burger')); name(); btn.onclick = () => Motion.allow(); if (!live()) return;
    const card = document.createElement('div'); card.className = 'ask'; card.setAttribute('role', 'group'); card.setAttribute('aria-label', 'Play the tour'); card.innerHTML = '<span>Animations are off on this device.</span><button type="button" class="go">Play the tour</button><button type="button" class="no" aria-label="Close">×</button>';
    card.querySelector('.go').onclick = () => Motion.allow(); card.querySelector('.no').onclick = () => card.remove(); addEventListener('hashchange', () => { if (document.body.dataset.view && document.body.dataset.view !== 'site') card.remove(); }); document.body.append(card);
  }
  function start(p) {
    plan = p; if (calm) return ask(); stops = [...document.querySelectorAll('main>section'), q('footer')]; nav.insertBefore(btn, q('#burger')); btn.onclick = go; name();
    const take = ms => { hand(); if (!stopped) rest(ms); }; addEventListener('wheel', () => take(), { passive: true, capture: true }); addEventListener('touchmove', e => { if (!nav.contains(e.target)) take(); }, { passive: true }); addEventListener('input', e => { if (e.isTrusted) { typed = true; clearTimeout(later); } });
    addEventListener('keydown', e => { if (e.isTrusted && !btn.contains(e.target) && !['Shift', 'Control', 'Alt', 'Meta', 'Escape'].includes(e.key)) take(); });
    addEventListener('click', e => { if (!e.isTrusted || btn.contains(e.target)) return; const b = e.target.closest('a,button,input,select,textarea,label,.panel,.frame,.polaroid,[data-drag]'); if (!b || b.id === 'burger') return;
      if (b.matches('.w-play,#tPlay')) setTimeout(() => { if (/Play/.test(b.textContent)) pause(); else if (mode === 'hand') ride(here(), true); }); else take(15000); }, true);
    if ((document.body.dataset.view || 'site') !== 'site') return rest(); const to = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (to && to.id !== 'top') return rest(3000); // a link to one section: show it first, then carry on from there
    try { history.scrollRestoration = 'manual'; } catch {} scrollTo({ top: 0, behavior: 'instant' }); ride(0);
  }
  return { start, get state() { return { mode, gliding, at: stops[here()]?.id }; } };
})();
