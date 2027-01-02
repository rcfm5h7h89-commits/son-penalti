"use strict";

// Ses efektleri (K-023). Bütün efektler burada hesaplanır: dış dosya, lisans, indirme veya hizmet yok.
// Kaydedilmiş spiker de (K-041) aynı hattan çalar: decode, say, hush, finishClip.
// recipes: her ses için örnek dizisi üreten saf işlevler. Aynı tohumla hep aynı sesi verir, oyunun zarını (Math.random) kullanmaz.
// Oyun yalnızca setOn, wake, play, duck ve silence çağırır; ses yoksa veya engelliyse hepsi sessizce hiçbir şey yapmaz.
(() => {
const RATE=24000,TAU=Math.PI*2;
const seeded=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const samples=seconds=>new Float32Array(Math.round(seconds*RATE));
const clamp01=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp01(x);return x*x*(3-2*x);};
// Bant geçiren süzgeç. Merkez frekansı sabit ya da örnek sırasına göre değişen bir işlev olabilir.
function band(input,frequency,q,gain=1) {
 const out=new Float32Array(input.length),moving=typeof frequency==="function";
 let x1=0,x2=0,y1=0,y2=0,b=0,a1=0,a2=0;
 for(let i=0;i<input.length;i++) {
  if(i===0||moving&&i%32===0) {
   const w=TAU*Math.min(moving?frequency(i/RATE):frequency,RATE*.45)/RATE,alpha=Math.sin(w)/(2*q),a0=1+alpha;
   b=alpha/a0;a1=-2*Math.cos(w)/a0;a2=(1-alpha)/a0;
  }
  const x=input[i],y=b*(x-x2)-a1*y1-a2*y2;
  x2=x1;x1=x;y2=y1;y1=y;out[i]=y*gain;
 }
 return out;
}
const noise=(seconds,random)=>samples(seconds).map(()=>random()*2-1);
const mix=(...tracks)=>tracks[0].map((_,i)=>tracks.reduce((sum,track)=>sum+(track[i]??0),0));
// Uçları sıfıra indirir (tık sesi olmasın) ve en yüksek değeri 0,9'a getirir.
function finish(track,fadeOut=.02) {
 const fade=Math.round(fadeOut*RATE),start=Math.round(.001*RATE);let mean=0,peak=0;
 for(const v of track)mean+=v/track.length;
 for(let i=0;i<track.length;i++) {
  track[i]=(track[i]-mean)*Math.min(1,i/start)*smooth((track.length-1-i)/fade);
  peak=Math.max(peak,Math.abs(track[i]));
 }
 return track.map(v=>v*.9/peak);
}

// Topa vuruş: ayağın deriye çarpması, topun içi boş tok gövdesi ve kısa bir çim sürtünmesi.
function kick() {
 const random=seeded(11),length=.32,out=samples(length);let phase=0,hollow=0;
 for(let i=0;i<out.length;i++) {
  const t=i/RATE;
  phase+=TAU*(72+150*Math.exp(-t/.022))/RATE;hollow+=TAU*(290+90*Math.exp(-t/.02))/RATE;
  out[i]=.8*Math.sin(phase)*Math.exp(-t/.06)+.75*Math.sin(hollow)*Math.exp(-t/.036); // tok gövde küçük telefon hoparlöründe de duyulmalı
 }
 const slap=band(noise(length,random),1500,.8,3).map((v,i)=>v*Math.exp(-i/RATE/.014));
 const grass=band(noise(length,random),3600,.7,.32).map((v,i)=>v*smooth(i/RATE/.03)*Math.exp(-i/RATE/.06));
 return finish(mix(out,slap,grass),.06);
}
// Kale ağı: topun ağı germesi, ardından iplerin hışırtısı. Hışırtı tek tek ip temaslarından oluşur.
function net() {
 const random=seeded(23),length=.75,strands=samples(length);
 for(let k=0;k<150;k++) {
  const at=Math.floor((.012+.6*random()**1.9)*RATE),size=Math.floor((.003+.012*random())*RATE),level=(.35+.65*random())*Math.exp(-at/RATE/.23);
  for(let i=0;i<size&&at+i<strands.length;i++)strands[at+i]+=(random()*2-1)*level*Math.sin(Math.PI*i/size);
 }
 const rush=noise(length,random).map((v,i)=>v*.5*smooth(i/RATE/.02)*Math.exp(-i/RATE/.13));
 const swish=band(mix(strands,rush),t=>4300-2500*clamp01(t/.35),.75,1.6);
 const pull=samples(length).map((_,i)=>.3*Math.sin(TAU*95*i/RATE)*Math.exp(-i/RATE/.05));
 return finish(mix(swish,pull),.15);
}
// Hakem düdüğü: birbirine yakın iki ton, içindeki bilyenin titremesi ve nefes sesi.
function whistle(blasts) {
 const random=seeded(37),length=blasts.reduce((sum,[on,off])=>sum+on+off,0)+.05,tone=samples(length),breath=noise(length,random);
 let from=0,p1=0,p2=0;
 for(const [on,off] of blasts) {
  const start=Math.round(from*RATE),count=Math.round((on+.05)*RATE);
  for(let i=0;i<count&&start+i<tone.length;i++) {
   const t=i/RATE,trill=Math.sin(TAU*(36+3*Math.sin(TAU*2.1*t))*t),level=smooth(t/.018)*smooth((on+.045-t)/.045);
   const f=2920*(1-.055*Math.exp(-t/.02))+75*trill;
   p1+=TAU*f/RATE;p2+=TAU*f*1.062/RATE;
   tone[start+i]=level*(.72+.28*trill)*(.62*Math.sin(p1)+.4*Math.sin(p2)+.1*Math.sin(p1*2));
  }
  for(let i=start;i<Math.min(start+Math.round((on+off)*RATE),breath.length);i++)breath[i]*=smooth((i-start)/RATE/.02)*smooth((on+.03-(i-start)/RATE)/.05);
  from+=on+off;
 }
 return finish(mix(tone,band(breath,3100,1.2,.35)),.03);
}
// Kalabalık: farklı perdelerde çok sayıda insan sesi, ağız boşluğunun (formant) süzgecinden geçer; üstüne nefes ve alkış eklenir.
function crowd({seconds,seed,voices,low,high,glide,formants,level,air,claps=0,clapLevel=.5}) {
 const random=seeded(seed),throat=samples(seconds),hands=samples(seconds);
 for(let k=0;k<voices;k++) {
  const base=low*(high/low)**random(),late=random()*.16,own=.5+.5*random(),drift=3+4*random(),depth=.012+.02*random();
  let phase=random();
  for(let i=0;i<throat.length;i++) {
   const t=i/RATE;
   phase+=base*glide(clamp01(t/seconds))*(1+depth*Math.sin(TAU*drift*t+k))/RATE;
   if(phase>=1)phase-=1;
   throat[i]+=(1-2*phase)*own*level(clamp01((t-late)/(seconds-late)));
  }
 }
 const hiss=noise(seconds,random).map((v,i)=>v*air*Math.sqrt(voices)*level(i/throat.length));
 const source=mix(throat,hiss),voice=mix(...formants.map(([f,q,g])=>band(source,f,q,g)));
 for(let k=0;k<claps*seconds;k++) {
  const at=Math.floor(random()*(hands.length-400)),loud=level(at/hands.length)*(.3+.7*random());
  for(let i=0;i<300;i++)hands[at+i]+=(random()*2-1)*loud*Math.exp(-i/55);
 }
 const clapping=band(hands,1350,.8,clapLevel*Math.sqrt(voices));
 return mix(voice,clapping);
}
const swell=(up,hold)=>x=>smooth(x/up)*(x<hold?1:(1-smooth((x-hold)/(1-hold))));
const cheer=()=>finish(crowd({seconds:3,seed:41,voices:34,low:135,high:420,glide:x=>1+.16*smooth(x/.22)-.1*x,
 formants:[[760,2.2,1],[1220,3,.7],[2700,3,.35]],level:swell(.1,.38),air:.5,claps:150,clapLevel:.75}),.4);
const groan=()=>finish(crowd({seconds:1.9,seed:53,voices:30,low:115,high:290,glide:x=>1.1-.32*smooth(x),
 formants:[[430,2.6,1],[830,3,.6],[2400,3,.08]],level:swell(.12,.34),air:.22}),.35);
// Uğultu döngüsü: sonu başına karıştırılır, döngü dikişi duyulmaz.
function murmur() {
 const loop=5,join=.8,long=crowd({seconds:loop+join,seed:67,voices:22,low:100,high:250,glide:()=>1,
  formants:[[480,1.1,1],[1050,1.4,.45]],level:x=>.82+.18*Math.sin(TAU*x*2.3),air:.8,claps:5,clapLevel:.25});
 const size=Math.round(loop*RATE),blend=Math.round(join*RATE),out=long.slice(0,size);
 for(let i=0;i<blend;i++) {const x=i/blend;out[i]=long[i]*Math.sqrt(x)+long[size+i]*Math.sqrt(1-x);}
 const peak=out.reduce((p,v)=>Math.max(p,Math.abs(v)),0);
 return out.map(v=>v*.9/peak);
}
const recipes={kick,net,whistle:()=>whistle([[.42,0]]),fullTime:()=>whistle([[.22,.13],[.22,.13],[.85,0]]),cheer,groan,murmur};

// --- Çalma ---
// Hazırlık ayrı iş parçacığında yapılır: bu dosya Worker olarak açılınca yalnızca istenen sesleri hesaplayıp yollar.
if(typeof document==="undefined"&&typeof importScripts==="function") {
 self.onmessage=({data:names})=>names.forEach(name=>{const data=recipes[name]();self.postMessage([name,data],[data.buffer]);});
 return;
}
const file=document.currentScript?.src;
const levels={kick:.85,net:.5,whistle:.26,fullTime:.26,cheer:.6,groan:.5,murmur:.11}; // düzeyler gerçek cihazda dinlenerek onaylanacak
const crowdSounds=new Set(["cheer","groan"]);
const maxPlaying=6,    // uğultu dışında aynı anda çalan ses kaynağı; yumuşak bitişi sürenler de sayılır
 wakeLimit=.25;        // sn: ses izni açılana kadar bu süreden çok geçtiyse olay artık çalınmaz
const quick=new Set(["kick","net","whistle","fullTime"]); // hazır değilse o anda hesaplanabilecek kadar kısa olanlar
let on=false,context=null,failed=false,master=null,crowdBus=null,ambience=null,preparing=false,away=false,paused=false,playing=[],fading=[],turn=0,faults=0;
// playing: süren sesler. fading: bitirilmiş ama kısılması süren kaynaklar; gerçekten bitene kadar izlenir.
let speech=[]; // spikerin çalan ve sıradaki kayıtları
const voiceLevel=.9,voiceGap=.15; // sn: iki söz arasındaki nefes
const tracks=new Map(),buffers=new Map(),variation=seeded(71);
const wanted=()=>on&&!away&&!paused&&!document.hidden;
const running=()=>wanted()&&context?.state==="running";
function buffer(name) {
 if(!buffers.has(name)) {
  if(!tracks.has(name))tracks.set(name,recipes[name]());
  const data=tracks.get(name),made=context.createBuffer(1,data.length,RATE);
  made.getChannelData(0).set(data);buffers.set(name,made);tracks.set(name,null);
 }
 return buffers.get(name);
}
// Ses açılınca örnekler bir kez hazırlanır; dokunma gerekmez. Worker yoksa sırayla, oyunu durdurmayan küçük adımlarla.
function prepare() {
 if(preparing)return;
 preparing=true;
 const missing=()=>Object.keys(recipes).filter(name=>!tracks.has(name));
 const steps=()=>{
  const name=missing()[0];
  if(!name){startAmbience();return;}
  setTimeout(()=>{try{if(!tracks.has(name))tracks.set(name,recipes[name]());steps();}catch(error){skip(error);}},30);
 };
 try {
  const worker=new Worker(file);
  worker.onmessage=({data:[name,data]})=>{
   if(!tracks.has(name))tracks.set(name,data);
   if(!missing().length){worker.terminate();startAmbience();}
  };
  worker.onerror=event=>{event.preventDefault?.();worker.terminate();steps();};
  worker.postMessage(missing());
 } catch {steps();}
}
// Ses hattı hiç kurulamadı: efekt de kayıt da çalamaz.
function fail(error){failed=true;console.warn("Ses:",error);}
// Tek efekt çalamadı: o efekt atlanır, hat ve spiker sürer. Üst üste üç hatada efektler bırakılır.
function skip(error){faults++;console.warn("Efekt:",error);}
function open() {
 const Context=window.AudioContext||window.webkitAudioContext;
 if(!Context){failed=true;return;}
 context=new Context();
 master=context.createGain();crowdBus=context.createGain();
 const limiter=context.createDynamicsCompressor();
 limiter.threshold.value=-10;limiter.ratio.value=6;
 crowdBus.connect(master);master.connect(limiter);limiter.connect(context.destination);
 // Açma ve durdurma tarayıcıda gecikebilir; geç işleyen istek son duruma uydurulur.
 context.onstatechange=()=>{
  if(running())startAmbience();
  else if(context.state==="running")suspend();       // kapalıyken veya gizliyken açıldı
  else if(context.state==="suspended")wake();        // hızlı kapat-aç: durdurma sonradan işledi
 };
}
// Tarayıcılar sesi ancak bir dokunmayla açar: wake dokunma anında çağrılır. Ses açılınca true veren bir söz döndürür.
const suspend=()=>{context.suspend().catch(()=>{});};
function wake() {
 if(!wanted()||failed)return Promise.resolve(false);
 try {
  if(!context)open();
  if(!context)return Promise.resolve(false);
  if(context.state==="running"){startAmbience();return Promise.resolve(true);}
  return Promise.resolve(context.resume()).then(()=>running(),()=>false);
 } catch(error) {fail(error);return Promise.resolve(false);}
}
function startAmbience() {
 if(ambience||!running()||!tracks.has("murmur")||faults>=3)return;
 let gain,source;
 try{gain=context.createGain();source=context.createBufferSource();source.buffer=buffer("murmur");}catch(error){skip(error);return;}
 source.loop=true;
 gain.gain.setValueAtTime(0,context.currentTime);gain.gain.linearRampToValueAtTime(levels.murmur,context.currentTime+1.2);
 source.connect(gain);gain.connect(crowdBus);source.start();
 ambience={source,gain};
}
function stop(item,fade=.08) {
 const now=context.currentTime;
 try {
  item.gain.gain.cancelScheduledValues(now);item.gain.gain.setValueAtTime(item.gain.gain.value,now);item.gain.gain.linearRampToValueAtTime(0,now+fade);
  item.source.stop(now+fade);
 } catch {}
 playing=playing.filter(other=>other!==item);
 fading.push(item);
}
function forget(item) {
 [playing,fading,speech]=[playing,fading,speech].map(list=>list.filter(other=>other!==item));
}
// Kısılmayı beklemeden, o anda keser.
function cut(item){forget(item);try{item.source.stop();}catch{}}
// rate: 1'den küçük değer daha tok, büyük değer daha tiz ve kısa duyulur.
function start(name,{delay=0,level=1,rate=1}) {
 if(!tracks.has(name)&&!quick.has(name))return; // uzun ses hazır değilse oyunu bekletmek yerine atlanır
 // Aynı anda tek tribün tepkisi: yenisi eskisini yumuşakça bitirir.
 if(crowdSounds.has(name))playing.filter(item=>crowdSounds.has(item.name)).forEach(item=>stop(item,.25));
 while(playing.length+fading.length>=maxPlaying)cut(fading[0]??playing[0]);
 const source=context.createBufferSource(),gain=context.createGain(),item={name,source,gain};
 source.buffer=buffer(name);
 if(name==="kick"||name==="net")source.playbackRate.value=rate*(.95+.1*variation()); // her vuruş biraz farklı
 gain.gain.value=levels[name]*level;
 source.connect(gain);gain.connect(crowdSounds.has(name)?crowdBus:master);
 source.onended=()=>forget(item);
 source.start(context.currentTime+delay);
 playing.push(item);
}
// Ses izni bu dokunmayla açılıyorsa kısa süre beklenir; daha geç açılırsa olay kaybolur, sonradan çalmaz.
function play(name,options={}) {
 if(!wanted()||failed||faults>=3)return;
 const now=turn,asked=performance.now();
 const go=()=>{if(now===turn&&running()&&performance.now()-asked<=wakeLimit*1000)try{start(name,options);faults=0;}catch(error){skip(error);}};
 if(running())go();else wake().then(go);
}
// Olay seslerini bitirir, uğultu sürer: yeni seri, mod değişimi.
function silence(){turn++;[...playing].forEach(item=>stop(item));}
// Tamamen susar. Kısılması süren kaynaklar da kesilir; yoksa kalan kısımları sonraki açılışta duyulurdu.
function sleep() {
 turn++;
 if(!context)return;
 for(const item of [...playing,...fading,...speech,ambience].filter(Boolean))cut(item);
 ambience=null;
 crowdBus.gain.cancelScheduledValues(context.currentTime);crowdBus.gain.setValueAtTime(1,context.currentTime);
 suspend();
}
// Spiker konuşurken tribün kısılır, sonra kendiliğinden geri gelir.
function duck(seconds) {
 if(!running())return;
 const now=context.currentTime,g=crowdBus.gain;
 g.cancelScheduledValues(now);g.setValueAtTime(g.value,now);g.linearRampToValueAtTime(.5,now+.15);
 g.setValueAtTime(.5,now+seconds);g.linearRampToValueAtTime(1,now+seconds+.6);
}
// Spiker bitmeden sustuysa tribün hemen geri gelir.
function unduck() {
 const now=context.currentTime,g=crowdBus.gain;
 g.cancelScheduledValues(now);g.setValueAtTime(g.value,now);g.linearRampToValueAtTime(1,now+.4);
}
// --- Kaydedilmiş spiker ---
// Geri çağrılı biçim eski Safari'de de çalışır; yenilerde dönen söz ayrıca hata vermesin diye susturulur.
const decode=data=>new Promise((done,lost)=>{context.decodeAudioData(data.slice(0),done,lost)?.catch?.(()=>{});});
// Kayıtları arka arkaya çalar; önceki anons kesilir. Tribün, konuşma boyunca kısılır.
function say(clips) {
 if(!running())return false;
 hush();
 let at=context.currentTime;
 for(const clip of clips) {
  const source=context.createBufferSource(),gain=context.createGain(),item={source,gain,from:at};
  source.buffer=clip;gain.gain.value=voiceLevel;
  source.connect(gain);gain.connect(master);
  source.onended=()=>forget(item);
  source.start(at);speech.push(item);
  at+=clip.duration;item.until=at;at+=voiceGap;
 }
 duck(at-voiceGap-context.currentTime);
 return true;
}
// Anonsu yumuşakça keser.
function hush() {
 if(!speech.length)return;
 const now=context.currentTime;
 for(const item of speech)try {
  const {source,gain,from}=item;
  if(from>now){source.stop();continue;}
  fading.push(item); // kısılırken sayfa gizlenirse kalanı dönünce duyulmasın
  gain.gain.setValueAtTime(gain.gain.value,now);gain.gain.linearRampToValueAtTime(0,now+.06);source.stop(now+.06);
 } catch {}
 speech=[];unduck();
}
// Süren söz biter, sıradaki başlamaz.
function finishClip() {
 const now=context?.currentTime,waiting=speech.filter(item=>item.from>now);
 if(!waiting.length)return;
 for(const {source} of waiting)try{source.stop();}catch{}
 speech=speech.filter(item=>item.from<=now);
 if(speech.length)duck(Math.max(.2,speech.at(-1).until-now));else unduck();
}
function setOn(value) {
 on=!!value;
 if(on)prepare();else sleep();
}
// Oyun duraklayınca bütün sesler kesilir, sürünce uğultu geri gelir (K-031).
function setPaused(value) {
 paused=value;
 if(paused)sleep();else wake();
}
document.addEventListener("visibilitychange",()=>{if(document.hidden)sleep();else wake();});
window.addEventListener("pagehide",()=>{away=true;sleep();});
window.addEventListener("pageshow",()=>{away=false;if(context)wake();});

window.gameSounds={RATE,recipes,setOn,setPaused,wake,play,duck,silence,decode,say,hush,finishClip,
 get talking(){return speech.length>0;},
 // Çalan anonsun bitmesine kalan süre (sn)
 get left(){return speech.length?Math.max(0,speech.at(-1).until-context.currentTime):0;},
 get usable(){return !failed&&!!(window.AudioContext||window.webkitAudioContext);},
 get status(){return {on,failed,state:context?.state??"yok",playing:playing.map(item=>item.name),fading:fading.length,ambience:!!ambience,ready:[...tracks.keys()]};},
 get output(){return master;}};
})();
