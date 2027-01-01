"use strict";

// Sürüm numarası, dosya damgaları ve docs/DURUM.md aynı şeyi söylesin diye (K-040).

const fs = require("node:fs");
const path = require("node:path");
const {createHash} = require("node:crypto");
const {betikler, KOK} = require("./oyun");

const SAYFA = path.join(KOK, "index.html"), DURUM = path.join(KOK, "docs/DURUM.md"), SESLER = path.join(KOK, "sesler");
const ETIKET = /(<small id="surum"[^>]*>v)([^<]*)(<\/small>)/;
const DAMGA = /(\?v=)([^"]*)(")/g;
const SATIR = ad => new RegExp(`(\\| ${ad} \\| \`?)([^\`|]*?)(\`? \\|)`);
const SATIRLAR = {surum: SATIR("Sürüm"), pr: SATIR("Son oyun değişikliği"), iz: SATIR("Parmak izi")};
const oku = yol => fs.readFileSync(yol, "utf8");

// Oyuncuya giden dosyaların özeti. Sürüm numarasının kendisi sayılmaz; yoksa numara değişince özet de değişirdi.
function parmakIzi() {
  const sayfa = oku(SAYFA), ozet = createHash("sha256");
  ozet.update(sayfa.replace(ETIKET, "$1$3").replace(DAMGA, "$1$3"));
  for (const ad of fs.readdirSync(SESLER, {recursive: true}).map(a => a.split(path.sep).join("/")).sort()) if (ad.includes(".")) ozet.update("\0" + ad + "\0").update(fs.readFileSync(path.join(SESLER, ad)));
  for (const ad of ["style.css", ...betikler(sayfa)]) ozet.update("\0" + ad + "\0" + oku(path.join(KOK, ad)));
  return ozet.digest("hex").slice(0, 12);
}

function durum() {
  const sayfa = oku(SAYFA), belge = oku(DURUM), al = ad => belge.match(SATIRLAR[ad])?.[2];
  return {ekran: sayfa.match(ETIKET)?.[2], damgalar: [...sayfa.matchAll(DAMGA)].map(d => d[2]), surum: al("surum"), pr: al("pr"), iz: al("iz")};
}

// Sayfayı ve durum dosyasının tablosunu yazar. Durum dosyasının kalanını yazan kişi gözden geçirir.
function yaz(pr) {
  const surum = "2.0." + pr;
  fs.writeFileSync(SAYFA, oku(SAYFA).replace(ETIKET, `$1${surum}$3`).replace(DAMGA, `$1${surum}$3`));
  fs.writeFileSync(DURUM, oku(DURUM).replace(SATIRLAR.surum, `$1${surum}$3`).replace(SATIRLAR.pr, `$1#${pr}$3`).replace(SATIRLAR.iz, `$1${parmakIzi()}$3`));
  return durum();
}

module.exports = {durum, parmakIzi, yaz};
