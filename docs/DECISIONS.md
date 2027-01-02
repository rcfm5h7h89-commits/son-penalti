# Son Penaltı 2.0 — Kararlar

Durumlar: **Öneri**, **Kabul**, **Geçici kabul**, **Değerlendirilecek**, **Reddedildi**.

"ChatGPT incelemesi" ifadesi, PR #2 üzerindeki [26 Aralık 2026 tarihli ilk incelemeyi](https://github.com/rcfm5h7h89-commits/son-penalti/pull/2#issuecomment-8091149340) gösterir. [İkinci inceleme](https://github.com/rcfm5h7h89-commits/son-penalti/pull/2#issuecomment-8091240948) belge planını onayladı ve K-009'u kesinleştirdi. Bu onay oyunun veya Poki yayınının onayı değildir.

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
- **Yapılan (PR-13):** Kökteki 30 eski betik silindi (1,49 MB); hiçbirine `index.html`, testler, iş akışı veya `chatgpt-app` başvurmuyordu, tek istisna `game.js` idi. `chatgpt-app` artık hangi dosyaların oyun olduğunu `index.html` dosyasından okuyor (`oyun.mjs`), yani sürüm değişince kendiliğinden güncel kalır. `locale-drafts.js` K-009 gereği durur. Kökte başka kullanılmayan betik belirirse `tests/temizlik.test.js` kalır. Uygulama ChatGPT içinde denenmedi, yayımlanmadı.
- **Kabul ölçütleri:** Önce otomatik testler ve referans/bağımlılık taraması yapılır. `chatgpt-app`, paketleme ve yayın giriş noktaları ayrıca doğrulanır. Temizlik ayrı PR'dır ve geri alma planı vardır.

## K-009 — Dil seçimi

- **Durum:** Kabul, kesin karar ([ikinci ChatGPT incelemesi](https://github.com/rcfm5h7h89-commits/son-penalti/pull/2#issuecomment-8091240948))
- **Karar:** PR-10 yalnızca Türkçe ve İngilizceyi eksiksiz tamamlar. Türkçe cihazda oyun Türkçe, diğer bütün dillerde İngilizce açılır. Yarım çeviri gösterilmez.
- **Kabul ölçütleri:**
  - İspanyolca, Almanca, Fransızca ve tamamlanmamış diğer diller, bitene kadar elle seçim listesinde de görünmez.
  - Geçerli bir elle seçim (tr veya en) kalıcıdır ve otomatik seçimin önüne geçer. Eski veya desteklenmeyen bir tercih İngilizceye düşer.
  - Mevcut kısmi sözlükler ve kayıtlar silinmez.
  - Değişen metinler, tuval yazıları, erişilebilirlik etiketleri, görevler ve spiker seçilen dildedir. Uygun ses yoksa spiker susar.
- **PR-10 kabul testi:** tr-TR, en-US, es-ES, de-DE, fr-FR ve bilinmeyen bir dil; elle seçim, yeniden yükleme ve eksik anahtar kontrolü.
- **Diğer diller:** P0 kapısından sonra ayrı bir iştir (PR-14). Bir dil ancak bütün metinleri, tuvali, görevleri, erişilebilirlik etiketleri ve spikeri (uygun ses yoksa sessiz) tamamlanıp test edilince açılır.

## K-010 — Öncelik değişiklikleri

- **Durum:** Kabul (ChatGPT incelemesi)
- **Karar:** Kayıt kaybı riski P1-15'ten P0-5'e alındı. Çeviri (P0-4) temel hata aşamasına taşındı. P0 kapanış kapısı PR-1, PR-2, PR-6, PR-5, PR-9 ve PR-10'dan oluşur.
- **Sıra:** Dil seçimi de kaydedileceği için kayıt güvenliği (PR-9) dilden (PR-10) önce gelir. İkinci incelemede kabul edildi.

## K-011 — Kutular yerine şeffaf ödüller

- **Durum:** Tasarım kabul ([#42 kararı](https://github.com/rcfm5h7h89-commits/son-penalti/issues/42), [#43](https://github.com/rcfm5h7h89-commits/son-penalti/issues/43), yol haritası PR-16). Kod kabulü kendi PR incelemesindedir.
- **Karar:** Dükkândaki bölümün adı "Koleksiyon"dur. Sıradaki ürünün adı, resmi ve fiyatı alımdan önce görünür; alınan ürün, görünen üründür. Altın yetmese de görünür.
- **Değişmeyen:** Fiyatlar (100 ve 200 altın), sıra, sahiplik ve kayıt biçimi. Rastgelelik yoktur. `tests/koleksiyon.test.js` eski kayıtlarda altı alımı önceki sürümün sonucuyla karşılaştırır.
- **Anahtarlar:** Ürün anahtarları `box-` ile başlamayı sürdürür; değişirse oyuncular ürünlerini kaybeder. Bu ad ekranda görünmez.

## K-012 — Yayın kapısı

- **Durum:** Kabul (ChatGPT incelemesi)
- **Karar:** Gerçek cihaz, Safari, Firefox, Poki Inspector ve güncel resmî gereksinim kontrolleri yapılmadan başvuru hazır sayılmaz. Liste `ROADMAP.md` içindedir.

## K-013 — Bozuk kayıtta davranış

- **Durum:** Kabul (ikinci ChatGPT incelemesi)
- **Karar:** Yedek yoksa bozuk verinin kurtarılabileceği varsayılmaz. Bozuk kaydın ham hâli silinmeden saklanır ve oyun güvenli başlangıç değerleriyle açılır.
- **Kabul ölçütleri:** Ham veri sonraki kayıtlarda da durur. Geçerli yedek varsa oyun ondan döner, yoksa oyuncuya kurtarıldığı söylenmez.

## K-014 — Dokunma eşlemesi ve boş alan

> **K-035 ile değişti (31 Aralık 2026):** Kaleye dokunarak nişan kalktı; dokunuş eşlemesi (≤ 2 px) kaydırmaya uygulanır.

- **Durum:** Kabul ([PR #7 incelemesi](https://github.com/rcfm5h7h89-commits/son-penalti/pull/7#issuecomment-8091767422), yol haritası PR-2)
- **Karar:** Ana saha ve maç sahası, ekrandaki noktayı sahaya çevirmek için tek işlev kullanır (`fieldPoint`). Hesap, tuvalin kenarlık ve dolgu içindeki gerçek görüntü alanına dayanır; tuvalin piksel çözünürlüğü ve ekran yoğunluğu hesaba girmez.
- **Boş alan:** Görüntünün dışındaki şeride basmak hiçbir şey yapmaz; nişan değişmez ve şut başlamaz. Sahada başlayan bir sürükleme dışarı taşarsa sürer ve nişan kendi sınırında kalır.
- **Gerekçe:** Eskiden boş şeride basmak nişanı kenara taşıyordu. Sahada başlayan hareketi kesmek ise kaydırarak atılan şutları bozar.
- **PR-6 ile ilişki:** Yerleşim değişse de işlev aynı kalır. Frikik PR-6'da aynı işleve geçti (K-015).

## K-015 — Tek ekrana sığan yerleşim

- **Durum:** Kabul ([PR #9 incelemesi](https://github.com/rcfm5h7h89-commits/son-penalti/pull/9#issuecomment-8093330253), yol haritası PR-6)
- **Karar:** Oyun görünür alanın tamamını kullanır ve sayfa kaymaz. En-boy oranı 11/10 veya üstündeyse saha solda, denetimler sağda; altındaysa saha üstte, denetimler altta durur. Ana oyun, maç, turnuva ve frikik aynı düzeni kullanır.
- **Yer azalınca:** Önce açıklama yazıları gizlenir, sonra saha küçülür. Denetimler ve sonuç satırı ekranda kalır.
- **Kurallar tek yerde:** Boyutla ilgili bütün CSS, `style.css` sonundaki "Yerleşim" bölümündedir. `!important` ile önceki kuralı ezmek yerine o bölüm değiştirilir.
- **Kayan parçalar:** Yalnızca uzun listeler kendi içinde kayar: dükkân ürünleri, görevler ve maç günlüğü.
- **Frikik:** Nişan artık `fieldPoint` ile hesaplanıyor. Boş alana basmak burada da nişanı değiştirmez (K-014).
- **Alt sınır:** Yatayda 300 px, dikeyde 500 px'ten kısa pencerede sayfa kayabilir. Bu kadar küçük alanda denetimler kaybolmaz, kaydırarak erişilir.
- **Ayrılan iş, tuval çözünürlüğü (P1-14):** PR-8'de stadyum önbelleğiyle birlikte yapılır; stadyum bugün her golde baştan çiziliyor (P1-10). Çözünürlüğün üst sınırı K-021'dedir, mantıksal koordinatlar değişmez. DPR ve yeniden boyutlandırma testleri, gerçek cihazda performans ve bellek ölçümü gerekir.
- **Ayrılan iş, küçük ekran kullanımı:** 7d'de yapıldı, kuralları K-028'dedir. P2-9'un yönlendirme kısmı K-029'dadır.

## K-016 — Kaleci ve şut dengesi

> **K-036 ile değişti (31 Aralık 2026):** %68 üstündeki sapma iki katına çıktı (en çok 32 birim) ve kalecinin topu okuması güce bağlandı. Öteki kurallar sürer.

- **Durum:** Geçici kabul ([PR #10 incelemesi](https://github.com/rcfm5h7h89-commits/son-penalti/pull/10#issuecomment-8096505972), yol haritası PR-5). Güç-isabet kuralı ve 46 birimlik salınım ilkece uygun bulundu; insan denemesi yapılana kadar denge kesin değildir.
- **Tek kural seti:** Ana oyun, maç ve frikik aynı `makeShot` hesabını ve `keeperRules` değerlerini kullanır. Oranlar oyundaki işlevlerle ölçülür; değer değişirse `tests/denge.test.js` K-007 hedeflerini yeniden denetler.
- **Kaleci:** Şutu okursa topa uzanır; ne kadar uzanacağı zamanlamasına göre değişir. Okuyamazsa ortada kalır veya eşit olasılıkla sağa ya da sola atlar. Üst köşeye uzanmak daha zordur. Ortadan başlayan kaleci kalenin her noktasına bazen yetişebilir.
- **Güç ile isabet:** Güçlü şutta kalecinin süresi azalır. Bedeli, %68'in üstünde topun nişandan sapabilmesidir; sapma güçle artar, en çok 16 birimdir. %68 ve altında sapma yoktur.
- **Halka, varış alanıdır:** Ana oyunda ve maçta halkanın merkezi ve yarıçapı topun gerçekten gidebileceği alandır (`landingPoint`, `scatterRadius`). %33'ün altında halka nişanın altına, %93'ün üstünde nişanın üstüne kayar. Ana oyundaki küçük artı, oyuncunun bastığı yerde kalır.
- **Beceri korunur:** Halka kalenin içindeyse top dışarı veya direğe gitmez. Kaleci yetişemeyecek kadar uzaktaysa şut her zaman goldür; oraya rastgele kaçırma eklenmedi (K-007).
- **Kalecinin salınımı:** Ana oyunda 67'den 46 birime indi. Kaleci en uçtayken ters köşe artık kesin gol değil, ama doğru anı beklemek hâlâ belirgin kazanç sağlar.
- **Zayıf güç:** %33'ün altında top nişandan her puan için 5 birim aşağı düşer; %32 → %33 arasındaki sıçrama kalktı.
- **Direğin sınırları:** Üst direk yalnızca iki direğin arasında, yan direkler yalnızca kale yüksekliğinde sayılır. Kalenin dışından geçen şut direk değil, dışarıdır. Üç mod da aynı `hitsFrame` işlevini kullanır.
- **Direk:** Top direğe değdikten sonra sahaya seker. Ana oyun, maç ve frikik aynı yolu (`ballPath`) kullanır.
- **Değişmeyenler:** Ödüller, kayıtlar, robotun gol olasılığı, maç ve turnuva kuralları.
- **Açık fark, frikik:** Frikikte düşük güç daha çok sapıyordu ve halka bunu göstermiyordu. K-027 (7c) ikisini ana oyunla ortaklaştırdı.
- **Eksik, yayın kapısı:** K-007'de istenen insan denemeleri yapılmadı; oranlar simülasyondur. Gerçek oyuncu denemesi ve ödül kazanma deneyimi `ROADMAP.md` içindeki yayın kapısında zorunludur.

## K-017 — Sürümlü ve yedekli kayıt

- **Durum:** Kabul ([PR #12 üçüncü incelemesi](https://github.com/rcfm5h7h89-commits/son-penalti/pull/12#issuecomment-8097329422), yol haritası PR-9). Beş arşiv sınırı ve yedekten sessiz dönüş de kabul edildi.
- **Anahtarlar:** Ana kayıt aynı yerde kalır (`son-penalti-ekipman`); içine `version: 1` eklenir. Yedek `son-penalti-ekipman-yedek`, bozuk kayıtların ham hâli `son-penalti-ekipman-bozuk-1` … `-5` anahtarındadır.
- **Yazma sırası:** Önce ana kayıt, sonra yedek yazılır; her yazma geri okunarak doğrulanır. İkisi de başarılıysa aynı profili taşırlar.
- **Sıra numarası:** Her başarılı yazma, iki kopyadaki en büyük numaranın bir fazlasını alır. Numarası büyük kopya yenidir. Profil önceki hâline birebir dönse bile numara farklı olduğu için eski kopya seçilmez.
- **Kaydın kendi bilgileri ayrı durur:** Ana kayıtta yalnızca `saveRevision` alanı eklenir. Yedek bir zarftır: `{revision, replaces, profile}`. Böylece gelecek bir sürümün aynı adlı alanları silinmez.
- **Numarasız ana kayıt:** Bunu eski bir sürüm yazmıştır. Yedek, tam bu ana kaydın yerine yazıldığını parmak iziyle (`replaces`) gösteriyorsa yedek geçerlidir. Göstermiyorsa ana kayıt daha sonra yazılmıştır ve geçerlidir. Açılışta iki kopya eşitlenir.
- **Sekme kilidi:** Kilit alınamazsa yazma kilitsiz ve bir kez yapılır. Yazma başladıktan sonra hata çıkarsa tekrarlanmaz, yani ödül iki kez verilmez.
- **Tanınmayan veri:** Bilinmeyen ürün, alan, görev yuvası ve daha yüksek sürüm numarası aynen korunur. Tanınmayan bir ürün seçiliyse klasik olana geçilir; ürün listede kalır.
- **Okunamayan kayıt:** Boş metin ve `null` yazısı dahil, nesne olmayan her içerik bozuktur; yalnızca anahtarın hiç olmaması "kayıt yok" demektir. Ham hâli saklanır. Geçerli yedek varsa oyun ondan döner, yoksa başlangıç değerleriyle açılır ve oyuncuya kurtarıldığı söylenmez (K-013).
- **Tek alanı bozuk kayıt:** Yalnızca o alan yedekten, yedek yoksa kendi sağlam öğelerinden tamamlanır. Diğer alanlar ana kayıttan gelir.
- **Kopya alınamazsa:** Bozuk ana kaydın veya bozuk yedeğin üstüne yazılmaz; ilerleme diğer anahtarda sürer.
- **Hiçbir yere yazılamazsa:** Sahanın üstünde "Kayıt yapılamıyor" uyarısı çıkar ve ilerleme oturum boyunca bellekte birikir. İlk başarılı yazmada hepsi kaydedilir ve uyarı kalkar.
- **Eski sürüme dönüş:** PR-9'dan önceki sürüm (`0eced81`) kaydı açar ve bildiği her şeyi korur, ama tanımadığı ürün ve alanları ana kayıttan siler. Yeniden yeni sürüme geçilince bunlar yedekten geri gelir; bilinen alanlarda eski sürümde oynanan ilerleme geçerlidir. `tests/kayit.test.js` bunu eski sürümün gerçek işlevleriyle dener.
- **Yayın kapısı:** Kalıcılık, eşzamanlı sekmeler ve depolama engeli gerçek telefonda ve Poki çerçevesinde yayından önce doğrulanır (`ROADMAP.md`).
- **Sınırlar (kayıpsız geri dönüş garantisi yoktur):**
  - En çok beş farklı bozuk kayıt tutulur: ilk dördü ve en yenisi.
  - Tarayıcı verisi silinirse kayıt da yedek de gider.
  - Yalnızca yedeğe yazılabilmişken eski sürüme dönülürse o sürüm yedeği görmez ve son ana kayıttan sürer; aradaki ilerleme kaybolur.
  - Aynı durumda eski sürüm, ana kaydı numarasız ilk hâline birebir geri getirirse yeni sürüm yedeği seçer; eski sürüm numara yazmadığı için bu ayırt edilemez.
  - Kaydedilemeyen ilerleme sürerken başka bir sekme kayıt yazarsa o sekmenin kaydı geçerlidir.

## K-018 — Dil altyapısı

- **Durum:** Kabul ([PR #14 son incelemesi](https://github.com/rcfm5h7h89-commits/son-penalti/pull/14#issuecomment-8098085071), yol haritası PR-10). Dil kuralları K-009'dadır.
- **Oyunun adı:** İngilizcede de "Son Penaltı" kalır.
- **Tek yol:** Oyun kodu metni Türkçe yazar ve `tr()` veya `setText()` ile gösterir. Türkçe metin aynı zamanda çevirinin anahtarıdır. Tuval yazıları, etiketler, ürün adları ve spiker de bu yoldan geçer.
- **Eksik çeviri:** Koddaki bir metnin İngilizcesi yoksa, çeviri artık kullanılmıyorsa veya bir ekranda Türkçe kalırsa `tests/dil.test.js` kalır.
- **Sayfa taraması yok (P2-8):** Eski yöntem her metin değişikliğinde bütün sayfayı tarıyordu. Artık sabit metinler açılışta bir kez, diğerleri yazılırken çevrilir.
- **Dil düğmesi:** Ana ekrandadır ve seçili dilin kısaltmasını yazar. Basınca, eksiksiz dilleri kendi adlarıyla sıralayan küçük bir pencere açılır ([#40 kararı](https://github.com/rcfm5h7h89-commits/son-penalti/issues/40), PR-14; iki dilliyken düğme doğrudan ötekine geçiyordu). Oyun yeniden yüklenmez; seri, altın ve seçimler kalır.
- **Cihaz dili (#40):** Elle seçim yoksa ve cihazın dili eksiksizse oyun o dilde, değilse İngilizce açılır. Elle seçim her zaman öndedir.
- **Dil dosyası (PR-14):** Türkçe ve İngilizce dışındaki her dil kendi dosyasındadır (`locale-es.js`, `locale-de.js`, `locale-fr.js`) ve tek başına geri alınabilir. Sözlükler aynı anahtarları aynı sırayla taşır; bir dilde tek metin eksik kalırsa `tests/dil.test.js` kalır.
- **Kayıt:** Elle seçim kendi anahtarında durur (`son-penalti-dil`). Böylece bozuk bir ilerleme kaydı dil seçimini etkilemez. Desteklenmeyen eski bir değer İngilizce açar ve oyuncu yeni bir seçim yapana kadar silinmez.
- **Spiker:** Oyunun dilinde ses yoksa veya tarayıcı ses listesini henüz bildirmediyse susar; yanlış dildeki varsayılan ses kullanılmaz. Ses sonradan gelirse yalnızca sonraki anonslar söylenir. Dil değişince süren anons kesilir.
- **Kayıt ve denge ile birlikte:** Kayıt uyarısı ve her modun şut sonuçları iki dilde sınanır. Dil, şut havadayken veya kayıt sekme kilidini beklerken değişse de sonuç aynı kalır ve ödül bir kez yazılır (`tests/birlesik.test.js`).
- **Bitmemiş diller:** Kısmi sözlükler `locale-drafts.js` dosyasında durur, oyun bu dosyayı yüklemez. İspanyolca PR-14a'da, Almanca PR-14b'de, Fransızca PR-14c'de baştan ve eksiksiz yazıldı; eski taslakları dosyada değişmeden kalır.
- **Yayın kapısı:** Gerçek cihazda ses, ana dili İngilizce olan birinin metin kontrolü ve gerçek telefon denemesi `ROADMAP.md` içindeki yayın kapısındadır.

## K-019 — Pencere, klavye ve sonuç yazısı

- **Durum:** Kabul ([kesin onay](https://github.com/rcfm5h7h89-commits/son-penalti/pull/16#issuecomment-8099946171), PR #16 ile ana sürümde).
- **Yayın kapısı:** Frikik sonucunun okunuşu gerçek ekran okuyucuda denenir (`ROADMAP.md`).
- **Klavye:** Herhangi bir pencere açıkken ok tuşları ve boşluk arkadaki oyuna ulaşmaz. Kural pencere adlarına bağlı değildir; yeni bir pencere eklenince de geçerlidir.
- **Görevler:** Pencere ilk görevden açılır. Başlık ve "Kapat" düğmesi hep ekrandadır, yalnızca liste kayar. Odak listede başlar; ödül alınınca liste yenilenir, odak yine listede kalır.
- **Sonuç yazısı:** Yazı, skor ve spiker topun gittiği yerle aynıdır. Robotun dışarı giden şutunda kurtarış yazmaz. Maçta direkten dönen şut, ana oyundaki gibi "Direkten döndü!" olur.
- **Frikik sonucu:** Yalnızca sahanın üstündeki kutuda yazar. Bu kutu ekrana göre boyutlanır ve ekran okuyucuya da ulaşır; tuvaldeki ikinci yazı kalktı.
- **Frikik gücü:** Her şut kendi gücünü taşır. Kaydırıcı top havadayken de açık kalır, ama yalnızca sonraki şutu etkiler.
- **Değişmeyenler:** Gol olasılıkları, zar sırası, ödüller ve kayıt.

## K-020 — Korner görevlerinin dönüşümü

- **Durum:** Kabul ([PR #18 incelemesi](https://github.com/rcfm5h7h89-commits/son-penalti/pull/18#issuecomment-8099216027), yol haritası PR-4). Ölçütler K-004'tedir.
- **Karşılık:** Korner görevi, ödülü aynı kalan bir "maç kazan" görevine döner. Hedef, ödülün yedide biridir (aşağı yuvarlanır, en az 1). İlk üç görev böylece 2, 5 ve 8 galibiyet olur; ödüller 15, 35 ve 60 altın kalır ve var olan 3 ve 10 galibiyetlik görevlerle çakışmaz.
- **Neden frikik değil:** Aynı sayıda frikik golü isteyen görevler zaten var. Oyuncu aynı işi iki kez görür ve iki ödül alırdı.
- **Yarım kalan ilerleme:** Atılmış korner golleri hedefi aynı oranda azaltır; kalan hedef yukarı yuvarlanır.
- **Bitmiş ama alınmamış görev (K-004'ün tek istisnası):** Yalnızca ödülü alınabilsin diye korner adıyla görünür. Ödül alınınca yerine oynanabilir bir görev gelir.
- **Kimlikler değişmez:** İlk görevler `corner-10`, `corner-30`, `corner-50` kimliğiyle kalır. Eskiden alınmış ödül yeniden alınamaz; eski sürüme dönülürse orada da alınmış görünür.
- **Kayıt:** Ayrı bir geçiş adımı yoktur. Dönüşüm okurken hesaplanır, ilk yazmada kalıcı olur. Korner sayacı silinmez.
- **İlk görevler geçmişi sayar:** Diğer ilk görevler gibi bu üçü de eski galibiyetleri sayar. Çok galibiyeti olan oyuncuda hemen bitmiş görünebilir ve bir defalığına en çok 110 altın verir; aynı kimlikle yeniden alınamaz (`tests/gorev.test.js`). Kayıtta duran, sonradan gelmiş korner görevleri ise dönüştükleri andan sonra sayar.
- **Korner menüye dönerse:** `playableMission` ve görev sırasındaki kural kaldırılır; bu ayrı bir karardır.
- **İnsan denemesi:** 2, 5 ve 8 galibiyetin ne kadar sürdüğü gerçek oyuncularla değerlendirilir (`ROADMAP.md`).

## K-021 — Çizim maliyeti ve çözünürlük

- **Durum:** Geçici kabul ([PR #20 incelemesi](https://github.com/rcfm5h7h89-commits/son-penalti/pull/20#issuecomment-8099226530), sınır için [son karar](https://github.com/rcfm5h7h89-commits/son-penalti/pull/20#issuecomment-8100840590), yol haritası PR-8). Performans kabulü, gerçek telefon ölçümüne kadar geçicidir.
- **Stadyum:** Yalnızca seçilen stadyum değişince veya daha yüksek çözünürlük gerekince çizilir. Gol, altın ve alışveriş onu yeniden çizmez.
- **Pencere açıkken:** Arkadaki sahanın sürekli çizimi sıfırdır. Şutun hesabı ve ödülü sürer; pencere kapanınca ilk kare günceldir.
- **Tek istisna:** Pencere açıkken ekran döner veya boyut değişirse arkadaki tuval bir kez yeniden çizilir. Boyutu değişen tuval silinir; çizilmezse arkada boş alan görünürdü.
- **Pencere açılırken:** Maç ve frikik sahası açılış anında doğru çözünürlüğe geçer. Boyut gözlemcisi olmayan tarayıcıda da böyledir.
- **Çözünürlük:** Tuval, ekranda kapladığı alana ve ekran yoğunluğuna uyar. En az 820×510, en çok 1,5 katıdır (1230×765). Onda birlik adımlarla değişir.
- **Koordinatlar aynı:** Oyun ve bütün çizimler 820×510 koordinatlarıyla sürer. Nişan, fizik ve sonuçlar çözünürlükten etkilenmez.
- **Stadyum görüntüsü:** O ana kadar gereken en yüksek çözünürlükte bir kez tutulur ve üç sahada da kullanılır.
- **Neden 1,5×:** Akıcılık, küçük netlik kaybından önceliklidir. Yatay telefonda WebKit'in penaltı karesi p95'i 2×'te 32 ms, 1,5×'te 19 ms çıktı. Dik telefonda görüntü iki sınırda da aynıdır.
- **Bedel:** 1,5× tuvalde 2,25 kat piksel boyanır; yatayda ve büyük ekranda 2×'ten biraz daha az nettir. Ekran kartı olmayan sunucuda kare süresi uzar (`npm run rapor`); telefonda ne olduğu ölçülmedi.
- **Sınır karşılaştırması (sunucu, ekran kartı yok):** Chromium ve Firefox'ta üç sınırda da penaltı karesi p95 en çok 3 ms. WebKit'te 1× 8–10 ms, 1,5× 13–21 ms, 2× telefon yatayda 23–32 ms. Eski çözünürlük bile 8 ms bütçesinin sınırında, 1,5× onu aşıyor. Ekran çevirince WebKit'te yarım saniyeye varan ara üç sınırda da var; ayrı izlenir. Telefonun yerine geçmez, ama en büyük belirsizlik iPhone'dadır.
- **Ölçüm:** `npm run cizim` gerçek tarayıcı motorlarında kare, stadyum seçimi ve ekran çevirme sürelerini yazar; tekrarlı boyut değişiminde belleğin büyümediğini denetler. Sunucu sonucudur.
- **Yayın kapısı (zorunlu):** Gerçek bir Android ve iPhone'da çizim p95 en çok 8 ms, 60 FPS, takılma ve bellek ölçülür (K-002, `ROADMAP.md`). 1,5× yetmezse sınır 1×'e iner ve çizim hızlandırılır. 2×'e dönüş, bütçe gerçek cihazda doğrulanırsa ayrı bir karardır.
- **Kapsam dışı:** Menüde gizli korner sahası ve dükkân önizlemeleri eski çözünürlüğünde kaldı.

## K-022 — Spiker

> **K-038 ile değişti (31 Aralık 2026):** Anonslar parçalı söylenir, yalnızca cihazın kendi sesleri kullanılır, erkek sesler önce gelir, aralarında en doğalı seçilir, sözler `commentary.js` içindedir. Zaman, kesme, izin ve son tarih kuralları sürer.

- **Durum:** Kod kabulü kesin ([PR #23 onayı](https://github.com/rcfm5h7h89-commits/son-penalti/pull/23#issuecomment-8123285589), [#22](https://github.com/rcfm5h7h89-commits/son-penalti/issues/22), yol haritası PR-12). Gerçek ses kabulü geçicidir: yayın kapısında cihazda dinlenerek verilir.
- **Okunuş:** Ses motoruna "Gol!" ve "Goal!" gider. Uzatılmış "GOOOL" yalnızca ekranda kalır. Coşkuyu kısa cümle, hız ve ton verir; ton 0,85–0,95 arasındadır, çünkü daha düşüğü sesi robotlaştırıyor.
- **Tek merkez:** Bütün anonslar `commentary()` üzerinden geçer. Aynı anda en çok bir konuşma olur, hiçbir anons kuyruğa girmez. Yeni şut, yeni sonuç, dil, mod ve kapatma süren anonsu keser, bekleyeni siler. Tek istisna: maçın sonucu, son şutun anonsunu en çok 2,5 saniye bekler. Yeni şut, mod, dil ve kapatma ikisini birden iptal eder.
- **Zaman (P1-9):** Sonuç, top varıp ekranda kesinleşince söylenir. Ana oyunun havadaki şutu başka bir mod açıkken biterse sonucu söylenmez.
- **Android:** `cancel()` ardından gelen konuşma sessizce kaybolabildiği için araya 150 ms girer. Motorda hiç görünmeyen anons bir kez yeniden denenir.
- **Son tarih:** Her olayın mutlak bir son tarihi vardır: 1,5 saniye, maç sonucunda 3 saniye. Yeniden deneme de buna bağlıdır ve süreye konuşmadan hemen önce bakılır. Arka plandaki sekmede geciken zamanlayıcı eski olayı konuşturamaz.
- **iPhone:** Sonuç anonsu dokunmadan sonra geldiği için, konuşma izni şut anında sessiz bir çağrıyla denenir. Çağrı yalnızca motor boşken ve `cancel()` aralığı geçmişken yapılır. İzin, bir konuşma gerçekten başlayınca açılmış sayılır; açılmazsa sonraki şutta yeniden denenir. Gerçek iPhone'da doğrulanmadı, garanti edilmez.
- **Dil:** Metin de ses de seçili dildedir. Cihazın `tr_TR` biçimindeki etiketi motora `tr-TR` olarak gider. Bildirilen ters dilin üç olası kaynağı kapatıldı: yalnızca hedef dili gösteren düğme, kuyrukta kalan eski dil anonsları ve etiketin biçimi. Hangisinin yol açtığı gerçek cihazda doğrulanmadı.
- **Ses seçimi:** Önce kalın, sonra daha doğal adlı ses ("natural", "neural", "Google" gibi) seçilir. Uygun ses yoksa spiker susar (K-018).
- **Oyundan bağımsız:** Cümleler sırayla değişir, oyunun zarını kullanmaz. Spiker açıkken de kapalıyken de fizik, skor, ödül ve kayıt aynıdır.
- **Ses efektleri (P1-12):** Tek ses düğmesiyle birlikte K-023'tedir. PR-12 ancak ikisi de birleşince tamamlanır.
- **Sınır:** Sesin doğallığı cihazdaki ses motoruna bağlıdır. Kaydedilmiş gerçek ses veya dış ses hizmeti ürün sahibinin ayrı kararını ister.
- **Yayın kapısı:** Android, iPhone ve masaüstünde telaffuz, dil ve akış dinlenir (`ROADMAP.md`).

## K-023 — Ses efektleri ve tek ses düğmesi

- **Durum:** Kod kabulü kesin ([PR #25 onayı](https://github.com/rcfm5h7h89-commits/son-penalti/pull/25#issuecomment-8125447992), [#24](https://github.com/rcfm5h7h89-commits/son-penalti/issues/24)). Birleşmesiyle yol haritası PR-12 tamamlandı. Gerçek ses kabulü geçicidir: yayın kapısında cihazda dinlenerek verilir.
- **Özgün ses:** Topa vuruş, kale ağı, düdük, tribün uğultusu, coşku ve iç çekme `sounds.js` içinde hesaplanır. Dış dosya, lisans, indirme, ücretli hizmet yoktur. Aynı kod hep aynı sesi verir ve oyunun zarını kullanmaz.
- **Tek düğme:** "Ses Açık / Ses Kapalı" düğmesi spikeri, efektleri ve tribünü birlikte yönetir. Ana ekranda yazılı, maçta (7b'den beri) ve frikikte dar yer yüzünden simge olarak durur. Kapatınca hepsi o anda susar, ses hattı da durur.
- **Tercih:** Kayıt anahtarı `son-penalti-spiker` aynı kalır; spikeri açmış oyuncuda ses açık gelir, eski sürüme dönülürse tercih kaybolmaz. Yeni oyuncuda ses kapalı başlar (teknik denetleyicinin kararı); gerçek cihaz dinlemesinden sonra yeniden değerlendirilebilir.
- **Tek merkez:** Oyun yalnızca `shotTaken`, `announce`, `playSound` ve `quiet` çağırır. Hangi olayın hangi sesi verdiği tek tablodadır (`eventSounds`).
- **Zaman:** Vuruş dokunma anında, güce göre sertleşerek duyulur. Ağ yalnızca golde ve top varınca. Coşku oyuncunun golünde ve kurtarışında; iç çekme kaçan şutta ve robotun golünde. Kısa düdük maçta, frikikte ve yeni seride; uzun düdük bitişte.
- **Birikme yok:** Uğultu dışında aynı anda en çok altı ses kaynağı vardır. Sınır serttir: yumuşak bitişi (0,08–0,25 sn) süren kaynaklar da sayılır, yer gerekirse önce onlar kesilir. Yeni tribün tepkisi eskisini kısarak bitirir. Mod değişince olay sesleri biter, uğultu sürer.
- **Susma:** Kapatma, sayfanın gizlenmesi ve sayfadan çıkış, kısılması süren kaynaklar dahil her şeyi o anda keser; dönünce eski ses kaldığı yerden sürmez. Geç açılan ses hattı kapalı veya gizli durumda yeniden durdurulur.
- **Gizli sayfada spiker:** Sayfa gizliyken hiçbir konuşma başlamaz: sonuç, maç sonucu, yeniden deneme ve sessiz izin denemesi dahil. Gizliyken kesinleşen olay dönünce söylenmez.
- **Spikerle uyum:** Spiker konuşmaya başlayınca tribün 2,2 saniye kısılır. Süre geçicidir; uzun anonslarla cihazda dinlenerek ayarlanabilir.
- **Tarayıcı izni:** Ses hattı ancak dokunmayla açılır. İzin 250 ms içinde açılmazsa o olayın sesi atlanır, sonradan çalmaz. Web Audio yoksa veya hata verirse oyun sessiz sürer.
- **Hız:** Örnekler ayrı iş parçacığında (Worker) bir kez hazırlanır. Worker yoksa küçük adımlarla ana iş parçacığında hazırlanır; bu yolda zayıf telefonda kısa bir takılma olabilir.
- **Sınır:** iPhone'un sessiz anahtarı efektleri kapatabilir, spikeri kapatmayabilir; cihazda doğrulanmadı. Direk, eldiven ve baraj çarpma sesleri bu PR'da yoktur.
- **Yayın kapısı:** Gerçekçilik, ses düzeyi ve spikerle denge Android, iPhone ve masaüstünde dinlenerek onaylanır. Kod testleri sesin doğru anda çıktığını gösterir, kulağa nasıl geldiğini göstermez.

## K-024 — Aşama 3'ün kalan planı

- **Durum:** Kabul ([#26 kararları](https://github.com/rcfm5h7h89-commits/son-penalti/issues/26))
- **Sıra:** 7a şut akışı → 7b maç ve turnuva → 7c frikik dengesi → 7d yönlendirme ve küçük ekran → PR-11 animasyon → PR-13 temizlik → PR-14 diller. PR-13 bağımsız dosyalarda yan yana ilerleyebilir. Aynı anda en çok üç PR açıktır; aynı üretim dosyasına dokunan işler sırayla yapılır.
- **Nişan ve güç:** Aynı seri ve modda oyuncunun son seçimi kalır, yeni seri varsayılanla başlar. Maç gücü görünür, erişilebilir ve ana oyundan bağımsız olur; frikik kendi ayarını korur.
- **Turnuva (7b):** Yarım kalan turnuva tur, rakip, skor, sıra, nişan, güç ve kesinleşen sonuçlarla kaldığı yerden sürer. Uçuş sırasında kapanırsa belirlenmiş sonuç bir kez tamamlanır; yeni zar atılmaz, bedava tekrar olmaz. Yeni turnuva ancak bilinçli bir işlemle başlar.
- **Saklama sınırı (7b):** Turnuva yalnızca sayfa açıkken saklanır ve arayüz bunu söyler. K-017 kaydına dokunulmaz. Kalıcı devam ayrı issue ve karardır: sürümlü alan, atomik kayıt ve çok sekme testleri ister.
- **Frikik dengesi (7c):** Önce bugünkü gol, kurtarış, baraj, direk ve dışarı oranları sabit tohumlarla belgelenir. Yeni ortak güç-isabet ilişkisinde genel gol oranı başlangıçtan en çok ±5 puan uzaklaşır (geçici hedef). Hiçbir sabit nişan ve güç, temsilî kaleci dağılımında garanti gol olmaz; K-016'daki açık kale istisnası sürer. Anlamlı sapmada yapay kaçırma eklenmez, ayrı denge kararı istenir.
- **Animasyon (PR-11):** Sonuç, zar ve ses zamanı değişmez; çizim bütçesi korunur.
- **Temizlik (PR-13):** Önce kullanım denetimi ve `chatgpt-app` düzeltmesi yapılır. Silmeden önce bütün giriş noktaları ve CI doğrulanır.
- **Diller (PR-14):** Her dil ayrı PR'dır. Ana dil okuru ve gerçek cihaz doğrulaması yayın kapısındadır.

## K-025 — Şut akışı

> **K-035 ile değişti (31 Aralık 2026):** Şut düğmesi, boşluk ve ok tuşlarıyla şut kalktı. Kendiliğinden sıradaki şut ve bekleme kuralları sürer.

- **Durum:** Kod kabulü kesin ([PR #28 onayı](https://github.com/rcfm5h7h89-commits/son-penalti/pull/28#issuecomment-8126738241), [#27](https://github.com/rcfm5h7h89-commits/son-penalti/issues/27), yol haritası 7a, P1-11). 1,2 saniye ve 300 ms geçici değerlerdir.
- **Otomatik hazırlık:** Ana oyunda sonuç 1,2 saniye göründükten sonra sıradaki şut kendiliğinden hazırlanır. Beşinci şuttan sonra yeni seri ancak oyuncu isterse başlar.
- **Atlama:** Düğme, boşluk tuşu veya sahaya dokunmak beklemeyi atlar ve yalnızca bunu yapar: şut atmaz, nişanı değiştirmez.
- **İstemsiz şut yok:** Şut hazırlandıktan sonraki 300 ms içinde gelen düğme ve boşluk basışı sayılmaz. Beklerken başlayıp şut hazırlandıktan sonra biten uzun basış da top atmaz. Basılı tutulan Enter yinelenmez. 300 ms koruması yalnızca düğme ve boşluk içindir: şut hazırlandıktan sonra sahada başlayan ayrı ve bilinçli kaydırma hemen şut atar.
- **İptal edilen basış:** Yalnızca birincil işaretçi, Enter ve boşluk basış sayılır. Yarıda kesilen, düğmenin dışında bırakılan veya odağı kaybeden basış unutulur; sonraki klavye ya da ekran okuyucu tıklamasını yutmaz.
- **Duraklama:** Süre, oyunun kareleriyle sayılır; ayrı zamanlayıcı yoktur. Pencere açıkken ve sayfa gizliyken durur. Dönüşteki ilk kare de sayılmaz, kalan süre bir kare payıyla aynen sürer. Düşük kare hızında bekleme uzayabilir, kısalmaz. Eski bekleme yeni seriye veya başka moda taşınamaz.
- **Nişan ve güç:** Seri boyunca kalır, yeni seri orta nişan ve %68 güçle başlar (K-024).
- **Değişmeyenler:** Zar sayısı, fizik, skor, ödül ve kayıt. Aynı anda çekilen şutlar otomatik ve elle geçişte aynı sonucu verir.
- **Kapsam dışı:** Maç zaten kendiliğinden ilerler. Frikik ve maç gücü 7b ve 7c'dedir. 1,2 saniyenin rahatlığı gerçek oyuncu denemesinde değerlendirilir.

## K-026 — Maç gücü ve turnuvaya devam

> **K-035 ile değişti (31 Aralık 2026):** Güç ayarı çubuğu ve yön düğmeleri kalktı; güç kaydırmanın hızından gelir. Turnuvaya devam kuralları sürer.

- **Durum:** Kod kabulü kesin ([PR #30 onayı](https://github.com/rcfm5h7h89-commits/son-penalti/pull/30#issuecomment-8128513448), [#29](https://github.com/rcfm5h7h89-commits/son-penalti/issues/29), yol haritası 7b, P1-7, P1-8). Gerçek telefon denemesi yayın kapısındadır.
- **Maç gücü:** Maç ekranında kendi ayarı vardır (%20–100, yeni maç %68). Ana oyunun ve frikiğin gücünü ne okur ne değiştirir. Halka bu güce göre çizilir (K-016). Ayar oyuncunun şut sırasında görünür; robotun sırasında ve maç sonunda yerini düğmelere bırakır.
- **Kaydırma:** Maçta da nişanla birlikte gücü belirler; eşleme ana oyunla tek ortak işlevdir. Kaydırınca ayar ve yüzde hemen değişir. Yalnızca dokunmak gücü değiştirmez. Kısa veya yarıda kesilen hareket şut atmaz.
- **Sabitlenme:** Nişan ve güç şut anında sabitlenir. Maçın sonraki şutunda ve turnuvaya dönüşte son seçim kalır; yeni maç orta nişan ve %68 ile başlar (K-024).
- **Yarım turnuva:** Tur, rakip, skor, sıra, nişan, güç ve belirlenmiş sonuç, sayfa açık kaldıkça bellekte durur. Turnuva düğmesi kalınan yeri gösterir ve "Turnuvaya devam et" sunar.
- **Havadaki şut:** Zar şut anında atıldığı için ekran kapanınca sonuç sessizce ve bir kez işlenir. Dönüşte yeni zar, tekrar şut veya ikinci ödül yoktur. Kapalı maçtan ses, anons ve zamanlayıcı kalmaz.
- **Kapanış anı:** Düğme ve Escape aynı yoldan, beklemeden kapatır. Tarayıcı pencereyi kendi kapatırsa `close` olayı sonradan gelir; o arada yeni maç veya turnuva açılırsa eskisi önce kesinleşir, geç gelen olay yenisine dokunmaz.
- **Son şutta kapanma:** Maç sonucu ve ödülü o anda bir kez yazılır. Görülmemiş turnuva sonucu dönüşte bir kez gösterilir.
- **Yeni turnuva:** Yarım turnuva varken ayrı bir onay ister; odak "Vazgeç"tedir.
- **Dostluk maçı:** Yarıda kapanırsa silinir, sonucu belirlenmişse ödülü yine bir kez yazılır. Saklanan turnuvaya dokunmaz.
- **Saklama sınırı:** Sayfa kapanır veya yenilenirse turnuva silinirdi; bu sınır K-034 ile kalktı.
- **Denge:** Güç seçimi maça yeni geldiği için %50, %68, %85 ve %100'de maç ve turnuva oranları ölçülür; K-007 sınırları (her sabit noktada mağlubiyet %10'dan çok, turnuva %50'den az) hepsinde geçerlidir.

## K-027 — Frikikte ortak güç ve isabet

> **K-035 ile değişti (31 Aralık 2026):** Frikikte kaydırma artık kapsamdadır; güç çubuğu ve şut düğmesi kalktı. Güç ve sapma kuralı sürer.

- **Durum:** Kod kabulü kesin ([PR #32 onayı](https://github.com/rcfm5h7h89-commits/son-penalti/pull/32#issuecomment-8132523771), [#31](https://github.com/rcfm5h7h89-commits/son-penalti/issues/31), yol haritası 7c).
- **Tek kural:** Frikik, maçla aynı sırayla hesaplanır: `scatter` → `landingPoint` → `makeShot`, kaleci ortadan başlar. %68 ve altında sapma yoktur; frikiğe özel sapma ve kale payları kalktı. Şut başına zar yine dörttür.
- **Baraj:** Kural aynıdır (y > 225, 322 < x < 488) ve topun gerçek varış noktasına uygulanır. Merkezi 405'tir, çizilen beş oyuncuyla aynı; kalenin merkezi 410 olduğundan barajın iki yanındaki boşluk 5 birim farklıdır. Bu fark 7c'den öncedir ve korunmuştur.
- **Zayıf ortadan şut:** %33'ün altında top nişandan aşağı düşer; %20 güçle ortaya atılan top baraja gider (kabul edildi). İstisna eklenmedi; oyuncu gücü veya nişanı değiştirerek barajı aşar.
- **Halka:** Dairenin merkezi `landingPoint`, yarıçapı tam olarak `scatterRadius` değeridir; pay eklenmez, yalnızca çizgi kalınlığı sınırın iki yanına eşit taşar. %68 ve altında alan tek noktadır: daire yerine sabit boylu varış noktası görünür. Artı ve çentikler nişanda kalır; varış uzağa düşerse ince bir çizgi ikisini bağlar. Güç veya nişan değişince hemen yenilenir. Barajla kesişen parça kırmızı dolar, varış noktası barajdaysa kırmızı olur ve durum satırı bunu yazıyla söyler: bir kısmı barajdaysa "çarpabilir", tamamı barajdaysa "çarpar".
- **Genel gol oranı (A, kabul ölçütü):** Bütün nişan alanı ve %20–100 güç eşit ağırlıkta, 200.000 şut: %40,0 → %41,6 (+1,6 puan, sınır ±5).
- **Tanı ölçümü (B):** Yedi örnek nokta, güç %33–93, 200.000 şut: %54,1 → %60,7 (+6,6 puan). Düşük güçte köşeler artık sapmadığı için yükselir; yapay kaçırma eklenmedi.
- **Garantili gol yok:** 22.880 nişan ve güç birleşimi, serinin ilk ve son şutu için ayrı tarandı. En avantajlısı ilk şutta %87,0, son şutta %69,4; K-007 sınırı %90'dır.
- **Kapanış:** Düğme, Escape, yeniden başlatma ve tarayıcının kendi kapatması havadaki şutun sonucunu sessizce ve bir kez işler; gol görev sayacına yazılır. Yeni zar, ikinci ödül, eski anons yoktur. Geç gelen `close` olayı yeni seriye veya maça dokunmaz, sesini kesmez.
- **Sağ ve sol:** Barajın dışındaki aynalı noktalarda gol oranı eşittir. Barajın iki kenarındaki birkaç birimlik şerit, yukarıdaki merkez farkı yüzünden bu iddianın dışındadır.
- **Değişmeyenler:** Uçuş süresi, 2,5 saniyelik sonuç süresi, ödüller, görev hedefleri ve kayıt biçimi (K-017).
- **Kapsam dışı:** Frikikte kaydırarak şut, baraj animasyonu ve yeni ses. Oranlar simülasyondur; gerçek oyuncu denemesi yayın kapısındadır.

## K-028 — Küçük ekran ve dokunma hedefleri

> **K-035 ile değişti (31 Aralık 2026):** Oklar ve güç çubuğu kalktığı için onların ölçü istisnaları da kalktı. 44 piksel kuralı sürer.

- **Durum:** Kod kabulü kesin ([PR #34 onayı](https://github.com/rcfm5h7h89-commits/son-penalti/pull/34#issuecomment-8162612957), [#33](https://github.com/rcfm5h7h89-commits/son-penalti/issues/33#issuecomment-8160524751), yol haritası 7d-1). İlk oyun ipuçları ve halka doğruluğu K-029'dadır.
- **Hedef boyutu:** Düğmeler, oklar ve güç çubukları en az 44×44 CSS pikselidir. Çubuğun çizgisi ince kalır, dokunma alanı büyür.
- **İstisna:** Kararda 640×360, 750×340 ve 320×568 için 36 piksele izin verildi. Yalnızca nişan okları ve yalnızca enine kullanıldı: 640×360 ve 320×568'de oklar en az 36 piksel eninde, 44 yüksektir. İlkinde 44 piksel sahayı %5'ten fazla küçültür, ikincisinde güç çubuğunu 85 piksele indirir. 750×340'ta istisna gerekmedi. Komşu hedefler arasında en az 4 piksel kalır. `tarayici/yerlesim.js` her boyutu kendi ölçüsüyle denetler.
- **En küçük yazı:** 12 CSS pikseli. Tuvale çizilen yazılar bu kuralın dışındadır.
- **Maç günlüğü:** İlk sonuca kadar görünmez ama yeri ayrılıdır; ilk sonuçla düğmeler ve saha oynamaz. Dik telefonda saha zaten bütün eni kaplar, günlüğün boş yeri sahayı büyütmez.
- **Dik tablet:** Maç ve frikik penceresi 620 yerine 900 piksele kadar genişler, saha onunla büyür.
- **Saha:** Hiçbir boyutta %5'ten fazla küçülmez. Büyüyen düğmelerin yeri aralıklardan ve kısa yatay ekranda "Nişan" başlık satırından gelir; başlık ekran okuyucuda kalır.
- **Üst sıra:** Maç, Turnuva ve Frikik önce gelir ve renklidir; Görevler, Dükkân, ses ve dil sakin durur. 900 pikselden dar yatay ekranda ses düğmesi yalnızca simgedir; adı ve basılı durumu etikettedir. Yeni görsel dil eklenmez (Aşama 4).
- **Değişmeyenler:** Şut hesabı, zar, ödül, kayıt ve ses.

## K-029 — İlk oyun ipuçları ve ortak nişan çizimi

> **K-035 ile değişti (31 Aralık 2026):** İpucu yazıları kaydırmayı anlatır; yazının yanında yol gösteren bir el vardır.

- **Durum:** Kod kabulü kesin ([PR #35 onayı](https://github.com/rcfm5h7h89-commits/son-penalti/pull/35#issuecomment-8196454464), [#33 kararları](https://github.com/rcfm5h7h89-commits/son-penalti/issues/33#issuecomment-8160524751), yol haritası 7d-2). İkinci ipucunun yazısı bu onaydaki öneriyle PR-11a'da düzeltildi.
- **İki ipucu:** İlk şuttan önce "Topu kaleye doğru kaydır. Ya da kaleye dokun, Şut çek'e bas."; ikinci şuttan önce "Güç %68'i aşınca top sapabilir. Halka gidebileceği alanı gösterir." Şut atılınca kaybolur. Üçüncü şutta ve sonraki serilerde yoktur.
- **Yazının #33'teki taslaktan farkı:** Taslaktaki "Kaleye dokun, sonra topu yukarı kaydır" yanıltıyordu: kaydırma nişanı ve gücü kendisi belirler, önceki dokunuşu siler. "Güç arttıkça top sapar" da %68'in altında doğru değildir.
- **Kim görür:** Rekoru, altını ve görev ilerlemesi sıfır olan oyuncu. Kayda alan eklenmez (K-017); hangi ipucunda olunduğu yalnızca sayfa boyunca tutulur. İlk şut gol olursa ikinci ipucu yine görünür, sayfa yeniden açılınca hiçbiri görünmez. Hiç ilerlemeden çıkan oyuncu yeniden görür. İlk şuttan önce başka modda ilerleyen oyuncuda birinci ipucu kalkar.
- **Yeri:** Kale ile topun arasındaki boş çim. Dokunmayı, kaydırmayı ve klavyeyi engellemez, odak almaz, kapatma düğmesi yoktur. `role="status"` ile ekran okuyucuya da ulaşır.
- **Tek nişan çizimi:** Ana oyun, maç ve frikik aynı `drawAim` işlevini kullanır. Dairenin merkezi `landingPoint`, yarıçapı tam `scatterRadius` değeridir; ana oyundaki 12 birimlik pay ve nabız ile maçtaki 13 birimlik pay kalktı. %68 ve altında daire yerine sabit varış noktası görünür. Kırmızı dolgu ve nokta yalnızca barajı olan frikiktedir (K-027).
- **Değişmeyenler:** Şut hesabı, zar sayısı ve sırası, ödül, kayıt ve ses.

## K-030 — Sonuç animasyonu

- **Durum:** Tasarım kabul ([#36 kararları](https://github.com/rcfm5h7h89-commits/son-penalti/issues/36)). PR-11a'nın kod kabulü ve robotun sırası kesin ([PR #37 onayı](https://github.com/rcfm5h7h89-commits/son-penalti/pull/37#issuecomment-8249045901)). PR-11b'nin kod kabulü kendi incelemesindedir. Hareketin doğal görünmesi ve telefondaki akıcılığı yayın kapısında insan denemesidir.
- **Yalnızca görüntü:** `shotScene`, şutun zaten belli olan sonucundan ve geçen süreden hesaplanır. Zar atmaz; skora, kayda, sese ve bekleme sürelerine dokunmaz. Hiçbir şey animasyonu beklemez: oyuncu atlarsa veya kapatırsa kesilir.
- **Ortak çizim:** Ana oyun, maç ve frikik aynı `drawShot` işlevini kullanır. Hareketler en geç 0,9 saniyede durur.
- **Topun durduğu yer:** Golde ağın dibi; kurtarışta çizginin önü, eldivenden yana; direkte ve barajda sahanın içi. Dışarı giden top uzakta kaybolur, kaleye varamayan zayıf top çizginin önünde kalır. Golde top, yatan kalecinin arkasında kalmasın diye dipte ondan uzağa yuvarlanır.
- **Derinlik:** Ağdaki top kalecinin, kaledeki top barajın arkasında çizilir. Barajı aşan top üstünden geçene kadar öndedir; direkten ve barajdan dönen top hepsinin önündedir. Eskiden top hep barajın arkasındaydı.
- **Kaleci:** Yarım boydan uzağa atladıysa yere iner, yoksa ayakta kalır. Frikikte de eğilme atlama mesafesinden hesaplanır; sabit 1,05 radyan kalktı.
- **Ağ:** Yalnızca golde, topun çevresinde 62 birimlik dairede ve 0,6 saniye dalgalanır. Kalenin ipsiz hali stadyumla birlikte bir kez küçük bir tuvalde saklanır (en çok 570×270 piksel); stadyum yeniden çizilmez. K-021 sınırları değişmez.
- **Maç:** Son görüntü, robotun sırasında (aşağıya bak) ve maç bitince de kalır. Sıra oyuncuya gelince top noktaya döner, çünkü nişan oradan alınır.
- **Az hareket:** Cihazda "hareketi azalt" açıksa top varınca doğrudan son görüntü gelir, ağ dalgalanmaz, şutör vuruş duruşunda sabit kalır. Topun uçuşu kalır; sonucu o gösterir.
- **Şutör (PR-11b):** Topun sol gerisinde, sırtı dönük durur. En üstü kale çizgisinin altındadır; nişan, hazır top ve dönen top hep onun üstüne çizilir. Oyuncunun şutörü sarı-yeşil 10, robotunki mavi 9 numaradır. Gerçek takım, isim veya logo yoktur. Dükkândan alınan forma eskisi gibi kalecidedir.
- **Koşu ve vuruş (PR-11b):** Koşu 0,4 saniyedir ve şut hazırlanırken olur; nişanı, gücü ve şutu bekletmez. Düğmeye basınca ilk karede ayak topa değer. Top, vuruş sesi ve sonuç bugünkü anda gelir.
- **Robotun sırası (PR-11b):** Son görüntü en az 1,2 saniye kalır, sonra saha robotun şutuna hazırlanır ve şutörü koşup gelir. Oyuncu bunu beklemeden yön seçebilir.
- **Çizim yükü (PR-11b):** Duran duruşlar bir kez çizilip saklanır, kare başına tek görüntüdür. Maç ve frikikte koşu bitince çizim durur.

## K-031 — Ortak oyun saati ve duraklatma

- **Durum:** Tasarım kabul ([#41 kararları](https://github.com/rcfm5h7h89-commits/son-penalti/issues/41), yol haritası PR-15). Kod kabulü kendi PR incelemesindedir. SDK, reklam, takip ve dış istek yoktur (K-006).
- **Tek saat:** Üç modun ve kornerin bütün kareleri, zamanlayıcıları ve süreleri `gameNow`, `gameFrame` ve `gameTimer` üzerinden geçer. Duraklayınca hepsi birlikte durur, sürünce kaldığı yerden devam eder. Spikerin kendi süreleri gerçek saattedir, çünkü ses motorunu ölçer; duraklama onu susturur.
- **Tek nokta:** `pauseGame(sebep)` ve `resumeGame(sebep)` saati, çizimi, sesi ve girişi birlikte yönetir. Aynı sebep iki kez etki etmez; birden çok sebep varsa oyun hepsi kalkınca sürer.
- **Gizli sekme:** Havadaki şut da durur, dönünce aynı noktadan ve aynı sonuçla sürer. Önceden şut gizliyken geçen süreyi sayıp dönüşte hemen sonuçlanıyordu.
- **Duraklatma penceresi:** Ana ekranda Escape ile açılır, "Devam et" veya ikinci Escape ile kapanır. Görünür düğme yoktur (K-028).
- **Maçta ve frikikte Escape:** K-026 ve K-027'deki gibi moddan çıkar; #41 bunu değiştirmeyi istemedi. Çıkışta havadaki şut bir kez işlenir, turnuva kalır.
- **Oyun durumu:** `play`, `stop` ve `break` olayları `window.gameControl` içindedir. İlk oyuncu hareketinden önce olay yoktur, aynı olay art arda gelmez. Bugün dinleyen yoktur; ileride bir platform yalnızca buraya bağlanır.
- **Değişmeyen:** Aynı tohumla duraklatmalı ve duraklatmasız oyun aynı sonucu, skoru, altını ve zarı verir (`tests/duraklat.test.js`).

## K-032 — Görsel tutarlılık

- **Durum:** Tasarım kabul, seçenek A ([#42 kararı](https://github.com/rcfm5h7h89-commits/son-penalti/issues/42), [#44](https://github.com/rcfm5h7h89-commits/son-penalti/issues/44), yol haritası PR-17). Kod kabulü kendi PR incelemelerindedir. Baştan yeni görsel dil yayın kapısından sonradır.
- **Sınır:** Yerleşim, fizik, zar, ses ve çizim bütçesi değişmez (K-021).
- **Oyuncular (PR-17a):** Kaleci, şutör ve baraj aynı oranla ve hatla çizilir: koyu dış çizgi, düz renk, aynı baş ve gövde ölçüsü. Kalecinin boyu, ayaklarının ve ellerinin yeri eskisiyle aynıdır; eller `keeperRules` kurtarış alanının içinde kalır. Alınan formalar ve millî desenler görünür, çorap formanın kol rengindedir.
- **Tribün ve panolar (PR-17b):** Pano, seyirci ve bayrak rengi seçili stadyumun kendi renklerinden, ışıklar iki ortak tondan gelir. Önceden bütün stadyumlarda aynı yeşildi. Üst üste çizilen iki sıra pano tek sıraya indi. Panolarda gerçek marka yoktur. Stadyum yine yalnızca değişince çizilir.
- **Pencereler ve düğmeler (PR-17c):** Dükkân, dil, duraklatma, görevler, maç, turnuva ve frikik aynı zemin, çizgi, köşe ve arka karartmayı kullanır. Pencerede asıl düğme sarı-yeşil, ötekiler koyu yeşildir. Ölçüler ve yerler değişmez; üst sıradaki mod ve araç ayrımı (K-028) kalır.

## K-033 — Çizgi film gece maçı

- **Durum:** Tarz ürün sahibinin kararıdır (31 Aralık 2026, [#45](https://github.com/rcfm5h7h89-commits/son-penalti/issues/45)): çizgi film gibi, yaratıcı ve yapılabileceğin en iyisi. #42'deki "yeni görsel dil yayın kapısından sonra" kararının yerine geçer; yeni içerik yine kapıdan sonradır. Teknik kabul kendi PR incelemelerindedir (PR-18a–18d).
- **Sınır:** Yerleşim, ölçüler, fizik, zar, ses, kayıt ve K-021 bütçesi değişmez. Bütün resimler kodla üretilir; dış dosya, gerçek takım, marka veya kişi yoktur.
- **Stadyum (PR-18a):** Resim `stadium.js` içindedir ve stadyum değişince bir kez çizilir. Seyirciler 56 kalıptan tek tek basılır; bloklar arasında merdiven vardır. Kalenin içi koyu kalır, nişan ve top arka plandan her stadyumda en az 4,5:1 karşıtlıkla ayrılır.
- **Manzara:** Her stadyumun arkasında 14 manzaradan biri durur. Manzarayı stadyumun adı seçer (Lav: yanardağ, Kutup: kutup ışığı); numaralı serilerde sıra addan hesaplanır, bu yüzden aynı stadyum hep aynı görünür. Fiyat, ad ve kayıt kimliği değişmez.
- **Klasik Stadyum:** Renkleri gece maçına göre canlandırıldı; kimliği ve ücretsiz oluşu aynıdır.
- **Oyuncular (PR-18b):** Kaleci, şutör, robot ve baraj `players.js` içindedir. Kalecinin yüzü beklerken dikkatli, uçarken gergin, golde üzgün, kurtarışta sevinçlidir; gözleri topu izler. Kolları topa uzanır: kurtarışta eldiven topa değer, golde ve dışarı giden topta arada boşluk kalır. Kurtarış alanı ve sonuç hesabı değişmez. Maçta rakip gerçekten robottur.
- **Top (PR-18b):** Deseni küre üstünde hesaplanır ve gerçekten döner. 24 dönüş karesi saklanır; uzaktaki top küçültülmüş kopyadan çizilir.
- **Saklanan parçalar (PR-18b):** Yüz, gövde, baraj ve top kareleri ana ekranda beklerken kare başına bir parça hazırlanır, sonra yalnızca basılır. K-021 sınırları bu hazırlıktan sonraki kareler içindir. Hazırlık bitmeden frikik açılırsa yalnızca ilk kare sınırı aşar.
- **Efektler (PR-18c):** `effects.js` içindedir: vuruşta toz, güçlü şutta (%88 ve üstü) alevli iz, golde konfeti ve ayağa kalkan tribün, kurtarış, direk ve barajda çarpma patlaması, kısa kamera yaklaşması, bekleyen tribünde fotoğraf flaşı, son şutta nabız gibi atan afiş. Hepsi yalnızca şutun yaşına bakar: zar atmaz, bekletmez, sonucu değiştirmez.
- **Durulma (PR-18c):** Bütün efektler toptan sonra 1,12 saniyede biter; sıradaki şutun 1,2 saniyelik beklemesi değişmez (K-025, K-030). "Hareketi azalt" açıkken hiçbiri çizilmez, afiş kıpırdamaz.
- **Sevinen tribün (PR-18c):** Stadyumla birlikte ikinci bir resim saklanır; yalnızca kalenin iki yanı farklıdır. İki resmin toplam çizimi eski tek resimden azdır (en çok 10.000 çağrı). Bellekte bir tuval daha tutulur (en çok 1230×765).
- **Arayüz (PR-18d):** Gece mavisi zemin, koyu dış çizgili ve kalın düğmeler; asıl düğme sarı-yeşil, üç mod kendi renginde (maç mavi, turnuva mor, frikik kırmızı), araçlar sakin lacivert. K-032'deki koyu yeşil yerine geçer; tek biçim kuralı kalır. Çizgi ve kalınlık gölgeyle verilir, düğmelerin ölçüsü ve yeri değişmez (K-028). Düğme yazıları zeminden en az 4,5:1 ayrılır.
- **Güç çubuğu (PR-18d):** Yeşil bölüm %68'e kadar isabetli gücü, sarıdan kırmızıya geçen bölüm sert ama dağınık şutu gösterir (K-016). Kural değişmez.
- **Sonuç yazısı (PR-18d):** Çizgi roman afişi; gol sarı-yeşil, kurtarış mavi, kaçan şut turuncu. "Hareketi azalt" açıkken sıçramaz.
- **Saha süzgeci (PR-18d):** Tuvale CSS ile uygulanan renk süzgeci kalktı; renkler artık resmin kendisindedir ve her karede ek işlem yapılmaz.

## K-034 — Yarım turnuva sayfa kapanınca da kalır

- **Durum:** İstek ürün sahibinin (31 Aralık 2026, #46). Kod kabulü PR incelemesindedir (yol haritası PR-19).
- **Yer:** Turnuva, oyun kaydından (K-017) ayrı bir anahtarda durur. Oyun kaydının biçimi değişmez, eski sürümler yeni anahtarı görmez.
- **An:** Her şutta, her sıra değişiminde, maç sonunda ve sayfadan çıkarken yazılır. Havadaki şut, vuruş anında belirlenen sonucuyla yazılır; sayfayı yenilemek kötü şutu geri aldırmaz.
- **Ödül:** 100 altın ve kupa görevi, turnuvanın kimliğiyle bir kez yazılır (oyun kaydındaki `lastCup`). Sayfa tam ödül anında kapansa da ne kaybolur ne ikinci kez verilir.
- **Bozuk kayıt:** Yalnızca oyunun üretebileceği bir maç geri açılır; ötekiler sessizce silinir ve ödül kazandırmaz.
- **İki sekme:** Turnuva penceresi açılırken cihazdaki son hâl okunur; eski sekme turnuvayı geri saramaz.
- **Depolama engelliyse** turnuva eskisi gibi sayfa açık kaldıkça sürer ve pencere bunu yazar.

## K-035 — Top yalnızca parmakla

- **Durum:** İstek ürün sahibinin (31 Aralık 2026, #47), ürün kararı [kabul](https://github.com/rcfm5h7h89-commits/son-penalti/issues/47#issuecomment-8249050356). Kod kabulü PR incelemesindedir (yol haritası PR-20). Kaydırma eşiği ve nişanın hassasiyeti telefonda ve tablette doğrulanacaktır.
- **Şut:** Ana oyun, maç, turnuva ve frikik aynı hareketi kullanır: top, çimden kaleye doğru kaydırılır. Bilgisayarda aynı hareket fareyle sürüklemedir. Nişan okları, güç çubukları, şut düğmeleri, kaleye dokunarak nişan, ok ve boşluk tuşlarıyla şut kalktı.
- **Nişan:** Hareketin yönü ve uzunluğu. 42 saha biriminden kısa hareket, kaleden başlayan hareket ve topa geri dönüp bırakmak şut atmaz. Yarıda kesilen hareket (gelen arama, duraklatma, pencere) şuta dönüşmez; ikinci parmak karışmaz.
- **Güç:** Hareketin en hızlı 70 milisaniyesinden gelir. Eskiden uzunluktan geliyordu ve yükseklikle bağlıydı; alçak sert veya yüksek yumuşak şut atılamıyordu. Hız ekran boyuyla dengelenir. Sınır değerleri tek yerdedir (`swipePower`) ve gerçek telefonda denenene kadar geçicidir.
- **Kurtarış:** Kaleci sola veya sağa kaydırılır, ortada kalmak için ortaya dokunulur; kale yanlarına dokunmak da yön seçer. Zar ve robotun kuralları değişmez.
- **Frikik penceresi:** Maçla aynı düzen, skor tablosu ve şut listesi. "Tekrar oyna" yalnızca seri bitince görünür.
- **Dik telefon:** Kalkan denetimlerin yerini saha alır. Saha ekrandan geniş çizilir, yanları kırpılır; kale ve top hep görünür. K-015 (sayfa kaymaz) sürer.
- **Yol gösteren el:** Hiç şut atmamış oyuncuya hemen, duraksayan oyuncuya beş saniye sonra topu kaydıran bir el gösterilir. "Hareketi azalt" açıkken kıpırdamaz.
- **Bedeli:** Şut ve kurtarış klavyeyle yapılamaz. Menüler, pencereler ve duraklatma klavyeyle çalışır.
- **Çizim:** Oyuncu beklenirken maç ve frikik sahası da ana oyun gibi her karede çizilir; K-021 sınırları kare başına geçerlidir.

## K-036 — Şut gücünün hissi

- **Durum:** İstek ürün sahibinin (31 Aralık 2026, #48: "şut gücü daha hassas olsun, şu an farkı anlaşılmıyor"), ürün kararı [geçici kabul](https://github.com/rcfm5h7h89-commits/son-penalti/issues/48#issuecomment-8249050932). Kod kabulü PR incelemesindedir (yol haritası PR-21). Hız eşikleri ve son denge, gerçek telefon denemesine kadar **geçicidir**. Hissin doğru olduğu gerçek telefonda denenmedi.
- **Dört basamak:** %45 altı Yumuşak, %68'e kadar İyi, %88'e kadar Sert, üstü Bomba. Ad ve renk kaydırırken topun yanında, sonra göstergede yazar. Basamak yalnızca addır; hesap yüzdeyle yapılır.
- **Görüntü (sonucu değiştirmez):** Uçuş %35 / %68 / %95'te 1,01 / 0,58 / 0,37 saniye (eskiden 0,81 / 0,62 / 0,47). Yumuşak top yüksekten süzülür, sert top düz gider. İz, vuruş tozu, kamera yaklaşması, sarsıntı ve ağın esnemesi güçle büyür; Bomba'da alevli iz, halka ve "BOMBA!" sözü vardır. Kaleci sert topa geç kalkar.
- **Ses:** Vuruş ve ağ sesi güçle yükselir ve toklaşır. Yeni ses dosyası yoktur.
- **Kaleci (K-016'ya ek):** %68'in altındaki her puanda topun yönünü okuması 0,6 puan kolaylaşır, üstündeki her puanda 0,36 puan zorlaşır. %68'de kural değişmez.
- **Bedel:** %68'in üstünde sapma her puan için 1 birimdir (eskiden 0,5). Bu yüzden en sert şut kenarda en iyi, üst köşede en kötü seçimdir.
- **Ölçüm (60.000 şut):** Kenara (530, 200) gol %38 / %56 / %68. K-007 hedefleri %68 güçte aynı kaldı. En avantajlı birleşim 22.880 noktalık taramada %87,0; sınır %90'dır.
- **Bütçe:** En pahalı kare 400 çağrı sınırının altındadır (K-021). "Hareketi azalt" açıkken iz, sarsıntı ve söz yoktur; uçuş süresi ve yolu aynıdır.

## K-037 — Dükkân ve koleksiyon resimleri

- **Durum:** İstek ürün sahibinin (31 Aralık 2026, #49), ürün kararı [kabul](https://github.com/rcfm5h7h89-commits/son-penalti/issues/49#issuecomment-8249051903). Kod kabulü PR incelemesindedir (yol haritası PR-22).
- **Kart:** Resim kartın üstünü kaplar. Top parlak bir kaidede, forma kalecinin üstünde, stadyum ışıkları ve manzarasıyla görünür. Seçili üründe onay işareti vardır.
- **Değer:** Arka plan ve yıldız sayısı fiyattan gelir: başlangıç ürünü yıldızsız, 50 altına kadar bir, 150'ye kadar iki, üstü üç, koleksiyona özel ürün dört yıldız. Yeni bir kural veya şans yoktur.
- **Değişmeyenler:** Ürünler, fiyatlar, kayıt kimlikleri, alım kuralı ve koleksiyon sırası (K-011).
- **Çizim:** `shop.js` içindedir, zar atmaz: aynı ürün hep aynı görünür. Resimler yalnızca bölümü ilk açılınca ve bir kez çizilir (K-021).
- **Alınan ürün:** Tam ekran, dönen ışınların önünde büyür; "Hareketi azalt" açıkken kıpırdamaz.

## K-038 — Daha doğal spiker

- **Durum:** İstek ürün sahibinin (31 Aralık 2026, #50), ürün kararı [geçici kabul](https://github.com/rcfm5h7h89-commits/son-penalti/issues/50#issuecomment-8249052440). Kod kabulü PR incelemesindedir (yol haritası PR-23). Kulağa nasıl geldiği **dinlenmedi**: test ortamında ses yoktur, kabul gerçek cihazda verilir.
- **Parçalı anons:** Bir anons tek düz cümle değil, iki ile beş kısa parçadır. Her parçanın hızı, tonu ve ardından gelen nefesi ayrıdır: ilk söz canlı, devamı sakin; gergin anda yavaş ve alçak. Hız 0,8–1,2, ton 0,85–1,2 arasındadır.
- **K-022 sürer:** Aynı anda tek konuşma vardır. Yeni şut, sonuç, dil, mod, kapatma ve duraklatma kalan parçaları siler. Maç sonucu, süren parçayı bekler, kalanını beklemez. İlk parça son tarihe bağlıdır; uzayan anonsun yeni parçası 7 saniyeden sonra başlamaz.
- **Şutu bilen yorum:** Sonucun ardından gücü (yumuşak, bomba), yeri (üst köşe, yerden, çok yüksek, kısa) ve üst üste golleri anlatan bir söz gelir. Üç sonuçtan birinde yorum yoktur. 75 söz beş dildedir.
- **Tekrar yok:** Her havuz bitmeden aynı söz yinelenmez; sıranın başı saate göre değişir. Oyunun zarı kullanılmaz.
- **Yalnızca cihazın sesi:** Tarayıcının çevrim içi sesleri (`localService` doğru değilse) hiç kullanılmaz; spikerin sözü dışarıya gitmez. Cihazda seçili dilin sesi yoksa spiker susar, oyun ve efektler sürer. Ürün sahibinin kararı (2 Ocak 2027, [#69](https://github.com/rcfm5h7h89-commits/son-penalti/pull/69)). Bedeli: bazı bilgisayarlarda daha doğal olan çevrim içi ses kalkar.
- **Ses seçimi:** Seçili dilde adından erkek olduğu tahmin edilen sesler varsa spiker onlardan biridir; aralarında en doğalı (Natural, Neural, Premium, Enhanced, Siri, sonra Google) seçilir. Erkek sesi yoksa ya da yalnızca robotikse cihazdaki en doğal ses konuşur; bilinen robotik sesler hep sona kalır. Tarayıcı cinsiyet bildirmediği için bu bir tahmindir ([#69 kararı](https://github.com/rcfm5h7h89-commits/son-penalti/pull/69)).
- **Sınır:** Ses yine cihazın kendi ses motorudur (K-022). Gerçek insan sesi, kaydedilmiş anonslar ister; bu ürün sahibinin ayrı kararıdır.

## K-039 — Çocuklar için eğlence

- **Durum:** İstek ürün sahibinin (31 Aralık 2026, #51), ürün kararı [kabul](https://github.com/rcfm5h7h89-commits/son-penalti/issues/51#issuecomment-8249052991). Kod kabulü PR incelemesindedir (yol haritası PR-24). Çocukların gerçekten eğlenip eğlenmediği **denenmedi**; bunu insan denemesi gösterir (K-007).
- **Balon avı:** Ana oyunda serinin ikinci ve dördüncü şutunda kalede bir balon durur. Topu balona 32 birim veya daha yakın giren gol onu patlatır ve 3 altın verir. Seri başına en çok 6 altın; seri ödülü (10) değişmez. Kaçıran bir şey kaybetmez.
- **Seri ışıltısı:** Üst üste iki golden sonra top alevle, üçten sonra gökkuşağı iziyle uçar; "SERİ ×3" gibi bir söz çıkar. Yalnızca görünüştür.
- **Seri sonu:** Bir ile üç yıldız ve bir söz gelir; hiç gol atamayan da bir yıldız alır. Beşte beşte havai fişek atılır.
- **Sürprizler:** Kalecinin şapkası her seride değişir (yedi şapka), golde fırlar ve başında yıldızlar döner. Üçüncü şuttan önce kedi, ördek ailesi veya kirpi geçer. Altı rakip robotun her birinin rengi, numarası ve başı ayrıdır.
- **Sınırlar:** Balonun yeri, şapka ve ziyaretçi serinin sırasından gelir; zar atılmaz, saate ve güne bakılmaz, kaydedilmez. Süreli teklif, günlük ödül, "geri gel" baskısı, gerçek para ve reklam yoktur (K-006, K-011).
- **Değişmeyenler:** Şutun hesabı, zar sırası, seri ödülü, ses ve anons sırası. Aynı tohumlarda balonlu ve balonsuz oyun birebir aynıdır; tek fark, balona değen gol başına 3 altındır (testte). Balonun patlaması ayrı ses çalmaz. Çizim bütçesi (K-021) sürer: ölçülen en yoğun kare ana oyunda 346, frikikte 405 çağrıdır.
- **"Hareketi azalt":** Balon kıpırdamaz, yıldızlar durur; ziyaretçi, ışıltı, uçuşan altın, fırlayan şapka ve havai fişek yoktur.
- Çizim ve kurallar `fun.js` içindedir; şapkalar ve robot başları `players.js` içindedir.

## K-040 — Sürüm numarası ve tek durum dosyası

- **Durum:** İstek ürün sahibinin (2 Ocak 2027). Kod kabulü PR incelemesindedir (PR-27).
- **Neden:** Kontrol listesi, kalkmış düğmeleri denetlemeyi istemeyi sürdürdü ve eski sürümün testleri yaptırıldı. Kimin hangi sürümden söz ettiği ekranda görünmüyordu.
- **Numara:** `2.0.<PR>`; oyunu değiştiren son PR'ın numarasıdır. Ana ekranda, sahanın üstündeki satırın ortasında yazar. En uzun yazı yer bırakmazsa o an gizlenir; satır büyümez, saha oynamaz.
- **Durum dosyası:** `docs/DURUM.md` bulunduğu dalı anlatır: `main`'deki hâli yayındaki oyun, PR dalındaki hâli o PR birleşince oluşacak oyundur. Karar yazmadan önce okunur.
- **Geride kalmaz:** Dosya, oyun dosyalarının parmak izini taşır. Oyun değişip sürüm ve dosya yenilenmezse test kalır. Kontrol listesi oyunda olmayan bir düğmeyi adıyla sorarsa yine kalır.
- **Sınır:** Test, dosyadaki cümlelerin doğru olduğunu bilemez; yalnızca gözden geçirilmesini zorlar. PR başları ve test sonuçları dosyaya yazılamaz, çünkü her yazış başı değiştirir; onlar #1'deki "GÜNCEL DURUM" notundadır.
- **Değişmeyenler:** Şut, ödül, kayıt, ses ve çizim.

## K-041 — Kaydedilmiş profesyonel spiker

- **Durum:** İstek ürün sahibinin (2 Ocak 2027, [#74](https://github.com/rcfm5h7h89-commits/son-penalti/issues/74)); Türkçe sesi dört deneme arasından o seçti. Biçim ve boyut sınırı [kabul](https://github.com/rcfm5h7h89-commits/son-penalti/pull/75#issuecomment-8302236649), kod kabulü PR incelemesindedir. Ürün sahibi sesi deneme sayfasında dinledi ve kabul etti (2 Ocak 2027); hangi cihazda dinlediği yazılmadı, telefon maddeleri kontrol listesinde açık.
- **Kaynak:** ElevenLabs'in hazır sesleri: Türkçe "Serhan", İngilizce "Nathaniel", Almanca "Oliver", İspanyolca "El Faraon" (Kolombiya aksanlı), Fransızca "Stéphane". Öteki dört sesi ürün sahibi, sekiz deneme arasından önerilen dördünü onaylayarak seçti (2 Ocak 2027). Hepsi ücretli dönemde üretildi. Gerçek bir spikerin sesi taklit edilmez. Kayıtlar depodadır; oyun çalışırken hiçbir ses hizmetine bağlanmaz.
- **Kapsam:** Beş dil, dil başına 81 kayıt (Türkçe #75, öteki dördü #76). K-038'deki sözler aynıdır; gol bağırışı kayıtta uzar, ekrandaki yazı değişmez. Tur adı ve seri sayısı ayrı ayrı kaydedildi, parçalar birleştirilmez. Kayıttan önce dört dilin metni yeniden okundu; Almancada iki, Fransızcada dört söz doğallaştırıldı, ekrandaki yazı da aynıdır. İleride eklenecek bir dil, kayıtları gelene kadar cihazın sesiyle konuşur.
- **Biçim:** `sesler/<dil>/<olay>-<sıra>[-<değer>].mp3`, tek kanal, 64 kbit/sn. Dil başına en çok 2,5 MB: Türkçe 1,72, İngilizce 1,93, Almanca 1,91, İspanyolca 1,79, Fransızca 1,68 MB.
- **İndirme:** Yalnızca ses açıksa ve yalnızca seçili dil, dördü bir arada; sık duyulanlar önce. Sırası gelmeden gereken kayıt beklemeden istenir. Ses kapalıyken hiçbir kayıt inmez.
- **Zamanlama K-022'dedir:** Aynı anda tek anons; yeni şut, sonuç, dil, mod, kapatma, duraklatma ve gizleme süren kaydı keser. Maç sonucu, süren kaydın bitmesini bekler (süresi bellidir, en uzunu 4,4 sn), sıradaki yorumu beklemez; cihazın sesini en çok 2,5 saniye bekler. 1,5 saniyede hazır olmayan anons atlanır.
- **Yedek (2 Ocak 2027'de değişti):** Tek dosyanın kusuru spikeri değiştirmez. İki kez inmeyen veya çözülemeyen kayıt atlanır, yerine aynı olayın başka bir kaydı çalar; dosya 5, 20 ve 60 saniye arayla yeniden istenir. Cihazın sesine yalnızca kayıtlar hiç kullanılamıyorsa dönülür: hiçbir dosya inmeden üç ayrı dosya düştüyse, hiçbiri çözülmeden üç ayrı dosya çözülemediyse veya Web Audio yoksa. Ağ yüzünden bırakılan dil, ses açıkken 20, 60 ve 180 saniye arayla tek dosyayla yoklanır; gelirse kayıtlara dönülür. Çalamayan efekt yalnızca kendisi atlanır, üst üste üç hatada efektler susar; spiker ikisinden de etkilenmez ([bağımsız denetim](https://github.com/rcfm5h7h89-commits/son-penalti/pull/75)). Cihazın sesi de yoksa sessizlik. Kayıtlı spiker bir dilde bir kez çalıştıysa ses hattı takılsa da o dilde cihazın sesi araya girmez, yetişmeyen anons atlanır; henüz çalışmadıysa 1 saniyede açılmayan hatta o anonsu cihazın sesi söyler. Yedeğe geçen anons aynı sözle bir kez duyulur, kaydı sonradan çalmaz ([#75 incelemesi](https://github.com/rcfm5h7h89-commits/son-penalti/pull/75#issuecomment-8302236649)). Önceki kural, tek dosya düşünce dili oturum boyunca cihazın sesine bırakıyordu; ürün sahibi deneme sayfasında spikerin birkaç söz sonra değiştiğini gördü.
- **Tek ses hattı:** Kayıtlar `sounds.js` içindeki hattan çalar; tribün bütün anons boyunca kısılır, anons kesilirse hemen döner.
- **Son şutun duyurusu:** Zamanlaması K-042'dedir.
- **Gömülü tek sayfa (`chatgpt-app`):** Ses dosyası taşımaz, istek atmaz, cihazın sesiyle konuşur.
- **Geri alma:** `recordings.js` satırı `index.html`'den, dosya ve `sesler/` depodan silinir; oyun K-038'deki hâline döner.

## K-042 — Son şut, şuttan önce duyurulur

- **Durum:** Ayrı PR isteği [teknik incelemeden](https://github.com/rcfm5h7h89-commits/son-penalti/pull/75#issuecomment-8302236649) (2 Ocak 2027). Kod kabulü PR incelemesindedir (PR-31).
- **Neden:** "Kritik son şut" ve "Son frikik" şut çekilirken başlıyordu. Top 0,3–1,3 saniyede vardığı için sonuç anonsu onları çoğu kez ilk sözcüklerde kesiyordu.
- **Yeni sıra:** Duyuru, son şut veya son frikik için top oyuncuya gelince söylenir. Önceki sonucun sözü bitince başlar; cihazın sesini en çok 2,5 saniye, kaydı bitene kadar bekler (K-041) ve sıradaki yorumun yerini alır (maç sonucuyla aynı kural, K-022).
- **Oyunu bekletmez:** Şut duyurudan bağımsızdır. Oyuncu beklemeden çekerse duyuru susar veya hiç başlamaz; sonradan gelmez.
- **Söylenmediği yerler:** Ses kapalıyken, oyun duraklamışken, ana oyunun sırası gelirken başka bir mod açıksa ve son sonuç üç veya daha uzun bir gol serisiyse. O durumda "dörtte dört" gibi seri yorumu sonuna kadar duyulur; son şutu ekrandaki şerit söyler.
- **Değişmeyenler:** Sözler, kayıtlar, ekrandaki yazı ve çizim, şutun hesabı, ödüller, süreler. Gizli korner modunun "Son korner" sözü eski yerindedir; mod açılırsa aynı kurala geçer.

## K-043 — PR'ları bağımsız denetçi inceler

- **Durum:** Kabul, ürün sahibinin kararı (2 Ocak 2027). Bu tarihten önceki ChatGPT kararları geçerliliğini korur.
- **Karar:** ChatGPT'nin kararı artık beklenmez. Düet kodu yazar ve birleştirir. Kodu yazmayan ayrı bir Claude oturumu, bağımsız denetçi, her PR'ı inceler ve dener; oyunun kodunu değiştirmez, birleştirmez. Ürün sahibi gerçek cihazlarda dener.
- **Birleşme koşulu:** Beş test PR'ın son hâlinde geçer, denetçinin engel saydığı bulgular kapanır, ürün sahibi o PR için izin verir. Denetim yalnızca yazıldığı baş için geçerlidir.
- **Sınır:** Yazan da denetleyen de Claude'dur; aynı yanılgıya ikisi de düşebilir. Bu yüzden ürün sahibinin gerçek cihaz denemeleri ve yayın kapısı olduğu gibi kalır.
- **Geri alma:** Ürün sahibi isterse ChatGPT incelemesi geri gelir; belgelerdeki dört cümle değişir.

## K-044 — Dik ekranda seri bitince de saha yerinde kalır

- **Durum:** Kod kabulü PR incelemesindedir (PR-32). #71'de yazılan kalan kusurun düzeltmesidir.
- **Neden:** Beşinci şuttan sonra "Yeniden oyna" düğmesi ve sonuç özeti alttaki kutuya ekleniyor, dik ekranda saha o anda küçülüyordu.
- **Yeni yerleşim:** Dik ekranda "Yeniden oyna" sahanın alt kenarının üstünde açılır; sahanın ve kutunun boyu değişmez. Yatay ekran aynıdır.
- **Özet:** Gol sayısı kutuda, kazanılan altın sahanın üstündeki satırda, yıldızlar ve söz sahada zaten görünür. Özet cümlesi dik ekranda yalnızca ekran okuyucuya kalır.
- **Değişmeyenler:** Düğmenin işi, seri akışı, ödül, kayıt ve şut.

## K-045 — Denetimin dört küçük düzeltmesi

- **Durum:** Öneri [bağımsız denetimden](https://github.com/rcfm5h7h89-commits/son-penalti/issues/1) (2 Ocak 2027). Kod kabulü PR incelemesindedir (PR-35).
- **Frikik tabelası:** "Gol 0 — Kalan şut 5" maç skoru gibi okunuyordu; aradaki çizgi kalktı.
- **Görevlerin sırası:** Ekranda mod, sonra hedef sırasıyla görünür (maçta 2, 3, 5, 8, 10). Kayıt, görevin `missionList` içindeki yerine bağlıdır ve değişmez; ilerleme ve alınmış ödüller aynı kalır. Sıra pencere açılırken kurulur, ödül alınınca satırlar yer değiştirmez.
- **Simge:** Görevler 📋 oldu; 🎯 yalnızca frikiktedir.
- **Almanca:** Frikikteki söz de düğme gibi "Aufgaben" der.
