"use strict";

// Vuruş ve sonuç efektleri (K-033): kamera, top izi, çarpma, konfeti, fotoğraf flaşı ve kritik şut.
// Efektler yalnızca şutun yaşına bakar; zar atmaz, bekletmez, sonucu değiştirmez. "Hareketi azalt" açıksa oyun bunları hiç çağırmaz (K-030).
(() => {
const TAU=Math.PI*2,edge="#101a26",W=820,H=510;
const mix=(a,b,t)=>a+(b-a)*t,clamp=(n,min,max)=>Math.min(max,Math.max(min,n)),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const {fade}=window.stadiumArt.colors;
// Sıra numarasından 0–1 arası sabit bir değer; aynı şut hep aynı görünür.
const pick=(i,salt)=>{const v=Math.sin(i*127.1+salt*311.7)*43758.5453;return v-Math.floor(v);};
function oval(g,x,y,rx,ry,fill) {g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fillStyle=fill;g.fill();}
function burstShape(g,x,y,outer,inner,points,turn,fill,line) {
  g.beginPath();
  for(let i=0;i<points*2;i++){const a=turn+i*Math.PI/points,r=i%2?inner:outer*(.82+.3*pick(i,points));i?g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r):g.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}
  g.closePath();
  if(line){g.strokeStyle=edge;g.lineWidth=line;g.stroke();}
  g.fillStyle=fill;g.fill();
}
// Patlama ve söz bir kez küçük bir tuvale çizilir, sonra yalnızca büyütülüp basılır (K-021). half: çizimin yarı eni
const impactColors={goal:["#ffd35c","#fff6c9",34],save:["#8ff0ff","#ffffff",36],post:["#ffb03a","#fff2b0",38],wall:["#ffd35c","#fff6c9",30]};
const stickers=new Map();
function sticker(ctx,key,x,y,scale,half,draw) {
  let canvas=stickers.get(key);
  if(!canvas) {
    canvas=document.createElement("canvas");canvas.width=canvas.height=half*2;
    const g=canvas.getContext("2d");g.setTransform(1,0,0,1,half,half);draw(g);
    if(stickers.size>=48)stickers.delete(stickers.keys().next().value);
    stickers.set(key,canvas);
  }
  const r=half*scale;
  if(r>.5)ctx.drawImage(canvas,x-r,y-r,2*r,2*r);
}
const burst=(ctx,x,y,outer,inner,points,turn,fill,line=0)=>
  sticker(ctx,[points,inner,turn,fill,line].join(),x,y,outer/80,100,g=>burstShape(g,0,0,80,80*inner,points,turn,fill,line));

// Patlamaları oyuncu beklenirken birer birer hazırlar; vuruş anında yeni tuval açılmaz. word: en sert şutun sözü
const bursts=[...["goal","save","post","wall"].flatMap(kind=>[[10,.5,.2,impactColors[kind][0],11],[8,.55,.5,impactColors[kind][1],0]]),[9,.42,.3,"#fff6c9e6",0]];
function warm(ctx,...words) {
  for(const word of words)if(!stickers.has("söz:"+word)){wordSticker(ctx,word,-900,-900,.1);return;}
  const next=bursts.find(b=>!stickers.has([b[0],b[1],b[2],b[3],b[4]].join()));
  if(next)burst(ctx,-900,-900,10,next[1],next[0],next[2],next[3],next[4]);
}
const wordSticker=(ctx,text,x,y,scale)=>
  sticker(ctx,"söz:"+text,x,y,scale,230,g=>{burstShape(g,0,0,176,124,14,.2,"#ff4b3e",12);comic(g,text,0,2,Math.min(64,64*250/Math.max(1,text.length*42)),"#fff3a8");});

// Kamera: uçuşta kaleye yaklaşır, sonuçtan sonra yerine döner; direkte ve golde kısa sarsılır.
// ctx.save() ile çağrılır. Görüntü hiç küçülmez, kenarda boşluk açılmaz.
const cameraEnd=1;
function camera(ctx,travel,after,outcome,force=.6) {
  if(after>=cameraEnd)return;
  const near=smooth(travel/.9)*(1-smooth((after-.5)/(cameraEnd-.5))),scale=1+mix(.035,.105,force)*near,cx=410,cy=215;
  const hit=after>0?({post:3.4,goal:2.6,save:1.8}[outcome]??0)*mix(.4,2,force):0,shake=hit*Math.exp(-after*9);
  const limit=(scale-1)*100; // sarsıntı, yaklaşmanın açtığı paydan büyük olamaz
  const dx=clamp(shake*Math.sin(after*95),-limit,limit),dy=clamp(shake*Math.cos(after*78),-limit,limit);
  ctx.transform(scale,0,0,scale,cx*(1-scale)+dx,cy*(1-scale)+dy);
}

// Top izi: arkaya doğru incelen şerit. Yumuşak şutta kısa ve silik, sertte uzun ve sarı, bombada alev (K-036).
const trails=[[.07,[.5,"#ffffff2e"]],[.13,[.75,"#ffffff59"]],[.2,[.85,"#fff3a870"],[.45,"#ffffffa0"]],[.3,[1.05,"#ff4b1f8c"],[.75,"#ff9a2bb3"],[.4,"#fff3a8d9"]]];
const rainbow=[.3,[1.2,"#ff4b5cb3"],[1,"#ff9a2bb3"],[.8,"#ffe14ab3"],[.6,"#4fe07ab3"],[.4,"#46b8ffcc"],[.2,"#b98affe6"]];
// streak: bu şuttan önce üst üste gelen gol. İki golden sonra top alevli, üçten sonra gökkuşağı izi bırakır (K-039).
function trail(ctx,at,travel,power,streak=0) {
  const [length,...layers]=streak>=3?rainbow:streak===2?trails[3]:trails[powerTier(power)],from=Math.max(0,travel-length);
  if(travel<.03||travel-from<.02)return;
  const points=Array.from({length:6},(_,i)=>at(mix(from,travel,i/5)));
  for(const [wide,color] of layers) {
    ctx.beginPath();
    const side=s=>points.map((p,i)=>{
      const q=points[Math.min(5,i+1)],o=points[Math.max(0,i-1)],dx=q.x-o.x,dy=q.y-o.y,d=Math.hypot(dx,dy)||1,r=p.size*wide*(i/5);
      return [p.x-dy/d*r*s,p.y+dx/d*r*s];
    });
    const line=[...side(1),...side(-1).reverse()];
    line.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();
  }
}

// Üst üste gollerde bekleyen topun çevresindeki ışıltı
const glowColors={2:["#ffb52e","#ff6a2b"],3:["#ff5ad1","#46b8ff"]};
function ballGlow(ctx,x,y,streak,time) {
  if(streak<2)return;
  const [a,b]=glowColors[Math.min(3,streak)],beat=1+.07*Math.sin(time*6);
  sticker(ctx,"ışıltı:"+a,x,y,.42*beat,110,g=>{burstShape(g,0,0,104,72,14,time?0:.1,b);burstShape(g,0,0,84,60,14,.22,a);});
}

// Vuruş anı: topun kalktığı yerde çim ve toz
function kick(ctx,x,y,age,power) {
  if(age<0||age>.32)return;
  const t=age/.32,out=1-(1-t)**3,strong=mix(.45,1.35,clamp((power-20)/80,0,1));
  if(age<.1)burst(ctx,x,y,mix(18,40,age/.1)*strong,.42,9,.3,"#fff6c9e6");
  if(powerTier(power)===3){ctx.globalAlpha=1-t;ctx.strokeStyle="#ffd35c";ctx.lineWidth=mix(9,1,t);ctx.beginPath();ctx.ellipse(x,y+10,mix(20,120,out),mix(8,42,out),0,0,TAU);ctx.stroke();}
  ctx.globalAlpha=1-t;
  for(let i=0;i<5;i++) {
    const a=-Math.PI*(.12+.19*i),far=mix(8,46,out)*strong*(.7+.5*pick(i,3));
    oval(ctx,x+Math.cos(a)*far*1.3,y+8+Math.sin(a)*far*.45,mix(9,4,t),mix(7,3,t),"#e9f7d8");
  }
  ctx.strokeStyle="#2f9e44";ctx.lineWidth=2.6;ctx.lineCap="round";ctx.beginPath();
  for(let i=0;i<6;i++){const a=-Math.PI*(.15+.14*i),far=mix(10,62,out)*strong,fx=x+Math.cos(a)*far,fy=y+Math.sin(a)*far*.9+60*t*t;ctx.moveTo(fx,fy);ctx.lineTo(fx+Math.cos(a+t*5)*6,fy+Math.sin(a+t*5)*6);}
  ctx.stroke();ctx.globalAlpha=1;
}

// Çarpma: çizgi roman patlaması. kind: goal, save, post, wall
function impact(ctx,kind,x,y,age) {
  if(!impactColors[kind]||age<0||age>.42)return;
  const [color,core,size]=impactColors[kind],grow=1-(1-clamp(age/.12,0,1))**3,leave=smooth((age-.16)/.26);
  ctx.globalAlpha=1-leave;
  burst(ctx,x,y,size*grow*(1+leave*.25),.5,10,.2,color,11);
  burst(ctx,x,y,size*.6*grow,.55,8,.5,core);
  ctx.strokeStyle=core;ctx.lineWidth=3;ctx.lineCap="round";ctx.beginPath();
  for(let i=0;i<8;i++){const a=i*TAU/8+.2,r0=size*(1.15+age*2.4),r1=r0+size*.38*(1-leave);ctx.moveTo(x+Math.cos(a)*r0,y+Math.sin(a)*r0);ctx.lineTo(x+Math.cos(a)*r1,y+Math.sin(a)*r1);}
  ctx.stroke();ctx.globalAlpha=1;
}

// Konfeti: golde iki yandan sahaya fışkırır, dönerek iner. confettiEnd'den sonra hiç çizilmez.
const confettiEnd=1.1,papers=["#ffd35c","#ff5a7a","#46d7ff","#7dff8a","#ffffff","#b98aff"],paperCount=42;
function confetti(ctx,age) {
  if(age<=.085||age>=confettiEnd)return; // en hızlı şutta şutörün son hareketiyle aynı kareye binmez (K-021)
  const t=age-.085,m=ctx.getTransform();
  ctx.globalAlpha=1-smooth((age-.85)/.3);
  papers.forEach((color,k)=>{
    ctx.fillStyle=color;
    for(let i=k;i<paperCount;i+=papers.length) {
      const side=Math.floor(i/papers.length)%2?1:-1,x0=410+side*330,vx=-side*mix(60,1250,pick(i,1)),vy=-mix(200,620,pick(i,2)),drag=(1-Math.exp(-2.1*t))/2.1;
      const x=x0+vx*drag+14*Math.sin(t*7+i),y=214+vy*drag+240*t*t*.62,turn=t*mix(4,13,pick(i,4))+i,flip=Math.cos(t*mix(6,15,pick(i,5))+i);
      const cos=Math.cos(turn),sin=Math.sin(turn),size=mix(8,14,pick(i,6));
      ctx.setTransform(m.a*cos,m.a*sin,-m.a*sin*flip,m.a*cos*flip,m.a*x+m.e,m.d*y+m.f);ctx.fillRect(-size/2,-size/3,size,size*.66);
    }
  });
  ctx.setTransform(m);ctx.globalAlpha=1;
}

// Tribünde fotoğraf flaşları: bekleyen sahaya canlılık verir. rate: bir anda en çok kaç flaş
function flashes(ctx,time,rate=2) {
  for(let i=0;i<rate;i++) {
    const beat=time*1.3+i*.37,n=Math.floor(beat),t=(beat-n)/.16;
    if(t>1)continue;
    const spot=pick(n,i+7),x=spot<.5?mix(16,205,spot*2):mix(615,804,spot*2-1),y=mix(122,205,pick(n,i+17)),r=11*Math.sin(Math.PI*t);
    ctx.fillStyle="#ffffff";ctx.beginPath();
    for(let k=0;k<8;k++){const a=k*Math.PI/4,q=k%2?r*.2:r;k?ctx.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q):ctx.moveTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}
    ctx.fill();
  }
}

// Serinin son şutu: kenarları nabız gibi atan ışık ve afiş
function critical(ctx,time,text) {
  const beat=.5+.5*Math.sin(time*5.2),glow=ctx.createRadialGradient(410,270,230,410,270,520);
  glow.addColorStop(0,"#ff3b1f00");glow.addColorStop(1,fade("#ff3b1f",.34+.2*beat));
  ctx.save();ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
  ctx.font="900 25px system-ui,sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";
  const half=Math.min(270,ctx.measureText(text).width/2+26),y=44;
  ctx.transform(1+.025*beat,0,-.06,1+.025*beat,-410*.025*beat+.06*y,-y*.025*beat);
  for(const [grow,fill] of [[4,edge],[0,"#ff5a36"]]){ctx.beginPath();ctx.moveTo(410-half-grow*1.4,y-21-grow);ctx.lineTo(410+half+grow*1.4,y-21-grow);ctx.lineTo(410+half-12+grow,y);ctx.lineTo(410+half+grow*1.4,y+21+grow);ctx.lineTo(410-half-grow*1.4,y+21+grow);ctx.lineTo(410-half+12-grow,y);ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
  ctx.fillStyle="#ffffff2e";ctx.fillRect(410-half+13,y-18,2*half-26,9);
  ctx.lineJoin="round";ctx.strokeStyle=edge;ctx.lineWidth=5;ctx.strokeText(text,410,y+1);ctx.fillStyle="#fff3a8";ctx.fillText(text,410,y+1);
  ctx.restore();
}

// --- Parmakla oynama (K-035) ---
// Kaydırırken topun sağında dolan güç çubuğu. Renkler sayfadaki göstergeyle aynıdır.
// Güç basamağı: 0 yumuşak, 1 iyi, 2 sert (top sapabilir), 3 bomba (K-036)
const powerTier=p=>p<45?0:p<=68?1:p<88?2:3;
const powerColor=p=>["#6fd3ff","#46d39a","#ffb52e","#ff4b3e"][powerTier(p)];
function pill(ctx,x,y,w,h,r,fill) {ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();}
function comic(ctx,text,x,y,size,fill) {
  ctx.font=`900 ${size}px system-ui,sans-serif`;ctx.textAlign="center";ctx.textBaseline="middle";ctx.lineJoin="round";
  ctx.strokeStyle=edge;ctx.lineWidth=size*.3;ctx.strokeText(text,x,y);ctx.fillStyle=fill;ctx.fillText(text,x,y);
}
// En sert şutta topun yanında patlayan söz
function shout(ctx,text,age,x=560) {
  if(age<0||age>.8)return;
  const pop=1-(1-clamp(age/.14,0,1))**3,size=pop*(1+.12*Math.sin(age*40)*Math.exp(-age*7)),leave=smooth((age-.5)/.3);
  if(size<.05)return;
  ctx.save();ctx.globalAlpha=1-leave;ctx.transform(size,-.16*size,.02,size,x,352-26*leave);
  wordSticker(ctx,text,0,0,.5);
  ctx.restore();
}
function powerBar(ctx,power,name) {
  const x=492,top=318,tall=132,fill=tall*clamp(power/100,.06,1);
  pill(ctx,x-5,top-5,34,tall+10,13,edge);pill(ctx,x,top,24,tall,9,"#24324a");
  pill(ctx,x,top+tall-fill,24,fill,9,powerColor(power));
  pill(ctx,x+4,top+tall-fill+4,5,Math.max(0,fill-9),3,"#ffffff66");
  ctx.fillStyle="#ffffff";ctx.fillRect(x-5,top+tall*.32-1,34,2); // %68: buradan sonra top sapabilir
  if(name)comic(ctx,name,x+12,top-22,24,powerColor(power));
}
// Robotun şutunda kalecinin gidebileceği üç yer. active: parmağın seçtiği yer, yoksa -1
function zones(ctx,places,active,time) {
  places.forEach((x,i)=>{
    const on=i===active,beat=on?1:.5+.5*Math.sin(time*4-i*.9);
    ctx.globalAlpha=on?.95:.5+.35*beat;
    ctx.lineWidth=on?6:4;ctx.strokeStyle=on?"#dfff69":"#ffffff";ctx.setLineDash(on?[]:[12,9]);
    ctx.beginPath();ctx.ellipse(x,200,on?50:44,on?66:60,0,0,TAU);
    if(on){ctx.fillStyle="#dfff6940";ctx.fill();}
    ctx.stroke();ctx.setLineDash([]);
    const side=i-1,y=200;
    ctx.beginPath();
    if(side){ctx.moveTo(x-side*9,y-15);ctx.lineTo(x+side*9,y);ctx.lineTo(x-side*9,y+15);}else{ctx.moveTo(x-14,y+7);ctx.lineTo(x,y-9);ctx.lineTo(x+14,y+7);}
    ctx.lineCap=ctx.lineJoin="round";ctx.stroke();
  });
  ctx.globalAlpha=1;
}
// Eldivenli el: topu kaleye, robotun sırasında kaleciyi yana kaydırır. time null ise yolun ortasında durur.
function hand(ctx,time,sideways) {
  const t=time===null?.45:(time%1.9)/1.9,go=smooth((t-.12)/.5),show=smooth(t/.1)*(1-smooth((t-.72)/.2));
  if(show<=0)return;
  const side=time!==null&&Math.floor(time/1.9)%2?-1:1,from=sideways?[410,262]:[410,440],to=sideways?[410+side*120,250]:[410+side*46,250];
  const x=mix(from[0],to[0],go),y=mix(from[1],to[1],go),press=t>.08&&t<.68;
  ctx.save();ctx.globalAlpha=.55*show;ctx.lineCap="round";ctx.strokeStyle="#fff9c4";ctx.lineWidth=13;
  ctx.beginPath();ctx.moveTo(from[0],from[1]);ctx.lineTo(x,y);ctx.stroke();
  ctx.globalAlpha=show;
  if(press){ctx.strokeStyle="#ffffff";ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(x,y,19,19,0,0,TAU);ctx.stroke();}
  ctx.transform(press?.95:1.05,0,0,press?.95:1.05,x,y);
  // işaret parmağı, avuç ve bilek
  const shape=()=>{ctx.beginPath();ctx.moveTo(-7,3);ctx.bezierCurveTo(-7,-7,7,-7,7,3);ctx.lineTo(7,27);ctx.bezierCurveTo(12,20,20,23,20,29);ctx.bezierCurveTo(26,25,33,29,32,36);ctx.bezierCurveTo(38,34,43,39,41,47);ctx.bezierCurveTo(40,66,33,78,20,78);ctx.lineTo(3,78);ctx.bezierCurveTo(-8,74,-14,62,-23,50);ctx.bezierCurveTo(-28,42,-19,36,-12,43);ctx.lineTo(-7,49);ctx.closePath();};
  shape();ctx.lineJoin="round";ctx.strokeStyle=edge;ctx.lineWidth=7;ctx.stroke();ctx.fillStyle="#ffffff";ctx.fill();
  ctx.strokeStyle="#b9c7dd";ctx.lineWidth=2.6;ctx.beginPath();for(const px of [20,31]){ctx.moveTo(px,34);ctx.lineTo(px-1,46);}ctx.stroke();
  pill(ctx,-1,76,26,13,5,edge);pill(ctx,1,78,22,9,4,"#ff5a4d");
  ctx.restore();
}
window.matchFx={sticker,burstShape,comic,wordSticker,warm,powerTier,shout,powerBar,powerColor,zones,hand,camera,trail,ballGlow,kick,impact,confetti,flashes,critical,cameraEnd,confettiEnd};
})();
