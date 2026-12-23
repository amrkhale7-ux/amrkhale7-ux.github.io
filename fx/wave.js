/* oyka waves (Dec 23): the opening, and the wave that passes when moving between screens.
 * Our own drawing on a plain canvas. Everything here plays once and stops: nothing loops, and nothing runs with reduced motion.
 * 1 · opening: crest, then the word beside it, then ribbons sweep up and settle as the wavy foot of the logo screen.
 *     The whole of it shows once per visit; a refresh in the same visit gets only the ribbons. A touch, a key or a scroll hurries it.
 * 2 · turn: ribbons cross the screen diagonally, forward from the left, back from the right.
 * Styles: <style id="wave"> in index.html. */
(function(){'use strict';
const root=document.documentElement,RM=matchMedia('(prefers-reduced-motion: reduce)');
const cl=v=>v<0?0:v>1?1:v,mix=(a,b,t)=>a+(b-a)*t,io=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,out=t=>1-Math.pow(1-t,3.4),back=t=>1+2.2*Math.pow(t-1,3)+1.2*Math.pow(t-1,2);
const seg=(t,a,b)=>cl((t-a)/(b-a));
function fit(c,w,h,cap){const d=Math.min(devicePixelRatio||1,cap),W=Math.round(w*d),H=Math.round(h*d);if(c.width!==W||c.height!==H){c.width=W;c.height=H}const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);return x}
const grad=(x,x0,y0,x1,y1,cs)=>{const g=x.createLinearGradient(x0,y0,x1,y1);cs.forEach((c,i)=>g.addColorStop(i/(cs.length-1),c));return g};

/* ---------- 1 · the opening ---------- */
const stage=document.querySelector('.se-stage'),frame=stage&&stage.querySelector('.se-frame');
/* each ribbon runs from its own line down to the next one. s: waiting under the screen, m: the diagonal it passes through, e: where it rests (heights of the screen, 0 top) */
const L=[
 {c:['#0b0a0c','#0b0a0c'],s:[1.02,1.5,2,2.5],m:[-1.5,-.5,.7,1.3],e:[-.3,-.3,-.3,-.3],a:0,b:.74},
 {c:['#2a0a14','#4a1323','#2a0a14'],s:[1.1,1.7,2.2,2.7],m:[-.5,.1,.6,1.5],e:[.8,.985,.975,.7],a:.06,b:.86},
 {c:['#5a1628','#8d2741','#6a1a2e'],s:[1.2,1.8,2.4,2.9],m:[-.2,.3,.8,1.6],e:[.86,.965,1.03,.765],a:.1,b:.9},
 {c:['#c79a3a','#f0d692','#a87a26'],s:[1.25,1.9,2.5,3],m:[.1,.5,.9,1.7],e:[.915,1,1.06,.835],a:.13,b:.93},
 {c:['#a53a55','#7a1f35','#4a1323'],s:[1.3,2,2.6,3.1],m:[.16,.56,1,1.8],e:[.928,1.01,1.07,.85],a:.15,b:.95},
 {c:null,s:[1.4,2.1,2.7,3.2],m:[.6,.8,1.1,1.6],e:[.98,1.03,1.08,.95],a:.2,b:1}];
let cv=null,ops=null,done=false;
function draw(t,from){if(!cv||!root.classList.contains('stg'))return;const W=stage.clientWidth,H=stage.clientHeight;if(!W||!H)return;
  /* once settled, only the foot of the screen is kept, so scrolling stays light */
  const y0=from&&t>=1?Math.floor(H*.66):0;cv.style.top=y0+'px';cv.style.height=(H-y0)+'px';cv.style.transformOrigin='50% '+-y0+'px';const x=fit(cv,W,H-y0,2);x.clearRect(0,0,W,H);x.translate(0,-y0);
  const paper=getComputedStyle(stage).backgroundColor;
  for(let i=from;i<L.length;i++){const l=L[i],u=io(seg(t,l.a,l.b)),v=1-u,y=l.s.map((s,k)=>(v*v*s+2*u*v*l.m[k]+u*u*l.e[k])*H);
    x.beginPath();x.moveTo(-2,y[0]);x.bezierCurveTo(W*.34,y[1],W*.66,y[2],W+2,y[3]);x.lineTo(W+2,H+2);x.lineTo(-2,H+2);x.closePath();
    x.fillStyle=l.c?grad(x,0,H*.5,W,H,l.c):paper;x.fill()}}
/* the ribbons ride the lower edge of the black screen as it shrinks, then fade into the gold line of the thin header */
window.oykaRide=(h,H,o)=>{if(!cv)return 0;const f=1-cl((o-.5)/.3);cv.style.opacity=f;cv.style.visibility=f?'visible':'hidden';cv.style.transform=`scaleY(${Math.max(.05,h/H).toFixed(4)})`;return f};
const tell=()=>{if(window.oykaStage)window.oykaStage.redo()};

function open(){
  if(done||!stage||!root.classList.contains('stg')){finish();return}
  done=true;cv=document.createElement('canvas');cv.className='wv';cv.setAttribute('aria-hidden','true');frame.insertBefore(cv,frame.firstChild);tell();
  const full=root.classList.contains('opn'),T=full?2350:1000;let t=0,last=0,rate=1,raf=0,shown=false,stop=false,A,B,to,W,H,cw,mw;
  if(full){ops=document.createElement('div');ops.className='wvo';ops.setAttribute('aria-hidden','true');
    const crest=stage.querySelector('.se-mark svg[data-r]');
    /* the falcon's backing is painted in the colour behind it: burgundy here, not the header's black */
    ops.innerHTML=`<div class="wvo-m">${crest?crest.outerHTML.replace(/#0b0a0c/g,'#7a1f35').replace(/id="bl1"/,'id="bl1o"').replace(/id="sb1"/,'id="sb1o"').replace(/#bl1\)/g,'#bl1o)').replace(/#sb1"/g,'#sb1o"'):''}</div><div class="wvo-w"><div><svg viewBox="0 0 870 288"><use href="#logo"/></svg></div></div>`;
    frame.appendChild(ops);A=ops.firstChild;B=ops.lastChild;const g=A.querySelectorAll('svg>g'),sw=g[0]?g[0].querySelectorAll('use'):[],hk=g[1];
    A._s=sw;A._h=hk}
  const place=()=>{W=stage.clientWidth;H=stage.clientHeight;const r=stage.querySelector('.se-logo').getBoundingClientRect(),s=stage.getBoundingClientRect();to={x:r.left-s.left+r.width/2,y:r.top-s.top+r.height/2,w:r.width};
    if(!full)return;const q=Math.min(W*.8,520);cw=q*.5;mw=q*.44;A.style.width=cw+'px';B.style.width=to.w+'px'};
  const show=()=>{if(shown)return;shown=true;root.classList.add('op2');const an=(s,d,y)=>document.querySelectorAll(s).forEach(n=>{try{n.animate([{opacity:0,translate:'0 '+y+'px'},{translate:'0 0'}],{duration:520,delay:d,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'})}catch(e){}});
    an('.se-c',0,-26);an('.se-over',60,14);an('.se-title',140,16);an('.se-hint',240,16);an('.bnav',200,0)};
  function paint(){
    if(!full){draw(t/T,1);return}
    const s=t/1000,cy=H*.46;
    /* crest: the two sabres swing in and cross, the falcon lands on them */
    const a=out(seg(s,.12,.62)),f=back(seg(s,.3,.72)),side=io(seg(s,.62,1.02)),go=io(seg(s,1.22,1.95));
    A._s.forEach((n,i)=>{const d=i?-1:1;n.style.opacity=seg(s,.12,.3);n.style.transform=(i?'matrix(-1,0,0,1,240,0) ':'')+`translate(${(1-a)*-70}px,${(1-a)*26}px) rotate(${(1-a)*-74}deg)`});
    if(A._h){A._h.style.opacity=seg(s,.3,.46);A._h.style.transform=`translate(130px,55px) scale(${.205*mix(.55,1,f)}) translate(-250px,-262px)`}
    const gap=-cw*.06,tot=cw+gap+mw,mx=mix(W/2,W/2-tot/2+cw/2,side),wx=W/2+tot/2-mw/2;
    A.style.opacity=1-seg(go,.25,.6);A.style.transform=`translate(-50%,-50%) translate(${mix(mx,to.x,go).toFixed(1)}px,${mix(cy,to.y+to.w*.31,go).toFixed(1)}px) scale(${mix(1,.55,go).toFixed(3)})`;
    /* the word comes out from beside the crest, then grows to its place */
    B.style.opacity=seg(side,.15,.4);B.firstChild.style.transform=`translateX(${((1-side)*-46).toFixed(1)}%)`;B.style.clipPath=`inset(-5% ${((1-side)*60).toFixed(1)}% -5% ${side<1?0:-5}%)`;
    B.style.transform=`translate(-50%,-50%) translate(${mix(wx,to.x,go).toFixed(1)}px,${mix(cy,to.y,go).toFixed(1)}px) scale(${mix(mw/to.w,1,go).toFixed(4)})`;
    draw(cl((s-1.12)/1.2),0);if(s>1.7)show()}
  function end(){if(stop)return;stop=true;cancelAnimationFrame(raf);off();show();root.classList.remove('opn','op2');if(ops){ops.remove();ops=null}draw(1,1);tell();try{sessionStorage.setItem('oyka_opn','1')}catch(e){}}
  function tick(n){if(stop)return;const d=last?Math.min(110,n-last):0;last=n;t+=d*rate;if(t>=T||!root.classList.contains('stg'))return end();paint();raf=requestAnimationFrame(tick)}
  const hurry=()=>{rate=5},moved=()=>{if(scrollY>2)end()},size=()=>{place();paint()},H1=[['pointerdown',hurry],['keydown',hurry],['wheel',hurry],['scroll',moved],['resize',size]];
  function off(){H1.forEach(([k,f])=>removeEventListener(k,f))}
  place();H1.forEach(([k,f])=>addEventListener(k,f,{passive:true}));paint();raf=requestAnimationFrame(tick);
  /* a tab opened in the background gets no frames: never leave the page behind the flat colour */
  setTimeout(()=>{if(!stop&&document.hidden)end()},5000)}
function finish(){root.classList.remove('opn','op2')}
if(stage){addEventListener('resize',()=>{if(cv&&!root.classList.contains('opn'))draw(1,1)});
  let dk=root.classList.contains('dark');new MutationObserver(()=>{const d=root.classList.contains('dark');if(d===dk)return;dk=d;if(cv&&!root.classList.contains('opn'))draw(1,1)}).observe(root,{attributes:true,attributeFilter:['class']});
  /* someone new writes a name first: the opening is what follows it */
  const ask=document.querySelector('.nm-back.ask');
  if(ask&&root.classList.contains('stg')){const o=new MutationObserver(()=>{if(ask.isConnected)return;o.disconnect();open()});o.observe(document.body,{childList:true})}
  else requestAnimationFrame(open)}

/* ---------- 2 · the wave between screens ---------- */
const R=[ /* w: width, d: how late it starts, c: colours; the wide dark ones go first, the gold thread follows them */
 {w:.62,d:0,c:['#2a0a14','#5a1628'],a:.1,f:.2},{w:.44,d:.05,c:['#5a1628','#8d2741'],a:.13,f:1.5},{w:.05,d:.1,c:['#a87a26','#f0d692'],a:.12,f:1.9},{w:.2,d:.13,c:['#a53a55','#7a1f35'],a:.12,f:2.5}];
let sw=null,sr=0;
function sweep(rev){if(!sw){sw=document.createElement('canvas');sw.className='wvx';sw.setAttribute('aria-hidden','true');document.body.appendChild(sw)}
  cancelAnimationFrame(sr);sw.style.display='block';const W=innerWidth,H=innerHeight,x=fit(sw,W,H,1.5),T=W<760?620:720,an=-.5,D=(W*Math.cos(an)+H*Math.sin(-an))/2,Y=(H*Math.cos(an)+W*Math.sin(-an))/2+20;let t0=0;
  const fills=R.map(r=>r.c);
  const frame=n=>{if(!t0)t0=n;const t=(n-t0)/T;x.clearRect(0,0,W,H);if(t>=1){sw.style.display='none';root.classList.remove('wvn');return}
    x.save();x.translate(W/2,H/2);if(rev)x.scale(-1,1);x.rotate(an);
    R.forEach((r,i)=>{const p=seg(t,r.d,r.d+.86),e=p*p*(3-2*p),w=r.w*D*(.45+.75*Math.sin(Math.PI*p)),am=r.a*D,cx=mix(-D*1.02-r.w*D-am,D*1.02+r.w*D+am,e);if(p<=0||p>=1)return;
      const edge=(y,k)=>am*Math.sin(y/Y*1.9+r.f+k+e*1.6);x.beginPath();
      for(let j=0;j<=22;j++){const y=-Y+2*Y*j/22;x.lineTo(cx+w/2+edge(y,.5),y)}for(let j=22;j>=0;j--){const y=-Y+2*Y*j/22;x.lineTo(cx-w/2+edge(y,0),y)}
      x.closePath();x.fillStyle=grad(x,cx-w/2,-Y,cx+w/2,Y,fills[i]);x.fill()});
    x.restore();sr=requestAnimationFrame(frame)};
  sr=requestAnimationFrame(frame)}
/* called by go() just before the screen changes. Safari's own swipe has already shown the way back, so nothing plays then */
window.oykaWave={turn(back){if(RM.matches||document.hidden||(window.oykaInstant&&window.oykaInstant()))return;root.classList.add('wvn');sweep(back)}};
})();
