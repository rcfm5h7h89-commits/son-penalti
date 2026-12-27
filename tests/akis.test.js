"use strict";

// Ana oyunun şut akışı (P1-11, K-025): sıradaki şut kendiliğinden hazırlanır, bir basış tek iş yapar.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac} = require("./lib/oyun");
const {sirayla} = require("./lib/rastgele");

const BEKLEME = 1200, KORUMA = 300;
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

test("Beş şut beş basışla oynanır; seri bitince yenisi kendiliğinden başlamaz, ödül bir kez gelir", () => {
  const o = ac(), altin = o.oyun.profile.gold;
  let basis = 0;
  o.el("kick").addEventListener("click", () => basis++);
  for (let i = 0; i < 5; i++) {
    sut(o);
    if (i < 4) { assert.equal(o.oyun.state, "scored"); assert.ok(Math.abs(beklemeSuresi(o) - BEKLEME) < 40); o.ilerlet(KORUMA); }
  }
  assert.equal(basis, 5);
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
  assert.equal(o.el("kick").disabled, false);
  temiz(o);
});

test("Aynı seride nişan ve güç kalır; yeni seri varsayılanla başlar", () => {
  const o = ac();
  guc(o, "84");
  for (let i = 0; i < 5; i++) {
    sut(o, 520, 150);
    if (i === 4) break;
    if (i % 2) o.siradaki(); else o.ilerlet(BEKLEME + KORUMA + 50);
    assert.deepEqual([o.oyun.aim.x, o.oyun.aim.y, o.el("power").value, o.el("powerText").textContent], [520, 150, "84", "%84"]);
  }
  o.siradaki();
  assert.deepEqual([o.oyun.state, o.oyun.results.length, o.oyun.aim.x, o.oyun.aim.y, o.el("power").value], ["ready", 0, 410, 195, "68"]);
  temiz(o);
});

// --- Beklemeyi atlamak ---
const ATLA = {
  düğme: o => o.tikla("kick"),
  "boşluk tuşu": o => o.tus(" ", "Space"),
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

test("Çift basış istemsiz şut atmaz: atladıktan veya kendiliğinden hazırlandıktan hemen sonraki basış sayılmaz", () => {
  for (const [ad, bas] of Object.entries({düğme: ATLA["düğme"], boşluk: ATLA["boşluk tuşu"]})) {
    // Bilerek atlama, ardından ikinci basış
    const o = ac();
    sut(o);
    bas(o); o.ilerlet(120); bas(o);
    assert.equal(o.oyun.state, "ready", ad);
    o.ilerlet(KORUMA); bas(o);
    assert.equal(o.oyun.state, "flying", ad + ": koruma bitince şut atılır");
    // Tam o anda kendiliğinden hazırlanan şut
    const k = ac();
    sut(k);
    k.bekle("sıradaki şut", () => k.oyun.state === "ready");
    k.ilerlet(100); bas(k);
    assert.equal(k.oyun.state, "ready", ad);
    // Seri bitince: yeniden oyna, ardından ikinci basış
    const s = ac();
    for (let i = 0; i < 5; i++) { sut(s); if (i < 4) s.siradaki(); }
    bas(s); s.ilerlet(100); bas(s);
    assert.deepEqual([s.oyun.state, s.oyun.results.length], ["ready", 0], ad);
    temiz(o); temiz(k); temiz(s);
  }
});

test("Beklerken başlayan uzun basış, şut hazırlandıktan sonra bırakılırsa top atmaz; sonraki basış atar", () => {
  for (const [basla, tur] of [["pointerdown", "MouseEvent"], ["keydown", "KeyboardEvent"]]) {
    const o = ac(), basildi = () => o.el("kick").dispatchEvent(new o.w[tur](basla, {bubbles: true, key: "Enter", cancelable: true}));
    sut(o);
    o.ilerlet(BEKLEME - 200);
    basildi();
    o.ilerlet(1000); // şut bu arada hazırlanır, koruma süresi de geçer
    assert.equal(o.oyun.state, "ready");
    o.tikla("kick");
    assert.equal(o.oyun.state, "ready", basla);
    basildi(); o.tikla("kick");
    assert.equal(o.oyun.state, "flying", basla);
    temiz(o);
  }
});

test("İptal edilen veya ilgisiz basış unutulur: sonraki bağımsız tıklama çalışır", () => {
  const isaret = (o, tur, ayar = {}) => { const e = new o.w.MouseEvent(tur, {bubbles: true, cancelable: true, button: 0, clientX: 50, clientY: 20, ...ayar}); Object.defineProperty(e, "isPrimary", {value: ayar.birincil ?? true}); return e; };
  const tus = (o, key) => o.el("kick").dispatchEvent(new o.w.KeyboardEvent("keydown", {key, bubbles: true, cancelable: true}));
  const basislar = {
    "Tab": o => tus(o, "Tab"),
    "ok tuşu": o => tus(o, "ArrowUp"),
    "sağ düğme": o => o.el("kick").dispatchEvent(isaret(o, "pointerdown", {button: 2})),
    "ikinci parmak": o => o.el("kick").dispatchEvent(isaret(o, "pointerdown", {birincil: false})),
    "pointercancel": o => { o.el("kick").dispatchEvent(isaret(o, "pointerdown")); o.el("kick").dispatchEvent(isaret(o, "pointercancel")); },
    "odak kaybı": o => { tus(o, " "); o.el("kick").dispatchEvent(new o.w.FocusEvent("blur")); },
    "düğmenin dışında bırakma": o => { o.el("kick").dispatchEvent(isaret(o, "pointerdown")); o.w.document.body.dispatchEvent(isaret(o, "pointerup", {clientX: 400, clientY: 400})); },
    "dokunup dışına kaydırma": o => { o.el("kick").dispatchEvent(isaret(o, "pointerdown")); o.el("kick").dispatchEvent(isaret(o, "pointerup", {clientX: 50, clientY: 90})); }
  };
  for (const [ad, basis] of Object.entries(basislar)) {
    const o = ac();
    o.kutu("kick", {genislik: 200, yukseklik: 40});
    sut(o);
    o.ilerlet(200);
    basis(o);
    o.ilerlet(2000);
    assert.equal(o.oyun.state, "ready", ad);
    o.tikla("kick"); // ekran okuyucu gibi: öncesinde pointerdown veya keydown yok
    assert.equal(o.oyun.state, "flying", ad);
    temiz(o);
  }
  // Düğmenin içinde bırakılan uzun basış korunmaya devam eder
  const u = ac();
  u.kutu("kick", {genislik: 200, yukseklik: 40});
  sut(u);
  u.el("kick").dispatchEvent(isaret(u, "pointerdown"));
  u.ilerlet(2000);
  u.el("kick").dispatchEvent(isaret(u, "pointerup"));
  u.tikla("kick");
  assert.equal(u.oyun.state, "ready");
});

test("Basılı tutulan Enter ve boşluk şutları kendiliğinden sürdürmez", () => {
  const o = ac();
  sut(o);
  o.ilerlet(2000);
  const olay = new o.w.KeyboardEvent("keydown", {key: "Enter", repeat: true, bubbles: true, cancelable: true});
  o.el("kick").dispatchEvent(olay);
  assert.ok(olay.defaultPrevented, "yinelenen Enter düğmeye basmaz");
  o.w.dispatchEvent(new o.w.KeyboardEvent("keydown", {key: " ", code: "Space", repeat: true, bubbles: true, cancelable: true}));
  assert.equal(o.oyun.state, "ready");
  // Boşluğun yinelenmesi engellenmez: tarayıcı onu tek tıklamaya çevirir, engellemek o tıklamayı da silebilir
  const bosluk = new o.w.KeyboardEvent("keydown", {key: " ", code: "Space", repeat: true, bubbles: true, cancelable: true});
  o.el("kick").focus(); o.el("kick").dispatchEvent(bosluk);
  assert.equal(bosluk.defaultPrevented, false);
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
