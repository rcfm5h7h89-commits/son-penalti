"use strict";

// Vuruş ve sonuç efektleri (PR-18c, K-033, #45). Güzel ve rahat görünüp görünmediğini insan denemesi gösterir.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const {ac, asama, yonSec} = require("./lib/oyun");
const {sirayla} = require("./lib/rastgele");

const AZ = {hazirla: w => { w.matchMedia = s => ({matches: s.includes("reduce")}); }};
const kareOzeti = (o, id = "field") => { const t = o.el(id).__tuval; return createHash("sha256").update(t.getContext("2d").getImageData(0, 0, t.width, t.height).data).digest("hex"); };
// matchFx'in hangi işlevinin çağrıldığını sayar.
const izle = ayar => {
  const o = ac({...ayar, kodDegistir: (kod, ad) => ad.startsWith("game-missions") ? "window.__fx={};for(const [k,f] of Object.entries(window.matchFx))if(typeof f==='function')window.matchFx[k]=(...a)=>{(window.__fx[k]??=[]).push(a);return f(...a);};" + kod : kod});
  return Object.assign(o, {fx: o.w.__fx, sifirla: () => { for (const k of Object.keys(o.w.__fx)) delete o.w.__fx[k]; }});
};
const vur = (o, x, y, z) => { const n = o.oyun.results.length; o.bekle("sıra", () => o.oyun.state === "ready"); o.ilerlet(400); o.oyun.target(x, y); o.rastgele(sirayla(z)); o.tikla("kick"); o.bekle("sonuç", () => o.oyun.results.length === n + 1); };

test("Golde konfeti, sevinen tribün ve patlama; kurtarışta patlama var ama sevinç yok", () => {
  const o = izle();
  vur(o, 560, 200, 0.7);
  o.ilerlet(300);
  assert.equal(o.oyun.results[0], "goal");
  assert.ok(o.fx.confetti.length > 10 && o.fx.trail.length > 10 && o.fx.kick.length > 10);
  assert.deepEqual([...new Set(o.fx.impact.map(a => a[1]))], ["goal"]);
  o.bekle("sıra", () => o.oyun.state === "ready");
  o.sifirla();
  vur(o, 410, 200, 0.1);
  o.ilerlet(300);
  assert.equal(o.oyun.results[1], "save");
  assert.equal(o.fx.confetti, undefined);
  assert.deepEqual([...new Set(o.fx.impact.map(a => a[1]))], ["save"]);
  assert.deepEqual(o.hatalar, []);
});

test("Maçta tribün senin golüne ve kurtarışına sevinir, robotun golüne sevinmez", () => {
  const o = ac(), ayakta = () => { const {drawImage} = o.el("matchField").__vekil, liste = []; o.el("matchField").__vekil.drawImage = (r, ...a) => { liste.push(r); return drawImage(r, ...a); }; o.ilerlet(500); delete o.el("matchField").__vekil.drawImage; return new Set(liste.filter(r => r.width === o.oyun.background.width)).size === 2; };
  o.tikla("openMatch");
  const sonuc = [];
  for (const [z, yon] of [[0.5, "Sol"], [0.1, "Sağ"]]) {
    asama(o, "player");
    o.oyun.matchState.aim = z === 0.5 ? {x: 565, y: 200} : {x: 410, y: 200};
    o.rastgele(sirayla(z)); o.tikla("matchKick");
    o.bekle("sonuç", () => o.oyun.matchState.phase === "playerResult");
    sonuc.push(ayakta());
    asama(o, "defend");
    o.rastgele(sirayla(0, 0.1, 0.1)); yonSec(o, yon);
    o.bekle("robot", () => o.oyun.matchState.phase === "robotResult");
    sonuc.push(ayakta());
  }
  assert.deepEqual(sonuc, [true, true, false, false]); // gol, kurtarış, kurtarılan şut, robotun golü
});

test("Efektler durulur: maçta ve frikikte son kare kamerasız ve efektsizdir, sonra çizim durur", () => {
  for (const [ac_, vurus, tuval] of [["openMatch", "matchKick", "matchField"], ["openFree", "freeKick", "freeField"]]) {
    const o = izle();
    o.ilerlet(1500);
    o.tikla(ac_);
    o.ilerlet(600);
    if (tuval === "freeField") Object.assign(o.oyun.freeAim, {x: 560, y: 180}); else o.oyun.matchState.aim = {x: 560, y: 180};
    o.rastgele(sirayla(0.7));
    o.tikla(vurus);
    o.bekle("konfeti", () => o.fx.confetti?.some(a => a[1] > 0));
    o.bekle("durulma", () => o.fx.confetti.at(-1)[1] >= o.w.matchFx.confettiEnd);
    const [, travel, after] = o.fx.camera.at(-1);
    assert.ok(travel === 1 && after >= o.w.matchFx.cameraEnd);
    const m = o.el(tuval).__vekil.getTransform();
    assert.deepEqual([m.a, m.e, m.f], [1, 0, 0], "kamera yerine dönmedi");
  }
});

test("Kamera kenarda boşluk açmaz ve hiç küçültmez", () => {
  const {camera, cameraEnd} = ac().w.matchFx;
  for (const sonuc of ["goal", "save", "post", "miss", "wall"]) for (let t = 0; t <= 2.4; t += 1 / 120) {
    let m = [1, 0, 0, 1, 0, 0];
    camera({transform: (...a) => { m = a; }}, Math.min(1, t), t - 1, sonuc);
    const [k, , , , dx, dy] = m;
    assert.ok(k >= 1 && k < 1.09 && dx <= 1e-9 && dy <= 1e-9 && 820 * k + dx >= 820 - 1e-9 && 510 * k + dy >= 510 - 1e-9, `${sonuc} ${t}: ${m}`);
    if (t - 1 >= cameraEnd) assert.deepEqual(m, [1, 0, 0, 1, 0, 0]);
  }
});

test("Hareketi azalt: hiçbir efekt çağrılmaz, kritik afiş ve yol gösteren el kıpırdamaz", () => {
  const o = izle(AZ);
  for (let i = 0; i < 4; i++) vur(o, 560, 200, 0.7);
  o.bekle("sıra", () => o.oyun.state === "ready");
  assert.deepEqual(Object.keys(o.fx).filter(ad => ad !== "powerTier"), ["hand", "critical"]); // powerTier çizmez, gücün adını söyler
  assert.deepEqual([...new Set(o.fx.hand.map(a => a[1]))], [null]);
  o.ilerlet(600);
  assert.deepEqual([...new Set(o.fx.critical.map(a => a[1]))], [0]);
  assert.ok(o.cizim.yazilar.has("🔥 KRİTİK SON ŞUT"));
  assert.deepEqual(o.hatalar, []);
});

test("Aynı şut hep aynı görünür; efektler çizim ayarlarını geri koyar", () => {
  const cek = () => { const o = ac(); o.ilerlet(1000); vur(o, 560, 200, 0.7); o.ilerlet(150); return kareOzeti(o); };
  assert.equal(cek(), cek());
  const o = ac(), f = o.w.matchFx, c = o.el("field").__vekil;
  o.rastgele(() => { throw new Error("efekt zar attı"); });
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (const yas of [0, 0.05, 0.2, 0.5, 1]) {
    f.kick(c, 400, 400, yas, 90); f.confetti(c, yas); f.flashes(c, yas, 5); f.critical(c, yas, "DENEME");
    for (const tur of ["goal", "save", "post", "wall", "miss"]) f.impact(c, tur, 300, 200, yas);
    const m = c.getTransform();
    assert.deepEqual([m.a, m.b, m.d, m.e, c.globalAlpha], [1, 0, 1, 0, 1], String(yas));
  }
});
