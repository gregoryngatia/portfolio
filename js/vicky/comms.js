// VL Comms: up the steps of the real pipeline to "Ready", where a draft waits for a person. Approve it and the draft folds itself into a paper
// plane; she rides it through the eleven checks and out over the edge.
import { S, board, phone, part, ease, mix, out, spring, clamp, view, spot, stand, still, fx, before, speed, fly as flyTo, suit } from './stage.js';
import { glide, buzz } from './scroll.js';
import { path } from './path.js';
import { atLeast, legTime } from './pace.js';
const STEPS = [['15', 'Finding', '#1b4e50', '#f8edd2'], ['9', 'Qualified', '#20585a', '#f8edd2'], ['6', 'Ready', '#2e6668', '#f8edd2'], ['4', 'Contacted', '#d9ceb4', '#0a2523'], ['2', 'Talking', '#f8edd2', '#0a2523'], ['1', 'Won', '#ff6b01', '#0a2523']];
const CHECKS = ['Emergency stop', 'Channel on', 'Sender', 'Contact', 'Do not contact', 'Duplicates', 'Daily limit', 'Your approval', 'Quality', 'Consent', 'Sent once'];
const RISE = [-0.75, -0.2], HOPS = [-0.12, 0.3, 0.52, 0.84], SINK = [0.96, 1.24], DRAFT = [1.1, 1.4], OK = 2.12, FOLD = [2.24, 2.62], LEAP = [2.46, 2.78], RINGS = [2.7, 4.36], WSTEP = 0.7, SIZE = 0.78; // SIZE: a little smaller here, so there is room to fly
const draft = board('Email draft to review<h3>Runda Garden Centre</h3><s>Version 1</s><s>Awaiting Review</s><u>84</u><section><b>Message draft (email)</b><b>Subject</b>Online orders for Runda Garden Centre<b>Body text</b><i></i><i></i><i></i></section><section><b>Your decision</b><div><button type="button" class="go">Approve Version 1</button><button type="button">Edit draft</button></div><small>Nothing goes out until you approve it.</small></section>', 'v-draft', 'VL Comms demo: a draft waits for a person to approve it');
const [go, edit] = draft.querySelectorAll('button'), pills = CHECKS.map((c) => board(c, 'v-check'));
export const name = 'comms';
export const soon = ['dash_o', 'flyto_o', 'idle_o', 'reach_o', 'armour', 'surf_o', 'plane', 'fall'];
export const until = (G) => G.vl + 4.4 * S.H;
export function init(G) { [go, edit].forEach((b) => b.addEventListener('click', () => { buzz(20); glide(G.real(G.vl + 4.3 * S.H), 7000); })); G.vlSeat = () => { const [x, y, s] = spot(view(G.box.vl), stepX(0) + 0.12, -0.95, 0); return { x, y, s: s * SIZE }; }; }
const stepX = (k) => -1.75 + WSTEP * k, stepH = (k) => 0.62 + 0.5 * k;
function pipeline(v, rise, sink) {
  if (rise <= 0 || sink >= 1) return;
  STEPS.forEach(([n, label, colour, ink], k) => {
    const up = spring(clamp(rise * 2.2 - k * 0.24)) * (1 - ease(clamp(sink * 1.6 - k * 0.08))); if (up <= 0) return;
    const h = stepH(k) * up, [x0, y0, s] = spot(v, stepX(k) - WSTEP * 0.49, 0, h), [x1, yb] = spot(v, stepX(k) + WSTEP * 0.49, 0, 0), [tx, ty] = spot(v, stepX(k) - WSTEP * 0.49, 1.2, h);
    fx.fillStyle = colour; fx.beginPath(); fx.moveTo(x0, y0); fx.lineTo(tx, ty); fx.lineTo(tx + x1 - x0, ty); fx.lineTo(x1, y0); fx.fill(); fx.fillStyle = 'rgba(255,255,255,.16)'; fx.fill();
    fx.fillStyle = colour; fx.fillRect(x0, y0, x1 - x0, yb - y0);
    fx.fillStyle = ink; fx.globalAlpha = clamp(up * 2 - 1); fx.textBaseline = 'alphabetic'; fx.font = '700 ' + s * 0.27 + 'px Quicksand, sans-serif'; fx.fillText(n, x0 + s * 0.06, y0 + s * 0.31); fx.font = '600 ' + s * 0.125 + 'px Quicksand, sans-serif'; fx.fillText(label, x0 + s * 0.06, y0 + s * 0.48); fx.globalAlpha = 1;
  });
}
let room = { x: 0, y: 0, w: 0, h: 0 };
function ring(g, x, y, r, w, a, half) { // half: -1 the far side of it, 1 the near side
  g.save(); g.beginPath(); g.rect(room.x, room.y, room.w, room.h); g.clip(); // never over the card
  g.globalAlpha = a; g.strokeStyle = '#8fe0cf'; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, r * 0.52, r, 0.42, half < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, half < 0 ? Math.PI * 1.5 : Math.PI * 0.5); g.stroke(); g.restore();
}
// Round the room and back: up and away over the bars (smaller, as she gets further off), a turn at the far side, and down beside the draft
const WAYS = [[0, 0.1, 0, 6], [0.1, 0.22, 6, 17], [0.22, 0.45, 17, 0], [0.45, 0.52, 21, 27], [0.52, 0.57, 12, 17], [0.57, 0.76, 17, 0], [0.76, 0.86, 21, 28], [0.86, 1.001, 28, 42]]; // when, and which pictures; a 0: the cruise goes round
function round(k, a, z, b) {
  const q = suit(k, a, z); if (q <= 0 || q >= 1) return { clip: 'idle_o', f: S.t * 8, ...(q <= 0 ? a : z) };
  const at = (t, x, y, s) => [t, b.x + b.w * x, b.y + b.h * y, a.s * s], l = WAYS.find((w) => q < w[1]);
  const [x, y, s] = path([[0.09, a.x, a.y, a.s], at(0.2, phone ? 0.24 : 0.22, phone ? 0.62 : 0.6, 0.72), at(0.34, 0.55, phone ? 0.36 : 0.3, 0.52), at(0.46, 0.84, phone ? 0.34 : 0.27, 0.44), at(0.53, 0.86, phone ? 0.42 : 0.36, 0.44), at(0.66, 0.5, phone ? 0.5 : 0.47, 0.56), at(0.77, phone ? 0.26 : 0.24, phone ? 0.62 : 0.62, 0.78), [0.87, z.x, z.y, z.s]], q);
  return { clip: 'armour', f: l[3] ? Math.floor(l[2] + (q - l[0]) / (l[1] - l[0]) * (l[3] - l[2])) : 17 + Math.floor(S.t * 12) % 4, x, y, s, flip: q >= 0.49 };
}
export function play(G, y, now) {
  const H = S.H, p = (y - G.vl) / H, b = G.box.vl, v = view(b), ready = 2; room = b;
  pipeline(v, part(...RISE, p), part(...SINK, p));
  // the draft
  const up = spring(part(...DRAFT, p)), fold = part(...FOLD, p), ok = p >= OK, dx = mix(0.56, 0.2, fold), dz = mix(mix(1.2, 3.2, up), 2.2, fold);
  stand(draft, v, dx, 0.5, dz, phone ? 3.05 : 3.0, 300, { show: p < DRAFT[0] ? 0 : up * (1 - fold), rz: 1.5 - 40 * fold, ry: 70 * fold });
  draft.classList.toggle('live', p > DRAFT[1] && p < OK);
  if (ok !== go.hasAttribute('data-done')) { go.toggleAttribute('data-done', ok); go.textContent = ok ? 'Approved' : 'Approve Version 1'; }
  // the ride: rings come at us from the far upper right, she goes through each one
  const fly = part(...RINGS, p), bob = Math.sin(S.t * 1.7), wide = phone ? 1 : 1.12, away = part(4.12, 4.4, p), px = 0.05 + 0.1 * Math.sin(S.t * 0.9) + 0.3 * away, pz = 1.5 + 0.1 * bob + 0.5 * away, seat = spot(v, px, 0, pz), mid = [seat[0], seat[1] - 1.1 * seat[2]];
  if (p > LEAP[0] - 0.1) speed(S.t * 0.9, clamp(fly * 6) * 0.9, b, ['#f8edd2', '#8fe0cf', '#ff6b01'], 0.22);
  CHECKS.forEach((c, i) => {
    const d = (i + 0.7) - fly * 11.6, e = pills[i]; // how many rings away it still is; below 0 she has been through it
    if (fly <= 0 || d > 4.6 || d < -1.1) { e.style.visibility = 'hidden'; return; }
    const z = d >= 0 ? 1 / (1 + d * 0.62) : 1 - d * 1.5, far = [b.x + b.w * 0.86, b.y + b.h * 0.13], k = d >= 0 ? z : 1, x = mix(far[0], mid[0], k) - (d < 0 ? -d * b.w * 0.28 : 0), yy = mix(far[1], mid[1], k) + (d < 0 ? -d * b.h * 0.2 : 0);
    const r = 1.82 * seat[2] * z * wide, a = clamp(fly * 14) * (d >= 0 ? clamp((4.6 - d) * 1.2) : clamp(1 + d * 1.1)), w = Math.max(2.5, 0.085 * seat[2] * z), lit = clamp(1 - Math.abs(d + 0.25) * 1.5);
    ring(d < 0 ? before() : fx, x, yy, r, w, a, -1); ring(d < 0.5 ? before() : fx, x, yy, r, w, a, 1);
    const side = i % 2 ? 1 : -1, show = d > 1.2 ? 0 : d >= -0.75 ? clamp((1.2 - d) * 2.4) * clamp((d + 0.75) * 4) : 0, lx = clamp(b.x + b.w * (0.5 + side * 0.22), b.x + 92, b.x + b.w - 92), ly = mid[1] + (side > 0 ? -1.95 : 1.95) * seat[2] * 1.02;
    e.style.visibility = show > 0.01 ? 'visible' : 'hidden'; e.style.opacity = show; e.style.transform = 'translate(' + lx + 'px,' + clamp(ly, b.y + 26, b.y + b.h - 26) + 'px) translate(-50%,-50%) scale(' + (0.8 + 0.28 * lit) * (phone ? 0.82 : 1) + ')';
  });
  // her flight runs on its own clock once begun: the scroll says when, never a half-way pose
  const tour = atLeast('tour', 4.2, p >= HOPS[0] ? 1 : 0), lp = atLeast('leap', 1.9, p >= LEAP[0] + 0.04 && tour >= 1 ? 1 : 0);
  const plane = part(FOLD[0] + 0.18, FOLD[1] + 0.04, p);
  if (plane > 0) { const l = out(plane), x = mix(0.2, px, lp), z = mix(2.2, pz - 0.2, ease(lp)); still('plane', v, x, 0.1, z, now, l, clamp(plane * 3)); }

  const beside = (() => { const q = spot(v, -1.3, -0.6, 0); return { x: q[0], y: q[1], s: q[2] * SIZE }; })(), start = G.vlSeat();
  if (tour <= 0) return { clip: 'dash_o', f: S.t * 18, ...start };
  if (tour < 1) return round(tour, start, beside, b);
  if (lp <= 0) return { clip: 'reach_o', f: S.t * 7, ...beside };
  if (lp < 1) return flyTo(lp, beside, { x: seat[0], y: seat[1], s: seat[2] }, 0.5, 'flyto_o');
  return { clip: 'surf_o', f: S.t * 8, x: seat[0], y: seat[1], s: seat[2] };
}
export function leaves(G) { const v = view(G.box.vl), [x, y, s] = spot(v, 0.35, 0, 2.0); return { x, y, s }; }
export function rest() { [draft, ...pills].forEach((e) => { e.style.visibility = 'hidden'; }); draft.classList.remove('live'); }
