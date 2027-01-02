"use strict";

// npm run surum -- 74   → ekrandaki numarayı, dosya damgalarını ve docs/DURUM.md tablosunu PR #74'e getirir.

const {yaz} = require("./lib/surum");

const pr = process.argv[2];
if (!/^[1-9]\d*$/.test(pr ?? "")) {
  console.error("PR numarası gerekiyor: npm run surum -- 74");
  process.exit(1);
}
console.log(yaz(pr), "\nŞimdi docs/DURUM.md'nin kalanını oku: şut, bu sürümde olanlar ve sıradaki adım hâlâ doğru mu?");
