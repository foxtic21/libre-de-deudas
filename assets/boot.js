// Arranque: tema, precarga de la nube y service worker. Va en un archivo aparte para no usar scripts en línea.
(function () {
  try { var t = localStorage.getItem('libre-theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch (e) {}
  // Los módulos de la nube se bajan y preparan en paralelo con la app, en vez de esperar a que arranque
  try {
    if (localStorage.getItem('libre-mode') !== 'local' && window.LIBRE_FIREBASE && window.LIBRE_FIREBASE.apiKey)
      ['app', 'auth', 'firestore'].forEach(function (m) {
        var l = document.createElement('link'); l.rel = 'modulepreload'; l.crossOrigin = 'anonymous';
        l.href = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-' + m + '.js'; document.head.appendChild(l);
      });
  } catch (e) {}
  if (!('serviceWorker' in navigator)) return;
  var sw = navigator.serviceWorker, had = !!sw.controller, done = false;
  addEventListener('load', function () { sw.register('sw.js').catch(function () {}); });
  // Al volver a la app se busca una versión nueva; cuando llega, la página se recarga sola
  // (si estás cargando algo en una hoja, espera a que la cierres para no perder lo escrito)
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) sw.getRegistration().then(function (r) { if (r) r.update().catch(function () {}); }).catch(function () {});
  });
  sw.addEventListener('controllerchange', function () {
    if (!had) { had = true; return; } // primera instalación: no hay nada viejo que reemplazar
    if (done) return; done = true;
    (function go() { if (document.body.classList.contains('sheet-open')) return setTimeout(go, 1500); location.reload(); })();
  });
})();
