#!/usr/bin/env node
'use strict';
// Optional deterministic offline renderer. The desktop bundle does not require npm or FFmpeg.
const fs=require('node:fs'), path=require('node:path'),os=require('node:os');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const S=require('../engine/project'),{paint}=require('../engine/paint'),{score,RATE}=require('../engine/audio');
async function render(input,output,size=1080){
  if(!input||!output||!output.toLowerCase().endsWith('.mp4')||![720,1080].includes(+size))
    throw Error('node tools/render.js input.json output.mp4 [720|1080]');
  if(fs.statSync(input).size>48000000)throw Error('Project too large');
  const p=S.validate(JSON.parse(fs.readFileSync(input,'utf8')),true);
  const seconds=S.total(p),fps=30,[w,h]=S.dims(p.format,+size);
  const file=path.resolve(output),srt=file.slice(0,-4)+'.srt';
  if(fs.existsSync(file)||fs.existsSync(srt))throw Error('Choose a new file name. MP4 or SRT exists.');
  const images=[];
  for(const s of p.scenes)images.push(s.image?await loadImage(Buffer.from(s.image.split(',')[1],'base64')):null);
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'sahnekit-'));
  try{
    const audio=path.join(tmp,'sound.raw');
    let audioArgs=['-f','f32le','-ar',String(RATE),'-ac','1','-i',audio];
    const custom=Boolean(p.audio&&p.soundtrack!=='off');
    if(custom){
      fs.writeFileSync(audio,Buffer.from(p.audio.split(',')[1],'base64'));
      audioArgs=['-protocol_whitelist','file,pipe','-format_whitelist','mp3,wav,ogg,mov,matroska,webm,aac','-i',audio];
    }else fs.writeFileSync(audio,Buffer.from(score(p.soundtrack,seconds,1).buffer));
    const canvas=createCanvas(w,h),ctx=canvas.getContext('2d');
    const args=['-hide_banner','-loglevel','error','-nostdin','-n','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,
      '-framerate',String(fps),'-i','pipe:0',...audioArgs,
      '-map','0:v:0','-map','1:a:0','-c:v','libx264','-threads','4','-preset','veryfast','-crf','17',
      '-vf','scale=out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
      '-c:a','aac','-ar',String(RATE),'-b:a','160k','-af','volume='+p.volume+',apad',
      '-t',String(seconds),'-movflags','+faststart','-metadata','title='+p.name,file];
    const proc=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit'],windowsHide:true});
    let problem;
    proc.stdin.on('error',e=>{problem=e});
    const done=new Promise(resolve=>{
      proc.on('error',e=>{problem=e;resolve(-1)});
      proc.on('close',code=>resolve(code));
    });
    try{
      for(let i=0;i<Math.round(seconds*fps);i++){
        if(problem||proc.stdin.destroyed)break;
        paint(ctx,p,i/fps,images);
        const frame=Buffer.from(canvas.data());
        if(!proc.stdin.write(frame))await once(proc.stdin,'drain');
        if(i%(5*fps)===0)process.stderr.write(i/fps+' / '+seconds+' s\n');
      }
    }finally{proc.stdin.end()}
    const status=await done;
    if(problem||status!==0)throw problem||Error('FFmpeg exited '+status);
    fs.writeFileSync(srt,S.subtitles(p),{flag:'wx'});
    process.stdout.write(file+'\n');
  }finally{fs.rmSync(tmp,{force:true,recursive:true})}
}
if(require.main===module)render(...process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={render};
