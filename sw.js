/* Nyoota Terrain · service worker · V150 · 82e29de28507
   Hors réseau, l'application s'ouvre depuis ce cache. Il ne contient QUE le code (aucune donnée : les données vivent
   dans la mémoire du téléphone, et la révocation efface tout, ce cache compris). Les appels à la base ne passent jamais par ici. */
const CACHE = 'nyoota-terrain-V150-82e29de28507';
const FICHIERS = ["./","index.html","manifest.webmanifest","icone-192.png","icone-512.png","icone-masque-512.png","icone-180.png"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE && x !== 'nyoota-partage').map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  /* Partage du téléphone : la capture est posée dans une boîte locale, rien ne part sur le réseau.
     Un envoi venu d'un autre site (il porte son adresse d'origine) est refusé. */
  if (r.method === 'POST' && u.origin === self.location.origin && /\/partage$/.test(u.pathname)) {
    const venu = r.referrer && r.referrer !== 'about:client' ? new URL(r.referrer).origin : '';
    e.respondWith((async () => {
      try {
        if (!venu || venu === self.location.origin) {
          const f = await r.formData(), c = await caches.open('nyoota-partage'); let i = 0;
          for (const x of f.getAll('capture').slice(0, 8))
            if (x && x.size && x.size < 15e6 && /^image\//.test(x.type)) await c.put('./_partage/' + Date.now() + '-' + (i++), new Response(x, { headers: { 'Content-Type': x.type } }));
          const t = [f.get('titre'), f.get('texte')].filter(Boolean).join('\n').slice(0, 4000);
          if (t) await c.put('./_partage/' + Date.now() + '-t', new Response(t, { headers: { 'Content-Type': 'text/plain;charset=utf-8' } }));
        }
      } catch (_) {}
      return Response.redirect('./?partage=1', 303);
    })());
    return;
  }
  if (r.method !== 'GET' || u.origin !== self.location.origin) return;          /* la base, les cartes : jamais en cache */
  if (r.mode === 'navigate') {                                                   /* la page : le réseau d'abord, le cache sinon */
    e.respondWith(fetch(r).then(rep => { if (rep && rep.ok) { const c = rep.clone(); caches.open(CACHE).then(x => x.put('./', c)); } return rep; })
      .catch(() => caches.match('./', { ignoreSearch: true }).then(m => m || caches.match('index.html', { ignoreSearch: true }))));
    return;
  }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(m => m || fetch(r)));
});
