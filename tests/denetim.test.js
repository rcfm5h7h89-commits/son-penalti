"use strict";

// Aşama 1 denetimindeki 18 kontrol: 10'u geçiyor, 8'i bilinen hata.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac, macOyna} = require("./lib/oyun");
const {bilinenHata, kosul} = require("./lib/bilinen");
const {sirayla} = require("./lib/rastgele");

const yeniKayit = ek => ({gold: 0, legacyGold: 0, owned: ["classic"], selected: "classic", ...ek});

test("Açılış hatasız, korner düğmesi gizli", () => {
  const o = ac();
  assert.deepEqual(o.hatalar, []);
  assert.equal(o.el("openCorner").hidden, true);
});

test("Penaltı: 5 şutluk seri tamamlanır, ödül ve rekor kaydedilir", () => {
  const o = ac();
  o.rastgele(sirayla(0.5));
  o.ilerlet(100);
  for (let i = 0; i < 5; i++) {
    assert.equal(o.oyun.state, "ready");
    o.tikla("kick");
    o.ilerlet(1200);
    if (i < 4) o.tikla("kick");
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
  macOyna(o, true);
  assert.equal(o.oyun.matchState.phase, "done");
  assert.equal(o.oyun.profile.gold, 30);
  assert.equal(o.oyun.profile.missionStats.match, 1);
});

test("Turnuva: üç turu kazanan 100 altın ve kupa alır", () => {
  const o = ac();
  o.tikla("openTournament");
  o.tikla("startTournament");
  for (let tur = 0; tur < 3; tur++) {
    macOyna(o, true);
    if (tur < 2) o.tikla("restartMatch");
  }
  assert.equal(o.oyun.profile.gold, 100);
  assert.equal(o.oyun.profile.missionStats.cup, 1);
});

test("Turnuva: kaybeden elenir ve altın almaz", () => {
  const o = ac();
  o.tikla("startTournament");
  macOyna(o, false);
  assert.equal(o.oyun.tournament, null);
  assert.equal(o.oyun.profile.gold, 0);
});

test("Frikik: 5 şut tamamlanır, goller görev sayacına işlenir", () => {
  const o = ac();
  o.rastgele(sirayla(0.5));
  o.tikla("openFree");
  for (let i = 0; i < 5; i++) { o.tikla("freeKick"); o.ilerlet(4000); }
  const [, gol, sut] = o.el("freeScore").textContent.match(/Gol: (\d+) \/ (\d+)/);
  assert.equal(Number(sut), 5);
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

bilinenHata("P0-5", "tanınmayan ürün ve alan sonraki kayıtta korunur", () => {
  const o = ac({kayit: yeniKayit({owned: ["classic", "gelecek-top"], gelecekAlan: 7})});
  o.oyun.updateProfile(p => ({...p, gold: 5}));
  const k = JSON.parse(o.kaydedilen());
  kosul(k.gold === 5, "kayıt yazılmadı");
  assert.ok(k.owned.includes("gelecek-top") && k.gelecekAlan === 7, "silindi: " + JSON.stringify({owned: k.owned, gelecekAlan: k.gelecekAlan}));
});

for (const [ad, dugme] of [["Görevler", "openMissions"], ["Turnuva", "openTournament"]]) {
  bilinenHata("P1-5", `${ad} açıkken ok tuşu arkadaki nişanı değiştirmez`, () => {
    const o = ac();
    o.tikla(dugme);
    const once = o.oyun.aim.x;
    o.tus("ArrowLeft");
    assert.ok(o.oyun.aim.x === once, `nişan ${once} → ${o.oyun.aim.x}`);
  });
}

bilinenHata("P1-1", "menüde olmayan mod görev olarak verilmez", () => {
  const o = ac();
  o.tikla("openMissions");
  kosul(o.el("openCorner").hidden, "korner menüde görünüyor");
  const korner = [...o.w.document.querySelectorAll("#missionRows strong")].map(x => x.textContent).filter(x => /korner/i.test(x));
  assert.ok(korner.length === 0, "erişilemeyen görev sayısı: " + korner.length);
});

bilinenHata("P0-1", "ana sahada dokunulan yer ile nişan arası en fazla 2 px", () => {
  const o = ac();
  // Tuval object-fit:contain ile çiziliyor: görüntü küçülüp ortalanıyor.
  o.kutu("field", 848, 440);
  const olcek = Math.min(848 / 820, 440 / 510), solBosluk = (848 - 820 * olcek) / 2;
  const p = o.oyun.pointOnField({clientX: solBosluk + 594 * olcek, clientY: 116 * olcek});
  assert.ok(Math.hypot(p.x - 594, p.y - 116) <= 2, `(594, 116) yerine (${p.x.toFixed(0)}, ${p.y.toFixed(0)})`);
});

bilinenHata("P1-4", "robot topu dışarı atınca kurtarış yazmaz", () => {
  const o = ac();
  o.tikla("openMatch");
  o.rastgele(sirayla(0.5));
  o.tikla("matchKick");
  o.ilerlet(1500);
  o.rastgele(sirayla(0, 0.95, 0.1)); // sola atar, isabetsiz, kurtarma zarı tutar
  o.w.document.querySelector('[data-match-direction="Sol"]').click();
  o.ilerlet(900);
  kosul(o.oyun.matchState.phase === "robotResult" && o.oyun.matchState.robotGoals === 0, "robot topu dışarı atmadı");
  assert.ok(!/Kurtardın/.test(o.oyun.matchState.status), "yazan: " + o.oyun.matchState.status);
});

bilinenHata("P1-2", "frikik ilerlemesi, kare zamanı geriden gelse de eksiye düşmez", () => {
  const o = ac({rafGecikmesi: 3000});
  o.ilerlet(3100);
  o.tikla("openFree");
  o.tikla("freeKick");
  o.kare();
  const yazi = o.el("freeStatus").textContent;
  kosul(/%/.test(yazi), "ilerleme yazısı yok: " + yazi);
  assert.ok(!/%-/.test(yazi), "yazan: " + yazi);
});

bilinenHata("P1-3", "direkten dönen top direğin 5 px yakınına kadar gider", () => {
  const o = ac();
  o.rastgele(sirayla(0.5));
  o.ilerlet(100);
  o.oyun.aim.x = 226; // sol direk
  o.oyun.aim.y = 200;
  o.tikla("kick");
  let enYakin = Infinity;
  o.ilerlet(1200, () => { enYakin = Math.min(enYakin, Math.abs(o.cizim.sonKonum.x - 226)); });
  kosul(o.oyun.results[0] === "post", "şut direğe gitmedi: " + o.oyun.results[0]);
  assert.ok(enYakin <= 5, "en yakın uzaklık " + enYakin.toFixed(0) + " px");
});
