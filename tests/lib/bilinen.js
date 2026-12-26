"use strict";

const {test} = require("node:test");
const assert = require("node:assert/strict");

// Denetimde bulunan ve henüz düzeltilmemiş hatalar.
// İçindeki kontrol DOĞRU davranışı tarif eder ve bugün başarısız olması beklenir.
// - Hata duruyorsa: test geçer, "BİLİNEN HATA" olarak görünür.
// - Hata düzelirse: test kalır ve normal teste çevrilmesini ister.
// - Kontrol başka bir nedenle bozulursa: test kalır, hata gizlenmez.
function bilinenHata(no, ad, kontrol) {
  test(`BİLİNEN HATA ${no}: ${ad}`, async t => {
    try {
      await kontrol(t);
    } catch (e) {
      if (!(e instanceof assert.AssertionError)) throw e;
      t.diagnostic(e.message.split("\n")[0]);
      return;
    }
    assert.fail(`${no} artık görülmüyor. bilinenHata(...) yerine test(...) kullan.`);
  });
}

// Senaryonun kurulduğunu doğrular. AssertionError atmaz; bu yüzden kurulum bozulursa
// sonuç "bilinen hata" sayılmaz, test kalır.
function kosul(dogru, aciklama) {
  if (!dogru) throw new Error("senaryo kurulamadı: " + aciklama);
}

module.exports = {bilinenHata, kosul};
