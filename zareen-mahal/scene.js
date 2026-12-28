// The 3D table: brass-edged card, phone, cup and marble top. Loaded by depth.js only when it is about to be seen.
import * as T from './vendor/three.js';
import { RoomEnvironment } from './vendor/room-light.js';

const GARNET = '#4a0a24', GOLD = '#ffb340', ROSE = '#f3dcd6', INK = '#2a0a15';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);
const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

function archShape(w, h) {
  const s = new T.Shape(), x = v => (v - .5) * w, y = v => (1 - v) * h;
  s.moveTo(x(0), y(1)); s.lineTo(x(0), y(.34));
  for (const [a, b, c, d] of [[0, .22, .1, .215], [.105, .115, .25, .11], [.29, .035, .5, 0], [.71, .035, .75, .11], [.895, .115, .9, .215], [1, .22, 1, .34]]) s.quadraticCurveTo(x(a), y(b), x(c), y(d));
  s.lineTo(x(1), y(1)); s.closePath();
  return s;
}
function roundRect(w, h, r) {
  const s = new T.Shape(), a = w / 2, b = h / 2;
  s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b);
  s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
  return s;
}
// A flat shape whose texture covers it exactly
function face(shape, w, h, y0) {
  const g = new T.ShapeGeometry(shape, 24), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, (p.getY(i) - y0) / h);
  return g;
}
function canvasTexture(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return { ctx: c.getContext('2d'), t };
}

export async function start(host, first) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [marble, photo, lattice] = await Promise.all([image('img/bg-rose.jpg'), image('img/dastaan.jpg'), image('img/jaali.svg'), document.fonts.load('40px Marcellus'), document.fonts.load('600 40px Mulish')]);

  const gl = new T.WebGLRenderer({ antialias: true, alpha: true });
  gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1;
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 60), world = new T.Group();
  const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
  scene.add(world);
  const sun = new T.DirectionalLight('#ffe2b0', 2.1); sun.position.set(-4, 7, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6; sun.shadow.bias = -.0006; Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
  scene.add(sun);

  const brass = new T.MeshStandardMaterial({ color: '#e0a040', metalness: 1, roughness: .24 });
  const add = (geo, mat, parent = world, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

  // Table top
  const stone = new T.Texture(marble); stone.colorSpace = T.SRGBColorSpace; stone.wrapS = stone.wrapT = T.MirroredRepeatWrapping; stone.needsUpdate = true;
  add(new T.CylinderGeometry(2.12, 2.12, .14, 96), [brass, new T.MeshPhysicalMaterial({ map: stone, color: '#e8d2cc', envMapIntensity: .45, roughness: .25, clearcoat: .7, clearcoatRoughness: .12 }), brass], world, 0, -.07, 0);
  add(new T.TorusGeometry(2.12, .055, 16, 128), brass, world, 0, -.05, 0).rotation.x = Math.PI / 2;

  // Card
  const card = new T.Group(), W = 1.9, H = 2.55; card.position.set(-.62, .14, -.15); card.rotation.set(-.09, .2, 0); world.add(card);
  add(new T.ExtrudeGeometry(archShape(W + .13, H + .09), { depth: .07, bevelEnabled: true, bevelSize: .015, bevelThickness: .02, bevelSegments: 4, curveSegments: 24 }), brass, card, 0, -.02, -.1);
  const art = canvasTexture(950, 1275);
  const shape = archShape(W, H);
  add(face(shape, W, H, 0), new T.MeshPhysicalMaterial({ map: art.t, envMapIntensity: .5, roughness: .5, clearcoat: .35, clearcoatRoughness: .3 }), card, 0, 0, .012);
  const back = add(face(shape, W, H, 0), new T.MeshStandardMaterial({ color: GARNET, roughness: .5 }), card, 0, 0, -.13); back.rotation.y = Math.PI;
  const code = canvasTexture(640, 640); code.t.generateMipmaps = true;
  const codeAt = add(new T.PlaneGeometry(1.06, 1.06), new T.MeshBasicMaterial({ map: code.t, toneMapped: false }), card, 0, 1.13, .02); codeAt.castShadow = codeAt.receiveShadow = false;
  add(new T.BoxGeometry(W + .3, .14, .5), brass, world, -.62, .07, -.17).rotation.y = .2;

  // Phone
  const phone = new T.Group(), PW = .98, PH = 2.02; world.add(phone);
  add(new T.ExtrudeGeometry(roundRect(PW, PH, .15), { depth: .07, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 5, curveSegments: 16 }), new T.MeshPhysicalMaterial({ color: '#1d070e', metalness: .85, roughness: .25, clearcoat: 1 }), phone, 0, 0, -.08);
  const ui = canvasTexture(490, 1010);
  add(face(roundRect(PW - .06, PH - .06, .13), PW - .06, PH - .06, -(PH - .06) / 2), new T.MeshBasicMaterial({ map: ui.t, toneMapped: false }), phone, 0, 0, .016).castShadow = false;

  // Coffee
  const cup = new T.Group(); cup.position.set(-.95, 0, 1.12); cup.scale.setScalar(.72); world.add(cup);
  const china = new T.MeshPhysicalMaterial({ color: '#fffaf6', roughness: .16, clearcoat: 1, side: T.DoubleSide }), v = (x, y) => new T.Vector2(x, y);
  add(new T.LatheGeometry([v(0, .02), v(.34, .02), v(.6, .09), v(.62, .11), v(.34, .05), v(0, .05)], 64), china, cup);
  add(new T.LatheGeometry([v(0, .06), v(.17, .06), v(.27, .16), v(.35, .36), v(.38, .52), v(.355, .52), v(.32, .36), v(.24, .18), v(0, .14)], 64), china, cup);
  add(new T.CircleGeometry(.345, 48), new T.MeshPhysicalMaterial({ color: '#4a2412', roughness: .15, clearcoat: 1 }), cup, 0, .45, 0).rotation.x = -Math.PI / 2;
  add(new T.TorusGeometry(.13, .032, 12, 32), china, cup, .42, .31, 0); cup.rotation.y = -.5;

  // NFC waves
  const waves = [0, 1, 2].map(() => { const m = add(new T.RingGeometry(.3, .335, 64), new T.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, toneMapped: false })); m.castShadow = m.receiveShadow = false; return m; });

  let table = '', shown = -1;
  function drawScreen(p) {
    if (p === shown) return; shown = p;
    const c = ui.ctx, w = 490, h = 1010, s = h / photo.height, round = (x, y, W, H, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, W, H, r); c.fill(); };
    c.drawImage(photo, (w - photo.width * s) / 2, 0, photo.width * s, h); c.fillStyle = '#3a0b1c99'; c.fillRect(0, 0, w, h);
    round(w / 2 - 60, 22, 120, 30, 15, '#000');
    const y = 590 + (1 - p) * 460, text = (t, dy, font, col = INK) => { c.fillStyle = col; c.font = font; c.fillText(t, w / 2, y + dy); };
    c.textAlign = 'center'; round(22, y, w - 44, 390, 46, '#fffaf8');
    text('Zareen Mahal', 84, '52px Marcellus'); text('Welcome to table ' + table, 146, '30px Mulish');
    round(56, y + 186, w - 112, 86, 43, GOLD); text('Order from here', 240, '600 31px Mulish'); text('Instagram, Facebook, website', 332, '24px Mulish', '#6a2c3e');
    ui.t.needsUpdate = true;
  }
  function set(n, svg) {
    table = n;
    const c = art.ctx, w = 950, h = 1275, g = c.createRadialGradient(w / 2, 500, 60, w / 2, 600, 900);
    g.addColorStop(0, '#8f1a48'); g.addColorStop(1, GARNET); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalAlpha = .28; for (let x = 0; x < w; x += 118) for (let y = 0; y < h; y += 118) c.drawImage(lattice, x, y, 118, 118); c.globalAlpha = 1;
    c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '88px Marcellus'; c.fillText('Zareen Mahal', w / 2, 388);
    c.fillStyle = GOLD; c.font = '112px Marcellus'; c.fillText('Table ' + n, w / 2, 1095);
    c.fillStyle = ROSE; c.font = '600 58px Mulish'; c.fillText('Tap or scan to order', w / 2, 1192);
    art.t.needsUpdate = true; shown = -1; drawScreen(1);
    return image('data:image/svg+xml,' + encodeURIComponent(svg)).then(i => {
      if (table !== n) return;
      code.ctx.fillStyle = '#fff'; code.ctx.fillRect(0, 0, 640, 640); code.ctx.imageSmoothingEnabled = false; code.ctx.drawImage(i, 44, 44, 552, 552);
      code.t.needsUpdate = true; if (!running) frame(0);
    });
  }

  // Resting and tapping poses for the phone
  const rest = { p: new T.Vector3(1.12, 1.3, .7), r: new T.Euler(-.12, -.42, -.13) }, near = { p: new T.Vector3(.12, 1.42, .72), r: new T.Euler(-.08, .12, .1) };
  const qa = new T.Quaternion().setFromEuler(rest.r), qb = new T.Quaternion().setFromEuler(near.r);
  let turn = 0, tilt = 0, goalTurn = 0, goalTilt = 0, held = false, tapAt = -1, clock = 0, last = 0, running = false, raf = 0, frames = 0, since = 0, eased = false;
  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, .05); last = now; clock += dt;
    if (!held) { goalTurn *= Math.exp(-dt * .5); goalTilt *= Math.exp(-dt * .8); } // drifts back so the code can be scanned
    const k = calm ? 1 : 1 - Math.exp(-dt * 9); turn += (goalTurn - turn) * k; tilt += (goalTilt - tilt) * k;
    world.rotation.set(tilt, turn + (calm ? 0 : Math.sin(clock * .6) * .07), 0);
    const t = tapAt < 0 ? 9 : (performance.now() - tapAt) / 1000, m = ease(clamp(t / .7, 0, 1)) * (1 - ease(clamp((t - 2.1) / .8, 0, 1)));
    phone.position.lerpVectors(rest.p, near.p, m); if (!calm) phone.position.y += Math.sin(clock * 1.3) * .035 * (1 - m);
    phone.quaternion.slerpQuaternions(qa, qb, m);
    drawScreen(t < .75 ? 0 : Math.round(ease(clamp((t - .75) / .45, 0, 1)) * 60) / 60);
    waves.forEach((w, i) => { const q = (t - .55 - i * .2) / .9, on = q > 0 && q < 1; w.visible = on; if (on) { w.position.set(-.1, 1.35, .5 + q * .5); w.scale.setScalar(.8 + q * 2.6); w.material.opacity = (1 - q) * .95; } });
    gl.render(scene, cam);
    if (running && !eased && ++frames === 60) { if (performance.now() - since > 2400) { eased = true; gl.setPixelRatio(1); size(); } frames = 0; since = performance.now(); } // slower than 25 a second: draw fewer pixels
    if (running) raf = requestAnimationFrame(frame);
  }
  const wake = on => { if (on === running) return; running = on; cancelAnimationFrame(raf); if (on) { last = since = performance.now(); frames = 0; raf = requestAnimationFrame(frame); } };

  function size() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    gl.setSize(w, h, false); cam.aspect = w / h;
    const d = Math.max(6.1, 2.42 / (Math.tan(Math.PI * 16 / 180) * cam.aspect)); // whole table in view on narrow phones
    cam.position.set(0, 1.2 + d * .24, d); cam.lookAt(0, 1.02, 0); cam.updateProjectionMatrix();
    if (!running) frame(last);
  }

  const el = gl.domElement; el.tabIndex = 0; el.setAttribute('role', 'img'); el.setAttribute('aria-label', '3D table card and phone. Use the left and right arrow keys to turn it.');
  let from = null;
  el.addEventListener('pointerdown', e => { held = true; from = [e.clientX, e.clientY, goalTurn, goalTilt]; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!held) return; goalTurn = clamp(from[2] + (e.clientX - from[0]) * .009, -3.2, 3.2); if (e.pointerType === 'mouse') goalTilt = clamp(from[3] + (e.clientY - from[1]) * .004, -.15, .5); });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { held = false; });
  el.addEventListener('keydown', e => { const k = { ArrowLeft: -.4, ArrowRight: .4 }[e.key]; if (k) { e.preventDefault(); goalTurn = clamp(goalTurn + k, -3.2, 3.2); } });
  el.addEventListener('webglcontextlost', () => { wake(false); host.classList.remove('is3d'); el.remove(); }); // back to the flat version

  await set(first.table, first.svg);
  host.append(el); size(); frame(0); // throws here if the device cannot draw it
  if (gl.getContext().getError()) throw new Error('WebGL error');
  host.classList.add('is3d');
  new ResizeObserver(size).observe(host);
  let seen = false; const check = () => wake(seen && !document.hidden);
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; check(); }).observe(host);
  document.addEventListener('visibilitychange', check);
  return { set, tap() { tapAt = performance.now(); } };
}
