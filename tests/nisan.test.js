"use strict";

// Dokunma → nişan eşlemesi, ana saha ve maç sahası için aynı durumlarla.
// Burada yalnızca hesap sınanır: jsdom gerçek yerleşim yapmaz, kutular elle verilir.
// Gerçek tarayıcıda, gerçek boyutlarla kabul testi ayrıca gerekir.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac} = require("./lib/oyun");
const {bilinenHata} = require("./lib/bilinen");

const EN = 820, BOY = 510; // oyunun mantıksal koordinatları
const HEDEFLER = [[240, 130], [580, 130], [410, 195], [240, 270], [580, 270]];

// beklenen: bugünkü en büyük sapma (mantıksal px). Yoksa eşleme doğrudur.
const DURUMLAR = [
  {ad: "tam oran, 1:1", genislik: 820, yukseklik: 510},
  {ad: "tam oran, yarı boyut", genislik: 410, yukseklik: 255},
  {ad: "tam oran, 2 kat CSS boyutu", genislik: 1640, yukseklik: 1020},
  {ad: "tam oran, kaymış kutu", genislik: 410, yukseklik: 255, sol: 37.5, ust: 212.25},
  {ad: "tam oran, yoğun ekran (dpr 3)", genislik: 410, yukseklik: 255, dpr: 3},
  {ad: "yatay boşluk, masaüstü", genislik: 848, yukseklik: 440, ana: 35, mac: 28},
  {ad: "yatay boşluk, kaymış kutu", genislik: 848, yukseklik: 440, sol: 146, ust: 142.5, ana: 35, mac: 28},
  {ad: "yatay boşluk, dar telefon", genislik: 372, yukseklik: 220, ana: 10, mac: 8},
  {ad: "yatay boşluk, yoğun ekran (dpr 3)", genislik: 848, yukseklik: 440, dpr: 3, ana: 35, mac: 28},
  {ad: "dikey boşluk, uzun kutu", genislik: 400, yukseklik: 500, ana: 106, mac: 63},
  {ad: "dikey boşluk, kaymış kutu", genislik: 400, yukseklik: 500, sol: 12, ust: 80, ana: 106, mac: 63}
];

const SAHALAR = {
  ana: {ad: "ana saha", tuval: "field", hazirla: () => {}, oku: o => o.oyun.aim},
  mac: {ad: "maç sahası", tuval: "matchField", hazirla: o => o.tikla("openMatch"), oku: o => o.oyun.matchState.aim}
};

// object-fit:contain: görüntü oranını koruyarak kutuya sığar ve ortalanır.
function enBuyukSapma(saha, d) {
  const o = ac({dpr: d.dpr ?? 1});
  saha.hazirla(o);
  o.kutu(saha.tuval, d);
  const olcek = Math.min(d.genislik / EN, d.yukseklik / BOY);
  const solBosluk = (d.genislik - EN * olcek) / 2, ustBosluk = (d.yukseklik - BOY * olcek) / 2;
  let en = 0;
  for (const [x, y] of HEDEFLER) {
    // Önce bilinen bir noktaya al; dokunuş hiç işlenmezse sapma gizlenmesin.
    const nisan = saha.oku(o);
    nisan.x = 0; nisan.y = 0;
    o.dokun(saha.tuval, (d.sol ?? 0) + solBosluk + x * olcek, (d.ust ?? 0) + ustBosluk + y * olcek);
    const p = saha.oku(o);
    en = Math.max(en, Math.hypot(p.x - x, p.y - y));
  }
  return en;
}

for (const [anahtar, saha] of Object.entries(SAHALAR)) for (const d of DURUMLAR) {
  const ad = `${saha.ad}, ${d.ad} (${d.genislik}×${d.yukseklik}): sapma en fazla 2 px`;
  const bugun = d[anahtar];
  if (bugun === undefined) {
    test("Nişan: " + ad, () => {
      const s = enBuyukSapma(saha, d);
      assert.ok(s <= 2, `sapma ${s.toFixed(1)} px`);
    });
  } else {
    bilinenHata("P0-1", ad, {
      kur: () => enBuyukSapma(saha, d),
      hedef: s => ({dogru: s <= 2, gorulen: `sapma ${s.toFixed(0)} px`}),
      beklenen: new RegExp(`^sapma ${bugun} px$`)
    });
  }
}
