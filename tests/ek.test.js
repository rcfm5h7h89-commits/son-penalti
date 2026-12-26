"use strict";

// Denetimde kod okuyarak veya tarayıcıda görülen diğer bulgular, depolama ve çizim sayaçları.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac} = require("./lib/oyun");
const {bilinenHata} = require("./lib/bilinen");
const {sirayla} = require("./lib/rastgele");

test("Oturum sırasında depolama engellenirse altın oturum boyunca kalır", () => {
  const o = ac();
  const engel = () => { throw new Error("depolama engelli"); };
  o.w.Storage.prototype.getItem = engel;
  o.w.Storage.prototype.setItem = engel;
  o.oyun.updateProfile(p => ({...p, gold: 55}));
  o.oyun.updateProfile(p => ({...p, gold: p.gold + 1}));
  assert.equal(o.oyun.profile.gold, 56);
  assert.deepEqual(o.hatalar, []);
});

for (const [ad, depoEngeli] of [["okuma ve yazma hata verirken", "yontem"], ["localStorage'a erişim yasakken", "erisim"]]) {
  test(`Açılıştan önce ${ad} oyun açılır ve seri tamamlanır`, () => {
    const o = ac({depoEngeli});
    assert.deepEqual(o.hatalar, []);
    o.rastgele(sirayla(0.7));
    for (let i = 0; i < 5; i++) {
      assert.equal(o.oyun.state, "ready");
      o.oyun.target(560, 200); // 0,7 zarında kaleci sola atlar, sağa atılan şut gol olur
      o.tikla("kick");
      o.bekle("şutun bitmesi", () => o.oyun.state !== "flying");
      if (i < 4) o.tikla("kick");
    }
    assert.equal(o.oyun.state, "done");
    assert.equal(o.oyun.results.join(), Array(5).fill("goal").join());
    assert.equal(o.oyun.profile.gold, 10);
    o.tikla("openMissions");
    o.tikla("openShop");
    assert.deepEqual(o.hatalar, []);
  });
}

test("Bekleme sınırı: gerçekleşmeyen koşul testi sonsuza kadar bekletmez", () => {
  assert.throws(() => ac().bekle("hiç olmayacak şey", () => false, {enFazla: 200}), /200 ms içinde gerçekleşmedi/);
});

test("Yüklenen betikler index.html'dekilerle aynı ve dış adres değil", () => {
  const o = ac();
  assert.ok(o.dosyalar.length > 0);
  assert.ok(o.dosyalar.every(d => !/^(https?:)?\/\//.test(d)), "dış betik: " + o.dosyalar);
});

for (const [ad, is, sinir] of [["Penaltı", "draw", 400], ["Frikik", "drawFree", 1000]]) {
  test(`${ad} karesinin çizim çağrısı bütçede (en fazla ${sinir})`, t => {
    const o = ac();
    o.cizim.toplam = 0;
    o.oyun[is]();
    t.diagnostic(o.cizim.toplam + " çağrı");
    assert.ok(o.cizim.toplam > 0 && o.cizim.toplam <= sinir);
  });
}

bilinenHata("P0-4", "İngilizcede düğmelerde Türkçe metin kalmaz", {
  kur: async () => {
    const o = ac({dil: "en-US"});
    assert.equal(o.w.document.documentElement.lang, "en");
    for (const id of ["openMissions", "openMatch", "openFree", "openTournament", "openShop"]) o.tikla(id);
    await new Promise(setImmediate); // çeviri, sayfa değişikliğinden sonra çalışıyor
    const turkce = /[çğışöüÇĞİŞÖÜ]|\b(altın|kazan|Turnuva|Frikik|Gol|Kalan|Stadyum|Kutular|Kapat|Devam|Spiker)\b/;
    const dugmeler = [...o.w.document.querySelectorAll("button")]
      .filter(b => !b.closest("#cornerDialog, [hidden], .shop-card")).map(b => b.textContent.trim());
    assert.ok(dugmeler.includes("Shoot ⚽"), "çeviri hiç çalışmadı");
    return [...new Set(dugmeler.filter(m => turkce.test(m)))];
  },
  hedef: kalan => ({dogru: kalan.length === 0, gorulen: `${kalan.length} düğme: ${kalan.slice(0, 5).join(" | ")}`}),
  beklenen: /^11 düğme: .*Frikik \| .*Turnuva \| .*Maç \| .*Görevler$/
});

bilinenHata("P0-5", "bozuk kaydın ham hâli sonraki kayıtta silinmez", {
  kur: () => {
    const bozuk = '{"gold":420,"owned":["classic","blue"';
    const o = ac({kayit: bozuk});
    assert.equal(o.oyun.profile.gold, 0);
    o.oyun.updateProfile(p => ({...p, gold: 5}));
    const depo = o.w.localStorage;
    const degerler = Array.from({length: depo.length}, (_, i) => depo.getItem(depo.key(i)));
    assert.ok(degerler.some(d => d.includes('"gold":5')), "yeni kayıt yazılmadı");
    return degerler.some(d => d.includes(bozuk) || d.includes(JSON.stringify(bozuk)));
  },
  hedef: duruyor => ({dogru: duruyor, gorulen: duruyor ? "ham veri duruyor" : "ham veri silindi"}),
  beklenen: /^ham veri silindi$/
});

bilinenHata("P1-7", "turnuva penceresi kapanınca ilerleme silinmez", {
  kur: () => {
    const o = ac();
    o.tikla("startTournament");
    assert.notEqual(o.oyun.tournament, null);
    o.tikla("closeMatch");
    return o.oyun.tournament;
  },
  hedef: t => ({dogru: t !== null, gorulen: t === null ? "turnuva silindi" : "turnuva duruyor"}),
  beklenen: /^turnuva silindi$/
});

bilinenHata("P1-9", "maçta spiker sonucu top varmadan söylemez", {
  kur: () => {
    const o = ac({spiker: true});
    o.tikla("openMatch");
    const once = o.sesler.length, atis = o.saat();
    o.rastgele(sirayla(0.5));
    o.tikla("matchKick");
    o.bekle("topun varması", () => o.oyun.matchState.phase !== "playerFlight", {enFazla: 2000});
    assert.ok(o.sesler.length > once, "spiker konuşmadı");
    return {varis: o.saat() - atis, ses: o.sesler[once].zaman - atis};
  },
  hedef: ({varis, ses}) => ({dogru: ses >= varis - 20, gorulen: `ses ${ses.toFixed(0)} ms, top ${varis.toFixed(0)} ms`}),
  beklenen: /^ses 0 ms, top 6\d\d ms$/
});

bilinenHata("P1-10", "gol atılınca stadyum yeniden çizilmez", {
  kur: () => {
    const o = ac();
    o.cizim.toplam = 0;
    o.oyun.updateProfile(p => ({...p, missionGoals: (p.missionGoals || 0) + 1}));
    return o.cizim.toplam;
  },
  hedef: n => ({dogru: n < 1000, gorulen: n + " çizim çağrısı"}),
  beklenen: /^9\d{3} çizim çağrısı$/
});
