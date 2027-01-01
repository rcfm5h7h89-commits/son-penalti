"use strict";

// Aşama 1 denetimindeki 18 kontrol. Denetimde 10'u geçiyor, 8'i bilinen hataydı;
// düzelenler normal teste çevrilir.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac, macOyna, yonSec, asama} = require("./lib/oyun");
const {sirayla} = require("./lib/rastgele");

const yeniKayit = ek => ({gold: 0, legacyGold: 0, owned: ["classic"], selected: "classic", ...ek});

test("Açılış hatasız, korner düğmesi gizli", () => {
  const o = ac();
  assert.deepEqual(o.hatalar, []);
  assert.equal(o.el("openCorner").hidden, true);
});

test("Penaltı: 5 şutluk seri tamamlanır, ödül ve rekor kaydedilir", () => {
  const o = ac();
  o.rastgele(sirayla(0.5)); // kaleci okuyamaz, sola atlar
  o.ilerlet(100);
  for (let i = 0; i < 5; i++) {
    assert.equal(o.oyun.state, "ready");
    o.oyun.target(560, 200);
    o.tikla("kick");
    o.ilerlet(1200);
    if (i < 4) o.siradaki();
  }
  assert.equal(o.oyun.state, "done");
  const gol = o.oyun.results.filter(r => r === "goal").length;
  assert.ok(gol >= 3, "senaryo en az 3 gol vermeli, verdiği: " + gol);
  assert.equal(o.oyun.profile.gold, 10);
  assert.equal(o.w.localStorage.getItem("son-penalti-rekor"), String(gol));
  assert.equal(JSON.parse(o.kaydedilen()).gold, 10);
});

test("Maç: galibiyet 30 altın verir ve görev sayacına işlenir", () => {
  const o = ac();
  o.tikla("openMatch");
  macOyna(o, {oyuncuGol: true, robotGol: false});
  assert.equal(o.oyun.matchState.phase, "done");
  assert.equal(o.oyun.profile.gold, 30);
  assert.equal(o.oyun.profile.missionStats.match, 1);
});

test("Turnuva: üç turu kazanan 100 altın ve kupa alır", () => {
  const o = ac();
  o.tikla("openTournament");
  o.tikla("startTournament");
  for (let tur = 0; tur < 3; tur++) {
    macOyna(o, {oyuncuGol: true, robotGol: false});
    if (tur < 2) o.tikla("restartMatch");
  }
  assert.equal(o.oyun.profile.gold, 100);
  assert.equal(o.oyun.profile.missionStats.cup, 1);
});

test("Turnuva: kaybeden elenir ve altın almaz", () => {
  const o = ac();
  o.tikla("startTournament");
  macOyna(o, {oyuncuGol: false, robotGol: true});
  assert.equal(o.oyun.tournament, null);
  assert.equal(o.oyun.profile.gold, 0);
});

test("Frikik: 5 şut tamamlanır, goller görev sayacına işlenir", () => {
  const o = ac();
  o.rastgele(sirayla(0.5));
  o.tikla("openFree");
  for (let i = 0; i < 5; i++) { o.tikla("freeKick"); o.ilerlet(4000); }
  const gol = o.el("freeGoals").textContent;
  assert.equal(o.el("freeLeft").textContent, "0");
  assert.ok(Number(gol) > 0, "senaryo en az bir gol vermeli");
  assert.equal(o.oyun.profile.missionStats.free, Number(gol));
});

test("Dükkân: satın alma altını düşürür ve yeniden açılışta kalır", () => {
  const o = ac({kayit: yeniKayit({gold: 100})});
  o.oyun.shopCards.balls.find(k => k.id === "blue").button.click();
  assert.equal(o.oyun.profile.gold, 70);
  const sonra = ac({kayit: o.kaydedilen()});
  assert.equal(sonra.oyun.profile.selected, "blue");
  assert.equal(sonra.oyun.profile.gold, 70);
});

test("Kutu: 100 altın düşer, gelen top yeniden açılışta kalır", () => {
  const o = ac({kayit: yeniKayit({gold: 100})});
  o.tikla("showBoxes");
  o.w.document.querySelector("#shopItems button").click();
  assert.equal(o.oyun.profile.gold, 0);
  const yeni = o.oyun.profile.owned.at(-1);
  assert.notEqual(yeni, "classic");
  assert.ok(ac({kayit: o.kaydedilen()}).oyun.profile.owned.includes(yeni));
});

test("Görev: ödül bir kez alınır ve yerine yeni görev gelir", () => {
  const o = ac({kayit: yeniKayit({missionGoals: 10})});
  o.tikla("openMissions");
  const once = o.w.document.querySelector("#missionRows strong").textContent;
  const dugme = o.w.document.querySelector("#missionRows button");
  dugme.click();
  dugme.click();
  assert.equal(o.oyun.profile.gold, 10);
  assert.notEqual(o.w.document.querySelector("#missionRows strong").textContent, once);
});

test("Bozuk kayıt oyunu çökertmez", () => {
  const o = ac({kayit: "{bozuk"});
  assert.deepEqual(o.hatalar, []);
  assert.equal(o.oyun.state, "ready");
});

// P0-5, yol haritası PR-9'da düzeldi. Ayrıntılı kayıt testleri: kayit.test.js.
test("Tanınmayan ürün ve alan sonraki kayıtta korunur", () => {
  const o = ac({kayit: yeniKayit({owned: ["classic", "gelecek-top"], gelecekAlan: 7})});
  o.oyun.updateProfile(p => ({...p, gold: 5}));
  const k = JSON.parse(o.kaydedilen());
  assert.equal(k.gold, 5);
  assert.deepEqual(k.owned, ["classic", "gelecek-top"]);
  assert.equal(k.gelecekAlan, 7);
});


// P0-1, yol haritası PR-2'de düzeldi.
test("Ana sahada kaydırmanın gösterdiği yer ile nişan arası en fazla 2 px", () => {
  const o = ac();
  // Tuval object-fit:contain ile çiziliyor: görüntü küçülüp ortalanıyor.
  o.kutu("field", {genislik: 848, yukseklik: 440});
  const olcek = Math.min(848 / 820, 440 / 510), bosluk = (848 - 820 * olcek) / 2;
  const ekran = (x, y) => [bosluk + x * olcek, y * olcek];
  o.surukle("field", [ekran(410, 440), ekran(410 + (594 - 410) / 1.55, 440 - (267 - 116) / 0.55)], 200);
  const p = o.oyun.aim;
  assert.ok(Math.hypot(p.x - 594, p.y - 116) <= 2, `(594, 116) yerine (${p.x.toFixed(0)}, ${p.y.toFixed(0)})`);
});

// P1-2, P1-4 ve P1-5, yol haritası PR-3'te düzeldi: pencere.test.js.

// P1-3, yol haritası PR-5'te düzeldi. Diğer direkler ve modlar: denge.test.js.
test("Direkten dönen top direğin 5 px yakınına kadar gider", () => {
  const o = ac();
  o.rastgele(sirayla(0.5));
  o.ilerlet(100);
  o.oyun.target(226, 200); // sol direk
  o.tikla("kick");
  let enYakin = Infinity;
  o.ilerlet(1400, () => { enYakin = Math.min(enYakin, Math.abs(o.cizim.sonKonum.x - 226)); });
  assert.equal(o.oyun.results[0], "post");
  assert.ok(enYakin <= 5, `en yakın uzaklık ${enYakin.toFixed(1)} px`);
  assert.ok(o.cizim.sonKonum.x > 300, "top sahaya dönmedi");
});
