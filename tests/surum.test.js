"use strict";

// Ekrandaki sürüm numarası ve docs/DURUM.md geride kalamaz (K-040).

const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {betikler, KOK} = require("./lib/oyun");
const {durum, parmakIzi} = require("./lib/surum");

const oku = ad => fs.readFileSync(path.join(KOK, ad), "utf8");

test("Ekrandaki sürüm, dosya damgaları ve durum dosyası aynı numarayı söylüyor", () => {
  const d = durum();
  assert.match(d.ekran ?? "", /^2\.0\.[1-9]\d*$/);
  assert.equal(d.damgalar.length, betikler(oku("index.html")).length + 1);
  assert.deepEqual([...new Set(d.damgalar)], [d.ekran]);
  assert.equal(d.surum, d.ekran);
  assert.equal(d.pr, "#" + d.ekran.split(".")[2]);
});

test("Oyun dosyaları değişince sürüm ve durum dosyası da yenilenmiş", () => {
  assert.equal(durum().iz, parmakIzi(), "Oyun dosyaları değişmiş. tests/ içinde `npm run surum -- <PR numarası>` çalıştır, sonra docs/DURUM.md'nin kalanını gözden geçir.");
});

test("Kontrol listesi, oyunda olmayan bir düğmeyi denetmiyor", () => {
  const oyun = ["index.html", ...betikler(oku("index.html"))].map(oku).join("\n"), disarida = ["Hareketi azalt", "Neden kaçtı?"]; // telefon ayarı, oyuncuya sorulan soru
  const maddeler = oku("docs/YAYIN-KONTROL.md").split("\n").filter(s => /^- \[[ x]\]/.test(s));
  assert.ok(maddeler.length > 20);
  for (const madde of maddeler) {
    for (const [, ad] of madde.matchAll(/"([^"]+)"/g)) assert.ok(disarida.includes(ad) || oyun.includes(ad), `Oyunda "${ad}" yok: ${madde}`);
    assert.doesNotMatch(madde, /Şut çek|güç çubuğu|\boklar/i, "Bu denetimler K-035 ile kalktı");
  }
});
