/* ==========================================================================
   Solis — a private link without a signal. The guests' own browser runs this
   beside the page, at solis.luxe/journey and nowhere else.

   The site is asked first, so that what is shown is what was last sent. Where it
   cannot be reached, or takes too long, what this phone kept is shown instead
   (js/door.js keeps it): the door, the stone, and the shut file, which only the
   link can open. The key is in the address, after the #. That part is cut off
   here before anything else is done: it is neither kept nor sent.
   ========================================================================== */
const BOX = 'solis', PATIENCE = 5000, HERE = new URL('./', self.location).href, OURS = /^(?:|index\.html|lapis\.jpg|onyx\.jpg|lapis-wide\.jpg|[0-9a-f]{24}\.bin)$/;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return; const u = e.request.url.split(/[?#]/)[0]; if (!u.startsWith(HERE)) return; const name = u.slice(HERE.length); if (!OURS.test(name)) return;
  e.respondWith(answer(name.replace('index.html', ''), e));
});
// Some networks answer for the site with a page of their own: a shut file is known by its first letters, and the door by its name.
async function real(name, r) { if (!r.ok || r.redirected) return false; if (/\.jpg$/.test(name)) return /^image\//.test(r.headers.get('Content-Type') || ''); const b = new Uint8Array(await r.clone().arrayBuffer()); return name ? b[0] === 83 && b[1] === 79 && b[2] === 76 && b[3] === 49 : new TextDecoder().decode(b).includes('SolisDoor'); }
async function answer(name, e) {
  const box = await caches.open(BOX), at = HERE + name, kept = await box.match(at); if (kept && /\.jpg$/.test(name)) return kept;   // the stones do not change
  const live = fetch(at + (name ? `?${Date.now()}` : ''), { cache: name ? 'no-store' : 'no-cache' }).then(async r => { if (r.status === 404 && name) { await box.delete(at); return r; } if (await real(name, r)) { await box.put(at, r.clone()); return r; } return kept || r; });
  if (!kept) return live; e.waitUntil(live.catch(() => {})); return Promise.race([live.catch(() => kept), new Promise(ok => setTimeout(ok, PATIENCE, kept))]);
}
