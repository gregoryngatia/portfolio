// From the plane to the last line of the page: she falls, lands so hard the reels jump out, shows them, deals the project cards,
// takes the Process cards like steps, and sits down at the contact form to type.
import { S, view, still, phone, part, ease, mix, out, spring, clamp, tiles, before, speed, fx, fly, skip } from './stage.js';
import { buzz } from './scroll.js';
import { atLeast, legTime } from './pace.js';
import { leaves } from './comms.js';
const $ = (q) => document.querySelector(q), all = (q) => [...document.querySelectorAll(q)];
const prod = $('.production'), deck = $('.deck'), reels = all('.reel'), led = $('.ledger'), sheet = $('.ledger .sheet'), row = $('.ledger ul'), cards = all('.ledger li'), proc = $('.process'), steps = all('.process ol li'), ol = $('.process ol'), con = $('.contact .sheet'), sign = $('footer .sign');
const LANDS = 0.1, rect = (e) => e.getBoundingClientRect();
export const name = 'studio';
export const soon = ['fall', 'armour', 'idle_b', 'hover_b', 'plane', 'punch', 'show_in', 'show_b', 'throw_b', 'throw_c', 'throw_y', 'idle_y', 'hover_y', 'cheer_y', 'done_y', 'sit_y', 'type_y'];
export const until = () => Infinity;
let woken = false;
export function init() { if (phone) led.style.overflowX = proc.style.overflowX = 'clip'; } // a card pushed sideways must not make the page wider: phones zoom out when it does
let hit = false, tossed = -1, gate = 1;
function reelGate(g) { // desktop: the reels stay piled until she hits the ground, then jump out (main.js reads __reelGate; unset = no wait)
  g = phone ? 1 : g; if (g === gate) return; gate = g; window.__reelGate = g >= 1 ? undefined : g; dispatchEvent(new Event('reelgate'));
}
const big = () => (phone ? 0.058 * S.H : Math.min(0.074 * S.H, S.W * 0.05));   // her size on the page's own cards
function jolt(k) { // the whole deck jumps when she lands, and settles
  const j = k > 0 && k < 1 ? Math.exp(-5 * k) * Math.sin(k * 26) : 0;
  deck.style.translate = j ? '0 ' + -j * S.H * 0.05 + 'px' : ''; reels.forEach((r, i) => { r.style.rotate = j ? j * (i % 2 ? 5 : -5) + 'deg' : ''; });
}
function fallThere(G, a) { // between the plane and the floor the camera falls with her
  const from = leaves(G), to = shelf(), k = ease(a), s = mix(from.s, to.s * 1.25, k) * (1 + 0.35 * Math.sin(Math.PI * a)); return { x: mix(from.x, to.x, k), y: mix(from.y, to.y, ease(part(0.25, 1, a))) - Math.sin(Math.PI * a) * S.H * 0.04, s };
}
function shelf() { // a phone: in front of the deck, left of the reel that is lit. A desktop: on the ring of reels, out to the left of the heading so no words are behind her
  const w = reels[0].offsetWidth;
  if (phone) { // below the lit reel, so no caption is behind her: her hair (3 sizes above her feet) stops at the reel's foot, and she shrinks if the room is short
    const d = rect(deck), foot = d.top + d.height / 2 + w * 8 / 9 + 6, sz = clamp((S.H - 14 - foot) / 3.05, 0.04 * S.H, 0.08 * S.H); return { x: S.W * 0.125, y: Math.min(S.H - 14, foot + sz * 3.05), s: sz };
  }
  const s = 0.072 * S.H, d = rect(deck), cx = d.left + d.width / 2, gap = w * 1.08, words = textBox();
  const x = Math.max(s * 1.2, Math.min(words.left - s * 1.15, cx - gap * 0.9)), off = Math.abs(x - cx) / gap; // where the fan has fully dealt out
  const h = w * 16 / 9 * (1 - Math.min(0.12, off * 0.04));
  return inView({ x, y: d.top + d.height / 2 + off * 14 - h / 2 + 10, s });
}
let words0 = null, wordsAt = -1;
function textBox() { // the heading and the line under it, measured by their letters, not their boxes
  if (wordsAt === S.W && words0) return words0;
  const r = document.createRange(); let left = Infinity;
  for (const e of prod.querySelectorAll('h2, .lead')) { r.selectNodeContents(e); for (const b of r.getClientRects()) left = Math.min(left, b.left); }
  wordsAt = S.W; words0 = { left: left === Infinity ? S.W * 0.3 : left }; return words0;
}
// the cards: each one leaves her hand and drops into its place
function deal() {
  const top = rect(row).top, H = S.H, from = 0.9, each = 0.1, list = []; let last = -1;
  cards.forEach((c, i) => { const k = i && list[i - 1] < 0.8 ? atLeast('card' + i, 0.3, 0, rect(row).bottom) : atLeast('card' + i, 0.75, part(0, 1, (from - top / H - i * each) / 0.2), rect(row).bottom); list.push(k); if (k > 0) last = i; });
  const busy = list.some((k) => k < 1) && top < H * 1.6; row.style.overflow = phone && busy && row.scrollLeft === 0 ? 'visible' : '';
  return { list, last, busy };
}
function place(d, hand) {
  cards.forEach((c, i) => {
    const k = d.list[i];
    if (k >= 1 || !d.busy) { c.style.translate = c.style.rotate = c.style.scale = c.style.visibility = ''; return; }
    if (k <= 0) { c.style.visibility = 'hidden'; return; }
    c.style.translate = ''; const r = rect(c), e = out(k), cx = r.left + r.width / 2, cy = r.top + r.height / 2; // its own place, read without our push
    c.style.visibility = ''; c.style.translate = (hand.x - cx) * (1 - e) + 'px ' + ((hand.y - cy) * (1 - e) - Math.sin(Math.PI * e) * S.H * 0.1) + 'px'; c.style.rotate = (1 - e) * (i % 2 ? 200 : -200) + 'deg'; c.style.scale = 0.12 + 0.88 * e;
  });
}
const hop = fly; // every move between places is a flight now
// She leaves a ledge before it scrolls away: 0 while `from` is below `go`, 1 once `to` has come up to `there` (all heights on the screen)
const leap = (from, go, to, there) => { const past = go - from, left = to - there; return past <= 0 ? 0 : left <= 0 ? 1 : past / (past + left); };
const due = (v, to) => (v > 0 && to < 0.9 * S.H ? 1 : 0); // time to fly: the ledge is leaving and the next place is on the screen
const inView = (o) => { const y = clamp(o.y, o.s * 3.4, S.H * 0.97); return y === o.y ? o : { ...o, y, air: true }; }; // kept on the screen; air: nothing under her there
const REST = /^(done|idle|show)_([by])$/, LOOSE = ['fall', 'punch', 'sit_y', 'type_y'];
// she never leaves the screen; where her place is off it she waits in view, hovering
export function play(G, y, now) { const h = scene(G, y, now); if (!h || LOOSE.includes(h.clip)) return h; const v = inView(h), m = v.air && REST.exec(h.clip); return m ? { ...v, clip: 'hover_' + m[2], f: S.t * 8 } : v; }
function scene(G, y, now) {
  const H = S.H, W = S.W, p = (y - G.prod) / H, s = big();
  if (!woken) { woken = true; cards.forEach((c) => { const i = c.querySelector('img'); i.loading = 'eager'; i.decode().catch(() => {}); }); } // the cards' pictures are ready before she deals them
  const a = atLeast('fall', 1.5, part(-1.0, LANDS, p), rect(deck).bottom), down = a >= 1 ? atLeast('land', 2, part(LANDS, LANDS + 0.5, p), rect(deck).bottom) : atLeast('land', 0.01, 0);
  if (a < 1) { // ---- falling
    reelGate(0); jolt(0); hit = false; const at = fallThere(G, a); speed(0, 0, { x: 0, y: 0, w: W, h: H }, ['#fff']);
    const g = fx; for (let i = 0; i < 22; i++) { const x = W * ((i * 0.618) % 1), L = H * (0.1 + 0.18 * ((i * 0.37) % 1)), yy = H * 1.2 - ((S.t * 1.9 + i * 0.173 + a * 2) % 1.5) * H; g.globalAlpha = 0.4 * Math.sin(Math.PI * clamp(a * 1.1)); g.strokeStyle = ['#ffffff', '#2fb4ff', '#ff6b01'][i % 3]; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, yy); g.lineTo(x, yy + L); g.stroke(); } g.globalAlpha = 1;
    if (a < 0.5) { const v = view(G.box.vl); still('plane', v, 0.35 + a * 6, 0.1, 1.8 + a * 7, now); } // the plane flies on without her
    return { clip: 'fall', f: a * 33, ...at };
  }
  // ---- the landing, and the reels
  const floor = shelf(), sh = rect(sheet), edge = { x: phone ? W * 0.2 : sh.left + sh.width * 0.16, y: sh.top + 2, s: s * 1.12 }, q = atLeast('show', 0.5, part(LANDS + 0.5, LANDS + 0.66, p)), hold = !phone && (down < 1 || q < 1), leave = atLeast('leave', 1.9, hold ? 0 : due(leap(floor.y, (phone ? 0.62 : 0.3) * H, edge.y, 0.84 * H), edge.y), edge.y), d = deal(), hand = { x: edge.x + edge.s * 0.7, y: edge.y - edge.s * 1.5 };
  place(d, hand); reelGate(leave > 0 ? 1 : part(0.1, 0.5, down));
  if (leave <= 0) {
    const k = down, w = part(0, 0.68, k); jolt(part(0.04, 0.84, k)); if (!hit && k > 0.04 && k < 0.4) { hit = true; buzz([40, 30, 20]); }
    if (w > 0 && w < 1) { const g = before(); g.globalAlpha = (1 - w) * 0.9; g.strokeStyle = '#bfe9ff'; g.lineWidth = 8 * (1 - w) + 1; for (const q of [1, 0.62]) { g.beginPath(); g.ellipse(floor.x, floor.y, floor.s * 5 * out(w) * q, floor.s * 1.25 * out(w) * q, 0, 0, 7); g.stroke(); } g.globalAlpha = 1; }
    if (k < 1) { tiles(before(), floor.x, floor.y - 1.5 * floor.s, floor.s * 0.11, floor.s * 2.1, part(0.4, 1, k), 40, 5, ['#ff4fa0', '#ffffff', '#2fb4ff', '#ffa3cf']); return { clip: 'punch', f: k * 27, ...floor, s: floor.s * mix(1.25, 1, ease(part(0.2, 0.8, k))) }; }
    return q < 1 ? { clip: 'show_in', f: q * 7, ...floor } : { clip: 'show_b', f: S.t * 8, ...floor };
  }
  jolt(0);
  if (leave < 1) return { ...hop(leave, inView(floor), inView(edge), 1.2, 'flyto_b') };
  // ---- the projects: she stands on the sheet's edge and deals them; the second throw turns her tee yellow
  const cardY = (i) => (phone ? rect(row).top + 8 : rect(cards[i]).top + 2), onCard = (i) => ({ x: phone ? W * 0.86 : rect(cards[i]).left + rect(cards[i]).width / 2, y: cardY(i), s });
  const i = d.last, dealt = i === cards.length - 1 && d.list[i] >= 1, ps = rect(proc.querySelector('.sheet')), top = { x: phone ? W * 0.8 : ps.right - ps.width * 0.13, y: ps.top + 2, s: phone ? s * 1.05 : Math.min(0.12 * H, 0.085 * W) };
  if (!dealt) {
    atLeast('walk', 0.01, 0); atLeast('over', 0.01, 0); // she sets off from here, not from wherever the page has got to
    if (i < 0) return { clip: 'show_b', f: S.t * 8, ...inView(edge) };
    const k = d.list[i]; if (i !== tossed) { tossed = i; buzz(10); }
    return i ? { clip: i === 1 ? 'throw_c' : 'throw_y', f: k * 15, ...inView(edge) } : { clip: 'throw_b', f: 4 + k * 11, ...inView(edge) };
  }
  // ---- along the tops of the cards as they go up the screen
  const spots = (phone ? [0] : [0, cards.length - 1]).map(onCard); // only where the heading is not behind her
  if (!phone) spots.push(top); // then down into the open stretch between the sheets, big, and onto the next sheet's edge as it comes up
  const all_ = [edge, ...spots], first = spots[0].y, n1 = all_.length - 1, wantW = Math.ceil(part(phone ? 0.42 * H : 0.5 * H, 0.2 * H, first) * n1 - 0.001), walk = atLeast('walk', legTime('walk', wantW, 1.5), wantW, rect(row).bottom), l = Math.min(n1 - 1, Math.floor(walk));
  const over = atLeast('over', 1.8, due(leap(spots[n1 - 1].y, 0.2 * H, top.y, 0.9 * H), top.y), top.y);
  if (walk <= 0) return { clip: 'done_y', f: S.t * 8, ...inView(edge) };
  if (walk < n1) return hop(walk - l, inView(all_[l]), inView(all_[l + 1]), phone ? 1 : 0.5 + l * 1.5, 'flyto_y', l === 0, l === n1 - 1);
  if (!phone) return process(H, W, s, top);
  if (over <= 0) return { clip: 'done_y', f: S.t * 8, ...inView(all_[n1]) };
  if (over < 1) return hop(over, inView(all_[n1]), top, 0.8);
  return process(H, W, s, top);
}
// ---- Process: the four cards are her steps. They come in as a staircase and settle into their places as she takes them; then the form
function process(H, W, s, top) {
  const oy = rect(ol).top, climb = atLeast('climb', 1.5, part(0.84 * H, 0.36 * H, oy), rect(ol).bottom), ct = rect(con), small = phone ? 0.045 * H : s, n = steps.length;
  steps.forEach((c, i) => { // pushed out of place, then home
    c.style.translate = ''; const q = 1 - ease(phone ? part(0.96 * H, 0.64 * H, rect(c).top) : part(0.74, 1, climb)); c.style.translate = q > 0.001 ? (phone ? q * (i % 2 ? -1 : 1) * W * 0.16 + 'px' : '0 ' + q * (n - 1 - i) * H * 0.06 + 'px') : '';
  });
  // on a phone she stands beside the number, where a card is empty; on a desktop on the card's top edge
  const tops = steps.map((c) => { const r = rect(c); return { x: phone ? W * 0.78 : r.right - s * 0.6, y: r.top + (phone ? 76 : 2), s: small }; });
  let at;
  if (phone) {
    const legs = [top, ...tops]; let i = 0, k = 0; while (i < n && (k = atLeast('leg' + i, 0.9, due(leap(legs[i].y, i ? 0.36 * H : 0.3 * H, legs[i + 1].y, 0.56 * H), legs[i + 1].y), legs[i + 1].y)) >= 1) i++;
    at = i < n && k > 0 ? skip(k, inView(legs[i]), inView(legs[i + 1]), 'flyto_y') : { clip: 'done_y', f: S.t * 8, ...inView(legs[i]) };
  } else {
    const stops = [tops[n - 1]], m = stops.length, wantS = Math.ceil(part(0.06, 0.74, climb) * m - 0.001), a = atLeast('steps', legTime('steps', wantS, 0.9), wantS, rect(ol).bottom), i = Math.min(m - 1, Math.floor(a)), c = atLeast('cheerY', 1.1, a >= m && climb > 0.8 ? 1 : 0);
    at = a <= 0 ? { clip: 'done_y', f: S.t * 8, ...top } : a < m ? skip(a - i, i ? stops[i - 1] : top, stops[i], 'flyto_y') : c < 1 ? { clip: 'idle_y', f: S.t * 8, ...tops[n - 1] } : { clip: 'done_y', f: S.t * 8, ...tops[n - 1] };
  }
  const seat = phone ? { x: W * 0.8, y: ct.top + 4, s: 0.066 * H } : { x: ct.left * 0.74, y: Math.min(H * 0.88, ct.bottom - 8), s: Math.min(0.16 * H, ct.left * 0.2) };
  const near = atLeast('near', 2.6, due(leap(tops[n - 1].y, phone ? 0.3 * H : 0.24 * H, ct.top, phone ? 0.66 * H : 0.34 * H), ct.top), ct.bottom);
  if (near <= 0) return inView(at);
  const start = inView({ ...tops[n - 1] });
  if (near < 0.7) return hop(near / 0.7, start, inView(seat), 1.2);
  if (near < 1) return { clip: 'sit_y', f: part(0.7, 1, near) * 13, ...inView(seat) };
  // a small phone: the form's top edge leaves the screen before the page ends, so she comes down beside the signature
  const b = rect(sign).bottom, last = { x: W * 0.87, y: b, s: 0.055 * H }, down = phone ? atLeast('down', 1.8, due(leap(seat.y, 2.5 * seat.s, b, 0.95 * H), b - 0.1 * H), b) : 0;
  if (down > 0 && down < 1) return hop(down, inView(seat), last, 0.6);
  return { clip: 'type_y', f: S.t * 11, ...(down >= 1 ? last : seat) };
}
export function rest() { reelGate(1); jolt(0); deck.style.translate = ''; cards.concat(steps).forEach((c) => { c.style.translate = c.style.rotate = c.style.scale = c.style.visibility = ''; }); row.style.overflow = ''; }
