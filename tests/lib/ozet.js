"use strict";

// node:test raporlayıcısı: normal geçen, bilinen hata ve beklenmeyen başarısızı ayrı sayar.
// GitHub Actions'ta aynı özeti iş sayfasına da yazar.

const fs = require("node:fs");
const {ON_EK} = require("./bilinen");

module.exports = async function* ozet(olaylar) {
  const say = {normal: 0, bilinen: 0, atlanan: 0};
  const kalanlar = [];
  for await (const {type, data} of olaylar) {
    if (type !== "test:pass" && type !== "test:fail") continue;
    if (data.details?.type === "suite") continue;
    if (type === "test:fail") kalanlar.push(data.name);
    else if (data.skip !== undefined || data.todo !== undefined) say.atlanan++;
    else if (data.name.startsWith(ON_EK)) say.bilinen++;
    else say.normal++;
  }
  const satirlar = [
    "| Sonuç | Sayı |", "|---|---:|",
    `| Normal geçen | ${say.normal} |`,
    `| Bilinen hata (düzeltilmeyi bekliyor) | ${say.bilinen} |`,
    `| Beklenmeyen başarısız | ${kalanlar.length} |`,
    `| Atlanan | ${say.atlanan} |`
  ];
  if (kalanlar.length) satirlar.push("", "Beklenmeyen başarısızlar:", ...kalanlar.map(k => "- " + k));
  const metin = "\n### Test özeti\n\n" + satirlar.join("\n") + "\n";
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, metin);
  yield metin;
};
