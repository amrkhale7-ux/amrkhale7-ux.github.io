/* oyka micro interactions from React Bits (David Haz, https://reactbits.dev, MIT + Commons Clause), rebuilt in plain JavaScript:
 *  Pulse Heart  -> the love button on every file: the heart shrinks to a dot, beats back bigger, the number rolls
 *  Fold Send    -> «ابعت» in comments and suggestions: the paper folds into a plane and flies off when it is sent
 */
(function(){'use strict';
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------------- Pulse Heart ---------------- */
const OUT=.4,back=(k,c)=>{const u=k-1;return 1+(c+1)*u**3+c*u**2};
const swellOf=(t,c)=>t<=0?0:t<OUT?1-(1-t/OUT)**3:1-back((t-OUT)/(1-OUT),c);
function pulse(btn){
  const svg=btn.querySelector('svg');if(!svg||reduce())return;
  const D=560,dot=.3,c=1.7,beat=3,f=[],p=[];
  for(let i=0;i<=28;i++){const t=i/28,s=swellOf(t,c);f.push({transform:'scale('+(1-(1-dot)*s).toFixed(4)+')',offset:t});p.push({transform:'scale('+(1-beat/100*s).toFixed(4)+')',offset:t})}
  svg.style.transformOrigin='50% 50%';svg.animate(f,{duration:D});btn.animate(p,{duration:D});
}
function roll(span,from,to){
  if(reduce()||from===to||!span.animate)return;const up=+to>+from;
  span.animate([{transform:'translateY('+(up?'.9em':'-.9em')+')',opacity:0},{transform:'none',opacity:1}],{duration:350,easing:'cubic-bezier(.23,1,.32,1)'});
}
document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('.lk');if(b)b.__ph=1},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.lk');if(!b)return;
  const sp=b.querySelector('span'),before=sp?sp.textContent:'';
  if(b.__ph||e.detail)pulse(b);b.__ph=0;
  /* the count changes right after this click (and again when the server answers): roll it each time */
  if(sp&&!sp.__ph){sp.__ph=1;let prev=before;new MutationObserver(()=>{const now=sp.textContent;if(now!==prev){roll(sp,prev,now);prev=now}}).observe(sp,{childList:true,characterData:true,subtree:true})}
},true);

/* ---------------- Fold Send ---------------- */
const FOLDS=[
 ['M4 12 Q2 11 4 10.4 L26 3.8 Q29 3 28 6 L21 28 Q20.4 30 19.3 28 L14 18 Q13.8 17.5 13.2 17.2 Z','M4 11 Q2 10 4 10 L28 9 Q30 9 28 11 L9 23 Q7 24 8 22 L12 16 Q12.5 15 11 14.5 Z','M4 9 Q2 7 5 7.4 L29 11 Q31 11.4 29 13 L9 27 Q7 28 8 26 L11 16 Q11.2 15.4 10.5 15 Z'],
 ['M14 18 L27.5 4.5','M12 15 L28 10','M11 15.5 L29 12'],
 ['M14 18 L14 18 L14 18','M12 15 L9 22 L15 18','M11 15.5 L16 22 L17 14.5']];
const nums=d=>d.match(/-?\d*\.?\d+/g).map(Number);
const lerpPath=(a,b,t)=>{const A=nums(a),B=nums(b);let i=0;return a.replace(/-?\d*\.?\d+/g,()=>{const v=A[i]+(B[i]-A[i])*t;i++;return (+v.toFixed(2)).toString()})};
const PLANE='<svg class="fs-paper" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round">'+FOLDS.map((f,i)=>`<path d="${f[0]}" ${i===2?'fill="currentColor" fill-opacity=".29" stroke-width="1.45" opacity="0"':''}/>`).join('')+'</svg>';
const CHECK='<svg class="fs-paper fs-st" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 16 L12.5 23 L26.5 9" pathLength="1"/></svg>';
const RETRY='<svg class="fs-paper fs-st" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11 A12 12 0 1 1 5 21 M5 4 V12 H13"/></svg>';
function foldPaper(svg,dur){const ps=[...svg.querySelectorAll('path')];if(reduce()){ps.forEach((p,i)=>p.setAttribute('d',FOLDS[i][2]));ps[2].setAttribute('opacity','.85');return}
  const t0=performance.now(),ease=t=>t<.5?2*t*t:1-(-2*t+2)**2/2;
  svg.animate([{transform:'none'},{transform:'scale(.86) rotate(-16deg) rotateX(58deg) rotateY(20deg)',offset:.45},{transform:'rotateX(-10deg)',offset:.8},{transform:'none'}],{duration:dur,easing:'ease-in-out'});
  (function tick(now){const t=Math.min(1,(now-t0)/dur),k=ease(t);ps.forEach((p,i)=>{const [a,m,b]=FOLDS[i];p.setAttribute('d',k<.5?lerpPath(a,m,k*2):lerpPath(m,b,(k-.5)*2))});ps[2].setAttribute('opacity',(.85*k).toFixed(2));if(t<1)requestAnimationFrame(tick)})(t0)}
function fly(el,h){if(reduce()||!el.animate)return;const tr=Math.min(150,h*2.35);
  el.animate([{transform:'none',opacity:1},{transform:'translate(-6px,2px) rotate(6deg)',offset:.18},{transform:`translate(${tr*.15}px,${-h*.1}px) rotate(-6deg) scale(1.1)`,offset:.46},{transform:`translate(${tr*.57}px,${-h*.76}px) rotate(-23deg) scale(.94)`,opacity:.92,offset:.74},{transform:`translate(${tr}px,${-h*2.2}px) rotate(-43deg) scale(.55)`,opacity:0}],{duration:570,easing:'ease-in',fill:'forwards'})}
function foldSend(btn){
  if(btn.__fs)return;btn.__fs=1;const label=btn.textContent.trim()||'ابعت';btn.classList.add('fs');btn.dataset.state='ready';
  btn.innerHTML=`<span class="fs-surface" aria-hidden="true"></span><span class="fs-row" aria-hidden="true"><span class="fs-tile"><span class="fs-plane">${PLANE}</span></span><span class="fs-label"><span class="fs-text">${esc(label)}</span></span></span><span class="fs-sr">${esc(label)}</span>`;
  const form=btn.closest('form'),msg=form&&form.querySelector('.msg'),nm=btn.closest('.nm');let pending=false,t0=0;
  const set=(st,txt)=>{btn.dataset.state=st;if(txt!=null)btn.querySelector('.fs-text').textContent=txt};
  const done=ok=>{if(!pending)return;pending=false;const wait=Math.max(0,480-(performance.now()-t0));setTimeout(()=>{
      if(ok){const pl=btn.querySelector('.fs-plane');set('fly');fly(pl,btn.offsetHeight||44);
        setTimeout(()=>{btn.querySelector('.fs-tile').innerHTML=CHECK;set('done','اتبعت');
          setTimeout(()=>{if(!btn.isConnected)return;btn.querySelector('.fs-tile').innerHTML=`<span class="fs-plane">${PLANE}</span>`;set('ready',label)},1700)},reduce()?0:570)}
      else{btn.querySelector('.fs-tile').innerHTML=RETRY;set('error','جرّب تاني');setTimeout(()=>{if(!btn.isConnected)return;btn.querySelector('.fs-tile').innerHTML=`<span class="fs-plane">${PLANE}</span>`;set('ready',label)},2200)}},wait)};
  if(form)form.addEventListener('submit',()=>{if(pending||!form.checkValidity())return;
    /* the site's own handler runs right after this one and sends it; we only watch how it ends */
    setTimeout(()=>{if(!btn.disabled)return;pending=true;t0=performance.now();set('fold');foldPaper(btn.querySelector('.fs-paper'),480);
      setTimeout(()=>{if(pending)set('wait')},480)},0)},true);
  new MutationObserver(()=>{if(pending&&!btn.disabled)done(!(msg&&!msg.hidden&&/err/.test(msg.className)))}).observe(btn,{attributes:true,attributeFilter:['disabled']});
  /* the suggestion form replaces itself with «شكراً ليك» when it is sent: the plane flies off from where the button was */
  if(nm&&form)new MutationObserver(()=>{if(!pending||btn.isConnected)return;pending=false;const r=btn.__r;if(!r)return;
      const p=document.createElement('span');p.className='fs-ghost';p.innerHTML=PLANE;const pr=nm.getBoundingClientRect();
      p.style.left=(r.left-pr.left+r.width/2-11)+'px';p.style.top=(r.top-pr.top+r.height/2-11)+'px';nm.appendChild(p);
      const sv=p.querySelector('svg');[...sv.querySelectorAll('path')].forEach((q,i)=>q.setAttribute('d',FOLDS[i][2]));fly(p,r.height);setTimeout(()=>p.remove(),700)})
    .observe(form,{childList:true});
  btn.addEventListener('pointerdown',()=>{btn.__r=btn.getBoundingClientRect()});
  form&&form.addEventListener('submit',()=>{btn.__r=btn.getBoundingClientRect()},true);
}
const scanSend=root=>{(root.querySelectorAll?root:document).querySelectorAll('.nm form .ok').forEach(b=>{if(/^\s*ابعت\s*$/.test(b.textContent))foldSend(b)})};
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1&&n.classList.contains('nm-back'))scanSend(n)}))).observe(document.body,{childList:true});

})();
