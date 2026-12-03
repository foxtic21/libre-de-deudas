// Libre · service worker: guarda la app en el dispositivo para que abra y funcione sin internet.
// Los datos sin conexión los maneja Firestore (caché local + cola de escrituras que se suben al volver).
const VERSION = 'libre-2.15.0';
const SHELL = [
  './', './index.html', './manifest.webmanifest',
  './config.js?v=2.15.0', './assets/styles.css?v=2.15.0', './assets/app.js?v=2.15.0', './assets/store.js?v=2.15.0', './assets/merge.js?v=2.15.0', './assets/boot.js?v=2.15.0',
  './assets/icon.svg', './assets/icon-180.png', './assets/icon-512.png'
];
const FIREBASE = ['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map(f => 'https://www.gstatic.com/firebasejs/10.12.2/' + f);

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))); // sin la caché del navegador: siempre la versión recién publicada
    await Promise.all(FIREBASE.map(u => fetch(u, { mode: 'cors' }).then(r => r.ok && c.put(u, r)).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('libre-') && k !== VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Firestore y el login van directo a la red (Firestore ya trabaja sin conexión por su cuenta)
  if (/firestore|identitytoolkit|securetoken|googleapis\.com$/.test(url.hostname) && !url.hostname.startsWith('fonts.')) return;

  // Abrir la app: al instante con la copia guardada, y por detrás se trae la última para la próxima vez.
  // (Cuando hay versión nueva, este service worker se reemplaza y la página se recarga sola: ver boot.js)
  const root = new URL('./', self.location).pathname;
  if (req.mode === 'navigate' && (url.pathname === root || url.pathname === root + 'index.html')) {
    e.respondWith((async () => {
      const hit = await caches.match('./index.html');
      const net = fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put('./index.html', copy)); } return res; });
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      return net.catch(() => new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
    })());
    return;
  }

  // Archivos de la app, Firebase y la tipografía: la copia guardada y, si no está, la red (y se guarda)
  const ok = url.origin === self.location.origin || url.hostname === 'www.gstatic.com' || url.hostname.startsWith('fonts.');
  if (!ok) return;
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  })));
});
