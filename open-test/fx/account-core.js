/* oyka account, the merge: how progress on this device and progress in the student's account become one.
 * b = the copy both sides agreed on last time, l = this device, r = the account. Comparing with b is what tells «removed here»
 * from «not here yet», so nothing added on either side is lost and a mark taken off stays off. No page, no network: tests run it alone. */
(function(){'use strict';
const KEY=/^oyka_(?:(?:done|streak|wrong|saved|fav|last|name)$|(?:mcq|mcqb|mcqt|pg)_)/;
const pj=(v,ok)=>{try{const x=JSON.parse(v);return ok(x)?x:undefined}catch(e){return undefined}};
const isA=Array.isArray,isO=x=>!!x&&typeof x==='object'&&!isA(x);
const arr=v=>pj(v,isA),obj=v=>pj(v,isO);
const frac=v=>{const m=/^(\d+)\/(\d+)$/.exec(v||'');return m&&+m[2]?[+m[1],+m[2]]:null};
/* the account's list as it stands, less what was taken off here, plus what is new here; own = additions of this device, first or last */
function sets(b,l,r,id,front){
  if(!l)return r||[];if(!r)return l;const B=new Set((b||[]).map(id)),L=new Set(l.map(id)),R=new Set(r.map(id));
  const kept=r.filter(x=>L.has(id(x))||!B.has(id(x))),own=l.filter(x=>!R.has(id(x))&&!B.has(id(x)));return front?[...own,...kept]:[...kept,...own]}
const same=x=>x,num=(x,y)=>x-y;
const out=(v,r)=>{const s=JSON.stringify(v);return s};
const newest=v=>Math.max(0,...(arr(v)||[]).map(x=>+(x&&x.d)||0));
const JOIN={
  oyka_done:(b,l,r)=>out(sets(arr(b),arr(l),arr(r),same)),
  oyka_fav:(b,l,r)=>out(sets(arr(b),arr(l),arr(r),same,true).slice(0,300)),
  oyka_saved:(b,l,r)=>{const f=v=>{const a=arr(v);return a&&a.filter(x=>x&&x.k)};return out(sets(f(b),f(l),f(r),x=>x.k,true).sort((x,y)=>(+y.d||0)-(+x.d||0)).slice(0,600))},
  oyka_wrong:(b,l,r)=>{const B=obj(b)||{},L=obj(l),R=obj(r);if(!L)return R?r:out({});if(!R)return l;const o={},a=v=>isA(v)?v:[];
    for(const f of new Set([...Object.keys(R),...Object.keys(L)])){const s=sets(a(B[f]),a(L[f]),a(R[f]),same).slice().sort(num);if(s.length)o[f]=s}return out(o)},
  oyka_streak:(b,l,r)=>{const L=obj(l),R=obj(r);if(!L)return R?r:undefined;if(!R)return l;const a=v=>isA(v.d)?v.d:[];return out({d:[...new Set([...a(R),...a(L)])].sort().slice(-400),b:Math.max(+L.b||0,+R.b||0)})},
  oyka_last:(b,l,r)=>{const L=obj(l),R=obj(r);return !L?(R?r:undefined):!R?l:(+L.d||0)>(+R.d||0)?l:r},
  /* a name taken off the device («مش أنا؟») is not a new name for the account */
  oyka_name:(b,l,r)=>!l?r:!r?l:b&&l!==b?l:r};
const best=(b,l,r)=>{const L=frac(l),R=frac(r);return !L?r:!R?l:L[0]/L[1]>R[0]/R[1]?l:r};
const tries=(b,l,r)=>{const L=arr(l),R=arr(r);if(!L)return R?r:undefined;if(!R)return l;const s=new Set(R.map(x=>x&&x.d));return out([...R,...L.filter(x=>x&&!s.has(x.d))].sort((x,y)=>x.d-y.d).slice(-12))};
const page=(b,l,r)=>l===r?r:l===b?r:r===b?l:!l?r:!r?l:+l>+r?l:r;

const pick=o=>{const x={};for(const k in o)if(KEY.test(k)&&typeof o[k]==='string')x[k]=o[k];return x};
const has=o=>Object.keys(pick(o)).some(k=>k!=='oyka_name'&&k!=='oyka_last'&&!['[]','{}','null',''].includes(o[k]));
function merge(b,l,r){b=pick(b||{});l=pick(l||{});r=pick(r||{});
  /* a device with no progress at all where there was some: its storage was emptied, nobody un-marked everything */
  if(has(b)&&!has(l))b={};
  const o={};for(const k of [...Object.keys(r),...Object.keys(l).filter(k=>!(k in r))]){let v;
    if(JOIN[k])v=JOIN[k](b[k],l[k],r[k]);
    else if(k.startsWith('oyka_mcqb_'))v=best(b[k],l[k],r[k]);
    else if(k.startsWith('oyka_mcqt_'))v=tries(b[k],l[k],r[k]);
    else if(k.startsWith('oyka_mcq_')){const t='oyka_mcqt_'+k.slice(9);v=!l[k]?r[k]:!r[k]?l[k]:l[k]===r[k]||l[k]===b[k]?r[k]:r[k]===b[k]?l[k]:newest(l[t])>newest(r[t])?l[k]:r[k]}
    else v=page(b[k],l[k],r[k]);
    if(v!=null)o[k]=v}
  /* same content in another order or spelling is not a change: keep the account's own text so nothing is sent for it */
  for(const k in o)if(r[k]&&o[k]!==r[k]&&k==='oyka_done'){const x=arr(o[k]),y=arr(r[k]);if(y&&x.length===y.length&&x.every(z=>y.includes(z)))o[k]=r[k]}
  return o}
window.oykaCore={merge,pick,has,KEY};
})();
