"use strict";

// Gerçek tarayıcı motorunda şut akışı (K-025): npm run akis -- chromium|firefox|webkit
// Dokunma ve tıklamalar gerçek giriş olaylarıdır. Süreler sayfanın kendi saatiyle ölçülür; sunucu yavaşsa uzayabilir, kısalamaz.

const {oturum, goruntuYeri, ekranAdi, bitir} = require("./ortak");

const MOTOR = process.argv[2] || "chromium";
const EKRANLAR = [{ad: "masaüstü", width: 1280, height: 720}, {ad: "telefon dik", width: 390, height: 844, dpr: 3, dokunma: true}];

oturum(MOTOR, async ({ac}) => {
  const satirlar = [`## Şut akışı: ${MOTOR}`, "", "| Ekran | Kontrol | Sonuç |", "|---|---|---|"], hatalar = [], hata = h => hatalar.push(h);
  for (const e of EKRANLAR) {
    const {baglam, sayfa} = await ac(e, {hata});
    const denetle = (ad, kosul, ayrinti) => { satirlar.push(`| ${ekranAdi(e)} | ${ad} | ${ayrinti} ${kosul ? "✓" : "✗"} |`); if (!kosul) hata(`${ekranAdi(e)}, ${ad}: ${ayrinti}`); };
    const bas = secici => e.dokunma ? sayfa.tap(secici) : sayfa.click(secici);
    const sahayaDokun = async (x, y) => {
      const k = await goruntuYeri(sayfa.locator("#field")), X = k.sol + x * k.olcek, Y = k.ust + y * k.olcek;
      if (e.dokunma) await sayfa.touchscreen.tap(X, Y); else await sayfa.mouse.click(X, Y);
    };
    const bekle = d => sayfa.waitForFunction(d => state === d, d, {timeout: 15000});
    const oku = () => sayfa.evaluate(() => ({state, sut: results.length, x: Math.round(aim.x), y: Math.round(aim.y), power}));
    // Durum değişimlerini sayfanın içinde, kare kare kaydeder
    await sayfa.evaluate(() => {
      window.__iz = [[state, performance.now()]];
      (function izle() { if (__iz.at(-1)[0] !== state) __iz.push([state, performance.now()]); requestAnimationFrame(izle); })();
    });

    await sahayaDokun(540, 170);
    const nisan = await oku();
    for (let i = 0; i < 5; i++) {
      await bas("#kick");
      await bekle(i < 4 ? "scored" : "done");
      if (i < 4) { await bekle("ready"); await sayfa.waitForTimeout(350); }
    }
    const iz = await sayfa.evaluate(() => __iz), sureler = iz.flatMap(([d, t], i) => d === "scored" && iz[i + 1] ? [iz[i + 1][1] - t] : []);
    denetle("Beş şut beş basışla", iz.map(([d]) => d).join(" ") === ["ready flying scored", "ready flying scored", "ready flying scored", "ready flying scored", "ready flying done"].join(" "), `${sureler.length} otomatik geçiş`);
    denetle("Sonuç en az 1,15 sn görünür", sureler.length === 4 && sureler.every(s => s > 1150), sureler.map(s => Math.round(s) + " ms").join(", "));
    const bitti = await oku();
    denetle("Nişan seri boyunca kalır", bitti.x === nisan.x && bitti.y === nisan.y, `${nisan.x},${nisan.y} → ${bitti.x},${bitti.y}`);
    await sayfa.waitForTimeout(2500);
    denetle("Seri bitince yenisi kendiliğinden başlamaz", (await oku()).state === "done", (await oku()).state);

    await bas("#kick");
    await sayfa.waitForTimeout(350);
    await bas("#kick");
    await bekle("scored");
    await sahayaDokun(300, 150);
    const atlandi = await oku();
    denetle("Sahaya dokunmak yalnızca beklemeyi atlar", atlandi.state === "ready" && atlandi.sut === 1 && atlandi.x === 410, JSON.stringify(atlandi));
    await sayfa.waitForTimeout(350);
    await bas("#kick");
    await bekle("scored");
    await sayfa.evaluate(() => { get("kick").click(); get("kick").click(); });
    denetle("Çift basış şut atmaz", (await oku()).state === "ready" && (await oku()).sut === 2, JSON.stringify(await oku()));

    await sayfa.waitForTimeout(350);
    await bas("#kick");
    await bekle("scored");
    await sayfa.evaluate(() => get("openShop").click());
    await sayfa.waitForTimeout(2500);
    denetle("Pencere açıkken bekleme durur", (await oku()).state === "scored", (await oku()).state);
    await sayfa.keyboard.press("Escape");
    await bekle("ready");
    denetle("Pencere kapanınca sürer", (await oku()).sut === 3, JSON.stringify(await oku()));
    await baglam.close();
  }
  bitir(satirlar, hatalar);
}).catch(hata => { console.error(hata); process.exitCode = 1; });
