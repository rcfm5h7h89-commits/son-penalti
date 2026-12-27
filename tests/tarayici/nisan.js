"use strict";

// Gerçek tarayıcı motorunda nişan kontrolü: npm run tarayici -- chromium|firefox|webkit
//
// Oyun yerel bir sunucudan açılır, gerçek fare veya dokunuş gönderilir ve ekran görüntüsünde
// çizilen nişan halkasının merkezi aranır. Oyunun kendi nişan değeri ayrıca karşılaştırılır.
// Sayfa hiç kaydırılmaz: basılacak nokta ekranda değilse kontrol kalır.

const path = require("node:path");
const {loadImage, createCanvas} = require("@napi-rs/canvas");
const {EKRANLAR, RESIMLER, oturum, goruntuYeri, ikiKare, ekranAdi, bitir} = require("./ortak");

const MOTOR = process.argv[2] || "chromium";
const ESIK = 2;
const HEDEFLER = [[300, 150], [520, 150], [560, 175], [270, 180]]; // kalecinin gezmediği yerler
const SAHALAR = [
  {ad: "ana", dosya: "ana", tuval: "#field"},
  {ad: "maç", dosya: "mac", tuval: "#matchField", ac: "#openMatch", kapat: "#closeMatch"},
  {ad: "frikik", dosya: "frikik", tuval: "#freeField", ac: "#openFree", kapat: "#freeDialog form .shop-close"}
];

// Beklenen yerin çevresindeki karenin "sarılığı" (yeşil − mavi). Nişan halkası sarıdır.
async function sarilik(sayfa, x, y, olcek) {
  const yari = Math.max(12, 34 * olcek); // halka sığar, gezinen kaleci girmez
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

// Oyunun kendi durumundaki nişan (oyunun üst düzey değişkenleri).
const nisanOku = (sayfa, saha) => sayfa.evaluate(ad => {
  const n = ad === "ana" ? aim : ad === "maç" ? matchState.aim : freeAim;
  return {x: n.x, y: n.y};
}, saha.ad);

oturum(MOTOR, async ({tarayici, ac}) => {
  const satirlar = [], hatalar = [], hata = h => hatalar.push(h);
  for (const e of EKRANLAR) {
    const dpr = e.dpr ?? 1;
    const {baglam, sayfa} = await ac(e, {hata});
    const bas = (x, y) => e.dokunma ? sayfa.touchscreen.tap(x, y) : sayfa.mouse.click(x, y);
    for (const saha of SAHALAR) {
      const yer = `${e.ad}, ${saha.ad}`;
      if (saha.ac) await sayfa.locator(saha.ac).click();
      await ikiKare(sayfa);
      const k = await goruntuYeri(sayfa.locator(saha.tuval));
      let enKotu = 0, enKotuHesap = 0;
      for (const [hx, hy] of HEDEFLER) {
        // Tam piksele basılır: Firefox fare konumunu tam sayıya yuvarlıyor, bu fark oyunun hatası değil.
        const x = Math.round(k.sol + hx * k.olcek), y = Math.round(k.ust + hy * k.olcek);
        if (!(x >= 0 && y >= 0 && x < e.width && y < e.height)) {
          enKotu = Infinity;
          hata(`${yer}: (${hx}, ${hy}) kaydırmadan görünmüyor`);
          continue;
        }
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
        if (!(sapma <= ESIK && hesap <= ESIK)) hata(`${yer}: (${hx}, ${hy}) ekranda ${sapma.toFixed(1)} px, hesapta ${hesap.toFixed(1)}`);
      }
      await sayfa.screenshot({path: path.join(RESIMLER, `${MOTOR}-${e.width}x${e.height}-${saha.dosya}.png`)});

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
        if (!tamam) hata(`${yer}: boş alana basınca nişan oynadı`);
      }
      satirlar.push(`| ${ekranAdi(e)} | ${saha.ad} | ${Number.isFinite(enKotu) ? enKotu.toFixed(2).replace(".", ",") + " px" : "ölçülemedi"} | ${enKotuHesap.toFixed(2).replace(".", ",")} px | ${bos} |`);
      if (saha.kapat) await sayfa.locator(saha.kapat).click();
    }
    await baglam.close();
  }
  bitir([`### Nişan, gerçek tarayıcı motoru: ${MOTOR} ${tarayici.version()}`, "", "| Ekran | Saha | Ekranda en büyük sapma | Oyun hesabında | Boş alana basınca |", "|---|---|---:|---:|---|", ...satirlar], hatalar);
}).catch(h => { console.error(h); process.exit(1); });
