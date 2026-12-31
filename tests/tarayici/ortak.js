"use strict";

// Gerçek tarayıcı ölçümlerinin ortak parçaları: yerel sunucu, ekran boyutları, saha geometrisi.
// Telefon boyutları benzetimdir; gerçek cihaz testi değildir.

const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const KOK = path.resolve(__dirname, "..", "..");
const RESIMLER = path.join(__dirname, "cikti");
const EN = 820, BOY = 510; // oyunun mantıksal koordinatları
const TURLER = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8"};

const EKRANLAR = [
  {ad: "masaüstü", width: 1440, height: 813},
  {ad: "Poki geniş", width: 1031, height: 580, zorunlu: true},
  {ad: "Poki orta", width: 836, height: 470, zorunlu: true},
  {ad: "Poki küçük", width: 640, height: 360, zorunlu: true},
  {ad: "telefon dik", width: 390, height: 844, dpr: 3, dokunma: true, zorunlu: true},
  {ad: "küçük telefon dik", width: 360, height: 640, dpr: 2, dokunma: true, zorunlu: true},
  {ad: "telefon yatay", width: 844, height: 390, dpr: 3, dokunma: true, zorunlu: true}
];

// Tarayıcıyı ve oyunu sunan yerel sunucuyu açar; iş bitince ikisini de kapatır.
async function oturum(motor, is) {
  fs.mkdirSync(RESIMLER, {recursive: true});
  const gomulu = await (await import("../../chatgpt-app/oyun.mjs")).gameHtml(); // tek dosyalık sayfa (K-008)
  const sunucu = http.createServer((istek, yanit) => {
    const ad = path.basename(new URL(istek.url, "http://x").pathname) || "index.html";
    if (ad === "gomulu") { yanit.writeHead(200, {"content-type": TURLER[".html"]}).end(gomulu); return; }
    const dosya = path.join(KOK, ad);
    if (!TURLER[path.extname(ad)] || !fs.existsSync(dosya)) { yanit.writeHead(404).end(); return; }
    yanit.writeHead(200, {"content-type": TURLER[path.extname(ad)]}).end(fs.readFileSync(dosya));
  });
  await new Promise(r => sunucu.listen(0, "127.0.0.1", r));
  const tarayici = await playwright[motor].launch();
  try {
    return await is({tarayici, ac: async (e, {dil = "tr-TR", hata, kodDegistir, yol = ""}) => {
      const baglam = await tarayici.newContext({viewport: {width: e.width, height: e.height}, deviceScaleFactor: e.dpr ?? 1, hasTouch: !!e.dokunma, locale: dil});
      const sayfa = await baglam.newPage();
      sayfa.on("pageerror", h => hata(`${e.ad}: sayfa hatası: ${h.message}`));
      // Oyun kodunu yalnızca bu sayfaya giderken değiştirir; depodaki dosya aynı kalır.
      if (kodDegistir) await sayfa.route(/game-[^/]*\.js/, async istek => {
        const yanit = await istek.fetch();
        await istek.fulfill({response: yanit, body: kodDegistir(await yanit.text())});
      });
      await sayfa.goto(`http://127.0.0.1:${sunucu.address().port}/${yol}`);
      await ikiKare(sayfa);
      return {baglam, sayfa};
    }});
  } finally {
    await tarayici.close();
    sunucu.close();
  }
}

// Tuvalin içinde görüntünün gerçekten durduğu yer (CSS pikseli, görünür alana göre).
const goruntuYeri = tuval => tuval.evaluate((el, [en, boy]) => {
  const k = el.getBoundingClientRect(), c = getComputedStyle(el), n = v => parseFloat(v) || 0;
  const sol = k.left + n(c.borderLeftWidth) + n(c.paddingLeft), sag = k.right - n(c.borderRightWidth) - n(c.paddingRight);
  const ust = k.top + n(c.borderTopWidth) + n(c.paddingTop), alt = k.bottom - n(c.borderBottomWidth) - n(c.paddingBottom);
  const olcek = Math.min((sag - sol) / en, (alt - ust) / boy);
  return {olcek, sol: sol + (sag - sol - en * olcek) / 2, ust: ust + (alt - ust - boy * olcek) / 2,
    boslukX: (sag - sol - en * olcek) / 2, boslukY: (alt - ust - boy * olcek) / 2};
}, [EN, BOY]);

const ikiKare = sayfa => sayfa.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
const ekranAdi = e => `${e.ad} ${e.width}×${e.height}${e.dpr > 1 ? ` @${e.dpr}x` : ""}`;

// Sonucu günlüğe ve GitHub özetine yazar; hata varsa çıkış kodunu 1 yapar.
function bitir(satirlar, hatalar) {
  const metin = [...satirlar, "", hatalar.length ? `**Kalan (${hatalar.length}):**\n` + hatalar.map(h => "- " + h).join("\n") : "Bütün kontroller geçti.", ""].join("\n");
  console.log(metin);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, metin + "\n");
  process.exitCode = hatalar.length ? 1 : 0;
}

module.exports = {EKRANLAR, EN, BOY, RESIMLER, oturum, goruntuYeri, ikiKare, ekranAdi, bitir};
