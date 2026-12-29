'use strict';
// Practice time, results and intonation, plus saving them to a file. All of it lives in S, see storage.js.

// ---------- practice history, kept in this browser ----------
const day=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,ago=n=>{const d=new Date();d.setHours(12);d.setDate(d.getDate()-n);return day(d)};
let unsaved=0,histT=0;
function addTime(sec){
  const h=S.hist[day()]??={s:0,e:{}};h.s+=sec;h.e[S.ex]=(h.e[S.ex]||0)+sec;unsaved+=sec;
  if(S.ex==='strings')S.os={d:day(),s:sess.s,el:[...sess.el],bows:[...sess.bows],ok:[...sess.ok],n:[...sess.n],fin:sess.fin};
  if(unsaved>=5){unsaved=0;const k=Object.keys(S.hist);if(k.length>730)delete S.hist[k.sort()[0]];save();if(performance.now()-histT>20000)drawHist()}
}
function logRun(){ // one finished run of a piece or exercise
  const heard=done.filter(d=>d&&!d.skip).length;if(heard<seq.length/2)return;
  const ok=done.filter(d=>d?.clean).length,k=[S.ex,piece()?S.part:S.ex==='shift'?S.str:S.pos,K()].join('/'),b=S.best[k]??={runs:0,ok:0,of:seq.length};
  if(ok/seq.length>b.ok/b.of){b.ok=ok;b.of=seq.length}b.runs++;if(piece())b.t=piece().title;b.last=ok;b.lastOf=seq.length;b.day=day();drawHist();
}
const hm=s=>{const m=Math.round(s/60);return m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')};
const dayName=k=>k===day()?F('today','aujourd’hui'):k===ago(1)?F('yesterday','hier'):new Date(k+'T12:00').toLocaleDateString(S.lang,{day:'numeric',month:'long'});
function drawHist(){
  histT=performance.now();const sec=k=>S.hist[k]?.s||0,last=Array.from({length:14},(_,i)=>ago(13-i)),wk=last.slice(7).reduce((a,k)=>a+sec(k),0);
  let st=0,i=sec(day())>=60?0:1;while(sec(ago(i))>=60){st++;i++}
  $('kpi').innerHTML=[[hm(sec(day())),F('today','aujourd’hui')],[hm(wk),F('last 7 days','7 derniers jours')],[st,F(st===1?'day in a row':'days in a row',st>1?'jours de suite':'jour de suite')]].map(([a,b])=>`<div><b>${a}</b><span>${b}</span></div>`).join('');
  const mx=Math.max(600,...last.map(sec));
  $('days').hidden=!last.some(k=>sec(k)>=30);
  $('days').innerHTML=last.map(k=>{const v=sec(k),d=new Date(k+'T12:00');return`<div class="${k===day()?'t':''}" title="${dayName(k)}: ${hm(v)}">${v>=30?`<u>${Math.round(v/60)}</u>`:''}<i style="height:${v/mx*68}%"></i>${d.toLocaleDateString(S.lang,{weekday:'narrow'}).toUpperCase()}</div>`}).join('');
  $('days').setAttribute('aria-label',F('Minutes practised on each of the last 14 days: ','Minutes de pratique sur les 14 derniers jours : ')+last.map(k=>Math.round(sec(k)/60)).join(', '));
  const lab=(x,b)=>{const p=LIB.get(x)?.title||b?.t;return p?F(p.en,p.fr):exLabel(x)},tot=x=>Object.values(S.hist).reduce((a,h)=>a+(h.e[x]||0),0);
  const rows=Object.entries(S.best).sort((a,b)=>b[1].day.localeCompare(a[1].day)).slice(0,8).map(([k,b])=>{const[x,q,ky]=k.split('/'),p=!isEx(x);
    return[lab(x,b)+(p?(+q?F(', line ',', ligne ')+q:''):x==='shift'?', '+strName(+q):`, ${ord(+q)} position`)+(p||ky==='G'?'':', '+keyName(ky)),F(`${b.runs} time${b.runs>1?'s':''}, last ${dayName(b.day)}: ${b.last}/${b.lastOf}`,`${b.runs} fois, dernière ${b.day===day()||b.day===ago(1)?'':'le '}${dayName(b.day)} : ${b.last}/${b.lastOf}`),F('best ','record ')+Math.round(b.ok/b.of*100)+' %']});
  if(tot('strings')>=30)rows.unshift([lab('strings'),F('total time','temps total'),hm(tot('strings'))]);
  $('doneL').innerHTML=rows.length?rows.map(([a,b,c])=>`<div class="r"><span>${a}<small>${b}</small></span><b>${c}</b></div>`).join(''):`<p style="margin:0">${F('Your time and results will add up here each time you practise.','Votre temps et vos résultats s’ajouteront ici à chaque séance.')}</p>`;
}
const flush=()=>{unsaved=0;save()};addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>document.hidden&&flush());
$('bkSave').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download=`violon-${day()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
$('bkLoad').onclick=()=>$('bkFile').click();
$('bkFile').onchange=async e=>{const b=$('bkLoad'),f=e.target.files[0];e.target.value='';if(!f)return;let t;
  try{const o=JSON.parse(await f.text());if(!o||typeof o!=='object'||!o.v||typeof o.hist!=='object'||typeof o.log!=='object')throw 0;S=clean(upgrade(o));save();location.reload();return}catch(x){t=F('Not a saved file','Fichier non reconnu')}
  b.textContent=t;setTimeout(()=>b.textContent=F('Restore','Restaurer'),2500)};

// ---------- progress ----------
const lk=n=>n.m+'/'+n.s+'/'+n.p+(n.f?'':'o');
function drawInts(){
  const box=(s,b)=>`<div><h3>${cap(strName(s))}</h3>${b}</div>`;
  if(S.ex==='strings'){
    $('intT').textContent=F('This session','Cette séance');$('intP').textContent=F('Time and full bows on each open string. In tune is measured only while the mic is on.','Temps et coups d’archet complets sur chaque corde. La justesse n’est mesurée que si le micro est activé.');$('wipe').hidden=true;
    $('ints').innerHTML=[0,1,2,3].map(s=>box(s,[[F('Time played','Temps joué'),mmss(Math.floor(sess.el[s]))],[F('Bows','Coups d’archet'),sess.bows[s]],[F('In tune','Justesse'),sess.n[s]?Math.round(sess.ok[s]/sess.n[s]*100)+' %':F('not measured','non mesurée')]].map(([a,b])=>`<div class="r two"><span>${a}</span><b>${b}</b></div>`).join(''))).join('');return}
  const p=S.ex==='shift'||piece()?null:S.pos,list=p?frame(p):[...new Map(seq.map(n=>[lk(n),n])).values()].sort((a,b)=>a.m-b.m);
  $('intT').textContent=F('Your intonation, ','Votre justesse, ')+(p?ord(p)+' position':piece()?title():strName(S.str));
  const rows=list.map(n=>{const v=S.log[lk(n)];return{n,v,a:v?.length?v.reduce((x,y)=>x+y,0)/v.length:null}}),any=rows.some(r=>r.v);
  $('intP').textContent=any?F('Where each note lands, averaged over your last 20 tries. Left of the line is flat, right is sharp.','Où tombe chaque note, en moyenne sur vos 20 derniers essais. À gauche de la ligne : trop bas. À droite : trop haut.'):F('Nothing recorded here yet. Each note you play in an exercise adds where your finger landed, so you can see which ones run flat or sharp.','Rien d’enregistré pour l’instant. Chaque note jouée dans un exercice s’ajoute ici, pour voir lesquelles sont trop basses ou trop hautes.');
  $('wipe').hidden=!any;if(!$('wipe').dataset.y)$('wipe').textContent=F('Clear this record','Effacer ces mesures');
  $('ints').innerHTML=[0,1,2,3].filter(s=>rows.some(r=>r.n.s===s)).map(s=>box(s,rows.filter(r=>r.n.s===s).map(({n,a})=>{
    const w=a===null?0:C(Math.abs(a),1.5,50),k=a===null?'':Math.abs(a)<=+S.tol/2?'g':a>0?'s':'';
    return`<div class="r"><b>${nm(n.d,n.a)} <span>${n.f}</span></b><div class="barr">${a===null?'':`<i class="${k}" style="width:${w}%;${a<0?'right':'left'}:50%"></i>`}</div><em>${a===null?F('not played','pas jouée'):Math.abs(a)<.5?F('centred','juste'):Math.round(Math.abs(a))+(a<0?F(' flat',' bas'):F(' sharp',' haut'))}</em></div>`}).join(''))).join('');
}
$('wipe').onclick=e=>{const b=e.target;if(!b.dataset.y){b.dataset.y=1;b.textContent=F('Press again to clear','Appuyez encore pour effacer');setTimeout(()=>{delete b.dataset.y;drawInts()},3000);return}
  delete b.dataset.y;(S.ex==='shift'||piece()?seq:frame(S.pos)).forEach(n=>delete S.log[lk(n)]);save();drawInts()};
