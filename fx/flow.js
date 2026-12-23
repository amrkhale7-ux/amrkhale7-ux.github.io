/* oyka: GSAP for the first entrance of the page, Lenis for smooth mouse-wheel scrolling.
 * GSAP (https://gsap.com, free "standard" licence) and Lenis (darkroom.engineering, MIT) are kept in /vendor.
 * Phones keep their own native scrolling: Lenis only smooths the mouse wheel and trackpad. */
(function(){'use strict';
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const root=document.documentElement;

/* ---------- Lenis: smooth wheel scrolling, without breaking "back returns you to the same spot" ---------- */
let lenis=null;
if(window.Lenis&&!reduce){
  try{
    lenis=new Lenis({autoRaf:true,lerp:.12,allowNestedScroll:true,
      /* sheets, the file reader and anything marked data-lenis-prevent scroll on their own */
      prevent:n=>!!(n&&n.closest&&n.closest('.nm-back,.vw,.inst,[data-lenis-prevent]'))});
    /* every page jump the site makes goes through Lenis, so a jump is never pulled back by a wheel scroll still gliding */
    const native=window.scrollTo.bind(window);
    window.scrollTo=function(a,b){
      /* one argument in, one argument out: browsers read scrollTo({top:300},undefined) as scrollTo(0,0), which threw every wheel step back to the top */
      const plain=()=>b===undefined?native(a):native(a,b);
      if(!lenis)return plain();
      if(typeof a==='number'||typeof b==='number'){lenis.scrollTo(typeof b==='number'?b:window.scrollY,{immediate:true,force:true});return}
      if(a&&typeof a==='object'&&a.behavior==='smooth'&&typeof a.top==='number'){lenis.scrollTo(a.top,{force:true,duration:.9});return}
      return plain()};
    /* while a sheet or a file is open, the page behind it stays still */
    const hold=()=>{const locked=document.body.style.overflow==='hidden'||!!document.querySelector('.vw');if(locked&&!lenis.isStopped)lenis.stop();else if(!locked&&lenis.isStopped)lenis.start()};
    new MutationObserver(hold).observe(document.body,{attributes:true,attributeFilter:['style'],childList:true});
    window.oykaLenis=lenis;
  }catch(e){lenis=null}
}

/* ---------- laptop keyboard: arrows, Space and Page Down move the sheet or the file that just opened, not the page behind it ---------- */
if(matchMedia('(hover: hover) and (pointer: fine)').matches)
  new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(n.nodeType!==1)continue;
    const box=n.matches('.vw')?n.querySelector('.vw-sc'):n.matches('.nm-back')&&n.querySelector('.x')?n.querySelector('.nm'):null; /* the name box looks after its own field */
    if(box)setTimeout(()=>{if(!box.isConnected||n.contains(document.activeElement))return;if(!box.hasAttribute('tabindex'))box.tabIndex=-1;box.style.outline='none';box.focus({preventScroll:true})},60)}
  }).observe(document.body,{childList:true});

/* ---------- GSAP: the first time the page opens, the logo, title, subjects and bar come in one after another ---------- */
const g=window.gsap;
if(g&&!reduce){
  const intro=()=>{
    const home=document.getElementById('home');if(!home||home.hidden)return;
    /* the growing logo is the entrance now: only the bar comes in with it */
    if(document.documentElement.classList.contains('opn'))return; /* the opening in wave.js brings everything in */
    if(document.documentElement.classList.contains('stg')){g.from('.se-stage',{opacity:0,duration:.6,ease:'power2.out',clearProps:'opacity'});g.from('.bnav',{opacity:0,duration:.5,delay:.2,clearProps:'opacity'});return} /* opened straight into a subject: no entrance */
    const tl=g.timeline({defaults:{ease:'power3.out',clearProps:'transform,opacity,filter'}});
    tl.from('.cover .mid',{opacity:0,y:-12,scale:.97,duration:.7})
      .from('.intro.wrap > *:not([hidden])',{opacity:0,y:10,duration:.5,stagger:.06},'-=.45')
      .from('#home .tile',{opacity:0,y:22,scale:.96,filter:'blur(4px)',duration:.6,stagger:{each:.05,from:'start'}},'-=.3')
      .from('.bnav',{opacity:0,duration:.5},'-=.5');
  };
  if(document.getElementById('home'))intro();else document.addEventListener('oyka:built',()=>requestAnimationFrame(intro),{once:true});
}
})();
