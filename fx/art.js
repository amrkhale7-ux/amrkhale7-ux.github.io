/* oyka drawings: a small animated drawing at the right moment, then it stops on its still picture.
   Any <i class="art" data-art="21"> that lands on the page gets its drawing (fx/art-set.js). One moves at a time.
   Styles: <style id="art"> in index.html. With no script or no set the holder stays empty and takes no room. */
(function(){'use strict';
const S=window.oykaArtSet;if(!S||!window.MutationObserver)return;
const live=()=>document.querySelectorAll('.art[data-on]');
function fill(el){const n=el.dataset.art;if(el.firstChild||!S[n])return;
 /* a new drawing takes the stage: the ones before it stay as still pictures (the two in «ملفي» take turns by themselves) */
 if(!el.closest('.pf'))live().forEach(o=>{if(o.getClientRects().length)o.classList.add('still')});
 el.innerHTML=S[n];el.dataset.on='1'}
function scan(r){if(r.nodeType!==1)return;if(r.matches('.art'))fill(r);r.querySelectorAll('.art').forEach(fill)}
scan(document.body);
new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(scan)}).observe(document.body,{childList:true,subtree:true});
/* a finished lecture: the lotus opens inside its own button in place of the small flower, then the flower is back */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.dn');if(!b)return;
 setTimeout(()=>{const old=b.querySelector('.art');if(old)old.remove();clearTimeout(b._art);
  if(b.getAttribute('aria-pressed')!=='true')return;
  b.insertAdjacentHTML('afterbegin','<i class="art a-dn" data-art="2" aria-hidden="true"></i>');
  b._art=setTimeout(()=>{const a=b.querySelector('.art');if(a)a.remove()},5000)})});
})();
