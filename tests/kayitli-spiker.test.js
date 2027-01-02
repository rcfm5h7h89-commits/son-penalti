"use strict";

// Kaydedilmiş spiker (K-041): her sözün dosyası, doğru olayda doğru kayıt, tek anons, indirme ve cihaz sesine dönüş.
// Ses hattı ve sunucu taklittir; gerçek motorlarda tarayici/ses.js dener. Tonu ve doğallığı yalnızca dinleyen kişi onaylar.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {ac, macOyna, asama, KOK} = require("./lib/oyun");
const {sirayla} = require("./lib/rastgele");

const SESLER = [{name: "Tolga", lang: "tr-TR"}, {name: "Daniel", lang: "en-GB"}, {name: "Jorge", lang: "es-ES"}, {name: "Markus", lang: "de-DE"}, {name: "Thomas", lang: "fr-FR"}];
const ACILIS = {tr: "tr-TR", en: "en-GB", es: "es-ES", de: "de-DE", fr: "fr-FR"};
const KLASOR = path.join(KOK, "sesler");
// Spikerin çalınan kayıtları, sırayla
const kayitlar = o => o.efektler.calanlar.filter(k => k.ad.includes("/"));
const adlar = o => kayitlar(o).map(k => k.ad);
const duyulan = o => o.efektler.duyulan().filter(ad => ad.includes("/"));
const ana = o => adlar(o).map(ad => ad.replace(/^tr\/|-.*$/g, "")); // olay adları
const SUT = {goal: [[560, 200], 0.7], save: [[410, 200], 0.1], miss: [[640, 200], 0.7], post: [[226, 200], 0.7]};
function sut(o, sonuc = "goal") {
  if (o.oyun.state !== "ready") o.siradaki();
  const [[x, y], zar] = SUT[sonuc];
  o.rastgele(sirayla(zar));
  o.oyun.target(x, y);
  o.tikla("kick");
  assert.equal(o.oyun.state, "flying");
}
async function varan(o) { for (let i = 0; o.oyun.state === "flying"; i++) { assert.ok(i < 300, "top varmadı"); await o.akit(16); } }
// Bütün kayıtları inmiş, sesi açık oyun
async function hazir(secenek = {}) {
  const o = ac({spiker: SESLER, efekt: {}, kayitlar: {}, ...secenek});
  await o.akit(1500);
  return o;
}
const temiz = o => assert.deepEqual(o.hatalar, []);

test("Her sözün ve her değerin dosyası var, fazlası yok; dosyalar küçük", () => {
  const {w} = ac(), {names, languages, clipOf} = w.recordings, {lines, details} = w.commentator;
  assert.deepEqual([...languages].sort(), ["de", "en", "es", "fr", "tr"]);
  assert.equal(new Set(names).size, names.length);
  for (const dil of languages) {
    const dosyalar = fs.readdirSync(path.join(KLASOR, dil));
    assert.deepEqual(dosyalar.sort(), [...names].map(ad => ad + ".mp3").sort());
    const boylar = dosyalar.map(ad => fs.statSync(path.join(KLASOR, dil, ad)).size);
    assert.ok(Math.min(...boylar) > 4000, "boş veya yarım dosya");
    assert.ok(Math.max(...boylar) < 60000);
    assert.ok(boylar.reduce((a, b) => a + b) < 2.5e6, "dil başına en çok 2,5 MB");
  }
  assert.deepEqual(fs.readdirSync(KLASOR).sort(), [...languages].sort());
  // Söylenebilecek her sözün adı listededir; listedeki her ad da bir sözündür.
  const degerler = {cupStart: ["Çeyrek final", "Yarı final", "Final"], goalStreak: [3, 4, 5]}, ulasilan = new Set();
  for (const [olay, sozler] of Object.entries({...lines, ...details})) for (const soz of sozler) for (const deger of degerler[olay] ?? [undefined]) {
    assert.equal(soz.includes("{0}"), olay in degerler, soz);
    ulasilan.add(clipOf(soz, [deger]));
  }
  assert.deepEqual([...ulasilan].sort(), [...names].sort());
  assert.equal(clipOf(details.goalStreak[0], [6]), null); // kaydı olmayan değer
});

// MPEG-1 Katman III çerçevelerini tek tek okur.
test("Her kayıt 64 kbit/sn, tek kanal, 44,1 kHz MP3'tür", () => {
  for (const dil of fs.readdirSync(KLASOR)) for (const dosya of fs.readdirSync(path.join(KLASOR, dil))) {
    const ad = `${dil}/${dosya}`, veri = fs.readFileSync(path.join(KLASOR, ad));
    let yer = 0, kare = 0;
    for (; yer + 4 <= veri.length; kare++) {
      const [a, b, c, d] = veri.subarray(yer, yer + 4);
      assert.ok(a === 0xff && (b & 0xfe) === 0xfa, `${ad}: ${yer}. baytta MP3 çerçevesi yok`);
      assert.equal(c >> 4, 5, `${ad}: 64 kbit/sn değil`);
      assert.equal(c >> 2 & 3, 0, `${ad}: 44,1 kHz değil`);
      assert.equal(d >> 6, 3, `${ad}: tek kanal değil`);
      yer += Math.floor(144 * 64000 / 44100) + (c >> 1 & 1);
    }
    assert.equal(yer, veri.length, `${ad}: yarım çerçeve`);
    assert.ok(kare > 20, ad);
  }
});

test("Ana oyunda her sonuç, top varınca doğru kayıtla söylenir; cihazın sesi karışmaz", async () => {
  for (const sonuc of Object.keys(SUT)) {
    const o = await hazir();
    sut(o, sonuc);
    while (o.oyun.state === "flying") { assert.deepEqual(adlar(o), [], "top varmadan anons"); await o.akit(16); }
    await o.akit(120);
    assert.equal(ana(o)[0], sonuc);
    assert.equal(duyulan(o).length, 1);
    await o.akit(6000);
    const k = kayitlar(o);
    assert.ok(k.length <= 2);
    for (const [i, {ad}] of k.entries()) if (i) assert.match(ad, new RegExp(`^tr/${sonuc}[A-Z]`), "yorum aynı sonucundur");
    if (k[1]) assert.ok(k[1].basla > k[0].bitis && k[1].basla < k[0].bitis + 0.3, "yorum, söz bitince kısa bir nefesle gelir");
    assert.deepEqual(o.sesler, []);
    assert.ok(o.konusmaIzni() <= 1, "yedek sesin izni en çok bir kez, sessizce denenir");
    temiz(o);
  }
});

test("Seri: üçüncü, dördüncü ve beşinci golde sayının kendi kaydı çalar", async () => {
  const o = await hazir(), seri = [];
  for (let i = 0; i < 5; i++) { sut(o); await varan(o); await o.akit(200); seri.push(kayitlar(o).at(-1).ad); }
  assert.deepEqual(seri.slice(2).map(ad => /^tr\/goalStreak-[12]-(\d)$/.exec(ad)?.[1]), ["3", "4", "5"]);
  temiz(o);
});

test("Turnuvada her turun kendi kaydı çalar, maçın sonucu son şutun sözünü yarıda kesmeden gelir", async () => {
  const o = await hazir();
  o.tikla("openTournament"); o.tikla("startTournament"); await o.akit(300);
  assert.deepEqual(adlar(o), ["tr/cupStart-1-ceyrek"]);
  macOyna(o, {oyuncuGol: true, robotGol: false});
  const son = kayitlar(o).length;
  await o.akit(6000);
  const yeni = kayitlar(o).slice(son);
  assert.ok(yeni.some(k => k.ad.startsWith("tr/advanced-")), adlar(o).join());
  temiz(o);
});

test("Aynı anda tek anons: hızlı şutlarda yenisi eskisini keser, sıradaki yorum da iptal olur", async () => {
  const o = await hazir();
  for (let i = 0; i < 4; i++) {
    sut(o, i % 2 ? "save" : "goal");
    await o.akit(100);
    assert.deepEqual(duyulan(o), [], "yeni şut eski anonsu susturur"); // hiçbir şutun kendi anonsu yoktur
    await varan(o);
    for (let j = 0; j < 20; j++) { await o.akit(16); assert.ok(duyulan(o).length <= 1); }
  }
  temiz(o);
});

test("Son şutun kaydı top oyuncudayken, dördüncü sonucun sözü bitince çalar; şutla susar (K-042)", async () => {
  const o = await hazir();
  for (let i = 0; i < 4; i++) { sut(o, "miss"); await varan(o); }
  assert.ok(!ana(o).includes("lastShot"));
  await o.akit(6000);
  assert.equal(o.oyun.state, "ready");
  const k = kayitlar(o), [son] = k.slice(-1), [once] = k.slice(-2);
  assert.match(son.ad, /^tr\/lastShot-/);
  assert.match(once.ad, /^tr\/miss/);
  assert.ok(son.basla >= once.bitis, "önceki söz yarıda kesilmez");
  assert.equal(ana(o).filter(ad => ad === "lastShot").length, 1);
  temiz(o);
  // Duyuru sürerken şut: hemen susar, yerine sonuç gelir
  const h = await hazir();
  for (let i = 0; i < 4; i++) { sut(h, "miss"); await varan(h); }
  for (let i = 0; !ana(h).includes("lastShot"); i++) { assert.ok(i < 400, "duyuru gelmedi"); await h.akit(16); }
  sut(h, "goal"); await h.akit(100);
  assert.deepEqual(duyulan(h), []);
  await varan(h); await h.akit(200);
  assert.match(duyulan(h).join(), /^tr\/goal/);
  temiz(h);
});

test("Ses, dil, mod, duraklatma ve gizleme süren ve sıradaki kaydı susturur; sonradan hiçbiri çalmaz", async () => {
  const kesenler = {
    ses: o => o.tikla("soundToggle"), dil: o => o.dilSec("en"),
    gizleme: o => { o.gizle(true); }, duraklatma: o => o.w.gameControl.pause("player")
  };
  for (const [ad, kes] of Object.entries(kesenler)) {
    const o = await hazir();
    sut(o); await varan(o); await o.akit(200);
    assert.equal(duyulan(o).length, 1, ad);
    const once = kayitlar(o).length;
    kes(o);
    if (ad === "dil") await o.akit(100); // ses hattı açıkken kısa bir kısılmayla biter
    assert.deepEqual(duyulan(o), [], ad);
    if (ad === "gizleme" || ad === "duraklatma") { // kısılan son an da dönünce duyulmaz
      if (ad === "gizleme") o.gizle(false); else o.w.gameControl.resume("player");
      for (let i = 0; i < 10; i++) { assert.deepEqual(duyulan(o), [], ad); await o.akit(16); }
    }
    await o.akit(5000);
    assert.deepEqual(duyulan(o), [], ad);
    assert.equal(kayitlar(o).length, once, ad);
    temiz(o);
  }
});

test("Ses kapalıyken hiçbir dosya istenmez; açılınca yalnızca seçili dilin dosyaları, kendi adresimizden, birer kez iner", async () => {
  const o = ac({spiker: SESLER, efekt: {acik: false}, kayitlar: {}, hazirla: w => w.localStorage.setItem("son-penalti-spiker", "off")});
  await o.akit(2000); sut(o); await varan(o); await o.akit(1000);
  assert.deepEqual(o.istekler, []);
  o.tikla("soundToggle"); await o.akit(100);
  assert.deepEqual(adlar(o), ["tr/welcome-1"], "açılış sözü beklemeden iner");
  await o.akit(3000);
  assert.deepEqual(o.istekler.map(i => i.ad).sort(), [...o.w.recordings.names].map(ad => "tr/" + ad).sort());
  assert.ok(o.istekler.every(i => i.adres.startsWith("https://oyun.test/sesler/tr/")));
  temiz(o);
});

test("Her dilde o dilin kendi kayıtları iner ve çalar; dil değişince eskisi inmeyi bırakır", async () => {
  for (const [dil, kod] of [["en-GB", "en"], ["de-DE", "de"], ["es-ES", "es"], ["fr-FR", "fr"]]) {
    const o = await hazir({dil});
    sut(o); await varan(o); await o.akit(300);
    assert.equal(duyulan(o).length, 1, kod);
    assert.match(adlar(o)[0], new RegExp(`^${kod}/goal`));
    assert.ok(o.istekler.length && o.istekler.every(i => i.ad.startsWith(kod + "/")), kod);
    assert.deepEqual(o.sesler, []);
    temiz(o);
  }
  const o = ac({spiker: SESLER, efekt: {}, kayitlar: {gecikme: 200}});
  await o.akit(300); o.dilSec("de");
  const turkce = o.istekler.filter(i => i.ad.startsWith("tr/")).length;
  await o.akit(6000);
  assert.ok(o.istekler.filter(i => i.ad.startsWith("tr/")).length <= turkce, "bırakılan dil inmeyi sürdürdü");
  assert.equal(new Set(o.istekler.filter(i => i.ad.startsWith("de/")).map(i => i.ad)).size, 81);
  sut(o); await varan(o); await o.akit(300);
  assert.match(adlar(o).at(-1), /^de\/goal/);
  temiz(o);
});

// Beş dilin beşi de kayıtlıdır; yeni eklenecek bir dil için yol açık kalır.
test("Kaydı olmayan dilde cihazın sesi konuşur; Türkçeye dönünce kayıtlar çalar", async () => {
  const yalnizTurkce = kod => kod.replace(/recorded=new Set\([^)]*\)/, 'recorded=new Set(["tr"])');
  const o = ac({dil: "en-GB", spiker: SESLER, efekt: {}, kayitlar: {}, kodDegistir: yalnizTurkce});
  await o.akit(500); sut(o); await varan(o); await o.akit(300);
  assert.deepEqual(o.istekler, []);
  assert.equal(o.sesler.length, 1); assert.equal(o.sesler[0].dil, "en-GB");
  o.dilSec("tr"); await o.akit(1500);
  sut(o); await varan(o); await o.akit(300);
  assert.equal(o.sesler.length, 1);
  assert.equal(duyulan(o).length, 1);
  temiz(o);
});

test("Yavaş bağlantı: inmemiş kayıt için oyun beklemez, geç gelen anons sonradan çalmaz, cihazın sesi araya girmez", async () => {
  const o = ac({spiker: SESLER, efekt: {}, kayitlar: {gecikme: 2500}});
  await o.akit(100); sut(o); await varan(o); await o.akit(4000);
  assert.deepEqual(adlar(o), []); assert.deepEqual(o.sesler, []);
  sut(o); await varan(o); await o.akit(2000); // ilk gollerin dosyaları artık inmiştir ya da yine atlanır
  assert.ok(adlar(o).length <= 2); assert.deepEqual(o.sesler, []);
  temiz(o);
});

test("Dosya bir kez inmezse yeniden denenir; hiçbiri inmezse oturum boyunca yalnızca cihazın sesi konuşur", async () => {
  const birKez = await hazir({kayitlar: {yanit: (ad, n) => n ? "tamam" : "kopuk"}});
  await birKez.akit(25000);
  sut(birKez); await varan(birKez); await birKez.akit(300);
  assert.equal(duyulan(birKez).length, 1); assert.deepEqual(birKez.sesler, []);
  for (const kusur of ["yok", "kopuk"]) {
    const o = await hazir({kayitlar: {yanit: () => kusur}});
    await o.akit(3000);
    for (let i = 0; i < 3; i++) { sut(o); await varan(o); await o.akit(3000); }
    assert.deepEqual(adlar(o), [], kusur); assert.equal(o.sesler.length, 3, kusur);
    const istek = o.istekler.length;
    o.tikla("soundToggle"); o.tikla("soundToggle"); await o.akit(2000);
    assert.equal(o.istekler.length, istek, "bırakılan dil yeniden indirilmez");
    temiz(o);
  }
});

// Ürün sahibinin bulduğu hata (2 Ocak 2027): birkaç sözden sonra kayıtlı spikerin yerini cihazın eski sesi alıyordu.
test("Bütün dillerde: inmeyen veya çözülemeyen birkaç dosya spikeri değiştirmez, anons aynı sesle söylenir", async () => {
  const {names, languages} = ac().w.recordings, kusurlar = {"matchDrawn-1": "yok", "goal-1": "bozuk", "goal-2": "kopuk"};
  const goller = names.filter(ad => /^goal-/.test(ad)).length;
  assert.ok(goller > 2);
  for (const dil of languages) {
    const o = await hazir({dil: ACILIS[dil], kayitlar: {yanit: ad => kusurlar[ad.split("/")[1]] ?? "tamam"}});
    await o.akit(3000);
    for (let i = 1; i <= goller + 1; i++) {
      sut(o); await varan(o); await o.akit(300);
      assert.match(duyulan(o).join(), new RegExp(`^${dil}/goal-(?![12]$)\\d+$`), `${dil}: ${i}. gol`);
      await o.akit(3000);
    }
    assert.deepEqual(o.sesler, [], dil);
    temiz(o);
  }
});

test("Sonradan gelen dosya kendi sözünde çalar; gelmeyen dosya en çok birkaç kez istenir", async () => {
  const gec = await hazir({kayitlar: {yanit: (ad, n) => ad === "tr/goal-1" && n < 2 ? "kopuk" : "tamam"}});
  await gec.akit(10000);
  for (let i = 0; i < 8; i++) { sut(gec); await varan(gec); await gec.akit(3000); }
  assert.ok(adlar(gec).includes("tr/goal-1")); assert.deepEqual(gec.sesler, []);
  const hic = await hazir({kayitlar: {yanit: ad => ad === "tr/matchDrawn-1" ? "yok" : "tamam"}});
  await hic.akit(200000);
  assert.equal(hic.istekler.filter(i => i.ad === "tr/matchDrawn-1").length, 8); // dört tur, ikişer istek
  temiz(gec); temiz(hic);
});

test("Kayıtlı ses duyulduktan sonra ses hattı takılırsa cihazın sesi araya girmez; hat dönünce kayıt sürer", async () => {
  const o = await hazir();
  sut(o); await varan(o); await o.akit(3000);
  const once = kayitlar(o).length, hat = o.efektler.baglamlar[0], {resume} = hat;
  assert.ok(once);
  hat.resume = () => new Promise(() => {}); hat.durum("interrupted"); // Safari, başka bir uygulama sesi alınca böyle bildirir
  sut(o); await varan(o); await o.akit(5000);
  assert.deepEqual(o.sesler, []); assert.equal(kayitlar(o).length, once);
  hat.resume = resume;
  sut(o); await varan(o); await o.akit(300);
  assert.equal(duyulan(o).length, 1); assert.deepEqual(o.sesler, []);
  temiz(o);
});

// Bağımsız denetimin bulguları (#75 ve #76, 2 Ocak 2027)
test("İlk çalınacak dosya bozuksa yalnızca o söz atlanır; cihazın sesine dönülmez", async () => {
  for (const [dosya, baslat] of [["welcome-1", o => { o.tikla("soundToggle"); o.tikla("soundToggle"); }], ["cupStart-1-ceyrek", o => { o.tikla("openTournament"); o.tikla("startTournament"); }]]) {
    const o = await hazir({kayitlar: {yanit: ad => ad === "tr/" + dosya ? "bozuk" : "tamam"}});
    baslat(o); await o.akit(3000);
    assert.ok(!adlar(o).includes("tr/" + dosya)); assert.deepEqual(o.sesler, [], dosya);
    if (dosya === "welcome-1") for (let i = 0; i < 3; i++) { sut(o); await varan(o); await o.akit(300); assert.equal(duyulan(o).length, 1); await o.akit(3000); }
    else { macOyna(o, {oyuncuGol: true, robotGol: false}); await o.akit(6000); assert.ok(adlar(o).length); }
    assert.deepEqual(o.sesler, [], dosya);
    temiz(o);
  }
});

test("Efekt hattındaki hata spikeri susturmaz, cihazın sesine de döndürmez", async () => {
  for (const kac of [1, Infinity]) {
    const o = await hazir();
    sut(o); await varan(o); await o.akit(3000);
    const hat = o.efektler.baglamlar[0], {createBuffer} = hat;
    let hata = 0;
    o.w.console.warn = () => {};
    hat.createBuffer = (...a) => { if (hata++ < kac) throw new Error("bellek yok"); return createBuffer.apply(hat, a); };
    for (const sonuc of ["post", "miss", "goal"]) { o.w.gameSounds.play("fullTime"); sut(o, sonuc); await varan(o); await o.akit(300); assert.equal(duyulan(o).length, 1, `${kac} ${sonuc}`); await o.akit(3000); }
    assert.ok(hata > 0, "hata denenmiş olmalı");
    assert.deepEqual(o.sesler, []);
    temiz(o);
  }
});

test("Ağ sonradan gelirse kayıtlara dönülür; ses kapalıyken yoklanmaz", async () => {
  let ag = false;
  const o = await hazir({kayitlar: {yanit: () => ag ? "tamam" : "kopuk"}});
  sut(o); await varan(o); await o.akit(1500);
  assert.equal(o.sesler.length, 1, "ağ yokken cihazın sesi konuşur");
  ag = true;
  await o.akit(25000);
  sut(o); await varan(o); await o.akit(300);
  assert.equal(duyulan(o).length, 1); assert.equal(o.sesler.length, 1);
  temiz(o);
  const kapali = await hazir({kayitlar: {yanit: () => "kopuk"}});
  await kapali.akit(2000); kapali.tikla("soundToggle");
  const istek = kapali.istekler.length;
  await kapali.akit(30000);
  assert.equal(kapali.istekler.length, istek);
  kapali.tikla("soundToggle"); await kapali.akit(1000);
  assert.ok(kapali.istekler.length > istek, "açılınca yoklanır");
  await kapali.akit(270000);
  assert.ok(kapali.istekler.length <= istek + 4, "yoklama sınırlıdır");
  temiz(kapali);
});

test("Maçın sonucu, robotun uzun sözünü kesmeden hemen ardından gelir", async () => {
  const o = await hazir({efekt: {kayitSuresi: 4.6}});
  o.tikla("openMatch"); await o.akit(300);
  // macOyna kareleri tek solukta ilerletir, kayıtlar araya giremez; burada her karede kayıtların da sırası gelir.
  const olana = async kosul => { for (let i = 0; !kosul(); i++) { assert.ok(i < 1500, "maç ilerlemedi"); await o.akit(16); } };
  for (let tur = 0; tur < 3; tur++) {
    await olana(() => o.oyun.matchState.phase === "player");
    o.oyun.matchState.aim = {x: 410, y: 200}; o.rastgele(sirayla(0.1)); o.tikla("matchKick");
    await olana(() => o.oyun.matchState.phase === "defend");
    o.rastgele(sirayla(0, 0.1, 0.1)); o.oyun.defendMatch("Sağ");
    await olana(() => ["player", "done"].includes(o.oyun.matchState.phase));
  }
  await o.akit(12000);
  const calan = kayitlar(o).filter(k => k.bitis > k.basla), [robot, sonuc] = [calan.findLast(k => /robotGoal/.test(k.ad)), calan.findLast(k => /matchLost/.test(k.ad))];
  assert.ok(sonuc, adlar(o).slice(-4).join());
  assert.ok(Math.abs(robot.bitis - robot.basla - 4.6) < 0.01, "robotun sözü kesildi");
  assert.ok(sonuc.basla >= robot.bitis && sonuc.basla < robot.bitis + 0.6);
  temiz(o);
});

test("Yanıtı hiç gelmeyen istek bırakılır; çözülemeyen kayıtta cihazın sesine geçilir", async () => {
  const asili = ac({spiker: SESLER, efekt: {}, kayitlar: {yanit: () => "asili"}});
  await asili.akit(33000);
  sut(asili); await varan(asili); await asili.akit(300);
  assert.equal(asili.sesler.length, 1);
  const bozuk = await hazir({kayitlar: {yanit: () => "bozuk"}});
  sut(bozuk); await varan(bozuk); await bozuk.akit(3000);
  sut(bozuk); await varan(bozuk); await bozuk.akit(300);
  assert.deepEqual(adlar(bozuk), []); assert.equal(bozuk.sesler.length, 2); // hatayı yaşayan anons ve sonraki
  temiz(asili); temiz(bozuk);
});

// #75 incelemesi: hatayı yaşayan anons da kaybolmaz, aynı sözü cihazın sesi bir kez söyler.
test("Hiçbir kayıt inmez veya çözülemezse o anonsun kendisini cihazın sesi bir kez söyler", async () => {
  for (const kusur of ["yok", "kopuk", "bozuk"]) {
    const o = ac({spiker: SESLER, efekt: {}, kayitlar: {yanit: ad => /goal/.test(ad) ? kusur : "asili"}});
    await o.akit(50);
    sut(o); await varan(o);
    await o.akit(1400);
    assert.equal(o.sesler.length, 1, kusur);
    assert.match(o.sesler[0].metin, /gol/i);
    await o.akit(5000);
    assert.equal(o.sesler.length, 1, kusur); assert.deepEqual(adlar(o), [], kusur);
    assert.equal(o.ustuste(), 0); assert.equal(o.erken(), 0);
    temiz(o);
  }
});

test("Ses hattı açılmazsa o anonsu cihazın sesi bir kez söyler; hat sonradan açılınca kaydı ayrıca çalmaz", async () => {
  for (const gecikme of [1e9, 2500]) { // hiç açılmayan ve geç açılan
    const o = ac({spiker: SESLER, efekt: {gecikme}, kayitlar: {}});
    await o.akit(1500);
    sut(o, "miss"); await varan(o);
    await o.akit(1400);
    assert.equal(o.sesler.length, 1, String(gecikme)); assert.match(o.sesler[0].metin, /dışarı|^Eyvah|^Olmadı/i);
    await o.akit(5000);
    assert.equal(o.sesler.length, 1); assert.deepEqual(adlar(o), []);
    temiz(o);
  }
});

test("Yedeğe geçen anons da eskimez: yeni şut, dil değişimi, kapatma ve geç kalan hata onu susturur", async () => {
  const gec = ac({spiker: SESLER, efekt: {}, kayitlar: {gecikme: 900, yanit: () => "kopuk"}}); // ikinci hata son tarihten sonra
  sut(gec); await varan(gec); await gec.akit(6000);
  assert.deepEqual(gec.sesler, []); temiz(gec);
  for (const kes of [o => o.tikla("soundToggle"), o => o.dilSec("en"), o => o.gizle(true)]) {
    const o = ac({spiker: SESLER, efekt: {}, kayitlar: {yanit: () => "kopuk"}});
    o.tikla("soundToggle"); o.tikla("soundToggle"); // açılış sözü ister, dosyası inmez
    await o.akit(300); kes(o); await o.akit(3000);
    assert.deepEqual(o.sesler, []); assert.deepEqual(adlar(o), []);
    temiz(o);
  }
});

test("Web Audio yoksa veya bozuksa cihazın sesi konuşur; o da yoksa oyun sessiz ve hatasız sürer", async () => {
  for (const efekt of [{yok: true}, {bozuk: true}]) {
    const o = ac({spiker: SESLER, efekt, kayitlar: {}});
    await o.akit(300);
    for (let i = 0; i < 2; i++) { sut(o); await varan(o); await o.akit(2500); }
    assert.ok(o.sesler.length >= 1, JSON.stringify(efekt));
    const sessiz = ac({efekt, kayitlar: {}});
    await sessiz.akit(300); sut(sessiz); await varan(sessiz); await sessiz.akit(500);
    temiz(o); temiz(sessiz);
  }
  const motorsuz = await hazir({spiker: false}); // konuşma motoru olmayan tarayıcıda da kayıtlar çalar
  sut(motorsuz); await varan(motorsuz); await motorsuz.akit(300);
  assert.equal(duyulan(motorsuz).length, 1);
  temiz(motorsuz);
});

test("Kayıt çalarken tribün bütün anons boyunca kısılır, sonra döner; kesilen anonsta hemen döner", async () => {
  const o = await hazir();
  sut(o, "miss"); await o.akit(16);
  const ugultu = o.efektler.calanlar.find(k => k.ad === "murmur"), once = 0.11; // sounds.js, levels.murmur
  await varan(o); await o.akit(400);
  const son = kayitlar(o).at(-1), c = son.c;
  while (c.currentTime < son.bitis - 0.05) { assert.ok(o.efektler.duzey(ugultu) < once * 0.6); await o.akit(50); }
  await o.akit(1500);
  assert.ok(Math.abs(o.efektler.duzey(ugultu) - once) < 0.001);
  sut(o, "miss"); await varan(o); await o.akit(400);
  sut(o, "miss"); await o.akit(450);
  assert.ok(Math.abs(o.efektler.duzey(ugultu) - once) < 0.001);
  temiz(o);
});

test("Kayıtlar oyunun zarını, skorunu, ödülünü ve kaydını değiştirmez", async () => {
  const oyna = async secenek => {
    const o = ac({tohum: 7, ...secenek});
    await o.akit(500);
    for (let i = 0; i < 5; i++) { if (o.oyun.state !== "ready") o.siradaki(); o.oyun.target(300 + i * 60, 150 + i * 20); o.tikla("kick"); await varan(o); await o.akit(200); }
    return JSON.stringify([o.oyun.results, o.kaydedilen(), o.w.Math.random()]);
  };
  const sessiz = await oyna({});
  assert.equal(await oyna({spiker: SESLER, efekt: {}, kayitlar: {}}), sessiz);
  assert.equal(await oyna({spiker: SESLER, efekt: {}, kayitlar: {yanit: () => "yok"}}), sessiz);
});

test("Tek sayfaya gömülen oyun kayıt istemez, cihazın sesiyle konuşur", async () => {
  const o = ac({spiker: SESLER, efekt: {}, kayitlar: {}, hazirla: w => Object.defineProperty(w.document, "currentScript", {value: {src: ""}})});
  await o.akit(500); sut(o); await varan(o); await o.akit(300);
  assert.deepEqual(o.istekler, []); assert.equal(o.sesler.length, 1);
  temiz(o);
});
