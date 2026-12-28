// The palace hall. It walks itself from door to door and lights up what to notice at each one. Loaded by depth.js when it is close.
import * as T from './vendor/three.js';
import { RoomEnvironment } from './vendor/room-light.js';
import { GOLD, clamp, ease, image, archShape, face, runner } from './forms.js';

// What each line of text points at, in its photo: centre and size, as fractions from the bottom left
const NOTICE = [[[.56, .69, .15, .12], [.61, .33, .12, .17], [.37, .43, .11, .12]], [[.46, .88, .2, .1], [.51, .2, .13, .15], [.33, .23, .11, .17]], [[.5, .72, .17, .14], [.52, .28, .16, .18], [.25, .55, .1, .09]]];
// The three things at each door light up in three different colours
const HUES = ['#ffc04a', '#ff7fa8', '#58e0d0'];
const STEP = 15, W = 4.3, H = 5.3;
// Air, lamp light, shade and wall colour, from door to door: hall, Dastaan, Gulmohar, Saanjh
const MOODS = [['#3d0a22', '#ffd09a', '#c9507c', '#8a1a48'], ['#48101a', '#ffb070', '#c8604a', '#96202c'], ['#173022', '#ffe9bd', '#8fc48a', '#1f6244'], ['#171244', '#ffc4b0', '#8a7ce8', '#33299a']].map(m => m.map(c => new T.Color(c)));
let seed = 7; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };

export async function start(section) {
  const host = section.querySelector('.hall'), title = section.querySelector('.head'), cards = [...section.querySelectorAll('.venue')], lines = cards.map(c => [...c.querySelectorAll('dl>div')]);
  const names = ['dastaan', 'gulmohar', 'saanjh'], load = src => image(src).then(i => { const t = new T.Texture(i); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; });
  const [marble, lattice, ...views] = await Promise.all([load('img/bg-rose.jpg'), image('img/jaali.svg'), ...names.map(n => Promise.all([load(`img/${n}.jpg`), load(`img/depth/${n}.jpg`)]))]);

  const gl = new T.WebGLRenderer({ antialias: true });
  gl.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 900 ? 1.5 : 1.75)); gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(46, 1, .1, 90), world = new T.Group();
  const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
  scene.background = new T.Color(); scene.fog = new T.Fog('#000', 9, 40);
  const std = o => new T.MeshStandardMaterial({ envMapIntensity: .35, roughness: .6, ...o }), brass = std({ color: '#e8a23c', metalness: 1, roughness: .25, envMapIntensity: 1.1 });
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = world) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

  // Plaster in the colour of each restaurant, with a glowing gold lattice
  const tile = document.createElement('canvas'); tile.width = tile.height = 256;
  const tc = tile.getContext('2d'); tc.fillStyle = '#000'; tc.fillRect(0, 0, 256, 256); tc.drawImage(lattice, 0, 0, 256, 256);
  const paper = (x, y) => { const t = new T.CanvasTexture(tile); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); t.anisotropy = 8; return t; };
  const glow = document.createElement('canvas'); glow.width = glow.height = 128;
  const gc = glow.getContext('2d'), gg = gc.createRadialGradient(64, 64, 0, 64, 64, 64); gg.addColorStop(0, '#fff3d0'); gg.addColorStop(.25, '#ffc86a99'); gg.addColorStop(1, '#ff9a3000'); gc.fillStyle = gg; gc.fillRect(0, 0, 128, 128);
  const halo = new T.SpriteMaterial({ map: new T.CanvasTexture(glow), blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: .8 });

  // Walls with lit arched niches
  const LONG = STEP * 4 + 14, plaster = map => std({ emissive: '#fff', emissiveMap: map, emissiveIntensity: .5 }), wall = plaster(paper(LONG / 1.6, 5.5)), lit = new T.MeshBasicMaterial({ color: '#ffb867' }), dark = std({ color: '#3a0a1f' });
  const niche = archShape(1.5, 3.4), nicheGeo = new T.ShapeGeometry(niche, 16), rim = (w, h, r, y0 = 0) => { const p = archShape(w, h, new T.Shape(), y0).getPoints(14); p.length -= 1; return new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v => new T.Vector3(v.x, v.y, 0)), false, 'catmullrom', .01), 160, r, 8); };
  const nicheRim = rim(1.5, 3.4, .06), screenTex = paper(1.3, 1.3), screenMat = new T.MeshBasicMaterial({ map: screenTex, transparent: true, opacity: .45 });
  for (const s of [-1, 1]) {
    add(new T.PlaneGeometry(LONG, 9), wall, s * 6.4, 4.5, 8 - LONG / 2).rotation.y = -s * Math.PI / 2;
    add(new T.BoxGeometry(.16, .16, LONG), brass, s * 6.32, 6.2, 8 - LONG / 2); add(new T.BoxGeometry(.2, .5, LONG), dark, s * 6.3, .25, 8 - LONG / 2);
    for (let z = 3; z > 8 - LONG + 3; z -= 3) for (const [g, m, d] of [[nicheGeo, lit, .04], [nicheGeo, screenMat, .06], [nicheRim, brass, .07]]) add(g, m, s * (6.4 - d), 1.3, z).rotation.y = -s * Math.PI / 2;
  }
  add(new T.PlaneGeometry(13, LONG), dark, 0, 9, 8 - LONG / 2).rotation.x = Math.PI / 2;

  // Arched walls to walk through, with columns
  const hole = new T.Shape(); hole.moveTo(-6.4, 0); hole.lineTo(6.4, 0); hole.lineTo(6.4, 9); hole.lineTo(-6.4, 9); hole.closePath(); hole.holes.push(archShape(7.2, 7.2, new T.Path(), .001));
  const ribGeo = new T.ExtrudeGeometry(hole, { depth: .6, bevelEnabled: false, curveSegments: 20 }), ribMat = plaster(paper(.62, .62)), ribRim = rim(7.2, 7.2, .1);
  const v = (x, y) => new T.Vector2(x, y), column = new T.LatheGeometry([v(0, 0), v(.42, 0), v(.42, .18), v(.3, .3), v(.34, .42), v(.24, .6), v(.2, 3.9), v(.3, 4.15), v(.24, 4.3), v(.42, 4.6), v(.42, 4.75), v(0, 4.75)], 28), inlay = document.createElement('canvas'), ic = (inlay.width = 512, inlay.height = 1024, inlay.getContext('2d'));
  { // columns painted like the old palaces: garnet and leaf-green vines with gold bands
    const g = ic.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, '#ffd9a8'); g.addColorStop(.5, '#ffe9cf'); g.addColorStop(1, '#f7b98a'); ic.fillStyle = g; ic.fillRect(0, 0, 512, 1024);
    for (let c = 0; c < 4; c++) { const x0 = 64 + c * 128; ic.strokeStyle = '#1f6b4a'; ic.lineWidth = 5; ic.beginPath(); for (let y = 0; y <= 1024; y += 8) ic.lineTo(x0 + Math.sin(y / 81.5) * 26, y); ic.stroke();
      for (let k = 0; k < 8; k++) { const y = 64 + k * 128, x = x0 + Math.sin(y / 81.5) * 26, s = k % 2 ? 1 : -1; for (const [dx, dy, a] of [[s * 26, -26, s * .8], [-s * 24, 30, -s * .9]]) { ic.save(); ic.translate(x + dx, y + dy); ic.rotate(a); ic.fillStyle = '#2c8a5c'; ic.beginPath(); ic.ellipse(0, 0, 8, 20, 0, 0, 7); ic.fill(); ic.restore(); }
        for (let q = 0; q < 6; q++) { ic.fillStyle = k % 2 ? '#c2264f' : '#ff7a2a'; ic.beginPath(); ic.ellipse(x + Math.cos(q * 1.047) * 13, y + Math.sin(q * 1.047) * 13, 10, 10, 0, 0, 7); ic.fill(); } ic.fillStyle = '#ffc64a'; ic.beginPath(); ic.arc(x, y, 8, 0, 7); ic.fill(); } }
    for (const y of [0, 330, 660, 990]) { ic.fillStyle = '#8a1a48'; ic.fillRect(0, y, 512, 34); ic.fillStyle = '#ffb340'; ic.fillRect(0, y, 512, 5); ic.fillRect(0, y + 29, 512, 5); for (let x = 16; x < 512; x += 32) { ic.beginPath(); ic.arc(x, y + 17, 6, 0, 7); ic.fill(); } } }
  const inlayTex = new T.CanvasTexture(inlay); inlayTex.colorSpace = T.SRGBColorSpace; inlayTex.anisotropy = 8; inlayTex.wrapS = T.RepeatWrapping;
  const stone = std({ map: inlayTex, roughness: .35, envMapIntensity: .55, emissive: '#fff', emissiveMap: inlayTex, emissiveIntensity: .12 });
  const RIBS = [1, 1 - STEP, 1 - STEP * 2, 1 - STEP * 3, 1 - STEP * 4 + 2];
  for (const z of RIBS) {
    add(ribGeo, ribMat, 0, 0, z - .6); add(ribRim, brass, 0, 0, z + .02);
    for (const s of [-1, 1]) add(column, stone, s * 4.15, 0, z + .5);
  }
  // Moon window at the far end
  add(new T.CircleGeometry(2.6, 64), new T.MeshBasicMaterial({ color: '#ffe2a6', fog: false }), 0, 4, 9 - LONG + 1.2, scene); const far = new T.Sprite(halo); far.scale.setScalar(16); far.position.set(0, 4, 9 - LONG + 2); scene.add(far);

  // Lanterns
  const lamps = [], glass = new T.MeshBasicMaterial({ color: '#ffd591' }), cage = new T.LatheGeometry([v(0, -.55), v(.1, -.5), v(.3, -.2), v(.34, .1), v(.2, .4), v(.06, .52), v(0, .6)], 8), bulb = new T.SphereGeometry(.24, 20, 14), wire = std({ color: '#e8a23c', metalness: 1, roughness: .3, wireframe: true }), chain = new T.CylinderGeometry(.012, .012, 4, 5);
  for (let i = 0; i < 13; i++) {
    const g = new T.Group(); g.position.set((i % 2 ? 1 : -1) * rnd(1.9, 3), rnd(5, 6.1), 4 - i * 4.7);
    add(cage, wire, 0, 0, 0, g); add(bulb, glass, 0, 0, 0, g); add(chain, brass, 0, 2.6, 0, g); const s = new T.Sprite(halo); s.scale.setScalar(2.6); g.add(s); world.add(g); lamps.push(g);
  }

  // The three doors: photos with depth, seen through an arch
  const doors = names.map((n, i) => {
    const side = i % 2 ? 1 : -1, g = new T.Group(), [photo, depth] = views[i]; depth.colorSpace = T.NoColorSpace;
    g.position.z = -STEP * i - 7.5; world.add(g);
    const a = photo.image.width / photo.image.height, box = W / H, crop = a > box ? [.9 * box / a, .9] : [.9, .9 * a / box];
    const mat = new T.ShaderMaterial({ uniforms: { photo: { value: photo }, depth: { value: depth }, crop: { value: new T.Vector2(...crop) }, mid: { value: [.5, .45, .42][i] }, eye: { value: new T.Vector3() }, spot: { value: new T.Vector4(.5, .5, .2, .2) }, hue: { value: new T.Color(HUES[0]) }, lit: { value: 0 }, t: { value: 0 } },
      vertexShader: 'varying vec2 p; varying vec3 at; void main(){ p = uv; at = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 p; varying vec3 at; uniform sampler2D photo, depth; uniform vec2 crop; uniform float mid; uniform vec3 eye; uniform vec4 spot; uniform float lit, t; uniform vec3 hue;
        void main(){ vec3 d = eye - at; vec2 dir = d.xy / max(d.z, .5) * vec2(.1, .07), uv = vec2(mid, .5) + (p - .5) * crop, q = uv; float was = 0.;
          for (int i = 0; i <= 28; i++) { float h = 1. - float(i) / 28.; q = uv - dir * (h - .75); float gap = texture2D(depth, q).r - h; if (gap >= 0.) { q -= dir / 28. * (gap / max(gap - was, .0001)); break; } was = gap; }
          gl_FragColor = texture2D(photo, clamp(q, .002, .998)) * smoothstep(0., .035, min(p.x, 1. - p.x)) ;
          float e = length((q - spot.xy) / spot.zw), edge = abs(e - 1.); // light on the thing being talked about, with a coloured ring round it
          gl_FragColor.rgb *= mix(1., mix(1.2, .3, smoothstep(.92, 1.25, e)), lit); gl_FragColor.rgb += lit * hue * smoothstep(.4, 0., edge) * (.4 + .2 * sin(t * 4.)); gl_FragColor.rgb = mix(gl_FragColor.rgb, hue * 1.15, lit * smoothstep(.085, .05, edge));
          gl_FragColor.a = 1.;
          #include <colorspace_fragment>
        }` });
    const pane = add(face(archShape(W, H), W, H, 0), mat, 0, .3, 0, g);
    const frame = archShape(W + .7, H + .5); frame.holes.push(archShape(W - .04, H - .02, new T.Path(), .001));
    add(new T.ExtrudeGeometry(frame, { depth: .5, bevelEnabled: true, bevelSize: .04, bevelThickness: .05, bevelSegments: 3, curveSegments: 20 }), std({ color: ['#8a1f3c', '#f3e6d2', '#3c3486'][i], roughness: .4, envMapIntensity: .6 }), 0, .3, -.2, g);
    add(rim(W, H, .07), brass, 0, .3, .36, g); add(rim(W + .7, H + .5, .045), brass, 0, .3, .36, g);
    add(new T.BoxGeometry(W + 1.3, .3, 1.5), stone, 0, .15, .1, g); add(new T.BoxGeometry(W + 1.34, .06, 1.54), brass, 0, .3, .1, g);
    for (const s of [-1, 1]) { const l = add(new T.LatheGeometry([v(0, 0), v(.2, 0), v(.24, .08), v(.12, .14), v(.1, .5), v(.2, .62), v(.26, .8), v(0, .72)], 20), brass, s * (W / 2 + .42), .3, .62, g), f = new T.Sprite(halo); f.scale.setScalar(1.3); f.position.set(l.position.x, 1.25, .62); g.add(f); add(new T.SphereGeometry(.09, 12, 10), glass, l.position.x, 1.2, .62, g).scale.y = 1.7; }
    return { g, side, eye: mat.uniforms.eye.value, u: mat.uniforms, pane };
  });

  // Garden leaves round Gulmohar's door, stars over Saanjh, marigold petals everywhere
  const spot = new T.Object3D(), many = (geo, mat, n, put, parent) => { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; for (let i = 0; i < n; i++) { put(spot, i); spot.updateMatrix(); m.setMatrixAt(i, spot.matrix); m.setColorAt(i, new T.Color().setHSL(mat.userData.h + rnd(-.03, .03), mat.userData.s, rnd(...mat.userData.l))); } parent.add(m); return m; };
  const leafShape = new T.Shape(); leafShape.moveTo(0, 0); leafShape.quadraticCurveTo(.2, .3, 0, .8); leafShape.quadraticCurveTo(-.2, .3, 0, 0);
  const leaf = new T.ShapeGeometry(leafShape, 8); { const p = leaf.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -(p.getY(i) ** 2) * .45 + Math.abs(p.getX(i)) * .4); leaf.computeVertexNormals(); }
  const leafMat = std({ side: T.DoubleSide, roughness: .5 }); leafMat.userData = { h: .3, s: .5, l: [.2, .42] };
  const vine = archShape(W + .9, H + .6).getSpacedPoints(120);
  many(leaf, leafMat, 260, o => { const p = vine[Math.floor(rnd(0, 120))]; o.position.set(p.x + rnd(-.2, .2), p.y + .3 + rnd(-.15, .2), rnd(.25, .6)); o.rotation.set(rnd(-.6, .9), rnd(-1, 1), Math.atan2(p.y - 2.6, p.x) - Math.PI / 2 + rnd(-1.1, 1.1)); o.scale.setScalar(p.y < .2 ? 0 : rnd(.5, 1.15)); }, doors[1].g);
  const petalGeo = new T.CircleGeometry(.05, 7); petalGeo.scale(1, 1.5, 1);
  const petalMat = std({ side: T.DoubleSide, roughness: .7, emissive: '#ff8a1c', emissiveIntensity: .35 }); petalMat.userData = { h: .095, s: 1, l: [.48, .6] };
  const petals = Array.from({ length: 170 }, () => ({ x: rnd(-5, 5), y: rnd(0, 7), z: rnd(-STEP * 3.4, 5), v: rnd(.12, .3), a: rnd(0, 6), s: rnd(.7, 1.5) })), drift = many(petalGeo, petalMat, petals.length, () => {}, scene);
  const sky = new Float32Array(420 * 3); for (let i = 0; i < 420; i++) sky.set([rnd(-6, 6), rnd(4.5, 8.8), rnd(-STEP * 3 - 2, -STEP * 2)], i * 3);
  const starMat = new T.PointsMaterial({ color: '#dfe2ff', size: .05, transparent: true, opacity: 0, fog: false }), stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(sky, 3)), starMat); world.add(stars);

  scene.add(world);
  const mirror = world.clone(); doors.forEach(d => { d.twin = mirror.children[world.children.indexOf(d.g)]; }); mirror.scale.y = -1; scene.add(mirror); // what the polished floor reflects
  marble.wrapS = marble.wrapT = T.MirroredRepeatWrapping; marble.repeat.set(2, 11);
  const floor = add(new T.PlaneGeometry(13, LONG), std({ map: marble, color: '#c98f93', transparent: true, opacity: .74, roughness: .3, envMapIntensity: .3 }), 0, 0, 8 - LONG / 2, scene); floor.rotation.x = -Math.PI / 2;

  const warm = [0, 1, 2].map(() => { const l = new T.PointLight('#fff', 60, 22, 1.7); scene.add(l); return l; }), fill = new T.HemisphereLight('#fff', '#401020', .9); scene.add(fill);

  // Camera: one pose before each door, and one in each arch between them
  const poses = []; let shift = 0, narrow = false;
  const pose = (px, py, pz, tx, ty, tz) => { const o = new T.Object3D(); o.position.set(px, py, pz); const m = new T.Matrix4().lookAt(o.position, new T.Vector3(tx, ty, tz), new T.Vector3(0, 1, 0)); poses.push({ p: o.position, q: new T.Quaternion().setFromRotationMatrix(m) }); };
  function size() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    gl.setSize(w, h, false); cam.aspect = w / h; narrow = w < 900; poses.length = 0; cam.fov = narrow ? 62 : 46;
    // Far enough back for the whole door to fit its part of the screen
    const t = Math.tan(Math.PI * cam.fov / 360), room = narrow ? .43 : .84, d = Math.max((H + .9) / (2 * t * room), (W + .9) / (2 * t * cam.aspect * (narrow ? .94 : .5)));
    // On a phone the doors stand nearer the middle and face the guest
    for (const { g, twin, side } of doors) for (const o of [g, twin]) { o.position.x = side * (narrow ? 1.5 : 2.7); o.rotation.y = -side * (narrow ? .2 : .62); }
    world.updateMatrixWorld(true);
    pose(0, 2.3, 7.4, 0, 3, -12);
    doors.forEach(({ g, side }, i) => {
      const n = new T.Vector3(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y)), c = g.position;
      pose(i ? doors[i - 1].side * -1.1 : 0, 2.2, i ? RIBS[i] + 1 : 2.6, c.x * .4, 2.6, c.z - 3);
      pose(clamp(c.x + n.x * d, -5.6, 5.6), 2.7, c.z + n.z * d, c.x, 2.95, c.z);
    });
    path = new T.CatmullRomCurve3(poses.map(o => o.p), false, 'centripetal');
    if (!loop?.on) draw(last);
  }
  let path = null, loop = null, last = 0, clock = 0, at = 0, mx = 0, my = 0, lx = 0, ly = 0;
  // The tour: walk to a door, bring its card, light up three things, walk on. t is the time spent in the present step.
  const WALK = 2.9, READ = 3.2, bar = section.querySelector('.tour'), playBtn = bar.querySelector('button'), stopsEl = bar.querySelector('span');
  let to = 0, from = 0, t = 0, phase = 'title', line = -1, playing = true, rest = 0;
  stopsEl.innerHTML = cards.map((c, i) => `<button type="button" data-stop="${i + 1}" aria-pressed="false">${c.querySelector('h3').textContent}</button>`).join('');
  const face2 = () => { title.classList.toggle('on', to === 0 && phase !== 'walk'); cards.forEach((c, i) => c.classList.toggle('on', to === i + 1 && phase !== 'walk')); lines.forEach((l, i) => l.forEach((e, k) => e.classList.toggle('lit', to === i + 1 && k === line))); stopsEl.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', to === i + 1)); playBtn.textContent = phase === 'end' ? 'Watch again' : playing ? 'Pause' : 'Play'; };
  const walk = n => { from = at; to = n; t = 0; line = -1; phase = 'walk'; face2(); };
  const look3 = k => { line = k; t = 0; phase = 'read'; face2(); };
  playBtn.onclick = () => { if (phase === 'end') { playing = true; walk(1); } else { playing = !playing; face2(); } };
  stopsEl.onclick = e => { const b = e.target.closest('button'); if (b) walk(+b.dataset.stop); };
  // Someone moving through a card by keyboard gets eight quiet seconds. A resting mouse never holds the tour up.
  cards.forEach((c, i) => { lines[i].forEach((l, k) => l.style.setProperty('--hue', HUES[k])); c.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) rest = 8; }); lines[i].forEach((l, k) => l.addEventListener('click', () => { playing = false; look3(k); })); });
  const tour = dt => {
    rest = Math.max(0, rest - dt);
    if (phase === 'walk') { t += dt; const k = clamp(t / (WALK * Math.max(1, Math.abs(to - from) * .8)), 0, 1); at = from + (to - from) * k; if (k >= 1) { at = to; if (to) look3(0); else { phase = 'title'; t = 0; face2(); } } return; }
    if (!playing || rest || phase === 'end') return; t += dt;
    if (phase === 'title' && t > 2.6) walk(1); else if (phase === 'read' && t > READ) { if (line < 2) look3(line + 1); else if (to < 3) walk(to + 1); else { phase = 'end'; face2(); } }
  };
  const A = new T.Color(), look = new T.Euler(), extra = new T.Quaternion();
  function draw(now) {
    const gap = Math.max(0, now - last) / 1000, dt = Math.min(gap, .05); last = now; clock += dt;
    if (loop?.on) tour(Math.min(gap, .3)); // real time, so the tour keeps its pace on slow devices too
    const i = Math.min(2, Math.floor(at)), f = ease(clamp((at - i - .12) / .76, 0, 1)), u = (i + f) * 2, k = Math.min(5, Math.floor(u)), r = ease(u - k);
    path.getPoint(u / 6, cam.position); cam.quaternion.slerpQuaternions(poses[k].q, poses[k + 1].q, r);
    lx += (mx - lx) * .05; ly += (my - ly) * .05;
    cam.position.x += lx * .5 + Math.sin(clock * .5) * .14; cam.position.y += -ly * .25 + Math.sin(clock * .7) * .04; look.set(-ly * .02, -lx * .05, 0); cam.quaternion.multiply(extra.setFromEuler(look));
    // Leave the text its half of the screen
    const w = host.clientWidth, h = host.clientHeight, s0 = i ? doors[i - 1].side : 0, s1 = doors[i].side, s = s0 + (s1 - s0) * f, on = i ? 1 : f; shift = narrow ? 0 : -s * w * .22;
    cam.setViewOffset(w, h, shift, narrow ? on * h * .22 : 0, w, h);
    // Light and air
    const a = MOODS[i], b = MOODS[i + 1]; A.copy(a[0]).lerp(b[0], f); scene.fog.color.copy(A); scene.background.copy(A); fill.color.copy(a[2]).lerp(b[2], f); wall.color.copy(a[3]).lerp(b[3], f); ribMat.color.copy(wall.color); starMat.opacity = clamp(i + f - 2, 0, 1);
    warm.forEach((l, n) => { l.color.copy(a[1]).lerp(b[1], f); l.position.set([-3, 3, 0][n], [4.6, 4.2, 5][n], cam.position.z - [1, 5, 12][n]); });
    doors.forEach(o => o.eye.copy(o.pane.worldToLocal(A2.copy(cam.position))));
    doors.forEach((o, n) => { const now3 = to === n + 1 && phase !== 'walk' && line >= 0, k = 1 - Math.exp(-dt * 5), p = NOTICE[n][Math.max(0, line)]; o.u.t.value = clock; o.u.lit.value += ((now3 ? 1 : 0) - o.u.lit.value) * k; if (now3) { o.u.spot.value.lerp(A4.set(...p), k); o.u.hue.value.lerp(TINT[line], k); } });
    lamps.forEach((l, n) => { l.rotation.z = Math.sin(clock * .8 + n) * .04; });
    petals.forEach((p, n) => { p.y -= p.v * dt; if (p.y < .02) p.y = 7; spot.position.set(p.x + Math.sin(clock * .5 + p.a) * .5, p.y, p.z); spot.rotation.set(clock * p.v * 4 + p.a, clock * p.v * 3, p.a); spot.scale.setScalar(p.s); spot.updateMatrix(); drift.setMatrixAt(n, spot.matrix); }); drift.instanceMatrix.needsUpdate = true;
    gl.render(scene, cam);
  }
  const A2 = new T.Vector3(), A4 = new T.Vector4(), TINT = HUES.map(h => new T.Color(h));
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });

  const el = gl.domElement; el.setAttribute('aria-hidden', 'true');
  world.updateMatrixWorld(true); host.append(el); size();
  // Look into every room once at a tiny size, so all photos and shaders are ready before the walk begins
  gl.setSize(64, 36, false); for (at of [1, 2, 3, 0]) draw(0); size(); draw(0);
  if (gl.getContext().getError()) throw new Error('WebGL error');
  section.classList.add('is3d'); face2();
  loop = runner(gl, host, draw, size);
  window.hallTour = { play(on) { if (on && phase === 'end') { playing = true; return walk(1); } playing = on; face2(); }, show(n, k) { at = to = n; playing = false; look3(k); }, get state() { return { to, line, phase, playing, at }; } };
  el.addEventListener('webglcontextlost', () => { loop.stop(); el.remove(); section.classList.remove('is3d'); });
}
