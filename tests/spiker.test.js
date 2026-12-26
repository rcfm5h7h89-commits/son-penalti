"use strict";

// Spiker (P1-9, K-022): doğal okunuş, aynı anda tek konuşma, sonuçtan önce anons yok, dil ve ses eşleşmesi.
// Ses motoru taklittir (tests/lib/oyun.js, sesMotoru). Gerçek telaffuz ve akış cihazda dinlenerek denenir.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac, macOyna, yonSec, asama} = require("./lib/oyun");
const {sirayla} = require("./lib/rastgele");

const SESLER = [{name: "Tolga", lang: "tr-TR"}, {name: "Daniel", lang: "en-GB"}];
const metinler = o => o.sesler.map(s => s.metin);
const varan = o => o.bekle("şut", () => o.oyun.state !== "flying");
// Ana oyunda verilen sonucu üretir
const SUT = {gol: [[560, 200], 0.7], kurtaris: [[410, 200], 0.1], disari: [[640, 200], 0.7], direk: [[226, 200], 0.7]};
const SOZ = {gol: /\bgol\b/i, kurtaris: /^Kurtardı|^Kaleci gole|kurtarış!$/, disari: /dışarı/i, direk: /^Direk/};
function sut(o, sonuc) {
  if (o.oyun.state !== "ready") o.tikla("kick");
  const [[x, y], zar] = SUT[sonuc];
  o.rastgele(sirayla(zar));
  o.oyun.target(x, y);
  o.tikla("kick");
  assert.equal(o.oyun.state, "flying");
}
const temiz = o => { assert.equal(o.ustuste(), 0, "süren konuşmanın üstüne anons verildi"); assert.deepEqual(o.hatalar, []); };

test("Ana oyunda her sonuç doğru anonsla, top varınca söylenir", () => {
  for (const sonuc of Object.keys(SUT)) {
    const o = ac({spiker: SESLER});
    sut(o, sonuc);
    o.bekle("şut", () => { if (o.oyun.state === "flying") assert.equal(o.sesler.length, 0, "top varmadan anons"); return o.oyun.state !== "flying"; });
    assert.equal(o.oyun.results.at(-1), {gol: "goal", kurtaris: "save", disari: "miss", direk: "post"}[sonuc]);
    assert.equal(o.sesler.length, 1);
    assert.match(o.sesler[0].metin, SOZ[sonuc]);
    temiz(o);
  }
});

// P1-9, yol haritası PR-12
test("Maçta oyuncunun ve robotun sonucu top varınca söylenir", () => {
  for (const [yon, soz] of [["Sol", /^Kurtardın|^Topu çıkardın/], ["Sağ", /robot/i]]) {
    const o = ac({spiker: SESLER});
    o.tikla("openMatch");
    o.ilerlet(2500);
    const atis = o.sesler.length;
    o.oyun.matchState.aim = {x: 565, y: 200};
    o.rastgele(sirayla(0.5));
    o.tikla("matchKick");
    o.bekle("topun varması", () => { if (o.oyun.matchState.phase === "playerFlight") assert.equal(o.sesler.length, atis, "top varmadan anons"); return o.oyun.matchState.phase !== "playerFlight"; });
    assert.equal(o.sesler.length, atis + 1);
    assert.match(o.sesler.at(-1).metin, SOZ.gol);
    asama(o, "defend");
    o.ilerlet(2500);
    const robot = o.sesler.length;
    o.rastgele(sirayla(0, 0.1, 0.1));
    yonSec(o, yon);
    o.bekle("robotun topu", () => { if (o.oyun.matchState.phase === "robotFlight") assert.equal(o.sesler.length, robot, "top varmadan anons"); return o.oyun.matchState.phase !== "robotFlight"; });
    assert.equal(o.sesler.length, robot + 1);
    assert.match(o.sesler.at(-1).metin, soz);
    temiz(o);
  }
});

test("Frikikte sonuç top varınca söylenir: gol, kurtarış, baraj, direk, dışarı", () => {
  for (const [aim, zar, kutu, soz] of [[{x: 560, y: 150}, 0.5, /GOOOL/, SOZ.gol], [{x: 410, y: 270}, 0.5, /BARAJ/, /^Baraj/], [{x: 594, y: 200}, 0.5, /DİREK/, /^Direk/], [{x: 620, y: 80}, 0.9, /DIŞARI/, /dışarı/i], [{x: 410, y: 150}, 0.1, /KURTARIŞ/, SOZ.kurtaris]]) {
    const o = ac({spiker: SESLER});
    o.tikla("openFree");
    Object.assign(o.oyun.freeAim, aim);
    o.rastgele(sirayla(zar));
    o.tikla("freeKick");
    o.bekle("frikik", () => { const bitti = !o.el("freeOutcome").hidden; if (!bitti) assert.equal(o.sesler.length, 0); return bitti; });
    assert.match(o.el("freeOutcome").textContent, kutu);
    assert.equal(o.sesler.length, 1);
    assert.match(o.sesler[0].metin, soz);
    temiz(o);
  }
});

test("Arka arkaya hızlı gollerde kuyruk oluşmaz: yeni şut eskisini keser, her golün tek anonsu olur", () => {
  for (const sesMotoru of [{sure: 4000}, {sure: 4000, sus: 120}, {sure: 4000, yutma: 100}, {sure: 4000, sus: 120, yutma: 100}]) {
    const o = ac({spiker: SESLER, sesMotoru});
    for (let i = 0; i < 4; i++) {
      sut(o, "gol");
      if (i) assert.ok(o.sesler.at(-1).kesildi !== undefined, "yeni şut önceki anonsu kesmeli");
      varan(o);
      o.ilerlet(300);
      assert.equal(o.sesler.length, i + 1);
      assert.ok(!o.sesler.at(-1).kayboldu, "anons cancel() yüzünden kaybolmamalı");
    }
    o.ilerlet(20000);
    assert.equal(o.sesler.length, 4, "sonradan eski anons gelmemeli");
    // Konuşmalar zaman içinde hiç çakışmaz
    for (const [i, s] of o.sesler.slice(1).entries()) assert.ok((o.sesler[i].bitti ?? o.sesler[i].kesildi) <= s.basladi);
    temiz(o);
  }
});

test("Son şut anonsu sürerken sonuç gelir: güncel sonuç söylenir", () => {
  const o = ac({spiker: SESLER, sesMotoru: {sure: 4000, yutma: 100}});
  for (let i = 0; i < 4; i++) { sut(o, "disari"); varan(o); }
  sut(o, "gol");
  o.ilerlet(200);
  assert.match(o.sesler.at(-1).metin, /^Kritik son şut/);
  varan(o);
  o.ilerlet(300);
  assert.match(o.sesler.at(-1).metin, SOZ.gol);
  assert.ok(o.sesler.at(-2).kesildi !== undefined);
  assert.deepEqual(o.sesler.filter(s => s.kayboldu), [], "cancel() ardından bekleme olmalı (Android)");
  temiz(o);
});

test("Maçın sonucu son şutun anonsunu kesmeden söylenir; uzarsa en çok 2,5 saniye bekler", () => {
  for (const [sure, kesilir] of [[1800, false], [60000, true]]) {
    const o = ac({spiker: SESLER, sesMotoru: {sure}});
    o.tikla("openMatch");
    macOyna(o, {oyuncuGol: true, robotGol: false});
    const son = o.sesler.at(-1);
    assert.match(son.metin, /^Kurtardın|^Topu çıkardın/);
    o.ilerlet(3500);
    assert.equal(o.sesler.at(-1).metin, "Maçı kazandın!");
    assert.equal(son.kesildi !== undefined, kesilir);
    temiz(o);
  }
});

test("Kapatınca susar, açınca eski sonuç okunmaz", () => {
  const o = ac({spiker: SESLER, sesMotoru: {sure: 4000}});
  sut(o, "gol"); varan(o);
  o.ilerlet(100);
  o.tikla("commentaryToggle");
  assert.ok(o.sesler[0].kesildi !== undefined);
  o.ilerlet(3000);
  sut(o, "gol"); varan(o); o.ilerlet(1000);
  assert.equal(o.sesler.length, 1, "kapalıyken konuşmaz");
  o.tikla("commentaryToggle");
  o.ilerlet(6000);
  assert.deepEqual(metinler(o).slice(1), ["Son Penaltı maçına hoş geldiniz! Harika bir mücadele bizi bekliyor."]);
  // Bekleyen iş de silinir: anons beklerken kapatılırsa hiç söylenmez
  const b = ac({spiker: SESLER, sesMotoru: {sure: 4000, sus: 400}});
  sut(b, "gol"); varan(b); b.ilerlet(300);
  b.tikla("commentaryToggle"); b.tikla("commentaryToggle"); // karşılama, motorun boşalmasını bekler
  b.tikla("commentaryToggle");
  b.ilerlet(5000);
  assert.equal(b.sesler.length, 1);
  temiz(o); temiz(b);
});

test("TR→EN→TR: her anons o anki dilde ve o dilin sesiyle; bekleyen eski dil anonsu silinir", () => {
  const o = ac({dil: "tr-TR", spiker: SESLER, sesMotoru: {sure: 4000, sus: 300}});
  for (const dil of ["tr", "en", "tr"]) {
    if (o.w.gameText.language !== dil) o.tikla("languageToggle");
    sut(o, "gol"); varan(o); o.ilerlet(600);
  }
  assert.deepEqual(o.sesler.map(s => [s.dil, s.ses]), [["tr-TR", "Tolga"], ["en-GB", "Daniel"], ["tr-TR", "Tolga"]]);
  assert.match(o.sesler[1].metin, /goal/i);
  // Şut havadayken dil değişirse sonuç yeni dilde söylenir
  sut(o, "gol");
  o.tikla("languageToggle");
  varan(o); o.ilerlet(600);
  assert.equal(o.sesler.at(-1).dil, "en-GB");
  // Anons motorun boşalmasını beklerken dil değişirse eski dilde söylenmez
  const n = o.sesler.length;
  o.tikla("openMatch");
  o.tikla("languageToggle");
  o.ilerlet(5000);
  assert.equal(o.sesler.length, n);
  temiz(o);
});

test("Mod değişince eski anons kesilir; ana oyunun sonucu başka modda söylenmez", () => {
  for (const [ac_, kapat] of [["openFree", o => o.el("freeDialog").close()], ["openMatch", o => o.tikla("closeMatch")]]) {
    const o = ac({spiker: SESLER, sesMotoru: {sure: 4000}});
    sut(o, "gol"); varan(o); o.ilerlet(200);
    o.tikla(ac_);
    assert.ok(o.sesler[0].kesildi !== undefined, ac_);
    kapat(o);
    o.ilerlet(5000);
    // Top havadayken pencere açılır
    sut(o, "gol");
    const once = o.sesler.length;
    o.tikla(ac_);
    varan(o); o.ilerlet(2000);
    assert.ok(o.sesler.slice(once).every(s => /^Maç başlıyor/.test(s.metin)), metinler(o).join(" | "));
    kapat(o);
    o.ilerlet(5000);
    temiz(o);
  }
  // Frikik kapanınca süren anons kesilir
  const f = ac({spiker: SESLER, sesMotoru: {sure: 4000}});
  f.tikla("openFree");
  f.tikla("freeKick");
  f.bekle("frikik", () => !f.el("freeOutcome").hidden);
  f.ilerlet(200);
  f.el("freeDialog").close();
  assert.ok(f.sesler.at(-1).kesildi !== undefined);
  temiz(f);
  // Maç penceresi kapanınca süren ve bekleyen anons biter
  const m = ac({spiker: SESLER, sesMotoru: {sure: 4000}});
  m.tikla("openMatch");
  macOyna(m, {oyuncuGol: true, robotGol: true});
  m.tikla("closeMatch");
  const n = m.sesler.length;
  m.ilerlet(6000);
  assert.equal(m.sesler.length, n, "kapanan maçın sonucu söylenmemeli");
  temiz(m);
});

test("Motorun sessizce kaybettiği anons bir kez yeniden denenir, iki kez söylenmez", () => {
  const o = ac({spiker: SESLER, sesMotoru: {kayip: [0]}});
  sut(o, "gol"); varan(o); o.ilerlet(5000);
  assert.equal(o.sesler.length, 2);
  assert.ok(o.sesler[0].kayboldu && o.sesler[1].bitti);
  assert.equal(o.sesler[0].metin, o.sesler[1].metin);
  // Hep kaybediyorsa ısrar etmez; geç başlayan ses ise yinelenmez
  const hep = ac({spiker: SESLER, sesMotoru: {kayip: [0, 1, 2, 3]}});
  sut(hep, "gol"); varan(hep); hep.ilerlet(9000);
  assert.equal(hep.sesler.length, 2);
  const gec = ac({spiker: SESLER, sesMotoru: {basla: 900}});
  sut(gec, "gol"); varan(gec); gec.ilerlet(5000);
  assert.equal(gec.sesler.length, 1);
  temiz(o); temiz(hep); temiz(gec);
});

test("Takılıp kalan motorda anonslar birikmez, oyun sürer", () => {
  const o = ac({spiker: SESLER, sesMotoru: {sure: 1e9, sus: 1e9}});
  for (let i = 0; i < 5; i++) { sut(o, "gol"); varan(o); o.ilerlet(3000); }
  assert.equal(o.oyun.results.length, 5);
  assert.equal(o.sesler.length, 1);
  temiz(o);
});

test("Geç gelen ses listesi eski olayı oynatmaz", () => {
  const cihaz = [], o = ac({spiker: cihaz});
  sut(o, "gol"); varan(o); o.ilerlet(200);
  cihaz.push(...SESLER);
  o.seslerDegisti();
  o.ilerlet(5000);
  assert.equal(o.sesler.length, 0);
  sut(o, "gol"); varan(o); o.ilerlet(200);
  assert.equal(o.sesler.length, 1);
  temiz(o);
});

test("Yeniden açılışta dil, ses ve açık/kapalı seçimi korunur", () => {
  const o = ac({dil: "tr-TR", spiker: SESLER});
  o.tikla("languageToggle");
  const depo = {"son-penalti-dil": o.w.localStorage.getItem("son-penalti-dil")};
  const y = ac({dil: "tr-TR", spiker: SESLER, depo});
  assert.equal(y.el("commentaryToggle").getAttribute("aria-pressed"), "true");
  y.ilerlet(3000);
  assert.equal(y.sesler.length, 0, "açılışta kendiliğinden konuşmaz");
  sut(y, "gol"); varan(y);
  assert.deepEqual(y.sesler.map(s => [s.dil, s.ses]), [["en-GB", "Daniel"]]);
});

test("Dil etiketi motora tr-TR biçiminde gider; ses seçimi kalın ve doğal olanı öne alır", () => {
  const sec = sesler => { const o = ac({dil: "tr-TR", spiker: sesler}); o.tikla("openMatch"); return [o.sesler[0].dil, o.sesler[0].ses]; };
  assert.deepEqual(sec([{name: "Turkish Turkey", lang: "tr_TR"}]), ["tr-TR", "Turkish Turkey"]);
  const tr = (...adlar) => adlar.map(name => ({name, lang: "tr-TR"}));
  assert.equal(sec(tr("Yelda", "Google Türkçe", "Microsoft Tolga"))[1], "Microsoft Tolga");
  assert.equal(sec(tr("Microsoft Emel Online (Natural)", "Microsoft Tolga", "Microsoft Ahmet Online (Natural)"))[1], "Microsoft Ahmet Online (Natural)");
  assert.equal(sec(tr("Yelda", "Türkçe"))[1], "Türkçe");
  assert.equal(sec(tr("Yelda"))[1], "Yelda");
});

test("İlk şutta konuşma izni bir kez, dokunma anında açılır; spiker kapalıyken hiç açılmaz", () => {
  const o = ac({spiker: SESLER});
  assert.equal(o.konusmaIzni(), 0);
  sut(o, "gol");
  assert.equal(o.konusmaIzni(), 1);
  varan(o);
  sut(o, "gol");
  assert.equal(o.konusmaIzni(), 1);
  const k = ac({spiker: SESLER});
  k.tikla("commentaryToggle");
  sut(k, "gol");
  assert.equal(k.konusmaIzni(), 0);
});

test("Aynı sonuç art arda aynı cümleyle söylenmez; coşkulu anlar daha hızlı ve canlıdır", () => {
  const o = ac({spiker: SESLER});
  for (let i = 0; i < 5; i++) { sut(o, "gol"); varan(o); o.ilerlet(3000); }
  const goller = o.sesler.filter(s => SOZ.gol.test(s.metin));
  for (const [i, s] of goller.slice(1).entries()) assert.notEqual(s.metin, goller[i].metin);
  sut(o, "disari"); varan(o); o.ilerlet(3000);
  const kacan = o.sesler.at(-1);
  assert.ok(goller[0].hiz > kacan.hiz && goller[0].ton > kacan.ton);
  assert.ok(o.sesler.every(s => s.ton >= 0.8 && s.ton <= 1 && s.hiz <= 1.2), "doğal aralık");
});

test("Spiker oyunun zarını, skorunu, ödülünü ve kaydını değiştirmez", () => {
  const oyna = spiker => {
    const o = ac({spiker, tohum: 7});
    let zar = 0;
    const asil = o.w.Math.random;
    o.w.Math.random = () => { zar++; return asil(); };
    for (let i = 0; i < 12; i++) {
      if (o.oyun.state !== "ready") o.tikla("kick");
      o.oyun.target(300 + (i * 53) % 230, 150 + (i * 31) % 100);
      o.tikla("kick"); varan(o);
    }
    o.tikla("openMatch");
    for (let i = 0; i < 3; i++) { asama(o, "player"); o.tikla("matchKick"); asama(o, "defend"); yonSec(o, "Sol"); o.bekle("tur", () => ["player", "done"].includes(o.oyun.matchState.phase)); }
    const {saveTime, ...kayit} = JSON.parse(o.kaydedilen());
    return JSON.stringify([zar, [...o.oyun.results], o.oyun.matchState.log, o.oyun.matchState.playerGoals, kayit]);
  };
  assert.equal(oyna(SESLER), oyna(false));
});
