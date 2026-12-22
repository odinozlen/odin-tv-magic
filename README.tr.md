# Odin TV Magic

### Akıllı TV'n yavaş, gereksiz uygulamalarla dolu ve kumanda yine kayıp mı? Üçünü de telefonundan çöz.

**Odin TV Magic, herhangi bir telefon tarayıcısını Android TV ve Google TV için hızlı bir kumandaya çevirir,
TV'nin belleğini tek dokunuşla boşaltır ve ön yüklü gereksiz uygulamaları kapatır. Telefona uygulama yok,
root yok, bulut yok; kendiliğinden yaptığı tek dış istek, günde bir kez GitHub'a güncelleme sormaktır ve onu
kapatabilirsin ([bütün istekler](SECURITY.md#requests-outside-your-network)).**

[English](README.md)

<p align="center">
  <img src="docs/images/phone-home-tr.png" width="250" alt="Ana sayfa: bellek, tek dokunuşla temizlik, uygulamalar ve kaynaklar">
  <img src="docs/images/phone-remote-tr.png" width="250" alt="Kumanda: yön tuşları, touchpad, ses, klavye">
  <img src="docs/images/phone-picture-tr.png" width="250" alt="Philips: görüntü tarzı, parlaklık, Ambilight">
</p>

- ⚡ **Eski TV yeni gibi:** tek dokunuşla bellek boşalt, hiç açmadığın ön yüklü uygulamaları kapat (her zaman geri alınır), reklamlı ana ekranı sade bir ekranla değiştir.
- 📱 **Koltuğun arasındakinden iyi bir kumanda:** yön tuşları, touchpad, klavye, ses, uygulama ve kaynak kısayolları. TV'deki karekodu okut, telefonunun ana ekranına gelsin.
- 🧙 **Yalnızca kumandayla kurulum:** TV'deki uygulama geliştirici modunu adım adım anlatır ve her ayar ekranını senin için açar.
- 🌈 **Philips sahiplerine ekstra:** Ambilight, görüntü tarzları, parlaklık ve Netflix'in %86'da takılmasına otomatik çözüm.
- 🔒 **Senin, yerel ve açık:** imzalı istekler, yalnızca TV ekranından eşleşme, MIT lisansı.

> 🤖 **Yapay zekâ kullanıyor musun?** Bu repoyu Claude, ChatGPT ya da Codex'e ver ve *"Odin TV Magic'i
> TV'me kur"* de. [AGENTS.md](AGENTS.md) asistana ne yapacağını ve neyi asla yapmayacağını anlatır.

<p align="center"><img src="docs/images/tv-setup.png" width="640" alt="TV'deki kurulum rehberi"></p>

## Özellikler

| | Her Android TV / Google TV | Philips Android TV (ek) |
|---|---|---|
| Kumanda: yön tuşları (dokun, kaydır, basılı tut), geri, ana ekran, menü, medya tuşları; gecikmesiz | ✅ | JointSpace ile |
| Ses ve sessiz | ✅ | gerçek hoparlör sesi |
| Şu an oynayan çubuğu, touchpad modu, etkin kaynak vurgusu, ilk kurulum akışı | ✅ | |
| Klavye: TV'deki arama kutularına yaz | ✅ (Latin harfler) | her dil |
| Uygulama aç (seçtiğin favoriler, ikonlarıyla) | ✅ | |
| Kaynaklar: TV yayını ("TV izleme") ve bağlı HDMI cihazları, adlarıyla (HDMI-CEC) | ✅ (girişi olan TV'ler) | |
| **Temizle**: arka plandaki uygulamaları, simgesi olan ön yüklüler dahil kapatır (TV girişlerine ve sistem parçalarına asla); ekrandakine, çalan müziğe ve AirPlay gibi alıcılara dokunmaz | ✅ | + sızdıran logger'ı yeniden başlatır |
| TV ekran görüntüsü | ✅ | |
| **TV görünümünü değiştir**: Projectivy ya da FLauncher'a geç (Play Store'dan kurar) ve geri al | ✅ | |
| **TV'yi hızlandır**: kapatılabilecek ön yüklü uygulamaları önerir, reklam ve takip olanlar işaretli gelir (asla silmez, tek dokunuşla geri alınır) | ✅ (ortak liste + Grundig/Beko, TCL, Sony, Hisense, Xiaomi için üretici listesi) | + test edilmiş Philips listesi |
| **AirPlay** olmayan TV'lere: iPhone, iPad ya da Mac ekranını, fotoğraf ve videolarını TV'de göster. Açık kaynak alıcıyı tek dokunuşla kur (sağlaması doğrulanır); sonra TV ile birlikte açılır | ✅ | |
| Sürpriz modu: 45 sn'lik "TV hacklendi" gösterisi (varsayılan kapalı) | ✅ | + Ambilight efektleri |
| Ambilight: aç/kapat, videoyu/müziği takip, 8 renk | | ✅ |
| Görüntü tarzı (Canlı, Doğal, Film, Oyun…), HDR / Dolby Vision listeleri dahil | | ✅ |
| Hazır ayarlı parlaklık | | ✅ |
| **Netflix %86'da takılıyor çözümü**: otomatik, 30 dk'da bir ([neden](docs/philips-netflix-freeze.md)) | | ✅ |

Panel Türkçe ya da İngilizce (telefonun diline göre, değiştirilebilir).

## Nasıl çalışır

```
 telefon tarayıcısı ──(imzalı HTTP, yalnızca yerel ağ)──▶ TV'deki Odin TV Magic ──▶ TV'nin kendi ADB'si (127.0.0.1)
                                                                          └──────▶ Philips JointSpace (127.0.0.1:1926)
```

Uygulama, TV'nin kendi hata ayıklama köprüsüyle (ADB) bir bilgisayarın yaptığı gibi, ama TV'nin içinden
(loopback) konuşur. Böylece root gerekmeden tuşlara basabilir, uygulama açabilir ve durumu okuyabilir.
Philips TV'lerde TV'nin yerel JointSpace API'sini de kullanır. TV ağının dışına yalnızca güncelleme denetimi,
sen açarsan kullanım raporu (ikisi de aşağıda) ve senin başlattığın indirmeler (güncelleme, AirPlay alıcısı) için
çıkar: [tam liste](SECURITY.md#requests-outside-your-network).

## Kurulum

**Gerekenler:** Android TV / Google TV (Android 8+) ve aynı Wi-Fi'da bir telefon. Telefonda yalnızca
tarayıcı lazım.

**Başlamadan bil:** Tam kurulum TV'nin hata ayıklama köprüsünü (ADB) açar. Ağındaki her cihaz bundan sonra TV'yi yönetmek için
*izin isteyebilir*; TV her biri için bir pencere gösterir. Yalnızca kendi başlattığına evet de ve bunu yalnızca güvendiğin ev
ağında kullan ([ayrıntı](SECURITY.md#what-you-must-do)). Panelin yaptığı değişiklikler geri alınabilir, ama uygulamayı kaldırmak
onları geri almaz: [önce şunu yap](#uygulamayı-kaldırmadan-önce).

**Telefonundan kullanırsın.** TV'deki uygulama yalnızca kurulumu ve bir karekodu gösterir; kumanda,
uygulamalar ve ayarlar telefonda açılır. Bilgisayar (ya da üzerindeki yapay zekâ asistanı) en fazla kurulum için gerekir.

1. **APK'yı kur:** [Releases](https://github.com/odinozlen/odin-tv-magic/releases/latest)'tan (doğrudan bağlantı:
   `https://github.com/odinozlen/odin-tv-magic/releases/latest/download/odin-tv-magic.apk`) ya da [derle](#derleme).
   İki yol da olur:
   - **TV'den, bilgisayarsız:** Play Store'dan *Downloader*'ı (AFTVnews) kur, **`odinozlen.com/tv`** yaz
     (son sürümün APK'sına kısa bağlantı) ve TV sorduğunda Downloader'ın uygulama yüklemesine izin ver.
   - **Bilgisayardan** (önce 2. adımdaki anahtarlar açık olmalı):
     ```bash
     adb connect <tv-ip>:5555
     adb install odin-tv-magic.apk
     ```
     ya da `scripts/tv.sh install <tv-ip>`. 5555 portu olmayan Google TV: önce bilgisayarını
     `adb pair <tv-ip>:<eşleştirme-portu>` ile eşle (Geliştirici seçenekleri › Kablosuz hata ayıklama › Eşleştirme koduyla cihaz eşle).
   Uygulama Play Store'da değil. Bu yüzden TV, *Downloader*'ın bilinmeyen uygulama yüklemesine izin verip vermeyeceğini sorar (izni
   sonra geri alabilirsin); Play Protect de uygulamayı önce taramak isteyebilir. Play Protect'i kapatma. Uygulamayı reddederse
   kapatmak yerine [bana yaz](https://github.com/odinozlen/odin-tv-magic/issues).
2. **TV'de "Odin TV Magic"i aç ve karekodu telefonunun kamerasıyla okut.** Panel telefonda açılır, telefon
   eşleşir; panel *temel mod*da başlar (aşağıda). Telefonun ana ekranına ekle ki karekodsuz, uygulama gibi
   açılsın: iPhone'da Safari *Paylaş › Ana Ekrana Ekle*; Android'de Chrome *⋮ › Ana ekrana ekle*.
   Bilgisayarda açılırsa panel önce telefon için yapıldığını söyler.
3. **Kurulumu telefonda tamamla.** Her seferinde bir adım gösterir, TV'ne göre menü yolunu yazar, biten adımı
   kendiliğinden işaretler; *Bu ekranı TV'de aç* düğmesi doğru ayar ekranını TV'de açar (TV'de Odin TV Magic açıkken).
   Yalnızca kumandayı kullanırsın, yaklaşık bir dakika:
   1. *Geliştirici modu:* *Hakkında*'da **Derleme**'ye (ya da *Android TV OS derlemesi*; Fire TV'de cihaz
      adına) 7 kez bas.
   2. *USB hata ayıklama:* *Geliştirici seçenekleri*'nde **USB hata ayıklama**'yı (TV'nde varsa **Ağ üzerinden
      hata ayıklama**'yı da) aç.
   3. *İzin:* TV *"Hata ayıklamaya izin verilsin mi?"* diye sorar. *Her zaman izin ver*'i işaretle, *İzin ver*'e bas.

   Ağ üzerinden hata ayıklama anahtarı olmayan Google TV / Android 12+: telefon bunun yerine **Kablosuz hata
   ayıklama**'yı ve eşleştirme kodunu ister. **Bu ağda her zaman izin ver**'i işaretle ki uygulama yeniden
   başlatmadan sonra onu tekrar açabilsin. Telefonun yok mu? TV ekranında aynı adımlar, her biri için bir düğmeyle var.
4. **Yalnızca Philips:** panelde *TV'de PIN göster*'e bas ve PIN'i gir (Ambilight ve diğerleri için).

**Temel mod (ADB kurulumundan önce).** Panel, Android'in her uygulamaya izin verdiği şeylerle şimdiden çalışır:
her TV'de ses ve oynat/duraklat. Philips'te PIN'den sonra ayrıca kumanda, klavye, uygulamalar, uyku, parlaklık
ve Ambilight (TV'nin kendi JointSpace API'siyle). Temizlik, kaynaklar, ekran görüntüsü, görüntü tarzı ve TV
araçları kurulum ister; panel o zamana kadar bunları soluk gösterir.

Yeniden başlatmadan sonra uygulama kendiliğinden açılır. Google TV'de kablosuz hata ayıklamayı da tekrar açar
(güvenilir olarak işaretlediğin bir Wi-Fi ağında çalışır).

## Güncellemeler

TV günde bir kez (GitHub'a ulaşamazsa saatte bir) en yeni sürümü sorar
(`https://api.github.com/repos/odinozlen/odin-tv-magic/releases/latest`; User-Agent `OdinTVMagic/<sürüm>`,
sen ya da TV hakkında başka hiçbir bilgi gitmez). Yeni sürüm varsa panelde *"1.0.x hazır – Güncelle"*, TV
ekranında da bir satır çıkar. Sen **Güncelle**'ye dokunmadan hiçbir şey kurulmaz. Dokununca TV APK'yı GitHub
sürümünden indirir, sürümdeki `odin-tv-magic.apk.sha256` dosyasıyla karşılaştırır, yüklü uygulamayla aynı
anahtarla imzalı olduğunu kontrol eder ve kendi ADB bağlantısıyla kurar (`adb install -r` gibi). Eşleşmiş
telefonlar ve ayarlar kalır; panel yaklaşık bir dakika sonra kendiliğinden yenilenir.

- **Kapatmak için:** panelde *Ayarlar › Güncellemeler ve gizlilik › Otomatik güncelleme kontrolü*. Kapalıyken GitHub'a hiç istek gitmez.
- **ADB kurulumu yoksa** (temel mod) panel kuramaz: TV'de *Downloader*'ı aç, `odinozlen.com/tv` yaz ve eski
  sürümün üzerine kur (ayarlar ve eşleşmiş telefonlar kalır). Bilgisayardan: `adb install -r odin-tv-magic.apk`.

## Kullanım raporu (varsayılan kapalı)

Panelin daha çok TV'de çalışması için *Ayarlar › Güncellemeler ve gizlilik › Kullanım raporu gönder*
anahtarını açabilirsin. Sen açana kadar **kapalıdır**. Açıkken TV günde en fazla bir kez
`https://odinozlen.com/tv/report` adresine yalnızca şu alanları içeren küçük bir JSON gönderir:

- rastgele bir kimlik (anahtarı açınca üretilir, kapatınca silinir). Aynı TV'nin raporlarını birbirine bağlar
  ama kim olduğunu göstermez,
- uygulama sürümü, TV'nin üreticisi, markası, modeli ve Android sürümü, TV türü (Android TV / Google TV),
  TV'nin dili,
- kurulum adımı ve panelin TV bağlantısının (ADB) çalışıp çalışmadığı,
- hangi hızlandırma listesinin seçildiği ve **panelin kendi listelerindeki** paketlerden hangilerinin kapalı olduğu,
- Philips'te panelin parlaklık ayarını okuyup okuyamadığı.

İsim, yüklediğin uygulamalar, telefonlar ya da izlediğin hiçbir şey gitmez. IP adresin rapora yazılmaz; her web
isteğinde olduğu gibi sunucuyu barındıran Cloudflare onu görür ve günlüklerinde bir süre tutabilir. Raporlar 12 ay
sonra silinir; daha önce silinmesini istersen *Ne gönderiliyor* ekranındaki kimliği anahtarı kapatmadan önce bana
gönder. Gizlilik sayfası: [odinozlen.com/gizlilik](https://odinozlen.com/gizlilik/). TV'nin ne gönderdiği
[`Reporter.java`](app/src/com/odin/tvpanel/Reporter.java) içinde; anahtarı kapatınca hemen durur.

## Güvenlik

Kurmadan önce oku. Ayrıntılar: [SECURITY.md](SECURITY.md).

- **Eşleştirme:** Yalnızca TV ekranını gören bir telefon eşleşebilir. 6 haneli kod tek kullanımlık,
  yalnızca o ekran açıkken geçerlidir. Doğru kod girilmeden yapılan 5 denemeden sonra o telefon ekran yeniden açılana
  kadar engellenir; toplam 20 denemeden sonra 10 dakika kimse eşleşemez.
- **İmzalı istekler:** Telefon ve TV, koddan 256 bitlik bir anahtar üretir (SPAKE2); ne kod ne anahtar ağdan
  geçer. İstekler bu anahtarla (HMAC-SHA256), zaman damgası ve tek kullanımlık değerle imzalanır; kaydedilen
  istekler tekrar oynatılamaz.
- **Neye karşı korumaz:** Panel düz HTTP kullanır. Ağ trafiğini kaydedebilen biri TV'nin yanıtlarını ve paneldeki
  klavyeyle yazdıklarını okuyabilir (şüphen varsa şifreleri oradan yazma); trafiği değiştirebilen bir saldırgan
  sayfanın kendisini de değiştirebilir.
- **Tarayıcı korumaları:** DNS rebinding koruması (Host yalnızca IP), CORS yok, sıkı Content-Security-Policy.
- **Evde kullan.** Ağ/kablosuz hata ayıklama, ağdaki her cihaza TV'yi yönetmek için *izin isteme*
  imkânı verir. **Senin başlatmadığın bir "Hata ayıklamaya izin ver" penceresini asla onaylama.**
  Ortak ağlarda kullanma, modemde 5555 / 8080 portlarını asla dışarı açma.
- Telefonları istediğin zaman kaldır: panelde *Ayarlar › Eşleşmiş telefonlar* ya da TV ekranında
  *Tüm telefonları unut*.
- **Güncellemeler** yalnızca sen *Güncelle*'ye dokununca, yalnızca sürümün SHA-256 dosyasıyla eşleşen ve yüklü
  uygulamayla aynı anahtarla imzalı bir APK ise kurulur. Günlük denetim kapatılabilir ([Güncellemeler](#güncellemeler)).

## Sorun giderme

- **"Hata ayıklamaya izin verilsin mi?" penceresi çıkmıyor ya da geri gelmiyor:** TV'deki kurulum ekranında *Pencereyi tekrar
  göster*'e (ya da panelde *Tekrar kontrol et*'e) bas. Yine çıkmazsa önceki pencere cevapsız kapanmıştır; Android, Geliştirici
  seçenekleri'nde *USB hata ayıklama*'yı kapatıp açana kadar yenisini göstermez. O da olmazsa bilgisayardan bir kez
  `adb tcpip 5555` çalıştır (TV'nin ADB'sini yeniden başlatır) ve *Tekrar kontrol et*'e bas.
- **Kurulum düğmesi ayar ekranını açmıyor** (bazı markalar gizler): adım, bunun yerine kullanılacak menü yolunu gösterir.
- **macOS'ta `adb connect` "No route to host" diyor ama TV ping'e cevap veriyor:** macOS o programın yerel ağa
  erişimini engelliyor. *Sistem Ayarları › Gizlilik ve Güvenlik › Yerel Ağ*'da terminaline izin ver ya da
  `adb kill-server` yapıp adb'yi izinli bir terminalden yeniden başlat.
- **Philips: PIN çıkmıyor ya da Ambilight tepki vermiyor:** panel nedenini söylüyor (TV eşleştirmeyi
  reddetti, JointSpace yanıt vermiyor ya da TV komutu yok saydı). *Görüntü › Philips tanı bilgisi*'ni aç,
  metni kopyala ve [hata bildirimine](https://github.com/odinozlen/odin-tv-magic/issues) ekle: yalnızca TV
  modelini, Android sürümünü ve JointSpace API'sinin bildirdiklerini içerir. Yeni Philips Google TV
  yazılımları henüz test edilmedi.
- **AirPlay: TV iPhone'da görünmüyor:** Ana sekmede ya da *Ayarlar*'da *AirPlay*'e dokun. *Açık · bağlanmaya
  hazır* ise alıcı çalışıyordur; açılan pencere iPhone'daki üç adımı gösterir (aynı Wi-Fi, Denetim Merkezi ›
  *Ekran Yansıtma*, orada yazan adı seç; varsayılan *Android AirPlay*). *Kapalı* ise *Aç*'a dokun. TV'de uygulamanın adı *AirPlay
  Server*'dır (Uygulamalar'da); açık kalması gerekmez.
  iPhone bağlanıyor ama TV'de görüntü yoksa Odin TV Magic'i güncelle, sonra iPhone'da AirPlay'i kapatıp aç.
  Video için uygulamadaki AirPlay simgesini kullan (YouTube, Fotoğraflar): ekran yansıtma bazı TV'lerde
  senkrondan kayabilir, uygulama içi AirPlay senkron kalır.
- **Panel çalışıyordu, şimdi telefon TV kapalı ya da bu ağda değil diyor ama TV açık:** modem TV'ye başka bir adres vermiş.
  TV'de *Odin TV Magic*'i açıp karekodu yeniden okut. Bir daha olmaması için modeminde TV'ye sabit adres ayır.
- **Güncelleme sırasında elektrik kesildi, uygulama yok oldu:** Android, o anda değiştirilen bir uygulamayı kaybedebilir.
  Yeniden kurup telefonunu eşleştir.
- **Uygulamalar "internet yok" diyor ama ağ çalışıyor:** TV'nin saati yanlış, TLS başarısız oluyor. Otomatik
  tarih ve saati aç (`adb shell settings put global auto_time 1`).
- **Google TV yeniden başlayınca bağlantı kopuyor:** *Kablosuz hata ayıklama*'da *Bu ağda her zaman izin ver*'in
  işaretli olduğundan emin ol; uygulama onu yalnızca güvenilir Wi-Fi ağlarında tekrar açabilir.

## Debloat (isteğe bağlı)

Ön yüklü uygulamaları kapatmak bellek açar ve takibi durdurur. Paneldeki *TV'yi hızlandır* bunu kısa,
gözden geçirilmiş bir listeyle yapar: ortak Android TV listesi ve TV'ne göre kendiliğinden seçilen üretici listesi:
[Philips](debloat/philips-android11.txt) (yalnızca Android TV 11; 50PUS8507'de test edildi; kapatılınca TV'yi bozan paketler:
[philips-keep.txt](debloat/philips-keep.txt)), [Grundig / Beko](debloat/arcelik.txt), [TCL](debloat/tcl.txt),
[Sony](debloat/sony.txt), [Hisense](debloat/hisense.txt) ve [Xiaomi](debloat/xiaomi.txt). Üretici listeleri,
[cleanyourtv](https://github.com/Gathin23/cleanyourtv)'nin test edilmiş listelerinde birkaç TV'de sorunsuz
kapatılanları alır. Grundig / Beko, TCL, Sony, Hisense ve Xiaomi listelerini gerçek TV'de kendim denemedim: az az kapat,
her seferinde kaynakları, sesi ve kumandayı kontrol et. Bilgisayardan:

```bash
scripts/tv.sh baseline <tv-ip>                                  # önce mevcut durumu kaydet
scripts/tv.sh disable  <tv-ip> debloat/philips-android11.txt    # yalnızca disable-user, kayıtlı
scripts/tv.sh restore  <tv-ip>                                  # hepsini geri al
```

Asla kaldırma (uninstall) yapılmaz. Listeyi önce düzenle, kullandıklarını çıkar.

### Uygulamayı kaldırmadan önce

Odin TV Magic'in yaptığı değişiklikler TV'de kalır. Önce kapattığın uygulamaları geri aç
(*TV'yi hızlandır*); başka bir ana ekran seçtiysen panelde *Orijinal ana ekranı geri getir* düğmesine bas. Kaldırdın bile mi?
Yeniden kurup aynısını yap; kapatılan uygulamalar listede durur. Ya da bilgisayarla: `adb shell pm list packages -d`
kapalı olanları gösterir, `adb shell pm enable <paket>` geri açar.

**Daha fazlası mı?** Debloat ve ana ekran için bu projeler daha ileri gider; panel onlarla birlikte çalışır:
[cleanyourtv](https://github.com/Gathin23/cleanyourtv) (170+ model için test edilmiş listeler),
[Tellyscope](https://github.com/man15h/tellyscope) (Android telefondan yönetim),
[Projectivy Launcher](https://play.google.com/store/apps/details?id=com.spocky.projengmenu) ve
[FLauncher](https://github.com/svrooij/flauncher) (alternatif ana ekranlar).

## Derleme

Android Studio ya da Gradle gerekmez. Linux veya macOS:

```bash
scripts/setup-toolchain.sh   # sabit sürümlü JDK 17 + Android SDK, sağlamaları doğrulanır
scripts/build.sh             # -> build/odin-tv-magic.apk
scripts/test.sh              # TV gerektirmeyen testler (Node 20+)
```

Sürümlerde iki dosya yüklenir: `odin-tv-magic.apk` ve `odin-tv-magic.apk.sha256`
(`shasum -a 256 odin-tv-magic.apk`); uygulama içi güncelleme sağlama dosyası olmayan sürümü kurmaz.

**Bir sürümü kendin doğrula:** etiketini derle (`git checkout v1.0.8`), kendi APK'nı ve yayınlananı aç. Sabitlenmiş araçlarla
`META-INF` içindeki imza dışında her şey aynıdır.

## Uyumluluk

Bir sürümden önce emülatörlerde uçtan uca bir test çalışır: kurulum, ADB onayı, telefon eşleştirme, güvenlik
kontrolleri, uygulamalar, kumanda, ses, ekran görüntüsü, klavye, temizlik, launcher, hızlandırma ve geri alma, yedek
port, yeniden başlatma sonrası açılma. 1.0.8 sonuçları:

| Sistem | Sonuç |
|---|---|
| Android TV 12, 13, 14 ve 16 (emülatör) | bütün denetimler geçti (96–98) |
| Google TV 12, 13, 14 ve 16, 16 KB bellek sayfalı olan dahil (emülatör) | bütün denetimler geçti (96–98) |
| Android 11, 9 ve 8 (telefon imajları) | ses donanımı isteyen ses tuşları dışında hepsi |
| Diğer markaların listeleri ve sahte bir Philips TV (emülatör) | 50 testin 50'si |
| Philips 50PUS8507 (Android TV 11, gerçek TV) | Tüm özellikler, en son 1.0.4 ile denendi |

"Hata ayıklamaya izin ver" penceresi cevapsız kapatılırsa Android onu bazen *USB hata ayıklama* kapatılıp açılana kadar
yeniden göstermez; TV ekranı ve telefon bunu söyler. Emülatörde denenemeyenler: HDMI girişleri, Ambilight ve
görüntü ayarları, HDMI ARC üzerinden ses. Uygulamayı başka bir TV'de denersen modeli ve nelerin çalıştığını yazan bir
[kısa bildirim](https://github.com/odinozlen/odin-tv-magic/issues/new/choose) çok işe yarar.

- **Android 8 ve üstü.** Saf Java, yerel kod yok: 32/64 bit ARM ve x86'da çalışır.
- **Bağlantı:** Çoğu TV'de *USB hata ayıklama*yı açmak yeterli; TV'lerde USB veri bağlantısı olmadığı için ADB ağdan dinler. Bazı TV'lerde ayrıca *Ağ üzerinden hata ayıklama* anahtarı vardır. Android 12+ panelden eşleştirme koduyla *Kablosuz hata ayıklama* da kullanabilir.
- **HDMI çubuklar ve soundbar'lar:** Android'in ses seviyesi sabitse (Chromecast tipi çubuklar, HDMI ARC üzerinden ses) panel − / + / sessiz düğmelerini gösterir. Bunlar kumandanın ses tuşlarını TV'ye ya da soundbar'a iletir.
- **Port:** Panel 8080'i kullanır. Başka bir uygulama (Kodi, medya sunucusu…) onu tutuyorsa bir sonraki boş porta geçer ve yeni adresi TV'de gösterir.
- **Philips'e özel** özellikler (Ambilight, görüntü tarzı, logger bekçisi) yalnızca Philips TV'lerde görünür.
  Ambilight ve görüntü için bir kez eşleştirme gerekir: Ambilight kartında *TV'de PIN göster*. TV Ambilight
  bildirmiyorsa kart gizlenir; TV'nin JointSpace arayüzü yanıt vermiyorsa panel bunu söyler.

## Teşekkürler

- Philips JointSpace protokolü ve eşleştirme: [pylips](https://github.com/eslavnov/pylips), [ha-philipsjs](https://github.com/danielperna84/ha-philipsjs)
- Telefon eşleştirmesi ve kablosuz hata ayıklama için SPAKE2: [BoringSSL](https://boringssl.googlesource.com/boringssl/)'den (Apache-2.0) yazıldı, protokol AOSP `adb`'den
- Karekodlar: [Nayuki QR Code generator](https://www.nayuki.io/page/qr-code-generator-library) (MIT)
- Üretici debloat listeleri: [CleanYourTV](https://github.com/Gathin23/cleanyourtv)'nin model bazında test edilmiş listelerinden seçildi (MIT)
- Benzer fikir, farklı kapsam: [TV Remote](https://github.com/Legvan/tv-remote)

Lisanslar için [NOTICE](NOTICE)'a bak. AirPlay alıcısı kendi lisansı olan ayrı bir uygulamadır
([kaynağı](https://github.com/jqssun/android-airplay-server)); bu APK'nın içinde değildir. Philips ve Ambilight, Koninklijke
Philips N.V.'nin, AirPlay ise Apple Inc.'in ticari markasıdır; diğer adlar sahiplerinindir. Bu proje hiçbiriyle bağlantılı değildir.

## Katkı

Sorun bildirimi, TV'ndeki sonuçlar ve kod katkısı: [CONTRIBUTING.md](CONTRIBUTING.md). Türkçe yazabilirsin.

## Yapan

**Odin Enes Özlen** ([@odinozlen](https://github.com/odinozlen)) · [hi@odinozlen.com](mailto:hi@odinozlen.com) · [github.com/odinozlen](https://github.com/odinozlen)

## Lisans

[MIT](LICENSE)
