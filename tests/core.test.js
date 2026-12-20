'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../engine/project'),{score}=require('../engine/audio'),{html}=require('../server/bundle');
test('sample and all aspect ratios',()=>{
  assert.deepEqual(S.validate(require('../examples/gun-dogumu.json')),S.sample);
  assert.deepEqual(S.dims('9:16'),[1080,1920]);
  assert.deepEqual(S.dims('16:9',720),[1280,720]);
  assert.deepEqual(S.dims('1:1'),[1080,1080]);
  assert.equal(S.total(S.sample),18);
});
test('boundary frames are unambiguous',()=>{
  assert.equal(S.locate(S.sample,-8).i,0);
  assert.equal(S.locate(S.sample,3.999).i,0);
  assert.equal(S.locate(S.sample,4).i,1);
  assert.equal(S.locate(S.sample,13.5).i,3);
  assert.equal(S.locate(S.sample,19).progress,1);
});
test('Turkish sentences, explicit lines, accents and optional bodies',()=>{
  const p=S.fromText('İlk ışık | Dağların ardında.\nÖğle | Şehir hareketli.\nGece');
  assert.equal(p.scenes.length,3);
  assert.equal(p.scenes[0].title,'İlk ışık');
  assert.equal(p.scenes[1].body,'Şehir hareketli.');
  assert.equal(S.fromText('Güneş doğdu. Çay hazır!').scenes.length,2);
  assert.ok(S.subtitles(p).includes('Dağların'));
});
test('bounds, malformed file references and oversized inputs',()=>{
  for(const p of [{scenes:[]},{scenes:[{title:''}]},{scenes:[{title:'x',image:'file:///private'}]},
    {...S.sample,format:'__proto__'},{...S.sample,volume:Infinity},{...S.sample,version:3},
    {scenes:[{title:'x',seconds:12.9}]},{...S.sample,audio:'https://example.org'}])assert.throws(()=>S.validate(p,true));
  assert.throws(()=>S.fromText('X'.repeat(4001)));
  assert.throws(()=>S.fromText('Test\n'.repeat(25)));
  assert.throws(()=>S.fromText('   '));
});
test('captions have no time gaps or markup and end at duration',()=>{
  const p=S.validate({scenes:Array.from({length:24},()=>({title:'<gün> Gece',body:'Yıldızlar '.repeat(15),seconds:3.7}))});
  const srt=S.subtitles(p),times=[...srt.matchAll(/^([\d:,]+) --> ([\d:,]+)$/gm)];
  assert.ok(times.length>24);assert.doesNotMatch(srt,/<gün>/);
  assert.equal(times[0][1],'00:00:00,000');assert.equal(times.at(-1)[2],'00:01:28,800');
  for(let i=1;i<times.length;i++)assert.equal(times[i-1][2],times[i][1]);
  for(const s of srt.split('\n\n').filter(Boolean)){
    const lines=s.split('\n').slice(2);assert.ok(lines.length<=2&&lines.every(line=>line.length<=40));
  }
});
test('single-file HTML keeps untrusted script text inert',()=>{
  const txt='</script><img src=x onerror=bad()>$&';
  const page=html(S.fromText(txt));
  assert.equal(page.match(/<\/script>/g).length,2);
  assert.equal(JSON.parse(page.match(/type="application\/json">([^<]+)<\/script>/)[1]).scenes[0].title,txt);
  assert.ok(page.includes("connect-src 'none'"));assert.ok(!page.includes('/*SEED*/'));
});
test('synthesized score is deterministic and bounded',()=>{
  const a=score('pulse',1.5,.7);assert.equal(a.length,72000);
  assert.ok(a.some(t=>Math.abs(t)>.1));assert.ok(a.every(t=>Math.abs(t)<=.7));
  assert.deepEqual(a,score('pulse',1.5,.7));assert.ok(score('off',.7,1).every(t=>t===0));
});

test('automatic Turkish scene styling and phrase boundary',()=>{
  const script="Dünya kendi ekseni etrafında döner. Bulunduğumuz yer Güneş'e doğru döndüğünde Güneş'i ufukta görmeye başlarız.";
  const p=S.fromText(script);
  assert.deepEqual(p.scenes.map(s=>s.style),['planet','dawn']);
  assert.equal(p.scenes[1].title,"Bulunduğumuz yer Güneş'e doğru döndüğünde");
  assert.equal(p.scenes[1].body,"Güneş'i ufukta görmeye başlarız.");
});
