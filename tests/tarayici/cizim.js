"use strict";

// Gerçek tarayıcı motorunda çizim ölçümü: npm run cizim -- chromium|firefox|webkit
//
// Süreler yalnızca rapordur: CI sunucusunda ekran kartı yoktur ve sonuç telefon ölçümü değildir.
// Kural olarak denetlenenler makineden bağımsızdır: tekrarlı boyut değişiminde yeni tuval açılmaz, tuvallerin
// toplam pikseli aynı kalır, bellek birikmez; pencere açıkken arkadaki saha çizilmez.

const {oturum, ikiKare, ekranAdi, bitir} = require("./ortak");
const sinirla = require("../lib/sinir");

const MOTOR = process.argv[2] || "chromium";
const DIK = {ad: "telefon dik", width: 390, height: 844, dpr: 3, dokunma: true}, YATAY = {ad: "telefon yatay", width: 844, height: 390, dpr: 3, dokunma: true};
const BUYUK = {ad: "büyük ekran", width: 1920, height: 1080};
// Aynı ekranda yalnızca çözünürlük sınırı (maxDetail) değiştirilerek bedeli karşılaştırılır. 1 = eski çözünürlük,
// 1.5 = oyundaki sınır (K-021), 2 = yalnızca karşılaştırma. Öteki denetimler oyun kodunu değiştirmeden çalışır.
const OYUNDAKI = 1.5;
const MB = 1024 * 1024;
const ms = s => s.toFixed(1).replace(".", ",") + " ms";
const ozet = liste => { const s = [...liste].sort((a, b) => a - b); return `${ms(s[s.length >> 1])} | ${ms(s[Math.min(s.length - 1, Math.floor(s.length * 0.95))])} | ${ms(s.at(-1))}`; };

oturum(MOTOR, async ({ac}) => {
  const satirlar = [`## Çizim ölçümü: ${MOTOR}`, "", "Ekran kartı olmayan CI sunucusu. Telefon ölçümü değildir.", "", "| Ekran | İş | Orta | %95 | En uzun |", "|---|---|---:|---:|---:|"], hatalar = [], hata = h => hatalar.push(h);

  for (const [e, sinir] of [DIK, YATAY, BUYUK].flatMap(e => [1, 1.5, 2].map(s => [e, s]))) {
    const {baglam, sayfa} = await ac(e, {hata, kodDegistir: sinirla(sinir)});
    const yaz = (is, liste) => satirlar.push(`| ${ekranAdi(e)}, sınır ${sinir}×${sinir === OYUNDAKI ? " (oyundaki)" : ""} | ${is} | ${ozet(liste)} |`);
    // Her ölçüm bir piksel okuyarak bekleyen çizimi bitirir
    const olculen = await sayfa.evaluate(() => {
      const olc = (is, ctx, n) => Array.from({length: n + 3}, (_, i) => { const t = performance.now(); is(i); ctx.getImageData(0, 0, 1, 1); return performance.now() - t; }).slice(3);
      const penalti = olc(() => draw(), c, 60);
      const stadyum = olc(i => {
        // updateProfile kilidi beklediği için ölçülemez; aynı çizim doğrudan yapılır
        activeStadium = stadiums.get(i % 2 ? "night" : "classic");
        updateStadium();
        draw();
      }, c, 12);
      return {penalti, stadyum, boyut: field.width};
    });
    yaz(`Penaltı karesi (${olculen.boyut} px)`, olculen.penalti);
    yaz("Stadyum seçimi + kare", olculen.stadyum);
    await sayfa.evaluate(() => get("openFree").click());
    await ikiKare(sayfa);
    yaz("Frikik karesi", await sayfa.evaluate(() => Array.from({length: 63}, () => { const t = performance.now(); drawFree(); fc.getImageData(0, 0, 1, 1); return performance.now() - t; }).slice(3)));
    // Pencere açıkken arkadaki saha: yarım saniyede sıfır çizim
    const arka = await sayfa.evaluate(() => new Promise(r => {
      let n = 0;
      const asil = c.drawImage;
      c.drawImage = function (...a) { n++; return asil.apply(c, a); };
      setTimeout(() => { delete c.drawImage; r(n); }, 500);
    }));
    if (arka) hata(`${ekranAdi(e)}: pencere açıkken arkadaki saha ${arka} kez çizildi`);
    await baglam.close();
  }

  // Yön değiştirme: iki yönün de stadyumu hazır değilken ve hazırken
  for (const [ad, sinir] of [1, 1.5, 2].map(s => [`telefon @3x, sınır ${s}×${s === OYUNDAKI ? " (oyundaki)" : ""}`, s])) {
    const {baglam, sayfa} = await ac(DIK, {hata, kodDegistir: sinirla(sinir)});
    const cevir = async (e, n) => {
      await sayfa.evaluate(() => {
        window.__kare = {son: performance.now(), enUzun: 0, calis: true};
        const kare = () => { const k = window.__kare, t = performance.now(); k.enUzun = Math.max(k.enUzun, t - k.son); k.son = t; if (k.calis) requestAnimationFrame(kare); };
        requestAnimationFrame(kare);
      });
      await sayfa.setViewportSize({width: e.width, height: e.height});
      await ikiKare(sayfa);
      await sayfa.waitForTimeout(150);
      return sayfa.evaluate(() => { window.__kare.calis = false; return window.__kare.enUzun; });
    };
    const ilk = [await cevir(YATAY)], sonra = [];
    for (let i = 0; i < 12; i++) sonra.push(await cevir(i % 2 ? YATAY : DIK));
    satirlar.push(`| ${ad} | İlk çevirmede kareler arası en uzun ara | ${ozet(ilk)} |`, `| ${ad} | Sonraki 12 çevirmede kareler arası en uzun ara | ${ozet(sonra)} |`);
    await baglam.close();
  }

  // Tekrarlı boyut değişimi: bellek ve tuval sayısı
  {
    const {baglam, sayfa} = await ac(DIK, {hata});
    const cdp = MOTOR === "chromium" ? await baglam.newCDPSession(sayfa) : null;
    if (cdp) await cdp.send("Performance.enable");
    const yigin = async () => {
      if (!cdp) return null;
      await cdp.send("HeapProfiler.collectGarbage");
      return (await cdp.send("Performance.getMetrics")).metrics.find(m => m.name === "JSHeapUsedSize").value;
    };
    await sayfa.evaluate(() => {
      window.__tuval = 0;
      const asil = document.createElement;
      document.createElement = function (ad, ...a) { if (String(ad).toLowerCase() === "canvas") window.__tuval++; return asil.call(document, ad, ...a); };
    });
    const oyundaki = await sayfa.evaluate(() => maxDetail);
    if (oyundaki !== OYUNDAKI) hata(`oyundaki çözünürlük sınırı ${oyundaki}, beklenen ${OYUNDAKI}`);
    const enBuyuk = () => sayfa.evaluate(() => [field, matchField, freeCanvas, background].map(x => [x.width, x.height]).filter(([en, boy]) => en > 1230 || boy > 765));
    const piksel = () => sayfa.evaluate(() => [field, matchField, freeCanvas, cornerCanvas, background].reduce((t, x) => t + x.width * x.height, 0));
    const tur = async n => { for (let i = 0; i < n; i++) for (const e of [YATAY, {width: 1300, height: 900}, {width: 700, height: 500}, DIK]) { await sayfa.setViewportSize({width: e.width, height: e.height}); await ikiKare(sayfa); } };
    await sayfa.waitForTimeout(1500); // şutör yerini alsın, saklanan duruşu çizilsin
    // Parçalar beklerken kare kare hazırlanır (K-021); yavaş motorda süre yetmeyebilir. Hazırlık, 40 kare boyunca yeni tuval açılmayınca bitmiştir.
    await sayfa.evaluate(() => new Promise((tamam, olmadi) => {
      let once = window.__tuval, bos = 0; const son = performance.now() + 20000;
      (function kare() {
        if (window.__tuval !== once) { once = window.__tuval; bos = 0; } else bos++;
        if (bos >= 40) tamam(); else if (performance.now() > son) olmadi(new Error("parçaların hazırlığı 20 saniyede bitmedi")); else requestAnimationFrame(kare);
      })();
    }));
    await tur(3); // önbellekler dolsun
    await sayfa.evaluate(() => { window.__tuval = 0; }); // bundan sonra hiç yeni tuval açılmaz
    const once = {yigin: await yigin(), piksel: await piksel()};
    await tur(25);
    const sonra = {yigin: await yigin(), piksel: await piksel()};
    const yeniTuval = await sayfa.evaluate(() => window.__tuval);
    await sayfa.setViewportSize({width: 1920, height: 1080});
    await ikiKare(sayfa);
    const asan = await enBuyuk();
    if (asan.length) hata(`1230×765'i aşan tuval: ${JSON.stringify(asan)}`);
    if (yeniTuval) hata(`tekrarlı boyut değişimi ${yeniTuval} yeni tuval açtı`);
    if (sonra.piksel !== once.piksel) hata(`100 boyut değişiminden sonra tuval pikseli ${once.piksel} → ${sonra.piksel}`);
    if (cdp && sonra.yigin - once.yigin > MB) hata(`100 boyut değişiminde JS belleği ${((sonra.yigin - once.yigin) / MB).toFixed(2)} MB arttı`);
    satirlar.push("", `100 boyut değişiminden sonra: yeni tuval ${yeniTuval}; beş sahanın pikseli ${once.piksel.toLocaleString("tr")} → ${sonra.piksel.toLocaleString("tr")} (yaklaşık ${(sonra.piksel * 4 / MB).toFixed(1).replace(".", ",")} MB)` +
      (cdp ? `; çöp toplama sonrası JS belleği ${(once.yigin / MB).toFixed(2)} → ${(sonra.yigin / MB).toFixed(2)} MB.` : "; bu motorda JS belleği okunamıyor."));
    await baglam.close();
  }
  bitir(satirlar, hatalar);
}).catch(e => { console.error(e); process.exitCode = 1; });
