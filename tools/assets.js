'use strict';
// Produce the icon from the same path the editor uses, plus a contact sheet of real frames.
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const fs=require('node:fs');
const {paint}=require('../engine/paint');
const SK=require('../engine/project');
const logo=createCanvas(256,256);const g=logo.getContext('2d');
g.scale(256/38,256/38);g.fillStyle='#9af3cc';g.beginPath();g.roundRect(0,0,38,38,11);g.fill();
g.fillStyle='#11241e';g.fill(new Path2D('M9 12 18 7l11 6v5L18 12l-9 5zm0 8 11-6 9 5v6l-11 6-9-5v-4l10 5 6-4-6-3-10 5z'));
fs.writeFileSync('icon.png',logo.toBuffer('image/png'));
const shot=createCanvas(1360,600),ctx=shot.getContext('2d');
ctx.fillStyle='#111318';ctx.fillRect(0,0,1360,600);
const p=SK.sample;
for(let i=0;i<4;i++){
  const frame=createCanvas(540,960);
  paint(frame.getContext('2d'),p,SK.start(p,i)+p.scenes[i].seconds*.53);
  ctx.save();ctx.beginPath();ctx.roundRect(14+i*338,14,318,572,12);ctx.clip();
  ctx.drawImage(frame,14+i*338,14,318,572);ctx.restore();
}
fs.mkdirSync('docs',{recursive:true});
fs.writeFileSync('docs/frames.jpg',shot.toBuffer('image/jpeg',92));
