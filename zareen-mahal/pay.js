// The bill sheet on the table page. Card and UPI details are entered only in Razorpay's own window.
{
  const WAYS = [
    { id: 'upi', online: true, label: 'UPI', text: 'Google Pay, PhonePe, Paytm, BHIM' },
    { id: 'card', online: true, label: 'Credit or debit card', text: 'Visa, Mastercard, RuPay, Amex' },
    { id: 'netbanking', online: true, label: 'Net banking or wallet', text: 'All major banks' },
    { id: 'cash', label: 'Cash', text: 'A steward brings the bill' },
    { id: 'machine', label: 'Card machine', text: 'A steward brings it to you' },
    { id: 'room', label: 'Charge to my room', text: 'For hotel guests' }
  ];
  let bill = null, way = '', tip = 0, pending = null;
  // On the server, online payment appears only when Razorpay keys are set. In a preview it is simulated.
  window.canPayOnline = () => Orders.mode !== 'server' || !!HOTEL.payOnline;
  const ways = () => WAYS.filter(w => w.online ? canPayOnline() : !bill.onlineOnly);
  const sums = () => { const sub = bill.lines.reduce((a, l) => a + l.dish.price * l.qty, 0), tax = Math.round(sub * (1 + HOTEL.taxRate)) - sub, extra = Math.round(sub * tip / 100); return { sub, tax, extra, total: sub + tax + extra }; };

  function draw() {
    const s = sums(), w = WAYS.find(w => w.id === way), row = (a, b, c = '') => `<p class="sum ${c}"><span>${a}</span><span>${b}</span></p>`;
    $('#payLines').innerHTML = bill.lines.map(l => row(`${l.qty} × ${l.dish.name}`, inr(l.dish.price * l.qty))).join('');
    $('#payTips').innerHTML = [0, 5, 10].map(n => `<button type="button" data-tip="${n}" aria-pressed="${n === tip}">${n ? n + '%' : 'No tip'}</button>`).join('');
    $('#paySum').innerHTML = row('Dishes', inr(s.sub)) + row(`Taxes (${HOTEL.taxRate * 100}%)`, inr(s.tax)) + (s.extra ? row('Tip', inr(s.extra)) : '') + row('Total', inr(s.total), 'total');
    $('#payWays').querySelectorAll('input').forEach(i => { i.checked = i.value === way; });
    $('#payRoom').hidden = way !== 'room';
    $('#payRoom').querySelectorAll('input').forEach(i => { i.required = way === 'room'; });
    $('#payBtn').disabled = !way;
    $('#payBtn').textContent = !w ? 'Choose how to pay' : w.online ? `Pay ${inr(s.total)}` : 'Ask for the bill';
  }
  const loadCheckout = () => window.Razorpay ? Promise.resolve() : new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = ok; s.onerror = () => { s.remove(); no(new Error('Checkout did not load')); }; document.head.append(s);
  });
  const checkout = (id, pay) => new Promise((done, stopped) => {
    new Razorpay({
      key: pay.key, order_id: pay.order, amount: pay.amount, currency: 'INR', name: HOTEL.name, description: `Table ${bill.table}`,
      prefill: { method: way }, theme: { color: '#4a0a24' },
      handler: r => done(Orders.confirm(id, r)), modal: { ondismiss: () => stopped(new Error('closed')) }
    }).open();
  });
  const say = t => { $('#payMsg').textContent = t; };

  async function submit(e) {
    e.preventDefault();
    const w = WAYS.find(w => w.id === way), current = bill, btn = $('#payBtn');
    if (!w) return;
    const ticket = { kind: 'bill', table: bill.table, orders: bill.orders, tip, method: way, online: !!w.online };
    if (way === 'room') Object.assign(ticket, { room: $('#p-room').value.trim(), name: $('#p-name').value.trim() });
    const sig = JSON.stringify(ticket);
    if (pending?.sig !== sig) pending = { sig, id: Orders.newId() }; // the same choice retried is the same bill
    const id = pending.id;
    btn.disabled = true; say('');
    try {
      if (w.online && Orders.mode === 'server') await loadCheckout();
      const { pay } = await Orders.sendBill(ticket, id, sums().total);
      current.placed(id);
      if (w.online && Orders.mode !== 'server') { $('#payForm').hidden = true; $('#payDemo').hidden = false; $('#payDemo b').textContent = `${w.label}, ${inr(sums().total)}`; return; }
      if (pay) await checkout(id, pay);
      pending = null; $('#pay').close();
    } catch (err) {
      say(err.message === 'closed' ? 'Payment was not completed. You can try again or choose another way.'
        : err.status === 409 ? 'This order is already paid. Close this window to see the latest status.'
        : err.paying ? 'We are still confirming your payment. Please do not pay again. A steward can check it for you.'
        : 'That did not go through. Please try again or ask a steward.');
      if (err.paying) return; // leave the button off so nobody pays twice
    }
    btn.disabled = false;
  }

  $('#payForm').addEventListener('submit', submit);
  $('#payWays').addEventListener('change', e => { way = e.target.value; say(''); draw(); });
  $('#payTips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { tip = +b.dataset.tip; draw(); $(`[data-tip="${tip}"]`).focus(); } });
  $('#payDemoYes').onclick = async () => {
    try { await Orders.setStatus(pending.id, 'new', { paid: true, demo: true }); pending = null; $('#pay').close(); }
    catch { $('#payDemo p').textContent = 'That did not save. Please try again.'; }
  };
  $('#payDemoNo').onclick = () => { $('#payDemo').hidden = true; $('#payForm').hidden = false; $('#payBtn').disabled = false; };

  // held: the kitchen is waiting for this payment. onlineOnly: hide cash, machine and room.
  // b: { table, orders: [ids], lines: [{ dish, qty }], placed(billId) }
  window.openBill = b => {
    bill = b; tip = 0; say('');
    $('#payHold').hidden = !b.held;
    if (!ways().some(w => w.id === way)) way = '';
    $('#payWays').innerHTML = ways().map(w => `<label><input type="radio" name="way" value="${w.id}"><span><b>${w.label}</b><small>${w.text}</small></span></label>`).join('');
    $('#payForm').hidden = false; $('#payDemo').hidden = true;
    draw(); $('#pay').showModal();
  };
  window.wayName = id => WAYS.find(w => w.id === id)?.label || 'Payment';
}
