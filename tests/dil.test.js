"use strict";

// Dil (P0-4, P2-8, K-009, K-018): seçim kuralları, eksik çeviri, bütün ekranlar, spiker.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {ac} = require("./lib/oyun");
const {dolas, sayfaMetinleri} = require("./lib/dolas");

const KOK = path.resolve(__dirname, "..");
const DIL = "son-penalti-dil";
const {en} = ac().w.gameText.dictionaries;
const HARF = /\p{L}/u, TURKCE = /[çğışöüÇĞİŞÖÜ]/;
// İngilizcede de Türkçe harfle yazılanlar: oyunun adı, ülke adı ve dil düğmesi
const SERBEST = /Son Penaltı|Türkiye|Türkçeye geç/g;
const secili = o => [o.w.gameText.language, o.w.document.documentElement.lang, o.el("languageName").textContent];
const TR = ["tr", "tr", "EN"], EN = ["en", "en", "TR"];

for (const [cihaz, beklenen] of [["tr-TR", TR], ["tr", TR], ["TR-tr", TR], ["en-US", EN], ["es-ES", EN], ["de-DE", EN], ["fr-FR", EN], ["trv-TW", EN], ["xx", EN], ["", EN]]) {
  test(`Cihaz dili ${cihaz || "bilinmiyor"}: oyun ${beklenen[0]} açılır`, () => {
    const o = ac({dil: cihaz});
    assert.deepEqual(secili(o), beklenen);
    assert.equal(o.el("openMatch").textContent.trim(), beklenen === TR ? "🤖 Maç" : "🤖 Match");
    assert.equal(o.w.localStorage.getItem(DIL), null, "seçim yapılmadan kayıt yazılmaz");
  });
}

test("Elle seçim yeniden açılışta kalır ve cihaz dilinin önüne geçer", () => {
  for (const [cihaz, sonra] of [["tr-TR", EN], ["en-US", TR], ["de-DE", TR]]) {
    const o = ac({dil: cihaz});
    o.tikla("languageToggle");
    assert.deepEqual(secili(o), sonra);
    const kayit = o.w.localStorage.getItem(DIL);
    assert.equal(kayit, sonra[0]);
    for (const yeniCihaz of ["tr-TR", "en-US", "fr-FR"]) assert.deepEqual(secili(ac({dil: yeniCihaz, depo: {[DIL]: kayit}})), sonra);
  }
});

test("Bitmemiş veya tanınmayan dil seçilemez; eski tercih İngilizceye düşer ama silinmez", () => {
  for (const eski of ["es", "de", "fr", "xx", "", "constructor"]) {
    const o = ac({dil: "tr-TR", depo: {[DIL]: eski}});
    assert.deepEqual(secili(o), EN, eski);
    assert.equal(o.w.localStorage.getItem(DIL), eski);
    o.w.gameText.setLanguage(eski);
    assert.deepEqual(secili(o), EN, eski);
  }
  assert.deepEqual(Object.keys(ac().w.gameText.dictionaries), ["tr", "en"]);
  assert.ok(!ac().dosyalar.includes("locale-drafts.js"));
});

test("Depolama engelliyken dil oturum boyunca değişir", () => {
  for (const depoEngeli of ["yontem", "erisim"]) {
    const o = ac({depoEngeli});
    o.tikla("languageToggle");
    assert.deepEqual(secili(o), EN);
    assert.deepEqual(o.hatalar, []);
  }
});

// --- Eksik çeviri ---
test("Koddaki her Türkçe metnin çevirisi var, kullanılmayan çeviri yok", () => {
  const kod = fs.readFileSync(path.join(KOK, "game-missions-v33.js"), "utf8").replace(/^\s*\/\/.*$/gm, "");
  const html = fs.readFileSync(path.join(KOK, "index.html"), "utf8");
  // Oyuncuya olduğu gibi gösterilmeyenler: konsol iletileri, birleştirilen yön ekleri ve
  // commentary() içinde başka cümleye dönüşen olay adları
  const haric = [/^Frikik çizimi:$|^Spiker/, /^ (üst|alt)$/, /^<h2>/, /^Kaleciden (müthiş )?kurtarış!$|^Harika kurtarış!$|dışarı çıktı!$|^Gol! Robot gol attı!$|topu ıskaladı!$|^Harika bir (kafa|vole) golü!$/];
  const eksik = [...kod.matchAll(/"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'/g)].map(m => m[1] ?? m[2])
    .filter(m => TURKCE.test(m) && !Object.hasOwn(en, m) && !haric.some(h => h.test(m)));
  assert.deepEqual([...new Set(eksik)], []);
  const yonler = ["Sol", "Orta", "Sağ"].flatMap(x => [x + " üst", x + " alt"]);
  assert.deepEqual(Object.keys(en).filter(k => !(kod + html).includes(k) && !yonler.includes(k)), []);
});

test("Çeviriler dolu, Türkçe harfsiz ve aynı yer tutucularla", () => {
  const yerler = m => (m.match(/\{\d\}/g) ?? []).sort().join();
  for (const [anahtar, metin] of Object.entries(en)) {
    assert.ok(metin.trim(), anahtar);
    assert.equal(yerler(metin), yerler(anahtar), anahtar);
    assert.doesNotMatch(metin.replace(SERBEST, ""), TURKCE, anahtar);
  }
});

test("Bütün ürün adları, sonradan üretilenler dahil, İngilizceye çevrilir", () => {
  const o = ac({dil: "en-US", kayit: {gold: 0, owned: ["classic", "box-ball-120", "box-auto-ball-4"], ownedShirts: ["box-auto-shirt-2"], ownedStadiums: ["classic", "box-auto-stadium-3"]}});
  const adlar = [o.oyun.balls, o.oyun.shirts, o.oyun.stadiums].flatMap(m => [...m.values()].map(u => o.w.gameText.tr(u.name)));
  assert.ok(adlar.length > 300);
  for (const ad of adlar) assert.match(ad, /^[^{}\[\]çğışöÇĞİŞÖ]+$/);
  assert.ok(adlar.includes("Sapphire Special Ball") && adlar.includes("Horizon 6 Arena") && adlar.includes("Special Series 122 Ball"));
  assert.deepEqual([...o.w.gameText.missing], []);
});

const SESLER = [{name: "Yelda", lang: "tr-TR"}, {name: "Samantha", lang: "en-US"}, {name: "Daniel", lang: "en-GB"}];
test("İngilizcede bütün ekranlar, sonuçlar, tuval yazıları ve spiker İngilizce", async t => {
  const o = ac({dil: "en-US", spiker: SESLER});
  const g = await dolas(o);
  const hepsi = [...g.sayfa, ...g.tuval, ...g.spiker];
  t.diagnostic(`${hepsi.length} farklı metin`);
  // Gezinti gerçekten her yere uğradı mı
  assert.ok(hepsi.length > 500);
  for (const beklenen of ["🏆 You are the champion! You earned 100 coins!", "You are out of the cup! You can enter again.", "WALL!", "🧤 Keeper saved it!", "Shot 3, missed",
    "🔥 CRUCIAL LAST SHOT", "YOU MISSED IT!", "Tap to collect the reward", "New Stadium", "The match ends in a draw!"]) assert.ok(hepsi.includes(beklenen), beklenen);
  const ayni = new Set(Object.entries(en).filter(([k, v]) => k === v).map(([k]) => k));
  assert.deepEqual(hepsi.filter(m => TURKCE.test(m.replace(SERBEST, "")) || (Object.hasOwn(en, m) && !ayni.has(m))), []);
  assert.deepEqual([...o.w.gameText.missing], []);
  assert.deepEqual(o.hatalar, []);
});

test("Türkçede hiçbir İngilizce metin görünmez", async () => {
  const o = ac({dil: "tr-TR", spiker: SESLER});
  const g = await dolas(o);
  const ingilizce = new Set(Object.entries(en).filter(([k, v]) => k !== v && !Object.hasOwn(en, v)).map(([, v]) => v));
  assert.deepEqual([...g.sayfa, ...g.tuval, ...g.spiker].filter(m => ingilizce.has(m)), []);
  assert.deepEqual(o.hatalar, []);
});

// --- Oyun sırasında dil değiştirme ---
test("Dil seri ortasında değişince her metin değişir, oyun kaldığı yerden sürer, geri dönünce aynıdır", () => {
  const kayit = {gold: 45, owned: ["classic", "tiger"], selected: "tiger", missionGoals: 12};
  const o = ac({kayit, tohum: 3}), ing = ac({dil: "en-US", kayit, tohum: 3});
  for (const p of [o, ing]) for (let i = 0; i < 5; i++) {
    p.tikla("kick");
    p.bekle("şut", () => p.oyun.state !== "flying");
    if (i < 4) p.tikla("kick");
  }
  const once = sayfaMetinleri(o), sonuc = o.oyun.results.join();
  o.tikla("languageToggle");
  assert.deepEqual(sayfaMetinleri(o), sayfaMetinleri(ing), "sonradan geçilen İngilizce, baştan İngilizce açılanla aynı olmalı");
  assert.equal(o.oyun.results.join(), sonuc);
  assert.equal(o.oyun.state, "done");
  assert.equal(o.oyun.profile.selected, "tiger");
  o.tikla("languageToggle");
  assert.deepEqual(sayfaMetinleri(o), once);
});

test("P2-8: metin değişince sayfa taranmaz", () => {
  const o = ac({dil: "en-US"});
  let tarama = 0;
  const asil = o.w.Element.prototype.querySelectorAll;
  o.w.Element.prototype.querySelectorAll = function (s) { if (s === "*") tarama++; return asil.call(this, s); };
  o.tikla("openFree");
  o.tikla("freeKick");
  o.ilerlet(1500);
  assert.equal(tarama, 0);
  assert.doesNotMatch(fs.readFileSync(path.join(KOK, "locale.js"), "utf8"), /MutationObserver/);
});

// --- Spiker ---
for (const [dil, sesler, beklenen] of [
  ["en-US", SESLER, ["en-GB", "Daniel"]],
  ["tr-TR", SESLER, ["tr-TR", "Yelda"]],
  ["en-US", [SESLER[0]], null],
  ["tr-TR", [SESLER[1]], null],
  ["en-US", [], ["en-US", undefined]],
  ["tr-TR", [], ["tr-TR", undefined]]
]) {
  test(`Spiker, oyun ${dil}, cihazdaki sesler ${sesler.map(s => s.lang).join(" ") || "bildirilmemiş"}: ${beklenen ? "konuşur" : "susar"}`, () => {
    const o = ac({dil, spiker: sesler});
    o.tikla("openMatch");
    assert.deepEqual(o.sesler.map(s => [s.dil, s.ses]), beklenen ? [beklenen] : []);
    if (beklenen) assert.match(o.sesler[0].metin, dil === "tr-TR" ? /^Maç başlıyor/ : /^The match begins/);
    assert.deepEqual(o.hatalar, []);
  });
}
