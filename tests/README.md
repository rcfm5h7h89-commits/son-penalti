# Testler

Oyunu tarayıcı açmadan, dosyalarını değiştirmeden çalıştırır. Oyunun kendisinin bu klasöre ihtiyacı yoktur.

```sh
cd tests
npm ci
npm test        # işlev, denge ve çizim kontrolleri
npm run rapor   # gol oranı, maç ve çizim tabloları (Markdown)
npm run surum -- 74   # oyun dosyası değişen PR'da: sürümü ve durum dosyasını PR #74'e getirir
npm run kucuk-resim    # Poki küçük resmi adaylarını oyunun çiziminden üretir: docs/poki/

# gerçek tarayıcı motorunda nişan ve yerleşim (chromium, firefox veya webkit)
npx playwright install chromium
npm run tarayici -- chromium
npm run yerlesim -- chromium
npm run cizim -- chromium
npm run ses -- chromium
npm run akis -- chromium
```

Node.js 22.22.2 veya üstü gerekir.

Her PR'da ve `main`'e her gönderimde aynı testler GitHub Actions'ta Node 22 ve 24 ile çalışır (`.github/workflows/testler.yml`).

## Dosyalar

| Dosya | İçerik |
|---|---|
| `surum.test.js` | Ekrandaki sürüm numarası, dosya damgaları ve `docs/DURUM.md` aynı; oyun dosyası değişince ikisi de yenilenmiş; kontrol listesi oyunda olmayan düğmeyi denetlemiyor |
| `denetim.test.js` | Aşama 1 denetimindeki 18 kontrol |
| `nisan.test.js` | Kaydırmanın nişanı ve gücü: farklı oranlar, kırpılan saha, yoğun ekran, ikinci parmak, kesilen ve vazgeçilen hareket, kaydırarak kurtarış, kalkan düğmeler |
| `dil.test.js` | Dil seçimi, eksik çeviri, bütün ekranlar Türkçe dışındaki her dilde, spiker dili |
| `birlesik.test.js` | Dil, kayıt ve denge birlikte: iki dilde kayıt uyarısı ve şut sonuçları, dil değişirken tek ödül |
| `kayit.test.js` | Eski kayıt biçimleri, yedek, bozuk veri, yazılamayan depolama, sekmeler |
| `denge.test.js` | K-007 hedefleri, garantili nokta taraması, sağ-sol eşitliği, güç ve direk kuralları, maç ve turnuva |
| `guc.test.js` | Zayıf, orta ve sert şutun uçuş süresi, yolu, sesi, adı ve gol oranı; en sert şutta çizim bütçesi |
| `eglence.test.js` | Balonun yeri, kazancı ve sınırı, seri ışıltısı, şapkalar, robot görünüşleri, yıldızlar; zar ve saat kullanılmadığı |
| `cizim.test.js` | Stadyumun ne zaman çizildiği, pencere arkasında çizimin durması, tuval çözünürlüğü |
| `gorev.test.js` | Menüde olmayan mod için görev yok; eski korner görevlerinin kayıpsız dönüşümü |
| `pencere.test.js` | Pencere açıkken klavye ve kaydırma, görevler penceresi, maç ve frikikte sonuç yazısı, frikik saati ve gücü |
| `spiker.test.js` | Doğru sonuç ve doğru an, parçalı ve şuta göre anons, tek konuşma, hızlı goller, kapat/aç, dil ve mod değişimi, taklit ses motorunda Android ve takılma hâlleri |
| `kayitli-spiker.test.js` | Spiker kayıtları (K-041): her sözün dosyası, doğru olayda doğru kayıt, tek anons, indirme, yavaş ve kopuk bağlantı, cihaz sesine dönüş |
| `ses.test.js` | Seslerin süresi, düzeyi ve frekansı; doğru an, tek düğme, birikme, gizlenen sayfa, ses izni, Web Audio olmayan tarayıcı |
| `akis.test.js` | Kendiliğinden sıradaki şut, tek kaydırma tek şut, dokunarak atlama, pencere ve gizli sayfada duraklama, aynı zar ve ödül |
| `mac.test.js` | Maç gücü ve kaydırma, her aşamada kapatılan turnuvanın aynı zar, sonuç ve ödülle sürmesi, dostluk maçı, yeni turnuva onayı |
| `frikik.test.js` | Ortak güç kuralı, eski ve yeni sonuç oranları, sık nokta taraması, baraj sınırları, halka ve uyarı, kapanışta havadaki şut |
| `ipucu.test.js` | İlk oyun ipuçları: kimin, ne zaman gördüğü, kayda dokunmaması, klavye, yol gösteren el, dil |
| `temizlik.test.js` | Kökte kullanılmayan dosya kalmaması; `chatgpt-app` sayfasının yayındaki oyunla aynı olması |
| `animasyon.test.js` | Sonuç animasyonu: sonucu, zarı ve sesi değiştirmemesi, topun ve kalecinin durduğu yer, süreklilik, atlama ve kapatma, çizim bütçesi, az hareket |
| `sutor.test.js` | Şutör ve kaleci: kaleyi örtmemesi, koşu, vuruş, robotun şutörü, beklerken çizim bütçesi, az hareket |
| `duraklat.test.js` | Ortak saat: rastgele duraklatılan oyunun aynı sonucu vermesi, her aşamada sıfır çizim ve ses, Escape, gizli sekme, oyun durumu olayları |
| `koleksiyon.test.js` | Görünen ürünün alınan ürün olması, eski kayıtlarda aynı fiyat ve sıra, hiçbir dilde kutu sözü olmaması |
| `ek.test.js` | Diğer bulgular, engelli depolama ve çizim çağrısı bütçesi |
| `bilinen.test.js` | Bilinen hata yardımcısının kendi testleri |
| `rapor.js` | Ölçüm tabloları |
| `tarayici/nisan.js` | Chromium, Firefox ve WebKit'te kaydırırken çizilen nişanı ekran görüntüsünden ölçer |
| `tarayici/yerlesim.js` | Aynı motorlarda 13 ekran boyutunda bütün hâlleri açar: kaydırma, görünürlük, örtülme, kesilen yazı, 44 piksellik dokunma hedefleri, en küçük yazı, saha genişliği, boş maç günlüğü, ilk oyun ipucunun yeri, telefonu çevirme |
| `tarayici/cizim.js` | Aynı motorlarda çizim, stadyum seçimi ve ekran çevirme süreleri; tekrarlı boyut değişiminde bellek |
| `tarayici/ses.js` | Aynı motorlarda gerçek ses hattı: beş dilde 81'er spiker kaydı çözülür, uğultu ve şut ölçülür, düğme susturur. Ses aygıtı olmayan sunucuda "ölçülemedi" yazar |
| `tarayici/akis.js` | Aynı motorlarda gerçek kaydırmayla şut, hızın güce etkisi, kurtarış, bekleme süresi, atlama, pencerede duraklama |
| `tarayici/animasyon.js` | Aynı motorlarda gol ve maç, hareketi azalt seçeneği, dalgalı karenin süresi; ana kareleri tek görüntüde saklar |
| `lib/` | Oyunu açan düzenek, denge modeli, bilinen hata yardımcısı, özet raporlayıcı, ölçüm için çözünürlük sınırı |

## Sonucu okumak

Çıktının sonundaki özet üç sayıyı ayrı verir:

- **Normal geçen:** Doğru çalışan davranışlar.
- **Bilinen hata:** Oyunda hâlâ duran ve denetimde numarası olan hatalar. Yeşil görünmesi düzeldiği anlamına gelmez.
- **Beklenmeyen başarısız:** 0 olmalı.

## Bilinen hatalar

Şu anda bilinen hata yok; yardımcı, yenisi bulunursa diye durur.

`bilinenHata(no, ad, {kur, hedef, beklenen})` üç parçadan oluşur:

- `kur` senaryoyu hazırlar. Burada çıkan her hata, doğrulama hatası dahil, testi düşürür.
- `hedef` tek bir şeye bakar: doğru davranış var mı, ne görüldü?
- `beklenen` bugünkü hatanın belirli belirtisidir.

Hata düzelirse veya başka türlü bozulursa test kalır. Düzelten PR onu normal `test(...)` hâline getirir. Yeni bir hata, denetim numarası ve incelemesi olmadan bilinen hata olarak eklenmez.

## Denge modeli

- Topun sapması, şut hesabı, kalecinin salınımı, kale ölçüleri, nişan ve güç sınırları doğrudan oyundan okunur.
- Ana oyunda kalecinin yeri, salınımın rastgele bir anıdır. Bu, zamanlama yapmayan oyuncuyu temsil eder (K-007). Kaleciyi izleyip doğru anı bekleyen oyuncu ayrıca ölçülür.
- Robotun şutu ve frikik ayrı yazılmış modellerdir. `denge.test.js` (240 maç şutu) ve `frikik.test.js` (90 frikik) bunları gerçek akışla şut şut karşılaştırır; oyun değişirse test kalır.
- En avantajlı birleşim araması ızgara üzerinde bir örneklemdir. Kale ve güç sınırlarının tam uçlarını içerir. En iyi 400 aday 2.000, en iyi 25 aday 100.000 yeni şutla yeniden ölçülür, ama bütün birleşimlerin kanıtı değildir.

## Sınırlar

- Birim testleri şutun sonucuna bakarken kaydırma yapmaz: `lib/oyun.js` içindeki `tikla("kick")`, `tikla("matchKick")` ve `tikla("freeKick")` oyunun şut işlevini doğrudan çağırır. Bu adlar sayfada düğme olarak yoktur. Kaydırmanın kendisini `surukle(...)` ile `nisan.test.js` ve gerçek motorlarda `tarayici/nisan.js` ile `tarayici/akis.js` sınar.
- `tarayici/` kaydırmayı Chromium'un telefon boyutlarında gerçek dokunma olaylarıyla, öteki motorlarda fareyle yapar.
- jsdom gerçek yerleşim yapmaz. `nisan.test.js` yalnızca hesabı sınar.
- `tarayici/` altındaki kontroller gerçek motorları kullanır, ama telefon boyutları benzetimdir. Gerçek telefon testi ayrıca gerekir.
- Çizim süreleri testi çalıştıran makinenin işlemcisine aittir; telefon FPS'i değildir.
- `index.html`'deki ilk betiğin bellekteki kopyasına, test için iç değişkenleri açan bir satır eklenir.
