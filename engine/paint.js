/* Procedural scenes. A frame is a function of project time, never wall time. */
(function(root){
'use strict';
const SK=typeof module!=='undefined'&&module.exports?require('./project.js'):root.SK;
const {sin,cos,PI,abs,pow,floor,max,min}=Math, TAU=2*PI;
const clamp=t=>max(0,min(1,t)),ease=x=>1-pow(1-clamp(x),4);
const colors={dawn:'#ffb36a',planet:'#addefe',wave:'#91f5da',paper:'#fdd5ac'};
const font='"Inter", "Segoe UI", "Liberation Sans", Arial, sans-serif';
function rng(seed){return ()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)}
function rect(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
function circle(c,color,x,y,r){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()}
function gradient(c,h,stops,y=0){
  const g=c.createLinearGradient(0,y,0,h);
  for(const [p,col] of stops)g.addColorStop(p,col);
  return g;
}
function glow(c,x,y,r,light,middle,end){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,light);g.addColorStop(0.43,middle);g.addColorStop(1,end);
  rect(c,g,x-r,y-r,2*r,2*r);
}
function line(c,color,width,x1,y1,x2,y2){
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function stars(c,w,h,t,seed,count,opacity=1){
  const rand=rng(seed);
  for(let j=0;j<count;j++){
    const x=(rand()*w+t*(0.7+j%3))%w,y=rand()*h,r=(rand()**5*1.9+.35);
    c.globalAlpha=opacity*(0.25+0.7*(.5+.5*sin(t*1.7+j*4)));
    circle(c,'#fffbf3',x,y,r);
    if(j%51===0){
      line(c,'#dbf6ff',1,x-5,y,x+5,y);line(c,'#ffffff',1,x,y-6,x,y+6);
    }
  }
  c.globalAlpha=1;
}
function hill(x,l,seed){
  return sin(x*.008+seed)*.46+sin(x*.015-l*6)*.29+cos(x*.026+seed)*.14+cos(.051*x+l)*.058+cos(.13*x+l)*.03+sin(x*.288)*.014;
}
function mountain(c,w,h,l,p,col,seed,baseline,amp,near){
  const rand=rng(128+l);
  c.beginPath();c.moveTo(-20,h);
  for(let x=-20;x<=w+20;x+=3){
    const q=x+(p-.5)*(18+10*l);
    const edge=abs(q/w-(.64+sin(seed)*.05));
    const y=baseline+amp*(hill(q,l,seed)*.54-edge*.48+Math.exp(-edge*11)*.24);
    c.lineTo(x,y);
    if(near&&rand()>.33){
      const k=(3+rand()**2*44)*min(1,edge*3.4);
      c.lineTo(x+1,y-k*.7);c.lineTo(x+2,y-k);c.lineTo(x+5,y);
    }
  }
  c.lineTo(w+20,h);c.closePath();c.fillStyle=col;c.fill();
}
function dawn(c,w,h,t,p,idx){
  const vertical=h>w, seed=idx+9, sx=(vertical?.63:.713)*w+sin(idx)*35, base=h*(vertical?.443:.56);
  const sy=base-h*(.052+.104*p), R=(vertical?133:139)+p*8,water=base+54,rand=rng(seed*15);
  rect(c,gradient(c,h,[[0,'#111d3d'],[.17,'#5b4d70'],[.33,'#dc776e'],[.51,'#ffbb68'],[.72,'#935679'],[1,'#18203a']]),0,0,w,h);
  stars(c,w,h*.28,t,133,130,.7);
  glow(c,sx,sy,h*.61,'#fff3a8','#ff9f4b97','#fc5c2400');
  for(let i=0;i<28;i++){
    const y=rand()*sy, x=(rand()*1.2-.2)*w+t*(1+rand()*6),a=rand()*160+55;
    const g=c.createLinearGradient(x-a,y,x+a,y);
    g.addColorStop(0,'#ffcda000');g.addColorStop(.5,'#ffd9a424');g.addColorStop(1,'#ffd9a000');
    c.fillStyle=g;c.beginPath();c.ellipse(x,y,a,rand()**2*14+1,-.06,0,TAU);c.fill();
  }
  glow(c,sx,sy,R*1.95,'#fffed4','#ffe57dbb','#ffd36a00');
  circle(c,gradient(c,sy+R,[[0,'#ffffed'],[1,'#ffde83']],sy-R),sx,sy,R);
  ['#d5735c','#ad575c','#803f55','#472c49'].forEach((col,l)=>{
    mountain(c,w,h,l,p,col,seed+l*50,base-94+42*l,136+l*7,false);
  });
  rect(c,gradient(c,h,[[0,'#ec9470'],[.31,'#844567'],[1,'#171d3b']],water),0,water,w,h-water);
  for(let i=0;i<470;i++){
    const u=rand()**1.45,y=water+u*(h-water), x=rand()*w+sin(t*1.5+u*440)*8;
    const shining=abs(x-sx)<(rand()**2*215+12)*(1+.8*u);
    c.globalAlpha=(.17+rand()*.68)*(1-u);
    rect(c,shining?'#fff8bc':'#673e64',x,y,rand()*(40+u*150)+3,1+u*4.5);
  }
  c.globalAlpha=1;
  // Two foreground headlands with trees, framing the reflection.
  for(const side of [0,1]){
    c.save();if(side){c.translate(w,0);c.scale(-1,1)}
    const span=(side?.229:.485)*w-(p*.025*w);
    c.beginPath();c.moveTo(-10,h);
    for(let x=-10;x<=span;x+=3){
      const z=x/span, y=water+214-(1-z)*(side?330:369)+hill(x+15*p,3,4+side)*67;
      const k=(rand()**2*64+6)*(1-z);
      c.lineTo(x,y);c.lineTo(x+1,y-k);c.lineTo(x+4,y);
    }
    c.lineTo(span+80,water+240);c.lineTo(-10,water+297);
    c.closePath();c.fillStyle=side?'#39263f':'#2a2039';c.fill();c.restore();
  }
  mountain(c,w,h,6,p,'#0e162a',seed+6,water+h*.35,h*.25,true);
  for(let i=0;i<6;i++){
    const x=w*(.09+.16*p)+i*34+10*sin(i),y=h*(vertical?.292:.235)+30*cos(i*1.3)-p*50;
    const b=9+4*sin(i+2),d=sin(5*t+i*.86)*b*.56;
    c.beginPath();c.moveTo(x-b,y-d);c.quadraticCurveTo(x-b*.38,y-d-3,x,y);
    c.quadraticCurveTo(x+b*.45,y-d-4,x+b,y-d-3);c.strokeStyle='#3e2b40';c.lineWidth=2.6;c.stroke();
  }
}
function planet(c,w,h,t,p){
  rect(c,gradient(c,h,[[0,'#080e29'],[.5,'#0c2045'],[1,'#14132c']]),0,0,w,h);
  const x=w*(h>w?.59:.735),y=h*(h>w?.31:.418),r=(h>w?335:365)*(1+p*.1);
  glow(c,x+r*.58,y-r*.3,1.85*r,'#3d90ce','#1c4e8f99','#0d195700');
  stars(c,w,h,t,40,470);
  c.save();c.translate(x,y);c.rotate(-.29);c.scale(r,r);
  glow(c,0,0,1.34,'#498fff','#4385ffaa','#498fff00');
  c.beginPath();c.arc(0,0,1,0,TAU);c.clip();
  rect(c,'#215aa5',-1,-1,2,2);
  // Points are rotated on the sphere, with the far hemisphere culled.
  const spin=t*.3-1.1;
  for(let j=-66;j<=66;j++){
    const lat=j*(PI/134),z=cos(lat),dy=sin(lat);
    const n=Math.ceil(246*z);
    for(let k=0;k<n;k++){
      const b=k/n*TAU, angle=b+spin;
      if(cos(angle)<0)continue;
      const dx=sin(angle)*z;
      const v=sin(b*5+cos(lat*7))*cos(lat*5)+.64*cos(3*b+lat*4)+.25*sin(b*15+cos(9*lat))+.13*sin(32*b+lat*27)+.08*cos(b*52-lat*59);
      if(v>.3||abs(dy)>.97) {
        c.fillStyle=v>.97?'#a5e1c3':abs(dy)>.97?'#d7eeff':'#5dcab9';
        c.fillRect(dx-.009,dy-.009,.019,.019);
      }
    }
  }
  for(let m=-3;m<=3;m++){
    c.beginPath();c.ellipse(0,0,abs(.205+m*.22),1,0,0,TAU);c.strokeStyle='#e2f5ff33';c.lineWidth=.003;c.stroke();
    line(c,'#e2f5ff33',.003,-1,m*.25,1,m*.25);
  }
  const g=c.createRadialGradient(1,-.36,.04,.58,-.3,1.35);
  g.addColorStop(0,'#fffdeb');g.addColorStop(.28,'#a6e0ff33');g.addColorStop(.52,'#16204f33');
  g.addColorStop(.74,'#070b29da');g.addColorStop(1,'#030720fa');
  rect(c,g,-1,-1,2,2);
  c.restore();
  c.save();c.translate(x,y);c.rotate(-.29);
  c.beginPath();c.arc(0,0,r,-2.3,.63);c.lineWidth=3;c.strokeStyle='#c3ebff';c.stroke();
  line(c,'#b4e3fcaa',2,0,-r*1.22,0,-r*.967);
  line(c,'#b4e3fcaa',2,0,r*.95,0,r*1.22);
  c.beginPath();c.ellipse(0,0,r*1.44,r*.33,0,-.8,4);c.lineWidth=2;c.strokeStyle='#d9f1ff90';c.stroke();
  const a=p*2.44+.35,xx=cos(a)*r*1.44,yy=sin(a)*r*.33;
  glow(c,xx,yy,47,'#fff','#a4e4ff90','#a4e4ff00');circle(c,'#fff',xx,yy,7);
  c.restore();
}
function wave(c,w,h,t,p){
  rect(c,gradient(c,h,[[0,'#061b32'],[.46,'#235282'],[.7,'#21223d'],[1,'#080f1c']]),0,0,w,h);
  stars(c,w,h,t,15,280);
  glow(c,w*.76,h*.32,600,'#79f5d77d','#2bcbad48','#10ed9a00');
  c.save();c.translate(0,-p*60);
  for(let i=0;i<110;i++){
    const f=i/110;
    c.beginPath();
    for(let x=-20;x<w+20;x+=7){
      const u=x/w;
      const y=h*((h>w?.26:.27)+.24*f+.105*sin(4.3*u+t*.4+2*f)+.05*sin(7*u+f*3-t*.72)+.036*cos(9*u+1.3*f+t*.33));
      if(x===-20)c.moveTo(x,y);else c.lineTo(x,y);
    }
    c.lineWidth=1.2+f*2.1;
    c.strokeStyle='hsla('+(161+87*f)+',93%,'+(59+16*sin(f*9))+'%,'+(.11+.62*Math.pow(1-f,.88))+')';c.stroke();
  }
  c.restore();
}
function paper(c,w,h,t,p){
  rect(c,gradient(c,h,[[0,'#f88453'],[.49,'#ac433d'],[1,'#371633']]),0,0,w,h);
  const x=w*(w>h?.74:.59),y=h*(w>h?.4:.33);
  c.save();c.translate(x,y);
  for(let i=0;i<19;i++){
    c.rotate(.3+sin(1.2+t*.43)*.094);
    c.save();c.scale(1.1-i*.041,1.1-i*.041);c.translate(20*sin(t*i*.07),0);
    c.beginPath(); c.ellipse(0,0,360,176,0,0,TAU);
    c.fillStyle='hsl('+(14+i*1.5)+',92%,'+(38+i*2.6)+'%)';c.fill();
    c.strokeStyle='#ffecd868';c.lineWidth=2;c.stroke();c.restore();
  }c.restore();
}
function wrap(c,text,width){
  const lines=[]; let line='';
  for(const word of text.split(/\s+/)){
    let test=line?line+' '+word:word;
    if(line&&c.measureText(test).width>width){lines.push(line);line='';}
    if(!line&&c.measureText(word).width>width){
      for(const ch of Array.from(word)){
        if(line&&c.measureText(line+ch).width>width){lines.push(line);line='';}line+=ch;
      }
    }else line=line?line+' '+word:word;
  }
  if(line)lines.push(line);
  return lines;
}
function fit(c,text,width,base,weight,lines,limit) {
  let size=base;
  while(true){
    c.font=weight+' '+size+'px '+font;
    const rows=wrap(c,text,width);
    if((rows.length<=lines&&rows.length*size<=limit)||size<=18)return {rows,size};
    size-=2;
  }
}
function paint(c,p,time,media=[]){
  const pos=SK.locate(p,time),i=pos.i,s=p.scenes[i],t=pos.t,u=pos.progress;
  const [w,h]=SK.dims(p.format);
  const tall=h>w,wide=w>h, left=wide?117:83;
  const accent=s.image?'#fff':colors[s.style];
  c.save(); c.scale(c.canvas.width/w,c.canvas.height/h);
  if(media[i]){
    const img=media[i], k=max(w/img.width,h/img.height)*(1.025+.075*u);
    const X=(w-img.width*k)*(.35+u*.3),Y=(h-img.height*k)*.5;
    c.drawImage(img,X,Y,img.width*k,img.height*k);
  } else ({dawn,planet,wave,paper})[s.style](c,w,h,t,u,i);
  const shade=gradient(c,h,[[0,'#03071445'],[.18,'#03071400'],[tall?.4:.28,'#03071400'],[.71,'#050818b8'],[1,'#050818f5']]);
  rect(c,shade,0,0,w,h);
  if(!tall){
    const g=c.createLinearGradient(0,0,w,0);
    g.addColorStop(0,'#080b21ac');g.addColorStop(.8,'#080b2100');rect(c,g,0,0,w,h);
  }
  c.textAlign='left';c.textBaseline='alphabetic';
  const top=tall?137:89;
  if(p.label){
    const text=p.label.toLocaleUpperCase('tr-TR');
    c.font='700 24px '+font;
    rect(c,accent,left,top-19,9,20);c.fillStyle='#fff';
    c.fillText(text,left+24,top,w-left*2-160);
  }
  c.textAlign='right';c.font='600 23px '+font;c.fillStyle='#fff';
  c.fillText(String(i+1).padStart(2,'0')+'  /  '+String(p.scenes.length).padStart(2,'0'),w-left,top);
  c.textAlign='left';
  const width=wide?w*.58:w-2*left-13;
  const title=fit(c,s.title||'',width,tall?110:wide?118:92,800,tall?4:3,tall?390:258);
  const body=fit(c,s.body||'',wide?width*.94:width,tall?45:wide?43:38,500,tall?5:4,tall?215:154);
  const dy=title.size*1.07, by=body.size*1.35;
  const bottom=h-(tall?286:156);
  const zone=title.rows.length*dy+(body.rows.length?body.rows.length*by+29:0);
  let y=bottom-zone;
  const enter=ease((t+.04)/.57);
  rect(c,accent,left,y-39,104*enter,7);
  for(let j=0;j<title.rows.length;j++){
    const f=ease((t-j*.045+.04)/.64);
    c.globalAlpha=f;c.font='800 '+title.size+'px '+font;c.fillStyle='#fff';
    c.fillText(title.rows[j],left-3,y+.84*title.size+63*(1-f));y+=dy;
  }
  y+=29;
  const fade=ease((t-.15)/.61);
  c.globalAlpha=fade;c.font='500 '+body.size+'px '+font;c.fillStyle='#f0f3fc';
  for(const row of body.rows){c.fillText(row,left,y+body.size+32*(1-fade));y+=by;}
  c.globalAlpha=1;
  const bar=h-(tall?188:84);
  rect(c,'#ffffff38',left,bar,w-left*2,4);
  rect(c,accent,left,bar,(w-2*left)*clamp(time/SK.total(p)),4);
  const out=clamp(1-(s.seconds-t)/.24);
  const blend=max(out,i?clamp(1-t/.19):0);
  if(blend){c.globalAlpha=blend;rect(c,'#060d1b',0,0,w,h);}
  c.restore();
}
if(typeof module!=='undefined'&&module.exports)module.exports={paint,wrap};
else root.paintFrame=paint;
})(globalThis);
