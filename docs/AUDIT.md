# Son Penaltı 2.0 — Aşama 1 denetimi

- **İncelenen sürüm:** `main`, `2d97b9f`
- **Tarih:** 26 Aralık 2026
- **İlgili görev:** #1
- **Kapsam:** Yalnızca inceleme. Bu dalda oyun kodu değişmedi.
- **Durum:** ChatGPT'nin 26 Aralık tarihli iki incelemesine göre güncellendi (`DECISIONS.md`)

## 1. Özet

Oyun açılıyor ve menüdeki bütün modlar baştan sona oynanıyor. Yayından önce kapanması gereken beş P0 sorunu var:

1. **Nişan parmağın altına gelmiyor.** Ana oyunda ve maçta dokunulan nokta ile nişan işareti farklı yerlerde çıkıyor.
2. **Köşeye atılan şut kesin gol oluyor.** Maçta varsayılan güçle köşeye atılan şut hiç kurtarılmıyor, bu yüzden maç ve turnuva kaybedilmiyor.
3. **Oyun Poki'nin çerçevesine sığmıyor.** 1031 px genişlikte sahanın altı ekran dışında kalıyor ve sayfa kayıyor.
4. **Türkçe dışındaki oyuncu yarı Türkçe bir oyun görüyor.** İngilizcede görünen 145 metnin 65'i Türkçe kalıyor.
5. **Kayıtlı ilerleme kaybolabilir.** Bozuk bir kayıt bütün ilerlemeyi sıfırlıyor, tanınmayan ürünler ise ilk kayıtta siliniyor.

Çizim, sunucu ölçümünde hızlı: bir kare ekran kartı olmadan yaklaşık 1–2 ms sürüyor. Bu, gerçek cihazdaki FPS'in kanıtı değildir. Canvas 2D ile devam kararı bu yüzden geçicidir (`DECISIONS.md`, K-002).

## 2. Nasıl test edildi

| Yöntem | Ne yapıldı |
|---|---|
| Kod okuma | Yüklenen dosyaların tamamı okundu: `index.html`, `style.css`, `game-missions-v33.js`, `locale.js`. |
| Bulut tarayıcı | Yayındaki GitHub Pages sürümü 1440, 1031×600 ve 500×900 boyutlarında açıldı. Penaltı, frikik, maç, görevler ve dükkân denendi. Tarayıcının dili İngilizceydi. |
| Simülasyon | Oyun kodu değiştirilmeden Node.js 22 içinde jsdom ve `@napi-rs/canvas` ile çalıştırıldı. 18 işlev kontrolü, on binlerce şut ve çizim süresi ölçümü yapıldı. |
| Poki belgeleri | Resmî gereksinim, kalite ve SDK sayfaları okundu (bölüm 8). |

### Test edilmeyenler

Aşağıdakiler hakkında bu raporda kesin bir iddia yoktur:

- Gerçek telefon ve tablet, gerçek dokunmatik ekran, Safari ve Firefox.
- 500 px'ten dar ekranlar ile 640×360 ve 836×470 boyutları. Tarayıcı aracı en az 500×600'e izin veriyor; bu boyutlar için yazılanlar CSS'ten hesaplandı.
- Gerçek FPS, ekran kartı yükü, pil ve ısınma.
- Spiker sesi. Yalnızca kodu okundu.
- Turnuva, kutu ve ürün satın alma gerçek tarayıcıda oynanmadı; simülasyonda çalıştırıldı.
- Poki Inspector ve SDK. Depoda SDK yok.
- WebGL ile karşılaştırmalı ölçüm.

## 3. Oyunun yapısı

### Giriş noktaları

`index.html` üç dosya yüklüyor. Dışarıya hiçbir istek yok.

| Dosya | Boyut | gzip |
|---|---:|---:|
| `index.html` | 9,5 KB | 2,8 KB |
| `style.css` | 27,9 KB | 7,2 KB |
| `game-missions-v33.js` | 110,2 KB | 30,6 KB |
| `locale.js` | 8,6 KB | 3,5 KB |
| **Toplam** | **156 KB** | **44 KB** |

Kökteki diğer 30 JS dosyası (1,49 MB) hiçbir yerden yüklenmiyor. `game.js` yalnızca `chatgpt-app/server.mjs` tarafından okunuyor.

### Modlar

| Mod | Giriş | Ödül | Durum |
|---|---|---|---|
| Penaltı | Ana ekran | 5 şutta 3+ gol: 10 altın | Çalışıyor |
| Maç | `openMatch` | Galibiyet 30, beraberlik 10 altın | Çalışıyor, dengesi bozuk (P0-2) |
| Turnuva | `openTournament` | Şampiyonluk 100 altın | Çalışıyor, dengesi bozuk (P0-2) |
| Frikik | `openFree` | Altın yok, yalnızca görev sayacı | Çalışıyor |
| Görevler | `openMissions` | 10–150 altın | Çalışıyor, 3 görev bitirilemiyor (P1-1) |
| Dükkân ve kutular | `openShop` | — | Çalışıyor |
| Korner | `openCorner` | 5 şutta 4+ gol: 20 altın | Menüde gizli, kodu duruyor. Gizli kalacak. |

### Kayıt sistemi (`localStorage`)

| Anahtar | İçerik |
|---|---|
| `son-penalti-ekipman` | Altın, ürünler, seçili ürünler, görev sayaçları ve görev yuvaları (JSON) |
| `son-penalti-altin` | Eski sürümün altını; ilk açılışta içeri aktarılıyor |
| `son-penalti-rekor` | En iyi seri (0–5) |
| `son-penalti-spiker` | Spiker açık/kapalı |

Okuma ve yazmalar `try/catch` içinde. Depolama engelliyken oyun çökmüyor ve altın oturum boyunca tutuluyor; bu Poki'nin gizli sekme şartını karşılıyor. **Bu dört anahtar ve içindeki veriler korunmalıdır.**

## 4. Sorunlar

- **P0:** Oyunun temelini bozuyor veya Poki başvurusunu engelliyor.
- **P1:** Oyuncunun fark edeceği hata veya belirgin eksik.
- **P2:** Bakım, küçük tutarsızlık veya cila.

Kod satırları aksi yazılmadıkça `game-missions-v33.js` içindir.

### P0

#### P0-1 — Dokunulan yer ile nişan aynı yerde değil

- **Yer:** `pointOnField` (1187), `matchPoint` (927); `index.html` 33–34, `style.css` 67 ve 77.
- **Neden:** Ana sahada tuval `object-fit:contain` ile küçültülüp ortalanıyor, ama hesap `Math.max` kullanarak görüntünün kutuyu doldurduğunu varsayıyor. Maçta ise kenar boşlukları hiç hesaba katılmıyor.
- **Görülen:** 1440 px'te işaretçi (710, 262) noktasındayken nişan yaklaşık (687, 279) noktasında çıktı. 848×440 kutuda sağ üst köşeye (594, 116) dokunmak (564, 139) sonucunu veriyor. Maçta 1031×600'de yatay sapma yaklaşık 15 px.
- **Kabul:** Test edilen her boyutta fark en fazla 2 px.

#### P0-2 — Köşeye atılan şut kesin gol

- **Yer:** `makeShot` (1052), `fireMatch` (861).
- **Neden:** Kaleci en fazla `147 − güç×0,72` px uzanabiliyor. Maçta hep ortadan başladığı için köşeye yetişemiyor. Güçlü şutun isabet kaybı gibi bir bedeli de yok.
- **Ölçülen (20.000 şut/hücre):** Maçta varsayılan %68 güçle, köşeye yakın denenen altı noktanın hepsinde (x = 250, 260 ve 560–575; y = 195) şut üç turda da **%100 gol**. Robotun gol olasılığı ise %62.
- **Sonuç:** Oyuncu her penaltıyı atabildiği için maç kaybedilmiyor. Turnuvadaki 100 altın risksiz kazanılıyor ve dükkân ekonomisi anlamını yitiriyor.
- **Ana oyunda:** Kaleci köşenin tersine kaydığında aynı şey oluyor. %93 güçle doğru anı bekleyen oyuncu 60.000 simüle seride her zaman 5/5 yaptı.
- **Maç sonucuna etkisi** (200.000 maç, güç %68, kurtarış yönü rastgele; %95 güven payı en fazla ±0,3 puan):

| Hep aynı noktaya atan oyuncu | Galibiyet | Beraberlik | Mağlubiyet | Turnuva şampiyonluğu |
|---|---:|---:|---:|---:|
| Orta (410, 195) | %27,9 | %31,5 | %40,6 | %6,8 |
| Kenar (530, 200) | %12,5 | %24,3 | %63,3 | %0,4 |
| Köşe (565, 195) | %75,8 | %24,2 | %0,0 | %100 |

- **Sonradan bulunan iki şerit (PR-1 testleri):** Kaleci y=163–239 dışına uzanamadığı için topun vardığı y=126–130 ve y=272–279 şeritlerinde, denenen beş sütun ve altı güçte gol oranı %100. Komşu satırlarda (131 ve 271) %90'ın altında. Kalenin üstüne nişan alıp %25 güçle atılan şut da üst şeride düşüyor; örnek nişan (242, 64).
- **Frikikte de var (PR-5 ölçümü):** %93 ve %100 güçle köşelere atılan frikik hep gol; varsayılan %68 güçte aynı köşeler %73–75.
- **Kabul:** Bölüm 5'teki hedefler ve K-007 ölçütleri. En avantajlı sabit hedef ve güç birleşimi, tanımlı kaleci ve zamanlama dağılımında %90'ı aşmıyor. Kalenin gerçekten boş kaldığı tek bir an için yapay rastgele kaçırma eklenmiyor.

#### P0-3 — Ekran çerçeveye sığmıyor

- **Yer:** `index.html` 33 (satır içi `!important` boyutlar), `style.css` 740 px kuralları.
- **Görülen:** 1031×600'de sahanın altı ve top ekran dışında kaldı, sayfada kaydırma çubuğu çıktı. 500×900'de sayfa 918 px uzunluğunda. Saha her iki yanda boş şeritlerle çiziliyor.
- **Hesaplanan, test edilmedi:** 836×470 ve 640×360'ta denetimler ekranın altına düşer.
- **Poki:** Oyun 16:9 oranında 640×360, 836×470 ve 1031×580 boyutlarına ölçeklenmeli, mobilde ekranı doldurmalı ve ana sayfayı kaydırmamalı.
- **Kabul:** Bu üç boyutta ve 360×640, 390×844, 844×390'da kaydırma yok; top, kale ve şut düğmesi aynı anda görünüyor.

#### P0-4 — Çeviri eksik

- **Yer:** `locale.js`; sözlük tam metin eşleştiriyor.
- **Görülen:** İngilizcede görünen 145 metnin 65'i Türkçe. Frikik, Turnuva, Görevler, Stadyum, Kutular, spiker düğmesi ve görevlerin tamamı bunlara dahil. "Maç" sözlükte olduğu hâlde düğmedeki metin "🤖 Maç" olduğu için çevrilmiyor. Rakip adı skorda "Lightning", durum yazısında "Şimşek" oluyor.
- **Ayrıca:** Tuvale çizilen yazılar (ör. "KRİTİK SON ŞUT") ve spiker her dilde Türkçe.
- **Kabul:** K-009'daki dil kuralları uygulanıyor. İngilizcede Türkçe metin sayısı 0 (oyunun adı hariç); eksik anahtar testte hata veriyor.
- **Çözüm:** Yol haritası PR-10, K-018. Aynı iş P2-8'i de kapatıyor.

#### P0-5 — Kayıtlı ilerleme kaybolabilir

- **Yer:** `readProfile` (543), `updateProfile` (564).
- **Neden:** Kayıtta sürüm numarası ve yedek yok. Okuma sırasında tanınmayan ürün ve alanlar atılıyor, ilk yazmada kalıcı olarak siliniyor.
- **Görülen (test):** Bozuk JSON ile açılan oyunda altın 0'dan başlıyor. Kayda eklenen örnek ürün ve alan, ilk altın değişiminde silindi.
- **Risk:** Eski bir sürüme geri dönüldüğünde yeni sürümde kazanılan ürünler silinebilir.
- **Kabul:** Sürümlü kayıt ve yedek anahtar var; tanınmayan alanlar korunuyor; eski kayıtların hepsi kayıpsız açılıyor. Bozuk kayıtta K-013 geçerli: ham veri saklanıyor, geçerli yedek varsa ondan dönülüyor, yoksa oyun güvenli başlangıçla açılıyor.
- **Not:** İlk sürümde P1-15 idi. Veri kaybı riski nedeniyle ChatGPT incelemesinde P0'a alındı.
- **Çözüm:** Yol haritası PR-9, K-017. Ölçümler `tests/kayit.test.js` içindedir.

### P1

| No | Sorun | Yer | Kanıt | Kabul kriteri |
|---|---|---|---|---|
| P1-1 | Korner gizli, ama 3 görev korner golü istiyor. Biten görevlerin yerine gelen yeni görevler de korner olabiliyor ve o yuva kalıcı olarak kilitleniyor. | 1739, 1755 civarı | Test ve ekran | K-004 kuralları: menüde olmayan mod için görev üretilmiyor; sayaç ve ödül kaybı ya da çift ödül yok. |
| P1-2 | Frikik iki ayrı saat kullanıyor: başlangıç `performance.now()`, ilerleme `requestAnimationFrame` damgası. Bulut tarayıcıda durum yazısı "%-493" gösterdi ve top bir süre yerinde kaldı. Gerçek cihazda bu kadar fark çıkıp çıkmadığı bilinmiyor. | 1398, 1402 | Ekran | İlerleme her zaman 0–100 arasında; tek saat kullanılıyor. |
| P1-3 | Direkten dönen top direğe varmadan sekiyor. Sol direkte sekme x=266'da, direk x=226'da. | 1157 | Test | Sekme direğin en fazla 5 px yakınında. |
| P1-4 | Robot topu dışarı attığında oyuncu doğru köşeyi seçmişse "Kurtardın!" yazabiliyor. | 886 | Test | Sonuç yazısı topun gittiği yerle aynı. |
| P1-5 | Görevler veya Turnuva penceresi açıkken ok tuşları arkadaki nişanı değiştiriyor. | 1228 | Test | Herhangi bir pencere açıkken arka plan girdi almıyor. |
| P1-6 | Görevler penceresi en altından açılıyor; odak "Kapat" düğmesinde olduğu için ilk görevler görünmüyor. | 1743, 1769 | Ekran | Pencere ilk görevden başlıyor. |
| P1-7 | Turnuva penceresi kapanınca ilerleme sorulmadan siliniyor. | 917 | Test | Turnuva devam ettirilebiliyor veya çıkış onay istiyor. |
| P1-8 | Maçta güç ayarı yok; ana ekrandaki kaydırıcının gizli değeri kullanılıyor. | 861 | Kod | Güç maç ekranında görünüyor ve ayarlanıyor. |
| P1-9 | Maçta spiker sonucu top kaleye varmadan söylüyor. | 861, 886 | Kod | Sonuç sesi topun varışından sonra. |
| P1-10 | Her golde stadyum baştan çiziliyor: 9.288 çizim çağrısı, sunucuda yaklaşık 15 ms. Yavaş telefonda takılma bekliyorum, ama ölçmedim. | 198, 564 | Ölçüm | Stadyum yalnızca seçim değişince çiziliyor. |
| P1-11 | Her şut iki tık istiyor ve her seferinde nişan ile güç sıfırlanıyor. | 1037 | Ekran | Sonraki şut kendiliğinden hazırlanıyor, güç korunuyor. |
| P1-12 | Vuruş, ağ, düdük ve tribün sesi yok. Tek ses, kapalı gelen tarayıcı spikeri. | 1472 | Kod | Temel sesler ve tek bir ses düğmesi var. |
| P1-13 | Penaltıda oyuncu görünmüyor, ağ gole tepki vermiyor, top gelişte olduğu yerde donuyor. | `draw` | Ekran | Koşu, vuruş, ağ dalgalanması ve topun düşüşü var. |
| P1-14 | Tuval 820×510 sabit; büyük veya yoğun ekranda bulanık büyütülüyor. | `index.html` 34 | Kod, ekran | Çözünürlük ekrana göre seçiliyor (en fazla 2×). |

### P2

| No | Sorun | Yer |
|---|---|---|
| P2-1 | 30 kullanılmayan JS dosyası (1,49 MB) hangi kodun canlı olduğunu gizliyor. | Kök klasör |
| P2-2 | `style.css` içinde 58 `!important` ve aynı 740 px kuralının 18 tekrarı var; yeni kural eklemek önceki düzeltmeyi bozabiliyor. | `style.css` |
| P2-3 | `chatgpt-app/server.mjs` eski `game.js`'i gömüyor, güncel `v33` etiketini ise olduğu gibi bırakıyor. İki sürüm aynı sayfada kalıyor. Çalıştırılarak denenmedi. | `chatgpt-app/server.mjs` |
| P2-4 | Güç %32'den %33'e geçerken top 30 px birden yükseliyor. | 1052 |
| P2-5 | Frikikte sonuç aynı anda hem tuvalde hem üst katmanda yazıyor. | 1410–1432 |
| P2-6 | Frikikte top havadayken güç kaydırıcısı açık; oynatılırsa topun yolu değişiyor. | 1292, 1370 |
| P2-7 | Pencere açıkken arkadaki saha her karede çizilmeye devam ediyor. | 1167 |
| P2-8 | Türkçe dışında her metin değişikliğinde bütün sayfa (811 düğüm) taranıyor; frikikte bu her karede oluyor. | `locale.js` 51 |
| P2-9 | Altı mod düğmesi aynı ağırlıkta; ilk kez oynayan için yönlendirme yok. Maçta skor günlüğü kısa ekranda kesiliyor. | `index.html`, `style.css` |
| P2-10 | Kutular sırayla açılıyor ve şans içermiyor. Yine de "kutu" görünümü Poki incelemesinde soru doğurabilir. | `renderBoxes` |

## 5. Fizik ölçümleri

Penaltı modunda gol oranı; kalecinin yeri rastgele, hücre başına 40.000 şut (%95 güven payı en fazla ±0,5 puan). Bu ilk ölçümde rastgele sayı tohumu sabitlenmedi; PR-1'deki test sabit tohumla çalışacak.

| Hedef | Güç %33 | Güç %68 | Güç %93 | Güç %100 |
|---|---:|---:|---:|---:|
| Orta (varsayılan) | %51 | %48 | %39 | %37 |
| Sol alt | %53 | %63 | %70 | %72 |
| Sağ alt | %57 | %66 | %72 | %74 |
| Sol üst | %53 | %63 | %70 | %0 (direk) |
| Sağ üst | %57 | %66 | %72 | %0 (direk) |

- Varsayılan nişan ve güçle seri ödülünü alma olasılığı %46.
- Kaleci yanlış tahminde sola daha sık atladığı için sağ taraf hep 3–4 puan avantajlı.
- %93 güç köşelerde her zaman en iyi seçim; güç ile isabet arasında bir seçim yok.

**Kabul edilen başlangıç hedefleri (K-007), normal zorluk:** orta %35–50, kenar %55–70, üst köşe %65–80. Sağ ve sol taraf eşit olmalı.

## 6. Performans ölçümleri

4 çekirdekli 2,3 GHz sunucuda, ekran kartı olmadan, 820×510 tuvalde. Telefon sonucu değildir.

| İş | Çizim çağrısı | Orta değer | %95 |
|---|---:|---:|---:|
| Penaltı karesi | 216 | 0,9 ms | 1,0 ms |
| Frikik karesi | 771 | 1,9 ms | 2,0 ms |
| Stadyumu yeniden çizme + kare | 9.288 + 216 | 15,2 ms | 16,0 ms |

60 FPS için kare başına 16,7 ms var. Normal kareler bunun çok altında; tek ani yük, golde stadyumun yeniden çizilmesi (P1-10).

## 7. İşlev kontrolleri

18 kontrolün 10'u geçti, 8'i kaldı.

**Geçenler:** hatasız açılış ve gizli korner; 5 şutluk seri, ödül ve rekor; maç galibiyeti; turnuva şampiyonluğu; turnuvadan elenme; 5 şutluk frikik; dükkân alışverişi ve yeniden açılış; kutu ve kaydı; görev ödülünün bir kez alınması; bozuk kayıtta çökmeme.

**Kalanlar:** P0-1, P1-1, P1-2, P1-3, P1-4, P1-5 (iki pencere için ayrı kontrol) ve P0-5.

Test düzeneği bu PR'da yok. Bu yüzden 10 geçen / 8 kalan sonucu şimdilik yalnızca benim beyanımdır; incelemede bağımsız olarak yeniden çalıştırılmadı. PR-1 aynı sonucu yeniden üretilebilir kodla doğrulamalı.

## 8. Poki uyumluluğu

| Şart | Durum |
|---|---|
| Masaüstü, mobil ve tablet | Kısmen: çalışıyor, ama P0-3 açık |
| 16:9 ölçekleme ve kaydırmasız çerçeve | **Karşılanmıyor** (P0-3) |
| Dış istek olmaması | Karşılanıyor |
| 8 MB altı ilk indirme | Karşılanıyor (156 KB) |
| Gizli sekmede oynanabilme | Simülasyonda karşılanıyor |
| Reklam, takip ve dış bağlantı olmaması | Karşılanıyor |
| Birden çok dil | **Karşılanmıyor** (P0-4) |
| İlk oyuncunun hızlıca oyuna girmesi | Büyük ölçüde: penaltı doğrudan açılıyor, görsel anlatım yok |
| Poki SDK olayları | Yok. Bu aşamada bilerek eklenmedi. |
| Duraklatma ve sesi kapatma | Yok; SDK'dan önce gerekli |
| Küçük resimler | Yok |
| Özgünlük | Kod ve çizimler oyuna ait görünüyor. Ülke formalarının adı ve bayrağı var; federasyon arması yok. |

Kaynaklar: [gereksinimler](https://sdk.poki.com/new-requirements), [kalite ilkeleri](https://sdk.poki.com/poki-quality-guidelines), [kolay erişim rehberi](https://developers.poki.com/guide/easy-access), [SDK belgesi](https://sdk.poki.com/sdk-documentation.html). Sayfaların kayıtlı kopyaları okundu; canlı hâlleri yayın kapısında yeniden kontrol edilecek (K-012).

## 9. Benzer oyunlardan çıkan ilkeler

Poki'deki [Penalty Shooters 2](https://poki.com/en/g/penalty-shooters-2) ve [futbol kategorisi](https://poki.com/en/g/kick-it) sayfaları okundu; oyunlar oynanmadı. Varlık veya kod alınmadı.

- **Tek hareketle şut:** Yön ve güç aynı harekette verilir. Son Penaltı'da kaydırma zaten var; ana kontrol o olmalı, kaydırıcı yardımcı kalmalı.
- **Zamanlama gerilimi:** Fazla güç topu üstten dışarı gönderir. Bizde bu bedel yok (P0-2).
- **Kısa tur, anında yeniden başlama:** Şutlar arasında ek tık olmamalı (P1-11).
- **Kaleci de oyuncunun elinde:** Kurtarış anlık refleksle yapılmalı; bizde yalnızca üç yönlü tahmin var.
- **Kendi kimliğimiz:** "Kritik son şut" anı, Türkçe spiker ve stadyum koleksiyonu oyunu ayıran yönler. Görsel dil bunların üzerine kurulmalı.
