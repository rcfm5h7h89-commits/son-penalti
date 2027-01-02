# Son Penaltı 2.0 — Yol haritası

Bu plan `AUDIT.md` bulgularına ve `DECISIONS.md` kararlarına dayanır. ChatGPT'nin 26 Aralık 2026 tarihli iki incelemesine göre güncellendi.

> **Numaralar hakkında:** Buradaki PR-1, PR-2 gibi adlar yol haritasının iş kodlarıdır, GitHub'daki PR numaraları değildir. Örneğin bu belgeyi getiren PR GitHub'da #2'dir, ama yol haritasındaki PR-2 nişan düzeltmesidir.

## Kurallar

- Her iş ayrı issue, ayrı dal ve ayrı PR'dır. `main`'e bağımsız denetim ve ürün sahibinin izni olmadan birleştirme yapılmaz (K-043).
- Her PR test sonucu ve geri alma planı içerir.
- Penaltı, maç, turnuva, frikik, görevler, dükkân, altın ve kayıtlar her PR'dan sonra çalışmaya devam eder. Korner menüde gizli kalır.
- Gerçek para, takip ve reklam entegrasyonu eklenmez.
- Güncel belgeler incelemeden geçmeden oyun koduna başlanmaz.

## Aşama 2 — P0 kapanış kapısı

Sıra yukarıdan aşağıyadır. PR-2 ve PR-6 aynı saha ve tuval boyutlarına dokunduğu için birlikte planlanır, ayrı incelenir. Bu altı iş bitmeden Aşama 3'e geçilmez.

| Sıra | PR | İş | Kapattığı | Kabul kriteri |
|---:|---|---|---|---|
| 1 | PR-1 | Test altyapısı: oyunu değiştirmeden çalıştıran işlev, denge ve çizim testleri | — | Tek komutla ve sabit tohumla çalışıyor; denetimdeki 10 geçen / 8 kalan sonucu yeniden üretiyor, fark varsa açıklanıyor; oyun dosyaları değişmiyor |
| 2 | PR-2 | Dokunma ve nişan eşlemesi, ana oyun ve maç için tek işlev | P0-1 | Tüm boyutlarda fark ≤ 2 px |
| 3 | PR-6 | Çerçeveye sığan yerleşim: yatay 16:9 ve dikey telefon | P0-3, P2-2, P2-9'un maç günlüğü kısmı | 640×360, 836×470, 1031×580, 360×640, 390×844 ve 844×390'da kaydırma yok; PR-2 testleri geçmeye devam ediyor |
| 4 | PR-5 | Kaleci dengesi, güç-isabet dengesi, direk sekmesi | P0-2, P1-3, P2-4 | K-007 ölçütlerinin tamamı |
| 5 | PR-9 | Sürümlü ve yedekli kayıt | P0-5 | Eski kayıtların hepsi kayıpsız açılıyor; tanınmayan alanlar korunuyor; bozuk kayıtta K-013 ölçütleri |
| 6 | PR-10 | Dil altyapısı, eksiksiz Türkçe ve İngilizce | P0-4, P2-8 | K-009 ölçütlerinin tamamı |

## Aşama 3 — Akış, sağlamlık ve sunum

| PR | İş | Kapattığı | Bağlı olduğu | Kabul kriteri |
|---|---|---|---|---|
| PR-3 | Pencere, klavye ve sonuç yazısı hataları | P1-2, P1-4, P1-5, P1-6, P2-5, P2-6 | PR-1 | İlgili testlerin hepsi geçiyor |
| PR-4 | Korner görevlerinin yerine oynanabilir görevler | P1-1 | PR-9 | K-004 ölçütlerinin tamamı |
| 7a | Şut akışı: sıradaki şut kendiliğinden hazırlanır, nişan ve güç seri boyunca kalır (K-025, #27) | P1-11 | PR-2, PR-5, PR-6 | Şutlar arasında ek tık yok; seri kendiliğinden yeniden başlamıyor; pencere ve gizli sayfada bekleme duruyor |
| 7b | Maçta görünür güç, turnuvaya kaldığı yerden devam (K-024, K-026, #29) | P1-7, P1-8 | 7a | Turnuva kapatılınca kaybolmuyor; yeni zar, bedava tekrar ve çift ödül yok |
| 7c | Frikikte ana oyunla aynı güç-isabet ilişkisi (K-016, K-024, K-027, #31) | K-016 açık farkı | 7b | Gol oranı önce ve sonra ölçülüyor, fark en çok ±5 puan; halka gerçek varış alanı; baraj değişmiyor |
| 7d-1 | Küçük ekran: dokunma hedefleri, boş maç günlüğü, mod önceliği (K-015, K-028, #33) | P2-9'un bir kısmı | 7c | Hedefler en az 44 px, iki boyutta yalnızca ok eni istisna; boş günlük görünmüyor, yeri dokunma hedeflerine ve dik tablette sahaya gidiyor; saha en çok %5 küçülüyor; 13 ekranda kaydırma yok |
| 7d-2 | İlk oyunda iki kısa ipucu, ana oyunda ve maçta halka doğruluğu (K-016, K-029, #33) | P2-9'un kalanı | 7d-1 | İpucu yalnızca ilerlemesi olmayan oyuncuda; halka üç modda da gerçek varış alanı; aynı tohumda sonuç aynı |
| PR-8 | Stadyumu yalnızca değişince çizme, arka plan çizimini durdurma, tuval çözünürlüğü (K-015) | P1-10, P2-7, P1-14 | PR-1, PR-6 | Golde stadyum çağrısı 0; pencere açıkken arka plan çizimi 0; çözünürlük ekrana göre, en fazla 1,5× (K-021); mantıksal koordinat aynı; DPR ve yeniden boyutlandırma testleri; gerçek cihazda performans ve bellek ölçümü |
| PR-11a | Sonuçtan sonra top, kaleci ve ağ; maçta son görüntü; az hareket seçeneği (K-030, #36) | P1-13'ün bir kısmı | PR-5, PR-8 | Top ve kaleci havada donmuyor, golde ağ dalgalanıyor; aynı tohumda sonuç, zar ve ses aynı; penaltı 400, frikik 1.000 çağrı |
| PR-11b | Şutör, robotun şutörü, koşu ve vuruş (K-030, #36) | P1-13'ün kalanı | PR-11a | Vuruş düğmeye basınca, bugünkü anda; şutör kaleyi ve nişanı örtmüyor; aynı tohumda sonuç aynı |
| PR-12 | Spiker: doğal okunuş, tek konuşma, sonuçla aynı an, doğru dil (K-022, #22). Özgün ses efektleri ve tek ses düğmesi (K-023, #24). İkisi de birleşti (#23, #25) | P1-9, P1-12 | PR-10 | Bütün ses tek yerden kapanıyor; sonuç sesi topun varışından sonra |
| PR-13 | Eski dosyaların temizliği ve `chatgpt-app` düzeltmesi | P2-1, P2-3 | PR-1 | K-008 ölçütlerinin tamamı |
| PR-14 | İspanyolca, Almanca ve Fransızca; her dil ayrı tamamlanıp açılır. 14a: dil penceresi ve İspanyolca, 14b: Almanca, 14c: Fransızca ([#40](https://github.com/rcfm5h7h89-commits/son-penalti/issues/40)) | — | PR-10, P0 kapısı | K-009'daki "Diğer diller" ölçütleri |

## Aşama 4 — Büyüme ve Poki hazırlığı

Bu aşamanın her maddesi önce ayrı bir tasarım issue'su olarak konuşulur.

1. **Görsel yenileme:** Yayın öncesinde yalnızca tutarlılık (PR-17, K-032, #44): 17a kaleci ve şutör, 17b tribün ve panolar, 17c düğme ve pencereler. Ardından ürün sahibinin isteğiyle çizgi film gece maçı (PR-18, K-033, #45): 18a stadyum, 18b oyuncular ve top, 18c hareket ve efektler, 18d arayüz. Canvas 2D üzerinde (K-002).
2. **Yeni içerik:** Refleksle kaleci oynama, falsolu frikik, günlük meydan okuma. Sıra, oyuncu denemelerine göre seçilir. Yayın kapısından sonradır (#42).
3. **Koleksiyon ödülleri (PR-16, #43):** Kutuların yerine, sıradaki ürünü alımdan önce gösteren koleksiyon (P2-10, K-011).
4. **Poki hazırlığı (PR-15, K-031, #41):** Duraklatma, sesi kapatma ve girişi durdurma altyapısı; SDK olaylarının yerleri. SDK'nın kendisi ve reklam çağrıları ürün sahibinin onayı olmadan eklenmez.
5. **Yarım turnuva kalıcı (PR-19, K-034, #46):** Sayfa kapanınca da kalınan yerden sürer. Ürün sahibinin isteği.
6. **Yalnızca parmakla oynama (PR-20, K-035, #47):** Şut ve kurtarış kaydırarak; frikik maçla aynı pencerede. Ürün sahibinin isteği; sonraki dört iş de onun aynı mesajındandır.
7. **Şut gücünün hissi (PR-21, K-036, #48):** Yumuşak, orta ve sert şut gözle, sesle ve sonuçla ayrılır.
8. **Dükkân resimleri (PR-22, K-037, #49):** Ürünler kendi sahnesinde ve daha ayrıntılı çizilir.
9. **Daha doğal spiker (PR-23, K-038, #50):** Ses seçimi, tonlama ve sohbet gibi cümleler; dış ses hizmeti yok.
10. **Çocuklar için eğlence (PR-24, K-039, #51):** Balon avı, seri ışıltısı, şapkalı kaleci, ziyaretçiler, robotların kendi yüzü, seri sonu yıldızları; gerçek para ve geri gelme baskısı yok.
11. **Kaydedilmiş profesyonel spiker (PR-28, K-041, #74):** Sözler önceden kaydedilir, oyun dosyadan çalar. Türkçe PR-28'de, İngilizce, Almanca, İspanyolca ve Fransızca PR-29'da. Ürün sahibinin isteği.

## Yayın kapısı

Başvurudan önce hepsi zorunludur (K-012):

- [ ] Bütün P0'lar kapalı, otomatik testler geçiyor.
- [ ] Orta seviye bir Android telefon ve bir iPhone'da oynandı; p95 kare süresi, takılma ve bellek ölçüldü (çizim p95 en çok 8 ms, 60 FPS). Ekran çevirme ve stadyum seçimi de denendi. Aşılırsa çözünürlük sınırı düşürülür (K-021).
- [ ] Birkaç gerçek oyuncu denedi (K-007): gol oranları, "neden kaçtı" sorusu, ödül kazanma deneyimi ve maç görevlerinin süresi (K-020) değerlendirildi. Denge o zamana kadar geçicidir (K-016).
- [ ] Safari ve Firefox'ta denendi.
- [ ] Spiker Android, iPhone ve masaüstünde açık olan her dilde dinlendi: telaffuz, dil, hızlı şutlarda akış (K-022); her dilin metinlerini ana dili o olan biri okudu (K-018).
- [ ] Ses efektleri aynı cihazlarda dinlendi: gerçekçilik, ses düzeyi, spikerle denge, sessiz anahtar, aramadan ve ekran kilidinden dönüş, sayfadan çıkıp dönünce sessizlik (K-023).
- [ ] Gerçek oyuncular şut akışını denedi: 1,2 saniyelik bekleme sonucu görmeye yetiyor, istemsiz şut olmuyor (K-025).
- [ ] Maçta güç ayarı ve yarım turnuvaya devam gerçek telefonda denendi: kaydırmayla güç anlaşılıyor, arka plana alınan sayfada turnuva duruyor (K-026).
- [ ] Frikik gerçek telefonda ve gerçek oyuncularla denendi: halka ve baraj uyarısı anlaşılıyor, zayıf ortadan şutun baraja gitmesi haksız gelmiyor (K-027).
- [ ] Kayıt gerçek telefonda ve Poki çerçevesinde denendi (K-017): kapatıp açınca kalıcılık, aynı anda iki sekme, depolama engeli ve uyarısı.
- [ ] Sonuç yazıları gerçek bir ekran okuyucuda dinlendi (K-019).
- [ ] Poki Inspector'da denendi.
- [ ] Poki'nin o günkü resmî gereksinimleri yeniden okundu, zorunlu diller doğrulandı. Son okuma 2 Ocak 2027: [POKI.md](POKI.md).
- [ ] Küçük resimler hazır. Üç aday [POKI.md](POKI.md) içinde, seçim ürün sahibinin.
- [ ] Ürün sahibi ve ailesi başvuruyu onayladı.

## Test planı

| Düzey | Ne zaman | İçerik |
|---|---|---|
| Otomatik işlev testi | Her PR | Bütün modların baştan sona akışı, ödüller, kayıt ve yeniden açılış |
| Denge simülasyonu | Fizik değişince | Sabit tohum; hedef × güç × kaleci yeri tablosu, güven aralığı, sağ-sol farkı, maç ve turnuva kazanma oranı |
| İnsan denemesi | PR-5 ve Aşama 3 sonunda | Birkaç oyuncunun gol oranı ve "neden kaçtı" sorusuna verdiği yanıt. Ürün sahibinin desteği gerekiyor. |
| Çizim ölçümü | Çizim değişince | Kare başına çağrı ve süre; önceki sonuçla karşılaştırma |
| Gerçek cihaz ölçümü | Aşama 2 ve 3 sonunda | Hedef 60 FPS, çizim bütçesi p95 8 ms; takılma ve bellek. Bunu ben yapamıyorum, ürün sahibinin denemesi gerekiyor. |
| Tarayıcı kontrolü | Arayüz değişince | Kabul listesindeki boyutlarda ekran görüntüsü |
| Kayıt uyumluluğu | Kayda dokunan her PR | Eski, boş, bozuk ve engelli depolama örnekleri; aynı geçişin iki kez çalışması |

## Geri alma

- Her PR tek bir birleştirme commit'i olur ve `git revert` ile geri alınır.
- Kayıt biçimi değişirse eski anahtar silinmez; geri alınan sürüm onu okumaya devam eder.
- Yayında sorun çıkarsa son çalışan `main` commit'ine dönülür. Bu denetimin başlangıç noktası `2d97b9f`.
