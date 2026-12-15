/* oyka service worker: lets the site install as a home-screen app.
   It only steps in for page loads: always from the network, and the last copy of the home page if the phone is offline. */
const C='oyka-shell-v1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.mode!=='navigate')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
 e.respondWith(fetch(r).then(res=>{if(res.ok&&(u.pathname==='/'||u.pathname==='/index.html')){const cp=res.clone();caches.open(C).then(c=>c.put('/',cp)).catch(()=>{})}return res})
  .catch(()=>caches.match('/').then(m=>m||Response.error())))});
