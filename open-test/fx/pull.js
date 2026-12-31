/* Pull to Refresh for oyka, from UI Moments "Pull to Refresh" (https://github.com/guanmo-ai/ui-moments, MIT, Copyright (c) 2026 guanmo-ai).
 * At the top of the page, pull down with a finger (or keep scrolling up with a trackpad or mouse wheel on a laptop): the page follows on a rubber band, the ring fills, and past the line it spins and the site reloads.
 * After any reload (the pull, the browser's button or F5) the ring keeps spinning at the top until the files are in, then springs away. */
(function(){'use strict';
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const rubber=(v,min,max,limit)=>{const e=clamp(v,min,max),x=(v-e)*.35;return e+x/(1+Math.abs(x)/limit)};
const KEY='oyka_pr';

const ring=document.createElement('div');ring.className='pr';ring.setAttribute('aria-hidden','true');
ring.innerHTML='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>';
const live=document.createElement('span');live.className='pr-sr';live.setAttribute('aria-live','polite');
document.body.append(ring,live);
/* Dec 21: the header stays where it is; only what is under it slides down */
const moving=()=>[document.querySelector('.intro'),document.getElementById('strip'),document.querySelector('body > main')].filter(Boolean);

let y=0,v=0,raf=0,goal=0,state='',last=0;
function set(n){y=n;const p=clamp(n/56,0,1),o=clamp(n/30,0,1);
  ring.style.setProperty('--p',p.toFixed(3));ring.style.setProperty('--o',state==='loading'?1:o.toFixed(3));ring.style.setProperty('--y',Math.max(0,n).toFixed(1));
  moving().forEach(el=>{el.style.translate=n>.5?'0 '+n.toFixed(1)+'px':''})}
/* a damped spring back to the goal, as in UI Moments */
function step(now){raf=0;const dt=last?Math.min(.034,(now-last)/1000):.016;last=now;const k=260,c=2*Math.sqrt(k)*.85;
  v+=(k*(goal-y)-c*v)*dt;set(y+v*dt);if(Math.abs(goal-y)>.3||Math.abs(v)>2)raf=requestAnimationFrame(step);else{set(goal);v=0;last=0}}
const to=g=>{goal=g;if(reduce()){set(g);return}if(!raf){last=0;raf=requestAnimationFrame(step)}};

function refresh(){if(state)return;state='loading';ring.dataset.state='loading';live.textContent='بيحدّث';to(44);
  try{sessionStorage.setItem(KEY,'1')}catch(e){}
  if(navigator.vibrate)try{navigator.vibrate(8)}catch(e){}
  setTimeout(()=>location.reload(),reduce()?150:520)}

/* the finger: only from the very top of the page, only straight down, and never inside a sheet, the reader or the bottom bar */
let t=null;
const blocked=el=>!!(el&&el.closest&&el.closest('.nm-back,.vw,.bnav,input,textarea,select,.chips,[data-no-pull]'));
addEventListener('touchstart',e=>{if(state||e.touches.length!==1||window.scrollY>0||blocked(e.target)||document.body.style.overflow==='hidden'){t=null;return}
  const p=e.touches[0];t={x:p.clientX,y:p.clientY,on:false,ly:p.clientY,lt:performance.now(),vy:0};if(raf){cancelAnimationFrame(raf);raf=0}},{passive:true});
addEventListener('touchmove',e=>{if(!t)return;const p=e.touches[0],dx=p.clientX-t.x,dy=p.clientY-t.y;
  if(!t.on){if(Math.abs(dy)<6&&Math.abs(dx)<6)return;if(dy<=0||Math.abs(dx)>dy||window.scrollY>0){t=null;return}t.on=true;ring.dataset.drag='';t.y=p.clientY}
  if(e.cancelable)e.preventDefault(); /* our pull, not the browser's own bounce or reload */
  const now=performance.now();t.vy=(p.clientY-t.ly)/Math.max(1,now-t.lt)*1000;t.ly=p.clientY;t.lt=now;
  const d=p.clientY-t.y;set(rubber(d<=0?d*.35:d,0,46,22))},{passive:false});
function end(){if(!t)return;const was=t.on,vy=t.vy;t=null;delete ring.dataset.drag;if(!was)return;
  if(y>45||(y>28&&vy>420))refresh();else{v=vy*.25;to(0)}}
addEventListener('touchend',end,{passive:true});addEventListener('touchcancel',end,{passive:true});

/* laptop and PC: at the top of the page, keep scrolling up with the trackpad or the mouse wheel to pull.
   It only counts once the page has sat at the top for a moment, so a fast scroll up to the top never reloads by itself. */
let wa=0,wt=0,topSince=window.scrollY<=0?performance.now():0;
addEventListener('scroll',()=>{if(window.scrollY>0)topSince=0;else if(!topSince)topSince=performance.now()},{passive:true});
addEventListener('wheel',e=>{
  if(state||e.ctrlKey||window.scrollY>0||blocked(e.target)||document.body.style.overflow==='hidden'){if(window.scrollY>0)topSince=0;return}
  const now=performance.now();if(!topSince){topSince=now;return}
  if(now-topSince<450){topSince=now;return} /* still gliding from the scroll that brought you here */
  if(e.deltaY>=0){if(wa>0){wa=0;delete ring.dataset.drag;to(0)}return}
  wa+=-e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?400:1);if(raf){cancelAnimationFrame(raf);raf=0}
  ring.dataset.drag='';set(rubber(wa*.25,0,46,22));
  clearTimeout(wt);wt=setTimeout(()=>{delete ring.dataset.drag;const pass=y>45;wa=0;if(pass)refresh();else to(0)},200)},{passive:true});

/* right after a reload: spin until the site has its files, then let go */
let reloaded=false;try{reloaded=sessionStorage.getItem(KEY)==='1';sessionStorage.removeItem(KEY)}catch(e){}
try{const n=performance.getEntriesByType('navigation')[0];if(n&&n.type==='reload')reloaded=true}catch(e){}
if(reloaded){state='loading';ring.dataset.state='loading';ring.classList.add('pr-land');set(reduce()?0:44);goal=44;
  let done=false;const finish=()=>{if(done)return;done=true;setTimeout(()=>{state='';delete ring.dataset.state;live.textContent='اتحدّث';to(0);setTimeout(()=>ring.classList.remove('pr-land'),600)},250)};
  if(document.getElementById('home')||document.querySelector('#list section'))finish();else document.addEventListener('oyka:built',finish,{once:true});
  setTimeout(finish,6000)}
})();
