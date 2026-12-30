// Minhas Finanças (versão Beta) © 2026 Maicon (github.com/maicon-ls). Todos os direitos reservados. Cópia para teste interno; não redistribuir nem modificar sem autorização do autor.
// Cache para funcionar offline. Mude a versão a cada atualização do app.
const CACHE = 'meusgastos-beta-v18';
const FILES = ['./', 'index.html', 'css/styles.css', 'js/store.js', 'js/app.js', 'js/stats.js', 'termos.html', 'js/brands.js', 'js/icons.js', 'manifest.webmanifest',
  'fonts/inter-400.woff2', 'fonts/inter-500.woff2', 'fonts/inter-600.woff2', 'fonts/inter-700.woff2', 'fonts/inter-800.woff2', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
// rede primeiro (pega atualizações), cache se estiver offline
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const same = new URL(e.request.url).origin === location.origin;
  const host = new URL(e.request.url).hostname;
  if (host === 'api.bcb.gov.br' || host.endsWith('goatcounter.com') || host === 'gc.zgo.at') return; // taxas do Banco Central vão direto para a rede
  e.respondWith(fetch(e.request, same ? { cache: 'no-cache' } : undefined).then((r) => {
    const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
