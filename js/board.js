'use strict';
// The fingerboard: drawing, the live marker, and playing it with a finger.

// ---------- fingerboard ----------
let G={};
function drawBoard(){
  const el=$('fb'),w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
  const os=S.ex==='strings',small=h<480,fr=frame(frameP).filter(n=>n.f),a=Math.min(...fr.map(n=>n.semi)),z=Math.max(...fr.map(n=>n.semi));
  let lo=0,hi=S.ex==='shift'?14.6:frameP<4?12.6:frameP<6?14.6:18.4;
  if(small&&!os){hi=z+1.7;if(a>3.6)lo=a-1.8} // short screens: zoom to the hand
  const nut=small?50:62,f=s=>1-2**(-s/12),y=s=>s<=0?nut-26:nut+(f(s)-f(lo))/(f(hi)-f(lo))*(h-nut),vis=s=>s<=0||(s>lo+.3&&s<=hi-.3);
  const cx=w/2,tw=Math.min(w*(w<240?.8:.62),190),bw=Math.min(w*(w<240?.94:.84),250),wd=yy=>tw+(bw-tw)*(yy-nut)/(h-nut);
  const x=(s,yy)=>cx+(s-1.5)/3*wd(yy)*.76,ed=(yy,k)=>cx+k*wd(yy)/2,gap=(tw*.76)/3,rad=q=>C(Math.min((y(q+1)-y(q))*.47,gap*.46),7,17),or=Math.min(gap*.48,17);
  G={y,x,rad,vis,nut,or};
  const P=(...a)=>a.map(v=>typeof v==='number'?v.toFixed(1):v).join(' '),jy=Math.max(y(8.84),lo>8.84?-80:0);
  let o=`<defs><linearGradient id="wd" x1="0" x2="1"><stop stop-color="#d9782f"/><stop offset=".5" stop-color="#c25d1f"/><stop offset="1" stop-color="#8f3c14"/></linearGradient><linearGradient id="eb" x1="0" x2="1"><stop stop-color="#3b2b2b"/><stop offset=".25" stop-color="#231819"/><stop offset="1" stop-color="#140d0e"/></linearGradient></defs>`;
  if(jy<h-20){const b=(k,i)=>`M${P(cx+k*tw*.5,jy+i)}C${P(cx+k*w*.42,jy-4+i,cx+k*(w*.62-i),jy+70,cx+k*(w*.64-i),h+60)}`;
    o+=`<path d="M${P(cx-tw*.5,jy)}C${P(cx-w*.42,jy-4,cx-w*.62,jy+70,cx-w*.64,h+60)}H${P(cx+w*.64)}C${P(cx+w*.62,jy+70,cx+w*.42,jy-4,cx+tw*.5,jy)}Z" fill="url(#wd)"/><path d="${b(-1,9)}${b(1,9)}" fill="none" stroke="#3b1206" stroke-width="2"/>`}
  if(!lo)o+=`<path d="M${P(cx-tw*.33,0)}H${P(cx+tw*.33)}L${P(cx+tw*.5,nut)}H${P(cx-tw*.5)}Z" fill="url(#wd)"/><path d="M${P(cx-tw*.2,0)}H${P(cx+tw*.2)}L${P(cx+tw*.32,nut-10)}H${P(cx-tw*.32)}Z" fill="#5c230c"/>`;
  const y0=lo?0:nut;
  o+=`<path d="M${P(ed(y0,-1),y0)}H${P(ed(y0,1))}L${P(ed(h,1),h)}H${P(ed(h,-1))}Z" fill="url(#eb)"/>`+(lo?'':`<rect x="${P(ed(nut,-1)-1)}" y="${nut-7}" width="${P(tw+2)}" height="8" rx="2" fill="#f3e3cf"/>`);
  const y1=y(a)-rad(a)-7,y2=y(z)+rad(z)+7;
  if(!os)o+=`<path d="M${P(ed(y1,-1),y1)}H${P(ed(y1,1))}L${P(ed(y2,1),y2)}H${P(ed(y2,-1))}Z" fill="#7d1d41" opacity=".55"/>`;
  for(let s=0;s<4;s++){const on=os&&s===sess.s;
    o+=(lo?'':`<line x1="${P(cx+(s-1.5)*tw*.13)}" y1="0" x2="${P(x(s,nut))}" y2="${nut-6}" stroke="#e9dcd4" stroke-width="${2.6-s*.5}"/>`)+`<line x1="${P(x(s,lo?0:nut))}" y1="${lo?0:nut-6}" x2="${P(x(s,h))}" y2="${h}" stroke="${on?'#8df2b8':'#e9dcd4'}" stroke-width="${3-s*.6+(on?3:0)}"/>`}
  for(let s=0;s<4;s++){
    for(let st=1;st<16&&!os;st++){const n=mk(s,st,0,0);if(!vis(n.semi))continue;const k=fr.find(v=>v.s===s&&v.semi===n.semi),Y=y(n.semi),X=x(s,Y),r=rad(n.semi),ton=n.d%7===keyOf(K()).t;
      if(!k){o+=`<circle cx="${P(X)}" cy="${P(Y)}" r="4" fill="#c98f9b" opacity=".75"/>`;continue}
      const tx=String(S.dots==='f'?k.f:nm(n.d));
      o+=`<circle cx="${P(X)}" cy="${P(Y)}" r="${P(r)}" fill="${ton?'#e2aab2':'#4d0d25'}" stroke="#e2aab2" stroke-width="1.5"/><text x="${P(X)}" y="${P(Y)}" dy=".35em" text-anchor="middle" font-size="${P(S.dots==='f'?Math.min(16,r*1.25):Math.min(13,r*(tx.length>3?.8:.95)))}" font-weight="700" fill="${ton?'#3a071a':'#ffeee8'}">${tx}</text>`}
    const X=x(s,nut);o+=`<circle cx="${P(X)}" cy="${nut-26}" r="${P(or)}" fill="#3a071a" stroke="#ffeee8" stroke-width="1.5"/><text x="${P(X)}" y="${nut-26}" dy=".35em" text-anchor="middle" font-size="${P(S.names==='sol'?Math.min(13,or*.85):Math.min(15,or))}" font-weight="700" fill="#ffeee8">${nm(OPEN[s],0)}</text>`}
  if(w>240&&!os)o+=`<text x="${P(ed(y1,1)+8)}" y="${P(y1+16)}" font-size="15" font-weight="700" fill="#ffeee8">${ord(frameP)}</text>`;
  o+=`<g id="ghost"></g><circle id="tg" fill="#fff" stroke="#fff" stroke-width="3"/><text id="tt" text-anchor="middle" dy=".35em" font-weight="700" fill="#3a071a"></text><circle id="lv" fill-opacity=".35" stroke-width="4"/>`;
  el.innerHTML=o;el.setAttribute('viewBox',`0 0 ${w} ${h}`);drawTarget();drawLive();
}
const hide=(e,v)=>e&&(e.style.display=v?'none':'');
function drawTarget(){
  const t=target(),c=$('tg'),x=$('tt');if(!c)return;const no=!t||!(S.show||pb.on);
  hide(c,no);hide(x,no);if(no)return;
  const Y=G.y(t.semi),X=G.x(t.s,Math.max(Y,G.nut)),r=t.semi?Math.min(G.rad(t.semi)+2,18):G.or;
  c.setAttribute('cx',X);c.setAttribute('cy',Y);c.setAttribute('r',r);
  x.setAttribute('x',X);x.setAttribute('y',Y);const fn=S.dots==='f'&&t.f,s=String(fn?t.f:hush()&&t.f&&!pb.on?'?':nm(t.d,t.a));x.textContent=s;x.setAttribute('font-size',fn?16:s.length>2?r*.85:14);
}
// where on the instrument is this pitch? keep to the hand frame when possible
function locate(m,t){
  const r=Math.round(m),c=[];for(let s=0;s<4;s++){const q=r-OM[s];if(q>=0&&q<=19)c.push({s,q})}
  if(!c.length)return null;
  if(S.open)c.sort((a,b)=>(b.q===0)-(a.q===0));
  const fr=frame(frameP),mid=frameP===1?3.5:fr.reduce((a,n)=>a+n.semi,0)/fr.length;
  const hit=t&&c.find(k=>k.s===t.s&&Math.abs(m-t.m)<2.5)||c.find(k=>fr.some(n=>n.s===k.s&&n.semi===k.q&&(S.open||n.f||k.s===0)))||[...c].sort((a,b)=>Math.abs(a.q-mid)-Math.abs(b.q-mid))[0];
  return{hit,others:c.filter(k=>k!==hit),n:fr.find(n=>n.s===hit.s&&n.semi===hit.q)};
}
const COL={ok:'#8df2b8',flat:'#8fd0ff',sharp:'#ffb48a',wrong:'#ffeee8'};
let ghostK='';
function drawLive(){
  const e=$('lv'),g=$('ghost');if(!e)return;const l=live&&locate(live.m,target());
  if(!l){hide(e,1);g.innerHTML='';ghostK='';return}
  const c=live.m-Math.round(live.m),q=Math.max(0,l.hit.q+(l.hit.q?c:0)),col=COL[live.s];
  hide(e,!G.vis(l.hit.q));const Y=G.y(q);e.setAttribute('cx',G.x(l.hit.s,Math.max(Y,G.nut)));e.setAttribute('cy',Y);e.setAttribute('r',(q?G.rad(q):G.or)+5);e.setAttribute('stroke',col);e.setAttribute('fill',col);
  const k=Math.round(live.m)+live.s;if(k===ghostK&&g.childNodes.length)return;ghostK=k;
  g.innerHTML=l.others.filter(o=>G.vis(o.q)).map(o=>{const Y=G.y(o.q);return`<circle cx="${G.x(o.s,Math.max(Y,G.nut))}" cy="${Y}" r="${(o.q?G.rad(o.q):G.or)+2}" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="3 4"/>`}).join('');
}
// press and slide on the fingerboard to play it
let held=null;
const pick=e=>{const b=$('fb').getBoundingClientRect(),px=e.clientX-b.left,py=e.clientY-b.top;let best=null,bd=40;
  for(let s=0;s<4;s++)for(let st=0;st<16;st++){const n=st?mk(s,st,0,0):{s,semi:0,m:OM[s]};if(!G.vis(n.semi)||(st&&n.semi<=0))continue;const Y=G.y(n.semi),d=Math.hypot(px-G.x(s,Math.max(Y,G.nut)),py-Y);if(d<bd){bd=d;best=n}}return best};
const sayTap=n=>{const l=spell(n.m);tipLock=performance.now()+1800;$('tip').textContent=F(`You tapped ${nm(l.d,l.a)} on the ${strName(n.s)}.`,`${nm(l.d,l.a)}, ${strName(n.s)}.`)};
$('fb').addEventListener('pointerdown',e=>{const n=pick(e);if(!n)return;e.preventDefault();stopPlay();try{$('fb').setPointerCapture(e.pointerId)}catch(_){}held?.v.stop();held={v:voice(n.m),m:n.m};mute=Infinity;sayTap(n)});
$('fb').addEventListener('pointermove',e=>{if(!held)return;const n=pick(e);if(n&&n.m!==held.m){held.v.stop(.05);held={v:voice(n.m),m:n.m};sayTap(n)}});
for(const t of['pointerup','pointercancel','lostpointercapture'])$('fb').addEventListener(t,()=>{if(!held)return;held.v.stop();held=null;mute=performance.now()+400});
$('fb').addEventListener('touchstart',e=>e.preventDefault(),{passive:false}); // iPhone: no magnifying glass on a long press
// A long press must not open the browser's menu. Right click with a mouse still works, and so does pasting in a text field.
let byTouch=false;addEventListener('pointerdown',e=>byTouch=e.pointerType!=='mouse',true);
addEventListener('contextmenu',e=>{if(byTouch&&!e.target.closest('input'))e.preventDefault()});
