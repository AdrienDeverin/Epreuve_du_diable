// Service worker minimal : l'appli fonctionne hors ligne après la première visite.
// - Pages : réseau d'abord (pour recevoir les mises à jour), cache si hors ligne.
// - Autres fichiers : cache d'abord, puis mise à jour en arrière-plan.
const CACHE = 'epreuves-v3';

// La première visite charge le JS et le CSS avant que ce service worker soit actif : on les met
// donc en cache dès l'installation. Leurs noms changent à chaque version, on les lit dans index.html.
async function precache() {
  const cache = await caches.open(CACHE);
  const page = await fetch('./index.html', { cache: 'reload' });
  if (!page.ok) throw new Error(`index.html : ${page.status}`);
  const html = await page.clone().text();
  const files = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((m) => m[1]);
  await cache.addAll([...new Set(['./', ...files])]);
  await cache.put('./index.html', page);
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache());
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Vidéos : laissées au navigateur (lecture par morceaux, non mise en cache)
  if (req.headers.has('range') || new URL(req.url).pathname.includes('/videos/')) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    // ignoreVary : un en-tête « Vary: Origin » ferait rater le JS et le CSS mis en cache à l'installation
    caches.match(req, { ignoreVary: true }).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
