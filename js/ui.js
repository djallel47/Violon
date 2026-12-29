'use strict';
// Buttons, menus, language, layout, and starting the app.

const FR=[...document.querySelectorAll('[data-fr]')].map(e=>[e,e.textContent,e.dataset.fr]),FRA=[...document.querySelectorAll('[data-fra]')].map(e=>[e,e.getAttribute('aria-label'),e.dataset.fra]);
$('pos').innerHTML=[1,2,3,4,5,6,7].map(p=>`<button data-v="${p}">${p}</button>`).join('');$('str').innerHTML=[0,1,2,3].map(s=>`<button data-v="${s}"></button>`).join('');
const press=(id,v)=>document.querySelectorAll(`#${id} button`).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===String(v)));
function labels(){
  document.documentElement.lang=S.lang;FR.forEach(([e,a,b])=>e.textContent=F(a,b));FRA.forEach(([e,a,b])=>e.setAttribute('aria-label',F(a,b)));
  document.title=F('Violin position trainer','Le violon par positions');
  document.querySelectorAll('#pos button').forEach(b=>b.setAttribute('aria-label',ord(+b.dataset.v)+' position'));document.querySelectorAll('#str button').forEach((b,s)=>b.textContent=nm(OPEN[s],0));
  const ks=EXKEYS.includes(K())?EXKEYS:[...EXKEYS,K()];$('key').innerHTML=ks.map(k=>`<option value="${k}">${keyName(k)}</option>`).join('');$('key').value=K();$('key').disabled=!!piece();
  $('part').innerHTML=Array.from({length:lines()+1},(_,i)=>`<option value="${i}">${i?F('Line ','Ligne ')+i:F('Whole piece','Tout')}</option>`).join('');$('part').value=S.part;
  const pc=piece();$('ex').value=pc?'':S.ex;$('ex').classList.toggle('on',!pc);$('pieceB').classList.toggle('on',!!pc);$('pieceB').lastChild.textContent=pc?title():F('Music','Morceaux');
  press('names',S.names);press('lang',S.lang);press('pos',S.pos);press('str',S.str);
  $('bpm').textContent=$('speed').textContent=tempo();$('steps').textContent=S.steps;$('mins').textContent=S.mins+' min';$('a4').textContent=nm(33,0)+' = '+S.a4;
  $('spL').textContent=S.ex==='strings'?F('Steps per minute','Pas par minute'):'Tempo';
  metL();drawSess();drawHist();
}
function place(){ // phones: the two menus move to the top bar, names and language to the settings
  const p=PH.matches,to=(e,home)=>{if($(e).parentNode!==$(home))$(home).append($(e))};
  to('ex',p?'exSlot':'exF');to('pieceB',p?'exSlot':'pcF');$('exF').hidden=$('pcF').hidden=p;
  if(p){to('names','namesRow');to('lang','langRow')}else if($('names').parentNode.id==='namesRow')$('gear').before($('names'),$('lang'));
  $('namesRow').hidden=$('langRow').hidden=!p;
  const strs=S.ex==='strings',tp=strs||!!piece();$('spF').hidden=p&&!tp;$('pick').classList.toggle('pos',p&&!tp);
  $('spL').textContent=strs?(p?F('Steps/min','Pas/min'):F('Steps per minute','Pas par minute')):'Tempo';
  if(!p)delete document.body.dataset.sheet;
}
const redraw=()=>{labels();place();drawBoard();drawStaff();ask();drawInts();bar();if(!live||res)idle()};
for(const id of['names','lang'])$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;S[id]=b.dataset.v;tipLock=0;save();redraw()};
$('pos').onclick=e=>{const v=+e.target.dataset.v;if(!v)return;S.pos=v;save();labels();reset()};
$('part').onchange=e=>{S.part=+e.target.value;save();labels();reset()};
$('str').onclick=e=>{const v=e.target.dataset.v;if(v==null)return;S.str=+v;save();labels();reset()};
$('ex').onchange=e=>{S.ex=S.lastEx=e.target.value;S.part=0;save();labels();reset()};
$('key').onchange=e=>{S.key=e.target.value;save();labels();reset()};
for(const i of['tol','hold','dots','sens','open','show','snd','nn']){const e=$(i),b=e.type==='checkbox';b?e.checked=S[i]:e.value=S[i];
  e.oninput=()=>{S[i]=b?e.checked:i==='sens'?+e.value:e.value;save();if(i==='open')reset();else if(i==='dots')drawBoard();else if(i==='show'){drawTarget();ask()}else if(i==='tol')drawInts();else if(i==='nn'){drawStaff();drawTarget();ask();if(!live)idle()}}}
const bump=(i,k,d,a,b,after)=>$(i).onclick=()=>{S[k]=C(S[k]+d,a,b);save();labels();place();after?.()};
const len=()=>{sess.el=sess.el.map(v=>Math.min(v,LEN()));sSec=-1;drawSess();drawInts()},st=()=>{if(sPlan&&sPlan.step>=S.steps)sPlan={...sPlan,step:0,up:!sPlan.up};drawBow();drawSess()};
bump('minD','mins',-1,1,30,len);bump('minU','mins',1,1,30,len);bump('stD','steps',-1,1,16,st);bump('stU','steps',1,1,16,st);
for(const[a,d]of[['spD',-4],['spU',4],['bpmD',-4],['bpmU',4]])$(a).onclick=()=>{const v=C(tempo()+d,40,208);if(piece())S.pt[S.ex]=v;else S.bpm=v;save();labels();place()};
bump('aD','a4',-1,415,446);bump('aU','a4',1,415,446);
$('aMe').onclick=()=>{const f=live&&hz(live.m),b=$('aMe');if(f>410&&f<450){S.a4=C(Math.round(f),415,446);save();labels()}else{b.textContent=F('No A heard','Pas de La');setTimeout(()=>b.textContent=F('Use mine','Mon La'),1600)}};
// a new sound is heard straight away: three notes going up
$('sound').value=S.sound;
$('sound').onchange=async e=>{const id=S.sound=e.target.value,note=t=>$('soundNote').textContent=t;save();stopPlay();const a=ctx();
  if(SOUNDS[id]&&!recorded[id])note(F('Loading…','Chargement…'));const ok=await loadSound(id);if(S.sound!==id)return;
  note(ok?'':F('Could not be loaded. Check the connection.','Chargement impossible. Vérifiez la connexion.'));if(!ok)return;
  mute=performance.now()+2600;[69,73,76].forEach((m,i)=>voice(m,a.currentTime+.05+i*.5,i<2?.5:1))};
$('hear').onclick=()=>{const t=target();if(t)tone(t.m)};
$('skip').onclick=()=>{if(S.ex==='strings')return sGo((sess.s+1)%4);if(!target()||pb.on)return;done[at]={skip:1,n:seq[at]};at++;clearNear();finish()};
$('again').onclick=()=>{if(S.ex==='strings'){sessReset();S.os=null;save()}reset()};
if(S.os?.d===day())for(const k of['s','el','bows','ok','n','fin'])sess[k]=S.os[k]??sess[k];
const sheet=v=>{if(v){document.body.dataset.sheet=v;press('sheet',v);drawHist();$('low').scrollTop=0;$('shut').focus({preventScroll:true})}else{delete document.body.dataset.sheet;$('gear').focus({preventScroll:true});redraw()}};
$('gear').onclick=()=>sheet('set');$('shut').onclick=()=>sheet();$('sheet').onclick=e=>e.target.dataset.v&&sheet(e.target.dataset.v);
addEventListener('keydown',e=>{if(e.key==='Escape'){if(document.body.dataset.sheet)return sheet();if(!$('full').hidden)return openFull(false);if(!$('lib').hidden)return openLib(false)}
  if(!$('lib').hidden)return;if(e.ctrlKey||e.metaKey||e.altKey||/INPUT|SELECT/.test(e.target.tagName))return;const k={h:'hear',s:'skip',r:'again',m:'mic',p:S.ex==='strings'?'run':'playb'}[e.key.toLowerCase()];if(k&&!$(k).hidden)$(k).click()});
let rz;const ro=new ResizeObserver(()=>{cancelAnimationFrame(rz);rz=requestAnimationFrame(()=>{place();drawBoard();drawStaff();drawBow()})});ro.observe($('paper'));ro.observe($('fb').parentNode);ro.observe($('strip'));ro.observe($('sess'));
PH.addEventListener('change',()=>{place();redraw()});
document.fonts?.ready.then(()=>drawBoard());

// ---------- start ----------
(async()=>{
  if(!EXKEYS.includes(S.key))S.key='G';
  labels();place();
  const lib=loadLibrary();
  if(!isEx(S.ex)){await lib;if(!piece()){S.ex=isEx(S.lastEx)?S.lastEx:'scale';S.part=0}else if(S.part>piece().lines)S.part=0}
  labels();reset();loop();
  lib.then(()=>{labels();if(!$('lib').hidden)drawLibrary();return loadSound()}).then(remember);
})();

// ---------- offline copy and new versions ----------
// sw.js always asks the server first, so a change pushed to GitHub reaches everyone at their next visit. The copy is only used without a connection.
async function remember(){ // keep what this first visit has already downloaded
  if(!('serviceWorker'in navigator)||!isSecureContext)return;
  try{await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'});const c=await caches.open('violon'),u=new Set([location.href.split(/[?#]/)[0],...performance.getEntriesByType('resource').map(r=>r.name).filter(n=>n.startsWith(location.origin))]);
    await Promise.all([...u].map(async n=>{if(!await c.match(n))await c.add(n)}))}catch(e){}
}
// The app can stay open for days on a phone's home screen: when it comes back to the front, see if the site has changed.
const stamp=async()=>{try{const r=await fetch('./',{method:'HEAD',cache:'no-store'});return r.ok?r.headers.get('last-modified'):null}catch(e){return null}};
let born0=null,asked=Date.now();stamp().then(t=>born0=t);
async function lookForUpdate(){const t=await stamp();if(t&&born0&&t!==born0)say(F('A new version is ready. Your progress is kept.','Une nouvelle version est prête. Vos progrès sont conservés.'),F('Update','Mettre à jour'),()=>{flush();location.reload()})}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-asked>6e5){asked=Date.now();lookForUpdate()}});
