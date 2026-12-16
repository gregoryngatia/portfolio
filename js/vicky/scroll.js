// Pressing something glides the page on to what happens next, so a press and a scroll always tell the same story.
const SOFT = 0.18;
let stop = null;
export function glide(to, ms) {
  if (stop) stop();
  const from = scrollY, t0 = performance.now(); let raf = 0;
  const end = () => { cancelAnimationFrame(raf); ['wheel', 'touchstart', 'keydown'].forEach((n) => removeEventListener(n, end)); stop = null; };
  stop = end;
  ['wheel', 'touchstart', 'keydown'].forEach((n) => addEventListener(n, end, { passive: true }));
  const step = (t) => {
    const k = Math.min(1, (t - t0) / ms), e = (k < SOFT ? k * k / 2 / SOFT : k > 1 - SOFT ? 1 - SOFT - (1 - k) * (1 - k) / 2 / SOFT : k - SOFT / 2) / (1 - SOFT); // even, with soft ends
    scrollTo({ top: from + (to - from) * e, behavior: 'instant' });
    if (k < 1) raf = requestAnimationFrame(step); else end();
  };
  raf = requestAnimationFrame(step);
}
export const gliding = () => !!stop;
// what the hand feels (phones that can, after the first tap); the sound will hang on the same moments
export function buzz(ms) { if (navigator.vibrate) navigator.vibrate(ms); }
