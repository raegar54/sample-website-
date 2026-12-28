// Photos with real depth. Each .pic holds a photo; img/depth has a matching map (white is near, black is far).
// One WebGL canvas draws every visible photo, so a page full of them stays light. If it cannot run, the plain photos stay.
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const board = document.createElement('canvas'), gl = !calm && !navigator.connection?.saveData && board.getContext('webgl2', { alpha: false, antialias: false });
  const VERT = `#version 300 es
out vec2 p; void main(){ p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.); }`;
  const FRAG = `#version 300 es
precision highp float; in vec2 p; out vec4 c;
uniform sampler2D photo, depth; uniform vec4 crop; uniform vec3 eye;
void main(){
  vec2 uv = crop.xy + p * crop.zw, dir = (eye.xy + (p - .5) * eye.z) * crop.zw, q = uv; float was = 0., h = 1.;
  for (int i = 0; i <= 28; i++) { // walk from near to far until the photo's surface is met
    h = 1. - float(i) / 28.; q = uv - dir * (h - .45);
    float gap = texture(depth, q).r - h;
    if (gap >= 0.) { q -= dir / 28. * (gap / max(gap - was, .0001)); break; }
    was = gap;
  }
  c = texture(photo, q);
}`;
  const all = new Map(); let where = null, mx = 0, my = 0, running = false, ease = 0, n = 0, sum = 0, before = 0; // ease: 0 full quality, 1 fewer pixels, 2 also stops the idle sway

  const texture = src => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const loaded = img => img.complete && img.naturalWidth ? Promise.resolve() : new Promise((ok, no) => { img.addEventListener('load', ok, { once: true }); img.addEventListener('error', no, { once: true }); });

  async function prepare(o) {
    if (o.state) return; o.state = 'loading';
    try {
      const map = new Image(); map.src = o.img.getAttribute('src').replace('img/', 'img/depth/');
      await Promise.all([loaded(o.img), loaded(map)]);
      if (!all.has(o.pic) || !o.seen) { o.state = ''; return; }
      // No need for more pixels than the photo is shown at
      const w = o.img.naturalWidth, h = o.img.naturalHeight, k = Math.min(1, Math.max(o.pic.offsetWidth / w, o.pic.offsetHeight / h) * Math.min(devicePixelRatio, 2) * 1.2);
      let src = o.img;
      if (k < .8) { src = document.createElement('canvas'); src.width = w * k; src.height = h * k; const x = src.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(o.img, 0, 0, src.width, src.height); }
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      o.photo = texture(src); o.depth = texture(map); o.state = 'ready'; o.last = null;
    } catch (e) { o.state = 'failed'; if (e.name === 'SecurityError') stop(); }
  }
  function release(o) { if (o.photo) { gl.deleteTexture(o.photo); gl.deleteTexture(o.depth); o.photo = o.depth = null; } if (o.state === 'ready') o.state = ''; }

  function draw(o, W, H, x, y, z) {
    const s = Math.min(W > 700 ? 1.5 : 2, devicePixelRatio) * (ease ? .7 : 1), w = Math.round(W * s), h = Math.round(H * s);
    if (o.canvas.width !== w || o.canvas.height !== h) { o.canvas.width = w; o.canvas.height = h; }
    if (board.width < w) board.width = w; if (board.height < h) board.height = h;
    // Same crop as object-fit: cover, slightly tighter so the edges never show
    const iw = o.img.naturalWidth, ih = o.img.naturalHeight, k = Math.max(W / iw, H / ih) * (o.look ? 1.12 : 1.08), cw = W / k / iw, ch = H / k / ih;
    gl.viewport(0, board.height - h, w, h);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.photo); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, o.depth);
    gl.uniform4f(where.crop, (1 - cw) * o.px, (1 - ch) * o.py, cw, ch); gl.uniform3f(where.eye, x, y, z);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    o.ctx.drawImage(board, 0, 0, w, h, 0, 0, w, h);
    if (!o.shown) { o.shown = true; o.pic.append(o.canvas); }
  }

  function frame(now) {
    if (!running) return;
    const gap = now - before; before = now; if (ease < 2 && gap < 400) { sum += gap; if (++n === 50) { if (sum / n > 26) ease++; n = sum = 0; } } // slow device: do less, stay smooth
    const vh = innerHeight, t = now / 1000, list = [...all.values()].filter(o => o.seen && o.state === 'ready');
    const boxes = list.map(o => [o.pic.getBoundingClientRect(), o.pic.offsetWidth, o.pic.offsetHeight]); // read first, then draw
    list.forEach((o, i) => {
      const [b, W, H] = boxes[i]; if (!W || !H || b.bottom < 0 || b.top > vh || b.right < 0 || b.left > innerWidth) return;
      const big = W > 240, s = Math.max(-1, Math.min(1, (b.top + b.height / 2 - vh / 2) / vh)), a = o.power;
      let x = mx * a + (big ? (ease < 2 ? Math.sin(t * .55 + o.id) * a * .55 : 0) : Math.sin(s * 5) * a), y = my * a * .6 + s * a * 1.3, z = big ? -s * a * 1.6 : 0;
      if (o.look) { x += o.look[0]; y += o.look[1]; if (!o.held) { o.look[0] *= .97; o.look[1] *= .97; } }
      const e = o.eye; e[0] += (x - e[0]) * .12; e[1] += (y - e[1]) * .12; e[2] += (z - e[2]) * .12;
      if (o.last && Math.abs(e[0] - o.last[0]) + Math.abs(e[1] - o.last[1]) + Math.abs(e[2] - o.last[2]) < .0003 && o.last[3] === W && o.last[4] === H) return;
      o.last = [...e, W, H]; draw(o, W, H, ...e);
    });
    requestAnimationFrame(frame);
  }
  const wake = () => { const on = Photos.ok && !document.hidden && document.body.dataset.view === 'site' && [...all.values()].some(o => o.seen); if (on && !running) { running = true; requestAnimationFrame(frame); } else if (!on) running = false; };
  function stop() { Photos.ok = false; running = false; all.forEach(o => { o.canvas.remove(); near.unobserve(o.pic); }); all.clear(); }

  const near = new IntersectionObserver(es => {
    for (const e of es) { const o = all.get(e.target); if (!o) continue; o.seen = e.isIntersecting; if (o.seen) prepare(o); else release(o); }
    wake();
  }, { rootMargin: '300px' });

  let ids = 0;
  window.Photos = {
    ok: false,
    // Finds new photos inside a part of the page. power: how far the view moves.
    scan(root = document) {
      if (!Photos.ok) return;
      all.forEach((o, pic) => { if (!pic.isConnected) { near.unobserve(pic); release(o); all.delete(pic); } });
      root.querySelectorAll('.pic').forEach(pic => {
        if (all.has(pic)) return;
        const img = pic.querySelector('img'), canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
        const at = getComputedStyle(img).objectPosition.split(' ').map(v => parseFloat(v) / 100);
        const o = { pic, img, canvas, ctx: canvas.getContext('2d'), id: ids++, eye: [0, 0, 0], px: at[0], py: at[1], power: +pic.dataset.depth || .065, look: null };
        if ('drag' in pic.dataset) {
          let from = null; o.look = [0, 0];
          pic.addEventListener('pointerdown', e => { o.held = true; from = [e.clientX - o.look[0] * 2000, e.clientY - o.look[1] * 2000]; pic.setPointerCapture(e.pointerId); });
          pic.addEventListener('pointermove', e => { if (o.held) o.look = [e.clientX - from[0], e.clientY - from[1]].map(v => Math.max(-.055, Math.min(.055, v / 2000))); });
          for (const n of ['pointerup', 'pointercancel']) pic.addEventListener(n, () => { o.held = false; });
        }
        all.set(pic, o); near.observe(pic);
      });
    }
  };

  if (gl) {
    const pr = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(pr, s); }
    gl.linkProgram(pr);
    if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      gl.useProgram(pr); where = Object.fromEntries(['photo', 'depth', 'crop', 'eye'].map(n => [n, gl.getUniformLocation(pr, n)])); gl.uniform1i(where.photo, 0); gl.uniform1i(where.depth, 1);
      Photos.ok = true; document.documentElement.classList.add('photos3d');
      board.addEventListener('webglcontextlost', stop);
      addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = 1 - e.clientX / innerWidth * 2; my = 1 - e.clientY / innerHeight * 2; } }, { passive: true });
      document.addEventListener('visibilitychange', wake); addEventListener('hashchange', () => setTimeout(wake));
      Photos.scan($('#site'));
    } else console.info('Photo depth not available:', gl.getProgramInfoLog(pr));
  }
}
