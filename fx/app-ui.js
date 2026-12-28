/* oyka as an app: the logo screen, the full-screen name screen, and the new file cards.
 * The logo screen started from Scroll Expand of React Bits by David Haz (https://reactbits.dev/animations/scroll-expand,
 * Copyright (c) 2026 David Haz, MIT + Commons Clause), in plain JavaScript; since Dec 22 it opens big and only shrinks.
 * Styles: <style id="app-ui"> in index.html. */
(function(){'use strict';
const root=document.documentElement,$=id=>document.getElementById(id);
const RM=matchMedia('(prefers-reduced-motion: reduce)'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},set=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const jget=(k,d)=>{try{return JSON.parse(get(k))||d}catch(e){return d}};

/* ---------- 1 · the logo screen: big when the site opens, shrinks with the scroll, then stays small until a refresh ---------- */
(function(){const st=$('stage');if(!st)return;
  const q=s=>st.querySelector(s),stage=q('.se-stage'),lg=q('.se-logo'),ti=q('.se-title'),hi=q('.se-hint'),ov=q('.se-over'),cL=q('.se-c.l'),cR=q('.se-c.r'),ln=q('.se-line'),mk=q('.se-mark'),sd=q('.se-snd'),intro=document.querySelector('.intro'),hg=st.querySelectorAll('.hang');
  const cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
  let W=0,HH=0,BAR=0,N=215,mh=48,big=300,lh=100,K0=1,MID=0,sw=0,raf=0,on=root.classList.contains('stg'),small=false,fingers=0,rest=0,gliding=false;
  function measure(){W=stage.clientWidth;HH=stage.clientHeight;N=innerWidth>760?215:112;BAR=parseFloat(getComputedStyle(root).getPropertyValue('--sb'))||0;
    /* the seal leads, the word sits under it */
    mh=Math.min(W*(W<600?.64:.42),HH*.4,380);big=Math.min(mh*1.02,W*.6);lh=big*.331;ov.style.height=mh+'px';sw=0;
    /* seal, word and greeting are one group, always between the top edge and «انزل لتحت», however short the screen is; a wide seal also stays under the two hanging medals */
    const tH=ti.offsetHeight||42,top=hi.offsetTop||HH,all=mh+22+lh,far=W-2*(N>200?240:106),low=N>200?192:78;let gt=12;
    for(K0=1;K0>.2;K0-=.02){const g=all*K0+26+tH;gt=(top-g)/2;if(mh*K0>far)gt=Math.max(gt,low-mh*K0*.3);if(gt>=12&&gt+g<=top-14)break}
    MID=Math.max(12,gt)+all*K0/2;
    ti.style.transform=`translateY(${(MID+all*K0/2+26).toFixed(1)}px)`}
  /* h: how tall the logo screen still is, from the whole screen down to the thin header */
  function paint(h){const out=cl((HH-h)/Math.max(1,HH-BAR),0,1);
    /* the page under the logo comes in once it is clear of the bottom bar, not cut in half behind it */
    if(intro)intro.style.opacity=on?ss(70,190,HH-h):'';
    stage.style.clipPath=`inset(0 0 ${(HH-h).toFixed(1)}px 0)`;
    /* the word leaves first; the seal keeps shrinking until it is the mark of the thin header */
    const m1=1-ss(.3,.52,out),S=Math.min(mh*K0,h*mix(.66,(BAR-8)/Math.max(1,BAR),ss(.35,1,out))),k=S/mh,L=lh*k,g=22*k,all=S+(g+L)*m1,mid=h/2+(MID-HH/2)*(1-ss(0,.35,out))-1.5*ss(.8,1,out),cy=mid-all/2+S/2;
    const mv=ss(.74,.9,out),mr=+mk.dataset.r||1,mh2=Math.min(h-9,W*.86/mr);mk.style.visibility=mv?'visible':'hidden';mk.style.opacity=mv;if(mv){mk.style.height=mh2.toFixed(1)+'px';mk.style.width=(mh2*mr).toFixed(1)+'px';mk.style.transform=`translate(-50%,-50%) translateY(${((h-3)/2).toFixed(1)}px)`}
    lg.style.opacity=m1;lg.style.visibility=m1?'':'hidden';lg.style.width=big+'px';lg.style.transform=`translate(-50%,-50%) translateY(${(cy+S/2+g+L/2-HH/2).toFixed(1)}px) scale(${k.toFixed(4)})`;
    /* at rest in the header it is drawn at its real size, so it stays sharp */
    const base=out>=.999?S:mh;if(sw!==base){sw=base;ov.style.width=ov.style.height=base.toFixed(2)+'px'}
    ov.style.transform=`translate(-50%,-50%) translateY(${(cy-HH/2).toFixed(1)}px) scale(${(S/base).toFixed(4)})`;
    const c=Math.min(1,h*1.35/N).toFixed(4);cL.style.transform=cR.style.transform=`scale(${c})`;hg.forEach(n=>n.style.opacity=1-mv);
    const wv=window.oykaRide&&on?window.oykaRide(h,HH,out):0;ln.style.opacity=ss(0,.1,out)*(1-wv);ln.style.transform=`translateY(${(h-3).toFixed(1)}px)`;
    const gone=ss(0,.16,out);ti.style.opacity=hi.style.opacity=1-gone;ti.style.visibility=hi.style.visibility=gone>=1?'hidden':'';if(sd){sd.style.opacity=1-gone;sd.style.visibility=gone>=1?'hidden':''}}
  const tall=()=>cl(st.getBoundingClientRect().bottom,BAR,HH);
  /* Once it has shrunk it is over for this visit. Its empty space is taken out only when the scroll has come to rest and no finger is down, so the page never jumps;
     stopping halfway finishes the shrink by itself. If the scroll turns back up before that, it stays small and the space goes at once. */
  function settle(){rest=0;if(!on||fingers||document.body.style.overflow==='hidden')return;gliding=false;if(small){drop();return}if(scrollY>24){gliding=true;scrollTo({top:end(),behavior:'smooth'})}}
  const wait=()=>{clearTimeout(rest);rest=setTimeout(settle,170)};
  function frame(){raf=0;if(!on)return;const h=tall();if(small&&h>BAR+2){drop();return}if(h<=BAR+.5)small=true;paint(small?BAR:h)}
  addEventListener('scroll',()=>{if(!on)return;if(!raf)raf=requestAnimationFrame(frame);wait()},{passive:true});
  addEventListener('touchstart',e=>{fingers=e.touches.length;if(on&&gliding){gliding=false;scrollTo(0,scrollY)}},{passive:true});
  ['touchend','touchcancel'].forEach(n=>addEventListener(n,e=>{fingers=e.touches.length;if(on)wait()},{passive:true}));
  const onSize=()=>{measure();paint(on&&!small?tall():BAR)};
  const name=()=>{const n=get('oyka_name');ti.querySelector('b').textContent=n?'أهلاً يا '+(/^\s*(دكتور|دكتوره|دكتورة|د\s*[./]|dr\.?\s)/i.test(n)?'':'دكتور ')+n:'أهلاً بيك في oyka';if(HH)onSize()};
  name();root.classList.add('se-b');onSize();addEventListener('resize',onSize);
  const hid=()=>root.classList.toggle('tabhid',document.hidden);document.addEventListener('visibilitychange',hid);hid();
  /* past the logo: where the subjects start */
  function end(){return Math.round(st.getBoundingClientRect().bottom+scrollY)-BAR}
  const skip=()=>scrollTo({top:end(),behavior:'smooth'});
  q('.se-skip').onclick=skip;
  /* takes the logo screen away and leaves the thin header (also when leaving for a subject). The page must not jump, so the place moves with it */
  function drop(){if(!on)return;const a=document.querySelector('.intro')||document.querySelector('main'),y0=a.getBoundingClientRect().top;on=false;small=true;clearTimeout(rest);cancelAnimationFrame(raf);raf=0;
    root.classList.remove('stg');paint(BAR);const d=a.getBoundingClientRect().top-y0,at=Math.max(0,scrollY+d);const S=window.__oykaScr;if(S&&S['']!=null)S['']=Math.max(0,S['']+d);scrollTo(0,at)}
  /* laptop and tablet: the search box isn't sticky there, so when results shorten the page make sure the box is not left behind the header */
  const qi=$('q'),sp=$('strip');let qt=0;if(qi&&sp)qi.addEventListener('input',()=>{clearTimeout(qt);if(innerWidth<761)return;qt=setTimeout(()=>{const y=sp.getBoundingClientRect().top;if(y<BAR)scrollTo({top:Math.max(0,scrollY+y-BAR-8),behavior:'smooth'})},380)});
  window.oykaStage={redo:onSize,end,skip,drop,name,get bar(){return BAR},get on(){return on},get past(){return !on||scrollY>=end()-4}};
})();

/* ---------- 2 · name screen: Swarm Cursor with a mouse, a spark under the finger on a phone ---------- */
function askOn(d){if(d.__ui)return;d.__ui=1;const mouse=matchMedia('(hover: hover) and (pointer: fine)').matches;let off=null;
  if(mouse&&!RM.matches){const c=document.createElement('canvas');c.className='ask-c';c.setAttribute('aria-hidden','true');d.insertBefore(c,d.firstChild);
    const go=()=>{if(d.isConnected&&window.oykaSwarm)off=window.oykaSwarm(d,c)};
    if(window.oykaSwarm)go();else{const s=document.createElement('script');s.src='fx/swarm.js?v=202612222000';s.onload=go;document.head.appendChild(s)}}
  d.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'&&window.oykaSpark)window.oykaSpark(e.clientX,e.clientY,{radius:42,size:16})});
  new MutationObserver((m,o)=>{if(d.isConnected)return;o.disconnect();if(off)off();if(window.oykaStage)window.oykaStage.name()}).observe(document.body,{childList:true})}
document.querySelectorAll('.nm-back.ask').forEach(askOn);
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType!==1)return;if(n.classList.contains('ask'))askOn(n);const p=n.querySelector&&n.querySelector('.nm.pf');if(p)shelf(p)}))).observe(document.body,{childList:true});

/* ---------- 3 · file cards: share, save, «يفتح من غير نت» ---------- */
const FAV='oyka_fav',SITE=(document.querySelector('link[rel=canonical]')||{}).href||location.origin+'/';
const favs=()=>{const a=jget(FAV,[]);return Array.isArray(a)?a:[]};
const paintFav=()=>{const s=new Set(favs());document.querySelectorAll('#list .bkm').forEach(b=>{const on=s.has(b.dataset.f);if(b.getAttribute('aria-pressed')!==String(on))b.setAttribute('aria-pressed',on)})};
document.addEventListener('oyka:synced',paintFav);
const titleOf=b=>{const h=b.closest('.card').querySelector('h3');return h?h.textContent.trim():''};
const SPK={cb:['#ffffff','#b9cc7c'],shr1:['#5ee0a0','#ffffff'],lk:['#ff6b93','#ffffff'],bkm:['#f3d58a','#ffffff']};
const spark=(b,k)=>{if(!window.oykaSparkOn)return;const dark=root.classList.contains('dark');window.oykaSparkOn(b.querySelector('.ti')||b,{colors:dark?SPK[k]:[{cb:'#4d5b29',shr1:'#1f8a55',lk:'#c02552',bkm:'#b8892b'}[k],'#b8892b'],radius:36,size:12})};
let tm=0;function toast(t){let x=$('ui-t');if(!x){x=document.createElement('div');x.id='ui-t';x.className='ofl';x.setAttribute('role','status');document.body.appendChild(x)}x.textContent=t;void x.offsetWidth;x.classList.add('on');clearTimeout(tm);tm=setTimeout(()=>x.classList.remove('on'),2600)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#list .icr button');if(!b)return;const f=b.dataset.f;
  if(b.classList.contains('bkm')){const a=favs(),i=a.indexOf(f);i<0?a.unshift(f):a.splice(i,1);set(FAV,JSON.stringify(a.slice(0,300)));paintFav();if(i<0){spark(b,'bkm');toast('اتحفظ. هتلاقيه في ملفي')}return}
  if(b.classList.contains('shr1')){spark(b,'shr1');const t=titleOf(b),u=new URL(f,SITE).href;
    if(navigator.share)navigator.share({title:t,text:t+' · oyka',url:u}).catch(()=>{});
    else if(navigator.clipboard)navigator.clipboard.writeText(u).then(()=>toast('اللينك اتنسخ، ابعته لصاحبك'),()=>open('https://wa.me/?text='+encodeURIComponent(t+'\n'+u),'_blank','noopener'));
    else open('https://wa.me/?text='+encodeURIComponent(t+'\n'+u),'_blank','noopener');return}
  if(b.classList.contains('cb'))spark(b,'cb');else if(b.classList.contains('lk')&&b.getAttribute('aria-pressed')==='true')spark(b,'lk')});

const TICK='<svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>',RING='<svg class="rg" viewBox="0 0 24 24" aria-hidden="true"><circle class="t" cx="12" cy="12" r="9"/><circle class="b" cx="12" cy="12" r="9" pathLength="1"/></svg>',CLOUD='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18.5a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 11a3.8 3.8 0 0 1 0 7.5"/><path d="M12 11.5v8m0 0-3-3m3 3 3-3"/></svg>';
const jobs={},K=()=>window.oykaKeep1;
function paintOff(only){if(!K()||!K().ok())return;document.querySelectorAll('#list .ofb').forEach(b=>{const f=b.dataset.f;if(only&&f!==only)return;if(!/^\/.+\.pdf$/i.test(f))return;
  const j=jobs[f],st=j?'saving':window.oykaHave&&window.oykaHave.has(f)?'saved':'idle';
  if(b.dataset.state!==st){b.dataset.state=st;b.innerHTML=(st==='saving'?RING:st==='saved'?TICK:CLOUD)+`<span>${st==='saving'?'بيتحفظ':'يفتح من غير نت'}</span>`;b.setAttribute('aria-label',st==='saving'?'بيتحفظ، دوس تاني عشان توقّفه':st==='saved'?'محفوظ، يفتح من غير نت':'احفظه على الموقع عشان يفتح من غير نت')}
  if(j){const c=b.querySelector('.b');if(c)c.style.strokeDashoffset=1-Math.max(.05,j.p)}b.hidden=false})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#list .ofb');if(!b)return;const f=b.dataset.f;
  if(jobs[f]){jobs[f].ac.abort();return}
  if(b.dataset.state==='saved'){toast('الملف ده محفوظ وبيفتح من غير نت');return}
  if(navigator.onLine===false){toast('مفيش نت دلوقتي. أول ما يرجع دوس تاني');return}
  const j=jobs[f]={ac:new AbortController(),p:0},sz=document.querySelector(`.sz[data-f="${CSS.escape(f)}"]`),n=sz?+sz.dataset.b||0:0;let q=0;paintOff(f);
  K().save(f,j.ac.signal,g=>{j.p=n?Math.min(.98,g/n):.3;if(!q)q=requestAnimationFrame(()=>{q=0;paintOff(f)})})
   .then(()=>{delete jobs[f];if(window.oykaHave)window.oykaHave.add(f);if(K().quiz)K().quiz([f]);paintOff(f);document.querySelectorAll('#list .ofb[data-f="'+CSS.escape(f)+'"]').forEach(x=>x.classList.add('just'))})
   .catch(x=>{const stop=j.ac.signal.aborted;delete jobs[f];paintOff(f);if(!stop)toast(x&&(x.name==='QuotaExceededError'||x.code===22)?'جهازك مفيهوش مساحة. فضّي شوية ودوس تاني':'الملف ما اتحفظش. دوس تاني')})});
['oyka:built','oyka:have','oyka:quiz'].forEach(k=>document.addEventListener(k,()=>{paintOff();paintFav()}));paintOff();paintFav();

/* ---------- 4 · «ملفي» holds what left the bar: saved questions, saved files, files that open offline ---------- */
const where=f=>{for(const s of window.oykaSecs||[]){const x=(s.files||[]).find(y=>y&&y.file===f);if(x)return{s:s.name,x}}return null};
const nf=n=>n===0?'لسه مفيش':n===1?'ملف واحد':n===2?'ملفين':n+(n<=10?' ملفات':' ملف'),nq=n=>n===0?'لسه مفيش':n===1?'سؤال واحد':n===2?'سؤالين':n+(n<=10?' أسئلة':' سؤال');
const offs=()=>{const o=[],H=window.oykaHave;if(H)(window.oykaSecs||[]).forEach(s=>(s.files||[]).forEach(f=>{if(f&&f.file&&H.has(f.file)&&!o.includes(f.file))o.push(f.file)}));return o};
const ST=(window.oykaSave||{}).STAR||'',BK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h10a1.5 1.5 0 0 1 1.5 1.5v15.5L12 16l-6.5 4.5V5A1.5 1.5 0 0 1 7 3.5z"/></svg>';
function shelf(p){const g=p.querySelector('.g');if(!g||p.querySelector('.shf'))return;const q=window.oykaSave?window.oykaSave.all().length:0,fv=favs().filter(where),of=offs();
  g.insertAdjacentHTML('afterend',`<h3>محفوظاتك</h3><div class="shf"><button type="button" data-sh="q">${ST}<b>أسئلة محفوظة</b><small>${nq(q)}</small></button><button type="button" data-sh="f">${BK}<b>ملفات محفوظة</b><small>${nf(fv.length)}</small></button><button type="button" data-sh="o">${CLOUD}<b>تفتح من غير نت</b><small>${nf(of.length)}</small></button></div>`);
  p.querySelector('.shf').onclick=e=>{const b=e.target.closest('[data-sh]');if(!b)return;const k=b.dataset.sh;if(k==='q'){if(window.oykaOpenSaved)window.oykaOpenSaved();return}list(k==='f'?'ملفات محفوظة':'تفتح من غير نت',k==='f'?fv:of,k==='f'?'دوس على علامة الحفظ تحت أي ملف، وهتلاقيه هنا.':'دوس «يفتح من غير نت» تحت أي ملف، وهتلاقيه هنا.')}}
function list(t,fs,none){const old=document.querySelector('.nm-back .pf');const d=document.createElement('div');d.className='nm-back';
  d.innerHTML=`<div class="nm qs" role="dialog" aria-modal="true" aria-label="${t}"><button class="x" type="button" aria-label="قفل">×</button><h2 class="arh">${t}</h2><p class="sub">${fs.length?nf(fs.length):''}</p><div class="body">${fs.length?fs.map(f=>{const w=where(f);return `<button type="button" class="tsr" data-of="${esc(f)}"><span class="tx"><b>${esc(w.x.title_en||w.x.title_ar)}</b><small>${esc(w.s)}${w.x.kind==='summary'?' · Outline':''}</small></span><span class="go">افتح</span></button>`}).join(''):`<div class="svz">${BK}<p>${none}</p></div>`}</div></div>`;
  document.body.appendChild(d);if(old)old.closest('.nm-back').remove();document.body.style.overflow='hidden';
  const close=()=>{d.remove();if(!document.querySelector('.nm-back'))document.body.style.overflow=''};
  d.addEventListener('click',e=>{const r=e.target.closest('[data-of]');if(r){close();setTimeout(()=>window.oykaOpenFile&&window.oykaOpenFile(r.dataset.of),60);return}if(e.target===d||e.target.closest('.x'))close()})}
})();
