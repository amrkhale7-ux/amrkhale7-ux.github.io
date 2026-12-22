/* Flip Card with a Holo Card face, ported from React to plain JavaScript for the oyka site.
 * Originals: React Bits by David Haz, https://reactbits.dev/micro/flip-card and https://reactbits.dev/components/holo-card
 * Copyright (c) 2026 David Haz. MIT + Commons Clause (used here as part of a website, as the licence allows).
 * The holo shader and the spring numbers are the originals. For oyka: the question is on a burgundy holo face and the answer on a plain,
 * scrolling back. On the question a finger (or a tap) turns the card; on the answer a sideways swipe says «عرفتها» or «لسه».
 * Only the card on screen shines: one small WebGL canvas moves from card to card, 30 fps on phones, and it rests when nobody touches it. */
(function(){'use strict';
const VERTEX = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const FRAGMENT = `#version 300 es
precision highp float;

uniform sampler2D uArt;
uniform vec2 uSize;
uniform float uAspect;
uniform vec2 uTilt;
uniform vec2 uLight;
uniform float uDistance;
uniform int uPreset;
uniform float uIntensity;
uniform float uScale;
uniform float uEdge;
uniform float uFrame;
uniform float uRadius;
uniform float uGlare;
uniform vec3 uFoil;
uniform float uReady;
uniform vec3 uBase;

out vec4 outColor;

const float TAU = 6.28318530718;

struct Foil {
  float mask;
  float angle;
  float jitter;
  vec2 facet;
};

float hash(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

vec2 hash2(vec2 p) {
  return vec2(hash(p), hash(p + 17.31));
}

vec3 hue(float t) {
  t = abs(fract(t * 0.5) * 2.0 - 1.0);
  vec3 c = mix(vec3(0.1, 0.25, 1.0), vec3(0.0, 0.85, 1.0), smoothstep(0.0, 0.25, t));
  c = mix(c, vec3(0.25, 1.0, 0.2), smoothstep(0.25, 0.45, t));
  c = mix(c, vec3(1.0, 0.92, 0.05), smoothstep(0.45, 0.65, t));
  c = mix(c, vec3(1.0, 0.45, 0.05), smoothstep(0.65, 0.85, t));
  return mix(c, vec3(0.95, 0.12, 0.3), smoothstep(0.85, 1.0, t));
}

Foil bursts(vec2 p) {
  vec2 q = mat2(0.7071068, 0.7071068, -0.7071068, 0.7071068) * (p - vec2(0.5, 0.5 * uAspect)) / (0.283 / uScale);
  vec2 d = fract(q) - 0.5;
  float u = length(d) / 0.49;
  float angle = atan(d.y, d.x);
  if (u < 0.12) {
    float ring = min(floor(u / 0.045 + 0.5), 2.0);
    float count = max(1.0, ring * 6.0);
    float spot = (floor(angle / TAU * count) + 0.5) / count * TAU;
    vec2 dot = vec2(cos(spot), sin(spot)) * ring * 0.045;
    float m = smoothstep(0.024, 0.012, length(d / 0.49 - dot));
    return Foil(m, angle, 0.5, vec2(0.0));
  }
  bool inner = u < 0.66;
  float slot = angle / TAU * (inner ? 56.0 : 72.0);
  bool shifted = mod(floor(slot), 2.0) > 0.5;
  vec2 band = inner ? (shifted ? vec2(0.45, 0.61) : vec2(0.33, 0.49)) : (shifted ? vec2(0.84, 0.99) : vec2(0.7, 0.85));
  float across = abs(u - (band.x + band.y) * 0.5) / ((band.y - band.x) * 0.5);
  float along = abs(fract(slot) - 0.5) * 2.0;
  float width = inner ? 0.72 : 0.6;
  float m = smoothstep(1.0, 0.78, across) * smoothstep(width, width - 0.2, along);
  return Foil(m, angle, 0.5, vec2(0.0));
}

Foil stars(vec2 p) {
  Foil best = Foil(0.0, 0.0, 0.0, vec2(0.0));
  vec2 g = p / (0.08 / uScale);
  vec2 base = floor(g);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 id = base + vec2(float(i), float(j));
      float pick = hash(id + 1.3);
      vec2 d = g - (id + 0.5 + (hash2(id) - 0.5) * 0.55);
      float m = smoothstep(0.07, 0.035, length(d));
      if (pick < 0.62) {
        float size = mix(0.16, 0.5, pow(hash(id + 9.0), 1.8));
        float sector = TAU / (pick < 0.3 ? 4.0 : 5.0);
        float k = abs(fract((atan(d.y, d.x) + hash(id + 4.0) * TAU) / sector) - 0.5) * 2.0;
        float edge = size * mix(1.0, 0.36, pow(k, 0.6));
        m = smoothstep(edge, edge * 0.8, length(d));
      }
      if (m > best.mask) best = Foil(m, hash(id + 6.0) * TAU, hash(id + 8.0), (hash2(id + 2.0) - 0.5) * 0.6);
    }
  }
  return best;
}

Foil shards(vec2 p) {
  vec2 g = p * 19.0 * uScale;
  vec2 base = floor(g);
  float best = 9.0;
  float second = 9.0;
  vec2 id = base;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 cell = base + vec2(float(i), float(j));
      float d = length(cell + 0.08 + hash2(cell) * 0.84 - g);
      if (d < best) {
        second = best;
        best = d;
        id = cell;
      } else if (d < second) {
        second = d;
      }
    }
  }
  float crack = smoothstep(0.015, 0.07, second - best);
  float shine = 0.25 + 0.75 * pow(hash(id + 7.7), 2.0);
  return Foil((0.2 + 0.8 * crack) * shine, hash(id + 3.17) * TAU, hash(id + 11.73), (hash2(id + 5.0) - 0.5) * 0.5);
}

Foil cosmos(vec2 p) {
  Foil best = Foil(0.0, 0.0, 0.0, vec2(0.0));
  vec2 g = p / (0.16 / uScale);
  vec2 base = floor(g);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 id = base + vec2(float(i), float(j));
      vec2 d = g - (id + 0.5 + (hash2(id) - 0.5) * 0.7);
      float size = mix(0.16, 0.52, hash(id + 2.0));
      float r = length(d);
      float m = max(smoothstep(0.05, 0.0, abs(r - size)), smoothstep(size, size - 0.04, r) * 0.22);
      if (m > best.mask) best = Foil(m, hash(id + 6.0) * TAU + atan(d.y, d.x) * 0.5, hash(id + 1.0), (hash2(id + 4.0) - 0.5) * 0.5);
    }
  }
  vec2 fine = p / (0.035 / uScale);
  vec2 cell = floor(fine);
  float dots = smoothstep(0.2, 0.1, length(fine - cell - 0.5 - (hash2(cell + 9.0) - 0.5) * 0.6)) * step(0.55, hash(cell + 2.0));
  if (dots > best.mask) best = Foil(dots, hash(cell) * TAU, hash(cell + 3.0), (hash2(cell + 7.0) - 0.5) * 0.6);
  return best;
}

Foil rainbow(vec2 p) {
  return Foil(0.86 + 0.14 * hash(floor(p * 700.0 * uScale)), 0.2, 0.5, vec2(0.0));
}

Foil swirl(vec2 p) {
  vec2 d = p - vec2(0.5, 0.42 * uAspect);
  float angle = atan(d.y, d.x);
  float rays = 0.55 + 0.45 * smoothstep(0.3, 0.7, abs(fract(angle / TAU * 60.0 * uScale) - 0.5) * 2.0);
  return Foil(rays, angle, length(d), vec2(0.0));
}

Foil glitter(vec2 p) {
  vec2 g = p * 72.0 * uScale;
  vec2 cell = floor(g);
  float size = mix(0.18, 0.4, hash(cell + 3.0));
  float m = smoothstep(size, size * 0.55, length(fract(g) - 0.5 - (hash2(cell) - 0.5) * 0.5)) * step(0.25, hash(cell + 5.0));
  return Foil(m, hash(cell + 7.0) * TAU, hash(cell + 9.0), (hash2(cell + 11.0) - 0.5) * 0.9);
}

Foil gold(vec2 p) {
  Foil flake = glitter(p * 0.8);
  if (flake.mask > 0.5) return flake;
  float etch = 0.55 + 0.45 * smoothstep(0.2, 0.8, abs(fract((p.x * 0.6 + p.y) * 140.0 * uScale) - 0.5) * 2.0);
  return Foil(etch, 0.9, 0.4, vec2(0.0));
}

vec3 sparkles(vec2 p, vec3 halfway, vec2 sweep, float awake) {
  vec2 g = p * 62.0;
  vec2 cell = floor(g);
  vec2 d = fract(g) - 0.5 - (hash2(cell) - 0.5) * 0.36;
  float spin = hash(cell + 3.0) * TAU;
  d = mat2(cos(spin), -sin(spin), sin(spin), cos(spin)) * d;
  vec2 a = abs(d);
  float hexagon = max(a.x * 0.866 + a.y * 0.5, a.y);
  float size = mix(0.22, 0.38, hash(cell + 2.0));
  float piece = smoothstep(size, size - 0.07, hexagon) * step(0.42, hash(cell + 4.0));
  vec3 facet = normalize(vec3((hash2(cell + 6.0) - 0.5) * 0.9, 1.0));
  float flash = pow(max(dot(facet, halfway), 0.0), 6.0);
  vec3 tint = hue(dot(sweep, vec2(cos(spin), sin(spin))) * 1.2 + dot(sweep, vec2(0.8, 0.6)) * 0.8 + hash(cell + 8.0) * 0.5);
  vec3 color = piece * tint * (0.3 + 1.6 * flash) * awake;
  vec2 fine = p * 210.0;
  vec2 speckCell = floor(fine);
  float speck = smoothstep(0.24, 0.0, length(fract(fine) - 0.5 - (hash2(speckCell) - 0.5) * 0.5)) * step(0.72, hash(speckCell + 1.0));
  float speckFlash = pow(max(dot(normalize(vec3((hash2(speckCell + 2.0) - 0.5) * 0.9, 1.0)), halfway), 0.0), 10.0);
  return color + vec3(1.2) * speck * speckFlash * (1.0 - piece);
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x / uSize.x, 1.0 - gl_FragCoord.y / uSize.y);
  vec2 p = vec2(uv.x, uv.y * uAspect);
  vec2 center = vec2(0.5, 0.5 * uAspect);
  vec2 q = abs(p - center) - center + uRadius;
  float outside = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float pixel = 1.0 / uSize.x;
  float alpha = clamp(0.5 - outside / pixel, 0.0, 1.0);
  vec4 sampled = texture(uArt, uv);
  if (uReady > 0.5) alpha *= sampled.a;
  if (alpha <= 0.0) {
    outColor = vec4(0.0);
    return;
  }
  vec3 art = uReady > 0.5 ? pow(sampled.rgb, vec3(2.2)) : uBase;

  mat3 rx = mat3(1.0, 0.0, 0.0, 0.0, cos(uTilt.x), sin(uTilt.x), 0.0, -sin(uTilt.x), cos(uTilt.x));
  mat3 ry = mat3(cos(uTilt.y), 0.0, -sin(uTilt.y), 0.0, 1.0, 0.0, sin(uTilt.y), 0.0, cos(uTilt.y));
  mat3 turn = rx * ry;
  vec3 world = turn * vec3(p - center, 0.0);
  vec3 view = normalize(transpose(turn) * (vec3(0.0, 0.0, uDistance) - world));
  vec3 lamp = vec3((uLight - 0.5) * vec2(1.1, 1.1 * uAspect), 0.9);
  vec3 light = normalize(transpose(turn) * (lamp - world));
  vec3 halfway = normalize(light + view);
  vec2 sweep = light.xy + view.xy;
  float sheen = pow(max(halfway.z, 0.0), 10.0);
  float shine = pow(max(halfway.z, 0.0), 80.0);
  float frame = 1.0 - smoothstep(uFrame - pixel, uFrame + pixel, -outside);

  Foil f;
  if (uPreset == 0) f = bursts(p);
  else if (uPreset == 1) f = stars(p);
  else if (uPreset == 2) f = shards(p);
  else if (uPreset == 3) f = cosmos(p);
  else if (uPreset == 4) f = rainbow(p);
  else if (uPreset == 5) f = swirl(p);
  else if (uPreset == 6) f = glitter(p);
  else f = gold(p);

  vec3 metal = uPreset == 7 ? vec3(1.0, 0.74, 0.38) * dot(uFoil, vec3(0.3333)) * 1.15 : uFoil;
  vec4 look = uPreset == 0 ? vec4(0.25, 1.9, 0.12, 1.0)
    : uPreset == 1 ? vec4(0.6, 1.4, 0.3, 1.0)
    : uPreset == 2 ? vec4(0.9, 0.9, 0.6, 0.5)
    : uPreset == 3 ? vec4(0.7, 1.2, 0.35, 0.85)
    : uPreset == 4 ? vec4(0.0, 2.2, 0.0, 0.45)
    : uPreset == 5 ? vec4(1.6, 0.3, 0.0, 0.4)
    : uPreset == 6 ? vec4(0.9, 1.0, 0.6, 1.0)
    : vec4(0.3, 1.0, 0.2, 0.95);
  vec2 dir = vec2(cos(f.angle), sin(f.angle));
  float phase = dot(sweep, dir) * look.x + dot(sweep, vec2(0.8, 0.6)) * look.y + f.jitter * look.z;
  float spoke = 1.0;
  if (uPreset == 5) {
    float facing = dot(normalize(sweep + 0.0001), dir);
    phase = f.jitter * 2.4 + facing * 0.6 + length(sweep) * 0.8;
    spoke = 0.3 + 0.7 * smoothstep(0.25, 0.95, abs(facing));
  }
  vec3 tint = hue(phase);
  if (uPreset == 7) tint = mix(tint, metal, 0.65);
  float glint = pow(max(dot(normalize(vec3(f.facet, 1.0)), halfway), 0.0), 24.0) * step(0.001, length(f.facet));
  bool layered = uPreset == 2 || uPreset == 4 || uPreset == 5 || uPreset == 7;
  vec3 foil = (layered ? tint : mix(tint, vec3(1.0), 0.12)) * (1.15 + 0.3 * sheen) + metal * glint * 1.2;
  float tilted = smoothstep(0.02, 0.21, length(sin(uTilt)));
  float awake = mix(0.2, 1.0, tilted);
  float strength = uIntensity * f.mask * (1.0 - frame) * awake;
  float band = uPreset == 5 ? spoke : layered ? 0.25 + 0.75 * smoothstep(0.3, 0.95, 0.5 + 0.5 * cos(phase * TAU * 0.5 + 1.3)) : 1.0;
  vec3 color = layered
    ? 1.0 - (1.0 - art) * (1.0 - clamp(foil * look.w * band * strength, 0.0, 1.0))
    : mix(art, foil, clamp(strength * look.w, 0.0, 1.0));
  color += sparkles(p, halfway, sweep, mix(0.55, 1.0, tilted)) * uEdge * frame;
  color += uFoil * sheen * 0.12 * frame;
  color += vec3(sheen * 0.07 + shine * 0.3) * uGlare;
  color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));
  outColor = vec4(color * alpha, alpha);
}
`;

const compile = (gl, type, source) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
};

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const RM=matchMedia('(prefers-reduced-motion: reduce)'),phone=()=>matchMedia('(pointer: coarse)').matches||innerWidth<700;

/* ---------- the shine: one WebGL canvas for every card ---------- */
let H=null;
function holo(){
  if(H!==null)return H;H=false;
  const canvas=document.createElement('canvas');canvas.className='flp-h';canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false});if(!gl)return H;
  const v=compile(gl,gl.VERTEX_SHADER,VERTEX),f=compile(gl,gl.FRAGMENT_SHADER,FRAGMENT);if(!v||!f)return H;
  const p=gl.createProgram();gl.attachShader(p,v);gl.attachShader(p,f);gl.bindAttribLocation(p,0,'position');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))return H;
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
  gl.useProgram(p);const u=n=>gl.getUniformLocation(p,n),U={};['uArt','uSize','uAspect','uTilt','uLight','uDistance','uPreset','uIntensity','uScale','uEdge','uFrame','uRadius','uGlare','uFoil','uReady','uBase'].forEach(n=>U[n]=u(n));
  canvas.addEventListener('webglcontextlost',()=>{canvas.remove();H=false});
  const lin=c=>c.map(x=>Math.pow(x/255,2.2));
  return H={canvas,draw(s){const d=Math.min(devicePixelRatio||1,phone()?1.25:1.75),cw=canvas.clientWidth,ch=canvas.clientHeight,w=Math.max(1,Math.round(cw*d)),h=Math.max(1,Math.round(ch*d));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    gl.viewport(0,0,w,h);gl.uniform1i(U.uArt,0);gl.uniform2f(U.uSize,w,h);gl.uniform1f(U.uAspect,h/w);gl.uniform2f(U.uTilt,s.tx*Math.PI/180,s.ty*Math.PI/180);gl.uniform2f(U.uLight,s.lx,s.ly);
    gl.uniform1f(U.uDistance,1100/Math.max(1,cw));gl.uniform1i(U.uPreset,1);gl.uniform1f(U.uIntensity,.62);gl.uniform1f(U.uScale,.8);gl.uniform1f(U.uEdge,.55);gl.uniform1f(U.uFrame,.026);gl.uniform1f(U.uRadius,22/Math.max(1,cw));gl.uniform1f(U.uGlare,.45);
    gl.uniform3fv(U.uFoil,lin([243,213,138]));gl.uniform3fv(U.uBase,lin([92,20,38]));gl.uniform1f(U.uReady,0);gl.drawArrays(gl.TRIANGLES,0,3)}}
}

/* ---------- the card ---------- */
let N=0;
window.oykaFlip=function(host,o){
  const el=document.createElement('div');el.className='flp fc';el.tabIndex=0;el.setAttribute('role','button');
  el.innerHTML=`<span class="flp-sh" aria-hidden="true"></span><div class="flp-r"><div class="flp-f flp-a"><div class="flp-in">${o.front}</div></div><div class="flp-f flp-b"><div class="flp-in" data-lenis-prevent>${o.back}</div></div></div><span class="swl" aria-hidden="true"></span>`;
  host.replaceChildren(el);
  const A=el.querySelector('.flp-a'),B=el.querySelector('.flp-b'),lab=el.querySelector('.swl'),sh=el.querySelector('.flp-sh');
  const G=RM.matches?null:holo();if(G){A.insertBefore(G.canvas,A.firstChild);A.classList.add('hl')}
  let back=!!o.flipped,goal=back?180:0,drag=null,raf=0,last=0,over=false,awake=performance.now(),px=.5,py=.5;
  const s={t:goal,vt:0,tx:0,vx:0,ty:0,vy:0,lx:.36,vlx:0,ly:.26,vly:0,k:1,vk:0},clock=Math.random()*40;
  const face=()=>{el.setAttribute('aria-pressed',back);el.setAttribute('aria-label',back?'رجّع الكارت للسؤال':'اقلب الكارت وشوف الإجابة');el.classList.toggle('ans',back);A.inert=back;B.inert=!back;A.setAttribute('aria-hidden',back);B.setAttribute('aria-hidden',!back);if(RM.matches)el.dataset.fade=back?'back':'front'};
  const spr=(x,v,to,st,da,dt)=>{v+=((to-x)*st-v*da)*dt;return[x+v*dt,v]};
  const IDLE=phone()?7000:20000;
  function frame(now){raf=0;if(!el.isConnected)return;
    if(phone()&&last&&now-last<15&&!drag){raf=requestAnimationFrame(frame);return}
    const dt=Math.min(1/30,last?(now-last)/1000:1/60);last=now;
    const drift=!over&&!drag&&!back&&now-awake<IDLE,t=clock+now/1000;let gx=0,gy=0,lx=.36,ly=.26,k=1;
    if(over&&!drag){gx=(.5-py)*2*8;gy=(px-.5)*2*10;lx=px;ly=py;k=1.015}
    else if(drift){gx=Math.sin(t*.7)*3;gy=Math.sin(t*.53+1.2)*5;lx=.5+Math.sin(t*.41)*.42;ly=.38+Math.sin(t*.33+.6)*.3}
    const n=Math.ceil(dt*240),h=dt/n;
    for(let i=0;i<n;i++){if(!drag||drag.mode!=='turn')[s.t,s.vt]=spr(s.t,s.vt,goal,170,20,h);
      [s.tx,s.vx]=spr(s.tx,s.vx,gx,150,18,h);[s.ty,s.vy]=spr(s.ty,s.vy,gy,150,18,h);[s.lx,s.vlx]=spr(s.lx,s.vlx,lx,220,30,h);[s.ly,s.vly]=spr(s.ly,s.vly,ly,220,30,h);[s.k,s.vk]=spr(s.k,s.vk,k,320,30,h)}
    const f=Math.abs(Math.cos(s.t*Math.PI/180));
    const still=!drag&&Math.abs(s.t-goal)<.05&&Math.abs(s.vt)<.5;if(still){s.t=goal;s.vt=0}
    turn(back&&still?0:s.tx,s.t+(back&&still?0:s.ty),s.k);
    sh.style.transform=`scaleX(${(.1+.9*f).toFixed(3)})`;sh.style.opacity=(.15+.85*f*f).toFixed(3);
    if(G&&G.canvas.parentNode===A&&Math.cos(s.t*Math.PI/180)>-.05)G.draw(s);
    const busy=!still||drag||drift||(over&&!back)||Math.abs(s.vx)+Math.abs(s.vy)+Math.abs(s.vk)*40>.03||Math.abs(s.tx-gx)+Math.abs(s.ty-gy)>.03;
    if(busy)raf=requestAnimationFrame(frame);else last=0}
  /* Each side turns by itself and only the side that faces you shows; they change over exactly when the card is edge-on.
     iPhones don't reliably hide the back of a 3D card that holds a moving canvas (the question stayed on, mirrored, then the answer jumped in), so nothing here leans on backface-visibility. */
  let facing=null;
  function turn(rx,ry,k){const c=`perspective(1100px) scale(${k.toFixed(4)}) rotateX(${rx.toFixed(3)}deg) rotateY(`,f=Math.cos(ry*Math.PI/180)>=0;
    A.style.transform=c+ry.toFixed(3)+'deg)';B.style.transform=c+(ry+180).toFixed(3)+'deg)';
    if(f!==facing){facing=f;A.classList.toggle('off',!f);B.classList.toggle('off',f)}}
  const wake=()=>{awake=performance.now();if(!raf&&!RM.matches){last=0;raf=requestAnimationFrame(frame)}};
  function to(deg){goal=deg;const b=Math.abs(Math.round(deg/180))%2===1;if(b!==back){back=b;if(back)B.firstChild.scrollTop=0;face();if(o.onFlip)o.onFlip(back)}wake()}
  const flip=()=>to(back?goal-180:goal+180);
  const slide=(x,on)=>{el.style.transition=on?'transform .22s ease':'none';el.style.transform=x?`translateX(${x}px) rotate(${x/24}deg)`:'';el.classList.toggle('swr',x>0);el.classList.toggle('swn',x<0);lab.textContent=x>0?'عرفتها ✓':'لسه';lab.style.opacity=Math.min(1,Math.abs(x)/90)};
  el.addEventListener('pointerdown',e=>{if(e.button>0||drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,base:s.t,mode:'',hist:[]};wake()});
  el.addEventListener('pointermove',e=>{
    if(!drag){if(e.pointerType==='mouse'){const r=el.getBoundingClientRect();px=clamp((e.clientX-r.left)/r.width,0,1);py=clamp((e.clientY-r.top)/r.height,0,1);over=true;wake()}return}
    if(e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.mode){if(Math.abs(dx)<(e.pointerType==='touch'?10:6)||Math.abs(dx)<Math.abs(dy)*1.2)return;if(RM.matches&&!back)return;drag.mode=back?'swipe':'turn';try{el.setPointerCapture(e.pointerId)}catch(_){}}
    if(drag.mode==='turn'){const d=drag.base+dx/el.clientWidth*180,n=performance.now();s.t=d;s.vt=0;drag.hist.push([n,d]);while(drag.hist.length>2&&n-drag.hist[0][0]>90)drag.hist.shift()}
    else{drag.dx=dx;slide(dx)}});
  const end=(e,cancel)=>{if(!drag||e.pointerId!==drag.id)return;const g=drag;drag=null;if(e.pointerType!=='mouse')over=false;
    if(!g.mode){if(!cancel)flip();else wake();return}
    if(g.mode==='turn'){const a=g.hist[0],b=g.hist[g.hist.length-1];let v=0;if(!cancel&&a&&b&&b[0]>a[0]&&performance.now()-b[0]<60)v=(b[1]-a[1])/(b[0]-a[0])*1000;
      /* a quarter of the way, or a quick flick, is enough to turn it */const off=s.t+v*.16-goal;s.vt=v;to(cancel||Math.abs(off)<42?goal:goal+(off>0?180:-180));return}
    const dx=g.dx||0;if(!cancel&&Math.abs(dx)>90){const r=dx>0;slide(r?520:-520,true);setTimeout(()=>r?o.onRight&&o.onRight():o.onLeft&&o.onLeft(),190)}else slide(0,true)};
  el.addEventListener('pointerup',e=>end(e));el.addEventListener('pointercancel',e=>end(e,true));
  el.addEventListener('pointerleave',()=>{over=false;wake()});
  el.addEventListener('click',e=>{if(e.detail===0)flip()}); /* a screen reader's press has no pointer */
  el.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();if(!e.repeat)flip()});
  face();if(!RM.matches)turn(0,goal,1);wake();
  return{el,flip,get back(){return back}}};
})();
