"use strict";

// Ana oyunun şut akışı (P1-11, K-025): sıradaki şut kendiliğinden hazırlanır, bir basış tek iş yapar.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac} = require("./lib/oyun");
const {sirayla} = require("./lib/rastgele");

const BEKLEME = 1200;
const varan = o => o.bekle("şut", () => o.oyun.state !== "flying");
function sut(o, x = 560, y = 200, zar = 0.7) {
  assert.equal(o.oyun.state, "ready");
  o.rastgele(sirayla(zar));
  o.oyun.target(x, y);
  o.tikla("kick");
  assert.equal(o.oyun.state, "flying");
  varan(o);
}
const guc = (o, deger) => { o.el("power").value = deger; o.el("power").dispatchEvent(new o.w.Event("input")); };
const temiz = o => assert.deepEqual(o.hatalar, []);
// scored durumunun ne kadar sürdüğü (ms)
function beklemeSuresi(o) { const t = o.saat(); o.bekle("sıradaki şut", () => o.oyun.state === "ready"); return o.saat() - t; }

test("Beş şut beş kaydırmayla oynanır; seri bitince yenisi kendiliğinden başlamaz, ödül bir kez gelir", () => {
  const o = ac(), altin = o.oyun.profile.gold;
  for (let i = 0; i < 5; i++) {
    sut(o);
    if (i < 4) { assert.equal(o.oyun.state, "scored"); assert.ok(Math.abs(beklemeSuresi(o) - BEKLEME) < 40); }
  }
  assert.equal(o.oyun.state, "done");
  o.ilerlet(20000);
  assert.equal(o.oyun.state, "done");
  assert.equal(o.oyun.results.length, 5);
  assert.equal(o.oyun.profile.gold, altin + 10);
  assert.match(o.el("result").textContent, /Seri tamamlandı/, "seri sonucu ekranda kalır");
  temiz(o);
});

test("Sonuç, bekleme boyunca ekranda kalır; sıradaki şutta temizlenir", () => {
  const o = ac();
  sut(o);
  o.ilerlet(BEKLEME - 100);
  assert.equal(o.el("flash").hidden, false);
  assert.match(o.el("result").textContent, /Gol/);
  o.ilerlet(150);
  assert.equal(o.el("flash").hidden, true);
  assert.equal(o.el("counter").textContent, "Şut 2 / 5");
  temiz(o);
});

test("Gösterge son şutun gücünü yazar; yeni seri boş göstergeyle başlar", () => {
  const o = ac();
  assert.equal(o.el("powerText").textContent, "—");
  for (let i = 0; i < 5; i++) {
    guc(o, String(84 + i));
    sut(o, 520, 150);
    assert.equal(o.el("powerText").textContent, "%" + (84 + i));
    if (i < 4) { o.siradaki(); assert.equal(o.el("powerText").textContent, "%" + (84 + i), "sıradaki şuta kadar kalır"); }
  }
  assert.equal(o.el("playAgain").hidden, false);
  o.tikla("playAgain");
  assert.deepEqual([o.oyun.state, o.oyun.results.length, o.el("powerText").textContent, o.el("playAgain").hidden], ["ready", 0, "—", true]);
  temiz(o);
});

// --- Beklemeyi atlamak ---
const ATLA = {
  "sahaya dokunma": o => o.dokun("field", 300, 150),
  "toptan kaydırma": o => o.surukle("field", [[410, 440], [450, 330], [480, 250]])
};
test("Beklemeyi atlayan hareket yalnızca sıradaki şutu hazırlar: şut atmaz, nişanı değiştirmez", () => {
  for (const [ad, atla] of Object.entries(ATLA)) for (const an of [0, 600, BEKLEME - 40]) {
    const o = ac();
    o.kutu("field", {genislik: 820, yukseklik: 510});
    sut(o, 540, 170);
    o.ilerlet(an);
    atla(o);
    assert.deepEqual([o.oyun.state, o.oyun.results.length, o.oyun.aim.x, o.oyun.aim.y], ["ready", 1, 540, 170], ad);
    // Atlanan bekleme sonradan bir şey yapmaz
    o.ilerlet(3000);
    assert.deepEqual([o.oyun.state, o.oyun.results.length], ["ready", 1], ad);
    sut(o);
    assert.equal(o.oyun.results.length, 2);
    temiz(o);
  }
});

test("Beklerken başlayan kaydırma, şut bu arada hazırlansa da top atmaz; sonraki kaydırma atar", () => {
  const o = ac();
  o.kutu("field", {genislik: 820, yukseklik: 510});
  sut(o);
  o.ilerlet(BEKLEME - 100);
  o.isaret("field", "pointerdown", [410, 440]); // beklemeyi atlar
  assert.equal(o.oyun.state, "ready");
  o.isaret("field", "pointermove", [430, 330]); o.isaret("field", "pointerup", [440, 280]);
  assert.equal(o.oyun.state, "ready");
  o.surukle("field", [[410, 440], [450, 330], [480, 250]]);
  assert.equal(o.oyun.state, "flying");
  temiz(o);
});

test("Yeniden oyna yalnızca seri bitince görünür ve bir kez yeni seri açar", () => {
  const o = ac();
  for (let i = 0; i < 5; i++) {
    assert.equal(o.el("playAgain").hidden, true);
    sut(o);
    if (i < 4) o.siradaki();
  }
  o.el("playAgain").click(); o.el("playAgain").click();
  assert.deepEqual([o.oyun.state, o.oyun.results.length], ["ready", 0]);
  sut(o);
  o.el("playAgain").click();
  assert.equal(o.oyun.results.length, 1, "seri sürerken bir şey yapmaz");
  temiz(o);
});

// --- Duraklama ---
test("Pencere açıkken bekleme durur, kapanınca kalan süreden sürer", () => {
  const pencereler = {
    dükkân: [o => o.tikla("openShop"), o => o.el("shop").close()],
    görevler: [o => o.tikla("openMissions"), o => o.tikla("closeMissions")],
    maç: [o => o.tikla("openMatch"), o => o.tikla("closeMatch")],
    frikik: [o => o.tikla("openFree"), o => o.el("freeDialog").close()],
    turnuva: [o => o.tikla("openTournament"), o => o.el("tournamentDialog").close()]
  };
  for (const [ad, [acilis, kapanis]] of Object.entries(pencereler)) {
    const o = ac();
    sut(o);
    o.ilerlet(700);
    acilis(o);
    o.ilerlet(5000);
    assert.deepEqual([o.oyun.state, o.oyun.results.length], ["scored", 1], ad);
    kapanis(o);
    const kalan = beklemeSuresi(o);
    assert.ok(kalan > 420 && kalan < 540, `${ad}: kalan ${kalan.toFixed(0)} ms`);
    temiz(o);
  }
});

test("Top havadayken açılan pencerede sonuç bekler; dönünce tam süre görünür", () => {
  const o = ac();
  o.rastgele(sirayla(0.7)); o.oyun.target(560, 200); o.tikla("kick");
  o.tikla("openMatch");
  o.ilerlet(4000);
  assert.equal(o.oyun.state, "scored");
  o.tikla("closeMatch");
  assert.ok(Math.abs(beklemeSuresi(o) - BEKLEME) < 40);
  temiz(o);
});

// Kalan süreyi tam olarak ayarlar: sonuçtan sonra kare kare ilerler
const KARE = 1000 / 60;
const yaklasik = (olculen, beklenen, ad) => assert.ok(olculen >= beklenen - 1 && olculen <= beklenen + 2 * KARE + 1, `${ad}: ${olculen.toFixed(0)} ms, beklenen ${beklenen}`);
const olay = (o, ad) => o.w.dispatchEvent(new o.w.Event(ad));
const ARALAR = {
  "gizle/göster, kareler durdu": o => { o.gizle(true); o.dur(30000); o.gizle(false); },
  "gizle/göster, kareler seyrek sürdü": o => { o.gizle(true); for (let i = 0; i < 5; i++) o.kare(1000); o.gizle(false); },
  "kısa gizle/göster": o => { o.gizle(true); o.dur(60); o.gizle(false); },
  "pagehide/pageshow": o => { olay(o, "pagehide"); o.dur(400); olay(o, "pageshow"); },
  "gizlenip önbelleğe alındı, geri dönüldü": o => { o.gizle(true); olay(o, "pagehide"); o.dur(30000); o.gizle(false); olay(o, "pageshow"); },
  "dönüşte önce eski damgalı kareler (Chromium)": o => { o.gizle(true); o.dur(700); o.gizle(false); o.kare(1, 690); o.kare(1, 400); },
  "olay gelmeden kareler durdu": o => { o.dur(30000); },
  "pencere, kareler sürdü": o => { o.tikla("openShop"); o.ilerlet(5000); o.el("shop").close(); },
  "pencere, kareler yavaşladı": o => { o.tikla("openShop"); for (let i = 0; i < 8; i++) o.kare(90); o.dur(70); o.el("shop").close(); }
};
test("Aradan dönünce kalan süre korunur: 500 ms ve 50 ms kala, gizli sayfa, önbellek ve pencere", async () => {
  for (const [ad, ara] of Object.entries(ARALAR)) for (const kalan of [500, 50]) {
    const o = ac();
    while (o.w.document.readyState !== "complete") await new Promise(setImmediate); // jsdom'un kendi pageshow olayı
    await new Promise(setImmediate);
    sut(o);
    o.kare();
    o.ilerlet(BEKLEME - kalan - 2 * KARE);
    while (o.oyun.nextShotIn > kalan + 0.01) o.kare(Math.min(KARE, o.oyun.nextShotIn - kalan));
    yaklasik(o.oyun.nextShotIn, kalan, ad + ", hazırlık");
    const once = o.oyun.nextShotIn;
    ara(o);
    assert.deepEqual([o.oyun.state, o.oyun.results.length], ["scored", 1], ad);
    assert.equal(o.oyun.nextShotIn, once, `${ad}, ${kalan} ms: ara beklemeden düşmemeli`);
    yaklasik(beklemeSuresi(o), kalan, `${ad}, ${kalan} ms`);
    temiz(o);
  }
});

test("Düşük kare hızında bekleme uzar, kısalmaz", () => {
  const o = ac();
  sut(o);
  const t = o.saat();
  o.bekle("sıradaki şut", () => o.oyun.state === "ready", {adim: 250, enFazla: 6000});
  assert.ok(o.saat() - t >= BEKLEME);
  // Tek seferlik takılma sonucu ekrandan silmez
  const k = ac();
  sut(k);
  const once = k.oyun.nextShotIn;
  k.kare(900);
  assert.ok(once - k.oyun.nextShotIn <= 100);
  temiz(o);
});

test("Eski bekleme yeni seriyi etkilemez", () => {
  const o = ac();
  for (let i = 0; i < 5; i++) { sut(o); if (i < 4) o.siradaki(); }
  o.siradaki(); // yeni seri
  guc(o, "50"); o.oyun.target(300, 150);
  o.ilerlet(3000);
  assert.deepEqual([o.oyun.state, o.oyun.results.length, o.oyun.aim.x, o.el("power").value], ["ready", 0, 300, "50"]);
  sut(o, 300, 150);
  assert.equal(o.oyun.results.length, 1);
  temiz(o);
});

test("Otomatik geçiş ile elle geçiş aynı oyunu verir: zar sayısı, sonuçlar, ödül ve kayıt", () => {
  const oyna = gecis => {
    const o = ac({tohum: 11});
    let zar = 0;
    const asil = o.w.Math.random;
    o.w.Math.random = () => { zar++; return asil(); };
    const izler = [];
    for (let i = 0; i < 15; i++) {
      // Kaleci zamana göre salınır; iki oyunda da aynı anda şut çekilir
      while (o.oyun.state !== "ready") gecis(o);
      const an = Math.ceil((o.saat() + 1) / 4000) * 4000;
      while (o.saat() < an) o.kare(Math.min(1000 / 60, an - o.saat()));
      o.oyun.target(300 + (i * 53) % 230, 150 + (i * 31) % 100);
      o.tikla("kick"); varan(o);
      izler.push(o.oyun.results.at(-1), zar);
    }
    const {saveTime, ...kayit} = JSON.parse(o.kaydedilen());
    return JSON.stringify([izler, kayit]);
  };
  const elle = oyna(o => o.siradaki());
  assert.equal(oyna(o => o.oyun.state === "done" ? o.siradaki() : o.ilerlet(1300)), elle);
});
