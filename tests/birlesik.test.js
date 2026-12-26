"use strict";

// Dil, kayıt ve şut dengesi birlikte (K-016, K-017, K-018): kayıt uyarısı ve şut sonuçları iki dilde,
// dil değişirken ödül bir kez yazılır.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac, macOyna, KAYIT} = require("./lib/oyun");
const {sirayla} = require("./lib/rastgele");

const YEDEK = KAYIT + "-yedek";
const DILLER = [["tr-TR", 0], ["en-US", 1]];
const degistir = o => o.tikla("languageToggle");
const altinEkle = (o, n) => o.oyun.updateProfile(p => ({...p, gold: p.gold + n}));
const profil = (o, anahtar) => { const k = JSON.parse(o.w.localStorage.getItem(anahtar)); return anahtar === YEDEK ? k.profile : k; };

// --- Kayıt uyarısı ---
const UYARI = ["Kayıt yapılamıyor. Oyunu kapatırsan yeni ilerlemen silinir.", "Can't save. New progress will be lost when you close the game."];
for (const [dil, sira] of DILLER) {
  test(`Kayıt uyarısı ${dil}: doğru dilde çıkar, dil değişince çevrilir, dil seçimi kaydı etkilemez`, () => {
    const o = ac({dil, kayit: {gold: 420, owned: ["classic"], selected: "classic"}});
    const gor = () => [o.el("saveWarning").hidden, o.el("saveWarning").textContent, o.oyun.profile.gold];
    const asil = o.w.Storage.prototype.setItem;
    o.w.Storage.prototype.setItem = () => { throw new o.w.DOMException("dolu", "QuotaExceededError"); };
    assert.deepEqual(gor(), [true, UYARI[sira], 420]);
    degistir(o);
    assert.equal(o.el("saveWarning").hidden, true, "dil tercihi yazılamayınca ilerleme uyarısı çıkmamalı");
    degistir(o);
    altinEkle(o, 5);
    assert.deepEqual(gor(), [false, UYARI[sira], 425]);
    assert.equal(o.el("saveWarning").getAttribute("role"), "alert");
    degistir(o);
    assert.deepEqual(gor(), [false, UYARI[1 - sira], 425], "uyarı açıkken de çevrilmeli ve açık kalmalı");
    altinEkle(o, 5);
    assert.deepEqual(gor(), [false, UYARI[1 - sira], 430]);
    // Engel kalkınca yalnız dil değiştirmek uyarıyı kapatmaz; ilk kayıt birikenlerin hepsini yazar ve kapatır
    o.w.Storage.prototype.setItem = asil;
    degistir(o);
    assert.deepEqual(gor(), [false, UYARI[sira], 430]);
    altinEkle(o, 1);
    assert.deepEqual(gor(), [true, UYARI[sira], 431]);
    assert.deepEqual([profil(o, KAYIT).gold, profil(o, YEDEK).gold], [431, 431]);
    assert.deepEqual(o.hatalar, []);
  });
}

// --- Şut sonuçları ---
// [nişan, güç, zar, sonuç, Türkçe, İngilizce]
const ANA = [
  [[560, 200], 68, 0.7, "goal", "Gol!", "Goal!"],
  [[410, 200], 68, 0.1, "save", "Kaleci kurtardı!", "Keeper saved it!"],
  [[640, 200], 68, 0.5, "miss", "Top dışarıda!", "Missed!"],
  [[226, 200], 68, 0.5, "post", "Direkten döndü!", "Off the post!"],
  // %93'ün üstünde top nişanın üstüne çıkar, %33'ün altında altına iner: %68'de gol olan nişan olmayabilir
  [[560, 135], 68, 0.7, "goal", "Gol!", "Goal!"],
  [[560, 135], 100, 0.5, "post", "Direkten döndü!", "Off the post!"],
  [[560, 110], 68, 0.5, "post", "Direkten döndü!", "Off the post!"],
  [[560, 120], 100, 0.5, "miss", "Top dışarıda!", "Missed!"],
  [[560, 240], 68, 0.7, "goal", "Gol!", "Goal!"],
  [[560, 240], 20, 0.7, "miss", "Top dışarıda!", "Missed!"]
];
const FRIKIK = [
  [[560, 200], 0.5, "⚽ GOL!", "⚽ GOAL!", "⚽ GOOOL!", "⚽ GOOOAL!"],
  [[410, 150], 0.1, "🧤 Kaleci kurtardı!", "🧤 Keeper saved it!", "🧤 KURTARIŞ!", "🧤 SAVED!"],
  [[410, 270], 0.5, "🧱 Top baraja çarptı!", "🧱 The ball hit the wall!", "🧱 BARAJ!", "🧱 WALL!"],
  [[594, 200], 0.5, "🥅 Direkten döndü!", "🥅 Off the post!", "🥅 DİREK!", "🥅 POST!"],
  [[640, 200], 0.5, "Şut dışarı gitti!", "Shot missed!", "❌ DIŞARI!", "❌ MISSED!"]
];
const MAC = [
  [[565, 200], 0.5, "GOL! Şimdi kaleye geç.", "GOAL! Now get in goal."],
  [[410, 200], 0.1, "Kaleci kurtardı!", "Keeper saved it!"],
  [[640, 200], 0.5, "Şut dışarı gitti!", "Shot missed!"],
  [[226, 200], 0.5, "Şut dışarı gitti!", "Shot missed!"]
];

for (const [dil, sira] of DILLER) {
  test(`Ana oyunda her şut sonucu ${dil} doğru yazılır; dil top havadayken değişse de sonuç aynıdır`, () => {
    for (const [[x, y], guc, zar, sonuc, ...metin] of ANA) for (const degisir of [false, true]) {
      const ad = `(${x}, ${y}) %${guc}${degisir ? ", dil değişir" : ""}`, o = ac({dil});
      o.el("power").value = guc;
      o.el("power").dispatchEvent(new o.w.Event("input"));
      o.oyun.target(x, y);
      o.rastgele(sirayla(zar));
      o.tikla("kick");
      o.ilerlet(150);
      if (degisir) degistir(o);
      o.bekle("şut", () => o.oyun.state !== "flying");
      const simdi = degisir ? 1 - sira : sira;
      assert.equal([...o.oyun.results].join(), sonuc, ad);
      assert.ok(o.el("result").textContent.startsWith(metin[simdi]), `${ad}: ${o.el("result").textContent}`);
      degistir(o);
      assert.ok(o.el("result").textContent.startsWith(metin[1 - simdi]), `${ad}: ${o.el("result").textContent}`);
      assert.deepEqual([o.hatalar, [...o.w.gameText.missing]], [[], []]);
    }
  });

  test(`Maçta ve frikikte her şut sonucu ${dil} doğru yazılır`, () => {
    for (const [[x, y], zar, ...metin] of MAC) {
      const o = ac({dil});
      o.tikla("openMatch");
      Object.assign(o.oyun.matchState.aim, {x, y});
      o.rastgele(sirayla(zar));
      o.tikla("matchKick");
      o.bekle("maç şutu", () => o.oyun.matchState.phase === "playerResult");
      assert.equal(o.el("matchStatus").textContent, metin[sira], `maç (${x}, ${y})`);
      assert.deepEqual([...o.w.gameText.missing], []);
    }
    for (const [[x, y], zar, tr, en, trBuyuk, enBuyuk] of FRIKIK) {
      const o = ac({dil}), buyuk = [trBuyuk, enBuyuk][sira];
      o.tikla("openFree");
      Object.assign(o.oyun.freeAim, {x, y});
      o.rastgele(sirayla(zar));
      o.tikla("freeKick");
      o.bekle("frikik", () => !o.el("freeOutcome").hidden);
      assert.equal(o.el("freeStatus").textContent, [tr, en][sira], `frikik (${x}, ${y})`);
      assert.equal(o.el("freeOutcome").textContent, buyuk);
      assert.ok(o.cizim.yazilar.has(buyuk.replace(/^\P{L}+/u, "")), "tuvalde de aynı sonuç yazmalı");
      assert.deepEqual([...o.w.gameText.missing], []);
    }
  });
}

// --- Ödül bir kez yazılır ---
// Ana kayda ve yedeğe yazılan altının her artışı tutulur.
function artislar(o) {
  const asil = o.w.Storage.prototype.setItem, son = {}, liste = {[KAYIT]: [], [YEDEK]: []};
  for (const k of [KAYIT, YEDEK]) son[k] = profil(o, k).gold;
  o.w.Storage.prototype.setItem = function (k, v) {
    asil.call(this, k, v);
    if (!(k in liste)) return;
    const altin = profil(o, k).gold;
    if (altin !== son[k]) liste[k].push(altin - son[k]);
    son[k] = altin;
  };
  return () => { assert.deepEqual(liste[YEDEK], liste[KAYIT], "yedek ana kayıtla aynı olmalı"); return liste[KAYIT]; };
}
const kayitli = ek => ({gold: 50, legacyGold: 0, owned: ["classic"], selected: "classic", ...ek});

test("Ana seri: dil her şutta, top havadayken ve ödülden sonra değişir, 10 altın bir kez yazılır", () => {
  const o = ac({kayit: kayitli()}), yazilan = artislar(o);
  for (let i = 0; i < 5; i++) {
    o.oyun.target(560, 200);
    o.rastgele(sirayla(0.7));
    degistir(o);
    o.tikla("kick");
    o.ilerlet(150);
    degistir(o);
    o.bekle("şut", () => { degistir(o); return o.oyun.state !== "flying"; });
    for (let n = 0; n < 3; n++) degistir(o);
    if (i < 4) o.tikla("kick");
  }
  assert.deepEqual([o.oyun.state, o.oyun.profile.gold, o.oyun.profile.missionGoals], ["done", 60, 5]);
  o.ilerlet(3000);
  degistir(o);
  assert.deepEqual(yazilan(), [10]);
  assert.deepEqual(o.hatalar, []);
});

test("Maç ve turnuva: dil maçların arasında ve bittikten sonra değişir, ödüller bir kez yazılır", () => {
  const o = ac({kayit: kayitli()}), yazilan = artislar(o);
  const oyna = sonuc => { macOyna(o, sonuc); degistir(o); degistir(o); o.ilerlet(2000); degistir(o); };
  o.tikla("openMatch");
  oyna({oyuncuGol: true, robotGol: false});
  assert.deepEqual(yazilan(), [30]);
  o.tikla("restartMatch");
  oyna({oyuncuGol: true, robotGol: true});
  o.tikla("closeMatch");
  degistir(o);
  assert.deepEqual(yazilan(), [30, 10]);
  o.tikla("openTournament");
  o.tikla("startTournament");
  for (let tur = 0; tur < 3; tur++) { if (tur) o.tikla("restartMatch"); oyna({oyuncuGol: true, robotGol: false}); }
  o.tikla("closeMatch");
  degistir(o);
  assert.deepEqual(yazilan(), [30, 10, 100]);
  assert.deepEqual([o.oyun.profile.gold, o.oyun.profile.missionStats.match, o.oyun.profile.missionStats.cup], [190, 1, 1]);
  assert.deepEqual(o.hatalar, []);
});

// Kilidi başka bir sekme tutuyormuş gibi iş bekler; birak() sıradakileri çalıştırır.
function bekleyenKilit() {
  const sira = [];
  return {
    hazirla: w => Object.defineProperty(w.navigator, "locks", {value: {request: (ad, is) => new Promise((tamam, hata) => {
      sira.push(() => { try { tamam(is()); } catch (e) { hata(e); } });
    })}}),
    birak: () => { while (sira.length) sira.shift()(); },
    bekleyen: () => sira.length
  };
}
test("Görev ödülü kilit beklerken dil değişir ve düğmeye yeniden basılır: ödül bir kez yazılır", () => {
  const kilit = bekleyenKilit();
  const o = ac({kayit: kayitli({missionGoals: 12}), hazirla: kilit.hazirla});
  kilit.birak();
  const yazilan = artislar(o), dugme = () => [...o.w.document.querySelectorAll("#missionRows button")].find(d => !d.disabled);
  o.tikla("openMissions");
  assert.equal(dugme().textContent, "Ödülü almak için dokun");
  dugme().click();
  o.tikla("closeMissions");
  degistir(o);
  o.tikla("openMissions");
  assert.equal(dugme().textContent, "Tap to collect the reward");
  dugme().click(); // ilk istek hâlâ bekliyor, düğme yeni dilde yeniden çizildi
  assert.equal(kilit.bekleyen(), 2);
  assert.deepEqual(yazilan(), []);
  kilit.birak();
  const odul = yazilan();
  assert.equal(odul.length, 1);
  assert.equal(o.oyun.profile.gold, 50 + odul[0]);
  assert.equal(o.oyun.profile.missionClaimed.length, 1);
  assert.deepEqual(o.hatalar, []);
});

test("Seri ödülü kilit beklerken dil değişir: altın sonradan bir kez yazılır ve yeni dilde görünür", () => {
  const kilit = bekleyenKilit();
  const o = ac({kayit: kayitli(), hazirla: kilit.hazirla});
  kilit.birak();
  const yazilan = artislar(o);
  for (let i = 0; i < 5; i++) {
    o.oyun.target(560, 200);
    o.rastgele(sirayla(0.7));
    o.tikla("kick");
    o.bekle("şut", () => o.oyun.state !== "flying");
    if (i < 4) o.tikla("kick");
  }
  degistir(o); degistir(o); degistir(o);
  assert.deepEqual(yazilan(), []);
  kilit.birak();
  assert.deepEqual(yazilan(), [10]);
  assert.deepEqual([o.el("gold").textContent, o.w.gameText.language], ["60", "en"]);
  assert.match(o.el("result").textContent, /You earned 10 coins!/);
  assert.equal(kilit.bekleyen(), 0);
  assert.deepEqual(o.hatalar, []);
});
