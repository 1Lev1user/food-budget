// Offline shell. Raise VERSION when any file in SHELL changes.
const VERSION = 'food-budget-v32';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'motion.js', 'version.js', 'tile.js', 'logic.js', 'store.js', 'catalog.js', 'sets.js', 'shopping.js',
  'plan.js', 'suggest.js',
  'screens/catalog.js', 'screens/plan.js', 'screens/morning.js', 'screens/suggest-block.js',
  'data/breakfast.js', 'data/dinner-delivery.js', 'data/dinner-ready.js', 'data/recipes.js',
  'fonts/golos-text-cyrillic-400-normal.woff2', 'fonts/golos-text-cyrillic-600-normal.woff2', 'fonts/golos-text-latin-400-normal.woff2',
  'fonts/golos-text-latin-600-normal.woff2', 'fonts/manrope-cyrillic-700-normal.woff2', 'fonts/manrope-latin-700-normal.woff2',
  'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION)
    .then((cache) => cache.addAll(SHELL.map((url) => new Request(url, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('food-budget-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.match(event.request, { ignoreSearch: true }).then((hit) => hit ?? fetch(event.request)));
});
