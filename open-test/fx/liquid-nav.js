/* Liquid Drag for the oyka bottom bar.
 * Idea and feel from React Bits "Liquid Drag" by David Haz (https://reactbits.dev/components/liquid-drag, MIT + Commons Clause).
 * The original is a WebGL slide carousel; here the same liquid edge, colour split and shine live on a drop of glass in the bar:
 * tap a tab and the drop pours over to it (its front edge runs ahead, the back catches up), or hold it and drag it along the bar.
 * The bar also stays on screen above every sheet and the file reader, which now open right above it. */
(function(){'use strict';
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
function boot(){
  const nav=document.querySelector('.bnav');if(!nav)return false;if(nav.__lq)return true;nav.__lq=1;
  const drop=document.createElement('span');drop.className='lq-drop';drop.setAttribute('aria-hidden','true');drop.innerHTML='<i class="lq-shine"></i>';
  nav.appendChild(drop);nav.classList.add('lq-on');
  const root=document.documentElement;
  const btns=()=>[].slice.call(nav.querySelectorAll('button[data-tab]'));
  /* the drop is two edges on springs: a (start) and b (end) along the bar */
  let col=false,slots=[],half=0,thick=0,cross=0,raf=0,last=0,drag=null,swallow=0,ready=false;
  const E={a:0,b:0,va:0,vb:0,ta:0,tb:0,lead:1};

  /* how far sheets and the reader must stop short of the bar so they open right above it */
  function room(){const r=nav.getBoundingClientRect(),c=getComputedStyle(nav).flexDirection==='column';
    root.style.setProperty('--bn-b',c?'0px':Math.max(0,Math.round(innerHeight-r.top))+'px');
    root.style.setProperty('--bn-r',c?Math.max(0,Math.round(innerWidth-r.left))+'px':'0px');root.classList.add('bn-room')}

  function measure(){
    col=getComputedStyle(nav).flexDirection==='column';
    const nr=nav.getBoundingClientRect(),cl=nav.clientLeft,ct=nav.clientTop;
    slots=btns().map(b=>{const r=b.getBoundingClientRect();return{b,c:col?r.top-nr.top-ct+r.height/2:r.left-nr.left-cl+r.width/2,w:r.width,h:r.height,x:r.left-nr.left-cl+r.width/2,y:r.top-nr.top-ct+r.height/2}});
    const s=slots[0];if(!s)return;
    if(col){half=Math.min(s.h+2,66)/2;thick=s.w-4;cross=s.x}else{half=Math.min(s.w-6,66)/2;thick=s.h+6;cross=s.y}
    room();
  }
  const current=()=>slots.findIndex(s=>s.b.getAttribute('aria-current')==='page');
  function paint(){
    const still=reduce.matches,len=Math.max(2*half,E.b-E.a),st=len/(2*half)-1,sp=Math.min(1,(Math.abs(E.va)+Math.abs(E.vb))/3200);
    const th=thick*(still?1:Math.max(.72,1-st*.22)),mid=(E.a+E.b)/2; /* a long drop gets thinner, like liquid pulled out */
    const w=col?th:len,h=col?len:th,x=(col?cross:mid)-w/2,y=(col?mid:cross)-h/2;
    drop.style.width=w+'px';drop.style.height=h+'px';drop.style.transform='translate('+x+'px,'+y+'px)';
    nav.style.setProperty('--lq-s',(still?0:Math.max(sp,Math.min(1,st))).toFixed(3));nav.style.setProperty('--lq-d',E.lead);
    /* the icon under the glass swells a little, as if seen through a lens */
    slots.forEach(s=>{const d=s.c<E.a?E.a-s.c:s.c>E.b?s.c-E.b:0,p=Math.max(0,1-d/(2*half));s.b.style.setProperty('--lq-p',p.toFixed(3));s.b.classList.toggle('lq-hot',Math.abs(s.c-mid)<half)});
  }
  function aim(c){const dir=c>(E.a+E.b)/2?1:c<(E.a+E.b)/2?-1:E.lead;E.lead=dir;E.ta=c-half;E.tb=c+half}
  function step(now){raf=0;const dt=last?Math.min(.034,(now-last)/1000):.016;last=now;
    if(reduce.matches&&!drag){E.a=E.ta;E.b=E.tb;E.va=E.vb=0;paint();last=0;return}
    /* the edge in front is quick, the one behind is slow and a little loose: the drop stretches, then pulls itself together */
    const fast=drag?900:520,slow=drag?380:170,ka=E.lead<0?fast:slow,kb=E.lead>0?fast:slow;
    const ca=2*Math.sqrt(ka)*(E.lead<0?.75:.62),cb=2*Math.sqrt(kb)*(E.lead>0?.75:.62);
    E.va+=(ka*(E.ta-E.a)-ca*E.va)*dt;E.vb+=(kb*(E.tb-E.b)-cb*E.vb)*dt;E.a+=E.va*dt;E.b+=E.vb*dt;
    if(E.b-E.a<2*half*.7){const m=(E.a+E.b)/2;E.a=m-half*.7;E.b=m+half*.7} /* never squeezed to nothing */
    paint();
    if(drag||Math.abs(E.ta-E.a)>.3||Math.abs(E.tb-E.b)>.3||Math.abs(E.va)>3||Math.abs(E.vb)>3)raf=requestAnimationFrame(step);
    else{E.a=E.ta;E.b=E.tb;E.va=E.vb=0;paint();last=0}}
  const run=()=>{if(!raf){last=0;raf=requestAnimationFrame(step)}};
  function toCurrent(jump){measure();const i=current();if(i<0){drop.style.opacity=0;return}drop.style.opacity='';
    aim(slots[i].c);if(jump||!ready){E.a=E.ta;E.b=E.tb;E.va=E.vb=0;paint();ready=true;nav.classList.add('lq-ready');return}run()}

  new MutationObserver(()=>{if(!drag)toCurrent(false)}).observe(nav,{attributes:true,subtree:true,attributeFilter:['aria-current']});
  addEventListener('resize',()=>toCurrent(true));

  /* tap: the drop starts pouring toward the tab the moment the finger lands, not when the screen has changed */
  const along=e=>{const r=nav.getBoundingClientRect();return col?e.clientY-r.top-nav.clientTop:e.clientX-r.left-nav.clientLeft};
  nav.addEventListener('pointerdown',e=>{if(e.button!==0)return;measure();drag={id:e.pointerId,x0:e.clientX,y0:e.clientY,on:false};
    const b=e.target.closest&&e.target.closest('button[data-tab]'),s=b&&slots.find(x=>x.b===b);if(s){aim(s.c);run()}},{passive:true});
  nav.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x0,dy=e.clientY-drag.y0,m=col?dy:dx,o=col?dx:dy;
    if(!drag.on){if(Math.abs(m)<8||Math.abs(m)<Math.abs(o))return;drag.on=true;nav.classList.add('lq-drag');try{nav.setPointerCapture(e.pointerId)}catch(_){}}
    const lo=slots[0].c,hi=slots[slots.length-1].c,a=Math.min(Math.max(lo,hi),Math.max(Math.min(lo,hi),along(e)));aim(a);run()});
  function nearest(){const m=(E.ta+E.tb)/2;let bi=0,bd=1e9;slots.forEach((s,i)=>{const d=Math.abs(s.c-m);if(d<bd){bd=d;bi=i}});return bi}
  function end(e){if(!drag||(e&&e.pointerId!==drag.id))return;const was=drag.on;drag=null;nav.classList.remove('lq-drag');if(!was)return;
    swallow=Date.now();const bi=nearest();aim(slots[bi].c);run();if(bi!==current())slots[bi].b.click();else toCurrent(false)}
  nav.addEventListener('pointerup',end);
  nav.addEventListener('pointercancel',()=>{const was=drag&&drag.on;drag=null;nav.classList.remove('lq-drag');toCurrent(false)});
  nav.addEventListener('click',e=>{
    /* the browser's own click after a drag would land on the tab you started from: drop it */
    if(e.isTrusted&&Date.now()-swallow<450){e.stopImmediatePropagation();e.preventDefault();return}
    /* a file is open in the reader: close it first, then go where the tab says */
    const b=e.target.closest&&e.target.closest('button[data-tab]'),vw=document.querySelector('.vw'),vx=vw&&vw.querySelector('.vx');
    if(b&&vx&&!e.__lqAgain){e.stopImmediatePropagation();e.preventDefault();vx.click();
      setTimeout(()=>{const ev=new MouseEvent('click',{bubbles:true,cancelable:true});ev.__lqAgain=1;b.dispatchEvent(ev)},120)}
    /* no tab got picked after all (the screen stayed the same): pour back */
    setTimeout(()=>{if(!drag)toCurrent(false)},60)},true);

  toCurrent(true);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>toCurrent(true));
  return true;
}
if(!boot()){let n=0;const iv=setInterval(()=>{if(boot()||++n>40)clearInterval(iv)},150)}

/* the same glass drop on the subject chips under the search box: tap a chip and the drop pours over to it */
function chipsBoot(row){
  if(!row||row.__lq)return;row.__lq=1;row.classList.add('lq-chips');
  let drop=null,raf=0,last=0,ready=false;const E={a:0,b:0,va:0,vb:0,ta:0,tb:0,lead:1,y:0,h:0,cy:0,vy:0};
  const ensure=()=>{if(!drop||!drop.isConnected){drop=document.createElement('span');drop.className='lq-drop lq-chip';drop.setAttribute('aria-hidden','true');drop.innerHTML='<i class="lq-shine"></i>';row.appendChild(drop);ready=false}};
  const on=()=>row.querySelector('button[aria-pressed="true"]');
  function paint(){const still=reduce.matches,len=Math.max(4,E.b-E.a),sp=Math.min(1,(Math.abs(E.va)+Math.abs(E.vb))/3200);
    drop.style.width=len+'px';drop.style.height=E.h+'px';drop.style.transform='translate('+E.a+'px,'+E.cy+'px)';
    row.style.setProperty('--lq-s',(still?0:sp).toFixed(3));row.style.setProperty('--lq-d',E.lead)}
  function aim(b){const x=b.offsetLeft-2,w=b.offsetWidth+4;E.lead=x+w/2>(E.a+E.b)/2?1:-1;E.ta=x;E.tb=x+w;E.y=b.offsetTop-2;E.h=b.offsetHeight+4}
  function step(now){raf=0;const dt=last?Math.min(.034,(now-last)/1000):.016;last=now;
    if(reduce.matches){E.a=E.ta;E.b=E.tb;E.cy=E.y;E.va=E.vb=0;paint();last=0;return}
    const ka=E.lead<0?520:170,kb=E.lead>0?520:170,ca=2*Math.sqrt(ka)*(E.lead<0?.75:.62),cb=2*Math.sqrt(kb)*(E.lead>0?.75:.62);
    E.va+=(ka*(E.ta-E.a)-ca*E.va)*dt;E.vb+=(kb*(E.tb-E.b)-cb*E.vb)*dt;E.a+=E.va*dt;E.b+=E.vb*dt;
    /* chips wrap onto a second row on tablets and laptops: the drop glides between rows too */
    E.vy+=(300*(E.y-E.cy)-2*Math.sqrt(300)*.8*E.vy)*dt;E.cy+=E.vy*dt;paint();
    if(Math.abs(E.ta-E.a)>.3||Math.abs(E.tb-E.b)>.3||Math.abs(E.va)>3||Math.abs(E.vb)>3||Math.abs(E.y-E.cy)>.3)raf=requestAnimationFrame(step);else{E.a=E.ta;E.b=E.tb;E.cy=E.y;E.va=E.vb=E.vy=0;paint();last=0}}
  function go(jump){ensure();const b=on();if(!b||!b.offsetWidth){drop.style.opacity=0;return}drop.style.opacity='';aim(b);
    if(jump||!ready){E.a=E.ta;E.b=E.tb;E.cy=E.y;E.va=E.vb=E.vy=0;paint();ready=true;row.classList.add('lq-ready');return}if(!raf){last=0;raf=requestAnimationFrame(step)}}
  new MutationObserver(ms=>{if(ms.some(m=>m.type==='childList'&&[].some.call(m.addedNodes,n=>n!==drop)))go(true);else go(false)}).observe(row,{attributes:true,subtree:true,attributeFilter:['aria-pressed'],childList:true});
  row.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('button');if(!b||b.classList.contains('lq-drop'))return;ensure();aim(b);if(!raf){last=0;raf=requestAnimationFrame(step)}},{passive:true});
  /* a tap that changed nothing (or a scroll) pours back to the chip that is on */
  row.addEventListener('click',()=>setTimeout(()=>go(false),60));
  addEventListener('resize',()=>go(true));if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>go(true));
  /* the strip is hidden until the page is built: place the drop once it shows */
  new MutationObserver(()=>go(true)).observe(document.getElementById('strip')||row,{attributes:true,attributeFilter:['hidden']});
  go(true);
}
function chipsAll(){['types','kinds'].forEach(id=>chipsBoot(document.getElementById(id)))}
if(document.getElementById('types'))chipsAll();else document.addEventListener('DOMContentLoaded',chipsAll);
})();
