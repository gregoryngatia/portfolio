// Pitwall: your sessions are robots in racing cars. One stops and asks, she hands over the Allow and off it goes; the next asks a question.
// Then the whole panel comes up and she dives into it: the room stretches, and she lands where the tabs are (film.js takes over as time stops).
import { has } from './clips.js';
import { S, board, phone, el, props, part, ease, mix, out, spring, clamp, view, spot, stand, still, fx, speed, rnd, suit, fly } from './stage.js';
import { path } from './path.js';
import { glide, buzz } from './scroll.js';
import { opening, skipped } from './film.js';
import { atLeast } from './pace.js';
const X = { open: '<svg viewBox="0 0 13 13"><path d="M2 11 11 2M4.5 2H11v6.500"/></svg>', shut: '<svg viewBox="0 0 13 13"><path d="M2 2l9 9M11 2l-9 9"/></svg>' };
const who = (i, n, s) => '<div class="pw-who"><em style="background-position:' + i * 50 + '% 0"></em><div><b>' + n + '</b>' + (s ? '<i>' + s + '</i>' : 'Grep') + '</div>' + X.open + X.shut + '</div>';
const ASK = (live) => '<div class="pw-card">' + who(0, 'checkout-api', 'needs permission') + '<div class="pw-bar">1/3</div><small>BASH</small><code>npm install stripe</code><div class="pw-acts">' + (live ? '<button type="button" class="pw-go">Allow</button><button type="button" class="pw-no">Deny</button>' : '<b class="pw-go">Allow</b><b class="pw-no">Deny</b>') + '<span>In app</span></div></div>';
const PICK = (live, b, t) => live ? '<button type="button" class="pw-pick"><b>' + b + '</b>' + t + '</button>' : '<div class="pw-pick"><b>' + b + '</b>' + t + '</div>';
const QUESTION = (live) => '<div class="pw-card">' + who(1, 'landing-page', 'asks a question') + '<strong>Which breakpoint should the hero stack at?</strong>' + PICK(live, '768px', 'Tablets and below') + PICK(live, '1024px', 'Small laptops too') + '<div class="pw-acts">' + (live ? '<button type="button" class="pw-go" disabled>Send</button>' : '<b class="pw-go" style="opacity:.35">Send</b>') + '<span>In app</span></div></div>';
const PANEL = '<div class="pw-panel"><div class="pw-top"><div><b>Pitwall</b><i>1 working · 2 need you</i></div><span><svg viewBox="0 0 13 13"><path d="M2 5h2l3-2.500v8L4 8H2zM9.500 5v3"/></svg><svg viewBox="0 0 13 13"><path d="M2 8.500l4.500-4 4.500 4"/></svg><svg viewBox="0 0 13 13"><path d="M4 3a5 5 0 1 0 5 0M6.500 1.500v4"/></svg></span></div><div class="pw-tabs"><u>Claude</u><u>Codex</u></div>' + ASK(false) + QUESTION(false) + '<div class="pw-row">' + who(2, 'mobile-app', '') + '</div></div>';
const ask = board(ASK(true), 'pw', 'Pitwall demo: a session asks for permission'), question = board(QUESTION(true), 'pw', 'Pitwall demo: a session asks a question'), whole = board(PANEL, 'pw');
const allow = ask.querySelector('.pw-go'), deny = ask.querySelector('.pw-no'), send = question.querySelector('.pw-go'), picks = [...question.querySelectorAll('.pw-pick')];
const pill = el('div', 'v-pill', 'Allow'); pill.setAttribute('aria-hidden', 'true'); props.append(pill);

// the beats, in screens from where the section reaches the top of the screen
const HAND = [-0.15, 0.12], SHOWS = [-0.28, 0.0], PRESSED = 0.78, GOES = [0.84, 1.14], NEXT = [0.98, 1.28], CHOSEN = 1.78, SENT = 1.92, LEAVES = [1.98, 2.24], RISES = [2.06, 2.42], DIVES = [2.46, 2.82], IN = [2.6, 3.0], LANDS = 3.48, LOOKS = [3.98, 4.5];
const WAYS = [[0, 0.14, 0, 6], [0.14, 0.34, 6, 17], [0.34, 0.54, 17, 21], [0.54, 0.7, 21, 28], [0.7, 1.001, 28, 42]]; // which pictures of the flight, when: takeoff, lean, cruise, brake, landing
const AT = -1.35;
export const name = 'pitwall';
let picked = 0;
export function init(G) {
  document.querySelector('.vfilm').before(night); // under the film, over the cards
  allow.addEventListener('click', () => { buzz(20); glide(G.real(G.pit + 1.5 * S.H), 2300); });
  deny.addEventListener('click', () => { buzz(20); glide(G.real(G.pit + 1.5 * S.H), 2300); });
  picks.forEach((b, i) => b.addEventListener('click', () => { picked = i; buzz(12); glide(G.real(G.pit + 1.86 * S.H), 900); }));
  send.addEventListener('click', () => { buzz(20); glide(G.real(G.pit + 2.4 * S.H), 2200); });
}
export const V = (G) => view(G.box.pitwall);
export function seat(G) { const [x, y, s] = spot(V(G), AT, -0.6, 0); return { x, y, s }; }
export const until = () => Infinity; // the film says when
const wrap = (x, a, b) => a + (((x - a) % (b - a)) + (b - a)) % (b - a);
function track(v, alpha) {
  if (alpha <= 0) return;
  for (let j = 0; j < 3; j++) {
    const y = 1 + 1.55 * j, c = [[-14, y - 0.67], [14, y - 0.67], [14, y + 0.67], [-14, y + 0.67]].map(([px, py]) => spot(v, px, py, 0));
    const left = phone ? 0 : v.cx - S.W * 0.31, g = fx.createLinearGradient(left, 0, left + 120, 0); g.addColorStop(0, phone ? '#2f2b88' : 'rgba(47,43,136,0)'); g.addColorStop(1, j % 2 ? '#2a2680' : '#322e90');
    fx.globalAlpha = alpha; fx.fillStyle = g; fx.beginPath(); c.forEach((q, i) => i ? fx.lineTo(q[0], q[1]) : fx.moveTo(q[0], q[1])); fx.fill();
  }
  fx.globalAlpha = 1;
}
function dashes(v, x, y, colour, power) { // what a fast car leaves behind it
  for (let i = 0; i < 5; i++) {
    const a = spot(v, x - 0.9 - rnd(i, 1) * 0.5, y, 0.2 + 0.15 * i), b = spot(v, x - 2 - rnd(i, 2) * 1.8, y, 0.2 + 0.15 * i);
    fx.globalAlpha = power * (0.55 - 0.07 * i); fx.strokeStyle = colour; fx.lineWidth = 3; fx.beginPath(); fx.moveTo(a[0], a[1]); fx.lineTo(b[0], b[1]); fx.stroke();
  }
  fx.globalAlpha = 1;
}
const RACERS = [['car_green', 2.55, '#5fa37f', 3.1, 2], ['car_red', 4.1, '#d0705f', 2.4, 6], ['car_blue', 2.55, '#7d9cf0', 3.1, 8.5]];
const night = el('div', 'v-night'); night.setAttribute('aria-hidden', 'true');
function open(k, from) { // the widget opens until its inside is the whole screen: the dark room where the tabs will be
  if (k <= 0 || k >= 1 && !from) { night.style.visibility = 'hidden'; return; }
  const e = ease(k), W = S.W, H = S.H, l = mix(from ? from.left : 0, 0, e), t = mix(from ? from.top : 0, 0, e), w = mix(from ? from.width : W, W, e), h = mix(from ? from.height : H, H, e);
  night.style.visibility = 'visible'; night.style.borderRadius = k >= 1 ? 0 : ''; night.style.transform = k >= 1 ? 'none' : 'translate(' + l + 'px,' + t + 'px) scale(' + w / W + ',' + h / H + ')'; // stretched, not clipped: a clip is painted again on every frame
}
// the pit lane and the cars; the hero calls it too, so she runs into a place that is already there
export function lane(G, y, now) {
  const H = S.H, p = (y - G.pit) / H, v = V(G), road = part(-0.95, -0.5, p) * (1 - part(2.5, 2.76, p));
  track(v, road);
  const shown = road * (1 - part(2.4, 2.6, p));
  if (shown > 0.02) {
    RACERS.forEach(([n, lane, c, speed_, o]) => {
      if (n === 'car_blue' && p < 1.2 || n === 'car_green' && p > 0.9 && p < 2.24) return; // each robot is in one place at a time
      const x = wrap(S.t * speed_ + o, -7, 9); dashes(v, x, lane, c, shown); still(n, v, x, lane, 0, now, 1, shown);
    });
    const blue = p < GOES[0] ? mix(-6, 0.95, out(part(-0.42, 0.0, p))) : mix(0.95, 9, Math.pow(part(...GOES, p), 2)), green = p < LEAVES[0] ? mix(-6, 0.95, out(part(...NEXT, p))) : mix(0.95, 9, Math.pow(part(...LEAVES, p), 2));
    if (p < GOES[1]) { if (p > GOES[0]) dashes(v, blue, 0.5, '#ffd23f', 1); still(p > -0.04 && p < GOES[0] ? 'stop_blue' : 'car_blue', v, blue, 0.5, 0, now, 1.12); }
    if (p > NEXT[0] && p < LEAVES[1]) { if (p > LEAVES[0]) dashes(v, green, 0.5, '#ffd23f', 1); still(p > NEXT[1] - 0.04 && p < LEAVES[0] ? 'stop_green' : 'car_green', v, green, 0.5, 0, now, 1.12); }
  }
}
export function play(G, y, now) {
  const H = S.H, p = (y - G.pit) / H, v = V(G);
  lane(G, y, now);
  // the panel's questions
  const a1 = spring(part(...SHOWS, p)) * (1 - ease(part(0.9, 1.06, p))), a2 = spring(part(1.12, 1.4, p)) * (1 - ease(part(2.0, 2.16, p)));
  stand(ask, v, 0, 0.3, 4.12 + 2.2 * ease(part(0.9, 1.06, p)), 3.85, 318, { show: a1, rz: 1 }); stand(question, v, 0, 0.3, 3.98 + 2.2 * ease(part(2.0, 2.16, p)), 3.45, 318, { show: a2, rz: 1 });
  const done = p >= PRESSED, chosen = p >= CHOSEN, sent = p >= SENT;
  ask.classList.toggle('live', p > 0.1 && p < PRESSED); question.classList.toggle('live', p > 1.3 && p < SENT);
  if (done !== allow.hasAttribute('data-done')) { allow.toggleAttribute('data-done', done); allow.textContent = done ? 'Allowed' : 'Allow'; }
  picks.forEach((b, i) => b.toggleAttribute('data-on', chosen && i === picked)); send.disabled = !chosen;
  if (sent !== send.hasAttribute('data-done')) { send.toggleAttribute('data-done', sent); send.textContent = sent ? 'Sent' : 'Send'; }
  // the panel itself comes up, grows, and takes the whole screen as she goes in
  const direct = skipped(), up = direct ? 0 : part(...RISES, p), go = direct ? 0 : part(...IN, p), g = Math.pow(go, 2.2);
  stand(whole, v, mix(mix(6.5, phone ? 0.84 : 0.8, out(up)), 0.1, g), 0.8, 2.75, phone ? 2.8 : 3.0, 318, { show: up > 0 && go < 1 ? 1 : 0, ry: mix(phone ? -14 : -20, 0, part(0, 0.3, go)), rz: mix(3, 0, part(0, 0.3, go)), scale: 1 + 0.5 * g, fade: 1 - part(0.12, 0.42, go) });
  open(go, go > 0 ? whole.getBoundingClientRect() : null);

  const home = seat(G), film = opening(), W = S.W, mid = [W * 0.5, H * 0.66, (phone ? 0.135 : 0.155) * H];
  const [x, yy, s] = path([[-0.15, home.x, home.y, home.s], [DIVES[0], home.x, home.y, home.s], [DIVES[1], W * 0.5 + (G.box.pitwall.x ? W * 0.1 : 0), mix(home.y, H * 0.6, 0.6), home.s * 1.1], [3.08, ...mid], [LANDS, film.x, film.y, film.s], [9, film.x, film.y, film.s]], p);
  // the Allow leaves her hand for the button
  const k = part(0.045, 0.19, p), b = allow.getBoundingClientRect();
  if (k > 0 && k < 1) {
    const e = ease(k); pill.style.visibility = 'visible';
    pill.style.transform = 'translate(' + mix(x + 0.62 * s, b.left + b.width / 2, e) + 'px,' + (mix(yy - 1.72 * s, b.top + b.height / 2, e) - Math.sin(Math.PI * k) * s * 0.5) + 'px) rotate(' + mix(-20, 340, e) + 'deg) scale(' + mix(s * 0.58 / 92, b.width / 92, e) + ')';
  } else pill.style.visibility = 'hidden';
  const at = { x, y: yy, s }, c1 = atLeast('pwc1', 0.9, p >= PRESSED ? 1 : 0), c2 = atLeast('pwc2', 0.9, p >= SENT ? 1 : 0); // each cheer plays whole
  if (p < HAND[1]) return { clip: 'hand', f: part(...HAND, p) * 16, ...at };
  if (p < PRESSED) return { clip: 'reach_l', f: S.t * 7, ...at };
  if (p < SENT) return c1 < 1 ? { clip: 'cheer_l', f: c1 * 16, ...at } : { clip: 'reach_l', f: S.t * 7, ...at };
  if (p < DIVES[0]) return c2 < 1 ? { clip: 'cheer_l', f: c2 * 16, ...at } : { clip: 'reach_l', f: S.t * 7, ...at };
  if (direct) { // no film this time: she flies straight to where FlashPet begins
    const k = part(DIVES[0], (G.door - G.pit) / H, p), to = G.flashDoor(), m = fly(k, { x: home.x, y: home.y, s: home.s }, { ...to, air: true }, phone ? 0 : 1, 'flyto_y', true, false);
    return has('armour') && m.clip === 'armour' ? m : { clip: k > 0.14 ? 'float_l' : 'reach_l', f: S.t * 7, x: m.x, y: m.y, s: m.s };
  }
  // in her suit she flies into the panel and lands on one knee, as she does after closing a tab; the suit bursts off as the tabs arrive
  if (p < LOOKS[0]) {
    if (!has('armour')) return { clip: 'float_l', f: S.t * 7, ...at, over: true }; // a slow line: her suit is still on its way
    const q = suit(part(DIVES[0], LOOKS[0], p), { ...at }, { ...at }), leg = WAYS.find((w) => q < w[1]);
    if (q <= 0) return { clip: 'reach_l', f: S.t * 7, ...at, over: true };
    if (q >= 1) return { clip: 'look_l', f: 0, ...at, over: true };
    return { clip: 'armour', f: Math.floor(leg[2] + (q - leg[0]) / (leg[1] - leg[0]) * (leg[3] - leg[2])), ...at, over: true };
  }
  return { clip: 'look_l', f: part(...LOOKS, p) * 10, ...at, over: true };
}
export function rest() { [ask, question, whole].forEach((e) => { e.style.visibility = 'hidden'; e.classList.remove('live'); }); pill.style.visibility = night.style.visibility = 'hidden'; }
export const soon = ['hand', 'reach_l', 'cheer_l', 'armour', 'look_l', 'stop_blue', 'stop_green', 'car_blue', 'car_green', 'car_red'];
