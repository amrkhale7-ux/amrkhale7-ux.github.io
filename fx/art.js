/* oyka drawings: a small animated drawing at the right moment, then it stops on its still picture.
   Any <i class="art" data-art="21"> that lands on the page gets its drawing (fx/art-set.js). One moves at a time.
   Styles: <style id="art"> in index.html. With no script or no set the holder stays empty and takes no room. */
(function(){'use strict';
const S=window.oykaArtSet;if(!S||!window.MutationObserver)return;
const live=()=>document.querySelectorAll('.art[data-on]:not(.a-dn)');
function fill(el){const n=el.dataset.art;if(el.firstChild||!S[n])return;
 /* a new drawing takes the stage: the ones before it stay as still pictures (the two in «ملفي» take turns by themselves) */
 if(!el.closest('.pf')&&!el.closest('.dn'))live().forEach(o=>{if(o.getClientRects().length)o.classList.add('still')});
 el.innerHTML=S[n];el.dataset.on='1'}
function scan(r){if(r.nodeType!==1)return;if(r.matches('.art'))fill(r);r.querySelectorAll('.art').forEach(fill)}
scan(document.body);
new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(scan)}).observe(document.body,{childList:true,subtree:true});
/* a finished file keeps its lotus, also after a reload; taking the mark back takes it away.
   It opens and closes slowly while it is on the screen: at most four move, they take turns, and all rest while a window is open over the page */
const TURN=6000,MOST=4,seen=new Set();let from=0,wait=0;
const over=()=>document.hidden||!!document.querySelector('.nm-back,.vw');
function turn(){const a=[...seen].filter(x=>x.isConnected),stop=over();document.documentElement.classList.toggle('rest',stop);seen.forEach(x=>{if(!x.isConnected)seen.delete(x)});
 if(a.length<=MOST)from=0;else from%=a.length;
 a.forEach((x,i)=>x.classList.toggle('still',stop||(a.length>MOST&&(i-from+a.length)%a.length>=MOST)))}
const soon=()=>{if(!wait)wait=setTimeout(()=>{wait=0;turn()},60)};
const eye=window.IntersectionObserver?new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting)seen.add(e.target);else{seen.delete(e.target);e.target.classList.add('still')}});soon()}):null;
setInterval(()=>{if(seen.size>MOST){from+=MOST;turn()}},TURN);
function lotus(b){const on=b.getAttribute('aria-pressed')==='true',old=b.querySelector('.a-dn');if(on===!!old)return;
 if(old){if(eye)eye.unobserve(old);seen.delete(old);old.remove();return}
 b.insertAdjacentHTML('afterbegin','<i class="art a-dn still" data-art="2" aria-hidden="true"></i>');const n=b.firstChild;fill(n);if(eye)eye.observe(n)}
document.querySelectorAll('.dn').forEach(lotus);
new MutationObserver(ms=>{for(const m of ms){if(m.type==='attributes'){if(m.target.matches('.dn'))lotus(m.target);continue}
  m.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.matches('.dn'))lotus(n);else n.querySelectorAll('.dn').forEach(lotus)}});if(m.target===document.body)soon()}
 }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']});
document.addEventListener('visibilitychange',soon);
/* the search strip stands in its place as long as what is above it still shows under the header */
const above=document.querySelector('.intro'),strip=document.getElementById('strip');
if(eye&&above&&strip){let io=null;const watch=()=>{if(io)io.disconnect();const bar=Math.round((window.oykaStage&&window.oykaStage.bar)||parseFloat(getComputedStyle(strip).top)||0);
  io=new IntersectionObserver(es=>{const e=es[es.length-1];document.documentElement.classList.toggle('str',e.isIntersecting)},{rootMargin:`-${bar+2}px 0px 0px 0px`});io.observe(above)};
 watch();let t=0;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(watch,200)})}
})();
