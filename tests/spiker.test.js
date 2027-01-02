"use strict";

// Spiker (P1-9, K-022, K-038): doğal okunuş, parçalı anons, şuta göre yorum, aynı anda tek konuşma, sonuçtan önce anons yok, dil ve ses eşleşmesi.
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
const SOZ = {gol: /\bgol\b/i, kurtaris: /Kurtardı|topu çıkardı|izin vermedi/i, disari: /dışarı|^Eyvah|^Olmadı/i, direk: /^Direk/};
function sut(o, sonuc) {
  if (o.oyun.state !== "ready") o.siradaki();
  const [[x, y], zar] = SUT[sonuc];
  o.rastgele(sirayla(zar));
  o.oyun.target(x, y);
  o.tikla("kick");
  assert.equal(o.oyun.state, "flying");
}
const temiz = o => { assert.equal(o.ustuste(), 0, "süren konuşmanın üstüne anons verildi"); assert.equal(o.erken(), 0, "cancel() ardından 150 ms beklenmedi"); assert.deepEqual(o.hatalar, []); };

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
  for (const [aim, zar, kutu, soz] of [[{x: 560, y: 150}, 0.5, /GOOOL/, SOZ.gol], [{x: 410, y: 270}, 0.5, /BARAJ/, /^Baraj/], [{x: 594, y: 200}, 0.5, /DİREK/, /^Direk/], [{x: 620, y: 80}, 0.9, /DIŞARI/, SOZ.disari], [{x: 410, y: 150}, 0.1, /KURTARIŞ/, SOZ.kurtaris]]) {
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

// K-042: duyuru şut anında başlasaydı 0,3–1,3 saniye sonra gelen sonuç onu keserdi.
const SON = /^Kritik son şut/, SONFRIKIK = /^Son frikik/;
const duyuru = (o, desen) => o.sesler.filter(s => desen.test(s.metin));

test("Son şut, top oyuncudayken bir kez duyurulur; şut sırasında ve önceki şutlarda söylenmez", () => {
  const o = ac({spiker: SESLER, sesMotoru: {sure: 500}});
  for (let i = 0; i < 4; i++) {
    assert.equal(duyuru(o, SON).length, 0);
    sut(o, "disari"); varan(o);
  }
  o.ilerlet(6000);
  assert.equal(o.oyun.state, "ready", "duyuru şutu beklemez");
  assert.equal(duyuru(o, SON).length, 1);
  assert.equal(duyuru(o, SON)[0].kesildi, undefined, "sonuna kadar söylenir");
  const n = o.sesler.length;
  sut(o, "gol");
  o.bekle("şut", () => { if (o.oyun.state === "flying") assert.equal(o.sesler.length, n, "şut havadayken duyuru yok"); return o.oyun.state !== "flying"; });
  o.ilerlet(300);
  assert.match(o.sesler[n].metin, SOZ.gol);
  assert.equal(duyuru(o, SON).length, 1);
  temiz(o);
});

test("Son şutun duyurusu önceki sonucu kesmez, en çok 2,5 saniye bekler", () => {
  for (const [sure, kesilir] of [[1800, false], [60000, true]]) {
    const o = ac({spiker: SESLER, sesMotoru: {sure}});
    for (let i = 0; i < 4; i++) { sut(o, "disari"); varan(o); }
    const once = o.sesler.at(-1);
    o.ilerlet(5000);
    assert.equal(duyuru(o, SON).length, 1);
    assert.equal(once.kesildi !== undefined, kesilir);
    temiz(o);
  }
});

test("Duyuru sürerken şut çekilirse duyuru susar, sonuç söylenir", () => {
  const o = ac({spiker: SESLER, sesMotoru: {sure: 4000, yutma: 100}});
  for (let i = 0; i < 4; i++) { sut(o, "disari"); varan(o); }
  o.bekle("duyuru", () => duyuru(o, SON).length === 1);
  o.ilerlet(200);
  sut(o, "gol");
  assert.ok(duyuru(o, SON)[0].kesildi !== undefined, "şut anında susar");
  varan(o); o.ilerlet(300);
  assert.match(o.sesler.at(-1).metin, SOZ.gol);
  assert.deepEqual(o.sesler.filter(s => s.kayboldu), [], "cancel() ardından bekleme olmalı (Android)");
  temiz(o);
  // Çok hızlı şut: bekleyen duyuru sonradan da gelmez
  const h = ac({spiker: SESLER, sesMotoru: {sure: 4000}});
  for (let i = 0; i < 4; i++) { sut(h, "disari"); varan(h); }
  sut(h, "gol"); varan(h); h.ilerlet(10000);
  assert.equal(duyuru(h, SON).length, 0);
  temiz(h);
});

test("Üç ve üstü seri golde duyuru, seri yorumunun yerini almaz", () => {
  for (const [sonuclar, kac] of [[["gol", "gol", "gol", "gol"], 0], [["disari", "gol", "gol", "gol"], 0], [["gol", "disari", "gol", "gol"], 1]]) {
    const o = ac({spiker: SESLER, sesMotoru: {sure: 1800}});
    for (const sonuc of sonuclar) { sut(o, sonuc); varan(o); }
    o.ilerlet(12000);
    assert.equal(duyuru(o, SON).length, kac, sonuclar.join());
    if (!kac) assert.equal(o.sesler.at(-1).kesildi, undefined, "seri yorumu sonuna kadar sürer");
    temiz(o);
  }
});

test("Son frikik de top oyuncudayken duyurulur", () => {
  const o = ac({spiker: SESLER, sesMotoru: {sure: 500}});
  const frikik = () => {
    Object.assign(o.oyun.freeAim, {x: 620, y: 80});
    o.rastgele(sirayla(0.9));
    o.tikla("freeKick");
    o.bekle("sonuç", () => !o.el("freeOutcome").hidden);
  };
  o.tikla("openFree");
  for (let i = 0; i < 4; i++) {
    assert.equal(duyuru(o, SONFRIKIK).length, 0);
    frikik();
    o.bekle("sıradaki frikik", () => o.el("freeOutcome").hidden);
  }
  o.ilerlet(5000);
  assert.equal(duyuru(o, SONFRIKIK).length, 1);
  assert.equal(duyuru(o, SONFRIKIK)[0].kesildi, undefined);
  const n = o.sesler.length;
  frikik(); o.ilerlet(300);
  assert.match(o.sesler[n].metin, SOZ.disari, "sonuçtan önce başka söz yok");
  assert.equal(duyuru(o, SONFRIKIK).length, 1);
  temiz(o);
});

test("Başka mod açıkken ana oyunun son şutu duyurulmaz; ses kapalıyken de söylenmez", () => {
  const o = ac({spiker: SESLER, sesMotoru: {sure: 300}});
  for (let i = 0; i < 4; i++) { sut(o, "disari"); varan(o); }
  o.tikla("openFree");
  o.ilerlet(8000);
  assert.equal(duyuru(o, SON).length, 0);
  temiz(o);
  const k = ac({spiker: SESLER, sesMotoru: {sure: 300}});
  for (let i = 0; i < 4; i++) { sut(k, "disari"); varan(k); }
  k.tikla("soundToggle");
  k.ilerlet(8000);
  assert.equal(duyuru(k, SON).length, 0);
  temiz(k);
});

test("Maçın sonucu son şutun anonsunu kesmeden söylenir; uzarsa en çok 2,5 saniye bekler", () => {
  for (const [sure, kesilir] of [[1800, false], [60000, true]]) {
    const o = ac({spiker: SESLER, sesMotoru: {sure}});
    o.tikla("openMatch");
    macOyna(o, {oyuncuGol: true, robotGol: false});
    const son = o.sesler.at(-1);
    assert.match(son.metin, /^Kurtardın|^Topu çıkardın/);
    o.ilerlet(3500);
    assert.match(o.sesler.at(-1).metin, /^Maçı kazandın!/);
    assert.equal(son.kesildi !== undefined, kesilir);
    temiz(o);
  }
});

test("Kapatınca susar, açınca eski sonuç okunmaz", () => {
  const o = ac({spiker: SESLER, sesMotoru: {sure: 4000}});
  sut(o, "gol"); varan(o);
  o.ilerlet(100);
  o.tikla("soundToggle");
  assert.ok(o.sesler[0].kesildi !== undefined);
  o.ilerlet(3000);
  sut(o, "gol"); varan(o); o.ilerlet(1000);
  assert.equal(o.sesler.length, 1, "kapalıyken konuşmaz");
  o.tikla("soundToggle");
  o.ilerlet(6000);
  assert.deepEqual(metinler(o).slice(1), ["Son Penaltı'ya hoş geldiniz! Harika bir gece bizi bekliyor."]);
  // Bekleyen iş de silinir: anons beklerken kapatılırsa hiç söylenmez
  const b = ac({spiker: SESLER, sesMotoru: {sure: 4000, sus: 400}});
  sut(b, "gol"); varan(b); b.ilerlet(300);
  b.tikla("soundToggle"); b.tikla("soundToggle"); // karşılama, motorun boşalmasını bekler
  b.tikla("soundToggle");
  b.ilerlet(5000);
  assert.equal(b.sesler.length, 1);
  temiz(o); temiz(b);
});

test("TR→EN→TR: her anons o anki dilde ve o dilin sesiyle; bekleyen eski dil anonsu silinir", () => {
  const o = ac({dil: "tr-TR", spiker: SESLER, sesMotoru: {sure: 4000, sus: 300}});
  for (const dil of ["tr", "en", "tr"]) {
    if (o.w.gameText.language !== dil) o.dilSec();
    sut(o, "gol"); varan(o); o.ilerlet(600);
  }
  assert.deepEqual(o.sesler.map(s => [s.dil, s.ses]), [["tr-TR", "Tolga"], ["en-GB", "Daniel"], ["tr-TR", "Tolga"]]);
  assert.match(o.sesler[1].metin, /goal/i);
  // Şut havadayken dil değişirse sonuç yeni dilde söylenir
  sut(o, "gol");
  o.dilSec();
  varan(o); o.ilerlet(600);
  assert.equal(o.sesler.at(-1).dil, "en-GB");
  // Anons motorun boşalmasını beklerken dil değişirse eski dilde söylenmez
  const n = o.sesler.length;
  o.tikla("openMatch");
  o.dilSec();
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
  assert.equal(o.sesler[0].parcalar[0].metin, o.sesler[1].parcalar[0].metin);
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
  o.dilSec();
  const depo = {"son-penalti-dil": o.w.localStorage.getItem("son-penalti-dil")};
  const y = ac({dil: "tr-TR", spiker: SESLER, depo});
  assert.equal(y.el("soundToggle").getAttribute("aria-pressed"), "true");
  y.ilerlet(3000);
  assert.equal(y.sesler.length, 0, "açılışta kendiliğinden konuşmaz");
  sut(y, "gol"); varan(y);
  assert.deepEqual(y.sesler.map(s => [s.dil, s.ses]), [["en-GB", "Daniel"]]);
});

test("Dil etiketi motora tr-TR biçiminde gider; ses seçimi erkek sesi, aralarında en doğalını öne alır", () => {
  const sec = sesler => { const o = ac({dil: "tr-TR", spiker: sesler}); o.tikla("openMatch"); return [o.sesler[0].dil, o.sesler[0].ses]; };
  assert.deepEqual(sec([{name: "Turkish Turkey", lang: "tr_TR"}]), ["tr-TR", "Turkish Turkey"]);
  const tr = (...adlar) => adlar.map(name => ({name, lang: "tr-TR"}));
  assert.equal(sec(tr("Yelda", "Google Türkçe", "Microsoft Tolga"))[1], "Microsoft Tolga");
  // #69 kararı: doğal etiketli kadın sesi, daha az doğal erkek sesinin önüne geçmez; sıra sonucu değiştirmez
  for (const sira of [["Cem", "Yelda (Premium)"], ["Yelda (Premium)", "Cem"]]) assert.equal(sec(tr(...sira))[1], "Cem");
  assert.equal(sec(tr("Yelda (Premium)", "Google Türkçe", "Yelda"))[1], "Yelda (Premium)", "erkek sesi yoksa en doğal ses");
  assert.equal(sec(tr("eSpeak Turkish Male", "Yelda (Premium)"))[1], "Yelda (Premium)", "robotik erkek sesi uygun sayılmaz");
  assert.equal(sec(tr("eSpeak Turkish", "Yelda"))[1], "Yelda", "robotik motor en sona kalır");
  assert.equal(sec(tr("Eddy (Türkçe (Türkiye))", "Yelda", "Yelda (Enhanced)"))[1], "Yelda (Enhanced)");
  assert.equal(sec(tr("Yelda (Premium)", "Cem", "Cem (Enhanced)"))[1], "Cem (Enhanced)");
  assert.equal(sec(tr("Yelda", "Türkçe"))[1], "Türkçe");
  assert.equal(sec(tr("Yelda"))[1], "Yelda");
});

test("Beş dilin hepsinde erkek sesi önce gelir, aralarında en doğalı; başka dilin erkek sesi seçilmez", () => {
  const {choose} = ac().w.commentator;
  for (const [dil, lang, kadin, erkek] of [
    ["tr", "tr-TR", "Yelda", "Cem"], ["en", "en-GB", "Kate", "Daniel"], ["es", "es-ES", "Mónica", "Jorge"], ["de", "de-DE", "Anna", "Markus"], ["fr", "fr-FR", "Audrey", "Thomas"],
  ]) {
    const ses = (...adlar) => adlar.map(name => ({name, lang, localService: true})), yabanci = {name: "Alex (Premium)", lang: dil === "en" ? "de-DE" : "en-US", localService: true};
    assert.equal(choose([yabanci, ...ses(`${kadin} (Premium)`, erkek)], dil).name, erkek, dil);
    assert.equal(choose([yabanci, ...ses(erkek, `${kadin} (Premium)`, `${erkek} (Enhanced)`)], dil).name, `${erkek} (Enhanced)`, dil);
    assert.equal(choose([yabanci, ...ses(kadin)], dil).name, kadin, dil);
    assert.equal(choose([yabanci], dil), null, dil);
  }
});

test("Yalnızca cihazın kendi sesi konuşur: çevrim içi ses ne kadar doğal olursa olsun seçilmez, başka ses yoksa spiker susar", () => {
  const uzak = name => ({name, lang: "tr-TR", localService: false}), dogal = uzak("Microsoft Ahmet Online (Natural)");
  const {choose} = ac().w.commentator;
  for (const sira of [[dogal, {name: "Yelda", lang: "tr-TR", localService: true}], [{name: "Yelda", lang: "tr-TR", localService: true}, dogal]]) assert.equal(choose(sira, "tr").name, "Yelda");
  assert.equal(choose([dogal, uzak("Google Türkçe")], "tr"), null);
  assert.equal(choose([{name: "Ahmet", lang: "tr-TR"}], "tr"), null, "nereden geldiği bilinmeyen ses de kullanılmaz");

  const o = ac({dil: "tr-TR", spiker: [dogal, uzak("Google Türkçe")]});
  for (const sonuc of ["gol", "kurtaris"]) { sut(o, sonuc); varan(o); o.ilerlet(3000); }
  assert.equal(o.sesler.length, 0, "hiçbir söz çevrim içi sese gitmez");
  assert.equal(o.oyun.results.length, 2, "oyun sürer");
  assert.equal(o.hatalar?.length ?? 0, 0);
});

test("Zamanlayıcı geç çalışırsa eski olay konuşmaz: bekleyen anons, yeniden deneme ve maç sonucu", () => {
  // Bekleyen anons: motor boşalmayı beklerken sekme durur, zamanlayıcı saniyeler sonra ve motor boşken çalışır
  for (const [durma, soylenir] of [[600, true], [1400, true], [1700, false], [30000, false]]) {
    const o = ac({spiker: SESLER, sesMotoru: {sure: 4000, sus: 700}});
    o.tikla("openMatch");
    o.ilerlet(300);
    o.oyun.matchState.aim = {x: 565, y: 200};
    o.rastgele(sirayla(0.5));
    o.tikla("matchKick");
    asama(o, "playerResult");
    const n = o.sesler.length;
    assert.equal(n, 1, "motor hâlâ boşalıyor olmalı");
    o.kare(durma);
    assert.equal(o.sesler.length, n + Number(soylenir), `${durma} ms`);
    o.ilerlet(1000);
    assert.equal(o.sesler.length, n + Number(soylenir));
    temiz(o);
  }
  // Yeniden deneme de olayın ilk son tarihine bağlıdır
  for (const [durma, soylenir] of [[500, true], [1700, false]]) {
    const o = ac({spiker: SESLER, sesMotoru: {kayip: [0]}});
    sut(o, "gol"); varan(o);
    assert.equal(o.sesler.length, 1);
    o.kare(durma);
    assert.equal(o.sesler.length, soylenir ? 2 : 1, `yeniden deneme, ${durma} ms`);
    o.ilerlet(3000);
    assert.equal(o.sesler.length, soylenir ? 2 : 1);
    temiz(o);
  }
  // Maçın sonucu kendi sınırlı penceresinde: 3 saniyeden sonra söylenmez
  for (const [durma, soylenir] of [[2700, true], [3300, false]]) {
    const o = ac({spiker: SESLER, sesMotoru: {sure: 2000}});
    o.tikla("openMatch");
    macOyna(o, {oyuncuGol: true, robotGol: false});
    const n = o.sesler.length;
    o.kare(durma); // son şutun anonsu bu arada biter
    o.kare(60); o.kare(60);
    assert.equal(o.sesler.length, n + Number(soylenir), `maç sonucu, ${durma} ms`);
    temiz(o);
  }
});

test("Son şutun anonsu ve onu bekleyen maç sonucu birlikte iptal olur: kapatma, dil, mod ve yeni maç", () => {
  const iptaller = {
    kapatma: o => o.tikla("matchSoundToggle"),
    dil: o => o.dilSec(),
    mod: o => o.tikla("closeMatch"),
    "yeni maç": o => o.tikla("restartMatch"),
    "yeni maç ve şut": o => { o.tikla("restartMatch"); o.tikla("matchKick"); }
  };
  for (const [ad, iptal] of Object.entries(iptaller)) {
    const o = ac({spiker: SESLER, sesMotoru: {sure: 2000}});
    o.tikla("openMatch");
    macOyna(o, {oyuncuGol: true, robotGol: false});
    const son = o.sesler.at(-1);
    assert.ok(son.bitti === undefined && son.kesildi === undefined, "son şutun anonsu sürüyor olmalı");
    iptal(o);
    assert.ok(son.kesildi !== undefined, ad);
    o.ilerlet(8000);
    assert.ok(!metinler(o).some(m => /^Maçı kazandın|^You have won/.test(m)), `${ad}: ${metinler(o).join(" | ")}`);
    temiz(o);
  }
});

// --- Konuşma izni: iPhone'un varsayılan modeli (izinGerekli), gerçek cihazda doğrulanmadı ---
test("İzin ilk şutta, dokunma anında ve motor boşken bir kez denenir; spiker kapalıyken hiç denenmez", () => {
  const o = ac({spiker: SESLER, sesMotoru: {izinGerekli: true}});
  assert.equal(o.konusmaIzni(), 0);
  sut(o, "gol");
  assert.equal(o.konusmaIzni(), 1);
  varan(o); o.ilerlet(300);
  assert.ok(o.sesler[0].basladi !== undefined, "sonuç anonsu izin sayesinde başlamalı");
  sut(o, "gol");
  assert.equal(o.konusmaIzni(), 1, "açılmış izin yeniden denenmez");
  temiz(o);
  const k = ac({spiker: SESLER});
  k.tikla("soundToggle");
  sut(k, "gol");
  assert.equal(k.konusmaIzni(), 0);
});

test("Açılmayan izin açılmış sayılmaz: sonraki şutta yeniden denenir", () => {
  const o = ac({spiker: SESLER, sesMotoru: {izinGerekli: true, izinHatasi: 2}});
  o.w.console.warn = () => {}; // reddedilen anons konsola yazılır
  for (const [sutNo, izin] of [[1, 1], [2, 2], [3, 3]]) {
    sut(o, "gol"); varan(o); o.ilerlet(300);
    assert.equal(o.konusmaIzni(), izin);
    assert.equal(o.sesler.at(-1).engellendi ?? false, sutNo < 3, `şut ${sutNo}`);
    o.ilerlet(3000);
  }
  sut(o, "gol"); varan(o); o.ilerlet(300);
  assert.equal(o.konusmaIzni(), 3);
  assert.equal(o.sesler.length, 4, "reddedilen anons yinelenmez");
  temiz(o);
});

test("Maç açılış anonsu sırasında ilk şut: meşgul motora ve cancel() ardına sessiz çağrı gitmez", () => {
  for (const bekleme of [0, 20, 300]) for (const sus of [0, 120]) {
    const o = ac({spiker: SESLER, sesMotoru: {sure: 4000, sus, yutma: 100, izinGerekli: true}});
    o.tikla("openMatch");
    if (bekleme) o.ilerlet(bekleme);
    o.oyun.matchState.aim = {x: 565, y: 200};
    o.rastgele(sirayla(0.5));
    o.tikla("matchKick");
    assert.equal(o.konusmaIzni(), 0, `${bekleme} ms`);
    assert.ok(o.sesler[0].kesildi !== undefined);
    asama(o, "playerResult"); o.ilerlet(300);
    assert.equal(o.sesler.length, 2);
    assert.ok(o.sesler[1].basladi !== undefined, "sonuç söylenmeli");
    temiz(o);
  }
});

test("Ses listesi boş veya geç gelirse izin yine ilk şutta denenir, sonuç liste gelince söylenir", () => {
  const cihaz = [], o = ac({spiker: cihaz, sesMotoru: {izinGerekli: true}});
  o.tikla("openMatch");
  assert.equal(o.konusmaIzni(), 0);
  o.oyun.matchState.aim = {x: 565, y: 200};
  o.rastgele(sirayla(0.5));
  o.tikla("matchKick");
  assert.equal(o.konusmaIzni(), 1);
  cihaz.push(...SESLER); // top havadayken gelir
  o.seslerDegisti();
  asama(o, "playerResult"); o.ilerlet(300);
  assert.equal(o.sesler.length, 1);
  assert.ok(o.sesler[0].basladi !== undefined);
  // Liste hiç gelmezse susar, hata vermez ve sonraki şutlarda izin yeniden istenmez
  const bos = ac({spiker: [], sesMotoru: {izinGerekli: true}});
  for (let i = 0; i < 3; i++) { sut(bos, "gol"); varan(bos); bos.ilerlet(300); }
  assert.equal(bos.sesler.length, 0);
  assert.equal(bos.konusmaIzni(), 1);
  temiz(o); temiz(bos);
});

test("Aynı sonuç art arda aynı cümleyle söylenmez; ilk söz canlı, devamı sakindir, hız ve ton doğal aralıktadır", () => {
  const o = ac({spiker: SESLER});
  for (let i = 0; i < 12; i++) { sut(o, i % 2 ? "disari" : "gol"); varan(o); o.ilerlet(3500); }
  for (const soz of [SOZ.gol, SOZ.disari]) {
    const m = metinler(o).filter(x => soz.test(x));
    assert.ok(m.length >= 6);
    for (const [i, x] of m.slice(1).entries()) assert.notEqual(x, m[i]);
    assert.ok(new Set(m).size >= 3, [...new Set(m)].join(" | "));
  }
  const parcalar = o.sesler.flatMap(s => s.parcalar);
  assert.ok(parcalar.length > o.sesler.length * 1.5, "anonslar parçalı olmalı");
  assert.ok(parcalar.every(p => p.ton >= 0.85 && p.ton <= 1.2 && p.hiz >= 0.8 && p.hiz <= 1.2 && p.duzey > 0.8));
  const gol = o.sesler.find(s => SOZ.gol.test(s.metin) && s.parcalar.length > 1).parcalar, kacan = o.sesler.find(s => SOZ.disari.test(s.metin) && s.parcalar.length > 1).parcalar;
  assert.ok(gol[0].ton > gol.at(-1).ton && gol[0].ton > kacan[0].ton && kacan.at(-1).hiz < gol.at(-1).hiz);
  temiz(o);
});

test("Yorum şutun kendisini anlatır: güç, köşe, seri; fikstürdeki her söz bir kez olsun duyulur", () => {
  const {lines, details, compose, split} = ac().w.commentator, goal = {left: 226, right: 594, top: 116, bottom: 285};
  const yorum = (olay, sut) => { const s = new Set(); for (let i = 0; i < 30; i++) for (const [satir] of compose(olay, [], {tier: 1, x: 500, y: 200, goal, streak: 1, ...sut}).slice(1)) s.add(satir); return [...s].sort(); };
  for (const [olay, sut, havuz] of [["goal", {}, "goalPlain"], ["goal", {tier: 3}, "goalRocket"], ["goal", {tier: 0}, "goalSoft"], ["goal", {x: 560, y: 140}, "goalHigh"], ["goal", {y: 262}, "goalLow"], ["goal", {tier: 3, streak: 3}, "goalStreak"],
    ["save", {}, "savePlain"], ["save", {tier: 0}, "saveSoft"], ["save", {tier: 3}, "saveRocket"], ["miss", {y: 90}, "missHigh"], ["miss", {y: 290}, "missShort"], ["miss", {x: 640}, "missPlain"], ["post", {}, null]])
    assert.deepEqual(yorum(olay, sut), havuz ? [...details[havuz]].sort() : [], `${olay} ${JSON.stringify(sut)}`);
  for (const olay in lines) { const s = new Set(); for (let i = 0; i < 12; i++) s.add(compose(olay)[0][0]); assert.equal(s.size, lines[olay].length, olay); }
  for (const satir of [...Object.values(lines), ...Object.values(details)].flat()) assert.ok(split(satir).every(p => p.length <= 60 && /[.!?…,]$/.test(p)), satir);
  // Gerçek akış: üst üste üçüncü golde seri sayısı söylenir
  const o = ac({spiker: SESLER});
  for (let i = 0; i < 3; i++) { sut(o, "gol"); varan(o); o.ilerlet(3500); }
  assert.match(o.sesler.at(-1).metin, /Üst üste 3 gol|Seri 3 oldu/);
  temiz(o);
});

test("Parçalı anons araya giren olayda yarıda kalır; eski parça sonradan gelmez, son parça geç başlamaz", () => {
  const parca = o => o.sesler.flatMap(s => s.parcalar.map(p => p.metin));
  const o = ac({spiker: SESLER, sesMotoru: {sure: 3000}});
  o.tikla("openMatch"); // üç parça
  o.ilerlet(1200);
  assert.equal(parca(o).length, 2);
  o.tikla("closeMatch");
  o.ilerlet(9000);
  assert.equal(parca(o).length, 2);
  // Nefes sırasında kapatılırsa da devamı gelmez
  const n = ac({spiker: SESLER, sesMotoru: {sure: 3000}});
  n.tikla("openMatch");
  n.bekle("ilk parçanın sonu", () => n.sesler[0].parcalar.length === 1 && !n.w.speechSynthesis.speaking && n.sesler[0].basladi !== undefined);
  n.tikla("matchSoundToggle");
  n.ilerlet(9000);
  assert.equal(parca(n).length, 1);
  const g = ac({spiker: SESLER, sesMotoru: {sure: 30000}});
  g.tikla("openMatch");
  g.ilerlet(60000);
  assert.equal(parca(g).length, 1, "10 saniye süren parçadan sonra devam edilmez");
  temiz(o); temiz(n); temiz(g);
});

test("Spiker oyunun zarını, skorunu, ödülünü ve kaydını değiştirmez", () => {
  const oyna = spiker => {
    const o = ac({spiker, tohum: 7});
    let zar = 0;
    const asil = o.w.Math.random;
    o.w.Math.random = () => { zar++; return asil(); };
    for (let i = 0; i < 12; i++) {
      if (o.oyun.state !== "ready") o.siradaki();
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
