// Serves saved scans (/reports/<id>/<file>) from this browser's storage, so "Open report" links work
// with no server. Everything else goes to the network as usual.
const TYPES = { html: 'text/html; charset=utf-8', json: 'application/json', jsonl: 'application/x-ndjson', csv: 'text/csv; charset=utf-8', txt: 'text/plain' };

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

function getFile(key) {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open('logs-checker', 1);
    r.onupgradeneeded = () => { const db = r.result; db.createObjectStore('files'); db.createObjectStore('reports'); };
    r.onerror = () => reject(r.error);
    r.onsuccess = () => {
      const db = r.result;
      const g = db.transaction('files').objectStore('files').get(key);
      g.onsuccess = () => { db.close(); resolve(g.result); };
      g.onerror = () => { db.close(); reject(g.error); };
    };
  });
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || !url.pathname.startsWith('/reports/') || e.request.method !== 'GET') return;
  e.respondWith((async () => {
    const parts = decodeURIComponent(url.pathname).split('/').slice(2);
    const text = await getFile(parts.join('/')).catch(() => null);
    if (text == null) return new Response('This scan is not saved in this browser.', { status: 404, headers: { 'content-type': 'text/plain' } });
    return new Response(text, { headers: { 'content-type': TYPES[parts.at(-1).split('.').pop()] || 'text/plain' } });
  })());
});
