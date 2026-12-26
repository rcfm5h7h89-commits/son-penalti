"use strict";

// Oyunu tarayıcı olmadan, dosyalarını değiştirmeden çalıştırır.
// - Hangi betiklerin yükleneceği index.html'den okunur; sürüm adı burada yazılı değildir.
// - Saat, requestAnimationFrame, setTimeout ve Math.random testin denetimindedir.
// - Çizim gerçek bir 2D tuvale yapılır ve çağrılar sayılır.

const fs = require("node:fs");
const path = require("node:path");
const {JSDOM, VirtualConsole} = require("jsdom");
const {createCanvas} = require("@napi-rs/canvas");
const {rastgele} = require("./rastgele");

const KOK = path.resolve(__dirname, "..", "..");
const KAYIT = "son-penalti-ekipman";
const KARE = 1000 / 60;

// Oyunun üst düzey değişkenleri dışarıdan görünmez. Bu satır yalnızca bellekteki
// kopyanın sonuna eklenir; depodaki dosya değişmez.
const KOPRU = `
;window.__oyun={makeShot,buildStadium,draw,drawFree,updateProfile,renderShop,pointOnField,matchPoint,
goal,spot,balls,shirts,stadiums,shopCards,
get state(){return state},get results(){return results},get aim(){return aim},
get profile(){return profile},get matchState(){return matchState},get tournament(){return tournament}};`;

function betikler(html) {
  return [...html.matchAll(/<script[^>]*\bsrc="([^"?]+)[^"]*"[^>]*><\/script>/g)].map(m => m[1]);
}

function ac({dil = "tr-TR", kayit = null, depo = {}, tohum = 1, rafGecikmesi = 0, spiker = false} = {}) {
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

  if (kayit !== null) w.localStorage.setItem(KAYIT, typeof kayit === "string" ? kayit : JSON.stringify(kayit));
  for (const [anahtar, deger] of Object.entries(depo)) w.localStorage.setItem(anahtar, deger);

  // Saat
  let simdi = 0, no = 0, kareler = [], zamanlayicilar = [];
  w.performance.now = () => simdi;
  w.requestAnimationFrame = f => { kareler.push([++no, f]); return no; };
  w.cancelAnimationFrame = id => { kareler = kareler.filter(k => k[0] !== id); };
  w.setTimeout = (f, sure) => { zamanlayicilar.push([++no, simdi + (sure || 0), f]); return no; };
  w.clearTimeout = id => { zamanlayicilar = zamanlayicilar.filter(z => z[0] !== id); };
  function kare(sure = KARE) {
    simdi += sure;
    const buKare = kareler;
    kareler = [];
    for (const [, f] of buKare) f(simdi - rafGecikmesi);
    const gelen = zamanlayicilar.filter(z => z[1] <= simdi);
    zamanlayicilar = zamanlayicilar.filter(z => z[1] > simdi);
    for (const [, , f] of gelen) f();
  }
  function ilerlet(sure, herKare) {
    const bitis = simdi + sure;
    while (simdi < bitis) { kare(); herKare?.(); }
  }

  // Tuval
  const cizim = {toplam: 0, cagrilar: {}, sonKonum: null};
  w.HTMLCanvasElement.prototype.getContext = function () {
    if (this.__vekil) return this.__vekil;
    this.__tuval = createCanvas(this.width, this.height);
    const ctx = this.__tuval.getContext("2d");
    this.__vekil = new Proxy(ctx, {
      get(t, k) {
        const v = t[k];
        if (typeof v !== "function") return v;
        return (...a) => {
          cizim.toplam++;
          cizim.cagrilar[k] = (cizim.cagrilar[k] || 0) + 1;
          if (k === "translate") cizim.sonKonum = {x: a[0], y: a[1]};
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

  // Sessiz spiker: ne zaman ne söylediği kaydedilir.
  const sesler = [];
  if (spiker) {
    w.localStorage.setItem("son-penalti-spiker", "on");
    w.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    w.speechSynthesis = {paused: false, getVoices: () => [], addEventListener() {}, cancel() {}, resume() {},
      speak(s) { sesler.push({zaman: simdi, metin: s.text}); }};
  }

  w.Math.random = rastgele(tohum);
  const dosyalar = betikler(html);
  dosyalar.forEach((dosya, i) => {
    const kod = fs.readFileSync(path.join(KOK, dosya), "utf8");
    w.eval(i === 0 ? kod + KOPRU : kod);
  });

  const el = id => w.document.getElementById(id);
  return {
    w, el, hatalar, cizim, sesler, dosyalar, oyun: w.__oyun, kare, ilerlet,
    saat: () => simdi,
    tikla: id => el(id).click(),
    tus: (key, code = key) => w.dispatchEvent(new w.KeyboardEvent("keydown", {key, code, bubbles: true, cancelable: true})),
    rastgele: f => { w.Math.random = f; },
    kaydedilen: () => w.localStorage.getItem(KAYIT),
    raster: id => el(id).__tuval.getContext("2d").getImageData(0, 0, 1, 1),
    kutu: (id, genislik, yukseklik) => {
      el(id).getBoundingClientRect = () => ({left: 0, top: 0, width: genislik, height: yukseklik});
    }
  };
}

// Üç penaltılık maçı oynar. kazan=true: oyuncu köşeye atar, robotun şutlarını kurtarır.
// kazan=false: oyuncu ortaya atıp kaçırır, robot her şutu gole çevirir.
function macOyna(o, kazan) {
  const {sirayla} = require("./rastgele");
  const yon = ad => o.w.document.querySelector(`[data-match-direction="${ad}"]`).click();
  for (let tur = 0; tur < 3; tur++) {
    if (o.oyun.matchState.phase !== "player") throw new Error("beklenmeyen aşama: " + o.oyun.matchState.phase);
    o.oyun.matchState.aim = kazan ? {x: 565, y: 200} : {x: 410, y: 200};
    o.rastgele(sirayla(0.1));
    o.tikla("matchKick");
    o.ilerlet(1500);
    if (o.oyun.matchState.phase !== "defend") throw new Error("beklenmeyen aşama: " + o.oyun.matchState.phase);
    o.rastgele(sirayla(0, 0.1, 0.1)); // robot sola atar, isabetli, doğru yön kurtarır
    yon(kazan ? "Sol" : "Sağ");
    o.ilerlet(2500);
  }
}

module.exports = {ac, macOyna, betikler, KOK, KAYIT};
