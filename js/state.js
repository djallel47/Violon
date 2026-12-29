'use strict';
// What is going on right now: the notes to play, the current one, and the open-string session.

// ---------- state ----------
// seq: the notes to play, in order. Each knows which printed notes it belongs to (us) and where its pass began (ps).
// printed: everything drawn on the staff. occ: printed note -> its places in seq (two when a section repeats).
let printed=[],occ=new Map(),seq=[],at=0,done=[],live=null,trail=[],mute=0,frameP=S.pos,res=false;
const pb={on:false,i:0};
const sess={on:false,s:0,el:[0,0,0,0],bows:[0,0,0,0],ok:[0,0,0,0],n:[0,0,0,0],fin:false,cur:null};
const isEx=x=>!!x&&[...$('ex').options].some(o=>o.value===x), exLabel=x=>[...$('ex').options].find(o=>o.value===x)?.textContent||x; // exercises are the options of the menu
const now_=()=>pb.on?pb.i:at;
const target=()=>S.ex==='free'?null:S.ex==='strings'?(sess.fin?null:{s:sess.s,step:0,f:0,p:1,d:OPEN[sess.s],m:OM[sess.s],semi:0}):seq[pb.on?pb.i:at]||null;

function loadNotes(){
  if(piece()){printed=S.part?piece().items.filter(t=>t.line===S.part):piece().items;seq=playOrder(printed,!S.part)}
  else{seq=build().map((n,i)=>({...n,us:[i],ps:0}));printed=seq.map((n,i)=>({n,u:i}))}
  occ=new Map();seq.forEach((n,i)=>n.us.forEach(u=>{if(!occ.has(u))occ.set(u,[]);occ.get(u).push(i)}));
}
// the place in seq that a printed note stands for at the moment
const shown=u=>{const l=occ.get(u);if(!l)return null;const ix=now_();let o=l[0];for(const i of l)if(seq[i].ps<=ix)o=i;return o};
