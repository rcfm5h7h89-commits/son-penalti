"use strict";

// Kayıt güvenliği (P0-5, K-013, K-017): eski kayıtlar, yedek, bozuk veri, engelli depolama.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac, KAYIT} = require("./lib/oyun");

const YEDEK = KAYIT + "-yedek", BOZUK = i => `${KAYIT}-bozuk-${i}`, ESKI_ALTIN = "son-penalti-altin";
const duz = v => JSON.parse(JSON.stringify(v)); // jsdom'un kendi nesneleri deepEqual'de farklı sayılıyor
const oku = (o, anahtar) => o.w.localStorage.getItem(anahtar);
const depo = o => Object.fromEntries(Array.from({length: o.w.localStorage.length}, (_, i) => o.w.localStorage.key(i)).map(k => [k, oku(o, k)]));
// Aynı depoyla yeniden açılış
const yenidenAc = (o, ek = {}) => { const {[KAYIT]: kayit = null, ...kalan} = depo(o); return ac({kayit, depo: {...kalan, ...ek}}); };
const altinEkle = (o, n) => o.oyun.updateProfile(p => ({...p, gold: p.gold + n}));

const DOLU = {
  gold: 420, legacyGold: 30, owned: ["classic", "blue", "tiger", "box-emerald", "box-ball-3", "box-auto-ball-2"], selected: "tiger",
  ownedShirts: ["red", "box-royal", "box-auto-shirt-0"], selectedShirt: "box-auto-shirt-0",
  ownedStadiums: ["classic", "night", "box-auto-stadium-0"], selectedStadium: "box-auto-stadium-0",
  missionGoals: 57, missionClaimed: [10, 25, "free-10"], missionStats: {free: 12, match: 4, cup: 1, corner: 2},
  missionSlots: {0: {g: 1, key: "free", target: 10, reward: 13, base: 12}, 5: {g: 2, key: "cup", target: 1, reward: 30, base: 1}}
};
// Oyunun geçmişte yazdığı kayıt biçimleri: her adımda yeni alanlar eklenmiş.
const ESKI_BICIMLER = {
  "yalnız toplar": {gold: 45, legacyGold: 0, owned: ["classic", "red"], selected: "red"},
  "formalar eklenmiş": {gold: 80, legacyGold: 20, owned: ["classic"], selected: "classic", ownedShirts: ["blue"], selectedShirt: "blue"},
  "stadyumlar eklenmiş": {gold: 5, legacyGold: 0, owned: ["classic", "lime"], selected: "lime", ownedShirts: [], selectedShirt: null, ownedStadiums: ["classic", "gold"], selectedStadium: "gold"},
  "görevler eklenmiş": (({missionStats, missionSlots, ...k}) => k)(DOLU),
  "bugünkü": DOLU
};

for (const [ad, eski] of Object.entries(ESKI_BICIMLER)) {
  test(`Eski kayıt (${ad}) kayıpsız açılır ve kaydedilir`, () => {
    const o = ac({kayit: eski, depo: eski.legacyGold ? {[ESKI_ALTIN]: String(eski.legacyGold)} : {}});
    const p = duz(o.oyun.profile);
    for (const [alan, deger] of Object.entries(eski)) assert.deepEqual(p[alan], deger, alan);
    assert.equal(oku(o, KAYIT), JSON.stringify(eski), "açılış ana kaydı değiştirmemeli");
    assert.equal(oku(o, YEDEK), JSON.stringify(eski), "yedek açılışta oluşmalı");
    altinEkle(o, 1);
    const yeni = JSON.parse(oku(o, KAYIT));
    for (const [alan, deger] of Object.entries(eski)) assert.deepEqual(yeni[alan], alan === "gold" ? deger + 1 : deger, alan);
    assert.equal(yeni.version, 1);
    assert.equal(oku(o, YEDEK), oku(o, KAYIT));
    assert.deepEqual(duz(yenidenAc(o).oyun.profile), duz(o.oyun.profile));
    assert.equal(oku(o, BOZUK(1)), null);
    assert.deepEqual(o.hatalar, []);
  });
}

test("En eski biçim: yalnız altın anahtarı olan oyuncunun altını bir kez aktarılır", () => {
  let o = ac({depo: {[ESKI_ALTIN]: "70"}});
  assert.equal(o.oyun.profile.gold, 70);
  altinEkle(o, 5);
  o = yenidenAc(o);
  assert.equal(o.oyun.profile.gold, 75);
  // Eski sürüm bu arada 10 altın daha kazanmışsa yalnız fark eklenir.
  o = yenidenAc(o, {[ESKI_ALTIN]: "80"});
  altinEkle(o, 0);
  assert.equal(yenidenAc(o).oyun.profile.gold, 85);
});

test("Yeni oyuncuda gereksiz kayıt oluşmaz", () => {
  assert.deepEqual(depo(ac()), {});
});

test("Gelecekteki bir sürümün alanları, ürünleri ve sürüm numarası korunur", () => {
  const gelecek = {...DOLU, version: 7, dil: "en", ayarlar: {ses: 0.4}, owned: [...DOLU.owned, "gelecek-top"], selected: "gelecek-top",
    missionStats: {...DOLU.missionStats, yeniMod: {deneme: 3}}};
  const o = ac({kayit: gelecek});
  assert.equal(o.oyun.profile.selected, "classic", "tanınmayan top çizilemez");
  altinEkle(o, 1);
  const k = JSON.parse(oku(o, KAYIT));
  assert.deepEqual([k.version, k.dil, k.ayarlar, k.missionStats.yeniMod], [7, "en", {ses: 0.4}, {deneme: 3}]);
  assert.ok(k.owned.includes("gelecek-top"));
  assert.equal(oku(o, BOZUK(1)), null);
});

// --- Bozuk kayıt ---
const KESIK = JSON.stringify(DOLU).slice(0, 200);
for (const [ad, ham] of [["yarıda kesilmiş", KESIK], ["JSON değil", "{bozuk"], ["liste", "[1,2]"], ["sayı", "5"]]) {
  test(`Okunamayan kayıt (${ad}), yedek yok: güvenli başlangıç, ham veri durur`, () => {
    let o = ac({kayit: ham});
    assert.deepEqual([o.oyun.profile.gold, duz(o.oyun.profile.owned)], [0, ["classic"]]);
    assert.equal(oku(o, BOZUK(1)), ham);
    for (let i = 0; i < 3; i++) altinEkle(o, 5);
    o = yenidenAc(o);
    altinEkle(o, 5);
    assert.equal(o.oyun.profile.gold, 20);
    assert.equal(oku(o, BOZUK(1)), ham, "ham veri sonraki kayıtlarda da durmalı");
    assert.equal(oku(o, BOZUK(2)), null, "aynı ham veri bir kez saklanır");
    assert.doesNotMatch(o.w.document.body.textContent, /kurtarıl|geri yüklen/i);
    assert.deepEqual(o.hatalar, []);
  });
}

test("Okunamayan kayıt, geçerli yedek var: yedekten döner ve ilerleme sürer", () => {
  let o = ac({kayit: DOLU});
  altinEkle(o, 10);
  o.w.localStorage.setItem(KAYIT, KESIK);
  o = yenidenAc(o);
  assert.deepEqual(duz(o.oyun.profile), {...DOLU, version: 1, gold: 430, legacyGold: 0});
  assert.equal(oku(o, BOZUK(1)), KESIK);
  altinEkle(o, 1);
  assert.equal(JSON.parse(oku(o, KAYIT)).gold, 431);
  assert.equal(yenidenAc(o).oyun.profile.gold, 431);
});

test("Ana kayıt silinmişse yedekten döner", () => {
  const o = ac({depo: {[YEDEK]: JSON.stringify(DOLU)}});
  assert.equal(o.oyun.profile.gold, 420);
  assert.equal(o.oyun.profile.selected, "tiger");
});

test("Yedek de bozuksa güvenli başlangıçla açılır, sağlam ana kaydı bozuk yedek etkilemez", () => {
  const ikisi = ac({kayit: KESIK, depo: {[YEDEK]: "{"}});
  assert.equal(ikisi.oyun.profile.gold, 0);
  const saglam = ac({kayit: DOLU, depo: {[YEDEK]: "{"}});
  assert.equal(saglam.oyun.profile.gold, 420);
  assert.equal(oku(saglam, YEDEK), JSON.stringify(DOLU), "yedek açılışta onarılır");
});

const BOZUK_ALANLAR = [
  ["altın yazı olmuş", {gold: "420"}, p => p.gold, 0, 420],
  ["altın eksi", {gold: -5}, p => p.gold, 0, 420],
  ["top listesi yok olmuş", {owned: null}, p => p.owned, ["classic"], DOLU.owned],
  ["top listesinde yabancı öğe", {owned: ["classic", 7, "blue"]}, p => p.owned, ["classic", "blue"], DOLU.owned],
  ["gol sayacı kesirli", {missionGoals: 1.5}, p => p.missionGoals, 0, 57],
  ["mod sayacı yazı", {missionStats: {free: "12", match: 4}}, p => p.missionStats, {match: 4}, DOLU.missionStats],
  ["görev yuvası bozuk", {missionSlots: {0: null, 5: DOLU.missionSlots[5]}}, p => p.missionSlots, {5: DOLU.missionSlots[5]}, DOLU.missionSlots]
];
for (const [ad, degisen, al, yedeksiz, yedekli] of BOZUK_ALANLAR) {
  test(`Tek alan bozuk (${ad}): kalan ilerleme durur, alan yedekten tamamlanır`, () => {
    const ham = JSON.stringify({...DOLU, ...degisen});
    for (const [d, beklenen] of [[{}, yedeksiz], [{[YEDEK]: JSON.stringify(DOLU)}, yedekli]]) {
      const o = ac({kayit: ham, depo: d});
      assert.deepEqual(duz(al(o.oyun.profile)), beklenen);
      assert.deepEqual(duz(o.oyun.profile.ownedStadiums), DOLU.ownedStadiums);
      assert.deepEqual(duz(o.oyun.profile.missionClaimed), DOLU.missionClaimed);
      o.tikla("openMissions");
      altinEkle(o, 1);
      assert.equal(oku(o, BOZUK(1)), ham);
      assert.deepEqual(o.hatalar, []);
      assert.deepEqual(duz(al(yenidenAc(o).oyun.profile)), typeof beklenen === "number" && "gold" in degisen ? beklenen + 1 : beklenen);
    }
  });
}

test("Farklı bozuk kayıtlar birbirinin üstüne yazılmaz; ilk dördü hep durur", () => {
  let o = ac();
  for (let i = 1; i <= 7; i++) {
    altinEkle(o, 1);
    o.w.localStorage.setItem(KAYIT, "{bozuk " + i);
    o = yenidenAc(o);
  }
  assert.deepEqual([1, 2, 3, 4, 5].map(i => oku(o, BOZUK(i))), ["{bozuk 1", "{bozuk 2", "{bozuk 3", "{bozuk 4", "{bozuk 7"]);
  assert.equal(oku(o, BOZUK(6)), null);
  assert.equal(o.oyun.profile.gold, 7);
});

// --- Yazılamayan depolama ---
function yazmaEngeli(o, engelli) {
  const asil = o.w.Storage.prototype.setItem;
  o.w.Storage.prototype.setItem = function (k, v) {
    if (engelli(k)) throw new o.w.DOMException("dolu", "QuotaExceededError");
    return asil.call(this, k, v);
  };
}

test("Bozuk kaydın kopyası alınamıyorsa üstüne yazılmaz, ilerleme yedekte sürer", () => {
  const o = ac();
  o.w.localStorage.setItem(KAYIT, KESIK);
  yazmaEngeli(o, k => k.includes("-bozuk-"));
  altinEkle(o, 5);
  altinEkle(o, 5);
  assert.equal(oku(o, KAYIT), KESIK, "tek kopyası olan ham veri silindi");
  assert.equal(JSON.parse(oku(o, YEDEK)).gold, 10);
  const sonra = yenidenAc(o);
  assert.equal(sonra.oyun.profile.gold, 10);
  assert.equal(oku(sonra, BOZUK(1)), KESIK);
});

test("Ana kayıt yazılırken alan biterse eski kayıt bozulmaz ve oturum sürer", () => {
  const o = ac({kayit: DOLU});
  yazmaEngeli(o, () => true);
  altinEkle(o, 5);
  assert.equal(oku(o, KAYIT), JSON.stringify(DOLU));
  assert.equal(oku(o, YEDEK), JSON.stringify(DOLU));
  assert.deepEqual(o.hatalar, []);
});

test("Başka sekmenin kazandığı altın ezilmez", () => {
  const o = ac({kayit: DOLU});
  o.w.localStorage.setItem(KAYIT, JSON.stringify({...DOLU, gold: 500}));
  altinEkle(o, 5);
  assert.equal(o.oyun.profile.gold, 505);
  o.w.localStorage.clear();
  o.w.dispatchEvent(new o.w.StorageEvent("storage", {key: null}));
  assert.deepEqual([o.oyun.profile.gold, duz(o.oyun.profile.owned)], [0, ["classic"]], "depo temizlenince baştan başlar");
});

test("Kayıt, yazılıp yeniden okununca değişmez ve kaç kez açılırsa açılsın aynıdır", () => {
  let o = ac({kayit: DOLU, depo: {[ESKI_ALTIN]: "30"}});
  altinEkle(o, 0);
  const ilk = depo(o);
  for (let i = 0; i < 4; i++) { o = yenidenAc(o); altinEkle(o, 0); }
  assert.deepEqual(depo(o), ilk);
});
