"use strict";

// Balon avı, seri ışıltısı, ziyaretçiler, kaleci şapkaları ve robotların kendi yüzü (PR-24, K-039, #51).
// Çocuğun eğlenip eğlenmediğini insan denemesi gösterir.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const {ac, KOK} = require("./lib/oyun");
const {sirayla, rastgele} = require("./lib/rastgele");

const AZ = {hazirla: w => { w.matchMedia = s => ({matches: s.includes("reduce")}); }};
const altin = o => o.oyun.profile.gold;
// Sapmasız, kalecinin kurtaramadığı bir vuruş (z=.99); z=.01 kalecinin seçtiği yeri ve okumasını öne çıkarır.
const vur = (o, x, y, z = 0.99) => { const n = o.oyun.results.length; o.bekle("sıra", () => o.oyun.state === "ready"); o.ilerlet(300); o.oyun.target(x, y); o.rastgele(sirayla(0.5, 0.5, z)); o.tikla("kick"); o.bekle("sonuç", () => o.oyun.results.length === n + 1); return o.oyun.results.at(-1); };

test("Balon serinin ikinci ve dördüncü şutunda durur; gol balona değerse bir kez 3 altın verir", () => {
  const o = ac(), gorulen = [];
  for (let i = 0; i < 5; i++) {
    o.bekle("sıra", () => o.oyun.state === "ready");
    const b = o.oyun.balloon; gorulen.push(!!b);
    const once = altin(o), sonuc = b ? vur(o, b.x, b.y) : vur(o, 262, 260);
    const fark = altin(o) - once, seri = i === 4 && o.oyun.results.filter(s => s === "goal").length >= 3 ? 10 : 0;
    assert.equal(fark - seri, b && sonuc === "goal" ? 3 : 0, `şut ${i + 1}: ${sonuc}`);
    if (b && sonuc === "goal") {
      assert.match(o.el("fieldStatus").textContent, /\+3 altın/);
      assert.match(o.el("result").textContent, /Balonu patlattın: \+3 altın!/);
      o.ilerlet(1500); assert.equal(altin(o) - once, 3);
    }
  }
  assert.deepEqual(gorulen, [false, true, false, true, false]);
  assert.deepEqual(o.hatalar, []);
});

test("Balon yalnızca golle ve değince patlar; kaçırmak hiçbir şey kaybettirmez", () => {
  const {fun} = ac().w, b = fun.balloonFor(0, 1), at = (dx, outcome) => fun.balloonHit(b, {outcome, ends: {x: b.x + dx, y: b.y}});
  assert.deepEqual([at(0, "goal"), at(32, "goal"), at(33, "goal"), at(0, "save"), at(0, "post"), fun.balloonHit(null, {outcome: "goal", ends: b})], [true, true, false, false, false, false]);
  const o = ac(); vur(o, 262, 260);
  const once = altin(o);
  vur(o, 540, 262); // balondan uzağa
  assert.equal(altin(o), once);
  // Bütün balonlar kalenin içinde ve ortadadır; yer yalnızca seriye ve şuta bağlıdır.
  for (let s = 0; s < 40; s++) for (const i of [1, 3]) { const {x, y} = fun.balloonFor(s, i); assert.ok(x > 226 + 30 && x < 594 - 30 && y > 116 + 28 && y < 285 - 30, `${x},${y}`); }
});

test("Üst üste goller: ikinciden sonra alev, üçüncüden sonra gökkuşağı izi ve seri sözü; kaçan şut sıfırlar", () => {
  const o = ac(), {goalsInRow} = o.oyun;
  assert.deepEqual([[], ["goal"], ["goal", "goal"], ["goal", "save"], ["save", "goal", "goal", "goal"]].map(l => goalsInRow(l)), [0, 1, 2, 0, 3]);
  const izler = [];
  const p = ac({kodDegistir: (kod, ad) => ad.startsWith("game-missions") ? "{const f=window.matchFx.trail;window.matchFx.trail=(...a)=>{(window.__iz??=[]).push(a[4]);f(...a);};}" + kod : kod});
  for (const x of [262, 558, 262]) { p.w.__iz = []; assert.equal(vur(p, x, 255), "goal"); izler.push(p.w.__iz[0]); }
  p.ilerlet(300);
  assert.deepEqual(izler, [0, 1, 2]);
  assert.ok([...p.cizim.yazilar].some(y => /SERİ ×3/.test(y)), [...p.cizim.yazilar].join("|"));
  assert.deepEqual(p.hatalar, []);
});

test("Kalecinin şapkası, balon ve ziyaretçi seriden seriye değişir; ilk seride şapka yoktur", () => {
  const {fun, playerArt} = ac().w;
  assert.equal(fun.hatFor(0), null);
  assert.deepEqual([...fun.hats].filter(Boolean).sort(), [...playerArt.hats].sort());
  assert.equal(new Set(Array.from({length: 8}, (_, s) => fun.hatFor(s))).size, 8);
  const o = ac();
  assert.equal(o.oyun.series, 0);
  for (let i = 0; i < 5; i++) vur(o, 410, 200, 0.01);
  o.ilerlet(2500); o.tikla("playAgain");
  assert.equal(o.oyun.series, 1);
});

test("Seri sonunda en az bir yıldız vardır; beşte beşte üç yıldız", () => {
  const {fun} = ac().w;
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(g => fun.starsFor(g)), [1, 1, 1, 2, 2, 3]);
  const o = ac(); for (let i = 0; i < 5; i++) vur(o, 410, 200, 0.01);
  o.ilerlet(2500);
  assert.ok([...o.cizim.yazilar].some(y => /İYİ DENEME!|HARİKA!/.test(y)));
  assert.equal(o.el("flash").hidden, true); // son şutun yazısı yıldızların önünde kalmaz
});

test("Her rakip robotun rengi ve başı ayrıdır", () => {
  const {strikerKits, robotNames} = ac().oyun, kit = robotNames.map(ad => strikerKits["robot:" + ad]);
  assert.ok(kit.every(k => k?.robot));
  assert.equal(new Set(kit.map(k => k.body)).size, robotNames.length);
  assert.equal(new Set(kit.map(k => k.top)).size, robotNames.length);
});

test("Eğlence zar atmaz, süre ve gerçek para içermez; 'hareketi azalt' açıkken ziyaretçi, ışıltı ve uçuşan altın yoktur", () => {
  const kod = fs.readFileSync(path.join(KOK, "fun.js"), "utf8");
  assert.doesNotMatch(kod, /Math\.random|Date|localStorage|fetch\(/);
  const say = ayar => { const o = ac({...ayar, kodDegistir: (k, ad) => ad.startsWith("game-missions") ? "window.__n={};for(const [n,m] of [['fun',window.fun],['fx',window.matchFx]])for(const [a,f] of Object.entries(m))if(typeof f==='function')m[a]=(...x)=>{window.__n[a]=(window.__n[a]||0)+1;return f(...x);};" + k : k});
    vur(o, 262, 255); vur(o, 558, 255); o.ilerlet(5500); return {n: o.w.__n, o}; };
  const hareketli = say({}), az = say(AZ);
  assert.ok(hareketli.n.visitor > 0 && hareketli.n.ballGlow > 0);
  assert.deepEqual([az.n.visitor, az.n.ballGlow, az.n.trail], [undefined, undefined, undefined]);
  assert.deepEqual([...hareketli.o.hatalar, ...az.o.hatalar], []);
});

test("Balonlu ve balonsuz oyun aynı tohumda birebir aynıdır; tek fark, değen gol başına 3 altındır", () => {
  // Balona nişan alınan ve ondan kaçınılan seriler; her biri balonlu ve balonsuz oynanır.
  const oyna = (tohum, hedefle, balonlu) => {
    const o = ac({efekt: {}, spiker: true, kodDegistir: (k, ad) => ad === "fun.js" && !balonlu ? k + "\nwindow.fun.balloonFor=()=>null;" : k});
    const zar = rastgele(tohum), nisan = rastgele(tohum + 500), {balloonFor} = ac().w.fun; let atilan = 0, degen = 0; const sira = [];
    o.rastgele(() => { atilan++; return zar(); });
    for (let i = 0; i < 5; i++) {
      o.bekle("sıra", () => o.oyun.state === "ready"); o.ilerlet(300);
      const b = balloonFor(0, i), once = altin(o);
      o.oyun.target(...(b ? hedefle ? [b.x, b.y] : [820 - b.x, 410 - b.y] : [240 + nisan() * 340, 130 + nisan() * 140])); o.el("power").value = 40 + Math.floor(nisan() * 55);
      o.tikla("kick"); o.bekle("sonuç", () => o.oyun.results.length === i + 1);
      const seri = i === 4 && o.oyun.results.filter(s => s === "goal").length >= 3 ? 10 : 0, fark = altin(o) - once - seri;
      assert.ok(fark === 0 || balonlu && b && hedefle && fark === 3, `tohum ${tohum}, şut ${i + 1}: ${fark}`);
      degen += fark / 3; sira.push(atilan);
    }
    o.ilerlet(2500);
    assert.deepEqual(o.hatalar, []);
    return {degen, altin: altin(o), ortak: [[...o.oyun.results], sira, o.el("goals").textContent, o.el("best").textContent, o.oyun.profile.missionGoals, o.efektler.calanlar.map(e => [e.ad, e.zaman, e.guc]), o.sesler.map(s => [s.zaman, s.metin])]};
  };
  let toplam = 0;
  for (let tohum = 1; tohum <= 6; tohum++) for (const hedefle of [true, false]) {
    const var_ = oyna(tohum, hedefle, true), yok = oyna(tohum, hedefle, false);
    assert.deepEqual(var_.ortak, yok.ortak, `tohum ${tohum}, ${hedefle}`);
    assert.equal(var_.altin - yok.altin, 3 * var_.degen);
    assert.ok(var_.degen <= 2 && yok.degen === 0 && (hedefle || var_.degen === 0));
    toplam += var_.degen;
  }
  assert.ok(toplam >= 4, `yalnızca ${toplam} balon patladı`);
});
