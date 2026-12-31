/* puts the 3D place behind the seal on the name page and on the logo screen, and lets it go as the logo screen shrinks into the header. Pictures and looks: place.css */
(function(){'use strict';
const root=document.documentElement,R0=113.2,cl=v=>v<0?0:v>1?1:v;
const make=()=>{const d=document.createElement('div');d.className='plc';d.setAttribute('aria-hidden','true');d.innerHTML='<i class="bg"></i><i class="gl a"></i><i class="gl b"></i><i class="eg"></i>';return d};
const lts=()=>{const d=document.createElement('i');d.className='lts';d.setAttribute('aria-hidden','true');return d};
/* W: width of the screen, x y: middle of the moon, r: its radius. The eagle stands on the bank to the right, always whole on the screen */
function put(d,W,x,y,r,k){let s=r/R0;/* on a wide low window the place grows a little past the seal, so the river still reaches both edges */if(W>=600&&s<W/1590){const t=Math.min(W/1590,s*1.4);y+=(t-s)*R0*.35;s=t}const e=Math.min(W<600?158:196,(W-x)/s-(k<1?60:46)*k);d.style.setProperty('--es',k);d.style.setProperty('--x',x.toFixed(1)+'px');d.style.setProperty('--y',y.toFixed(1)+'px');d.style.setProperty('--s',s.toFixed(4));d.style.setProperty('--ex',e.toFixed(1)+'px')}
/* ---- name page ---- */
function ask(a){if(a.__plc)return;const l=a.querySelector('.ask-l');if(!l)return;a.__plc=1;const d=make();a.insertBefore(d,a.firstChild);a.insertBefore(lts(),d.nextSibling);
  const at=()=>{const b=a.getBoundingClientRect(),q=l.getBoundingClientRect();if(!q.height)return;put(d,a.clientWidth,q.left-b.left+q.width/2,q.top-b.top+a.scrollTop+q.height*.49,q.height*.68,1)};
  at();addEventListener('resize',at);if(window.ResizeObserver)new ResizeObserver(at).observe(a.querySelector('.nm'))}
document.querySelectorAll('.nm-back.ask').forEach(ask);
new MutationObserver(m=>m.forEach(x=>x.addedNodes.forEach(n=>{if(n.nodeType===1&&n.classList.contains('ask'))ask(n)}))).observe(document.body,{childList:true});
/* ---- logo screen ---- */
const st=document.querySelector('.se-stage'),fr=st&&st.querySelector('.se-frame'),ov=st&&st.querySelector('.se-over');if(!fr||!root.classList.contains('stg'))return;
const d=make(),t=lts();fr.insertBefore(t,fr.firstChild);fr.insertBefore(d,t);let o0=0;
const mix=(a,b,u)=>Math.round(a+(b-a)*u);
/* o: 0 the whole screen, 1 the thin header. The place leaves early, and in light mode the sky turns into the header's black under it */
function ride(o){o0=o;const f=1-cl((o-.08)/.34);d.style.opacity=t.style.opacity=f;d.style.visibility=t.style.visibility=f?'':'hidden';const day=!root.classList.contains('dark')&&f>.5;st.classList.toggle('day',day);
  const u=1-f,k=root.classList.contains('dark')?[11,10,12]:[247,236,220];fr.style.background=`rgb(${mix(k[0],11,u)},${mix(k[1],10,u)},${mix(k[2],12,u)})`;
  if(o<=.001){const b=st.getBoundingClientRect(),q=ov.getBoundingClientRect();if(q.width)put(d,b.width,q.left-b.left+q.width/2,q.top-b.top+q.height/2,q.width*.64,b.width<600?.68:1)}}
const was=window.oykaRide;window.oykaRide=(h,H,o)=>{ride(o);return was?was(h,H,o)&&0:0};
new MutationObserver(()=>ride(o0)).observe(root,{attributes:true,attributeFilter:['class']});
if(window.oykaStage)window.oykaStage.redo();ride(0);
})();
