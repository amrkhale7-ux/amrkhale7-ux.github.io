/* oyka account: optional sign-in with Google, and progress that follows the student to any device.
 * No Firebase SDK: a few calls to Google's own addresses, so nothing heavy loads and the site keeps opening with no internet.
 * Sign-in leaves the page for Google and comes back to /login.html (no pop-up: phones and the installed app block them).
 * What is kept in the account: name, email and what fx/account-core.js lists. Device id, theme, offline files and half-done tests stay here.
 * CFG is the site's public Firebase address (not a secret); the database rules let each student read and write only their own record.
 * Everything here is off when CFG is empty. */
(function(){'use strict';
const CFG=window.oykaFire||{key:'AIzaSyCi2ZXjJ51tMk1iK15QHT8z8fwe5CoTWr0',project:'oyka-87d6e'},C=window.oykaCore,LOGIN=document.documentElement.dataset.login==='1';
const ACC='oyka_acc',SYN='oyka_sync',OWN='oyka_own',PEND='oyka_in',BOX='oyka_box_';
const MIN=6e4,GAP=5*MIN,PULL=10*MIN,LIMIT=900000;
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const jg=k=>{try{return JSON.parse(ls.get(k)||'null')}catch(e){return null}},js=(k,v)=>ls.set(k,JSON.stringify(v));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const err=(code,x)=>Object.assign(new Error(code),{code},x);

/* ---------- the network ---------- */
const IDT='https://identitytoolkit.googleapis.com/v1/accounts:',DOC=`projects/${CFG.project}/databases/(default)/documents`,FS='https://firestore.googleapis.com/v1/'+DOC;
async function call(u,o){let r,j=null;const ac=new AbortController(),t=setTimeout(()=>ac.abort(),20000);
  try{const f=k=>fetch(u,{...o,cache:'no-store',signal:ac.signal,...(k?{keepalive:true}:{})}),k=o&&o.keep;if(o)delete o.keep;try{r=await f(k)}catch(e){if(!k||ac.signal.aborted)throw e;r=await f()}j=await r.json().catch(()=>null)}catch(e){throw err('net')}finally{clearTimeout(t)}
  if(!r.ok){const m=String(j&&j.error&&(j.error.status||'')+' '+(j.error.message||j.error)||'');throw err(r.status===404?'none':r.status===409||/FAILED_PRECONDITION|ALREADY_EXISTS|ABORTED/.test(m)?'conflict':r.status===401||/TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN|UNAUTHENTICATED/.test(m)?'auth':r.status===429||r.status>=500?'busy':'refused',{m})}
  return j}
const post=(u,b,h)=>{const s=JSON.stringify(b);return call(u,{method:'POST',headers:{'content-type':'application/json',...h},body:s,keep:!!h&&s.length<2e4})};
const T=window.oykaCloud||{
  start:back=>post(IDT+'createAuthUri?key='+CFG.key,{providerId:'google.com',continueUri:back,customParameter:{prompt:'select_account'}}).then(j=>({url:j.authUri,sid:j.sessionId})),
  finish:(href,sid)=>post(IDT+'signInWithIdp?key='+CFG.key,{requestUri:href,sessionId:sid,returnSecureToken:true}).then(j=>({u:j.localId,e:j.email||'',n:j.firstName||j.displayName||'',r:j.refreshToken,t:j.idToken,x:Date.now()+(+j.expiresIn||3600)*1000})),
  token:r=>call('https://securetoken.googleapis.com/v1/token?key='+CFG.key,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:r})}).then(j=>({r:j.refresh_token,t:j.id_token,x:Date.now()+(+j.expires_in||3600)*1000})),
  get:(u,t)=>call(FS+'/progress/'+u,{headers:{authorization:'Bearer '+t}}).then(j=>({p:j.fields&&j.fields.p&&j.fields.p.stringValue||'{}',ut:j.updateTime}),e=>{if(e.code==='none')return {p:'{}',ut:null};throw e}),
  put:(u,t,p,ut)=>post(FS+':commit',{writes:[{update:{name:DOC+'/progress/'+u,fields:{p:{stringValue:p},v:{integerValue:'1'}}},currentDocument:ut?{updateTime:ut}:{exists:false}}]},{authorization:'Bearer '+t}).then(j=>((j.writeResults||[])[0]||{}).updateTime||j.commitTime)};
const READY=!!(C&&(window.oykaCloud||(CFG.key&&CFG.project)));

/* ---------- this device ---------- */
const LOCAL=/^oyka_(run_|hid$)/;
function read(extra){const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(C.KEY.test(k)||extra&&LOCAL.test(k))o[k]=localStorage.getItem(k)}return o}
const cookie=()=>{const n=ls.get('oyka_name');try{document.cookie='oyka_name='+(n?encodeURIComponent(n)+';max-age=34560000':';max-age=0')+';path=/;SameSite=Lax'+(location.protocol==='https:'?';Secure':'')}catch(e){}};
/* puts o in place of what is there; false when the device is full, and then nothing is counted as saved */
function write(o,extra){let ok=true;const now=read(extra);for(const k in now)if(!(k in o))ls.del(k);for(const k in o)if(o[k]!==now[k])ok=ls.set(k,o[k])&&ok;if(o.oyka_name!==now.oyka_name)cookie();return ok}
const eq=(a,b)=>{const x=Object.keys(a),y=Object.keys(b);return x.length===y.length&&x.every(k=>a[k]===b[k])};
const acc=()=>jg(ACC),syn=()=>{const s=jg(SYN),a=acc();return s&&a&&s.u===a.u?s:{u:a&&a.u,b:{},ut:null,at:0,pt:0}};
const dirty=()=>{if(!acc())return false;const s=syn();return !s.at||!eq(C.merge(s.b,read(),s.b),s.b)};
/* someone else's progress is put aside whole, never mixed and never dropped */
const box=who=>js(BOX+who,{d:read(true),s:jg(SYN)});
function unbox(who){const b=jg(BOX+who);if(!b)return;const cur=read(true),d=b.d||{},m={...d,...cur,...C.merge({},cur,d)};if(!write(m,true))return;b.s&&b.s.u===who?js(SYN,b.s):ls.del(SYN);ls.del(BOX+who)}

/* ---------- sync ---------- */
let st='idle',fails=0,next=0,run=null;
const say=s=>{st=s;document.dispatchEvent(new CustomEvent('oyka:account'))};
async function token(a){if(a.t&&a.x-Date.now()>2*MIN)return a.t;const n=await T.token(a.r),c=acc();if(!c||c.u!==a.u)throw err('gone');Object.assign(c,n);js(ACC,c);return c.t}
async function once(pull){const a=acc();if(!a)return;const tk=await token(a);let force=pull;
  for(let i=0;i<5;i++){const s=syn();let r=s.b,ut=s.ut;
    if(force||!s.at||Date.now()-s.pt>PULL){const g=await T.get(a.u,tk);try{r=C.pick(JSON.parse(g.p)||{})}catch(e){throw err('refused')}ut=g.ut;s.pt=Date.now()}
    const l0=read(),n=C.merge(s.b,l0,r),p=JSON.stringify(n);
    if(!eq(n,r)||(!ut&&C.has(n))){if(new TextEncoder().encode(p).length>LIMIT)throw err('big');
      try{ut=await T.put(a.u,tk,p,ut)}catch(e){if(e.code!=='conflict')throw e;force=true;continue}}
    /* the student may have marked something, or signed out, while this was on its way */
    const c=acc();if(!c||c.u!==a.u)return;const l1=read(),f=eq(l1,l0)?n:C.merge(l0,l1,n);
    const ok=write(f);js(SYN,{u:a.u,b:ok?n:s.b,ut:ok?ut:s.ut,at:Date.now(),pt:s.pt});
    if(!eq(f,l1))document.dispatchEvent(new CustomEvent('oyka:synced'));
    return}
  throw err('busy')}
/* one tab at a time; but a tab the phone put to sleep in the middle must not hold the others up, the account refuses an outdated save anyway */
const locked=f=>{if(!navigator.locks||!window.AbortController)return f();const ac=new AbortController(),t=setTimeout(()=>ac.abort(),4000);let got=false;
  return navigator.locks.request('oyka-sync',{signal:ac.signal},()=>{got=true;clearTimeout(t);return f()}).catch(e=>{if(got)throw e;return f()})};
/* the hidden test copy writes down what happened last, to show it in «ملفي» */
function sync(pull){if(!READY||!acc())return Promise.resolve(false);if(run)return pull?run.then(()=>sync(true)):run;
  if(navigator.onLine===false){say('off');return Promise.resolve(false)}
  say('busy');
  return run=locked(()=>once(pull)).then(()=>{fails=0;next=0;say('ok');return true},e=>{fails++;next=Date.now()+(e.code==='net'?Math.min(300,5*2**fails)*1e3:Math.min(30,2**fails)*MIN);say(e.code==='auth'?'again':e.code==='big'?'big':e.code==='net'?'off':'late');return false}).finally(()=>{run=null})}
/* A mark, a finished test or a saved question is saved within a second, because the student may pick up another device right away.
   The page number and the mistakes bank change all the time while studying, so they wait: five minutes, leaving the page, or the next quick save.
   An open page looks for news from other devices when the student comes back to it, every minute for the first five minutes, then every five;
   never with a file or a test open, and not when nobody has touched the page for a quarter of an hour. The free plan counts every call. */
const SLOW=/^oyka_(pg_|last$|wrong$)/;
let hot=Date.now(),used=Date.now();
const studying=()=>document.documentElement.classList.contains('rd')||!!document.querySelector('.nm.qs:not(.pf)');
function news(){const s=syn();if(!s.at)return 2;const n=C.merge(s.b,read(),s.b);let k=0;for(const x of new Set([...Object.keys(n),...Object.keys(s.b)]))if(n[x]!==s.b[x])k=Math.max(k,SLOW.test(x)?1:2);return k}
function tick(why){if(!READY||!acc()||st==='again'||run)return;
  /* waiting after a failure is for the page left alone. The student coming back, or a new mark, tries at once: closing the app cuts a save off half way */
  if(Date.now()<next&&(why==='beat'||why==='hide'||why!=='online'&&st==='late'))return;const now=Date.now(),s=syn(),n=news(),pull=now-s.pt;
  if(why==='open'||why==='back'){hot=used=now;if(!studying()&&pull>2e3)return sync(true);return n>1?sync():why==='open'&&say('ok')}
  if(n>1||n&&(why==='hide'||why==='online'||now-s.at>GAP))return sync();
  if(why==='beat'&&!document.hidden&&!studying()&&now-used<15*MIN&&pull>(now-hot>5*MIN?GAP:document.querySelector('.nm.pf')?25e3:55e3))return sync(true)}
let sn=0;const soon=()=>{used=Date.now();if(!acc())return;clearTimeout(sn);sn=setTimeout(()=>run?soon():tick('mark'),120)};

/* ---------- in and out ---------- */
const APPS=/FBAN|FBAV|Instagram|WhatsApp|Snapchat|TikTok|musical_ly|BytedanceWebview|Line\/|; wv\)/i;
const installed=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
const inApp=()=>APPS.test(navigator.userAgent)||/iPhone|iPad/.test(navigator.userAgent)&&!/Safari\//.test(navigator.userAgent)&&!installed();
const MSG={net:'مفيش نت دلوقتي. أول ما يرجع دوس تاني.',app:'جوجل مابتسمحش بالدخول من جوه التطبيق ده. افتح الموقع من Safari أو Chrome، وادخل من هناك.',bad:'الدخول ما كملش. جرّب تاني بعد شوية.'};
async function signIn(){if(navigator.onLine===false)throw err('net');if(inApp())throw err('app');
  const g=await T.start(location.origin+'/login.html');let h='';try{h=new URL(g.url,location.href).host}catch(e){}
  if(!window.oykaCloud&&h!=='accounts.google.com'||!g.sid)throw err('refused');
  if(!js(PEND,{sid:g.sid,back:LOGIN?'/':location.pathname+location.hash,d:Date.now()}))throw err('refused');location.assign(g.url)}
const why=e=>MSG[e&&e.code]||MSG.bad;

/* back from Google, on /login.html. ask(summary) answers true when the progress already on this device is this student's */
async function arrive(href,ask){const p=jg(PEND),u=new URL(href),q=new URLSearchParams(u.search+'&'+u.hash.slice(1)),back=p&&/^\/(?!\/)/.test(p.back||'')?p.back:'/';
  if(q.get('error')){ls.del(PEND);throw err(q.get('error')==='access_denied'?'cancel':'refused',{back})}
  if(!p||!p.sid||Date.now()-p.d>30*MIN){if(acc())return back;throw err('lost',{back})}
  let a;try{a=await T.finish(href,p.sid)}catch(e){e.back=back;throw e}
  ls.del(PEND);if(!a.u||!a.r)throw err('refused',{back});
  await settle(a,ask);js(ACC,a);
  await Promise.race([sync(true),new Promise(r=>setTimeout(r,9000))]);return back}
async function settle(a,ask){const own=ls.get(OWN);if(own===a.u)return;
  const cur=read(),s=jg(SYN),kept=own&&s&&s.u===own&&eq(C.merge(s.b,cur,s.b),s.b);
  if(own&&!C.has(cur)||kept||C.has(cur)&&!await ask(sum(cur))){if(!box(own||'anon'))throw err('full');write({},true)}
  ls.del(SYN);ls.set(OWN,a.u);unbox(a.u)}
function sum(o){const n=(k,d)=>{try{return JSON.parse(o[k]||d)}catch(e){return JSON.parse(d)}};return {name:o.oyka_name||'',done:n('oyka_done','[]').length,tests:Object.keys(o).filter(k=>/^oyka_mcq_/.test(k)).length,saved:n('oyka_saved','[]').length}}
/* wipe: take the progress off this device too. What has not reached the account yet is put aside for the next sign-in, not lost */
async function signOut(wipe){const a=acc();if(!a)return 'out';if(run)await run;const ok=dirty()?await sync():true;
  if(!wipe){ls.del(ACC);return 'kept'}
  const safe=ok&&!dirty();if(!safe&&!box(a.u))return 'full';
  ls.del(ACC);ls.del(SYN);ls.del(OWN);write({},true);if(jg(BOX+'anon'))unbox('anon');return safe?'clean':'aside'}

window.oykaAcc={ready:READY,on:()=>READY&&!!acc(),me:acc,state:()=>st,at:()=>syn().at,sync,signIn,signOut,arrive,why,dirty,settle,tick};
if(!READY||LOGIN)return;

/* ---------- on the site ---------- */
const G='<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 8l4 4-4 4M14 12H4"/></svg>',BTN=G+'<span>ادخل بحساب جوجل</span>';
const wait='<span class="mo-fl"><span class="w">ثانية</span><span class="w">واحدة</span></span>';
async function go(b,msg){b.disabled=true;b.innerHTML=wait;msg.textContent='';try{await signIn()}catch(e){b.disabled=false;b.innerHTML=BTN;msg.textContent=why(e);if(e.code==='app'){const c=document.createElement('button');c.type='button';c.className='gcp';c.textContent='انسخ لينك الموقع';c.onclick=()=>copy(c);msg.append(' ',c)}}}
/* coming back with the phone's own back gesture shows the page as it was left */
addEventListener('pageshow',e=>{if(e.persisted)document.querySelectorAll('.gbt[disabled]').forEach(b=>{b.disabled=false;b.innerHTML=BTN})});
function onAsk(d){const f=d.querySelector('form');if(!f||f.querySelector('.gbt'))return;const a=acc(),ok=f.querySelector('.ok');
  if(a){if(a.n&&!f.elements.n.value)f.elements.n.value=a.n;const p=f.querySelector('h2+p');if(p)p.textContent='دخلت بحساب جوجل. تحب نناديك بإيه؟';return}
  /* inside WhatsApp, Telegram and the like Google refuses to sign anyone in, and that browser forgets sooner: the name stays first, with a way out */
  if(inApp()){ok.insertAdjacentHTML('afterend',`<p class="gin">انت فاتح oyka من جوه تطبيق تاني، والمتصفح ده ممكن ينساك. افتحه من ${/iPhone|iPad/.test(navigator.userAgent)?'Safari':'Chrome'} وادخل بجوجل عشان تتسجل مرة واحدة.<button type="button" class="gcp">انسخ لينك الموقع</button></p>`);
    const c=f.querySelector('.gin .gcp');c.onclick=()=>copy(c);return}
  const BIT='تقدمك بيرجعلك على أي جهاز تدخل منه. بنحفظ اسمك وإيميلك وصورة حسابك وتقدمك.',inp=f.elements.n;
  /* Google first, the typed name second. Someone who started typing before this file arrived keeps the page as it was */
  if(inp.value){ok.insertAdjacentHTML('afterend',`<div class="gor"><span>أو</span></div><button type="button" class="gbt">${BTN}</button><p class="gms" role="alert"></p><p class="gnt">${BIT}</p>`)}
  else{f.classList.add('g1st');const p=f.querySelector('h2+p');if(p)p.textContent='ادخل بجوجل مرة واحدة، ولو الموقع نسيك هترجع بنفس حسابك.';
    inp.insertAdjacentHTML('beforebegin',`<button type="button" class="gbt">${BTN}</button><p class="gms" role="alert"></p><p class="gnt">${BIT}</p><div class="gor"><span>أو اكتب اسمك بس</span></div>`)}
  const b=f.querySelector('.gbt');b.onclick=()=>go(b,f.querySelector('.gms'))}
const copy=c=>navigator.clipboard&&navigator.clipboard.writeText(location.origin+'/').then(()=>{c.textContent='اتنسخ'},()=>{});

/* the home page, for a student with only a name: one card that can be taken away. It comes back once after two weeks, then never */
const OFF='oyka_nolink';
function nudge(){const h=document.getElementById('home');let x=document.getElementById('acn');const o=jg(OFF)||{};
  if(!h||acc()||inApp()||!ls.get('oyka_name')||!C.has(read())||+o.n>1||Date.now()-(+o.d||0)<14*864e5){if(x)x.remove();return}
  if(x&&x.parentNode===h)return;if(x)x.remove();x=document.createElement('div');x.id='acn';
  x.innerHTML=`<div class="acx"><b>خلّي oyka يفتكرك</b><p>اسمك ودرجاتك محفوظين على المتصفح ده بس، ولو بياناته اتمسحت هتبدأ من الأول. ادخل بجوجل مرة واحدة وهيرجعولك.</p><button type="button" class="gbt">${BTN}</button><p class="gms" role="alert"></p><button type="button" class="acq" title="شيل الكارت" aria-label="شيل كارت الدخول بجوجل"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
  const c=document.getElementById('cont');if(c&&c.parentNode===h)c.after(x);else h.insertBefore(x,h.firstChild);
  const b=x.querySelector('.gbt');b.onclick=()=>go(b,x.querySelector('.gms'));
  x.querySelector('.acq').onclick=()=>{js(OFF,{n:(+(jg(OFF)||{}).n||0)+1,d:Date.now()});x.remove();const n=document.querySelector('#home .tile');if(n)n.focus({preventScroll:true})}}
let nT=0;const nsoon=()=>{clearTimeout(nT);nT=setTimeout(nudge,120)};
['oyka:built','oyka:account','oyka:synced','oyka:quiz'].forEach(n=>document.addEventListener(n,nsoon));
const ago=t=>{const m=Math.round((Date.now()-t)/MIN);return m<1?'دلوقتي':m<60?`من ${m===1?'دقيقة':m===2?'دقيقتين':m<=10?m+' دقايق':m+' دقيقة'}`:m<1440?`من ${(h=>h===1?'ساعة':h===2?'ساعتين':h<=10?h+' ساعات':h+' ساعة')(Math.round(m/60))}`:'من '+(d=>d===1?'يوم':d===2?'يومين':d<=10?d+' أيام':d+' يوم')(Math.round(m/1440))};
function line(){const at=syn().at;return st==='busy'?'بيتحفظ…':st==='again'?'محتاج تدخل تاني عشان تقدمك يفضل يتحفظ.':st==='big'?'تقدمك أكبر من المساحة المتاحة. شيل شوية أسئلة محفوظة وهيتحفظ.':st==='off'||navigator.onLine===false?'مفيش نت. تقدمك على الجهاز، وهيتحفظ في حسابك أول ما النت يرجع.':st==='late'?'لسه ما اتحفظش في حسابك. هنجرّب تاني لوحدنا.':at?(dirty()?'فيه جديد هيتحفظ كمان شوية. آخر حفظ ':'محفوظ في حسابك. آخر حفظ ')+ago(at)+'.':'لسه ما اتحفظش.'}
let out=false;
function card(x){const a=acc();if(!x)return;
  if(!a){x.innerHTML=`<b>خلّي تقدمك معاك</b><p>ادخل بحساب جوجل وهتلاقي درجاتك واللي خلصته وأسئلتك المحفوظة ومكانك في الملفات على أي جهاز.</p><button type="button" class="gbt">${BTN}</button><p class="gms" role="alert"></p><small>بنحفظ اسمك وإيميلك وصورة حسابك وتقدمك. مفيش طالب تاني بيشوفهم. الدخول اختياري.</small>`;const b=x.querySelector('.gbt');b.onclick=()=>go(b,x.querySelector('.gms'));return}
  if(out){const off=navigator.onLine===false||st==='again';
    x.innerHTML=`<b>عاوز تخرج من حسابك؟</b><p>${off?'فيه تقدم ممكن يكون لسه ما اتحفظش في حسابك. لو شلته من هنا هنركنه على الجهاز ده لحد ما تدخل تاني.':'تقدمك بيتحفظ في حسابك الأول، وهيرجعلك لما تدخل تاني.'}</p><button type="button" class="rv" data-o="1">اخرج وشيل تقدمي من هنا</button><button type="button" class="rv al" data-o="0">اخرج وسيب تقدمي هنا</button><button type="button" class="gno">خليني جوه</button><small>لو الجهاز بيستخدمه حد غيرك، شيل تقدمك من هنا.</small>`;
    x.querySelector('.gno').onclick=()=>{out=false;card(x)};
    x.querySelectorAll('[data-o]').forEach(b=>b.onclick=async()=>{x.querySelectorAll('button').forEach(y=>y.disabled=true);b.innerHTML=wait;const r=await signOut(b.dataset.o==='1');
      if(r==='full'){card(x);x.insertAdjacentHTML('beforeend','<p class="gms" role="alert">الجهاز مليان، فسبنا كل حاجة زي ما هي. اخرج وسيب تقدمك هنا.</p>');return}out=false;location.reload()});return}
  x.innerHTML=`<b><bdi dir="ltr">${esc(a.e)}</bdi></b><p role="status">${line()}</p>${st==='again'?`<button type="button" class="gbt">${BTN}</button><p class="gms" role="alert"></p>`:''}<button type="button" class="gno gx">اخرج من الحساب</button>`;
  const b=x.querySelector('.gbt');if(b)b.onclick=()=>go(b,x.querySelector('.gms'));x.querySelector('.gx').onclick=()=>{out=true;card(x)}}
const paint=()=>{if(!out)document.querySelectorAll('.nm.pf .acx').forEach(card)};
const seen=n=>{if(n.nodeType!==1)return;if(n.classList.contains('ask'))onAsk(n);const x=n.querySelector&&n.querySelector('.nm.pf .acx');if(x){card(x);if(!redo)tick('back')}};
document.querySelectorAll('.nm-back').forEach(seen);
new MutationObserver(ms=>ms.forEach(m=>{m.addedNodes.forEach(seen);m.removedNodes.forEach(n=>{if(n.querySelector&&n.querySelector('.acx'))out=false})})).observe(document.body,{childList:true});
document.addEventListener('oyka:account',paint);
/* «مش أنا؟» with an account open means another student: the choice is about the account, not only the name */
window.oykaAcc.leave=()=>{out=true;const M=window.oykaMcqApi;if(M&&M.openProfile)M.openProfile()};
addEventListener('online',()=>tick('online'));addEventListener('offline',()=>{if(acc())say('off')});
document.addEventListener('visibilitychange',()=>tick(document.hidden?'hide':'back'));addEventListener('pagehide',()=>tick('hide'));
setInterval(()=>tick('beat'),10000);addEventListener('pageshow',e=>{if(e.persisted)tick('back')});addEventListener('focus',()=>tick('back'));addEventListener('scroll',()=>{used=Date.now()},{passive:true});
['click','keyup'].forEach(n=>document.addEventListener(n,soon,true));
/* another tab changed the progress or the account: this one must not write its old copy over it */
let sT=0;addEventListener('storage',e=>{if(e.key===null||C.KEY.test(e.key)||e.key===ACC){clearTimeout(sT);sT=setTimeout(()=>{document.dispatchEvent(new CustomEvent('oyka:synced'));paint()},50)}});
/* «ملفي» is open while news comes in: draw it again in place, so its numbers are not the old ones */
let redo=false;document.addEventListener('oyka:synced',()=>{const o=document.querySelector('.nm.pf'),M=window.oykaMcqApi;if(!o||out||!M||o.querySelector('.mvb .mv'))return;
  const old=o.closest('.nm-back'),y=[old.scrollTop,o.scrollTop];redo=true;M.openProfile();const n=[...document.querySelectorAll('.nm.pf')].pop(),nb=n.closest('.nm-back');nb.style.animation=n.style.animation='none';old.remove();document.body.style.overflow='hidden';nb.scrollTop=y[0];n.scrollTop=y[1];setTimeout(()=>{redo=false})});
nsoon();tick('open');
})();
