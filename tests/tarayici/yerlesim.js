"use strict";

// Gerçek tarayıcı motorunda yerleşim kontrolü: npm run yerlesim -- chromium|firefox|webkit
//
// Her ekranda oyunun bütün hâlleri açılır. Hiçbir şey görünür alana kaydırılmaz.
// Bakılanlar: sayfa kaymıyor; saha, kale ve top görünüyor; gerekli düğmeler ekranda, üstü örtülmemiş
// ve basılabilir; yazılar kesilmiyor; denetimler üst üste binmiyor; dokunma hedefleri ve yazılar yeterince büyük (K-028).

const path = require("node:path");
const {EKRANLAR, RESIMLER, oturum, goruntuYeri, kaydir, yolu, ikiKare, ekranAdi, bitir} = require("./ortak");

const MOTOR = process.argv[2] || "chromium";
// Zorunlu boyutlara ek olarak: adres çubuğu açık telefonlar, çok küçük telefon, tablet, büyük ekran.
const EK = [
  {ad: "telefon dik, çubuklu", width: 390, height: 664, dpr: 3, dokunma: true},
  {ad: "küçük telefon dik, çubuklu", width: 360, height: 560, dpr: 2, dokunma: true},
  {ad: "telefon yatay, çubuklu", width: 750, height: 340, dpr: 3, dokunma: true},
  {ad: "eski telefon dik", width: 320, height: 568, dpr: 2, dokunma: true},
  {ad: "tablet dik", width: 768, height: 1024, dpr: 2, dokunma: true},
  {ad: "büyük ekran", width: 1920, height: 1080}
];
const EN_KUCUK_DUGME = 44; // px, en ve boy (K-028)
const EN_KUCUK_YAZI = 12; // px
const ARALIK = 4; // px, 44 pikselden küçük hedefin komşusuna uzaklığı
// 7d'den önceki saha genişlikleri (ana oyun, seri bitti, maç, frikik); hiçbiri %5'ten fazla küçülmez. Dik ekranda saha ekrandan geniş olabilir: kenarları kırpılır (K-035).
const ONCEKI_SAHA = {
  "1440×813": [1045, 1045, 1085, 1085], "1031×580": [706, 706, 766, 766], "836×470": [593, 593, 602, 602], "640×360": [448, 448, 406, 406],
  "390×844": [375, 375, 364, 364], "360×640": [346, 346, 334, 334], "844×390": [497, 497, 579, 579], "390×664": [375, 375, 364, 364],
  "360×560": [346, 346, 334, 334], "750×340": [416, 416, 498, 498], "320×568": [306, 306, 294, 294], "768×1024": [655, 655, 602, 602],
  "1920×1080": [1465, 1465, 1129, 1129]
};
const SAHA_HALLERI = ["ana oyun", "ana, seri bitti", "maç, şut sırası", "frikik"];
const NOKTALAR = {kale: [[226, 116], [594, 116], [226, 285], [594, 285]], top: [[388, 435], [432, 435], [410, 457]]};

// Tarayıcının içinde çalışır; sorunları metin olarak döndürür.
function incele({kap, gerekli, kayan, enKucuk, enKucukYazi, aralik, noktalar}) {
  const sorun = [], G = innerWidth, Y = innerHeight, kok = document.scrollingElement;
  if (kok.scrollHeight > Y) sorun.push(`sayfa ${kok.scrollHeight - Y} px dikey taşıyor`);
  if (kok.scrollWidth > G) sorun.push(`sayfa ${kok.scrollWidth - G} px yatay taşıyor`);
  scrollTo(0, 9999);
  if (scrollY || scrollX) sorun.push(`sayfa kaydı (${scrollX}, ${scrollY})`);
  scrollTo(0, 0);

  const icinde = r => r.left >= -0.5 && r.top >= -0.5 && r.right <= G + 0.5 && r.bottom <= Y + 0.5;
  const kisa = r => `${Math.round(r.left)},${Math.round(r.top)}–${Math.round(r.right)},${Math.round(r.bottom)}`;
  // Yalnızca ekran okuyucuya bırakılan başlık (clip-path) görünür sayılmaz.
  const gizli = el => { for (let k = el; k; k = k.parentElement) if (getComputedStyle(k).clipPath === "inset(50%)") return true; return false; };
  const gorunur = el => el.checkVisibility() && el.getBoundingClientRect().width > 1 && !gizli(el);
  const serbest = el => kayan.some(s => el.closest(s)); // kendi içinde kayan listeler
  const ana = document.querySelector(kap);

  // Gerekli denetimler
  const kutular = [];
  for (const secici of gerekli) {
    const uyanlar = [...document.querySelectorAll(secici)].filter(gorunur);
    if (!uyanlar.length) sorun.push(`${secici} görünmüyor`);
    for (const el of uyanlar) {
      const r = el.getBoundingClientRect();
      const ad = el.id ? "#" + el.id : `${secici} "${el.textContent.trim().slice(0, 12)}"`;
      if (!icinde(r)) { sorun.push(`${ad} ekran dışında (${kisa(r)})`); continue; }
      if (r.height < enKucuk - 0.1 || r.width < enKucuk - 0.1) sorun.push(`${ad} çok küçük (${r.width.toFixed(1)}×${r.height.toFixed(1)}, en az ${enKucuk})`);
      const ust = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (ust !== el && !el.contains(ust)) sorun.push(`${ad} örtülü (${ust?.id || ust?.className || ust?.tagName})`);
      kutular.push([ad, r]);
    }
  }
  kutular.forEach(([a, r], i) => kutular.slice(i + 1).forEach(([b, s]) => {
    const en = Math.min(r.right, s.right) - Math.max(r.left, s.left), boy = Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top);
    if (en > 1 && boy > 1) sorun.push(`${a} ile ${b} üst üste`);
    else if (Math.min(r.width, r.height, s.width, s.height) < enKucuk - 0.1 && Math.max(-en, -boy) < aralik - 0.1) sorun.push(`${a} ile ${b} çok yakın (${Math.max(-en, -boy).toFixed(1)} px)`);
  }));

  // Kesilen yazılar ve taşan kutular
  for (const el of [ana, ...ana.querySelectorAll("*")]) {
    if (!gorunur(el) || serbest(el) || el.tagName === "CANVAS") continue;
    const stil = getComputedStyle(el);
    // Bilerek taşanlar: dik ekranda sahanın yanları (K-035), kutudan çıkan ürünün arkasındaki ışınlar
    if (stil.overflowY !== "visible" && !el.matches(".view, .play-field, #boxReward") && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) {
      sorun.push(`${el.id ? "#" + el.id : el.className || el.tagName} içeriği sığmıyor (${el.scrollWidth}×${el.scrollHeight} / ${el.clientWidth}×${el.clientHeight})`);
    }
    for (const d of el.childNodes) {
      if (d.nodeType !== 3 || !d.nodeValue.trim()) continue;
      if (parseFloat(stil.fontSize) < enKucukYazi - 0.01) sorun.push(`yazı küçük: "${d.nodeValue.trim().slice(0, 24)}" (${stil.fontSize})`);
      const aralik = document.createRange();
      aralik.selectNodeContents(d);
      const r = aralik.getBoundingClientRect(), k = el.getBoundingClientRect(), pay = 2 + parseFloat(stil.fontSize) * 0.25; // sık satır aralığı kesilme sayılmaz
      if (r.width && (!icinde(r) || (stil.display !== "inline" && (r.left < k.left - 1 || r.right > k.right + 1 || r.top < k.top - pay || r.bottom > k.bottom + pay)))) {
        sorun.push(`yazı kesiliyor: "${d.nodeValue.trim().slice(0, 24)}" (${kisa(r)})`);
      }
    }
  }

  // Kale ve top, sahanın üstünde ve örtülmeden
  let enKucukDugme = Infinity;
  for (const [, r] of kutular) enKucukDugme = Math.min(enKucukDugme, r.height, r.width);
  for (const [ad, x, y, tuval] of noktalar) {
    const ust = document.elementFromPoint(x, y);
    if (!(x >= 0 && y >= 0 && x <= G && y <= Y)) sorun.push(`${ad} ekran dışında (${Math.round(x)}, ${Math.round(y)})`);
    else if (ust !== document.querySelector(tuval)) sorun.push(`${ad} örtülü (${ust?.id || ust?.className || ust?.tagName})`);
  }

  // Hata ayıklama için kaba yerleşim
  const plan = [...ana.querySelectorAll("*")].filter(el => gorunur(el) && !serbest(el)).map(el => {
    const r = el.getBoundingClientRect();
    const yazi = [...el.childNodes].filter(d => d.nodeType === 3).map(d => d.nodeValue.trim()).join(" ").slice(0, 40);
    return [el.id || el.className || el.tagName, Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), yazi, parseFloat(getComputedStyle(el).fontSize)];
  });
  return {sorun, enKucukDugme, plan};
}

const MODLAR = ["#soundToggle", "#openFree", "#openTournament", "#openMatch", "#openMissions", "#openShop", "#languageToggle"];

oturum(MOTOR, async ({tarayici, ac}) => {
  const satirlar = [], hatalar = [], planlar = [], hata = h => hatalar.push(h);

  async function kontrol(sayfa, e, ad, {kap, gerekli, tuval = null, kayan = ["#matchLog"], resim = true, top = true}) {
    await ikiKare(sayfa);
    let genislik = null, noktalar = [];
    if (tuval) {
      const k = await goruntuYeri(sayfa.locator(tuval));
      genislik = k.olcek * 820;
      // Tuvalin çözünürlüğü ekrana uyar, 1× ile 1,5× arasındadır (P1-14, K-021)
      const kat = Math.min(1.5, Math.max(1, Math.ceil(k.olcek * (e.dpr ?? 1) * 10 - 0.01) / 10)), [en, boy] = await sayfa.locator(tuval).evaluate(t => [t.width, t.height]);
      if (en !== Math.round(820 * kat) || boy !== Math.round(510 * kat)) hata(`${e.ad} ${e.width}×${e.height}, ${ad}: tuval ${en}×${boy}, beklenen ${kat} kat`);
      noktalar = Object.entries(NOKTALAR).filter(([n]) => top || n !== "top").flatMap(([n, liste]) => liste.map(([x, y]) => [n, k.sol + x * k.olcek, k.ust + y * k.olcek, tuval]));
    }
    const {sorun, enKucukDugme, plan} = await sayfa.evaluate(incele, {kap, gerekli, kayan, enKucuk: EN_KUCUK_DUGME, enKucukYazi: EN_KUCUK_YAZI, aralik: ARALIK, noktalar});
    const onceki = ONCEKI_SAHA[`${e.width}×${e.height}`]?.[SAHA_HALLERI.indexOf(ad.replace(/ \(\p{L}{2}\)$/u, ""))];
    if (onceki && genislik < onceki * 0.95) sorun.push(`saha ${Math.round(genislik)} px, önceki ${onceki} px`);
    for (const s of new Set(sorun)) hata(`${e.ad} ${e.width}×${e.height}, ${ad}: ${s}`);
    satirlar.push(`| ${ekranAdi(e)} | ${ad} | ${genislik ? Math.round(genislik) + " px" : "—"} | ${Number.isFinite(enKucukDugme) ? Math.round(enKucukDugme) + " px" : "—"} | ${sorun.length ? "KALDI" : "geçti"} |`);
    planlar.push(JSON.stringify({ekran: [e.width, e.height], ad, plan}));
    if (resim && e.zorunlu) await sayfa.screenshot({path: path.join(RESIMLER, `yerlesim-${MOTOR}-${e.width}x${e.height}-${ad.replace(/[^\p{L}\d]+/gu, "-")}.png`)});
  }
  const bekle = (sayfa, kosul) => sayfa.waitForFunction(kosul, null, {timeout: 8000});
  // Kaydırarak yardım etmeyen basış: düğme ekranda değilse yukarıdaki kontrol zaten kalmıştır, akış yine sürer.
  const bas = (sayfa, secici) => sayfa.evaluate(s => [...document.querySelectorAll(s)].find(el => el.checkVisibility()).click(), secici);

  // Sonuç ekranı ölçülürken sıradaki şut kendiliğinden hazırlanmasın (K-025); akışın kendisini akis.js dener.
  const sonuctaDur = async sayfa => { await bekle(sayfa, () => state === "scored"); await sayfa.evaluate(() => { nextShotIn = Infinity; }); };
  const siradaki = async sayfa => { await sayfa.evaluate(() => nextShot()); await sayfa.waitForTimeout(350); };
  const at = sayfa => sayfa.evaluate(() => fire()); // kaydırmanın kendisini nisan.js ve akis.js dener

  const ANA = {kap: ".page", tuval: "#field", gerekli: MODLAR};
  const MAC = {kap: "#matchDialog", tuval: "#matchField"};
  const FRIKIK = {kap: "#freeDialog", tuval: "#freeField"};

  // İlk oyun ipucu (K-029): kale ile topun arasındaki çimde, sahanın içinde; dokunma ve kaydırma altındaki tuvale gider
  async function ipucu(sayfa, e, ek, sira) {
    const yer = `${e.ad} ${e.width}×${e.height}${ek}, ${sira}. ipucu`, k = await goruntuYeri(sayfa.locator("#field"));
    const i = await sayfa.evaluate(() => {
      const el = get("tip"), r = el.getBoundingClientRect(), altinda = [];
      for (const x of [r.left + 2, r.left + r.width / 2, r.right - 2]) for (const y of [r.top + 2, r.top + r.height / 2, r.bottom - 2]) altinda.push(document.elementFromPoint(x, y)?.id);
      return {gizli: el.hidden, yazi: el.textContent, sol: r.left, sag: r.right, en: innerWidth, ust: r.top, alt: r.bottom, altinda: [...new Set(altinda)].join(), sigar: el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1};
    });
    const olcu = `${Math.round(i.sol)},${Math.round(i.ust)}–${Math.round(i.sag)},${Math.round(i.alt)}`;
    if (i.gizli || !i.yazi) return hata(`${yer}: görünmüyor`);
    if (i.altinda !== "field") hata(`${yer}: dokunmayı engelliyor (${i.altinda})`);
    if (!i.sigar) hata(`${yer}: yazı sığmıyor`);
    if (i.ust < k.ust + 285 * k.olcek || i.alt > k.ust + 413 * k.olcek) hata(`${yer}: kaleye veya topa taşıyor (${olcu}; çim ${Math.round(k.ust + 285 * k.olcek)}–${Math.round(k.ust + 413 * k.olcek)})`);
    if (i.sol < Math.max(0, k.sol) || i.sag > Math.min(i.en, k.sol + 820 * k.olcek)) hata(`${yer}: sahadan taşıyor (${olcu})`);
  }

  async function anaOyun(sayfa, e, ek = "") {
    await kontrol(sayfa, e, "ana oyun" + ek, ANA);
    await ipucu(sayfa, e, ek, 1);
    const once = await goruntuYeri(sayfa.locator("#field"));
    await at(sayfa);
    await sonuctaDur(sayfa);
    await ikiKare(sayfa);
    // Sonuç yazılınca saha yerinde ve aynı boyda kalır; sonuç ekran okuyucu için sayfadadır
    const sonra = await goruntuYeri(sayfa.locator("#field")), fark = ["sol", "ust", "olcek"].filter(a => Math.abs(once[a] - sonra[a]) > (a === "olcek" ? 0.002 : 0.6));
    if (fark.length) hata(`${e.ad} ${e.width}×${e.height}${ek}: sonuç yazılınca saha oynuyor (${Math.round(once.olcek * 820)} → ${Math.round(sonra.olcek * 820)} px)`);
    if (!await sayfa.evaluate(() => get("result").textContent.trim() && get("result").checkVisibility())) hata(`${e.ad} ${e.width}×${e.height}${ek}: sonuç ekran okuyucuya kapalı`);
    await kontrol(sayfa, e, "ana, şuttan sonra" + ek, {...ANA, resim: false});
    await siradaki(sayfa);
    await kontrol(sayfa, e, "ana, ikinci şut" + ek, ANA);
    await ipucu(sayfa, e, ek, 2);
    // Başlık satırındaki en uzun yazı sahayı oynatmaz; sürüm numarası öteki hâllerde görünür (K-040)
    const surum = await sayfa.evaluate(() => {
      const olc = () => { const r = get("field").getBoundingClientRect(), s = get("surum").getBoundingClientRect(), a = document.createRange(); a.selectNodeContents(get("surum")); const y = a.getBoundingClientRect(); return {saha: [r.left, r.top, r.width].map(Math.round).join(), gorunur: y.top >= s.top - 2 && y.bottom <= s.bottom + 2 && y.left >= s.left - 1 && y.right <= s.right + 1}; };
      const yazi = get("fieldStatus").textContent, once = olc();
      setText(get("fieldStatus"), "🔥 KRİTİK SON ŞUT!");
      const sonra = olc(), sigar = get("fieldStatus").getBoundingClientRect().right <= innerWidth;
      get("fieldStatus").textContent = yazi;
      return {once, sonra, sigar};
    });
    if (!surum.once.gorunur) hata(`${e.ad} ${e.width}×${e.height}${ek}: sürüm numarası görünmüyor`);
    if (surum.once.saha !== surum.sonra.saha || !surum.sigar) hata(`${e.ad} ${e.width}×${e.height}${ek}: son şut yazısı başlık satırını bozuyor (${surum.once.saha} → ${surum.sonra.saha})`);
    await sayfa.evaluate(() => { results = ["goal", "goal", "goal", "goal"]; });
    await at(sayfa);
    await bekle(sayfa, () => state === "done");
    // Sonuç satırının en uzun hâli
    await sayfa.evaluate(() => setText(get("result"), "Kaleci kurtardı!", ["Seri tamamlandı. {0} / {1} gol.", 4, 5], ["{0} altın kazandın!", 10]));
    await ikiKare(sayfa);
    // Seri bitince de saha oynamaz (K-044). Dik ekranda "Yeniden oyna" sahanın alt kenarındadır, atılacak top yoktur; kale açık kalır.
    const bitti = await goruntuYeri(sayfa.locator("#field")), oynayan = ["sol", "ust", "olcek"].filter(a => Math.abs(once[a] - bitti[a]) > (a === "olcek" ? 0.002 : 0.6));
    if (oynayan.length) hata(`${e.ad} ${e.width}×${e.height}${ek}: seri bitince saha oynuyor (${Math.round(once.olcek * 820)} → ${Math.round(bitti.olcek * 820)} px)`);
    if (!await sayfa.evaluate(() => get("result").checkVisibility())) hata(`${e.ad} ${e.width}×${e.height}${ek}: seri sonucu ekran okuyucuya kapalı`);
    const SERI_SONU = {...ANA, gerekli: [...MODLAR, "#playAgain"], top: false};
    await kontrol(sayfa, e, "ana, seri bitti" + ek, SERI_SONU);
    // Kayıt uyarısı görünür, kaleyi örtmez
    await sayfa.evaluate(() => { get("saveWarning").hidden = false; });
    await kontrol(sayfa, e, "ana, kayıt uyarısı" + ek, SERI_SONU);
    const saha = await goruntuYeri(sayfa.locator("#field")), uyari = await sayfa.locator("#saveWarning").boundingBox();
    const kale = saha.ust + 105 * saha.olcek; // üst direğin üst kenarı
    if (!uyari || uyari.y + uyari.height > kale) hata(`${e.ad} ${e.width}×${e.height}: kayıt uyarısı kaleyi örtüyor (${uyari && Math.round(uyari.y + uyari.height)} > ${Math.round(kale)})`);
  }
  async function macPenceresi(sayfa, e, ek = "") {
    await bas(sayfa, "#openMatch");
    await sayfa.evaluate(() => { matchState.robotName = "Kaptan Bot"; renderMatch(); });
    await kontrol(sayfa, e, "maç, şut sırası" + ek, {...MAC, gerekli: ["#closeMatch", "#matchSoundToggle"]});
    // Boş günlük görünmez; ilk sonuç yazılınca hiçbir denetim ve saha yerinden oynamaz (K-028)
    const gunluk = await sayfa.evaluate(() => {
      const yerler = () => JSON.stringify(["#matchField", "#closeMatch", "#matchStatus", "#matchPowerRead", "#matchLog"].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [s, r.left, r.top, r.width, r.height].join(" "); }));
      const cizgi = () => getComputedStyle(get("matchLog")).borderTopColor;
      const bos = [yerler(), cizgi(), get("matchLog").textContent];
      matchState.log = [{who: "Sen", direction: "Sağ", goal: true}]; renderMatch();
      const dolu = [yerler(), cizgi()], boy = get("matchLog").clientHeight, satir = get("matchLog").firstElementChild.offsetHeight;
      matchState.log = []; renderMatch();
      return {bos, dolu, boy, satir};
    });
    const yer = `${e.ad} ${e.width}×${e.height}${ek}, maç günlüğü`;
    if (gunluk.bos[0] !== gunluk.dolu[0]) hata(`${yer}: ilk sonuçla yerleşim oynadı\n  ${gunluk.bos[0]}\n  ${gunluk.dolu[0]}`);
    if (gunluk.bos[2] || !/, 0\)|transparent/.test(gunluk.bos[1]) || gunluk.bos[1] === gunluk.dolu[1]) hata(`${yer}: boşken görünüyor (${gunluk.bos[1]})`);
    if (gunluk.boy < gunluk.satir) hata(`${yer}: tek satır sığmıyor (${gunluk.boy} / ${gunluk.satir})`);
    await sayfa.evaluate(() => fireMatch());
    await bekle(sayfa, () => matchState.phase === "defend");
    await kontrol(sayfa, e, "maç, kurtarış sırası" + ek, {...MAC, gerekli: ["#closeMatch", "#matchSoundToggle"]});
    await sayfa.evaluate(() => {
      matchState.round = 2;
      matchState.log = Array.from({length: 5}, (_, i) => ({who: i % 2 ? "Kaptan Bot" : "Sen", direction: "Sağ", goal: false}));
    });
    await sayfa.evaluate(() => defendMatch("Sol"));
    await bekle(sayfa, () => matchState.phase === "done");
    await kontrol(sayfa, e, "maç bitti" + ek, {...MAC, gerekli: ["#closeMatch", "#restartMatch"]});
    await bas(sayfa, "#closeMatch");
  }
  async function frikik(sayfa, e, ek = "") {
    await bas(sayfa, "#openFree");
    await kontrol(sayfa, e, "frikik" + ek, {...FRIKIK, gerekli: ["#closeFree", "#freeSoundToggle"]});
    // Baraj uyarısının iki yazısı, en geniş halkayla
    for (const [ad, y, guc] of [["baraj uyarısı", 245, 100], ["barajda kalan şut", 260, 68]]) {
      await sayfa.evaluate(([y, guc]) => { aimFree({aim: {x: 410, y}, power: guc}); }, [y, guc]);
      if (!/baraja/.test(await sayfa.textContent("#freeStatus")) && !ek) hata(`${e.ad}: ${ad} yazısı görünmüyor`);
      await kontrol(sayfa, e, "frikik, " + ad + ek, {...FRIKIK, gerekli: ["#closeFree", "#freeSoundToggle"], resim: y === 245});
    }
    await sayfa.evaluate(() => { aimFree(null); freeShots = 4; fireFree(); });
    await bekle(sayfa, () => freeShots === 5 && !get("freeRestart").hidden);
    await kontrol(sayfa, e, "frikik, seri bitti" + ek, {...FRIKIK, gerekli: ["#closeFree", "#freeSoundToggle", "#freeRestart"]});
    await bas(sayfa, "#closeFree");
  }

  // Her dil bütün hâlleriyle ve bütün boyutlarda denenir (K-018); İngilizce ek boyutlardan yalnızca en darında açılır.
  const DILLER = ["es-ES", "de-DE", "fr-FR"];
  const turlar = [...EKRANLAR, ...EK].flatMap(e => [[e, "tr-TR", ""], ...(e.zorunlu || e.width === 320 ? [[e, "en-US", " (en)"]] : []), ...DILLER.map(d => [e, d, ` (${d.slice(0, 2)})`])]);
  for (const [e, dil, ek] of turlar) {
    const {baglam, sayfa} = await ac(e, {dil, hata});
    await bas(sayfa, "#languageToggle");
    await kontrol(sayfa, e, "dil seçimi" + ek, {kap: "#languageDialog", gerekli: ["#languageDialog .shop-close", "#languageList button"], resim: ek === ""});
    await bas(sayfa, "#languageDialog .shop-close");
    await sayfa.keyboard.press("Escape");
    await kontrol(sayfa, e, "duraklatma" + ek, {kap: "#pauseDialog", gerekli: ["#resumeGame"], resim: ek === ""});
    await bas(sayfa, "#resumeGame");
    await anaOyun(sayfa, e, ek);
    await macPenceresi(sayfa, e, ek);
    await frikik(sayfa, e, ek);

    await bas(sayfa, "#openTournament");
    await kontrol(sayfa, e, "turnuva girişi" + ek, {kap: "#tournamentDialog", gerekli: ["#tournamentDialog .shop-close", "#startTournament"], resim: false});
    await bas(sayfa, "#startTournament");
    await sayfa.evaluate(() => {
      Object.assign(matchState, {robotName: "Kaptan Bot", round: 2, playerGoals: 3, phase: "defend",
        log: Array.from({length: 5}, (_, i) => ({who: i % 2 ? "Kaptan Bot" : "Sen", direction: "Orta", goal: true}))});
      renderMatch();
    });
    await kontrol(sayfa, e, "turnuva, kurtarış sırası" + ek, {...MAC, gerekli: ["#closeMatch"], resim: false});
    await sayfa.evaluate(() => defendMatch("Sol"));
    await bekle(sayfa, () => matchState.phase === "done");
    await kontrol(sayfa, e, "turnuva, tur kazanıldı" + ek, {...MAC, gerekli: ["#closeMatch", "#restartMatch"]});
    // Yarım turnuva: şut sırasında en uzun başlıklarla; sonra devam ve yeni turnuva onayı
    await bas(sayfa, "#restartMatch");
    await sayfa.evaluate(() => { matchState.robotName = "Kaptan Bot"; matchState.power = 100; renderMatch(); });
    await kontrol(sayfa, e, "turnuva, şut sırası" + ek, {...MAC, gerekli: ["#closeMatch", "#matchSoundToggle"]});
    await bas(sayfa, "#closeMatch");
    await bas(sayfa, "#openTournament");
    await kontrol(sayfa, e, "yarım turnuva" + ek, {kap: "#tournamentDialog", gerekli: ["#tournamentDialog .shop-close", "#continueTournament", "#startTournament"]});
    await bas(sayfa, "#startTournament");
    await kontrol(sayfa, e, "yeni turnuva onayı" + ek, {kap: "#tournamentDialog", gerekli: ["#tournamentDialog .shop-close", "#dropTournament", "#keepTournament"], resim: false});
    await bas(sayfa, "#keepTournament");
    await bas(sayfa, "#continueTournament");
    await bas(sayfa, "#closeMatch");

    await bas(sayfa, "#openShop");
    for (const bolum of ["#showBalls", "#showShirts", "#showStadiums", "#showBoxes"]) {
      await bas(sayfa, bolum);
      await kontrol(sayfa, e, "dükkân " + bolum.slice(5) + ek, {kap: "#shop", kayan: [".shop-grid"], resim: bolum === "#showBalls",
        gerekli: ["#shop .shop-close", ".shop-categories button", ...(bolum === "#showShirts" ? ["#starterShirt"] : [])]});
    }
    // Kutu açılışı: gerçek akış, en büyük kutu
    await sayfa.evaluate(() => { updateProfile(p => ({...p, gold: 500})); });
    await bekle(sayfa, () => !get("shopItems").lastElementChild.querySelector("button").disabled);
    await sayfa.evaluate(() => { get("shopItems").lastElementChild.querySelector("button").click(); });
    await bekle(sayfa, () => document.querySelector("#boxReward[open]"));
    await kontrol(sayfa, e, "kutudan çıkan ürün" + ek, {kap: "#boxReward", gerekli: ["#boxReward button"], resim: false});
    await bas(sayfa, "#boxReward button");
    await bas(sayfa, "#boxReward button");
    await bas(sayfa, "#openMissions");
    // Pencere ilk görevden açılır, yalnızca liste kayar; başlık ve "Kapat" her durumda ekranda ve basılabilir (P1-6).
    // Ok tuşu listeyi kaydırır, arkadaki nişanı değiştirmez (P1-5).
    const nerede = `${e.ad} ${e.width}×${e.height}${ek}, görevler`;
    const oku = () => sayfa.evaluate(() => {
      const liste = get("missionRows"), l = liste.getBoundingClientRect(), G = innerWidth, Y = innerHeight;
      const ekranda = r => r.width > 0 && r.left >= 0 && r.top >= 0 && r.right <= G && r.bottom <= Y;
      const basilir = el => { const r = el.getBoundingClientRect(); return ekranda(r) && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === el; };
      const gorunen = el => { const r = el.getBoundingClientRect(); return ekranda(r) && r.top >= l.top - 1 && r.bottom <= l.bottom + 1; };
      const adlar = [...liste.querySelectorAll("strong")];
      return {kayma: liste.scrollTop, son: liste.scrollHeight - liste.clientHeight, yukseklik: l.height, pencere: liste.closest("dialog").scrollTop,
        kapat: basilir(get("closeMissions")), baslik: ekranda(get("missionTitle").getBoundingClientRect()), ayri: l.bottom <= get("closeMissions").getBoundingClientRect().top + 1,
        ilk: gorunen(adlar[0]), sonuncu: gorunen(adlar.at(-1)), odak: document.activeElement.id, nisan: JSON.stringify(aim)};
    });
    const sina = async yer => {
      await ikiKare(sayfa);
      const g = await oku();
      if (!g.kapat || !g.baslik || !g.ayri || g.pencere) hata(`${nerede}, ${yer}: başlık veya kapatma düğmesi ekranda değil (${JSON.stringify(g)})`);
      if (g.odak !== "missionRows") hata(`${nerede}, ${yer}: odak ${g.odak || "yok"}`);
      return g;
    };
    const acilis = await sina("açılışta");
    if (acilis.kayma !== 0 || !acilis.ilk) hata(`${nerede}: ilk görevden açılmadı (${JSON.stringify(acilis)})`);
    if (acilis.yukseklik < 100) hata(`${nerede}: liste çok dar (${Math.round(acilis.yukseklik)} px)`);
    await kontrol(sayfa, e, "görevler" + ek, {kap: "dialog[open]", kayan: ["#missionRows"], gerekli: ["#closeMissions"]});
    await sayfa.keyboard.press("ArrowDown");
    await sayfa.waitForFunction(() => get("missionRows").scrollTop > 0, null, {timeout: 3000}).catch(() => hata(`${nerede}: ok tuşu listeyi kaydırmadı`));
    if ((await sina("ok tuşundan sonra")).nisan !== acilis.nisan) hata(`${nerede}: nişan değişti`);
    await sayfa.evaluate(() => { const l = get("missionRows"); l.scrollTop = (l.scrollHeight - l.clientHeight) / 2; });
    await sina("liste ortasında");
    await sayfa.evaluate(() => { const l = get("missionRows"); l.scrollTop = l.scrollHeight; });
    const son = await sina("liste sonunda");
    if (son.kayma < son.son - 1 || !son.sonuncu) hata(`${nerede}: son göreve ulaşılmadı (${JSON.stringify(son)})`);
    // Ödül alınınca liste yenilenir; odak listede, düğme ekranda kalır
    await sayfa.evaluate(() => { updateProfile(p => ({...p, missionGoals: 200})); });
    await bekle(sayfa, () => [...document.querySelectorAll("#missionRows button")].some(b => !b.disabled));
    await sayfa.evaluate(() => { const b = [...document.querySelectorAll("#missionRows button")].find(b => !b.disabled); b.focus(); b.click(); });
    await bekle(sayfa, () => profile.missionClaimed.length > 0);
    await sina("ödülden sonra");
    await bas(sayfa, "#closeMissions");
    await baglam.close();
  }

  // Telefon çevrilince oyun kaldığı yerden sürer ve nişan yeni yerleşimde de doğrudur.
  for (const [saha, ayar, nisan] of [["ana", ANA, () => gesture?.aim], ["maç", {...MAC, gerekli: ["#closeMatch"]}, () => matchSwipe?.aim]]) {
    const dik = EKRANLAR.find(e => e.width === 390), yatay = EKRANLAR.find(e => e.width === 844);
    const {baglam, sayfa} = await ac(dik, {hata});
    await at(sayfa);
    await sonuctaDur(sayfa);
    await siradaki(sayfa);
    if (saha === "maç") await bas(sayfa, "#openMatch");
    const oku = () => sayfa.evaluate(() => JSON.stringify([results, state, matchState?.phase]));
    const dokun = async ([x, y]) => {
      const parmak = await kaydir(sayfa, dik, ayar.tuval, yolu(x, y), {birak: false}), {k} = parmak;
      const n = await sayfa.evaluate(nisan) ?? {x: Infinity, y: Infinity};
      await parmak.vazgec();
      const fark = Math.hypot(n.x - x, n.y - y) * k.olcek;
      if (!(fark <= 2)) hata(`çevirme, ${saha}: nişan ${fark.toFixed(1)} px uzakta`);
    };
    await dokun([300, 150]);
    for (const e of [yatay, dik]) {
      const once = await oku();
      await sayfa.setViewportSize({width: e.width, height: e.height});
      await ikiKare(sayfa);
      if (await oku() !== once) hata(`çevirme, ${saha}: oyun durumu değişti`);
      await kontrol(sayfa, e, `${saha}, telefon çevrildi`, {...ayar, resim: false});
      await dokun([540, 170]);
      await dokun([300, 150]);
    }
    await baglam.close();
  }

  console.log("::group::Yerleşim planları\n" + planlar.join("\n") + "\n::endgroup::");
  bitir([`### Yerleşim, gerçek tarayıcı motoru: ${MOTOR} ${tarayici.version()}`, "", "| Ekran | Durum | Saha genişliği | En küçük hedef kenarı | Sonuç |", "|---|---|---:|---:|---|", ...satirlar], hatalar);
}).catch(h => { console.error(h); process.exit(1); });
