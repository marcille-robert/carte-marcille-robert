// Service worker : la carte reste utilisable sans réseau (bord de l'étang).
// Stratégie : réseau d'abord (pour avoir la dernière version), cache si le réseau ne répond pas.
const CACHE = 'marcille-robert-3b26a82e01';
const FICHIERS = ['./', 'index.html', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const reseau = fetch(r).then(rep => { if (rep.ok) cache.put(r, rep.clone()); return rep; });
    const garde = await cache.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' ? await cache.match('index.html') : null);
    if (!garde) return reseau;
    // réseau lent ou absent : on sert la copie locale au bout de 3 s
    return Promise.race([reseau.catch(() => garde), new Promise(ok => setTimeout(() => ok(garde), 3000))]);
  })());
});
