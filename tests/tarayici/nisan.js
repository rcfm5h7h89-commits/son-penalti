"use strict";

// Gerçek tarayıcı motorunda nişan kontrolü: npm run tarayici -- chromium|firefox|webkit
//
// Oyun yerel bir sunucudan açılır, gerçek fare veya dokunuş gönderilir ve ekran görüntüsünde
// çizilen nişan halkasının merkezi aranır. Ölçüm oyunun kendi hesabına değil piksellere dayanır.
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

// Nişan halkasının (#e2ff69) merkezi, beklenen yerin çevresindeki karede.
async function halkaMerkezi(sayfa, x, y, olcek, dpr) {
  const yari = Math.max(24, 45 * olcek);
  const kare = {x: Math.floor(x - yari), y: Math.floor(y - yari), width: Math.ceil(2 * yari), height: Math.ceil(2 * yari)};
  const resim = await loadImage(await sayfa.screenshot({clip: kare}));
  const c = createCanvas(resim.width, resim.height).getContext("2d");
  c.drawImage(resim, 0, 0);
  const {data} = c.getImageData(0, 0, resim.width, resim.height);
  let enAzX = Infinity, enCokX = -1, enAzY = Infinity, enCokY = -1, say = 0;
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    if (g < 205 || r < 165 || b > 160 || g - b < 80 || r > g) continue;
    const px = (i / 4) % resim.width, py = Math.floor(i / 4 / resim.width);
    say++;
    enAzX = Math.min(enAzX, px); enCokX = Math.max(enCokX, px);
    enAzY = Math.min(enAzY, py); enCokY = Math.max(enCokY, py);
  }
  if (say < 8) return null;
  return {x: kare.x + (enAzX + enCokX + 1) / 2 / dpr, y: kare.y + (enAzY + enCokY + 1) / 2 / dpr};
}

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
      let enKotu = 0;
      const bas = (x, y) => e.dokunma ? sayfa.touchscreen.tap(x, y) : sayfa.mouse.click(x, y);
      const yer = async () => {
        await tuval.evaluate(el => el.scrollIntoView({block: "center"}));
        return goruntuYeri(tuval);
      };
      let k = await yer();
      for (const [hx, hy] of HEDEFLER) {
        const x = k.sol + hx * k.olcek, y = k.ust + hy * k.olcek;
        await bas(x, y);
        await sayfa.waitForTimeout(120);
        const m = await halkaMerkezi(sayfa, x, y, k.olcek, dpr);
        const sapma = m ? Math.hypot(m.x - x, m.y - y) : Infinity;
        enKotu = Math.max(enKotu, sapma);
        if (!(sapma <= ESIK)) hatalar.push(`${e.ad}, ${saha}: (${hx}, ${hy}) sapma ${sapma.toFixed(1)} px`);
      }
      await sayfa.screenshot({path: path.join(resimler, `${MOTOR}-${e.width}x${e.height}-${saha === "ana" ? "ana" : "mac"}.png`)});

      // Boş alan varsa oraya basmak nişanı oynatmamalı.
      let bos = "boşluk yok";
      if (k.boslukX >= 6 || k.boslukY >= 6) {
        const [sx, sy] = HEDEFLER.at(-1);
        const bx = k.boslukX >= 6 ? k.sol - k.boslukX / 2 : k.sol + 100 * k.olcek;
        const by = k.boslukX >= 6 ? k.ust + 60 * k.olcek : k.ust - k.boslukY / 2;
        await bas(bx, by);
        await sayfa.waitForTimeout(120);
        const x = k.sol + sx * k.olcek, y = k.ust + sy * k.olcek;
        const m = await halkaMerkezi(sayfa, x, y, k.olcek, dpr);
        const tamam = m && Math.hypot(m.x - x, m.y - y) <= ESIK;
        bos = tamam ? "nişan yerinde kaldı" : "NİŞAN OYNADI";
        if (!tamam) hatalar.push(`${e.ad}, ${saha}: boş alana basınca nişan oynadı`);
      }
      satirlar.push(`| ${e.ad} ${e.width}×${e.height}${dpr > 1 ? ` @${dpr}x` : ""} | ${saha} | ${Number.isFinite(enKotu) ? enKotu.toFixed(2).replace(".", ",") + " px" : "halka bulunamadı"} | ${bos} |`);
    }
    await baglam.close();
  }
  const surum = tarayici.version();
  await tarayici.close();
  sunucu.close();

  const metin = [`### Nişan, gerçek tarayıcı motoru: ${MOTOR} ${surum}`, "", "| Ekran | Saha | En büyük sapma | Boş alana basınca |", "|---|---|---:|---|", ...satirlar,
    "", hatalar.length ? "**Kalan:**\n" + hatalar.map(h => "- " + h).join("\n") : "Bütün kontroller geçti.", ""].join("\n");
  console.log(metin);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, metin);
  process.exitCode = hatalar.length ? 1 : 0;
}

main().catch(h => { console.error(h); process.exit(1); });
