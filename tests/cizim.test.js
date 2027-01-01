"use strict";

// Çizim maliyeti ve çözünürlük (P1-10, P1-14, P2-7, K-021).

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac} = require("./lib/oyun");
const {sirayla} = require("./lib/rastgele");

const olc = (o, is) => { o.cizim.toplam = 0; is(); return o.cizim.toplam; };
const STADYUM = 5000; // stadyumu baştan çizmek 9.000'den çok çağrıdır; tek kare birkaç yüz

// --- P1-10 ---
test("Gol, ödül ve alışveriş stadyumu yeniden çizmez; stadyum değişince bir kez çizilir", () => {
  const o = ac({kayit: {gold: 1000, legacyGold: 0, owned: ["classic"], selected: "classic"}});
  o.oyun.target(560, 200);
  o.rastgele(sirayla(0.7));
  o.tikla("kick");
  o.bekle("şut", () => {
    assert.ok(olc(o, () => o.kare()) < 1000);
    return o.oyun.state !== "flying";
  });
  assert.equal(o.oyun.results[0], "goal");
  assert.equal(olc(o, () => o.oyun.updateProfile(p => ({...p, gold: p.gold + 5, missionGoals: 9}))), 0);
  assert.equal(olc(o, () => o.oyun.updateProfile(p => ({...p, owned: [...p.owned, "blue"], selected: "blue"}))), 0);
  const degis = id => olc(o, () => o.oyun.updateProfile(p => ({...p, ownedStadiums: ["classic", "night"], selectedStadium: id})));
  const n = degis("night");
  assert.ok(n > STADYUM && n < 2 * STADYUM, `${n} çağrı`);
  assert.equal(degis("night"), 0);
  assert.ok(degis("classic") > STADYUM);
});

test("Açılışta stadyum bir kez, kayıttaki seçimle çizilir", () => {
  const o = ac({kayit: {gold: 0, ownedStadiums: ["classic", "night"], selectedStadium: "night"}});
  const n = o.cizim.toplam; // dükkân resimleri sayılmaz, onlar dükkân açılınca çizilir; iki stadyum 18.000'i geçer
  assert.ok(n > STADYUM && n < 15000, `${n} çağrı`);
});

// --- P2-7 ---
for (const [ad, ac_, kapat] of [
  ["Görevler", "openMissions", o => o.tikla("closeMissions")], ["Turnuva", "openTournament", o => o.el("tournamentDialog").close()],
  ["Dükkân", "openShop", o => o.el("shop").close()], ["Maç", "openMatch", o => o.tikla("closeMatch")], ["Frikik", "openFree", o => o.el("freeDialog").close()]
]) {
  test(`${ad} açıkken arkadaki saha çizilmez, kapanınca sonraki karede çizilir`, () => {
    const o = ac();
    let arka = 0;
    const ana = o.el("field").getContext("2d"), asil = ana.drawImage;
    ana.drawImage = (...a) => { arka++; return asil(...a); };
    o.tikla(ac_);
    o.ilerlet(1000); // maç ve frikik kendi sahasını çizer
    assert.equal(arka, 0);
    delete ana.drawImage;
    kapat(o);
    assert.ok(olc(o, () => o.kare()) > 100);
  });
}

test("Top havadayken açılan pencere şutu durdurmaz", () => {
  const oyna = pencere => {
    const o = ac();
    o.oyun.target(560, 200);
    o.rastgele(sirayla(0.7));
    o.tikla("kick");
    o.ilerlet(100);
    if (pencere) o.tikla("openMissions");
    const basla = o.saat();
    o.bekle("şut", () => o.oyun.state !== "flying");
    return [o.saat() - basla, ...o.oyun.results, o.oyun.profile.missionGoals];
  };
  assert.deepEqual(oyna(true), oyna(false));
});

// --- P1-14 ---
const boyut = (o, id) => [o.el(id).width, o.el(id).height];
test("Tuval ekrandaki boyuta ve yoğunluğa uyar, 1× ile 1,5× arasında kalır", () => {
  // [genişlik, yükseklik (CSS px), yoğunluk, beklenen kat]
  for (const [g, y, d, kat] of [[820, 510, 1, 1], [300, 187, 1, 1], [390, 243, 3, 1.5], [820, 510, 1.25, 1.3], [820, 510, 1.5, 1.5], [820, 510, 2, 1.5], [1300, 809, 1, 1.5], [1640, 1020, 3, 1.5], [560, 390, 2, 1.4], [2000, 510, 1, 1]]) {
    const o = ac();
    o.boyutla("field", g, y, d);
    assert.deepEqual(boyut(o, "field"), [Math.round(820 * kat), Math.round(510 * kat)], `${g}×${y} @${d}`);
    assert.equal(o.oyun.background.width, Math.round(820 * kat), "stadyum da aynı ayrıntıda çizilmeli");
    assert.deepEqual(o.hatalar, []);
  }
});

test("Hiçbir saha 1230×765'i aşmaz: üç saha ve stadyum, çok büyük ve yoğun ekranda", () => {
  const o = ac();
  for (const id of ["field", "matchField", "freeField"]) {
    o.boyutla(id, 3840, 2400, 4);
    assert.deepEqual(boyut(o, id), [1230, 765], id);
  }
  assert.deepEqual([o.oyun.background.width, o.oyun.background.height], [1230, 765]);
  assert.deepEqual(o.hatalar, []);
});

test("Çözünürlük değişince oyun durumu, nişan eşlemesi ve çizim koordinatları değişmez", () => {
  const oyna = yogunluk => {
    const o = ac(), dokun = (id, x, y) => o.dokun(id, x * 0.5 + 10, y * 0.5);
    for (const id of ["field", "matchField", "freeField"]) { o.boyutla(id, 430, 255, 1); if (yogunluk > 1) o.boyutla(id, 430, 255, yogunluk); }
    if (yogunluk > 1) assert.equal(o.el("freeField").width, 1230);
    o.cizim.konumlar.length = o.cizim.yaylar.length = 0;
    const iz = [];
    dokun("field", 560, 180);
    iz.push({...o.oyun.aim});
    o.rastgele(sirayla(0.7));
    o.tikla("kick");
    o.bekle("şut", () => o.oyun.state !== "flying");
    o.tikla("openMatch");
    dokun("matchField", 300, 150);
    iz.push({...o.oyun.matchState.aim}, [...o.oyun.results]);
    o.tikla("closeMatch");
    o.tikla("openFree");
    dokun("freeField", 520, 140);
    iz.push({...o.oyun.freeAim});
    o.rastgele(sirayla(0.5));
    o.tikla("freeKick");
    o.ilerlet(300);
    return JSON.stringify([iz, o.cizim.konumlar, o.cizim.yaylar]);
  };
  assert.ok(oyna(4) === oyna(1));
});

test("Boyut değişince kare hemen yeniden çizilir; frikikte top yerinde kalır", () => {
  const o = ac();
  o.tikla("openFree");
  o.rastgele(sirayla(0.5));
  o.tikla("freeKick");
  o.ilerlet(300);
  o.cizim.konumlar.length = 0;
  o.boyutla("freeField", 820, 510, 2);
  const yeniden = JSON.stringify(o.cizim.konumlar);
  o.cizim.konumlar.length = 0;
  o.oyun.drawFree(null, null); // hareketsiz kare: top noktada
  assert.ok(yeniden.length > 10 && yeniden !== JSON.stringify(o.cizim.konumlar), "uçuştaki kare yerine hareketsiz kare çizildi");
  // Pencere açıkken arkadaki tuval de boş kalmaz
  o.boyutla("field", 820, 510, 2);
  assert.ok(o.raster("field").data[3] === 255);
});

test("Aynı ayrıntıda tuval ve stadyum yenilenmez; küçülünce stadyum yeniden çizilmez", () => {
  const o = ac();
  assert.ok(olc(o, () => o.boyutla("field", 820, 510, 2)) > STADYUM);
  assert.equal(olc(o, () => o.boyutla("field", 819, 510)), 0);
  const kucuk = olc(o, () => o.boyutla("field", 410, 255));
  assert.equal(o.el("field").width, 820);
  assert.ok(kucuk > 0 && kucuk < 1000);
  o.tikla("openMatch");
  assert.ok(olc(o, () => o.boyutla("matchField", 820, 510)) < 1000, "maçta hazır stadyum kullanılmalı");
  assert.equal(o.el("matchField").width, 1230);
});

test("Ekran yoğunluğu değişince pencere olayı yeter; gözlemci yoksa oyun yine çalışır", () => {
  const o = ac();
  o.kutu("field", {genislik: 820, yukseklik: 510});
  Object.defineProperty(o.w, "devicePixelRatio", {value: 2, configurable: true});
  o.w.dispatchEvent(new o.w.Event("resize"));
  assert.equal(o.el("field").width, 1230);
  const eski = ac({hazirla: w => { delete w.ResizeObserver; }});
  eski.tikla("kick");
  eski.bekle("şut", () => eski.oyun.state !== "flying");
  assert.deepEqual(eski.hatalar, []);
});

test("Yüksek çözünürlükte aynı görüntü tuvalin tamamını doldurur", () => {
  const noktalar = [[226, 200], [594, 200], [410, 116], [410, 435], [20, 500], [800, 500], [410, 60], [400, 470]]; // direkler, top, köşeler, gökyüzü, çim
  const renkler = yogunluk => {
    const o = ac();
    o.boyutla("field", 820, 510, yogunluk);
    o.ilerlet(200);
    const t = o.el("field").__tuval, kat = t.width / 820;
    return noktalar.map(([x, y]) => [...t.getContext("2d").getImageData(Math.round(x * kat), Math.round(y * kat), 1, 1).data]);
  };
  const tek = renkler(1), cift = renkler(2);
  for (const [i, nokta] of noktalar.entries()) {
    const fark = Math.max(...tek[i].map((v, k) => Math.abs(v - cift[i][k])));
    assert.ok(fark < 40, `(${nokta}): ${tek[i]} yerine ${cift[i]}`);
  }
});

// --- Pencere, gözlemcisiz tarayıcı ve yoğunluk (PR #20 incelemesi) ---
const olculu = (o, id, yogunluk) => {
  Object.defineProperty(o.w, "devicePixelRatio", {value: yogunluk, configurable: true});
  o.kutu(id, {genislik: 820, yukseklik: 510});
};
test("Boyut gözlemcisi olmasa da maç ve frikik doğru çözünürlükte açılır; yoğunluk değişimine uyar", () => {
  const o = ac({hazirla: w => { delete w.ResizeObserver; }});
  for (const [id, ac_, kapat] of [["matchField", "openMatch", () => o.tikla("closeMatch")], ["freeField", "openFree", () => o.el("freeDialog").close()]]) {
    olculu(o, id, 2);
    assert.equal(o.el(id).width, 820);
    o.tikla(ac_);
    assert.equal(o.el(id).width, 1230, `${id} açılışta`);
    assert.equal(o.raster(id).data[3], 255, "açılış karesi çizilmiş olmalı");
    // Açıkken başka yoğunluktaki ekrana taşınır
    olculu(o, id, 1.2);
    o.w.dispatchEvent(new o.w.Event("resize"));
    assert.equal(o.el(id).width, 984);
    assert.equal(o.raster(id).data[3], 255);
    kapat();
    // Kapalıyken değişen yoğunluk sonraki açılışta uygulanır
    olculu(o, id, 1);
    o.tikla(ac_);
    assert.equal(o.el(id).width, 820);
    kapat();
  }
  assert.deepEqual(o.hatalar, []);
});

test("Pencere açıkken boyut değişince arkadaki saha bir kez çizilir, sonra yine durur", () => {
  const o = ac();
  o.tikla("openMissions");
  const bir = olc(o, () => o.boyutla("field", 410, 255, 3));
  assert.ok(bir > 0);
  assert.equal(olc(o, () => o.ilerlet(500)), 0);
});

test("Pencerede seçilen stadyum, pencere kapanınca ilk karede görünür", () => {
  const renk = o => [...o.el("field").__tuval.getContext("2d").getImageData(400, 20, 1, 1).data].join();
  const o = ac({kayit: {gold: 0, ownedStadiums: ["classic", "sunset"], selectedStadium: "classic"}}), hazir = ac({kayit: {gold: 0, ownedStadiums: ["classic", "sunset"], selectedStadium: "sunset"}});
  o.kare(); hazir.kare();
  const eski = renk(o);
  o.tikla("openShop");
  o.oyun.updateProfile(p => ({...p, selectedStadium: "sunset"}));
  o.ilerlet(200);
  assert.equal(renk(o), eski, "pencere açıkken arka plan donuk kalır");
  o.el("shop").close();
  o.kare();
  assert.notEqual(renk(o), eski);
  assert.equal(renk(o), renk(hazir));
});

test("Son şut havadayken açılan pencere seri ödülünü kesmez", () => {
  const o = ac();
  for (let i = 0; i < 5; i++) {
    o.oyun.target(560, 200);
    o.rastgele(sirayla(0.7));
    o.tikla("kick");
    if (i === 4) { o.ilerlet(100); o.tikla("openShop"); }
    o.bekle("şut", () => o.oyun.state !== "flying");
    if (i < 4) o.siradaki();
  }
  assert.deepEqual([o.oyun.state, o.oyun.results.length, o.oyun.profile.gold], ["done", 5, 10]);
  o.ilerlet(1000);
  assert.equal(o.oyun.profile.gold, 10);
});

test("Yüz boyut değişimi yeni tuval açmaz ve toplam piksel büyümez", () => {
  const o = ac();
  o.ilerlet(2000); // saklanan parçalar ana ekranda bir kez hazırlanır (K-033)
  o.tikla("openFree");
  let yeni = 0;
  const asil = o.w.document.createElement;
  o.w.document.createElement = function (ad, ...a) { if (ad === "canvas") yeni++; return asil.call(this, ad, ...a); };
  const piksel = () => [o.el("field"), o.el("freeField"), o.oyun.background].reduce((t, c) => t + c.width * c.height, 0);
  const tur = () => { for (const [g, y] of [[820, 510], [400, 249], [600, 373], [390, 243]]) for (const id of ["field", "freeField"]) o.boyutla(id, g, y, 2); };
  tur();
  const once = piksel(), stadyum = o.oyun.background.width;
  o.cizim.toplam = 0;
  for (let i = 0; i < 25; i++) tur();
  assert.equal(yeni, 0);
  assert.equal(piksel(), once);
  assert.equal(o.oyun.background.width, stadyum);
  assert.ok(o.cizim.toplam < 200 * 1000, "stadyum her değişimde yeniden çizildi");
});
