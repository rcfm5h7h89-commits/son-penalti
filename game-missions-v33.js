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
  ["classic",{name:"Klasik Stadyum",price:0,sky:"#0a2024",skyEnd:"#385d53",stand:"#203b3a",crowd:"#142c2c",turf:"#387954",turfEnd:"#173d2a"}],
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
  return {x,y,inside:x>=0&&x<=W&&y>=0&&y<=H};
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
// Stadyum yalnızca seçim değişince veya daha yüksek çözünürlük gerekince çizilir (P1-10).
let builtStadium=null,stadiumDetail=1;
function updateStadium(detail=1) {
  if(builtStadium===activeStadium&&detail<=stadiumDetail)return;
  stadiumDetail=Math.max(stadiumDetail,detail);
  background.width=Math.round(W*stadiumDetail);background.height=Math.round(H*stadiumDetail);
  background.getContext("2d").setTransform(stadiumDetail,0,0,stadiumDetail,0,0);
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

function buildStadium() {
  const g=background.getContext("2d");
  // Stadium-wide ambient illumination, built once rather than each frame.
  g.imageSmoothingEnabled=true;
  const sky=g.createLinearGradient(0,0,0,280);
  sky.addColorStop(0,activeStadium.sky);sky.addColorStop(1,activeStadium.skyEnd);
  g.fillStyle=sky;g.fillRect(0,0,W,H);
  for(const x of [80,740]) {
    const glow=g.createRadialGradient(x,50,6,x,50,155);
    glow.addColorStop(0,"#e8ffce9e");glow.addColorStop(1,"#dfffbb00");
    g.fillStyle=glow;g.fillRect(x-155,0,310,205);
    polygon(g,[[x,62],[x,150]],null,"#405d55",5);
    g.fillStyle="#73897b";g.fillRect(x-34,35,68,22);
    for(let i=0;i<8;i++) {
      g.fillStyle="#edfbe0";g.fillRect(x-30+i*8,39,5,5);g.fillRect(x-30+i*8,48,5,5);
    }
  }
  // Broadcast floodlight beams and layered atmospheric depth, cached on the stadium canvas.
  g.save();
  for(const x of [80,740]){
    const beam=g.createLinearGradient(x,42,410,345);
    beam.addColorStop(0,"#f2ffe330");beam.addColorStop(.45,"#d9ffe50d");beam.addColorStop(1,"#d9ffe500");
    g.fillStyle=beam;
    g.beginPath();g.moveTo(x-32,60);g.lineTo(x+32,60);
    g.lineTo(x===80?490:330,410);g.lineTo(x===80?-50:870,410);
    g.closePath();g.fill();
  }
  const atmosphere=g.createLinearGradient(0,85,0,245);
  atmosphere.addColorStop(0,"#ffffff00");atmosphere.addColorStop(.62,"#d9fff40a");atmosphere.addColorStop(1,"#b7e8d81d");
  g.fillStyle=atmosphere;g.fillRect(0,85,W,160);
  g.restore();
  polygon(g,[[0,99],[146,123],[302,136],[500,136],[682,121],[820,97],[820,239],[0,239]],activeStadium.stand,"#50706a",3);
  polygon(g,[[0,141],[167,152],[330,158],[490,158],[665,153],[820,138],[820,219],[0,219]],activeStadium.crowd);
  let seed=150;
  const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const palette=["#79a698","#335f56","#ddd77b","#9c7664","#52746d","#bcc1a8"];
  for(let i=0;i<1500;i++) {
    const x=rand()*W, y=129+rand()*80+(1-Math.abs((x-410)/410))*17;
    const size=.6+rand()*1.7;
    ellipse(g,x,y,size,size*.63,palette[Math.floor(rand()*palette.length)]);
  }
  for(const y of [160,191,219]) polygon(g,[[0,y-14],[410,y],[W,y-14]],null,"#294744",3);
  // Stadium atmosphere: upper-tier seating, illuminated ribbon boards and depth haze.
  const haze=g.createLinearGradient(0,95,0,250);
  haze.addColorStop(0,"#ffffff00");haze.addColorStop(.75,"#b7e3d012");haze.addColorStop(1,"#e0fff00c");
  g.fillStyle=haze;g.fillRect(0,95,W,155);
  for(let tier=0;tier<3;tier++){
    const y=111+tier*25;
    g.beginPath();g.moveTo(0,y-8);g.quadraticCurveTo(W/2,y+22,W,y-8);
    g.strokeStyle=tier===2?"#bce9d099":"#e1f3df45";g.lineWidth=tier===2?3:1.5;g.stroke();
  }
  for(let x=8;x<W;x+=32){
    const y=208+Math.sin(x/W*Math.PI)*9;
    g.fillStyle=(Math.floor(x/32)%4===0)?"#d9ff94":"#8fe6cd";
    g.globalAlpha=.45;g.fillRect(x,y,19,2);
  }
  g.globalAlpha=1;
  g.fillStyle="#18423b";g.fillRect(0,221,W,26);
  for(let x=13;x<W;x+=105) {
    polygon(g,[[x,226],[x+86,226],[x+80,241],[x,241]],x%2?"#314e46":"#394f38");
    polygon(g,[[x+9,233],[x+71,233]],null,"#c0d68066",2);
  }
  // Advertising-board illumination, small spectator flags and layered seats.
  g.save();
  for(let i=0;i<14;i++){
    const x=i*64-6,y=225+Math.sin(i*.48)*2;
    const panel=g.createLinearGradient(x,y,x,y+18);
    panel.addColorStop(0,i%3===0?"#2a857b":"#1a504b");
    panel.addColorStop(1,"#071f24");
    g.fillStyle=panel;g.fillRect(x,y,62,18);
    g.fillStyle=i%3===0?"#d8ff81":"#a9f3df";
    g.globalAlpha=.85;g.fillRect(x+7,y+6,42,2);
  }
  g.globalAlpha=1;
  for(let i=0;i<20;i++){
    const x=22+i*41,y=172+Math.sin(i*.9)*7;
    g.strokeStyle="#e6ffec55";g.lineWidth=1.2;
    g.beginPath();g.moveTo(x,y);g.lineTo(x,y-9);g.stroke();
    g.fillStyle=i%3===0?"#f4edaa":i%3===1?"#c5e6d6":"#91bdac";
    g.beginPath();g.moveTo(x,y-9);g.lineTo(x+8,y-6);g.lineTo(x,y-3);g.closePath();g.fill();
  }
  g.restore();
  const turf=g.createLinearGradient(0,233,0,510);
  turf.addColorStop(0,activeStadium.turf);turf.addColorStop(1,activeStadium.turfEnd);
  g.fillStyle=turf;g.fillRect(0,246,W,H-246);
  // Subtle broadcast-style pitch mowing stripes and foreground vignette.
  g.save();
  for(let i=0;i<8;i++){
    const top=248+i*35,bottom=top+35;
    g.fillStyle=i%2?"#d8ffca08":"#071f140c";
    g.fillRect(0,top,W,35);
  }
  const pitchLight=g.createRadialGradient(410,305,70,410,355,520);
  pitchLight.addColorStop(0,"#ffffff00");pitchLight.addColorStop(1,"#00180f55");
  g.fillStyle=pitchLight;g.fillRect(0,246,W,H-246);
  g.restore();
  for(let i=-5;i<5;i+=2) polygon(g,[[410+i*72,245],[410+(i+1)*72,245],[410+(i+1)*154,H],[410+i*154,H]],"#7ed06419");
  for(let i=0;i<650;i++) {
    const x=rand()*W,y=250+rand()*260;
    polygon(g,[[x,y],[x+rand()*5,y-2]],null,i%2?"#ace59019":"#0b311e46");
  }
  polygon(g,[[5,283],[815,283]],null,"#e6f4e799",2);
  polygon(g,[[180,284],[116,363],[704,363],[640,284]],null,"#d6f0dbaa",2);
  polygon(g,[[92,284],[-4,476],[824,476],[728,284]],null,"#d6f0dbaa",2.2);
  // Foreground blades and pitch texture, generated only when the stadium changes.
  g.save();
  for(let i=0;i<260;i++){
    const x=rand()*W,y=315+rand()*195;
    g.strokeStyle=i%3===0?"#b6e89d30":"#173d293a";
    g.lineWidth=.7+rand()*.7;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+rand()*3-1.5,y-2-rand()*4);g.stroke();
  }
  g.restore();
  ellipse(g,spot.x,spot.y+3,5,2.5,"#c4dbc4");
  ellipse(g,410,288,210,15,"#112e2480");
  // Pitch boundary highlights and subtle grass reflections.
  g.save();
  g.strokeStyle="#dcffd52b";g.lineWidth=1.5;
  for(let i=0;i<9;i++){
    const y=294+i*24;
    g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();
  }
  g.restore();
  // Turf-edge vignette and pitch floodlight spill.
  g.save();
  const lightPool=g.createRadialGradient(410,315,45,410,340,510);
  lightPool.addColorStop(0,"#e6ffd00e");lightPool.addColorStop(.6,"#d0ffd000");lightPool.addColorStop(1,"#03160b45");
  g.fillStyle=lightPool;g.fillRect(0,247,W,H-247);
  g.restore();
  drawNetCloth(g);
  const b=behindNet.getContext("2d");
  b.setTransform(stadiumDetail,0,0,stadiumDetail,-netArea.x*stadiumDetail,-netArea.y*stadiumDetail);
  b.drawImage(background,0,0,W,H);
  drawNetThreads(g);
}

// Ağın durgun parçası: bez, yan yüzler ve gölge. İpler bunun üstüne çizilir.
function drawNetCloth(g) {
  const {left,right,top,bottom}=goal;
  polygon(g,[[left-3,bottom],[253,265],[567,265],[right+3,bottom]],"#c2e5da20","#c2e5da8a");
  polygon(g,[[left,top],[253,top+20],[253,265],[left,bottom]],"#b2ddd83a","#b2ddd8aa");
  polygon(g,[[right,top],[567,top+20],[567,265],[right,bottom]],"#b2ddd83a","#b2ddd8aa");
  // Goal-mouth contact shadows emphasize the 3D net depth.
  g.save();
  const depthShadow=g.createLinearGradient(left,top,right,bottom);
  depthShadow.addColorStop(0,"#061c1b24");
  depthShadow.addColorStop(.55,"#061c1b00");
  depthShadow.addColorStop(1,"#061c1b38");
  g.fillStyle=depthShadow;
  g.fillRect(left,top,right-left,bottom-top);
  g.restore();
  const netFill=g.createLinearGradient(0,top,0,bottom);
  netFill.addColorStop(0,"#b6e2d226");netFill.addColorStop(1,"#102f2c77");
  g.fillStyle=netFill;g.fillRect(left,top,right-left,bottom-top);
}
function drawNetThreads(g) {
  const {left,right,top,bottom}=goal;
  for(let i=0;i<=24;i++) {
    const x=mix(left,right,i/24),back=mix(253,567,i/24);
    polygon(g,[[x,top],[back,top+20],[back,265],[x,bottom]],null,"#e7f7e84c",1);
  }
  for(let i=0;i<=11;i++) {
    const y=mix(top,bottom,i/11),backY=mix(top+20,265,i/11);
    polygon(g,[[left,y],[253,backY],[567,backY],[right,y]],null,"#e7f7e850",1);
  }
  // Extra goal depth: rear net supports and subtle woven threads.
  g.save();
  g.strokeStyle="#ffffff28";g.lineWidth=.7;
  for(let i=0;i<=48;i++){
    const x=mix(left,right,i/48);
    g.beginPath();g.moveTo(x,top);g.lineTo(mix(253,567,i/48),265);g.stroke();
  }
  for(let i=0;i<=22;i++){
    const y=mix(top,bottom,i/22);
    g.beginPath();g.moveTo(left,y);g.lineTo(right,y);g.stroke();
  }
  g.restore();
  polygon(g,[[left,bottom],[left,top],[right,top],[right,bottom]],null,"#123b37",11);
  polygon(g,[[left,bottom],[left,top],[right,top],[right,bottom]],null,"#eff6eb",7);
}

function drawKeeper(x,y,lean,t,ctx=c) {
  const shirt=shirts.get(profile.selectedShirt)??defaultShirt;
  ctx.save();
  const shadow=ctx.createRadialGradient(x,goal.bottom-4,1,x,goal.bottom-4,42);
  shadow.addColorStop(0,"#04150c8c");
  shadow.addColorStop(1,"#04150c00");
  ellipse(ctx,x,goal.bottom-4,42,10,shadow);
  ctx.restore();
  ctx.save();ctx.translate(x,y);ctx.rotate(lean);
  const stride=Math.sin(t*10)*3*(1-Math.min(1,Math.abs(lean)));
  ctx.lineCap="round";
  polygon(ctx,[[-9,9],[-13+stride,25],[-20+stride,38]],null,"#223343",9);
  polygon(ctx,[[8,9],[14-stride,24],[19-stride,38]],null,"#223343",9);
  polygon(ctx,[[-20+stride,38],[-26+stride,39]],null,"#ebf3dd",5);
  polygon(ctx,[[19-stride,38],[25-stride,38]],null,"#ebf3dd",5);
  polygon(ctx,[[-13,-17],[-24,-8],[-28,-14]],null,shirt.sleeves,8);
  polygon(ctx,[[13,-17],[24,-8],[29,-15]],null,shirt.sleeves,8);
  ellipse(ctx,-29,-14,5,6,"#f5eee3");ellipse(ctx,30,-15,5,6,"#f5eee3");
  polygon(ctx,[[-13,-20],[13,-20],[11,6],[-11,6]],shirt.body,"#243a34",1.5);
  if(shirt.national){
    ctx.save();ctx.beginPath();ctx.moveTo(-13,-20);ctx.lineTo(13,-20);ctx.lineTo(11,6);ctx.lineTo(-11,6);ctx.closePath();ctx.clip();
    drawNationalKit(ctx,shirt,-13,-20,26,26);ctx.restore();
  }else{
  polygon(ctx,[[-4,-17],[-1,3],[4,3],[2,-17]],shirt.stripe);
  }
  // Jersey fabric sheen, seams and goalkeeper glove detail.
  ctx.save();
  ctx.globalAlpha=.23;
  polygon(ctx,[[-10,-18],[-4,-16],[-3,2],[-10,3]],"#ffffff");
  polygon(ctx,[[6,-17],[10,-16],[9,2],[6,3]],"#ffffff");
  ctx.restore();
  ctx.strokeStyle="#f4f8e3aa";ctx.lineWidth=1.3;
  ctx.beginPath();ctx.moveTo(-9,-18);ctx.lineTo(-9,-10);ctx.moveTo(9,-18);ctx.lineTo(9,-10);ctx.stroke();
  for(const gx of [-29,30]){
    ctx.save();ctx.translate(gx,-15);
    ctx.strokeStyle="#2d4b47";ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(-3,-3);ctx.lineTo(3,3);ctx.moveTo(3,-3);ctx.lineTo(-3,3);ctx.stroke();
    ctx.restore();
  }
  // Highlights on gloves, shin guards and kit give the 2D keeper more depth.
  ctx.save();
  ctx.globalAlpha=.32;
  polygon(ctx,[[-15,11],[-13,23],[-16,29]],"#c8d9e4");
  polygon(ctx,[[12,10],[15,23],[17,29]],"#c8d9e4");
  ellipse(ctx,-29,-17,2,2,"#ffffff");
  ellipse(ctx,30,-18,2,2,"#ffffff");
  ctx.restore();
  ellipse(ctx,0,-28,9,10,"#b56e4f");
  polygon(ctx,[[-9,-30],[-7,-36],[2,-39],[9,-32]],"#3c2e28");
  // Face and shirt finishing touches, scaled with every goalkeeper.
  ctx.restore();
}

function drawBallPattern(ctx,r,skin) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(0,0,r*.97,0,Math.PI*2);
  ctx.clip();
  ctx.scale(r,r);
  const mark=(points,fill=skin.patch)=>polygon(ctx,points,fill);
  switch(skin.pattern) {
    case "stripes":
      mark([[-1,-.56],[-.62,-.76],[.93,.03],[.83,.27],[-.2,-.17]]);
      mark([[-1,-.05],[-.38,-.11],[.82,.51],[.56,.78],[-.15,.28]]);
      mark([[-.63,.43],[-.25,.47],[.42,.96],[-.32,1]],skin.accent);
      break;
    case "wave":
      mark([[-1,.18],[-.72,-.25],[-.32,-.4],[.12,-.21],[.49,-.29],[.95,-.63],[1,-.22],[.6,.21],[.14,.33],[-.33,.13],[-.69,.23],[-1,.66]]);
      mark([[-1,.8],[-.61,.47],[-.3,.41],[.23,.55],[.62,.4],[1,.09],[1,.55],[.47,.89],[.06,.96],[-.43,.73]],skin.accent);
      break;
    case "star":
      mark(Array.from({length:10},(_,i)=>{
        const angle=i*Math.PI/5-Math.PI/2;
        const radius=i%2?.29:.70;
        return [Math.cos(angle)*radius,Math.sin(angle)*radius];
      }));
      for(const [x,y] of [[-.68,-.45],[.69,-.3],[-.38,.75],[.51,.62]]) ellipse(ctx,x,y,.10,.10,skin.accent);
      break;
    case "bolt":
      mark([[-.17,-1],[.46,-1],[.15,-.25],[.67,-.24],[-.42,.98],[-.07,.13],[-.58,.14]],skin.accent);
      polygon(ctx,[[-.96,-.24],[-.66,-.21],[-.46,-.46]],null,skin.patch,.07);
      break;
    case "crystal":
      for(let i=0;i<6;i++) {
        ctx.rotate(Math.PI/3);
        polygon(ctx,[[0,0],[0,-.77]],null,skin.patch,.085);
        polygon(ctx,[[-.15,-.59],[0,-.43],[.15,-.59]],null,skin.patch,.075);
      }
      ellipse(ctx,0,0,.13,.13,skin.accent);
      break;
    case "orbit":
      ctx.beginPath();ctx.ellipse(0,0,1.08,.35,-.48,0,Math.PI*2);
      ctx.strokeStyle=skin.patch;ctx.lineWidth=.09;ctx.stroke();
      for(const [x,y,size] of [[-.62,-.3,.09],[.57,-.47,.08],[.19,.24,.13],[-.31,.63,.055],[.68,.38,.06]]) {
        mark([[x,y-size],[x+size*.55,y],[x,y+size],[x-size*.55,y]],skin.accent);
      }
      break;
    case "rainbow":
      ctx.rotate(-.36);
      ["#ed5277","#f39551","#fbe478","#60d2a9","#6ea0f9","#9d73d8"].forEach((color,i)=>{
        ctx.fillStyle=color;
        ctx.fillRect(-1.1,-.72+i*.25,2.2,.255);
      });
      break;
  }
  ctx.restore();
}

function drawBall(ctx,x,y,r,spin,skin) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(spin);
  // Layered spherical shading shared by every ball skin.
  const base=ctx.createRadialGradient(-r*.3,-r*.4,r*.05,0,0,r);
  base.addColorStop(0,skin.glow);
  base.addColorStop(.68,skin.base);
  base.addColorStop(1,skin.edge);
  ctx.save();
  ctx.shadowColor="#ffffff55";
  ctx.shadowBlur=Math.min(9,r*.4)*detailOf(ctx); // gölge dönüşümle büyümez
  ellipse(ctx,0,0,r,r,base);
  ctx.restore();
  if(skin.pattern) {
    drawBallPattern(ctx,r,skin);
  } else {
    const patches=[[0,0,.36],[-.76,.25,.23],[.71,.41,.22],[.2,-.77,.24],[-.26,.76,.21]];
    patches.forEach(([px,py,size])=>{
      const points=Array.from({length:5},(_,i)=>{
        const angle=i*Math.PI*2/5-Math.PI/2;
        return [(px+Math.cos(angle)*size)*r,(py+Math.sin(angle)*size)*r];
      });
      polygon(ctx,points,skin.patch);
    });
  }
  ctx.save();
  ctx.beginPath();ctx.arc(0,0,r*.98,0,Math.PI*2);ctx.clip();
  const sheen=ctx.createRadialGradient(-r*.48,-r*.57,0,-r*.23,-r*.31,r*.9);
  sheen.addColorStop(0,"#ffffffa8");
  sheen.addColorStop(.35,"#ffffff22");
  sheen.addColorStop(1,"#ffffff00");
  ellipse(ctx,0,0,r,r,sheen);
  const lowerShade=ctx.createLinearGradient(0,-r,0,r);
  lowerShade.addColorStop(0,"#ffffff00");
  lowerShade.addColorStop(.62,"#00000000");
  lowerShade.addColorStop(1,"#03140b52");
  ellipse(ctx,0,0,r,r,lowerShade);
  ctx.restore();
  ctx.strokeStyle="#ffffff66";
  ctx.lineWidth=Math.max(.65,r*.055);
  ctx.beginPath();ctx.arc(0,0,r*.9,Math.PI*1.12,Math.PI*1.72);ctx.stroke();
  ctx.restore();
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

function previewBall(context,skin) {
  ellipse(context,76,111,41,9,"#0918127a");
  drawBall(context,76,61,48,-.22,skin);
}

function drawNationalKit(ctx,skin,x,y,w,h){
  ctx.save();ctx.translate(x,y);ctx.scale(w,h);
  ctx.fillStyle=skin.stripe;
  switch(skin.national){
    case "argentina":
      for(const u of [.08,.42,.76])ctx.fillRect(u,0,.17,1);
      break;
    case "turkey":
      ctx.fillRect(0,.27,1,.27);
      ellipse(ctx,.43,.405,.075,.075,"#fff");
      ellipse(ctx,.455,.385,.059,.059,skin.stripe);
      polygon(ctx,Array.from({length:10},(_,i)=>{const a=i*Math.PI/5-Math.PI/2,r=i%2?.022:.05;return [.56+Math.cos(a)*r,.405+Math.sin(a)*r]}),"#fff");
      break;
    case "portugal":
      ctx.fillRect(0,.84,1,.16);ctx.fillRect(0,0,.12,.14);ctx.fillRect(.88,0,.12,.14);
      break;
    case "france":
      ctx.fillRect(.42,0,.16,.075);ctx.fillStyle="#fff";ctx.fillRect(.42,.075,.16,.04);
      break;
    default:
      ctx.fillRect(0,0,.12,.13);ctx.fillRect(.88,0,.12,.13);ctx.fillRect(.38,0,.24,.065);
  }
  ctx.restore();
}

function previewShirt(context,skin) {
  ellipse(context,76,112,42,8,"#0918127a");
  polygon(context,[[44,22],[60,14],[68,25],[84,25],[92,14],[108,22],[132,42],
    [114,68],[103,61],[106,105],[46,105],[49,61],[38,68],[20,42]],skin.sleeves,"#101f1e",2);
  polygon(context,[[44,22],[60,14],[68,25],[84,25],[92,14],[108,22],[103,61],[106,105],[46,105],[49,61]],skin.body);
  polygon(context,[[61,26],[69,33],[83,33],[91,26]],null,skin.stripe,4);
  if(skin.national){
    context.save();context.beginPath();context.moveTo(44,22);context.lineTo(108,22);context.lineTo(103,61);context.lineTo(106,105);context.lineTo(46,105);context.lineTo(49,61);context.closePath();context.clip();
    drawNationalKit(context,skin,44,22,64,83);context.restore();
  }else{
  polygon(context,[[69,35],[82,35],[84,101],[69,101]],skin.stripe);
  }
  polygon(context,[[81,38],[92,38],[92,47],[86.5,51],[81,47]],skin.stripe,"#f0f7ed",1);
}

function previewStadium(ctx,skin){
  ctx.fillStyle=skin.sky;ctx.fillRect(0,0,152,70);
  ctx.fillStyle=skin.stand;ctx.fillRect(0,45,152,38);
  ctx.fillStyle=skin.crowd;ctx.fillRect(0,61,152,20);
  ctx.fillStyle=skin.turf;ctx.fillRect(0,81,152,47);
  ctx.strokeStyle="#f2f7eb";ctx.lineWidth=2;ctx.strokeRect(39,63,74,39);
  ctx.strokeRect(56,73,40,18);
  ctx.fillStyle="#f7f8d8";ctx.fillRect(38,60,3,43);ctx.fillRect(111,60,3,43);
  ctx.fillRect(38,60,76,3);
}
function makeShopCards(items,ownedKey,selectedKey,drawPreview) {
  return Array.from(items,([id,skin])=>{
    const card=document.createElement("article");
    card.className="shop-card";
    card.tabIndex=-1;
    const preview=document.createElement("canvas");
    preview.width=152;preview.height=128;
    preview.setAttribute("aria-hidden","true");
    let previewReady=false;
    const ensurePreview=()=>{if(!previewReady){drawPreview(preview.getContext("2d"),skin);previewReady=true;}};
    if(!skin.boxOnly)ensurePreview();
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
    ensurePreview();
    const selected=profile[selectedKey]===id;
    const affordable=profile.gold>=skin.price;
    card.dataset.selected=selected;
    title.textContent=tr(skin.name);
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
// tournament süren turnuvadır, cupMatch ise ondan ayrılırken bırakılan maç ekranı. İkisi yalnızca sayfa açık kaldıkça yaşar.
// Dostluk maçı ikisine de dokunmaz.
let matchState=null;
let tournament=null;
let cupMatch=null;
let matchOpen=false;
const tournamentStages=["Çeyrek final","Yarı final","Final"];
function startTournament(){
 settleClosedMatch();
 cupMatch=null;
 tournament={stage:0,wins:0};
 get("tournamentDialog").close();
 startMatch(tournament);
}
// Yarım turnuva yalnızca oyuncu ayrıca onaylarsa bırakılır.
function renderTournamentDialog(asking=false){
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
 settleClosedMatch();
 // Kapanırken biten turnuvanın görülmemiş sonucu önce gösterilir.
 if(cupMatch&&!tournament){resumeTournament();return;}
 renderTournamentDialog();
 get("tournamentDialog").showModal();
}
function resumeTournament(){
 settleClosedMatch();
 if(!cupMatch)return;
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

const matchLog=get("matchLog");
const matchField=get("matchField");
const mc=matchField.getContext("2d");
const matchDirections=[...document.querySelectorAll("[data-match-direction]")];
const robotNames=["Atlas","RoboGol","Demir","Turbo","Kaptan Bot","Şimşek"];
const matchZones=["Sol","Orta","Sağ"];
const zoneX={Sol:goal.left+65,Orta:410,Sağ:goal.right-65};
let matchGesture=null;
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
  mc.drawImage(background,0,0,W,H);
  if(shot) {
    const since=(now-shot.start)/1000;
    drawShot(mc,shot,clamp(since/shot.duration,0,1),since-shot.duration,now/1000,balls.get(profile.selected));
    return;
  }
  drawKeeper(410,241,0,now/1000,mc);
  drawStriker(mc,s.phase==="defend"?"robot":"player",(now-matchRun)/1000);
  if(s.phase==="player") drawAim(mc,s.aim,s.power);
  drawRestingBall(mc,balls.get(profile.selected));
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
  get("matchDirections").hidden=s.phase!=="defend";
  get("matchKick").hidden=s.phase!=="player";
  get("matchPowerRow").hidden=!s.phase.startsWith("player"); // robotun sırasında ve sonda yeri düğmelere kalır
  get("restartMatch").hidden=s.phase!=="done";
  get("matchPower").disabled=s.phase!=="player";
  get("matchPower").value=s.power;
  get("matchPowerText").textContent=tr("%{0}",s.power);
  get("restartMatch").textContent=tr(s.outcome==="advanced"?(s.cup.stage===0?"Yarı Finale Geçiş →":"Finale Geçiş →"):s.outcome==="draw"?"Turu tekrar oyna":s.outcome==="champion"?"🏆 Yeni Turnuvaya Geçiş":"Tekrar oyna");
  matchDirections.forEach(button=>button.disabled=s.phase!=="defend");
  if(!matchAnimation)renderMatchField();
}
function startMatch(cup=null) {
  settleClosedMatch();
  gameBreak();
  clearMatchTimer();
  matchAnimation=matchShot=null;
  matchGesture=null;
  matchState={cup,outcome:"",power:68,settle:null,round:0,playerGoals:0,robotGoals:0,phase:"player",log:[],
    robotName:robotNames[Math.floor(Math.random()*robotNames.length)],
    aim:{x:410,y:195},keeperZone:"Orta",robotShotZone:"Orta",
    status:"Kaleye dokunarak nişan al veya topu yukarı kaydırarak şut çek."};
  showMatch();
  // Respect the shared commentator preference across all modes.
  if(cup)announce("cupStart",{args:[tournamentStages[cup.stage]]});else announce("matchStart");
}
function showMatch() {
  window.gameSounds?.silence(); // önceki modun veya maçın efektleri
  matchOpen=true;
  if(!matchDialog.open)matchDialog.showModal();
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
  quietMode();clearMatchTimer();matchAnimation=matchShot=null;matchGesture=null;
  s.settle?.();
  if(s.phase==="robotResult"&&s.round===2){s.round++;finishMatch(true);}
  if(s.cup)cupMatch=seen&&!tournament?null:s;
}
// Tarayıcı pencereyi kendi kapattıysa close olayı biraz sonra gelir. O arada yeni maç veya turnuva açılırsa eskisi önce burada kesinleşir.
function settleClosedMatch() {
  if(matchOpen&&!matchDialog.open)leaveMatch();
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
        recordMission('cup');
        updateProfile(current=>({...current,gold:current.gold+100}));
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
  if(silent)return;
  // Son şutun anonsu bitsin, sonra maçın sonucu söylensin.
  announce({champion:"champion",advanced:"advanced",eliminated:"eliminated",draw:"replay"}[s.outcome]??
    (s.playerGoals>s.robotGoals?"matchWon":s.playerGoals===s.robotGoals?"matchDrawn":"matchLost"),{follow:true});
}
function aimMatch(x,y) {
  if(!matchState||matchState.phase!=="player")return;
  matchState.aim={x:clamp(x,goal.left-25,goal.right+25),y:clamp(y,goal.top-40,goal.bottom+20)};
  renderMatch();
}
// Sonuç ekranda kısa süre kalır, sonra maç sıradaki adıma geçer. Yarım maça dönünce de buradan sürer.
function continueMatch() {
  const s=matchState;
  if(s.phase==="playerResult")matchLater(()=>{
    s.phase="defend";s.keeperZone="Orta";
    s.status=["{0} şut çekecek! Kurtarmak için Sol, Orta veya Sağ seç.",s.robotName];
    renderMatch();
    matchLater(()=>{if(s.phase==="defend")prepareMatchField();},850);
  },350);
  else if(s.phase==="robotResult")matchLater(()=>{
    s.round++;
    if(s.round===3){finishMatch();return;}
    s.phase="player";s.keeperZone="Orta"; // nişan ve güç maç boyunca kalır
    s.status=["{0}. penaltını kullan! Kaleye nişan al.",s.round+1];
    prepareMatchField();
    renderMatch();
  },950);
}
function fireMatch() {
  const s=matchState;
  if(!s||s.phase!=="player")return;
  const matchPower=s.power;
  const shot=makeShot(scatter(s.aim,matchPower),matchPower,410,s.round,Math.random());
  const scored=shot.outcome==="goal";
  shotTaken(matchPower);
  const direction=s.aim.x<350?"Sol":s.aim.x>470?"Sağ":"Orta";
  s.phase="playerFlight";s.status="Top kaleye gidiyor…";
  s.settle=()=>{
    s.settle=null;
    s.playerGoals+=Number(scored);
    s.log.push({who:"Sen",direction,goal:scored});
    s.phase="playerResult";
    s.status=scored?"GOL! Şimdi kaleye geç.":shot.outcome==="save"?"Kaleci kurtardı!":shot.outcome==="post"?"Direkten döndü!":"Şut dışarı gitti!";
  };
  renderMatch();
  animateMatch({...shot,power:matchPower},()=>{
    if(matchState!==s||!s.settle)return;
    s.settle();
    announce(shot.outcome);
    renderMatch();
    continueMatch();
  });
}
function defendMatch(direction) {
  const s=matchState;
  if(!s||s.phase!=="defend")return;
  s.keeperZone=direction;
  s.robotShotZone=matchZones[Math.floor(Math.random()*3)];
  const onTarget=Math.random()<0.88;
  const saved=direction===s.robotShotZone&&Math.random()<0.88&&onTarget;
  const scored=onTarget&&!saved;
  shotTaken(68);
  const end={x:zoneX[s.robotShotZone],y:onTarget?190:goal.top-30};
  s.phase="robotFlight";s.status=["{0} şut çekiyor…",s.robotName];
  s.settle=()=>{
    s.settle=null;
    s.robotGoals+=Number(scored);
    s.log.push({who:s.robotName,direction:s.robotShotZone,goal:scored});
    s.phase="robotResult";
    s.status=scored?"Robot gol attı!":saved?"Kurtardın!":"Robotun şutu dışarı gitti!";
  };
  renderMatch();
  const dive=zoneX[direction];
  animateMatch({kit:"robot",ends:end,power:68,keeper:410,dive,height:200,lean:clamp((dive-410)/92,-1,1),outcome:scored?"goal":saved?"save":"miss",duration:mix(.9,.44,(68-20)/80)},()=>{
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
get("matchPower").addEventListener("input",()=>{
  if(matchState?.phase!=="player")return;
  matchState.power=Number(get("matchPower").value);renderMatch();
});
// Kaydırmanın uzunluğu ana oyundaki gibi gücü de belirler (#29).
function swipeMatch(p) {
  matchState.power=swipePower(matchGesture.origin.y-p.y);
  aimMatch(spot.x+(p.x-matchGesture.origin.x)*1.55,267-(matchGesture.origin.y-p.y)*.55);
}
get("matchKick").addEventListener("click",fireMatch);
matchDirections.forEach(button=>button.addEventListener("click",()=>defendMatch(button.dataset.matchDirection)));
matchField.addEventListener("pointerdown",event=>{
  if(!matchState||matchState.phase!=="player"||event.button!==0||matchGesture)return;
  const p=fieldPoint(matchField,event);
  if(!p?.inside)return;
  matchGesture={id:event.pointerId,origin:p,swipe:p.y>342};
  if(!matchGesture.swipe)aimMatch(p.x,p.y);
  matchField.setPointerCapture(event.pointerId);
});
matchField.addEventListener("pointermove",event=>{
  if(!matchGesture||matchGesture.id!==event.pointerId)return;
  const p=fieldPoint(matchField,event);
  if(!p)return;
  if(matchState.phase!=="player")return;
  if(matchGesture.swipe)swipeMatch(p);
  else aimMatch(p.x,p.y);
});
matchField.addEventListener("pointerup",event=>{
  if(!matchGesture||matchGesture.id!==event.pointerId)return;
  const p=fieldPoint(matchField,event);
  if(p&&matchGesture.swipe&&matchGesture.origin.y-p.y>=42) {
    if(matchState.phase==="player")swipeMatch(p);
    fireMatch();
  }
  matchGesture=null;
});
for(const name of ["pointercancel","lostpointercapture"])matchField.addEventListener(name,event=>{
  if(matchGesture?.id===event.pointerId)matchGesture=null;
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
const powerInput=get("power");
const kick=get("kick");
const arrows=[...document.querySelectorAll(".aim button")];

function syncControls() {
  const ready=state==="ready";
  arrows.forEach(button=>button.disabled=!ready);
  powerInput.disabled=!ready;
  powerInput.value=power;
  get("powerText").textContent=tr("%{0}",power);
  const column=aim.x<358?"Sol":aim.x>462?"Sağ":"Orta";
  const height=aim.y<168?" üst":aim.y>226?" alt":"";
  get("direction").textContent=tr(column+height);
  kick.disabled=state==="flying";
  kick.firstChild.textContent=tr(state==="done"?"Yeniden oyna":state==="scored"?"Sıradaki şut":state==="flying"?"Top havada":"Şut çek")+" ";
}

function renderBoard() {
  const goals=results.filter(result=>result==="goal").length;
  get("goals").textContent=goals;
  get("best").textContent=best;
  get("counter").textContent=tr("Şut {0} / {1}",state==="ready"||state==="flying"?results.length+1:results.length,maxShots);
  const slots=Array.from({length:maxShots},(_,i)=>{
    const li=document.createElement("li"), result=results[i];
    li.className=result==="goal"?"goal":result?"miss":i===results.length?"current":"";
    li.textContent=result==="goal"?"✓":result?"×":i+1;
    li.setAttribute("aria-label",tr(result?result==="goal"?"{0}. şut, gol":result==="save"?"{0}. şut, kurtarış":"{0}. şut, dışarı":"{0}. şut, bekliyor",i+1));
    return li;
  });
  get("attempts").replaceChildren(...slots);
  syncControls();
}

function target(x,y) {
  aim={x:clamp(x,goal.left-32,goal.right+32),y:clamp(y,goal.top-52,goal.bottom+26)};
  syncControls();
}

// Şut akışı (K-025): sonuç bu kadar göründükten sonra sıradaki şut kendiliğinden hazırlanır. Süre, çizilen karelerle sayılır;
// pencere açıkken ve sayfa gizliyken durur. Zamanlayıcı kullanılmadığı için eski bekleme yeni seriye veya moda taşınamaz.
const nextShotDelay=1200;
const tapGuard=300;       // ms: beklemeyi atlamak için basılan düğme, şut o anda hazır olduysa top atmasın
let nextShotIn=0,preparedAt=-Infinity,pressedIn=null;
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
const tips=["Topu kaleye doğru kaydır. Ya da kaleye dokun, Şut çek'e bas.",
  "Güç %68'i aşınca top hedeften sapabilir. Halka, topun olası varış alanını gösterir."];
let tipsSeen=0;
const newPlayer=()=>best===0&&profile.gold===0&&!profile.missionGoals&&!profile.missionClaimed?.length&&
  !Object.values(profile.missionStats??{}).some(Boolean);
function showTip() {
  const due=state==="ready"&&results.length===tipsSeen&&tipsSeen<tips.length&&(tipsSeen>0||newPlayer());
  get("tip").hidden=!due;
  setText(get("tip"),...(due?[tips[tipsSeen]]:[]));
}

function prepare() {
  state="ready";shot=null;gesture=null;runStart=clock;
  get("flash").hidden=true;
  showTip();
  setText(get("fieldStatus"),"Top sende");
  setText(get("result"));
  renderBoard();
}

// Aynı seride oyuncunun nişanı ve gücü kalır.
function nextShot() {
  if(state!=="scored") return;
  preparedAt=gameNow();
  prepare();
}

function reset() {
  results=[];aim={x:410,y:195};power=68;
  prepare();
}

// Şut ve kaleci dengesi (K-016). Ana oyun, maç ve frikik aynı kuralları kullanır;
// değer değişirse tests/denge.test.js hedef oranları yeniden denetler.
const keeperRules={
  sway:46,                      // ana oyunda ortadan sağa ve sola salınım (px)
  read:.26,readPerRound:.045,   // topun yönünü okuma olasılığı, her şutta artar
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
const scatterRadius=power=>Math.max(0,power-68)*.5;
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
  const reads=k.read+round*k.readPerRound;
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
  const flight=mix(.9,.44,(power-20)/80);
  return {ends,keeper,dive,height,lean,outcome,duration:postHit?flight/postMoment:flight};
}

// Nişan (K-016, K-027, K-029). Ana oyun, maç ve frikik aynı çizimi kullanır.
// Daire tam olarak topun gidebileceği alandır: merkezi landingPoint, yarıçapı scatterRadius.
// Payı yoktur; %68 ve altında alan tek noktadır ve yalnızca varış noktası görünür. Çizgi kalınlığı sınırın iki yanına eşit taşar.
// Artı ve çentikler oyuncunun bastığı yeri, sabit boylu nokta varış alanının ortasını gösterir; ikisi de alan değildir.
// wall verilirse alanın barajda kalan parçası kırmızı dolar.
function drawAim(ctx,aim,power,wall=null) {
  const area=landingPoint(aim,power),radius=scatterRadius(power),{x,y}=aim;
  const drawLines=(lines,widths=[5,2])=>{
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
    y:mix(spot.y,hit.y,t)-Math.sin(Math.PI*t)*(power/4)+105*back*back};
}

function fire() {
  if(state!=="ready") return;
  const live=makeShot(scatter(aim,power),power,keeperAt(clock),results.length,Math.random());
  shot={...live,power,begin:clock,skin:balls.get(profile.selected)};
  state="flying";gesture=null;
  if(!get("tip").hidden) {tipsSeen++;showTip();}
  shotTaken(power,results.length===4?"lastShot":null);
  setText(get("fieldStatus"),results.length===4?"🔥 KRİTİK SON ŞUT!":"Şut çekildi");
  syncControls();
}

function settle() {
  if(state!=="flying") return;
  const outcome=shot.outcome;
  const caption={goal:"Gol!",save:"Kaleci kurtardı!",miss:"Top dışarıda!",post:"Direkten döndü!"}[outcome];
  // Oyuncu bu arada başka bir moda geçtiyse ana oyunun sonucu orada söylenmez.
  if(![matchDialog,freeDialog,cornerDialog].some(dialog=>dialog.open)){
    announce(outcome);
    if(results.length===maxShots-1)playSound("fullTime",{delay:.7});
  }
  results.push(outcome);
  if(outcome==='goal')updateProfile(current=>({...current,missionGoals:(current.missionGoals||0)+1}));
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
  setText(get("fieldStatus"),state==="done"?(rewarded?["+{0} altın",seriesReward]:"Seri bitti"):caption);
  const summary=state==="done"?[["Seri tamamlandı. {0} / {1} gol.",goals,maxShots]]:[];
  if(rewarded) summary.push(["{0} altın kazandın!",seriesReward]);
  setText(get("result"),caption,...summary);
  renderBoard();
}

// Sonuçtan sonraki hareket (K-030). Yalnızca şutun belli olan sonucundan ve geçen süreden hesaplanır:
// zar atmaz; skora, kayda ve bekleme sürelerine dokunmaz. Süreler saniyedir.
const stillMotion=window.matchMedia?.("(prefers-reduced-motion: reduce)");
const afterLength=.9; // en uzun hareketin süresi; sonrasında görüntü durur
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
  const before=t=>({x:mix(spot.x,shot.ends.x,t),y:mix(spot.y,shot.ends.y,t)-Math.sin(Math.PI*t)*(shot.power/4)});
  if(travel<wallMoment)return {...before(travel),size:mix(22,13,travel/wallMoment),t:travel};
  const hit=before(wallMoment),after=clamp((travel-wallMoment)/(1-wallMoment),0,1);
  return {x:hit.x+shot.bounceDirection*115*after,y:hit.y-35*Math.sin(Math.PI*after)+Math.min(175,478-hit.y)*after*after,size:mix(13,16,after),t:travel};
}
// Şutun travel anındaki (0–1) ve top vardıktan after saniye sonraki görüntüsü: top, gölgesi, kaleci ve ağ.
function shotScene(shot,travel,after=0) {
  const {ends,power,outcome}=shot,blocked=outcome==="wall";
  const dive=blocked?0:smooth(clamp((travel-.12)/.88,0,1));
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
    scene.net={...back,time:after};scene.place="net";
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
    ball.y=Math.min(Math.max(262,ends.y),ends.y+(ends.y-spot.y+Math.PI*power/4)*.3*away);
    ball.size=mix(7,3,away);ball.alpha=1-clamp((after-.25)/.3,0,1);
    shadow.w=0;
  }
  return scene;
}
// Golde ağın topun çevresindeki parçası esner: ipsiz zemin, üstüne eğrilmiş ipler. Dairenin kenarında esneme sıfırdır, durgun ağla birleşir.
const rippleLength=.6;
function drawNetRipple(ctx,{x,y,time}) {
  const R=62,{left,right,top,bottom}=goal;
  const push=19*Math.exp(-5*time)*Math.sin(time*15+.35)*(1-time/rippleLength);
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
  const draw=(color,width,lines)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();lines();ctx.stroke();};
  draw("#e7f7e84c",1,()=>{for(let i=0;i<=24;i++){
    const f=mix(left,right,i/24),b=mix(253,567,i/24);
    thread(f,top,b,top+20);thread(b,top+20,b,265);thread(b,265,f,bottom);
  }});
  draw("#e7f7e850",1,()=>{for(let i=0;i<=11;i++){
    const f=mix(top,bottom,i/11),b=mix(top+20,265,i/11);
    thread(left,f,253,b);thread(253,b,567,b);thread(567,b,right,f);
  }});
  draw("#ffffff28",.7,()=>{for(let i=0;i<=48;i++)thread(mix(left,right,i/48),top,mix(253,567,i/48),265);});
  draw("#ffffff28",.7,()=>{for(let i=0;i<=22;i++){const f=mix(top,bottom,i/22);thread(left,f,right,f);}});
  ctx.restore();
}
// Üç modun ortak şut çizimi. "Hareketi azalt" açıksa top varınca doğrudan son görüntü çizilir.
// between, kale ile şutör arasında duranları (barajı) çizer.
function drawShot(ctx,shot,travel,after,time,skin,{trail=false,between}={}) {
  const still=!!stillMotion?.matches,scene=shotScene(shot,travel,after>0&&still?Infinity:after),{keeper,ball,shadow}=scene;
  const drawTheBall=()=>{
    if(shadow.w>0)ellipse(ctx,shadow.x,shadow.y,shadow.w,shadow.h,"#142f2478");
    // Soft ball trail adds motion without affecting trajectory or scoring.
    if(trail&&travel>.04&&travel<.96) {
      const behind=shotScene(shot,Math.max(0,travel-.055)).ball;
      ctx.save();ctx.globalAlpha=.15*(1-travel*.6);
      ellipse(ctx,behind.x,behind.y,mix(18,6,ball.t),mix(18,6,ball.t),"#f0fff2");
      ctx.restore();
    }
    if(ball.alpha<=0)return;
    ctx.globalAlpha=ball.alpha;
    drawBall(ctx,ball.x,ball.y,ball.size,ball.spin,skin);
    ctx.globalAlpha=1;
  };
  if(scene.net&&!still&&scene.net.time<rippleLength)drawNetRipple(ctx,scene.net);
  if(scene.place==="net")drawTheBall();
  drawKeeper(keeper.x,keeper.y,keeper.lean,time,ctx);
  if(scene.place==="goal")drawTheBall();
  between?.();
  const beyond=scene.place==="field"&&travel>.05&&travel<wallMoment; // ayaktan çıkan top şutörün önünde, kameradan uzaktadır
  if(beyond)drawTheBall();
  drawStriker(ctx,shot.kit??"player",runLength,travel<1?travel*shot.duration:shot.duration+Math.max(0,after));
  if(scene.place==="field"&&!beyond)drawTheBall();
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
  player:{body:"#dfff69",sleeves:"#b6dc3f",stripe:"#1d3d2c",shorts:"#1d3d2c",socks:"#dfff69",number:"10",hair:"#2a211d",skin:"#c98a62"},
  robot:{body:"#2879dc",sleeves:"#25304b",stripe:"#d8faff",shorts:"#25304b",socks:"#d8faff",number:"9",hair:"#17202a",skin:"#e0ad86"}
};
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
function drawStrikerPose(ctx,pose,kit) {
  const [hip,shoulder,kneeL,footL,kneeR,footR,elbowL,handL,elbowR,handR]=pose;
  const hipL=[hip[0]-6,hip[1]],hipR=[hip[0]+6,hip[1]],armL=[shoulder[0]-12,shoulder[1]+4],armR=[shoulder[0]+12,shoulder[1]+4];
  const lines=(list,width,color)=>{
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
    for(const [a,...rest] of list){ctx.moveTo(a[0],a[1]);for(const p of rest)ctx.lineTo(p[0],p[1]);}
    ctx.stroke();
  };
  const near=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
  ctx.lineCap="round";ctx.lineJoin="round";
  lines([[hipL,kneeL,footL],[hipR,kneeR,footR]],10.5,"#15222c");
  lines([[armL,elbowL,handL],[armR,elbowR,handR]],8.5,"#15222c");
  lines([[hipL,kneeL],[hipR,kneeR],[armL,elbowL,handL],[armR,elbowR,handR]],7,kit.skin);
  lines([[near(kneeL,footL,.25),footL],[near(kneeR,footR,.25),footR]],7.5,kit.socks);
  lines([[hipL,near(hipL,kneeL,.6)],[hipR,near(hipR,kneeR,.6)]],10,kit.shorts);
  lines([[armL,near(armL,elbowL,.8)],[armR,near(armR,elbowR,.8)]],8,kit.sleeves);
  lines([[footL,[footL[0]+3,footL[1]+1]],[footR,[footR[0]+3,footR[1]+1]]],6.5,"#f4f7ee");
  const [sx,sy]=shoulder,[hx,hy]=hip;
  polygon(ctx,[[sx-14,sy],[sx+14,sy],[hx+11,hy+3],[hx-11,hy+3]],kit.body,"#15222c",1.6);
  ctx.font="900 15px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle=kit.stripe;ctx.fillText(kit.number,(sx+hx)/2,(sy+hy)/2-2);
  ellipse(ctx,sx,sy-6,4.5,6,kit.skin);
  ellipse(ctx,sx,sy-15,9.5,11,kit.hair);
}
// Duran duruşlar bir kez çizilip saklanır; kare başına tek çağrıdır.
const strikerImages=new Map(),strikerBox={x:-46,y:-112,w:92,h:120};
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
      drawStrikerPose(g,scene.pose,kit);
      strikerImages.set(key,image={canvas,detail});
    }
    ctx.drawImage(image.canvas,b.x,b.y,b.w,b.h);
  } else drawStrikerPose(ctx,scene.pose,kit);
  ctx.restore();
}
// Maç ve frikik sahası yalnızca değişince çizilir; koşu sürerken kare kare yenilenir.
function playRun(dialog,waiting,redraw) {
  const start=gameNow();
  if(stillMotion?.matches)return start;
  function tick(){
    if(!dialog.open||!waiting())return;
    redraw();
    if((gameNow()-start)/1000<runLength)gameFrame(tick);
  }
  gameFrame(tick);
  return start;
}
function drawRestingBall(ctx,skin) {
  ellipse(ctx,spot.x,spot.y+8,25,6,"#142f2478");
  drawBall(ctx,spot.x,spot.y,22,0,skin);
}
function draw() {
  c.drawImage(background,0,0,W,H);
  // Subtle broadcast-style light glints; drawn at low opacity.
  c.save();
  c.globalAlpha=.12+.035*Math.sin(clock*1.7);
  for(const x of [80,740]){
    const flare=c.createRadialGradient(x,52,1,x,52,50);
    flare.addColorStop(0,"#fffde7");
    flare.addColorStop(.2,"#e7ffda70");
    flare.addColorStop(1,"#e7ffda00");
    c.fillStyle=flare;c.fillRect(x-50,2,100,100);
  }
  c.restore();
  if(results.length===4&&state!=="done"){
    c.save();c.fillStyle="rgba(105,20,5,.12)";c.fillRect(0,0,W,H);
    c.strokeStyle="#ffb84e";c.lineWidth=9;c.strokeRect(6,6,W-12,H-12);
    c.font="bold 29px system-ui";c.fillStyle="#fff3b3";c.textAlign="center";
    c.fillText(tr("🔥 KRİTİK SON ŞUT"),W/2,50);c.restore();
  }
  const skin=shot?.skin??balls.get(profile.selected);
  if(shot) {
    const since=clock-shot.begin;
    drawShot(c,shot,clamp(since/shot.duration,0,1),since-shot.duration,clock,skin);
    return;
  }
  drawKeeper(keeperAt(clock),241,0,clock);
  drawStriker(c,"player",clock-runStart);
  if(state==="ready") {
    if(gesture?.swipe) {
      polygon(c,[[spot.x,spot.y],[aim.x,aim.y]],null,"#dafa586b",2);
    }
    drawAim(c,aim,power);
  }
  drawRestingBall(c,skin);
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

function primaryAction() {
  if(state==="ready"){if(gameNow()-preparedAt>=tapGuard) fire();}
  else if(state==="scored") nextShot();
  else if(state==="done"){gameBreak();reset();preparedAt=gameNow();window.gameSounds?.silence();playSound("whistle");}
}

// Bir basış tek iş yapar: beklerken başlayan basış, şut bu arada hazırlansa da top atmaz; basılı tutulan Enter yinelenmez.
// İptal edilen basış unutulur; yoksa sonraki klavye veya ekran okuyucu tıklamasını yutardı.
const forgetPress=()=>{pressedIn=null;};
kick.addEventListener("pointerdown",event=>{if(event.isPrimary!==false&&event.button===0) pressedIn=state;});
kick.addEventListener("keydown",event=>{
  if(event.key!=="Enter"&&event.key!==" ") return;
  if(!event.repeat) pressedIn=state;
  else if(event.key==="Enter") event.preventDefault();
});
kick.addEventListener("pointercancel",forgetPress);
kick.addEventListener("blur",forgetPress);
// Düğmenin dışında bırakılan basış tıklama üretmez. Dokunmada olayın hedefi düğme kalır, bu yüzden yere bakılır.
window.addEventListener("pointerup",event=>{
  const box=kick.getBoundingClientRect();
  if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom) forgetPress();
},true);
kick.addEventListener("click",()=>{
  const stale=pressedIn!==null&&pressedIn!==state;
  pressedIn=null;
  if(!stale) primaryAction();
});
// Yeni seri header button removed; game can still restart through its normal flow.
arrows.forEach(button=>button.addEventListener("click",()=>{
  if(state==="ready") target(aim.x+Number(button.dataset.x)*26,aim.y+Number(button.dataset.y)*19);
}));
powerInput.addEventListener("input",()=>{power=Number(powerInput.value);syncControls();});

function swipePower(dy){return Math.round(clamp(48+dy*.19,20,100));}
function swipeTarget(point) {
  const dx=point.x-gesture.origin.x,dy=gesture.origin.y-point.y;
  power=swipePower(dy);
  target(spot.x+dx*1.55,267-dy*.55);
}

field.addEventListener("pointerdown",event=>{
  if(event.button!==0||gesture) return;
  const origin=fieldPoint(field,event);
  if(!origin?.inside) return;
  if(state==="scored") nextShot(); // sahaya dokunmak yalnızca beklemeyi atlar
  else if(state==="ready") startGesture(event,origin);
});
function startGesture(event,origin) {
  gesture={id:event.pointerId,origin,swipe:origin.y>342};
  if(!gesture.swipe) target(origin.x,origin.y);
  field.setPointerCapture(event.pointerId);
}
field.addEventListener("pointermove",event=>{
  if(gesture?.id!==event.pointerId) return;
  const point=fieldPoint(field,event);
  if(!point) return;
  if(gesture.swipe) swipeTarget(point);
  else target(point.x,point.y);
});
field.addEventListener("pointerup",event=>{
  if(gesture?.id!==event.pointerId) return;
  const point=fieldPoint(field,event);
  if(point&&gesture.swipe&&gesture.origin.y-point.y>=42) {
    swipeTarget(point);
    fire();
  }
  gesture=null;
});
for(const name of ["pointercancel","lostpointercapture"]) {
  field.addEventListener(name,event=>{if(gesture?.id===event.pointerId) gesture=null;});
}

const vectors={ArrowLeft:[-26,0],ArrowRight:[26,0],ArrowUp:[0,-19],ArrowDown:[0,19]};
window.addEventListener("keydown",event=>{
  if(document.querySelector("dialog[open]")||event.altKey||event.metaKey||event.ctrlKey) return;
  if(Object.hasOwn(vectors,event.key)&&state==="ready"&&event.target!==powerInput) {
    event.preventDefault();
    const [dx,dy]=vectors[event.key];
    target(aim.x+dx,aim.y+dy);
  }
  if(event.code==="Space"&&!event.repeat&&document.activeElement?.tagName!=="BUTTON"&&event.target!==powerInput) {
    event.preventDefault();primaryAction();
  }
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
function drawFreeWallPlayer(ctx,x,ground,index,jumping=false){
  // Same detailed footballer proportions and white kit as the corner header.
  ctx.save();
  ctx.translate(x,ground);
  ctx.scale(.94,.94);
  ctx.lineCap="round";ctx.lineJoin="round";
  ctx.save();ctx.globalAlpha=.3;
  ellipse(ctx,0,3,17,4,"#07121b");ctx.restore();
  const limb=(points,width,color,edge="#15222c")=>{
    ctx.beginPath();ctx.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
    ctx.strokeStyle=edge;ctx.lineWidth=width+2;ctx.stroke();
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  };
  limb([-7,-38,-10,-20,-12,-3],8,"#263f74");
  limb([7,-38,10,-20,12,-3],8,"#263f74");
  limb([-10,-17,-12,-4],6,"#f5f5f4");
  limb([10,-17,12,-4],6,"#f5f5f4");
  limb([-12,-4,-17,-2],7,"#f0bb33");
  limb([12,-4,17,-2],7,"#f0bb33");
  limb([-12,-72,-18,-59,-13,-45],8,"#c98a62");
  limb([12,-72,18,-59,13,-45],8,"#c98a62");
  const shirt=ctx.createLinearGradient(-15,-76,15,-39);
  shirt.addColorStop(0,"#ffffff");shirt.addColorStop(.55,"#e6f0fa");shirt.addColorStop(1,"#9db7ce");
  polygon(ctx,[[-13,-76],[13,-76],[17,-63],[11,-38],[-11,-38],[-17,-63]],shirt,"#23354b",2);
  polygon(ctx,[[-11,-39],[11,-39],[10,-33],[-10,-33]],"#1d477a");
  ctx.strokeStyle="#2c6aa2";ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(-13,-74);ctx.lineTo(-16,-62);ctx.moveTo(13,-74);ctx.lineTo(16,-62);ctx.stroke();
  ctx.font="900 16px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle="#183c69";ctx.fillText(String(index+2),0,-57);
  ctx.fillStyle="#c98a62";ctx.fillRect(-4,-81,8,8);
  const skin=ctx.createLinearGradient(-12,-102,12,-79);
  skin.addColorStop(0,"#f3c8a4");skin.addColorStop(1,"#b97954");
  ellipse(ctx,0,-91,11,13,skin);
  ellipse(ctx,-11,-90,2.7,3.5,"#d69b76");
  ellipse(ctx,11,-90,2.7,3.5,"#d69b76");
  polygon(ctx,[[-11,-95],[-10,-103],[-4,-106],[5,-105],[11,-100],[10,-95],[4,-100],[-5,-99]],index%2?"#252a32":"#17202a");
  ctx.fillStyle="#26303a";
  ellipse(ctx,-4,-91,1,1,"#26303a");ellipse(ctx,4,-91,1,1,"#26303a");
  ctx.strokeStyle="#9b6248";ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(-3,-84);ctx.quadraticCurveTo(0,-82,3,-84);ctx.stroke();
  ctx.restore();
}
function drawFree(progress=null,freeShot=null,after=0){
  freeView=[progress,freeShot,after];
  fc.clearRect(0,0,W,H);
  fc.drawImage(background,0,0,W,H);
  const moving=progress!==null&&freeShot!==null;
  const travel=moving?clamp(progress,0,1):0,now=gameNow()/1000;
  const skin=balls.get(profile.selected)||balls.get("classic");
  // Detailed five-player defensive wall, styled like the corner-mode footballer.
  const drawWall=()=>{
    for(const [i,x] of [335,370,405,440,475].entries()){
      const jump=moving&&travel>.18&&travel<.7?Math.sin((travel-.18)/.52*Math.PI)*15:0;
      drawFreeWallPlayer(fc,x,347-jump,i,jump>0);
    }
  };
  if(moving){
    drawShot(fc,freeShot,travel,after,now,skin,{trail:!freeShot.wallBlocked,between:drawWall});
    const bounced=(travel-wallMoment)/(1-wallMoment);
    if(freeShot.wallBlocked&&bounced>=0&&bounced<.23){
      const hit=wallPath(freeShot,wallMoment);
      fc.save();fc.strokeStyle="#fff4a2";fc.lineWidth=3;
      for(let i=0;i<5;i++){
        const angle=i*Math.PI*2/5;
        fc.beginPath();fc.moveTo(hit.x+Math.cos(angle)*15,hit.y+Math.sin(angle)*15);
        fc.lineTo(hit.x+Math.cos(angle)*29,hit.y+Math.sin(angle)*29);fc.stroke();
      }
      fc.restore();
    }
  }else{
    drawKeeper(410,241,0,now,fc);
    drawWall();
    drawStriker(fc,"player",now-freeRun/1000);
    drawRestingBall(fc,skin);
  }
  if(!moving){
    drawAim(fc,freeAim,freePower,freeWall);
  }
}

watchField(freeCanvas,fc,()=>drawFree(...freeView));

function freeStatus(message){
 get("freeScore").textContent=tr("Gol: {0} / {1} · Kalan: {2}",freeGoals,freeShots,5-freeShots);
 get("freeStatus").textContent=tr(message);
}
// Nişan veya güç değişince halka hemen yenilenir; baraj riski yazıyla da söylenir.
function aimFree(){
 if(freeBusy||freeShots>=5)return;
 drawFree();
 const text=tr({"":"Barajın yanından veya üzerinden nişan al.",part:"Dikkat: halka baraja değiyor, top baraja çarpabilir.",all:"Bu şut baraja çarpar. Gücü veya nişanı değiştir."}[wallRisk(freeAim,freePower)]);
 if(get("freeStatus").textContent!==text)get("freeStatus").textContent=text;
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
 freeShots=0;freeGoals=0;freeBusy=false;freeAim={x:410,y:185};
 get("freeOutcome").hidden=true;
 get("freeKick").disabled=false;
 freeStatus("Barajın yanından veya üzerinden nişan al.");
 // Open the dialog before rendering; rendering errors must never prevent opening.
 freeOpen=true;
 if(!freeDialog.open)freeDialog.showModal();
 freeRun=gameNow();
 fitField(freeCanvas);
 try{aimFree();prepareFreeField();}catch(error){console.error("Frikik çizimi:",error);get("freeStatus").textContent=tr("Frikik açıldı. Şut çekmeyi deneyebilirsin.");}
}
get("openFree").addEventListener("click",startFree);
function closeFree(){leaveFree();freeDialog.close();}
get("closeFree").addEventListener("click",closeFree);
freeDialog.addEventListener("cancel",e=>{e.preventDefault();closeFree();});
freeDialog.addEventListener("close",()=>{if(!freeDialog.open)leaveFree();}); // geç gelirse yeni seriye dokunmaz
get("freePower").addEventListener("input",e=>{freePower=Number(e.target.value);get("freePowerText").textContent=tr("%{0}",freePower);aimFree();});
freeCanvas.addEventListener("pointerdown",e=>{
 if(freeBusy||freeShots>=5)return;
 const p=fieldPoint(freeCanvas,e);
 if(!p?.inside)return;
 freeAim={x:clamp(p.x,goal.left+12,goal.right-12),y:clamp(p.y,goal.top+12,goal.bottom-12)};
 aimFree();
});
get("freeKick").addEventListener("click",()=>{
 if(freeBusy||freeShots>=5)return;
 freeBusy=true;get("freeKick").disabled=true;
 shotTaken(freePower,freeShots===4?"lastFreeKick":null);
 get("freeOutcome").hidden=true;
 // Ana oyun ve maçla aynı sıra: sapma, varış noktası, kaleci (K-027). Baraj, topun gerçek varış noktasına bakar.
 const live=makeShot(scatter(freeAim,freePower),freePower,410,freeShots,Math.random());
 const {x,y}=live.ends,wallBlocked=hitsWall(x,y);
 const result=wallBlocked?"wall":live.outcome,scored=result==="goal",saved=result==="save",postHit=result==="post";
 const shot={...live,outcome:result,power:freePower,wallBlocked,bounceDirection:Math.random()<.5?-1:1};
 const duration=live.duration*1000;
 freeSettle=()=>{freeSettle=null;freeShots++;if(scored){freeGoals++;recordMission('free');}};
 const start=gameNow();
 freeStatus("⚽ Top kaleye gidiyor...");
 function animate(){
   if(!freeDialog.open){freeAnimation=null;return;}
   const progress=clamp((gameNow()-start)/duration,0,1);
   get("freeStatus").textContent=tr("⚽ Şut hareket ediyor · %{0}",Math.round(progress*100));
   drawFree(progress,shot);
   if(progress<1){freeAnimation=gameFrame(animate);return;}
   freeAnimation=null;
   freeSettle?.();
   freeStatus(wallBlocked?"🧱 Top baraja çarptı!":postHit?"🥅 Direkten döndü!":scored?"⚽ GOL!":saved?"🧤 Kaleci kurtardı!":"Şut dışarı gitti!");
   announce(result);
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
       if(freeShots<5){freeBusy=false;get("freeKick").disabled=false;outcome.hidden=true;prepareFreeField();}
     }
   }
   freeAnimation=gameFrame(holdResult);
   if(freeShots===5){
     get("freeStatus").textContent+=" "+tr("Seri bitti! {0} gol attın.",freeGoals);
   }
 }
 freeAnimation=gameFrame(animate);
});
get("freeRestart").addEventListener("click",()=>{closeFree();startFree();});


// Spiker (K-022). Bütün anonslar buradan geçer: aynı anda en çok bir konuşma olur ve hiçbir anons kuyruğa girmez.
// Metinler doğal okunuşla yazılır; coşkuyu hız ve ton verir. Uzatılmış "GOOOL" yalnızca ekranda kalır, ses motoru onu bozuk okur.
const commentaryLines={
 welcome:["Son Penaltı maçına hoş geldiniz! Harika bir mücadele bizi bekliyor."],
 matchReady:["Maç spikeri hazır!"],cupReady:["Turnuva spikeri hazır!"],
 matchStart:["Maç başlıyor! Üç penaltılık heyecan dolu mücadele!"],cupStart:["Turnuvada {0} başlıyor!"],
 lastShot:["Kritik son şut! Herkes nefesini tuttu!"],lastFreeKick:["Frikikte kritik son şut!"],lastCorner:["Son korner! Kritik an!"],
 goal:["Gol! Muhteşem bir vuruş!","Ve gol! Top ağlarda!","Gol! Tribünler ayakta!","Gol! İşte futbol bu!"],
 save:["Kurtardı! Müthiş refleks!","Kaleci gole izin vermiyor!","İnanılmaz bir kurtarış!"],
 miss:["Top dışarıda! Büyük fırsat kaçtı!","Dışarı gitti! Bu kez olmadı!"],
 post:["Direk! Gole ramak kaldı!","Direkten döndü! İnanılır gibi değil!"],
 wall:["Baraja çarptı!","Baraj geçit vermiyor!"],
 robotGoal:["Robot golü attı!","Gol! Bu kez robot attı!"],
 ownSave:["Kurtardın! Harika bir kurtarış!","Topu çıkardın! Müthiş refleks!"],
 robotMiss:["Robot dışarı attı!","Robot kaleyi bulamadı!"],
 header:["Harika bir kafa golü!"],volley:["Harika bir vole golü!"],mishit:["Oyuncu topu ıskaladı!"],
 champion:["Şampiyon! Kupayı kazandın!"],advanced:["Harika! Bir üst tura çıktın!"],eliminated:["Turnuvaya veda ediyoruz!"],replay:["Beraberlik! Tur tekrar oynanacak!"],
 matchWon:["Maçı kazandın!"],matchDrawn:["Maç berabere bitti!"],matchLost:["Maçı robot kazandı!"]
};
// Kalın ama doğal: ton çok düşürülünce ses robotlaşır. Coşkulu anlarda biraz daha hızlı ve canlı konuşur.
const calmVoice={rate:1.05,pitch:.85},excitedVoice={rate:1.15,pitch:.95};
const excitingEvents=new Set(["goal","header","volley","ownSave","champion","advanced","matchWon"]);
const cancelGap=150,   // ms: Android, cancel() ardından hemen gelen speak() çağrısını sessizce yutabiliyor
 lateLimit=1500,       // ms: olaydan bu kadar sonra anons ve yeniden denemesi artık başlatılmaz
 followLimit=2500,     // ms: maç sonucu, son şutun anonsunu en çok bu kadar bekler
 followLate=3000,      // ms: maç sonucu için son tarih
 startCheck=450;       // ms: bu sürede başlamayan ve motorda görünmeyen anons bir kez daha denenir
// Tek ses düğmesi (K-023): spiker, efektler ve tribün birlikte açılır, birlikte susar. Anahtarın adı eski sürümlerden kalmadır.
let soundOn=(()=>{try{return localStorage.getItem("son-penalti-spiker")==="on";}catch{return false;}})();
// commentaryTurn: her yeni olay, dil, mod veya kapatma artırır; eski sıradaki bekleyen işler kendiliğinden geçersiz olur.
let commentaryTurn=0,commentaryTimer=null,cancelledAt=-Infinity,commentaryUnlocked=false,currentSpeech=null;
const nextLine={};
const synth="speechSynthesis" in window?window.speechSynthesis:null;
// Gizli sayfada hiçbir konuşma başlamaz: sonuç, yeniden deneme ve izin denemesi de dahil.
const canSpeak=()=>soundOn&&!!synth&&!document.hidden&&!gamePaused();
const commentaryBusy=()=>!!synth&&!!(synth.speaking||synth.pending);
function chooseCommentatorVoice(){
 const spokenHere=new RegExp("^"+window.gameText.language+"([-_]|$)","i");
 // Web Speech has no standard gender field; prefer explicitly male-named voices, then the more natural engine.
 const maleHints=/(?:^|[^a-zğüşıöç])(male|daniel|david|mark|george|james|ryan|guy|alex|fred|arthur|erkek|cem|tolga|murat|ahmet|mehmet|emre|kerem|yusuf|ali|kaan|barış|baris|onur|hakan|serkan|fatih|osman|can|deniz|jorge|juan|diego|carlos|pablo|álvaro|alvaro|enrique|andrés|andres|markus|stefan|hans|conrad|killian|yannick|martin|klaus|bernd|christoph|jonas|florian|kasper|thomas|nicolas|henri|paul|claude|rémy|remy|alain|jérôme|jerome|antoine|jacques|gérard|gerard|fabrice|mathieu)(?:$|[^a-zğüşıöç])/i;
 const femaleHints=/(?:^|[^a-zğüşıöç])(female|samantha|zira|susan|hazel|karen|moira|tessa|kadın|kadin|aylin|filiz|zeynep|elif|esra|selin|ayşe|ayse|eda|seda|sibel|melis|gül|gul|dilara|emel|yelda|mónica|monica|paulina|marisol|helena|laura|sabina|elvira|dalia|lucía|lucia|conchita|penélope|penelope|anna|petra|katja|hedda|amala|seraphina|marlene|vicki|ingrid|louisa|gisela|helga|amélie|amelie|audrey|julie|hortense|denise|aurélie|aurelie|marie|virginie|sylvie|eloise|éloïse|brigitte|céline|celine|vivienne)(?:$|[^a-zğüşıöç])/i;
 const natural=/natural|neural|premium|enhanced|online|google/i;
 const score=({name})=>(femaleHints.test(name)?0:maleHints.test(name)?4:2)+Number(natural.test(name));
 return synth.getVoices().filter(voice=>spokenHere.test(voice.lang)).reduce((best,voice)=>!best||score(voice)>score(best)?voice:best,null);
}
// Süren anonsu keser, bekleyeni siler.
function hushCommentary(){
 commentaryTurn++;clearTimeout(commentaryTimer);currentSpeech=null;
 if(!commentaryBusy())return;
 cancelledAt=performance.now();
 try{synth.cancel();}catch(error){console.warn("Spiker:",error);}
}
// Yeni şut önceki anonsu geçersiz kılar; "son şut" gibi bir anonsu varsa söyler.
// iPhone konuşmaya ancak dokunma anında başlarsa izin verebilir, sonuç anonsu ise topun varışından sonra gelir. Bu yüzden
// motor boşken şutta sessiz bir konuşma denenir. İzin ancak bir konuşma gerçekten başlayınca açılmış sayılır; olmazsa sonraki şutta yeniden denenir.
function newShotCommentary(event=null){
 hushCommentary();
 if(event)commentary(event);
 if(!canSpeak()||commentaryUnlocked||commentaryBusy()||performance.now()<cancelledAt+cancelGap)return;
 attemptSpeech(()=>{
  const silent=currentSpeech=new SpeechSynthesisUtterance("");
  silent.volume=0;silent.lang=window.gameText.language;
  silent.onstart=silent.onend=()=>{commentaryUnlocked=true;};
  synth.speak(silent);
 });
}
// deadline: olayın mutlak son tarihi. Zamanlayıcı geç çalışsa da (arka plandaki sekme) eski olay konuşmaz.
function speakLine(event,args,turn,deadline,retry){
 if(turn!==commentaryTurn||performance.now()>deadline||!canSpeak())return;
 // Bu dilde ses yoksa veya tarayıcı sesleri henüz bildirmediyse susar; kaçan anons sonradan söylenmez.
 const voice=chooseCommentatorVoice();
 if(!voice)return;
 const lines=commentaryLines[event],index=nextLine[event]??0;
 if(!retry)nextLine[event]=(index+1)%lines.length;
 const line=retry?(index+lines.length-1)%lines.length:index;
 const speech=currentSpeech=new SpeechSynthesisUtterance(tr(lines[line],...args));
 // Android dili tr_TR biçiminde bildirebilir; motor tanımadığı etikette varsayılan dile düşebilir.
 speech.lang=voice.lang.replace("_","-");speech.voice=voice;speech.volume=1;
 Object.assign(speech,excitingEvents.has(event)?excitedVoice:calmVoice);
 let seen=false;
 speech.onstart=()=>{seen=commentaryUnlocked=true;window.gameSounds?.duck(2.2);}; // tribün, spiker konuşurken kısılır
 speech.onend=()=>{seen=commentaryUnlocked=true;};
 speech.onerror=({error}={})=>{seen=true;if(!["interrupted","canceled"].includes(error))console.warn("Spiker seslendirme hatası:",error);};
 if(synth.paused)synth.resume();
 synth.speak(speech);
 if(!retry)commentaryTimer=setTimeout(()=>{if(!seen&&!commentaryBusy())attemptSpeech(()=>speakLine(event,args,turn,deadline,true));},startCheck);
}
const attemptSpeech=speak=>{try{speak();}catch(error){console.warn("Spiker:",error);}};
// follow: süren anons bitince konuşur. Diğer olaylar süren anonsu keser.
function commentary(event,{args=[],follow=false}={}){
 if(!canSpeak())return;
 if(follow){commentaryTurn++;clearTimeout(commentaryTimer);}else hushCommentary();
 const turn=commentaryTurn,born=performance.now(),deadline=born+(follow?followLate:lateLimit);
 const attempt=()=>{
  const now=performance.now(),gap=cancelledAt+cancelGap-now;
  if(turn!==commentaryTurn||now>deadline||!canSpeak())return;
  if(!commentaryBusy()&&gap<=0){attemptSpeech(()=>speakLine(event,args,turn,deadline,false));return;}
  if(follow&&now-born>=followLimit){follow=false;cancelledAt=now;attemptSpeech(()=>synth.cancel());}
  commentaryTimer=setTimeout(attempt,Math.max(50,gap));
 };
 attempt();
}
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
// Kesinleşen olay: efektleri ve spiker anonsu.
function announce(event,options) {
 eventSounds[event]?.forEach(name=>playSound(name));
 commentary(event,options);
}
// Şut anı: vuruş sesi güçle sertleşir; önceki anons kesilir.
function shotTaken(shotPower,event=null) {
 playSound("kick",{level:mix(.55,1,clamp((shotPower-20)/80,0,1))});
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
function toggleSound(){
 soundOn=!soundOn;
 try{localStorage.setItem("son-penalti-spiker",soundOn?"on":"off");}catch{}
 syncSoundButtons();
 window.gameSounds?.setOn(soundOn);
 if(!soundOn){hushCommentary();return;}
 window.gameSounds?.wake();
 commentary(matchDialog.open?(matchState.cup?"cupReady":"matchReady"):freeDialog.open?"matchReady":"welcome");
}
for(const id of ["soundToggle","matchSoundToggle","freeSoundToggle"])get(id).addEventListener("click",toggleSound);
window.gameSounds?.setOn(soundOn);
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
missionDialog.innerHTML='<h2 id="missionTitle">🎯 Görevler</h2><p>Farklı modlarda görevleri tamamla, altın kazan!</p><div id="missionRows" role="region" aria-labelledby="missionTitle" tabindex="0"></div><button id="closeMissions">Kapat</button>';
missionDialog.setAttribute('aria-labelledby','missionTitle');
document.body.append(missionDialog);translatePage(missionDialog);
function renderMissions(){
 const rows=get('missionRows');if(!rows)return;
 const focused=rows!==document.activeElement&&rows.contains(document.activeElement);
 rows.replaceChildren();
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
  const row=document.createElement('div');row.style.cssText='padding:12px 0;border-bottom:1px solid #52776a';
  row.innerHTML='<strong>'+label+'</strong><div style="margin:6px 0">'+count+' / '+target+' · 🪙 '+tr('{0} altın',reward)+'</div><progress style="width:100%;accent-color:#47c981" max="'+target+'" value="'+count+'"></progress>';
  const btn=document.createElement('button');btn.textContent=tr(claimed?'Ödül alındı ✓':count>=target?'Ödülü almak için dokun':'Devam ediyor');btn.disabled=claimed||count<target;btn.style.cssText='margin-top:8px;width:100%';
  btn.onclick=()=>updateProfile(current=>{if(currentSlot(current).g!==active.g||progress(current)<target||(current.missionClaimed||[]).includes(id))return current;return {...current,gold:current.gold+reward,missionClaimed:[...(current.missionClaimed||[]),id],missionSlots:{...current.missionSlots,[slot]:{...current.missionSlots?.[slot],...replacement(current,active.g+1,key)}}};});
  if(!claimed&&count>=target){
 row.style.cssText+=';background:#174c32;border:1px solid #4ade80;border-radius:12px;padding:12px;margin:6px 0;cursor:pointer';
 row.addEventListener('click',e=>{if(e.target!==btn&&!btn.disabled)btn.click();});
 }
 row.append(btn);rows.append(row);
 }
 if(focused)focusMissions(); // basılan düğme yenilendi; klavye pencerede kalsın
}
// Yalnızca liste kayar; başlık ve "Kapat" hep ekrandadır. Odak listede durur, ok tuşları onu kaydırır (P1-6).
function focusMissions(){get('missionRows').focus({preventScroll:true});}
get('openMissions').onclick=()=>{renderMissions();missionDialog.showModal();focusMissions();get('missionRows').scrollTop=0;};
get('closeMissions').onclick=()=>missionDialog.close();

function showBoxReward(items){
 const dialog=document.createElement("dialog");
 dialog.id="boxReward";dialog.setAttribute("aria-label",tr("Yeni ürün"));
 Object.assign(dialog.style,{position:"fixed",inset:"0",margin:"0",width:"100%",height:"100%",maxWidth:"none",maxHeight:"none",border:"0",padding:"0",background:"rgba(0,0,0,.36)",color:"#fff",boxSizing:"border-box"});
 const panel=document.createElement("div");
 Object.assign(panel.style,{display:"flex",height:"100%",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"14px",textAlign:"center"});
 dialog.append(panel);document.body.append(dialog);
 let index=0;
 function draw(){
 const [key,id,map,preview]=items[index],skin=map.get(id);
 const title=document.createElement("h2");title.textContent=tr(key==="owned"?"Yeni Top":key==="ownedShirts"?"Yeni Forma":"Yeni Stadyum");
 const canvas=document.createElement("canvas");canvas.width=304;canvas.height=256;canvas.style.width="min(70vw, 56vh, 304px)";canvas.style.height="auto";const ctx=canvas.getContext("2d");ctx.scale(2,2);preview(ctx,skin);
 const name=document.createElement("p");name.textContent=tr(skin.name);
 const button=document.createElement("button");button.type="button";button.textContent=tr(index+1<items.length?"Devam etmek için dokun":"Oyuna dönmek için dokun");
 Object.assign(button.style,{background:"transparent",border:"0",color:"#fff",padding:"12px",fontSize:"16px"});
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
  const figure=document.createElement("div"),canvas=document.createElement("canvas"),name=document.createElement("h3");
  canvas.width=152;canvas.height=128;canvas.setAttribute("aria-hidden","true");preview(canvas.getContext("2d"),map.get(id));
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
window.addEventListener("pagehide",()=>pauseGame("away"));
window.addEventListener("pageshow",()=>{resumeGame("away");syncHidden();});
window.addEventListener("keydown",event=>{
 if(event.key!=="Escape"||event.repeat||event.defaultPrevented||pageCovered())return;
 event.preventDefault();
 gesture=null; // yarım kaydırma şut atmaz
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
 get("freePowerText").textContent=tr("%{0}",freePower);
 get("matchPowerText").textContent=tr("%{0}",get("matchPower").value);
 get("cornerPowerText").textContent=tr("%{0}",cornerPower);
 syncLanguageButtons();renderBoard();renderShop();renderMissions();syncSoundButtons();draw();
}
get("languageToggle").addEventListener("click",()=>{
 languageDialog.showModal();
 languageButtons.get(window.gameText.language).focus();
});
renderLanguage();
