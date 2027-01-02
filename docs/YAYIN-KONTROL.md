# Yayın kontrol listesi

Otomatik testlerin yapamadığı işler buradadır. Hepsi `ROADMAP.md` içindeki yayın kapısının parçasıdır ve hepsi bitmeden Poki'ye başvurulmaz (K-012).

- **Kim:** 📱 telefonu olan biri, 👥 oyunu ilk kez oynayan biri, 🔧 Düet veya bağımsız denetçi, ✋ ürün sahibi ve ailesi.
- **Nerede:** https://rcfm5h7h89-commits.github.io/son-penalti/
- **Sonuç nasıl yazılır:** Ekrandaki sürüm numarası (sahanın hemen üstündeki satırda, ortada), bölüm numarası, cihaz ve tarayıcı adı, ne görüldüğü. Kişisel bilgi (ad, yaş, telefon numarası) yazılmaz, çünkü depo herkese açıktır.
- **Bir madde ne zaman işaretlenir:** Biri gerçekten denediğinde. Simülasyon veya bilgisayardaki telefon görünümü sayılmaz.
- **Birleştirmek yayımlamaktır:** `main`'e birleşen her PR birkaç dakika içinde yukarıdaki adreste görünür. Bu yüzden birleştirme, bağımsız denetimden (K-043) sonra ürün sahibinin o PR için açık onayını bekler. Poki'ye başvuru ayrıca sorulur.

## Son durum (2 Ocak 2027)

**Otomatik testlerin her PR'da denetledikleri** 🔧. Bir PR, Node 22, Node 24, Chromium, Firefox ve WebKit işlerinin beşi de kendi son hâlinde yeşil olmadan hazır sayılmaz.

| Alan | Ne denetleniyor | Nerede bakılır |
|---|---|---|
| Kaydırarak şut | Ana oyun, maç, kurtarış ve frikik; yön ve şut düğmesi olmaması; dokunuşun, tuşların ve yarım hareketin şut atmaması | `nisan`, `akis` testleri |
| Ekranlar | 320×568'den 1920×1080'e 13 ekran, beş dil: taşma, kesilen yazı, en az 44 px düğme, kale ve topun görünmesi | `yerlesim.js` |
| Kayıt ve ödül | Eski kayıtlar, altın, ürünler, yarım turnuva, çift ödül olmaması | `kayit`, `mac`, `koleksiyon` testleri |
| Spiker ve ses | Dil, erkek ses önceliği, tek konuşma, tek ses düğmesi; beş dilin kayıtlarının tam, doğru olayda ve inmezse yedekli çalması | `spiker`, `ses`, `kayitli-spiker` testleri |
| Akıcılık | Çizim bütçesi ve bellek, sunucuda; telefonun yerine geçmez | `cizim.js` |

Hangi sürümün yayında olduğu ve içinde ne bulunduğu [DURUM.md](DURUM.md) dosyasındadır. Bir madde, ekrandaki sürüm numarası o dosyadakiyle aynıysa denenir.

**Denenenler:**

| Tarih | Ne | Sonuç | Eksik kalan |
|---|---|---|---|
| 2 Ocak 2027'de bildirildi | Ürün sahibi oyunu Android ve iPhone'da denedi | "Sorun yok" | Denenen sürüm, cihaz modelleri, güç yüzdeleri ve spiker sesi yazılmadı |
| 2 Ocak 2027 | Ürün sahibi bilgisayarda denedi | Balon çıkmadı. Yayındaki sürümde balon yok (`c0ce2cf`); önceki gün görülenler #70'in önizlemesinden olabilir | Balon #70 yayına girince yeniden denenecek |

Bu sonuç genel bir "sorun yok" olduğu için aşağıdaki maddeler tek tek işaretlenmedi.

**Ürün sahibinin yapacağı en kısa deneme, yaklaşık 15 dakika.** Bir iPhone ve bir Android'de:

1. Ana oyunda bir seri, bir maç ve bir frikik serisi oyna (bölüm 1 ve 2).
2. Yavaş, normal ve hızlı kaydırıp ekrandaki yüzdeleri yaz (bölüm 1, güç).
3. Sesi açıp spikeri Türkçe ve İngilizce dinle (bölüm 3).
4. Turnuvanın ortasında sayfayı kapatıp yeniden aç (bölüm 4).
5. Oyunu ilk kez gören en az üç kişiye ver, yardım etmeden izle (bölüm 5).

Poki başvurusu için 6, 7 ve 8. bölümler de gerekir.

## 1. Telefonda ilk bakış 📱

Bir Android ve bir iPhone'da, dik ve yatay. Yaklaşık 10 dakika.

- [ ] Sayfa kaymıyor; kale ve top aynı anda görünüyor (K-015). Dik ekranda sahanın yanlarının kırpılması bilerektir (K-035).
- [ ] Ekranda yön veya şut düğmesi yok; şut yalnızca kaydırarak çekiliyor (K-035).
- [ ] Üstteki mod düğmelerine ve pencerelerin düğmelerine rahat basılıyor, yanlış düğmeye basılmıyor (K-028).
- [ ] Şutun sonucu yazılınca ve seri bitince saha küçülüp büyümüyor (#71, #79). Dik ekranda "Yeniden oyna" sahanın alt kenarında açılıyor, kaleyi ve yıldızları örtmüyor (K-044).
- [ ] Yazılar okunuyor.
- [ ] Telefonu çevirince oyun kaldığı yerden sürüyor. Yarım saniyeyi bulan donma varsa yaz (#21).
- [ ] Güç (K-036): yavaş, normal ve hızlı kaydırmanın her birini beşer kez dene, ekrandaki yüzdeyi yaz. Aynı hareket yakın yüzde veriyor mu; küçük hareket yanlışlıkla sert şut oluyor mu? Eşikler bu deneme yapılana kadar geçicidir.
- [ ] Kaydırma (K-035): parmak nereye giderse top oraya gidiyor; kısa dokunuş, topa geri dönme ve ikinci parmak şut atmıyor. Dar ekranda kale ve top hep görünüyor. Tablette de dene.
- [ ] Balon avı (#70 yayına girince, K-039): ikinci ve dördüncü şutta kalede balon çıkıyor, balona çarpıp giren gol +3 altın yazıyor. Android ve iPhone'da kısa bir seri yeter.

## 2. Akıcılık 📱

- [ ] Beş penaltı, bir maç ve beş frikik takılmadan oynanıyor.
- [ ] Golde ağ dalgalanırken yavaşlama yok (K-030).
- [ ] Dükkândan stadyum değiştirince uzun bekleme yok.
- [ ] 10 dakika oynayınca telefon aşırı ısınmıyor, oyun yavaşlamıyor.
- [ ] Sayılar ölçüldü 🔧: çizim p95 en çok 8 ms, 60 FPS, bellek artmıyor (K-002, K-021). Aşılırsa çözünürlük sınırı 1×'e iner.

## 3. Ses ve spiker 📱

Sesi oyundaki düğmeden aç. Türkçe ve İngilizce, ayrı ayrı; vakit varsa İspanyolca, Almanca ve Fransızca da.

- [ ] Spiker seçili dilde konuşuyor, telaffuzu anlaşılıyor (K-022).
- [ ] Spiker doğal geliyor (K-038): parçalar kopuk değil, tonu uygun. Android ve iPhone'da, Türkçe ve İngilizce dinle.
- [ ] Spiker beş dilde de kayıttan konuşuyor (K-041): bir dilin sesi iPhone, Android ve bilgisayarda aynı kişi. Gol bağırışı coşkulu, son şut fısıltısı anlaşılır. Beğenmediğin sözü yaz; tek tek yeniden kaydedilebilir.
- [ ] Ses açıkken beşinci şuttan önce bekle: spiker "Kritik son şut" sözünü sen şutu çekmeden söylüyor. Frikikte "Son frikik" de öyle (K-042).
- [ ] İngilizce, Almanca, İspanyolca ve Fransızca kayıtlarda telaffuz ve tonlama doğal; o dili bilen biri dinledi (K-041).
- [ ] Spikerin düzeyi uygun, dil değişince ses yükselip alçalmıyor: tribünün ve düdüğün üstünde, kulağı tırmalamıyor (K-041).
- [ ] Mobil veriyle sesi ilk kez aç: oyun takılmıyor, spiker birkaç saniye içinde konuşmaya başlıyor (K-041).
- [ ] Her dilde en az 15 şut boyunca spiker hep aynı kişi; araya cihazın eski sesi girmiyor (K-041). Girerse dili, cihazı, bağlantıyı ve kaçıncı şutta olduğunu yaz.
- [ ] Spiker hiç konuşmuyorsa cihazı ve dili yaz. Kayıt inmediyse ve cihazda o dilin sesi yoksa susması bilerektir; oyun ve efektler sürer (K-038).
- [ ] Hızlı şutlarda anonslar üst üste binmiyor.
- [ ] iPhone'da ilk şutta spiker duyuluyor. Duyulmuyorsa kaçıncı şutta başladığını yaz.
- [ ] Vuruş, ağ, düdük ve tribün doğal; spikeri bastırmıyor (K-023).
- [ ] Ses düğmesi hepsini kapatıyor. iPhone'un sessiz anahtarı açıkken ne olduğunu yaz.
- [ ] Şut havadayken başka uygulamaya geçip dönünce oyun aynı noktadan sürüyor (K-031).
- [ ] Arama gelince, ekran kilitlenince veya başka uygulamaya geçince ses susuyor; dönünce eski ses sürmüyor.

## 4. Kayıt 📱

- [ ] Altın kazan, sayfayı kapat, yeniden aç: altın ve ürünler duruyor (K-017).
- [ ] Koleksiyonda görünen ürün ile alınan ürün aynı (K-011).
- [ ] Oyunu iki sekmede aç, ikisinde de altın kazan: hiçbiri kaybolmuyor.
- [ ] Gizli sekmede oyun açılıyor ve oynanıyor.
- [ ] Turnuvanın ortasında ana ekrana dön, sonra devam et: skor aynı (K-026).
- [ ] Turnuvanın ortasında sayfayı kapat, yeniden aç, devam et: skor ve tur aynı (K-034).

## 5. Yeni oyuncular 👥

En az üç kişi. Yardım etmeden izle, sonra sor.

- [ ] İlk şutu kimse anlatmadan atabildi mi? İpuçları anlaşıldı mı (K-029)?
- [ ] Beş serideki gol sayısı yazıldı. Hedef: orta %35–50, kenar %55–70, üst köşe %65–80 (K-007).
- [ ] Kaçan şuttan sonra "Neden kaçtı?" sorusunu cevaplayabildi mi?
- [ ] Hızlı kaydırınca topun sertleştiğini ve sapabileceğini anladı mı (K-016, K-036)?
- [ ] 1,2 saniyelik bekleme sonucu görmeye yetti mi? İstemeden şut attı mı (K-025)?
- [ ] Frikikte baraj uyarısını anladı mı? Zayıf şutun baraja gitmesi haksız geldi mi (K-027)?
- [ ] Şut, kaleci ve top hareketleri doğal görünüyor mu (K-030)?
- [ ] 2, 5 ve 8 galibiyetlik görevler ne kadar sürdü (K-020)?
- [ ] Ödüller sevindirdi mi, ne almak istedi?
- [ ] Balonları ve sürprizleri fark etti mi, eğlendi mi? Kendiliğinden bir seri daha oynadı mı (K-039)?

## 6. Erişilebilirlik ve dil

- [ ] VoiceOver veya TalkBack ile bir seri ve bir frikik oynandı; sonuç okunuyor (K-019) 📱.
- [ ] "Hareketi azalt" açıkken oyun oynanıyor (K-030) 📱.
- [ ] İngilizce metinleri ana dili İngilizce olan biri okudu (K-018).
- [ ] İspanyolca, Almanca ve Fransızca metinleri ana dili o dil olan biri okudu (K-009); üçü de yayında ve okunmadı.

## 7. Tarayıcılar

- [ ] Safari (Mac veya iPhone) ve Firefox'ta gerçek cihazda bir seri, bir maç ve bir frikik oynandı 📱.
- [ ] Bütün otomatik testler, yayınlanacak sürümde yeşil 🔧.

## 8. Poki 🔧✋

- [ ] Başvuru günü Poki'nin resmî gereksinimleri bir kez daha okundu. Son okuma 2 Ocak 2027: [POKI.md](POKI.md); zorunlu dil yok.
- [ ] Poki'nin yapay zekâ kuralı biliniyor ve başvuruda nasıl anlatılacağına karar verildi ✋ ([POKI.md](POKI.md)).
- [ ] Oyun Poki Inspector'da denendi: 640×360, 836×470, 1031×580 ve telefon.
- [ ] Kayıt Poki çerçevesinde ve gizli sekmede denendi (K-017).
- [ ] Küçük resim seçildi ✋: üç aday [POKI.md](POKI.md) içinde.
- [ ] Ülke formalarının adı ve bayrağı Poki kurallarına uyuyor.
- [ ] SDK, duraklatma ve reklam yerleri için ürün sahibinin kararı alındı (K-006).
- [ ] Ürün sahibi ve ailesi başvuruyu onayladı ✋.

## Sonuçlar

| Tarih | Bölüm | Cihaz ve tarayıcı | Sonuç |
|---|---|---|---|
| | | | Henüz deneme yazılmadı. |
