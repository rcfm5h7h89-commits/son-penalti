"use strict";

// Ses efektleri ve tek ses düğmesi (P1-12, K-023). Ses hattı taklittir (tests/lib/seshatti.js); gerçek motorlarda
// tarayici/ses.js dener. Seslerin gerçekçiliği ve düzeyi yalnızca gerçek cihazda dinlenerek onaylanır.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {ac, macOyna, yonSec, asama, KOK} = require("./lib/oyun");
const {sirayla} = require("./lib/rastgele");
const {sesler} = require("./lib/seshatti");

const HIZ = 24000, SESLER = [{name: "Tolga", lang: "tr-TR"}, {name: "Daniel", lang: "en-GB"}];
const varan = o => o.bekle("şut", () => o.oyun.state !== "flying");
const SUT = {gol: [[560, 200], 0.7], kurtaris: [[410, 200], 0.1], disari: [[640, 200], 0.7], direk: [[226, 200], 0.7]};
function sut(o, sonuc = "gol") {
  if (o.oyun.state !== "ready") o.siradaki();
  const [[x, y], zar] = SUT[sonuc];
  o.rastgele(sirayla(zar));
  o.oyun.target(x, y);
  o.tikla("kick");
  assert.equal(o.oyun.state, "flying");
}
const bitince = () => new Promise(coz => setImmediate(coz)); // bekleyen Promise'ler
// jsdom kendi pageshow olayını yükleme bitince, testin ortasında yollayabilir; önce o beklenir.
const yuklendi = async o => { while (o.w.document.readyState !== "complete") await bitince(); await bitince(); };
// Uğultu dışında başlatılan seslerin adları
const olaylar = o => o.efektler.calanlar.filter(k => k.ad !== "murmur").map(k => k.ad);
const duyulan = o => o.efektler.duyulan();
const temiz = o => assert.deepEqual(o.hatalar, []);

// --- Sesin kendisi ---
// Enerjinin verilen frekans aralığındaki payı (basit ayrık Fourier, 40 Hz adım)
function pay(veri, alt, ust) {
  const N = 1200, guc = f => {
    let toplam = 0;
    for (let s = 0; s + N <= veri.length; s += N * 4) {
      let re = 0, im = 0;
      for (let i = 0; i < N; i++) { const a = 2 * Math.PI * f * i / HIZ, p = veri[s + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); re += p * Math.cos(a); im += p * Math.sin(a); }
      toplam += re * re + im * im;
    }
    return toplam;
  };
  let ic = 0, hepsi = 0;
  for (let f = 40; f < 11000; f += 40) { const g = guc(f); hepsi += g; if (f >= alt && f < ust) ic += g; }
  return ic / hepsi;
}

test("Her ses kısa, temiz ve kendi frekans bölgesinde: vuruş tok, ağ hışırtılı, düdük tiz, tribün insan sesi", () => {
  // [en kısa, en uzun süre], [alt, üst frekans], bu aralıktaki en az enerji payı
  const beklenen = {
    kick: [[0.2, 0.4], [40, 700], 0.6], net: [[0.4, 1], [1500, 9000], 0.8], whistle: [[0.3, 0.7], [2600, 3400], 0.85],
    fullTime: [[1, 2], [2600, 3400], 0.85], cheer: [[2, 4], [300, 2000], 0.75], groan: [[1, 2.5], [100, 1200], 0.85], murmur: [[4, 8], [100, 1500], 0.8]
  };
  assert.deepEqual(Object.keys(sesler()).sort(), Object.keys(beklenen).sort());
  for (const [ad, [[kisa, uzun], [alt, ust], enAz]] of Object.entries(beklenen)) {
    const v = sesler()[ad], sure = v.length / HIZ, tepe = v.reduce((t, x) => Math.max(t, Math.abs(x)), 0);
    assert.ok(v.every(Number.isFinite), ad);
    assert.ok(sure >= kisa && sure <= uzun, `${ad}: ${sure} sn`);
    assert.ok(tepe > 0.85 && tepe <= 0.91, `${ad}: tepe ${tepe}`);
    assert.ok(Math.abs(v.reduce((t, x) => t + x, 0) / v.length) < 0.01, `${ad}: ortalama sıfırdan uzak`);
    if (ad !== "murmur") assert.ok(Math.abs(v[0]) < 0.01 && Math.abs(v.at(-1)) < 0.01, `${ad}: ucu tıklar`);
    const p = pay(v, alt, ust);
    assert.ok(p >= enAz, `${ad}: ${alt}-${ust} Hz payı ${p.toFixed(2)}`);
  }
  // Vuruş anında başlar: enerjinin çoğu ilk 80 ms'de
  const enerji = v => v.reduce((t, x) => t + x * x, 0), k = sesler().kick;
  assert.ok(enerji(k.slice(0, HIZ * 0.08)) / enerji(k) > 0.8);
});

test("Tribün uğultusunun döngüsü dikişsizdir", () => {
  const v = sesler().murmur, n = v.length;
  let adim = 0;
  for (let i = 1; i < n; i++) adim = Math.max(adim, Math.abs(v[i] - v[i - 1]));
  assert.ok(Math.abs(v[0] - v[n - 1]) <= adim);
  const rms = d => Math.sqrt(d.reduce((t, x) => t + x * x, 0) / d.length), pencere = HIZ / 5;
  const oran = rms(v.slice(-pencere)) / rms(v.slice(0, pencere));
  assert.ok(oran > 0.6 && oran < 1.6, `dikişte düzey oranı ${oran.toFixed(2)}`);
});

test("Sesler özgün koddur: dış adres, ses dosyası, Math.random ve her çağrıda değişen sonuç yok", () => {
  const kod = fs.readFileSync(path.join(KOK, "sounds.js"), "utf8").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(kod, /https?:|Math\.random|\bfetch\b|\.(mp3|ogg|wav|m4a)\b/);
  const o = ac({efekt: {}});
  assert.deepEqual(Array.from(o.w.gameSounds.recipes.kick()), Array.from(o.w.gameSounds.recipes.kick()));
  assert.deepEqual(Array.from(o.w.gameSounds.recipes.kick()), Array.from(sesler().kick));
});

// --- Olaylar ---
test("Ana oyun: vuruş dokunma anında, ağ ve tribün ancak top varınca; ağ sesi yalnızca golde", () => {
  for (const [sonuc, beklenen] of [["gol", ["kick", "net", "cheer"]], ["kurtaris", ["kick", "groan"]], ["disari", ["kick", "groan"]], ["direk", ["kick", "groan"]]]) {
    const o = ac({efekt: {}});
    sut(o, sonuc);
    assert.deepEqual(olaylar(o), ["kick"]);
    assert.equal(o.efektler.calanlar[0].zaman, o.saat());
    o.bekle("şut", () => { if (o.oyun.state === "flying") assert.deepEqual(olaylar(o), ["kick"], "top varmadan sonuç sesi"); return o.oyun.state !== "flying"; });
    assert.deepEqual(olaylar(o), beklenen, sonuc);
    o.ilerlet(200);
    assert.ok(duyulan(o).includes(beklenen.at(-1)));
    temiz(o);
  }
});

test("Vuruş sesi güçle sertleşir", () => {
  const duzey = guc => { const o = ac({efekt: {}}); o.el("power").value = guc; o.el("power").dispatchEvent(new o.w.Event("input", {bubbles: true})); o.tikla("kick"); return o.efektler.duzey(o.efektler.calanlar[0]); };
  const [zayif, orta, sert] = [20, 60, 100].map(duzey);
  assert.ok(zayif < orta && orta < sert && zayif > 0.3 * sert, [zayif, orta, sert].join(" "));
});

test("Maç: düdük, vuruş, sonuç ve bitiş düdüğü sırayla; robotun golünde coşku yok", () => {
  const o = ac({efekt: {}});
  o.tikla("openMatch");
  assert.deepEqual(olaylar(o), ["whistle"]);
  macOyna(o, {oyuncuGol: true, robotGol: true});
  assert.deepEqual(olaylar(o), ["whistle", ...[1, 2, 3].flatMap(() => ["kick", "net", "cheer", "kick", "net", "groan"]), "fullTime"]);
  const k = ac({efekt: {}});
  k.tikla("openMatch");
  macOyna(k, {oyuncuGol: false, robotGol: false});
  assert.deepEqual(olaylar(k), ["whistle", ...[1, 2, 3].flatMap(() => ["kick", "groan", "kick", "cheer"]), "fullTime"]);
  const g = ac({efekt: {}});
  g.tikla("openMatch");
  macOyna(g, {oyuncuGol: true, robotGol: false});
  assert.deepEqual(olaylar(g).slice(-2), ["fullTime", "cheer"]);
  temiz(o); temiz(k); temiz(g);
});

test("Frikik: düdük, vuruş ve sonucun sesi", () => {
  for (const [aim, zar, son] of [[{x: 560, y: 150}, 0.5, ["net", "cheer"]], [{x: 410, y: 270}, 0.5, ["groan"]], [{x: 620, y: 80}, 0.9, ["groan"]]]) {
    const o = ac({efekt: {}});
    o.tikla("openFree");
    Object.assign(o.oyun.freeAim, aim);
    o.rastgele(sirayla(zar));
    o.tikla("freeKick");
    o.bekle("frikik", () => { const bitti = !o.el("freeOutcome").hidden; if (!bitti) assert.deepEqual(olaylar(o), ["whistle", "kick"]); return bitti; });
    assert.deepEqual(olaylar(o), ["whistle", "kick", ...son]);
    temiz(o);
  }
});

test("Seri: beşinci şuttan sonra bitiş düdüğü, yeni seride kısa düdük; hemen yeniden başlarsa bitiş düdüğü çalmaz", () => {
  const seri = () => { const o = ac({efekt: {}}); for (let i = 0; i < 5; i++) { sut(o, "disari"); varan(o); if (i < 4) { o.ilerlet(200); assert.ok(!olaylar(o).includes("fullTime")); } } return o; };
  const o = seri();
  assert.equal(olaylar(o).filter(ad => ad === "fullTime").length, 1);
  assert.ok(!duyulan(o).includes("fullTime"), "sonuç sesinden hemen sonra gelmez");
  o.ilerlet(1000);
  assert.ok(duyulan(o).includes("fullTime"));
  o.tikla("kick");
  assert.equal(olaylar(o).at(-1), "whistle");
  const h = seri();
  h.tikla("kick");
  h.ilerlet(50);
  for (let i = 0; i < 100; i++) { h.ilerlet(30); assert.ok(!duyulan(h).includes("fullTime")); }
  temiz(o); temiz(h);
});

// --- Tek düğme ---
test("Tek düğme her modda spikeri, efektleri ve tribünü birlikte kapatır; hiçbir şey sonradan çalmaz", () => {
  const yerler = {
    soundToggle: o => { sut(o); varan(o); },
    matchSoundToggle: o => { o.tikla("openMatch"); o.oyun.matchState.aim = {x: 565, y: 200}; o.rastgele(sirayla(0.5)); o.tikla("matchKick"); asama(o, "playerResult"); },
    freeSoundToggle: o => { o.tikla("openFree"); Object.assign(o.oyun.freeAim, {x: 560, y: 150}); o.rastgele(sirayla(0.5)); o.tikla("freeKick"); o.bekle("frikik", () => !o.el("freeOutcome").hidden); }
  };
  for (const [dugme, oyna] of Object.entries(yerler)) {
    const o = ac({spiker: SESLER, sesMotoru: {sure: 4000}, efekt: {}});
    oyna(o);
    o.ilerlet(300);
    assert.deepEqual([...duyulan(o)].sort().slice(0, 2), ["cheer", "murmur"], dugme);
    const konusma = o.sesler.length;
    assert.ok(konusma > 0 && o.sesler.at(-1).kesildi === undefined);
    o.tikla(dugme);
    assert.deepEqual(duyulan(o), [], "kapatınca aynı anda susar");
    assert.ok(o.sesler.at(-1).kesildi !== undefined, "spiker de susar");
    for (const id of Object.keys(yerler)) assert.equal(o.el(id).getAttribute("aria-pressed"), "false");
    assert.equal(o.w.localStorage.getItem("son-penalti-spiker"), "off");
    const n = o.efektler.calanlar.length;
    o.ilerlet(6000);
    assert.equal(o.efektler.calanlar.length, n);
    assert.equal(o.sesler.length, konusma);
    assert.equal(o.efektler.baglamlar[0].state, "suspended", "kapalıyken ses hattı da durur");
    // Açınca eski gol sesi kalan yerinden sürmez, tribün geri gelir
    o.tikla(dugme);
    o.ilerlet(100);
    assert.ok(!duyulan(o).includes("cheer"), "eski olay açılınca çalmamalı");
    o.ilerlet(1500);
    assert.deepEqual(duyulan(o), ["murmur"]);
    temiz(o);
  }
});

test("Düğme kapalıyken ses hattı hiç kurulmaz; ilk kez açılınca tribün başlar ve tercih saklanır", () => {
  const o = ac({efekt: {acik: false}});
  sut(o); varan(o); o.ilerlet(2000);
  assert.equal(o.efektler.baglamlar.length, 0);
  assert.equal(o.el("soundToggle").textContent, "🔇 Ses Kapalı");
  o.tikla("soundToggle");
  o.ilerlet(1500);
  assert.equal(o.el("soundToggle").textContent, "🔊 Ses Açık");
  assert.equal(o.el("freeSoundToggle").textContent, "🔊");
  assert.equal(o.el("freeSoundToggle").getAttribute("aria-label"), "🔊 Ses Açık");
  assert.deepEqual(duyulan(o), ["murmur"]);
  assert.equal(o.w.localStorage.getItem("son-penalti-spiker"), "on");
  o.dilSec();
  // Dar yatay ekranda ana düğmenin de yazısı gizlenir (K-028); adı üçünde de etikettedir.
  for (const id of ["soundToggle", "matchSoundToggle", "freeSoundToggle"]) assert.equal(o.el(id).getAttribute("aria-label"), "🔊 Sound On");
  assert.equal(o.el("soundToggle").querySelector(".sound-text").textContent.trim(), "Sound On");
  assert.equal(o.el("soundToggle").textContent, "🔊 Sound On");
  temiz(o);
});

test("Hızlı kapat-aç: durdurma geç işlese de ses geri gelir, çift uğultu olmaz", () => {
  const o = ac({efekt: {askiGecikmesi: 80, gecikme: 30}});
  sut(o); o.ilerlet(1500);
  for (let i = 0; i < 5; i++) o.tikla("soundToggle"); // sonunda kapalı
  o.tikla("soundToggle");
  return bitince().then(() => { o.ilerlet(300); return bitince(); }).then(() => {
    o.ilerlet(1500);
    assert.equal(o.efektler.baglamlar[0].state, "running");
    assert.deepEqual(duyulan(o), ["murmur"]);
    temiz(o);
  });
});

// --- Sınırlar ---
test("Hızlı gollerde ses birikmez: tek tribün tepkisi, sınırlı efekt", () => {
  const o = ac({efekt: {}});
  for (let i = 0; i < 12; i++) {
    sut(o);
    o.bekle("şut", () => {
      const d = duyulan(o);
      assert.ok(d.length <= 7, d.join(" "));
      return o.oyun.state !== "flying";
    });
    o.ilerlet(320); // eski coşku .25 sn'de biter
    assert.equal(duyulan(o).filter(ad => ad === "cheer" || ad === "groan").length, 1);
    assert.equal(duyulan(o).filter(ad => ad === "murmur").length, 1);
  }
  o.ilerlet(6000);
  assert.deepEqual(duyulan(o), ["murmur"]);
  temiz(o);
});

test("Mod değişince eski efekt biter; ana oyunun sonucu başka modda ses çıkarmaz", () => {
  const kapat = {openMatch: o => o.tikla("closeMatch"), openFree: o => o.el("freeDialog").close()};
  for (const mod of ["openMatch", "openFree"]) {
    const o = ac({efekt: {}});
    sut(o); varan(o); o.ilerlet(200);
    assert.ok(duyulan(o).includes("cheer"));
    o.tikla(mod);
    o.ilerlet(120);
    assert.ok(!duyulan(o).includes("cheer"), mod);
    kapat[mod](o);
    o.ilerlet(120);
    assert.deepEqual(duyulan(o), ["murmur"], "düdük de pencereyle biter");
    // Top havadayken mod açılır
    sut(o);
    o.tikla(mod);
    const n = olaylar(o).length;
    varan(o); o.ilerlet(1000);
    assert.equal(olaylar(o).length, n);
    temiz(o);
  }
});

test("Sayfa gizlenince her şey susar; dönünce yalnızca tribün sürer, kapalıysa sessiz kalır", () => {
  const o = ac({spiker: SESLER, sesMotoru: {sure: 4000}, efekt: {}});
  sut(o); varan(o); o.ilerlet(300);
  o.gizle(true);
  assert.deepEqual(duyulan(o), []);
  assert.ok(o.sesler.at(-1).kesildi !== undefined);
  o.ilerlet(3000);
  o.gizle(false);
  o.ilerlet(1500);
  assert.deepEqual(duyulan(o), ["murmur"]);
  o.tikla("soundToggle");
  o.gizle(true); o.gizle(false);
  o.ilerlet(1500);
  assert.deepEqual(duyulan(o), []);
  // Havadaki şut gizliyken durur (K-031): sesi, dönünce top varınca duyulur
  o.tikla("soundToggle"); o.ilerlet(1500);
  sut(o); o.gizle(true); o.ilerlet(3000); o.gizle(false); o.ilerlet(100);
  assert.deepEqual([o.oyun.state, duyulan(o)], ["flying", ["murmur"]]);
  varan(o); o.ilerlet(200);
  assert.ok(duyulan(o).length > 1);
  temiz(o);
});

// Kısılması süren (yumuşak biten) kaynaklar: mod geçişi, yeni maç, yeni tribün tepkisi
const GECISLER = {
  "mod geçişi": o => { sut(o); varan(o); o.ilerlet(300); o.tikla("openMatch"); },
  "yeni tribün tepkisi": o => { sut(o); varan(o); o.ilerlet(300); sut(o, "disari"); varan(o); }
};
const KESMELER = {
  "kapat/aç": [o => o.tikla("soundToggle"), o => o.tikla("soundToggle")],
  "gizle/göster": [o => o.gizle(true), o => o.gizle(false)],
  "sayfadan çık/dön": [o => o.w.dispatchEvent(new o.w.Event("pagehide")), o => o.w.dispatchEvent(new o.w.Event("pageshow"))]
};
test("Kısılması süren eski efekt, kapat/aç veya gizle/gösterden sonra kaldığı yerden duyulmaz", async () => {
  for (const [gecis, hazirla] of Object.entries(GECISLER)) for (const [kesme, [dur, don]] of Object.entries(KESMELER)) for (const askiGecikmesi of [0, 60]) {
    const ad = `${gecis}, ${kesme}, durdurma ${askiGecikmesi} ms`, o = ac({efekt: {askiGecikmesi}});
    await yuklendi(o);
    hazirla(o);
    o.kare(); // kısılma sürerken
    assert.ok(o.w.gameSounds.status.fading > 0, ad + ": kısılan kaynak yok");
    const eski = o.efektler.calanlar.slice();
    dur(o);
    assert.deepEqual(duyulan(o), [], ad + ": durunca susmalı");
    assert.equal(o.w.gameSounds.status.fading, 0);
    if (askiGecikmesi === 0) o.ilerlet(500);
    don(o);
    for (let i = 0; i < 40; i++) {
      o.kare(); await bitince();
      for (const k of eski) assert.equal(o.efektler.duzey(k), 0, `${ad}: eski ${k.ad} duyuldu`);
    }
    o.ilerlet(1500);
    assert.deepEqual(duyulan(o), ["murmur"], ad);
    temiz(o);
  }
});

test("Ses izni kapalıyken veya gizliyken geç açılırsa ses hattı yeniden durur", async () => {
  for (const [dur, don] of Object.values(KESMELER)) {
    const o = ac({efekt: {gecikme: 100}});
    await yuklendi(o);
    sut(o); // izin 100 ms sonra açılacak
    dur(o);
    for (let i = 0; i < 20; i++) { o.kare(); await bitince(); }
    assert.equal(o.efektler.baglamlar[0].state, "suspended");
    assert.deepEqual(o.efektler.calanlar, []);
    don(o);
    for (let i = 0; i < 100; i++) { o.kare(); await bitince(); }
    assert.equal(o.efektler.baglamlar[0].state, "running");
    assert.ok(duyulan(o).includes("murmur"));
    temiz(o);
  }
});

test("Spiker gizli sayfada hiç konuşmaz: havadaki top bekler, sonucu dönünce vardığında bir kez söylenir", () => {
  const modlar = {
    ana: o => { sut(o); return () => o.oyun.state !== "flying"; },
    maç: o => { o.tikla("openMatch"); o.ilerlet(2500); o.oyun.matchState.aim = {x: 565, y: 200}; o.rastgele(sirayla(0.5)); o.tikla("matchKick"); return () => o.oyun.matchState.phase !== "playerFlight"; },
    frikik: o => { o.tikla("openFree"); Object.assign(o.oyun.freeAim, {x: 560, y: 150}); o.rastgele(sirayla(0.5)); o.tikla("freeKick"); return () => !o.el("freeOutcome").hidden; }
  };
  for (const [mod, oyna] of Object.entries(modlar)) for (const cikis of ["gizle", "pagehide"]) {
    const o = ac({spiker: SESLER, efekt: {}}), vardi = oyna(o);
    const soz = o.sesler.length, efekt = o.efektler.calanlar.length;
    o.gizle(true);
    if (cikis === "pagehide") o.w.dispatchEvent(new o.w.Event("pagehide"));
    o.ilerlet(5000);
    assert.ok(!vardi(), `${mod}: top gizliyken varmamalı (K-031)`);
    assert.equal(o.sesler.length, soz, `${mod}: gizliyken anons`);
    assert.equal(o.efektler.calanlar.length, efekt, `${mod}: gizliyken efekt`);
    o.gizle(false);
    if (cikis === "pagehide") o.w.dispatchEvent(new o.w.Event("pageshow"));
    assert.equal(o.sesler.length, soz, `${mod}: dönünce eski anons`);
    o.bekle("topun varması", vardi);
    o.ilerlet(400);
    assert.equal(o.sesler.length, soz + 1, `${mod}: sonuç bir kez söylenmeli`);
    temiz(o);
  }
});

test("Bekleyen maç sonucu, yeniden deneme ve sessiz izin denemesi gizli sayfada çalışmaz", () => {
  for (const kes of [o => o.gizle(true), o => o.w.dispatchEvent(new o.w.Event("pagehide"))]) {
    // Maç sonucu, son şutun anonsunun bitmesini beklerken
    const o = ac({spiker: SESLER, sesMotoru: {sure: 2000}, efekt: {}});
    o.tikla("openMatch");
    macOyna(o, {oyuncuGol: true, robotGol: false});
    const n = o.sesler.length;
    assert.ok(o.sesler.at(-1).bitti === undefined && o.sesler.at(-1).kesildi === undefined);
    kes(o);
    assert.ok(o.sesler.at(-1).kesildi !== undefined);
    o.ilerlet(1000); o.gizle(false); o.ilerlet(6000);
    assert.equal(o.sesler.length, n, "maç sonucu sonradan söylenmemeli");
    // Kaybolan anonsun yeniden denemesi beklerken
    const y = ac({spiker: SESLER, sesMotoru: {kayip: [0]}, efekt: {}});
    sut(y); varan(y);
    kes(y); y.ilerlet(600); y.gizle(false); y.ilerlet(3000);
    assert.equal(y.sesler.length, 1, "yeniden deneme çalışmamalı");
    temiz(o); temiz(y);
  }
  // Gizlenme olayı gelmeden sayfa gizli görünürse de motor çağrılmaz
  const g = ac({spiker: SESLER, sesMotoru: {kayip: [0]}, efekt: {}});
  sut(g); varan(g);
  Object.defineProperty(g.w.document, "hidden", {value: true, configurable: true});
  g.ilerlet(3000);
  assert.equal(g.sesler.length, 1);
  const izin = g.konusmaIzni();
  g.siradaki(); g.tikla("kick");
  assert.equal(g.oyun.state, "flying");
  assert.equal(g.konusmaIzni(), izin, "sessiz izin denemesi gizliyken yapılmaz");
  temiz(g);
});

test("Spiker konuşurken tribün kısılır, sonra eski düzeyine döner", () => {
  const o = ac({spiker: SESLER, efekt: {}});
  o.tikla("openMatch"); o.ilerlet(6000);
  const ugultu = o.efektler.calanlar.find(k => k.ad === "murmur"), once = o.efektler.duzey(ugultu);
  o.oyun.matchState.aim = {x: 565, y: 200}; o.rastgele(sirayla(0.5));
  o.tikla("matchKick"); asama(o, "playerResult"); o.ilerlet(400);
  assert.ok(o.efektler.duzey(ugultu) < once * 0.6);
  o.ilerlet(6000);
  assert.ok(Math.abs(o.efektler.duzey(ugultu) - once) < 0.001);
  temiz(o);
});

// --- Tarayıcı izni ve hatalar ---
test("Tercih açıkken açılışta ses istenmez; ilk şutun vuruşu duyulur", () => {
  const o = ac({efekt: {izinGerekli: true}});
  o.ilerlet(2000);
  assert.equal(o.efektler.baglamlar.length, 0, "dokunmadan ses hattı kurulmaz");
  sut(o);
  assert.deepEqual(olaylar(o), ["kick"]);
  o.ilerlet(100);
  assert.ok(duyulan(o).includes("kick"));
  temiz(o);
});

test("Ses izni geç açılırsa eski vuruş çalmaz: 250 ms içinde çalar, sonrasında atlanır", async () => {
  for (const [gecikme, calar] of [[50, true], [200, true], [400, false]]) {
    const o = ac({efekt: {gecikme}});
    sut(o);
    assert.deepEqual(olaylar(o), []);
    for (let i = 0; i < 30; i++) { o.kare(); await bitince(); }
    assert.equal(olaylar(o).filter(ad => ad === "kick").length, Number(calar), `${gecikme} ms`);
    temiz(o);
  }
});

test("Ses izni beklenirken mod değişirse veya ses kapatılırsa eski vuruş ve geç hazırlanan tribün çalmaz", async () => {
  const o = ac({efekt: {gecikme: 100}});
  sut(o);
  o.tikla("openMatch");
  for (let i = 0; i < 30; i++) { o.kare(); await bitince(); }
  assert.deepEqual(olaylar(o), ["whistle"], "yalnızca yeni modun düdüğü");
  const k = ac({efekt: {askiGecikmesi: 80}});
  sut(k);
  k.tikla("soundToggle"); // tribün henüz hazır değil, ses hattı da 80 ms daha açık
  k.ilerlet(1000);
  assert.deepEqual(k.efektler.calanlar.filter(s => s.ad === "murmur"), []);
  temiz(o); temiz(k);
});

test("Aynı anda en çok altı efekt kaynağı çalar, kısılanlar dahil: yer açmak için önce onlar kesilir", () => {
  const o = ac({efekt: {}});
  sut(o); o.ilerlet(1500);
  const suren = () => o.efektler.calanlar.filter(k => k.ad !== "murmur" && k.c.currentTime < k.bitis).length;
  // Kısılması süren kaynaklar da sınıra dahildir
  for (let i = 0; i < 12; i++) {
    if (i === 6) o.w.gameSounds.silence();
    o.w.gameSounds.play(i % 3 ? "fullTime" : "cheer");
    assert.ok(suren() <= 6, `${suren()} kaynak`);
  }
  assert.equal(suren(), 6);
  o.ilerlet(6000);
  // Dört ses kısılırken dört yeni ses: yalnızca kısılanlardan ikisi kesilir
  const cal = () => { for (let i = 0; i < 4; i++) o.w.gameSounds.play("fullTime"); };
  cal(); o.w.gameSounds.silence(); cal();
  assert.equal(suren(), 6);
  assert.deepEqual([o.w.gameSounds.status.playing.length, o.w.gameSounds.status.fading], [4, 2]);
  temiz(o);
});

test("Web Audio yoksa veya hata verirse oyun hatasız sürer; Worker yoksa sesler yine hazırlanır", () => {
  for (const efekt of [{yok: true}, {bozuk: true}]) {
    const o = ac({efekt});
    o.w.console.warn = () => {};
    for (let i = 0; i < 6; i++) { sut(o); varan(o); }
    o.tikla("soundToggle"); o.tikla("soundToggle");
    o.gizle(true); o.gizle(false);
    assert.equal(o.efektler.calanlar.length, 0);
    temiz(o);
  }
  const o = ac({efekt: {workerYok: true}});
  sut(o); varan(o);
  assert.deepEqual(olaylar(o).slice(0, 2), ["kick", "net"], "kısa sesler o anda hazırlanır");
  o.ilerlet(3000);
  sut(o); varan(o); o.ilerlet(1500);
  assert.ok(duyulan(o).includes("cheer") && duyulan(o).includes("murmur"));
  temiz(o);
});

test("Ses oyunun zarını, skorunu, ödülünü ve kaydını değiştirmez", () => {
  const oyna = secenek => {
    const o = ac({...secenek, tohum: 7});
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
  assert.equal(oyna({spiker: SESLER, efekt: {}}), oyna({}));
});
