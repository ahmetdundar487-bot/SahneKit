/* Same validation, timings and subtitles in the browser, CLI and MCP. */
(function (root) {
  'use strict';
  const formats = {'9:16':[1080,1920], '16:9':[1920,1080], '1:1':[1080,1080]};
  const styles = ['dawn','planet','wave','paper'];
  const sounds = ['pulse','calm','off'];
  const sample = {
    version:1, name:'Günün ilk ışığı', format:'9:16', soundtrack:'calm', volume:0.62, label:'GÖKYÜZÜ GÜNLÜĞÜ',
    scenes:[
      {title:'Güneş neden doğar?', body:'Her sabah gördüğümüz bu hareketin sırrı nerede?', style:'dawn', seconds:4},
      {title:'Dünya dönüyor.', body:'Dünya kendi ekseni etrafında döner. Güneş’e bakan yüzü aydınlanır.', style:'planet', seconds:5},
      {title:'Gece biterken', body:'Bulunduğumuz yer Güneş’e doğru döndükçe gökyüzü aydınlanır.', style:'wave', seconds:4.5},
      {title:'Günaydın!', body:'Güneş’i ufukta görmeye başlarız. Yeni bir gün böyle doğar.', style:'dawn', seconds:4.5}
    ]
  };
  function need(ok, msg) {if (!ok) throw new Error(msg)}
  function clean(s,max,allow=true) {
    need(typeof s==='string','Metin alanı eksik veya geçersiz.');
    const v=s.normalize('NFC').replace(/[\u0000-\u001F\u007F]+/g,' ').replace(/\s+/g,' ').trim();
    need(allow||v.length,'Başlık boş kalamaz.');
    need(v.length<=max,'Metin en çok '+max+' karakter olabilir.');
    return v;
  }
  function number(v,lo,hi) {
    need(Number.isFinite(v)&&v>=lo&&v<=hi, 'Değer '+lo+' ile '+hi+' arasında olmalı.');
    return v;
  }
  function oneOf(v,list) {need(list.includes(v),'Desteklenmeyen seçenek.');return v}
  function validate(p, media=false) {
    need(p&&typeof p==='object'&&[1,undefined].includes(p.version),'Bu proje sürümü desteklenmiyor.');
    need(Array.isArray(p.scenes)&&p.scenes.length>0&&p.scenes.length<=24,'1–24 sahne seç.');
    const out={
      version:1, name:clean(p.name??'Yeni video',70,false), format:oneOf(p.format??'9:16',Object.keys(formats)),
      label:clean(p.label??'',36), soundtrack:oneOf(p.soundtrack??'calm',sounds),
      volume:number(p.volume??0.62,0,1),
      scenes:p.scenes.map((s,i)=>{
        need(s&&typeof s==='object','Sahne verisi eksik.');
        const row={title:clean(s.title,68,false), body:clean(s.body??'',160),
          style:oneOf(s.style??styles[i%4],styles),seconds:Math.round(number(s.seconds??4,2,12)*10)/10};
        if (s.image) {
          need(media&&typeof s.image==='string'&&s.image.length<=5500000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(s.image),'Yalnızca gömülü PNG, JPEG ve WebP kullanılabilir.');
          row.image=s.image;
        }
        return row;
      })
    };
    if(p.audio) {
      need(media&&typeof p.audio==='string'&&p.audio.length<=24000000&&/^data:audio\/(?:mpeg|wav|ogg|mp4|webm|x-wav|aac);base64,[a-zA-Z0-9+/]+={0,2}$/.test(p.audio),'Ses dosyası desteklenmiyor.');
      out.audio=p.audio; out.audioName=clean(p.audioName??'Ses dosyası',100);
    }
    need(JSON.stringify(out).length<=45000000,'Proje çok büyük. Birkaç görseli kaldır veya sesi kısalt.');
    return out;
  }
  const ms=s=>Math.round(s.seconds*1000);
  function total(p) {return p.scenes.reduce((a,s)=>a+ms(s),0)/1000}
  function start(p,i) {return p.scenes.slice(0,i).reduce((a,s)=>a+ms(s),0)/1000}
  function locate(p,t) {
    let time=Math.max(0,Math.floor(t*1000+1e-6));
    for (let i=0;i<p.scenes.length;i++){
      const len=ms(p.scenes[i]);
      if(time<len||i===p.scenes.length-1) return {i,t:Math.min(time,len)/1000,progress:Math.min(1,time/len)};
      time-=len;
    }
  }
  function stamp(t) {return new Date(t).toISOString().slice(11,23).replace('.',',')}
  // Break by words before falling back to a Unicode code point boundary.
  function split(text,max) {
    let rest=text.trim(), parts=[];
    while (rest.length>max) {
      let at=rest.lastIndexOf(' ',max);
      if(at<max*0.4) at=max-(/[\ud800-\udbff]/.test(rest[max-1])?1:0);
      parts.push(rest.slice(0,at).trim());rest=rest.slice(at).trim();
    }
    if(rest)parts.push(rest);
    return parts;
  }
  function subtitles(p) {
    let time=0, n=0, out='';
    for(const s of p.scenes){
      const caption=[s.title,s.body].filter(Boolean).join(/[.!?…,]$/.test(s.title)||/^\p{Ll}/u.test(s.body)?' ':' — ').replace(/[<>]/g,c=>c==='<'?'‹':'›');
      let lines=split(caption,40);
      const count=Math.ceil(lines.length/2);
      // Prefer a sentence boundary to an orphaned last word.
      const phrases=caption.split(/(?<=[.!?…])\s+/);
      const cuts=Array.from({length:count},(_,i)=>lines.slice(2*i,2*i+2).join(' '));
      if(count===2) {
        let best=Infinity;
        for(let j=1;j<phrases.length;j++){
          const pair=[phrases.slice(0,j).join(' '),phrases.slice(j).join(' ')];
          const diff=Math.abs(pair[0].length-pair[1].length);
          if(diff<best&&pair.every(item=>split(item,40).length<=2)){best=diff;cuts.splice(0,2,...pair)}
        }
      }
      const length=cuts.reduce((sum,u)=>sum+u.length,0);
      let running=0;
      for(const captionPiece of cuts){
        const a=time+Math.round(ms(s)*running/length);
        running+=captionPiece.length;
        const b=time+Math.round(ms(s)*running/length);
        let rows=split(captionPiece,40);
        if(rows.length===2){
          for(let width=39;width>=Math.ceil(captionPiece.length/2);width--){
            const trial=split(captionPiece,width);
            if(trial.length===2&&Math.abs(trial[0].length-trial[1].length)<Math.abs(rows[0].length-rows[1].length))rows=trial;
          }
        }
        out+=(++n)+'\n'+stamp(a)+' --> '+stamp(b)+'\n'+rows.join('\n')+'\n\n';
      }
      time+=ms(s);
    }
    return out;
  }
  function chooseStyle(text,index) {
    const words=text.toLocaleLowerCase('tr-TR');
    const rules=[
      ['planet',/(?:dünya|gezegen|uzay|yörünge|yıldız|planet|orbit|earth|space)/u],
      ['dawn',/(?:güneş|ufuk|sabah|şafak|gün doğ|dağlar|deniz|manzara|sunrise|sunset|morning|mountain)/u],
      ['wave',/(?:ritim|müzik|dalga|sesler|teknoloji|wave|music|rhythm|sound)/u],
      ['paper',/(?:kağıt|kâğıt|tasarım|resim|sanat|renkler|paper|design|colour|color)/u]
    ];
    for(const [style,pattern] of rules)if(pattern.test(words))return style;
    return styles[index%styles.length];
  }
  function firstPhrase(text){
    // Use a natural break near the headline limit when available.
    const candidates=[...text.matchAll(/(?:[,;:—]|dığında|diğinde|duğunda|düğünde|ken|ınca|ince)\s+/giu)]
      .map(hit=>hit.index+hit[0].trim().length)
      .filter(end=>end>=13&&end<=52&&text.length-end>=9);
    return candidates.length?text.slice(0,candidates.at(-1)):split(text,38)[0];
  }
  function fromText(source,options={}) {
    need(typeof source==='string'&&source.trim()&&source.length<=4000,'1–4000 karakterlik bir metin yaz.');
    const rows=source.trim().replace(/\r\n?/g,'\n').split(/\n+/).map(s=>s.trim()).filter(Boolean);
    const blocks=rows.length===1&&!source.includes('|')?rows[0].split(/(?<=[.!?…])\s+(?=[A-ZÇĞİÖŞÜ0-9“"‘])/u):rows;
    const scenes=[];
    for(const block of blocks){
      const pair=block.indexOf('|'), first=pair>0?block.slice(0,pair).trim():'';
      const text=(pair>0?block.slice(pair+1):block).trim().replace(/\s+/g,' ');
      const chunks=text?split(text,148):[''];
      chunks.forEach((part,k)=>{
        let title=first&&k===0?first:part, body=first&&k===0?part:'';
        if(title.length>55&&!body){
          const cut=firstPhrase(title); body=title.slice(cut.length).trim();title=cut;
        }
        if(!title&&!body)return;
        if(first&&k===0&&title.length>68)throw Error('Çizginin solundaki başlık en çok 68 karakter olabilir.');
        const seconds=Math.min(12,Math.max(3,Math.ceil((title.length+body.length)/7)/2+0.5));
        scenes.push({title,body,seconds,style:chooseStyle(title+' '+body,scenes.length)});
      });
    }
    return validate({...options,scenes});
  }
  function dims(format,size=1080){return formats[format].map(n=>Math.round(n*size/1080/2)*2)}
  const api={sample,formats,styles,sounds,validate,fromText,subtitles,total,start,locate,dims};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.SK=api;
})(globalThis);
