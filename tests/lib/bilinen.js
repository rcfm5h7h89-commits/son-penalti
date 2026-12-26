"use strict";

const {test} = require("node:test");

// Denetimde bulunan ve henüz düzeltilmemiş hatalar.
//
//   bilinenHata("P1-7", "doğru davranışın adı", {
//     kur:      () => ...                      senaryoyu hazırlar; burada her hata testi düşürür
//     hedef:    durum => ({dogru, gorulen})    tek kontrol: doğru davranış var mı, ne görüldü
//     beklenen: /.../                          bugünkü hatanın belirli belirtisi
//   });
//
// Yalnızca "dogru: false" ve beklenen belirtiye uyan sonuç bilinen hata sayılır.
// AssertionError dahil hiçbir istisna bilinen hata sayılmaz.

const ON_EK = "BİLİNEN HATA ";

class BilinenHataSapmasi extends Error {
  constructor(kod, mesaj) {
    super(mesaj);
    this.name = "BilinenHataSapmasi";
    this.code = kod;
  }
}

async function denetle(no, {kur = () => undefined, hedef, beklenen}) {
  if (typeof hedef !== "function" || !(beklenen instanceof RegExp)) {
    throw new TypeError(`${no}: hedef işlevi ve beklenen belirti (RegExp) zorunlu`);
  }
  const durum = await kur();
  const sonuc = await hedef(durum);
  if (typeof sonuc?.dogru !== "boolean" || typeof sonuc.gorulen !== "string") {
    throw new TypeError(`${no}: hedef {dogru, gorulen} döndürmeli`);
  }
  if (sonuc.dogru) {
    throw new BilinenHataSapmasi("DUZELDI", `${no} artık görülmüyor (${sonuc.gorulen}). bilinenHata(...) yerine test(...) kullan.`);
  }
  if (!beklenen.test(sonuc.gorulen)) {
    throw new BilinenHataSapmasi("DEGISTI", `${no} başka türlü bozuk. Beklenen ${beklenen}, görülen: ${sonuc.gorulen}`);
  }
  return sonuc.gorulen;
}

function bilinenHata(no, ad, tanim) {
  test(`${ON_EK}${no}: ${ad}`, async t => { t.diagnostic(await denetle(no, tanim)); });
}

module.exports = {bilinenHata, denetle, BilinenHataSapmasi, ON_EK};
