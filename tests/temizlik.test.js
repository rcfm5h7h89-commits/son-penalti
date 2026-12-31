"use strict";

// Depo kökündeki dosyalar ve tek sayfaya gömülen oyun (PR-13, P2-1, P2-3, K-008).

const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {betikler, KOK} = require("./lib/oyun");

const oku = ad => fs.readFileSync(path.join(KOK, ad), "utf8");
const gom = async kok => (await import("../chatgpt-app/oyun.mjs")).gameHtml(kok);
const parcalar = (html, etiket) => [...html.matchAll(new RegExp(`<${etiket}>\\n([\\s\\S]*?)\\n</${etiket}>`, "g"))].map(m => m[1]);

test("Kökteki her betik oyunda kullanılıyor; tek istisna bitmemiş dillerin taslağı", () => {
  const kok = fs.readdirSync(KOK).filter(ad => /\.(js|mjs|css|html)$/.test(ad)).sort();
  assert.deepEqual(kok, [...betikler(oku("index.html")), "index.html", "locale-drafts.js", "style.css"].sort());
});

test("Gömülen sayfa yayındaki oyunun birebir aynısıdır: aynı dosyalar, aynı sıra, dışarıya bağlantı yok", async () => {
  const sayfa = oku("index.html"), html = await gom();
  const beklenen = betikler(sayfa).map(oku);
  assert.ok(beklenen.length >= 3);
  assert.deepEqual(parcalar(html, "script").map(k => k.replaceAll("\\x3c", "<")), beklenen);
  assert.deepEqual(parcalar(html, "style"), [oku("style.css")]);
  // Betikler ve stil dışında sayfa aynı kalır.
  const govde = html.replace(/<style>[\s\S]*?<\/style>\n?/g, "").replace(/<script>[\s\S]*?<\/script>\n?/g, "");
  assert.equal(govde, sayfa.replace(/<link rel="stylesheet"[^>]*>\n?/g, "").replace(/<script defer[^>]*><\/script>\n?/g, ""));
  assert.doesNotMatch(govde, /\ssrc=|\shref=/);
});

test("Gömme: sürüm index.html'den gelir, kod içindeki özel metinler bozulmaz, eksik dosya sessiz geçilmez", async () => {
  const kok = fs.mkdtempSync(path.join(os.tmpdir(), "gomme-"));
  const yaz = (ad, metin) => fs.writeFileSync(path.join(kok, ad), metin);
  try {
    const sayfa = (...betik) => `<html><head><link rel="stylesheet" href="style.css?v=1">\n${betik.map(b => `<script defer src="${b}"></script>\n`).join("")}</head><body><p>oyun</p></body></html>`;
    yaz("style.css", "p{color:red}");
    yaz("yeni-surum.js", 'window.a="</script><b>$& $1</b><!-- </body>";');
    yaz("ikinci.js", "window.b=1;");
    yaz("index.html", sayfa("yeni-surum.js?v=9", "ikinci.js"));
    const kodlar = parcalar(await gom(kok), "script"), w = {};
    assert.equal(kodlar.length, 2);
    for (const kod of kodlar) new Function("window", kod)(w);
    assert.deepEqual(w, {a: "</script><b>$& $1</b><!-- </body>", b: 1});
    yaz("index.html", sayfa("olmayan.js"));
    await assert.rejects(gom(kok), /ENOENT/);
    for (const dis of ["https://ornek.test/a.js", "../gizli.js", "alt/a.js"]) {
      yaz("index.html", sayfa(dis));
      await assert.rejects(gom(kok), /kökünde olmayan/);
    }
    yaz("index.html", sayfa("ikinci.js").replace("<script defer", "<script async"));
    await assert.rejects(gom(kok), /gömülemeyen/);
  } finally {
    for (const ad of fs.readdirSync(kok)) fs.unlinkSync(path.join(kok, ad));
    fs.rmdirSync(kok);
  }
});
