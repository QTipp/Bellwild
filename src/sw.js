// Offline play, for the game on a web address of its own.
// What it needs to open is kept from the first visit, and so is whatever it fetches for itself after that. Once it is on the Home Screen the page asks for the rest, a few files at a time (src/begin.js).
// Each file is kept by its own contents. A newer version fetches only what has changed, and a visit that is cut short carries on where it stopped.
const FILES = __FILES__, NAME = 'bellwild-files', HERE = new URL('./', self.location).pathname, FIRST = /^(index\.html|app\.js|style\.css|manifest\.webmanifest|fonts\/.+)$/;
const key = f => `${new URL(f, self.location).href}?v=${FILES[f]}`, open = () => caches.open(NAME), failed = new Set();
const stamp = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 6).map(x => x.toString(16).padStart(2, '0')).join('');
/** Keeps one file, but only if it is the very one this version was made with. Just after an update a host may still hand out an old one. */
async function keep(c, f, r) {
  r ??= await fetch(f, { cache: 'no-cache' }); if (!r.ok) throw new Error(`${f}: ${r.status}`); const b = await r.arrayBuffer(); if (await stamp(b) !== FILES[f]) throw new Error(`${f} is from another version`);
  await c.put(key(f), new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type') ?? 'application/octet-stream', 'Content-Length': String(b.byteLength) } }));
}
/** A few more of those still to come. Says how many are left, and how many it got this time. */
async function more() {
  const c = await open(), have = new Set((await c.keys()).map(q => q.url)), need = Object.keys(FILES).filter(f => !have.has(key(f))); let some = need.filter(f => !failed.has(f)).slice(0, 6), got = 0; if (!some.length) { failed.clear(); some = need.slice(0, 1); }
  for (const f of some) try { await keep(c, f); got++; } catch { failed.add(f); } return { left: need.length - got, got, all: Object.keys(FILES).length };
}
self.addEventListener('install', e => e.waitUntil(open().then(c => Promise.all(Object.keys(FILES).filter(f => FIRST.test(f)).map(async f => { if (!(await c.match(key(f)))) await keep(c, f); })))));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('bellwild-') && k !== NAME) await caches.delete(k); const c = await open(), now = new Set(Object.keys(FILES).map(key)); for (const q of await c.keys()) if (!now.has(q.url)) await c.delete(q); await self.clients.claim(); })()));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); else if (e.data === 'more') e.waitUntil(more().then(q => e.source?.postMessage({ bellwild: q })).catch(() => 0)); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(HERE)) return; const f = decodeURIComponent(u.pathname.slice(HERE.length)) || 'index.html'; if (!Object.hasOwn(FILES, f)) return;
  e.respondWith((async () => { const c = await open(), kept = await c.match(key(f)); if (kept) return kept; const r = await fetch(u.pathname, { cache: 'no-cache' }); if (r.ok) try { e.waitUntil(keep(c, f, r.clone()).catch(() => 0)); } catch { /* it can be kept another time */ } return r; })());
});
