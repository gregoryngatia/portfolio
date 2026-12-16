// She waits by the request; Allow (or a scroll) sends her off with it, and her tee turns lavender on the way.
import { S, phone, el, props, part, ease, mix, speed, fx } from './stage.js';
import { path } from './path.js';
import { glide, buzz } from './scroll.js';
import { seat as pitSeat, lane } from './pitwall.js';
const GO = 0.04, TAKES = 0.133, RUNS = 0.24, SLOW = [0.66, 1.34], ARRIVES = 1.66; // in screens from the top of the page
const pill = el('div', 'v-pill', 'Allow'); pill.setAttribute('aria-hidden', 'true'); props.append(pill);
let panel, allow;
export const name = 'hero';
export function init(G) {
  panel = document.querySelector('.hero .panel'); allow = document.getElementById('allow');
  allow.addEventListener('click', (e) => { e.preventDefault(); buzz(20); glide(G.real(G.pit + 0.45 * S.H), 8200); });
}
export const until = (G) => G.pit - 0.15 * S.H;
export function play(G, y, now) {
  const a = y / S.H, r = panel.getBoundingClientRect(), W = S.W, H = S.H;
  const w = phone ? [W * 0.885, r.top + 3, 48] : [Math.min(r.right + Math.max(96, (W * 0.5 - r.right) * 0.5 + 60), W * 0.5), r.bottom + 34, 0.162 * H];
  w[1] = Math.max(w[1], w[2] * 3.4); // the card may leave before she does
  const pit = pitSeat(G), big = phone ? Math.min(0.215 * H, W * 0.46) : 0.235 * H, mid = W * (phone ? 0.36 : 0.5); // the Allow in her hand needs the right side
  const [x, yy, s] = path([[0, ...w], [GO + 0.06, ...w], [0.42, W * 0.46, H * 0.70, big * 0.72], [SLOW[0], mid, H * 0.75, big], [SLOW[1], mid, H * 0.75, big * 1.04], [ARRIVES, pit.x - (phone ? 0.25 : 0.1) * pit.s, pit.y, pit.s], [(G.pit - 0.15 * H) / H, pit.x, pit.y, pit.s]], a);
  lane(G, y, now);
  const run = S.t * 18, fast = part(RUNS, 0.36, a) * (1 - part(SLOW[0] - 0.12, SLOW[0], a)) + part(SLOW[1], SLOW[1] + 0.1, a) * (1 - part(ARRIVES - 0.1, ARRIVES + 0.1, a)) * 0.8;
  const strong = part(0.2, 0.4, a) * (1 - 0.75 * part(SLOW[0] - 0.1, SLOW[0], a) * (1 - part(SLOW[1], SLOW[1] + 0.08, a))) * (1 - part(ARRIVES, ARRIVES + 0.3, a));
  speed(S.t * mix(1.5, 0.12, part(SLOW[0] - 0.1, SLOW[0], a) * (1 - part(SLOW[1], SLOW[1] + 0.08, a))) + a * 1.2, strong, { x: 0, y: H * 0.08, w: W, h: H * 0.8 }, ['#ffd23f', '#ffffff', '#b9a3ff', '#ff4fa0']);
  // the Allow itself flies from the button to her hand
  const k = part(GO, TAKES, a), b = allow.getBoundingClientRect();
  if (k > 0 && k < 1) {
    const e = ease(k), hx = x - 0.46 * s, hy = yy - 1.36 * s;
    pill.style.visibility = 'visible';
    pill.style.transform = 'translate(' + mix(b.left + b.width / 2, hx, e) + 'px,' + (mix(b.top + b.height / 2, hy, e) - Math.sin(Math.PI * k) * H * 0.07) + 'px) rotate(' + -20 * e + 'deg) scale(' + mix(1, s * 0.5 / 92, e) + ')';
  } else pill.style.visibility = 'hidden';
  if (a < GO) return { clip: 'wait', f: S.t * 6, x, y: yy, s };
  if (a < RUNS) return { clip: 'grab', f: part(GO, RUNS, a) * 15, x, y: yy, s };
  if (a < SLOW[0]) return { clip: 'run_y', f: run, x, y: yy, s, fast };
  if (a < SLOW[1]) return { clip: 'change', f: part(SLOW[0], SLOW[1], a) * 25, x, y: yy, s };
  return { clip: 'run_l', f: run, x, y: yy, s, fast };
}
export function rest() { pill.style.visibility = 'hidden'; }
export const soon = ['grab', 'run_y', 'change', 'run_l'];
