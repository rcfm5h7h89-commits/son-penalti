"use strict";

// Görevler (P1-1, K-004): menüde olmayan mod görev olarak verilmez; eski korner görevleri kayıpsız dönüşür.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac, macOyna, KAYIT} = require("./lib/oyun");

const YEDEK = KAYIT + "-yedek";
// Yuva: görevin missionList içindeki yeri; kayıt ona bağlıdır. Ekrandaki sıra ayrıdır (K-045).
const ekranda = o => [...o.w.document.querySelectorAll("#missionRows > div")];
const yuvalar = o => ekranda(o).sort((a, b) => a.dataset.slot - b.dataset.slot);
const satirlar = (o, sira = yuvalar) => sira(o).map(d => {
  const [, sayi, hedef, odul] = d.children[1].textContent.match(/^(\d+) \/ (\d+) · 🪙 (\d+) /);
  return {ad: d.querySelector("strong").textContent, sayi: +sayi, hedef: +hedef, odul: +odul, alinabilir: !d.querySelector("button").disabled};
});
const al = (o, yuva) => yuvalar(o)[yuva].querySelector("button").click();
const kayit = o => JSON.parse(o.w.localStorage.getItem(KAYIT));
function yenidenAc(o) {
  const depo = Object.fromEntries(Array.from({length: o.w.localStorage.length}, (_, i) => o.w.localStorage.key(i)).map(k => [k, o.w.localStorage.getItem(k)]));
  return ac({depo});
}
const ekle = (o, ek) => o.oyun.updateProfile(p => ({...p, missionGoals: (p.missionGoals || 0) + (ek.main || 0),
  missionStats: Object.fromEntries(["free", "corner", "match", "cup"].map(k => [k, (p.missionStats?.[k] || 0) + (ek[k] || 0)]))}));
const yeni = ek => ({gold: 0, legacyGold: 0, owned: ["classic"], selected: "classic", ...ek});

test("Yeni oyuncuda korner görevi yok, 15 görevin hepsi farklı ve ödüller aynı", () => {
  const o = ac(), liste = satirlar(o);
  assert.equal(o.el("openCorner").hidden, true);
  assert.equal(liste.length, 15);
  assert.equal(new Set(liste.map(g => g.ad)).size, 15);
  assert.ok(liste.every(g => !/korner/i.test(g.ad)));
  assert.deepEqual(liste.map(g => g.odul), [10, 20, 30, 70, 150, 15, 35, 60, 15, 35, 60, 20, 50, 30, 90]);
  assert.deepEqual(liste.slice(8, 11).map(g => g.ad), ["2 maç kazan", "5 maç kazan", "8 maç kazan"]);
  assert.ok(satirlar(ac({dil: "en-US"})).every(g => !/corner/i.test(g.ad)));
});

test("Biten görevlerin yerine gelenlerde de korner çıkmaz; her yuva dört modu da dolaşır", () => {
  const o = ac(), gelen = Array.from({length: 15}, () => new Set());
  for (let tur = 0; tur < 12; tur++) {
    ekle(o, {main: 250, free: 60, match: 12, cup: 4});
    for (let yuva = 0; yuva < 15; yuva++) {
      const once = o.oyun.profile.gold, {odul, alinabilir} = satirlar(o)[yuva];
      assert.ok(alinabilir, `tur ${tur}, yuva ${yuva}`);
      al(o, yuva);
      assert.equal(o.oyun.profile.gold, once + odul);
      gelen[yuva].add(o.oyun.profile.missionSlots[yuva].key);
    }
  }
  for (const modlar of gelen) assert.deepEqual([...modlar].sort(), ["cup", "free", "main", "match"]);
  assert.deepEqual(o.hatalar, []);
});

test("Yeni görevler gerçek maçla biter ve ödül bir kez alınır", () => {
  const o = ac();
  o.tikla("openMatch");
  macOyna(o, {oyuncuGol: true, robotGol: false});
  assert.deepEqual([satirlar(o)[8].sayi, satirlar(o)[8].alinabilir], [1, false]);
  o.tikla("restartMatch");
  macOyna(o, {oyuncuGol: true, robotGol: false});
  o.tikla("closeMatch");
  assert.equal(o.oyun.profile.gold, 60);
  al(o, 8);
  al(o, 8);
  assert.equal(o.oyun.profile.gold, 75);
  assert.deepEqual([...o.oyun.profile.missionClaimed], ["corner-10"], "eski sürüm de ödülü alınmış görmeli");
  assert.equal(o.oyun.profile.missionSlots[8].g, 1);
});

// --- İlk korner görevleri, kayıtta yuvası olmayan oyuncu ---
for (const [atilan, beklenen] of [[0, [2, 5, 8]], [3, [2, 5, 8]], [7, [1, 4, 7]], [9, [1, 4, 7]], [29, [null, 1, 4]], [49, [null, null, 1]], [50, [null, null, null]]]) {
  test(`Önceden ${atilan} korner golü: bitmiş görev alınabilir kalır, diğerlerinin hedefi azalır`, () => {
    let o = ac({kayit: yeni({missionStats: {corner: atilan}})});
    const ilk = satirlar(o).slice(8, 11);
    for (const [i, hedef] of beklenen.entries()) {
      const g = ilk[i], korner = [10, 30, 50][i], odul = [15, 35, 60][i];
      assert.deepEqual([g.ad, g.sayi, g.odul, g.alinabilir], hedef === null ? [`Kornerde ${korner} gol at`, korner, odul, true] : [`${hedef} maç kazan`, 0, odul, false]);
    }
    // Bitmişler birer kez alınır; yeniden açılışta tekrar alınamaz
    const bitmis = beklenen.map((h, i) => h === null ? i : -1).filter(i => i >= 0);
    for (const i of [...bitmis, ...bitmis]) if (satirlar(o)[8 + i].alinabilir) al(o, 8 + i);
    const altin = bitmis.reduce((t, i) => t + [15, 35, 60][i], 0);
    assert.equal(o.oyun.profile.gold, altin);
    o = yenidenAc(o);
    assert.ok(satirlar(o).slice(8, 11).every(g => !g.alinabilir));
    assert.equal(o.oyun.profile.gold, altin);
    if (atilan) assert.equal(o.oyun.profile.missionStats.corner, atilan, "sayaç silinmemeli");
  });
}

test("Eskiden alınmış korner ödülü yeniden alınamaz", () => {
  const o = ac({kayit: yeni({gold: 110, missionClaimed: ["corner-10", "corner-30", "corner-50"], missionStats: {corner: 50}})});
  assert.ok(satirlar(o).slice(8, 11).every(g => !g.alinabilir && !/korner/i.test(g.ad)));
});

test("Yuvası olmayan eski kayıtta sıradaki görev kornerse o da dönüşür; bitmişse alınabilir kalır", () => {
  // 1. yuva (25 gol) alınmış; eski kurala göre sıradaki görev: kornerde 20 gol, 26 altın
  const kur = corner => satirlar(ac({kayit: yeni({missionGoals: 25, missionClaimed: [25], missionStats: {corner}})}))[1];
  assert.deepEqual(kur(0), {ad: "3 maç kazan", sayi: 0, hedef: 3, odul: 26, alinabilir: false});
  assert.deepEqual(kur(12), {ad: "2 maç kazan", sayi: 0, hedef: 2, odul: 26, alinabilir: false});
  assert.deepEqual(kur(20), {ad: "Kornerde 20 gol at", sayi: 20, hedef: 20, odul: 26, alinabilir: true});
});

// --- Kayıtta duran korner yuvası ---
const YUVA = {g: 3, key: "corner", target: 20, reward: 26, base: 2, rozet: {renk: "mavi"}};
const YUVALI = yeni({gold: 40, missionClaimed: ["corner-10", "slot-8-1", "slot-8-2"], missionStats: {free: 5, corner: 10, match: 4, cup: 0},
  missionSlots: {8: YUVA, 40: {key: "corner", baskaBicim: true}}});

test("Kayıttaki korner yuvası dönüşür: kaç kez açılırsa açılsın aynı, oynamadan kayıt değişmez", () => {
  let o = ac({kayit: YUVALI});
  for (let i = 0; i < 3; i++) {
    assert.deepEqual(satirlar(o)[8], {ad: "2 maç kazan", sayi: 0, hedef: 2, odul: 26, alinabilir: false});
    assert.deepEqual(kayit(o), YUVALI);
    o = yenidenAc(o);
  }
  // Başka bir kayıt dönüşümü kalıcı yapar, sonuç yine aynı
  o.oyun.updateProfile(p => ({...p, gold: p.gold + 1}));
  const yazilan = kayit(o).missionSlots;
  assert.deepEqual(yazilan, {8: {...YUVA, key: "match", target: 2, base: 4}, 40: YUVALI.missionSlots[40]});
  o = yenidenAc(o);
  o.oyun.updateProfile(p => ({...p, gold: p.gold + 1}));
  assert.deepEqual(kayit(o).missionSlots, yazilan);
  assert.deepEqual([kayit(o).missionStats, kayit(o).missionClaimed], [YUVALI.missionStats, YUVALI.missionClaimed]);
});

test("Dönüşen yuvada galibiyetler sayılır, ödül bir kez alınır ve yedek aynı kalır", () => {
  let o = ac({kayit: YUVALI});
  ekle(o, {match: 1});
  assert.equal(satirlar(o)[8].sayi, 1);
  o = yenidenAc(o);
  assert.equal(satirlar(o)[8].sayi, 1, "ilerleme yeniden açılışta kalmalı");
  ekle(o, {match: 1});
  al(o, 8);
  al(o, 8);
  assert.equal(o.oyun.profile.gold, 66);
  const k = kayit(o);
  assert.deepEqual(k.missionClaimed, [...YUVALI.missionClaimed, "slot-8-3"]);
  assert.deepEqual([k.missionSlots[8].g, k.missionSlots[8].rozet], [4, YUVA.rozet]);
  const {saveRevision, ...ana} = k;
  assert.deepEqual(JSON.parse(o.w.localStorage.getItem(YEDEK)).profile, ana);
  o = yenidenAc(o);
  assert.equal(satirlar(o)[8].alinabilir, false);
  assert.deepEqual(o.hatalar, []);
});

test("Kayıtta bitmiş korner görevi olduğu gibi kalır ve ödülü bir kez alınır", () => {
  let o = ac({kayit: {...YUVALI, missionStats: {corner: 22, match: 4}}});
  assert.deepEqual(satirlar(o)[8], {ad: "Kornerde 20 gol at", sayi: 20, hedef: 20, odul: 26, alinabilir: true});
  o.oyun.updateProfile(p => ({...p, gold: p.gold + 1}));
  o = yenidenAc(o);
  al(o, 8);
  al(o, 8);
  assert.equal(o.oyun.profile.gold, 67);
  assert.notEqual(o.oyun.profile.missionSlots[8].key, "corner");
});

// --- 110 altın: sekiz galibiyeti olan oyuncu (K-020) ---
const SEKIZ = yeni({gold: 7, missionStats: {match: 8}});
const UCU = [8, 9, 10];

test("Sekiz galibiyetli oyuncu 15 + 35 + 60 = 110 altını bir kez alır; yeniden açılışta yinelenmez", () => {
  let o = ac({kayit: SEKIZ});
  assert.deepEqual(UCU.map(y => satirlar(o)[y]), [[2, 15], [5, 35], [8, 60]].map(([hedef, odul]) => ({ad: `${hedef} maç kazan`, sayi: hedef, hedef, odul, alinabilir: true})));
  // Ödülü almadan açıp kapatmak bir şey vermez
  o = yenidenAc(yenidenAc(o));
  assert.equal(o.oyun.profile.gold, 7);
  let beklenen = 7;
  for (const [i, yuva] of UCU.entries()) {
    al(o, yuva);
    beklenen += [15, 35, 60][i];
    assert.equal(o.oyun.profile.gold, beklenen);
    // Her ödülden sonra yeniden açılış: alınan geri gelmez, alınmayan kaybolmaz
    o = yenidenAc(o);
    assert.deepEqual(UCU.map(y => satirlar(o)[y].alinabilir), UCU.map((_, j) => j > i));
    al(o, yuva);
    assert.equal(o.oyun.profile.gold, beklenen);
  }
  assert.equal(beklenen, 117);
  assert.deepEqual([...o.oyun.profile.missionClaimed], ["corner-10", "corner-30", "corner-50"]);
  // Ana kayıt silinse de yedekten dönen oyuncu ödülü yeniden alamaz
  const yedekten = ac({depo: {[YEDEK]: o.w.localStorage.getItem(YEDEK)}});
  assert.equal(yedekten.oyun.profile.gold, 117);
  assert.ok(UCU.every(y => !satirlar(yedekten)[y].alinabilir));
  assert.deepEqual(o.hatalar, []);
});

// Aynı depoyu ve aynı kilidi paylaşan sekmeler. Kilit işleri sıraya koyar, birak() sırayla çalıştırır.
function sekmeler(sayi, kayitli) {
  const depo = new Map([[KAYIT, JSON.stringify(kayitli)]]), sira = [];
  const hazirla = w => {
    Object.assign(w.Storage.prototype, {getItem: k => depo.get(k) ?? null, setItem: (k, v) => { depo.set(k, String(v)); }, removeItem: k => { depo.delete(k); }});
    Object.defineProperty(w.navigator, "locks", {value: {request: (ad, is) => new Promise((tamam, hata) => {
      sira.push(() => { try { tamam(is()); } catch (e) { hata(e); } });
    })}});
  };
  const birak = () => { while (sira.length) sira.shift()(); };
  const liste = Array.from({length: sayi}, () => ac({hazirla}));
  birak();
  return {liste, birak, bekleyen: () => sira.length, altin: () => JSON.parse(depo.get(KAYIT)).gold, yeniSekme: () => { const o = ac({hazirla}); birak(); return o; }};
}

test("İki sekme kilit beklerken aynı ödüllere basar: 110 altın toplamda bir kez yazılır", () => {
  const s = sekmeler(2, SEKIZ), [a, b] = s.liste;
  for (const yuva of UCU) { al(a, yuva); al(b, yuva); al(a, yuva); }
  assert.equal(s.bekleyen(), 9, "bütün istekler kilitte beklemeli");
  assert.equal(s.altin(), 7);
  s.birak();
  assert.equal(s.altin(), 117);
  // Öteki sekmenin ekranı eskiyse bile basmak yeni ödül vermez; yeni açılan sekme de veremez
  const c = s.yeniSekme();
  for (const o of [a, b, c]) for (const yuva of UCU) al(o, yuva);
  s.birak();
  assert.equal(s.altin(), 117);
  assert.ok([a, b, c].every(o => o.oyun.profile.gold === 117 && UCU.every(y => !satirlar(o)[y].alinabilir)));
  assert.deepEqual([...a.hatalar, ...b.hatalar, ...c.hatalar], []);
});

test("Kilit beklerken dil değişir ve pencere yeniden açılır: 110 altın bir kez yazılır", () => {
  const s = sekmeler(1, SEKIZ), [o] = s.liste;
  o.tikla("openMissions");
  for (const yuva of UCU) al(o, yuva);
  o.tikla("closeMissions");
  o.dilSec();
  o.tikla("openMissions");
  for (const yuva of UCU) al(o, yuva);
  s.birak();
  assert.equal(s.altin(), 117);
  assert.equal(s.yeniSekme().oyun.profile.gold, 117);
});

test("Dönüşen görevlerin ödülü alınırken odak listede kalır, pencere iki dilde de baştan açılır", () => {
  let o = ac({kayit: SEKIZ}), beklenen = 7;
  const odak = () => o.w.document.activeElement?.id;
  for (const [i, yuva] of UCU.entries()) {
    o.tikla("openMissions");
    assert.equal(odak(), "missionRows");
    o.el("missionRows").scrollTop = 200;
    const dugme = yuvalar(o)[yuva].querySelector("button");
    dugme.focus();
    dugme.click();
    beklenen += [15, 35, 60][i];
    assert.equal(kayit(o).gold, beklenen);
    assert.equal(odak(), "missionRows");
    assert.equal(o.el("missionRows").scrollTop, 200, "ödül alınca liste yerinden oynamamalı");
    // Ok tuşu arkadaki nişanı değiştirmez
    const x = o.oyun.aim.x;
    o.tus("ArrowLeft");
    assert.equal(o.oyun.aim.x, x);
    o.tikla("closeMissions");
    o.dilSec();
    o.tikla("openMissions");
    assert.equal(o.el("missionRows").scrollTop, 0);
    assert.ok(satirlar(o).every(g => !/korner|corner/i.test(g.ad)));
    o.tikla("closeMissions");
    o = yenidenAc(o);
    assert.equal(o.oyun.profile.gold, beklenen);
  }
  assert.equal(beklenen, 117);
  assert.deepEqual(o.hatalar, []);
});

test("Görevler ekranda moda ve hedefe göre sıralıdır; ödül alınınca satırlar yerinde kalır, kaydın yuvaları değişmez (K-045)", () => {
  const o = ac({kayit: SEKIZ});
  o.tikla("openMissions");
  const sira = () => ekranda(o).map(d => +d.dataset.slot), hedefler = ad => satirlar(o, ekranda).filter(g => ad.test(g.ad)).map(g => g.hedef);
  for (const ad of [/^Ana oyunda/, /^Frikikte/, /maç kazan$/, /turnuva kazan$/]) assert.deepEqual(hedefler(ad), [...hedefler(ad)].sort((a, b) => a - b));
  const y = ac(); y.tikla("openMissions");
  assert.deepEqual(satirlar(y, ekranda).filter(g => /maç kazan$/.test(g.ad)).map(g => g.hedef), [2, 3, 5, 8, 10]);
  const once = sira();
  assert.deepEqual([...once].sort((a, b) => a - b), Array.from({length: 15}, (_, i) => i));
  al(o, UCU[0]);
  assert.deepEqual(sira(), once, "ödülden sonra satırlar yer değiştirmez");
  assert.deepEqual(Object.keys(kayit(o).missionSlots).filter(k => kayit(o).missionSlots[k].g > 0), [String(UCU[0])], "yalnızca o yuva ilerler");
  // Yeniden açılınca sıra yeni hedeflere göre kurulur
  o.tikla("closeMissions"); o.tikla("openMissions");
  for (const ad of [/^Ana oyunda/, /^Frikikte/, /maç kazan$/, /turnuva kazan$/]) assert.deepEqual(hedefler(ad), [...hedefler(ad)].sort((a, b) => a - b));
  assert.deepEqual([...o.hatalar, ...y.hatalar], []);
});
