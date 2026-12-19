// Always loaded: chapter colours, entrances, the Allow request, the brief field, video viewer, and the 3D scene for 3D tiers.
// The page is complete without any of this; the 3D fades in behind the text when (and if) it is ready.
(function () {
  var root = document.documentElement;
  var LOAD_TIMEOUT_MS = 12000;

  // the GG intro: plays once per visit, and again from the GG button. Anything going wrong ends it rather than holding the page.
  var ident = document.getElementById('ident');
  if (ident) {
    var INTRO_START_MS = 4000, INTRO_RUN_MS = 5500, FADE_MS = 650, film = ident.querySelector('video'), timer = 0;
    var endIntro = function () {
      if (!root.classList.contains('intro')) return;
      clearTimeout(timer);
      try { sessionStorage.setItem('gg-intro', '1'); } catch (e) {}
      root.classList.add('intro-out'); root.classList.remove('intro');
      setTimeout(function () { root.classList.remove('intro-out'); film.removeAttribute('src'); film.load(); }, FADE_MS);
    };
    var playIntro = function () {
      if (root.classList.contains('intro')) return; // already on screen
      root.classList.remove('intro-out');
      root.classList.add('intro');
      film.src = film.canPlayType('video/webm; codecs="vp9"') ? 'assets/ident.webm' : 'assets/ident.mp4';
      timer = setTimeout(endIntro, INTRO_START_MS); // it never started: a slow or blocked download must not hold the page
      var played = film.play(); if (played && played.catch) played.catch(endIntro);
    };
    film.addEventListener('playing', function () { window.__introPlayed = true; clearTimeout(timer); timer = setTimeout(endIntro, INTRO_RUN_MS); });
    film.addEventListener('ended', endIntro); film.addEventListener('error', endIntro);
    ident.querySelector('button').addEventListener('click', endIntro);
    var replay = document.getElementById('replay');
    if (replay) replay.addEventListener('click', function () { scrollTo(0, 0); playIntro(); });
    if (root.classList.contains('intro')) { root.classList.remove('intro'); playIntro(); }
    // back at the very top after a trip down the page, the intro gets another showing; scrolling on dismisses it
    var topReplay = !matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData) && !/[?&]intro=0/.test(location.search);
    var armed = false, AWAY_SCREENS = 0.8, DISMISS_PX = 60;
    addEventListener('scroll', function () {
      if (scrollY > innerHeight * AWAY_SCREENS) armed = true;
      if (root.classList.contains('intro')) { if (scrollY > DISMISS_PX) endIntro(); return; }
      if (topReplay && armed && scrollY <= 0) { armed = false; playIntro(); }
    }, { passive: true });
  }

  // chapter colour: the section crossing the middle of the screen sets the ground
  var fields = document.querySelectorAll('[data-field]');
  if ('IntersectionObserver' in window) {
    var fio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) root.dataset.field = e.target.dataset.field; });
    }, { rootMargin: '-50% 0px -50% 0px' });
    fields.forEach(function (s) { if (s.tagName !== 'HTML') fio.observe(s); });

    // entrances: heading, then text, then the rest, once per section
    root.classList.add('rv-on');
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting || e.boundingClientRect.bottom <= 0) { e.target.classList.add('in'); rio.unobserve(e.target); } }); // also what a fast scroll went past
    }, { rootMargin: '0px' }); // no bottom inset: phone cards are docked to the very bottom edge
    document.querySelectorAll('main section:not(.hero)').forEach(function (s) {
      s.querySelectorAll('h2, .lead, .panel > p, li, .tools, form, .direct').forEach(function (el, i) {
        el.classList.add('rv'); el.style.transitionDelay = Math.min(i, 6) * 75 + 'ms'; rio.observe(el);
      });
    });
  }

  // the request: Allow answers it and takes you to the work
  var allow = document.getElementById('allow');
  allow.addEventListener('click', function () { allow.textContent = 'Allowed'; });

  // the brief: one sentence becomes a written email
  document.getElementById('brief').addEventListener('submit', function (e) {
    var what = document.getElementById('what').value.trim();
    if (!what) return; // the empty field still opens a blank email, which is fine
    e.preventDefault();
    location.href = 'mailto:gregory@versalylabs.co.ke?subject=' + encodeURIComponent('Something to build') +
      '&body=' + encodeURIComponent('Hi Gregory,\n\nI would like you to build: ' + what + '\n\n');
  });

  // the reel ring: the clips are copied round so the row never ends, whichever way it is pushed
  var ringDeck = document.querySelector('.production .deck');
  if (ringDeck) {
    var own = [].slice.call(ringDeck.querySelectorAll('.reel'));
    var copies = 3;
    if (root.dataset.tier !== 'static' && own.length) {
      var rw = own[0].offsetWidth || 200, rgap = rw * (root.dataset.tier === 'phone' ? 0.92 : 1.22);
      var side = Math.ceil((Math.max(innerWidth, screen.width || 0) / 2 + rw) / rgap) + 1; // enough reels that the one jumping ends is off the screen
      copies = Math.max(2, Math.ceil((2 * side + 1) / own.length));
    }
    for (var c = 1; c < copies; c++) own.forEach(function (el) {
      var k = el.cloneNode(true); k.dataset.copy = ''; k.setAttribute('aria-hidden', 'true'); k.removeAttribute('tabindex'); ringDeck.appendChild(k);
    });
    if (root.dataset.tier === 'static') { // a plain row: start in the middle copy and slip back a whole copy near either end
      var setW = 0, wrapRow = function () {
        var all = ringDeck.querySelectorAll('.reel'); if (all.length <= own.length) return;
        setW = all[own.length].offsetLeft - all[0].offsetLeft; if (!setW) return;
        if (ringDeck.scrollLeft < setW * 0.5) ringDeck.scrollLeft += setW; else if (ringDeck.scrollLeft > setW * 1.5) ringDeck.scrollLeft -= setW;
      };
      ringDeck.scrollLeft = 0; requestAnimationFrame(function () { var all = ringDeck.querySelectorAll('.reel'); ringDeck.scrollLeft = all[own.length].offsetLeft - all[0].offsetLeft; });
      ringDeck.addEventListener('scroll', function () { clearTimeout(ringDeck._w); ringDeck._w = setTimeout(wrapRow, 120); }, { passive: true });
    }
  }

  // the studio's pictures are small, and late if they wait behind Vicky's film: they come with the first scroll
  addEventListener('scroll', function () {
    document.querySelectorAll('.ledger .shot').forEach(function (i) { i.fetchPriority = 'high'; i.loading = 'eager'; });
  }, { once: true, passive: true });

  // video viewer (full clips, with sound, only fetched when asked for)
  var dlg = document.getElementById('viewer'), vid = document.getElementById('vplay');
  document.querySelectorAll('[data-watch]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.getElementById('vtitle').textContent = b.dataset.title;
      dlg.classList.toggle('tall', b.hasAttribute('data-tall'));
      dispatchEvent(new Event('viewer')); // her packs make way (pack.js)
      vid.src = b.dataset.watch;
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      vid.play().catch(function () {});
    });
  });
  function closeViewer() { vid.pause(); vid.removeAttribute('src'); vid.load(); if (dlg.open) dlg.close(); }
  document.getElementById('vclose').addEventListener('click', closeViewer);
  dlg.addEventListener('close', function () { vid.pause(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeViewer(); });

  // Production: the reel deck deals out into a fan, then a spotlight walks along it, one reel playing at a time.
  // The fan is a ring: the lit reel sits in the middle, and a swipe, a drag, a sideways scroll or the arrow keys turn it either way for ever.
  var prod = document.querySelector('.production');
  if (prod && root.dataset.tier !== 'static') {
    var deckEl = prod.querySelector('.deck');
    var reels = [].slice.call(prod.querySelectorAll('.reel'));
    var uniq = reels.filter(function (el) { return !el.hasAttribute('data-copy'); }).length || reels.length;
    var DEAL_END = 0.3, PILE_TILT = [-8, 5, -3, 9, -6], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var lastOn = -1, rtick = 0, N = reels.length;
    var shift = 0, cur = 0, drag = 0, deal = 0, onIdx = 0, anim = 0;
    if (root.dataset.tier === 'phone') reels.forEach(function (el) { el.style.backgroundImage = 'url("' + el.querySelector('video').getAttribute('poster') + '")'; }); // its still shows while the video is put away (site.css)
    var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    var ease = function (v) { return v * v * (3 - 2 * v); };
    var wrap = function (v) { v = ((v % N) + N) % N; return v > N / 2 ? v - N : v; };
    var gapNow = function () { return reels[0].offsetWidth * (root.dataset.tier === 'phone' ? 0.92 : 1.22); }; // spaced so each title shows; the lit reel stands out by size and ring
    var draw = function () {
      var w = reels[0].offsetWidth, gap = gapNow(), at = cur + drag, lit = ((Math.round(at) % N) + N) % N, far = innerWidth / 2 + w * 1.2;
      var r = prod.getBoundingClientRect(), visible = r.top < innerHeight && r.bottom > innerHeight * 0.75; // a reel on its way out stops: playing on costs a phone half its frames
      var warm = r.top < innerHeight * 2 && r.bottom > -innerHeight; // only fetch footage once the row is close
      reels.forEach(function (el, i) {
        var off = wrap(i - at), on = deal > 0.95 && i === lit && !drag;
        if (warm && !el._warm && Math.abs(off) <= 1.5) { var wv = el.querySelector('video'); el._warm = 1; wv.preload = 'auto'; } // centre clip and its neighbours load; the rest stay poster-only until they come near
        var x = off * gap * deal;
        el.style.visibility = Math.abs(x) > far ? 'hidden' : '';
        el.style.setProperty('--x', x + 'px');
        el.style.setProperty('--y', (Math.abs(off) * 14 * deal - (on ? 18 : 0)) + 'px');
        el.style.setProperty('--r', ((1 - deal) * PILE_TILT[i % PILE_TILT.length] + off * 5 * deal) + 'deg');
        el.style.setProperty('--s', on ? 1.07 : 1 - Math.min(0.12, Math.abs(off) * 0.04 * deal));
        el.style.setProperty('--b', deal < 0.95 || on ? 1 : 0.55);
        el.style.zIndex = String(Math.max(1, 60 - Math.round(Math.abs(off) * 10)));
        el.classList.toggle('on', on);
      });
      var playing = visible && deal > 0.95 && !drag && Math.abs(at - Math.round(at)) < 0.2 ? lit : -1;
      if (playing !== lastOn) {
        reels.forEach(function (el, i) {
          var v = el.querySelector('video');
          if (i === playing) { v.play().catch(function () {}); }
          else { v.pause(); v.muted = true; el.classList.remove('loud'); }
        });
        lastOn = playing;
      }
    };
    var settleAt = 0;
    var settle = function (ts) { // the ring glides to the reel it is turned to, by the clock, so a slow frame still gets there on time
      anim = 0;
      var dt = settleAt ? Math.min(12, (ts - settleAt) / 16.7) : 1; settleAt = ts;
      var target = onIdx + shift, d = target - cur;
      cur = Math.abs(d) < 0.01 || still ? target : cur + d * (1 - Math.pow(0.8, dt));
      draw();
      if (cur !== target) anim = requestAnimationFrame(settle); else settleAt = 0;
    };
    var go = function () { if (!anim) anim = requestAnimationFrame(settle); };
    var layout = function () {
      rtick = 0;
      var r = prod.getBoundingClientRect();
      var p = clamp01(-r.top / Math.max(1, r.height - innerHeight));
      deal = still ? 1 : ease(clamp01(p / DEAL_END));
      if (window.__reelGate !== undefined) deal = Math.min(deal, window.__reelGate); // on a desktop the reels jump out when she lands
      var was = onIdx;
      onIdx = Math.min(uniq - 1, Math.floor(clamp01((p - DEAL_END) / (1 - DEAL_END)) * uniq));
      if (onIdx !== was) go(); else draw();
    };
    var turn = function (by) { shift += by; go(); };
    addEventListener('scroll', function () { if (!rtick) rtick = requestAnimationFrame(layout); }, { passive: true });
    addEventListener('resize', layout); addEventListener('reelgate', layout);
    // a sideways scroll (trackpad, or shift and the wheel) turns the ring a reel at a time
    var wheelSum = 0, wheelAt = 0;
    deckEl.addEventListener('wheel', function (e) {
      var dx = e.deltaX || (e.shiftKey ? e.deltaY : 0);
      if (Math.abs(dx) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return; // up and down stays the page's
      e.preventDefault();
      if (e.timeStamp - wheelAt > 300) wheelSum = 0;
      wheelAt = e.timeStamp; wheelSum += dx;
      if (Math.abs(wheelSum) > 60) { turn(wheelSum > 0 ? 1 : -1); wheelSum = 0; }
    }, { passive: false });
    // a swipe or a drag carries the ring with the finger, and it settles on the nearest reel
    var downX = null, downY = 0, moved = false, pid = -1;
    deckEl.addEventListener('pointerdown', function (e) { if (e.button) return; downX = e.clientX; downY = e.clientY; moved = false; pid = e.pointerId; });
    deckEl.addEventListener('pointermove', function (e) {
      if (downX === null || e.pointerId !== pid) return;
      var dx = e.clientX - downX;
      if (!moved) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - downY)) { if (Math.abs(e.clientY - downY) > 12) downX = null; return; } moved = true; try { deckEl.setPointerCapture(pid); } catch (er) {} }
      drag = -dx / gapNow(); draw();
    });
    var letGo = function () {
      if (downX === null) return;
      downX = null;
      if (!moved) return;
      var by = Math.round(drag); if (!by && Math.abs(drag) > 0.15) by = drag > 0 ? 1 : -1;
      cur += drag; drag = 0; turn(by); // the ring keeps where the finger left it, then glides to the nearest reel
    };
    deckEl.addEventListener('pointerup', letGo); deckEl.addEventListener('pointercancel', letGo);
    deckEl.addEventListener('click', function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true); // a drag is not a tap
    deckEl.setAttribute('tabindex', '0'); deckEl.setAttribute('aria-label', 'Clips. Use the left and right arrow keys for more.');
    deckEl.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); turn(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1); } });
    reels.forEach(function (el, i) {
      el.addEventListener('click', function () {
        var lit = ((Math.round(cur) % N) + N) % N;
        if (i !== lit) { turn(Math.round(wrap(i - cur))); return; } // a reel off to the side comes to the middle first
        if (el.dataset.kind !== 'clip') return; // tours open the full tour in the viewer (data-watch)
        var v = el.querySelector('video'), loud = v.muted;
        reels.forEach(function (o) { o.querySelector('video').muted = true; o.classList.remove('loud'); });
        v.muted = !loud; el.classList.toggle('loud', loud);
        if (v.paused) v.play().catch(function () {});
      });
    });
    layout(); cur = onIdx + shift; draw();
  }

  // phone: dock each sticky panel to the bottom edge using its real height
  function dock() {
    if (root.dataset.tier !== 'phone') return;
    document.querySelectorAll('.station .panel').forEach(function (p) { p.style.setProperty('--ph', p.offsetHeight + 'px'); });
  }
  // phone: a card sinks away before its section ends, so the next object assembles on a clear stage
  var CARD_EXIT_SCREENS = 0.25, tick = 0;
  function cards() {
    tick = 0;
    if (root.dataset.tier !== 'phone') return;
    document.querySelectorAll('.station').forEach(function (s) {
      var out = Math.min(1, Math.max(0, (s.getBoundingClientRect().bottom - innerHeight) / (innerHeight * CARD_EXIT_SCREENS)));
      s.querySelector('.panel').style.setProperty('--out', out.toFixed(3));
    });
  }
  addEventListener('scroll', function () { if (!tick) tick = requestAnimationFrame(cards); }, { passive: true });
  addEventListener('resize', dock);
  if (document.fonts) document.fonts.ready.then(dock); // the web font changes the card heights once it swaps in

  // optional ambient track (ElevenLabs free tier, made by Greg): set data-src on #snd to switch the toggle on
  var snd = document.getElementById('snd'), audio = null;
  if (snd.dataset.src) {
    snd.hidden = false;
    snd.addEventListener('click', function () {
      if (!audio) { audio = new Audio(snd.dataset.src); audio.loop = true; audio.volume = 0.35; }
      var on = audio.paused;
      if (on) audio.play().catch(function () {}); else audio.pause();
      snd.setAttribute('aria-pressed', String(on));
      snd.textContent = on ? 'Sound on' : 'Sound off';
    });
  }

  // Of the 3D only the GG is ever seen, so losing it costs the page nothing else. Without Vicky it is the plain page.
  function drop3d(reason) {
    if (reason) console.warn('3D off:', reason);
    root.classList.remove('gl-on'); root.classList.add('gl-off');
  }
  window.__drop3d = drop3d;
  window.__noVicky = function () { root.dataset.tier = 'static'; window.__abort3d = true; drop3d(); };

  var tier = root.dataset.tier;
  if (tier === 'static') return;
  dock();
  var timer = setTimeout(function () { drop3d('load timeout'); window.__abort3d = true; }, LOAD_TIMEOUT_MS);
  import('./scene.js')
    .then(function (m) { return m.start({ tier: tier }); })
    .then(function () {
      clearTimeout(timer);
      if (window.__abort3d) return;
      dock();
      root.classList.add('gl-on');
    })
    .catch(function (e) { clearTimeout(timer); drop3d(e && e.message); });
})();
