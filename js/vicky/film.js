// Focus mode, the film: time stops among the tabs. It is played by the scroll and lies over the page between Pitwall and FlashPet;
// its first pictures are see-through (the tabs blow in over the page) and she stands in front of them herself until the flash.
import { S, phone, el, part, root } from './stage.js';
import { openPack } from './pack.js';
import { buzz } from './scroll.js';
const SCREENS = phone ? 6.1 : 6.3, OVER = 0.25;          // its length, and how much of that lies over the section after, in screens
const STOPS = 32, CLEARS = 384, STOP_AT = 0.95, CLEAR_AT = 0.1; // film pictures: time stops, the flash clears to the page; and when, in screens from its start and before its end
const BARS = [32, 362], BAR_MOVE = 5, DARK = [0.5, 0.8];
const BEATS = [[STOPS, 30], [218, 15], [249, [12, 40, 12, 40, 20]], [358, 70]]; // what the hand feels, by film picture, in ms
const BACK = phone ? 4 : 8, AHEAD = phone ? 10 : 18, // a phone keeps fewer in memory: each is 4.5 MB once unpacked
   DECODERS = 4, CHASE = 0.2, FASTEST = 0.95;
const RIDE = [112, 167], RIDES = 0.36; // the badge ride is slow, so it can be followed: pictures a frame there
const PLAYS = { open: 0.32, film: 14, ride: 20 }; // playing by itself: screens a second until time stops, then pictures a second
let times = 1, over = null, go = 0;
export const speed = (v) => (v ? times = v : times), where = () => over, rate = () => (over === null ? 0 : go * times);
export function seek(k) { scrollTo({ top: top() + k * (box.offsetHeight - S.H), behavior: 'instant' }); hop = true; }
let hop = false;
// where she stands in its opening, as parts of the picture: feet across and down, and her unit. Measured in Blender (hush.py, picture 30)
const STANDS = { tall: [0.4665, 0.7335, 0.1562], wide: [0.3735, 0.9865, 0.3165] };
// Not here in time? Then it is left out, and she flies straight on to FlashPet. Settled just before it comes into view:
const SETTLED = 1.55, LEAST = 40, WAITS = 6;              // how far below, in screens; the fewest pictures to start on; how many seconds the rest may still take
let out = false, since = 0, moved = () => {};
export const skipped = () => out;
let box, stage, canvas, g, bars, skip, dark, flash, before, after, index = null, blobs = [], ready = new Map(), busy = new Set(), at = 0, drawn = -1, bar = 0, felt = 0, loading = false, seen = false, kind = 'tall';
export function init(onMove) {
  moved = onMove;
  const from = before = document.querySelector('[data-station=pitwall]'); after = document.querySelector('[data-station=flashpet]');
  if (!from || !after) return;
  const css = el('style');
  css.textContent = '.vfilm{position:relative;z-index:3;height:' + SCREENS * 100 + 'vh;height:' + SCREENS * 100 + 'svh;margin:-50vh 0 ' + -OVER * 100 + 'vh;margin:-50svh 0 ' + -OVER * 100 + 'svh;pointer-events:none}' +
    '[data-tier=static] .vfilm{display:none}.vfilm>div{position:sticky;top:0;height:100vh;height:100lvh;overflow:hidden;visibility:hidden}.vfilm.on>div{visibility:visible}' +
    '.vfilm b{position:absolute;inset:0;opacity:0;background:linear-gradient(#08091a,#1e1c42)}.vfilm u{position:absolute;inset:0;opacity:0;background:#fffcf0}.vfilm canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
    '.vfilm i{position:absolute;left:0;right:0;height:7%;background:#000;transform:scaleY(0);top:0;transform-origin:50% 0}.vfilm i+i{top:auto;bottom:0;transform-origin:50% 100%}[data-tier=phone] .vfilm i{display:none}' +
    '.vfilm button{position:absolute;z-index:1;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));bottom:calc(max(16px,env(safe-area-inset-bottom)) + 100lvh - 100dvh);min-height:44px;padding:0 20px;border:0;border-radius:999px;background:rgb(28 28 48 / .72);color:#fff;font:500 1rem/1 var(--face,sans-serif);cursor:pointer;pointer-events:auto;visibility:hidden}.vfilm.on button{visibility:visible}';
  document.head.append(css);
  box = el('div', 'vfilm'); stage = el('div'); canvas = el('canvas'); g = canvas.getContext('2d'); bars = [el('i'), el('i')]; skip = el('button'); dark = el('b'); flash = el('u');
  canvas.setAttribute('aria-hidden', 'true'); skip.type = 'button'; skip.textContent = 'Skip';
  skip.addEventListener('click', () => scrollTo({ top: after.getBoundingClientRect().top + scrollY, behavior: 'instant' }));
  stage.append(dark, canvas, flash, bars[0], bars[1], skip); box.append(stage); after.before(box);
}
export function load() {
  if (loading || !box) return; loading = true; since = performance.now() / 1000; kind = innerWidth > innerHeight ? 'wide' : 'tall';
  openPack('assets/sprites/vicky-hush-' + kind + '.bin', (i) => { index = i; canvas.width = i.w; canvas.height = i.h; }, (n, b) => { blobs.push(b); }).catch((e) => console.warn('no film:', e && e.message));
}
export const top = () => box.getBoundingClientRect().top + scrollY;
// where she must stand for the flash to swap her for the film's own
export function opening() {
  const [w, h] = kind === 'wide' || innerWidth > innerHeight ? [960, 540] : [540, 1170], a = STANDS[w > h ? 'wide' : 'tall'], k = Math.max(S.W / w, S.H / h);
  return { x: S.W / 2 + (a[0] - 0.5) * w * k, y: S.H / 2 + (a[1] - 0.5) * h * k, s: a[2] * h * k };
}
function decode(now) {
  ready.forEach((b, n) => { if (n < now - BACK - 4 || n > now + AHEAD + 4) { b.close(); ready.delete(n); } });
  for (let k = 0; k <= AHEAD && busy.size < DECODERS; k++) for (const n of [now + k, now - k]) {
    if (n < 0 || n >= blobs.length || now - n > BACK || ready.has(n) || busy.has(n) || busy.size >= DECODERS) continue;
    busy.add(n); createImageBitmap(blobs[n]).then((b) => { busy.delete(n); ready.set(n, b); }, () => { busy.delete(n); });
  }
}
const pick = (f) => { const k = index.no.findIndex((n) => n >= f); return k < 0 ? index.no.length - 1 : k; };
function rest() { ready.forEach((b) => b.close()); ready.clear(); drawn = -1; g.clearRect(0, 0, canvas.width, canvas.height); }
function inTime() {
  const n = blobs.length, left = index ? index.size.length - n : 1;
  return n >= LEAST && left * (performance.now() / 1000 - since) / n <= WAITS;
}
function settle() {
  const below = before.getBoundingClientRect().bottom / S.H - 0.5, from = after.getBoundingClientRect().top; // where it starts, also while it is out
  if (out ? below <= SETTLED || !inTime() : below >= SETTLED || (below > 0 ? inTime() : !box.classList.contains('on') || blobs.length >= LEAST)) return;
  out = !out; box.style.display = out ? 'none' : '';
  if (below <= 0) scrollBy({ top: after.getBoundingClientRect().top - (from < S.H ? from : 0), behavior: 'instant' }); // someone jumped into it: what they see stays, or FlashPet's top
  if (out) { over = null; if (seen) { seen = false; box.classList.remove('on'); rest(); } }
  moved();
}
// says what it is showing: 'off', 'open' (the tabs, with her in front), 'film' (she is in it), 'done'
export function play() {
  if (!box) return 'off';
  settle(); if (out) return 'off';
  const r = box.getBoundingClientRect(), H = S.H, end = r.height / H - 1, s = -r.top / H, on = r.top < 0 && r.bottom > H * 0.75;
  if (!on) over = null;
  if (on !== seen) { seen = on; box.classList.toggle('on', on); if (!on) rest(); }
  if (!index || !blobs.length) return s <= 0 ? 'off' : s < end - CLEAR_AT ? 'open' : 'done';
  over = on ? Math.max(0, Math.min(1, s / end)) : null;
  const stops = pick(STOPS), lastOne = index.no.length - 1, clear = end - CLEAR_AT;
  const asks = s <= STOP_AT ? stops * part(0, STOP_AT, s) : stops + (lastOne - stops) * part(STOP_AT, clear, s), want = Math.min(asks, blobs.length - 1), late = asks > want; // late: the pictures are still on their way
  if (!on) { at = want; if (r.top < H * 1.5 && r.bottom > -H) decode(Math.round(at)); return s <= 0 ? 'off' : 'done'; }
  if (Math.abs(want - at) > 340 || hop) { at = want; hop = false; }                  // a jump, not a scroll
  const step = (want - at) * (1 - Math.pow(1 - CHASE, S.dt)), riding = index.no[Math.round(at)] >= RIDE[0] && index.no[Math.round(at)] < RIDE[1], most = (riding ? RIDES * Math.min(1.6, Math.max(1, Math.abs(want - at) / 60)) : FASTEST * Math.max(1, Math.abs(want - at) / 45)) * times * (1 + (S.rush - 1) * (riding ? 1.6 : 0.6)) * S.dt; // its own pace, hurrying only when far behind
  at += Math.max(-most, Math.min(most, step));
  go = late ? 0.001 : s < STOP_AT || s >= clear ? PLAYS.open : want - at > 14 ? 0.02 : (riding ? PLAYS.ride : PLAYS.film) * (clear - STOP_AT) / (lastOne - stops); // it waits for the pictures
  const now = Math.round(at); decode(now);
  let pic = now; while (pic >= 0 && !ready.has(pic)) pic--;
  if (pic >= 0 && pic !== drawn && now - pic <= BACK) { g.clearRect(0, 0, canvas.width, canvas.height); g.drawImage(ready.get(pic), 0, 0); drawn = pic; }
  const f = index.no[drawn < 0 ? 0 : drawn], past = s >= clear, b = past ? 0 : Math.max(0, Math.min(1, (f - BARS[0]) / BAR_MOVE, (BARS[1] - f) / BAR_MOVE));
  BEATS.forEach((q) => { if (felt < q[0] && f >= q[0] && f - felt < 20) buzz(q[1]); }); felt = f;
  if (b !== bar) { bar = b;  }
  canvas.style.opacity = past ? 0 : 1; dark.style.opacity = past ? 0 : f >= STOPS ? 1 : part(DARK[0], DARK[1], s); skip.style.display = s > clear - 0.05 ? 'none' : '';
  flash.style.opacity = past ? Math.pow(1 - part(clear, clear + 0.14, s), 1.5) : 0;
  const ground = (f >= STOPS ? after : before).dataset.field; if (root.dataset.field !== ground) root.dataset.field = ground; // behind the film the page already turns to the next colour, so nothing is left black when it clears
  return past ? 'done' : f >= STOPS ? 'film' : 'open';
}
export const state = () => ({ at, drawn, loaded: blobs.length });
