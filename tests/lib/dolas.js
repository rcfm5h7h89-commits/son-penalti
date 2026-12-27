"use strict";

// Oyunun bütün ekranlarını ve sonuçlarını gezer; görünen her metni, etiketi, tuval yazısını toplar.

const {sirayla} = require("./rastgele");

const ETIKET = ["aria-label", "title", "placeholder"];

// Gizli pencereler de dahil: gizliyken Türkçe kalan bir metin, pencere açılınca görünürdü.
function sayfaMetinleri(o) {
  const metinler = [], {document, NodeFilter} = o.w;
  const gezgin = document.createTreeWalker(document.body, NodeFilter.SHOW_ALL);
  for (let d = gezgin.currentNode; d; d = gezgin.nextNode()) {
    if (d.nodeType === 3 && d.nodeValue.trim()) metinler.push(d.nodeValue.trim());
    if (d.nodeType === 1) for (const ad of ETIKET) if (d.hasAttribute(ad)) metinler.push(`${d.getAttribute(ad)}`);
  }
  return metinler;
}

async function dolas(o) {
  const gorulen = new Set();
  const al = () => sayfaMetinleri(o).forEach(m => gorulen.add(m));
  const bas = id => { o.tikla(id); al(); };
  const oyna = (ad, kosul) => { o.bekle(ad, () => { al(); return kosul(); }, {enFazla: 9000, adim: 80}); al(); };
  al();

  // Ana oyun: gol, kurtarış, dışarı, direk; ödüllü ve ödülsüz seri; dokuz nişan bölgesi
  for (const x of [300, 410, 520]) for (const y of [140, 200, 260]) { o.oyun.target(x, y); al(); }
  for (const sutlar of [[[560, 200], [410, 200], [640, 200], [226, 200], [560, 200]], Array(5).fill([560, 200])]) {
    for (const [i, [x, y]] of sutlar.entries()) {
      o.rastgele(sirayla(i === 1 ? 0.5 : 0.7));
      o.oyun.target(x, y);
      bas("kick");
      oyna("şut", () => o.oyun.state !== "flying");
      bas("kick");
      o.ilerlet(300); // hemen ardından gelen basış şut atmaz (K-025)
    }
  }

  // Dükkân ve kutular
  bas("openShop");
  o.oyun.updateProfile(p => ({...p, gold: 45}));
  for (const bolum of ["showBalls", "showShirts", "showStadiums"]) {
    bas(bolum);
    // Alınabilenler alınır, sahip olunanlar kullanılır, pahalı olana da basılır
    for (const kart of [...o.el("shopItems").children].slice(0, 6)) {
      const d = kart.querySelector("button");
      d.disabled = false; d.click(); al();
    }
  }
  bas("showShirts"); bas("starterShirt");
  o.oyun.updateProfile(p => ({...p, gold: 5000}));
  bas("showBoxes");
  for (const no of [0, 1, 0, 1]) {
    o.el("shopItems").children[no].querySelector("button").click();
    await new Promise(setImmediate); // ödül penceresi sonradan açılıyor
    al();
    for (let i = 0; i <= no; i++) bas("boxReward");
  }
  for (const b of ["showBalls", "showShirts", "showStadiums"]) bas(b);
  o.el("shop").close();

  // Görevler: devam eden, alınabilir, alınmış
  bas("openMissions");
  o.oyun.updateProfile(p => ({...p, missionGoals: 60, missionStats: {free: 60, corner: 60, match: 20, cup: 5}}));
  al();
  for (let tur = 0; tur < 6; tur++) for (let i = 0; i < 15; i++) {
    const d = o.w.document.querySelectorAll("#missionRows button")[i];
    if (!d.disabled) d.click();
    al();
  }
  bas("closeMissions");

  // Maç ve turnuva; oyuncu kazanır, kaybeder, berabere kalır
  function mac({kazan, kurtar}) {
    while (o.oyun.matchState.phase !== "done") {
      o.rastgele(sirayla(...(kazan ? [0.7] : [0.5])));
      Object.assign(o.oyun.matchState.aim, kazan ? {x: 560, y: 200} : {x: 640, y: 200});
      bas("matchKick");
      oyna("robotun sırası", () => o.oyun.matchState.phase === "defend");
      // Robot yönünü ve isabetini zardan seçer; doğru ya da yanlış yöne atlanır
      const s = o.oyun.matchState, yon = {Sol: 0, Orta: 1, "Sağ": 2}[s.robotShotZone];
      const dugme = o.w.document.querySelectorAll("#matchDirections button");
      dugme[kurtar ? yon ?? 0 : ((yon ?? 0) + 1) % 3].click();
      al();
      oyna("robotun şutu", () => ["player", "done"].includes(o.oyun.matchState.phase));
    }
    o.ilerlet(3000); // spiker maçın sonucunu, son şutun anonsu bitince söyler
    al();
  }
  bas("openMatch");
  for (const sonuc of [{kazan: true, kurtar: true}, {kazan: false, kurtar: false}, {kazan: true, kurtar: false}, {kazan: false, kurtar: true}]) {
    mac(sonuc);
    bas("restartMatch");
  }
  bas("closeMatch");
  bas("openTournament"); bas("startTournament");
  // Yarım turnuva: devam, yeni turnuva onayı ve vazgeçme
  bas("closeMatch"); bas("openTournament"); bas("startTournament"); bas("keepTournament"); bas("continueTournament");
  for (let i = 0; i < 4; i++) {
    mac({kazan: true, kurtar: true});
    bas("restartMatch");
  }
  mac({kazan: false, kurtar: true}); bas("restartMatch");
  mac({kazan: false, kurtar: false});
  bas("closeMatch");

  // Frikik ve (menüde gizli) korner: zar değerleri ve nişanlar bütün sonuçları üretir
  bas("openFree");
  for (let i = 0; i < 25; i++) {
    o.rastgele(sirayla(...[[0.5], [0.1], [0.9], [0.3, 0.8], [0.7, 0.2]][i % 5]));
    Object.assign(o.oyun.freeAim, [{x: 410, y: 270}, {x: 560, y: 150}, {x: 410, y: 150}, {x: 620, y: 80}, {x: 594, y: 200}][Math.floor(i / 5)]);
    if (i && i % 5 === 0) bas("freeRestart");
    bas("freeKick");
    oyna("frikik", () => !o.el("freeOutcome").hidden);
    o.ilerlet(3000, al);
  }
  o.el("freeDialog").close();
  bas("openCorner");
  for (let i = 0; i < 15; i++) {
    o.rastgele(sirayla(...[[0.5], [0.1], [0.9]][i % 3]));
    bas("cornerKick");
    if (i % 4 !== 3) { o.ilerlet(300); bas(i % 2 ? "cornerHead" : "cornerVolley"); }
    o.ilerlet(6000, al);
    if (o.el("cornerKick").disabled) bas("cornerRestart");
  }
  o.el("cornerDialog").close();
  return {sayfa: gorulen, tuval: o.cizim.yazilar, spiker: new Set(o.sesler.map(s => s.metin))};
}

module.exports = {dolas, sayfaMetinleri};
