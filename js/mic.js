'use strict';
// The microphone and the main loop.

// ---------- microphone ----------
const say=(t,go,act)=>{$('msg').hidden=!t;$('msg').firstChild.textContent=t||'';$('msgGo').hidden=!go;$('msgGo').textContent=go||'';$('msgGo').onclick=act||null};
$('msg').lastChild.onclick=()=>say('');
function stopMic(){mic?.getTracks().forEach(t=>t.stop());mic=null;an=null;live=null;recent=[];pend=[];clearNear();drawLive();bar();idle()}
$('mic').onclick=async()=>{
  if(mic)return stopMic();
  say('');$('mic').disabled=true;
  try{
    const a=ctx();navigator.storage?.persist?.().catch(()=>{});try{sessionStorage.setItem('vt-ask','1')}catch(e){}
    if(!navigator.mediaDevices?.getUserMedia)throw{name:'None'};
    mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    try{sessionStorage.removeItem('vt-ask')}catch(e){}
    an=a.createAnalyser();an.fftSize=a.sampleRate>50000?8192:4096;an.smoothingTimeConstant=0;a.createMediaStreamSource(mic).connect(an);buf=new Float32Array(an.fftSize);
    mic.getTracks()[0].onended=stopMic;stopPlay();mute=Math.min(mute,performance.now()+300);
  }catch(e){mic=null;say(e.name==='NotFoundError'?F('No microphone was found. Connect one and try again.','Aucun micro trouvé. Branchez-en un et réessayez.'):F('The mic is blocked here. Allow it for this page. On a phone it only works when the app is opened from a web address (https), not from a saved file.','Le micro est bloqué ici. Autorisez-le pour cette page. Sur téléphone, il ne marche que si l’appli est ouverte depuis une adresse web (https), pas depuis un fichier enregistré.'))}
  $('mic').disabled=false;bar();idle();
};
try{if(sessionStorage.getItem('vt-ask')){sessionStorage.removeItem('vt-ask');say(F('If you just allowed the mic, press Start mic once more.','Si vous venez d’autoriser le micro, touchez Micro encore une fois.'))}}catch(e){}

let loopT=0,recent=[],pend=[],lastSound=0,pk=0,dip=0,lowE=1,envT=0;
function loop(){
  const now=performance.now();
  if(an&&now>mute){
    an.getFloatTimeDomainData(buf);
    // a new bow stroke on the same note shows as a dip in loudness
    const hop=Math.round(ac.sampleRate*.01),ct=ac.currentTime,nh=C(Math.round((ct-envT)*100),1,Math.floor(buf.length/hop)-1);envT=ct;
    for(let h=nh;h>0;h--){let e=0;const o=buf.length-h*hop;for(let i=0;i<hop;i++)e+=buf[o+i]**2;e=Math.sqrt(e/hop);pk=Math.max(e,pk*.995);
      if(e<pk*.68){dip=1;lowE=Math.min(lowE,e)}if(dip&&e>pk*.4&&e>lowE*1.3){onset=now;dip=0;lowE=1;pk=e}}
    const t=target(),r=detect(buf,ac.sampleRate,.02/2**(S.sens-1),t&&hz(t.m));
    if(r){const m=69+12*Math.log2(r.f/S.a4);
      if(m>53.5&&m<103){
        if(recent.length&&Math.abs(m-med(recent))>.7){if(pend.length&&Math.abs(m-pend.at(-1))>.7)pend=[];pend.push(m);if(pend.length>1){recent=pend;pend=[]}}
        else{pend=[];recent.push(m);if(recent.length>5)recent.shift()}
        lastSound=now;if(recent.length>1&&!pend.length){onPitch(med(recent),now);if(live)trail.push({t:now,v:live.off,s:live.s,k:Math.round(live.m)});drawLive()}}}
    else if(now-lastSound>220&&live){
      if(seen?.v.length>1&&!res&&seq.length&&at<seq.length&&seq.slice(at).every(n=>same(med(recent),n)))jump(seq.length,seen);live=null;recent=[];pend=[];near=null;drawLive();idle()}
  }
  if(an&&!sess.on&&!pb.on&&lastSound&&now-lastSound<4000)addTime(Math.min(1,(now-loopT)/1000)); // time counts while you are really playing
  loopT=now;drawTrace(now);moveBow();requestAnimationFrame(loop);
}
