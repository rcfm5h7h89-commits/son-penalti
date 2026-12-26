# Testler

Oyunu tarayıcı açmadan, dosyalarını değiştirmeden çalıştırır. Oyunun kendisinin bu klasöre ihtiyacı yoktur.

```sh
cd tests
npm ci
npm test        # işlev, denge ve çizim kontrolleri
npm run rapor   # gol oranı, maç ve çizim tabloları (Markdown)
```

Node.js 22.22.2 veya üstü gerekir.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `denetim.test.js` | Aşama 1 denetimindeki 18 kontrol |
| `denge.test.js` | Sabit tohumlu gol ve maç simülasyonu |
| `ek.test.js` | Diğer bulgular ve çizim çağrısı bütçesi |
| `rapor.js` | Ölçüm tabloları |
| `lib/` | Oyunu açan düzenek, rastgele sayı üreteci, bilinen hata işareti |

## Bilinen hatalar

Henüz düzeltilmemiş hatalar `bilinenHata(...)` ile yazılır. İçindeki kontrol **doğru** davranışı tarif eder.

- Hata duruyorsa test geçer ve listede "BİLİNEN HATA" olarak görünür.
- Hata düzelince test kalır. Düzelten PR onu normal `test(...)` hâline getirir.
- Senaryo kurulamazsa test yine kalır; hata gizlenmez.

Yani yeşil sonuç "hata yok" demek değildir, "beklenmeyen bir değişiklik yok" demektir.

## Sınırlar

- Yerleşim, dokunmatik ekran, yazı tipi ve tarayıcı farkları burada ölçülmez.
- Çizim süreleri testi çalıştıran makinenin işlemcisine aittir; telefon FPS'i değildir.
- `index.html`'deki ilk betiğin bellekteki kopyasına, test için iç değişkenleri açan bir satır eklenir.
