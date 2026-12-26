# Son Penaltı 2.0 — Yol haritası

Bu plan `AUDIT.md` bulgularına dayanır ve ChatGPT incelemesine açıktır. Sıra, #1'deki önceliği izler: önce mobil deneyim, fizik ve animasyon hataları; sonra grafik, yeni modlar ve Poki SDK.

## Kurallar

- Her satır ayrı issue, ayrı dal ve ayrı PR'dır. `main`'e ChatGPT incelemesi olmadan birleştirme yapılmaz.
- Her PR test sonucu ve geri alma planı içerir.
- Penaltı, maç, turnuva, frikik, görevler, dükkân, altın ve kayıtlar her PR'dan sonra çalışmaya devam eder. Korner menüde gizli kalır.
- Gerçek para, takip ve reklam entegrasyonu eklenmez.

## Aşama 2 — Temel hatalar

| PR | İş | Kapattığı | Kabul kriteri |
|---|---|---|---|
| PR-1 | Test düzeneği: oyunu değiştirmeden çalıştıran işlev, denge ve çizim testleri | — | Tek komutla çalışıyor; denetimdeki 10 geçen ve 8 kalan sonucu aynen veriyor; oyun dosyaları değişmiyor |
| PR-2 | Dokunma ve nişan eşlemesi, ana oyun ve maç için tek işlev | P0-1 | Tüm boyutlarda fark ≤ 2 px |
| PR-3 | Pencere, klavye ve sonuç yazısı hataları | P1-2, P1-4, P1-5, P1-6, P2-5, P2-6 | İlgili testlerin hepsi geçiyor |
| PR-4 | Korner görevlerinin yerine oynanabilir görevler | P1-1 | Bütün görevler bitirilebiliyor; eski kayıtla açılınca altın ve sayaç kaybı yok |
| PR-5 | Kaleci dengesi, güç-isabet dengesi, direk sekmesi | P0-2, P1-3, P2-4 | Hiçbir nokta %90'ı geçmiyor; hedef gol aralıkları tutuyor |
| PR-6 | Çerçeveye sığan yerleşim: yatay 16:9 ve dikey telefon | P0-3, P1-14, P2-2, P2-9 | 640×360, 836×470, 1031×580, 360×640, 390×844, 844×390'da kaydırma yok |
| PR-7 | Akış: tek hareketle şut, otomatik sıradaki şut, maçta güç, turnuvaya devam | P1-7, P1-8, P1-11 | Şutlar arasında ek tık yok; turnuva kapatılınca kaybolmuyor |

## Aşama 3 — Sağlamlık ve sunum

| PR | İş | Kapattığı | Kabul kriteri |
|---|---|---|---|
| PR-8 | Stadyumu yalnızca değişince çizme, arka plan çizimini durdurma | P1-10, P2-7 | Golde stadyum çağrısı 0; pencere açıkken arka plan çizimi 0 |
| PR-9 | Sürümlü ve yedekli kayıt | P1-15 | Eski kayıtların hepsi kayıpsız açılıyor; bozuk kayıt yedekten dönüyor |
| PR-10 | Anahtar tabanlı çeviri, varsayılan İngilizce, Türkçe tam | P0-4, P2-8 | İngilizcede Türkçe metin 0; eksik anahtar testte hata |
| PR-11 | Şutör, vuruş, ağ ve top animasyonu | P1-13 | Vuruştan sonuca kesintisiz akış; şutun sonucu animasyondan etkilenmiyor |
| PR-12 | Özgün ses efektleri, tek ses düğmesi, spiker zamanlaması | P1-9, P1-12 | Bütün ses tek yerden kapanıyor; sonuç sesi topun varışından sonra |
| PR-13 | Eski dosyaların temizliği ve `chatgpt-app` düzeltmesi | P2-1, P2-3 | Yayındaki oyun aynı; silinen dosyalar Git geçmişinde |

## Aşama 4 — Büyüme ve Poki

Bu aşamanın her maddesi önce ayrı bir tasarım issue'su olarak konuşulur.

1. **Görsel yenileme:** Stadyum, kaleci ve arayüz için tek bir özgün görsel dil. Canvas 2D üzerinde (K-002).
2. **Yeni içerik:** Refleksle kaleci oynama, falsolu frikik, günlük meydan okuma. Sıra, oyuncu denemelerine göre seçilir.
3. **Poki hazırlığı:** Kutu sunumunun Poki kurallarına göre gözden geçirilmesi (P2-10). Duraklatma, sesi kapatma ve girişi durdurma altyapısı; SDK olaylarının yerleri. SDK'nın kendisi ve reklam çağrıları ürün sahibinin onayı olmadan eklenmez.
4. **Başvuru:** Küçük resimler, Inspector testi ve son kontrol. Başvuru ürün sahibinin ve ailesinin onayına bağlıdır.

## Test planı

| Düzey | Ne zaman | İçerik |
|---|---|---|
| Otomatik işlev testi | Her PR | Bütün modların baştan sona akışı, ödüller, kayıt ve yeniden açılış |
| Denge simülasyonu | Fizik değişince | Hedef × güç × kaleci yeri tablosu, seri ve maç kazanma oranı |
| Çizim ölçümü | Çizim değişince | Kare başına çağrı ve süre; önceki sonuçla karşılaştırma |
| Tarayıcı kontrolü | Arayüz değişince | Kabul listesindeki boyutlarda ekran görüntüsü |
| Gerçek cihaz | Aşama 2 ve 3 sonunda | En az bir Android telefon ve bir iPhone. Bunu ben yapamıyorum; ürün sahibinin denemesi gerekiyor. |
| Kayıt uyumluluğu | Kayda dokunan her PR | Eski, boş, bozuk ve engelli depolama örnekleri |

## Geri alma

- Her PR tek bir birleştirme commit'i olur ve `git revert` ile geri alınır.
- Kayıt biçimi değişirse eski anahtar silinmez; geri alınan sürüm onu okumaya devam eder.
- Yayında sorun çıkarsa son çalışan `main` commit'ine dönülür. Bu denetimin başlangıç noktası `2d97b9f`.
