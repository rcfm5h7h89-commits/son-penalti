"use strict";

// npm run kucuk-resim: Poki küçük resmi adaylarını oyunun kendi çizim kodundan üretir ve docs/poki/ içine yazar.
// Kurallar docs/POKI.md içindedir: kare, kenar boşluksuz, yazısız, tek belirgin öne çıkan. Oyunun çizimi değişince yeniden çalıştırılır.

const fs = require("node:fs");
const path = require("node:path");
const {ac, KOK} = require("./lib/oyun");

const N = 1080, KLASOR = path.join(KOK, "docs", "poki");
const {w, oyun} = ac({dpr: 2});
const {playerArt, stadiumArt} = w, top = oyun.balls.get(oyun.profile.selected), stat = [...oyun.stadiums.values()][0];

// Sahanın (x, y) noktası resmin ortasına gelir.
function zemin(g, x, y, kat) {
  g.save(); g.translate(N / 2, N / 2); g.scale(kat, kat); g.translate(-x, -y);
  stadiumArt.paint(g, stat, {goal: oyun.goal, spot: oyun.spot, detail: 1});
  g.restore();
}
function isik(g, [x, y], r) {
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, "#fff6c9cc"); f.addColorStop(1, "#fff6c900");
  g.fillStyle = f; g.fillRect(0, 0, N, N);
}
// Topun arkasındaki alev: a'dan başlar, b'ye doğru kıvrılır, topta biter. Oyundaki bomba şutun izi (K-036) gibi üç katlıdır.
function alev(g, a, b, c, r) {
  const yol = t => [0, 1].map(i => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * b[i] + t * t * c[i]), n = 24;
  for (const [en, renk, bas] of [[.95, "#ff5a2b", 0], [.72, "#ffa62b", 4], [.47, "#fff0a0", 8]]) {
    const p = Array.from({length: n}, (_, i) => yol((i + bas) / (n - 1 + bas)));
    const yan = s => p.map((q, i) => {
      const o = p[Math.min(n - 1, i + 1)], e = p[Math.max(0, i - 1)], dx = o[0] - e[0], dy = o[1] - e[1], d = Math.hypot(dx, dy) || 1, k = r * en * (i / (n - 1)) ** .8;
      return [q[0] - dy / d * k * s, q[1] + dx / d * k * s];
    });
    g.beginPath(); [...yan(1), ...yan(-1).reverse()].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
    g.fillStyle = renk; g.fill();
  }
}
const kaleci = (g, [x, y], kat, hal) => { g.save(); g.translate(x, y); g.scale(kat, kat); playerArt.keeper(g, {x: 0, y: 0, time: 0, ground: 400, ...hal}); g.restore(); };

const resimler = {
  "1-kaleci": g => {
    const yer = [815, 262], k = [425, 640], kat = 9;
    zemin(g, 410, 212, 2.55); isik(g, yer, 520);
    alev(g, [1010, 1200], [1060, 620], yer, 128);
    kaleci(g, k, kat, {lean: .8, mood: "strain", look: [.8, -.8], reach: {x: (yer[0] - k[0] - 60) / kat, y: (yer[1] - k[1] + 70) / kat, amount: 1}});
    playerArt.ball(g, ...yer, 128, 1.1, top);
  },
  "2-sutor": g => {
    const yer = [790, 330];
    zemin(g, 470, 262, 2.3); isik(g, yer, 480);
    alev(g, [560, 985], [560, 600], yer, 140);
    // Oyundaki "follow" duruşu (strikerPoses): ayak toptan yeni çıkmış
    g.save(); g.translate(345, 1035); g.scale(8.7, 8.7);
    playerArt.striker(g, [[4, -46], [-3, -79], [6, -23], [8, 0], [20, -40], [34, -46], [-19, -66], [-24, -52], [13, -66], [23, -60]], oyun.strikerKits.player, "player");
    g.restore();
    playerArt.ball(g, ...yer, 140, .6, top);
  },
  "3-top": g => {
    const yer = [400, 690];
    zemin(g, 410, 222, 2.6);
    kaleci(g, [690, 470], 8.4, {lean: .12, mood: "scared", look: [-.6, .7], ground: 39});
    alev(g, [-160, 1330], [90, 1060], yer, 240);
    playerArt.ball(g, ...yer, 235, .9, top);
  }
};

fs.mkdirSync(KLASOR, {recursive: true});
for (const [ad, ciz] of Object.entries(resimler)) {
  const tuval = w.document.createElement("canvas");
  tuval.width = tuval.height = N;
  const g = tuval.getContext("2d");
  g.lineCap = g.lineJoin = "round";
  ciz(g);
  const veri = tuval.__tuval.toBuffer("image/png"), dosya = path.join(KLASOR, `kucuk-resim-${ad}.png`);
  fs.writeFileSync(dosya, veri);
  console.log(path.relative(KOK, dosya), `${N}×${N}`, Math.round(veri.length / 1024) + " KB");
}
