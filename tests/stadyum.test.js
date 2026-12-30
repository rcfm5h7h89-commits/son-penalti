"use strict";

// Stadyumun resmi (PR-18a, K-033, #45): manzaralar, tribün, küçük resimler. Güzel görünüp görünmediğini insan denemesi gösterir.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const {ac} = require("./lib/oyun");

const ozet = tuval => createHash("sha256").update(tuval.__tuval.getContext("2d").getImageData(0, 0, tuval.width, tuval.height).data).digest("hex");
const tuvalAc = (o, w = 820, h = 510) => Object.assign(o.w.document.createElement("canvas"), {width: w, height: h});
const ciz = (o, id, ayar = {}) => { const t = tuvalAc(o); o.w.stadiumArt.paint(t.getContext("2d"), o.oyun.stadiums.get(id), {goal: o.oyun.goal, spot: o.oyun.spot, ...ayar}); return t; };
const renk = (t, x, y) => [...t.__tuval.getContext("2d").getImageData(x, y, 1, 1).data];

test("Dükkândaki ve koleksiyondaki her stadyum hatasız çizilir; aynı stadyum hep aynı, farklı stadyumlar farklı", () => {
  const o = ac(), ozetler = new Map();
  const zar = o.w.Math.random;
  o.rastgele(() => { throw new Error("resim oyunun zarını attı"); });
  for (const id of o.oyun.stadiums.keys()) {
    const n = o.cizim.toplam, t = ciz(o, id), cagri = o.cizim.toplam - n;
    assert.ok(cagri > 4000 && cagri < 10000, `${id}: ${cagri} çağrı`); // eski stadyum 9.288 çağrıydı (P1-10)
    ozetler.set(id, ozet(t));
    assert.equal(renk(t, 1, 1)[3], 255);
    assert.equal(t.getContext("2d").globalAlpha, 1, "çizim ayarı geri konmadı");
    assert.equal(t.getContext("2d").globalCompositeOperation, "source-over");
  }
  assert.equal(new Set(ozetler.values()).size, ozetler.size);
  for (const id of ["classic", "gold", "box-stadium-40"]) assert.equal(ozet(ciz(o, id)), ozetler.get(id));
  o.rastgele(zar);
  assert.deepEqual(o.hatalar, []);
});

test("Her manzara en az bir stadyumda var; kayıttan gelen yeni seriler de bir manzara alır", () => {
  const o = ac({kayit: {gold: 0, ownedStadiums: ["classic", "box-auto-stadium-0", "box-auto-stadium-250", "box-stadium-120"], selectedStadium: "box-auto-stadium-250"}}), {sceneOf, sceneNames} = o.w.stadiumArt;
  const kullanilan = new Set([...o.oyun.stadiums.values()].map(sceneOf));
  assert.deepEqual([...sceneNames].filter(ad => !kullanilan.has(ad)), []);
  for (const id of ["box-auto-stadium-0", "box-auto-stadium-250", "box-stadium-120"]) assert.ok(sceneNames.includes(sceneOf(o.oyun.stadiums.get(id))), id);
  assert.deepEqual(o.hatalar, []);
});

// İnsan gözünün parlaklık farkı (WCAG karşıtlık oranı)
const isik = ([r, g, b]) => [r, g, b].map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
const oran = (a, b) => (Math.max(isik(a), isik(b)) + 0.05) / (Math.min(isik(a), isik(b)) + 0.05);
test("Kalenin içi her stadyumda koyu kalır: sarı nişan ve beyaz top arka plandan seçilir", () => {
  const o = ac();
  for (const id of o.oyun.stadiums.keys()) {
    const v = ciz(o, id).__tuval.getContext("2d").getImageData(255, 140, 310, 122).data;
    let t = [0, 0, 0];
    const n = v.length / 4;
    for (let i = 0; i < v.length; i += 4) for (let k = 0; k < 3; k++) t[k] += v[i + k] / n;
    for (const [ad, on] of [["nişan", [255, 243, 79]], ["top", [240, 245, 238]]]) assert.ok(oran(on, t) > 4.5, `${id}, ${ad}: ${oran(on, t).toFixed(2)}`);
  }
});

test("Saha çizgileri, nokta ve kale oyunun ölçülerinde durur", () => {
  const o = ac(), t = ciz(o, "classic"), beyaz = (x, y, ad) => assert.ok(Math.min(...renk(t, x, y).slice(0, 3)) > 170, `${ad}: ${renk(t, x, y)}`);
  const {goal, spot} = o.oyun;
  beyaz(goal.left, 200, "sol direk"); beyaz(goal.right, 200, "sağ direk"); beyaz(410, goal.top, "üst direk");
  beyaz(410, 363, "altı pas"); beyaz(410, 476, "ceza sahası"); beyaz(spot.x, spot.y + 4, "penaltı noktası"); beyaz(200, 284, "kale çizgisi");
});

test("Dükkânın küçük stadyum resmi yalnızca görününce çizilir ve ucuzdur", () => {
  const o = ac({kayit: {gold: 0, ownedStadiums: ["classic", "night"], selectedStadium: "classic"}}), kart = id => o.oyun.shopCards.stadiums.find(k => k.id === id).card.querySelector("canvas");
  o.tikla("openShop");
  const bos = ozet((kart("night").getContext("2d"), kart("night")));
  o.cizim.toplam = 0;
  o.tikla("showStadiums");
  const gorunen = o.oyun.shopCards.stadiums.filter(k => !k.card.hidden).length;
  assert.equal(gorunen, 5);
  assert.ok(o.cizim.toplam > 0 && o.cizim.toplam / gorunen < 4000, `${o.cizim.toplam / gorunen} çağrı`);
  assert.notEqual(ozet(kart("night")), bos);
  assert.notEqual(ozet(kart("night")), ozet(kart("classic")));
  // Yeniden açınca çizim yinelenmez.
  o.cizim.toplam = 0;
  o.tikla("showBalls");
  o.tikla("showStadiums");
  assert.equal(o.cizim.toplam, 0);
});
