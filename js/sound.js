'use strict';
// The instrument sounds, and playing an exercise or piece aloud.

// ---------- the sounds ----------
// Each recorded sound is one file in sounds/ holding a few notes one after the other; sounds/sounds.json says where each note is:
//   MIDI number: [start, length, cents out of tune, loop start, loop end]   (in seconds; only bowed notes loop)
// The notes in between are made by playing the nearest one slightly faster or slower.
// To add a sound: put its file and its line there, add it here, and add an <option> to #sound in index.html.
const SOUNDS={violin:{gain:2.1,attack:.012,release:.11},soft:{gain:2.3,attack:.07,release:.16},pizz:{gain:1,attack:.001,release:.3},piano:{gain:1.7,attack:.001,release:.22}};
let soundMap=null;const recorded={}; // recorded: name -> AudioBuffer once it is ready
const loading={};
function loadSound(id=S.sound){ // downloads and decodes a sound once; resolves to true when it can be played
  if(!SOUNDS[id]||recorded[id])return Promise.resolve(true);
  return loading[id]??=(async()=>{try{
      const get=async(f,as)=>{const r=await fetch('sounds/'+f);if(!r.ok)throw 0;return r[as]()};
      const[map,data]=await Promise.all([soundMap||get('sounds.json','json'),get(id+'.mp3','arrayBuffer')]);soundMap=map;
      const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;
      recorded[id]=await new Promise((ok,no)=>{const p=new O(1,1,44100).decodeAudioData(data,ok,no);p?.catch?.(no)});return true
    }catch(e){delete loading[id];return false}})();
}

let ac,out,an,mic=null,buf;
function room(a){ // everything goes through a small room and a limiter
  const bus=a.createGain(),lim=a.createDynamicsCompressor();lim.threshold.value=-8;lim.knee.value=6;lim.ratio.value=8;lim.attack.value=.003;lim.release.value=.15;bus.connect(lim);lim.connect(a.destination);
  const len=Math.round(a.sampleRate*1.1),ir=a.createBuffer(2,len,a.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0;for(let i=0;i<len;i++){lp+=.45*((Math.random()*2-1)-lp);d[i]=lp*Math.exp(-i/a.sampleRate/.2)*Math.min(1,i/a.sampleRate/.012)*.045}}
  const cv=a.createConvolver(),wet=a.createGain();cv.normalize=false;cv.buffer=ir;wet.gain.value=.6;bus.connect(cv);cv.connect(wet);wet.connect(lim);return bus}
const ctx=()=>{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();out=room(ac)}if(ac.state!=='running')ac.resume();return ac};

// Starts a note. With dur it ends by itself; without, it lasts until stop() is called.
function voice(m,t0,dur){
  const a=ctx(),t=t0??a.currentTime,g=a.createGain(),f=hz(m),q=SOUNDS[S.sound],b=q&&recorded[S.sound];let src=[],rel=.09;g.connect(out);
  if(b){const near=Object.keys(soundMap[S.sound]).map(Number).reduce((x,y)=>Math.abs(y-m)<Math.abs(x-m)?y:x),[at0,len,cents,l1,l2]=soundMap[S.sound][near],o=a.createBufferSource();
    rel=q.release;o.buffer=b;o.playbackRate.value=f/(440*2**((near-69+cents/100)/12));
    if(l2){o.loop=true;o.loopStart=l1;o.loopEnd=l2;o.start(t,at0)}else o.start(t,at0,len);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(q.gain,t+(dur?Math.min(q.attack,dur/4):q.attack));o.connect(g);src=[o]}
  else{ // the pure tone: a fundamental with a little of the next harmonics. Also used until a recorded sound has arrived.
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.3,t+.03);
    [[1,1],[2,.22],[3,.08],[4,.03]].forEach(([k,v])=>{if(f*k>9000)return;const o=a.createOscillator(),h=a.createGain();o.frequency.value=f*k;h.gain.value=v;o.connect(h);h.connect(g);o.start(t);src.push(o)})}
  const stop=(r=rel,at=a.currentTime)=>{at=Math.max(at,t+.02);const k=g.gain;if(k.cancelAndHoldAtTime)k.cancelAndHoldAtTime(at);else k.cancelScheduledValues(at);k.setTargetAtTime(0,at,r/3);src.forEach(o=>{try{o.stop(at+r*2.5)}catch(e){}})};
  if(dur)stop(rel,t+Math.max(.05,dur-(q&&!soundMap?.[S.sound]?.[55]?.[4]?0:.04)));
  return{stop,kill(){try{g.gain.cancelScheduledValues(0);g.gain.setTargetAtTime(0,a.currentTime,.01);src.forEach(o=>o.stop(a.currentTime+.08))}catch(e){}}}}
function tone(m){try{voice(m,null,1.1);mute=performance.now()+1700}catch(e){say(F('This browser could not play sound.','Ce navigateur ne peut pas jouer de son.'))}}

// ---------- play the exercise aloud ----------
let pbT=0,pbNext=0,pbPlan=0,pbQ=[],pbV=[];
async function play(){
  const a=ctx();if(SOUNDS[S.sound]&&!recorded[S.sound]){$('playb').disabled=true;$('tip').textContent=F('Loading the sound…','Chargement du son…');await Promise.race([loadSound(),new Promise(r=>setTimeout(r,8000))]);$('playb').disabled=false;if(pb.on)return}
  pb.on=true;pb.i=res||at>=seq.length?0:at;pbPlan=pb.i;pbQ=[];pbV=[];pbNext=a.currentTime+.12;mute=Infinity;live=null;clearInterval(pbT);pbT=setInterval(pbTick,25);
  if(metT)$('met').click();sync();idle();drawLive();
}
function pbTick(){
  const c=ac.currentTime;if(pbNext<c-.3)pbNext=c+.03;
  while(pbPlan<seq.length&&pbNext<c+(document.hidden?1.4:.15)){const n=seq[pbPlan],q=60/tempo(),d=(n.dur||1)*q;pbV.push(voice(n.m,pbNext,d+(n.leg?.05:0)));pbQ.push({i:pbPlan,t:pbNext});pbNext+=d+(n.gap||0)*q;pbPlan++;if(pbV.length>6)pbV.shift()}
  let ch=0;while(pbQ.length&&pbQ[0].t<=c){pb.i=pbQ.shift().i;ch=1}
  if(ch){sync();idle()}
  if(pbPlan>=seq.length&&!pbQ.length&&c>pbNext)stopPlay();
}
function stopPlay(quiet){if(!pb.on)return;clearInterval(pbT);pb.on=false;pbV.forEach(v=>v.kill());pbV=[];mute=performance.now()+500;if(S.ex==='shift'||piece())frameP=target()?.p||frameP;if(!quiet){drawBoard();sync();idle()}}
$('playb').onclick=()=>pb.on?stopPlay():play();
