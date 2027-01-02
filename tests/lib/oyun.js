"use strict";

// Oyunu tarayıcı olmadan, dosyalarını değiştirmeden çalıştırır.
// - Hangi betiklerin yükleneceği index.html'den okunur; sürüm adı burada yazılı değildir.
// - Saat, requestAnimationFrame, setTimeout ve Math.random testin denetimindedir.
// - Çizim gerçek bir 2D tuvale yapılır ve çağrılar sayılır.

const fs = require("node:fs");
const path = require("node:path");
const {JSDOM, VirtualConsole} = require("jsdom");
const {createCanvas} = require("@napi-rs/canvas");
const {rastgele, sirayla} = require("./rastgele");
const {sesHatti, sahteWorker, kayitSunucusu} = require("./seshatti");

const KOK = path.resolve(__dirname, "..", "..");
const KAYIT = "son-penalti-ekipman";
const KARE = 1000 / 60;
const SUTOR_OLCEGI = 1.42; // game-missions-v33.js, strikerScale

// Oyunun üst düzey değişkenleri dışarıdan görünmez. Bu satır yalnızca bellekteki
// kopyanın sonuna eklenir; depodaki dosya değişmez.
const KOPRU = `
;window.__oyun={makeShot,scatter,scatterRadius,landingPoint,hitsFrame,wallRisk,hitsWall,keeperAt,keeperRules,ballPath,buildStadium,updateStadium,background,renderMatchField,draw,drawFree,shotScene,drawShot,drawNetRipple,drawKeeper,drawStriker,strikerScene,strikerPoses,updateProfile,renderShop,swipePower,swipeAim,steadySpeed,watchSwipe,defendMatch,
target(x,y){const {left,right,top,bottom}=goal;aim={x:clamp(x,left-32,right+32),y:clamp(y,top-52,bottom+26)};},
kollar:{kick(){if(state==="ready")fire();else if(state==="scored")nextShot();else if(state==="done")get("playAgain").click();},matchKick:fireMatch,freeKick:fireFree},
gucler:{get power(){return power},set power(v){power=v},get matchPower(){return matchState.power},set matchPower(v){matchState.power=v},get freePower(){return freePower},set freePower(v){freePower=v}},
// Süren kaydırmanın ekrandaki hâli: nişan, halka, güç çubuğu (null: parmak kalktı)
goster:{field(swipe){gesture=swipe;draw();},matchField(swipe){matchSwipe=swipe;renderMatchField();},freeField:aimFree},
get gesture(){return gesture},get matchSwipe(){return matchSwipe},get freeSwipe(){return freeSwipe},
goal,spot,balls,shirts,stadiums,shopCards,strikerKits,robotNames,goalsInRow,get series(){return series},get balloon(){return balloon},
get state(){return state},get nextShotIn(){return nextShotIn},get results(){return results},get aim(){return aim},
get freeAim(){return freeAim},get freeScore(){return {shots:freeShots,goals:freeGoals,busy:freeBusy}},get profile(){return profile},get matchState(){return matchState},get tournament(){return tournament},get cupMatch(){return cupMatch}};`;

function betikler(html) {
  return [...html.matchAll(/<script[^>]*\bsrc="([^"?]+)[^"]*"[^>]*><\/script>/g)].map(m => m[1]);
}

// kodDegistir: oyun kodunu bellekte değiştirir. hazirla: oyun yüklenmeden önce pencereyle çalışır.
// depoEngeli: "yontem" → getItem/setItem hata verir; "erisim" → localStorage'a dokunmak bile hata verir.
// İkisi de oyun yüklenmeden önce uygulanır.
function ac({dil = "tr-TR", kayit = null, depo = {}, tohum = 1, rafGecikmesi = 0, spiker = false, sesMotoru = {}, efekt = null, kayitlar = null, depoEngeli = null, dpr = 1, kodDegistir = kod => kod, hazirla = () => {}} = {}) {
  const html = fs.readFileSync(path.join(KOK, "index.html"), "utf8");
  const hatalar = [];
  const konsol = new VirtualConsole();
  konsol.on("jsdomError", e => hatalar.push(String(e.detail || e)));
  konsol.on("error", (...a) => hatalar.push(a.join(" ")));

  const temiz = html
    .replace(/<script[^>]*\bsrc=[^>]*><\/script>/g, "")
    .replace(/<link rel="stylesheet"[^>]*>/g, "");
  const dom = new JSDOM(temiz, {runScripts: "outside-only", url: "https://oyun.test/", virtualConsole: konsol});
  const w = dom.window;
  Object.defineProperty(w.navigator, "languages", {value: [dil]});
  Object.defineProperty(w, "devicePixelRatio", {value: dpr, configurable: true});
  Object.defineProperty(w.document, "hidden", {value: false, configurable: true}); // jsdom sayfayı gizli sayar

  if (kayit !== null) w.localStorage.setItem(KAYIT, typeof kayit === "string" ? kayit : JSON.stringify(kayit));
  for (const [anahtar, deger] of Object.entries(depo)) w.localStorage.setItem(anahtar, deger);

  // Saat
  let simdi = 0, no = 0, kareler = [], zamanlayicilar = [], efektler = null;
  w.performance.now = () => simdi;
  w.requestAnimationFrame = f => { kareler.push([++no, f]); return no; };
  w.cancelAnimationFrame = id => { kareler = kareler.filter(k => k[0] !== id); };
  w.setTimeout = (f, sure) => { zamanlayicilar.push([++no, simdi + (sure || 0), f]); return no; };
  w.clearTimeout = id => { zamanlayicilar = zamanlayicilar.filter(z => z[0] !== id); };
  // gecikme: karenin zaman damgası gerçek saatten bu kadar eskidir
  function kare(sure = KARE, gecikme = rafGecikmesi) {
    simdi += sure;
    const buKare = kareler;
    kareler = [];
    for (const [, f] of buKare) f(simdi - gecikme);
    const gelen = zamanlayicilar.filter(z => z[1] <= simdi);
    zamanlayicilar = zamanlayicilar.filter(z => z[1] > simdi);
    for (const [, , f] of gelen) f();
    efektler?.ilerle();
  }
  function ilerlet(sure, herKare) {
    const bitis = simdi + sure;
    while (simdi < bitis) { kare(); herKare?.(); }
  }
  // Koşul gerçekleşene kadar kare kare ilerler; süre dolarsa hata verir, sonsuza kadar beklemez.
  function bekle(ad, kosul, {enFazla = 5000, adim = KARE} = {}) {
    const bitis = simdi + enFazla;
    while (!kosul()) {
      if (simdi >= bitis) throw new Error(`${enFazla} ms içinde gerçekleşmedi: ${ad}`);
      kare(adim);
    }
  }

  // Tuval
  let onceki = null;
  const cizim = {toplam: 0, cagrilar: {}, sonKonum: null, konumlar: [], yaylar: [], yazilar: new Set()};
  // Oyun tuvalin çözünürlüğünü değiştirince arkadaki gerçek tuval de değişir.
  for (const [ad, ilk] of [["width", 300], ["height", 150]]) Object.defineProperty(w.HTMLCanvasElement.prototype, ad, {
    configurable: true,
    get() { return Number(this.getAttribute(ad) ?? ilk); },
    set(v) { this.setAttribute(ad, v); if (this.__tuval) this.__tuval[ad] = v; }
  });
  w.HTMLCanvasElement.prototype.getContext = function () {
    if (this.__vekil) return this.__vekil;
    const tuval = this;
    this.__tuval = createCanvas(this.width, this.height);
    const ctx = this.__tuval.getContext("2d");
    this.__vekil = new Proxy(ctx, {
      get(t, k) {
        if (k === "canvas") return tuval;
        const v = t[k];
        if (typeof v !== "function") return v;
        return (...a) => {
          cizim.toplam++;
          cizim.cagrilar[k] = (cizim.cagrilar[k] || 0) + 1;
          if (k === "fillText") cizim.yazilar.add(String(a[0]));
          if (!tuval.id) return v.apply(t, a.map(x => x?.__tuval ?? x)); // saklanan parçalar (stadyum, baş, top karesi) sahadaki yer sayılmaz
          if (k === "translate") { onceki = cizim.sonKonum; cizim.konumlar.push(cizim.sonKonum = {x: a[0], y: a[1]}); }
          if (k === "scale" && a[0] === SUTOR_OLCEGI) { cizim.konumlar.pop(); cizim.sonKonum = onceki; } // şutörün yeri top veya kaleci sayılmaz
          if (k === "arc") cizim.yaylar.push({x: a[0], y: a[1], r: a[2]});
          return v.apply(t, a.map(x => x?.__tuval ?? x));
        };
      },
      set(t, k, v) { t[k] = v; return true; }
    });
    return this.__vekil;
  };

  // jsdom'da eksik olan pencere davranışları
  const D = w.HTMLDialogElement.prototype;
  D.showModal = function () { this.setAttribute("open", ""); };
  D.close = function () {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new w.Event("close"));
  };
  w.Element.prototype.setPointerCapture = () => {};

  // Sessiz spiker: ne zaman ne söylediği kaydedilir. spiker bir liste ise cihazdaki seslerdir;
  // liste test sırasında değişebilir (seslerDegisti tarayıcının voiceschanged olayını yollar).
  // sesMotoru tarayıcının konuşma kuyruğunu taklit eder (speaking, pending, start, end, error, cancel):
  // sure: bir anonsun süresi; basla: konuşma başlayana kadar geçen süre; sus: cancel() sonrası motorun boşalma süresi;
  // yutma: cancel() ardından bu süre içinde gelen speak() sessizce kaybolur (Android); kayip: kaybolacak anonsların sırası.
  // izinGerekli: dokunma anında başlayan bir konuşma olana kadar ötekiler reddedilir (iPhone'un varsayılan modeli, cihazda
  // doğrulanmadı); izinHatasi: dokunmada bile reddedilecek ilk çağrı sayısı.
  const {sure = 1500, basla = 40, sus = 0, yutma = 0, kayip = [], izinGerekli = false} = sesMotoru;
  let {izinHatasi = 0} = sesMotoru, hareket = false, acik = !izinGerekli;
  const sesler = [], sesDinleyen = [];
  let susturma = 0, izin = 0, ustuste = 0, erken = 0;
  if (spiker) {
    w.localStorage.setItem("son-penalti-spiker", "on");
    w.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    let calan = null, kuyruk = [], iptal = -Infinity, bosalma = -Infinity;
    const siradaki = () => {
      if (calan || !kuyruk.length) return;
      const is = calan = kuyruk.shift();
      w.setTimeout(() => {
        if (calan !== is) return;
        is.kayit.basladi ??= simdi;
        is.s.onstart?.({});
        w.setTimeout(() => {
          if (calan !== is) return;
          is.kayit.bitti = simdi; // sıradaki parça başlarsa silinir: nefes arasında susan anons da bitmiştir
          calan = null;
          is.s.onend?.({});
          siradaki();
        }, sure / (is.s.parts || 1));
      }, basla);
    };
    w.speechSynthesis = {
      paused: false,
      get speaking() { return !!calan || simdi < bosalma; },
      get pending() { return kuyruk.length > 0; },
      getVoices: () => (Array.isArray(spiker) ? spiker : [{name: "Türkçe", lang: "tr-TR"}, {name: "English", lang: "en-US"}]).map(s => ({localService: true, ...s})), // tersi yazılmadıkça cihazın kendi sesi
      addEventListener(ad, f) { if (ad === "voiceschanged") sesDinleyen.push(f); },
      resume() {},
      cancel() {
        susturma++;
        iptal = simdi;
        if (calan) bosalma = simdi + sus;
        const kesilen = [calan, ...kuyruk].filter(Boolean);
        calan = null; kuyruk = [];
        for (const is of kesilen) { is.kayit.kesildi = simdi; is.s.onerror?.({error: "interrupted"}); }
      },
      speak(s) {
        if (this.speaking || this.pending) ustuste++;
        if (simdi - iptal < 150) erken++;
        let kayit = {zaman: simdi, metin: s.text, dil: s.lang, ses: s.voice?.name, hiz: s.rate, ton: s.pitch};
        // Parçalı anons (K-038) tek kayıttır: metin bütünüdür, parcalar her parçanın hızı ve tonudur; sure bütün anonsun süresidir.
        kayit.parcalar = [{metin: s.text, hiz: s.rate, ton: s.pitch, duzey: s.volume, zaman: simdi}];
        if (s.part > 0) { const bas = sesler.at(-1); delete bas.bitti; bas.metin += " " + s.text; bas.parcalar.push(...kayit.parcalar); kayit = bas; }
        else if (s.text) sesler.push(kayit); else izin++; // metinsiz çağrı yalnızca konuşma iznini açar
        if (!acik && hareket && izinHatasi-- <= 0) acik = true;
        if (!acik) { kayit.engellendi = true; w.setTimeout(() => s.onerror?.({error: "not-allowed"}), 0); return; }
        if (!s.text) { w.setTimeout(() => { s.onstart?.({}); s.onend?.({}); }, 0); return; }
        if (simdi - iptal < yutma || kayip.includes(sesler.length - 1)) { kayit.kayboldu = true; return; }
        kuyruk.push({s, kayit});
        siradaki();
      }
    };
  }

  // Efektler (sounds.js): efekt verilirse tercih açıktır ve ses hattı taklittir (tests/lib/seshatti.js).
  if (!efekt?.workerYok) w.Worker = sahteWorker(w);
  if (efekt) {
    if (efekt.acik !== false) w.localStorage.setItem("son-penalti-spiker", "on");
    efektler = sesHatti(w, {saat: () => simdi, hareket: () => hareket, ...efekt});
  }

  // Spiker kayıtları (recordings.js): verilmezse dosya yoktur ve cihazın sesi konuşur. Adres, betiğin kendi adresinden bulunur.
  const istekler = kayitlar ? kayitSunucusu(w, kayitlar) : [];
  let betik = null;
  if (kayitlar) Object.defineProperty(w.document, "currentScript", {get: () => betik && {src: new URL(betik, w.location).href}, configurable: true});

  if (depoEngeli) {
    const engel = () => { throw new w.DOMException("depolama engelli", "SecurityError"); };
    if (depoEngeli === "erisim") Object.defineProperty(w, "localStorage", {get: engel});
    else Object.assign(w.Storage.prototype, {getItem: engel, setItem: engel});
  }

  // Boyut değişimini oyuna bildiren gözlemci; boyutla(...) tetikler.
  const gozlenen = [];
  w.ResizeObserver = class { constructor(f) { this.f = f; } observe(target) { gozlenen.push([target, this.f]); } };

  w.Date.now = () => 1.8e12 + simdi; // sözlerin sırası günün saatine göre başlar; testte hep aynıdır
  hazirla(w);
  w.Math.random = rastgele(tohum);
  const dosyalar = betikler(html);
  dosyalar.forEach(dosya => {
    const kod = kodDegistir(fs.readFileSync(path.join(KOK, dosya), "utf8"), dosya);
    betik = dosya;
    w.eval(kod.includes("function makeShot(") ? kod + KOPRU : kod);
  });

  betik = null;

  // Şut düğmesi ve güç çubuğu yoktur (K-035). Şutun kendisini değil sonucunu sınayan testler, eski adlarla bu kolları kullanır:
  // tikla("kick" | "matchKick" | "freeKick") nişanı ve gücü belli şutu doğrudan atar, el("power" | "matchPower" | "freePower") gücü okur ve yazar.
  // Gerçek kaydırma parmak.test.js, nisan.test.js ve tarayici/ içinde sınanır.
  const kollar = w.__oyun.kollar, gucler = w.__oyun.gucler;
  const gucKolu = id => ({get value() { return String(gucler[id]); }, set value(v) { gucler[id] = Number(v); }, dispatchEvent() {}});
  const el = id => id in gucler ? gucKolu(id) : w.document.getElementById(id);
  // Tek bir pointer olayı; ikinci parmak için başka bir pointerId verilir.
  function isaret(id, tur, [clientX, clientY], pointerId = 1) {
    const olay = new w.MouseEvent(tur, {clientX, clientY, button: 0, bubbles: true, cancelable: true});
    Object.defineProperty(olay, "pointerId", {value: pointerId});
    Object.defineProperty(olay, "timeStamp", {value: simdi});
    el(id).dispatchEvent(olay);
  }
  // İlk noktada basar, aradakilerden geçer, sonuncuda bırakır.
  // sure: basıştan bırakışa geçen süre (ms); verilirse hız, dolayısıyla güç buna göredir (K-035).
  function surukle(id, noktalar, sure = 0) {
    isaret(id, "pointerdown", noktalar[0]);
    for (const n of noktalar.slice(1)) { simdi += sure / (noktalar.length - 1); isaret(id, "pointermove", n); }
    isaret(id, "pointerup", noktalar.at(-1));
  }
  const bas = oge => { hareket = true; try { oge.click(); } finally { hareket = false; } };
  const tikla = id => bas(id in kollar ? {click() { w.dispatchEvent(new w.Event("pointerup")); kollar[id](); }} : el(id));
  return {
    w, el, hatalar, cizim, sesler, dosyalar, oyun: w.__oyun, kare, ilerlet, bekle,
    saat: () => simdi, efektler, istekler,
    // Kare kare ilerler, aralarda bekleyen Promise'leri de bitirir: indirme ve ses çözme ancak böyle sonuçlanır.
    async akit(sure) { for (const bitis = simdi + sure; simdi < bitis;) { await new Promise(coz => setImmediate(coz)); kare(); } await new Promise(coz => setImmediate(coz)); },
    // Karelerin durduğu süre: saat ilerler, hiçbir kare ve zamanlayıcı çalışmaz.
    dur: sure => { simdi += sure; },
    gizle(gizli) {
      Object.defineProperty(w.document, "hidden", {value: gizli, configurable: true});
      w.document.dispatchEvent(new w.Event("visibilitychange"));
    },
    susturma: () => susturma, konusmaIzni: () => izin, ustuste: () => ustuste, erken: () => erken, seslerDegisti: () => sesDinleyen.forEach(f => f()),
    tikla,
    // Dil penceresinden dil seçer; kod verilmezse Türkçe ile İngilizce arasında geçer (K-018).
    dilSec(kod = w.gameText.language === "tr" ? "en" : "tr") {
      tikla("languageToggle");
      bas(w.document.querySelector(`#languageList [data-language="${kod}"]`));
    },
    // Beklemeyi atlayıp sıradaki şutu (seri bittiyse yeni seriyi) hazırlar; hemen ardından gelen basış şut atmaz (K-025).
    siradaki: () => { tikla("kick"); },
    tus: (key, code = key) => w.dispatchEvent(new w.KeyboardEvent("keydown", {key, code, bubbles: true, cancelable: true})),
    rastgele: f => { w.Math.random = f; },
    kaydedilen: () => w.localStorage.getItem(KAYIT),
    raster: id => el(id).__tuval.getContext("2d").getImageData(0, 0, 1, 1),
    // Tuvalin sayfadaki yeri ve boyutu (CSS pikseli). jsdom yerleşim hesaplamadığı için elle verilir.
    kutu: (id, {sol = 0, ust = 0, genislik, yukseklik}) => {
      el(id).getBoundingClientRect = () => ({left: sol, top: ust, width: genislik, height: yukseklik,
        right: sol + genislik, bottom: ust + yukseklik, x: sol, y: ust});
    },
    // Tuvalin sayfadaki boyutunu veya ekranın yoğunluğunu değiştirir ve tarayıcı gibi oyuna bildirir.
    boyutla(id, genislik, yukseklik, yogunluk) {
      if (yogunluk) Object.defineProperty(w, "devicePixelRatio", {value: yogunluk, configurable: true});
      this.kutu(id, {genislik, yukseklik});
      for (const [t, f] of gozlenen) if (t === el(id)) f([{target: t}]);
    },
    // Gerçek pointer olayları; oyunun iç işlev adlarına bağlı değildir.
    dokun: (id, clientX, clientY) => surukle(id, [[clientX, clientY]]),
    surukle, isaret
  };
}

const yonSec = (o, ad) => o.oyun.defendMatch(ad);
const asama = (o, ad, adim) => o.bekle("maç aşaması " + ad, () => o.oyun.matchState.phase === ad, {adim});

// Üç penaltılık maçı senaryoya göre oynar.
// oyuncuGol: köşeye atıp gol yapar, yoksa ortaya atıp kaleciye kaptırır.
// robotGol: robot gol atar, yoksa oyuncu kurtarır.
function macOyna(o, {oyuncuGol, robotGol}) {
  const bas = {sen: o.oyun.matchState.playerGoals, robot: o.oyun.matchState.robotGoals};
  for (let tur = 0; tur < 3; tur++) {
    asama(o, "player");
    o.oyun.matchState.aim = oyuncuGol ? {x: 565, y: 200} : {x: 410, y: 200};
    o.rastgele(sirayla(oyuncuGol ? 0.5 : 0.1)); // 0,5: kaleci okuyamayıp sola atlar; 0,1: topu okur
    o.tikla("matchKick");
    asama(o, "defend");
    o.rastgele(sirayla(0, 0.1, 0.1)); // robot sola atar, isabetli; doğru yön kurtarır
    yonSec(o, robotGol ? "Sağ" : "Sol");
    o.bekle("turun bitmesi", () => ["player", "done"].includes(o.oyun.matchState.phase));
  }
  asama(o, "done");
  const skor = {sen: o.oyun.matchState.playerGoals - bas.sen, robot: o.oyun.matchState.robotGoals - bas.robot};
  if (skor.sen !== (oyuncuGol ? 3 : 0) || skor.robot !== (robotGol ? 3 : 0)) throw new Error("senaryo kurulamadı: " + JSON.stringify(skor));
}

module.exports = {ac, macOyna, yonSec, asama, betikler, KOK, KAYIT};
