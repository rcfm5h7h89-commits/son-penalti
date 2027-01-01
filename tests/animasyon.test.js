"use strict";

// Sonuçtan sonraki top, kaleci ve ağ hareketi (PR-11a, P1-13, K-030). Şutör: sutor.test.js. Hareketin doğal görünüp görünmediğini insan denemesi gösterir.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac, asama, yonSec} = require("./lib/oyun");
const {rastgele, sirayla} = require("./lib/rastgele");

const AZ = {hazirla: w => { w.matchMedia = s => ({matches: s.includes("reduce")}); }};
const ANLAR = Array.from({length: 73}, (_, i) => i / 60); // sonuçtan sonraki 1,2 saniye
const deger = (o, id, v) => { o.el(id).value = v; o.el(id).dispatchEvent(new o.w.Event("input")); };

// Rastgele nişanlarla oyunun kendi hesabından şutlar; her sonuçtan en az bir tane bulunur.
function sutlar(o, adet = 1500) {
  const z = rastgele(7), {makeShot, scatter, hitsWall} = o.oyun;
  o.rastgele(z);
  const liste = Array.from({length: adet}, (_, i) => {
    const power = 20 + Math.floor(z() * 81), aim = {x: 205 + z() * 410, y: 80 + z() * 220};
    const shot = {...makeShot(scatter(aim, power), power, i % 2 ? 410 : 380 + z() * 60, i % 5, z()), power};
    return i % 3 === 0 && hitsWall(shot.ends.x, shot.ends.y) ? {...shot, outcome: "wall", bounceDirection: z() < 0.5 ? -1 : 1} : shot;
  });
  assert.deepEqual([...new Set(liste.map(s => s.outcome))].sort(), ["goal", "miss", "post", "save", "wall"]);
  return liste;
}

// Üç modu aynı tohumla oynar; sonuçları, zar sayısını, sesleri ve zamanlarını döndürür.
function oyna(tohum, ayar) {
  const o = ac({efekt: {}, spiker: true, ...ayar}), z = rastgele(tohum), s = rastgele(tohum + 50);
  let zar = 0;
  o.rastgele(() => { zar++; return z(); });
  for (let i = 0; i < 5; i++) {
    o.ilerlet(400);
    deger(o, "power", 20 + Math.floor(s() * 81));
    o.oyun.target(240 + s() * 340, 130 + s() * 140);
    o.tikla("kick");
    o.bekle("sonuç", () => o.oyun.results.length === i + 1);
    if (i < 4) o.bekle("sıradaki şut", () => o.oyun.state === "ready");
  }
  o.tikla("openFree");
  for (let i = 0; i < 5; i++) {
    deger(o, "freePower", 20 + Math.floor(s() * 81));
    Object.assign(o.oyun.freeAim, {x: 240 + s() * 340, y: 130 + s() * 140});
    o.tikla("freeKick");
    o.bekle("frikik", () => o.oyun.freeScore.shots === i + 1);
    if (i < 4) o.bekle("sıradaki frikik", () => !o.oyun.freeScore.busy);
  }
  const frikik = o.oyun.freeScore.goals;
  o.tikla("closeFree");
  o.tikla("openMatch");
  for (let i = 0; i < 3; i++) {
    asama(o, "player");
    o.oyun.matchState.aim = {x: 260 + s() * 300, y: 140 + s() * 120};
    o.tikla("matchKick");
    asama(o, "defend");
    yonSec(o, ["Sol", "Orta", "Sağ"][Math.floor(s() * 3)]);
  }
  asama(o, "done");
  const {matchState: m, results, profile: {saveTime, ...profil}} = o.oyun;
  return JSON.parse(JSON.stringify({sonuc: [...results], frikik, mac: [m.playerGoals, m.robotGoals, m.log], zar, profil,
    efektler: o.efektler.calanlar.map(k => [k.ad, k.zaman]), anons: o.sesler.map(k => [k.zaman, k.metin]), saat: o.saat(), hatalar: o.hatalar}));
}

for (const tohum of [3, 11]) test(`Animasyon sonucu değiştirmez: çizimli, çizimsiz ve az hareketli oyun aynı (tohum ${tohum})`, () => {
  const tam = oyna(tohum);
  assert.deepEqual(tam.hatalar, []);
  assert.ok(tam.zar > 20 && tam.efektler.length > 10 && tam.anons.length > 5);
  const cizimsiz = kod => {
    const yeni = kod.replace(/(function drawShot\([^\n]*\{)\n/, "$1return;\n");
    if (kod.includes("function drawShot(")) assert.notEqual(yeni, kod);
    return yeni;
  };
  assert.deepEqual(oyna(tohum, {kodDegistir: cizimsiz}), tam);
  assert.deepEqual(oyna(tohum, AZ), tam);
});

test("Top doğru yerde durur: golde ağın içinde, öteki sonuçlarda kalenin dışında", () => {
  const o = ac(), {shotScene, goal} = o.oyun;
  o.rastgele(() => { throw new Error("animasyon zar attı"); });
  const liste = (o.rastgele(rastgele(1)), sutlar(o));
  o.rastgele(() => { throw new Error("animasyon zar attı"); });
  for (const s of liste) {
    const son = shotScene(s, 1, Infinity), bilgi = JSON.stringify([s, son.ball]);
    assert.equal(JSON.stringify(shotScene(s, 1, 1.2).ball), JSON.stringify(son.ball), "1,2 saniyede durmadı: " + bilgi);
    const {x, y, size, alpha} = son.ball;
    if (s.outcome === "goal") {
      assert.ok(x > goal.left + 10 && x < goal.right - 10 && y + size > 265 && y + size < goal.bottom, bilgi);
      assert.ok(Math.abs(x - s.dive) >= 30, "top kalecinin arkasında kaldı: " + bilgi);
      for (const t of ANLAR) {
        const b = shotScene(s, 1, t).ball;
        assert.ok(b.x > goal.left && b.x < goal.right && b.y > goal.top && b.y + b.size <= goal.bottom + 2, `${t}: ` + bilgi);
      }
    } else if (s.outcome === "miss" && s.ends.y <= goal.bottom - 6) assert.equal(alpha, 0, bilgi);
    else {
      assert.ok(y + size > goal.bottom + 10 && y < 510 && x > 0 && x < 820 && alpha === 1, bilgi);
      // Kurtarılan top hiçbir anda kaleye doğru gitmez.
      if (s.outcome === "save") for (const t of ANLAR) assert.ok(shotScene(s, 1, t).ball.size >= 7, bilgi);
    }
  }
});

test("Hareket kopmaz: varış anıyla sonrası birleşir, top iki kare arasında sıçramaz", () => {
  const o = ac(), {shotScene} = o.oyun;
  for (const s of sutlar(o, 600)) {
    let once = shotScene(s, 1);
    for (const t of [1e-6, ...ANLAR.slice(1)]) {
      const an = shotScene(s, 1, t), yol = Math.hypot(an.ball.x - once.ball.x, an.ball.y - once.ball.y), sinir = t < 1e-3 ? 0.1 : 24;
      assert.ok(yol < sinir && Math.abs(an.ball.size - once.ball.size) < 2, `${s.outcome} ${t}: ${yol}`);
      assert.ok(Math.hypot(an.keeper.x - once.keeper.x, an.keeper.y - once.keeper.y) < (t < 1e-3 ? 0.1 : 12), `kaleci ${t}`);
      assert.ok(Math.abs(an.keeper.lean - once.keeper.lean) < 0.25, `eğilme ${t}`);
      once = an;
    }
  }
});

test("Atlayan kaleci yere iner, ayakta kalan ayakta kalır", () => {
  const o = ac(), {shotScene, goal} = o.oyun;
  let yatan = 0, duran = 0;
  for (const s of sutlar(o)) {
    if (s.outcome === "wall") continue;
    const {x, y, lean} = shotScene(s, 1, Infinity).keeper;
    const ayak = y + 25 * Math.abs(Math.sin(lean)) + 39 * Math.cos(lean);
    assert.ok(Math.abs(ayak - goal.bottom) < 6, `yerden ${ayak - goal.bottom}`);
    assert.equal(x, s.dive);
    if (Math.abs(s.dive - s.keeper) >= 46) { yatan++; assert.ok(Math.abs(lean) > 1.2 && Math.sign(lean) === Math.sign(s.dive - s.keeper)); }
    else { duran++; assert.equal(Math.abs(lean), 0); }
  }
  assert.ok(yatan > 100 && duran > 100);
});

test("Frikik kalecisi de atladığı kadar eğilir; yerinde kalırsa dik durur", () => {
  const o = ac();
  o.tikla("openFree");
  const donme = is => { const ctx = o.el("freeField").__vekil, liste = [], asil = ctx.rotate; ctx.rotate = a => { liste.push(a); return asil(a); }; try { is(); } finally { ctx.rotate = asil; } return liste; };
  const sut = dive => ({...o.oyun.makeShot({x: 300, y: 200}, 60, 410, 0, 0.99), dive, lean: Math.max(-1, Math.min(1, (dive - 410) / 92)), outcome: "goal", power: 60, wallBlocked: false});
  const [dik] = donme(() => o.oyun.drawFree(1, sut(410))), [az] = donme(() => o.oyun.drawFree(1, sut(440))), [cok] = donme(() => o.oyun.drawFree(1, sut(520)));
  assert.equal(dik, 0);
  assert.ok(Math.abs(az - 30 / 92 * 0.98) < 1e-9);
  assert.ok(Math.abs(cok - 0.98) < 1e-9);
});

// Tuvalde topun son çizildiği yer: gövdesi "arc/ellipse" değil, translate ile konur.
const topYeri = (o, is) => { o.cizim.konumlar.length = 0; is(); return o.cizim.konumlar.map(k => [Math.round(k.x), Math.round(k.y)].join()); };

test("Maçta son görüntü en az 1,2 saniye kalır, sonra saha sıradaki şuta hazırlanır; robotun şutu ve maç sonu da görünür", () => {
  const o = ac(), {renderMatchField, spot} = o.oyun, nokta = `${spot.x},${spot.y}`;
  const topNoktada = () => topYeri(o, renderMatchField).includes(nokta);
  o.tikla("openMatch");
  for (let tur = 0; tur < 3; tur++) {
    asama(o, "player");
    assert.ok(topNoktada());
    o.oyun.matchState.aim = {x: 565, y: 200};
    o.rastgele(sirayla(0.5));
    o.tikla("matchKick");
    asama(o, "defend");
    assert.ok(!topNoktada());
    o.ilerlet(800); // sonuçtan sonra 1,15 sn
    assert.ok(!topNoktada(), "erken sıfırlandı");
    if (tur === 1) o.ilerlet(1700); else o.ilerlet(150); // hazırlığı beklemeden de yön seçilebilir
    assert.ok(topNoktada(), "robota hazırlanmadı");
    // Koşu bitince boşuna çizim yapılmaz.
    if (tur === 1) {
      o.cizim.toplam = 0;
      o.ilerlet(500);
      assert.equal(o.cizim.toplam, 0);
    }
    o.rastgele(sirayla(0, 0.1, 0.1));
    yonSec(o, "Sağ");
    o.bekle("robotun sonucu", () => /robotResult|done/.test(o.oyun.matchState.phase));
    assert.ok(!topNoktada());
  }
  asama(o, "done");
  assert.ok(!topNoktada());
  o.tikla("restartMatch");
  assert.ok(topNoktada(), "yeni maçta eski şut kaldı");
  assert.deepEqual(o.hatalar, []);
});

test("Animasyonun ortasında atlama, pencere açma, kapatma ve ekran çevirme: ödül bir kez, saha doğru", () => {
  const o = ac(), nokta = `${o.oyun.spot.x},${o.oyun.spot.y}`;
  const vur = () => { o.bekle("sıra", () => o.oyun.state === "ready"); o.ilerlet(400); o.oyun.target(560, 200); o.rastgele(sirayla(0.7)); const n = o.oyun.results.length; o.tikla("kick"); o.bekle("sonuç", () => o.oyun.results.length === n + 1); };
  vur();
  o.ilerlet(150);
  assert.ok(!topYeri(o, o.oyun.draw).includes(nokta));
  o.tikla("kick"); // beklemeyi atlar
  assert.equal(o.oyun.state, "ready");
  assert.ok(topYeri(o, o.oyun.draw).includes(nokta));
  assert.equal(o.oyun.results.length, 1);
  vur();
  o.ilerlet(100);
  o.tikla("openMissions");
  o.ilerlet(300);
  o.tikla("closeMissions");
  o.boyutla?.("field", 640, 398);
  o.ilerlet(3000);
  assert.equal(o.oyun.results.length, 2);
  for (let i = 0; i < 3; i++) vur();
  o.ilerlet(3000);
  assert.equal(o.oyun.results.filter(r => r === "goal").length, 5);
  assert.equal(o.oyun.profile.missionGoals, 5);
  assert.equal(o.oyun.profile.gold, 10);
  assert.deepEqual(o.hatalar, []);
});

test("Maç, sonuç animasyonu sürerken kapanıp yeniden açılınca eski şut görünmez", () => {
  const o = ac(), nokta = `${o.oyun.spot.x},${o.oyun.spot.y}`;
  o.tikla("openTournament"); o.tikla("startTournament");
  o.oyun.matchState.aim = {x: 565, y: 200};
  o.rastgele(sirayla(0.5));
  o.tikla("matchKick");
  asama(o, "playerResult");
  o.ilerlet(100);
  o.tikla("closeMatch");
  o.ilerlet(1000);
  o.tikla("openTournament"); o.tikla("continueTournament");
  assert.ok(topYeri(o, o.oyun.renderMatchField).includes(nokta));
  o.ilerlet(2000);
  assert.deepEqual([o.oyun.matchState.phase, o.oyun.matchState.playerGoals], ["defend", 1]);
  assert.deepEqual(o.hatalar, []);
});

test("En pahalı kare bütçede: penaltı 400, frikik 1.000 çağrıyı geçmez", t => {
  // En pahalı topu bul, sonra o topla gerçek oyunu kare kare say.
  const ilk = ac(), gol = sutlar(ilk, 300).filter(s => s.outcome === "goal")[0], ctx = ilk.el("field").__vekil;
  const say = (o, is) => { o.cizim.toplam = 0; is(); return o.cizim.toplam; };
  ilk.oyun.drawShot(ctx, gol, 1, 0.1, 1, ilk.oyun.balls.get("classic")); // duran şutörün görüntüsü bir kez hazırlanır
  const pahali = [...ilk.oyun.balls.keys()].map(id => [say(ilk, () => ilk.oyun.drawShot(ctx, gol, 1, 0.1, 1, ilk.oyun.balls.get(id))), id]).sort((a, b) => b[0] - a[0])[0][1];
  const kayit = {gold: 0, legacyGold: 0, owned: ["classic", pahali], selected: pahali};

  const o = ac({kayit});
  let enPenalti = 0, dalga = 0;
  for (let i = 0; i < 5; i++) {
    o.bekle("sıra", () => o.oyun.state === "ready"); o.ilerlet(400);
    o.oyun.target(560, 200); o.rastgele(sirayla(0.7)); o.tikla("kick");
    // Sayım yalnızca çizimdir; sonuç anındaki yazılar tuvale dokunmaz.
    for (let k = 0; k < 110 && (k < 5 || o.oyun.state !== "ready"); k++) {
      const once = o.cizim.cagrilar.quadraticCurveTo || 0;
      enPenalti = Math.max(enPenalti, say(o, () => o.kare()));
      if ((o.cizim.cagrilar.quadraticCurveTo || 0) - once > 20) dalga++;
    }
  }
  assert.equal(o.oyun.results.filter(r => r === "goal").length, 5);
  assert.ok(dalga > 100, dalga + " dalgalı kare"); // beş golün hepsinde; son şut yazısı da ekrandayken

  const f = ac({kayit});
  f.ilerlet(2000); // baraj ve yüzler, ana ekranda beklerken birer birer hazırlanır
  const liste = sutlar(f, 300);
  let enFrikik = 0;
  for (const ad of ["goal", "save", "miss", "post", "wall"]) for (const s of liste.filter(x => x.outcome === ad).slice(0, ad === "goal" ? 12 : 3))
    for (const [yol, an] of [[0.5, -0.1], [0.62, -0.1], [1, 0.02], [1, 0.1], [1, 0.3], [1, 0.55], [1, 1]]) enFrikik = Math.max(enFrikik, say(f, () => f.oyun.drawFree(yol, {...s, wallBlocked: ad === "wall"}, an)));
  t.diagnostic(`en pahalı top ${pahali}; penaltı en çok ${enPenalti}, frikik en çok ${enFrikik}`);
  assert.ok(enPenalti <= 400, `penaltı ${enPenalti}`);
  assert.ok(enFrikik <= 1000, `frikik ${enFrikik}`);
});

test("Ağ dalgası yalnızca golde ve kısa sürer; az harekette hiç çizilmez, top doğrudan son yerindedir", () => {
  const goruntu = (o, s, an) => { o.oyun.drawShot(o.el("field").__vekil, s, 1, an, 1, o.oyun.balls.get("classic")); /* saklanan parçalar hazırlansın */ const n = o.cizim.cagrilar.quadraticCurveTo || 0; const yer = topYeri(o, () => o.oyun.drawShot(o.el("field").__vekil, s, 1, an, 1, o.oyun.balls.get("classic"))); return {ip: (o.cizim.cagrilar.quadraticCurveTo || 0) - n, yer}; };
  const o = ac(), az = ac(AZ), liste = sutlar(o, 300);
  for (const ad of ["goal", "save", "miss", "post", "wall"]) {
    const s = liste.find(x => x.outcome === ad);
    assert.equal(goruntu(o, s, 0.1).ip > 20, ad === "goal", ad);
    assert.equal(goruntu(o, s, 0.7).ip, 0);
    const simdi = goruntu(az, s, 0.01), son = goruntu(o, s, 5);
    assert.equal(simdi.ip, 0);
    assert.deepEqual(simdi.yer, son.yer);
    // Uçuş sürerken az hareket seçeneği bir şey değiştirmez.
    const ucus = x => topYeri(x, () => x.oyun.drawShot(x.el("field").__vekil, s, 0.5, -0.2, 1, x.oyun.balls.get("classic")));
    assert.deepEqual(ucus(az), ucus(o));
  }
});

test("Ağ dalgası stadyumu yeniden çizmez ve dairenin dışına dokunmaz", () => {
  const o = ac(), f = o.el("field"), ctx = f.__vekil, {background, drawNetRipple} = o.oyun;
  const al = () => f.__tuval.getContext("2d").getImageData(0, 0, 820, 510).data;
  ctx.drawImage(background, 0, 0, 820, 510);
  const once = al();
  o.cizim.toplam = 0;
  drawNetRipple(ctx, {x: 330, y: 190, time: 0.06});
  assert.ok(o.cizim.toplam < 200, o.cizim.toplam + " çağrı");
  const sonra = al();
  let icte = 0, dista = 0;
  for (let i = 0; i < once.length; i += 4) if (Math.abs(once[i] - sonra[i]) > 6) {
    const p = i / 4, uzak = Math.hypot(p % 820 - 330, Math.floor(p / 820) - 190);
    if (uzak > 64) dista++; else icte++;
  }
  assert.ok(icte > 300, icte + " nokta oynadı");
  assert.equal(dista, 0);
});

test("Derinlik: ağdaki top kalecinin, kaledeki top barajın arkasında; sahaya dönen top hepsinin önünde", () => {
  const o = ac(), {shotScene, goal} = o.oyun;
  for (const s of sutlar(o, 600)) {
    const yer = (yol, an = 0) => shotScene(s, yol, an).place;
    assert.equal(yer(0.1), "field");
    assert.equal(yer(1, 1), {goal: "net", save: "goal", miss: "goal", post: "field", wall: "field"}[s.outcome]);
    // Barajı aşan top, barajın üstüne çıkmadan arkasına geçmez.
    if (s.outcome !== "wall") for (let y = 0.05; y < 0.75; y += 0.05) if (shotScene(s, y).ball.y > 247) assert.equal(yer(y), "field", `${y} ${JSON.stringify(s)}`);
  }
  assert.ok(goal.bottom < 347);
});
