/* Small ISO BMFF writer for sequential AVC (without B frames) + optional AAC-LC.
   One contiguous chunk per track. The moov index precedes the media data. */
(function(root){
'use strict';
const raw=(...a)=>Uint8Array.from(a);
const u16=n=>raw(n>>>8,n), u32=n=>raw(n>>>24,n>>>16,n>>>8,n);
const str=s=>Uint8Array.from(s,c=>c.charCodeAt(0)),empty=n=>new Uint8Array(n);
const cat=(...parts)=>{
  const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));
  let at=0;for(const v of parts){out.set(v,at);at+=v.length}return out;
};
const box=(type,...payload)=>cat(u32(8+payload.reduce((n,p)=>n+p.length,0)),str(type),...payload);
const full=(type,flags,...args)=>box(type,u32(flags),...args);
const matrix=cat(u32(65536),empty(12),u32(65536),empty(12),u32(1073741824));
const desc=(tag,...items)=>{const bytes=cat(...items);return cat(raw(tag,bytes.length),bytes)};
function esds(cfg){
  const a=desc(5,cfg);
  const d=desc(4,raw(0x40,0x15,0,16,0),u32(160000),u32(128000),a);
  return full('esds',0,desc(3,u16(2),raw(0),d,desc(6,raw(2))));
}
function track(t,id,offset,movieMs) {
  const v=id===1,w=t.width||0,h=t.height||0;
  const n=t.samples.length,scale=v?t.fps:48000,delta=v?1:1024;
  const tkhd=full('tkhd',7,empty(8),u32(id),u32(0),u32(movieMs),empty(12),
    u16(v?0:256),u16(0),matrix,u32(w*65536),u32(h*65536));
  const mdhd=full('mdhd',0,empty(8),u32(scale),u32(n*delta),u16(0x55c4),u16(0));
  const hdlr=full('hdlr',0,empty(4),str(v?'vide':'soun'),empty(12),str(v?'Video\0':'Audio\0'));
  const media=v?full('vmhd',1,empty(8)):full('smhd',0,empty(4));
  const dinf=box('dinf',full('dref',0,u32(1),full('url ',1)));
  const entry=cat(empty(6),u16(1));
  const config=v?box('avc1',entry,empty(16),u16(w),u16(h),u32(0x480000),u32(0x480000),empty(4),u16(1),
    empty(32),u16(24),u16(65535),box('avcC',t.config)):
    box('mp4a',entry,empty(8),u16(1),u16(16),empty(4),u32(48000*65536),esds(t.config));
  const keys=v?full('stss',0,u32(t.keys.length),...t.keys.map(u32)):empty(0);
  const stbl=box('stbl',full('stsd',0,u32(1),config),
    full('stts',0,u32(1),u32(n),u32(delta)),keys,
    full('stsc',0,u32(1),u32(1),u32(n),u32(1)),
    full('stsz',0,empty(4),u32(n),...t.samples.map(b=>u32(b.byteLength))),
    full('stco',0,u32(1),u32(offset)));
  return box('trak',tkhd,box('mdia',mdhd,hdlr,box('minf',media,dinf,stbl)));
}
function mux(video,audio){
  if(!video.config?.length||!video.keys?.length||!video.samples.length||(audio&&(!audio.config?.length||!audio.samples.length)))
    throw Error('Eksik ses veya video paketi.');
  const len=t=>t?t.samples.reduce((n,s)=>n+s.byteLength,0):0;
  const vsize=len(video),size=vsize+len(audio)+8;
  if(size>1_500_000_000)throw Error('Daha kısa bir video oluştur.');
  const ms=Math.round(1000*video.samples.length/video.fps);
  const ftyp=box('ftyp',str('isom'),u32(512),str('isomiso2avc1mp41'));
  const head=full('mvhd',0,empty(8),u32(1000),u32(ms),u32(65536),u16(256),empty(10),matrix,empty(24),u32(3));
  const movie=offset=>box('moov',head,track(video,1,offset,ms),audio?track(audio,2,offset+vsize,ms):empty(0));
  const moov=movie(ftyp.length+movie(0).length+8);
  return new Blob([ftyp,moov,u32(size),str('mdat'),...video.samples,...(audio?.samples||[])],{type:'video/mp4'});
}
const wait=()=>new Promise(r=>setTimeout(r,0));
async function encode(canvas,frames,draw,pcm,onProgress,signal) {
  const fps=30,{width,height}=canvas;
  const vc={codec:'avc1.420028',width,height,framerate:fps,bitrate:Math.min(width,height)>=1080?9000000:5200000,
    latencyMode:'realtime',avc:{format:'avc'}};
  const ac={codec:'mp4a.40.2',numberOfChannels:1,sampleRate:48000,bitrate:128000};
  if(!root.VideoEncoder||!root.VideoFrame||!(await VideoEncoder.isConfigSupported(vc)).supported||
    (pcm&&(!root.AudioEncoder||!root.AudioData||!(await AudioEncoder.isConfigSupported(ac)).supported)))return null;
  let error,ve,ae;
  const v={width,height,fps,samples:[],keys:[]},a=pcm?{samples:[],config:raw(0x11,0x88)}:null;
  const options=t=>({error:e=>{error=e},output:(chunk,meta)=>{
    if(meta.decoderConfig?.description)t.config=new Uint8Array(meta.decoderConfig.description).slice();
    if(t===v&&chunk.timestamp<=(t.last??-1)){error=Error('Sıralı olmayan video kareleri.');return}
    t.last=chunk.timestamp;
    const bytes=new Uint8Array(chunk.byteLength);chunk.copyTo(bytes);t.samples.push(bytes);
    if(t===v&&chunk.type==='key')t.keys.push(t.samples.length);
  }});
  function check(){if(signal.aborted)throw Error('Dışa aktarma iptal edildi.');if(error)throw error}
  try{
    if(a){
      ae=new AudioEncoder(options(a));ae.configure(ac);
      for(let i=0;i<pcm.length;i+=1024){
        check();
        const data=pcm.subarray(i,i+1024);
        const block=new AudioData({format:'f32',sampleRate:48000,numberOfFrames:data.length,numberOfChannels:1,timestamp:Math.round(1e6*i/48000),data});
        ae.encode(block);block.close();
        if(ae.encodeQueueSize>100)await ae.flush();
      }
      await ae.flush();check();
    }
    ve=new VideoEncoder(options(v));ve.configure(vc);
    for(let i=0;i<frames;i++){
      check();draw(i/fps);
      const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});
      try{ve.encode(frame,{keyFrame:i%60===0})}finally{frame.close()}
      if(i%4===0){onProgress((i+1)/frames);await wait()}
      if(ve.encodeQueueSize>8)await ve.flush();
    }
    await ve.flush();check();
    if(v.samples.length!==frames)throw Error('Tarayıcı bazı kareleri atladı.');
    return mux(v,a);
  }finally{for(const coder of [ve,ae])if(coder&&coder.state!=='closed')coder.close()}
}
if(typeof module!=='undefined'&&module.exports)module.exports={mux,encode};
else root.SKMP4={mux,encode};
})(globalThis);
