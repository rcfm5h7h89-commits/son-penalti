"use strict";

// Gerçek tarayıcı motorunda nişan kontrolü: npm run tarayici -- chromium|firefox|webkit
//
// Oyun yerel bir sunucudan açılır, top gerçek fare veya dokunuşla kaydırılır ve ekran görüntüsünde
// çizilen nişan halkasının merkezi aranır. Oyunun kendi nişan değeri ayrıca karşılaştırılır.
// Sayfa hiç kaydırılmaz: hedef ekranda değilse kontrol kalır.

const path = require("node:path");
const {loadImage, createCanvas} = require("@napi-rs/canvas");
const {EKRANLAR, RESIMLER, oturum, goruntuYeri, kaydir, yolu, ikiKare, ekranAdi, bitir} = require("./ortak");

const MOTOR = process.argv[2] || "chromium";
const ESIK = 2;
const HEDEFLER = [[300, 150], [520, 150], [560, 175], [270, 180]]; // kalecinin gezmediği yerler
const SAHALAR = [
  {ad: "ana", dosya: "ana", tuval: "#field"},
  {ad: "maç", dosya: "mac", tuval: "#matchField", ac: "#openMatch", kapat: "#closeMatch"},
  {ad: "frikik", dosya: "frikik", tuval: "#freeField", ac: "#openFree", kapat: "#closeFree"}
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

// Kaydırınca ortaya çıkan halkanın ağırlık merkezi. İki görüntünün farkına bakıldığı için
// arka plandaki sabit sarı noktalar hesaba girmez.
function yeniHalka(once, sonra, dpr) {
  let sx = 0, sy = 0, toplam = 0, say = 0;
  sonra.deger.forEach((d, i) => {
    const fark = d - once.deger[i];
    if (fark < 60) return; // topla nişan arasındaki soluk çizgi sayılmaz
    sx += fark * (i % sonra.en); sy += fark * Math.floor(i / sonra.en); toplam += fark; say++;
  });
  if (say < 12) return null;
  return {x: sonra.kare.x + (sx / toplam + 0.5) / dpr, y: sonra.kare.y + (sy / toplam + 0.5) / dpr};
}

// Süren kaydırmanın oyundaki nişanı (oyunun üst düzey değişkenleri). Halka, güce göre kaydığı ve büyüdüğü için güç %68'e sabitlenir.
const nisanOku = (sayfa, saha) => sayfa.evaluate(ad => {
  const s = ad === "ana" ? gesture : ad === "maç" ? matchSwipe : freeSwipe;
  if (!s?.aim) return null;
  s.power = 68;
  if (ad === "maç") renderMatchField();
  if (ad === "frikik") aimFree(s);
  return {x: s.aim.x, y: s.aim.y};
}, saha.ad);
const atilan = (sayfa, saha) => sayfa.evaluate(ad => ad === "ana" ? state !== "ready" || results.length : ad === "maç" ? matchState.phase !== "player" : freeBusy || freeShots, saha.ad);

oturum(MOTOR, async ({tarayici, ac}) => {
  const satirlar = [], hatalar = [], hata = h => hatalar.push(h);
  for (const e of EKRANLAR) {
    const dpr = e.dpr ?? 1;
    const {baglam, sayfa} = await ac(e, {hata});
    for (const saha of SAHALAR) {
      const yer = `${e.ad}, ${saha.ad}`;
      if (saha.ac) await sayfa.locator(saha.ac).click();
      await ikiKare(sayfa);
      const k = await goruntuYeri(sayfa.locator(saha.tuval));
      let enKotu = 0, enKotuHesap = 0;
      for (const [hx, hy] of HEDEFLER) {
        const x = k.sol + hx * k.olcek, y = k.ust + hy * k.olcek;
        if (!(x >= 0 && y >= 0 && x < e.width && y < e.height)) {
          enKotu = Infinity;
          hata(`${yer}: (${hx}, ${hy}) kaydırmadan görünmüyor`);
          continue;
        }
        const once = await sarilik(sayfa, x, y, k.olcek);
        const parmak = await kaydir(sayfa, e, saha.tuval, yolu(hx, hy), {birak: false});
        const n = await nisanOku(sayfa, saha);
        let m = null;
        for (let deneme = 0; deneme < 10 && n && !m; deneme++) {
          await ikiKare(sayfa);
          m = yeniHalka(once, await sarilik(sayfa, x, y, k.olcek), dpr);
        }
        // Tarayıcı parmağı tam piksele yuvarlayabilir; kaydırma 1,55 kat büyütüldüğü için pay ona göredir.
        const nx = n && k.sol + n.x * k.olcek, ny = n && k.ust + n.y * k.olcek;
        const sapma = m ? Math.hypot(m.x - nx, m.y - ny) : Infinity, hesap = n ? Math.hypot(nx - x, ny - y) : Infinity;
        enKotu = Math.max(enKotu, sapma);
        enKotuHesap = Math.max(enKotuHesap, hesap);
        if (!(sapma <= ESIK && hesap <= ESIK)) hata(`${yer}: (${hx}, ${hy}) ekranda ${sapma.toFixed(1)} px, hesapta ${hesap.toFixed(1)}`);
        await parmak.vazgec();
        await ikiKare(sayfa);
      }
      if (await atilan(sayfa, saha)) hata(`${yer}: topa dönüp bırakınca şut atıldı`);
      await sayfa.screenshot({path: path.join(RESIMLER, `${MOTOR}-${e.width}x${e.height}-${saha.dosya}.png`)});

      // Kaleden başlayan hareket ve kısa dokunuş top atmaz; sonra gerçek bir kaydırma atar.
      await kaydir(sayfa, e, saha.tuval, [[410, 200], [500, 60]]);
      await kaydir(sayfa, e, saha.tuval, [[410, 440], [410, 430]]);
      const bosta = await atilan(sayfa, saha);
      if (bosta) hata(`${yer}: topa kaydırmadan şut atıldı`);
      await kaydir(sayfa, e, saha.tuval, yolu(520, 180));
      const atti = await atilan(sayfa, saha);
      if (!atti) hata(`${yer}: kaydırma şut atmadı`);
      const bos = !bosta && atti ? "yalnızca kaydırınca attı" : "KALDI";
      satirlar.push(`| ${ekranAdi(e)} | ${saha.ad} | ${Number.isFinite(enKotu) ? enKotu.toFixed(2).replace(".", ",") + " px" : "ölçülemedi"} | ${enKotuHesap.toFixed(2).replace(".", ",")} px | ${bos} |`);
      if (saha.ad === "ana") await sayfa.evaluate(() => reset());
      if (saha.kapat) await sayfa.locator(saha.kapat).click();
    }
    await baglam.close();
  }
  bitir([`### Nişan, gerçek tarayıcı motoru: ${MOTOR} ${tarayici.version()}`, "", "| Ekran | Saha | Ekranda en büyük sapma | Oyun hesabında | Şut |", "|---|---|---:|---:|---|", ...satirlar], hatalar);
}).catch(h => { console.error(h); process.exit(1); });
