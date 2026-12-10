/* Enjeu : marche sans réseau. VERSION est écrite par publie.py. */
const VERSION = 'a4e8e7576b', CODE = 'enjeu-code-' + VERSION, DONNEES = 'enjeu-donnees';
const FICHIERS = ['./', 'style.css?v=' + VERSION, 'moteur.js?v=' + VERSION, 'outils.js?v=' + VERSION, 'fil.js?v=' + VERSION, 'app.js?v=' + VERSION, 'manifest.webmanifest', 'logo.svg', 'icone-180.png', 'icone-512.png'];
self.addEventListener('install', e => e.waitUntil((async () => {
  await (await caches.open(CODE)).addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })));
  const d = await caches.open(DONNEES); await Promise.allSettled(['contenu.json', 'cartes.json', 'photos/credits.json'].map(f => d.add(new Request(f, { cache: 'reload' }))));
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('enjeu-code-') && k !== CODE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => {
  if (e.data === 'prends') self.skipWaiting();
  else if (e.data && e.data.photos) e.waitUntil(precharge(e.data.photos));
});
let charge = false;
async function precharge(ids) {
  if (charge) return; charge = true;
  try { const c = await caches.open(DONNEES); for (const id of ids) for (const u of [`photos/v/${id}.webp`, `photos/${id}.webp`]) if (!await c.match(u)) { try { const r = await fetch(u); if (r.ok) await c.put(u, r); } catch (e) { return; } await new Promise(r => setTimeout(r, 120)); } }
  finally { charge = false; }
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (u.searchParams.has('frais')) return e.respondWith((async () => {   // réseau d'abord, et on garde la nouvelle version
    const r = await fetch(e.request); if (r.ok) { const c = await caches.open(DONNEES); await c.put(u.origin + u.pathname, r.clone()); } return r;
  })());
  e.respondWith((async () => {
    const page = e.request.mode === 'navigate';
    const d = await (await caches.open(CODE)).match(page ? './' : e.request) || await (await caches.open(DONNEES)).match(e.request, { ignoreSearch: true });
    if (d) return d;
    const r = await fetch(e.request);
    if (r.ok && /\.(json|webp)$/.test(u.pathname)) (await caches.open(DONNEES)).put(e.request, r.clone());
    return r;
  })());
});
