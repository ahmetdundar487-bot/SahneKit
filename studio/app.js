(function(){
'use strict';
const $=id=>document.getElementById(id);
const styleNames=['Ufuk','Küre','Dalga','Kâğıt'];
const barColors={dawn:'#864738',planet:'#305988',wave:'#23685d',paper:'#8c4735'};
let project=SK.validate(JSON.parse($('seed').textContent),true),index=0,now=0,media=[],undo=[],dirty=false;
let playing=false,raf=0,epoch=0,ctx,source,audioCache,controller,readyURL='',timer,playingAt=-1,opening=false;
const selected=()=>project.scenes[index];
const number=i=>String(i+1).padStart(2,'0');
const clock=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
const filename=()=>project.name.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').slice(0,60)||'SahneKit';
const message=e=>e?.message||String(e);
function toast(s){clearTimeout(timer);$('toast').textContent=s;$('toast').hidden=false;timer=setTimeout(()=>{$('toast').hidden=true},4300)}
function node(tag,text){const a=document.createElement(tag);if(text!=null)a.textContent=text;return a}
function check(){
  const clean=SK.validate(project,true);
  if(media.some(m=>m===false))throw Error('Görseller yüklenirken bekle.');
  return clean;
}
function download(blob,name){
  const a=node('a');a.download=name;a.href=URL.createObjectURL(blob);
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
function snap(){
  undo.push({project:{...project,scenes:project.scenes.map(s=>({...s}))},index,media:media.slice()});
  if(undo.length>12)undo.shift();$('undoBtn').disabled=false;
}
function change(){dirty=true;audioCache=null}
function imgFrom(data){
  return new Promise((resolve,reject)=>{
    const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Görsel açılamadı.'));im.src=data;
  });
}
function read(file,asText=false){
  return new Promise((resolve,reject)=>{
    const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Dosya okunamadı.'));
    if(asText)r.readAsText(file);else r.readAsDataURL(file);
  });
}
function sizeCanvas(canvas,format,short){
  const [w,h]=SK.dims(format,short);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
}
function paint(canvas,t,data=project,imgs=media){paintFrame(canvas.getContext('2d'),data,t,imgs)}
function thumb(i){
  const tile=$('list').children[i];if(!tile)return;
  const scene=project.scenes[i];
  tile.querySelector('strong').textContent=scene.title||'Başlıksız';
  tile.querySelector('small:last-child').textContent=String(scene.seconds).replace('.',',')+' sn';
  const cv=tile.querySelector('canvas');sizeCanvas(cv,project.format,110);
  paint(cv,SK.start(project,i)+scene.seconds*.45);
}
function list(){
  $('list').replaceChildren();$('timeline').replaceChildren();
  project.scenes.forEach((s,i)=>{
    const btn=node('button'),box=node('div'),cv=node('canvas');
    btn.className='scene';btn.onclick=()=>choose(i);
    box.append(node('small','SAHNE '+number(i)),node('strong'),node('small'));
    btn.append(cv,box);$('list').append(btn);thumb(i);
    const bar=node('span',number(i));bar.style.background=barColors[s.style];bar.style.flex=s.seconds+' 0 0';$('timeline').append(bar);
  });
  $('count').textContent=project.scenes.length;
  $('seek').max=SK.total(project);$('duration').textContent=clock(SK.total(project));
  $('add').disabled=$('copyBtn').disabled=project.scenes.length>=24;
  $('remove').disabled=project.scenes.length===1;
}
function config(){
  const s=selected();
  [...$('list').children].forEach((b,i)=>b.setAttribute('aria-current',String(index===i)));
  $('sceneNo').textContent='Sahne '+number(index);
  $('earlier').disabled=index===0;$('later').disabled=index===project.scenes.length-1;
  for(const k of ['title','body','seconds'])$(k).value=s[k];
  $('project').value=project.name;$('label').value=project.label;
  for(const btn of $('swatches').children)btn.setAttribute('aria-pressed',String(!s.image&&btn.dataset.style===s.style));
  for(const btn of $('formats').children)btn.setAttribute('aria-pressed',String(btn.dataset.ratio===project.format));
  $('imageLabel').textContent=s.image?'Fotoğrafı değiştir':'Fotoğraf ekle';$('clearImage').hidden=!s.image;
  $('dimensions').textContent=SK.dims(project.format).join(' × ');
  $('volume').value=Math.round(project.volume*100);$('percent').textContent=$('volume').value+'%';
  $('audioInfo').hidden=!project.audio;
  if(project.audio&&!$('customAudio')){
    const op=node('option','Kendi sesim');op.value='custom';op.id='customAudio';$('sound').append(op);
  }else if(!project.audio)$('customAudio')?.remove();
  $('audioName').textContent=project.audioName||'';
  $('sound').value=project.audio&&project.soundtrack!=='off'?'custom':project.soundtrack;
  $('volume').disabled=project.soundtrack==='off';
}
function show(t=now){
  const length=SK.total(project);
  now=Math.min(Math.max(t,0),length);
  sizeCanvas($('screen'),project.format,720);
  paint($('screen'),now);
  $('seek').value=now;$('current').textContent=clock(now);
  const i=SK.locate(project,now).i;
  $('playScene').textContent=number(i)+' / '+String(project.scenes.length).padStart(2,'0');
  if(playingAt!==i){
    [...$('timeline').children].forEach((b,j)=>b.style.opacity=j===i?'1':'.63');playingAt=i;
  }
}
function refresh(t=SK.start(project,index)+Math.min(.95,selected().seconds*.45)){
  playingAt=-1;list();config();show(t);
}
function choose(i){
  stop();index=Math.max(0,Math.min(project.scenes.length-1,i));config();
  show(SK.start(project,index)+Math.min(.9,selected().seconds*.43));
  const box=$('list'),tile=box.children[index];
  const a=box.getBoundingClientRect(),b=tile.getBoundingClientRect();
  if(b.left<a.left||b.right>a.right)box.scrollLeft+=b.left-a.left;
  if(b.top<a.top||b.bottom>a.bottom)box.scrollTop+=b.top-a.top;
}
function edit(run){
  stop();snap();run();change();refresh();choose(index);
}
function move(d){
  if(index+d<0||index+d>=project.scenes.length)return;
  edit(()=>{for(const arr of [project.scenes,media])arr.splice(index+d,0,arr.splice(index,1)[0]);index+=d});
}
$('undoBtn').onclick=()=>{
  const old=undo.pop();if(!old)return;stop();project=old.project;media=old.media;index=old.index;
  $('undoBtn').disabled=!undo.length;change();refresh();
};
$('add').onclick=()=>edit(()=>{
  project.scenes.splice(index+1,0,{title:'Yeni sahne',body:'',style:SK.styles[(index+1)%4],seconds:4});
  media.splice(index+1,0,null);index++;
});
$('copyBtn').onclick=()=>edit(()=>{
  project.scenes.splice(index+1,0,{...selected()});media.splice(index+1,0,media[index]);index++;
});
$('remove').onclick=()=>edit(()=>{
  project.scenes.splice(index,1);media.splice(index,1);index=Math.min(index,project.scenes.length-1);
});
$('earlier').onclick=()=>move(-1);$('later').onclick=()=>move(1);
for(const k of ['title','body','label','project']){
  $(k).onfocus=()=>{stop();snap()};
  $(k).oninput=()=>{
    const value=$(k).value.replace(/\s+/g,' ');
    if(k==='label')project.label=value;
    else if(k==='project')project.name=value;
    else selected()[k]=value;
    dirty=true;thumb(index);show(SK.start(project,index)+.95);
  };
  $(k).onchange=()=>{if(k==='label')list()};
}
$('seconds').onchange=()=>{
  const v=+$('seconds').value;
  if(!Number.isFinite(v)||v<2||v>12){$('seconds').value=selected().seconds;toast('Süre 2–12 saniye olmalı.');return}
  edit(()=>{selected().seconds=Math.round(v*10)/10});
};
for(const btn of $('formats').children)btn.onclick=()=>edit(()=>{project.format=btn.dataset.ratio});
SK.styles.forEach((style,i)=>{
  const btn=node('button'),cv=node('canvas');btn.dataset.style=style;
  const miniature={...SK.sample,label:'',format:'1:1',scenes:[{style,title:'',body:'',seconds:4}]};
  cv.width=cv.height=144;paint(cv,1.8,miniature,[]);
  btn.append(cv,node('span',styleNames[i]));$('swatches').append(btn);
  btn.onclick=()=>edit(()=>{delete selected().image;media[index]=null;selected().style=style});
});
$('imageBtn').onclick=()=>$('photo').click();
$('clearImage').onclick=()=>edit(()=>{delete selected().image;media[index]=null});
$('photo').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;const target=selected();stop();
  try{
    if(f.size>20*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error('En fazla 20 MB boyutunda PNG, JPEG veya WebP seç.');
    const im=await imgFrom(await read(f));const k=Math.min(1,2160/Math.max(im.width,im.height));
    const cv=node('canvas');cv.width=Math.max(1,Math.round(k*im.width));cv.height=Math.max(1,Math.round(k*im.height));
    const cc=cv.getContext('2d');cc.fillStyle='#10121a';cc.fillRect(0,0,cv.width,cv.height);cc.drawImage(im,0,0,cv.width,cv.height);
    const data=cv.toDataURL('image/jpeg',.89),pic=await imgFrom(data);
    if(target!==selected())return;
    SK.validate({...project,scenes:project.scenes.map(s=>s===target?{...s,image:data}:s)},true);
    edit(()=>{selected().image=data;media[index]=pic});
  }catch(err){toast(message(err))}
};
$('write').onclick=()=>{
  stop();$('scriptDlg').showModal();plan();$('scriptText').focus();
};
function plan(){
  let p;
  try{
    p=SK.fromText($('scriptText').value,{name:project.name||'Yeni video',format:project.format,label:project.label,soundtrack:project.soundtrack,volume:project.volume});
    if(project.name===SK.sample.name)p.name=p.scenes[0].title;
    if(project.label===SK.sample.label)p.label='';
    $('planInfo').textContent=p.scenes.length+' sahne · '+SK.total(p)+' sn. Mevcut sahnelerin yerini alır. Geri alabilirsin.';
  }catch(err){$('planInfo').textContent=message(err)}
  $('generate').disabled=!p;return p;
}
$('scriptText').oninput=plan;
$('generate').onclick=()=>{
  const p=plan();if(!p)return;
  edit(()=>{project={...p,...(project.audio?{audio:project.audio,audioName:project.audioName}:{})};index=0;media=p.scenes.map(()=>null)});
  $('scriptDlg').close();
};
$('openBtn').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f||opening)return;stop();opening=true;
  try{
    if(f.size>48000000)throw Error('Proje 48 MB sınırını aşıyor.');
    const p=SK.validate(JSON.parse(await read(f,true)),true),imgs=[];
    for(const s of p.scenes)imgs.push(s.image?await imgFrom(s.image):null);
    edit(()=>{project=p;media=imgs;index=0});dirty=false;toast('Proje açıldı.');
  }catch(err){toast(message(err))}finally{opening=false}
};
$('saveBtn').onclick=()=>{
  try{download(new Blob([JSON.stringify(check(),null,2)],{type:'application/json'}),filename()+'.json');dirty=false;toast('Proje dosyası indirmeye hazır.')}
  catch(e){toast(message(e))}
};
function audioContext(){return ctx||(ctx=new (window.AudioContext||window.webkitAudioContext)({sampleRate:48000}))}
function decode(data){
  const bin=atob(data.split(',')[1]),arr=new Uint8Array(bin.length);for(let i=0;i<arr.length;i++)arr[i]=bin.charCodeAt(i);
  return audioContext().decodeAudioData(arr.buffer);
}
$('musicBtn').onclick=()=>$('audioFile').click();
$('audioFile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;stop();
  try{
    if(f.size>16*1024*1024)throw Error('Ses dosyası en fazla 16 MB olabilir.');
    let data=await read(f);const ext=f.name.split('.').pop().toLowerCase();
    const type={wav:'wav',mp3:'mpeg',aac:'aac',m4a:'mp4',ogg:'ogg',webm:'webm'}[ext];
    if(!type)throw Error('MP3, WAV, M4A, AAC, WebM veya OGG seç.');
    data='data:audio/'+type+';base64,'+data.split(',')[1];
    const audio=await decode(data);
    if(audio.duration>600)throw Error('Ses en fazla 10 dakika olabilir.');
    const updated=SK.validate({...project,audio:data,audioName:f.name.slice(0,99),soundtrack:'calm'},true);
    edit(()=>{project=updated});toast('Ses eklendi. Video süresini aşan bölüm kırpılır.');
  }catch(err){toast(message(err))}
};
function clearMusic(){delete project.audio;delete project.audioName}
$('clearMusic').onclick=()=>edit(clearMusic);
$('sound').onchange=()=>{
  const value=$('sound').value;
  edit(()=>{if(value!=='off'&&value!=='custom')clearMusic();project.soundtrack=value==='custom'?'calm':value});
};
$('volume').oninput=()=>{stop();project.volume=+$('volume').value/100;change();$('percent').textContent=$('volume').value+'%'};
async function soundtrack(){
  if(project.soundtrack==='off'||!project.volume)return null;
  if(audioCache)return audioCache;
  const p=project,seconds=SK.total(p);
  if(!p.audio)return audioCache=SKAudio.score(p.soundtrack,seconds,p.volume);
  const audio=await decode(p.audio),pcm=new Float32Array(Math.round(seconds*48000));
  for(let channel=0;channel<audio.numberOfChannels;channel++){
    const samples=audio.getChannelData(channel);
    for(let i=0;i<pcm.length;i++){
      const j=Math.floor(i*audio.sampleRate/48000);
      if(j>=samples.length)break;
      pcm[i]+=samples[j]*p.volume/audio.numberOfChannels*Math.min(1,(pcm.length-i)/12000);
    }
  }
  if(p===project)audioCache=pcm;
  return pcm;
}
function playAudio(pcm,offset,dest){
  if(!pcm)return;
  const audio=audioContext(),buf=audio.createBuffer(1,pcm.length,48000);
  buf.copyToChannel(pcm,0);source=audio.createBufferSource();source.buffer=buf;source.connect(dest||audio.destination);source.start(0,offset);
}
function silence(){if(source){try{source.stop()}catch{}source.disconnect();source=null}}
function stop(){
  epoch++;cancelAnimationFrame(raf);silence();playing=false;$('playIcon').setAttribute('href','#play');$('playBtn').setAttribute('aria-label','Oynat');
}
async function toggle(){
  if(playing){stop();const i=SK.locate(project,now).i;if(index!==i){index=i;config()}return}
  const token=++epoch;playing=true;
  $('playIcon').setAttribute('href','#pause');$('playBtn').setAttribute('aria-label','Duraklat');
  if(now>=SK.total(project)-.1)now=0;
  if(Math.abs(now-SK.start(project,index)-.95)<.01||Math.abs(now-SK.start(project,index)-.9)<.01)now=SK.start(project,index);
  try{
    if(project.soundtrack!=='off'&&project.volume){await audioContext().resume();const pcm=await soundtrack();if(token!==epoch)return;playAudio(pcm,now)}
    const zero=performance.now()-now*1000;
    const tick=stamp=>{
      if(token!==epoch)return;
      const t=(stamp-zero)/1000;
      if(t>=SK.total(project)){stop();index=0;config();show(0);return}
      show(t);raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);
  }catch(e){stop();toast('Ses açılamadı. Sessiz seçeneğini dene.')}
}
$('playBtn').onclick=toggle;$('screen').onclick=toggle;
$('prev').onclick=()=>choose(SK.locate(project,now).i-1);
$('nextBtn').onclick=()=>choose(SK.locate(project,now).i+1);
$('seek').oninput=()=>{stop();show(+$('seek').value);index=SK.locate(project,now).i;config()};
window.addEventListener('keydown',e=>{
  if(e.code==='Space'&&!e.repeat&&!document.querySelector('dialog[open]')&&!e.target.closest('input,select,textarea,button,a')){e.preventDefault();toggle()}
});
window.addEventListener('beforeunload',e=>{if(dirty||controller){e.preventDefault();e.returnValue=''}});
for(const b of document.querySelectorAll('.dismiss'))b.onclick=()=>b.closest('dialog').close();
function resetLink(){
  if(readyURL)URL.revokeObjectURL(readyURL);readyURL='';$('ready').hidden=true;$('ready').removeAttribute('href');
}
$('exportBtn').onclick=()=>{
  stop();
  try{
    check();resetLink();$('exportStatus').textContent='';$('progress').hidden=true;
    $('exportInfo').textContent=project.name+' · '+project.format+' · '+SK.total(project)+' sn';
    $('exportDlg').showModal();
  }catch(err){toast(message(err))}
};
$('srtBtn').onclick=()=>download(new Blob([SK.subtitles(check())],{type:'text/plain;charset=utf-8'}),filename()+'.srt');
$('exportDlg').oncancel=e=>{if(controller){e.preventDefault();controller.abort()}};
$('cancelExport').onclick=()=>controller?.abort();
function busyExport(yes){
  $('make').disabled=$('quality').disabled=$('exportDlg').querySelector('.dismiss').disabled=yes;
  $('cancelExport').hidden=!yes;$('progress').hidden=!yes;
}
async function realTime(canvas,draw,len,pcm,signal,progress){
  if(!window.MediaRecorder||!canvas.captureStream)throw Error('Güncel bir masaüstü Chrome veya Edge sürümü gerekli.');
  const options=pcm?['video/mp4;codecs=avc1.420028,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4']:['video/mp4;codecs=avc1.420028','video/webm;codecs=vp9','video/webm','video/mp4'];
  const mimeType=options.find(m=>MediaRecorder.isTypeSupported(m));
  if(!mimeType)throw Error('Tarayıcı video kaydını desteklemiyor.');
  const stream=canvas.captureStream(30),parts=[];let dest,animation;
  try{
    if(pcm){
      dest=audioContext().createMediaStreamDestination();stream.addTrack(dest.stream.getAudioTracks()[0]);
    }
    const rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:8000000});
    const done=new Promise((resolve,reject)=>{
      rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
      rec.onstop=()=>resolve(new Blob(parts,{type:mimeType.split(';')[0]}));
      rec.onerror=e=>reject(e.error||Error('Kayıt başarısız.'));
    });
    const end=()=>{if(rec.state!=='inactive')rec.stop()};
    signal.addEventListener('abort',end,{once:true});
    draw(0);rec.start(1000);playAudio(pcm,0,dest);
    const zero=performance.now();
    function step(stamp){
      const t=Math.max(0,(stamp-zero)/1000);
      if(signal.aborted||t>=len||document.hidden){end();return}
      draw(t);progress(t/len);animation=requestAnimationFrame(step);
    }
    animation=requestAnimationFrame(step);
    const blob=await done;
    if(signal.aborted||document.hidden||!blob.size)throw Error('Kayıt tamamlanmadı. Sekmeyi açık tut.');
    return blob;
  }finally{cancelAnimationFrame(animation);silence();stream.getTracks().forEach(t=>t.stop())}
}
$('make').onclick=async()=>{
  if(controller)return;
  stop();resetLink();controller=new AbortController();const {signal}=controller;
  busyExport(true);
  const state=$('exportStatus'),progress=f=>{$('progress').value=f;state.textContent='Video hazırlanıyor · %'+Math.floor(100*f)};
  try{
    progress(0);
    const p=check(),seconds=SK.total(p);
    if(p.soundtrack!=='off'&&p.volume)await audioContext().resume();
    const pcm=await soundtrack();
    const cv=node('canvas');sizeCanvas(cv,p.format,+$('quality').value);
    const draw=t=>paint(cv,t,p,media);
    let blob;
    try{blob=await SKMP4.encode(cv,Math.round(seconds*30),draw,pcm,progress,signal)}
    catch(err){if(signal.aborted)throw err}
    if(signal.aborted)throw Error('Dışa aktarma iptal edildi.');
    if(!blob)blob=await realTime(cv,draw,seconds,pcm,signal,progress);
    if(signal.aborted)throw Error('Dışa aktarma iptal edildi.');
    const ext=blob.type.includes('mp4')?'mp4':'webm';
    readyURL=URL.createObjectURL(blob);
    const link=$('ready');link.href=readyURL;link.download=filename()+'.'+ext;link.hidden=false;
    link.textContent=ext.toUpperCase()+' indir · '+(blob.size/1048576).toFixed(1)+' MB';
    state.textContent='Hazır · '+cv.width+' × '+cv.height+' · '+seconds+' sn';
  }catch(err){state.textContent=signal.aborted?'İptal edildi.':message(err)}
  finally{controller=null;busyExport(false)}
};
media=project.scenes.map(()=>null);refresh();
if(location.hash==='#anadolu'&&window.opener){
  const onAnswer=e=>{
    if(e.origin!==location.origin||e.source!==window.opener||e.data?.type!=='sahnekit-answer')return;
    window.removeEventListener('message',onAnswer);
    $('scriptText').value=String(e.data.text||'').slice(0,4000);$('write').click();
    if(String(e.data.text||'').length>4000)$('planInfo').textContent='Yanıtın ilk 4.000 karakteri alındı. Metni kısaltarak devam edebilirsin.';
    window.opener=null;
  };
  window.addEventListener('message',onAnswer);window.opener.postMessage({type:'sahnekit-ready'},location.origin);
}
})();
