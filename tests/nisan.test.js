"use strict";

// Dokunma → nişan eşlemesi, ana saha ve maç sahası için aynı durumlarla.
// Burada yalnızca hesap sınanır: jsdom gerçek yerleşim yapmaz, kutular elle verilir.
// Gerçek tarayıcı motorlarındaki kontrol: tarayici/nisan.js.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac} = require("./lib/oyun");

const EN = 820, BOY = 510; // oyunun mantıksal koordinatları
const HEDEFLER = [[240, 130], [580, 130], [410, 195], [240, 270], [580, 270]];

const DURUMLAR = [
  {ad: "tam oran, 1:1", genislik: 820, yukseklik: 510},
  {ad: "tam oran, yarı boyut", genislik: 410, yukseklik: 255},
  {ad: "tam oran, 2 kat CSS boyutu", genislik: 1640, yukseklik: 1020},
  {ad: "tam oran, kaymış kutu", genislik: 410, yukseklik: 255, sol: 37.5, ust: 212.25},
  {ad: "tam oran, yoğun ekran (dpr 3)", genislik: 410, yukseklik: 255, dpr: 3},
  {ad: "yatay boşluk, masaüstü", genislik: 848, yukseklik: 440},
  {ad: "yatay boşluk, kaymış kutu", genislik: 848, yukseklik: 440, sol: 146, ust: 142.5},
  {ad: "yatay boşluk, dar telefon", genislik: 372, yukseklik: 220},
  {ad: "yatay boşluk, yoğun ekran (dpr 3)", genislik: 848, yukseklik: 440, dpr: 3},
  {ad: "kenarlık ve dolgu", genislik: 500, yukseklik: 300, sol: 20, ust: 30, kenarlik: 6, dolgu: 9},
  {ad: "dikey boşluk, uzun kutu", genislik: 400, yukseklik: 500},
  {ad: "dikey boşluk, kaymış kutu", genislik: 400, yukseklik: 500, sol: 12, ust: 80}
];

const SAHALAR = {
  ana: {ad: "ana saha", tuval: "field", hazirla: () => {}, oku: o => o.oyun.aim,
    hazirMi: o => o.oyun.state === "ready", tasma: {x: 32, y: 52}},
  mac: {ad: "maç sahası", tuval: "matchField", hazirla: o => o.tikla("openMatch"), oku: o => o.oyun.matchState.aim,
    hazirMi: o => o.oyun.matchState.phase === "player", tasma: {x: 25, y: 40}}
};

// object-fit:contain: görüntü oranını koruyarak kenarlık ve dolgunun içine sığar ve ortalanır.
function ekran(d, x, y) {
  const pay = (d.kenarlik ?? 0) + (d.dolgu ?? 0);
  const en = d.genislik - 2 * pay, boy = d.yukseklik - 2 * pay;
  const olcek = Math.min(en / EN, boy / BOY);
  return [(d.sol ?? 0) + pay + (en - EN * olcek) / 2 + x * olcek, (d.ust ?? 0) + pay + (boy - BOY * olcek) / 2 + y * olcek];
}

function hazirla(saha, d) {
  const o = ac({dpr: d.dpr ?? 1});
  saha.hazirla(o);
  o.kutu(saha.tuval, d);
  if (d.kenarlik) o.el(saha.tuval).style.border = d.kenarlik + "px solid red";
  if (d.dolgu) o.el(saha.tuval).style.padding = d.dolgu + "px";
  return o;
}

function enBuyukSapma(saha, d) {
  const o = hazirla(saha, d);
  let en = 0;
  for (const [x, y] of HEDEFLER) {
    // Önce uzak bir noktaya al; dokunuş hiç işlenmezse sapma gizlenmesin.
    const nisan = saha.oku(o);
    nisan.x = 0; nisan.y = 0;
    o.dokun(saha.tuval, ...ekran(d, x, y));
    const p = saha.oku(o);
    en = Math.max(en, Math.hypot(p.x - x, p.y - y));
  }
  return en;
}

for (const saha of Object.values(SAHALAR)) {
  for (const d of DURUMLAR) {
    test(`Nişan: ${saha.ad}, ${d.ad} (${d.genislik}×${d.yukseklik}): sapma en fazla 2 px`, () => {
      const s = enBuyukSapma(saha, d);
      assert.ok(s <= 2, `sapma ${s.toFixed(1)} px`);
    });
  }

  const genis = {genislik: 848, yukseklik: 440, sol: 100, ust: 50}, uzun = {genislik: 400, yukseklik: 500};

  test(`Nişan: ${saha.ad}, tuvalin piksel çözünürlüğü eşlemeyi değiştirmez`, () => {
    const o = hazirla(saha, genis);
    o.el(saha.tuval).width = 1640;
    o.el(saha.tuval).height = 1020;
    o.dokun(saha.tuval, ...ekran(genis, 520, 150));
    const p = saha.oku(o);
    assert.ok(Math.hypot(p.x - 520, p.y - 150) <= 2, `(${p.x.toFixed(0)}, ${p.y.toFixed(0)})`);
  });

  test(`Boş alan: ${saha.ad}, görüntünün dışına dokunmak nişanı değiştirmez ve şut başlatmaz`, () => {
    // [kutu, tuval içinde ama görüntü dışında kalan nokta, oradan yukarı kaydırma]
    for (const [d, x, y] of [[genis, 110, 100], [genis, 940, 470], [uzun, 200, 20], [uzun, 200, 495]]) {
      const o = hazirla(saha, d);
      const once = {...saha.oku(o)};
      o.surukle(saha.tuval, [[x, y], [x, y - 60], [x, y - 120]]);
      const p = saha.oku(o);
      assert.deepEqual([p.x, p.y], [once.x, once.y], `(${x}, ${y})`);
      assert.equal(saha.hazirMi(o), true);
    }
  });

  test(`Boş alan: ${saha.ad}, sahada başlayan sürükleme dışarı taşınca nişan sınırda kalır`, () => {
    const o = hazirla(saha, genis);
    o.surukle(saha.tuval, [ekran(genis, 500, 200), ekran(genis, 5000, -5000)]);
    const p = saha.oku(o), {goal} = o.oyun;
    assert.deepEqual([p.x, p.y], [goal.right + saha.tasma.x, goal.top - saha.tasma.y]);
  });

  test(`Kaydırma: ${saha.ad}, toptan yukarı kaydırmak boşluklu kutuda da şut atar`, () => {
    for (const d of [genis, uzun]) {
      const o = hazirla(saha, d);
      o.surukle(saha.tuval, [ekran(d, 410, 435), ekran(d, 440, 380), ekran(d, 470, 300)]);
      assert.equal(saha.hazirMi(o), false, `${d.genislik}×${d.yukseklik}: şut atılmadı`);
      const p = saha.oku(o); // yatay hareketin 1,55 katı, dikeyin 0,55 katı
      assert.ok(Math.hypot(p.x - (410 + 60 * 1.55), p.y - (267 - 135 * 0.55)) <= 2, `(${p.x.toFixed(0)}, ${p.y.toFixed(0)})`);
    }
  });
}
