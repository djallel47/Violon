'use strict';
// The metronome and the timed open-string session.

// ---------- metronome ----------
let metT=0,nextB=0;
function click(){const a=ctx();if(nextB<a.currentTime-.3)nextB=a.currentTime+.02;while(nextB<a.currentTime+.12){const o=a.createOscillator(),g=a.createGain(),t=Math.max(nextB,a.currentTime);o.frequency.value=1400;g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.035);o.connect(g).connect(a.destination);o.start(t);o.stop(t+.04);
  setTimeout(()=>{$('beat').classList.add('on');setTimeout(()=>$('beat').classList.remove('on'),110)},(t-a.currentTime)*1000);nextB+=60/tempo()}}
const metL=()=>{$('met').textContent=metT?F('Stop','Arrêter'):F('Start','Lancer');$('met').setAttribute('aria-pressed',!!metT)};
$('met').onclick=()=>{if(metT){clearInterval(metT);metT=0}else{nextB=ctx().currentTime+.08;metT=setInterval(click,30)}metL()};

// ---------- open-string session ----------
const LEN=()=>S.mins*60, mmss=v=>{v=Math.max(0,Math.ceil(v-.001));return Math.floor(v/60)+':'+String(v%60).padStart(2,'0')};
let sT=0,sq=[],sNext=0,sPlan=null,sLast=0,sSec=-1,lock=null;
function blip(t,f,v,l=.045){if(!S.snd)return;const a=ctx(),o=a.createOscillator(),g=a.createGain();o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+l);o.connect(g).connect(a.destination);o.start(t);o.stop(t+l+.01)}
// sPlan is the next step to schedule: four count-in steps, then steps within alternating bows
const plan0=()=>({ci:4,step:0,up:false,first:true});
function sTick(){
  const c=ac.currentTime;
  if(sNext<c-.25)sNext=c+.03; // the tab was asleep: carry on from now
  while(sNext<c+(document.hidden?1.4:.12)){
    const b={...sPlan,t:sNext,d:60/S.bpm};sq.push(b);
    if(b.ci){blip(b.t,880,.2);sPlan={...b,ci:b.ci-1}}
    else{blip(b.t,b.step?1300:1900,b.step?.16:.34);const e=b.step+1>=S.steps;sPlan={ci:0,step:e?0:b.step+1,up:e?!b.up:b.up,first:false}}
    sNext+=b.d;
  }
  if(sess.cur&&!sess.cur.ci){const d=Math.max(0,c-sLast);sess.el[sess.s]=Math.min(LEN(),sess.el[sess.s]+d);addTime(d)}
  sLast=c;
  while(sq.length&&sq[0].t<=c){
    const b=sq.shift();
    if(!b.ci&&b.step===0&&!b.first){sess.bows[sess.s]++;if(sess.el[sess.s]>=LEN()-.06){sess.el[sess.s]=LEN();return sDone()}}
    const turn=!sess.cur||sess.cur.up!==b.up||!!sess.cur.ci!==!!b.ci;sess.cur=b;if(turn)drawBow();drawSess();
  }
  const sec=Math.ceil(LEN()-sess.el[sess.s]);if(sec!==sSec){sSec=sec;drawSess();drawInts()}
}
function sDone(){
  let n=-1;for(let i=1;i<4;i++){const k=(sess.s+i)%4;if(sess.el[k]<LEN()){n=k;break}}
  const t=ac.currentTime;[523,659,784].forEach((f,i)=>blip(t+.1+i*.13,f,.25,.4));
  if(n<0){sPause();sess.fin=true;addTime(0);save();drawHist();drawBoard();ask();idle();drawBow();drawSess();drawInts();bar();return}
  sGo(n,1.2);
}
function sGo(k,wait=.15){ // move to a string; count in again if running
  sess.s=k;sess.fin=false;sess.cur=null;sq=[];sPlan=plan0();sSec=-1;if(sess.el[k]>=LEN()){sess.el[k]=0;sess.bows[k]=sess.ok[k]=sess.n[k]=0}
  if(sess.on)sNext=ac.currentTime+wait;drawBoard();ask();if(!live)idle();drawBow();drawSess();drawInts();bar();
}
async function sPlay(){
  if(sess.fin)sessReset();
  if(metT)$('met').click();
  const a=ctx();sess.on=true;sq=[];sess.cur=null;sPlan=plan0();sLast=a.currentTime;sNext=a.currentTime+.25;clearInterval(sT);sT=setInterval(sTick,25);
  $('met').disabled=true;drawBoard();ask();if(!live)idle();drawBow();drawSess();bar();
  try{lock=await navigator.wakeLock?.request('screen');if(!sess.on){lock?.release();lock=null}}catch(e){}
}
function sPause(){flush();clearInterval(sT);sT=0;sess.on=false;sess.cur=null;sq=[];$('met').disabled=false;try{lock?.release()}catch(e){}lock=null;drawBow();drawSess();bar()}
function sessReset(){if(sess.on)sPause();Object.assign(sess,{s:0,el:[0,0,0,0],bows:[0,0,0,0],ok:[0,0,0,0],n:[0,0,0,0],fin:false,cur:null});sSec=-1}
document.addEventListener('visibilitychange',async()=>{if(!document.hidden&&sess.on)try{lock=await navigator.wakeLock?.request('screen')}catch(e){}});
const bowName=u=>u?F('Up bow','Poussé'):F('Down bow','Tiré');
function drawSess(){
  if(S.ex!=='strings')return;
  const c=sess.cur,tot=sess.bows.reduce((a,b)=>a+b,0);
  $('clock').textContent=sess.fin?mmss(sess.el.reduce((a,b)=>a+b,0)):mmss(LEN()-sess.el[sess.s]);
  const d=$('dir'),sm=document.createElement('small');
  d.textContent=sess.fin?F('All four strings done','Les quatre cordes sont faites'):!sess.on?(sess.el[sess.s]?F('Paused','En pause'):F('Ready','Prêt')):!c?F('Get ready','Préparez-vous'):c.ci?F(`Starting in ${c.ci}`,`Départ dans ${c.ci}`):`${bowName(c.up)}, ${F('step','pas')} ${c.step+1}/${S.steps}`;
  const bl=+(S.steps*60/S.bpm).toFixed(1);sm.textContent=sess.fin?F(`${tot} bows`,`${tot} coups d’archet`):F(`Each bow lasts ${bl} second${bl===1?'':'s'}`,`${String(bl).replace('.',',')} seconde${bl>=2?'s':''} par archet`);d.append(sm);
  const tb=$('tabs');if(!tb.children.length)tb.innerHTML=[0,1,2,3].map(s=>`<button data-s="${s}"><em></em><span></span><i><b></b></i></button>`).join('');
  [...tb.children].forEach((b,s)=>{const f=sess.el[s]>=LEN();b.setAttribute('aria-pressed',s===sess.s&&!sess.fin);b.children[0].textContent=nm(OPEN[s]);b.children[1].textContent=f?F('Done','Fini'):mmss(LEN()-sess.el[s]);b.querySelector('b').style.width=sess.el[s]/LEN()*100+'%'});
}
let BW={};
function drawBow(){
  const e=$('bow'),w=e.clientWidth,h=e.clientHeight;if(!w||S.ex!=='strings')return;
  const x0=44,x1=w-20,y=h-40,up=!!sess.cur?.up,n=S.steps,sx=i=>x0+(x1-x0)*i/n,sy=Math.max(4,y-70);BW={x0,x1,y};
  let o=`<path d="M4 ${y-24}C${w*.3} ${y-17} ${w*.65} ${y-14} ${w-22} ${y-20}L${w-6} ${y-24}L${w-12} ${y}L${w-20} ${y}L${w-26} ${y-15}C${w*.65} ${y-9} ${w*.3} ${y-12} 4 ${y-18}Z" fill="#a34a18"/><rect x="0" y="${y-25}" width="10" height="8" rx="2" fill="#8d8f96"/><path d="M14 ${y-18}H42V${y+3}H20Q14 ${y-6} 14 ${y-18}Z" fill="#1e1415"/><circle cx="29" cy="${y-8}" r="4" fill="#e9dcd4"/><rect x="42" y="${y-1}" width="${x1-42}" height="4" fill="#cdb39b"/><rect id="bf" y="${y-1}" height="4" fill="#a3114a" width="0"/>`;
  for(let i=0;i<=n;i++)o+=`<path d="M${sx(i)} ${y+6}v8" stroke="#8d6b73" stroke-width="1.5"/>`;
  for(let i=0;i<n;i++){const k=up?n-1-i:i;o+=`<text data-k="${k}" x="${(sx(i)+sx(i+1))/2}" y="${y+30}" text-anchor="middle" font-size="${n>12?13:17}" font-weight="700" fill="#7a5561">${k+1}</text>`}
  const cx=(x0+x1)/2,sh=Math.min(22,y-24-sy-4); // standard bowing signs: down = open bracket, up = V
  if(sh>8){o+=up?`<path d="M${cx-9} ${sy}L${cx} ${sy+sh}L${cx+9} ${sy}" fill="none" stroke="#2a0c17" stroke-width="3"/><path d="M${cx-24} ${sy+sh/2}H${cx-58}m9 -7l-9 7l9 7" fill="none" stroke="#a3114a" stroke-width="3"/>`
    :`<path d="M${cx-11} ${sy+sh}V${sy+2}H${cx+11}V${sy+sh}" fill="none" stroke="#2a0c17" stroke-width="3"/><path d="M${cx-12} ${sy+4}H${cx+12}" stroke="#2a0c17" stroke-width="7"/><path d="M${cx+24} ${sy+sh/2}H${cx+58}m-9 -7l9 7l-9 7" fill="none" stroke="#a3114a" stroke-width="3"/>`}
  e.innerHTML=o+`<circle id="bm" cy="${y+1}" r="10" fill="#a3114a" stroke="#ffeee8" stroke-width="3" cx="${x0}"/>`;moveBow();
}
function moveBow(){
  if(S.ex!=='strings'||!$('bm'))return;const c=sess.cur;let p=0;
  if(c&&!c.ci)p=C((c.step+(calm.matches?.5:C((ac.currentTime-c.t)/c.d,0,1)))/S.steps,0,1);
  const w=BW.x1-BW.x0,x=c?.up?BW.x1-p*w:BW.x0+p*w;$('bm').setAttribute('cx',x);$('bf').setAttribute('x',c?.up?x:BW.x0);$('bf').setAttribute('width',p*w);
  const k=c&&!c.ci?c.step:-1;if(BW.k!==k||BW.u!==c?.up){BW.k=k;BW.u=c?.up;document.querySelectorAll('#bow text').forEach(t=>t.setAttribute('fill',+t.dataset.k===k?'#a3114a':'#a98a91'))}
}
$('run').onclick=()=>sess.on?sPause():sPlay();
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b)sGo(+b.dataset.s)};
