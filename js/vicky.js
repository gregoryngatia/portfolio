// Vicky's journey down the page. The page is whole without her: nothing loads on the static tier, with reduced motion, or if a file fails.
(function () {
  var root = document.documentElement;
  if (root.dataset.tier === 'static' || matchMedia('(prefers-reduced-motion: reduce)').matches || !window.createImageBitmap || !window.ReadableStream) { if (window.__noVicky) window.__noVicky(); return; }
  import('./vicky/main.js').catch(function (e) { console.warn('no Vicky:', e && e.message); if (window.__noVicky) window.__noVicky(); });
})();
