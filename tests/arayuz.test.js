"use strict";

// Arayüzün renkleri (PR-18d, K-033). Yerleşim ve ölçüler gerçek tarayıcıda sınanır: tarayici/yerlesim.js.

const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {ac, KOK} = require("./lib/oyun");

const css = fs.readFileSync(path.join(KOK, "style.css"), "utf8").replace(/\/\*[^]*?\*\//g, "");
const kok = css.match(/:root\{([^}]*)\}/)[1];
const renk = ad => kok.match(new RegExp(`${ad}:(#[0-9a-f]{6})`))[1];
const kural = secici => { const i = css.indexOf("\n" + secici + "{"); assert.ok(i >= 0, secici); return css.slice(i, css.indexOf("}", i)); };
const zemin = secici => [...kural(secici).match(/background:([^;]*)/)[1].matchAll(/#[0-9a-f]{6}/g)].map(m => m[0]);
const isik = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
const oran = (a, b) => { const [x, y] = [isik(a), isik(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test("Yazılar zeminden seçilir: her çift en az 4,5:1", () => {
  const cift = [
    ["button", renk("--text")], ["#openMatch", renk("--text")], ["#openTournament", renk("--text")], ["#openFree", renk("--text")],
    [".tool", "#dfe8fb"], [".tool", "#ffe39a"], [".submit,.match-kick,.match-bottom button,.shop-card button:enabled,.mission.ready button", renk("--ink")],
    [".panel", renk("--muted")], [".panel", renk("--gold")], [".panel", renk("--lime")], [".pitch-head,.pitch-foot", renk("--muted")],
    [".flash", renk("--ink")], ['.flash[data-outcome="save"]', renk("--ink")], ['.flash[data-outcome="miss"]', renk("--ink")], [".attempts .miss", "#ffe3dc"]
  ];
  for (const [secici, yazi] of cift) for (const z of zemin(secici)) assert.ok(oran(yazi, z) >= 4.5, `${secici}: ${yazi} / ${z} = ${oran(yazi, z).toFixed(2)}`);
  for (const yazi of ["--text", "--muted", "--gold", "--lime"]) for (const z of ["--window", "--inset", "--card"]) assert.ok(oran(renk(yazi), renk(z)) >= 4.5, `${yazi} / ${z}`);
});

test("Her sonuç afişinin rengi var; hareketi azalt seçeneği sıçramayı kapatır", () => {
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.flash,\.free-outcome\{animation:none\}/);
  assert.match(css, /\.flash\[data-outcome="save"\]/);
});

test("Dükkândaki her top ve forma resmi çizilir; formalar birbirinden farklıdır", () => {
  const o = ac(), resim = new Set();
  for (const [, skin] of o.oyun.shirts) {
    const t = Object.assign(o.w.document.createElement("canvas"), {width: 152, height: 128}), c = t.getContext("2d");
    o.w.playerArt.shirtCard(c, skin);
    resim.add(Buffer.from(t.__tuval.getContext("2d").getImageData(0, 0, 152, 128).data).toString("base64"));
    assert.equal(c.globalAlpha, 1);
  }
  assert.equal(resim.size, o.oyun.shirts.size);
  assert.deepEqual(o.hatalar, []);
});
