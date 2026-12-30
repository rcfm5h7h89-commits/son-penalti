"use strict";

// Şut gücü (PR-21, K-036, #48): zayıf, orta ve sert şut görüntüyle, sesle ve sonuçla ayrılır. Hissin doğru olup olmadığını telefonda insan söyler.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac, asama} = require("./lib/oyun");
const {sirayla} = require("./lib/rastgele");
const {sutHesabi, golOrani, NOKTALAR} = require("./lib/denge");

const GUCLER = [35, 68, 95];

test("Aynı köşeye %35, %68 ve %95: uçuş süresi en az %30, gol oranı en az 8 puan ayrılır", t => {
  const h = sutHesabi(), sure = GUCLER.map(g => h.makeShot({x: 530, y: 200}, g, 410, 0, 0.5).duration);
  const oran = GUCLER.map(g => golOrani(h, {x: 530, y: 200}, g, {n: 60000}).oran);
  t.diagnostic(`süre ${sure.map(s => s.toFixed(2)).join(" / ")} sn; kenara gol ${oran.map(o => (o * 100).toFixed(1)).join(" / ")}`);
  assert.ok(sure[0] > sure[1] * 1.3 && sure[1] > sure[2] * 1.3, sure.join(" "));
  assert.ok(oran[1] > oran[0] + 0.08 && oran[2] > oran[1] + 0.05, oran.join(" "));
});

test("Bedel ve kazanç: yumuşak şutu kaleci daha çok tutar; en sert şut köşede dışarı gider, kenarda en iyisidir", () => {
  const h = sutHesabi(), oran = (nokta, g) => golOrani(h, nokta, g, {n: 40000}).oran;
  for (const nokta of [NOKTALAR["sağ alt"], NOKTALAR["sol alt"], {x: 530, y: 200}]) assert.ok(oran(nokta, 35) < oran(nokta, 68));
  const kose = [68, 80, 100].map(g => oran(NOKTALAR["sağ üst"], g));
  assert.ok(kose[1] > kose[0] && kose[2] < kose[0] - 0.3, kose.join(" "));
});

test("Yumuşak top yüksekten süzülür, sert top düz gider; üç modda da aynı", () => {
  const o = ac(), {ballPath} = o.oyun;
  const tepe = g => ((440 + 200) / 2 - ballPath({x: 410, y: 200}, 0.5, g).y);
  const [zayif, orta, sert] = GUCLER.map(tepe);
  assert.ok(zayif > orta + 12 && orta > sert + 12, [zayif, orta, sert].join(" "));
  const sure = [];
  o.oyun.target(530, 200); o.el("power").value = 90; o.rastgele(sirayla(0.5)); o.tikla("kick");
  let basla = o.saat(); o.bekle("ana", () => o.oyun.state === "scored"); sure.push(o.saat() - basla);
  o.tikla("openMatch"); o.oyun.matchState.aim = {x: 530, y: 200}; o.el("matchPower").value = 90; o.tikla("matchKick");
  basla = o.saat(); asama(o, "playerResult"); sure.push(o.saat() - basla); o.tikla("closeMatch");
  o.tikla("openFree"); Object.assign(o.oyun.freeAim, {x: 530, y: 200}); o.el("freePower").value = 90; o.tikla("freeKick");
  basla = o.saat(); o.bekle("frikik", () => o.oyun.freeScore.shots === 1); sure.push(o.saat() - basla);
  assert.ok(Math.max(...sure) - Math.min(...sure) <= 40, sure.join(" "));
  assert.deepEqual(o.hatalar, []);
});

test("Güç adları: dört basamak, sahada ve göstergede aynı; en sert şutta söz patlar", () => {
  const o = ac(), {powerTier} = o.w.matchFx;
  assert.deepEqual([20, 44, 45, 68, 69, 87, 88, 100].map(powerTier), [0, 0, 1, 1, 2, 2, 3, 3]);
  for (const [g, ad] of [[30, "Yumuşak"], [60, "İyi"], [80, "Sert"], [95, "Bomba!"]]) {
    o.cizim.yazilar.clear?.();
    o.oyun.goster.field({aim: {x: 500, y: 200}, power: g}); o.kare();
    assert.ok(o.cizim.yazilar.has(ad), ad);
    o.oyun.goster.field(null);
    o.el("power").value = g; o.tikla("kick");
    assert.equal(o.el("powerRead").querySelector("span").textContent, ad);
    assert.equal(o.el("powerText").textContent, `%${g}`);
    o.cizim.yazilar.clear?.();
    o.ilerlet(200);
    assert.equal(o.cizim.yazilar.has("BOMBA!"), g >= 88, `${g}`);
    o.bekle("sonuç", () => o.oyun.state !== "flying"); o.siradaki();
  }
  assert.deepEqual(o.hatalar, []);
});

test("Ses: sert vuruş daha yüksek ve daha tok; en sert şutta bile kare bütçesi aşılmaz", () => {
  const cal = guc => { const o = ac({efekt: {}}); o.el("power").value = guc; o.tikla("kick"); const c = o.efektler.calanlar[0]; return [o.efektler.duzey(c), c.hiz]; };
  const [[d1, h1], [d2, h2], [d3, h3]] = GUCLER.map(cal);
  assert.ok(d1 < d2 && d2 < d3 && h1 > h2 && h2 > h3, JSON.stringify([[d1, h1], [d2, h2], [d3, h3]]));
  const o = ac(); o.ilerlet(4000);
  let enCok = 0;
  for (let i = 0; i < 5; i++) {
    o.bekle("sıra", () => o.oyun.state === "ready"); o.ilerlet(400);
    o.oyun.target(262, 200); o.el("power").value = 100; o.rastgele(sirayla(0.5, 0.5, 0.7)); o.tikla("kick");
    o.cizim.toplam = 0;
    o.ilerlet(1500, () => { enCok = Math.max(enCok, o.cizim.toplam); o.cizim.toplam = 0; });
  }
  assert.ok(enCok <= 400, `${enCok} çağrı`); // K-021
});
