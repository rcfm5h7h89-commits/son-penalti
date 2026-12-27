"use strict";

// Şut ve kaleci dengesi: K-007 hedefleri ve K-016 kuralları.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac, macOyna, yonSec, asama} = require("./lib/oyun");
const {TOHUM, YONLER, NOKTALAR, DAGILIM, aralik, golOrani, zamanliGolOrani, sinirlar, enIyiBirlesim, macModeli, macOranlari,
  turnuvaOlasiligi, turnuvaOyna, frikikGol, frikikOrani, sutHesabi} = require("./lib/denge");
const {rastgele, sirayla} = require("./lib/rastgele");

const h = sutHesabi();
const sinir = sinirlar();
const {goal} = sinir;
const yuzde = o => "%" + (o * 100).toFixed(1);
const SINIR_ORAN = 0.9; // K-007
const DAGILIMLAR = Object.values(DAGILIM);

test("Simülasyon aynı tohumla aynı, başka tohumla güven payı içinde sonuç verir", () => {
  const a = golOrani(h, NOKTALAR.orta, 68), b = golOrani(h, NOKTALAR.orta, 68);
  const c = golOrani(h, NOKTALAR.orta, 68, {tohum: TOHUM + 7});
  assert.deepEqual(a, b);
  assert.notEqual(a.oran, c.oran);
  assert.ok(Math.abs(a.oran - c.oran) * 100 < 2 * (a.pay + c.pay));
});

test("Nişan ve güç sınırları oyundan okunuyor, kaleyi kapsıyor", t => {
  t.diagnostic(JSON.stringify(sinir));
  assert.ok(sinir.sol < goal.left && sinir.sag > goal.right);
  assert.ok(sinir.ust < goal.top && sinir.alt > goal.bottom);
  assert.deepEqual([sinir.gucEnAz, sinir.gucEnCok], [20, 100]);
  assert.deepEqual([aralik(0, 10, 4), aralik(0, 8, 4)], [[0, 4, 8, 10], [0, 4, 8]]);
});

// --- K-007: hedef aralıklar, varsayılan güçte ---
const HEDEFLER = {
  orta: [0.35, 0.5], "sol kenar": [0.55, 0.7], "sağ kenar": [0.55, 0.7],
  "sol üst": [0.65, 0.8], "sağ üst": [0.65, 0.8]
};
for (const d of DAGILIMLAR) for (const [ad, [enAz, enCok]] of Object.entries(HEDEFLER)) {
  test(`Hedef: ${d.ad} ${ad} %${enAz * 100}–${enCok * 100} (güç %68)`, t => {
    const s = golOrani(h, NOKTALAR[ad], 68, d);
    t.diagnostic(`${yuzde(s.oran)} ± ${s.pay.toFixed(1)}`);
    assert.ok(s.oran >= enAz && s.oran <= enCok, yuzde(s.oran));
  });
}

// --- P0-2: garantili gol yok ---
// Izgara taramasıdır, bütün birleşimlerin kanıtı değildir.
for (const d of DAGILIMLAR) {
  test(`${d.ad[0].toUpperCase() + d.ad.slice(1)} taranan en avantajlı sabit birleşim %90'ı aşmaz`, t => {
    const e = enIyiBirlesim(h, sinir, d);
    t.diagnostic(`${yuzde(e.oran)} ± ${e.pay.toFixed(1)}; (${e.x}, ${e.y}) güç ${e.guc}; ${e.denenen} birleşim tarandı`);
    assert.ok(e.oran <= SINIR_ORAN, yuzde(e.oran));
  });
}

// Kalecinin eskiden uzanamadığı iki şerit: örneklenen her nokta sınırın altında.
const SUTUNLAR = [238, 250, 330, 410, 490, 570, 582];
for (const [ad, satirlar] of [["üst şerit (y 126–131)", [126, 128, 130, 131]], ["alt şerit (y 271–279)", [271, 272, 275, 279]]]) {
  test(`${ad}: örneklenen bütün noktalar kurtarılabilir`, t => {
    let enCok = {oran: 0};
    for (const d of DAGILIMLAR) for (const x of SUTUNLAR) for (const y of satirlar) for (const guc of [33, 34, 50, 68, 92, 93]) {
      const {oran} = golOrani(h, {x, y}, guc, {n: 4000, ...d});
      assert.ok(oran <= SINIR_ORAN, `${d.ad} (${x}, ${y}) güç ${guc}: ${yuzde(oran)}`);
      if (oran > enCok.oran) enCok = {oran, x, y, guc};
    }
    t.diagnostic(`en yüksek ${yuzde(enCok.oran)}: (${enCok.x}, ${enCok.y}) güç ${enCok.guc}`);
  });
}

test("Zayıf şutun üst şeride düştüğü eski örnek (242, 64, güç 25) kurtarılabilir", () => {
  for (const d of DAGILIMLAR) {
    const {oran} = golOrani(h, {x: 242, y: 64}, 25, d);
    assert.ok(oran <= SINIR_ORAN, `${d.ad} ${yuzde(oran)}`);
  }
});

test("Ortadan başlayan kaleci kalenin her noktasındaki şutu kurtarabilir", () => {
  for (const x of aralik(goal.left + 12, goal.right - 12, 8)) for (const y of aralik(goal.top + 10, goal.bottom - 6, 5)) for (const guc of [33, 68, 93]) {
    for (const tur of [0, 4]) {
      const kurtaran = aralik(0, 0.999, 0.01).some(u => h.makeShot({x, y}, guc, 410, tur, u).outcome === "save");
      assert.ok(kurtaran, `(${x}, ${y}) güç ${guc} tur ${tur}: hiçbir durumda kurtarılamıyor`);
    }
  }
});

test("Sağ ve sol taraf arasındaki fark 1 puandan az", t => {
  let enCok = 0;
  for (const d of DAGILIMLAR) for (const [dx, y] of [[60, 195], [120, 200], [150, 265], [150, 140], [168, 130]]) for (const guc of [33, 68, 93]) {
    const [sol, sag] = [-dx, dx].map(k => golOrani(h, {x: 410 + k, y}, guc, {n: 100000, ...d}).oran);
    enCok = Math.max(enCok, Math.abs(sol - sag));
    assert.ok(Math.abs(sol - sag) < 0.01, `${d.ad} ±${dx}, ${y}, güç ${guc}: sol ${yuzde(sol)}, sağ ${yuzde(sag)}`);
  }
  t.diagnostic(`en büyük fark ${(enCok * 100).toFixed(2)} puan`);
});

// --- K-007: sonucu beceri belirler ---
test("Boş kaleye atılan şut şansa kalmaz: kaleci yetişemeyecek kadar uzaktaysa hep gol", () => {
  const k = h.kurallar;
  for (const guc of [50, 68, 93]) for (const tur of [0, 4]) {
    const enUzak = k.reach - (guc - 68) * k.reachPerPower + tur * k.reachPerRound + k.reachVariation + k.handsX;
    const kaleci = 560 - enUzak - 1;
    for (const u of aralik(0, 0.999, 0.005)) assert.equal(h.makeShot({x: 560, y: 200}, guc, kaleci, tur, u).outcome, "goal", `güç ${guc} u ${u}`);
  }
});

// Halkanın merkezi, gücün topu indirmesini veya kaldırmasını da içerir (landingPoint).
const GUCLER = [20, 21, 26, 32, 33, 34, 50, 67, 68, 69, 80, 92, 93, 94, 97, 100];
test("Halka kalenin içindeyse top hiç dışarı veya direğe gitmez, her zaman halkaya düşer (%20–100)", t => {
  const r = rastgele(TOHUM);
  let sut = 0;
  for (const guc of GUCLER) {
    const pay = h.sapma(guc), kayma = h.varis({x: 0, y: 0}, guc).y;
    for (const x of [goal.left + 12 + pay, 410, goal.right - 12 - pay]) for (const y of [goal.top + 10 + pay, 200, goal.bottom - 6 - pay]) {
      const nisan = {x, y: y - kayma}; // halkayı tam bu noktaya getiren nişan
      if (nisan.y < sinir.ust || nisan.y > sinir.alt) continue;
      const halka = h.varis(nisan, guc);
      for (let i = 0; i < 1500; i++, sut++) {
        const s = h.sut(nisan, guc, 410, i % 5, r);
        assert.ok(s.outcome === "goal" || s.outcome === "save", `halka (${x}, ${y}) güç ${guc}: ${s.outcome}`);
        assert.ok(Math.hypot(s.ends.x - halka.x, s.ends.y - halka.y) <= pay + 1e-9, `güç ${guc}: top halkanın dışında`);
      }
    }
  }
  t.diagnostic(`${sut} şut`);
  assert.ok(sut > 150000, "sınırlar çok az birleşim bıraktı");
});

test("İnceleme örneği: %100 güçte y=145 nişanı üst direğe yakın düşer ve halka bunu gösterir", () => {
  const halka = h.varis({x: 410, y: 145}, 100);
  assert.ok(Math.abs(halka.y - 119.8) < 0.01);
  const r = rastgele(TOHUM), sonuclar = new Set();
  for (let i = 0; i < 2000; i++) sonuclar.add(h.sut({x: 410, y: 145}, 100, 410, 0, r).outcome);
  assert.ok(sonuclar.has("post") && sonuclar.has("miss"));
  assert.ok(halka.y - h.sapma(100) < goal.top - 10, "halka üst direğin üstüne taşmalı");
});

test("Ekrana çizilen halka topun gideceği alandır: ana oyun ve maç, bütün güçler", () => {
  const o = ac(), slider = o.el("power");
  const cizilen = () => { o.cizim.yaylar.length = 0; o.kare(); return o.cizim.yaylar; };
  for (const guc of GUCLER) {
    const beklenen = h.varis({x: 500, y: 190}, guc), r = h.sapma(guc);
    slider.value = String(guc);
    slider.dispatchEvent(new o.w.Event("input"));
    o.oyun.target(500, 190);
    const ana = cizilen().find(a => a.x === beklenen.x && Math.abs(a.y - beklenen.y) < 1e-9);
    assert.ok(ana && Math.abs(ana.r - 12 - r) <= 2, `ana oyun güç ${guc}`);
    // Ana oyunun gücü başka kalır: maçın halkası onu değil, maç gücünü kullanmalı
    slider.value = String(guc > 60 ? 20 : 100);
    slider.dispatchEvent(new o.w.Event("input"));
    o.tikla("openMatch");
    const macGucu = o.el("matchPower");
    macGucu.value = String(guc);
    macGucu.dispatchEvent(new o.w.Event("input"));
    o.cizim.yaylar.length = 0;
    o.oyun.matchState.aim = {x: 500, y: 190};
    o.oyun.renderMatchField();
    const mac = o.cizim.yaylar.find(a => a.x === beklenen.x && Math.abs(a.y - beklenen.y) < 1e-9);
    assert.ok(mac && Math.abs(mac.r - 13 - r) < 1e-9, `maç güç ${guc}`);
    o.tikla("closeMatch");
  }
});

test("Güç ile isabet arasında seçim var: köşeye tam güç zarar, güvenli noktaya yarar", t => {
  for (const d of DAGILIMLAR) {
    const [kose68, kose93, guvenli33, guvenli93] = [[578, 130, 68], [578, 130, 93], [530, 200, 33], [530, 200, 93]]
      .map(([x, y, guc]) => golOrani(h, {x, y}, guc, d).oran);
    t.diagnostic(`${d.ad} uç köşe %68 → %93 güç: ${yuzde(kose68)} → ${yuzde(kose93)}; güvenli nokta %33 → %93: ${yuzde(guvenli33)} → ${yuzde(guvenli93)}`);
    assert.ok(kose68 - kose93 > 0.15 && guvenli93 - guvenli33 > 0.03);
  }
});

test("Kaleciyi izleyip zamanlayan oyuncu kazançlı, ama %95'i aşmaz", t => {
  let enIyi = 0;
  for (const hata of [0, 0.1, 0.2]) for (const x of [550, 560, 572, 580]) for (const guc of [55, 68, 75, 85, 93]) {
    enIyi = Math.max(enIyi, zamanliGolOrani(h, {x, y: 200}, guc, hata, {n: 10000}).oran);
  }
  const zamansiz = golOrani(h, {x: 572, y: 200}, 68).oran, zamanli = zamanliGolOrani(h, {x: 572, y: 200}, 68, 0.1).oran;
  t.diagnostic(`aynı nokta: rastgele anda ${yuzde(zamansiz)}, zamanlayınca ${yuzde(zamanli)}; en iyi ${yuzde(enIyi)}`);
  assert.ok(zamanli - zamansiz >= 0.1);
  assert.ok(enIyi <= 0.95, yuzde(enIyi));
});

// --- P2-4: güç eşikleri ---
test("Güç bir puan değişince varış noktası 5 px'ten fazla sıçramaz", () => {
  const varis = guc => h.makeShot({x: 410, y: 200}, guc, 410, 0, 0.5).ends.y;
  for (let g = 21; g <= 100; g++) assert.ok(Math.abs(varis(g) - varis(g - 1)) <= 5, `%${g - 1} → %${g}: ${varis(g - 1)} → ${varis(g)}`);
  assert.deepEqual([33, 50, 68, 93].map(varis), [200, 200, 200, 200]);
  assert.ok(varis(20) > varis(32) && varis(100) < varis(94) && varis(94) < 200);
  assert.deepEqual([20, 68].map(h.sapma), [0, 0]);
});

// --- P1-3: direk sekmesi ---
test("Direkten dönen top direğe değer, sonra sahaya seker", () => {
  const {ballPath, makeShot} = ac().oyun;
  for (const [x, y, uzaklik] of [[226, 200, p => Math.abs(p.x - 226)], [236, 200, p => Math.abs(p.x - 226)], [594, 250, p => Math.abs(p.x - 594)],
    [583, 200, p => Math.abs(p.x - 594)], [410, 116, p => Math.abs(p.y - 116)], [350, 124, p => Math.abs(p.y - 116)], [410, 107, p => Math.abs(p.y - 116)]]) {
    const s = makeShot({x, y}, 68, 410, 0, 0.5);
    assert.equal(s.outcome, "post", `(${x}, ${y})`);
    const yol = aralik(0, 1, 0.005).map(t => ballPath(s.ends, t, 68, true));
    assert.ok(Math.min(...yol.map(uzaklik)) <= 5, `(${x}, ${y}): en yakın ${Math.min(...yol.map(uzaklik)).toFixed(1)} px`);
    for (let i = 1; i < yol.length; i++) assert.ok(Math.hypot(yol[i].x - yol[i - 1].x, yol[i].y - yol[i - 1].y) < 8, "top atladı");
    assert.ok(yol.at(-1).y > y + 50 && Math.abs(yol.at(-1).x - 410) <= 185, "top sahaya dönmedi");
  }
});

// Direğin kapladığı alan: [x, y, direk mi]. Kalenin dışındaki şut, üst direk hizasında olsa da direk değildir.
const {left: L, right: R, top: U, bottom: A} = goal;
const DIREK = [
  // üst direk: yalnızca iki direğin arası
  [410, U, true], [410, U - 9.9, true], [410, U + 9.9, true], [410, U - 10, false], [410, U + 10, false],
  [L + 13, U, true], [R - 13, U, true], [L - 12, U, false], [R + 12, U, false], [L - 20, U, false], [R + 20, U, false], [L - 32, U + 5, false], [R + 32, U - 5, false],
  // yan direkler: üst direğin dışından çizginin hemen altına kadar
  [L, 200, true], [R, 200, true], [L - 11.9, 200, true], [R + 11.9, 200, true], [L + 11.9, 200, true], [R - 11.9, 200, true],
  [L - 12, 200, false], [R + 12, 200, false], [L + 12, 200, false], [R - 12, 200, false],
  [L, U - 11, true], [R, U - 11, true], [L, U - 11.1, false], [R, U - 11.1, false], [L, A + 8, true], [R, A + 8, true], [L, A + 8.1, false], [R, A + 8.1, false],
  // köşeler
  [L - 11, U - 10, true], [R + 11, U - 10, true], [L - 13, U - 5, false], [R + 13, U - 5, false]
];
test("Direk sınırları: üst direk kale genişliğinde, yan direkler kale yüksekliğinde", () => {
  for (const [x, y, direk] of DIREK) {
    assert.equal(h.hitsFrame(x, y), direk, `(${x}, ${y})`);
    const sonuc = h.makeShot({x, y}, 68, 410, 0, 0.5).outcome;
    assert.equal(sonuc === "post", direk, `makeShot (${x}, ${y}): ${sonuc}`);
    if (x <= L - 12 || x >= R + 12) assert.equal(sonuc, "miss", `(${x}, ${y})`);
  }
});

// Gerçek akış: düğmeye basılır, topun çizildiği her kare izlenir. Karede en son top çizilir;
// frikikte ondan sonra baraj gelir, ilk baraj oyuncusu x=335'tedir.
function izle(o, bitti) {
  const yol = [];
  o.bekle("şutun bitmesi", () => {
    const k = o.cizim.konumlar.splice(0), baraj = k.findIndex(p => p.x === 335);
    if (bitti()) return true;
    if (k.length) yol.push(baraj > 0 ? k[baraj - 1] : k.at(-1));
    return false;
  });
  return yol;
}
const DEGENLER = [[L, 200], [R, 200], [410, U], [300, U + 8]];
const uzaklik = ([x, y]) => p => y === 200 ? Math.abs(p.x - x) : Math.abs(p.y - U);

test("Maçta top direğe değip döner", () => {
  const o = ac();
  o.tikla("openMatch");
  for (const [i, nokta] of DEGENLER.entries()) {
    if (i) { o.tikla("closeMatch"); o.tikla("openMatch"); }
    o.oyun.matchState.aim = {x: nokta[0], y: nokta[1]};
    o.rastgele(sirayla(0.5));
    o.tikla("matchKick");
    const yol = izle(o, () => o.oyun.matchState.phase !== "playerFlight");
    const enYakin = Math.min(...yol.map(uzaklik(nokta)));
    assert.ok(enYakin <= 5, `${nokta}: ${enYakin.toFixed(1)} px`);
    assert.ok(yol.at(-1).y > nokta[1] + 50 && yol.at(-1).x > L && yol.at(-1).x < R, `${nokta}: top sahaya dönmedi`);
    assert.equal(o.el("matchStatus").textContent, "Direkten döndü!");
  }
});

test("Frikikte top direğe değip döner; kalenin dışına giden şut direk sayılmaz", () => {
  // Zar 0,5: frikiğin kendi sapması sıfırdır, top tam nişana gider.
  const o = ac();
  const cek = nokta => {
    o.tikla(o.el("freeDialog").hasAttribute("open") ? "freeRestart" : "openFree");
    Object.assign(o.oyun.freeAim, {x: nokta[0], y: nokta[1]});
    o.rastgele(sirayla(0.5));
    o.tikla("freeKick");
    return izle(o, () => o.oyun.freeScore.shots === 1);
  };
  for (const nokta of DEGENLER) {
    const yol = cek(nokta), enYakin = Math.min(...yol.map(uzaklik(nokta)));
    assert.match(o.el("freeStatus").textContent, /Direkten döndü/, `${nokta}`);
    assert.equal(o.el("freeOutcome").textContent, "🥅 DİREK!");
    assert.equal(o.oyun.freeScore.goals, 0);
    assert.ok(enYakin <= 5, `${nokta}: ${enYakin.toFixed(1)} px`);
    assert.ok(yol.at(-1).y > nokta[1] + 50 && yol.at(-1).x > L && yol.at(-1).x < R, `${nokta}: top sahaya dönmedi`);
  }
  for (const nokta of [[L - 20, U], [R + 20, U], [L - 20, 200], [R + 20, 200]]) {
    cek(nokta);
    assert.match(o.el("freeStatus").textContent, /dışarı gitti/, `${nokta}`);
    assert.equal(o.el("freeOutcome").textContent, "❌ DIŞARI!");
  }
});

// --- Modeller gerçek oyunla aynı mı? ---
test("Maç modeli, aynı rastgele sayılarla gerçek maç akışıyla şut şut aynı", t => {
  const MAC = 40, yonR = rastgele(TOHUM + 2);
  const o = ac();
  const diziler = new Set();
  o.tikla("openMatch");
  for (let m = 0; m < MAC; m++) {
    const nokta = [{x: 410, y: 195}, {x: 530, y: 200}, {x: 565, y: 195}, {x: 300, y: 250}][m % 4];
    const guc = [68, 45, 93][m % 3];
    const yonler = [0, 1, 2].map(() => YONLER[Math.floor(yonR() * 3)]);
    if (m) o.tikla("restartMatch");
    o.rastgele(rastgele(1000 + m));
    o.oyun.matchState.power = guc;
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
    const model = macModeli(h, nokta, guc, rastgele(1000 + m), yonler), {matchState} = o.oyun;
    assert.deepEqual(Array.from(matchState.log, s => s.goal), model.sutlar, `maç ${m + 1}, şut sırası`);
    assert.deepEqual([matchState.playerGoals, matchState.robotGoals], [model.sen, model.robot], `maç ${m + 1}, skor`);
    diziler.add(model.sutlar.map(Number).join(""));
  }
  t.diagnostic(`${MAC} maç, ${MAC * 6} şutun her biri aynı; ${diziler.size} farklı sıra`);
  assert.ok(diziler.size >= 15, "senaryolar yeterince çeşitli değil");
});

test("Frikik modeli, aynı rastgele sayılarla gerçek akışla şut şut aynı", () => {
  const o = ac();
  let gol = 0;
  for (let seri = 0; seri < 12; seri++) {
    o.tikla(seri ? "freeRestart" : "openFree");
    const guc = [68, 93, 40][seri % 3], r = rastgele(500 + seri), model = rastgele(500 + seri);
    o.el("freePower").value = String(guc);
    o.el("freePower").dispatchEvent(new o.w.Event("input"));
    o.rastgele(r);
    for (let sut = 0; sut < 5; sut++) {
      const nokta = [{x: 260, y: 140}, {x: 410, y: 185}, {x: 560, y: 250}, {x: 290, y: 200}, {x: 578, y: 130}][sut];
      Object.assign(o.oyun.freeAim, nokta);
      const once = o.oyun.freeScore.goals;
      o.tikla("freeKick");
      o.bekle("frikik sonucu", () => o.oyun.freeScore.shots === sut + 1);
      const beklenen = frikikGol(h, goal, nokta, guc, sut, model);
      assert.equal(o.oyun.freeScore.goals - once, Number(beklenen), `seri ${seri + 1} şut ${sut + 1}`);
      gol += beklenen;
      if (sut < 4) o.bekle("sıradaki frikik", () => !o.oyun.freeScore.busy);
    }
  }
  assert.ok(gol > 10 && gol < 50, "senaryolar yeterince çeşitli değil: " + gol);
});

test("Frikikte de garantili nokta yok ve iki taraf eşit", t => {
  let enCok = {oran: 0};
  for (const guc of [20, 50, 68, 93, 100]) for (const x of aralik(238, 410, 12)) for (const y of aralik(128, 273, 12)) {
    const {oran} = frikikOrani(h, goal, {x, y}, guc, {n: 2000});
    if (oran > enCok.oran) enCok = {oran, x, y, guc};
  }
  const dogru = frikikOrani(h, goal, enCok, enCok.guc, {n: 100000, tohum: TOHUM + 9});
  t.diagnostic(`en avantajlı (${enCok.x}, ${enCok.y}) güç ${enCok.guc}: ${yuzde(dogru.oran)}`);
  assert.ok(dogru.oran <= SINIR_ORAN);
  const [sol, sag] = [260, 560].map(x => frikikOrani(h, goal, {x, y: 140}, 68, {n: 100000}).oran);
  assert.ok(Math.abs(sol - sag) < 0.01, `sol ${yuzde(sol)}, sağ ${yuzde(sag)}`);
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
  const m = macOranlari(h, NOKTALAR["sağ üst"], 68);
  const r = rastgele(TOHUM + 3), yon = rastgele(TOHUM + 4), N = 40000;
  let sampiyon = 0;
  for (let i = 0; i < N; i++) if (turnuvaOyna(h, NOKTALAR["sağ üst"], 68, r, yon)) sampiyon++;
  const p = sampiyon / N, tolerans = 3 * Math.sqrt(p * (1 - p) / N) + 0.003;
  t.diagnostic(`formül ${yuzde(m.turnuva)}, simülasyon ${yuzde(p)}`);
  assert.ok(Math.abs(m.turnuva - p) < tolerans);
  assert.equal(turnuvaOlasiligi(1, 0), 1);
  // Hiç bitmeyecek bir tur testi kilitlemez.
  const berabere = {sut: () => ({outcome: "goal"})}, hepGol = () => 0.5; // robot ortaya atar, isabetli
  assert.throws(() => turnuvaOyna(berabere, NOKTALAR.orta, 68, hepGol, () => 0, 20), /20 beraberlikte bitmedi/);
});

test("Maçta seçilebilen her güçte maç ve turnuva dengeli kalır: %50, %68, %85, %100", t => {
  for (const guc of [50, 68, 85, 100]) for (const ad of ["orta", "sağ kenar", "sağ üst"]) {
    const m = macOranlari(h, NOKTALAR[ad], guc);
    t.diagnostic(`%${guc} ${ad}: galibiyet ${yuzde(m.galibiyet)}, beraberlik ${yuzde(m.beraberlik)}, mağlubiyet ${yuzde(m.maglubiyet)}, turnuva ${yuzde(m.turnuva)}`);
    assert.ok(m.maglubiyet > 0.1 && m.turnuva < 0.5, `%${guc} ${ad}`);
  }
});

test("Hiçbir sabit nokta maçı veya turnuvayı garanti etmez, iyi seçim yine de daha çok kazandırır", t => {
  const oranlar = Object.fromEntries(["orta", "sağ kenar", "sağ üst"].map(ad => [ad, macOranlari(h, NOKTALAR[ad], 68)]));
  for (const [ad, m] of Object.entries(oranlar)) {
    t.diagnostic(`${ad}: galibiyet ${yuzde(m.galibiyet)}, beraberlik ${yuzde(m.beraberlik)}, mağlubiyet ${yuzde(m.maglubiyet)}, turnuva ${yuzde(m.turnuva)}`);
    assert.ok(m.maglubiyet > 0.1 && m.turnuva < 0.5, ad);
  }
  assert.ok(oranlar["sağ üst"].galibiyet > oranlar["sağ kenar"].galibiyet && oranlar["sağ kenar"].galibiyet > oranlar.orta.galibiyet);
});
