"use strict";

// Metinler Türkçe yazılır ve tr/setText ile gösterilir; İngilizcesi locale.js içindedir (K-018).
const {tr,setText,translatePage}=window.gameText;
const get = id => document.getElementById(id);
const field = get("field");
const c = field.getContext("2d");
const W = field.width;
const H = field.height;
const goal = {left:226,right:594,top:116,bottom:285};
const spot = {x:410,y:435};
const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
const mix = (a,b,t) => a+(b-a)*t;
const smooth = t => t*t*(3-2*t);

// Oyun saati ve duraklatma (K-031). Üç modun bütün hareketi, beklemesi ve zamanlayıcısı bu saati kullanır.
// Duraklayınca saat, kareler ve zamanlayıcılar birlikte durur; sürünce aynı noktadan devam eder. Zar atılmaz, sonuç işlenmez.
// Spikerin kendi süreleri gerçek saattedir, çünkü ses motorunu ölçer; duraklama onu susturur.
const pauseReasons=new Set(),gameFrames=new Map(),gameTimers=new Map();
let pausedAt=null,pausedFor=0,gameTicket=0;
const gamePaused=()=>pausedAt!==null;
const gameNow=()=>(pausedAt??performance.now())-pausedFor;
const askFrame=(id,entry)=>{entry.real=requestAnimationFrame(time=>{gameFrames.delete(id);entry.run(time-pausedFor);});};
const askTimer=(id,entry)=>{entry.real=setTimeout(()=>{gameTimers.delete(id);entry.run();},Math.max(0,entry.due-gameNow()));};
function gameFrame(run) {
  const id=++gameTicket,entry={run,real:null};
  gameFrames.set(id,entry);
  if(!gamePaused()) askFrame(id,entry);
  return id;
}
function cancelGameFrame(id) {
  if(gameFrames.has(id)) cancelAnimationFrame(gameFrames.get(id).real);
  gameFrames.delete(id);
}
function gameTimer(run,delay) {
  const id=++gameTicket,entry={run,due:gameNow()+delay,real:null};
  gameTimers.set(id,entry);
  if(!gamePaused()) askTimer(id,entry);
  return id;
}
function cancelGameTimer(id) {
  clearTimeout(gameTimers.get(id)?.real);
  gameTimers.delete(id);
}
// Birden çok sebep üst üste gelebilir (oyuncu duraklattı, sekme gizlendi); oyun ancak hepsi kalkınca sürer. Aynı sebep iki kez etki etmez.
function pauseGame(reason) {
  dropSwipes.forEach(drop=>drop());
  pauseReasons.add(reason);
  if(gamePaused()) return;
  pausedAt=performance.now();
  for(const {real} of gameFrames.values()) cancelAnimationFrame(real);
  for(const {real} of gameTimers.values()) clearTimeout(real);
  hushCommentary();
  window.gameSounds?.setPaused(true);
  syncGameplay();
}
function resumeGame(reason) {
  if(!pauseReasons.delete(reason)||pauseReasons.size) return;
  pausedFor+=performance.now()-pausedAt;pausedAt=null;
  gameFrames.forEach((entry,id)=>askFrame(id,entry));
  gameTimers.forEach((entry,id)=>askTimer(id,entry));
  window.gameSounds?.setPaused(false);
  syncGameplay();
}
// Oyun durumu: "play" oynanıyor, "stop" durdu, "break" doğal ara. Bugün dinleyen yoktur ve dışarıya hiçbir şey gitmez;
// ileride bir platform bağlanırsa yalnızca buraya bağlanır (K-006).
const gameListeners=new Set();
let gamePlaying=false,playerActed=false;
const tellGame=event=>gameListeners.forEach(listener=>listener(event));
function syncGameplay() {
  const playing=playerActed&&!gamePaused()&&roundActive();
  if(playing===gamePlaying) return;
  gamePlaying=playing;
  tellGame(playing?"play":"stop");
}
// Yeni seri, maç, turnuva turu veya frikik serisi başlamadan hemen önce.
function gameBreak() {
  gamePlaying&&(gamePlaying=false,tellGame("stop"));
  tellGame("break");
}
window.gameControl={pause:pauseGame,resume:resumeGame,listen(listener){gameListeners.add(listener);return ()=>gameListeners.delete(listener);},
  get paused(){return gamePaused();},get playing(){return gamePlaying;}};
const maxShots = 5;
const rewardGoals = 3;
const seriesReward = 10;
const goldKey = "son-penalti-altin";
const profileKey = "son-penalti-ekipman";
const balls = new Map([
  ["classic",{name:"Klasik Top",price:0,glow:"#fffdf1",base:"#e3eee3",edge:"#7f9f99",patch:"#192c31"}],
  ["blue",{name:"Mavi Top",price:30,glow:"#e1f9ff",base:"#64ceff",edge:"#1755a4",patch:"#104675"}],
  ["red",{name:"Kırmızı Top",price:70,glow:"#ffe4b5",base:"#ff7b67",edge:"#ae2c38",patch:"#7a2435"}],
  ["purple",{name:"Mor Top",price:120,glow:"#f6e7ff",base:"#c7a0ff",edge:"#5f368e",patch:"#58287d"}],
  ["lime",{name:"Yeşil Top",price:40,glow:"#efffbd",base:"#9dd949",edge:"#3e781c",patch:"#214e25"}],
  ["sunset",{name:"Gün Batımı",price:50,glow:"#fff1ab",base:"#ff9e50",edge:"#c13a50",patch:"#bd395e",accent:"#ffe58d",pattern:"stripes"}],
  ["surf",{name:"Turkuaz Dalga",price:90,glow:"#d0fff6",base:"#4ed7c6",edge:"#137482",patch:"#157e98",accent:"#e6ffe7",pattern:"wave"}],
  ["rose",{name:"Pembe Yıldız",price:100,glow:"#ffe0ef",base:"#fa86be",edge:"#a82769",patch:"#861d63",accent:"#ffeaa9",pattern:"star"}],
  ["tiger",{name:"Kaplan",price:150,glow:"#fff0a5",base:"#fbb04b",edge:"#c35927",patch:"#332a2b",accent:"#ffc969",pattern:"stripes"}],
  ["bolt",{name:"Şimşek",price:170,glow:"#b0bfff",base:"#5a74da",edge:"#263161",patch:"#252355",accent:"#f8fb79",pattern:"bolt"}],
  ["frost",{name:"Buz Kristali",price:220,glow:"#f6ffff",base:"#b1e5ff",edge:"#4e84b4",patch:"#396f9a",accent:"#f4fdff",pattern:"crystal"}],
  ["night",{name:"Gece Göğü",price:250,glow:"#8893cb",base:"#3f467e",edge:"#161b3c",patch:"#9695eb",accent:"#fff0b2",pattern:"orbit"}],
  ["rainbow",{name:"Gökkuşağı",price:320,glow:"#fffdf9",base:"#d8e7ff",edge:"#716caa",pattern:"rainbow"}],
  ["trophy",{name:"Altın Kupa",price:400,glow:"#fff6a6",base:"#f6c853",edge:"#a7631b",patch:"#874815",accent:"#fff9c0",pattern:"star"}]
]);

const stadiums=new Map([
  ["classic",{name:"Klasik Stadyum",price:0,sky:"#143a6e",skyEnd:"#35b6a4",stand:"#1d6f74",crowd:"#123b4a",turf:"#2f8f4e",turfEnd:"#173d2a"}],
  ["night",{name:"Gece Arenası",price:100,sky:"#080e2d",skyEnd:"#202b60",stand:"#252654",crowd:"#141735",turf:"#287253",turfEnd:"#0b382b"}],
  ["sunset",{name:"Gün Batımı",price:150,sky:"#ba5a43",skyEnd:"#e9aa6d",stand:"#8b514b",crowd:"#56343f",turf:"#548a4b",turfEnd:"#214d30"}],
  ["blue",{name:"Mavi Arena",price:220,sky:"#163a69",skyEnd:"#4e83a8",stand:"#26598a",crowd:"#163b69",turf:"#368c69",turfEnd:"#1b5541"}],
  ["gold",{name:"Şampiyon Stadyumu",price:350,sky:"#473220",skyEnd:"#b68b4e",stand:"#99723e",crowd:"#554026",turf:"#59954b",turfEnd:"#28502d"}]
]);
let activeStadium=stadiums.get("classic");
const defaultShirt = {body:"#ffb34e",sleeves:"#e98b43",stripe:"#f7d06f"};
const shirtPrice = 40;
const shirts = new Map([
  ["blue",{name:"Mavi Forma",price:shirtPrice,body:"#459af1",sleeves:"#2563aa",stripe:"#a3d9ff"}],
  ["red",{name:"Kırmızı Forma",price:shirtPrice,body:"#ed595c",sleeves:"#aa2839",stripe:"#ffada2"}],
  ["lime",{name:"Yeşil Forma",price:shirtPrice,body:"#8bd44d",sleeves:"#46852f",stripe:"#d8fba6"}],
  ["violet",{name:"Mor Forma",price:shirtPrice,body:"#a37aed",sleeves:"#613eac",stripe:"#e5d2ff"}],
  ["pink",{name:"Pembe Forma",price:shirtPrice,body:"#f582b4",sleeves:"#af3d78",stripe:"#ffd4e8"}],
  ["white",{name:"Beyaz Forma",price:shirtPrice,body:"#f1f7f5",sleeves:"#8fb8c0",stripe:"#52929d"}],
  ["brazil",{name:"🇧🇷 Brezilya Forması",price:shirtPrice,body:"#ffdf28",sleeves:"#ffdf28",stripe:"#16884a",national:"brazil"}],
  ["portugal",{name:"🇵🇹 Portekiz Forması",price:shirtPrice,body:"#b71932",sleeves:"#a5122b",stripe:"#087a46",national:"portugal"}],
  ["argentina",{name:"🇦🇷 Arjantin Forması",price:shirtPrice,body:"#f8fbff",sleeves:"#85c9f1",stripe:"#75bce8",national:"argentina"}],
  ["france",{name:"🇫🇷 Fransa Forması",price:shirtPrice,body:"#17366f",sleeves:"#102754",stripe:"#e63a49",national:"france"}],
  ["spain",{name:"🇪🇸 İspanya Forması",price:shirtPrice,body:"#d91f32",sleeves:"#c41628",stripe:"#ffc928",national:"spain"}],
  ["turkey",{name:"🇹🇷 Türkiye Forması",price:shirtPrice,body:"#f9fafb",sleeves:"#e8edf2",stripe:"#e51b35",national:"turkey"}]
]);

balls.set("box-emerald",{name:"Zümrüt Yıldızı",price:100,boxOnly:true,glow:"#e5fff0",base:"#16b98a",edge:"#075b55",patch:"#103f48",accent:"#fff4a1",pattern:"star"});
shirts.set("box-royal",{name:"Kraliyet Forması",price:200,boxOnly:true,body:"#23134c",sleeves:"#492a88",stripe:"#f6cc59"});
stadiums.set("box-aurora",{name:"Aurora Arenası",price:200,boxOnly:true,sky:"#12304e",skyEnd:"#39a69c",stand:"#254a69",crowd:"#182b48",turf:"#369c73",turfEnd:"#124b43"});
balls.set("box-ball-0",{"name":["{0} Özel Top","Safir"],"price":100,"boxOnly":true,"glow":"#d8faff","base":"#2879dc","edge":"#263849","patch":"#17283b","accent":"#d8faff","pattern":"star"});
shirts.set("box-shirt-0",{"name":["{0} Özel Forma","Safir"],"price":200,"boxOnly":true,"body":"#2879dc","sleeves":"#25304b","stripe":"#d8faff"});
stadiums.set("box-stadium-0",{"name":["{0} Arenası","Safir"],"price":200,"boxOnly":true,"sky":"#2879dc","skyEnd":"#d8faff","stand":"#2879dc","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-1",{"name":["{0} Özel Top","Lav"],"price":100,"boxOnly":true,"glow":"#ffd26a","base":"#d83d34","edge":"#263849","patch":"#17283b","accent":"#ffd26a","pattern":"wave"});
shirts.set("box-shirt-1",{"name":["{0} Özel Forma","Lav"],"price":200,"boxOnly":true,"body":"#d83d34","sleeves":"#25304b","stripe":"#ffd26a"});
stadiums.set("box-stadium-1",{"name":["{0} Arenası","Lav"],"price":200,"boxOnly":true,"sky":"#d83d34","skyEnd":"#ffd26a","stand":"#d83d34","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-2",{"name":["{0} Özel Top","Galaksi"],"price":100,"boxOnly":true,"glow":"#e6b7ff","base":"#713db8","edge":"#263849","patch":"#17283b","accent":"#e6b7ff","pattern":"bolt"});
shirts.set("box-shirt-2",{"name":["{0} Özel Forma","Galaksi"],"price":200,"boxOnly":true,"body":"#713db8","sleeves":"#25304b","stripe":"#e6b7ff"});
stadiums.set("box-stadium-2",{"name":["{0} Arenası","Galaksi"],"price":200,"boxOnly":true,"sky":"#713db8","skyEnd":"#e6b7ff","stand":"#713db8","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-3",{"name":["{0} Özel Top","Gümüş"],"price":100,"boxOnly":true,"glow":"#ffffff","base":"#aabac9","edge":"#263849","patch":"#17283b","accent":"#ffffff","pattern":"crystal"});
shirts.set("box-shirt-3",{"name":["{0} Özel Forma","Gümüş"],"price":200,"boxOnly":true,"body":"#aabac9","sleeves":"#25304b","stripe":"#ffffff"});
stadiums.set("box-stadium-3",{"name":["{0} Arenası","Gümüş"],"price":200,"boxOnly":true,"sky":"#aabac9","skyEnd":"#ffffff","stand":"#aabac9","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-4",{"name":["{0} Özel Top","Mercan"],"price":100,"boxOnly":true,"glow":"#ffe3c4","base":"#f77d76","edge":"#263849","patch":"#17283b","accent":"#ffe3c4","pattern":"stripes"});
shirts.set("box-shirt-4",{"name":["{0} Özel Forma","Mercan"],"price":200,"boxOnly":true,"body":"#f77d76","sleeves":"#25304b","stripe":"#ffe3c4"});
stadiums.set("box-stadium-4",{"name":["{0} Arenası","Mercan"],"price":200,"boxOnly":true,"sky":"#f77d76","skyEnd":"#ffe3c4","stand":"#f77d76","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-5",{"name":["{0} Özel Top","Okyanus"],"price":100,"boxOnly":true,"glow":"#70f2e4","base":"#167d9a","edge":"#263849","patch":"#17283b","accent":"#70f2e4","pattern":"star"});
shirts.set("box-shirt-5",{"name":["{0} Özel Forma","Okyanus"],"price":200,"boxOnly":true,"body":"#167d9a","sleeves":"#25304b","stripe":"#70f2e4"});
stadiums.set("box-stadium-5",{"name":["{0} Arenası","Okyanus"],"price":200,"boxOnly":true,"sky":"#167d9a","skyEnd":"#70f2e4","stand":"#167d9a","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-6",{"name":["{0} Özel Top","Gece"],"price":100,"boxOnly":true,"glow":"#d6a9ff","base":"#263049","edge":"#263849","patch":"#17283b","accent":"#d6a9ff","pattern":"wave"});
shirts.set("box-shirt-6",{"name":["{0} Özel Forma","Gece"],"price":200,"boxOnly":true,"body":"#263049","sleeves":"#25304b","stripe":"#d6a9ff"});
stadiums.set("box-stadium-6",{"name":["{0} Arenası","Gece"],"price":200,"boxOnly":true,"sky":"#263049","skyEnd":"#d6a9ff","stand":"#263049","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-7",{"name":["{0} Özel Top","Güneş"],"price":100,"boxOnly":true,"glow":"#fff5aa","base":"#e9a51b","edge":"#263849","patch":"#17283b","accent":"#fff5aa","pattern":"bolt"});
shirts.set("box-shirt-7",{"name":["{0} Özel Forma","Güneş"],"price":200,"boxOnly":true,"body":"#e9a51b","sleeves":"#25304b","stripe":"#fff5aa"});
stadiums.set("box-stadium-7",{"name":["{0} Arenası","Güneş"],"price":200,"boxOnly":true,"sky":"#e9a51b","skyEnd":"#fff5aa","stand":"#e9a51b","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-8",{"name":["{0} Özel Top","Orman"],"price":100,"boxOnly":true,"glow":"#c5f68a","base":"#36794b","edge":"#263849","patch":"#17283b","accent":"#c5f68a","pattern":"crystal"});
shirts.set("box-shirt-8",{"name":["{0} Özel Forma","Orman"],"price":200,"boxOnly":true,"body":"#36794b","sleeves":"#25304b","stripe":"#c5f68a"});
stadiums.set("box-stadium-8",{"name":["{0} Arenası","Orman"],"price":200,"boxOnly":true,"sky":"#36794b","skyEnd":"#c5f68a","stand":"#36794b","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-9",{"name":["{0} Özel Top","Buz"],"price":100,"boxOnly":true,"glow":"#f6ffff","base":"#82c9ed","edge":"#263849","patch":"#17283b","accent":"#f6ffff","pattern":"stripes"});
shirts.set("box-shirt-9",{"name":["{0} Özel Forma","Buz"],"price":200,"boxOnly":true,"body":"#82c9ed","sleeves":"#25304b","stripe":"#f6ffff"});
stadiums.set("box-stadium-9",{"name":["{0} Arenası","Buz"],"price":200,"boxOnly":true,"sky":"#82c9ed","skyEnd":"#f6ffff","stand":"#82c9ed","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-10",{"name":["{0} Özel Top","Volkan"],"price":100,"boxOnly":true,"glow":"hsl(72,85%,82%)","base":"hsl(12,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(72,85%,82%)","pattern":"star"});
shirts.set("box-shirt-10",{"name":["{0} Özel Forma","Volkan"],"price":200,"boxOnly":true,"body":"hsl(12,65%,48%)","sleeves":"#25304b","stripe":"hsl(72,85%,82%)"});
stadiums.set("box-stadium-10",{"name":["{0} Arenası","Volkan"],"price":200,"boxOnly":true,"sky":"hsl(12,65%,48%)","skyEnd":"hsl(72,85%,82%)","stand":"hsl(12,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-11",{"name":["{0} Özel Top","Kutup"],"price":100,"boxOnly":true,"glow":"hsl(209,85%,82%)","base":"hsl(149,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(209,85%,82%)","pattern":"wave"});
shirts.set("box-shirt-11",{"name":["{0} Özel Forma","Kutup"],"price":200,"boxOnly":true,"body":"hsl(149,65%,48%)","sleeves":"#25304b","stripe":"hsl(209,85%,82%)"});
stadiums.set("box-stadium-11",{"name":["{0} Arenası","Kutup"],"price":200,"boxOnly":true,"sky":"hsl(149,65%,48%)","skyEnd":"hsl(209,85%,82%)","stand":"hsl(149,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-12",{"name":["{0} Özel Top","Neon"],"price":100,"boxOnly":true,"glow":"hsl(346,85%,82%)","base":"hsl(286,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(346,85%,82%)","pattern":"bolt"});
shirts.set("box-shirt-12",{"name":["{0} Özel Forma","Neon"],"price":200,"boxOnly":true,"body":"hsl(286,65%,48%)","sleeves":"#25304b","stripe":"hsl(346,85%,82%)"});
stadiums.set("box-stadium-12",{"name":["{0} Arenası","Neon"],"price":200,"boxOnly":true,"sky":"hsl(286,65%,48%)","skyEnd":"hsl(346,85%,82%)","stand":"hsl(286,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-13",{"name":["{0} Özel Top","Elmas"],"price":100,"boxOnly":true,"glow":"hsl(123,85%,82%)","base":"hsl(63,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(123,85%,82%)","pattern":"crystal"});
shirts.set("box-shirt-13",{"name":["{0} Özel Forma","Elmas"],"price":200,"boxOnly":true,"body":"hsl(63,65%,48%)","sleeves":"#25304b","stripe":"hsl(123,85%,82%)"});
stadiums.set("box-stadium-13",{"name":["{0} Arenası","Elmas"],"price":200,"boxOnly":true,"sky":"hsl(63,65%,48%)","skyEnd":"hsl(123,85%,82%)","stand":"hsl(63,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-14",{"name":["{0} Özel Top","Yakut"],"price":100,"boxOnly":true,"glow":"hsl(260,85%,82%)","base":"hsl(200,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(260,85%,82%)","pattern":"stripes"});
shirts.set("box-shirt-14",{"name":["{0} Özel Forma","Yakut"],"price":200,"boxOnly":true,"body":"hsl(200,65%,48%)","sleeves":"#25304b","stripe":"hsl(260,85%,82%)"});
stadiums.set("box-stadium-14",{"name":["{0} Arenası","Yakut"],"price":200,"boxOnly":true,"sky":"hsl(200,65%,48%)","skyEnd":"hsl(260,85%,82%)","stand":"hsl(200,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-15",{"name":["{0} Özel Top","Ametist"],"price":100,"boxOnly":true,"glow":"hsl(37,85%,82%)","base":"hsl(337,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(37,85%,82%)","pattern":"orbit"});
shirts.set("box-shirt-15",{"name":["{0} Özel Forma","Ametist"],"price":200,"boxOnly":true,"body":"hsl(337,65%,48%)","sleeves":"#25304b","stripe":"hsl(37,85%,82%)"});
stadiums.set("box-stadium-15",{"name":["{0} Arenası","Ametist"],"price":200,"boxOnly":true,"sky":"hsl(337,65%,48%)","skyEnd":"hsl(37,85%,82%)","stand":"hsl(337,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-16",{"name":["{0} Özel Top","Fırtına"],"price":100,"boxOnly":true,"glow":"hsl(174,85%,82%)","base":"hsl(114,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(174,85%,82%)","pattern":"rainbow"});
shirts.set("box-shirt-16",{"name":["{0} Özel Forma","Fırtına"],"price":200,"boxOnly":true,"body":"hsl(114,65%,48%)","sleeves":"#25304b","stripe":"hsl(174,85%,82%)"});
stadiums.set("box-stadium-16",{"name":["{0} Arenası","Fırtına"],"price":200,"boxOnly":true,"sky":"hsl(114,65%,48%)","skyEnd":"hsl(174,85%,82%)","stand":"hsl(114,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-17",{"name":["{0} Özel Top","Çöl"],"price":100,"boxOnly":true,"glow":"hsl(311,85%,82%)","base":"hsl(251,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(311,85%,82%)","pattern":"star"});
shirts.set("box-shirt-17",{"name":["{0} Özel Forma","Çöl"],"price":200,"boxOnly":true,"body":"hsl(251,65%,48%)","sleeves":"#25304b","stripe":"hsl(311,85%,82%)"});
stadiums.set("box-stadium-17",{"name":["{0} Arenası","Çöl"],"price":200,"boxOnly":true,"sky":"hsl(251,65%,48%)","skyEnd":"hsl(311,85%,82%)","stand":"hsl(251,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-18",{"name":["{0} Özel Top","Şafak"],"price":100,"boxOnly":true,"glow":"hsl(88,85%,82%)","base":"hsl(28,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(88,85%,82%)","pattern":"wave"});
shirts.set("box-shirt-18",{"name":["{0} Özel Forma","Şafak"],"price":200,"boxOnly":true,"body":"hsl(28,65%,48%)","sleeves":"#25304b","stripe":"hsl(88,85%,82%)"});
stadiums.set("box-stadium-18",{"name":["{0} Arenası","Şafak"],"price":200,"boxOnly":true,"sky":"hsl(28,65%,48%)","skyEnd":"hsl(88,85%,82%)","stand":"hsl(28,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-19",{"name":["{0} Özel Top","Ay"],"price":100,"boxOnly":true,"glow":"hsl(225,85%,82%)","base":"hsl(165,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(225,85%,82%)","pattern":"bolt"});
shirts.set("box-shirt-19",{"name":["{0} Özel Forma","Ay"],"price":200,"boxOnly":true,"body":"hsl(165,65%,48%)","sleeves":"#25304b","stripe":"hsl(225,85%,82%)"});
stadiums.set("box-stadium-19",{"name":["{0} Arenası","Ay"],"price":200,"boxOnly":true,"sky":"hsl(165,65%,48%)","skyEnd":"hsl(225,85%,82%)","stand":"hsl(165,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-20",{"name":["{0} Özel Top","Mars"],"price":100,"boxOnly":true,"glow":"hsl(2,85%,82%)","base":"hsl(302,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(2,85%,82%)","pattern":"crystal"});
shirts.set("box-shirt-20",{"name":["{0} Özel Forma","Mars"],"price":200,"boxOnly":true,"body":"hsl(302,65%,48%)","sleeves":"#25304b","stripe":"hsl(2,85%,82%)"});
stadiums.set("box-stadium-20",{"name":["{0} Arenası","Mars"],"price":200,"boxOnly":true,"sky":"hsl(302,65%,48%)","skyEnd":"hsl(2,85%,82%)","stand":"hsl(302,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-21",{"name":["{0} Özel Top","Venüs"],"price":100,"boxOnly":true,"glow":"hsl(139,85%,82%)","base":"hsl(79,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(139,85%,82%)","pattern":"stripes"});
shirts.set("box-shirt-21",{"name":["{0} Özel Forma","Venüs"],"price":200,"boxOnly":true,"body":"hsl(79,65%,48%)","sleeves":"#25304b","stripe":"hsl(139,85%,82%)"});
stadiums.set("box-stadium-21",{"name":["{0} Arenası","Venüs"],"price":200,"boxOnly":true,"sky":"hsl(79,65%,48%)","skyEnd":"hsl(139,85%,82%)","stand":"hsl(79,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-22",{"name":["{0} Özel Top","Satürn"],"price":100,"boxOnly":true,"glow":"hsl(276,85%,82%)","base":"hsl(216,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(276,85%,82%)","pattern":"orbit"});
shirts.set("box-shirt-22",{"name":["{0} Özel Forma","Satürn"],"price":200,"boxOnly":true,"body":"hsl(216,65%,48%)","sleeves":"#25304b","stripe":"hsl(276,85%,82%)"});
stadiums.set("box-stadium-22",{"name":["{0} Arenası","Satürn"],"price":200,"boxOnly":true,"sky":"hsl(216,65%,48%)","skyEnd":"hsl(276,85%,82%)","stand":"hsl(216,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-23",{"name":["{0} Özel Top","Bulut"],"price":100,"boxOnly":true,"glow":"hsl(53,85%,82%)","base":"hsl(353,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(53,85%,82%)","pattern":"rainbow"});
shirts.set("box-shirt-23",{"name":["{0} Özel Forma","Bulut"],"price":200,"boxOnly":true,"body":"hsl(353,65%,48%)","sleeves":"#25304b","stripe":"hsl(53,85%,82%)"});
stadiums.set("box-stadium-23",{"name":["{0} Arenası","Bulut"],"price":200,"boxOnly":true,"sky":"hsl(353,65%,48%)","skyEnd":"hsl(53,85%,82%)","stand":"hsl(353,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-24",{"name":["{0} Özel Top","Çelik"],"price":100,"boxOnly":true,"glow":"hsl(190,85%,82%)","base":"hsl(130,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(190,85%,82%)","pattern":"star"});
shirts.set("box-shirt-24",{"name":["{0} Özel Forma","Çelik"],"price":200,"boxOnly":true,"body":"hsl(130,65%,48%)","sleeves":"#25304b","stripe":"hsl(190,85%,82%)"});
stadiums.set("box-stadium-24",{"name":["{0} Arenası","Çelik"],"price":200,"boxOnly":true,"sky":"hsl(130,65%,48%)","skyEnd":"hsl(190,85%,82%)","stand":"hsl(130,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-25",{"name":["{0} Özel Top","Bronz"],"price":100,"boxOnly":true,"glow":"hsl(327,85%,82%)","base":"hsl(267,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(327,85%,82%)","pattern":"wave"});
shirts.set("box-shirt-25",{"name":["{0} Özel Forma","Bronz"],"price":200,"boxOnly":true,"body":"hsl(267,65%,48%)","sleeves":"#25304b","stripe":"hsl(327,85%,82%)"});
stadiums.set("box-stadium-25",{"name":["{0} Arenası","Bronz"],"price":200,"boxOnly":true,"sky":"hsl(267,65%,48%)","skyEnd":"hsl(327,85%,82%)","stand":"hsl(267,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-26",{"name":["{0} Özel Top","İnci"],"price":100,"boxOnly":true,"glow":"hsl(104,85%,82%)","base":"hsl(44,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(104,85%,82%)","pattern":"bolt"});
shirts.set("box-shirt-26",{"name":["{0} Özel Forma","İnci"],"price":200,"boxOnly":true,"body":"hsl(44,65%,48%)","sleeves":"#25304b","stripe":"hsl(104,85%,82%)"});
stadiums.set("box-stadium-26",{"name":["{0} Arenası","İnci"],"price":200,"boxOnly":true,"sky":"hsl(44,65%,48%)","skyEnd":"hsl(104,85%,82%)","stand":"hsl(44,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-27",{"name":["{0} Özel Top","Zeytin"],"price":100,"boxOnly":true,"glow":"hsl(241,85%,82%)","base":"hsl(181,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(241,85%,82%)","pattern":"crystal"});
shirts.set("box-shirt-27",{"name":["{0} Özel Forma","Zeytin"],"price":200,"boxOnly":true,"body":"hsl(181,65%,48%)","sleeves":"#25304b","stripe":"hsl(241,85%,82%)"});
stadiums.set("box-stadium-27",{"name":["{0} Arenası","Zeytin"],"price":200,"boxOnly":true,"sky":"hsl(181,65%,48%)","skyEnd":"hsl(241,85%,82%)","stand":"hsl(181,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-28",{"name":["{0} Özel Top","Limon"],"price":100,"boxOnly":true,"glow":"hsl(18,85%,82%)","base":"hsl(318,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(18,85%,82%)","pattern":"stripes"});
shirts.set("box-shirt-28",{"name":["{0} Özel Forma","Limon"],"price":200,"boxOnly":true,"body":"hsl(318,65%,48%)","sleeves":"#25304b","stripe":"hsl(18,85%,82%)"});
stadiums.set("box-stadium-28",{"name":["{0} Arenası","Limon"],"price":200,"boxOnly":true,"sky":"hsl(318,65%,48%)","skyEnd":"hsl(18,85%,82%)","stand":"hsl(318,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-29",{"name":["{0} Özel Top","Lavanta"],"price":100,"boxOnly":true,"glow":"hsl(155,85%,82%)","base":"hsl(95,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(155,85%,82%)","pattern":"orbit"});
shirts.set("box-shirt-29",{"name":["{0} Özel Forma","Lavanta"],"price":200,"boxOnly":true,"body":"hsl(95,65%,48%)","sleeves":"#25304b","stripe":"hsl(155,85%,82%)"});
stadiums.set("box-stadium-29",{"name":["{0} Arenası","Lavanta"],"price":200,"boxOnly":true,"sky":"hsl(95,65%,48%)","skyEnd":"hsl(155,85%,82%)","stand":"hsl(95,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-30",{"name":["{0} Özel Top","Kobalt"],"price":100,"boxOnly":true,"glow":"hsl(292,85%,82%)","base":"hsl(232,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(292,85%,82%)","pattern":"rainbow"});
shirts.set("box-shirt-30",{"name":["{0} Özel Forma","Kobalt"],"price":200,"boxOnly":true,"body":"hsl(232,65%,48%)","sleeves":"#25304b","stripe":"hsl(292,85%,82%)"});
stadiums.set("box-stadium-30",{"name":["{0} Arenası","Kobalt"],"price":200,"boxOnly":true,"sky":"hsl(232,65%,48%)","skyEnd":"hsl(292,85%,82%)","stand":"hsl(232,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-31",{"name":["{0} Özel Top","Turmalin"],"price":100,"boxOnly":true,"glow":"hsl(69,85%,82%)","base":"hsl(9,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(69,85%,82%)","pattern":"star"});
shirts.set("box-shirt-31",{"name":["{0} Özel Forma","Turmalin"],"price":200,"boxOnly":true,"body":"hsl(9,65%,48%)","sleeves":"#25304b","stripe":"hsl(69,85%,82%)"});
stadiums.set("box-stadium-31",{"name":["{0} Arenası","Turmalin"],"price":200,"boxOnly":true,"sky":"hsl(9,65%,48%)","skyEnd":"hsl(69,85%,82%)","stand":"hsl(9,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
balls.set("box-ball-32",{"name":["{0} Özel Top","Kuzey"],"price":100,"boxOnly":true,"glow":"hsl(206,85%,82%)","base":"hsl(146,65%,48%)","edge":"#263849","patch":"#17283b","accent":"hsl(206,85%,82%)","pattern":"wave"});
shirts.set("box-shirt-32",{"name":["{0} Özel Forma","Kuzey"],"price":200,"boxOnly":true,"body":"hsl(146,65%,48%)","sleeves":"#25304b","stripe":"hsl(206,85%,82%)"});
stadiums.set("box-stadium-32",{"name":["{0} Arenası","Kuzey"],"price":200,"boxOnly":true,"sky":"hsl(146,65%,48%)","skyEnd":"hsl(206,85%,82%)","stand":"hsl(146,65%,48%)","crowd":"#192b39","turf":"#368a59","turfEnd":"#153e2a"});
for(let i=33;i<99;i++){
 const themes=["Atlas","Nova","Meteor","Prizma","Kanyon","Kozmos","Okyanus","Kristal","Şimşek","Ufuk","Ekinoks"];
 const theme=themes[(i-33)%11],no=1+Math.floor((i-33)/11);
 const hue=(i*137.508)%360;
 const c="hsl("+hue+", "+(55+i%30)+"%, "+(35+i%25)+"%)",a="hsl("+((hue+65)%360)+", 85%, 82%)";
 balls.set("box-ball-"+i,{name:["{0} {1} Top",theme,no],price:100,boxOnly:true,glow:a,base:c,edge:"#263849",patch:"#17283b",accent:a,pattern:["star","wave","bolt","crystal","stripes","orbit","rainbow"][i%7]});
 shirts.set("box-shirt-"+i,{name:["{0} {1} Forma",theme,no],price:200,boxOnly:true,body:c,sleeves:a,stripe:"#25304b"});
 stadiums.set("box-stadium-"+i,{name:["{0} {1} Arenası",theme,no],price:200,boxOnly:true,sky:c,skyEnd:a,stand:c,crowd:"#192b39",turf:"#368a59",turfEnd:"#153e2a"});
}
function ensureExtraModel(kind,i,auto=false){
 const map=kind==="ball"?balls:kind==="shirt"?shirts:stadiums,id=(auto?"box-auto-":"box-")+kind+"-"+i;
 if(map.has(id))return id;
 const hue=(i*137.508)%360,c="hsl("+hue+", 70%, "+(35+i%25)+"%)",a="hsl("+((hue+65)%360)+", 85%, 82%)";
 const no=i+(auto?1:2);
 map.set(id,kind==="ball"?{name:["Özel Seri {0} Top",no],price:100,boxOnly:true,glow:a,base:c,edge:"#263849",patch:"#17283b",accent:a,pattern:["star","wave","bolt","crystal","stripes","orbit","rainbow"][i%7]}:kind==="shirt"?{name:["Özel Seri {0} Forma",no],price:200,boxOnly:true,body:c,sleeves:a,stripe:"#25304b"}:{name:["Özel Seri {0} Arenası",no],price:200,boxOnly:true,sky:c,skyEnd:a,stand:c,crowd:"#192b39",turf:"#368a59",turfEnd:"#153e2a"});
 return id;
}
function restoreExtraModels(saved){
 for(const [key,kind] of [["owned","ball"],["ownedShirts","shirt"],["ownedStadiums","stadium"]]){
 for(const id of Array.isArray(saved[key])?saved[key]:[]){const m=typeof id==="string"&&id.match(/^box-(auto-)?(ball|shirt|stadium)-(\d+)$/);if(m&&m[2]===kind&&Number.isSafeInteger(Number(m[3]))&&(m[1]||Number(m[3])>=99))ensureExtraModel(kind,Number(m[3]),!!m[1]);}
 }
}
function polygon(ctx,points,fill,stroke,width=1) {
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  if(fill) {ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
  if(stroke) {ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}

function ellipse(ctx,x,y,rx,ry,fill) {
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
}

// Ekrandaki noktayı (CSS pikseli) sahanın W×H mantıksal koordinatına çevirir.
// Görüntü, object-fit:contain ile kenarlık ve dolgunun içindeki alana sığdırılıp ortalanır.
// Tuvalin piksel çözünürlüğü ve devicePixelRatio bu hesaba girmez.
// inside=false: nokta görüntünün dışındaki boş alanda. Tuval görünmüyorsa null döner.
// Tuvaldeki görüntünün sayfadaki yeri (CSS pikseli). Tuval kapalı bir penceredeyse null.
function fieldBox(canvas) {
  const rect=canvas.getBoundingClientRect(),css=getComputedStyle(canvas);
  const edge=side=>(parseFloat(css["border"+side+"Width"])||0)+(parseFloat(css["padding"+side])||0);
  const width=rect.width-edge("Left")-edge("Right"),height=rect.height-edge("Top")-edge("Bottom");
  if(!(width>0&&height>0))return null;
  const scale=Math.min(width/W,height/H);
  return {left:rect.left+edge("Left")+(width-W*scale)/2,top:rect.top+edge("Top")+(height-H*scale)/2,scale};
}
function fieldPoint(canvas,event) {
  const box=fieldBox(canvas);
  if(!box)return null;
  const x=(event.clientX-box.left)/box.scale,y=(event.clientY-box.top)/box.scale;
  return {x,y,scale:box.scale,inside:x>=0&&x<=W&&y>=0&&y<=H};
}

// Çözünürlük (K-021). Tuvalin pikseli ekrandaki boyutuna ve yoğunluğuna uyar: en az 820×510,
// en çok 1,5 katı (1230×765). Daha yüksek sınır ancak gerçek telefon ölçümünden sonra açılır.
// Bütün çizimler 820×510 koordinatlarıyla sürer; ölçeği tuvalin dönüşümü taşır.
// Onda birlik adımlarda iki kenar da tam sayı çıkar ve pencere her piksel oynadığında tuval yenilenmez.
const maxDetail=1.5;
const fields=new Map(); // tuval → {ctx, redraw, detail}
const detailOf=ctx=>fields.get(ctx.canvas)?.detail??1;
function neededDetail(canvas) {
  const box=fieldBox(canvas);
  return box?clamp(Math.ceil(box.scale*(devicePixelRatio||1)*10-.01)/10,1,maxDetail):null;
}
function fitField(canvas) {
  const shown=fields.get(canvas),detail=neededDetail(canvas);
  if(!detail||detail===shown.detail)return;
  shown.detail=detail;
  canvas.width=Math.round(W*detail);canvas.height=Math.round(H*detail); // tuvali siler
  shown.ctx.setTransform(detail,0,0,detail,0,0);
  updateStadium(detail);
  shown.redraw();
}
const fieldSizes="ResizeObserver" in window?new ResizeObserver(list=>list.forEach(entry=>fitField(entry.target))):null;
function watchField(canvas,ctx,redraw) {
  fields.set(canvas,{ctx,redraw,detail:1});
  fitField(canvas);
  fieldSizes?.observe(canvas);
}
// Pencere başka yoğunluktaki bir ekrana taşınınca tuvalin boyutu değişmeyebilir.
window.addEventListener("resize",()=>{for(const canvas of fields.keys())fitField(canvas);});

const background=document.createElement("canvas");
background.width=W;background.height=H;
// Kalenin ipsiz hali, stadyumla birlikte bir kez saklanır. Golde dalgalanan alan bununla kapanır; stadyum yeniden çizilmez (K-030).
const netArea={x:220,y:110,w:380,h:180};
const behindNet=document.createElement("canvas");
// Aynı stadyum, tribün ayakta: sevinçte kısa süre bununla değişir (K-033).
const cheering=document.createElement("canvas");
// Stadyum yalnızca seçim değişince veya daha yüksek çözünürlük gerekince çizilir (P1-10).
let builtStadium=null,stadiumDetail=1;
function updateStadium(detail=1) {
  if(builtStadium===activeStadium&&detail<=stadiumDetail)return;
  stadiumDetail=Math.max(stadiumDetail,detail);
  background.width=Math.round(W*stadiumDetail);background.height=Math.round(H*stadiumDetail);
  background.getContext("2d").setTransform(stadiumDetail,0,0,stadiumDetail,0,0);
  cheering.width=background.width;cheering.height=background.height;
  cheering.getContext("2d").setTransform(stadiumDetail,0,0,stadiumDetail,0,0);
  behindNet.width=Math.round(netArea.w*stadiumDetail);behindNet.height=Math.round(netArea.h*stadiumDetail);
  buildStadium();
  builtStadium=activeStadium;
}
const pageCovered=()=>!!document.querySelector("dialog[open]");
// Oyuncunun önünde bitmemiş bir seri veya maç var mı? Dükkân, görevler, dil ve turnuva girişi oyun sayılmaz.
function roundActive() {
  if(matchDialog.open) return matchState?.phase!=="done";
  if(freeDialog.open) return freeShots<5||freeBusy;
  if(cornerDialog.open) return cornerPhase!=="done";
  return !pageCovered()&&state!=="done";
}

// Stadyumun resmi stadium.js'tedir (K-033).
function buildStadium() {
  const g=background.getContext("2d");
  window.stadiumArt.paint(g,activeStadium,{goal,spot,detail:stadiumDetail,onCloth(){
    const b=behindNet.getContext("2d");
    b.setTransform(stadiumDetail,0,0,stadiumDetail,-netArea.x*stadiumDetail,-netArea.y*stadiumDetail);
    b.drawImage(background,0,0,W,H);
  }});
  window.stadiumArt.paintCheer(cheering.getContext("2d"),activeStadium,background,{detail:stadiumDetail});
}
const fx=window.matchFx,isStill=()=>!!stillMotion?.matches;
// Tribün oyuncunun golüne ve maçta robotun kaçırdığı şuta sevinir: ayakta ve oturan resim sırayla görünür.
const cheerEnd=1;
function drawStadium(ctx,shot=null,after=0) {
  const happy=shot&&(shot.kit==="robot")!==(shot.outcome==="goal"),up=happy&&after>0&&after<cheerEnd&&!isStill()&&Math.floor(after*7)%2===0;
  ctx.drawImage(up?cheering:background,0,0,W,H);
}

// Oyuncuların ve topun resmi players.js'tedir (K-033). Buradaki işlevler oyunun ölçülerini ve seçilen formayı verir.
// y, kalecinin orta noktasıdır; ayakları 39 birim altındadır. Ellerin yeri keeperRules'taki kurtarış alanına uyar.
function drawKeeper(x,y,lean,t,ctx=c,view={}) {
  window.playerArt.keeper(ctx,{x,y,lean,time:t,shirt:shirts.get(profile.selectedShirt)??null,ground:goal.bottom-4,...view});
}
function drawBall(ctx,x,y,r,spin,skin) {
  window.playerArt.ball(ctx,x,y,r,spin,skin);
}

function loadBest() {
  try {return clamp(Number(localStorage.getItem("son-penalti-rekor"))||0,0,maxShots);}
  catch {return 0;}
}

let state="ready", results=[], aim={x:410,y:195}, power=68, best=loadBest();
let shot=null, gesture=null, clock=0, runStart=0; // runStart: şutörün hazırlık koşusunun başı
const shop=get("shop");
const matchDialog=get("matchDialog");
const shopNote=get("shopNote");
const shopItems=get("shopItems");
const starterShirt=get("starterShirt");

const missionList=[[10,10],[25,20],[50,30],[100,70],[200,150],['free',10,15],['free',30,35],['free',50,60],['corner',10,15],['corner',30,35],['corner',50,60],['match',3,20],['match',10,50],['cup',1,30],['cup',3,90]];
// Korner menüde yok (K-004). Korner isteyen görev, ödülü aynı kalan bir maç görevine döner; atılmış korner golleri
// yeni hedeften düşülür. Bitmiş ama ödülü alınmamış korner görevi olduğu gibi kalır. Listedeki kimlikler değişmez,
// yoksa eskiden alınmış ödül yeniden alınabilirdi.
const missionTotal=(p,key)=>key==="main"?(p.missionGoals||0):(p.missionStats?.[key]||0);
function playableMission(p,mission,base) {
  if(mission.key!=="corner") return mission;
  const {target,reward}=mission,done=Math.max(0,missionTotal(p,"corner")-mission.base);
  if(done>=target) return mission;
  const wins=Math.max(1,Math.floor(reward/7));
  return {...mission,key:"match",target:Math.ceil(wins*(target-done)/target),base};
}
// Kayıtta duran korner görevleri okunurken dönüşür. Yeni sayım o andaki galibiyetten başlar; aynı kayıt
// yeniden okununca sonuç aynıdır ve ilk yazmada kalıcı olur.
function playableSlots(p) {
  return Object.fromEntries(Object.entries(p.missionSlots??{}).map(([slot,mission])=>
    [slot,slot in missionList?playableMission(p,mission,missionTotal(p,"match")):mission]));
}

// Kayıt (K-017). Ana anahtar değişmedi, bu yüzden eski sürümler de aynı kaydı okuyabilir.
// Her başarılı yazma bir öncekilerden büyük bir sıra numarası alır: ana kayıtta "saveRevision",
// yedekte ise profili saran zarfın "revision" alanı. İki kopyadan numarası büyük olan yenidir.
// Okunamayan veya alanı bozuk bir kaydın üstüne, ham hâli "-bozuk-" anahtarlarından birine kopyalanmadan yazılmaz (K-013).
const saveVersion=1;
const backupKey=profileKey+"-yedek";
const damagedKeys=[1,2,3,4,5].map(i=>profileKey+"-bozuk-"+i);
const isObject=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const isCount=v=>Number.isSafeInteger(v)&&v>=0;
const isIdList=v=>Array.isArray(v)&&v.every(id=>typeof id==="string");
// Bu sürümün kullandığı sayaçlar ve görev yuvaları denetlenir; tanımadıklarına karışılmaz.
const isStat=([k,v])=>!["free","corner","match","cup"].includes(k)||isCount(v);
const isSlot=([k,v])=>!(k in missionList)||isObject(v)&&typeof v.key==="string"&&["g","target","reward","base"].every(f=>isCount(v[f]));
const saveFields={
  gold:isCount,legacyGold:isCount,owned:isIdList,ownedShirts:isIdList,ownedStadiums:isIdList,
  missionGoals:isCount,missionClaimed:Array.isArray,
  missionStats:v=>isObject(v)&&Object.entries(v).every(isStat),
  missionSlots:v=>isObject(v)&&Object.entries(v).every(isSlot)
};
// Bozuk bir alanın sağlam kalan öğeleri; hiçbiri yoksa undefined, yani başlangıç değeri.
function soundPart(field,value) {
  if(Array.isArray(value)&&saveFields[field]===isIdList) return value.filter(id=>typeof id==="string");
  if(isObject(value)) return Object.fromEntries(Object.entries(value).filter(field==="missionStats"?isStat:isSlot));
}

// Numarası olmayan ana kaydı (eski sürümün yazdığı) tanımak için.
function fingerprint(text) {
  let h=2166136261;
  for(let i=0;i<text.length;i++) h=Math.imul(h^text.charCodeAt(i),16777619);
  return text.length+"-"+(h>>>0).toString(36);
}

// null: anahtar hiç yok. data null: okunamıyor (boş metin ve "null" da bozuktur).
// bad: türü yanlış alanlar; eksik alan hata sayılmaz, eski kayıtlarda olmayabilir.
function readSave(key) {
  const raw=localStorage.getItem(key);
  if(raw===null) return null;
  let parsed=null;
  try {parsed=JSON.parse(raw);} catch {}
  let data=null,revision,replaces;
  if(key===backupKey) {if(isObject(parsed?.profile)) ({profile:data,revision,replaces}=parsed);}
  else if(isObject(parsed)) ({saveRevision:revision,...data}=parsed);
  const bad=data?Object.keys(saveFields).filter(f=>data[f]!==undefined&&!saveFields[f](data[f])):[];
  return {raw,data,revision:isCount(revision)?revision:undefined,replaces,bad,ok:!!data&&bad.length===0};
}

// Yazdığını geri okuyarak doğrular.
function store(key,raw) {
  try {
    if(localStorage.getItem(key)!==raw) localStorage.setItem(key,raw);
    return localStorage.getItem(key)===raw;
  } catch {return false;}
}

// Ham veriyi ilk boş yere koyar; aynısı zaten duruyorsa dokunmaz. Beş yer de doluysa en sonuncusu değişir.
function keepDamaged(raw) {
  try {return store(damagedKeys.find(k=>[null,raw].includes(localStorage.getItem(k)))??damagedKeys.at(-1),raw);} catch {return false;}
}
const replaceable=save=>!save||save.ok||keepDamaged(save.raw);

// Yedek, duran ana kayıttan daha mı yeni? Ana kayıtta numara yoksa onu bu sürüm yazmamıştır; o zaman
// yedek yalnızca tam bu ana kaydın yerine yazılmışsa yenidir. Aksi hâlde ana kaydı sonradan eski bir sürüm yazmıştır.
function backupIsNewer(main,copy) {
  if(main.revision===undefined) return copy.replaces===fingerprint(main.raw);
  return (copy.revision??0)>main.revision;
}

// En yeni sağlam içerik:
// 1. Ana kayıt okunamıyorsa, yoksa veya yedek daha yeniyse yedek.
// 2. Sağlam ana kayıt. Onu eski bir sürüm yazmışsa, o sürümün attığı ürün ve alanlar yedekten geri gelir.
// 3. Ana kaydın bazı alanları bozuksa o alanlar yedekten, yedek yoksa kendi sağlam öğelerinden.
function loadSave() {
  const main=readSave(profileKey),copy=readSave(backupKey),backup=copy?.ok?copy.data:null;
  if(main&&!main.ok) keepDamaged(main.raw);
  if(!main?.data||backup&&backupIsNewer(main,copy)) return backup;
  const data={...main.data};
  if(main.ok&&main.revision===undefined&&backup&&copy.revision!==undefined) {
    const lists=["owned","ownedShirts","ownedStadiums"].map(f=>[f,[...new Set([...(data[f]??[]),...(backup[f]??[])])]]);
    return {...backup,...data,...Object.fromEntries(lists)};
  }
  for(const f of main.bad) data[f]=backup?.[f]??soundPart(f,data[f]);
  return data;
}

// İki yerden en az birine yazıldıysa true.
function writeSave(data) {
  let saved=false;
  try {
    const main=readSave(profileKey),copy=readSave(backupKey);
    const revision=Math.max(main?.revision??0,copy?.revision??0)+1;
    saved=replaceable(main)&&store(profileKey,JSON.stringify({...data,saveRevision:revision}));
    const replaces=saved||!main?undefined:fingerprint(main.raw);
    return replaceable(copy)&&store(backupKey,JSON.stringify({revision,replaces,profile:data}))||saved;
  } catch {return saved;}
}

// Açılışta iki kopya eşitlenir. Yedeği olmayan eski oyuncular da böylece korunmaya başlar.
function matchCopies() {
  try {
    const main=readSave(profileKey);
    if(!main?.ok) return;
    const data=loadSave();
    if(JSON.stringify(data)!==JSON.stringify(main.data)) writeSave(data);
    else if(replaceable(readSave(backupKey))) store(backupKey,JSON.stringify({revision:main.revision,profile:data}));
  } catch {}
}

// Hiçbir yere yazılamayan ilerleme oturum boyunca bellekte sürer ve oyuncu uyarılır.
// O arada depo değişirse (başka sekme yazdıysa) depodaki kayıt geçerlidir.
let unsavedOver=null;
function storedNow() {
  try {return [profileKey,backupKey].map(key=>localStorage.getItem(key)).join("\n");} catch {return "";}
}
function persist(data) {
  const saved=writeSave(data);
  unsavedOver=saved?null:storedNow();
  get("saveWarning").hidden=saved;
}

const initialProfile={version:saveVersion,gold:0,legacyGold:0,owned:["classic"],selected:"classic",ownedShirts:[],selectedShirt:null,ownedStadiums:["classic"],selectedStadium:"classic"};
let profile=readProfile(initialProfile);
withSaveLock(matchCopies);
let category="balls";
activeStadium=stadiums.get(profile.selectedStadium)||stadiums.get("classic");
updateStadium(neededDetail(field)??1);

function readProfile(fallback) {
  if(unsavedOver!==null&&unsavedOver===storedNow()) return profile;
  try {
    const oldGold=Number(localStorage.getItem(goldKey));
    const legacyGold=isCount(oldGold)?oldGold:0;
    const saved=loadSave();
    if(!saved) return {...fallback,gold:Math.max(fallback.gold,legacyGold),legacyGold};
    restoreExtraModels(saved);
    // Bu sürümün tanımadığı ürünler listede kalır, yalnızca seçilemez.
    const list=(ids,first)=>[...new Set([...first,...(ids??[])])];
    const owned=list(saved.owned,["classic"]),ownedShirts=list(saved.ownedShirts,[]),ownedStadiums=list(saved.ownedStadiums,["classic"]);
    const pick=(id,ids,map,none)=>ids.includes(id)&&map.has(id)?id:none;
    return {...saved,
      version:Math.max(saveVersion,isCount(saved.version)?saved.version:0),
      gold:(saved.gold??0)+Math.max(0,legacyGold-(saved.legacyGold??legacyGold)),legacyGold,
      owned,selected:pick(saved.selected,owned,balls,"classic"),
      ownedShirts,selectedShirt:pick(saved.selectedShirt,ownedShirts,shirts,null),
      ownedStadiums,selectedStadium:pick(saved.selectedStadium,ownedStadiums,stadiums,"classic"),
      missionGoals:saved.missionGoals??0,missionClaimed:saved.missionClaimed??[],
      missionStats:saved.missionStats??{},missionSlots:playableSlots(saved)};
  } catch {return fallback;}
}

// Aynı anda yalnız bir sekme okuyup yazar.
function withSaveLock(work) {
  if(!navigator.locks) {work();return;}
  let started=false;
  navigator.locks.request(goldKey,()=>{started=true;work();}).catch(error=>{
    // Kilit alınamadıysa iş kilitsiz yapılır. İş başlayıp kendisi hata verdiyse tekrarlanmaz, yoksa ödül iki kez yazılırdı.
    if(started) throw error;
    work();
  });
}

function updateProfile(change) {
  const update=()=>{
    const current=readProfile(profile);
    profile=change(current);
    activeStadium=stadiums.get(profile.selectedStadium)||stadiums.get("classic");
    updateStadium();
    if(profile!==current) persist(profile);
    renderShop();
    if(typeof renderMissions==='function')renderMissions();
    showTip(); // ilk şuttan önce başka modda ilerleme kazanan oyuncu artık yeni değildir
  };
  withSaveLock(update);
}

function addSeriesReward() {
  updateProfile(current=>({...current,gold:current.gold+seriesReward}));
}

function chooseItem(item,id,ownedKey,selectedKey) {
  updateProfile(current=>{
    if(current[selectedKey]===id) return current;
    if(current[ownedKey].includes(id)) {
      setText(shopNote,["{0} seçildi.",item.name]);
      return {...current,[selectedKey]:id};
    }
    if(item.boxOnly)return current;
    if(current.gold<item.price) {
      setText(shopNote,["Bu ürün için {0} altın daha gerekiyor.",item.price-current.gold]);
      return current;
    }
    setText(shopNote,["{0} alındı ve seçildi!",item.name]);
    return {...current,gold:current.gold-item.price,[ownedKey]:[...current[ownedKey],id],[selectedKey]:id};
  });
}

const {ball:previewBall,shirt:previewShirt}=window.shopArt;
const previewStadium=(ctx,skin)=>window.shopArt.scene(ctx,skin,{goal,spot});
// Ürünün resmi: logical ölçüsü shopArt'tadır, tuval scale kat keskindir (K-037).
function productCanvas(scale) {
  const canvas=document.createElement("canvas");
  canvas.className="product";canvas.setAttribute("aria-hidden","true");
  canvas.width=window.shopArt.W*scale;canvas.height=window.shopArt.H*scale;
  return canvas;
}
function paintProduct(canvas,draw,skin) {
  const ctx=canvas.getContext("2d"),scale=canvas.width/window.shopArt.W;
  ctx.setTransform(scale,0,0,scale,0,0);draw(ctx,skin);
}
function makeShopCards(items,ownedKey,selectedKey,drawPreview) {
  return Array.from(items,([id,skin])=>{
    const card=document.createElement("article");
    card.className="shop-card";
    card.tabIndex=-1;
    const preview=productCanvas(1.5);
    let previewReady=false;
    const ensurePreview=()=>{if(!previewReady){paintProduct(preview,drawPreview,skin);previewReady=true;}};
    const title=document.createElement("h3");
    const price=document.createElement("p");
    const button=document.createElement("button");
    button.type="button";
    button.addEventListener("click",()=>chooseItem(skin,id,ownedKey,selectedKey));
    card.append(preview,title,price,button);
    return {id,card,title,price,button,skin,ownedKey,selectedKey,ensurePreview};
  });
}

const shopCards={
  balls:makeShopCards(balls,"owned","selected",previewBall),
  shirts:makeShopCards(shirts,"ownedShirts","selectedShirt",previewShirt),
  stadiums:makeShopCards(stadiums,"ownedStadiums","selectedStadium",previewStadium)
};

// Ürün resimleri dükkân ilk açılınca çizilir; sayfa açılışı onları beklemez (K-021).
let shopSeen=false;
function renderShop() {
  get("gold").textContent=profile.gold;
  get("shopGold").textContent=profile.gold;
  starterShirt.disabled=profile.selectedShirt===null;
  if(category==="boxes"){renderBoxes();return;}
  for(const {id,card,title,price,button,skin,ownedKey,selectedKey,ensurePreview} of shopCards[category]) {
    const owned=profile[ownedKey].includes(id);
    card.hidden=!!skin.boxOnly&&!owned;
    card.style.display=card.hidden?'none':'';
    if(card.hidden)continue;
    if(shopSeen)ensurePreview();
    const selected=profile[selectedKey]===id;
    const affordable=profile.gold>=skin.price;
    card.dataset.selected=selected;
    title.textContent=tr(skin.name);
    price.className=skin.price>0&&!owned?"priced":"";
    price.textContent=skin.price===0?tr("Ücretsiz"):owned?tr("Sahipsin"):tr("{0} altın",skin.price);
    const action=tr(selected?"Seçili":owned?"Kullan":affordable?"Satın al":"Altın eksik");
    button.textContent=action;
    button.setAttribute("aria-label",tr(skin.name)+" · "+action);
    if(document.activeElement===button&&(selected||(!owned&&!affordable))) {
      card.focus({preventScroll:true});
    }
    button.disabled=selected||(!owned&&!affordable);
  }
}

// Maç ve turnuva (K-026). matchState ekrandaki maçtır; turnuva maçıysa cup alanı turnuvasını gösterir.
// tournament süren turnuvadır, cupMatch ise ondan ayrılırken bırakılan maç ekranı. İkisi cihazda da saklanır (K-034).
// Dostluk maçı ikisine de dokunmaz.
let matchState=null;
let tournament=null;
let cupMatch=null;
let matchOpen=false;
const tournamentStages=["Çeyrek final","Yarı final","Final"];
// Yarım turnuva kaydı (K-034). Oyun kaydından (K-017) ayrı bir anahtardadır; eski sürümler onu görmez.
// Havadaki şut, vuruş anında belirlenen sonucuyla yazılır: sayfayı yenilemek şutu geri aldırmaz.
const cupKey=profileKey+"-turnuva";
let cupRaw=null,cupStored=true; // cihazda durduğunu bildiğimiz metin; son yazma başarılı mı
const readCup=()=>{try {return localStorage.getItem(cupKey);} catch {return cupRaw;}};
function saveCup() {
  const s=matchOpen&&matchState.cup?matchState:cupMatch;
  let raw=null;
  // Oyuncunun gördüğü ve biten turnuva saklanmaz. Şampiyonluk ekrandan çıkılınca silinir; ödül o ana kadar güvendedir.
  if(s&&!(matchOpen&&s.outcome==="eliminated")) {
    const {cup,outcome,round,playerGoals,robotGoals,phase,log,robotName,aim,power,status}=s;
    const kept={cup,outcome,round,playerGoals,robotGoals,phase,log:[...log],robotName,aim,power,status};
    if(s.settle)s.result(kept);
    raw=JSON.stringify(kept);
  }
  if(raw===cupRaw)return;
  try {
    if(raw===null)localStorage.removeItem(cupKey);else localStorage.setItem(cupKey,raw);
    cupStored=localStorage.getItem(cupKey)===raw;
  } catch {cupStored=false;}
  cupRaw=raw;
}
// Kayıt elle değişmiş veya bozulmuş olabilir: yalnızca oyunun üretebileceği bir maç geri açılır, gerisi yok sayılır.
function parseCup(raw) {
  try {
    const s=JSON.parse(raw),{cup,aim}=s,count=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max,text=v=>typeof v==="string"&&v.length<200;
    const ended=s.phase==="done",won=s.outcome==="advanced"||s.outcome==="champion";
    const good=text(cup.id)&&count(cup.stage,2)&&cup.wins===cup.stage+won&&count(s.round,3)&&(s.round===3)===ended&&
      ["player","defend","playerResult","robotResult","done"].includes(s.phase)&&["",..."advanced champion draw eliminated".split(" ")].includes(s.outcome)&&ended===(s.outcome!=="")&&
      (s.outcome==="champion")===(ended&&cup.wins===3)&&count(s.playerGoals,3)&&count(s.robotGoals,3)&&robotNames.includes(s.robotName)&&
      aim.x>=goal.left-32&&aim.x<=goal.right+32&&aim.y>=goal.top-52&&aim.y<=goal.bottom+26&&count(s.power,100)&&s.power>=20&&(text(s.status)||Array.isArray(s.status)&&text(s.status[0]))&&
      Array.isArray(s.log)&&s.log.length<=6&&s.log.every(e=>text(e.who)&&text(e.direction)&&typeof e.goal==="boolean");
    return good?{...s,aim:{x:aim.x,y:aim.y},settle:null,keeperZone:"Orta",robotShotZone:"Orta"}:null;
  } catch {return null;}
}
// Cihazdaki turnuvayı açar: sayfa açılırken ve başka sekmede ilerlemiş olabileceği için turnuva penceresinden önce.
function loadCup() {
  const raw=readCup();
  if(matchOpen||raw===cupRaw||!cupStored)return;
  const s=raw===null?null:parseCup(raw);
  cupRaw=raw;cupMatch=null;tournament=null;
  if(s) {
    matchState=cupMatch=s;
    tournament=["champion","eliminated"].includes(s.outcome)?null:s.cup;
    if(s.phase==="robotResult"&&s.round===2){s.round++;finishMatch(true);} // son şut kapanırken havadaydı
    else if(s.outcome==="champion")rewardCup(s.cup);
  }
  saveCup();
}
function startTournament(){
 settleClosedMatch();
 cupMatch=null;
 tournament={stage:0,wins:0,id:Date.now().toString(36)};
 get("tournamentDialog").close();
 startMatch(tournament);
}
// Yarım turnuva yalnızca oyuncu ayrıca onaylarsa bırakılır.
function renderTournamentDialog(asking=false){
 setText(get("cupNote"),cupStored?"Turnuvan bu cihazda saklanır. Sayfayı kapatsan da kaldığın yerden devam edersin.":"Turnuvan yalnızca bu sayfa açık kaldıkça saklanır. Sayfayı kapatır veya yenilersen silinir.");
 const saved=get("tournamentSaved");
 saved.hidden=!cupMatch;
 get("tournamentRules").hidden=!!cupMatch; // dar ekranda yer, bilinen kurallar yerine kalan maça ayrılır
 if(asking)setText(saved,"Yarım turnuvan silinecek. Yeni turnuva başlasın mı?");
 else if(cupMatch)setText(saved,["Yarım turnuvan: {0} · {1}/3 galibiyet",tournamentStages[cupMatch.cup.stage],cupMatch.cup.wins],["· Sen {0} – {1} {2}",cupMatch.playerGoals,cupMatch.robotGoals,cupMatch.robotName]);
 get("continueTournament").hidden=!cupMatch||asking;
 get("startTournament").hidden=asking;
 setText(get("startTournament"),cupMatch?"Yeni turnuva başlat":"Turnuvaya başla");
 get("dropTournament").hidden=get("keepTournament").hidden=!asking;
}
function openTournament(){
 settleClosedMatch();loadCup();
 // Kapanırken biten turnuvanın görülmemiş sonucu önce gösterilir.
 if(cupMatch&&!tournament){resumeTournament();return;}
 renderTournamentDialog();
 get("tournamentDialog").showModal();
}
function resumeTournament(){
 settleClosedMatch();loadCup();
 if(!cupMatch){renderTournamentDialog();return;} // başka sekmede bitmiş olabilir
 matchState=cupMatch;cupMatch=null;
 get("tournamentDialog").close();
 showMatch();
 continueMatch();
}
function updateTournamentUI(){
 const banner=get("tournamentBanner"),cup=matchState.cup;
 banner.hidden=!cup;
 if(cup) banner.textContent=tr("🏆 {0} · {1}/3 galibiyet",tournamentStages[cup.stage],cup.wins);
 get("matchReward").textContent=tr(cup?"🏆 Turnuva şampiyonluğu: 100 altın":"Kazanan: 30 altın · Beraberlik: 10 altın");
}

// --- Parmakla şut (K-035) ---
// Üç mod da aynı hareketi kullanır: topu kaleye doğru kaydır, bırak. Yön ve yükseklik parmağın aldığı yoldan,
// güç kaydırmanın en hızlı anından gelir. Topa geri dönmek vazgeçmektir. Yalnızca dokunmak şut atmaz.
const swipeStart=goal.bottom+30;  // hareket kalenin altında, çimde başlar
const swipeLength=42;             // bundan kısa hareket şut değildir
const speedWindow=70,shortestTime=40; // ms: hız bu aralıkta ölçülür; tek bir sıçrayan olay gücü belirlemesin
// Hızdan güce. speed: saha birimi/ms, ekrandaki boyla dengelenmiş. Değerler telefonda denenene kadar geçicidir (K-036).
const steadySpeed=1.6;            // %68: rahat bir kaydırma
const swipePower=speed=>Math.round(clamp(68+(speed>steadySpeed?22:11)*Math.log2(Math.max(speed,.01)/steadySpeed),20,100));
const swipeAim=(dx,dy)=>({x:clamp(spot.x+dx*1.55,goal.left-32,goal.right+32),y:clamp(267-dy*.55,goal.top-52,goal.bottom+26)});
const dropSwipes=[]; // duraklatma yarım kaydırmayı bırakır; o hareket şut atmaz
function watchSwipe(canvas,{ready,show,shoot,skip}) {
  let swipe=null;
  dropSwipes.push(()=>{if(swipe)end();});
  function follow(event) {
    const point=fieldPoint(canvas,event);
    if(!point)return false;
    const dx=point.x-swipe.origin.x,dy=swipe.origin.y-point.y,now=event.timeStamp,{track}=swipe;
    track.push({x:point.x,y:point.y,time:now});
    while(track.length>2&&now-track[1].time>=speedWindow)track.shift();
    const [first]=track,speed=Math.hypot(point.x-first.x,point.y-first.y)/Math.max(shortestTime,now-first.time)*Math.sqrt(point.scale);
    if(dy<swipeLength){swipe.fastest=0;swipe.aim=null;return false;}
    swipe.fastest=Math.max(swipe.fastest,speed);
    swipe.aim=swipeAim(dx,dy);swipe.power=swipePower(swipe.fastest);
    return true;
  }
  const end=()=>{swipe=null;show(null);};
  canvas.addEventListener("pointerdown",event=>{
    if(event.button!==0||swipe||[...document.querySelectorAll("dialog[open]")].some(open=>!open.contains(canvas)))return;
    const origin=fieldPoint(canvas,event);
    if(!origin?.inside)return;
    if(!ready()){skip?.();return;}
    swipe={id:event.pointerId,origin,track:[{x:origin.x,y:origin.y,time:event.timeStamp}],fastest:0,aim:null,power:68};
    canvas.setPointerCapture(event.pointerId);
    show(swipe);
  });
  canvas.addEventListener("pointermove",event=>{
    if(swipe?.id!==event.pointerId)return;
    if(!ready()||swipe.origin.y<swipeStart){end();return;}
    follow(event);show(swipe);
  });
  canvas.addEventListener("pointerup",event=>{
    if(swipe?.id!==event.pointerId)return;
    const done=ready()&&swipe.origin.y>=swipeStart&&follow(event)&&swipe;
    end();
    if(done)shoot(done);
  });
  for(const name of ["pointercancel","lostpointercapture"])canvas.addEventListener(name,event=>{if(swipe?.id===event.pointerId)end();});
}
// Süren kaydırmanın nişanı ve gücü. wall yalnızca frikiktedir.
function drawSwipe(ctx,swipe,wall=null) {
  if(!swipe?.aim)return;
  polygon(ctx,[[spot.x,spot.y],[swipe.aim.x,swipe.aim.y]],null,"#fff9c480",3);
  drawAim(ctx,swipe.aim,swipe.power,wall);
  fx.powerBar(ctx,swipe.power,tr(powerNames[fx.powerTier(swipe.power)]));
}
// Yazı okumadan anlaşılsın diye ne yapılacağını gösteren el: ilk şutta hemen, sonra yalnızca duraksayan oyuncuya.
const handDelay=5;
let everSwiped=false;
function drawHand(ctx,swipe,waited,sideways=false) {
  if(swipe||waited<(everSwiped||!newPlayer()?handDelay:runLength))return;
  fx.hand(ctx,isStill()?null:waited,sideways);
}
// Son şutun gücü, sahanın yanındaki göstergede
function showPower(id,power) {
  const box=get(id);
  box.style.setProperty("--p",(power??0)+"%");
  setText(box.querySelector("span"),power===null?"Şut gücü":powerNames[fx.powerTier(power)]);
  setText(box.querySelector("output"),...(power===null?["—"]:[["%{0}",power]]));
}

const matchLog=get("matchLog");
const matchField=get("matchField");
const mc=matchField.getContext("2d");
const robotNames=["Atlas","RoboGol","Demir","Turbo","Kaptan Bot","Şimşek"];
const matchZones=["Sol","Orta","Sağ"];
const zoneX={Sol:goal.left+65,Orta:410,Sağ:goal.right-65};
let matchSwipe=null; // süren kaydırma: şut veya kurtarış (K-035)
let matchTimer=null;
let matchAnimation=null; // havadaki şut
let matchShot=null; // ekrandaki son şut
let matchRun=0;     // şutörün hazırlık koşusunun başı

function clearMatchTimer() {
  if(matchTimer!==null) {cancelGameTimer(matchTimer);matchTimer=null;}
}
function matchLater(callback,delay=850) {
  clearMatchTimer();
  matchTimer=gameTimer(()=>{matchTimer=null;if(matchDialog.open) callback();},delay);
}

// Sıradaki şutun sahası: top noktada, şutör koşup yerini alır. Yön seçmek veya şut atmak koşuyu beklemez.
function prepareMatchField() {
  const s=matchState,phase=s.phase;
  matchShot=null;
  matchRun=playRun(matchDialog,()=>matchState===s&&s.phase===phase&&!matchAnimation,renderMatchField);
}
// Son şut, robotun sırasında da en az 1,2 saniye ekranda kalır; sonra saha sıradaki şuta hazırlanır (K-030).
function renderMatchField() {
  if(!matchState)return;
  const s=matchState,shot=matchShot,now=gameNow();
  if(shot) {
    const since=(now-shot.start)/1000;
    drawPlay(mc,shot,clamp(since/shot.duration,0,1),since-shot.duration,now/1000,balls.get(profile.selected));
    return;
  }
  const waited=(now-matchRun)/1000,defending=s.phase==="defend",zone=defending?matchSwipe?.zone:null;
  drawStadium(mc);
  if(defending)fx.zones(mc,matchZones.map(name=>zoneX[name]),matchZones.indexOf(zone),isStill()?0:waited);
  const slide=zone&&zone!=="Orta"?Math.sign(zoneX[zone]-410):0;
  drawKeeper(410+slide*26,241,slide*.22,now/1000,mc);
  drawStriker(mc,defending?robotLook():"player",waited);
  if(!defending)window.playerArt.warmRobot(mc,robotLook(),strikerKits[robotLook()]);
  drawSwipe(mc,matchSwipe);
  drawRestingBall(mc,balls.get(profile.selected));
  drawHand(mc,matchSwipe,waited,defending);
}
// done, top varınca bir kez çağrılır. Sonraki kareler yalnızca görüntüdür; hiçbir şey onları beklemez.
function animateMatch(shot,done) {
  clearMatchTimer();
  const animation=matchAnimation=matchShot={...shot,start:gameNow()};

  function tick(){
    if(!matchDialog.open||matchShot!==animation)return;
    const since=(gameNow()-animation.start)/1000-animation.duration;
    if(since>=0&&matchAnimation){matchAnimation=null;done();}
    else renderMatchField();
    if(since<afterLength&&matchShot===animation)gameFrame(tick);
  }
  gameFrame(tick);
}
function renderMatch() {
  if(!matchState) return;
  updateTournamentUI();
  const s=matchState;
  get("robotName").textContent=tr(s.robotName);
  get("matchPlayerScore").textContent=s.playerGoals;
  get("matchRobotScore").textContent=s.robotGoals;
  get("matchRound").textContent=s.phase==="done"?tr("Maç tamamlandı"):tr("Penaltı {0} / 3",s.round+1);
  matchLog.replaceChildren();
  s.log.forEach(entry=>{
    const line=document.createElement("p");
    const who=document.createElement("span");
    const result=document.createElement("strong");
    who.textContent=tr(entry.who)+" · "+tr(entry.direction);
    result.textContent=tr(entry.goal?"GOL":"KAÇTI");
    result.className=entry.goal?"goal-text":"miss-text";
    line.append(who,result);matchLog.append(line);
  });
  matchLog.scrollTop=matchLog.scrollHeight;
  get("matchStatus").textContent=tr(s.status);
  get("restartMatch").hidden=s.phase!=="done";
  get("restartMatch").textContent=tr(s.outcome==="advanced"?(s.cup.stage===0?"Yarı Finale Geçiş →":"Finale Geçiş →"):s.outcome==="draw"?"Turu tekrar oyna":s.outcome==="champion"?"🏆 Yeni Turnuvaya Geçiş":"Tekrar oyna");
  if(!matchAnimation)renderMatchField();
}
function startMatch(cup=null) {
  settleClosedMatch();
  gameBreak();
  clearMatchTimer();
  matchAnimation=matchShot=null;
  matchSwipe=null;
  matchState={cup,outcome:"",power:68,settle:null,round:0,playerGoals:0,robotGoals:0,phase:"player",log:[],
    robotName:robotNames[Math.floor(Math.random()*robotNames.length)],
    aim:{x:410,y:195},keeperZone:"Orta",robotShotZone:"Orta",
    status:"Topu parmağınla kaleye kaydır!"};
  showMatch();
  saveCup();
  // Respect the shared commentator preference across all modes.
  if(cup)announce("cupStart",{args:[tournamentStages[cup.stage]]});else announce("matchStart");
}
function showMatch() {
  window.gameSounds?.silence(); // önceki modun veya maçın efektleri
  matchOpen=true;
  if(!matchDialog.open)matchDialog.showModal();
  showPower("matchPowerRead",matchState.log.some(entry=>entry.who==="Sen")?matchState.power:null);
  prepareMatchField();
  fitField(matchField); // ilk kare de doğru çözünürlükte; gözlemcisi olmayan tarayıcıda tek yol budur
  renderMatch();
}
// Maçtan çıkış. Havadaki topun sonucu vuruşta belirlenmişti: burada sessizce ve bir kez işlenir, yeni zar atılmaz.
// Son şutsa maç da biter ve ödülü yazılır. Turnuva maçı saklanır, dostluk maçı bırakılır.
function leaveMatch() {
  if(!matchOpen)return;
  matchOpen=false;
  const s=matchState,seen=s.phase==="done";
  quietMode();clearMatchTimer();matchAnimation=matchShot=null;matchSwipe=null;
  s.settle?.();
  if(s.phase==="robotResult"&&s.round===2){s.round++;finishMatch(true);}
  if(s.cup)cupMatch=seen&&!tournament?null:s;
  saveCup();
}
// Tarayıcı pencereyi kendi kapattıysa close olayı biraz sonra gelir. O arada yeni maç veya turnuva açılırsa eskisi önce burada kesinleşir.
function settleClosedMatch() {
  if(matchOpen&&!matchDialog.open)leaveMatch();
}
// Turnuva ödülü ve görevi, turnuvanın kimliğiyle bir kez yazılır (K-034): sayfa tam o anda kapanıp turnuva yeniden açılsa da
// ne kaybolur ne ikinci kez verilir.
function rewardCup({id}) {
  updateProfile(current=>current.lastCup===id?current:{...current,gold:current.gold+100,lastCup:id,
    missionStats:{...current.missionStats,cup:(current.missionStats?.cup||0)+1}});
}
function finishMatch(silent=false) {
  const s=matchState;
  if(!s||s.phase==="done")return;
  let reward=0,message=["{0} kazandı. Bir dahaki sefere!",s.robotName];
  if(s.playerGoals>s.robotGoals){reward=30;message="Maçı kazandın! 30 altın senin!";}
  else if(s.playerGoals===s.robotGoals){reward=10;message="Berabere! 10 altın kazandın.";}
  s.phase="done";s.status=message;
  if(!s.cup&&s.playerGoals>s.robotGoals)recordMission("match");
  if(s.cup){
    if(s.playerGoals>s.robotGoals){
      s.cup.wins++;
      if(s.cup.wins===3){
        rewardCup(s.cup);
        s.status="🏆 Şampiyon oldun! 100 altın kazandın!";
        tournament=null;
        s.outcome="champion";
      } else {
        s.outcome="advanced";
        s.status=["🏆 Turu kazandın! {0} için aşağıdaki düğmeye bas.",tournamentStages[s.cup.stage+1]];
      }
    }else if(s.playerGoals===s.robotGoals){
      s.status="Berabere! Aynı turu tekrar oyna.";
      s.outcome="draw";
    }else{
      s.status="Turnuvadan elendin! Yeniden katılabilirsin.";
      s.outcome="eliminated";
      tournament=null;
    }
  } else if(reward)updateProfile(current=>({...current,gold:current.gold+reward}));
  renderMatch();
  saveCup();
  if(silent)return;
  // Son şutun anonsu bitsin, sonra maçın sonucu söylensin.
  announce({champion:"champion",advanced:"advanced",eliminated:"eliminated",draw:"replay"}[s.outcome]??
    (s.playerGoals>s.robotGoals?"matchWon":s.playerGoals===s.robotGoals?"matchDrawn":"matchLost"),{follow:true});
}
// Sonuç ekranda kısa süre kalır, sonra maç sıradaki adıma geçer. Yarım maça dönünce de buradan sürer.
function continueMatch() {
  const s=matchState;
  if(s.phase==="playerResult")matchLater(()=>{
    s.phase="defend";s.keeperZone="Orta";
    s.status=["{0} şut çekecek! Kaleciyi sola veya sağa kaydır; ortada kalmak için ortaya dokun.",s.robotName];
    renderMatch();saveCup();
    matchLater(()=>{if(s.phase==="defend")prepareMatchField();},850);
  },350);
  else if(s.phase==="robotResult")matchLater(()=>{
    s.round++;
    if(s.round===3){finishMatch();return;}
    s.phase="player";s.keeperZone="Orta";
    s.status=["{0}. penaltın! Topu kaleye kaydır.",s.round+1];
    prepareMatchField();
    renderMatch();saveCup();
  },950);
}
function fireMatch() {
  const s=matchState;
  if(!s||s.phase!=="player")return;
  const matchPower=s.power;
  matchSwipe=null;showPower("matchPowerRead",matchPower);
  const shot=makeShot(scatter(s.aim,matchPower),matchPower,410,s.round,Math.random());
  const scored=shot.outcome==="goal";
  shotTaken(matchPower);
  const direction=s.aim.x<350?"Sol":s.aim.x>470?"Sağ":"Orta";
  s.phase="playerFlight";s.status="Top kaleye gidiyor…";
  s.result=m=>{
    m.playerGoals+=Number(scored);
    m.log.push({who:"Sen",direction,goal:scored});
    m.phase="playerResult";
    m.status=scored?"GOL! Şimdi kaleye geç.":shot.outcome==="save"?"Kaleci kurtardı!":shot.outcome==="post"?"Direkten döndü!":"Şut dışarı gitti!";
  };
  s.settle=()=>{s.settle=null;s.result(s);};
  saveCup();
  renderMatch();
  animateMatch({...shot,power:matchPower},()=>{
    if(matchState!==s||!s.settle)return;
    s.settle();
    announce(shot.outcome,{shot:shotStory({...shot,power:matchPower},s.log.slice(0,-1).filter(({who})=>who==="Sen").map(({goal})=>goal?"goal":"miss"))});
    renderMatch();
    continueMatch();
  });
}
function defendMatch(direction) {
  const s=matchState;
  if(!s||s.phase!=="defend")return;
  matchSwipe=null;
  s.keeperZone=direction;
  s.robotShotZone=matchZones[Math.floor(Math.random()*3)];
  const onTarget=Math.random()<0.88;
  const saved=direction===s.robotShotZone&&Math.random()<0.88&&onTarget;
  const scored=onTarget&&!saved;
  shotTaken(68);
  const end={x:zoneX[s.robotShotZone],y:onTarget?190:goal.top-30};
  s.phase="robotFlight";s.status=["{0} şut çekiyor…",s.robotName];
  const {robotShotZone}=s;
  s.result=m=>{
    m.robotGoals+=Number(scored);
    m.log.push({who:m.robotName,direction:robotShotZone,goal:scored});
    m.phase="robotResult";
    m.status=scored?"Robot gol attı!":saved?"Kurtardın!":"Robotun şutu dışarı gitti!";
  };
  s.settle=()=>{s.settle=null;s.result(s);};
  saveCup();
  renderMatch();
  const dive=zoneX[direction];
  animateMatch({kit:"robot",look:robotLook(),ends:end,power:68,keeper:410,dive,height:200,lean:clamp((dive-410)/92,-1,1),outcome:scored?"goal":saved?"save":"miss",duration:flightTime(68)},()=>{
    if(matchState!==s||!s.settle)return;
    s.settle();
    announce(scored?"robotGoal":saved?"ownSave":"robotMiss");
    renderMatch();
    continueMatch();
  });
}
get("openMatch").addEventListener("click",()=>startMatch());
get("openTournament").addEventListener("click",openTournament);
get("continueTournament").addEventListener("click",resumeTournament);
get("startTournament").addEventListener("click",()=>{
 if(!cupMatch){startTournament();return;}
 renderTournamentDialog(true);get("keepTournament").focus();
});
get("dropTournament").addEventListener("click",startTournament);
get("keepTournament").addEventListener("click",()=>{renderTournamentDialog();get("continueTournament").focus();});
function closeMatch(){leaveMatch();matchDialog.close();}
get("closeMatch").addEventListener("click",closeMatch);
// Escape de düğmeyle aynı yoldan, beklemeden kapatır.
matchDialog.addEventListener("cancel",e=>{e.preventDefault();closeMatch();});
// Kalan yollar (tarayıcının iptal edilemeyen kapatması) yalnızca bu olayı verir. Olay geç gelirse ve maç yeniden açılmışsa ona dokunulmaz.
matchDialog.addEventListener("close",()=>{if(!matchDialog.open)leaveMatch();});
get("restartMatch").addEventListener("click",()=>{
 const {outcome}=matchState;
 if(matchState.phase!=="done")return;
 if(outcome==="champion"){startTournament();return;}
 if(outcome==="advanced")tournament.stage++;
 startMatch(tournament&&matchState.cup===tournament?tournament:null);
});
// Maç sahası: oyuncunun sırasında topu, robotun sırasında kaleciyi kaydırır (K-035).
watchSwipe(matchField,{
  ready:()=>matchState?.phase==="player",
  show(swipe){matchSwipe=swipe;if(!matchShot)renderMatchField();},
  shoot({aim,power}){Object.assign(matchState,{aim,power});fireMatch();}
});
// Kurtarış: sola veya sağa kaydırmak o yöne, dokunmak dokunulan yere, ortada bırakmak ortaya gönderir.
const zoneAt=(from,p)=>Math.abs(p.x-from.x)>=34?p.x<from.x?"Sol":"Sağ":p.y<spot.y-60?p.x<350?"Sol":p.x>470?"Sağ":"Orta":"Orta";
matchField.addEventListener("pointerdown",event=>{
  if(matchState?.phase!=="defend"||event.button!==0||matchSwipe)return;
  const p=fieldPoint(matchField,event);
  if(!p?.inside)return;
  matchSwipe={id:event.pointerId,origin:p,zone:zoneAt(p,p)};
  matchField.setPointerCapture(event.pointerId);
  if(!matchShot)renderMatchField();
});
matchField.addEventListener("pointermove",event=>{
  if(!matchSwipe?.zone||matchSwipe.id!==event.pointerId)return;
  const p=fieldPoint(matchField,event);
  if(p)matchSwipe.zone=zoneAt(matchSwipe.origin,p);
  if(!matchShot)renderMatchField();
});
matchField.addEventListener("pointerup",event=>{
  if(!matchSwipe?.zone||matchSwipe.id!==event.pointerId)return;
  const p=fieldPoint(matchField,event),zone=p?zoneAt(matchSwipe.origin,p):matchSwipe.zone;
  matchSwipe=null;
  defendMatch(zone);
});
for(const name of ["pointercancel","lostpointercapture"])matchField.addEventListener(name,event=>{
  if(matchSwipe?.zone&&matchSwipe.id===event.pointerId)matchSwipe=null;
});
function showCategory(next) {
  category=next;
  const showShirts=next==="shirts";
  const showStadiums=next==="stadiums";
  get("showBoxes").setAttribute("aria-pressed",String(next==="boxes"));
  get("showBalls").setAttribute("aria-pressed",String(next==="balls"));
  get("showShirts").setAttribute("aria-pressed",String(showShirts));
  get("showStadiums").setAttribute("aria-pressed",String(showStadiums));
  starterShirt.hidden=!showShirts;
  if(next!=="boxes"){
 const configs={balls:[balls,"owned","selected",previewBall],shirts:[shirts,"ownedShirts","selectedShirt",previewShirt],stadiums:[stadiums,"ownedStadiums","selectedStadium",previewStadium]};
 const [map,ownedKey,selectedKey,draw]=configs[next],known=new Set(shopCards[next].map(c=>c.id));
 const extra=new Map([...map].filter(([id])=>profile[ownedKey].includes(id)&&!known.has(id)));
 shopCards[next].push(...makeShopCards(extra,ownedKey,selectedKey,draw));
 }
 shopItems.replaceChildren(...(shopCards[category]||[]).map(({card})=>card));
  shopItems.scrollTop=0;
  setText(shopNote,showStadiums?"Satın aldığın stadyum oyun sahasında hemen kullanılır.":showShirts?"Her forma 40 altın. Seçtiğin formayı kaleci giyer.":"Aldığın top hemen oyuna girer.");
  renderShop();
}

get("showBoxes").addEventListener("click",()=>showCategory("boxes"));
get("showBalls").addEventListener("click",()=>showCategory("balls"));
get("showShirts").addEventListener("click",()=>showCategory("shirts"));
get("showStadiums").addEventListener("click",()=>showCategory("stadiums"));
starterShirt.addEventListener("click",()=>{
  updateProfile(current=>({...current,selectedShirt:null}));
  setText(shopNote,"Kaleci ilk formasını giydi.");
  get("showShirts").focus({preventScroll:true});
});

get("openShop").addEventListener("click",()=>{
  profile=readProfile(profile);
  shopSeen=true;
  showCategory(category);
  shop.showModal();
});
window.addEventListener("storage",event=>{
  if([profileKey,backupKey,goldKey,null].includes(event.key)) {
    profile=readProfile(event.key===null?initialProfile:profile);
    renderShop();
    showTip();
  }
});
const playAgain=get("playAgain");

// Serinin sonuç kutuları: ana oyun ve frikik
const attemptList=(results,length)=>Array.from({length},(_,i)=>{
  const li=document.createElement("li"),result=results[i];
  li.className=result==="goal"?"goal":result?"miss":i===results.length?"current":"";
  li.textContent=result==="goal"?"✓":result?"×":i+1;
  li.setAttribute("aria-label",tr(result?result==="goal"?"{0}. şut, gol":result==="save"?"{0}. şut, kurtarış":"{0}. şut, dışarı":"{0}. şut, bekliyor",i+1));
  return li;
});
function renderBoard() {
  const goals=results.filter(result=>result==="goal").length;
  get("goals").textContent=goals;
  get("best").textContent=best;
  get("counter").textContent=tr("Şut {0} / {1}",state==="ready"||state==="flying"?results.length+1:results.length,maxShots);
  const slots=attemptList(results,maxShots);
  get("attempts").replaceChildren(...slots);
  playAgain.hidden=state!=="done";
}

// Şut akışı (K-025): sonuç bu kadar göründükten sonra sıradaki şut kendiliğinden hazırlanır. Süre, çizilen karelerle sayılır;
// pencere açıkken ve sayfa gizliyken durur. Zamanlayıcı kullanılmadığı için eski bekleme yeni seriye veya moda taşınamaz.
const nextShotDelay=1200;
let nextShotIn=0;
// Pencere kapandıktan sonraki ilk kare yalnızca yeni başlangıç olur; ondan önceki süre aradan kalmadır.
let waitHeld=false,heldAt=0;
const holdWait=()=>{waitHeld=true;heldAt=gameNow();};
function countWait(time,elapsed) {
  if(pageCovered()) {holdWait();return;}
  if(waitHeld) {waitHeld=time<heldAt;return;}
  if(state!=="scored"||elapsed>1000) return; // olay gelmeden duran kareler de ara sayılır
  nextShotIn-=Math.min(elapsed,100); // düşük kare hızında bekleme uzayabilir, kısalmaz
  if(nextShotIn<=0) nextShot();
}

// İlk oyunda iki kısa ipucu (P2-9, K-029): birincisi ilk şuttan, ikincisi hemen ardından gelen şuttan önce görünür.
// Yeni oyuncu: rekoru, altını ve görev ilerlemesi olmayan. Kayda alan eklenmez; ipucu sırası yalnızca sayfa boyunca tutulur.
const tips=["Topu parmağınla kaleye doğru kaydır.",
  "Hızlı kaydırırsan top sert gider ama halka içinde sapabilir."];
let tipsSeen=0;
const newPlayer=()=>best===0&&profile.gold===0&&!profile.missionGoals&&!profile.missionClaimed?.length&&
  !Object.values(profile.missionStats??{}).some(Boolean);
function showTip() {
  const due=state==="ready"&&results.length===tipsSeen&&tipsSeen<tips.length&&(tipsSeen>0||newPlayer());
  get("tip").hidden=!due;
  setText(get("tip"),...(due?[tips[tipsSeen]]:[]));
}

function prepare() {
  state="ready";shot=null;gesture=null;runStart=clock;balloon=fun.balloonFor(series,results.length);
  get("flash").hidden=true;
  showTip();
  setText(get("fieldStatus"),"Top sende");
  setText(get("result"));
  renderBoard();
}

function nextShot() {
  if(state!=="scored") return;
  prepare();
  if(![matchDialog,freeDialog,cornerDialog].some(dialog=>dialog.open))announceLast("lastShot",results); // başka mod açıksa söylenmez
}

// Serinin sırası: balonun yeri, kalecinin şapkası ve ziyaretçi buna bakar (K-039). Kaydedilmez.
let series=-1,balloon=null;
const finaleWords=["İYİ DENEME!","HARİKA!","MÜKEMMEL!"],fun=window.fun;
function reset() {
  series++;results=[];aim={x:410,y:195};power=68;showPower("powerRead",null);
  prepare();
}

// Şut ve kaleci dengesi (K-016). Ana oyun, maç ve frikik aynı kuralları kullanır;
// değer değişirse tests/denge.test.js hedef oranları yeniden denetler.
const keeperRules={
  sway:46,                      // ana oyunda ortadan sağa ve sola salınım (px)
  read:.26,readPerRound:.045,   // topun yönünü okuma olasılığı, her şutta artar
  readPerSoft:.006,             // %68'in altındaki her puanda topun yönü daha kolay okunur (K-036)
  readPerHard:.0036,            // üstündeki her puanda daha zor
  reach:150,reachPerRound:4,    // %68 güçte uzanabildiği ortalama yatay uzaklık
  reachPerPower:.6,             // güç arttıkça kalecinin süresi ve uzanması azalır
  reachVariation:40,            // okuduğu şutta uzanma, zamanlamasına göre ± bu kadar değişir
  highCost:.5,lowCost:.2,       // köşe yükseklikleri uzanmayı kısaltır
  stay:.32,                     // okuyamadığında ortada kalma payı; kalan yarı sağ, yarı sol
  guess:.46,guessVariation:30,  // tahminle atladığında uzanmasının ne kadarını kullandığı
  handsX:39,handsY:34           // elleriyle kapattığı alanın yarısı
};
const keeperAt=t=>410+Math.sin(t*2.4)*keeperRules.sway;
const keeperHeight=y=>clamp(y,154,246);

// Topun gerçekten gittiği alan: drawAim de bu merkez ve yarıçapla çizer (K-016).
// Zayıf şut nişanın altına, %93'ün üstündeki şut nişanın üstüne gider.
const landingPoint=(aim,power)=>({x:aim.x,y:aim.y+Math.max(0,33-power)*5-Math.max(0,power-93)*3.6});
// Güçlü şutun bedeli: %68'in üstünde top, o merkezin çevresinde bu yarıçapta bir yere gider.
const scatterRadius=power=>Math.max(0,power-68);
// Gücün görünen yanı (K-036). Sonucu değiştirmez: yumuşak top yavaş ve yüksekten süzülür, sert top düz ve hızlı gider.
const force=power=>clamp((power-20)/80,0,1);
const flightTime=power=>1.3*(.34/1.3)**force(power);
const arcHeight=power=>mix(64,9,force(power));
const powerNames=["Yumuşak","İyi","Sert","Bomba!"];
function scatter(aim,power) {
  const radius=scatterRadius(power)*Math.sqrt(Math.random()),angle=Math.random()*Math.PI*2;
  return {x:aim.x+radius*Math.cos(angle),y:aim.y+radius*Math.sin(angle)};
}

// Top direğe değiyor mu? Yan direkler yalnızca kale yüksekliğinde, üst direk yalnızca iki direğin arasında.
const sidePost=x=>[goal.left,goal.right].find(post=>Math.abs(x-post)<12);
const hitsFrame=(x,y)=>sidePost(x)!==undefined?y>=goal.top-11&&y<=goal.bottom+8:
  x>goal.left&&x<goal.right&&Math.abs(y-goal.top)<10;

// random: 0–1 arası tek sayı. Önce kalecinin okuyup okumadığını, aynı sayının kalanı da
// uzanmasını veya tahminini belirler; böylece aynı girdiler her zaman aynı sonucu verir.
function makeShot(target,power,keeper,round,random) {
  const k=keeperRules,ends=landingPoint(target,power);
  const inside=ends.x>=goal.left+8&&ends.x<=goal.right-8&&ends.y>=goal.top+8&&ends.y<=goal.bottom-6;
  const reach=k.reach-(power-68)*k.reachPerPower+round*k.reachPerRound;
  const reads=clamp(k.read+round*k.readPerRound-(power-68)*(power<68?k.readPerSoft:k.readPerHard),.05,.6);
  let stride=0;
  if(random<reads) {
    const stretch=reach+(random/reads*2-1)*k.reachVariation-
      Math.max(0,163-ends.y)*k.highCost-Math.max(0,ends.y-239)*k.lowCost;
    stride=clamp(ends.x-keeper,-stretch,stretch);
  } else {
    const rest=(random-reads)/(1-reads);
    if(rest>=k.stay) {
      const half=(rest-k.stay)/(1-k.stay)*2,side=half<1?-1:1;
      stride=side*(reach*k.guess+(half%1*2-1)*k.guessVariation);
    }
  }
  const dive=clamp(keeper+stride,goal.left+25,goal.right-25);
  const lean=clamp((dive-keeper)/92,-1,1);
  const height=keeperHeight(ends.y);
  const saved=inside&&Math.abs(ends.x-dive)<k.handsX&&Math.abs(ends.y-height)<k.handsY;
  const postHit=hitsFrame(ends.x,ends.y);
  const outcome=postHit?"post":inside?saved?"save":"goal":"miss";
  const flight=flightTime(power);
  return {ends,keeper,dive,height,lean,outcome,duration:postHit?flight/postMoment:flight};
}

// Nişan (K-016, K-027, K-029). Ana oyun, maç ve frikik aynı çizimi kullanır.
// Daire tam olarak topun gidebileceği alandır: merkezi landingPoint, yarıçapı scatterRadius.
// Payı yoktur; %68 ve altında alan tek noktadır ve yalnızca varış noktası görünür. Çizgi kalınlığı sınırın iki yanına eşit taşar.
// Artı ve çentikler oyuncunun bastığı yeri, sabit boylu nokta varış alanının ortasını gösterir; ikisi de alan değildir.
// wall verilirse alanın barajda kalan parçası kırmızı dolar.
function drawAim(ctx,aim,power,wall=null) {
  const area=landingPoint(aim,power),radius=scatterRadius(power),{x,y}=aim;
  const drawLines=(lines,widths=[6.5,3])=>{
    for(const [i,color] of ["#12221d","#fff34f"].entries()){
      ctx.lineWidth=widths[i];ctx.strokeStyle=color;ctx.beginPath();
      for(const [x1,y1,x2,y2] of lines){ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);}
      ctx.stroke();
    }
  };
  ctx.save();
  // Nişandan uzağa düşen (zayıf veya çok güçlü) şutta ikisini bir çizgi bağlar.
  if(Math.abs(area.y-y)>10)drawLines([[x,y+Math.sign(area.y-y)*7,area.x,area.y]],[3,1]);
  if(wall&&radius>0&&wallRisk(aim,power)){
    ctx.save();
    ctx.beginPath();ctx.rect(wall.left,wall.top,wall.right-wall.left,H-wall.top);ctx.clip();
    ctx.fillStyle="#ff4b3ea8";ctx.beginPath();ctx.arc(area.x,area.y,radius,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  if(radius>0)for(const [width,color] of [[4,"#12221d"],[2,"#fff34f"]]){
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.beginPath();ctx.arc(area.x,area.y,radius,0,Math.PI*2);ctx.stroke();
  }
  drawLines([[x-7,y,x+7,y],[x,y-7,x,y+7],[x-29,y,x-20,y],[x+20,y,x+29,y],[x,y-29,x,y-20],[x,y+20,x,y+29]]);
  ellipse(ctx,area.x,area.y,5,5,"#12221d");
  ellipse(ctx,area.x,area.y,3.5,3.5,wall&&hitsWall(area.x,area.y)?"#ff4b3e":"#fff34f");
  ctx.restore();
}

// Topun ekrandaki yolu. Direkten dönen top uçuşun postMoment anında direğe değer, sonra sahaya seker.
const postMoment=.78;
function ballPath(end,travel,power,post=false) {
  const t=post?Math.min(1,travel/postMoment):travel,hit={x:end.x,y:end.y};
  if(post) {
    const side=sidePost(end.x);
    if(side!==undefined) hit.x=clamp(end.x,side-4,side+4);
    else hit.y=clamp(end.y,goal.top-4,goal.top+4);
  }
  const back=post?clamp((travel-postMoment)/(1-postMoment),0,1):0;
  return {t,size:mix(22,7,t)+back*4,
    x:mix(spot.x,hit.x,t)+(hit.x<410?95:-95)*back,
    y:mix(spot.y,hit.y,t)-Math.sin(Math.PI*t)*arcHeight(power)+105*back*back};
}

function fire() {
  if(state!=="ready") return;
  const live=makeShot(scatter(aim,power),power,keeperAt(clock),results.length,Math.random());
  shot={...live,power,begin:clock,skin:balls.get(profile.selected),streak:goalsInRow(results),hat:fun.hatFor(series),popped:fun.balloonHit(balloon,live)};
  state="flying";gesture=null;
  if(!get("tip").hidden) {tipsSeen++;showTip();}
  everSwiped=true;showPower("powerRead",power);
  shotTaken(power);
  setText(get("fieldStatus"),results.length===4?"🔥 KRİTİK SON ŞUT!":"Şut çekildi");
}

function settle() {
  if(state!=="flying") return;
  const outcome=shot.outcome;
  const caption={goal:"Gol!",save:"Kaleci kurtardı!",miss:"Top dışarıda!",post:"Direkten döndü!"}[outcome];
  // Oyuncu bu arada başka bir moda geçtiyse ana oyunun sonucu orada söylenmez.
  if(![matchDialog,freeDialog,cornerDialog].some(dialog=>dialog.open)){
    announce(outcome,{shot:shotStory(shot,results)});
    if(results.length===maxShots-1)playSound("fullTime",{delay:.7});
  }
  results.push(outcome);
  const bonus=shot.popped?fun.balloonGold:0;
  if(outcome==='goal')updateProfile(current=>({...current,gold:current.gold+bonus,missionGoals:(current.missionGoals||0)+1}));
  state=results.length===maxShots?"done":"scored";nextShotIn=nextShotDelay;
  const goals=results.filter(result=>result==="goal").length;
  if(goals>best) {
    best=goals;
    try {localStorage.setItem("son-penalti-rekor",String(best));} catch {}
  }
  const rewarded=state==="done"&&goals>=rewardGoals;
  if(rewarded) addSeriesReward();
  const flash=get("flash");
  flash.dataset.outcome=outcome;
  setText(flash,caption);flash.hidden=false;
  setText(get("fieldStatus"),state==="done"?(rewarded?["+{0} altın",seriesReward]:"Seri bitti"):bonus?["🎈 +{0} altın",bonus]:caption);
  const summary=state==="done"?[["Seri tamamlandı. {0} / {1} gol.",goals,maxShots]]:[];
  if(rewarded) summary.push(["{0} altın kazandın!",seriesReward]);
  if(bonus) summary.push(["Balonu patlattın: +{0} altın!",bonus]);
  setText(get("result"),caption,...summary);
  renderBoard();
}

// Sonuçtan sonraki hareket (K-030). Yalnızca şutun belli olan sonucundan ve geçen süreden hesaplanır:
// zar atmaz; skora, kayda ve bekleme sürelerine dokunmaz. Süreler saniyedir.
const stillMotion=window.matchMedia?.("(prefers-reduced-motion: reduce)");
const afterLength=1.12; // en uzun hareketin ve efektin süresi; sonrasında görüntü durur
const easeOut=(t,length)=>1-(1-clamp(t/length,0,1))**2;
// y'den bırakılan (veya v hızıyla giden) top yere iner ve bir kez seker.
function fall(y,ground,t,v=0) {
  const g=1400,lands=(Math.sqrt(v*v+2*g*Math.max(0,ground-y))-v)/g;
  if(t<lands)return y+v*t+g*t*t/2;
  const up=(v+g*lands)*.32,since=t-lands;
  return since<2*up/g?ground-up*since+g*since*since/2:ground;
}
// Baraja çarpan top önce yolunu izler, sonra yana ve yere seker. Çok zayıf şutta da ekranda kalır.
const wallMoment=.57;
function wallPath(shot,travel) {
  const before=t=>({x:mix(spot.x,shot.ends.x,t),y:mix(spot.y,shot.ends.y,t)-Math.sin(Math.PI*t)*arcHeight(shot.power)});
  if(travel<wallMoment)return {...before(travel),size:mix(22,13,travel/wallMoment),t:travel};
  const hit=before(wallMoment),after=clamp((travel-wallMoment)/(1-wallMoment),0,1);
  return {x:hit.x+shot.bounceDirection*115*after,y:hit.y-35*Math.sin(Math.PI*after)+Math.min(175,478-hit.y)*after*after,size:mix(13,16,after),t:travel};
}
// Şutun travel anındaki (0–1) ve top vardıktan after saniye sonraki görüntüsü: top, gölgesi, kaleci ve ağ.
function shotScene(shot,travel,after=0) {
  const {ends,power,outcome}=shot,blocked=outcome==="wall";
  const late=mix(.04,.3,force(power)),dive=blocked?0:smooth(clamp((travel-late)/(1-late),0,1)); // sert topa kaleci geç kalkar
  const keeper={x:mix(shot.keeper,shot.dive,dive),y:mix(241,shot.height+15,dive),lean:shot.lean*dive*.98};
  const ball={alpha:1,spin:travel*(blocked?16:13),...(blocked?wallPath(shot,travel):ballPath(ends,travel,power,outcome==="post"))};
  const shadow=blocked?{x:ball.x,y:Math.min(H-15,ball.y+12),w:ball.size,h:4}:
    {x:ball.x,y:mix(spot.y+8,goal.bottom,ball.t),w:mix(25,8,ball.t),h:mix(6,2,ball.t)};
  // Topun derinliği: sahada (barajın ve oyuncuların önünde), kalede (arkalarında) veya ağda (kalecinin de arkasında).
  // Havadaki top barajın üstünden geçene kadar önde, sonra arkadadır.
  const scene={keeper,ball,shadow,net:null,place:blocked||travel<1&&ball.y>240||outcome==="post"&&ball.y+ball.size>347?"field":"goal"};
  if(travel<1||after<=0)return scene;
  // Atlayan kaleci yere iner, ayakta kalan ayaklarının üstüne basar.
  if(!blocked) {
    const down=clamp(after/.32,0,1)**2,lying=Math.abs(shot.lean)>=.5?Math.sign(shot.lean)*1.32:0;
    keeper.lean=mix(keeper.lean,lying,down);
    keeper.y=mix(keeper.y,280-25*Math.abs(Math.sin(lying))-39*Math.cos(lying),down);
  }
  const roll=easeOut(after,.65),start={...ball};
  ball.spin+=roll*3;
  if(outcome==="goal") {
    // Ağın arka yüzünde aynı noktaya gömülür, oradan dibe düşer.
    const sink=easeOut(after,.09),back={
      x:mix(253,567,(ends.x-goal.left)/(goal.right-goal.left)),y:mix(goal.top+20,265,(ends.y-goal.top)/(goal.bottom-goal.top))};
    // Yatan kalecinin arkasında kaybolmasın diye dipte ondan uzağa yuvarlanır.
    const gap=back.x-shot.dive,rest=clamp(back.x+(gap<0?-1:1)*Math.max(0,56-Math.abs(gap)),240,580);
    ball.x=mix(mix(ends.x,back.x,sink),rest,roll);ball.size=mix(7,6,sink);
    ball.y=after<.09?mix(ends.y,back.y,sink):fall(back.y,273,after-.09);
    shadow.x=ball.x;shadow.y=mix(goal.bottom,278,sink);
    scene.net={...back,time:after,power};scene.place="net";
  } else if(outcome==="save") {
    // Eldivenden yana ve sahaya doğru seker; çizgiye yaklaşmaz.
    const side=ends.x<shot.dive?-1:1,ground=mix(goal.bottom,332,roll);
    ball.x+=side*55*roll;ball.size=mix(7,10,roll);
    ball.y=ground-ball.size+fall(ends.y+7-goal.bottom,0,after,-120);
    Object.assign(shadow,{x:ball.x,y:ground-1,w:ball.size,h:2.5});
  } else if(outcome==="post"||blocked) {
    // Sekmeyi sürdürür, yere iner ve yuvarlanıp durur.
    const side=blocked?shot.bounceDirection:ends.x<410?1:-1,ground=Math.max(start.y,blocked?440:352);
    ball.x+=side*(blocked?40:70)*roll;ball.size+=blocked?0:3*roll;
    ball.y=fall(start.y,ground,after,800);scene.place="field";
    Object.assign(shadow,{x:ball.x,y:mix(shadow.y,Math.min(H-15,ground+ball.size*.8),easeOut(after,.15)),w:ball.size,h:mix(shadow.h,3.5,roll)});
  } else if(ends.y>goal.bottom-6) {
    // Kaleye varamayan zayıf şut çizginin önünde durur.
    ball.y=mix(ends.y,Math.max(ends.y,296),roll);
    shadow.y=mix(shadow.y,ball.y+6,roll);
  } else {
    // Dışarı giden top yoluna devam eder ve uzakta kaybolur.
    const away=easeOut(after,.55);
    ball.x+=(ends.x-spot.x)*.3*away;
    ball.y=Math.min(Math.max(262,ends.y),ends.y+(ends.y-spot.y+Math.PI*arcHeight(power))*.3*away);
    ball.size=mix(7,3,away);ball.alpha=1-clamp((after-.25)/.3,0,1);
    shadow.w=0;
  }
  return scene;
}
// Golde ağın topun çevresindeki parçası esner: ipsiz zemin, üstüne eğrilmiş ipler. Dairenin kenarında esneme sıfırdır, durgun ağla birleşir.
const rippleLength=.6;
function drawNetRipple(ctx,{x,y,time,power=68}) {
  const R=mix(48,71,force(power)),{left,right,top,bottom}=goal;
  const push=mix(6,31,force(power))*Math.exp(-5*time)*Math.sin(time*15+.35)*(1-time/rippleLength);
  ctx.save();
  ctx.beginPath();ctx.rect(left+5.5,top+5.5,right-left-11,bottom-top-5.5);ctx.clip();
  ctx.beginPath();ctx.arc(x,y,R,0,Math.PI*2);ctx.clip();
  ctx.drawImage(behindNet,netArea.x,netArea.y,netArea.w,netArea.h);
  // İpin dairede kalan parçası, ortası topa doğru çekilmiş tek eğridir.
  const thread=(x1,y1,x2,y2)=>{
    const dx=x2-x1,dy=y2-y1,a=dx*dx+dy*dy,b=((x1-x)*dx+(y1-y)*dy)/a,q=b*b-((x1-x)**2+(y1-y)**2-R*R)/a;
    if(q<=0)return;
    const from=clamp(-b-Math.sqrt(q),0,1),to=clamp(-b+Math.sqrt(q),0,1);
    if(from>=to)return;
    const mid=(from+to)/2,mx=x1+dx*mid,my=y1+dy*mid,ox=x-mx,oy=y-my,far=Math.hypot(ox,oy);
    const pull=push*Math.max(0,1-(far/R)**2);
    ctx.moveTo(x1+dx*from,y1+dy*from);
    ctx.quadraticCurveTo(mx+2*pull*ox/(far+8),my+2*pull*(oy/(far+8)+.45),x1+dx*to,y1+dy*to);
  };
  const {threads,eachThread}=window.stadiumArt;
  ctx.strokeStyle=threads.color;ctx.lineWidth=threads.width;ctx.beginPath();eachThread(goal,thread);ctx.stroke();
  ctx.restore();
}
// Kalecinin yüzü ve elleri: topu gözler, uçarken ona uzanır, sonuca tepki verir.
function keeperView(shot,{keeper,ball},travel,after) {
  const {outcome,ends}=shot,done=travel>=1&&after>0,dx=ball.x-keeper.x,dy=ball.y-keeper.y,far=Math.hypot(dx,dy)||1;
  const mood=travel<.12?"focus":outcome==="wall"?done?"relief":"focus":!done?"strain":outcome==="goal"?"sad":outcome==="save"?"happy":"relief";
  const amount=outcome==="wall"?0:smooth(clamp((travel-.12)/.6,0,1))*(done?1-smooth(clamp((after-.1)/.4,0,1)):1);
  return {mood,hat:shot.hat,dizzy:done&&outcome==="goal"&&!isStill()?after:0,look:[dx/far,dy/far],reach:amount>0?{x:ends.x,y:ends.y,amount,short:outcome!=="save"}:null};
}
// Şut sırasındaki tam görüntü: kamera, stadyum ve şut
function drawPlay(ctx,shot,travel,after,time,skin,options) {
  ctx.save();
  if(!isStill())fx.camera(ctx,travel,after,shot.outcome,force(shot.power));
  drawStadium(ctx,shot,after);
  drawShot(ctx,shot,travel,after,time,skin,options);
  ctx.restore();
}
// Üç modun ortak şut çizimi. "Hareketi azalt" açıksa top varınca doğrudan son görüntü çizilir.
// behind, kalenin içinde kalecinin arkasında duranları; between, kale ile şutör arasında duranları (barajı) çizer.
function drawShot(ctx,shot,travel,after,time,skin,{between,behind}={}) {
  const still=!!stillMotion?.matches,seen=after>0&&still?Infinity:after,scene=shotScene(shot,travel,seen),{keeper,ball,shadow}=scene;
  const drawTheBall=()=>{
    if(shadow.w>0)ellipse(ctx,shadow.x,shadow.y,shadow.w,shadow.h,"#142f2478");
    if(!still&&travel<.96)fx.trail(ctx,t=>shotScene(shot,t).ball,travel,shot.power,shot.streak);
    if(ball.alpha<=0)return;
    ctx.globalAlpha=ball.alpha;
    drawBall(ctx,ball.x,ball.y,ball.size,ball.spin,skin);
    ctx.globalAlpha=1;
  };
  if(scene.net&&!still&&scene.net.time<rippleLength)drawNetRipple(ctx,scene.net);
  behind?.();
  if(scene.place==="net")drawTheBall();
  if(!still&&shot.outcome==="save"&&after>0)fx.impact(ctx,"save",shot.ends.x,shot.ends.y,after); // eldivenin arkasında: yüzü örtmez
  drawKeeper(keeper.x,keeper.y,keeper.lean,time,ctx,keeperView(shot,scene,travel,seen));
  if(scene.place==="goal")drawTheBall();
  between?.();
  const beyond=scene.place==="field"&&travel>.05&&travel<wallMoment; // ayaktan çıkan top şutörün önünde, kameradan uzaktadır
  if(beyond)drawTheBall();
  drawStriker(ctx,shot.look??shot.kit??"player",runLength,travel<1?travel*shot.duration:shot.duration+Math.max(0,after));
  if(scene.place==="field"&&!beyond)drawTheBall();
  if(!still)drawEffects(ctx,shot,scene,travel,after);
}
const streakWord=count=>tr("SERİ ×{0}",count);
// Son sonuçlardan geriye doğru üst üste gelen gol sayısı
function goalsInRow(list) {let n=0;while(n<list.length&&list[list.length-1-n]==="goal")n++;return n;}
// Efektlerin yeri ve yaşı şutun kendisinden gelir (K-033).
function drawEffects(ctx,shot,scene,travel,after) {
  const {outcome,ends,power,duration}=shot,age=after>0?duration+after:travel*duration;
  fx.kick(ctx,spot.x,spot.y,age,power);
  if(shot.kit!=="robot"&&fx.powerTier(power)===3)fx.shout(ctx,tr("BOMBA!"),age);
  const [moment,at]=outcome==="wall"?[wallMoment,()=>wallPath(shot,wallMoment)]:outcome==="post"?[postMoment,()=>ballPath(ends,postMoment,power,true)]:
    [1,()=>scene.net??ends],since=age-moment*duration;
  if(outcome!=="save"&&since>=0&&since<.5){const {x,y}=at();fx.impact(ctx,outcome,x,y,since);}
  if(outcome==="goal"&&shot.kit!=="robot")fx.confetti(ctx,after);
  if(outcome==="goal"&&shot.streak>=2)fx.shout(ctx,streakWord(shot.streak+1),after,250);
}
// Şutör (K-030). Topun solunda, sırtı dönük durur; en üstü kale çizgisinin altındadır ve nişan hep onun üstüne çizilir.
// Duruşlar eklem noktalarıdır: önce kalça, omuz; sonra sol ve sağ diz, ayak, dirsek, el. Birim, 1,42 ile büyür.
const strikerPoses={
  ready:[[0,-45],[-5,-77],[7,-23],[8,0],[-13,-27],[-31,-13],[-20,-64],[-28,-50],[13,-62],[19,-48]],
  contact:[[2,-45],[-6,-76],[6,-23],[8,0],[14,-27],[22,-7],[-22,-68],[-32,-60],[9,-60],[4,-45]],
  follow:[[4,-46],[-3,-79],[6,-23],[8,0],[20,-40],[34,-46],[-19,-66],[-24,-52],[13,-66],[23,-60]],
  watch:[[0,-46],[0,-79],[-8,-23],[-10,0],[8,-23],[10,0],[-17,-62],[-18,-46],[17,-62],[18,-46]]
};
const strikerKits={
  player:{body:"#dfff69",sleeves:"#b6dc3f",stripe:"#1d3d2c",shorts:"#1d3d2c",socks:"#dfff69",number:"10",hair:"#2a211d",skin:"#c98a62",band:"#ff5a4d",boots:"#ff5a4d"},
  robot:{body:"#2879dc",sleeves:"#25304b",stripe:"#d8faff",shorts:"#25304b",socks:"#d8faff",number:"9",robot:true}
};
// Her rakip robotun kendi rengi, numarası ve başı (K-039). Yalnızca görünüştür; oyunu hepsi aynıdır.
for(const [name,kit] of Object.entries({
  Atlas:{number:"9"},
  RoboGol:{body:"#e0453a",sleeves:"#7a1f1a",stripe:"#ffe1a8",shorts:"#4a1512",socks:"#ffe1a8",number:"7",top:"horns",led:"#ffb52e"},
  Demir:{body:"#6b7486",sleeves:"#3a4150",stripe:"#ff8a3d",shorts:"#2b313d",socks:"#ff8a3d",number:"4",top:"fin",led:"#ff5a4d",metal:"#8d97a8"},
  Turbo:{body:"#f2a516",sleeves:"#8a5200",stripe:"#26304a",shorts:"#26304a",socks:"#fff3c4",number:"11",top:"spin",led:"#8ee04b",metal:"#d8c79a"},
  "Kaptan Bot":{body:"#1f3f8a",sleeves:"#ffffff",stripe:"#ffc52e",shorts:"#ffffff",socks:"#1f3f8a",number:"1",top:"cap",led:"#46e6ff"},
  "Şimşek":{body:"#7a45d8",sleeves:"#4a2596",stripe:"#ffe14a",shorts:"#2d1660",socks:"#ffe14a",number:"8",top:"bolt",led:"#ffe14a",metal:"#c3b4e8"}
}))strikerKits["robot:"+name]={...strikerKits.robot,...kit};
const robotLook=()=>"robot:"+matchState.robotName;
const strikerSpot={x:365,y:452},strikerScale=1.42;
const runLength=.4;      // hazırlık koşusu; nişanı ve şutu bekletmez
const swingLength=.4;    // vuruştan sonra bacağın savrulup durulması; en hızlı uçuştan kısadır
const mixPose=(a,b,t)=>a.map((p,i)=>[mix(p[0],b[i][0],t),mix(p[1],b[i][1],t)]);
// run: hazırlığın, kick: vuruşun üstünden geçen saniye. Vuruş varsa koşu bitmiş sayılır; ilk kare ayağın topa değdiği andır.
function strikerScene(run,kick=null) {
  const {ready,contact,follow,watch}=strikerPoses,at={...strikerSpot,resting:null};
  if(kick!==null) {
    if(kick>=swingLength)return {...at,pose:watch,resting:"watch"};
    return {...at,pose:kick<.13?mixPose(contact,follow,easeOut(kick,.13)):mixPose(follow,watch,smooth((kick-.13)/(swingLength-.13)))};
  }
  const t=clamp(run/runLength,0,1);
  if(t>=1)return {...at,pose:ready,resting:"ready"};
  const step=t*Math.PI*3,swing=Math.sin(step),lift=Math.cos(step);
  const running=[[0,-46],[5,-78],[7*swing-3,-26],[15*swing-4,Math.min(0,-9+9*lift)],[-7*swing+3,-26],[-15*swing+4,Math.min(0,-9-9*lift)],
    [-14,-63],[-14-9*swing,-52],[18,-63],[18+9*swing,-52]];
  return {...at,x:mix(292,at.x,t),y:mix(486,at.y,t),pose:mixPose(running,ready,smooth(clamp((t-.6)/.4,0,1)))};
}
// Duran duruşlar bir kez çizilip saklanır; kare başına tek çağrıdır.
const strikerImages=new Map(),strikerBox={x:-48,y:-124,w:96,h:134};
function drawStriker(ctx,kitName,run,kick=null) {
  const still=!!stillMotion?.matches,scene=still?strikerScene(runLength):strikerScene(run,kick),kit=strikerKits[kitName],b=strikerBox;
  ctx.save();
  ellipse(ctx,scene.x,scene.y+3,31,6,"#07121b55");
  ctx.translate(scene.x,scene.y);ctx.scale(strikerScale,strikerScale);
  if(scene.resting) {
    const detail=detailOf(ctx)*strikerScale,key=kitName+scene.resting;
    let image=strikerImages.get(key);
    if(image?.detail!==detail) {
      const canvas=image?.canvas??document.createElement("canvas");
      canvas.width=Math.ceil(b.w*detail);canvas.height=Math.ceil(b.h*detail);
      const g=canvas.getContext("2d");
      g.setTransform(detail,0,0,detail,-b.x*detail,-b.y*detail);
      window.playerArt.striker(g,scene.pose,kit,kitName);
      strikerImages.set(key,image={canvas,detail});
    }
    ctx.drawImage(image.canvas,b.x,b.y,b.w,b.h);
  } else window.playerArt.striker(ctx,scene.pose,kit,kitName);
  ctx.restore();
}
// Maç ve frikik sahası, oyuncu beklenirken ana saha gibi kare kare yenilenir: kaleci kıpırdar, el ne yapılacağını gösterir.
// "Hareketi azalt" açıksa yalnızca değişince çizilir.
function playRun(dialog,waiting,redraw) {
  const start=gameNow();
  if(stillMotion?.matches)return start;
  function tick(){
    if(!dialog.open||!waiting())return;
    redraw();
    gameFrame(tick);
  }
  gameFrame(tick);
  return start;
}
function drawRestingBall(ctx,skin,streak=0) {
  ellipse(ctx,spot.x,spot.y+8,25,6,"#142f2478");
  if(!isStill())fx.ballGlow(ctx,spot.x,spot.y,streak,gameNow()/1000);
  drawBall(ctx,spot.x,spot.y,22,0,skin);
  if(window.playerArt.warm(ctx,skin)&&!isStill())fx.warm(ctx,tr("BOMBA!"),...(streak>=2?[streakWord(streak+1)]:[]));
}
function draw() {
  const skin=shot?.skin??balls.get(profile.selected),last=results.length===4&&state!=="done",still=isStill();
  if(shot) {
    const since=clock-shot.begin,after=since-shot.duration;
    drawPlay(c,shot,clamp(since/shot.duration,0,1),after,clock,skin,{behind() {
      if(balloon)fun.balloon(c,balloon,clock,{still,popped:shot.popped&&after>=0?after:null,leave:shot.popped?0:Math.max(0,after)});
      if(!still)fun.visitor(c,series,state==="flying"?results.length:results.length-1,clock-runStart);
    }});
    if(state==="done"&&after>=fun.finaleStart){get("flash").hidden=true;const goals=results.filter(result=>result==="goal").length;fun.finale(c,goals,after,tr(finaleWords[fun.starsFor(goals)-1]),still);}
  } else {
    drawStadium(c);
    if(!still)fx.flashes(c,clock,last?5:2);
    if(balloon)fun.balloon(c,balloon,clock,{still});
    if(!still)fun.visitor(c,series,results.length,clock-runStart);
    drawKeeper(keeperAt(clock),241,0,clock,c,{hat:fun.hatFor(series)});
    drawStriker(c,"player",clock-runStart);
    if(state==="ready") {
      drawSwipe(c,gesture);
    }
    drawRestingBall(c,skin,goalsInRow(results));
    if(state==="ready")drawHand(c,gesture,clock-runStart);
  }
  if(last)fx.critical(c,still?0:clock,tr("🔥 KRİTİK SON ŞUT"));
}

function frame(stamp) {
  const time=Math.max(stamp,clock*1000); // Chromium dönüşte önce aradan kalan eski damgalı kareyi verebilir; saat geri gitmez
  countWait(time,time-clock*1000);
  clock=time/1000;
  if(state==="flying"&&clock-shot.begin>=shot.duration) settle();
  if(!pageCovered()) draw(); // pencere açıkken şut sürer, arkadaki saha çizilmez (P2-7)
  syncGameplay();
  gameFrame(frame);
}

// Yeni seri yalnızca oyuncu isterse başlar.
playAgain.addEventListener("click",()=>{
  if(state!=="done")return;
  gameBreak();reset();window.gameSounds?.silence();playSound("whistle");
});
watchSwipe(field,{
  ready:()=>state==="ready",
  skip:nextShot, // sonuç ekrandayken sahaya dokunmak yalnızca beklemeyi atlar
  show(swipe){gesture=swipe;},
  shoot(swipe){({aim,power}=swipe);fire();}
});

reset();
showCategory("balls");
watchField(field,c,draw);
watchField(matchField,mc,renderMatchField);
gameFrame(frame);


// Free-kick mode: independent five-shot challenge with a defensive wall.
const freeDialog=get("freeDialog"),freeCanvas=get("freeField"),fc=freeCanvas.getContext("2d");
let freeShots=0,freeGoals=0,freeAim={x:410,y:185},freePower=68,freeBusy=false;
let freeAnimation=null;
let freeSwipe=null; // süren kaydırma
let freeResults=[];
let freeRun=0; // şutörün hazırlık koşusunun başı
let freeOpen=false,freeSettle=null; // havadaki şutun bir kez işlenecek sonucu
// Barajın kapattığı alan: topun gerçek varış noktası buradaysa şut baraja çarpar.
const freeWall={left:322,right:488,top:225};
const hitsWall=(x,y)=>y>freeWall.top&&x>freeWall.left&&x<freeWall.right;
// Halkanın (topun gidebileceği alanın) barajla ilişkisi: "" yok, "part" bir kısmı, "all" tamamı barajda.
function wallRisk(aim,power){
  const {x,y}=landingPoint(aim,power),r=scatterRadius(power),w=freeWall;
  if(r===0)return hitsWall(x,y)?"all":"";
  if(x-r>=w.left&&x+r<=w.right&&y-r>=w.top)return "all";
  const dx=x-clamp(x,w.left,w.right),dy=y-Math.max(y,w.top);
  return dx*dx+dy*dy<r*r?"part":"";
}
let freeView=[]; // son çizilen kare; boyut değişince aynısı yeniden çizilir
function drawFree(progress=null,freeShot=null,after=0){
  freeView=[progress,freeShot,after];
  const moving=progress!==null&&freeShot!==null;
  const travel=moving?clamp(progress,0,1):0,now=gameNow()/1000;
  const skin=balls.get(profile.selected)||balls.get("classic");
  const drawWall=()=>{
    for(const [i,x] of [335,370,405,440,475].entries()){
      const jump=moving&&travel>.18&&travel<.7?Math.sin((travel-.18)/.52*Math.PI)*15:0;
      window.playerArt.wall(fc,x,347-jump,i,jump>0);
    }
  };
  if(moving){
    drawPlay(fc,freeShot,travel,after,now,skin,{between:drawWall});
  }else{
    drawStadium(fc);
    drawKeeper(410,241,0,now,fc);
    drawWall();
    drawStriker(fc,"player",now-freeRun/1000);
    drawSwipe(fc,freeSwipe,freeWall);
    drawRestingBall(fc,skin);
    if(freeShots<5)drawHand(fc,freeSwipe,now-freeRun/1000);
  }
}

watchField(freeCanvas,fc,()=>drawFree(...freeView));

function renderFree(){
 get("freeGoals").textContent=freeGoals;get("freeLeft").textContent=5-freeShots;
 get("freeAttempts").replaceChildren(...attemptList(freeResults,5));
 get("freeRestart").hidden=freeShots<5||freeBusy;
}
function freeStatus(message){
 renderFree();
 setText(get("freeStatus"),message);
}
const freeInvite="Topu barajın yanından veya üstünden kaydır.";
// Kaydırırken baraj riski yazıyla da söylenir.
function aimFree(swipe){
 freeSwipe=swipe;
 if(freeBusy||freeShots>=5)return;
 drawFree();
 const text=!swipe?.aim?freeInvite:{"":"Yol açık! Bırak ve vur.",part:"Dikkat: halka baraja değiyor, top baraja çarpabilir.",all:"Bu şut baraja çarpar. Daha yukarı veya yana kaydır."}[wallRisk(swipe.aim,swipe.power)];
 if(get("freeStatus").textContent!==tr(text))setText(get("freeStatus"),text);
}
function prepareFreeField(){
 freeRun=playRun(freeDialog,()=>!freeBusy&&freeShots<5,()=>drawFree());
 drawFree();
}
// Frikikten çıkış: havadaki topun sonucu vuruşta belirlenmişti, burada sessizce ve bir kez işlenir (K-026 ile aynı ilke).
function leaveFree(){
 if(!freeOpen)return;
 freeOpen=false;
 quietMode();
 if(freeAnimation!==null){cancelGameFrame(freeAnimation);freeAnimation=null;}
 freeSettle?.();
}
function startFree(){
 gameBreak();
 leaveFree(); // yeniden başlatınca veya close olayı henüz gelmemişken açılınca eski şut önce kesinleşir
 if(freeAnimation!==null){cancelGameFrame(freeAnimation);freeAnimation=null;}
 quiet();
 playSound("whistle");
 freeShots=0;freeGoals=0;freeBusy=false;freeSwipe=null;freeResults=[];freeAim={x:410,y:185};freePower=68;
 showPower("freePowerRead",null);
 get("freeOutcome").hidden=true;
 freeStatus(freeInvite);
 // Open the dialog before rendering; rendering errors must never prevent opening.
 freeOpen=true;
 if(!freeDialog.open)freeDialog.showModal();
 freeRun=gameNow();
 fitField(freeCanvas);
 try{prepareFreeField();}catch(error){console.error("Frikik çizimi:",error);setText(get("freeStatus"),"Frikik açıldı. Şut çekmeyi deneyebilirsin.");}
}
get("openFree").addEventListener("click",startFree);
function closeFree(){leaveFree();freeDialog.close();}
get("closeFree").addEventListener("click",closeFree);
freeDialog.addEventListener("cancel",e=>{e.preventDefault();closeFree();});
freeDialog.addEventListener("close",()=>{if(!freeDialog.open)leaveFree();}); // geç gelirse yeni seriye dokunmaz
watchSwipe(freeCanvas,{
 ready:()=>!freeBusy&&freeShots<5,
 show:aimFree,
 shoot(swipe){freeAim=swipe.aim;freePower=swipe.power;fireFree();}
});
function fireFree(){
 if(!freeOpen||freeBusy||freeShots>=5)return;
 freeBusy=true;freeSwipe=null;everSwiped=true;
 showPower("freePowerRead",freePower);
 shotTaken(freePower);
 get("freeOutcome").hidden=true;
 // Ana oyun ve maçla aynı sıra: sapma, varış noktası, kaleci (K-027). Baraj, topun gerçek varış noktasına bakar.
 const live=makeShot(scatter(freeAim,freePower),freePower,410,freeShots,Math.random());
 const {x,y}=live.ends,wallBlocked=hitsWall(x,y);
 const result=wallBlocked?"wall":live.outcome,scored=result==="goal",saved=result==="save",postHit=result==="post";
 const shot={...live,outcome:result,power:freePower,wallBlocked,bounceDirection:Math.random()<.5?-1:1};
 const duration=live.duration*1000;
 freeSettle=()=>{freeSettle=null;freeShots++;freeResults.push(result);if(scored){freeGoals++;recordMission('free');}};
 const start=gameNow();
 freeStatus("⚽ Top kaleye gidiyor...");
 function animate(){
   if(!freeDialog.open){freeAnimation=null;return;}
   const progress=clamp((gameNow()-start)/duration,0,1);
   drawFree(progress,shot);
   if(progress<1){freeAnimation=gameFrame(animate);return;}
   freeAnimation=null;
   freeSettle?.();
   const said=wallBlocked?"🧱 Top baraja çarptı!":postHit?"🥅 Direkten döndü!":scored?"⚽ GOL!":saved?"🧤 Kaleci kurtardı!":"Şut dışarı gitti!";
   freeStatus(said);
   announce(result,{shot:shotStory(shot,freeResults.slice(0,-1))});
   const outcome=get("freeOutcome");
   outcome.textContent=tr(wallBlocked?"🧱 BARAJ!":postHit?"🥅 DİREK!":scored?"⚽ GOOOL!":saved?"🧤 KURTARIŞ!":"❌ DIŞARI!");
   outcome.hidden=false;
   // Sonuç 2,5 saniye ekranda kalır; yalnızca sahanın üstündeki kutuda yazar.
   const resultShownAt=gameNow();
   function holdResult(){
     if(!freeDialog.open){freeAnimation=null;return;}
     drawFree(1,shot,(gameNow()-resultShownAt)/1000);
     if(gameNow()-resultShownAt<2500){
       freeAnimation=gameFrame(holdResult);
     }else{
       freeAnimation=null;
       if(freeShots<5){
         freeBusy=false;outcome.hidden=true;freeStatus(freeInvite);prepareFreeField();
         announceLast("lastFreeKick",freeResults);
       }
       else{freeBusy=false;renderFree();}
     }
   }
   freeAnimation=gameFrame(holdResult);
   if(freeShots===5)setText(get("freeStatus"),said,["Seri bitti! {0} gol attın.",freeGoals]);
 }
 freeAnimation=gameFrame(animate);
}
get("freeRestart").addEventListener("click",()=>{closeFree();startFree();});


// Spiker (K-022). Bütün anonslar buradan geçer: aynı anda en çok bir konuşma olur ve hiçbir anons kuyruğa girmez.
// Seçili dilin kayıtları varsa onlar çalınır (K-041), yoksa cihazın sesi konuşur; zamanlama ve susma kuralları ikisinde aynıdır.
// Sözler, tonlama ve ses seçimi commentary.js içindedir (K-038). Bir anons parçalar hâlinde söylenir; araya yeni olay girerse kalanı söylenmez.
const cancelGap=150,   // ms: Android, cancel() ardından hemen gelen speak() çağrısını sessizce yutabiliyor
 lateLimit=1500,       // ms: olaydan bu kadar sonra anons ve yeniden denemesi artık başlatılmaz
 followLimit=2500,     // ms: maç sonucu ve son şutun duyurusu, cihazın sesini en çok bu kadar bekler; süresi belli olan kaydın bitmesini bekler
 followGrace=500,      // ms: bu beklemeden sonra başlamak için kalan pay
 startCheck=450,       // ms: bu sürede başlamayan ve motorda görünmeyen anons bir kez daha denenir
 talkLimit=7000,       // ms: uzayan bir anonsun yeni parçası bu süreden sonra başlamaz
 wakePatience=1000;    // ms: ses hattı bu sürede açılmazsa o anonsu cihazın sesi söyler
// Tek ses düğmesi (K-023): spiker, efektler ve tribün birlikte açılır, birlikte susar. Anahtarın adı eski sürümlerden kalmadır.
let soundOn=(()=>{try{return localStorage.getItem("son-penalti-spiker")==="on";}catch{return false;}})();
// commentaryTurn: her yeni olay, dil, mod veya kapatma artırır; eski sıradaki bekleyen işler kendiliğinden geçersiz olur.
let commentaryTurn=0,commentaryTimer=null,cancelledAt=-Infinity,commentaryUnlocked=false,currentSpeech=null;
const synth="speechSynthesis" in window?window.speechSynthesis:null;
// Gizli sayfada hiçbir konuşma başlamaz: sonuç, yeniden deneme ve izin denemesi de dahil.
const recordedVoice=()=>!!window.recordings?.active(window.gameText.language);
const canSpeak=()=>soundOn&&(!!synth||recordedVoice())&&!document.hidden&&!gamePaused();
const synthBusy=()=>!!synth&&!!(synth.speaking||synth.pending);
const commentaryBusy=()=>synthBusy()||!!window.gameSounds?.talking;
const chooseCommentatorVoice=()=>window.commentator.choose(synth.getVoices(),window.gameText.language);
// Süren anonsu keser, bekleyeni siler.
function hushCommentary(){
 commentaryTurn++;clearTimeout(commentaryTimer);currentSpeech=null;
 window.gameSounds?.hush();
 if(!synthBusy())return;
 cancelledAt=performance.now();
 try{synth.cancel();}catch(error){console.warn("Spiker:",error);}
}
// Yeni şut önceki anonsu geçersiz kılar. Son şut ve son frikik şuttan önce duyurulur; burada anonsu olan yalnızca gizli korner modudur.
// iPhone konuşmaya ancak dokunma anında başlarsa izin verebilir, sonuç anonsu ise topun varışından sonra gelir. Bu yüzden
// motor boşken şutta sessiz bir konuşma denenir. İzin ancak bir konuşma gerçekten başlayınca açılmış sayılır; olmazsa sonraki şutta yeniden denenir.
function newShotCommentary(event=null){
 hushCommentary();
 if(event)commentary(event);
 if(!synth||!canSpeak()||commentaryUnlocked||commentaryBusy()||performance.now()<cancelledAt+cancelGap)return;
 attemptSpeech(()=>{
  const silent=currentSpeech=new SpeechSynthesisUtterance("");
  silent.volume=0;silent.lang=window.gameText.language;
  silent.onstart=silent.onend=()=>{commentaryUnlocked=true;};
  synth.speak(silent);
 });
}
// deadline: olayın mutlak son tarihi. Zamanlayıcı geç çalışsa da (arka plandaki sekme) eski olay konuşmaz.
// parts: anonsun parçaları. index: sıradaki parça; ilki kaybolursa bir kez yeniden denenir, ötekilerde anons orada biter.
function speakPart(event,parts,index,turn,deadline,retry){
 if(turn!==commentaryTurn||performance.now()>deadline||!canSpeak())return;
 // Bu dilde ses yoksa veya tarayıcı sesleri henüz bildirmediyse susar; kaçan anons sonradan söylenmez.
 const voice=chooseCommentatorVoice();
 if(!voice)return;
 const speech=currentSpeech=new SpeechSynthesisUtterance(parts[index]),{breath,...style}=window.commentator.voiceOf(event,parts[index],index,parts.length);
 // Android dili tr_TR biçiminde bildirebilir; motor tanımadığı etikette varsayılan dile düşebilir.
 speech.lang=voice.lang.replace("_","-");speech.voice=voice;
 Object.assign(speech,style,{part:index,parts:parts.length});
 let seen=false;
 speech.onstart=()=>{seen=commentaryUnlocked=true;window.gameSounds?.duck(2.2);}; // tribün, spiker konuşurken kısılır
 speech.onend=()=>{
  seen=commentaryUnlocked=true;
  if(turn!==commentaryTurn||index+1>=parts.length)return;
  clearTimeout(commentaryTimer);
  commentaryTimer=setTimeout(()=>{if(!commentaryBusy())attemptSpeech(()=>speakPart(event,parts,index+1,turn,index?deadline:deadline+talkLimit,true));},breath);
 };
 speech.onerror=({error}={})=>{seen=true;if(!["interrupted","canceled"].includes(error))console.warn("Spiker seslendirme hatası:",error);};
 if(synth.paused)synth.resume();
 synth.speak(speech);
 if(!retry)commentaryTimer=setTimeout(()=>{if(!seen&&!commentaryBusy())attemptSpeech(()=>speakPart(event,parts,index,turn,deadline,true));},startCheck);
}
// Kayıttan konuşur. Kayıt son tarihe kadar inmediyse bu anons atlanır, sonradan çalmaz.
// Kayıtlar hiç kullanılamıyorsa (ses hattı açılmadı, dosyalar inmiyor veya çözülemiyor) useDevice aynı anonsu cihazın sesine bir kez verir.
// Kayıtlı spiker bu dilde bir kez çalıştıysa araya cihazın sesi girmez; söylenemeyen anons atlanır.
async function playRecorded(lines,turn,deadline,useDevice){
 const {recordings,gameSounds}=window,language=window.gameText.language;
 const coming=recordings.take(language,lines.map(([line,values])=>recordings.clipOf(line,values)));
 const late=()=>turn!==commentaryTurn||performance.now()>deadline||!canSpeak();
 const awake=await Promise.race([gameSounds.wake(),new Promise(done=>setTimeout(()=>done(false),wakePatience))]);
 if(!awake){if(!recordings.proven(language))useDevice();return;}
 const names=await coming;
 if(late())return;
 const clips=names&&await recordings.decoded(language,names,gameSounds.decode);
 if(clips){if(!late())attemptSpeech(()=>gameSounds.say(clips));}
 else if(!recordedVoice())useDevice();
}
const attemptSpeech=speak=>{try{speak();}catch(error){console.warn("Spiker:",error);}};
// follow: süren anons bitince konuşur. Diğer olaylar süren anonsu keser.
function commentary(event,{args=[],shot=null,follow=false}={}){
 if(!canSpeak())return;
 if(follow){commentaryTurn++;clearTimeout(commentaryTimer);window.gameSounds?.finishClip();}else hushCommentary();
 const turn=commentaryTurn,born=performance.now(),patience=Math.max(followLimit,(window.gameSounds?.left??0)*1000+100),deadline=born+(follow?patience+followGrace:lateLimit);
 let lines=null,device=false; // sözler bir kez seçilir; yedeğe geçen anons aynı sözü söyler
 const attempt=()=>{
  const now=performance.now(),gap=cancelledAt+cancelGap-now;
  if(turn!==commentaryTurn||now>deadline||!canSpeak())return;
  if(!commentaryBusy()&&gap<=0){
   lines??=window.commentator.compose(event,args,shot);
   if(!device&&recordedVoice()){playRecorded(lines,turn,deadline,()=>{device=true;attempt();});return;}
   if(!synth)return;
   const parts=lines.flatMap(([line,values])=>window.commentator.split(tr(line,...values)));
   attemptSpeech(()=>speakPart(event,parts,0,turn,deadline,false));return;
  }
  if(follow&&now-born>=patience){
   follow=false;
   if(synthBusy()){cancelledAt=now;attemptSpeech(()=>synth.cancel());}else window.gameSounds?.hush();
  }
  commentaryTimer=setTimeout(attempt,Math.max(50,gap));
 };
 attempt();
}
// Serinin son şutu, top oyuncudayken duyurulur: şut anında söylenseydi sonuç anonsu onu hemen keserdi (K-042).
// Son sonuç seri golüyse (3 ve üstü) "dörtte dört" gibi yorumu sürer, duyuru onun yerini almaz; son şutu ekrandaki şerit söyler.
function announceLast(event,taken){if(taken.length===maxShots-1&&goalsInRow(taken)<3)commentary(event,{follow:true});}
synth?.getVoices(); // tarayıcı ses listesini yüklemeye başlasın
// --- Ses merkezi: oyun yalnızca buradaki dört işlevi çağırır ---
const eventSounds={
 matchStart:["whistle"],cupStart:["whistle"],
 goal:["net","cheer"],header:["net","cheer"],volley:["net","cheer"],ownSave:["cheer"],robotMiss:["cheer"],
 save:["groan"],miss:["groan"],post:["groan"],wall:["groan"],mishit:["groan"],robotGoal:["net","groan"],
 champion:["fullTime","cheer"],advanced:["fullTime","cheer"],matchWon:["fullTime","cheer"],
 eliminated:["fullTime"],replay:["fullTime"],matchDrawn:["fullTime"],matchLost:["fullTime"]
};
const playSound=(name,options)=>window.gameSounds?.play(name,options);
// Spikerin yorumu için şutun özeti: gücü, gittiği yer ve bu golle kaç gol üst üste geldiği. earlier: aynı serinin önceki sonuçları
function shotStory({power,ends},earlier) {
 let streak=1;
 for(let i=earlier.length-1;i>=0&&earlier[i]==="goal";i--)streak++;
 return {tier:fx.powerTier(power),x:ends.x,y:ends.y,goal,streak};
}
// Kesinleşen olay: efektleri ve spiker anonsu.
function announce(event,options) {
 eventSounds[event]?.forEach(name=>playSound(name,name==="net"?{level:mix(.45,1.3,lastForce),rate:mix(1.25,.85,lastForce)}:{}));
 commentary(event,options);
}
// Şut anı: vuruş sesi güçle sertleşir; önceki anons kesilir.
let lastForce=.6; // ağın sesi de şutun gücündedir (K-036)
function shotTaken(shotPower,event=null) {
 lastForce=force(shotPower);
 playSound("kick",{level:mix(.35,1,lastForce),rate:mix(1.3,.82,lastForce)});
 newShotCommentary(event);
}
// Mod değişimi: süren anons ve efektler biter, tribün uğultusu kalır.
function quiet(){hushCommentary();window.gameSounds?.silence();}
// Moddan çıkınca susar. close olayı geç gelir ve o arada başka mod açılırsa yenisinin sesine dokunmaz.
function quietMode(){if(!(matchOpen&&matchDialog.open||freeOpen&&freeDialog.open||cornerDialog.open))quiet();}
function syncSoundButtons(){
 const label=tr(soundOn?"🔊 Ses Açık":"🔇 Ses Kapalı");
 for(const id of ["soundToggle","matchSoundToggle","freeSoundToggle"]){
  const button=get(id);
  button.setAttribute("aria-pressed",String(soundOn));
  // Pencerelerde ve dar yatay ekranda yalnızca simge görünür (K-028); adı hep etikettedir.
  const [icon]=label.split(" "),text=document.createElement("span");
  text.className="sound-text";text.textContent=label.slice(icon.length);
  button.setAttribute("aria-label",label);
  button.replaceChildren(icon,...(id==="soundToggle"?[text]:[]));
 }
}
// Ses açıkken seçili dilin spiker kayıtları arka planda iner; ses kapalıyken hiçbiri istenmez.
function loadCommentator(){if(soundOn)window.recordings?.prepare(window.gameText.language);else window.recordings?.pause();}
function toggleSound(){
 soundOn=!soundOn;
 try{localStorage.setItem("son-penalti-spiker",soundOn?"on":"off");}catch{}
 syncSoundButtons();
 window.gameSounds?.setOn(soundOn);
 loadCommentator();
 if(!soundOn){hushCommentary();return;}
 window.gameSounds?.wake();
 commentary(matchDialog.open?(matchState.cup?"cupReady":"matchReady"):freeDialog.open?"matchReady":"welcome");
}
for(const id of ["soundToggle","matchSoundToggle","freeSoundToggle"])get(id).addEventListener("click",toggleSound);
window.gameSounds?.setOn(soundOn);loadCommentator();
// Tarayıcı sesi ancak dokunmayla açar; tercih açıksa ilk dokunma tribünü başlatır, telefon sesi keserse sonraki dokunma sürdürür.
for(const type of ["pointerup","click","keydown"])window.addEventListener(type,()=>{if(soundOn)window.gameSounds?.wake();},{capture:true,passive:true});
syncSoundButtons();

// Corner mode: cross to a central attacker, then choose a header or volley.
const cornerDialog=get("cornerDialog"),cornerCanvas=get("cornerField"),cc=cornerCanvas.getContext("2d");
const cornerOrigin={x:85,y:440},attacker={x:410,y:327};
let cornerShots=0,cornerGoals=0,cornerAim={x:410,y:188},cornerPower=68;
let cornerPhase="ready",cornerFrame=null,cornerCross=null,cornerAction=null;
let cornerHeld=null;
const cornerHead=get("cornerHead"),cornerVolley=get("cornerVolley"),cornerKick=get("cornerKick");
function cornerStatus(message){
 get("cornerScore").textContent=tr("Gol: {0} / {1} · Kalan: {2}",cornerGoals,cornerShots,5-cornerShots);
 get("cornerStatus").textContent=tr(message);
}
function cornerButtons(){
 cornerKick.disabled=cornerPhase!=="ready";
 const available=cornerPhase==="cross";
 cornerHead.hidden=false;cornerVolley.hidden=false;
 cornerHead.disabled=!available;cornerVolley.disabled=!available;
}
function drawCornerPlayer(action="",progress=0){
 const x=attacker.x,y=attacker.y;
 const p=clamp(progress,0,1),kick=Math.sin(Math.PI*p);
 const jump=action==="header"?kick*18:0;
 const legLift=action==="volley"?kick*32:0;
 const c=cc;
 c.save();c.translate(x,y);c.scale(1.65,1.65);
 c.lineCap="round";c.lineJoin="round";
 // Grounding shadow, softened to keep the character readable on mobile.
 c.save();c.globalAlpha=.32;c.fillStyle="#07121b";c.beginPath();c.ellipse(0,50,33-jump*.35,9-jump*.08,0,0,Math.PI*2);c.fill();c.restore();
 c.translate(0,-jump);
 // Legs, socks and studded football boots.
 function limb(points,width,color,edge="#15222c"){
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.strokeStyle=edge;c.lineWidth=width+3;c.stroke();
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
 }
 limb([-8,11,-12,27,-17,43],11,"#263f74");
 limb([8,11,14,27,18+legLift*.8,43-legLift],11,"#263f74");
 limb([-15,36,-17,44],8,"#f5f5f4");
 limb([16+legLift*.7,35-legLift,18+legLift*.8,43-legLift],8,"#f5f5f4");
 limb([-17,44,-24,46],8,"#f0bb33","#111d25");
 limb([18+legLift*.8,43-legLift,27+legLift*.8,45-legLift],8,"#f0bb33","#111d25");
 // Arms and skin, shaded separately from the jersey.
 limb([-14,-22,-23,-8,-26,6],9,"#c98a62");
 limb([14,-22,23,-9,26,-1-(action==="header"?kick*24:0)],9,"#c98a62");
 c.fillStyle="#f2c19c";
 for(const hand of [[-26,6],[26,-1-(action==="header"?kick*24:0)]]){
  c.beginPath();c.arc(hand[0],hand[1],5,0,Math.PI*2);c.fill();
 }
 // Shirt silhouette with cloth highlights, side seams and number.
 const shirt=c.createLinearGradient(-17,-29,17,13);
 shirt.addColorStop(0,"#ffffff");shirt.addColorStop(.55,"#e6f0fa");shirt.addColorStop(1,"#9db7ce");
 c.beginPath();c.moveTo(-13,-30);c.lineTo(13,-30);c.lineTo(17,-16);c.lineTo(11,13);c.lineTo(-11,13);c.lineTo(-17,-16);c.closePath();
 c.fillStyle=shirt;c.fill();c.strokeStyle="#23354b";c.lineWidth=2.5;c.stroke();
 c.fillStyle="#1d477a";c.fillRect(-11,7,22,6);
 c.strokeStyle="#2c6aa2";c.lineWidth=2.5;
 c.beginPath();c.moveTo(-13,-28);c.lineTo(-15,-16);c.moveTo(13,-28);c.lineTo(15,-16);c.stroke();
 c.font="900 19px system-ui";c.textAlign="center";c.textBaseline="middle";
 c.lineWidth=1.5;c.strokeStyle="#ffffff";c.strokeText("9",0,-8);
 c.fillStyle="#183c69";c.fillText("9",0,-8);
 // Neck, head, ears, face and sculpted hairstyle.
 c.fillStyle="#c98a62";c.fillRect(-5,-34,10,9);
 const skin=c.createLinearGradient(-13,-57,12,-35);
 skin.addColorStop(0,"#f3c8a4");skin.addColorStop(1,"#b97954");
 c.fillStyle=skin;c.beginPath();c.ellipse(0,-45,12.5,15,0,0,Math.PI*2);c.fill();
 c.fillStyle="#d69b76";c.beginPath();c.arc(-12,-44,3.4,0,Math.PI*2);c.arc(12,-44,3.4,0,Math.PI*2);c.fill();
 c.fillStyle="#17202a";c.beginPath();c.moveTo(-12,-49);c.quadraticCurveTo(-14,-64,1,-61);c.quadraticCurveTo(14,-61,13,-48);c.lineTo(9,-53);c.lineTo(4,-51);c.lineTo(-3,-55);c.lineTo(-11,-50);c.closePath();c.fill();
 c.fillStyle="#23313c";c.beginPath();c.arc(-4,-44,1.4,0,Math.PI*2);c.arc(5,-44,1.4,0,Math.PI*2);c.fill();
 c.strokeStyle="#9a573e";c.lineWidth=1.3;c.beginPath();c.moveTo(-3,-37);c.quadraticCurveTo(1,-35,5,-38);c.stroke();
 // Jersey sheen and a tiny badge.
 c.fillStyle="#e0ac37";c.beginPath();c.arc(9,-23,3,0,Math.PI*2);c.fill();
 c.restore();
}
function drawCorner(now=gameNow()){
 cc.save();
 const cameraT=cornerPhase==="cross"?clamp((now-cornerCross.begin)/cornerCross.duration,0,1):cornerPhase==="ready"?0:1;
 const cameraBlend=smooth(clamp(cameraT/.78,0,1));
 const cameraZoom=mix(1.12,0.86,smooth(clamp((cameraT-.48)/.35,0,1)));
 const followX=mix(cornerOrigin.x,410,cameraT)+Math.sin(Math.PI*cameraT)*95; const followY=mix(cornerOrigin.y,284,cameraT)-Math.sin(Math.PI*cameraT)*(80+cornerPower*.3); const wide=smooth(clamp((cameraT-.55)/.3,0,1)); const cameraX=mix(clamp(followX,350,470),410,wide),cameraY=mix(clamp(followY,220,290),255,wide);
 cc.fillStyle="#193d29";cc.fillRect(0,0,W,H);
 cc.translate(W/2,H/2);cc.scale(cameraZoom,cameraZoom);cc.translate(-cameraX,-cameraY);
 cc.drawImage(background,0,0,W,H);
 cc.save();cc.strokeStyle="#fff";cc.lineWidth=3;cc.beginPath();cc.moveTo(70,365);cc.lineTo(70,445);cc.lineTo(220,445);cc.moveTo(70,403);cc.arc(70,445,42,-Math.PI/2,0);cc.stroke();cc.fillStyle="#f4d34b";cc.fillRect(67,385,4,60);polygon(cc,[[71,385],[98,395],[71,405]],"#e84949");cc.restore();
 const flight=cornerPhase==="cross"&&cornerCross;
 const strike=cornerPhase==="strike"&&cornerAction;
 const keeperX=strike?mix(410,cornerAction.keeperX,smooth(clamp((cornerAction.t-.15)/.85,0,1))):410+Math.sin(now/600)*30;
 drawKeeper(keeperX,241,strike?clamp((cornerAction.keeperX-410)/100,-1,1):0,now/1000,cc);
 cc.save();cc.translate(cornerOrigin.x-22,cornerOrigin.y-18);cc.scale(.58,.58);cc.translate(-attacker.x,-attacker.y);drawCornerPlayer(flight?"volley":"",flight?clamp((now-cornerCross.begin)/260,0,1):0);cc.restore();
 cc.save();cc.translate(attacker.x,attacker.y);cc.scale(.58,.58);cc.translate(-attacker.x,-attacker.y);drawCornerPlayer(strike?cornerAction.type:"",strike?cornerAction.t:0);cc.restore();
 cc.save();cc.font="900 24px system-ui";cc.textAlign="center";cc.lineWidth=5;
 cc.strokeStyle="#0c2025";cc.fillStyle="#faffb3";
 cc.strokeText("OYUNCU",attacker.x,attacker.y+55);
 cc.fillText(tr("OYUNCU"),attacker.x,attacker.y+55);cc.restore();
 let bx=cornerOrigin.x,by=cornerOrigin.y,r=12;
 if(flight){
  const t=clamp((now-cornerCross.begin)/cornerCross.duration,0,1);
  bx=mix(cornerOrigin.x,410,t)+Math.sin(Math.PI*t)*95;
  by=mix(cornerOrigin.y,284,t)-Math.sin(Math.PI*t)*(80+cornerPower*.3);
  r=mix(12,9,t);
 }else if(cornerPhase==="miss"){const t=clamp((now-cornerCross.missStart)/450,0,1);bx=attacker.x+190*t;by=attacker.y-43+95*t;r=12;
 }else if(strike){
  const t=cornerAction.t;
  bx=mix(attacker.x,cornerAction.x,t);
  by=mix(attacker.y-(cornerAction.type==="header"?58:7),cornerAction.y,t)-Math.sin(Math.PI*t)*(cornerAction.type==="header"?24:35);
  if(cornerAction.post&&t>.83){const d=(t-.83)/.17;bx+=(cornerAction.x<410?95:-95)*d;by+=100*d*d;}
  r=mix(13,7,t);
 }else if(cornerPhase==="ready"){
  cc.save();cc.strokeStyle="#ffed6d";cc.lineWidth=3;cc.beginPath();cc.arc(cornerAim.x,cornerAim.y,19,0,Math.PI*2);cc.stroke();
  cc.beginPath();cc.moveTo(cornerAim.x-25,cornerAim.y);cc.lineTo(cornerAim.x+25,cornerAim.y);cc.moveTo(cornerAim.x,cornerAim.y-25);cc.lineTo(cornerAim.x,cornerAim.y+25);cc.stroke();cc.restore();
 }else if(cornerPhase==="receive"){bx=attacker.x;by=attacker.y-43;r=12;}
 if(flight){cc.save();cc.strokeStyle="#ffed6d";cc.lineWidth=3;cc.beginPath();cc.arc(cornerAim.x,cornerAim.y,19,0,Math.PI*2);cc.moveTo(cornerAim.x-25,cornerAim.y);cc.lineTo(cornerAim.x+25,cornerAim.y);cc.moveTo(cornerAim.x,cornerAim.y-25);cc.lineTo(cornerAim.x,cornerAim.y+25);cc.stroke();cc.restore();}
 drawBall(cc,bx,by,r,now/75,balls.get(profile.selected)||balls.get("classic"));
 cc.restore();
 if(cornerShots===4&&cornerPhase!=="done"){
  cc.save();cc.fillStyle="#fff0a8";cc.font="bold 26px system-ui";cc.textAlign="center";cc.fillText(tr("🔥 KRİTİK SON KORNER"),410,50);cc.restore();
 }
 if(cornerPhase==="result"||cornerPhase==="done"){
  const label=tr(cornerAction?.label||"");
  cc.save();cc.font="900 53px system-ui";cc.textAlign="center";cc.lineWidth=8;cc.strokeStyle="#12221d";cc.fillStyle="#fff5a1";cc.strokeText(label,410,260);cc.fillText(label,410,260);cc.restore();
 }
}
function stopCornerFrame(){if(cornerFrame!==null){cancelGameFrame(cornerFrame);cornerFrame=null;}}
function startCorner(){
 stopCornerFrame();cornerShots=0;cornerGoals=0;cornerAim={x:410,y:188};
 cornerPhase="ready";cornerCross=null;cornerAction=null;cornerHeld=null;attacker.x=410;attacker.y=327;
 get("cornerOutcome").hidden=true;cornerButtons();
 cornerStatus("Orta aç, top gelene kadar Kafa veya Vole tuşuna bir kez bas!");
 if(!cornerDialog.open)cornerDialog.showModal();
 drawCorner();
}
get("openCorner").addEventListener("click",startCorner);
get("cornerRestart").addEventListener("click",()=>{cornerDialog.close();startCorner();});
cornerDialog.addEventListener("close",()=>{if(cornerDialog.open)return;quiet();stopCornerFrame();cornerPhase="ready";cornerHeld=null;});
get("cornerPower").addEventListener("input",event=>{
 cornerPower=Number(event.target.value);get("cornerPowerText").textContent=tr("%{0}",cornerPower);
});
cornerCanvas.addEventListener("pointerdown",event=>{
 if(cornerPhase!=="ready")return;
 const rect=cornerCanvas.getBoundingClientRect(),scale=Math.min(rect.width/W,rect.height/H);
 const left=(rect.width-W*scale)/2,top=(rect.height-H*scale)/2;
 cornerAim={x:clamp(((event.clientX-rect.left-left)/scale-W/2)/1.12+350,goal.left-15,goal.right+15),
 y:clamp(((event.clientY-rect.top-top)/scale-H/2)/1.12+290,goal.top-15,goal.bottom+15)};
 drawCorner();
});
cornerKick.addEventListener("click",()=>{
 if(cornerPhase!=="ready")return;
 attacker.x=410;attacker.y=327;cornerHeld=null;cornerPhase="cross";cornerButtons();get("cornerOutcome").hidden=true;
 shotTaken(cornerPower,cornerShots===4?"lastCorner":null);
 cornerStatus("🚩 Orta geliyor! Kafa veya Vole tuşuna bir kez bas.");
 cornerCross={begin:gameNow(),duration:mix(4200,3500,(cornerPower-20)/80)};
 function crossFrame(now){
  if(!cornerDialog.open){cornerFrame=null;return;}
  cornerAim.x=clamp(cornerAim.x+joyX*3,goal.left+8,goal.right-8);cornerAim.y=clamp(cornerAim.y+joyY*3,goal.top+8,goal.bottom-8);
  cornerButtons();
  if(now-cornerCross.begin>=cornerCross.duration*.55)cornerStatus("Top yaklaşıyor! KAFA veya VOLE tuşuna bir kez bas.");
  drawCorner(now);
  if(cornerPhase!=="cross"){cornerFrame=null;return;}
  if(now-cornerCross.begin>=cornerCross.duration){
   cornerFrame=null;cornerPhase="receive";
   if(cornerHeld){const type=cornerHeld;cornerHeld=null;cornerFinish(type);}else{
    cornerPhase="miss";cornerButtons();cornerStatus("Top oyuncuyu geçti!");
    const start=now;function missFrame(t){if(!cornerDialog.open||cornerPhase!=="miss")return;drawCorner(t);if(t-start<450){cornerFrame=gameFrame(missFrame);}else{cornerFrame=null;cornerAction={label:"ISKALADIN!"};announce("mishit");finishCorner(false,"ISKALADIN!");}}cornerCross.missStart=start;cornerFrame=gameFrame(missFrame);
   }
  }else cornerFrame=gameFrame(crossFrame);
 }
 cornerFrame=gameFrame(crossFrame);
});
function finishCorner(scored,message){
 cornerShots++;if(scored){cornerGoals++;recordMission('corner');}
 const endOfSeries=cornerShots>=5;
 const cornerReward=endOfSeries&&cornerGoals>=4?20:0;
 if(cornerReward)updateProfile(current=>({...current,gold:current.gold+cornerReward}));
 cornerStatus(message);
 if(endOfSeries)get("cornerStatus").textContent+=" "+tr(cornerReward?"Seri tamamlandı! +20 altın kazandın!":"Seri tamamlandı!");
 get("cornerOutcome").textContent=tr(cornerReward?"🏆 4+ gol! +20 ALTIN":(cornerAction?.label||message));
 get("cornerOutcome").hidden=false;
 cornerPhase=endOfSeries?"done":"result";cornerButtons();drawCorner();
 const currentShots=cornerShots;
 gameTimer(()=>{
  if(!cornerDialog.open||cornerShots!==currentShots||cornerPhase!=="result")return;
  cornerPhase="ready";cornerCross=null;cornerAction=null;
  get("cornerOutcome").hidden=true;cornerButtons();cornerStatus("Yeni orta için Korner Kullan'a bas.");drawCorner();
 },1700);
}
function cornerFinish(type){
 if(cornerPhase!=="receive")return;
 const timing=clamp((gameNow()-cornerCross.begin)/cornerCross.duration,0,1);
 stopCornerFrame();
 const accuracy=0;
 const contact=Math.hypot(attacker.x-410,attacker.y-327)<65;
 const spread=(type==="header"?61:54)+accuracy*95;
 const x=cornerAim.x+(Math.random()-.5)*spread;
 const y=cornerAim.y+(type==="header"?-9:12)+(Math.random()-.5)*spread*.65;
 const post=contact&&y>=goal.top-10&&y<=goal.bottom+8&&(Math.abs(x-goal.left)<12||Math.abs(x-goal.right)<12||Math.abs(y-goal.top)<10);
 const inside=contact&&x>goal.left+8&&x<goal.right-8&&y>goal.top+8&&y<goal.bottom-8;
 const keeperShot=makeShot({x,y},68,410,cornerShots,Math.random());
 const keeperX=keeperShot.dive;
 const saved=inside&&!post&&keeperShot.outcome==="save";
 const scored=inside&&!post&&!saved;
 cornerAction={type,x,y,post,saved,scored,keeperX,t:0,label:""};
 cornerPhase="strike";cornerButtons();
 if(contact)playSound("kick",{level:type==="header"?.5:.9});
 cornerStatus(type==="header"?"⚽ Kafa vuruşu!":"⚽ Vole vuruşu!");
 const begin=gameNow(),duration=mix(700,420,(cornerPower-20)/80);
 function strikeFrame(now){
  if(!cornerDialog.open){cornerFrame=null;return;}
  cornerAction.t=Math.min(1,(now-begin)/duration);drawCorner(now);
  if(cornerAction.t<1){cornerFrame=gameFrame(strikeFrame);return;}
  cornerFrame=null;
  cornerAction.label=!contact?"❌ ISKALADI!":post?"🥅 DİREK!":saved?"🧤 KURTARIŞ!":scored?"⚽ GOOOL!":"❌ DIŞARI!";
  announce(!contact?"mishit":post?"post":saved?"save":scored?type:"miss");
  finishCorner(scored,cornerAction.label);
 }
 cornerFrame=gameFrame(strikeFrame);
}
for(const [button,type] of [[cornerHead,"header"],[cornerVolley,"volley"]]){
 button.style.touchAction="manipulation";
 button.addEventListener("click",()=>{if(cornerPhase==="cross"&&!button.disabled){cornerHeld=type;cornerStatus("Vuruş seçildi!");}});
}
const joy=document.createElement("div");
joy.style.cssText="width:86px;height:86px;border-radius:50%;background:#344d55;border:2px solid #a8c4ca;position:relative;touch-action:none;flex-shrink:0";
joy.setAttribute("aria-label","Topun gideceği yön joystick");translatePage(joy);
const knob=document.createElement("div");knob.style.cssText="position:absolute;left:25px;top:25px;width:32px;height:32px;border-radius:50%;background:#fff;pointer-events:none";joy.append(knob);
const actions=cornerHead.parentElement;actions.style.display="flex";actions.style.alignItems="center";actions.style.gap="8px";actions.style.flexWrap="wrap";actions.style.justifyContent="center";actions.style.visibility="visible";actions.prepend(joy);cornerHead.style.flex="1 1 90px";cornerVolley.style.flex="1 1 90px";
let joyX=0,joyY=0;
function moveJoy(e){const r=joy.getBoundingClientRect();let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;const d=Math.max(28,Math.hypot(x,y));joyX=x/d;joyY=y/d;if(cornerPhase==="ready"){cornerAim.x=clamp(410+joyX*(goal.right-goal.left)/2,goal.left+8,goal.right-8);cornerAim.y=clamp((goal.top+goal.bottom)/2+joyY*(goal.bottom-goal.top)/2,goal.top+8,goal.bottom-8);drawCorner();}knob.style.transform="translate("+joyX*25+"px,"+joyY*25+"px)";}
joy.addEventListener("pointerdown",e=>{joy.setPointerCapture(e.pointerId);moveJoy(e);});joy.addEventListener("pointermove",e=>{if(joy.hasPointerCapture(e.pointerId))moveJoy(e);});for(const n of ["pointerup","pointercancel","lostpointercapture"])joy.addEventListener(n,()=>{joyX=joyY=0;knob.style.transform="";});
window.addEventListener("blur",()=>{cornerHeld=null;});

function recordMission(key){updateProfile(current=>({...current,missionStats:{...current.missionStats,[key]:(current.missionStats?.[key]||0)+1}}));}
const missionDialog=document.createElement('dialog');
missionDialog.className='missions';
missionDialog.innerHTML='<h2 id="missionTitle">📋 Görevler</h2><p>Farklı modlarda görevleri tamamla, altın kazan!</p><div id="missionRows" role="region" aria-labelledby="missionTitle" tabindex="0"></div><button id="closeMissions">Kapat</button>';
missionDialog.setAttribute('aria-labelledby','missionTitle');
document.body.append(missionDialog);translatePage(missionDialog);
// Görünen sıra: mod, sonra hedefin küçüğünden büyüğüne. Kayıt görevin missionList içindeki yerine bağlıdır, o değişmez.
// Sıra pencere açılırken kurulur; ödül alınınca gelen yeni görev aynı satırda kalır, liste kaymaz.
let missionOrder=null;
function renderMissions(){
 const rows=get('missionRows');if(!rows)return;
 const made=[];
 const focused=rows!==document.activeElement&&rows.contains(document.activeElement);
 for(const [slot,entry] of missionList.entries()){
  const main=entry.length===2,originalKey=main?'main':entry[0],originalTarget=main?entry[0]:entry[1],originalReward=main?entry[1]:entry[2],originalId=main?originalTarget:originalKey+'-'+originalTarget;
  const modes=['main','free','corner','match','cup'],nextMode=key=>modes[(modes.indexOf(key)+1+slot%4)%5];
  const rotated=(g,key)=>{const target=key==='cup'?1+g%3:key==='match'?2+(g+slot)%7:10+5*((g+slot)%9);return {g,key,target,reward:key==='cup'?target*30:key==='match'?target*6:Math.ceil(target*1.3)};};
  const replacement=(p,g,previousKey)=>{let key=nextMode(previousKey);if(key==='corner')key=nextMode(key);return {...rotated(g,key),base:missionTotal(p,key)};};
  const firstMission=p=>({...(p.missionClaimed||[]).includes(originalId)?rotated(1,nextMode(originalKey)):{g:0,key:originalKey,target:originalTarget,reward:originalReward},base:0});
  const currentSlot=p=>p.missionSlots?.[slot]||playableMission(p,firstMission(p),0);
  const active=currentSlot(profile),{key,target,reward}=active,id=active.g?'slot-'+slot+'-'+active.g:originalId;
  const progress=p=>Math.max(0,missionTotal(p,key)-active.base);
  const label=tr({main:'Ana oyunda {0} gol at',free:'Frikikte {0} gol at',corner:'Kornerde {0} gol at',match:'{0} maç kazan',cup:'{0} turnuva kazan'}[key],target);
  const count=Math.min(target,progress(profile)),claimed=(profile.missionClaimed||[]).includes(id);
  const row=document.createElement('div');row.className='mission';
  row.innerHTML='<strong>'+label+'</strong><div>'+count+' / '+target+' · 🪙 '+tr('{0} altın',reward)+'</div><progress max="'+target+'" value="'+count+'"></progress>';
  const btn=document.createElement('button');btn.textContent=tr(claimed?'Ödül alındı ✓':count>=target?'Ödülü almak için dokun':'Devam ediyor');btn.disabled=claimed||count<target;
  btn.onclick=()=>updateProfile(current=>{if(currentSlot(current).g!==active.g||progress(current)<target||(current.missionClaimed||[]).includes(id))return current;return {...current,gold:current.gold+reward,missionClaimed:[...(current.missionClaimed||[]),id],missionSlots:{...current.missionSlots,[slot]:{...current.missionSlots?.[slot],...replacement(current,active.g+1,key)}}};});
  if(!claimed&&count>=target){
 row.classList.add('ready');
 row.addEventListener('click',e=>{if(e.target!==btn&&!btn.disabled)btn.click();});
 }
 row.append(btn);row.dataset.slot=slot;made.push({slot,row,mode:modes.indexOf(key),target});
 }
 missionOrder??=[...made].sort((a,b)=>a.mode-b.mode||a.target-b.target||a.slot-b.slot).map(({slot})=>slot);
 rows.replaceChildren(...missionOrder.map(slot=>made[slot].row));
 if(focused)focusMissions(); // basılan düğme yenilendi; klavye pencerede kalsın
}
// Yalnızca liste kayar; başlık ve "Kapat" hep ekrandadır. Odak listede durur, ok tuşları onu kaydırır (P1-6).
function focusMissions(){get('missionRows').focus({preventScroll:true});}
get('openMissions').onclick=()=>{missionOrder=null;renderMissions();missionDialog.showModal();focusMissions();get('missionRows').scrollTop=0;};
get('closeMissions').onclick=()=>missionDialog.close();

function showBoxReward(items){
 const dialog=document.createElement("dialog");
 dialog.id="boxReward";dialog.setAttribute("aria-label",tr("Yeni ürün"));
 Object.assign(dialog.style,{position:"fixed",inset:"0",margin:"0",width:"100%",height:"100%",maxWidth:"none",maxHeight:"none",border:"0",padding:"0",color:"#fff",boxSizing:"border-box"});
 const panel=document.createElement("div");
 Object.assign(panel.style,{display:"flex",height:"100%",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"14px",textAlign:"center"});
 dialog.append(panel);document.body.append(dialog);
 let index=0;
 function draw(){
 const [key,id,map,preview]=items[index],skin=map.get(id);
 const title=document.createElement("h2");title.textContent=tr(key==="owned"?"Yeni Top":key==="ownedShirts"?"Yeni Forma":"Yeni Stadyum");
 const canvas=productCanvas(2.5);paintProduct(canvas,preview,skin);
 const name=document.createElement("p");name.textContent=tr(skin.name);
 const button=document.createElement("button");button.type="button";button.textContent=tr(index+1<items.length?"Devam etmek için dokun":"Oyuna dönmek için dokun");
 button.className="match-kick";Object.assign(button.style,{width:"auto",padding:"0 18px"});
 panel.replaceChildren(title,canvas,name,button);
 }
 function finish(){dialog.close();dialog.remove();const shop=get("shop");if(shop.open)shop.close();}
 dialog.addEventListener("click",()=>{index++;if(index<items.length)draw();else finish();});
 dialog.addEventListener("cancel",e=>{e.preventDefault();finish();});
 draw();dialog.showModal();
}

// Koleksiyon (K-011): sıradaki ürünler adı, resmi ve fiyatıyla satılır. Sıra sabittir, rastgelelik yoktur.
// Ürün anahtarlarındaki "box-" eski kayıtlardan kalmadır; değişirse oyuncular ürünlerini kaybeder.
function renderBoxes(){
 shopItems.replaceChildren();
 for(const box of [{cost:100},{cost:200}]){
 const nextSet=p=>{
 let i=box.cost===100&&p.owned.includes("box-emerald")?1:box.cost===200&&p.ownedShirts.includes("box-royal")&&p.ownedStadiums.includes("box-aurora")?1:0;
 if(box.cost===100){while(p.owned.includes("box-ball-"+i)||p.owned.includes("box-auto-ball-"+i))i++;return [["owned",ensureExtraModel("ball",i,true),balls,previewBall]];}
 while((p.ownedShirts.includes("box-shirt-"+i)&&p.ownedStadiums.includes("box-stadium-"+i))||(p.ownedShirts.includes("box-auto-shirt-"+i)&&p.ownedStadiums.includes("box-auto-stadium-"+i)))i++;
 return [["ownedShirts",ensureExtraModel("shirt",i,true),shirts,previewShirt],["ownedStadiums",ensureExtraModel("stadium",i,true),stadiums,previewStadium]];
 };
 const items=nextSet(profile);
 const fresh=items.filter(([key,id])=>!profile[key].includes(id)); // eski bir kayıtta ikiliden biri zaten alınmış olabilir
 const card=document.createElement("article");card.className="shop-card next-item";
 const info=document.createElement("p");info.textContent=tr(items.length>1?"Sıradaki forma ve stadyum":"Sıradaki top");
 // Alımdan önce görünen ürün, alınacak ürünün kendisidir (K-011).
 const previews=document.createElement("div");previews.className="previews";
 for(const [,id,map,preview] of fresh){
  const figure=document.createElement("div"),canvas=productCanvas(1.5),name=document.createElement("h3");
  paintProduct(canvas,preview,map.get(id));
  name.textContent=tr(map.get(id).name);
  figure.append(canvas,name);previews.append(figure);
 }
 card.append(info,previews);
 const b=document.createElement("button");b.type="button";b.textContent=tr("{0} altın · Satın al",box.cost);b.disabled=profile.gold<box.cost;
 b.setAttribute("aria-label",[...fresh.map(([,id,map])=>tr(map.get(id).name)),b.textContent].join(" · "));
 b.onclick=()=>updateProfile(p=>{const set=nextSet(p);if(set.map(x=>x[1]).join()!==items.map(x=>x[1]).join()||p.gold<box.cost)return p;const next={...p,gold:p.gold-box.cost};for(const [key,id] of set)next[key]=[...new Set([...p[key],id])];setText(shopNote,"Koleksiyonuna eklendi:",[set.length>1?"{0} + {1}":"{0}",...set.map(([key,id,map])=>map.get(id).name)]);const added=set.filter(([key,id])=>!p[key].includes(id));if(added.length)queueMicrotask(()=>showBoxReward(added));return next;});
 card.append(b);shopItems.append(card);
 }
}

// Duraklatma (K-031). Sekme gizlenince kendiliğinden durur, dönünce sürer. Ana ekranda Escape duraklatma penceresini açar;
// maç ve frikikte Escape eskisi gibi moddan çıkar (K-026, K-027).
const pauseDialog=get("pauseDialog");
const syncHidden=()=>document.hidden?pauseGame("hidden"):resumeGame("hidden");
document.addEventListener("visibilitychange",syncHidden);
window.addEventListener("pagehide",()=>{pauseGame("away");saveCup();}); // son nişan ve güç de saklanır
window.addEventListener("pageshow",()=>{resumeGame("away");syncHidden();});
window.addEventListener("keydown",event=>{
 if(event.key!=="Escape"||event.repeat||event.defaultPrevented||pageCovered())return;
 event.preventDefault();
 pauseDialog.showModal();
 pauseGame("player");
});
pauseDialog.addEventListener("close",()=>{if(!pauseDialog.open)resumeGame("player");});
get("resumeGame").addEventListener("click",()=>{pauseDialog.close();resumeGame("player");});
for(const type of ["pointerdown","keydown"])window.addEventListener(type,()=>{playerActed=true;},{capture:true,passive:true});
syncHidden();

// Dil düğmesi ana ekrandadır ve seçili dilin kısaltmasını gösterir. Pencere yalnızca eksiksiz dilleri kendi adlarıyla sıralar (K-009, K-018).
const languageDialog=get("languageDialog"),languageButtons=new Map();
for(const [code,name] of Object.entries(window.gameText.names)){
 const button=document.createElement("button");
 button.type="button";button.lang=code;button.dataset.language=code;button.textContent=name;
 button.onclick=()=>{
  languageDialog.close();
  hushCommentary();
  window.gameText.setLanguage(code);
  loadCommentator();
  renderLanguage();
 };
 languageButtons.set(code,button);get("languageList").append(button);
}
function syncLanguageButtons(){
 const {language,names}=window.gameText;
 get("languageCode").textContent=language.toUpperCase();
 // Bilmediği bir dilde açılan oyuncu da düğmeyi bulsun diye etikette İngilizcesi de vardır.
 get("languageToggle").setAttribute("aria-label",tr("Dil")+(language==="en"?"":" / Language")+": "+names[language]);
 for(const [code,button] of languageButtons)button.setAttribute("aria-pressed",code===language);
}
// Pencereler açılırken yeniden yazılır; burada ana ekran ve sabit parçalar yenilenir.
function renderLanguage(){
 get("cornerPowerText").textContent=tr("%{0}",cornerPower);
 syncLanguageButtons();renderBoard();renderFree();renderShop();renderMissions();syncSoundButtons();draw();
}
get("languageToggle").addEventListener("click",()=>{
 languageDialog.showModal();
 languageButtons.get(window.gameText.language).focus();
});
renderLanguage();
loadCup();
