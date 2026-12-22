"use strict";
/* Odin TV Magic: phone UI. Served by the app on the TV; talks only to that TV. */

/* ---------------- author ---------------- */
const AUTHOR = { name: "Odin Enes Özlen", handle: "odinozlen", email: "hi@odinozlen.com", repo: "https://github.com/odinozlen/odin-tv-magic" };

/* ---------------- i18n ---------------- */
const I18N = {
  en: {
    connecting: "connecting…", online: "online", offline: "unreachable", restarting: "restarting", sleeping: "asleep",
    "a.close": "Close", "a.voldown": "Volume down", "a.volup": "Volume up", "a.mute": "Mute", "a.playpause": "Play or pause", "a.rewind": "Rewind", "a.forward": "Fast forward", "a.dim": "Darker", "a.bright": "Brighter", "a.up": "Up", "a.down": "Down", "a.left": "Left", "a.right": "Right", "a.red": "Red", "a.orange": "Orange", "a.warm": "Warm white", "a.green": "Green", "a.cyan": "Cyan", "a.blue": "Blue", "a.purple": "Purple", "a.pink": "Pink", "a.code": "6-digit code", "a.pin": "PIN shown on the TV",
    "now": "Now: ", "tv.off": "TV is off or not on this network. If its address changed, scan the QR code on the TV again.", home_screen: "Home screen",
    "setup.title": "Finish the setup",
    "setup.basic": "Volume and play/pause already work. For the remote, apps, cleanup, inputs, screenshots and the TV tools, finish the setup below: about a minute with the remote.",
    "setup.basic.ph": "The remote, volume, apps and Ambilight already work. For cleanup, inputs, screenshots and the TV tools, finish the setup below: about a minute with the remote.",
    "needs.setup": "Needs the setup: Home tab › Finish the setup",
    "basic.remote": "The other remote keys need the setup: Home tab › Finish the setup.",
    "setup.wireless": "Connect with wireless debugging",
    "setup.pair": "Pair", "setup.retry": "Check again",
    "wz.step": "Step %s of 3", "wz.open": "Open this screen on the TV", "wz.open.prompt": "Show the window again on the TV",
    "wz.tv_closed": "First bring Odin TV Magic back on the TV (Back on the remote, or open it from the apps), then tap the button.",
    "wz.auto": "This step ticks itself off when it is done.",
    "wz.t.dev_off": "Turn on developer mode", "wz.t.adb_off": "Turn on USB debugging", "wz.t.net_off": "Turn on network debugging",
    "wz.t.checking": "Connecting to the TV…", "wz.t.approve": "Allow the connection on the TV",
    "wz.b.dev_off": "With the remote go to <b>%s</b>. On <b>Build</b> (or <b>Android TV OS build</b>) press OK 7 times.",
    "wz.b.dev_off.fire_tv": "With the remote go to <b>%s</b>. On the first row (your device name) press OK 7 times.",
    "wz.b.adb_off": "Go to <b>%s</b> and turn on <b>USB debugging</b>. If you also see <b>Network debugging</b>, turn that on too.",
    "wz.b.adb_off.fire_tv": "Go to <b>%s</b> and turn on <b>ADB debugging</b>.",
    "wz.b.net_off": "USB debugging is on, but the TV does not accept the connection over Wi-Fi yet. In <b>%s</b> turn on <b>Network debugging</b>.",
    "wz.b.checking": "One moment.",
    "wz.b.approve": "The TV asks <b>Allow debugging?</b> With the remote tick <b>Always allow</b>, then press <b>Allow</b>.",
    "wz.b.stuck": "The window does not come back: the TV still waits for an earlier one. In <b>%s</b> turn <b>USB debugging</b> off and on again; the window then appears.",
    "wz.wireless": "No <b>Network debugging</b> switch? Turn on <b>Wireless debugging</b> instead, choose <b>Pair device with pairing code</b> and type the 6-digit code from the TV here. Tick <b>Always allow on this network</b>.",
    "wz.p.about.android_tv": "Settings › Device Preferences › About", "wz.p.about.google_tv": "Settings › System › About",
    "wz.p.about.fire_tv": "Settings › My Fire TV › About",
    "wz.p.dev.android_tv": "Settings › Device Preferences › Developer options", "wz.p.dev.google_tv": "Settings › System › Developer options",
    "wz.p.dev.fire_tv": "Settings › My Fire TV › Developer options",
    "wz.done": "Setup done: everything is unlocked",
    uptime: "TV on for", free: "%s MB free of %s MB", logger: "Philips logger",
    clean: "Free up memory", "fl.val": "%s / 500", "ram.title": "Memory",
    "vol.ext": "TV / soundbar", "np.home": "Home", "np.label": "On screen now", "pad.buttons": "Buttons", "pad.touch": "Touchpad", "tpad.hint": "Swipe to move · tap for OK",
    "favs.lead": "Drag ≡ to change the order.", "favs.more": "More apps", "favs.none": "No apps on the home tab yet.",
    "ob.skipall": "Skip", "ob.next": "Continue", "ob.later": "Not now", "ob.done": "Start",
    "ob.tv.title": "Unlock everything", "ob.tv.text": "Three switches on the TV, about a minute with the remote. Follow the steps here; you can also do it later.",

    "ob.ph.title": "Ambilight and Philips features", "ob.ph.text": "Ambilight, picture style, brightness and an instant remote need a one-time pairing. Tap the button: the TV shows a 4-digit PIN, type it here.",
    "ob.home.title": "Add the remote to your phone", "ob.home.why": "Next time it opens with one tap, full screen like an app, no QR code needed.",
    "ob.apps.title": "Your apps", "ob.apps.text": "Tap the apps you want on the home tab.",
    "ob.done.title": "All set", "ob.done.text": "Remote, apps and settings are one tap away.",
    "src.home": "TV home", "src.home.sub": "Back to apps", "src.home.ok": "Home screen",
    "src.tv.sub": "Live TV", "clean.hint": "Closes apps waiting in the background. What is on screen keeps playing.",
    "src.back": "\"TV home\" takes you back",

    "a2hs.inapp": "You opened this inside another app, which may forget the pairing. Open <b>http://%s</b> in your phone's own browser (Safari or Chrome) and pair there.", "a2hs.ios": "<li>In Safari, tap <b>Share</b> <span class=\"ios-share\"></span> (bottom of the screen).</li><li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li>",
    "a2hs.android": "<li>In Chrome, tap <b>⋮</b> (top right).</li><li>Choose <b>Add to Home screen</b> (or <b>Install app</b>), then <b>Add</b>.</li>",
    "desk.title": "This panel is made for your phone",
    "desk.text": "Odin TV Magic is a TV remote and settings panel <b>for your phone</b>. The computer was only needed to install it.",
    "desk.s1": "Open <b>Odin TV Magic</b> on the TV.",
    "desk.s2": "Scan the QR code on the TV with your <b>phone camera</b>.",
    "desk.s3": "On the phone, add it to the home screen: it then opens like an app.",
    "desk.anyway": "Continue on this computer anyway",

    "made.by": "Made by %s",
    "upgrade.title": "Upgrade your TV", "upgrade.sub": "Add features your TV doesn't have.",
    "speed.lead": "Pre-installed apps you never open still run in the background and use memory.",
    "speed.row": "Turn off unused apps", "speed.sub.n": "%s suggestions · %s turned off",
    "airplay.builtin": "Built into this TV", "airplay.add": "Add",
    "home.atv": "Android TV home (original)", "home.gtv": "Google TV home (original)",
    "home.note": "On some TVs (e.g. Philips) the original home screen is turned off so your choice sticks. \"Restore\" turns it back on.",
    "speed.title": "Speed up your TV", 
    "speed.intro": "Turn off pre-installed apps you don't use. Nothing is deleted: you can turn every app back on here.",
    "speed.go": "Turn off selected", "speed.go.n": "Turn off %s apps", "speed.go.1": "Turn off 1 app", "speed.off": "Turned off", "speed.on": "Turn on",
    "speed.none": "Nothing left to suggest.", "speed.confirm.1": "Turn off 1 app? Afterwards check inputs, sound and the remote. You can turn it back on here.", "speed.confirm": "Turn off %s apps? Afterwards check inputs, sound and the remote. You can turn them back on here.",
    "speed.max": "At most %s at a time",
    "speed.auto": "Picked for your %s TV. Ads and tracking are ticked; the rest is up to you.",
    "speed.auto.none": "Ads and tracking are ticked; the rest is up to you.",
    "g.telemetry": "Tracking & logging", "g.ads": "Ads & promotions", "g.unused": "Rarely used", "g.online": "Philips online services",
    "g.regional": "Pre-installed regional apps", "g.preinstalled": "Pre-installed apps", "g.launcher": "Old home screen parts",
    "look.title": "Change your TV's look", "look.sub": "Switch to a clean home screen without ads and recommendations.",
    "home.install": "Install", 

    "airplay.desc": "Show your iPhone, iPad or Mac screen on the TV. ~%s MB.",
    "airplay.title": "AirPlay (screen mirroring)",
    "airplay.dl": "Downloading %s%", "airplay.installing": "Installing…", 
    "airplay.starting": "Starting…", "airplay.start": "Turn on",
    "ap.ready": "On · ready to connect", "ap.mirroring": "Connected · a device is showing its screen",
    "ap.off": "Off · iPhones cannot see the TV", "ap.missing": "Not installed", "ap.busy": "Being set up…",
    "ap.what": "Shows your iPhone, iPad or Mac screen on the TV, or plays a video from it on the TV.",
    "ap.how": "How to connect", "ap.s1": "Put the iPhone on the same Wi-Fi as the TV.",
    "ap.s2": "Open <b>Control Center</b> and tap <b>Screen Mirroring</b>.", "ap.s3": "Choose <b>%s</b> in the list.",
    "ap.tip": "Watching a video? Tap the AirPlay icon in the video app instead: the sound stays in sync.",
    "ap.off.why": "Turn it on and the TV shows up on iPhones again.",
    apps: "Apps", sources: "Sources", tools: "Tools", keyboard: "Keyboard", screen: "Screen", sleep: "Sleep", restart: "Restart",
    "no.apps": "No apps selected. Pick some in Settings.",
    volume: "Volume", muted: "Muted", "pad.hint": "Tap, swipe or hold", back: "Back", home: "Home", menu: "Menu", 
    "philips.title": "Pair once for Ambilight",
    "philips.intro": "Ambilight, picture style, brightness and an instant remote need a one-time pairing with the TV: tap the button, the TV shows a 4-digit PIN, type it here.",
    "philips.unreachable": "This TV's Philips interface (JointSpace) does not answer, so Ambilight and picture can only be set with the TV's remote.",
    "amb.need_pair": "Ambilight, picture style and brightness work after a one-time pairing with the TV: tap the button, the TV shows a 4-digit PIN, type it on the phone.",
    "amb.pair_first": "Pair first: tap \"Show PIN on TV\"",
    "diag.open": "Philips diagnostics", "diag.hint": "What the TV reports about its Philips interface. No addresses, names or keys. Copy it into your bug report.",
    "diag.copy": "Copy", "diag.copied": "Copied", "diag.select": "Selected: copy it with your phone's menu",
    "philips.start": "Show PIN on TV", "philips.enter": "Enter the PIN shown on the TV.", "philips.connect": "Connect",
    "pic.style": "Picture style", brightness: "Brightness", "b.night": "Night", "b.evening": "Evening", "b.day": "Day", "b.max": "Max",
    on: "On", off: "Off", "amb.video": "Video", "amb.music": "Music",
    "pic.applying": "Applying %s… the TV shows its quick menu for a few seconds",
    "pic.read": "Read styles from TV", "pic.none": "List not read yet",
    "pic.no_menu": "On this TV the picture style is changed with the TV's remote; brightness works here.",
    "pic.no_menu.nob": "On this TV the picture style is changed with the TV's remote.",
    "pic.no_bright": "On this TV model the panel cannot change the brightness: use the TV's remote (Settings › Picture).",
    "scene": "Cinema", "scene.desc": "%s + Ambilight", "scene.busy": "Setting up cinema mode…", "scene.ok": "Cinema mode ready",
    lang: "Language", favs: "Apps on the home tab", "styles.show": "Picture styles to show",
    party: "Party mode", "party.name": "Surprise",
    "party.desc": "A ~45 s \"the TV got hacked\" show for friends: alarm, hacker terminal, apps opening by themselves. Everything goes back to normal afterwards.",
    "party.sheet": "The TV acts \"hacked\": alarm, hacker terminal, apps opening by themselves. Your message appears at the end. About 45 seconds; you can stop it any time.",
    "party.msg": "This TV is under Odin's control 😎", "party.label": "> SURPRISE_", "party.running": "> RUNNING… STOP", "party.stop": "tap to put everything back",
    "party.go": "START", "party.started": "Show started", "party.stopped": "Back to normal",
    phones: "Paired phones", "this.phone": "this phone", remove: "Remove", adb: "TV connection",
    "adb.via": "Status: %s", "adb.via.classic": "through network debugging", "adb.via.tls": "through wireless debugging", about: "About",
    security: "Only phones paired on the TV screen can use the panel. Requests are signed; the key never leaves this phone. Use it only on your home network.",
    unpair: "Unpair this phone", "unpair.confirm": "Unpair this phone? You will need the TV screen to pair again.",
    "tab.home": "Home", "tab.remote": "Remote", "tab.picture": "Picture", "tab.settings": "Settings",
    "kb.hint": "Select a text field on the TV, type here and send. Handy for Netflix or YouTube search.", send: "Send",
    "shot.title": "Screenshot", "shot.hint": "Press and hold the image to save it. Protected content (e.g. Netflix) gives no image.", refresh: "Refresh",
    "pair.title": "Pair this phone",
    "pair.how": "On the TV open <b>Odin TV Magic</b> and scan the QR code with your phone camera, or enter the 6-digit code shown there.",
    "pair.go": "Pair", "pair.short": "Enter the 6-digit code", "pair.old": "This browser is too old to pair. Update it or use another one.", "pair.fake": "The answer did not come from your TV. Check the address on the TV screen and try again.", "paired": "Paired",
    "confirm.reboot": "Restart the TV?", "confirm.sleep": "Put the TV to sleep? The panel is unavailable until the TV is on again.",
    "hours": "%s h %s min", "days": "%s d %s h", "mins": "%s min",

    "styles.hint": "Hidden styles stay available on the TV remote.",


    "launcher.projectivy": "Customizable, fast, no ads. Most popular choice.", "launcher.flauncher": "Open source, minimal and free.", "home.restore": "Restore original home screen", "home.use": "Use", "home.current": "Current", 
    "home.none": "Only the stock home screen is installed. Install Projectivy Launcher or FLauncher from the Play Store, then choose it here.",
    "home.gtvnote": "Google TV: the original home stays on (turning it off can require a factory reset). If the Home button still opens Google TV, enable the \"override\" option inside your launcher's settings.",
    "home.confirm": "Make %s the home screen?", "home.restore.confirm": "Go back to the original home screen?",
    "upd.title": "Odin TV Magic %s is ready", "upd.text": "You have %s. Tap Update: the TV downloads it, checks it and installs it. Paired phones stay paired.",
    "upd.go": "Update", "upd.notes": "What's new", "upd.confirm": "Update Odin TV Magic to %s? The panel is gone for about a minute while the TV installs it.",
    "upd.basic": "Updating from the panel needs the setup on the TV. Without it: on the TV open Downloader, type odinozlen.com/tv and install over the old version (your settings stay).",
    "upd.dl": "Downloading… %s%", "upd.verifying": "Checking the download…", "upd.installing": "Installing… the panel comes back by itself in a moment.",
    "upd.restarting": "The TV is installing the update. The panel reloads by itself when it is back.",
    "upd.failed": "The update failed. Nothing was changed.", "upd.done": "Updated to %s",
    "upd.section": "Updates and privacy", "upd.auto": "Automatic update check",
    "rep.show": "What is sent", "rep.show.text": "This is the report as the TV would send it now (at most once a day, only while the switch is on). The id is random and changes when you turn the switch off and on.",
    "rep.name": "Send usage report", "rep.desc": "Off by default. At most once a day: TV maker and model, Android version, setup step and which suggested apps are off, with a random id for this TV. No names, nothing you watch. Helps make the panel work on more TVs.", "rep.policy": "Privacy (odinozlen.com, Turkish)",
    "upd.check": "Check now", "upd.off": "Update check is off", "upd.never": "Not checked yet",
    "upd.current": "Up to date (%s) · checked %s", "upd.avail": "%s is available",
  },
  tr: {
    connecting: "bağlanıyor…", online: "çevrimiçi", offline: "ulaşılamıyor", restarting: "yeniden başlıyor", sleeping: "uykuda",
    "a.close": "Kapat", "a.voldown": "Sesi azalt", "a.volup": "Sesi artır", "a.mute": "Sessiz", "a.playpause": "Oynat ya da duraklat", "a.rewind": "Geri sar", "a.forward": "İleri sar", "a.dim": "Karart", "a.bright": "Aydınlat", "a.up": "Yukarı", "a.down": "Aşağı", "a.left": "Sol", "a.right": "Sağ", "a.red": "Kırmızı", "a.orange": "Turuncu", "a.warm": "Sıcak beyaz", "a.green": "Yeşil", "a.cyan": "Camgöbeği", "a.blue": "Mavi", "a.purple": "Mor", "a.pink": "Pembe", "a.code": "6 haneli kod", "a.pin": "TV'de görünen PIN",
    "now": "Şu an: ", "tv.off": "TV kapalı ya da bu ağda değil. Adresi değiştiyse TV'deki karekodu yeniden okut.", home_screen: "Ana ekran",
    "setup.title": "Kurulumu tamamla",
    "setup.basic": "Ses ve oynat/duraklat şimdiden çalışıyor. Kumanda, uygulamalar, temizlik, kaynaklar, ekran görüntüsü ve TV araçları için aşağıdaki kurulumu tamamla: kumandayla yaklaşık bir dakika.",
    "setup.basic.ph": "Kumanda, ses, uygulamalar ve Ambilight şimdiden çalışıyor. Temizlik, kaynaklar, ekran görüntüsü ve TV araçları için aşağıdaki kurulumu tamamla: kumandayla yaklaşık bir dakika.",
    "needs.setup": "Kurulum gerekli: Ana sekme › Kurulumu tamamla",
    "basic.remote": "Diğer kumanda tuşları için kurulumu tamamla: Ana sekme › Kurulumu tamamla.",
    "setup.wireless": "Kablosuz hata ayıklama ile bağlan",
    "setup.pair": "Eşle", "setup.retry": "Tekrar kontrol et",
    "wz.step": "Adım %s/3", "wz.open": "Bu ekranı TV'de aç", "wz.open.prompt": "Pencereyi TV'de tekrar göster",
    "wz.tv_closed": "Önce TV'de Odin TV Magic'e dön (kumandada Geri ya da uygulamalardan aç), sonra düğmeye dokun.",
    "wz.auto": "Bu adım bitince kendiliğinden işaretlenir.",
    "wz.t.dev_off": "Geliştirici modunu aç", "wz.t.adb_off": "USB hata ayıklamayı aç", "wz.t.net_off": "Ağ üzerinden hata ayıklamayı aç",
    "wz.t.checking": "TV'ye bağlanılıyor…", "wz.t.approve": "Bağlantıya TV'de izin ver",
    "wz.b.dev_off": "Kumandayla <b>%s</b> ekranına git. <b>Derleme</b> satırında (adı <b>Android TV OS derlemesi</b> de olabilir) OK'a 7 kez bas.",
    "wz.b.dev_off.fire_tv": "Kumandayla <b>%s</b> ekranına git. İlk satırda (cihazının adı) OK'a 7 kez bas.",
    "wz.b.adb_off": "<b>%s</b> ekranına git ve <b>USB hata ayıklama</b>'yı aç. <b>Ağ üzerinden hata ayıklama</b> da görürsen onu da aç.",
    "wz.b.adb_off.fire_tv": "<b>%s</b> ekranına git ve <b>ADB hata ayıklama</b>'yı aç.",
    "wz.b.net_off": "USB hata ayıklama açık, ama TV bağlantıyı Wi-Fi üzerinden henüz kabul etmiyor. <b>%s</b> ekranında <b>Ağ üzerinden hata ayıklama</b>'yı aç.",
    "wz.b.checking": "Bir saniye.",
    "wz.b.approve": "TV <b>Hata ayıklamaya izin verilsin mi?</b> diye soruyor. Kumandayla <b>Her zaman izin ver</b>'i işaretle, sonra <b>İzin ver</b>'e bas.",
    "wz.b.stuck": "Pencere geri gelmiyor: TV hâlâ daha önceki bir pencereyi bekliyor. <b>%s</b> ekranında <b>USB hata ayıklama</b>'yı kapatıp yeniden aç; pencere o zaman çıkar.",
    "wz.wireless": "<b>Ağ üzerinden hata ayıklama</b> anahtarı yok mu? Onun yerine <b>Kablosuz hata ayıklama</b>'yı aç, <b>Eşleştirme koduyla cihaz eşle</b>'yi seç ve TV'deki 6 haneli kodu buraya yaz. <b>Bu ağda her zaman izin ver</b>'i işaretle.",
    "wz.p.about.android_tv": "Ayarlar › Cihaz Tercihleri › Hakkında", "wz.p.about.google_tv": "Ayarlar › Sistem › Hakkında",
    "wz.p.about.fire_tv": "Ayarlar › Fire TV'm › Hakkında",
    "wz.p.dev.android_tv": "Ayarlar › Cihaz Tercihleri › Geliştirici seçenekleri", "wz.p.dev.google_tv": "Ayarlar › Sistem › Geliştirici seçenekleri",
    "wz.p.dev.fire_tv": "Ayarlar › Fire TV'm › Geliştirici seçenekleri",
    "wz.done": "Kurulum tamam: her şeyin kilidi açıldı",
    uptime: "TV açık kalma süresi", free: "%s / %s MB boş", logger: "Philips logger",
    clean: "Belleği boşalt", "fl.val": "%s / 500", "ram.title": "Bellek",
    "vol.ext": "TV / soundbar", "np.home": "Ana ekran", "np.label": "Şu an açık", "pad.buttons": "Tuşlar", "pad.touch": "Touchpad", "tpad.hint": "Kaydır: yön · Dokun: OK",
    "favs.lead": "Sırayı değiştirmek için ≡ tutup sürükle.", "favs.more": "Diğer uygulamalar", "favs.none": "Ana sekmede henüz uygulama yok.",
    "ob.skipall": "Geç", "ob.next": "Devam", "ob.later": "Şimdi değil", "ob.done": "Başla",
    "ob.tv.title": "Her şeyin kilidini aç", "ob.tv.text": "TV'de üç ayar, kumandayla yaklaşık bir dakika. Adımları buradan izle; istersen sonra da yapabilirsin.",

    "ob.ph.title": "Ambilight ve Philips özellikleri", "ob.ph.text": "Ambilight, görüntü tarzı, parlaklık ve anında tepki veren kumanda için bir kez eşleşmen gerekir. Düğmeye bas: TV 4 haneli bir PIN gösterir, onu buraya yaz.",
    "ob.home.title": "Kumandayı telefonuna ekle", "ob.home.why": "Bir dahaki sefere karekod okutmadan, tek dokunuşla ve uygulama gibi tam ekran açılır.",
    "ob.apps.title": "Uygulamaların", "ob.apps.text": "Ana sekmede görmek istediğin uygulamalara dokun.",
    "ob.done.title": "Hazır", "ob.done.text": "Kumanda, uygulamalar ve ayarlar tek dokunuş uzağında.",
    "src.home": "TV ana ekranı", "src.home.sub": "Uygulamalara dön", "src.home.ok": "Ana ekran",
    "src.tv.sub": "Canlı yayın", "clean.hint": "Arkada bekleyen uygulamaları kapatır. Ekranda açık olan oynamaya devam eder.",
    "src.back": "geri dönmek için \"TV ana ekranı\"",

    "a2hs.inapp": "Bu sayfayı başka bir uygulamanın içinde açtın; o uygulama eşleşmeyi unutabilir. Telefonunun kendi tarayıcısında (Safari ya da Chrome) <b>http://%s</b> adresini açıp orada eşleştir.", "a2hs.ios": "<li>Safari'de <b>Paylaş</b> <span class=\"ios-share\"></span> düğmesine dokun (ekranın altında).</li><li><b>Ana Ekrana Ekle</b>'yi, sonra <b>Ekle</b>'yi seç.</li>",
    "a2hs.android": "<li>Chrome'da <b>⋮</b> menüsüne dokun (sağ üstte).</li><li><b>Ana ekrana ekle</b>'yi (ya da <b>Uygulamayı yükle</b>), sonra <b>Ekle</b>'yi seç.</li>",
    "desk.title": "Bu panel telefonun için yapıldı",
    "desk.text": "Odin TV Magic, <b>telefonundan</b> kullanılan bir TV kumandası ve ayar panelidir. Bilgisayar yalnızca kurulum içindi.",
    "desk.s1": "TV'de <b>Odin TV Magic</b>'i aç.",
    "desk.s2": "TV'deki karekodu <b>telefonunun kamerasıyla</b> okut.",
    "desk.s3": "Telefonda ana ekrana ekle: sonra uygulama gibi açılır.",
    "desk.anyway": "Yine de bu bilgisayardan devam et",

    "made.by": "Yapan: %s",
    "upgrade.title": "TV'ni yükselt", "upgrade.sub": "TV'nde olmayan özellikleri ekle.",
    "speed.lead": "Hiç açmadığın ön yüklü uygulamalar arka planda çalışıp bellek harcar.",
    "speed.row": "Kullanılmayan uygulamaları kapat", "speed.sub.n": "%s öneri · %s kapalı",
    "airplay.builtin": "Bu TV'de zaten var", "airplay.add": "Ekle",
    "home.atv": "Android TV ana ekranı (orijinal)", "home.gtv": "Google TV ana ekranı (orijinal)",
    "home.note": "Bazı TV'lerde (ör. Philips) seçiminin geçerli olması için orijinal ana ekran kapatılır. \"Geri getir\" tekrar açar.",
    "speed.title": "TV'yi hızlandır", 
    "speed.intro": "Kullanmadığın ön yüklü uygulamaları kapat. Hiçbir şey silinmez; hepsini buradan tekrar açabilirsin.",
    "speed.go": "Seçilenleri kapat", "speed.go.n": "%s uygulamayı kapat", "speed.go.1": "1 uygulamayı kapat", "speed.off": "Kapatılanlar", "speed.on": "Aç",
    "speed.none": "Önerilecek bir şey kalmadı.", "speed.confirm.1": "1 uygulama kapatılsın mı? Sonra kaynakları, sesi ve kumandayı dene. Buradan tekrar açabilirsin.", "speed.confirm": "%s uygulama kapatılsın mı? Sonra kaynakları, sesi ve kumandayı dene. Buradan tekrar açabilirsin.",
    "speed.max": "Bir seferde en fazla %s",
    "speed.auto": "%s TV'ne göre seçildi. Reklam ve takip olanlar işaretli; gerisine sen karar ver.",
    "speed.auto.none": "Reklam ve takip olanlar işaretli; gerisine sen karar ver.",
    "g.telemetry": "Takip ve kayıt", "g.ads": "Reklam ve tanıtım", "g.unused": "Az kullanılanlar", "g.online": "Philips çevrimiçi servisleri",
    "g.regional": "Ön yüklü bölgesel uygulamalar", "g.preinstalled": "Ön yüklü uygulamalar", "g.launcher": "Eski ana ekran parçaları",
    "look.title": "TV görünümünü değiştir", "look.sub": "Reklamsız, öneri satırları olmayan sade bir ana ekrana geç.",
    "home.install": "Yükle", 

    "airplay.desc": "iPhone, iPad ya da Mac ekranını TV'de göster. ~%s MB.",
    "airplay.title": "AirPlay (ekran yansıtma)",
    "airplay.dl": "İndiriliyor, yüzde %s", "airplay.installing": "Kuruluyor…", 
    "airplay.starting": "Başlatılıyor…", "airplay.start": "Aç",
    "ap.ready": "Açık · bağlanmaya hazır", "ap.mirroring": "Bağlı · bir cihaz ekranını gösteriyor",
    "ap.off": "Kapalı · iPhone'lar TV'yi göremez", "ap.missing": "Yüklü değil", "ap.busy": "Hazırlanıyor…",
    "ap.what": "iPhone, iPad ya da Mac ekranını TV'de gösterir ya da oradaki videoyu TV'de oynatır.",
    "ap.how": "Nasıl bağlanırım", "ap.s1": "iPhone'u TV ile aynı Wi-Fi'a bağla.",
    "ap.s2": "<b>Denetim Merkezi</b>'ni aç ve <b>Ekran Yansıtma</b>'ya dokun.", "ap.s3": "Listeden <b>%s</b> adını seç.",
    "ap.tip": "Video mu izliyorsun? Video uygulamasındaki AirPlay simgesine dokun; ses görüntüyle senkron kalır.",
    "ap.off.why": "Açınca TV iPhone'larda yeniden görünür.",
    apps: "Uygulamalar", sources: "Kaynaklar", tools: "Araçlar", keyboard: "Klavye", screen: "Ekran", sleep: "Uyku", restart: "Yeniden başlat",
    "no.apps": "Uygulama seçilmedi. Ayarlar'dan seç.",
    volume: "Ses", muted: "Sessiz", "pad.hint": "Dokun, kaydır ya da basılı tut", back: "Geri", home: "Ana", menu: "Menü", 
    "philips.title": "Ambilight için bir kez eşleştir",
    "philips.intro": "Ambilight, görüntü tarzı, parlaklık ve anında tepki veren kumanda için TV ile bir kez eşleşmen gerekir: düğmeye bas, TV 4 haneli bir PIN gösterir, onu buraya yaz.",
    "philips.unreachable": "Bu TV'nin Philips arayüzü (JointSpace) yanıt vermiyor; Ambilight ve görüntü yalnızca TV kumandasıyla ayarlanabilir.",
    "amb.need_pair": "Ambilight, görüntü tarzı ve parlaklık TV ile bir kez eşleştikten sonra çalışır: düğmeye bas, TV 4 haneli bir PIN gösterir, onu telefona yaz.",
    "amb.pair_first": "Önce eşleştir: \"TV'de PIN göster\"e bas",
    "diag.open": "Philips tanı bilgisi", "diag.hint": "TV'nin Philips arayüzü hakkında bildirdikleri. Adres, isim ya da anahtar içermez. Hata bildirimine kopyala.",
    "diag.copy": "Kopyala", "diag.copied": "Kopyalandı", "diag.select": "Seçildi: telefonun menüsüyle kopyala",
    "philips.start": "TV'de PIN göster", "philips.enter": "TV ekranındaki PIN'i gir.", "philips.connect": "Bağla",
    "pic.style": "Görüntü tarzı", brightness: "Parlaklık", "b.night": "Gece", "b.evening": "Akşam", "b.day": "Gündüz", "b.max": "Maks",
    on: "Açık", off: "Kapalı", "amb.video": "Video", "amb.music": "Müzik",
    "pic.applying": "%s uygulanıyor… TV'de hızlı menü birkaç saniye görünecek",
    "pic.read": "Tarzları TV'den oku", "pic.none": "Liste henüz okunmadı",
    "pic.no_menu": "Bu TV'de görüntü tarzı TV kumandasıyla değiştirilir; parlaklık buradan çalışır.",
    "pic.no_menu.nob": "Bu TV'de görüntü tarzı TV kumandasıyla değiştirilir.",
    "pic.no_bright": "Bu TV modelinde parlaklığı panel değiştiremiyor: TV kumandasıyla ayarla (Ayarlar › Görüntü).",
    "scene": "Sinema", "scene.desc": "%s + Ambilight", "scene.busy": "Sinema modu hazırlanıyor…", "scene.ok": "Sinema modu hazır",
    lang: "Dil", favs: "Ana sekmedeki uygulamalar", "styles.show": "Gösterilecek görüntü tarzları",
    party: "Sürpriz modu", "party.name": "Sürpriz",
    "party.desc": "Arkadaşlar için ~45 sn'lik \"TV hacklendi\" gösterisi: alarm, hacker terminali, kendi kendine açılan uygulamalar. Sonunda her şey normale döner.",
    "party.sheet": "TV \"hacklenmiş\" gibi davranır: alarm, hacker terminali, kendi kendine açılan uygulamalar. Sonunda mesajın ekrana gelir. Yaklaşık 45 saniye; istediğin an durdurabilirsin.",
    "party.msg": "Bu TV Odin'in kontrolünde 😎", "party.label": "> SÜRPRİZ_", "party.running": "> ÇALIŞIYOR… DURDUR", "party.stop": "dokun ve her şeyi normale döndür",
    "party.go": "BAŞLAT", "party.started": "Gösteri başladı", "party.stopped": "Her şey normale döndü",
    phones: "Eşleşmiş telefonlar", "this.phone": "bu telefon", remove: "Kaldır", adb: "TV bağlantısı",
    "adb.via": "Durum: %s", "adb.via.classic": "ağ üzerinden hata ayıklama ile", "adb.via.tls": "kablosuz hata ayıklama ile", about: "Hakkında",
    security: "Paneli yalnızca TV ekranında eşleştirilen telefonlar kullanabilir. İstekler imzalanır; anahtar bu telefondan çıkmaz. Yalnızca ev ağında kullan.",
    unpair: "Bu telefonun eşleşmesini kaldır", "unpair.confirm": "Bu telefonun eşleşmesi kaldırılsın mı? Tekrar eşlemek için TV ekranı gerekir.",
    "tab.home": "Ana", "tab.remote": "Kumanda", "tab.picture": "Görüntü", "tab.settings": "Ayarlar",
    "kb.hint": "TV'de bir yazı kutusu seçiliyken yaz ve gönder. Netflix ya da YouTube aramasında işe yarar.", send: "Gönder",
    "shot.title": "Ekran görüntüsü", "shot.hint": "Kaydetmek için görsele basılı tut. Netflix gibi korumalı içerik açıkken TV görüntü vermez.", refresh: "Yenile",
    "pair.title": "Bu telefonu eşle",
    "pair.how": "TV'de <b>Odin TV Magic</b>'i aç ve karekodu telefonunun kamerasıyla okut ya da orada yazan 6 haneli kodu gir.",
    "pair.go": "Eşle", "pair.short": "6 haneli kodu gir", "pair.old": "Bu tarayıcı eşleştirme için çok eski. Güncelle ya da başka bir tarayıcı kullan.", "pair.fake": "Yanıt senin TV'nden gelmedi. TV ekranındaki adresi kontrol edip tekrar dene.", "paired": "Eşleşti",
    "confirm.reboot": "TV yeniden başlatılsın mı?", "confirm.sleep": "TV uykuya alınsın mı? TV açılana kadar panel çalışmaz.",
    "hours": "%s sa %s dk", "days": "%s gün %s sa", "mins": "%s dk",

    "styles.hint": "Gizlenen tarzlar TV kumandasından kullanılmaya devam eder.",


    "launcher.projectivy": "Özelleştirilebilir, hızlı, reklamsız. En popüler seçenek.", "launcher.flauncher": "Açık kaynak, sade ve ücretsiz.", "home.restore": "Orijinal ana ekranı geri getir", "home.use": "Kullan", "home.current": "Şu anki", 
    "home.none": "Yalnızca orijinal ana ekran yüklü. Play Store'dan Projectivy Launcher ya da FLauncher kur, sonra buradan seç.",
    "home.gtvnote": "Google TV: orijinal ana ekran açık kalır (kapatmak fabrika ayarı gerektirebilir). Ana tuşu hâlâ Google TV'yi açıyorsa, seçtiğin ana ekranın kendi ayarlarındaki \"override\" seçeneğini aç.",
    "home.confirm": "%s ana ekran yapılsın mı?", "home.restore.confirm": "Orijinal ana ekrana dönülsün mü?",
    "upd.title": "Odin TV Magic %s hazır", "upd.text": "Yüklü sürüm %s. Güncelle'ye dokun: TV indirir, doğrular ve kurar. Eşleşmiş telefonlar eşleşmiş kalır.",
    "upd.go": "Güncelle", "upd.notes": "Yenilikler", "upd.confirm": "Odin TV Magic %s sürümüne güncellensin mi? TV kurarken panel yaklaşık bir dakika kapalı olur.",
    "upd.basic": "Panelden güncellemek için TV'deki kurulum gerekir. Kurulum olmadan: TV'de Downloader'ı aç, odinozlen.com/tv yaz ve eski sürümün üzerine kur (ayarların kalır).",
    "upd.dl": "İndiriliyor, yüzde %s", "upd.verifying": "İndirilen dosya doğrulanıyor…", "upd.installing": "Kuruluyor… panel birazdan kendiliğinden geri gelir.",
    "upd.restarting": "TV güncellemeyi kuruyor. Panel geri gelince sayfa kendiliğinden yenilenir.",
    "upd.failed": "Güncelleme başarısız oldu. Hiçbir şey değişmedi.", "upd.done": "%s sürümüne güncellendi",
    "upd.section": "Güncellemeler ve gizlilik", "upd.auto": "Otomatik güncelleme kontrolü",
    "rep.show": "Ne gönderiliyor", "rep.show.text": "TV'nin şu an göndereceği rapor tam olarak bu (günde en fazla bir kez, yalnızca anahtar açıkken). Kimlik rastgeledir; anahtarı kapatıp açınca değişir.",
    "rep.name": "Kullanım raporu gönder", "rep.desc": "Varsayılan kapalı. Günde en fazla bir kez: TV markası ve modeli, Android sürümü, kurulum adımı, önerilen uygulamalardan hangilerinin kapalı olduğu ve bu TV için rastgele bir kimlik. İsim ya da izlediğin hiçbir şey gitmez. Panelin daha çok TV'de çalışmasına yardım eder.", "rep.policy": "Gizlilik (odinozlen.com)",
    "upd.check": "Şimdi denetle", "upd.off": "Güncelleme denetimi kapalı", "upd.never": "Henüz denetlenmedi",
    "upd.current": "Güncel (%s) · son denetim %s", "upd.avail": "%s hazır",
  },
};
let lang = "en";
try { lang = localStorage.getItem("odintv-lang") || ""; } catch (e) {}
if (!I18N[lang]) lang = /^tr/i.test(navigator.language || "") ? "tr" : "en";
function t(key, ...args) {
  let s = (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  args.forEach(a => { s = s.replace("%s", a); });
  return s;
}
function applyI18n() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  // Only our own constant strings go through innerHTML (they contain <b>).
  document.querySelectorAll("[data-i18n-html]").forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll("[data-i18n-aria]").forEach(el => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
  $("surMsg").placeholder = t("party.msg");
  $("surGo").textContent = t("party.go");
  document.querySelectorAll("[data-lang]").forEach(b => mark(b, b.dataset.lang === lang));
  if (lastStatus) renderStatus(lastStatus);
  if (lastPicture) renderPicture(lastPicture);
}
function setLang(l) {
  lang = l;
  try { localStorage.setItem("odintv-lang", l); } catch (e) {}
  applyI18n();
}

/* ---------------- credentials & API ---------------- */
const $ = id => document.getElementById(id);
let cred = null, keyBytes = null, clockOffset = 0;
let boot = "";  // the TV app's run id, the start of every nonce: a recorded request dies with a restart
try { cred = JSON.parse(localStorage.getItem("odintv-cred") || "null"); } catch (e) {}
if (cred && cred.id && cred.key) keyBytes = b64urlDecode(cred.key); else cred = null;

class ApiError extends Error { constructor(msg, status, data) { super(msg); this.status = status; this.data = data || {}; } }

async function syncClock() {
  const t0 = Date.now();
  const r = await fetch("/api/hello", { cache: "no-store" });
  const d = await r.json();
  clockOffset = d.time - Math.round((t0 + Date.now()) / 2);
  boot = d.boot || "";
  return d;
}

async function rawApi(path, method, body, retried) {
  method = method || "GET";
  const bodyStr = body === undefined ? "" : JSON.stringify(body);
  const headers = { "X-Lang": lang };
  if (cred) {
    const ts = String(Date.now() + clockOffset), nonce = boot + randomHex(12);
    const msg = method + "\n" + path + "\n" + ts + "\n" + nonce + "\n" + hex(sha256(enc.encode(bodyStr)));
    headers["X-Auth"] = cred.id + "." + ts + "." + nonce + "." + hex(hmac256(keyBytes, enc.encode(msg)));
  }
  if (bodyStr) headers["Content-Type"] = "application/json";
  let r;
  try { r = await fetch(path, { method, headers, body: bodyStr || undefined, cache: "no-store" }); }
  catch (e) { setOnline(false); throw new ApiError(t("tv.off"), 0); }  // the browser's own text ("Load failed") says nothing to a person
  if (r.status === 401) {
    let d = {};
    try { d = await r.json(); } catch (e) {}
    if (d.reason === "clock" && !retried) {
      clockOffset = d.time - Date.now();
      boot = d.boot || "";
      return rawApi(path, method, body, true);
    }
    if (d.reason === "pair") { forgetCred(); showPairing(d.msg); }
    throw new ApiError(d.msg || "401", 401, d);
  }
  return r;
}
async function api(path, method, body) {
  const r = await rawApi(path, method, body);
  let d = {};
  try { d = await r.json(); } catch (e) {}
  if (!r.ok) throw new ApiError(d.msg || ("HTTP " + r.status), r.status, d);
  return d;
}
async function apiBlob(path) {
  const r = await rawApi(path, "GET");
  if (!r.ok) { let m = "HTTP " + r.status; try { m = (await r.json()).msg || m; } catch (e) {} throw new ApiError(m, r.status); }
  return r.blob();
}
function forgetCred() {
  cred = null; keyBytes = null;
  try { localStorage.removeItem("odintv-cred"); } catch (e) {}
}

/* ---------------- UI helpers ---------------- */
let toastTimer;
function toast(msg, err) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.toggle("err", !!err);
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), err ? 4500 : 3000);
}
$("toast").addEventListener("click", () => $("toast").classList.remove("show"));
async function busy(el, fn) {
  el.classList.add("busy");
  try { return await fn(); }
  catch (e) { if (!(e instanceof ApiError && e.status === 401)) toast(e.message || "Error", true); }
  finally { el.classList.remove("busy"); }
}
let openSheet = null;
let sheetFrom = null;  // where the keyboard or screen reader was, to go back there
function showSheet(id) {
  closeSheet();
  sheetFrom = document.activeElement;
  openSheet = $(id); openSheet.classList.add("show"); $("scrim").classList.add("show");
  coverPage();
  openSheet.focus({ preventScroll: true });
}
function closeSheet() {
  if (!openSheet) return;
  openSheet.classList.remove("show"); $("scrim").classList.remove("show");
  openSheet = null;
  coverPage();
  if (sheetFrom && sheetFrom.isConnected) sheetFrom.focus({ preventScroll: true });
}
document.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });
// While something covers the page, the page behind it is out of reach for keyboards and screen readers too.
function coverPage() {
  const covered = !!openSheet || ["pairScreen", "onboard", "deskScreen"].some(id => !$(id).hidden);
  document.querySelectorAll(".wrap, .tabbar").forEach(e => { e.inert = covered; });
}
new MutationObserver(coverPage).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["hidden"] });
$("scrim").addEventListener("click", closeSheet);
// Every sheet gets a close button, and can be dragged down by its top area.
document.querySelectorAll(".sheet").forEach(sh => {
  const x = el("button", "sheet-x");
  x.dataset.i18nAria = "a.close";
  sh.tabIndex = -1;
  sh.setAttribute("role", "dialog"); sh.setAttribute("aria-modal", "true");
  const title = sh.querySelector("h3");
  if (title) { title.id = sh.id + "Title"; sh.setAttribute("aria-labelledby", title.id); }
  x.innerHTML = '<svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  x.addEventListener("click", closeSheet);
  sh.insertBefore(x, sh.firstChild);
  let y0 = null, dy = 0;
  sh.addEventListener("touchstart", e => { y0 = sh.scrollTop <= 0 ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
  sh.addEventListener("touchmove", e => {
    if (y0 === null) return;
    dy = e.touches[0].clientY - y0;
    if (dy > 0) { sh.style.transition = "none"; sh.style.transform = "translateY(" + dy + "px)"; }
  }, { passive: true });
  sh.addEventListener("touchend", () => {
    sh.style.transition = ""; sh.style.transform = "";
    if (y0 !== null && dy > 90) closeSheet();
    y0 = null;
  });
});
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

/** On/off look and, for screen readers, the same state. */
function mark(e, on) {
  e.classList.toggle("on", on);
  e.setAttribute(e.getAttribute("role") === "switch" ? "aria-checked" : e.dataset.tab ? "aria-current" : "aria-pressed", on ? "true" : "false");
}
function switchEl(label, on) {
  const b = el("button", "tog");
  b.setAttribute("role", "switch"); b.setAttribute("aria-label", label);
  mark(b, on);
  return b;
}

/* ---------------- pairing screen ---------------- */
function showPairing(msg) {
  $("pairScreen").hidden = false;
  $("pairErr").textContent = msg || "";
}
function deviceName() {
  const ua = navigator.userAgent;
  const dev = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "Browser";
  const br = /CriOS|Chrome/.test(ua) ? "Chrome" : /FxiOS|Firefox/.test(ua) ? "Firefox" : /Safari/.test(ua) ? "Safari" : "";
  return (dev + " " + br).trim();
}
// Pairing (Auth.java has the other half): the code itself is never sent.
async function pairPost(path, body) {
  const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json", "X-Lang": lang },
    body: JSON.stringify(body), cache: "no-store" });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(d.msg || ("HTTP " + r.status), r.status, d);
  return d;
}
async function pairExchange(code, name) {
  const p = Pairing.start(code, name);
  const offer = await pairPost("/api/pair/start", { msg: p.msg });
  const confirm = p.confirm(offer.msg);
  if (!confirm) throw new ApiError(t("pair.fake"), 0);
  const d = await pairPost("/api/pair/finish", { sid: offer.sid, confirm, name });
  const key = p.key(d.id, d.confirm);
  if (!key) throw new ApiError(t("pair.fake"), 0);
  return { id: d.id, key };
}
let pairing = false;
async function pairWith(code) {
  if (pairing) return;  // autofill can fire twice
  code = (code || "").replace(/\D/g, "");
  if (code.length !== 6) { $("pairErr").textContent = t("pair.short"); return; }
  if (!Pairing.supported) { $("pairErr").textContent = t("pair.old"); return; }
  pairing = true;
  $("pairErr").textContent = "";
  await busy($("pairGo"), async () => {
    let got;
    try { got = await pairExchange(code, deviceName()); }
    catch (e) { $("pairErr").textContent = e instanceof ApiError ? e.message : t("tv.off"); return; }
    finally { pairing = false; }
    cred = { id: got.id, key: got.key };
    keyBytes = b64urlDecode(cred.key);
    try { localStorage.setItem("odintv-cred", JSON.stringify(cred)); } catch (e) {}
    $("pairScreen").hidden = true;
    toast(t("paired"));
    try { localStorage.removeItem("odintv-onboard"); } catch (e) {}
    start();
  });
}
$("pairGo").addEventListener("click", () => pairWith($("pairCode").value));
$("pairCode").addEventListener("input", e => { if (e.target.value.replace(/\D/g, "").length === 6) pairWith(e.target.value); });
document.querySelectorAll("[data-lang]").forEach(b => b.addEventListener("click", () => setLang(b.dataset.lang)));

/* ---------------- tabs ---------------- */
function showTab(name) {
  if (name === "picture" && $("tabPicture").hidden) name = "home";
  document.querySelectorAll(".page").forEach(p => p.classList.toggle("show", p.dataset.page === name));
  document.querySelectorAll("[data-tab]").forEach(b => mark(b, b.dataset.tab === name));
  try { localStorage.setItem("odintv-tab", name); } catch (e) {}
  window.scrollTo(0, 0);
  if (name === "remote") loadVolume();
  if (name === "picture") loadPicture();
  if (name === "settings") loadSettings();
  updateNp();
}
document.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => showTab(b.dataset.tab)));
function currentTab() { const b = document.querySelector("[data-tab].on"); return b ? b.dataset.tab : "home"; }

/* ---------------- status ---------------- */
let lastStatus = null;
const appLabels = {};
function setOnline(on, label) {
  $("dot").className = "dot " + (on ? "on" : "off");
  $("now").classList.toggle("full", !on);  // the whole sentence about what to do, not one cut line
  $("state").textContent = label || t(on ? "online" : "offline");
}
function fmtUptime(h) {
  const total = Math.round(h * 60), d = Math.floor(total / 1440), hh = Math.floor(total % 1440 / 60), mm = total % 60;
  return d > 0 ? t("days", d, hh) : hh > 0 ? t("hours", hh, mm) : t("mins", mm);
}
function renderStatus(s) {
  lastStatus = s;
  const adbOk = s.adb && s.adb.ok;
  setOnline(true);
  $("now").textContent = "";
  if (adbOk || s.foreground) {
    $("now").append(t("now"));
    const src = !s.foreground_home && (s.sources || []).find(x => x.id === s.active_input);
    const name = s.foreground_home ? t("home_screen") : s.foreground === "com.odin.tvpanel" ? "Odin TV Magic"
      : src ? src.name : (appLabels[s.foreground] || s.foreground_label || s.foreground || "—");
    $("now").appendChild(el("b", "", name));
  } else {
    $("now").textContent = s.model || "";
  }
  $("setup").hidden = adbOk;
  // Again after a finished guide: ADB can drop later (USB debugging turned off, a reset).
  if (!adbOk && (!wzBoxes.includes($("setupWz")) || !wzTimer)) startWizard($("setupWz"));
  const pi0 = s.philips_info || {};
  $("setupBasic").innerHTML = t(s.philips && pi0.paired ? "setup.basic.ph" : "setup.basic");  // our own constant strings
  applyCaps(s.caps || { adb: !!adbOk });
  // The setup card explains what to do; the raw state only helps while the TV waits for "Allow".
  // The guide below explains each step; the raw state line is no longer needed.
  $("setupState").textContent = "";
  $("setupState").hidden = !$("setupState").textContent;
  const usedPct = Math.round(100 * (s.total_mb - s.free_mb) / Math.max(1, s.total_mb));
  $("ramPct").textContent = lang === "tr" ? "%" + usedPct : usedPct + "%";
  $("ramRing").style.strokeDashoffset = String(201 * (1 - usedPct / 100));
  $("ramRing").style.stroke = usedPct > 88 ? "var(--bad)" : usedPct > 78 ? "var(--warn)" : "var(--ok)";
  $("ramSub").textContent = t("free", s.free_mb, s.total_mb);
  $("up").textContent = fmtUptime(s.uptime_h);

  const pi = s.philips_info || {};
  const hasLogger = typeof pi.fl_threads === "number";
  $("flStat").hidden = !hasLogger;
  if (hasLogger) $("fl").textContent = t("fl.val", pi.fl_threads);
  const jsDown = pi.reachable === false;
  $("philipsHomeCard").hidden = !(s.philips && !pi.paired && !jsDown);
  // Philips tab
  $("tabPicture").hidden = !s.philips;
  // Ambilight shows before pairing too, locked, with the pairing button in it: people did not
  // connect a "Philips features" card with Ambilight. Hidden only when the TV says it has none.
  const ambShown = !!s.philips && !jsDown && pi.has_ambilight !== false;
  $("philipsPairCard").hidden = !s.philips || !!pi.paired || ambShown;
  $("philipsNoJs").hidden = !jsDown;
  $("philipsPair").hidden = jsDown;
  $("picCard").hidden = !pi.paired;
  $("ambTitle").hidden = $("ambCard").hidden = !ambShown;
  $("ambLock").hidden = !!pi.paired;
  $("ambSeg").classList.toggle("needpair", !pi.paired);
  $("ambSws").classList.toggle("needpair", !pi.paired);
  $("philipsDiag").hidden = !s.philips;
  mark($("ambOn"), pi.ambilight === "On");
  mark($("ambOff"), pi.ambilight === "Off");
  $("styleSettings").hidden = !s.philips;

  renderSources(adbOk ? (s.sources || []) : [], s.active_input, s.foreground_home);
  updateNp();
  renderParty(s.party, s.surprise);
  $("adbInfo").textContent = s.adb ? t("adb.via", s.adb.state) + (s.adb.transport ? " · " + t("adb.via." + s.adb.transport) : "") : "";
  $("about").textContent = "Odin TV Magic " + s.version + " · " + (s.model || "");
  renderUpdate(s.update);
  renderMadeBy();
}
async function refresh() {
  if (!cred) return;
  try { renderStatus(await api("/api/status")); }
  catch (e) {
    if (e instanceof ApiError && e.status === 401) return;
    setOnline(false); $("now").textContent = t("tv.off");
  }
}

/* ---------------- basic mode: dim what needs the TV setup ---------------- */
let caps = {};
function applyCaps(c) {
  caps = c;
  // Without the remote keys, play/pause still works through Android's media keys.
  $("basicMedia").hidden = !(c.nav === false && c.media);
  document.querySelectorAll("[data-cap]").forEach(e => {
    const off = c[e.dataset.cap] === false || (c[e.dataset.cap] === undefined && !c.adb);
    e.classList.toggle("locked", off);
    e.setAttribute("aria-disabled", off ? "true" : "false");
  });
}
// A locked control explains itself instead of failing.
["pointerdown", "click"].forEach(type => document.addEventListener(type, e => {
  const l = e.target.closest && e.target.closest(".locked");
  if (!l) return;
  e.preventDefault(); e.stopPropagation();
  if (type === "click") toast(t("needs.setup"), true);
}, true));

/* ---------------- playing now bar ---------------- */
function updateNp() {
  const s = lastStatus, bar = $("npBar");
  const tab = currentTab();
  // A floating mini player above the tab bar, only while an app or input is on screen. It is
  // out of the page flow, so showing or hiding it never moves anything under the user's finger.
  const atHome = !s || s.foreground_home || !s.foreground || s.foreground === "com.odin.tvpanel";
  const show = !!(s && s.foreground) && !atHome && (tab === "home" || tab === "remote");
  bar.hidden = !show;
  document.body.classList.toggle("np-on", show);
  if (!show) return;
  const src = atHome ? null : (s.sources || []).find(x => x.id === s.active_input);
  $("npName").textContent = atHome ? t("np.home") : src ? src.name : (appLabels[s.foreground] || s.foreground_label || s.foreground);
  // On the home screen the bar's own Home button would do nothing; its room goes to the name.
  document.querySelector('#npBar [data-r="home"]').hidden = atHome;
  // Play/pause only while the app has something playing or paused ("none": e.g. Play Store, a menu).
  // A source (HDMI, tuner) or an unknown state (basic mode) keeps it.
  const noMedia = !src && !atHome && s.media === "none";  // at home: music may play in the background
  document.querySelector('#npBar [data-r="playpause"]').hidden = noMedia;
  const img = $("npIcon"), glyph = $("npGlyph");
  glyph.hidden = !(atHome || src);
  if (atHome || src) {
    img.removeAttribute("src"); img.style.display = "none"; img.dataset.pkg = "";
    glyph.innerHTML = atHome ? HOME_ICON : src.tuner ? TV_ICON : SRC_ICON;
  } else if (img.dataset.pkg !== s.foreground) {
    img.style.display = "";
    img.dataset.pkg = s.foreground; img.style.visibility = ""; img.removeAttribute("src");
    iconFor(s.foreground, img);
  }
}

/* ---------------- touchpad ---------------- */
(function touchpad() {
  const tp = $("tpad"), dot = $("tdot");
  let mode = "buttons";
  try { mode = localStorage.getItem("odintv-pad") || "buttons"; } catch (e) {}
  function setMode(m) {
    mode = m;
    try { localStorage.setItem("odintv-pad", m); } catch (e) {}
    $("tpad").hidden = m !== "touch";
    $("pad").hidden = m === "touch";
    document.querySelector(".pad-hint").hidden = m === "touch";
    document.querySelectorAll("[data-pad]").forEach(b => mark(b, b.dataset.pad === m));
  }
  document.querySelectorAll("[data-pad]").forEach(b => b.addEventListener("click", () => setMode(b.dataset.pad)));
  setMode(mode);
  const STEP = 42;
  let o = null, start = null, moved = false;
  tp.addEventListener("pointerdown", e => {
    try { tp.setPointerCapture(e.pointerId); } catch (x) {}
    const r = tp.getBoundingClientRect();
    o = { x: e.clientX, y: e.clientY }; start = { x: e.clientX, y: e.clientY, t: Date.now() }; moved = false;
    dot.style.left = (e.clientX - r.left) + "px"; dot.style.top = (e.clientY - r.top) + "px"; dot.classList.add("on");
  });
  tp.addEventListener("pointermove", e => {
    if (!o) return;
    const r = tp.getBoundingClientRect();
    dot.style.left = (e.clientX - r.left) + "px"; dot.style.top = (e.clientY - r.top) + "px";
    const dx = e.clientX - o.x, dy = e.clientY - o.y;
    if (Math.abs(dx) >= STEP || Math.abs(dy) >= STEP) {
      // every STEP pixels of travel = one key press, like a trackpad
      sendKey(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
      o = { x: e.clientX, y: e.clientY };
      moved = true;
    }
  });
  function end(e) {
    if (!start) return;
    dot.classList.remove("on");
    const far = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (!moved && far < 12 && Date.now() - start.t < 500) sendKey("ok");
    o = start = null;
  }
  tp.addEventListener("pointerup", end);
  tp.addEventListener("pointercancel", () => { dot.classList.remove("on"); o = start = null; });
})();

/* ---------------- onboarding ---------------- */
let obSteps = [], obIndex = 0, obFavs = null;
function onboardingDone() {
  try { return localStorage.getItem("odintv-onboard") === "1"; } catch (e) { return true; }
}
function finishOnboarding() {
  try { localStorage.setItem("odintv-onboard", "1"); } catch (e) {}
  $("onboard").hidden = true;
  if (obFavs) { saveSettings({ favorites: obFavs }, true).then(loadApps); obFavs = null; }
  refresh();
}
async function startOnboarding() {
  if (onboardingDone()) return;
  const s = lastStatus || {};
  const standalone = window.navigator.standalone || window.matchMedia("(display-mode: standalone)").matches;
  obSteps = [];
  // Philips first: one PIN unlocks most features right away. The ADB setup happens on the TV.
  if (s.philips && !(s.philips_info && s.philips_info.paired)) obSteps.push("philips");
  if (!(s.adb && s.adb.ok)) obSteps.push("tv");
  if (!standalone && !isComputer()) obSteps.push("home");
  obSteps.push("apps", "done");
  obIndex = 0;
  if (!allApps.length) await loadApps();
  obFavs = allApps.filter(a => a.fav).map(a => a.pkg);
  $("onboard").hidden = false;
  renderOb();
}
function obIcon(cls, svg) { const d = el("div", "big-ic " + cls); d.innerHTML = svg; return d; }
function renderOb() {
  const step = obSteps[obIndex], body = $("obBody");
  body.innerHTML = "";
  $("obDots").innerHTML = obSteps.map((_, i) => '<i class="' + (i <= obIndex ? "on" : "") + '"></i>').join("");
  $("obNext").textContent = step === "done" ? t("ob.done") : t("ob.next");
  $("obLater").hidden = step === "done" || step === "apps";
  $("obSkip").hidden = step === "done";
  const h = (k) => el("h3", "", t(k));
  const p = (k) => { const d = el("div", "hint"); d.innerHTML = t(k); return d; };  // our own constant strings
  if (step === "tv") {
    body.append(obIcon("c-orange", '<svg class="i" viewBox="0 0 24 24"><rect x="2.5" y="4" width="19" height="13" rx="2.5"/><path d="M8 21h8M12 17v4"/></svg>'), h("ob.tv.title"), p("ob.tv.text"));
    const wz = el("div", "wz");
    body.appendChild(wz);
    startWizard(wz);
  } else if (step === "philips") {
    body.append(obIcon("c-blue", '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></svg>'), h("ob.ph.title"), p("ob.ph.text"));
    const start = el("button", "btn fill", t("philips.start"));
    start.style.margin = "0 auto";
    const row = el("div", "codeRow"); row.hidden = true;
    const pin = el("input", "field code"); pin.inputMode = "numeric"; pin.maxLength = 6;
    const ok = el("button", "btn fill", t("philips.connect"));
    row.append(pin, ok);
    start.addEventListener("click", () => busy(start, async () => { await api("/api/philips/pair/start", "POST"); row.hidden = false; start.hidden = true; pin.focus(); }));
    ok.addEventListener("click", () => busy(ok, async () => {
      const v = pin.value.replace(/\D/g, "");
      if (v.length < 4) return;
      toast((await api("/api/philips/pair/finish", "POST", { pin: v })).msg);
      await refresh();
      obIndex++; renderOb();
    }));
    body.append(start, row);
  } else if (step === "home") {
    const ic = el("div", "a2hs-icon"); const img = el("img"); img.src = "/icon-magic.png"; ic.appendChild(img);
    const ol = el("ol", "a2hs-steps");
    if (insideApp()) { ol.className = "hint"; ol.innerHTML = t("a2hs.inapp", esc(location.host)); }
    else ol.innerHTML = t(/iPhone|iPad|iPod/.test(navigator.userAgent) ? "a2hs.ios" : "a2hs.android");  // our own constant strings
    body.append(ic, h("ob.home.title"), p("ob.home.why"), ol);
  } else if (step === "apps") {
    body.append(h("ob.apps.title"), p("ob.apps.text"));
    const grid = el("div", "ob-apps");
    allApps.filter(a => a.tv || a.fav).forEach(a => {
      const b = el("button", "app");
      mark(b, obFavs.includes(a.pkg));
      const ic = el("span", "ic"), img = el("img"); img.alt = ""; ic.appendChild(img); iconFor(a.pkg, img);
      b.append(ic, el("span", "lbl", a.label));
      b.addEventListener("click", () => {
        const i = obFavs.indexOf(a.pkg);
        if (i >= 0) obFavs.splice(i, 1); else if (obFavs.length < 16) obFavs.push(a.pkg);
        mark(b, obFavs.includes(a.pkg));
      });
      grid.appendChild(b);
    });
    body.appendChild(grid);
  } else {
    body.append(obIcon("c-green", '<svg class="i" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg>'), h("ob.done.title"), p("ob.done.text"));
  }
}
$("obNext").addEventListener("click", () => { if (obIndex >= obSteps.length - 1) finishOnboarding(); else { obIndex++; renderOb(); } });
$("obLater").addEventListener("click", () => { obIndex++; renderOb(); });
$("obSkip").addEventListener("click", finishOnboarding);

/* ---------------- setup guide (ADB), on the phone ---------------- */
// The TV says which step is missing (GET /api/setup); this shows it with the path for this kind of
// TV, ticks steps off by itself and can open the right settings screen on the TV (POST setup/open).
let wzBoxes = [], wzTimer = null, wzLast = null;
function startWizard(box) {
  if (!wzBoxes.includes(box)) wzBoxes.push(box);
  box.dataset.sig = "";
  wizardTick();
}
async function wizardTick() {
  clearTimeout(wzTimer);
  wzBoxes = wzBoxes.filter(b => b.isConnected);
  if (!wzBoxes.length) { wzTimer = null; return; }
  // Only while one is on screen: the onboarding sheet, or the setup card on the Home tab.
  const shown = !document.hidden && wzBoxes.some(b => b.offsetParent !== null);
  if (shown && cred) {
    try { wzLast = await api("/api/setup"); wzBoxes.forEach(renderWizard); } catch (e) {}
    if (wzLast && wzLast.step === "done") { wzTimer = null; refresh(); return; }
  }
  wzTimer = setTimeout(wizardTick, shown ? 2000 : 4000);
}
function renderWizard(box) {
  const w = wzLast;
  if (!w) return;
  const sig = JSON.stringify(w) + lang;
  if (sig === box.dataset.sig) return;  // keep the code field and focus while nothing changed
  box.dataset.sig = sig;
  box.innerHTML = "";
  if (w.step === "done") { box.appendChild(el("div", "wz-done", "✓ " + t("wz.done"))); return; }
  // Progress: developer mode, USB debugging, allowed.
  const devOn = w.dev === 1 || w.wifi === 1;
  const done = [devOn, devOn && (w.usb === 1 || w.wifi === 1), false];
  const bar = el("div", "wz-bar");
  done.forEach((d, i) => bar.appendChild(el("i", d ? "ok" : i + 1 === w.number ? "now" : "")));
  box.append(bar, el("small", "wz-no", t("wz.step", w.number)), el("h3", "", t("wz.t." + w.step)));
  const kind = w.kind || "android_tv";
  const path = t((w.step === "dev_off" ? "wz.p.about." : "wz.p.dev.") + kind);
  let key = "wz.b." + w.step;
  if (w.step === "approve" && w.stuck) key = "wz.b.stuck";
  if (I18N[lang][key + "." + kind]) key += "." + kind;
  const p = el("div", "hint"); p.innerHTML = t(key, esc(path));  // our own strings
  box.appendChild(p);
  if (w.step !== "checking") {
    const stuck = w.step === "approve" && w.stuck;
    const b = el("button", "primary", w.step === "approve" && !stuck ? t("wz.open.prompt") : t("wz.open"));
    b.addEventListener("click", () => busy(b, async () => {
      try { toast((await api("/api/setup/open", "POST")).msg); } catch (e) { toast(e.message, true); }
      setTimeout(wizardTick, 800);
    }));
    box.appendChild(b);
    if (!w.tv_screen && !(w.step === "approve" && !stuck)) box.appendChild(el("small", "wz-note", t("wz.tv_closed")));
  }
  if (w.step === "net_off" && w.sdk >= 30) {
    const h = el("div", "hint"); h.innerHTML = t("wz.wireless");
    const row = el("div", "codeRow");
    const inp = el("input", "field code"); inp.inputMode = "numeric"; inp.maxLength = 6; inp.placeholder = "000000"; inp.autocomplete = "off"; inp.setAttribute("aria-label", t("a.code"));
    const pb = el("button", "btn fill", t("setup.pair"));
    pb.addEventListener("click", () => adbPairCode(inp, pb));
    row.append(inp, pb);
    box.append(h, row);
  }
  box.appendChild(el("small", "wz-note", t("wz.auto")));
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && wzBoxes.length) wizardTick(); });

/* ---------------- setup (ADB) ---------------- */
function adbPair(inputId, btn) { return adbPairCode($(inputId), btn); }
async function adbPairCode(input, btn) {
  const code = input.value.replace(/\D/g, "");
  if (code.length !== 6) { toast(t("pair.short"), true); return; }
  await busy(btn, async () => {
    const r = await api("/api/adb/pair", "POST", { code });
    toast(r.msg);
    input.value = "";
    setTimeout(refresh, 1500);
  });
}
$("adbPair2").addEventListener("click", e => adbPair("adbCode2", e.currentTarget));
// "Check again" may show the TV's prompt again (polling never does once it was dismissed).
async function retryAdb() { try { await api("/api/adb/retry", "POST"); } catch (e) {} await refresh(); }
$("setupRetry").addEventListener("click", e => busy(e.currentTarget, retryAdb));

/* ---------------- actions ---------------- */
document.querySelectorAll("[data-a]").forEach(b => b.addEventListener("click", async () => {
  const a = b.dataset.a;
  if (a === "reboot" && !confirm(t("confirm.reboot"))) return;
  if (a === "sleep" && !confirm(t("confirm.sleep"))) return;
  if (a === "clean") { cleaning = true; lockSources(); }
  await busy(b, async () => {
    const r = await api("/api/action/" + a, "POST");
    toast(r.msg);
    if (a === "clean") { $("cleanSub").textContent = r.msg; $("cleanSub").classList.remove("hint"); loadDebloatCount(); }
    if (a === "reboot" || a === "sleep") setOnline(false, t(a === "reboot" ? "restarting" : "sleeping"));
    else setTimeout(refresh, 1200);
  });
  // keep source buttons paused a moment longer: the page settles after the result shows
  if (a === "clean") setTimeout(() => { cleaning = false; lockSources(); }, 1500);
}));

/* ---------------- apps ---------------- */
const iconCache = {};
async function iconFor(pkg, img) {
  try {
    if (!iconCache[pkg]) iconCache[pkg] = URL.createObjectURL(await apiBlob("/api/appicon/" + pkg));
    img.src = iconCache[pkg];
  } catch (e) {}
}
let allApps = [];
async function loadApps() {
  try {
    allApps = (await api("/api/apps")).apps || [];
    allApps.forEach(a => { appLabels[a.pkg] = a.label; });
    renderApps();
  } catch (e) {}
}
function renderApps() {
  const box = $("apps");
  box.innerHTML = "";
  const favs = allApps.filter(a => a.fav);
  if (!favs.length) { box.appendChild(el("div", "empty", t("no.apps"))); return; }
  favs.forEach(a => {
    const b = el("button", "app");
    const ic = el("span", "ic"), img = el("img");
    img.alt = "";
    ic.appendChild(img);
    b.append(ic, el("span", "lbl", a.label));
    iconFor(a.pkg, img);
    if (a.pkg === AIRPLAY_PKG) { b.addEventListener("click", () => busy(b, () => openAirplay(true))); box.appendChild(b); return; }
    b.addEventListener("click", () => busy(b, async () => {
      const r = await api("/api/launch/" + a.pkg, "POST");
      toast(r.msg);
      setTimeout(refresh, 1500);
    }));
    box.appendChild(b);
  });
}

/* ---------------- sources ---------------- */
const SRC_ICON = '<svg class="i" viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="10" rx="2"/><path d="M7 16v2M17 16v2M7 10h.01M10 10h4"/></svg>';
const TV_ICON = '<svg class="i" viewBox="0 0 24 24"><rect x="2.5" y="7" width="19" height="13" rx="2.5"/><path d="M8 3l4 4 4-4"/></svg>';
const HOME_ICON = '<svg class="i" viewBox="0 0 24 24"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>';
let cleaning = false, srcSig = "";
function lockSources() {
  document.querySelectorAll("#sources .src").forEach(b => b.classList.toggle("wait", cleaning));
}
// A tap only counts on a tile that has been on screen for a moment: protects against the page
// shifting under a finger (a tap meant for something else must never switch the TV's input).
function srcTap(b, fn) {
  b.addEventListener("click", () => {
    if (cleaning || performance.now() - (b._born || 0) < 700) return;
    busy(b, fn);
  });
}
function renderSources(list, activeId, atHome) {
  const active = list.filter(s => s.connected);
  $("sourcesBox").hidden = !active.length;
  const box = $("sources");
  // Rebuild only when the list itself changes; otherwise just move the highlight.
  const sig = lang + "|" + active.map(s => s.id + "=" + s.name).join(",");
  if (sig === srcSig && box.children.length) {
    [...box.children].forEach(b => mark(b, b._id ? b._id === activeId : !!atHome));
    lockSources();
    return;
  }
  srcSig = sig;
  box.innerHTML = "";
  const born = performance.now();
  if (active.length) {
    // way back from an HDMI input to the TV's own home screen
    const h = el("button", "src");
    h._born = born;
    const ic = el("span", "ic home");
    ic.innerHTML = HOME_ICON;
    const tx = el("span", "t");
    tx.append(el("b", "", t("src.home")), el("small", "", t("src.home.sub")));
    h.append(ic, tx);
    mark(h, !!atHome);
    srcTap(h, async () => { await api("/api/remote/home", "POST"); toast(t("src.home.ok")); setTimeout(refresh, 1200); });
    box.appendChild(h);
  }
  active.forEach(src => {
    const b = el("button", "src");
    b._born = born; b._id = src.id;
    const ic = el("span", "ic" + (src.tuner ? " tv" : ""));
    ic.innerHTML = src.tuner ? TV_ICON : SRC_ICON;
    const tx = el("span", "t");
    tx.append(el("b", "", src.name));
    if (src.tuner) tx.append(el("small", "", t("src.tv.sub")));
    else if (src.name !== src.label) tx.append(el("small", "", src.label));
    b.append(ic, tx);
    mark(b, src.id === activeId);
    srcTap(b, async () => {
      const r = await api("/api/source", "POST", { id: src.id });
      toast(r.msg + " · " + t("src.back"));
      setTimeout(refresh, 1500);
    });
    box.appendChild(b);
  });
}

/* ---------------- remote ---------------- */
let keyChain = Promise.resolve();
function sendKey(k) {
  // Keys go one after another so fast taps arrive in order.
  keyChain = keyChain.then(() => api("/api/remote/" + k, "POST")).catch(e => { if (!(e instanceof ApiError && e.status === 401)) toast(e.message, true); });
  return keyChain;
}
(function pad() {
  const pad = $("pad"), glow = $("padGlow"), ok = $("okb");
  const ANG = { up: 0, right: 90, down: 180, left: 270 };
  let start = null, dir = null, holdT = null, repT = null, repeated = false;
  function flash(d) {
    const e = d === "ok" ? ok : pad.querySelector('.ar[data-dir="' + d + '"]');
    if (d !== "ok" && glow) { glow.style.setProperty("--a", ANG[d] + "deg"); glow.classList.add("hit"); }
    e.classList.add("hit");
    setTimeout(() => { e.classList.remove("hit"); if (glow) glow.classList.remove("hit"); }, 160);
  }
  function zone(x, y) {
    const r = pad.getBoundingClientRect();
    const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < r.width * 0.2) return "ok";
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
  }
  function stop() { clearTimeout(holdT); clearInterval(repT); holdT = repT = null; }
  pad.addEventListener("pointerdown", e => {
    try { pad.setPointerCapture(e.pointerId); } catch (x) {}
    start = { x: e.clientX, y: e.clientY };
    dir = zone(e.clientX, e.clientY);
    repeated = false;
    if (dir !== "ok") holdT = setTimeout(() => { repeated = true; repT = setInterval(() => { flash(dir); sendKey(dir); }, 160); }, 420);
  });
  pad.addEventListener("pointermove", e => { if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 24 && !repeated) stop(); });
  pad.addEventListener("pointerup", e => {
    if (!start) return;
    stop();
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    let k = dir;
    if (Math.hypot(dx, dy) > 28) k = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
    else if (repeated) k = null;
    start = null;
    if (k) { flash(k); sendKey(k); }
  });
  pad.addEventListener("pointercancel", () => { stop(); start = null; });
  // Fingers and mice land on the pad itself (above); a click on a button here comes from a keyboard or a screen reader.
  pad.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { const d = b.dataset.dir || "ok"; flash(d); sendKey(d); }));
})();
document.querySelectorAll("[data-r]").forEach(b => b.addEventListener("click", () => sendKey(b.dataset.r)));

/* ---------------- volume ---------------- */
let volState = null, volTimer = null;
function paintVol() {
  const v = $("vol");
  v.style.setProperty("--p", (100 * (v.value - v.min) / Math.max(1, v.max - v.min)) + "%");
  const muted = volState && volState.muted;
  v.classList.toggle("muted", !!muted);
  mark($("mute"), !!muted);
  $("volVal").textContent = muted ? t("muted") : v.value;
}
// "steps" mode: the TV does not report a usable level (HDMI stick, soundbar over ARC, unknown
// format). Then only − / + / mute are shown and they send the remote's volume keys.
function volSteps(on) {
  $("vol").hidden = on;
  $("volCard").classList.toggle("steps", on);
}
async function loadVolume() {
  try {
    volState = await api("/api/volume");
    volSteps(!!volState.fixed);
    if (volState.fixed) { $("volVal").textContent = volState.muted ? t("muted") : t("vol.ext"); return; }
    if (!$("vol").matches(":active")) { $("vol").min = volState.min; $("vol").max = volState.max; $("vol").value = volState.current; }
    paintVol();
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return;
    volState = null; volSteps(true); $("volVal").textContent = t("vol.ext");
  }
}
function sendVol(body) {
  return api("/api/volume", "POST", body).then(r => { toast(r.msg); return loadVolume(); })
    .catch(e => { if (!(e instanceof ApiError && e.status === 401)) toast(e.message, true); });
}
$("vol").addEventListener("input", () => { if (volState) volState.muted = false; paintVol(); });
$("vol").addEventListener("change", () => sendVol({ value: Number($("vol").value), muted: false }));
document.querySelectorAll("[data-vol]").forEach(b => b.addEventListener("click", () => {
  if (!volState || volState.fixed) { sendVol({ step: Number(b.dataset.vol) }); return; }
  const v = $("vol");
  v.value = Math.max(Number(v.min), Math.min(Number(v.max), Number(v.value) + Number(b.dataset.vol)));
  if (volState) volState.muted = false;
  paintVol();
  clearTimeout(volTimer);
  volTimer = setTimeout(() => sendVol({ value: Number(v.value), muted: false }), 350);
}));
$("mute").addEventListener("click", () => {
  if (!volState) { sendKey("mute"); return; }
  const m = !(volState && volState.muted);
  if (volState) volState.muted = m;
  paintVol();
  sendVol({ muted: m });
});

/* ---------------- picture (Philips) ---------------- */
const STYLE_INFO = {
  en: { "Vivid": "Saturated", "Natural": "Realistic", "ECO": "Saves energy", "Movie": "Cinema tones", "Game": "Low latency",
        "Personal": "Your settings", "Monitor": "For PCs", "Bright": "Bright room", "Dark": "Dark room" },
  tr: { "Canlı": "Doygun renk", "Doğal": "Gerçekçi", "ECO": "Az enerji", "Film": "Sinema tonları", "Oyun": "Az gecikme",
        "Kişisel": "Senin ayarın", "Monitör": "Bilgisayar", "Parlak": "Aydınlık oda", "Koyu": "Karanlık oda" },
};
const STYLE_GRAD = [
  [/vivid|canlı|lebendig|vif|vivace/i, "linear-gradient(120deg,#ff3d6e,#ffb400,#1ed6ff)"],
  [/natur|doğal/i, "linear-gradient(120deg,#8fb9a8,#e8d9b5)"],
  [/eco/i, "linear-gradient(120deg,#1f8a4c,#7be08f)"],
  [/movie|film|cinema|kino/i, "linear-gradient(120deg,#2a1608,#c8782f)"],
  [/game|oyun|spiel|jeu/i, "linear-gradient(120deg,#5a22ff,#ff2bd6)"],
  [/personal|kişisel|persönlich/i, "linear-gradient(120deg,#6f86ff,#c77dff)"],
  [/monitor|monitör/i, "linear-gradient(120deg,#1b6dff,#c9e2ff)"],
  [/bright|parlak|hell/i, "linear-gradient(120deg,#ffcf5a,#fff3c4)"],
  [/dark|koyu|dunkel/i, "linear-gradient(120deg,#0b0d1a,#3d3f73)"],
];
const styleBase = n => n.replace(/^(HDR|HLG|Dolby Vision)\s+/, "");
// TV style names come in the TV's language; descriptions follow the panel's language.
const STYLE_KEY = { "vivid": "Vivid", "canlı": "Vivid", "natural": "Natural", "doğal": "Natural", "eco": "ECO",
  "movie": "Movie", "film": "Movie", "game": "Game", "oyun": "Game", "personal": "Personal", "kişisel": "Personal",
  "monitor": "Monitor", "monitör": "Monitor", "bright": "Bright", "parlak": "Bright", "dark": "Dark", "koyu": "Dark" };
const STYLE_DESC_TR = { Vivid: "Doygun renk", Natural: "Gerçekçi", ECO: "Az enerji", Movie: "Sinema tonları", Game: "Az gecikme",
  Personal: "Senin ayarın", Monitor: "Bilgisayar", Bright: "Aydınlık oda", Dark: "Karanlık oda" };
function styleDesc(n) {
  const k = STYLE_KEY[styleBase(n).toLocaleLowerCase("tr")] || STYLE_KEY[styleBase(n).toLowerCase()];
  if (!k) return "";
  return lang === "tr" ? STYLE_DESC_TR[k] : (STYLE_INFO.en[k] || "");
}
function styleGrad(n) { for (const [re, g] of STYLE_GRAD) if (re.test(n)) return g; return "linear-gradient(120deg,#555,#999)"; }
let picBusy = false, lastPicture = null;
function renderPicture(p) {
  lastPicture = p;
  const box = $("styles");
  box.innerHTML = "";
  const all = p.styles || [];
  const hidden = p.hidden || [];
  const dv = all.some(n => n.startsWith("Dolby Vision"));
  const hdr = dv || all.some(n => /^(HDR|HLG)/.test(n));
  $("picBadge").hidden = !hdr;
  $("picBadge").textContent = dv ? "DOLBY VISION" : "HDR";
  $("picBadge").className = "badge" + (dv ? " dv" : "");
  $("picNow").textContent = "";
  if (p.menu === false) {
    $("picNow").append("—");
    $("picNow").appendChild(el("small", "", t(p.brightness_ok === false ? "pic.no_menu.nob" : "pic.no_menu")));
  } else if (!all.length) {
    $("picNow").append("—");
    $("picNow").appendChild(el("small", "", t("pic.none")));
    const c = el("button", "chip", t("pic.read"));
    c.style.gridColumn = "1 / -1";
    c.addEventListener("click", () => busy(c, () => api("/api/picture/refresh", "POST")).finally(loadPicture));
    box.appendChild(c);
  } else {
    $("picNow").append(p.current || "—");
    $("picNow").appendChild(el("small", "", p.current ? styleDesc(p.current) : ""));
    all.filter(n => n === p.current || hidden.indexOf(styleBase(n)) < 0).forEach(name => {
      const tl = el("button", "tile");
    mark(tl, name === p.current);
      tl.style.setProperty("--g", styleGrad(name));
      tl.append(el("i"), el("b", "", styleBase(name)), el("span", "", styleDesc(name)));
      tl.addEventListener("click", () => applyStyle(name, tl, p.current));
      box.appendChild(tl);
    });
    box.appendChild(sceneTile(all, p.current));
    const n = box.children.length, rest = n % 3;
    if (rest) box.lastChild.style.gridColumn = "span " + (4 - rest);
  }
  // false: paired, but this model does not let the panel read or change the backlight.
  $("brightBox").hidden = p.brightness_ok === false;
  $("brightNo").hidden = p.brightness_ok !== false;
  if (p.brightness !== null && p.brightness !== undefined && !$("bright").matches(":active")) {
    $("bright").value = p.brightness;
    paintBright();
  }
}
function lockStyles(on, note) {
  picBusy = on;
  $("styles").classList.toggle("locked", on);
  $("picNote").textContent = on ? note : "";
}
function applyStyle(name, tile, current) {
  if (picBusy || name === current) return;
  lockStyles(true, t("pic.applying", styleBase(name)));
  busy(tile, async () => { toast((await api("/api/picture/style", "POST", { name })).msg); })
    .finally(() => { lockStyles(false); loadPicture(); });
}
// "Cinema": movie style (Dolby Vision "Dark" for HDR content) + Ambilight following the video.
function sceneTile(all, current) {
  const target = all.find(n => /movie|film|cinema|kino/i.test(styleBase(n))) || all.find(n => /dark|koyu|dunkel/i.test(styleBase(n)));
  const tl = el("button", "tile scene");
  tl.style.setProperty("--g", "linear-gradient(120deg,#1a0f05,#c8782f 55%,#6b85ff)");
  tl.append(el("i"), el("b", "", t("scene")), el("span", "", t("scene.desc", target ? styleBase(target) : "—")));
  tl.addEventListener("click", () => {
    if (picBusy) return;
    lockStyles(true, t("scene.busy"));
    busy(tl, async () => {
      if (target && target !== current) await api("/api/picture/style", "POST", { name: target });
      try { await api("/api/ambilight/video", "POST"); } catch (e) {}
      toast(t("scene.ok"));
    }).finally(() => { lockStyles(false); loadPicture(); refresh(); });
  });
  return tl;
}
function paintBright() {
  const v = $("bright").value;
  $("bright").style.setProperty("--p", v + "%");
  $("brightVal").textContent = v;
  document.querySelectorAll(".presets .chip").forEach(c => mark(c, Number(c.dataset.b) === Number(v)));
}
async function loadPicture() {
  if ($("tabPicture").hidden) return;
  try { const p = await api("/api/picture"); if (p.supported) renderPicture(p); } catch (e) {}
}
let brightTimer = null;
function sendBright(target) { return busy(target, async () => { toast((await api("/api/picture/brightness", "POST", { value: Number($("bright").value) })).msg); }); }
$("bright").addEventListener("input", paintBright);
$("bright").addEventListener("change", e => sendBright(e.target));
document.querySelectorAll(".step[data-step]").forEach(b => b.addEventListener("click", () => {
  $("bright").value = Math.max(0, Math.min(100, Number($("bright").value) + Number(b.dataset.step)));
  paintBright();
  clearTimeout(brightTimer);
  brightTimer = setTimeout(() => sendBright($("bright")), 450);
}));
document.querySelectorAll(".presets .chip").forEach(c => c.addEventListener("click", () => { $("bright").value = c.dataset.b; paintBright(); sendBright(c); }));

/* ---------------- Ambilight / Philips pairing ---------------- */
$("philipsHomePair").addEventListener("click", () => $("philipsPair").click());
$("philipsPair").addEventListener("click", e => busy(e.currentTarget, async () => {
  await api("/api/philips/pair/start", "POST");
  $("philipsPin").value = "";
  showSheet("pinSheet");
  setTimeout(() => $("philipsPin").focus(), 300);
}));
$("philipsPinDone").addEventListener("click", e => busy(e.currentTarget, async () => {
  const p = $("philipsPin").value.replace(/\D/g, "");
  if (p.length < 4) return;
  toast((await api("/api/philips/pair/finish", "POST", { pin: p })).msg);
  closeSheet();
  await refresh();
  loadPicture();
}));
$("ambPair").addEventListener("click", () => $("philipsPair").click());
document.querySelectorAll("[data-amb], [data-rgb]").forEach(b => b.addEventListener("click", e => {
  if (!b.parentElement.classList.contains("needpair")) return;
  e.stopImmediatePropagation();
  toast(t("amb.pair_first"));
  $("ambPair").focus();
}));
$("philipsDiag").addEventListener("click", e => busy(e.currentTarget, async () => {
  const d = await api("/api/philips/diag");
  delete d.ok;
  $("diagText").value = JSON.stringify(d, null, 2);
  showSheet("diagSheet");
}));
$("diagCopy").addEventListener("click", async () => {
  const ta = $("diagText");
  try { await navigator.clipboard.writeText(ta.value); toast(t("diag.copied")); return; } catch (e) {}
  ta.focus(); ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch (e) {}
  toast(t(ok ? "diag.copied" : "diag.select"));
});
document.querySelectorAll("[data-amb]").forEach(b => b.addEventListener("click", () => busy(b, async () => {
  toast((await api("/api/ambilight/" + b.dataset.amb, "POST")).msg);
  setTimeout(refresh, 600);
})));
document.querySelectorAll("[data-rgb]").forEach(b => b.addEventListener("click", () => busy(b, async () => {
  const [r, g, bl] = b.dataset.rgb.split(",").map(Number);
  toast((await api("/api/ambilight/color", "POST", { r, g, b: bl })).msg);
})));

/* ---------------- keyboard ---------------- */
document.querySelectorAll('[data-open="kb"]').forEach(b => b.addEventListener("click", () => { showSheet("kbSheet"); setTimeout(() => $("kbText").focus(), 300); }));
$("kbSend").addEventListener("click", e => busy(e.currentTarget, async () => {
  const text = $("kbText").value;
  if (!text) return;
  const r = await api("/api/keyboard", "POST", { text });
  $("kbText").value = "";
  toast(r.msg);
}));
document.querySelectorAll("[data-key]").forEach(b => b.addEventListener("click", () => busy(b, () => api("/api/key/" + b.dataset.key, "POST"))));

/* ---------------- screenshot ---------------- */
async function loadShot() {
  $("shotSpin").style.display = "";
  $("shotImg").removeAttribute("src");
  try {
    const blob = await apiBlob("/api/screenshot");
    // data: URL so iOS offers "Add to Photos" on long-press.
    $("shotImg").src = await new Promise(res => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(blob); });
  } catch (e) { if (!(e instanceof ApiError && e.status === 401)) toast(e.message, true); }
  finally { $("shotSpin").style.display = "none"; }
}
$("openShot").addEventListener("click", () => { showSheet("shotSheet"); loadShot(); });
$("shotAgain").addEventListener("click", loadShot);

/* ---------------- party mode ---------------- */
let surpriseRunning = false;
function renderParty(enabled, running) {
  surpriseRunning = !!running;
  $("openSurprise").hidden = !enabled && !running;
  $("openSurprise").classList.toggle("running", surpriseRunning);
  $("surpriseLabel").textContent = t(surpriseRunning ? "party.running" : "party.label");
  $("surpriseSub").textContent = surpriseRunning ? t("party.stop") : "";
  mark($("partyTog"), !!enabled);
}
$("openSurprise").addEventListener("click", async () => {
  if (surpriseRunning) {
    await busy($("openSurprise"), async () => { await api("/api/surprise/stop", "POST"); renderParty(true, false); toast(t("party.stopped")); });
    return;
  }
  showSheet("surSheet");
});
$("surGo").addEventListener("click", e => busy(e.currentTarget, async () => {
  await api("/api/surprise", "POST", { message: $("surMsg").value.trim() || t("party.msg") });
  closeSheet();
  renderParty(true, true);
  toast(t("party.started"));
}));

/* ---------------- settings ---------------- */
let settings = null;
async function loadSettings() {
  try {
    settings = await api("/api/settings");
    renderDevices(settings.devices || []);
    mark($("partyTog"), !!settings.partyMode);
    mark($("updTog"), settings.updateCheck !== false);
    mark($("repTog"), !!settings.report);
  } catch (e) {}
  if (!allApps.length) await loadApps();
  renderFavList();
  loadLaunchers();
  loadAddons();
  loadDebloatCount();
  if (!$("tabPicture").hidden) { await loadPicture(); renderStyleList(); }
}
async function saveSettings(patch, quiet) {
  try { const r = await api("/api/settings", "POST", patch); if (!quiet) toast(r.msg); }
  catch (e) { toast(e.message, true); }
}
function renderFavList() {
  const order = $("favOrder"), rest = $("favList");
  order.innerHTML = ""; rest.innerHTML = "";
  const favs = allApps.filter(a => a.fav), others = allApps.filter(a => !a.fav);
  const saveOrder = () => saveSettings({ favorites: allApps.filter(x => x.fav).map(x => x.pkg) }, true).then(renderApps);
  const toggle = (a, on) => async () => {
    a.fav = on;
    if (on) { allApps.splice(allApps.indexOf(a), 1); const lastFav = allApps.filter(x => x.fav).length; allApps.splice(lastFav, 0, a); }
    await saveOrder();
    renderFavList();
  };
  if (!favs.length) { const r = el("div", "row"); r.appendChild(el("div", "hint", t("favs.none"))); order.appendChild(r); }
  favs.forEach(a => {
    const li = el("div", "row");
    li.dataset.pkg = a.pkg;
    const hd = el("span", "handle", "≡");
    const img = el("img"); img.alt = ""; iconFor(a.pkg, img);
    const g = el("div", "grow", a.label);
    const tog = switchEl(a.label, true);
    tog.addEventListener("click", toggle(a, false));
    li.append(hd, img, g, tog);
    order.appendChild(li);
    hd.addEventListener("pointerdown", e => {
      e.preventDefault();
      li.classList.add("dragging");
      // Listen on the window: moving the row in the DOM drops any pointer capture on it.
      const move = ev => {
        ev.preventDefault();
        const rows = [...order.children];
        const over = rows.find(r => { const b = r.getBoundingClientRect(); return ev.clientY > b.top && ev.clientY < b.bottom; });
        if (over && over !== li) {
          const b = over.getBoundingClientRect();
          order.insertBefore(li, ev.clientY > b.top + b.height / 2 ? over.nextSibling : over);
        }
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
        li.classList.remove("dragging");
        const pkgs = [...order.children].map(r => r.dataset.pkg).filter(Boolean);
        const favApps = pkgs.map(p => allApps.find(x => x.pkg === p));
        allApps = favApps.concat(allApps.filter(x => !x.fav));
        saveOrder();
      };
      window.addEventListener("pointermove", move, { passive: false });
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    });
  });
  others.forEach(a => {
    const li = el("div", "row");
    const img = el("img"); img.alt = ""; iconFor(a.pkg, img);
    const tog = switchEl(a.label, false);
    tog.addEventListener("click", toggle(a, true));
    li.append(img, el("div", "grow", a.label), tog);
    rest.appendChild(li);
  });
}
function renderStyleList() {
  const box = $("styleList");
  box.innerHTML = "";
  if (!lastPicture || !(lastPicture.styles || []).length) { const r = el("div", "row"); r.appendChild(el("div", "hint", t("pic.none"))); box.appendChild(r); return; }
  const hidden = new Set(lastPicture.hidden || []);
  const bases = [...new Set(lastPicture.styles.map(styleBase))];
  bases.forEach(b => {
    const li = el("div", "row");
    const tog = switchEl(b, !hidden.has(b));
    tog.addEventListener("click", async () => {
      if (hidden.has(b)) hidden.delete(b); else hidden.add(b);
      mark(tog, !hidden.has(b));
      lastPicture.hidden = [...hidden];
      await saveSettings({ hiddenStyles: [...hidden] }, true);
      renderPicture(lastPicture);
    });
    li.append(el("div", "grow", b), tog);
    box.appendChild(li);
  });
  const h = el("div", "row"); h.appendChild(el("div", "hint", t("styles.hint"))); box.appendChild(h);
}
function renderDevices(list) {
  const box = $("devList");
  box.innerHTML = "";
  list.forEach(d => {
    const li = el("div", "row");
    const g = el("div", "grow", d.name);
    g.appendChild(el("small", "", (d.current ? t("this.phone") + " · " : "") + new Date(d.created).toLocaleDateString(lang)));
    const rm = el("button", "link bad", t("remove"));
    rm.addEventListener("click", async () => {
      if (d.current && !confirm(t("unpair.confirm"))) return;
      try {
        await api("/api/devices/revoke", "POST", { id: d.id });
        if (d.current) { forgetCred(); showPairing(); } else loadSettings();
      } catch (e) { toast(e.message, true); }
    });
    li.append(g, rm);
    box.appendChild(li);
  });
}
/* ---------------- speed up (debloat suggestions) ---------------- */
let speedItems = [], speedSel = new Set(), speedMax = 10, speedMaker = null;
const MAKERS = { philips: "Philips", arcelik: "Grundig / Beko", tcl: "TCL", sony: "Sony", hisense: "Hisense", xiaomi: "Xiaomi" };
// Ads and tracking are safe to turn off on every list: they start ticked, the rest is the user's call.
const AUTO_GROUPS = ["ads", "telemetry"];
async function loadDebloatCount() {
  try {
    const d = await api("/api/debloat");
    speedItems = d.items || [];
    speedMax = d.max || 10;
    speedMaker = d.maker || null;
    const n = speedItems.filter(i => i.enabled).length, off = speedItems.length - n;
    $("speedCount").textContent = String(n);
    $("speedCount").hidden = !n;
    $("speedSub").textContent = t("speed.sub.n", n, off);
  } catch (e) {}
}
/** Many of these have no name a person would know: then what it does comes first, and the package below. */
function speedText(i) {
  const named = i.label !== i.pkg, d = el("div", "grow", named ? i.label : i.reason);
  d.appendChild(el("small", "", named ? i.reason : i.pkg));
  return d;
}
function renderSpeed() {
  const box = $("speedList");
  box.innerHTML = "";
  const on = speedItems.filter(i => i.enabled);
  if (!on.length) box.appendChild(el("div", "hint", t("speed.none")));
  $("speedGo").hidden = !on.length;
  const groups = {};
  AUTO_GROUPS.forEach(g => { if (on.some(i => i.group === g)) groups[g] = []; });
  on.forEach(i => { (groups[i.group] = groups[i.group] || []).push(i); });
  Object.keys(groups).forEach(g => {
    box.appendChild(el("div", "grp", t("g." + g)));
    const list = el("div", "list");
    groups[g].forEach(i => {
      const row = el("div", "row");
      const txt = speedText(i);
      const c = el("button", "check");
      mark(c, speedSel.has(i.pkg));
      c.setAttribute("aria-label", txt.firstChild.textContent);
      c.addEventListener("click", () => {
        if (speedSel.has(i.pkg)) speedSel.delete(i.pkg);
        else if (speedSel.size >= speedMax) { toast(t("speed.max", speedMax), true); return; }
        else speedSel.add(i.pkg);
        mark(c, speedSel.has(i.pkg));
        paintSpeedGo();
      });
      row.append(txt, c);
      list.appendChild(row);
    });
    box.appendChild(list);
  });
  const off = speedItems.filter(i => !i.enabled);
  $("speedOffBox").hidden = !off.length;
  const ol = $("speedOffList");
  ol.innerHTML = "";
  off.forEach(i => {
    const row = el("div", "row");
    const txt = speedText(i);
    const b = el("button", "link", t("speed.on"));
    b.addEventListener("click", () => busy(b, async () => {
      toast((await api("/api/debloat/enable", "POST", { packages: [i.pkg] })).msg);
      await loadDebloatCount();
      renderSpeed();
    }));
    row.append(txt, b);
    ol.appendChild(row);
  });
  paintSpeedGo();
}
function paintSpeedGo() {
  $("speedGo").disabled = !speedSel.size;
  $("speedGo").textContent = speedSel.size ? (speedSel.size === 1 ? t("speed.go.1") : t("speed.go.n", speedSel.size)) : t("speed.go");
}
$("speedRow").addEventListener("click", async () => {
  speedSel = new Set();
  await loadDebloatCount();
  speedItems.filter(i => i.enabled && AUTO_GROUPS.includes(i.group)).slice(0, speedMax).forEach(i => speedSel.add(i.pkg));
  $("speedAuto").textContent = speedSel.size ? (MAKERS[speedMaker] ? t("speed.auto", MAKERS[speedMaker]) : t("speed.auto.none")) : "";
  $("speedAuto").hidden = !speedSel.size;
  renderSpeed();
  showSheet("speedSheet");
});
$("speedGo").addEventListener("click", e => {
  if (!speedSel.size || !confirm(speedSel.size === 1 ? t("speed.confirm.1") : t("speed.confirm", speedSel.size))) return;
  busy(e.currentTarget, async () => {
    toast((await api("/api/debloat/disable", "POST", { packages: [...speedSel] })).msg);
    speedSel = new Set();
    await loadDebloatCount();
    renderSpeed();
  });
});

/* ---------------- extras (AirPlay) ---------------- */
let addonPoll = null;
const esc = (v) => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const AIRPLAY_PKG = "io.github.jqssun.airplay";
let lastAirplay = null;
/** One word for where AirPlay stands: missing, busy, builtin, mirroring, ready or off. */
function apState(a) {
  if (!a) return "missing";
  if (a.state === "downloading" || a.state === "installing" || a.state === "starting") return "busy";
  if (a.installed && a.running) return lastStatus && lastStatus.foreground === AIRPLAY_PKG ? "mirroring" : "ready";
  if (a.installed) return "off";
  return a.builtIn ? "builtin" : "missing";
}
async function loadAddons() {
  let d;
  try { d = await api("/api/addons"); } catch (e) { return; }
  const a = lastAirplay = d.airplay, box = $("addonList"), st = apState(a);
  box.innerHTML = "";
  // One row that says where it stands; the sheet behind it explains and has the buttons.
  const row = el("button", "row tap");
  const ic = el("span", "ic c-teal");
  ic.innerHTML = '<svg class="i" viewBox="0 0 24 24"><path d="M5 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-1"/><path d="M12 15l5 6H7z"/></svg>';
  const txt = el("div", "grow", t("airplay.title"));
  const sub = el("small", "", st === "missing" ? t("airplay.desc", a.sizeMb) : st === "busy" ? busyText(a)
    : st === "builtin" ? t("airplay.builtin") : t("ap." + st));
  txt.appendChild(sub);
  const chev = el("span"); chev.innerHTML = '<svg class="i chev" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>';
  row.append(ic, txt);
  if (st === "ready" || st === "mirroring" || st === "builtin") row.appendChild(el("span", "dot on"));
  row.appendChild(chev.firstChild);
  row.addEventListener("click", () => openAirplay(false));
  box.appendChild(row);
  if (a.error && st !== "ready" && st !== "mirroring") txt.appendChild(el("small", "", a.error));
  if ($("apSheet").classList.contains("show")) renderAirplay();
  clearTimeout(addonPoll);
  if (st === "busy") addonPoll = setTimeout(loadAddons, 1500);
  else if (a.state === "done") loadApps();
}
function busyText(a) {
  return a.state === "downloading" ? t("airplay.dl", a.percent) : t(a.state === "starting" ? "airplay.starting" : "airplay.installing");
}
/** The AirPlay sheet: status, what it is, how to connect, and the one button that fits. */
let apFromHome = false;
function renderAirplay() {
  const a = lastAirplay, st = apState(a), body = $("apBody");
  body.innerHTML = "";
  const head = el("div", "ap-state " + (st === "ready" || st === "mirroring" || st === "builtin" ? "ok" : st === "off" ? "warn" : ""));
  head.append(el("span", "dot" + (st === "ready" || st === "mirroring" || st === "builtin" ? " on" : st === "off" ? " off" : "")),
    el("b", "", st === "busy" ? busyText(a) : st === "builtin" ? t("airplay.builtin") : t("ap." + st)));
  body.append(head, el("p", "hint", t("ap.what")));
  if (st === "off") {
    body.appendChild(el("p", "hint", t("ap.off.why")));
    const b = el("button", "primary", t("airplay.start"));
    b.addEventListener("click", () => busy(b, async () => {
      toast((await api("/api/addons/airplay/start", "POST")).msg);
      await refresh(); await loadAddons(); renderAirplay();
    }));
    body.appendChild(b);
  } else if (st === "missing" && !apFromHome) {
    const b = el("button", "primary", t("airplay.add"));
    b.addEventListener("click", () => busy(b, async () => { toast((await api("/api/addons/airplay", "POST")).msg); loadAddons(); }));
    body.appendChild(b);
  }
  if (st === "ready" || st === "mirroring" || st === "builtin") {
    body.appendChild(el("div", "grp", t("ap.how")));
    const ol = el("ol", "steps");
    ol.innerHTML = "<li>" + t("ap.s1") + "</li><li>" + t("ap.s2") + "</li><li>" + t("ap.s3", esc(a.name || "Android AirPlay")) + "</li>";  // our own strings; the name is escaped
    body.append(ol, el("p", "hint", t("ap.tip")));
  }
}
async function openAirplay(fromHome) {
  apFromHome = fromHome;
  if (fromHome || !lastAirplay) { try { lastAirplay = (await api("/api/addons")).airplay; } catch (e) { return; } }
  renderAirplay();
  showSheet("apSheet");
}

/* ---------------- home screen (launcher) ---------------- */
async function loadLaunchers() {
  let d;
  try { d = await api("/api/launchers"); } catch (e) { return; }
  const box = $("homeList");
  box.innerHTML = "";
  d.items.forEach(h => {
    const li = el("div", "row");
    const pkg = h.component.split("/")[0];
    const name = pkg === "com.google.android.tvlauncher" ? t("home.atv") : pkg === "com.google.android.apps.tv.launcherx" ? t("home.gtv") : h.label;
    const g = el("div", "grow", name);
    let b;
    if (h.current) b = el("span", "meta ok", "✓ " + t("home.current"));
    else {
      b = el("button", "btn tint", t("home.use"));
      b.addEventListener("click", () => {
        if (!confirm(t("home.confirm", h.label))) return;
        busy(b, async () => {
          const r = await api("/api/launcher", "POST", { component: h.component });
          toast(r.msg);
          loadLaunchers();
        });
      });
    }
    li.append(g, b);
    box.appendChild(li);
  });
  (d.recommended || []).forEach(r => {
    const li = el("div", "row");
    const g = el("div", "grow", r.label);
    g.appendChild(el("small", "", t(r.desc)));
    const b = el("button", "btn tint", t("home.install"));
    b.addEventListener("click", () => busy(b, async () => { toast((await api("/api/launcher/install", "POST", { pkg: r.pkg })).msg); }));
    li.append(g, b);
    box.appendChild(li);
  });
  const onlyStock = d.items.every(h => h.stock) && !(d.recommended || []).length;
  $("homeHint").textContent = onlyStock ? t("home.none") : d.googleTv ? t("home.gtvnote") : d.canDisableStock ? t("home.note") : "";
  $("homeRestore").hidden = !d.changed;
}
$("homeRestore").addEventListener("click", e => {
  if (!confirm(t("home.restore.confirm"))) return;
  busy(e.currentTarget, async () => { toast((await api("/api/launcher/restore", "POST")).msg); loadLaunchers(); });
});
$("partyTog").addEventListener("click", async () => {
  const on = !$("partyTog").classList.contains("on");
  mark($("partyTog"), on);
  await saveSettings({ partyMode: on });
  refresh();
});
$("unpair").addEventListener("click", async () => {
  if (!confirm(t("unpair.confirm"))) return;
  try { await api("/api/devices/revoke", "POST", { id: cred.id }); } catch (e) {}
  forgetCred();
  showPairing();
});

/* ---------------- app updates ---------------- */
// The TV checks GitHub (at most daily, can be turned off); installing happens only on a tap here.
let updInfo = null, updPoll = null, updFrom = null, updGone = false;
const NOTES_RE = /^https:\/\/github\.com\/odinozlen\/odin-tv-magic\/releases\//;
function fmtDay(ms) { try { return new Date(ms).toLocaleDateString(lang); } catch (e) { return ""; } }
function renderUpdate(u) {
  if (!u) return;
  updInfo = u;
  if (updFrom && u.current && u.current !== updFrom) {  // the new version answers: load its panel
    try { sessionStorage.setItem("odintv-updated", u.current); } catch (e) {}
    location.reload();
    return;
  }
  const working = /^(downloading|verifying|installing)$/.test(u.state);
  const show = !!u.available || working || updGone;
  mark($("updTog"), !!u.enabled);
  $("updCheck").disabled = !u.enabled;
  $("updState").textContent = !u.enabled ? t("upd.off") : u.available ? t("upd.avail", u.latest)
    : u.checked ? t("upd.current", u.current, fmtDay(u.checked)) : t("upd.never");
  $("updCard").hidden = !show;
  clearTimeout(updPoll);
  if (!show) return;
  const adbOk = !!caps.adb;
  $("updTitle").textContent = t("upd.title", u.latest || "");
  $("updText").textContent = updGone ? t("upd.restarting")
    : u.state === "downloading" ? t("upd.dl", u.percent || 0)
    : u.state === "verifying" ? t("upd.verifying")
    : u.state === "installing" ? t("upd.installing")
    : u.state === "error" ? (u.error || t("upd.failed"))
    : adbOk ? t("upd.text", u.current) : t("upd.basic");
  $("updGo").hidden = !adbOk || working || updGone;
  const notes = u.notes_url && NOTES_RE.test(u.notes_url);
  $("updNotes").hidden = !notes;
  if (notes) $("updNotes").href = u.notes_url;
  if (working || updGone) updPoll = setTimeout(loadUpdate, updGone ? 2000 : 1200);
}
async function loadUpdate() {
  try {
    const u = await api("/api/update");
    updGone = false;
    renderUpdate(u);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return;
    // While the TV installs, the app is restarted: keep waiting for it.
    if (updFrom) { updGone = true; renderUpdate(updInfo); }
  }
}
$("updGo").addEventListener("click", e => {
  if (!updInfo || !confirm(t("upd.confirm", updInfo.latest))) return;
  busy(e.currentTarget, async () => {
    const r = await api("/api/update/install", "POST");
    updFrom = updInfo.current;
    toast(r.msg);
    await loadUpdate();
  });
});
$("updTog").addEventListener("click", async () => {
  const on = !$("updTog").classList.contains("on");
  mark($("updTog"), on);
  await saveSettings({ updateCheck: on });
  loadUpdate();
});
$("repShow").addEventListener("click", e => busy(e.currentTarget, async () => {
  const r = await api("/api/report");
  if (!r.id) delete r.id;  // switch off: no id exists yet
  $("repJson").textContent = JSON.stringify(r, null, 2);
  showSheet("repSheet");
}));
$("repTog").addEventListener("click", async () => {
  const on = !$("repTog").classList.contains("on");
  mark($("repTog"), on);
  await saveSettings({ report: on });
});
$("updCheck").addEventListener("click", e => busy(e.currentTarget, async () => {
  toast((await api("/api/update/check", "POST")).msg);
  await loadUpdate();
}));
function updatedNotice() {
  let v = null;
  try { v = sessionStorage.getItem("odintv-updated"); sessionStorage.removeItem("odintv-updated"); } catch (e) {}
  if (v) toast(t("upd.done", v));
}

function renderMadeBy() {
  const box = $("madeBy");
  box.textContent = "";
  box.append(t("made.by", AUTHOR.name ? AUTHOR.name + " (@" + AUTHOR.handle + ")" : "@" + AUTHOR.handle) + " · ");
  const mail = el("a", "link", AUTHOR.email);
  mail.href = "mailto:" + AUTHOR.email;
  const gh = el("a", "link", "GitHub");
  gh.href = AUTHOR.repo; gh.target = "_blank"; gh.rel = "noopener";
  box.append(mail, " · ", gh);
}

function isComputer() {
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1) return false;
  return !window.matchMedia("(pointer: coarse)").matches;
}
/** Opened inside another app (a chat or a QR scanner): that keeps no pairing and has no "add to home screen". */
function insideApp() {
  try { localStorage.setItem("odintv-test", "1"); localStorage.removeItem("odintv-test"); } catch (e) { return true; }
  return /; wv\)|FBAN|FBAV|Instagram|Line\/|MicroMessenger|TikTok|Snapchat/.test(navigator.userAgent);
}

/* ---------------- start ---------------- */
let started = false;
async function start() {
  try { await syncClock(); } catch (e) { setOnline(false); $("now").textContent = t("tv.off"); }
  if (!cred) { showPairing(); return; }
  let tab = "home";
  try { tab = localStorage.getItem("odintv-tab") || "home"; } catch (e) {}
  await refresh();
  updatedNotice();
  await loadApps();
  loadDebloatCount();
  startOnboarding();
  showTab(tab);
  if (!started) {
    started = true;
    setInterval(() => { if (!document.hidden && cred) { refresh(); if (currentTab() === "remote") loadVolume(); } }, 15000);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden || !cred) return;
      refresh();
      if (currentTab() === "remote") loadVolume();
      if (currentTab() === "picture") loadPicture();
    });
  }
}

applyI18n();
// QR code from the TV: http://<tv>:8080/#pair=123456
function pairFromHash() {
  const m = location.hash.match(/pair=(\d{6})/);
  if (!m) return false;
  history.replaceState(null, "", location.pathname);
  syncClock().catch(() => {}).finally(() => { showPairing(); $("pairCode").value = m[1]; pairWith(m[1]); });
  return true;
}
window.addEventListener("hashchange", pairFromHash);
// Opened on a computer (often from the link an AI assistant or the TV showed): point to the phone first.
// The one-time code in #pair= is not used here, so the TV's QR code still works on the phone.
function onDesktop() {
  try { if (localStorage.getItem("odintv-desktop") === "1") return false; } catch (e) {}
  return isComputer();
}
if (onDesktop()) {
  $("deskScreen").hidden = false;
  $("deskGo").addEventListener("click", () => {
    try { localStorage.setItem("odintv-desktop", "1"); } catch (e) {}
    $("deskScreen").hidden = true;
    if (!pairFromHash()) start();
  });
} else if (!pairFromHash()) start();
