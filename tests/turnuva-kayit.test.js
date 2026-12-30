"use strict";

// Yarım turnuva sayfa kapanınca da kalır (PR-19, K-034)

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac, macOyna, yonSec, asama} = require("./lib/oyun");
const {rastgele, sirayla} = require("./lib/rastgele");

const ANAHTAR = "son-penalti-ekipman-turnuva";
const temiz = o => assert.deepEqual(o.hatalar, []);
const s = o => o.oyun.matchState;
const basla = o => { o.tikla("openTournament"); o.tikla("startTournament"); };
const depo = o => Object.fromEntries(Object.entries(o.w.localStorage));
// Sayfa habersizce ölür (sekme kapatma, çökme) ve aynı cihazda yeniden açılır.
const yenile = (o, ayar = {}) => { temiz(o); return ac({depo: depo(o), ...ayar}); };
const don = o => { o.tikla("openTournament"); if (o.el("tournamentDialog").open) o.tikla("continueTournament"); assert.ok(o.el("matchDialog").open, "maç ekranı açılmalı"); };
const profil = o => { const {saveTime, lastCup, ...p} = JSON.parse(JSON.stringify(o.oyun.profile)); return p; };

function oyna(tohum, ara = o => o) {
  const zar = rastgele(tohum), secim = rastgele(tohum + 500), maclar = [];
  let sayac = 0, o = ac();
  const bagla = x => { x.rastgele(() => { sayac++; return zar(); }); return x; };
  bagla(o); basla(o);
  for (let mac = 0; mac < 40; mac++) {
    let onceki = null, adim = 0;
    while (s(o).phase !== "done") {
      if (++adim > 5000) throw new Error("maç bitmedi: " + s(o).phase);
      const ad = s(o).phase + s(o).round;
      if (ad !== onceki) { onceki = ad; if (/Flight/.test(ad)) o.ilerlet(120); const y = ara(o); if (y !== o) { o = bagla(y); don(o); } continue; }
      if (s(o).phase === "player") {
        s(o).aim = {x: 300 + Math.floor(secim() * 220), y: 150 + Math.floor(secim() * 90)};
        o.el("matchPower").value = String(45 + Math.floor(secim() * 55)); o.el("matchPower").dispatchEvent(new o.w.Event("input"));
        o.tikla("matchKick");
      } else if (s(o).phase === "defend") yonSec(o, ["Sol", "Orta", "Sağ"][Math.floor(secim() * 3)]);
      else o.kare();
    }
    maclar.push([s(o).outcome, s(o).playerGoals, s(o).robotGoals, s(o).robotName, s(o).log, sayac]);
    if (!o.oyun.tournament) break;
    const y = ara(o);
    if (y !== o) { o = bagla(y); don(o); }
    o.tikla("restartMatch");
  }
  temiz(o);
  return {o, sonuc: JSON.stringify([maclar, sayac, profil(o)]), bitis: maclar.at(-1)[0]};
}

test("Her aşamada sayfası ölen turnuva, hiç kapanmayanla aynıdır: zar, skor, rakip, ödül", t => {
  const bitisler = new Set();
  for (let tohum = 1; tohum <= 5; tohum++) {
    const duz = oyna(tohum);
    let kac = 0;
    assert.equal(oyna(tohum, o => { kac++; return yenile(o); }).sonuc, duz.sonuc, `tohum ${tohum}`);
    assert.ok(kac > 10);
    bitisler.add(duz.bitis);
  }
  t.diagnostic([...bitisler].join(", "));
});

test("Havadaki kötü şut sayfa yenilenerek geri alınamaz", () => {
  const o = ac();
  basla(o);
  s(o).aim = {x: 410, y: 200};
  o.rastgele(sirayla(0.1)); // kaleci kurtaracak
  o.tikla("matchKick");
  o.kare();
  assert.equal(s(o).phase, "playerFlight");
  const y = yenile(o);
  assert.deepEqual([y.oyun.cupMatch.phase, y.oyun.cupMatch.playerGoals, y.oyun.cupMatch.log.length], ["playerResult", 0, 1]);
  don(y);
  asama(y, "defend");
  temiz(y);
});

test("Şampiyonluk: son şutta sayfa ölürse 100 altın ve kupa bir kez gelir; ekrandan çıkınca turnuva silinir", () => {
  let o = ac();
  const altin = o.oyun.profile.gold;
  basla(o);
  for (let tur = 0; tur < 3; tur++) {
    if (tur) o.tikla("restartMatch");
    if (tur < 2) { macOyna(o, {oyuncuGol: true, robotGol: false}); continue; }
    for (let i = 0; i < 3; i++) {
      asama(o, "player"); s(o).aim = {x: 565, y: 200}; o.rastgele(sirayla(0.5)); o.tikla("matchKick");
      asama(o, "defend"); o.rastgele(sirayla(0, 0.1, 0.1)); yonSec(o, "Sol");
      if (i < 2) o.bekle("tur", () => s(o).phase === "player");
    }
  }
  assert.equal(s(o).phase, "robotFlight");
  for (let i = 0; i < 3; i++) {
    o = yenile(o);
    assert.deepEqual([o.oyun.profile.gold - altin, o.oyun.profile.missionStats.cup, o.oyun.tournament, o.oyun.cupMatch.outcome], [100, 1, null, "champion"], `${i}. açılış`);
  }
  o.tikla("openTournament"); // görülmemiş sonuç doğrudan gelir
  assert.ok(o.el("matchDialog").open);
  assert.match(o.el("matchStatus").textContent, /Şampiyon/);
  o.tikla("closeMatch");
  assert.equal(o.w.localStorage.getItem(ANAHTAR), null);
  const y = yenile(o);
  assert.deepEqual([y.oyun.cupMatch, y.oyun.profile.gold - altin], [null, 100]);
});

test("Ödül, kayıt kilidi beklerken ölen sayfada kaybolmaz", () => {
  const sira = [], kilitli = w => Object.defineProperty(w.navigator, "locks", {value: {request: () => new Promise(() => { sira.push(1); })}});
  const o = ac({hazirla: kilitli});
  basla(o);
  for (let tur = 0; tur < 3; tur++) { if (tur) o.tikla("restartMatch"); macOyna(o, {oyuncuGol: true, robotGol: false}); }
  assert.equal(o.oyun.profile.gold, 0);
  const y = yenile(o);
  assert.deepEqual([y.oyun.profile.gold, y.oyun.profile.missionStats.cup], [100, 1]);
  assert.equal(yenile(y).oyun.profile.gold, 100);
});

test("Elenme görülünce kayıt silinir; yeni turnuva eskisinin yerine geçer", () => {
  const o = ac();
  basla(o);
  macOyna(o, {oyuncuGol: false, robotGol: true});
  assert.equal(o.w.localStorage.getItem(ANAHTAR), null);
  o.tikla("closeMatch");
  assert.equal(yenile(o).oyun.cupMatch, null);
  basla(o);
  macOyna(o, {oyuncuGol: true, robotGol: false});
  o.tikla("closeMatch");
  const kayit = () => JSON.parse(o.w.localStorage.getItem(ANAHTAR)).cup;
  assert.equal(kayit().wins, 1);
  basla(o);
  assert.equal(kayit().wins, 1, "onaydan önce eski turnuva durur");
  o.tikla("dropTournament");
  assert.equal(kayit().wins, 0);
  temiz(o);
});

test("Bozuk veya elle değiştirilmiş kayıt oyunu durdurmaz, ödül kazandırmaz", () => {
  const o = ac();
  basla(o);
  const asil = JSON.parse(o.w.localStorage.getItem(ANAHTAR));
  const boz = f => { const k = structuredClone(asil); f(k); return JSON.stringify(k); };
  const kotu = ["", "null", "[]", "{", "5", boz(k => { k.cup.wins = 3; }), boz(k => { k.cup.stage = 7; }), boz(k => { k.phase = "x"; }), boz(k => { k.phase = "playerFlight"; }), boz(k => { k.round = -1; }), boz(k => { delete k.cup; }),
    boz(k => { k.aim = null; }), boz(k => { k.aim.x = 1e9; }), boz(k => { k.power = 500; }), boz(k => { k.log = [{}]; }), boz(k => { k.robotName = "<b>x</b>"; }), boz(k => { k.outcome = "champion"; }), boz(k => { k.status = {}; })];
  for (const metin of kotu) {
    const y = ac({depo: {...depo(o), [ANAHTAR]: metin}});
    assert.deepEqual([y.oyun.cupMatch, y.oyun.tournament, y.oyun.profile.gold, y.w.localStorage.getItem(ANAHTAR)], [null, null, 0, null], metin);
    basla(y);
    assert.equal(s(y).phase, "player");
    temiz(y);
  }
});

test("Başka sekmede ilerleyen turnuva burada geri sarılmaz; orada bitince burada da yoktur", () => {
  const a = ac();
  basla(a);
  a.tikla("closeMatch");
  const b = ac({depo: depo(a)});
  don(b);
  macOyna(b, {oyuncuGol: true, robotGol: false});
  b.tikla("closeMatch");
  a.w.localStorage.setItem(ANAHTAR, b.w.localStorage.getItem(ANAHTAR)); // aynı cihaz, aynı depo
  a.tikla("openTournament");
  assert.match(a.el("tournamentSaved").textContent, /1\/3/);
  a.tikla("continueTournament");
  assert.equal(s(a).outcome, "advanced");
  a.tikla("closeMatch");
  a.w.localStorage.removeItem(ANAHTAR);
  a.tikla("openTournament");
  assert.ok(a.el("continueTournament").hidden);
  temiz(a); temiz(b);
});

test("Depolama engelliyken turnuva eskisi gibi sayfa açık kaldıkça sürer ve pencere bunu söyler", () => {
  for (const depoEngeli of ["yontem", "erisim"]) {
    const o = ac({depoEngeli});
    basla(o);
    macOyna(o, {oyuncuGol: true, robotGol: false});
    o.tikla("closeMatch");
    o.tikla("openTournament");
    assert.match(o.el("cupNote").textContent, /yalnızca bu sayfa açık kaldıkça/);
    assert.match(o.el("tournamentSaved").textContent, /1\/3/);
    o.tikla("continueTournament");
    assert.equal(s(o).outcome, "advanced");
    temiz(o);
  }
});

test("Dostluk maçı kayda dokunmaz", () => {
  const o = ac();
  basla(o);
  o.tikla("closeMatch");
  const once = o.w.localStorage.getItem(ANAHTAR);
  o.tikla("openMatch");
  macOyna(o, {oyuncuGol: true, robotGol: false});
  o.tikla("closeMatch");
  assert.equal(o.w.localStorage.getItem(ANAHTAR), once);
  temiz(o);
});
