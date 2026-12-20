'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const {call,dispatch,tools}=require('../server');
const meta=require('../manifest.json');
const request=(method,params,id=1)=>({id,jsonrpc:'2.0',method,params});
test('tools match the extension manifest',()=>{
  assert.deepEqual(tools.map(t=>t.name),meta.tools.map(t=>t.name));
  assert.equal(meta.version,require('../package.json').version);
  assert.ok(fs.existsSync(path.join(__dirname,'..',meta.server.entry_point)));
});
test('project planning is pure and does not require a directory',()=>{
  const plan=call('sahnekit_plan',{script:'Örnek | Öğrenciler için kısa ders.'});
  assert.equal(plan.project.scenes[0].title,'Örnek');assert.match(plan.srt,/00:00:00,000/);
});
test('reject file access via model input, conflicting scripts and path parameters',()=>{
  for(const args of [{script:'x',path:'..'},{script:'x',scenes:[{title:'x'}]},
    {scenes:[{title:'x',image:'file:///private'}]},{scenes:[{title:'x',command:'foo'}]},{}]){
    const r=dispatch(request('tools/call',{name:'sahnekit_create',arguments:args}));
    assert.equal(r.result.isError,true);
  }
  assert.throws(()=>call('sahnekit_create',{script:'x'},'relative'));
  assert.equal(dispatch(request('unknown')).error.code,-32601);
});
test('real stdio exchange, isolated output, back-to-back projects, no private paths',t=>{
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'sahnekit-test-'));t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
  const op=request('tools/call',{name:'sahnekit_create',arguments:{name:'../../demo',scenes:[{title:'İstanbul',body:'İlk ışık',style:'wave',seconds:5.3}]}},3);
  const msgs=[request('initialize',{protocolVersion:'2025-06-18'}),{jsonrpc:'2.0',method:'notifications/initialized'},request('tools/list',{},2),op,{...op,id:4},request('ping',{},5)];
  const child=spawnSync(process.execPath,[path.resolve(__dirname,'..','server/index.js')],{
    env:{...process.env,SAHNEKIT_DIR:temp},encoding:'utf8',input:'not JSON\n'+msgs.map(x=>JSON.stringify(x)).join('\n')+'\n'
  });
  assert.equal(child.status,0,child.stderr);
  const out=child.stdout.trim().split('\n').map(s=>JSON.parse(s));assert.equal(out.length,6);
  assert.equal(out[0].error.code,-32700);assert.equal(out[1].result.protocolVersion,'2025-06-18');
  assert.equal(out[2].result.tools.length,2);assert.deepEqual(out[5].result,{});
  const dirs=fs.readdirSync(temp);assert.equal(dirs.length,2);assert.ok(!child.stdout.includes(temp));
  for(const d of dirs){
    assert.match(d,/^SahneKit-/);
    const dir=path.join(temp,d);
    assert.deepEqual(fs.readdirSync(dir).sort(),['SahneKit.html','project.json','subtitles.srt']);
    assert.ok(fs.readFileSync(path.join(dir,'SahneKit.html'),'utf8').includes('İstanbul'));
    assert.ok(fs.readFileSync(path.join(dir,'subtitles.srt'),'utf8').includes('00:00:05,300'));
  }
});
