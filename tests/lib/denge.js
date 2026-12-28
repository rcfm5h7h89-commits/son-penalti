"use strict";

// Sabit tohumlu denge simülasyonu.
//
// Gerçek olan: topun sapması (scatter), şut hesabı (makeShot), kalecinin salınımı, kale ölçüleri,
// nişan ve güç sınırları oyunun kendisidir.
// Model olan:
//   - Ana oyunda şut anı, salınımda düzgün dağılır. Yani "zamanlama yapmayan oyuncu"; K-007'deki
//     temsilî dağılım budur. Zamanlayan oyuncu ayrıca ölçülür (zamanliGolOrani).
//   - Maçta kaleci hep ortadan başlar; bu gerçek davranıştır (fireMatch).
//   - Robotun şutu (robotSutu) ve frikik (frikikSonuc), oyundaki kuralları ve rastgele sayı sırasını izler.
//     denge.test.js ikisini de gerçek akışla şut şut karşılaştırır; oyun değişirse test düşer.
//   - Oyuncunun kurtarış yönü rastgele kabul edilir.

const {ac} = require("./oyun");
const {rastgele} = require("./rastgele");

const TOHUM = 20261226;
const DOGRULAMA_TOHUMU = 987654321; // taramadan bağımsız ikinci örneklem
const YONLER = ["Sol", "Orta", "Sağ"];
const NOKTALAR = {
  "orta": {x: 410, y: 195},
  "sol kenar": {x: 290, y: 200},
  "sağ kenar": {x: 530, y: 200},
  "sol alt": {x: 260, y: 265},
  "sağ alt": {x: 560, y: 265},
  "sol üst": {x: 260, y: 140},
  "sağ üst": {x: 560, y: 140}
};
// Noktalar kale ortasına (410) göre simetriktir: 260 ↔ 560.

// Şut hesabının kural değiştirdiği güçler ve komşuları; aralardaki değerler 5'er adımla.
const GUC_ESIKLERI = [32, 33, 34, 67, 68, 69, 92, 93, 94];

// Oranın %95 güven payı (yüzde puan). Oran 0 veya 1 iken üst sınır yaklaşık 3/n'dir.
function pay(oran, n) {
  if (oran === 0 || oran === 1) return 300 / n;
  return 196 * Math.sqrt(oran * (1 - oran) / n);
}

// Oyunun kendi işlevleri. Math.random yerine verilen üreteç kullanılır.
function sutHesabi() {
  const o = ac(), {scatter, makeShot, keeperAt} = o.oyun;
  return {
    keeperAt, makeShot, hitsFrame: o.oyun.hitsFrame, kurallar: o.oyun.keeperRules, kale: o.oyun.goal,
    sapma: o.oyun.scatterRadius, varis: o.oyun.landingPoint,
    // Oyundaki sıra: önce sapma (2 sayı), sonra kaleci (1 sayı).
    sut(nokta, guc, kaleci, tur, r) {
      o.rastgele(r);
      return makeShot(scatter(nokta, guc), guc, kaleci, tur, r());
    }
  };
}

const PERIYOT = 2 * Math.PI / 2.4; // keeperAt'in salınım süresi, saniye
const DAGILIM = {
  ana: {ad: "ana oyunda", kaleci: (r, h) => h.keeperAt(r() * PERIYOT), turlar: 5},
  mac: {ad: "maçta", kaleci: () => 410, turlar: 3}
};

function golOrani(h, nokta, guc, {n = 40000, tohum = TOHUM, kaleci = DAGILIM.ana.kaleci, turlar = 5} = {}) {
  const r = rastgele(tohum);
  let gol = 0;
  for (let i = 0; i < n; i++) if (h.sut(nokta, guc, kaleci(r, h), i % turlar, r).outcome === "goal") gol++;
  return {oran: gol / n, pay: pay(gol / n, n), n};
}

// Kaleci en soldayken sağa atan oyuncu; en iyi andan en fazla ±hata saniye sapar.
function zamanliGolOrani(h, nokta, guc, hata, {n = 40000, tohum = TOHUM} = {}) {
  const enSol = 0.75 * PERIYOT;
  return golOrani(h, nokta, guc, {n, tohum, kaleci: r => h.keeperAt(enSol + (r() * 2 - 1) * hata)});
}

// Nişanın gidebildiği en uç noktalar ve gücün sınırları, oyunun kendisinden.
function sinirlar() {
  const o = ac();
  o.oyun.target(-1e9, -1e9);
  const sol = o.oyun.aim.x, ust = o.oyun.aim.y;
  o.oyun.target(1e9, 1e9);
  const guc = o.el("power");
  return {sol, ust, sag: o.oyun.aim.x, alt: o.oyun.aim.y, gucEnAz: Number(guc.min), gucEnCok: Number(guc.max), goal: {...o.oyun.goal}};
}

// İki ucu da içeren dizi; son adım kısa kalsa bile tam sınır değeri eklenir.
function aralik(bas, son, adim) {
  const d = [];
  for (let v = bas; v < son; v += adim) d.push(v);
  return [...d, son];
}

// Oyuncunun en çok işine yarayan sabit nokta ve gücü arar.
// Bu bir örneklem taramasıdır (ızgara üzerinde); bütün birleşimlerin kanıtı değildir.
// Kaba tarama aday seçer; adaylar her aşamada yeni tohumla ve daha çok şutla yeniden ölçülür.
// Böylece sınıra yakın görünen birleşimler şansla geçmiş veya elenmiş olmaz.
function enIyiBirlesim(h, sinir, dagilim, {adimX = 8, adimY = 3, n = 100} = {}) {
  const gucler = [...new Set([...aralik(sinir.gucEnAz, sinir.gucEnCok, 5), ...GUC_ESIKLERI])];
  let adaylar = [];
  for (const x of aralik(sinir.sol, sinir.sag, adimX)) for (const y of aralik(sinir.ust, sinir.alt, adimY)) for (const guc of gucler) {
    adaylar.push({x, y, guc, oran: golOrani(h, {x, y}, guc, {n, ...dagilim}).oran});
  }
  const denenen = adaylar.length;
  [[400, 2000], [25, 100000]].forEach(([kac, n2], i) => {
    adaylar = adaylar.sort((a, b) => b.oran - a.oran).slice(0, kac)
      .map(({x, y, guc}) => ({x, y, guc, ...golOrani(h, {x, y}, guc, {n: n2, tohum: DOGRULAMA_TOHUMU + i, ...dagilim})}));
  });
  return {...adaylar.sort((a, b) => b.oran - a.oran)[0], denenen};
}

// defendMatch ile aynı kurallar ve aynı rastgele sayı sırası.
function robotSutu(r, yon) {
  const robotYonu = YONLER[Math.floor(r() * 3)];
  const isabet = r() < 0.88;
  const kurtaris = yon === robotYonu && r() < 0.88;
  return isabet && !kurtaris;
}

// sutlar: oyundaki günlük gibi sırayla sen, robot, sen… (true = gol)
function macModeli(h, nokta, guc, r, yonler) {
  let sen = 0, robot = 0;
  const sutlar = [];
  for (let tur = 0; tur < 3; tur++) {
    const gol = h.sut(nokta, guc, 410, tur, r).outcome === "goal", yedim = robotSutu(r, yonler[tur]);
    sen += gol; robot += yedim;
    sutlar.push(gol, yedim);
  }
  return {sen, robot, sutlar};
}

function macOranlari(h, nokta, guc, {n = 200000, tohum = TOHUM} = {}) {
  const r = rastgele(tohum), yon = rastgele(tohum + 1);
  let galibiyet = 0, beraberlik = 0;
  for (let i = 0; i < n; i++) {
    const s = macModeli(h, nokta, guc, r, [0, 1, 2].map(() => YONLER[Math.floor(yon() * 3)]));
    if (s.sen > s.robot) galibiyet++;
    else if (s.sen === s.robot) beraberlik++;
  }
  const g = galibiyet / n, b = beraberlik / n;
  return {galibiyet: g, beraberlik: b, maglubiyet: (n - galibiyet - beraberlik) / n, turnuva: turnuvaOlasiligi(g, b), pay: pay(g, n), n};
}

// Üç tur; beraberlikte aynı tur tekrar oynanır, mağlubiyet eler. Turlar birbirinden bağımsızdır.
// Bir turu geçme olasılığı g + b·g + b²·g + … = g / (1 − b).
const turnuvaOlasiligi = (g, b) => (g / (1 - b)) ** 3;

// Tur tur oynanan turnuva. Beraberlik en fazla enFazlaTekrar kez tekrarlanır, sonra hata verir.
function turnuvaOyna(h, nokta, guc, r, yon, enFazlaTekrar = 200) {
  for (let tur = 0; tur < 3; tur++) {
    for (let tekrar = 0; ; tekrar++) {
      if (tekrar === enFazlaTekrar) throw new Error(`tur ${tur + 1} ${enFazlaTekrar} beraberlikte bitmedi`);
      const s = macModeli(h, nokta, guc, r, [0, 1, 2].map(() => YONLER[Math.floor(yon() * 3)]));
      if (s.sen < s.robot) return false;
      if (s.sen > s.robot) break;
    }
  }
  return true;
}

// freeKick düğmesiyle aynı kurallar ve aynı rastgele sayı sırası: sapma (2), kaleci (1), barajdan sekme yönü (1).
const barajda = ({x, y}) => y > 225 && x > 322 && x < 488;
function frikikSonuc(h, nokta, guc, sut, r) {
  const s = h.sut(nokta, guc, 410, sut, r);
  r();
  return barajda(s.ends) ? "wall" : s.outcome;
}
// 7c'den önceki kural (K-027): düşük güç daha çok sapardı. Yalnızca önce/sonra ölçümü için durur.
function eskiFrikikSonuc(h, nokta, guc, sut, r, goal = h.kale) {
  const x = nokta.x + (r() - 0.5) * (105 - guc) * 1.05, y = nokta.y + (r() - 0.5) * (105 - guc) * 0.72;
  const kurtardi = h.makeShot({x, y}, Math.min(93, Math.max(33, guc)), 410, sut, r()).outcome === "save";
  r();
  if (barajda({x, y})) return "wall";
  if (h.hitsFrame(x, y)) return "post";
  const icerde = x > goal.left + 12 && x < goal.right - 12 && y > goal.top + 10 && y < goal.bottom - 10;
  return icerde && !kurtardi ? "goal" : kurtardi ? "save" : "miss";
}
// sec(r) her şutta {nokta, guc} verir. Sonuç: oran nesnesi (gol, kurtarış, baraj, direk, dışarı).
function frikikDagilimi(h, kural, sec, {n = 200000, tohum = TOHUM} = {}) {
  const r = rastgele(tohum), secim = rastgele(tohum + 1), say = {goal: 0, save: 0, wall: 0, post: 0, miss: 0};
  for (let i = 0; i < n; i++) { const {nokta, guc} = sec(secim); say[kural(h, nokta, guc, i % 5, r)]++; }
  return Object.fromEntries(Object.entries(say).map(([ad, k]) => [ad, k / n]));
}
function frikikOrani(h, nokta, guc, {n = 40000, tohum = TOHUM} = {}) {
  const r = rastgele(tohum);
  let gol = 0;
  for (let i = 0; i < n; i++) if (frikikSonuc(h, nokta, guc, i % 5, r) === "goal") gol++;
  return {oran: gol / n, pay: pay(gol / n, n), n};
}

module.exports = {TOHUM, YONLER, NOKTALAR, DAGILIM, aralik, golOrani, zamanliGolOrani, sinirlar, enIyiBirlesim, robotSutu, macModeli, macOranlari,
  turnuvaOlasiligi, turnuvaOyna, barajda, frikikSonuc, eskiFrikikSonuc, frikikDagilimi, frikikOrani, pay, sutHesabi};
