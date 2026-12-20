# SahneKit ile ilk videon

## Hızlı başlangıç

Bilgisayarında ZIP dosyasını çıkar ve **dist** klasöründeki **SahneKit.html** dosyasını Chrome veya Edge ile aç. Düzenleyiciyi kullanmak için üyelik, API anahtarı veya bir model indirmen gerekmez.

1. **Metinden oluştur** düğmesine bas. Her satıra bir sahne yaz. Başlığı açıklamadan dikey çizgiyle ayırabilirsin. Bir paragraf yapıştırırsan araç cümleleri otomatik ayırır. “Dünya”, “Güneş” veya “müzik” gibi sözcükleri bulduğunda ilgili hareketli arka planı seçer.
2. **Sahneleri oluştur** seçeneğine bas. Örnek projeyi değiştirdiysen önce **Kaydet** ile JSON kopyası alabilirsin.
3. Soldaki listeden sahneyi seç. Sağda başlığı, açıklamayı, süreyi ve arka planı düzenle. **Fotoğraf ekle** ile kendi görselini kullan. Dört hazır arka plandan birini seçersen sahnedeki fotoğraf kaldırılır.
4. Üstteki biçim seçiciden dikey Reels ve Shorts için **9:16**, yatay videolar için **16:9**, kare gönderi için **1:1** seç.
5. **Müzik ve ses** alanında hazır müzik seçebilir veya **Ekle** ile bir seslendirme ya da müzik dosyası yükleyebilirsin. Aynı anda tek ses kanalı kullanılır. Yüklediğin ses baştan başlar. Videodan uzunsa kesilir, kısaysa kalan bölüm sessiz kalır.
6. **Dışa aktar → Videoyu oluştur** yolunu izle. İşlem bittikten sonra beliren indirme düğmesine tıkla. Tarayıcının kodlayıcısına göre MP4 veya WebM alırsın. SRT seçeneği ekrandaki metne göre altyazı oluşturur. Ses kaydını dinleyip yazıya çevirmez.

### İlk deneme

```text
Bir soruyla başla | Bugün ne öğrenmek istersin?
Küçük bir hedef seç | Bir konuda üç cümle yaz.
Kendini dene | Şimdi notlarına bakmadan anlat.
```

## Düzenleme

- Projenin adını üstteki kalem simgesinin yanından değiştir. **Seri adı** videonun sol üstünde görünür. Bu alanı boş bırakabilirsin.
- **+** yeni sahne açar. Listedeki oklar seçili sahneyi taşır. Yanlarındaki düğmeler sahneyi çoğaltır veya siler. Üstteki geri al simgesi son 12 düzenleme adımını saklar.
- **Kaydet** projenin JSON dosyasını indirir. **Aç** daha önce kaydettiğin dosyayı içe aktarır. Kayıtlar görsellerini ve sesini içerdiğinden dosyayı paylaşmadan önce kontrol et.
- Metin kutusu dışında boşluk tuşuyla veya önizlemeye tıklayarak videoyu oynatıp duraklatabilirsin. Zaman çizelgesindeki işareti sürükleyerek istediğin ana geç.
- Bir projede 24 sahneye kadar çalışabilirsin. Sahne süresi 2–12 saniye, başlık 68, açıklama 160 karakterle sınırlı. 20 MB’a kadar JPEG, PNG ve WebP ile 16 MB’a kadar ses kabul edilir. Proje toplam boyutu da sınırlı. Uzun işler için birkaç ayrı proje hazırlayabilirsin.

## DundarAI Anadolu 1 ile kullanım

Bu ek, bilgisayardaki Python sürümüne yöneliktir. İnternet sitesini ve Android uygulamasını değiştirmez. Mevcut Anadolu 1 paketi ve Python 3.10 veya üzeri gerekir.

1. **dist/SahneKit-Anadolu.zip** arşivini aç. İçindeki **SahneKit** klasörünü, Anadolu 1’in **baslat.py** dosyasının bulunduğu dizine kopyala.
2. Açık bir Anadolu 1 oturumu varsa kapat. Windows’ta yeni **SahneKit** klasöründeki **BASLAT.bat** dosyasını aç. Linux’ta Anadolu 1 klasöründen `python3 -B SahneKit/SahneKit.py` çalıştır.
3. Sohbette bir soru sor. Yanıtın altındaki video simgesine bas. Yalnızca seçilen yanıt yerel düzenleyicinin yeni sekmesine aktarılır. Metni gözden geçirip **Sahneleri oluştur** seçeneğine bas.
4. Eski görünüm için her zamanki başlatıcıyı aç. Kaldırmak istersen eklediğin **SahneKit** klasörünü kaldırabilirsin. Orijinal uygulamanın dosyaları değişmez.

## Sorun giderme

Tarayıcı WebM seçiyorsa MP4 için [komut satırı seçeneğine](../README.md#rendering-and-development) bak. Dışa aktarma sırasında sekmeyi önde tut. Donma olursa 720p seç, diğer sekmeleri kapat ve süreyi kısalt. Bir ses biçimi açılamıyorsa MP3 veya WAV dene. Otomatik kaydetme yoktur.

**DundarAI ile geliştirilmiştir.** Örnek derste Anadolu 1’in “Güneş niye doğuyor?” yanıtından yararlanıldı.
