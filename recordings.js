"use strict";

// Kaydedilmiş spiker (K-041): sözler stüdyo sesiyle önceden kaydedildi, dosyaları sesler/<dil>/ içindedir. Oyun hiçbir ses hizmetine bağlanmaz.
// Burada yalnızca hangi sözün hangi dosya olduğu ve dosyaların indirilmesi vardır; çalmak sounds.js'in, zamanlama oyunun işidir.
// Kaydı olmayan dilde, Web Audio yokken veya dosyaların hiçbiri gelmiyorsa oyun cihazın sesine döner. Aynı dilde iki ses karışmaz:
// bir kayıt bir kez kullanılabildiyse tek bir dosyanın kusuru spikeri değiştirmez.
(() => {
const home=document.currentScript?.src; // tek sayfaya gömülen oyunda dosyalar yoktur; orada hiç istek atılmaz
const recorded=new Set(["tr","en","es","de","fr"]); // bütün sözleri kaydedilmiş diller
const atOnce=4,        // aynı anda inen dosya
 patience=15000,       // ms: yanıtı gelmeyen istek bu sürede bırakılır
 retryAfter=1000,      // ms: inmeyen dosya bir kez daha denenir
 later=[5000,20000,60000], // ms: yine inmezse arka planda bu aralarla yeniden istenir
 hopeless=3,           // hiçbiri çalışmadan bu kadar ayrı dosya düşerse o dilin kayıtları bırakılır
 again=[20000,60000,180000]; // ms: ağ yüzünden bırakılan dil, tek dosyayla bu aralarla yeniden yoklanır
// Bir serinin değerleri ayrı ayrı kaydedildi; birleştirilen parçalar doğal duyulmaz.
const variants={cupStart:{"Çeyrek final":"ceyrek","Yarı final":"yari","Final":"final"},goalStreak:{3:"3",4:"4",5:"5"}};
// Önce en sık duyulacak sözler iner.
const early=["goal","save","miss","post","matchStart","ownSave","robotGoal","robotMiss","welcome","matchReady","lastShot"],late=["lastCorner","header","volley","mishit"];

const pools={...window.commentator.lines,...window.commentator.details},files=new Map();
for(const event of [...new Set([...early,...Object.keys(pools).filter(name=>!late.includes(name)),...late])])
 pools[event].forEach((line,i)=>files.set(line,{event,name:`${event}-${i+1}`}));
// Aynı olayın öteki sözleri; seri değeri varsa yalnızca aynı değerdekiler.
const family=name=>name.replace(/^(\w+)-\d+/,"$1"),kin=name=>names.filter(other=>other!==name&&family(other)===family(name));
const names=[...files.values()].flatMap(({event,name})=>variants[event]?Object.values(variants[event]).map(value=>`${name}-${value}`):[name]);
// Sözün dosya adı; kaydı olmayan değer için null
function clipOf(line,[value]=[]) {
 const {event,name}=files.get(line)??{};
 if(!variants[event])return name??null;
 return variants[event][value]?`${name}-${variants[event][value]}`:null;
}

const loads=new Map(); // dil → {clips: ad → {promise, data}, queue, busy, tries: ad → düşme sayısı, got, broken: çözülemeyen adlar, proven, failed, probes, due}
const load=language=>{if(!loads.has(language))loads.set(language,{clips:new Map(),queue:[...names],busy:0,tries:new Map(),got:0,broken:new Set(),proven:false,failed:false,probes:0,due:false});return loads.get(language);};
// Kayıtlı ses bir kez çalıştıysa ses hattı sonradan bozulsa da o dil kayıtta kalır; cihazın sesi araya girmez.
const active=language=>!!home&&recorded.has(language)&&typeof fetch==="function"&&!loads.get(language)?.failed&&!!(window.gameSounds?.usable||loads.get(language)?.proven);
async function download(language,name) {
 const stop=typeof AbortController==="function"?new AbortController():null,timer=setTimeout(()=>stop?.abort(),patience);
 try {
  const answer=await fetch(new URL(`sesler/${language}/${name}.mp3`,home),{signal:stop?.signal});
  if(!answer.ok)throw new Error(`${name}: ${answer.status}`);
  return await answer.arrayBuffer();
 } finally {clearTimeout(timer);}
}
// İki kez inmeyen dosya şimdilik atlanır, dilin öteki kayıtları çalmaya devam eder.
function clip(language,name) {
 const state=load(language);
 if(!state.clips.has(name)) {
  const entry={data:null};
  state.clips.set(name,entry);
  entry.promise=download(language,name).catch(()=>new Promise(done=>setTimeout(done,retryAfter)).then(()=>state.failed?null:download(language,name)))
   .then(data=>{state.got++;return entry.data=data;},error=>{
    drop(language,name,error);
    if(!state.got&&state.tries.size>=hopeless){giveUp(language,error);probeLater(language);}
    return null;
   });
 }
 return state.clips.get(name);
}
// Kullanılamayan dosya unutulur, arka planda birkaç kez daha istenir.
function drop(language,name,error) {
 const state=load(language),round=state.tries.get(name)??0;
 state.clips.delete(name);state.tries.set(name,round+1);
 if(!round)console.warn("Spiker kaydı atlandı:",language,name,error);
 if(round<later.length)setTimeout(()=>{if(state.failed)return;state.queue.push(name);if(current===language)prepare(language);},later[round]);
}
function giveUp(language,error) {
 const state=load(language);
 if(state.failed)return;
 state.failed=true;state.queue=[];state.clips.clear();
 console.warn("Spiker kaydı kullanılamıyor, cihazın sesine geçildi:",error);
}
// Ağ sonradan gelebilir: bırakılan dil ses açıkken ve hâlâ seçiliyken tek dosyayla yoklanır, gelirse kayıtlara dönülür.
function probeLater(language) {
 const state=load(language);
 if(state.probes<again.length)setTimeout(()=>{state.due=true;probe(language);},again[state.probes++]);
}
function probe(language) {
 const state=load(language),name=names[0];
 if(!state.due||current!==language||!window.gameSounds?.usable)return;
 state.due=false;
 download(language,name).then(data=>{
  Object.assign(state,{failed:false,got:1,queue:[...names]});state.tries.clear();
  state.clips.set(name,{data,promise:Promise.resolve(data)});
  if(current===language)prepare(language);
 },()=>probeLater(language));
}
// Ses açıkken seçili dilin dosyalarını arka planda, sırayla indirir. Başka dile geçilirse eskisinin kalanı beklemeye alınır.
let current=null;
function prepare(language) {
 current=language;
 if(!active(language)){if(loads.get(language)?.failed)probe(language);return;}
 const state=load(language);
 while(state.busy<atOnce&&state.queue.length) {
  const name=state.queue.shift();
  if(state.clips.has(name))continue; // anons beklemeden istemişti
  state.busy++;
  clip(language,name).promise.then(()=>{state.busy--;if(current===language)prepare(language);});
 }
}
const pause=()=>{current=null;}; // ses kapanınca yeni dosya istenmez
const ready=(language,name)=>!!load(language).clips.get(name)?.data;
// Anonsun kayıtları (adlar). İlk söz inmediyse aynı olayın inmiş başka bir sözü söylenir, o da yoksa ilki beklenir.
// Ötekiler ancak o ana kadar geldiyse verilir. Söylenecek kayıt yoksa null.
async function take(language,[first,...rest]) {
 if(!first)return null;
 const spare=()=>kin(first).find(name=>ready(language,name)),coming=clip(language,first).promise;
 for(const name of rest)if(name)clip(language,name);
 const name=ready(language,first)?first:spare()??(await coming?first:spare());
 return name?[name,...rest.filter(other=>other&&ready(language,other))]:null;
}
// Kayıtları çözer. Çözülemeyen ilk sözün yerine aynı olayın inmiş öteki sözleri denenir.
// Bu dilde hiç çözülen yokken üç ayrı dosya çözülemediyse dilin kayıtları bırakılır; tek bozuk dosya yetmez.
async function decoded(language,[first,...rest],decode) {
 const state=load(language);let problem;
 const open=async name=>{
  const data=state.clips.get(name)?.data;
  if(!data)return null;
  try{const sound=await decode(data);state.proven=true;return sound;}catch(error){problem=error;state.broken.add(name);drop(language,name,error);return null;}
 };
 for(const name of [first,...kin(first)]) {
  const sound=await open(name);
  if(sound)return [sound,...(await Promise.all(rest.map(open))).filter(Boolean)];
 }
 if(problem&&!state.proven&&state.broken.size>=hopeless)giveUp(language,problem);
 return null;
}
const proven=language=>load(language).proven; // bu dilde kayıtlı ses bir kez çalışır hâlde görüldü
window.recordings={names,languages:[...recorded],clipOf,active,prepare,pause,take,decoded,proven};
})();
