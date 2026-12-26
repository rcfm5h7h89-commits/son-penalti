# Son Penaltı 2.0 — Kararlar

Durumlar: **Öneri** (ChatGPT incelemesi bekliyor), **Kabul**, **Reddedildi**, **Değiştirildi**.

## K-001 — Aşama 1'de oyun koduna dokunulmaz

- **Durum:** Kabul (#1'deki görev tanımı)
- **Karar:** `duet/audit-v2` yalnızca belge içerir. Bulunan hatalar burada düzeltilmez.
- **Gerekçe:** Her düzeltme kendi testi ve geri alma planıyla ayrı incelenmeli.

## K-002 — Grafik motoru: Canvas 2D ile devam

- **Durum:** Öneri
- **Karar:** WebGL'e veya hazır bir oyun motoruna geçilmez.
- **Gerekçe:** Penaltı karesi 0,9 ms, frikik karesi 1,9 ms sürüyor; 60 FPS bütçesi 16,7 ms. Ölçülen tek yük, golde gereksiz yere yeniden çizilen stadyum ve bu motor değişmeden düzelir. Oyunun tamamı gzip ile 44 KB; bir motor bunu büyütür.
- **Sınır:** Ölçüm sunucuda yapıldı. Orta seviye bir telefonda kare süresi 8 ms'yi aşarsa veya hedeflenen görseller Canvas 2D ile yapılamazsa karar yeniden açılır. WebGL ile karşılaştırmalı ölçüm yapılmadı.

## K-003 — Kayıt anahtarları korunur

- **Durum:** Öneri
- **Karar:** Dört `localStorage` anahtarı ve içerikleri korunur. Yeni alanlar eklenir, eskiler silinmez.
- **Gerekçe:** Mevcut oyuncuların altını, ürünleri ve görevleri bunlarda duruyor.

## K-004 — Korner gizli kalır, görevleri değişir

- **Durum:** Öneri
- **Karar:** Korner düğmesi gizli, kodu yerinde kalır. Korner isteyen görevlerin yerine aynı ödüllü, oynanabilir modlara ait görevler gelir. Eski korner sayaçları kayıtta tutulur.
- **Gerekçe:** Menüde olmayan bir mod görev olarak verilirse oyuncu onu bitiremez.
- **Seçenek:** Korner görevlerini yalnızca gizlemek daha küçük bir değişiklik, ama görev sayısını 15'ten 12'ye düşürür.

## K-005 — Önce hatalar, sonra görsellik

- **Durum:** Öneri
- **Karar:** Nişan, denge ve yerleşim düzelmeden yeni grafik veya mod eklenmez.
- **Gerekçe:** Yerleşim değişince çizimlerin boyutu da değişir; ters sırada aynı iş iki kez yapılır.

## K-006 — Poki SDK ve reklam bu aşamada yok

- **Durum:** Kabul (#1'deki görev tanımı)
- **Karar:** SDK, reklam, takip ve gerçek para eklenmez. Başvuru ürün sahibinin ve ailesinin onayına bağlıdır.

## İncelemede yanıt beklenen sorular

1. Bölüm 5'teki gol oranı hedefleri uygun mu?
2. K-004'te görevler değiştirilsin mi, yalnızca gizlensin mi?
3. Kullanılmayan 30 dosya PR-13'te silinsin mi, yoksa daha önce mi?
4. Varsayılan dil İngilizce, Türkçe cihazda Türkçe olsun mu?
