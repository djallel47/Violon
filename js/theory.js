'use strict';
// Notes, keys, fingerboard positions and their names.
// A note's d counts letters (C0 = 0, D0 = 1, ... A4 = 33); m is its MIDI number; a is -1 flat, 0 natural, 1 sharp.

const BASE=[0,2,4,5,7,9,11], ABC=['C','D','E','F','G','A','B'], SOL=['Do','Ré','Mi','Fa','Sol','La','Si'];
const OPEN=[25,29,33,37]; // the open strings G3 D4 A4 E5
const FIFTHS={C:0,G:1,D:2,A:3,E:4,B:5,'F#':6,F:-1,Bb:-2,Eb:-3,Ab:-4,Am:0,Em:1,Bm:2,'F#m':3,'C#m':4,Dm:-1,Gm:-2,Cm:-3,Fm:-4}; // sharps (+) or flats (-)
const SHARPS=[3,0,4,1,5,2,6]; // F C G D A E B
const EXKEYS=['G','D','A','C','F']; // offered for the exercises
const keyCache={};
// {n: number of sharps or flats, a: letter -> accidental, t: letter of the tonic}
const keyOf=k=>keyCache[k]??=(()=>{const n=FIFTHS[k]??0,a={};(n<0?[...SHARPS].reverse():SHARPS).slice(0,Math.abs(n)).forEach(l=>a[l]=Math.sign(n));return{n,a,t:ABC.indexOf(k[0]),minor:k.endsWith('m')}})();

const piece=()=>LIB.get(S.ex), K=()=>piece()?.key||S.key, tempo=()=>piece()?S.pt[S.ex]??piece().tempo:S.bpm;
const title=()=>piece()?F(piece().title.en,piece().title.fr):keyName();
const acc=d=>S.ex==='strings'?0:keyOf(K()).a[d%7]||0;
const natural=d=>12*(Math.floor(d/7)+1)+BASE[d%7];
const midiOf=d=>natural(d)+acc(d), OM=OPEN.map(natural);
const hz=m=>S.a4*2**((m-69)/12);
const L=d=>(S.names==='sol'?SOL:ABC)[d%7];
const nm=(d,a=acc(d))=>L(d)+(a>0?'♯':a<0?'♭':'');
// string s, letters above the open string, finger, position
const mk=(s,step,f,p)=>{const d=OPEN[s]+step,m=midiOf(d);return{s,step,f,p,d,m,semi:m-OM[s]}};
const spell=m=>{ // any pitch to letter + accidental, favouring the key
  for(let d=20;d<70;d++)if(midiOf(d)===m)return{d,a:acc(d)};
  const a=keyOf(K()).n<0?-1:1;for(let d=20;d<70;d++)if(natural(d)===m)return{d,a:0};
  for(let d=20;d<70;d++)if(natural(d)+a===m)return{d,a};return{d:35,a:0}};
const frame=p=>{const r=[];for(let s=0;s<4;s++){if(p===1&&!acc(OPEN[s]))r.push(mk(s,0,0,1));for(let f=1;f<5;f++)r.push(mk(s,p-1+f,f,p))}return r};

const ord=n=>F(['','1st','2nd','3rd'][n]||n+'th',n===1?'1re':n+'e');
const fing=n=>n.f===0?F('open string','corde à vide'):F(ord(n.f)+' finger',(n.f===1?'1er':n.f+'e')+' doigt');
const strName=s=>F(nm(OPEN[s],0)+' string','corde de '+nm(OPEN[s],0));
const keyName=(k=K())=>{const q=keyOf(k);return nm(q.t,q.a[q.t]||0)+(q.minor?F(' minor',' mineur'):F(' major',' majeur'))};
const cap=t=>t[0].toUpperCase()+t.slice(1);
