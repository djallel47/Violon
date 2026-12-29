'use strict';
// Music notation: the strip under the fingerboard and the full sheet.

let SP=9,DX=46,freeD=null,NX=[]; // SP: space between staff lines. DX: width of a quarter note. NX: [printed note, x] on the strip
const INK='#2a0c17',gl=(n,x,y,c=INK)=>`<path d="${GL[n]}" transform="translate(${x} ${y}) scale(${SP})" fill="${c}"/>`;
const sigs=()=>{const n=keyOf(K()).n;return(n<0?[34,37,33,36,32,35,31]:[38,35,39,36,33,37,34]).slice(0,Math.abs(n)).map(d=>[n<0?'flat':'sharp',d])};
const hush=()=>S.nn==='none'&&S.ex!=='strings'&&S.ex!=='free'; // names stay secret until the note is played

// Draws one row of music. q: head (clef and key inside), time (show the time signature), fit (width to stretch to), min, pad, cur/col (is this note current, its colour)
function engrave(items,q){
  const pc=piece(),sig=sigs(),kw=SP*1.15,ry=d=>(38-d)*SP/2,barW={1:14,2:20,3:20,4:24,5:30};
  const wide=t=>{if(t.bar)return barW[t.bar];const d=pc?(t.n||t).dur:1;return DX*(d>=1?1+(d-1)*.42:.5+.64*d)+(t.n?.sg?11:0)};
  const digits=pc&&/\d/.test(pc.time)?pc.time.split('/'):null;
  let x0=q.head?SP*4.4+sig.length*kw+8:14;const T0=q.time?x0:null;if(q.time)x0+=SP*(digits&&Math.max(...digits.map(v=>v.length))>1?5.6:3.9);
  const last=items.at(-1),sum=items.reduce((a,t)=>a+wide(t),0),natural=x0+sum,end=last?.bar?20:0,k=q.fit>natural?(q.fit-x0-end)/(sum-end):1;
  if(q.measure)return natural;
  let X=x0;const xs=[];for(const t of items){t.x=X+(t.n?.sg?11:0);if(t.n)xs.push([t.u,t.x]);X+=wide(t)*(t===last&&t.bar?1:k)}

  // stems and beams, measured from the top line of the staff
  const groups=new Map();items.forEach((t,j)=>{const g=t.n?.bg;if(g!=null)(groups.get(g)||groups.set(g,[]).get(g)).push(j)});
  const st=items.map(t=>{if(!t.n)return null;const n=t.n,v=n.v||4,up=n.d<34,y=ry(n.d);return{v,up,y,ye:v===1?y:y+(up?-1:1)*(v>=8?3.6:3.3)*SP}});
  for(const js of groups.values()){const ds=js.map(j=>items[j].n.d),a=Math.min(...ds),z=Math.max(...ds),up=34-a>z-34,len=(js.some(j=>st[j].v>8)?3.5:3)*SP,ye=up?ry(z)-len:ry(a)+len;js.forEach(j=>Object.assign(st[j],{up,ye}))}
  let hiY=-1.5*SP,loY=ry(pc?32:28);
  st.forEach((e,j)=>{if(!e)return;hiY=Math.min(hiY,e.y-SP*.5,e.ye);loY=Math.max(loY,e.y+SP*.5,e.ye+(e.up?0:3+(items[j].n.trip?12:0)))});
  // slurs and ties
  const hw=1.18*SP,mid=hw/2,arcs=[],arc=(a,b,x1,x2)=>{const es=st.slice(a,b+1).filter(Boolean),below=es.every(e=>e.up),y=below?Math.max(...es.map(e=>e.y))+SP*.9:Math.min(...es.map(e=>Math.min(e.y-SP*.5,e.ye)))-SP*.4,h=SP*(x2-x1>90?1.5:1.1)*(below?1:-1);arcs.push([x1,x2,y,h]);if(below)loY=Math.max(loY,y+h);else hiY=Math.min(hiY,y+h)};
  let from=-1;const notes=items.map((t,j)=>t.n?j:-1).filter(j=>j>=0),lastN=notes.at(-1);
  if(notes.length&&!items[notes[0]].n.ss){const i=notes.find(j=>items[j].n.ss||items[j].n.se);if(i!=null&&items[i].n.se)arc(notes[0],i,items[notes[0]].x-8,items[i].x+mid)}
  for(const j of notes){const n=items[j].n;if(n.ss)from=j;if(n.se&&from>=0){arc(from,j,items[from].x+mid,items[j].x+mid);from=-1}
    if(n.tied){const p=notes[notes.indexOf(j)-1];if(p!=null)arc(p,p,items[p].x+hw,items[j].x)}}
  if(from>=0)arc(from,lastN,items[from].x+mid,X-6);

  const holds=items.some(t=>t.n?.hold),bows=items.some(t=>t.n?.bow),names=S.nn==='all'||S.ex==='free';
  const fy=bows?34:18,top=fy+8-hiY,yy=d=>top+ry(d),base=top+loY+(holds?18:0),H=base+(names?(q.pad??32):10),W=Math.max(X,q.min||0,q.fit||0);
  const lineEnd=pc||q.head?(last?.bar?last.x+({1:-3,2:7,3:7}[last.bar]??16):X):W;
  let o=[0,1,2,3,4].map(i=>`<path d="M0 ${top+i*SP}H${lineEnd}" stroke="#8d6b73"/>`).join('');
  if(q.head)o+=gl('clef',4,yy(32))+sig.map(([g,d],i)=>gl(g,SP*3.7+i*kw,yy(d))).join('');
  if(T0!==null)o+=digits?digits.map((t,r)=>[...t].map((c,i)=>gl('n'+c,T0-2+(i+(Math.max(...digits.map(v=>v.length))-t.length)/2)*SP*1.7,yy(r?32:36))).join('')).join(''):gl(pc.time==='C'?'common':'cut',T0-2,yy(34));
  o+=arcs.map(([a,b,y,h])=>`<path d="M${a} ${top+y}Q${(a+b)/2} ${top+y+h*1.6} ${b} ${top+y}Q${(a+b)/2} ${top+y+h*1.25} ${a} ${top+y}Z" fill="${INK}"/>`).join('');
  items.forEach((t,j)=>{
    const x=t.x;
    if(t.bar){const b=(dx,w)=>`<rect x="${x+dx-5}" y="${top}" width="${w}" height="${4*SP}" fill="${INK}"/>`,dots=dx=>[35,33].map(d=>`<circle cx="${x+dx}" cy="${yy(d)}" r="2"/>`).join('');
      o+={1:()=>b(0,1.4),2:()=>b(4,1.6)+b(8,4),3:()=>dots(-6)+b(4,1.6)+b(8,4),4:()=>b(0,4)+b(6.5,1.6)+dots(9),5:()=>dots(-6)+b(4,1.6)+b(8,4)+b(14.5,1.6)+dots(17)}[t.bar]();return}
    if(t.rest){o+=gl('rest'+t.rest,x,yy(t.rest===1?36:34))+(t.dot?`<circle cx="${x+hw+4}" cy="${yy(35)}" r="1.9"/>`:'');return}
    const n=t.n,e=st[j],y=yy(n.d),ye=top+e.ye,c=q.col(t),cur=q.cur(t),w=Math.min(wide(t),DX);
    if(cur)o+=`<rect x="${x+mid-w/2+1}" y="3" width="${w-2}" height="${H-6}" rx="7" fill="#f3b9c6" opacity=".6"/>`;
    for(let d=40;d<=n.d;d+=2)o+=`<path d="M${x-4} ${yy(d)}h${hw+8}" stroke="#5c3f47" stroke-width="1.2"/>`;
    for(let d=28;d>=n.d;d-=2)o+=`<path d="M${x-4} ${yy(d)}h${hw+8}" stroke="#5c3f47" stroke-width="1.2"/>`;
    const sg=n.sg||(!pc&&n.a!=null&&n.a!==acc(n.d)?(n.a>0?'sharp':n.a<0?'flat':'natural'):'');if(sg)o+=gl(sg,x-SP*1.25,y,c);
    o+=gl(e.v===1?'whole':e.v===2?'half':'head',x,y,c);
    if(n.dot)o+=`<circle cx="${x+hw+5}" cy="${n.d%2?y:y-SP/2}" r="1.9" fill="${c}"/>`;
    const sx=e.up?x+hw-.7:x+.7;
    if(e.v>1)o+=`<path d="M${sx} ${y+(e.up?-1:1)}V${ye}" stroke="${c}" stroke-width="1.3"/>`;
    if(e.v>=8){const js=groups.get(n.bg);
      if(!js)o+=gl((e.v===8?'f8':'f16')+(e.up?'u':'d'),sx-.6,ye,c);
      else{const i=js.indexOf(j),b=(x1,x2,yb)=>`<path d="M${x1-.6} ${yb}H${x2+.6}" stroke="${INK}" stroke-width="${SP*.5}"/>`,nx=js[i+1],xe=v=>items[v].x+(e.up?hw-.7:.7),y2=ye+(e.up?1:-1)*SP*.78;
        if(nx!=null)o+=b(sx,xe(nx),ye);
        if(e.v>8){if(nx!=null&&st[nx].v>8)o+=b(sx,xe(nx),y2);else if(!(i&&st[js[i-1]].v>8))o+=nx!=null?b(sx,sx+SP,y2):b(sx-SP,sx,y2)}
        if(n.trip&&i===(js.length>>1))o+=`<text x="${(xe(js[0])+xe(js.at(-1)))/2}" y="${e.up?ye-4:ye+13}" text-anchor="middle" font-size="13" font-style="italic" font-weight="700" fill="${INK}">3</text>`}}
    if(n.bow)o+=n.bow==='v'?`<path d="M${x+mid-4.5} 6L${x+mid} 18L${x+mid+4.5} 6" fill="none" stroke="${INK}" stroke-width="1.8"/>`:`<path d="M${x+mid-5} 18V7H${x+mid+5}V18" fill="none" stroke="${INK}" stroke-width="1.8"/><path d="M${x+mid-5.8} 8H${x+mid+5.8}" stroke="${INK}" stroke-width="4"/>`;
    if(n.tied)return;
    const prev=items.slice(0,j).findLast(v=>v.n)?.n;
    if(n.f!=null){const sh=S.ex==='shift'?prev?.p!==n.p:pc&&(prev?prev.p!==n.p:n.p>1);o+=`<text x="${x+mid}" y="${fy}" text-anchor="middle" font-size="14" font-weight="700" fill="${c}">${n.f}</text>`+(sh?`<text x="${x+12}" y="${fy}" font-size="13" fill="#7a5561">${ord(n.p)}</text>`:'')}
    if(n.hold&&!items[j-1]?.n?.hold){let v=j;while(items[v+1]?.n?.hold)v++;o+=`<text x="${x+mid}" y="${base-1}" text-anchor="middle" font-size="13" font-weight="700" fill="#7a5561">1</text><path d="M${x+mid+8} ${base-5.5}H${items[v].x+hw}" stroke="#7a5561" stroke-width="1.5"/>`}
    if(names){const nt=nm(n.d,n.a);o+=`<text x="${x+mid}" y="${H-8}" text-anchor="middle" font-size="${pc&&n.dur<1&&nt.length>3?12.5:14}" font-weight="600" fill="${c}">${nt}</text>`}});
  return{svg:o,W,H,xs,top};
}
const paint=()=>{const ix=now_(),cur=t=>S.ex!=='free'&&t.u!=null&&shown(t.u)===ix;
  return{cur,col:t=>{const i=t.u==null?null:shown(t.u);if(i===null||S.ex==='free')return INK;const c=i===ix,r=done[i];return c&&pb.on?'#a3114a':r?(r.skip?'#a98a91':r.ok?'#11804a':'#b9501d'):c?'#a3114a':INK}}};

function drawStaff(){
  if(S.ex==='strings')return;
  const ph=PH.matches,items=S.ex==='free'?(freeD?[{n:freeD}]:[]):printed;SP=ph?8:9;DX=ph?42:46;
  const e=engrave(items,{...paint(),time:!!piece()&&S.part<2,min:$('strip').clientWidth,pad:ph?22:26});
  NX=e.xs;const sig=sigs(),kw=ph?9:11,cw=42+sig.length*kw+4,yy=d=>e.top+(38-d)*SP/2;
  $('clef').setAttribute('width',cw);$('clef').setAttribute('height',e.H);$('clef').innerHTML=[0,1,2,3,4].map(i=>`<path d="M0 ${e.top+i*SP}H${cw}" stroke="#8d6b73"/>`).join('')+gl('clef',8,yy(32))+sig.map(([g,d],i)=>gl(g,38+i*kw,yy(d))).join('');
  $('notes').setAttribute('width',e.W);$('notes').setAttribute('height',e.H);$('notes').innerHTML=e.svg;
  const u=seq[Math.min(now_(),seq.length-1)]?.us[0],st=$('strip');st.scrollLeft=C((NX.find(v=>v[0]===u)?.[1]??0)-st.clientWidth*.42,0,e.W);
  if(!$('full').hidden)drawFull();
}

// ---------- full music sheet ----------
let rowNow=-1;
function drawFull(){
  const pc=piece(),box=$('paper').firstChild,cw=box.clientWidth;if(!cw||!seq.length)return;SP=9;DX=46;
  const rows=[];
  if(pc)for(let l=1;l<=pc.lines;l++){ // keep the printed lines; on narrow screens split each one evenly between bars
      const ln=pc.items.filter(t=>t.line===l),bars=[[]];
      for(const t of ln){if(t.bar===4&&bars.at(-1).length)bars.push([]);bars.at(-1).push(t);if(t.bar&&t.bar!==4)bars.push([])}
      if(!bars.at(-1).length)bars.pop();
      const parts=C(Math.ceil(engrave(ln,{head:1,measure:1})/(cw/.7)),1,bars.length),per=Math.ceil(bars.length/parts);
      for(let b=0;b<bars.length;b+=per)rows.push(bars.slice(b,b+per).flat())}
  else{const per=C(Math.floor((cw/.72-100)/DX),6,15);printed.forEach((t,i)=>{if(i%per===0)rows.push([]);rows.at(-1).push(t)})}
  const P=paint(),opt=i=>({...P,head:1,time:!!pc&&i===0,pad:24}),W=Math.max(...rows.map((r,i)=>engrave(r,{...opt(i),measure:1})));let now=0;
  const html=rows.map((r,i)=>{if(r.some(P.cur))now=i;const full=engrave(r,{...opt(i),measure:1})>W*.6||r.length>=rows[0].length*.8,e=engrave(r,{...opt(i),fit:full?W:0});return`<svg viewBox="0 0 ${W} ${e.H}" data-x="${e.xs.map(v=>v[0]+':'+v[1].toFixed(1)).join(' ')}">${e.svg}</svg>`}).join('');
  box.innerHTML=`<h2></h2><p></p>${html}`;box.children[0].textContent=pc?title():exLabel(S.ex)+', '+keyName();
  box.children[1].textContent=pc?[F(pc.by.en,pc.by.fr),pc.marking].filter(Boolean).join(', ')+(S.part?F(`. Practising line ${S.part}.`,`. Vous travaillez la ligne ${S.part}.`):''):(S.ex==='shift'?cap(strName(S.str)):cap(ord(S.pos))+' position');
  $('fpos').textContent=res&&!pb.on?`${done.filter(d=>d?.clean).length}/${seq.length}`+F(' in tune',' justes'):`${Math.min(now_()+1,seq.length)} / ${seq.length}`;$('fnames').setAttribute('aria-pressed',S.nn==='all');
  if(now!==rowNow){const first=rowNow<0;rowNow=now;const el=box.querySelectorAll('svg')[now],p=$('paper'),y=p.scrollTop+el.getBoundingClientRect().top-p.getBoundingClientRect().top-p.clientHeight*.22;if(p.scrollHeight>p.clientHeight)p.scrollTo({top:first&&now===0?0:y,behavior:first||calm.matches?'auto':'smooth'})}
}

// ---------- tap a note to hear it and carry on from there ----------
const jumpTo=i=>{if(i==null)return;if(pb.on){pbV.forEach(v=>v.kill());pbV=[];pb.i=i;pbNext=ctx().currentTime+.05;pbQ=[];pbPlan=i;return}
  at=i;done.length=Math.min(done.length,i);res=false;clearNear();sync();tone(seq[i].m)};
const nearest=(xs,px,bd)=>{let u=null;for(const[a,x]of xs){const d=Math.abs(x-px);if(d<bd){bd=d;u=a}}return u===null?null:shown(u)};
$('strip').addEventListener('click',e=>{if(S.ex==='free'||!seq.length)return;jumpTo(nearest(NX,e.clientX-$('notes').getBoundingClientRect().left-6,40))});
$('paper').addEventListener('click',e=>{const v=e.target.closest('svg');if(!v?.dataset.x)return;const b=v.getBoundingClientRect();jumpTo(nearest(v.dataset.x.split(' ').map(p=>p.split(':').map(Number)),(e.clientX-b.left)/b.width*v.viewBox.baseVal.width-5,30))});
const openFull=v=>{const f=$('full');f.hidden=!v;document.body.toggleAttribute('data-full',v);(v?$('barSlot'):$('play')).append($('bar'));rowNow=-1;if(v){drawFull();$('fclose').focus({preventScroll:true})}else{redraw();$('fullb').focus({preventScroll:true})}};
$('fullb').onclick=()=>openFull(true);$('fclose').onclick=()=>openFull(false);
$('fnames').onclick=()=>{S.nn=S.nn==='all'?'sheet':'all';$('nn').value=S.nn;save();drawStaff();ask();if(!live)idle()};
