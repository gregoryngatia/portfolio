// How long her moments last. The page is longer than her story where a shot deserves time (K screens of scrolling for one screen of story; under 1, a wait is cut short),
// and a hard flick never plays it faster than `most` (screens of story a second): she carries on at that pace until she has caught up.
import { S, root, clamp } from './stage.js';
// per section: [from, to, K, most], in screens from its top
const SHOTS = {
  hero: [[0, 0.26, 1.4, 0.24], [0.26, 0.6, 1.1, 0.5], [0.6, 1.4, 1.25, 0.42]],
  pit: [[-0.3, 0.2, 1, 0.36], [0.2, 0.78, 0.4, 1.1], [0.78, 1.3, 1, 0.5], [1.3, 1.78, 0.5, 1], [1.78, 2.4, 0.9, 0.55], [2.4, 3.05, 1.35, 0.42], [3.05, 3.5, 0.6, 0.8]],
  flash: [[0, 0.4, 1.1, 0.5], [0.4, 1.02, 0.45, 1.1], [1.02, 1.5, 0.9, 0.55], [1.5, 2.04, 0.4, 1.1], [2.04, 3.1, 1.35, 0.42]],
  vl: [[0, 0.95, 0.9, 0.5], [0.95, 1.45, 0.9, 0.5], [1.45, 2.1, 0.45, 1.1], [2.1, 2.7, 0.9, 0.5], [2.7, 4.3, 1.3, 0.42]],
};
const LAG = 2.4, EDGE = 1.5; // how far she may fall behind, in screens, and how soon before a section's end she must be back
const RUSHING = [1.8, 5.5], RUSH = 7, CALMS = 0.972; // the scroll speed (screens a second) where hurrying starts and where it is full; how many times faster that is; what is left of it each frame after
let before = null;
export function hurry(y) { // a calm scroll gets her own pace; a flick speeds everything up, and for a moment after, so she is there when the page stops
  const v = before === null ? 0 : Math.abs(y - before) / S.H / Math.max(0.5, S.dt) * 60; before = y;
  S.rush = Math.max(1 + (RUSH - 1) * clamp((v - RUSHING[0]) / (RUSHING[1] - RUSHING[0])), 1 + (S.rush - 1) * Math.pow(CALMS, S.dt));
}
const extra = (id) => SHOTS[id].reduce((n, [a, b, k]) => n + (b - a) * (k - 1), 0);
let zones = [], groups = [];
export function lengthen() { for (const id in SHOTS) root.style.setProperty('--more-' + id, extra(id) * 100 + 'svh'); }
export function survey(tops) { // tops: where each section really starts on the page
  zones = []; groups = [];
  for (const id in SHOTS) {
    let at = tops[id] + SHOTS[id][0][0] * S.H; const from = at;
    for (const [a, b, k, most] of SHOTS[id]) { zones.push({ a: at, b: at + (b - a) * k * S.H, k, most }); at += (b - a) * k * S.H; }
    groups.push({ a: from, b: at, first: id === 'hero' });
  }
  groups[0].b = tops.pit - 0.35 * S.H; // her big shots are over before the next card is in its place
}
export const story = (y) => zones.reduce((n, z) => n - clamp((y - z.a) / (z.b - z.a)) * (z.b - z.a) * (1 - 1 / z.k), y); // page -> her story
export function page(s) { for (const z of zones) if (s > z.a) s += Math.min(s - z.a, (z.b - z.a) / z.k) * (z.k - 1); return s; } // and back
export function follow(y, target, chase) { // one frame nearer to where the page is
  const d = target - y, step = d * (1 - Math.pow(1 - chase, S.dt)), z = zones.find((q) => y >= q.a && y < q.b), g = groups.find((q) => target >= q.a && target < q.b);
  if (!z) return y + step;
  const room = g ? Math.min(LAG / S.rush * S.H, EDGE * (d > 0 ? g.b - target : g.first ? 1e9 : target - g.a)) : 0, most = S.rush * z.most * z.k * S.H * S.dt / 60;
  return y + Math.sign(d) * Math.min(Math.abs(step), Math.max(most, Math.abs(d) - room));
}
// the same for what hangs on the page's own cards: a move from 0 to 1 takes at least `secs`, unless the place it goes to has left the screen
const moves = {};
// for moves of several legs: seconds per leg, quicker while she is more than one place behind
export const legTime = (id, want, secs) => (Math.abs(want - (id in moves ? moves[id] : want)) > 1.2 ? secs * 0.5 : secs);
let unsettled = false;
export const settling = () => { const u = unsettled; unsettled = false; return u; }; // is she still in the middle of a move?
export function atLeast(id, secs, v, y = 0) {
  const was = id in moves ? moves[id] : v, most = S.rush * S.dt / 60 / secs;
  moves[id] = y < -0.2 * S.H || y > 1.6 * S.H ? v : was + Math.max(-most * 1.6, Math.min(most, v - was));
  if (Math.abs(moves[id] - v) > 0.001) unsettled = true;
  return moves[id];
}
