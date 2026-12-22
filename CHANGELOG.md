# Changelog

## Unreleased

- The licence texts of the code this app builds on (Apache 2.0, MIT) are now inside the APK too.
- README: what turning on ADB means, what Play Protect may ask, how to check a release against its source; new phone pictures.
- Issue forms, CONTRIBUTING.md and a code of conduct.

## 1.0.8

- The panel starts again when its ADB key or port file was damaged, for example by a power cut. Before, it stayed off until
  the app's data was cleared. The TV may ask "Allow debugging?" once more.
- Updates are written to storage at once. Before, a power cut in the seconds after an update could remove the app from the TV.
- The address and the QR code on the TV screen follow the TV when it changes its network or gets another address, and the
  screen says so when the TV has no network.
- Clearer messages: the phone says what to do when the TV's address changed, and failed downloads mention the TV's date and time.
- README: how to undo the changes before (or after) removing the app.

## 1.0.7

Security and reliability. **Please update:** up to 1.0.6 any device on your network could crash the app.

Security

- **Any device on the network could crash the app** with one specially made request, without pairing (it started again by
  itself). Fixed.
- **Pairing no longer sends the key over the network.** Up to 1.0.6 the TV answered the 6-digit code with the phone's key,
  readable for anyone recording the home network at that moment. Now phone and TV derive the key from the code (SPAKE2).
  Paired phones keep working; if you paired on a network you do not trust, remove the phone and pair again.
- A recorded request is refused after a restart of the app too; before, one less than 2 minutes old could be sent again.
- Slow or hostile clients can no longer block the panel, one device can no longer burn the pairing code for the others, and
  connections from outside the home network are refused (TVs with a public IPv6 address).
- The AirPlay receiver gets its permissions only when it is the app this panel installs, not any app of that name.
- SECURITY.md lists every request outside your network and says what plain HTTP does not protect.

Fixes

- **Never without a home screen.** On TVs where the stock launcher had to be turned off (Philips), removing the launcher you
  chose left the TV with an empty screen. The panel now turns the stock one on again by itself.
- **Speed up the TV showed only a few of its suggestions on Android 11 and newer.** Android hides packages without a tile
  from other apps, and those are most of the ones worth turning off; the list is now read over ADB. Turn off a few at a time
  and check inputs, sound and the remote. A screen reader that is in use (TalkBack) is no longer suggested, and newer Philips
  sets (Google TV) get only the common list: the Philips one was tested on Android TV 11.
- **Android 15 and newer:** opening the app after it had been stopped could end it at once when another screen was in front.
- **Philips:** when the TV forgot the pairing (factory reset), the panel offers to pair again instead of failing.
- When the TV's storage is full, pairing and settings say so instead of looking saved and being gone after a restart.
- The TV's setup screen fits on 1080p again.

Better to use

- **Accessibility:** the D-pad, switches and sheets work with TalkBack, screen readers in general and a keyboard, and every
  button has a name in both languages. Texts and buttons have enough contrast (4.5:1), controls are at least 44 px high,
  pinch zoom works, *reduce motion* is respected.
- Clearer texts: in *Speed up the TV* apps without a readable name show what they do; error messages say what to do next; a TV
  that is off is named as such instead of "Load failed". Opened inside another app (a chat, a QR scanner), the page asks to
  continue in the phone's own browser, because such apps may forget the pairing.
- **Usage report** (was "anonymous report", still off by default): really at most once a day now, also across restarts and
  switching it off and on. The new name is the honest one: its random id ties the reports of one TV together. Privacy text:
  odinozlen.com/gizlilik.

## 1.0.6

- **Anonymous report, off by default.** *Settings › Updates and privacy › Send anonymous report* sends, at most
  once a day, the TV's maker, model and Android version, the setup step, whether ADB works and which packages
  from the panel's lists are turned off, to help support more TVs. No names, no IP, no usage; README lists
  every field. Off means no request.
- **Brightness** on Philips models where the panel cannot read the backlight setting: the slider is hidden and
  the Picture tab says to use the TV's remote, instead of a slider that does nothing.

## 1.0.5

Setup on the phone, and fixes from user reports.

- **The setup moved to the phone.** Until a phone is paired, the TV screen leads with the QR code ("Set it up
  from your phone"). The panel then shows one step at a time with the menu path for this kind of TV, ticks
  each step off by itself (the TV reports its switches) and *Open this screen on the TV* opens the right settings
  screen while Odin TV Magic is open there. The Google TV pairing code goes into the same guide. The TV screen
  keeps every step with a button, for people without a phone.
- **Speed up the TV** picks the list by the TV's maker: Grundig / Beko (Arçelik), TCL, Sony, Hisense and Xiaomi
  now have their own, besides Philips; on a TCL set it showed only 3–4 apps before. The lists are selected
  from CleanYourTV's tested per-model lists (MIT): only what was turned off on several sets without breaking
  anything. Ads and tracking start ticked.
- **Free up memory** missed apps that came with the TV (beIN, tabii, TV+ on Grundig, for example): it only
  looked at apps the user installed and a few streaming apps. Pre-installed apps with a tile are now closed
  too, gently (`am kill`, background processes only), never TV inputs or the TV's own system packages. With
  nothing to close it says so instead of "+5 MB freed".
- The bar at the bottom showed play/pause for any app on screen (the Play Store, for example). It now shows it
  only while the app has something playing or paused; on the TV's home screen it stays, for music in the background.
- **AirPlay** says where it stands: *On · ready to connect*, *Connected* while a device mirrors, or *Off*.
  Tapping it (in *Settings*, or its tile on the Home tab, which no longer opens the receiver app) shows what
  it does and the three steps on the iPhone. The Home tab never offers to install it.
- A long app name without spaces (a package name) ran over its switch in the app lists; it now wraps.

## 1.0.4

Fixes from the first full test round (13 TVs and emulators, Android 8–16).

- AirPlay: the iPhone connected and sound played, but the TV showed nothing. Android blocked the
  receiver from opening its screen from the background; the panel now gives it the "display over
  other apps" permission (and on Android 13+ the notification permission) when it installs or turns
  it on, and once for receivers installed by earlier versions. The AirPlay card adds: for videos, use
  the AirPlay button inside the app (YouTube, Photos), which keeps sound in sync; screen mirroring can
  drift on some TVs.
- Philips: changing the picture style away from ECO showed "Could not change the picture style" and
  left the TV's quick menu open behind an "Eco reminder" dialog. The panel now confirms that dialog
  (OK, never "Never"), checks the new style and closes the menu.
- "Allow debugging?" could get stuck: if the window closed without an answer, Android skips every new
  one and "Show the window again" did nothing. The TV screen now says so after 10 s and the button
  opens Developer options; after USB debugging is turned off and on, the app asks again by itself.
  The app also no longer brings itself to the front while that window may be open.

## 1.0.3

Updates from the panel, and AirPlay that works.

- The TV checks GitHub for a new version once a day (a fixed request with the User-Agent
  `OdinTVMagic/<version>`, nothing about you or the TV). The panel shows "1.0.x is ready – Update" and the TV
  screen shows a line. *Settings › Updates* has *Check now* and an off switch (off = no request at all).
- **Update** installs only on a tap: the TV downloads the APK from the GitHub release, checks it against the
  new `odin-tv-magic.apk.sha256` release file, checks that it is this app, newer and signed with the same key,
  and installs it through its own ADB connection. Paired phones and settings stay; the panel reloads by itself.
  Without the ADB setup the panel explains the Downloader route (`odinozlen.com/tv`).
- Releases now also upload `odin-tv-magic.apk.sha256`; a release without it is not installed from the panel.
- AGENTS.md: how to update an existing install, and the release steps.
- The panel now really starts the AirPlay receiver after installing it. It used `monkey`, which quits
  without doing anything on TVs without hardware system keys (Android 12, 14 and 16 emulators, Google
  TV): the app was installed but never started, so the TV never appeared on the iPhone, not even after a
  reboot. It now opens it with `am start`, waits until its service runs, and presses Home only when the
  receiver is on screen.
- The AirPlay card says what AirPlay is (show the iPhone, iPad or Mac screen, photos and videos on the
  TV), whether the receiver is on, the name iPhones list it under, and how to use it (Control Center ›
  Screen Mirroring). Installed but off: a *Turn on* button.
- Tested on Android 8, 12, 14 (Google TV) and 16: install, start, iPhone-visible service on port 7000,
  and start after a reboot.

## 1.0.2

Make clear that the TV is used from the phone.

- TV screen: a headline "Control this TV from your phone"; the address line says to open it in the
  phone's browser.
- Opened on a computer, the panel first says it is made for the phone and how to get there (scan the TV's
  QR code with the phone camera); "Continue on this computer anyway" is still there. The QR code's
  one-time code is not used on the computer, so it still works on the phone.
- "Add to Home Screen" is now "Add the remote to your phone": it says why first (opens with one tap, no QR
  code) and numbers the steps for Safari and Chrome.
- AGENTS.md: assistants must hand over to the phone once the app is installed, with a fixed message, and
  never give the panel address as a link to open on the computer.

## 1.0.1

Philips: Ambilight and pairing explain themselves.

- The Ambilight card is always on the Picture tab, with the pairing button in it: before, it only appeared
  after pairing, and the pairing card did not say it was for Ambilight.
- The panel asks the TV's JointSpace what it supports: Ambilight is hidden when the TV reports none, and a
  TV whose JointSpace does not answer gets a plain message instead of a button that cannot work.
- Pairing errors name the TV's reason (e.g. `CONCURRENT_PAIRING`, `TIMEOUT`) instead of "try again"; a
  wrong PIN keeps the pairing open for another try.
- Ambilight commands are checked: the panel reads the state back and says when the TV accepted a command
  but did not change anything. Colour buttons now confirm too.
- Ambilight *Video* after *Music* works: the panel no longer re-sends the Ambilight mode when it is
  already set, which made the TV's Ambilight driver ignore the switch and keep following the sound.
- Picture style: the panel asks the TV which app shows its quick menu instead of assuming the Android
  TV 11 one (`org.droidtv.settings`), which Philips Google TV (e.g. 65PUS8808) does not have; "Read
  styles" failed there with "Could not open the quick menu". A TV without such a menu now says that the
  style is changed with the remote (brightness still works); the diagnostics show the menu and why it
  failed.
- *Picture › Philips diagnostics*: what the TV reports (model, Android version, JointSpace API version and
  features, last error), with no ids, keys or addresses, to copy into a bug report.

## 1.0.0

First public release.

- Phone web panel for any Android TV / Google TV; Philips features (Ambilight, picture style,
  brightness, volume via JointSpace, logger watchdog) are detected automatically.
- Google TV / Android 12+: wireless-debugging pairing from the panel, TLS transport, automatic
  re-enable after reboot.
- Phone pairing with QR code / one-time code and signed requests.
- Fast remote through a persistent key injector.
- Speed up the TV: reviewed suggestions of pre-installed apps to turn off, undo in one tap.
- Change the TV's look: switch to Projectivy / FLauncher (Play Store install) and back.
- Extras: one-tap AirPlay receiver install, checksum-verified.
- English and Turkish UI; party mode follows the phone's language and is off by default.
- Playing-now bar, highlighted active input with a way back to the TV home, touchpad remote mode,
  drag-to-reorder favourites, and a one-flow first-run setup (TV, Philips, home screen, apps).
- Inputs include the TV's own tuner ("Watch TV", named as the TV names it) next to HDMI devices.
- Clean up only closes apps (no `am kill-all`, which on Philips restarts TV system services), and
  input buttons ignore taps while it runs, so a shifting page can never switch the TV's input.
- Setup on the TV, with the remote only: the app finds what is missing (developer mode, USB / network
  debugging, the "Allow debugging?" prompt), and each step's button opens the right settings screen.
  The app returns by itself once developer mode or USB debugging turns on, shows the menu path when a
  brand hides the screen, and can raise a dismissed prompt again. Menu names for Android TV, Google TV
  and Fire TV.
- Basic mode before that setup: volume and play/pause through Android's own APIs on every TV; on
  Philips (after the PIN) also remote, keyboard, apps, sleep and what is on screen, through JointSpace.
  The panel dims what still needs the setup and says where to finish it; the phone can pair first.
- A prompt the user dismissed is not raised again by the panel's polling, only by "Check again".
- Works on Android 8 to 16, Android TV and Google TV (end-to-end tested, see README):
  - one long-lived ADB connection with a stream per command: the TV's "Allow debugging?" is asked
    once per connection even if the TV forgets "Always allow", and commands run in parallel;
  - while the TV shows that prompt the panel answers at once ("approve on the TV") instead of
    hanging; a hint on the TV screen helps when the prompt is hidden behind it;
  - port 8080 taken (Kodi, media servers…) → the next free port, remembered for next time;
  - the TV's address comes from its Wi-Fi/Ethernet network (not a VPN or Wi-Fi Direct interface);
  - volume on Android 8–11 formats, fixed-volume devices (HDMI sticks, soundbars over ARC) get
    − / + / mute that send the remote's volume keys;
  - setup shows the steps that fit the TV's Android version; ADB errors are plain messages.
- Media keys (play/pause, rewind, forward) bypass Philips JointSpace, which turns PlayPause into a
  "." key press.
- Speed-up refuses any package that is not on the reviewed suggestion list.
