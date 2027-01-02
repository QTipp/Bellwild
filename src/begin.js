// Starts the game. On a web address of its own it also sees to the copy that is kept for playing offline (src/sw.js).
(function () {
  var begun = false, wait = 0, sw = navigator.serviceWorker, begin = function () { if (begun) return; begun = true; clearTimeout(wait); var s = document.createElement('script'); s.src = 'app.js'; document.body.appendChild(s); };
  if (!sw || !window.isSecureContext || !/^https?:$/.test(location.protocol)) return begin();
  // Somebody who has played before opens the copy on her phone. If there is a newer one, it takes over here, before anything has begun. If it is slow in coming, the one she has will do until next time.
  var had = !!sw.controller; if (had) wait = setTimeout(begin, 5000); else begin();
  sw.addEventListener('controllerchange', function () { if (had && !begun) location.reload(); });
  sw.register('sw.js', { updateViaCache: 'none' }).then(function (r) {
    return had && !begun && r.update().then(function () {
      var w = r.installing || r.waiting, go = function () { if (w.state === 'installed' && !begun) w.postMessage('go'); else if (w.state === 'redundant') begin(); }; if (!w) return begin();
      clearTimeout(wait); if (!begun) wait = setTimeout(begin, 20000); var t = document.querySelector('#boot span'); if (t) t.textContent = 'Fetching the newest version…'; w.addEventListener('statechange', go); go();
    });
  }).catch(begin);
  // On the Home Screen it keeps the rest of itself too, a little at a time while she plays, so that it opens anywhere.
  var home = navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || /[?&]keep\b/.test(location.search); if (!home) return;
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
  var last = 0, ask = function () { last = Date.now(); if (sw.controller) sw.controller.postMessage('more'); }, watch = setInterval(function () { if (Date.now() - last > 30000) ask(); }, 5000);
  sw.addEventListener('message', function (e) { var q = e.data && e.data.bellwild; if (!q) return; document.documentElement.dataset.left = q.left; document.documentElement.dataset.kept = Math.floor(100 * (q.all - q.left) / q.all); if (q.left > 0) setTimeout(ask, q.got ? 250 : 20000); else clearInterval(watch); }); setTimeout(ask, 6000);
})();
