"use strict";

// Maçta güç ve yarım turnuvaya devam (P1-7, P1-8, K-026)

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac, macOyna, yonSec, asama} = require("./lib/oyun");
const {rastgele, sirayla} = require("./lib/rastgele");

const SESLER = [{name: "Tolga", lang: "tr-TR"}];
const temiz = o => assert.deepEqual(o.hatalar, []);
const s = o => o.oyun.matchState;
const guc = (o, deger) => { o.el("matchPower").value = deger; o.el("matchPower").dispatchEvent(new o.w.Event("input")); };
const kapat = {
  düğme: o => o.tikla("closeMatch"),
  yerleşik: o => o.el("matchDialog").close() // yalnızca close olayı gelir
};
// Turnuva düğmesi: giriş penceresi açılırsa "devam et"e basar; görülmemiş sonuç varsa doğrudan maç ekranı gelir
function don(o) {
  o.tikla("openTournament");
  if (o.el("tournamentDialog").open) o.tikla("continueTournament");
  assert.ok(o.el("matchDialog").open, "maç ekranı açılmalı");
}
const basla = o => { o.tikla("openTournament"); o.tikla("startTournament"); };
// Turnuvanın oyuncuyu ilgilendiren bütün durumu; kimliği (id) saatten geldiği için karşılaştırılmaz
const durum = m => JSON.stringify([m.cup && {...m.cup, id: 0}, m.outcome, m.round, m.playerGoals, m.robotGoals, m.phase, m.log, m.robotName, m.aim, m.power, m.status]);
const profil = o => { const {saveTime, lastCup, ...p} = JSON.parse(JSON.stringify(o.oyun.profile)); return p; }; // lastCup: ödülü verilen turnuvanın kimliği, saatten gelir (K-034)

// Turnuvayı sabit kararlarla baştan sona oynar. ara(o, aşama) her aşamaya girildiğinde bir kez çağrılır.
function oyna(tohum, ara = () => {}, ayar = {}) {
  const o = ac(ayar), zar = rastgele(tohum), secim = rastgele(tohum + 500), maclar = [];
  let sayac = 0;
  o.rastgele(() => { sayac++; return zar(); });
  basla(o);
  for (let mac = 0; mac < 40; mac++) {
    let onceki = null, adim = 0;
    while (s(o).phase !== "done") {
      if (++adim > 5000) throw new Error("maç bitmedi: " + s(o).phase);
      const ad = s(o).phase + s(o).round;
      if (ad !== onceki) {
        onceki = ad;
        if (/Flight/.test(ad)) o.ilerlet(120);
        ara(o, s(o).phase);
        continue;
      }
      if (s(o).phase === "player") {
        s(o).aim = {x: 300 + Math.floor(secim() * 220), y: 150 + Math.floor(secim() * 90)};
        guc(o, String(45 + Math.floor(secim() * 55)));
        o.tikla("matchKick");
      } else if (s(o).phase === "defend") yonSec(o, ["Sol", "Orta", "Sağ"][Math.floor(secim() * 3)]);
      else o.kare();
    }
    if (o.oyun.tournament) ara(o, "done");
    maclar.push([s(o).outcome, s(o).playerGoals, s(o).robotGoals, s(o).robotName, s(o).log, sayac]);
    if (!o.oyun.tournament) break;
    o.tikla("restartMatch");
  }
  temiz(o);
  return {o, sonuc: JSON.stringify([maclar, sayac, profil(o)]), bitis: maclar.at(-1)[0], maclar};
}

// --- Yarım turnuvaya devam (P1-7) ---
test("Her aşamada kapatılıp açılan turnuva, hiç kapatılmayanla aynıdır: zar, sonuç, rakip, ödül ve kayıt", t => {
  const ASAMALAR = ["player", "playerFlight", "playerResult", "defend", "robotFlight", "robotResult", "done"];
  const bitisler = new Set(), ozellik = {beraberlik: 0};
  for (let tohum = 1; tohum <= 14; tohum++) {
    const duz = oyna(tohum);
    bitisler.add(duz.bitis);
    ozellik.beraberlik += duz.maclar.filter(m => m[0] === "draw").length;
    let kapanma = 0;
    const kes = (o, yol, kez, sure) => { for (let i = 0; i < kez && (o.oyun.tournament || s(o).phase !== "done"); i++) { kapat[yol](o); o.ilerlet(sure); don(o); kapanma++; } };
    const kesik = oyna(tohum, (o, asama) => { if (ASAMALAR.includes(asama)) kes(o, kapanma % 2 ? "düğme" : "yerleşik", tohum % 3 + 1, tohum % 2 ? 3000 : 0); });
    assert.ok(kapanma > 10);
    assert.equal(kesik.sonuc, duz.sonuc, `tohum ${tohum}`);
  }
  t.diagnostic(`biten turnuvalar: ${[...bitisler].join(", ")}; beraberlik ${ozellik.beraberlik}`);
  assert.ok(bitisler.has("eliminated") && ozellik.beraberlik > 0);
});

test("Şampiyonluk: son şut havadayken kapanan turnuva 100 altını ve kupayı bir kez verir, sonuç dönünce görünür", () => {
  for (const an of ["robotFlight", "robotResult"]) for (const yol of Object.keys(kapat)) {
    const o = ac(), altin = o.oyun.profile.gold;
    basla(o);
    for (let tur = 0; tur < 3; tur++) {
      if (tur < 2) { macOyna(o, {oyuncuGol: true, robotGol: false}); o.tikla("restartMatch"); continue; }
      for (let i = 0; i < 3; i++) {
        asama(o, "player"); s(o).aim = {x: 565, y: 200}; o.rastgele(sirayla(0.5)); o.tikla("matchKick");
        asama(o, "defend"); o.rastgele(sirayla(0, 0.1, 0.1)); yonSec(o, "Sol");
      }
      asama(o, an);
    }
    kapat[yol](o);
    assert.deepEqual([o.oyun.profile.gold - altin, o.oyun.profile.missionStats.cup, o.oyun.tournament], [100, 1, null], `${an}, ${yol}`);
    assert.equal(o.oyun.profile.missionStats.match ?? 0, 0, "turnuva maçı dostluk maçı görevine sayılmaz");
    o.ilerlet(5000);
    // Araya dostluk maçı girse de sonuç kaybolmaz
    o.tikla("openMatch"); o.ilerlet(500); o.tikla("closeMatch");
    o.tikla("openTournament");
    assert.deepEqual([o.el("tournamentDialog").open, o.el("matchDialog").open], [false, true], "görülmemiş sonuç doğrudan açılır");
    assert.deepEqual([s(o).phase, s(o).outcome, s(o).playerGoals, s(o).robotGoals], ["done", "champion", 3, 0]);
    assert.match(o.el("matchStatus").textContent, /Şampiyon oldun/);
    o.tikla("closeMatch"); // görüldü
    o.tikla("openTournament");
    assert.ok(o.el("tournamentDialog").open);
    assert.equal(o.el("continueTournament").hidden, true);
    assert.equal(o.el("tournamentSaved").hidden, true);
    assert.equal(o.oyun.profile.gold - altin, 100);
    temiz(o);
  }
});

test("Elenme ve beraberlik son şutta kapanınca da işlenir: beraberlikte aynı tur, elenmede turnuva biter", () => {
  for (const [robotGol, oyuncuGol, sonuc] of [[true, false, "eliminated"], [true, true, "draw"]]) {
    const o = ac();
    basla(o);
    for (let i = 0; i < 3; i++) {
      asama(o, "player"); s(o).aim = oyuncuGol ? {x: 565, y: 200} : {x: 410, y: 200}; o.rastgele(sirayla(oyuncuGol ? 0.5 : 0.1)); o.tikla("matchKick");
      asama(o, "defend"); o.rastgele(sirayla(0, 0.1, 0.1)); yonSec(o, robotGol ? "Sağ" : "Sol");
    }
    assert.equal(s(o).phase, "robotFlight");
    o.tikla("closeMatch");
    o.ilerlet(3000);
    don(o);
    assert.equal(s(o).outcome, sonuc);
    assert.equal(o.oyun.tournament === null, sonuc === "eliminated");
    o.tikla("restartMatch");
    assert.deepEqual([s(o).phase, s(o).round, s(o).cup?.stage ?? null, s(o).cup?.wins ?? null], sonuc === "draw" ? ["player", 0, 0, 0] : ["player", 0, null, null]);
    temiz(o);
  }
});

test("Dostluk maçı saklanan turnuvayı değiştirmez, turnuva da dostluk maçını etkilemez", () => {
  const o = ac();
  basla(o);
  macOyna(o, {oyuncuGol: true, robotGol: false});
  o.tikla("restartMatch");
  guc(o, "82"); s(o).aim = {x: 520, y: 170}; o.rastgele(sirayla(0.5)); o.tikla("matchKick");
  asama(o, "defend");
  const once = durum(s(o));
  o.tikla("closeMatch");
  for (let i = 0; i < 3; i++) {
    o.tikla("openMatch");
    assert.deepEqual([s(o).cup, s(o).power, s(o).round, s(o).playerGoals], [null, 68, 0, 0]);
    assert.equal(o.el("tournamentBanner").hidden, true);
    assert.match(o.el("matchReward").textContent, /30 altın/);
    if (i === 1) { macOyna(o, {oyuncuGol: false, robotGol: true}); o.tikla("restartMatch"); guc(o, "30"); }
    if (i === 2) { asama(o, "player"); o.tikla("matchKick"); o.ilerlet(100); }
    o.tikla("closeMatch");
  }
  assert.equal(durum(o.oyun.cupMatch), once);
  don(o);
  assert.equal(durum(s(o)), once);
  assert.equal(o.el("tournamentBanner").textContent, "🏆 Yarı final · 1/3 galibiyet");
  assert.equal(o.el("matchPowerText").textContent, "%82");
  temiz(o);
});

test("Yeni turnuva yalnızca onayla başlar; vazgeçmek ve çift basış eskisini korur", () => {
  const o = ac();
  basla(o);
  asama(o, "player"); s(o).aim = {x: 565, y: 200}; o.rastgele(sirayla(0.5)); o.tikla("matchKick");
  asama(o, "defend");
  o.tikla("closeMatch");
  const once = durum(o.oyun.cupMatch), gorunen = () => ["continueTournament", "startTournament", "dropTournament", "keepTournament"].filter(id => !o.el(id).hidden);
  o.tikla("openTournament");
  assert.deepEqual(gorunen(), ["continueTournament", "startTournament"]);
  assert.match(o.el("tournamentSaved").textContent, /Yarım turnuvan: Çeyrek final · 0\/3 galibiyet.*Sen 1 – 0/);
  assert.equal(o.el("startTournament").textContent, "Yeni turnuva başlat");
  o.tikla("startTournament");
  assert.deepEqual(gorunen(), ["dropTournament", "keepTournament"]);
  assert.match(o.el("tournamentSaved").textContent, /silinecek/);
  assert.equal(o.w.document.activeElement, o.el("keepTournament"), "odak güvenli seçenekte");
  o.tikla("keepTournament");
  assert.deepEqual(gorunen(), ["continueTournament", "startTournament"]);
  assert.equal(durum(o.oyun.cupMatch), once);
  // Onay yarıdayken pencere kapanırsa sonraki açılış baştan başlar
  o.tikla("startTournament");
  o.el("tournamentDialog").close();
  o.tikla("openTournament");
  assert.deepEqual(gorunen(), ["continueTournament", "startTournament"]);
  assert.equal(durum(o.oyun.cupMatch), once);
  o.tikla("startTournament"); o.tikla("dropTournament");
  assert.deepEqual([s(o).round, s(o).playerGoals, s(o).phase, s(o).cup.stage, s(o).cup.wins], [0, 0, "player", 0, 0]);
  assert.equal(o.oyun.cupMatch, null);
  temiz(o);
});

test("Turnuva penceresi saklamayı iki dilde yazar; oyun kaydının biçimi değişmez (K-017)", () => {
  for (const [dil, not_, devam] of [["tr-TR", /bu cihazda saklanır/, "Turnuvaya devam et"], ["en-US", /saved on this device/, "Continue the cup"]]) {
    const o = ac({dil});
    o.oyun.updateProfile(p => ({...p, gold: p.gold + 1}));
    const anahtarlar = Object.keys(o.w.localStorage);
    // K-017 kaydının bilinen alanları; yarım turnuva buraya yazılmaz
    const ALANLAR = new Set(["gold", "legacyGold", "missionClaimed", "missionGoals", "missionSlots", "missionStats", "owned", "ownedShirts", "ownedStadiums",
      "saveRevision", "saveTime", "selected", "selectedShirt", "selectedStadium", "version"]);
    basla(o);
    macOyna(o, {oyuncuGol: true, robotGol: false});
    o.tikla("closeMatch");
    o.tikla("openTournament");
    assert.match(o.el("tournamentDialog").textContent, not_);
    assert.equal(o.el("continueTournament").textContent, devam);
    o.oyun.updateProfile(p => ({...p, gold: p.gold + 1}));
    assert.deepEqual(Object.keys(JSON.parse(o.kaydedilen())).filter(ad => !ALANLAR.has(ad)), []);
    assert.deepEqual(Object.keys(o.w.localStorage).sort(), [...anahtarlar, "son-penalti-ekipman-turnuva"].sort());
    const y = ac({dil, kayit: o.kaydedilen()}); // turnuva anahtarı olmayan cihaz: eski oyuncu
    assert.deepEqual([y.oyun.tournament, y.oyun.cupMatch], [null, null]);
    temiz(o); temiz(y);
  }
});

test("Kapalı maçtan ses, anons ve zamanlayıcı kalmaz", () => {
  for (const tur of [0, 2]) for (const an of ["playerFlight", "playerResult", "robotFlight", "robotResult"]) for (const cup of [true, false]) {
    const o = ac({spiker: SESLER, sesMotoru: {sure: 4000}, efekt: {}});
    if (cup) basla(o); else o.tikla("openMatch");
    for (let i = 0; i < tur; i++) { asama(o, "player"); o.tikla("matchKick"); asama(o, "defend"); yonSec(o, "Sol"); }
    asama(o, "player"); o.ilerlet(300);
    o.tikla("matchKick");
    if (/robot/.test(an)) { asama(o, "defend"); yonSec(o, "Sol"); }
    asama(o, an); o.ilerlet(100);
    o.tikla("closeMatch");
    assert.deepEqual(o.sesler.filter(k => k.bitti === undefined && k.kesildi === undefined && !k.kayboldu), [], `${an}: süren anons kesilmeli`);
    const n = o.sesler.length, e = o.efektler.calanlar.length, d = durum(s(o));
    o.ilerlet(300); // yumuşak bitiş en çok 0,25 sn (K-023)
    assert.deepEqual(o.efektler.duyulan().filter(ad => ad !== "murmur"), [], `${an}: süren efekt kesilmeli`);
    o.ilerlet(6000);
    assert.equal(o.sesler.length, n, an);
    assert.equal(o.efektler.calanlar.length, e, an);
    assert.equal(durum(s(o)), d, `${an}: kapalıyken maç ilerlememeli`);
    assert.deepEqual(o.efektler.duyulan().filter(ad => ad !== "murmur"), []);
    temiz(o);
  }
});

// --- Dostluk maçı ---
test("Dostluk maçı yarıda kapanınca silinir; son şutla belirlenen sonuç ve ödül bir kez yazılır", () => {
  for (const [an, oyuncuGol, odul] of [["robotFlight", true, 30], ["robotResult", true, 30], ["robotFlight", false, 10]]) for (const yol of Object.keys(kapat)) {
    const o = ac(), altin = o.oyun.profile.gold;
    o.tikla("openMatch");
    for (let i = 0; i < 3; i++) {
      asama(o, "player"); s(o).aim = oyuncuGol ? {x: 565, y: 200} : {x: 410, y: 200}; o.rastgele(sirayla(oyuncuGol ? 0.5 : 0.1)); o.tikla("matchKick");
      asama(o, "defend");
      if (i === 2) { o.tikla("closeMatch"); assert.equal(o.oyun.profile.gold, altin, "sonuç belirlenmeden ödül yok"); break; }
      o.rastgele(sirayla(0, 0.1, 0.1)); yonSec(o, "Sol");
    }
    // Aynı maç bu kez son şuta kadar
    o.tikla("openMatch");
    assert.deepEqual([s(o).round, s(o).playerGoals], [0, 0], "yarım dostluk maçı saklanmaz");
    for (let i = 0; i < 3; i++) {
      asama(o, "player"); s(o).aim = oyuncuGol ? {x: 565, y: 200} : {x: 410, y: 200}; o.rastgele(sirayla(oyuncuGol ? 0.5 : 0.1)); o.tikla("matchKick");
      asama(o, "defend"); o.rastgele(sirayla(0, 0.1, 0.1)); yonSec(o, "Sol");
    }
    asama(o, an);
    kapat[yol](o);
    assert.deepEqual([o.oyun.profile.gold - altin, o.oyun.profile.missionStats?.match ?? 0], [odul, oyuncuGol ? 1 : 0], `${an}, ${yol}`);
    o.ilerlet(5000);
    for (let i = 0; i < 3; i++) { o.tikla("openMatch"); o.ilerlet(300); kapat[yol](o); }
    assert.equal(o.oyun.profile.gold - altin, odul);
    temiz(o);
  }
});

test("Ödül kilit beklerken maç kapanıp açılırsa ödül yine bir kez yazılır", () => {
  const sira = [];
  const hazirla = w => Object.defineProperty(w.navigator, "locks", {value: {request: (ad, is) => new Promise((tamam, hata) => {
    sira.push(() => { try { tamam(is()); } catch (e) { hata(e); } });
  })}});
  const birak = () => { while (sira.length) sira.shift()(); };
  const o = ac({hazirla});
  birak();
  const altin = o.oyun.profile.gold;
  basla(o);
  for (let tur = 0; tur < 3; tur++) { if (tur) o.tikla("restartMatch"); macOyna(o, {oyuncuGol: true, robotGol: false}); }
  assert.equal(o.oyun.profile.gold, altin, "kilit beklerken yazılmadı");
  for (let i = 0; i < 3; i++) { o.tikla("closeMatch"); o.tikla("openTournament"); o.el("tournamentDialog").close(); o.tikla("openMatch"); }
  birak();
  assert.deepEqual([o.oyun.profile.gold - altin, o.oyun.profile.missionStats.cup], [100, 1]);
  o.tikla("closeMatch");
  birak();
  assert.equal(o.oyun.profile.gold - altin, 100);
  temiz(o);
});

test("Geç gelen close olayı yeniden açılmış maça dokunmaz", () => {
  const o = ac();
  basla(o);
  o.tikla("closeMatch");
  don(o);
  o.tikla("matchKick");
  o.ilerlet(100);
  o.el("matchDialog").dispatchEvent(new o.w.Event("close"));
  assert.equal(s(o).phase, "playerFlight");
  asama(o, "defend");
  temiz(o);
});

// Tarayıcı pencereyi kapatmış, close olayı henüz gelmemiştir. gelen(o) geciken olayı yollar.
const yerlesikKapat = o => o.el("matchDialog").removeAttribute("open");
const gelen = o => o.el("matchDialog").dispatchEvent(new o.w.Event("close"));

test("close olayı gelmeden açılan yeni maç veya turnuva eskisini kaybettirmez", () => {
  for (const an of ["player", "playerFlight", "playerResult", "defend", "robotFlight", "robotResult"]) for (const yeni of ["openMatch", "openTournament"]) {
    const kur = () => {
      const o = ac(); o.rastgele(rastgele(7)); basla(o); guc(o, "81");
      if (an !== "player") { o.tikla("matchKick"); if (/robot/.test(an)) { asama(o, "defend"); yonSec(o, "Sol"); } asama(o, an); }
      return o;
    };
    // Beklenen: aynı anda düğmeyle kapatmak
    const duz = kur(); duz.tikla("closeMatch");
    const o = kur();
    yerlesikKapat(o);
    o.tikla(yeni);
    assert.equal(durum(o.oyun.cupMatch), durum(duz.oyun.cupMatch), `${an}, ${yeni}`);
    if (yeni === "openMatch") { o.tikla("matchKick"); o.ilerlet(60); }
    const once = durum(s(o));
    gelen(o);
    assert.equal(durum(s(o)), once, "geç olay ekrandakine dokunmaz");
    assert.equal(durum(o.oyun.cupMatch), durum(duz.oyun.cupMatch));
    if (yeni === "openMatch") { asama(o, "defend"); assert.equal(s(o).cup, null); o.tikla("closeMatch"); o.tikla("openTournament"); }
    o.tikla("continueTournament");
    assert.deepEqual([s(o).cup === o.oyun.tournament, s(o).power], [true, 81]);
    temiz(o); temiz(duz);
  }
});

test("Son robot şutunda close olayı gelmeden yeni maç açılırsa ödül bir kez yazılır", () => {
  for (const an of ["robotFlight", "robotResult"]) for (const cup of [true, false]) for (const yeni of ["openMatch", "openTournament"]) {
    const o = ac(), altin = o.oyun.profile.gold;
    if (cup) { basla(o); for (let i = 0; i < 2; i++) { macOyna(o, {oyuncuGol: true, robotGol: false}); o.tikla("restartMatch"); } }
    else o.tikla("openMatch");
    for (let i = 0; i < 3; i++) {
      asama(o, "player"); s(o).aim = {x: 565, y: 200}; o.rastgele(sirayla(0.5)); o.tikla("matchKick");
      asama(o, "defend"); o.rastgele(sirayla(0, 0.1, 0.1)); yonSec(o, "Sol");
    }
    asama(o, an);
    const odul = [cup ? 100 : 30, cup ? 1 : 0, cup ? 0 : 1];
    const kazanilan = () => [o.oyun.profile.gold - altin, o.oyun.profile.missionStats.cup ?? 0, o.oyun.profile.missionStats.match ?? 0];
    yerlesikKapat(o);
    o.tikla(yeni);
    assert.deepEqual(kazanilan(), odul, `${an}, ${cup ? "turnuva" : "dostluk"}, ${yeni}`);
    gelen(o);
    o.ilerlet(3000);
    if (o.el("matchDialog").open) o.tikla("closeMatch"); else o.el("tournamentDialog").close();
    if (cup && yeni === "openMatch") { o.tikla("openTournament"); assert.equal(s(o).outcome, "champion", "sonuç yine bir kez görünür"); o.tikla("closeMatch"); }
    o.ilerlet(3000);
    assert.deepEqual(kazanilan(), odul);
    assert.deepEqual([o.oyun.tournament, o.oyun.cupMatch], [null, null]);
    temiz(o);
  }
});

test("Escape düğmeyle aynı yoldan, close olayını beklemeden kapatır", () => {
  const o = ac();
  basla(o);
  o.tikla("matchKick"); o.ilerlet(100);
  o.el("matchDialog").close = yerlesikKapat.bind(null, o); // olay bu testte hiç gelmez
  const olay = new o.w.Event("cancel", {cancelable: true});
  o.el("matchDialog").dispatchEvent(olay);
  assert.deepEqual([olay.defaultPrevented, o.el("matchDialog").open, o.oyun.cupMatch?.phase], [true, false, "playerResult"]);
  temiz(o);
});

// --- Maçta güç (P1-8) ---
test("Maç gücü görünür, kendi değerini kullanır; ana oyun ve frikik etkilenmez", () => {
  const o = ac();
  o.el("power").value = "95"; o.el("power").dispatchEvent(new o.w.Event("input"));
  o.el("freePower").value = "40"; o.el("freePower").dispatchEvent(new o.w.Event("input"));
  o.tikla("openMatch");
  assert.equal(o.w.document.querySelector('label[for="matchPower"]').textContent, "Şut gücü");
  assert.deepEqual([s(o).power, o.el("matchPower").value, o.el("matchPowerText").textContent], [68, "68", "%68"]);
  guc(o, "37");
  assert.deepEqual([s(o).power, o.el("matchPowerText").textContent], [37, "%37"]);
  o.tikla("closeMatch");
  assert.deepEqual([o.el("power").value, o.el("powerText").textContent, o.el("freePower").value], ["95", "%95", "40"]);
  o.tikla("openMatch");
  assert.equal(s(o).power, 68, "yeni maç varsayılanla başlar");
  temiz(o);
});

test("Güç ve nişan şut anında sabitlenir, maç boyunca kalır", () => {
  const o = ac();
  o.tikla("openMatch");
  guc(o, "90"); s(o).aim = {x: 530, y: 180};
  o.rastgele(sirayla(0.5));
  o.tikla("matchKick");
  const mesafe = o.oyun.makeShot({x: 530, y: 180}, 90, 410, 0, 0.5).duration * 1000;
  assert.equal(o.el("matchPower").disabled, true);
  guc(o, "20"); // devre dışıyken gelen olay da sayılmaz
  assert.equal(s(o).power, 90);
  const t = o.saat();
  asama(o, "playerResult");
  assert.ok(Math.abs(o.saat() - t - mesafe) < 40, "uçuş süresi seçilen güçten");
  assert.equal(o.el("matchPowerRow").hidden, false, "kendi şutu bitene kadar yerinde durur");
  asama(o, "defend");
  assert.equal(o.el("matchPowerRow").hidden, true, "kurtarış sırasında yer yön düğmelerinin");
  yonSec(o, "Sol"); asama(o, "player");
  assert.equal(o.el("matchPowerRow").hidden, false);
  assert.deepEqual([s(o).power, s(o).aim, o.el("matchPower").disabled, o.el("matchPower").value], [90, {x: 530, y: 180}, false, "90"]);
  temiz(o);
});

test("Kaydırma ana oyunla aynı gücü verir ve tek şut atar; dokunma gücü değiştirmez, iptal şut atmaz", () => {
  for (const boy of [42, 60, 120, 200, 330]) {
    const yol = [[410, 440], [430, 440 - boy / 2], [450, 440 - boy]];
    const a = ac(), m = ac();
    for (const o of [a, m]) for (const id of ["field", "matchField"]) o.kutu(id, {genislik: 820, yukseklik: 510});
    a.surukle("field", yol);
    m.tikla("openMatch");
    m.surukle("matchField", yol);
    assert.equal(a.oyun.state, "flying"); assert.equal(s(m).phase, "playerFlight");
    assert.equal(s(m).power, Number(a.el("power").value), `${boy} birim`);
    assert.equal(m.el("matchPowerText").textContent, `%${s(m).power}`);
    asama(m, "defend");
    assert.equal(s(m).log.length, 1);
    temiz(a); temiz(m);
  }
  const o = ac();
  o.kutu("matchField", {genislik: 820, yukseklik: 510});
  o.tikla("openMatch");
  guc(o, "77");
  o.dokun("matchField", 540, 170);
  assert.deepEqual([s(o).power, s(o).aim.x, s(o).aim.y, s(o).phase], [77, 540, 170, "player"]);
  // Kısa kaydırma ve yarıda kesilen hareket
  o.surukle("matchField", [[410, 440], [410, 410]]);
  assert.equal(s(o).phase, "player");
  o.isaret("matchField", "pointerdown", [410, 440]); o.isaret("matchField", "pointermove", [420, 300]);
  o.isaret("matchField", "pointercancel", [420, 300]); o.isaret("matchField", "pointerup", [420, 300]);
  assert.equal(s(o).phase, "player");
  temiz(o);
});

test("Maç günlüğü ilk sonuca kadar boştur, sonra sonucu yazar; yeni maçta yeniden boşalır (K-028)", () => {
  const o = ac(), gunluk = o.el("matchLog");
  o.rastgele(sirayla([0.5]));
  o.tikla("openMatch");
  assert.equal(gunluk.childNodes.length, 0, "görünmezliği CSS :empty sağlar; boşluk karakteri bile kalmamalı");
  assert.equal(gunluk.getAttribute("aria-live"), "polite");
  assert.ok(!gunluk.hidden, "canlı bölge erişilebilirlik ağacında kalır");
  o.tikla("matchKick");
  assert.equal(gunluk.childNodes.length, 0);
  o.bekle("kurtarış sırası", () => s(o).phase === "defend");
  assert.equal(gunluk.children.length, 1);
  assert.match(gunluk.textContent, /^Sen · /);
  o.tikla("closeMatch"); o.tikla("openMatch");
  assert.equal(gunluk.childNodes.length, 0);
  temiz(o);
});
