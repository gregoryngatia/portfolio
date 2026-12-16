// The stage: where things are on the screen, her own layer, and a drawing layer behind the cards.
import { picture } from './clips.js';
export const root = document.documentElement, phone = root.dataset.tier === 'phone';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const part = (a, b, x) => clamp((x - a) / (b - a));
export const ease = (k) => k * k * (3 - 2 * k);
export const mix = (a, b, k) => a + (b - a) * k;
export const out = (k) => 1 - Math.pow(1 - k, 3);
export const spring = (k) => k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.exp(-6 * k) * Math.cos(9 * k);
export const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };

const back = el('canvas', 'v-back'), front = el('div', 'v-front'), canvas = el('canvas', 'v-her');
back.setAttribute('aria-hidden', 'true'); canvas.setAttribute('aria-hidden', 'true'); front.append(canvas);
const over = el('canvas', 'v-over'); over.setAttribute('aria-hidden', 'true'); front.append(over);
document.getElementById('gl').after(back); document.body.append(front);
export const fx = back.getContext('2d'), pen = canvas.getContext('2d'), props = front;
let dirty = false; const og = over.getContext('2d');
export const before = () => { if (!dirty) { dirty = true; og.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); } return og; }; // what is drawn here lies in front of her
export const S = { W: 0, H: 0, dpr: 1, y: 0, t: 0, dt: 0, rush: 1 }; // rush: how many times faster everything moves while the visitor flies down the page
const ghosts = [0, 1].map(() => { const c = el('canvas', 'v-her v-ghost'); front.prepend(c); return { c, g: c.getContext('2d'), at: null }; });

export function resize() {
  const w = innerWidth, h = innerHeight;
  if (phone && w === S.W && Math.abs(h - S.H) < S.H * 0.2) return false; // a phone's address bar coming and going is no new size
  S.W = w; S.H = h; S.dpr = Math.min(devicePixelRatio || 1, phone ? 2 : 1.5);
  for (const c of [back, over]) { c.width = Math.round(w * S.dpr); c.height = Math.round(h * S.dpr); }
  return true;
}
export function wipe() { fx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); fx.globalAlpha = 1; fx.clearRect(0, 0, S.W, S.H); if (dirty) { og.globalAlpha = 1; og.clearRect(0, 0, S.W, S.H); dirty = false; } }

// A view: the part of the screen a scene may use, seen by the same camera her clips were made with. One unit is about a third of her height.
const DIST = 9.82, TILT = 0.55 / 9.82, MID = 2.66;
export function view(box, zoom = 1, dx = 0, dz = 0) {
  return { U: Math.min(box.h / 6.06, box.w / 4.5) * zoom, cx: box.x + box.w / 2, cy: box.y + box.h / 2, dx, dz };
}
export function spot(v, x, y, z) { // a place in the scene, on the screen: [across, down, dots to a unit there]
  const X = x - v.dx - 0.0357 * y, Z = z - MID - v.dz, depth = DIST + y - TILT * Z, s = v.U * DIST / depth;
  return [v.cx + X * s, v.cy - (Z + TILT * y) * s, s];
}
// when she changes clip, the old picture fades out behind the new one for a moment, so a pose never snaps into the next
const was = el('canvas', 'v-her v-ghost'), wasPen = was.getContext('2d'), FADE = 130; front.prepend(was);
let left = null;
function leave(p, h, now) {
  if (left && left.next !== h.clip) {
    was.width = canvas.width; was.height = canvas.height; wasPen.drawImage(canvas, 0, 0);
    was.at = Math.hypot(h.x - left.h.x, h.y - left.h.y) < h.s && !h.fast ? { t: now, p: left.p, h: left.h, x: h.x, y: h.y } : null;
  }
  const a = was.at, k = a ? 1 - (now - a.t) / FADE : 0;
  if (k > 0) put(was, wasPen, a.p, { ...a.h, x: a.h.x + h.x - a.x, y: a.h.y + h.y - a.y }, k * (h.alpha === undefined ? 1 : h.alpha)); else { was.style.opacity = 0; was.at = null; }
  was.style.zIndex = h.over ? 3 : 1;
  left = { next: h.clip, p, h };
}
// her: which clip and picture, where her feet are on the screen, how many dots to her unit
let last = '';
function put(c, g, p, h, alpha) {
  const k = h.s / p.clip.unit, a = p.clip.at[p.i];
  c.style.transform = 'translate(' + (h.x - a[0] * k * (h.flip ? -1 : 1)) + 'px,' + (h.y - a[1] * k) + 'px)' + (h.rot ? ' translate(' + a[0] * k + 'px,' + (a[1] * k - h.s) + 'px) rotate(' + h.rot + 'rad) translate(' + -a[0] * k + 'px,' + (h.s - a[1] * k) + 'px)' : '') + ' scale(' + k * (h.flip ? -1 : 1) + ',' + k + ')';
  c.style.opacity = alpha;
}
const TINT = ['255,210,63', '255,79,160'];
export function drawHer(h, now) {
  const p = h && picture(h.clip, h.f, now);
  if (!p) { if (!h) { canvas.style.opacity = 0; last = ''; } ghosts.forEach((q) => { q.c.style.opacity = 0; q.at = null; }); was.style.opacity = 0; left = null; return !!h && last !== ''; }
  leave(p, h, now);
  const key = h.clip + p.i;
  if (key !== last) {
    if (canvas.width !== p.clip.w || canvas.height !== p.clip.h) { canvas.width = p.clip.w; canvas.height = p.clip.h; } else pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(p.bitmap, 0, 0); last = key;
  }
  put(canvas, pen, p, h, h.alpha === undefined ? 1 : h.alpha);
  canvas.style.zIndex = h.over ? 3 : 1;
  ghosts.forEach((q, i) => {
    if (!h.fast) { q.c.style.opacity = 0; return; }
    if (q.c.width !== p.clip.w || q.c.height !== p.clip.h) { q.c.width = p.clip.w; q.c.height = p.clip.h; } else q.g.clearRect(0, 0, q.c.width, q.c.height);
    q.g.globalCompositeOperation = 'source-over'; q.g.drawImage(p.bitmap, 0, 0); q.g.globalCompositeOperation = 'source-in'; q.g.fillStyle = 'rgb(' + TINT[i] + ')'; q.g.fillRect(0, 0, q.c.width, q.c.height);
    put(q.c, q.g, p, { ...h, x: h.x - h.s * 0.62 * (i + 1) * h.fast, y: h.y - h.s * 0.05 * (i + 1) }, (0.34 - 0.12 * i) * h.fast);
  });
  return true;
}
export const where = () => canvas.getBoundingClientRect();
// a screen of the tools, standing in the scene: w units wide, its own layout `base` dots wide
export function stand(e, v, x, y, z, w, base, o = {}) {
  const show = o.show === undefined ? 1 : o.show;
  if (show <= 0.001) { if (e.style.visibility !== 'hidden') e.style.visibility = 'hidden'; return; }
  const [px, py, s] = spot(v, x, y, z), k = w * s / base * (o.scale || 1);
  e.style.visibility = 'visible'; e.style.opacity = clamp(show * 2) * (o.fade === undefined ? 1 : o.fade);
  e.style.transform = 'translate(' + px + 'px,' + py + 'px) translate(-50%,-50%) perspective(1400px) scale(' + k * (0.6 + 0.4 * show) + ') rotateY(' + (o.ry || 0) + 'deg) rotate(' + (o.rz || 0) + 'deg)';
}
// the cars and other single pictures, drawn behind the cards
export function still(name, v, x, y, z, now, k = 1, alpha = 1) {
  const p = picture(name, 0, now); if (!p) return;
  const [px, py, s] = spot(v, x, y, z), q = s * k / p.clip.unit, a = p.clip.at[0];
  fx.globalAlpha = alpha; fx.drawImage(p.bitmap, px - a[0] * q, py - a[1] * q, p.clip.w * q, p.clip.h * q); fx.globalAlpha = 1;
}
const R = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export { R as rnd };
// lines of speed across the whole screen: run is how far we have come, in screens
export function speed(run, power, box, colours, len = 0.3) {
  if (power <= 0) return;
  fx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const d = 0.5 + R(i, 1), L = box.w * len * d, x = box.x + box.w * 1.3 - (((run * 1.6 * d + R(i, 2)) * (box.w * 1.6)) % (box.w * 1.6) + box.w * 1.6) % (box.w * 1.6), y = box.y + box.h * (0.06 + 0.88 * R(i, 3));
    fx.globalAlpha = power * (0.18 + 0.4 * R(i, 4)); fx.strokeStyle = colours[i % colours.length]; fx.lineWidth = 1.5 + 2.5 * R(i, 5);
    fx.beginPath(); fx.moveTo(x, y); fx.lineTo(x + L * power, y); fx.stroke();
  }
  fx.globalAlpha = 1;
}

// the page's pink tiles: a burst of them from a place. k: 0 to 1, how far they have flown
export function tiles(g, x, y, size, reach, k, n, seed, colours = ['#ff4fa0', '#ffa3cf', '#ffffff', '#ad2a78'], fall = 0) {
  if (k <= 0 || k >= 1) return;
  for (let i = 0; i < n; i++) {
    const a = R(i, seed) * 6.283, d = (0.25 + 0.75 * R(i, seed + 1)) * reach * out(k), q = size * (0.5 + R(i, seed + 2)) * (1 - 0.6 * k);
    g.save(); g.globalAlpha = clamp((1 - k) * 2.2); g.translate(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 + fall * k * k); g.rotate(a + k * 5 * (R(i, seed + 3) - 0.5)); g.fillStyle = colours[i % colours.length]; g.fillRect(-q / 2, -q / 2, q, q); g.restore();
  }
}
// into the suit at a, out of it at b: how far the flight between has got
export const suit = (k, a, b) => { burst(a, part(0.05, 0.22, k)); burst(b, part(0.88, 1, k)); return part(0.09, 0.93, k); };
// she flies from a to b in her pink suit, with the desktop app's own pictures: takes off, flies flat, brakes, lands. k: 0 to 1.
// on, off: she changes into the suit first, and out of it after (a burst of tiles covers each); between two flights in a row she keeps it on
const WEAR = 0.14, PINKS = ['#ff4fa0', '#ffa3cf', '#ffffff', '#e6ae3c'], LEGS = [[0, 0.16, 0, 6], [0.16, 0.34, 6, 17], [0.34, 0.56, 17, 21], [0.56, 0.74, 21, 28], [0.74, 1.001, 28, 42]]; // when, and which pictures: takeoff, lean, cruise, brake, landing
const burst = (o, k) => tiles(before(), o.x, o.y - 1.45 * o.s, o.s * 0.2, o.s * 1.9, k, 44, 9, PINKS);
export const fly = (k, a, b, lift = 1, tee = 'flyto_y', on = true, off = true) => {
  const own = tee.replace('flyto', 'idle'), q = part(on ? WEAR : 0, off ? 1 - WEAR : 1, k);
  if (on) burst(a, part(WEAR * 0.55, WEAR * 2.6, k)); if (off) burst(b, part(1 - WEAR * 1.5, 1, k));
  if (on && q <= 0 || off && q >= 1) return { clip: own, f: S.t * 8, ...(q <= 0 ? a : b), flip: false };
  const l = LEGS.find((x) => q < x[1]), m = ease(part(0.14, 0.74, q)), f = Math.floor(l[2] + (q - l[0]) / (l[1] - l[0]) * (l[3] - l[2]));
  return { clip: 'armour', f: b.air ? Math.min(f, 27) : f, x: mix(a.x, b.x, m), y: mix(a.y, b.y, m) - Math.sin(Math.PI * m) * lift * a.s * 0.7, s: mix(a.s, b.s, m), flip: b.x < a.x - 4 };
};
export const board = (html, cls, label) => { const e = el('div', 'v-board ' + cls, html); if (label) { e.setAttribute('role', 'group'); e.setAttribute('aria-label', label); } else e.setAttribute('aria-hidden', 'true'); front.append(e); return e; };

// a light hop to a place close by, in her own clothes: the push-off and the landing of a flight, upright in between. k 0 to 1
export function skip(k, a, b, clip) {
  const up = part(0.16, 0.8, k), x = ease(up), air = Math.sin(Math.PI * up), f = k < 0.5 ? mix(0, 4, part(0, 0.4, k)) : mix(13, 18, part(0.55, 1, k)), s = mix(a.s, b.s, x);
  return { clip, f, x: mix(a.x, b.x, x), y: mix(a.y, b.y, x) - air * s * 0.8, s };
}
