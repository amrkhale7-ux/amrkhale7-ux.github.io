/* oyka study flow: search results that go straight to a lecture, and «كمّل من مكانك» on the home screen.
 * Everything stays on the student's own device. Styles: <style id="study"> in index.html. */
(function(){'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const jget=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const PL={lectures:'Lectures',sections:'Sections',important:'Important points'};
const KW={mcq:'mcq',written:'written',ريتن:'written',outline:'summary',summary:'summary',اوتلاين:'summary',ملخص:'summary',explain:'explain',شرح:'explain'};

/* ---------- search ---------- */
/* one spelling for all the ways the same Arabic word is typed */
const norm=s=>String(s||'').toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[^a-z0-9\u0621-\u064A]+/g,' ').trim();
/* Arabic word (how it starts) -> what to look for in the English lecture names */
const AR=[['ضغط','pressure|hypertens'],['قلب','heart|cardi'],['تنفس','respir|breath'],['فشل','failure'],['عضل','muscle|muscul'],['عصب','nerv|neuro'],['اعصاب','nerv|neuro'],['عظ','bone|ortho'],['عضم','bone|ortho'],['صدر','chest|thorac'],['ري','lung|pulmon|respir'],['شعب','bronch'],['ربو','asthma'],['دم','blood|hemat|vascular'],['اوعيه','vascular'],['مناع','immun'],['هضم','gastro|digest'],['امساك','constipat'],['كبد','liver|hepat'],['كلي','renal|kidney'],['جلد','skin|derm'],['غدد','endocrin'],['سكر','diabet'],['قدم','foot'],['سمنه','obes'],['تخن','obes'],['توازن','balance'],['اتزان','balance'],['مشي','gait'],['تمرين','exercise'],['تمارين','exercise'],['علاج طبيعي','physio'],['احصاء','statistic'],['صحه','health'],['اسعاف','first aid'],['تاهيل','rehab'],['مسن','geriatric|old age'],['شيخوخ','geriatric|old age'],['كبار','geriatric|old age'],['عدو','infection'],['التهاب','infection|itis'],['سد','obstruct|copd'],['تشريح','anatom'],['فسيولوج','physiolog'],['فحص','examin'],['=الم','pain'],['ورم','tumor|cancer'],['مفصل','joint'],['مخ','brain|cerebr|nervous'],['امتحان','exam']];
function alts(t){const out=[t],bare=t.length>4&&t.startsWith('ال')?t.slice(2):t;
 for(const [a,e] of AR)if(a[0]==='='?t===a.slice(1)||bare===a.slice(1):t.startsWith(a)||bare.startsWith(a))out.push(...e.split('|'));
 return out}
/* every lecture once, with the files and tests that belong to it */
function lectures(secs,QI){const out=[],by=new Map();
 (secs||[]).forEach((s,si)=>(s.files||[]).forEach(f=>{if(!f||!f.file)return;const t=String(f.title_en||f.title_ar||'').trim(),part=PL[f.part]?f.part:'lectures',k=si+'|'+part+'|'+t.toLowerCase();
  let o=by.get(k);if(!o){o={si,sec:s.name,part,t,ar:String(f.title_ar||''),name:norm(t+' '+(f.title_ar||'')),main:null,out:null,q:null};by.set(k,o);out.push(o)}
  if(f.kind==='summary'&&part!=='important'){if(!o.out)o.out=f}else if(!o.main)o.main=f;
  if(QI&&QI[f.file])o.q={f:f.file,mcq:QI[f.file].mcq,written:QI[f.file].written}}));
 out.forEach(o=>{if(!o.main&&o.out){o.main=o.out;o.out=null}});return out}
function find(w,secs,QI,CM){
 const toks=norm(w).split(' ').filter(Boolean),kinds=toks.filter(t=>KW[t]).map(t=>KW[t]),words=toks.filter(t=>!KW[t]);
 if(!toks.length)return {lecs:[],subs:[],decks:[]};
 const A=words.map(alts),begins=(hay,a)=>(' '+hay).includes(' '+a);
 /* an English word may be typed half way, so it matches from the start of a word; three letters or more also match inside one */
 const hit=(hay,as)=>as.some(a=>begins(hay,a)||(a.length>3&&hay.includes(a)));
 const has=o=>kinds.every(k=>k==='mcq'?o.q&&o.q.mcq:k==='written'?o.q&&o.q.written:k==='summary'?o.out||(o.main&&o.main.kind==='summary'):!!o.main);
 const lecs=lectures(secs,QI).map(o=>{const sn=norm(o.sec);let sc=0,own=false;
  for(const as of A){if(hit(o.name,as)){sc+=begins(o.name,as[0])||as.some(a=>o.name.startsWith(a))?3:2;own=true}else if(hit(sn,as))sc+=1;else return null}
  return has(o)?Object.assign(o,{sc,own}):null}).filter(Boolean);
 const subs=words.length?(secs||[]).map((s,si)=>({si,name:s.name,n:(s.files||[]).length})).filter(s=>A.every(as=>hit(norm(s.name),as))):[];
 /* a word that is only in the subject's name brings the subject itself, not all its files */
 const mine=words.length?lecs.filter(o=>o.own):lecs;
 const decks=[];if(words.length)Object.keys(CM||{}).forEach(sub=>(CM[sub]||[]).forEach((d,i)=>{if(A.every(as=>hit(norm(d.en+' '+d.ar),as)))decks.push({sub,i,en:d.en,ar:d.ar,n:(d.cards||[]).length})}));
 return {lecs:mine.sort((a,b)=>b.sc-a.sc),subs,decks}}

const box=()=>document.getElementById('hits');
const nf=n=>n===1?'نتيجة واحدة':n===2?'نتيجتين':n<=10?n+' نتايج':n+' نتيجة';
window.oykaHits=function(w){const b=box();if(!b)return 0;
 if(!w){b.hidden=true;b.innerHTML='';return 0}
 const Q=(window.oykaMcqApi||{}).QI||{},D=window.oykaDeckApi,R=find(w,window.oykaSecs,Q,D&&D.CM()),n=R.lecs.length+R.subs.length+R.decks.length;
 b.hidden=!n;
 b.innerHTML=!n?'':`<p class="hn0" role="status">${nf(n)}</p>`+
  R.subs.map(s=>`<button type="button" class="hsub" data-hs="${s.si}"><b>${esc(s.name)}</b><span>${s.n?'المادة كلها، '+s.n+' ملف':'ملفاتها جاية قريب'}</span></button>`).join('')+
  R.lecs.map(o=>`<article class="hit"><h3>${esc(o.t)}</h3><p>${esc(o.sec)}${o.part==='lectures'?'':' · '+PL[o.part]}${o.main&&o.main.pages?' · '+esc(o.main.pages)+' صفحة':''}</p><div class="ha"><button type="button" class="btn" data-out="${esc(o.main.file)}">افتح</button>${o.out?`<button type="button" class="qb" data-out="${esc(o.out.file)}">Outline</button>`:''}${o.q&&o.q.mcq?`<button type="button" class="qb" data-m="mcq" data-f="${esc(o.q.f)}" data-t="${esc(o.t)}">MCQ</button>`:''}${o.q&&o.q.written?`<button type="button" class="qb" data-m="written" data-f="${esc(o.q.f)}" data-t="${esc(o.t)}">Written</button>`:''}</div></article>`).join('')+
  R.decks.map(d=>`<button type="button" class="hsub qdk" data-cs="${esc(d.sub)}" data-ci="${d.i}"><b>${esc(d.en)}</b><span>فلاش كارد · ${esc(d.sub)}</span></button>`).join('');
 return n};
document.addEventListener('click',e=>{const h=e.target.closest&&e.target.closest('[data-hs]');if(h){if(window.oykaNav){const q=document.getElementById('q');if(q)q.value='';if(location.hash==='#s'+(+h.dataset.hs+1)){if(window.oykaRender)window.oykaRender()}else window.oykaNav('#s'+(+h.dataset.hs+1),true)}return}
 const d=e.target.closest&&e.target.closest('.qdk');if(d&&window.oykaDeckApi&&window.oykaDeckApi.open)window.oykaDeckApi.open(d.dataset.cs,+d.dataset.ci)});

/* ---------- carry on ---------- */
function where(f){for(const s of window.oykaSecs||[]){const x=(s.files||[]).find(y=>y&&y.file===f);if(x)return {sec:s.name,x}}return null}
const HID='oyka_hid';
function cont(){const home=document.getElementById('home');if(!home)return;let c=document.getElementById('cont');
 if(!c){c=document.createElement('div');c.id='cont';home.insertBefore(c,home.firstChild)}
 const rows=[],hid=jget(HID)||{},l=jget('oyka_last'),done=jget('oyka_done')||[];
 if(l&&l.f&&!(+l.d<=+hid.last)&&l.of>0&&l.n<l.of&&Date.now()-(+l.d||0)<21*864e5&&!done.includes(l.f)){const w=where(l.f);
  if(w)rows.push({d:l.d,k:'last',t:w.x.title_en||l.t,h:`<button type="button" class="ctn" data-out="${esc(l.f)}"><span class="k">كمّل قراية · ${esc(w.sec)}</span><b><bdi>${esc(w.x.title_en||l.t)}${w.x.kind==='summary'&&w.x.part!=='important'?' · Outline':''}</bdi></b><span class="go">صفحة ${+l.n}</span><span class="pbr" role="img" aria-label="صفحة ${+l.n} من ${+l.of}"><i style="width:${Math.round(l.n*100/l.of)}%"></i></span></button>`})}
 const M=window.oykaMcqApi,r=M&&M.runs?M.runs().find(x=>!(+x.d<=+hid.run)&&(x.rk.indexOf('mix|')===0||M.QI[x.rk])):null;
 if(r){const mix=r.rk.indexOf('mix|')===0,w=where(mix?r.rk.slice(4):r.rk);
  if(w)rows.push({d:r.d,k:'run',t:mix?'امتحان شامل':w.x.title_en,h:`<button type="button" class="ctn" data-run="${esc(r.rk)}"><span class="k">كمّل امتحان · ${esc(w.sec)}</span><b><bdi>${mix?'امتحان شامل':esc(w.x.title_en)}</bdi></b><span class="go">سؤال ${r.i+1}</span><span class="pbr" role="img" aria-label="جاوبت ${r.done} من ${r.n}"><i style="width:${Math.round(r.done*100/r.n)}%"></i></span></button>`})}
 c.innerHTML=rows.sort((a,b)=>b.d-a.d).map(x=>`<div class="ctw">${x.h}<button type="button" class="ctx" data-hide="${x.k}" data-d="${+x.d}" title="شيل الكارت" aria-label="شيل كارت ${x.k==='run'?'الامتحان':'القراية'} ${esc(x.t)} من الرئيسية"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`).join('')}
/* «×» on a carry-on card only takes the card away: the answers and the page stay saved.
   Opening the file or the test again gives it a newer time, so the card comes back */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-hide]');if(!b)return;
 const h=jget(HID)||{};h[b.dataset.hide]=+b.dataset.d;try{localStorage.setItem(HID,JSON.stringify(h))}catch(x){}
 cont();const n=document.querySelector('#cont .ctx')||document.querySelector('#home .tile');if(n)n.focus({preventScroll:true})});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-run]');if(!b)return;const M=window.oykaMcqApi,w=where(b.dataset.run);if(M&&M.resume)M.resume(b.dataset.run,w?w.x.title_en:'')});
let t=0;const soon=()=>{clearTimeout(t);t=setTimeout(cont,60)};
['oyka:built','oyka:read','oyka:run','oyka:quiz','oyka:synced'].forEach(n=>document.addEventListener(n,soon));
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.dn'))soon()});
window.oykaStudy={find,norm,cont};
if(window.oykaRender){const q=document.getElementById('q');if(q&&q.value)window.oykaRender();soon()}
})();
