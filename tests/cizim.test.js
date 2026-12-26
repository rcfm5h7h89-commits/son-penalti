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
  const n = o.cizim.toplam; // dükkân önizlemeleri dahil; iki stadyum 18.000'i geçer
  assert.ok(n > STADYUM && n < 15000, `${n} çağrı`);
});

// --- P2-7 ---
for (const [ad, ac_, kapat] of [
  ["Görevler", "openMissions", o => o.tikla("closeMissions")], ["Turnuva", "openTournament", o => o.el("tournamentDialog").close()],
  ["Dükkân", "openShop", o => o.el("shop").close()], ["Maç", "openMatch", o => o.tikla("closeMatch")], ["Frikik", "openFree", o => o.el("freeDialog").close()]
]) {
  test(`${ad} açıkken arkadaki saha çizilmez, kapanınca sonraki karede çizilir`, () => {
    const o = ac();
    o.tikla(ac_);
    assert.equal(olc(o, () => o.ilerlet(500)), 0);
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
test("Tuval ekrandaki boyuta ve yoğunluğa uyar, 1× ile 2× arasında kalır", () => {
  // [genişlik, yükseklik (CSS px), yoğunluk, beklenen kat]
  for (const [g, y, d, kat] of [[820, 510, 1, 1], [300, 187, 1, 1], [390, 243, 3, 1.5], [820, 510, 1.25, 1.3], [820, 510, 2, 2], [1300, 809, 1, 1.6], [1640, 1020, 3, 2], [560, 390, 2, 1.4], [2000, 510, 1, 1]]) {
    const o = ac();
    o.boyutla("field", g, y, d);
    assert.deepEqual(boyut(o, "field"), [Math.round(820 * kat), Math.round(510 * kat)], `${g}×${y} @${d}`);
    assert.equal(o.oyun.background.width, Math.round(820 * kat), "stadyum da aynı ayrıntıda çizilmeli");
    assert.deepEqual(o.hatalar, []);
  }
});

test("Çözünürlük değişince oyun durumu, nişan eşlemesi ve çizim koordinatları değişmez", () => {
  const oyna = yogunluk => {
    const o = ac(), dokun = (id, x, y) => o.dokun(id, x * 0.5 + 10, y * 0.5);
    for (const id of ["field", "matchField", "freeField"]) { o.boyutla(id, 430, 255, 1); if (yogunluk > 1) o.boyutla(id, 430, 255, yogunluk); }
    if (yogunluk > 1) assert.equal(o.el("freeField").width, 1640);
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
  assert.equal(o.el("matchField").width, 1640);
});

test("Ekran yoğunluğu değişince pencere olayı yeter; gözlemci yoksa oyun yine çalışır", () => {
  const o = ac();
  o.kutu("field", {genislik: 820, yukseklik: 510});
  Object.defineProperty(o.w, "devicePixelRatio", {value: 2, configurable: true});
  o.w.dispatchEvent(new o.w.Event("resize"));
  assert.equal(o.el("field").width, 1640);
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
