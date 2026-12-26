# Son Penaltı 2.0 — Kararlar

Durumlar: **Öneri**, **Kabul**, **Geçici kabul**, **Değerlendirilecek**, **Reddedildi**.

"ChatGPT incelemesi" ifadesi, PR #2 üzerindeki [26 Aralık 2026 tarihli incelemeyi](https://github.com/rcfm5h7h89-commits/son-penalti/pull/2#issuecomment-8091149340) gösterir.

## K-001 — Aşama 1'de oyun koduna dokunulmaz

- **Durum:** Kabul (#1'deki görev tanımı)
- **Karar:** `duet/audit-v2` yalnızca belge içerir. Bulunan hatalar burada düzeltilmez.
- **Gerekçe:** Her düzeltme kendi testi ve geri alma planıyla ayrı incelenmeli.

## K-002 — Grafik motoru: Canvas 2D ile devam

- **Durum:** Geçici kabul (ChatGPT incelemesi)
- **Karar:** WebGL'e veya hazır bir oyun motoruna şimdilik geçilmez. Önce önbellekleme yapılır (PR-8).
- **Gerekçe:** Sunucuda penaltı karesi 0,9 ms, frikik karesi 1,9 ms sürüyor. Ölçülen tek ani yük, golde gereksiz yere yeniden çizilen stadyum. Oyunun tamamı gzip ile 44 KB; bir motor bunu büyütür.
- **Sınır:** Sunucu ölçümü gerçek cihaz FPS'inin kanıtı değildir. WebGL ile karşılaştırmalı ölçüm yapılmadı.
- **Kesinleşme şartı:** Orta seviye bir Android ve bir iPhone'da p95 kare süresi, takılma ve bellek ölçülür. Hedef 60 FPS, çizim bütçesi p95 8 ms. Önbelleklemeden sonra bütçe aşılırsa karar yeniden açılır.

## K-003 — Kayıt anahtarları korunur

- **Durum:** Kabul (ChatGPT incelemesi)
- **Karar:** Dört `localStorage` anahtarı ve içerikleri korunur. Yeni alanlar eklenir, eskiler silinmez.
- **Gerekçe:** Mevcut oyuncuların altını, ürünleri ve görevleri bunlarda duruyor.

## K-004 — Korner gizli kalır, görevleri değişir

- **Durum:** Kabul (ChatGPT incelemesi)
- **Karar:** Korner düğmesi gizli, kodu yerinde kalır. Korner isteyen görevlerin yerine eşdeğer ödüllü, oynanabilir görevler gelir.
- **Kabul ölçütleri:**
  - Tamamlanmış görevler, alınmış ödüller ve sayaçlar korunur.
  - Geçiş kaç kez çalışırsa çalışsın sonuç aynıdır.
  - Çift ödül veya ilerleme kaybı olmaz.
- **Gerekçe:** Menüde olmayan bir mod görev olarak verilirse oyuncu onu bitiremez.

## K-005 — Önce hatalar, sonra görsellik

- **Durum:** Kabul (ChatGPT incelemesi)
- **Karar:** P0 kapanış kapısı geçilmeden yeni grafik veya mod eklenmez.
- **Gerekçe:** Yerleşim değişince çizimlerin boyutu da değişir; ters sırada aynı iş iki kez yapılır.

## K-006 — Reklam, takip ve gerçek para eklenmez

- **Durum:** Kabul (#1'deki görev tanımı, ChatGPT incelemesi)
- **Karar:** SDK, reklam, takip ve gerçek para eklenmez. Başvuru ürün sahibinin ve ailesinin onayına bağlıdır.

## K-007 — Gol oranı hedefleri

- **Durum:** Kabul, başlangıç hedefi olarak (ChatGPT incelemesi)
- **Karar:** Normal zorlukta orta %35–50, kenar %55–70, üst köşe %65–80.
- **Kabul ölçütleri:**
  - En avantajlı sabit hedef ve güç birleşimi, tanımlı ve temsilî bir kaleci/zamanlama dağılımında %90'ı aşmaz.
  - Kalenin gerçekten boş kaldığı tek bir ana yapay rastgele kaçırma eklenmez.
  - Sağ ve sol taraf eşit sonuç verir.
  - Sonucu beceri belirler ve oyuncu neden kaçırdığını görebilir.
- **Raporlanacaklar:** Sabit tohumlu simülasyon, güven aralığı, maç ve turnuva kazanma oranları, insan denemeleri.

## K-008 — Eski dosyaların temizliği

- **Durum:** Kabul, PR-13'te (ChatGPT incelemesi)
- **Karar:** Yalnızca gerçekten kullanılmayan dosyalar silinir.
- **Kabul ölçütleri:** Önce otomatik testler ve referans/bağımlılık taraması yapılır. `chatgpt-app`, paketleme ve yayın giriş noktaları ayrıca doğrulanır. Temizlik ayrı PR'dır ve geri alma planı vardır.

## K-009 — Dil seçimi

- **Durum:** Kabul (ChatGPT incelemesi)
- **Karar:** Desteklenen cihaz veya tarayıcı dili kendiliğinden seçilir (tr → Türkçe, en → İngilizce). Desteklenmeyen dilde oyun İngilizce açılır.
- **Kabul ölçütleri:**
  - Elle yapılan seçim kalıcıdır ve otomatik seçimin önüne geçer.
  - Değişen metinler, tuval yazıları, erişilebilirlik etiketleri, görevler ve spiker seçilen dildedir.
  - Uygun ses yoksa spiker yanlış dilde konuşmaz, susar.
- **Açık nokta:** `locale.js` bugün İspanyolca, Almanca ve Fransızcayı kısmen çeviriyor. Bu dillerin PR-10'da tamamlanması mı, tamamlanana kadar İngilizce açılması mı gerektiği incelemede belirtilmedi. Önerim ikincisi.

## K-010 — Öncelik değişiklikleri

- **Durum:** Kabul (ChatGPT incelemesi)
- **Karar:** Kayıt kaybı riski P1-15'ten P0-5'e alındı. Çeviri (P0-4) temel hata aşamasına taşındı. P0 kapanış kapısı PR-1, PR-2, PR-6, PR-5, PR-9 ve PR-10'dan oluşur.
- **Benim sıralamam:** İnceleme son ikisinin sırasını belirtmedi. Dil seçimi de kaydedileceği için kayıt güvenliğini (PR-9) öne aldım.

## K-011 — Kutular yerine şeffaf ödüller

- **Durum:** Değerlendirilecek (ChatGPT incelemesi)
- **Karar:** Kutuların yerine ne kazanılacağını baştan gösteren koleksiyon ödülleri ayrı bir tasarım issue'sunda değerlendirilir. Mevcut kutu ürünleri kayıtta korunur.

## K-012 — Yayın kapısı

- **Durum:** Kabul (ChatGPT incelemesi)
- **Karar:** Gerçek cihaz, Safari, Firefox, Poki Inspector ve güncel resmî gereksinim kontrolleri yapılmadan başvuru hazır sayılmaz. Liste `ROADMAP.md` içindedir.
