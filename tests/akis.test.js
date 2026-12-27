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

test("Basılı tutulan Enter ve boşluk şutları kendiliğinden sürdürmez", () => {
  const o = ac();
  sut(o);
  o.ilerlet(2000);
  const olay = new o.w.KeyboardEvent("keydown", {key: "Enter", repeat: true, bubbles: true, cancelable: true});
  o.el("kick").dispatchEvent(olay);
  assert.ok(olay.defaultPrevented, "yinelenen Enter düğmeye basmaz");
  o.w.dispatchEvent(new o.w.KeyboardEvent("keydown", {key: " ", code: "Space", repeat: true, bubbles: true, cancelable: true}));
  assert.equal(o.oyun.state, "ready");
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

test("Gizli sayfada bekleme durur: kareler sürse de dursa da dönünce kalan süreden sürer", () => {
  // Kareler sürüyor (bazı tarayıcılar gizli sayfada seyrek kare verir)
  const o = ac();
  sut(o);
  o.ilerlet(700);
  o.gizle(true); o.ilerlet(5000);
  assert.equal(o.oyun.state, "scored");
  o.gizle(false);
  assert.ok(Math.abs(beklemeSuresi(o) - 500) < 60);
  // Kareler tamamen durdu: dönüşte tek kare 30 saniye ileridedir
  const d = ac();
  sut(d);
  d.ilerlet(700);
  d.kare(30000);
  assert.equal(d.oyun.state, "scored", "uzun ara beklemeden sayılmaz");
  const kalan = beklemeSuresi(d);
  assert.ok(kalan > 350 && kalan < 460, `kalan ${kalan.toFixed(0)} ms`);
  temiz(o); temiz(d);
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
