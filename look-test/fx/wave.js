/* oyka opening. Dec 28: the whole eagle flies in with the swords, lands on them and becomes the round seal, in one move.
 * Then the word, and the ribbons sweep up and settle as the wavy foot of the logo screen. Our own drawing on plain canvases; it plays once and stops.
 * It draws a few hundred lines a frame on one canvas, with everything that can be worked out beforehand worked out beforehand (plan).
 * The whole of it shows once per visit; a refresh in the same visit gets only the ribbons. Nothing runs with reduced motion.
 * A touch: the eagle calls (if sound is on) and it moves faster; a second touch, a key or the wheel finishes it; a scroll ends it.
 * Sound never starts by itself: only a touch or the name button lets it, and never after the opening. The bird: fx/eagle.js. Styles: <style id="wave">. */
(function(){'use strict';
const root=document.documentElement;
const cl=v=>v<0?0:v>1?1:v,mix=(a,b,t)=>a+(b-a)*t,io=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,out=t=>1-Math.pow(1-t,3.4),back=t=>1+2.2*Math.pow(t-1,3)+1.2*Math.pow(t-1,2);
const seg=(t,a,b)=>cl((t-a)/(b-a));
function fit(c,w,h,cap){const d=Math.min(devicePixelRatio||1,cap),W=Math.round(w*d),H=Math.round(h*d);if(c.width!==W||c.height!==H){c.width=W;c.height=H}const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);return x}
const grad=(x,x0,y0,x1,y1,cs)=>{const g=x.createLinearGradient(x0,y0,x1,y1);cs.forEach((c,i)=>g.addColorStop(i/(cs.length-1),c));return g};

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
let paperC='';const st=(k,v)=>{if(cv.style[k]!==v)cv.style[k]=v};
function draw(t,from){if(!cv||!root.classList.contains('stg'))return;const W=stage.clientWidth,H=stage.clientHeight;if(!W||!H)return;
  /* once settled, only the foot of the screen is kept, so scrolling stays light */
  const y0=from&&t>=1?Math.floor(H*.66):0;st('top',y0+'px');st('height',(H-y0)+'px');st('transformOrigin','50% '+-y0+'px');const x=fit(cv,W,H-y0,2);x.clearRect(0,0,W,H);x.translate(0,-y0);
  if(!paperC||t>=1||t<=0)paperC=getComputedStyle(stage).backgroundColor;const paper=paperC;
  for(let i=from;i<L.length;i++){const l=L[i],u=io(seg(t,l.a,l.b)),v=1-u,y=l.s.map((s,k)=>(v*v*s+2*u*v*l.m[k]+u*u*l.e[k])*H);
    x.beginPath();x.moveTo(-2,y[0]);x.bezierCurveTo(W*.34,y[1],W*.66,y[2],W+2,y[3]);x.lineTo(W+2,H+2);x.lineTo(-2,H+2);x.closePath();
    x.fillStyle=l.c?grad(x,0,H*.5,W,H,l.c):paper;x.fill()}}
/* the ribbons ride the lower edge of the black screen as it shrinks, then fade into the gold line of the thin header */
window.oykaRide=(h,H,o)=>{if(!cv)return 0;const f=1-cl((o-.5)/.3);cv.style.opacity=f;cv.style.visibility=f?'visible':'hidden';cv.style.transform=`scaleY(${Math.max(.05,h/H).toFixed(4)})`;return f};
const tell=()=>{if(window.oykaStage)window.oykaStage.redo()};


/* ---------- the flight ---------- */
/* One move from the first beat to the logo: it comes in from far with the swords in its claws, sweeps down and up across the screen, lets them go as it brakes,
 * comes down on them, folds its wings, and the camera goes in on its head while the head, the ring and the swords become the seal. Every curve starts and stops softly. */
const T0=4700,DROP=1.58,SET=2.24,LAND=2.46,ZOOM=2.7,END=3.86;
/* a smooth way through [time, value, ...] marks: no corners, still at both ends unless told otherwise */
const way=(k,v0)=>{const n=k.length,m=k.map((p,i)=>i===0?(v0==null?0:v0):i===n-1?0:(()=>{const a=p[0]-k[i-1][0],b=k[i+1][0]-p[0],d=(p[1]-k[i-1][1])/a,e=(k[i+1][1]-p[1])/b;return (d*b+e*a)/(a+b)})());
  return t=>{if(t<=k[0][0])return k[0][1]+m[0]*(t-k[0][0]);if(t>=k[n-1][0])return k[n-1][1];let i=0;while(t>k[i+1][0])i++;const h=k[i+1][0]-k[i][0],z=(t-k[i][0])/h,z2=z*z,z3=z2*z;return (2*z3-3*z2+1)*k[i][1]+(z3-2*z2+z)*h*m[i]+(3*z2-2*z3)*k[i+1][1]+(z3-z2)*h*m[i+1]}};
const sf=(t,a,b)=>{const u=seg(t,a,b);return u*u*u*(u*(6*u-15)+10)};
/* the arm of the wing and its tip, which follows a little later; down is quicker than up */
const w1=q=>{const h=q*6.2832;return Math.cos(h+.42*Math.sin(h))};
const LOW=1.64,P1=.43,P2=.36,turnOf=s=>s<LOW?.5+(s-LOW)/P1:.5+(s-LOW)/P2;
/* what depends only on the screen, worked out once */
function plan(W,H,to){const U=Math.min(W*.0012,H*.00072,.8),s5=U*.86,FX=W/2,FY=H*.67,X1=FX-12*s5,Y1=FY-502*s5,R=Math.min(W*.5,430*U);
  return {W,H,to,U,s5,FX,FY,X1,Y1,qf:to.w/512,q0:s5*1.25,
    x:way([[0,W/2+R*1.2],[.55,W/2+R*.62],[1.12,FX-R*.14],[1.62,FX-R*.34],[2.05,X1-R*.1],[LAND,X1]],-R*1.15),
    y:way([[0,H*.13],[.55,H*.25],[1.12,Y1+H*.06],[1.62,Y1-H*.05],[2.05,Y1-H*.1],[LAND,Y1]],H*.12),
    k:way([[0,.3],[.55,.5],[1.12,.86],[1.62,1.04],[2.05,1.05],[LAND,1]],.3),
    p6:way([[0,10],[.55,13],[1.12,0],[1.62,-15],[2.1,-24]],0),p5:way([[1.4,-64],[1.75,-52],[2.1,-24],[LAND,-7],[LAND+.34,0]])}}
/* the bird at s seconds */
function bird(s,q){const {U,s5,H}=q,z=sf(s,ZOOM,3.72),n=turnOf(s),br=sf(s,1.66,2.1),am=mix(56,25,br),bs=mix(32,68,br),st=sf(s,2.2,LAND+.12);
  let up=mix(bs+am*w1(n),90,st),tip=mix(bs+7+am*1.02*w1(n-.115),95,st);
  const live=1-sf(s,2.1,LAND),bob=Math.sin((n-.05)*6.2832)*12*U*live*Math.min(1,q.k(s)),dv=s-LAND,dip=dv>0?16*U*Math.exp(-dv*6.5)*Math.sin(dv*13):0;
  let X=q.x(s),Y=q.y(s)+bob+dip,S=s5*q.k(s);
  /* the camera: the head travels straight to its place in the logo and grows to its size */
  if(z>0){const S1=1.5*q.qf;S=s5*Math.pow(S1/s5,z);const ex=mix(q.X1-91*s5,q.to.x-35*q.qf,z),ey=mix(q.Y1-171*s5,q.to.y-104*q.qf,z);X=ex+91*S;Y=ey+171*S+dip*(1-z)}
  return {z,dip,x:X,y:Y,s:S,g:sf(s,1.5,1.84),w:sf(s,2.66,3.34),tuck:34*sf(s,2.72,3.2),p6:q.p6(s)+Math.sin(n*6.2832)*2.5*live,p5:q.p5(s),up,tip,sway:Math.sin(n*6.2832-1.1)*4*(1-sf(s,1.4,DROP)),t6:Math.cos(n*6.2832-.8)*4,
    tail:-12*Math.sin(Math.PI*seg(s,2.0,LAND+.3))+27*sf(s,LAND+.06,ZOOM+.1)+25*sf(s,2.72,3.2),leg:mix(30,0,sf(s,2.12,LAND+.05)),fold:sf(s,LAND+.02,2.98),sp:.05*live*(1+Math.sin(n*6.2832)),nod:-4*Math.sin(Math.PI*sf(s,LAND-.1,ZOOM+.3)),sink:600*Math.pow(sf(s,3.36,3.84),1.3)}}
/* one frame. x: canvas, s: seconds, q: the plan */
function fly(x,s,q){const E=window.oykaEagle;if(!E)return;const P=E.P2,{W,H,to,qf,FX,FY,q0}=q,b=bird(s,q),z=b.z;
  /* the swords: held, let go one after the other, turning over once on the way down, then the bird's weight on them, then up into the logo */
  /* the swords rise a little ahead of the head, so it always stands on them */
  const zs=sf(s,ZOOM,3.58),kq=mix(q0,qf,zs),SX=mix(FX,to.x,zs),SY=mix(FY+b.dip,to.y+106*qf,zs);
  const hold=(o,k)=>{const h=E.held(o)[k];return [h[0],h[1],Math.atan2(h[3]-h[1],h[2]-h[0]),q0*o.s/q.s5]};
  const sw=(k,t0)=>{const u=seg(s,t0,t0+SET-DROP),e=k==='B'?11:0;
    if(u<=0){E.sword(x,k,...hold(b,k),e);return}
    if(u>=1){x.save();x.translate(SX,SY);x.scale(kq,kq);x.translate(-256,-362);x.fillStyle='#dcae45';x.fill(P[k==='A'?'back':'front'],'evenodd');x.restore();return}
    /* it falls and turns round its own middle, whole, with a small swing past its place as it is caught */
    const a=hold(bird(t0,q),k),m=k==='A'?-1:1,z0=Math.atan2(-191,318.5*m),L=371.4*q0,c0=[a[0]+Math.cos(a[2])*371.4*a[3]/2,a[1]+Math.sin(a[2])*371.4*a[3]/2],h1=[FX+(256-113.1)*-m*q0,FY+(405.9-362)*q0],c1=[h1[0]+Math.cos(z0)*L/2,h1[1]+Math.sin(z0)*L/2];
    let d=z0-a[2];d=Math.atan2(Math.sin(d),Math.cos(d));const v=u*u*(3-2*u),an=a[2]+d*(v+.05*Math.sin(Math.PI*seg(u,.7,1))),q1=mix(a[3],q0,v),cx=mix(c0[0],c1[0],v),cy=mix(c0[1],c1[1],mix(u*u,v,.55)),l=371.4*q1/2;
    E.sword(x,k,cx-Math.cos(an)*l,cy-Math.sin(an)*l,an,q1,e)};
  const swords=()=>{sw('A',DROP);sw('B',DROP+.03)};
  const shut=sf(s,2.84,3.7),r0=Math.hypot(W,H)*.62,R=shut>0?mix(r0,251*qf,Math.pow(shut,.55)):0,cx=mix(W/2,to.x,z),cy=mix(H*.42,to.y,z);
  if(s<SET+.04)swords();
  if(s<END){x.save();if(z>0){if(R){x.beginPath();x.arc(cx,cy,R*.945,0,7);x.clip()}
      /* what goes down goes down behind the blades */
      const d=mix(620,0,sf(s,ZOOM+.1,3.3)),c=mix(60,0,sf(s,ZOOM,2.95)),yy=v=>SY+v*kq;x.beginPath();x.moveTo(-9999,-9999);x.lineTo(-9999,yy(d-150));x.lineTo(SX-178*kq,yy(d-150));x.lineTo(SX-178*kq,yy(c-150));x.quadraticCurveTo(SX-90*kq,yy(c-38),SX,yy(c+4));x.quadraticCurveTo(SX+90*kq,yy(c-38),SX+178*kq,yy(c-150));x.lineTo(SX+178*kq,yy(d-150));x.lineTo(9999,yy(d-150));x.lineTo(9999,-9999);x.closePath();x.clip()}
    E.bird(x,b);x.restore()}
  if(s>=END){x.beginPath();x.arc(to.x,to.y,250.9*qf,0,7);x.fillStyle='#0b0a0c';x.fill();x.save();x.translate(to.x,to.y);x.scale(qf,qf);x.translate(-256,-256);x.fillStyle='#fdf6ec';x.fill(P.head,'evenodd');x.fillStyle='#dcae45';x.fill(P.beak,'evenodd');x.restore()}
  /* the rings draw themselves round while the circle comes in */
  const ring=(rr,lw,c,t,dir)=>{if(t<=0)return;const a=-Math.PI/2;x.beginPath();x.arc(cx,cy,rr,a,a+dir*6.2832*t,dir<0);x.lineWidth=lw;x.lineCap='butt';x.strokeStyle=c;x.stroke()};
  if(shut>0){const f=R/(251*qf);ring(235.8*qf*f,16.7*qf*mix(1.5,1,shut),'#fdf6ec',sf(s,2.96,3.74),1);ring(216.8*qf*f,5*qf,'#dcae45',sf(s,3.12,3.92),-1)}
  if(s>=SET+.04)swords();
  const lo=seg(s,3.6,4.02);if(lo>0){const b2=back(lo);x.save();x.translate(to.x,to.y);x.scale(qf,qf);x.translate(0,181);x.scale(b2,b2);x.translate(-256,-437);x.fillStyle='#dcae45';x.fill(P.lotus,'evenodd');x.restore()}}

/* ---------- its call ---------- */
const snd={ac:null,buf:null,raw:null,ok:false,
  on(){try{return localStorage.getItem('oyka_snd')!=='0'}catch(e){return true}},
  get(){if(!this.raw&&this.on())this.raw=fetch('/look-test/fx/eagle.mp3?v=202612282300').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);return this.raw},
  /* called from inside a touch, a click or a key: the only moment a browser lets sound start */
  wake(){if(!this.on())return;try{this.ac=this.ac||new(window.AudioContext||window.webkitAudioContext)();if(this.ac.state!=='running')this.ac.resume();this.ok=true;if(!this.buf&&this.get())this.get().then(b=>b&&!this.buf?new Promise((y,n)=>{const p=this.ac.decodeAudioData(b.slice(0),y,n);if(p&&p.catch)p.catch(()=>{})}):this.buf).then(b=>{this.buf=b;if(this.next){const f=this.next;this.next=null;f()}}).catch(()=>{})}catch(e){}},
  play(at,len,vol){if(!this.ok||!this.on())return;if(!this.buf){if(at===0)this.next=()=>{if(root.classList.contains('opn'))this.play(at,len,vol)};return}try{const n=this.ac.createBufferSource(),g=this.ac.createGain();n.buffer=this.buf;g.gain.value=vol;n.connect(g);g.connect(this.ac.destination);n.start(0,at,len)}catch(e){}},
  cried:false,cry(){if(this.cried)return;this.cried=true;this.play(0,1.5,.5)},
  end(){const a=this.ac;this.next=null;if(a)setTimeout(()=>{try{a.close()}catch(e){}},2000);this.ac=this.buf=null;this.ok=false}};
const BEATS=[.2,.62,1.05,1.47,1.84,2.2];

function open(){
  if(done||!stage||!root.classList.contains('stg')){finish();return}
  done=true;cv=document.createElement('canvas');cv.className='wv';cv.setAttribute('aria-hidden','true');frame.insertBefore(cv,frame.firstChild);tell();
  const full=root.classList.contains('opn')&&!!window.oykaEagle,T=full?T0:1000;if(!full)root.classList.remove('opn');
  let taps=0,t=0,last=0,rate=1,raf=0,shown=false,stop=false,to,W,H,bt=0,cap=2,pl=null;
  if(full){ops=document.createElement('canvas');ops.className='wvo';ops.setAttribute('aria-hidden','true');stage.appendChild(ops);snd.get();if(snd.ok)setTimeout(()=>snd.cry(),260)}
  const place=()=>{W=stage.clientWidth;H=stage.clientHeight;const r=stage.querySelector('.se-over').getBoundingClientRect(),s=stage.getBoundingClientRect();to={x:r.left-s.left+r.width/2,y:r.top-s.top+r.height/2,w:r.width};pl=plan(W,H,to);
    /* how sharp: settled before the first frame, never changed on the way */
    cap=W*H*4>3.4e6?Math.max(1,Math.sqrt(3.4e6/(W*H))):2};
  const show=()=>{if(shown)return;shown=true;root.classList.add('op2');const an=(s,d,y)=>document.querySelectorAll(s).forEach(n=>{try{n.animate([{opacity:0,translate:'0 '+y+'px'},{translate:'0 0'}],{duration:520,delay:d,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'})}catch(e){}});
    an('.se-logo',0,18);an('.se-c',60,-26);an('.se-title',160,16);an('.se-hint',260,16);an('.bnav',220,0)};
  function paint(){
    if(!full){draw(t/T,1);return}
    const s=t/1000;{const x=fit(ops,W,H,cap);x.clearRect(0,0,W,H);fly(x,s,pl)}
    while(bt<BEATS.length&&s>=BEATS[bt]){if(rate<2.5)snd.play(1.6,.36,.4);bt++}
    if(s>3.2)draw(cl((s-3.2)/1.4),0);if(s>3.62)show()}
  function end(){if(stop)return;stop=true;cancelAnimationFrame(raf);off();show();root.classList.remove('opn','op2');if(ops){ops.remove();ops=null}draw(1,1);tell();snd.end();try{sessionStorage.setItem('oyka_opn','1')}catch(e){}}
  /* by the clock: a phone that misses a frame lands on the right moment, it never plays slower. Only a real stall (a tab left behind) is not made up for */
  function tick(n){if(stop)return;const d=last?Math.min(400,n-last):0;last=n;t+=d*rate;if(t>=T||!root.classList.contains('stg'))return end();
    try{paint()}catch(e){return end()}raf=requestAnimationFrame(tick)}
  const inBtn=e=>e.target&&e.target.closest&&e.target.closest('button');
  const tap=e=>{if(inBtn(e))return;if(!full||!snd.on()||taps++){rate=6;return}snd.wake();snd.cry();rate=1.7},hurry=e=>{if(e.type==='keydown'&&inBtn(e))return;rate=6},moved=()=>{if(scrollY>2)end()},
    /* the sound button: off stops it at once, on is itself a touch, so it calls */
    press=e=>{if(!full||!e.target.closest||!e.target.closest('.se-snd'))return;if(snd.on()){snd.cried=false;snd.wake();snd.cry()}else snd.end()},size=()=>{place();paint()},H1=[['pointerup',tap],['keydown',hurry],['wheel',hurry],['scroll',moved],['resize',size],['click',press]];
  function off(){H1.forEach(([k,f])=>removeEventListener(k,f))}
  place();H1.forEach(([k,f])=>addEventListener(k,f,{passive:true}));
  setTimeout(end,T+6000);
  try{paint()}catch(e){return end()}
  /* it takes off when the page behind it has finished building and the phone is keeping up: two calm frames in a row, and never later than a second */
  const calm=()=>{let from=0,p=0,ok=0;const f=n=>{if(stop)return;from=from||n;const l=document.getElementById('list'),built=!l||!l.querySelector('.mo-fl');ok=p&&n-p<24&&built?ok+1:0;p=n;if(ok>1||n-from>1000||taps){raf=requestAnimationFrame(tick)}else raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)};
  if(full)calm();else raf=requestAnimationFrame(tick);
  /* a tab opened in the background gets no frames: never leave the page behind the flat colour */
  setTimeout(()=>{if(!stop&&document.hidden)end()},5000)}
function finish(){root.classList.remove('opn','op2')}
if(stage){addEventListener('resize',()=>{if(cv&&!root.classList.contains('opn'))draw(1,1)});
  let dk=root.classList.contains('dark');new MutationObserver(()=>{const d=root.classList.contains('dark');if(d===dk)return;dk=d;if(cv&&!root.classList.contains('opn'))draw(1,1)}).observe(root,{attributes:true,attributeFilter:['class']});
  /* someone new writes a name first: the opening is what follows it, and the press on the button is the touch that lets it call */
  const ask=document.querySelector('.nm-back.ask');
  if(ask&&root.classList.contains('stg')){snd.get();const w=()=>snd.wake(),ev=['click','keydown'];ev.forEach(k=>addEventListener(k,w,true));
    const o=new MutationObserver(()=>{if(ask.isConnected)return;o.disconnect();ev.forEach(k=>removeEventListener(k,w,true));open()});o.observe(document.body,{childList:true})}
  else requestAnimationFrame(open)}
window.oykaFly=fly;
window.oykaWave=1; /* tells the page its script arrived */
})();
