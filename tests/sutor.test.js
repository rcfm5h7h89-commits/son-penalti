"use strict";

// Şutör, robotun şutörü, hazırlık koşusu ve vuruş (PR-11b, P1-13, K-030). Doğal görünüp görünmediğini insan denemesi gösterir.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac, asama, yonSec} = require("./lib/oyun");
const {sirayla} = require("./lib/rastgele");

const AZ = {hazirla: w => { w.matchMedia = s => ({matches: s.includes("reduce")}); }};
const OLCEK = 1.42;
// drawStriker çağrılarını, çizimi bozmadan kaydeder.
const izle = ayar => {
  const o = ac({...ayar, kodDegistir: kod => kod.replace("function drawStriker(ctx,kitName,run,kick=null) {\n", "$&  (window.__sutor??=[]).push([kitName,run,kick,ctx.canvas.id]);\n")});
  assert.ok(o.w.__sutor, "çağrı izlenemedi");
  return {...o, son: () => o.w.__sutor.at(-1), temizle: () => { o.w.__sutor.length = 0; }};
};

test("Şutör kaleyi örtmez, sahada kalır ve en geç 0,4 saniyede durur", () => {
  const {strikerScene, goal} = ac().oyun, sahneler = [];
  for (let t = 0; t <= 0.6; t += 1 / 120) sahneler.push(strikerScene(t), strikerScene(1, t));
  for (const {x, y, pose} of sahneler) {
    const [omuzX, omuzY] = pose[1];
    assert.ok(y + (omuzY - 26) * OLCEK > goal.bottom, "baş kale çizgisini geçti");
    for (const [ex, ey] of pose) assert.ok(x + ex * OLCEK > 200 && x + ex * OLCEK < 440 && y + ey * OLCEK < 505, `${ex},${ey}`);
    assert.ok(Math.abs(omuzX) < 10);
  }
  assert.equal(strikerScene(0.4).resting, "ready");
  assert.equal(strikerScene(0.39).resting, null);
  assert.equal(strikerScene(0, 0.4).resting, "watch");
});

test("Vuruşun ilk karesinde ayak topa değer; koşu bitmeden de öyle", () => {
  const {strikerScene, spot} = ac().oyun;
  for (const kosu of [0, 0.1, 0.39, 5]) {
    const {x, y, pose} = strikerScene(kosu, 0), [ax, ay] = pose[5];
    const uzak = Math.hypot(x + ax * OLCEK - spot.x, y + ay * OLCEK - spot.y);
    assert.ok(uzak > 10 && uzak < 24, `ayak ile topun ortası ${uzak}`); // topun yarıçapı 22
  }
});

test("Hareket kopmaz: koşu ve vuruş boyunca hiçbir eklem sıçramaz", () => {
  const {strikerScene} = ac().oyun;
  for (const [is, son] of [[t => strikerScene(t), 0.45], [t => strikerScene(1, t), 0.45]]) {
    let once = is(0);
    for (let t = 1 / 60; t < son; t += 1 / 60) {
      const an = is(t);
      an.pose.forEach(([x, y], i) => {
        const yol = Math.hypot(an.x + x * OLCEK - once.x - once.pose[i][0] * OLCEK, an.y + y * OLCEK - once.y - once.pose[i][1] * OLCEK);
        assert.ok(yol < 26, `eklem ${i}, ${t.toFixed(2)} sn: ${yol.toFixed(1)}`);
      });
      once = an;
    }
  }
});

test("Ana oyun: şutör yeni şutta koşup gelir, düğmeye basınca aynı karede vurur, top ve ses gecikmez", () => {
  const o = izle({efekt: {}});
  o.ilerlet(1000);
  assert.deepEqual([o.son()[0], o.son()[2]], ["player", null]);
  assert.ok(o.son()[1] > 0.4);
  const ses = () => o.efektler.calanlar.filter(k => k.ad === "kick").length;
  o.rastgele(sirayla(0.7));
  o.tikla("kick");
  assert.equal(ses(), 1);
  o.kare();
  assert.ok(o.son()[2] >= 0 && o.son()[2] < 0.04, `vuruş ${o.son()[2]}`);
  o.bekle("sonuç", () => o.oyun.results.length === 1);
  o.tikla("kick"); // beklemeyi atlar: koşu baştan
  o.kare();
  assert.ok(o.son()[1] < 0.04 && o.son()[2] === null);
  // Koşu sürerken atılan şut da hemen kalkar (kaydırma, düğmenin 300 ms korumasına takılmaz).
  o.boyutla("field", 820, 510);
  const once = o.saat();
  o.surukle("field", [[410, 435], [410, 380], [420, 300]]);
  assert.equal(o.oyun.state, "flying");
  assert.equal(o.saat(), once);
  o.kare();
  assert.ok(o.son()[2] !== null && o.son()[2] < 0.04);
});

test("Maç: robotun şutunu kendi formasıyla robotun şutörü atar; yön seçmek koşuyu beklemez", () => {
  const o = izle();
  o.tikla("openMatch");
  for (let tur = 0; tur < 3; tur++) {
    asama(o, "player");
    o.oyun.renderMatchField();
    assert.deepEqual([o.son()[0], o.son()[2]], ["player", null]);
    o.oyun.matchState.aim = {x: 565, y: 200};
    o.rastgele(sirayla(0.5));
    o.tikla("matchKick");
    o.kare();
    assert.equal(o.son()[0], "player");
    asama(o, "defend");
    if (tur) { // ilk turda hazırlık beklenmeden seçilir
      o.ilerlet(tur === 1 ? 1000 : 3000);
      assert.deepEqual([o.son()[0], o.son()[2]], ["robot:" + o.oyun.matchState.robotName, null]);
    }
    o.rastgele(sirayla(0, 0.1, 0.1));
    yonSec(o, "Sağ");
    o.kare();
    assert.equal(o.son()[0], "robot:" + o.oyun.matchState.robotName);
    assert.ok(o.son()[2] !== null && o.son()[2] < 0.04);
    o.bekle("robotun sonucu", () => /robotResult|done/.test(o.oyun.matchState.phase));
  }
  asama(o, "done");
  assert.deepEqual(o.hatalar, []);
});

test("Maç ve frikik sahası oyuncu beklenirken canlıdır ve bütçenin içindedir; kapatınca eski çizim sürmez", () => {
  for (const [ac_, kapat, tuval] of [["openMatch", "closeMatch", "matchField"], ["openFree", "closeFree", "freeField"]]) {
    const o = izle();
    o.temizle();
    o.tikla(ac_);
    o.ilerlet(350);
    const kosu = o.w.__sutor.filter(k => k[3] === tuval).map(k => k[1]);
    assert.ok(kosu.length > 15 && kosu.at(-1) > 0.3, `${tuval}: ${kosu.length} kare`);
    o.ilerlet(200);
    let enCok = 0, kareler = 0;
    o.cizim.toplam = 0;
    o.ilerlet(2500, () => { enCok = Math.max(enCok, o.cizim.toplam); kareler += o.cizim.toplam > 0; o.cizim.toplam = 0; });
    assert.ok(kareler > 140 && enCok <= (tuval === "freeField" ? 1000 : 400), `${tuval}: ${kareler} kare, en çok ${enCok} çağrı`); // K-021
    o.tikla(kapat);
    o.tikla(ac_);
    o.ilerlet(100);
    o.tikla(kapat);
    o.temizle();
    o.ilerlet(500);
    assert.equal(o.w.__sutor.filter(k => k[3] === tuval).length, 0);
    assert.deepEqual(o.hatalar, []);
  }
});

test("Frikik: sonuç görüntüsünden sonra şutör yeniden hazırlanır; koşarken atılan şut geçerlidir", () => {
  const o = izle();
  o.tikla("openFree");
  for (let i = 1; i <= 5; i++) {
    o.tikla("freeKick"); // koşu bitmeden
    o.kare(); o.kare();
    assert.ok(o.son()[2] !== null && o.son()[2] < 0.06);
    o.bekle("frikik", () => o.oyun.freeScore.shots === i);
    if (i < 5) o.bekle("sıradaki", () => !o.oyun.freeScore.busy);
  }
  o.ilerlet(4000);
  assert.ok(o.son()[2] > 1, "seri bitince son görüntü kalmadı");
  assert.deepEqual(o.hatalar, []);
});

test("Nişan ve hazır top şutörün üstüne çizilir", () => {
  const o = ac(), ctx = o.el("field").__vekil, sira = [];
  o.ilerlet(1000);
  for (const ad of ["drawImage"]) { const asil = ctx[ad]; ctx[ad] = (...a) => { sira.push([ad, a]); return asil(...a); }; }
  o.oyun.goster.field({aim: {x: 300, y: 250}, power: 68});
  const sutor = sira.findLastIndex(([ad]) => ad === "drawImage");
  assert.ok(sutor > 0, "duran şutör tek görüntü olarak çizilmedi");
  const kod = require("node:fs").readFileSync(require("node:path").join(require("./lib/oyun").KOK, o.dosyalar.at(-1)), "utf8");
  for (const [govde, sutorAdi] of [["function draw() {", "drawStriker(c"], ["function renderMatchField() {", "drawStriker(mc"], ["function drawFree(progress=null", "drawStriker(fc"]]) {
    const g = kod.slice(kod.indexOf(govde)).split("\n}\n")[0], yer = g.indexOf(sutorAdi);
    assert.ok(yer > 0 && g.indexOf("drawSwipe(") > yer && g.indexOf("drawRestingBall(") > yer, govde);
  }
});

test("Hareketi azalt: koşu ve savrulma yok, şutör vuruş duruşunda sabit; oyun aynı", () => {
  const o = ac(AZ), resimler = [];
  const ctx = o.el("field").__vekil, tuval = o.el("field").__tuval.getContext("2d");
  for (const [run, kick] of [[0, null], [0.2, null], [3, null], [3, 0], [3, 0.1], [3, 2]]) {
    ctx.clearRect(0, 0, 820, 510);
    o.oyun.drawStriker(ctx, "player", run, kick);
    resimler.push(Buffer.from(tuval.getImageData(250, 280, 200, 200).data).toString("base64"));
  }
  assert.equal(new Set(resimler).size, 1);
  o.tikla("openMatch");
  o.kare();
  o.cizim.toplam = 0;
  o.ilerlet(1000);
  assert.equal(o.cizim.toplam, 0, "beklerken saha kıpırdamaz");
});

// --- Kaleci (PR-17a, K-032) ---
test("Kaleci: boyu, ayakları ve elleri eski yerinde; her formada çizim çağrısı artmaz", () => {
  const o = ac(), g = o.oyun;
  const eskiCagri = {sade: 129, turkey: 155, diger: 138}; // PR-16'daki kaleciden ölçüldü
  for (const id of [null, ...g.shirts.keys()]) {
    const skin = id && g.shirts.get(id);
    if (skin?.boxOnly) continue;
    g.updateProfile(p => ({...p, ownedShirts: id ? [id] : [], selectedShirt: id}));
    g.drawKeeper(410, 241, 0, 0, o.el("field").getContext("2d")); // forma bir kez çizilip saklanır
    const once = o.cizim.toplam;
    g.drawKeeper(410, 241, 0, 0, o.el("field").getContext("2d"));
    const cagri = o.cizim.toplam - once, sinir = eskiCagri[skin?.national === "turkey" ? "turkey" : skin?.national ? "diger" : "sade"];
    assert.ok(cagri <= sinir, `${id}: ${cagri} / ${sinir} çağrı`);
  }
  // Çizilen alan: gölge dışında, gerçek pikselden
  const t = Object.assign(o.w.document.createElement("canvas"), {width: 820, height: 510}), c = t.getContext("2d");
  g.updateProfile(p => ({...p, selectedShirt: null}));
  g.drawKeeper(410, 241, 0, 0, c);
  const {data} = c.getImageData(0, 0, 820, 510);
  let [sol, sag, ust, alt] = [820, 0, 510, 0];
  for (let y = 0; y < 510; y++) for (let x = 0; x < 820; x++) if (data[(y * 820 + x) * 4 + 3] > 200) { sol = Math.min(sol, x); sag = Math.max(sag, x); ust = Math.min(ust, y); alt = Math.max(alt, y); }
  const yakin = (deger, beklenen, ad) => assert.ok(Math.abs(deger - beklenen) <= 3, `${ad}: ${deger}, beklenen ${beklenen}`);
  yakin(sol, 410 - 34, "sol el"); yakin(sag, 410 + 35, "sağ el"); yakin(ust, 202, "baş"); yakin(alt, 282, "ayak");
});
