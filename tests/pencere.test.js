"use strict";

// Yol haritası PR-3: pencere, klavye ve sonuç yazısı (P1-2, P1-4, P1-5, P1-6, P2-5, P2-6).
// P1-6'nın gerçek kaydırma kontrolü tarayici/yerlesim.js içindedir; jsdom yerleşim hesaplamaz.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac, yonSec, asama} = require("./lib/oyun");
const {sirayla} = require("./lib/rastgele");

const OKLAR = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
const arka = o => JSON.stringify([o.oyun.aim, o.oyun.state, o.oyun.results]);

// --- P1-5 ---
const PENCERELER = [
  ["Görevler", o => o.tikla("openMissions"), o => o.tikla("closeMissions")],
  ["Turnuva", o => o.tikla("openTournament"), o => o.el("tournamentDialog").close()],
  ["Dil", o => o.tikla("languageToggle"), o => o.el("languageDialog").close()],
  ["Dükkân", o => o.tikla("openShop"), o => o.el("shop").close()],
  ["Maç", o => o.tikla("openMatch"), o => o.tikla("closeMatch")],
  ["Frikik", o => o.tikla("openFree"), o => o.el("freeDialog").close()],
  ["Korner", o => o.tikla("openCorner"), o => o.el("cornerDialog").close()],
  ["Kutudan çıkan ürün", async o => {
    o.tikla("openShop");
    o.oyun.updateProfile(p => ({...p, gold: 100}));
    o.tikla("showBoxes");
    o.el("shopItems").querySelector("button").click();
    await new Promise(setImmediate);
    assert.ok(o.el("boxReward").open);
  }, o => o.tikla("boxReward")]
];
for (const [ad, acan, kapatan] of PENCERELER) {
  test(`${ad} açıkken ne tuşlar ne kaydırma arkadaki oyuna ulaşır; kapanınca kaydırma yeniden çalışır`, async () => {
    const o = ac();
    o.kutu("field", {genislik: 820, yukseklik: 510});
    await acan(o);
    const once = arka(o);
    for (const tus of OKLAR) { o.tus(tus); assert.equal(arka(o), once, tus); }
    o.tus(" ", "Space");
    assert.equal(arka(o), once, "boşluk");
    const kaydir = () => o.surukle("field", [[410, 440], [470, 200]], 120);
    kaydir();
    assert.equal(arka(o), once, "kaydırma");
    kapatan(o);
    assert.equal(o.w.document.querySelector("dialog[open]"), null);
    o.w.document.activeElement?.blur();
    o.tus("ArrowLeft"); o.tus(" ", "Space"); // top yalnızca parmakla (farede sürükleyerek) atılır: K-035
    assert.equal(arka(o), once);
    kaydir();
    assert.equal(o.oyun.state, "flying");
    assert.deepEqual(o.hatalar, []);
  });
}

// --- P1-6 ---
test("Görevler listeye odaklanarak açılır; ödül alınca odak pencerede kalır", () => {
  const o = ac({kayit: {gold: 0, missionGoals: 60}}), odak = () => o.w.document.activeElement?.id;
  o.tikla("openMissions");
  assert.equal(odak(), "missionRows");
  const pencere = o.w.document.querySelector("dialog[open]");
  assert.equal(pencere.getAttribute("aria-labelledby"), "missionTitle");
  const dugme = [...pencere.querySelectorAll("#missionRows button")].find(d => !d.disabled);
  dugme.focus();
  dugme.click();
  assert.ok(o.oyun.profile.gold > 0);
  assert.equal(odak(), "missionRows");
  // Ödül dışında bir yenileme odağı "Kapat" düğmesinden çekmez
  o.el("closeMissions").focus();
  o.oyun.updateProfile(p => ({...p, gold: p.gold + 1}));
  assert.equal(odak(), "closeMissions");
});

// --- P1-4 ---
const robotAt = (zar, yon) => {
  const o = ac({spiker: true});
  o.tikla("openMatch");
  o.rastgele(sirayla(0.5));
  o.tikla("matchKick");
  asama(o, "defend");
  o.rastgele(sirayla(...zar));
  yonSec(o, yon);
  asama(o, "robotResult");
  o.ilerlet(200);
  const spiker = o.sesler.at(-1).metin;
  return [o.oyun.matchState.status, o.oyun.matchState.robotGoals, spiker];
};
test("Robotun şutunda yazı, skor ve spiker topun gittiği yerle aynı", () => {
  // Zar: robotun yönü (0: sol), isabet (0,88'in altı isabetli), kurtarma (0,88'in altı kurtarır)
  const kurtaris = robotAt([0, 0.1, 0.1], "Sol")[2];
  assert.deepEqual(robotAt([0, 0.1, 0.1], "Sol").slice(0, 2), ["Kurtardın!", 0]);
  assert.deepEqual(robotAt([0, 0.1, 0.95], "Sol").slice(0, 2), ["Robot gol attı!", 1]);
  assert.deepEqual(robotAt([0, 0.1], "Sağ").slice(0, 2), ["Robot gol attı!", 1]);
  for (const [zar, yon] of [[[0, 0.95, 0.1], "Sol"], [[0, 0.95, 0.95], "Sol"], [[0, 0.95], "Sağ"]]) {
    const [yazi, gol, spiker] = robotAt(zar, yon);
    assert.deepEqual([yazi, gol], ["Robotun şutu dışarı gitti!", 0], `${zar} ${yon}`);
    assert.notEqual(spiker, kurtaris);
  }
});

test("Maçta oyuncunun direkten dönen şutu direk olarak yazılır ve söylenir", () => {
  const o = ac({spiker: true});
  o.tikla("openMatch");
  o.oyun.matchState.aim = {x: 226, y: 200};
  o.rastgele(sirayla(0.5));
  o.tikla("matchKick");
  asama(o, "playerResult");
  assert.deepEqual([o.oyun.matchState.status, o.oyun.matchState.playerGoals], ["Direkten döndü!", 0]);
  o.ilerlet(200);
  assert.match(o.sesler.at(-1).metin, /direk/i);
});

// --- Frikik: P1-2, P2-5, P2-6 ---
function frikik(o, {x, y}, zar, herKare) {
  Object.assign(o.oyun.freeAim, {x, y});
  o.rastgele(sirayla(zar));
  o.tikla("freeKick");
  o.bekle("frikik", () => { herKare?.(); return !o.el("freeOutcome").hidden; });
}
for (const rafGecikmesi of [0, 3000, -3000]) {
  test(`Frikik topu oyunun kendi saatiyle uçar; kare zamanı ${rafGecikmesi} ms kayık`, () => {
    const o = ac({rafGecikmesi});
    o.ilerlet(3100);
    o.tikla("openFree");
    const basla = o.saat(), beklenen = o.oyun.makeShot({x: 560, y: 200}, 68, 410, 0, 0.5).duration * 1000;
    frikik(o, {x: 560, y: 200}, 0.5);
    const sure = o.saat() - basla;
    assert.ok(sure > beklenen - 25 && sure < beklenen + 75, `${sure} ms`);
  });
}

test("Frikikte sonuç tek yerde yazar ve 2,5 saniye kalır", () => {
  for (const [nokta, zar] of [[{x: 560, y: 200}, 0.5], [{x: 410, y: 150}, 0.1], [{x: 410, y: 270}, 0.5], [{x: 594, y: 200}, 0.5], [{x: 640, y: 200}, 0.5]]) {
    const o = ac();
    o.tikla("openFree");
    o.cizim.yazilar.clear();
    frikik(o, nokta, zar);
    o.ilerlet(2300);
    assert.equal(o.el("freeOutcome").hidden, false);
    assert.equal(o.oyun.freeScore.busy, true);
    // Tuvalde yalnızca barajın ve şutörün forma numaraları yazar
    assert.deepEqual([...o.cizim.yazilar].filter(m => !/^\d+$/.test(m)), []);
    o.ilerlet(300);
    assert.equal(o.el("freeOutcome").hidden, true);
    assert.equal(o.oyun.freeScore.busy, false);
  }
});

test("Frikikte top havadayken yapılan kaydırma o şutu değiştirmez, yenisini de atmaz", () => {
  const yol = kaydir => {
    const o = ac();
    o.kutu("freeField", {genislik: 820, yukseklik: 510});
    o.tikla("openFree");
    o.cizim.konumlar.length = 0;
    let kare = 0;
    frikik(o, {x: 560, y: 200}, 0.5, () => { if (++kare === 8 && kaydir) o.surukle("freeField", [[410, 440], [380, 300], [350, 200]]); });
    o.ilerlet(500);
    assert.equal(o.oyun.freeScore.shots, 1);
    return JSON.stringify(o.cizim.konumlar);
  };
  assert.equal(yol(true), yol(false));
});

test("Frikik penceresi maçla aynı düzendedir: skor, son şutun gücü, şut kutuları ve sonda tekrar oyna", () => {
  const o = ac();
  o.tikla("openFree");
  const parcalar = id => [".play-top .match-head", ".play-top .match-scoreboard", ".play-field canvas", ".play-side .match-status", ".play-side .power-read", ".play-side .match-bottom button"].map(s => !!o.el(id).querySelector(s));
  assert.deepEqual(parcalar("freeDialog"), parcalar("matchDialog"));
  assert.ok(parcalar("freeDialog").every(Boolean));
  assert.equal(o.el("freeRestart").hidden, true);
  for (let i = 0; i < 5; i++) { frikik(o, i % 2 ? {x: 640, y: 200} : {x: 560, y: 200}, 0.5); o.bekle("sıradaki", () => !o.oyun.freeScore.busy); }
  assert.deepEqual([o.el("freeGoals").textContent, o.el("freeLeft").textContent, o.el("freeAttempts").textContent, o.el("freeRestart").hidden], ["3", "0", "✓×✓×✓", false]);
  assert.match(o.el("freeStatus").textContent, /Seri bitti! 3 gol attın/);
  o.tikla("freeRestart");
  assert.deepEqual([o.el("freeGoals").textContent, o.el("freeLeft").textContent, o.el("freeRestart").hidden, o.el("freePowerText").textContent], ["0", "5", true, "—"]);
  assert.deepEqual(o.hatalar, []);
});

test("Üst sırada önce üç oyun modu, sonra araçlar gelir; hepsi eski işini yapar (P2-9, K-028)", () => {
  const o = ac();
  const dugmeler = [...o.w.document.querySelectorAll(".mast-actions button")].filter(b => !b.hidden);
  assert.deepEqual(dugmeler.map(b => b.id), ["openMatch", "openTournament", "openFree", "openMissions", "openShop", "soundToggle", "languageToggle"]);
  assert.deepEqual(dugmeler.filter(b => !b.classList.contains("tool")).map(b => b.id), ["openMatch", "openTournament", "openFree"]);
  assert.ok(o.el("openCorner").hidden);
  for (const b of dugmeler) assert.ok((b.getAttribute("aria-label") ?? b.textContent).trim(), b.id + " adsız");
  assert.deepEqual(o.hatalar, []);
});
