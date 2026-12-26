"use strict";

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac, macOyna, yonSec, asama} = require("./lib/oyun");
const {TOHUM, YONLER, NOKTALAR, DAGILIM, golOrani, sinirlar, enIyiBirlesim, macModeli, macOranlari, turnuvaOlasiligi, sutHesabi} = require("./lib/denge");
const {bilinenHata} = require("./lib/bilinen");
const {rastgele} = require("./lib/rastgele");

const makeShot = sutHesabi();
const sinir = sinirlar();
const yuzde = o => "%" + (o * 100).toFixed(1);
const SINIR_ORAN = 0.9; // K-007

test("Simülasyon aynı tohumla aynı, başka tohumla güven payı içinde sonuç verir", () => {
  const a = golOrani(makeShot, NOKTALAR.orta, 68), b = golOrani(makeShot, NOKTALAR.orta, 68);
  const c = golOrani(makeShot, NOKTALAR.orta, 68, {tohum: TOHUM + 7});
  assert.deepEqual(a, b);
  assert.notEqual(a.oran, c.oran);
  assert.ok(Math.abs(a.oran - c.oran) * 100 < 2 * (a.pay + c.pay));
});

test("Varsayılan orta şut hedef aralıkta (%35–50)", t => {
  const s = golOrani(makeShot, NOKTALAR.orta, 68);
  t.diagnostic(`${yuzde(s.oran)} ± ${s.pay.toFixed(1)}`);
  assert.ok(s.oran >= 0.35 && s.oran <= 0.5, yuzde(s.oran));
});

test("Nişan ve güç sınırları oyundan okunuyor, kaleyi kapsıyor", t => {
  t.diagnostic(JSON.stringify(sinir));
  assert.ok(sinir.sol < sinir.goal.left && sinir.sag > sinir.goal.right);
  assert.ok(sinir.ust < sinir.goal.top && sinir.alt > sinir.goal.bottom);
  assert.deepEqual([sinir.gucEnAz, sinir.gucEnCok], [20, 100]);
});

// --- P0-2: ızgara taraması. Örneklemdir, bütün birleşimlerin kanıtı değildir. ---
for (const [ad, dagilim] of [["ana oyunda", DAGILIM.ana], ["maçta", DAGILIM.mac]]) {
  bilinenHata("P0-2", `${ad} taranan en avantajlı sabit birleşim %90'ı aşmaz`, {
    kur: () => enIyiBirlesim(makeShot, sinir, dagilim),
    hedef: e => ({dogru: e.oran <= SINIR_ORAN, gorulen: `${yuzde(e.oran)}; (${e.x}, ${e.y}) güç ${e.guc}; ${e.denenen} birleşim tarandı`}),
    beklenen: /^%100\.0;/
  });
}

// --- P0-2: kalecinin uzanamadığı üst ve alt şeritler, sınırları ve komşularıyla. ---
const SUTUNLAR = [250, 330, 410, 490, 570];
const enDusuk = (y, guc) => Math.min(...SUTUNLAR.map(x => golOrani(makeShot, {x, y}, guc, {n: 4000}).oran));
const enYuksek = (y, guc) => Math.max(...SUTUNLAR.map(x => golOrani(makeShot, {x, y}, guc, {n: 4000}).oran));

for (const [ad, satirlar] of [["üst şeritte (y 126–130)", [126, 128, 130]], ["alt şeritte (y 272–279)", [272, 275, 279]]]) {
  bilinenHata("P0-2", `${ad} şut kurtarılabilir`, {
    kur: () => {
      const oranlar = [];
      for (const y of satirlar) for (const guc of [33, 34, 50, 68, 92, 93]) oranlar.push(enDusuk(y, guc));
      return Math.min(...oranlar);
    },
    hedef: o => ({dogru: o <= SINIR_ORAN, gorulen: "bütün sütun ve güçlerde en düşük oran " + yuzde(o)}),
    beklenen: /en düşük oran %100\.0$/
  });
}

test("Şeritlerin hemen komşusu (y 131 ve 271) kurtarılabiliyor", () => {
  for (const y of [131, 271]) for (const guc of [33, 50, 68, 93]) {
    const o = enYuksek(y, guc);
    assert.ok(o <= SINIR_ORAN, `y=${y} güç=${guc}: ${yuzde(o)}`);
  }
});

test("Güç eşikleri: %33–93 arasında top nişana gider, üstünde yükselir", () => {
  const varis = guc => makeShot({x: 410, y: 200}, guc, 410, 0, 0.5, true).ends.y;
  assert.deepEqual([33, 34, 50, 92, 93].map(varis), [200, 200, 200, 200, 200]);
  assert.ok(varis(94) < 200 && varis(100) < varis(94));
  assert.ok(200 - varis(94) < 5, "93 → 94 arasında sıçrama var");
});

bilinenHata("P2-4", "güç %32'den %33'e geçerken varış noktası 5 px'ten fazla sıçramaz", {
  kur: () => Math.abs(makeShot({x: 410, y: 200}, 32, 410, 0, 0.5, true).ends.y - makeShot({x: 410, y: 200}, 33, 410, 0, 0.5, true).ends.y),
  hedef: f => ({dogru: f <= 5, gorulen: `sıçrama ${f} px`}),
  beklenen: /^sıçrama 30 px$/
});

bilinenHata("P0-2", "sağ ve sol taraf 1 puandan az farklı", {
  kur: () => [golOrani(makeShot, NOKTALAR["sol alt"], 68).oran, golOrani(makeShot, NOKTALAR["sağ alt"], 68).oran],
  hedef: ([sol, sag]) => ({dogru: Math.abs(sag - sol) < 0.01, gorulen: `sol ${yuzde(sol)}, sağ ${yuzde(sag)}`}),
  beklenen: /^sol %62\.\d, sağ %66\.\d$/
});

// --- Maç modeli gerçek oyunla aynı mı? ---
test("Maç modeli, aynı rastgele sayılarla gerçek maç akışıyla şut şut aynı", t => {
  const MAC = 40, yonR = rastgele(TOHUM + 2);
  const o = ac();
  const skorlar = new Set();
  o.tikla("openMatch");
  for (let m = 0; m < MAC; m++) {
    const nokta = [{x: 410, y: 195}, {x: 530, y: 200}, {x: 565, y: 195}, {x: 300, y: 250}][m % 4];
    const guc = [68, 45, 93][m % 3];
    const yonler = [0, 1, 2].map(() => YONLER[Math.floor(yonR() * 3)]);
    if (m) o.tikla("restartMatch");
    const gercekR = rastgele(1000 + m);
    o.rastgele(gercekR);
    o.el("power").value = String(guc);
    for (let tur = 0; tur < 3; tur++) {
      asama(o, "player", 100);
      o.oyun.matchState.aim = {...nokta};
      o.tikla("matchKick");
      asama(o, "defend", 100);
      yonSec(o, yonler[tur]);
      asama(o, "robotResult", 100);
      o.kare(1000);
    }
    asama(o, "done", 100);
    const model = macModeli(makeShot, nokta, guc, rastgele(1000 + m), yonler);
    const gercek = {sen: o.oyun.matchState.playerGoals, robot: o.oyun.matchState.robotGoals};
    assert.deepEqual(gercek, model, `maç ${m + 1}`);
    skorlar.add(`${gercek.sen}-${gercek.robot}`);
  }
  t.diagnostic(`${MAC} maç, ${MAC * 6} şut; görülen farklı skor: ${skorlar.size}`);
  assert.ok(skorlar.size >= 5, "senaryolar yeterince çeşitli değil");
});

test("Turnuva kuralları: beraberlik aynı turu tekrarlar, galibiyet ilerletir, mağlubiyet eler", () => {
  const o = ac();
  o.tikla("startTournament");
  macOyna(o, {oyuncuGol: true, robotGol: true});
  assert.equal(o.oyun.tournament.stage, 0);
  o.tikla("restartMatch");
  assert.equal(o.oyun.tournament.stage, 0);
  assert.equal(o.oyun.tournament.wins, 0);
  macOyna(o, {oyuncuGol: true, robotGol: false});
  o.tikla("restartMatch");
  assert.deepEqual([o.oyun.tournament.stage, o.oyun.tournament.wins], [1, 1]);
  macOyna(o, {oyuncuGol: false, robotGol: true});
  assert.equal(o.oyun.tournament, null);
});

test("Turnuva formülü, tur tur oynanan simülasyonla güven payı içinde aynı", t => {
  const m = macOranlari(makeShot, {x: 410, y: 195}, 68);
  const r = rastgele(TOHUM + 3), yon = rastgele(TOHUM + 4), N = 40000;
  let sampiyon = 0;
  for (let i = 0; i < N; i++) {
    let tur = 0;
    while (tur < 3) {
      const s = macModeli(makeShot, {x: 410, y: 195}, 68, r, [0, 1, 2].map(() => YONLER[Math.floor(yon() * 3)]));
      if (s.sen > s.robot) tur++;
      else if (s.sen < s.robot) break;
    }
    if (tur === 3) sampiyon++;
  }
  t.diagnostic(`formül ${yuzde(m.turnuva)}, simülasyon ${yuzde(sampiyon / N)}`);
  assert.ok(Math.abs(m.turnuva - sampiyon / N) < 0.006);
  assert.equal(turnuvaOlasiligi(1, 0), 1);
});

bilinenHata("P0-2", "hep köşeye atan oyuncu maç kaybedebilir", {
  kur: () => macOranlari(makeShot, {x: 565, y: 195}, 68),
  hedef: m => ({dogru: m.maglubiyet > 0, gorulen: `mağlubiyet ${yuzde(m.maglubiyet)}, turnuva ${yuzde(m.turnuva)}`}),
  beklenen: /^mağlubiyet %0\.0, turnuva %100\.0$/
});
