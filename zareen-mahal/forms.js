// Shapes and helpers shared by the 3D table (scene.js) and the 3D hall (hall.js)
import * as T from './vendor/three.js';
export const GARNET = '#4a0a24', GOLD = '#ffb340', ROSE = '#f3dcd6', INK = '#2a0a15';
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);
export const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Could not load ' + src.slice(0, 60))); i.src = src; });

// The palace arch, w wide and h high, standing on y = 0. Pass a Path to cut it out of a wall.
export function archShape(w, h, s = new T.Shape(), y0 = 0) {
  const x = v => (v - .5) * w, y = v => y0 + (1 - v) * h;
  s.moveTo(x(0), y(1)); s.lineTo(x(0), y(.34));
  for (const [a, b, c, d] of [[0, .22, .1, .215], [.105, .115, .25, .11], [.29, .035, .5, 0], [.71, .035, .75, .11], [.895, .115, .9, .215], [1, .22, 1, .34]]) s.quadraticCurveTo(x(a), y(b), x(c), y(d));
  s.lineTo(x(1), y(1)); s.closePath();
  return s;
}
// A flat shape whose texture covers it exactly
export function face(shape, w, h, y0) {
  const g = new T.ShapeGeometry(shape, 24), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, (p.getY(i) - y0) / h);
  return g;
}
// Runs draw(now) only while the box is on screen, and lowers the resolution on slow devices
export function runner(gl, box, draw, resize) {
  let on = false, raf = 0, frames = 0, since = 0, eased = false, seen = false;
  const tick = now => {
    draw(now);
    if (!on) return;
    if (!eased && ++frames === 60) { if (performance.now() - since > 2400) { eased = true; gl.setPixelRatio(1); resize(); } frames = 0; since = performance.now(); }
    raf = requestAnimationFrame(tick);
  };
  const check = () => { const go = seen && !document.hidden; if (go === on) return; on = go; cancelAnimationFrame(raf); if (on) { since = performance.now(); frames = 0; raf = requestAnimationFrame(tick); } };
  new ResizeObserver(resize).observe(box);
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; check(); }).observe(box);
  document.addEventListener('visibilitychange', check);
  return { get on() { return on; }, stop() { on = false; seen = false; cancelAnimationFrame(raf); } };
}
