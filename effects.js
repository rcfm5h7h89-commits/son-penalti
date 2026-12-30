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

// Kamera: uçuşta kaleye yaklaşır, sonuçtan sonra yerine döner; direkte ve golde kısa sarsılır.
// ctx.save() ile çağrılır. Görüntü hiç küçülmez, kenarda boşluk açılmaz.
const cameraEnd=1;
function camera(ctx,travel,after,outcome) {
  if(after>=cameraEnd)return;
  const near=smooth(travel/.9)*(1-smooth((after-.5)/(cameraEnd-.5))),scale=1+.075*near,cx=410,cy=215;
  const force=after>0?{post:3.4,goal:2.6,save:1.8}[outcome]??0:0,shake=force*Math.exp(-after*9);
  const limit=(scale-1)*100; // sarsıntı, yaklaşmanın açtığı paydan büyük olamaz
  const dx=clamp(shake*Math.sin(after*95),-limit,limit),dy=clamp(shake*Math.cos(after*78),-limit,limit);
  ctx.transform(scale,0,0,scale,cx*(1-scale)+dx,cy*(1-scale)+dy);
}

// Top izi: arkaya doğru incelen şerit. %88 ve üstü güçte alev rengi.
function trail(ctx,at,travel,power) {
  const from=Math.max(0,travel-(power>=88?.2:.15));
  if(travel<.03||travel-from<.02)return;
  const points=Array.from({length:6},(_,i)=>at(mix(from,travel,i/5)));
  for(const [wide,color] of power>=88?[[.95,"#ff6a2b8c"],[.6,"#ffd24ab3"]]:[[.8,"#ffffff59"]]) {
    ctx.beginPath();
    const side=s=>points.map((p,i)=>{
      const q=points[Math.min(5,i+1)],o=points[Math.max(0,i-1)],dx=q.x-o.x,dy=q.y-o.y,d=Math.hypot(dx,dy)||1,r=p.size*wide*(i/5);
      return [p.x-dy/d*r*s,p.y+dx/d*r*s];
    });
    const line=[...side(1),...side(-1).reverse()];
    line.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();
  }
}

// Vuruş anı: topun kalktığı yerde çim ve toz
function kick(ctx,x,y,age,power) {
  if(age<0||age>.32)return;
  const t=age/.32,out=1-(1-t)**3;
  if(age<.1)burstShape(ctx,x,y,mix(18,40,age/.1)*(.7+power/250),13,9,.3,"#fff6c9e6");
  ctx.globalAlpha=1-t;
  for(let i=0;i<5;i++) {
    const a=-Math.PI*(.12+.19*i),far=mix(8,46,out)*(.7+.5*pick(i,3));
    oval(ctx,x+Math.cos(a)*far*1.3,y+8+Math.sin(a)*far*.45,mix(9,4,t),mix(7,3,t),"#e9f7d8");
  }
  ctx.strokeStyle="#2f9e44";ctx.lineWidth=2.6;ctx.lineCap="round";ctx.beginPath();
  for(let i=0;i<6;i++){const a=-Math.PI*(.15+.14*i),far=mix(10,62,out),fx=x+Math.cos(a)*far,fy=y+Math.sin(a)*far*.9+60*t*t;ctx.moveTo(fx,fy);ctx.lineTo(fx+Math.cos(a+t*5)*6,fy+Math.sin(a+t*5)*6);}
  ctx.stroke();ctx.globalAlpha=1;
}

// Çarpma: çizgi roman patlaması. kind: goal, save, post, wall
const impacts={goal:["#ffd35c","#fff6c9",34],save:["#8ff0ff","#ffffff",36],post:["#ffb03a","#fff2b0",38],wall:["#ffd35c","#fff6c9",30]};
function impact(ctx,kind,x,y,age) {
  if(!impacts[kind]||age<0||age>.42)return;
  const [color,core,size]=impacts[kind],grow=1-(1-clamp(age/.12,0,1))**3,leave=smooth((age-.16)/.26);
  ctx.globalAlpha=1-leave;
  burstShape(ctx,x,y,size*grow*(1+leave*.25),size*.52*grow,10,.2,color,5);
  burstShape(ctx,x,y,size*.6*grow,size*.33*grow,8,.5,core);
  ctx.strokeStyle=core;ctx.lineWidth=3;ctx.lineCap="round";ctx.beginPath();
  for(let i=0;i<8;i++){const a=i*TAU/8+.2,r0=size*(1.15+age*2.4),r1=r0+size*.38*(1-leave);ctx.moveTo(x+Math.cos(a)*r0,y+Math.sin(a)*r0);ctx.lineTo(x+Math.cos(a)*r1,y+Math.sin(a)*r1);}
  ctx.stroke();ctx.globalAlpha=1;
}

// Konfeti: golde iki yandan sahaya fışkırır, dönerek iner. confettiEnd'den sonra hiç çizilmez.
const confettiEnd=1.1,papers=["#ffd35c","#ff5a7a","#46d7ff","#7dff8a","#ffffff","#b98aff"],paperCount=48;
function confetti(ctx,age) {
  if(age<=.04||age>=confettiEnd)return;
  const t=age-.04,m=ctx.getTransform();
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
const powerColor=p=>p<=68?"#46d39a":p<80?"#ffd35c":p<90?"#ff8a3d":"#ff4b3e";
function pill(ctx,x,y,w,h,r,fill) {ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();}
function powerBar(ctx,power) {
  const x=492,top=318,tall=132,fill=tall*clamp(power/100,.06,1);
  pill(ctx,x-5,top-5,34,tall+10,13,edge);pill(ctx,x,top,24,tall,9,"#24324a");
  pill(ctx,x,top+tall-fill,24,fill,9,powerColor(power));
  pill(ctx,x+4,top+tall-fill+4,5,Math.max(0,fill-9),3,"#ffffff66");
  ctx.fillStyle="#ffffff";ctx.fillRect(x-5,top+tall*.32-1,34,2); // %68: buradan sonra top sapabilir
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
window.matchFx={powerBar,powerColor,zones,hand,camera,trail,kick,impact,confetti,flashes,critical,cameraEnd,confettiEnd};
})();
