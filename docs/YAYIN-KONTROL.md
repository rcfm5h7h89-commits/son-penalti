# Yayın kontrol listesi

Otomatik testlerin yapamadığı işler buradadır. Hepsi `ROADMAP.md` içindeki yayın kapısının parçasıdır ve hepsi bitmeden Poki'ye başvurulmaz (K-012).

- **Kim:** 📱 telefonu olan biri, 👥 oyunu ilk kez oynayan biri, 🔧 Düet veya ChatGPT, ✋ ürün sahibi ve ailesi.
- **Nerede:** https://rcfm5h7h89-commits.github.io/son-penalti/
- **Sonuç nasıl yazılır:** Bölüm numarası, cihaz ve tarayıcı adı, ne görüldüğü. Kişisel bilgi (ad, yaş, telefon numarası) yazılmaz, çünkü depo herkese açıktır.
- **Bir madde ne zaman işaretlenir:** Biri gerçekten denediğinde. Simülasyon veya bilgisayardaki telefon görünümü sayılmaz.

## 1. Telefonda ilk bakış 📱

Bir Android ve bir iPhone'da, dik ve yatay. Yaklaşık 10 dakika.

- [ ] Sayfa kaymıyor; kale, top ve "Şut çek" aynı anda görünüyor (K-015).
- [ ] Dokunduğun yer ile nişan aynı yerde (K-014).
- [ ] Oklara, güç çubuğuna ve düğmelere rahat basılıyor, yanlış düğmeye basılmıyor (K-028).
- [ ] Yazılar okunuyor.
- [ ] Telefonu çevirince oyun kaldığı yerden sürüyor. Yarım saniyeyi bulan donma varsa yaz (#21).
- [ ] Güç (K-036): yavaş, normal ve hızlı kaydırmanın her birini beşer kez dene, ekrandaki yüzdeyi yaz. Aynı hareket yakın yüzde veriyor mu; küçük hareket yanlışlıkla sert şut oluyor mu?

- [ ] Kaydırma (K-035): parmak nereye giderse top oraya gidiyor; kısa dokunuş, topa geri dönme ve ikinci parmak şut atmıyor. Dar ekranda kale ve top hep görünüyor. Tablette de dene.

## 2. Akıcılık 📱

- [ ] Beş penaltı, bir maç ve beş frikik takılmadan oynanıyor.
- [ ] Golde ağ dalgalanırken yavaşlama yok (K-030, PR-11a birleşince).
- [ ] Dükkândan stadyum değiştirince uzun bekleme yok.
- [ ] 10 dakika oynayınca telefon aşırı ısınmıyor, oyun yavaşlamıyor.
- [ ] Sayılar ölçüldü 🔧: çizim p95 en çok 8 ms, 60 FPS, bellek artmıyor (K-002, K-021). Aşılırsa çözünürlük sınırı 1×'e iner.

## 3. Ses ve spiker 📱

Sesi oyundaki düğmeden aç. Türkçe ve İngilizce, ayrı ayrı.

- [ ] Spiker seçili dilde konuşuyor, telaffuzu anlaşılıyor (K-022).
- [ ] Spiker doğal geliyor (K-038): parçalar kopuk değil, tonu uygun. Android ve iPhone'da, Türkçe ve İngilizce dinle; hangi sesin konuştuğunu yaz.
- [ ] Hızlı şutlarda anonslar üst üste binmiyor.
- [ ] iPhone'da ilk şutta spiker duyuluyor. Duyulmuyorsa kaçıncı şutta başladığını yaz.
- [ ] Vuruş, ağ, düdük ve tribün doğal; spikeri bastırmıyor (K-023).
- [ ] Ses düğmesi hepsini kapatıyor. iPhone'un sessiz anahtarı açıkken ne olduğunu yaz.
- [ ] Arama gelince, ekran kilitlenince veya başka uygulamaya geçince ses susuyor; dönünce eski ses sürmüyor.

## 4. Kayıt 📱

- [ ] Altın kazan, sayfayı kapat, yeniden aç: altın ve ürünler duruyor (K-017).
- [ ] Oyunu iki sekmede aç, ikisinde de altın kazan: hiçbiri kaybolmuyor.
- [ ] Gizli sekmede oyun açılıyor ve oynanıyor.
- [ ] Turnuvanın ortasında ana ekrana dön, sonra devam et: skor aynı (K-026).
- [ ] Turnuvanın ortasında sayfayı kapat, yeniden aç, devam et: skor ve tur aynı (K-034).

## 5. Yeni oyuncular 👥

En az üç kişi. Yardım etmeden izle, sonra sor.

- [ ] İlk şutu kimse anlatmadan atabildi mi? İpuçları anlaşıldı mı (K-029)?
- [ ] Beş serideki gol sayısı yazıldı. Hedef: orta %35–50, kenar %55–70, üst köşe %65–80 (K-007).
- [ ] Kaçan şuttan sonra "Neden kaçtı?" sorusunu cevaplayabildi mi?
- [ ] Güç arttıkça topun sapabileceğini halkadan anladı mı (K-016)?
- [ ] 1,2 saniyelik bekleme sonucu görmeye yetti mi? İstemeden şut attı mı (K-025)?
- [ ] Frikikte baraj uyarısını anladı mı? Zayıf şutun baraja gitmesi haksız geldi mi (K-027)?
- [ ] Şut, kaleci ve top hareketleri doğal görünüyor mu (K-030)?
- [ ] 2, 5 ve 8 galibiyetlik görevler ne kadar sürdü (K-020)?
- [ ] Ödüller sevindirdi mi, ne almak istedi?
- [ ] Balonları ve sürprizleri fark etti mi, eğlendi mi? Kendiliğinden bir seri daha oynadı mı (K-039)?

## 6. Erişilebilirlik ve dil

- [ ] VoiceOver veya TalkBack ile bir seri ve bir frikik oynandı; sonuç okunuyor (K-019) 📱.
- [ ] "Hareketi azalt" açıkken oyun oynanıyor (K-030) 📱.
- [ ] İngilizce metinleri ana dili İngilizce olan biri okudu (K-018). Eklenen her yeni dil için aynısı (K-009).

## 7. Tarayıcılar

- [ ] Safari (Mac veya iPhone) ve Firefox'ta gerçek cihazda bir seri, bir maç ve bir frikik oynandı 📱.
- [ ] Bütün otomatik testler, yayınlanacak sürümde yeşil 🔧.

## 8. Poki 🔧✋

- [ ] Poki'nin o günkü resmî gereksinimleri yeniden okundu; zorunlu diller doğrulandı.
- [ ] Oyun Poki Inspector'da denendi: 640×360, 836×470, 1031×580 ve telefon.
- [ ] Kayıt Poki çerçevesinde ve gizli sekmede denendi (K-017).
- [ ] Küçük resimler hazır.
- [ ] Ülke formalarının adı ve bayrağı Poki kurallarına uyuyor.
- [ ] SDK, duraklatma ve reklam yerleri için ürün sahibinin kararı alındı (K-006).
- [ ] Ürün sahibi ve ailesi başvuruyu onayladı ✋.

## Sonuçlar

| Tarih | Bölüm | Cihaz ve tarayıcı | Sonuç |
|---|---|---|---|
| | | | Henüz deneme yazılmadı. |
