"use strict";

// Kaydırma → nişan eşlemesi; ana saha, maç ve frikik için aynı durumlarla (K-035).
// Burada yalnızca hesap sınanır: jsdom gerçek yerleşim yapmaz, kutular elle verilir.
// Gerçek tarayıcı motorlarındaki kontrol: tarayici/nisan.js.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac} = require("./lib/oyun");

const EN = 820, BOY = 510; // oyunun mantıksal koordinatları
const BAS = [410, 440]; // topun üstü
// Nişanı (x, y) yapan kaydırmanın bittiği yer: yatay hareketin 1,55 katı, dikeyin 0,55 katı
const bitis = (x, y) => [BAS[0] + (x - 410) / 1.55, BAS[1] - (267 - y) / 0.55];
const HEDEFLER = [[240, 130], [580, 130], [410, 195], [240, 240], [580, 240]];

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

// suren: parmak kalkmadan ekranda görünen nişan
const SAHALAR = {
  ana: {ad: "ana saha", tuval: "field", hazirla: () => {}, oku: o => o.oyun.aim, suren: o => o.oyun.gesture, hazirMi: o => o.oyun.state === "ready"},
  mac: {ad: "maç sahası", tuval: "matchField", hazirla: o => o.tikla("openMatch"), oku: o => o.oyun.matchState.aim, suren: o => o.oyun.matchSwipe,
    hazirMi: o => o.oyun.matchState.phase === "player"},
  frikik: {ad: "frikik sahası", tuval: "freeField", hazirla: o => o.tikla("openFree"), oku: o => o.oyun.freeAim, suren: o => o.oyun.freeSwipe, hazirMi: o => !o.oyun.freeScore.busy}
};
const TASMA = {x: 32, y: 52};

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
    o.isaret(saha.tuval, "pointerdown", ekran(d, ...BAS));
    o.isaret(saha.tuval, "pointermove", ekran(d, ...bitis(x, y)));
    const p = saha.suren(o).aim;
    en = Math.max(en, Math.hypot(p.x - x, p.y - y));
    o.isaret(saha.tuval, "pointercancel", ekran(d, ...BAS));
    assert.equal(saha.suren(o), null);
  }
  assert.equal(saha.hazirMi(o), true);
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
    o.surukle(saha.tuval, [ekran(genis, ...BAS), ekran(genis, ...bitis(520, 150))]);
    const p = saha.oku(o);
    assert.ok(Math.hypot(p.x - 520, p.y - 150) <= 2, `(${p.x.toFixed(0)}, ${p.y.toFixed(0)})`);
  });

  test(`Boş alan: ${saha.ad}, görüntünün dışında başlayan hareket nişanı değiştirmez ve şut atmaz`, () => {
    for (const [d, x, y] of [[genis, 110, 100], [genis, 940, 470], [uzun, 200, 20], [uzun, 200, 495]]) {
      const o = hazirla(saha, d);
      const once = {...saha.oku(o)};
      o.surukle(saha.tuval, [[x, y], [x, y - 60], [x, y - 120]]);
      assert.deepEqual({...saha.oku(o)}, once, `(${x}, ${y})`);
      assert.equal(saha.hazirMi(o), true);
    }
  });

  test(`Yalnızca dokunmak: ${saha.ad}, kaleye, topa veya çime dokunmak şut atmaz ve nişan göstermez`, () => {
    const o = hazirla(saha, genis), once = {...saha.oku(o)};
    for (const nokta of [[300, 150], [410, 435], [500, 480], [410, 240]]) {
      o.dokun(saha.tuval, ...ekran(genis, ...nokta));
      // Kalenin üstünde başlayan sürükleme de şut değildir
      if (nokta[1] < 300) o.surukle(saha.tuval, [ekran(genis, ...nokta), ekran(genis, nokta[0] + 40, nokta[1] - 120)]);
      assert.equal(saha.hazirMi(o), true, `${nokta}`);
      assert.equal(saha.suren(o), null);
    }
    assert.deepEqual({...saha.oku(o)}, once);
    assert.deepEqual(o.hatalar, []);
  });

  test(`Vazgeçme: ${saha.ad}, topa geri dönüp bırakmak şut atmaz; kısa hareket de şut değildir`, () => {
    const o = hazirla(saha, genis);
    o.surukle(saha.tuval, [ekran(genis, 410, 440), ekran(genis, 480, 260), ekran(genis, 412, 436)], 300);
    assert.equal(saha.hazirMi(o), true);
    o.surukle(saha.tuval, [ekran(genis, 410, 440), ekran(genis, 415, 399)], 100);
    assert.equal(saha.hazirMi(o), true, "41 birim şut değildir");
    o.surukle(saha.tuval, [ekran(genis, 410, 440), ekran(genis, 415, 397)], 100);
    assert.equal(saha.hazirMi(o), false, "43 birim şuttur");
  });

  test(`Sınır: ${saha.ad}, dışarı taşan kaydırmada nişan sınırda kalır`, () => {
    const o = hazirla(saha, genis);
    o.surukle(saha.tuval, [ekran(genis, 500, 440), ekran(genis, 5000, -5000)]);
    const p = saha.oku(o), {goal} = o.oyun;
    assert.deepEqual([p.x, p.y], [goal.right + TASMA.x, goal.top - TASMA.y]);
  });

  test(`İki parmak: ${saha.ad}, ikinci parmak süren hareketi bozmaz`, () => {
    const o = hazirla(saha, genis), t = saha.tuval;
    o.isaret(t, "pointerdown", ekran(genis, ...BAS), 1);
    o.isaret(t, "pointermove", ekran(genis, ...bitis(300, 150)), 1);
    o.isaret(t, "pointerdown", ekran(genis, 560, 460), 2);
    o.isaret(t, "pointermove", ekran(genis, 570, 270), 2);
    o.isaret(t, "pointerup", ekran(genis, 570, 270), 2);
    assert.equal(saha.hazirMi(o), true, "ikinci parmak şut attı");
    assert.ok(Math.hypot(saha.suren(o).aim.x - 300, saha.suren(o).aim.y - 150) <= 2, "ikinci parmak nişanı taşıdı");
    o.isaret(t, "pointerup", ekran(genis, ...bitis(350, 170)), 1);
    assert.equal(saha.hazirMi(o), false, "ilk parmak artık izlenmiyor");
    assert.ok(Math.hypot(saha.oku(o).x - 350, saha.oku(o).y - 170) <= 2);
  });

  for (const son of ["pointercancel", "lostpointercapture"]) {
    test(`Kesilen hareket: ${saha.ad}, ${son} şut atmaz ve sonraki kaydırma çalışır`, () => {
      const o = hazirla(saha, genis), t = saha.tuval;
      o.isaret(t, "pointerdown", ekran(genis, 410, 435));
      o.isaret(t, "pointermove", ekran(genis, 410, 300));
      o.isaret(t, son, ekran(genis, 410, 300));
      o.isaret(t, "pointerup", ekran(genis, 410, 250));
      assert.equal(saha.hazirMi(o), true, "kesilen kaydırma şut attı");
      o.surukle(t, [ekran(genis, ...BAS), ekran(genis, ...bitis(520, 150))]);
      assert.equal(saha.hazirMi(o), false, "sonraki kaydırma işlenmedi");
    });
  }

  test(`Alan yok: ${saha.ad}, tuval görünmezken hareket nişanı bozmaz, şut atmaz`, () => {
    for (const bos of [{genislik: 0, yukseklik: 0}, {genislik: 8, yukseklik: 8, kenarlik: 6}]) {
      const o = hazirla(saha, genis), t = saha.tuval;
      o.isaret(t, "pointerdown", ekran(genis, 410, 435));
      const once = {...saha.oku(o)};
      o.kutu(t, bos);
      if (bos.kenarlik) o.el(t).style.border = "6px solid red";
      o.isaret(t, "pointermove", [3, 3]);
      o.isaret(t, "pointerup", [3, -200]);
      o.dokun(t, 0, 0);
      assert.deepEqual({...saha.oku(o)}, once);
      assert.equal(saha.hazirMi(o), true);
      assert.deepEqual(o.hatalar, []);
    }
  });
}

// --- Güç: kaydırmanın en hızlı anı (K-035) ---
const kaydir = (saha, d, sure, {yol = [[410, 440], [425, 380], [440, 320], [455, 260]], bekle = 0} = {}) => {
  const o = hazirla(saha, d);
  o.isaret(saha.tuval, "pointerdown", ekran(d, ...yol[0]));
  for (const n of yol.slice(1)) { o.dur(sure / (yol.length - 1)); o.isaret(saha.tuval, "pointermove", ekran(d, ...n)); }
  o.dur(bekle);
  o.isaret(saha.tuval, "pointerup", ekran(d, ...yol.at(-1)));
  return o;
};
const DUZ = {genislik: 820, yukseklik: 510};
test("Güç hızdan gelir: aynı yol ne kadar hızlı kaydırılırsa o kadar sert; nişan değişmez", () => {
  const sureler = [1500, 800, 450, 250, 160, 90, 45], gucler = [];
  for (const sure of sureler) {
    const o = kaydir(SAHALAR.ana, DUZ, sure), g = Number(o.el("power").value);
    gucler.push(g);
    assert.equal(o.el("powerText").textContent, "%" + g);
    assert.ok(Math.abs(o.oyun.aim.x - (410 + 45 * 1.55)) < 0.01 && Math.abs(o.oyun.aim.y - (267 - 180 * 0.55)) < 0.01);
  }
  for (let i = 1; i < gucler.length; i++) assert.ok(gucler[i] >= gucler[i - 1] + 5 || gucler[i] === 100, gucler.join());
  assert.ok(gucler[0] < 45 && gucler.at(-1) >= 95, gucler.join());
});
test("Üç mod aynı kaydırmaya aynı nişanı ve gücü verir", () => {
  for (const sure of [600, 200, 80]) {
    const [a, m, f] = Object.values(SAHALAR).map(saha => { const o = kaydir(saha, DUZ, sure); assert.equal(saha.hazirMi(o), false); return JSON.stringify([saha.oku(o), o.el({field: "power", matchField: "matchPower", freeField: "freePower"}[saha.tuval]).value]); });
    assert.equal(m, a); assert.equal(f, a);
  }
});
test("Bırakmadan önce beklemek gücü düşürmez; topa dönmek sıfırlar", () => {
  const hizli = kaydir(SAHALAR.ana, DUZ, 90).el("power").value;
  assert.equal(kaydir(SAHALAR.ana, DUZ, 90, {bekle: 900}).el("power").value, hizli);
  const o = hazirla(SAHALAR.ana, DUZ);
  o.isaret("field", "pointerdown", [410, 440]); o.dur(60); o.isaret("field", "pointermove", [440, 250]);
  const sert = o.oyun.gesture.power;
  o.dur(200); o.isaret("field", "pointermove", [410, 438]);
  assert.equal(o.oyun.gesture.aim, null);
  for (let i = 1; i <= 10; i++) { o.dur(80); o.isaret("field", "pointermove", [410 + i * 3, 438 - i * 18]); }
  assert.ok(o.oyun.gesture.power < sert - 15, `${o.oyun.gesture.power} / ${sert}`);
});
test("Güç eşlemesi düzgün artar, sınırların içinde kalır; tek hızlı olay %100 yapmaz", () => {
  const {swipePower, steadySpeed} = ac().oyun;
  let once = 0;
  for (let v = 0; v < 12; v += 0.02) { const g = swipePower(v); assert.ok(g >= once && g >= 20 && g <= 100); if (v > 0.3) assert.ok(g - once <= 2, `${v}`); once = g; }
  assert.equal(swipePower(steadySpeed), 68);
  // 1 ms arayla gelen iki olay: hız en az 40 ms üstünden ölçülür
  const o = hazirla(SAHALAR.ana, DUZ);
  o.isaret("field", "pointerdown", [410, 440]); o.dur(1); o.isaret("field", "pointermove", [410, 395]);
  assert.ok(o.oyun.gesture.power < 75, `${o.oyun.gesture.power}`);
});
test("Aynı parmak hareketi küçük ve büyük ekranda yakın güç verir", () => {
  // CSS pikseli olarak aynı hız: 1,2 px/ms
  const guc = genislik => { const d = {genislik, yukseklik: genislik * 510 / 820}, olcek = genislik / 820, boy = 180 / olcek; return Number(kaydir(SAHALAR.ana, d, 150, {yol: [[410, 440], [410, 440 - boy / 2], [410, 440 - boy]]}).el("power").value); };
  const liste = [560, 700, 1044].map(guc);
  assert.ok(Math.max(...liste) - Math.min(...liste) <= 12, liste.join());
});

// --- Kurtarış da parmakla ---
test("Kurtarış: sola ve sağa kaydırmak o yöne, dokunmak dokunulan yere, ortada bırakmak ortaya gönderir", () => {
  const {asama} = require("./lib/oyun");
  const HAREKET = [["Sol", [[410, 250], [370, 252]]], ["Sağ", [[410, 440], [450, 430]]], ["Orta", [[410, 250], [425, 252]]], ["Orta", [[410, 440]]],
    ["Sol", [[290, 200]]], ["Sağ", [[530, 200]]], ["Orta", [[410, 200]]], ["Sol", [[530, 200], [480, 200]]], ["Orta", [[410, 250], [500, 250], [420, 250]]]];
  for (const [yon, yol] of HAREKET) {
    const o = hazirla(SAHALAR.mac, DUZ);
    o.tikla("matchKick"); asama(o, "defend");
    o.surukle("matchField", yol);
    assert.deepEqual([o.oyun.matchState.phase, o.oyun.matchState.keeperZone], ["robotFlight", yon], JSON.stringify(yol));
    assert.deepEqual(o.hatalar, []);
  }
  const o = hazirla(SAHALAR.mac, DUZ);
  o.tikla("matchKick"); asama(o, "defend");
  o.isaret("matchField", "pointerdown", [410, 250]); o.isaret("matchField", "pointermove", [300, 250]);
  assert.equal(o.oyun.matchSwipe.zone, "Sol");
  o.isaret("matchField", "pointerup", [500, 250], 2);
  o.isaret("matchField", "pointercancel", [300, 250]); o.isaret("matchField", "pointerup", [300, 250]);
  assert.equal(o.oyun.matchState.phase, "defend", "yarıda kesilen hareket yön seçmez");
});
test("Nişan ve şut düğmesi, güç çubuğu hiçbir modda yoktur; klavye şut atmaz", () => {
  const o = ac(), d = o.w.document;
  for (const secici of [".aim button", "#kick", "#matchKick", "#freeKick", "[data-match-direction]", "#power", "#matchPower", "#freePower"]) assert.equal(d.querySelector(secici), null, secici);
  assert.equal([...d.querySelectorAll('input[type="range"]')].filter(x => x.id !== "cornerPower").length, 0);
  const nisan = {...o.oyun.aim};
  for (const tus of [" ", "Enter", "ArrowLeft", "ArrowUp"]) o.tus(tus, tus === " " ? "Space" : tus);
  assert.deepEqual([o.oyun.state, {...o.oyun.aim}], ["ready", nisan]);
});
