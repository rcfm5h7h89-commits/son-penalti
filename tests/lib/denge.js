"use strict";

// Sabit tohumlu denge simülasyonu. Şut hesabı oyunun kendi makeShot işlevidir.

const {ac} = require("./oyun");
const {rastgele} = require("./rastgele");

const TOHUM = 20261226;
const NOKTALAR = {
  "orta": {x: 410, y: 195},
  "sol alt": {x: 260, y: 265},
  "sağ alt": {x: 560, y: 265},
  "sol üst": {x: 260, y: 140},
  "sağ üst": {x: 560, y: 140}
};
// Noktalar kale ortasına (410) göre simetriktir: 260 ↔ 560.

// Oranın %95 güven payı (yüzde puan). Oran 0 veya 1 iken üst sınır yaklaşık 3/n'dir.
function pay(oran, n) {
  if (oran === 0 || oran === 1) return 300 / n;
  return 196 * Math.sqrt(oran * (1 - oran) / n);
}

// Ana oyunda kaleci bu dağılımla kayıyor (keeperAt): 410 + sin(zaman) × 67.
const kaleciRastgeleAnda = r => 410 + Math.sin(r() * 2 * Math.PI) * 67;

function golOrani(makeShot, nokta, guc, {n = 40000, tohum = TOHUM, kaleci = kaleciRastgeleAnda, turlar = 5} = {}) {
  const r = rastgele(tohum);
  let gol = 0;
  for (let i = 0; i < n; i++) {
    if (makeShot(nokta, guc, kaleci(r), i % turlar, r(), true).outcome === "goal") gol++;
  }
  return {oran: gol / n, pay: pay(gol / n, n), n};
}

// Robot kuralları defendMatch ile aynı: %88 isabet, üç yönden biri, doğru yönde %88 kurtarış.
// Oyuncunun kurtarış yönü rastgele kabul edilir.
function macOranlari(makeShot, nokta, guc, {n = 200000, tohum = TOHUM} = {}) {
  const r = rastgele(tohum);
  let galibiyet = 0, beraberlik = 0;
  for (let i = 0; i < n; i++) {
    let sen = 0, robot = 0;
    for (let tur = 0; tur < 3; tur++) {
      if (makeShot(nokta, guc, 410, tur, r(), true).outcome === "goal") sen++;
      const isabet = r() < 0.88, dogruYon = r() < 1 / 3, kurtaris = r() < 0.88;
      if (isabet && !(dogruYon && kurtaris)) robot++;
    }
    if (sen > robot) galibiyet++;
    else if (sen === robot) beraberlik++;
  }
  const g = galibiyet / n, b = beraberlik / n;
  // Turnuvada berabere biten tur tekrar oynanır.
  return {galibiyet: g, beraberlik: b, maglubiyet: (n - galibiyet - beraberlik) / n, turnuva: (g / (1 - b)) ** 3, pay: pay(g, n), n};
}

// Kalenin içindeki sabit nokta ve güçler arasında oyuncunun en çok işine yarayan birleşim.
function enIyiBirlesim(makeShot, {kaleci = kaleciRastgeleAnda, turlar = 5, n = 4000} = {}) {
  let en = {oran: -1};
  for (let x = 240; x <= 580; x += 10) for (let y = 130; y <= 270; y += 20) for (let guc = 35; guc <= 100; guc += 5) {
    const s = golOrani(makeShot, {x, y}, guc, {n, kaleci, turlar});
    if (s.oran > en.oran) en = {...s, x, y, guc};
  }
  return en;
}

const sutHesabi = () => ac().oyun.makeShot;

module.exports = {TOHUM, NOKTALAR, golOrani, macOranlari, enIyiBirlesim, sutHesabi, pay};
