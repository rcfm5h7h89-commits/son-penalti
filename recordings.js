"use strict";

// Kaydedilmiş spiker (K-041): sözler stüdyo sesiyle önceden kaydedildi, dosyaları sesler/<dil>/ içindedir. Oyun hiçbir ses hizmetine bağlanmaz.
// Burada yalnızca hangi sözün hangi dosya olduğu ve dosyaların indirilmesi vardır; çalmak sounds.js'in, zamanlama oyunun işidir.
// Kaydı olmayan dilde, Web Audio yokken veya dosyalar inmiyorsa oyun cihazın sesine döner. Aynı dilde iki ses karışmaz.
(() => {
const home=document.currentScript?.src; // tek sayfaya gömülen oyunda dosyalar yoktur; orada hiç istek atılmaz
const recorded=new Set(["tr","en","es","de","fr"]); // bütün sözleri kaydedilmiş diller
const atOnce=4,        // aynı anda inen dosya
 patience=15000,       // ms: yanıtı gelmeyen istek bu sürede bırakılır
 retryAfter=1000;      // ms: inmeyen dosya bir kez daha denenir
// Bir serinin değerleri ayrı ayrı kaydedildi; birleştirilen parçalar doğal duyulmaz.
const variants={cupStart:{"Çeyrek final":"ceyrek","Yarı final":"yari","Final":"final"},goalStreak:{3:"3",4:"4",5:"5"}};
// Önce en sık duyulacak sözler iner.
const early=["goal","save","miss","post","matchStart","ownSave","robotGoal","robotMiss","welcome","matchReady","lastShot"],late=["lastCorner","header","volley","mishit"];

const pools={...window.commentator.lines,...window.commentator.details},files=new Map();
for(const event of [...new Set([...early,...Object.keys(pools).filter(name=>!late.includes(name)),...late])])
 pools[event].forEach((line,i)=>files.set(line,{event,name:`${event}-${i+1}`}));
const names=[...files.values()].flatMap(({event,name})=>variants[event]?Object.values(variants[event]).map(value=>`${name}-${value}`):[name]);
// Sözün dosya adı; kaydı olmayan değer için null
function clipOf(line,[value]=[]) {
 const {event,name}=files.get(line)??{};
 if(!variants[event])return name??null;
 return variants[event][value]?`${name}-${variants[event][value]}`:null;
}

const loads=new Map(); // dil → {clips: ad → {promise, data}, queue, busy, failed}
const load=language=>{if(!loads.has(language))loads.set(language,{clips:new Map(),queue:[...names],busy:0,failed:false});return loads.get(language);};
const active=language=>!!home&&recorded.has(language)&&typeof fetch==="function"&&!!window.gameSounds?.usable&&!loads.get(language)?.failed;
async function download(language,name) {
 const stop=typeof AbortController==="function"?new AbortController():null,timer=setTimeout(()=>stop?.abort(),patience);
 try {
  const answer=await fetch(new URL(`sesler/${language}/${name}.mp3`,home),{signal:stop?.signal});
  if(!answer.ok)throw new Error(`${name}: ${answer.status}`);
  return await answer.arrayBuffer();
 } finally {clearTimeout(timer);}
}
// Dosya ikinci denemede de gelmezse o dilin kayıtları bu oturumda bırakılır.
function clip(language,name) {
 const state=load(language);
 if(!state.clips.has(name)) {
  const entry={data:null};
  state.clips.set(name,entry);
  entry.promise=download(language,name).catch(()=>new Promise(done=>setTimeout(done,retryAfter)).then(()=>state.failed?null:download(language,name)))
   .then(data=>entry.data=data,error=>{giveUp(language,error);return null;});
 }
 return state.clips.get(name);
}
function giveUp(language,error) {
 const state=load(language);
 if(state.failed)return;
 state.failed=true;state.queue=[];state.clips.clear();
 console.warn("Spiker kaydı kullanılamıyor, cihazın sesine geçildi:",error);
}
// Ses açıkken seçili dilin dosyalarını arka planda, sırayla indirir. Başka dile geçilirse eskisinin kalanı beklemeye alınır.
let current=null;
function prepare(language) {
 current=language;
 if(!active(language))return;
 const state=load(language);
 while(state.busy<atOnce&&state.queue.length) {
  const name=state.queue.shift();
  if(state.clips.has(name))continue; // anons beklemeden istemişti
  state.busy++;
  clip(language,name).promise.then(()=>{state.busy--;if(current===language)prepare(language);});
 }
}
const pause=()=>{current=null;}; // ses kapanınca yeni dosya istenmez
// Anonsun dosyaları: ilki gelene kadar beklenir, ötekiler ancak o ana kadar geldiyse verilir. İlki yoksa null.
async function take(language,wanted) {
 const clips=wanted.map(name=>name&&clip(language,name));
 if(!clips[0]||!await clips[0].promise)return null;
 return clips.map(entry=>entry?.data).filter(Boolean);
}
window.recordings={names,languages:[...recorded],clipOf,active,prepare,pause,take,giveUp};
})();
