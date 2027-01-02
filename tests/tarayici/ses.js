"use strict";

// Gerçek tarayıcı motorunda ses hattı: npm run ses -- chromium|firefox|webkit
//
// Sesin gerçekten üretildiğini ve düğmeyle sustuğunu, oyunun ses çıkışına takılan bir ölçerle denetler.
// Kulakla dinleme değildir: gerçekçilik ve ses düzeyi gerçek cihazda onaylanır.
// CI sunucusunda ses aygıtı yoksa motor ses saatini ilerletmeyebilir; bu durum "ölçülemedi" diye yazılır, geçti sayılmaz.

const {oturum, kaydir, yolu, bitir} = require("./ortak");

const MOTOR = process.argv[2] || "chromium";
const EKRAN = {ad: "masaüstü", width: 1280, height: 720};

oturum(MOTOR, async ({ac}) => {
  const satirlar = [`## Ses hattı: ${MOTOR}`, "", "| An | Sonuç |", "|---|---|"], hatalar = [], hata = h => hatalar.push(h);
  const denetle = (ad, kosul, ayrinti) => { satirlar.push(`| ${ad} | ${ayrinti} ${kosul ? "✓" : "✗"} |`); if (!kosul) hata(`${ad}: ${ayrinti}`); };
  const {baglam, sayfa} = await ac(EKRAN, {hata});
  // Tarayıcının kendi uyarıları rapora yazılır; oyunun ses kodunun yazdığı uyarı hatadır.
  const uyarilar = new Set();
  sayfa.on("console", m => { if (["error", "warning"].includes(m.type())) uyarilar.add(m.text().slice(0, 200)); });
  const durum = () => sayfa.evaluate(() => { const {on, failed, state, playing, fading, ambience, ready} = gameSounds.status; return {on, failed, state, playing, fading, ambience, ready}; });
  const bekle = (is, sure = 15000) => sayfa.waitForFunction(is, null, {timeout: sure}).then(() => true, () => false);

  denetle("Açılışta ses kapalı", (await durum()).state === "yok", (await durum()).state);
  await sayfa.click("#soundToggle");
  denetle("Sesler ayrı iş parçacığında hazırlanır", await bekle(() => gameSounds.status.ready.length === 7), JSON.stringify((await durum()).ready));
  denetle("Ses hattı hatasız kurulur", !(await durum()).failed && (await durum()).state !== "yok", JSON.stringify(await durum()));

  // Spiker kayıtları (K-041): hepsi iner, bu motorda çözülür ve boş değildir. Düzeyi sayıdır; tonu dinleyen kişi onaylar.
  const diller = await sayfa.evaluate(() => recordings.languages);
  for (const dil of diller) {
    const kayit = await sayfa.evaluate(async dil => {
      const sonuc = [], {names} = recordings;
      for (let i = 0; i < names.length; i += 9) sonuc.push(...await Promise.all(names.slice(i, i + 9).map(async ad => {
        try {
          const b = await gameSounds.decode(await (await fetch(`sesler/${dil}/${ad}.mp3`)).arrayBuffer());
          return {ad, sure: b.duration, tepe: b.getChannelData(0).reduce((t, v) => Math.max(t, Math.abs(v)), 0)};
        } catch (h) { return {ad, hata: String(h)}; }
      })));
      return sonuc;
    }, dil);
    const kusurlu = kayit.filter(k => k.hata || k.sure < 0.5 || k.sure > 7 || k.tepe < 0.1 || k.tepe > 1.1);
    denetle(`Spiker kayıtlarının hepsi çözülür: ${dil}`, kayit.length === 81 && !kusurlu.length, kusurlu.length ? JSON.stringify(kusurlu.slice(0, 5)) : `${kayit.length} kayıt, ${kayit.reduce((t, k) => t + k.sure, 0).toFixed(0)} sn`);
  }
  denetle("Beş dil de kayıtlı", diller.length === 5, diller.join(", "));
  denetle("Türkçede kayıt konuşur", await sayfa.evaluate(() => recordings.active("tr")), "recordings.active");

  // Ses saati ilerliyor mu?
  const calisiyor = await sayfa.evaluate(async () => {
    const c = gameSounds.output?.context, t = c?.currentTime;
    await new Promise(r => setTimeout(r, 1500));
    return c?.state === "running" && c.currentTime > t;
  });
  if (!calisiyor) satirlar.push(`| Ses saati | ölçülemedi: bu motor sunucuda ses çalıştırmıyor (${(await durum()).state}) |`);
  else {
    // Çıkıştaki en yüksek düzeyi ölçer; ses dosyası veya kayıt oluşturulmaz.
    const enYuksek = sure => sayfa.evaluate(async sure => {
      const c = gameSounds.output.context;
      if (!window.__olcer) { window.__olcer = c.createAnalyser(); __olcer.fftSize = 2048; gameSounds.output.connect(__olcer); }
      const veri = new Float32Array(2048), son = performance.now() + sure;
      let tepe = 0;
      while (performance.now() < son) { __olcer.getFloatTimeDomainData(veri); for (const v of veri) tepe = Math.max(tepe, Math.abs(v)); await new Promise(r => setTimeout(r, 15)); }
      return tepe;
    }, sure);
    denetle("Açılış sözü biter", await bekle(() => !gameSounds.talking), "gameSounds.talking");
    denetle("Tribün uğultusu başlar", await bekle(() => gameSounds.status.ambience), JSON.stringify(await durum()));
    await sayfa.waitForTimeout(1500);
    const ugultu = await enYuksek(1000);
    denetle("Uğultu duyulur ama hafiftir", ugultu > 0.005 && ugultu < 0.2, `tepe ${ugultu.toFixed(3)}`);
    await kaydir(sayfa, EKRAN, "#field", yolu(520, 180));
    denetle("Sonucun kaydı çalmaya başlar", await bekle(() => gameSounds.talking, 3000), "gameSounds.talking");
    const sut = await enYuksek(1500);
    denetle("Şut ve sonucu uğultudan belirgin yüksek", sut > ugultu * 2 && sut <= 1.5, `tepe ${sut.toFixed(3)}`);
    await sayfa.click("#soundToggle");
    await sayfa.waitForTimeout(300);
    const kapali = await durum();
    denetle("Kapatınca susar", kapali.state === "suspended" && !kapali.ambience && !kapali.playing.length && !kapali.fading && !await sayfa.evaluate(() => gameSounds.talking), JSON.stringify(kapali));
    await sayfa.click("#soundToggle");
    denetle("Yeniden açılınca yalnızca tribün döner", await bekle(() => gameSounds.status.ambience && gameSounds.status.state === "running" && !gameSounds.status.playing.length), JSON.stringify(await durum()));
    // Mod geçişinde kısılmaya başlayan şut sesi, kapat-açtan sonra kalan kısmından duyulmamalı
    await sayfa.waitForTimeout(1500);
    await sayfa.waitForFunction(() => state === "ready"); // sıradaki şut kendiliğinden hazırlanır (K-025)
    await sayfa.waitForTimeout(350);
    const kisilan = await sayfa.evaluate(() => { fire(); gameSounds.play("cheer"); gameSounds.silence(); const n = gameSounds.status.fading; get("soundToggle").click(); const kalan = gameSounds.status.fading; get("soundToggle").click(); return {n, kalan}; });
    denetle("Kısılan ses kapatınca hemen kesilir", kisilan.n > 0 && kisilan.kalan === 0, JSON.stringify(kisilan));
    for (let i = 0; i < 4; i++) await sayfa.click("#soundToggle"); // hızlı kapat-aç, sonunda açık
    denetle("Hızlı kapat-aç sonrası ses sürer", await bekle(() => gameSounds.status.ambience && gameSounds.status.state === "running"), JSON.stringify(await durum()));
  }
  await baglam.close();
  const bizim = [...uyarilar].filter(m => /^(Ses|Spiker)\b/.test(m));
  denetle("Ses kodu uyarı yazmaz", !bizim.length, bizim.join("; ") || `tarayıcının uyarıları: ${[...uyarilar].join("; ").replace(/\|/g, "/") || "yok"}`);
  bitir(satirlar, hatalar);
}).catch(hata => { console.error(hata); process.exitCode = 1; });
