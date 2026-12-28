// A small 3D model of the café. It tours its own rooms, one lit at a time; dragging turns it, and the list picks a room.
import * as T from './assets/vendor/three.js';
import { RoomEnvironment } from './assets/vendor/room-light.js';

export async function start(stage) {
  const load = (n, x, y) => new Promise((ok, no) => new T.TextureLoader().load(`assets/img/${n}.jpg`, t => { t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); t.anisotropy = 8; ok(t); }, undefined, () => no(new Error('Could not load ' + n))));
  const [wood, tile, plaster] = await Promise.all([load('tex-wood', 3, 1.4), load('tex-tile', 2.2, .5), load('tex-plaster', 1, .4)]);
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true }); gl.setPixelRatio(Math.min(devicePixelRatio, 1.75)); gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 1, 80), home = new T.Group(); scene.add(home);
  const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
  const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .7, envMapIntensity: .4, ...o });
  const oak = std('#a5683a'), dark = std('#3a1f12'), brass = std('#f0b252', { metalness: 1, roughness: .28, envMapIntensity: 1 }), cream = std('#fbe9cd'), green = std('#1d6b56'), ember = std('#ff7236'), rose = std('#a8324a'), steel = std('#cfd6d3', { metalness: .9, roughness: .3, envMapIntensity: 1 }), glass = std('#bfe8dc', { transparent: true, opacity: .16, roughness: .1, depthWrite: false }), glow = new T.MeshBasicMaterial({ color: '#ffd998' }), fire = new T.MeshBasicMaterial({ color: '#ff9a3c' }), stone = std('#5c6660'), skin = ['#c98a5e', '#8d5a3a', '#e0ac84'].map(c => std(c));
  const add = (geo, mat, x, y, z, p = home) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = !mat.transparent && !mat.isMeshBasicMaterial; p.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, p) => add(new T.BoxGeometry(w, h, d), mat, x, y + h / 2, z, p), tube = (r, R, h, mat, x, y, z, p, n = 20) => add(new T.CylinderGeometry(r, R, h, n), mat, x, y + h / 2, z, p), ball = (r, mat, x, y, z, p) => add(new T.SphereGeometry(r, 18, 12), mat, x, y, z, p);

  // Shell: walnut floor, tiled back wall, plaster side wall with windows, glass towards the terrace
  box(12.4, .3, 8.4, dark, 0, -.3, 0); box(12, .02, 8, std('#ffffff', { map: wood, roughness: .45 }), 0, 0, 0);
  box(12.4, 2.7, .2, std('#ffffff', { map: tile, roughness: .22, envMapIntensity: .8 }), 0, 0, -4.1); box(12.4, .12, .3, brass, 0, 2.7, -4.1);
  const side = std('#ffffff', { map: plaster });
  box(.2, .8, 8, side, -6.1, 0, 0); box(.2, .4, 8, side, -6.1, 2.3, 0); for (const z of [-3.7, -1.35, 1.25, 3.7]) box(.2, 1.5, .6, side, -6.1, .8, z); box(.3, .1, 8, brass, -6.1, 2.7, 0);
  for (const z of [-2.5, -.05, 2.5]) { box(.05, 1.5, 1.85, glass, -6.1, .8, z); box(.08, 1.5, .06, dark, -6.1, .8, z); box(.08, .06, 1.85, dark, -6.1, 1.5, z); }
  box(.06, 2.5, 8, glass, 6.1, 0, 0); for (const z of [-4, -2, 0, .9, 2.4, 4]) box(.12, 2.5, .1, dark, 6.1, 0, z); box(.14, .12, 8, dark, 6.1, 2.5, 0); const door = new T.Group(); door.position.set(6.1, 0, .95); door.rotation.y = .9; home.add(door); box(.1, 2.4, 1.4, green, 0, 0, .7, door); ball(.07, brass, .1, 1.1, 1.25, door);

  // Furniture
  const person = (x, z, top, p, i = 0, s = 1) => { const g = new T.Group(); g.position.set(x, .42 * s, z); g.scale.setScalar(s); p.add(g); add(new T.CapsuleGeometry(.17, .34, 4, 14), top, 0, .32, 0, g); ball(.155, skin[i % 3], 0, .82, 0, g); const hair = add(new T.SphereGeometry(.17, 16, 10, 0, 7, 0, 1.5), dark, 0, .84, -.01, g); hair.rotation.x = -.25; return g; };
  const chair = (x, z, turn, mat, p) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = turn; p.add(g); box(.44, .1, .44, mat, 0, .4, 0, g); box(.44, .46, .08, mat, 0, .5, -.2, g); for (const a of [-1, 1]) for (const b of [-1, 1]) tube(.022, .022, .4, dark, a * .17, 0, b * .17, g, 6); };
  const table = (x, z, r, p, top = oak) => { const g = new T.Group(); g.position.set(x, 0, z); p.add(g); tube(r, r, .07, top, 0, .74, 0, g, 32); tube(.05, .05, .74, dark, 0, 0, 0, g); tube(r * .45, r * .5, .04, dark, 0, 0, 0, g); return g; };
  const cup = (x, y, z, p) => { tube(.075, .055, .1, cream, x, y, z, p, 14); tube(.13, .11, .015, cream, x, y - .01, z, p, 16); tube(.062, .062, .01, dark, x, y + .09, z, p, 14); };
  const candle = (x, y, z, p) => { tube(.045, .045, .16, cream, x, y, z, p, 10); const f = ball(.04, fire, x, y + .22, z, p); f.scale.y = 1.8; flames.push(f); };
  const lamp = (x, y, z, r = .2) => { tube(.008, .008, 2.9 - y, dark, x, y, z, home, 5); add(new T.ConeGeometry(r, r * .8, 20, 1, true), std('#1d6b56', { side: T.DoubleSide }), x, y, z).castShadow = false; ball(r * .42, glow, x, y - r * .3, z); };
  const plant = (x, z, s = 1, p = home) => { const g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); p.add(g); tube(.2, .15, .34, ember, 0, 0, 0, g); for (let i = 0; i < 11; i++) { const l = add(new T.SphereGeometry(.13, 8, 6), i % 2 ? green : std('#3a9a5c'), Math.cos(i * 2.4) * .2, .62 + (i % 4) * .15, Math.sin(i * 2.4) * .2, g); l.scale.set(.6, 1.8, .5); l.rotation.set(Math.sin(i * 2.4) * .8, i, -Math.cos(i * 2.4) * .8); } };
  const flames = [], sofa = (w, x, z, turn, mat) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = turn; home.add(g); box(w, .4, .75, mat, 0, .08, 0, g); box(w, .5, .2, mat, 0, .4, -.36, g); for (const s of [-1, 1]) box(.18, .58, .75, mat, s * w / 2, .08, 0, g); return g; };

  // 0 Window tables
  for (const [i, z] of [-.9, 1.1, 3.05].entries()) { const g = table(-4.7, z, .46, home); chair(-4.7, z - .75, 0, rose, home); chair(-4.7, z + .75, Math.PI, rose, home); cup(-.14, .82, -.16, g); cup(.14, .82, .16, g); candle(0, .81, 0, g); if (i !== 1) { person(-4.7, z - .72, i ? ember : green, home, i); person(-4.7, z + .72, i ? cream : rose, home, i + 1); } }
  // 1 Quiet corner
  box(.12, 1.7, 2.1, oak, -2.9, 0, 2.7); for (let i = 0; i < 4; i++) for (let k = 0; k < 9; k++) box(.13, .22 + (k * 7 % 3) * .04, .1, [ember, green, cream, rose, brass][(i + k) % 5], -2.8, .12 + i * .41, 1.85 + k * .19).castShadow = false;
  sofa(1.5, -1.6, 3.35, Math.PI, green); table(-1.6, 2.35, .4, home); person(-1.35, 3.2, cream, home, 1).rotation.y = Math.PI; box(.4, .02, .28, steel, -1.55, .82, 2.4); const lid = box(.4, .28, .02, steel, -1.55, .82, 2.27); lid.rotation.x = -.25; cup(-1.8, .82, 2.5, home); tube(.03, .1, 1.5, brass, -.6, 0, 3.4); ball(.17, glow, -.6, 1.62, 3.4);
  // 2 Family side
  { const g = table(1.3, 1.9, .85, home); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .3; chair(1.3 + Math.sin(a) * 1.25, 1.9 + Math.cos(a) * 1.25, a + Math.PI, i % 2 ? ember : green, home); if (i !== 2) person(1.3 + Math.sin(a) * 1.2, 1.9 + Math.cos(a) * 1.2, [rose, cream, green, ember, brass, rose][i], home, i, i === 4 || i === 0 ? .74 : 1); } tube(.32, .32, .04, std('#e9a13b'), 0, .82, 0, g, 28); for (let i = 0; i < 5; i++) ball(.035, rose, Math.cos(i * 1.26) * .19, .87, Math.sin(i * 1.26) * .19, g); cup(.5, .82, .2, g); cup(-.45, .82, -.3, g); plant(3.9, 3.4, 1.15); }
  // 3 Two kitchens, one counter each
  for (const [x, c] of [[-4.2, green], [-1.3, ember]]) { box(2.5, .95, .7, c, x, 0, -2.55); box(2.6, .07, .85, oak, x, .95, -2.55); box(2.5, .06, .25, oak, x, 1.7, -3.85); for (let i = 0; i < 7; i++) tube(.06, .05, .13, [cream, brass, rose][i % 3], x - 1 + i * .33, 1.76, -3.85, home, 12).castShadow = false; box(2.3, .9, .5, steel, x, 0, -3.7); person(x + .3, -3.1, cream, home, x < -2 ? 0 : 1).position.y = .62; const hat = tube(.16, .12, .2, cream, x + .3, 1.55, -3.1); hat.castShadow = false; lamp(x - .7, 2, -2.5); lamp(x + .7, 2, -2.5); }
  box(.8, .5, .45, steel, -4.8, 1.02, -2.6); tube(.05, .05, .16, dark, -4.95, 1.1, -2.3); box(.12, 2.6, 1.7, cream, -2.75, 0, -3.2); for (let i = 0; i < 3; i++) add(new T.TorusGeometry(.09, .045, 8, 16), brass, -1.8 + i * .28, 1.09, -2.45).rotation.x = -1.57;
  // 4 The Oak Room
  box(.06, 2.3, 3.4, glass, 1.2, 0, -2.3); for (const z of [-4, -2.3, -.6]) box(.1, 2.3, .1, dark, 1.2, 0, z); for (const x of [2.6, 4.1, 6]) box(.1, 2.3, .1, dark, x, 0, -.6); box(1.9, 2.3, .06, glass, 5.05, 0, -.6); box(1.4, 2.3, .06, glass, 1.9, 0, -.6); box(4.9, .1, .12, dark, 3.6, 2.3, -.6); box(.12, .1, 3.4, dark, 1.2, 2.3, -2.3);
  box(3.2, .08, .95, oak, 3.6, .74, -2.35); for (const x of [2.3, 4.9]) box(.12, .74, .7, dark, x, 0, -2.35); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const x = 2.4 + i * .8; chair(x, -2.35 + s * .78, s < 0 ? 0 : Math.PI, dark, home); if ((i + s) % 3) person(x, -2.35 + s * .75, [green, cream, rose, ember][(i + s + 4) % 4], home, i); }
  box(1.7, .95, .06, dark, 3.6, 1.3, -3.94); add(new T.PlaneGeometry(1.58, .84), new T.MeshBasicMaterial({ color: '#ffe6bd' }), 3.6, 1.775, -3.9); const cakeAt = [3.6, .82, -2.35]; tube(.2, .2, .16, rose, ...cakeAt); candle(3.6, .98, -2.35, home); for (const [i, c] of [ember, rose, brass, green, cream].entries()) { const a = 1.7 + i * .2; const b = ball(.2, c, a, 2 + (i % 3) * .24, -3.5 + (i % 2) * .3); b.scale.y = 1.2; tube(.005, .005, 1.4, cream, a, .6, -3.5 + (i % 2) * .3, home, 4); }
  // 5 Smoking terrace, outside the glass
  box(4.2, .22, 8.4, std('#8a5a38', { map: wood }), 8.35, -.3, 0); box(.2, 1, 8.4, green, 10.45, -.1, 0); box(4.2, 1, .2, green, 8.35, -.1, -4.1); for (let i = 0; i < 9; i++) ball(.34, i % 2 ? green : std('#2f8a55'), 10.4, 1, -3.8 + i * .95).scale.y = .8;
  box(1.9, .4, .75, stone, 8.4, -.08, .2); for (let i = 0; i < 7; i++) { const f = add(new T.ConeGeometry(.1, .36, 8), fire, 7.8 + i * .2, .5, .2 + (i % 2 - .5) * .15); flames.push(f); }
  sofa(2.2, 8.4, -1.25, 0, cream); sofa(2.2, 8.4, 1.7, Math.PI, cream); person(8, -1.15, rose, home, 1); person(8.8, -1.15, green, home, 2); person(8.3, 1.6, ember, home, 0).rotation.y = Math.PI; plant(6.9, -3.4, 1.3); plant(9.9, 3.5, 1.4); plant(6.8, 3.6, 1);
  for (const x of [6.7, 10.2]) for (const z of [-3.7, 3.8]) tube(.04, .04, 2.8, dark, x, -.1, z); for (const z of [-3.7, 3.8]) for (let i = 1; i < 9; i++) ball(.055, glow, 6.7 + i * .39, 2.7 - Math.sin(i / 9 * Math.PI) * .45, z); for (let i = 1; i < 14; i++) ball(.055, glow, 10.2, 2.7 - Math.sin(i / 14 * Math.PI) * .5, -3.7 + i * .53);
  lamp(-4.7, 2, 1.1, .24); lamp(1.3, 2, 1.9, .34); lamp(3.6, 2.15, -2.35, .26); plant(-5.4, -3.2, .9); plant(5.3, .5, 1.1);
  home.position.set(-2.1, 0, 0);

  // Room outline that glows on the floor, a marker above it, and light that follows
  const ZONES = [[-4.8, 1.1, 2.3, 5.3], [-1.7, 2.6, 2.2, 2.5], [1.3, 1.9, 3.1, 3.2], [-2.75, -3, 6, 2.1], [3.6, -2.3, 4.6, 3.2], [8.35, 0, 4, 8]];
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.shadowColor = '#ff8a3c'; x.shadowBlur = 26; x.lineWidth = 9; x.strokeStyle = '#ffe0a3'; x.fillStyle = '#ffb45433'; x.beginPath(); x.roundRect(24, 24, 208, 208, 26); x.fill(); for (let i = 0; i < 3; i++) x.stroke();
  const ring = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); ring.rotation.x = -Math.PI / 2; ring.position.y = .05; home.add(ring);
  const pin = new T.Group(); home.add(pin); const drop = add(new T.ConeGeometry(.2, .5, 24), ember, 0, .1, 0, pin); drop.rotation.x = Math.PI; ball(.24, ember, 0, .42, 0, pin); ball(.1, cream, 0, .46, .19, pin); pin.traverse(o => { o.castShadow = false; });
  const sun = new T.DirectionalLight('#ffd9a8', 1.7); sun.position.set(-9, 13, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 11, bottom: -11, near: 2, far: 40 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; scene.add(sun, new T.HemisphereLight('#ffe9c9', '#1d4a3e', .75));
  const spot = new T.PointLight('#ffb060', 30, 9, 1.6), hearth = new T.PointLight('#ff7a2a', 14, 7, 1.7); home.add(spot, hearth); hearth.position.set(8.4, 1.1, .2);

  const buttons = [...document.querySelectorAll('[data-z]')], play = document.querySelector('#hPlay'), HOLD = 4.6;
  let zone = 0, since = 0, playing = true, yaw = -.5, pitch = .62, spin = 0, held = null, at = new T.Vector3(...[-4.8, 0, 1.1]), last = 0, clock = 0; const size4 = new T.Vector2(2, 5), look = new T.Vector3();
  const mark = () => buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === zone));
  const setPlay = on => { playing = on; play.textContent = on ? 'Pause' : 'Play tour'; };
  const go = (i, pick) => { zone = i; since = 0; mark(); if (pick) setPlay(false); };
  play.onclick = () => { setPlay(!playing); if (playing) go((zone + 1) % 6); };
  function size() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!on) draw(last); }
  function draw(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; clock += dt;
    if (playing && !held) { since += dt; if (since > HOLD) go((zone + 1) % 6); }
    const [zx, zz, zw, zd] = ZONES[zone], k = 1 - Math.exp(-dt * 3.4);
    at.x += (zx - at.x) * k; at.z += (zz - at.z) * k; size4.x += (zw - size4.x) * k; size4.y += (zd - size4.y) * k;
    ring.position.set(at.x, .06, at.z); ring.scale.set(size4.x * 1.2, size4.y * 1.2, 1); ring.material.opacity = .75 + Math.sin(clock * 3) * .25; pin.position.set(at.x, 3 + Math.sin(clock * 2.6) * .16, at.z); pin.rotation.y = clock; spot.position.set(at.x, 2.6, at.z);
    if (!held) { yaw += spin * dt; spin *= Math.exp(-dt * 2.5); yaw += ((zone === 5 ? -.05 : zone === 0 ? .3 : .12) + Math.sin(clock * .22) * .12 - yaw) * dt * (playing ? .5 : 0); }
    const near = cam.aspect < 1.15, dist = near ? 24 / Math.min(1, cam.aspect) : Math.max(23, 35 / cam.aspect), f = near ? .78 : .1, lx = home.position.x + 2 + (at.x - 2) * f, lz = at.z * (near ? .5 : .1); look.set(lx, .3, lz); cam.position.set(lx + Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, lz + Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(look);
    flames.forEach((f, i) => { const s = 1 + Math.sin(clock * 9 + i * 1.7) * .16 + Math.sin(clock * 15 + i) * .08; f.scale.y = (f.geometry.type === 'ConeGeometry' ? 1 : 1.8) * s; }); hearth.intensity = 14 + Math.sin(clock * 11) * 2;
    gl.render(scene, cam);
  }
  const el = gl.domElement; el.setAttribute('role', 'img'); el.setAttribute('aria-label', '3D model of the café: window tables, quiet corner, family side, two kitchens, the Oak Room, and a smoking terrace outside a glass wall'); stage.append(el);
  el.addEventListener('pointerdown', e => { held = [e.clientX, yaw, performance.now()]; spin = 0; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!held) return; const y = held[1] - (e.clientX - held[0]) * .006, t = performance.now(); spin = (y - yaw) / Math.max(.008, (t - held[2]) / 1000) * .3; held[2] = t; yaw = y; if (e.pointerType === 'mouse') pitch = Math.min(1.15, Math.max(.3, pitch + e.movementY * .003)); });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { held = null; spin = Math.max(-3, Math.min(3, spin)); if (playing) setPlay(false); });

  // Runs only while on screen, and lowers its resolution on slow devices
  let on = false, seen = false, frames = 0, t0 = 0, eased = false;
  const tick = now => { if (!on) return; draw(now); if (!eased && ++frames === 60) { if (performance.now() - t0 > 2400) { eased = true; gl.setPixelRatio(1); sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; size(); } frames = 0; t0 = performance.now(); } requestAnimationFrame(tick); };
  const check = () => { const g = seen && !document.hidden && !calm; if (g === on) return; on = g; if (on) { last = t0 = performance.now(); frames = 0; requestAnimationFrame(tick); } };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; if (calm) { setPlay(false); play.hidden = true; }
  stage.classList.add('is3d'); mark(); size(); new ResizeObserver(size).observe(stage); new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; check(); }).observe(stage); document.addEventListener('visibilitychange', check);
  el.addEventListener('webglcontextlost', () => { on = seen = false; el.remove(); stage.classList.remove('is3d'); });
  return { go(i, pick) { go(i, pick); if (calm) { at.set(ZONES[i][0], 0, ZONES[i][1]); size4.set(ZONES[i][2], ZONES[i][3]); draw(last); } }, get zone() { return zone; }, get playing() { return playing; } };
}
