'use strict';
// Scales, arpeggios and the other exercises. build() returns the list of notes to play.
// To add an exercise: add an <option> to #ex in index.html and return its notes here.

function build(){
  if(S.ex==='free'||S.ex==='strings')return[];
  if(S.ex==='shift'){const s=S.str,up=[[0,0,1],[1,1,1],[2,2,1],[3,1,3],[4,2,3],[5,1,5],[6,2,5],[7,3,5]].map(([st,f,p])=>mk(s,st,f,p)).filter(n=>n.f||!acc(OPEN[s]));return[...up,...up.slice(0,-1).reverse()]}
  let a=frame(S.pos).sort((x,y)=>x.m-y.m||x.f-y.f);
  a=a.filter(n=>{const twin=a.find(o=>o!==n&&o.m===n.m);return !twin||(S.open?n.f===0:n.f!==0)});
  const t=keyOf(S.key).t,ton=a.filter(n=>n.d%7===t),mid=a.slice(a.indexOf(ton[0]),a.indexOf(ton.at(-1))+1);
  const ud=x=>[...x,...x.slice(0,-1).reverse()];
  if(S.ex==='all')return ud(a);
  if(S.ex==='arp')return ud(mid.filter(n=>[0,2,4].includes((n.d-t)%7)));
  if(S.ex==='thirds'){const r=[];for(let i=0;i<mid.length-2;i++)r.push(mid[i],mid[i+2]);for(let i=mid.length-1;i>1;i--)r.push(mid[i],mid[i-2]);return r.filter((n,i)=>n!==r[i-1])}
  if(S.ex==='random'){const r=[];while(r.length<16){const n=a[Math.random()*a.length|0];if(n!==r.at(-1))r.push(n)}return r}
  return ud(mid);
}
