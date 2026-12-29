'use strict';
// The text panel, following the player from note to note, and the tuning meter.

// ---------- text panel ----------
let tipLock=0,txtT=0;
const setNote=(t,oct,ac)=>{const n=$('note'),k=[t,oct,ac].join();if(n.dataset.k===k)return;n.dataset.k=k;n.textContent=t;if(ac){const i=document.createElement('i');i.textContent=ac;n.append(i)}if(oct!=null){const s=document.createElement('small');s.textContent=oct;n.append(s)}};
const SG=['♭','','♯'];
function ask(){
  const t=target(),a=$('ask');a.textContent='';const b=document.createElement('b');if(t)b.textContent=hush()&&!pb.on?F('this note','cette note'):nm(t.d,t.a);
  if(S.ex==='free'){a.textContent=F('Play anything. Tap a string name to tune it.','Jouez librement. Touchez une corde pour l’accorder.');return}
  if(S.ex==='strings'){if(!t)a.textContent=F('Session finished','Séance terminée');else a.append(...F(['Play the open ',b,' string with long, even bows.'],['Jouez la corde de ',b,' à vide, archets longs et réguliers.']));return}
  if(!t){a.textContent=title()+F(', finished',', terminé');return}
  const c=document.createElement('span');c.textContent=`${(pb.on?pb.i:at)+1}/${seq.length} `;
  a.append(c,F(pb.on?'Playing ':'Play ',pb.on?'Écoutez ':'Jouez '),b,S.show?', '+(t.f?fing(t)+', ':'')+strName(t.s)+(t.f?'':F(', open',' à vide')):'');
  if(t.again){const g=document.createElement('span');g.textContent=F(' (repeat)',' (reprise)');a.append(g)}
}
function idle(){
  const t=target();$('now').dataset.s='idle';
  if(res&&!pb.on)return showRes();
  if(t&&hush()&&!pb.on)setNote('?');else if(t)setNote(L(t.d),Math.floor(t.d/7),SG[(t.a??acc(t.d))+1]);else setNote('–');
  $('cents').textContent=pb.on?F('Playing','Lecture'):mic?F('Listening','À l’écoute'):F('Mic is off','Micro coupé');
  if(performance.now()>tipLock)$('tip').textContent=pb.on?'':S.ex==='strings'?(mic?F('Listening for your string.','Le micro écoute votre corde.'):F('The mic is optional here. Turn it on to check your tuning.','Le micro est facultatif ici. Activez-le pour vérifier l’accord.')):mic?(t?'':F('Play a long, steady note.','Jouez une note longue et stable.')):F('Turn on the mic and play, or press Listen to hear the exercise.','Activez le micro et jouez, ou touchez Écouter pour entendre l’exercice.');
}
function showRes(){
  const r=done.filter(d=>d&&!d.skip),c=r.filter(d=>d.clean).length,av=r.length?Math.round(r.reduce((a,d)=>a+Math.abs(d.c),0)/r.length):0,ms=seq.length-r.length;
  $('now').dataset.s='ok';setNote(`${c}/${seq.length}`);
  const w=[...r].sort((a,b)=>Math.abs(b.c)-Math.abs(a.c))[0],wc=w&&Math.round(Math.abs(w.c));
  $('tip').textContent=r.length?F(`${c} of ${seq.length} in tune, ${av} cents off on average.`,`${c} sur ${seq.length} justes, écart moyen ${av} cents.`)+(ms?F(` ${ms} not heard.`,` ${ms} non entendue${ms>1?'s':''}.`):'')+(w&&wc>=+S.tol?F(` Furthest off: ${nm(w.n.d,w.n.a)}, ${wc} cents ${w.c<0?'flat':'sharp'}.`,` Plus grand écart : ${nm(w.n.d,w.n.a)}, ${wc} cents trop ${w.c<0?'bas':'haut'}.`):''):F('Every note was skipped.','Toutes les notes ont été passées.');
  $('cents').textContent=F('Restart to go again','Début pour recommencer');
}

// ---------- following the player ----------
// near: the note being held now. seen: the last note that matched the target. ahead: evidence that the player has moved on.
let sm={v:[]},near=null,seen=null,ahead=null,gate2=0,onset=0;
let born=0,prevM=null,left=0; // prevM: the note just finished; left: frames heard since of any other note
const clearNear=()=>{near=seen=ahead=null;gate2=0};
const same=(m,n)=>n&&Math.abs(m-n.m)<.6;
function onPitch(m,now){
  if(pb.on)return;
  const t=target(),tol=+S.tol;
  if(t&&seq.length&&!res)follow(m,now);
  const u=S.ex==='strings'?t:(target()&&same(m,target())?target():at&&same(m,seq[at-1])?seq[at-1]:t),right=u?same(m,u):true,r=Math.round(m);
  const raw=(right&&u?m-u.m:m-r)*100,k=(right&&u?u.m:r);if(sm.k!==k||now-sm.t>200)sm={k,v:[]};sm.t=now;sm.v.push(raw);if(sm.v.length>12)sm.v.shift();
  const off=sm.v.reduce((a,b)=>a+b,0)/sm.v.length,s=!right?'wrong':Math.abs(off)<=tol?'ok':off<0?'flat':'sharp'; // judged on the average, so vibrato reads as one pitch
  live={m,s,off:raw};
  if(S.ex==='strings'&&right&&sess.on&&sess.cur&&!sess.cur.ci){sess.n[sess.s]++;if(s==='ok')sess.ok[sess.s]++}
  if(res)return;
  const sp=right&&u?{d:u.d,a:u.a??acc(u.d)}:spell(r);
  $('now').dataset.s=s;setNote(L(sp.d),Math.floor(sp.d/7),SG[sp.a+1]);
  if(now-txtT<120)return;txtT=now;
  $('cents').textContent=`${off>=.5?'+':off<=-.5?'−':''}${Math.abs(Math.round(off))} cents${PH.matches?'':', '+Math.round(hz(m))+' Hz'}`;
  let tip;
  if(!u){const l=locate(m);tip=l?.n?cap(l.n.f?`${fing(l.n)}, ${strName(l.n.s)}, ${F(ord(frameP)+' position',ord(frameP)+' position')}.`:F(`Open ${strName(l.n.s)}.`,`${strName(l.n.s)} à vide.`)):F(`Not in ${ord(frameP)} position of ${keyName()}.`,`Hors de la ${ord(frameP)} position en ${keyName()}.`);
    if(!freeD||freeD.d!==sp.d||freeD.a!==sp.a){freeD={d:sp.d,a:sp.a,f:l?.n?.f};drawStaff()}}
  else if(right)tip=s==='ok'?F('In tune.','Juste.'):u.f?(off<0?F('A little flat. Slide towards the bridge.','Un peu bas. Glissez vers le chevalet.'):F('A little sharp. Slide back towards the scroll.','Un peu haut. Reculez vers la volute.')):F(`Your open string is ${off<0?'flat':'sharp'}. Tune it.`,`Votre corde est trop ${off<0?'basse':'haute'}. Accordez-la.`);
  else{const o=OM.findIndex(v=>Math.abs(v-m)<.6),d=r-u.m,n=Math.abs(d);
    tip=S.ex==='strings'&&o>=0?F(`That is the ${strName(o)}. Play the ${strName(u.s)}.`,`C’est la ${strName(o)}. Jouez la ${strName(u.s)}.`)
     :n%12===0&&hush()?F('Right note, wrong octave.','Bonne note, mauvaise octave.')
     :n%12===0?F(`Right note, wrong octave. Play the ${d>0?'lower':'higher'} ${nm(u.d,u.a)}.`,`Bonne note, mauvaise octave. Jouez le ${nm(u.d,u.a)} plus ${d>0?'grave':'aigu'}.`)
     :F(`That is ${nm(sp.d,sp.a)}. ${hush()?'The note':nm(u.d,u.a)} is ${n===1?'a half step':n===2?'a whole step':n+' half steps'} ${d>0?'lower':'higher'}.`,`C’est ${nm(sp.d,sp.a)}. ${hush()?'La note':nm(u.d,u.a)} est ${n===1?'un demi-ton':n===2?'un ton':n+' demi-tons'} plus ${d>0?'bas':'haut'}.`)}
  if(now>tipLock)$('tip').textContent=tip;
}
function follow(m,now){
  const t=seq[at],tol=+S.tol;if(prevM!==null&&Math.abs(m-prevM)>=.6)left++;
  if(same(m,t)&&onset>=gate2){
    ahead=null;
    if(!near||now-near.last>140)near={v:[],hold:0,last:now,t0:now};
    const off=(m-t.m)*100,dt=Math.min(now-near.last,45);near.last=now;near.v.push(off);seen=near;
    const w=near.v.slice(-12),avg=w.reduce((a,b)=>a+b,0)/w.length; // the average hears through vibrato
    near.hold=Math.max(0,near.hold+(Math.abs(off)<=tol||Math.abs(avg)<=tol?dt:-dt*.5));
    if(near.hold>=+S.hold)score(near);
    return}
  if(same(m,t)){ // a repeated note with no clear bow change: remember it, so moving on still counts it
    ahead=null;if(!seen||now-seen.last>400)seen={v:[],hold:0};seen.last=now;seen.v.push((m-t.m)*100);
    const p=seq[at-1];if(pace&&p&&now-born>(p.dur||1)*pace*1.12){const b=born+(p.dur||1)*pace;mark(at,seen.v.slice(-10));born=b;at++;finish()}return}
  // The player has gone on without waiting: follow them.
  if(left<3&&prevM!==null&&Math.abs(m-prevM)<.6)return; // still the previous note ringing on
  const nx=j=>{let k=j;while(seq[k]&&seq[k].m===t.m)k++;return k}, a=nx(at+1);
  if(same(m,seq[a])&&!same(m,t)){
    if(ahead?.i!==a)ahead={i:a,t0:now,near:{v:[],hold:0,last:now,t0:now}};
    const n=ahead.near;n.v.push((m-seq[a].m)*100);n.hold+=Math.min(now-n.last,45);n.last=now;
    if(seen?.v.length>2&&now-ahead.t0>=45)jump(a,n);
  }else if(ahead&&same(m,seq[ahead.i+1])&&ahead.near.v.length>1){
    ahead.t1??=now;if(now-ahead.t1>=30){const i=ahead.i,n=ahead.near;jump(i,n);score(n)}
  }else if(ahead)ahead.t1=null;
}
function mark(i,v){
  const c=med(v),clean=Math.abs(c)<=+S.tol,t=seq[i];done[i]={c,clean,ok:clean,n:t};
  const k=t.m+'/'+t.s+'/'+t.p+(t.f?'':'o');(S.log[k]??=[]).push(Math.round(c));if(S.log[k].length>20)S.log[k].shift();
}
// The player's own speed, in ms per beat, from the last few changes of note. It tells how long a repeated note should take.
let pace=0,ends=[];
const beatAt=i=>{let b=0;for(let k=0;k<i;k++)b+=(seq[k].dur||1)+(seq[k].gap||0);return b};
function tick(i,now){const b=beatAt(i);if(ends.length&&(b<=ends.at(-1).b||b-ends.at(-1).b>6))ends=[];ends.push({b,t:now});if(ends.length>6)ends.shift();if(ends.length>1){const a=ends[0];pace=(now-a.t)/(b-a.b)}}
function score(n){if(!at||seq[at-1].m!==seq[at].m)tick(at,n.t0);mark(at,n.v);born=!at||seq[at-1].m!==seq[at].m?n.t0:Math.max(n.t0,onset);const m=seq[at].m;clearNear();prevM=m;left=0;at++;if(seq[at]?.m===m)gate2=performance.now()+20;finish()}
function jump(j,n){ // credit what was heard on the way, even if it was short
  while(at<j){if(seen&&seen.v.length>1)mark(at,seen.v);else done[at]={skip:1,n:seq[at]};if(seq[at+1]?.m!==seq[at].m)seen=null;at++}
  prevM=seq[at-1].m;left=0;clearNear();if(at<seq.length){tick(at,n.t0);near=seen=n}finish();
}
function finish(){if(at>=seq.length&&!res){res=true;logRun()}save();sync();if(res)showRes()}
function sync(){ // redraw what depends on the current note
  const p=target()?.p;if(p&&p!==frameP&&(S.ex==='shift'||piece())){frameP=p;drawBoard()}
  drawTarget();drawStaff();ask();if(!live)idle();drawInts();bar();
}
function reset(){
  stopPlay(true);const os=S.ex==='strings';if(sess.on)sPause();
  loadNotes();at=0;done=[];res=false;clearNear();pace=0;ends=[];prevM=null;live=null;freeD=null;recent=[];pend=[];
  frameP=S.ex==='shift'||piece()?(seq[0]?.p||1):os?1:S.pos;
  $('play').classList.toggle('st',os);$('sess').hidden=!os;$('staff').hidden=os;
  document.querySelectorAll('.so').forEach(e=>e.hidden=!os);$('posF').hidden=os||S.ex==='shift'||!!piece();$('partF').hidden=!piece();$('strF').hidden=S.ex!=='shift';place();
  drawBoard();drawStaff();ask();idle();drawInts();drawBow();drawSess();bar();
}
function bar(){
  const os=S.ex==='strings',fr=S.ex==='free',tx=(i,t)=>$(i).querySelector('span').textContent=t;
  $('run').hidden=!os;$('playb').hidden=os||fr;$('hear').hidden=fr;$('skip').hidden=fr;$('again').hidden=fr;
  tx('mic',mic?F('Stop mic','Couper'):F('Start mic','Micro'));$('mic').setAttribute('aria-pressed',!!mic);
  tx('playb',pb.on?F('Stop','Arrêter'):F('Listen','Écouter'));$('playb').setAttribute('aria-pressed',pb.on);$('playI').setAttribute('d',pb.on?'M6 6h12v12H6z':'M7 4l13 8-13 8z');
  tx('run',sess.on?'Pause':sess.fin?F('Again','Encore'):sess.el[sess.s]?F('Resume','Reprendre'):F('Start','Démarrer'));$('run').setAttribute('aria-pressed',sess.on);$('runI').setAttribute('d',sess.on?'M8 5v14M16 5v14':'M7 4l13 8-13 8z');
  tx('skip',os?F('Next','Suivante'):F('Skip','Passer'));$('skip').disabled=os?sess.fin:pb.on||!target();$('hear').disabled=pb.on||!target();
}

// ---------- tuning meter ----------
function drawTrace(now){
  const c=$('trace'),r=Math.min(devicePixelRatio||1,2),w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;const cw=Math.round(w*r),ch=Math.round(h*r);if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch}
  const g=c.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);
  const X=v=>w/2+C(v,-50,50)/50*(w/2-12),tol=+S.tol;
  g.fillStyle='rgba(141,242,184,.2)';g.fillRect(X(-tol),0,X(tol)-X(-tol),h);
  g.fillStyle='#e2aab2';for(let v=-50;v<=50;v+=10)g.fillRect(X(v)-.5,0,1,v%50?6:12);
  g.fillStyle='#ffeee8';g.fillRect(X(0)-1,0,2,h);
  while(trail.length&&now-trail[0].t>3000)trail.shift();
  g.lineWidth=3;g.lineCap='round';
  for(let i=1;i<trail.length;i++){const a=trail[i-1],b=trail[i];if(b.t-a.t>150||a.k!==b.k)continue;g.globalAlpha=1-(now-b.t)/3200;g.strokeStyle=COL[b.s];g.beginPath();g.moveTo(X(a.v),24+(now-a.t)/3000*(h-24));g.lineTo(X(b.v),24+(now-b.t)/3000*(h-24));g.stroke()}
  g.globalAlpha=1;
  if(live){g.fillStyle=COL[live.s];g.beginPath();g.arc(X(live.off),22,9,0,7);g.fill();
    if(near?.hold&&+S.hold>100){g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(X(live.off),22,13,-1.57,-1.57+6.283*C(near.hold/+S.hold,0,1));g.stroke()}}
}
