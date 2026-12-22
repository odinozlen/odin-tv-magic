# HTTP API

The web panel is a thin client over this API. Everything is served by the app on the TV, port 8080.

## Authentication

Unauthenticated: `GET /`, static files, `GET /api/hello` (returns `{time, boot, version}`), `POST /api/pair/start`
and `POST /api/pair/finish`.

Pairing turns the 6-digit code on the TV into a key without sending either. It is SPAKE2 over edwards25519, the
same as BoringSSL's (`SPAKE2_CTX`), phone = Alice with the name `odintv phone`, TV = Bob with the name `odintv tv`,
password = the 6 digits in ASCII:

1. `POST /api/pair/start {"msg": <hex, 32 bytes>}` → `{sid, msg}`. Both sides now have the 64-byte key `K`.
2. `POST /api/pair/finish {"sid", "name", "confirm": hex HMAC-SHA256(K, "odintv pair phone\n" + name)}` →
   `{id, confirm}`. Check `confirm` = hex HMAC-SHA256(K, `"odintv pair tv\n" + id`) before trusting the TV.
3. Both keep `key` = HMAC-SHA256(K, `"odintv device key"`).

One start per second and device (429 `pair.wait`); after 5 starts the address gets 429 until the TV screen is
reopened, after 20 in total everybody does for 10 minutes. A right code does not count. An exchange must finish within a minute and allows one try. `POST /api/pair` (up to 1.0.6) answers 410.

Every other request carries:

```
X-Auth: <id>.<timestamp_ms>.<nonce>.<hex HMAC-SHA256(key, message)>
message = METHOD "\n" PATH "\n" timestamp "\n" nonce "\n" hex(SHA-256(body))
```

`PATH` is the raw request path without query string. Timestamp within ±120 s of the TV clock
(`/api/hello` gives it); nonce = the `boot` value from `/api/hello` + random characters, at most 64 in all, single
use. `boot` changes whenever the app starts. Optional `X-Lang: tr|en` for messages.
A 401 has `reason: "pair"` (unknown/invalid) or `reason: "clock"` (+ `time` and `boot`: take both over and retry once).

## Endpoints

| Method | Path | Body | Notes |
|---|---|---|---|
| GET | /api/status | | RAM, uptime, ADB state, foreground app, sources, Philips info (`paired`, `reachable`, `has_ambilight`: true/false/null = unknown, `ambilight`), `caps` (what works now: `adb`, `nav`, `text`, `apps`, `sleep`, `media`, `volume`; without ADB the panel is in basic mode), `update` (same as `GET /api/update`), `media` (`playing` / `paused` / `none`: the media session of the app on screen; missing in basic mode) |
| GET | /api/apps | | installed launchable apps, favourites first |
| GET | /api/appicon/{package} | | PNG 96×96 |
| POST | /api/launch/{package} | | open an installed app |
| POST | /api/source | `{id}` | switch to the TV tuner or an HDMI input (id from status.sources; `tuner: true` marks the tuner) |
| POST | /api/action/{clean,home,sleep,reboot} | | `clean`: force-stops background apps the user installed and big streaming apps; other pre-installed apps with a tile get `am kill` (background processes only), never TV inputs or the TV's own system packages |
| POST | /api/remote/{key} | | up, down, left, right, ok, back, home, playpause, rewind, forward, volup, voldown, mute, options, chup, chdown |
| POST | /api/keyboard | `{text}` | ≤200 chars |
| POST | /api/key/{del,enter} | | |
| GET/POST | /api/volume | `{value?, muted?}` | |
| GET | /api/screenshot | | JPEG |
| GET | /api/report | | exactly what the usage report would send now (`id` is empty while the switch is off) |
| GET | /api/settings | | party mode, `updateCheck`, `report`, hidden styles, paired phones |
| POST | /api/settings | `{partyMode?, updateCheck?, report?, hiddenStyles?, favorites?}` | `updateCheck: false` stops all requests to GitHub; `report: true` turns on the daily usage report (README, *Usage report*), `false` stops it and deletes its random id |
| GET | /api/update | | `{enabled, current, latest, available, notes_url, checked, state, percent, error?}`; `state`: idle, downloading, verifying, installing, error |
| POST | /api/update/check | | ask GitHub now (otherwise at most once a day); 409 when the check is off |
| POST | /api/update/install | | download, verify (SHA-256 file + same signing certificate + newer version) and install over ADB; 409 without ADB (`msg` explains the Downloader route), without a checksum file or when nothing is newer. The app restarts; poll `/api/hello` until `version` changes |
| POST | /api/devices/revoke | `{id}` | unpair a phone |
| GET | /api/launchers | | installed home screens |
| POST | /api/launcher | `{component}` | set the home screen (turns the stock Android TV launcher off only if the TV ignores the choice) |
| POST | /api/launcher/restore | | back to the factory home screen |
| POST | /api/launcher/install | `{pkg}` | open the Play Store page of a recommended launcher |
| GET | /api/debloat | | suggestions for this TV (`enabled` = can be turned off), `maker`: whose list was added to the common one (`philips`, `arcelik` = Grundig/Beko, `tcl`, `sony`, `hisense`, `xiaomi`, or null) |
| POST | /api/debloat/disable | `{packages:[…]}` | ≤10, only packages from the bundled lists |
| POST | /api/debloat/enable | `{packages:[…]}` | turn back on |
| GET | /api/addons | | AirPlay receiver: `installed`, `running` (its service runs, so iPhones see the TV), `builtIn` (the TV announces AirPlay itself), `name` (the AirPlay name this TV announces), `state` (idle / downloading / installing / starting / done / error), `percent`, `error` |
| POST | /api/addons/airplay | | download (pinned SHA-256), install, then start the receiver and check that its service runs |
| POST | /api/addons/airplay/start | | start the installed receiver (opens it once, back to home only if it is in front); 500 `airplay.not_started` if its service does not run |
| GET | /api/setup | | the phone's setup guide: `step` (dev_off, adb_off, net_off, checking, approve, done), `number` (1–3), `kind` (android_tv, google_tv, fire_tv: menu paths), `sdk`, `dev` / `usb` / `wifi` (the switches, -1 = unreadable), `tv_screen` (Odin TV Magic is in front on the TV), `stuck` (the TV skips new "Allow debugging?" windows) |
| POST | /api/setup/open | | open the current step's settings screen on the TV (only while `tv_screen`; 409 `setup.open.tv_closed` otherwise). On the approve step it shows "Allow debugging?" again, with or without the screen |
| POST | /api/adb/retry | | connect again so the TV shows "Allow debugging?" again (polling never re-raises a dismissed prompt) |
| POST | /api/adb/pair | `{code, port?}` | wireless-debugging pairing (port found via mDNS if omitted) |
| POST | /api/surprise | `{message?}` | party mode, only when enabled |
| POST | /api/surprise/stop | | |
| POST | /api/philips/pair/{start,finish} | `{pin}` | Philips JointSpace pairing; a refusal is a 502 that names the TV's `error_id` |
| GET | /api/philips/diag | | model, Android version and what JointSpace reports (`api`, `os_type`, `featuring`, `last_error`); no ids, keys or addresses |
| POST | /api/ambilight/{on,off,video,music,color} | `{r,g,b}` for color | Philips; the state is read back, 502 if the TV accepted but did not change it |
| GET | /api/picture | | styles, current, brightness, `menu` (the TV has a quick menu the panel can open; null = unknown until ADB) (Philips) |
| POST | /api/picture/style | `{name}` | ~10 s, uses the TV's quick menu |
| POST | /api/picture/refresh | | re-read the style list |
| POST | /api/picture/brightness | `{value}` 0–100 | |

Responses: `{ok, msg}` for actions; messages are localized via `X-Lang`. Unexpected errors are a 500 with a general
`msg`; paired phones also get the technical `detail`.

## Update check

`GET https://api.github.com/repos/odinozlen/odin-tv-magic/releases/latest` with `User-Agent: OdinTVMagic/<version>`
and nothing else: once a day while `updateCheck` is on (every hour while GitHub cannot be reached), and on `POST /api/update/check`. Only assets
named `odin-tv-magic.apk` and `odin-tv-magic.apk.sha256` under
`https://github.com/odinozlen/odin-tv-magic/releases/download/` are used.

## Usage report

`POST https://odinozlen.com/tv/report` with the JSON that `GET /api/report` shows, at most once a day and only while
`report` is on. README, *Usage report*, says what they mean for the user.

Fields: `id`, `version`, `manufacturer`, `brand`, `model`, `sdk`, `kind`, `lang`, `setup`, `adb`, `philips`, `maker`
(only when a maker's list was picked), `off`, `brightness` (only on a paired Philips TV). `setup` is one of `dev_off`,
`adb_off`, `net_off`, `checking`, `approve`, `done`. The server drops values it does not know, so a new field or step
must be added there first.
