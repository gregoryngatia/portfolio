// The page plays by itself: one button starts and stops it, anywhere. Any scroll of your own stops it too.
// Over the film the same button sits in a small player, with a bar to move through it and its speed.
import { S, el, root, phone, where } from './stage.js';
import { gliding } from './scroll.js';
import { settling } from './pace.js';
import * as film from './film.js';
const RATE = 0.42, WAIT = 0.3, SPEEDS = [1, 1.5, 2, 0.5]; // screens a second; how much of that while she finishes a move
const ICON = { play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13l10.500-6.500z"/></svg>', stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 5.500h3.200v13H7.500zM13.300 5.500h3.200v13h-3.200z"/></svg>' };
const EASES = 0.955; // how much of the old speed is left each frame, so it never changes with a jerk
let goes = 0;
const IDLE = 2.6; // seconds the film's player stays up after it was last wanted
let idle = 0, inFilm = false;
const ASKS = 1.6, NUDGE_FROM = 1.6, NUDGE = 7; // seconds at the top before she offers to drive; screens scrolled by hand before the button says so again, and for how many seconds
let on = false, pos = 0, button, bar, play, range, pace, dragging = false, offer, waited = 0, answered = false, nudge = 0;
try { answered = sessionStorage.getItem('v-drive') === 'no'; } catch (e) { /* private mode: she just asks again */ }
function set(v) {
  on = v; pos = scrollY; goes = 0;
  for (const b of [button, play]) { b.setAttribute('aria-pressed', on); b.querySelector('i').innerHTML = on ? ICON.stop : ICON.play; }
  button.querySelector('span').textContent = on ? 'Stop auto-scroll' : 'Auto-scroll';
  if (on) answer();
}
function answer() { answered = true; offer.classList.remove('on'); button.classList.remove('nudge'); play.classList.remove('nudge'); }
// Vicky offers to drive: a bubble beside her at the top, then the button once and the film's play button, if the visitor goes on by hand
function ask() {
  const top = scrollY < 0.04 * S.H, free = !root.classList.contains('intro');
  if (top && free && !answered) waited += S.dt / 60;
  const show = top && free && !answered && waited > ASKS; offer.classList.toggle('on', show);
  if (show) { const r = where(), w = offer.offsetWidth, h = offer.offsetHeight, x = phone ? r.left + r.width * 0.28 - w : r.left + r.width / 2 - w * 0.3; offer.style.transform = 'translate(' + Math.round(Math.max(12, Math.min(S.W - w - 12, x))) + 'px,' + Math.round(Math.max(phone ? 120 : 96, phone ? document.querySelector('.hero .panel').getBoundingClientRect().top - h - 10 : r.top - h - 12)) + 'px)'; }
  if (!answered && !on && nudge < NUDGE && scrollY > NUDGE_FROM * S.H) { nudge += S.dt / 60; button.classList.toggle('nudge', nudge < NUDGE); button.querySelector('span').textContent = nudge < NUDGE ? 'Smoother if I drive' : 'Auto-scroll'; }
  play.classList.toggle('nudge', !answered && !on);
}
const toggle = () => { if (!on && scrollY >= end() - 2) scrollTo({ top: 0, behavior: 'instant' }); set(!on); };
const end = () => document.documentElement.scrollHeight - innerHeight;
export function init() {
  button = el('button', 'v-auto', '<i></i><span></span>'); button.type = 'button';
  bar = el('div', 'v-player', '<button type="button" class="pp" aria-label="Play or pause the film"><i></i></button><input type="range" min="0" max="1000" value="0" aria-label="Move through the film"><button type="button" class="sp"></button>');
  offer = el('div', 'v-offer', 'It’s smoother if I drive.<div><button type="button" class="yes">Auto-scroll</button><button type="button">I’ll scroll</button></div>'); offer.setAttribute('role', 'group'); offer.setAttribute('aria-label', 'Vicky offers to scroll for you');
  bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Film controls');
  [play, pace] = bar.querySelectorAll('button'); range = bar.querySelector('input'); document.body.append(button, bar, offer); set(false);
  const [yes, no] = offer.querySelectorAll('button'); yes.addEventListener('click', () => set(true)); no.addEventListener('click', () => { answer(); try { sessionStorage.setItem('v-drive', 'no'); } catch (e) { /* private mode */ } });
  const say = () => { pace.textContent = film.speed() + '×'; pace.setAttribute('aria-label', 'Film speed, now ' + film.speed() + ' times'); }; say();
  button.addEventListener('click', toggle); play.addEventListener('click', toggle);
  pace.addEventListener('click', () => { film.speed(SPEEDS[(SPEEDS.indexOf(film.speed()) + 1) % SPEEDS.length]); say(); });
  range.addEventListener('input', () => { dragging = true; film.seek(range.value / 1000); pos = scrollY; });
  range.addEventListener('change', () => { dragging = false; });
  const wake = () => { idle = 0; };
  addEventListener('mousemove', (e) => { if (e.movementX || e.movementY) wake(); }, { passive: true }); // a scroll under a still mouse is no move
  addEventListener('click', wake); bar.addEventListener('focusin', wake); bar.addEventListener('input', wake); bar.addEventListener('pointerdown', wake);
  const off = () => { if (on) set(false); };
  addEventListener('wheel', off, { passive: true }); addEventListener('touchmove', (e) => { if (!bar.contains(e.target)) off(); }, { passive: true });
  addEventListener('keydown', (e) => { if (/^(Arrow|Page|Home|End| )/.test(e.key) && !/BUTTON|INPUT|TEXTAREA/.test(e.target.tagName)) off(); });
}
export function tick() {
  const over = film.where(), top = Math.max(14, (S.W < 700 ? 72 : 88) - scrollY), slow = settling();
  button.style.top = top + 'px'; button.classList.toggle('small', scrollY > 0.25 * S.H); button.classList.toggle('gone', over !== null);
  if ((over !== null) !== inFilm) { inFilm = over !== null; idle = 0; }
  idle = dragging || bar.matches(':hover') && matchMedia('(hover: hover)').matches || bar.contains(document.activeElement) && document.activeElement.matches(':focus-visible') ? 0 : idle + S.dt / 60;
  bar.classList.toggle('on', inFilm && idle < IDLE); bar.classList.toggle('film', inFilm); // faded, it can still be reached with Tab if (over !== null && !dragging) range.value = over * 1000; range.style.setProperty('--at', range.value / 10 + '%');
  ask(); if (!on) return;
  if (gliding() || document.querySelector('dialog[open]')) { pos = scrollY; return; }
  if (Math.abs(scrollY - pos) > 3) pos = scrollY;                          // a link or the bar moved the page
  const aim = film.rate() || RATE * (slow ? WAIT : 1); goes = aim + (goes - aim) * Math.pow(EASES, S.dt);
  pos = Math.min(end(), pos + goes * S.H * S.dt / 60); scrollTo({ top: pos, behavior: 'instant' });
  if (pos >= end() - 1) set(false);
}
export const rest = () => { on = false; button.remove(); bar.remove(); offer.remove(); };
