"use strict";

// Denge ve çizim ölçümlerini Markdown olarak yazar: npm run rapor
// Oranlar sabit tohumla üretilir ve her makinede aynıdır. Süreler makineye göre değişir.

const {ac} = require("./lib/oyun");
const {TOHUM, NOKTALAR, DAGILIM, golOrani, macOranlari, enIyiBirlesim, sinirlar, sutHesabi} = require("./lib/denge");

const makeShot = sutHesabi();
const yuzde = o => "%" + (o * 100).toFixed(1).replace(".", ",");
const ms = s => s.toFixed(1).replace(".", ",");

console.log(`Tohum: ${TOHUM}\n`);
console.log("### Ana oyunda gol oranı (kaleci rastgele anda, hücre başına 40.000 şut)\n");
const gucler = [33, 68, 93, 100];
console.log("| Hedef | " + gucler.map(g => "Güç %" + g).join(" | ") + " |\n|---|" + gucler.map(() => "---:|").join(""));
let enPay = 0;
for (const [ad, nokta] of Object.entries(NOKTALAR)) {
  console.log(`| ${ad} (${nokta.x}, ${nokta.y}) | ` + gucler.map(g => {
    const s = golOrani(makeShot, nokta, g);
    if (s.oran > 0 && s.oran < 1) enPay = Math.max(enPay, s.pay);
    return yuzde(s.oran);
  }).join(" | ") + " |");
}
console.log(`\n%95 güven payı en fazla ±${ms(enPay)} puan.\n`);

console.log("### Yüksekliğe göre gol oranı (güç %68, kaleci rastgele anda)\n");
console.log("| y | x=260 | x=410 | x=560 |\n|---:|---:|---:|---:|");
for (const y of [126, 128, 130, 131, 140, 195, 265, 271, 272, 275, 279]) {
  console.log(`| ${y} | ` + [260, 410, 560].map(x => yuzde(golOrani(makeShot, {x, y}, 68, {n: 10000}).oran)).join(" | ") + " |");
}

console.log("\n### Maç ve turnuva (güç %68, 200.000 maç, kurtarış yönü rastgele)\n");
console.log("| Hep aynı nokta | Galibiyet | Beraberlik | Mağlubiyet | Turnuva |\n|---|---:|---:|---:|---:|");
for (const [ad, n] of [["orta", {x: 410, y: 195}], ["kenar", {x: 530, y: 200}], ["köşe", {x: 565, y: 195}]]) {
  const m = macOranlari(makeShot, n, 68);
  console.log(`| ${ad} (${n.x}, ${n.y}) | ${[m.galibiyet, m.beraberlik, m.maglubiyet, m.turnuva].map(yuzde).join(" | ")} |`);
}

const sinir = sinirlar();
for (const [ad, dagilim] of [["Ana oyun", DAGILIM.ana], ["Maç", DAGILIM.mac]]) {
  const e = enIyiBirlesim(makeShot, sinir, dagilim);
  console.log(`\n${ad}: taranan ${e.denenen} birleşimin en avantajlısı (${e.x}, ${e.y}) güç %${e.guc}, ${yuzde(e.oran)} (bağımsız ${e.n} şutla doğrulandı).`);
}
console.log("\nTarama bir örneklemdir; bütün birleşimlerin kanıtı değildir.\n");

console.log("### Çizim\n");
console.log("| İş | Çağrı | Orta değer | %95 |\n|---|---:|---:|---:|");
const o = ac();
function olc(ad, is, tuval, n) {
  is(); // ilk çalıştırma tuvali hazırlar
  o.cizim.toplam = 0;
  is();
  const cagri = o.cizim.toplam, sureler = [];
  for (let i = 0; i < n + 10; i++) {
    const t = process.hrtime.bigint();
    is();
    o.raster(tuval); // bekleyen çizimleri piksele döker
    if (i >= 10) sureler.push(Number(process.hrtime.bigint() - t) / 1e6);
  }
  sureler.sort((a, b) => a - b);
  console.log(`| ${ad} | ${cagri} | ${ms(sureler[n >> 1])} ms | ${ms(sureler[Math.floor(n * 0.95)])} ms |`);
}
olc("Penaltı karesi", () => o.oyun.draw(), "field", 200);
olc("Frikik karesi", () => o.oyun.drawFree(), "freeField", 200);
olc("Stadyumu yeniden çizme + kare", () => { o.oyun.buildStadium(); o.oyun.draw(); }, "field", 40);
console.log("\nSüreler bu makinenin işlemcisinde, ekran kartı olmadan ölçüldü. Telefon FPS'i değildir.");
