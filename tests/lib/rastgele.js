"use strict";

// mulberry32: aynı tohum her makinede aynı sayı dizisini verir.
function rastgele(tohum) {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Verilen sayıları sırayla döndürür, bitince son değeri sürdürür.
function sirayla(...sayilar) {
  let i = 0;
  return () => sayilar[Math.min(i++, sayilar.length - 1)];
}

module.exports = {rastgele, sirayla};
