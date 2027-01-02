"use strict";

// Gerçek tarayıcı motorunda sonuç animasyonu (K-030): npm run animasyon -- chromium|firefox|webkit
// Ana kareler cikti/animasyon-<motor>.png dosyasına çizilir. Hareketin doğal görünüp görünmediğini insan söyler, bu dosya değil.

const fs = require("node:fs");
const path = require("node:path");
const {oturum, RESIMLER, ekranAdi, bitir} = require("./ortak");

const MOTOR = process.argv[2] || "chromium";
const EKRANLAR = [{ad: "masaüstü", width: 1280, height: 720}, {ad: "telefon dik", width: 390, height: 844, dpr: 3, dokunma: true}];
const p95 = l => l.toSorted((a, b) => a - b)[Math.floor(l.length * 0.95)];

oturum(MOTOR, async ({ac}) => {
  const satirlar = [`## Sonuç animasyonu: ${MOTOR}`, "", "| Ekran | Kontrol | Sonuç |", "|---|---|---|"], hatalar = [], hata = h => hatalar.push(h);
  for (const e of EKRANLAR) {
    const {baglam, sayfa} = await ac(e, {hata});
    const denetle = (ad, kosul, ayrinti) => { satirlar.push(`| ${ekranAdi(e)} | ${ad} | ${ayrinti} ${kosul ? "✓" : "✗"} |`); if (!kosul) hata(`${ekranAdi(e)}, ${ad}: ${ayrinti}`); };
    const bas = secici => e.dokunma ? sayfa.tap(secici) : sayfa.click(secici);

    // Gol: top varınca sonuç yazılır, görüntü hareket eder, sonra durur.
    await sayfa.evaluate(() => {
      Math.random = () => 0.7; // kaleci sağa okuyamaz, top sola
      keeperRules.sway = 0;    // kaleci ortada durur: sonuç, vuruşun hangi ana denk geldiğine bağlı kalmaz
      aim = {x: 262, y: 160};
      window.__top = [];
      const asil = drawBall;
      drawBall = (ctx, x, y, ...a) => { if (state === "scored" && ctx === c) __top.push([performance.now(), x, y]); return asil(ctx, x, y, ...a); };
    });
    await sayfa.waitForTimeout(350);
    await sayfa.evaluate(() => { power = 75; fire(); });
    await sayfa.waitForFunction(() => state === "scored", null, {timeout: 15000});
    await sayfa.waitForFunction(() => state === "ready", null, {timeout: 15000});
    const {sonuc, yol} = await sayfa.evaluate(() => ({sonuc: results[0], yol: __top}));
    const son = yol.at(-1), hareketli = new Set(yol.map(([, , y]) => Math.round(y))).size;
    denetle("Golde top ağın dibine düşer", sonuc === "goal" && yol[0][2] < 200 && son[2] > 260 && son[2] < 285, `${sonuc}, y ${Math.round(yol[0][2])} → ${Math.round(son[2])}, ${hareketli} ayrı yükseklik`);

    // Maçta son görüntü robotun sırasında da en az 1,2 saniye kalır; sonra saha robotun şutuna hazırlanır (K-030).
    await bas("#openMatch");
    await sayfa.evaluate(() => { matchState.aim = {x: 262, y: 160}; });
    await sayfa.waitForTimeout(350);
    await sayfa.evaluate(() => fireMatch());
    // Her karede topun yeri sayfanın içinde yazılır; ölçüm sunucunun gecikmesinden etkilenmez, payı birkaç karedir.
    const macta = await sayfa.evaluate(() => new Promise(bitir => {
      const asil = drawBall, basla = performance.now(); let sonuc = null, son = null, hazir = null, ilkSavunma = null;
      drawBall = (ctx, x, y, ...a) => { if (ctx === mc) son = [Math.round(x), Math.round(y)]; return asil(ctx, x, y, ...a); };
      (function bak() {
        const simdi = performance.now();
        if (sonuc === null && matchState.phase === "playerResult") sonuc = simdi;
        if (ilkSavunma === null && matchState.phase === "defend") ilkSavunma = son;
        if (sonuc !== null && hazir === null && son?.[1] === 435) hazir = simdi;
        if (hazir !== null || simdi - basla > 15000) { drawBall = asil; return bitir({savunmada: ilkSavunma, kaldi: hazir === null ? null : Math.round(hazir - sonuc)}); }
        requestAnimationFrame(bak);
      })();
    }));
    denetle("Maçta son görüntü kalır, sonra saha hazırlanır", macta.savunmada?.[1] < 290 && macta.kaldi >= 1100, `robotun sırası başlarken top ${macta.savunmada}, ${macta.kaldi} ms sonra noktada`);
    await sayfa.evaluate(() => closeMatch());

    // Dalgalı kare, durgun kareyle karşılaştırılır (bir piksel okuyarak çizim bitirilir).
    const sure = await sayfa.evaluate(() => {
      const s = {ends: {x: 300, y: 170}, keeper: 410, dive: 480, height: 170, lean: 0.76, outcome: "goal", power: 75, duration: 0.6}, top = balls.get("classic");
      const olc = an => Array.from({length: 63}, () => { const t = performance.now(); c.drawImage(background, 0, 0, W, H); drawShot(c, s, 1, an, 1, top); c.getImageData(0, 0, 1, 1); return performance.now() - t; }).slice(3);
      return {dalga: olc(0.1), durgun: olc(1)};
    });
    satirlar.push(`| ${ekranAdi(e)} | Kare süresi p95 | dalgalı ${p95(sure.dalga).toFixed(1)} ms, durgun ${p95(sure.durgun).toFixed(1)} ms (sunucu, ekran kartı yok) |`);

    // Hareketi azalt: top varır varmaz son görüntü. Direkten dönen top alınır: golde kalecinin başında dönen yıldızlar az harekette yoktur (K-039).
    // Kareler piksel piksel karşılaştırılır; sayı, kaç pikselin gözle görülür biçimde ayrıldığıdır.
    const kare = (ad, an) => sayfa.evaluate(([ad, an]) => {
      const s = {ends: {x: 300, y: 170}, keeper: 410, dive: 480, height: 170, lean: 0.76, outcome: "post", power: 75, duration: 0.6};
      c.drawImage(background, 0, 0, W, H); drawShot(c, s, 1, an, 1, balls.get("classic"));
      const m = c.getTransform(); // yalnızca kalenin çizgisine kadar: şutör, hareket azaltılınca kendi sabit duruşundadır (K-030)
      (window.__kareler ??= {})[ad] = c.getImageData(0, 0, field.width, Math.floor(284 * m.d + m.f)).data;
    }, [ad, an]);
    const fark = (a, b) => sayfa.evaluate(([a, b]) => { const p = __kareler[a], q = __kareler[b]; let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])) > 24) n++; return n; }, [a, b]);
    await kare("ilk", 0.05); await kare("son", 5);
    await sayfa.emulateMedia({reducedMotion: "reduce"});
    await sayfa.waitForFunction(() => stillMotion.matches, null, {timeout: 5000}); // Firefox tercihi hemen iletmeyebilir
    await kare("azalt", 0.05); await kare("azaltSon", 5);
    const [canli, azalt, durgun] = [await fark("ilk", "son"), await fark("azalt", "son"), await fark("azalt", "azaltSon")];
    denetle("Hareketi azalt", canli > 300 && azalt === 0 && durgun === 0, `ilk kare son görüntüyle aynı: ${azalt} piksel ayrı (hareketliyken ${canli}), sonra ${durgun}`);
    await sayfa.emulateMedia({reducedMotion: "no-preference"});

    if (e === EKRANLAR[0]) {
      const resim = await sayfa.evaluate(() => {
        const anlar = [0, 0.05, 0.12, 0.25, 0.4, 1], kisi = (x, y, dive, outcome, power = 75, ek) => ({ends: {x, y}, keeper: 410, dive, height: keeperHeight(y), lean: clamp((dive - 410) / 92, -1, 1), outcome, power, duration: 0.6, ...ek});
        const liste = [["Gol", kisi(290, 160, 480, "goal")], ["Kurtarış", kisi(520, 200, 500, "save")], ["Dışarı", kisi(520, 98, 470, "miss", 96)], ["Direk", kisi(594, 190, 520, "post")], ["Baraj", kisi(380, 220, 410, "wall", 68, {bounceDirection: -1, wallBlocked: true})]];
        const T = document.createElement("canvas"), en = 360, boy = 224; T.width = en * anlar.length; T.height = boy * liste.length;
        const t = T.getContext("2d"); t.font = "600 15px sans-serif";
        liste.forEach(([ad, s], i) => anlar.forEach((an, j) => {
          const [ctx, tuval] = ad === "Baraj" ? [fc, freeCanvas] : [c, field];
          if (ad === "Baraj") drawFree(1, s, an); else { ctx.drawImage(background, 0, 0, W, H); drawShot(ctx, s, 1, an, 1, balls.get("classic")); }
          t.drawImage(tuval, 0, 0, tuval.width, tuval.height, j * en, i * boy, en - 2, boy - 2);
          t.fillStyle = "#fff"; t.fillText(`${ad}, ${String(an).replace(".", ",")} sn`, j * en + 8, i * boy + 20);
        }));
        return T.toDataURL("image/png");
      });
      fs.writeFileSync(path.join(RESIMLER, `animasyon-${MOTOR}.png`), Buffer.from(resim.split(",")[1], "base64"));
    }
    await baglam.close();
  }
  bitir(satirlar, hatalar);
}).catch(h => { console.error(h); process.exitCode = 1; });
