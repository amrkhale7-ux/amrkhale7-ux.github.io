/* Refine Frame on an opening file, ported from React to plain JavaScript for the oyka site.
 * Original: React Bits by David Haz, https://reactbits.dev/micro/refine-frame
 * Copyright (c) 2026 David Haz. MIT + Commons Clause (used here as part of a website, as the licence allows).
 * The shader is the original. While the file comes, a frame of burgundy mist waits in the page's place; when the page is ready
 * the frame closes on it and the mist clears, all in under a second. The real page is already under it, so scrolling or a tap ends it at once. */
(function(){'use strict';
const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D photo;
uniform vec2 size;
uniform vec2 crop;
uniform float time;
uniform float progress;
uniform float sweep;
out vec4 outColor;

float hash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
             mix(hash(i + vec2(0,1)), hash(i + 1.0), f.x), f.y);
}

float cloud(vec2 p) {
  mat2 m = mat2(1.64,1.18,-1.18,1.64);
  float a = noise(p);
  p = m * p + 7.3;
  a += 0.48 * noise(p);
  return a + 0.23 * noise(m * p);
}

vec3 sampleImage(vec2 uv, float level) {
  return textureLod(photo, (uv - 0.5) * crop + 0.5, level).rgb;
}

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  uv.y = 1.0 - uv.y;
  vec2 p = (uv - 0.5) * size / min(size.x, size.y);
  float t = time * 0.32;
  vec2 bend = vec2(cloud(p * 2.1 + vec2(t, -0.5 * t)), cloud(p * 1.9 - t + 5.0)) - 0.85;
  vec2 flow = p + bend * 0.22;
  float mist = cloud(flow * 3.1 + vec2(0.3 * t, t)) - 0.85;
  float silk = cloud(flow * 5.6 + mist * 0.55 - vec2(t, 0.0)) - 0.85;
  float wave = dot(uv - 0.5, vec2(0.38, -0.66));
  wave += 0.10 * sin(p.x * 5.1 + t * 1.6) + 0.23 * mist + 0.064 * silk;
  float drift = wave - (progress - 0.67) * 1.74;
  float veil = smoothstep(-0.3, 0.28, drift);
  float unresolved = 1.0 - smoothstep(0.75, 1.0, progress);
  float remaining = mix(1.0 - smoothstep(0.18, 1.0, progress), veil, sweep);
  remaining = (0.22 + 0.78 * remaining) * unresolved;

  vec2 offset = (bend + silk * 0.22) * 0.32 * remaining;
  vec2 pixels = vec2(textureSize(photo, 0)) * crop;
  float blur = max(0.0, log2(min(pixels.x, pixels.y) / 12.0));
  vec3 fog = sampleImage(clamp(uv + offset, 0.0, 1.0), blur + mist);
  float detail = max(0.0, blur - 1.9) * unresolved;
  vec3 sharp = sampleImage(uv, detail + 1.4 * remaining);
  vec3 ink = pow(fog, vec3(1.55)) * (0.72 + mist * 0.4) + 0.02;
  vec2 eddy = vec2(sin(flow.x * 4.7 - 2.1 * t + mist * 2.7), cos(flow.y * 3.8 + t));
  vec3 tint = sampleImage(clamp(uv * 0.6 + 0.2 + eddy * 0.2, 0.0, 1.0), blur);
  tint = mix(tint, fog, 0.4);
  tint /= max(0.18, max(tint.r, max(tint.g, tint.b)));
  float swirl = 0.5 + 0.5 * cos(15.0 * flow.y + 4.0 * silk + 3.0 * t);
  ink += tint * (0.065 + 0.2 * swirl * swirl) * (0.9 + mist);
  vec3 base = mix(sharp, ink, remaining);

  vec2 field = (p + bend * 0.055) * 55.0;
  vec2 id = floor(field);
  float seed = hash(id);
  vec2 point = fract(field) - 0.5 + 0.64 * (vec2(seed, hash(id + 7.1)) - 0.5);
  float star = max(0.0, 1.0 - length(point) * 6.5);
  float blink = pow(max(0.0, 0.5 + 0.5 * sin(seed * 62.0 + 2.8 * time)), 3.0);
  base += (tint + 0.5) * star * blink * 0.54 * remaining;
  base += (hash(gl_FragCoord.xy) - 0.5) * (0.048 * remaining + 0.025 * unresolved);
  outColor = vec4(base, 1.0);
}`;

const createReveal = (canvas, img) => {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
  if (!gl) return null;
  const program = gl.createProgram();
  const texture = gl.createTexture();
  const dispose = () => {
    gl.useProgram(null);
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
  };

  try {
    if (!program || !texture) throw new Error();
    const attach = (type, source) => {
      const shader = gl.createShader(type);
      if (!shader) throw new Error();
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    };
    attach(gl.VERTEX_SHADER, VERTEX);
    attach(gl.FRAGMENT_SHADER, FRAGMENT);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error();
    gl.useProgram(program);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    else
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([122, 31, 53, 255]));
    gl.generateMipmap(gl.TEXTURE_2D);
    if (gl.getError() !== gl.NO_ERROR) throw new Error();
    const uniform = name => gl.getUniformLocation(program, name);
    const size = uniform('size');
    const crop = uniform('crop');
    const time = uniform('time');
    const progress = uniform('progress');
    const sweep = uniform('sweep');
    const ratio = img ? img.width / img.height : 1;
    const resize = () => {
      const scale = Math.min(2, window.devicePixelRatio || 1, 1280 / Math.max(canvas.clientWidth, canvas.clientHeight));
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
      const aspect = canvas.width / canvas.height;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform2f(crop, Math.min(1, aspect / ratio), Math.min(1, ratio / aspect));
    };
    resize();
    return {
      resize,
      dispose,
      draw(seconds, amount, highlight) {
        gl.uniform1f(time, seconds);
        gl.uniform1f(progress, amount);
        gl.uniform1f(sweep, highlight ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  } catch {
    dispose();
    return null;
  }
};

const RM=matchMedia('(prefers-reduced-motion: reduce)'),MS=820;
const TICK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>';
window.oykaRefine=function(vw){
  const sc=vw.querySelector('.vw-sc');if(RM.matches||!sc)return null;
  const box=document.createElement('div');box.className='rff';box.setAttribute('aria-hidden','true');
  box.innerHTML='<div class="rff-f"><canvas></canvas></div><span class="rff-c"><i></i><b>بيفتح الملف</b></span>';vw.appendChild(box);
  const fr=box.firstChild,cv=fr.firstChild;let raf=0,t0=performance.now(),done=0,gone=false,R=null;
  const put=(x,y,w,h)=>{fr.style.left=x+'px';fr.style.top=y+'px';fr.style.width=w+'px';fr.style.height=h+'px'};
  const area=()=>{const a=sc.getBoundingClientRect(),b=vw.getBoundingClientRect();box.style.top=a.top-b.top+'px';box.style.height=a.height+'px';return a};
  const a=area(),w=Math.min(sc.clientWidth-16,900),h=Math.min(w*.71,a.height+30);put((a.width-w)/2,10,w,h);
  try{R=createReveal(cv,null)}catch(e){R=null}if(!R){box.remove();return null}
  const end=()=>{if(gone)return;gone=true;cancelAnimationFrame(raf);try{R&&R.dispose();const g=cv.getContext('webgl2'),x=g&&g.getExtension('WEBGL_lose_context');if(x)x.loseContext()}catch(e){}box.remove();sc.removeEventListener('wheel',end);sc.removeEventListener('pointerdown',end);sc.removeEventListener('keydown',end)};
  const loop=now=>{if(gone)return;if(!vw.isConnected)return end();
    if(!done){R.draw((now-t0)/1000,Math.min(.3,(now-t0)/4000),true)}
    else{const p=Math.min(1,(now-done)/MS),e=1-Math.pow(1-p,3);R.draw((now-t0)/1000,.3+.7*p,true);
      fr.style.setProperty('--g',(18*(1-e)).toFixed(1)+'px');fr.style.transform=`scale(${(1.035-.035*e).toFixed(4)})`;fr.style.borderRadius=(22-20*e).toFixed(1)+'px';
      if(p>=1){box.classList.add('out');gone=true;setTimeout(()=>{gone=false;end()},180);return}}
    raf=requestAnimationFrame(loop)};
  raf=requestAnimationFrame(loop);
  return{end,
    /* slot: the page's place in the reader; page: the canvas pdf.js has just drawn */
    ready(slot,page){if(done||gone)return;area();const r=slot.getBoundingClientRect(),b=box.getBoundingClientRect();put(r.left-b.left,r.top-b.top,r.width,r.height);
      try{R.dispose();R=createReveal(cv,page)}catch(e){R=null}if(!R)return end();
      done=performance.now();box.classList.add('ok');box.querySelector('b').textContent='جاهز';box.querySelector('i').innerHTML=TICK;
      sc.addEventListener('wheel',end,{passive:true});sc.addEventListener('pointerdown',end,{passive:true});sc.addEventListener('keydown',end)}}};
})();
