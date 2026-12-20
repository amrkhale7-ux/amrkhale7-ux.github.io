/* Line Spiral background, ported from React to plain JavaScript for the oyka site.
 * Original: React Bits by David Haz, https://reactbits.dev/backgrounds/line-spiral
 * Copyright (c) 2026 David Haz. MIT + Commons Clause (used here as part of a website, as the licence allows).
 * oyka changes: brand colours, behind every screen in the dark theme only (paused under the file reader), lower resolution and 30 fps on phones, still frame when the phone asks for less motion. */
(function(){'use strict';
const MAX_COLORS=8;
const MAX_PULSES=3;
const MAX_LAYERS=4;
const MAX_RENDER_DIM=2400;
const BLOOM_LEVELS=4;
const INTRO_SECONDS=2.4;
const PULSE_SECONDS=2.2;
const MAX_RENDER_DIM_OYKA=1600;
const VERTEX=`#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
const SCENE=`#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec2 uLook;
uniform float uFocal;
uniform float uTravel;
uniform float uSpin;
uniform float uTwist;
uniform float uLines;
uniform float uLayers;
uniform float uWidth;
uniform float uWarp;
uniform float uWave;
uniform float uReach;
uniform float uBlur;
uniform float uSpread;
uniform float uHue;
uniform float uStreaks;
uniform float uStreakPhase;
uniform float uSeed;
uniform vec3 uColors[${MAX_COLORS}];
uniform float uColorCount;
uniform vec4 uPulses[${MAX_PULSES}];
uniform vec4 uCursor;
uniform vec2 uDrag;
uniform float uIntro;
uniform float uIntroHead;
out vec4 outColor;

const float TAU = 6.28318530718;

vec3 tint(float t) {
  float x = fract(t) * uColorCount;
  float i = floor(x);
  float f = x - i;
  f = f * f * (3.0 - 2.0 * f);
  int a = int(i);
  int b = int(mod(i + 1.0, uColorCount));
  return mix(uColors[a], uColors[b], f);
}

float hash(float n) {
  return fract(sin(n * 12.9898 + uSeed * 78.233) * 43758.5453);
}

vec3 strand(float k, float d, float layer, float depth, float halfWidth, float edge, float lz) {
  float id = mod(k, uLines) + layer * 13.0;
  float h1 = hash(id);
  float h2 = hash(id + 41.0);
  halfWidth *= 0.7 + 0.6 * hash(id + 7.0);
  float w = max(halfWidth, edge * 0.5);
  float t = clamp((w + edge - d) / (2.0 * edge), 0.0, 1.0);
  float body = t * t * (3.0 - 2.0 * t) * min(1.0, halfWidth / w);
  if (body <= 0.0) return vec3(0.0);
  body *= 1.0 - 0.35 * smoothstep(0.0, w + edge, d);
  float world = depth + uTravel;
  float band = pow(0.5 + 0.5 * sin(world * 1.1 + h1 * TAU + uStreakPhase), 6.0);
  float streak = mix(1.0, 0.3 + 2.6 * band, uStreaks);
  float strength = 0.35 + 0.65 * h2;
  float front = uIntro - h1 * 0.4;
  float reveal = smoothstep(front - 0.3, front, lz);
  float head = exp(-pow((lz - front) / 0.12, 2.0)) * uIntroHead;
  vec3 tone = tint(world * 0.06 * uSpread + uHue + h1 * 0.12);
  return tone * body * (strength * streak * reveal + head * 2.5);
}

float pulses(float lz) {
  float lift = 0.0;
  for (int k = 0; k < ${MAX_PULSES}; k++) {
    vec4 pulse = uPulses[k];
    if (pulse.w <= 0.0) continue;
    float band = lz - pulse.x;
    lift += pulse.y * exp(-band * band / 0.05);
  }
  return lift;
}

void main() {
  float px = 1.0 / uRes.y;
  vec2 screen = (gl_FragCoord.xy - 0.5 * uRes) * px;
  vec2 toCursor = screen - uCursor.xy;
  float spot = dot(toCursor, toCursor);
  float near = exp(-spot / 0.04);
  vec2 uv = screen - toCursor * uCursor.w * near - uDrag * exp(-spot / 0.08) - uLook;
  float r = max(length(uv), 1e-3);
  float angle = atan(uv.y, uv.x);
  float lr = log(r);
  float wave = uWarp * (0.55 * sin(lr * 1.9 + uWave) + 0.3 * sin(lr * 3.7 - uWave * 1.37 + 2.1));
  float slope = uWarp * (1.045 * cos(lr * 1.9 + uWave) + 1.11 * cos(lr * 3.7 - uWave * 1.37 + 2.1));
  float cursor = 1.0 + uCursor.z * near;
  vec3 light = vec3(0.0);
  for (int i = 0; i < ${MAX_LAYERS}; i++) {
    float layer = float(i);
    if (layer >= uLayers) break;
    float share = layer / max(uLayers - 1.0, 1.0);
    float radius = pow(1.8, layer);
    float depth = radius * uFocal / r;
    float far = 1.0 - smoothstep(uReach * 0.12, uReach, depth);
    if (far <= 0.0) continue;
    float lz = log(depth);
    float twist = uTwist * mix(1.0, 1.3, share);
    float bend = slope - twist;
    float gap = r * TAU / (uLines * sqrt(1.0 + bend * bend)) / px;
    float dense = smoothstep(2.5, 7.0, gap);
    float spin = uSpin * mix(1.0, 0.5, share) + hash(layer + 91.0) * TAU;
    float phase = (angle - twist * lz - spin - wave) * uLines / TAU;
    float nearest = floor(phase + 0.5);
    float offset = phase - nearest;
    float halfWidth = uWidth * r / radius / px;
    float soft = uBlur * 0.016 * max(log(1.6 / depth), 0.0) / px;
    float edge = sqrt(soft * soft + 0.36);
    float lift = pulses(lz);
    float weight = far * dense * mix(1.0, 0.55, share) * cursor;
    vec3 lit = strand(nearest, abs(offset) * gap, layer, depth, halfWidth, edge, lz);
    lit += strand(nearest + sign(offset), (1.0 - abs(offset)) * gap, layer, depth, halfWidth, edge, lz);
    light += (lit * (1.0 + lift) + vec3(dot(lit, vec3(0.3333))) * lift * 0.8) * weight;
  }
  outColor = vec4(light, 1.0);
}`;
const DOWN=`#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform float uExposure;
out vec4 outColor;
vec3 pick(vec2 at) {
  vec3 c = texture(uSource, at).rgb * uExposure;
  float peak = max(max(c.r, c.g), c.b);
  return c * smoothstep(0.3, 1.4, peak);
}
void main() {
  vec2 uv = gl_FragCoord.xy * 2.0 * uTexel;
  vec3 c = pick(uv + vec2(-0.5, -0.5) * uTexel);
  c += pick(uv + vec2(0.5, -0.5) * uTexel);
  c += pick(uv + vec2(-0.5, 0.5) * uTexel);
  c += pick(uv + vec2(0.5, 0.5) * uTexel);
  outColor = vec4(c * 0.25, 1.0);
}`;
const SHRINK=`#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTexel;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy * 2.0 * uTexel;
  vec3 c = texture(uSource, uv + vec2(-0.5, -0.5) * uTexel).rgb;
  c += texture(uSource, uv + vec2(0.5, -0.5) * uTexel).rgb;
  c += texture(uSource, uv + vec2(-0.5, 0.5) * uTexel).rgb;
  c += texture(uSource, uv + vec2(0.5, 0.5) * uTexel).rgb;
  outColor = vec4(c * 0.25, 1.0);
}`;
const BLUR=`#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uStep;
uniform vec2 uSize;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  vec3 c = texture(uSource, uv).rgb * 0.2270270;
  c += texture(uSource, uv + uStep * 1.3846154).rgb * 0.3162162;
  c += texture(uSource, uv - uStep * 1.3846154).rgb * 0.3162162;
  c += texture(uSource, uv + uStep * 3.2307692).rgb * 0.0702703;
  c += texture(uSource, uv - uStep * 3.2307692).rgb * 0.0702703;
  outColor = vec4(c, 1.0);
}`;
const UP=`#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform sampler2D uBase;
uniform vec2 uSize;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  outColor = vec4(texture(uBase, uv).rgb + texture(uSource, uv).rgb, 1.0);
}`;
const COMPOSITE=`#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform vec2 uRes;
uniform float uExposure;
uniform float uGlow;
uniform float uGrain;
uniform float uFade;
uniform float uFrame;
uniform float uLightMode;
uniform float uOpacity;
out vec4 outColor;

float h31(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

float feather(float x, float w) {
  if (w <= 0.0) return 1.0;
  float t = clamp(min(x, 1.0 - x) / w, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = texture(uScene, uv).rgb * uExposure + texture(uBloom, uv).rgb * uGlow;
  vec3 col = 1.0 - exp(-c);
  col *= feather(uv.x, uFade * 0.34) * feather(uv.y, uFade * 0.44);
  float top = max(max(col.r, col.g), col.b);
  float noise = h31(vec3(floor(gl_FragCoord.xy), uFrame)) - 0.5;
  if (uLightMode > 0.5) {
    vec3 hue = col / max(top, 1e-3);
    float lum = dot(hue, vec3(0.2126, 0.7152, 0.0722));
    vec3 ink = clamp(hue * (0.26 / max(lum, 0.12)), 0.0, 1.0);
    ink = mix(ink, vec3(0.16, 0.11, 0.12), clamp(1.0 - (top - min(min(col.r, col.g), col.b)) * 3.0, 0.0, 1.0) * 0.85);
    float alpha = clamp(top * 1.4 - 0.05, 0.0, 1.0) * 0.95;
    alpha = clamp(alpha + noise * uGrain * alpha, 0.0, 1.0);
    outColor = vec4(ink * alpha, alpha) * uOpacity;
    return;
  }
  col = clamp(col + noise * uGrain * (0.25 + col), 0.0, 1.0);
  outColor = vec4(col, max(max(col.r, col.g), col.b)) * uOpacity;
}`;
const PROGRAMS={
  scene: {
    source: SCENE,
    uniforms: [
      'uRes',
      'uLook',
      'uFocal',
      'uTravel',
      'uSpin',
      'uTwist',
      'uLines',
      'uLayers',
      'uWidth',
      'uWarp',
      'uWave',
      'uReach',
      'uBlur',
      'uSpread',
      'uHue',
      'uStreaks',
      'uStreakPhase',
      'uSeed',
      'uColors',
      'uColorCount',
      'uPulses',
      'uCursor',
      'uDrag',
      'uIntro',
      'uIntroHead'
    ]
  },
  down: { source: DOWN, uniforms: ['uSource', 'uTexel', 'uExposure'] },
  shrink: { source: SHRINK, uniforms: ['uSource', 'uTexel'] },
  blur: { source: BLUR, uniforms: ['uSource', 'uStep', 'uSize'] },
  up: { source: UP, uniforms: ['uSource', 'uBase', 'uSize'] },
  composite: {
    source: COMPOSITE,
    uniforms: ['uScene', 'uBloom', 'uRes', 'uExposure', 'uGlow', 'uGrain', 'uFade', 'uFrame', 'uLightMode', 'uOpacity']
  }
};
const NAMES=Object.keys(PROGRAMS);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

function compile(gl,type,source){const s=gl.createShader(type);if(!s)return null;gl.shaderSource(s,source);gl.compileShader(s);return s}
function makeProgram(gl,source,names){
  const v=compile(gl,gl.VERTEX_SHADER,VERTEX),f=compile(gl,gl.FRAGMENT_SHADER,source),p=v&&f?gl.createProgram():null;
  if(!p)return null;gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);
  const ok=gl.getProgramParameter(p,gl.LINK_STATUS);gl.deleteShader(v);gl.deleteShader(f);
  if(!ok){gl.deleteProgram(p);return null}
  const u={};names.forEach(n=>u[n]=gl.getUniformLocation(p,n));return{program:p,uniforms:u}
}

/* oyka: brand colours, one look for the ivory day theme and one for the dark theme */
const THEMES={
  light:{colors:['#7a1f35','#b8892b','#9c2c47'],lightMode:true,opacity:.55,glow:.6,brightness:1},
  dark:{colors:['#9c2c47','#b8892b','#f5ecdd'],lightMode:false,opacity:.7,glow:.55,brightness:.85}
};
const BASE={colorSpread:1,colorSpeed:.15,lines:5,layers:3,twist:1,turn:-1,speed:.55,spin:.2,thickness:1,warp:.5,streaks:.6,depth:1,blur:.35,grain:0,fade:0,mouseStrength:1};

const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const phone=matchMedia('(pointer: coarse)').matches||innerWidth<700;

function start(){
  if(document.getElementById('lsp'))return;
  const box=document.createElement('div');box.id='lsp';box.setAttribute('aria-hidden','true');
  const canvas=document.createElement('canvas');box.appendChild(canvas);
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
  if(!gl)return; /* no WebGL2: the page simply keeps its plain background */
  const floatTargets=!!gl.getExtension('EXT_color_buffer_float');
  const programs={};
  for(const n of NAMES){const p=makeProgram(gl,PROGRAMS[n].source,PROGRAMS[n].uniforms);if(!p)return;programs[n]=p}
  document.body.insertBefore(box,document.body.firstChild);
  document.documentElement.classList.add('lsp-on');

  const vao=gl.createVertexArray();
  const probe=document.createElement('canvas');probe.width=probe.height=1;const pc=probe.getContext('2d',{willReadFrequently:true});
  const toRgb=c=>{pc.clearRect(0,0,1,1);pc.fillStyle='#000';pc.fillStyle=c;pc.fillRect(0,0,1,1);const d=pc.getImageData(0,0,1,1).data;return[d[0]/255,d[1]/255,d[2]/255]};
  const colorData=new Float32Array(MAX_COLORS*3),pulseData=new Float32Array(MAX_PULSES*4);
  let S=null,paletteKey='',colorCount=1;
  function theme(){S=Object.assign({},BASE,THEMES[document.documentElement.classList.contains('dark')?'dark':'light']);
    const key=S.colors.join('|');if(key!==paletteKey){paletteKey=key;colorData.fill(0);S.colors.forEach((c,i)=>colorData.set(toRgb(c),i*3));colorCount=S.colors.length}}
  theme();

  const st={travel:2,spin:0,hue:0,wave:0,streak:0,clock:0,frame:0,intro:reduce.matches?INTRO_SECONDS+2:0,width:1,height:1,targets:null,
    pointer:{x:0,y:0,inside:false,placed:false},look:{x:0,y:0,vx:0,vy:0},cursor:{x:0,y:0,glow:0,energy:0},trail:{x:0,y:0},drag:{x:0,y:0},surge:0,pulses:[]};

  function makeTarget(w,h){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,floatTargets?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,floatTargets?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return{texture:t,framebuffer:fb,width:w,height:h}}
  const freeTarget=t=>{gl.deleteTexture(t.texture);gl.deleteFramebuffer(t.framebuffer)};
  function syncTargets(){const w=canvas.width,h=canvas.height,key=w+'x'+h;if(st.targets&&st.targets.key===key)return;
    if(st.targets){freeTarget(st.targets.scene);st.targets.levels.forEach(l=>{freeTarget(l.a);freeTarget(l.b)})}
    const levels=[];let lw=w,lh=h;for(let i=0;i<BLOOM_LEVELS;i++){lw=Math.max(1,Math.round(lw/2));lh=Math.max(1,Math.round(lh/2));levels.push({a:makeTarget(lw,lh),b:makeTarget(lw,lh)})}
    st.targets={key,scene:makeTarget(w,h),levels}}
  function draw(p,target,w,h){gl.bindFramebuffer(gl.FRAMEBUFFER,target?target.framebuffer:null);gl.viewport(0,0,w,h);gl.useProgram(p.program);gl.drawArrays(gl.TRIANGLES,0,3)}
  function bind(unit,t){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t)}

  function render(){
    const {scene,down,shrink,blur,up,composite}=programs;syncTargets();const T=st.targets,w=canvas.width,h=canvas.height,s=S;
    gl.disable(gl.BLEND);gl.bindVertexArray(vao);
    const reach=12*s.depth,u=scene.uniforms;gl.useProgram(scene.program);
    gl.uniform2f(u.uRes,w,h);gl.uniform2f(u.uLook,st.look.x,st.look.y);gl.uniform1f(u.uFocal,.9);gl.uniform1f(u.uTravel,st.travel);
    gl.uniform1f(u.uSpin,st.spin*s.turn);gl.uniform1f(u.uTwist,s.twist*2.6*s.turn);gl.uniform1f(u.uLines,s.lines);gl.uniform1f(u.uLayers,s.layers);
    gl.uniform1f(u.uWidth,.0075*s.thickness);gl.uniform1f(u.uWarp,s.warp*.4);gl.uniform1f(u.uWave,st.wave);gl.uniform1f(u.uReach,reach);
    gl.uniform1f(u.uBlur,s.blur*(s.lightMode?.3:1));gl.uniform1f(u.uSpread,s.colorSpread);gl.uniform1f(u.uHue,st.hue);gl.uniform1f(u.uStreaks,s.streaks);
    gl.uniform1f(u.uStreakPhase,st.streak);gl.uniform1f(u.uSeed,0);gl.uniform3fv(u.uColors,colorData);gl.uniform1f(u.uColorCount,colorCount);
    pulseData.fill(0);st.pulses.forEach((p,i)=>{const age=st.clock-p.start,life=1-age/PULSE_SECONDS;pulseData[i*4]=Math.log(reach)-age*1.9;pulseData[i*4+1]=6*life*life;pulseData[i*4+3]=1});
    gl.uniform4fv(u.uPulses,pulseData);
    const lens=st.cursor.glow*Math.min(.3,.12*s.mouseStrength),lift=st.cursor.glow*s.mouseStrength*(.25+.45*st.cursor.energy);
    gl.uniform4f(u.uCursor,st.cursor.x,st.cursor.y,lift,lens);gl.uniform2f(u.uDrag,st.drag.x,st.drag.y);
    const ramp=clamp(st.intro/INTRO_SECONDS,0,1),eased=1-Math.pow(1-ramp,3),done=ramp>=1;
    gl.uniform1f(u.uIntro,done?-20:Math.log(reach)+.4-eased*(Math.log(reach)+1.6));gl.uniform1f(u.uIntroHead,done?0:1-eased);
    draw(scene,T.scene,w,h);
    const exposure=2.6*s.brightness;let src=T.scene;
    T.levels.forEach((L,i)=>{const pass=i===0?down:shrink;gl.useProgram(pass.program);bind(0,src.texture);gl.uniform1i(pass.uniforms.uSource,0);
      gl.uniform2f(pass.uniforms.uTexel,1/src.width,1/src.height);if(i===0)gl.uniform1f(pass.uniforms.uExposure,exposure);draw(pass,L.a,L.a.width,L.a.height);
      gl.useProgram(blur.program);gl.uniform1i(blur.uniforms.uSource,0);gl.uniform2f(blur.uniforms.uSize,L.a.width,L.a.height);
      bind(0,L.a.texture);gl.uniform2f(blur.uniforms.uStep,1/L.a.width,0);draw(blur,L.b,L.a.width,L.a.height);
      bind(0,L.b.texture);gl.uniform2f(blur.uniforms.uStep,0,1/L.a.height);draw(blur,L.a,L.a.width,L.a.height);src=L.a});
    for(let i=T.levels.length-2;i>=0;i--){const L=T.levels[i];gl.useProgram(up.program);bind(0,T.levels[i+1].a.texture);bind(1,L.a.texture);
      gl.uniform1i(up.uniforms.uSource,0);gl.uniform1i(up.uniforms.uBase,1);gl.uniform2f(up.uniforms.uSize,L.b.width,L.b.height);draw(up,L.b,L.b.width,L.b.height);
      const sw=L.a;L.a=L.b;L.b=sw}
    const cu=composite.uniforms;gl.useProgram(composite.program);bind(0,T.scene.texture);bind(1,T.levels[0].a.texture);
    gl.uniform1i(cu.uScene,0);gl.uniform1i(cu.uBloom,1);gl.uniform2f(cu.uRes,w,h);gl.uniform1f(cu.uExposure,exposure);
    gl.uniform1f(cu.uGlow,s.glow*(s.lightMode?.06:.6));gl.uniform1f(cu.uGrain,s.grain);gl.uniform1f(cu.uFade,s.fade);gl.uniform1f(cu.uFrame,st.frame%977);
    gl.uniform1f(cu.uLightMode,s.lightMode?1:0);gl.uniform1f(cu.uOpacity,s.opacity);draw(composite,null,w,h);gl.bindVertexArray(null)
  }

  /* phones draw at a lower resolution: the lines are soft anyway, and it keeps the battery calm */
  function resize(){const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);
    const base=phone?.7:Math.min(devicePixelRatio||1,1.5),longest=Math.max(w,h)*base,ratio=longest>MAX_RENDER_DIM_OYKA?base*MAX_RENDER_DIM_OYKA/longest:base;
    const pw=Math.max(1,Math.round(w*ratio)),ph=Math.max(1,Math.round(h*ratio));
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}st.width=w;st.height=h;render()}

  let raf=0,last=0,lastDraw=0,lost=false,shown=false;
  const MIN_GAP=phone?1000/30-2:0; /* phones: 30 frames a second is plenty for a background */
  /* on every screen; only a file open in the reader (it covers the whole page) stops the drawing to save battery */
  const home=()=>document.documentElement.classList.contains('dark')&&!document.querySelector('.vw'); /* dark theme only: the light theme keeps its plain paper background */
  function frame(now){raf=0;if(lost||document.hidden||!shown)return;
    if(MIN_GAP&&now-lastDraw<MIN_GAP){raf=requestAnimationFrame(frame);return}
    const dt=last?Math.min(.05,(now-last)/1000):0;last=now;lastDraw=now;
    const s=S,moving=!reduce.matches,{pointer,look,cursor,trail,drag}=st;
    if(moving){st.clock+=dt;st.frame++;st.intro+=dt;st.surge*=Math.exp(-dt/.5);
      const ramp=clamp(st.intro/INTRO_SECONDS,0,1),pace=s.speed*(.4+.6*ramp*ramp)*(1+st.surge*3);
      st.travel+=dt*pace*1.6;st.spin+=dt*s.spin*(1+st.surge*2);st.hue+=dt*s.colorSpeed*.1;st.wave+=dt*(.45+Math.abs(s.speed)*.2);st.streak+=dt*(.8+st.surge*2);
      st.pulses=st.pulses.filter(p=>st.clock-p.start<PULSE_SECONDS)}
    else if(st.intro<INTRO_SECONDS)st.intro=INTRO_SECONDS+2;
    const active=pointer.inside&&!reduce.matches,aspect=st.width/st.height,px=(pointer.x/st.width-.5)*aspect,py=.5-pointer.y/st.height;
    const drift=moving?.025:0,gx=Math.sin(st.clock*.21)*drift*aspect,gy=Math.sin(st.clock*.17+1.3)*drift,glowGoal=active?1:0;
    if(dt>0){look.vx+=(24*(gx-look.x)-9*look.vx)*dt;look.vy+=(24*(gy-look.y)-9*look.vy)*dt;look.x+=look.vx*dt;look.y+=look.vy*dt;
      if(active){const f=1-Math.exp(-dt/.06),sx=(px-cursor.x)*f,sy=(py-cursor.y)*f;cursor.x+=sx;cursor.y+=sy;
        const sp=Math.hypot(sx,sy)/dt;cursor.energy+=(Math.min(1,sp*.8)-cursor.energy)*(1-Math.exp(-dt/.25))}else cursor.energy*=Math.exp(-dt/.4);
      const lag=1-Math.exp(-dt/.22);trail.x+=(cursor.x-trail.x)*lag;trail.y+=(cursor.y-trail.y)*lag;
      const limit=.032*Math.min(s.mouseStrength,2)*cursor.glow,pX=(cursor.x-trail.x)*.7,pY=(cursor.y-trail.y)*.7,pull=Math.hypot(pX,pY),sc=pull>limit?limit/pull:1;
      drag.x=pX*sc;drag.y=pY*sc;cursor.glow+=(glowGoal-cursor.glow)*(1-Math.exp(-dt/.3))}
    render();
    const settling=Math.hypot(look.vx,look.vy)>.0005||Math.hypot(gx-look.x,gy-look.y)>.0005||Math.hypot(cursor.x-trail.x,cursor.y-trail.y)>.0005||cursor.energy>.002||Math.abs(glowGoal-cursor.glow)>.002;
    if(moving||settling)raf=requestAnimationFrame(frame);else last=0}
  const wake=()=>{if(!raf&&shown&&!lost&&!document.hidden)raf=requestAnimationFrame(frame)};

  function sync(){const on=home();if(on===shown)return;shown=on;box.classList.toggle('on',on);
    if(on){last=0;resize();wake()}else{cancelAnimationFrame(raf);raf=0}}

  const locate=e=>({x:e.clientX,y:e.clientY,inside:e.clientX>=0&&e.clientY>=0&&e.clientX<=innerWidth&&e.clientY<=innerHeight});
  addEventListener('pointermove',e=>{const p=locate(e),P=st.pointer;
    if(p.inside&&!P.placed){st.cursor.x=(p.x/Math.max(st.width,1)-.5)*(st.width/Math.max(st.height,1));st.cursor.y=.5-p.y/Math.max(st.height,1);
      if(st.cursor.glow<.05){st.trail.x=st.cursor.x;st.trail.y=st.cursor.y}}
    P.x=p.x;P.y=p.y;P.inside=p.inside;P.placed=p.inside;wake()},{passive:true});
  /* a tap on an empty spot sends a pulse down the spiral; taps on buttons and links stay plain */
  addEventListener('pointerdown',e=>{if(!shown||e.button!==0||reduce.matches)return;
    if(e.target instanceof Element&&e.target.closest('a,button,input,textarea,select,label,[role="button"],.bnav,.nm-back,.vw,.strip,.cover'))return;
    st.surge=Math.min(1.5,st.surge+1);st.pulses.push({start:st.clock});while(st.pulses.length>MAX_PULSES)st.pulses.shift();wake()});
  addEventListener('pointerup',e=>{if(e.pointerType!=='mouse'){st.pointer.inside=false;st.pointer.placed=false;wake()}},{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{st.pointer.inside=false;st.pointer.placed=false;wake()});
  document.addEventListener('visibilitychange',()=>{last=0;wake()});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;cancelAnimationFrame(raf);raf=0;box.remove();document.documentElement.classList.remove('lsp-on')});
  let rt=0;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(shown)resize()},120)});
  new MutationObserver(()=>{theme();sync();if(shown){if(!raf)render();wake()}}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  new MutationObserver(sync).observe(document.body,{childList:true});
  reduce.addEventListener&&reduce.addEventListener('change',()=>{last=0;if(shown){render();wake()}});
  sync();
  window.oykaSpiral={pulse(){if(!shown||reduce.matches)return;st.surge=Math.min(1.5,st.surge+1);st.pulses.push({start:st.clock});wake()}};
}
if(document.getElementById('home'))start();else document.addEventListener('oyka:built',()=>setTimeout(start,0),{once:true});
})();
