"use strict";

// Çözünürlük sınırını (maxDetail, K-021) yalnızca ölçüm için bellekte değiştirir; depodaki oyun kodu aynı kalır.
const SINIR = /const maxDetail=[\d.]+;/g;
module.exports = sinir => kod => {
  if (kod.match(SINIR)?.length !== 1) throw new Error("maxDetail bulunamadı");
  return kod.replace(SINIR, `const maxDetail=${sinir};`);
};
