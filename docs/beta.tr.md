# Beta: Odin TV Magic'i kendi TV'nde dene

[English](beta.md)

Teşekkürler! Uygulama emülatörlerde ayrıntılı test edildi, ama emülatörün HDMI girişi, hoparlörü ve üreticinin kendi
uygulamaları yok. Bunları yalnızca gerçek bir TV gösterebilir.

**Ne kadar sürer:** kurulum ve görevler yaklaşık 15 dakika, sonra bir hafta normal kullanım.

## Başlamadan önce

- **Bu bir beta.** Yeni sürümler gerçek TV'lerde çok az denendi. TV'ne şu sıra çok ihtiyacın varsa (misafir, maç, taşınma) daha
  sonra katıl.
- Kurulum, TV'nin hata ayıklama köprüsünü (ADB) açar. Yalnızca güvendiğin ev ağında kullan ve yalnızca kendi başlattığın
  *"Hata ayıklamaya izin verilsin mi?"* sorusuna evet de. Ayrıntı: [SECURITY.md](../SECURITY.md#what-you-must-do).
- Hiçbir uygulama silinmez, yalnızca kapatılır; hepsi geri açılır. [Bir şey ters giderse](#bir-şey-ters-giderse) bölümünü
  şimdiden bir kez oku.
- TV'nin markasını, modelini ve Android sürümünü not et: TV'de *Ayarlar › Sistem › Hakkında*.

## Görevler

Takıldığın yerde ne beklediğini ve ne gördüğünü yaz. "Bu adımı anlamadım" da çok değerli bir sonuçtur.

1. **Kur.** [README'deki kurulumu](../README.tr.md#kurulum) izle: TV'de *Downloader* › `odinozlen.com/tv`. Yardım almadan
   deneyebildiğin kadar dene.
2. **Eşleştir.** TV'deki karekodu telefonunla okut, telefondaki adımları bitir, paneli telefonunun ana ekranına ekle.
3. **Kumanda.** Yön tuşları, *Geri*, *Ana ekran*, ses ve sessiz. TV'deki bir arama kutusuna panelin klavyesiyle yaz.
4. **Kaynaklar.** TV'ne bağlı bir HDMI cihazı varsa panelden ona geç, sonra *TV ana ekranı* ile geri dön.
5. **Belleği boşalt.** Birkaç uygulama aç, sonra panelde *Belleği boşalt*'a bas. Ekrandaki video ya da müzik kesildi mi?
6. **Bir uygulamayı kapat ve geri aç.** *Ayarlar › TV'yi hızlandır › Kullanılmayan uygulamaları kapat*:
   - Önce listenin fotoğrafını çek.
   - Bütün işaretleri kaldır, hiç kullanmadığın **tek bir** uygulamayı seç ve kapat.
   - Hemen kaynakları, sesi, TV kumandasını ve ana ekranı dene.
   - *Kapatılanlar*'da **Aç**'a bas. Geri geldi mi?
   - Sorun yoksa birkaç tane daha kapatabilirsin. Her seferinde az kapat ve aynı dört şeyi yeniden dene.
7. **AirPlay** (iPhone, iPad ya da Mac'in varsa; TV'nde zaten varsa atla). *Ayarlar › AirPlay*'den kur, ekranını yansıt.
8. **Yeniden başlat.** *Ana › Araçlar › Yeniden başlat*'a bas. TV açılınca panel kendiliğinden bağlandı mı?
9. **Yalnızca Philips:** *TV'de PIN göster* ile eşleştir; Ambilight, görüntü tarzı ve parlaklığı dene.

**Bir hafta boyunca** TV'ni normal kullan ve paneli kumanda yerine dene. Yavaşlama, donma, kendiliğinden kapanma ya da panelin
bağlanamaması olursa saatini not et. Bu sürede bir güncelleme çıkarsa panelden *Güncelle*'ye bas ve sonucu yaz.

## Sonucu bildir

- GitHub hesabın varsa: [TV'mde çalışıyor / çalışmıyor formu](https://github.com/odinozlen/odin-tv-magic/issues/new?template=my-tv.yml).
  Bu sayfa herkese açıktır.
- Hesabın yoksa: [hi@odinozlen.com](mailto:hi@odinozlen.com) adresine TV modelini, Android sürümünü, telefonunu ve görev
  numaralarıyla sonuçları yaz.

Eşleştirme kodunu, PIN'i, IP adresini ve kişi ya da cihaz adlarını yazma; ekran görüntülerinde de görünmesinler.

## Bir şey ters giderse

Sırayla dene; işe yarayınca dur:

1. **Son kapattığını geri aç:** panelde *Ayarlar › TV'yi hızlandır › Kullanılmayan uygulamaları kapat › Kapatılanlar › Aç*.
2. **Ana ekranı değiştirdiysen:** panelde *Orijinal ana ekranı geri getir*.
3. **TV'yi yeniden başlat:** fişini çek, bir dakika bekle, tak. Güncelleme sürerken fişi çekme.
4. **Panel açılmıyorsa** TV'nin kumandasıyla: *Ayarlar › Uygulamalar › Tüm uygulamalar*'da kapalı uygulamayı bul ve
   *Etkinleştir*'e bas (menü adı markaya göre değişebilir).
5. **Bilgisayarla:** `adb shell pm list packages -d` kapalı olanları gösterir, `adb shell pm enable <paket>` geri açar.

Olmazsa **fabrika ayarlarına dönmeden önce** bana yaz: [hi@odinozlen.com](mailto:hi@odinozlen.com). Kapattığın uygulamaların
adlarını da ekle.

**Betayı bırakmak istersen:** [uygulamayı kaldırmadan önce](../README.tr.md#uygulamayı-kaldırmadan-önce) yaptığı değişiklikleri
geri al, sonra kaldır ve TV'nin geliştirici seçeneklerinde USB hata ayıklamayı kapat.
