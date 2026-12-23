/* «احفظ المادة كلها»: one button in a subject that saves all its files on the device, so they open with no internet.
   Files go straight into the same cache the service worker reads (oyka-files-v1), so sw.js needs no change.
   One file at a time: stopping, a dropped connection or a full device never loses what is already saved. */
(function(){
const F='oyka-files-v1',$$=(s,r)=>[...(r||document).querySelectorAll(s)];
/* where the files are really kept; the preview swaps this for a stand-in */
const store=window.oykaKeepStore||{
 ok:()=>!window.oykaTestCopy&&'caches' in window&&'serviceWorker' in navigator&&window.isSecureContext!==false,
 get:(u,signal)=>fetch(u,{signal,cache:'no-cache'}),
 put:async(u,res)=>{const c=await caches.open(F);await c.put(u,res)}};
const norm=p=>{try{return decodeURIComponent(p)}catch(e){return p}};
const path=f=>new URL(f,location.origin).pathname;
const size=b=>(b/1048576).toFixed(b<1048576*9.95?1:0)+' MB';
/* Arabic counts: ملف واحد، ملفين، 3 ملفات، 13 ملف */
const count=n=>n===1?'ملف واحد':n===2?'ملفين':n+(n<=10?' ملفات':' ملف');
const TICK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>',DOWN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>';
const say={};let job=null;

function subject(si){const s=(window.oykaSecs||[])[si];if(!s)return null;
 const seen=new Set(),files=(s.files||[]).map(f=>f&&f.file).filter(f=>f&&/\.pdf$/i.test(f)&&f.charAt(0)==='/'&&!seen.has(f)&&seen.add(f));
 const H=window.oykaHave,left=files.filter(f=>!(H&&H.has(f)));
 const sz=f=>{const e=document.querySelector(`.sz[data-f="${CSS.escape(f)}"]`);return e?+e.dataset.b||0:0};
 const known=left.every(sz);return{name:s.name,files,left,sz,bytes:known?left.reduce((a,f)=>a+sz(f),0):0}}

function html(si,s){const n=s.files.length;
 if(job&&job.si===si){const d=n-s.left.length,p=Math.round(job.part*100);
  return `<div class="kr"><b role="status">بيحفظ ملف ${Math.min(d+1,n)} من ${n}</b><button type="button" data-ks="stop">وقّف</button></div><div class="kp" role="progressbar" aria-label="حفظ المادة" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><i style="width:${p}%"></i></div><small>سيب الصفحة مفتوحة لحد ما يخلص.</small>`}
 if(!s.left.length)return `<div class="kd" role="status">${TICK}<b>المادة كلها بتفتح من غير نت</b></div>`;
 const some=s.left.length<n,sub=(some?`فاضل ${count(s.left.length)} من ${n}`:count(n))+(s.bytes?' · '+size(s.bytes):'');
 return `<button type="button" class="kb1" data-ks="go"${job?' disabled':''}>${DOWN}<span><b>${some?'كمّل حفظ المادة':'احفظ المادة كلها'}</b><small>${job?'استنى لما المادة التانية تخلص':(some?'':'تفتح من غير نت · ')+sub}</small></span></button>${say[si]?`<p role="alert">${say[si]}</p>`:''}`}

/* only touches the page when something changed, because the list is being watched */
function paint(){if(!store.ok())return;$$('#list section[data-si]').forEach(sec=>{const si=+sec.dataset.si,pts=sec.querySelector('.parts');if(!pts)return;const s=subject(si);if(!s||s.files.length<2)return;
 let b=sec.querySelector('.ofs');if(!b){b=document.createElement('div');b.className='ofs';b.dataset.si=si;pts.after(b)}
 const h=html(si,s);if(b._h===h)return;
 const run=job&&job.si===si&&b.querySelector('.kp');
 if(run){/* keep the bar and the stop button in place while it moves */const t=document.createElement('div');t.innerHTML=h;const p=t.querySelector('.kp'),v=p.getAttribute('aria-valuenow');
  run.setAttribute('aria-valuenow',v);run.firstChild.style.width=v+'%';const l=t.querySelector('b').textContent,o=b.querySelector('b');if(o.textContent!==l)o.textContent=l}
 else{const had=b.contains(document.activeElement);b.innerHTML=h;if(had){const k=b.querySelector('[data-ks]:not([disabled])');if(k)k.focus({preventScroll:true})}}
 b._h=h})}

const full=e=>e&&(e.name==='QuotaExceededError'||e.code===22);
async function one(f,signal,on){const res=await store.get(path(f),signal);if(!res.ok||res.status!==200)throw new Error('http '+res.status);
 const want=+res.headers.get('content-length')||0,enc=res.headers.get('content-encoding');let blob;
 if(res.body&&res.body.getReader){const r=res.body.getReader(),parts=[];let got=0;for(;;){const{done,value}=await r.read();if(done)break;parts.push(value);got+=value.length;on(got)}
  if(want&&!enc&&got<want)throw new Error('cut');blob=new Blob(parts,{type:'application/pdf'})}
 else blob=await res.blob();
 if(signal.aborted)throw new DOMException('stop','AbortError');
 const h=new Headers();['etag','last-modified'].forEach(k=>{const v=res.headers.get(k);if(v)h.set(k,v)});h.set('Content-Type','application/pdf');h.set('Content-Length',String(blob.size));
 await store.put(path(f),new Response(blob,{status:200,headers:h}))}

async function start(si){if(job)return;const s=subject(si);if(!s||!s.left.length)return;delete say[si];
 if(navigator.onLine===false){say[si]='مفيش نت دلوقتي. أول ما يرجع دوس تاني.';return paint()}
 const me=job={si,part:0,ac:new AbortController()};paint();
 let lock=null;
 try{
  /* the browser says how much room this site may use; a phone that is truly full only says so on the write itself */
  try{const e=await navigator.storage.estimate();if(s.bytes&&e&&e.quota&&e.quota-(e.usage||0)<s.bytes*1.1){say[si]=`مفيش مساحة كفاية على جهازك. المادة محتاجة ${size(s.bytes)}.`;return}}catch(e){}
  try{lock=await navigator.wakeLock.request('screen')}catch(e){}
  try{if(!/Firefox/i.test(navigator.userAgent))navigator.storage.persist().catch(()=>{})}catch(e){}
  const n=s.files.length,had=n-s.left.length;let ok=0,row=0;const bad=[];
  const prog=x=>{me.part=Math.min(1,(had+ok+x)/n);if(!me.t)me.t=setTimeout(()=>{me.t=0;paint()},120)};prog(0);
  for(const f of s.left){let done=false;
   for(let t=0;t<2&&!done;t++){try{await one(f,me.ac.signal,g=>{const z=s.sz(f);prog(z?Math.min(.98,g/z):0)});done=true}
    catch(e){if(me.ac.signal.aborted)return;
     if(full(e)){say[si]='جهازك مفيهوش مساحة. فضّي شوية ودوس تاني، واللي اتحفظ محفوظ.';return}
     if(navigator.onLine===false){say[si]='النت فصل. اللي اتحفظ محفوظ، وكمّل لما يرجع.';return}}}
   if(done){ok++;row=0;if(window.oykaHave)window.oykaHave.add(f);prog(0)}
   else{bad.push(f);if(++row>1){say[si]='النت ضعيف ووقف الحفظ. اللي اتحفظ محفوظ، ودوس عشان تكمّل.';return}}}
  if(bad.length)say[si]=`${count(bad.length)} ما اتحفظش. دوس عشان تجرّب تاني.`;
  quiz(s)
 }finally{clearTimeout(me.t);job=null;try{if(lock)lock.release()}catch(e){}paint()}}

/* the subject's questions too, so its tests open offline */
function quiz(s){try{const QI=(window.oykaMcqApi||{}).QI||{},u=s.files.map(f=>QI[f]&&QI[f].q).filter(Boolean);if(!u.length||window.oykaKeepStore)return;
 navigator.serviceWorker.ready.then(r=>r.active&&r.active.postMessage({oykaWarm:u})).catch(()=>{})}catch(e){}}

/* one file at a time, for «يفتح من غير نت» on each card */
window.oykaKeep1={ok:()=>store.ok(),save:(f,signal,on)=>one(f,signal,on||(()=>{})),quiz:fs=>quiz({files:fs})};
document.addEventListener('click',e=>{const b=e.target.closest('.ofs [data-ks]');if(!b)return;const si=+b.closest('.ofs').dataset.si;
 if(b.dataset.ks==='stop'){if(job)job.ac.abort()}else start(si)});
['oyka:built','oyka:have','oyka:size','oyka:quiz'].forEach(k=>document.addEventListener(k,()=>paint()));
paint();
})();
