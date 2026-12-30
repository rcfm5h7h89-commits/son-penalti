"use strict";

// Stadyumun resmi (K-033): çizgi film tarzında gece maçı. Gökyüzü ve manzara, tribün, panolar, saha ve kale burada çizilir.
// Hepsi kodla üretilir: dış resim, gerçek takım, marka veya kişi yok. Resim stadyum değişince bir kez çizilip saklanır (K-021).
// Rastgele görünen her şey sabit tohumludur; oyunun zarını (Math.random) kullanmaz ve aynı stadyum hep aynı görünür.
(() => {
const W=820,H=510,TAU=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t,clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const seeded=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};

// --- Renk: "#rgb", "#rrggbb", "rgb(r,g,b)" ve "hsl(h,s%,l%)" ---
function parse(color) {
  const hsl=color.match(/^hsl\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%/);
  if(hsl) {
    const [h,s,l]=[Number(hsl[1])%360,hsl[2]/100,hsl[3]/100],a=s*Math.min(l,1-l);
    return [0,8,4].map(n=>{const k=(n+h/30)%12;return 255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)));});
  }
  if(color.startsWith("rgb"))return color.match(/[\d.]+/g).slice(0,3).map(Number);
  const hex=color.length===4?[...color.slice(1)].map(x=>x+x).join(""):color.slice(1,7);
  return [0,2,4].map(i=>parseInt(hex.slice(i,i+2),16));
}
const rgb=(p,alpha=1)=>`rgba(${p.map(v=>Math.round(clamp(v,0,255))).join()},${alpha})`;
const blend=(a,b,t,alpha=1)=>{const x=parse(a),y=parse(b);return rgb(x.map((v,i)=>mix(v,y[i],t)),alpha);};
const fade=(a,alpha)=>rgb(parse(a),alpha);
const light=color=>{const [r,g,b]=parse(color);return (r*.3+g*.59+b*.11)/255;};
// Renk tonunu korur, parlaklığı ve canlılığı istenen yere getirir: her stadyum gece görünür, kendi renginde kalır.
function vivid(color,l,s=1.15,alpha=1) {
  const p=parse(color),grey=p[0]*.3+p[1]*.59+p[2]*.11,pure=p.map(v=>clamp(grey+(v-grey)*s,0,255));
  const now=(pure[0]*.3+pure[1]*.59+pure[2]*.11)/255;
  return rgb(now>l?pure.map(v=>v*l/now):pure.map(v=>mix(v,255,(l-now)/(1-now))),alpha);
}

// --- Çizim yardımcıları ---
function shape(g,points,fill,stroke,width=1) {
  g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();
  if(fill){g.fillStyle=fill;g.fill();}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}
}
function oval(g,x,y,rx,ry,fill,angle=0) {g.beginPath();g.ellipse(x,y,rx,ry,angle,0,TAU);g.fillStyle=fill;g.fill();}
function rounded(g,x,y,w,h,r) {g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function vertical(g,y0,y1,stops) {const f=g.createLinearGradient(0,y0,0,y1);stops.forEach(([at,color])=>f.addColorStop(at,color));return f;}
function glow(g,x,y,r,stops) {
  const f=g.createRadialGradient(x,y,0,x,y,r);stops.forEach(([at,color])=>f.addColorStop(at,color));
  g.fillStyle=f;g.fillRect(x-r,y-r,2*r,2*r);
}
const star=(x,y,r,inner=.45,turn=-Math.PI/2)=>Array.from({length:10},(_,i)=>{
  const a=turn+i*Math.PI/5,q=i%2?r*inner:r;return [x+Math.cos(a)*q,y+Math.sin(a)*q];});
// Alt kenarı düz, üstü işlevle verilen siluet
function ridge(g,base,top,fill,step=6) {
  g.beginPath();g.moveTo(0,base);for(let x=0;x<=W;x+=step)g.lineTo(x,top(x));g.lineTo(W,base);g.closePath();g.fillStyle=fill;g.fill();
}

// --- Manzaralar: her stadyumun arkasında başka bir dünya ---
const skyStars=(g,rand,count,color="#fff8dc")=>{
  for(let i=0;i<count;i++) {
    const x=rand()*W,y=rand()**1.4*118,size=.5+rand()*1.1;
    g.globalAlpha=.35+rand()*.6;
    if(rand()<.12)shape(g,star(x,y,size*3,.22,0),color);else oval(g,x,y,size,size,color);
  }
  g.globalAlpha=1;
};
function moon(g,x,y,r,color="#fff3c9") {
  glow(g,x,y,r*4.6,[[0,fade(color,.55)],[.25,fade(color,.2)],[1,fade(color,0)]]);
  oval(g,x,y,r,r,color);
  for(const [dx,dy,s] of [[-.35,-.2,.22],[.3,.3,.28],[.25,-.42,.13],[-.2,.45,.14]])oval(g,x+dx*r,y+dy*r,s*r,s*r,"#d9c48a66");
  g.save();g.beginPath();g.arc(x,y,r,0,TAU);g.clip();oval(g,x+r*.75,y+r*.35,r*1.25,r*1.25,"#8a7ab22e");g.restore();
}
function cloud(g,x,y,s,color) {
  g.fillStyle=color;g.beginPath();
  for(const [dx,dy,r] of [[-26,2,11],[-10,-6,15],[9,-9,18],[27,0,13]]){g.moveTo(x+(dx+r)*s,y+dy*s);g.arc(x+dx*s,y+dy*s,r*s,0,TAU);}
  g.rect(x-28*s,y+1*s,57*s,12*s);g.fill();
}
function city(g,rand,near,far,lamp) {
  for(const [color,low,high,wide,lit] of [[far,34,62,17,.12],[near,18,48,24,.34]])for(let x=-6;x<W;) {
    const w=wide*(.7+rand()*.8),h=low+rand()*(high-low),y=140-h;
    g.fillStyle=color;g.fillRect(x,y,w,h+20);
    const top=rand();
    if(top<.25)shape(g,[[x+w*.2,y],[x+w*.5,y-9],[x+w*.8,y]],color);
    else if(top<.45){g.fillRect(x+w*.45,y-11,1.6,11);oval(g,x+w*.45+.8,y-11,1.3,1.3,"#ff6b5e");}
    else if(top<.6)g.fillRect(x+w*.2,y-4,w*.45,4);
    for(let wy=y+5;wy<134;wy+=6)for(let wx=x+3;wx<x+w-4;wx+=5.5)if(rand()<lit){g.fillStyle=rand()<.75?lamp:"#9fe8ff";g.fillRect(wx,wy,2.4,3);}
    x+=w+1;
  }
}
function peaks(g,rand,list,color,cap) {
  for(const [x,y,w] of list) {
    shape(g,[[x-w,150],[x,y],[x+w,150]],color);
    shape(g,[[x,y],[x+w,150],[x+w*.25,150],[x+w*.12,y+(150-y)*.5]],"#00000026");
    if(cap){const d=(150-y)*.34;shape(g,[[x,y],[x+w*.34,y+d],[x+w*.18,y+d*.8],[x+w*.05,y+d*1.25],[x-w*.1,y+d*.85],[x-w*.2,y+d*1.15],[x-w*.34,y+d]],cap);}
  }
}
function pines(g,rand,color,count,low,high) {
  for(let i=0;i<count;i++) {
    const x=(i+rand())*W/count,h=mix(low,high,rand()),y=146-h;
    shape(g,[[x,y],[x+h*.2,y+h*.4],[x+h*.1,y+h*.4],[x+h*.28,y+h*.72],[x+h*.13,y+h*.72],[x+h*.34,y+h],[x-h*.34,y+h],[x-h*.13,y+h*.72],[x-h*.28,y+h*.72],[x-h*.1,y+h*.4],[x-h*.2,y+h*.4]],color);
  }
}
function palm(g,x,y,h,lean,color) {
  g.strokeStyle=color;g.lineCap="round";g.lineWidth=h*.065;
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+lean*.2,y-h*.6,x+lean,y-h);g.stroke();
  for(const [dx,dy] of [[-.5,.06],[-.42,-.2],[-.16,-.34],[.18,-.34],[.43,-.18],[.5,.08]]) {
    g.beginPath();g.moveTo(x+lean,y-h);g.quadraticCurveTo(x+lean+dx*h*.6,y-h+dy*h-h*.1,x+lean+dx*h,y-h+dy*h+h*.1);
    g.quadraticCurveTo(x+lean+dx*h*.5,y-h+dy*h*.5+h*.04,x+lean,y-h);g.fillStyle=color;g.fill();
  }
}
function burst(g,x,y,r,color,spokes=14) {
  glow(g,x,y,r*1.3,[[0,fade(color,.38)],[1,fade(color,0)]]);
  g.strokeStyle=color;g.lineCap="round";
  for(let i=0;i<spokes;i++) {
    const a=i/spokes*TAU,q=i%2?.72:1;
    g.lineWidth=1.5;g.beginPath();g.moveTo(x+Math.cos(a)*r*.35,y+Math.sin(a)*r*.35);g.lineTo(x+Math.cos(a)*r*q*.85,y+Math.sin(a)*r*q*.85+r*.05);g.stroke();
    oval(g,x+Math.cos(a)*r*q,y+Math.sin(a)*r*q+r*.08,1.5,1.5,"#ffffff");
  }
}
const scenes={
  city(g,rand,p){skyStars(g,rand,60);moon(g,268,44,17);cloud(g,560,46,.8,p.cloud);cloud(g,300,66,.55,p.cloud);city(g,rand,p.near,p.far,"#ffd977");},
  neon(g,rand,p){
    skyStars(g,rand,70);
    g.save();g.globalCompositeOperation="lighter";
    for(const [x,tx,color] of [[230,120,"#ff4fd8"],[330,420,"#46e6ff"],[490,400,"#ff4fd8"],[600,700,"#8d6bff"]]) {
      const f=g.createLinearGradient(x,140,tx,0);f.addColorStop(0,fade(color,.4));f.addColorStop(1,fade(color,0));shape(g,[[x-2,140],[x+2,140],[tx+24,0],[tx-24,0]],f);
    }
    g.restore();city(g,rand,p.near,p.far,"#ff8be6");
  },
  sun(g,rand,p){
    glow(g,410,112,190,[[0,"#fff0a8cc"],[.35,"#ffb45e66"],[1,"#ff8a4d00"]]);oval(g,410,104,38,38,"#ffe9a0");
    for(const [y,h] of [[100,3],[109,4],[119,5]]){g.fillStyle=p.low;g.fillRect(366,y,88,h);}
    cloud(g,170,40,1.1,p.cloud);cloud(g,630,58,.9,p.cloud);cloud(g,500,30,.6,p.cloud);
    ridge(g,150,x=>126+4*Math.sin(x/70),p.near);
    for(const [x,h,l] of [[150,58,14],[186,44,-10],[260,50,8],[566,52,-10],[640,60,12],[676,42,-8]])palm(g,x,134,h,l,p.near);
  },
  palms(g,rand,p){
    skyStars(g,rand,50);moon(g,540,52,21,"#ffe1bd");ridge(g,150,()=>122,p.far);
    g.fillStyle="#ffffff2e";for(let i=0;i<16;i++)g.fillRect(500+rand()*80,123+i*1.4,14+rand()*22,1);
    for(const [x,h,l] of [[132,54,12],[170,70,16],[222,48,-9],[300,40,8],[640,72,-16],[690,50,10],[612,46,-8]])palm(g,x,138,h,l,p.near);
  },
  mountains(g,rand,p){
    skyStars(g,rand,60);moon(g,300,40,15);
    peaks(g,rand,[[120,60,120],[330,48,130],[540,58,120],[740,50,130]],p.far,"#ffffffb8");
    peaks(g,rand,[[30,86,90],[225,82,95],[440,90,100],[640,80,95],[800,90,80]],p.near,"#ffffff66");
  },
  forest(g,rand,p){skyStars(g,rand,60);moon(g,545,46,19);ridge(g,150,x=>104+9*Math.sin(x/90),p.far);pines(g,rand,p.far,46,28,48);pines(g,rand,p.near,34,34,66);},
  aurora(g,rand,p){
    skyStars(g,rand,80);
    g.save();g.globalCompositeOperation="lighter";
    for(const [y,h,color,k] of [[74,62,"#4dffc0",0],[54,52,"#6fd0ff",1.9],[92,48,"#c07bff",3.6]])for(let x=0;x<W;x+=4) {
      const base=y+17*Math.sin(x/105+k)+7*Math.sin(x/39+k*2),tall=h*(.55+.45*Math.sin(x/58+k*3));
      const f=g.createLinearGradient(0,base-tall,0,base);f.addColorStop(0,fade(color,0));f.addColorStop(.85,fade(color,.34));f.addColorStop(1,fade(color,0));g.fillStyle=f;g.fillRect(x,base-tall,4.4,tall);
    }
    g.restore();peaks(g,rand,[[70,84,110],[280,92,105],[520,88,120],[750,80,115]],p.near,"#ffffff80");
  },
  space(g,rand,p){
    skyStars(g,rand,130);
    glow(g,560,40,130,[[0,"#d66bff3d"],[1,"#d66bff00"]]);glow(g,240,70,120,[[0,"#50b8ff33"],[1,"#50b8ff00"]]);
    oval(g,560,56,30,30,"#ffb56b");g.save();g.beginPath();g.arc(560,56,30,0,TAU);g.clip();
    for(const [y,h,color] of [[38,6,"#e8894f"],[52,9,"#ffd08f"],[70,6,"#e8894f"]]){g.fillStyle=color;g.fillRect(528,y,64,h);}oval(g,574,68,38,38,"#3a154b3d");g.restore();
    g.strokeStyle="#ffe7bd";g.lineWidth=4;g.beginPath();g.ellipse(560,56,50,11,-.3,.35,Math.PI-.05);g.stroke();
    oval(g,262,40,15,15,"#7fe0e8");oval(g,257,36,4,3,"#ffffff66");oval(g,268,46,3.6,3,"#3c93a855");oval(g,318,82,5.5,5.5,"#ff8fb0");
    for(const [x,y] of [[380,30],[680,84]]){const f=g.createLinearGradient(x,y,x+58,y-22);f.addColorStop(0,"#ffffffdd");f.addColorStop(1,"#ffffff00");g.strokeStyle=f;g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x+58,y-22);g.stroke();oval(g,x,y,2.2,2.2,"#ffffff");}
    ridge(g,150,x=>120-7*Math.sin(x/64)-3*Math.sin(x/21),p.near);
  },
  volcano(g,rand,p){
    skyStars(g,rand,40);glow(g,300,62,130,[[0,"#ff7a2fbb"],[.4,"#ff4b1f44"],[1,"#ff4b1f00"]]);
    for(const [x,y,s] of [[290,34,1.1],[326,16,1.4],[262,14,1]])cloud(g,x,y,s,p.cloud);
    shape(g,[[190,150],[278,66],[322,66],[420,150]],p.far);shape(g,[[278,66],[322,66],[316,72],[308,70],[300,76],[290,70],[284,73]],"#ffd25a");
    g.strokeStyle="#ff8a34";g.lineWidth=4;g.lineCap="round";for(const path of [[[290,72],[280,96],[290,114],[274,140]],[[310,74],[324,98],[318,120],[336,144]]]){g.beginPath();path.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();}
    for(let i=0;i<14;i++){const a=-Math.PI*(.15+.7*rand()),d=14+rand()*30;oval(g,300+Math.cos(a)*d,64+Math.sin(a)*d,1.6,1.6,"#ffdf6b");}
    peaks(g,rand,[[90,96,110],[500,92,100],[660,84,110],[790,96,90]],p.near);
  },
  fireworks(g,rand,p){
    skyStars(g,rand,50);
    for(const [x,y,r,color] of [[215,42,27,"#ffd35c"],[318,76,18,"#7be3ff"],[520,34,30,"#ff7ea8"],[612,74,19,"#baff74"],[420,82,14,"#ffd35c"]])burst(g,x,y,r,color);
    city(g,rand,p.near,p.far,"#ffd977");
  },
  sea(g,rand,p){
    skyStars(g,rand,60);moon(g,285,48,20);ridge(g,150,()=>112,p.far);
    g.fillStyle="#ffffff40";for(let i=0;i<18;i++)g.fillRect(262+rand()*40-10,113+i*1.7,10+rand()*20,1.1);
    shape(g,[[520,118],[596,118],[586,129],[530,129]],"#f4f0e4");shape(g,[[556,115],[556,72],[590,113]],"#ffffff");shape(g,[[552,113],[552,82],[528,113]],"#ff8f70");
    for(const [k,color] of [[0,p.near],[2,p.low]])ridge(g,150,x=>126+k*3+3.4*Math.abs(Math.sin(x/17+k)),color,2);
  },
  mesa(g,rand,p){
    skyStars(g,rand,60);moon(g,560,46,20,"#ffdcae");
    for(const [x,w,h,color] of [[110,120,52,p.far],[330,100,60,p.far],[690,130,56,p.far],[220,90,36,p.near],[500,120,40,p.near],[780,80,34,p.near]])
      shape(g,[[x-w*.62,150],[x-w*.42,150-h*.4],[x-w*.36,146-h],[x+w*.36,146-h],[x+w*.42,150-h*.4],[x+w*.62,150]],color);
    for(const [x,h] of [[410,30],[610,34],[285,26]]){g.strokeStyle=p.near;g.lineCap="round";g.lineWidth=6;g.beginPath();g.moveTo(x,140);g.lineTo(x,140-h);g.moveTo(x,128);g.lineTo(x-10,126);g.lineTo(x-10,116);g.moveTo(x,122);g.lineTo(x+10,120);g.lineTo(x+10,111);g.stroke();}
  },
  storm(g,rand,p){
    for(const [x,y,s] of [[120,22,1.6],[300,12,2],[480,20,1.8],[680,10,2],[790,36,1.4]])cloud(g,x,y,s,p.cloud);
    for(const [x,y,s] of [[252,40,1],[566,44,1.15]]) {
      glow(g,x,y+30,60,[[0,"#cfe4ff88"],[1,"#cfe4ff00"]]);
      shape(g,[[x,y],[x+15*s,y],[x+6*s,y+24*s],[x+16*s,y+24*s],[x-8*s,y+64*s],[x-1*s,y+34*s],[x-10*s,y+34*s]],"#fff27a","#ffffff",1);
    }
    city(g,rand,p.near,p.far,"#ffe59a");
  },
  clouds(g,rand,p){
    skyStars(g,rand,70);moon(g,410,46,23);
    for(const [x,y,s,a] of [[120,60,1.3,.35],[250,88,1.7,.5],[640,58,1.4,.4],[520,94,1.8,.5],[760,90,1.6,.5],[40,100,1.8,.6],[380,112,1.8,.6]])cloud(g,x,y,s,fade("#ffffff",a*.55));
  }
};
// Stadyumun adındaki söz manzarasını seçer; adı bilinmeyenlerde sıra adın kendisinden hesaplanır.
const sceneWords={city:["Klasik","Çelik","Kobalt","Mars Şehri"],neon:["Neon","Prizma"],sun:["Gün","Güneş","Şafak","Ufuk","Limon"],palms:["Mercan","Turmalin","Venüs"],
  mountains:["Mavi","Buz","Elmas","Kristal","Atlas","Kuzey","İnci"],forest:["Orman","Zeytin","Zümrüt"],aurora:["Aurora","Kutup","Ekinoks","Lavanta"],
  space:["Galaksi","Kozmos","Nova","Meteor","Mars","Satürn","Ay"],volcano:["Lav","Volkan","Yakut"],fireworks:["Şampiyon","Kraliyet","Bronz","Ametist"],
  sea:["Okyanus","Safir"],mesa:["Çöl","Kanyon"],storm:["Fırtına","Şimşek"],clouds:["Bulut","Gümüş"]};
const sceneNames=Object.keys(scenes);
function sceneOf(theme) {
  const words=[].concat(theme.name).join(" ").split(" ");
  if(theme.name==="Gece Arenası")return "neon";
  const known=sceneNames.find(name=>sceneWords[name]?.some(word=>words.includes(word)));
  if(known)return known;
  const number=Number(words.find(word=>/^\d+$/.test(word)))||0,sum=[...words.join("")].reduce((n,ch)=>n+ch.codePointAt(0),0);
  return sceneNames[(number*5+sum)%sceneNames.length];
}

// --- Seyirciler ---
const skins=["#f2c7a0","#e0a578","#c4855a","#8d5a3c","#6d4430","#ffd9b8"],hairs=["#2a201c","#4b2f20","#7a4a24","#d8a54a","#1b2230","#b9b9c2","#a33c2a"];
const fanBox={x:-13,y:-31,w:26,h:32};
// Bir seyirci: birim, ön sıradaki boydur. cheer: kollar havada, ağız açık.
function fan(g,rand,shirt,trim,cheer) {
  const pick=list=>list[Math.floor(rand()*list.length)],skin=pick(skins),hair=pick(hairs),kind=rand(),arms=cheer?1:rand()<.28?.6:0;
  const edge="#0b1420",y=cheer?-3.5:0;
  g.lineCap="round";g.lineJoin="round";
  if(arms) {
    const spread=5+rand()*3,reach=mix(-15,-22,arms)+rand()*2;
    for(const [color,width] of [[edge,5],[shirt,3.4]]){g.strokeStyle=color;g.lineWidth=width;g.beginPath();for(const s of [-1,1]){g.moveTo(s*6,y-6);g.lineTo(s*(spread+4),y+mix(-6,reach,.8));}g.stroke();}
    for(const s of [-1,1])oval(g,s*(spread+4.4),y+mix(-6,reach,.95),2.3,2.3,skin);
  }
  g.beginPath();g.moveTo(-8,1);g.lineTo(-7.6,y-5);g.quadraticCurveTo(-7,y-9.4,0,y-9.4);g.quadraticCurveTo(7,y-9.4,7.6,y-5);g.lineTo(8,1);g.closePath();
  g.fillStyle=shirt;g.fill();g.strokeStyle=edge;g.lineWidth=1.1;g.stroke();
  if(kind<.35){g.strokeStyle=trim;g.lineWidth=3;g.beginPath();g.moveTo(-4.4,y-8);g.quadraticCurveTo(0,y-5.6,4.4,y-8);g.stroke();} // atkı
  else if(kind<.55){g.fillStyle=trim;g.fillRect(-1.6,y-8.6,3.2,9);}
  oval(g,0,y-14.4,5.7,6.1,edge);oval(g,0,y-14.4,4.8,5.2,skin);
  const top=rand();
  g.fillStyle=top<.24?trim:hair;
  if(top<.24){g.beginPath();g.arc(0,y-15.6,5.2,Math.PI,0);g.closePath();g.fill();g.fillRect(-.4,y-16.6,7,1.7);} // şapka
  else if(top<.42){g.beginPath();g.arc(0,y-15,5.3,Math.PI*.92,Math.PI*.08);g.fill();g.fillRect(-5.3,y-15,2.3,6);g.fillRect(3,y-15,2.3,6);oval(g,0,y-13,3.6,3.8,skin);}
  else if(top<.55){for(const dx of [-3.4,0,3.4])oval(g,dx,y-18.4,2.7,2.7,hair);}
  else if(top<.94){g.beginPath();g.arc(0,y-15.4,5.2,Math.PI,0);g.quadraticCurveTo(1,y-17.4,-5.2,y-15.4);g.fill();}
  oval(g,-1.8,y-14,.75,.95,"#1a1f2a");oval(g,1.8,y-14,.75,.95,"#1a1f2a");
  if(cheer||arms)oval(g,0,y-11.3,1.7,1.5,"#7c1f28");
  else{g.strokeStyle="#7c3a30";g.lineWidth=.8;g.beginPath();g.arc(0,y-12.2,1.7,.3,Math.PI-.3);g.stroke();}
}

// --- Tribün ---
const sides=[219,601];                                    // kalenin iki yanı; sevinçte yalnızca buradaki seyirciler ayağa kalkar
const rim=x=>129-37*((x-410)/410)**2;                    // en üst sıranın arkası
const seatFront=223,balcony=x=>rim(x)+(seatFront-rim(x))*.43;
const aisles=[0,102.5,205,307.5,410,512.5,615,717.5,820]; // bloklar; aradaki merdivende kimse yoktur
const rows=[...[.3,.62,.94].map(t=>({tier:0,t})),...[.2,.42,.64,.86,1.08].map(t=>({tier:1,t}))];
const rowY=(row,x)=>row.tier?mix(balcony(x)+7,seatFront,row.t):mix(rim(x),balcony(x),row.t);
function stands(g,p) {
  g.beginPath();g.moveTo(0,240);for(let x=0;x<=W;x+=10)g.lineTo(x,rim(x)-5);g.lineTo(W,240);g.closePath();
  g.fillStyle=vertical(g,85,225,[[0,p.seatDark],[1,p.seat]]);g.fill();
  g.lineJoin="round";
  for(const row of rows) {
    g.beginPath();for(let x=0;x<=W;x+=20)x?g.lineTo(x,rowY(row,x)):g.moveTo(x,rowY(row,x));
    g.strokeStyle="#00000040";g.lineWidth=2.4;g.stroke();
  }
  for(const x of aisles.slice(1,-1)) {
    const lean=(x-410)*.045;
    shape(g,[[x+lean-3,rim(x)-4],[x+lean+3,rim(x)-4],[x+4.5,seatFront],[x-4.5,seatFront]],p.aisle);
    for(let y=rim(x);y<seatFront;y+=4.2){g.fillStyle="#ffffff1c";g.fillRect(x-4+lean*(seatFront-y)/90,y,8,1);}
  }
}
function crowd(g,rand,p,stamps,cheer=false) {
  rows.forEach((row,index)=>{
    const size=.6+index*.052;
    for(let block=0;block<8;block++) {
      const from=aisles[block]+7,to=aisles[block+1]-7,count=Math.round((to-from)/(13.2*size)),gap=(to-from)/count;
      for(let i=0;i<count;i++) {
        const x=from+gap*(i+.5)+(rand()-.5)*gap*.3,away=(x-410)/410,scale=size*(1+.16*away*away),skip=rand()<.035;
        // Sağ üst köşe konuk takımın: aynı düzen, karşı renk.
        const side=block>=6&&row.tier===0?1:0,which=Math.floor(rand()*stamps[side][0].length),up=cheer?rand()<.8:rand()<.12,hop=cheer?rand()*3.4:rand()*.8;
        if(skip||cheer&&x>sides[0]+14&&x<sides[1]-14)continue;
        const image=stamps[side][up?1:0][which];
        g.drawImage(image,x+fanBox.x*scale,rowY(row,x)+2-hop+fanBox.y*scale,fanBox.w*scale,fanBox.h*scale);
      }
    }
    if(index===2)ribbon(g,p);
  });
}
// İki kat arasındaki ışıklı kuşak
function ribbon(g,p) {
  const band=(from,to,fill)=>{g.beginPath();for(let x=0;x<=W;x+=20)x?g.lineTo(x,balcony(x)+from):g.moveTo(x,balcony(x)+from);for(let x=W;x>=0;x-=20)g.lineTo(x,balcony(x)+to);g.closePath();g.fillStyle=fill;g.fill();};
  band(-3,9,"#0a111d");band(-1,6,p.board);
  for(let x=10,i=0;x<W;x+=20.5,i++) {
    const y=balcony(x)+2.5;
    if(i%4===0)shape(g,star(x,y,3),p.gold);else{g.fillStyle=i%2?p.accent:"#ffffff";g.globalAlpha=.85;g.fillRect(x-5,y-1,10,2);g.globalAlpha=1;}
  }
}
function waving(g,x,y,w,h,fill,mark,flip) {
  g.strokeStyle="#0b1420";g.lineWidth=2.6;g.lineCap="round";g.beginPath();g.moveTo(x,y+h*1.05);g.lineTo(x,y-h);g.stroke();
  g.strokeStyle="#d9c08a";g.lineWidth=1.3;g.stroke();
  const d=flip?-1:1,b=h*.16*d;
  g.beginPath();g.moveTo(x,y-h);g.bezierCurveTo(x+w*.33,y-h-b*2,x+w*.66,y-h+b*2,x+w,y-h-b*.4);g.lineTo(x+w,y-b*.4);g.bezierCurveTo(x+w*.66,y+b*2,x+w*.33,y-b*2,x,y);g.closePath();
  g.fillStyle=fill;g.fill();g.strokeStyle="#0b1420";g.lineWidth=1.2;g.stroke();
  if(mark==="star")shape(g,star(x+w*.5,y-h*.5,h*.3),"#ffffff");
  else if(mark==="ball"){oval(g,x+w*.5,y-h*.5,h*.29,h*.29,"#ffffff");shape(g,Array.from({length:5},(_,i)=>[x+w*.5+Math.cos(i*TAU/5-TAU/4)*h*.13,y-h*.5+Math.sin(i*TAU/5-TAU/4)*h*.13]),"#16212e");}
  else{g.save();g.clip();g.fillStyle="#ffffffd9";g.fillRect(x,y-h*.68,w,h*.34);g.restore();}
}
function flags(g,p,cheer=false) {
  const list=[[34,150,26,17,p.accent,"star"],[142,184,30,19,p.shirt,"ball"],[176,142,22,15,p.gold,"band"],[262,176,28,18,p.accent,"band"],[352,170,24,16,p.gold,"star"],
    [450,172,26,17,p.shirt,"star"],[544,178,28,18,p.accent,"ball"],[640,186,30,19,p.shirt,"band"],[664,139,22,15,p.away,"star"],[752,132,26,17,p.away,"band"],[770,190,28,18,p.gold,"ball"]];
  for(const [i,[x,y,w,h,fill,mark]] of list.entries())if(!cheer||x+w<sides[0]||x>sides[1])waving(g,x,y-(cheer?5:0),w,h,fill,mark,cheer!==(i%2===0));
}

// --- Saha kenarı ---
function boards(g,p) {
  g.fillStyle="#070d17";g.fillRect(0,219,W,31);
  const width=W/10;
  for(let i=0;i<10;i++) {
    const x=i*width+1.5,w=width-3,cx=x+w/2,fill=[p.board,p.accentDeep,p.board,"#1c2740"][i%4];
    g.fillStyle=fill;g.fillRect(x,222,w,24);
    const color=[p.gold,"#ffffff",p.accent,p.lime][i%4];
    if(i%4===0){for(const dx of [-24,0,24])shape(g,star(cx+dx,234,dx?6:8.5),color);}
    else if(i%4===1){for(let k=-2;k<=2;k++)shape(g,[[cx+k*14-5,226],[cx+k*14+1,226],[cx+k*14+6,234],[cx+k*14+1,242],[cx+k*14-5,242],[cx+k*14,234]],k%2?p.gold:color);}
    else if(i%4===2){oval(g,cx,234,8.5,8.5,"#ffffff");shape(g,Array.from({length:5},(_,k)=>[cx+Math.cos(k*TAU/5-TAU/4)*4,234+Math.sin(k*TAU/5-TAU/4)*4]),"#16212e");for(const s of [-1,1]){g.fillStyle=color;g.fillRect(cx+s*22-8,228,16,3);g.fillRect(cx+s*24-8,233,16,3);g.fillRect(cx+s*22-8,238,16,3);}}
    else{ // kupa
      g.fillStyle=color;g.fillRect(cx-2,235,4,6);g.fillRect(cx-6,240,12,2.6);g.beginPath();g.moveTo(cx-8,225);g.lineTo(cx+8,225);g.quadraticCurveTo(cx+7,236,cx,236);g.quadraticCurveTo(cx-7,236,cx-8,225);g.fill();
      g.strokeStyle=color;g.lineWidth=1.8;g.beginPath();g.arc(cx-8,229,3.4,Math.PI*.5,Math.PI*1.5);g.moveTo(cx+8,232.4);g.arc(cx+8,229,3.4,Math.PI*.5,-Math.PI*.5,true);g.stroke();
      for(const s of [-1,1])for(let k=0;k<3;k++)oval(g,cx+s*(18+k*7),234,2,2,color);
    }
    g.fillStyle="#ffffff24";g.fillRect(x,222,w,6);
  }
  g.fillStyle=vertical(g,246,251,[[0,"#000000aa"],[1,"#00000000"]]);g.fillRect(0,246,W,8);
}
// Kale arkasında çömelen iki foto muhabiri
function photographer(g,x,y,face,vest) {
  const edge="#0b1420";
  oval(g,x,y+1,15,3.4,"#06140f66");g.save();g.translate(x,y);g.scale(face,1);g.lineJoin="round";g.lineCap="round";
  g.strokeStyle=edge;g.lineWidth=7.4;g.beginPath();g.moveTo(-6,-6);g.lineTo(3,-7);g.lineTo(2,0);g.stroke();g.strokeStyle="#33435c";g.lineWidth=5;g.stroke();
  shape(g,[[-9,-6],[-8,-19],[3,-19],[4,-6]],vest,edge,1.4);
  oval(g,-1,-25,6.6,7,edge);oval(g,-1,-25,5.6,6,"#e0a578");g.fillStyle="#26304a";g.beginPath();g.arc(-1,-26.4,6,Math.PI,0);g.fill();g.fillRect(-1,-27.6,9,2);
  g.strokeStyle=edge;g.lineWidth=5;g.beginPath();g.moveTo(-3,-16);g.lineTo(6,-19);g.stroke();g.strokeStyle=vest;g.lineWidth=3.2;g.stroke();
  g.fillStyle=edge;g.fillRect(4,-27,8,7);g.fillRect(11,-26,7,5);g.fillStyle="#8fdcff";g.fillRect(17,-25.4,1.6,3.8);g.restore();
}
function cornerFlag(g,x,y,s,color) {
  oval(g,x,y,4,1.6,"#06140f66");g.strokeStyle="#0b1420";g.lineWidth=3.4;g.lineCap="round";g.beginPath();g.moveTo(x,y);g.lineTo(x,y-26);g.stroke();g.strokeStyle="#ffffff";g.lineWidth=1.8;g.stroke();
  shape(g,[[x,y-26],[x+s*14,y-21],[x,y-15]],color,"#0b1420",1.2);
}

// --- Saha ---
const horizon=250,far=x=>410+(x-410)*.46; // yakın kenardaki x'in uzaktaki karşılığı
function pitch(g,rand,p,grass=150) {
  g.fillStyle=vertical(g,horizon,H,[[0,p.turfFar],[.45,p.turf],[1,p.turfNear]]);g.fillRect(0,horizon,W,H-horizon);
  // Biçme izi: enine kuşaklar yaklaştıkça genişler, boyuna kuşaklar kale arkasında birleşir.
  const edges=[250,262,277,296,320,350,388,436,496,570];
  g.save();g.beginPath();g.rect(0,horizon,W,H-horizon);g.clip();
  edges.slice(0,-1).forEach((y,i)=>{if(i%2===0){g.fillStyle=p.stripe;g.fillRect(0,y,W,edges[i+1]-y);}});
  for(let i=-9;i<9;i+=2)shape(g,[[far(410+i*110),horizon],[far(410+(i+1)*110),horizon],[410+(i+1)*110,H],[410+i*110,H]],"#ffffff0d");
  glow(g,410,330,330,[[0,fade("#f4ffc4",.2)],[.5,fade("#f4ffc4",.07)],[1,fade("#f4ffc4",0)]]);
  // Çim: seyrek, iki tonlu tutamlar
  g.lineCap="round";
  for(let i=0;i<grass;i++) {
    const y=horizon+14+rand()**.8*(H-horizon-16),x=rand()*W,s=mix(.45,1.5,(y-horizon)/(H-horizon));
    g.strokeStyle=i%2?p.blade:p.bladeDark;g.lineWidth=1.1*s;g.beginPath();
    for(const dx of [-2.6,0,2.6]){g.moveTo(x+dx*s*.4,y);g.lineTo(x+dx*s,y-(dx?3.4:4.8)*s);}g.stroke();
  }
  g.restore();
}
// Sahadaki çizgiler: yaklaştıkça kalınlaşır. Yerleri oyunun ölçüleridir, değişmez.
function pitchLines(g,spot) {
  const thick=y=>mix(1.7,4.4,clamp((y-280)/(H-280),0,1)),color="#f6fff0";
  const flat=(x1,x2,y)=>{const t=thick(y);shape(g,[[x1,y-t/2],[x2,y-t/2],[x2,y+t/2],[x1,y+t/2]],color);};
  const slope=(x1,y1,x2,y2)=>{const a=thick(y1)*.62,b=thick(y2)*.62;shape(g,[[x1-a,y1],[x1+a,y1],[x2+b,y2],[x2-b,y2]],color);};
  g.save();g.globalAlpha=.92;
  flat(5,815,284);flat(116,704,363);slope(180,284,116,363);slope(640,284,704,363);
  flat(-4,824,476);slope(92,284,-4,476);slope(728,284,824,476);
  g.strokeStyle=color;g.lineWidth=4;g.beginPath();g.ellipse(410,470,118,46,0,.12*Math.PI,.88*Math.PI);g.stroke();
  oval(g,spot.x,spot.y+4,8,3.6,color);
  g.restore();
}

// --- Kale ---
const inner={left:253,right:567,top:136,bottom:265};
const threads={across:24,down:11,color:"#ffffff6b",width:1.15};
function netCloth(g,goal) {
  const {left,right,top,bottom}=goal;
  g.fillStyle="#06101e96";g.fillRect(left,top,right-left,bottom-top); // arkası koyu kalır: top, kaleci ve nişan seçilir
  shape(g,[[left,bottom],[inner.left,inner.bottom],[inner.right,inner.bottom],[right,bottom]],"#ffffff14");
  shape(g,[[left,top],[inner.left,inner.top],[inner.left,inner.bottom],[left,bottom]],"#ffffff17");
  shape(g,[[right,top],[inner.right,inner.top],[inner.right,inner.bottom],[right,bottom]],"#ffffff17");
  shape(g,[[left,top],[inner.left,inner.top],[inner.right,inner.top],[right,top]],"#ffffff0d");
  g.lineCap="round";g.lineJoin="round";
  for(const [color,width] of [["#0b1420",5],["#c9d3dd",2.8]]) { // arka demirler
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();
    g.moveTo(left,bottom-1);g.lineTo(inner.left,inner.bottom);g.lineTo(inner.right,inner.bottom);g.lineTo(right,bottom-1);
    g.moveTo(inner.left,inner.bottom);g.lineTo(inner.left,inner.top);g.lineTo(left,top);g.moveTo(inner.right,inner.bottom);g.lineTo(inner.right,inner.top);g.lineTo(right,top);g.stroke();
  }
}
// Ağın ipleri; golde esneyen parça da aynı iplerden çizilir. line(x1,y1,x2,y2)
function eachThread(goal,line) {
  const {left,right,top,bottom}=goal;
  for(let i=0;i<=threads.across;i++) {
    const f=mix(left,right,i/threads.across),b=mix(inner.left,inner.right,i/threads.across);
    line(f,top,b,inner.top);line(b,inner.top,b,inner.bottom);line(b,inner.bottom,f,bottom);
  }
  for(let i=0;i<=threads.down;i++) {
    const f=mix(top,bottom,i/threads.down),b=mix(inner.top,inner.bottom,i/threads.down);
    line(left,f,inner.left,b);line(inner.left,b,inner.right,b);line(inner.right,b,right,f);
  }
}
function netThreads(g,goal) {
  g.strokeStyle=threads.color;g.lineWidth=threads.width;g.beginPath();
  eachThread(goal,(x1,y1,x2,y2)=>{g.moveTo(x1,y1);g.lineTo(x2,y2);});g.stroke();
}
function frame(g,goal) {
  const {left,right,top,bottom}=goal,path=()=>{g.beginPath();g.moveTo(left,bottom);g.lineTo(left,top);g.lineTo(right,top);g.lineTo(right,bottom);};
  g.lineCap="round";g.lineJoin="round";
  for(const [color,width] of [["#0b1420",12.5],["#ffffff",8.6]]){g.strokeStyle=color;g.lineWidth=width;path();g.stroke();}
  g.strokeStyle="#b9c8d8";g.lineWidth=2.6;g.beginPath();g.moveTo(left+2.6,bottom-1);g.lineTo(left+2.6,top+2.6);g.lineTo(right-2.6,top+2.6);g.moveTo(right+2.6,bottom-1);g.lineTo(right+2.6,top);g.stroke();
}

// --- Işık kuleleri ---
function tower(g,x) {
  const edge="#0b1420";
  g.lineCap="round";
  for(const [color,width] of [[edge,9],["#66738a",5.6]]){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,60);g.lineTo(x,rim(x)-2);g.stroke();}
  g.strokeStyle="#ffffff33";g.lineWidth=1.4;g.beginPath();g.moveTo(x-1.4,62);g.lineTo(x-1.4,rim(x)-3);g.stroke();
  for(const [color,inset] of [[edge,0],["#3d4a63",2.5]]){g.fillStyle=color;rounded(g,x-43+inset,19+inset,86-2*inset,42-2*inset,8-inset);g.fill();}
}
function bulbs(g,x) {
  const edge="#0b1420";
  for(let row=0;row<2;row++)for(let i=0;i<5;i++){const lx=x-32+i*16,ly=31+row*18;oval(g,lx,ly,7.2,7.2,edge);oval(g,lx,ly,6,6,"#fff6cf");oval(g,lx-1.4,ly-1.6,2.6,2.4,"#ffffff");}
}
function beams(g) {
  g.save();g.globalCompositeOperation="lighter";
  for(const [x,to] of [[80,430],[740,390]]) {
    glow(g,x,40,150,[[0,"#fff4c4aa"],[.22,"#ffeaa04d"],[1,"#ffe59000"]]);
    for(const [spread,alpha] of [[150,.13],[84,.12]]){const f=g.createLinearGradient(x,40,to,400);f.addColorStop(0,fade("#fff3c0",alpha));f.addColorStop(1,fade("#fff3c0",0));shape(g,[[x-30,58],[x+30,58],[to+spread,430],[to-spread,430]],f);}
  }
  g.restore();
}

// Bir stadyumun bütün renkleri kendi beş renginden çıkar.
function paletteOf(theme) {
  const accent=vivid(light(theme.skyEnd)>.9?theme.stand:theme.skyEnd,.62,1.5),shirt=vivid(theme.stand,.42,1.7);
  return {
    skyTop:vivid(theme.sky,.1,1.5),sky:vivid(theme.sky,.24,1.5),low:vivid(theme.skyEnd,.52,1.25),
    near:vivid(theme.sky,.085,1.2),far:vivid(theme.sky,.19,1.3),cloud:vivid(theme.skyEnd,.62,1,.3),
    seat:vivid(theme.stand,.22,1.3),seatDark:vivid(theme.stand,.1,1.2),aisle:vivid(theme.stand,.34,.7),
    accent,shirt,accentDeep:vivid(theme.skyEnd,.3,1.6),board:vivid(theme.stand,.2,1.5),
    gold:"#ffd35c",lime:"#dfff69",away:"#ff6f61",
    turfFar:vivid(theme.turf,.38,1.45),turf:vivid(theme.turf,.47,1.5),turfNear:vivid(theme.turf,.34,1.45),
    stripe:vivid(theme.turf,.68,1.7,.27),blade:vivid(theme.turf,.7,1.7,.55),bladeDark:vivid(theme.turfEnd,.14,1.2,.4)
  };
}
const seedOf=theme=>[...[].concat(theme.name).join("")].reduce((n,ch)=>Math.imul(n,31)+ch.codePointAt(0)|0,7);
const standsPath=(g,top)=>{g.beginPath();g.moveTo(0,224);for(let x=0;x<=W;x+=20)g.lineTo(x,rim(x)-top);g.lineTo(W,224);g.closePath();};
const dusk=g=>{g.fillStyle=vertical(g,85,224,[[0,"#050a1666"],[.5,"#050a1622"],[1,"#050a1600"]]);standsPath(g,5);g.fill();};
// Aynı stadyum, kalenin iki yanındaki tribün ayakta. sitting: paint'in çizdiği resim; geri kalanı ondan alınır.
function paintCheer(g,theme,sitting,{detail=1}={}) {
  const p=paletteOf(theme),seed=seedOf(theme);
  g.save();g.drawImage(sitting,0,0,W,H);
  g.beginPath();g.rect(0,0,sides[0],219);g.rect(sides[1],0,W-sides[1],219);g.clip();
  stands(g,p);crowd(g,seeded(seed+1),p,fanStamps(p,seed,detail),true);flags(g,p,true);dusk(g);
  standsPath(g,5);g.clip();beams(g);lens(g);
  g.restore();
}
function lens(g) {const edge=g.createRadialGradient(410,270,250,410,290,560);edge.addColorStop(0,"#02081400");edge.addColorStop(1,"#02081466");g.fillStyle=edge;g.fillRect(0,0,W,H);}
function paint(g,theme,{goal,spot,detail=1,onCloth}={}) {
  const p=paletteOf(theme),seed=seedOf(theme),rand=seeded(seed);
  g.save();
  g.fillStyle=vertical(g,0,140,[[0,p.skyTop],[.55,p.sky],[1,p.low]]);g.fillRect(0,0,W,150);
  scenes[sceneOf(theme)](g,rand,p);
  tower(g,80);tower(g,740);
  stands(g,p);
  crowd(g,seeded(seed+1),p,fanStamps(p,seed,detail));
  flags(g,p);dusk(g);
  boards(g,p);
  pitch(g,rand,p);
  pitchLines(g,spot);
  photographer(g,176,276,1,"#ff8a3d");photographer(g,648,276,-1,"#36b6ff");
  cornerFlag(g,14,284,1,p.gold);cornerFlag(g,806,284,-1,p.gold);
  oval(g,410,287,206,9,"#04120d59");
  netCloth(g,goal);
  onCloth?.();
  netThreads(g,goal);
  frame(g,goal);
  beams(g);lens(g);
  bulbs(g,80);bulbs(g,740);
  g.save();g.globalCompositeOperation="lighter";for(const x of [80,740])glow(g,x,40,95,[[0,"#fff0b870"],[.5,"#ffe9a01f"],[1,"#ffe59000"]]);g.restore();
  g.restore();
}
// Seyirci kalıpları: birkaç düzine kişi bir kez çizilir, tribüne tek tek basılır. Stadyum değişince aynı tuvaller yeniden kullanılır.
let stampCache=null;
function fanStamps(p,seed,detail) {
  const key=[seed,detail,p.shirt].join();
  if(stampCache?.key===key)return stampCache.list;
  const wide=1.15*detail,list=[[p.accent,p.shirt,"#ffffff",p.gold,p.shirt],[p.away,"#ffffff",p.away,"#ffb4a6"]].map((shirts,side)=>[false,true].map(up=>Array.from({length:14},(_,i)=>{
    const canvas=stampCache?.list[side][up?1:0][i]??document.createElement("canvas");canvas.width=Math.ceil(fanBox.w*wide);canvas.height=Math.ceil(fanBox.h*wide);
    const g=canvas.getContext("2d");g.setTransform(wide,0,0,wide,-fanBox.x*wide,-fanBox.y*wide);
    const shirt=shirts[i%shirts.length];fan(g,seeded(seed+i*97+side*1009),shirt,shirt==="#ffffff"?shirts[0]:"#ffffff",up);return canvas;
  })));
  stampCache={key,list};
  return list;
}
// Dükkân kartındaki küçük resim: aynı manzara, renkler ve ışıklar; seyirciler yalnızca renkli başlardır.
function preview(g,theme,{goal,spot},{width,height}) {
  const p=paletteOf(theme),rand=seeded(9);
  g.save();g.beginPath();g.rect(0,0,width,height);g.clip();g.scale(width/690,width/690);g.translate(-65,34);
  g.fillStyle=vertical(g,-34,140,[[0,p.skyTop],[.55,p.sky],[1,p.low]]);g.fillRect(0,-34,W,184);
  scenes[sceneOf(theme)](g,seeded(4),p);tower(g,86);tower(g,734);stands(g,p);
  for(const color of [p.accent,p.shirt,"#ffffff",p.gold,"#e0a578"]) {
    g.beginPath();for(const row of rows)for(let i=0;i<12;i++){const x=165+rand()*490,y=rowY(row,x)-5;g.moveTo(x+6,y);g.arc(x,y,6,0,TAU);}
    g.fillStyle=color;g.fill();
  }
  boards(g,p);pitch(g,rand,p,0);pitchLines(g,spot);netCloth(g,goal);frame(g,goal);
  beams(g);bulbs(g,86);bulbs(g,734);
  g.globalCompositeOperation="lighter";for(const x of [86,734])glow(g,x,40,120,[[0,"#fff0b88c"],[.5,"#ffe9a02e"],[1,"#ffe59000"]]);
  g.restore();
}
window.stadiumArt={paint,paintCheer,preview,eachThread,threads,paletteOf,sceneOf,sceneNames,aisles,colors:{vivid,blend,fade}};
})();
