#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const meta=require('../manifest.json');
const SK=require('../engine/project.js');
const {html}=require('./bundle.js');
const versions=['2025-11-25','2025-06-18','2025-03-26','2024-11-05'];
const string=(len,desc,min=0)=>({type:'string',maxLength:len,minLength:min,description:desc});
const object=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false});
const settings={
  name:string(70,'Short project name.',1),label:string(36,'Optional series label for every scene.'),
  format:{type:'string',enum:Object.keys(SK.formats)},soundtrack:{type:'string',enum:SK.sounds},
  volume:{type:'number',minimum:0,maximum:1},
  script:string(4000,'Plain script. Use one line per scene, with an optional vertical bar separating title and body.',1)
};
const scene=object({
  title:string(68,'Headline in the language requested by the user.',1),body:string(160,'Optional explanation.'),
  seconds:{type:'number',minimum:2,maximum:12,description:'Scene length, rounded to 0.1 seconds.'},
  style:{type:'string',enum:SK.styles}
},['title']);
const tools=meta.tools.map((m,i)=>({
  ...m,
  inputSchema:i?object({...settings,scenes:{type:'array',items:scene,minItems:1,maxItems:24,description:'Supply either scenes or script. For custom layouts supply scenes.'}}):object(settings,['script']),
  annotations:{readOnlyHint:i===0,destructiveHint:false,idempotentHint:i===0,openWorldHint:false}
}));
function fields(value,schema){
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!Object.hasOwn(schema.properties,k)||value[k]===null)){
    throw Error('Unknown or invalid parameter.');
  }
}
function plan(tool,args) {
  fields(args,tool.inputSchema);
  const {script,scenes,...opts}=args;
  if((script===undefined)===(scenes===undefined))throw Error('Supply exactly one of script or scenes.');
  if(script!==undefined)return SK.fromText(script,opts);
  if(!Array.isArray(scenes))throw Error('A scene list is required.');
  scenes.forEach(s=>fields(s,scene));
  return SK.validate({...opts,scenes});
}
function save(p,root=process.env.SAHNEKIT_DIR){
  if(!root||!path.isAbsolute(root)||!fs.statSync(root).isDirectory())throw Error('Select an existing local output directory in the extension settings.');
  const base=fs.realpathSync(root);
  const contents={'SahneKit.html':html(p),'project.json':JSON.stringify(p,null,2)+'\n','subtitles.srt':SK.subtitles(p)};
  const dir=fs.mkdtempSync(path.join(base,'SahneKit-'));
  for(const [name,bytes] of Object.entries(contents)){
    fs.writeFileSync(path.join(dir,name),bytes,{encoding:'utf8',flag:'wx',mode:0o600});
  }
  // Never return local home paths or file contents to the model.
  return {folder:path.basename(dir),files:Object.keys(contents),seconds:SK.total(p),format:p.format,
    next:'In the configured output folder, open the new subfolder and launch SahneKit.html. Choose Dışa aktar, Videoyu oluştur, then download the MP4 or WebM. The video is not exported until you do this.'};
}
function call(name,args,dir){
  const tool=tools.find(t=>t.name===name);
  if(!tool)throw Error('Unknown tool.');
  const p=plan(tool,args);
  return name==='sahnekit_plan'?{project:p,seconds:SK.total(p),srt:SK.subtitles(p)}:save(p,dir);
}
function dispatch(req,dir){
  const id=req?.id??null;
  const fail=(code,message)=>({jsonrpc:'2.0',id,error:{code,message}});
  const ok=result=>({jsonrpc:'2.0',id,result});
  if(req?.jsonrpc!=='2.0'||typeof req.method!=='string'||(id!==null&&!['string','number'].includes(typeof id)))return fail(-32600,'Invalid request');
  if(!Object.hasOwn(req,'id'))return null;
  switch(req.method){
    case 'initialize':{
      const v=req.params?.protocolVersion;
      return ok({protocolVersion:versions.includes(v)?v:versions[0],capabilities:{tools:{listChanged:false}},
        serverInfo:{name:meta.name,version:meta.version},instructions:'Plan or prepare an editable local video using only text. Never request system paths. For custom timings use scenes. Final video encoding is performed by the user in the editor.'});
    }
    case 'ping':return ok({});
    case 'tools/list':return ok({tools});
    case 'tools/call':{
      if(!tools.some(t=>t.name===req.params?.name))return fail(-32602,'Unknown tool.');
      try{
        const value=call(req.params.name,req.params.arguments,dir);
        return ok({content:[{type:'text',text:JSON.stringify(value)}]});
      }catch(e){
        return ok({isError:true,content:[{type:'text',text:e.code?'Cannot write project. Check the selected directory, free space and file permissions.':e.message}]});
      }
    }
    default:return fail(-32601,'Method not found');
  }
}
function serve(input,output){
  const write=x=>{if(x)output.write(JSON.stringify(x)+'\n')};
  const limit=131072;
  let buf='',discard=false;
  input.setEncoding('utf8');
  input.on('data',part=>{
    const pieces=part.split('\n');
    for(const [i,v] of pieces.entries()){
      if(!discard&&buf.length+v.length>limit){discard=true;buf=''}
      if(!discard)buf+=v;
      if(i===pieces.length-1)break;
      if(discard)write({jsonrpc:'2.0',id:null,error:{code:-32600,message:'Request too large'}});
      else if(buf.trim()){
        try{write(dispatch(JSON.parse(buf)))}
        catch{write({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}})}
      }
      buf='';discard=false;
    }
  });
}
if(require.main===module)serve(process.stdin,process.stdout);
module.exports={tools,plan,call,dispatch,save};
