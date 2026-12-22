# Testing

| What | Command | Needs |
|---|---|---|
| Rules and style | `scripts/lint.sh` | Python 3; ShellCheck, Node and the Android SDK's Lint when present |
| Classes and the phone's cryptography | `scripts/test.sh` (after `scripts/build.sh`) | Node 20+ |
| Everything on a running TV system | `tests/qa.py` | an Android TV / Google TV emulator |
| Attacks from the network and from another TV app | `tests/qa_security.py` | an emulator; its header explains `--evil` |
| Other makers' lists, and a stand-in Philips TV | `tests/qa_brands.py` | an emulator and what `scripts/build.sh` needs |
| The in-app update | `tests/qa_update.py` | an emulator and test builds (its header says which) |
| The page: overflow, contrast, sizes, names | `tests/ui-checks.js` | a paired panel open in a browser, at several widths |

CI runs the first two on every push.

## On an emulator

Android TV and Google TV images run in the emulator of the Android SDK. Start one, then:

```bash
python3 tests/qa.py --adb adb --serial emulator-5554 --apk build/odin-tv-magic.apk --label my-emulator
```

It installs the app, approves *Allow debugging?*, pairs like a phone and prints one line per case. It changes settings,
restarts the emulator and installs the AirPlay receiver from F-Droid, so **do not run it on a TV you use**. `--real` is
the careful variant for a real TV: it installs nothing, restarts nothing and approves nothing.

The Android 12 images cannot save *Always allow* (their `adb_keys` file is not writable for the system), so the script
approves again after every app restart there. Give parallel runs different `--hport` values. If the emulator had an old *Allow debugging?* window open, start it
with `-no-snapshot`.

## What emulators cannot show

HDMI inputs, the tuner, Ambilight and Philips picture settings, sound over HDMI ARC, and how a maker's own system reacts
when its packages are turned off. For these we depend on people who try the app on their TV.
