// Two tours made of photographs: places for couples, and the corners of the house. Both run by themselves, with buttons to pause or jump.
{
  // place: [name, colour, text, booking (what, time, where), photos: [file, ring positions [x, y, width, height, words]]]
  const COUPLES = [
    ['The window table', '#ffc04a', 'Morning light, a small table and the whole street to gossip about.', ['Morning date', '09:30', 'Window tables'], [['c-window', [.385, .5, .085, .09, 'Small on purpose. You can reach across.'], [.66, .42, .085, .17, 'The seat where the light falls best']]]],
    ['The brick corner', '#ff8a4c', 'Two leather armchairs at the quiet end, turned towards each other and nobody else.', ['Noon date', '14:00', 'Quiet corner'], [['c-corner', [.40, .58, .13, .08, 'Two coffees. No one hurries the second.'], [.385, .24, .1, .22, 'Old brick, warm all winter']]]],
    ['The umbrella yard', '#ff7fa8', 'One wooden table under a red umbrella full of little lights. Only one couple at a time.', ['Night date', '20:00', 'Surprise us'], [['c-umbrella', [.63, .2, .2, .13, 'Four hundred tiny lights, just for you'], [.55, .81, .14, .1, 'The only table out here']]]],
    ['The night deck', '#7ccbff', 'Open sky, a tall lamp to keep you warm, and dinner already laid when you walk up.', ['Candle night', '21:00', 'Surprise us'], [['c-deck', [.51, .77, .27, .1, 'Laid before you arrive'], [.86, .73, .12, .14, 'Cushions, and a blanket if you stay late']]]],
    ['The sharing table', '#6be3a4', 'For the couple that says “just coffee” and then looks at the counter. Everything sweet comes on one plate.', ['Blind date', '18:00', 'Window tables'], [['c-dessert', [.54, .89, .15, .08, 'One plate, and nobody counts'], [.79, .71, .14, .16, 'Refilled before it goes cold']]]],
    ['The “yes” table', '#ffe066', 'Planning to ask the big question? We keep the ring, the timing and the secret.', ['Candle night', '20:30', 'Quiet corner'], [['c-yes', [.56, .36, .15, .17, 'We watch the clock. You watch them.', 5]]]]
  ];
  const HOUSE = [
    ['Window tables', '#ffc04a', 'For two. Morning sun, evening lamps, and the whole street to talk about.', 0, [['g-window', [.27, .6, .085, .17, 'A full press pot, two cups'], [.565, .57, .07, .14, 'Something growing on every table']]]],
    ['Quiet corner', '#7ccbff', 'No calls, no speakers overhead. For work, books and serious whispering.', 0, [['alone', [.62, .69, .28, .13, 'A shelf of books you may take home'], [.46, .38, .2, .15, 'Nobody asks if you are waiting for someone']]]],
    ['Family side', '#6be3a4', 'Round tables, soft chairs and room for a pram.', 0, [['family', [.5, .69, .2, .08, 'Round, so everyone hears the joke'], [.87, .68, .1, .225, 'Children’s plates from ₹180']]]],
    ['Two kitchens', '#ff8a4c', 'Veg on one side, non-veg on the other. They share nothing but the roof.', 0, [['g-counter', [.2, .37, .08, .28, 'Veg and non-veg, clearly marked'], [.46, .63, .07, .17, 'Separate cooks, pans and oil'], [.8, .62, .19, .13, 'Coffee is made in between']]]],
    ['The Oak Room', '#c3a6ff', 'A door that shuts, a screen, and tables for up to 24.', 0, [['meeting', [.8, .53, .2, .13, 'Fast Wi-Fi, HDMI and lunch without a pause'], [.2, .28, .13, .18, 'Fresh flowers before you arrive']], ['party', [.49, .53, .07, .08, 'The cake comes out on your signal']]]],
    ['Smoking terrace', '#ff7fa8', 'Outdoors, behind a glass wall and its own door, so no smoke comes inside. Adults only.', 0, [['terrace', [.28, .79, .14, .12, 'A long fire, lit from six'], [.62, .73, .19, .13, 'Deep sofas, far from every other table']]]]
  ];
  const can = !calm && window.WebGL2RenderingContext && location.protocol !== 'file:', HOLD = 3;

  function tour({ box, tag, places, aim, top, foot, bar, show }) {
    const shots = places.flatMap((p, i) => p[4].map(([img, ...spots]) => ({ img, relief: .11, stops: spots.map(s => ({ at: [s[0], s[1]], r: [s[2], s[3]], hue: p[1], zoom: 1.32, say: s[4], hold: s[5], place: i })) }))), stops = shots.flatMap(s => s.stops), first = i => stops.findIndex(s => s.place === i);
    let now = -1, w = null; const still = $('img', box);
    const set = (place, say) => { if (place !== now) { now = place; still.src = `assets/img/${places[place][4][0][0]}.jpg`; } show(place, say); };
    set(0, stops[0].say);
    const go = i => { if (w) w.go(first(i)); else { set(i, stops[first(i)].say); bar.show({ mode: 'tour', playing: false }, i); } };
    if (!can) { $('.w-play', bar.el)?.remove(); bar.show({ mode: 'tour', playing: false }, 0); return go; }
    const near = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; near.disconnect();
      Walk.start({ box, base: 'assets/img/', shots, hold: HOLD, tag, aim, top, foot, under: .7, loop: true, on: s => { if (s.mode === 'lost') { w = null; return; } const p = stops[s.step]; if (!p) return; set(p.place, p.say); tag.textContent = p.say; tag.style.setProperty('--hue', p.hue); bar.show(s, p.place); } })
        .then(x => { w = x; bar.play?.(x); (window.tours ??= {})[box.id] = x; }).catch(e => console.info('The photo tour is not available, showing photos:', e.message));
    }, { rootMargin: '900px' }); near.observe(box);
    return go;
  }

  { // For two
    const el = $('#cBar'), c = Walk.controls(el, COUPLES.map(p => [p[0], p[1]]), HOLD * 2), card = $('#cCard'), head = $('.c-over h2'); let was = -1;
    const go = tour({ box: $('#cStage'), tag: $('#cTag'), places: COUPLES, aim: a => a > 1 ? [.34, .06] : [0, .26], top: a => a > 1 ? head.offsetTop + head.offsetHeight + 6 : 150, foot: a => card.parentElement.offsetHeight - (a > 1 ? el : card).offsetTop + 12, bar: { el, show: c.show, play: w => { $('.w-play', el).onclick = () => w.toggle(); } },
      show: (i, say) => { if (i !== was) { was = i; const [name, hue, text, book] = COUPLES[i]; card.style.setProperty('--hue', hue); card.innerHTML = `<h3>${name}</h3><p>${text}</p><p class="say"></p><a class="btn" href="#reserve">Book this table</a>`; $('a', card).onclick = () => goBook(book[0], book[1], 2, book[2]); } $('.say', card).textContent = say; } });
    $$('[data-i]', el).forEach((b, i) => { b.onclick = () => go(i); });
  }
  { // The house
    $('#zones').innerHTML = HOUSE.map(([n, h, t], i) => `<li><button type="button" data-z="${i}" style="--hue:${h}" aria-pressed="false"><b>${n}</b><span>${t}</span></button></li>`).join('');
    const el = $('#hBar'), rows = $$('#zones button'), play = $('.w-play', el);
    const go = tour({ box: $('#hStage'), tag: $('#hTag'), places: HOUSE, aim: () => [0, .06], top: () => 14, foot: a => a > 1 ? -999 : 76, bar: { el, show: (s, i) => { rows.forEach((b, n) => b.setAttribute('aria-pressed', n === i)); play.textContent = s.playing ? 'Pause' : 'Play'; }, play: w => { play.onclick = () => w.toggle(); } },
      show: (i, say) => { $('#hSay').textContent = say; $('#hSay').style.setProperty('--hue', HOUSE[i][1]); } });
    rows.forEach((b, i) => { b.onclick = () => go(i); });
  }
}
