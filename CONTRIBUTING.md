# Contributing

Thank you. English and Turkish are both fine, in issues and pull requests. (Türkçe de yazabilirsin.)

## Without code

The biggest help is **trying the app on your TV** and telling what works:
[choose a form](https://github.com/odinozlen/odin-tv-magic/issues/new/choose). The author has one Philips set; everything else
is tested on emulators, which have no HDMI inputs, no real speakers and none of the makers' own apps.

Issues are public: leave out pairing codes, PINs, IP and MAC addresses and names. Report security problems
[privately](SECURITY.md#reporting-a-vulnerability).

## Debloat lists

A package belongs on a list in `debloat/` only when turning it off is known to be harmless on more than one set of that maker.
In the pull request, say on which models and Android versions it was tried and what you checked: inputs, sound, the remote, the
home screen, and a restart. Never add anything from a `*-keep.txt` file, Google Play services, settings, the keyboard or anything
that handles inputs, audio or the remote.

## Code

- No Gradle and no libraries: Java 8 in `app/src`, plain JavaScript in `app/web`. [README › Build](README.md#build) has the tools.
- `scripts/build.sh`, `scripts/test.sh` and `scripts/lint.sh` must pass; GitHub runs them for every pull request.
  [docs/testing.md](docs/testing.md) explains the tests on an emulator.
- Every text exists in English and Turkish. If you do not speak one of them, say so and we will help.
- Read the hard rules at the top of [AGENTS.md](AGENTS.md) and the section *Working on the code*: packages are only ever turned
  off, never uninstalled, and nothing from the network reaches the shell unchecked.
- For something bigger, please open an issue first, so no work is lost.

Contributions are under the [MIT License](LICENSE). Please follow the [code of conduct](CODE_OF_CONDUCT.md).
