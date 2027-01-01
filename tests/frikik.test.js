"use strict";

// Frikik: ana oyunla ortak güç ve isabet, baraj, halka ve kapanışta havadaki şut (K-027, #31)

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ac, asama} = require("./lib/oyun");
const {TOHUM, NOKTALAR, aralik, barajda, frikikSonuc, eskiFrikikSonuc, frikikDagilimi, frikikOrani, sutHesabi} = require("./lib/denge");
const {rastgele} = require("./lib/rastgele");

const h = sutHesabi(), {left: L, right: R, top: U, bottom: A} = h.kale;
const yuzde = o => "%" + (o * 100).toFixed(1);
const temiz = o => assert.deepEqual(o.hatalar, []);
const YAZILAR = {goal: /GOL!/, save: /Kaleci kurtardı/, wall: /Top baraja çarptı/, post: /Direkten döndü/, miss: /Şut dışarı gitti/};
const GUCLER = Array.from({length: 81}, (_, i) => 20 + i);
const guc = (o, deger) => { o.el("freePower").value = String(deger); o.el("freePower").dispatchEvent(new o.w.Event("input")); };
const gorev = o => o.oyun.profile.missionStats?.free ?? 0;

// Her sonucu veren nişan, güç ve zar tohumu; model bulur, gerçek oyun doğrular.
const ORNEK = Object.fromEntries(["goal", "save", "wall", "post", "miss"].map(sonuc => {
  for (let tohum = 1; tohum < 5000; tohum++) for (const [x, y, g] of [[560, 200, 68], [410, 260, 80], [560, 130, 100]]) {
    if (frikikSonuc(h, {x, y}, g, 0, rastgele(tohum)) === sonuc) return [sonuc, {nokta: {x, y}, g, tohum}];
  }
  throw new Error("örnek yok: " + sonuc);
}));
function cek(o, {nokta, g, tohum}) {
  guc(o, g);
  Object.assign(o.oyun.freeAim, nokta);
  const zar = rastgele(tohum);
  let sayi = 0;
  o.rastgele(() => { sayi++; return zar(); });
  o.tikla("freeKick");
  return () => sayi;
}

// --- Model ve denge ---
test("Frikik modeli, aynı dört zarla gerçek akışla şut şut aynı", t => {
  const o = ac(), say = {};
  for (let seri = 0; seri < 18; seri++) {
    o.tikla(seri ? "freeRestart" : "openFree");
    const g = [68, 93, 40, 100, 20, 80][seri % 6], model = rastgele(500 + seri), zar = rastgele(500 + seri);
    let sayi = 0;
    guc(o, g);
    o.rastgele(() => { sayi++; return zar(); });
    for (let sut = 0; sut < 5; sut++) {
      const nokta = [{x: 260, y: 140}, {x: 410, y: 235}, {x: 560, y: 250}, {x: 290, y: 200}, {x: 578, y: 130}][sut];
      Object.assign(o.oyun.freeAim, nokta);
      const once = o.oyun.freeScore.goals;
      o.tikla("freeKick");
      o.bekle("frikik sonucu", () => o.oyun.freeScore.shots === sut + 1);
      const beklenen = frikikSonuc(h, nokta, g, sut, model);
      say[beklenen] = (say[beklenen] ?? 0) + 1;
      assert.match(o.el("freeStatus").textContent, YAZILAR[beklenen], `seri ${seri + 1} şut ${sut + 1}`);
      assert.equal(o.oyun.freeScore.goals - once, Number(beklenen === "goal"));
      assert.equal(sayi, 4 * (sut + 1), "şut başına dört zar");
      if (sut < 4) o.bekle("sıradaki frikik", () => !o.oyun.freeScore.busy);
    }
  }
  t.diagnostic(JSON.stringify(say));
  assert.deepEqual(Object.keys(say).sort(), ["goal", "miss", "post", "save", "wall"], "beş sonuç da görülmeli");
  temiz(o);
});

const alan = r => ({x: L + 12 + r() * (R - L - 24), y: U + 12 + r() * (A - U - 24)});
const yedi = Object.values(NOKTALAR);
const DAGILIMLAR = {
  "A, bütün alan, güç 20–100": r => ({nokta: alan(r), guc: 20 + Math.floor(r() * 81)}),
  "B, yedi nokta, güç 33–93": r => ({nokta: yedi[Math.floor(r() * 7)], guc: 33 + Math.floor(r() * 61)})
};
test("Genel gol oranı eski kurala göre en çok 5 puan değişir (A); B ayrıca raporlanır", t => {
  const fark = {};
  for (const [ad, sec] of Object.entries(DAGILIMLAR)) {
    const [eski, yeni] = [eskiFrikikSonuc, frikikSonuc].map(kural => frikikDagilimi(h, kural, sec));
    for (const [kural, d] of [["eski", eski], ["yeni", yeni]])
      t.diagnostic(`${ad} (200.000 şut), ${kural}: gol ${yuzde(d.goal)}, kurtarış ${yuzde(d.save)}, baraj ${yuzde(d.wall)}, direk ${yuzde(d.post)}, dışarı ${yuzde(d.miss)}`);
    fark[ad[0]] = (yeni.goal - eski.goal) * 100;
  }
  t.diagnostic(`gol farkı: A ${fark.A.toFixed(1)} puan, B ${fark.B.toFixed(1)} puan`);
  assert.ok(Math.abs(fark.A) <= 5);
});

test("Güç seviyelerine göre gol oranı: köşeye tam güç zarar, güvenli noktaya yarar", t => {
  const oran = {};
  for (const [ad, nokta] of Object.entries(NOKTALAR)) {
    oran[ad] = [20, 33, 50, 68, 85, 93, 100].map(g => frikikOrani(h, nokta, g).oran);
    t.diagnostic(`${ad}, güç 20/33/50/68/85/93/100: ${oran[ad].map(yuzde).join(" ")}`);
  }
  assert.ok(oran["sağ üst"][3] - oran["sağ üst"][6] > 0.3);
  assert.ok(oran["sağ kenar"][6] - oran["sağ kenar"][1] > 0.03);
});

test("Sık taramada garantili gol yok: her nişan 8 birimde bir, 24 güç, serinin ilk ve son şutu", t => {
  const gucler = [...new Set([...aralik(20, 100, 5), 32, 33, 34, 67, 68, 69, 92, 93, 94])];
  for (const sut of [0, 4]) {
    const aday = [];
    let sayi = 0;
    for (const g of gucler) for (const x of aralik(L + 12, R - 12, 8)) for (const y of aralik(U + 12, A - 12, 8)) {
      const r = rastgele(TOHUM + sayi++);
      let gol = 0;
      for (let i = 0; i < 200; i++) if (frikikSonuc(h, {x, y}, g, sut, r) === "goal") gol++;
      aday.push({gol, x, y, g});
    }
    // En iyi 60 aday ayrı tohumla yeniden ölçülür; taramanın şanslı örneği sonuç sayılmaz.
    const olculen = aday.sort((a, b) => b.gol - a.gol).slice(0, 60).map(a => {
      const r = rastgele(TOHUM + 99);
      let gol = 0;
      for (let i = 0; i < 20000; i++) if (frikikSonuc(h, a, a.g, sut, r) === "goal") gol++;
      return {...a, oran: gol / 20000};
    }).sort((a, b) => b.oran - a.oran)[0];
    t.diagnostic(`${sut + 1}. şut, ${sayi} birleşim: en avantajlı (${olculen.x}, ${olculen.y}) güç ${olculen.g}: ${yuzde(olculen.oran)}`);
    assert.ok(olculen.oran <= 0.9);
  }
});

test("Sağ ve sol eşit: barajın dışındaki aynalı noktalarda bütün güçler", () => {
  for (const g of [20, 33, 50, 68, 85, 93, 100]) for (const [dx, y] of [[168, 130], [150, 140], [120, 200], [150, 250], [60, 160]]) {
    const [sol, sag] = [-dx, dx].map(d => frikikOrani(h, {x: 410 + d, y}, g, {n: 60000}).oran);
    assert.ok(Math.abs(sol - sag) < 0.015, `güç ${g}, ±${dx}, ${y}: ${yuzde(sol)} / ${yuzde(sag)}`);
  }
});

// --- Baraj ---
test("Baraj sınırları: dört kenar gerçek akışta, kural barajın çizildiği yerle simetrik", () => {
  const o = ac(), {hitsWall} = o.oyun;
  const sinirlar = [[322, 250, false], [323, 250, true], [487, 250, true], [488, 250, false], [405, 225, false], [405, 226, true], [323, 226, true], [487, 226, true], [405, 273, true]];
  for (const [x, y, beklenen] of sinirlar) {
    assert.equal(hitsWall(x, y), beklenen, `(${x}, ${y})`);
    assert.equal(barajda({x, y}), beklenen);
    o.tikla("openFree");
    cek(o, {nokta: {x, y}, g: 68, tohum: 3}); // %68'de sapma yok: top tam nişana gider
    o.bekle("sonuç", () => o.oyun.freeScore.shots === 1);
    assert.equal(/baraja çarptı/.test(o.el("freeStatus").textContent), beklenen, `gerçek şut (${x}, ${y})`);
    o.tikla("closeFree");
  }
  // Beş oyuncu 335–475 arasında, ortası 405; kural da 405'in iki yanında eşittir.
  for (let d = 0; d < 120; d += 0.5) for (const y of [200, 225, 225.5, 270]) assert.equal(hitsWall(405 - d, y), hitsWall(405 + d, y), `±${d}, ${y}`);
  temiz(o);
});

test("Ortaya zayıf şut baraja gider; güç veya yön değişince baraj aşılır", () => {
  assert.equal(frikikOrani(h, NOKTALAR.orta, 20, {n: 5000}).oran, 0);
  assert.ok(frikikOrani(h, NOKTALAR.orta, 33, {n: 5000}).oran > 0.3);
  assert.ok(frikikOrani(h, NOKTALAR["sağ kenar"], 20, {n: 5000}).oran > 0.3);
});

// --- Halka ---
// Bir çizimdeki daireler {x, y, r, kalinlik} ve elipsler {x, y, r, renk}; kalınlık o anki çizgi kalınlığıdır.
function cizimi(o, ciz) {
  const tuval = o.el("freeField").getContext("2d"), on = Object.getPrototypeOf(tuval), daireler = [], noktalar = [];
  const kalinlik = Object.getOwnPropertyDescriptor(on, "lineWidth"), renk = Object.getOwnPropertyDescriptor(on, "fillStyle");
  let son = 1, bekleyen = null;
  Object.defineProperty(tuval, "lineWidth", {configurable: true, get() { return kalinlik.get.call(this); }, set(v) { son = v; kalinlik.set.call(this, v); }});
  Object.defineProperty(tuval, "fillStyle", {configurable: true, get() { return renk.get.call(this); }, set(v) { if (bekleyen) { bekleyen.renk = v; bekleyen = null; } renk.set.call(this, v); }});
  Object.defineProperty(tuval, "ellipse", {configurable: true, value(...a) { noktalar.push(bekleyen = {x: a[0], y: a[1], r: a[2]}); return on.ellipse.apply(this, a); }});
  Object.defineProperty(tuval, "arc", {configurable: true, value(...a) { daireler.push({x: a[0], y: a[1], r: a[2], kalinlik: son}); return on.arc.apply(this, a); }});
  try { ciz(); } finally { for (const ad of ["lineWidth", "fillStyle", "ellipse", "arc"]) delete tuval[ad]; }
  return {daireler, noktalar};
}
const ayni = (a, m) => Math.abs(a.x - m.x) < 1e-9 && Math.abs(a.y - m.y) < 1e-9;
test("Halkanın geometrik yarıçapı bütün güçlerde tam olarak gerçek varış alanıdır; çizgi payı ve varış noktası ayrıdır", () => {
  const o = ac();
  o.tikla("openFree");
  const {scatter, landingPoint, scatterRadius} = o.oyun, r = rastgele(TOHUM);
  o.rastgele(r);
  for (const g of GUCLER) {
    const nokta = {x: 500, y: 190}, merkez = landingPoint(nokta, g), yaricap = scatterRadius(g);
    const {daireler, noktalar} = cizimi(o, () => o.oyun.goster.freeField({aim: nokta, power: g}));
    const alan = daireler.filter(d => ayni(d, merkez));
    assert.deepEqual(alan.map(d => d.r), g > 68 ? [yaricap, yaricap] : [], `güç ${g}: geometrik yarıçap`);
    assert.deepEqual(alan.map(d => d.kalinlik), g > 68 ? [4, 2] : [], "çizgi sınırın iki yanına en çok 2 birim taşar");
    assert.deepEqual(noktalar.filter(n => ayni(n, merkez)).map(n => [n.r, n.renk]), [[5, "#12221d"], [3.5, "#fff34f"]], "varış noktasının boyu güçten bağımsızdır");
    if (g <= 68) assert.equal(yaricap, 0, "%68 ve altında sapma yok");
    if (g >= 33 && g <= 68) assert.deepEqual({...merkez}, nokta, "top tam nişana gider");
    let enUzak = 0;
    for (let i = 0; i < 400; i++) {
      const ends = o.oyun.makeShot(scatter(nokta, g), g, 410, 0, r()).ends;
      enUzak = Math.max(enUzak, Math.hypot(ends.x - merkez.x, ends.y - merkez.y));
    }
    assert.ok(enUzak <= yaricap + 1e-9 && enUzak >= yaricap * 0.95, `güç ${g}: toplar dairenin içine düşer ve onu doldurur (${enUzak} / ${yaricap})`);
  }
  temiz(o);
});

test("Kaydırırken halka hemen yenilenir; parmak kalkınca, uçuşta ve seri bitince yoktur", () => {
  const o = ac();
  o.kutu("freeField", {genislik: 820, yukseklik: 510});
  o.tikla("openFree");
  const son = () => o.cizim.yaylar.splice(0), halka = () => { const {aim, power} = o.oyun.freeSwipe, r = o.oyun.scatterRadius(power); return son().some(a => a.x === aim.x && a.r === r && r > 0); };
  const halka2 = () => { const h = o.oyun.scatterRadius(20); return son().filter(a => a.x > 440 && a.y < 260 && (a.r === o.oyun.scatterRadius(68) || a.r === h)).length > 1; }; // nişanın çevresinde çember
  o.isaret("freeField", "pointerdown", [410, 440]); son();
  o.dur(50); o.isaret("freeField", "pointermove", [450, 250]);
  assert.ok(halka(), "hareketle aynı anda çizilir");
  o.dur(20); o.isaret("freeField", "pointermove", [470, 200]);
  assert.ok(halka());
  o.isaret("freeField", "pointercancel", [470, 200]);
  assert.equal(halka2(), false, "parmak kalkınca");
  o.surukle("freeField", [[410, 440], [450, 250]], 50); o.kare();
  assert.equal(o.oyun.freeScore.busy, true);
  assert.equal(halka2(), false, "uçuşta");
  temiz(o);
});

test("Baraj riski, topun gidebileceği alanla birebir aynıdır; yazı ve kırmızı dolgu onu gösterir", () => {
  const o = ac(), r = rastgele(TOHUM + 5), {wallRisk, landingPoint, scatterRadius} = o.oyun;
  const say = {"": 0, part: 0, all: 0};
  for (let i = 0; i < 4000; i++) {
    const nokta = {x: 300 + r() * 210, y: 128 + r() * 145}, g = 20 + Math.floor(r() * 81);
    const m = landingPoint(nokta, g), yc = scatterRadius(g);
    let carpan = 0, n = 0;
    for (let k = 0; k <= 12; k++) for (let a = 0; a < 48; a++, n++) {
      const u = yc * k / 12, aci = a / 48 * 2 * Math.PI;
      if (barajda({x: m.x + u * Math.cos(aci), y: m.y + u * Math.sin(aci)})) carpan++;
    }
    const risk = wallRisk(nokta, g);
    say[risk]++;
    // Örneklem ince bir değmeyi kaçırabilir: oran 0 iken "part" yalnızca kenarın 0,2 birim yakınında olabilir.
    if (carpan === n) assert.equal(risk, "all");
    else if (carpan) assert.equal(risk, "part");
    else if (risk) assert.ok(risk === "part" && (yc - Math.hypot(m.x - Math.min(488, Math.max(322, m.x)), m.y - Math.max(225, m.y))) < 0.2, `${JSON.stringify(nokta)} ${g}`);
  }
  assert.ok(Math.min(...Object.values(say)) > 100, JSON.stringify(say));
  o.kutu("freeField", {genislik: 820, yukseklik: 510});
  o.tikla("openFree");
  assert.match(o.el("freeStatus").textContent, /yanından veya üstünden/);
  for (const [x, y, g, yazi] of [[540, 170, 68, /Yol açık/], [410, 220, 90, /halka baraja değiyor/], [410, 250, 68, /Bu şut baraja çarpar/], [410, 195, 20, /Bu şut baraja çarpar/]]) {
    o.oyun.goster.freeField({aim: {x, y}, power: g});
    assert.match(o.el("freeStatus").textContent, yazi);
  }
  // Kesişim: kırmızı dolgu tam alan kadardır ve baraj dikdörtgeniyle kırpılır; varış noktası barajdaysa kırmızıdır
  for (const [y, g, dolgu, noktaRengi] of [[195, 20, 0, "#ff4b3e"], [195, 68, 0, "#fff34f"], [195, 100, 0, "#fff34f"], [245, 100, 1, "#fff34f"], [262, 90, 1, "#ff4b3e"]]) {
    const tuval = o.el("freeField").getContext("2d"), on = Object.getPrototypeOf(tuval), kirpma = [];
    Object.defineProperty(tuval, "rect", {configurable: true, value(...a) { kirpma.push(a); return on.rect.apply(this, a); }});
    Object.defineProperty(tuval, "clip", {configurable: true, value(...a) { if (kirpma.length === 1) kirpma.push("kırp"); /* top da kırparak çizilir, o rect kullanmaz */ return on.clip.apply(this, a); }});
    const m = landingPoint({x: 410, y}, g), {daireler, noktalar} = cizimi(o, () => o.oyun.goster.freeField({aim: {x: 410, y}, power: g}));
    delete tuval.rect; delete tuval.clip;
    assert.equal(daireler.filter(d => ayni(d, m) && d.r === scatterRadius(g)).length, scatterRadius(g) ? 2 + dolgu : 0, `güç ${g}, y ${y}`);
    assert.deepEqual(kirpma, dolgu ? [[322, 225, 166, 285], "kırp"] : []);
    assert.equal(noktalar.filter(n => ayni(n, m)).at(-1).renk, noktaRengi, `güç ${g}, y ${y}`);
  }
  Object.assign(o.oyun.freeAim, {x: 410, y: 195});
  // Aynı nişanda yalnızca kaydırmanın hızı değişince de yazı değişir
  o.oyun.goster.freeField({aim: {x: 410, y: 195}, power: 50});
  assert.match(o.el("freeStatus").textContent, /Yol açık/);
  o.tikla("closeFree"); o.tikla("openFree");
  assert.match(o.el("freeStatus").textContent, /yanından veya üstünden/);
  temiz(o);
});

// --- Kapanış ---
const yerlesik = o => o.el("freeDialog").removeAttribute("open"); // tarayıcı kapattı, close olayı henüz gelmedi
const olay = o => o.el("freeDialog").dispatchEvent(new o.w.Event("close"));
const KAPAT = {
  düğme: o => o.tikla("closeFree"),
  Escape: o => { const e = new o.w.Event("cancel", {cancelable: true}); o.el("freeDialog").dispatchEvent(e); assert.ok(e.defaultPrevented); },
  yerleşik: o => { yerlesik(o); olay(o); },
  "yeniden başlat": o => o.tikla("freeRestart"),
  "geç close, yeniden aç": o => { yerlesik(o); o.tikla("openFree"); olay(o); },
  "geç close, maça geç": o => { yerlesik(o); o.tikla("openMatch"); olay(o); }
};
test("Havadaki frikik her kapanış yolunda bir kez işlenir: beş sonuç, yeni zar ve ikinci görev yok", () => {
  for (const [sonuc, ornek] of Object.entries(ORNEK)) for (const [yol, kapat] of Object.entries(KAPAT)) for (const sure of [0, 250]) {
    const ad = `${sonuc}, ${yol}, ${sure} ms`, o = ac();
    o.tikla("openFree");
    const zar = cek(o, ornek);
    o.ilerlet(sure);
    assert.equal(o.oyun.freeScore.shots, 0, "sonuç henüz işlenmedi");
    // Sayaçlar yeni seride sıfırlanır; işlenen sonuç sıfırlanmadan önce okunur
    const gol = sonuc === "goal" ? 1 : 0;
    kapat(o);
    if (["düğme", "Escape", "yerleşik"].includes(yol)) assert.deepEqual([o.oyun.freeScore.shots, o.oyun.freeScore.goals], [1, gol], ad);
    else if (yol !== "geç close, maça geç") assert.equal(o.oyun.freeScore.shots, 0, "yeni seri baştan başlar");
    assert.equal(gorev(o), gol, ad);
    assert.equal(zar(), yol === "geç close, maça geç" ? zar() : 4, "yeni zar yok");
    o.ilerlet(4000);
    for (let i = 0; i < 3; i++) { if (o.el("matchDialog").open) o.tikla("closeMatch"); if (!o.el("freeDialog").open) o.tikla("openFree"); o.ilerlet(300); o.tikla("closeFree"); }
    assert.equal(gorev(o), gol, `${ad}: ikinci kez yazılmaz`);
    temiz(o);
  }
});

test("Escape close olayını beklemez; geç gelen olay yeni serideki havadaki şuta dokunmaz", () => {
  const o = ac();
  o.tikla("openFree"); cek(o, ORNEK.goal); o.ilerlet(100);
  const kapa = o.el("freeDialog").close;
  o.el("freeDialog").close = yerlesik.bind(null, o); // olay hiç gelmez
  KAPAT.Escape(o);
  assert.deepEqual([o.el("freeDialog").open, o.oyun.freeScore.goals, gorev(o)], [false, 1, 1]);
  o.el("freeDialog").close = kapa;
  o.tikla("openFree"); yerlesik(o); o.tikla("openFree");
  cek(o, ORNEK.goal); o.ilerlet(100);
  olay(o); // ilk kapanışın geç olayı
  assert.equal(o.oyun.freeScore.shots, 0);
  o.bekle("gol", () => o.oyun.freeScore.goals === 1);
  assert.match(o.el("freeStatus").textContent, YAZILAR.goal);
  assert.equal(gorev(o), 2);
  temiz(o);
});

test("Kapanan frikikten ses, anons ve çizim kalmaz; yeni modun sesi kesilmez", () => {
  const SESLER = [{name: "Tolga", lang: "tr-TR"}];
  for (const yol of ["düğme", "Escape", "yerleşik"]) for (const an of [100, 2000]) {
    const o = ac({spiker: SESLER, sesMotoru: {sure: 4000}, efekt: {}});
    o.tikla("openFree");
    cek(o, ORNEK.goal);
    o.ilerlet(an);
    KAPAT[yol](o);
    const n = o.sesler.length, e = o.efektler.calanlar.length, skor = JSON.stringify(o.oyun.freeScore);
    assert.deepEqual(o.sesler.filter(k => k.bitti === undefined && k.kesildi === undefined && !k.kayboldu), [], `${yol}, ${an}`);
    o.ilerlet(300);
    assert.deepEqual(o.efektler.duyulan().filter(ad => ad !== "murmur"), []);
    o.ilerlet(5000);
    assert.deepEqual([o.sesler.length, o.efektler.calanlar.length, JSON.stringify(o.oyun.freeScore)], [n, e, skor]);
    temiz(o);
  }
  // close olayı maç açıldıktan sonra gelirse maçın düdüğü ve anonsu sürer
  const o = ac({spiker: SESLER, sesMotoru: {sure: 4000}, efekt: {}});
  o.tikla("openFree"); cek(o, ORNEK.goal); o.ilerlet(100);
  yerlesik(o); o.tikla("openMatch");
  const anons = o.sesler.at(-1);
  o.ilerlet(200); olay(o);
  assert.equal(anons.kesildi, undefined);
  assert.equal(gorev(o), 1);
  // Tersi: maçın geç olayı frikiğin sesini kesmez
  const m = ac({spiker: SESLER, sesMotoru: {sure: 4000}, efekt: {}});
  m.tikla("openMatch"); m.ilerlet(300);
  m.el("matchDialog").removeAttribute("open");
  m.tikla("openFree"); cek(m, ORNEK.goal); m.ilerlet(60);
  m.bekle("gol", () => m.oyun.freeScore.goals === 1);
  m.ilerlet(300);
  const golAnonsu = m.sesler.at(-1);
  assert.ok(golAnonsu.basladi && !golAnonsu.bitti);
  m.el("matchDialog").dispatchEvent(new m.w.Event("close"));
  assert.equal(golAnonsu.kesildi, undefined);
  temiz(o); temiz(m);
});

test("Ödül kilidi beklerken kapanıp açılan frikikte gol bir kez sayılır; kayıt alanları aynı kalır", () => {
  const sira = [];
  const hazirla = w => Object.defineProperty(w.navigator, "locks", {value: {request: (ad, is) => new Promise((tamam, hata) => {
    sira.push(() => { try { tamam(is()); } catch (e) { hata(e); } });
  })}});
  const birak = () => { while (sira.length) sira.shift()(); };
  const o = ac({hazirla});
  birak();
  o.tikla("openFree"); cek(o, ORNEK.goal); o.ilerlet(100);
  o.tikla("closeFree");
  for (let i = 0; i < 3; i++) { o.tikla("openFree"); o.tikla("closeFree"); }
  o.tikla("openMatch"); o.tikla("closeMatch");
  birak();
  assert.equal(gorev(o), 1);
  birak();
  assert.equal(gorev(o), 1);
  const ALANLAR = new Set(["gold", "legacyGold", "missionClaimed", "missionGoals", "missionSlots", "missionStats", "owned", "ownedShirts", "ownedStadiums",
    "saveRevision", "saveTime", "selected", "selectedShirt", "selectedStadium", "version"]);
  assert.deepEqual(Object.keys(JSON.parse(o.kaydedilen())).filter(ad => !ALANLAR.has(ad)), []);
  temiz(o);
});
