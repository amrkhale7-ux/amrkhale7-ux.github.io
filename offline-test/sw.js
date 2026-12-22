/* TEST COPY of /sw.js for /offline-test/ only */
/* oyka service worker: the site opens with no internet, and any file a student opened or downloaded opens again offline.
   - pages and JSON (library, settings, quiz): from the network first, so new files show straight away; the last saved copy when offline or the net hangs
   - files with ?v= in the address: saved copy first, they never change under the same address
   - pdf.js, vendor, pdf-lib: saved copy first, refreshed quietly in the background
   - PDFs in /files/: saved only when the student opens or downloads one (the page marks those requests with X-Oyka-Keep),
     checked against the server when online so a re-uploaded file replaces the old copy
   - admin, CMS, stats and version.json are left alone; calls to Google (analytics, comments) are not touched */
const APP='oyka-test-app-v2',FILES='oyka-test-files-v1',FONTS='oyka-test-fonts-v1',KEEP=[APP,FILES,FONTS];
/* small on purpose, so the worker is ready within a second or two; pdf.js and the rest come with the page's warm list */
const CORE=['/offline-test/','/manifest.webmanifest?v=2','/favicon.svg','/icon-192.png?v=2','/apple-touch-icon.png?v=2','/settings.json','/library.json'];
const SKIP=/^\/(admin|cms|stats)(\/|\.html|$)|^\/(version\.json|cms-config\.yml|sw\.js)$/;
const WAIT=4000;

self.addEventListener('install',e=>{self.skipWaiting();
 e.waitUntil(caches.open(APP).then(c=>Promise.all(CORE.map(u=>fetch(u,{cache:'no-cache'}).then(r=>r.ok?c.put(u,r):0).catch(()=>{})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('oyka-test-')&&!KEEP.includes(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const isPdf=u=>u.pathname.startsWith('/files/')&&/\.pdf$/i.test(u.pathname);
const versioned=u=>/[?&]v=/.test(u.search);
const libs=u=>/^\/(pdfjs|vendor|pdflib)\//.test(u.pathname);
const keyOf=(r,u)=>r.mode==='navigate'&&(u.pathname==='/offline-test/'||u.pathname==='/offline-test/index.html')?'/offline-test/':u.pathname+u.search;

/* keep one copy per address: a new ?v= replaces the old one */
async function put(c,key,res){try{await c.put(key,res);if(!key.includes('?'))return;const p=key.split('?')[0];
 for(const k of await c.keys()){const ku=new URL(k.url);if(ku.pathname===p&&ku.pathname+ku.search!==key)await c.delete(k)}}catch(e){}}
async function saved(c,key){return (await c.match(key))||(await c.match(key,{ignoreSearch:true}))}

async function netFirst(e,key){const r=e.request,c=await caches.open(APP);
 const net=fetch(r).then(res=>{if(res.ok&&res.type==='basic')e.waitUntil(put(c,key,res.clone()));return res});
 const exact=await saved(c,key),hit=exact||(r.mode==='navigate'?await c.match('/offline-test/'):null);
 if(!hit)return net;
 return Promise.race([net.then(res=>res.ok||!exact?res:exact,()=>hit),sleep(WAIT).then(()=>hit)])}

async function cacheFirst(e,key,refresh){const c=await caches.open(APP),hit=await c.match(key);
 const net=()=>fetch(e.request).then(res=>{if(res.ok&&res.type==='basic')e.waitUntil(put(c,key,res.clone()));return res});
 if(hit){if(refresh)e.waitUntil(net().catch(()=>{}));return hit}
 return net()}

async function fonts(e){const c=await caches.open(FONTS),hit=await c.match(e.request);
 const net=fetch(e.request).then(res=>{if(res.ok||res.type==='opaque')e.waitUntil(c.put(e.request,res.clone()).catch(()=>{}));return res});
 if(hit){e.waitUntil(net.catch(()=>{}));return hit}return net}

/* a byte range out of a saved PDF, for pdf.js and Safari */
async function slice(res,range){const m=/bytes=(\d*)-(\d*)/.exec(range||''),b=await res.blob(),n=b.size;
 if(!m||(m[1]===''&&m[2]===''))return res;
 const a=m[1]===''?Math.max(0,n-(+m[2])):+m[1],z=m[1]===''||m[2]===''?n-1:Math.min(+m[2],n-1);
 if(a>=n||a>z)return new Response('',{status:416,headers:{'Content-Range':'bytes */'+n}});
 return new Response(b.slice(a,z+1),{status:206,headers:{'Content-Type':'application/pdf','Content-Range':`bytes ${a}-${z}/${n}`,'Content-Length':String(z-a+1),'Accept-Ranges':'bytes'}})}

function tell(msg){self.clients.matchAll({includeUncontrolled:true}).then(cs=>cs.forEach(c=>c.postMessage(msg))).catch(()=>{})}
function keepFile(e,c,key,res){e.waitUntil(c.put(key,res).then(()=>tell({oykaSaved:key})).catch(()=>{}))}

/* is the saved copy still the one on the server? a cheap 304 check, at most WAIT ms */
async function fresh(e,c,key,hit){const et=hit.headers.get('etag'),lm=hit.headers.get('last-modified'),h={};
 if(et)h['If-None-Match']=et;else if(lm)h['If-Modified-Since']=lm;else return hit;
 const chk=fetch(key,{headers:h,cache:'no-store'}).then(res=>{if(res.status===200){keepFile(e,c,key,res.clone());return res}return hit},()=>hit);
 return Promise.race([chk,sleep(WAIT).then(()=>hit)])}

async function pdf(e,u){const r=e.request,key=u.pathname,range=r.headers.get('range'),keep=r.headers.get('x-oyka-keep')==='1'||r.mode==='navigate';
 const c=await caches.open(FILES),hit=await c.match(key);
 if(hit){if(range)return slice(hit,range);return keep?fresh(e,c,key,hit):hit}
 if(!keep||range)return fetch(r);
 busy.add(key);
 const res=await fetch(key,{cache:'no-cache'}).catch(x=>{busy.delete(key);throw x});
 if(res.status===200)e.waitUntil(c.put(key,res.clone()).then(()=>tell({oykaSaved:key})).catch(()=>{}).finally(()=>busy.delete(key)));else busy.delete(key);
 return res}

self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com')return e.respondWith(fonts(e));
 if(u.origin!==location.origin||SKIP.test(u.pathname))return;
 if(isPdf(u))return e.respondWith(pdf(e,u));
 const key=keyOf(r,u);
 if(r.mode!=='navigate'&&(versioned(u)||libs(u)))return e.respondWith(cacheFirst(e,key,!versioned(u)));
 e.respondWith(netFirst(e,key))});

/* a file opened or downloaded before this worker was in charge: the page asks again once it is */
const busy=new Set();
async function keepUrl(s){try{const u=new URL(s,location.origin);if(u.origin!==location.origin||!isPdf(u))return;const key=u.pathname,c=await caches.open(FILES);
 if(busy.has(key)||await c.match(key))return;busy.add(key);try{const res=await fetch(key,{cache:'no-cache'});if(res.status===200){await c.put(key,res);tell({oykaSaved:key})}}finally{busy.delete(key)}}catch(x){}}

/* the first visit loads before this worker is in charge: the page sends what it used so that is saved too */
self.addEventListener('message',e=>{const d=e.data||{};if(typeof d.oykaKeep==='string')return e.waitUntil(keepUrl(d.oykaKeep));if(!Array.isArray(d.oykaWarm))return;
 e.waitUntil(caches.open(APP).then(c=>Promise.all(d.oykaWarm.slice(0,80).map(async s=>{try{const u=new URL(s,location.origin);
  if(u.origin!==location.origin||SKIP.test(u.pathname)||isPdf(u))return;const key=u.pathname==='/offline-test/index.html'?'/offline-test/':u.pathname+u.search;if(await c.match(key))return;
  const res=await fetch(key);if(res.ok&&res.type==='basic')await put(c,key,res)}catch(x){}}))))});
