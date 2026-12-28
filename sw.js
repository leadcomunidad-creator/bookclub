const CACHE_VERSION = 'bookclub-v45-entrar-y-salir';
const CORE_CACHE = `${CACHE_VERSION}-core`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;
const CORE_ASSETS = [
  './',
  './index.html',
  './libros.json',
  './bookclub-firebase.js',
  './libros/gana-la-guerra-en-tu-mente-json.html',
  './libros/gana-la-guerra-en-tu-mente-json.json',
  './libros/elimina-la-prisa-json.html',
  './libros/elimina-la-prisa-json.json',
  './libros/enciende-tu-cerebro-json.html',
  './libros/enciende-tu-cerebro-json.json',
  './libros/practica-el-camino-json.html',
  './libros/practica-el-camino-json.json',
  './libros/jesus-es.html',
  './libros/jesus-es-json.html',
  './libros/jesus-es-json.json',
  './libros/como-esta-tu-alma.html',
  './libros/como-esta-tu-alma-json.html',
  './libros/como-esta-tu-alma-json.json',
  './libros/asegure-el-exito-en-su-matrimonio-antes-de-casarse.html',
  './libros/asegure-el-exito-en-su-matrimonio-antes-de-casarse-json.html',
  './libros/asegure-el-exito-en-su-matrimonio-antes-de-casarse-json.json',
  './libros/json-reader-engine.js',
  './libros/lector-v3.js',
  './libros/bookclub-editorial-template.v1.json',
  '/biblioteca/',
  './manifest.webmanifest',
  './assets/bc27.css',
  './assets/bc27.js',
  './assets/abre27.js',
  './assets/cuenta27.js',
  './assets/escena27.js',
  './assets/lector27.css',
  './assets/icons/bc27-32.png',
  './assets/icons/bc27-180.png',
  './assets/icons/bc27-192.png',
  './assets/icons/bc27-512.png',
  './assets/icons/bc27-android-512.png',
  './assets/portadas-2027/jesus-es.webp',
  './assets/portadas-2027/elimina-la-prisa.webp',
  './assets/portadas-2027/gana-la-guerra-en-tu-mente.webp',
  './assets/portadas-2027/enciende-tu-cerebro.webp',
  './assets/portadas-2027/como-esta-tu-alma.webp',
  './assets/portadas-2027/asegure-el-exito-en-su-matrimonio-antes-de-casarse.webp',
  './assets/portadas-2027/practica-el-camino.webp',
  './assets/previews/bookclub.jpg',
  './assets/previews/gana-la-guerra-en-tu-mente-biblioteca.jpg',
  './assets/previews/elimina-la-prisa-biblioteca.jpg',
  './assets/previews/enciende-tu-cerebro-biblioteca.jpg',
  './assets/previews/jesus-es-biblioteca.jpg',
  './assets/previews/jesus-es.jpg',
  './assets/previews/como-esta-tu-alma.jpg',
  './assets/previews/asegure-el-exito-en-su-matrimonio-antes-de-casarse.png'
];
/* Los libros nuevos de libros.json también quedan disponibles sin conexión, sin editar esta lista. */
async function precacheCatalogo(cache) {
  try {
    const response = await fetch('./libros.json', { cache: 'no-store' });
    if (!response.ok) return;
    const data = await response.json();
    const rutas = new Set();
    (data.libros || []).forEach(libro => {
      if (!libro || !libro.archivo) return;
      rutas.add('./' + libro.archivo);
      if (/-json\.html$/.test(libro.archivo)) rutas.add('./' + libro.archivo.replace(/\.html$/, '.json'));
      if (libro.preview_imagen) rutas.add('./' + libro.preview_imagen);
    });
    await Promise.all(Array.from(rutas).map(ruta => cache.add(ruta).catch(() => {})));
  } catch (error) {}
}
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CORE_CACHE).then(cache => cache.addAll(CORE_ASSETS).then(() => precacheCatalogo(cache))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => ![CORE_CACHE, RUNTIME_CACHE].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
async function networkFirst(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  try {
    const response = request.mode === 'navigate'
      ? await Promise.race([
          fetch(request),
          new Promise((_, reject) => setTimeout(() => reject(new Error('La red tardó demasiado.')), 4000))
        ])
      : await fetch(request);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request) || await caches.match(request);
    if (cached) return cached;
    if (request.mode === 'navigate') {
      return new URL(request.url).pathname === '/biblioteca/'
        ? caches.match('/biblioteca/', { ignoreSearch: true })
        : caches.match('./index.html');
    }
    throw error;
  }
}
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) {
    const cache = await caches.open(RUNTIME_CACHE);
    cache.put(request, response.clone());
  }
  return response;
}
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' || url.pathname.endsWith('/libros.json') || url.pathname.includes('/libros/') || /\/assets\/[^/]+\.(css|js)$/.test(url.pathname)) {
    event.respondWith(networkFirst(request));
    return;
  }
  if (url.pathname.includes('/assets/icons/') || url.pathname.includes('/assets/previews/') || url.pathname.includes('/assets/portadas-2027/') || url.pathname.endsWith('/manifest.webmanifest')) {
    event.respondWith(cacheFirst(request));
  }
});
