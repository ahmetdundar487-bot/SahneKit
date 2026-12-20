'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync:exec}=require('node:child_process');
const {createCanvas}=require('@napi-rs/canvas');
const {paint}=require('../engine/paint'),{mux}=require('../studio/mp4');
const {render}=require('../tools/render'),S=require('../engine/project');
function temporary(t){
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'sahnekit-media-'));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
  return tmp;
}
function run(args){return exec('ffmpeg',['-loglevel','error','-nostdin',...args],{maxBuffer:1024*1024*20})}
function probe(name){
  run(['-xerror','-i',name,'-f','null','-']);
  return JSON.parse(exec('ffprobe',['-v','error','-of','json','-show_entries','stream=codec_name,width,height,nb_frames,sample_rate,duration',name])).streams;
}
test('all backgrounds and ratios have distinct moving frames',()=>{
  for(const format of Object.keys(S.formats)){
    const c=createCanvas(...S.dims(format,180));
    for(const style of S.styles){
      const project=S.validate({format,scenes:[{title:'İşini kolaylaştır.',body:'İletişim, ölçüm ve görünürlük',style,seconds:4}]});
      paint(c.getContext('2d'),project,1.3);const before=Buffer.from(c.data());
      paint(c.getContext('2d'),project,2.7);assert.notDeepEqual(before,c.data());
    }
  }
});
test('MP4 writer accepts AVC and AAC samples and outputs a decodable indexed movie',async t=>{
  const tmp=temporary(t);
  const annex=run(['-f','lavfi','-i','testsrc2=size=320x180:rate=30:duration=1','-c:v','libx264','-profile:v','baseline','-bf','0','-x264-params','slices=1:aud=1','-f','h264','-']);
  const nals=annex.toString('latin1').split(/\x00\x00(?:\x00)?\x01/).filter(Boolean).map(s=>Buffer.from(s,'latin1'));
  const sps=nals.find(b=>(b[0]&31)===7),pps=nals.find(b=>(b[0]&31)===8);
  const config=Buffer.concat([Buffer.from([1,sps[1],sps[2],sps[3],255,225,0,sps.length]),sps,Buffer.from([1,0,pps.length]),pps]);
  const v={width:320,height:180,fps:30,config,samples:[],keys:[]};
  for(const n of nals){
    if(![1,5].includes(n[0]&31))continue;
    const prefix=Buffer.alloc(4);prefix.writeUInt32BE(n.length);v.samples.push(Buffer.concat([prefix,n]));
    if((n[0]&31)===5)v.keys.push(v.samples.length);
  }
  assert.equal(v.samples.length,30);
  const adts=run(['-f','lavfi','-i','sine=frequency=440:sample_rate=48000:duration=1','-c:a','aac','-f','adts','-']);
  const a={samples:[],config:Buffer.from([0x11,0x88])};
  for(let k=0;k<adts.length;){
    const size=((adts[k+3]&3)<<11)+(adts[k+4]<<3)+(adts[k+5]>>5);
    assert.ok(size>7);a.samples.push(adts.subarray(k+7,k+size));k+=size;
  }
  for(const audio of [a,null]){
    const result=path.join(tmp,audio?'sound.mp4':'mute.mp4');
    fs.writeFileSync(result,Buffer.from(await mux(v,audio).arrayBuffer()));
    const streams=probe(result);assert.equal(streams[0].nb_frames,'30');
    assert.equal(streams[0].codec_name,'h264');assert.equal(streams.length,audio?2:1);
    if(audio)assert.equal(streams[1].sample_rate,'48000');
  }
});
test('offline CLI renders a photo, audio and captions and refuses to overwrite',async t=>{
  const tmp=temporary(t),input=path.join(tmp,'in.json'),output=path.join(tmp,'out.mp4');
  const c=createCanvas(64,64);paint(c.getContext('2d'),{...S.sample,format:'1:1'},2);
  const image=c.toDataURL('image/png');
  const wav=run(['-f','lavfi','-i','sine=frequency=330:duration=0.5','-f','wav','-']);
  const audio='data:audio/wav;base64,'+wav.toString('base64');
  fs.writeFileSync(input,JSON.stringify({format:'1:1',audio,scenes:[{title:'Örnek',image,seconds:2}]}));
  await render(input,output,720);
  const details=probe(output);
  assert.equal(details[0].nb_frames,'60');assert.equal(details[0].width,720);
  assert.equal(details[1].codec_name,'aac');
  assert.match(fs.readFileSync(path.join(tmp,'out.srt'),'utf8'),/Örnek/);
  await assert.rejects(()=>render(input,output,720),/exists/);
});
