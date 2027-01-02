# Poki'ye hazırlık

Poki'nin geliştirici sayfaları 2 Ocak 2027'de yeniden okundu (1–2 Ocak tarihli kopyaları). Bu dosya ne istendiğini, oyunun nerede olduğunu ve neyin eksik olduğunu yazar. Başvuru günü sayfalara bir kez daha bakılır (K-012). Başvuruya ürün sahibi ve ailesi karar verir.

## Zorunlu olanlar

| Poki'nin istediği | Oyun | Kalan |
|---|---|---|
| Bilgisayar, telefon ve tablet; telefonda ekranı kaplama | Var (K-015) | Gerçek cihaz denemesi |
| 16:9; 640×360, 836×470 ve 1031×580'e ölçeklenme | Var, otomatik testte | Poki Inspector'da görülmesi |
| Depolama engelliyken de oynanma | Var, otomatik testte | Gerçek gizli sekmede denenmesi |
| Dışarıdan hiçbir dosya istememe | Var; yazı tipi, resim ve ses oyunun içinde | — |
| Dışarı bağlantı, başka reklam, oyun içi satın alma olmaması | Var | — |
| Oyunun kaydırılınca Poki sayfasını kaydırmaması | Oyunun kendi sayfası kaymaz, otomatik testte | Inspector'da, çerçeve içinde denenmesi |
| İlerlemenin kaydı | Var (K-017) | Poki çerçevesinde denenmesi |
| Hızlı açılış | Kod ve çizim sıkıştırılmadan yaklaşık 0,4 MB. Spiker kayıtları (dil başına en çok 2 MB) yalnızca ses açıkken, oyun sürerken iner | Mobil veriyle denenmesi |
| Poki SDK'sı: her sürüm ve ekrana uyum denemesi için gerekli | **Yok.** Duraklatma, susturma ve olay yerleri hazır (K-031) | Ürün sahibinin kararı (K-006) |
| Kare küçük resim | Üç aday hazır, aşağıda | Birini seçmek |
| Hareketli küçük resim | Yok | Yalnızca "Soft Release" aşamasında istenir |
| Gizlilik metni | Gerekmez: oyun dışarı bağlanmaz, bilgi toplamaz | Dış hizmet eklenirse gerekir |

## Diller

Zorunlu dil yok. Öneri: önce İngilizce, Fransızca, İtalyanca, Almanca, İspanyolca ve **Türkçe**; sonra Çince, Japonca, Korece; en son Brezilya Portekizcesi ve Rusça. Oyunda İtalyanca dışında ilk grubun hepsi var. Desteklenmeyen dilde İngilizce açılması isteniyor; oyun da böyle yapar. SDK eklenince ilk dil `PokiSDK.getLanguage()` ile seçilir, oyuncunun seçimi yine önceliklidir.

## Yapay zekâ kuralı

Poki, yalnızca yapay zekâ ile yapılan oyunların **hak sahipliği sorunu** doğurabileceğini yazıyor. İsterse hangi araçların kullanıldığını ve nasıl çalışıldığını sorabiliyor; ham çıktıyı kabul etmiyor, araçların belirtilmesini öneriyor. Bu oyun için dürüst yanıt:

- **Fikir, kurallar, kararlar ve denemeler:** Ürün sahibi. Kararlar [DECISIONS.md](DECISIONS.md) içinde tarihli.
- **Kod, çizim ve metin:** Yapay zekâ yardımcısı Düet yazdı. Çizimler kodla üretilir; hazır resim veya başka oyunun varlığı yoktur.
- **Spiker:** ElevenLabs'in hazır sesleri, ücretli dönemde (K-041).
- **İnceleme:** 2 Ocak 2027'ye kadar ChatGPT, sonra bağımsız denetçi (K-043).
- **Süreç kaydı:** Bu deponun PR'ları, testleri ve kararları.

Bu, başvurudan önce ürün sahibinin bilmesi gereken bir risktir: Poki oyunu bu nedenle geri çevirebilir. Başvuruda saklanmaz.

## Küçük resim

Kurallar: en az 628×628, kare, kenar boşluğu ve çerçeve yok, yazı yok, tek belirgin öne çıkan, sade arka plan, hareket hissi, oyunun gerçek görüntüsüne yakın. Poki'nin açık turkuaz zeminine (`#83FFE7`) benzeyen renkten kaçınılır.

Adaylar 1080×1080'dir ve oyunun kendi çizim kodundan üretilir: `tests/` içinde `npm run kucuk-resim`.

| 1. Kaleci uçuyor | 2. Şutör vuruyor | 3. Dev top geliyor |
|---|---|---|
| ![Kaleci topa uzanıyor](poki/kucuk-resim-1-kaleci.png) | ![Şutör topa vurmuş](poki/kucuk-resim-2-sutor.png) | ![Alevli top, arkada korkan kaleci](poki/kucuk-resim-3-top.png) |

Seçimi ürün sahibi yapar.

## Bu sayfalarda yazmayanlar

Ülke bayrağı ve forması, başvuranın yaşı, başka yerde de yayımlama ve ödeme koşulları okunan sayfalarda geçmiyor. Hepsi başvuru formunda ve sözleşmede kontrol edilir; sözleşmeyi ürün sahibinin ailesi okur.

## Okunan sayfalar

[Gereksinimler](https://developers.poki.com/guide/requirements-quality) · [Küçük resim](https://developers.poki.com/guide/game-thumbnail) · [Oyun sayfası](https://developers.poki.com/guide/your-game-page) · [İçerik ve oyuncu güvenliği](https://developers.poki.com/guide/content-player-safety) · [Neye bakılıyor](https://developers.poki.com/guide/what-we-look-for) · [Diller](https://developers.poki.com/guide/localization) · [Dış kaynaklar](https://developers.poki.com/guide/external-resources-policy) · [Inspector](https://developers.poki.com/guide/inspector)
