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
const {en, es, de, fr} = ac().w.gameText.dictionaries;
const TURKCE = /[çğışöüÇĞİŞÖÜ]/;
// Türkçe dışında da Türkçe harfle yazılanlar: oyunun adı, İngilizcede ülke adı ve dil penceresindeki "Türkçe"
const SERBEST = /Son Penaltı|Türkiye|Türkçe|Français/g;
const secili = o => [o.w.gameText.language, o.w.document.documentElement.lang, o.el("languageToggle").getAttribute("aria-label")];
const TR = ["tr", "tr", "Dil / Language: Türkçe"], EN = ["en", "en", "Language: English"], ES = ["es", "es", "Idioma / Language: Español"],
  DE = ["de", "de", "Sprache / Language: Deutsch"], FR = ["fr", "fr", "Langue / Language: Français"];
const MAC = new Map([[TR, "🤖 Maç"], [EN, "🤖 Match"], [ES, "🤖 Partido"], [DE, "🤖 Spiel"], [FR, "🤖 Match"]]);
// Eksiksiz diller. yabanci: o dilde kullanılmayan Türkçe harfler; beklenenler: gezintinin uğraması gereken yerler
const DILLER = [
  {cihaz: "en-US", sozluk: en, yabanci: TURKCE, gol: /\bgoal!/i, basla: /^The match begins/, ses: [["Samantha", "en-US"], ["Daniel", "en-GB"]],
    beklenenler: ["🏆 You are the champion! You earned 100 coins!", "You are out of the cup! You can enter again.", "🧱 WALL!", "🧤 Keeper saved it!", "Shot 3, missed",
      "🔥 CRUCIAL LAST SHOT", "YOU MISSED IT!", "Tap to collect the reward", "New Stadium", "The match ends in a draw."],
    urunler: ["Sapphire Special Ball", "Horizon 6 Arena", "Special Series 122 Ball"]},
  {cihaz: "es-MX", sozluk: es, yabanci: /[çğışöÇĞİŞÖ]/, gol: /\bgol!/i, basla: /^¡Empieza el partido/, ses: [["Mónica", "es-ES"], ["Jorge", "es-ES"]],
    beklenenler: ["🏆 ¡Eres el campeón! ¡Has ganado 100 monedas!", "¡Has quedado fuera de la copa! Puedes volver a participar.", "🧱 ¡BARRERA!", "🧤 ¡Paró el portero!", "Tiro 3, fuera",
      "🔥 ÚLTIMO TIRO DECISIVO", "¡NO LE DISTE!", "Toca para recoger el premio", "Estadio nuevo", "El partido termina en empate."],
    urunler: ["Balón especial Zafiro", "Arena Horizonte 6", "Balón de serie especial 122"]},
  {cihaz: "de-DE", sozluk: de, yabanci: /[çğışÇĞİŞ]/, gol: /\btor!/i, basla: /^Das Spiel beginnt/, ses: [["Anna", "de-DE"], ["Markus", "de-DE"]],
    beklenenler: ["Du bist aus dem Pokal ausgeschieden! Du kannst wieder mitmachen.", "🧱 MAUER!", "🧤 Gehalten!", "Schuss 3, daneben",
      "🔥 LETZTER SCHUSS", "NICHT GETROFFEN!", "Tippe, um die Belohnung abzuholen", "Neues Stadion", "Das Spiel endet unentschieden."],
    urunler: ["Besonderer Ball Saphir", "Arena Horizont 6", "Ball Sonderserie 122"]},
  {cihaz: "fr-FR", sozluk: fr, yabanci: /[ğışöüĞİŞÖÜ]/, gol: /\bbut !/i, basla: /^Le match commence/, ses: [["Amélie", "fr-CA"], ["Thomas", "fr-FR"]],
    beklenenler: ["🏆 Tu es champion ! Tu as gagné 100 pièces !", "Tu es éliminé de la coupe ! Tu peux recommencer.", "🧱 MUR !", "🧤 Arrêt du gardien !", "Tir 3, à côté",
      "🔥 DERNIER TIR DÉCISIF", "TU L’AS RATÉ !", "Touche pour recevoir la récompense", "Nouveau stade", "Le match se termine sur un nul."],
    urunler: ["Ballon spécial Saphir", "Arène Horizon 6", "Ballon série spéciale 122"]}
];
const adi = d => d.cihaz.slice(0, 2);

for (const [cihaz, beklenen] of [["tr-TR", TR], ["tr", TR], ["TR-tr", TR], ["en-US", EN], ["es-ES", ES], ["es", ES], ["ES_419", ES], ["est-EE", EN], ["de-DE", DE], ["de_AT", DE], ["del", EN], ["fr-FR", FR], ["fr-CA", FR], ["fry", EN], ["it-IT", EN], ["trv-TW", EN], ["xx", EN], ["constructor", EN], ["", EN]]) {
  test(`Cihaz dili ${cihaz || "bilinmiyor"}: oyun ${beklenen[0]} açılır`, () => {
    const o = ac({dil: cihaz});
    assert.deepEqual(secili(o), beklenen);
    assert.equal(o.el("openMatch").textContent.trim(), MAC.get(beklenen));
    assert.equal(o.w.localStorage.getItem(DIL), null, "seçim yapılmadan kayıt yazılmaz");
  });
}

test("Elle seçim yeniden açılışta kalır ve cihaz dilinin önüne geçer", () => {
  for (const [cihaz, sonra] of [["tr-TR", EN], ["en-US", TR], ["fr-FR", ES], ["it-IT", FR], ["es-ES", EN], ["de-DE", EN], ["en-US", DE], ["es-ES", TR]]) {
    const o = ac({dil: cihaz});
    o.dilSec(sonra[0]);
    assert.deepEqual(secili(o), sonra);
    const kayit = o.w.localStorage.getItem(DIL);
    assert.equal(kayit, sonra[0]);
    for (const yeniCihaz of ["tr-TR", "en-US", "es-ES", "fr-FR", "it-IT"]) assert.deepEqual(secili(ac({dil: yeniCihaz, depo: {[DIL]: kayit}})), sonra);
  }
});

test("Bitmemiş veya tanınmayan dil seçilemez; eski tercih İngilizceye düşer ama silinmez", () => {
  for (const eski of ["it", "xx", "", "constructor"]) {
    const o = ac({dil: "tr-TR", depo: {[DIL]: eski}});
    assert.deepEqual(secili(o), EN, eski);
    assert.equal(o.w.localStorage.getItem(DIL), eski);
    o.w.gameText.setLanguage(eski);
    assert.deepEqual(secili(o), EN, eski);
  }
  assert.deepEqual(Object.keys(ac().w.gameText.dictionaries), ["tr", "en", "es", "de", "fr"]);
  assert.ok(!ac().dosyalar.includes("locale-drafts.js"));
});

test("Dil penceresi yalnız eksiksiz dilleri kendi adlarıyla gösterir; seçince kapanır, vazgeçince dil değişmez", () => {
  const o = ac(), pencere = o.el("languageDialog"), kod = () => o.el("languageCode").textContent;
  const dugmeler = [...o.el("languageList").children];
  const basili = () => dugmeler.filter(b => b.getAttribute("aria-pressed") === "true").map(b => b.lang).join();
  assert.deepEqual(dugmeler.map(b => [b.lang, b.textContent]), [["tr", "Türkçe"], ["en", "English"], ["es", "Español"], ["de", "Deutsch"], ["fr", "Français"]]);
  assert.deepEqual([pencere.open, basili(), kod()], [false, "tr", "TR"]);
  o.tikla("languageToggle");
  assert.ok(pencere.open);
  assert.equal(o.w.document.activeElement.lang, "tr", "odak seçili dilde açılır");
  pencere.close();
  assert.deepEqual([basili(), o.w.localStorage.getItem(DIL)], ["tr", null], "kapatmak seçim sayılmaz");
  for (const dil of ["es", "de", "fr", "en", "tr"]) {
    o.dilSec(dil);
    assert.deepEqual([pencere.open, basili(), kod(), o.w.localStorage.getItem(DIL)], [false, dil, dil.toUpperCase(), dil]);
    assert.deepEqual(dugmeler.map(b => b.textContent), ["Türkçe", "English", "Español", "Deutsch", "Français"], "dil adları çevrilmez");
  }
  assert.deepEqual(o.hatalar, []);
});

test("Depolama engelliyken dil oturum boyunca değişir", () => {
  for (const depoEngeli of ["yontem", "erisim"]) {
    const o = ac({depoEngeli});
    o.dilSec();
    assert.deepEqual(secili(o), EN);
    assert.deepEqual(o.hatalar, []);
  }
});

// --- Eksik çeviri ---
test("Koddaki her Türkçe metnin çevirisi var, kullanılmayan çeviri yok", () => {
  const kod = ["game-missions-v33.js", "commentary.js"].map(ad => fs.readFileSync(path.join(KOK, ad), "utf8")).join("\n").replace(/^\s*\/\/.*$/gm, "");
  const html = fs.readFileSync(path.join(KOK, "index.html"), "utf8");
  // Oyuncuya olduğu gibi gösterilmeyenler: konsol iletileri ve birleştirilen yön ekleri
  const haric = [/^Frikik çizimi:$|^Spiker/, /^ (üst|alt)$/, /^<h2 /];
  const eksik = [...kod.matchAll(/"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'/g)].map(m => m[1] ?? m[2])
    .filter(m => TURKCE.test(m) && !Object.hasOwn(en, m) && !haric.some(h => h.test(m)));
  assert.deepEqual([...new Set(eksik)], []);
  const yonler = ["Sol", "Orta", "Sağ"].flatMap(x => [x + " üst", x + " alt"]);
  assert.deepEqual(Object.keys(en).filter(k => !(kod + html).includes(k) && !yonler.includes(k)), []);
});

for (const d of DILLER) test(`Çeviriler eksiksiz, dolu, yabancı harfsiz ve aynı yer tutucularla: ${adi(d)}`, () => {
  const parcalar = (m, r) => (m.match(r) ?? []).sort().join();
  assert.deepEqual(Object.keys(d.sozluk), Object.keys(en), "her dilde aynı metinler, aynı sırayla");
  for (const [anahtar, metin] of Object.entries(d.sozluk)) {
    assert.ok(metin.trim(), anahtar);
    assert.equal(parcalar(metin, /\{\d\}/g), parcalar(anahtar, /\{\d\}/g), anahtar);
    assert.equal(parcalar(metin, /\p{Extended_Pictographic}|[←→↑↻✓]/gu), parcalar(en[anahtar], /\p{Extended_Pictographic}|[←→↑↻✓]/gu), anahtar);
    assert.doesNotMatch(metin.replace(SERBEST, ""), d.yabanci, anahtar);
  }
});

for (const d of DILLER) test(`Bütün ürün adları, sonradan üretilenler dahil, çevrilir: ${adi(d)}`, () => {
  const o = ac({dil: d.cihaz, kayit: {gold: 0, owned: ["classic", "box-ball-120", "box-auto-ball-4"], ownedShirts: ["box-auto-shirt-2"], ownedStadiums: ["classic", "box-auto-stadium-3"]}});
  const adlar = [o.oyun.balls, o.oyun.shirts, o.oyun.stadiums].flatMap(m => [...m.values()].map(u => o.w.gameText.tr(u.name)));
  assert.ok(adlar.length > 300);
  for (const ad of adlar) { assert.match(ad, /^[^{}\[\]]+$/); assert.doesNotMatch(ad.replace(SERBEST, ""), d.yabanci); }
  for (const ad of d.urunler) assert.ok(adlar.includes(ad), ad);
  assert.deepEqual([...o.w.gameText.missing], []);
});

// Ses motoru uzatılmış yazıyı ("GOOOL") bozuk okur; gol doğal yazımla söylenir (K-022)
function dogalOkunus(spiker, gol) {
  assert.ok(spiker.size > 30, `${spiker.size} farklı anons`);
  assert.deepEqual([...spiker].filter(m => /(\p{L})\1\1/iu.test(m) || m.length > 70), []);
  assert.ok([...spiker].filter(m => gol.test(m)).length >= 4);
}
const SESLER = [{name: "Yelda", lang: "tr-TR"}, ...DILLER.flatMap(d => d.ses.map(([name, lang]) => ({name, lang})))];
for (const d of DILLER) test(`Bütün ekranlar, sonuçlar, tuval yazıları ve spiker seçili dilde: ${adi(d)}`, async t => {
  const o = ac({dil: d.cihaz, spiker: SESLER});
  const g = await dolas(o);
  const hepsi = [...g.sayfa, ...g.tuval, ...g.spiker];
  t.diagnostic(`${hepsi.length} farklı metin`);
  // Gezinti gerçekten her yere uğradı mı
  assert.ok(hepsi.length > 500);
  for (const beklenen of d.beklenenler) assert.ok(hepsi.includes(beklenen), beklenen);
  // Ne Türkçe ne başka bir dil: kendi metinleriyle aynı olan yazılar dışında öteki dillerin hiçbir metni görünmez
  const parcali = m => [m, ...m.split(" | ")]; // anonslar parça parça söylenir (K-038)
  const kendi = new Set(Object.values(d.sozluk).flatMap(parcali));
  const oteki = new Set([...Object.keys(en), ...DILLER.filter(x => x !== d).flatMap(x => Object.values(x.sozluk))].flatMap(parcali).filter(m => !kendi.has(m)));
  assert.deepEqual(hepsi.filter(m => d.yabanci.test(m.replace(SERBEST, "")) || oteki.has(m)), []);
  assert.deepEqual([...o.w.gameText.missing], []);
  assert.deepEqual(o.hatalar, []);
  dogalOkunus(g.spiker, d.gol);
  assert.equal(o.ustuste(), 0);
});

test("Türkçede başka dilden hiçbir metin görünmez", async () => {
  const o = ac({dil: "tr-TR", spiker: SESLER});
  const g = await dolas(o);
  const yabanci = new Set(DILLER.flatMap(d => Object.values(d.sozluk)).filter(m => !Object.hasOwn(en, m)));
  assert.deepEqual([...g.sayfa, ...g.tuval, ...g.spiker].filter(m => yabanci.has(m)), []);
  assert.deepEqual(o.hatalar, []);
  dogalOkunus(g.spiker, /\bgol!/i);
  assert.equal(o.ustuste(), 0);
});

// --- Oyun sırasında dil değiştirme ---
// Aynı tohumla üç oyun: biri dil değiştirir, biri baştan İngilizce, biri hep Türkçe kalır.
const KAYITLI = {gold: 45, owned: ["classic", "tiger"], selected: "tiger", missionGoals: 12};
const durum = o => JSON.stringify([o.oyun.state, o.oyun.results, o.oyun.aim, o.el("power").value, o.oyun.profile, o.el("best").textContent]);
// Ekrandaki her şey İngilizceye geçer, oyunun durumu değişmez; geri dönünce ekran da aynıdır.
function gidipGel(o, ing, an) {
  const metin = sayfaMetinleri(o), once = durum(o);
  o.dilSec();
  assert.deepEqual(sayfaMetinleri(o), sayfaMetinleri(ing), an + ": baştan İngilizce açılanla aynı olmalı");
  assert.equal(durum(o), once, an);
  o.dilSec();
  assert.deepEqual(sayfaMetinleri(o), metin, an);
  assert.equal(durum(o), once, an);
}
test("Dil serinin her anında değişebilir: nişan alırken, top havadayken, şuttan ve seriden sonra", () => {
  const ayar = {kayit: KAYITLI, tohum: 3};
  const o = ac(ayar), ing = ac({...ayar, dil: "en-US"}), tr = ac(ayar), hepsi = [o, ing, tr];
  const anlar = [];
  for (let sut = 1; sut <= 5; sut++) {
    for (const p of hepsi) {
      p.oyun.target(sut % 2 ? 560 : 300, 190);
      p.el("power").value = "80";
      p.el("power").dispatchEvent(new p.w.Event("input"));
    }
    assert.equal(o.oyun.state, "ready");
    gidipGel(o, ing, `${sut}. şuttan önce`);
    for (const p of hepsi) { p.tikla("kick"); p.ilerlet(150); }
    assert.equal(o.oyun.state, "flying");
    gidipGel(o, ing, `${sut}. şut havadayken`);
    anlar.push("ready", "flying");
    for (const p of hepsi) p.bekle("şut", () => p.oyun.state !== "flying");
    assert.equal(o.oyun.state, sut < 5 ? "scored" : "done");
    anlar.push(o.oyun.state);
    gidipGel(o, ing, `${sut}. şuttan sonra`);
    assert.equal(durum(o), durum(tr), "dil değiştirmeden oynanan seriyle aynı olmalı");
    if (sut < 5) for (const p of hepsi) p.siradaki();
  }
  assert.deepEqual([...new Set(anlar)], ["ready", "flying", "scored", "done"]);
  assert.equal(o.oyun.results.length, 5);
  assert.equal(o.kaydedilen(), tr.kaydedilen(), "ödül bir kez yazılmalı");
  assert.deepEqual(o.hatalar, []);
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
  ["es-MX", SESLER, ["es-ES", "Jorge"]],
  ["es-MX", SESLER.slice(0, 3), null],
  ["de-DE", SESLER, ["de-DE", "Markus"]],
  ["de-DE", SESLER.slice(0, 5), null],
  ["fr-CA", SESLER, ["fr-FR", "Thomas"]],
  ["fr-CA", SESLER.slice(0, 7), null],
  ["en-US", [], null],
  ["tr-TR", [], null]
]) {
  test(`Spiker, oyun ${dil}, cihazdaki sesler ${sesler.map(s => s.lang).join(" ") || "bildirilmemiş"}: ${beklenen ? "konuşur" : "susar"}`, () => {
    const o = ac({dil, spiker: sesler});
    o.tikla("openMatch");
    assert.deepEqual(o.sesler.map(s => [s.dil, s.ses]), beklenen ? [beklenen] : []);
    if (beklenen) assert.match(o.sesler[0].metin, DILLER.find(d => adi(d) === dil.slice(0, 2))?.basla ?? /^Maç başlıyor/);
    assert.deepEqual(o.hatalar, []);
  });
}

test("Sesler sonradan gelirse yalnız sonraki anonslar söylenir, kaçanlar birikmez", () => {
  for (const [dil, dogru, yanlis] of [["tr-TR", SESLER[0], SESLER[1]], ["en-US", SESLER[1], SESLER[0]]]) {
    const cihaz = [], o = ac({dil, spiker: cihaz});
    const anons = () => { o.tikla("openMatch"); o.tikla("closeMatch"); };
    anons();
    assert.equal(o.sesler.length, 0, "liste boşken susmalı");
    cihaz.push(yanlis);
    o.seslerDegisti();
    anons();
    assert.equal(o.sesler.length, 0, "yalnız yanlış dilde ses varken susmalı");
    cihaz.push(dogru);
    o.seslerDegisti();
    assert.equal(o.sesler.length, 0, "kaçan anons sonradan söylenmemeli");
    anons();
    assert.deepEqual(o.sesler.map(s => [s.dil, s.ses]), [[dogru.lang, dogru.name]]);
  }
});

test("Dil değişince süren anons kesilir, sonraki anons yeni dildedir", () => {
  const o = ac({dil: "tr-TR", spiker: SESLER});
  o.tikla("openMatch");
  o.ilerlet(200);
  const once = o.susturma();
  o.dilSec(); // pencere açıkken oyuncu basamaz; kural her yerde aynıdır
  assert.equal(o.susturma(), once + 1);
  o.ilerlet(3000);
  assert.equal(o.sesler.length, 1, "kesilen anons yeniden söylenmez");
  o.tikla("closeMatch");
  o.tikla("openMatch");
  assert.deepEqual(o.sesler.map(s => s.dil), ["tr-TR", "en-GB"]);
  // Yeni dilde ses yoksa eski dilin sesi kullanılmaz
  const tek = ac({dil: "tr-TR", spiker: [SESLER[0]]});
  tek.dilSec();
  tek.tikla("openMatch");
  tek.ilerlet(2000);
  assert.equal(tek.sesler.length, 0);
});
