"use strict";

// Dükkân ve koleksiyon resimleri (K-037). Her kart küçük bir sahnedir: ürünün değerine göre renkli ışınlar, sahne ve ürünün kendisi.
// Hepsi kodla çizilir ve zar atmaz: aynı ürün hep aynı görünür. Yalnızca dükkân açılınca çağrılır (K-021).
(() => {
const TAU=Math.PI*2,W=180,H=130,edge="#101a26";
const art=window.playerArt,stadium=window.stadiumArt,{fade}=stadium.colors;
const pick=(i,salt)=>{const v=Math.sin(i*127.1+salt*311.7)*43758.5453;return v-Math.floor(v);};
const levels=[["#16285c","#4a72c8"],["#0b3a6b","#35aee6"],["#321a72","#9560f0"],["#6d1746","#ff6a98"],["#7c3d00","#ffc42e"]];
// Değer basamağı: başlangıç ürünü, uygun, değerli, çok değerli; koleksiyona özel ürün hep en üsttedir.
const level=skin=>skin.boxOnly?4:skin.price===0?0:skin.price<=50?1:skin.price<=150?2:3;

function oval(g,x,y,rx,ry,fill) {g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fillStyle=fill;g.fill();}
function starPath(g,x,y,r,points=5,inner=.45,turn=-Math.PI/2) {
  g.beginPath();
  for(let i=0;i<points*2;i++){const a=turn+i*Math.PI/points,q=i%2?r*inner:r;i?g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q):g.moveTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}
  g.closePath();
}
// Ürünün arkası: ortadan yayılan ışınlar, noktalı gölge ve ürünün renginde bir hale
function backdrop(g,skin,glow) {
  const n=level(skin),[outer,inner]=levels[n],f=g.createRadialGradient(90,60,6,90,66,118);
  f.addColorStop(0,inner);f.addColorStop(1,outer);g.fillStyle=f;g.fillRect(0,0,W,H);
  g.fillStyle="#ffffff24";
  for(let i=0;i<14;i+=1){const a=i*TAU/14+.11,b=a+TAU/28;g.beginPath();g.moveTo(90,60);g.lineTo(90+Math.cos(a)*170,60+Math.sin(a)*170);g.lineTo(90+Math.cos(b)*170,60+Math.sin(b)*170);g.closePath();g.fill();}
  g.fillStyle="#00000026";g.beginPath();
  for(let r=0;r<7;r++)for(let i=0;i<24;i++){const x=i*8+(r%2)*4,y=H-r*7,s=2.9-r*.4;g.moveTo(x+s,y);g.arc(x,y,s,0,TAU);}
  g.fill();
  const h=g.createRadialGradient(90,60,10,90,60,66);h.addColorStop(0,fade(glow,.75));h.addColorStop(1,fade(glow,0));g.fillStyle=h;g.fillRect(0,0,W,H);
}
function podium(g,skin) {
  const [outer,inner]=levels[level(skin)];
  oval(g,90,119,57,13,edge);oval(g,90,118,53.5,10.5,outer);oval(g,90,113,57,12,edge);oval(g,90,112.5,53.5,9.4,inner);oval(g,90,111.4,45,6.6,"#ffffff3d");
}
// Değer yıldızları ve parıltılar
function shine(g,skin,places) {
  const n=level(skin);
  for(let i=0;i<n;i++){starPath(g,15+i*15,15,7.6);g.lineJoin="round";g.strokeStyle=edge;g.lineWidth=4;g.stroke();g.fillStyle="#ffd94a";g.fill();}
  places.slice(0,n+1).forEach(([x,y,r])=>{starPath(g,x,y,r,4,.2,0);g.fillStyle="#ffffff";g.fill();});
}

function ball(g,skin) {
  backdrop(g,skin,skin.glow);podium(g,skin);
  oval(g,90,111.5,27,4.6,"#00000059");
  art.ball(g,90,65,44,-.22,skin);
  g.save();g.lineCap="round";g.strokeStyle="#ffffffb8";g.lineWidth=5;g.beginPath();g.arc(90,65,34,Math.PI*1.12,Math.PI*1.36);g.stroke();
  g.beginPath();g.arc(90,65,34,Math.PI*1.43,Math.PI*1.46);g.stroke();g.restore();
  shine(g,skin,[[142,28,9],[38,84,6.5],[152,72,5.5],[128,14,4.5],[28,54,5]]);
}
function shirt(g,skin) {
  backdrop(g,skin,skin.stripe);
  g.save();g.translate(90,91);g.scale(1.95,1.95);art.portrait(g,skin);g.restore();
  shine(g,skin,[[160,22,8],[20,74,6],[164,78,5],[148,104,4],[30,104,4.5]]);
}
function scene(g,skin,view) {
  stadium.preview(g,skin,view,{width:W,height:H});
  const f=g.createLinearGradient(0,86,0,H);f.addColorStop(0,"#00000000");f.addColorStop(1,"#00081a66");g.fillStyle=f;g.fillRect(0,86,W,44);
  shine(g,skin,[[128,12,6],[112,20,3.6],[70,32,4.4],[142,24,3.6],[84,8,3]]);
}
window.shopArt={W,H,ball,shirt,scene,level};
})();
