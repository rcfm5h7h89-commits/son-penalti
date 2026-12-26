"use strict";

// Denge ve çizim ölçümlerini Markdown olarak yazar: npm run rapor
// Oranlar sabit tohumla üretilir ve her makinede aynıdır. Süreler makineye göre değişir.

const {ac} = require("./lib/oyun");
const {TOHUM, NOKTALAR, DAGILIM, golOrani, zamanliGolOrani, macOranlari, frikikOrani, enIyiBirlesim, sinirlar, sutHesabi} = require("./lib/denge");
const sinirla = require("./lib/sinir");

const h = sutHesabi();
const yuzde = o => "%" + (o * 100).toFixed(1).replace(".", ",");
const ms = s => s.toFixed(1).replace(".", ",");

console.log(`Tohum: ${TOHUM}\n`);
const gucler = [33, 50, 68, 80, 93, 100];
let enPay = 0;
function tablo(baslik, oran) {
  console.log(`### ${baslik}\n`);
  console.log("| Hedef | " + gucler.map(g => "Güç %" + g).join(" | ") + " |\n|---|" + gucler.map(() => "---:|").join(""));
  for (const [ad, nokta] of Object.entries(NOKTALAR)) {
    console.log(`| ${ad} (${nokta.x}, ${nokta.y}) | ` + gucler.map(g => {
      const s = oran(nokta, g);
      if (s.oran > 0 && s.oran < 1) enPay = Math.max(enPay, s.pay);
      return yuzde(s.oran);
    }).join(" | ") + " |");
  }
  console.log("");
}
tablo("Ana oyunda gol oranı (kaleci rastgele anda, hücre başına 40.000 şut)", (n, g) => golOrani(h, n, g));
tablo("Maçta gol oranı (kaleci ortada başlar)", (n, g) => golOrani(h, n, g, DAGILIM.mac));
tablo("Frikikte gol oranı", (n, g) => frikikOrani(h, sinirlar().goal, n, g));
console.log(`%95 güven payı en fazla ±${ms(enPay)} puan.\n`);

console.log("### Kaleciyi izleyen oyuncu (ana oyun, kaleci en soldayken sağa, güç %68)\n");
console.log("| Hedef | Rastgele anda | ±0,2 sn | ±0,1 sn |\n|---|---:|---:|---:|");
for (const x of [530, 550, 572]) console.log(`| (${x}, 200) | ${[golOrani(h, {x, y: 200}, 68), zamanliGolOrani(h, {x, y: 200}, 68, 0.2), zamanliGolOrani(h, {x, y: 200}, 68, 0.1)].map(s => yuzde(s.oran)).join(" | ")} |`);
console.log("");

console.log("### Yüksekliğe göre gol oranı (güç %68, kaleci rastgele anda)\n");
console.log("| y | x=260 | x=410 | x=560 |\n|---:|---:|---:|---:|");
for (const y of [126, 130, 140, 195, 265, 272, 279]) {
  console.log(`| ${y} | ` + [260, 410, 560].map(x => yuzde(golOrani(h, {x, y}, 68, {n: 10000}).oran)).join(" | ") + " |");
}

console.log("\n### Maç ve turnuva (güç %68, 200.000 maç, kurtarış yönü rastgele)\n");
console.log("| Hep aynı nokta | Galibiyet | Beraberlik | Mağlubiyet | Turnuva |\n|---|---:|---:|---:|---:|");
for (const [ad, n] of [["orta", {x: 410, y: 195}], ["kenar", {x: 530, y: 200}], ["köşe", {x: 565, y: 195}], ["üst köşe", {x: 560, y: 140}]]) {
  const m = macOranlari(h, n, 68);
  console.log(`| ${ad} (${n.x}, ${n.y}) | ${[m.galibiyet, m.beraberlik, m.maglubiyet, m.turnuva].map(yuzde).join(" | ")} |`);
}

const sinir = sinirlar();
for (const [ad, dagilim] of [["Ana oyun", DAGILIM.ana], ["Maç", DAGILIM.mac]]) {
  const e = enIyiBirlesim(h, sinir, dagilim);
  console.log(`\n${ad}: taranan ${e.denenen} birleşimin en avantajlısı (${e.x}, ${e.y}) güç %${e.guc}, ${yuzde(e.oran)} (bağımsız ${e.n} şutla doğrulandı).`);
}
console.log("\nTarama bir örneklemdir; bütün birleşimlerin kanıtı değildir.\n");

console.log("### Çizim\n");
console.log("| İş | Çağrı | Orta değer | %95 |\n|---|---:|---:|---:|");
let o = ac();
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
// Oyundaki sınır 1,5× (K-021); 2× satırı yalnızca karşılaştırma içindir.
for (const [ad, yogunluk] of [["1,5×", 1.5], ["2×", 2]]) {
  o = ac({kodDegistir: (kod, dosya) => dosya.startsWith("game-") ? sinirla(yogunluk)(kod) : kod});
  for (const id of ["field", "freeField"]) o.boyutla(id, 820, 510, yogunluk);
  olc(`Penaltı karesi, ${ad} çözünürlük`, () => o.oyun.draw(), "field", 100);
  olc(`Frikik karesi, ${ad} çözünürlük`, () => o.oyun.drawFree(), "freeField", 100);
  olc(`Stadyumu yeniden çizme + kare, ${ad}`, () => { o.oyun.buildStadium(); o.oyun.draw(); }, "field", 20);
}
console.log("\nSüreler bu makinenin işlemcisinde, ekran kartı olmadan ölçüldü. Telefon FPS'i değildir.");
