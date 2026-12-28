// The staff screen (#kitchen): new, cooking and ready orders, plus table requests.
{
  const NEXT = { __proto__: null, new: ['cooking', 'Start cooking'], cooking: ['ready', 'Mark ready'], ready: ['served', 'Served'] };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const cards = new Map();
  let stop = null, tick, station = 'all', known = null, audio = null, lock = null, undoTimer;

  const mins = t => Math.max(0, Math.floor((Date.now() - t.at) / 60000));
  const lines = t => (Array.isArray(t.items) ? t.items : []).map(i => ({ dish: byId(i.id), qty: +i.qty || 0 })).filter(l => l.dish);

  function chime() {
    if (!audio) return;
    [660, 880].forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + i * .18;
      o.frequency.value = f; g.gain.setValueAtTime(.25, at); g.gain.exponentialRampToValueAtTime(.001, at + .5);
      o.connect(g).connect(audio.destination); o.start(at); o.stop(at + .5);
    });
  }
  function fill(el, t) {
    if (t.kind === 'request') {
      el.className = 'k-call';
      el.innerHTML = `<b>Table ${esc(t.table)}</b><span>${esc(t.request)}</span><time></time><button data-id="${esc(t.id)}" data-to="served">Done</button>`;
      return;
    }
    if (t.kind === 'bill') {
      el.className = 'k-call' + (t.refund ? ' refund' : t.paid ? ' paid' : '');
      el.innerHTML = `<b>Table ${esc(t.table)}</b><span>${t.refund === 'cancelled' ? 'Order cancelled, refund ' : t.refund ? 'Paid twice, refund ' : t.paid ? 'Paid ' : ''}${inr(+t.total || 0)}, ${wayName(t.method)}${t.demo ? ' (demo)' : ''}${t.method === 'room' ? `: room ${esc(t.room)}, ${esc(t.name)}` : ''}</span><time></time>
        <button data-id="${esc(t.id)}" data-to="served">${t.paid ? 'Done' : 'Mark paid'}</button>${t.paid ? '' : `<button class="k-no" data-id="${esc(t.id)}" data-to="cancelled">Decline</button>`}`;
      return;
    }
    const [to, label] = NEXT[t.status] || NEXT.new;
    el.className = 'k-card';
    el.innerHTML = `<header><h3>Table ${esc(t.table)}</h3><span class="k-tag${t.paidBy ? ' yes' : ''}">${t.paidBy ? 'Paid' : 'Pay later'}</span><time></time></header>
      <ul>${lines(t).map(l => `<li><b>${l.qty}</b><span>${mark(l.dish)}${l.dish.name}<small>${VENUES.find(v => v.id === l.dish.venue).name}</small></span></li>`).join('')}</ul>
      ${t.note ? `<p class="k-note">${esc(t.note)}</p>` : ''}
      <div class="k-foot"><button class="btn" data-id="${esc(t.id)}" data-to="${to}">${label}</button>${t.status === 'new' ? `<button class="k-no" data-id="${esc(t.id)}" data-to="cancelled">Cancel</button>` : ''}</div>`;
  }
  function times() {
    cards.forEach(c => { const m = mins(c.t); c.el.querySelector('time').textContent = m ? m + ' min' : 'Just now'; c.el.classList.toggle('late', c.t.status !== 'ready' && m >= 20); });
  }
  function draw(list) {
    list = [...list].sort((a, b) => a.at - b.at);
    const ids = new Set(list.map(t => t.id));
    if (known && list.some(t => t.status === 'new' && !known.has(t.id))) chime();
    known = new Set([...(known || []), ...ids]);
    cards.forEach((c, id) => { if (!ids.has(id)) { c.el.remove(); cards.delete(id); } });
    list.forEach(t => {
      let c = cards.get(t.id);
      const sig = JSON.stringify([t.status, t.items, t.note, t.request, t.paid, t.total, t.refund, t.paidBy]);
      if (!c) cards.set(t.id, c = { el: document.createElement('article') });
      c.t = t;
      if (c.sig !== sig) {
        c.sig = sig; fill(c.el, t);
        const home = $(t.kind !== 'order' ? '#kCalls' : `#k-${t.status in NEXT ? t.status : 'new'}`);
        home.append(c.el);
        [...home.children].sort((a, b) => at(a) - at(b)).forEach((e, i) => { if (home.children[i] !== e) home.insertBefore(e, home.children[i]); });
      }
    });
    filter(); times();
  }
  const at = el => [...cards.values()].find(c => c.el === el)?.t.at || 0;
  function filter() {
    const n = { new: 0, cooking: 0, ready: 0 };
    cards.forEach(c => {
      if (c.t.kind !== 'order') return;
      const show = station === 'all' || lines(c.t).some(l => l.dish.venue === station);
      c.el.hidden = !show; if (show) n[c.t.status in n ? c.t.status : 'new']++;
    });
    for (const s in n) { $(`#n-${s}`).textContent = n[s]; $(`#k-${s}`).dataset.empty = n[s] ? '' : { new: 'No new orders', cooking: 'Nothing on the stove', ready: 'Nothing waiting to go out' }[s]; }
    $('#kStations').innerHTML = [{ id: 'all', name: 'All kitchens' }, ...VENUES].map(v => `<button data-station="${v.id}" aria-pressed="${v.id === station}">${v.name}</button>`).join('');
  }
  function state(s) {
    $('#kPin').hidden = s !== 'pin'; $('#kBoard').hidden = s === 'pin';
    $('#kState').dataset.s = s;
    $('#kState').textContent = { live: 'Live', lost: 'Connection lost, retrying. Orders may be missing.', pin: 'Locked', wait: 'Too many PIN attempts. Try again in a few minutes.' }[s];
    $('#kHint').hidden = Orders.mode !== 'device';
  }
  async function move(id, to, btn) {
    const c = cards.get(id), from = c?.t.status;
    btn.disabled = true;
    try {
      const bill = c?.t.kind === 'bill', wasPaid = !!c?.t.paid;
      await Orders.setStatus(id, to, bill ? { paid: wasPaid || to === 'served' } : {});
      if (c && c.t.kind !== 'request' && (to === 'served' || to === 'cancelled')) {
        const u = $('#kUndo'); u.hidden = false;
        u.querySelector('span').textContent = `Table ${c.t.table} ${bill ? (to === 'served' ? 'bill settled' : 'bill declined') : to}`;
        u.querySelector('button').onclick = () => { u.hidden = true; Orders.setStatus(id, from, bill ? { paid: wasPaid } : {}).catch(() => { $('#kState').textContent = 'Undo did not save'; }); };
        clearTimeout(undoTimer); undoTimer = setTimeout(() => { u.hidden = true; }, 8000);
      }
    } catch { $('#kState').dataset.s = 'lost'; $('#kState').textContent = 'That change did not save. Please try again.'; }
    btn.disabled = false;
  }

  $('#kitchenView').addEventListener('click', e => {
    const b = e.target.closest('[data-to]'), s = e.target.closest('[data-station]');
    if (b) move(b.dataset.id, b.dataset.to, b);
    if (s) { station = s.dataset.station; filter(); $(`[data-station="${station}"]`).focus(); }
  });
  $('#kSound').onclick = async () => {
    if (audio) { audio.close(); audio = null; } else { audio = new AudioContext(); await audio.resume(); chime(); }
    $('#kSound').textContent = audio ? 'Sound on' : 'Turn sound on'; $('#kSound').setAttribute('aria-pressed', !!audio);
  };
  $('#kPinForm').onsubmit = e => { e.preventDefault(); Orders.setPin($('#k-pin').value.trim()); $('#k-pin').value = ''; Kitchen.close(); Kitchen.open(); };
  $('#kExit').onclick = () => { location.hash = 'top'; };

  window.Kitchen = {
    open() {
      if (stop) return;
      known = null; filter();
      stop = Orders.watchOpen(draw, state);
      tick = setInterval(times, 15000);
      navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {});
    },
    close() { if (!stop) return; stop(); stop = null; clearInterval(tick); lock?.release(); lock = null; cards.forEach(c => c.el.remove()); cards.clear(); }
  };
}
