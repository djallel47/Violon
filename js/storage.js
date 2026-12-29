'use strict';
// The player's settings and progress, kept in their browser.
//
// RULES THAT KEEP PROGRESS SAFE WHEN THE APP CHANGES
//  1. Never change KEY.
//  2. New setting or new kind of progress: just add it to DEFAULTS. Players who don't have it yet get the default.
//  3. Renaming something or changing its shape: raise VERSION by one and add a step to UPGRADES that converts the old data.
//     Never edit an old step: some players still have to go through it.
//  4. Never rename a file in pieces/ once it is online: its name is what the results are filed under.

const KEY='violin-trainer-v1', SPARE='violin-trainer-backup', VERSION=4;

const DEFAULTS=()=>({v:VERSION,
  // settings
  names:'sol',lang:'fr',nn:'all',ex:'strings',lastEx:'strings',lastPiece:'',mins:5,steps:4,snd:true,sound:'violin',pos:1,str:0,part:0,key:'G',bpm:60,a4:440,tol:'20',hold:'60',dots:'f',open:true,show:true,sens:6,
  pt:{},    // tempo chosen for each piece
  // progress
  hist:{},  // day -> {s: seconds, e: {exercise or piece: seconds}}
  best:{},  // "piece/line/key" or "exercise/position/key" -> {runs, ok, of, last, lastOf, day}
  log:{},   // note -> last 20 distances from the right pitch, in cents
  os:null   // today's open-string session
});

const UPGRADES={
  2:o=>{o.tol={25:'35',15:'20',8:'10'}[o.tol]||'20';o.hold='60'},
  3:o=>{o.names='sol';o.lang='fr'},
  4:o=>{if(['lightly','wind'].includes(o.ex))o.lastPiece=o.ex;else if(o.ex)o.lastEx=o.ex}
};

function upgrade(o){for(let v=(o.v||1)+1;v<=VERSION;v++){UPGRADES[v]?.(o);o.v=v}return o}
// Fills in what is missing and repairs what has the wrong type, without dropping anything it doesn't know.
function clean(o){const d=DEFAULTS(),r={...d,...o};for(const k in d)if(d[k]!==null&&(r[k]===null||typeof r[k]!==typeof d[k]||Array.isArray(r[k])))r[k]=d[k];return r}

function load(){
  let raw=null;try{raw=localStorage.getItem(KEY)}catch(e){return DEFAULTS()} // storage is off: the app still works
  const read=t=>{try{const o=JSON.parse(t);return o&&typeof o==='object'&&!Array.isArray(o)?o:null}catch(e){return null}};
  let o=read(raw);
  try{
    if(raw&&!o)localStorage.setItem(KEY+'-damaged',raw);
    if(!o)o=read(localStorage.getItem(SPARE));
    // keep yesterday's copy, and a copy from before every upgrade
    else{const t=new Date().toDateString();if((o.v||1)<VERSION||localStorage.getItem(SPARE+'-day')!==t){localStorage.setItem(SPARE,raw);localStorage.setItem(SPARE+'-day',t)}}
  }catch(e){}
  return clean(upgrade(o||{v:VERSION}));
}
let S=load();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
