/* Hors ligne : l'application entière est mise en cache à la première visite.
 * Changer VERSION à chaque publication. */
const VERSION = 'edu-mama-1.0.0';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/fonts.css', 'css/app.css',
  'fonts/readex-pro-arabic-wght-normal.woff2', 'fonts/readex-pro-latin-wght-normal.woff2', 'fonts/readex-pro-latin-ext-wght-normal.woff2',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/calendar.js', 'js/model.js', 'js/pptx.js', 'js/i18n.js', 'js/store.js', 'js/samples.js', 'js/ui.js', 'js/slide.js',
  'js/app.js', 'js/views-plan.js', 'js/views-class.js', 'js/views-settings.js'
];
self.addEventListener('install', (e) => {
  // cache: 'reload' évite de figer une version périmée venue du cache HTTP.
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('edu-mama-') && k !== VERSION).map((k) => caches.delete(k)))));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
