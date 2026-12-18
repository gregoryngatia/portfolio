// One Vicky from the top of the page to the bottom: every frame, the scroll says which scene she is in, and the scene says where she is.
import { S, root, phone, resize, wipe, drawHer, where, clamp } from './stage.js';
import { load, has, info, warm, sweep } from './clips.js';
import { lengthen, survey, story, page, follow, hurry } from './pace.js';
import { show3d, hold3d } from './rest3d.js';
import * as film from './film.js';
import * as auto from './auto.js';
import * as hero from './hero.js';
import * as pitwall from './pitwall.js';
import * as flashpet from './flashpet.js';
import * as comms from './comms.js';
import * as studio from './studio.js';
const ART = 'assets/sprites/vicky-', CHASE = 0.24, JUMP = 5;
const G = { box: {} }, LATER = [flashpet, comms, studio];
const PACKS = { two: () => S.y > G.pit - S.H, three: () => S.y > G.flash - S.H, four: () => S.y > G.pit - S.H }, asked = {}; // each pack of her pictures is sent for a section ahead
const $ = (q) => document.querySelector(q), topOf = (e) => e.getBoundingClientRect().top + scrollY;
const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = new URL('./vicky.css', import.meta.url);
const styled = new Promise((ok, no) => { link.onload = ok; link.onerror = no; }); document.head.append(link);

function measure() {                                         // where the sections are, and the room each card leaves free
  const free = (id) => {
    const c = $('[data-station=' + id + '] .panel'), m = parseFloat(getComputedStyle($('.station')).paddingLeft) || 0;
    return phone ? { x: 0, y: 0, w: S.W, h: Math.max(170, S.H - c.offsetHeight - 22) } : { x: m + c.offsetWidth + 12, y: 0, w: S.W - m - c.offsetWidth - 12, h: S.H };
  };
  const raw = { hero: 0, pit: topOf($('[data-station=pitwall]')), flash: topOf($('[data-station=flashpet]')), vl: topOf($('[data-station=machine]')) };
  survey(raw); G.real = page; for (const id of ['pit', 'flash', 'vl']) G[id] = story(raw[id]);
  G.door = G.flash + flashpet.FROM * S.H; G.prod = story(topOf($('.production'))); G.led = story(topOf($('.ledger'))); G.sheet = story(topOf($('.ledger .sheet'))); G.con = story(topOf($('.contact')));
  G.box = { pitwall: free('pitwall'), flashpet: free('flashpet'), vl: free('machine') };
}
let last = 0, at = 0, playing = null, errors = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (root.dataset.tier === 'static') { if (playing) quit(); return; }
  S.dt = Math.min(10, (now - last) / 16.7); last = now; S.t = now / 1000; hurry(scrollY);
  at = Math.abs(scrollY - at) > JUMP * S.H ? scrollY : follow(at, scrollY, CHASE); if (Math.abs(scrollY - at) < 0.3) at = scrollY; S.y = story(at); // S.y: where the story is
  wipe();
  const f = film.play(), after = f === 'done' || S.y > (film.skipped() ? G.door : G.flash), scene = S.y < hero.until(G) ? hero : after ? LATER.find((s) => S.y < s.until(G)) : f === 'film' ? null : pitwall;
  for (const [n, due] of Object.entries(PACKS)) if (!asked[n] && due()) fetchPack(n);
  if (scene !== playing) { if (playing) playing.rest(); playing = scene; }
  let h = scene ? scene.play(G, S.y, now) : null;
  if (h && !has(h.clip)) h = { ...h, clip: 'wait', f: S.t * 8, fast: 0 }; // a slow line: that move is still on its way, so she stands there and waits
  const hers = S.y > 0.3 * S.H && S.y < G.led - S.H; // her stage and the reels
  root.classList.toggle('vicky-stage', hers); hold3d(); const logo = S.y < 0.3 * S.H || S.y > G.con - 0.62 * S.H; root.classList.toggle('v-logo', logo); // of the old 3D only the GG is left: at the very top and beside the form
  show3d(S.y < 0.6 * S.H || S.y > G.con - 1.3 * S.H);
  drawHer(h, now); if (scene) scene.soon.forEach((c) => warm(c, now));
  sweep(now); auto.tick(); window.__her = h;
}
function quit() { root.classList.remove('vicky-on', 'vicky-stage', 'v-logo'); drawHer(null); if (playing) playing.rest(); playing = null; if (last) auto.rest(); }

const fetchPack = (n) => asked[n] || (asked[n] = load(ART + n + (n === 'four' && !phone ? '-wide' : '') + '.bin').catch((e) => console.warn('no Vicky there:', e && e.message)));
async function ahead() { // on a slow line the film needs a head start: once the visitor moves, the next pack and then the film, one after the other
  if (scrollY < 10) await new Promise((ok) => addEventListener('scroll', ok, { once: true }));
  for (const n of ['four', 'two']) await fetchPack(n); // also the ones already on their way: her own moves come before the film
  film.load();
}
async function start() {
  await styled; lengthen(); resize();
  await new Promise((ok, no) => { let t = setInterval(() => { if (has('wait')) { clearInterval(t); ok(); } }, 60); load(ART + 'one.bin').then(ahead, (e) => { clearInterval(t); no(e); }); });
  const keep = scrollY, seen = keep > innerHeight ? document.elementFromPoint(innerWidth / 2, innerHeight / 2) : null, off = seen && seen.getBoundingClientRect().top;
  root.classList.add('vicky-on'); film.init(measure);
  if (seen) scrollTo({ top: scrollY + seen.getBoundingClientRect().top - off, behavior: 'instant' }); // somewhere down the page already: stay on what is being read
  at = scrollY; measure(); S.y = story(at); [hero, pitwall, ...LATER].forEach((s) => s.init(G));
  auto.init(); addEventListener('resize', () => { resize(); measure(); }); setInterval(measure, 700);
  requestAnimationFrame(frame); window.__vicky = { G, S, film: film.state, where };
}
start().catch((e) => { quit(); console.warn('no Vicky:', e && e.message); if (window.__noVicky) window.__noVicky(); });
