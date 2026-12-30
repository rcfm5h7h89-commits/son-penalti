"use strict";

// Dil (K-018). Metinlerin anahtarı Türkçesidir: oyun kodu Türkçe yazar, tr() seçili dildekini döndürür.
// Yalnızca aşağıdaki "languages" listesindeki, yani eksiksiz diller seçilebilir (K-009).
// Türkçe ve İngilizce dışındaki her dil kendi dosyasındadır (locale-es.js) ve index.html'de bu dosyadan önce yüklenir.
// Yeni metin eklenince her dildeki karşılığı da eklenir; eksik kalırsa tests/dil.test.js hata verir.
// Bitmemiş dillerin sözlükleri locale-drafts.js içindedir ve oyuna yüklenmez.
(() => {
const en={
 // Ana ekran
 "Son Penaltı":"Son Penaltı",
 "Son Penaltı. Beş şutluk, giriş gerektirmeyen futbol oyunu.":"Son Penaltı. A five-shot football game, no sign-in needed.",
 "Dil":"Language","Dil seçimini kapat":"Close language selection",
 "Oyun durdu":"Game paused","Devam et":"Resume",
 "🔇 Ses Kapalı":"🔇 Sound Off","🔊 Ses Açık":"🔊 Sound On",
 "🎯 Frikik":"🎯 Free Kick","🏆 Turnuva":"🏆 Cup","🤖 Maç":"🤖 Match","🚩 Korner":"🚩 Corner","🎯 Görevler":"🎯 Missions","Dükkân":"Shop",
 "Penaltı sahası":"Penalty pitch",
 "Penaltı sahası. Kaleye dokunarak nişan alabilir veya topu yukarı doğru kaydırarak şut çekebilirsin.":"Penalty pitch. Tap the goal to aim, or swipe the ball up to shoot.",
 "Kaleye dokunarak nişan al veya topu yukarı kaydırarak şut çek.":"Tap the goal to aim, or swipe the ball up to shoot.",
 "Kayıt yapılamıyor. Oyunu kapatırsan yeni ilerlemen silinir.":"Can't save. New progress will be lost when you close the game.",
 "Skor ve şut ayarları":"Score and shot settings",
 "Gol":"Goals","Rekor":"Best","Altın":"Coins","Penaltı sonuçları":"Penalty results",
 "5 şutta 3 veya daha fazla gol at, 10 altın kazan.":"Score 3 or more goals in 5 shots to earn 10 coins.",
 "Nişan":"Aim","Nişanı ayarla":"Adjust aim",
 "Sola nişan al":"Aim left","Sağa nişan al":"Aim right","Yukarı nişan al":"Aim up","Aşağı nişan al":"Aim down",
 "Sol":"Left","Orta":"Center","Sağ":"Right",
 "Sol üst":"Top left","Orta üst":"Top center","Sağ üst":"Top right",
 "Sol alt":"Bottom left","Orta alt":"Bottom center","Sağ alt":"Bottom right",
 "Şut gücü":"Shot power","%{0}":"{0}%",
 "Ok tuşlarıyla nişan al, boşlukla şut çek.":"Aim with the arrow keys, shoot with Space.",
 "Şut çek":"Shoot","Sıradaki şut":"Next shot","Yeniden oyna":"Play again","Top havada":"Ball in flight",
 "Şut {0} / {1}":"Shot {0} / {1}","Top sende":"Your turn","Şut çekildi":"Shot taken",
 "🔥 KRİTİK SON ŞUT!":"🔥 CRUCIAL LAST SHOT!","🔥 KRİTİK SON ŞUT":"🔥 CRUCIAL LAST SHOT",
 "{0}. şut, gol":"Shot {0}, goal","{0}. şut, kurtarış":"Shot {0}, saved","{0}. şut, dışarı":"Shot {0}, missed","{0}. şut, bekliyor":"Shot {0}, not taken yet",
 "Gol!":"Goal!","Kaleci kurtardı!":"Keeper saved it!","Top dışarıda!":"Missed!","Direkten döndü!":"Off the post!",
 "+{0} altın":"+{0} coins","Seri bitti":"Series finished",
 "Seri tamamlandı. {0} / {1} gol.":"Series complete. {0} / {1} goals.","{0} altın kazandın!":"You earned {0} coins!",

 // Dükkân ve koleksiyon
 "Altının":"Your coins","Dükkânı kapat":"Close shop","Dükkân bölümleri":"Shop sections",
 "Toplar":"Balls","Kaleci Forması":"Keeper Jerseys","Stadyum":"Stadiums","🏅 Koleksiyon":"🏅 Collection","İlk formaya dön":"Default jersey",
 "Aldığın top hemen oyuna girer.":"The ball you buy is used right away.",
 "Her forma 40 altın. Seçtiğin formayı kaleci giyer.":"Each jersey costs 40 coins. Your keeper wears the one you pick.",
 "Satın aldığın stadyum oyun sahasında hemen kullanılır.":"The stadium you buy is used right away.",
 "Ücretsiz":"Free","Sahipsin":"Owned","{0} altın":"{0} coins",
 "Seçili":"Selected","Kullan":"Use","Satın al":"Buy","Altın eksik":"Not enough coins",
 "{0} seçildi.":"{0} selected.","{0} alındı ve seçildi!":"{0} bought and selected!",
 "Bu ürün için {0} altın daha gerekiyor.":"Coins still needed for this item: {0}.",
 "Kaleci ilk formasını giydi.":"The keeper is back in the default jersey.",
 "Sıradaki top":"Next ball","Sıradaki forma ve stadyum":"Next jersey and stadium",
 "{0} altın · Satın al":"{0} coins · Buy",
 "Koleksiyonuna eklendi:":"Added to your collection:","Yeni ürün":"New item","Yeni Top":"New Ball","Yeni Forma":"New Jersey","Yeni Stadyum":"New Stadium",
 "Devam etmek için dokun":"Tap to continue","Oyuna dönmek için dokun":"Tap to return to the game",

 // Maç ve turnuva
 "ÖZEL MOD":"SPECIAL MODE","YENİ MOD":"NEW MODE","Robotla Penaltı Maçı":"Penalty Match vs Robot","Maçı kapat":"Close match",
 "Maç sahası. Şut için kaleye dokun veya topu yukarı kaydır. Robot şutunda kurtarmak istediğin yönü seç.":"Match pitch. Tap the goal or swipe the ball up to shoot. When the robot shoots, choose the side you want to save.",
 "Sen":"You","Robot":"Robot","Atlas":"Atlas","RoboGol":"RoboGoal","Demir":"Iron","Turbo":"Turbo","Kaptan Bot":"Captain Bot","Şimşek":"Lightning",
 "3 penaltılık karşılaşma":"Three-round match","Penaltı {0} / 3":"Penalty {0} / 3","Maç tamamlandı":"Match finished","Maç başlamak üzere!":"The match is about to start!",
 "İlk penaltını kullanmak için kaleye nişan al.":"Aim at the goal to take your first penalty.",
 "{0}. penaltını kullan! Kaleye nişan al.":"Take penalty {0}! Aim at the goal.",
 "← Sol":"← Left","↑ Orta":"↑ Center","Sağ →":"Right →","Şut çek ⚽":"Shoot ⚽",
 "Top kaleye gidiyor…":"Ball on its way to goal…","GOL! Şimdi kaleye geç.":"GOAL! Now get in goal.","Şut dışarı gitti!":"Shot missed!",
 "{0} şut çekecek! Kurtarmak için Sol, Orta veya Sağ seç.":"{0} is about to shoot! Choose Left, Center or Right to save it.",
 "{0} şut çekiyor…":"{0} is shooting…","Robot gol attı!":"The robot scored!","Kurtardın!":"You saved it!","Robotun şutu dışarı gitti!":"The robot missed!",
 "GOL":"GOAL","KAÇTI":"MISSED","Tekrar oyna":"Play again","Kazanan: 30 altın · Beraberlik: 10 altın":"Win: 30 coins · Draw: 10 coins",
 "{0} kazandı. Bir dahaki sefere!":"{0} won. Better luck next time!","Maçı kazandın! 30 altın senin!":"You won the match! 30 coins are yours!","Berabere! 10 altın kazandın.":"It's a draw! You earned 10 coins.",
 "🏆 Turnuva Modu":"🏆 Cup Mode","Çeyrek final → Yarı final → Final":"Quarter-final → Semi-final → Final","Çeyrek final":"Quarter-final","Yarı final":"Semi-final","Final":"Final",
 "Üç rakibi yenerek kupayı kazan! Her tur 3 penaltıdan oluşur. Beraberlikte tur tekrar oynanır. Kaybedersen turnuvadan elenirsin.":"Beat three opponents to win the cup! Each round has 3 penalties. A draw is replayed. Lose and you are out.",
 "🏆 Şampiyonluk ödülü:":"🏆 Winner's prize:","100 altın":"100 coins","Turnuvaya başla":"Start the cup",
 "Yarım turnuvan: {0} · {1}/3 galibiyet":"Your unfinished cup: {0} · {1}/3 wins","· Sen {0} – {1} {2}":"· You {0} – {1} {2}","Turnuvaya devam et":"Continue the cup","Yeni turnuva başlat":"Start a new cup",
 "Yarım turnuvan silinecek. Yeni turnuva başlasın mı?":"Your unfinished cup will be deleted. Start a new one?","Evet, eskisini sil ve başla":"Yes, delete it and start","Vazgeç":"Cancel",
 "Turnuvan bu cihazda saklanır. Sayfayı kapatsan da kaldığın yerden devam edersin.":"Your cup is saved on this device. Close the page and you can still pick up where you left off.",
 "Turnuvan yalnızca bu sayfa açık kaldıkça saklanır. Sayfayı kapatır veya yenilersen silinir.":"Your cup is kept only while this page stays open. Closing or reloading the page deletes it.",
 "Kapat":"Close",
 "🏆 {0} · {1}/3 galibiyet":"🏆 {0} · {1}/3 wins","🏆 Turnuva şampiyonluğu: 100 altın":"🏆 Winning the cup: 100 coins",
 "🏆 Şampiyon oldun! 100 altın kazandın!":"🏆 You are the champion! You earned 100 coins!",
 "🏆 Turu kazandın! {0} için aşağıdaki düğmeye bas.":"🏆 You won the round! Next: {0}. Press the button below.",
 "Berabere! Aynı turu tekrar oyna.":"It's a draw! Replay this round.","Turnuvadan elendin! Yeniden katılabilirsin.":"You are out of the cup! You can enter again.",
 "Yarı Finale Geçiş →":"Go to Semi-final →","Finale Geçiş →":"Go to Final →","Turu tekrar oyna":"Replay the round","🏆 Yeni Turnuvaya Geçiş":"🏆 Start a New Cup",

 // Frikik
 "🎯 Frikik Modu":"🎯 Free Kick Mode","Frikiği kapat":"Close free kicks","Frikik sahası, kaleye dokunarak nişan al":"Free kick pitch, tap the goal to aim",
 "Gol: 0 / 0 · Kalan: 5":"Goals: 0 / 0 · Left: 5","Gol: {0} / {1} · Kalan: {2}":"Goals: {0} / {1} · Left: {2}",
 "Barajın yanından veya üzerinden nişan al.":"Aim around or over the wall.","Dikkat: halka baraja değiyor, top baraja çarpabilir.":"Careful: the ring touches the wall, so the ball may hit it.","Bu şut baraja çarpar. Gücü veya nişanı değiştir.":"This shot will hit the wall. Change the power or your aim.","⚽ Frikik Çek":"⚽ Take Free Kick","↻ Yeniden Oyna":"↻ Play Again",
 "Frikik açıldı. Şut çekmeyi deneyebilirsin.":"Free kick is open. You can try a shot.",
 "⚽ Top kaleye gidiyor...":"⚽ Ball on its way to goal...","⚽ Şut hareket ediyor · %{0}":"⚽ Shot in motion · {0}%",
 "🧱 Top baraja çarptı!":"🧱 The ball hit the wall!","🥅 Direkten döndü!":"🥅 Off the post!","⚽ GOL!":"⚽ GOAL!","🧤 Kaleci kurtardı!":"🧤 Keeper saved it!",
 "🧱 BARAJ!":"🧱 WALL!","🥅 DİREK!":"🥅 POST!","⚽ GOOOL!":"⚽ GOOOAL!","🧤 KURTARIŞ!":"🧤 SAVED!","❌ DIŞARI!":"❌ MISSED!",
 "Seri bitti! {0} gol attın.":"Series finished! Goals: {0}.",

 // Korner (menüde gizli)
 "🚩 Korner Modu":"🚩 Corner Mode","Korneri kapat":"Close corners","Korner sahası, kaleye dokunarak nişan al":"Corner pitch, tap the goal to aim",
 "Korner için kaleye nişan al.":"Aim at the goal for the corner.","🚩 Korner Kullan":"🚩 Take Corner","⚽ Kafa":"⚽ Header","🔥 Vole":"🔥 Volley",
 "OYUNCU":"PLAYER","🔥 KRİTİK SON KORNER":"🔥 CRUCIAL LAST CORNER","Topun gideceği yön joystick":"Joystick for the ball's direction",
 "Orta aç, top gelene kadar Kafa veya Vole tuşuna bir kez bas!":"Cross the ball, then press Header or Volley once before it arrives!",
 "🚩 Orta geliyor! Kafa veya Vole tuşuna bir kez bas.":"🚩 Here comes the cross! Press Header or Volley once.",
 "Top yaklaşıyor! KAFA veya VOLE tuşuna bir kez bas.":"The ball is close! Press HEADER or VOLLEY once.",
 "Top oyuncuyu geçti!":"The ball went past the player!","ISKALADIN!":"YOU MISSED IT!","❌ ISKALADI!":"❌ NO CONTACT!",
 "Vuruş seçildi!":"Strike chosen!","⚽ Kafa vuruşu!":"⚽ Header!","⚽ Vole vuruşu!":"⚽ Volley!","Yeni orta için Korner Kullan'a bas.":"Press Take Corner for a new cross.",
 "Seri tamamlandı!":"Series complete!","Seri tamamlandı! +20 altın kazandın!":"Series complete! You earned 20 coins!","🏆 4+ gol! +20 ALTIN":"🏆 4+ goals! +20 COINS",

 // Görevler
 "Farklı modlarda görevleri tamamla, altın kazan!":"Complete missions in different modes and earn coins!",
 "Ana oyunda {0} gol at":"Goals in the main game: {0}","Frikikte {0} gol at":"Goals from free kicks: {0}","Kornerde {0} gol at":"Goals from corners: {0}",
 "{0} maç kazan":"Matches won: {0}","{0} turnuva kazan":"Cups won: {0}",
 "Ödül alındı ✓":"Reward collected ✓","Ödülü almak için dokun":"Tap to collect the reward","Devam ediyor":"In progress",

 // Spiker
 "Son Penaltı maçına hoş geldiniz! Harika bir mücadele bizi bekliyor.":"Welcome to the penalty shootout! A great contest awaits us.",
 "Maç spikeri hazır!":"Your match commentator is ready!","Turnuva spikeri hazır!":"Your cup commentator is ready!",
 "Kritik son şut! Herkes nefesini tuttu!":"The crucial last shot! Everyone is holding their breath!","Frikikte kritik son şut!":"The crucial last free kick!","Son korner! Kritik an!":"Last corner! A crucial moment!",
 "Maç başlıyor! Üç penaltılık heyecan dolu mücadele!":"The match begins! Three penalties of pure excitement!","Turnuvada {0} başlıyor!":"Next in the cup: {0}!",
 "Gol! Muhteşem bir vuruş!":"Goal! What a strike!","Ve gol! Top ağlarda!":"It's a goal! Into the back of the net!","Gol! Tribünler ayakta!":"Goal! The crowd is on its feet!","Gol! İşte futbol bu!":"Goal! That's what football is about!",
 "Kurtardı! Müthiş refleks!":"Saved! Brilliant reflexes!","Kaleci gole izin vermiyor!":"The keeper says no!","İnanılmaz bir kurtarış!":"What an unbelievable save!",
 "Top dışarıda! Büyük fırsat kaçtı!":"It's off target! A big chance gone!","Dışarı gitti! Bu kez olmadı!":"It's a miss! Not this time!",
 "Direk! Gole ramak kaldı!":"Off the woodwork! So close to a goal!","Direkten döndü! İnanılır gibi değil!":"It hits the woodwork! Unbelievable!",
 "Baraja çarptı!":"Straight into the wall!","Baraj geçit vermiyor!":"The wall holds firm!",
 "Robot golü attı!":"The robot scores!","Gol! Bu kez robot attı!":"Goal! This time for the robot!",
 "Kurtardın! Harika bir kurtarış!":"You saved it! What a stop!","Topu çıkardın! Müthiş refleks!":"You kept it out! Superb reflexes!",
 "Robot dışarı attı!":"The robot misses!","Robot kaleyi bulamadı!":"The robot can't find the target!",
 "Harika bir kafa golü!":"A wonderful headed goal!","Harika bir vole golü!":"A wonderful volleyed goal!","Oyuncu topu ıskaladı!":"The player misses the ball!",
 "Şampiyon! Kupayı kazandın!":"Champion! You have won the cup!","Harika! Bir üst tura çıktın!":"Wonderful! You are through to the next round!","Turnuvaya veda ediyoruz!":"We say goodbye to the cup!",
 "Topu kaleye doğru kaydır. Ya da kaleye dokun, Şut çek'e bas.":"Swipe the ball toward the goal. Or tap the goal and press Shoot.",
 "Güç %68'i aşınca top hedeften sapabilir. Halka, topun olası varış alanını gösterir.":"Above 68% power the ball can drift off target. The ring shows where it may land.",
 "Beraberlik! Tur tekrar oynanacak!":"A draw! The round will be replayed!","Maçı kazandın!":"You have won the match!","Maç berabere bitti!":"The match ends in a draw!","Maçı robot kazandı!":"The robot has won the match!",

 // Ürün adları
 "Klasik Top":"Classic Ball","Mavi Top":"Blue Ball","Kırmızı Top":"Red Ball","Mor Top":"Purple Ball","Yeşil Top":"Green Ball","Gün Batımı":"Sunset","Turkuaz Dalga":"Turquoise Wave","Pembe Yıldız":"Pink Star","Kaplan":"Tiger",
 "Buz Kristali":"Ice Crystal","Gece Göğü":"Night Sky","Gökkuşağı":"Rainbow","Altın Kupa":"Golden Trophy","Zümrüt Yıldızı":"Emerald Star",
 "Mavi Forma":"Blue Jersey","Kırmızı Forma":"Red Jersey","Yeşil Forma":"Green Jersey","Mor Forma":"Purple Jersey","Pembe Forma":"Pink Jersey","Beyaz Forma":"White Jersey","Kraliyet Forması":"Royal Jersey",
 "🇧🇷 Brezilya Forması":"🇧🇷 Brazil Jersey","🇵🇹 Portekiz Forması":"🇵🇹 Portugal Jersey","🇦🇷 Arjantin Forması":"🇦🇷 Argentina Jersey","🇫🇷 Fransa Forması":"🇫🇷 France Jersey","🇪🇸 İspanya Forması":"🇪🇸 Spain Jersey","🇹🇷 Türkiye Forması":"🇹🇷 Türkiye Jersey",
 "Klasik Stadyum":"Classic Stadium","Gece Arenası":"Night Arena","Mavi Arena":"Blue Arena","Şampiyon Stadyumu":"Champion Stadium","Aurora Arenası":"Aurora Arena",
 "{0} Özel Top":"{0} Special Ball","{0} Özel Forma":"{0} Special Jersey","{0} Arenası":"{0} Arena",
 "{0} {1} Top":"{0} {1} Ball","{0} {1} Forma":"{0} {1} Jersey","{0} {1} Arenası":"{0} {1} Arena",
 "Özel Seri {0} Top":"Special Series {0} Ball","Özel Seri {0} Forma":"Special Series {0} Jersey","Özel Seri {0} Arenası":"Special Series {0} Arena",
 "Safir":"Sapphire","Lav":"Lava","Galaksi":"Galaxy","Gümüş":"Silver","Mercan":"Coral","Okyanus":"Ocean","Gece":"Night","Güneş":"Sun","Orman":"Forest","Buz":"Ice","Volkan":"Volcano",
 "Kutup":"Polar","Neon":"Neon","Elmas":"Diamond","Yakut":"Ruby","Ametist":"Amethyst","Fırtına":"Storm","Çöl":"Desert","Şafak":"Dawn","Ay":"Moon","Mars":"Mars","Venüs":"Venus",
 "Satürn":"Saturn","Bulut":"Cloud","Çelik":"Steel","Bronz":"Bronze","İnci":"Pearl","Zeytin":"Olive","Limon":"Lemon","Lavanta":"Lavender","Kobalt":"Cobalt","Turmalin":"Tourmaline","Kuzey":"North",
 "Nova":"Nova","Meteor":"Meteor","Prizma":"Prism","Kanyon":"Canyon","Kozmos":"Cosmos","Kristal":"Crystal","Ufuk":"Horizon","Ekinoks":"Equinox"
};

const languages={tr:null,en},names={tr:"Türkçe",en:"English"};
for(const [code,{name,texts}] of Object.entries(window.gameLocales??{})) {languages[code]=texts;names[code]=name;}
const storageKey="son-penalti-dil";
const missing=new Set();
const pageTexts=[];         // index.html'deki sabit metinler: {node, attr, key}
const gameTexts=new Map();  // oyun sırasında setText ile yazılanlar: öğe → iletiler

// Elle seçim önce gelir; tanınmayan bir seçim İngilizceye düşer ama silinmez.
// Seçim yoksa cihazın dili açılır; o dil eksiksiz değilse İngilizce.
function firstLanguage() {
 let saved=null;
 try {saved=localStorage.getItem(storageKey);} catch {}
 const wanted=saved??(navigator.languages?.[0]||navigator.language||"").toLowerCase().split(/[-_]/)[0];
 return Object.hasOwn(languages,wanted)?wanted:"en";
}
let language=firstLanguage();

// tr("Şut {0} / {1}",2,5). Metin olan değerler de çevrilir; ileti dizi olarak da verilebilir: ["{0} seçildi.","Kaplan"].
function tr(key,...args) {
 if(Array.isArray(key)) return tr(...key);
 let text=key;
 if(language!=="tr") {
  const dictionary=languages[language];
  if(Object.hasOwn(dictionary,key)) text=dictionary[key];
  else if(/\p{L}/u.test(key)) missing.add(key);
 }
 return text.replace(/\{(\d)\}/g,(_,i)=>typeof args[i]==="string"||Array.isArray(args[i])?tr(args[i]):args[i]);
}

// Dil değişince de yenilenen metin. Birden çok ileti boşlukla birleşir; ileti verilmezse öğe boşalır.
function setText(element,...messages) {
 gameTexts.set(element,messages);
 element.textContent=messages.map(message=>tr(message)).join(" ");
}

function show({node,attr,key}) {
 if(attr) node.setAttribute(attr,tr(key));
 else node.nodeValue=node.nodeValue.replace(/\S[^]*\S|\S/,()=>tr(key));
}
// root ve içindeki sabit metinleri ve etiketleri çevirir, dil değişince yeniden çevrilmek üzere saklar.
function translatePage(root) {
 const first=pageTexts.length,letters=/\p{L}/u;
 for(const element of [root,...root.querySelectorAll("*")]) {
  if(["SCRIPT","STYLE"].includes(element.tagName)) continue;
  for(const attr of ["aria-label","title"]) if(letters.test(element.getAttribute(attr)??"")) pageTexts.push({node:element,attr,key:element.getAttribute(attr)});
  for(const node of element.childNodes) if(node.nodeType===3&&letters.test(node.nodeValue)) pageTexts.push({node,key:node.nodeValue.trim()});
 }
 pageTexts.slice(first).forEach(show);
}

function setLanguage(next) {
 if(!Object.hasOwn(languages,next)) return;
 language=next;
 try {localStorage.setItem(storageKey,next);} catch {}
 document.documentElement.lang=language;
 pageTexts.forEach(show);
 gameTexts.forEach((messages,element)=>setText(element,...messages));
}

window.gameText={tr,setText,translatePage,setLanguage,missing,dictionaries:languages,names,get language(){return language;}};
document.documentElement.lang=language;
const description=document.querySelector('meta[name="description"]');
pageTexts.push({node:description,attr:"content",key:description.content});
show(pageTexts[0]);
translatePage(document.body);
})();
