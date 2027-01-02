"use strict";

// Kayıt güvenliği (P0-5, K-013, K-017): eski kayıtlar, yedek, bozuk veri, engelli depolama.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {ac, KAYIT} = require("./lib/oyun");

const YEDEK = KAYIT + "-yedek", BOZUK = i => `${KAYIT}-bozuk-${i}`, ESKI_ALTIN = "son-penalti-altin";
const duz = v => JSON.parse(JSON.stringify(v)); // jsdom'un kendi nesneleri deepEqual'de farklı sayılıyor
const oku = (o, anahtar) => o.w.localStorage.getItem(anahtar);
const depo = o => Object.fromEntries(Array.from({length: o.w.localStorage.length}, (_, i) => o.w.localStorage.key(i)).map(k => [k, oku(o, k)]));
// Aynı depoyla yeniden açılış
const yenidenAc = (o, ek = {}) => { const {[KAYIT]: kayit = null, ...kalan} = depo(o); return ac({kayit, depo: {...kalan, ...ek}}); };
// Yedek, profili bir zarf içinde tutar: {revision, replaces, profile}
const zarf = (profile, ek = {}) => JSON.stringify({...ek, profile});
const yedekProfil = o => JSON.parse(oku(o, YEDEK)).profile;
// Ana kaydın sıra numarası dışındaki içeriği
const anaProfil = o => { const {saveRevision, ...p} = JSON.parse(oku(o, KAYIT)); return p; };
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
    assert.deepEqual(yedekProfil(o), eski, "yedek açılışta oluşmalı");
    altinEkle(o, 1);
    const yeni = JSON.parse(oku(o, KAYIT));
    for (const [alan, deger] of Object.entries(eski)) assert.deepEqual(yeni[alan], alan === "gold" ? deger + 1 : deger, alan);
    assert.equal(yeni.version, 1);
    assert.deepEqual(yedekProfil(o), anaProfil(o));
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
  const o = ac({depo: {[YEDEK]: zarf(DOLU)}});
  assert.equal(o.oyun.profile.gold, 420);
  assert.equal(o.oyun.profile.selected, "tiger");
});

test("Yedek de bozuksa güvenli başlangıçla açılır, sağlam ana kaydı bozuk yedek etkilemez", () => {
  const ikisi = ac({kayit: KESIK, depo: {[YEDEK]: "{"}});
  assert.equal(ikisi.oyun.profile.gold, 0);
  const saglam = ac({kayit: DOLU, depo: {[YEDEK]: "{"}});
  assert.equal(saglam.oyun.profile.gold, 420);
  assert.deepEqual(yedekProfil(saglam), DOLU, "yedek açılışta onarılır");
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
    for (const [d, beklenen] of [[{}, yedeksiz], [{[YEDEK]: zarf(DOLU)}, yedekli]]) {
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

test("Boş metin ve null yazısı da bozuk sayılır: hamı saklanır; anahtar hiç yoksa saklanacak şey yoktur", () => {
  for (const ham of ["", "null", "0", "false", '""']) {
    const o = ac({kayit: ham});
    altinEkle(o, 5);
    assert.equal(oku(o, BOZUK(1)), ham, JSON.stringify(ham));
    assert.equal(yenidenAc(o).oyun.profile.gold, 5);
    const yedekli = ac({kayit: ham, depo: {[YEDEK]: zarf(DOLU)}});
    assert.equal(yedekli.oyun.profile.gold, 420, JSON.stringify(ham));
  }
  const yeni = ac();
  altinEkle(yeni, 5);
  assert.equal(oku(yeni, BOZUK(1)), null);
});

test("Bozuk yedek de üstüne yazılmadan önce saklanır", () => {
  const kismi = zarf({...DOLU, gold: "9000"});
  for (const ham of ["{", "", "null", "{}", kismi]) {
    const acilis = ac({kayit: DOLU, depo: {[YEDEK]: ham}});
    assert.equal(oku(acilis, BOZUK(1)), ham);
    assert.deepEqual(yedekProfil(acilis), DOLU);
  }
  // Ana kayıt yokken bozuk yedek: ilk yazma onu korur
  const o = ac({depo: {[YEDEK]: kismi}});
  altinEkle(o, 5);
  assert.equal(oku(o, BOZUK(1)), kismi);
  // İkisi de bozuk: ikisi de saklanır
  const iki = ac({kayit: KESIK, depo: {[YEDEK]: "{"}});
  altinEkle(iki, 5);
  assert.deepEqual([oku(iki, BOZUK(1)), oku(iki, BOZUK(2))], [KESIK, "{"]);
  // Yedek saklanamıyorsa üstüne yazılmaz, ana kayıt yine yazılır
  const dar = ac({kayit: DOLU, depo: {[YEDEK]: "{"}, hazirla: w => yazmaEngeli(w, k => k.includes("-bozuk-"))});
  altinEkle(dar, 5);
  assert.deepEqual([oku(dar, YEDEK), JSON.parse(oku(dar, KAYIT)).gold], ["{", 425]);
  assert.equal(dar.el("saveWarning").hidden, true);
});

// --- Yazılamayan depolama ---
// engelli(anahtar) doğruysa yazma hata verir. Geri verilen işlev engeli kaldırır.
function yazmaEngeli(w, engelli) {
  const asil = w.Storage.prototype.setItem;
  w.Storage.prototype.setItem = function (k, v) {
    if (engelli(k)) throw new w.DOMException("dolu", "QuotaExceededError");
    return asil.call(this, k, v);
  };
  return () => { w.Storage.prototype.setItem = asil; };
}
const uyari = o => !o.el("saveWarning").hidden;
const altin = (o, anahtar) => (anahtar === YEDEK ? yedekProfil(o) : anaProfil(o)).gold;

for (const [ad, ilk] of [["eski biçim, ilk açılış", DOLU], ["bu sürümün yazdığı", {...DOLU, version: 1, saveRevision: 9}]]) {
  test(`Yalnız ana yazım engelli (${ad}): iki ödül de yedekte sürer, yeniden açılışta geri gelir`, () => {
    let o = ac({kayit: ilk});
    yazmaEngeli(o.w, k => k === KAYIT);
    altinEkle(o, 5);
    altinEkle(o, 5);
    assert.deepEqual([o.oyun.profile.gold, altin(o, KAYIT), altin(o, YEDEK)], [430, 420, 430]);
    assert.equal(uyari(o), false, "ilerleme yedekte, uyarı gerekmez");
    // Engel sürerken yeniden açılış: ne yedek ezilir ne ilerleme döner
    let sonra = {[KAYIT]: oku(o, KAYIT), ...depo(o)};
    for (let i = 1; i <= 2; i++) {
      const {[KAYIT]: kayit, ...kalan} = sonra;
      o = ac({kayit, depo: kalan, hazirla: w => yazmaEngeli(w, k => k === KAYIT)});
      assert.equal(o.oyun.profile.gold, 425 + 5 * i);
      altinEkle(o, 5);
      sonra = depo(o);
    }
    assert.equal(altin(o, YEDEK), 440);
    // Engel kalkınca açılış iki kopyayı eşitler
    o = yenidenAc(o);
    assert.deepEqual([o.oyun.profile.gold, altin(o, KAYIT), altin(o, YEDEK)], [440, 440, 440]);
    assert.equal("replaces" in JSON.parse(oku(o, YEDEK)), false);
    altinEkle(o, 1);
    assert.equal(yenidenAc(o).oyun.profile.gold, 441);
  });
}

test("Yalnız yedek yazımı engelli: ana kayıt geçerlidir, eski yedek ona karışmaz", () => {
  let o = ac({kayit: DOLU});
  yazmaEngeli(o.w, k => k === YEDEK);
  altinEkle(o, 5);
  altinEkle(o, 5);
  assert.deepEqual([altin(o, KAYIT), altin(o, YEDEK), uyari(o)], [430, 420, false]);
  o = yenidenAc(o);
  assert.deepEqual([o.oyun.profile.gold, altin(o, YEDEK)], [430, 430]);
});

test("Önce ana, sonra yedek yazımı engellenir: en yeni başarılı yazım kazanır", () => {
  const o = ac({kayit: DOLU});
  let engelli = KAYIT;
  yazmaEngeli(o.w, k => k === engelli);
  altinEkle(o, 5);
  engelli = YEDEK;
  altinEkle(o, 5);
  assert.deepEqual([altin(o, KAYIT), altin(o, YEDEK)], [430, 425]);
  assert.equal(yenidenAc(o).oyun.profile.gold, 430);
});

for (const [ad, ham, baslangic] of [["okunamayan", KESIK, 0], ["tek alanı bozuk", JSON.stringify({...DOLU, missionGoals: "57"}), 420]]) {
  test(`Bozuk kaydın (${ad}) kopyası alınamıyorsa üstüne yazılmaz, ilerleme yedekte sürer`, () => {
    let o = ac();
    o.w.localStorage.setItem(KAYIT, ham);
    yazmaEngeli(o.w, k => k.includes("-bozuk-"));
    altinEkle(o, 5);
    altinEkle(o, 5);
    assert.equal(o.oyun.profile.gold, baslangic + 10);
    assert.equal(oku(o, KAYIT), ham, "tek kopyası olan ham veri silindi");
    assert.equal(altin(o, YEDEK), baslangic + 10);
    assert.equal(uyari(o), false);
    o = yenidenAc(o);
    assert.equal(o.oyun.profile.gold, baslangic + 10, "eski ana kaydın sağlam alanları yedeği ezdi");
    assert.equal(oku(o, BOZUK(1)), ham);
    altinEkle(o, 5);
    assert.equal(altin(o, KAYIT), baslangic + 15);
  });
}

test("Hiçbir yere yazılamıyorsa oyuncu uyarılır, ödüller oturumda birikir, engel kalkınca hepsi kaydedilir", () => {
  const o = ac({kayit: DOLU});
  const kaldir = yazmaEngeli(o.w, () => true);
  assert.equal(uyari(o), false);
  altinEkle(o, 5);
  assert.equal(uyari(o), true);
  assert.match(o.el("saveWarning").textContent, /Kayıt yapılamıyor/);
  altinEkle(o, 5);
  o.tikla("openShop");
  assert.equal(o.el("gold").textContent, "430", "dükkân açılınca oturumdaki altın kaybolmamalı");
  assert.deepEqual([oku(o, KAYIT), oku(o, YEDEK)], [JSON.stringify(DOLU), zarf(DOLU)]);
  assert.equal(yenidenAc(o).oyun.profile.gold, 420, "uyarı doğru: kaydedilemeyen ilerleme kapanınca gider");
  kaldir();
  altinEkle(o, 5);
  assert.equal(uyari(o), false);
  assert.equal(yenidenAc(o).oyun.profile.gold, 435);
  assert.deepEqual(o.hatalar, []);
});

test("Yazma sessizce başarısız olursa başarı sayılmaz", () => {
  const o = ac({kayit: DOLU});
  o.w.Storage.prototype.setItem = () => {};
  altinEkle(o, 5);
  assert.deepEqual([uyari(o), o.oyun.profile.gold], [true, 425]);
});

test("Depolama tümüyle yasakken de uyarı çıkar ve altın birikir", () => {
  for (const depoEngeli of ["yontem", "erisim"]) {
    const o = ac({depoEngeli});
    altinEkle(o, 5);
    altinEkle(o, 5);
    assert.deepEqual([uyari(o), o.oyun.profile.gold], [true, 10]);
    assert.deepEqual(o.hatalar, []);
  }
});

test("Kayıt uyarısı İngilizcede de çevrilir", async () => {
  const o = ac({dil: "en-US", depoEngeli: "yontem"});
  altinEkle(o, 5);
  await new Promise(setImmediate);
  assert.match(o.el("saveWarning").textContent, /^Can't save\./);
});

// --- Gelecek ve geçmiş sürümler ---
test("Gelecek sürümün iç içe alanları gerçek oyun ve görev akışında korunur", () => {
  const yuva = {g: 1, key: "free", target: 10, reward: 13, base: 0, rozet: {renk: "mavi"}};
  let o = ac({kayit: {...DOLU, version: 3, missionStats: {free: 12, yeniMod: {deneme: 3}},
    missionSlots: {5: yuva, 7: {g: 1, key: "free", target: 99, reward: 13, base: 0, ek: [1, 2]}, 40: {baskaBicim: true}, sezon: {ad: "kış"}}}});
  const gor = () => { const k = JSON.parse(oku(o, KAYIT)); return [k.missionStats.yeniMod, k.missionSlots[7].ek, k.missionSlots[40], k.missionSlots.sezon, k.version]; };
  const korunan = [{deneme: 3}, [1, 2], {baskaBicim: true}, {ad: "kış"}, 3];
  // Penaltı golü, frikik görevi ödülü
  o.oyun.target(560, 200);
  o.rastgele(() => 0.7);
  o.tikla("kick");
  o.bekle("şut", () => o.oyun.state !== "flying");
  assert.deepEqual(gor(), korunan);
  o.tikla("openMissions");
  o.w.document.querySelector('#missionRows [data-slot="5"] button').click();
  const k = JSON.parse(oku(o, KAYIT));
  assert.equal(k.gold, 433, "görev ödülü alınmalı");
  assert.deepEqual([k.missionSlots[5].g, k.missionSlots[5].rozet], [2, {renk: "mavi"}], "yeni görev gelir, yuvadaki tanınmayan alan kalır");
  assert.deepEqual(gor(), korunan);
  o = yenidenAc(o);
  altinEkle(o, 1);
  assert.deepEqual(gor(), korunan);
  assert.equal(oku(o, BOZUK(1)), null);
});

// PR-9 öncesi sürümün gerçek okuma ve yazma işlevleri, bugünkü oyunun içine yerleştirilir.
const ESKI_ISLEVLER = fs.readFileSync(path.join(__dirname, "ornek", "kayit-0eced81.js"), "utf8");
function eskiSurum(kod, dosya) {
  if (!dosya.startsWith("game-")) return kod;
  const parca = (bas, son, yeni) => {
    const i = kod.indexOf(bas), j = kod.indexOf(son, i);
    assert.ok(i >= 0 && j > i, bas);
    kod = kod.slice(0, i) + yeni + kod.slice(j);
  };
  parca("withSaveLock(matchCopies);", "\n", "");
  parca("function readProfile(", "// Aynı anda yalnız bir sekme", "");
  parca("function updateProfile(", "function addSeriesReward", ESKI_ISLEVLER + "\n");
  return kod;
}
const surumDegistir = (o, ek) => { const {[KAYIT]: kayit, ...kalan} = depo(o); return ac({kayit, depo: kalan, ...ek}); };

test("Geri dönüş: eski sürüm yeni kaydı açar; tekrar yeni sürüme geçince onun attıkları yedekten geri gelir", () => {
  const yeniKayit = {...DOLU, version: 1, legacyGold: 0, owned: [...DOLU.owned, "gelecek-top"], ownedStadiums: [...DOLU.ownedStadiums, "gelecek-stat"], dil: "en"};
  let o = ac({kayit: yeniKayit});
  altinEkle(o, 1);
  o = surumDegistir(o, {kodDegistir: eskiSurum});
  for (const alan of ["selected", "ownedShirts", "selectedShirt", "missionGoals", "missionClaimed", "missionStats", "missionSlots"]) assert.deepEqual(duz(o.oyun.profile[alan]), DOLU[alan], alan);
  assert.deepEqual([o.oyun.profile.gold, duz(o.oyun.profile.owned)], [421, DOLU.owned]);
  // Eski sürümde oynanır: tanımadığı ürün ve alanlar ana kayıttan silinir
  altinEkle(o, 100);
  o.oyun.updateProfile(p => ({...p, gold: p.gold - 30, owned: [...p.owned, "red"], selected: "red"}));
  const eski = JSON.parse(oku(o, KAYIT));
  assert.deepEqual([eski.version, eski.dil, eski.owned.includes("gelecek-top")], [undefined, undefined, false]);
  // Yeni sürüme dönüş: eski sürümdeki ilerleme geçerli, atılanlar yedekten
  o = surumDegistir(o, {});
  const p = o.oyun.profile;
  assert.deepEqual([p.gold, p.selected, p.dil, p.version], [491, "red", "en", 1]);
  assert.deepEqual([...p.owned].sort(), [...yeniKayit.owned, "red"].sort());
  assert.ok(p.ownedStadiums.includes("gelecek-stat"));
  assert.deepEqual(anaProfil(o), yedekProfil(o));
  assert.deepEqual(o.hatalar, []);
});

test("Eski sürümün yazdığı kayıt, yedek ondan önce yalnız kalmış olsa da geçerlidir", () => {
  let o = ac({kayit: DOLU});
  yazmaEngeli(o.w, k => k === KAYIT);
  altinEkle(o, 5);
  o = surumDegistir(o, {kodDegistir: eskiSurum}); // eski sürüm yedeği bilmez, 420'den sürer
  altinEkle(o, 50);
  assert.equal(surumDegistir(o, {}).oyun.profile.gold, 470);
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
  for (let i = 0; i < 4; i++) o = yenidenAc(o);
  assert.deepEqual(depo(o), ilk, "açılış tek başına bir şey yazmaz");
  const icerik = anaProfil(o);
  for (let i = 0; i < 4; i++) { altinEkle(o, 0); o = yenidenAc(o); }
  assert.deepEqual([anaProfil(o), yedekProfil(o)], [icerik, icerik]);
});

// --- Aynı içeriğe geri dönme (ABA) ---
// Profil önceki hâline birebir dönse bile son yazma geçerlidir. Engel iki yönde de denenir.
const DEGISIKLIKLER = [
  ["altın kazanıp harcama", p => ({...p, gold: p.gold + 5}), p => ({...p, gold: p.gold - 5})],
  ["seçimi değiştirip geri alma", p => ({...p, selected: "blue"}), p => ({...p, selected: "tiger"})]
];
for (const [bicim, ilk] of [["eski biçim", DOLU], ["yeni biçim", {...DOLU, version: 1, saveRevision: 4}]]) {
  for (const [ad, ileri, geri] of DEGISIKLIKLER) for (const [once, sonra] of [[KAYIT, YEDEK], [YEDEK, KAYIT]]) {
    test(`${ad}, ${bicim}: önce ${once === KAYIT ? "ana" : "yedek"}, sonra ${sonra === KAYIT ? "ana" : "yedek"} yazılamaz; son yazma geçerli`, () => {
      let o = ac({kayit: ilk}), engelli = once;
      yazmaEngeli(o.w, k => k === engelli);
      const beklenen = [];
      for (let tur = 0; tur < 2; tur++) {
        engelli = once;
        o.oyun.updateProfile(ileri);
        beklenen.push(duz(o.oyun.profile));
        assert.deepEqual(duz(yenidenAc(o).oyun.profile), beklenen.at(-1), "ilk yazmadan sonra");
        engelli = sonra;
        o.oyun.updateProfile(geri);
        beklenen.push(duz(o.oyun.profile));
        assert.deepEqual([o.oyun.profile.gold, o.oyun.profile.selected], [420, "tiger"]);
        assert.deepEqual(duz(yenidenAc(o).oyun.profile), beklenen.at(-1), "geri dönüşten sonra eski yazma seçildi");
      }
      // İki kopya açılışta eşitlenir ve öyle kalır
      o = yenidenAc(yenidenAc(o));
      assert.deepEqual([anaProfil(o), yedekProfil(o)], [beklenen.at(-1), beklenen.at(-1)]);
    });
  }
}

test("Her başarılı yazmanın sıra numarası öncekilerden büyüktür", () => {
  const o = ac({kayit: DOLU});
  let engelli = null, son = 0;
  yazmaEngeli(o.w, k => k === engelli);
  for (const e of [null, KAYIT, KAYIT, YEDEK, null, YEDEK, KAYIT, null]) {
    engelli = e;
    altinEkle(o, 0);
    const no = e === KAYIT ? JSON.parse(oku(o, YEDEK)).revision : JSON.parse(oku(o, KAYIT)).saveRevision;
    assert.ok(no > son, `${no} > ${son}`);
    son = no;
  }
});

test("Kaydın kendi alanları gelecek sürümün aynı adlı alanlarını silmez", () => {
  const gelecek = {...DOLU, version: 5, replaces: "bir şey", revision: {ad: "x"}, profile: {ad: "oyuncu"}};
  let o = ac({kayit: gelecek});
  for (let i = 0; i < 2; i++) {
    altinEkle(o, 1);
    for (const p of [anaProfil(o), yedekProfil(o)]) assert.deepEqual([p.replaces, p.revision, p.profile], ["bir şey", {ad: "x"}, {ad: "oyuncu"}]);
    o = yenidenAc(o);
  }
  // Yedekten dönerken de
  o.w.localStorage.setItem(KAYIT, "{");
  assert.deepEqual(duz(yenidenAc(o).oyun.profile.replaces), "bir şey");
});

// --- Sekme kilidi ---
const kilitli = request => w => Object.defineProperty(w.navigator, "locks", {value: {request}, configurable: true});
const bekleyenler = () => new Promise(setImmediate);

test("Kilit alınamazsa ödül kilitsiz ve bir kez yazılır", async () => {
  const o = ac({kayit: DOLU, hazirla: kilitli(() => Promise.reject(new Error("kilit yok")))});
  await bekleyenler();
  altinEkle(o, 5);
  await bekleyenler();
  assert.deepEqual([o.oyun.profile.gold, altin(o, KAYIT)], [425, 425]);
});

test("Kilitli iş kendisi hata verirse tekrarlanmaz: ödül bir kez yazılır, hata gizlenmez", async () => {
  let sonuc; // oyunun kilit isteğine bağladığı zincirin sonu
  const istek = (ad, is) => { const p = Promise.resolve().then(is); return {catch: f => (sonuc = p.catch(f))}; };
  const o = ac({kayit: DOLU, hazirla: kilitli(istek)});
  await sonuc;
  altinEkle(o, 5);
  await sonuc;
  assert.equal(altin(o, KAYIT), 425, "kilit çalışırken normal yazma");
  o.el("gold").remove(); // dükkân çizimi, kayıt yazıldıktan sonra hata verir
  let kez = 0;
  o.oyun.updateProfile(p => { kez++; return {...p, gold: p.gold + 5}; });
  await assert.rejects(sonuc, /textContent/);
  assert.equal(kez, 1);
  assert.deepEqual([o.oyun.profile.gold, altin(o, KAYIT), altin(o, YEDEK)], [430, 430, 430]);
});
