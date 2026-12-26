"use strict";

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {NOKTALAR, golOrani, macOranlari, enIyiBirlesim, sutHesabi} = require("./lib/denge");
const {bilinenHata} = require("./lib/bilinen");

const makeShot = sutHesabi();
const yuzde = o => "%" + (o * 100).toFixed(1);

test("Simülasyon aynı tohumla aynı sonucu verir", () => {
  assert.deepEqual(golOrani(makeShot, NOKTALAR.orta, 68), golOrani(makeShot, NOKTALAR.orta, 68));
});

test("Varsayılan orta şut hedef aralıkta (%35–50)", t => {
  const s = golOrani(makeShot, NOKTALAR.orta, 68);
  t.diagnostic(yuzde(s.oran));
  assert.ok(s.oran >= 0.35 && s.oran <= 0.5, yuzde(s.oran));
});

bilinenHata("P0-2", "ana oyunda en avantajlı sabit birleşim %90'ı aşmaz", () => {
  const e = enIyiBirlesim(makeShot);
  assert.ok(e.oran <= 0.9, `(${e.x}, ${e.y}) güç ${e.guc}: ${yuzde(e.oran)}`);
});

bilinenHata("P0-2", "maçta en avantajlı sabit birleşim %90'ı aşmaz", () => {
  const e = enIyiBirlesim(makeShot, {kaleci: () => 410, turlar: 3});
  assert.ok(e.oran <= 0.9, `(${e.x}, ${e.y}) güç ${e.guc}: ${yuzde(e.oran)}`);
});

bilinenHata("P0-2", "hep köşeye atan oyuncu maç kaybedebilir", () => {
  const m = macOranlari(makeShot, {x: 565, y: 195}, 68);
  assert.ok(m.maglubiyet > 0, `mağlubiyet ${yuzde(m.maglubiyet)}, turnuva ${yuzde(m.turnuva)}`);
});

bilinenHata("P0-2", "sağ ve sol taraf 1 puandan az farklı", () => {
  const sol = golOrani(makeShot, NOKTALAR["sol alt"], 68), sag = golOrani(makeShot, NOKTALAR["sağ alt"], 68);
  assert.ok(Math.abs(sag.oran - sol.oran) < 0.01, `sol ${yuzde(sol.oran)}, sağ ${yuzde(sag.oran)}`);
});
