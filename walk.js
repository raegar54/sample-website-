// A camera that walks through photographs. Each photo has a depth map, so near things move more than far ones; doors are cut from
// the photo and swing on hinges. It runs on its own clock (not the scroll or the frame rate), then points things out one by one.
window.Walk = (() => {
  const T = .42, STEPS = 18; // T: half the height seen at distance 1
  const VERT = `#version 300 es
uniform vec3 O, A, B, cam; uniform vec2 lens; out vec2 p; out vec3 at;
void main(){ p = vec2(gl_VertexID & 1, gl_VertexID >> 1); at = O + A * p.x + B * p.y; vec3 v = at - cam; gl_Position = vec4(v.xy * lens, -v.z - .02, -v.z); }`;
  const FRAG = `#version 300 es
precision highp float; in vec2 p; in vec3 at; out vec4 c;
uniform sampler2D photo, depth, mask; uniform vec3 cam, gain, hue; uniform vec4 uv, spot; uniform vec2 span; uniform float relief, alpha, water, t, lit; uniform int kind, cut;
void main(){
  if (kind == 1) { float d = max(0., 1. - length(p - .5) * 2.); c = vec4(gain * d * d * alpha, 0.); return; }
  if (kind == 2) { c = vec4(gain * alpha, alpha); return; }
  vec2 u = uv.xy + p * uv.zw, gx = dFdx(u), gy = dFdy(u); float wet = max(0., u.y - water), low = 1.;
  if (wet > 0.) { u.y = water - wet * .92; float a = wet * 90. / (.25 + wet * 2.4); u.x += (sin(a - t * 1.7) + sin(a * 1.7 + u.x * 26. + t * 1.1)) * (.0012 + wet * .012); u.y += sin(a * 1.3 + u.x * 40. - t * 2.1) * wet * .02; low = .74 - wet * .9; }
  vec2 dir = clamp((cam.xy - at.xy) / max(cam.z - at.z, .1), -1.3, 1.3) * relief / span * uv.zw * vec2(1., -1.), q = u; float was = 0.;
  if (relief > 0.) for (int i = 0; i <= ${STEPS}; i++) { float h = 1. - float(i) / ${STEPS}.; q = u + dir * (h - .55); float gap = textureLod(depth, q, 0.).r - h; if (gap >= 0.) { q += dir / ${STEPS}. * (gap / max(gap - was, .0001)); break; } was = gap; }
  float a = alpha; if (cut != 0 && u.x > 0. && u.x < 1. && wet == 0.) { float m = textureLod(mask, q, 0.).r; a *= smoothstep(.35, .65, cut > 0 ? m : 1. - m); }
  vec3 k = textureGrad(photo, q, gx, gy).rgb * gain * low;
  if (lit > 0.) { // the thing being pointed at stays bright inside a coloured ring; the rest dims
    float e = length((u - spot.xy) / spot.zw), w = fwidth(e) + .012, beat = .5 + .5 * sin(t * 3.4);
    k *= mix(1., mix(1.03, .48, smoothstep(.95, 1.3, e)), lit);
    k += hue * lit * (exp(-abs(e - 1.) * 9.) * (.2 + .2 * beat) + smoothstep(.05, 0., abs(e - 1.08 - beat * .22)) * .5 * (1. - beat));
    k = mix(k, hue, lit * smoothstep(w * 3.6, w * 2.2, abs(e - 1.)));
  }
  c = vec4(k * a, a);
}`;
  const cut = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = v => { v = cut(v); return v * v * (3 - 2 * v); }, part = (v, a, b) => ease((v - a) / (b - a));
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  // A smooth path through [time, x, y, z] points, with no stops or jerks at the points
  const along = (keys, s) => {
    let i = 0; while (i < keys.length - 2 && s > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], d = b[0] - a[0], k = cut((s - a[0]) / d), slope = (n, j) => { const p = keys[n - 1], q = keys[n], r = keys[n + 1]; if (!p || !r) return 0; const u = (q[j] - p[j]) / (q[0] - p[0]), v = (r[j] - q[j]) / (r[0] - q[0]); return u * v <= 0 ? 0 : 2 * u * v / (u + v); };
    return [1, 2, 3].map(j => { const k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * a[j] + (k3 - 2 * k2 + k) * d * slope(i, j) + (3 * k2 - 2 * k3) * b[j] + (k3 - k2) * d * slope(i + 1, j); });
  };

  // box: element to fill. intro: scenes that play once. shots: photos to look round, each with stops. on(state): called whenever the step changes.
  async function start({ box, base = 'img/', intro = [], shots, aim = () => [0, 0], hold = 3.4, under = 0, tag = null, top = () => 80, foot = () => -999, on = () => {}, tick = () => {}, loop: again = false }) {
    const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('No WebGL 2');
    canvas.setAttribute('aria-hidden', 'true');
    const pr = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(pr, o); }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || 'shader'); gl.useProgram(pr);
    const U = new Proxy({}, { get: (o, n) => o[n] ??= gl.getUniformLocation(pr, n) }); ['photo', 'depth', 'mask'].forEach((n, i) => gl.uniform1i(U[n], i));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // Photos are decoded and shrunk away from the main thread, so nothing stutters while the camera moves
    const cap = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), Math.max(innerWidth, innerHeight) * Math.min(devicePixelRatio, 2) > 2000 && innerWidth > 900 ? 2600 : 1500), tex = {};
    const load = (n, mips) => tex[n] ??= (async () => {
      const i = new Image(); i.src = base + n + '.jpg'; await i.decode(); let src = i; const k = cap / Math.max(i.naturalWidth, i.naturalHeight);
      try { src = await createImageBitmap(i, k < 1 ? { resizeWidth: Math.round(i.naturalWidth * k), resizeHeight: Math.round(i.naturalHeight * k), resizeQuality: 'high' } : {}); } catch { /* older browsers use the photo as it is */ }
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      if (mips) gl.generateMipmap(gl.TEXTURE_2D);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      return tex[n] = Object.assign(t, { ar: i.naturalWidth / i.naturalHeight, ok: true });
    })();
    const files = l => [load(l.img, true), load('depth/' + l.img), ...(l.mask ? [load(l.mask)] : [])], ready = s => (s.layers || [s]).every(l => tex[l.img]?.ok && tex['depth/' + l.img]?.ok && (!l.mask || tex[l.mask]?.ok));
    const get = s => Promise.all((s.layers || [s]).flatMap(files));

    let W = 1, H = 1, asp = 1, fine = 1, clock = 0, cam = [0, 0, 1];
    const bind = (u, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); };
    const quad = (O, A, B, o = {}) => {
      gl.uniform3fv(U.O, O); gl.uniform3fv(U.A, A); gl.uniform3fv(U.B, B); gl.uniform3fv(U.cam, cam); gl.uniform2f(U.lens, 1 / (T * asp), 1 / T);
      gl.uniform1i(U.kind, o.kind || 0); gl.uniform3fv(U.gain, o.gain || [1, 1, 1]); gl.uniform1f(U.alpha, o.alpha ?? 1);
      if (!o.kind) { bind(0, tex[o.img]); bind(1, tex['depth/' + o.img]); bind(2, tex[o.mask || o.img]); gl.uniform1i(U.cut, o.mask ? o.inside ? -1 : 1 : 0); gl.uniform4fv(U.uv, o.uv || [0, 0, 1, 1]); gl.uniform2f(U.span, Math.hypot(...A), Math.hypot(...B)); gl.uniform1f(U.relief, o.relief || 0); gl.uniform1f(U.water, o.water || 9); gl.uniform1f(U.t, clock); gl.uniform1f(U.lit, o.lit || 0); if (o.lit) { gl.uniform4fv(U.spot, o.spot); gl.uniform3fv(U.hue, o.hue); } }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    // A photo standing in the world: centre x, y, z and height. grow: how much to extend past [left and right, top, bottom]; the sides repeat as in a mirror.
    const stand = (l, o = {}) => { const h = l.h || 1, w = h * tex[l.img].ar, [x = 0, y = 0, z = 0] = l.at || [], [gx, gt, gb] = l.grow || [0, 0, 0]; quad([x - w * (.5 + gx), y + h * (.5 + gt), z], [w * (1 + gx * 2), 0, 0], [0, -h * (1 + gt + gb), 0], { ...l, uv: [-gx, -gt, 1 + gx * 2, 1 + gt + gb], relief: (l.relief ?? .1) * h, ...o }); };
    const glow = (x, y, z, r, gain, alpha = 1) => quad([x - r, y + r, z], [2 * r, 0, 0], [0, -2 * r, 0], { kind: 1, gain, alpha });

    // Where the camera stands to see a whole photo (height 1), or one stop on it
    const whole = s => Math.min(.5, tex[s.img].ar / (2 * asp)) / T / 1.09;
    // under: how far the camera may sink below the photo, where the caption covers the page
    const pose = (s, stop) => { const full = whole(s), d = stop ? Math.min(full, Math.max(full / (stop.zoom || 1.45), stop.r[0] * tex[s.img].ar / (.84 * T * asp))) : full, ar = tex[s.img].ar, mx = Math.max(0, ar / 2 - d * T * asp * 1.05), my = Math.max(0, .5 - d * T * 1.05); if (!stop) return [cut((s.at?.[0] ?? .5) * ar - ar / 2, -mx, mx), 0, d]; const [ax, ay] = aim(asp); return [cut((stop.at[0] - .5) * ar - ax * d * T * asp, -mx, mx), cut(.5 - stop.at[1] - ay * d * T, -my - under * d * T, my), d]; };

    // Doors: the room far behind, the wall with a hole, and two leaves cut from the same photo
    const doorway = (s, k, a) => {
      const w = tex[s.wall.img].ar, [u0, u1, v0, v1] = s.hole, x0 = (u0 - .5) * w, x1 = (u1 - .5) * w, xm = (s.seam - .5) * w, y0 = .5 - v0, y1 = .5 - v1, open = part(k, ...s.opens) * 1.75, room = shots[0], far = s.far, hr = far.h(), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      if (open > .001) { stand({ ...room, layers: 0, stops: 0, at: [cx, cy, -far.z], h: hr, grow: [.5, 0, 0] }, { gain: Array(3).fill(.8 + .2 * part(k, ...s.opens)) }); glow(cx, cy, -.5, 1.3, s.light, .3 * Math.sin(Math.PI * part(k, s.opens[0], s.secs))); }
      stand({ ...s.wall, grow: [1.2, 0, 0] }, { alpha: a });
      const sh = 1 - .5 * Math.sin(Math.min(open, 1.57)), g = [sh, sh, sh];
      for (const [hx, w1, ua, ub] of [[x0, xm - x0, u0, s.seam], [x1, xm - x1, u1, s.seam]]) {
        const c = Math.cos(open), n = -Math.sin(open), L = Math.abs(w1), th = .012, end = [hx + w1 * c, y0, L * n]; if (open > .01) quad([end[0], end[1], end[2] - th], [0, 0, th], [0, y1 - y0, 0], { kind: 2, gain: s.edge, alpha: a });
        quad([hx, y0, 0], [w1 * c, 0, L * n], [0, y1 - y0, 0], { ...s.wall, inside: true, uv: [ua, v0, ub - ua, v1 - v0], relief: 0, gain: g, alpha: a });
      }
      for (const [x, y, r, p] of s.lamps || []) glow((x - .5) * w, .5 - y, .02, r, s.light, a * p * (.85 + .15 * Math.sin(clock * 7 + x * 40) * Math.sin(clock * 3.1 + x * 9)));
    };
    // The door scene must end at z = -.3: from there the room, 4 behind the wall, is seen exactly as the tour begins
    const door = intro.at(-1); if (door?.hole) { door.far = { z: 4, h: () => 3.7 / whole(shots[0]) }; door.layers = [door.wall, shots[0]]; }
    let t0 = 0; for (const s of intro) { s.from = t0; t0 += s.secs - (s.fade ?? .9); } const total = intro.length ? intro.at(-1).from + intro.at(-1).secs : 0;
    const scene = (s, k, a) => {
      cam = along(s.path(asp), k); const bob = cut(k) * (1 - part(k, s.secs - 1, s.secs)); cam[1] += Math.sin(k * 5.2) * .0022 * bob; cam[0] += Math.sin(k * 2.6) * .002 * bob;
      if (s.hole) return doorway(s, k, a); for (const l of s.layers) if (cam[2] > (l.at?.[2] || 0) + .03) stand(l, { alpha: a });
    };

    const stops = shots.flatMap((s, n) => s.stops.map(p => ({ ...p, shot: n, hue3: rgb(p.hue) })));
    let mode = intro.length ? 'intro' : 'tour', T1 = 0, n = 0, since = 0, playing = true, shot = 0, old = -1, mix = 1, lit = 0, eye = null, vel = [0, 0, 0], oldEye = null, mx = 0, my = 0, sx = 0, sy = 0, wide = false, stir = 0, waiting = null;
    const tell = () => on({ mode, step: mode === 'tour' ? n : -1, playing });
    const go = (i, pick) => { if (!ready(shots[stops[i].shot])) { waiting = [i, pick]; get(shots[stops[i].shot]); return; } waiting = null; if (mode === 'intro') { eye = pose(shots[stops[i].shot]); shot = stops[i].shot; } mode = 'tour'; wide = false; if (stops[i].shot !== shot) { old = shot; oldEye = eye; shot = stops[i].shot; eye = pose(shots[shot]); eye[2] *= 1.04; vel = [0, 0, 0]; mix = 0; lit = 0; } n = i; since = 0; if (pick) playing = false; tell(); };
    const finish = () => { mode = 'end'; since = 0; tell(); };

    const draw = dt => {
      if (mode === 'intro' && waiting && ready(shots[stops[waiting[0]].shot])) go(...waiting);
      clock += dt; sx += (mx - sx) * Math.min(1, dt * 3); sy += (my - sy) * Math.min(1, dt * 3);
      gl.viewport(0, 0, W, H); gl.clearColor(.05, .02, .04, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      if (mode === 'intro') {
        if (playing) { const next = intro.find(s => s.from > T1) || shots[0]; T1 += dt; if (!ready(next)) T1 = Math.min(T1, (next.from ?? total) - .02); }
        if (T1 >= total) { stir = 0; mode = 'tour'; n = 0; since = -.5; shot = 0; eye = pose(shots[0]); vel = [0, 0, 0]; mix = 1; lit = 0; tell(); }
        else { for (const s of intro) if (T1 >= s.from && T1 < s.from + s.secs && ready(s)) scene(s, T1 - s.from, s.from ? cut((T1 - s.from) / (s.fade ?? .9)) : 1); tick(T1); if (tag) tag.style.opacity = 0; return; }
      }
      if (waiting && ready(shots[stops[waiting[0]].shot])) go(...waiting);
      const stop = stops[n], here = shots[stop.shot];
      if (playing && mode === 'tour') { since += dt; if (since > (stop.hold || hold)) { const next = n + 1; if (next < stops.length) { if (ready(shots[stops[next].shot])) go(next); } else if (again) { if (ready(shots[0])) go(0); } else finish(); } }
      if (!eye) eye = pose(here); wide = mode === 'end';
      // A soft spring: starts gently, arrives gently, the same on every device
      const want = pose(shots[shot], wide ? null : stop); let left = dt; while (left > 0) { const d = Math.min(left, .016); left -= d; for (let j = 0; j < 3; j++) { vel[j] += ((want[j] - eye[j]) * 5.2 - vel[j] * 4.5) * d; eye[j] += vel[j] * d; } }
      if (mix < 1) mix = Math.min(1, mix + dt / 1.1); const settled = Math.abs(want[0] - eye[0]) + Math.abs(want[1] - eye[1]) < .12 && mix > .8; lit += ((settled && !wide ? 1 : 0) - lit) * Math.min(1, dt * 4.5);
      stir += ((playing ? 1 : .25) - stir) * Math.min(1, dt * .9); const at = e => [e[0] + (sx * .02 + Math.sin(clock * .6) * .009) * stir, e[1] + (Math.sin(clock * .43) * .005 - sy * .012) * stir, e[2]];
      const ar = tex[shots[shot].img]?.ar || 1, room = Math.min(1, .86 * eye[2] * T * asp / (stop.r[0] * ar)), ring = stop.r.map(v => v * room); // the ring always fits the screen
      if (mix < 1 && old >= 0 && ready(shots[old])) { oldEye[2] -= dt * .22; cam = at(oldEye); stand(shots[old]); }
      cam = at(eye); if (ready(shots[shot])) stand({ ...shots[shot], grow: [0, 0, under] }, { alpha: ease(mix), lit, spot: [...stop.at, ...ring], hue: stop.hue3 });
      if (tag) { const X = ((stop.at[0] - .5) * ar - cam[0]) / (cam[2] * T * asp), Y = (.5 - stop.at[1] + ring[1] * 1.12 - cam[1]) / (cam[2] * T), w = box.clientWidth, h = box.clientHeight, m = tag.offsetWidth / 2 + 10, y = (1 - Y) / 2 * h, low = y - tag.offsetHeight < top(asp), below = y + 2.24 * ring[1] / (2 * cam[2] * T) * h; tag.style.transform = `translate(${cut((X + 1) / 2 * w, m, w - m)}px,${Math.min(low ? below : y, h - foot(asp) - (low ? tag.offsetHeight : 0))}px) translate(-50%,${low ? 0 : -100}%)`; tag.style.opacity = lit; }
    };

    // Runs only while on screen. If a device cannot keep up, the picture gets a little softer instead of slower.
    let running = false, seen = false, last = 0, slow = 0, count = 0;
    const size = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; const s = Math.min(devicePixelRatio, 1.75) * fine; W = canvas.width = Math.round(w * s); H = canvas.height = Math.round(h * s); asp = w / h; if (!running && last) draw(0); };
    const frame = now => { if (!running) return; const gone = Math.max(0, now - last) / 1000; last = now; draw(Math.min(gone, .25)); if (gone < .4) { slow += gone; if (++count === 24) { if (slow / 24 > .024 && fine > .45) { fine *= .8; size(); } slow = count = 0; } } requestAnimationFrame(frame); };
    const check = () => { const g = seen && !document.hidden && (document.body.dataset.view || 'site') === 'site'; if (g === running) return; running = g; if (g) { last = performance.now(); slow = count = 0; requestAnimationFrame(frame); } };
    await get(intro[0] || shots[0]); 
    size(); draw(0); if (gl.getError()) throw new Error('WebGL error'); box.append(canvas); box.classList.add('walking');
    new ResizeObserver(size).observe(box); new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; check(); }, { threshold: .15 }).observe(box); document.addEventListener('visibilitychange', check); addEventListener('hashchange', () => setTimeout(check));
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
    canvas.addEventListener('webglcontextlost', () => { running = seen = false; canvas.remove(); box.classList.remove('walking'); on({ mode: 'lost', step: -1, playing: false }); });
    (async () => { for (const s of [...intro.slice(1), ...shots]) await get(s); })().catch(e => console.info('A photo did not load:', e.message));
    tell();
    return {
      go: i => go(i, true), skip() { go(0); }, replay() { T1 = 0; mode = intro.length ? 'intro' : 'tour'; playing = true; n = 0; since = 0; if (!intro.length) go(0); tell(); },
      toggle() { if (mode === 'end') return this.replay(); playing = !playing; tell(); }, seek(s) { mode = 'intro'; T1 = s; draw(0); },
      get state() { return { mode, step: n, playing, time: T1, total, stops: stops.length, fine }; }
    };
  }
  // Pause button and one button per step, with a bar that fills while the step is shown
  const controls = (el, names, hold, start = 'Pause') => {
    el.innerHTML = `<button type="button" class="w-play">${start}</button><div class="w-steps">${names.map((n, i) => `<button type="button" data-i="${i}" style="--hue:${n[1]}"><span>${n[0]}</span><i></i></button>`).join('')}</div>`; el.style.setProperty('--hold', hold + 's');
    const play = el.querySelector('.w-play'), steps = [...el.querySelectorAll('[data-i]')];
    return { bind(w, first = i => i) { play.onclick = () => w.toggle(); steps.forEach((b, i) => { b.onclick = () => w.go(first(i)); }); },
      show(s, i = s.step) { play.textContent = s.mode === 'end' ? 'Watch again' : s.playing ? 'Pause' : 'Play'; el.classList.toggle('still', !s.playing); steps.forEach((b, n) => { b.setAttribute('aria-pressed', n === i); b.classList.toggle('was', s.mode === 'end' || (i >= 0 && n < i)); }); } };
  };
  return { start, controls };
})();
