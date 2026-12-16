/* Service worker: guarda a página e as bibliotecas para o app abrir sem internet.
   Com internet busca sempre a versão nova (prazo de 6 s); sem internet usa a cópia guardada.
   Chamadas ao Supabase (outro domínio) não passam por aqui. */
const CACHE = 'relato-desvios-v2';
const ARQUIVOS = ['./', 'index.html', 'manifest.json', 'icon-180.png', 'icon-512.png',
  'js/config.js', 'js/core.js', 'js/api.js', 'js/xlsx.js', 'js/pdf.js', 'js/charts.js', 'js/app.js', 'js/admin.js',
  'lib/pdf-lib.min.js', 'lib/qrcode.js', 'js/qr.js', 'logo.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function comPrazo(p, ms) {
  return new Promise((ok, falha) => {
    const t = setTimeout(() => falha(new Error('prazo')), ms);
    p.then(r => { clearTimeout(t); ok(r); }, e => { clearTimeout(t); falha(e); });
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const chave = req.mode === 'navigate' ? new URL('index.html', self.registration.scope).href : u.origin + u.pathname;
    try {
      const r = await comPrazo(fetch(req, { cache: 'no-store' }), 6000);
      if (r.ok) c.put(chave, r.clone());
      return r;
    } catch (err) {
      const guardado = await c.match(chave, { ignoreSearch: true });
      if (guardado) return guardado;
      throw err;
    }
  })());
});
