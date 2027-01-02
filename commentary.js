"use strict";

// Spikerin sözleri, sesi ve tonlaması (K-022, K-038). Burada yalnızca ne söyleneceği ve nasıl söyleneceği vardır;
// ne zaman konuşulacağına oyun karar verir. Oyunun zarını kullanmaz.
// Bir anons "|" ile parçalara ayrılır: her parça ayrı hız ve tonla, araya kısa bir nefes konarak söylenir.
(() => {
const lines={
 welcome:["Son Penaltı'ya hoş geldiniz! | Harika bir gece bizi bekliyor."],
 matchReady:["Spiker hazır! | Haydi başlayalım."],cupReady:["Spiker hazır! | Kupa heyecanı başlasın."],
 matchStart:["Maç başlıyor! | Üç penaltı, | büyük heyecan!","Maç başlıyor! | Hakem düdüğünü çaldı, | gözler topta."],
 cupStart:["Turnuvada {0} başlıyor! | Kupa seni bekliyor!"],
 lastShot:["Kritik son şut! | Herkes nefesini tuttu…","Kritik son şut! | Stat sessizliğe büründü…"],
 lastFreeKick:["Son frikik! | Baraj hazır, | bakalım ne yapacak…"],lastCorner:["Son korner! | Şimdi ya da hiç…"],
 goal:["Gol! | Vay canına!","Ve gol!","Gol, gol, gol!","Evet! | Top ağlarda, gol!","Gol! | Tribünler ayakta!","İşte bu! | Gol!"],
 save:["Kurtardı!","Kaleci uçtu, | topu çıkardı!","Olamaz, | kurtardı!","Kaleci gole izin vermedi!"],
 miss:["Eyvah, | dışarı gitti!","Olmadı, | top dışarıda!","Dışarı!"],
 post:["Direk! | Gole ramak kalmıştı!","Direkten döndü! | İnanılır gibi değil!","Direk! | Bütün stadın yüreği ağzına geldi!"],
 wall:["Baraja çarptı! | Üstünden denemeli.","Baraj geçit vermedi!","Baraja takıldı, | yandan yol vardı."],
 robotGoal:["Robot golü attı! | Olsun, daha bitmedi.","Gol! | Bu kez robot sevindi.","Robot affetmedi, | gol."],
 ownSave:["Kurtardın! | Ne refleks ama!","Topu çıkardın! | Eldivenlerin harika!","Kurtardın! | Robot buna inanamıyor!"],
 robotMiss:["Robot dışarı attı! | Pili mi bitti ne?","Robot kaleyi bulamadı! | Şans senden yana."],
 header:["Gol! | Harika bir kafa vuruşu!"],volley:["Gol! | Harika bir vole!"],mishit:["Olmadı, | topu ıskaladı."],
 champion:["Şampiyon! | Kupa senin! | Bu stat bu geceyi unutmaz!"],advanced:["Bir üst tura çıktın! | Kupaya bir adım daha yaklaştın."],
 eliminated:["Turnuvaya veda ediyoruz. | Başını dik tut, | çok iyi oynadın."],replay:["Beraberlik! | Tur tekrar oynanacak, | heyecan bitmiyor!"],
 matchWon:["Maçı kazandın! | Tebrikler, | harika oynadın!","Maçı kazandın! | Robot bunu uzun süre unutmaz!"],
 matchDrawn:["Maç berabere bitti. | İki taraf da çok iyiydi."],matchLost:["Maçı robot kazandı. | Rövanşa ne dersin?"]
};
// Sonucun ardından gelen yorum: şutun gücüne, yerine ve seriye göre seçilir.
const details={
 goalStreak:["Üst üste {0} gol! | Durdurabilene aşk olsun!","Seri {0} oldu! | Bu ayaklar ateş ediyor!"],
 goalRocket:["Ne vurdu ama! | Top füze gibi gitti!","Kaleci topu göremedi bile!","Az kalsın ağlar yırtılıyordu!"],
 goalSoft:["Usulca bıraktı, | kaleci şaşırdı kaldı.","Bu kadar sakin vurulur mu?"],
 goalHigh:["Tam üst köşeye! | Oraya kimse yetişemez.","Çerçeveletip duvara asılacak bir gol!"],
 goalLow:["Yerden, | direğin dibine!","Alttan gönderdi, | kaleci yetişemedi."],
 goalPlain:["Tertemiz bir vuruş.","Kaleci yalnızca bakabildi.","İşte futbol bu!","Köşeyi çok iyi seçti."],
 saveSoft:["Şut biraz yumuşak kaldı.","Kalecinin bol bol zamanı vardı."],
 saveRocket:["Hem de o sert şutu! | İnanılır gibi değil!","Elleri yanmıştır!"],
 savePlain:["Müthiş bir refleks.","Bunu kimse beklemiyordu.","Eldivenlerine sağlık!"],
 missHigh:["Çok yükseğe kaldırdı.","Top tribünlere hediye gitti!"],
 missShort:["Biraz daha hızlı vurmalıydı."],
 missPlain:["Az farkla yandan gitti.","Olsun, | bir sonraki gol olur!"]
};
const mood={goal:"joy",header:"joy",volley:"joy",ownSave:"joy",champion:"joy",advanced:"joy",matchWon:"joy",robotMiss:"joy",matchStart:"joy",cupStart:"joy",
 lastShot:"tense",lastFreeKick:"tense",lastCorner:"tense",
 save:"sigh",miss:"sigh",post:"sigh",wall:"sigh",robotGoal:"sigh",mishit:"sigh",eliminated:"sigh",matchLost:"sigh"};

// shot: {tier (0 yumuşak … 3 bomba), x, y, goal (kale çerçevesi), streak}
function detailKind(event,shot) {
 if(!shot)return null;
 const {tier,x,y,goal,streak}=shot;
 if(event==="goal")return streak>=3?"goalStreak":tier===3?"goalRocket":tier===0?"goalSoft":y<goal.top+55&&Math.abs(x-410)>95?"goalHigh":y>goal.bottom-45?"goalLow":"goalPlain";
 if(event==="save")return tier===3?"saveRocket":tier===0?"saveSoft":"savePlain";
 if(event==="miss")return y<goal.top?"missHigh":y>goal.bottom-7?"missShort":"missPlain";
 return null;
}
// Havuzdan sıradaki söz. Başlangıç, günün saatine göre değişir; her havuz bitmeden aynı söz yinelenmez.
const turns=new Map(),start=Math.floor(Date.now()/6e4);
function next(name,pool) {const turn=turns.get(name)??start;turns.set(name,turn+1);return pool[turn%pool.length];}
let spoken=0;
// Söylenecek satırlar: [söz, değerler]. Her üç sonuçtan birinde yorum yoktur; gerçek spiker de her şutu açıklamaz.
function compose(event,args=[],shot=null) {
 const kind=detailKind(event,shot),list=[[next(event,lines[event]),args]];
 if(kind&&(kind==="goalStreak"||++spoken%3))list.push([next(kind,details[kind]),kind==="goalStreak"?[shot.streak]:[]]);
 return list;
}
// Parçanın hızı, tonu, yüksekliği ve ardından gelen nefes (ms)
function voiceOf(event,text,i,count) {
 const feel=mood[event]??"calm",hush=/…$/.test(text);
 let [rate,pitch]=feel==="joy"?i?[1.12-.03*Math.min(i,3),1.05-.03*Math.min(i,3)]:[1.04,1.13]:
  feel==="tense"?i?[.94,.96]:[1.02,1.04]:feel==="sigh"?i?[.98,.95]:[1.06,1.05]:i?[1.02,.98]:[1.03,1.03];
 if(hush){rate=.84;pitch=.9;}
 if(/\?$/.test(text))pitch+=.07;
 rate+=(text.length*7%5-2)*.01; // aynı kalıp hep aynı hızda gitmesin
 return {rate:Math.round(rate*100)/100,pitch:Math.round(pitch*100)/100,volume:hush?.85:1,breath:i===count-1?0:hush?260:/,$/.test(text)?60:/!$/.test(text)?130:190};
}

// --- Ses seçimi ---
// Yalnızca cihazın kendi sesleri: çevrim içi sesler hiç kullanılmaz, cihazda o dilin sesi yoksa spiker susar (K-038, #69 kararı).
// Erkek olduğu tahmin edilen sesler önce gelir, aralarında en doğalı seçilir (K-038). Tarayıcı cinsiyet bildirmediği için ada bakılır.
// Erkek sesi yoksa ya da yalnızca robotikse cihazdaki en doğal ses konuşur.
const maleHints=/(?:^|[^a-zğüşıöç])(male|daniel|david|mark|george|james|ryan|guy|alex|arthur|erkek|cem|tolga|murat|ahmet|mehmet|emre|kerem|yusuf|ali|kaan|barış|baris|onur|hakan|serkan|fatih|osman|can|deniz|jorge|juan|diego|carlos|pablo|álvaro|alvaro|enrique|andrés|andres|markus|stefan|hans|conrad|killian|yannick|martin|klaus|bernd|christoph|jonas|florian|kasper|thomas|nicolas|henri|paul|claude|rémy|remy|alain|jérôme|jerome|antoine|jacques|gérard|gerard|fabrice|mathieu)(?:$|[^a-zğüşıöç])/i;
const femaleHints=/(?:^|[^a-zğüşıöç])(female|samantha|zira|susan|hazel|karen|moira|tessa|kadın|kadin|aylin|filiz|zeynep|elif|esra|selin|ayşe|ayse|eda|seda|sibel|melis|gül|gul|dilara|emel|yelda|mónica|monica|paulina|marisol|helena|laura|sabina|elvira|dalia|lucía|lucia|conchita|penélope|penelope|anna|petra|katja|hedda|amala|seraphina|marlene|vicki|ingrid|louisa|gisela|helga|amélie|amelie|audrey|julie|hortense|denise|aurélie|aurelie|marie|virginie|sylvie|eloise|éloïse|brigitte|céline|celine|vivienne)(?:$|[^a-zğüşıöç])/i;
const lifelike=/natural|neural|premium|enhanced|siri|wavenet|studio|journey/i,decent=/google/i;
// Robotik motorlar ve bilgisayarların şaka sesleri
const robotic=/espeak|compact|pico|festival|mbrola|eloquence|(?:^|[^a-z])(?:fred|albert|zarvox|trinoids|bells|boing|bubbles|cellos|jester|organ|superstar|whisper|wobble|bahh|junior|ralph|kathy|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)(?:$|[^a-z])/i;
const score=({name})=>(lifelike.test(name)?6:decent.test(name)?3:0)-(robotic.test(name)?8:0)+(femaleHints.test(name)?0:.5);
const male=({name})=>maleHints.test(name)&&!femaleHints.test(name)&&!robotic.test(name);
function choose(voices,language) {
 const spokenHere=new RegExp("^"+language+"([-_]|$)","i");
 const local=voices.filter(voice=>voice.localService===true&&spokenHere.test(voice.lang)),men=local.filter(male);
 return (men.length?men:local).reduce((best,voice)=>!best||score(voice)>score(best)?voice:best,null);
}
window.commentator={lines,details,compose,voiceOf,choose,split:text=>text.split("|").map(part=>part.trim()).filter(Boolean)};
})();
