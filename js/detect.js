'use strict';
// Finds the pitch in a short slice of sound (normalised autocorrelation).

// ---------- pitch detection (normalised autocorrelation over the last 32 ms) ----------
// want: frequency of the expected note. Ringing strings can make the period look 2 or 3 times too long; the expected note settles it.
function detect(x,sr,gate,want){
  const maxT=Math.ceil(sr/165),minT=Math.floor(sr/3900),W=Math.min(x.length-maxT-1,Math.round(sr*.032)),o=x.length-W-maxT-1;
  let e=0;for(let i=0;i<W;i++)e+=x[o+i]**2;
  if(Math.sqrt(e/W)<gate)return null;
  const N=new Float32Array(maxT+1);let et=e;
  for(let t=0;t<=maxT;t++){let c=0;for(let i=0;i<W;i++)c+=x[o+i]*x[o+i+t];N[t]=2*c/(e+et+1e-12);et+=x[o+W+t]**2-x[o+t]**2}
  let t=1;while(t<maxT&&N[t]>0)t++;
  const pk=[];
  while(t<maxT){while(t<maxT&&N[t]<=0)t++;let b=-1;while(t<maxT&&N[t]>0){if(N[t]>=N[t-1]&&N[t]>=N[t+1]&&(b<0||N[t]>N[b]))b=t;t++}if(b>=minT)pk.push(b)}
  if(!pk.length)return null;
  const q=i=>N[i-1]-2*N[i]+N[i+1],par=i=>q(i)?i+.5*(N[i-1]-N[i+1])/q(i):i,ht=i=>q(i)<0?N[i]-(N[i-1]-N[i+1])**2/(8*q(i)):N[i];
  const top=Math.max(...pk.map(ht));if(top<.78)return null;
  let i0=pk.find(i=>ht(i)>=.92*top);
  if(want){const Tw=sr/want,k=Math.round(i0/Tw);if(k>1&&k<5&&Math.abs(i0/Tw/k-1)<.035){let g=Math.round(Tw);for(let n=0;n<4;n++){if(N[g+1]>N[g])g++;else if(N[g-1]>N[g])g--}if(g>=minT&&Math.abs(g/Tw-1)<.05&&ht(g)>=.84*top)i0=g}}
  let T=par(i0);
  for(let k=2;T*k<maxT-2;k++){let g=Math.round(T*k);if(N[g+1]>N[g])g++;else if(N[g-1]>N[g])g--;if(N[g]<.75||N[g]<N[g-1]||N[g]<N[g+1])break;T=par(g)/k}
  return{f:sr/T,q:top};
}
