"use strict";

// Koleksiyon (PR-16, K-011, #43): sıradaki ürün alımdan önce görünür; fiyat, sıra, sahiplik ve kayıt eskisi gibidir.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac} = require("./lib/oyun");

const kartlar = o => [...o.el("shopItems").children];
const adlar = kart => [...kart.querySelectorAll("h3")].map(b => b.textContent);
function ac2(kayit, dil = "tr-TR") {
  const o = ac({kayit, dil});
  o.tikla("openShop"); o.tikla("showBoxes");
  return o;
}
// Ürünü alır; ödül penceresinde gösterilen adları döndürür.
async function al(o, sira) {
  kartlar(o)[sira].querySelector("button").click();
  await new Promise(setImmediate);
  const gorulen = [];
  while (o.w.document.getElementById("boxReward")) { gorulen.push(o.el("boxReward").querySelector("p").textContent); o.tikla("boxReward"); }
  o.tikla("openShop");
  return gorulen;
}

// Eski kayıtlar ve bu PR'dan önceki sürümün aynı altı alımda verdiği ürünler (main, bbfd698).
const ONCEKI = [
  [{gold: 1000, owned: ["classic"]},
    [100, ["classic", "box-auto-ball-0", "box-auto-ball-1", "box-auto-ball-2"], ["box-auto-shirt-0", "box-auto-shirt-1", "box-auto-shirt-2"], ["classic", "box-auto-stadium-0", "box-auto-stadium-1", "box-auto-stadium-2"]]],
  [{gold: 1000, owned: ["classic", "box-emerald", "box-ball-0", "box-ball-1"], ownedShirts: ["box-royal"], ownedStadiums: ["classic", "box-aurora"]},
    [100, ["classic", "box-emerald", "box-ball-0", "box-ball-1", "box-auto-ball-2", "box-auto-ball-3", "box-auto-ball-4"], ["box-royal", "box-auto-shirt-1", "box-auto-shirt-2", "box-auto-shirt-3"], ["classic", "box-aurora", "box-auto-stadium-1", "box-auto-stadium-2", "box-auto-stadium-3"]]],
  [{gold: 1000, owned: ["classic", "box-auto-ball-0", "box-auto-ball-2", "box-ball-100"], ownedShirts: ["box-auto-shirt-0"], ownedStadiums: ["classic", "box-auto-stadium-1"]},
    [100, ["classic", "box-auto-ball-0", "box-auto-ball-2", "box-ball-100", "box-auto-ball-1", "box-auto-ball-3", "box-auto-ball-4"], ["box-auto-shirt-0", "box-auto-shirt-1", "box-auto-shirt-2"], ["classic", "box-auto-stadium-1", "box-auto-stadium-0", "box-auto-stadium-2"]]]
];
test("Görünen ürün alınan üründür; fiyat, sıra ve kayıt önceki sürümle aynıdır, zar atılmaz", async () => {
  for (const [kayit, beklenen] of ONCEKI) {
    const o = ac2(kayit);
    let zar = 0;
    o.rastgele(() => { zar++; return 0.5; });
    for (const sira of [0, 1, 0, 1, 0, 1]) {
      const [kart, altin] = [kartlar(o)[sira], o.oyun.profile.gold], gorunen = adlar(kart), fiyat = [100, 200][sira];
      assert.ok(gorunen.length >= 1 && gorunen.length <= [1, 2][sira]);
      assert.equal(kart.querySelectorAll("canvas").length, gorunen.length, "her ürünün resmi var");
      assert.equal(kart.querySelector("button").textContent, `${fiyat} altın · Satın al`);
      assert.equal(kart.querySelector("button").getAttribute("aria-label"), [...gorunen, `${fiyat} altın · Satın al`].join(" · "));
      assert.deepEqual(await al(o, sira), gorunen);
      assert.equal(o.oyun.profile.gold, altin - fiyat);
    }
    const {gold, owned, ownedShirts, ownedStadiums} = JSON.parse(JSON.stringify(o.oyun.profile));
    assert.deepEqual([gold, owned, ownedShirts, ownedStadiums], beklenen);
    const {saveTime, ...once} = JSON.parse(JSON.stringify(o.oyun.profile)), {saveTime: _, ...sonra} = JSON.parse(JSON.stringify(ac({kayit: o.kaydedilen()}).oyun.profile));
    assert.deepEqual(sonra, once, "yeniden açılışta hiçbir ürün kaybolmaz");
    assert.equal(zar, 0);
    assert.deepEqual(o.hatalar, []);
  }
});

test("Altın yetmese de sıradaki ürün ve fiyatı görünür; düğme kapalıdır", () => {
  const o = ac2({gold: 150, owned: ["classic"]});
  assert.deepEqual(kartlar(o).map(k => [adlar(k), k.querySelector("button").disabled]), [
    [["Özel Seri 1 Top"], false], [["Özel Seri 1 Forma", "Özel Seri 1 Arenası"], true]]);
});

test("Hiçbir dilde kutu sözü ve simgesi görünmez", () => {
  const {names} = ac().w.gameText;
  for (const kod of Object.keys(names)) {
    const o = ac2({gold: 500, owned: ["classic"]}, kod);
    assert.equal(o.w.gameText.language, kod);
    assert.doesNotMatch(o.el("shop").textContent, /📦|🎁|\bkutu|\bbox|\bcaja|\bkiste|\bboîte/i, kod);
    assert.deepEqual([...o.w.gameText.missing], []);
  }
});
