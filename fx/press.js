/* oyka press: a small gold gleam from the point of touch on anything that can be pressed, and a slight dip for what has none yet.
   It only draws: the press itself is never held back. One layer for the whole page, each gleam removes itself.
   Nothing on scrolling or dragging, on the pages of a file, or where a press already has a show of its own (heart, flash card, day and night switch, name page). */
(function(){'use strict';
const RM=matchMedia('(prefers-reduced-motion: reduce)');if(!window.PointerEvent||!Element.prototype.animate)return;
const CAN='button,a[href],summary,label,[role=button],[data-view]',OWN='.lk,.fc,.thm,.ask,.vw-sc,.se-frame,[disabled],[aria-disabled=true]';
/* these already dip from the style sheet */
const DIPS='.pt,.btn,.qb,.dn,.cb,.qrow,.op,.tsr,.ntr,.nm .ok,.tile,.svb,.qtb,.vw-top button,.nm .x,.bnav button,.icr button,.chips button';
let box=null,p=null,live=0;
function layer(){if(!box||!box.isConnected){box=document.createElement('div');box.className='prs';box.setAttribute('aria-hidden','true');document.body.appendChild(box)}return box}
function gleam(q){const r=q.r,op=q.el.classList.contains('op')||q.op,g=document.createElement('i'),d=document.createElement('b');
 if(live>5)return;live++;
 g.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${q.rad}`;
 const s=Math.min(op?150:230,Math.max(90,Math.hypot(r.width,r.height)*1.1));d.style.cssText=`width:${s}px;height:${s}px;left:${q.x-r.left-s/2}px;top:${q.y-r.top-s/2}px`;
 g.appendChild(d);layer().appendChild(g);
 q.an=d.animate([{transform:'scale(.15)',opacity:0},{opacity:op?.55:1,offset:.18},{transform:'scale(1)',opacity:0}],{duration:op?280:430,easing:'cubic-bezier(.2,.7,.3,1)'});
 const end=()=>{if(g.isConnected){g.remove();live--}};q.an.onfinish=end;q.an.oncancel=end;setTimeout(end,900);
 if(!q.el.matches(DIPS)&&q.r.width<innerWidth*.98)q.el.animate([{scale:1},{scale:.965,offset:.3},{scale:1}],{duration:260,easing:'ease-out'})}
function fire(){if(!p||p.done)return;p.done=true;clearTimeout(p.t);gleam(p)}
addEventListener('pointerdown',e=>{p=null;if(RM.matches||e.button>0||!e.isPrimary||!e.target.closest)return;
 const el=e.target.closest(CAN);if(!el||el.closest(OWN)||el.matches('label')&&!el.querySelector('input,select'))return;
 const r=el.getBoundingClientRect();if(!r.width||r.height>innerHeight*.7)return;
 const q=p={el,r,rad:getComputedStyle(el).borderRadius,x:e.clientX,y:e.clientY,id:e.pointerId,done:false};
 /* a finger that starts a scroll says so within a moment: wait for it before drawing */
 q.t=setTimeout(()=>{if(p===q)fire()},e.pointerType==='mouse'?0:75)},{passive:true,capture:true});
addEventListener('pointermove',e=>{if(p&&e.pointerId===p.id&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>9)drop()},{passive:true,capture:true});
function drop(){if(!p)return;clearTimeout(p.t);if(p.an)p.an.cancel();p=null}
addEventListener('pointerup',e=>{if(p&&e.pointerId===p.id){fire();p=null}},{passive:true,capture:true});
addEventListener('pointercancel',drop,{passive:true,capture:true});addEventListener('scroll',()=>{if(p&&!p.done)drop()},{passive:true,capture:true});
})();
