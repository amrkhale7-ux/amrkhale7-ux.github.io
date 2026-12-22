/* Glass Surface on the bottom bar, ported from React to plain JavaScript for the oyka site.
 * Original: React Bits by David Haz, https://reactbits.dev/components/glass-surface
 * Copyright (c) 2026 David Haz. MIT + Commons Clause (used here as part of a website, as the licence allows).
 * Chrome, Edge and Android bend what passes under the bar (the original's displacement map and colour split).
 * Safari and Firefox can't bend a live page with a filter, so they get the original's own frosted glass, which is light on an iPhone.
 * The looks are in <style id="app-ui">. */
(function(){'use strict';
const ua=navigator.userAgent,webkit=/AppleWebKit/.test(ua)&&!/Chrome|Chromium|Edg\//.test(ua);
const bends=(()=>{if(webkit||/Firefox\//.test(ua))return false;const p=document.createElement('div');p.style.backdropFilter='url(#glass)';return p.style.backdropFilter!==''})();
const O={borderWidth:.07,brightness:50,opacity:.93,blur:11,displace:2.2,distortionScale:-150,red:0,green:10,blue:20};
function boot(){const nav=document.querySelector('.bnav');if(!nav)return false;if(nav.classList.contains('gls'))return true;
  nav.classList.add('gls',bends?'gls-svg':'gls-frost');
  if(!bends){nav.insertAdjacentHTML('afterbegin','<span class="gls-sheen" aria-hidden="true"></span><span class="gls-rim" aria-hidden="true"></span>');return true}
  const ch=(n,v)=>`<feDisplacementMap in="SourceGraphic" in2="map" scale="${O.distortionScale+O[n]}" xChannelSelector="R" yChannelSelector="G" result="d${n}"/><feColorMatrix in="d${n}" type="matrix" values="${v}" result="${n}"/>`;
  const box=document.createElement('div');box.setAttribute('aria-hidden','true');box.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
  box.innerHTML=`<svg width="0" height="0"><filter id="oyka-glass" color-interpolation-filters="sRGB" x="0%" y="0%" width="100%" height="100%"><feImage x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map"/>${ch('red','1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0')}${ch('green','0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0')}${ch('blue','0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0')}<feBlend in="red" in2="green" mode="screen" result="rg"/><feBlend in="rg" in2="blue" mode="screen" result="output"/><feGaussianBlur in="output" stdDeviation="${O.displace}"/></filter></svg>`;
  document.body.appendChild(box);const img=box.querySelector('feImage');
  const map=()=>{const w=nav.offsetWidth,h=nav.offsetHeight;if(!w||!h)return;const r=parseFloat(getComputedStyle(nav).borderTopLeftRadius)||0,e=Math.min(w,h)*O.borderWidth*.5;
    const s=`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="a" x1="100%" y1="0%" x2="0%" y2="0%"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="red"/></linearGradient><linearGradient id="b" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="blue"/></linearGradient><filter id="c" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${O.blur}"/></filter></defs><rect width="${w}" height="${h}" fill="black"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#a)"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#b)" style="mix-blend-mode:difference"/><rect x="${e}" y="${e}" width="${w-e*2}" height="${h-e*2}" rx="${r}" fill="hsl(0 0% ${O.brightness}% / ${O.opacity})" filter="url(#c)"/></svg>`;
    img.setAttribute('href','data:image/svg+xml,'+encodeURIComponent(s))};
  map();new ResizeObserver(map).observe(nav);return true}
if(!boot()){let n=0;const t=setInterval(()=>{if(boot()||++n>40)clearInterval(t)},150)}
})();
