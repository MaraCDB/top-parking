const CACHE = 'top-parking-6';
const FILES = [
  './', 'album.css', 'device.css', 'home.css', 'index.html', 'levels.css', 'manifest.webmanifest', 'style.css',
  'attempt.js', 'awards.js', 'back-button.js', 'controls.js', 'device.js', 'embed.js', 'game-sounds.js', 'game.js', 'hint-finder.js', 'hint-worker.js', 'levels.js', 'navigation.js', 'rules.js', 'save.js', 'search.js', 'sounds.js',
  'art/fences.js', 'art/ground.js', 'art/levels-scene.js', 'art/marks.js', 'art/play-scene.js', 'art/scene.js', 'art/scenery.js', 'art/stickers.js', 'art/vehicles.js',
  'font/LICENZA-bagel-fat-one.txt', 'font/LICENZA-lexend.txt', 'font/bagel-fat-one.woff2', 'font/lexend.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'images/city.webp', 'images/logo.webp',
  'screens/album.js', 'screens/announcer.js', 'screens/drag.js', 'screens/home.js', 'screens/levels.js', 'screens/play-background.js', 'screens/play-texts.js', 'screens/play.js', 'screens/reset-box.js', 'screens/result-card.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE)
    .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key.startsWith('top-parking-') && key !== CACHE).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(CACHE).then(async (cache) => {
    const saved = await cache.match(request, { ignoreSearch: true });
    if (!saved) return fetch(request);
    return saved.redirected ? new Response(saved.body, saved) : saved;
  }));
});
