"use strict";

// İlk oyunda yönlendirme (P2-9, K-029). Yazının sahadaki yeri ve dokunmayı engellemediği tarayici/yerlesim.js içindedir.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac, KAYIT} = require("./lib/oyun");
const {sirayla} = require("./lib/rastgele");

const BIR = "Topu kaleye doğru kaydır. Ya da kaleye dokun, Şut çek'e bas.", IKI = "Güç %68'i aşınca top hedeften sapabilir. Halka, topun olası varış alanını gösterir.";
const ipucu = o => o.el("tip").hidden ? "" : o.el("tip").textContent;
const temiz = o => assert.deepEqual(o.hatalar, []);
// Bir şut: gol istenirse kaleci sola atlar, top sağa gider; istenmezse top kalenin üstünden dışarı gider
function sut(o, gol) {
  Object.assign(o.oyun.aim, gol ? {x: 565, y: 200} : {x: 410, y: 60});
  o.rastgele(sirayla([gol ? 0.593 : 0.5]));
  const n = o.oyun.results.length;
  o.ilerlet(350); // hazırlıktan sonraki 300 ms'de düğme sayılmaz (K-025)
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

test("İpucu klavyeyi ve kaydırmayı engellemez, odak almaz; dil değişince çevrilir", () => {
  for (const at of [
    o => o.w.dispatchEvent(new o.w.KeyboardEvent("keydown", {code: "Space", key: " ", bubbles: true, cancelable: true})),
    o => {
      const saha = o.el("field"), olay = (tur, x, y) => { const e = new o.w.Event(tur, {bubbles: true}); Object.assign(e, {button: 0, pointerId: 1, clientX: x, clientY: y}); saha.dispatchEvent(e); };
      saha.getBoundingClientRect = () => ({left: 0, top: 0, right: 820, bottom: 510, width: 820, height: 510});
      olay("pointerdown", 410, 435); olay("pointermove", 430, 330); olay("pointerup", 430, 300);
    }
  ]) {
    const o = ac();
    const once = o.oyun.aim.x;
    o.w.dispatchEvent(new o.w.KeyboardEvent("keydown", {key: "ArrowRight", bubbles: true, cancelable: true}));
    assert.equal(o.oyun.aim.x, once + 26);
    assert.equal(ipucu(o), BIR, "nişan almak ipucunu kapatmaz");
    assert.equal(o.el("tip").getAttribute("role"), "status");
    assert.ok(!o.el("tip").contains(o.w.document.activeElement) && !o.el("tip").hasAttribute("tabindex"));
    at(o);
    assert.equal(o.oyun.state, "flying");
    assert.equal(ipucu(o), "");
    temiz(o);
  }
  const o = ac({dil: "en-US"});
  assert.equal(ipucu(o), "Swipe the ball toward the goal. Or tap the goal and press Shoot.");
  sut(o); assert.equal(ipucu(o), "Above 68% power the ball can drift off target. The ring shows where it may land.");
  o.tikla("languageToggle"); assert.equal(ipucu(o), IKI);
  assert.deepEqual([...o.w.gameText.missing], []);
});

test("Nişan çizimi ve ipucu zar kullanmaz", () => {
  const o = ac();
  o.oyun.target(500, 190);
  o.el("power").value = "100"; o.el("power").dispatchEvent(new o.w.Event("input"));
  let zar = 0;
  o.rastgele(() => { zar++; return 0.5; });
  o.ilerlet(300);
  assert.equal(zar, 0);
  o.tikla("kick");
  assert.equal(zar, 3, "ana oyunda şut başına üç zar");
});
