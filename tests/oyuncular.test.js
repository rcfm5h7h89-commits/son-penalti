"use strict";

// Oyuncular ve top (PR-18b, K-033, #45). Güzel görünüp görünmediğini insan denemesi gösterir.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const {ac} = require("./lib/oyun");
const {rastgele, sirayla} = require("./lib/rastgele");

const tuvalAc = (o, w, h) => Object.assign(o.w.document.createElement("canvas"), {width: w, height: h});
const pikseller = t => t.__tuval.getContext("2d").getImageData(0, 0, t.width, t.height).data;
const ozet = t => createHash("sha256").update(pikseller(t)).digest("hex");
const topCiz = (o, skin, spin, r = 22, w = 60) => { const t = tuvalAc(o, w, w); o.w.playerArt.ball(t.getContext("2d"), w / 2, w / 2, r, spin, skin); return t; };

test("Her top yuvarlak ve yerinde çizilir, dönünce deseni değişir; desenler birbirinden farklıdır", () => {
  const o = ac(), duran = new Map();
  for (const [id, skin] of [...o.oyun.balls].slice(0, 30)) {
    const a = topCiz(o, skin, 0), data = pikseller(a);
    let [sol, sag, ust, alt] = [60, 0, 60, 0];
    for (let y = 0; y < 60; y++) for (let x = 0; x < 60; x++) if (data[(y * 60 + x) * 4 + 3] > 128) { sol = Math.min(sol, x); sag = Math.max(sag, x); ust = Math.min(ust, y); alt = Math.max(alt, y); }
    assert.deepEqual([sol, sag, ust, alt].map(v => Math.abs(v - 29.5) > 20 && Math.abs(v - 29.5) < 23.5), [true, true, true, true], `${id}: ${[sol, sag, ust, alt]}`);
    assert.notEqual(ozet(a), ozet(topCiz(o, skin, 0.8)), id + " dönmüyor");
    assert.equal(ozet(a), ozet(topCiz(o, skin, Math.PI * 2)), id + " tam turda aynı değil");
    duran.set(id, ozet(a));
  }
  assert.equal(new Set(duran.values()).size, duran.size);
});

test("Top kareleri bir kez hesaplanır; beklerken hepsi hazır olur ve vuruşta yeni tuval açılmaz", () => {
  const o = ac({kayit: {gold: 0, owned: ["classic", "rose"], selected: "rose"}});
  o.ilerlet(2000);
  let yeni = 0;
  const asil = o.w.document.createElement;
  o.w.document.createElement = function (ad, ...a) { if (ad === "canvas") yeni++; return asil.call(this, ad, ...a); };
  o.oyun.target(560, 200);
  o.rastgele(sirayla(0.7));
  o.tikla("kick");
  o.bekle("sonuç", () => o.oyun.results.length === 1);
  o.ilerlet(600);
  o.tikla("openFree");
  o.rastgele(sirayla(0.5));
  o.tikla("freeKick");
  o.bekle("frikik", () => o.oyun.freeScore.shots === 1);
  o.ilerlet(600);
  assert.ok(yeni <= 1, yeni + " yeni tuval"); // şutörün vuruştan sonraki duruşu (K-030)
  assert.deepEqual(o.hatalar, []);
});

test("Kurtarışta eldiven topa değer; gol olan topa uzanır ama tutmuş görünmez", () => {
  const o = ac(), {makeShot, shotScene} = o.oyun, z = rastgele(5);
  const uzak = s => {
    const {keeper, ball} = shotScene(s, 1), kollar = o.w.playerArt.keeperArms({...keeper, reach: {x: s.ends.x, y: s.ends.y, amount: 1, short: s.outcome !== "save"}}), c = Math.cos(keeper.lean), n = Math.sin(keeper.lean);
    return Math.min(...kollar.map(([, , [x, y]]) => Math.hypot(keeper.x + x * c - y * n - ball.x, keeper.y + x * n + y * c - ball.y)));
  };
  const kurtaris = [], gol = [];
  for (let i = 0; i < 3000; i++) {
    o.rastgele(z);
    const power = 30 + Math.floor(z() * 70), s = {...makeShot({x: 230 + z() * 360, y: 120 + z() * 160}, power, 380 + z() * 60, i % 5, z()), power};
    if (s.outcome === "save") kurtaris.push(uzak(s)); else if (s.outcome === "goal") gol.push(uzak(s));
  }
  assert.ok(kurtaris.length > 500 && gol.length > 500);
  assert.ok(Math.max(...kurtaris) < 20, `kurtarışta ${Math.max(...kurtaris)}`); // eldiven ve top yarıçapının toplamı kadar
  assert.ok(Math.min(...gol) > 10, `golde ${Math.min(...gol)}`);
});

test("Kalecinin yüzü sonuca uyar: beklerken dikkatli, uçarken gergin, golde üzgün, kurtarışta sevinçli", () => {
  const o = ac({kodDegistir: (kod, ad) => ad.startsWith("players") ? kod.replace("const kit=shirt??starterShirt", "window.__sonYuz=mood;$&") : kod});
  const liste = [];
  for (const [ends, z, beklenen] of [[{x: 565, y: 200}, 0.7, "sad"], [{x: 410, y: 200}, 0.1, "happy"]]) {
    o.bekle("sıra", () => o.oyun.state === "ready"); o.ilerlet(400);
    o.kare(); assert.equal(o.w.__sonYuz, "focus");
    o.oyun.target(ends.x, ends.y); o.rastgele(sirayla(z)); o.tikla("kick");
    const n = o.oyun.results.length;
    let uzandi = false;
    o.bekle("sonuç", () => { uzandi ||= o.w.__sonYuz === "strain"; return o.oyun.results.length === n + 1; });
    o.ilerlet(50);
    assert.ok(uzandi);
    assert.equal(o.w.__sonYuz, beklenen);
    liste.push(o.oyun.results.at(-1));
  }
  assert.deepEqual(liste, ["goal", "save"]);
});

test("Çizim ayarları geri konur, oyunun zarı atılmaz", () => {
  const o = ac(), P = o.w.playerArt, t = tuvalAc(o, 200, 200), c = t.getContext("2d"), zar = o.w.Math.random;
  o.rastgele(() => { throw new Error("çizim zar attı"); });
  for (const mood of P.moods.slice(0, 5)) P.keeper(c, {x: 100, y: 100, lean: 0.5, mood, reach: {x: 150, y: 60, amount: 1}, ground: 140});
  for (let i = 0; i < 5; i++) P.wall(c, 30 + i * 30, 180, i, i % 2 === 0);
  const m = c.getTransform();
  assert.deepEqual([m.a, m.b, m.c, m.d, m.e, m.f, c.globalAlpha], [1, 0, 0, 1, 0, 0, 1]);
  o.rastgele(zar);
});
