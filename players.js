"use strict";

// Oyuncular ve top (K-033): kaleci, şutör, robot, baraj ve dönen top. Hepsi kodla çizilir; dış resim, gerçek kişi veya marka yok.
// Burada yalnızca görüntü vardır: yer, açı ve zaman oyundan gelir, sonuç ve zar buraya uğramaz.
// Baş, gövde ve top bir kez küçük bir tuvale çizilip saklanır; kol ve bacaklar her karede çizilir (K-021).
(() => {
const TAU=Math.PI*2,edge="#101a26",boot="#ffffff";
const mix=(a,b,t)=>a+(b-a)*t,clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const {fade}=window.stadiumArt.colors;
const shade=(color,k)=>{const m=fade(color,1).match(/[\d.]+/g);return `rgb(${m.slice(0,3).map(v=>Math.round(clamp(v*k,0,255))).join()})`;};
const tint=(color,t)=>{const m=fade(color,1).match(/[\d.]+/g);return `rgb(${m.slice(0,3).map(v=>Math.round(mix(Number(v),255,t))).join()})`;};

function oval(g,x,y,rx,ry,fill,angle=0) {g.beginPath();g.ellipse(x,y,rx,ry,angle,0,TAU);g.fillStyle=fill;g.fill();}
function poly(g,points,fill,stroke,width=1) {
  g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();
  if(fill){g.fillStyle=fill;g.fill();}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}
}
function lines(g,list,width,color) {
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();
  for(const [a,...rest] of list){g.moveTo(a[0],a[1]);for(const p of rest)g.lineTo(p[0],p[1]);}
  g.stroke();
}
const along=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];

const shift=(g,x,y)=>g.transform(1,0,0,1,x,y); // gövdenin içindeki parçaların yeri; oyuncunun kendi yeri translate ile verilir

// Saklanan parça: ekrandaki gerçek büyüklüğünde bir kez çizilir; daha büyüğü gerekince aynı tuval büyütülür.
const stamps=new Map();
function stamp(ctx,key,box,draw) {
  const m=ctx.getTransform(),scale=Math.hypot(m.a,m.b),need=Math.ceil(scale*4-.01)/4;
  let entry=stamps.get(key);
  if(!entry||entry.detail*1.1<scale) { // kameranın kısa yaklaşması parçayı yeniden çizdirmez
    const canvas=entry?.canvas??document.createElement("canvas");
    canvas.width=Math.ceil(box.w*need);canvas.height=Math.ceil(box.h*need);
    const g=canvas.getContext("2d");
    g.setTransform(need,0,0,need,-box.x*need,-box.y*need);g.lineCap="round";g.lineJoin="round";
    draw(g);
    if(stamps.size>160&&!entry)stamps.delete(stamps.keys().next().value); // eski formaların parçaları birikmesin
    stamps.set(key,entry={canvas,detail:need,w:canvas.width/need,h:canvas.height/need});
  }
  ctx.drawImage(entry.canvas,box.x,box.y,entry.w,entry.h);
}
const stamped=key=>stamps.has(key);

// --- Yüzler ---
const headBox={x:-17,y:-19,w:34,h:36};
function hairCap(g,color,style) {
  g.fillStyle=color;g.strokeStyle=edge;g.lineWidth=1.3;g.beginPath();
  if(style==="quiff"){g.moveTo(-11.6,-1);g.quadraticCurveTo(-14,-12,-4,-13);g.quadraticCurveTo(2,-18,10,-13.4);g.quadraticCurveTo(14,-9,11.6,-1);g.quadraticCurveTo(10,-6,6,-7);g.quadraticCurveTo(-2,-5,-8,-6.6);g.quadraticCurveTo(-10,-5,-11.6,-1);}
  else if(style==="curly"){for(const [x,y] of [[-10,-6],[-6.5,-10.5],[0,-12.4],[6.5,-10.5],[10,-6]]){g.moveTo(x+4.6,y);g.arc(x,y,4.6,0,TAU);}}
  else if(style==="flat"){g.moveTo(-11.4,-2);g.lineTo(-11,-12);g.lineTo(-7,-15);g.lineTo(8,-15);g.lineTo(11,-12);g.lineTo(11.4,-2);g.lineTo(9,-6.4);g.lineTo(-9,-6.4);}
  else if(style==="mohawk"){g.moveTo(-4,-9);g.lineTo(-4.6,-15);g.lineTo(-1.6,-13.6);g.lineTo(0,-17.6);g.lineTo(1.8,-13.6);g.lineTo(4.6,-15);g.lineTo(4,-9);}
  else if(style==="band"){g.arc(0,-2.4,11.9,Math.PI,0);g.quadraticCurveTo(0,-9,-11.9,-2.4);}
  else{g.arc(0,-2,11.8,Math.PI*1.02,-.02*Math.PI);g.quadraticCurveTo(6,-8.4,0,-7.6);g.quadraticCurveTo(-7,-8.4,-11.8,-2);}
  g.closePath();g.fill();if(style!=="curly")g.stroke();
}
// mood: focus (bekliyor), strain (uzanıyor), happy (kurtardı), sad (gol yedi), relief (dışarı gitti), scared (baraj), brace (baraj zıplıyor)
function face(g,mood,skin,hair,style) {
  for(const s of [-1,1]){oval(g,s*11.6,1.4,3.3,3.9,edge);oval(g,s*11.4,1.4,2.2,2.8,shade(skin,.86));}
  oval(g,0,0,12.6,13.1,edge);
  const f=g.createRadialGradient(-4,-5,2,0,0,14);f.addColorStop(0,tint(skin,.28));f.addColorStop(.6,skin);f.addColorStop(1,shade(skin,.8));
  oval(g,0,0,11.4,11.9,f);
  hairCap(g,hair,style);
  if(style==="band"){g.fillStyle="#ff5a4d";g.fillRect(-11.4,-6.6,22.8,3);}
  const eyeY=.6,shut=mood==="sad"||mood==="brace"||mood==="happy";
  if(shut) {
    g.strokeStyle=edge;g.lineWidth=1.7;
    for(const s of [-1,1]){g.beginPath();if(mood==="happy")g.arc(s*4.5,eyeY+1.6,2.7,Math.PI*1.1,-.1*Math.PI);else if(mood==="sad")g.arc(s*4.5,eyeY-1,2.6,.12*Math.PI,.88*Math.PI);else{g.moveTo(s*2.4,eyeY+.6);g.lineTo(s*6.6,eyeY-1.6);g.moveTo(s*2.4,eyeY+.6);g.lineTo(s*6.8,eyeY+1.8);}g.stroke();}
  } else for(const s of [-1,1]){oval(g,s*4.5,eyeY,3.4,mood==="scared"||mood==="strain"?4.3:3.8,edge);oval(g,s*4.5,eyeY,2.7,mood==="scared"||mood==="strain"?3.6:3.1,"#ffffff");}
  const brow={focus:[-3.1,-4.8],strain:[-3.3,-5.6],happy:[-6,-5.2],sad:[-5.6,-3],relief:[-6.2,-5.6],scared:[-7,-4.6],brace:[-3,-4.6]}[mood];
  g.strokeStyle=shade(hair,.8);g.lineWidth=1.9;g.beginPath();for(const s of [-1,1]){g.moveTo(s*2.2,brow[0]);g.lineTo(s*7,brow[1]);}g.stroke();
  oval(g,0,4.2,1.7,1.1,shade(skin,.74));
  g.strokeStyle=edge;g.lineWidth=1.3;
  const mouth=(w,h,up,fill)=>{g.beginPath();g.moveTo(-w,7);g.quadraticCurveTo(0,7+(up?h:-h)*1.9,w,7);if(fill){g.closePath();g.fillStyle=fill;g.fill();}g.stroke();};
  if(mood==="happy"){mouth(5,3,true,"#ffffff");}
  else if(mood==="sad"){g.beginPath();g.arc(0,10.2,3.4,Math.PI*1.12,-.12*Math.PI);g.stroke();oval(g,7.6,5.2,1.3,2,"#8fe0ff");}
  else if(mood==="strain"){g.fillStyle="#ffffff";g.beginPath();g.ellipse(0,7.8,3.8,2.2,0,0,TAU);g.fill();g.stroke();g.lineWidth=.7;g.beginPath();g.moveTo(-3.6,7.8);g.lineTo(3.6,7.8);g.stroke();}
  else if(mood==="scared"||mood==="brace"){g.lineWidth=1.4;g.beginPath();g.moveTo(-3.8,8);for(let i=1;i<=6;i++)g.lineTo(-3.8+i*1.27,8+(i%2?-1.1:.9));g.stroke();}
  else if(mood==="relief"){oval(g,0,8,1.9,1.7,edge);oval(g,0,8.2,1.1,1,"#7c1f28");}
  else{g.beginPath();g.moveTo(-2.8,7.8);g.quadraticCurveTo(1,8.8,3.4,7);g.stroke();}
  if(mood!=="sad"&&mood!=="strain")for(const s of [-1,1])oval(g,s*8,4.4,1.9,1.2,"#ff7a5c45");
}
// Göz bebekleri canlıdır: bakılan yöne kayar.
function pupils(ctx,mood,[lx,ly]) {
  if(mood==="sad"||mood==="brace"||mood==="happy")return;
  ctx.beginPath();for(const s of [-1,1]){const x=s*4.5+lx*1.1,y=.8+ly*1.3;ctx.moveTo(x+1.7,y);ctx.arc(x,y,1.7,0,TAU);}
  ctx.fillStyle=edge;ctx.fill();
}

// --- Forma ---
function nationalKit(ctx,skin,x,y,w,h) {
  ctx.save();ctx.translate(x,y);ctx.scale(w,h);ctx.fillStyle=skin.stripe;
  switch(skin.national) {
    case "argentina":for(const u of [.08,.42,.76])ctx.fillRect(u,0,.17,1);break;
    case "turkey":
      ctx.fillRect(0,.27,1,.27);oval(ctx,.43,.405,.075,.075,"#fff");oval(ctx,.455,.385,.059,.059,skin.stripe);
      poly(ctx,Array.from({length:10},(_,i)=>{const a=i*Math.PI/5-Math.PI/2,r=i%2?.022:.05;return [.56+Math.cos(a)*r,.405+Math.sin(a)*r];}),"#fff");break;
    case "portugal":ctx.fillRect(0,.84,1,.16);ctx.fillRect(0,0,.12,.14);ctx.fillRect(.88,0,.12,.14);break;
    case "france":ctx.fillRect(.42,0,.16,.075);ctx.fillStyle="#fff";ctx.fillRect(.42,.075,.16,.04);break;
    default:ctx.fillRect(0,0,.12,.13);ctx.fillRect(.88,0,.12,.13);ctx.fillRect(.38,0,.24,.065);
  }
  ctx.restore();
}
const torsoPath=(g,[a,b,c,h])=>{g.beginPath();g.moveTo(-a,0);g.quadraticCurveTo(0,-3.4,a,0);g.lineTo(b,h*.36);g.lineTo(c,h);g.quadraticCurveTo(0,h+2.4,-c,h);g.lineTo(-b,h*.36);g.closePath();};
function shirtBody(g,size,shirt,pattern) {
  const [,b,,h]=size;
  torsoPath(g,size);g.fillStyle=shirt.body;g.fill();
  g.save();torsoPath(g,size);g.clip();pattern(g,b,h);
  const f=g.createLinearGradient(-b,0,b,0);f.addColorStop(0,"#ffffff38");f.addColorStop(.35,"#ffffff00");f.addColorStop(.62,"#00000000");f.addColorStop(1,"#00102047");g.fillStyle=f;g.fillRect(-b,-5,2*b,h+10);
  g.restore();
  torsoPath(g,size);g.strokeStyle=edge;g.lineWidth=1.9;g.stroke();
}

// --- Kaleci ---
// (x, y) kalecinin orta noktasıdır; ayaklar 39 birim altında, eller 28 birim yanlardadır (keeperRules'taki kurtarış alanı).
// reach: eldivenlerin uzandığı yer {x, y, amount}. Kol boyu sınırlıdır, yetişemediği topa uzanır ama değmez (short).
const keeperTorso=[11.4,12.6,9.6,24],keeperBox={x:-16,y:-6,w:32,h:36},gloveBox={x:-9,y:-10,w:18,h:20};
function keeperShirt(g,kit) {
  shirtBody(g,keeperTorso,kit,(c,b,h)=>{
    if(kit.national)nationalKit(c,kit,-b,-2,2*b,h+3);
    else{c.fillStyle=kit.stripe;c.fillRect(-b,h*.44,2*b,5.4);c.fillStyle=tint(kit.stripe,.35);c.fillRect(-b,h*.44,2*b,1.4);poly(c,[[-4.6,-3],[4.6,-3],[0,3.6]],kit.sleeves);}
  });
}
const starterShirt={body:"#ffb34e",sleeves:"#e98b43",stripe:"#f7d06f"};
function glove(g) {
  g.beginPath();g.moveTo(-4.4,6.6);g.lineTo(-5.8,.6);g.quadraticCurveTo(-8,-1.6,-6.6,-3.4);g.quadraticCurveTo(-5,-4.4,-4,-2.4);g.lineTo(-4,-6);g.quadraticCurveTo(-2.8,-8.4,-1.4,-6.6);g.quadraticCurveTo(0,-9.2,1.6,-6.8);
  g.quadraticCurveTo(3.2,-8.4,4.2,-5.8);g.quadraticCurveTo(6.4,-6,5.8,-2.6);g.lineTo(4.6,6.6);g.closePath();
  g.fillStyle="#ffffff";g.fill();g.strokeStyle=edge;g.lineWidth=1.6;g.stroke();
  g.fillStyle="#38d39f";g.fillRect(-3.6,3.6,7.4,2.6);oval(g,.1,-1.4,2.6,2.6,"#38d39f");
}
// İki kol: omuz, dirsek ve el; kalecinin kendi eksenindedir.
function keeperArms({x,y,lean=0,reach=null,bob=0}) {
  const cos=Math.cos(lean),sin=Math.sin(lean),armLength=30;
  return [-1,1].map(s=>{
    const from=[s*10.6,-10.4+bob];let hand=[s*27.6,-13.6+bob*1.6];
    if(reach&&reach.amount>0) {
      const dx=reach.x-x,dy=reach.y-y,local=[dx*cos+dy*sin+s*5,-dx*sin+dy*cos],far=Math.hypot(local[0]-from[0],local[1]-from[1]),k=Math.min(1,armLength/far,reach.short?Math.max(.2,1-15/far):1);
      hand=along(hand,[mix(from[0],local[0],k),mix(from[1],local[1],k)],reach.amount);
    }
    const ax=hand[0]-from[0],ay=hand[1]-from[1],d=Math.hypot(ax,ay)||1,bend=Math.sqrt(Math.max(0,225-d*d/4))*.62;
    return [from,[(from[0]+hand[0])/2-ay/d*bend*-s,(from[1]+hand[1])/2+ax/d*bend*s*(ax*s<0?-1:1)],hand];
  });
}
const keeperMoods=["focus","strain","happy","sad","relief"];
const keeperHead=(ctx,mood)=>stamp(ctx,"kaleci-bas:"+mood,headBox,g=>face(g,mood,"#e9b88f","#4a2f22","quiff"));
function keeper(ctx,{x,y,lean=0,time=0,shirt=null,mood="focus",reach=null,look=[0,0],ground,hat=null,dizzy=0}) {
  const kit=shirt??starterShirt,upright=1-Math.min(1,Math.abs(lean)),step=Math.sin(time*10)*3*upright,bob=Math.abs(Math.sin(time*5))*1.3*upright*(mood==="focus"?1:0);
  oval(ctx,x,ground,mix(37,30,upright),5.6,"#04120d70");
  ctx.save();ctx.translate(x,y);ctx.rotate(lean);
  ctx.lineCap="round";ctx.lineJoin="round";
  const flying=mood==="strain"?1-upright:0,side=Math.sign(lean)||1;
  // Uçarken öndeki bacak uzar, arkadaki bükülür.
  const legs=[-1,1].map(s=>{const front=s===-side;return [[s*5,11],[s*mix(10,front?6:12,flying)+s*step*.5*-1,mix(24,front?25:20,flying)],[s*mix(15,front?7:15,flying)-s*step*-1*.4,mix(36.6,front?38:31,flying)]];});
  const arms=keeperArms({x,y,lean,reach,bob});
  lines(ctx,legs,9.4,edge);
  lines(ctx,legs.map(([h,k])=>[h,k]),6.6,"#e6b48d");
  lines(ctx,legs.map(([,k,f])=>[along(k,f,.12),f]),7,kit.sleeves);
  lines(ctx,legs.map(([h,k])=>[h,along(h,k,.62)]),9,"#26324a");
  lines(ctx,legs.map(([,,f],i)=>[f,[f[0]+(i?4.4:-4.4),f[1]+.6]]),7.4,edge);
  lines(ctx,legs.map(([,,f],i)=>[f,[f[0]+(i?4.2:-4.2),f[1]+.2]]),4.8,boot);
  lines(ctx,arms,8.8,edge);lines(ctx,arms,6.2,kit.sleeves);
  ctx.save();shift(ctx,0,-13+bob);
  const id=[kit.body,kit.sleeves,kit.stripe,kit.national??""].join();
  stamp(ctx,"kaleci:"+id,keeperBox,g=>keeperShirt(g,kit));
  ctx.restore();
  arms.forEach(([,elbow,hand],i)=>{
    ctx.save();shift(ctx,hand[0],hand[1]);ctx.rotate(Math.atan2(hand[1]-elbow[1],hand[0]-elbow[0])+Math.PI/2);if(i)ctx.scale(-1,1);
    stamp(ctx,"eldiven",gloveBox,glove);ctx.restore();
  });
  // Baş, uçarken topa döner
  ctx.save();shift(ctx,mood==="sad"?1:0,-25.4+bob+(mood==="sad"?2:0));ctx.rotate(-lean*.25*flying);
  keeperHead(ctx,mood);
  pupils(ctx,mood,look);
  // Golden sonra şapka fırlar, başın çevresinde yıldızlar döner (K-039).
  if(hat) {
    ctx.save();if(dizzy>0){const t=Math.min(dizzy,1);ctx.translate(26*t,-70*t+92*t*t);ctx.rotate(t*5);}
    stamp(ctx,"sapka:"+hat,hatBox,hats[hat]);ctx.restore();
  }
  if(dizzy>.25)for(let i=0;i<3;i++){const a=dizzy*5+i*TAU/3;ctx.save();shift(ctx,Math.cos(a)*17,-13+Math.sin(a)*4.5);dizzyStar(ctx);ctx.restore();}
  ctx.restore();ctx.restore();
}
const dizzyStar=ctx=>stamp(ctx,"baş-yıldızı",{x:-5,y:-5,w:10,h:10},g=>poly(g,Array.from({length:10},(_,k)=>{const b=k*Math.PI/5-Math.PI/2,r=k%2?1.9:4;return [Math.cos(b)*r,Math.sin(b)*r];}),"#ffd94a",edge,1.1));
// Kalecinin şapkaları: her seride sırayla değişir. Başın orta noktasına göre çizilir, saçın üstüne oturur.
const hatBox={x:-22,y:-42,w:44,h:42};
const hats={
  party(g){poly(g,[[-9,-9],[2,-35],[10,-8]],"#ff5a7a",edge,2);g.save();g.beginPath();g.moveTo(-9,-9);g.lineTo(2,-35);g.lineTo(10,-8);g.closePath();g.clip();for(const [y,c] of [[-14,"#ffd94a"],[-22,"#46d7ff"],[-30,"#8ee04b"]]){g.strokeStyle=c;g.lineWidth=3.4;g.beginPath();g.moveTo(-12,y+2);g.lineTo(14,y-2);g.stroke();}g.restore();oval(g,2,-35,4.6,4.6,edge);oval(g,2,-35,3.2,3.2,"#fff3a8");},
  cap(g){g.beginPath();g.moveTo(-12,-7);g.quadraticCurveTo(-12,-20,0,-20);g.quadraticCurveTo(12,-20,12,-7);g.closePath();g.fillStyle="#2f7be0";g.fill();g.strokeStyle=edge;g.lineWidth=2;g.stroke();poly(g,[[6,-10],[21,-8.4],[20,-4.6],[5,-6]],"#ffd94a",edge,2);oval(g,0,-20,2.4,1.8,"#ffd94a");oval(g,-2,-13,3.6,3.6,"#ffffff");},
  propeller(g){for(const [a,b,c] of [[-12,-4,"#ff5a4d"],[-4,4,"#ffd94a"],[4,12,"#46c8ff"]]){g.beginPath();g.moveTo(a,-8);g.quadraticCurveTo(a*.9,-19,a<0?-1:1,-20);g.quadraticCurveTo(b*.9,-19,b,-8);g.closePath();g.fillStyle=c;g.fill();}g.beginPath();g.moveTo(-12.4,-8);g.quadraticCurveTo(-11,-20.6,0,-20.6);g.quadraticCurveTo(11,-20.6,12.4,-8);g.closePath();g.strokeStyle=edge;g.lineWidth=2;g.stroke();lines(g,[[[0,-20],[0,-27]]],2.6,edge);for(const s of [-1,1]){oval(g,s*7.6,-28,7.8,3,edge);oval(g,s*7.6,-28,6.2,1.7,s<0?"#8ee04b":"#ff9a2b");}oval(g,0,-28,2.2,2.2,edge);},
  crown(g){poly(g,[[-12,-7],[-14,-23],[-6.6,-15.4],[0,-27],[6.6,-15.4],[14,-23],[12,-7]],"#ffc52e",edge,2.2);g.fillStyle="#ffe37a";g.fillRect(-11,-11,22,2.4);for(const [x,c] of [[-6.4,"#46c8ff"],[0,"#ff5a7a"],[6.4,"#8ee04b"]])oval(g,x,-9,1.9,1.9,c);for(const [x,y] of [[-14,-23],[0,-27],[14,-23]])oval(g,x,y,2,2,"#fff3a8");},
  pirate(g){g.beginPath();g.moveTo(-19,-8);g.quadraticCurveTo(-15,-14,-11,-16);g.quadraticCurveTo(0,-32,11,-16);g.quadraticCurveTo(15,-14,19,-8);g.quadraticCurveTo(0,-14,-19,-8);g.closePath();g.fillStyle="#26304a";g.fill();g.strokeStyle=edge;g.lineWidth=2.2;g.stroke();g.strokeStyle="#ffd94a";g.lineWidth=1.8;g.beginPath();g.moveTo(-17,-9.4);g.quadraticCurveTo(0,-15.4,17,-9.4);g.stroke();oval(g,0,-20,3.8,3.4,"#ffffff");oval(g,-1.4,-20.2,1,1.1,edge);oval(g,1.4,-20.2,1,1.1,edge);g.fillStyle="#ffffff";g.fillRect(-1.7,-17.4,3.4,2);},
  chef(g){for(const [x,y,r] of [[-7.4,-22,6.6],[0,-26,7.6],[7.4,-22,6.6]])oval(g,x,y,r+1.8,r+1.8,edge);g.fillStyle=edge;g.fillRect(-11.6,-20,23.2,13);for(const [x,y,r] of [[-7.4,-22,6.6],[0,-26,7.6],[7.4,-22,6.6]])oval(g,x,y,r,r,"#ffffff");g.fillStyle="#ffffff";g.fillRect(-9.8,-21,19.6,12.4);g.fillStyle="#d8e2ee";g.fillRect(-9.8,-11.4,19.6,2.8);},
  wizard(g){poly(g,[[-11,-9],[-3,-28],[6,-37],[4,-26],[11,-9]],"#6a46d8",edge,2.2);oval(g,0,-8.6,18,4.2,edge);oval(g,0,-8.8,15.8,2.6,"#8a68f0");for(const [x,y,r] of [[-3,-17,2.6],[3.6,-23,1.9],[5,-13.6,1.7]])poly(g,Array.from({length:10},(_,i)=>{const a=i*Math.PI/5-Math.PI/2,q=i%2?r*.45:r;return [x+Math.cos(a)*q,y+Math.sin(a)*q];}),"#ffe37a");}
};

// --- Şutör (arkadan) ve robot ---
// pose: kalça, omuz, sol ve sağ diz, ayak, dirsek, el (strikerPoses). Birimler oyundaki eski ölçülerdir.
const backBox={x:-18,y:-20,w:36,h:36},torsoBox={x:-19,y:-6,w:38,h:46};
// Her robotun başının üstü ayrıdır (K-039).
const robotTops={
  ball(g){lines(g,[[[0,-10],[0,-15]]],3.4,edge);lines(g,[[[0,-10],[0,-15]]],1.5,"#c9d6e4");oval(g,0,-16,3.1,3.1,edge);oval(g,0,-16,2.1,2.1,"#ff5a4d");oval(g,-.6,-16.6,.7,.7,"#ffffff");},
  bolt(g){poly(g,[[1,-19.4],[-5,-12.4],[-1,-12.4],[-2.4,-8],[5,-14.6],[1,-14.6]],"#ffe14a",edge,1.5);},
  fin(g,kit){poly(g,[[-3.4,-9],[-2.4,-18],[3,-18],[3.8,-9]],kit.stripe,edge,1.8);for(const y of [-15.4,-12.6])lines(g,[[[-2.4,y],[2.8,y]]],1,edge);},
  cap(g){g.beginPath();g.ellipse(0,-10.6,10.6,7.2,0,Math.PI,0);g.closePath();g.fillStyle="#ffffff";g.fill();g.strokeStyle=edge;g.lineWidth=1.7;g.stroke();g.fillStyle="#1f3f8a";g.fillRect(-10.6,-11.8,21.2,2.8);g.strokeRect(-10.6,-11.8,21.2,2.8);oval(g,0,-14.6,1.7,1.7,"#ffc52e");},
  horns(g){for(const s of [-1,1]){lines(g,[[[s*6,-9],[s*8.4,-15.4]]],3.6,edge);lines(g,[[[s*6,-9],[s*8.4,-15.4]]],1.6,"#c9d6e4");oval(g,s*8.6,-16,2.6,2.6,edge);oval(g,s*8.6,-16,1.7,1.7,"#8ee04b");}},
  spin(g){lines(g,[[[0,-10],[0,-15]]],3,edge);for(const s of [-1,1]){oval(g,s*5.4,-16,6,2.3,edge);oval(g,s*5.4,-16,4.6,1.2,"#ff9a2b");}oval(g,0,-16,1.7,1.7,edge);}
};
function backHead(g,kit) {
  if(kit.robot) {
    (robotTops[kit.top]??robotTops.ball)(g,kit);
    for(const s of [-1,1]){g.fillStyle=edge;g.fillRect(s*12-2.6,-3.4,5.2,8.8);g.fillStyle="#ffd35c";g.fillRect(s*12-1.5,-2.2,3,6.4);}
    const box=(i,r,fill)=>{g.beginPath();g.moveTo(-11+i+r,-11+i);g.arcTo(11-i,-11+i,11-i,10-i,r);g.arcTo(11-i,10-i,-11+i,10-i,4);g.arcTo(-11+i,10-i,-11+i,-11+i,4);g.arcTo(-11+i,-11+i,11-i,-11+i,r);g.closePath();g.fillStyle=fill;g.fill();};
    box(0,9,edge);const f=g.createLinearGradient(-10,-9,10,9);f.addColorStop(0,"#f4f8fc");f.addColorStop(.5,kit.metal??"#b9c7d8");f.addColorStop(1,shade(kit.metal??"#b9c7d8",.62));box(1.5,7.6,f);
    g.fillStyle=edge;g.fillRect(-6.4,-3.6,12.8,7);for(let i=0;i<4;i++){g.fillStyle=i===3?"#ffd35c":kit.led??"#46e6ff";g.fillRect(-5.2+i*2.8,-2.4,1.8,4.6);}
    for(const [x,y] of [[-7.6,-7],[7.6,-7],[-7.6,6.4],[7.6,6.4]])oval(g,x,y,.95,.95,"#5a6b82");
    return;
  }
  for(const s of [-1,1]){oval(g,s*11.4,2.4,3.2,3.9,edge);oval(g,s*11.2,2.4,2.1,2.8,shade(kit.skin,.9));}
  oval(g,0,0,12.2,12.8,edge);oval(g,0,0,11,11.6,kit.skin);
  g.save();g.beginPath();g.ellipse(0,0,11,11.6,0,0,TAU);g.clip();
  g.fillStyle=kit.hair;g.beginPath();g.moveTo(-13,-14);g.lineTo(13,-14);g.lineTo(13,3);g.quadraticCurveTo(9,7.6,5,6.6);g.quadraticCurveTo(0,10,-5,6.6);g.quadraticCurveTo(-9,7.6,-13,3);g.closePath();g.fill();
  g.strokeStyle="#ffffff24";g.lineWidth=1.6;for(const x of [-6,-1,4]){g.beginPath();g.moveTo(x,-10);g.quadraticCurveTo(x-2.4,-3,x-1,4);g.stroke();}
  g.restore();
  g.fillStyle=kit.hair;g.strokeStyle=edge;g.lineWidth=1.3;g.beginPath();g.moveTo(-8,-10);g.quadraticCurveTo(-4,-17,1,-13.6);g.quadraticCurveTo(6,-18.4,9,-9.6);g.quadraticCurveTo(2,-12,-8,-10);g.closePath();g.fill();g.stroke();
  g.strokeStyle=edge;g.lineWidth=4.2;g.beginPath();g.moveTo(-10.8,-3.4);g.quadraticCurveTo(0,.4,10.8,-3.4);g.stroke();g.strokeStyle=kit.band;g.lineWidth=2.6;g.stroke();
}
function backTorso(g,kit) {
  if(kit.robot) {
    const plate=(i,fill)=>{g.beginPath();g.moveTo(-15+i,2+i);g.quadraticCurveTo(-14+i,-3+i,-9,-3+i);g.lineTo(9,-3+i);g.quadraticCurveTo(14-i,-3+i,15-i,2+i);g.lineTo(11.6-i,32-i);g.lineTo(-11.6+i,32-i);g.closePath();g.fillStyle=fill;g.fill();};
    plate(0,edge);const f=g.createLinearGradient(-14,0,14,30);f.addColorStop(0,tint(kit.body,.4));f.addColorStop(.5,kit.body);f.addColorStop(1,shade(kit.body,.62));plate(1.5,f);
    g.fillStyle=edge;g.fillRect(-8.6,3,17.2,14.6);g.fillStyle="#0c2740";g.fillRect(-7.4,4.2,14.8,12.2);
    g.font="900 13px system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillStyle="#7df3ff";g.fillText(kit.number,0,11);
    for(let i=0;i<3;i++){g.fillStyle=edge;g.fillRect(-6,20.4+i*3.2,12,1.8);}
    for(const s of [-1,1]){oval(g,s*11.4,3,1.2,1.2,"#ffd35c");oval(g,s*9.2,27,1.2,1.2,"#ffd35c");}
    return;
  }
  shirtBody(g,[13.6,15,11.6,32],kit,(c,b,h)=>{c.fillStyle=kit.stripe;c.fillRect(-b,h-4,2*b,2.4);poly(c,[[-b,-4],[-b+6.4,-4],[-b+1.4,h],[-b-4,h]],kit.sleeves);poly(c,[[b,-4],[b-6.4,-4],[b-1.4,h],[b+4,h]],kit.sleeves);});
  g.font="900 17px system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";g.lineJoin="round";
  g.strokeStyle="#ffffff";g.lineWidth=2.6;g.strokeText(kit.number,0,15);g.fillStyle=kit.stripe;g.fillText(kit.number,0,15);
}
function striker(ctx,pose,kit,name) {
  const [hip,shoulder,kneeL,footL,kneeR,footR,elbowL,handL,elbowR,handR]=pose;
  const legs=[[[hip[0]-6,hip[1]+1],kneeL,footL],[[hip[0]+6,hip[1]+1],kneeR,footR]],arms=[[[shoulder[0]-12,shoulder[1]+4],elbowL,handL],[[shoulder[0]+12,shoulder[1]+4],elbowR,handR]];
  ctx.lineCap="round";ctx.lineJoin="round";
  if(kit.robot) {
    lines(ctx,legs,9.6,edge);lines(ctx,arms,8.2,edge);lines(ctx,legs,6.4,"#9fb0c6");lines(ctx,arms,5.2,"#9fb0c6");
    lines(ctx,legs.map(([,k,f])=>[along(k,f,.3),f]),7.2,kit.body);
    for(const [,joint] of [...legs,...arms]){oval(ctx,joint[0],joint[1],5,5,edge);oval(ctx,joint[0],joint[1],3.4,3.4,"#ffd35c");}
    lines(ctx,legs.map(([,,f])=>[[f[0]-1.4,f[1]],[f[0]+4.4,f[1]+.6]]),9.2,edge);lines(ctx,legs.map(([,,f])=>[[f[0]-1.4,f[1]-.4],[f[0]+4.2,f[1]]]),6.2,"#e8f0f8");
    for(const [,,hand] of arms){oval(ctx,hand[0],hand[1],5,5,edge);oval(ctx,hand[0],hand[1],3.5,3.5,"#e8f0f8");}
  } else {
    lines(ctx,legs,10.6,edge);lines(ctx,arms,8.8,edge);
    lines(ctx,[...legs.map(([h,k])=>[h,k]),...arms],6.6,kit.skin);
    lines(ctx,legs.map(([,k,f])=>[along(k,f,.22),f]),7.6,kit.socks);
    lines(ctx,legs.map(([,k,f])=>[along(k,f,.2),along(k,f,.26)]),7.6,kit.stripe);
    lines(ctx,legs.map(([h,k])=>[h,along(h,k,.62)]),10.4,kit.shorts);
    lines(ctx,arms.map(([s,e])=>[s,along(s,e,.72)]),8,edge);lines(ctx,arms.map(([s,e])=>[s,along(s,e,.68)]),6.8,kit.sleeves);
    lines(ctx,legs.map(([,,f])=>[[f[0]-1,f[1]],[f[0]+4,f[1]+.8]]),9,edge);lines(ctx,legs.map(([,,f])=>[[f[0]-1,f[1]-.2],[f[0]+3.8,f[1]+.4]]),6,kit.boots);
  }
  const dx=hip[0]-shoulder[0],dy=hip[1]+3-shoulder[1],length=Math.hypot(dx,dy);
  ctx.save();shift(ctx,shoulder[0],shoulder[1]);ctx.rotate(-Math.atan2(dx,dy));
  ctx.save();ctx.scale(1,length/32);stamp(ctx,"govde:"+name,torsoBox,g=>backTorso(g,kit));ctx.restore();
  shift(ctx,0,-12.4);stamp(ctx,"bas:"+name,backBox,g=>backHead(g,kit));
  ctx.restore();
}


// --- Baraj: beş ayrı oyuncu, elleri önde kavuşmuş ---
const wallBox={x:-24,y:-110,w:48,h:116};
const wallMen=[["#e9b88f","#2a201c","flat"],["#8d5a3c","#17120f","curly"],["#ffd9b8","#d99a3d","quiff"],["#c98a62","#33231b","mohawk"],["#6d4430","#17120f","band"]];
function wallMan(g,index,jumping) {
  const [skin,hair,style]=wallMen[index%wallMen.length],kit={body:"#f3f7fb",sleeves:"#2f6fc0",stripe:"#2f6fc0"};
  const tuck=jumping?1:0,legs=[-1,1].map(s=>[[s*6,-40],[s*(8+tuck*2),-23+tuck],[s*(9-tuck*5),-5+tuck*1]]);
  lines(g,legs,10.6,edge);lines(g,legs.map(([h,k])=>[h,k]),7,skin);lines(g,legs.map(([,k,f])=>[along(k,f,.18),f]),7.6,"#2f6fc0");lines(g,legs.map(([,k,f])=>[along(k,f,.16),along(k,f,.24)]),7.6,"#ffffff");
  lines(g,legs.map(([h,k])=>[h,along(h,k,.7)]),10.4,"#1d3f7a");
  lines(g,legs.map(([,,f],i)=>[f,[f[0]+(i?4.6:-4.6),f[1]+1]]),8.8,edge);lines(g,legs.map(([,,f],i)=>[f,[f[0]+(i?4.4:-4.4),f[1]+.6]]),5.8,["#ff5a4d","#ffd35c","#38d39f","#ff8a3d","#b98aff"][index%5]);
  g.save();g.translate(0,-73);
  shirtBody(g,[12.6,14.2,11.2,34],kit,(c,b,h)=>{poly(c,[[-b,-4],[-b+7,-4],[b,h*.8],[b,h],[b-7,h],[-b,4]],"#2f6fc0");});
  g.restore();
  const arms=[-1,1].map(s=>[[s*12,-68],[s*16.6,-54],[s*2.6,-42]]);
  lines(g,arms,8.8,edge);lines(g,arms,6.2,skin);lines(g,arms.map(([a,b])=>[a,along(a,b,.62)]),7,kit.sleeves);
  oval(g,0,-41,6.4,5.2,edge);oval(g,0,-41,5,3.9,skin);
  g.save();g.translate(0,-89);face(g,jumping?"brace":"scared",skin,hair,style);if(!jumping)pupils(g,"scared",[0,.7]);g.restore();
}
function wall(ctx,x,ground,index,jumping=false) {
  ctx.save();ctx.translate(x,ground);oval(ctx,0,3+(jumping?8:0),17,4.4,"#04120d66");ctx.scale(.94,.94);
  stamp(ctx,"baraj:"+index+jumping,wallBox,g=>wallMan(g,index,jumping));ctx.restore();
}

// --- Top: küre üstünde dönen desen ---
// Desen, birim küre üstündeki bir noktanın rengidir. Her dönüş karesi piksel piksel hesaplanıp saklanır (24 kare).
const ballFrames=24,golden=(1+Math.sqrt(5))/2,unit=v=>{const d=Math.hypot(...v);return v.map(n=>n/d);};
const pentagons=[[0,1,golden],[0,-1,golden],[0,1,-golden],[0,-1,-golden],[1,golden,0],[-1,golden,0],[1,-golden,0],[-1,-golden,0],[golden,0,1],[-golden,0,1],[golden,0,-1],[-golden,0,-1]].map(unit);
const hexagons=[];for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++){const near=(a,b)=>pentagons[a][0]*pentagons[b][0]+pentagons[a][1]*pentagons[b][1]+pentagons[a][2]*pentagons[b][2]>.4;if(near(i,j)&&near(j,k)&&near(i,k))hexagons.push(unit([0,1,2].map(n=>pentagons[i][n]+pentagons[j][n]+pentagons[k][n])));}
// Yıldızların küre üstündeki yönü
const starAxes=pentagons.map(p=>{const side=unit([p[1]-p[2],p[2]-p[0]+.01,p[0]-p[1]]);return {side,up:[p[1]*side[2]-p[2]*side[1],p[2]*side[0]-p[0]*side[2],p[0]*side[1]-p[1]*side[0]]};});
const channels=color=>fade(color,1).match(/[\d.]+/g).slice(0,3).map(Number);
const dot=(a,x,y,z)=>a[0]*x+a[1]*y+a[2]*z;
// 0: taban, 1: desen, 2: vurgu, 3: dikiş; gökkuşağında 4–9
const patterns={
  classic(x,y,z) {
    let p=-1,h=-1,h2=-1;
    for(const c of pentagons){const d=dot(c,x,y,z);if(d>p)p=d;}
    for(const c of hexagons){const d=dot(c,x,y,z);if(d>h){h2=h;h=d;}else if(d>h2)h2=d;}
    const lead=p*1.026-h; // altıgenler beşgenlerden biraz büyüktür
    if(lead>.012)return 1;
    return lead>-.006||h-h2<.016?3:0;
  },
  stripes:(x,y,z)=>{const w=x*.5+y*.86+.12*Math.sin(5*x+3*z);return Math.abs(w)<.13||Math.abs(w-.62)<.1?1:Math.abs(w+.58)<.1?2:0;},
  wave:(x,y,z)=>{const a=Math.atan2(z,x),w=y+.17*Math.sin(3*a);return Math.abs(w)<.16?1:Math.abs(w-.44)<.08||Math.abs(w+.46)<.08?2:0;},
  star(x,y,z) {
    let best=0,d=-1;for(let i=0;i<12;i++){const q=dot(pentagons[i],x,y,z);if(q>d){d=q;best=i;}}
    const {side,up}=starAxes[best];
    const u=dot(side,x,y,z),v=dot(up,x,y,z),r=Math.hypot(u,v),a=Math.abs(((Math.atan2(v,u)%(TAU/5))+TAU/5)%(TAU/5)-TAU/10)/(TAU/10);
    if(r<mix(.17,.42,a**1.5))return 1;
    let h=-1;for(const c of hexagons){const q=dot(c,x,y,z);if(q>h)h=q;}
    return h>.992?2:0;
  },
  bolt:(x,y,z)=>{const a=Math.atan2(z,x)/TAU*4,k=(a%1+1)%1-.5,zig=.13*(Math.abs((y*2.4+10)%1-.5)*4-1);return Math.abs(k-zig)<.1*(1.15-Math.abs(y))?2:Math.abs(k-zig)<.17*(1.15-Math.abs(y))?1:0;},
  crystal(x,y,z) {
    let h=-1,h2=-1;for(const c of pentagons){const d=dot(c,x,y,z);if(d>h){h2=h;h=d;}else if(d>h2)h2=d;}
    if(h-h2<.03)return 1;let k=-1,k2=-1;for(const c of hexagons){const d=dot(c,x,y,z);if(d>k){k2=k;k=d;}else if(d>k2)k2=d;}
    return h>.985?2:k-k2<.012?1:0;
  },
  orbit(x,y,z) {
    if(Math.abs(x*.45+y*.85+z*.28)<.075||Math.abs(-x*.62+y*.6+z*.5)<.04)return 1;
    let h=-1;for(const c of hexagons){const d=dot(c,x,y,z);if(d>h)h=d;}return h>.982?2:0;
  },
  rainbow:(x,y,z)=>4+Math.min(5,Math.floor((x*.42+y*.9+z*.1+1)*3))
};
const rainbow=["#ff4f79","#ff9a3d","#ffe45c","#4fd69c","#5b9dff","#a66bff"].map(channels);
const ballSheets=new Map(); // desen ve boy → kareler
const ballId=(skin,size)=>[skin.pattern??"",skin.base,skin.patch,skin.accent,size].join();
function ballFrame(skin,size,index) {
  const id=ballId(skin,size);
  let sheet=ballSheets.get(id);
  if(!sheet){if(ballSheets.size>40)ballSheets.delete(ballSheets.keys().next().value);ballSheets.set(id,sheet=[]);}
  if(sheet[index])return sheet[index];
  const n=2*size+2,canvas=document.createElement("canvas");canvas.width=canvas.height=n;
  const g=canvas.getContext("2d"),image=g.createImageData(n,n),data=image.data,at=patterns[skin.pattern]??patterns.classic;
  const base=channels(tint(skin.base,.12)),patch=channels(skin.patch??skin.base),accent=channels(skin.accent??"#ffffff"),seam=base.map((v,i)=>mix(v,patch[i],.42)),palette=[base,patch,accent,seam,...rainbow],rim=channels(edge);
  // Desen eğik bir eksende döner; ışık hep sol üstte kalır.
  const spin=index/ballFrames*TAU,cs=Math.cos(spin),sn=Math.sin(spin),ct=Math.cos(.42),st=Math.sin(.42),sub=size<=48?2:1,line=Math.max(.045,1.5/size);
  for(let py=0;py<n;py++)for(let px=0;px<n;px++) {
    let r=0,gr=0,b=0,cover=0;
    for(let sy=0;sy<sub;sy++)for(let sx=0;sx<sub;sx++) {
      const x=(px+(sx+.5)/sub-n/2)/size,y=(py+(sy+.5)/sub-n/2)/size,q=x*x+y*y;
      if(q>1)continue;
      cover++;
      if(q>(1-line)**2){r+=rim[0];gr+=rim[1];b+=rim[2];continue;}
      const z=Math.sqrt(1-q),x1=x*ct-y*st,y1=x*st+y*ct,y2=y1*cs-z*sn,z2=y1*sn+z*cs,color=palette[at(x1,y2,z2)];
      const lit=-.45*x-.62*y+.64*z,tone=lit>.42?1.06:lit>.02?mix(.9,1.06,(lit-.02)/.4):mix(.58,.9,clamp((lit+.5)/.52,0,1)); // çizgi film ışığı: geniş aydınlık, yumuşak gölge
      const shine=clamp((lit-.93)/.05,0,1)*.85,back=x*.5+y*.75>.62&&q>.7?.16:0;
      const put=v=>mix(Math.min(255,v*tone),255,Math.max(shine,back));
      r+=put(color[0]);gr+=put(color[1]);b+=put(color[2]);
    }
    if(!cover)continue;
    const i=(py*n+px)*4;data[i]=r/cover;data[i+1]=gr/cover;data[i+2]=b/cover;data[i+3]=255*cover/(sub*sub);
  }
  g.putImageData(image,0,0);
  return sheet[index]=canvas;
}
// Sahadaki top tek boyda hesaplanır (en yüksek çözünürlükte yakındaki top); uzaklaştıkça bunun yarıya inmiş kopyaları
// kullanılır, böylece küçük topun deseni titremez. Dükkândaki büyük top ayrı hesaplanır.
const fieldBall=36;
function ballImage(skin,size,index,level) {
  const frame=ballFrame(skin,size,index);
  if(level===0)return frame;
  const smaller=frame.smaller??=[];
  if(!smaller[level]) {
    const from=ballImage(skin,size,index,level-1),canvas=document.createElement("canvas");
    canvas.width=canvas.height=Math.max(1,Math.round(from.width/2));
    canvas.getContext("2d").drawImage(from,0,0,canvas.width,canvas.height);smaller[level]=canvas;
  }
  return smaller[level];
}
function ball(ctx,x,y,r,spin,skin) {
  const m=ctx.getTransform(),pixels=r*Math.hypot(m.a,m.b),size=pixels<=fieldBall+1?fieldBall:Math.ceil(pixels/8)*8;
  const index=((Math.round(spin/TAU*ballFrames)%ballFrames)+ballFrames)%ballFrames,level=clamp(Math.floor(Math.log2(size/pixels)+.01),0,2);
  const image=ballImage(skin,size,index,level),full=r*(1+1/size);
  ctx.save();ctx.translate(x,y);ctx.drawImage(image,-full,-full,2*full,2*full);ctx.restore();
}
// Top beklerken her karede bir parça önceden hazırlanır: topun dönüş kareleri, kalecinin yüzleri, robot ve baraj.
// Böylece vuruşta ve modlar açılınca hesap beklenmez (K-021).
function warm(ctx,skin) {
  const sheet=ballSheets.get(ballId(skin,fieldBall));
  for(let i=sheet?.ready??0;i<ballFrames;i++) {
    if(!sheet?.[i]?.smaller?.[2]){ballImage(skin,fieldBall,i,2);return false;}
    sheet.ready=i+1;
  }
  if(warm.done)return true;
  // Görünmeyen yere çizilir; tek işi parçayı saklamaktır.
  const away=draw=>{ctx.save();ctx.translate(-900,-900);draw();ctx.restore();};
  for(const mood of keeperMoods)if(!stamped("kaleci-bas:"+mood)){away(()=>keeperHead(ctx,mood));return false;}
  if(!stamped("baş-yıldızı")){away(()=>dizzyStar(ctx));return false;}
  for(let i=0;i<wallMen.length;i++)for(const jumping of [false,true])if(!stamped("baraj:"+i+jumping)){away(()=>wall(ctx,0,0,i,jumping));return false;}
  return warm.done=true;
}
// Rakip robotun parçalarını, sırası gelmeden saklar.
function warmRobot(ctx,name,kit) {
  if(stamped("govde:"+name))return;
  ctx.save();ctx.translate(-900,-900);ctx.scale(1.42,1.42);stamp(ctx,"govde:"+name,torsoBox,g=>backTorso(g,kit));stamp(ctx,"bas:"+name,backBox,g=>backHead(g,kit));ctx.restore();
}
// Dükkândaki forma: kalecinin üstünde, belden yukarı. Birimler sahadaki kaleciyle aynıdır; orta nokta (0, 0), baş -44, bel 23.
function portrait(g,skin) {
  g.save();g.lineCap="round";g.lineJoin="round";
  const arms=[-1,1].map(s=>[[s*10.4,-9.6],[s*21,-1],[s*24.5,-16]]);
  poly(g,[[-10.4,8],[10.4,8],[12,26],[-12,26]],"#26324a",edge,1.9);
  lines(g,arms,10.4,edge);lines(g,arms,7.4,skin.sleeves);
  lines(g,arms.map(([,e,h])=>[along(e,h,.42),along(e,h,.52)]),7.4,skin.stripe);
  g.save();shift(g,0,-13);keeperShirt(g,skin);
  // kırışıklar, arma ve yaka
  g.strokeStyle="#0010202b";g.lineWidth=1;for(const [x,y,x2,y2] of [[-7,22,-5.4,16],[6.6,22,5.2,14.6],[2.4,23,2.2,19]]){g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();}
  g.strokeStyle=edge;g.lineWidth=3.1;g.beginPath();g.moveTo(-5.4,-1.5);g.quadraticCurveTo(0,4.6,5.4,-1.5);g.stroke();g.strokeStyle=skin.stripe;g.lineWidth=1.6;g.stroke();
  poly(g,Array.from({length:10},(_,i)=>{const a=i*Math.PI/5-Math.PI/2,r=i%2?1.15:2.6;return [6.8+Math.cos(a)*r,6+Math.sin(a)*r];}),"#ffd35c",edge,.7);
  g.restore();
  arms.forEach(([,,hand],i)=>{g.save();shift(g,hand[0],hand[1]-4);g.rotate(i?.16:-.16);if(i)g.scale(-1,1);g.scale(1.12,1.12);glove(g);g.restore();});
  g.save();shift(g,0,-25.4);face(g,"happy","#e9b88f","#4a2f22","quiff");g.restore();
  g.restore();
}
window.playerArt={portrait,keeper,keeperArms,striker,wall,ball,warm,warmRobot,hats:Object.keys(hats),nationalKit,edge,ballFrames,moods:["focus","strain","happy","sad","relief","scared","brace"]};
})();
