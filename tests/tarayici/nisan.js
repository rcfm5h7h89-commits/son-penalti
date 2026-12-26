"use strict";

// Gerçek tarayıcı motorunda nişan kontrolü: npm run tarayici -- chromium|firefox|webkit
//
// Oyun yerel bir sunucudan açılır, gerçek fare veya dokunuş gönderilir ve ekran görüntüsünde
// çizilen nişan halkasının merkezi aranır. Oyunun kendi nişan değeri ayrıca karşılaştırılır.
// Telefon boyutları benzetimdir; gerçek cihaz testi değildir.

const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");
const {loadImage, createCanvas} = require("@napi-rs/canvas");

const KOK = path.resolve(__dirname, "..", "..");
const MOTOR = process.argv[2] || "chromium";
const EN = 820, BOY = 510, ESIK = 2;
const HEDEFLER = [[300, 150], [520, 150], [560, 175], [270, 180]]; // kalecinin gezmediği yerler
const EKRANLAR = [
  {ad: "masaüstü", width: 1440, height: 813},
  {ad: "Poki geniş", width: 1031, height: 580},
  {ad: "Poki orta", width: 836, height: 470},
  {ad: "Poki küçük", width: 640, height: 360},
  {ad: "telefon dik", width: 390, height: 844, dpr: 3, dokunma: true},
  {ad: "küçük telefon dik", width: 360, height: 640, dpr: 2, dokunma: true},
  {ad: "telefon yatay", width: 844, height: 390, dpr: 3, dokunma: true}
];
const TURLER = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8"};

const sunucu = http.createServer((istek, yanit) => {
  const ad = path.basename(new URL(istek.url, "http://x").pathname) || "index.html";
  const dosya = path.join(KOK, ad);
  if (!TURLER[path.extname(ad)] || !fs.existsSync(dosya)) { yanit.writeHead(404).end(); return; }
  yanit.writeHead(200, {"content-type": TURLER[path.extname(ad)]}).end(fs.readFileSync(dosya));
});

// Tuvalin içinde görüntünün gerçekten durduğu yer (CSS pikseli, görünür alana göre).
const goruntuYeri = tuval => tuval.evaluate((el, [en, boy]) => {
  const k = el.getBoundingClientRect(), c = getComputedStyle(el), n = v => parseFloat(v) || 0;
  const sol = k.left + n(c.borderLeftWidth) + n(c.paddingLeft), sag = k.right - n(c.borderRightWidth) - n(c.paddingRight);
  const ust = k.top + n(c.borderTopWidth) + n(c.paddingTop), alt = k.bottom - n(c.borderBottomWidth) - n(c.paddingBottom);
  const olcek = Math.min((sag - sol) / en, (alt - ust) / boy);
  return {olcek, sol: sol + (sag - sol - en * olcek) / 2, ust: ust + (alt - ust - boy * olcek) / 2,
    boslukX: (sag - sol - en * olcek) / 2, boslukY: (alt - ust - boy * olcek) / 2, uyum: c.objectFit};
}, [EN, BOY]);

// Beklenen yerin çevresindeki karenin "sarılığı" (yeşil − mavi). Nişan halkası #e2ff69'dur.
async function sarilik(sayfa, x, y, olcek) {
  const yari = Math.max(24, 45 * olcek);
  const kare = {x: Math.floor(x - yari), y: Math.floor(y - yari), width: Math.ceil(2 * yari), height: Math.ceil(2 * yari)};
  const resim = await loadImage(await sayfa.screenshot({clip: kare}));
  const c = createCanvas(resim.width, resim.height).getContext("2d");
  c.drawImage(resim, 0, 0);
  const {data} = c.getImageData(0, 0, resim.width, resim.height);
  return {deger: Float32Array.from({length: data.length / 4}, (_, i) => data[4 * i + 1] - data[4 * i + 2]), en: resim.width, kare};
}

// Basıştan sonra ortaya çıkan halkanın ağırlık merkezi. İki görüntünün farkına bakıldığı için
// arka plandaki sabit sarı noktalar hesaba girmez.
function yeniHalka(once, sonra, dpr) {
  let sx = 0, sy = 0, toplam = 0, say = 0;
  sonra.deger.forEach((d, i) => {
    const fark = d - once.deger[i];
    if (fark < 35) return;
    sx += fark * (i % sonra.en); sy += fark * Math.floor(i / sonra.en); toplam += fark; say++;
  });
  if (say < 12) return null;
  return {x: sonra.kare.x + (sx / toplam + 0.5) / dpr, y: sonra.kare.y + (sy / toplam + 0.5) / dpr};
}

// Oyunun kendi durumundaki nişan ve sonraki iki karenin çizilmesi.
const nisanOku = (sayfa, saha) => sayfa.evaluate(ana => {
  const n = ana ? aim : matchState.aim; // oyunun üst düzey değişkenleri
  return {x: n.x, y: n.y};
}, saha === "ana");
const ikiKare = sayfa => sayfa.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r()))));

async function main() {
  await new Promise(r => sunucu.listen(0, "127.0.0.1", r));
  const adres = `http://127.0.0.1:${sunucu.address().port}/`;
  const tarayici = await playwright[MOTOR].launch();
  const satirlar = [], hatalar = [];
  const resimler = path.join(__dirname, "cikti");
  fs.mkdirSync(resimler, {recursive: true});

  for (const e of EKRANLAR) {
    const dpr = e.dpr ?? 1;
    const baglam = await tarayici.newContext({viewport: {width: e.width, height: e.height}, deviceScaleFactor: dpr, hasTouch: !!e.dokunma, locale: "tr-TR"});
    const sayfa = await baglam.newPage();
    sayfa.on("pageerror", h => hatalar.push(`${e.ad}: sayfa hatası: ${h.message}`));
    await sayfa.goto(adres);
    for (const [saha, secici] of [["ana", "#field"], ["maç", "#matchField"]]) {
      if (saha === "maç") await sayfa.locator("#openMatch").click();
      const tuval = sayfa.locator(secici);
      let enKotu = 0, enKotuHesap = 0;
      const bas = (x, y) => e.dokunma ? sayfa.touchscreen.tap(x, y) : sayfa.mouse.click(x, y);
      await tuval.evaluate(el => el.scrollIntoView({block: "center"}));
      await ikiKare(sayfa);
      const k = await goruntuYeri(tuval);
      for (const [hx, hy] of HEDEFLER) {
        // Tam piksele basılır: Firefox fare konumunu tam sayıya yuvarlıyor, bu fark oyunun hatası değil.
        const x = Math.round(k.sol + hx * k.olcek), y = Math.round(k.ust + hy * k.olcek);
        const once = await sarilik(sayfa, x, y, k.olcek);
        await bas(x, y);
        let m = null;
        for (let deneme = 0; deneme < 10 && !m; deneme++) {
          await ikiKare(sayfa);
          m = yeniHalka(once, await sarilik(sayfa, x, y, k.olcek), dpr);
        }
        const n = await nisanOku(sayfa, saha);
        const sapma = m ? Math.hypot(m.x - x, m.y - y) : Infinity, hesap = Math.hypot(k.sol + n.x * k.olcek - x, k.ust + n.y * k.olcek - y);
        enKotu = Math.max(enKotu, sapma);
        enKotuHesap = Math.max(enKotuHesap, hesap);
        if (!(sapma <= ESIK && hesap <= ESIK)) hatalar.push(`${e.ad}, ${saha}: (${hx}, ${hy}) ekranda ${sapma.toFixed(1)} px, hesapta ${hesap.toFixed(1)}`);
      }
      await sayfa.screenshot({path: path.join(resimler, `${MOTOR}-${e.width}x${e.height}-${saha === "ana" ? "ana" : "mac"}.png`)});

      // Boş alan varsa oraya basmak nişanı oynatmamalı.
      let bos = "boşluk yok";
      if (k.boslukX >= 6 || k.boslukY >= 6) {
        const bx = k.boslukX >= 6 ? k.sol - k.boslukX / 2 : k.sol + 100 * k.olcek;
        const by = k.boslukX >= 6 ? k.ust + 60 * k.olcek : k.ust - k.boslukY / 2;
        const once = await nisanOku(sayfa, saha);
        await bas(bx, by);
        await ikiKare(sayfa);
        const sonra = await nisanOku(sayfa, saha);
        const tamam = once.x === sonra.x && once.y === sonra.y;
        bos = tamam ? "nişan yerinde kaldı" : "NİŞAN OYNADI";
        if (!tamam) hatalar.push(`${e.ad}, ${saha}: boş alana basınca nişan oynadı`);
      }
      satirlar.push(`| ${e.ad} ${e.width}×${e.height}${dpr > 1 ? ` @${dpr}x` : ""} | ${saha} | ${Number.isFinite(enKotu) ? enKotu.toFixed(2).replace(".", ",") + " px" : "halka bulunamadı"} | ${enKotuHesap.toFixed(2).replace(".", ",")} px | ${bos} |`);
    }
    await baglam.close();
  }
  const surum = tarayici.version();
  await tarayici.close();
  sunucu.close();

  const metin = [`### Nişan, gerçek tarayıcı motoru: ${MOTOR} ${surum}`, "", "| Ekran | Saha | Ekranda en büyük sapma | Oyun hesabında | Boş alana basınca |", "|---|---|---:|---:|---|", ...satirlar,
    "", hatalar.length ? "**Kalan:**\n" + hatalar.map(h => "- " + h).join("\n") : "Bütün kontroller geçti.", ""].join("\n");
  console.log(metin);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, metin);
  process.exitCode = hatalar.length ? 1 : 0;
}

main().catch(h => { console.error(h); process.exit(1); });
