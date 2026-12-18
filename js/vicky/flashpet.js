// FlashPet: she is the demo. The suit breaks away, a seat of tiles builds itself, and she types along with whatever keys you press.
// A tab pops up, she asks, and then: off the seat, over in the air, and time stops while her pink tee turns orange.
import { S, board, phone, el, props, part, ease, mix, out, spring, clamp, view, spot, stand, still, tiles, fx, before, rnd } from './stage.js';
import { info } from './clips.js';
import { path } from './path.js';
import { glide, buzz } from './scroll.js';
import { skipped } from './film.js';
export const FROM = -0.85;
const drop = () => S.H * (phone && skipped() ? 0.06 : 0.34); // how high above her seat she begins; flown to on a phone, low enough to be seen whole
const OFF = [FROM, -0.16], SEAT = [-0.16, 0.2], SITS = [-0.04, 0.34], TAB = [1.06, 1.34], TURNS = [1.16, 1.36], ASKS = [1.32, 1.5], YES = 2.06, FLIP = [2.12, 3.1], ROOM = [0.98, 1.3];
const tab = board('', 'v-tab'), ask = board('Close this one?<div><button type="button" class="yes">Yes</button><button type="button">Not now</button></div>', 'v-ask', 'FlashPet demo: she asks before closing a distracting tab');
const [yes, later] = ask.querySelectorAll('button'), keys = ['H', 'E', 'Y'].map((c) => { const k = el('div', 'v-key', c); k.setAttribute('aria-hidden', 'true'); props.append(k); return { e: k, hit: -9 }; });
let spare = false, next = 0, here = false;
export const name = 'flashpet';
export const soon = ['unsuit_p', 'sit_p', 'type_p', 'ask_p', 'asks_p', 'flip', 'dash_o', 'seat'];
export const until = (G) => G.vl - 0.42 * S.H;
export function init(G) {
  G.flashDoor = () => { const [x, y, s] = spot(view(G.box.flashpet, phone ? 1.26 : 1.2, 0, -0.62), 0, -0.2, 0); return { x, y: y - drop(), s }; }; // where she bursts out of her suit
  yes.addEventListener('click', () => { spare = false; buzz(20); glide(G.real(G.flash + 3.12 * S.H), 4200); });
  later.addEventListener('click', () => { spare = true; buzz(12); glide(G.real(G.flash + 3.12 * S.H), 4200); });
  // the keys you press show up beside her: only here, only letters, and nothing is kept
  addEventListener('keydown', (e) => {
    if (!here || e.key.length !== 1 || e.metaKey || e.ctrlKey || e.altKey || !/\S/.test(e.key) || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    const k = keys[next++ % keys.length]; k.e.textContent = e.key.toUpperCase(); k.hit = S.t;
  });
}
export function play(G, y, now) {
  const H = S.H, W = S.W, p = (y - G.flash) / H, b = G.box.flashpet, r = ease(part(...ROOM, p)) * (1 - ease(part(FLIP[0], FLIP[0] + 0.3, p)));
  const v = view(b, mix(phone ? 1.26 : 1.2, 1, r), 0, mix(-0.62, -0.1, r)), X = mix(0, -0.82, r);
  here = p > 0.3 && p < ROOM[0];
  // the seat: tile by tile from the floor up, and to pieces when she leaves it
  const built = part(...SEAT, p), gone = part(FLIP[0] + 0.1, FLIP[0] + 0.55, p), c = info('seat');
  if (built > 0 && c) {
    const [x, yy, s] = spot(v, X, 0.1, 0), q = 0.19 * s;
    if (built >= 1 && gone <= 0) still('seat', v, X, 0, 0, now);
    else for (let i = 0; i < 30; i++) {
      const a = i % 6, h = Math.floor(i / 6), k = out(clamp(built * 2.4 - h * 0.28 - rnd(i, 8) * 0.2)), z = gone * (1 + rnd(i, 4)); if (k <= 0 || z >= 1.6) continue;
      const tx = x + (a - 2.5) * q + (1 - k) * (rnd(i, 1) - 0.5) * 5 * s + z * (rnd(i, 1) - 0.5) * 3 * s, ty = yy - (h + 0.5) * q - (1 - k) * (0.6 + rnd(i, 2)) * 3 * s - Math.sin(Math.min(1, z) * 2.6) * s * rnd(i, 2) + z * z * s * 2.4;
      fx.save(); fx.globalAlpha = clamp(k * 3) * clamp((1.6 - z) * 2); fx.translate(tx, ty); fx.rotate((1 - k) * 5 * (rnd(i, 3) - 0.5) + z * 6 * (rnd(i, 3) - 0.5)); fx.fillStyle = ['#ff4fa0', '#ffa3cf', '#ffffff', '#ad2a78'][Math.floor(rnd(i, 5) * 4)]; fx.fillRect(-q * 0.48, -q * 0.48, q * 0.96, q * 0.96); fx.restore();
    }
  }
  // keys in the air
  const typing = part(0.34, 0.46, p) * (1 - part(0.96, 1.08, p));
  keys.forEach((k, i) => {
    if (typing <= 0) { k.e.style.visibility = 'hidden'; return; }
    const [kx, ky, kz, kr] = [[-1.28, -0.3, 1.0, -12], [1.36, -0.3, 1.32, 12], [-1.34, -0.3, 2.72, 9]][i], f = Math.sin(S.t * 1.6 + i * 2), [sx, sy, s] = spot(v, kx, ky, kz + 0.07 * f);
    const tap = Math.max(0, 1 - (S.t - k.hit) * 3.5, 1 - ((S.t * 1.3 + i * 0.77) % 2.3) * 3.5);
    k.e.style.visibility = 'visible'; k.e.style.opacity = clamp(typing * 3 - i * 0.5); k.e.style.transform = 'translate(' + sx + 'px,' + (sy + tap * 6) + 'px) rotate(' + (kr + 3 * f) + 'deg) scale(' + s * 0.5 / 72 * (0.5 + 0.5 * spring(clamp(typing * 2 - i * 0.3))) * (1 - 0.1 * tap) + ')';
  });
  // the tab, her question, and what becomes of it
  const come = spring(part(...TAB, p)), pop = part(YES, YES + 0.5, p), shut = spare ? 1 - ease(part(YES, YES + 0.3, p)) : p < YES ? 1 : 0;
  stand(tab, v, 0.46 + (1 - come) * 3 + (spare ? (1 - shut) * 4 : 0), 0.5, 4.42, 2.55, 380, { show: come * (p < YES + 0.5 ? shut : 0), rz: 3 + 10 * (1 - come) });
  if (!spare && pop > 0) { const [tx, ty, s] = spot(v, 0.46, 0.5, 4.42); tiles(fx, tx, ty, s * 0.24, s * 2.6, pop, 46, 11, ['#3d2f8f', '#ffffff', '#ff4fa0', '#ffc05a'], s * 1.2); }
  stand(ask, v, 1.0, -0.4, 2.42, 1.9, 226, { show: spring(part(...ASKS, p)) * (1 - part(YES, YES + 0.12, p)), rz: -2 });
  ask.classList.toggle('live', p > ASKS[1] && p < YES);

  const home = spot(v, X, -0.2, 0), vl = { x: phone ? W * 0.3 : G.box.vl.x + G.box.vl.w * 0.2 };
  let at = { x: home[0], y: home[1], s: home[2] };
  if (p < SEAT[1]) { const d = part(FROM, -0.5, p); at.y -= (1 - out(d)) * drop(); }
  if (p < OFF[1]) { // her suit leaves as tiles
    const k = part(OFF[0] + 0.28, OFF[1] + 0.1, p); tiles(before(), at.x, at.y - 1.5 * at.s, at.s * 0.11, at.s * 2.1, k, 44, 3); return { clip: 'unsuit_p', f: part(...OFF, p) * 27, ...at };
  }
  if (p < SITS[1]) return { clip: 'sit_p', f: part(...SITS, p) * 15, ...at };
  if (p < TURNS[0]) return { clip: 'type_p', f: S.t * 11, ...at };
  if (p < TURNS[1]) return { clip: 'ask_p', f: part(...TURNS, p) * 8, ...at };
  if (p < FLIP[0]) return { clip: 'asks_p', f: S.t * 8, ...at };
  // over in the air: quick, then time stops, then quick again
  const k = part(...FLIP, p), f = k < 0.22 ? k / 0.22 * 11 : k < 0.78 ? 11 + (k - 0.22) / 0.56 * 15 : 26 + (k - 0.78) / 0.22 * 10, hang = ease(part(0.1, 0.3, k)) * (1 - ease(part(0.76, 0.96, k)));
  const run = [W * 0.5, H * (phone ? 0.5 : 0.8), home[2]], end = G.vlSeat();
  const go = path([[FLIP[0], at.x, at.y, at.s], [FLIP[1], b.x + b.w * 0.5, at.y, at.s], [3.5, b.x + b.w * 0.55, at.y, at.s], [(G.vl - G.flash) / H - 0.42, end.x, end.y, end.s]], p);
  const big = 1 + 0.2 * hang; at = { x: go[0] - 0.25 * hang * go[2] + (phone ? 0.24 * W * ease(part(0.48, 0.72, k)) * (1 - ease(part(0.8, 1, k))) : 0), y: go[1] + hang * go[2] * (phone ? 0.72 : 0.9), s: go[2] * big };
  if (hang > 0) for (let i = 0; i < 46; i++) { // the pieces hang there
    const a = rnd(i, 21) * 6.283, d = (0.5 + rnd(i, 22) * 2.3) * at.s * 1.25 * (0.7 + 0.3 * hang), q = at.s * (0.06 + 0.12 * rnd(i, 23)); fx.save(); fx.globalAlpha = hang * 0.95; fx.translate(at.x + Math.cos(a) * d, at.y - 2.1 * at.s + Math.sin(a) * d * 0.9); fx.rotate(a * 3 + S.t * 0.15 * (rnd(i, 24) - 0.5) + k); fx.fillStyle = ['#ff4fa0', '#ffffff', '#ff6b01', '#ffa3cf'][i % 4]; fx.fillRect(-q / 2, -q / 2, q, q); fx.restore();
  }
  if (p < FLIP[1]) return { clip: 'flip', f, ...at };
  return { clip: 'dash_o', f: S.t * 18, ...at, fast: 0.8 * part(FLIP[1], FLIP[1] + 0.15, p) * (1 - part(4.1, 4.2, p)) };
}
export function rest() { here = false; [tab, ask].forEach((e) => { e.style.visibility = 'hidden'; }); ask.classList.remove('live'); keys.forEach((k) => { k.e.style.visibility = 'hidden'; }); }
