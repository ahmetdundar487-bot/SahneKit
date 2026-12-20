'use strict';
const path=require('node:path'),fs=require('node:fs');
const SK=require('../engine/project');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
function html(project=SK.sample){
  const seed=JSON.stringify(SK.validate(project)).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
  const parts={
    SEED:seed, STYLE:read('studio/studio.css'),
    SCRIPTS:['engine/project.js','engine/paint.js','engine/audio.js','studio/mp4.js','studio/app.js'].map(read).join('\n;\n')
  };
  return read('studio/template.html').replace(/\/\*(SEED|STYLE|SCRIPTS)\*\//g,(_,slot)=>parts[slot]);
}
module.exports={html};
if(require.main===module){
  const out=path.join(__dirname,'..','dist');
  fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,'SahneKit.html'),html());
}
