'use strict';
// The violin voice, and playing an exercise or piece aloud.

// ---------- sound ----------
let ac,out,an,mic=null,buf;
const ctx=()=>{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();
    // violin body: a few resonances, then a small room
    out=ac.createGain();let n=out;for(const[f,g,q]of[[280,5,2],[460,4,2.5],[1150,-3,1],[2600,6,.9]]){const b=ac.createBiquadFilter();b.type='peaking';b.frequency.value=f;b.gain.value=g;b.Q.value=q;n.connect(b);n=b}
    const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=5200;n.connect(lp);lp.connect(ac.destination);
    const ir=ac.createBuffer(2,ac.sampleRate*.9,ac.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/ac.sampleRate/.16)*.05}
    const cv=ac.createConvolver();cv.normalize=false;cv.buffer=ir;const wet=ac.createGain();wet.gain.value=.5;lp.connect(cv).connect(wet).connect(ac.destination)}
  if(ac.state!=='running')ac.resume();return ac};
function voice(m,t0,dur){ // bowed tone; with dur it ends by itself
  const a=ctx(),t=t0??a.currentTime,o=a.createOscillator(),g=a.createGain(),v=a.createOscillator(),vg=a.createGain(),f=hz(m);
  o.type='sawtooth';o.frequency.value=f;v.frequency.value=5.6;vg.gain.setValueAtTime(0,t);vg.gain.setValueAtTime(0,t+.18);vg.gain.linearRampToValueAtTime(f*.0065,t+.5);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.13,t+.045);
  v.connect(vg).connect(o.frequency);o.connect(g).connect(out);o.start(t);v.start(t);
  const stop=(r=.1,at=a.currentTime)=>{g.gain.cancelScheduledValues(at);g.gain.setTargetAtTime(0,at,r/2.5);o.stop(at+r*3);v.stop(at+r*3)};
  if(dur)stop(.07,t+Math.max(.05,dur-.05));return{stop,kill(){try{g.gain.cancelScheduledValues(0);g.gain.value=0;o.stop();v.stop()}catch(e){}}}}
function tone(m){try{voice(m,null,1);mute=performance.now()+1500}catch(e){say(F('This browser could not play sound.','Ce navigateur ne peut pas jouer de son.'))}}

// ---------- play the exercise aloud ----------
let pbT=0,pbNext=0,pbPlan=0,pbQ=[],pbV=[];
function play(){
  const a=ctx();pb.on=true;pb.i=res||at>=seq.length?0:at;pbPlan=pb.i;pbQ=[];pbV=[];pbNext=a.currentTime+.12;mute=Infinity;live=null;clearInterval(pbT);pbT=setInterval(pbTick,25);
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
