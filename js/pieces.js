'use strict';
// The music library. Each piece is one file in pieces/, listed in pieces/index.json. README.md explains the format.

const LIB=new Map(), libNotes=[]; // libNotes: problems worth telling the person who adds pieces
let libReady=false;

async function loadLibrary(){
  const get=async f=>{const r=await fetch('pieces/'+f);if(!r.ok)throw Error(r.status===404?'fichier introuvable':'erreur '+r.status);return r.json()};
  let list;try{list=await get('index.json')}catch(e){libNotes.push('index.json : '+e.message);libReady=true;return}
  const got=await Promise.allSettled(list.map(f=>get(f+'.json')));
  // one broken file never stops the others
  got.forEach((g,i)=>{const id=list[i];try{if(g.status==='rejected')throw g.reason;if(!/^[a-z0-9-]+$/.test(id)||isEx(id))throw Error('nom de fichier non valable');LIB.set(id,readPiece(g.value))}catch(e){libNotes.push(id+'.json : '+e.message)}});
  for(const[id,p]of LIB)if(p.warn.length)console.warn(id+'.json\n'+p.warn.join('\n'));
  libReady=true;
}

const NOTE=/^([nv]?)(_?)([A-G])([#b=]?)(\d)(?::(1|2|4|8|16)(\.?)(t?))?(?:\^([0-4]))?$/, REST=/^r(?::(1|2|4|8|16)(\.?)(t?))?$/;
const BAR={'|':1,':|':3,'|:':4,':|:':5};
const both=t=>typeof t==='string'?{fr:t,en:t}:{fr:t?.fr??t?.en??'',en:t?.en??t?.fr??''};

function readPiece(p){
  if(!p.title||!Array.isArray(p.lines))throw Error('il manque "title" ou "lines"');
  if(!(p.key in FIFTHS))throw Error('tonalité inconnue : '+p.key);
  const time=p.time||'4/4',[tn,td]=time==='C'?[4,4]:time==='C|'?[2,2]:time.split('/').map(Number),barLen=tn*4/td,beam=p.beam||(td===8&&tn%3===0?1.5:1);
  if(!(barLen>0))throw Error('mesure inconnue : '+time);
  const key=keyOf(p.key),items=[],warn=[],unit=p.unit||4;let u=0,pos=p.position||1,slur=false,tie=null;
  const length=(v,dot,t)=>4/v*(dot?1.5:1)*(t?2/3:1);
  p.lines.forEach((ln,l)=>{const line=l+1;
    const toks=ln.replace(/(:\|:|\|:|:\||\|)/g,' $1 ').trim().split(/\s+/);
    if(items.length&&!BAR[toks[0]]&&!items.at(-1).bar)items.push({bar:1,line:l});
    for(let k of toks){
      if(BAR[k]){const last=items.at(-1); // a repeat sign right after a bar line replaces it
        if(last?.bar&&BAR[k]>1&&last.bar===1&&last.line===line)last.bar=BAR[k];else if(!last?.bar||BAR[k]>1)items.push({bar:BAR[k],line});continue}
      if(/^p[1-7]$/.test(k)){pos=+k[1];continue}
      const where=`ligne ${line}, « ${k} »`;let q=k.match(REST);
      if(q){const v=+(q[1]||unit);items.push({rest:v,dot:!!q[2],dur:length(v,q[2],q[3]),line});tie=null;continue}
      const start=k[0]==='(';if(start)k=k.slice(1);const tied=k.endsWith('~')||k.endsWith('~)');k=k.replace('~','');const stop=k.endsWith(')');if(stop)k=k.slice(0,-1);
      q=k.match(NOTE);if(!q)throw Error(where+' : note illisible');
      const v=+(q[6]||unit),d=ABC.indexOf(q[3])+7*q[5],a=q[4]?{'#':1,b:-1,'=':0}[q[4]]:key.a[d%7]||0,m=natural(d)+a;let f=q[9]==null?null:+q[9],s=-1;
      if(f===0||(f===null&&pos===1&&!a&&OPEN.includes(d))){f=0;s=OPEN.indexOf(d)}
      else if(f)s=OPEN.indexOf(d-(pos-1+f));
      else for(s=3;s>=0;s--){f=d-OPEN[s]-(pos-1);if(f>=1&&f<=4)break}
      if(s<0)throw Error(where+` : ne se joue pas en ${pos}e position`+(q[9]!=null?' avec ce doigt':''));
      if(start)slur=true;
      const n={s,f,p:pos,d,a,m,semi:m-OM[s],step:d-OPEN[s],v,dot:!!q[7],trip:!!q[8],dur:length(v,q[7],q[8]),bow:q[1],hold:!!q[2],line,ss:start,se:stop,leg:slur&&!stop};
      if(tie!==null){if(tie===m)n.tied=true;else warn.push(where+' : liaison de prolongation entre deux notes différentes')}
      tie=tied?m:null;if(stop)slur=false;
      items.push({n,u:u++,line});
    }});
  if(!u)throw Error('aucune note');
  if(!items.at(-1).bar)items.push({bar:2,line:p.lines.length});else if(items.at(-1).bar===1)items.at(-1).bar=2;
  // bar by bar: check the length, decide which accidentals to print, group the beams
  let bar=[],no=0,after=0,g=0;
  for(const t of items){if(!t.bar){bar.push(t);continue}
    if(!bar.length){after=t.bar;continue}
    no++;const sum=bar.reduce((x,b)=>x+(b.n||b).dur,0),short=sum<barLen-.01,pickup=short&&(no===1||after>2);
    if((short&&!pickup&&t.bar===1)||sum>barLen+.01)warn.push(`ligne ${t.line}, mesure ${no} : ${+sum.toFixed(2)} noires au lieu de ${barLen}`);
    let beat=pickup?barLen-sum:0,run=[],cell=null;const seen={},end=()=>{if(run.length>1){g++;run.forEach(n=>n.bg=g)}run=[]};
    for(const b of bar){const n=b.n,c=Math.floor(beat/beam+.001);
      if(n&&n.v>=8){if(c!==cell)end();run.push(n);cell=c}else end();
      if(n){const now=seen[n.d]??(key.a[n.d%7]||0);if(n.a!==now&&!n.tied)n.sg=n.a>0?'sharp':n.a<0?'flat':'natural';seen[n.d]=n.a}
      beat+=(n||b).dur}
    end();bar=[];after=t.bar}
  return{title:both(p.title),by:both(p.by||''),group:both(p.group||''),marking:p.marking||'',key:p.key,time,tempo:p.tempo||80,lines:p.lines.length,items,warn};
}

// The notes in the order they are played, following the repeat signs.
function playOrder(items,repeats){
  const out=[];let i=0,from=0,ps=0,again=false;
  while(i<items.length){const t=items[i],last=out.at(-1);
    if(t.n){if(t.n.tied&&last&&last.m===t.n.m){last.dur+=t.n.dur;last.us.push(t.u)}else out.push({...t.n,us:[t.u],ps,gap:0,again})}
    else if(t.rest){if(last)last.gap+=t.dur}
    else if(t.bar>2){
      if(repeats&&t.bar!==4&&!again){again=true;ps=out.length;i=from;continue}
      from=i+1;ps=out.length;again=false}
    i++}
  return out;
}
const lines=()=>piece()?.lines||0;

// ---------- the music menu ----------
const plain=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function drawLibrary(){
  const box=$('books'),q=plain($('find').value.trim());box.textContent='';$('find').hidden=LIB.size<7;$('find').placeholder=F('Search','Chercher');
  const put=(p,tag,t)=>{const e=document.createElement(tag);e.textContent=t;p.append(e);return e};let group='',hits=0;
  for(const[id,p]of LIB){
    if(q&&!plain([p.title.fr,p.title.en,p.by.fr,p.by.en,p.group.fr,p.group.en].join(' ')).includes(q))continue;hits++;
    const gr=F(p.group.en,p.group.fr);if(gr!==group){group=gr;if(gr)put(box,'h3',gr)}
    const b=put(box,'button','');b.className='pc';b.setAttribute('aria-current',id===S.ex);
    put(b,'b',F(p.title.en,p.title.fr));put(b,'small',[F(p.by.en,p.by.fr),keyName(p.key),p.lines+F(p.lines>1?' lines':' line',p.lines>1?' lignes':' ligne')].filter(Boolean).join(', '));
    const r=S.best[id+'/0/'+p.key];put(b,'em',r?F('best ','record ')+Math.round(r.ok/r.of*100)+' %':F('new','nouveau'));
    b.onclick=()=>{S.ex=S.lastPiece=id;S.part=0;save();openLib(false);labels();reset()};
  }
  $('libNote').textContent=!libReady?F('Loading…','Chargement…'):(!LIB.size?F('The pieces could not be loaded. Open the app from its web address and check the connection.\n','Impossible de charger les morceaux. Ouvrez l’appli depuis son adresse web et vérifiez la connexion.\n'):!hits?F('No piece found.\n','Aucun morceau trouvé.\n'):'')+(LIB.size&&libNotes.length?F('Files with a problem:\n','Fichiers à corriger :\n')+libNotes.join('\n'):'');
}
const openLib=v=>{$('lib').hidden=!v;document.body.toggleAttribute('data-full',v);if(v){stopPlay();$('find').value='';drawLibrary();$('shelf').scrollTop=0;$('libX').focus({preventScroll:true})}else $('pieceB').focus({preventScroll:true})};
$('pieceB').onclick=()=>openLib(true);$('libX').onclick=()=>openLib(false);$('find').oninput=drawLibrary;
