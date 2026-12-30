"use strict";

// İlk oyunda yönlendirme (P2-9, K-029). Yazının sahadaki yeri ve dokunmayı engellemediği tarayici/yerlesim.js içindedir.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac, KAYIT} = require("./lib/oyun");
const {sirayla} = require("./lib/rastgele");

const BIR = "Topu parmağınla kaleye doğru kaydır.", IKI = "Hızlı kaydırırsan top sert gider ama halkanın içinde bir yere sapabilir.";
const ipucu = o => o.el("tip").hidden ? "" : o.el("tip").textContent;
const temiz = o => assert.deepEqual(o.hatalar, []);
// Bir şut: gol istenirse kaleci sola atlar, top sağa gider; istenmezse top kalenin üstünden dışarı gider
function sut(o, gol) {
  Object.assign(o.oyun.aim, gol ? {x: 565, y: 200} : {x: 410, y: 60});
  o.rastgele(sirayla([gol ? 0.593 : 0.5]));
  const n = o.oyun.results.length;
  o.tikla("kick");
  assert.equal(ipucu(o), "", "top havadayken ipucu görünmez");
  o.bekle("sonuç", () => o.oyun.results.length === n + 1);
  assert.equal(ipucu(o), "");
  if (o.oyun.state !== "done") o.bekle("sıradaki şut", () => o.oyun.state === "ready");
  return o.oyun.results.at(-1);
}
const depo = o => Object.fromEntries(Array.from({length: o.w.localStorage.length}, (_, i) => o.w.localStorage.key(i)).map(k => [k, o.w.localStorage.getItem(k)]));
const yenidenAc = o => { const {[KAYIT]: kayit = null, ...digerleri} = depo(o); return ac({kayit, depo: digerleri}); };

test("Yeni oyuncu iki ipucunu sırayla görür; üçüncü şutta ve yeni seride ipucu yoktur", () => {
  const o = ac();
  assert.equal(ipucu(o), BIR);
  o.ilerlet(5000);
  assert.equal(ipucu(o), BIR, "şut atılana kadar kalır");
  sut(o); assert.equal(ipucu(o), IKI);
  for (let i = 0; i < 3; i++) { sut(o); assert.equal(ipucu(o), ""); }
  sut(o);
  o.tikla("kick");
  assert.deepEqual([o.oyun.state, o.oyun.results.length], ["ready", 0]);
  assert.equal(ipucu(o), "");
  temiz(o);
});

test("İlk şut gol olsa da ikinci ipucu görünür; sayfa yeniden açılınca ilerlemesi olan oyuncu ipucu görmez", () => {
  const o = ac();
  assert.equal(sut(o, true), "goal");
  assert.equal(ipucu(o), IKI);
  const y = yenidenAc(o);
  assert.equal(ipucu(y), "");
  sut(y); assert.equal(ipucu(y), "", "birincisi görünmediyse ikincisi de görünmez");
  temiz(o); temiz(y);
});

test("Hiç ilerlemeden çıkan oyuncu ipucunu yeniden görür; kayda alan eklenmez", () => {
  const o = ac(), once = Object.keys(depo(o)).sort();
  assert.notEqual(sut(o), "goal"); assert.notEqual(sut(o), "goal");
  assert.deepEqual(Object.keys(depo(o)).sort(), once, "ipucu hiçbir anahtar yazmaz");
  assert.doesNotMatch(JSON.stringify(depo(o)), /tip|ipucu/i);
  assert.equal(ipucu(yenidenAc(o)), BIR);
  temiz(o);
});

test("Rekor, altın veya görev ilerlemesinden biri varsa ipucu hiç görünmez", () => {
  const haller = {
    rekor: {depo: {"son-penalti-rekor": "1"}},
    altın: {kayit: {gold: 10}},
    "eski altın kaydı": {depo: {"son-penalti-altin": "20"}},
    "ana oyunda gol": {kayit: {missionGoals: 1}},
    "başka modda görev sayacı": {kayit: {missionStats: {free: 1}}},
    "alınmış görev ödülü": {kayit: {missionClaimed: ["main-5"]}}
  };
  for (const [ad, ayar] of Object.entries(haller)) {
    const o = ac(ayar);
    assert.equal(ipucu(o), "", ad);
    sut(o); assert.equal(ipucu(o), "", ad + ", ikinci şut");
    temiz(o);
  }
  // Sıfır değerler ilerleme değildir
  const o = ac({kayit: {gold: 0, missionGoals: 0, missionStats: {free: 0}, missionClaimed: []}, depo: {"son-penalti-rekor": "0"}});
  assert.equal(ipucu(o), BIR);
});

test("İlk şuttan önce başka modda ilerleyen oyuncuda birinci ipucu kalkar; top havadayken gelen ilerleme ikinciyi bozmaz", () => {
  const o = ac();
  o.oyun.updateProfile(p => ({...p, gold: 10}));
  assert.equal(ipucu(o), "");
  sut(o); assert.equal(ipucu(o), "");
  const iki = ac();
  iki.tikla("kick");
  iki.oyun.updateProfile(p => ({...p, gold: 10}));
  assert.equal(ipucu(iki), "");
  iki.bekle("sıradaki şut", () => iki.oyun.state === "ready" && iki.oyun.results.length === 1);
  assert.equal(ipucu(iki), IKI);
  temiz(o); temiz(iki);
});

test("İpucu kaydırmayı engellemez, odak almaz; dil değişince çevrilir", () => {
  const k = ac();
  k.kutu("field", {genislik: 820, yukseklik: 510});
  k.dokun("field", 300, 150);
  assert.equal(ipucu(k), BIR, "dokunmak ipucunu kapatmaz");
  assert.equal(k.el("tip").getAttribute("role"), "status");
  assert.ok(!k.el("tip").contains(k.w.document.activeElement) && !k.el("tip").hasAttribute("tabindex"));
  k.surukle("field", [[410, 435], [430, 330], [430, 300]], 200);
  assert.equal(k.oyun.state, "flying");
  assert.equal(ipucu(k), "");
  temiz(k);
  const o = ac({dil: "en-US"});
  assert.equal(ipucu(o), "Swipe the ball toward the goal with your finger.");
  sut(o); assert.equal(ipucu(o), "A fast swipe makes a hard shot, but the ball can drift anywhere inside the ring.");
  o.dilSec(); assert.equal(ipucu(o), IKI);
  assert.deepEqual([...o.w.gameText.missing], []);
});

test("Nişan çizimi ve ipucu zar kullanmaz", () => {
  const o = ac();
  let zar = 0;
  o.rastgele(() => { zar++; return 0.5; });
  o.oyun.goster.field({aim: {x: 500, y: 190}, power: 100});
  o.ilerlet(300);
  o.oyun.goster.field(null); o.ilerlet(300);
  assert.equal(zar, 0);
  o.tikla("kick");
  assert.equal(zar, 3, "ana oyunda şut başına üç zar");
});

// --- Yol gösteren el (K-035) ---
test("El, hiç kaydırmamış oyuncuya hemen; oynayana ancak 5 saniye duraksayınca görünür. Parmak değince kaybolur", () => {
  const say = o => { let n = 0; const asil = o.w.matchFx.hand; o.w.matchFx.hand = (...a) => { n++; return asil(...a); }; return () => { const k = n; n = 0; return k; }; };
  const o = ac(), el = say(o);
  o.kutu("field", {genislik: 820, yukseklik: 510});
  o.ilerlet(300); assert.equal(el(), 0, "şutör yerini alırken görünmez");
  o.ilerlet(400); assert.ok(el() > 5);
  o.isaret("field", "pointerdown", [410, 440]); el();
  o.ilerlet(200); assert.equal(el(), 0);
  o.isaret("field", "pointermove", [430, 330]); o.isaret("field", "pointerup", [440, 280]);
  o.bekle("sıradaki", () => o.oyun.state === "ready"); el();
  o.ilerlet(4800); assert.equal(el(), 0);
  o.ilerlet(400); assert.ok(el() > 5, "duraksayan oyuncuya");
  const e = ac({kayit: {gold: 50}}), eski = say(e);
  e.ilerlet(4800); assert.equal(eski(), 0, "eski oyuncu");
  // Maç ve frikikte de
  e.tikla("openFree"); e.ilerlet(5300); assert.ok(eski() > 5);
  e.tikla("closeFree"); e.tikla("openMatch"); e.ilerlet(5300); assert.ok(eski() > 5);
  temiz(o); temiz(e);
});
