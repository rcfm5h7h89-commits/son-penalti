"use strict";

// Ortak oyun saati ve duraklatma (PR-15, K-031, #41). Tarayıcının sekmeyi gerçekten dondurması tarayici/akis.js'tedir.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac, asama, yonSec} = require("./lib/oyun");
const {rastgele, sirayla} = require("./lib/rastgele");

const deger = (o, id, v) => { o.el(id).value = v; o.el(id).dispatchEvent(new o.w.Event("input")); };
const olay = (o, ad) => o.w.dispatchEvent(new o.w.Event(ad));
const ekran = o => JSON.stringify([o.oyun.state, o.oyun.results, o.oyun.aim, o.oyun.nextShotIn, o.oyun.freeScore, o.oyun.matchState, o.oyun.profile, o.cizim.toplam, o.sesler.length]);
// Durdurma yolları: [durdur, sürdür]
const YOLLAR = {
  "sekme": [o => o.gizle(true), o => o.gizle(false)],
  "önbellek": [o => { o.gizle(true); olay(o, "pagehide"); }, o => { olay(o, "pageshow"); o.gizle(false); }],
  "platform": [o => o.w.gameControl.pause("x"), o => o.w.gameControl.resume("x")],
  "Escape": [o => o.tus("Escape"), o => o.tikla("resumeGame")]
};

// Üç modu aynı tohumla oynar. ara(o) her kareden sonra çağrılır; oyunu durdurup sürdürebilir.
function oyna(tohum, ara = () => {}) {
  const o = ac({spiker: true}), z = rastgele(tohum), s = rastgele(tohum + 50);
  let zar = 0;
  o.rastgele(() => { zar++; return z(); });
  const yuru = (ad, kosul) => { for (let i = 0; !kosul(); i++) { assert.ok(i < 1500, ad + " gelmedi"); o.kare(); ara(o); } };
  for (let i = 0; i < 5; i++) {
    let n = 0;
    yuru("hazırlık", () => o.oyun.state === "ready" && ++n > 20); // hazır olur olmaz gelen basış şut atmaz (K-025)
    deger(o, "power", 20 + Math.floor(s() * 81));
    o.oyun.target(240 + s() * 340, 130 + s() * 140);
    o.tikla("kick");
    yuru("sonuç", () => o.oyun.results.length === i + 1);
  }
  o.tikla("openFree");
  for (let i = 0; i < 5; i++) {
    yuru("sıradaki frikik", () => !o.oyun.freeScore.busy);
    deger(o, "freePower", 20 + Math.floor(s() * 81));
    Object.assign(o.oyun.freeAim, {x: 240 + s() * 340, y: 130 + s() * 140});
    o.tikla("freeKick");
    yuru("frikik", () => o.oyun.freeScore.shots === i + 1);
  }
  const frikik = o.oyun.freeScore.goals;
  o.tikla("closeFree");
  o.tikla("openMatch");
  for (let i = 0; i < 3; i++) {
    yuru("oyuncunun sırası", () => o.oyun.matchState.phase === "player");
    o.oyun.matchState.aim = {x: 260 + s() * 300, y: 140 + s() * 120};
    o.tikla("matchKick");
    yuru("robotun sırası", () => o.oyun.matchState.phase === "defend");
    yonSec(o, ["Sol", "Orta", "Sağ"][Math.floor(s() * 3)]);
  }
  yuru("maçın sonu", () => o.oyun.matchState.phase === "done");
  assert.deepEqual(o.hatalar, []);
  const {matchState: m, results, profile: {saveTime, ...profil}} = o.oyun;
  return JSON.stringify([results, frikik, m.playerGoals, m.robotGoals, m.log, zar, profil]);
}
test("Rastgele anlarda duraklatılan oyun, hiç duraklatılmayanla aynı sonucu, skoru, altını ve zarı verir", t => {
  let toplam = 0;
  for (let tohum = 1; tohum <= 6; tohum++) {
    const z = rastgele(tohum + 900);
    const ara = o => {
      if (z() > 0.03) return;
      const acik = o.w.document.querySelector("dialog[open]");
      const adlar = Object.keys(YOLLAR).filter(ad => ad !== "Escape" || !acik); // modlarda Escape çıkıştır
      const [durdur, surdur] = YOLLAR[adlar[Math.floor(z() * adlar.length)]];
      durdur(o);
      const once = ekran(o);
      for (let i = 0; i < 3; i++) { o.dur(z() * 20000); o.ilerlet(300); }
      assert.equal(ekran(o), once, "duraklamada hiçbir şey değişmemeli");
      surdur(o);
      toplam++;
    };
    assert.equal(oyna(tohum, ara), oyna(tohum), `tohum ${tohum}`);
  }
  t.diagnostic(`${toplam} duraklama`);
  assert.ok(toplam > 100);
});

// Her aşamada: çizim, ses, zamanlayıcı ve durum sıfır hareket; sürünce kalan süre aynı.
const ASAMALAR = {
  "top havada": [o => { o.oyun.target(560, 200); o.tikla("kick"); o.ilerlet(200); }, o => o.oyun.state !== "flying"],
  "sonuçtan sonra": [o => { o.oyun.target(560, 200); o.tikla("kick"); o.bekle("sonuç", () => o.oyun.state === "scored"); o.ilerlet(300); }, o => o.oyun.state === "ready"],
  "frikik havada": [o => { o.tikla("openFree"); o.tikla("freeKick"); o.ilerlet(200); }, o => o.oyun.freeScore.shots === 1],
  "frikik sonucu": [o => { o.tikla("openFree"); o.tikla("freeKick"); o.bekle("frikik", () => o.oyun.freeScore.shots === 1); o.ilerlet(500); }, o => !o.oyun.freeScore.busy],
  "maçta top havada": [o => { o.tikla("openMatch"); o.tikla("matchKick"); o.ilerlet(200); }, o => o.oyun.matchState.phase === "playerResult"],
  "maçta geçiş": [o => { o.tikla("openMatch"); o.tikla("matchKick"); asama(o, "playerResult"); o.ilerlet(100); }, o => o.oyun.matchState.phase === "defend"],
  "robotun şutu": [o => { o.tikla("openMatch"); o.tikla("matchKick"); asama(o, "defend"); yonSec(o, "Sol"); o.ilerlet(200); }, o => o.oyun.matchState.phase === "robotResult"]
};
test("Üç modun her aşamasında duraklama her şeyi durdurur, kalan süre korunur", () => {
  for (const [ad, [kur, bitti]] of Object.entries(ASAMALAR)) {
    const kalan = yol => {
      const o = ac({efekt: {}, spiker: true});
      o.rastgele(sirayla(0.7));
      kur(o);
      assert.ok(!bitti(o), ad);
      if (yol) {
        yol[0](o);
        assert.ok(o.w.gameControl.paused);
        assert.deepEqual(o.efektler.duyulan(), [], `${ad}: ses sürüyor`);
        const once = ekran(o);
        o.ilerlet(8000);
        assert.equal(ekran(o), once, ad);
        yol[1](o);
        assert.ok(!o.w.gameControl.paused);
      }
      const t = o.saat();
      o.bekle(ad, () => bitti(o));
      assert.deepEqual(o.hatalar, []);
      return o.saat() - t;
    };
    const asil = kalan(null);
    for (const [y, yol] of Object.entries(YOLLAR)) {
      if (y === "Escape" && /frikik|maç|robot/.test(ad)) continue;
      assert.ok(Math.abs(kalan(yol) - asil) <= 17, `${ad}, ${y}: ${kalan(yol)} / ${asil} ms`);
    }
  }
});

test("Duraklatma tekrarlanabilir; iki sebep varken oyun ancak ikisi de kalkınca sürer", () => {
  const o = ac(), k = o.w.gameControl;
  o.oyun.target(560, 200); o.tikla("kick"); o.ilerlet(100);
  k.pause("a"); k.pause("a"); k.pause("b");
  o.ilerlet(3000);
  k.resume("yok"); k.resume("a"); k.resume("a");
  assert.ok(k.paused);
  o.ilerlet(3000);
  assert.equal(o.oyun.state, "flying");
  k.resume("b");
  assert.ok(!k.paused);
  k.resume("b");
  o.bekle("sonuç", () => o.oyun.state === "scored");
  assert.equal(o.oyun.results.length, 1);
  // Oyuncu duraklattıktan sonra sekme gizlenip dönerse oyun duraklatılmış kalır
  o.tus("Escape"); o.gizle(true); o.ilerlet(2000); o.gizle(false);
  assert.ok(k.paused && o.el("pauseDialog").open);
  o.tikla("resumeGame");
  assert.ok(!k.paused && !o.el("pauseDialog").open);
  assert.deepEqual(o.hatalar, []);
});

test("Escape yalnız ana ekranda duraklatma penceresini açar; pencere kapanınca oyun sürer", async () => {
  const o = ac(), pencere = o.el("pauseDialog"), durum = () => [pencere.open, o.w.gameControl.paused];
  o.tus("Escape");
  assert.deepEqual(durum(), [true, true]);
  assert.equal(pencere.querySelector("button").textContent, "Devam et");
  const once = ekran(o);
  o.tus("ArrowLeft"); o.tus(" ", "Space"); o.tus("Escape");
  assert.equal(ekran(o), once, "duraklamada tuşlar oyuna ulaşmaz");
  pencere.close(); // tarayıcının kendi Escape'i: yalnız close olayı gelir
  await new Promise(setImmediate);
  assert.deepEqual(durum(), [false, false]);
  for (const [acan, kapatan] of [["openShop", o => o.el("shop").close()], ["openMatch", o => o.tikla("closeMatch")], ["openFree", o => o.tikla("closeFree")]]) {
    o.tikla(acan);
    o.tus("Escape");
    assert.deepEqual(durum(), [false, false], acan);
    kapatan(o);
  }
  // Yarım kaydırma, duraklatınca şuta dönüşmez
  o.kutu("field", {genislik: 820, yukseklik: 510});
  o.isaret("field", "pointerdown", [410, 440]); o.isaret("field", "pointermove", [420, 300]);
  o.tus("Escape"); o.tikla("resumeGame");
  o.isaret("field", "pointerup", [420, 250]);
  assert.equal(o.oyun.state, "ready");
  assert.deepEqual(o.hatalar, []);
});

test("Oyun durumu: ilk hareketle başlar, durma ve doğal ara bir kez bildirilir, dışarıya istek gitmez", () => {
  const o = ac(), k = o.w.gameControl, olaylar = [];
  k.listen(e => olaylar.push(e));
  const al = () => olaylar.splice(0).join(" ");
  o.ilerlet(500);
  assert.deepEqual([al(), k.playing], ["", false], "oyuncu dokunmadan oyun başlamış sayılmaz");
  o.isaret("field", "pointerdown", [1, 1]); o.ilerlet(50);
  assert.deepEqual([al(), k.playing], ["play", true]);
  o.gizle(true); o.gizle(true); assert.equal(al(), "stop");
  o.gizle(false); o.ilerlet(50); assert.equal(al(), "play");
  o.tikla("openShop"); o.ilerlet(100); assert.equal(al(), "stop");
  o.el("shop").close(); o.ilerlet(100); assert.equal(al(), "play");
  for (let i = 0; i < 5; i++) { o.tikla("kick"); o.bekle("şut", () => o.oyun.results.length === i + 1); o.ilerlet(100); if (i < 4) o.siradaki(); }
  assert.equal(al(), "stop", "seri bitti");
  o.siradaki(); o.ilerlet(50); assert.equal(al(), "break play", "yeni seri");
  o.tikla("openMatch"); o.ilerlet(50); assert.equal(al(), "stop break play", "yeni maç");
  o.tikla("closeMatch"); o.tikla("openFree"); o.ilerlet(50); assert.equal(al(), "stop break play", "yeni frikik serisi");
  assert.deepEqual(o.hatalar, []);
});
