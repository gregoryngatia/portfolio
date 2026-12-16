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
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } });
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
    location.href = 'mailto:gregoryngatia82@gmail.com?subject=' + encodeURIComponent('Something to build') +
      '&body=' + encodeURIComponent('Hi Gregory,\n\nI would like you to build: ' + what + '\n\n');
  });

  // video viewer (full clips, with sound, only fetched when asked for)
  var dlg = document.getElementById('viewer'), vid = document.getElementById('vplay');
  document.querySelectorAll('[data-watch]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.getElementById('vtitle').textContent = b.dataset.title;
      dlg.classList.toggle('tall', b.hasAttribute('data-tall'));
      vid.src = b.dataset.watch;
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      vid.play().catch(function () {});
    });
  });
  function closeViewer() { vid.pause(); vid.removeAttribute('src'); vid.load(); if (dlg.open) dlg.close(); }
  document.getElementById('vclose').addEventListener('click', closeViewer);
  dlg.addEventListener('close', function () { vid.pause(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeViewer(); });

  // Production: the reel deck deals out into a fan, then a spotlight walks along it, one reel playing at a time
  var prod = document.querySelector('.production');
  if (prod && root.dataset.tier !== 'static') {
    var reels = [].slice.call(prod.querySelectorAll('.reel'));
    var DEAL_END = 0.3, PILE_TILT = [-8, 5, -3, 9, -6], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var lastOn = -1, rtick = 0;
    if (root.dataset.tier === 'phone') reels.forEach(function (el) { el.style.backgroundImage = 'url("' + el.querySelector('video').getAttribute('poster') + '")'; }); // its still shows while the video is put away (site.css)
    var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    var ease = function (v) { return v * v * (3 - 2 * v); };
    var layout = function () {
      rtick = 0;
      var r = prod.getBoundingClientRect(), n = reels.length;
      var p = clamp01(-r.top / Math.max(1, r.height - innerHeight));
      var deal = still ? 1 : ease(clamp01(p / DEAL_END));
      var on = Math.min(n - 1, Math.floor(clamp01((p - DEAL_END) / (1 - DEAL_END)) * n));
      var w = reels[0].offsetWidth, narrow = root.dataset.tier === 'phone';
      var gap = w * (narrow ? 0.42 : 1.08); // phones overlap the fan; wide screens lay it flat
      var visible = r.top < innerHeight && r.bottom > innerHeight * 0.75; // a reel on its way out stops: playing on costs a phone half its frames
      reels.forEach(function (el, i) {
        var off = i - on * deal - (1 - deal) * (n - 1) / 2; // the fan slides so the spotlit reel sits in the middle
        if (!narrow) off = i - (n - 1) / 2;
        var lit = deal > 0.95 && i === on;
        el.style.setProperty('--x', (off * gap * deal) + 'px');
        el.style.setProperty('--y', (Math.abs(off) * 14 * deal - (lit ? 18 : 0)) + 'px');
        el.style.setProperty('--r', ((1 - deal) * PILE_TILT[i % PILE_TILT.length] + off * 5 * deal) + 'deg');
        el.style.setProperty('--s', lit ? 1.07 : 1 - Math.min(0.12, Math.abs(off) * 0.04 * deal));
        el.style.setProperty('--b', deal < 0.95 || lit ? 1 : 0.55);
        el.style.zIndex = String(50 - Math.round(Math.abs(off) * 10));
        el.classList.toggle('on', lit);
      });
      var playing = visible && deal > 0.95 ? on : -1;
      if (playing !== lastOn) {
        reels.forEach(function (el, i) {
          var v = el.querySelector('video');
          if (i === playing) { v.play().catch(function () {}); }
          else { v.pause(); v.muted = true; el.classList.remove('loud'); }
        });
        lastOn = playing;
      }
    };
    addEventListener('scroll', function () { if (!rtick) rtick = requestAnimationFrame(layout); }, { passive: true });
    addEventListener('resize', layout);
    reels.forEach(function (el) {
      if (el.dataset.kind !== 'clip') return; // tours open the full tour in the viewer (data-watch)
      el.addEventListener('click', function () {
        var v = el.querySelector('video'), loud = v.muted;
        reels.forEach(function (o) { o.querySelector('video').muted = true; o.classList.remove('loud'); });
        v.muted = !loud; el.classList.toggle('loud', loud);
        if (v.paused) v.play().catch(function () {});
      });
    });
    layout();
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

  function toStatic(reason) {
    if (reason) console.warn('3D off:', reason);
    root.dataset.tier = 'static';
    root.classList.remove('gl-on');
  }
  window.__toStatic = toStatic;

  var tier = root.dataset.tier;
  if (tier === 'static') return;
  dock();
  var timer = setTimeout(function () { toStatic('load timeout'); window.__abort3d = true; }, LOAD_TIMEOUT_MS);
  import('./scene.js')
    .then(function (m) { return m.start({ tier: tier }); })
    .then(function () {
      clearTimeout(timer);
      if (window.__abort3d) return;
      dock();
      root.classList.add('gl-on');
    })
    .catch(function (e) { clearTimeout(timer); toStatic(e && e.message); });
})();
