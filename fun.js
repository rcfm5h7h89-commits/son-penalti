"use strict";

// Eğlenceli küçük sürprizler (K-039): balon avı, sahadan geçen ziyaretçiler, seri sonu yıldızları ve havai fişek.
// Hepsi serinin sırasına bakar, zar atmaz ve şutun sonucunu değiştirmez. Balon dışında hiçbiri altın vermez; hiçbiri bir şey kaybettirmez.
(() => {
const TAU=Math.PI*2,edge="#101a26",{sticker,burstShape,comic,impact}=window.matchFx;
const mix=(a,b,t)=>a+(b-a)*t,clamp=(n,min,max)=>Math.min(max,Math.max(min,n)),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function oval(g,x,y,rx,ry,fill,angle=0) {g.beginPath();g.ellipse(x,y,rx,ry,angle,0,TAU);g.fillStyle=fill;g.fill();}
function shape(g,points,fill,line=0) {
  g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.lineJoin="round";
  if(line){g.strokeStyle=edge;g.lineWidth=line;g.stroke();}
  g.fillStyle=fill;g.fill();
}
const starPoints=(r,inner=.48)=>Array.from({length:10},(_,i)=>{const a=i*Math.PI/5-Math.PI/2,q=i%2?r*inner:r;return [Math.cos(a)*q,Math.sin(a)*q];});

// --- Balon avı ---
// Serinin ikinci ve dördüncü şutunda kalede bir balon durur. Gol, balonun içinden geçerse patlar ve altın verir.
const balloonGold=3,balloonReach=32,balloonShots=[1,3];
const balloonSpots=[[292,172],[528,172],[300,238],[520,238],[410,146],[262,200],[558,200]],balloonColors=["#ff5a7a","#46c8ff","#ffc53a","#8ee04b","#b98aff"];
function balloonFor(series,index) {
  const turn=balloonShots.indexOf(index);
  if(turn<0)return null;
  const n=series*balloonShots.length+turn,[x,y]=balloonSpots[n*3%balloonSpots.length];
  return {x,y,color:balloonColors[n%balloonColors.length]};
}
const balloonHit=(balloon,{outcome,ends})=>!!balloon&&outcome==="goal"&&Math.hypot(ends.x-balloon.x,ends.y-balloon.y)<=balloonReach;
const balloonSticker=(ctx,color,x,y,scale)=>sticker(ctx,"balon:"+color,x,y,scale,60,g=>{
  shape(g,[[-6,37],[6,37],[0,28]],color,6);
  oval(g,0,0,28,33,edge);oval(g,0,0,24.6,29.6,color);oval(g,5,7,17,20,"#0000001f");oval(g,0,0,20,24,color);
  oval(g,-9,-13,5,8.5,"#ffffffb8",.5);comic(g,"+"+balloonGold,1,3,23,"#ffffff");
});
// popped: topun balona değdiği andan beri geçen süre; değmediyse null. leave: şut bittikten sonra balon uçup gider.
function balloon(ctx,b,time,{still=false,popped=null,leave=0}={}) {
  if(popped!==null&&popped>=0) {
    if(still||popped>.9)return;
    impact(ctx,"goal",b.x,b.y,popped);
    const t=smooth(popped/.8);
    ctx.globalAlpha=1-smooth((popped-.55)/.35);
    for(let i=0;i<balloonGold;i++)coin(ctx,b.x+(i-1)*mix(6,34,t),b.y-Math.sin(Math.PI*Math.min(1,t*.8))*62+i%2*8,.62);
    ctx.globalAlpha=1;
    return;
  }
  const up=still?0:leave*leave*260+leave*30,bob=still?0:Math.sin(time*2.1+b.x)*4,sway=still?0:Math.sin(time*1.4+b.y)*3,x=b.x+sway,y=b.y+bob-up;
  if(y<-50||still&&leave>0)return;
  ctx.strokeStyle="#ffffffb0";ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(x,y+26);ctx.quadraticCurveTo(x-5+sway,y+38,x+2-sway,y+50);ctx.stroke();
  balloonSticker(ctx,b.color,x,y,.72);
  if(!coinReady){coinReady=true;coin(ctx,-900,-900,.62);} // patlama karesine yeni çizim binmesin
}
let coinReady=false;
const coin=(ctx,x,y,scale)=>sticker(ctx,"altın",x,y,scale,24,g=>{oval(g,0,0,20,20,edge);oval(g,0,0,17,17,"#ffc93a");oval(g,0,0,12.5,12.5,"#e59a12");oval(g,-1,-1,11,11,"#ffd968");shape(g,starPoints(7.5),"#fff6c9");});

// --- Ziyaretçiler ---
// Serinin üçüncü şutundan önce kale çizgisinin önünden biri geçer: kedi, ördek ailesi veya kirpi.
const visitorShot=2,visitorStart=2.2,visitorTime=6.5,visitors=["cat","duck","hedgehog"];
const eye=(g,x,y,r=2.4)=>{oval(g,x,y,r,r*1.15,edge);oval(g,x+.7,y-.8,r*.36,r*.36,"#ffffff");};
const legs=(g,xs,y,step,color)=>{g.lineCap="round";for(const [w,c] of [[7,edge],[4,color]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();xs.forEach((x,i)=>{const s=(i%2?1:-1)*(step?5:-3);g.moveTo(x,y);g.lineTo(x+s,y+12);});g.stroke();}};
const animals={
  cat(g,step) {
    g.lineCap="round";for(const [w,c] of [[9,edge],[5.4,"#ff9d3c"]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(-22,2);g.quadraticCurveTo(-40,-2,-34,step?-24:-18);g.stroke();}
    legs(g,[-15,-7,9,17],8,step,"#ff9d3c");
    oval(g,0,2,25,12.5,edge);oval(g,0,2,22.4,10,"#ff9d3c");g.strokeStyle="#d9691a";g.lineWidth=3;for(const x of [-11,-3,5]){g.beginPath();g.moveTo(x,-6);g.lineTo(x-1.5,1);g.stroke();}
    for(const s of [-1,1])shape(g,[[24+s*4,-20],[24+s*12,-27],[24+s*12,-13]],"#ff9d3c",3.4);
    oval(g,24,-9,14,12.5,edge);oval(g,24,-9,11.6,10.2,"#ff9d3c");oval(g,28,-5,6,4.4,"#fff1dc");eye(g,21,-11);eye(g,30,-11);oval(g,29,-6.6,1.8,1.3,"#ff5a7a");
  },
  duck(g,step) {
    for(const [x,s] of [[14,1],[-14,.62],[-34,.62]]) {
      const lift=(step?1:-1)*(s<1&&x<-20?-1:1);
      g.save();g.translate(x,(1-s)*17);g.scale(s,s);
      g.strokeStyle=edge;g.lineWidth=5;g.lineCap="round";g.beginPath();for(const q of [-1,1]){g.moveTo(q*4,10);g.lineTo(q*4+q*lift*2.5,19);}g.stroke();g.strokeStyle="#ff9a2b";g.lineWidth=2.6;g.stroke();
      shape(g,[[-14,-1],[-24,-8],[-13,6]],"#ffd84a",3.4);
      oval(g,-1,2,17,11.6,edge);oval(g,-1,2,14.6,9.4,"#ffd84a");oval(g,-3,3,8,4.8,"#f2b01e",-.2);
      shape(g,[[20,-15],[30,-11],[20,-8]],"#ff8a2b",3.2);
      oval(g,12,-12,11.4,11,edge);oval(g,12,-12,9,8.8,"#ffd84a");eye(g,15,-14,2.3);
      g.restore();
    }
  },
  hedgehog(g,step) {
    legs(g,[-12,-4,8,14],8,step,"#d9a877");
    shape(g,Array.from({length:19},(_,i)=>{const a=Math.PI*(.08+1.0*i/18)+Math.PI,r=i%2?19:28;return [Math.cos(a)*r*1.08-4,Math.sin(a)*r+8];}),"#7a5238",4);
    g.strokeStyle="#5a3823";g.lineWidth=2.4;g.beginPath();for(const [x,y] of [[-18,-2],[-9,-7],[0,-8],[-13,4],[-3,1],[6,-1]]){g.moveTo(x,y);g.lineTo(x-3.4,y-6);}g.stroke();
    shape(g,[[6,10],[8,-6],[20,-4],[32,5],[22,11]],"#e8bd8e",3.6);oval(g,32,4,3,2.8,edge);eye(g,18,0);oval(g,13,7,2.6,1.8,"#ff8a7a80");
  }
};
function visitor(ctx,series,index,waited) {
  const t=(waited-visitorStart)/visitorTime;
  if(index!==visitorShot||t<=0||t>=1)return;
  const kind=visitors[series%visitors.length],step=Math.floor(waited*7)%2,x=mix(-50,870,t),y=303-Math.abs(Math.sin(waited*Math.PI*3.5))*3;
  oval(ctx,x,316,24,4,"#04120d59");
  sticker(ctx,kind+step,x,y,.62,72,g=>{g.scale(1.55,1.55);animals[kind](g,step);});
}

// --- Seri sonu ---
// Bir, iki veya üç yıldız ve bir söz: az gol atana da yıldız vardır. Beşte beşte havai fişek atılır.
const starsFor=goals=>goals>=5?3:goals>=3?2:1,finaleStart=1.15;
function finale(ctx,goals,age,text,still=false) {
  const t=still?9:age-finaleStart;
  if(t<=0)return;
  if(goals>=5&&!still&&t<6)fireworks(ctx,t);
  const count=starsFor(goals);
  for(let i=0;i<3;i++) {
    const own=(t-.18*i)/.35;
    if(own<=0)continue;
    const pop=own<1?1.25*Math.sin(Math.min(1,own)*Math.PI*.62)/Math.sin(Math.PI*.62)*(own<.7?own/.7:1):1,x=410+(i-1)*62,y=i===1?46:54,won=i<count;
    sticker(ctx,won?"yıldız":"yıldız-boş",x,y,(i===1?.62:.5)*clamp(pop,0,1.3),60,g=>{shape(g,starPoints(52,.52),won?"#ffc52e":"#33456b",10);if(won){shape(g,starPoints(36,.54),"#ffe37a");oval(g,-12,-14,6,3.6,"#ffffffcc",-.6);}});
  }
  const word=clamp((t-.55)/.25,0,1);
  if(word>0)sticker(ctx,"son:"+text,410,97,.5*(still?1:mix(1.5,1,word)),260,g=>comic(g,text,0,0,Math.min(58,58*300/Math.max(1,text.length*36)),count===3?"#fff3a8":count===2?"#c9ff8a":"#ffffff"));
}
const rockets=[[150,70,"#ff5a7a"],[660,60,"#46d7ff"],[290,40,"#ffd35c"],[560,90,"#7dff8a"],[90,105,"#b98aff"],[730,112,"#ff9a3c"]];
function fireworks(ctx,t) {
  rockets.forEach(([x,y,color],i)=>{
    const own=(t-i*.55)%3.3/1.1;
    if(t<i*.55||own>1)return;
    const r=54*(1-(1-own)**3);
    ctx.globalAlpha=1-smooth((own-.45)/.55);ctx.strokeStyle=color;ctx.lineWidth=mix(4,1.5,own);ctx.lineCap="round";ctx.beginPath();
    for(let k=0;k<10;k++){const a=k*TAU/10+i,c=Math.cos(a),s=Math.sin(a);ctx.moveTo(x+c*r*.55,y+s*r*.55+own*own*14);ctx.lineTo(x+c*r,y+s*r+own*own*18);}
    ctx.stroke();ctx.globalAlpha=1;
  });
}

const hats=[null,"party","cap","propeller","crown","pirate","chef","wizard"];
const hatFor=series=>hats[series%hats.length];
window.fun={finaleStart,balloonFor,balloonHit,balloon,balloonGold,visitor,finale,starsFor,hats,hatFor};
})();
