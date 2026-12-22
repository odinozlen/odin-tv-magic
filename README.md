# Odin TV Magic

### Your smart TV is slow, full of junk, and the remote is lost again. Fix all three from your phone.

**Odin TV Magic turns any phone browser into a fast remote for Android TV and Google TV, frees the TV's
memory in one tap and switches off the pre-installed bloat. No app on the phone, no root, no cloud;
by itself it only asks GitHub once a day for updates, and you can turn that off
([every request](SECURITY.md#requests-outside-your-network)).**

[Türkçe](README.tr.md)

<p align="center">
  <img src="docs/images/phone-home.png" width="250" alt="Home: memory, one-tap cleanup, apps and inputs">
  <img src="docs/images/phone-remote.png" width="250" alt="Remote: D-pad, touchpad, volume, keyboard">
  <img src="docs/images/phone-picture.png" width="250" alt="Philips: picture style, brightness, Ambilight">
</p>

- ⚡ **Make an old TV feel new:** free memory in one tap, turn off pre-installed apps you never open (undo any time), swap the ad-filled home screen for a clean one.
- 📱 **A better remote than the one in the couch:** D-pad, touchpad, keyboard, volume, app and input shortcuts. Scan a QR code on the TV and it is on your phone's home screen.
- 🧙 **Set up with the remote only:** the app on the TV walks you through developer mode step by step and opens every settings screen for you.
- 🌈 **Philips owners get extra:** Ambilight, picture styles, brightness, and an automatic fix for Netflix freezing at 86%.
- 🔒 **Yours, local and open:** signed requests, pairing only from the TV screen, MIT licensed.

> 🤖 **Using an AI assistant?** Give it this repository and say *"set up Odin TV Magic on my TV"*.
> [AGENTS.md](AGENTS.md) tells Claude, ChatGPT, Codex and others exactly what to do and what never to do.

<p align="center"><img src="docs/images/tv-setup.png" width="640" alt="The setup guide on the TV"></p>

## Features

| | Any Android TV / Google TV | Philips Android TV (extra) |
|---|---|---|
| Remote: D-pad (tap, swipe, hold), back, home, menu, media keys; keys go through a warm injector, no lag | ✅ | via JointSpace |
| Volume and mute | ✅ | real speaker volume |
| Playing-now bar, touchpad mode, active input highlighted, first-run setup | ✅ | |
| Keyboard: type into TV search fields | ✅ (Latin letters) | any language |
| Open apps (your choice of favourites, with icons) | ✅ | |
| Inputs: the TV tuner ("Watch TV") and connected HDMI devices, with their names (HDMI-CEC) | ✅ (TVs with inputs) | |
| **Clean up**: closes background apps, including pre-installed ones with a tile (never TV inputs or system parts), never the one on screen, music that is playing or receivers like AirPlay | ✅ | + restarts the leaking logger |
| Screenshot of the TV screen | ✅ | |
| **Change your TV's look**: switch to Projectivy or FLauncher (installs from the Play Store) and back | ✅ | |
| **Speed up the TV**: suggests pre-installed apps to turn off, ads and tracking already ticked (never uninstalls, one tap to undo) | ✅ (common list + the maker's list for Grundig/Beko, TCL, Sony, Hisense, Xiaomi) | + tested Philips list |
| **AirPlay** for TVs without it: show your iPhone, iPad or Mac screen, photos and videos on the TV. One-tap install of an open-source receiver (checksum-verified); it then starts with the TV | ✅ | |
| Party mode: a 45 s "your TV got hacked" show (off by default) | ✅ | + Ambilight effects |
| Ambilight: on/off, follow video/music, 8 colours | | ✅ |
| Picture style (Vivid, Natural, Movie, Game…) incl. HDR / Dolby Vision lists | | ✅ |
| Brightness with presets | | ✅ |
| **Netflix stuck at 86% fix**: automatic, every 30 min ([why](docs/philips-netflix-freeze.md)) | | ✅ |

The phone UI is English or Turkish (follows the phone, switchable).

## How it works

```
 phone browser ──(signed HTTP, LAN only)──▶ Odin TV Magic app on the TV ──▶ TV's own ADB (127.0.0.1)
                                                                   └──────▶ Philips JointSpace (127.0.0.1:1926)
```

The app talks to the TV's own debugging bridge (ADB) over loopback, the same way a computer would,
so it can press keys, open apps and read state without root. On Philips TVs it also uses the TV's
local JointSpace API. The TV goes outside your network only for the update check, the usage report if you turn
it on (both below), and downloads you start yourself (an update, the AirPlay receiver):
[the full list](SECURITY.md#requests-outside-your-network).

## Install

**What you need:** an Android TV / Google TV (Android 8+) and a phone on the same Wi-Fi. Your phone only
needs a browser.

**Know before you start:** the full setup turns on the TV's debugging bridge (ADB). Any device on your network can then *ask*
to control the TV, and the TV shows a window for each. Say yes only to the one you caused, and use this only on a home network
you trust ([more](SECURITY.md#what-you-must-do)). What the panel changes can be undone, but not by removing the app:
[do that first](#before-you-remove-the-app).

**You use it from your phone.** The TV app only shows the setup and a QR code; the remote, apps and
settings open on the phone. A computer (or an AI assistant on it) is only needed to install, if at all.

1. **Install the APK** from [Releases](https://github.com/odinozlen/odin-tv-magic/releases/latest) (direct link:
   `https://github.com/odinozlen/odin-tv-magic/releases/latest/download/odin-tv-magic.apk`), or [build it](#build).
   Either way works:
   - **On the TV, no computer:** install *Downloader* (by AFTVnews) from the Play Store, type
     **`odinozlen.com/tv`** (a short link to the latest APK) and allow Downloader to install apps when the TV asks.
   - **From a computer** (needs step 2's switches first):
     ```bash
     adb connect <tv-ip>:5555
     adb install odin-tv-magic.apk
     ```
     or `scripts/tv.sh install <tv-ip>`. Google TV without port 5555: pair your computer first with
     `adb pair <tv-ip>:<pairing-port>` (Developer options › Wireless debugging › Pair device with pairing code).
   The app is not in the Play Store, so the TV asks whether *Downloader* may install unknown apps (you can take that back
   afterwards) and Play Protect may want to check it first. Leave Play Protect on. If it refuses the app, please
   [tell me](https://github.com/odinozlen/odin-tv-magic/issues) instead of turning it off.
2. **Open "Odin TV Magic" on the TV and scan the QR code with your phone camera.** The panel opens on the
   phone and the phone is paired; it starts in *basic mode* (below). Add it to the phone's home screen so it
   opens like an app, without the QR code: iPhone: Safari *Share › Add to Home Screen*; Android: Chrome
   *⋮ › Add to Home screen*. Opened on a computer, the panel first says it is made for the phone.
3. **Finish the setup on the phone.** It shows one step at a time with the menu path for your TV, ticks
   each step off by itself and its *Open this screen on the TV* button opens the right settings screen (while Odin TV
   Magic is open on the TV). You only use the remote, about a minute:
   1. *Developer mode:* in *About*, press **Build** (or *Android TV OS build*; on Fire TV the device name)
      7 times.
   2. *USB debugging:* in *Developer options*, turn on **USB debugging** (and **Network debugging** if your
      TV has that switch).
   3. *Allow:* the TV asks *"Allow debugging?"*. Tick *Always allow*, press *Allow*.

   Google TV / Android 12+ without a network-debugging switch: the phone asks for **Wireless debugging**
   instead and its pairing code. Tick **Always allow on this network** so the app can switch it back on
   after a reboot. No phone? The TV screen has the same steps with a button for each.
4. **Philips only:** tap *Show PIN on TV* in the panel and enter the PIN to unlock Ambilight & co.

**Basic mode (before the ADB setup).** The panel already works with what Android allows any app:
volume and play/pause on every TV. On Philips, after the PIN, also the remote, keyboard, apps, sleep,
brightness and Ambilight (through the TV's own JointSpace API). Cleanup, inputs, screenshots, picture
styles and the TV tools need the setup; the panel dims them until then.

After a reboot the app starts by itself. On Google TV it switches wireless debugging back on
(this works on a Wi-Fi network you marked as trusted).

## Updates

Once a day (every hour while GitHub cannot be reached) the TV asks GitHub for the latest release
(`https://api.github.com/repos/odinozlen/odin-tv-magic/releases/latest`, with the User-Agent
`OdinTVMagic/<version>` and nothing else about you or the TV). When there is a newer version the panel shows
*"1.0.x is ready – Update"* and the TV screen shows a line. Nothing is installed until you tap **Update**.
Then the TV downloads the APK from the GitHub release, checks it against the release's
`odin-tv-magic.apk.sha256` file, checks that it is signed with the same key as the installed app, and installs
it through its own ADB connection (like `adb install -r`). Paired phones and settings stay; the panel reloads
by itself after about a minute.

- **Turn it off:** panel *Settings › Updates and privacy › Automatic update check*. Off means no request to GitHub at all.
- **Without the ADB setup** (basic mode) the panel cannot install: on the TV, open *Downloader*, type
  `odinozlen.com/tv` and install over the old version (settings and paired phones stay). From a computer:
  `adb install -r odin-tv-magic.apk`.

## Usage report (off by default)

To make the panel work on more TVs, you can turn on *Settings › Updates and privacy › Send usage report*.
It is **off** until you turn it on. While it is on, the TV sends one small JSON at most once a day to
`https://odinozlen.com/tv/report` with exactly these fields:

- a random id (made when you turn the switch on, deleted when you turn it off). It ties the reports of one TV
  together, but says nothing about who you are,
- the app version, the TV's maker, brand, model and Android version, the kind of TV (Android TV / Google TV),
  the TV's language,
- the setup step and whether the panel's TV connection (ADB) works,
- which speed-up list was picked and which packages **from the panel's own lists** are turned off,
- on Philips, whether the panel can read the brightness setting.

No names, no apps you installed, no phones, nothing you watch. Your IP address is not written into the
report; like for any web request, the server's host (Cloudflare) sees it and may keep it for a while in its logs.
Reports are deleted after 12 months, or earlier if you send me the id from *What is sent* (before you turn the
switch off). Privacy page: [odinozlen.com/gizlilik](https://odinozlen.com/gizlilik/) (Turkish). What the TV sends is built in
[`Reporter.java`](app/src/com/odin/tvpanel/Reporter.java); turning the switch off stops it at once.

## Security

Read this before installing. [SECURITY.md](SECURITY.md) has the details.

- **Pairing:** only a phone that saw the TV screen can pair. The 6-digit code is single-use, valid only
  while the TV screen is open. After 5 tries without the right code a phone is locked out until the screen is
  reopened; after 20 in total nobody can pair for 10 minutes.
- **Signed requests:** phone and TV work out a 256-bit key from the code (SPAKE2); neither the code nor the key
  is sent over the network. Requests are signed with it (HMAC-SHA256) plus a timestamp and a nonce, so recorded
  requests cannot be replayed.
- **What it does not protect against:** the panel is plain HTTP. Someone who can record your network's traffic can
  read what the TV answers and what you type with the panel's keyboard (so no passwords there, if in doubt), and an
  attacker who can change the traffic could change the page itself.
- **Browser protections:** DNS-rebinding protection (IP-only Host), no CORS, strict Content-Security-Policy.
- **Keep it at home.** Network/wireless debugging gives every device on your LAN a way to *ask* for control of
  the TV. **Never accept an "Allow debugging?" prompt you did not trigger.** Do not use this on public or
  shared networks, and never forward port 5555 or 8080 on your router.
- Remove phones any time: panel *Settings › Paired phones*, or *Forget all phones* on the TV screen.
- **Updates** only install when you tap *Update*, and only an APK that matches the release's SHA-256 file and
  is signed with the same key as the installed app. The daily check can be turned off ([Updates](#updates)).

## Troubleshooting

- **"Allow debugging?" does not appear, or does not come back:** press *Show the window again* on the TV's setup screen (or
  *Check again* in the panel). Still nothing: an earlier window was closed without an answer, and Android skips new ones until
  you turn *USB debugging* off and on again in Developer options. If that does not help either, run `adb tcpip 5555` once from a
  computer (it restarts the TV's ADB) and press *Check again*.
- **The setup button does not open the settings screen** (some brands hide it): the step shows the menu path to use instead.
- **`adb connect` says "No route to host" on macOS although the TV answers ping:** macOS blocks local-network
  access for that program. Allow your terminal in *System Settings › Privacy & Security › Local Network*, or
  run `adb kill-server` and start adb again from a terminal that is allowed.
- **Philips: no PIN appears, or Ambilight does not react:** the panel says why (the TV refused
  pairing, JointSpace does not answer, or the TV ignored the command). Open *Picture › Philips diagnostics*,
  copy the text and add it to your [issue](https://github.com/odinozlen/odin-tv-magic/issues): it lists
  only the TV model, Android version and what its JointSpace API reports. Newer Philips Google TV
  firmware is not tested yet.
- **AirPlay: the TV does not appear on the iPhone:** tap *AirPlay* on the Home tab or in *Settings*. *On ·
  ready to connect* means the receiver runs; the sheet shows the three steps on the iPhone (same Wi-Fi,
  Control Center › *Screen Mirroring*, pick the name shown there, by default *Android AirPlay*). *Off*: tap
  *Turn on*. On the TV the app is called *AirPlay Server* (under Apps); it does not need to stay open.
  The iPhone connects but the TV shows nothing: update Odin TV Magic, then turn AirPlay off and on on the iPhone.
  For videos use the AirPlay button inside the app (YouTube, Photos): screen mirroring can drift out of
  sync on some TVs, in-app AirPlay stays in sync.
- **The panel worked, now the phone says the TV is off or not on this network, but the TV is on:** the router gave the TV
  another address. Open *Odin TV Magic* on the TV and scan the QR code again. To keep it from happening, reserve a fixed
  address for the TV in your router.
- **The app is gone after a power cut during an update:** Android can lose an app that is being replaced at that moment.
  Install it again and pair your phone.
- **Apps say "no internet" but the network works:** the TV clock is wrong and TLS fails. Turn on automatic
  date & time (`adb shell settings put global auto_time 1`).
- **Google TV loses the connection after a reboot:** in *Wireless debugging* make sure *Always allow on this
  network* was ticked; the app can only switch it back on for trusted Wi-Fi networks.

## Debloat (optional)

Turning off pre-installed apps frees memory and stops their tracking. The panel's *Speed up the TV* does this with a
short reviewed list: the common Android TV one plus the maker's own, picked automatically:
[Philips](debloat/philips-android11.txt) (Android TV 11 only; tested on a 50PUS8507, with a [keep list](debloat/philips-keep.txt)
of packages that break the TV when disabled), [Grundig / Beko](debloat/arcelik.txt), [TCL](debloat/tcl.txt),
[Sony](debloat/sony.txt), [Hisense](debloat/hisense.txt) and [Xiaomi](debloat/xiaomi.txt). The maker lists
take only what was turned off on several sets in [cleanyourtv](https://github.com/Gathin23/cleanyourtv)'s
tested lists without breaking anything. I have not tried the Grundig / Beko, TCL, Sony, Hisense and Xiaomi lists on a real set
myself: turn off a few at a time and check inputs, sound and the remote. From a computer:

```bash
scripts/tv.sh baseline <tv-ip>                                  # save the current state first
scripts/tv.sh disable  <tv-ip> debloat/philips-android11.txt    # disable-user only, recorded
scripts/tv.sh restore  <tv-ip>                                  # undo everything
```

Only `pm disable-user` is used, never uninstall. Edit the list first and keep what you use.

### Before you remove the app

What Odin TV Magic changed stays changed. Turn the apps back on first (*Speed up
the TV*), and if you chose another home screen, press *Restore original home screen* in the panel. Removed it already?
Install it again and do the same; the apps it turned off are still listed. Or with a computer:
`adb shell pm list packages -d` shows what is off, `adb shell pm enable <package>` turns it on.

**Want more?** These projects go further with debloating and home screens; the panel works alongside them:
- [cleanyourtv](https://github.com/Gathin23/cleanyourtv): tested lists for 170+ TV models and an ad-free home screen.
- [Tellyscope](https://github.com/man15h/tellyscope): debloat and manage your TV from an Android phone.
- [Projectivy Launcher](https://play.google.com/store/apps/details?id=com.spocky.projengmenu), [FLauncher](https://github.com/svrooij/flauncher): alternative home screens.

## Build

No Android Studio or Gradle needed. Linux or macOS:

```bash
scripts/setup-toolchain.sh   # pinned JDK 17 + Android SDK in .toolchain/ (checksums verified)
scripts/build.sh             # -> build/odin-tv-magic.apk
scripts/test.sh              # tests that need no TV (Node 20+)
```

`setup-toolchain.sh` asks you to accept Google's Android SDK license. Releases upload two files:
`odin-tv-magic.apk` and `odin-tv-magic.apk.sha256` (`shasum -a 256 odin-tv-magic.apk`); the in-app update
refuses a release without the checksum file.

**Check a release yourself:** build its tag (`git checkout v1.0.8`) and unpack your APK and the published one. With the pinned
tools everything but the signature in `META-INF` is the same. Your own builds are signed with a personal key
created in `~/.odin-tv-magic/` (keep it: Android only accepts updates signed with the same key).

## Compatibility

An end-to-end test runs on emulators before a release: install, ADB approval, phone pairing, security checks,
apps, remote, volume, screenshot, keyboard, cleanup, launchers, speed-up and undo, port fallback, start after
reboot. Results for 1.0.8:

| System | Result |
|---|---|
| Android TV 12, 13, 14 and 16 (emulator) | every check passes (96–98) |
| Google TV 12, 13, 14 and 16, also with 16 KB memory pages (emulator) | every check passes (96–98) |
| Android 11, 9 and 8 (phone images; no TV images exist for these on Apple silicon) | everything but the volume keys, which need audio hardware |
| Other makers' lists and a stand-in Philips TV (emulator) | 50 of 50 |
| Philips 50PUS8507 (Android TV 11, real TV) | all features, last checked with 1.0.4 |

When "Allow debugging?" was closed unanswered, Android does not always show it again until *USB debugging* is turned off
and on; the TV screen and the phone say so. Not covered by emulators: HDMI inputs, Ambilight and
picture settings, sound over HDMI ARC. If you try the app on another TV, an
[short report](https://github.com/odinozlen/odin-tv-magic/issues/new/choose) with the model and what works helps a lot.

Notes:

- **Android 8 and newer** (minSdk 26). Pure Java, no native code: runs on 32- and 64-bit ARM and x86.
- **Connecting**: on most TVs turning on *USB debugging* is enough (TVs have no USB data port, so
  ADB listens on the network). Some have a separate *Network debugging* switch. Android 12+ can
  also use *Wireless debugging* with a pairing code from the panel.
- **HDMI sticks and soundbars**: when Android's own volume is fixed (Chromecast-style sticks, sound
  over HDMI ARC), the panel shows − / + / mute, which send the remote's volume keys to the TV or
  soundbar.
- **Port**: the panel uses 8080; if another app (Kodi, a media server…) holds it, it moves to the
  next free port and shows the new address on the TV.
- **Philips extras** (Ambilight, picture style, logger watchdog) appear only on Philips sets. Ambilight
  and picture need a one-time pairing: *Show PIN on TV* in the Ambilight card. Ambilight is hidden if the
  TV reports none, and the panel says so if the TV's JointSpace interface does not answer.

## Credits

- Philips JointSpace protocol and pairing: [pylips](https://github.com/eslavnov/pylips), [ha-philipsjs](https://github.com/danielperna84/ha-philipsjs)
- SPAKE2, for pairing the phone and for wireless debugging: written from [BoringSSL](https://boringssl.googlesource.com/boringssl/) (Apache-2.0), protocol from AOSP `adb`
- QR codes: [Nayuki QR Code generator](https://www.nayuki.io/page/qr-code-generator-library) (MIT)
- Maker debloat lists: selected from [CleanYourTV](https://github.com/Gathin23/cleanyourtv)'s tested per-model lists (MIT)
- Similar idea, different scope: [TV Remote](https://github.com/Legvan/tv-remote)

See [NOTICE](NOTICE) for licenses. The AirPlay receiver is a separate app under its own license
([source](https://github.com/jqssun/android-airplay-server)); it is not part of this APK. Philips and Ambilight are trademarks of
Koninklijke Philips N.V., AirPlay of Apple Inc.; other names belong to their owners. This project is not affiliated with any of them.

## Contributing

Problems, results from your TV and pull requests are welcome: [CONTRIBUTING.md](CONTRIBUTING.md).

## Author

Made by **Odin Enes Özlen** ([@odinozlen](https://github.com/odinozlen)) · [hi@odinozlen.com](mailto:hi@odinozlen.com) · [github.com/odinozlen](https://github.com/odinozlen)

## License

[MIT](LICENSE)
