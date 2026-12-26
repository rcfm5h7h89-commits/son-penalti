"use strict";

// bilinenHata yardımcısının kendi testleri: yanlış nedenle yeşil olmamalı.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {denetle} = require("./lib/bilinen");

const bozuk = {hedef: () => ({dogru: false, gorulen: "nişan 410 → 384"}), beklenen: /410 → 384/};

test("Yardımcı: beklenen hata kabul edilir ve belirtisi döner", async () => {
  assert.equal(await denetle("X", bozuk), "nişan 410 → 384");
});

test("Yardımcı: beklenmedik başarı testi düşürür", async () => {
  await assert.rejects(denetle("X", {...bozuk, hedef: () => ({dogru: true, gorulen: "410"})}), {code: "DUZELDI"});
});

test("Yardımcı: başka bir belirti testi düşürür", async () => {
  await assert.rejects(denetle("X", {...bozuk, hedef: () => ({dogru: false, gorulen: "nişan 410 → 0"})}), {code: "DEGISTI"});
});

test("Yardımcı: kurulumdaki AssertionError bilinen hata sayılmaz", async () => {
  await assert.rejects(denetle("X", {...bozuk, kur: () => assert.equal(1, 2)}), assert.AssertionError);
});

test("Yardımcı: hedefteki AssertionError bilinen hata sayılmaz", async () => {
  await assert.rejects(denetle("X", {...bozuk, hedef: () => assert.fail("410 → 384")}), assert.AssertionError);
});

test("Yardımcı: istisna bilinen hata sayılmaz", async () => {
  await assert.rejects(denetle("X", {...bozuk, hedef: () => { throw new TypeError("410 → 384"); }}), TypeError);
});

test("Yardımcı: eksik tanım ve bozuk dönüş değeri reddedilir", async () => {
  await assert.rejects(denetle("X", {hedef: bozuk.hedef}), TypeError);
  await assert.rejects(denetle("X", {...bozuk, hedef: () => false}), TypeError);
});
