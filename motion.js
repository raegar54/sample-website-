// Some devices have animations turned off. The page then stays still and offers a Play button; one tap turns the movement on and is remembered here.
window.Motion = (() => {
  const Q = 'prefers-reduced-motion', real = window.matchMedia.bind(window), quiet = real(`(${Q}: reduce)`).matches, KEY = 'tour-play';
  let yes = window.name === KEY; try { yes = yes || localStorage.getItem(KEY) === 'yes'; } catch {}
  if (quiet && yes) { document.documentElement.classList.add('play'); window.matchMedia = q => q.includes(Q) ? { matches: false, media: q, addEventListener() {}, removeEventListener() {} } : real(q); }
  return { ask: quiet && !yes, allow() { try { localStorage.setItem(KEY, 'yes'); } catch {} window.name = KEY; location.reload(); } };
})();
