"use strict";

// Sabit tohumlu denge simülasyonu.
//
// Gerçek olan: şut hesabı (makeShot), kale ölçüleri, nişan ve güç sınırları oyundan okunur.
// Model olan:
//   - Ana oyunda kalecinin yeri: keeperAt'in salınımı (410 ± 67 px), şut anı salınımda düzgün dağılır.
//     Yani "zamanlama yapmayan oyuncu". K-007'deki temsilî dağılım budur.
//   - Maçta kaleci hep ortadan başlar; bu gerçek davranıştır (fireMatch).
//   - Robotun şutu: robotSutu, defendMatch'in kurallarını ve rastgele sayı sırasını izler.
//     denge.test.js bunu gerçek maç akışıyla şut şut karşılaştırır; oyun değişirse test düşer.
//   - Oyuncunun kurtarış yönü rastgele kabul edilir.

const {ac} = require("./oyun");
const {rastgele} = require("./rastgele");

const TOHUM = 20261226;
const DOGRULAMA_TOHUMU = 987654321; // taramadan bağımsız ikinci örneklem
const YONLER = ["Sol", "Orta", "Sağ"];
const NOKTALAR = {
  "orta": {x: 410, y: 195},
  "sol alt": {x: 260, y: 265},
  "sağ alt": {x: 560, y: 265},
  "sol üst": {x: 260, y: 140},
  "sağ üst": {x: 560, y: 140}
};
// Noktalar kale ortasına (410) göre simetriktir: 260 ↔ 560.

// Şut hesabının kural değiştirdiği güçler ve komşuları; aralardaki değerler 5'er adımla.
const GUC_ESIKLERI = [32, 33, 34, 92, 93, 94];

// Oranın %95 güven payı (yüzde puan). Oran 0 veya 1 iken üst sınır yaklaşık 3/n'dir.
function pay(oran, n) {
  if (oran === 0 || oran === 1) return 300 / n;
  return 196 * Math.sqrt(oran * (1 - oran) / n);
}

const DAGILIM = {
  ana: {kaleci: r => 410 + Math.sin(r() * 2 * Math.PI) * 67, turlar: 5},
  mac: {kaleci: () => 410, turlar: 3}
};

function golOrani(makeShot, nokta, guc, {n = 40000, tohum = TOHUM, kaleci = DAGILIM.ana.kaleci, turlar = 5} = {}) {
  const r = rastgele(tohum);
  let gol = 0;
  for (let i = 0; i < n; i++) {
    if (makeShot(nokta, guc, kaleci(r), i % turlar, r(), true).outcome === "goal") gol++;
  }
  return {oran: gol / n, pay: pay(gol / n, n), n};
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

// Oyuncunun en çok işine yarayan sabit nokta ve gücü arar.
// Bu bir örneklem taramasıdır (ızgara üzerinde); bütün birleşimlerin kanıtı değildir.
// İlk aşama kaba adayları seçer, ikinci aşama onları bağımsız ve büyük örneklemle doğrular.
function enIyiBirlesim(makeShot, sinir, dagilim, {adimX = 8, adimY = 2, n = 120, aday = 5, nDogrulama = 100000} = {}) {
  const gucler = new Set(GUC_ESIKLERI);
  for (let g = sinir.gucEnAz; g <= sinir.gucEnCok; g += 5) gucler.add(g);
  gucler.add(sinir.gucEnCok);
  let enler = [], denenen = 0;
  for (let x = sinir.sol; x <= sinir.sag; x += adimX) for (let y = sinir.ust; y <= sinir.alt; y += adimY) for (const guc of gucler) {
    denenen++;
    const {oran} = golOrani(makeShot, {x, y}, guc, {n, ...dagilim});
    if (enler.length < aday || oran > enler.at(-1).oran) {
      enler.push({x, y, guc, oran});
      enler = enler.sort((a, b) => b.oran - a.oran).slice(0, aday);
    }
  }
  const dogrulanan = enler.map(({x, y, guc}) => ({x, y, guc,
    ...golOrani(makeShot, {x, y}, guc, {n: nDogrulama, tohum: DOGRULAMA_TOHUMU, ...dagilim})}));
  return {...dogrulanan.sort((a, b) => b.oran - a.oran)[0], denenen};
}

// defendMatch ile aynı kurallar ve aynı rastgele sayı sırası.
function robotSutu(r, yon) {
  const robotYonu = YONLER[Math.floor(r() * 3)];
  const isabet = r() < 0.88;
  const kurtaris = yon === robotYonu && r() < 0.88;
  return isabet && !kurtaris;
}

function macModeli(makeShot, nokta, guc, r, yonler) {
  let sen = 0, robot = 0;
  for (let tur = 0; tur < 3; tur++) {
    if (makeShot(nokta, guc, 410, tur, r(), true).outcome === "goal") sen++;
    if (robotSutu(r, yonler[tur])) robot++;
  }
  return {sen, robot};
}

function macOranlari(makeShot, nokta, guc, {n = 200000, tohum = TOHUM} = {}) {
  const r = rastgele(tohum), yon = rastgele(tohum + 1);
  let galibiyet = 0, beraberlik = 0;
  for (let i = 0; i < n; i++) {
    const s = macModeli(makeShot, nokta, guc, r, [0, 1, 2].map(() => YONLER[Math.floor(yon() * 3)]));
    if (s.sen > s.robot) galibiyet++;
    else if (s.sen === s.robot) beraberlik++;
  }
  const g = galibiyet / n, b = beraberlik / n;
  return {galibiyet: g, beraberlik: b, maglubiyet: (n - galibiyet - beraberlik) / n, turnuva: turnuvaOlasiligi(g, b), pay: pay(g, n), n};
}

// Üç tur; beraberlikte aynı tur tekrar oynanır, mağlubiyet eler. Turlar birbirinden bağımsızdır.
// Bir turu geçme olasılığı g + b·g + b²·g + … = g / (1 − b).
const turnuvaOlasiligi = (g, b) => (g / (1 - b)) ** 3;

module.exports = {TOHUM, YONLER, NOKTALAR, DAGILIM, golOrani, sinirlar, enIyiBirlesim, robotSutu, macModeli, macOranlari,
  turnuvaOlasiligi, pay, sutHesabi: () => ac().oyun.makeShot};
