/* Original synthesized score. Identical mono PCM for every export target. */
(function(root){
'use strict';
const RATE=48000,PI=Math.PI;
function score(mode,seconds,level=1) {
  const pcm=new Float32Array(Math.round(seconds*RATE));
  if(mode==='off'||level===0)return pcm;
  const pulse=mode==='pulse',step=pulse?.48:.625;
  const chords=[[50,57,61,64,69],[45,52,56,59,64],[47,54,57,62,66],[43,50,57,59,62]];
  function note(start,pitch,length,gain,kind){
    const offset=Math.floor(start*RATE), count=Math.min(Math.round(length*RATE),pcm.length-offset);
    const w=2*PI*440*Math.pow(2,(pitch-69)/12)/RATE;
    const attack=kind===0?.32:.009;
    for(let i=0;i<count;i++){
      const t=i/RATE, a=Math.min(1,t/attack)*Math.min(1,(length-t)/.17);
      let y;
      if(kind===0)y=(Math.sin(w*i)+Math.sin(w*i*1.003)*.63+Math.sin(w*i*2.001)*.12)*Math.exp(-t*.48);
      else if(kind===1)y=(Math.sin(w*i)+.29*Math.sin(w*i*2.005)*Math.exp(-t*5)+.08*Math.sin(w*i*3.08))*Math.exp(-t*2.85);
      else y=Math.sin(t*300+17*(1-Math.exp(-29*t)))*Math.exp(-t*12);
      pcm[offset+i]+=y*a*gain;
    }
  }
  for(let n=0;n*step*4<seconds;n++){
    const s=n*4*step,ch=chords[n%4];
    for(let i=0;i<4;i++)note(s+i*.055,ch[i]-(i===0?12:0),step*5.7,i?.069:.122,0);
    const seq=pulse?[1,2,3,4,2,4,3,2]:[1,3,4,2,3];
    seq.forEach((ix,k)=>{
      const when=s+(pulse?k*.5:[0,1,1.5,2.5,3.5][k])*step;
      note(when,ch[ix]+(n%2&&k===1?12:0),2.12,k===0?.24:.17,1);
      note(when+.75*step,ch[ix],1.6,.043,1);
    });
    if(pulse)for(let i=0;i<4;i++)note(s+i*step,38,.37,i===0?.33:.23,2);
  }
  for(let i=0;i<pcm.length;i++)pcm[i]=Math.tanh(1.7*pcm[i])*level*Math.min(1,i/(RATE*.06),(pcm.length-i)/(RATE*.9));
  return pcm;
}
if(typeof module!=='undefined'&&module.exports)module.exports={score,RATE};
else root.SKAudio={score,RATE};
})(globalThis);
