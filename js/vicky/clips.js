// Her clips: compressed pictures stay in memory, and only the ones about to be shown are decoded.
import { openPack } from './pack.js';
const KEEP_MS = 1200, DECODERS = 4, AHEAD = 5;
const clips = {}, queue = [];
let busy = 0;
export function load(url) {
  let order = [];
  return openPack(url, (index) => {
    for (const [name, c] of Object.entries(index.clips)) {
      c.name = name; c.blobs = []; c.ready = new Map(); c.used = new Map(); clips[name] = c;
      for (let i = 0; i < c.n; i++) order.push([c, i]);
    }
  }, (n, blob) => { const [c, i] = order[n]; c.blobs[i] = blob; });
}
export const has = (name) => !!(clips[name] && clips[name].blobs[0]);
export const info = (name) => clips[name];
function pump() {
  while (busy < DECODERS && queue.length) {
    const [c, i] = queue.shift();
    busy++;
    createImageBitmap(c.blobs[i]).then((b) => { c.ready.set(i, b); }, () => {}).then(() => { busy--; c.used.delete('w' + i); pump(); });
  }
}
function need(c, i, now) {
  c.used.set(i, now);
  if (c.ready.has(i) || c.used.has('w' + i) || !c.blobs[i]) return;
  c.used.set('w' + i, now); queue.push([c, i]);
}
// the picture for this moment, or the nearest one that is ready; the next few are sent for
export function picture(name, f, now) {
  const c = clips[name];
  if (!c || !c.blobs[0]) return null;
  const i = c.loop ? ((Math.floor(f) % c.n) + c.n) % c.n : Math.max(0, Math.min(c.n - 1, Math.round(f)));
  for (let k = 0; k <= AHEAD; k++) need(c, c.loop ? (i + k) % c.n : Math.min(c.n - 1, i + k), now);
  need(c, Math.max(0, i - 1), now); pump();
  for (let k = 0; k < c.n; k++) for (const j of [i - k, i + k]) if (c.ready.has(j)) return { bitmap: c.ready.get(j), clip: c, i: j };
  return null;
}
export function warm(name, now, last) { const c = clips[name]; if (!c) return; for (let k = 0; k < Math.min(6, c.n); k++) need(c, last ? c.n - 1 - k : k, now); pump(); }
export function sweep(now) {
  for (const c of Object.values(clips)) for (const [i, b] of c.ready) if (now - (c.used.get(i) || 0) > KEEP_MS) { b.close(); c.ready.delete(i); }
}
