"use strict";

// Denetimde kod okuyarak veya tarayıcıda görülen, 18 kontrolün dışında kalan bulgular ve çizim sayaçları.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac} = require("./lib/oyun");
const {bilinenHata, kosul} = require("./lib/bilinen");
const {sirayla} = require("./lib/rastgele");

test("Depolama engelliyken oyun çalışır, altın oturum boyunca kalır", () => {
  const o = ac();
  const engel = () => { throw new Error("depolama engelli"); };
  o.w.Storage.prototype.getItem = engel;
  o.w.Storage.prototype.setItem = engel;
  o.oyun.updateProfile(p => ({...p, gold: 55}));
  o.oyun.updateProfile(p => ({...p, gold: p.gold + 1}));
  assert.equal(o.oyun.profile.gold, 56);
  assert.deepEqual(o.hatalar, []);
});

test("Yüklenen betikler index.html'dekilerle aynı ve depoda var", () => {
  const o = ac();
  assert.ok(o.dosyalar.length > 0);
  assert.ok(o.dosyalar.every(d => !/^https?:/.test(d)), "dış betik: " + o.dosyalar);
});

test("Penaltı karesinin çizim çağrısı bütçede (en fazla 400)", t => {
  const o = ac();
  o.cizim.toplam = 0;
  o.oyun.draw();
  t.diagnostic(o.cizim.toplam + " çağrı");
  assert.ok(o.cizim.toplam <= 400);
});

test("Frikik karesinin çizim çağrısı bütçede (en fazla 1000)", t => {
  const o = ac();
  o.cizim.toplam = 0;
  o.oyun.drawFree();
  t.diagnostic(o.cizim.toplam + " çağrı");
  assert.ok(o.cizim.toplam <= 1000);
});

bilinenHata("P0-1", "maç sahasında dokunulan yer ile nişan arası en fazla 2 px", () => {
  const o = ac();
  o.kutu("matchField", 486, 252);
  const olcek = Math.min(486 / 820, 252 / 510), solBosluk = (486 - 820 * olcek) / 2;
  const p = o.oyun.matchPoint({clientX: solBosluk + 594 * olcek, clientY: 116 * olcek});
  assert.ok(Math.hypot(p.x - 594, p.y - 116) <= 2, `(594, 116) yerine (${p.x.toFixed(0)}, ${p.y.toFixed(0)})`);
});

bilinenHata("P0-4", "İngilizcede düğmelerde Türkçe metin kalmaz", async () => {
  const o = ac({dil: "en-US"});
  for (const id of ["openMissions", "openMatch", "openFree", "openTournament", "openShop"]) o.tikla(id);
  const turkce = /[çğışöüÇĞİŞÖÜ]|\b(altın|kazan|Turnuva|Frikik|Gol|Kalan|Stadyum|Kutular|Kapat|Devam|Spiker)\b/;
  const kalan = new Set();
  await new Promise(setImmediate); // çeviri, sayfa değişikliğinden sonra çalışıyor
  for (const b of o.w.document.querySelectorAll("button")) {
    if (b.closest("#cornerDialog, [hidden], .shop-card")) continue;
    const metin = b.textContent.trim();
    if (turkce.test(metin)) kalan.add(metin);
  }
  assert.ok(kalan.size === 0, kalan.size + " düğme: " + [...kalan].slice(0, 6).join(" | "));
});

bilinenHata("P0-5", "bozuk kaydın ham hâli sonraki kayıtta silinmez", () => {
  const bozuk = '{"gold":420,"owned":["classic","blue"';
  const o = ac({kayit: bozuk});
  kosul(o.oyun.profile.gold === 0, "bozuk kayıt güvenli başlangıca düşmedi");
  o.oyun.updateProfile(p => ({...p, gold: 5}));
  const depo = o.w.localStorage;
  const degerler = Array.from({length: depo.length}, (_, i) => depo.getItem(depo.key(i)));
  kosul(degerler.some(d => d.includes('"gold":5')), "yeni kayıt yazılmadı");
  assert.ok(degerler.some(d => d.includes(bozuk) || d.includes(JSON.stringify(bozuk))), "ham veri silindi, üzerine yeni kayıt yazıldı");
});

bilinenHata("P1-7", "turnuva penceresi kapanınca ilerleme silinmez", () => {
  const o = ac();
  o.tikla("startTournament");
  kosul(o.oyun.tournament !== null, "turnuva başlamadı");
  o.tikla("closeMatch");
  assert.ok(o.oyun.tournament !== null, "turnuva silindi");
});

bilinenHata("P1-9", "maçta spiker sonucu top varmadan söylemez", () => {
  const o = ac({spiker: true});
  o.tikla("openMatch");
  const once = o.sesler.length, atis = o.saat();
  o.rastgele(sirayla(0.5));
  o.tikla("matchKick");
  while (o.oyun.matchState.phase === "playerFlight") o.kare();
  kosul(o.sesler.length > once, "spiker konuşmadı");
  const varis = o.saat() - atis, ses = o.sesler[once].zaman - atis;
  assert.ok(ses >= varis - 20, `ses ${ses.toFixed(0)} ms, top ${varis.toFixed(0)} ms`);
});

bilinenHata("P1-10", "gol atılınca stadyum yeniden çizilmez", () => {
  const o = ac();
  o.cizim.toplam = 0;
  o.oyun.updateProfile(p => ({...p, missionGoals: (p.missionGoals || 0) + 1}));
  assert.ok(o.cizim.toplam < 1000, o.cizim.toplam + " çizim çağrısı");
});
