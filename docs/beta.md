# Beta: try Odin TV Magic on your TV

[Türkçe](beta.tr.md)

Thank you! The app is tested in detail on emulators, but an emulator has no HDMI inputs, no speakers and none of the maker's own
apps. Only a real TV can show those.

**How long it takes:** setup and tasks about 15 minutes, then a week of normal use.

## Before you start

- **This is a beta.** The latest versions have hardly been tried on real TVs. If you cannot do without your TV right now (guests, a
  big match, moving house), join later.
- The setup turns on the TV's debugging bridge (ADB). Use it only on a home network you trust, and say yes only to the *"Allow
  debugging?"* question you caused. More: [SECURITY.md](../SECURITY.md#what-you-must-do).
- No app is ever removed, only turned off, and everything can be turned on again. Read
  [If something goes wrong](#if-something-goes-wrong) once now.
- Write down the TV's maker, model and Android version: on the TV, *Settings › System › About*.

## Tasks

Where you get stuck, write what you expected and what you saw. "I did not understand this step" is a valuable result too.

1. **Install.** Follow [the README](../README.md#install): on the TV, *Downloader* › `odinozlen.com/tv`. Try without help for as long
   as you can.
2. **Pair.** Scan the TV's QR code with your phone, finish the steps on the phone, add the panel to your phone's home screen.
3. **Remote.** D-pad, *Back*, *Home*, volume and mute. Type into a search field on the TV with the panel's keyboard.
4. **Sources.** If an HDMI device is connected, switch to it from the panel, then come back with *TV home*.
5. **Free up memory.** Open a few apps, then press *Free up memory*. Did the video or music on screen stop?
6. **Turn an app off and on again.** *Settings › Speed up your TV › Turn off unused apps*:
   - Take a photo of the list first.
   - Untick everything, choose **one** app you never use and turn it off.
   - Check inputs, sound, the TV's remote and the home screen right away.
   - Press **Turn on** under *Turned off*. Is it back?
   - If all is well you can turn off a few more. Only a few at a time, and check the same four things again.
7. **AirPlay** (if you have an iPhone, iPad or Mac; skip it if the TV already has it). Install it in *Settings › AirPlay* and mirror
   your screen.
8. **Restart.** Press *Home › Tools › Restart*. Did the panel connect by itself when the TV was back?
9. **Philips only:** pair with *Show PIN on TV*; try Ambilight, picture style and brightness.

**For a week** use your TV as usual, and the panel instead of the remote. If it gets slow, freezes, turns off by itself or the panel
does not connect, note the time. If an update comes out meanwhile, press *Update* in the panel and tell how it went.

## Tell the result

- With a GitHub account: [the "my TV" form](https://github.com/odinozlen/odin-tv-magic/issues/new?template=my-tv.yml). That page is
  public.
- Without one: write to [hi@odinozlen.com](mailto:hi@odinozlen.com) with the TV model, Android version, your phone and the results by
  task number.

Leave out the pairing code, PINs, IP addresses and names of people or devices, in screenshots too.

## If something goes wrong

Try in this order and stop when it helps:

1. **Turn the last app on again:** in the panel, *Settings › Speed up your TV › Turn off unused apps › Turned off › Turn on*.
2. **You changed the home screen:** in the panel, *Restore original home screen*.
3. **Restart the TV:** unplug it, wait a minute, plug it in. Do not unplug it during an update.
4. **The panel does not open:** with the TV's remote, find the app in *Settings › Apps › See all apps* and press *Enable* (the menu
   name differs by maker).
5. **With a computer:** `adb shell pm list packages -d` shows what is off, `adb shell pm enable <package>` turns it on.

If none of it helps, write to me **before a factory reset**: [hi@odinozlen.com](mailto:hi@odinozlen.com), with the names of the apps
you turned off.

**To leave the beta:** [undo the changes before you remove the app](../README.md#before-you-remove-the-app), then remove it and turn
off USB debugging in the TV's Developer options.
