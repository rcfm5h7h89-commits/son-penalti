"use strict";

// Gerçek tarayıcı motorunda şut akışı (K-025, K-035): npm run akis -- chromium|firefox|webkit
// Kaydırma, dokunma ve tıklamalar gerçek giriş olaylarıdır. Süreler sayfanın kendi saatiyle ölçülür; sunucu yavaşsa uzayabilir, kısalamaz.

const {oturum, goruntuYeri, kaydir, yolu, TOP, ekranAdi, bitir} = require("./ortak");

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
    const sut = (secenek, x = 520, y = 180) => kaydir(sayfa, e, "#field", yolu(x, y), secenek);
    const macSut = (secenek, x = 520, y = 180) => kaydir(sayfa, e, "#matchField", yolu(x, y), secenek);
    const bekle = d => sayfa.waitForFunction(d => state === d, d, {timeout: 15000});
    const oku = () => sayfa.evaluate(() => ({state, sut: results.length, x: Math.round(aim.x), y: Math.round(aim.y), power}));
    // Durum değişimlerini sayfanın içinde, kare kare kaydeder
    await sayfa.evaluate(() => {
      window.__iz = [[state, performance.now()]];
      (function izle() { if (__iz.at(-1)[0] !== state) __iz.push([state, performance.now()]); requestAnimationFrame(izle); })();
    });

    await sahayaDokun(540, 170);
    await sayfa.keyboard.press("ArrowLeft"); await sayfa.keyboard.press("Space"); await sayfa.keyboard.press("Enter");
    const bosta = await oku();
    denetle("Dokunmak ve tuşlar şut atmaz, nişanı değiştirmez", bosta.state === "ready" && bosta.x === 410 && bosta.y === 195, JSON.stringify(bosta));
    for (let i = 0; i < 5; i++) {
      await sut();
      await bekle(i < 4 ? "scored" : "done");
      if (i < 4) { await bekle("ready"); await sayfa.waitForTimeout(350); }
    }
    const iz = await sayfa.evaluate(() => __iz), sureler = iz.flatMap(([d, t], i) => d === "scored" && iz[i + 1] ? [iz[i + 1][1] - t] : []);
    denetle("Beş şut beş kaydırmayla", iz.map(([d]) => d).join(" ") === ["ready flying scored", "ready flying scored", "ready flying scored", "ready flying scored", "ready flying done"].join(" "), `${sureler.length} otomatik geçiş`);
    denetle("Sonuç en az 1,15 sn görünür", sureler.length === 4 && sureler.every(s => s > 1150), sureler.map(s => Math.round(s) + " ms").join(", "));
    await sayfa.waitForTimeout(2500);
    denetle("Seri bitince yenisi kendiliğinden başlamaz", (await oku()).state === "done", (await oku()).state);

    await bas("#playAgain");
    await sut({ms: 900});
    const yavas = (await oku()).power;
    await bekle("scored");
    await sahayaDokun(300, 150);
    const atlandi = await oku();
    denetle("Sahaya dokunmak yalnızca beklemeyi atlar", atlandi.state === "ready" && atlandi.sut === 1, JSON.stringify(atlandi));
    await sut({ms: 60});
    const hizli = (await oku()).power;
    denetle("Hızlı kaydırma daha sert vurur", hizli >= yavas + 15 && await sayfa.textContent("#powerText") === `%${hizli}`, `900 ms: %${yavas}, 60 ms: %${hizli}`);
    await bekle("scored");
    await sahayaDokun(410, 440); await sahayaDokun(410, 440);
    const cift = await oku();
    denetle("Çift dokunuş şut atmaz", cift.state === "ready" && cift.sut === 2, JSON.stringify(cift));
    // Yeni seri: kalan denemeler için temiz başlangıç
    await sayfa.evaluate(() => reset());
    await sayfa.waitForTimeout(350);

    // Gizli sayfa: olaylar ve document.hidden benzetimdir, ana iş parçacığı gerçekten durdurulur (kare gelmez)
    for (const kalan of [500, 50]) {
      await sut();
      await bekle("scored");
      const olcum = await sayfa.evaluate(kalan => new Promise(coz => requestAnimationFrame(kare => setTimeout(() => {
        const gorunur = v => { Object.defineProperty(document, "hidden", {value: !v, configurable: true}); document.dispatchEvent(new Event("visibilitychange")); };
        nextShotIn = kalan;
        gorunur(false);
        const gecen = performance.now() - kare, son = performance.now() + 700; // gecen: süre son kareden sayılır, o karenin çizimi de içindedir
        while (performance.now() < son);
        gorunur(true);
        const dondu = performance.now(), hemen = state;
        (function bak() { if (state === "ready") coz({hemen, gecen, sure: performance.now() - dondu}); else requestAnimationFrame(bak); })();
      }))), kalan);
      denetle(`Gizli aradan dönünce ${kalan} ms kalır`, olcum.hemen === "scored" && olcum.sure >= kalan - olcum.gecen - 2, `${Math.round(olcum.sure)} ms sonra hazır, aradan önce ${Math.round(olcum.gecen)} ms geçmişti`);
      await sayfa.waitForTimeout(350);
    }

    await sut();
    await bekle("scored");
    await sayfa.evaluate(() => get("openShop").click());
    await sayfa.waitForTimeout(2500);
    denetle("Pencere açıkken bekleme durur", (await oku()).state === "scored", (await oku()).state);
    await sayfa.keyboard.press("Escape");
    await bekle("ready");
    denetle("Pencere kapanınca sürer", (await oku()).sut === 3, JSON.stringify(await oku()));
    await sayfa.waitForTimeout(350); // hazır olur olmaz gelen basış, yanlışlıkla sayılıp yutulur
    // Duraklatma (K-031): top havadayken Escape; oyun, ekrandaki görüntü ve süre donar, "Devam et" ile aynı yerden sürer
    await sut();
    await sayfa.keyboard.press("Escape");
    const duran = () => sayfa.evaluate(() => JSON.stringify([state, results.length, gameNow(), field.toDataURL().length]));
    const durdu = [await sayfa.evaluate(() => pauseDialog.open && gamePaused() && state === "flying"), await duran()];
    await sayfa.waitForTimeout(1500);
    denetle("Escape havadaki topu durdurur", durdu[0] && await duran() === durdu[1], JSON.stringify(await oku()));
    await bas("#resumeGame");
    await bekle("scored");
    denetle("Devam edince aynı şut sonuçlanır", (await oku()).sut === 4 && !await sayfa.evaluate(() => pauseDialog.open || gamePaused()), JSON.stringify(await oku()));
    await bekle("ready");
    await sayfa.keyboard.press("Escape");
    await sayfa.keyboard.press("Escape");
    await sayfa.waitForFunction(() => !gamePaused(), null, {timeout: 5000}).catch(() => {});
    denetle("İkinci Escape oyunu sürdürür", !await sayfa.evaluate(() => pauseDialog.open || gamePaused()), "");
    // Maç ve turnuva (K-026): gerçek kaydırma, Escape ile çıkış ve kaldığı yerden devam
    const mac = () => sayfa.evaluate(() => ({asama: matchState.phase, guc: matchState.power, sut: matchState.log.length, turnuva: !!matchState.cup, rakip: matchState.robotName}));
    const macBekle = d => sayfa.waitForFunction(d => matchState.phase === d, d, {timeout: 15000});
    await bas("#openTournament");
    await bas("#startTournament");
    await macSut();
    const kaydi = await mac();
    denetle("Kaydırma gücü belirler ve şut atar", kaydi.asama === "playerFlight" && kaydi.guc >= 20 && await sayfa.textContent("#matchPowerText") === `%${kaydi.guc}`, JSON.stringify(kaydi));
    await sayfa.keyboard.press("Escape"); // top havadayken
    await sayfa.waitForFunction(() => cupMatch !== null, null, {timeout: 5000});
    const birakilan = await sayfa.evaluate(() => ({asama: cupMatch.phase, sut: cupMatch.log.length, rakip: cupMatch.robotName}));
    denetle("Havadaki şutun sonucu çıkışta bir kez işlenir", birakilan.asama === "playerResult" && birakilan.sut === 1, JSON.stringify(birakilan));
    await bas("#openMatch");
    denetle("Araya giren dostluk maçı ayrıdır", !(await mac()).turnuva && (await mac()).guc === 68, JSON.stringify(await mac()));
    await bas("#closeMatch");
    await bas("#openTournament");
    await bas("#continueTournament");
    await macBekle("defend");
    const donus = await mac();
    denetle("Turnuva kaldığı yerden sürer", donus.turnuva && donus.sut === 1 && donus.rakip === kaydi.rakip && donus.guc === kaydi.guc, JSON.stringify(donus));
    // Tarayıcının kendi kapatmasında close olayı sonradan gelir; aynı görevde yeni maç açılırsa eskisi kaybolmamalı
    const yaris = await sayfa.evaluate(async () => {
      let olay = 0;
      matchDialog.addEventListener("close", () => olay++);
      matchDialog.close();
      get("openMatch").click();
      const once = olay, ayri = !matchState.cup && matchDialog.open, sakli = cupMatch && {asama: cupMatch.phase, sut: cupMatch.log.length, guc: cupMatch.power};
      await new Promise(tamam => setTimeout(tamam, 300));
      return {once, sonra: olay, ayri: ayri && matchDialog.open && matchState.phase === "player", sakli, kaldi: !!cupMatch && cupMatch.cup === tournament};
    });
    denetle("close olayından önce açılan maç turnuvayı kaybettirmez", yaris.once === 0 && yaris.sonra === 1 && yaris.ayri && yaris.kaldi && yaris.sakli?.asama === "defend" && yaris.sakli.sut === 1 && yaris.sakli.guc === kaydi.guc, JSON.stringify(yaris));
    const odul = await sayfa.evaluate(async () => {
      const bekle = ms => new Promise(tamam => setTimeout(tamam, ms)), altin = profile.gold;
      Object.assign(matchState, {round: 2, playerGoals: 2, robotGoals: 0, phase: "defend"});
      defendMatch("Sol");
      const asama = matchState.phase;
      matchDialog.close();
      get("openMatch").click();
      await bekle(500);
      const ilk = profile.gold - altin;
      closeMatch();
      await bekle(1500);
      return {asama, ilk, son: profile.gold - altin, sakli: !!cupMatch};
    });
    denetle("Son robot şutunda ödül bir kez yazılır", odul.asama === "robotFlight" && odul.ilk === 30 && odul.son === 30 && odul.sakli, JSON.stringify(odul));
    // Frikik (K-027, K-035): süren kaydırmanın halkası ve yazısı; topa dönünce iptal, bırakınca şut; havadayken Escape ve geç gelen close olayı
    await bas("#openFree");
    const parmak = await kaydir(sayfa, e, "#freeField", yolu(410, 238), {birak: false}), yazi = () => sayfa.textContent("#freeStatus");
    const barajda = await yazi();
    for (const n of [[470, 360], yolu(565, 160)[1]]) await parmak.git(n);
    const bos = await yazi();
    await parmak.vazgec();
    const f = await sayfa.evaluate(() => ({sut: freeShots, havada: freeBusy}));
    denetle("Frikikte baraj uyarısı kaydırırken değişir, topa dönünce şut olmaz", /baraja çarpar/.test(barajda) && !/çarpar/.test(bos) && !f.sut && !f.havada, JSON.stringify({barajda, bos, ...f}));
    await kaydir(sayfa, e, "#freeField", yolu(560, 200));
    await sayfa.waitForFunction(() => freeShots === 1 && !freeBusy, null, {timeout: 15000});
    denetle("Frikikte kaydırma bir şut atar", await sayfa.textContent("#freeLeft") === "4", await sayfa.textContent("#freeRound"));
    await bas("#closeFree");
    await bas("#openFree");
    const golCek = () => sayfa.evaluate(() => { // zar 0,5: kaleci öbür yana gider, bu top hep goldür
      const zar = Math.random;
      Math.random = () => .5; freeAim = {x: 560, y: 200}; freePower = 68; fireFree(); Math.random = zar;
      return profile.missionStats?.free ?? 0;
    });
    const once = await golCek();
    await sayfa.keyboard.press("Escape");
    const kapali = await sayfa.evaluate(() => ({acik: freeDialog.open, sut: freeShots, gol: freeGoals}));
    await sayfa.waitForTimeout(1500);
    const kapaninca = await sayfa.evaluate(() => profile.missionStats?.free ?? 0);
    denetle("Havadaki frikik golü Escape ile çıkınca bir kez sayılır", !kapali.acik && kapali.sut === 1 && kapali.gol === 1 && kapaninca === once + 1, JSON.stringify({...kapali, once, kapaninca}));
    await bas("#openFree");
    await golCek();
    const gec = await sayfa.evaluate(async () => {
      let olay = 0;
      freeDialog.addEventListener("close", () => olay++);
      freeDialog.close();
      get("openMatch").click();
      const once = olay;
      await new Promise(tamam => setTimeout(tamam, 1500));
      return {once, sonra: olay, gol: profile.missionStats.free, mac: matchDialog.open && matchState.phase === "player"};
    });
    denetle("close olayından önce maç açılırsa frikik golü kaybolmaz", gec.once === 0 && gec.sonra === 1 && gec.gol === once + 2 && gec.mac, JSON.stringify(gec));
    await bas("#closeMatch");
    // Yarım turnuva sayfa kapanınca da kalır (K-034): top havadayken gerçekten yenile, kaldığı yerden sürdür
    await sayfa.evaluate(() => startTournament());
    await macSut();
    const giden = await mac();
    await sayfa.reload();
    const gelen = await sayfa.evaluate(() => cupMatch && {asama: cupMatch.phase, sut: cupMatch.log.length, rakip: cupMatch.robotName});
    denetle("Sayfa yenilenince turnuva ve havadaki şutun sonucu kalır", giden.asama === "playerFlight" && gelen?.asama === "playerResult" && gelen.sut === 1 && gelen.rakip === giden.rakip, JSON.stringify({giden, gelen}));
    await bas("#openTournament");
    await bas("#continueTournament");
    await macBekle("defend");
    denetle("Yenilenen sayfada turnuva sürer", (await mac()).turnuva && (await mac()).sut === 1, JSON.stringify(await mac()));
    await kaydir(sayfa, e, "#matchField", [TOP, [300, 420]]);
    denetle("Kaleciyi kaydırmak kurtarış yönünü seçer", await sayfa.evaluate(() => matchState.keeperZone) === "Sol", (await mac()).asama);
    await baglam.close();
  }
  // chatgpt-app'in tek dosyalık sayfası (K-008): aynı oyun, dış dosya istemeden açılır ve oynanır.
  {
    const {baglam, sayfa} = await ac(EKRANLAR[0], {hata, yol: "gomulu"}), istekler = [];
    sayfa.on("request", i => istekler.push(i.url()));
    await sayfa.reload();
    await sayfa.waitForTimeout(400);
    await kaydir(sayfa, EKRANLAR[0], "#field", yolu(520, 180));
    await sayfa.waitForFunction(() => state === "scored", null, {timeout: 15000});
    await sayfa.click("#openMatch");
    const sonuc = await sayfa.evaluate(() => ({sut: results.length, mac: matchDialog.open, stil: getComputedStyle(document.body).margin, bicim: document.styleSheets.length}));
    const disari = istekler.filter(u => !/\/(gomulu|favicon\.ico)$/.test(u)), iyi = sonuc.sut === 1 && sonuc.mac && sonuc.bicim === 1 && !disari.length;
    satirlar.push(`| ${ekranAdi(EKRANLAR[0])} | Tek dosyalık sayfada şut ve maç | ${JSON.stringify(sonuc)}, dosya isteği ${disari.length} ${iyi ? "✓" : "✗"} |`);
    if (!iyi) hata(`tek dosyalık sayfa: ${JSON.stringify(sonuc)} ${disari}`);
    await baglam.close();
  }
  bitir(satirlar, hatalar);
}).catch(hata => { console.error(hata); process.exitCode = 1; });
