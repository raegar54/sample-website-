// Zareen Mahal at night, in 3D: a lit palace across a lake. Scrolling crosses the causeway and opens the gate. Loaded by depth.js.
import * as T from './vendor/three.js';
import { clamp, ease, image, archShape, face, runner } from './forms.js';

let seed = 11; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const part = (p, a, b) => ease(clamp((p - a) / (b - a), 0, 1));

export async function start(host, progress) {
  const [lattice, rock, yard] = await Promise.all([image('img/jaali.svg'), image('img/bg-rose.jpg'), image('img/court.jpg')]);
  const gl = new T.WebGLRenderer({ antialias: true }); gl.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 900 ? 1.5 : 1.75)); gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.1;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, .1, 400), world = new T.Group(); scene.add(world); scene.fog = new T.Fog('#5a1a48', 60, 230);
  const paint = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const grade = (x, h, stops) => { const g = x.createLinearGradient(0, 0, 0, h); stops.forEach(([a, c]) => g.addColorStop(a, c)); return g; };

  // Carved stone: marble with fine courses and a lattice frieze, lit from below by the lamps
  const marble = new T.Texture(rock); marble.colorSpace = T.SRGBColorSpace; marble.wrapS = marble.wrapT = T.MirroredRepeatWrapping; marble.needsUpdate = true;
  const uplit = (tint, glow) => { // walls glow strongest near the ground
    const m = new T.MeshStandardMaterial({ map: marble, color: tint, roughness: .8 });
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp; varying vec3 wn;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvec4 pos4 = vec4(transformed, 1.); vec3 nn = normal;\n#ifdef USE_INSTANCING\npos4 = instanceMatrix * pos4; nn = mat3(instanceMatrix) * nn;\n#endif\nwp = (modelMatrix * pos4).xyz; wn = normalize(mat3(modelMatrix) * nn);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wp; varying vec3 wn;').replace('#include <emissivemap_fragment>', `float hgt = abs(wp.y); float beam = .55 + .45 * pow(abs(cos(wp.x * .785)), 3.); float line = 1. - .25 * smoothstep(.46, .5, abs(fract(hgt * 1.4) - .5));
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .52, .2) * ${glow.toFixed(2)} * line * (exp(-hgt * .14) * beam * (.3 + .7 * max(wn.z, 0.)) * .8 + .07);`); };
    return m; };
  const stone = uplit('#ffcb94', 1.7), pale = uplit('#ffe2b8', 2), roof = uplit('#ffcf94', 2.3), gold = new T.MeshStandardMaterial({ color: '#ffc04d', emissive: '#c96a12', emissiveIntensity: .75, roughness: .35, metalness: .4 }), dusk = new T.MeshStandardMaterial({ color: '#46102e', roughness: 1 });
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = world) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; }, box = (w, h, d, mat, x, y, z, parent) => { const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(w, d) / 9, uv.getY(i) * h / 9); return add(g, mat, x, y + h / 2, z, parent); };
  const spot = new T.Object3D(), many = (geo, mat, list, put) => { const m = new T.InstancedMesh(geo, mat, list.length); m.frustumCulled = false; list.forEach((v, i) => { spot.position.set(0, 0, 0); spot.rotation.set(0, 0, 0); spot.scale.set(1, 1, 1); put(spot, v, i); spot.updateMatrix(); m.setMatrixAt(i, spot.matrix); }); world.add(m); return m; };
  const V = (x, y) => new T.Vector2(x, y);

  // Lit windows: warm light behind a carved lattice
  const lit = paint(256, 384, (x, w, h) => { x.fillStyle = grade(x, h, [[0, '#c2560f'], [.5, '#ff9d33'], [1, '#ffe7a8']]); x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#7a2a08'; for (let a = 0; a < 7; a++) { x.fillRect(a * w / 6 - 3, 0, 6, h * .62); } for (let b = 0; b < 7; b++) x.fillRect(0, b * h * .62 / 6 - 3, w, 6); x.fillRect(0, h * .62, w, 9); x.globalCompositeOperation = 'source-over'; });
  const glow = new T.MeshBasicMaterial({ map: lit, color: new T.Color('#fff').multiplyScalar(1.25) }), rimOf = (w, h, r) => { const p = archShape(w, h).getPoints(10); p.length -= 1; return new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v => new T.Vector3(v.x, v.y, 0)), false, 'catmullrom', .01), 90, r, 6); };
  const windows = [], win = (x, y, z, s = 1, turn = 0) => windows.push([x, y, z, s, turn]);

  // Plinth, wings, towers and the great gatehouse
  box(74, 1.4, 17, stone, 0, -.2, -6); box(76, .3, 18, pale, 0, 1.2, -6);
  for (const s of [-1, 1]) {
    box(20, 9.4, 9, stone, s * 19, 1.4, -6.5); box(20.4, .35, 9.6, pale, s * 19, 5.7, -6.5); box(20.4, .5, 9.8, pale, s * 19, 10.6, -6.5);
    for (let i = 0; i < 7; i++) { win(s * (11.2 + i * 2.6), 1.7, -1.94, 1.18); win(s * (11.2 + i * 2.6), 6.3, -1.94, 1.05); }
    box(7.4, 12.6, 9.6, stone, s * 32, 1.4, -6); box(8, .6, 10.2, pale, s * 32, 14, -6); win(s * 32, 2, -1.14, 1.9); win(s * 30.4, 9, -1.14, 1.05); win(s * 33.6, 9, -1.14, 1.05);
  }
  box(18, 15.4, 11, stone, 0, 1.4, -8.5);
  // The gatehouse front has a real opening, so the guest can walk through it
  { const f = new T.Shape(); f.moveTo(-8.6, 0); f.lineTo(8.6, 0); f.lineTo(8.6, 16); f.lineTo(-8.6, 16); f.closePath(); f.holes.push(archShape(6.6, 10.4, new T.Path(), .001)); const g = new T.ExtrudeGeometry(f, { depth: 1.6, bevelEnabled: false, curveSegments: 18 }), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 9, uv.getY(i) / 9); add(g, pale, 0, 1.4, -2.9); }
  world.children.find(m => m.geometry.type === 'BoxGeometry' && m.position.z === -8.5).position.z = -14; // leave the way in clear
  box(18.4, .8, 13, pale, 0, 17.3, -8); for (const s of [-1, 1]) { box(1, 16, 1, stone, s * 8.8, 1.4, -1.6); win(s * 6, 2, -1.24, 1.35); win(s * 6, 7, -1.24, 1.35); win(s * 6, 12, -1.24, 1.2); }
  for (let i = -1; i < 2; i++) win(i * 1.9, 13, -1.24, 1.05);
  const doorRim = rimOf(6.6, 10.4, .17); add(doorRim, gold, 0, 1.4, -1.26); const frame = archShape(8, 11.6); frame.holes.push(archShape(6.7, 10.5, new T.Path(), .001));
  const carved = paint(256, 256, (x, w) => { x.fillStyle = '#7d1540'; x.fillRect(0, 0, w, w); x.drawImage(lattice, 0, 0, w, w); }); carved.wrapS = carved.wrapT = T.RepeatWrapping; carved.repeat.set(.4, .4); add(new T.ShapeGeometry(frame, 18), new T.MeshStandardMaterial({ map: carved, emissive: '#ffb340', emissiveMap: carved, emissiveIntensity: .55 }), 0, 1.4, -1.28);
  add(rimOf(8, 11.6, .1), gold, 0, 1.4, -1.24);
  // The two gates
  const leafTex = paint(512, 1024, (x, w, h) => { x.fillStyle = grade(x, h, [[0, '#4a0a24'], [1, '#a51f4c']]); x.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) { const y = 40 + r * 246; x.fillStyle = '#5d0f2e'; x.fillRect(48, y, w - 96, 206); x.save(); x.beginPath(); x.rect(62, y + 14, w - 124, 178); x.clip(); for (let a = 0; a < 4; a++) for (let b = 0; b < 2; b++) x.drawImage(lattice, 62 + a * 97, y + 6 + b * 97, 97, 97); x.restore(); x.strokeStyle = '#ffb340'; x.lineWidth = 7; x.strokeRect(48, y, w - 96, 206); } x.fillStyle = '#ffd27d'; for (let k = 0; k < 17; k++) for (const u of [22, w - 22]) { x.beginPath(); x.arc(u, 32 + k * 60, 9, 0, 7); x.fill(); } });
  const leaves = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * 3.3, 1.4, -2); world.add(g); const d = new T.Shape(), o = archShape(6.6, 10.4).getPoints(12).filter(v => s < 0 ? v.x <= .001 : v.x >= -.001); if (s < 0) o.push(V(0, 0)); else o.unshift(V(0, 0)); d.setFromPoints(o); const geo = face(d, 6.6, 10.4, 0), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 2); leafTex.wrapS = T.RepeatWrapping; add(geo, new T.MeshStandardMaterial({ map: leafTex, emissive: '#ffffff', emissiveMap: leafTex, emissiveIntensity: .55, side: T.DoubleSide, roughness: .5 }), -s * 3.3, 0, 0, g); add(new T.TorusGeometry(.32, .07, 10, 28), gold, -s * 2.75, 4.2, .12, g); return g; });
  // What waits behind them: a lit passage and the courtyard
  const passage = new T.MeshBasicMaterial({ color: '#d9771f' }); for (const s of [-1, 1]) add(new T.PlaneGeometry(9, 14), passage, s * 4.2, 8, -7.4).rotation.y = -s * Math.PI / 2;
  const yardTex = new T.Texture(yard); yardTex.colorSpace = T.SRGBColorSpace; yardTex.needsUpdate = true; add(new T.PlaneGeometry(18, 12), new T.MeshBasicMaterial({ map: yardTex, color: '#ffffff', toneMapped: false, fog: false }), 0, 7, -8.4); box(8.4, .1, 8, pale, 0, 1.42, -6);

  // Domes and little pavilions along the roof
  const onion = [[0, 0], [.92, 0], [1.02, .12], [1.12, .38], [1.1, .68], [.95, 1], [.68, 1.3], [.36, 1.55], [.14, 1.75], [.05, 1.95], [0, 2]].map(a => V(...a)), smooth = new T.SplineCurve(onion.slice(1)).getPoints(40); smooth.unshift(V(0, 0));
  const dome = new T.LatheGeometry(smooth, 40), finial = new T.LatheGeometry([V(0, 0), V(.12, 0), V(.05, .1), V(.13, .2), V(.05, .32), V(.09, .4), V(.03, .5), V(0, .85)], 14), collar = new T.LatheGeometry([V(1.18, -.1), V(1.24, 0), V(1.18, .1), V(1, .12), V(0, .12)], 40);
  const domes = [[0, 21.8, -9, 5.2]], pavilion = [];
  add(new T.CylinderGeometry(5.3, 5.6, 4, 24), stone, 0, 19.9, -9); for (let i = -2; i < 3; i++) win(Math.sin(i * .5) * 5.62, 18.4, -9 + Math.cos(i * .5) * 5.62, .95, i * .5);
  for (const s of [-1, 1]) { pavilion.push([s * 7.4, 18.1, -4, 1.7], [s * 7.4, 18.1, -13, 1.7], [s * 32, 14.6, -6, 2.9]); for (const x of [11.4, 16.5, 21.6, 26.7]) pavilion.push([s * x, 11.1, -4, 1.05]); }
  for (const [x, y, z, r] of pavilion) domes.push([x, y + r * 1.75, z, r * .92]);
  const posts = pavilion.flatMap(([x, y, z, r]) => Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * .785 + .39) * r * .86, y, z + Math.sin(i * .785 + .39) * r * .86, r]));
  many(new T.CylinderGeometry(.07, .09, 1.5, 8).translate(0, .75, 0), pale, posts, (o, [x, y, z, r]) => { o.position.set(x, y, z); o.scale.setScalar(r); });
  many(new T.CylinderGeometry(1.25, 1.12, .24, 8).translate(0, 1.62, 0), pale, pavilion, (o, [x, y, z, r]) => { o.position.set(x, y, z); o.scale.setScalar(r); }); many(new T.CylinderGeometry(1.05, 1.1, .2, 8), stone, pavilion, (o, [x, y, z, r]) => { o.position.set(x, y + .1, z); o.scale.setScalar(r); });
  many(new T.SphereGeometry(.5, 14, 10), new T.MeshBasicMaterial({ color: '#ffb54a' }), pavilion, (o, [x, y, z, r]) => { o.position.set(x, y + r * .75, z); o.scale.setScalar(r * .7); });
  many(dome, roof, domes, (o, [x, y, z, r]) => { o.position.set(x, y, z); o.scale.setScalar(r); }); many(collar, gold, domes, (o, [x, y, z, r]) => { o.position.set(x, y, z); o.scale.setScalar(r); }); many(finial, gold, domes, (o, [x, y, z, r]) => { o.position.set(x, y + r * 1.94, z); o.scale.setScalar(r * .7); });
  const teeth = []; for (let x = -37; x <= 37; x += .9) { const a = Math.abs(x); if (a > 9.4) teeth.push([x, a > 28 && a < 36.2 ? 14.6 : a < 29 ? 11.1 : -9]); } many(new T.ConeGeometry(.3, .75, 4), pale, teeth.filter(t => t[1] > 0), (o, [x, y]) => { o.position.set(x, y + .35, y > 14 ? -1 : -1.7); o.rotation.y = .785; }); const front = []; for (let x = -8.6; x <= 8.7; x += .95) front.push(x); many(new T.ConeGeometry(.36, .9, 4), pale, front, (o, x) => { o.position.set(x, 18.5, -1.6); o.rotation.y = .785; });
  const winShape = archShape(1.5, 3); many(face(winShape, 1.5, 3, 0), glow, windows, (o, [x, y, z, s, t]) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = t; }); many(rimOf(1.5, 3, .07), gold, windows, (o, [x, y, z, s, t]) => { o.position.set(x + Math.sin(t) * .03, y, z + .03); o.scale.setScalar(s); o.rotation.y = t; });

  // Causeway with lamps, steps, trees on both banks
  box(6.4, 1, 66, stone, 0, -.35, 34); for (const s of [-1, 1]) box(.3, .55, 64, pale, s * 3, .65, 35); for (let i = 0; i < 4; i++) box(9 - i * .6, .3, 1, pale, 0, .6 + i * .2, 3.2 - i * .7);
  const lamps = []; for (let z = 6; z < 66; z += 5) for (const s of [-1, 1]) lamps.push([s * 3, z]);
  many(new T.LatheGeometry([V(0, 0), V(.28, 0), V(.28, .3), V(.1, .45), V(.07, 2), V(.2, 2.1), V(.24, 2.2), V(0, 2.2)], 10), gold, lamps, (o, [x, z]) => o.position.set(x, 1.1, z)); many(new T.SphereGeometry(.2, 12, 10), new T.MeshBasicMaterial({ color: new T.Color('#ffb84a').multiplyScalar(2.6) }), lamps, (o, [x, z]) => { o.position.set(x, 3.5, z); o.scale.y = 1.4; });
  const palms = []; for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; palms.push([s * rnd(39, 74), rnd(-22, 4), rnd(.8, 1.5), rnd(0, 6)]); }
  many(new T.CylinderGeometry(.14, .26, 9, 7).translate(0, 4.5, 0), dusk, palms, (o, [x, z, s, r]) => { o.position.set(x, 0, z); o.scale.setScalar(s); o.rotation.set(0, r, .06); });
  const frond = new T.PlaneGeometry(.7, 4.2, 1, 6).translate(0, 2.1, 0); { const p = frond.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 4.2; p.setZ(i, -y * y * 2.6); p.setX(i, p.getX(i) * Math.sin(Math.PI * Math.min(1, y + .12))); } } const leafy = new T.MeshStandardMaterial({ color: '#2c6b4a', emissive: '#153d2c', side: T.DoubleSide });
  many(frond, leafy, palms.flatMap(p => Array.from({ length: 9 }, (_, i) => [...p, i])), (o, [x, z, s, r, i]) => { o.position.set(x - Math.sin(.06) * 9 * s * Math.cos(r), 9 * s, z + Math.sin(.06) * 9 * s * Math.sin(r)); o.rotation.set(1, 0, 0); o.rotation.order = 'YXZ'; o.rotation.y = i * .698 + r; o.scale.setScalar(s); });
  for (const s of [-1, 1]) box(60, 1, 30, dusk, s * 66, -.4, -10);

  // Sky: dusk colours, stars, a large moon, far hills
  const sky = paint(16, 512, (x, w, h) => { x.fillStyle = grade(x, h, [[0, '#0d0a33'], [.28, '#2b1259'], [.42, '#7a2468'], [.5, '#ff8a54'], [.52, '#5a1a48'], [1, '#200a2c']]); x.fillRect(0, 0, w, h); }); add(new T.SphereGeometry(260, 24, 32), new T.MeshBasicMaterial({ map: sky, side: T.BackSide, fog: false, toneMapped: false }));
  const dots = new Float32Array(900 * 3); for (let i = 0; i < 900; i++) { const a = rnd(0, 6.28), e = rnd(.16, 1.4); dots.set([Math.cos(a) * Math.cos(e) * 240, Math.sin(e) * 240, Math.sin(a) * Math.cos(e) * 240], i * 3); } world.add(new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(dots, 3)), new T.PointsMaterial({ color: '#fff3da', size: 1.6, sizeAttenuation: false, transparent: true, opacity: .85, fog: false })));
  const halo = paint(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff0c8'); g.addColorStop(.22, '#ffc56a88'); g.addColorStop(1, '#ff9a3000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }), haloMat = (o = {}) => new T.SpriteMaterial({ map: halo, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false, ...o });
  const moon = add(new T.SphereGeometry(13, 40, 30), new T.MeshBasicMaterial({ color: '#ffe9c4', fog: false, toneMapped: false }), -38, 62, -190), ring = new T.Sprite(haloMat({ opacity: .6 })); ring.scale.setScalar(95); ring.position.copy(moon.position); world.add(ring);
  const hill = new T.Shape(); hill.moveTo(-240, 0); for (let i = 0; i <= 60; i++) hill.lineTo(-240 + i * 8, 9 + Math.sin(i * .5) * 5 + Math.sin(i * 1.3 + 1) * 3 + (Math.abs(i - 30) > 16 ? 6 : 0)); hill.lineTo(240, 0); add(new T.ShapeGeometry(hill), new T.MeshBasicMaterial({ color: '#4a1650', fog: false }), 0, 0, -140);
  // Glow round each lamp and window row, drawn as one cloud of points
  const lightAt = [...lamps.map(([x, z]) => [x, 3.5, z, 3.2]), ...pavilion.map(([x, y, z, r]) => [x, y + r * .8, z, r * 4]), ...windows.map(([x, y, z, s]) => [x, y + 1.2, z + .4, s * 4.4])];
  const cloud = (list, tex, strength) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(list.flatMap(v => v.slice(0, 3)), 3)); g.setAttribute('big', new T.Float32BufferAttribute(list.map(v => v[3]), 1)); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { map: { value: tex }, px: { value: 600 }, a: { value: strength } }, vertexShader: 'attribute float big; uniform float px; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = min(big * px / -v.z, 400.); }', fragmentShader: 'uniform sampler2D map; uniform float a; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(t.rgb * vec3(1.25, .8, .34), t.a * a); }' }), p = new T.Points(g, m); p.frustumCulled = false; world.add(p); return p; };
  const clouds = [cloud(lightAt, halo, .3)];
  // Lamps set afloat on the lake, and paper lanterns rising
  const afloat = Array.from({ length: 90 }, () => { const s = rnd() < .5 ? -1 : 1; return [s * rnd(4.5, 42), .16, rnd(6, 58), rnd(.8, 1.5)]; }); many(new T.CylinderGeometry(.32, .2, .16, 9), gold, afloat, (o, [x, , z]) => o.position.set(x, .08, z)); clouds.push(cloud(afloat.map(([x, , z, s]) => [x, .35, z, s * 1.7]), halo, .9));
  const paperLamps = Array.from({ length: 46 }, () => [rnd(-60, 60), rnd(12, 60), rnd(-60, 10), rnd(2.2, 3.6)]), rising = cloud(paperLamps, halo, .95); clouds.push(rising);

  scene.add(new T.HemisphereLight('#7a62d8', '#5a1a30', .75)); const moonlight = new T.DirectionalLight('#c9b6ff', .9); moonlight.position.set(-20, 40, 30); scene.add(moonlight);

  // The lake: the palace drawn upside down, then rippled
  const mirror = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }), water = new T.Mesh(new T.PlaneGeometry(520, 300), new T.ShaderMaterial({ uniforms: { map: { value: mirror.texture }, t: { value: 0 }, px: { value: new T.Vector2() } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; uniform sampler2D map; uniform float t; uniform vec2 px;
      float n(vec2 p){ return sin(p.x * 1.3 + t) * sin(p.y * 1.7 - t * .8) + .5 * sin(p.x * 3.1 - t * 1.4 + p.y) * sin(p.y * 4.3 + t); }
      void main(){ vec3 v = cameraPosition - w; float d = length(v), far = 1. / (1. + d * .03); vec2 r = vec2(n(w.xz * vec2(.5, 1.1)), n(w.xz * vec2(.7, 1.6) + 9.)) * vec2(.004, .017) * (.35 + far); vec2 uv = gl_FragCoord.xy / px + r;
        vec3 c = texture2D(map, clamp(uv, .001, .999)).rgb; c += texture2D(map, clamp(uv + vec2(0., .012), .001, .999)).rgb; c *= .5; float f = .5 + .5 * pow(1. - max(v.y / d, 0.), 2.);
        gl_FragColor = vec4(mix(vec3(.02, .006, .05), c, f), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); water.rotation.x = -Math.PI / 2; water.position.set(0, 0, 60); scene.add(water);

  // The walk: from the far bank, along the causeway, through the gate
  const from = [], look = []; let path, aim, narrow = false;
  function size() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; gl.setSize(w, h, false); cam.aspect = w / h; narrow = cam.aspect < .8; cam.fov = narrow ? 58 : 40; cam.updateProjectionMatrix();
    const r = gl.getPixelRatio(), b = w * r, c = h * r; mirror.setSize(Math.round(b / 2), Math.round(c / 2)); water.material.uniforms.px.value.set(b, c); clouds.forEach(p => { p.material.uniforms.px.value = c * (narrow ? .9 : 1.37); });
    from.length = look.length = 0; const put = (a, b, c, x, y, z) => { from.push(new T.Vector3(a, b, c)); look.push(new T.Vector3(x, y, z)); };
    if (narrow) { put(-7, 6, 66, 0, 5.4, 0); put(-2, 5, 42, 0, 7, 0); put(0, 4.4, 24, 0, 6.8, 0); put(0, 4.6, 11, 0, 6.2, -4); put(0, 5.6, .5, 0, 6.8, -9); }
    else { put(-20, 5, 58, 0, 7.2, 0); put(-6, 4.4, 40, 0, 8.4, 0); put(0, 3.9, 25, 0, 7.8, 0); put(0, 4.4, 12, 0, 6.4, -4); put(0, 6, .8, 0, 6.8, -9); }
    path = new T.CatmullRomCurve3(from.map(v => v.clone())); aim = new T.CatmullRomCurve3(look.map(v => v.clone())); if (!loop?.on) draw(last);
  }
  let loop = null, last = 0, clock = 0, mx = 0, my = 0, lx = 0, ly = 0; const eye = new T.Vector3();
  function draw(now) {
    const dt = clamp((now - last) / 1000, 0, .05); last = now; clock += dt; const p = clamp(progress() / .62, 0, 1); if (p >= 1 && loop?.on) return; // the courtyard covers it by then
    lx += (mx - lx) * .04; ly += (my - ly) * .04; const u = p * p * (1.6 - .6 * p), calm = 1 - part(p, .3, .7);
    path.getPoint(u, cam.position); aim.getPoint(u, eye); cam.position.x += (Math.sin(clock * .16) * 2.4 + lx * 2.6) * calm; cam.position.y += (Math.sin(clock * .23) * .4 - ly * .9) * calm; cam.lookAt(eye);
    const open = part(p, .56, .84); leaves[0].rotation.y = open * 1.75; leaves[1].rotation.y = -open * 1.75;
    const y = rising.geometry.attributes.position; for (let i = 0; i < y.count; i++) { let h = y.getY(i) + dt * (.5 + (i % 5) * .12); if (h > 66) h = 8; y.setY(i, h); y.setX(i, y.getX(i) + Math.sin(clock * .4 + i) * dt * .3); } y.needsUpdate = true; water.material.uniforms.t.value = clock * 1.1;
    water.visible = false; world.scale.y = -1; gl.setRenderTarget(mirror); gl.render(scene, cam); gl.setRenderTarget(null); world.scale.y = 1; water.visible = true; gl.render(scene, cam);
  }
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  const el = gl.domElement; el.setAttribute('aria-hidden', 'true'); size(); draw(0); if (gl.getContext().getError()) throw new Error('WebGL error');
  host.append(el); void el.offsetWidth; host.classList.add('is3d'); loop = runner(gl, host, draw, size);
  el.addEventListener('webglcontextlost', () => { loop.stop(); el.remove(); host.classList.remove('is3d'); });
}
