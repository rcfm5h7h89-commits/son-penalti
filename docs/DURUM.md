# Güncel durum

Karar yazmadan, test istemeden veya oyunu denemeden önce bu dosya okunur (K-040). Bulunduğu dalı anlatır: `main`'deki hâli **yayındaki oyun**, bir PR dalındaki hâli o PR birleşince oluşacak oyundur.

| | |
|---|---|
| Sürüm | `2.0.75` |
| Son oyun değişikliği | #75 |
| Parmak izi | `ac05fbd6eee6` |
| Yayın adresi | https://rcfm5h7h89-commits.github.io/son-penalti/ |

**Aynı sürüme mi bakıyoruz?** Numara ana ekranda, sahanın hemen üstündeki satırın ortasında yazar. Numara görünmüyorsa veya buradakinden farklıysa bakılan oyun başka bir sürümdür.

## Şut nasıl çekilir

- Top, kaleye doğru parmakla veya fareyle **kaydırılır**. Ana oyun, maç, turnuva ve frikik aynıdır; maçta kurtarış da kaydırarak yapılır (K-035).
- Kaydırmanın hızı gücü belirler: Yumuşak, İyi, Sert, Bomba (K-036).
- Şut düğmesi, yön okları, ayarlanan güç çubuğu ve klavyeyle şut **yoktur**. Bunları isteyen bir test eski sürüm içindir.

## Bu sürümde olanlar

- Modlar: ana oyun, maç, turnuva, frikik, görevler, dükkân ve koleksiyon. Korner gizlidir.
- Beş dil: Türkçe, İngilizce, İspanyolca, Almanca, Fransızca.
- Yarım turnuva sayfa kapanınca da kalır (K-034).
- Türkçe spiker stüdyo kaydıdır: 81 söz, ses açılınca iner (K-041, #75). Öteki dillerde spiker parçalı konuşur ve yalnızca cihazın kendi sesini kullanır; varsa erkek sesi öne alır, o dilin sesi yoksa susar (K-038, #69).
- Balon avı: ikinci ve dördüncü şutta kalede balon, vuran gol 3 altın (K-039, #70).
- Dik ekranda şutun sonucu yazılınca saha yerinde kalır (#71).

## Bu sürümde olmayanlar

- Poki SDK'sı, reklam, takip ve gerçek para. Ürün sahibinin onayı olmadan eklenmez.
- Türkçe dışındaki dillerde kaydedilmiş spiker. Onlarda ses, cihazın kendi sesidir.

## Açık PR'lar

Bu sürüm #69, #70, #71, #72 ve #73'ü de içerir; onlardan sonra birleşir. Güncel liste [PR sayfasındadır](https://github.com/rcfm5h7h89-commits/son-penalti/pulls); her birinin başı ve test sonucu [#1](https://github.com/rcfm5h7h89-commits/son-penalti/issues/1) altındaki "GÜNCEL DURUM" notundadır. Bir karar yalnızca yazıldığı baş için geçerlidir.

Bir PR, beş testi kendi son hâlinde geçmeden, ChatGPT kesin karar yazmadan ve ürün sahibi o PR için açıkça onay vermeden birleşmez. `main`'e birleşen her PR yayına girer.

## Sıradaki adım

1. [Kontrol listesindeki](YAYIN-KONTROL.md) kısa telefon denemesi: iPhone ve Android.
2. Oyunu ilk kez gören en az üç kişiyle deneme.
3. Yayın kapısının kalan maddeleri ([yol haritası](ROADMAP.md)). Poki başvurusu ürün sahibinin ve ailesinin onayıyla yapılır.

## Bu dosya nasıl güncel kalır

Oyun dosyalarını değiştiren her PR `tests/` içinde `npm run surum -- <PR numarası>` çalıştırır ve bu dosyanın kalanını gözden geçirir. Yapılmazsa testler kalır ve PR birleşmez.
